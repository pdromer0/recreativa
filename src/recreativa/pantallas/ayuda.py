"""La ayuda de un juego: pantalla superpuesta con el texto de `teclas.texto_ayuda`."""

from textual.app import ComposeResult
from textual.binding import Binding
from textual.screen import ModalScreen
from textual.widgets import Static

from recreativa.catalogo import EntradaJuego
from recreativa.teclas import texto_ayuda


class PantallaAyuda(ModalScreen[None], inherit_bindings=False):
    """Muestra las teclas de un juego; `escape` o `?` la cierran."""

    BINDINGS = [
        Binding("escape", "cerrar", "Cerrar", show=False),
        Binding("question_mark", "cerrar", "Cerrar", show=False),
    ]

    DEFAULT_CSS = """
    PantallaAyuda {
        align: center middle;
    }
    PantallaAyuda #ayuda {
        width: auto;
        height: auto;
        padding: 1 2;
        border: round $primary;
        background: $surface;
    }
    """

    def __init__(self, entrada: EntradaJuego) -> None:
        super().__init__()
        self._entrada = entrada

    def compose(self) -> ComposeResult:
        yield Static(texto_ayuda(self._entrada), id="ayuda", markup=False)

    def action_cerrar(self) -> None:
        self.dismiss()
