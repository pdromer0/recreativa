"""Un almacén espía: cumple la interfaz de `Almacen` y registra los guardados."""

from collections.abc import Mapping
from datetime import date

from recreativa.reglas.records import Tabla


class AlmacenEspia:
    """`cargar()` no avisa; `tablas` empieza vacía; `guardar_marca` solo registra."""

    def __init__(self) -> None:
        self.guardados: list[tuple[str, int, date, bool]] = []
        """Cada llamada a `guardar_marca`, con sus argumentos."""
        self.cargas = 0
        self._tablas: dict[str, Tabla] = {}

    def cargar(self) -> str | None:
        self.cargas += 1
        return None

    @property
    def tablas(self) -> Mapping[str, Tabla]:
        return dict(self._tablas)

    def guardar_marca(
        self, id_juego: str, marca: int, fecha: date, menor_es_mejor: bool
    ) -> tuple[int | None, str | None]:
        self.guardados.append((id_juego, marca, fecha, menor_es_mejor))
        return None, None
