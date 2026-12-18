"""Base: interfaz `Juego`, catálogo y mapa de teclas (T-01, hito-1.md#base)."""

import dataclasses
import random
import typing

import pytest

from recreativa import catalogo
from recreativa.catalogo import CATALOGO, EntradaJuego, TeclaPropia
from recreativa.reglas.juego import Accion, Celda, Juego
from recreativa.teclas import (
    COMUNES,
    CONFIRMACION,
    MENU,
    Orden,
    OrdenMenu,
    Respuesta,
    mapa,
    mapa_partida,
    nombre_visible,
    teclas_partida,
    texto_ayuda,
)


class JuegoPrueba:
    """Juego mínimo que cumple `Juego`: 2×3 casillas, con comida en una al azar."""

    def __init__(self, semilla: int) -> None:
        self._azar = random.Random(semilla)
        self._comida = (self._azar.randrange(2), self._azar.randrange(3))
        self._tiempo = 0.0
        self._acciones: list[Accion] = []

    def accion(self, a: Accion) -> None:
        self._acciones.append(a)

    def avanzar(self, segundos: float) -> None:
        self._tiempo += segundos

    def tablero(self) -> tuple[tuple[Celda, ...], ...]:
        return tuple(
            tuple(
                Celda.COMIDA if (f, c) == self._comida else Celda.VACIA
                for c in range(3)
            )
            for f in range(2)
        )

    def cursor(self) -> tuple[int, int] | None:
        return None

    def marcador(self) -> tuple[tuple[str, str], ...]:
        return (("Acciones", str(len(self._acciones))),)

    def vista_previa(self) -> tuple[tuple[Celda, ...], ...] | None:
        return None

    @property
    def terminada(self) -> bool:
        return Accion.SOLTAR in self._acciones

    @property
    def ganada(self) -> bool:
        return False

    @property
    def marca(self) -> int | None:
        return len(self._acciones) if self.terminada else None


def _formato(marca: int) -> str:
    return f"{marca} puntos"


def _entrada(
    id_juego: str = "prueba",
    nombre: str = "Prueba",
    teclas: tuple[TeclaPropia, ...] = (),
) -> EntradaJuego:
    return EntradaJuego(
        id=id_juego,
        nombre=nombre,
        crear=JuegoPrueba,
        menor_es_mejor=False,
        teclas=teclas,
        formato_marca=_formato,
    )


GIRAR_CON_ARRIBA = (TeclaPropia("up", Accion.GIRAR, "Girar"),)


# --- reglas/juego.py ---


def test_el_juego_de_prueba_cumple_la_interfaz() -> None:
    j: Juego = JuegoPrueba(1)  # pyright comprueba la interfaz en esta anotación
    assert isinstance(j, Juego)
    assert len(j.tablero()) == 2
    j.accion(Accion.SOLTAR)
    assert j.terminada
    assert j.marca == 1


def test_el_protocolo_tiene_exactamente_sus_miembros() -> None:
    assert typing.get_protocol_members(Juego) == {
        "accion",
        "avanzar",
        "tablero",
        "cursor",
        "marcador",
        "vista_previa",
        "terminada",
        "ganada",
        "marca",
    }


@pytest.mark.parametrize("propiedad", ["terminada", "ganada", "marca"])
def test_terminada_ganada_y_marca_son_propiedades(propiedad: str) -> None:
    assert isinstance(getattr(Juego, propiedad), property)


def test_acciones() -> None:
    assert [a.name for a in Accion] == [
        "ARRIBA",
        "ABAJO",
        "IZQUIERDA",
        "DERECHA",
        "DESCUBRIR",
        "MARCAR",
        "GIRAR",
        "SOLTAR",
    ]


def test_celdas_con_una_forma_por_pieza_de_derrumbe() -> None:
    assert [c.name for c in Celda] == [
        "VACIA",
        "CABEZA",
        "CUERPO",
        "COMIDA",
        "OCULTA",
        "BANDERA",
        "MINA",
        "LIBRE",
        *(f"NUMERO_{n}" for n in range(1, 9)),
        *(f"FORMA_{f}" for f in "IOTSZJL"),
    ]
    assert len(Celda) == 23


def test_misma_semilla_mismo_juego_de_prueba() -> None:
    assert JuegoPrueba(7).tablero() == JuegoPrueba(7).tablero()


# --- catalogo.py ---


def test_entrada_juego_tiene_sus_campos_en_orden() -> None:
    assert [f.name for f in dataclasses.fields(EntradaJuego)] == [
        "id",
        "nombre",
        "crear",
        "menor_es_mejor",
        "teclas",
        "formato_marca",
    ]


@pytest.mark.parametrize(
    ("campo", "valor"),
    [
        ("id", "otro"),
        ("nombre", "Otro"),
        ("crear", JuegoPrueba),
        ("menor_es_mejor", True),
        ("teclas", ()),
        ("formato_marca", str),
    ],
)
def test_entrada_juego_es_congelada(campo: str, valor: object) -> None:
    entrada = _entrada()
    with pytest.raises(dataclasses.FrozenInstanceError):
        setattr(entrada, campo, valor)


