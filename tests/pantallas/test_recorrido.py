"""Recorridos completos con los juegos reales (T-08, hito-1.md#pruebas).

Con `Pilot`, el `CATALOGO` real, `semilla` fija, el reloj manual y el temporizador de
la partida pausado (V2 R-35): el tiempo solo pasa cuando el test mueve el reloj y llama
a `tic()` o pulsa una tecla (que pone al día). Los récords van al fichero temporal del
fixture `autouse` (`RECREATIVA_RECORDS`).
"""

import json
import os
import socket
from collections.abc import Iterator
from datetime import date
from pathlib import Path
from typing import NoReturn

import pytest
from dibujado import texto_de_la_captura
from reloj_manual import RelojManual
from textual.pilot import Pilot
from textual.widgets import Static

from recreativa.app import Recreativa
from recreativa.catalogo import CATALOGO, EntradaJuego
from recreativa.pantallas.fin import PantallaFin
from recreativa.pantallas.juego import PantallaJuego
from recreativa.pantallas.menu import Menu
from recreativa.pantallas.records import PantallaRecords
from recreativa.reglas.bloques import Bloques
from recreativa.reglas.buscaminas import COLUMNAS, FILAS, Buscaminas
from recreativa.reglas.juego import Accion, Celda
from recreativa.reglas.serpiente import PERIODO, Serpiente

GRANDE = (80, 24)
HOY = date(2026, 12, 18)
SEMILLA = 2026

POSICION = {e.id: i for i, e in enumerate(CATALOGO)}
"""Lugar de cada juego en el menú."""

RECORDS = len(CATALOGO)
SALIR = len(CATALOGO) + 1


def _ruta() -> Path:
    return Path(os.environ["RECREATIVA_RECORDS"])


def _app(semilla: int = SEMILLA) -> Recreativa:
    return Recreativa(semilla=semilla, reloj=RelojManual(), hoy=lambda: HOY)


async def _elegir(pilot: Pilot[None], opcion: int) -> None:
    """Desde el menú, baja hasta la opción `opcion` (desde la senalada) y la elige."""
    menu = pilot.app.screen
    assert isinstance(menu, Menu)
    pasos = opcion - menu.seleccion
    teclas = ["down"] * pasos if pasos > 0 else ["up"] * -pasos
    await pilot.press(*teclas, "enter")
    await pilot.pause()


async def _partida(pilot: Pilot[None], id_juego: str) -> PantallaJuego:
    await _elegir(pilot, POSICION[id_juego])
    pantalla = pilot.app.screen
    assert isinstance(pantalla, PantallaJuego)
    assert pantalla.entrada.id == id_juego
    pantalla.temporizador.pause()  # solo pasa el tiempo que mueve el test
    return pantalla


def _fin(pilot: Pilot[None]) -> PantallaFin:
    fin = pilot.app.screen
    assert isinstance(fin, PantallaFin)
    return fin


def _texto(pantalla: PantallaFin | PantallaRecords, id_: str) -> str:
    return str(pantalla.query_one(f"#{id_}", Static).content)


async def _records(pilot: Pilot[None], pagina: int) -> PantallaRecords:
    """Del menú a «Récords», en la página del juego `pagina`."""
    await _elegir(pilot, RECORDS)
    records = pilot.app.screen
    assert isinstance(records, PantallaRecords)
    assert records.pagina == 0
    for _ in range(pagina):
        await pilot.press("right")
    assert records.pagina == pagina
    return records


def _bloqueada(*_: object, **__: object) -> NoReturn:
    raise OSError("red bloqueada en el test")


