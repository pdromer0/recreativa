"""El widget `Tablero`: la cuadrícula neutra de un juego (hito-1.md#pantalla-de-juego).

Cada `Celda` ocupa dos columnas con su propio dibujo; la casilla del `cursor()` va en
vídeo inverso. Tapado (partida detenida), no dibuja ninguna casilla.
"""

from rich.text import Text
from textual.reactive import reactive
from textual.widget import Widget

from recreativa.reglas.juego import Celda, Juego

ANCHO_CASILLA = 2
"""Columnas que ocupa cada casilla."""

DIBUJO: dict[Celda, str] = {
    Celda.VACIA: "  ",
    Celda.CABEZA: "@@",
    Celda.CUERPO: "oo",
    Celda.COMIDA: "()",
    Celda.OCULTA: "░░",
    Celda.BANDERA: "!!",
    Celda.MINA: "**",
    Celda.LIBRE: " ·",
    Celda.NUMERO_1: " 1",
    Celda.NUMERO_2: " 2",
    Celda.NUMERO_3: " 3",
    Celda.NUMERO_4: " 4",
    Celda.NUMERO_5: " 5",
    Celda.NUMERO_6: " 6",
    Celda.NUMERO_7: " 7",
    Celda.NUMERO_8: " 8",
    # Las formas de Derrumbe se distinguen por su color, que pone T-07 (V3 R-19).
    Celda.FORMA_I: "██",
    Celda.FORMA_O: "██",
    Celda.FORMA_T: "██",
    Celda.FORMA_S: "██",
    Celda.FORMA_Z: "██",
    Celda.FORMA_J: "██",
    Celda.FORMA_L: "██",
}
"""Los dos caracteres de cada `Celda`."""

TAPADA = " " * ANCHO_CASILLA
"""Lo que se dibuja en cada casilla con el tablero tapado."""

ESTILO_CURSOR = "reverse"
"""Cómo se marca la casilla del cursor."""


def dibujar(
    filas: tuple[tuple[Celda, ...], ...],
    cursor: tuple[int, int] | None,
    tapado: bool = False,
) -> Text:
    """El texto del tablero: una línea por fila y dos caracteres por casilla."""
    texto = Text(no_wrap=True, overflow="crop")
    for f, fila in enumerate(filas):
        if f:
            texto.append("\n")
        for c, celda in enumerate(fila):
            if tapado:
                texto.append(TAPADA)
            elif cursor == (f, c):
                texto.append(DIBUJO[celda], style=ESTILO_CURSOR)
            else:
                texto.append(DIBUJO[celda])
    return texto


class Tablero(Widget):
    """La cuadrícula de un juego, de 2 columnas por casilla y una fila por fila."""

    tapado: reactive[bool] = reactive(False)
    """Con la partida detenida, el tablero no dibuja sus casillas."""

    def __init__(self, juego: Juego, *, id: str | None = None) -> None:
        super().__init__(id=id)
        self._juego = juego
        filas = juego.tablero()
        self.styles.width = ANCHO_CASILLA * max(
            (len(fila) for fila in filas), default=0
        )
        self.styles.height = len(filas)

    def render(self) -> Text:
        return dibujar(self._juego.tablero(), self._juego.cursor(), self.tapado)
