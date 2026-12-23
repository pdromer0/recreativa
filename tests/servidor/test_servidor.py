"""El servidor de la web: arranque, rutas, 404 de la API y comprobación de origen.

Tarea T-03 del hito 2.

Contrato: docs/diseno.md § Contrato de la API («Quién puede llamar» y «Lo demás»).
"""

import os
import socket
import subprocess
import sys
import threading
import time
import tomllib
from collections.abc import Iterator
from pathlib import Path

import pytest
import uvicorn
from peticion_cruda import (
    CONTENIDO_DE_PRUEBA,
    FICHERO_DE_PRUEBA,
    INDICE_DE_PRUEBA,
    crear_web_de_prueba,
    pedir,
)
from starlette.applications import Starlette
from starlette.responses import PlainTextResponse
from starlette.routing import Route
from starlette.testclient import TestClient
from starlette.types import ASGIApp, Receive, Scope, Send

from recreativa.servidor import arranque
from recreativa.servidor.aplicacion import SIN_WEB, crear_aplicacion
from recreativa.servidor.arranque import arrancar
from recreativa.servidor.origen import ComprobacionDeOrigen, comprobar, tipo_json

RAIZ = Path(__file__).resolve().parents[2]
PUERTO = 8765
HOST = f"127.0.0.1:{PUERTO}"
ORIGEN = f"http://127.0.0.1:{PUERTO}"
AJENA = "https://ajena.example"
JSON = "application/json"

LOCAL = [("Host", HOST)]
"""Las cabeceras mínimas de un `GET` admitido."""

POST_LOCAL = [("Host", HOST), ("Origin", ORIGEN), ("Content-Type", JSON)]
"""Las cabeceras mínimas de un `POST` admitido."""

ORIGEN_NO_PERMITIDO = {"error": "origen-no-permitido"}
TIPO_NO_VALIDO = {"error": "tipo-no-valido"}
NO_EXISTE = {"error": "no-existe"}
METODO_NO_PERMITIDO = {"error": "metodo-no-permitido"}

RUTAS_DE_LA_WEB = ["/", "/juego/serpiente", "/records", "/otra/cosa"]
RUTAS_DE_LA_API = ["/api", "/api/", "/api/x", "/api/records/x/y"]
RUTAS_VARIADAS = ["/", f"/{FICHERO_DE_PRUEBA}", "/juego/serpiente", "/api/x"]
"""Rutas de toda clase: la página, un fichero, una ruta de la web y una de la API."""


@pytest.fixture
def web(tmp_path: Path) -> Path:
    return crear_web_de_prueba(tmp_path / "web")


@pytest.fixture
def app(web: Path) -> Starlette:
    return crear_aplicacion(web, PUERTO)


@pytest.fixture
def cliente(app: Starlette) -> Iterator[TestClient]:
    with TestClient(app, base_url=f"http://{HOST}") as cliente:
        yield cliente


def cabeceras_sin_acceso_ajeno(cabeceras: list[tuple[str, str]]) -> bool:
    """Si ninguna cabecera de una respuesta es de CORS (`Access-Control-…`)."""
    return not any(clave.startswith("access-control-") for clave, _ in cabeceras)


# --- Rutas de la web -----------------------------------------------------------------


def test_un_fichero_que_existe_se_devuelve(cliente: TestClient) -> None:
    respuesta = cliente.get(f"/{FICHERO_DE_PRUEBA}")
    assert respuesta.status_code == 200
    assert respuesta.text == CONTENIDO_DE_PRUEBA
    assert respuesta.headers["content-type"].startswith("text/javascript")
    assert "cache-control" not in respuesta.headers


@pytest.mark.parametrize("ruta", [*RUTAS_DE_LA_WEB, "/apix", "/assets", "/index.html"])
def test_las_rutas_de_la_web_dan_el_index(cliente: TestClient, ruta: str) -> None:
    """Con `no-cache`: tras `npm run build`, el navegador no se queda con el viejo."""
    respuesta = cliente.get(ruta)
    assert respuesta.status_code == 200
    assert respuesta.headers["content-type"] == "text/html; charset=utf-8"
    assert respuesta.text == INDICE_DE_PRUEBA
    assert respuesta.headers["cache-control"] == "no-cache"


