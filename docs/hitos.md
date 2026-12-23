# recreativa — hitos

> **Estado:** borrador (2026-12-17). Un `##` por hito, con sus cuatro `###` fijos.

## Vista general

- **Hito 0 · Entorno** (lo hace `/preparar-entorno`; no se especifica aquí): repositorio, integración
  continua, plantillas `base` y `python-uv`, dependencias del ADR 0001 instaladas y `asyncio_mode =
  "auto"` configurado antes de la primera tarea.
- **Hito 1 · Tres clásicos con récords:** la plataforma completa (menú, partida con pausa,
  confirmación y ayuda, récords) y tres juegos: serpiente, buscaminas y bloques que caen. Piloto de
  Menairos en modo automático, en 8 tareas como máximo.
- **Hito 2 · Web y Marcianos:** recreativa pasa a una web local con aspecto de mueble de
  recreativa: Víbora, Desminado y Derrumbe con sus reglas, Marcianos nuevo, ratón en Desminado y
  sonido; el back en Python guarda los récords en SQLite. Antes, un PR de Pedro del hito 0 añade la
  plantilla `typescript-node`, las dependencias de npm y PyPI, la fuente y las imágenes. La terminal
  del hito 1 queda congelada.

Las mejoras que siguen fuera (elegir la dificultad e iniciales al batir un récord) no tienen hito:
están en `abiertas.md`, y Pedro decide al cerrar el hito 2 si alguna entra en el siguiente.

## Hito 1 — Tres clásicos con récords

### Objetivo

Abrir recreativa en la terminal, elegir serpiente, buscaminas o bloques que caen en el menú, jugar
una partida completa (con pausa, reinicio, salida y ayuda de teclas) y que la marca quede entre los
récords de ese juego, también al volver a abrir el programa. Cubre los casos de uso CU-01 a CU-09 de
`producto.md` para estos tres juegos.

### Contenido

Ocho tareas como máximo; cada juego es una sola tarea (reglas, teclas propias, entrada en el catálogo
y sus tests) sobre la pantalla de juego común. Reparto previsto, que se ajusta en la fase 8:

1. **Base:** interfaz `Juego`, catálogo y mapa de teclas.
2. **Tabla y almacén de récords** (crítica): top 10 con empates, fichero JSON versionado, una sola
   ventana (se lee solo al arrancar), escritura atómica, fichero ausente, dañado, ilegible o no
   escribible.
3. **Aplicación, menú y terminal pequeña:** la App sin las teclas por defecto de Textual, el menú
   (juegos, «Récords», «Salir») y el aviso «Agranda la terminal».
4. **Pantalla de juego común:** temporizador, pausa con el tablero tapado, confirmación de `R` y
   `Esc`, y ayuda; probada con un juego de mentira.
5. **Serpiente.**
6. **Buscaminas.**
7. **Bloques que caen.**
8. **Fin de partida, pantalla de récords y recorrido completo:** marca y puesto al acabar, `R` y
   `Esc` en el fin, tabla de récords por juego, y un test de punta a punta.

### Criterios de salida

- Las tareas del hito (8 como máximo) están fusionadas y la integración continua está en verde:
  formato, lint, tipos y tests.
- Pasan todas las comprobaciones ✅ de «Validación funcional» de `specs/hito-1.md`.
- Pedro ha hecho los pasos 👁 de la demo y los da por buenos.
- Se cumplen los criterios de éxito de `producto.md` que se pueden comprobar en el hito: arranque en
  menos de 2 s en el ordenador de Pedro, 3 teclas o menos hasta jugar, funciona sin red, récords que
  se conservan, y fichero de récords ausente o dañado tratado como se describe. El uso real durante
  dos semanas no es condición de cierre.
- No se ha añadido ninguna dependencia fuera de las del ADR 0001.
- Al cerrar, Pedro decide qué mejoras de `abiertas.md` entran, si alguna, en el hito 2.

### Demo funcional

1. ✅ Los tests de reglas de los tres juegos, de la tabla de récords y del almacén pasan.
2. ✅ Con `Pilot`, sin pantalla: desde el menú se entra en cada juego; `P` pausa (temporizador
   detenido y tablero tapado); `R` y `Esc` piden confirmación (`S` / `N` o `Esc`); `?` pausa y abre
   la ayuda (estas transiciones, con un juego de prueba); al acabar se ven la marca y el puesto
   (con los juegos reales: Víbora con récord, Desminado ganado y perdido, y Derrumbe hasta llenar el
   pozo); «Récords» muestra la tabla de cada juego.
3. ✅ Con `Pilot`: `Ctrl+Q`, `Ctrl+C`, `Ctrl+P` y `Tab` no hacen nada, y encoger la terminal a mitad
   de partida la deja en pausa con el aviso.
4. ✅ El almacén, con un fichero ausente, dañado o no escribible, se comporta como dice
   `diseno.md` (Datos).
