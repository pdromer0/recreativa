"""Catálogo de juegos: de él salen el menú, los récords y la ayuda.

Cada tarea de juego añade su entrada a `CATALOGO`, en el orden en que se muestran.
"""

from collections.abc import Callable
from dataclasses import dataclass

from recreativa.reglas.bloques import Bloques
from recreativa.reglas.buscaminas import Buscaminas, formato_decimas
from recreativa.reglas.juego import Accion, Juego
from recreativa.reglas.serpiente import Serpiente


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


def formato_puntos(marca: int) -> str:
    """«1 punto» o «N puntos» (también «0 puntos»): Víbora y Derrumbe (V2 R-20)."""
    return "1 punto" if marca == 1 else f"{marca} puntos"


CATALOGO: tuple[EntradaJuego, ...] = (
    EntradaJuego(
        id="serpiente",
        nombre="Víbora",
        crear=Serpiente,
        menor_es_mejor=False,
        teclas=(),
        formato_marca=formato_puntos,
    ),
    EntradaJuego(
        id="buscaminas",
        nombre="Desminado",
        crear=Buscaminas,
        menor_es_mejor=True,
        teclas=(
            TeclaPropia("space", Accion.DESCUBRIR, "Descubrir"),
            TeclaPropia("m", Accion.MARCAR, "Marcar"),
            TeclaPropia("M", Accion.MARCAR, "Marcar"),
        ),
        formato_marca=formato_decimas,
    ),
    EntradaJuego(
        id="bloques",
        nombre="Derrumbe",
        crear=Bloques,
        menor_es_mejor=False,
        teclas=(
            TeclaPropia("up", Accion.GIRAR, "Girar"),
            TeclaPropia("space", Accion.SOLTAR, "Soltar"),
        ),
        formato_marca=formato_puntos,
    ),
)
"""Los juegos, en el orden del menú, con ids únicos."""
