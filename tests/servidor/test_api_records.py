"""La API de récords: `GET /api/records` y `POST /api/records/{juego}` (T-04).

Contrato: docs/diseno.md § Contrato de la API. Cada test arranca la aplicación con una
base en `tmp_path` y un reloj fijo.
"""

import asyncio
import json
import socket
from collections.abc import Iterator
from datetime import datetime
from pathlib import Path

import pytest
from base_de_prueba import (
    AHORA,
    FECHA,
    crear_base,
    ejecutar,
    filas,
    hacer_fallar_la_escritura,
    reloj_fijo,
)
from peticion_cruda import crear_web_de_prueba
from starlette.testclient import TestClient
from starlette.types import Message, Scope

from recreativa.servidor.aplicacion import crear_aplicacion
from recreativa.servidor.arranque import arrancar
from recreativa.servidor.bd import Almacen

PUERTO = 8765
HOST = f"127.0.0.1:{PUERTO}"
POST = {"Origin": f"http://{HOST}", "Content-Type": "application/json"}
"""Las cabeceras de un `POST` admitido (el `Host` lo pone `TestClient`)."""

ORDEN_DEL_MENU = ["serpiente", "buscaminas", "bloques", "marcianos"]

MARCA_NO_VALIDA = {"error": "marca-no-valida"}
JUEGO_DESCONOCIDO = {"error": "juego-desconocido"}
METODO_NO_PERMITIDO = {"error": "metodo-no-permitido"}
NO_GUARDADA = {"error": "no-guardado", "mensaje": "No se ha podido guardar la marca"}
SESION_SIN_GUARDAR = {
    "error": "no-guardado",
    "mensaje": "Las marcas de esta sesión no se guardarán",
}


@pytest.fixture
def ruta(tmp_path: Path) -> Path:
    return tmp_path / "records.sqlite3"


def cliente_para(tmp_path: Path, ruta: Path, ahora: datetime = AHORA) -> TestClient:
    almacen = Almacen.abrir(ruta, reloj_fijo(ahora))
    web = crear_web_de_prueba(tmp_path / "web")
    return TestClient(crear_aplicacion(web, PUERTO, almacen), base_url=f"http://{HOST}")


@pytest.fixture
def cliente(tmp_path: Path, ruta: Path) -> Iterator[TestClient]:
    with cliente_para(tmp_path, ruta) as cliente:
        yield cliente


def guardar(cliente: TestClient, juego: str, marca: object) -> tuple[int, object]:
    respuesta = cliente.post(
        f"/api/records/{juego}", content=json.dumps({"marca": marca}), headers=POST
    )
    return respuesta.status_code, respuesta.json()


def tablas(cliente: TestClient) -> dict[str, list[dict[str, object]]]:
    respuesta = cliente.get("/api/records")
    assert respuesta.status_code == 200
    return {juego["id"]: juego["marcas"] for juego in respuesta.json()["juegos"]}


# --- GET /api/records -----------------------------------------------------------------


def test_sin_base_las_cuatro_tablas_vacias_y_sin_aviso(cliente: TestClient) -> None:
    respuesta = cliente.get("/api/records")
    assert respuesta.status_code == 200
    assert respuesta.headers["cache-control"] == "no-store"
    assert respuesta.json() == {
        "juegos": [{"id": juego, "marcas": []} for juego in ORDEN_DEL_MENU],
        "aviso": None,
    }


def test_las_marcas_de_mejor_a_peor_en_el_orden_del_menu(
    tmp_path: Path, ruta: Path
) -> None:
    crear_base(
        ruta,
        [
            ("marcianos", 300, "2026-12-01"),
            ("buscaminas", 812, "2026-12-02"),
            ("serpiente", 30, "2026-12-03"),
            ("buscaminas", 734, "2026-12-04"),
            ("serpiente", 42, "2026-12-05"),
            ("serpiente", 42, "2026-12-06"),
            ("tetris", 1, "2026-12-07"),
        ],
    )
    with cliente_para(tmp_path, ruta) as cliente:
        respuesta = cliente.get("/api/records").json()
    assert [juego["id"] for juego in respuesta["juegos"]] == ORDEN_DEL_MENU
    assert respuesta["juegos"][0]["marcas"] == [
        {"marca": 42, "fecha": "2026-12-05"},
        {"marca": 42, "fecha": "2026-12-06"},
        {"marca": 30, "fecha": "2026-12-03"},
    ]
    assert respuesta["juegos"][1]["marcas"] == [
        {"marca": 734, "fecha": "2026-12-04"},
        {"marca": 812, "fecha": "2026-12-02"},
    ]
    assert respuesta["juegos"][2]["marcas"] == []
    assert respuesta["juegos"][3]["marcas"] == [{"marca": 300, "fecha": "2026-12-01"}]
    assert respuesta["aviso"] is None


