"""La base de récords de la web, `records.sqlite3` (diseno.md § Datos, «Web»).

Estados durante una ejecución del servidor (hito-2.md § Back):

- **Sin base:** no hay fichero; el primer guardado crea la carpeta y la base.
- **Escribible:** la base está sana, o estaba dañada y ya se ha apartado (entonces no
  hay fichero hasta el primer guardado, que crea una base nueva).
- **Sin escribir:** al arrancar no se pudo leer o apartar; no se escribe nada hasta que
  el servidor vuelva a arrancar.

La base se comprueba una sola vez, en `Almacen.abrir`. Después las tablas de los juegos
conocidos viven en memoria: el servidor es el único que escribe, y un guardado solo las
cambia tras confirmar su transacción.

No importa nada de la terminal del hito 1: las reglas de la tabla (10 mejores, empates
por orden de llegada) se escriben aquí.
"""

import contextlib
import os
import re
import sqlite3
import stat
from collections.abc import Callable, Mapping
from dataclasses import dataclass
from datetime import date, datetime
from pathlib import Path
from types import MappingProxyType
from typing import Final

MAXIMO: Final = 10
"""Marcas que caben en la tabla de un juego."""

MARCA_MINIMA: Final = 1
MARCA_MAXIMA: Final = 999_999

VERSION: Final = 1
"""El `PRAGMA user_version` del formato."""

JUEGOS: Final[Mapping[str, bool]] = MappingProxyType(
    {"serpiente": False, "buscaminas": True, "bloques": False, "marcianos": False}
)
"""Los juegos conocidos, en el orden del menú, con su `menor_es_mejor` (Desminado, en
décimas de segundo)."""

ESQUEMA: Final = (
    "CREATE TABLE marcas (\n"
    "    orden INTEGER PRIMARY KEY,\n"
    "    juego TEXT NOT NULL CHECK (juego <> ''),\n"
    "    marca INTEGER NOT NULL CHECK (marca BETWEEN 1 AND 999999),\n"
    "    fecha TEXT NOT NULL\n"
    ") STRICT"
)
"""La única tabla del formato. `orden` es el orden de llegada: la fila nueva se inserta
antes de borrar la que sale, así que su `rowid` siempre es mayor que el de las demás."""

CABECERA: Final = b"SQLite format 3\x00"
"""Los primeros bytes de toda base SQLite 3."""

NO_SE_GUARDARAN: Final = "Las marcas de esta sesión no se guardarán"
AVISO_ILEGIBLE: Final = f"No se pueden leer los récords. {NO_SE_GUARDARAN}"
NO_GUARDADA: Final = "No se ha podido guardar la marca"

_FECHA: Final = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}")

_CODIGOS_DE_DANADA: Final = frozenset({sqlite3.SQLITE_CORRUPT, sqlite3.SQLITE_NOTADB})
"""Los errores de SQLite que dicen que el fichero no es una base sana; cualquier otro
(no se puede abrir, de E/S, bloqueada…) es que no se puede leer."""

Reloj = Callable[[], datetime]
"""Da la fecha y hora local del servidor."""


def aviso_apartada(nombre: str) -> str:
    """El aviso de una base dañada que se ha apartado como `nombre`."""
    return (
        f"La base de récords estaba dañada: se ha apartado como {nombre} y se empieza "
        "de cero"
    )


def ruta_bd(entorno: Mapping[str, str]) -> Path:
    """La ruta de la base, absoluta.

    `RECREATIVA_BD` si está (relativa a la carpeta actual; un `~` o `~/` inicial es el
    `HOME` del entorno); si no, `$XDG_DATA_HOME/recreativa/records.sqlite3` si es
    absoluta; si no, `~/.local/share/recreativa/records.sqlite3`. Una `RECREATIVA_BD`
    vacía, o no saber cuál es la carpeta personal, da `ValueError` con el mensaje para
    el usuario.
    """
    explicita = entorno.get("RECREATIVA_BD")
    if explicita is not None:
        if not explicita:
            raise ValueError(
                "RECREATIVA_BD está vacía: pon la ruta del fichero de la base de "
                "récords o quítala para usar "
                "~/.local/share/recreativa/records.sqlite3."
            )
        if explicita == "~" or explicita.startswith("~/"):
            return (_casa(entorno) / explicita[2:]).absolute()
        return Path(explicita).absolute()
    datos = entorno.get("XDG_DATA_HOME")
    if datos and Path(datos).is_absolute():
        base = Path(datos)
    else:
        base = _casa(entorno) / ".local" / "share"
    return (base / "recreativa" / "records.sqlite3").absolute()