@pytest.fixture
def sin_red(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    """`socket.socket.connect` y `socket.create_connection` fallan."""
    with monkeypatch.context() as m:
        m.setattr(socket.socket, "connect", _bloqueada)
        m.setattr(socket, "create_connection", _bloqueada)
        yield


# Cada juego, en 3 teclas o menos


@pytest.mark.parametrize("entrada", CATALOGO, ids=lambda e: e.id)
async def test_cada_juego_se_abre_desde_el_menu_en_3_teclas_o_menos(
    entrada: EntradaJuego,
) -> None:
    app = _app()
    async with app.run_test(size=GRANDE) as pilot:
        menu = app.screen
        assert isinstance(menu, Menu)
        flechas = ["down"] * POSICION[entrada.id]
        assert len([*flechas, "enter"]) <= 3
        await pilot.press(*flechas)
        # lo señalado en el menú es el nombre del juego que se abre
        senalada = menu.query_one(".seleccionada", Static)
        assert str(senalada.content).endswith(entrada.nombre)
        await pilot.press("enter")
        await pilot.pause()
        pantalla = app.screen
        assert isinstance(pantalla, PantallaJuego)
        assert pantalla.entrada.id == entrada.id
        assert pantalla.entrada is entrada


# Víbora de punta a punta, sin red, y la marca al volver a abrir


FLECHA = {
    Accion.ARRIBA: "up",
    Accion.ABAJO: "down",
    Accion.IZQUIERDA: "left",
    Accion.DERECHA: "right",
}
OPUESTA = {
    Accion.ARRIBA: Accion.ABAJO,
    Accion.ABAJO: Accion.ARRIBA,
    Accion.IZQUIERDA: Accion.DERECHA,
    Accion.DERECHA: Accion.IZQUIERDA,
}


def _donde(juego: Serpiente, celda: Celda) -> tuple[int, int]:
    """La casilla del tablero con `celda` (la cabeza o la comida)."""
    (casilla,) = [
        (f, c)
        for f, fila in enumerate(juego.tablero())
        for c, otra in enumerate(fila)
        if otra is celda
    ]
    return casilla


def _hacia_la_comida(juego: Serpiente, actual: Accion) -> Accion:
    """La dirección hacia la comida, sin dar la vuelta sobre sí misma."""
    (f, c), (cf, cc) = _donde(juego, Celda.CABEZA), _donde(juego, Celda.COMIDA)
    if cc != c:
        deseada = Accion.DERECHA if cc > c else Accion.IZQUIERDA
    else:
        deseada = Accion.ABAJO if cf > f else Accion.ARRIBA
    if deseada is not OPUESTA[actual]:
        return deseada
    if deseada in (Accion.IZQUIERDA, Accion.DERECHA):  # rodea por arriba o por abajo
        return Accion.ARRIBA if f > 0 else Accion.ABAJO
    return Accion.IZQUIERDA if c > 0 else Accion.DERECHA


async def _jugar_viboras(pilot: Pilot[None], pantalla: PantallaJuego) -> int:
    """Lleva la víbora con flechas hasta comer una vez y después la estrella contra
    una pared; devuelve los puntos."""
    juego = pantalla.juego
    assert isinstance(juego, Serpiente)
    reloj = pantalla.reloj
    assert isinstance(reloj, RelojManual)
    actual = Accion.DERECHA
    for _ in range(200):
        if juego.marcador() != (("Puntos", "0"),):
            break
        siguiente = _hacia_la_comida(juego, actual)
        if siguiente is not actual:
            await pilot.press(FLECHA[siguiente])
            actual = siguiente
        reloj.mover(PERIODO)
        pantalla.tic()
    assert juego.marcador() == (("Puntos", "1"),)
    for _ in range(40):  # sigue recto hasta la pared
        if juego.terminada:
            break
        reloj.mover(PERIODO)
        pantalla.tic()
    await pilot.pause()
    assert juego.terminada and not juego.ganada
    assert juego.marca == 1
    return juego.marca


async def test_recorrido_de_vibora_sin_red_con_record_que_se_conserva(
    sin_red: None,
) -> None:
    with pytest.raises(OSError, match="red bloqueada"):
        socket.create_connection(("127.0.0.1", 9))
    with pytest.raises(OSError, match="red bloqueada"):
        socket.socket().connect(("127.0.0.1", 9))
    serpiente = CATALOGO[POSICION["serpiente"]]

    primera = _app()
    async with primera.run_test(size=GRANDE) as pilot:
        pantalla = await _partida(pilot, "serpiente")
        puntos = await _jugar_viboras(pilot, pantalla)
        fin = _fin(pilot)
        assert _texto(fin, "titulo") == "Fin de la partida"
        assert _texto(fin, "marca") == serpiente.formato_marca(puntos) == "1 punto"
        assert _texto(fin, "puesto") == "Nuevo récord: puesto 1"
        assert "Nuevo récord: puesto 1" in texto_de_la_captura(primera)

        await pilot.press("escape")
        await pilot.pause()
        assert isinstance(primera.screen, Menu)
        records = await _records(pilot, POSICION["serpiente"])
        assert _texto(records, "linea-0") == " 1. 1 punto   18/12/2026"
        assert "1 punto   18/12/2026" in texto_de_la_captura(primera)
        await pilot.press("escape")
        await pilot.pause()
        assert isinstance(primera.screen, Menu)
        await _elegir(pilot, SALIR)
        assert not primera.is_running
    assert primera.return_code == 0

    guardado = json.loads(_ruta().read_text(encoding="utf-8"))
    assert guardado["juegos"]["serpiente"] == [{"marca": 1, "fecha": "2026-12-18"}]

    segunda = _app()
    async with segunda.run_test(size=GRANDE) as pilot:
        records = await _records(pilot, POSICION["serpiente"])
        assert _texto(records, "linea-0") == " 1. 1 punto   18/12/2026"
        assert "1 punto   18/12/2026" in texto_de_la_captura(segunda)


# Finales de Desminado (ganado, con una marca peor ya guardada) y de Derrumbe


SEMILLA_DESMINADO = 7
"""Con esta semilla el recorrido pulsa 174 teclas (con 2026, 268): cada tecla de `Pilot`
cuesta unos 60 ms."""


def _ocultas_sin_mina(juego: Buscaminas) -> list[tuple[int, int]]:
    """Las casillas sin mina que siguen `OCULTA` en `tablero()`."""
    minas = juego.minas()
    return [
        (f, c)
        for f, fila in enumerate(juego.tablero())
        for c, celda in enumerate(fila)
        if celda is Celda.OCULTA and (f, c) not in minas
    ]


def _distancia(a: tuple[int, int], b: tuple[int, int]) -> int:
    return abs(a[0] - b[0]) + abs(a[1] - b[1])


def _flechas(desde: tuple[int, int], hasta: tuple[int, int]) -> list[str]:
    (f, c), (df, dc) = desde, hasta
    return (
        ["down"] * max(df - f, 0)
        + ["up"] * max(f - df, 0)
        + ["right"] * max(dc - c, 0)
        + ["left"] * max(c - dc, 0)
    )


async def _ganar_desminado(pilot: Pilot[None], pantalla: PantallaJuego) -> None:
    """Abre una casilla, mueve el reloj 1,25 s y, tras cada `space`, va con las flechas
    a la casilla sin mina más cercana que sigue oculta y la descubre, hasta ganar."""
    juego = pantalla.juego
    assert isinstance(juego, Buscaminas)
    reloj = pantalla.reloj
    assert isinstance(reloj, RelojManual)
    await pilot.press("space")  # primera apertura: coloca las minas
    assert len(juego.minas()) == 40 and not juego.terminada
    reloj.mover(1.25)  # después de la primera apertura y antes de la última
    for _ in range(FILAS * COLUMNAS):
        if juego.terminada:
            break
        cursor = juego.cursor()
        assert cursor is not None
        desde: tuple[int, int] = cursor
        destino = min(_ocultas_sin_mina(juego), key=lambda c: (_distancia(desde, c), c))
        await pilot.press(*_flechas(cursor, destino), "space")
        f, c = destino
        assert juego.cursor() == destino
        assert juego.tablero()[f][c] is not Celda.OCULTA
        assert not juego.terminada or juego.ganada
    await pilot.pause()
    assert juego.terminada and juego.ganada


async def _llenar_derrumbe(pilot: Pilot[None], pantalla: PantallaJuego) -> None:
    """`space` hasta que la pieza nueva no cabe."""
    juego = pantalla.juego
    assert isinstance(juego, Bloques)
    for _ in range(40):
        if juego.terminada:
            break
        await pilot.press("space")
    await pilot.pause()
    assert juego.terminada and not juego.ganada


@pytest.mark.parametrize(
    "id_juego",
    [
        # Medido: 11,4 s en el runner de Actions (anexo de T-08, V3 R-20); el límite
        # es el triple, redondeado hacia arriba. Va con los lentos (solo en la N3).
        pytest.param("buscaminas", marks=[pytest.mark.timeout(35), pytest.mark.slow]),
        "bloques",
    ],
)
async def test_final_de_los_juegos_reales(id_juego: str) -> None:
    if id_juego == "buscaminas":
        # Una marca peor ya guardada (V2 R-30): la nueva tiene que quedar delante.
        datos = {
            "version": 1,
            "juegos": {"buscaminas": [{"marca": 999, "fecha": "2026-12-01"}]},
        }
        _ruta().write_text(json.dumps(datos), encoding="utf-8")
    entrada = CATALOGO[POSICION[id_juego]]
    app = _app(SEMILLA_DESMINADO if id_juego == "buscaminas" else SEMILLA)
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await _partida(pilot, id_juego)
        if id_juego == "buscaminas":
            await _ganar_desminado(pilot, pantalla)
        else:
            await _llenar_derrumbe(pilot, pantalla)
        fin = _fin(pilot)
        visto = texto_de_la_captura(app)
        if id_juego == "buscaminas":
            assert _texto(fin, "titulo") == "Partida ganada"
            assert _texto(fin, "marca") == entrada.formato_marca(12) == "1,2 s"
            assert _texto(fin, "puesto") == "Nuevo récord: puesto 1"
            for texto in ("Partida ganada", "1,2 s", "Nuevo récord: puesto 1"):
                assert texto in visto
            await pilot.press("escape")
            await pilot.pause()
            records = await _records(pilot, POSICION["buscaminas"])
            assert _texto(records, "linea-0").startswith(" 1. 1,2 s ")
            assert _texto(records, "linea-1").startswith(" 2. 99,9 s ")
            assert _texto(records, "linea-1").endswith("01/12/2026")
            assert not records.query_one("#linea-2", Static).display
        else:
            assert _texto(fin, "titulo") == "Fin de la partida"
            assert _texto(fin, "marca") == "0 puntos"
            assert not fin.query_one("#puesto", Static).display
            assert "Fin de la partida" in visto and "0 puntos" in visto
            assert "Nuevo récord" not in visto
