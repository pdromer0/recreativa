"""App y menú, teclas de Textual desactivadas y terminal pequeña (T-03).

Ver hito-1.md#aplicación-y-menú y V2 R-33. Todo con `run_test` y `Pilot`: sin terminal.
T-08 añade «Récords» entre los juegos y «Salir», el almacén real por defecto, `hoy` y el
aviso de `cargar()` en la línea `#aviso`.
"""

import importlib
import runpy
import time
import tomllib
from datetime import date
from pathlib import Path

import pytest
from almacen_espia import AlmacenEspia
from juego_falso import entrada_falsa
from reloj_manual import RelojManual
from textual.widgets import Static

from recreativa.almacen import Almacen
from recreativa.app import Recreativa, main
from recreativa.pantallas.ayuda import PantallaAyuda
from recreativa.pantallas.juego import PantallaJuego
from recreativa.pantallas.menu import Menu
from recreativa.pantallas.pequena import PantallaPequena
from recreativa.pantallas.records import PantallaRecords
from recreativa.teclas import texto_ayuda

PYPROJECT = Path(__file__).resolve().parents[2] / "pyproject.toml"


UNO = entrada_falsa("uno", "Primero")
DOS = entrada_falsa("dos", "Segundo")
CATALOGO_PRUEBA = (UNO, DOS)


def _menu(app: Recreativa) -> Menu:
    menu = next(p for p in app.screen_stack if isinstance(p, Menu))
    return menu


def _textos(menu: Menu) -> list[str]:
    """El texto de cada línea de opción, sin la marca de selección."""
    return [str(w.content)[2:] for w in menu.query(".opcion").results(Static)]


def _seleccionadas(menu: Menu) -> list[int]:
    return [
        i for i, w in enumerate(menu.query(".opcion")) if w.has_class("seleccionada")
    ]


def _estado(app: Recreativa) -> tuple[object, ...]:
    """Lo que no puede cambiar con una tecla inerte."""
    return (
        app.is_running,
        app.screen,
        tuple(app.screen_stack),
        app.focused,
        _menu(app).seleccion,
        len(app._notifications),  # `ctrl+c` de Textual avisa con una notificación
    )


# main, pyproject y __main__


def test_pyproject_declara_el_script_y_main_es_invocable() -> None:
    with PYPROJECT.open("rb") as fichero:
        datos = tomllib.load(fichero)
    destino = datos["project"]["scripts"]["recreativa"]
    assert destino == "recreativa.app:main"
    modulo, _, funcion = destino.partition(":")
    assert callable(getattr(importlib.import_module(modulo), funcion))
    assert main is getattr(importlib.import_module(modulo), funcion)


@pytest.fixture
def espia_run(monkeypatch: pytest.MonkeyPatch) -> list[Recreativa]:
    llamadas: list[Recreativa] = []

    def run(self: Recreativa, *args: object, **kwargs: object) -> None:
        llamadas.append(self)

    monkeypatch.setattr(Recreativa, "run", run)
    return llamadas


def test_main_arranca_la_app_una_vez(espia_run: list[Recreativa]) -> None:
    main()
    assert len(espia_run) == 1


def test_ejecutar_el_paquete_arranca_la_app_una_vez(
    espia_run: list[Recreativa],
) -> None:
    runpy.run_module("recreativa", run_name="__main__")
    assert len(espia_run) == 1


def test_importar_el_paquete_main_no_arranca_nada(espia_run: list[Recreativa]) -> None:
    runpy.run_module("recreativa.__main__", run_name="no_es_main")
    assert espia_run == []


# parámetros de la App


def test_los_parametros_opcionales_se_guardan() -> None:
    def reloj() -> float:
        return 1.5

    def hoy() -> date:
        return date(2026, 12, 18)

    almacen = AlmacenEspia()
    app = Recreativa(
        catalogo=CATALOGO_PRUEBA, semilla=7, reloj=reloj, almacen=almacen, hoy=hoy
    )
    assert app.catalogo == CATALOGO_PRUEBA
    assert app.semilla == 7
    assert app.reloj is reloj
    assert app.almacen is almacen
    assert app.hoy is hoy


def test_sin_parametros_usa_los_de_por_defecto() -> None:
    from recreativa.catalogo import CATALOGO

    app = Recreativa()
    assert app.catalogo is CATALOGO
    assert app.semilla is None
    assert app.reloj is time.monotonic
    assert isinstance(app.almacen, Almacen)
    assert app.hoy == date.today
    # el almacén conoce los juegos del catálogo de la App, no los de `CATALOGO`
    propio = Recreativa(catalogo=CATALOGO_PRUEBA).almacen
    assert isinstance(propio, Almacen)
    assert propio._sentidos == {"uno": False, "dos": False}


# el menú


