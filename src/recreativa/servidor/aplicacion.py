"""La aplicación Starlette del servidor: la web construida y los 404 de la API.

Rutas (diseno.md § Contrato de la API, «Lo demás»):

- `/api` y todo `/api/…` que no tenga ruta propia, con cualquier método:
  `404 {"error": "no-existe"}`, nunca la página de la web.
- Fuera de `/api/`, un `GET` da el fichero de la carpeta de la web si existe y, si no,
  su `index.html` con `200`; otro método, `405 {"error": "metodo-no-permitido"}`.

Las tres rutas son *endpoints* ASGI: una función solo admitiría `GET` y `HEAD`, y otro
método daría el 405 en texto de Starlette. Las rutas de récords (`records.py`) van antes
del comodín de `/api` y, como él, admiten cualquier método y dan su 405 ellas mismas: el
enrutado de Starlette prefiere una coincidencia completa posterior a una parcial.
"""

import os
import stat
from pathlib import Path

from starlette.applications import Starlette
from starlette.middleware import Middleware
from starlette.responses import FileResponse, PlainTextResponse, Response
from starlette.routing import Route
from starlette.types import Receive, Scope, Send

from recreativa.servidor.bd import Almacen, ruta_bd
from recreativa.servidor.origen import ComprobacionDeOrigen
from recreativa.servidor.records import GuardarMarca, Records
from recreativa.servidor.respuestas import error

INDICE = "index.html"
"""La página de la web, que vale para cualquier ruta (modo SPA de React Router)."""

REVALIDAR = {"Cache-Control": "no-cache"}
"""La cabecera del `index.html`: el navegador lo revalida tras cada `npm run build` (los
demás ficheros llevan su huella en el nombre)."""

SIN_WEB = "La web no está construida: ejecuta npm run build y recarga."
"""El texto del 503 si el `index.html` ha desaparecido con el servidor en marcha."""


class NoExiste:
    """Cualquier ruta de `/api` sin ruta propia, con cualquier método."""

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        await error(404, "no-existe")(scope, receive, send)


class Web:
    """Los ficheros de la web construida y, para cualquier otra ruta, el índice."""

    def __init__(self, carpeta: Path) -> None:
        self.carpeta = carpeta.resolve()

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["method"] != "GET":
            respuesta = error(405, "metodo-no-permitido")
        else:
            respuesta = self.responder(scope["path_params"]["ruta"])
        await respuesta(scope, receive, send)

    def responder(self, ruta: str) -> Response:
        """El fichero de esa ruta (sin la `/` del principio) o el `index.html`."""
        encontrado = self.fichero(ruta) or self.fichero(INDICE)
        if encontrado is None:
            return PlainTextResponse(SIN_WEB, status_code=503)
        camino, estado = encontrado
        cabeceras = REVALIDAR if camino == self.carpeta / INDICE else None
        return FileResponse(camino, stat_result=estado, headers=cabeceras)

    def fichero(self, ruta: str) -> tuple[Path, os.stat_result] | None:
        """El fichero normal de la ruta dentro de la carpeta, con su `stat`, o `None`.

        La ruta se resuelve (`..`, enlaces simbólicos) y tiene que quedar dentro de la
        carpeta: nada de fuera se sirve. Una ruta que no se puede resolver (un byte
        nulo, un nombre demasiado largo) cuenta como que no existe.
        """
        try:
            camino = (self.carpeta / ruta).resolve()
            if not camino.is_relative_to(self.carpeta):
                return None
            estado = camino.stat()
        except OSError, ValueError, RuntimeError:
            return None
        if not stat.S_ISREG(estado.st_mode):
            return None
        return camino, estado


def crear_aplicacion(
    web: Path, puerto: int, almacen: Almacen | None = None
) -> Starlette:
    """La aplicación que sirve la web de la carpeta `web`, comprueba el origen con
    `puerto` y guarda los récords en `almacen`.

    Sin `almacen`, abre (y comprueba) la base de `ruta_bd` con el entorno del proceso.
    """
    if almacen is None:
        almacen = Almacen.abrir(ruta_bd(os.environ))
    no_existe = NoExiste()
    return Starlette(
        routes=[
            Route("/api/records", Records(almacen)),
            Route("/api/records/{juego}", GuardarMarca(almacen)),
            Route("/api", no_existe),
            Route("/api/{resto:path}", no_existe),
            Route("/{ruta:path}", Web(web)),
        ],
        middleware=[Middleware(ComprobacionDeOrigen, puerto=puerto)],
    )
