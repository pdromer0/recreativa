"""Pantalla de juego: tabla de estados, temporizador, pausa y confirmación (T-04).

Ver hito-1.md#pantalla-de-juego, #estados-de-la-partida y #pruebas. Todo con el juego
falso, el reloj manual y `Pilot`; nunca se espera al temporizador: los tests llaman a
`tic()` y espían `pause()`, `resume()` y `stop()` del `Timer` (V1 R-20, V2 R-35).
Desde T-08, en el estado terminada está abierta la ventana de fin (`PantallaFin`).
"""

import ast
from dataclasses import dataclass
from datetime import date
from pathlib import Path
from typing import Any

import pytest
from almacen_espia import AlmacenEspia
from dibujado import linea_entera, lineas_dibujadas, texto_de_la_captura
from juego_falso import JuegoFalso, entrada_falsa, tablero_de
from reloj_manual import RelojManual
from rich.text import Text
from textual import events
from textual.geometry import Size
from textual.pilot import Pilot
from textual.screen import Screen
from textual.timer import Timer
from textual.widgets import Static

from recreativa.almacen import Almacen
from recreativa.app import Recreativa
from recreativa.catalogo import EntradaJuego, TeclaPropia
from recreativa.pantallas.ayuda import PantallaAyuda
from recreativa.pantallas.confirmar import PantallaConfirmar
from recreativa.pantallas.fin import PantallaFin
from recreativa.pantallas.juego import (
    PERIODO,
    SEPARADOR_MARCA,
    EstadoPartida,
    PantallaJuego,
)
from recreativa.pantallas.menu import Menu
from recreativa.pantallas.pausa import PantallaPausa
from recreativa.pantallas.pequena import PantallaPequena
from recreativa.pantallas.tablero import (
    COLORES,
    DIBUJO,
    ESTILO_CURSOR,
    TAPADA,
    dibujar,
)
from recreativa.reglas.juego import Accion, Celda, Juego

TESTS = Path(__file__).resolve().parents[1]

EN_MARCHA = EstadoPartida.EN_MARCHA
DETENIDA = EstadoPartida.DETENIDA
TERMINADA = EstadoPartida.TERMINADA

PEQUENO = (70, 20)
GRANDE = (80, 24)
MAS_GRANDE = (100, 30)

PASO = 0.03
"""Lo que el test mueve el reloj antes de cada tecla o evento de la tabla."""

HOY = date(2026, 12, 18)
"""La fecha fija de `hoy` en los tests que guardan."""


# Ayudas


def _app(
    entrada: EntradaJuego | None = None,
    reloj: RelojManual | None = None,
    **opciones: object,
) -> tuple[Recreativa, RelojManual]:
    reloj = reloj if reloj is not None else RelojManual()
    catalogo = (entrada if entrada is not None else entrada_falsa(),)
    app = Recreativa(catalogo=catalogo, reloj=reloj, **opciones)  # type: ignore[arg-type]
    return app, reloj


async def _abrir(pilot: Pilot[None]) -> PantallaJuego:
    """`enter` en el menú: abre la partida del juego señalado."""
    await pilot.press("enter")
    await pilot.pause()
    pantalla = pilot.app.screen
    assert isinstance(pantalla, PantallaJuego)
    return pantalla


def _juego(pantalla: PantallaJuego) -> JuegoFalso:
    assert isinstance(pantalla.juego, JuegoFalso)
    return pantalla.juego


def _espiar_temporizador(
    pantalla: PantallaJuego, monkeypatch: pytest.MonkeyPatch
) -> list[str]:
    """Pausa el temporizador y cambia `pause` y `resume` por espías que no reanudan.

    `stop` se registra y además se hace. Devuelve la lista de llamadas, en orden.
    """
    temporizador = pantalla.temporizador
    temporizador.pause()
    llamadas: list[str] = []
    parar = temporizador.stop

    def stop() -> None:
        llamadas.append("stop")
        parar()

    monkeypatch.setattr(temporizador, "pause", lambda: llamadas.append("pause"))
    monkeypatch.setattr(temporizador, "resume", lambda: llamadas.append("resume"))
    monkeypatch.setattr(temporizador, "stop", stop)
    return llamadas


type Encima = tuple[type[Screen[Any]], ...]
"""Los tipos de las pantallas que hay encima de la partida, de abajo arriba."""


def _encima(app: Recreativa, pantalla: PantallaJuego) -> Encima:
    """Los tipos de las pantallas que hay encima de la partida, de abajo arriba."""
    pila = app.screen_stack
    return tuple(type(p) for p in pila[pila.index(pantalla) + 1 :])


def _partidas(app: Recreativa) -> list[PantallaJuego]:
    return [p for p in app.screen_stack if isinstance(p, PantallaJuego)]


def _pares(texto: str) -> dict[str, str]:
    """De la línea de marca, cada etiqueta con su valor."""
    pares: dict[str, str] = {}
    for par in texto.split(SEPARADOR_MARCA):
        etiqueta, separador, valor = par.partition(": ")
        assert separador, f"par sin «: » en la línea de marca: {par!r}"
        pares[etiqueta] = valor
    return pares


def _marca_visible(pantalla: PantallaJuego) -> str:
    """El texto que dibuja la línea `id="marca"`, entero y en una sola línea."""
    return linea_entera(pantalla.query_one("#marca", Static))


