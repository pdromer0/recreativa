# recreativa — hitos

> **Estado:** borrador (2026-12-17). Un `##` por hito, con sus cuatro `###` fijos.

## Vista general

- **Hito 0 · Entorno** (lo hace `/preparar-entorno`; no se especifica aquí): repositorio, integración
  continua, plantillas `base` y `python-uv`, dependencias del ADR 0001 instaladas y `asyncio_mode =
  "auto"` configurado antes de la primera tarea.
- **Hito 1 · Tres clásicos con récords:** la plataforma completa (menú, partida con pausa,
  confirmación y ayuda, récords) y tres juegos: serpiente, buscaminas y bloques que caen. Piloto de
  Menairos en modo automático, en 8 tareas como máximo.
- **Hito 2 · Marcianos:** primero, una decisión escrita sobre las teclas mantenidas; después,
  marcianos sobre la misma plataforma.

Las mejoras que quedaron fuera (dificultad, iniciales, ratón en el buscaminas y sonido) no tienen
hito: están en `abiertas.md`, y Pedro decide al cerrar el hito 1, después de jugar, si alguna entra
en el hito 2.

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

## Hito 2 — Marcianos

### Objetivo

Jugar a una versión propia de marcianos en la misma plataforma, con su tabla de récords, después de
haber decidido por escrito cómo se resuelve moverse con una tecla mantenida en la terminal.

### Contenido

1. **Revisión de las teclas mantenidas** (primero): prueba en la terminal de Pedro de cómo llega la
   autorrepetición de teclas a Textual y si basta para moverse en marcianos. Decisión escrita: seguir
   en la terminal o cambiar la capa de pantalla; si cambia, con un ADR.
2. **Marcianos:** reglas, teclas propias, entrada en el catálogo y sus tests, sobre la pantalla de
   juego común (o la que resulte de la decisión anterior).
3. **Mejoras de `abiertas.md`** que Pedro decida incluir al cerrar el hito 1, si alguna.

### Criterios de salida

- La decisión sobre las teclas mantenidas está escrita (y su ADR, si cambia la capa de pantalla)
  antes de empezar marcianos.
- Marcianos está en el menú, en la ayuda y en «Récords», y su marca se guarda como la de los demás.
- Los tres juegos del hito 1 siguen funcionando: sus tests pasan sin cambios en sus reglas.
- La integración continua está en verde y Pedro ha hecho los pasos 👁 de la demo.

### Demo funcional

1. ✅ Los tests de reglas de marcianos pasan, y los de los juegos del hito 1 siguen pasando.
2. ✅ Con `Pilot`: marcianos aparece en el menú, en la ayuda y en «Récords», y una partida acabada
   guarda su marca.
3. 👁 Pedro juega una partida de marcianos moviéndose con una tecla mantenida y le resulta jugable.
4. 👁 Su marca de marcianos aparece en «Récords» al volver a abrir el programa.
