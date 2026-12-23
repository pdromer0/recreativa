"""Los ejemplos de `contrato/records.json`, contra el servidor (T-03).

Cada caso se manda a la aplicación tal cual (sus cabeceras y ninguna más) y se compara
la respuesta entera: estado y cuerpo. Los de récords necesitan el almacén de T-04.
"""

import json
from pathlib import Path
from typing import Any

import pytest
from peticion_cruda import crear_web_de_prueba, pedir

from recreativa.servidor.aplicacion import crear_aplicacion

CONTRATO = Path(__file__).resolve().parents[2] / "contrato" / "records.json"

PUERTO = 8765
"""El puerto de las cabeceras de los casos (contrato/README.md)."""

DE_T04 = frozenset({"records-sin-aviso", "records-aviso-base-danada"})
"""Los casos que necesitan el almacén de récords: los pasa T-04, que vacía este
conjunto."""

PREPARABLES = [{"base": "sin-base"}]
"""Las condiciones de partida que este test sabe preparar (el servidor de T-03 no tiene
base de datos)."""


def casos() -> list[dict[str, Any]]:
    with CONTRATO.open(encoding="utf-8") as fichero:
        return json.load(fichero)["casos"]


def pendiente(caso: dict[str, Any]) -> bool:
    """Si el caso se salta: solo los de `DE_T04`."""
    return caso["nombre"] in DE_T04


def test_solo_se_saltan_los_de_t04_y_existen() -> None:
    assert {caso["nombre"] for caso in casos() if pendiente(caso)} == DE_T04


def test_los_nombres_no_se_repiten() -> None:
    nombres = [caso["nombre"] for caso in casos()]
    assert len(nombres) == len(set(nombres))


@pytest.mark.parametrize("caso", casos(), ids=lambda caso: caso["nombre"])
def test_caso_del_contrato(caso: dict[str, Any], tmp_path: Path) -> None:
    if pendiente(caso):
        pytest.skip("necesita el almacén de récords: lo pasa T-04")
    assert caso["condiciones"] in PREPARABLES, "condiciones que aún no se preparan"
    app = crear_aplicacion(crear_web_de_prueba(tmp_path / "web"), PUERTO)
    peticion = caso["peticion"]
    cuerpo = None if peticion["cuerpo"] is None else json.dumps(peticion["cuerpo"])
    respuesta = pedir(
        app,
        peticion["metodo"],
        peticion["ruta"],
        list(peticion["cabeceras"].items()),
        b"" if cuerpo is None else cuerpo.encode(),
    )
    esperada = caso["respuesta"]
    assert (respuesta.estado, respuesta.json()) == (
        esperada["estado"],
        esperada["cuerpo"],
    )
