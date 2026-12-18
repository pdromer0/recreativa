"""La ventana de fin, superpuesta al terminar (hito-1.md#fin-de-partida-y-récords).

Dice si la partida se ha ganado o ha terminado, la marca con el formato del juego (o
«Sin marca»), el puesto si ha entrado en la tabla y el aviso del almacén, si lo hay. `R`
empieza otra partida y `Esc` vuelve al menú, sin confirmación. Usa el fondo por defecto
de `ModalScreen`, que deja ver la partida debajo.

Va al lado de lo que ocupa la partida si a su derecha, en 80 columnas, queda sitio para
ella (`ANCHO_MINIMO_AL_LADO`); si no, encima, centrada. Con la partida centrada, al lado
no se solapa con ella en ninguna terminal de 80 columnas o más (así se ven las minas de
Desminado, V2 R-23); y el aviso se ajusta en varias líneas dentro de la ventana.
"""

from collections.abc import Callable

from textual import events
from textual.app import ComposeResult
from textual.containers import Vertical
from textual.screen import ModalScreen
from textual.widgets import Static

from recreativa.pantallas.pequena import ANCHO_MINIMO
from recreativa.teclas import Orden

GANADA = "Partida ganada"
TERMINADA = "Fin de la partida"
SIN_MARCA = "Sin marca"
TECLAS = "R: otra partida · Esc: menú"

ANCHO_MINIMO_AL_LADO = len("Nuevo récord: puesto 10")
"""Columnas que necesita la ventana para ir al lado: la línea de puesto más larga."""


def texto_puesto(puesto: int) -> str:
    """«Nuevo récord: puesto N»."""
    return f"Nuevo récord: puesto {puesto}"


def ancho_al_lado(ancho_partida: int) -> int | None:
    """El ancho de la ventana al lado de una partida centrada, o `None` si no cabe.

    Es lo que queda a la derecha de la partida en una terminal de 80 columnas.
    """
    libre = (ANCHO_MINIMO - ancho_partida) // 2
    return libre if libre >= ANCHO_MINIMO_AL_LADO else None


class PantallaFin(ModalScreen[None], inherit_bindings=False):
    """Sus teclas son `R` y `Esc` de la partida; las demás, nada.

    No toca la pila: pasa la orden a la pantalla de juego (`al_orden`).
    """

    DEFAULT_CSS = """
    PantallaFin {
        align: center middle;
    }
    PantallaFin.al-lado {
        align: right middle;
    }
    PantallaFin #fin {
        width: 44;
        height: auto;
        padding: 1 2;
        border: round $primary;
        background: $surface;
    }
    PantallaFin.al-lado #fin {
        border: none;
        padding: 1 0;
    }
    PantallaFin #fin Static {
        width: 100%;
        height: auto;
    }
    PantallaFin #titulo {
        text-style: bold;
    }
    PantallaFin #marca, PantallaFin #aviso, PantallaFin #teclas {
        margin-top: 1;
    }
    """

    def __init__(
        self,
        *,
        ganada: bool,
        marca: str | None,
        puesto: int | None,
        aviso: str | None,
        ordenes: dict[str, Orden],
        al_orden: Callable[[Orden], None],
        ancho_partida: int,
    ) -> None:
        """`marca`, ya con el formato del juego; `ordenes`, de tecla a orden de la
        partida (solo cuentan `Orden.REINICIAR` y `Orden.SALIR`); `ancho_partida`, las
        columnas que ocupa la partida centrada."""
        super().__init__()
        self.ganada = ganada
        self.marca = marca
        self.puesto = puesto
        self.aviso = aviso
        self._ordenes = {
            tecla: orden
            for tecla, orden in ordenes.items()
            if orden in (Orden.REINICIAR, Orden.SALIR)
        }
        self._al_orden = al_orden
        self.ancho = ancho_al_lado(ancho_partida)
        """Ancho de la ventana al lado de la partida, o `None` si va centrada."""

    def compose(self) -> ComposeResult:
        with Vertical(id="fin"):
            yield Static(
                GANADA if self.ganada else TERMINADA, id="titulo", markup=False
            )
            yield Static(
                SIN_MARCA if self.marca is None else self.marca,
                id="marca",
                markup=False,
            )
            puesto = Static(
                "" if self.puesto is None else texto_puesto(self.puesto),
                id="puesto",
                markup=False,
            )
            puesto.display = self.puesto is not None
            yield puesto
            aviso = Static(self.aviso or "", id="aviso", markup=False)
            aviso.display = bool(self.aviso)
            yield aviso
            yield Static(TECLAS, id="teclas", markup=False)

    def on_mount(self) -> None:
        if self.ancho is not None:
            self.add_class("al-lado")
            self.query_one("#fin").styles.width = self.ancho

    def on_key(self, evento: events.Key) -> None:
        orden = self._ordenes.get(evento.key)
        if orden is not None:
            evento.stop()
            self._al_orden(orden)
