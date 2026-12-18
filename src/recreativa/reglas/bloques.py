"""Reglas de Derrumbe (bloques que caen): siete formas, un pozo de 10×20 y líneas.

Python puro, sin Textual. Con la misma semilla y las mismas llamadas, el resultado es
idéntico: el orden de las piezas sale de una bolsa de 7 que baraja
`random.Random(semilla)`.
"""

import random
from dataclasses import dataclass

from recreativa.reglas.juego import Accion, Celda

COLUMNAS = 10
"""Columnas del pozo."""

FILAS = 20
"""Filas del pozo."""

PERIODO_INICIAL = 0.8
"""Segundos por fila de caída, sin líneas hechas."""

PERIODO_MINIMO = 0.1
"""El periodo más corto: nunca cae más deprisa."""

REBAJA_POR_DECENA = 0.05
"""Lo que baja el periodo cada 10 líneas."""

LINEAS_POR_DECENA = 10
"""Líneas que hacen falta para cada rebaja del periodo."""

TOLERANCIA = 1e-9
"""Margen para que varios avances pequeños sumen un periodo exacto (16 × 0,05 s)."""

DESPLAZAMIENTOS = (-1, 1, -2, 2)
"""Columnas que se prueba a desplazar una pieza que choca al girar, en este orden."""

type Casilla = tuple[int, int]
"""Una casilla: (fila, columna)."""

type Matriz = tuple[tuple[bool, ...], ...]
"""Las casillas de la caja de una pieza, de arriba abajo; `True` es ocupada."""


