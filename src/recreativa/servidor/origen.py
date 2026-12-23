"""Quién puede llamar al servidor (diseno.md § Contrato de la API, «Quién puede
llamar»).

Se comprueba en toda petición HTTP, también la de un fichero de la web, antes de buscar
su ruta, y en este orden; el primer fallo responde:

1. `Host`: `localhost:PUERTO` o `127.0.0.1:PUERTO`.
2. `Origin`: obligatoria y local en un `POST`; en otro método, local si llega.
3. `Sec-Fetch-Site`: `same-origin` o `none`, si llega.
4. `Content-Type` de un `POST`: `application/json`, solo o con `charset=utf-8`.

Las comparaciones son exactas y una cabecera comprobada que llega repetida se rechaza:
no se elige una de las dos. El servidor no contesta a CORS: nada añade
`Access-Control-Allow-Origin`.
"""

from collections.abc import Sequence
from typing import Final

from starlette.datastructures import MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from recreativa.servidor.respuestas import SIN_CACHE, de_la_api, error

ORIGEN_NO_PERMITIDO: Final = "origen-no-permitido"
TIPO_NO_VALIDO: Final = "tipo-no-valido"

ESTADOS: Final = {ORIGEN_NO_PERMITIDO: 403, TIPO_NO_VALIDO: 415}
"""El estado de cada rechazo."""

SITIOS_ADMITIDOS: Final = frozenset({"same-origin", "none"})
"""Los valores de `Sec-Fetch-Site` que se admiten."""


def hosts_locales(puerto: int) -> frozenset[str]:
    """Los `Host` admitidos con ese puerto."""
    return frozenset({f"localhost:{puerto}", f"127.0.0.1:{puerto}"})


def origenes_locales(puerto: int) -> frozenset[str]:
    """Los `Origin` admitidos con ese puerto."""
    return frozenset(f"http://{host}" for host in hosts_locales(puerto))


def tipo_json(valor: str) -> bool:
    """Si un `Content-Type` es `application/json`, solo o con `charset=utf-8`.

    El tipo y el valor del `charset` no distinguen mayúsculas y se admiten espacios
    alrededor del `;` y del `=`. Cualquier otro parámetro, otro `charset`, un `;` suelto
    o el valor entre comillas no valen.
    """
    tipo, *parametros = (parte.strip() for parte in valor.split(";"))
    if tipo.lower() != "application/json":
        return False
    if not parametros:
        return True
    if len(parametros) != 1:
        return False
    nombre, igual, charset = parametros[0].partition("=")
    return (
        igual == "="
        and nombre.strip().lower() == "charset"
        and charset.strip().lower() == "utf-8"
    )


def _valores(cabeceras: Sequence[tuple[str, str]], nombre: str) -> list[str]:
    """Todos los valores de una cabecera, en su orden (los nombres sin mayúsculas)."""
    return [valor for clave, valor in cabeceras if clave.lower() == nombre]


def _uno_de(valores: list[str], admitidos: frozenset[str]) -> bool:
    """Si llega exactamente un valor y es uno de los admitidos."""
    return len(valores) == 1 and valores[0] in admitidos


def comprobar(
    metodo: str, cabeceras: Sequence[tuple[str, str]], puerto: int
) -> str | None:
    """El código del primer rechazo de una petición, o `None` si se admite."""
    if not _uno_de(_valores(cabeceras, "host"), hosts_locales(puerto)):
        return ORIGEN_NO_PERMITIDO
    origen = _valores(cabeceras, "origin")
    if (metodo == "POST" or origen) and not _uno_de(origen, origenes_locales(puerto)):
        return ORIGEN_NO_PERMITIDO
    sitio = _valores(cabeceras, "sec-fetch-site")
    if sitio and not _uno_de(sitio, SITIOS_ADMITIDOS):
        return ORIGEN_NO_PERMITIDO
    if metodo == "POST":
        tipo = _valores(cabeceras, "content-type")
        if len(tipo) != 1 or not tipo_json(tipo[0]):
            return TIPO_NO_VALIDO
    return None


class ComprobacionDeOrigen:
    """*Middleware* ASGI que aplica `comprobar` a toda petición HTTP antes de su ruta.

    Además pone `Cache-Control: no-store` en toda respuesta de `/api/…`, aunque su ruta
    traiga otro. Lo que no es HTTP (el `lifespan`) pasa sin tocar.
    """

    def __init__(self, app: ASGIApp, puerto: int) -> None:
        self.app = app
        self.puerto = puerto

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        cabeceras = [
            (clave.decode("latin-1"), valor.decode("latin-1"))
            for clave, valor in scope["headers"]
        ]
        rechazo = comprobar(scope["method"], cabeceras, self.puerto)
        if rechazo is not None:
            await error(ESTADOS[rechazo], rechazo)(scope, receive, send)
            return
        if not de_la_api(scope["path"]):
            await self.app(scope, receive, send)
            return

        async def enviar_sin_cache(mensaje: Message) -> None:
            if mensaje["type"] == "http.response.start":
                mensaje.setdefault("headers", [])  # ASGI deja no mandarlas
                salida = MutableHeaders(scope=mensaje)
                for clave, valor in SIN_CACHE.items():
                    salida[clave] = valor
            await send(mensaje)

        await self.app(scope, receive, enviar_sin_cache)