@pytest.mark.parametrize(
    "ruta",
    [
        "/../fuera.txt",
        "/assets/../../fuera.txt",
        "//fuera.txt",
        "/enlace.txt",
        "/a\x00b",
        "/" + "x" * 300,
    ],
)
def test_nada_de_fuera_de_la_carpeta_se_sirve(
    web: Path, app: Starlette, ruta: str
) -> None:
    """La ruta llega a la app tal cual la deja uvicorn (sin normalizar los `..`)."""
    fuera = web.parent / "fuera.txt"
    fuera.write_text("secreto", encoding="utf-8")
    (web / "enlace.txt").symlink_to(fuera)
    ruta = ruta.replace("//fuera.txt", f"/{fuera}")
    respuesta = pedir(app, "GET", ruta, LOCAL)
    assert respuesta.estado == 200
    assert respuesta.cuerpo.decode() == INDICE_DE_PRUEBA


def test_un_enlace_que_queda_dentro_se_sirve(web: Path, cliente: TestClient) -> None:
    (web / "enlace.js").symlink_to(web / FICHERO_DE_PRUEBA)
    assert cliente.get("/enlace.js").text == CONTENIDO_DE_PRUEBA


def test_sin_index_con_el_servidor_en_marcha_da_503(
    web: Path, cliente: TestClient
) -> None:
    (web / "index.html").unlink()
    respuesta = cliente.get("/juego/serpiente")
    assert respuesta.status_code == 503
    assert respuesta.text == SIN_WEB


# --- Rutas de la API y métodos ------------------------------------------------------


@pytest.mark.parametrize("ruta", RUTAS_DE_LA_API)
@pytest.mark.parametrize(
    ("metodo", "cabeceras"),
    [
        ("GET", LOCAL),
        ("POST", POST_LOCAL),
        ("PUT", LOCAL),
        ("DELETE", LOCAL),
        ("PATCH", LOCAL),
        ("OPTIONS", LOCAL),
        ("HEAD", LOCAL),
        ("PROPFIND", LOCAL),
    ],
)
def test_la_api_sin_ruta_da_404_en_json(
    app: Starlette, ruta: str, metodo: str, cabeceras: list[tuple[str, str]]
) -> None:
    respuesta = pedir(app, metodo, ruta, cabeceras, b'{"marca": 42}')
    assert respuesta.estado == 404
    assert respuesta.cabecera("content-type") == [JSON]
    assert respuesta.cabecera("cache-control") == ["no-store"]
    if metodo != "HEAD":
        assert respuesta.json() == NO_EXISTE


@pytest.mark.parametrize("ruta", [*RUTAS_DE_LA_WEB, f"/{FICHERO_DE_PRUEBA}"])
@pytest.mark.parametrize(
    ("metodo", "cabeceras"),
    [
        ("POST", POST_LOCAL),
        ("PUT", LOCAL),
        ("DELETE", LOCAL),
        ("PATCH", LOCAL),
        ("OPTIONS", LOCAL),
        ("HEAD", LOCAL),
        ("PROPFIND", LOCAL),
    ],
)
def test_otro_metodo_fuera_de_la_api_da_405(
    app: Starlette, ruta: str, metodo: str, cabeceras: list[tuple[str, str]]
) -> None:
    respuesta = pedir(app, metodo, ruta, cabeceras, b'{"marca": 42}')
    assert respuesta.estado == 405
    assert respuesta.cabecera("content-type") == [JSON]
    if metodo != "HEAD":
        assert respuesta.json() == METODO_NO_PERMITIDO


def test_toda_respuesta_de_la_api_lleva_no_store() -> None:
    """También la de una ruta propia de la API (las de T-04), lo ponga o no."""

    async def sin_cache(_: object) -> PlainTextResponse:
        return PlainTextResponse("hola")

    async def con_cache(_: object) -> PlainTextResponse:
        return PlainTextResponse("hola", headers={"Cache-Control": "max-age=5"})

    app = Starlette(
        routes=[
            Route("/api/prueba", sin_cache),
            Route("/api/propia", con_cache),
            Route("/web", sin_cache),
        ],
        middleware=[],
    )
    envuelta = ComprobacionDeOrigen(app, PUERTO)
    assert pedir(envuelta, "GET", "/api/prueba", LOCAL).cabecera("cache-control") == [
        "no-store"
    ]
    assert pedir(envuelta, "GET", "/api/propia", LOCAL).cabecera("cache-control") == [
        "no-store"
    ]
    assert pedir(envuelta, "GET", "/web", LOCAL).cabecera("cache-control") == []


def test_no_store_tambien_si_la_ruta_no_manda_cabeceras() -> None:
    """ASGI deja mandar `http.response.start` sin `headers`."""

    async def sin_cabeceras(scope: Scope, receive: Receive, send: Send) -> None:
        await send({"type": "http.response.start", "status": 204})
        await send({"type": "http.response.body", "body": b""})

    envuelta = ComprobacionDeOrigen(sin_cabeceras, PUERTO)
    respuesta = pedir(envuelta, "GET", "/api/vacia", LOCAL)
    assert respuesta.estado == 204
    assert respuesta.cabecera("cache-control") == ["no-store"]