def test_tecla_propia_es_congelada() -> None:
    with pytest.raises(dataclasses.FrozenInstanceError):
        GIRAR_CON_ARRIBA[0].tecla = "down"  # type: ignore[misc]


def test_la_entrada_crea_un_juego_con_la_semilla() -> None:
    entrada = _entrada()
    juego = entrada.crear(3)
    assert isinstance(juego, Juego)
    assert juego.tablero() == JuegoPrueba(3).tablero()
    assert entrada.formato_marca(5) == "5 puntos"


def test_catalogo_es_una_tupla_de_entradas_con_ids_unicos() -> None:
    assert isinstance(CATALOGO, tuple)
    assert all(isinstance(entrada, EntradaJuego) for entrada in CATALOGO)
    ids = [entrada.id for entrada in CATALOGO]
    assert len(ids) == len(set(ids)), f"ids repetidos en CATALOGO: {ids}"


def test_catalogo_es_el_del_modulo() -> None:
    assert CATALOGO is catalogo.CATALOGO


def problemas_de_teclas(entrada: EntradaJuego) -> list[str]:
    """Lo que no cuadra en las teclas propias de una entrada del catálogo.

    Una tecla propia no puede repetirse, y el juego tiene que seguir teniendo alguna
    tecla para cada orden común (pausa, reiniciar, salir y ayuda) tras sustituir.
    """
    problemas: list[str] = []
    teclas = [t.tecla for t in entrada.teclas]
    problemas += [
        f"tecla repetida: {t}"
        for t in sorted({t for t in teclas if teclas.count(t) > 1})
    ]
    quedan = set(mapa_partida(entrada).values())
    problemas += [f"sin tecla para {o.value}" for o in Orden if o not in quedan]
    return problemas


@pytest.mark.parametrize(
    ("teclas", "esperados"),
    [
        (GIRAR_CON_ARRIBA, []),
        ((TeclaPropia("p", Accion.SOLTAR, "Soltar"),), []),
        (
            (
                TeclaPropia("m", Accion.MARCAR, "Marcar"),
                TeclaPropia("m", Accion.DESCUBRIR, "Descubrir"),
            ),
            ["tecla repetida: m"],
        ),
        ((TeclaPropia("escape", Accion.SOLTAR, "Soltar"),), ["sin tecla para salir"]),
        (
            (TeclaPropia("question_mark", Accion.GIRAR, "Girar"),),
            ["sin tecla para ayuda"],
        ),
    ],
)
def test_problemas_de_teclas(
    teclas: tuple[TeclaPropia, ...], esperados: list[str]
) -> None:
    assert problemas_de_teclas(_entrada(teclas=teclas)) == esperados


def test_las_teclas_propias_del_catalogo_cuadran() -> None:
    problemas = {e.id: problemas_de_teclas(e) for e in CATALOGO}
    assert {id_juego: p for id_juego, p in problemas.items() if p} == {}


# --- teclas.py ---


@pytest.mark.parametrize(
    ("tecla", "esperada"),
    [
        ("up", Accion.ARRIBA),
        ("down", Accion.ABAJO),
        ("left", Accion.IZQUIERDA),
        ("right", Accion.DERECHA),
        ("p", Orden.PAUSA),
        ("P", Orden.PAUSA),
        ("r", Orden.REINICIAR),
        ("R", Orden.REINICIAR),
        ("escape", Orden.SALIR),
        ("question_mark", Orden.AYUDA),
    ],
)
def test_mapa_de_la_partida(tecla: str, esperada: Accion | Orden) -> None:
    assert mapa(COMUNES)[tecla] is esperada
    assert mapa_partida(_entrada())[tecla] is esperada


def test_la_partida_no_tiene_mas_teclas_comunes() -> None:
    assert set(mapa_partida(_entrada())) == {
        "up",
        "down",
        "left",
        "right",
        "p",
        "P",
        "r",
        "R",
        "escape",
        "question_mark",
    }


@pytest.mark.parametrize(
    ("tecla", "esperada"),
    [("up", OrdenMenu.SUBIR), ("down", OrdenMenu.BAJAR), ("enter", OrdenMenu.ELEGIR)],
)
def test_mapa_del_menu(tecla: str, esperada: OrdenMenu) -> None:
    assert mapa(MENU)[tecla] is esperada


def test_el_menu_no_tiene_mas_teclas() -> None:
    assert set(mapa(MENU)) == {"up", "down", "enter"}


@pytest.mark.parametrize(
    ("tecla", "esperada"),
    [
        ("s", Respuesta.SI),
        ("S", Respuesta.SI),
        ("n", Respuesta.NO),
        ("N", Respuesta.NO),
        ("escape", Respuesta.NO),
    ],
)
def test_mapa_de_la_confirmacion(tecla: str, esperada: Respuesta) -> None:
    assert mapa(CONFIRMACION)[tecla] is esperada


