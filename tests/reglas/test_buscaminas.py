"""Reglas de Desminado y su entrada del catálogo (T-06, hito-1.md#juegos)."""

import pytest

from recreativa.catalogo import CATALOGO, EntradaJuego, TeclaPropia
from recreativa.reglas.buscaminas import (
    COLUMNAS,
    FILAS,
    MINAS,
    Buscaminas,
    Casilla,
    formato_decimas,
    vecinas,
)
from recreativa.reglas.juego import Accion, Celda, Juego
from recreativa.teclas import mapa_partida, texto_ayuda

SEMILLA = 7

CENTRO = (7, 7)

DIBUJO: dict[Celda, str] = {
    Celda.OCULTA: "#",
    Celda.BANDERA: "F",
    Celda.MINA: "*",
    Celda.LIBRE: ".",
    Celda.NUMERO_1: "1",
    Celda.NUMERO_2: "2",
    Celda.NUMERO_3: "3",
    Celda.NUMERO_4: "4",
    Celda.NUMERO_5: "5",
    Celda.NUMERO_6: "6",
    Celda.NUMERO_7: "7",
    Celda.NUMERO_8: "8",
}
"""Un carácter por celda, para escribir tableros enteros en los tests."""


def casillas(juego: Juego, celda: Celda) -> set[Casilla]:
    """Las casillas del tablero que tienen `celda`."""
    return {
        (f, c)
        for f, fila in enumerate(juego.tablero())
        for c, valor in enumerate(fila)
        if valor is celda
    }


def dibujo(juego: Juego) -> list[str]:
    """El tablero como una línea de texto por fila."""
    return ["".join(DIBUJO[celda] for celda in fila) for fila in juego.tablero()]


def posicion(juego: Juego) -> Casilla:
    casilla = juego.cursor()
    assert casilla is not None
    return casilla


def ir_a(juego: Juego, destino: Casilla) -> None:
    """Mueve el cursor con las flechas hasta `destino`."""
    while posicion(juego) != destino:
        fila, columna = posicion(juego)
        if fila < destino[0]:
            juego.accion(Accion.ABAJO)
        elif fila > destino[0]:
            juego.accion(Accion.ARRIBA)
        elif columna < destino[1]:
            juego.accion(Accion.DERECHA)
        else:
            juego.accion(Accion.IZQUIERDA)


def descubrir(juego: Juego, casilla: Casilla) -> None:
    ir_a(juego, casilla)
    juego.accion(Accion.DESCUBRIR)


def marcar(juego: Juego, casilla: Casilla) -> None:
    ir_a(juego, casilla)
    juego.accion(Accion.MARCAR)


def con_minas(minas: set[Casilla]) -> Buscaminas:
    """Una partida ya empezada, con esas minas (sin esperar al primer `DESCUBRIR`)."""
    juego = Buscaminas(SEMILLA)
    juego._minas = frozenset(minas)
    juego._iniciada = True
    return juego


def tiempo(juego: Juego) -> str:
    ((_, valor), _) = juego.marcador()
    return valor


def minas_que_faltan(juego: Juego) -> str:
    (_, (_, valor)) = juego.marcador()
    return valor


def minas_de(juego: Buscaminas) -> frozenset[Casilla]:
    minas = juego.minas()
    assert len(minas) == MINAS
    return minas


def empezar(semilla: int = SEMILLA, casilla: Casilla = CENTRO) -> Buscaminas:
    """Una partida real en la que ya se ha hecho la primera apertura en `casilla`."""
    juego = Buscaminas(semilla)
    descubrir(juego, casilla)
    return juego


def foto(juego: Juego) -> tuple[object, ...]:
    """Todo lo que se ve de una partida, para comprobar que no ha cambiado."""
    return (
        juego.tablero(),
        juego.cursor(),
        juego.marcador(),
        juego.terminada,
        juego.ganada,
        juego.marca,
    )


# --- El catálogo ---------------------------------------------------------------------


def entrada() -> EntradaJuego:
    (encontrada,) = [e for e in CATALOGO if e.id == "buscaminas"]
    return encontrada


