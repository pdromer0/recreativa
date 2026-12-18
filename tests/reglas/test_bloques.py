"""Reglas de Derrumbe y su entrada del catálogo (T-07, hito-1.md#juegos).

Los valores esperados (cajas al aparecer, formas giradas, puntos) están escritos a mano:
ninguno sale del código que se prueba.
"""

import random

import pytest

from recreativa.catalogo import CATALOGO, EntradaJuego, TeclaPropia
from recreativa.reglas.bloques import (
    COLUMNAS,
    FILAS,
    FORMAS,
    Bloques,
    Bolsa,
    Casilla,
    Forma,
    Matriz,
    Pieza,
    periodo,
)
from recreativa.reglas.juego import Accion, Celda, Juego
from recreativa.teclas import mapa_partida, texto_ayuda

# Las siete formas con la letra de su nombre (I y O, ambiguas para ruff, a propósito).
I, O, T, S, Z, J, L = (f.celda for f in FORMAS)  # noqa: E741

# --- Los valores a mano --------------------------------------------------------------

SALIDA: dict[Celda, tuple[str, ...]] = {
    Celda.FORMA_I: ("####", "....", "....", "...."),
    Celda.FORMA_O: ("##", "##"),
    Celda.FORMA_T: (".#.", "###", "..."),
    Celda.FORMA_S: (".##", "##.", "..."),
    Celda.FORMA_Z: ("##.", ".##", "..."),
    Celda.FORMA_J: ("#..", "###", "..."),
    Celda.FORMA_L: ("..#", "###", "..."),
}
"""La matriz de cada forma al aparecer (V1 R-22)."""

COLUMNA_SALIDA: dict[Celda, int] = {c: 4 if c is O else 3 for c in SALIDA}
"""Columna de su caja al aparecer: la 3, y la 4 la O (V1 R-22)."""

GIRADAS: dict[Celda, tuple[str, ...]] = {
    Celda.FORMA_I: ("...#", "...#", "...#", "...#"),
    Celda.FORMA_O: ("##", "##"),
    Celda.FORMA_T: (".#.", ".##", ".#."),
    Celda.FORMA_S: (".#.", ".##", "..#"),
    Celda.FORMA_Z: ("..#", ".##", ".#."),
    Celda.FORMA_J: (".##", ".#.", ".#."),
    Celda.FORMA_L: (".#.", ".#.", ".##"),
}
"""La matriz de cada forma tras un giro horario, calculada con
`nueva[r][c] = vieja[n − 1 − c][r]` y comprobada a mano."""

ESTADOS_I: tuple[tuple[str, ...], ...] = (
    ("####", "....", "....", "...."),
    ("...#", "...#", "...#", "...#"),
    ("....", "....", "....", "####"),
    ("#...", "#...", "#...", "#..."),
)
"""Los cuatro estados de la I girando en sentido horario."""

LETRAS: dict[str, Celda] = {
    "I": I,
    "O": O,
    "T": T,
    "S": S,
    "Z": Z,
    "J": J,
    "L": L,
    ".": Celda.VACIA,
}

FORMA: dict[Celda, Forma] = {f.celda: f for f in FORMAS}


# --- Ayudas --------------------------------------------------------------------------


def matriz(*filas: str) -> Matriz:
    return tuple(tuple(c == "#" for c in fila) for fila in filas)


def casillas_de(filas: tuple[str, ...], fila: int, columna: int) -> set[Casilla]:
    """Las casillas del pozo de una matriz de texto con su caja en (fila, columna)."""
    return {
        (fila + f, columna + c)
        for f, texto in enumerate(filas)
        for c, signo in enumerate(texto)
        if signo == "#"
    }


def ocupadas(juego: Juego) -> set[Casilla]:
    """Las casillas del tablero que no están vacías."""
    return {
        (f, c)
        for f, fila in enumerate(juego.tablero())
        for c, celda in enumerate(fila)
        if celda is not Celda.VACIA
    }


def forma_actual(juego: Juego) -> Celda:
    """La forma de la pieza que cae, leída del tablero (con el pozo vacío)."""
    (celda,) = {c for fila in juego.tablero() for c in fila} - {Celda.VACIA}
    return celda


def con_forma(celda: Celda) -> Bloques:
    """Una partida nueva cuya primera pieza es de esa forma."""
    for semilla in range(200):
        juego = Bloques(semilla)
        if forma_actual(juego) is celda:
            return juego
    raise AssertionError(f"ninguna semilla da {celda}")


def vaciar(juego: Bloques) -> None:
    juego._pozo = [[Celda.VACIA] * COLUMNAS for _ in range(FILAS)]


def llenar(juego: Bloques, filas: dict[int, str]) -> None:
    """Pone filas del pozo con letras de forma (`.` es libre), de diez en diez."""
    for f, texto in filas.items():
        assert len(texto) == COLUMNAS
        juego._pozo[f] = [LETRAS[c] for c in texto]


def poner(
    juego: Bloques,
    celda: Celda,
    estado: tuple[str, ...],
    fila: int,
    columna: int,
) -> None:
    """Coloca la pieza que cae, ya girada, con su caja en (fila, columna)."""
    juego._pieza = Pieza(FORMA[celda], matriz(*estado), fila, columna)


def pieza_nueva(juego: Bloques, celda: Celda) -> None:
    juego._pieza = Pieza.nueva(FORMA[celda])


