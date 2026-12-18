"""Almacén de récords: lee y escribe el fichero de récords (diseno.md#datos).

Una sola ventana: el fichero se lee una vez, al arrancar (`cargar`), y cada
`guardar_marca` escribe las tablas de memoria sin volver a leerlo. Un fichero que existe
y no se ha podido leer o apartar no se sobrescribe nunca: esa sesión no escribe.
"""

import contextlib
import json
import os
import re
import stat
import tempfile
from collections.abc import Mapping, Sequence
from datetime import date, datetime
from pathlib import Path
from types import MappingProxyType

from recreativa import catalogo as _catalogo
from recreativa.catalogo import EntradaJuego
from recreativa.reglas.records import MAXIMO, Entrada, Tabla, insertar, ordenar

VERSION = 1
"""Versión del formato del fichero."""

NO_SE_GUARDARAN = "Las marcas de esta sesión no se guardarán."
"""Lo que dice todo aviso de una sesión que no escribe el fichero (V1 R-24)."""

AVISO_ILEGIBLE = f"No se ha podido leer el fichero de récords. {NO_SE_GUARDARAN}"
AVISO_SESION_SIN_GUARDAR = (
    f"El fichero de récords no se pudo leer o apartar al arrancar. {NO_SE_GUARDARAN}"
)
AVISO_NO_ESCRITO = (
    "No se ha podido escribir el fichero de récords. La marca queda en memoria y se "
    "intentará guardar con la siguiente."
)
AVISO_PENDIENTES_NO_ESCRITAS = (
    "No se ha podido escribir el fichero de récords. Las marcas pendientes siguen en "
    "memoria y se intentará guardarlas con la siguiente."
)

_FECHA = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}")


def ruta() -> Path:
    """La ruta del fichero de récords, calculada al llamarla.

    `RECREATIVA_RECORDS` si está (y no vacía; un `~` inicial se expande); si no,
    `$XDG_DATA_HOME/recreativa/records.json` si está, no vacía y es absoluta; si no,
    `~/.local/share/recreativa/records.json`, con `~` sacado de `HOME`.
    """
    explicita = os.environ.get("RECREATIVA_RECORDS")
    if explicita:
        return Path(explicita).expanduser()
    datos = os.environ.get("XDG_DATA_HOME")
    if datos and Path(datos).is_absolute():
        base = Path(datos)
    else:
        base = Path.home() / ".local" / "share"
    return base / "recreativa" / "records.json"


_ruta_predeterminada = ruta


def aviso_apartado(nombre: str) -> str:
    """Aviso de un fichero dañado que se ha apartado como `nombre`."""
    return (
        f"El fichero de récords estaba dañado: se ha apartado como {nombre} y se "
        "empieza con las tablas vacías."
    )


def aviso_sin_apartar(nombre: str) -> str:
    """Aviso de un fichero dañado que no se ha podido apartar como `nombre`."""
    return (
        f"El fichero de récords está dañado y no se ha podido apartar a {nombre}. "
        f"{NO_SE_GUARDARAN}"
    )


class _Danado(Exception):
    """El contenido del fichero no cumple el formato de «Datos»."""


def _sin_repetidas(pares: list[tuple[str, object]]) -> dict[str, object]:
    """Objeto JSON sin claves repetidas (una repetida perdería datos al reescribir)."""
    objeto = dict(pares)
    if len(objeto) != len(pares):
        raise _Danado
    return objeto


def _es_entero(valor: object) -> bool:
    return isinstance(valor, int) and not isinstance(valor, bool)


def _fecha(valor: object) -> date:
    if not isinstance(valor, str) or not _FECHA.fullmatch(valor):
        raise _Danado
    try:
        return date.fromisoformat(valor)
    except ValueError:
        raise _Danado from None


def _tabla(valor: object) -> Tabla:
    if not isinstance(valor, list) or len(valor) > MAXIMO:
        raise _Danado
    entradas: list[Entrada] = []
    for entrada in valor:
        if not isinstance(entrada, dict) or set(entrada) != {"marca", "fecha"}:
            raise _Danado
        marca = entrada["marca"]
        if not _es_entero(marca) or marca < 1:
            raise _Danado
        entradas.append(Entrada(marca, _fecha(entrada["fecha"])))
    return tuple(entradas)


