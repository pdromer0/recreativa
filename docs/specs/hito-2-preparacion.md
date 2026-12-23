# recreativa · hito 2 (web) · preparación

> Entrada de `/crear-spec --siguiente`, aprobada por Pedro el 2026-12-23. Tiene dos partes: el resumen de producto y
> el diseño visual. Si difieren, manda el resumen. Es **ayuda externa**: lo preparó el chat con Pedro antes de
> especificar, y hay que contarlo al medir su tiempo.

## Qué es

recreativa pasa a una web local con aspecto de mueble de recreativa. En el navegador se juega a Víbora, Desminado,
Derrumbe y un juego nuevo de marcianos. Se añaden ratón en Desminado y sonido. Sigue siendo para un solo jugador, en
su ordenador, sin cuentas y sin internet.

## Fases que se reabren (OK de Pedro)

- **2:** el jugador abre una dirección local; el menú web no tiene «Salir», se cierra la pestaña. Desminado admite
  ratón y el sonido se puede silenciar.
- **3:** entran web local, marcianos, ratón y sonido. Siguen fuera dificultad, iniciales, perfiles, cambio de
  teclas, móvil, juego en línea y publicación en internet.
- **4:** se añade `typescript-node` a `base` y `python-uv`.
- **5:** arquitectura, contrato de la API, datos y aspecto.
- **6:** navegador de Windows contra WSL, Node, y nube de Claude Code para una tarea.

La fase 1 no cambia. En `hitos.md`, «Hito 2 — Marcianos» se reescribe, no se duplica. La revisión de teclas
mantenidas sobra: el navegador avisa al soltar una tecla. Ratón y sonido salen de `abiertas.md`.

## Decidido

- Los juegos corren en el navegador (TypeScript). El back (Python y SQLite) solo guarda récords.
- Framework del front: el recomendado, React 19 con React Router 8 en modo SPA. El del back se compara en la fase 4.
  Versiones consultadas, nunca de memoria.
- Una sola orden arranca todo: el back sirve la web ya construida y la API en el mismo puerto.
- El back solo escucha en local y rechaza peticiones de otras webs. Sin usuarios ni claves.
- La terminal queda congelada y sus tests siguen pasando. Única excepción: la lista de dependencias permitidas
  (`tests/test_dependencias.py`), que se amplía en el PR del hito 0.
- Las dependencias de npm y PyPI, la fuente y las imágenes entran en un PR de Pedro del hito 0: no hay tarea para
  añadir el framework.

## Reglas de los juegos

- **Víbora, Desminado y Derrumbe** conservan las suyas: criterios de T-05, T-06 y T-07 de `hito-1.tareas.yaml` y
  «Decisiones de Pedro» de `hito-1.md`. Se reescriben en TypeScript con los mismos casos de prueba; no hace falta que
  una semilla dé la misma partida que en Python.
- **Desminado:** clic izquierdo descubre y clic derecho marca. Las minas se ven al ganar y al perder; la casilla
  roja, solo al perder.
- **Marcianos:**
  - Flechas para moverse, también manteniéndolas; Espacio dispara. Un disparo propio a la vez.
  - 3 filas de 7 enemigos: 30, 20 y 10 puntos, de arriba abajo. Avanzan de lado y bajan una fila al tocar el borde.
    Tres disparos enemigos a la vez como mucho.
  - 3 vidas y escudo de 5 segmentos. Cada impacto quita uno; a cero se pierde una vida, el escudo se recarga y hay
    1 segundo sin daño.
  - Al vaciar la formación llega otra, un 10 % más rápida, con un tope de velocidad.
  - Acaba sin vidas o si la formación llega a la altura de la nave. No se gana: la marca son los puntos y mayor es
    mejor.

## Partida y teclas

- Comunes: flechas, `P` pausa, `R` reinicia, `Esc` sale al menú, `?` ayuda y `V` silencia.
- Reiniciar o salir a media partida pide confirmación. Con algo encima, la partida se detiene y el tablero se tapa,
  como en el hito 1.
- Si la ventana pierde el foco o baja de 640 de ancho o 540 de alto, la partida se pausa. Sigue en pausa hasta
  pulsar `P`.
- En los menús funcionan el tabulador y el foco visible.

## Récords

- Las 10 mejores marcas por juego, con fecha y las reglas de empate del hito 1. Empiezan de cero.
- Una marca de 0 y una partida abandonada no se guardan.
- Base de datos fuera del repo. Si está dañada, se aparta sin sobrescribirla y se avisa.
- Si no se puede guardar, se avisa y se puede seguir jugando.

## Cómo se construye

- Un hito de 10 a 12 tareas de desarrollo, en automático, más 4 paradas. Si no cabe, el sonido pasa a un hito 3.
- **Una parada tras cada juego:** una tarea con `modo: manual` que depende de todas las de ese juego. Pedro juega y da
  su OK: la cierra a mano si le gusta, o con un PR de ajustes si pide cambios. Con una parada abierta no arranca
  ninguna otra tarea: todas las posteriores dependen de ella, directa o indirectamente.
