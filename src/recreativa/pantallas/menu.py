"""El menú: un juego por línea, «Récords» y «Salir» (hito-1.md#aplicación-y-menú)."""

from collections.abc import Callable

from textual.app import ComposeResult
from textual.binding import Binding
from textual.screen import Screen
from textual.widgets import Static

from recreativa.catalogo import EntradaJuego
from recreativa.pantallas.ayuda import PantallaAyuda
from recreativa.teclas import COMUNES, MENU, Orden

RECORDS = "Récords"
"""Texto de la opción de la pantalla de récords, entre los juegos y «Salir» (T-08)."""

SALIR = "Salir"
"""Texto de la última opción."""

MARCA = "▶ "
SIN_MARCA = "  "


class Menu(Screen[None], inherit_bindings=False):
    """Flechas arriba y abajo mueven la selección y se paran en los extremos."""

    BINDINGS = [
        *(Binding(t.tecla, t.accion.value, t.descripcion, show=False) for t in MENU),
        *(
            Binding(t.tecla, t.accion.value, t.descripcion, show=False)
            for t in COMUNES
            if t.accion is Orden.AYUDA
        ),
    ]

    DEFAULT_CSS = """
    Menu {
        align: center middle;
    }
    Menu .opcion {
        width: 30;
    }
    Menu .seleccionada {
        text-style: bold reverse;
    }
    Menu #titulo {
        width: 30;
        margin-bottom: 1;
    }
    Menu #aviso {
        width: 100%;
        height: auto;
        margin-top: 1;
        padding: 0 2;
        text-align: center;
    }
    """

    def __init__(
        self,
        catalogo: tuple[EntradaJuego, ...],
        abrir_juego: Callable[[EntradaJuego], None],
        abrir_records: Callable[[], None],
        aviso: str | None = None,
    ) -> None:
        """`aviso` es el que dio el almacén al arrancar: va en la línea `#aviso`."""
        super().__init__()
        self._catalogo = catalogo
        self._abrir_juego = abrir_juego
        self._abrir_records = abrir_records
        self._aviso = aviso or ""
        self.seleccion = 0
        """Índice de la opción señalada; las dos últimas son «Récords» y «Salir»."""

    @property
    def opciones(self) -> tuple[str, ...]:
        """Los textos de las opciones, en orden: los juegos, «Récords» y «Salir»."""
        return (*(e.nombre for e in self._catalogo), RECORDS, SALIR)

    def compose(self) -> ComposeResult:
        yield Static("Recreativa", id="titulo", markup=False)
        for i, nombre in enumerate(self.opciones):
            yield Static(nombre, id=f"opcion-{i}", classes="opcion", markup=False)
        yield Static(self._aviso, id="aviso", markup=False)

    def on_mount(self) -> None:
        self._pintar()

    def _pintar(self) -> None:
        for i, nombre in enumerate(self.opciones):
            opcion = self.query_one(f"#opcion-{i}", Static)
            opcion.update((MARCA if i == self.seleccion else SIN_MARCA) + nombre)
            opcion.set_class(i == self.seleccion, "seleccionada")

    def _entrada_seleccionada(self) -> EntradaJuego | None:
        """El juego señalado, o `None` si lo señalado es «Récords» o «Salir»."""
        if self.seleccion < len(self._catalogo):
            return self._catalogo[self.seleccion]
        return None

    def action_subir(self) -> None:
        self.seleccion = max(self.seleccion - 1, 0)
        self._pintar()

    def action_bajar(self) -> None:
        self.seleccion = min(self.seleccion + 1, len(self.opciones) - 1)
        self._pintar()

    def action_elegir(self) -> None:
        entrada = self._entrada_seleccionada()
        if entrada is not None:
            self._abrir_juego(entrada)
        elif self.seleccion == len(self._catalogo):  # «Récords»
            self._abrir_records()
        else:
            self.app.exit()

    def action_ayuda(self) -> None:
        entrada = self._entrada_seleccionada()
        if entrada is not None:
            self.app.push_screen(PantallaAyuda(entrada))