def periodo(lineas: int) -> float:
    """Segundos por fila de caída: 0,8 − 0,05 por cada 10 líneas, y como poco 0,1."""
    rebaja = REBAJA_POR_DECENA * (lineas // LINEAS_POR_DECENA)
    return max(PERIODO_MINIMO, PERIODO_INICIAL - rebaja)


def _matriz(*filas: str) -> Matriz:
    """Una matriz desde sus filas de texto: `#` ocupada, `.` libre."""
    return tuple(tuple(c == "#" for c in fila) for fila in filas)


@dataclass(frozen=True)
class Forma:
    """Una de las siete formas: su caja al aparecer, su celda y su columna de salida."""

    celda: Celda
    matriz: Matriz
    columna: int
    """Columna del pozo donde aparece el borde izquierdo de su caja."""


FORMAS: tuple[Forma, ...] = (
    Forma(Celda.FORMA_I, _matriz("####", "....", "....", "...."), 3),
    Forma(Celda.FORMA_O, _matriz("##", "##"), 4),
    Forma(Celda.FORMA_T, _matriz(".#.", "###", "..."), 3),
    Forma(Celda.FORMA_S, _matriz(".##", "##.", "..."), 3),
    Forma(Celda.FORMA_Z, _matriz("##.", ".##", "..."), 3),
    Forma(Celda.FORMA_J, _matriz("#..", "###", "..."), 3),
    Forma(Celda.FORMA_L, _matriz("..#", "###", "..."), 3),
)
"""Las siete formas, en el orden I, O, T, S, Z, J, L."""


def girada(matriz: Matriz) -> Matriz:
    """La matriz girada en sentido horario: una sola regla para todas las formas."""
    return tuple(zip(*reversed(matriz), strict=True))


def vista(forma: Forma) -> tuple[tuple[Celda, ...], ...]:
    """La matriz de una forma, con su celda en las ocupadas y `VACIA` en las libres."""
    return tuple(
        tuple(forma.celda if ocupada else Celda.VACIA for ocupada in fila)
        for fila in forma.matriz
    )


@dataclass(frozen=True)
class Pieza:
    """Una pieza en el pozo: su forma, su matriz girada y dónde está su caja."""

    forma: Forma
    matriz: Matriz
    fila: int
    columna: int
    """Fila y columna de la esquina superior izquierda de su caja."""

    @classmethod
    def nueva(cls, forma: Forma) -> Pieza:
        """La pieza al aparecer: en la fila 0 y en la columna de salida de su forma."""
        return cls(forma, forma.matriz, 0, forma.columna)

    def casillas(self) -> tuple[Casilla, ...]:
        """Las casillas del pozo que ocupa, de arriba abajo."""
        return tuple(
            (self.fila + f, self.columna + c)
            for f, fila in enumerate(self.matriz)
            for c, ocupada in enumerate(fila)
            if ocupada
        )

    def movida(self, filas: int, columnas: int) -> Pieza:
        return Pieza(
            self.forma, self.matriz, self.fila + filas, self.columna + columnas
        )

    def girada(self) -> Pieza:
        return Pieza(self.forma, girada(self.matriz), self.fila, self.columna)


class Bolsa:
    """El orden de las piezas: cada 7 seguidas son las siete formas, barajadas."""

    def __init__(self, azar: random.Random) -> None:
        self._azar = azar
        self._pendientes: list[Forma] = []

    def siguiente(self) -> Forma:
        if not self._pendientes:
            self._pendientes = list(FORMAS)
            self._azar.shuffle(self._pendientes)
        return self._pendientes.pop()


class Bloques:
    """Derrumbe: cumple `Juego`. Marca: los puntos (10 × n² por n filas a la vez)."""

    def __init__(self, semilla: int) -> None:
        self._bolsa = Bolsa(random.Random(semilla))
        self._pozo: list[list[Celda]] = [[Celda.VACIA] * COLUMNAS for _ in range(FILAS)]
        """Los bloques ya fijados, de arriba abajo."""
        self._pieza = Pieza.nueva(self._bolsa.siguiente())
        self._siguiente = self._bolsa.siguiente()
        self._acumulado = 0.0
        self._puntos = 0
        self._lineas = 0
        self._fijadas = 0
        self._terminada = False

    # Lo que cabe

    def _cabe(self, pieza: Pieza) -> bool:
        """Sus casillas ocupadas, dentro del pozo y libres (ninguna sobre la fila 0)."""
        return all(
            0 <= f < FILAS and 0 <= c < COLUMNAS and self._pozo[f][c] is Celda.VACIA
            for f, c in pieza.casillas()
        )

    def _mover(self, filas: int, columnas: int) -> bool:
        movida = self._pieza.movida(filas, columnas)
        if not self._cabe(movida):
            return False
        self._pieza = movida
        return True

    def _girar(self) -> None:
        """Gira en sentido horario; si choca, prueba los desplazamientos o no gira."""
        giro = self._pieza.girada()
        for desplazamiento in (0, *DESPLAZAMIENTOS):
            candidata = giro.movida(0, desplazamiento)
            if self._cabe(candidata):
                self._pieza = candidata
                return

    # Fijar, borrar y seguir

    def _fijar(self) -> None:
        """Fija la pieza, borra las filas completas, suma puntos y saca la siguiente."""
        for f, c in self._pieza.casillas():
            self._pozo[f][c] = self._pieza.forma.celda
        self._fijadas += 1
        completas = [f for f, fila in enumerate(self._pozo) if Celda.VACIA not in fila]
        if completas:
            restantes = [fila for fila in self._pozo if Celda.VACIA in fila]
            vacias = [[Celda.VACIA] * COLUMNAS for _ in completas]
            self._pozo = vacias + restantes
            self._lineas += len(completas)
            self._puntos += 10 * len(completas) ** 2
        self._pieza = Pieza.nueva(self._siguiente)
        self._siguiente = self._bolsa.siguiente()
        if not self._cabe(self._pieza):
            self._terminada = True

    def accion(self, a: Accion) -> None:
        """Mueve, gira o suelta la pieza; `ABAJO` solo baja si cabe y nunca la fija."""
        if self._terminada:
            return
        if a is Accion.IZQUIERDA:
            self._mover(0, -1)
        elif a is Accion.DERECHA:
            self._mover(0, 1)
        elif a is Accion.ABAJO:
            self._mover(1, 0)
        elif a is Accion.GIRAR:
            self._girar()
        elif a is Accion.SOLTAR:
            while self._mover(1, 0):
                pass
            self._acumulado = 0.0
            self._fijar()

    def avanzar(self, segundos: float) -> None:
        """Acumula el tiempo y, por cada periodo, baja una fila o fija la pieza.

        El periodo se recalcula en cada vuelta: lo que sobra cuenta para la pieza nueva
        con el periodo nuevo, así que un `avanzar` largo equivale a muchos cortos.
        """
        if self._terminada:
            return
        self._acumulado += segundos
        while not self._terminada and self._acumulado + TOLERANCIA >= periodo(
            self._lineas
        ):
            self._acumulado = max(self._acumulado - periodo(self._lineas), 0.0)
            if not self._mover(1, 0):
                self._fijar()

    # Lo que se ve

    def tablero(self) -> tuple[tuple[Celda, ...], ...]:
        celdas = [fila.copy() for fila in self._pozo]
        if not self._terminada:
            for f, c in self._pieza.casillas():
                celdas[f][c] = self._pieza.forma.celda
        return tuple(tuple(fila) for fila in celdas)

    def cursor(self) -> tuple[int, int] | None:
        return None

    def marcador(self) -> tuple[tuple[str, str], ...]:
        return (("Puntos", str(self._puntos)), ("Líneas", str(self._lineas)))

    def vista_previa(self) -> tuple[tuple[Celda, ...], ...] | None:
        return vista(self._siguiente)

    @property
    def fijadas(self) -> int:
        """Cuántas piezas se han fijado desde el comienzo."""
        return self._fijadas

    @property
    def terminada(self) -> bool:
        return self._terminada

    @property
    def ganada(self) -> bool:
        return False

    @property
    def marca(self) -> int | None:
        """Los puntos al terminar la partida (también 0); `None` mientras se juega."""
        return self._puntos if self._terminada else None
