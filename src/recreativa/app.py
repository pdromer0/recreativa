"""La aplicación: el menú y el aviso de terminal pequeña (hito-1.md)."""

import time
from collections.abc import Callable

from textual import events
from textual.app import App
from textual.geometry import Size

from recreativa.catalogo import CATALOGO, EntradaJuego
from recreativa.pantallas.menu import Menu
from recreativa.pantallas.pequena import PantallaPequena

ANCHO_MINIMO = 80
ALTO_MINIMO = 24


class Recreativa(App[None], inherit_bindings=False):
    """Sin teclas de Textual: solo las de `teclas.py` y las propias de cada juego."""

    ENABLE_COMMAND_PALETTE = False

    def __init__(
        self,
        catalogo: tuple[EntradaJuego, ...] = CATALOGO,
        semilla: int | None = None,
        reloj: Callable[[], float] = time.monotonic,
    ) -> None:
        super().__init__()
        self.catalogo = catalogo
        self.semilla = semilla
        self.reloj = reloj
        self.ultimo_juego: EntradaJuego | None = None
        self._menu_abierto = False
        self._aviso: PantallaPequena | None = None

    def on_mount(self) -> None:
        self.push_screen(Menu(self.catalogo, self.abrir_juego))
        self._menu_abierto = True
        self._ajustar_aviso(self.size)

    def on_resize(self, evento: events.Resize) -> None:
        # `self.size` aún no tiene el tamaño nuevo: la App lo actualiza después.
        self._ajustar_aviso(evento.size)

    def abrir_juego(self, entrada: EntradaJuego) -> None:
        """Elegir un juego en el menú. En T-03 solo guarda la entrada elegida."""
        self.ultimo_juego = entrada

    def _ajustar_aviso(self, tamano: Size) -> None:
        """Pone «Agranda la terminal» encima de todo si no cabe, y lo quita si cabe."""
        if not self._menu_abierto:
            return
        if tamano.width < ANCHO_MINIMO or tamano.height < ALTO_MINIMO:
            if self._aviso is None:
                self._aviso = PantallaPequena()
                self.push_screen(self._aviso)
        elif self._aviso is not None:
            aviso, self._aviso = self._aviso, None
            if self.screen is aviso:
                self.pop_screen()


def main() -> None:
    """Arranca la App (`uv run recreativa`)."""
    Recreativa().run()
