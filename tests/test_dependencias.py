"""Las dependencias directas son exactamente las del ADR 0001 (T-01).

La lista va escrita aquí y no se lee de `docs/diseno.md`, que es texto para personas.
Una tarea que añada una dependencia cambia esta lista, y se ve en el PR.
"""

import builtins
import io
import re
import tomllib
from pathlib import Path
from typing import Any

import pytest

PYPROJECT = Path(__file__).resolve().parents[1] / "pyproject.toml"

EJECUCION = frozenset({"textual"})
"""De ejecución (ADR 0001)."""

DESARROLLO = frozenset(
    {"pytest", "pytest-timeout", "ruff", "pyright", "pre-commit", "pytest-asyncio"}
)
"""De desarrollo (ADR 0001): las de la plantilla `python-uv` y `pytest-asyncio`."""


def normalizar(requisito: str) -> str:
    """Nombre de un requisito, sin versión, extras ni marcadores y normalizado."""
    nombre = re.match(r"\s*([A-Za-z0-9][A-Za-z0-9._-]*)", requisito)
    if nombre is None:
        raise ValueError(f"requisito sin nombre: {requisito!r}")
    return re.sub(r"[-_.]+", "-", nombre.group(1)).lower()


def declaradas(pyproject: Path) -> tuple[set[str], set[str]]:
    """Las dependencias de ejecución y de desarrollo de un `pyproject.toml`.

    De ejecución: `[project] dependencies` y, si las hubiera, las opcionales. De
    desarrollo: todos los grupos de `[dependency-groups]` (un `include-group` no es una
    dependencia) y, si las hubiera, las `dev-dependencies` antiguas de `[tool.uv]`.
    """
    with pyproject.open("rb") as fichero:
        datos: dict[str, Any] = tomllib.load(fichero)
    proyecto = datos.get("project", {})
    ejecucion = {normalizar(r) for r in proyecto.get("dependencies", [])}
    for extra in proyecto.get("optional-dependencies", {}).values():
        ejecucion |= {normalizar(r) for r in extra}
    grupos = [*datos.get("dependency-groups", {}).values()]
    grupos.append(datos.get("tool", {}).get("uv", {}).get("dev-dependencies", []))
    desarrollo = {
        normalizar(r) for grupo in grupos for r in grupo if isinstance(r, str)
    }
    return ejecucion, desarrollo


def diferencias(pyproject: Path) -> list[str]:
    """Lo que sobra o falta en `pyproject` respecto a las listas permitidas."""
    ejecucion, desarrollo = declaradas(pyproject)
    errores: list[str] = []
    for tipo, tiene, permitidas in (
        ("ejecución", ejecucion, EJECUCION),
        ("desarrollo", desarrollo, DESARROLLO),
    ):
        errores += [f"sobra de {tipo}: {n}" for n in sorted(tiene - permitidas)]
        errores += [f"falta de {tipo}: {n}" for n in sorted(permitidas - tiene)]
    return errores


def test_las_dependencias_son_las_del_adr() -> None:
    assert diferencias(PYPROJECT) == []


@pytest.mark.parametrize(
    ("requisito", "nombre"),
    [
        ("textual>=8.2.8,<9", "textual"),
        ("pyright[nodejs]>=1.1.414", "pyright"),
        ("pytest-asyncio>=1.5.0,<2", "pytest-asyncio"),
        ("Pytest_Asyncio>=1", "pytest-asyncio"),
        ("pre-commit>=4.7.0", "pre-commit"),
        ("ruff ; python_version >= '3.14'", "ruff"),
        ("pytest.timeout==2.4.0", "pytest-timeout"),
    ],
)
def test_normaliza_el_nombre(requisito: str, nombre: str) -> None:
    assert normalizar(requisito) == nombre


PYPROJECT_BUENO = """
[project]
name = "x"
dependencies = ["Textual>=8"]

[dependency-groups]
dev = ["pytest>=9", "pytest_timeout", "ruff", "pyright[nodejs]", "pre-commit"]
test = ["pytest-asyncio<2", {include-group = "dev"}]
"""


def _escribir(tmp_path: Path, texto: str) -> Path:
    ruta = tmp_path / "pyproject.toml"
    ruta.write_text(texto, encoding="utf-8")
    return ruta


def test_un_pyproject_con_las_permitidas_pasa(tmp_path: Path) -> None:
    assert diferencias(_escribir(tmp_path, PYPROJECT_BUENO)) == []


@pytest.mark.parametrize(
    ("cambio", "esperado"),
    [
        (
            ('"Textual>=8"', '"Textual>=8", "requests"'),
            ["sobra de ejecución: requests"],
        ),
        (('"Textual>=8"', ""), ["falta de ejecución: textual"]),
        (('"ruff", ', ""), ["falta de desarrollo: ruff"]),
        (('"ruff"', '"ruff", "black"'), ["sobra de desarrollo: black"]),
        (
            ('"pytest>=9"', '"pytest>=9", "Black[jupyter]"'),
            ["sobra de desarrollo: black"],
        ),
        (
            ('"pytest-asyncio<2"', '"pytest-asyncio<2", "textual"'),
            ["sobra de desarrollo: textual"],
        ),
        (
            (
                "[dependency-groups]",
                '[project.optional-dependencies]\nweb = ["flask"]\n\n'
                "[dependency-groups]",
            ),
            ["sobra de ejecución: flask"],
        ),
        (
            (
                "[dependency-groups]",
                '[tool.uv]\ndev-dependencies = ["black"]\n\n[dependency-groups]',
            ),
            ["sobra de desarrollo: black"],
        ),
    ],
)
def test_detecta_lo_que_sobra_o_falta(
    tmp_path: Path, cambio: tuple[str, str], esperado: list[str]
) -> None:
    antes, despues = cambio
    assert antes in PYPROJECT_BUENO
    ruta = _escribir(tmp_path, PYPROJECT_BUENO.replace(antes, despues, 1))
    assert diferencias(ruta) == esperado


def test_no_lee_diseno(monkeypatch: pytest.MonkeyPatch) -> None:
    abiertos: list[Path] = []
    original = io.open

    def espia(fichero: Any, *args: Any, **kwargs: Any) -> Any:
        abiertos.append(Path(fichero).resolve())
        return original(fichero, *args, **kwargs)

    monkeypatch.setattr(io, "open", espia)
    monkeypatch.setattr(builtins, "open", espia)
    assert diferencias(PYPROJECT) == []
    assert abiertos == [PYPROJECT]
