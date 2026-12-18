"""Lo que dibuja un widget en su región, aunque otra pantalla lo cubra.

Son las líneas que el compositor de Textual pinta en la región del widget
(`render_lines`), ya recortadas a su tamaño. A diferencia de la captura de la terminal
(`app.export_screenshot()`), no dependen de lo que haya encima: una superpuesta opaca
taparía el widget tanto si dibuja su contenido como si no.
"""

import html
import re

from textual.app import App
from textual.geometry import Region
from textual.widget import Widget
from textual.widgets import Static


def lineas_dibujadas(widget: Widget) -> list[str]:
    """El texto de cada línea que dibuja `widget`, con su borde y su relleno."""
    ancho, alto = widget.outer_size
    assert ancho > 0 and alto > 0, f"{widget!r} no ocupa sitio"
    return [linea.text for linea in widget.render_lines(Region(0, 0, ancho, alto))]


def linea_entera(widget: Static) -> str:
    """El texto que dibuja una línea, comprobando que sale entero en una sola."""
    primera, *resto = lineas_dibujadas(widget)
    texto = primera.strip()
    assert texto == str(widget.content), f"{widget.id} no se dibuja entera: {texto!r}"
    assert all(not otra.strip() for otra in resto), (
        f"{widget.id} ocupa más de una línea"
    )
    return texto


def casillas_dibujadas(
    widget: Widget, ancho_casilla: int = 2
) -> list[list[tuple[str, str | None]]]:
    """Cada casilla que dibuja `widget`: su texto y su color (`#rrggbb`, en minúsculas).

    Las dos columnas de una casilla tienen que llevar el mismo color; una sin color
    explícito da `None`.
    """
    ancho, alto = widget.outer_size
    filas: list[list[tuple[str, str | None]]] = []
    for tira in widget.render_lines(Region(0, 0, ancho, alto)):
        caracteres: list[tuple[str, str | None]] = []
        for segmento in tira:
            color = segmento.style.color if segmento.style else None
            hex_ = color.get_truecolor().hex.lower() if color is not None else None
            caracteres.extend((c, hex_) for c in segmento.text)
        fila: list[tuple[str, str | None]] = []
        for desde in range(0, len(caracteres) - ancho_casilla + 1, ancho_casilla):
            trozo = caracteres[desde : desde + ancho_casilla]
            colores = {color for _, color in trozo}
            assert len(colores) == 1, f"casilla con dos colores: {trozo}"
            fila.append(("".join(c for c, _ in trozo), colores.pop()))
        filas.append(fila)
    return filas


def texto_de_la_captura(app: App[None]) -> str:
    """El texto de lo que se ve en la terminal (`export_screenshot()`), también lo que
    deja ver una superpuesta (hito-1.md, «Lo que se ve, en un test»)."""
    svg = app.export_screenshot()
    trozos = re.findall(r"<text[^>]*>(.*?)</text>", svg, flags=re.DOTALL)
    return "\n".join(
        html.unescape(re.sub(r"<[^>]+>", "", t)).replace("\xa0", " ") for t in trozos
    )
