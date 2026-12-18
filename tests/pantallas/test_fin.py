"""Ventana de fin y pantalla de récords (T-08, hito-1.md#fin-de-partida-y-récords).

Con el juego falso (o Desminado cuando hace falta ver sus minas), el reloj manual y el
almacén espía o el real sobre el fichero temporal del fixture `autouse`. Todo con
`run_test` y `Pilot`: sin terminal ni red.
"""

import dataclasses
import json
import os
import tempfile
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import date
from pathlib import Path
from typing import NoReturn

import pytest
from almacen_espia import AlmacenEspia
from dibujado import casillas_dibujadas, lineas_dibujadas, texto_de_la_captura
from juego_falso import JuegoFalso, entrada_falsa
from reloj_manual import RelojManual
from textual.geometry import Region
from textual.pilot import Pilot
from textual.widgets import Static

from recreativa.almacen import AVISO_NO_ESCRITO, NO_SE_GUARDARAN
from recreativa.app import Recreativa
from recreativa.catalogo import CATALOGO, EntradaJuego
from recreativa.pantallas.fin import (
    ANCHO_MINIMO_AL_LADO,
    PantallaFin,
    ancho_al_lado,
)
from recreativa.pantallas.juego import EstadoPartida, PantallaJuego
from recreativa.pantallas.menu import Menu
from recreativa.pantallas.pequena import PantallaPequena
from recreativa.pantallas.records import PantallaRecords, lineas_de
from recreativa.pantallas.tablero import DIBUJO
from recreativa.reglas.buscaminas import COLUMNAS, FILAS, Buscaminas
from recreativa.reglas.juego import Celda
from recreativa.reglas.records import Entrada

GRANDE = (80, 24)
PEQUENO = (70, 20)
PANTALLA = Region(0, 0, 80, 24)

HOY = date(2026, 12, 18)

SIN_GUARDAR = "Las marcas de esta sesión no se guardarán"
"""El texto de V1 R-24, tal como lo da la especificación."""

REFERENCIA = (
    "El fichero de récords está dañado y no se ha podido apartar a "
    "records.json.danado-20261218-153000-2. Las marcas de esta sesión no se guardarán."
)
"""El aviso más largo del almacén (143 caracteres, V2 R-23)."""


# Ayudas


def _por_id(id_juego: str) -> EntradaJuego:
    (entrada,) = [e for e in CATALOGO if e.id == id_juego]
    return entrada


async def _abrir(pilot: Pilot[None], abajo: int = 0) -> PantallaJuego:
    """Elige la opción `abajo` del menú y pausa el temporizador de la partida."""
    for _ in range(abajo):
        await pilot.press("down")
    await pilot.press("enter")
    await pilot.pause()
    pantalla = pilot.app.screen
    assert isinstance(pantalla, PantallaJuego)
    pantalla.temporizador.pause()  # ningún tic real entre el reloj y las teclas
    return pantalla


async def _terminar(pilot: Pilot[None]) -> PantallaFin:
    """`space` termina el juego falso; devuelve la ventana de fin que queda arriba."""
    await pilot.press("space")
    await pilot.pause()
    fin = pilot.app.screen
    assert isinstance(fin, PantallaFin)
    return fin


def _texto(pantalla: PantallaFin | PantallaRecords, id_: str) -> str:
    return str(pantalla.query_one(f"#{id_}", Static).content)


def _visible(pantalla: PantallaFin | PantallaRecords, id_: str) -> bool:
    return pantalla.query_one(f"#{id_}", Static).display


def _fichero_de_records(tablas: dict[str, list[tuple[int, str]]]) -> bytes:
    juegos = {
        id_juego: [{"marca": m, "fecha": f} for m, f in entradas]
        for id_juego, entradas in tablas.items()
    }
    datos = {"version": 1, "juegos": juegos}
    return json.dumps(datos, ensure_ascii=False, indent=2).encode("utf-8")


def _ruta() -> Path:
    return Path(os.environ["RECREATIVA_RECORDS"])


def _falla(*_: object, **__: object) -> NoReturn:
    raise OSError("fallo simulado")


