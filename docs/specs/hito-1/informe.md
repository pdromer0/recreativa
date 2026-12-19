# Informe del hito 1

<!-- Lo genera `menairos informe 1`. Marca tus veredictos aquí mismo (6.2); `menairos cierre --aprobar` los lee. -->

Cambia `Versión: pendiente` por la versión que se publica (`X.Y.Z`): la etiqueta y la Release serán `vX.Y.Z`.

Versión: 0.1.0

## Decisiones marcadas

64 decisiones en el hito (0 de Pedro, 64 del agente); 2 marcadas, difíciles de revertir o de impacto alto o señaladas por el revisor (2).

Cambia cada `Veredicto: pendiente` por `aceptada`, `corregir` o `elevar-a-adr`.

### T-04-D10

- Tarea: T-04 · Decidida por: agente · Reversibilidad: reversible · Impacto: bajo · Marcada por el revisor

> **Decisión:** Línea `#marca`: «Etiqueta: valor» de cada par de `marcador()`, separados por tres espacios; línea `#teclas`: una ayuda corta fija («Flechas: mover · P: pausa · R: reiniciar · Esc: menú · ?: ayuda»). Las dos, centradas y de todo el ancho; el marco, un contenedor con borde alrededor del `Tablero`.
>
> **Motivo:** Así cada valor queda junto a su etiqueta (V1 R-29) y el `Tablero` mide exactamente 2 columnas por casilla y una fila por fila, con el borde fuera de su región.
>
> **Alternativas:**
> - Una ayuda corta generada del mapa de teclas, con las propias de cada juego.

Veredicto: aceptada

### T-07-D6

- Tarea: T-07 · Decidida por: agente · Reversibilidad: reversible · Impacto: bajo · Marcada por el revisor

> **Decisión:** La línea de ayuda corta de la partida («Flechas: mover · P: pausa…») no cambia en Derrumbe, aunque `↑` gire: la ayuda completa (`?`) sí lo dice, sin «Mover arriba» y con «Girar» y «Soltar».
>
> **Motivo:** La línea corta es común y fija desde T-04 (y T-04 la prueba); la spec de T-07 no pide cambiarla y los criterios de aceptación piden la ayuda completa por `texto_ayuda`, que ya sustituye la tecla común.
>
> **Alternativas:**
> - Poner a cada juego su propia línea corta.

Veredicto: aceptada

## Validación funcional

El agente ha ejecutado cada ✅: `[x]` es que su orden pasó. Las 👁 son tuyas: marca `[x]` lo que funciona (con un matiz, añade `nota: …` detrás), o cambia `[ ]` por `[!]` y añade `fallo: …` con lo que has visto.

En el PR de cierre de Actions, marca cada ✅ por su id en tu «Request changes»: `V2: al siguiente hito` para una que falla, y `V3: relanzar`, `V3: pasa` o `V3: falla` para una no-ejecutada.

- [x] ✅ El código tiene el formato de ruff — `uv run --frozen ruff format --check .`
  Comprobación `V1`: pasa <!-- menairos:comprobacion id=V1 resultado=pasa -->
- [x] ✅ El lint de ruff pasa — `uv run --frozen ruff check .`
  Comprobación `V2`: pasa <!-- menairos:comprobacion id=V2 resultado=pasa -->
- [x] ✅ Los tipos pasan con pyright — `uv run --frozen pyright`
  Comprobación `V3`: pasa <!-- menairos:comprobacion id=V3 resultado=pasa -->
- [x] ✅ Las reglas no importan Textual ni nada de `recreativa` fuera de `reglas` — `uv run --frozen pytest tests/test_capas.py`
  Comprobación `V4`: pasa <!-- menairos:comprobacion id=V4 resultado=pasa -->
- [x] ✅ No hay dependencias fuera del ADR 0001 — `uv run --frozen pytest tests/test_dependencias.py`
  Comprobación `V5`: pasa <!-- menairos:comprobacion id=V5 resultado=pasa -->
