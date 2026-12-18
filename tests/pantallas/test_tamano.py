"""Cada juego cabe en 80×24 con su marco, su línea de marca y la de ayuda (T-04).

Parametrizado con el juego falso y con cada entrada de `CATALOGO`
(hito-1.md#pantalla-de-juego, V1 R-29). Derrumbe, además, tiene su panel a la derecha
del pozo, con la vista previa y la línea de marca (T-07, V3 R-19 y V2 R-27).
"""

import dataclasses

import pytest
from dibujado import linea_entera
from juego_falso import entrada_falsa
from reloj_manual import RelojManual
from textual.geometry import Region, Size
from textual.widgets import Static

from recreativa.app import Recreativa
from recreativa.catalogo import CATALOGO, EntradaJuego
from recreativa.pantallas.juego import PantallaJuego
from recreativa.pantallas.tablero import ANCHO_CASILLA
from recreativa.reglas.bloques import Bloques

ENTRADAS = [entrada_falsa(), *CATALOGO]

PANTALLA = Region(0, 0, 80, 24)


@pytest.mark.parametrize("entrada", ENTRADAS, ids=lambda e: e.id)
async def test_el_juego_cabe_en_80_por_24(entrada: EntradaJuego) -> None:
    app = Recreativa(catalogo=(entrada,), reloj=RelojManual())
    async with app.run_test(size=(80, 24)) as pilot:
        await pilot.press("enter")
        await pilot.pause()
        pantalla = app.screen
        assert isinstance(pantalla, PantallaJuego)

        marco = pantalla.query_one("#marco")
        marca = pantalla.query_one("#marca", Static)
        teclas = pantalla.query_one("#teclas", Static)
        for widget in (marco, marca, teclas):
            assert widget.region.area > 0, widget.id
            assert PANTALLA.contains_region(widget.region), widget.id

        filas = pantalla.juego.tablero()
        tablero = pantalla.tablero
        assert tablero.region.size == Size(ANCHO_CASILLA * len(filas[0]), len(filas))
        assert marco.region.contains_region(tablero.region)
        assert marco.content_region.contains_region(tablero.region)

        texto = linea_entera(marca)
        for etiqueta, valor in pantalla.juego.marcador():
            assert etiqueta in texto
            assert valor in texto
            assert f"{etiqueta}: {valor}" in texto


def derrumbe() -> EntradaJuego:
    (entrada,) = [e for e in CATALOGO if e.id == "bloques"]
    return entrada


async def test_el_panel_de_derrumbe_cabe_junto_al_pozo_sin_solaparse() -> None:
    app = Recreativa(catalogo=(derrumbe(),), reloj=RelojManual())
    async with app.run_test(size=(80, 24)) as pilot:
        await pilot.press("enter")
        await pilot.pause()
        pantalla = app.screen
        assert isinstance(pantalla, PantallaJuego)
        marco = pantalla.query_one("#marco")
        panel = pantalla.query_one("#panel")
        vista = pantalla.query_one("#vista")
        marca = pantalla.query_one("#marca", Static)

        for widget in (panel, vista, marca):
            assert widget.region.area > 0, widget.id
            assert PANTALLA.contains_region(widget.region), widget.id
            assert not widget.region.overlaps(marco.region), widget.id
            assert widget.region.x >= marco.region.right, widget.id
        assert panel.region.contains_region(vista.region)
        assert panel.region.contains_region(marca.region)
        assert not vista.region.overlaps(marca.region)
        # una pieza de 4×4 sin recortar (V2 R-27)
        assert vista.region.height >= 4
        assert vista.region.width >= 8
        assert linea_entera(marca) == "Puntos: 0   Líneas: 0"


async def test_la_linea_de_marca_del_panel_cabe_con_cifras_grandes() -> None:
    juego = Bloques(1)
    juego._puntos = 9_999_999
    juego._lineas = 99_999
    entrada = dataclasses.replace(derrumbe(), crear=lambda semilla: juego)
    app = Recreativa(catalogo=(entrada,), reloj=RelojManual())
    async with app.run_test(size=(80, 24)) as pilot:
        await pilot.press("enter")
        await pilot.pause()
        pantalla = app.screen
        assert isinstance(pantalla, PantallaJuego)
        marca = pantalla.query_one("#marca", Static)
        assert linea_entera(marca) == "Puntos: 9999999   Líneas: 99999"
        assert PANTALLA.contains_region(marca.region)