def _texto_del_tablero(pantalla: PantallaJuego) -> str:
    """Lo que dibuja el propio `Tablero`, aunque una superpuesta lo cubra."""
    return "\n".join(lineas_dibujadas(pantalla.tablero))


# El juego falso


def test_el_juego_falso_cumple_la_interfaz() -> None:
    juego: Juego = JuegoFalso(1)
    assert isinstance(juego, Juego)


def test_el_juego_falso_registra_en_orden_y_termina_con_soltar() -> None:
    juego = JuegoFalso(1)
    juego.avanzar(0.5)
    juego.accion(Accion.ARRIBA)
    juego.avanzar(100.0)
    assert not juego.terminada
    juego.accion(Accion.SOLTAR)
    assert juego.terminada
    assert juego.registro == [
        ("avanzar", 0.5),
        ("accion", Accion.ARRIBA),
        ("avanzar", 100.0),
        ("accion", Accion.SOLTAR),
    ]


def test_el_juego_falso_termina_con_el_siguiente_avanzar_solo_si_se_activa() -> None:
    juego = JuegoFalso(1)
    juego.avanzar(1.0)
    assert not juego.terminada
    juego.terminar_en_el_siguiente_avanzar()
    assert not juego.terminada
    juego.accion(Accion.ARRIBA)
    assert not juego.terminada
    juego.avanzar(0.0)
    assert juego.terminada


@pytest.mark.parametrize("ganada", [False, True])
@pytest.mark.parametrize("marca", [None, 0, 7])
def test_el_juego_falso_se_configura_ganando_y_con_su_marca(
    ganada: bool, marca: int | None
) -> None:
    juego = JuegoFalso(1, ganada=ganada, marca=marca)
    assert juego.marca == marca
    juego.accion(Accion.SOLTAR)
    assert juego.ganada is ganada
    assert juego.marca == marca


async def test_enter_en_el_menu_abre_la_partida_del_juego_falso() -> None:
    entrada = entrada_falsa()
    app, _ = _app(entrada)
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await _abrir(pilot)
        assert pantalla.entrada is entrada
        assert isinstance(pantalla.juego, JuegoFalso)
        assert pantalla.estado is EN_MARCHA


# Ningún test sustituye `time.monotonic`


def _setattr_sobre_monotonic(fuente: str) -> list[int]:
    """Las líneas con una llamada `….setattr(…)` que nombra `monotonic`."""
    lineas: list[int] = []
    for nodo in ast.walk(ast.parse(fuente)):
        if not (
            isinstance(nodo, ast.Call)
            and isinstance(nodo.func, ast.Attribute)
            and nodo.func.attr == "setattr"
        ):
            continue
        for argumento in [*nodo.args, *(k.value for k in nodo.keywords)]:
            for hijo in ast.walk(argumento):
                if (
                    (isinstance(hijo, ast.Attribute) and hijo.attr == "monotonic")
                    or (isinstance(hijo, ast.Name) and hijo.id == "monotonic")
                    or (
                        isinstance(hijo, ast.Constant)
                        and isinstance(hijo.value, str)
                        and "monotonic" in hijo.value
                    )
                ):
                    lineas.append(nodo.lineno)
    return lineas


@pytest.mark.parametrize(
    "fuente",
    [
        "monkeypatch.setattr(time, 'monotonic', lambda: 0.0)",
        "monkeypatch.setattr('time.monotonic', reloj)",
        "mp.setattr(time, name='monotonic', value=reloj)",
        "monkeypatch.setattr(modulo.time, 'monotonic', reloj)",
    ],
)
def test_el_buscador_encuentra_setattr_sobre_monotonic(fuente: str) -> None:
    assert _setattr_sobre_monotonic(fuente) == [1]


def test_ningun_test_sustituye_monotonic() -> None:
    ficheros = sorted(TESTS.rglob("*.py"))
    assert ficheros
    encontrados = {
        str(f.relative_to(TESTS)): lineas
        for f in ficheros
        if (lineas := _setattr_sobre_monotonic(f.read_text(encoding="utf-8")))
    }
    assert encontrados == {}


# tic y avanzar