# --- Host ---------------------------------------------------------------------------

HOSTS_AJENOS = [
    "recreativa.example:8765",
    "127.0.0.1:9000",
    "localhost",
    "127.0.0.1",
    "LOCALHOST:8765",
    "localhost:87650",
    "127.0.0.1:8765.ajena.example",
    "ajena.example",
    "[::1]:8765",
    "0.0.0.0:8765",
    "",
]


@pytest.mark.parametrize("ruta", RUTAS_VARIADAS)
@pytest.mark.parametrize("host", HOSTS_AJENOS)
def test_un_host_ajeno_da_403(app: Starlette, ruta: str, host: str) -> None:
    respuesta = pedir(app, "GET", ruta, [("Host", host)])
    assert (respuesta.estado, respuesta.json()) == (403, ORIGEN_NO_PERMITIDO)
    assert respuesta.cabecera("cache-control") == ["no-store"]


@pytest.mark.parametrize("ruta", RUTAS_VARIADAS)
def test_sin_host_da_403(app: Starlette, ruta: str) -> None:
    for version in ("1.0", "1.1"):
        respuesta = pedir(app, "GET", ruta, [], version=version)
        assert (respuesta.estado, respuesta.json()) == (403, ORIGEN_NO_PERMITIDO)


@pytest.mark.parametrize(
    "hosts",
    [
        [HOST, "ajena.example"],
        ["ajena.example", HOST],
        [HOST, HOST],
        [HOST, f"localhost:{PUERTO}"],
    ],
)
def test_host_repetido_da_403(app: Starlette, hosts: list[str]) -> None:
    respuesta = pedir(app, "GET", "/", [("Host", host) for host in hosts])
    assert (respuesta.estado, respuesta.json()) == (403, ORIGEN_NO_PERMITIDO)


@pytest.mark.parametrize("host", [f"localhost:{PUERTO}", HOST])
def test_los_dos_host_locales_se_admiten(app: Starlette, host: str) -> None:
    assert pedir(app, "GET", "/", [("Host", host)]).estado == 200
    assert pedir(app, "GET", "/api/x", [("Host", host)]).estado == 404


def test_el_host_va_con_el_puerto_del_servidor(web: Path) -> None:
    otro = crear_aplicacion(web, 9000)
    assert pedir(otro, "GET", "/", [("Host", "127.0.0.1:9000")]).estado == 200
    assert pedir(otro, "GET", "/", [("Host", HOST)]).estado == 403
    origen = [("Host", "localhost:9000"), ("Origin", ORIGEN)]
    assert pedir(otro, "GET", "/", origen).estado == 403


# --- Origin y Sec-Fetch-Site, en el orden del contrato --------------------------------

ORIGENES_AJENOS = [
    AJENA,
    "null",
    "",
    f"https://127.0.0.1:{PUERTO}",
    f"http://127.0.0.1:{PUERTO}/",
    "http://127.0.0.1:9000",
    f"http://localhost:{PUERTO}.ajena.example",
    f"http://LOCALHOST:{PUERTO}",
    "http://localhost",
]

