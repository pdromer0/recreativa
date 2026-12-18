"""Fixtures comunes de los tests."""

from pathlib import Path

import pytest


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