def siguiente(juego: Bloques, celda: Celda) -> None:
    juego._siguiente = FORMA[celda]


def texto_del_pozo(juego: Juego) -> list[str]:
    """El tablero, una cadena por fila, con las letras de `LETRAS` (`.` es vacío)."""
    letras = {celda: letra for letra, celda in LETRAS.items()}
    return ["".join(letras[c] for c in fila) for fila in juego.tablero()]


def fila_de_la_pieza(juego: Juego) -> int:
    return min(f for f, _ in ocupadas(juego))


def puntos(juego: Juego) -> int:
    return int(dict(juego.marcador())["Puntos"])


def lineas(juego: Juego) -> int:
    return int(dict(juego.marcador())["Líneas"])


def al_suelo(juego: Bloques) -> None:
    """Baja la pieza con `ABAJO` hasta que ya no puede (sin fijarla)."""
    for _ in range(FILAS):
        juego.accion(Accion.ABAJO)


def estado(juego: Bloques) -> tuple[object, ...]:
    """Todo lo que se ve o cuenta de una partida, menos el acumulador."""
    pieza = juego._pieza
    return (
        juego.tablero(),
        juego.vista_previa(),
        juego.marcador(),
        juego.terminada,
        juego.ganada,
        juego.marca,
        juego.fijadas,
        pieza.fila,
        pieza.columna,
        pieza.matriz,
    )


# --- El catálogo ---------------------------------------------------------------------


def entrada() -> EntradaJuego:
    (encontrada,) = [e for e in CATALOGO if e.id == "bloques"]
    return encontrada


def test_el_catalogo_incluye_derrumbe() -> None:
    derrumbe = entrada()
    assert derrumbe.nombre == "Derrumbe"
    assert derrumbe.menor_es_mejor is False
    assert derrumbe.teclas == (
        TeclaPropia("up", Accion.GIRAR, "Girar"),
        TeclaPropia("space", Accion.SOLTAR, "Soltar"),
    )
    assert isinstance(derrumbe.crear(1), Bloques)


def test_el_catalogo_conserva_el_orden() -> None:
    assert [e.id for e in CATALOGO] == ["serpiente", "buscaminas", "bloques"]


@pytest.mark.parametrize(
    ("marca", "texto"),
    [(0, "0 puntos"), (1, "1 punto"), (2, "2 puntos"), (160, "160 puntos")],
)
def test_formato_de_la_marca(marca: int, texto: str) -> None:
    assert entrada().formato_marca(marca) == texto


def test_las_teclas_propias_estan_en_el_mapa_de_la_partida() -> None:
    teclas = mapa_partida(entrada())
    assert teclas["up"] is Accion.GIRAR
    assert teclas["space"] is Accion.SOLTAR
    assert teclas["down"] is Accion.ABAJO
    assert teclas["left"] is Accion.IZQUIERDA
    assert teclas["right"] is Accion.DERECHA
    ayuda = texto_ayuda(entrada())
    assert "Girar" in ayuda
    assert "Soltar" in ayuda
    assert "Mover arriba" not in ayuda


def test_derrumbe_cumple_la_interfaz() -> None:
    assert isinstance(Bloques(1), Juego)


# --- El comienzo ---------------------------------------------------------------------


def test_el_pozo_es_de_10_por_20_y_empieza_con_una_pieza_de_4_bloques() -> None:
    juego = Bloques(7)
    tablero = juego.tablero()
    assert len(tablero) == 20
    assert all(len(fila) == 10 for fila in tablero)
    assert len(ocupadas(juego)) == 4
    assert not juego.terminada
    assert not juego.ganada
    assert juego.marca is None
    assert juego.cursor() is None
    assert juego.marcador() == (("Puntos", "0"), ("Líneas", "0"))


@pytest.mark.parametrize("celda", list(SALIDA), ids=lambda c: c.name)
def test_cada_pieza_aparece_en_la_fila_0_con_su_matriz(celda: Celda) -> None:
    juego = con_forma(celda)
    esperadas = casillas_de(SALIDA[celda], 0, COLUMNA_SALIDA[celda])
    assert ocupadas(juego) == esperadas
    assert all(juego.tablero()[f][c] is celda for f, c in esperadas)
    assert min(f for f, _ in esperadas) == 0


def test_la_o_aparece_centrada_en_las_columnas_4_y_5() -> None:
    assert {c for _, c in ocupadas(con_forma(O))} == {4, 5}
    assert {c for _, c in ocupadas(con_forma(I))} == {3, 4, 5, 6}


def test_las_siete_formas_tienen_cuatro_bloques() -> None:
    for celda in SALIDA:
        assert len(casillas_de(SALIDA[celda], 0, 0)) == 4


# --- La bolsa de 7 -------------------------------------------------------------------


def test_la_bolsa_da_las_siete_formas_en_cada_grupo_de_siete() -> None:
    todas = {f.celda for f in FORMAS}
    for semilla in range(200):
        bolsa = Bolsa(random.Random(semilla))
        piezas = [bolsa.siguiente().celda for _ in range(70)]
        for desde in range(0, 70, 7):
            assert set(piezas[desde : desde + 7]) == todas, (semilla, desde)


def test_misma_semilla_mismo_orden_y_semillas_distintas_otro() -> None:
    def orden(semilla: int) -> list[Celda]:
        bolsa = Bolsa(random.Random(semilla))
        return [bolsa.siguiente().celda for _ in range(21)]

    assert orden(5) == orden(5)
    assert len({tuple(orden(s)) for s in range(100)}) > 50


