"""El aviso «Agranda la terminal», por encima de todo (V2 R-33)."""

from collections.abc import Callable

from textual.app import ComposeResult
from textual.screen import Screen
from textual.widgets import Static

TEXTO = "Agranda la terminal"

ANCHO_MINIMO = 80
ALTO_MINIMO = 24
"""Por debajo de `ANCHO_MINIMO`×`ALTO_MINIMO` se ve «Agranda la terminal»."""


class PantallaPequena(Screen[None], inherit_bindings=False):
    """Sin teclas ni widgets con foco: mientras está arriba, ninguna tecla hace nada."""

    DEFAULT_CSS = """
    PantallaPequena {
        align: center middle;
    }
    PantallaPequena #pequena {
        width: auto;
        height: auto;
    }
    """

    def __init__(self, al_reanudar: Callable[[], None]) -> None:
        super().__init__()
        self._al_reanudar = al_reanudar

    def on_screen_resume(self) -> None:
        """Vuelve a estar arriba, porque se cerró lo que se abrió encima."""
        self._al_reanudar()

    def compose(self) -> ComposeResult:
        yield Static(TEXTO, id="pequena", markup=False)