async def test_el_menu_muestra_los_juegos_y_salir_con_el_primero_seleccionado() -> None:
    app = Recreativa(catalogo=CATALOGO_PRUEBA)
    async with app.run_test(size=(80, 24)):
        menu = _menu(app)
        assert app.screen is menu
        assert _textos(menu) == ["Primero", "Segundo", "Récords", "Salir"]
        assert menu.seleccion == 0
        assert _seleccionadas(menu) == [0]


async def test_el_catalogo_vacio_solo_tiene_records_y_salir() -> None:
    app = Recreativa(catalogo=())
    async with app.run_test(size=(80, 24)) as pilot:
        menu = _menu(app)
        assert _textos(menu) == ["Récords", "Salir"]
        await pilot.press("question_mark")
        assert app.screen is menu
        await pilot.press("down", "down", "question_mark")
        assert menu.seleccion == 1
        assert app.screen is menu


async def test_abajo_y_arriba_mueven_la_seleccion_y_se_paran_en_los_extremos() -> None:
    app = Recreativa(catalogo=CATALOGO_PRUEBA)
    async with app.run_test(size=(80, 24)) as pilot:
        menu = _menu(app)
        await pilot.press("up")
        assert menu.seleccion == 0
        await pilot.press("down")
        assert menu.seleccion == 1
        assert _seleccionadas(menu) == [1]
        await pilot.press("down")
        assert menu.seleccion == 2
        assert _seleccionadas(menu) == [2]
        await pilot.press("down")
        assert menu.seleccion == 3
        assert _seleccionadas(menu) == [3]
        await pilot.press("down", "down")
        assert menu.seleccion == 3
        await pilot.press("up")
        assert menu.seleccion == 2
        await pilot.press("up", "up", "up", "up")
        assert menu.seleccion == 0
        assert _seleccionadas(menu) == [0]


def _partidas(app: Recreativa) -> list[PantallaJuego]:
    return [p for p in app.screen_stack if isinstance(p, PantallaJuego)]


async def test_enter_sobre_un_juego_abre_su_partida() -> None:
    app = Recreativa(catalogo=CATALOGO_PRUEBA, reloj=RelojManual())
    async with app.run_test(size=(80, 24)) as pilot:
        menu = _menu(app)
        await pilot.press("enter")
        primera = app.screen
        assert isinstance(primera, PantallaJuego)
        assert primera.entrada is UNO
        assert _partidas(app) == [primera]
        await pilot.press("escape", "s")
        await pilot.pause()
        assert app.screen is menu
        assert _partidas(app) == []
        await pilot.press("down", "enter")
        segunda = app.screen
        assert isinstance(segunda, PantallaJuego)
        assert segunda.entrada is DOS
        assert _partidas(app) == [segunda]
        assert app.is_running


async def test_enter_sobre_records_abre_la_pantalla_de_records() -> None:
    app = Recreativa(catalogo=CATALOGO_PRUEBA)
    async with app.run_test(size=(80, 24)) as pilot:
        menu = _menu(app)
        await pilot.press("down", "down", "enter")
        await pilot.pause()
        assert isinstance(app.screen, PantallaRecords)
        assert _partidas(app) == []
        await pilot.press("escape")
        await pilot.pause()
        assert app.screen is menu
        assert menu.seleccion == 2
        assert app.is_running


async def test_enter_sobre_salir_termina_la_app() -> None:
    app = Recreativa(catalogo=CATALOGO_PRUEBA)
    async with app.run_test(size=(80, 24)) as pilot:
        await pilot.press("down", "down", "down", "enter")
        await pilot.pause()
        assert not app.is_running
        assert _partidas(app) == []


async def test_el_menu_tiene_la_linea_de_aviso_vacia() -> None:
    app = Recreativa(catalogo=CATALOGO_PRUEBA)
    async with app.run_test(size=(80, 24)):
        aviso = _menu(app).query_one("#aviso", Static)
        assert str(aviso.content) == ""


async def test_al_arrancar_se_carga_el_almacen_una_vez_y_su_aviso_va_al_menu() -> None:
    almacen = AlmacenEspia(aviso_carga="Aviso de prueba al cargar")
    app = Recreativa(catalogo=CATALOGO_PRUEBA, almacen=almacen)
    assert almacen.cargas == 0
    async with app.run_test(size=(80, 24)) as pilot:
        aviso = _menu(app).query_one("#aviso", Static)
        assert str(aviso.content) == "Aviso de prueba al cargar"
        await pilot.press("down", "down", "enter", "escape")
        await pilot.pause()
        assert almacen.cargas == 1


async def test_el_menu_del_catalogo_real_muestra_los_juegos_records_y_salir() -> None:
    from recreativa.catalogo import CATALOGO

    app = Recreativa(catalogo=CATALOGO)
    async with app.run_test(size=(80, 24)):
        assert _textos(_menu(app)) == [
            "Víbora",
            "Desminado",
            "Derrumbe",
            "Récords",
            "Salir",
        ]


