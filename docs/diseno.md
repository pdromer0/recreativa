# recreativa — diseño

> **Estado:** borrador (2026-12-17). Lo escribe `/crear-spec` (fases 4 a 6); los encabezados son
> fijos.

## Arquitectura

<!-- Las piezas del sistema y cómo se relacionan; un diagrama si ayuda. -->

## Componentes

<!-- Un apartado por componente: qué hace, qué expone y de qué depende. -->

## Datos

<!-- Qué datos se guardan, dónde y con qué formato. -->

## Stack

Decisión y alternativas en [ADR 0001](decisiones/0001-python-textual-en-terminal.md).

- **Lenguaje:** Python 3.14, gestionado con uv.
- **Plantillas de stack:** `base` y `python-uv`.
- **Interfaz:** en la terminal, con Textual (≥ 8.2.8, < 9).
- **Dos capas:** las reglas de cada juego y de los récords en Python puro, sin importar Textual; la
  pantalla, en una capa aparte. Cambiar de librería obliga a rehacer solo la pantalla.
- **Dependencias del hito 1**, fijadas en `uv.lock` e instaladas al preparar el entorno, antes de la
  primera tarea (las sesiones automáticas no tienen red):
  - ejecución: `textual>=8.2.8,<9`;
  - desarrollo: `pytest-asyncio>=1.5.0,<2`, más lo que trae `python-uv` (`pytest>=9.2.0`,
    `pytest-timeout`, `ruff`, `pyright[nodejs]`, `pre-commit`).
- **Herramientas:** formato y lint con ruff, tipos con pyright, tests con pytest (los de pantalla,
  asíncronos con `run_test()` y `Pilot`). `asyncio_mode = "auto"` en `pyproject.toml`, configurado al
  preparar el entorno junto con las dependencias. Sin snapshots visuales.
- **Limitación conocida:** en la terminal no se sabe cuándo se suelta una tecla; se revisa antes de
  marcianos (hito 2).

## Entornos

<!-- Dónde se desarrolla, se prueba y se ejecuta. -->

## Coste

- **Construirlo:** cero en dinero. Todas las dependencias son software libre (Textual, MIT;
  pytest-asyncio, Apache-2.0; las de la plantilla, libres) y no hay servicios de pago. El coste real
  es el de las sesiones de los agentes que hacen las tareas.
- **Ejecutarlo:** cero; corre en local, sin red ni servicios.
- **Mantenerlo:** bajo. Las versiones van acotadas por arriba (`<9`, `<2`) y fijadas en `uv.lock`;
  subir Textual de versión mayor o Python a 3.15 es una decisión aparte.

## Riesgos

<!-- Cada riesgo, su probabilidad, su impacto y qué se hace si ocurre. -->