- **Orden:** base (mueble, menú y pantalla de juego), récords y fin de partida → Víbora → parada → Desminado → parada →
  Derrumbe → parada → Marcianos → parada → sonido → recorrido completo.
- Los criterios de cada parada los juzga Pedro, no un agente: se ve como sus imágenes, responde bien a los controles
  y se juega con gusto.
- La tarea de sonido va con `modo: manual`, en la nube de Claude Code.
- La tarea de récords del back es crítica y espera `aprobado-pedro`.

## Éxito

- De abrir la web a jugar, 3 teclas o menos. Funciona sin internet.
- Los récords siguen ahí al reiniciar el servidor.
- Los cuatro juegos se juegan enteros con teclado; Desminado, también con ratón.
- Pedro juzga el parecido con sus imágenes, el sonido y si se juega con gusto.

# Diseño visual

## 3. El mueble

**La web es un mueble de recreativa;** cada juego corre dentro de su pantalla. Base: la imagen de Pedro
`mueble.png` (1024 × 936), usada tal cual como marco.

| Elemento | Color medido |
| --- | --- |
| Fondo de la página (la sala) | `#484548` |
| Mueble, negro mate | `#212122` |
| Franjas laterales, morado y cian | `#971AA2` · `#13E3D7` |
| Marquesina, crema con franjas moradas en «V» | `#FEF4D9` · `#C617BA` |
| Pantalla, con marco gris | `#000000` · marco `#4B4B4C` |
| Panel de mandos | `#1D1D1D` |
| Joystick y botones rojo, amarillo y azul | `#FC4041` · `#FB2116` · `#FEDC0B` · `#016EE9` |

- **Hueco de la pantalla, medido en la imagen:** de **20,1 % a 79,7 %** del ancho y de **28,4 % a 74,0 %** del
  alto (610 × 427 px, proporción 1,43). El juego se coloca ahí en porcentajes, para que encaje a cualquier tamaño.
- **La capa del juego es 4:3,** centrada en el hueco; las dos bandas laterales que sobran quedan en negro (son
  pantalla). El fondo del juego cubre el hueco entero.
- **La marquesina** lleva «Recreativa» en el menú y el nombre del juego durante la partida, en la fuente pixel.
- **El joystick y los botones reaccionan** a las teclas: las flechas inclinan el joystick; el botón rojo es la
  acción principal (disparar, girar, destapar), el amarillo la segunda (soltar, bandera) y el azul la pausa. Solo
  es visual: no se pulsan con el ratón.
- **Ventana pequeña:** el mueble escala entero para caber en la ventana. Por debajo de 640 px de ancho o 540 de
  alto, aviso «Agranda la ventana» y la partida se pausa; al agrandarla sigue en pausa hasta pulsar `P` (la misma
  regla que la terminal pequeña del hito 1). Con esos mínimos, el lienzo del juego nunca se ve a menos de su
  tamaño real.
- **Perder el foco** (otra pestaña u otra ventana) también pausa la partida, y sigue en pausa hasta pulsar `P`.

## 4. Los fondos

Imágenes de Pedro, una por juego, **sin nada del juego encima** (comprobadas por el chat: 4:3 y zona libre oscura
y lisa).

| Juego | Fichero | Escena | Zona libre |
| --- | --- | --- | --- |
| Víbora | `vibora-bosque.png` | Bosque con setas, rocas y un tronco | Todo salvo un marco fino en los bordes |
| Derrumbe | `derrumbe-hielo.png` | Cueva de hielo con cristales | La columna central |
| Marcianos | `marcianos-planeta-rojo.png` | Planeta rojo sobre montañas y nubes | Los dos tercios de arriba |
| Desminado | `desminado-jardin.png` | Selva con ruinas, cascada y una estatua | El 70 % central |

## 5. Lo común a los cuatro juegos

### 5.1 Lienzo y sprites

- **Lienzo interno de 320 × 240** (4:3) para los cuatro juegos, que se escala entero a la capa del juego. La
  escala puede no ser entera (a 1280 × 720 es 1,37), pero los bordes de los píxeles se ven nítidos, nunca borrosos.
- **Los tableros caben:** Víbora, 30 × 18 casillas de 8 (240 × 144); Derrumbe, 10 × 20 de 8 (80 × 160);
  Desminado, 16 × 16 de 12 (192 × 192). Queda sitio para el marcador.
- **Pixel art en rejilla de 8 × 8** (12 × 12 las casillas de Desminado; los enemigos grandes, hasta 16 × 16).
- **Cada sprite es una matriz de letras con su paleta,** en código. Sin ficheros de imagen para los sprites.
- **Bisel:** luz arriba a la izquierda, sombra abajo a la derecha.

### 5.2 Efecto CRT

Líneas de barrido finas y un leve oscurecimiento en las esquinas, encima de todo lo de la pantalla. Con
`prefers-reduced-motion`, sin parpadeo.

### 5.3 Marcador y textos