def test_los_ids_y_nombres_del_catalogo_real() -> None:
    from recreativa.catalogo import CATALOGO

    assert [(e.id, e.nombre) for e in CATALOGO] == [
        ("serpiente", "Víbora"),
        ("buscaminas", "Desminado"),
        ("bloques", "Derrumbe"),
    ]


# la ayuda


@pytest.mark.parametrize("cierre", ["escape", "question_mark"])
@pytest.mark.parametrize("indice", [0, 1])
async def test_la_ayuda_se_abre_con_el_texto_del_juego_y_se_cierra(
    indice: int, cierre: str
) -> None:
    app = Recreativa(catalogo=CATALOGO_PRUEBA)
    async with app.run_test(size=(80, 24)) as pilot:
        menu = _menu(app)
        for _ in range(indice):
            await pilot.press("down")
        await pilot.press("question_mark")
        assert isinstance(app.screen, PantallaAyuda)
        assert len(app.screen_stack) == 3
        ayuda = app.screen.query_one("#ayuda", Static)
        assert str(ayuda.content) == texto_ayuda(CATALOGO_PRUEBA[indice])
        await pilot.press(cierre)
        assert app.screen is menu
        assert len(app.screen_stack) == 2
        assert menu.seleccion == indice


async def test_con_la_ayuda_abierta_el_menu_no_responde() -> None:
    app = Recreativa(catalogo=CATALOGO_PRUEBA)
    async with app.run_test(size=(80, 24)) as pilot:
        menu = _menu(app)
        await pilot.press("question_mark")
        await pilot.press("down", "up", "enter", "p", "s")
        assert isinstance(app.screen, PantallaAyuda)
        assert menu.seleccion == 0
        assert _partidas(app) == []


@pytest.mark.parametrize("abajo", [2, 3], ids=["records", "salir"])
async def test_la_ayuda_sobre_records_o_salir_no_hace_nada(abajo: int) -> None:
    app = Recreativa(catalogo=CATALOGO_PRUEBA)
    async with app.run_test(size=(80, 24)) as pilot:
        menu = _menu(app)
        await pilot.press(*["down"] * abajo)
        antes = tuple(app.screen_stack)
        await pilot.press("question_mark")
        assert app.screen is menu
        assert tuple(app.screen_stack) == antes
        assert app.is_running


# teclas de Textual desactivadas


@pytest.mark.parametrize("tecla", ["ctrl+q", "ctrl+c", "ctrl+p", "tab", "shift+tab"])
async def test_las_teclas_de_textual_no_hacen_nada_en_el_menu(tecla: str) -> None:
    app = Recreativa(catalogo=CATALOGO_PRUEBA)
    async with app.run_test(size=(80, 24)) as pilot:
        await pilot.press("down")
        antes = _estado(app)
        await pilot.press(tecla)
        await pilot.pause()
        assert _estado(app) == antes
        assert app.is_running
        assert not app.screen.query("CommandPalette")


@pytest.mark.parametrize("tecla", ["ctrl+q", "ctrl+c", "ctrl+p", "tab", "shift+tab"])
async def test_las_teclas_de_textual_no_hacen_nada_en_la_ayuda(tecla: str) -> None:
    app = Recreativa(catalogo=CATALOGO_PRUEBA)
    async with app.run_test(size=(80, 24)) as pilot:
        await pilot.press("question_mark")
        antes = _estado(app)
        await pilot.press(tecla)
        await pilot.pause()
        assert _estado(app) == antes
        assert isinstance(app.screen, PantallaAyuda)


# terminal pequeña


def _se_ve_el_aviso(app: Recreativa) -> bool:
    return isinstance(app.screen, PantallaPequena) and "Agranda la terminal" in str(
        app.screen.query_one("#pequena", Static).content
    )


@pytest.mark.parametrize("tamano", [(79, 24), (80, 23)])
async def test_al_encoger_se_ve_el_aviso_y_al_agrandar_desaparece(
    tamano: tuple[int, int],
) -> None:
    app = Recreativa(catalogo=CATALOGO_PRUEBA)
    async with app.run_test(size=(80, 24)) as pilot:
        menu = _menu(app)
        assert not _se_ve_el_aviso(app)
        await pilot.resize_terminal(*tamano)
        await pilot.pause()
        assert _se_ve_el_aviso(app)
        assert len(app.screen_stack) == 3
        await pilot.resize_terminal(80, 24)
        await pilot.pause()
        assert not _se_ve_el_aviso(app)
        assert app.screen is menu
        assert len(app.screen_stack) == 2


