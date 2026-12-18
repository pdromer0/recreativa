"""Tabla de récords de un juego: las 10 mejores marcas, de mejor a peor.

Python puro, sin nada de `recreativa` fuera de `recreativa.reglas`. En un empate va
delante la marca que entró antes (igualar la décima no entra) y una marca menor que 1
no entra nunca (hito-1.md#récords, V1 R-18 y V2 R-19).
"""

from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date

MAXIMO = 10
"""Marcas que caben en una tabla."""


@dataclass(frozen=True)
class Entrada:
    """Una marca de la tabla con la fecha en que se consiguió."""

    marca: int
    fecha: date


type Tabla = tuple[Entrada, ...]
"""Las entradas de un juego, de mejor a peor, con `MAXIMO` como mucho."""


def _peor(a: int, b: int, menor_es_mejor: bool) -> bool:
    """Si la marca `a` es estrictamente peor que la `b`."""
    return a > b if menor_es_mejor else a < b


def insertar(
    tabla: Sequence[Entrada], marca: int, fecha: date, menor_es_mejor: bool
) -> tuple[Tabla, int | None]:
    """Inserta una marca en una tabla ordenada y devuelve la tabla nueva y el puesto.

    La marca va delante de la primera entrada estrictamente peor, así que queda detrás
    de las iguales. Si no entra entre las `MAXIMO` mejores, o es menor que 1, devuelve
    la tabla igual y `None`. Si entra, sale la peor cuando la tabla pasa de `MAXIMO`.
    """
    actual = tuple(tabla)
    if marca < 1:
        return actual, None
    posicion = next(
        (
            i
            for i, entrada in enumerate(actual)
            if _peor(entrada.marca, marca, menor_es_mejor)
        ),
        len(actual),
    )
    if posicion >= MAXIMO:
        return actual, None
    nueva = (*actual[:posicion], Entrada(marca, fecha), *actual[posicion:])
    return nueva[:MAXIMO], posicion + 1


def ordenar(tabla: Sequence[Entrada], menor_es_mejor: bool) -> Tabla:
    """Ordena de mejor a peor solo por la marca, de forma estable.

    En un empate se respeta el orden de entrada, aunque las fechas digan otra cosa.
    """
    return tuple(
        sorted(tabla, key=lambda entrada: entrada.marca, reverse=not menor_es_mejor)
    )
