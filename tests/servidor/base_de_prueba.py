"""Ayudas de los tests de la base de la web: crear bases a mano y leerlas.

Las bases se escriben con `sqlite3` directamente, no con el almacén que se prueba.
Solo se toma de él `ESQUEMA`, la forma de la tabla (los tests de la base comprueban
aparte sus columnas).
"""

import sqlite3
from collections.abc import Iterable
from datetime import datetime
from pathlib import Path

from recreativa.servidor.bd import ESQUEMA, Reloj

FECHA = "2026-12-23"
"""La fecha de las marcas de prueba."""

AHORA = datetime(2026, 12, 23, 15, 30, 0)
"""La hora del reloj de prueba."""

type Fila = tuple[str, int, str]
"""Juego, marca y fecha de una fila, sin el orden de llegada (es el de la lista)."""


def reloj_fijo(ahora: datetime = AHORA) -> Reloj:
    """Un reloj que siempre da la misma hora."""
    return lambda: ahora


def crear_base(
    ruta: Path,
    filas: Iterable[Fila] = (),
    version: int = 1,
    esquema: str = ESQUEMA,
    extra: Iterable[str] = (),
) -> None:
    """Una base con esas filas, en ese orden de llegada.

    `extra` son órdenes SQL que se ejecutan después de crear la tabla (para dañarla).
    """
    conexion = sqlite3.connect(ruta, autocommit=True)
    try:
        conexion.execute(esquema)
        conexion.executemany(
            "INSERT INTO marcas (juego, marca, fecha) VALUES (?, ?, ?)", list(filas)
        )
        for orden in extra:
            conexion.execute(orden)
        conexion.execute(f"PRAGMA user_version = {version}")
    finally:
        conexion.close()


def filas(ruta: Path) -> list[tuple[int, str, int, str]]:
    """Las filas de la base (orden, juego, marca y fecha), por orden de llegada."""
    conexion = sqlite3.connect(f"{ruta.as_uri()}?mode=ro", uri=True)
    try:
        return conexion.execute(
            "SELECT orden, juego, marca, fecha FROM marcas ORDER BY orden"
        ).fetchall()
    finally:
        conexion.close()


def ejecutar(ruta: Path, *ordenes: str) -> None:
    """Ejecuta órdenes SQL en una base que ya existe (por ejemplo, un *trigger*)."""
    conexion = sqlite3.connect(f"{ruta.as_uri()}?mode=rw", uri=True, autocommit=True)
    try:
        for orden in ordenes:
            conexion.execute(orden)
    finally:
        conexion.close()


FALLA_AL_INSERTAR = (
    "CREATE TRIGGER falla_al_insertar BEFORE INSERT ON marcas "
    "BEGIN SELECT RAISE(ABORT, 'fallo de prueba'); END"
)
FALLA_AL_BORRAR = (
    "CREATE TRIGGER falla_al_borrar BEFORE DELETE ON marcas "
    "BEGIN SELECT RAISE(ABORT, 'fallo de prueba'); END"
)


def hacer_fallar_la_escritura(ruta: Path) -> None:
    """Con el almacén ya abierto, que su próxima escritura falle.

    Con base, *triggers* que abortan al insertar y al borrar; sin ella, un directorio en
    su ruta, que no se puede abrir como base.
    """
    if ruta.is_file():
        ejecutar(ruta, FALLA_AL_INSERTAR, FALLA_AL_BORRAR)
    else:
        ruta.mkdir(parents=True)
