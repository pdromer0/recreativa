"""Reglas de Víbora y su entrada del catálogo (T-05, hito-1.md#juegos)."""

import pytest

from recreativa.catalogo import CATALOGO
from recreativa.reglas.juego import Accion, Celda, Juego
from recreativa.reglas.serpiente import PERIODO, Casilla, Serpiente

FILAS = 18
COLUMNAS = 30
CABEZA_INICIAL = (FILAS // 2, COLUMNAS // 2)

SEMILLA = 7


def casillas(juego: Juego, celda: Celda) -> list[Casilla]:
    """Las casillas del tablero que tienen `celda`, en orden de filas."""
    return [
        (f, c)
        for f, fila in enumerate(juego.tablero())
        for c, valor in enumerate(fila)
        if valor is celda
    ]


def cabeza(juego: Juego) -> Casilla:
    (casilla,) = casillas(juego, Celda.CABEZA)
    return casilla


def largo(juego: Juego) -> int:
    return len(casillas(juego, Celda.CABEZA)) + len(casillas(juego, Celda.CUERPO))


def puntos(juego: Juego) -> int:
    ((_, valor),) = juego.marcador()
    return int(valor)


def poner_comida(juego: Serpiente, casilla: Casilla) -> None:
    """Coloca la comida en una casilla libre para los casos que piden un sitio fijo."""
    assert casilla not in casillas(juego, Celda.CABEZA) + casillas(juego, Celda.CUERPO)
    juego._comida = casilla


def paso(juego: Serpiente, *flechas: Accion) -> None:
    """Pulsa las flechas y da exactamente un paso."""
    for flecha in flechas:
        juego.accion(flecha)
    juego.avanzar(PERIODO)


def nuevo(semilla: int = SEMILLA) -> Serpiente:
    """Una partida de 30×18 con la comida lejos de la fila de la cabeza."""
    juego = Serpiente(semilla)
    poner_comida(juego, (0, 0))
    return juego


# --- El catálogo ---------------------------------------------------------------------


def test_el_catalogo_incluye_la_vibora() -> None:
    (entrada,) = [e for e in CATALOGO if e.id == "serpiente"]
    assert entrada.nombre == "Víbora"
    assert entrada.menor_es_mejor is False
    assert entrada.teclas == ()
    assert isinstance(entrada.crear(1), Serpiente)


@pytest.mark.parametrize(
    ("marca", "texto"),
    [(0, "0 puntos"), (1, "1 punto"), (2, "2 puntos"), (10, "10 puntos")],
)
def test_formato_de_la_marca(marca: int, texto: str) -> None:
    (entrada,) = [e for e in CATALOGO if e.id == "serpiente"]
    assert entrada.formato_marca(marca) == texto


def test_la_serpiente_cumple_la_interfaz() -> None:
    assert isinstance(Serpiente(1), Juego)


# --- El comienzo ---------------------------------------------------------------------


def test_tablero_inicial() -> None:
    juego = Serpiente(SEMILLA)
    tablero = juego.tablero()
    assert len(tablero) == FILAS
    assert all(len(fila) == COLUMNAS for fila in tablero)
    fila, columna = CABEZA_INICIAL
    assert casillas(juego, Celda.CABEZA) == [(fila, columna)]
    assert casillas(juego, Celda.CUERPO) == [(fila, columna - 2), (fila, columna - 1)]
    assert len(casillas(juego, Celda.COMIDA)) == 1
    assert not juego.terminada
    assert not juego.ganada
    assert juego.marca is None


def test_tablero_de_otro_tamano() -> None:
    juego = Serpiente(SEMILLA, columnas=8, filas=5)
    assert len(juego.tablero()) == 5
    assert all(len(fila) == 8 for fila in juego.tablero())
    assert cabeza(juego) == (2, 4)
    assert casillas(juego, Celda.CUERPO) == [(2, 2), (2, 3)]


@pytest.mark.parametrize(("columnas", "filas"), [(3, 5), (10, 0), (0, 0)])
def test_un_tablero_demasiado_pequeno_da_error(columnas: int, filas: int) -> None:
    with pytest.raises(ValueError):
        Serpiente(SEMILLA, columnas=columnas, filas=filas)


# --- El tiempo -----------------------------------------------------------------------


@pytest.mark.parametrize(
    ("avances", "pasos"),
    [
        ([0.125], 1),
        ([0.1], 0),
        ([0.1, 0.05], 1),
        ([0.5], 4),
        ([0.124], 0),
        ([0.025] * 5, 1),
        # En coma flotante, diez veces 0,0125 suma 0,12499999999999999.
        ([0.0125] * 10, 1),
        ([0.1, 0.1, 0.1], 2),
        ([0.0], 0),
    ],
)
def test_avanza_una_casilla_cada_periodo_acumulando(
    avances: list[float], pasos: int
) -> None:
    juego = nuevo()
    for segundos in avances:
        juego.avanzar(segundos)
    assert cabeza(juego) == (CABEZA_INICIAL[0], CABEZA_INICIAL[1] + pasos)


def test_un_avance_largo_equivale_a_muchos_cortos() -> None:
    largo_ = nuevo()
    largo_.avanzar(1.0)
    cortos = nuevo()
    for _ in range(20):
        cortos.avanzar(0.05)
    assert cabeza(largo_) == cabeza(cortos) == (9, 23)


# --- La comida -----------------------------------------------------------------------


def test_misma_semilla_misma_comida() -> None:
    for semilla in range(20):
        a, b = Serpiente(semilla), Serpiente(semilla)
        assert casillas(a, Celda.COMIDA) == casillas(b, Celda.COMIDA)


def test_la_comida_depende_de_la_semilla() -> None:
    posiciones = {tuple(casillas(Serpiente(s), Celda.COMIDA)) for s in range(20)}
    assert len(posiciones) > 5


def test_la_comida_nunca_aparece_sobre_la_serpiente() -> None:
    for semilla in range(200):
        juego = Serpiente(semilla)
        (comida,) = casillas(juego, Celda.COMIDA)
        assert comida not in casillas(juego, Celda.CABEZA)
        assert comida not in casillas(juego, Celda.CUERPO)
        assert 0 <= comida[0] < FILAS
        assert 0 <= comida[1] < COLUMNAS


def test_la_comida_nueva_nunca_aparece_sobre_la_serpiente() -> None:
    for semilla in range(200):
        juego = Serpiente(semilla, columnas=8, filas=3)
        for columna in (5, 6, 7):
            poner_comida(juego, (1, columna))
            paso(juego)
            assert not juego.terminada
            (comida,) = casillas(juego, Celda.COMIDA)
            assert comida not in casillas(juego, Celda.CABEZA)
            assert comida not in casillas(juego, Celda.CUERPO)


def test_comer_suma_un_punto_crece_y_pone_comida_nueva() -> None:
    juego = nuevo()
    poner_comida(juego, (9, 16))
    paso(juego)
    assert cabeza(juego) == (9, 16)
    assert puntos(juego) == 1
    assert largo(juego) == 4
    assert casillas(juego, Celda.CUERPO) == [(9, 13), (9, 14), (9, 15)]
    (comida,) = casillas(juego, Celda.COMIDA)
    assert comida != (9, 16)
    assert not juego.terminada


def test_sin_comer_no_crece_ni_suma() -> None:
    juego = nuevo()
    paso(juego)
    assert largo(juego) == 3
    assert puntos(juego) == 0
    assert casillas(juego, Celda.CUERPO) == [(9, 14), (9, 15)]


# --- Los choques ---------------------------------------------------------------------


def test_chocar_con_la_pared_derecha_termina() -> None:
    juego = nuevo()
    for _ in range(COLUMNAS - 1 - CABEZA_INICIAL[1]):
        paso(juego)
    assert cabeza(juego) == (9, COLUMNAS - 1)
    assert not juego.terminada
    assert juego.marca is None
    paso(juego)
    assert juego.terminada
    assert not juego.ganada
    assert juego.marca == puntos(juego) == 0
    assert cabeza(juego) == (9, COLUMNAS - 1)


@pytest.mark.parametrize(
    ("giro", "pasos_libres", "destino"),
    [
        (Accion.ARRIBA, 9, (0, 15)),
        (Accion.ABAJO, 8, (17, 15)),
    ],
)
def test_chocar_con_la_pared_de_arriba_o_de_abajo(
    giro: Accion, pasos_libres: int, destino: Casilla
) -> None:
    juego = nuevo()
    paso(juego, giro)
    for _ in range(pasos_libres - 1):
        paso(juego)
    assert cabeza(juego) == destino
    assert not juego.terminada
    paso(juego)
    assert juego.terminada
    assert not juego.ganada
    assert cabeza(juego) == destino


def test_chocar_con_la_pared_izquierda() -> None:
    juego = nuevo()
    paso(juego, Accion.ARRIBA)
    paso(juego, Accion.IZQUIERDA)
    for _ in range(14):
        paso(juego)
    assert cabeza(juego) == (8, 0)
    assert not juego.terminada
    paso(juego)
    assert juego.terminada
    assert juego.marca == 0


def test_un_avance_largo_se_corta_al_chocar() -> None:
    juego = nuevo()
    juego.avanzar(10.0)
    assert juego.terminada
    assert cabeza(juego) == (9, COLUMNAS - 1)


def test_chocar_consigo_misma_termina_con_los_puntos() -> None:
    juego = nuevo()
    for columna in (16, 17, 18):
        poner_comida(juego, (9, columna))
        paso(juego)
    assert largo(juego) == 6
    assert puntos(juego) == 3
    poner_comida(juego, (0, 0))
    paso(juego, Accion.ARRIBA)
    paso(juego, Accion.IZQUIERDA)
    assert not juego.terminada
    paso(juego, Accion.ABAJO)
    assert juego.terminada
    assert not juego.ganada
    assert juego.marca == 3


def test_la_casilla_que_deja_la_cola_cuenta_como_libre() -> None:
    juego = nuevo()
    poner_comida(juego, (9, 16))
    paso(juego)
    assert largo(juego) == 4
    poner_comida(juego, (0, 0))
    paso(juego, Accion.ARRIBA)
    paso(juego, Accion.IZQUIERDA)
    paso(juego, Accion.ABAJO)
    # La cabeza entra donde estaba la cola, que se va en ese mismo paso.
    assert not juego.terminada
    assert cabeza(juego) == (9, 15)
    assert largo(juego) == 4


# --- Las flechas ---------------------------------------------------------------------


def test_la_flecha_que_repite_la_direccion_se_ignora_sin_gastar_el_giro() -> None:
    juego = nuevo()
    juego.accion(Accion.DERECHA)
    juego.accion(Accion.ARRIBA)
    juego.avanzar(PERIODO)
    assert cabeza(juego) == (8, 15)


def test_la_flecha_opuesta_se_ignora_sin_gastar_el_giro() -> None:
    juego = nuevo()
    juego.accion(Accion.IZQUIERDA)
    juego.accion(Accion.ARRIBA)
    juego.avanzar(PERIODO)
    assert cabeza(juego) == (8, 15)
    assert not juego.terminada


def test_solo_la_primera_flecha_valida_queda_pendiente() -> None:
    juego = nuevo()
    paso(juego, Accion.ARRIBA, Accion.ABAJO)
    assert cabeza(juego) == (8, 15)


def test_la_flecha_pendiente_espera_al_paso() -> None:
    juego = nuevo()
    juego.accion(Accion.ARRIBA)
    assert cabeza(juego) == CABEZA_INICIAL
    juego.avanzar(0.05)
    assert cabeza(juego) == CABEZA_INICIAL
    juego.avanzar(0.075)
    assert cabeza(juego) == (8, 15)


@pytest.mark.parametrize(
    ("flecha", "destino"),
    [
        (Accion.ARRIBA, (CABEZA_INICIAL[0] - 1, CABEZA_INICIAL[1])),
        (Accion.ABAJO, (CABEZA_INICIAL[0] + 1, CABEZA_INICIAL[1])),
    ],
)
def test_una_flecha_valida_cambia_la_direccion_del_paso_siguiente(
    flecha: Accion, destino: Casilla
) -> None:
    juego = nuevo()
    paso(juego, flecha)
    assert cabeza(juego) == destino


def test_tras_girar_la_nueva_direccion_manda() -> None:
    juego = nuevo()
    paso(juego, Accion.ARRIBA)
    # Ahora va hacia arriba: repetirla y la opuesta no hacen nada.
    paso(juego, Accion.ARRIBA, Accion.ABAJO)
    assert cabeza(juego) == (7, 15)
    paso(juego, Accion.IZQUIERDA)
    assert cabeza(juego) == (7, 14)
    paso(juego, Accion.DERECHA)
    assert cabeza(juego) == (7, 13)


@pytest.mark.parametrize(
    "accion", [Accion.DESCUBRIR, Accion.MARCAR, Accion.GIRAR, Accion.SOLTAR]
)
def test_las_acciones_que_no_son_flechas_se_ignoran(accion: Accion) -> None:
    juego = nuevo()
    juego.accion(accion)
    juego.accion(Accion.ARRIBA)
    juego.avanzar(PERIODO)
    assert cabeza(juego) == (8, 15)
    assert not juego.terminada


# --- El final ------------------------------------------------------------------------

CICLO_4X2 = [(1, 0), (1, 1), (1, 2), (1, 3), (0, 3), (0, 2), (0, 1), (0, 0)]
"""Un ciclo por las ocho casillas de un tablero de 4×2, en el sentido de la víbora."""

FLECHAS = {
    (-1, 0): Accion.ARRIBA,
    (1, 0): Accion.ABAJO,
    (0, -1): Accion.IZQUIERDA,
    (0, 1): Accion.DERECHA,
}


@pytest.mark.parametrize("semilla", range(10))
def test_si_al_comer_no_queda_casilla_libre_se_gana(semilla: int) -> None:
    juego = Serpiente(semilla, columnas=4, filas=2)
    for _ in range(200):
        if juego.terminada:
            break
        fila, columna = cabeza(juego)
        siguiente = CICLO_4X2[(CICLO_4X2.index((fila, columna)) + 1) % 8]
        juego.accion(FLECHAS[(siguiente[0] - fila, siguiente[1] - columna)])
        juego.avanzar(PERIODO)
    assert juego.terminada
    assert juego.ganada
    assert juego.marca == 5
    assert puntos(juego) == 5
    assert largo(juego) == 8
    assert casillas(juego, Celda.COMIDA) == []
    assert casillas(juego, Celda.VACIA) == []


def test_chocar_con_la_pared_no_es_ganar() -> None:
    juego = Serpiente(SEMILLA, columnas=4, filas=2)
    poner_comida(juego, (0, 0))
    paso(juego)
    paso(juego)
    assert juego.terminada
    assert not juego.ganada


@pytest.mark.parametrize("motivo", ["pared", "victoria"])
def test_tras_terminar_accion_y_avanzar_no_cambian_nada(motivo: str) -> None:
    if motivo == "pared":
        juego = nuevo()
        juego.avanzar(10.0)
    else:
        juego = Serpiente(SEMILLA, columnas=4, filas=1)
        # 4×1: la serpiente ocupa tres casillas y la comida la cuarta.
        paso(juego)
    assert juego.terminada
    antes = (juego.tablero(), juego.marcador(), juego.ganada, juego.marca)
    for flecha in FLECHAS.values():
        juego.accion(flecha)
        juego.avanzar(1.0)
    assert (juego.tablero(), juego.marcador(), juego.ganada, juego.marca) == antes
    assert juego.terminada


def test_en_un_tablero_de_una_fila_comer_la_ultima_casilla_gana() -> None:
    juego = Serpiente(SEMILLA, columnas=4, filas=1)
    assert casillas(juego, Celda.COMIDA) == [(0, 3)]
    paso(juego)
    assert juego.ganada
    assert juego.marca == 1


# --- La interfaz ---------------------------------------------------------------------


def test_marcador_cursor_y_vista_previa() -> None:
    juego = nuevo()
    assert juego.marcador() == (("Puntos", "0"),)
    assert juego.cursor() is None
    assert juego.vista_previa() is None
    poner_comida(juego, (9, 16))
    paso(juego)
    assert juego.marcador() == (("Puntos", "1"),)
    assert juego.cursor() is None
    assert juego.vista_previa() is None


def test_la_misma_semilla_da_la_misma_partida() -> None:
    def jugar() -> tuple[tuple[tuple[Celda, ...], ...], bool]:
        juego = Serpiente(3)
        for flecha in (Accion.ARRIBA, Accion.IZQUIERDA, Accion.ABAJO):
            juego.accion(flecha)
            juego.avanzar(0.3)
        return juego.tablero(), juego.terminada

    assert jugar() == jugar()