def _leer(contenido: bytes) -> dict[str, Tabla]:
    """Las tablas del fichero, en su orden, o `_Danado` si no cumple el formato."""
    try:
        datos = json.loads(contenido.decode("utf-8"), object_pairs_hook=_sin_repetidas)
    except ValueError, RecursionError:
        raise _Danado from None
    if not isinstance(datos, dict) or set(datos) != {"version", "juegos"}:
        raise _Danado
    if not _es_entero(datos["version"]) or datos["version"] != VERSION:
        raise _Danado
    juegos = datos["juegos"]
    if not isinstance(juegos, dict):
        raise _Danado
    tablas: dict[str, Tabla] = {}
    for id_juego, tabla in juegos.items():
        try:
            id_juego.encode("utf-8")
        except UnicodeEncodeError:
            raise _Danado from None
        tablas[id_juego] = _tabla(tabla)
    return tablas


def _a_bytes(tablas: Mapping[str, Tabla]) -> bytes:
    datos = {
        "version": VERSION,
        "juegos": {
            id_juego: [
                {"marca": entrada.marca, "fecha": entrada.fecha.isoformat()}
                for entrada in tabla
            ]
            for id_juego, tabla in tablas.items()
        },
    }
    return (json.dumps(datos, ensure_ascii=False, indent=2) + "\n").encode("utf-8")


