"""Mapa único de teclas: las comunes de la partida, las del menú y las de confirmar.

Las teclas usan los nombres de Textual (`up`, `escape`, `question_mark`…). Una tecla
propia de un juego (de su entrada del catálogo) sustituye en ese juego a la común con
la misma tecla. El texto de la ayuda de cada juego sale de este mismo mapa.
"""

from collections.abc import Iterable
from dataclasses import dataclass
from enum import StrEnum

from recreativa.catalogo import EntradaJuego
from recreativa.reglas.juego import Accion


class Orden(StrEnum):
    """Lo que una tecla común pide a la pantalla de juego (no al juego)."""

    PAUSA = "pausa"
    REINICIAR = "reiniciar"
    SALIR = "salir"
    AYUDA = "ayuda"


class OrdenMenu(StrEnum):
    """Lo que una tecla pide al menú."""

    SUBIR = "subir"
    BAJAR = "bajar"
    ELEGIR = "elegir"


class OrdenRecords(StrEnum):
    """Lo que una tecla pide a la pantalla de récords."""

    ANTERIOR = "anterior"
    SIGUIENTE = "siguiente"
    VOLVER = "volver"


class Respuesta(StrEnum):
    """La respuesta a una confirmación."""

    SI = "si"
    NO = "no"


@dataclass(frozen=True)
class Tecla[T]:
    """Una tecla de Textual, lo que hace y su descripción para la ayuda."""

    tecla: str
    accion: T
    descripcion: str


COMUNES: tuple[Tecla[Accion | Orden], ...] = (
    Tecla("up", Accion.ARRIBA, "Mover arriba"),
    Tecla("down", Accion.ABAJO, "Mover abajo"),
    Tecla("left", Accion.IZQUIERDA, "Mover a la izquierda"),
    Tecla("right", Accion.DERECHA, "Mover a la derecha"),
    Tecla("p", Orden.PAUSA, "Pausar y reanudar"),
    Tecla("P", Orden.PAUSA, "Pausar y reanudar"),
    Tecla("r", Orden.REINICIAR, "Reiniciar la partida"),
    Tecla("R", Orden.REINICIAR, "Reiniciar la partida"),
    Tecla("escape", Orden.SALIR, "Salir al menú"),
    Tecla("question_mark", Orden.AYUDA, "Ver la ayuda"),
)
"""Teclas comunes de la partida, en el orden de la ayuda."""

MENU: tuple[Tecla[OrdenMenu], ...] = (
    Tecla("up", OrdenMenu.SUBIR, "Subir"),
    Tecla("down", OrdenMenu.BAJAR, "Bajar"),
    Tecla("enter", OrdenMenu.ELEGIR, "Elegir"),
)
"""Teclas del menú."""

RECORDS: tuple[Tecla[OrdenRecords], ...] = (
    Tecla("left", OrdenRecords.ANTERIOR, "Juego anterior"),
    Tecla("right", OrdenRecords.SIGUIENTE, "Juego siguiente"),
    Tecla("escape", OrdenRecords.VOLVER, "Volver al menú"),
)
"""Teclas de la pantalla de récords (T-08)."""

CONFIRMACION: tuple[Tecla[Respuesta], ...] = (
    Tecla("s", Respuesta.SI, "Sí"),
    Tecla("S", Respuesta.SI, "Sí"),
    Tecla("n", Respuesta.NO, "No"),
    Tecla("N", Respuesta.NO, "No"),
    Tecla("escape", Respuesta.NO, "No"),
)
"""Teclas de la confirmación."""

_NOMBRES_VISIBLES = {
    "up": "↑",
    "down": "↓",
    "left": "←",
    "right": "→",
    "escape": "Esc",
    "question_mark": "?",
    "space": "Espacio",
    "enter": "Enter",
}


def mapa[T](teclas: Iterable[Tecla[T]]) -> dict[str, T]:
    """De tecla a lo que hace; si una tecla se repite, manda la última."""
    return {t.tecla: t.accion for t in teclas}


def _partes(
    entrada: EntradaJuego,
) -> tuple[tuple[Tecla[Accion | Orden], ...], tuple[Tecla[Accion | Orden], ...]]:
    """Las comunes que el juego no sustituye y sus teclas propias, por separado."""
    sustituidas = {t.tecla for t in entrada.teclas}
    comunes = tuple(t for t in COMUNES if t.tecla not in sustituidas)
    propias = tuple(
        Tecla[Accion | Orden](t.tecla, t.accion, t.descripcion) for t in entrada.teclas
    )
    return comunes, propias


def teclas_partida(entrada: EntradaJuego) -> tuple[Tecla[Accion | Orden], ...]:
    """Las teclas de la partida: las comunes que el juego no sustituye y las propias."""
    comunes, propias = _partes(entrada)
    return comunes + propias


def mapa_partida(entrada: EntradaJuego) -> dict[str, Accion | Orden]:
    """De tecla a acción del juego u orden de la pantalla, en la partida de un juego."""
    return mapa(teclas_partida(entrada))


def nombre_visible(tecla: str) -> str:
    """Cómo se ve una tecla en la ayuda: `up` → «↑», `escape` → «Esc».

    Las letras se ven tal cual (`p` → «p», `P` → «P»): son teclas distintas y un juego
    puede sustituir solo una de las dos.
    """
    return _NOMBRES_VISIBLES.get(tecla, tecla)


def _lineas[T](teclas: Iterable[Tecla[T]]) -> list[tuple[str, str]]:
    """Agrupa las teclas por lo que hacen: pares de teclas visibles y descripción."""
    grupos: dict[tuple[T, str], list[str]] = {}
    for t in teclas:
        grupos.setdefault((t.accion, t.descripcion), []).append(nombre_visible(t.tecla))
    return [
        (", ".join(nombres), descripcion)
        for (_, descripcion), nombres in grupos.items()
    ]


def texto_ayuda(entrada: EntradaJuego) -> str:
    """El texto de la ayuda de un juego: teclas comunes y, si las tiene, las suyas."""
    comunes, propias = _partes(entrada)
    secciones = [("Teclas comunes", _lineas(comunes))]
    if propias:
        secciones.append((f"Teclas de {entrada.nombre}", _lineas(propias)))
    ancho = max(
        (len(teclas) for _, lineas in secciones for teclas, _ in lineas), default=0
    )
    texto: list[str] = []
    for titulo, lineas in secciones:
        texto.append(titulo)
        texto.extend(
            f"  {teclas.ljust(ancho)}  {descripcion}" for teclas, descripcion in lineas
        )
    return "\n".join(texto)