def _casa(entorno: Mapping[str, str]) -> Path:
    """La carpeta personal: el `HOME` del entorno o, sin él, la del usuario."""
    casa = entorno.get("HOME")
    if casa:
        return Path(casa)
    try:
        return Path.home()
    except RuntimeError:
        raise ValueError(
            "No encuentro la carpeta personal (HOME) para guardar los récords: "
            "pon HOME o RECREATIVA_BD con la ruta del fichero de la base."
        ) from None


@dataclass(frozen=True)
class Marca:
    """Una fila de la tabla de un juego."""

    orden: int
    """Orden de llegada."""
    marca: int
    fecha: str
    """`AAAA-MM-DD`."""


type Tabla = tuple[Marca, ...]
"""Las marcas de un juego, de mejor a peor, con `MAXIMO` como mucho."""


class NoGuardado(Exception):
    """La marca no se ha guardado; `mensaje` es el que enseña el front."""

    def __init__(self, mensaje: str) -> None:
        super().__init__(mensaje)
        self.mensaje = mensaje


class _Danada(Exception):
    """La base no cumple el formato."""


class _Ilegible(Exception):
    """La base no se puede leer."""


def _tablas_vacias() -> dict[str, Tabla]:
    return {juego: () for juego in JUEGOS}


def _sentido(juego: str) -> str:
    """El orden SQL de la marca, de mejor a peor."""
    return "ASC" if JUEGOS[juego] else "DESC"


def _ordenar(juego: str, marcas: list[Marca]) -> Tabla:
    """De mejor a peor; en un empate, la que llegó antes."""
    signo = 1 if JUEGOS[juego] else -1
    return tuple(sorted(marcas, key=lambda fila: (signo * fila.marca, fila.orden)))


def puesto_en(tabla: Tabla, marca: int, menor_es_mejor: bool) -> int | None:
    """El puesto con que entraría la marca, o `None` si no entra.

    Va detrás de todas las iguales: igualar la décima no entra.
    """
    delante = sum(
        1
        for fila in tabla
        if (fila.marca <= marca if menor_es_mejor else fila.marca >= marca)
    )
    return delante + 1 if delante < MAXIMO else None


ESPERA_AL_ARRANCAR: Final = 5.0
ESPERA_AL_GUARDAR: Final = 1.0
"""Segundos que se espera a que otro programa suelte la base. Al guardar es poco: el
guardado corre en el bucle de eventos del servidor y lo para mientras espera."""


def _conectar(ruta: Path, modo: str, espera: float) -> sqlite3.Connection:
    """Una conexión sin transacciones implícitas (se abren y cierran a mano).

    `modo` es el de la URI: `rw` no crea el fichero; `rwc`, sí.
    """
    return sqlite3.connect(
        f"{ruta.as_uri()}?mode={modo}", uri=True, autocommit=True, timeout=espera
    )


def _por_codigo(error: sqlite3.Error) -> Exception:
    """`_Danada` si el error de SQLite dice que la base está dañada; si no,
    `_Ilegible`."""
    codigo = getattr(error, "sqlite_errorcode", None)
    if codigo is not None and (codigo & 0xFF) in _CODIGOS_DE_DANADA:
        return _Danada()
    return _Ilegible()


def _es_entero(valor: object) -> bool:
    return isinstance(valor, int) and not isinstance(valor, bool)


def _texto(valor: object) -> str:
    """Un texto UTF-8 leído como bytes, o `_Danada`."""
    if not isinstance(valor, bytes):
        raise _Danada
    try:
        return valor.decode("utf-8")
    except UnicodeDecodeError:
        raise _Danada from None


def _fecha(valor: object) -> str:
    texto = _texto(valor)
    if not _FECHA.fullmatch(texto):
        raise _Danada
    try:
        date.fromisoformat(texto)
    except ValueError:
        raise _Danada from None
    return texto


def _leer(conexion: sqlite3.Connection) -> dict[str, Tabla]:
    """Comprueba la base abierta (con `text_factory=bytes`) y da las tablas conocidas.

    En el orden de «Datos»: `integrity_check`, `user_version`, la forma de la tabla,
    cada fila y las 10 de cada juego conocido. Las filas de juegos desconocidos se
    comprueban igual, pero no tienen límite y no se cargan.
    """
    if conexion.execute("PRAGMA integrity_check").fetchall() != [(b"ok",)]:
        raise _Danada
    if conexion.execute("PRAGMA user_version").fetchall() != [(VERSION,)]:
        raise _Danada
    esquema = conexion.execute(
        "SELECT type, name, tbl_name, sql FROM sqlite_schema"
    ).fetchall()
    if esquema != [(b"table", b"marcas", b"marcas", ESQUEMA.encode())]:
        raise _Danada
    conocidas: dict[str, list[Marca]] = {juego: [] for juego in JUEGOS}
    for orden, juego, marca, fecha in conexion.execute(
        "SELECT orden, juego, marca, fecha FROM marcas ORDER BY orden"
    ):
        nombre = _texto(juego)
        if not nombre or not _es_entero(orden) or not _es_entero(marca):
            raise _Danada
        if not MARCA_MINIMA <= marca <= MARCA_MAXIMA:
            raise _Danada
        fila = Marca(orden, marca, _fecha(fecha))
        if nombre in conocidas:
            conocidas[nombre].append(fila)
    if any(len(marcas) > MAXIMO for marcas in conocidas.values()):
        raise _Danada
    return {juego: _ordenar(juego, marcas) for juego, marcas in conocidas.items()}


