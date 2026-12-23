"""La base de récords de la web, `records.sqlite3` (T-04).

Spec: docs/diseno.md § Datos («Web: `records.sqlite3`») y docs/specs/hito-2.md § Back
(la tabla de estados de la base). Las bases de prueba se escriben con `sqlite3`
directamente (`base_de_prueba.py`).
"""

import os
import sqlite3
import stat
import tempfile
import time
from datetime import datetime
from pathlib import Path
from typing import Any

import pytest
from base_de_prueba import (
    AHORA,
    FALLA_AL_BORRAR,
    FALLA_AL_INSERTAR,
    FECHA,
    Fila,
    crear_base,
    ejecutar,
    filas,
    reloj_fijo,
)

from recreativa.servidor import bd
from recreativa.servidor.arranque import arrancar
from recreativa.servidor.bd import (
    AVISO_ILEGIBLE,
    ESQUEMA,
    NO_GUARDADA,
    NO_SE_GUARDARAN,
    Almacen,
    NoGuardado,
    ruta_bd,
)

COPIA = "records.sqlite3.danado-20261223-153000"
"""El nombre de la copia de una base dañada apartada a las `AHORA`."""

AVISO_COPIA = (
    f"La base de récords estaba dañada: se ha apartado como {COPIA} y se empieza "
    "de cero"
)

ES_ROOT = hasattr(os, "geteuid") and os.geteuid() == 0
"""Como root, los permisos no impiden leer ni renombrar."""


@pytest.fixture
def ruta(tmp_path: Path) -> Path:
    return tmp_path / "records.sqlite3"


def abrir(ruta: Path, ahora: datetime = AHORA) -> Almacen:
    return Almacen.abrir(ruta, reloj_fijo(ahora))


def marcas(almacen: Almacen, juego: str) -> list[int]:
    return [fila.marca for fila in almacen.tablas()[juego]]


def vacias(almacen: Almacen) -> bool:
    return all(tabla == () for tabla in almacen.tablas().values())


# --- Dónde está -----------------------------------------------------------------------


