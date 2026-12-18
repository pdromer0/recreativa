"""Cada juego cabe en 80×24 con su marco, su línea de marca y la de ayuda (T-04).

Parametrizado con el juego falso y con cada entrada de `CATALOGO`
(hito-1.md#pantalla-de-juego, V1 R-29). La vista previa y el panel de Derrumbe los
comprueba T-07 (V3 R-19).
"""

import pytest
from dibujado import lineas_dibujadas
from juego_falso import entrada_falsa
from reloj_manual import RelojManual
from textual.geometry import Region, Size
from textual.widgets import Static

from recreativa.app import Recreativa
from recreativa.catalogo import CATALOGO, EntradaJuego
from recreativa.pantallas.juego import PantallaJuego
from recreativa.pantallas.tablero import ANCHO_CASILLA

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

        primera, *resto = lineas_dibujadas(marca)
        texto = primera.strip()
        assert texto == str(marca.content), "la línea de marca no se dibuja entera"
        assert all(not otra.strip() for otra in resto)
        for etiqueta, valor in pantalla.juego.marcador():
            assert etiqueta in texto
            assert valor in texto
            assert f"{etiqueta}: {valor}" in texto