def test_derrumbe_saca_las_piezas_de_la_bolsa_de_su_semilla() -> None:
    """La pieza que cae y la vista previa siguen el orden de la bolsa, 70 piezas."""
    for semilla in range(30):
        bolsa = Bolsa(random.Random(semilla))
        esperadas = [bolsa.siguiente().celda for _ in range(71)]
        juego = Bloques(semilla)
        vistas: list[Celda] = []
        for i in range(70):
            vaciar(juego)  # que el pozo no se llene: solo se mira el orden
            vistas.append(forma_actual(juego))
            assert juego.vista_previa() == vista(esperadas[i + 1])
            juego.accion(Accion.SOLTAR)
        assert vistas == esperadas[:70]


# --- La vista previa -----------------------------------------------------------------


def vista(celda: Celda) -> tuple[tuple[Celda, ...], ...]:
    """La matriz de una forma con su celda en las casillas ocupadas."""
    return tuple(
        tuple(celda if c == "#" else Celda.VACIA for c in fila)
        for fila in SALIDA[celda]
    )


def test_la_vista_previa_es_la_matriz_de_la_pieza_siguiente() -> None:
    vistas: set[Celda] = set()
    for semilla in range(60):
        juego = Bloques(semilla)
        previa = juego.vista_previa()
        assert previa is not None
        (celda,) = {c for fila in previa for c in fila} - {Celda.VACIA}
        assert previa == vista(celda)
        vistas.add(celda)
        # y es la pieza que aparece después, arriba (la fijada queda abajo)
        vaciar(juego)
        juego.accion(Accion.SOLTAR)
        arriba = {(f, c) for f, c in ocupadas(juego) if f < 4}
        assert arriba == casillas_de(SALIDA[celda], 0, COLUMNA_SALIDA[celda])
        assert all(juego.tablero()[f][c] is celda for f, c in arriba)
    assert vistas == set(SALIDA)


def test_la_vista_previa_tiene_el_tamano_de_la_caja_de_la_forma() -> None:
    for semilla in range(60):
        previa = Bloques(semilla).vista_previa()
        assert previa is not None
        (celda,) = {c for fila in previa for c in fila} - {Celda.VACIA}
        lado = {I: 4, O: 2}.get(celda, 3)
        assert len(previa) == lado
        assert all(len(fila) == lado for fila in previa)


# --- Girar ---------------------------------------------------------------------------


@pytest.mark.parametrize("celda", list(GIRADAS), ids=lambda c: c.name)
def test_girar_deja_la_matriz_girada_en_sentido_horario_dentro_de_su_caja(
    celda: Celda,
) -> None:
    juego = con_forma(celda)
    juego.accion(Accion.GIRAR)
    esperadas = casillas_de(GIRADAS[celda], 0, COLUMNA_SALIDA[celda])
    assert ocupadas(juego) == esperadas
    assert all(juego.tablero()[f][c] is celda for f, c in esperadas)


@pytest.mark.parametrize("celda", list(GIRADAS), ids=lambda c: c.name)
def test_cuatro_giros_devuelven_la_pieza_a_su_sitio(celda: Celda) -> None:
    juego = con_forma(celda)
    inicial = ocupadas(juego)
    for _ in range(4):
        juego.accion(Accion.GIRAR)
    assert ocupadas(juego) == inicial


def test_dos_giros_de_la_t_la_dejan_boca_abajo() -> None:
    juego = con_forma(T)
    juego.accion(Accion.GIRAR)
    juego.accion(Accion.GIRAR)
    assert ocupadas(juego) == casillas_de(("...", "###", ".#."), 0, 3)


def test_la_o_gira_con_la_misma_regla_y_queda_igual() -> None:
    juego = con_forma(O)
    antes = ocupadas(juego)
    juego.accion(Accion.GIRAR)
    assert ocupadas(juego) == antes


def test_girar_no_toca_la_fila_ni_el_tiempo() -> None:
    juego = con_forma(T)
    juego.avanzar(0.5)
    juego.accion(Accion.GIRAR)
    assert juego._pieza.fila == 0
    assert juego._acumulado == pytest.approx(0.5)


def test_la_parte_vacia_de_la_caja_puede_salir_por_los_lados() -> None:
    """La T girada ocupa las columnas 1 y 2 de su caja: llega a la pared saliéndose."""
    juego = con_forma(T)
    juego.accion(Accion.GIRAR)
    for _ in range(6):
        juego.accion(Accion.IZQUIERDA)
    assert {c for _, c in ocupadas(juego)} == {0, 1}
    assert juego._pieza.columna == -1
    for _ in range(9):
        juego.accion(Accion.DERECHA)
    assert {c for _, c in ocupadas(juego)} == {8, 9}


def test_la_parte_vacia_de_la_caja_puede_salir_por_abajo() -> None:
    juego = con_forma(T)  # ocupa dos filas de una caja de tres
    al_suelo(juego)
    assert {f for f, _ in ocupadas(juego)} == {18, 19}
    assert juego._pieza.fila == 18