ORDEN = [
    # (descripción, método, cabeceras, estado, cuerpo)
    ("GET sin Origin", "GET", [], 404, NO_EXISTE),
    (
        "GET con Origin localhost",
        "GET",
        [("Origin", f"http://localhost:{PUERTO}")],
        404,
        NO_EXISTE,
    ),
    ("GET con Origin 127.0.0.1", "GET", [("Origin", ORIGEN)], 404, NO_EXISTE),
    ("GET con Origin ajena", "GET", [("Origin", AJENA)], 403, ORIGEN_NO_PERMITIDO),
    (
        "OPTIONS con Origin ajena",
        "OPTIONS",
        [("Origin", AJENA)],
        403,
        ORIGEN_NO_PERMITIDO,
    ),
    ("PUT con Origin ajena", "PUT", [("Origin", AJENA)], 403, ORIGEN_NO_PERMITIDO),
    ("POST sin Origin", "POST", [("Content-Type", JSON)], 403, ORIGEN_NO_PERMITIDO),
    (
        "POST con Origin ajena",
        "POST",
        [("Origin", AJENA), ("Content-Type", JSON)],
        403,
        ORIGEN_NO_PERMITIDO,
    ),
    (
        "POST con Origin local",
        "POST",
        [("Origin", ORIGEN), ("Content-Type", JSON)],
        404,
        NO_EXISTE,
    ),
    ("sin Sec-Fetch-Site", "GET", [("Origin", ORIGEN)], 404, NO_EXISTE),
    (
        "Sec-Fetch-Site same-origin",
        "GET",
        [("Sec-Fetch-Site", "same-origin")],
        404,
        NO_EXISTE,
    ),
    ("Sec-Fetch-Site none", "GET", [("Sec-Fetch-Site", "none")], 404, NO_EXISTE),
    (
        "Sec-Fetch-Site cross-site",
        "GET",
        [("Sec-Fetch-Site", "cross-site")],
        403,
        ORIGEN_NO_PERMITIDO,
    ),
    (
        "Sec-Fetch-Site same-site",
        "GET",
        [("Sec-Fetch-Site", "same-site")],
        403,
        ORIGEN_NO_PERMITIDO,
    ),
    ("Sec-Fetch-Site vacía", "GET", [("Sec-Fetch-Site", "")], 403, ORIGEN_NO_PERMITIDO),
    (
        "Sec-Fetch-Site en mayúsculas",
        "GET",
        [("Sec-Fetch-Site", "Same-Origin")],
        403,
        ORIGEN_NO_PERMITIDO,
    ),
    (
        "POST same-origin",
        "POST",
        [("Origin", ORIGEN), ("Sec-Fetch-Site", "same-origin"), ("Content-Type", JSON)],
        404,
        NO_EXISTE,
    ),
    (
        "POST cross-site con Origin local",
        "POST",
        [("Origin", ORIGEN), ("Sec-Fetch-Site", "cross-site"), ("Content-Type", JSON)],
        403,
        ORIGEN_NO_PERMITIDO,
    ),
    # El orden: Host, Origin y Sec-Fetch-Site responden antes que el Content-Type.
    (
        "POST con Origin ajena y otro tipo",
        "POST",
        [("Origin", AJENA), ("Content-Type", "text/plain")],
        403,
        ORIGEN_NO_PERMITIDO,
    ),
    ("POST sin Origin ni tipo", "POST", [], 403, ORIGEN_NO_PERMITIDO),
    (
        "POST cross-site y otro tipo",
        "POST",
        [
            ("Origin", ORIGEN),
            ("Sec-Fetch-Site", "cross-site"),
            ("Content-Type", "text/plain"),
        ],
        403,
        ORIGEN_NO_PERMITIDO,
    ),
    (
        "POST local con otro tipo",
        "POST",
        [("Origin", ORIGEN), ("Content-Type", "text/plain")],
        415,
        TIPO_NO_VALIDO,
    ),
    ("POST local sin tipo", "POST", [("Origin", ORIGEN)], 415, TIPO_NO_VALIDO),
]


@pytest.mark.parametrize(
    ("metodo", "cabeceras", "estado", "cuerpo"),
    [fila[1:] for fila in ORDEN],
    ids=[fila[0] for fila in ORDEN],
)
@pytest.mark.parametrize("host", [True, False], ids=["host-local", "host-ajeno"])
def test_origin_y_sec_fetch_site_en_orden(
    app: Starlette,
    metodo: str,
    cabeceras: list[tuple[str, str]],
    estado: int,
    cuerpo: dict[str, str],
    host: bool,
) -> None:
    """Sobre `/api/x`: lo admitido llega a la ruta (404); con un `Host` ajeno, todo da
    403, porque `Host` se comprueba primero."""
    delante = [("Host", HOST if host else "ajena.example:8765")]
    respuesta = pedir(app, metodo, "/api/x", delante + cabeceras, b'{"marca": 42}')
    if not host:
        estado, cuerpo = 403, ORIGEN_NO_PERMITIDO
    assert (respuesta.estado, respuesta.json()) == (estado, cuerpo)


@pytest.mark.parametrize("origen", ORIGENES_AJENOS)
@pytest.mark.parametrize("metodo", ["GET", "POST"])
def test_un_origin_ajeno_da_403(app: Starlette, origen: str, metodo: str) -> None:
    cabeceras = [("Host", HOST), ("Origin", origen), ("Content-Type", JSON)]
    respuesta = pedir(app, metodo, "/api/x", cabeceras)
    assert (respuesta.estado, respuesta.json()) == (403, ORIGEN_NO_PERMITIDO)


