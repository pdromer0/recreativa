"""Catálogo de juegos: de él salen el menú, los récords y la ayuda.

Cada tarea de juego añade su entrada a `CATALOGO`, en el orden en que se muestran.
"""

from collections.abc import Callable
from dataclasses import dataclass

from recreativa.reglas.juego import Accion, Juego


@dataclass(frozen=True)
class TeclaPropia:
    """Una tecla propia de un juego: nombre en Textual, acción y descripción."""

    tecla: str
    accion: Accion
    descripcion: str


@dataclass(frozen=True)
class EntradaJuego:
    """Un juego del catálogo."""

    id: str
    """Identificador en el código y en el fichero de récords."""
    nombre: str
    """Nombre que se muestra."""
    crear: Callable[[int], Juego]
    """De semilla a juego nuevo."""
    menor_es_mejor: bool
    """Sentido de la marca: `True` si una marca menor es mejor."""
    teclas: tuple[TeclaPropia, ...]
    """Teclas propias; cada una sustituye en este juego a la común con su tecla."""
    formato_marca: Callable[[int], str]
    """De marca a texto para mostrar."""


CATALOGO: tuple[EntradaJuego, ...] = ()
"""Los juegos, en el orden del menú, con ids únicos."""