def test_una_casilla_sobre_la_fila_0_no_cabe() -> None:
    juego = Bloques(1)
    vaciar(juego)
    assert juego._cabe(Pieza(FORMA[I], matriz(*ESTADOS_I[0]), 0, 3))
    assert not juego._cabe(Pieza(FORMA[I], matriz(*ESTADOS_I[0]), -1, 3))
    # con la fila vacía de la caja fuera por arriba, sí cabe
    assert juego._cabe(Pieza(FORMA[I], matriz(*ESTADOS_I[2]), -3, 3))
    assert not juego._cabe(Pieza(FORMA[I], matriz(*ESTADOS_I[2]), -4, 3))


# --- Girar con paredes y bloques -----------------------------------------------------


def test_la_i_recien_aparecida_gira_a_la_columna_6_de_las_filas_0_a_3() -> None:
    juego = con_forma(I)
    juego.accion(Accion.GIRAR)
    assert ocupadas(juego) == {(0, 6), (1, 6), (2, 6), (3, 6)}


def test_la_i_junto_a_la_pared_izquierda_se_desplaza_dos_columnas_a_la_derecha() -> (
    None
):
    juego = Bloques(1)
    vaciar(juego)
    poner(juego, I, ESTADOS_I[1], 5, -2)  # su columna ocupada es la 1
    assert ocupadas(juego) == {(5, 1), (6, 1), (7, 1), (8, 1)}
    juego.accion(Accion.GIRAR)
    # el giro pide las columnas −2…1: ni −1, +1 ni −2 caben; +2 (0…3) sí
    assert ocupadas(juego) == {(8, 0), (8, 1), (8, 2), (8, 3)}
    assert juego._pieza.columna == 0


def test_la_i_pegada_a_la_pared_izquierda_no_gira_si_ningun_desplazamiento_cabe() -> (
    None
):
    juego = Bloques(1)
    vaciar(juego)
    poner(juego, I, ESTADOS_I[1], 5, -3)  # su columna ocupada es la 0
    antes = ocupadas(juego)
    juego.accion(Accion.GIRAR)
    assert ocupadas(juego) == antes == {(5, 0), (6, 0), (7, 0), (8, 0)}


def test_la_i_pegada_a_la_pared_derecha_no_gira() -> None:
    juego = Bloques(1)
    vaciar(juego)
    poner(juego, I, ESTADOS_I[3], 5, 9)  # su columna ocupada es la 9
    antes = ocupadas(juego)
    juego.accion(Accion.GIRAR)
    # el giro pide las columnas 9…12: −1 (8…11), +1, −2 (7…10) y +2 no caben
    assert ocupadas(juego) == antes == {(5, 9), (6, 9), (7, 9), (8, 9)}


def test_la_i_junto_a_la_pared_derecha_se_desplaza_una_columna_a_la_izquierda() -> None:
    juego = Bloques(1)
    vaciar(juego)
    poner(juego, I, ESTADOS_I[3], 5, 7)  # su columna ocupada es la 7
    juego.accion(Accion.GIRAR)
    # pide las columnas 7…10: no cabe; −1 (6…9) sí
    assert ocupadas(juego) == {(5, 6), (5, 7), (5, 8), (5, 9)}


def test_la_i_en_el_suelo_no_gira_porque_el_giro_se_saldria_por_abajo() -> None:
    juego = con_forma(I)
    al_suelo(juego)
    assert ocupadas(juego) == {(19, 3), (19, 4), (19, 5), (19, 6)}
    juego.accion(Accion.GIRAR)
    assert ocupadas(juego) == {(19, 3), (19, 4), (19, 5), (19, 6)}
    assert juego._pieza.matriz == matriz(*ESTADOS_I[0])


def test_la_i_vertical_en_el_suelo_gira_a_tumbada_en_la_ultima_fila() -> None:
    juego = Bloques(1)
    vaciar(juego)
    poner(juego, I, ESTADOS_I[1], 16, 3)  # filas 16…19 de la columna 6
    juego.accion(Accion.GIRAR)
    assert ocupadas(juego) == {(19, 3), (19, 4), (19, 5), (19, 6)}


CAJA_T = (5, 4)
"""La T de pie con su caja en la fila 5 y la columna 4."""

GIRO_T = ((5, 5), (6, 5), (6, 6), (7, 5))
"""Donde ocuparía la T tras girar sin desplazarse: la única casilla nueva es (7, 5)."""


def preparar_t_de_pie(*bloques: Casilla) -> Bloques:
    juego = Bloques(1)
    vaciar(juego)
    poner(juego, T, SALIDA[T], *CAJA_T)
    for f, c in bloques:
        juego._pozo[f][c] = Celda.FORMA_Z
    return juego


def girar_y_ver(juego: Bloques, bloques: set[Casilla]) -> set[Casilla]:
    """Gira y devuelve las casillas de la pieza (el tablero sin los bloques)."""
    juego.accion(Accion.GIRAR)
    return ocupadas(juego) - bloques


def girada_y_desplazada(dx: int) -> set[Casilla]:
    return {(f, c + dx) for f, c in GIRO_T}