async def test_arrancando_en_60_por_20_se_ve_el_aviso_desde_el_principio() -> None:
    app = Recreativa(catalogo=CATALOGO_PRUEBA)
    async with app.run_test(size=(60, 20)) as pilot:
        await pilot.pause()
        assert _se_ve_el_aviso(app)
        assert len(app.screen_stack) == 3
        await pilot.resize_terminal(80, 24)
        await pilot.pause()
        assert app.screen is _menu(app)
        assert len(app.screen_stack) == 2


async def test_encoger_varias_veces_no_apila_avisos() -> None:
    app = Recreativa(catalogo=CATALOGO_PRUEBA)
    async with app.run_test(size=(80, 24)) as pilot:
        await pilot.resize_terminal(70, 20)
        await pilot.pause()
        await pilot.resize_terminal(60, 20)
        await pilot.pause()
        assert len(app.screen_stack) == 3
        await pilot.resize_terminal(100, 40)
        await pilot.pause()
        assert len(app.screen_stack) == 2
        assert not _se_ve_el_aviso(app)


async def test_agrandar_con_la_ayuda_debajo_retira_solo_el_aviso() -> None:
    app = Recreativa(catalogo=CATALOGO_PRUEBA)
    async with app.run_test(size=(80, 24)) as pilot:
        await pilot.press("question_mark")
        await pilot.resize_terminal(79, 24)
        await pilot.pause()
        assert _se_ve_el_aviso(app)
        assert len(app.screen_stack) == 4
        await pilot.resize_terminal(80, 24)
        await pilot.pause()
        assert isinstance(app.screen, PantallaAyuda)
        assert len(app.screen_stack) == 3


async def test_si_algo_se_abre_encima_del_aviso_se_retira_al_quedar_arriba() -> None:
    app = Recreativa(catalogo=CATALOGO_PRUEBA)
    async with app.run_test(size=(60, 20)) as pilot:
        await pilot.pause()
        assert _se_ve_el_aviso(app)
        await app.push_screen(PantallaAyuda(UNO))
        await pilot.resize_terminal(80, 24)
        await pilot.pause()
        # Con la ayuda arriba, el aviso espera debajo.
        assert isinstance(app.screen, PantallaAyuda)
        assert len(app.screen_stack) == 4
        await pilot.press("escape")
        await pilot.pause()
        assert app.screen is _menu(app)
        assert len(app.screen_stack) == 2


async def test_si_algo_se_cierra_con_la_terminal_aun_pequena_sigue_el_aviso() -> None:
    app = Recreativa(catalogo=CATALOGO_PRUEBA)
    async with app.run_test(size=(60, 20)) as pilot:
        await pilot.pause()
        await app.push_screen(PantallaAyuda(UNO))
        await pilot.press("escape")
        await pilot.pause()
        assert _se_ve_el_aviso(app)
        assert len(app.screen_stack) == 3


TECLAS_CON_AVISO = [
    "down",
    "up",
    "enter",
    "escape",
    "question_mark",
    "p",
    "s",
]


@pytest.mark.parametrize("tecla", TECLAS_CON_AVISO)
async def test_con_el_aviso_a_la_vista_ninguna_tecla_hace_nada(tecla: str) -> None:
    app = Recreativa(catalogo=CATALOGO_PRUEBA, reloj=RelojManual())
    async with app.run_test(size=(80, 24)) as pilot:
        await pilot.press("down")
        await pilot.resize_terminal(79, 24)
        await pilot.pause()
        antes = _estado(app)
        await pilot.press(tecla)
        await pilot.pause()
        assert _estado(app) == antes
        assert _se_ve_el_aviso(app)
        assert app.is_running
        await pilot.resize_terminal(80, 24)
        await pilot.pause()
        assert _menu(app).seleccion == 1
        await pilot.press("down")
        assert _menu(app).seleccion == 2


async def test_con_el_aviso_a_la_vista_enter_sobre_salir_no_cierra() -> None:
    app = Recreativa(catalogo=CATALOGO_PRUEBA, reloj=RelojManual())
    async with app.run_test(size=(80, 24)) as pilot:
        await pilot.press("down", "down", "down")
        await pilot.resize_terminal(79, 24)
        await pilot.pause()
        await pilot.press("enter")
        await pilot.pause()
        assert app.is_running
        assert _se_ve_el_aviso(app)


@pytest.mark.parametrize("tecla", ["ctrl+q", "ctrl+c", "ctrl+p", "tab", "shift+tab"])
async def test_las_teclas_de_textual_tampoco_hacen_nada_con_el_aviso(
    tecla: str,
) -> None:
    app = Recreativa(catalogo=CATALOGO_PRUEBA)
    async with app.run_test(size=(60, 20)) as pilot:
        await pilot.pause()
        antes = _estado(app)
        await pilot.press(tecla)
        await pilot.pause()
        assert _estado(app) == antes
        assert _se_ve_el_aviso(app)