def test_el_catalogo_incluye_desminado() -> None:
    desminado = entrada()
    assert desminado.nombre == "Desminado"
    assert desminado.menor_es_mejor is True
    assert desminado.teclas == (
        TeclaPropia("space", Accion.DESCUBRIR, "Descubrir"),
        TeclaPropia("m", Accion.MARCAR, "Marcar"),
        TeclaPropia("M", Accion.MARCAR, "Marcar"),
    )
    assert isinstance(desminado.crear(1), Buscaminas)


def test_el_catalogo_conserva_el_orden() -> None:
    assert [e.id for e in CATALOGO][:2] == ["serpiente", "buscaminas"]


def test_las_teclas_propias_estan_en_el_mapa_de_la_partida() -> None:
    mapa = mapa_partida(entrada())
    assert mapa["space"] is Accion.DESCUBRIR
    assert mapa["m"] is Accion.MARCAR
    assert mapa["M"] is Accion.MARCAR
    assert mapa["up"] is Accion.ARRIBA
    ayuda = texto_ayuda(entrada())
    assert "Descubrir" in ayuda
    assert "Marcar" in ayuda


@pytest.mark.parametrize(
    ("marca", "texto"),
    [
        (734, "73,4 s"),
        (0, "0,0 s"),
        (5, "0,5 s"),
        (10, "1,0 s"),
        (999, "99,9 s"),
        (1000, "100,0 s"),
    ],
)
def test_formato_de_la_marca(marca: int, texto: str) -> None:
    assert entrada().formato_marca(marca) == texto
    assert formato_decimas(marca) == texto


def test_buscaminas_cumple_la_interfaz() -> None:
    assert isinstance(Buscaminas(1), Juego)


# --- El comienzo y el cursor ----------------------------------------------------------


def test_tablero_inicial() -> None:
    juego = Buscaminas(SEMILLA)
    tablero = juego.tablero()
    assert len(tablero) == FILAS == 16
    assert all(len(fila) == COLUMNAS == 16 for fila in tablero)
    assert all(celda is Celda.OCULTA for fila in tablero for celda in fila)
    assert MINAS == 40
    assert juego.cursor() == CENTRO
    assert juego.vista_previa() is None
    assert not juego.terminada
    assert not juego.ganada
    assert juego.marca is None
    assert juego.minas() == frozenset()
    assert juego.marcador() == (("Tiempo", "0,0 s"), ("Minas", "40"))


@pytest.mark.parametrize(
    ("flecha", "esperada"),
    [
        (Accion.ARRIBA, (6, 7)),
        (Accion.ABAJO, (8, 7)),
        (Accion.IZQUIERDA, (7, 6)),
        (Accion.DERECHA, (7, 8)),
    ],
)
def test_las_flechas_mueven_el_cursor(flecha: Accion, esperada: Casilla) -> None:
    juego = Buscaminas(SEMILLA)
    juego.accion(flecha)
    assert juego.cursor() == esperada


@pytest.mark.parametrize(
    ("flecha", "esperada"),
    [
        (Accion.ARRIBA, (0, 7)),
        (Accion.ABAJO, (15, 7)),
        (Accion.IZQUIERDA, (7, 0)),
        (Accion.DERECHA, (7, 15)),
    ],
)
def test_el_cursor_se_para_en_los_bordes(flecha: Accion, esperada: Casilla) -> None:
    juego = Buscaminas(SEMILLA)
    for _ in range(20):
        juego.accion(flecha)
    assert juego.cursor() == esperada


def test_el_cursor_recorre_todo_el_tablero() -> None:
    juego = Buscaminas(SEMILLA)
    for destino in [(0, 0), (15, 15), (0, 15), (15, 0), (7, 7)]:
        ir_a(juego, destino)
        assert juego.cursor() == destino