@contextmanager
def _no_escribible(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    """El almacén no puede crear su temporal: el fichero no se puede escribir."""
    with monkeypatch.context() as m:
        m.setattr(tempfile, "mkstemp", _falla)
        yield


# La ventana de fin


@pytest.mark.parametrize("marca", [None, 7], ids=["sin-marca", "con-marca"])
@pytest.mark.parametrize("ganada", [False, True], ids=["perdida", "ganada"])
async def test_la_ventana_de_fin_dice_como_termina_su_marca_y_su_puesto(
    ganada: bool, marca: int | None
) -> None:
    almacen = AlmacenEspia(puesto=3)
    entrada = entrada_falsa(ganada=ganada, marca=marca)
    app = Recreativa(
        catalogo=(entrada,), reloj=RelojManual(), almacen=almacen, hoy=lambda: HOY
    )
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await _abrir(pilot)
        fin = await _terminar(pilot)
        assert pantalla.estado is EstadoPartida.TERMINADA
        titulo = "Partida ganada" if ganada else "Fin de la partida"
        assert _texto(fin, "titulo") == titulo
        visto = texto_de_la_captura(app)
        assert titulo in visto
        if marca is None:
            assert _texto(fin, "marca") == "Sin marca"
            assert not _visible(fin, "puesto")
            assert "Nuevo récord" not in visto
            assert almacen.guardados == []
        else:
            assert _texto(fin, "marca") == "7"
            assert _visible(fin, "puesto")
            assert _texto(fin, "puesto") == "Nuevo récord: puesto 3"
            assert "Nuevo récord: puesto 3" in visto
            assert almacen.guardados == [("falso", 7, HOY, False)]
        assert _texto(fin, "aviso") == ""
        assert not _visible(fin, "aviso")  # sin aviso, no ocupa sitio


async def test_con_marca_0_se_guarda_pero_no_hay_nuevo_record() -> None:
    almacen = AlmacenEspia()
    app = Recreativa(
        catalogo=(entrada_falsa(marca=0),), reloj=RelojManual(), almacen=almacen
    )
    async with app.run_test(size=GRANDE) as pilot:
        await _abrir(pilot)
        fin = await _terminar(pilot)
        assert [g[1] for g in almacen.guardados] == [0]
        assert _texto(fin, "marca") == "0"
        assert not _visible(fin, "puesto")
        assert "Nuevo récord" not in texto_de_la_captura(app)


async def test_guardar_marca_recibe_la_fecha_de_hoy() -> None:
    almacen = AlmacenEspia()
    app = Recreativa(
        catalogo=(entrada_falsa(marca=5),),
        reloj=RelojManual(),
        almacen=almacen,
        hoy=lambda: date(2030, 1, 2),
    )
    async with app.run_test(size=GRANDE) as pilot:
        await _abrir(pilot)
        await _terminar(pilot)
        assert almacen.guardados == [("falso", 5, date(2030, 1, 2), False)]


@pytest.mark.parametrize("tecla", ["r", "R", "escape"])
async def test_r_empieza_otra_partida_y_escape_vuelve_al_menu_sin_confirmar(
    tecla: str,
) -> None:
    app = Recreativa(catalogo=(entrada_falsa(),), reloj=RelojManual())
    async with app.run_test(size=GRANDE) as pilot:
        anterior = await _abrir(pilot)
        await _terminar(pilot)
        await pilot.press(tecla)
        await pilot.pause()
        assert not any(isinstance(p, PantallaFin) for p in app.screen_stack)
        if tecla == "escape":
            assert isinstance(app.screen, Menu)
            assert not any(isinstance(p, PantallaJuego) for p in app.screen_stack)
        else:
            nueva = app.screen
            assert isinstance(nueva, PantallaJuego)
            assert nueva is not anterior
            assert anterior not in app.screen_stack
            assert [p for p in app.screen_stack if isinstance(p, PantallaJuego)] == [
                nueva
            ]
            assert nueva.estado is EstadoPartida.EN_MARCHA
            assert nueva.entrada is anterior.entrada


async def test_r_en_la_ventana_de_fin_usa_la_semilla_siguiente() -> None:
    creados: list[JuegoFalso] = []
    entrada = entrada_falsa(creados=creados)
    app = Recreativa(catalogo=(entrada,), semilla=100, reloj=RelojManual())
    async with app.run_test(size=GRANDE) as pilot:
        await _abrir(pilot)
        await _terminar(pilot)
        await pilot.press("r")
        await pilot.pause()
        assert [j.semilla for j in creados] == [100, 101]


@pytest.mark.parametrize("tecla", ["ctrl+q", "ctrl+c", "ctrl+p", "tab", "shift+tab"])
async def test_las_teclas_de_textual_no_hacen_nada_en_la_ventana_de_fin(
    tecla: str,
) -> None:
    app = Recreativa(catalogo=(entrada_falsa(),), reloj=RelojManual())
    async with app.run_test(size=GRANDE) as pilot:
        await _abrir(pilot)
        fin = await _terminar(pilot)
        antes = (tuple(app.screen_stack), app.focused, len(app._notifications))
        await pilot.press(tecla)
        await pilot.pause()
        assert app.is_running
        assert app.screen is fin
        assert (tuple(app.screen_stack), app.focused, len(app._notifications)) == antes


# Avisos del almacén y la tabla


async def test_el_aviso_de_no_poder_escribir_se_ve_en_la_ventana_de_fin(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    app = Recreativa(catalogo=(entrada_falsa(marca=5),), reloj=RelojManual())
    async with app.run_test(size=GRANDE) as pilot:
        await _abrir(pilot)
        with _no_escribible(monkeypatch):
            fin = await _terminar(pilot)
        assert _texto(fin, "aviso") == AVISO_NO_ESCRITO
        assert _visible(fin, "aviso")
        assert _texto(fin, "puesto") == "Nuevo récord: puesto 1"
        await pilot.press("escape")
        await pilot.pause()
        assert app.is_running
        assert isinstance(app.screen, Menu)


async def test_una_marca_que_no_se_pudo_escribir_sale_en_records(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    app = Recreativa(
        catalogo=(entrada_falsa("uno", "Primero", marca=5),),
        reloj=RelojManual(),
        hoy=lambda: HOY,
    )
    async with app.run_test(size=GRANDE) as pilot:
        await _abrir(pilot)
        with _no_escribible(monkeypatch):
            await _terminar(pilot)
        await pilot.press("escape", "down", "enter")
        await pilot.pause()
        records = app.screen
        assert isinstance(records, PantallaRecords)
        assert _texto(records, "linea-0") == " 1. 5   18/12/2026"
    assert not _ruta().exists()  # el fichero no la tiene: no se pudo escribir


async def test_igualar_la_decima_no_entra_y_la_tabla_no_cambia() -> None:
    entradas = [(m, "2026-12-01") for m in range(100, 0, -10)]  # 100, 90… 10
    contenido = _fichero_de_records({"falso": entradas})
    _ruta().write_bytes(contenido)
    app = Recreativa(catalogo=(entrada_falsa(marca=10),), reloj=RelojManual())
    async with app.run_test(size=GRANDE) as pilot:
        tablas = dict(app.almacen.tablas)
        assert len(tablas["falso"]) == 10
        await _abrir(pilot)
        fin = await _terminar(pilot)
        assert _texto(fin, "marca") == "10"
        assert not _visible(fin, "puesto")
        assert "Nuevo récord" not in texto_de_la_captura(app)
        assert dict(app.almacen.tablas) == tablas
    assert _ruta().read_bytes() == contenido


# Desminado: la ventana va al lado y deja ver las minas


def _desminado_casi_ganado() -> Buscaminas:
    """Un Desminado con las minas en las primeras casillas y todo abierto salvo el
    cursor (7, 7): `space` lo gana."""
    juego = Buscaminas(1)
    minas = frozenset((f, c) for f in range(FILAS) for c in range(COLUMNAS))
    juego._minas = frozenset(sorted(minas)[:40])
    juego._iniciada = True
    juego._abiertas = {
        (f, c)
        for f in range(FILAS)
        for c in range(COLUMNAS)
        if (f, c) not in juego._minas and (f, c) != (7, 7)
    }
    return juego


@pytest.mark.parametrize("aviso", [SIN_GUARDAR, REFERENCIA], ids=["corto", "largo"])
async def test_en_desminado_la_ventana_de_fin_va_al_lado_del_tablero(
    aviso: str,
) -> None:
    juego = _desminado_casi_ganado()
    entrada = dataclasses.replace(_por_id("buscaminas"), crear=lambda s: juego)
    almacen = AlmacenEspia(puesto=1, aviso=aviso)
    app = Recreativa(catalogo=(entrada,), reloj=RelojManual(), almacen=almacen)
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await _abrir(pilot)
        fin = await _terminar(pilot)
        assert _texto(fin, "titulo") == "Partida ganada"
        marco = pantalla.query_one("#marco")
        caja = fin.query_one("#fin")
        assert PANTALLA.contains_region(caja.region)
        assert not caja.region.overlaps(marco.region)
        assert caja.region.x >= marco.region.right
        for widget in fin.query(Static):
            assert caja.region.contains_region(widget.region), widget.id
        # El aviso, entero, en varias líneas dentro del panel.
        linea_de_aviso = fin.query_one("#aviso", Static)
        assert str(linea_de_aviso.content) == aviso
        assert linea_de_aviso.display
        lineas = [linea.strip() for linea in lineas_dibujadas(linea_de_aviso)]
        lineas = [linea for linea in lineas if linea]
        assert len(lineas) > 1
        assert "".join(lineas).replace(" ", "") == aviso.replace(" ", "")
        assert linea_de_aviso.region.height == len(lineas)


async def test_al_perder_en_desminado_se_ven_las_minas_y_no_se_guarda() -> None:
    almacen = AlmacenEspia()
    app = Recreativa(
        catalogo=(_por_id("buscaminas"),),
        semilla=7,
        reloj=RelojManual(),
        almacen=almacen,
    )
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await _abrir(pilot)
        juego = pantalla.juego
        assert isinstance(juego, Buscaminas)
        await pilot.press("space")  # la primera apertura coloca las minas
        minas = juego.minas()
        assert len(minas) == 40
        destino = min(minas, key=lambda m: abs(m[0] - 7) + abs(m[1] - 7))
        await _ir_a(pilot, juego, destino)
        fin = await _terminar(pilot)

        assert juego.terminada and not juego.ganada
        assert not pantalla.tablero.tapado
        filas = juego.tablero()
        con_mina = {
            (f, c)
            for f, fila in enumerate(filas)
            for c, celda in enumerate(fila)
            if celda is Celda.MINA
        }
        assert con_mina == minas
        dibujadas = casillas_dibujadas(pantalla.tablero)
        for f, c in con_mina:
            assert dibujadas[f][c][0] == DIBUJO[Celda.MINA]
        # Lo que se ve en la terminal con la ventana de fin abierta, no solo el widget.
        visto = texto_de_la_captura(app)
        assert visto.count(DIBUJO[Celda.MINA]) == len(minas)
        assert _texto(fin, "titulo") == "Fin de la partida"
        assert _texto(fin, "marca") == "Sin marca"
        assert "Fin de la partida" in visto and "Sin marca" in visto
        assert not _visible(fin, "puesto")
        assert "Nuevo récord" not in visto and "puesto" not in visto
        assert almacen.guardados == []


async def _ir_a(
    pilot: Pilot[None], juego: Buscaminas, destino: tuple[int, int]
) -> None:
    """Mueve el cursor de Desminado con las flechas hasta `destino`."""
    cursor = juego.cursor()
    assert cursor is not None
    (f, c), (df, dc) = cursor, destino
    teclas = (
        ["down"] * max(df - f, 0)
        + ["up"] * max(f - df, 0)
        + ["right"] * max(dc - c, 0)
        + ["left"] * max(c - dc, 0)
    )
    if teclas:
        await pilot.press(*teclas)
    assert juego.cursor() == destino


@pytest.mark.parametrize("entrada", [entrada_falsa(), *CATALOGO], ids=lambda e: e.id)
async def test_el_ancho_de_la_partida_es_el_que_ocupa_y_decide_donde_va_el_fin(
    entrada: EntradaJuego,
) -> None:
    app = Recreativa(catalogo=(entrada,), reloj=RelojManual())
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await _abrir(pilot)
        mesa = pantalla.query_one("#mesa" if pantalla.vista else "#marco")
        assert mesa.outer_size.width == pantalla.ancho_partida()
        derecha = PANTALLA.right - mesa.region.right
        al_lado = ancho_al_lado(pantalla.ancho_partida())
        if al_lado is not None:
            assert al_lado <= derecha
    esperado = {"falso": 29, "serpiente": None, "buscaminas": 23, "bloques": None}
    assert al_lado == esperado[entrada.id]
    assert ANCHO_MINIMO_AL_LADO == len("Nuevo récord: puesto 10") == 23


# La pantalla de récords


async def test_records_ensena_las_tablas_de_la_sesion_sin_releer_el_fichero() -> None:
    _ruta().write_bytes(
        _fichero_de_records({"uno": [(30, "2026-12-01"), (10, "2026-11-30")]})
    )
    catalogo = (
        entrada_falsa("uno", "Primero", marca=20),
        entrada_falsa("dos", "Segundo"),
    )
    app = Recreativa(catalogo=catalogo, reloj=RelojManual(), hoy=lambda: HOY)
    async with app.run_test(size=GRANDE) as pilot:
        await _abrir(pilot)
        fin = await _terminar(pilot)
        assert _texto(fin, "puesto") == "Nuevo récord: puesto 2"
        await pilot.press("escape")
        await pilot.pause()
        # Otro programa cambia el fichero: «Récords» enseña la memoria de la sesión.
        _ruta().write_bytes(_fichero_de_records({"uno": [(99, "2026-01-01")]}))
        await pilot.press("down", "down", "enter")
        await pilot.pause()
        records = app.screen
        assert isinstance(records, PantallaRecords)
        assert records.pagina == 0
        assert "Primero" in _texto(records, "nombre")
        lineas = [_texto(records, f"linea-{i}") for i in range(3)]
        assert lineas == [
            " 1. 30   01/12/2026",
            " 2. 20   18/12/2026",
            " 3. 10   30/11/2026",
        ]
        assert [_visible(records, f"linea-{i}") for i in range(4)] == [
            True,
            True,
            True,
            False,
        ]
        assert not _visible(records, "sin-marcas")
        visto = texto_de_la_captura(app)
        for linea in lineas:
            assert linea.strip() in visto
        await pilot.press("right")
        assert "Segundo" in _texto(records, "nombre")
        assert _visible(records, "sin-marcas")
        assert _texto(records, "sin-marcas") == "Sin marcas"
        assert not _visible(records, "linea-0")
        assert "Sin marcas" in texto_de_la_captura(app)
        await pilot.press("escape")
        await pilot.pause()
        assert isinstance(app.screen, Menu)


async def test_records_pasa_de_juego_con_las_flechas_y_la_decima_cabe() -> None:
    tablas = {
        "serpiente": [(9_999_999 - i, "2026-12-01") for i in range(10)],
        "buscaminas": [(9_990 + i, "2026-12-02") for i in range(10)],
        "bloques": [(1_000_000 - i, "2026-12-03") for i in range(10)],
    }
    _ruta().write_bytes(_fichero_de_records(tablas))
    app = Recreativa(reloj=RelojManual())
    async with app.run_test(size=GRANDE) as pilot:
        await pilot.press("down", "down", "down", "enter")
        await pilot.pause()
        records = app.screen
        assert isinstance(records, PantallaRecords)
        await pilot.press("left")
        assert records.pagina == 0
        vistas: list[int] = []
        for _ in range(4):
            vistas.append(records.pagina)
            entrada = CATALOGO[records.pagina]
            assert entrada.nombre in _texto(records, "nombre")
            decima = records.query_one("#linea-9", Static)
            assert decima.display
            assert decima.region.area > 0
            assert PANTALLA.contains_region(decima.region)
            ultima = tablas[entrada.id][-1][0]
            assert _texto(records, "linea-9").startswith(
                f"10. {entrada.formato_marca(ultima)}"
            )
            await pilot.press("right")
        assert vistas == [0, 1, 2, 2]
        for esperada in (1, 0, 0):
            await pilot.press("left")
            assert records.pagina == esperada


def test_las_lineas_de_records_llevan_la_fecha_dd_mm_aaaa_con_cuatro_cifras() -> None:
    entrada = entrada_falsa()
    tabla = (Entrada(120, date(2026, 12, 18)), Entrada(7, date(999, 5, 1)))
    assert lineas_de(entrada, tabla) == [
        " 1. 120   18/12/2026",
        " 2. 7     01/05/0999",
    ]


@pytest.mark.parametrize("tecla", ["ctrl+q", "ctrl+c", "ctrl+p", "tab", "shift+tab"])
async def test_las_teclas_de_textual_no_hacen_nada_en_records(tecla: str) -> None:
    app = Recreativa(catalogo=(entrada_falsa(),), reloj=RelojManual())
    async with app.run_test(size=GRANDE) as pilot:
        await pilot.press("down", "enter")
        await pilot.pause()
        records = app.screen
        assert isinstance(records, PantallaRecords)
        antes = (tuple(app.screen_stack), app.focused, len(app._notifications))
        await pilot.press(tecla)
        await pilot.pause()
        assert app.is_running
        assert app.screen is records
        assert (tuple(app.screen_stack), app.focused, len(app._notifications)) == antes


# Con «Agranda la terminal», la ventana de fin y «Récords» no responden (V2 R-33)


@pytest.mark.parametrize("tecla", ["r", "escape", "left", "right", "enter"])
@pytest.mark.parametrize("donde", ["fin", "records"])
async def test_con_la_terminal_pequena_no_responden_y_luego_si(
    donde: str, tecla: str
) -> None:
    catalogo = (entrada_falsa("uno", "Primero"), entrada_falsa("dos", "Segundo"))
    app = Recreativa(catalogo=catalogo, reloj=RelojManual())
    async with app.run_test(size=GRANDE) as pilot:
        if donde == "fin":
            await _abrir(pilot)
            arriba = await _terminar(pilot)
        else:
            await pilot.press("down", "down", "enter")
            await pilot.pause()
            arriba = app.screen
            assert isinstance(arriba, PantallaRecords)
        await pilot.resize_terminal(*PEQUENO)
        await pilot.pause()
        assert isinstance(app.screen, PantallaPequena)
        pila = tuple(app.screen_stack)
        pagina = getattr(arriba, "pagina", None)

        await pilot.press(tecla)
        await pilot.pause()
        assert tuple(app.screen_stack) == pila
        assert getattr(arriba, "pagina", None) == pagina

        await pilot.resize_terminal(*GRANDE)
        await pilot.pause()
        assert app.screen is arriba
        assert tuple(app.screen_stack) == pila[:-1]
        if isinstance(arriba, PantallaRecords):
            assert arriba.pagina == 0
            await pilot.press("right")
            assert arriba.pagina == 1
        else:
            await pilot.press("escape")
            await pilot.pause()
            assert isinstance(app.screen, Menu)


# Avisos al arrancar


async def test_con_el_fichero_danado_el_menu_avisa_y_el_fichero_queda_apartado() -> (
    None
):
    _ruta().write_bytes(b"roto")
    app = Recreativa(catalogo=(entrada_falsa(),), reloj=RelojManual())
    async with app.run_test(size=GRANDE):
        menu = app.screen
        assert isinstance(menu, Menu)
        aviso = str(menu.query_one("#aviso", Static).content)
        assert aviso.startswith("El fichero de récords estaba dañado")
    assert not _ruta().exists()
    apartados = list(_ruta().parent.glob("records.json.danado-*"))
    assert len(apartados) == 1
    assert apartados[0].name in aviso
    assert apartados[0].read_bytes() == b"roto"


async def test_con_el_fichero_ilegible_no_se_guarda_y_se_avisa_en_menu_y_fin(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    contenido = _fichero_de_records({"falso": [(3, "2026-12-01")]})
    _ruta().write_bytes(contenido)
    leer = Path.read_bytes
    ruta = _ruta().absolute()

    def ilegible(self: Path) -> bytes:
        if self.absolute() == ruta:
            raise PermissionError("ilegible simulado")
        return leer(self)

    app = Recreativa(catalogo=(entrada_falsa(marca=5),), reloj=RelojManual())
    # Con `monkeypatch.context()`: `undo()` desharía también el fixture `autouse`.
    with monkeypatch.context() as m:
        m.setattr(Path, "read_bytes", ilegible)
        async with app.run_test(size=GRANDE) as pilot:
            menu = app.screen
            assert isinstance(menu, Menu)
            assert SIN_GUARDAR in str(menu.query_one("#aviso", Static).content)
            # se ve, aunque la línea se parta en dos
            assert SIN_GUARDAR in " ".join(texto_de_la_captura(app).split())
            await _abrir(pilot)
            fin = await _terminar(pilot)
            assert SIN_GUARDAR in _texto(fin, "aviso")
            assert _visible(fin, "aviso")
            assert NO_SE_GUARDARAN in _texto(fin, "aviso")
    assert _ruta().read_bytes() == contenido
