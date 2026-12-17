# ADR 0001 — Python 3.14 y Textual, en la terminal

- **Estado:** Aceptada
- **Fecha:** 2026-12-17
- **Tipo:** stack
- **Decidido por:** pedro
- **Reversibilidad:** media; las reglas de cada juego van en Python puro, sin importar Textual, así
  que cambiar de librería obliga a rehacer solo la capa de pantalla.

## Contexto

recreativa es una plataforma local de juegos clásicos propios (serpiente, buscaminas y bloques que
caen en el hito 1; marcianos en el hito 2), solo con teclado, sin sonido ni red, para Linux
incluido WSL (`producto.md`). Es el piloto de Menairos: el hito 1 se hace en modo automático, así que
el agente tiene que poder comprobar con tests casi todo lo que hace, sin pantalla. Hay que elegir
si corre en la terminal o en una ventana, y con qué librería. La plantilla de stack disponible es
`python-uv` (Python 3.14, uv, pytest, ruff, pyright, pre-commit).

## Decisión

- **Lenguaje:** Python 3.14, con uv (plantillas `base` y `python-uv`).
- **Interfaz:** en la terminal, con **Textual** (≥ 8.2.8, < 9).
- **Separación en dos capas:** las reglas de cada juego y de los récords van en Python puro y no
  importan Textual; la pantalla (menús, tableros, pausa, ayuda) va en una capa aparte que usa las
  reglas.
- **Dependencias del hito 1** (fijadas en `uv.lock`):
  - De ejecución: `textual>=8.2.8,<9`.
  - De desarrollo, propias de este proyecto: `pytest-asyncio>=1.5.0,<2` (los tests de Textual con
    `run_test()` y `Pilot` son asíncronos; se evita la 2.0, aún en pre-release).
  - De desarrollo, que ya trae la plantilla `python-uv`: `pytest>=9.2.0`, `pytest-timeout`, `ruff`,
    `pyright[nodejs]` y `pre-commit`.
- **Configuración de pytest-asyncio:** `asyncio_mode = "auto"` en `[tool.pytest.ini_options]` de
  `pyproject.toml`, para no marcar cada test asíncrono con `@pytest.mark.asyncio`. Se configura al
  preparar el entorno, junto con las dependencias y antes de la primera tarea.
- **Sin snapshots visuales:** no se usa `pytest-textual-snapshot`; lo visual se juzga a ojo en la
  demo.
- **Instalación antes de la primera tarea:** las sesiones automáticas no tienen red para instalar
  librerías, así que todas las dependencias anteriores quedan fijadas en `uv.lock` e instaladas al
  preparar el entorno (hito 0), antes de la primera tarea del hito 1. Ninguna tarea del hito 1
  añade dependencias.

## Alternativas consideradas

Consultadas el 2026-12-17.

- **Python 3.14 + Textual 8.2.8, en la terminal (elegida).** Textual 8.2.8, publicada el
  2026-06-30, licencia MIT, Python 3.9 a 3.14 (no declara 3.15):
  <https://pypi.org/project/textual/>. Trae pruebas sin pantalla (`App.run_test()` devuelve un
  `Pilot` que pulsa teclas), con pytest y pytest-asyncio:
  <https://textual.textualize.io/guide/testing/>. pytest-asyncio 1.5.0, publicada el 2026-11-12,
  Apache-2.0, Python 3.10 a 3.15: <https://pypi.org/project/pytest-asyncio/>. pytest 9.2.0,
  publicada el 2026-10-27, Python ≥ 3.10: <https://pypi.org/project/pytest/>. Compatible con
  Python 3.14.
- **Python 3.14 + pygame-ce 2.5.8, en una ventana con WSLg.** pygame-ce 2.5.8, publicada el
  2026-08-09, LGPL 2.1, Python 3.10 a 3.15: <https://pypi.org/project/pygame-ce/>. Distingue
  pulsar y soltar teclas y da control total del dibujo, pero las pruebas solo cubren la lógica: su
  documentación cita `SDL_VIDEODRIVER` sin dar el valor para correr sin pantalla
  (<https://pyga.me/docs/ref/display.html>, pendiente de comprobar), y depende de WSLg y de su
  controlador de GPU (<https://learn.microsoft.com/en-us/windows/wsl/tutorials/gui-apps>).
  Compatible con Python 3.14. Descartada por ser peor para el modo automático.
- **Python 3.14 + `curses` (biblioteca estándar), en la terminal.** Sin dependencias
  (<https://docs.python.org/3.14/library/curses.html>), pero de bajo nivel y sin herramientas de
  prueba sin pantalla; más código propio. Compatible con Python 3.14. Descartada.
- **Pyxel 3.0.8, en una ventana.** Publicada el 2026-12-16, MIT, Python ≥ 3.11:
  <https://pypi.org/project/pyxel/>. No se pudo comprobar que su fuente admita á, é y ñ (los
  textos van en español), y publicó versión el día anterior a la consulta. Descartada.
- **Versión de Python.** 3.14 y 3.15 están en mantenimiento de correcciones; 3.14 tiene soporte
  hasta 2030-10: <https://devguide.python.org/versions/>. Se elige 3.14 porque es la última que
  Textual declara compatible y es la de la plantilla `python-uv`.

## Consecuencias

- El agente puede probar sin pantalla tanto las reglas (tests normales) como los menús, la pausa y
  la ayuda (tests asíncronos con `Pilot`). Lo visual se juzga a ojo en la demo.
- El aspecto es de caracteres en cuadrícula; se diseña para eso.
- **Limitación conocida: teclas mantenidas.** Las terminales, en general, no informan de cuándo se
  suelta una tecla; moverse manteniendo una tecla depende de la autorrepetición del teclado. En
  serpiente, buscaminas y bloques que caen no estorba, pero **hay que revisarla antes de hacer
  marcianos en el hito 2**, y si no basta, valorar la ventana (pygame-ce) solo para la capa de
  pantalla.
- Textual no declara Python 3.15: subir de versión de Python espera a que lo haga.
- Al ser las dependencias fijas antes del hito 1, una librería nueva necesita volver a preparar el
  entorno; no se añade en una tarea.
- Coste cero: todo es software libre (MIT, Apache-2.0 y, en la plantilla, licencias libres).