def _comprobar(ruta: Path) -> dict[str, Tabla] | None:
    """Las tablas de la base de `ruta`, `None` si no existe, o `_Danada` / `_Ilegible`.

    Solo lee. La conexión es `rw` para que SQLite pueda recuperar el diario de una
    escritura que se cortó; se cierra antes de volver, para que nada la toque después
    de apartarla.
    """
    try:
        estado = os.stat(ruta)
    except FileNotFoundError:
        if os.path.lexists(ruta):  # un enlace simbólico colgante
            raise _Ilegible from None
        return None
    except OSError:
        raise _Ilegible from None
    if not stat.S_ISREG(estado.st_mode):
        raise _Ilegible
    try:
        with open(ruta, "rb") as fichero:
            cabecera = fichero.read(len(CABECERA))
    except OSError:
        raise _Ilegible from None
    if cabecera != CABECERA:
        raise _Danada
    try:
        conexion = _conectar(ruta, "rw", ESPERA_AL_ARRANCAR)
    except sqlite3.Error as error:
        raise _por_codigo(error) from error
    try:
        conexion.text_factory = bytes
        return _leer(conexion)
    except sqlite3.Error as error:
        raise _por_codigo(error) from error
    except UnicodeDecodeError:
        # Con el texto del esquema roto, el mensaje de error de SQLite lleva bytes que
        # no son UTF-8 y `sqlite3` falla al decodificarlo: la base está dañada.
        raise _Danada from None
    finally:
        conexion.close()


def _apartar(ruta: Path, ahora: datetime) -> str:
    """Renombra la base dañada a un nombre libre de su carpeta y lo devuelve.

    `records.sqlite3.danado-AAAAMMDD-HHMMSS`, o con `-2`, `-3`… si existe: nunca se
    sustituye una copia. Se enlaza con el nombre nuevo (`os.link` falla si ya existe,
    sin carrera) y se quita el viejo; donde no hay enlaces duros, se renombra tras
    comprobar que el nombre está libre. Lanza `OSError` si no se puede apartar.
    """
    base = f"{ruta.name}.danado-{ahora:%Y%m%d-%H%M%S}"
    n = 1
    while True:
        nombre = base if n == 1 else f"{base}-{n}"
        destino = ruta.with_name(nombre)
        n += 1
        try:
            os.link(ruta, destino, follow_symlinks=False)
        except FileExistsError:
            continue
        except OSError:
            if os.path.lexists(destino):
                continue
            os.rename(ruta, destino)
            return nombre
        try:
            os.unlink(ruta)
        except OSError:
            with contextlib.suppress(OSError):
                os.unlink(destino)
            raise
        return nombre


