"""La aplicación: el menú, las partidas, los récords y el aviso de terminal pequeña
(hito-1.md)."""

import time
from collections.abc import Callable
from datetime import date

from textual import events
from textual.app import App
from textual.geometry import Size

from recreativa.almacen import Almacen
from recreativa.catalogo import CATALOGO, EntradaJuego
from recreativa.pantallas.juego import (
    AlmacenDeRecords,
    PantallaJuego,
    semilla_al_azar,
)
from recreativa.pantallas.menu import Menu
from recreativa.pantallas.pequena import PantallaPequena
from recreativa.pantallas.records import PantallaRecords

__all__ = ["ALTO_MINIMO", "ANCHO_MINIMO", "AlmacenDeRecords", "Recreativa", "main"]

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
        almacen: AlmacenDeRecords | None = None,
        hoy: Callable[[], date] = date.today,
    ) -> None:
        """`almacen`, por defecto un `Almacen` real con el catálogo de la App; `hoy`, la
        fecha con la que se guarda cada marca."""
        super().__init__()
        self.catalogo = catalogo
        self.semilla = semilla
        self.reloj = reloj
        self.almacen: AlmacenDeRecords = (
            almacen if almacen is not None else Almacen(catalogo=catalogo)
        )
        self.hoy = hoy
        self._partidas = 0
        """Partidas empezadas en la sesión: la k-ésima (desde 0) usa `semilla + k`."""
        self._menu_abierto = False
        self._aviso: PantallaPequena | None = None
        self._tamano = Size(ANCHO_MINIMO, ALTO_MINIMO)
        """El último tamaño de terminal que se ha visto."""

    def on_mount(self) -> None:
        aviso = self.almacen.cargar()  # el fichero se lee una vez, al arrancar
        self.push_screen(
            Menu(self.catalogo, self.abrir_juego, self.abrir_records, aviso=aviso)
        )
        self._menu_abierto = True
        self._ajustar_aviso(self.size)

    def on_resize(self, evento: events.Resize) -> None:
        # `self.size` aún no tiene el tamaño nuevo: la App lo actualiza después.
        self._ajustar_aviso(evento.size)

    def _aviso_visible_otra_vez(self) -> None:
        """El aviso vuelve a estar arriba (se cerró lo que había encima): ¿ya cabe?"""
        self._ajustar_aviso(self._tamano)

    def siguiente_semilla(self) -> int:
        """La semilla de la partida siguiente (al azar si no hay `semilla`)."""
        if self.semilla is None:
            return semilla_al_azar()
        semilla = self.semilla + self._partidas
        self._partidas += 1
        return semilla

    def abrir_juego(self, entrada: EntradaJuego) -> None:
        """Elegir un juego en el menú: abre su partida encima del menú."""
        self.push_screen(
            PantallaJuego(
                entrada,
                self.siguiente_semilla(),
                self.reloj,
                semillas=self.siguiente_semilla,
                almacen=self.almacen,
                hoy=self.hoy,
            )
        )

    def abrir_records(self) -> None:
        """Elegir «Récords» en el menú: las tablas de la sesión, encima del menú."""
        self.push_screen(PantallaRecords(self.catalogo, self.almacen.tablas))

    def _ajustar_aviso(self, tamano: Size) -> None:
        """Pone «Agranda la terminal» encima de todo si no cabe, y lo quita si cabe."""
        self._tamano = tamano
        if not self._menu_abierto:
            return
        if tamano.width < ANCHO_MINIMO or tamano.height < ALTO_MINIMO:
            if self._aviso is None:
                if isinstance(self.screen, PantallaJuego):
                    self.screen.al_encoger()  # en marcha: pone al día y abre la pausa
                self._aviso = PantallaPequena(self._aviso_visible_otra_vez)
                self.push_screen(self._aviso)
        elif self._aviso is not None and self.screen is self._aviso:
            self._aviso = None
            self.pop_screen()


def main() -> None:
    """Arranca la App (`uv run recreativa`)."""
    Recreativa().run()
