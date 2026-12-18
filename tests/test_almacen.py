"""Almacén de récords (T-02, hito-1.md#récords y diseno.md#datos).

Ruta, formato, ausente, dañado, ilegible, no escribible y una sola ventana.
"""

import json
import os
import stat
import tempfile
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import date, datetime
from pathlib import Path
from typing import NoReturn

import pytest

from recreativa import almacen as modulo_almacen
from recreativa import catalogo
from recreativa.almacen import NO_SE_GUARDARAN, Almacen, ruta
from recreativa.catalogo import EntradaJuego
from recreativa.reglas.juego import Juego
from recreativa.reglas.records import Entrada

DIA = date(2026, 12, 17)
OTRO_DIA = date(2026, 12, 18)
HORA = datetime(2026, 12, 18, 15, 30, 0)
APARTADO = "records.json.danado-20261218-153000"

ES_ROOT = hasattr(os, "geteuid") and os.geteuid() == 0
sin_root = pytest.mark.skipif(
    ES_ROOT, reason="root no respeta los permisos de ficheros"
)


def _sin_juego(semilla: int) -> Juego:
    raise NotImplementedError


def _juego(id_juego: str, menor_es_mejor: bool) -> EntradaJuego:
    return EntradaJuego(
        id=id_juego,
        nombre=id_juego.capitalize(),
        crear=_sin_juego,
        menor_es_mejor=menor_es_mejor,
        teclas=(),
        formato_marca=str,
    )


CATALOGO_PRUEBA = (_juego("puntos", False), _juego("tiempo", True))
"""Un juego en cada sentido: «puntos», mayor es mejor; «tiempo», menor es mejor."""


def _entradas(*pares: tuple[int, str]) -> list[dict[str, object]]:
    return [{"marca": m, "fecha": f} for m, f in pares]


def _fichero(juegos: dict[str, list[dict[str, object]]]) -> bytes:
    return json.dumps({"version": 1, "juegos": juegos}, indent=2).encode("utf-8")


def _json(ruta_fichero: Path) -> object:
    return json.loads(ruta_fichero.read_bytes().decode("utf-8"))


def _almacen(ruta_fichero: Path | None = None) -> Almacen:
    return Almacen(ruta_fichero, CATALOGO_PRUEBA)


def _falla(*_: object, **__: object) -> NoReturn:
    raise OSError("fallo simulado")


@contextmanager
def _con_fallo(
    monkeypatch: pytest.MonkeyPatch, objeto: object, nombre: str
) -> Iterator[None]:
    """Sustituye `objeto.nombre` por `_falla` dentro del bloque.

    Con `monkeypatch.context()` y nunca con `monkeypatch.undo()`, que desharía también
    las variables de entorno del fixture `autouse` y dejaría la ruta real de récords.
    """
    with monkeypatch.context() as m:
        m.setattr(objeto, nombre, _falla)
        yield


@contextmanager
def _permisos(carpeta_o_fichero: Path, modo: int) -> Iterator[None]:
    """Cambia los permisos y los devuelve al salir, aunque el test falle."""
    antes = stat.S_IMODE(carpeta_o_fichero.stat().st_mode)
    carpeta_o_fichero.chmod(modo)
    try:
        yield
    finally:
        carpeta_o_fichero.chmod(antes)


def _temporales(carpeta: Path) -> list[str]:
    return sorted(p.name for p in carpeta.iterdir() if p.name.endswith(".tmp"))


@pytest.fixture
def fichero(tmp_path: Path) -> Path:
    """La ruta del fixture `autouse`: `tmp_path / "records.json"`."""
    return tmp_path / "records.json"


# --- ruta() ---


