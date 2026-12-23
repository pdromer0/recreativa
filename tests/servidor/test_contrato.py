"""Los ejemplos de `contrato/records.json`, contra el servidor (T-03 y T-04).

Cada caso prepara sus condiciones de partida (la base, la hora del servidor y si falla
la escritura) en una carpeta temporal, se manda a la aplicación tal cual (sus cabeceras
y ninguna más) y se compara la respuesta entera: estado y cuerpo. Ningún caso se salta.
"""

import json
from datetime import datetime
from pathlib import Path
from typing import Any

import pytest
from base_de_prueba import crear_base, hacer_fallar_la_escritura
from peticion_cruda import crear_web_de_prueba, pedir

from recreativa.servidor.aplicacion import crear_aplicacion
from recreativa.servidor.bd import Almacen

CONTRATO = Path(__file__).resolve().parents[2] / "contrato" / "records.json"

PUERTO = 8765
"""El puerto de las cabeceras de los casos (contrato/README.md)."""

BASES = frozenset({"sin-base", "con-marcas", "danada", "ilegible"})
"""Los estados de la base que se saben preparar (contrato/README.md)."""

CONDICIONES = frozenset({"base", "marcas", "falla_escritura", "fecha_hora"})

HORA_POR_DEFECTO = datetime(2026, 12, 23, 12, 0, 0)
"""La hora del servidor si el caso no la da: entonces no cambia la respuesta."""


def casos() -> list[dict[str, Any]]:
    with CONTRATO.open(encoding="utf-8") as fichero:
        return json.load(fichero)["casos"]


def test_los_nombres_no_se_repiten() -> None:
    nombres = [caso["nombre"] for caso in casos()]
    assert len(nombres) == len(set(nombres))


@pytest.mark.parametrize("caso", casos(), ids=lambda caso: caso["nombre"])
def test_las_condiciones_son_las_del_readme(caso: dict[str, Any]) -> None:
    condiciones = caso["condiciones"]
    assert set(condiciones) <= CONDICIONES
    assert condiciones["base"] in BASES
    assert ("marcas" in condiciones) == (condiciones["base"] == "con-marcas")
    assert condiciones.get("falla_escritura", True) is True
    if "fecha_hora" in condiciones:
        datetime.strptime(condiciones["fecha_hora"], "%Y-%m-%dT%H:%M:%S")


def preparar(condiciones: dict[str, Any], carpeta: Path) -> Almacen:
    """La base en el estado de partida del caso y el almacén que la ha comprobado."""
    carpeta.mkdir()
    ruta = carpeta / "records.sqlite3"
    base = condiciones["base"]
    if base == "con-marcas":
        crear_base(
            ruta,
            [
                (juego, marca["marca"], marca["fecha"])
                for juego, marcas in condiciones["marcas"].items()
                for marca in marcas
            ],
        )
    elif base == "danada":
        ruta.write_bytes(b"esto no es una base de datos\n")
    elif base == "ilegible":
        ruta.mkdir()
    hora = condiciones.get("fecha_hora")
    ahora = HORA_POR_DEFECTO if hora is None else datetime.fromisoformat(hora)
    almacen = Almacen.abrir(ruta, lambda: ahora)
    if condiciones.get("falla_escritura"):
        hacer_fallar_la_escritura(ruta)
    return almacen


@pytest.mark.parametrize("caso", casos(), ids=lambda caso: caso["nombre"])
def test_caso_del_contrato(caso: dict[str, Any], tmp_path: Path) -> None:
    almacen = preparar(caso["condiciones"], tmp_path / "datos")
    app = crear_aplicacion(crear_web_de_prueba(tmp_path / "web"), PUERTO, almacen)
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


def test_hay_un_caso_por_cada_respuesta_de_records() -> None:
    """«Hay al menos un caso por respuesta» (diseno.md § Contrato de la API): las de
    `/api/records` y `/api/records/{juego}`, contadas aquí a partir de los casos."""
    vistas: set[str] = set()
    for caso in casos():
        peticion, respuesta = caso["peticion"], caso["respuesta"]
        if not peticion["ruta"].startswith("/api/records"):
            continue
        cuerpo = respuesta["cuerpo"]
        if respuesta["estado"] == 200 and "juegos" in cuerpo:
            con_marcas = any(juego["marcas"] for juego in cuerpo["juegos"])
            vistas.add("tablas-con-marcas" if con_marcas else "tablas-vacias")
            if cuerpo["aviso"] is not None:
                vistas.add(f"aviso:{cuerpo['aviso'].split(':')[0].split('.')[0]}")
        elif respuesta["estado"] == 200:
            vistas.add("entra" if cuerpo["puesto"] is not None else "no-entra")
        else:
            vistas.add(
                f"{respuesta['estado']}:{cuerpo.get('mensaje', cuerpo['error'])}"
            )
    assert vistas >= {
        "tablas-vacias",
        "tablas-con-marcas",
        "aviso:La base de récords estaba dañada",
        "aviso:No se pueden leer los récords",
        "entra",
        "no-entra",
        "400:marca-no-valida",
        "404:juego-desconocido",
        "403:origen-no-permitido",
        "405:metodo-no-permitido",
        "415:tipo-no-valido",
        "503:No se ha podido guardar la marca",
        "503:Las marcas de esta sesión no se guardarán",
    }
