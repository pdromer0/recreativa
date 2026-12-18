"""Reglas de Desminado (buscaminas): abrir las casillas sin mina de un tablero de 16×16.

Python puro, sin Textual. Con la misma semilla y las mismas llamadas, el resultado es
idéntico: las minas salen de `random.Random(semilla)` al primer `DESCUBRIR` efectivo.
"""

import math
import random
from collections import deque

from recreativa.reglas.juego import Accion, Celda

FILAS = 16
COLUMNAS = 16
MINAS = 40
CURSOR_INICIAL = (7, 7)
"""Casilla (fila, columna) en la que empieza el cursor."""

TOLERANCIA = 1e-9
"""Margen para que varios avances pequeños sumen una décima exacta (10 × 0,1 s)."""

type Casilla = tuple[int, int]
"""Una casilla: (fila, columna)."""

_MOVIMIENTOS: dict[Accion, Casilla] = {
    Accion.ARRIBA: (-1, 0),
    Accion.ABAJO: (1, 0),
    Accion.IZQUIERDA: (0, -1),
    Accion.DERECHA: (0, 1),
}
"""Lo que cambia (fila, columna) con cada flecha."""

_NUMEROS: tuple[Celda, ...] = (
    Celda.LIBRE,
    Celda.NUMERO_1,
    Celda.NUMERO_2,
    Celda.NUMERO_3,
    Celda.NUMERO_4,
    Celda.NUMERO_5,
    Celda.NUMERO_6,
    Celda.NUMERO_7,
    Celda.NUMERO_8,
)
"""La celda de una casilla abierta según sus minas alrededor (0 a 8)."""


def decimas(segundos: float) -> int:
    """Décimas enteras de un tiempo, redondeando hacia abajo: 73,45 s → 734."""
    return math.floor(segundos * 10 + TOLERANCIA)


def formato_decimas(marca: int) -> str:
    """Décimas con una cifra decimal y coma: 734 → «73,4 s», 0 → «0,0 s»."""
    return f"{marca // 10},{marca % 10} s"


def vecinas(casilla: Casilla) -> list[Casilla]:
    """Las casillas que rodean a `casilla` dentro del tablero (hasta 8)."""
    fila, columna = casilla
    return [
        (f, c)
        for f in range(max(0, fila - 1), min(FILAS, fila + 2))
        for c in range(max(0, columna - 1), min(COLUMNAS, columna + 2))
        if (f, c) != casilla
    ]


class Buscaminas:
    """Desminado: cumple `Juego`. Marca: décimas de segundo al ganar; menos es mejor."""

    def __init__(self, semilla: int) -> None:
        self._azar = random.Random(semilla)
        self._cursor: Casilla = CURSOR_INICIAL
        self._minas: frozenset[Casilla] = frozenset()
        self._iniciada = False
        """Si ya se han colocado las minas (primer `DESCUBRIR` efectivo)."""
        self._abiertas: set[Casilla] = set()
        self._banderas: set[Casilla] = set()
        self._tiempo = 0.0
        self._terminada = False
        self._ganada = False

    def minas(self) -> frozenset[Casilla]:
        """Las minas de la partida (ayuda de los tests); vacío antes de empezar."""
        return self._minas

    def _colocar_minas(self, abierta: Casilla) -> None:
        """40 minas al azar, fuera de `abierta` y sus vecinas, en orden de filas."""
        protegidas = {abierta, *vecinas(abierta)}
        candidatas = [
            (f, c)
            for f in range(FILAS)
            for c in range(COLUMNAS)
            if (f, c) not in protegidas
        ]
        self._minas = frozenset(self._azar.sample(candidatas, MINAS))
        self._iniciada = True

    def _alrededor(self, casilla: Casilla) -> int:
        """Cuántas minas hay en las casillas vecinas."""
        return sum(1 for v in vecinas(casilla) if v in self._minas)

    def accion(self, a: Accion) -> None:
        """Mueve el cursor, descubre o marca la casilla señalada; lo demás, nada."""
        if self._terminada:
            return
        if a in _MOVIMIENTOS:
            df, dc = _MOVIMIENTOS[a]
            fila = min(max(self._cursor[0] + df, 0), FILAS - 1)
            columna = min(max(self._cursor[1] + dc, 0), COLUMNAS - 1)
            self._cursor = (fila, columna)
        elif a is Accion.DESCUBRIR:
            self._descubrir(self._cursor)
        elif a is Accion.MARCAR:
            self._marcar(self._cursor)

    def _marcar(self, casilla: Casilla) -> None:
        if casilla in self._abiertas:
            return
        if casilla in self._banderas:
            self._banderas.remove(casilla)
        else:
            self._banderas.add(casilla)

    def _descubrir(self, casilla: Casilla) -> None:
        if casilla in self._banderas or casilla in self._abiertas:
            return
        if not self._iniciada:
            self._colocar_minas(casilla)
        if casilla in self._minas:
            self._terminada = True
            return
        self._abrir(casilla)
        if len(self._abiertas) == FILAS * COLUMNAS - MINAS:
            self._terminada = True
            self._ganada = True

    def _abrir(self, inicio: Casilla) -> None:
        """Abre `inicio` y, desde cada casilla sin minas alrededor, sus vecinas."""
        pendientes = deque([inicio])
        while pendientes:
            casilla = pendientes.popleft()
            if casilla in self._abiertas or casilla in self._banderas:
                continue
            self._abiertas.add(casilla)
            if self._alrededor(casilla) == 0:
                pendientes.extend(vecinas(casilla))

    def avanzar(self, segundos: float) -> None:
        """Suma tiempo al cronómetro, que corre solo desde el primer descubrimiento."""
        if self._terminada or not self._iniciada:
            return
        self._tiempo += segundos

    def tablero(self) -> tuple[tuple[Celda, ...], ...]:
        return tuple(
            tuple(self._celda((f, c)) for c in range(COLUMNAS)) for f in range(FILAS)
        )

    def _celda(self, casilla: Casilla) -> Celda:
        if self._terminada and casilla in self._minas:
            return Celda.MINA
        if casilla in self._abiertas:
            return _NUMEROS[self._alrededor(casilla)]
        if casilla in self._banderas:
            return Celda.BANDERA
        return Celda.OCULTA

    def cursor(self) -> tuple[int, int] | None:
        return self._cursor

    def marcador(self) -> tuple[tuple[str, str], ...]:
        return (
            ("Tiempo", formato_decimas(decimas(self._tiempo))),
            ("Minas", str(MINAS - len(self._banderas))),
        )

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
        """Las décimas al ganar (también 0); `None` mientras se juega o al perder."""
        return decimas(self._tiempo) if self._ganada else None