- [x] ✅ Ningún test escribe en los récords reales — `uv run --frozen pytest tests/test_aislamiento.py`
  Comprobación `V6`: pasa <!-- menairos:comprobacion id=V6 resultado=pasa -->
- [x] ✅ Interfaz `Juego`, catálogo y mapa de teclas — `uv run --frozen pytest tests/test_base.py`
  Comprobación `V7`: pasa <!-- menairos:comprobacion id=V7 resultado=pasa -->
- [x] ✅ Tabla de récords: top 10, empates y marca 0 — `uv run --frozen pytest tests/reglas/test_records.py`
  Comprobación `V8`: pasa <!-- menairos:comprobacion id=V8 resultado=pasa -->
- [x] ✅ Almacén: ruta, formato, ausente, dañado, ilegible, no escribible y una sola ventana — `uv run --frozen pytest tests/test_almacen.py`
  Comprobación `V9`: pasa <!-- menairos:comprobacion id=V9 resultado=pasa -->
- [x] ✅ App y menú, teclas de Textual desactivadas y terminal pequeña — `uv run --frozen pytest tests/pantallas/test_menu.py`
  Comprobación `V10`: pasa <!-- menairos:comprobacion id=V10 resultado=pasa -->
- [x] ✅ Pantalla de juego: tabla de estados (en marcha, detenida y terminada), temporizador y, al acabar, ventana de fin abierta — `uv run --frozen pytest tests/pantallas/test_juego.py`
  Comprobación `V11`: pasa <!-- menairos:comprobacion id=V11 resultado=pasa -->
- [x] ✅ Reglas de Víbora — `uv run --frozen pytest tests/reglas/test_serpiente.py`
  Comprobación `V12`: pasa <!-- menairos:comprobacion id=V12 resultado=pasa -->
- [x] ✅ Reglas de Desminado — `uv run --frozen pytest tests/reglas/test_buscaminas.py`
  Comprobación `V13`: pasa <!-- menairos:comprobacion id=V13 resultado=pasa -->
- [x] ✅ Reglas de Derrumbe — `uv run --frozen pytest tests/reglas/test_bloques.py`
  Comprobación `V14`: pasa <!-- menairos:comprobacion id=V14 resultado=pasa -->
- [x] ✅ Los tres juegos caben en 80×24 con marco, marca y ayuda — `uv run --frozen pytest tests/pantallas/test_tamano.py`
  Comprobación `V15`: pasa <!-- menairos:comprobacion id=V15 resultado=pasa -->
- [x] ✅ Ventana de fin y pantalla de récords — `uv run --frozen pytest tests/pantallas/test_fin.py`
  Comprobación `V16`: pasa <!-- menairos:comprobacion id=V16 resultado=pasa -->
- [x] ✅ Recorrido completo sin red, con récord que se conserva al reabrir — `uv run --frozen pytest tests/pantallas/test_recorrido.py`
  Comprobación `V17`: pasa <!-- menairos:comprobacion id=V17 resultado=pasa -->
- [x] ✅ Toda la batería de tests pasa — `uv run --frozen pytest`
  Comprobación `V18`: pasa <!-- menairos:comprobacion id=V18 resultado=pasa -->
- [x] 👁 Pedro lanza `uv run recreativa` en su terminal: el menú aparece en menos de 2 s y está jugando en 3 teclas o menos.
- [x] 👁 Pedro juega una partida completa de Víbora, Desminado y Derrumbe: se ven bien en 80×24, los controles responden, las 7 formas de Derrumbe se distinguen por su color (las comprueba entre el pozo y la vista previa y, si en una partida no salen todas, juega otra) y los nombres, textos y aspecto son propios y en español.
- [x] 👁 En la pausa el tablero queda tapado (en Derrumbe, también la vista previa) y la ayuda muestra las teclas comunes y las del juego.
- [x] 👁 Pedro consigue una marca que muestre «Nuevo récord: puesto N», apunta el juego, la marca y la fecha, cierra el programa, lo vuelve a abrir y la ve en «Récords» con esa fecha.
- [x] 👁 Encoge la terminal a mitad de partida: se pausa y avisa; al agrandarla sigue en pausa hasta pulsar `P`.
- [x] 👁 `Ctrl+C`, `Ctrl+Q` y `Ctrl+P` en su terminal real no cierran el programa ni abren nada.
- [x] 👁 Con la red desactivada, todo funciona igual.

