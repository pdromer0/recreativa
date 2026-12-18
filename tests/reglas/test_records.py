"""Tabla de récords: top 10, empates y marca 0 (T-02, hito-1.md#récords)."""

from datetime import date

import pytest

from recreativa.reglas.records import MAXIMO, Entrada, insertar, ordenar

DIA = date(2026, 12, 17)
OTRO_DIA = date(2026, 12, 18)


def _tabla(*marcas: int, fecha: date = DIA) -> tuple[Entrada, ...]:
    return tuple(Entrada(m, fecha) for m in marcas)


def _marcas(tabla: tuple[Entrada, ...]) -> list[int]:
    return [e.marca for e in tabla]


@pytest.mark.parametrize("menor_es_mejor", [False, True])
def test_en_una_tabla_vacia_entra_primera(menor_es_mejor: bool) -> None:
    tabla, puesto = insertar((), 42, DIA, menor_es_mejor)
    assert puesto == 1
    assert tabla == (Entrada(42, DIA),)


def test_mayor_es_mejor_ordena_de_mayor_a_menor() -> None:
    tabla: tuple[Entrada, ...] = ()
    puestos = []
    for marca in (5, 9, 1, 7):
        tabla, puesto = insertar(tabla, marca, DIA, False)
        puestos.append(puesto)
    assert _marcas(tabla) == [9, 7, 5, 1]
    assert puestos == [1, 1, 3, 2]


def test_menor_es_mejor_ordena_de_menor_a_mayor() -> None:
    tabla: tuple[Entrada, ...] = ()
    puestos = []
    for marca in (734, 900, 120, 500):
        tabla, puesto = insertar(tabla, marca, DIA, True)
        puestos.append(puesto)
    assert _marcas(tabla) == [120, 500, 734, 900]
    assert puestos == [1, 2, 1, 2]


@pytest.mark.parametrize(
    ("marcas", "menor_es_mejor", "puesto"),
    [((9, 5, 5, 1), False, 4), ((1, 5, 5, 9), True, 4)],
)
def test_en_un_empate_la_nueva_va_detras_de_las_iguales(
    marcas: tuple[int, ...], menor_es_mejor: bool, puesto: int
) -> None:
    antes = _tabla(*marcas, fecha=OTRO_DIA)
    tabla, obtenido = insertar(antes, 5, DIA, menor_es_mejor)
    assert obtenido == puesto
    # La nueva tiene una fecha anterior y aun así va detrás: manda el orden de llegada.
    assert tabla[puesto - 1] == Entrada(5, DIA)
    assert tabla[: puesto - 1] == antes[: puesto - 1]
    assert tabla[puesto:] == antes[puesto - 1 :]


@pytest.mark.parametrize(
    ("marcas", "menor_es_mejor", "igual"),
    [(tuple(range(10, 0, -1)), False, 1), (tuple(range(1, 11)), True, 10)],
)
def test_igualar_la_decima_no_entra(
    marcas: tuple[int, ...], menor_es_mejor: bool, igual: int
) -> None:
    antes = _tabla(*marcas)
    tabla, puesto = insertar(antes, igual, OTRO_DIA, menor_es_mejor)
    assert puesto is None
    assert tabla == antes


@pytest.mark.parametrize("menor_es_mejor", [False, True])
@pytest.mark.parametrize("marcas", [(), (3, 2)])
def test_una_marca_de_0_no_entra(menor_es_mejor: bool, marcas: tuple[int, ...]) -> None:
    antes = ordenar(_tabla(*marcas), menor_es_mejor)
    tabla, puesto = insertar(antes, 0, DIA, menor_es_mejor)
    assert puesto is None
    assert tabla == antes


@pytest.mark.parametrize("menor_es_mejor", [False, True])
def test_una_marca_negativa_tampoco_entra(menor_es_mejor: bool) -> None:
    assert insertar((), -3, DIA, menor_es_mejor) == ((), None)


@pytest.mark.parametrize(
    ("marcas", "menor_es_mejor", "nueva", "esperadas"),
    [
        (
            tuple(range(10, 0, -1)),
            False,
            11,
            [11, *range(10, 1, -1)],
        ),
        (tuple(range(1, 11)), True, 1, [1, 1, *range(2, 10)]),
        (tuple(range(2, 12)), True, 1, list(range(1, 11))),
    ],
)
def test_la_tabla_nunca_pasa_de_10(
    marcas: tuple[int, ...],
    menor_es_mejor: bool,
    nueva: int,
    esperadas: list[int],
) -> None:
    tabla, puesto = insertar(_tabla(*marcas), nueva, OTRO_DIA, menor_es_mejor)
    assert puesto is not None
    assert len(tabla) == MAXIMO == 10
    assert _marcas(tabla) == esperadas


def test_llenar_la_tabla_de_uno_en_uno_no_pasa_de_10() -> None:
    tabla: tuple[Entrada, ...] = ()
    for marca in range(1, 16):
        tabla, puesto = insertar(tabla, marca, DIA, False)
        assert puesto == 1
        assert len(tabla) <= 10
    assert _marcas(tabla) == list(range(15, 5, -1))


def test_insertar_no_cambia_la_tabla_que_recibe() -> None:
    antes = [Entrada(3, DIA)]
    insertar(antes, 5, DIA, False)
    assert antes == [Entrada(3, DIA)]


def test_entrada_es_congelada() -> None:
    entrada = Entrada(1, DIA)
    with pytest.raises(AttributeError):
        entrada.marca = 2  # type: ignore[misc]


@pytest.mark.parametrize(
    ("menor_es_mejor", "esperadas"),
    [
        (False, [(9, "b"), (5, "a"), (5, "c"), (1, "d")]),
        (True, [(1, "d"), (5, "a"), (5, "c"), (9, "b")]),
    ],
)
def test_ordenar_es_estable_y_no_mira_la_fecha(
    menor_es_mejor: bool, esperadas: list[tuple[int, str]]
) -> None:
    # «c» tiene una fecha anterior a «a», pero va detrás porque llegó después.
    fechas = {
        "a": date(2026, 12, 10),
        "b": date(2026, 12, 11),
        "c": date(2026, 1, 1),
        "d": date(2026, 12, 12),
    }
    tabla = tuple(
        Entrada(m, fechas[n]) for m, n in [(5, "a"), (9, "b"), (5, "c"), (1, "d")]
    )
    assert ordenar(tabla, menor_es_mejor) == tuple(
        Entrada(m, fechas[n]) for m, n in esperadas
    )