def test_ruta_usa_recreativa_records(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    monkeypatch.setenv("RECREATIVA_RECORDS", str(tmp_path / "otro" / "r.json"))
    monkeypatch.setenv("XDG_DATA_HOME", str(tmp_path / "xdg"))
    assert ruta() == tmp_path / "otro" / "r.json"


def test_sin_recreativa_records_usa_xdg_data_home(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    monkeypatch.delenv("RECREATIVA_RECORDS")
    monkeypatch.setenv("XDG_DATA_HOME", str(tmp_path / "xdg"))
    assert ruta() == tmp_path / "xdg" / "recreativa" / "records.json"


def test_sin_xdg_data_home_usa_home(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    monkeypatch.delenv("RECREATIVA_RECORDS")
    monkeypatch.delenv("XDG_DATA_HOME")
    monkeypatch.setenv("HOME", str(tmp_path / "casa"))
    esperada = tmp_path / "casa" / ".local" / "share" / "recreativa" / "records.json"
    assert ruta() == esperada


@pytest.mark.parametrize("xdg", ["", "relativa/datos"])
def test_xdg_data_home_vacia_o_relativa_no_cuenta(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path, xdg: str
) -> None:
    monkeypatch.setenv("RECREATIVA_RECORDS", "")
    monkeypatch.setenv("XDG_DATA_HOME", xdg)
    monkeypatch.setenv("HOME", str(tmp_path / "casa"))
    esperada = tmp_path / "casa" / ".local" / "share" / "recreativa" / "records.json"
    assert ruta() == esperada


def test_almacen_sin_ruta_la_calcula_al_crearse(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    monkeypatch.setenv("RECREATIVA_RECORDS", str(tmp_path / "elegida.json"))
    almacen = _almacen()
    almacen.cargar()
    almacen.guardar_marca("puntos", 5, DIA, False)
    assert (tmp_path / "elegida.json").exists()
    assert not (tmp_path / "records.json").exists()


def test_recreativa_records_con_virgulilla_usa_home(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    monkeypatch.setenv("HOME", str(tmp_path / "casa"))
    monkeypatch.setenv("RECREATIVA_RECORDS", "~/r.json")
    assert ruta() == tmp_path / "casa" / "r.json"


def test_una_ruta_relativa_se_fija_al_crear_el_almacen(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    (tmp_path / "a").mkdir()
    (tmp_path / "b").mkdir()
    monkeypatch.chdir(tmp_path / "a")
    almacen = _almacen(Path("relativa.json"))
    almacen.cargar()
    monkeypatch.chdir(tmp_path / "b")
    almacen.guardar_marca("puntos", 5, DIA, False)
    assert (tmp_path / "a" / "relativa.json").exists()
    assert list((tmp_path / "b").iterdir()) == []


# --- Fichero ausente ---


def test_fichero_ausente_no_crea_nada(tmp_path: Path) -> None:
    carpeta = tmp_path / "nueva"
    assert not carpeta.exists()
    almacen = _almacen(carpeta / "records.json")
    assert almacen.cargar() is None
    assert almacen.tablas == {}
    assert not carpeta.exists()


# --- Fichero dañado ---

BIEN = _entradas((5, "2026-12-17"))
BIEN_9 = _entradas((9, "2026-12-17"))
ONCE = _entradas(*((n, "2026-12-17") for n in range(11, 0, -1)))


def _con(**raiz: object) -> bytes:
    return json.dumps(raiz).encode("utf-8")


def _con_juego(tabla: object, id_juego: str = "puntos") -> bytes:
    return _con(version=1, juegos={id_juego: tabla})


def _con_entrada(**entrada: object) -> bytes:
    return _con_juego([entrada])


VALIDO = _fichero({"puntos": BIEN})

DANADOS: dict[str, bytes] = {
    "no es JSON": b"{esto no es json",
    "vacio": b"",
    "no es UTF-8": b'{"version": 1, "juegos": {"\xff\xfe": []}}',
    "UTF-16": VALIDO.decode("utf-8").encode("utf-16"),
    "BOM de UTF-8": b"\xef\xbb\xbf" + VALIDO,
    "sin version": _con(juegos={"puntos": BIEN}),
    "version 2": _con(version=2, juegos={"puntos": BIEN}),
    "version texto": _con(version="1", juegos={"puntos": BIEN}),
    "version decimal": _con(version=1.0, juegos={"puntos": BIEN}),
    "version booleana": _con(version=True, juegos={"puntos": BIEN}),
    "marca texto": _con_entrada(marca="5", fecha="2026-12-17"),
    "marca decimal": _con_entrada(marca=5.5, fecha="2026-12-17"),
    "marca 0": _con_entrada(marca=0, fecha="2026-12-17"),
    "marca negativa": _con_entrada(marca=-1, fecha="2026-12-17"),
    "marca booleana": _con_entrada(marca=True, fecha="2026-12-17"),
    "marca nula": _con_entrada(marca=None, fecha="2026-12-17"),
    "marca NaN": b'{"version": 1, "juegos": {"puntos": [{"marca": NaN, '
    b'"fecha": "2026-12-17"}]}}',
    "fecha DD/MM/AAAA": _con_entrada(marca=5, fecha="17/12/2026"),
    "fecha sin ceros": _con_entrada(marca=5, fecha="2026-2-03"),
    "fecha AAAAMMDD": _con_entrada(marca=5, fecha="20261217"),
    "fecha con hora": _con_entrada(marca=5, fecha="2026-12-17T10:00"),
    "fecha con salto": _con_entrada(marca=5, fecha="2026-12-17\n"),
    "fecha inexistente": _con_entrada(marca=5, fecha="2026-02-30"),
    "fecha numero": _con_entrada(marca=5, fecha=20261217),
    "mas de 10": _con_juego(ONCE),
    "raiz lista": json.dumps([{"version": 1, "juegos": {}}]).encode(),
    "raiz nula": b"null",
    "juegos ausente": _con(version=1),
    "juegos lista": _con(version=1, juegos=[BIEN]),
    "juego no es lista": _con_juego({"marca": 5, "fecha": "2026-12-17"}),
    "entrada no es objeto": _con_juego([5]),
    "entrada sin marca": _con_entrada(fecha="2026-12-17"),
    "entrada sin fecha": _con_entrada(marca=5),
    "entrada con clave de mas": _con_entrada(marca=5, fecha="2026-12-17", n=1),
    "raiz con clave de mas": _con(version=1, juegos={}, extra=1),
    "clave repetida": b'{"version": 1, "juegos": {"puntos": [], "puntos": []}}',
    "id con sustituto suelto": b'{"version": 1, "juegos": {"\\ud800": []}}',
    "anidado sin fin": b"[" * 200_000,
    # Juegos que no están en el catálogo de prueba: se validan igual salvo el orden.
    "desconocido con estructura mala": _con_juego({"a": 1}, "otro"),
    "desconocido con fecha mala": _con_juego(_entradas((5, "2026-13-01")), "otro"),
    "desconocido con marca mala": _con_juego(_entradas((0, "2026-12-17")), "otro"),
    "desconocido con mas de 10": _con_juego(ONCE, "otro"),
}


@pytest.mark.parametrize("contenido", DANADOS.values(), ids=DANADOS.keys())
def test_fichero_danado_se_aparta_intacto(
    fichero: Path, tmp_path: Path, contenido: bytes
) -> None:
    fichero.write_bytes(contenido)
    almacen = _almacen()
    aviso = almacen.cargar(HORA)
    assert isinstance(aviso, str) and aviso
    assert APARTADO in aviso
    assert NO_SE_GUARDARAN not in aviso
    assert almacen.tablas == {}
    assert not fichero.exists()
    assert sorted(p.name for p in tmp_path.iterdir()) == [APARTADO]
    assert (tmp_path / APARTADO).read_bytes() == contenido


def test_el_fichero_valido_de_los_danados_si_se_carga(fichero: Path) -> None:
    """Control: el contenido del que salen los casos dañados es válido."""
    fichero.write_bytes(VALIDO)
    almacen = _almacen()
    assert almacen.cargar(HORA) is None
    assert almacen.tablas == {"puntos": (Entrada(5, DIA),)}
    assert fichero.read_bytes() == VALIDO


def test_sin_hora_el_apartado_usa_la_del_reloj(fichero: Path, tmp_path: Path) -> None:
    fichero.write_bytes(b"roto")
    antes = datetime.now().replace(microsecond=0)
    _almacen().cargar()
    despues = datetime.now()
    [apartado] = [p.name for p in tmp_path.iterdir()]
    sello = datetime.strptime(
        apartado.removeprefix("records.json.danado-"), "%Y%m%d-%H%M%S"
    )
    assert antes <= sello <= despues


def test_colision_al_apartar_anade_2_y_3(fichero: Path, tmp_path: Path) -> None:
    contenidos = [b"primero roto", b"segundo roto", b"tercero roto"]
    for contenido in contenidos:
        fichero.write_bytes(contenido)
        _almacen().cargar(HORA)
    nombres = [APARTADO, f"{APARTADO}-2", f"{APARTADO}-3"]
    assert sorted(p.name for p in tmp_path.iterdir()) == sorted(nombres)
    for nombre, contenido in zip(nombres, contenidos, strict=True):
        assert (tmp_path / nombre).read_bytes() == contenido


def test_un_enlace_roto_con_el_nombre_apartado_tambien_cuenta(
    fichero: Path, tmp_path: Path
) -> None:
    (tmp_path / APARTADO).symlink_to(tmp_path / "no-existe")
    fichero.write_bytes(b"roto")
    aviso = _almacen().cargar(HORA)
    assert aviso is not None and f"{APARTADO}-2" in aviso
    assert (tmp_path / APARTADO).is_symlink()
    assert (tmp_path / f"{APARTADO}-2").read_bytes() == b"roto"


def test_primer_guardado_tras_apartar_escribe_un_fichero_nuevo(
    fichero: Path, tmp_path: Path
) -> None:
    fichero.write_bytes(b"roto")
    almacen = _almacen()
    almacen.cargar(HORA)
    assert almacen.guardar_marca("puntos", 7, DIA, False) == (1, None)
    assert _json(fichero) == {
        "version": 1,
        "juegos": {"puntos": _entradas((7, "2026-12-17"))},
    }
    assert (tmp_path / APARTADO).read_bytes() == b"roto"


# --- Primer guardado y formato ---


def test_primer_guardado_crea_la_carpeta_y_el_fichero(tmp_path: Path) -> None:
    carpeta = tmp_path / "nueva"
    assert not carpeta.exists()
    almacen = _almacen(carpeta / "records.json")
    assert almacen.cargar() is None
    assert almacen.guardar_marca("puntos", 42, DIA, False) == (1, None)
    assert almacen.guardar_marca("tiempo", 734, OTRO_DIA, True) == (1, None)
    assert carpeta.is_dir()
    assert _json(carpeta / "records.json") == {
        "version": 1,
        "juegos": {
            "puntos": [{"marca": 42, "fecha": "2026-12-17"}],
            "tiempo": [{"marca": 734, "fecha": "2026-12-18"}],
        },
    }
    otra = _almacen(carpeta / "records.json")
    assert otra.cargar() is None
    assert otra.tablas == almacen.tablas
    assert otra.tablas == {
        "puntos": (Entrada(42, DIA),),
        "tiempo": (Entrada(734, OTRO_DIA),),
    }


def test_el_fichero_es_utf8_y_conserva_los_ids_con_tilde(fichero: Path) -> None:
    fichero.write_bytes(_fichero({"pañuelo": _entradas((3, "2026-01-02"))}))
    almacen = _almacen()
    assert almacen.cargar() is None
    almacen.guardar_marca("puntos", 1, DIA, False)
    texto = fichero.read_bytes().decode("utf-8")
    assert '"pañuelo"' in texto
    assert _json(fichero) == {
        "version": 1,
        "juegos": {
            "pañuelo": _entradas((3, "2026-01-02")),
            "puntos": _entradas((1, "2026-12-17")),
        },
    }


def test_tablas_es_de_solo_lectura(fichero: Path) -> None:
    almacen = _almacen()
    almacen.cargar()
    almacen.guardar_marca("puntos", 5, DIA, False)
    tablas = almacen.tablas
    with pytest.raises(TypeError):
        tablas["puntos"] = ()  # type: ignore[index]
    assert almacen.tablas == {"puntos": (Entrada(5, DIA),)}


# --- Tablas desordenadas y juegos desconocidos (V1 R-35, V2 R-19) ---


@pytest.mark.parametrize(
    ("id_juego", "esperadas"),
    [
        (
            "puntos",
            [
                (9, "2026-03-01"),
                (5, "2026-05-01"),
                (5, "2026-01-01"),
                (1, "2026-04-01"),
            ],
        ),
        (
            "tiempo",
            [
                (1, "2026-04-01"),
                (5, "2026-05-01"),
                (5, "2026-01-01"),
                (9, "2026-03-01"),
            ],
        ),
    ],
)
def test_tabla_desordenada_se_ordena_al_cargar_sin_aviso(
    fichero: Path, tmp_path: Path, id_juego: str, esperadas: list[tuple[int, str]]
) -> None:
    # Las dos «5» empatan: la segunda tiene una fecha anterior y aun así va detrás.
    desordenada = _entradas(
        (5, "2026-05-01"), (9, "2026-03-01"), (5, "2026-01-01"), (1, "2026-04-01")
    )
    contenido = _fichero({id_juego: desordenada})
    fichero.write_bytes(contenido)
    almacen = _almacen()
    assert almacen.cargar(HORA) is None
    assert almacen.tablas == {
        id_juego: tuple(Entrada(m, date.fromisoformat(f)) for m, f in esperadas)
    }
    assert fichero.read_bytes() == contenido
    assert [p.name for p in tmp_path.iterdir()] == ["records.json"]


@pytest.mark.parametrize(
    "desconocida",
    [
        _entradas((3, "2026-05-01"), (9, "2026-03-01"), (1, "2026-01-01")),
        _entradas((1, "2026-05-01"), (9, "2026-03-01"), (3, "2026-01-01")),
        _entradas((4, "2026-05-01"), (4, "2026-01-01")),
        [],
    ],
    ids=["desordenada", "otro orden", "empate", "vacia"],
)
def test_juego_desconocido_se_conserva_tal_cual(
    fichero: Path, desconocida: list[dict[str, object]]
) -> None:
    fichero.write_bytes(
        _fichero(
            {
                "otro": desconocida,
                "puntos": _entradas((2, "2026-12-01")),
            }
        )
    )
    almacen = _almacen()
    assert almacen.cargar(HORA) is None
    assert almacen.tablas["otro"] == tuple(
        Entrada(e["marca"], date.fromisoformat(e["fecha"]))  # type: ignore[arg-type]
        for e in desconocida
    )
    assert almacen.guardar_marca("puntos", 8, DIA, False) == (1, None)
    datos = _json(fichero)
    assert isinstance(datos, dict)
    assert list(datos["juegos"]) == ["otro", "puntos"]
    assert datos["juegos"]["otro"] == desconocida
    assert datos["juegos"]["puntos"] == _entradas((8, "2026-12-17"), (2, "2026-12-01"))


def test_sin_catalogo_usa_catalogo(
    monkeypatch: pytest.MonkeyPatch, fichero: Path
) -> None:
    contenido = _fichero({"x": _entradas((9, "2026-01-01"), (1, "2026-01-02"))})
    fichero.write_bytes(contenido)

    monkeypatch.setattr(catalogo, "CATALOGO", (_juego("x", True),))
    almacen = Almacen()
    assert almacen.cargar() is None
    assert [e.marca for e in almacen.tablas["x"]] == [1, 9]

    monkeypatch.setattr(catalogo, "CATALOGO", (_juego("x", False),))
    almacen = Almacen(catalogo=None)
    assert almacen.cargar() is None
    assert [e.marca for e in almacen.tablas["x"]] == [9, 1]

    monkeypatch.setattr(catalogo, "CATALOGO", ())
    almacen = Almacen(ruta=None)
    assert almacen.cargar() is None
    assert [e.marca for e in almacen.tablas["x"]] == [9, 1]
    almacen = Almacen(catalogo=(_juego("x", True),))
    assert almacen.cargar() is None
    assert [e.marca for e in almacen.tablas["x"]] == [1, 9]


# --- Una sola ventana ---


def test_guardar_no_vuelve_a_leer_el_fichero(
    monkeypatch: pytest.MonkeyPatch, fichero: Path
) -> None:
    fichero.write_bytes(_fichero({"puntos": _entradas((5, "2026-12-01"))}))
    almacen = _almacen()
    assert almacen.cargar() is None
    # Otro programa escribe en el fichero después de cargar.
    fichero.write_bytes(
        _fichero(
            {
                "puntos": _entradas((5, "2026-12-01")),
                "tiempo": _entradas((99, "2026-12-02")),
            }
        )
    )
    lecturas: list[Path] = []
    leer = Path.read_bytes

    def espia(self: Path) -> bytes:
        lecturas.append(self)
        return leer(self)

    with monkeypatch.context() as m:
        m.setattr(Path, "read_bytes", espia)
        assert almacen.guardar_marca("puntos", 7, DIA, False) == (1, None)
    assert lecturas == []
    assert _json(fichero) == {
        "version": 1,
        "juegos": {"puntos": _entradas((7, "2026-12-17"), (5, "2026-12-01"))},
    }


def test_cargar_dos_veces_no_vuelve_a_leer(fichero: Path, tmp_path: Path) -> None:
    fichero.write_bytes(b"roto")
    almacen = _almacen()
    aviso = almacen.cargar(HORA)
    fichero.write_bytes(_fichero({"puntos": BIEN}))
    assert almacen.cargar(HORA) == aviso
    assert almacen.tablas == {}
    assert sorted(p.name for p in tmp_path.iterdir()) == ["records.json", APARTADO]


def test_guardar_sin_cargar_antes_carga_y_no_pierde_lo_que_habia(
    fichero: Path,
) -> None:
    fichero.write_bytes(_fichero({"tiempo": _entradas((50, "2026-01-01"))}))
    almacen = _almacen()
    assert almacen.guardar_marca("puntos", 3, DIA, False) == (1, None)
    assert _json(fichero) == {
        "version": 1,
        "juegos": {
            "tiempo": _entradas((50, "2026-01-01")),
            "puntos": _entradas((3, "2026-12-17")),
        },
    }


def test_guardar_sin_cargar_un_fichero_ilegible_no_lo_sobrescribe(
    monkeypatch: pytest.MonkeyPatch, fichero: Path
) -> None:
    contenido = _fichero({"tiempo": _entradas((50, "2026-01-01"))})
    fichero.write_bytes(contenido)
    almacen = _almacen()
    with _con_fallo(monkeypatch, Path, "read_bytes"):
        puesto, aviso = almacen.guardar_marca("puntos", 3, DIA, False)
    assert puesto == 1
    assert aviso is not None and NO_SE_GUARDARAN in aviso
    assert aviso.count(NO_SE_GUARDARAN) == 1
    assert fichero.read_bytes() == contenido


def test_una_marca_que_no_entra_no_escribe(fichero: Path, tmp_path: Path) -> None:
    almacen = _almacen()
    almacen.cargar()
    assert almacen.guardar_marca("puntos", 0, DIA, False) == (None, None)
    assert list(tmp_path.iterdir()) == []
    llena = _entradas(*((n, "2026-12-01") for n in range(10, 0, -1)))
    contenido = _fichero({"puntos": llena})
    fichero.write_bytes(contenido)
    almacen = _almacen()
    almacen.cargar()
    fichero.unlink()
    assert almacen.guardar_marca("puntos", 1, DIA, False) == (None, None)
    assert not fichero.exists()


# --- Escritura atómica ---


def test_se_escribe_en_un_temporal_de_la_misma_carpeta(
    monkeypatch: pytest.MonkeyPatch, fichero: Path, tmp_path: Path
) -> None:
    fichero.write_bytes(VALIDO)
    almacen = _almacen()
    almacen.cargar()
    sustituciones: list[tuple[Path, Path]] = []
    sustituir = os.replace

    def espia(origen: str, destino: Path) -> None:
        sustituciones.append((Path(origen), Path(destino)))
        assert Path(origen).read_bytes().startswith(b"{")
        sustituir(origen, destino)

    monkeypatch.setattr(os, "replace", espia)
    almacen.guardar_marca("puntos", 9, DIA, False)
    [(origen, destino)] = sustituciones
    assert destino == fichero
    assert origen.parent == tmp_path
    assert origen != fichero
    assert not origen.exists()
    assert _temporales(tmp_path) == []


def test_si_la_escritura_falla_a_medias_el_anterior_queda_igual(
    monkeypatch: pytest.MonkeyPatch, fichero: Path, tmp_path: Path
) -> None:
    fichero.write_bytes(VALIDO)
    almacen = _almacen()
    almacen.cargar()
    escritos: list[int] = []

    def falla_tras_escribir(descriptor: int) -> NoReturn:
        escritos.append(os.fstat(descriptor).st_size)
        raise OSError("disco lleno")

    with monkeypatch.context() as m:
        m.setattr(os, "fsync", falla_tras_escribir)
        puesto, aviso = almacen.guardar_marca("puntos", 9, DIA, False)
    assert puesto == 1
    assert aviso
    assert escritos and escritos[0] > 0  # el temporal ya tenía datos
    assert fichero.read_bytes() == VALIDO
    assert _temporales(tmp_path) == []


def test_fallo_al_sustituir_avisa_y_el_siguiente_guardado_la_escribe(
    monkeypatch: pytest.MonkeyPatch, fichero: Path, tmp_path: Path
) -> None:
    fichero.write_bytes(VALIDO)
    almacen = _almacen()
    almacen.cargar()
    with _con_fallo(monkeypatch, os, "replace"):
        puesto, aviso = almacen.guardar_marca("puntos", 9, DIA, False)
    assert puesto == 1
    assert aviso
    assert fichero.read_bytes() == VALIDO
    assert _temporales(tmp_path) == []
    assert almacen.tablas["puntos"] == (Entrada(9, DIA), Entrada(5, DIA))
    assert almacen.guardar_marca("tiempo", 300, OTRO_DIA, True) == (1, None)
    assert _json(fichero) == {
        "version": 1,
        "juegos": {
            "puntos": _entradas((9, "2026-12-17"), (5, "2026-12-17")),
            "tiempo": _entradas((300, "2026-12-18")),
        },
    }


def test_se_conservan_los_permisos_del_fichero(fichero: Path) -> None:
    fichero.write_bytes(VALIDO)
    fichero.chmod(0o640)
    almacen = _almacen()
    almacen.cargar()
    almacen.guardar_marca("puntos", 9, DIA, False)
    assert stat.S_IMODE(fichero.stat().st_mode) == 0o640


def test_un_enlace_simbolico_sigue_siendolo_y_se_escribe_su_destino(
    fichero: Path, tmp_path: Path
) -> None:
    destino = tmp_path / "sincronizada" / "records.json"
    destino.parent.mkdir()
    destino.write_bytes(VALIDO)
    fichero.symlink_to(destino)
    almacen = _almacen()
    assert almacen.cargar() is None
    assert almacen.guardar_marca("puntos", 9, DIA, False) == (1, None)
    assert fichero.is_symlink()
    assert _json(destino) == {"version": 1, "juegos": {"puntos": [*BIEN_9, *BIEN]}}
    assert _temporales(tmp_path) == [] and _temporales(destino.parent) == []


def test_si_no_se_puede_abrir_el_temporal_se_cierra_su_descriptor(
    monkeypatch: pytest.MonkeyPatch, fichero: Path, tmp_path: Path
) -> None:
    almacen = _almacen()
    almacen.cargar()
    descriptores: list[int] = []
    crear = tempfile.mkstemp

    def espia(*args: object, **kwargs: object) -> tuple[int, str]:
        descriptor, nombre = crear(*args, **kwargs)  # type: ignore[call-overload]
        descriptores.append(descriptor)
        return descriptor, nombre

    monkeypatch.setattr(tempfile, "mkstemp", espia)
    monkeypatch.setattr(os, "fdopen", _falla)
    assert almacen.guardar_marca("puntos", 9, DIA, False)[1]
    [descriptor] = descriptores
    with pytest.raises(OSError):
        os.fstat(descriptor)
    assert _temporales(tmp_path) == []


def test_una_excepcion_al_cargar_deja_la_sesion_sin_escribir(
    monkeypatch: pytest.MonkeyPatch, fichero: Path
) -> None:
    fichero.write_bytes(VALIDO)

    def sin_memoria(*_: object, **__: object) -> NoReturn:
        raise MemoryError

    almacen = _almacen()
    with monkeypatch.context() as m:
        m.setattr(json, "loads", sin_memoria)
        with pytest.raises(MemoryError):
            almacen.cargar()
    puesto, aviso = almacen.guardar_marca("puntos", 9, DIA, False)
    assert puesto == 1
    assert aviso is not None and NO_SE_GUARDARAN in aviso
    assert fichero.read_bytes() == VALIDO


# --- No escribible ---


def test_no_escribible_simulado_avisa_sin_excepcion(
    monkeypatch: pytest.MonkeyPatch, fichero: Path
) -> None:
    almacen = _almacen()
    almacen.cargar()
    monkeypatch.setattr(tempfile, "mkstemp", _falla)
    puesto, aviso = almacen.guardar_marca("puntos", 4, DIA, False)
    assert puesto == 1
    assert aviso
    assert almacen.tablas == {"puntos": (Entrada(4, DIA),)}
    assert not fichero.exists()


@sin_root
def test_no_escribible_por_permisos_avisa_sin_excepcion(tmp_path: Path) -> None:
    carpeta = tmp_path / "solo-lectura"
    carpeta.mkdir()
    almacen = _almacen(carpeta / "records.json")
    almacen.cargar()
    with _permisos(carpeta, 0o500):
        puesto, aviso = almacen.guardar_marca("puntos", 4, DIA, False)
    assert puesto == 1
    assert aviso
    assert almacen.tablas == {"puntos": (Entrada(4, DIA),)}
    assert list(carpeta.iterdir()) == []


@pytest.mark.parametrize(
    ("id_juego", "marca", "error"),
    [
        ("\ud800", 4, ValueError),
        ("puntos", 7.5, TypeError),
        ("puntos", True, TypeError),
        ("puntos", "7", TypeError),
    ],
)
def test_argumentos_que_no_se_pueden_guardar_no_tocan_la_memoria(
    fichero: Path, id_juego: str, marca: int, error: type[Exception]
) -> None:
    """Un id o una marca imposibles son un error de programa: no envenenan la sesión."""
    almacen = _almacen()
    almacen.cargar()
    with pytest.raises(error):
        almacen.guardar_marca(id_juego, marca, DIA, False)
    assert almacen.tablas == {}
    assert not fichero.exists()
    assert almacen.guardar_marca("puntos", 9, DIA, False) == (1, None)
    assert _json(fichero) == {"version": 1, "juegos": {"puntos": BIEN_9}}


def test_una_fecha_con_hora_se_guarda_solo_con_el_dia(fichero: Path) -> None:
    almacen = _almacen()
    almacen.cargar()
    hora = datetime(2026, 12, 17, 23, 59)
    assert almacen.guardar_marca("puntos", 9, hora, False) == (1, None)
    assert almacen.tablas == {"puntos": (Entrada(9, DIA),)}
    assert _json(fichero) == {"version": 1, "juegos": {"puntos": BIEN_9}}
    assert _almacen().cargar() is None


def test_marca_no_escrita_entra_en_el_siguiente_guardado(
    monkeypatch: pytest.MonkeyPatch, fichero: Path
) -> None:
    almacen = _almacen()
    almacen.cargar()
    with _con_fallo(monkeypatch, os, "replace"):
        assert almacen.guardar_marca("puntos", 4, DIA, False)[1]
    assert almacen.guardar_marca("puntos", 6, OTRO_DIA, False) == (1, None)
    assert _json(fichero) == {
        "version": 1,
        "juegos": {"puntos": _entradas((6, "2026-12-18"), (4, "2026-12-17"))},
    }


def test_lo_pendiente_se_escribe_aunque_la_marca_siguiente_no_entre(
    monkeypatch: pytest.MonkeyPatch, fichero: Path
) -> None:
    almacen = _almacen()
    almacen.cargar()
    with _con_fallo(monkeypatch, os, "replace"):
        assert almacen.guardar_marca("puntos", 4, DIA, False) == (
            1,
            modulo_almacen.AVISO_NO_ESCRITO,
        )
        # Sigue sin poder escribir y la marca nueva no entra: el aviso habla de las
        # pendientes, no de una marca que no ha entrado.
        assert almacen.guardar_marca("puntos", 0, OTRO_DIA, False) == (
            None,
            modulo_almacen.AVISO_PENDIENTES_NO_ESCRITAS,
        )
    assert not fichero.exists()
    assert almacen.guardar_marca("puntos", 0, OTRO_DIA, False) == (None, None)
    assert _json(fichero) == {
        "version": 1,
        "juegos": {"puntos": _entradas((4, "2026-12-17"))},
    }


def test_marcas_iguales_son_dos_entradas(
    monkeypatch: pytest.MonkeyPatch, fichero: Path
) -> None:
    almacen = _almacen()
    almacen.cargar()
    with _con_fallo(monkeypatch, os, "replace"):
        assert almacen.guardar_marca("puntos", 5, DIA, False)[0] == 1
    assert almacen.guardar_marca("puntos", 5, DIA, False) == (2, None)
    dos = _entradas((5, "2026-12-17"), (5, "2026-12-17"))
    assert _json(fichero) == {"version": 1, "juegos": {"puntos": dos}}
    assert almacen.guardar_marca("puntos", 1, OTRO_DIA, False) == (3, None)
    datos = _json(fichero)
    assert isinstance(datos, dict)
    assert datos["juegos"]["puntos"] == [*dos, *_entradas((1, "2026-12-18"))]


def test_escritura_fallida_y_recuperacion(
    monkeypatch: pytest.MonkeyPatch, fichero: Path
) -> None:
    fichero.write_bytes(
        _fichero({"puntos": _entradas((5, "2026-12-01"), (5, "2026-12-01"))})
    )
    almacen = _almacen()
    assert almacen.cargar() is None
    with _con_fallo(monkeypatch, os, "replace"):
        assert almacen.guardar_marca("puntos", 7, DIA, False)[0] == 1
    assert almacen.guardar_marca("puntos", 3, OTRO_DIA, False) == (4, None)
    assert _json(fichero) == {
        "version": 1,
        "juegos": {
            "puntos": _entradas(
                (7, "2026-12-17"),
                (5, "2026-12-01"),
                (5, "2026-12-01"),
                (3, "2026-12-18"),
            )
        },
    }


def test_marca_pendiente_expulsada_no_llega_al_fichero(
    monkeypatch: pytest.MonkeyPatch, fichero: Path
) -> None:
    nueve = _entradas(*((n, "2026-12-01") for n in range(100, 10, -10)))
    fichero.write_bytes(_fichero({"puntos": nueve}))
    almacen = _almacen()
    assert almacen.cargar() is None
    with _con_fallo(monkeypatch, os, "replace"):
        puesto, aviso = almacen.guardar_marca("puntos", 5, DIA, False)
    assert (puesto, bool(aviso)) == (10, True)
    assert almacen.tablas["puntos"][-1] == Entrada(5, DIA)
    assert almacen.guardar_marca("puntos", 200, OTRO_DIA, False) == (1, None)
    esperadas = [*_entradas((200, "2026-12-18")), *nueve]
    assert len(esperadas) == 10
    assert _json(fichero) == {"version": 1, "juegos": {"puntos": esperadas}}
    assert len(almacen.tablas["puntos"]) == 10
    assert Entrada(5, DIA) not in almacen.tablas["puntos"]


def test_danado_al_cargar_y_escritura_fallida(
    monkeypatch: pytest.MonkeyPatch, fichero: Path, tmp_path: Path
) -> None:
    fichero.write_bytes(b"roto")
    almacen = _almacen()
    assert almacen.cargar(HORA)
    assert not fichero.exists()
    with _con_fallo(monkeypatch, os, "replace"):
        assert almacen.guardar_marca("puntos", 5, DIA, False)[1]
    assert almacen.guardar_marca("puntos", 7, OTRO_DIA, False) == (1, None)
    assert _json(fichero) == {
        "version": 1,
        "juegos": {"puntos": _entradas((7, "2026-12-18"), (5, "2026-12-17"))},
    }
    assert (tmp_path / APARTADO).read_bytes() == b"roto"


# --- Fichero que no se puede leer o apartar: la sesión no escribe (V1 R-24) ---


@contextmanager
def _sin_apartar(
    modo: str, monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> Iterator[None]:
    """Que no se pueda apartar: `os.rename` y `os.replace` fallan, o permisos."""
    if modo == "simulado":
        with monkeypatch.context() as m:
            m.setattr(os, "rename", _falla)
            m.setattr(os, "replace", _falla)
            yield
    else:
        with _permisos(tmp_path, 0o500):
            yield


@pytest.mark.parametrize("modo", ["simulado", pytest.param("permisos", marks=sin_root)])
def test_danado_sin_poder_apartarlo_no_se_sobrescribe(
    monkeypatch: pytest.MonkeyPatch, fichero: Path, tmp_path: Path, modo: str
) -> None:
    contenido = b"{roto"
    fichero.write_bytes(contenido)
    almacen = _almacen()
    with _sin_apartar(modo, monkeypatch, tmp_path):
        aviso = almacen.cargar(HORA)
    assert aviso is not None and NO_SE_GUARDARAN in aviso
    assert APARTADO in aviso
    assert fichero.read_bytes() == contenido
    # El impedimento ya no está, pero la sesión no escribe.
    puesto, aviso = almacen.guardar_marca("puntos", 5, DIA, False)
    assert puesto == 1
    assert aviso is not None and NO_SE_GUARDARAN in aviso
    assert almacen.tablas == {"puntos": (Entrada(5, DIA),)}
    assert fichero.read_bytes() == contenido
    assert sorted(p.name for p in tmp_path.iterdir()) == ["records.json"]


@contextmanager
def _ilegible(
    modo: str, monkeypatch: pytest.MonkeyPatch, fichero: Path
) -> Iterator[None]:
    """Que no se pueda leer: `OSError` al leer, o permisos 0o000."""
    if modo == "simulado":
        with _con_fallo(monkeypatch, Path, "read_bytes"):
            yield
    else:
        with _permisos(fichero, 0o000):
            yield


MODOS_ILEGIBLE = ["simulado", pytest.param("permisos", marks=sin_root)]


@pytest.mark.parametrize("modo", MODOS_ILEGIBLE)
def test_ilegible_no_se_sobrescribe(
    monkeypatch: pytest.MonkeyPatch, fichero: Path, tmp_path: Path, modo: str
) -> None:
    contenido = _fichero({"puntos": _entradas((50, "2026-01-01"))})
    fichero.write_bytes(contenido)
    almacen = _almacen()
    with _ilegible(modo, monkeypatch, fichero):
        aviso = almacen.cargar(HORA)
        assert aviso is not None and NO_SE_GUARDARAN in aviso
        puesto, aviso = almacen.guardar_marca("puntos", 5, DIA, False)
    assert puesto == 1
    assert aviso is not None and NO_SE_GUARDARAN in aviso
    assert almacen.tablas == {"puntos": (Entrada(5, DIA),)}
    assert fichero.read_bytes() == contenido
    assert sorted(p.name for p in tmp_path.iterdir()) == ["records.json"]


@pytest.mark.parametrize("modo", MODOS_ILEGIBLE)
def test_sin_reintento_en_la_sesion(
    monkeypatch: pytest.MonkeyPatch, fichero: Path, modo: str
) -> None:
    contenido = _fichero({"puntos": _entradas((50, "2026-01-01"))})
    fichero.write_bytes(contenido)
    almacen = _almacen()
    with _ilegible(modo, monkeypatch, fichero):
        assert almacen.cargar(HORA)
        almacen.guardar_marca("puntos", 5, DIA, False)
    # El fichero vuelve a poder leerse y escribirse: esta sesión sigue sin escribir.
    puesto, aviso = almacen.guardar_marca("puntos", 60, OTRO_DIA, False)
    assert puesto == 1
    assert aviso is not None and NO_SE_GUARDARAN in aviso
    assert fichero.read_bytes() == contenido
    assert almacen.tablas == {"puntos": (Entrada(60, OTRO_DIA), Entrada(5, DIA))}
    # Al abrir otra vez el programa, se lee y se escribe.
    nuevo = _almacen()
    assert nuevo.cargar(HORA) is None
    assert nuevo.guardar_marca("puntos", 7, DIA, False) == (2, None)
    assert _json(fichero) == {
        "version": 1,
        "juegos": {"puntos": _entradas((50, "2026-01-01"), (7, "2026-12-17"))},
    }


def test_un_directorio_en_la_ruta_es_ilegible(tmp_path: Path) -> None:
    carpeta = tmp_path / "records.json"
    carpeta.mkdir()
    almacen = _almacen(carpeta)
    aviso = almacen.cargar(HORA)
    assert aviso is not None and NO_SE_GUARDARAN in aviso
    puesto, aviso = almacen.guardar_marca("puntos", 5, DIA, False)
    assert puesto == 1 and aviso is not None and NO_SE_GUARDARAN in aviso
    assert carpeta.is_dir() and list(carpeta.iterdir()) == []


def test_los_avisos_caben_como_el_de_referencia_de_t08() -> None:
    referencia = (
        "El fichero de récords está dañado y no se ha podido apartar a "
        "records.json.danado-20261218-153000-2. Las marcas de esta sesión no se "
        "guardarán."
    )
    assert modulo_almacen.aviso_sin_apartar(f"{APARTADO}-2") == referencia
    for aviso in (
        modulo_almacen.AVISO_ILEGIBLE,
        modulo_almacen.AVISO_SESION_SIN_GUARDAR,
        modulo_almacen.AVISO_NO_ESCRITO,
        modulo_almacen.AVISO_PENDIENTES_NO_ESCRITAS,
        modulo_almacen.aviso_apartado(f"{APARTADO}-2"),
    ):
        assert len(aviso) <= len(referencia), aviso