def test_el_aviso_de_una_base_danada(tmp_path: Path, ruta: Path) -> None:
    ruta.write_bytes(b"no es una base")
    with cliente_para(tmp_path, ruta) as cliente:
        respuesta = cliente.get("/api/records").json()
    assert respuesta["aviso"] == (
        "La base de récords estaba dañada: se ha apartado como "
        "records.sqlite3.danado-20261223-153000 y se empieza de cero"
    )
    assert all(juego["marcas"] == [] for juego in respuesta["juegos"])


# --- POST /api/records/{juego} --------------------------------------------------------


def test_una_marca_que_entra_da_su_puesto_con_la_fecha_inyectada(
    tmp_path: Path, ruta: Path
) -> None:
    with cliente_para(tmp_path, ruta, datetime(2027, 2, 3, 4, 5, 6)) as cliente:
        assert guardar(cliente, "serpiente", 30) == (200, {"puesto": 1})
        assert guardar(cliente, "serpiente", 42) == (200, {"puesto": 1})
        assert guardar(cliente, "serpiente", 30) == (200, {"puesto": 3})
        assert guardar(cliente, "buscaminas", 734) == (200, {"puesto": 1})
        assert guardar(cliente, "buscaminas", 700) == (200, {"puesto": 1})
        assert tablas(cliente)["serpiente"] == [
            {"marca": 42, "fecha": "2027-02-03"},
            {"marca": 30, "fecha": "2027-02-03"},
            {"marca": 30, "fecha": "2027-02-03"},
        ]
        assert [m["marca"] for m in tablas(cliente)["buscaminas"]] == [700, 734]


def test_una_marca_que_no_entra_da_null_sin_escribir(
    tmp_path: Path, ruta: Path
) -> None:
    crear_base(ruta, [("serpiente", m, FECHA) for m in range(100, 0, -10)])
    antes = ruta.read_bytes()
    with cliente_para(tmp_path, ruta) as cliente:
        assert guardar(cliente, "serpiente", 10) == (200, {"puesto": None})
        assert guardar(cliente, "serpiente", 1) == (200, {"puesto": None})
    assert ruta.read_bytes() == antes


@pytest.mark.parametrize("marca", [1, 999_999])
def test_los_extremos_valen(cliente: TestClient, marca: int) -> None:
    assert guardar(cliente, "bloques", marca) == (200, {"puesto": 1})


def test_el_cuerpo_puede_llevar_espacios_y_charset(cliente: TestClient) -> None:
    respuesta = cliente.post(
        "/api/records/marcianos",
        content=b' \n{ "marca" :\t7 }\n ',
        headers={**POST, "Content-Type": "application/json; charset=utf-8"},
    )
    assert (respuesta.status_code, respuesta.json()) == (200, {"puesto": 1})


CUERPOS_NO_VALIDOS = {
    "vacio": b"",
    "no-es-json": b"marca=5",
    "json-cortado": b'{"marca": 5',
    "lista": b"[5]",
    "null": b"null",
    "numero": b"5",
    "texto": b'"5"',
    "objeto-vacio": b"{}",
    "otra-clave": b'{"puntos": 5}',
    "clave-de-mas": b'{"marca": 5, "otra": 1}',
    "clave-repetida": b'{"marca": 5, "marca": 6}',
    "marca-0": b'{"marca": 0}',
    "marca-1000000": b'{"marca": 1000000}',
    "marca--1": b'{"marca": -1}',
    "marca-3.0": b'{"marca": 3.0}',
    "marca-1e3": b'{"marca": 1e3}',
    "marca-true": b'{"marca": true}',
    "marca-false": b'{"marca": false}',
    "marca-texto": b'{"marca": "5"}',
    "marca-null": b'{"marca": null}',
    "marca-lista": b'{"marca": [5]}',
    "marca-nan": b'{"marca": NaN}',
    "marca-infinito": b'{"marca": Infinity}',
    "marca-gigante": b'{"marca": ' + b"9" * 900 + b"}",
    "no-utf8": b'{"marca": 5, "x": "\xff"}',
    "utf16": '{"marca": 5}'.encode("utf-16"),
    "bom-utf8": b'\xef\xbb\xbf{"marca": 5}',
    "demasiado-largo": b'{"marca": 5' + b" " * 1100 + b"}",
    "anidado": b"[" * 5000 + b"]" * 5000,
}