5. 👁 Pedro lanza `uv run recreativa` en su terminal: el menú aparece en menos de 2 s y está jugando
   en 3 teclas o menos.
6. 👁 Pedro juega una partida completa de cada juego: se ve bien en 80×24, los controles responden y
   los nombres, textos y aspecto son propios y en español.
7. 👁 En la pausa el tablero queda tapado; la ayuda muestra las teclas comunes y las del juego.
8. 👁 Pedro consigue una marca que muestre «Nuevo récord: puesto N», apunta el juego, la marca y la
   fecha, cierra el programa, lo vuelve a abrir y la ve en «Récords» con esa fecha.
9. 👁 Encoge la terminal a mitad de partida: se pausa y avisa; al agrandarla sigue en pausa hasta
   pulsar `P`.
10. 👁 `Ctrl+C` en su terminal real no cierra el programa.
11. 👁 Con la red desactivada, todo funciona igual.

## Hito 2 — Web y Marcianos

### Objetivo

Abrir recreativa en el navegador, con el servidor en el mismo ordenador, elegir Víbora, Desminado,
Derrumbe o Marcianos en el menú de un mueble de recreativa, jugar una partida completa (con pausa,
reinicio, salida, ayuda, sonido que se silencia con `V` y, en Desminado, ratón) y que la marca quede
entre los récords de ese juego, también al reiniciar el servidor. Cubre los casos de uso CU-01 a
CU-10 de `producto.md`. Especificación: `specs/hito-2.md`.

### Contenido

Doce tareas de desarrollo y dos paradas, en este orden (el detalle, en `specs/hito-2.tareas.yaml`):

1. **Base de la web:** mueble, menú y lienzo (T-01) y motor de partida con su tabla de estados
   (T-02).
2. **Back:** servidor de la web con la comprobación de origen (T-03, crítica) y récords en SQLite
   con su API (T-04, crítica).
3. **Fin de partida y cliente de la API** (T-05) y **página «Récords»** (T-06).
4. **Víbora** (T-07) → **parada** de Pedro (T-08).
5. **Desminado, con ratón** (T-09), **Derrumbe** (T-11) y **Marcianos** (T-13), seguidos → **parada**
   de Pedro para los tres a la vez (T-14).
6. **Sonido** (T-15, en manual, en la nube de Claude Code).
7. **Recorrido completo y capturas** (T-16).

Las paradas y el sonido van en `modo: manual`; el resto, en automático. Con una parada abierta no
arranca ninguna otra tarea: todas las posteriores dependen de ella.

### Criterios de salida

- El PR de Pedro del hito 0 (plantilla `typescript-node`, dependencias, fuente e imágenes) está
  fusionado antes de la primera tarea, y ninguna tarea ha añadido dependencias.
- Las 14 tareas planificadas están cerradas: las de desarrollo, fusionadas, y las dos paradas (T-08
  y T-14), con el OK de Pedro (y su PR de ajustes, si lo hubo).
- La integración continua está en verde con las tres plantillas: formato, lint, tipos, tests,
  construcción y tests de navegador.
- Pasan todas las comprobaciones ✅ de «Validación funcional» de `specs/hito-2.md`, y Pedro ha hecho
  los pasos 👁 y los da por buenos.
- Se cumplen los criterios de éxito de `producto.md`: 3 teclas o menos hasta jugar, sin internet,
  los cuatro juegos con teclado y Desminado también con ratón, récords que se conservan al reiniciar
  el servidor, base ausente o dañada tratada como dice `diseno.md` («Datos»), aviso cuando no se puede
  guardar.
- La terminal del hito 1 sigue funcionando y sus tests pasan sin cambios.

### Demo funcional

1. ✅ Los tests del front pasan: reglas de los cuatro juegos (las de Víbora, Desminado y Derrumbe,
   las mismas del hito 1), motor de partida, páginas, cliente y sonido.
2. ✅ Los tests del back pasan: servidor, cabeceras, base de récords y API, con todos los ejemplos
   de `contrato/`.
3. ✅ La web se construye y los tests de navegador pasan, incluido el recorrido contra el back real
   (guardar una marca, reiniciar el servidor y volver a verla).
4. ✅ Los tests de la terminal del hito 1 siguen pasando.
5. 👁 Pedro arranca el servidor en WSL, abre `http://localhost:8765` en el navegador de Windows y está
   jugando en 3 teclas o menos.
6. 👁 Juega a los cuatro juegos (Desminado también con ratón): se ven como sus imágenes, responden
   bien y se juegan con gusto.
7. 👁 Los sonidos suenan bien; `V` los quita y los devuelve, también al volver a abrir la web.
8. 👁 Perder el foco o encoger la ventana pausa la partida, que sigue en pausa hasta pulsar `P`.
9. 👁 Consigue un récord, reinicia el servidor y la marca sigue en «Récords» con su fecha.
10. 👁 Con internet desactivado, todo funciona igual.