- **Fuente pixel** para el marcador, la marquesina y los menús. Candidata: Press Start 2P (licencia OFL), como
  dependencia de npm, para que funcione sin red; se confirma en la fase 4.
- **Puntuación de 6 cifras** con ceros a la izquierda, en dorado `#F8C64A`, en Víbora, Derrumbe y Marcianos.
  Desminado muestra el tiempo y las minas que faltan. Textos en español, propios.

### 5.4 Sonido

Efectos cortos generados en el navegador (Web Audio), sin ficheros: comer, girar, línea completa, disparo,
explosión, mina, bandera, nuevo récord y fin de partida. Sin música. Suena tras la primera tecla o clic (los
navegadores no dejan antes); **`V` silencia** en todas las pantallas y se recuerda en el navegador. No es `M`,
que en Desminado pone la bandera.

## 6. Cada juego

Colores sacados de su fondo y de las imágenes de inspiración de Pedro.

**Víbora (bosque):**

- Cuerpo de bloques verdes con brillo: `#B5F06A` luz, `#5FB82E` medio, `#2E7D1F` sombra.
- La cabeza lleva dos ojos que miran hacia donde avanza y una lengua roja que aparece y desaparece cada medio
  segundo.
- Manzana roja `#E8352C` con brillo, hoja verde y rabito.
- Rejilla tenue visible.

**Derrumbe (cueva de hielo):**

- Bloques con bisel y faceta en X, como un cristal.
- 7 piezas de la gama del hielo (cian `#3FD8EF`, azul `#5AA2FF`, morado `#9A5CF0`, lila, turquesa, blanco hielo y
  un rojo de contraste). Es la paleta de la web; la de la terminal no cambia.
- Junto al tablero, la caja de la pieza siguiente y la puntuación, en un marco cian.

**Marcianos (planeta rojo):**

- Formación de 3 filas × 7, con tres enemigos dorados (`#F8C64A`, núcleo `#FF5A1F`), uno por fila: rombo pequeño,
  rombo con alas y acorazado grande. Cada uno tiene dos dibujos que se alternan al moverse.
- Nave cian `#2FD6C8` con núcleo naranja y estela que parpadea.
- Disparo propio cian; disparos enemigos naranjas.
- Marcador: vidas (3 naves) a la izquierda, puntuación en el centro y **escudo de 5 segmentos** cian a la
  derecha.
- Sus reglas están en el resumen de producto («Reglas de los juegos»); los números que falten (velocidades, tope
  y ritmo de disparo) los fija la fase 8.

**Desminado (jardín en ruinas):**

- Casilla tapada de piedra verde con bisel y motas de musgo en un sitio distinto por casilla.
- Destapada, clara y lisa (`#DCEBE2`), con números grandes en los **colores clásicos** (1 azul, 2 verde, 3 rojo…;
  cambio respecto a la referencia, por legibilidad y contraste).
- Bandera roja con mástil blanco.
- Las minas se ven al acabar, se gane o se pierda (regla del hito 1): esfera oscura con pinchos. Al perder, la
  que se ha destapado va sobre casilla roja.
- **Ratón:** clic izquierdo destapa, clic derecho pone o quita la bandera. El teclado sigue funcionando.

## 7. Imágenes que aporta Pedro (PR del hito 0)

| Fichero | Uso | Dónde |
| --- | --- | --- |
| `mueble.png` | Marco de la web | Carpeta de recursos de la web |
| `vibora-bosque.png`, `derrumbe-hielo.png`, `marcianos-planeta-rojo.png`, `desminado-jardin.png` | Fondos | Carpeta de recursos de la web |
| Las cuatro imágenes de inspiración (2 × 2 escenas por juego) | Referencia para el agente | `docs/diseno/referencias/`, citadas en `diseno.md` |

- Generadas por Pedro, con permiso para usarlas en el repo público (2026-12-22).
- Antes de entrar: los fondos a 1024 × 768 (escalado sin suavizar, para el pixel art) y comprimidas. La orden se
  da al preparar el PR.

## 8. Qué se prueba y qué mira Pedro

**Lo comprueba el agente (✅):**

- cada sprite tiene su tamaño y solo usa colores de su paleta;
- los ojos de la serpiente siguen la dirección;
- las 7 piezas son distintas;
- el juego queda dentro del hueco de la pantalla a 1280 × 720 y a 800 de ancho, y por debajo de 640 de ancho o
  540 de alto sale el aviso y la partida se pausa;
- perder el foco pausa la partida;
- contraste AA (4,5:1) del texto y de los números de Desminado;
- todo se juega con teclado y el foco se ve en los menús;
- el clic izquierdo y el derecho en Desminado;
- cada efecto de sonido se lanza en su momento (con un doble de Web Audio) y `V` lo silencia;
- las capturas del informe de cierre, una por juego y una del menú.

**Lo mira Pedro (👁):**

- que se parece a sus imágenes y se ve bien;
- que los sonidos suenan bien;
- que los cuatro juegos se juegan con gusto.