@pytest.mark.parametrize("accion", [Accion.GIRAR, Accion.SOLTAR])
def test_las_acciones_de_otros_juegos_no_hacen_nada(accion: Accion) -> None:
    juego = Buscaminas(SEMILLA)
    antes = foto(juego)
    juego.accion(accion)
    assert foto(juego) == antes


def test_vecinas() -> None:
    assert len(vecinas((0, 0))) == 3
    assert len(vecinas((15, 15))) == 3
    assert len(vecinas((0, 8))) == 5
    assert len(vecinas((8, 15))) == 5
    assert len(vecinas((7, 7))) == 8
    assert (7, 7) not in vecinas((7, 7))


# --- Las minas -----------------------------------------------------------------------

PRIMERAS = [
    (0, 0),
    (15, 15),
    (0, 15),
    (0, 8),
    (8, 0),
    (15, 7),
    (7, 15),
    CENTRO,
    (3, 11),
]
"""Esquinas, bordes y centro: donde la zona protegida tiene 4, 6 y 9 casillas."""


@pytest.mark.parametrize("casilla", PRIMERAS)
def test_las_minas_se_colocan_fuera_de_la_apertura_y_sus_vecinas(
    casilla: Casilla,
) -> None:
    protegidas = {casilla, *vecinas(casilla)}
    distintas: set[frozenset[Casilla]] = set()
    for semilla in range(200):
        juego = Buscaminas(semilla)
        assert juego.minas() == frozenset()
        descubrir(juego, casilla)
        minas = minas_de(juego)
        assert not minas & protegidas
        assert all(0 <= f < FILAS and 0 <= c < COLUMNAS for f, c in minas)
        assert not juego.terminada
        distintas.add(minas)
    assert len(distintas) > 100


@pytest.mark.parametrize("casilla", PRIMERAS)
def test_misma_semilla_y_misma_casilla_dan_las_mismas_minas(casilla: Casilla) -> None:
    for semilla in range(20):
        assert empezar(semilla, casilla).minas() == empezar(semilla, casilla).minas()


def test_cualquier_casilla_fuera_de_la_zona_protegida_puede_ser_mina() -> None:
    protegidas = {CENTRO, *vecinas(CENTRO)}
    vistas: set[Casilla] = set()
    for semilla in range(200):
        vistas |= empezar(semilla).minas()
    todas = {(f, c) for f in range(FILAS) for c in range(COLUMNAS)}
    assert vistas == todas - protegidas


def test_otra_casilla_u_otra_semilla_dan_otras_minas() -> None:
    assert empezar(1, (0, 0)).minas() != empezar(1, (15, 15)).minas()
    assert empezar(1).minas() != empezar(2).minas()


def test_las_minas_no_dependen_de_lo_hecho_antes_de_empezar() -> None:
    limpio = empezar(SEMILLA, (4, 4))
    juego = Buscaminas(SEMILLA)
    marcar(juego, (10, 10))
    marcar(juego, (10, 10))
    juego.avanzar(30)
    descubrir(juego, (4, 4))
    assert juego.minas() == limpio.minas()


def test_la_primera_apertura_es_libre_y_abre_a_sus_vecinas() -> None:
    for semilla in range(30):
        juego = empezar(semilla, (0, 0))
        tablero = juego.tablero()
        assert tablero[0][0] is Celda.LIBRE
        assert all(tablero[f][c] is not Celda.OCULTA for f, c in vecinas((0, 0)))


def test_descubrir_una_mina_pierde() -> None:
    juego = empezar()
    mina = min(minas_de(juego))
    descubrir(juego, mina)
    assert juego.terminada
    assert not juego.ganada
    assert juego.marca is None
    assert casillas(juego, Celda.MINA) == set(juego.minas())


# --- Abrir casillas ------------------------------------------------------------------