class Almacen:
    """Las tablas de récords de la sesión y el fichero donde se guardan."""

    def __init__(
        self,
        ruta: Path | None = None,
        catalogo: Sequence[EntradaJuego] | None = None,
    ) -> None:
        """`ruta`, por defecto `ruta()`; `catalogo`, por defecto `CATALOGO`.

        Del catálogo sale qué juegos se conocen y su `menor_es_mejor`, para ordenar sus
        tablas al cargar; las de los demás juegos se conservan tal cual.
        """
        elegida = ruta if ruta is not None else _ruta_predeterminada()
        self._ruta = elegida.absolute()
        entradas = _catalogo.CATALOGO if catalogo is None else catalogo
        self._sentidos = {entrada.id: entrada.menor_es_mejor for entrada in entradas}
        self._tablas: dict[str, Tabla] = {}
        self._cargado = False
        self._aviso_carga: str | None = None
        self._sin_guardar = True
        """La sesión no escribe: el fichero aún no se ha cargado bien, o al arrancar no
        se pudo leer o apartar. Solo una carga que termina bien lo pasa a `False`."""
        self._pendiente = False
        """La memoria tiene marcas que el fichero todavía no tiene."""

    @property
    def tablas(self) -> Mapping[str, Tabla]:
        """Las tablas en memoria (de solo lectura): lo leído y lo de la sesión."""
        return MappingProxyType(dict(self._tablas))

    def cargar(self, ahora: datetime | None = None) -> str | None:
        """Lee el fichero, una sola vez, y devuelve el aviso, si lo hay.

        `ahora` es la hora local con la que se nombra un fichero dañado apartado (por
        defecto, la del reloj). Una segunda llamada no vuelve a leer: devuelve el mismo
        aviso que la primera. Si la carga lanza una excepción, la sesión no escribe.
        """
        if not self._cargado:
            self._cargado = True
            self._aviso_carga = self._cargar(ahora)
        return self._aviso_carga

    def _cargar(self, ahora: datetime | None) -> str | None:
        """Lee el fichero; solo los caminos que terminan bien permiten escribir."""
        try:
            contenido = self._ruta.read_bytes()
        except FileNotFoundError:
            self._sin_guardar = False
            return None
        except OSError:
            return AVISO_ILEGIBLE
        try:
            leidas = _leer(contenido)
        except _Danado:
            return self._apartar(ahora if ahora is not None else datetime.now())
        self._sin_guardar = False
        self._tablas = {
            id_juego: (
                ordenar(tabla, self._sentidos[id_juego])
                if id_juego in self._sentidos
                else tabla
            )
            for id_juego, tabla in leidas.items()
        }
        return None

    def _apartar(self, ahora: datetime) -> str:
        """Renombra el fichero dañado a un nombre libre y devuelve el aviso."""
        base = f"{self._ruta.name}.danado-{ahora:%Y%m%d-%H%M%S}"
        nombre = base
        n = 1
        while os.path.lexists(self._ruta.with_name(nombre)):
            n += 1
            nombre = f"{base}-{n}"
        try:
            os.rename(self._ruta, self._ruta.with_name(nombre))
        except OSError:
            return aviso_sin_apartar(nombre)
        self._sin_guardar = False
        return aviso_apartado(nombre)

    def guardar_marca(
        self, id_juego: str, marca: int, fecha: date, menor_es_mejor: bool
    ) -> tuple[int | None, str | None]:
        """Inserta la marca en memoria, escribe todas las tablas y da puesto y aviso.

        No vuelve a leer el fichero. Si la marca no entra y no hay nada sin escribir, no
        escribe. Nunca lanza por no poder escribir: avisa y la marca sigue en `tablas`.
        Sin un `cargar()` previo, carga antes, para no sobrescribir lo que no ha leído.
        Una marca que no es un entero (`TypeError`) o un id que no se puede escribir en
        UTF-8 (`ValueError`) son errores de programa y no tocan la memoria. Una fecha
        que es un `datetime` se guarda solo con su día.
        """
        if not _es_entero(marca):
            raise TypeError(f"la marca tiene que ser un entero, no {marca!r}")
        try:
            id_juego.encode("utf-8")
        except UnicodeEncodeError:
            raise ValueError(
                f"id de juego que no se puede escribir: {id_juego!r}"
            ) from None
        fecha = date(fecha.year, fecha.month, fecha.day)
        aviso_carga = None if self._cargado else self.cargar()
        tabla, puesto = insertar(
            self._tablas.get(id_juego, ()), marca, fecha, menor_es_mejor
        )
        if puesto is not None:
            self._tablas[id_juego] = tabla
            self._pendiente = True
        if self._sin_guardar:
            return puesto, aviso_carga or AVISO_SESION_SIN_GUARDAR
        aviso_escritura = None
        if self._pendiente and not self._escribir():
            aviso_escritura = (
                AVISO_NO_ESCRITO if puesto is not None else AVISO_PENDIENTES_NO_ESCRITAS
            )
        avisos = [a for a in (aviso_carga, aviso_escritura) if a]
        return puesto, " ".join(avisos) or None

    def _escribir(self) -> bool:
        """Escribe las tablas de memoria de forma atómica; dice si lo ha conseguido.

        Si la ruta es un enlace simbólico, se escribe en su destino y el enlace sigue.
        """
        try:
            contenido = _a_bytes(self._tablas)
        except ValueError:
            return False
        destino = Path(os.path.realpath(self._ruta))
        temporal: str | None = None
        try:
            destino.parent.mkdir(parents=True, exist_ok=True)
            descriptor, temporal = tempfile.mkstemp(
                dir=destino.parent, prefix=f".{destino.name}.", suffix=".tmp"
            )
            try:
                fichero = os.fdopen(descriptor, "wb")
            except OSError:
                os.close(descriptor)
                raise
            with fichero:
                fichero.write(contenido)
                fichero.flush()
                os.fsync(fichero.fileno())
            _copiar_permisos(destino, temporal)
            os.replace(temporal, destino)
        except OSError:
            if temporal is not None:
                with contextlib.suppress(OSError):
                    os.unlink(temporal)
            return False
        self._pendiente = False
        return True


def _copiar_permisos(destino: Path, temporal: str) -> None:
    """Da al temporal los permisos del fichero que sustituye, si existe."""
    with contextlib.suppress(OSError):
        os.chmod(temporal, stat.S_IMODE(os.stat(destino).st_mode))