def test_la_confirmacion_no_tiene_mas_teclas() -> None:
    assert set(mapa(CONFIRMACION)) == {"s", "S", "n", "N", "escape"}


def test_las_ordenes_valen_como_nombres_de_accion_de_textual() -> None:
    for orden in (*Orden, *OrdenMenu, *Respuesta):
        assert orden.value.isidentifier()
        assert orden.value == orden.value.lower()
        assert orden == orden.value


def test_una_tecla_propia_sustituye_a_la_comun_solo_en_su_juego() -> None:
    bloques = _entrada("bloques", "Bloques", GIRAR_CON_ARRIBA)
    otro = _entrada("otro", "Otro")
    assert mapa_partida(bloques)["up"] is Accion.GIRAR
    assert mapa_partida(otro)["up"] is Accion.ARRIBA
    assert mapa_partida(bloques)["down"] is Accion.ABAJO
    assert mapa(COMUNES)["up"] is Accion.ARRIBA


def test_las_teclas_de_la_partida_no_repiten_la_sustituida() -> None:
    teclas = teclas_partida(_entrada(teclas=GIRAR_CON_ARRIBA))
    assert [t.tecla for t in teclas].count("up") == 1
    assert teclas[-1].tecla == "up"
    assert teclas[-1].accion is Accion.GIRAR
    assert teclas[-1].descripcion == "Girar"


def test_una_tecla_propia_nueva_se_anade() -> None:
    entrada = _entrada(teclas=(TeclaPropia("space", Accion.SOLTAR, "Soltar"),))
    teclas = mapa_partida(entrada)
    assert teclas["space"] is Accion.SOLTAR
    assert teclas["up"] is Accion.ARRIBA


@pytest.mark.parametrize(
    ("tecla", "visible"),
    [
        ("up", "↑"),
        ("down", "↓"),
        ("left", "←"),
        ("right", "→"),
        ("escape", "Esc"),
        ("question_mark", "?"),
        ("space", "Espacio"),
        ("enter", "Enter"),
        ("p", "p"),
        ("P", "P"),
    ],
)
def test_nombre_visible(tecla: str, visible: str) -> None:
    assert nombre_visible(tecla) == visible


def test_ayuda_con_una_tecla_propia_que_sustituye_a_una_comun() -> None:
    entrada = _entrada(teclas=GIRAR_CON_ARRIBA)
    assert texto_ayuda(entrada) == "\n".join(
        [
            "Teclas comunes",
            "  ↓     Mover abajo",
            "  ←     Mover a la izquierda",
            "  →     Mover a la derecha",
            "  p, P  Pausar y reanudar",
            "  r, R  Reiniciar la partida",
            "  Esc   Salir al menú",
            "  ?     Ver la ayuda",
            "Teclas de Prueba",
            "  ↑     Girar",
        ]
    )
    assert "Mover arriba" not in texto_ayuda(entrada)


def test_ayuda_sin_teclas_propias() -> None:
    assert texto_ayuda(_entrada()) == "\n".join(
        [
            "Teclas comunes",
            "  ↑     Mover arriba",
            "  ↓     Mover abajo",
            "  ←     Mover a la izquierda",
            "  →     Mover a la derecha",
            "  p, P  Pausar y reanudar",
            "  r, R  Reiniciar la partida",
            "  Esc   Salir al menú",
            "  ?     Ver la ayuda",
        ]
    )


def test_ayuda_si_solo_se_sustituye_una_de_las_dos_letras() -> None:
    entrada = _entrada(teclas=(TeclaPropia("p", Accion.SOLTAR, "Soltar"),))
    lineas = texto_ayuda(entrada).splitlines()
    assert "  P     Pausar y reanudar" in lineas
    assert lineas[-2:] == ["Teclas de Prueba", "  p     Soltar"]


def test_ayuda_agrupa_teclas_y_alinea_las_largas() -> None:
    entrada = _entrada(
        nombre="Minas",
        teclas=(
            TeclaPropia("space", Accion.DESCUBRIR, "Descubrir"),
            TeclaPropia("m", Accion.MARCAR, "Marcar"),
            TeclaPropia("M", Accion.MARCAR, "Marcar"),
        ),
    )
    assert texto_ayuda(entrada) == "\n".join(
        [
            "Teclas comunes",
            "  ↑        Mover arriba",
            "  ↓        Mover abajo",
            "  ←        Mover a la izquierda",
            "  →        Mover a la derecha",
            "  p, P     Pausar y reanudar",
            "  r, R     Reiniciar la partida",
            "  Esc      Salir al menú",
            "  ?        Ver la ayuda",
            "Teclas de Minas",
            "  Espacio  Descubrir",
            "  m, M     Marcar",
        ]
    )