def test_recreativa_bd_sustituye_la_ruta(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    otra = tmp_path / "otra" / "base.db"
    entorno = {"RECREATIVA_BD": str(otra), "XDG_DATA_HOME": "/x", "HOME": "/h"}
    assert ruta_bd(entorno) == otra
    monkeypatch.chdir(tmp_path)
    assert ruta_bd({"RECREATIVA_BD": "relativa.db"}) == tmp_path / "relativa.db"


def test_sin_recreativa_bd_va_en_xdg_data_home() -> None:
    entorno = {"XDG_DATA_HOME": "/datos", "HOME": "/casa"}
    assert ruta_bd(entorno) == Path("/datos/recreativa/records.sqlite3")


@pytest.mark.parametrize("xdg", [None, "", "relativa"])
def test_sin_xdg_data_home_va_en_local_share(xdg: str | None) -> None:
    """Una `XDG_DATA_HOME` vacía o relativa no vale (especificación de XDG)."""
    entorno = {"HOME": "/casa"} | ({} if xdg is None else {"XDG_DATA_HOME": xdg})
    assert ruta_bd(entorno) == Path("/casa/.local/share/recreativa/records.sqlite3")


def test_sin_home_en_el_entorno_usa_el_del_usuario() -> None:
    esperada = Path.home() / ".local" / "share" / "recreativa" / "records.sqlite3"
    assert ruta_bd({}) == esperada


@pytest.mark.parametrize(
    ("valor", "esperada"),
    [
        ("~", "/casa"),
        ("~/r.sqlite3", "/casa/r.sqlite3"),
        ("~/a/b.db", "/casa/a/b.db"),
    ],
)
def test_la_tilde_de_recreativa_bd_es_el_home_del_entorno(
    valor: str, esperada: str
) -> None:
    assert ruta_bd({"RECREATIVA_BD": valor, "HOME": "/casa"}) == Path(esperada)


def test_otra_tilde_es_una_ruta_relativa(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.chdir(tmp_path)
    assert ruta_bd({"RECREATIVA_BD": "~nadie/r.db"}) == tmp_path / "~nadie" / "r.db"


def test_sin_carpeta_personal_no_arranca(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    def sin_casa() -> Path:
        raise RuntimeError("Could not determine home directory.")

    monkeypatch.setattr(Path, "home", sin_casa)
    with pytest.raises(ValueError, match="No encuentro la carpeta personal"):
        ruta_bd({})
    with pytest.raises(ValueError, match="No encuentro la carpeta personal"):
        ruta_bd({"RECREATIVA_BD": "~/r.db"})
    llamadas: list[object] = []
    entorno = {"RECREATIVA_WEB": str(tmp_path)}
    assert arrancar(entorno, lambda *a: llamadas.append(a) or True) == 1
    assert llamadas == []
    assert "No encuentro la carpeta personal" in capsys.readouterr().err


def test_recreativa_bd_vacia_no_arranca(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    with pytest.raises(ValueError, match="RECREATIVA_BD está vacía"):
        ruta_bd({"RECREATIVA_BD": ""})
    llamadas: list[object] = []
    entorno = {"RECREATIVA_BD": "", "RECREATIVA_WEB": str(tmp_path)}
    assert arrancar(entorno, lambda *a: llamadas.append(a) or True) == 1
    assert llamadas == []
    assert "RECREATIVA_BD está vacía" in capsys.readouterr().err


# --- Sin base y la primera marca ------------------------------------------------------


def test_sin_marcas_guardadas_no_existe(ruta: Path) -> None:
    almacen = abrir(ruta)
    assert vacias(almacen)
    assert almacen.aviso is None
    assert not ruta.exists()


def test_la_primera_marca_crea_la_carpeta_y_la_base(tmp_path: Path) -> None:
    ruta = tmp_path / "datos" / "recreativa" / "records.sqlite3"
    almacen = abrir(ruta)
    assert not ruta.parent.exists()
    assert almacen.guardar("serpiente", 42) == 1
    assert ruta.is_file()
    conexion = sqlite3.connect(f"{ruta.as_uri()}?mode=ro", uri=True)
    try:
        assert conexion.execute("PRAGMA user_version").fetchone() == (1,)
        columnas = conexion.execute("PRAGMA table_xinfo('marcas')").fetchall()
        tablas = conexion.execute("PRAGMA table_list('marcas')").fetchall()
    finally:
        conexion.close()
    # (cid, nombre, tipo, not null, por defecto, clave primaria, oculta)
    assert columnas == [
        (0, "orden", "INTEGER", 0, None, 1, 0),
        (1, "juego", "TEXT", 1, None, 0, 0),
        (2, "marca", "INTEGER", 1, None, 0, 0),
        (3, "fecha", "TEXT", 1, None, 0, 0),
    ]
    assert tablas[0][5] == 1  # STRICT
    assert filas(ruta) == [(1, "serpiente", 42, FECHA)]


def test_la_fecha_es_la_del_reloj_inyectado(ruta: Path) -> None:
    horas = iter([datetime(2026, 1, 2, 23, 59, 59), datetime(2027, 3, 4, 0, 0, 1)])
    almacen = Almacen.abrir(ruta, lambda: next(horas))
    almacen.guardar("bloques", 10)
    almacen.guardar("bloques", 20)
    assert [fila.fecha for fila in almacen.tablas()["bloques"]] == [
        "2027-03-04",
        "2026-01-02",
    ]
    assert [fila[3] for fila in filas(ruta)] == ["2026-01-02", "2027-03-04"]


def test_lo_guardado_sigue_al_volver_a_arrancar(ruta: Path) -> None:
    almacen = abrir(ruta)
    almacen.guardar("serpiente", 30)
    almacen.guardar("buscaminas", 734)
    almacen.guardar("serpiente", 42)
    otra = abrir(ruta)
    assert otra.aviso is None
    assert otra.tablas() == almacen.tablas()
    assert marcas(otra, "serpiente") == [42, 30]
    assert list(otra.tablas()) == ["serpiente", "buscaminas", "bloques", "marcianos"]


# --- La tabla -------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("juego", "antes", "nueva", "puesto"),
    [
        ("serpiente", [50, 42, 42, 30], 42, 4),
        ("buscaminas", [700, 734, 734], 734, 4),
        ("serpiente", list(range(100, 0, -10)), 10, None),
        ("serpiente", list(range(100, 0, -10)), 11, 10),
        ("buscaminas", list(range(10, 101, 10)), 100, None),
        ("buscaminas", list(range(10, 101, 10)), 99, 10),
        ("marcianos", [], 999_999, 1),
        ("bloques", [5], 1, 2),
    ],
)
def test_puestos_calculados_a_mano(
    ruta: Path, juego: str, antes: list[int], nueva: int, puesto: int | None
) -> None:
    almacen = abrir(ruta)
    for marca in antes:
        almacen.guardar(juego, marca)
    assert almacen.guardar(juego, nueva) == puesto


def test_diez_por_juego_de_mejor_a_peor_con_empates_por_llegada(ruta: Path) -> None:
    """Contra un modelo de la tabla escrito aquí: ordenar por marca y llegada y quedarse
    con 10. Las fechas distintas dicen qué marca igual es cuál."""
    secuencia = [5, 9, 5, 1, 9, 7, 5, 3, 8, 9, 2, 5, 9, 6, 5, 4, 9, 10, 5, 9, 1, 7, 9]
    for juego, menor_es_mejor in [("serpiente", False), ("buscaminas", True)]:
        hoy = [datetime(2026, 12, 1)]
        almacen = Almacen.abrir(ruta, lambda hoy=hoy: hoy[0])
        modelo: list[tuple[int, int]] = []  # (marca, llegada)
        for llegada, marca in enumerate(secuencia, start=1):
            candidatas = sorted(
                [*modelo, (marca, llegada)],
                key=lambda m: (m[0] if menor_es_mejor else -m[0], m[1]),
            )
            esperado = (
                candidatas.index((marca, llegada)) + 1
                if (marca, llegada) in candidatas[:10]
                else None
            )
            modelo = candidatas[:10]
            hoy[0] = datetime(2026, 12, llegada)  # el día dice qué marca es
            assert almacen.guardar(juego, marca) == esperado
            tabla = [(f.marca, int(f.fecha[-2:])) for f in almacen.tablas()[juego]]
            assert tabla == modelo
            de_este = [(f[2], int(f[3][-2:])) for f in filas(ruta) if f[1] == juego]
            assert sorted(de_este) == sorted(modelo)
            assert len(de_este) <= 10


def test_igualar_la_decima_no_escribe_nada(ruta: Path) -> None:
    almacen = abrir(ruta)
    for marca in range(100, 0, -10):
        almacen.guardar("serpiente", marca)
    antes = ruta.read_bytes()
    instante = ruta.stat().st_mtime_ns
    assert almacen.guardar("serpiente", 10) is None
    assert almacen.guardar("serpiente", 3) is None
    assert ruta.read_bytes() == antes
    assert ruta.stat().st_mtime_ns == instante


def test_la_que_sale_se_borra_y_nunca_hay_mas_de_diez(ruta: Path) -> None:
    almacen = abrir(ruta)
    for marca in range(1, 31):
        almacen.guardar("marcianos", marca)
        cuenta = sum(1 for fila in filas(ruta) if fila[1] == "marcianos")
        assert cuenta == min(marca, 10)
    assert marcas(almacen, "marcianos") == list(range(30, 20, -1))
    assert sorted(fila[2] for fila in filas(ruta)) == list(range(21, 31))


def test_los_juegos_no_se_mezclan(ruta: Path) -> None:
    almacen = abrir(ruta)
    for marca in range(1, 12):
        almacen.guardar("serpiente", marca)
    assert almacen.guardar("bloques", 1) == 1
    assert marcas(almacen, "bloques") == [1]
    assert len(marcas(almacen, "serpiente")) == 10


def test_marca_o_juego_que_no_valen_son_errores_de_programa(ruta: Path) -> None:
    almacen = abrir(ruta)
    for juego, marca in [("tetris", 5), ("serpiente", 0), ("serpiente", True)]:
        with pytest.raises(ValueError):
            almacen.guardar(juego, marca)
    assert not ruta.exists()


# --- Juegos desconocidos --------------------------------------------------------------


def test_las_marcas_de_juegos_desconocidos_se_conservan(ruta: Path) -> None:
    """No cuentan para el límite de 10, no se enseñan y siguen tras guardar."""
    otras: list[Fila] = [("tetris", marca, FECHA) for marca in range(1, 16)]
    crear_base(ruta, [*otras, ("serpiente", 7, FECHA)])
    almacen = abrir(ruta)
    assert almacen.aviso is None
    assert marcas(almacen, "serpiente") == [7]
    assert "tetris" not in almacen.tablas()
    for marca in range(10, 21):
        almacen.guardar("serpiente", marca)
    guardadas = filas(ruta)
    assert [(f[1], f[2], f[3]) for f in guardadas if f[1] == "tetris"] == otras
    assert abrir(ruta).aviso is None


# --- Base dañada ----------------------------------------------------------------------


def _no_sqlite(ruta: Path) -> None:
    ruta.write_bytes(b"esto no es una base de datos\n" * 50)


def _vacia(ruta: Path) -> None:
    ruta.write_bytes(b"")


def _cabecera_y_basura(ruta: Path) -> None:
    ruta.write_bytes(bd.CABECERA + bytes(range(256)) * 20)


def _paginas_rotas(ruta: Path) -> None:
    crear_base(ruta, [("serpiente", m, FECHA) for m in range(1, 9)])
    contenido = bytearray(ruta.read_bytes())
    tamano = int.from_bytes(contenido[16:18])
    contenido[tamano : tamano + 64] = b"\xa5" * 64  # la página 2: la tabla
    ruta.write_bytes(bytes(contenido))


def _lista_libre_mal_contada(ruta: Path) -> None:
    """Las filas se leen bien, pero la cabecera cuenta mal las páginas libres: solo lo
    ve `integrity_check`."""
    crear_base(
        ruta,
        [("x" * 500, 5, FECHA)] * 200 + [("serpiente", 5, FECHA)],
        extra=["DELETE FROM marcas WHERE juego <> 'serpiente'"],
    )
    contenido = bytearray(ruta.read_bytes())
    libres = int.from_bytes(contenido[36:40])  # páginas de la lista libre
    assert libres > 0
    contenido[36:40] = (libres + 3).to_bytes(4)
    ruta.write_bytes(bytes(contenido))


def _restriccion_saltada(ruta: Path) -> None:
    """Una fila que no cumple un CHECK: la ve `integrity_check`."""
    crear_base(
        ruta,
        [("serpiente", 5, FECHA)],
        extra=[
            "PRAGMA ignore_check_constraints = ON",
            "INSERT INTO marcas (juego, marca, fecha) "
            f"VALUES ('bloques', 0, '{FECHA}')",
        ],
    )


def _sin_strict(ruta: Path) -> None:
    crear_base(ruta, [("serpiente", 5, FECHA)], esquema=ESQUEMA.removesuffix(" STRICT"))


def _otra_columna(ruta: Path) -> None:
    crear_base(
        ruta,
        [("serpiente", 5, FECHA)],
        esquema=ESQUEMA.replace("fecha TEXT NOT NULL", "fecha TEXT NOT NULL, x TEXT"),
    )


def _con_indice(ruta: Path) -> None:
    crear_base(
        ruta, [("serpiente", 5, FECHA)], extra=["CREATE INDEX i ON marcas (juego)"]
    )


def _otra_tabla(ruta: Path) -> None:
    crear_base(ruta, [("serpiente", 5, FECHA)], extra=["CREATE TABLE otra (x)"])


def _tabla_con_otro_nombre(ruta: Path) -> None:
    conexion = sqlite3.connect(ruta)
    conexion.execute(ESQUEMA.replace("TABLE marcas", "TABLE puntos"))
    conexion.execute("PRAGMA user_version = 1")
    conexion.close()


def _fecha_sin_guiones(ruta: Path) -> None:
    crear_base(ruta, [("serpiente", 5, FECHA), ("serpiente", 4, "20261223")])


def _fecha_que_no_existe(ruta: Path) -> None:
    crear_base(ruta, [("serpiente", 5, "2026-02-30")])


def _fecha_semana(ruta: Path) -> None:
    crear_base(ruta, [("serpiente", 5, "2026-W52-3")])


def _fecha_cifras_anchas(ruta: Path) -> None:
    crear_base(ruta, [("serpiente", 5, "２０２６-12-23")])


def _juego_no_utf8(ruta: Path) -> None:
    crear_base(
        ruta,
        [("serpiente", 5, FECHA)],
        extra=[
            "INSERT INTO marcas (juego, marca, fecha) "
            f"VALUES (CAST(X'ff' AS TEXT), 3, '{FECHA}')"
        ],
    )


def _fila_mala_de_un_desconocido(ruta: Path) -> None:
    crear_base(ruta, [("serpiente", 5, FECHA), ("tetris", 5, "ayer")])


def _once_de_un_conocido(ruta: Path) -> None:
    crear_base(
        ruta,
        [("tetris", 1, FECHA), *[("buscaminas", m, FECHA) for m in range(100, 111)]],
    )


CAUSAS = {
    "no-es-sqlite": _no_sqlite,
    "fichero-vacio": _vacia,
    "cabecera-y-basura": _cabecera_y_basura,
    "integrity-check-paginas": _paginas_rotas,
    "integrity-check-lista-libre": _lista_libre_mal_contada,
    "integrity-check-restriccion": _restriccion_saltada,
    "user-version-0": lambda ruta: crear_base(ruta, [("serpiente", 5, FECHA)], 0),
    "user-version-2": lambda ruta: crear_base(ruta, [("serpiente", 5, FECHA)], 2),
    "forma-sin-strict": _sin_strict,
    "forma-otra-columna": _otra_columna,
    "forma-con-indice": _con_indice,
    "forma-otra-tabla": _otra_tabla,
    "forma-otro-nombre": _tabla_con_otro_nombre,
    "fila-fecha-sin-guiones": _fecha_sin_guiones,
    "fila-fecha-que-no-existe": _fecha_que_no_existe,
    "fila-fecha-semana": _fecha_semana,
    "fila-fecha-cifras-anchas": _fecha_cifras_anchas,
    "fila-juego-no-utf8": _juego_no_utf8,
    "fila-mala-de-un-desconocido": _fila_mala_de_un_desconocido,
    "once-de-un-conocido": _once_de_un_conocido,
}


@pytest.mark.parametrize("causa", CAUSAS)
def test_una_base_danada_se_aparta_igual_byte_a_byte(ruta: Path, causa: str) -> None:
    CAUSAS[causa](ruta)
    original = ruta.read_bytes()
    almacen = abrir(ruta)
    assert almacen.aviso == AVISO_COPIA
    assert vacias(almacen)
    assert not ruta.exists()
    assert (ruta.parent / COPIA).read_bytes() == original
    assert sorted(p.name for p in ruta.parent.iterdir()) == [COPIA]
    # La primera marca crea una base nueva, y la copia no cambia.
    assert almacen.guardar("serpiente", 3) == 1
    assert filas(ruta) == [(1, "serpiente", 3, FECHA)]
    assert (ruta.parent / COPIA).read_bytes() == original
    assert almacen.aviso == AVISO_COPIA


def _con_un_byte_roto_en_el_esquema(contenido: bytes, posicion: int) -> bytes:
    """El fichero con un byte que no es UTF-8 (`0x92`) en esa posición del texto
    `CREATE TABLE marcas …`, que SQLite guarda tal cual dentro de la base."""
    inicio = contenido.index(ESQUEMA.encode()) + posicion
    return contenido[:inicio] + b"\x92" + contenido[inicio + 1 :]


def test_un_byte_roto_en_el_esquema_se_aparta_en_cualquier_posicion(
    tmp_path: Path,
) -> None:
    """Con el esquema ilegible SQLite da un mensaje de error con ese byte y Python lo
    decodifica: sale `UnicodeDecodeError`, no `sqlite3.Error`. En unas posiciones pasa y
    en otras no, así que se recorren todas."""
    modelo = tmp_path / "modelo.sqlite3"
    crear_base(modelo, [("serpiente", 5, FECHA)])
    sana = modelo.read_bytes()
    fallos: list[str] = []
    for posicion in range(len(ESQUEMA)):
        carpeta = tmp_path / f"p{posicion}"
        carpeta.mkdir()
        ruta = carpeta / "records.sqlite3"
        rota = _con_un_byte_roto_en_el_esquema(sana, posicion)
        assert rota != sana
        ruta.write_bytes(rota)
        try:
            almacen = abrir(ruta)
        except Exception as error:
            fallos.append(f"posición {posicion}: escapa {error!r}")
            continue
        if almacen.aviso != AVISO_COPIA:
            fallos.append(f"posición {posicion}: aviso {almacen.aviso!r}")
        elif not vacias(almacen) or ruta.exists():
            fallos.append(f"posición {posicion}: no queda sin base y sin marcas")
        elif (carpeta / COPIA).read_bytes() != rota:
            fallos.append(f"posición {posicion}: la copia no es igual byte a byte")
        elif sorted(p.name for p in carpeta.iterdir()) != [COPIA]:
            fallos.append(f"posición {posicion}: sobran ficheros en la carpeta")
    assert fallos == []


def test_una_base_sana_con_diez_por_juego_no_esta_danada(ruta: Path) -> None:
    crear_base(
        ruta,
        [(juego, m, FECHA) for juego in bd.JUEGOS for m in range(1, 11)],
    )
    almacen = abrir(ruta)
    assert almacen.aviso is None
    assert marcas(almacen, "buscaminas") == list(range(1, 11))
    assert marcas(almacen, "serpiente") == list(range(10, 0, -1))


def test_si_el_nombre_de_la_copia_existe_se_anade_un_numero(ruta: Path) -> None:
    (ruta.parent / COPIA).write_bytes(b"primera")
    (ruta.parent / f"{COPIA}-2").write_bytes(b"segunda")
    _no_sqlite(ruta)
    original = ruta.read_bytes()
    almacen = abrir(ruta)
    assert almacen.aviso == AVISO_COPIA.replace(COPIA, f"{COPIA}-3")
    assert (ruta.parent / COPIA).read_bytes() == b"primera"
    assert (ruta.parent / f"{COPIA}-2").read_bytes() == b"segunda"
    assert (ruta.parent / f"{COPIA}-3").read_bytes() == original


def test_el_nombre_de_la_copia_lleva_la_hora_del_reloj(ruta: Path) -> None:
    _no_sqlite(ruta)
    almacen = abrir(ruta, datetime(2027, 1, 9, 8, 5, 3))
    assert almacen.aviso is not None
    assert "records.sqlite3.danado-20270109-080503 " in almacen.aviso
    assert (ruta.parent / "records.sqlite3.danado-20270109-080503").exists()


# --- No se puede leer o apartar -------------------------------------------------------


def _sin_escribir(almacen: Almacen) -> None:
    """El estado Sin escribir: aviso, tablas vacías y ningún guardado."""
    assert almacen.aviso == AVISO_ILEGIBLE
    assert vacias(almacen)
    for juego, marca in [("serpiente", 42), ("buscaminas", 1), ("serpiente", 1)]:
        with pytest.raises(NoGuardado) as fallo:
            almacen.guardar(juego, marca)
        assert fallo.value.mensaje == NO_SE_GUARDARAN


def test_un_directorio_en_la_ruta_no_se_toca(ruta: Path) -> None:
    ruta.mkdir()
    (ruta / "dentro").write_text("x", encoding="utf-8")
    _sin_escribir(abrir(ruta))
    assert [p.name for p in ruta.iterdir()] == ["dentro"]
    assert sorted(p.name for p in ruta.parent.iterdir()) == ["records.sqlite3"]


def test_un_enlace_colgante_no_se_toca(ruta: Path) -> None:
    ruta.symlink_to(ruta.parent / "no-existe")
    _sin_escribir(abrir(ruta))
    assert ruta.is_symlink()
    assert not (ruta.parent / "no-existe").exists()


@pytest.mark.skipif(ES_ROOT, reason="como root se puede leer igual")
def test_un_fichero_sin_permiso_de_lectura_no_se_toca(ruta: Path) -> None:
    crear_base(ruta, [("serpiente", 5, FECHA)])
    original = ruta.read_bytes()
    ruta.chmod(0)
    try:
        _sin_escribir(abrir(ruta))
        assert stat.S_IMODE(ruta.stat().st_mode) == 0
    finally:
        ruta.chmod(0o644)
    assert ruta.read_bytes() == original
    assert sorted(p.name for p in ruta.parent.iterdir()) == ["records.sqlite3"]


@pytest.mark.skipif(ES_ROOT, reason="como root se puede renombrar igual")
def test_una_danada_en_una_carpeta_de_solo_lectura_no_se_toca(tmp_path: Path) -> None:
    carpeta = tmp_path / "solo-lectura"
    carpeta.mkdir()
    ruta = carpeta / "records.sqlite3"
    _no_sqlite(ruta)
    original = ruta.read_bytes()
    carpeta.chmod(0o555)
    try:
        _sin_escribir(abrir(ruta))
    finally:
        carpeta.chmod(0o755)
    assert ruta.read_bytes() == original
    assert [p.name for p in carpeta.iterdir()] == ["records.sqlite3"]


def test_si_no_se_puede_renombrar_no_se_toca(
    ruta: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Lo mismo, sin depender de los permisos (por si se corre como root)."""

    def no_renombra(*argumentos: object, **opciones: object) -> None:
        raise PermissionError(13, "Permiso denegado")

    _no_sqlite(ruta)
    original = ruta.read_bytes()
    monkeypatch.setattr(bd.os, "link", no_renombra)
    monkeypatch.setattr(bd.os, "rename", no_renombra)
    _sin_escribir(abrir(ruta))
    assert ruta.read_bytes() == original
    assert sorted(p.name for p in ruta.parent.iterdir()) == ["records.sqlite3"]


def test_si_no_se_puede_quitar_el_nombre_viejo_no_queda_la_copia(
    ruta: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    desenlazar = os.unlink

    def solo_la_copia(camino: object, *argumentos: object, **opciones: object) -> None:
        if Path(str(camino)) == ruta:
            raise PermissionError(13, "Permiso denegado")
        desenlazar(str(camino))

    _no_sqlite(ruta)
    original = ruta.read_bytes()
    monkeypatch.setattr(bd.os, "unlink", solo_la_copia)
    _sin_escribir(abrir(ruta))
    assert ruta.read_bytes() == original
    assert sorted(p.name for p in ruta.parent.iterdir()) == ["records.sqlite3"]


def test_una_copia_que_aparece_a_la_vez_no_se_sustituye(
    ruta: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Aunque comprobar el nombre diga que está libre, el enlace no pisa la copia."""
    (ruta.parent / COPIA).write_bytes(b"de otro servidor")
    _no_sqlite(ruta)
    original = ruta.read_bytes()
    monkeypatch.setattr(bd.os.path, "lexists", lambda camino: False)
    almacen = abrir(ruta)
    assert almacen.aviso == AVISO_COPIA.replace(COPIA, f"{COPIA}-2")
    assert (ruta.parent / COPIA).read_bytes() == b"de otro servidor"
    assert (ruta.parent / f"{COPIA}-2").read_bytes() == original


def test_sin_enlaces_duros_se_renombra_a_un_nombre_libre(
    ruta: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    def sin_enlaces(*argumentos: object, **opciones: object) -> None:
        raise OSError(1, "Operación no permitida")

    (ruta.parent / COPIA).write_bytes(b"primera")
    _no_sqlite(ruta)
    original = ruta.read_bytes()
    monkeypatch.setattr(bd.os, "link", sin_enlaces)
    almacen = abrir(ruta)
    assert almacen.aviso == AVISO_COPIA.replace(COPIA, f"{COPIA}-2")
    assert (ruta.parent / COPIA).read_bytes() == b"primera"
    assert (ruta.parent / f"{COPIA}-2").read_bytes() == original
    assert not ruta.exists()


@pytest.mark.parametrize(
    ("codigo", "danada"),
    [
        (sqlite3.SQLITE_CORRUPT, True),
        (sqlite3.SQLITE_NOTADB, True),
        (sqlite3.SQLITE_CORRUPT | (1 << 8), True),  # un código extendido
        (sqlite3.SQLITE_BUSY, False),
        (sqlite3.SQLITE_IOERR, False),
        (sqlite3.SQLITE_CANTOPEN, False),
        (sqlite3.SQLITE_PERM, False),
    ],
)
def test_que_errores_de_sqlite_son_de_base_danada(
    ruta: Path, monkeypatch: pytest.MonkeyPatch, codigo: int, danada: bool
) -> None:
    crear_base(ruta, [("serpiente", 5, FECHA)])
    original = ruta.read_bytes()

    def falla(conexion: sqlite3.Connection) -> object:
        error = sqlite3.DatabaseError("fallo de prueba")
        error.sqlite_errorcode = codigo  # type: ignore[attr-defined]
        raise error

    monkeypatch.setattr(bd, "_leer", falla)
    almacen = abrir(ruta)
    if danada:
        assert almacen.aviso == AVISO_COPIA
        assert (ruta.parent / COPIA).read_bytes() == original
    else:
        _sin_escribir(almacen)
        assert ruta.read_bytes() == original


# --- Falla la escritura ---------------------------------------------------------------


def test_si_falla_al_insertar_se_deshace_y_el_siguiente_se_intenta(ruta: Path) -> None:
    crear_base(ruta, [("serpiente", m, FECHA) for m in (50, 40, 30)])
    almacen = abrir(ruta)
    ejecutar(ruta, FALLA_AL_INSERTAR)
    antes = ruta.read_bytes()
    tablas = almacen.tablas()
    with pytest.raises(NoGuardado) as fallo:
        almacen.guardar("serpiente", 45)
    assert fallo.value.mensaje == NO_GUARDADA
    assert ruta.read_bytes() == antes
    assert almacen.tablas() == tablas
    ejecutar(ruta, "DROP TRIGGER falla_al_insertar")
    assert almacen.guardar("serpiente", 45) == 2
    assert marcas(almacen, "serpiente") == [50, 45, 40, 30]


def test_si_falla_el_borrado_tampoco_queda_la_nueva(ruta: Path) -> None:
    """La nueva y el borrado de la que sale van en la misma transacción."""
    crear_base(ruta, [("bloques", m, FECHA) for m in range(10, 0, -1)])
    almacen = abrir(ruta)
    ejecutar(ruta, FALLA_AL_BORRAR)
    antes = ruta.read_bytes()
    filas_antes = filas(ruta)
    with pytest.raises(NoGuardado):
        almacen.guardar("bloques", 99)
    assert ruta.read_bytes() == antes
    assert filas(ruta) == filas_antes
    assert marcas(almacen, "bloques") == list(range(10, 0, -1))
    ejecutar(ruta, "DROP TRIGGER falla_al_borrar")
    assert almacen.guardar("bloques", 99) == 1
    assert len(filas(ruta)) == 10


def test_un_byte_roto_en_el_esquema_con_el_servidor_en_marcha_da_no_guardado(
    tmp_path: Path,
) -> None:
    """La base se estropea después de arrancar: el mensaje de error de SQLite lleva
    bytes que no son UTF-8 (`UnicodeDecodeError`) y aun así es un guardado fallido."""
    modelo = tmp_path / "modelo.sqlite3"
    crear_base(modelo, [("serpiente", 5, FECHA)])
    sana = modelo.read_bytes()
    fallos: list[str] = []
    for posicion in range(len(ESQUEMA)):
        carpeta = tmp_path / f"p{posicion}"
        carpeta.mkdir()
        ruta = carpeta / "records.sqlite3"
        ruta.write_bytes(sana)
        almacen = abrir(ruta)
        tablas = almacen.tablas()
        rota = _con_un_byte_roto_en_el_esquema(sana, posicion)
        ruta.write_bytes(rota)
        try:
            almacen.guardar("serpiente", 9)
        except NoGuardado as fallo:
            if fallo.mensaje != NO_GUARDADA:
                fallos.append(f"posición {posicion}: mensaje {fallo.mensaje!r}")
        except Exception as error:
            fallos.append(f"posición {posicion}: escapa {error!r}")
            continue
        else:
            fallos.append(f"posición {posicion}: se ha guardado")
            continue
        if ruta.read_bytes() != rota:
            fallos.append(f"posición {posicion}: cambia el fichero")
        elif almacen.tablas() != tablas:
            fallos.append(f"posición {posicion}: cambian las tablas")
        elif sorted(p.name for p in carpeta.iterdir()) != [ruta.name]:
            fallos.append(f"posición {posicion}: sobran ficheros en la carpeta")
    assert fallos == []


def test_sin_base_si_falla_no_queda_fichero_y_se_vuelve_a_intentar(
    ruta: Path,
) -> None:
    almacen = abrir(ruta)
    ruta.mkdir()  # no se puede abrir como base
    with pytest.raises(NoGuardado) as fallo:
        almacen.guardar("serpiente", 42)
    assert fallo.value.mensaje == NO_GUARDADA
    assert list(ruta.iterdir()) == []
    ruta.rmdir()
    assert almacen.guardar("serpiente", 42) == 1
    assert filas(ruta) == [(1, "serpiente", 42, FECHA)]


def test_si_falla_al_crear_la_base_se_borra_el_fichero_vacio(
    ruta: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    almacen = abrir(ruta)
    with monkeypatch.context() as cambio:
        cambio.setattr(bd, "ESQUEMA", "CREATE TABLE esto no es SQL")
        with pytest.raises(NoGuardado):
            almacen.guardar("serpiente", 42)
    assert not ruta.exists()
    assert almacen.guardar("serpiente", 42) == 1


def test_si_la_base_desaparece_no_se_crea_otra(ruta: Path) -> None:
    crear_base(ruta, [("serpiente", 5, FECHA)])
    almacen = abrir(ruta)
    ruta.unlink()
    with pytest.raises(NoGuardado) as fallo:
        almacen.guardar("serpiente", 42)
    assert fallo.value.mensaje == NO_GUARDADA
    assert not ruta.exists()


def test_una_base_bloqueada_por_otro_da_no_guardado_enseguida(ruta: Path) -> None:
    """Otro programa con la base bloqueada: se espera poco (el servidor no atiende
    mientras tanto) y la marca no se guarda."""
    crear_base(ruta, [("serpiente", 5, FECHA)])
    almacen = abrir(ruta)
    otro = sqlite3.connect(ruta, autocommit=True)
    try:
        otro.execute("BEGIN IMMEDIATE")
        inicio = time.monotonic()
        with pytest.raises(NoGuardado) as fallo:
            almacen.guardar("serpiente", 42)
        espera = time.monotonic() - inicio
        otro.execute("ROLLBACK")
    finally:
        otro.close()
    assert fallo.value.mensaje == NO_GUARDADA
    assert bd.ESPERA_AL_GUARDAR <= espera < bd.ESPERA_AL_GUARDAR + 1
    assert bd.ESPERA_AL_GUARDAR <= 1
    assert almacen.guardar("serpiente", 42) == 1


@pytest.mark.skipif(ES_ROOT, reason="como root se puede escribir igual")
def test_una_base_de_solo_lectura_da_no_guardado(ruta: Path) -> None:
    crear_base(ruta, [("serpiente", 5, FECHA)])
    ruta.chmod(0o444)
    try:
        almacen = abrir(ruta)
        assert almacen.aviso is None
        assert marcas(almacen, "serpiente") == [5]
        antes = ruta.read_bytes()
        for _ in range(2):
            with pytest.raises(NoGuardado) as fallo:
                almacen.guardar("serpiente", 42)
            assert fallo.value.mensaje == NO_GUARDADA
        assert ruta.read_bytes() == antes
    finally:
        ruta.chmod(0o644)


# --- Ningún test toca la base real ----------------------------------------------------


def test_la_base_de_cada_test_es_la_de_tmp_path(tmp_path: Path) -> None:
    assert os.environ["RECREATIVA_BD"] == str(tmp_path / "records.sqlite3")
    assert ruta_bd(os.environ) == tmp_path / "records.sqlite3"


def test_la_vigilancia_apunta_las_rutas_y_todas_son_temporales(
    ruta: Path, vigilancia: Any, temporales: list[str]
) -> None:
    """`tests/conftest.py` vigila toda la sesión y la hace fallar al final si una ruta
    de la base no es temporal; aquí, que apunta y que lo de hasta ahora lo es."""
    antes = len(vigilancia.rutas)
    almacen = Almacen.abrir(ruta_bd(os.environ))
    almacen.guardar("serpiente", 1)
    nuevas = vigilancia.rutas[antes:]
    assert str(ruta) in nuevas
    assert vigilancia.fuera(vigilancia.rutas, temporales) == []


def test_la_vigilancia_ve_las_rutas_de_la_base_real(vigilancia: Any) -> None:
    otra = type(vigilancia)()
    ruta_de_conexion = vigilancia.ruta_de_conexion
    otra.carpetas_reales, otra.ficheros_reales = vigilancia.bases_reales(
        {"HOME": "/casa", "XDG_DATA_HOME": "/datos", "RECREATIVA_BD": "/mia/base.db"}
    )
    temporales = [tempfile.gettempdir()]
    reales = [
        "/casa/.local/share/recreativa",
        "/casa/.local/share/recreativa/records.sqlite3",
        "/datos/recreativa/records.sqlite3.danado-20261223-153000",
        "/mia/base.db",
        "/mia/base.db-journal",
    ]
    for real in reales:
        assert otra.vigilada(real)
        assert otra.fuera([real], temporales) == [real]
    fuera = "/en/otro/sitio/records.sqlite3"
    assert otra.vigilada(fuera)
    assert otra.fuera([fuera], temporales) == [fuera]
    dentro = os.path.join(tempfile.gettempdir(), "x", "records.sqlite3")
    assert otra.fuera([dentro], temporales) == []
    assert not otra.vigilada("/casa/.local/share/otra/datos.db")
    assert not otra.de_la_base_real("/mia/base.db2")
    assert not otra.de_la_base_real("/casa/.local/share/recreativa2/records.sqlite3")
    uri = "file:///tmp/a%20b/records.sqlite3?mode=rw"
    assert ruta_de_conexion(uri) == "/tmp/a b/records.sqlite3"
    assert ruta_de_conexion(b"/x/records.sqlite3") == "/x/records.sqlite3"