async def test_tic_pasa_lo_transcurrido_segun_el_reloj_manual(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    app, reloj = _app()
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await _abrir(pilot)
        _espiar_temporizador(pantalla, monkeypatch)
        juego = _juego(pantalla)
        pantalla.tic()
        assert juego.avances[-1] == pytest.approx(0.0)
        reloj.mover(0.5)
        pantalla.tic()
        assert juego.avances[-1] == pytest.approx(0.5)


async def test_avanzar_pasa_los_segundos_redibuja_y_procesa_el_fin(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    app, _ = _app()
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await _abrir(pilot)
        llamadas = _espiar_temporizador(pantalla, monkeypatch)
        juego = _juego(pantalla)
        antes = len(juego.registro)
        pantalla.avanzar(0.3)
        assert juego.registro[antes:] == [("avanzar", pytest.approx(0.3))]
        assert _pares(_marca_visible(pantalla))["Tiempo"] == "0,3"
        assert pantalla.estado is EN_MARCHA
        juego.terminar_en_el_siguiente_avanzar()
        pantalla.avanzar(0.3)
        assert pantalla.estado is TERMINADA
        assert llamadas == ["stop"]
        assert _pares(_marca_visible(pantalla))["Tiempo"] == "0,6"
        await pilot.pause()
        assert _encima(app, pantalla) == (PantallaFin,)
        # Terminada, al juego no le llega ningún `avanzar` más (T-08).
        terminado = len(juego.registro)
        pantalla.avanzar(0.3)
        pantalla.tic()
        await pilot.pause()
        assert juego.registro[terminado:] == []
        assert _encima(app, pantalla) == (PantallaFin,)


# Los cuatro pasos, en cada estado


async def _llevar_a(pilot: Pilot[None], pantalla: PantallaJuego, estado: str) -> None:
    """Lleva la partida a `estado` sin nada encima (con los métodos o con `space`)."""
    if estado == "detenida":
        pantalla.detener()
    elif estado == "terminada":
        await pilot.press("space")
    elif estado == "terminado_sin_procesar":
        # Antes, el temporizador en pausa: un tic real procesaría el fin (V2 R-35).
        pantalla.temporizador.pause()
        _juego(pantalla).accion(Accion.SOLTAR)  # el juego termina sin que lo vea
    await pilot.pause()


@dataclass(frozen=True)
class Paso:
    metodo: str
    desde: str
    estado: EstadoPartida
    temporizador: tuple[str, ...] = ()
    avanza: bool = False


PASOS = [
    Paso("poner_al_dia", "marcha", EN_MARCHA, avanza=True),
    Paso("poner_al_dia", "detenida", DETENIDA),
    Paso("poner_al_dia", "terminada", TERMINADA),
    Paso("terminar", "marcha", EN_MARCHA),
    Paso("terminar", "terminado_sin_procesar", TERMINADA, ("stop",)),
    Paso("terminar", "detenida", DETENIDA),
    Paso("terminar", "terminada", TERMINADA),
    Paso("detener", "marcha", DETENIDA, ("pause",)),
    Paso("detener", "detenida", DETENIDA),
    Paso("detener", "terminada", TERMINADA),
    Paso("reanudar", "marcha", EN_MARCHA),
    Paso("reanudar", "detenida", EN_MARCHA, ("resume",)),
    Paso("reanudar", "terminada", TERMINADA),
]


@pytest.mark.parametrize("paso", PASOS, ids=lambda p: f"{p.metodo}-{p.desde}")
async def test_cada_paso_solo_actua_en_su_estado(
    paso: Paso, monkeypatch: pytest.MonkeyPatch
) -> None:
    app, reloj = _app()
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await _abrir(pilot)
        await _llevar_a(pilot, pantalla, paso.desde)
        llamadas = _espiar_temporizador(pantalla, monkeypatch)
        juego = _juego(pantalla)
        antes = len(juego.registro)
        tapado = pantalla.tablero.tapado
        reloj.mover(PASO)
        getattr(pantalla, paso.metodo)()
        await pilot.pause()
        assert pantalla.estado is paso.estado
        assert llamadas == list(paso.temporizador)
        esperado = [("avanzar", pytest.approx(PASO))] if paso.avanza else []
        assert juego.registro[antes:] == esperado
        if paso.temporizador == ("pause",):
            assert pantalla.tablero.tapado
        elif paso.temporizador in (("resume",), ("stop",)):
            assert not pantalla.tablero.tapado
        else:
            assert pantalla.tablero.tapado is tapado


# La tabla de estados


@dataclass(frozen=True)
class Preparacion:
    """Cómo se llega al estado de una fila, con lo que tenga encima."""

    nombre: str
    teclas: tuple[str, ...] = ()
    encoger: bool = False


MARCHA = Preparacion("marcha")
PAUSA = Preparacion("pausa", ("p",))
AYUDA = Preparacion("ayuda", ("question_mark",))
CONF_R = Preparacion("confirmar-r", ("r",))
CONF_ESC = Preparacion("confirmar-esc", ("escape",))
PAUSA_CONF_R = Preparacion("pausa-confirmar-r", ("p", "r"))
PAUSA_CONF_ESC = Preparacion("pausa-confirmar-esc", ("p", "escape"))
PEQUENA = Preparacion("pequena", encoger=True)
AYUDA_PEQUENA = Preparacion("ayuda-pequena", ("question_mark",), encoger=True)
CONF_PEQUENA = Preparacion("confirmar-pequena", ("r",), encoger=True)
TERMINADA_P = Preparacion("terminada", ("space",))
"""Terminada: con la ventana de fin abierta (T-08)."""
TERMINADA_PEQUENA = Preparacion("terminada-pequena", ("space",), encoger=True)

NADA: Encima = ()
EN_PAUSA: Encima = (PantallaPausa,)
EN_AYUDA: Encima = (PantallaPausa, PantallaAyuda)
EN_CONF: Encima = (PantallaConfirmar,)
EN_PAUSA_CONF: Encima = (PantallaPausa, PantallaConfirmar)
EN_FIN: Encima = (PantallaFin,)

MENU = "menu"
NUEVA = "nueva"


@dataclass(frozen=True)
class Fila:
    """Un caso de la tabla: estado de partida, evento y lo que tiene que quedar."""

    desde: Preparacion
    evento: str
    """Una tecla, o `tic`, `encoger`, `agrandar` o `sin_bajar`."""
    antes: Encima
    """Lo que hay encima de la partida antes del evento (se comprueba también)."""
    estado: EstadoPartida
    """El estado de la partida tras el evento (la nueva, si se reinicia)."""
    encima: Encima | str
    """Lo que queda encima de la partida, o `MENU`, o `NUEVA`."""
    temporizador: tuple[str, ...] = ()
    registro: tuple[str | Accion, ...] = ()
    """`"avanzar"` (con `PASO` segundos) y la acción que recibe el juego, en orden."""

    @property
    def id(self) -> str:
        return f"{self.desde.nombre}-{self.evento}"


FLECHAS = {
    "up": Accion.ARRIBA,
    "down": Accion.ABAJO,
    "left": Accion.IZQUIERDA,
    "right": Accion.DERECHA,
}


def _nada(desde: Preparacion, antes: Encima, estado: EstadoPartida, *eventos: str):
    return [Fila(desde, e, antes, estado, antes) for e in eventos]


def _filas() -> list[Fila]:
    filas: list[Fila] = []
    # En marcha
    m = MARCHA
    filas.append(Fila(m, "tic", NADA, EN_MARCHA, NADA, registro=("avanzar",)))
    for tecla, accion in FLECHAS.items():
        filas.append(
            Fila(m, tecla, NADA, EN_MARCHA, NADA, registro=("avanzar", accion))
        )
    filas.append(
        Fila(m, "m", NADA, EN_MARCHA, NADA, registro=("avanzar", Accion.MARCAR))
    )
    filas.append(
        Fila(m, "space", NADA, TERMINADA, EN_FIN, ("stop",), ("avanzar", Accion.SOLTAR))
    )
    for tecla in ("p", "P"):
        filas.append(Fila(m, tecla, NADA, DETENIDA, EN_PAUSA, ("pause",), ("avanzar",)))
    filas.append(
        Fila(m, "question_mark", NADA, DETENIDA, EN_AYUDA, ("pause",), ("avanzar",))
    )
    for tecla in ("r", "R", "escape"):
        filas.append(Fila(m, tecla, NADA, DETENIDA, EN_CONF, ("pause",), ("avanzar",)))
    filas += _nada(m, NADA, EN_MARCHA, "s", "S", "n", "N", "sin_bajar")
    filas.append(
        Fila(
            m,
            "encoger",
            NADA,
            DETENIDA,
            (PantallaPausa, PantallaPequena),
            ("pause",),
            ("avanzar",),
        )
    )
    # Detenida (pausa)
    p = PAUSA
    for tecla in ("p", "P"):
        filas.append(Fila(p, tecla, EN_PAUSA, EN_MARCHA, NADA, ("resume",)))
    filas.append(Fila(p, "question_mark", EN_PAUSA, DETENIDA, EN_AYUDA))
    for tecla in ("r", "R", "escape"):
        filas.append(Fila(p, tecla, EN_PAUSA, DETENIDA, EN_PAUSA_CONF))
    filas += _nada(p, EN_PAUSA, DETENIDA, *FLECHAS, "m", "space", "s", "S", "n", "N")
    filas += _nada(p, EN_PAUSA, DETENIDA, "tic")
    filas.append(
        Fila(p, "encoger", EN_PAUSA, DETENIDA, (PantallaPausa, PantallaPequena))
    )
    # Detenida (ayuda)
    a = AYUDA
    for tecla in ("question_mark", "escape"):
        filas.append(Fila(a, tecla, EN_AYUDA, DETENIDA, EN_PAUSA))
    filas += _nada(a, EN_AYUDA, DETENIDA, "p", "s", "enter", "up", "r", "m", "tic")
    filas.append(Fila(a, "encoger", EN_AYUDA, DETENIDA, (*EN_AYUDA, PantallaPequena)))
    # Detenida (confirmación), tras R y tras Esc, desde la partida y desde la pausa
    for c, antes, si, no in (
        (CONF_R, EN_CONF, NUEVA, NADA),
        (CONF_ESC, EN_CONF, MENU, NADA),
        (PAUSA_CONF_R, EN_PAUSA_CONF, NUEVA, EN_PAUSA),
        (PAUSA_CONF_ESC, EN_PAUSA_CONF, MENU, EN_PAUSA),
    ):
        for tecla in ("s", "S"):
            estado = EN_MARCHA if si == NUEVA else DETENIDA
            filas.append(Fila(c, tecla, antes, estado, si))
        for tecla in ("n", "N", "escape"):
            if no == NADA:
                filas.append(Fila(c, tecla, antes, EN_MARCHA, NADA, ("resume",)))
            else:
                filas.append(Fila(c, tecla, antes, DETENIDA, no))
        filas += _nada(c, antes, DETENIDA, "p", "enter", "up", "tic")
        filas.append(Fila(c, "encoger", antes, DETENIDA, (*antes, PantallaPequena)))
    # Detenida (terminal pequeña), sobre la pausa, la ayuda y la confirmación
    for c, debajo in (
        (PEQUENA, EN_PAUSA),
        (AYUDA_PEQUENA, EN_AYUDA),
        (CONF_PEQUENA, EN_CONF),
    ):
        antes = (*debajo, PantallaPequena)
        filas += _nada(c, antes, DETENIDA, "p", "s", "escape", "enter", "up", "tic")
        filas.append(Fila(c, "agrandar", antes, DETENIDA, debajo))
    # Terminada, con la ventana de fin (T-08)
    t = TERMINADA_P
    filas.append(Fila(t, "escape", EN_FIN, TERMINADA, MENU))
    for tecla in ("r", "R"):
        filas.append(Fila(t, tecla, EN_FIN, EN_MARCHA, NUEVA))
    filas += _nada(t, EN_FIN, TERMINADA, *FLECHAS, "m", "space", "p", "P")
    filas += _nada(t, EN_FIN, TERMINADA, "question_mark", "s", "S", "n", "N", "tic")
    filas.append(Fila(t, "encoger", EN_FIN, TERMINADA, (*EN_FIN, PantallaPequena)))
    tp = TERMINADA_PEQUENA
    antes = (*EN_FIN, PantallaPequena)
    filas += _nada(tp, antes, TERMINADA, "p", "s", "escape", "enter", "up", "r")
    filas += _nada(tp, antes, TERMINADA, "left", "right")
    filas.append(Fila(tp, "agrandar", antes, TERMINADA, EN_FIN))
    return filas


FILAS = _filas()


async def _preparar(pilot: Pilot[None], preparacion: Preparacion) -> None:
    for tecla in preparacion.teclas:
        await pilot.press(tecla)
    if preparacion.encoger:
        await pilot.resize_terminal(*PEQUENO)
    await pilot.pause()


async def _evento(pilot: Pilot[None], pantalla: PantallaJuego, evento: str) -> None:
    if evento == "tic":
        pantalla.tic()
    elif evento == "encoger":
        await pilot.resize_terminal(*PEQUENO)
    elif evento == "agrandar":
        await pilot.resize_terminal(*GRANDE)
    elif evento == "sin_bajar":
        await pilot.resize_terminal(*MAS_GRANDE)
    else:
        await pilot.press(evento)
    await pilot.pause()


def _registro_esperado(fila: Fila) -> list[tuple[str, object]]:
    return [
        ("avanzar", pytest.approx(PASO)) if r == "avanzar" else ("accion", r)
        for r in fila.registro
    ]


def _guardados_esperados(fila: Fila) -> int:
    """La partida guarda (una vez) solo si termina: al prepararla o con su evento."""
    termina_antes = fila.desde in (TERMINADA_P, TERMINADA_PEQUENA)
    return 1 if termina_antes or fila.encima == EN_FIN and fila.antes == NADA else 0


@pytest.mark.parametrize("fila", FILAS, ids=lambda f: f.id)
async def test_tabla_de_estados(fila: Fila, monkeypatch: pytest.MonkeyPatch) -> None:
    almacen = AlmacenEspia()
    app, reloj = _app(almacen=almacen, hoy=lambda: HOY)
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await _abrir(pilot)
        await _preparar(pilot, fila.desde)
        assert _encima(app, pantalla) == fila.antes
        llamadas = _espiar_temporizador(pantalla, monkeypatch)
        juego = _juego(pantalla)
        antes = len(juego.registro)
        tapado = pantalla.tablero.tapado
        estado = pantalla.estado
        reloj.mover(PASO)

        await _evento(pilot, pantalla, fila.evento)

        assert juego.registro[antes:] == _registro_esperado(fila)
        assert llamadas == list(fila.temporizador)
        guardados = _guardados_esperados(fila)
        assert almacen.guardados == [("falso", 0, HOY, False)] * guardados
        if fila.encima in (MENU, NUEVA):
            assert not any(isinstance(p, PantallaFin) for p in app.screen_stack)
        if fila.encima == MENU:
            assert isinstance(app.screen, Menu)
            assert _partidas(app) == []
            assert pantalla.estado is estado
            assert pantalla.tablero.tapado is tapado
        elif fila.encima == NUEVA:
            nueva = app.screen
            assert isinstance(nueva, PantallaJuego)
            assert nueva is not pantalla
            assert _partidas(app) == [nueva]
            assert nueva.estado is fila.estado
            assert not nueva.tablero.tapado
            assert pantalla.estado is estado
        else:
            assert _encima(app, pantalla) == fila.encima
            assert pantalla.estado is fila.estado
            assert pantalla.tablero.tapado is (fila.estado is DETENIDA)


def test_la_tabla_cubre_cada_tecla_de_cada_fila() -> None:
    """Las filas que el test parametrizado debe tener, por estado y tecla."""
    eventos: dict[str, set[str]] = {}
    for fila in FILAS:
        eventos.setdefault(fila.desde.nombre, set()).add(fila.evento)
    obligatorias = {
        "marcha": {"tic", *FLECHAS, "m", "space", "p", "P", "question_mark", "r", "R"}
        | {"escape", "s", "S", "n", "N", "encoger", "sin_bajar"},
        "pausa": {"p", "P", "question_mark", "r", "R", "escape", *FLECHAS, "m"}
        | {"space", "s", "S", "n", "N", "tic", "encoger"},
        "ayuda": {"question_mark", "escape", "p", "s", "enter", "up", "tic", "encoger"},
        "terminada": {"escape", "r", "R", *FLECHAS, "m", "space", "p", "P"}
        | {"question_mark", "s", "S", "n", "N", "tic", "encoger"},
        "terminada-pequena": {"p", "s", "escape", "enter", "up", "agrandar"},
    }
    for nombre in ("confirmar-r", "confirmar-esc", "pausa-confirmar-r"):
        obligatorias[nombre] = {"s", "S", "n", "N", "escape", "p", "enter", "up"}
        obligatorias[nombre] |= {"tic", "encoger"}
    obligatorias["pausa-confirmar-esc"] = obligatorias["confirmar-r"]
    for nombre in ("pequena", "ayuda-pequena", "confirmar-pequena"):
        obligatorias[nombre] = {"p", "s", "escape", "enter", "up", "tic", "agrandar"}
    for nombre, teclas in obligatorias.items():
        assert teclas <= eventos[nombre], (nombre, teclas - eventos[nombre])


# Fin al poner al día (V2 R-34)


@pytest.mark.parametrize(
    "evento", ["up", "m", "p", "question_mark", "r", "escape", "encoger"]
)
async def test_si_al_poner_al_dia_termina_la_tecla_no_hace_nada_mas(
    evento: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Con la ventana de fin (T-08): el fin se procesa una vez y la tecla no sigue."""
    almacen = AlmacenEspia()
    app, reloj = _app(entrada_falsa(marca=5), almacen=almacen, hoy=lambda: HOY)
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await _abrir(pilot)
        llamadas = _espiar_temporizador(pantalla, monkeypatch)
        juego = _juego(pantalla)
        juego.terminar_en_el_siguiente_avanzar()  # desde aquí cuenta su registro
        antes = len(juego.registro)
        reloj.mover(0.1)  # sin tic: lo recibe al poner al día

        await _evento(pilot, pantalla, evento)

        assert pantalla.estado is TERMINADA
        assert juego.registro[antes:] == [("avanzar", pytest.approx(0.1))]
        assert llamadas == ["stop"]
        assert not pantalla.tablero.tapado
        assert almacen.guardados == [("falso", 5, HOY, False)]
        if evento == "encoger":
            assert _encima(app, pantalla) == (PantallaFin, PantallaPequena)
            assert "Agranda la terminal" in str(
                app.screen.query_one("#pequena", Static).content
            )
            await _evento(pilot, pantalla, "agrandar")
        assert _encima(app, pantalla) == (PantallaFin,)
        assert pantalla.estado is TERMINADA
        assert llamadas == ["stop"]
        assert almacen.guardados == [("falso", 5, HOY, False)]


# El tablero tapado no dibuja sus casillas


@pytest.mark.parametrize(
    ("detener", "reanudar"),
    [
        (("p",), ("p",)),
        (("question_mark",), ("escape", "p")),
        (("r",), ("n",)),
        (("escape",), ("escape",)),
    ],
    ids=["pausa", "ayuda", "confirmar-r", "confirmar-esc"],
)
async def test_el_tablero_tapado_no_dibuja_sus_casillas(
    detener: tuple[str, ...], reanudar: tuple[str, ...]
) -> None:
    """Se lee lo que dibuja el widget, no la captura: la superpuesta lo cubriría."""
    casilla = DIBUJO[Celda.COMIDA]
    dibujo = casilla * 5
    app, _ = _app(entrada_falsa(tablero=tablero_de(Celda.COMIDA)))
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await _abrir(pilot)
        assert dibujo in _texto_del_tablero(pantalla)
        assert dibujo in texto_de_la_captura(app)
        await pilot.press(*detener)
        await pilot.pause()
        assert pantalla.estado is DETENIDA
        assert pantalla.tablero.tapado
        assert casilla not in _texto_del_tablero(pantalla)
        assert dibujo not in texto_de_la_captura(app)
        await pilot.press(*reanudar)
        await pilot.pause()
        assert pantalla.estado is EN_MARCHA
        assert dibujo in _texto_del_tablero(pantalla)
        assert dibujo in texto_de_la_captura(app)


async def test_en_pausa_una_espera_real_no_pasa_tiempo_al_juego() -> None:
    """Prueba complementaria: no exige ningún tic en ningún plazo."""
    app, reloj = _app()
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await _abrir(pilot)
        await pilot.press("p")
        juego = _juego(pantalla)
        antes = len(juego.registro)
        reloj.mover(1.0)
        await pilot.pause(0.3)
        assert juego.registro[antes:] == []


# El temporizador (V1 R-30)


async def test_un_temporizador_por_partida_con_su_periodo_y_tic(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    registros: list[tuple[PantallaJuego, float, object, dict[str, object], object]] = []
    original = PantallaJuego.set_interval

    def espia(
        self: PantallaJuego, interval: float, callback: object = None, **kw: object
    ) -> object:
        temporizador = original(self, interval, callback, **kw)  # type: ignore[arg-type]
        registros.append((self, interval, callback, kw, temporizador))
        return temporizador

    monkeypatch.setattr(PantallaJuego, "set_interval", espia)

    def de_la_partida() -> list[tuple[PantallaJuego, float, object, object]]:
        """Los registros de la partida; fuera, el de refresco que Textual pone a cada
        pantalla (`name="screen_update"`)."""
        propios = [(p, i, c, t) for (p, i, c, k, t) in registros if not k.get("name")]
        textual = [r for r in registros if r[3].get("name")]
        assert all(k.get("name") == "screen_update" for (_, _, _, k, _) in textual)
        return propios

    app, reloj = _app()
    async with app.run_test(size=GRANDE) as pilot:
        primera = await _abrir(pilot)
        [(pantalla, periodo, funcion, temporizador)] = de_la_partida()
        assert pantalla is primera
        assert periodo == PERIODO == 0.05
        assert funcion == primera.tic
        assert temporizador is primera.temporizador

        await pilot.press("r", "s")
        await pilot.pause()
        segunda = app.screen
        assert isinstance(segunda, PantallaJuego)
        assert segunda is not primera
        assert len(de_la_partida()) == 2
        pantalla, periodo, funcion, temporizador = de_la_partida()[-1]
        assert pantalla is segunda
        assert periodo == 0.05
        assert funcion == segunda.tic
        assert temporizador is segunda.temporizador

        segunda.temporizador.pause()
        juego = _juego(segunda)
        antes = len(juego.registro)
        reloj.mover(0.5)
        assert callable(funcion)
        funcion()
        assert juego.registro[antes:] == [("avanzar", pytest.approx(0.5))]


# Reiniciar sustituye la pantalla; salir la retira


@pytest.mark.parametrize("desde_la_pausa", [False, True], ids=["jugando", "pausa"])
@pytest.mark.parametrize("orden", ["r", "escape"])
async def test_reiniciar_sustituye_la_pantalla_y_salir_la_retira(
    orden: str, desde_la_pausa: bool
) -> None:
    app, _ = _app()
    async with app.run_test(size=GRANDE) as pilot:
        anterior = await _abrir(pilot)
        if desde_la_pausa:
            await pilot.press("p")
        await pilot.press(orden, "s")
        await pilot.pause()
        if orden == "r":
            assert isinstance(app.screen, PantallaJuego)
            assert app.screen is not anterior
            assert anterior not in app.screen_stack
            assert _partidas(app) == [app.screen]
        else:
            assert isinstance(app.screen, Menu)
            assert _partidas(app) == []


# Encoger antes de que la partida se monte


@pytest.mark.parametrize("termina", [False, True], ids=["sigue", "termina"])
async def test_encoger_antes_de_montarse_la_partida(
    termina: bool, monkeypatch: pytest.MonkeyPatch
) -> None:
    """La App atiende un `Resize` entre `push_screen` y el `on_mount` de la partida."""
    opciones: list[dict[str, object]] = []
    paradas: list[Timer] = []
    set_interval = PantallaJuego.set_interval
    stop = Timer.stop

    def espia(
        self: PantallaJuego, interval: float, callback: object = None, **kw: object
    ) -> Timer:
        if not kw.get("name"):
            opciones.append(kw)
        return set_interval(self, interval, callback, **kw)  # type: ignore[arg-type]

    def parar(self: Timer) -> None:
        paradas.append(self)
        stop(self)

    monkeypatch.setattr(PantallaJuego, "set_interval", espia)
    monkeypatch.setattr(Timer, "stop", parar)
    app, reloj = _app(reloj=RelojManual(1000.0))
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = PantallaJuego(app.catalogo[0], 1, reloj)
        juego = _juego(pantalla)
        if termina:
            juego.terminar_en_el_siguiente_avanzar()
        app.push_screen(pantalla)
        assert not pantalla.is_mounted
        app.on_resize(events.Resize(Size(*PEQUENO), Size(*PEQUENO)))
        await pilot.pause()
        assert pantalla.is_mounted
        assert juego.avances == [pytest.approx(0.0)]
        assert opciones == [{"pause": True}]
        if termina:
            assert pantalla.estado is TERMINADA
            assert _encima(app, pantalla) == (PantallaFin, PantallaPequena)
            assert pantalla.temporizador in paradas
        else:
            assert pantalla.estado is DETENIDA
            assert _encima(app, pantalla) == (PantallaPausa, PantallaPequena)
            assert pantalla.tablero.tapado
            assert pantalla.temporizador not in paradas


# El tiempo detenido no cuenta


@pytest.mark.parametrize(
    ("detener", "volver"),
    [
        (("p",), ("p",)),
        (("question_mark",), ("escape", "p")),
        (("r",), ("n",)),
        (("encoger",), ("agrandar", "p")),
    ],
    ids=["pausa", "ayuda", "confirmar", "pequena"],
)
async def test_el_tiempo_detenido_no_cuenta(
    detener: tuple[str, ...],
    volver: tuple[str, ...],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    app, reloj = _app(reloj=RelojManual(10.0))
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await _abrir(pilot)
        llamadas = _espiar_temporizador(pantalla, monkeypatch)
        juego = _juego(pantalla)
        for evento in detener:
            await _evento(pilot, pantalla, evento)
        assert pantalla.estado is DETENIDA
        assert llamadas == ["pause"]
        detenido = len(juego.registro)
        reloj.mover(10.0)
        for evento in volver:
            await _evento(pilot, pantalla, evento)
        assert juego.registro[detenido:] == []
        assert pantalla.estado is EN_MARCHA
        assert reloj() == 20.0
        reloj.mover(0.05)
        pantalla.tic()
        assert juego.registro[detenido:] == [("avanzar", pytest.approx(0.05))]


# Semillas de la sesión


async def test_las_partidas_usan_las_semillas_de_la_sesion_en_orden() -> None:
    creados: list[JuegoFalso] = []
    catalogo = (
        entrada_falsa("uno", "Uno", creados=creados),
        entrada_falsa("dos", "Dos", creados=creados),
    )
    app = Recreativa(catalogo=catalogo, semilla=100, reloj=RelojManual())
    async with app.run_test(size=GRANDE) as pilot:
        await _abrir(pilot)
        await pilot.press("r", "s")
        await pilot.pause()
        await pilot.press("escape", "s")
        await pilot.pause()
        assert isinstance(app.screen, Menu)
        await pilot.press("down")
        await _abrir(pilot)
        assert [j.semilla for j in creados] == [100, 101, 102]


async def test_sin_semilla_cada_partida_tiene_una_al_azar() -> None:
    creados: list[JuegoFalso] = []
    app, _ = _app(entrada_falsa(creados=creados))
    async with app.run_test(size=GRANDE) as pilot:
        await _abrir(pilot)
        await pilot.press("r", "s")
        await pilot.pause()
        assert len(creados) == 2
        assert all(isinstance(j.semilla, int) for j in creados)


# Teclas de Textual desactivadas en la partida


@pytest.mark.parametrize("tecla", ["ctrl+q", "ctrl+c", "ctrl+p", "tab", "shift+tab"])
async def test_las_teclas_de_textual_no_hacen_nada_en_la_partida(tecla: str) -> None:
    app, _ = _app()
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await _abrir(pilot)
        antes = (
            app.screen,
            tuple(app.screen_stack),
            app.focused,
            len(app._notifications),
        )
        await pilot.press(tecla)
        await pilot.pause()
        assert app.is_running
        assert app.screen is pantalla
        assert (
            app.screen,
            tuple(app.screen_stack),
            app.focused,
            len(app._notifications),
        ) == antes
        assert not app.screen.query("CommandPalette")


# El almacén: ninguna partida abandonada guarda (T-04)


@pytest.mark.parametrize("desde_la_pausa", [False, True], ids=["jugando", "pausa"])
@pytest.mark.parametrize("orden", ["r", "escape"])
async def test_la_partida_abandonada_no_guarda_su_marca(
    orden: str, desde_la_pausa: bool
) -> None:
    almacen = AlmacenEspia()
    app, _ = _app(entrada_falsa(marca=5), almacen=almacen)
    assert app.almacen is almacen
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await _abrir(pilot)
        assert pantalla.juego.marca == 5
        assert _pares(_marca_visible(pantalla))["Puntos"] == "5"
        tablas = dict(almacen.tablas)
        if desde_la_pausa:
            await pilot.press("p")
        await pilot.press(orden, "s")
        await pilot.pause()
        assert almacen.guardados == []
        assert dict(almacen.tablas) == tablas


def test_el_almacen_por_defecto_es_uno_real() -> None:
    assert isinstance(Recreativa().almacen, Almacen)


# El dibujo del tablero


@pytest.mark.parametrize("celda", list(Celda), ids=lambda c: c.name)
def test_cada_celda_tiene_su_dibujo_de_dos_caracteres_y_el_cursor_se_marca(
    celda: Celda,
) -> None:
    filas = ((celda, celda),)
    assert len(DIBUJO[celda]) == 2
    sin_cursor = dibujar(filas, None)
    con_cursor = dibujar(filas, (0, 1))
    assert sin_cursor.plain == DIBUJO[celda] * 2
    assert con_cursor.plain == DIBUJO[celda] * 2
    # Solo las formas de Derrumbe llevan color (T-07); el cursor va en la 2.ª casilla.
    color = COLORES.get(celda)
    propios = [] if color is None else [(0, 2, color)]
    assert _spans(sin_cursor) == propios + ([] if color is None else [(2, 4, color)])
    assert _spans(con_cursor) == propios + [(2, 4, ESTILO_CURSOR)]
    tapado = dibujar(filas, (0, 1), tapado=True)
    assert tapado.plain == TAPADA * 2
    assert tapado.spans == []


def _spans(texto: Text) -> list[tuple[int, int, str]]:
    return [(s.start, s.end, str(s.style)) for s in texto.spans]


def test_el_dibujo_tiene_una_linea_por_fila() -> None:
    filas = ((Celda.VACIA, Celda.MINA), (Celda.NUMERO_1, Celda.LIBRE))
    texto = dibujar(filas, None)
    assert texto.plain.split("\n") == [
        DIBUJO[Celda.VACIA] + DIBUJO[Celda.MINA],
        DIBUJO[Celda.NUMERO_1] + DIBUJO[Celda.LIBRE],
    ]


# La línea de marca (V1 R-29)


async def test_la_linea_de_marca_dice_cada_etiqueta_con_su_valor(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    app, reloj = _app()
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await _abrir(pilot)
        assert _pares(_marca_visible(pantalla)) == {"Puntos": "0", "Tiempo": "0,0"}
        _espiar_temporizador(pantalla, monkeypatch)
        await pilot.press("m")
        await pilot.pause()
        assert _pares(_marca_visible(pantalla)) == {"Puntos": "5", "Tiempo": "0,0"}
        reloj.mover(0.5)
        pantalla.tic()
        await pilot.pause()
        assert _pares(_marca_visible(pantalla)) == {"Puntos": "5", "Tiempo": "0,5"}


# Tecla propia que sustituye a una flecha (V3 R-16)


async def test_una_tecla_propia_sustituye_a_la_flecha(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    entrada = entrada_falsa(teclas=(TeclaPropia("up", Accion.GIRAR, "Girar"),))
    app, _ = _app(entrada)
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await _abrir(pilot)
        _espiar_temporizador(pantalla, monkeypatch)
        juego = _juego(pantalla)
        await pilot.press("up", "down")
        assert juego.acciones == [Accion.GIRAR, Accion.ABAJO]


# El estado y el temporizador son los de la spec


async def test_estado_y_temporizador_de_la_pantalla() -> None:
    assert [e.name for e in EstadoPartida] == ["EN_MARCHA", "DETENIDA", "TERMINADA"]
    app, _ = _app()
    async with app.run_test(size=GRANDE) as pilot:
        pantalla = await _abrir(pilot)
        assert isinstance(pantalla.estado, EstadoPartida)
        assert pantalla.temporizador in pantalla._timers
