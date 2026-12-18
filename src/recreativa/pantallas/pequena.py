"""El aviso «Agranda la terminal», por encima de todo (V2 R-33)."""

from textual.app import ComposeResult
from textual.screen import Screen
from textual.widgets import Static

TEXTO = "Agranda la terminal"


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

    def compose(self) -> ComposeResult:
        yield Static(TEXTO, id="pequena", markup=False)