## Métricas

8 tareas; 8 con PR, de ellos 8 fusionados. PR descartados por su autor o su rama: 0.

| Tarea | PR | Estado | Abierto → fusionado | Plan aprobado | N3 | Rondas | Ajustes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T-01 | [#13](https://github.com/pdromer0/recreativa/pull/13) | fusionado | 0:04:44 | 2026-12-18T18:55:39Z | 5 s | 0 | no |
| T-02 | [#14](https://github.com/pdromer0/recreativa/pull/14) | fusionado | 0:45:06 | 2026-12-18T19:22:42Z | 8 s | 0 | no |
| T-03 | [#15](https://github.com/pdromer0/recreativa/pull/15) | fusionado | 0:04:55 | 2026-12-18T20:38:19Z | 20 s | 0 | no |
| T-04 | [#16](https://github.com/pdromer0/recreativa/pull/16) | fusionado | 0:37:03 | sin dato | 80 s | 0 | sí |
| T-05 | [#17](https://github.com/pdromer0/recreativa/pull/17) | fusionado | 0:04:22 | 2026-12-18T22:01:49Z | 86 s | 0 | no |
| T-06 | [#18](https://github.com/pdromer0/recreativa/pull/18) | fusionado | 0:04:19 | 2026-12-18T22:19:00Z | 80 s | 0 | no |
| T-07 | [#19](https://github.com/pdromer0/recreativa/pull/19) | fusionado | 0:05:48 | 2026-12-18T22:43:49Z | 88 s | 0 | no |
| T-08 | [#20](https://github.com/pdromer0/recreativa/pull/20) | fusionado | 0:06:35 | 2026-12-18T23:21:25Z | 115 s | 0 | no |

## Consumo y guardarraíles

18 sesiones con métricas (18 de las tareas); duración 3:37:26 y 1313 turnos, sin dato en 0 y 0.

| Tarea | Papel | Intento | Ejecución | Duración | Turnos |
| --- | --- | --- | --- | --- | --- |
| T-01 | implementar | 1 | 50364798699 | 0:16:08 | 208 |
| T-01 | revisar | 1 | 50368125558 | 0:02:46 | 12 |
| T-02 | implementar | 1 | 50369008528 | 0:28:03 | 229 |
| T-02 | revisar | 1 | 50374548458 | 0:04:15 | 14 |
| T-03 | implementar | 1 | 50382087108 | 0:09:58 | 120 |
| T-03 | revisar | 1 | 50385174007 | 0:02:50 | 11 |
| T-04 | implementar | 1 | 50386005343 | 0:25:50 | 128 |
| T-04 | revisar | 1 | 50390857610 | 0:05:45 | 17 |
| T-04 | corregir | 1 | 50392105867 | 0:19:56 | 106 |
| T-04 | revisar | 1 | 50395646195 | 0:05:22 | 10 |
| T-05 | implementar | 1 | 50396883364 | 0:08:24 | 67 |
| T-05 | revisar | 1 | 50398840903 | 0:02:24 | 11 |
| T-06 | implementar | 1 | 50399545953 | 0:12:48 | 64 |
| T-06 | revisar | 1 | 50402048205 | 0:02:26 | 11 |
| T-07 | implementar | 1 | 50402726559 | 0:28:15 | 108 |
| T-07 | revisar | 1 | 50407451132 | 0:03:51 | 13 |
| T-08 | implementar | 1 | 50408294825 | 0:33:33 | 173 |
| T-08 | revisar | 1 | 50413313084 | 0:04:43 | 11 |

**Tokens por modelo**

| Modelo | Entrada | Salida | Caché leída | Caché creada |
| --- | --- | --- | --- | --- |
| `claude-opus-5-5` | 1530 | 770787 | 95137210 | 2589254 |
| `claude-sonnet-5-5` | 536 | 286383 | 31849764 | 731608 |

**Disparos de las sesiones**

- T-01 · implementar · intento 1: `sesion-turnos` · 208 de 125
- T-02 · implementar · intento 1: `sesion-turnos` · 229 de 125
- T-03 · implementar · intento 1: `sesion-turnos` · 120 de 125
- T-04 · implementar · intento 1: `sesion-turnos` · 128 de 125
- T-04 · revisar · intento 1: `sesion-turnos` · 17 de 20
- T-04 · corregir · intento 1: `sesion-turnos` · 106 de 100
- T-07 · implementar · intento 1: `sesion-turnos` · 108 de 125
- T-08 · implementar · intento 1: `sesion-turnos` · 173 de 125

**Denegaciones**

`Bash` 104, `Read` 1

**Presupuesto del día**

- 2026-12-18: cerca del tope

**Hito**

Sin disparo: 18 sesiones de las tareas.

## Desviaciones y pendientes

Ninguna.

## Disparadores del método

Estado de cada módulo en `menairos.toml` y su disparador escrito. Los disparadores se evalúan a mano.

| Módulo | Estado | Disparador | Evaluación |
| --- | --- | --- | --- |
| orquestador | piloto | sin disparador definido | a mano |
| auto_merge | piloto | sin disparador definido | a mano |
| revisor_plan | activo | sin disparador definido | a mano |
| mutante | inactivo | más de 2 versiones incorrectas por tarea, o el árbol se ensucia (5.7) | a mano |

## Ajustes propuestos

Los propone un script sin modelo. Acepta o rechaza cada uno en tu «Request changes» del PR de cierre (`A1: acepto`, `A2: rechazo`): el que no cites queda rechazado, y los aceptados se escriben en `menairos.toml`.

- `A1` · `guardarrailes.max_turnos.implementacion` = 250 · aceptado <!-- menairos:ajuste id=A1 clave=guardarrailes.max_turnos.implementacion valor=250 estado=aceptado -->
- `A2` · `guardarrailes.max_turnos.revision` = 21 · aceptado <!-- menairos:ajuste id=A2 clave=guardarrailes.max_turnos.revision valor=21 estado=aceptado -->
- `A3` · `guardarrailes.timeout_min.implementacion` = 36 · rechazado <!-- menairos:ajuste id=A3 clave=guardarrailes.timeout_min.implementacion valor=36 estado=rechazado -->
- `A4` · `guardarrailes.timeout_min.revision` = 8 · rechazado <!-- menairos:ajuste id=A4 clave=guardarrailes.timeout_min.revision valor=8 estado=rechazado -->
- `A5` · `guardarrailes.sesiones_por_tarea` = 5 · rechazado <!-- menairos:ajuste id=A5 clave=guardarrailes.sesiones_por_tarea valor=5 estado=rechazado -->

## Lecciones del método

Cambia «Ninguna.» por una lista, con un elemento `- …` por lección sobre Menairos: `menairos cierre --aprobar` abre un issue por cada una en el repo de Menairos.

- El tope de 125 turnos se queda corto: 4 de 8 implementaciones lo pasan (hasta 229), y la corrección de T-04 pasa el suyo (106 de 100). La acción marca el run en rojo aunque la tarea se entregue bien, y eso confunde al mirar Actions.
- Los ajustes del cierre bajan topes con poca muestra: con 8 tareas proponen bajar los minutos de 90 a 36 y las sesiones de 8 a 5, sin margen para tareas más grandes. Revisar el umbral de muestra y el margen, y fijar los valores por defecto con datos de varios hitos.
- 104 órdenes Bash denegadas en 18 sesiones: ver cuáles eran, para saber si la barrera es demasiado estricta o si el agente insiste en órdenes prohibidas.
