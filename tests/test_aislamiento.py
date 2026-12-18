"""Ningún test escribe en los récords reales (T-02, hito-1.md#récords).

El fixture `autouse` de `tests/conftest.py` se aplica a todos los tests, también a
estos, que no lo piden.
"""

import ast
import os
import tempfile
from datetime import date
from pathlib import Path

import pytest

from recreativa.almacen import Almacen, ruta

RUTA_AL_IMPORTAR = ruta()
"""La ruta que vería un módulo que la calculara al importarse, antes de los fixtures."""


def _dentro(ruta_hija: Path, carpeta: Path) -> bool:
    return ruta_hija.resolve().is_relative_to(carpeta.resolve())


def test_una_ruta_calculada_al_importar_tampoco_es_la_real() -> None:
    """La red de seguridad de `pytest_configure` (`tests/conftest.py`)."""
    assert _dentro(RUTA_AL_IMPORTAR, Path(tempfile.gettempdir()))
    assert RUTA_AL_IMPORTAR.parent.name.startswith("recreativa-records-")
    assert RUTA_AL_IMPORTAR.name == "records.json"


def test_ruta_es_el_fichero_de_tmp_path(tmp_path: Path) -> None:
    assert os.environ["RECREATIVA_RECORDS"] == str(tmp_path / "records.json")
    assert ruta() == tmp_path / "records.json"
    assert not ruta().is_dir()


def test_el_almacen_por_defecto_usa_tmp_path(tmp_path: Path) -> None:
    almacen = Almacen(catalogo=())
    assert almacen.cargar() is None
    assert almacen.guardar_marca("prueba", 3, date(2026, 1, 2), False) == (1, None)
    assert (tmp_path / "records.json").exists()


def test_home_y_xdg_estan_en_la_carpeta_temporal_de_pytest(
    tmp_path: Path, tmp_path_factory: pytest.TempPathFactory
) -> None:
    base = tmp_path_factory.getbasetemp()
    home = Path(os.environ["HOME"])
    xdg = Path(os.environ["XDG_DATA_HOME"])
    for carpeta in (home, xdg, Path.home()):
        assert carpeta.is_dir()
        assert _dentro(carpeta, base), carpeta
    assert _dentro(tmp_path, base)


def test_ningun_test_deshace_el_fixture_con_undo() -> None:
    """`monkeypatch.undo()` deshace también el fixture `autouse`: la ruta volvería a ser
    la real. Dentro de un test se usa `monkeypatch.context()`."""
    tests = Path(__file__).parent
    usan = [
        str(fichero.relative_to(tests))
        for fichero in sorted(tests.rglob("*.py"))
        if _llama_a_undo(fichero.read_text(encoding="utf-8"))
    ]
    assert usan == []


def _llama_a_undo(fuente: str) -> bool:
    return any(
        isinstance(nodo, ast.Call)
        and isinstance(nodo.func, ast.Attribute)
        and nodo.func.attr == "undo"
        for nodo in ast.walk(ast.parse(fuente))
    )


@pytest.mark.parametrize(
    ("fuente", "llama"),
    [
        ("monkeypatch.undo()", True),
        ("def f(m):\n    m.undo()", True),
        ('"""monkeypatch.undo() en un texto"""', False),
        ("monkeypatch.context()", False),
    ],
)
def test_detecta_las_llamadas_a_undo(fuente: str, llama: bool) -> None:
    assert _llama_a_undo(fuente) is llama


def test_sin_la_variable_la_ruta_sigue_en_la_carpeta_temporal(
    monkeypatch: pytest.MonkeyPatch, tmp_path_factory: pytest.TempPathFactory
) -> None:
    base = tmp_path_factory.getbasetemp()
    monkeypatch.delenv("RECREATIVA_RECORDS")
    assert _dentro(ruta(), base)
    monkeypatch.delenv("XDG_DATA_HOME")
    assert _dentro(ruta(), base)