# Dos muros de minas (columnas 4 y 9) con un hueco abajo y otro arriba: desde (0, 0) la
# cascada rodea el primero por abajo y el segundo por arriba. Una bandera en una casilla
# libre (8, 6) y otra sobre una mina del muro (5, 4). El anillo de 8 minas y el resto
# de la zona de la derecha quedan sin abrir.
MUROS = (
    {(f, 4) for f in range(0, 14)}
    | {(f, 9) for f in range(2, 16)}
    | {(f, c) for f in (5, 6, 7) for c in (12, 13, 14)} - {(6, 13)}
)
BANDERAS_MUROS = {(8, 6), (5, 4)}
CASCADA = [
    "...2#2..........",
    "...3#3..111.....",
    "...3#3..2#2.....",
    "...3#3..3#3.....",
    "...3#3..3#312321",
    "...3F3..3#######",
    "...3#3..3#######",
    "...3#3..3#######",
    "...3#3F.3#######",
    "...3#3..3#######",
    "...3#3..3#######",
    "...3#3..3#######",
    "...3#3..3#######",
    "...2#2..3#######",
    "...111..3#######",
    "........2#######",
]


def test_la_cascada_abre_exactamente_lo_esperado() -> None:
    juego = con_minas(MUROS)
    for bandera in BANDERAS_MUROS:
        marcar(juego, bandera)
    descubrir(juego, (0, 0))
    assert dibujo(juego) == CASCADA
    assert not juego.terminada
    assert juego.minas() == frozenset(MUROS)


def test_una_casilla_con_minas_alrededor_solo_abre_esa_casilla() -> None:
    juego = con_minas({(0, 0)})
    descubrir(juego, (1, 1))
    assert sum(fila.count("#") for fila in dibujo(juego)) == FILAS * COLUMNAS - 1
    assert juego.tablero()[1][1] is Celda.NUMERO_1


@pytest.mark.parametrize("n", range(0, 9))
def test_el_numero_es_el_de_minas_alrededor(n: int) -> None:
    centro = (8, 8)
    juego = con_minas(set(vecinas(centro)[:n]))
    descubrir(juego, centro)
    esperada = Celda.LIBRE if n == 0 else Celda[f"NUMERO_{n}"]
    assert juego.tablero()[8][8] is esperada
    if n:
        assert sum(fila.count("#") for fila in dibujo(juego)) == FILAS * COLUMNAS - 1


def test_los_numeros_cuentan_las_diagonales() -> None:
    juego = con_minas({(0, 0), (2, 2), (0, 2), (2, 0)})
    descubrir(juego, (1, 1))
    assert juego.tablero()[1][1] is Celda.NUMERO_4


def test_descubrir_una_bandera_no_hace_nada() -> None:
    juego = con_minas({(3, 3)})
    marcar(juego, (3, 3))
    antes = foto(juego)
    juego.accion(Accion.DESCUBRIR)
    assert foto(juego) == antes
    assert not juego.terminada


def test_descubrir_una_casilla_abierta_no_hace_nada() -> None:
    juego = con_minas({(3, 3)})
    descubrir(juego, (2, 2))
    antes = foto(juego)
    juego.accion(Accion.DESCUBRIR)
    assert foto(juego) == antes


# --- Marcar --------------------------------------------------------------------------


def test_marcar_pone_y_quita_la_bandera() -> None:
    juego = Buscaminas(SEMILLA)
    juego.accion(Accion.MARCAR)
    assert casillas(juego, Celda.BANDERA) == {CENTRO}
    juego.accion(Accion.MARCAR)
    assert casillas(juego, Celda.BANDERA) == set()
    assert all(celda is Celda.OCULTA for fila in juego.tablero() for celda in fila)


def test_marcar_una_casilla_descubierta_no_hace_nada() -> None:
    juego = con_minas({(3, 3)})
    descubrir(juego, (2, 2))
    antes = foto(juego)
    juego.accion(Accion.MARCAR)
    assert foto(juego) == antes
    assert casillas(juego, Celda.BANDERA) == set()


def test_la_bandera_no_es_una_mina_ni_cambia_las_minas() -> None:
    juego = con_minas({(3, 3)})
    marcar(juego, (3, 3))
    marcar(juego, (5, 5))
    assert casillas(juego, Celda.BANDERA) == {(3, 3), (5, 5)}
    assert juego.minas() == frozenset({(3, 3)})