@pytest.mark.parametrize(
    ("bloques", "desplazamiento"),
    [
        # solo estorba el giro sin desplazar
        (((7, 5),), -1),
        # además estorba −1: gana +1 (y −2 también cabría, pero va después)
        (((7, 5), (7, 4)), 1),
        # además estorba +1: gana −2 (y +2 también cabría, pero va después)
        (((7, 5), (7, 4), (7, 6)), -2),
        # además estorba −2: queda +2
        (((7, 5), (7, 4), (7, 6), (7, 3)), 2),
    ],
    ids=["menos uno", "mas uno", "menos dos", "mas dos"],
)
def test_el_giro_que_choca_prueba_los_desplazamientos_en_orden(
    bloques: tuple[Casilla, ...], desplazamiento: int
) -> None:
    juego = preparar_t_de_pie(*bloques)
    assert girar_y_ver(juego, set(bloques)) == girada_y_desplazada(desplazamiento)


def test_si_ningun_desplazamiento_cabe_no_gira() -> None:
    bloques = {(7, 5), (7, 4), (7, 6), (7, 3), (7, 7)}
    juego = preparar_t_de_pie(*bloques)
    assert girar_y_ver(juego, bloques) == casillas_de(SALIDA[T], *CAJA_T)
    assert juego._pieza.matriz == matriz(*SALIDA[T])


def test_el_giro_con_desplazamiento_deja_la_caja_en_su_nueva_columna() -> None:
    juego = preparar_t_de_pie((7, 5))
    juego.accion(Accion.GIRAR)
    assert juego._pieza.columna == CAJA_T[1] - 1
    juego.accion(Accion.GIRAR)  # ya sin estorbos: sigue girando desde ahí
    assert juego._pieza.matriz == matriz("...", "###", ".#.")


# --- Mover ---------------------------------------------------------------------------


def test_izquierda_y_derecha_mueven_una_columna_si_caben() -> None:
    juego = con_forma(T)
    juego.accion(Accion.IZQUIERDA)
    assert ocupadas(juego) == casillas_de(SALIDA[T], 0, 2)
    juego.accion(Accion.DERECHA)
    juego.accion(Accion.DERECHA)
    assert ocupadas(juego) == casillas_de(SALIDA[T], 0, 4)


def test_la_o_llega_a_las_paredes_y_no_las_cruza() -> None:
    juego = con_forma(O)
    for _ in range(10):
        juego.accion(Accion.IZQUIERDA)
    assert {c for _, c in ocupadas(juego)} == {0, 1}
    for _ in range(10):
        juego.accion(Accion.DERECHA)
    assert {c for _, c in ocupadas(juego)} == {8, 9}


def test_la_i_llega_a_la_pared_derecha_en_tres_pasos() -> None:
    juego = con_forma(I)
    for _ in range(3):
        juego.accion(Accion.DERECHA)
    assert ocupadas(juego) == {(0, 6), (0, 7), (0, 8), (0, 9)}
    juego.accion(Accion.DERECHA)
    assert ocupadas(juego) == {(0, 6), (0, 7), (0, 8), (0, 9)}


def test_un_bloque_del_pozo_frena_el_movimiento() -> None:
    juego = con_forma(T)  # ocupa (0,4), (1,3), (1,4) y (1,5)
    llenar(juego, {1: "..I......."})
    juego.accion(Accion.IZQUIERDA)
    assert ocupadas(juego) - {(1, 2)} == casillas_de(SALIDA[T], 0, 3)
    llenar(juego, {1: "..I...I..."})
    juego.accion(Accion.DERECHA)
    assert ocupadas(juego) - {(1, 2), (1, 6)} == casillas_de(SALIDA[T], 0, 3)


def test_abajo_baja_una_fila_si_cabe_y_no_hace_nada_si_no() -> None:
    juego = con_forma(T)
    juego.accion(Accion.ABAJO)
    assert ocupadas(juego) == casillas_de(SALIDA[T], 1, 3)
    al_suelo(juego)
    antes = ocupadas(juego)
    juego.accion(Accion.ABAJO)
    assert ocupadas(juego) == antes
    assert juego.fijadas == 0


def test_abajo_contra_bloques_tampoco_baja() -> None:
    juego = con_forma(O)
    llenar(juego, {2: "....I....."})
    juego.accion(Accion.ABAJO)
    assert ocupadas(juego) - {(2, 4)} == casillas_de(SALIDA[O], 0, 4)


def test_arriba_y_las_acciones_de_otros_juegos_no_hacen_nada() -> None:
    juego = con_forma(T)
    antes = estado(juego)
    for a in (Accion.ARRIBA, Accion.DESCUBRIR, Accion.MARCAR):
        juego.accion(a)
    assert estado(juego) == antes


# --- La caída ------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("lineas_hechas", "esperado"),
    [
        (0, 0.8),
        (9, 0.8),
        (10, 0.75),
        (19, 0.75),
        (20, 0.7),
        (130, 0.15),
        (139, 0.15),
        (140, 0.1),
        (150, 0.1),
        (1000, 0.1),
    ],
)
def test_periodo_segun_las_lineas(lineas_hechas: int, esperado: float) -> None:
    assert periodo(lineas_hechas) == pytest.approx(esperado)


def test_cae_una_fila_por_periodo_acumulando_el_tiempo() -> None:
    juego = con_forma(T)
    juego.avanzar(0.79)
    assert fila_de_la_pieza(juego) == 0
    juego.avanzar(0.01)
    assert fila_de_la_pieza(juego) == 1
    for _ in range(3):
        juego.avanzar(0.4)
        juego.avanzar(0.4)
    assert fila_de_la_pieza(juego) == 4


def test_varios_periodos_en_un_avance_bajan_varias_filas() -> None:
    juego = con_forma(T)
    juego.avanzar(0.8 * 3 + 0.1)
    assert fila_de_la_pieza(juego) == 3