@pytest.mark.parametrize(
    ("nombre", "valores"),
    [
        ("Origin", [ORIGEN, AJENA]),
        ("Origin", [AJENA, ORIGEN]),
        ("Origin", [ORIGEN, ORIGEN]),
        ("Sec-Fetch-Site", ["same-origin", "cross-site"]),
        ("Sec-Fetch-Site", ["same-origin", "same-origin"]),
    ],
)
@pytest.mark.parametrize("metodo", ["GET", "POST"])
def test_origin_o_sec_fetch_site_repetidas_dan_403(
    app: Starlette, nombre: str, valores: list[str], metodo: str
) -> None:
    cabeceras = [("Host", HOST), ("Content-Type", JSON)]
    if nombre != "Origin":
        cabeceras.append(("Origin", ORIGEN))
    cabeceras += [(nombre, valor) for valor in valores]
    respuesta = pedir(app, metodo, "/api/x", cabeceras)
    assert (respuesta.estado, respuesta.json()) == (403, ORIGEN_NO_PERMITIDO)


@pytest.mark.parametrize("ruta", RUTAS_VARIADAS)
def test_la_comprobacion_vale_tambien_para_los_ficheros(
    app: Starlette, ruta: str
) -> None:
    for cabeceras in (
        [("Host", HOST), ("Origin", AJENA)],
        [("Host", HOST), ("Sec-Fetch-Site", "cross-site")],
    ):
        respuesta = pedir(app, "GET", ruta, cabeceras)
        assert (respuesta.estado, respuesta.json()) == (403, ORIGEN_NO_PERMITIDO)


# --- Content-Type -------------------------------------------------------------------

TIPOS_ADMITIDOS = [
    "application/json",
    "application/json; charset=utf-8",
    "application/json;charset=UTF-8",
    "application/json ; charset = utf-8",
    "Application/JSON",
]

TIPOS_NO_ADMITIDOS = [
    "text/plain",
    "text/plain; charset=utf-8",
    "application/x-www-form-urlencoded",
    "multipart/form-data; boundary=x",
    "application/json-patch+json",
    "application/jsonx",
    "application/json; charset=latin-1",
    "application/json; charset=utf-8; x=1",
    "application/json;",
    'application/json; charset="utf-8"',
    "application/json; charset",
    "application/json, text/plain",
    "",
]


@pytest.mark.parametrize("tipo", TIPOS_ADMITIDOS)
def test_tipos_admitidos(app: Starlette, tipo: str) -> None:
    assert tipo_json(tipo)
    cabeceras = [("Host", HOST), ("Origin", ORIGEN), ("Content-Type", tipo)]
    respuesta = pedir(app, "POST", "/api/x", cabeceras, b'{"marca": 42}')
    assert (respuesta.estado, respuesta.json()) == (404, NO_EXISTE)


@pytest.mark.parametrize("ruta", ["/api/x", "/api/records/serpiente", "/", "/records"])
@pytest.mark.parametrize("tipo", TIPOS_NO_ADMITIDOS)
def test_otro_tipo_en_un_post_da_415(app: Starlette, ruta: str, tipo: str) -> None:
    assert not tipo_json(tipo)
    cabeceras = [("Host", HOST), ("Origin", ORIGEN), ("Content-Type", tipo)]
    respuesta = pedir(app, "POST", ruta, cabeceras, b'{"marca": 42}')
    assert (respuesta.estado, respuesta.json()) == (415, TIPO_NO_VALIDO)
    assert respuesta.cabecera("cache-control") == ["no-store"]


def test_content_type_repetido_da_415(app: Starlette) -> None:
    cabeceras = [*POST_LOCAL, ("Content-Type", JSON)]
    respuesta = pedir(app, "POST", "/api/x", cabeceras)
    assert (respuesta.estado, respuesta.json()) == (415, TIPO_NO_VALIDO)


def test_el_content_type_solo_cuenta_en_un_post(app: Starlette) -> None:
    cabeceras = [("Host", HOST), ("Content-Type", "text/plain")]
    assert pedir(app, "GET", "/", cabeceras).estado == 200
    assert pedir(app, "PUT", "/api/x", cabeceras).estado == 404


def test_comprobar_sin_aplicacion() -> None:
    """La función pura, con nombres de cabecera en mayúsculas y minúsculas."""
    assert comprobar("GET", [("HOST", HOST)], PUERTO) is None
    assert comprobar("POST", [("host", HOST), ("ORIGIN", ORIGEN)], PUERTO) == (
        "tipo-no-valido"
    )
    assert comprobar("POST", [("host", HOST)], PUERTO) == "origen-no-permitido"


# --- Sin CORS -----------------------------------------------------------------------

