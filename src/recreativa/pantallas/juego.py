"""La pantalla de juego, común a todos los juegos (hito-1.md#pantalla-de-juego).

Sigue la tabla de «Estados de la partida»: cada tecla o evento hace sus pasos (poner al
día, fin, detener y reanudar), cada uno con un único método que no hace nada fuera de
su estado. Lo que se abre encima (pausa, ayuda, confirmación y, al terminar, la ventana
de fin) lo apila y lo retira esta pantalla; el aviso de terminal pequeña lo pone y lo
quita la App.
"""

import random
import time
from collections.abc import Callable, Mapping
from datetime import date
from enum import Enum, auto
from typing import Protocol

from textual import events
from textual.app import ComposeResult
from textual.containers import Center, Container, Horizontal, Vertical
from textual.screen import Screen
from textual.timer import Timer
from textual.widgets import Static

from recreativa.catalogo import EntradaJuego
from recreativa.pantallas.ayuda import PantallaAyuda
from recreativa.pantallas.confirmar import PantallaConfirmar
from recreativa.pantallas.fin import PantallaFin
from recreativa.pantallas.pausa import PantallaPausa
from recreativa.pantallas.tablero import ANCHO_CASILLA, Tablero, VistaPrevia
from recreativa.reglas.juego import Accion
from recreativa.reglas.records import Tabla
from recreativa.teclas import Orden, Respuesta, mapa_partida

PERIODO = 0.05
"""Segundos entre dos `tic` del temporizador."""

TECLAS = "Flechas: mover · P: pausa · R: reiniciar · Esc: menú · ?: ayuda"
"""La línea de ayuda corta, debajo de la marca."""

SEPARADOR_MARCA = "   "
"""Entre dos pares de la línea de marca."""

ANCHO_BORDE = 1
"""Columnas del borde del marco, a cada lado."""

ANCHO_PANEL = 36
"""Columnas del panel de la derecha (`#panel`), en los juegos con vista previa."""


class AlmacenDeRecords(Protocol):
    """Lo que la partida y la App usan de un almacén: la interfaz de `Almacen`
    (hito-1.md#récords)."""

    def cargar(self) -> str | None: ...

    @property
    def tablas(self) -> Mapping[str, Tabla]: ...

    def guardar_marca(
        self, id_juego: str, marca: int, fecha: date, menor_es_mejor: bool
    ) -> tuple[int | None, str | None]: ...


class EstadoPartida(Enum):
    """Los tres estados de una partida (hito-1.md#estados-de-la-partida)."""

    EN_MARCHA = auto()
    DETENIDA = auto()
    TERMINADA = auto()


def semilla_al_azar() -> int:
    """Una semilla para una partida, cuando la App no fija las de la sesión."""
    return random.SystemRandom().getrandbits(32)


def texto_marca(marcador: tuple[tuple[str, str], ...]) -> str:
    """La línea de marca: «Etiqueta: valor» de cada par, separados."""
    return SEPARADOR_MARCA.join(f"{etiqueta}: {valor}" for etiqueta, valor in marcador)


