"""La confirmación de reiniciar o de salir al menú: superpuesta, con `S` o `N`."""

from collections.abc import Callable

from textual import events
from textual.app import ComposeResult
from textual.screen import ModalScreen
from textual.widgets import Static

from recreativa.teclas import CONFIRMACION, Orden, Respuesta, mapa

PREGUNTAS = {
    Orden.REINICIAR: "¿Reiniciar la partida?",
    Orden.SALIR: "¿Salir al menú?",
}
"""La pregunta de cada orden que se confirma."""

RESPUESTAS = "S: sí · N o Esc: no"


class PantallaConfirmar(ModalScreen[None], inherit_bindings=False):
    """Pregunta si reiniciar (`R`) o salir al menú (`Esc`); las demás teclas, nada.

    No toca la pila: pasa la respuesta a la pantalla de juego (`al_responder`).
    """

    DEFAULT_CSS = """
    PantallaConfirmar {
        align: center middle;
    }
    PantallaConfirmar #confirmar {
        width: auto;
        height: auto;
        padding: 1 2;
        border: round $warning;
        background: $surface;
        text-align: center;
    }
    """

    def __init__(
        self, orden: Orden, al_responder: Callable[[Orden, Respuesta], None]
    ) -> None:
        super().__init__()
        self.orden = orden
        """`Orden.REINICIAR` u `Orden.SALIR`: lo que se confirma."""
        self._respuestas = mapa(CONFIRMACION)
        self._al_responder = al_responder

    def compose(self) -> ComposeResult:
        yield Static(
            f"{PREGUNTAS[self.orden]}\n\n{RESPUESTAS}", id="confirmar", markup=False
        )

    def on_key(self, evento: events.Key) -> None:
        respuesta = self._respuestas.get(evento.key)
        if respuesta is not None:
            evento.stop()
            self._al_responder(self.orden, respuesta)