PETICIONES_CORS = [
    (
        "OPTIONS",
        "/api/records/serpiente",
        [
            ("Origin", AJENA),
            ("Access-Control-Request-Method", "POST"),
            ("Access-Control-Request-Headers", "content-type"),
        ],
    ),
    (
        "OPTIONS",
        "/api/records/serpiente",
        [
            ("Origin", ORIGEN),
            ("Access-Control-Request-Method", "POST"),
            ("Access-Control-Request-Headers", "content-type"),
        ],
    ),
    ("OPTIONS", "/", [("Origin", ORIGEN), ("Access-Control-Request-Method", "GET")]),
    ("OPTIONS", "/api/x", []),
    ("GET", "/", [("Origin", ORIGEN)]),
    ("GET", f"/{FICHERO_DE_PRUEBA}", [("Origin", f"http://localhost:{PUERTO}")]),
    ("GET", "/api/records", [("Origin", AJENA)]),
    ("POST", "/api/records/serpiente", [("Origin", ORIGEN), ("Content-Type", JSON)]),
    (
        "POST",
        "/api/records/serpiente",
        [("Origin", ORIGEN), ("Content-Type", "text/plain")],
    ),
    ("POST", "/", [("Origin", ORIGEN), ("Content-Type", JSON)]),
]


@pytest.mark.parametrize(("metodo", "ruta", "cabeceras"), PETICIONES_CORS)
def test_ninguna_respuesta_lleva_access_control(
    app: Starlette, metodo: str, ruta: str, cabeceras: list[tuple[str, str]]
) -> None:
    respuesta = pedir(app, metodo, ruta, [("Host", HOST), *cabeceras], b"{}")
    assert respuesta.estado in {200, 400, 403, 404, 405, 415}  # 400: `{}` no es marca
    assert cabeceras_sin_acceso_ajeno(respuesta.cabeceras)


# --- Arranque -----------------------------------------------------------------------


class ServirFalso:
    """Apunta lo que recibe `servir` en vez de servir."""

    def __init__(self, arranca: bool = True) -> None:
        self.arranca = arranca
        self.llamadas: list[tuple[ASGIApp, tuple[str, int], int]] = []

    def __call__(self, app: ASGIApp, abierto: socket.socket, puerto: int) -> bool:
        self.llamadas.append((app, abierto.getsockname(), puerto))
        return self.arranca


def puerto_libre() -> int:
    with socket.socket() as prueba:
        prueba.bind(("127.0.0.1", 0))
        return prueba.getsockname()[1]


