"""Fixtures comunes de los tests."""

import os
import shutil
import sys
import tempfile
from collections.abc import Mapping
from pathlib import Path
from typing import Any
from urllib.parse import unquote, urlsplit

import pytest

_CARPETA_DE_LA_SESION: Path | None = None
"""Carpeta temporal de la red de seguridad de `pytest_configure`."""


def pytest_configure(config: pytest.Config) -> None:
    """Red de seguridad: antes de importar ningún módulo de tests, las rutas de récords
    ya son temporales, así que ni una ruta calculada al importar sería la real.

    También empieza a vigilar la base de la web (`VIGILANCIA`): desde aquí, toda ruta de
    la base que se abra en la sesión queda apuntada.
    """
    global _CARPETA_DE_LA_SESION
    VIGILANCIA.empezar(os.environ)
    _CARPETA_DE_LA_SESION = Path(tempfile.mkdtemp(prefix="recreativa-records-"))
    os.environ["RECREATIVA_RECORDS"] = str(_CARPETA_DE_LA_SESION / "records.json")
    os.environ["RECREATIVA_BD"] = str(_CARPETA_DE_LA_SESION / "records.sqlite3")


def pytest_unconfigure(config: pytest.Config) -> None:
    if _CARPETA_DE_LA_SESION is not None:
        shutil.rmtree(_CARPETA_DE_LA_SESION, ignore_errors=True)


@pytest.fixture(autouse=True)
def records_aislados(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
    tmp_path_factory: pytest.TempPathFactory,
) -> None:
    """Ningún test toca los récords reales (hito-1.md#récords, «Aislamiento», y
    hito-2.md § Back).

    `RECREATIVA_RECORDS` y `RECREATIVA_BD` apuntan a ficheros de `tmp_path` (no a una
    carpeta), y `XDG_DATA_HOME` y `HOME`, a carpetas temporales propias dentro de la
    carpeta temporal de pytest, fuera de `tmp_path` para no ensuciarla.
    """
    monkeypatch.setenv("RECREATIVA_RECORDS", str(tmp_path / "records.json"))
    monkeypatch.setenv("RECREATIVA_BD", str(tmp_path / "records.sqlite3"))
    monkeypatch.setenv("XDG_DATA_HOME", str(tmp_path_factory.mktemp("xdg")))
    monkeypatch.setenv("HOME", str(tmp_path_factory.mktemp("home")))


# --- La base de la web en toda la sesión (T-04) ---------------------------------------

NOMBRE_DE_LA_BASE = "records.sqlite3"

_EVENTOS_DE_UNA_RUTA = frozenset(
    {"open", "os.mkdir", "os.remove", "os.rmdir", "os.truncate", "os.chmod"}
)
_EVENTOS_DE_DOS_RUTAS = frozenset({"os.rename", "os.link", "os.symlink"})


def ruta_de_conexion(base: object) -> str | None:
    """La ruta de la base de un `sqlite3.connect`: tal cual, o la de una URI `file:`."""
    if isinstance(base, bytes):
        base = os.fsdecode(base)
    if isinstance(base, os.PathLike):
        base = os.fspath(base)
    if not isinstance(base, str):
        return None
    if base.startswith("file:"):
        partes = urlsplit(base)
        return unquote(partes.path)
    return base


def bases_reales(entorno: Mapping[str, str]) -> tuple[list[str], list[str]]:
    """Dónde está la base que usaría el servidor con ese entorno (el del usuario).

    Se calcula aquí, sin el código que se prueba. Da las carpetas `recreativa` de
    `XDG_DATA_HOME` y de `HOME` (con lo que haya dentro) y el fichero de
    `RECREATIVA_BD`, si está (con sus `-journal` y demás).
    """
    carpetas: list[str] = []
    if entorno.get("XDG_DATA_HOME"):
        carpetas.append(os.path.join(entorno["XDG_DATA_HOME"], "recreativa"))
    casa = entorno.get("HOME") or os.path.expanduser("~")
    carpetas.append(os.path.join(casa, ".local", "share", "recreativa"))
    ficheros: list[str] = []
    if entorno.get("RECREATIVA_BD"):
        ficheros.append(os.path.expanduser(entorno["RECREATIVA_BD"]))
    return (
        [os.path.abspath(carpeta) for carpeta in carpetas],
        [os.path.abspath(fichero) for fichero in ficheros],
    )


def _dentro(ruta: str, carpeta: str) -> bool:
    try:
        return os.path.commonpath([ruta, carpeta]) == carpeta
    except ValueError:
        return False