@pytest.mark.parametrize(
    ("lineas_hechas", "esperado"), [(0, 0.8), (10, 0.75), (140, 0.1)]
)
def test_el_periodo_manda_la_caida(lineas_hechas: int, esperado: float) -> None:
    juego = con_forma(T)
    juego._lineas = lineas_hechas
    juego.avanzar(esperado - 0.01)
    assert fila_de_la_pieza(juego) == 0
    juego.avanzar(0.01)
    assert fila_de_la_pieza(juego) == 1


def test_los_avances_pequenos_suman_un_periodo_exacto() -> None:
    """Con la tolerancia, la suma que se queda un pelo por debajo ya cuenta."""
    assert 0.7 + 0.1 < 0.8  # 0,7999999999999999
    juego = con_forma(T)
    juego.avanzar(0.7)
    juego.avanzar(0.1)
    assert fila_de_la_pieza(juego) == 1
    juego = con_forma(T)
    for _ in range(10):
        juego.avanzar(0.08)
    assert fila_de_la_pieza(juego) == 1
    juego = con_forma(T)
    juego._lineas = 10
    for _ in range(15):
        juego.avanzar(0.05)
    assert fila_de_la_pieza(juego) == 1


# --- Fijar ---------------------------------------------------------------------------


def test_una_pieza_apoyada_no_se_fija_hasta_que_le_toca_bajar() -> None:
    juego = con_forma(I)
    al_suelo(juego)
    juego.avanzar(0.79)
    assert juego.fijadas == 0
    assert ocupadas(juego) == {(19, 3), (19, 4), (19, 5), (19, 6)}
    juego.avanzar(0.01)
    assert juego.fijadas == 1
    assert {(19, 3), (19, 4), (19, 5), (19, 6)} < ocupadas(juego)
    assert len(ocupadas(juego)) == 8  # la fijada y la nueva, en la fila 0
    assert fila_de_la_pieza(juego) == 0


def test_la_pieza_que_cae_se_fija_sobre_los_bloques() -> None:
    juego = con_forma(O)
    llenar(juego, {19: "IIIIIIIII."})
    for _ in range(17):  # de las filas 0-1 a las 17-18, sobre los bloques de la 19
        juego.avanzar(0.8)
    assert juego.fijadas == 0
    juego.avanzar(0.8)
    assert juego.fijadas == 1
    assert {(f, c) for f in (17, 18) for c in (4, 5)} < ocupadas(juego)
    assert all(juego.tablero()[f][c] is O for f in (17, 18) for c in (4, 5))


def test_soltar_baja_del_todo_y_fija_al_momento() -> None:
    juego = con_forma(I)
    juego.accion(Accion.SOLTAR)
    assert juego.fijadas == 1
    assert {(19, 3), (19, 4), (19, 5), (19, 6)} < ocupadas(juego)
    assert fila_de_la_pieza(juego) == 0
    assert len(ocupadas(juego)) == 8
    assert puntos(juego) == 0


def test_soltar_apoya_la_pieza_sobre_los_bloques() -> None:
    juego = con_forma(O)
    llenar(juego, {17: "....I....."})
    juego.accion(Accion.SOLTAR)
    assert all(juego.tablero()[f][c] is O for f in (15, 16) for c in (4, 5))
    assert juego.tablero()[17][4] is I


def test_tiempo_al_cambiar_de_pieza_con_soltar() -> None:
    """V1 R-36 (a): SOLTAR fija y la siguiente empieza con el acumulador a 0."""
    juego = Bloques(3)
    juego.avanzar(0.79)
    juego.accion(Accion.SOLTAR)
    assert juego._acumulado == 0
    assert fila_de_la_pieza(juego) == 0
    juego.avanzar(0.7)
    assert fila_de_la_pieza(juego) == 0
    juego.avanzar(0.2)
    assert fila_de_la_pieza(juego) == 1


def test_tiempo_al_cambiar_de_pieza_en_la_caida_automatica() -> None:
    """V1 R-36 (b): al fijar con `avanzar`, la siguiente hereda lo que sobra."""
    juego = Bloques(3)
    al_suelo(juego)
    assert juego._acumulado == 0
    juego.avanzar(1.0)
    assert juego.fijadas == 1
    assert fila_de_la_pieza(juego) == 0
    juego.avanzar(0.5)
    assert fila_de_la_pieza(juego) == 0
    juego.avanzar(0.2)
    assert fila_de_la_pieza(juego) == 1


def test_abajo_no_toca_el_acumulador() -> None:
    juego = con_forma(T)
    juego.avanzar(0.5)
    juego.accion(Accion.ABAJO)
    assert fila_de_la_pieza(juego) == 1
    juego.avanzar(0.3)
    assert fila_de_la_pieza(juego) == 2


def test_abajo_contra_el_suelo_no_fija_y_aun_se_mueve_de_lado() -> None:
    juego = con_forma(O)
    al_suelo(juego)
    juego.accion(Accion.ABAJO)
    assert juego.fijadas == 0
    juego.accion(Accion.IZQUIERDA)
    juego.accion(Accion.IZQUIERDA)
    assert ocupadas(juego) == {(18, 2), (18, 3), (19, 2), (19, 3)}
    juego.avanzar(0.79)
    assert juego.fijadas == 0
    juego.accion(Accion.DERECHA)
    assert ocupadas(juego) == {(18, 3), (18, 4), (19, 3), (19, 4)}
    juego.avanzar(0.01)
    assert juego.fijadas == 1


