"""Ayudas de los tests del servidor: la web de prueba y peticiones ASGI a mano.

`TestClient` (httpx) vuelve a poner `Host` si falta y normaliza los `..` de la ruta.
Para mandar exactamente unas cabeceras (sin `Host`, o repetidas) o una ruta tal cual, se
llama a la aplicación con un `scope` HTTP propio.
"""

import asyncio
import json
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from starlette.types import ASGIApp, Message

INDICE_DE_PRUEBA = "<!doctype html><title>Web de prueba</title>"
"""El `index.html` de la carpeta de la web de prueba."""

FICHERO_DE_PRUEBA = "assets/prueba.js"
"""Un fichero de la carpeta de la web de prueba, en una subcarpeta."""

CONTENIDO_DE_PRUEBA = "console.log('prueba');\n"
"""El contenido de `FICHERO_DE_PRUEBA`."""


def crear_web_de_prueba(carpeta: Path) -> Path:
    """Una carpeta de web construida de prueba, con `index.html` y un fichero."""
    carpeta.mkdir(parents=True, exist_ok=True)
    (carpeta / "index.html").write_text(INDICE_DE_PRUEBA, encoding="utf-8")
    fichero = carpeta / FICHERO_DE_PRUEBA
    fichero.parent.mkdir(parents=True, exist_ok=True)
    fichero.write_text(CONTENIDO_DE_PRUEBA, encoding="utf-8")
    return carpeta


@dataclass
class Respuesta:
    """Lo que la aplicación ha enviado."""

    estado: int = 0
    cabeceras: list[tuple[str, str]] = field(default_factory=list)
    cuerpo: bytes = b""

    def cabecera(self, nombre: str) -> list[str]:
        """Todos los valores de una cabecera de la respuesta."""
        return [valor for clave, valor in self.cabeceras if clave == nombre.lower()]

    def json(self) -> Any:
        return json.loads(self.cuerpo)


def pedir(
    app: ASGIApp,
    metodo: str,
    ruta: str,
    cabeceras: list[tuple[str, str]],
    cuerpo: bytes = b"",
    version: str = "1.1",
) -> Respuesta:
    """Llama a la aplicación con esa petición exacta y devuelve su respuesta.

    `ruta` va tal cual a `scope["path"]`, como la deja uvicorn (ya decodificada y sin
    normalizar). Las cabeceras van en su orden, sin añadir ninguna.
    """
    scope: dict[str, Any] = {
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": version,
        "method": metodo,
        "scheme": "http",
        "path": ruta,
        "raw_path": ruta.encode("utf-8", "surrogateescape"),
        "root_path": "",
        "query_string": b"",
        "headers": [
            (clave.lower().encode("latin-1"), valor.encode("latin-1"))
            for clave, valor in cabeceras
        ],
        "client": ("127.0.0.1", 50000),
        "server": ("127.0.0.1", 8765),
    }
    respuesta = Respuesta()
    pendiente = [{"type": "http.request", "body": cuerpo, "more_body": False}]

    async def recibir() -> Message:
        if pendiente:
            return pendiente.pop()
        # El cliente sigue conectado: quien espera un `http.disconnect` (los ficheros
        # de Starlette lo escuchan mientras envían) espera hasta que lo cancelan.
        await asyncio.Event().wait()
        return {"type": "http.disconnect"}

    async def enviar(mensaje: Message) -> None:
        if mensaje["type"] == "http.response.start":
            respuesta.estado = mensaje["status"]
            respuesta.cabeceras = [
                (clave.decode("latin-1").lower(), valor.decode("latin-1"))
                for clave, valor in mensaje.get("headers", [])
            ]
        elif mensaje["type"] == "http.response.body":
            respuesta.cuerpo += mensaje.get("body", b"")

    asyncio.run(app(scope, recibir, enviar))  # type: ignore[arg-type]
    return respuesta