# --- El marcador ---------------------------------------------------------------------


def test_el_marcador_cuenta_las_minas_que_faltan() -> None:
    juego = Buscaminas(SEMILLA)
    assert minas_que_faltan(juego) == "40"
    for casilla in [(0, 0), (0, 1), (0, 2)]:
        marcar(juego, casilla)
    assert minas_que_faltan(juego) == "37"
    marcar(juego, (0, 1))
    assert minas_que_faltan(juego) == "38"


def test_las_minas_que_faltan_pueden_ser_negativas() -> None:
    juego = Buscaminas(SEMILLA)
    for i in range(41):
        marcar(juego, (i // COLUMNAS, i % COLUMNAS))
    assert minas_que_faltan(juego) == "-1"
    marcar(juego, (3, 3))
    assert minas_que_faltan(juego) == "-2"
    assert juego.marcador()[0] == ("Tiempo", "0,0 s")


ISLA = (8, 8)


def anillo_y_filas() -> set[Casilla]:
    """40 minas: las dos primeras filas y un anillo que deja (8, 8) como única casilla
    sin mina que una cascada desde fuera no puede abrir."""
    anillo = set(vecinas(ISLA))
    filas = {(f, c) for f in (0, 1) for c in range(COLUMNAS)}
    minas = anillo | filas
    assert len(minas) == MINAS
    return minas


# --- El cronómetro -------------------------------------------------------------------


def test_el_cronometro_empieza_con_el_primer_descubrimiento() -> None:
    juego = Buscaminas(SEMILLA)
    juego.avanzar(10.0)
    juego.accion(Accion.ARRIBA)
    juego.accion(Accion.MARCAR)
    juego.avanzar(5.0)
    assert tiempo(juego) == "0,0 s"
    juego.accion(Accion.MARCAR)
    juego.accion(Accion.DESCUBRIR)
    assert tiempo(juego) == "0,0 s"
    juego.avanzar(1.25)
    assert tiempo(juego) == "1,2 s"
    juego.avanzar(0.05)
    assert tiempo(juego) == "1,3 s"


def test_el_cronometro_suma_avances_pequenos_sin_perder_decimas() -> None:
    juego = empezar()
    for _ in range(10):
        juego.avanzar(0.1)
    assert tiempo(juego) == "1,0 s"
    for _ in range(100):
        juego.avanzar(0.1)
    assert tiempo(juego) == "11,0 s"


def test_el_cronometro_se_para_al_perder() -> None:
    juego = empezar()
    juego.avanzar(3.3)
    descubrir(juego, min(minas_de(juego)))
    assert juego.terminada
    assert tiempo(juego) == "3,3 s"
    juego.avanzar(10.0)
    assert tiempo(juego) == "3,3 s"
    assert juego.marca is None


def test_el_cronometro_se_para_al_ganar() -> None:
    juego = con_minas(anillo_y_filas())
    descubrir(juego, (15, 15))
    juego.avanzar(2.5)
    descubrir(juego, ISLA)
    assert juego.ganada
    juego.avanzar(10.0)
    assert tiempo(juego) == "2,5 s"
    assert juego.marca == 25


# --- Ganar y perder ------------------------------------------------------------------


def test_descubrir_todo_lo_que_no_es_mina_gana() -> None:
    juego = con_minas(anillo_y_filas())
    descubrir(juego, (15, 15))
    assert not juego.terminada
    assert casillas(juego, Celda.OCULTA) == {*anillo_y_filas(), ISLA}
    juego.avanzar(73.45)
    descubrir(juego, ISLA)
    assert juego.terminada
    assert juego.ganada
    assert juego.marca == 734
    assert tiempo(juego) == "73,4 s"


@pytest.mark.parametrize(
    ("segundos", "marca"),
    [
        (0.0, 0),
        (0.05, 0),
        (0.099, 0),
        (0.1, 1),
        (73.45, 734),
        (73.46, 734),
        (73.5, 735),
        (99.99, 999),
    ],
)
def test_la_marca_son_decimas_redondeadas_hacia_abajo(
    segundos: float, marca: int
) -> None:
    juego = con_minas(anillo_y_filas())
    descubrir(juego, (15, 15))
    juego.avanzar(segundos)
    descubrir(juego, ISLA)
    assert juego.ganada
    assert juego.marca == marca


def test_al_ganar_las_minas_se_ven_como_minas_tambien_las_marcadas() -> None:
    minas = anillo_y_filas()
    juego = con_minas(minas)
    for bandera in [(0, 0), (1, 5), (7, 7)]:
        marcar(juego, bandera)
    descubrir(juego, (15, 15))
    descubrir(juego, ISLA)
    assert juego.ganada
    assert casillas(juego, Celda.MINA) == minas
    assert casillas(juego, Celda.BANDERA) == set()
    assert casillas(juego, Celda.OCULTA) == set()


def test_al_perder_las_minas_se_ven_como_minas_tambien_las_marcadas() -> None:
    juego = empezar()
    minas = set(minas_de(juego))
    marcadas = sorted(minas)[:3]
    for bandera in marcadas:
        marcar(juego, bandera)
    falsa = next(
        (f, c)
        for f in range(FILAS)
        for c in range(COLUMNAS)
        if (f, c) not in minas and juego.tablero()[f][c] is Celda.OCULTA
    )
    marcar(juego, falsa)
    descubrir(juego, sorted(minas)[10])
    assert juego.terminada
    assert not juego.ganada
    assert juego.marca is None
    assert casillas(juego, Celda.MINA) == minas
    assert casillas(juego, Celda.BANDERA) == {falsa}


def test_sin_terminar_las_minas_no_se_ven() -> None:
    juego = empezar()
    marcar(juego, min(minas_de(juego)))
    assert casillas(juego, Celda.MINA) == set()
    assert juego.marca is None
    assert not juego.ganada


# --- La primera apertura con bandera -------------------------------------------------


def test_descubrir_una_bandera_antes_de_empezar_no_cuenta_como_primera_apertura() -> (
    None
):
    juego = Buscaminas(SEMILLA)
    juego.accion(Accion.MARCAR)
    antes = foto(juego)
    juego.accion(Accion.DESCUBRIR)
    assert juego.minas() == frozenset()
    assert foto(juego) == antes
    juego.avanzar(5.0)
    assert tiempo(juego) == "0,0 s"


def test_la_primera_apertura_sin_bandera_sigue_protegida_tras_una_con_bandera() -> None:
    for semilla in range(50):
        juego = Buscaminas(semilla)
        juego.accion(Accion.MARCAR)
        juego.accion(Accion.DESCUBRIR)
        ir_a(juego, (7, 8))
        juego.accion(Accion.DESCUBRIR)
        minas = minas_de(juego)
        assert not minas & {(7, 8), *vecinas((7, 8))}
        assert CENTRO not in minas
        assert not juego.terminada
        assert juego.tablero()[7][7] is Celda.BANDERA
        juego.avanzar(1.0)
        assert tiempo(juego) == "1,0 s"


def test_la_primera_apertura_protege_tambien_donde_hay_banderas_ya_puestas() -> None:
    for semilla in range(50):
        juego = Buscaminas(semilla)
        marcar(juego, (3, 3))
        descubrir(juego, (3, 4))
        assert (3, 3) not in minas_de(juego)


# --- Tras terminar -------------------------------------------------------------------


@pytest.mark.parametrize("final", ["ganada", "perdida"])
def test_tras_terminar_no_cambia_nada(final: str) -> None:
    if final == "ganada":
        juego = con_minas(anillo_y_filas())
        descubrir(juego, (15, 15))
        descubrir(juego, ISLA)
    else:
        juego = empezar()
        descubrir(juego, min(minas_de(juego)))
    assert juego.terminada
    antes = foto(juego)
    for accion in Accion:
        juego.accion(accion)
        assert foto(juego) == antes
    juego.avanzar(5.0)
    assert foto(juego) == antes
    assert juego.terminada
