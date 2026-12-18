"""Lo que la pantalla de juego pone para Derrumbe (T-07, V3 R-19 y V3 R-29).

El panel con la vista previa, la vista previa tapada con la partida detenida y los siete
colores de las formas. Todo se lee de lo que dibuja cada widget (`render_lines`), no de
la captura: una superpuesta opaca taparía el widget tanto si dibuja como si no.
"""

import dataclasses

import pytest
from dibujado import casillas_dibujadas, lineas_dibujadas
from juego_falso import entrada_falsa
from reloj_manual import RelojManual
from textual.pilot import Pilot
from textual.widget import Widget

from recreativa.app import Recreativa
from recreativa.catalogo import CATALOGO, EntradaJuego
from recreativa.pantallas.juego import EstadoPartida, PantallaJuego
from recreativa.pantallas.tablero import COLORES, DIBUJO, dibujar
from recreativa.reglas.bloques import FORMAS, Bloques, Pieza
from recreativa.reglas.juego import Celda

GRANDE = (80, 24)
PEQUENO = (70, 20)

PALETA: dict[Celda, str] = {
    Celda.FORMA_I: "#e07a5f",
    Celda.FORMA_O: "#f2cc8f",
    Celda.FORMA_T: "#81b29a",
    Celda.FORMA_S: "#5da9e9",
    Celda.FORMA_Z: "#c77dff",
    Celda.FORMA_J: "#f15bb5",
    Celda.FORMA_L: "#9c6644",
}
"""Los colores de hito-1.md#pantalla-de-juego, copiados a mano de la especificación."""

FORMA = {f.celda: f for f in FORMAS}


def derrumbe() -> EntradaJuego:
    (entrada,) = [e for e in CATALOGO if e.id == "bloques"]
    return entrada


def con_juego(juego: Bloques) -> EntradaJuego:
    """La entrada de Derrumbe, pero con una partida ya preparada."""
    return dataclasses.replace(derrumbe(), crear=lambda semilla: juego)


async def abrir(pilot: Pilot[None]) -> PantallaJuego:
    await pilot.press("enter")
    await pilot.pause()
    pantalla = pilot.app.screen
    assert isinstance(pantalla, PantallaJuego)
    return pantalla


def app_de(entrada: EntradaJuego) -> Recreativa:
    return Recreativa(catalogo=(entrada,), reloj=RelojManual())


# --- El panel ------------------------------------------------------------------------


async def test_un_juego_sin_vista_previa_no_muestra_panel() -> None:
    app = app_de(entrada_falsa())
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await abrir(pilot)
        assert pantalla.vista is None
        assert len(pantalla.query("#vista")) == 0
        assert len(pantalla.query("#panel")) == 0
        # la marca va debajo del tablero, como siempre
        assert pantalla.query_one("#marca").region.y >= pantalla.tablero.region.bottom


async def test_un_juego_con_vista_previa_la_dibuja_en_un_panel_junto_al_pozo() -> None:
    previa = ((Celda.FORMA_T, Celda.VACIA), (Celda.FORMA_T, Celda.FORMA_T))
    app = app_de(entrada_falsa(vista_previa=previa))
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await abrir(pilot)
        assert pantalla.vista is not None
        panel = pantalla.query_one("#panel")
        marco = pantalla.query_one("#marco")
        marca = pantalla.query_one("#marca")
        assert panel.region.contains_region(pantalla.vista.region)
        assert panel.region.contains_region(marca.region)
        assert panel.region.x >= marco.region.right
        lineas = lineas_dibujadas(pantalla.vista)
        dibujo = DIBUJO[Celda.FORMA_T]
        assert lineas[0].startswith(dibujo + "  ")
        assert lineas[1].startswith(dibujo * 2)
        assert not lineas[2].strip()


async def test_la_vista_previa_dibuja_la_pieza_siguiente_de_derrumbe() -> None:
    app = app_de(derrumbe())
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await abrir(pilot)
        assert pantalla.vista is not None
        previa = pantalla.juego.vista_previa()
        assert previa is not None
        esperado = dibujar(previa, None).plain.split("\n")
        dibujado = [linea.rstrip() for linea in lineas_dibujadas(pantalla.vista)]
        assert dibujado[: len(esperado)] == [linea.rstrip() for linea in esperado]
        assert any("█" in linea for linea in dibujado)


async def test_el_panel_sigue_a_la_pieza_siguiente() -> None:
    juego = Bloques(1)
    app = app_de(con_juego(juego))
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await abrir(pilot)
        assert pantalla.vista is not None
        antes = lineas_dibujadas(pantalla.vista)
        otra = (
            Celda.FORMA_I if juego._siguiente.celda is Celda.FORMA_O else Celda.FORMA_O
        )
        juego._siguiente = FORMA[otra]
        pantalla.avanzar(0.0)
        await pilot.pause()
        assert lineas_dibujadas(pantalla.vista) != antes