# --- Un avance largo equivale a muchos cortos ----------------------------------------


def pozo_de_prueba(semilla: int) -> Bloques:
    """Filas 3 a 19 llenas salvo la columna 0, la 2 salvo las columnas 3-6, y 9 líneas.

    Una I tumbada que cae por las columnas 3 a 6 completa la fila 2; las demás piezas se
    apoyan en pocas filas, así que en 5 s se fijan varias.
    """
    juego = Bloques(semilla)
    for f in range(2, FILAS):
        hueco = range(3, 7) if f == 2 else range(0, 1)
        llenar(juego, {f: "".join("." if c in hueco else "Z" for c in range(COLUMNAS))})
    juego._lineas = 9
    return juego


def test_un_avance_largo_equivale_a_muchos_cortos() -> None:
    elegidas: list[int] = []
    for semilla in range(300):
        juego = pozo_de_prueba(semilla)
        juego.avanzar(5)
        if juego.fijadas >= 2 and periodo(juego._lineas) < periodo(9):
            elegidas.append(semilla)
    assert len(elegidas) >= 10, "faltan semillas que cumplan lo que pide la prueba"

    for semilla in elegidas:
        largo = pozo_de_prueba(semilla)
        largo.avanzar(5)
        corto = pozo_de_prueba(semilla)
        for _ in range(100):
            corto.avanzar(0.05)
        assert corto.fijadas == largo.fijadas >= 2, semilla
        assert lineas(largo) >= 10, semilla
        assert periodo(lineas(largo)) == pytest.approx(0.75), semilla
        assert estado(corto) == estado(largo), semilla
        if not largo.terminada:  # terminada, el tiempo que sobra ya no cuenta
            assert corto._acumulado == pytest.approx(largo._acumulado, abs=1e-6), (
                semilla
            )


def test_un_avance_largo_recalcula_el_periodo_en_cada_vuelta() -> None:
    """Tras llegar a 10 líneas dentro del avance, lo que sobra se cuenta con 0,75."""
    juego = Bloques(0)
    llenar(juego, {19: "ZZZZZZZZZ.", 18: "Z........."})
    juego._lineas = 9
    poner(
        juego, I, ESTADOS_I[1], 16, 6
    )  # vertical en la columna 9, apoyada: completa la 19
    juego.avanzar(0.8 + 0.75)  # el primer periodo (0,8) fija y borra; sobran 0,75
    assert lineas(juego) == 10
    assert fila_de_la_pieza(juego) == 1


# --- Borrar filas --------------------------------------------------------------------


def soltar_i_vertical_en_la_columna_9(juego: Bloques) -> None:
    poner(juego, I, ESTADOS_I[1], 0, 6)
    juego.accion(Accion.SOLTAR)


@pytest.mark.parametrize(
    ("n", "puntos_esperados"), [(1, 10), (2, 40), (3, 90), (4, 160)]
)
def test_n_filas_a_la_vez_suman_10_por_n_al_cuadrado(
    n: int, puntos_esperados: int
) -> None:
    juego = Bloques(2)
    llenar(juego, {19 - k: "ZZZZZZZZZ." for k in range(n)})
    soltar_i_vertical_en_la_columna_9(juego)
    assert puntos(juego) == puntos_esperados
    assert lineas(juego) == n
    # lo que no era fila completa de la I (4 − n casillas) baja hasta el fondo
    sobrantes = {(19 - k, 9) for k in range(4 - n)}
    fijados = {
        (f, c)
        for f, fila in enumerate(juego.tablero())
        for c, celda in enumerate(fila)
        if celda is Celda.FORMA_I and f >= 4
    }
    assert fijados == sobrantes


def test_lo_de_arriba_baja_y_conserva_su_forma() -> None:
    juego = Bloques(2)
    llenar(juego, {17: ".TTSSZZJJ.", 18: ".OOLLTTSS.", 19: "ZZZZZZZZZ."})
    soltar_i_vertical_en_la_columna_9(juego)
    assert puntos(juego) == 10
    texto = texto_del_pozo(juego)
    assert texto[19] == ".OOLLTTSSI"
    assert texto[18] == ".TTSSZZJJI"
    assert texto[17] == ".........I"
    assert texto[16] == ".........."


def test_solo_se_borran_las_filas_completas_aunque_no_sean_contiguas() -> None:
    juego = Bloques(2)
    llenar(juego, {17: "ZZZZZZZZZ.", 18: "ZZZZ.ZZZZ.", 19: "ZZZZZZZZZ."})
    soltar_i_vertical_en_la_columna_9(juego)
    assert lineas(juego) == 2
    assert puntos(juego) == 40
    texto = texto_del_pozo(juego)
    # la fila 18 (con su hueco) baja a la 19 y el trozo de la I que sobra, a la 18
    assert texto[19] == "ZZZZ.ZZZZI"
    assert texto[18] == ".........I"
    assert texto[17] == ".........."


def test_los_puntos_y_las_lineas_se_acumulan() -> None:
    juego = Bloques(2)
    llenar(juego, {19: "ZZZZZZZZZ."})
    soltar_i_vertical_en_la_columna_9(juego)
    assert (puntos(juego), lineas(juego)) == (10, 1)
    vaciar(juego)
    llenar(juego, {18: "ZZZZZZZZZ.", 19: "ZZZZZZZZZ."})
    soltar_i_vertical_en_la_columna_9(juego)
    assert (puntos(juego), lineas(juego)) == (50, 3)


