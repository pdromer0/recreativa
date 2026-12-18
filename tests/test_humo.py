"""Test de humo: el paquete se importa."""

import recreativa


def test_el_paquete_se_importa() -> None:
    assert recreativa.__version__ == "0.1.0"