@pytest.mark.parametrize("cuerpo", CUERPOS_NO_VALIDOS.values(), ids=CUERPOS_NO_VALIDOS)
def test_un_cuerpo_que_no_es_una_marca_da_400(
    cliente: TestClient, ruta: Path, cuerpo: bytes
) -> None:
    respuesta = cliente.post("/api/records/serpiente", content=cuerpo, headers=POST)
    assert (respuesta.status_code, respuesta.json()) == (400, MARCA_NO_VALIDA)
    assert respuesta.headers["cache-control"] == "no-store"
    assert not ruta.exists()


@pytest.mark.parametrize(
    "juego", ["tetris", "Serpiente", "serpiente.", "records", "buscaminas2"]
)
def test_un_juego_desconocido_da_404(
    cliente: TestClient, ruta: Path, juego: str
) -> None:
    assert guardar(cliente, juego, 5) == (404, JUEGO_DESCONOCIDO)
    assert not ruta.exists()


def test_si_el_cliente_se_va_a_mitad_del_cuerpo_no_se_guarda(
    tmp_path: Path, ruta: Path
) -> None:
    """Sin excepción hacia uvicorn (que daría un 500 con traza) y sin escribir."""
    almacen = Almacen.abrir(ruta, reloj_fijo())
    app = crear_aplicacion(crear_web_de_prueba(tmp_path / "web"), PUERTO, almacen)
    mensajes: list[Message] = [
        {"type": "http.request", "body": b'{"marca": ', "more_body": True},
        {"type": "http.disconnect"},
    ]
    enviados: list[Message] = []

    async def recibir() -> Message:
        return mensajes.pop(0)

    async def enviar(mensaje: Message) -> None:
        enviados.append(mensaje)

    scope: Scope = {
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": "POST",
        "scheme": "http",
        "path": "/api/records/serpiente",
        "raw_path": b"/api/records/serpiente",
        "root_path": "",
        "query_string": b"",
        "headers": [
            (b"host", HOST.encode()),
            (b"origin", f"http://{HOST}".encode()),
            (b"content-type", b"application/json"),
        ],
        "client": ("127.0.0.1", 50000),
        "server": ("127.0.0.1", PUERTO),
    }
    asyncio.run(app(scope, recibir, enviar))
    assert not ruta.exists()
    assert almacen.tablas()["serpiente"] == ()


def test_el_juego_se_comprueba_antes_que_el_cuerpo(cliente: TestClient) -> None:
    respuesta = cliente.post("/api/records/tetris", content=b"nada", headers=POST)
    assert (respuesta.status_code, respuesta.json()) == (404, JUEGO_DESCONOCIDO)


@pytest.mark.parametrize(
    ("metodo", "ruta_api"),
    [
        ("POST", "/api/records"),
        ("PUT", "/api/records"),
        ("DELETE", "/api/records"),
        ("PATCH", "/api/records"),
        ("HEAD", "/api/records"),
        ("GET", "/api/records/serpiente"),
        ("PUT", "/api/records/serpiente"),
        ("DELETE", "/api/records/serpiente"),
        ("GET", "/api/records/tetris"),
        ("HEAD", "/api/records/serpiente"),
    ],
)
def test_otro_metodo_da_405(cliente: TestClient, metodo: str, ruta_api: str) -> None:
    cabeceras = POST if metodo == "POST" else {}
    respuesta = cliente.request(metodo, ruta_api, headers=cabeceras)
    assert respuesta.status_code == 405
    assert respuesta.headers["cache-control"] == "no-store"
    if metodo != "HEAD":
        assert respuesta.json() == METODO_NO_PERMITIDO


@pytest.mark.parametrize("ruta_api", ["/api/records/", "/api/records/serpiente/x"])
def test_otras_rutas_de_records_no_existen(cliente: TestClient, ruta_api: str) -> None:
    respuesta = cliente.post(ruta_api, content=b'{"marca": 5}', headers=POST)
    assert (respuesta.status_code, respuesta.json()) == (404, {"error": "no-existe"})


def test_las_cabeceras_se_comprueban_antes(cliente: TestClient, ruta: Path) -> None:
    sin_origen = cliente.post(
        "/api/records/serpiente",
        content=b'{"marca": 5}',
        headers={"Content-Type": "application/json"},
    )
    assert sin_origen.status_code == 403
    otro_tipo = cliente.post(
        "/api/records/serpiente",
        content=b'{"marca": 5}',
        headers={**POST, "Content-Type": "text/plain"},
    )
    assert otro_tipo.status_code == 415
    assert not ruta.exists()


# --- 503 ------------------------------------------------------------------------------