class Almacen:
    """Las tablas de récords de una ejecución del servidor y su base."""

    def __init__(
        self,
        ruta: Path,
        reloj: Reloj,
        escribe: bool,
        hay_base: bool,
        tablas: dict[str, Tabla],
        aviso: str | None,
    ) -> None:
        """Mejor con `abrir`, que comprueba la base."""
        self.ruta = ruta
        self._reloj = reloj
        self._escribe = escribe
        """`False` en Sin escribir: no se escribe nada en toda la ejecución."""
        self._hay_base = hay_base
        """Si el fichero ya existe (sana al arrancar, o creada por un guardado)."""
        self._tablas = tablas
        self.aviso = aviso
        """El aviso del arranque, o `None`."""

    @classmethod
    def abrir(cls, ruta: Path, reloj: Reloj = datetime.now) -> Almacen:
        """Comprueba la base de `ruta`, una vez, y da el almacén en su estado inicial.

        Sin fichero, Sin base; sana, Escribible; dañada, se aparta y queda Escribible
        con el aviso y las tablas vacías; si no se puede leer o apartar, Sin escribir
        con su aviso, sin tocar el fichero. `reloj` da el nombre de la copia y la fecha
        de cada marca guardada.
        """
        ruta = ruta.absolute()
        try:
            tablas = _comprobar(ruta)
        except _Ilegible:
            return cls(ruta, reloj, False, False, _tablas_vacias(), AVISO_ILEGIBLE)
        except _Danada:
            try:
                nombre = _apartar(ruta, reloj())
            except OSError:
                return cls(ruta, reloj, False, False, _tablas_vacias(), AVISO_ILEGIBLE)
            return cls(
                ruta, reloj, True, False, _tablas_vacias(), aviso_apartada(nombre)
            )
        if tablas is None:
            return cls(ruta, reloj, True, False, _tablas_vacias(), None)
        return cls(ruta, reloj, True, True, tablas, None)

    def tablas(self) -> dict[str, Tabla]:
        """Las tablas de los cuatro juegos, en el orden del menú, de mejor a peor."""
        return dict(self._tablas)

    def guardar(self, juego: str, marca: int) -> int | None:
        """Guarda la marca de un juego conocido y da su puesto, o `None` si no entra.

        Si no entra, no se toca la base. Si entra, se guarda en una transacción con el
        borrado de la que sale. Lanza `NoGuardado` en Sin escribir, o si la escritura
        falla (la transacción se deshace y las tablas siguen igual).
        """
        if juego not in JUEGOS:
            raise ValueError(f"juego desconocido: {juego!r}")
        if not _es_entero(marca) or not MARCA_MINIMA <= marca <= MARCA_MAXIMA:
            raise ValueError(f"marca no válida: {marca!r}")
        if not self._escribe:
            raise NoGuardado(NO_SE_GUARDARAN)
        if puesto_en(self._tablas[juego], marca, JUEGOS[juego]) is None:
            return None
        fecha = self._reloj().date().isoformat()
        try:
            orden, tabla = self._escribir(juego, marca, fecha)
        except (sqlite3.Error, OSError, UnicodeDecodeError) as error:
            # `UnicodeDecodeError`: el esquema se ha roto con el servidor en marcha y el
            # mensaje de error de SQLite lleva bytes que no son UTF-8.
            raise NoGuardado(NO_GUARDADA) from error
        self._hay_base = True
        self._tablas[juego] = tabla
        return next(
            (i + 1 for i, fila in enumerate(tabla) if fila.orden == orden), None
        )

    def _escribir(self, juego: str, marca: int, fecha: str) -> tuple[int, Tabla]:
        """La transacción de un guardado; da el orden de la fila nueva y la tabla.

        Sin base, crea antes la carpeta y la base (la tabla, en la misma transacción que
        la marca); si falla y el fichero lo ha creado este intento, lo borra: queda como
        estaba.
        """
        crear = not self._hay_base
        creado_ahora = False
        if crear:
            self.ruta.parent.mkdir(parents=True, exist_ok=True)
            creado_ahora = not os.path.lexists(self.ruta)
        try:
            conexion = _conectar(self.ruta, "rwc" if crear else "rw", ESPERA_AL_GUARDAR)
            try:
                return _transaccion(conexion, crear, juego, marca, fecha)
            finally:
                conexion.close()
        except BaseException:
            if creado_ahora:
                self._borrar_si_vacia()
            raise

    def _borrar_si_vacia(self) -> None:
        """Borra el fichero de la base si es un fichero normal vacío (el que deja una
        creación deshecha)."""
        with contextlib.suppress(OSError):
            estado = os.lstat(self.ruta)
            if stat.S_ISREG(estado.st_mode) and estado.st_size == 0:
                os.remove(self.ruta)


def _transaccion(
    conexion: sqlite3.Connection, crear: bool, juego: str, marca: int, fecha: str
) -> tuple[int, Tabla]:
    """Inserta la marca y borra las de su juego que quedan fuera de las 10: todo o
    nada."""
    sentido = _sentido(juego)
    conexion.execute("BEGIN IMMEDIATE")
    try:
        if crear:
            conexion.execute(ESQUEMA)
            conexion.execute(f"PRAGMA user_version = {VERSION}")
        orden = conexion.execute(
            "INSERT INTO marcas (juego, marca, fecha) VALUES (?, ?, ?)",
            (juego, marca, fecha),
        ).lastrowid
        conexion.execute(
            "DELETE FROM marcas WHERE juego = ? AND orden NOT IN ("
            f"SELECT orden FROM marcas WHERE juego = ? ORDER BY marca {sentido}, orden "
            "LIMIT ?)",
            (juego, juego, MAXIMO),
        )
        filas = conexion.execute(
            "SELECT orden, marca, fecha FROM marcas WHERE juego = ? "
            f"ORDER BY marca {sentido}, orden",
            (juego,),
        ).fetchall()
        conexion.execute("COMMIT")
    except BaseException:
        if conexion.in_transaction:
            with contextlib.suppress(sqlite3.Error):
                conexion.execute("ROLLBACK")
        raise
    assert orden is not None
    return orden, tuple(Marca(*fila) for fila in filas)
