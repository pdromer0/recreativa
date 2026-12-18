"""Fixtures comunes de los tests."""

import os
import shutil
import tempfile
from pathlib import Path

import pytest

_CARPETA_DE_LA_SESION: Path | None = None
"""Carpeta temporal de la red de seguridad de `pytest_configure`."""


def pytest_configure(config: pytest.Config) -> None:
    """Red de seguridad: antes de importar ningún módulo de tests, la ruta de récords
    ya es temporal, así que ni una ruta calculada al importar sería la real."""
    global _CARPETA_DE_LA_SESION
    _CARPETA_DE_LA_SESION = Path(tempfile.mkdtemp(prefix="recreativa-records-"))
    os.environ["RECREATIVA_RECORDS"] = str(_CARPETA_DE_LA_SESION / "records.json")


def pytest_unconfigure(config: pytest.Config) -> None:
    if _CARPETA_DE_LA_SESION is not None:
        shutil.rmtree(_CARPETA_DE_LA_SESION, ignore_errors=True)


@pytest.fixture(autouse=True)
def records_aislados(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
    tmp_path_factory: pytest.TempPathFactory,
) -> None:
    """Ningún test toca los récords reales (hito-1.md#récords, «Aislamiento»).

    `RECREATIVA_RECORDS` apunta al fichero `tmp_path / "records.json"` (no a una
    carpeta), y `XDG_DATA_HOME` y `HOME`, a carpetas temporales propias dentro de la
    carpeta temporal de pytest, fuera de `tmp_path` para no ensuciarla.
    """
    monkeypatch.setenv("RECREATIVA_RECORDS", str(tmp_path / "records.json"))
    monkeypatch.setenv("XDG_DATA_HOME", str(tmp_path_factory.mktemp("xdg")))
    monkeypatch.setenv("HOME", str(tmp_path_factory.mktemp("home")))
