"""El reloj manual de las pruebas de pantalla (hito-1.md#pruebas).

Se pasa a la App (o a `PantallaJuego`) en lugar de `time.monotonic`: devuelve un tiempo
fijo que solo cambia cuando el test lo mueve. `time.monotonic` no se sustituye nunca.
"""


class RelojManual:
    """Invocable sin argumentos que devuelve segundos; `mover` lo adelanta."""

    def __init__(self, inicio: float = 0.0) -> None:
        self.ahora = inicio

    def __call__(self) -> float:
        return self.ahora

    def mover(self, segundos: float) -> None:
        self.ahora += segundos
