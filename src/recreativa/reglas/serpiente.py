"""Reglas de Víbora (serpiente): una serpiente que come y crece en un tablero cerrado.

Python puro, sin Textual. Con la misma semilla y las mismas llamadas, el resultado es
idéntico: la comida sale de `random.Random(semilla)`.
"""

import random
from collections import deque

from recreativa.reglas.juego import Accion, Celda

PERIODO = 0.125
"""Segundos entre dos pasos de la serpiente."""

TOLERANCIA = 1e-9
"""Margen para que varios avances pequeños sumen un periodo exacto (5 × 0,025 s)."""

LARGO_INICIAL = 3
"""Casillas de la serpiente al empezar."""

type Casilla = tuple[int, int]
"""Una casilla: (fila, columna)."""

_MOVIMIENTOS: dict[Accion, Casilla] = {
    Accion.ARRIBA: (-1, 0),
    Accion.ABAJO: (1, 0),
    Accion.IZQUIERDA: (0, -1),
    Accion.DERECHA: (0, 1),
}
"""Lo que cambia (fila, columna) con cada flecha."""

_OPUESTAS: dict[Accion, Accion] = {
    Accion.ARRIBA: Accion.ABAJO,
    Accion.ABAJO: Accion.ARRIBA,
    Accion.IZQUIERDA: Accion.DERECHA,
    Accion.DERECHA: Accion.IZQUIERDA,
}


class Serpiente:
    """Víbora: cumple `Juego`. Marca: los puntos (comidas), más es mejor."""

    def __init__(self, semilla: int, columnas: int = 30, filas: int = 18) -> None:
        if columnas < LARGO_INICIAL + 1 or filas < 1:
            raise ValueError(f"el tablero de {columnas}×{filas} es demasiado pequeño")
        self._columnas = columnas
        self._filas = filas
        self._azar = random.Random(semilla)
        cabeza = (filas // 2, columnas // 2)
        self._cuerpo: deque[Casilla] = deque(
            (cabeza[0], cabeza[1] - i) for i in range(LARGO_INICIAL)
        )
        """La serpiente, con la cabeza delante y la cola detrás."""
        self._direccion = Accion.DERECHA
        self._pendiente: Accion | None = None
        """El giro que se aplicará en el próximo paso: solo la primera flecha válida."""
        self._acumulado = 0.0
        self._puntos = 0
        self._terminada = False
        self._ganada = False
        self._comida: Casilla | None = self._nueva_comida()

    def _nueva_comida(self) -> Casilla | None:
        """Una casilla libre al azar, o `None` si no queda ninguna."""
        ocupadas = set(self._cuerpo)
        libres = [
            (f, c)
            for f in range(self._filas)
            for c in range(self._columnas)
            if (f, c) not in ocupadas
        ]
        return self._azar.choice(libres) if libres else None

    def accion(self, a: Accion) -> None:
        """Una flecha válida queda pendiente para el paso siguiente; lo demás, no."""
        if self._terminada or a not in _MOVIMIENTOS or self._pendiente is not None:
            return
        if a is self._direccion or a is _OPUESTAS[self._direccion]:
            return
        self._pendiente = a

    def avanzar(self, segundos: float) -> None:
        """Acumula el tiempo y da un paso por cada periodo completo."""
        if self._terminada:
            return
        self._acumulado += segundos
        while self._acumulado + TOLERANCIA >= PERIODO and not self._terminada:
            self._acumulado = max(self._acumulado - PERIODO, 0.0)
            self._paso()

    def _paso(self) -> None:
        if self._pendiente is not None:
            self._direccion = self._pendiente
            self._pendiente = None
        df, dc = _MOVIMIENTOS[self._direccion]
        fila, columna = self._cuerpo[0][0] + df, self._cuerpo[0][1] + dc
        nueva = (fila, columna)
        come = nueva == self._comida
        # La cola deja su casilla en este paso si no come, y cuenta como libre. Si come,
        # la nueva casilla es la comida, que nunca está bajo la serpiente: da igual.
        ocupadas = list(self._cuerpo)[:-1]
        if not (0 <= fila < self._filas and 0 <= columna < self._columnas) or (
            nueva in ocupadas
        ):
            self._terminada = True
            return
        self._cuerpo.appendleft(nueva)
        if not come:
            self._cuerpo.pop()
            return
        self._puntos += 1
        self._comida = self._nueva_comida()
        if self._comida is None:
            self._terminada = True
            self._ganada = True

    def tablero(self) -> tuple[tuple[Celda, ...], ...]:
        celdas = [[Celda.VACIA] * self._columnas for _ in range(self._filas)]
        if self._comida is not None:
            celdas[self._comida[0]][self._comida[1]] = Celda.COMIDA
        for i, (f, c) in enumerate(self._cuerpo):
            celdas[f][c] = Celda.CABEZA if i == 0 else Celda.CUERPO
        return tuple(tuple(fila) for fila in celdas)

    def cursor(self) -> tuple[int, int] | None:
        return None

    def marcador(self) -> tuple[tuple[str, str], ...]:
        return (("Puntos", str(self._puntos)),)

    def vista_previa(self) -> tuple[tuple[Celda, ...], ...] | None:
        return None

    @property
    def terminada(self) -> bool:
        return self._terminada

    @property
    def ganada(self) -> bool:
        return self._ganada

    @property
    def marca(self) -> int | None:
        """Los puntos al terminar la partida (también 0); `None` mientras se juega."""
        return self._puntos if self._terminada else None