class PantallaJuego(Screen[None], inherit_bindings=False):
    """Una partida de un juego del catálogo, con su temporizador y su tablero."""

    DEFAULT_CSS = """
    PantallaJuego {
        align: center middle;
    }
    PantallaJuego #marco {
        width: auto;
        height: auto;
        border: round $secondary;
    }
    PantallaJuego #marca, PantallaJuego #teclas {
        width: 100%;
        height: 1;
        text-align: center;
    }
    PantallaJuego #mesa {
        width: auto;
        height: auto;
    }
    PantallaJuego #panel {
        height: auto;
        padding: 0 2;
    }
    PantallaJuego #panel #marca {
        text-align: left;
    }
    PantallaJuego #panel #vista {
        margin: 1 0;
    }
    """

    def __init__(
        self,
        entrada: EntradaJuego,
        semilla: int,
        reloj: Callable[[], float] = time.monotonic,
        *,
        semillas: Callable[[], int] = semilla_al_azar,
        almacen: AlmacenDeRecords | None = None,
        hoy: Callable[[], date] = date.today,
    ) -> None:
        """`semillas` da la semilla de la partida siguiente, al reiniciar; al terminar,
        la marca se guarda en `almacen` (si lo hay) con la fecha de `hoy()`."""
        super().__init__()
        self.entrada = entrada
        self.semilla = semilla
        self.reloj = reloj
        self._semillas = semillas
        self.almacen = almacen
        self.hoy = hoy
        self.juego = entrada.crear(semilla)
        self.estado = EstadoPartida.EN_MARCHA
        self._teclas = mapa_partida(entrada)
        self._referencia = reloj()
        """Lo que daba `reloj` la última vez que el juego recibió el tiempo."""
        self._temporizador: Timer | None = None
        self.tablero = Tablero(self.juego, id="tablero")
        self.vista = (
            VistaPrevia(self.juego, id="vista")
            if self.juego.vista_previa() is not None
            else None
        )
        """La vista previa del panel, o `None` si el juego no tiene (V3 R-19)."""
        self._marca = Static(
            texto_marca(self.juego.marcador()), id="marca", markup=False
        )

    @property
    def temporizador(self) -> Timer:
        """El temporizador de la partida (lo que da `set_interval`), al montarse."""
        if self._temporizador is None:
            raise RuntimeError("la pantalla de juego aún no se ha montado")
        return self._temporizador

    def compose(self) -> ComposeResult:
        if self.vista is None:
            with Center(), Container(id="marco"):
                yield self.tablero
            yield self._marca
        else:
            with Center(), Horizontal(id="mesa"):
                with Container(id="marco"):
                    yield self.tablero
                panel = Vertical(id="panel")
                panel.styles.width = ANCHO_PANEL  # lo usa también `ancho_partida`
                with panel:
                    yield Static("Siguiente", id="titulo-vista", markup=False)
                    yield self.vista
                    yield self._marca
        yield Static(TECLAS, id="teclas", markup=False)

    def on_mount(self) -> None:
        # Un `Resize` puede llegar a la App antes que este `on_mount` (`al_encoger`):
        # el temporizador nace en el estado que tenga ya la partida.
        en_marcha = self.estado is EstadoPartida.EN_MARCHA
        if en_marcha:
            self._referencia = self.reloj()
        self._temporizador = self.set_interval(PERIODO, self.tic, pause=not en_marcha)
        if self.estado is EstadoPartida.TERMINADA:
            self._temporizador.stop()

    # El tiempo

    def tic(self) -> None:
        """Pasa al juego lo transcurrido desde la referencia anterior (en marcha)."""
        if self.estado is not EstadoPartida.EN_MARCHA:
            return
        ahora = self.reloj()
        segundos = ahora - self._referencia
        self._referencia = ahora
        self.avanzar(segundos)

    def avanzar(self, segundos: float) -> None:
        """Pasa `segundos` al juego, redibuja y, si ha terminado, procesa el fin."""
        if self.estado is not EstadoPartida.EN_MARCHA:
            return
        self.juego.avanzar(segundos)
        self._redibujar()
        self.terminar()

    def _tapar(self, tapado: bool) -> None:
        """Tapa o destapa el tablero y, si la hay, la vista previa."""
        self.tablero.tapado = tapado
        if self.vista is not None:
            self.vista.tapado = tapado

    def _redibujar(self) -> None:
        self.tablero.refresh()
        if self.vista is not None:
            self.vista.refresh()
        self._marca.update(texto_marca(self.juego.marcador()))

    # Los cuatro pasos de la tabla

    def poner_al_dia(self) -> None:
        """Llama a `tic()`: el juego recibe el tiempo hasta ahora (en marcha)."""
        if self.estado is EstadoPartida.EN_MARCHA:
            self.tic()

    def terminar(self) -> None:
        """El fin (en marcha y con el juego terminado): para el temporizador, guarda la
        marca si la hay y abre la ventana de fin."""
        if self.estado is not EstadoPartida.EN_MARCHA or not self.juego.terminada:
            return
        self.estado = EstadoPartida.TERMINADA
        if self._temporizador is not None:
            self._temporizador.stop()
        self._tapar(False)
        self._redibujar()
        marca = self.juego.marca
        puesto, aviso = self._guardar(marca)
        self.app.push_screen(
            PantallaFin(
                ganada=self.juego.ganada,
                marca=None if marca is None else self.entrada.formato_marca(marca),
                puesto=puesto,
                aviso=aviso,
                ordenes={t: v for t, v in self._teclas.items() if isinstance(v, Orden)},
                al_orden=self._orden_terminada,
                ancho_partida=self.ancho_partida(),
            )
        )

    def _guardar(self, marca: int | None) -> tuple[int | None, str | None]:
        """Guarda la marca, solo si la hay, y devuelve el puesto y el aviso."""
        if marca is None or self.almacen is None:
            return None, None
        return self.almacen.guardar_marca(
            self.entrada.id, marca, self.hoy(), self.entrada.menor_es_mejor
        )

    def ancho_partida(self) -> int:
        """Columnas que ocupa la partida centrada: el marco y, si lo hay, el panel."""
        columnas = max((len(fila) for fila in self.juego.tablero()), default=0)
        ancho = ANCHO_CASILLA * columnas + 2 * ANCHO_BORDE
        return ancho + (ANCHO_PANEL if self.vista is not None else 0)

    def detener(self) -> None:
        """Pausa el temporizador y tapa el tablero (en marcha)."""
        if self.estado is not EstadoPartida.EN_MARCHA:
            return
        self.estado = EstadoPartida.DETENIDA
        if self._temporizador is not None:
            self._temporizador.pause()
        self._tapar(True)

    def reanudar(self) -> None:
        """Toma una referencia de tiempo nueva, reanuda y destapa (detenida)."""
        if self.estado is not EstadoPartida.DETENIDA:
            return
        self.estado = EstadoPartida.EN_MARCHA
        self._referencia = self.reloj()
        if self._temporizador is not None:
            self._temporizador.resume()
        self._tapar(False)

    # Teclas y eventos

    def on_key(self, evento: events.Key) -> None:
        valor = self._teclas.get(evento.key)
        if valor is None:
            return
        evento.stop()
        if self.estado is EstadoPartida.TERMINADA:
            return  # encima está la ventana de fin, que atiende `R` y `Esc`
        self.poner_al_dia()
        if self.estado is not EstadoPartida.EN_MARCHA:
            return  # el juego ha terminado al ponerlo al día: la tecla no hace nada más
        if isinstance(valor, Accion):
            self.juego.accion(valor)
            self._redibujar()
            self.terminar()
            return
        self.detener()
        if valor is Orden.PAUSA:
            self._abrir_pausa()
        elif valor is Orden.AYUDA:
            self._abrir_pausa()
            self.app.push_screen(PantallaAyuda(self.entrada))
        else:
            self._abrir_confirmacion(valor)

    def al_encoger(self) -> None:
        """La terminal pasa a menos de 80×24; la App pone el aviso encima después.

        En marcha, pone al día y, si el juego no ha terminado, detiene y abre la pausa.
        """
        if self.estado is not EstadoPartida.EN_MARCHA:
            return
        self.poner_al_dia()
        if self.estado is EstadoPartida.EN_MARCHA:
            self.detener()
            self._abrir_pausa()

    # Lo que se abre encima

    def _abrir_pausa(self) -> None:
        self.app.push_screen(PantallaPausa(self.entrada, self._orden_en_pausa))

    def _abrir_confirmacion(self, orden: Orden) -> None:
        self.app.push_screen(PantallaConfirmar(orden, self._respuesta))

    def _orden_en_pausa(self, orden: Orden) -> None:
        if orden is Orden.PAUSA:
            self.app.pop_screen()
            self.reanudar()
        elif orden is Orden.AYUDA:
            self.app.push_screen(PantallaAyuda(self.entrada))
        else:
            self._abrir_confirmacion(orden)

    def _orden_terminada(self, orden: Orden) -> None:
        """`R` y `Esc` con la partida terminada (ventana de fin), sin confirmar."""
        if orden is Orden.REINICIAR or orden is Orden.SALIR:
            self._retirar_lo_de_encima()
            self._salir_o_reiniciar(orden)

    def _respuesta(self, orden: Orden, respuesta: Respuesta) -> None:
        if respuesta is Respuesta.SI:
            self._retirar_lo_de_encima()
            self._salir_o_reiniciar(orden)
            return
        self.app.pop_screen()
        if self.app.screen is self:
            self.reanudar()  # debajo estaba la partida; si era la pausa, sigue en ella

    def _salir_o_reiniciar(self, orden: Orden) -> None:
        """Con esta pantalla arriba: la sustituye por una partida nueva del mismo juego,
        con la semilla siguiente (`R`), o la retira y se vuelve al menú (`Esc`)."""
        if orden is Orden.REINICIAR:
            self.app.switch_screen(
                PantallaJuego(
                    self.entrada,
                    self._semillas(),
                    self.reloj,
                    semillas=self._semillas,
                    almacen=self.almacen,
                    hoy=self.hoy,
                )
            )
        else:
            self.app.pop_screen()

    def _retirar_lo_de_encima(self) -> None:
        """Retira las superpuestas, hasta que esta pantalla queda arriba."""
        while self.app.screen is not self:
            self.app.pop_screen()
