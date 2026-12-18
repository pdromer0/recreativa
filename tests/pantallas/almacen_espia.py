"""Un almacén espía: cumple la interfaz de `Almacen` y registra los guardados."""

from collections.abc import Mapping
from datetime import date

from recreativa.reglas.records import Tabla


class AlmacenEspia:
    """`cargar()` da `aviso_carga`; `tablas`, las que se le den (por defecto, ninguna);
    `guardar_marca` solo registra y devuelve `puesto` y `aviso` (por defecto, None)."""

    def __init__(
        self,
        *,
        puesto: int | None = None,
        aviso: str | None = None,
        aviso_carga: str | None = None,
        tablas: Mapping[str, Tabla] | None = None,
    ) -> None:
        self.guardados: list[tuple[str, int, date, bool]] = []
        """Cada llamada a `guardar_marca`, con sus argumentos."""
        self.cargas = 0
        self._puesto = puesto
        self._aviso = aviso
        self._aviso_carga = aviso_carga
        self._tablas: dict[str, Tabla] = dict(tablas or {})

    def cargar(self) -> str | None:
        self.cargas += 1
        return self._aviso_carga

    @property
    def tablas(self) -> Mapping[str, Tabla]:
        return dict(self._tablas)

    def guardar_marca(
        self, id_juego: str, marca: int, fecha: date, menor_es_mejor: bool
    ) -> tuple[int | None, str | None]:
        self.guardados.append((id_juego, marca, fecha, menor_es_mejor))
        return self._puesto, self._aviso
