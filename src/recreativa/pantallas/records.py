"""La pantalla de récords: un juego por página (hito-1.md#fin-de-partida-y-récords).

Enseña las tablas que le da la App (`Almacen.tablas`, la memoria de la sesión), sin
volver a leer el fichero. Las páginas van en el orden del catálogo, empezando por el
primero; `←` y `→` se paran en los extremos y `Esc` vuelve al menú.
"""

from collections.abc import Mapping

from textual.app import ComposeResult
from textual.binding import Binding
from textual.containers import Vertical
from textual.screen import Screen
from textual.widgets import Static

from recreativa.catalogo import EntradaJuego
from recreativa.reglas.records import MAXIMO, Entrada, Tabla
from recreativa.teclas import RECORDS

TITULO = "Récords"
SIN_MARCAS = "Sin marcas"
TECLAS = "← →: otro juego · Esc: menú"


def lineas_de(entrada: EntradaJuego, tabla: Tabla) -> list[str]:
    """Una línea por marca: puesto, marca con su formato y fecha DD/MM/AAAA."""
    marcas = [entrada.formato_marca(e.marca) for e in tabla]
    ancho = max((len(m) for m in marcas), default=0)
    return [
        f"{puesto:>2}. {marca.ljust(ancho)}   {_fecha(e)}"
        for puesto, (marca, e) in enumerate(zip(marcas, tabla, strict=True), start=1)
    ]


def _fecha(entrada: Entrada) -> str:
    """DD/MM/AAAA, también con años de menos de cuatro cifras (`%Y` no los rellena)."""
    fecha = entrada.fecha
    return f"{fecha.day:02}/{fecha.month:02}/{fecha.year:04}"


class PantallaRecords(Screen[None], inherit_bindings=False):
    """Las marcas de un juego por página; `pagina` es el índice en el catálogo."""

    BINDINGS = [
        Binding(t.tecla, t.accion.value, t.descripcion, show=False) for t in RECORDS
    ]

    DEFAULT_CSS = """
    PantallaRecords {
        align: center middle;
    }
    PantallaRecords #records {
        width: 46;
        height: auto;
        padding: 0 2;
        border: round $secondary;
    }
    PantallaRecords #titulo, PantallaRecords #nombre, PantallaRecords #teclas {
        width: 100%;
        text-align: center;
    }
    PantallaRecords #nombre {
        text-style: bold;
        margin: 1 0;
    }
    PantallaRecords #teclas {
        margin-top: 1;
    }
    """

    def __init__(
        self, catalogo: tuple[EntradaJuego, ...], tablas: Mapping[str, Tabla]
    ) -> None:
        super().__init__()
        self._catalogo = catalogo
        self._tablas = tablas
        self.pagina = 0
        """El juego que se enseña: su índice en el catálogo."""

    def compose(self) -> ComposeResult:
        with Vertical(id="records"):
            yield Static(TITULO, id="titulo", markup=False)
            yield Static("", id="nombre", markup=False)
            for i in range(MAXIMO):
                yield Static("", id=f"linea-{i}", classes="linea", markup=False)
            yield Static(SIN_MARCAS, id="sin-marcas", markup=False)
            yield Static(TECLAS, id="teclas", markup=False)

    def on_mount(self) -> None:
        self._pintar()

    def _pintar(self) -> None:
        if self._catalogo:
            entrada = self._catalogo[self.pagina]
            nombre = f"{entrada.nombre}  ({self.pagina + 1}/{len(self._catalogo)})"
            lineas = lineas_de(entrada, self._tablas.get(entrada.id, ()))
        else:
            nombre, lineas = "", []
        self.query_one("#nombre", Static).update(nombre)
        for i in range(MAXIMO):
            linea = self.query_one(f"#linea-{i}", Static)
            linea.update(lineas[i] if i < len(lineas) else "")
            linea.display = i < len(lineas)
        self.query_one("#sin-marcas", Static).display = not lineas

    def action_anterior(self) -> None:
        self.pagina = max(self.pagina - 1, 0)
        self._pintar()

    def action_siguiente(self) -> None:
        self.pagina = min(self.pagina + 1, max(len(self._catalogo) - 1, 0))
        self._pintar()

    def action_volver(self) -> None:
        self.app.pop_screen()
