"""La orden `uv run recreativa-web`: arranca el servidor en `127.0.0.1`.

- Puerto: 8765, u otro con `RECREATIVA_PUERTO`.
- Web construida: `web/dist/client` del repositorio, u otra con `RECREATIVA_WEB`.
- Base de récords: la de `ruta_bd` (`RECREATIVA_BD` la sustituye); se comprueba una
  vez, después de abrir el puerto: si está ocupado, otro servidor la usa y no se toca.
- Sin la web construida o con el puerto ocupado, no arranca: dice en español qué pasa y
  qué hacer, y sale con 1.

El *socket* lo abre esta orden antes de uvicorn: así sabe si el puerto está ocupado sin
carrera y nunca escucha fuera de `127.0.0.1` (diseno.md § Riesgos).
"""

import errno
import os
import re
import socket
import sys
from collections.abc import Callable, Mapping
from pathlib import Path

import uvicorn
from starlette.types import ASGIApp

from recreativa.servidor.aplicacion import INDICE, Web, crear_aplicacion
from recreativa.servidor.bd import Almacen, ruta_bd

HOST = "127.0.0.1"
"""La única dirección en la que escucha el servidor."""

PUERTO_POR_DEFECTO = 8765

PUERTO_HTTP = 80
"""El que el navegador no escribe en `Host` ni en `Origin`."""

WEB_POR_DEFECTO = Path(__file__).resolve().parents[3] / "web" / "dist" / "client"
"""Lo que deja `npm run build` en el repositorio (src/recreativa/servidor/ → raíz)."""


class ErrorDeArranque(Exception):
    """Algo impide arrancar; su texto, en español, dice qué pasa y qué hacer."""


Servir = Callable[[ASGIApp, socket.socket, int], bool]
"""Sirve la aplicación por el *socket* ya abierto hasta que se pare; devuelve si llegó
a arrancar."""


def leer_puerto(entorno: Mapping[str, str]) -> int:
    """El puerto de `RECREATIVA_PUERTO`, o 8765 sin ella.

    El 80 no vale: con él el navegador manda `Host: localhost`, sin puerto, y el
    servidor solo admite `localhost:PUERTO` («Quién puede llamar»).
    """
    valor = entorno.get("RECREATIVA_PUERTO")
    if valor is None:
        return PUERTO_POR_DEFECTO
    if not re.fullmatch(r"[0-9]{1,5}", valor) or not 1 <= int(valor) <= 65535:
        raise ErrorDeArranque(
            f"RECREATIVA_PUERTO vale «{valor}» y tiene que ser un número de puerto "
            "entre 1 y 65535. Cámbiala o quítala para usar el 8765."
        )
    if int(valor) == PUERTO_HTTP:
        raise ErrorDeArranque(
            "RECREATIVA_PUERTO no puede ser 80: el navegador no pone ese puerto en "
            "la dirección y el servidor rechazaría la web. Usa otro o quítala para "
            "usar el 8765."
        )
    return int(valor)


def carpeta_web(entorno: Mapping[str, str]) -> Path:
    """La carpeta de la web construida: la de `RECREATIVA_WEB` o la del repositorio.

    Una `RECREATIVA_WEB` relativa lo es a la carpeta desde la que se arranca.
    """
    valor = entorno.get("RECREATIVA_WEB")
    if valor is None:
        return WEB_POR_DEFECTO
    if not valor:
        raise ErrorDeArranque(
            "RECREATIVA_WEB está vacía: pon la carpeta de la web construida o quítala "
            "para usar web/dist/client."
        )
    return Path(valor).absolute()


def ruta_de_la_base(entorno: Mapping[str, str]) -> Path:
    """La ruta de la base de récords (`ruta_bd`); vacía, no arranca."""
    try:
        return ruta_bd(entorno)
    except ValueError as fallo:
        raise ErrorDeArranque(str(fallo)) from fallo


def comprobar_web(carpeta: Path) -> None:
    """Falla si la carpeta no tiene el `index.html` de la web construida.

    Con la misma regla que al servirlo: un fichero normal dentro de la carpeta.
    """
    if Web(carpeta).fichero(INDICE) is None:
        raise ErrorDeArranque(
            f"No encuentro la web construida en {carpeta} (falta {INDICE}). "
            "Constrúyela con «npm run build» y vuelve a arrancar "
            "«uv run recreativa-web»."
        )


def abrir_puerto(puerto: int) -> socket.socket:
    """Un *socket* que ya escucha en `127.0.0.1:puerto`.

    Con `SO_REUSEADDR`, como uvicorn: en Linux deja volver a arrancar enseguida, pero no
    escuchar en un puerto en el que ya escucha otro.
    """
    abierto = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        abierto.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        abierto.bind((HOST, puerto))
        abierto.listen()
    except OSError as fallo:
        abierto.close()
        if fallo.errno == errno.EADDRINUSE:
            raise ErrorDeArranque(
                f"El puerto {puerto} de {HOST} está ocupado: puede que ya haya un "
                "servidor de recreativa en marcha. Ciérralo o arranca en otro puerto: "
                "«RECREATIVA_PUERTO=OTRO uv run recreativa-web»."
            ) from fallo
        raise ErrorDeArranque(
            f"No se puede abrir el puerto {puerto} de {HOST} ({fallo.strerror}). "
            "Prueba otro puerto con RECREATIVA_PUERTO."
        ) from fallo
    return abierto


def configuracion(app: ASGIApp, puerto: int) -> uvicorn.Config:
    """La configuración de uvicorn: sin cabeceras de *proxy* que cambien el cliente, sin
    la cabecera `Server` y sin WebSocket."""
    return uvicorn.Config(
        app,
        host=HOST,
        port=puerto,
        proxy_headers=False,
        server_header=False,
        ws="none",
    )


def servir(app: ASGIApp, abierto: socket.socket, puerto: int) -> bool:
    """Sirve con uvicorn por el *socket* abierto hasta Ctrl+C.

    Tras parar, uvicorn vuelve a lanzar la señal de Ctrl+C; como `uvicorn.run`, se
    recoge aquí para salir sin traza.
    """
    servidor = uvicorn.Server(configuracion(app, puerto))
    try:
        servidor.run(sockets=[abierto])
    except KeyboardInterrupt:
        pass
    return servidor.started


def arrancar(entorno: Mapping[str, str], servir: Servir = servir) -> int:
    """Comprueba lo necesario, abre el puerto y sirve; devuelve el código de salida."""
    try:
        puerto = leer_puerto(entorno)
        web = carpeta_web(entorno)
        base = ruta_de_la_base(entorno)
        comprobar_web(web)
        abierto = abrir_puerto(puerto)
    except ErrorDeArranque as fallo:
        print(f"recreativa-web: {fallo}", file=sys.stderr)
        return 1
    with abierto:
        almacen = Almacen.abrir(base)
        if almacen.aviso is not None:
            print(f"recreativa-web: {almacen.aviso}.", file=sys.stderr)
        print(f"recreativa: http://localhost:{puerto} (Ctrl+C para parar)", flush=True)
        arranco = servir(crear_aplicacion(web, puerto, almacen), abierto, puerto)
    return 0 if arranco else 1


def main() -> None:
    """El punto de entrada de `recreativa-web` (`[project.scripts]`)."""
    sys.exit(arrancar(os.environ))
