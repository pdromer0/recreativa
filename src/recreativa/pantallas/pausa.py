"""La pausa de la partida: superpuesta, encima de la pantalla de juego."""

from collections.abc import Callable

from textual import events
from textual.app import ComposeResult
from textual.screen import ModalScreen
from textual.widgets import Static

from recreativa.catalogo import EntradaJuego
from recreativa.teclas import Orden, mapa_partida

TEXTO = "Pausa\n\nP: seguir · ?: ayuda · R: reiniciar · Esc: menú"


class PantallaPausa(ModalScreen[None], inherit_bindings=False):
    """Sus teclas son las órdenes de la partida (`P`, `?`, `R`, `Esc`); las demás, nada.

    No toca la pila: pasa cada orden a la pantalla de juego (`al_orden`).
    """

    DEFAULT_CSS = """
    PantallaPausa {
        align: center middle;
    }
    PantallaPausa #pausa {
        width: auto;
        height: auto;
        padding: 1 2;
        border: round $primary;
        background: $surface;
        text-align: center;
    }
    """

    def __init__(
        self, entrada: EntradaJuego, al_orden: Callable[[Orden], None]
    ) -> None:
        super().__init__()
        self._ordenes = {
            tecla: valor
            for tecla, valor in mapa_partida(entrada).items()
            if isinstance(valor, Orden)
        }
        self._al_orden = al_orden

    def compose(self) -> ComposeResult:
        yield Static(TEXTO, id="pausa", markup=False)

    def on_key(self, evento: events.Key) -> None:
        orden = self._ordenes.get(evento.key)
        if orden is not None:
            evento.stop()
            self._al_orden(orden)