class Vigilancia:
    """Apunta, con un *audit hook*, las rutas de la base de la web de toda la sesión.

    Se apunta toda ruta que se abre, se conecta con SQLite, se renombra, se crea o se
    borra si su nombre empieza por `records.sqlite3` o es de la base real (así se ve
    también el `mkdir` de su carpeta). Al acabar la sesión, cualquiera fuera de las
    carpetas temporales, o de la base real, la hace fallar.
    """

    def __init__(self) -> None:
        self.rutas: list[str] = []
        self.carpetas_reales: list[str] = []
        self.ficheros_reales: list[str] = []
        self.empezada = False

    def empezar(self, entorno: Mapping[str, str]) -> None:
        if self.empezada:
            return
        self.empezada = True
        self.carpetas_reales, self.ficheros_reales = bases_reales(entorno)
        sys.addaudithook(self._auditar)

    bases_reales = staticmethod(bases_reales)
    ruta_de_conexion = staticmethod(ruta_de_conexion)

    def de_la_base_real(self, ruta: str) -> bool:
        """Si la ruta (absoluta) es de la base real: en su carpeta o su fichero."""
        return any(_dentro(ruta, carpeta) for carpeta in self.carpetas_reales) or any(
            ruta == fichero or ruta.startswith(fichero + "-")
            for fichero in self.ficheros_reales
        )

    def _auditar(self, evento: str, argumentos: tuple[Any, ...]) -> None:
        if evento == "sqlite3.connect":
            candidatas: tuple[object, ...] = (ruta_de_conexion(argumentos[0]),)
        elif evento in _EVENTOS_DE_UNA_RUTA:
            candidatas = argumentos[:1]
        elif evento in _EVENTOS_DE_DOS_RUTAS:
            candidatas = argumentos[:2]
        else:
            return
        for candidata in candidatas:
            if isinstance(candidata, bytes):
                candidata = os.fsdecode(candidata)
            if isinstance(candidata, os.PathLike):
                candidata = os.fspath(candidata)
            if isinstance(candidata, str) and self.vigilada(candidata):
                self.rutas.append(os.path.abspath(candidata))

    def vigilada(self, ruta: str) -> bool:
        absoluta = os.path.abspath(ruta)
        return os.path.basename(absoluta).startswith(
            NOMBRE_DE_LA_BASE
        ) or self.de_la_base_real(absoluta)

    def fuera(self, rutas: list[str], temporales: list[str]) -> list[str]:
        """Las rutas que no están en una carpeta temporal, o están en una real."""
        temporales = [os.path.realpath(carpeta) for carpeta in temporales]
        malas: list[str] = []
        for ruta in rutas:
            real = os.path.realpath(ruta)
            en_real = self.de_la_base_real(ruta) or self.de_la_base_real(real)
            en_temporal = any(_dentro(real, carpeta) for carpeta in temporales)
            if en_real or not en_temporal:
                malas.append(ruta)
        return malas


VIGILANCIA = Vigilancia()


def carpetas_temporales(config: pytest.Config) -> list[str]:
    """Donde pueden estar las bases de los tests: la carpeta temporal del sistema y la
    de pytest."""
    carpetas = [tempfile.gettempdir()]
    if config.option.basetemp:
        carpetas.append(str(config.option.basetemp))
    return carpetas


@pytest.fixture
def vigilancia() -> Vigilancia:
    """La vigilancia de la base de la web de esta sesión."""
    return VIGILANCIA


@pytest.fixture
def temporales(pytestconfig: pytest.Config) -> list[str]:
    """Las carpetas temporales de la sesión (`carpetas_temporales`)."""
    return carpetas_temporales(pytestconfig)


def pytest_sessionfinish(session: pytest.Session, exitstatus: int) -> None:
    """Falla la sesión si algún test ha tocado una base fuera de lo temporal."""
    fuera = VIGILANCIA.fuera(VIGILANCIA.rutas, carpetas_temporales(session.config))
    if not fuera:
        return
    informe = session.config.pluginmanager.get_plugin("terminalreporter")
    lineas = [
        "Algún test ha tocado una base de récords fuera de la carpeta temporal:",
        *sorted(set(fuera)),
    ]
    if informe is not None:
        informe.ensure_newline()
    for linea in lineas:
        if informe is not None:
            informe.write_line(linea, red=True)
        else:
            print(linea, file=sys.stderr)
    session.exitstatus = pytest.ExitCode.TESTS_FAILED
