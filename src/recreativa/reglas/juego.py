"""Tipos comunes de las reglas: acciones, celdas y la interfaz `Juego`.

No importa Textual ni nada de `recreativa` fuera de `recreativa.reglas`. Cada juego se
crea con una semilla entera (`Clase(semilla)`) y usa `random.Random(semilla)`: con la
misma semilla y las mismas llamadas, el resultado es idéntico.
"""

from enum import Enum, auto
from typing import Protocol, runtime_checkable


class Accion(Enum):
    """Acción lógica que la pantalla pasa a un juego (no una tecla)."""

    ARRIBA = auto()
    ABAJO = auto()
    IZQUIERDA = auto()
    DERECHA = auto()
    DESCUBRIR = auto()
    MARCAR = auto()
    GIRAR = auto()
    SOLTAR = auto()


class Celda(Enum):
    """Lo que hay en una casilla, sin decir cómo se dibuja."""

    VACIA = auto()
    CABEZA = auto()
    CUERPO = auto()
    COMIDA = auto()
    OCULTA = auto()
    BANDERA = auto()
    MINA = auto()
    LIBRE = auto()
    NUMERO_1 = auto()
    NUMERO_2 = auto()
    NUMERO_3 = auto()
    NUMERO_4 = auto()
    NUMERO_5 = auto()
    NUMERO_6 = auto()
    NUMERO_7 = auto()
    NUMERO_8 = auto()
    # Una por forma de Derrumbe: bloques fijados, pieza que cae y vista previa.
    FORMA_I = auto()
    FORMA_O = auto()
    FORMA_T = auto()
    FORMA_S = auto()
    FORMA_Z = auto()
    FORMA_J = auto()
    FORMA_L = auto()


@runtime_checkable
class Juego(Protocol):
    """Interfaz común de las reglas de cada juego."""

    def accion(self, a: Accion) -> None:
        """Aplica una acción lógica."""
        ...

    def avanzar(self, segundos: float) -> None:
        """Hace pasar el tiempo."""
        ...

    def tablero(self) -> tuple[tuple[Celda, ...], ...]:
        """La cuadrícula de celdas, filas de arriba abajo."""
        ...

    def cursor(self) -> tuple[int, int] | None:
        """La casilla señalada (fila, columna), o `None` si el juego no tiene cursor."""
        ...

    def marcador(self) -> tuple[tuple[str, str], ...]:
        """Pares de etiqueta y valor, ya formateados, para la línea de marca."""
        ...

    def vista_previa(self) -> tuple[tuple[Celda, ...], ...] | None:
        """La pieza siguiente, o `None` si el juego no tiene vista previa."""
        ...

    @property
    def terminada(self) -> bool:
        """Si la partida ha terminado."""
        ...

    @property
    def ganada(self) -> bool:
        """Si la partida ha terminado ganando."""
        ...

    @property
    def marca(self) -> int | None:
        """La marca de la partida, o `None` si no la hay."""
        ...