def test_diez_lineas_acortan_el_periodo() -> None:
    juego = Bloques(2)
    juego._lineas = 9
    llenar(juego, {19: "ZZZZZZZZZ."})
    soltar_i_vertical_en_la_columna_9(juego)
    assert lineas(juego) == 10
    pieza_actual = fila_de_la_pieza(juego)
    juego.avanzar(0.74)
    assert fila_de_la_pieza(juego) == pieza_actual
    juego.avanzar(0.01)
    assert fila_de_la_pieza(juego) == pieza_actual + 1


def test_se_borra_antes_de_sacar_la_pieza_siguiente() -> None:
    """La I fijada en la fila 0 la completa: sin borrarla antes, otra I no cabría."""
    juego = Bloques(2)
    llenar(juego, {0: "ZZZ....ZZZ"} | {f: ".ZZZZZZZZZ" for f in range(1, FILAS)})
    pieza_nueva(juego, I)
    siguiente(juego, I)
    juego.accion(Accion.SOLTAR)
    assert not juego.terminada
    assert lineas(juego) == 1
    assert puntos(juego) == 10
    assert texto_del_pozo(juego)[0] == "...IIII..."


# --- El final ------------------------------------------------------------------------


def preparar_final() -> Bloques:
    """Filas 2 a 19 llenas salvo la columna 0: la O no baja y la siguiente no cabe."""
    juego = Bloques(4)
    llenar(juego, {f: ".ZZZZZZZZZ" for f in range(2, FILAS)})
    pieza_nueva(juego, O)
    siguiente(juego, O)
    return juego


def test_si_la_pieza_nueva_no_cabe_la_partida_termina() -> None:
    juego = preparar_final()
    juego._puntos = 70
    assert not juego.terminada
    juego.accion(Accion.SOLTAR)
    assert juego.terminada
    assert juego.ganada is False
    assert juego.marca == 70


def test_la_marca_es_none_mientras_se_juega_y_los_puntos_al_terminar() -> None:
    juego = preparar_final()
    assert juego.marca is None
    juego.accion(Accion.SOLTAR)
    assert juego.marca == 0
    assert juego.marca == puntos(juego)


def test_el_final_llega_tambien_por_la_caida_automatica() -> None:
    juego = preparar_final()
    juego.avanzar(0.8)  # no puede bajar: se fija y la siguiente no cabe
    assert juego.terminada
    assert juego.fijadas == 1


def test_tras_terminar_accion_y_avanzar_no_cambian_nada() -> None:
    juego = preparar_final()
    juego.accion(Accion.SOLTAR)
    antes = estado(juego)
    acumulado = juego._acumulado
    for a in Accion:
        juego.accion(a)
    juego.avanzar(10)
    assert estado(juego) == antes
    assert juego._acumulado == acumulado


def test_el_tablero_final_no_dibuja_la_pieza_que_no_cupo() -> None:
    juego = preparar_final()
    juego.accion(Accion.SOLTAR)
    # solo los bloques del pozo: 18 filas de 9 y la O fijada (4)
    assert len(ocupadas(juego)) == 18 * 9 + 4


# --- Propiedades ---------------------------------------------------------------------


def test_el_tablero_cuadra_con_lo_fijado_y_lo_borrado_en_partidas_al_azar() -> None:
    """Bloques del tablero = 4 por pieza fijada − 10 por línea (+ la que cae)."""
    for semilla in range(25):
        azar = random.Random(semilla)
        juego = Bloques(semilla)
        for _ in range(3000):
            if juego.terminada:
                break
            if azar.random() < 0.3:
                juego.avanzar(azar.choice([0.05, 0.3, 0.8, 1.7]))
            else:
                juego.accion(
                    azar.choice(
                        [Accion.IZQUIERDA, Accion.DERECHA, Accion.GIRAR, Accion.ABAJO]
                        * 3
                        + [Accion.SOLTAR]
                    )
                )
            en_el_tablero = len(ocupadas(juego))
            cayendo = 0 if juego.terminada else 4
            assert en_el_tablero == 4 * juego.fijadas - 10 * lineas(juego) + cayendo
            assert all(Celda.VACIA in fila for fila in juego._pozo)
        assert puntos(juego) >= 10 * lineas(juego)


def test_misma_semilla_y_mismas_llamadas_dan_el_mismo_resultado() -> None:
    def jugar(semilla: int) -> tuple[object, ...]:
        azar = random.Random(99)
        juego = Bloques(semilla)
        for _ in range(500):
            if azar.random() < 0.3:
                juego.avanzar(azar.choice([0.05, 0.4, 0.9]))
            else:
                juego.accion(azar.choice(list(Accion)))
        return estado(juego)

    assert jugar(11) == jugar(11)
    assert jugar(11) != jugar(12)


def test_marcador_da_puntos_y_lineas() -> None:
    juego = Bloques(2)
    llenar(juego, {18: "ZZZZZZZZZ.", 19: "ZZZZZZZZZ."})
    soltar_i_vertical_en_la_columna_9(juego)
    assert juego.marcador() == (("Puntos", "40"), ("Líneas", "2"))
