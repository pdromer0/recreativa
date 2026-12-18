"""Las reglas no importan Textual ni nada de `recreativa` fuera de `reglas` (T-01)."""

import ast
import importlib.util
from pathlib import Path

import pytest

RAIZ = Path(__file__).resolve().parents[1]
SRC = RAIZ / "src"
REGLAS = SRC / "recreativa" / "reglas"

PERMITIDO = "recreativa.reglas"
"""Dentro de `recreativa`, lo único que pueden importar las reglas."""


def _dentro(modulo: str, paquete: str) -> bool:
    """Si `modulo` es `paquete` o un submódulo suyo (por componentes, no por texto)."""
    return modulo == paquete or modulo.startswith(paquete + ".")


def _prohibido(modulo: str) -> bool:
    if _dentro(modulo, "textual"):
        return True
    return _dentro(modulo, "recreativa") and not _dentro(modulo, PERMITIDO)


def _importados(nodo: ast.Import | ast.ImportFrom, paquete: str) -> list[str]:
    """Los módulos que puede cargar una importación, con las relativas ya resueltas.

    En `from X import a`, `a` puede ser un submódulo: cuentan `X` y `X.a`. Una relativa
    que sale del paquete raíz no se puede resolver: se devuelve como `recreativa`
    seguido de sus puntos, que cuenta como prohibida.
    """
    if isinstance(nodo, ast.Import):
        return [alias.name for alias in nodo.names]
    relativo = "." * nodo.level + (nodo.module or "")
    if nodo.level:
        try:
            base = importlib.util.resolve_name(relativo, paquete)
        except ImportError, ValueError:
            return ["recreativa" + relativo]
    else:
        base = relativo
    return [
        base,
        *(f"{base}.{alias.name}" for alias in nodo.names if alias.name != "*"),
    ]


def importaciones_prohibidas(
    fuente: str, modulo: str, es_paquete: bool = False
) -> list[str]:
    """Los módulos prohibidos que importa la fuente de `modulo` (nombre con puntos).

    `es_paquete` dice si la fuente es el `__init__.py` de `modulo`: entonces las
    importaciones relativas se resuelven respecto a él mismo y no a su padre.
    """
    paquete = modulo if es_paquete else modulo.rpartition(".")[0]
    prohibidos: list[str] = []
    for nodo in ast.walk(ast.parse(fuente)):
        if isinstance(nodo, ast.Import | ast.ImportFrom):
            for importado in _importados(nodo, paquete):
                if _prohibido(importado) and importado not in prohibidos:
                    prohibidos.append(importado)
    return prohibidos


def _modulo(ruta: Path) -> tuple[str, bool]:
    """Nombre con puntos del módulo de un fichero de `src/` y si es un `__init__.py`."""
    partes = ruta.relative_to(SRC).with_suffix("").parts
    if partes[-1] == "__init__":
        return ".".join(partes[:-1]), True
    return ".".join(partes), False


FICHEROS_REGLAS = sorted(REGLAS.rglob("*.py"))


def test_hay_ficheros_de_reglas() -> None:
    nombres = {ruta.name for ruta in FICHEROS_REGLAS}
    assert {"__init__.py", "juego.py"} <= nombres


@pytest.mark.parametrize(
    "ruta", FICHEROS_REGLAS, ids=[str(r.relative_to(REGLAS)) for r in FICHEROS_REGLAS]
)
def test_las_reglas_no_importan_fuera_de_su_capa(ruta: Path) -> None:
    modulo, es_paquete = _modulo(ruta)
    prohibidos = importaciones_prohibidas(
        ruta.read_text(encoding="utf-8"), modulo, es_paquete
    )
    assert prohibidos == [], f"{ruta.relative_to(RAIZ)} importa {prohibidos}"


def test_nombre_de_modulo_de_un_fichero() -> None:
    assert _modulo(REGLAS / "juego.py") == ("recreativa.reglas.juego", False)
    assert _modulo(REGLAS / "__init__.py") == ("recreativa.reglas", True)


@pytest.mark.parametrize(
    "fuente",
    [
        "import textual",
        "from textual.widgets import Static",
        "import recreativa.pantallas.juego",
        "from recreativa.pantallas import Tablero",
        "from ..pantallas import Tablero",
        "from .. import pantallas",
        "import recreativa.app",
        "from recreativa.almacen import Almacen",
        "from ..almacen import Almacen",
        "from .. import app",
        "import recreativa.catalogo",
        "from recreativa import teclas",
        "import recreativa",
        "import recreativa.reglasx",
        "from ... import algo",
        "import random, textual.app",
        "def f():\n    from textual.app import App",
        "if TYPE_CHECKING:\n    from ..app import Recreativa",
    ],
)
def test_detecta_importaciones_prohibidas(fuente: str) -> None:
    assert importaciones_prohibidas(fuente, "recreativa.reglas.x") != []


@pytest.mark.parametrize(
    "fuente",
    [
        "from .juego import Juego",
        "from recreativa.reglas import juego",
        "import random",
        "import recreativa.reglas.juego",
        "from . import juego",
        "from __future__ import annotations",
        "import textualizar",
    ],
)
def test_acepta_importaciones_permitidas(fuente: str) -> None:
    assert importaciones_prohibidas(fuente, "recreativa.reglas.x") == []


@pytest.mark.parametrize(
    ("fuente", "modulo", "es_paquete", "esperados"),
    [
        (
            "from ..pantallas import Tablero",
            "recreativa.reglas.x",
            False,
            [
                "recreativa.pantallas",
                "recreativa.pantallas.Tablero",
            ],
        ),
        (
            "from .. import pantallas",
            "recreativa.reglas.x",
            False,
            [
                "recreativa",
                "recreativa.pantallas",
            ],
        ),
        ("from . import juego", "recreativa.reglas", True, []),
        (
            "from .. import app",
            "recreativa.reglas",
            True,
            [
                "recreativa",
                "recreativa.app",
            ],
        ),
        ("from ... import algo", "recreativa.reglas.x", False, ["recreativa..."]),
        ("from ..pantallas import Tablero", "recreativa.reglas.sub.y", False, []),
    ],
)
def test_resuelve_las_relativas_respecto_al_modulo(
    fuente: str, modulo: str, es_paquete: bool, esperados: list[str]
) -> None:
    assert importaciones_prohibidas(fuente, modulo, es_paquete) == esperados