def test_sin_escribir_cada_post_valido_da_503_y_no_toca_nada(
    tmp_path: Path, ruta: Path
) -> None:
    ruta.mkdir()
    with cliente_para(tmp_path, ruta) as cliente:
        assert cliente.get("/api/records").json()["aviso"] == (
            "No se pueden leer los récords. Las marcas de esta sesión no se guardarán"
        )
        for juego, marca in [("serpiente", 5), ("buscaminas", 999_999)] * 2:
            respuesta = cliente.post(
                f"/api/records/{juego}",
                content=json.dumps({"marca": marca}),
                headers=POST,
            )
            assert (respuesta.status_code, respuesta.json()) == (
                503,
                SESION_SIN_GUARDAR,
            )
            assert respuesta.headers["cache-control"] == "no-store"
        assert guardar(cliente, "serpiente", 0) == (400, MARCA_NO_VALIDA)
    assert list(ruta.iterdir()) == []


def test_si_falla_la_escritura_503_y_el_siguiente_se_intenta(
    tmp_path: Path, ruta: Path
) -> None:
    crear_base(ruta, [("serpiente", 5, FECHA)])
    with cliente_para(tmp_path, ruta) as cliente:
        hacer_fallar_la_escritura(ruta)
        antes = ruta.read_bytes()
        assert guardar(cliente, "serpiente", 7) == (503, NO_GUARDADA)
        assert guardar(cliente, "serpiente", 8) == (503, NO_GUARDADA)
        assert ruta.read_bytes() == antes
        assert tablas(cliente)["serpiente"] == [{"marca": 5, "fecha": FECHA}]
        ejecutar(ruta, "DROP TRIGGER falla_al_insertar", "DROP TRIGGER falla_al_borrar")
        assert guardar(cliente, "serpiente", 7) == (200, {"puesto": 1})
    assert [fila[2] for fila in filas(ruta)] == [5, 7]


def test_sin_base_si_falla_la_escritura_503_y_sigue_sin_base(
    tmp_path: Path, ruta: Path
) -> None:
    with cliente_para(tmp_path, ruta) as cliente:
        hacer_fallar_la_escritura(ruta)
        assert guardar(cliente, "serpiente", 7) == (503, NO_GUARDADA)
        ruta.rmdir()
        assert cliente.get("/api/records").json()["aviso"] is None
        assert guardar(cliente, "serpiente", 7) == (200, {"puesto": 1})
    assert [fila[2] for fila in filas(ruta)] == [7]


# --- Arranque -------------------------------------------------------------------------


class ServirFalso:
    """Apunta la aplicación que recibiría uvicorn, sin servir."""

    def __init__(self) -> None:
        self.apps: list[object] = []

    def __call__(self, app: object, abierto: object, puerto: int) -> bool:
        self.apps.append(app)
        return True


def test_la_orden_usa_recreativa_bd_y_avisa_de_la_danada(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    base = tmp_path / "otra" / "mia.db"
    base.parent.mkdir()
    base.write_bytes(b"no es una base")
    web = crear_web_de_prueba(tmp_path / "web")
    servir = ServirFalso()
    entorno = {"RECREATIVA_BD": str(base), "RECREATIVA_WEB": str(web)}
    entorno["RECREATIVA_PUERTO"] = "0"  # no vale: no arranca ni toca la base
    assert arrancar(entorno, servir) == 1
    assert base.exists()
    with socket.socket() as prueba:
        prueba.bind(("127.0.0.1", 0))
        entorno["RECREATIVA_PUERTO"] = str(prueba.getsockname()[1])
    assert arrancar(entorno, servir) == 0
    assert not base.exists()
    copias = [p.name for p in base.parent.iterdir()]
    assert len(copias) == 1 and copias[0].startswith("mia.db.danado-")
    assert f"se ha apartado como {copias[0]}" in capsys.readouterr().err


def test_con_el_puerto_ocupado_no_se_toca_la_base(tmp_path: Path) -> None:
    """Si el puerto está ocupado hay otro servidor usando la base: no se aparta."""
    base = tmp_path / "records.sqlite3"
    base.write_bytes(b"no es una base")
    web = crear_web_de_prueba(tmp_path / "web")
    with socket.socket() as ocupado:
        ocupado.bind(("127.0.0.1", 0))
        ocupado.listen()
        entorno = {
            "RECREATIVA_BD": str(base),
            "RECREATIVA_WEB": str(web),
            "RECREATIVA_PUERTO": str(ocupado.getsockname()[1]),
        }
        assert arrancar(entorno, ServirFalso()) == 1
    assert base.read_bytes() == b"no es una base"
    assert [p.name for p in tmp_path.iterdir() if p.is_file()] == ["records.sqlite3"]
