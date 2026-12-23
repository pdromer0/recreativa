"""Las respuestas de error del servidor, con la forma del contrato.

Los errores son siempre `{"error": "codigo"}` en JSON (diseno.md § Contrato de la API) y
llevan `Cache-Control: no-store`, estén o no bajo `/api/`.
"""

from starlette.responses import JSONResponse

SIN_CACHE = {"Cache-Control": "no-store"}
"""La cabecera que lleva toda respuesta de `/api/…` y todo error JSON."""


def de_la_api(ruta: str) -> bool:
    """Si la ruta es de la API: `/api` o cualquiera bajo `/api/` (no `/apix`)."""
    return ruta == "/api" or ruta.startswith("/api/")


def error(estado: int, codigo: str) -> JSONResponse:
    """La respuesta `{"error": codigo}` con ese estado y sin caché."""
    return JSONResponse({"error": codigo}, status_code=estado, headers=SIN_CACHE)
