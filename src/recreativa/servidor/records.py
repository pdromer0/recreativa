"""Las dos rutas de récords (diseno.md § Contrato de la API).

- `GET /api/records`: las tablas de los cuatro juegos y el aviso del arranque.
- `POST /api/records/{juego}`: guarda una marca y da su puesto.

Son *endpoints* ASGI que admiten cualquier método y dan ellos el `405`: si no, el
comodín de `/api` se quedaría la petición con un `404` (anexo de T-03). Al llegar aquí,
las cabeceras ya están comprobadas y el `no-store` lo pone el *middleware*.

En `/api/records/{juego}` se comprueba primero el método, después el juego y por último
el cuerpo.
"""

import json
from typing import Any, Final

from starlette.requests import ClientDisconnect, Request
from starlette.responses import JSONResponse, Response
from starlette.types import Receive, Scope, Send

from recreativa.servidor.bd import (
    JUEGOS,
    MARCA_MAXIMA,
    MARCA_MINIMA,
    Almacen,
    NoGuardado,
)
from recreativa.servidor.respuestas import SIN_CACHE, error

LIMITE_DEL_CUERPO: Final = 1024
"""Bytes que puede tener el cuerpo de un `POST`; `{"marca": 999999}` ocupa 17."""


class _NoValida(ValueError):
    """El cuerpo no es `{"marca": N}`."""


def _sin_repetidas(pares: list[tuple[str, Any]]) -> dict[str, Any]:
    """Un objeto JSON sin claves repetidas (no se elige una de las dos)."""
    objeto = dict(pares)
    if len(objeto) != len(pares):
        raise _NoValida
    return objeto


def _sin_constantes(nombre: str) -> Any:
    """`NaN`, `Infinity` y `-Infinity` no son JSON."""
    raise _NoValida(nombre)


def leer_marca(cuerpo: bytes) -> int | None:
    """La marca de un cuerpo `{"marca": N}` en UTF-8, o `None` si no vale.

    Vale un objeto con esa única clave y un entero de 1 a 999 999: ni `true` ni `3.0`.
    """
    try:
        datos = json.loads(
            cuerpo.decode("utf-8"),
            object_pairs_hook=_sin_repetidas,
            parse_constant=_sin_constantes,
        )
    except ValueError, RecursionError:  # también UnicodeDecodeError y _NoValida
        return None
    if not isinstance(datos, dict) or set(datos) != {"marca"}:
        return None
    marca = datos["marca"]
    if type(marca) is not int or not MARCA_MINIMA <= marca <= MARCA_MAXIMA:
        return None
    return marca


async def leer_cuerpo(peticion: Request) -> bytes | None:
    """El cuerpo de la petición, o `None` si pasa de `LIMITE_DEL_CUERPO` o el cliente
    se va antes de mandarlo entero (entonces no se guarda nada)."""
    cuerpo = b""
    try:
        async for trozo in peticion.stream():
            cuerpo += trozo
            if len(cuerpo) > LIMITE_DEL_CUERPO:
                return None
    except ClientDisconnect:
        return None
    return cuerpo


class Records:
    """`/api/records`: con `GET`, las tablas; con otro método, `405`."""

    def __init__(self, almacen: Almacen) -> None:
        self.almacen = almacen

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["method"] != "GET":
            respuesta = error(405, "metodo-no-permitido")
        else:
            respuesta = JSONResponse(self.contenido(), headers=SIN_CACHE)
        await respuesta(scope, receive, send)

    def contenido(self) -> dict[str, Any]:
        """El cuerpo de la respuesta del `GET`."""
        return {
            "juegos": [
                {
                    "id": juego,
                    "marcas": [
                        {"marca": fila.marca, "fecha": fila.fecha} for fila in tabla
                    ],
                }
                for juego, tabla in self.almacen.tablas().items()
            ],
            "aviso": self.almacen.aviso,
        }


class GuardarMarca:
    """`/api/records/{juego}`: con `POST`, guarda la marca; con otro método, `405`."""

    def __init__(self, almacen: Almacen) -> None:
        self.almacen = almacen

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        respuesta = await self.responder(Request(scope, receive))
        await respuesta(scope, receive, send)

    async def responder(self, peticion: Request) -> Response:
        if peticion.method != "POST":
            return error(405, "metodo-no-permitido")
        juego = peticion.path_params["juego"]
        if juego not in JUEGOS:
            return error(404, "juego-desconocido")
        cuerpo = await leer_cuerpo(peticion)
        marca = None if cuerpo is None else leer_marca(cuerpo)
        if marca is None:
            return error(400, "marca-no-valida")
        try:
            puesto = self.almacen.guardar(juego, marca)
        except NoGuardado as fallo:
            return JSONResponse(
                {"error": "no-guardado", "mensaje": fallo.mensaje},
                status_code=503,
                headers=SIN_CACHE,
            )
        return JSONResponse({"puesto": puesto}, headers=SIN_CACHE)