def test_arranca_en_127_0_0_1_con_el_puerto_de_la_variable(
    web: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    puerto = puerto_libre()
    servir = ServirFalso()
    entorno = {"RECREATIVA_PUERTO": str(puerto), "RECREATIVA_WEB": str(web)}
    assert arrancar(entorno, servir) == 0
    [(app, direccion, recibido)] = servir.llamadas
    assert direccion == ("127.0.0.1", puerto)
    assert recibido == puerto
    assert f"http://localhost:{puerto}" in capsys.readouterr().out
    cabeceras = [("Host", f"localhost:{puerto}")]
    assert pedir(app, "GET", "/", cabeceras).cuerpo.decode() == INDICE_DE_PRUEBA
    respuesta = pedir(app, "GET", f"/{FICHERO_DE_PRUEBA}", cabeceras)
    assert respuesta.cuerpo.decode() == CONTENIDO_DE_PRUEBA
    assert pedir(app, "GET", "/", LOCAL).estado == 403


def test_el_puerto_queda_libre_al_acabar(web: Path) -> None:
    puerto = puerto_libre()
    entorno = {"RECREATIVA_PUERTO": str(puerto), "RECREATIVA_WEB": str(web)}
    assert arrancar(entorno, ServirFalso()) == 0
    assert arrancar(entorno, ServirFalso()) == 0


def test_sin_variables_usa_8765_y_la_web_del_repositorio() -> None:
    assert arranque.leer_puerto({}) == 8765
    assert arranque.carpeta_web({}) == RAIZ / "web" / "dist" / "client"


def test_una_web_relativa_es_desde_la_carpeta_actual(
    web: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.chdir(web.parent)
    assert arranque.carpeta_web({"RECREATIVA_WEB": "web"}) == web


def test_si_uvicorn_no_arranca_sale_con_1(web: Path) -> None:
    entorno = {"RECREATIVA_PUERTO": str(puerto_libre()), "RECREATIVA_WEB": str(web)}
    assert arrancar(entorno, ServirFalso(arranca=False)) == 1


@pytest.mark.parametrize(
    "valor", ["", "abc", "0", "65536", "70000", "-1", "87 65", "٨٧٦٥", "123456"]
)
def test_un_puerto_no_valido_no_arranca(
    web: Path, valor: str, capsys: pytest.CaptureFixture[str]
) -> None:
    servir = ServirFalso()
    entorno = {"RECREATIVA_PUERTO": valor, "RECREATIVA_WEB": str(web)}
    assert arrancar(entorno, servir) == 1
    assert servir.llamadas == []
    error = capsys.readouterr().err
    assert f"RECREATIVA_PUERTO vale «{valor}»" in error
    assert "entre 1 y 65535" in error


@pytest.mark.parametrize("contenido", ["nada", "sin-index"])
def test_sin_la_web_construida_no_arranca(
    tmp_path: Path, contenido: str, capsys: pytest.CaptureFixture[str]
) -> None:
    carpeta = tmp_path / "client"
    if contenido == "sin-index":
        carpeta.mkdir()
        (carpeta / "otro.js").write_text("", encoding="utf-8")
    servir = ServirFalso()
    entorno = {"RECREATIVA_PUERTO": str(puerto_libre()), "RECREATIVA_WEB": str(carpeta)}
    assert arrancar(entorno, servir) == 1
    assert servir.llamadas == []
    error = capsys.readouterr().err
    assert f"No encuentro la web construida en {carpeta}" in error
    assert "npm run build" in error


def test_un_index_enlazado_fuera_no_arranca(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    """La misma regla que al servirlo: si no, arrancaría y daría 503 en cada página."""
    carpeta = tmp_path / "client"
    carpeta.mkdir()
    fuera = tmp_path / "index.html"
    fuera.write_text(INDICE_DE_PRUEBA, encoding="utf-8")
    (carpeta / "index.html").symlink_to(fuera)
    entorno = {"RECREATIVA_PUERTO": str(puerto_libre()), "RECREATIVA_WEB": str(carpeta)}
    assert arrancar(entorno, ServirFalso()) == 1
    assert "No encuentro la web construida" in capsys.readouterr().err


def test_una_web_vacia_no_arranca(capsys: pytest.CaptureFixture[str]) -> None:
    assert arrancar({"RECREATIVA_WEB": ""}, ServirFalso()) == 1
    assert "RECREATIVA_WEB está vacía" in capsys.readouterr().err


def test_el_puerto_80_no_arranca(web: Path, capsys: pytest.CaptureFixture[str]) -> None:
    """El navegador no pone `:80` en `Host`: todas las peticiones darían 403."""
    servir = ServirFalso()
    assert (
        arrancar({"RECREATIVA_PUERTO": "80", "RECREATIVA_WEB": str(web)}, servir) == 1
    )
    assert servir.llamadas == []
    assert "RECREATIVA_PUERTO no puede ser 80" in capsys.readouterr().err
    assert arranque.leer_puerto({"RECREATIVA_PUERTO": "81"}) == 81


class ServidorFalso:
    """Sustituye a `uvicorn.Server`: apunta la configuración y simula su `run`."""

    creados: list[ServidorFalso] = []

    def __init__(self, config: uvicorn.Config) -> None:
        self.config = config
        self.started = False
        self.sockets: list[socket.socket] | None = None
        ServidorFalso.creados.append(self)

    def run(self, sockets: list[socket.socket] | None = None) -> None:
        self.sockets = sockets
        if self.config.port != 1:
            self.started = True
            # Así acaba uvicorn tras parar con Ctrl+C: vuelve a lanzar la señal.
            raise KeyboardInterrupt


def test_servir_con_la_configuracion_y_ctrl_c(
    monkeypatch: pytest.MonkeyPatch, app: Starlette
) -> None:
    ServidorFalso.creados.clear()
    monkeypatch.setattr(uvicorn, "Server", ServidorFalso)
    with socket.socket() as abierto:
        assert arranque.servir(app, abierto, 8766) is True
        assert arranque.servir(app, abierto, 1) is False
        [arranco, no_arranco] = ServidorFalso.creados
        assert arranco.sockets == [abierto]
    configuracion = arranco.config
    assert configuracion.app is app
    assert (configuracion.host, configuracion.port) == ("127.0.0.1", 8766)
    assert configuracion.proxy_headers is False
    assert configuracion.server_header is False
    assert configuracion.ws == "none"
    assert no_arranco.config.port == 1


def test_con_el_puerto_ocupado_no_arranca(
    web: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    with socket.socket() as ocupado:
        ocupado.bind(("127.0.0.1", 0))
        ocupado.listen()
        puerto = ocupado.getsockname()[1]
        servir = ServirFalso()
        entorno = {"RECREATIVA_PUERTO": str(puerto), "RECREATIVA_WEB": str(web)}
        assert arrancar(entorno, servir) == 1
    assert servir.llamadas == []
    error = capsys.readouterr().err
    assert f"El puerto {puerto} de 127.0.0.1 está ocupado" in error
    assert "RECREATIVA_PUERTO=OTRO uv run recreativa-web" in error


def test_main_sale_con_el_codigo_de_arrancar(monkeypatch: pytest.MonkeyPatch) -> None:
    recibido: list[object] = []

    def falso(entorno: object) -> int:
        recibido.append(entorno)
        return 1

    monkeypatch.setattr(arranque, "arrancar", falso)
    with pytest.raises(SystemExit) as salida:
        arranque.main()
    assert salida.value.code == 1
    assert recibido == [os.environ]


def test_la_orden_recreativa_web_es_main() -> None:
    with (RAIZ / "pyproject.toml").open("rb") as fichero:
        scripts = tomllib.load(fichero)["project"]["scripts"]
    assert scripts["recreativa-web"] == "recreativa.servidor.arranque:main"
    assert scripts["recreativa"] == "recreativa.app:main"


def test_la_orden_instalada_sin_web_sale_con_1(tmp_path: Path) -> None:
    """El `recreativa-web` que instala uv junto al Python de los tests."""
    orden = Path(sys.executable).parent / "recreativa-web"
    entorno = {**os.environ, "RECREATIVA_WEB": str(tmp_path)}
    entorno.pop("RECREATIVA_PUERTO", None)
    hecho = subprocess.run(
        [str(orden)], env=entorno, capture_output=True, text=True, timeout=30
    )
    assert hecho.returncode == 1
    assert f"No encuentro la web construida en {tmp_path}" in hecho.stderr


# --- El servidor de verdad ----------------------------------------------------------


def pedir_por_socket(puerto: int, peticion: bytes) -> bytes:
    with socket.create_connection(("127.0.0.1", puerto), timeout=10) as conexion:
        conexion.sendall(peticion)
        recibido = b""
        while trozo := conexion.recv(65536):
            recibido += trozo
    return recibido


def test_el_servidor_de_verdad(web: Path) -> None:
    """uvicorn, con la configuración y el *socket* de la orden, en un hilo."""
    puerto = puerto_libre()
    abierto = arranque.abrir_puerto(puerto)
    assert abierto.getsockname() == ("127.0.0.1", puerto)
    servidor = uvicorn.Server(
        arranque.configuracion(crear_aplicacion(web, puerto), puerto)
    )
    hilo = threading.Thread(target=servidor.run, kwargs={"sockets": [abierto]})
    hilo.start()
    try:
        limite = time.monotonic() + 10
        while not servidor.started and time.monotonic() < limite:
            time.sleep(0.01)
        assert servidor.started

        local = f"Host: localhost:{puerto}\r\nConnection: close\r\n"
        bien = pedir_por_socket(
            puerto, f"GET /records HTTP/1.1\r\n{local}\r\n".encode()
        )
        assert bien.startswith(b"HTTP/1.1 200 ")
        assert b"content-type: text/html; charset=utf-8" in bien
        assert bien.endswith(INDICE_DE_PRUEBA.encode())

        cabeceras = f"Host: ajena.example:{puerto}\r\nConnection: close\r\n"
        ajeno = pedir_por_socket(puerto, f"GET / HTTP/1.1\r\n{cabeceras}\r\n".encode())
        assert ajeno.startswith(b"HTTP/1.1 403 ")
        assert ajeno.endswith(b'{"error":"origen-no-permitido"}')

        # Sin Host: en HTTP/1.0 llega a la aplicación (403); en HTTP/1.1 lo rechaza
        # h11 con 400 antes de llegar a ella. En ningún caso se sirve la web.
        sin_host_10 = pedir_por_socket(puerto, b"GET / HTTP/1.0\r\n\r\n")
        assert sin_host_10.startswith(b"HTTP/1.1 403 ")
        sin_host_11 = pedir_por_socket(
            puerto, b"GET / HTTP/1.1\r\nConnection: close\r\n\r\n"
        )
        assert sin_host_11.startswith(b"HTTP/1.1 400 ")
        assert INDICE_DE_PRUEBA.encode() not in sin_host_11

        sin_servidor = pedir_por_socket(
            puerto, f"GET /api/x HTTP/1.1\r\n{local}\r\n".encode()
        )
        assert b"server:" not in sin_servidor.lower()
        assert b"cache-control: no-store" in sin_servidor
    finally:
        servidor.should_exit = True
        hilo.join(timeout=10)
        abierto.close()
    assert not hilo.is_alive()
