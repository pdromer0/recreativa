"""Lo que dibuja un widget en su región, aunque otra pantalla lo cubra.

Son las líneas que el compositor de Textual pinta en la región del widget
(`render_lines`), ya recortadas a su tamaño. A diferencia de la captura de la terminal
(`app.export_screenshot()`), no dependen de lo que haya encima: una superpuesta opaca
taparía el widget tanto si dibuja su contenido como si no.
"""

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
