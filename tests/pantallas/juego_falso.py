"""Un juego de mentira para probar la pantalla de juego (hito-1.md#pantalla-de-juego).

Cumple `Juego`, registra en orden lo que recibe (`avanzar` y acciones) y termina con
`SOLTAR` o, si el test lo pide con `terminar_en_el_siguiente_avanzar()` con la partida
ya abierta, con el siguiente `avanzar`. Se configura si termina ganando, con qué marca
y, si hace falta, con una vista previa fija (por defecto no tiene, como Víbora).
"""

from recreativa.catalogo import EntradaJuego, TeclaPropia
from recreativa.reglas.juego import Accion, Celda

FILAS = 6
COLUMNAS = 10

PUNTOS_POR_MARCAR = 5
"""Lo que suma `MARCAR` a la marca."""

type Registro = list[tuple[str, float] | tuple[str, Accion]]

TECLAS_FALSAS = (
    TeclaPropia("space", Accion.SOLTAR, "Terminar la partida"),
    TeclaPropia("m", Accion.MARCAR, "Sumar 5 puntos"),
)
"""Las teclas propias del juego falso: `space` lo termina y `m` suma 5 puntos."""


def tablero_de(celda: Celda) -> tuple[tuple[Celda, ...], ...]:
    """Un tablero de `FILAS`×`COLUMNAS` con la misma celda en todas las casillas."""
    return tuple(tuple(celda for _ in range(COLUMNAS)) for _ in range(FILAS))


def formato_tiempo(segundos: float) -> str:
    """Con una cifra decimal y coma: 0,5."""
    return f"{segundos:.1f}".replace(".", ",")


class JuegoFalso:
    """Juego que cumple `Juego` y apunta todo lo que recibe en `registro`."""

    def __init__(
        self,
        semilla: int,
        *,
        ganada: bool = False,
        marca: int | None = 0,
        tablero: tuple[tuple[Celda, ...], ...] | None = None,
        cursor: tuple[int, int] | None = None,
        vista_previa: tuple[tuple[Celda, ...], ...] | None = None,
    ) -> None:
        self.semilla = semilla
        self.registro: Registro = []
        """Lo que ha recibido, en orden: `("avanzar", segundos)` y `("accion", a)`."""
        self.tiempo = 0.0
        self._ganada = ganada
        self._marca = marca
        self._tablero = tablero if tablero is not None else tablero_de(Celda.VACIA)
        self._cursor = cursor
        self._vista_previa = vista_previa
        self._terminada = False
        self._terminar_al_avanzar = False

    def terminar_en_el_siguiente_avanzar(self) -> None:
        """El siguiente `avanzar` termina la partida (no se activa al crearlo)."""
        self._terminar_al_avanzar = True

    @property
    def avances(self) -> list[float]:
        """Los segundos de cada `avanzar` recibido, en orden."""
        return [
            v for (q, v) in self.registro if q == "avanzar" and isinstance(v, float)
        ]

    @property
    def acciones(self) -> list[Accion]:
        return [
            v for (q, v) in self.registro if q == "accion" and isinstance(v, Accion)
        ]

    def accion(self, a: Accion) -> None:
        self.registro.append(("accion", a))
        if a is Accion.SOLTAR:
            self._terminada = True
        elif a is Accion.MARCAR:
            self._marca = (self._marca or 0) + PUNTOS_POR_MARCAR

    def avanzar(self, segundos: float) -> None:
        self.registro.append(("avanzar", float(segundos)))
        self.tiempo += segundos
        if self._terminar_al_avanzar:
            self._terminada = True

    def tablero(self) -> tuple[tuple[Celda, ...], ...]:
        return self._tablero

    def cursor(self) -> tuple[int, int] | None:
        return self._cursor

    def marcador(self) -> tuple[tuple[str, str], ...]:
        puntos = "-" if self._marca is None else str(self._marca)
        return (("Puntos", puntos), ("Tiempo", formato_tiempo(self.tiempo)))

    def vista_previa(self) -> tuple[tuple[Celda, ...], ...] | None:
        return self._vista_previa

    @property
    def terminada(self) -> bool:
        return self._terminada

    @property
    def ganada(self) -> bool:
        return self._terminada and self._ganada

    @property
    def marca(self) -> int | None:
        return self._marca


def entrada_falsa(
    id: str = "falso",
    nombre: str = "Juego falso",
    *,
    teclas: tuple[TeclaPropia, ...] = TECLAS_FALSAS,
    creados: list[JuegoFalso] | None = None,
    ganada: bool = False,
    marca: int | None = 0,
    tablero: tuple[tuple[Celda, ...], ...] | None = None,
    cursor: tuple[int, int] | None = None,
    vista_previa: tuple[tuple[Celda, ...], ...] | None = None,
) -> EntradaJuego:
    """Una entrada de catálogo del juego falso; cada juego creado va a `creados`."""

    def crear(semilla: int) -> JuegoFalso:
        juego = JuegoFalso(
            semilla,
            ganada=ganada,
            marca=marca,
            tablero=tablero,
            cursor=cursor,
            vista_previa=vista_previa,
        )
        if creados is not None:
            creados.append(juego)
        return juego

    return EntradaJuego(
        id=id,
        nombre=nombre,
        crear=crear,
        menor_es_mejor=False,
        teclas=teclas,
        formato_marca=str,
    )