# --- La vista previa, tapada con la partida detenida ---------------------------------


def _hay_pieza(pantalla: PantallaJuego) -> bool:
    assert pantalla.vista is not None
    return any("█" in linea for linea in lineas_dibujadas(pantalla.vista))


@pytest.mark.parametrize(
    ("detener", "reanudar"),
    [
        (("p",), ("p",)),
        (("question_mark",), ("escape", "p")),
        (("r",), ("n",)),
        (("escape",), ("escape",)),
        ((PEQUENO,), (GRANDE, "p")),
    ],
    ids=["pausa", "ayuda", "confirmar-r", "confirmar-esc", "terminal-pequena"],
)
async def test_la_vista_previa_se_tapa_con_la_partida_detenida(
    detener: tuple[object, ...], reanudar: tuple[object, ...]
) -> None:
    async def hacer(pilot: Pilot[None], pasos: tuple[object, ...]) -> None:
        for paso in pasos:
            if isinstance(paso, tuple):
                await pilot.resize_terminal(*paso)
            else:
                await pilot.press(str(paso))
            await pilot.pause()

    app = app_de(derrumbe())
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await abrir(pilot)
        assert pantalla.vista is not None
        assert _hay_pieza(pantalla)
        antes = lineas_dibujadas(pantalla.vista)
        await hacer(pilot, detener)
        assert pantalla.estado is EstadoPartida.DETENIDA
        assert pantalla.vista.tapado
        assert not _hay_pieza(pantalla)
        await hacer(pilot, reanudar)
        assert pantalla.estado is EstadoPartida.EN_MARCHA
        assert not pantalla.vista.tapado
        assert lineas_dibujadas(pantalla.vista) == antes


# --- Los colores ---------------------------------------------------------------------


def test_la_paleta_son_siete_colores_distintos_y_los_de_la_especificacion() -> None:
    assert {k: v.lower() for k, v in COLORES.items()} == PALETA
    assert len(set(PALETA.values())) == 7


def _bloques_de(widget: Widget) -> list[tuple[int, int, str | None]]:
    """Las casillas con bloque de un widget: fila, columna y color."""
    return [
        (f, c, color)
        for f, fila in enumerate(casillas_dibujadas(widget))
        for c, (texto, color) in enumerate(fila)
        if texto == DIBUJO[Celda.FORMA_I]
    ]


@pytest.mark.parametrize("celda", list(PALETA), ids=lambda c: c.name)
async def test_cada_forma_lleva_su_color_en_el_pozo_la_pieza_y_la_vista_previa(
    celda: Celda,
) -> None:
    juego = Bloques(1)
    juego._pozo[19][0] = celda
    juego._pozo[19][1] = celda
    juego._pieza = Pieza.nueva(FORMA[celda])
    juego._siguiente = FORMA[celda]
    app = app_de(con_juego(juego))
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await abrir(pilot)
        assert pantalla.vista is not None
        esperado = PALETA[celda]
        pozo = _bloques_de(pantalla.tablero)
        previa = _bloques_de(pantalla.vista)
        fijados = [b for b in pozo if b[0] == 19]
        cayendo = [b for b in pozo if b[0] < 19]
        assert len(fijados) == 2
        assert len(cayendo) == 4
        assert len(previa) == 4
        assert {color for _, _, color in pozo + previa} == {esperado}


async def test_las_siete_formas_se_distinguen_por_su_color_en_un_pozo_mezclado() -> (
    None
):
    juego = Bloques(1)
    for columna, celda in enumerate(PALETA):
        juego._pozo[19][columna] = celda
    app = app_de(con_juego(juego))
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await abrir(pilot)
        fila = casillas_dibujadas(pantalla.tablero)[19]
        colores = [color for _, color in fila[:7]]
        assert colores == list(PALETA.values())
        assert len(set(colores)) == 7


async def test_el_color_se_conserva_al_borrar_filas_y_bajar_lo_de_arriba() -> None:
    juego = Bloques(1)
    for columna in range(9):
        juego._pozo[19][columna] = Celda.FORMA_Z
    juego._pozo[18][0] = Celda.FORMA_J
    juego._pieza = Pieza(
        FORMA[Celda.FORMA_I],
        tuple(tuple(c == "#" for c in f) for f in ("...#", "...#", "...#", "...#")),
        0,
        6,
    )
    app = app_de(con_juego(juego))
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await abrir(pilot)
        await pilot.press("space")
        await pilot.pause()
        fila_19 = casillas_dibujadas(pantalla.tablero)[19]
        assert fila_19[0][1] == PALETA[Celda.FORMA_J]  # la J bajó de la fila 18
        assert fila_19[9][1] == PALETA[Celda.FORMA_I]  # lo que sobró de la I
