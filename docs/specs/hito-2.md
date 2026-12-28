# Hito 2 — Web y Marcianos

> **Estado:** borrador (2026-12-23). Tareas: `hito-2.tareas.yaml`. Objetivo,
> criterios de salida y demo funcional: `../hitos.md`.

## Objetivo

recreativa pasa a ser una web local con aspecto de mueble de recreativa: en el navegador se juega a
Víbora, Desminado y Derrumbe, con sus reglas del hito 1, y a Marcianos, un juego nuevo. Desminado
admite ratón y todo suena, con `V` para silenciar. El back, en Python, solo guarda los récords, en una
base SQLite fuera del repo. La terminal del hito 1 queda congelada. Cubre los casos de uso CU-01 a
CU-10 de `../producto.md`.

Antes de la primera tarea, un PR de Pedro del hito 0 deja instalado todo lo de «Stack» de
`../diseno.md` (dependencias de npm y PyPI, la plantilla `typescript-node`, la configuración de React
Router en modo SPA, la fuente y las imágenes). Ninguna tarea añade dependencias.

Se construye en este orden, con una **parada** de Pedro tras Víbora y otra al final de los juegos:
base (mueble, menú y partida), back y récords, fin de partida → Víbora → parada → Desminado →
Derrumbe → Marcianos → parada → sonido → recorrido completo.

## Base de la web

Lo que T-01 deja hecho para todas las páginas («Aspecto» y «Web · Páginas y mueble» de
`../diseno.md`).

- **Mueble:** `mueble.png` como marco, sobre el fondo de la sala, escalado entero para caber en la
  ventana y centrado. El hueco de la pantalla, en porcentajes del mueble (de 20,1 % a 79,7 % del
  ancho y de 28,4 % a 74,0 % del alto); dentro, la capa del juego en 4:3, centrada, con bandas negras
  a los lados. El fondo del juego cubre la capa del juego entera, no las bandas. Medidas que se
  comprueban: a 1280 × 720 y a 800 × 600, la capa del juego queda entera dentro del hueco (con 1 px
  de tolerancia por redondeo) y su proporción es 4:3 (±1 %).
- **Lienzo:** 320 × 240 píxeles internos, escalado a la capa del juego sin suavizado. Con el mínimo
  de ventana (640 × 540), la capa del juego mide al menos 320 × 240 píxeles de CSS.
- **Marquesina:** «Recreativa» en el menú y en «Récords»; el nombre del juego en la partida. Texto en
  Press Start 2P, color `#212122` sobre la crema.
- **Joystick y botones:** las flechas inclinan el joystick hacia su lado mientras se mantienen; el
  botón rojo se ilumina con la acción principal del juego, el amarillo con la segunda y el azul con
  `P`. Mientras no se pulsa nada, en reposo. No responden al ratón.
- **Efecto CRT** encima de todo lo de la pantalla: líneas de barrido y esquinas oscurecidas. Con
  `prefers-reduced-motion: reduce`, sin ningún parpadeo ni animación del efecto.
- **Catálogo de juegos de la web:** la lista ordenada de juegos (nombre del contrato, nombre que se
  ve, sentido de la marca, formato de la marca, teclas propias con su descripción, qué acción enciende
  el botón rojo y cuál el amarillo, y cómo se crea). De ella salen el menú, la ayuda, la página de
  juego y «Récords». Solo lleva **juegos hechos**: T-01 la deja vacía y cada tarea de juego añade el
  suyo, y al final del hito el orden es Víbora, Desminado, Derrumbe y Marcianos. En la parada de
  Víbora el menú enseña «Víbora» y «Récords», nada más. Los juegos y catálogos de prueba solo existen
  en los tests: la web construida no los lleva. Los tests que cuentan juegos los sacan del catálogo,
  no de un número escrito.
- **Menú:** los juegos del catálogo, en su orden, y «Récords», con el primero señalado al abrir. `↑` y `↓` mueven la señal y se paran en los extremos; `Enter` elige; `Tab` y
  `Mayús+Tab` mueven el foco por las mismas opciones, con el foco visible (un recuadro de 2 px como
  mínimo, que contrasta 3:1 con el fondo). `?` sobre un juego abre su ayuda y `Esc` o `?` la cierran.
  Elegir un juego lleva a `/juego/NOMBRE` y empieza la partida; elegir «Récords», a `/records`.
- **Aviso del arranque:** si `GET /api/records` trae `aviso`, el menú lo enseña en una línea propia.
  Tabla de estados del menú:

| Estado | Se abre el menú | Llega la respuesta sin aviso | Llega la respuesta con aviso | Falla la petición | `↑`, `↓`, `Enter`, `Tab`, `?` |
| --- | --- | --- | --- | --- | --- |
| Cargando | Se ignora; sigue en Cargando | No enseña nada; pasa a Sin aviso | Enseña el aviso; pasa a Con aviso | Enseña «No se puede hablar con el servidor: los récords no se guardarán»; pasa a Sin servidor | Funcionan; sigue en Cargando |
| Sin aviso | Pide los datos; pasa a Cargando | Se ignora; sigue en Sin aviso | Se ignora; sigue en Sin aviso | Se ignora; sigue en Sin aviso | Funcionan; sigue en Sin aviso |
| Con aviso | Pide los datos; pasa a Cargando | Se ignora; sigue en Con aviso | Se ignora; sigue en Con aviso | Se ignora; sigue en Con aviso | Funcionan; sigue en Con aviso |
| Sin servidor | Pide los datos; pasa a Cargando | Se ignora; sigue en Sin servidor | Se ignora; sigue en Sin servidor | Se ignora; sigue en Sin servidor | Funcionan; sigue en Sin servidor |

- **Ventana pequeña:** con menos de 640 de ancho o de 540 de alto, en cualquier página, se ve
  «Agranda la ventana» encima de todo y no responde ninguna tecla; al agrandarla, desaparece. En la
  partida, además, la pausa (ver «Partida»).
- **Encima del menú:** la ayuda y el aviso de ventana pequeña. Su tabla de estados es independiente
  de la del aviso del arranque:

| Estado (lo de arriba) | `↑`, `↓`, `Enter`, `Tab`, `Mayús+Tab` | `?` | `Esc` | Encoger | Agrandar |
| --- | --- | --- | --- | --- | --- |
| Menú | Funcionan como dice «Menú»; sigue en Menú (o sale de él con `Enter`) | Sobre un juego, abre su ayuda y pasa a Ayuda; sobre «Récords», nada y sigue en Menú | Nada; sigue en Menú | Pone el aviso encima; pasa a Ventana pequeña, con el menú debajo | No ocurre (la ventana ya es grande); sigue en Menú |
| Ayuda | Nada; sigue en Ayuda | Cierra la ayuda; pasa a Menú | Cierra la ayuda; pasa a Menú | Pone el aviso encima; pasa a Ventana pequeña, con la ayuda debajo | No ocurre; sigue en Ayuda |
| Ventana pequeña | Nada; sigue en Ventana pequeña | Nada; sigue en Ventana pequeña | Nada; sigue en Ventana pequeña | No ocurre (ya es pequeña); sigue en Ventana pequeña | Retira solo el aviso; pasa a lo que había debajo (Menú o Ayuda, que sigue abierta) |

Al abrir el menú empieza en Menú; si la ventana ya es pequeña, en Ventana pequeña, con el menú
debajo.

- **Rutas:** `/`, `/juego/serpiente`, `/juego/buscaminas`, `/juego/bloques`, `/juego/marcianos` y
  `/records`. Cualquier otra lleva al menú. Abrir o recargar cualquiera de ellas directamente
  funciona (el back devuelve la página).
- **Textos:** todos en español y propios. Los nombres de los juegos son «Víbora», «Desminado»,
  «Derrumbe» y «Marcianos».
- **Contraste:** el texto de las páginas y las puntuaciones doradas `#F8C64A`, sobre su fondo, al
  menos 4,5:1.

## Partida

Una única página de juego para los cuatro, con el **motor de partida** («Web · Motor de partida» de
`../diseno.md`). T-02 la hace y la prueba con un **juego de prueba** que cumple la interfaz común
(«Web · Reglas de los juegos»), cuenta el tiempo recibido, apunta las acciones y termina con una
acción, ganando o no y con la marca que se le diga (un número o ninguna).

- **Tiempo:** una vez por fotograma, el motor lee el reloj inyectado y pasa al juego lo transcurrido
  desde la referencia anterior. En los tests, un reloj manual que solo avanza cuando el test lo mueve,
  y los fotogramas se provocan a mano: ningún test espera a un fotograma real.
- **Semilla:** cada partida recibe una semilla; la primera de la sesión sale del azar del navegador
  y reiniciar usa la siguiente. Los tests la fijan.
- **Pantalla de juego:** el lienzo con el fondo del juego, el marcador del juego y una línea corta de
  ayuda con las teclas. Las superpuestas (pausa, confirmación, ayuda, fin y «Agranda la ventana») van
  dentro de la pantalla del mueble.
- **Tapado:** con la partida detenida, el lienzo no dibuja nada del juego (ni la pieza siguiente de
  Derrumbe): solo el fondo y la superpuesta.
- **Flechas mantenidas:** el motor sabe qué flechas están pulsadas (`keydown` sin soltar) y se lo dice
  al juego que lo pide (Marcianos). Detener la partida vacía las flechas mantenidas: al reanudar hay
  que volver a pulsarlas. La autorrepetición del teclado (`repeat`) llega como pulsación en todos los
  juegos salvo en Víbora, donde se ignora, y salvo en las teclas propias cuya pulsación debe contar
  una sola vez, que lo piden con `repite: false`. Son dos: `M` de Desminado (bandera) y `Espacio` de
  Derrumbe (dejar caer la pieza). `Espacio` de Marcianos sigue recibiendo la autorrepetición, y las
  flechas no cambian en ningún juego.
- **Teclas del navegador:** las teclas que usa la página no hacen lo suyo en el navegador (las
  flechas y `Espacio` no desplazan la página; `Tab` no mueve el foco durante la partida). Salir de la
  página de juego por otra vía (atrás del navegador, recargar o cerrar) abandona la partida, que no
  cuenta.

### Estados de la partida

Una partida está siempre en uno de tres estados, como en el hito 1:

- **En marcha:** no hay nada encima; el juego recibe tiempo y acciones y se ve.
- **Detenida:** hay algo encima, y manda lo de arriba del todo: la **pausa**, la **ayuda** (siempre
  sobre la pausa), la **confirmación** (sobre la partida o sobre la pausa) o el aviso de **ventana
  pequeña** (sobre cualquiera de las anteriores). El juego no recibe tiempo ni acciones y el lienzo
  está tapado.
- **Terminada:** el juego ha terminado. El lienzo queda quieto y destapado, y el juego no recibe nada
  más. Desde T-05, encima va la ventana de fin.

Pasos que usa la tabla:

- **Poner al día:** pasar al juego el tiempo transcurrido hasta este momento. Solo en marcha.
- **Fin:** si, tras poner al día o tras una acción, el juego ha terminado, la partida pasa a
  terminada; desde T-05, guarda la marca si la hay y abre la ventana de fin. Solo hay fin desde en
  marcha, así que se procesa una sola vez.
- **Detener:** dejar de pasar tiempo, vaciar las flechas mantenidas y tapar el lienzo.
- **Reanudar:** tomar una referencia de tiempo nueva y destapar el lienzo; el tiempo detenido no
  cuenta.

Si al poner al día el juego termina, se procesa el fin y la tecla, el clic o el evento que lo provocó
ya no hace nada más (salvo la ventana pequeña, cuyo aviso sale igual, encima de todo). «Encoger» es
pasar a menos de 640 × 540 (de ancho o de alto); «agrandar», volver a 640 × 540 o más. Si la partida
empieza con la ventana ya por debajo de 640 × 540 (al abrir o recargar su ruta), empieza detenida,
con la pausa y, encima, el aviso, igual que si se hubiera encogido jugando; al agrandar queda la
pausa hasta pulsar `P`.

| Estado (lo de arriba) | Tecla o evento | Qué hace | Lleva a |
| --- | --- | --- | --- |
| En marcha | Fotograma | Poner al día; si el juego termina, fin | En marcha, o terminada |
| En marcha | Flecha o tecla propia | Poner al día; si termina, fin y nada más. Si no, pasa su acción al juego (las flechas, salvo las que sustituya una tecla propia: en Derrumbe, `↑` gira) y, si termina, fin | En marcha, o terminada |
| En marcha | Soltar una flecha | Poner al día; si termina, fin y nada más. Si no, la quita de las mantenidas | En marcha, o terminada |
| En marcha | Clic izquierdo o derecho sobre una casilla (solo Desminado) | Poner al día; si termina, fin y nada más. Si no, lleva el cursor a esa casilla y pasa descubrir (izquierdo) o marcar (derecho); si termina, fin. Un clic fuera del tablero no hace nada | En marcha, o terminada |
| En marcha | `P` | Poner al día; si termina, fin y nada más. Si no, detener y abrir la pausa | Detenida (pausa), o terminada |
| En marcha | `?` | Poner al día; si termina, fin y nada más. Si no, detener, abrir la pausa y, encima, la ayuda | Detenida (ayuda), o terminada |
| En marcha | `R` o `Esc` | Poner al día; si termina, fin y nada más. Si no, detener y abrir la confirmación de reiniciar (`R`) o de salir al menú (`Esc`) | Detenida (confirmación), o terminada |
| En marcha | Perder el foco u ocultarse la pestaña | Poner al día; si termina, fin y nada más. Si no, detener y abrir la pausa | Detenida (pausa), o terminada |
| En marcha | Encoger | Poner al día; si termina, fin y, encima, el aviso. Si no, detener, abrir la pausa y, encima, el aviso | Detenida (ventana pequeña), o terminada con el aviso |
| En marcha | `S`, `N`, recuperar el foco o un cambio de tamaño sin encoger | Nada | En marcha |
| Detenida (pausa) | `P` | Cerrar la pausa y reanudar | En marcha |
| Detenida (pausa) | `?` | Abrir la ayuda encima | Detenida (ayuda) |
| Detenida (pausa) | `R` o `Esc` | Abrir la confirmación encima | Detenida (confirmación) |
| Detenida (pausa) | Flecha, tecla propia, clic, `S`, `N`, fotograma, perder o recuperar el foco | Nada | Detenida (pausa) |
| Detenida (ayuda) | `?` o `Esc` | Cerrar la ayuda | Detenida (pausa) |
| Detenida (ayuda) | Cualquier otra tecla, clic, fotograma, perder o recuperar el foco | Nada | Detenida (ayuda) |
| Detenida (confirmación) | `S`, tras `R` | Empezar otra partida del mismo juego con la semilla siguiente (también desde la pausa); la abandonada no cuenta | En marcha (partida nueva) |
| Detenida (confirmación) | `S`, tras `Esc` | Ir al menú; la partida abandonada no cuenta | Menú |
| Detenida (confirmación) | `N` o `Esc` | Cerrar la confirmación: si debajo está la partida, reanudar; si está la pausa, quedarse en ella | En marcha, o detenida (pausa) |
| Detenida (confirmación sobre la partida) | Perder el foco u ocultarse la pestaña | Meter la pausa debajo de la confirmación, que sigue abierta | Detenida (confirmación sobre la pausa) |
| Detenida (confirmación sobre la partida) | Encoger | Meter la pausa debajo de la confirmación y abrir el aviso encima | Detenida (ventana pequeña) |
| Detenida (confirmación sobre la pausa) | Perder el foco u ocultarse la pestaña | Nada | Detenida (confirmación sobre la pausa) |
| Detenida (confirmación) | Cualquier otra tecla, clic, fotograma o recuperar el foco | Nada | Detenida (confirmación) |
| Detenida (pausa, ayuda o confirmación sobre la pausa) | Encoger | Abrir el aviso encima | Detenida (ventana pequeña) |
| Detenida (ventana pequeña) | Cualquier tecla, clic, fotograma, perder o recuperar el foco | Nada | Detenida (ventana pequeña) |
| Detenida (ventana pequeña) | Agrandar | Retirar el aviso; queda lo que había debajo (la pausa, si se encogió jugando; la confirmación sobre la pausa, si se encogió con la confirmación abierta sobre la partida) | Detenida (lo de debajo) |
| Terminada | `Esc` | Hasta T-05, ir al menú. Con la ventana de fin, lo que diga su tabla | Menú, o lo que diga la ventana de fin |
| Terminada | `R` | Hasta T-05, nada. Con la ventana de fin, lo que diga su tabla | Terminada, o lo que diga la ventana de fin |
| Terminada | Flecha, tecla propia, clic, `P`, `?`, `S`, `N`, fotograma, perder o recuperar el foco | Nada | Terminada |
| Terminada | Encoger o agrandar | Poner o retirar el aviso; con él, ninguna tecla hace nada | Terminada |

`V` no está en la tabla porque no toca la partida y no existe hasta T-15 (ver «Sonido»): desde
entonces quita o devuelve el sonido en cualquier estado, salvo con el aviso de ventana pequeña, donde
no responde ninguna tecla.

## Back

El servidor y la API de «Back · Servidor y almacén de récords», «Contrato de la API» y «Datos» de
`../diseno.md`.

- **T-03, servidor (crítica):** la orden `uv run recreativa-web` (puerto 8765 o `RECREATIVA_PUERTO`), solo en
  `127.0.0.1`; los ficheros de `web/dist/client` y el `index.html` para las rutas de la web; los 404 de
  `/api/`; las comprobaciones de `Host`, `Origin`, `Sec-Fetch-Site` y `Content-Type`; sin la web
  construida o con el puerto ocupado, no arranca y lo dice en español. La carpeta de la web
  construida se puede cambiar con `RECREATIVA_WEB` (los tests usan una de prueba con un
  `index.html` y un fichero). Añade al fichero de `contrato/` (lo crea T-01 con los dos casos de
  lectura del menú) los casos de cabeceras y rutas.
- **T-04, récords (crítica):** la base `records.sqlite3` de «Datos» y las dos operaciones de récords;
  añade al fichero de `contrato/` los casos de récords. Los tests usan `RECREATIVA_BD` en una carpeta
  temporal, y un test comprueba que ninguno toca la base real.
- **Casos nuevos del contrato:** cualquier tarea que necesite otro caso (T-07, con 10 marcas de
  `serpiente`; T-16, con las marcas de sus partidas con semilla fija) lo añade al mismo fichero de
  `contrato/` sin cambiar el contrato, con sus condiciones de partida, y `test_contrato.py` lo pasa
  también contra el servidor.
- **Fecha:** la local del servidor al guardar. Los tests la fijan sin tocar el reloj del sistema (se
  inyecta).
- **Estados de la base** durante una ejecución del servidor:

| Estado | Llega un `GET /api/records` | Llega un `POST` con marca válida que entra | Llega un `POST` con marca válida que no entra | Falla la escritura |
| --- | --- | --- | --- | --- |
| Sin base (no existe el fichero) | Tablas vacías, `aviso` `null`; sigue en Sin base | Crea la carpeta y la base, guarda; `200` con el puesto; pasa a Escribible | No ocurre: con las tablas vacías, toda marca válida entra; sigue en Sin base | `503 no-guardado` «No se ha podido guardar la marca»; sigue en Sin base |
| Escribible (sana, o apartada la dañada) | Sus tablas y el `aviso` del arranque, si lo hubo; sigue en Escribible | Guarda en una transacción; `200` con el puesto; sigue en Escribible | `200 {"puesto": null}`, sin escribir; sigue en Escribible | Deshace la transacción; `503 no-guardado` «No se ha podido guardar la marca»; sigue en Escribible |
| Sin escribir (no se pudo leer o apartar al arrancar) | Tablas vacías y el aviso «No se pueden leer los récords. Las marcas de esta sesión no se guardarán»; sigue en Sin escribir | No toca el fichero; `503 no-guardado` «Las marcas de esta sesión no se guardarán»; sigue en Sin escribir | No toca el fichero; `503 no-guardado` «Las marcas de esta sesión no se guardarán»; sigue en Sin escribir | No ocurre: no se escribe; sigue en Sin escribir |

El estado inicial sale de la comprobación del arranque: sin fichero, Sin base; sano, Escribible;
dañado y apartado, Escribible con el aviso y las tablas vacías (la primera marca crea la base nueva);
ilegible o sin poder apartarlo, Sin escribir.

## Fin de partida y récords

T-05 añade la ventana de fin al estado terminada y el cliente de la API; T-06, la página «Récords». Las
marcas se escriben así: Víbora, Derrumbe y Marcianos, «1 punto» y «N puntos» (también «0 puntos»);
Desminado, segundos con una cifra decimal y coma («73,4 s»). En los marcadores de la partida, la
puntuación va con 6 cifras y ceros a la izquierda (`000042`). Ninguna marca pasa de 999 999, el
máximo del contrato y de las 6 cifras del marcador: la puntuación se queda en 999 999 y el
cronómetro de Desminado en 99 999,9 s.

- **Ventana de fin:** «Partida ganada» o «Fin de la partida»; la marca con su formato, o «Sin marca»;
  según la respuesta, «Nuevo récord: puesto N» o el aviso. `R` empieza otra partida y `Esc` va al
  menú, sin confirmación. En Desminado va al lado del tablero, sin taparlo, para que se vean las minas.
  La petición se da por fallida a los 5 s.

| Estado | Se abre con marca | Se abre sin marca (o 0) | Llega `200` con puesto | Llega `200` con `null` | Llega otro error (`503` u otro estado) | Falla la petición (red o 5 s) | `R` | `Esc` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Guardando | No ocurre; sigue en Guardando | No ocurre; sigue en Guardando | Enseña «Nuevo récord: puesto N»; pasa a Con puesto | Pasa a Sin puesto | Con `503`, enseña su `mensaje`; con otro estado, «No se ha podido guardar la marca»; pasa a No guardada | Enseña «No se ha podido guardar la marca»; pasa a No guardada | Partida nueva (la marca se guarda si llega, pero no se enseña) | Menú (igual) |
| Con puesto | No ocurre; sigue en Con puesto | No ocurre; sigue en Con puesto | Se ignora; sigue en Con puesto | Se ignora; sigue en Con puesto | Se ignora; sigue en Con puesto | Se ignora; sigue en Con puesto | Partida nueva | Menú |
| Sin puesto | No ocurre; sigue en Sin puesto | No ocurre; sigue en Sin puesto | Se ignora; sigue en Sin puesto | Se ignora; sigue en Sin puesto | Se ignora; sigue en Sin puesto | Se ignora; sigue en Sin puesto | Partida nueva | Menú |
| No guardada | No ocurre; sigue en No guardada | No ocurre; sigue en No guardada | Se ignora; sigue en No guardada | Se ignora; sigue en No guardada | Se ignora; sigue en No guardada | Se ignora; sigue en No guardada | Partida nueva | Menú |

Al terminar la partida, la ventana nace en Guardando (con `POST /api/records/{juego}`) si hay marca
de 1 o más, o en Sin puesto si no la hay. Las demás teclas no hacen nada en ningún estado.

- **Página «Récords»** (`/records`): un juego por página, solo los del catálogo y en su orden y empezando por el
  primero: su nombre y sus marcas (puesto, marca con su formato y fecha `DD/MM/AAAA`), o «Sin
  marcas». `←` y `→` pasan al anterior y al siguiente y se paran en los extremos; `Esc` vuelve al menú.
  Las 10 marcas caben en la pantalla del mueble con el mínimo de ventana. Con el catálogo vacío
  (solo antes de T-07) no hay ninguna página de juego: enseña «Sin marcas» y `Esc` vuelve al menú;
  `←` y `→` no hacen nada, y las marcas de juegos que no están en el catálogo no se enseñan.

| Estado | Se abre la página | Llegan las tablas | Falla la carga (red, 5 s o error) | `Enter` en «Reintentar» | `←` o `→` | `Esc` |
| --- | --- | --- | --- | --- | --- | --- |
| Cargando | Se ignora; sigue en Cargando | Enseña el primer juego del catálogo con sus marcas, o «Sin marcas»; con el catálogo vacío, solo «Sin marcas»; pasa a Con datos | Enseña «No se pueden cargar los récords» y «Reintentar»; pasa a Con error | No hay botón; sigue en Cargando | Se ignora; sigue en Cargando | Menú |
| Con datos | Pide los datos; pasa a Cargando | Se ignora; sigue en Con datos | Se ignora; sigue en Con datos | No hay botón; sigue en Con datos | Pasa al juego anterior o siguiente del catálogo; en los extremos, o con el catálogo vacío, nada; sigue en Con datos | Menú |
| Con error | Pide los datos; pasa a Cargando | Se ignora; sigue en Con error | Se ignora; sigue en Con error | Pide los datos; pasa a Cargando | Se ignora; sigue en Con error | Menú |

En Con datos, qué juego se enseña y si tiene marcas no es otro estado: `←` y `→` solo cambian el
juego que se ve, y «Sin marcas» es lo que se ve de un juego sin marcas o con el catálogo vacío.

- **Cliente de la API:** las peticiones y respuestas son las del contrato; sus tests usan solo los
  ejemplos de `contrato/`.

## Juegos

Cada juego es una tarea: sus reglas (TypeScript puro), sus teclas propias, su dibujo y su marcador, y
sus tests. Lo común:

- **Sprites:** matrices de letras con su paleta, en el código; cada sprite tiene el tamaño que dice
  su juego y solo usa colores de su paleta (lo comprueba un test por juego). Bisel: luz arriba a la
  izquierda y sombra abajo a la derecha.
- **Disposición:** el tablero y el marcador caben dentro del lienzo de 320 × 240 sin solaparse; el
  fondo del juego (su imagen) lo cubre entero.
- **Teclas propias en la ayuda:** la ayuda de cada juego lista las teclas comunes y las suyas, cada
  una con su descripción en español, sin la común que sustituya.
- **Las reglas del hito 1 no cambian:** Víbora, Desminado y Derrumbe cumplen los criterios de reglas
  de T-05, T-06 y T-07 de `hito-1.tareas.yaml` y las «Decisiones de Pedro» de `hito-1.md` que les
  tocan, con un test en Vitest por cada uno. Lo que allí era de Textual (catálogo, `formato_marca`,
  panel de 80 × 24, colores de la terminal) no se traslada: lo sustituye este documento. No hace falta
  que una semilla dé la misma partida que en Python.

### Víbora

- Tablero de 30 × 18 casillas de 8 px (240 × 144), con una rejilla tenue visible.
- Cuerpo de bloques verdes con brillo (`#B5F06A` luz, `#5FB82E` medio, `#2E7D1F` sombra). La cabeza
  lleva dos ojos que miran hacia donde avanza y una lengua roja que aparece y desaparece cada 0,5 s de
  partida (no corre en pausa).
- Manzana roja `#E8352C` con brillo, hoja verde y rabito.
- Marcador: «PUNTOS» y la puntuación en dorado, 6 cifras.
- Sin teclas propias; la autorrepetición de las flechas se ignora.
- Sucesos: comer y fin.

### Desminado

- Tablero de 16 × 16 casillas de 12 px (192 × 192) con 40 minas.
- Casilla tapada de piedra verde con bisel y motas de musgo en un sitio que cambia de una casilla a
  otra (fijo para cada casilla). Destapada, clara y lisa (`#DCEBE2`), con el número en su color: 1
  `#0000FF`, 2 `#007000`, 3 `#D00000`, 4 `#000080`, 5 `#800000`, 6 `#007070`, 7 `#000000` y 8
  `#505050` (todos con contraste de 4,5:1 o más sobre `#DCEBE2`). Bandera roja con mástil blanco.
  Cursor: un recuadro que se ve sobre las casillas tapadas y las destapadas.
- Mina: esfera oscura con pinchos. Las minas se ven al acabar, se gane o se pierda; al perder, la que
  se ha destapado va sobre casilla roja.
- Teclas propias: `Espacio` descubre y `M` marca. Ratón: clic izquierdo descubre y clic derecho pone o
  quita la bandera (sin menú del navegador), y llevan el cursor a esa casilla. El primer clic está
  protegido igual que la primera tecla.
- Marcador: el tiempo («0,0 s») y las minas que faltan.
- Sucesos: descubrir, bandera, mina (al perder) y ganar.

### Derrumbe

- Pozo de 10 × 20 casillas de 8 px (80 × 160). Bloques con bisel y una faceta en X, como un cristal.
- Las 7 formas, con colores de la gama del hielo, distintos entre sí: I cian `#3FD8EF`, O blanco hielo
  `#E6F7FF`, T morado `#9A5CF0`, S turquesa `#1FC8B4`, Z rojo `#F0445A`, J azul `#5AA2FF` y L lila
  `#C49BFF`. Igual en el pozo, en la pieza que cae y en la siguiente.
- Al lado del pozo, en un marco cian, la caja de la pieza siguiente (al menos 4 × 4 casillas), la
  puntuación en dorado (6 cifras) y las líneas.
- Teclas propias: `↑` gira y `Espacio` deja caer la pieza. Mantener `Espacio` deja caer una sola
  pieza: su autorrepetición no llega al juego (`repite: false`).
- Sucesos: girar, fijar, línea completa (con el número de líneas) y fin.

### Marcianos

Reglas nuevas, sobre el lienzo de 320 × 240 (`x` hacia la derecha e `y` hacia abajo, en píxeles del
lienzo). Choques: dos objetos chocan si sus rectángulos se solapan.

- **Tiempo:** las reglas avanzan en pasos fijos de 1/120 s, acumulando el tiempo de `avanzar`: un
  `avanzar` largo deja el mismo estado que varios cortos que sumen lo mismo.
- **Formación:** 3 filas de 7 enemigos; de arriba abajo, el rombo pequeño (8 × 8, 30 puntos), el
  rombo con alas (12 × 8, 20 puntos) y el acorazado (16 × 16, 10 puntos). En la posición de salida
  (la de la primera formación y la de cada oleada), el centro de cada enemigo está en
  `x` = 88 + 24 × columna (columnas 0 a 6, de izquierda a derecha) y el borde de arriba de cada fila
  en `y` = 32 + 20 × fila (filas 0 a 2, de arriba abajo). Cada enemigo tiene dos dibujos que se
  alternan cada 0,5 s.
- **Movimiento:** la formación se mueve de lado a velocidad constante dentro de cada oleada; cuando el
  enemigo vivo más a un lado llega a 8 px del borde, baja 8 px y cambia de sentido. Velocidad de la
  oleada `n` (desde 1): 16 × 1,1^(n − 1) px/s, con un tope de 48 px/s. Cada formación, la primera y
  la de cada oleada, empieza moviéndose hacia la derecha.
- **Nave:** 16 × 8, con el borde de arriba en `y` = 216; empieza centrada. Se mueve a 96 px/s
  mientras se mantiene `←` o `→` (con las dos, no se mueve) y se para a 8 px de cada borde.
- **Disparo propio:** `Espacio` dispara si no hay otro disparo propio en vuelo (la autorrepetición
  también vale). Sale del centro de la nave, mide 2 × 6 y sube a 192 px/s. Desaparece al salir por
  arriba o al dar a un enemigo, que muere y suma sus puntos.
- **Disparos enemigos:** como mucho 3 a la vez. Cada intervalo, si hay menos de 3, dispara el enemigo
  vivo más bajo de una columna elegida al azar con la semilla entre las que tienen alguno. Intervalo
  de la oleada `n`: max(0,4; 1,0 × 0,9^(n − 1)) s. Miden 2 × 6 y bajan a 96 px/s; desaparecen al
  salir por abajo o al dar a la nave.
- **Escudo y vidas:** 3 vidas y escudo de 5 segmentos. Cada impacto en la nave quita un segmento; al
  llegar a 0 se pierde una vida, el escudo vuelve a 5 y hay 1 s sin daño (los impactos se ignoran y
  la nave parpadea). Sin vidas, la partida termina.
- **Oleadas:** al morir el último enemigo, aparece una formación nueva en la posición de salida, con
  la velocidad y el intervalo de la oleada siguiente. Los disparos que estén en vuelo siguen.
- **Fin:** sin vidas, o cuando el borde de abajo de un enemigo vivo llega a `y` = 216 (la altura de
  la nave). No se gana (`ganada` siempre falso) y la marca son los puntos.
- **Orden de cada paso de 1/120 s:** (1) se mueven la nave, la formación y los disparos, y corre el
  segundo sin daño: si se cumple en este paso, la nave vuelve a ser vulnerable antes de los impactos
  de (3); (2) el disparo propio contra los enemigos (el enemigo alcanzado muere y suma sus puntos);
  (3) los disparos enemigos contra la nave, uno a uno; (4) fin, si no quedan vidas o si el borde de
  abajo de un enemigo vivo llega a `y` = 216; (5) si no ha habido fin y toca un disparo enemigo por
  intervalo, dispara (si hay menos de 3 en vuelo) el enemigo vivo más bajo de una columna elegida con
  la semilla entre las que aún tienen alguno; si no queda ninguno, ese disparo no sale; (6) si no ha
  habido fin y no quedan enemigos, oleada nueva. Así, si en el mismo paso muere el último enemigo y se
  pierde la última vida, los puntos cuentan, hay fin y no sale otra oleada; un enemigo que recibe el
  disparo en el paso en que llega a `y` = 216 muere y no da fin; un impacto en el paso en que se
  cumple el segundo sin daño quita un segmento; y un enemigo que muere en un paso ya no dispara en él.
- **Estados de la nave** (los eventos de un mismo paso, en el orden de arriba):

| Estado | Impacto de un disparo enemigo | Vence el segundo sin daño | Un enemigo vivo llega a `y` = 216 | Muere el último enemigo |
| --- | --- | --- | --- | --- |
| Vulnerable, escudo de 2 a 5 | El disparo desaparece y el escudo pierde un segmento; sigue en Vulnerable | No ocurre (no hay segundo sin daño en marcha); sigue en Vulnerable | Fin; pasa a Terminada | Oleada nueva; sigue en Vulnerable |
| Vulnerable, escudo 1 y más de una vida | El disparo desaparece; se pierde una vida, el escudo vuelve a 5, empieza el segundo sin daño y la nave parpadea; pasa a Invulnerable | No ocurre; sigue en Vulnerable | Fin; pasa a Terminada | Oleada nueva; sigue en Vulnerable |
| Vulnerable, escudo 1 en la última vida | El disparo desaparece; se pierde la última vida y hay fin; pasa a Terminada | No ocurre; sigue en Vulnerable | Fin; pasa a Terminada | Oleada nueva; sigue en Vulnerable |
| Invulnerable | El disparo desaparece sin quitar nada; sigue en Invulnerable | La nave deja de parpadear; vuelve a Vulnerable, con el escudo a 5 | Fin; pasa a Terminada | Oleada nueva; sigue en Invulnerable, con el segundo en marcha |
| Terminada | Nada; sigue en Terminada | Nada; sigue en Terminada | Nada; sigue en Terminada | Nada; sigue en Terminada |

- **Aspecto:** enemigos dorados `#F8C64A` con núcleo `#FF5A1F`; nave cian `#2FD6C8` con núcleo naranja
  y una estela que parpadea; disparo propio cian y disparos enemigos naranjas. Marcador arriba: las
  vidas (naves pequeñas) a la izquierda, la puntuación en dorado (6 cifras) en el centro y el escudo
  de 5 segmentos cian a la derecha. La parte de arriba del fondo (dos tercios) es la zona libre.
- **Teclas propias:** `Espacio` dispara; `↑` y `↓` no hacen nada.
- Sucesos: disparo, explosión (enemigo), impacto (nave), vida perdida, oleada nueva y fin.

## Sonido

T-15, con `modo: manual`, en local, en el equipo de Pedro («Web · Sonido» de `../diseno.md`).

- **Efectos:** comer (Víbora), girar (Derrumbe), línea completa (Derrumbe), disparo y explosión
  (Marcianos), mina y bandera (Desminado), nuevo récord y fin de partida (ventana de fin). Cortos,
  generados en el navegador, sin ficheros y sin música.
- **Cuándo suena cada uno:** con el suceso de su juego, en el mismo fotograma; el de nuevo récord,
  al pasar la ventana de fin a Con puesto; el de fin, al abrirse la ventana de fin.
- **`V` y CU-10 entran con T-15:** antes, `V` no hace nada y no aparece en ninguna ayuda, porque no
  hay sonido que anunciar. T-15 la añade a las teclas comunes, con su línea en la ayuda de cada juego,
  la misma tanto si se abre desde el menú como desde la pausa («V: quitar o devolver el sonido»).
- **`V`:** quita o devuelve el sonido en todas las páginas; el estado se ve (un icono en la
  marquesina o en el marcador) y el navegador lo recuerda al volver a abrir la web.
- **Antes de un gesto:** hasta la primera tecla o clic sin el aviso de ventana pequeña, no suena nada
  y no hay ningún error en la consola (con el aviso no responde ninguna tecla, así que ese gesto no
  cuenta).
- **Juicio de Pedro:** antes de fusionar T-15, Pedro escucha cada efecto en su navegador; si pide
  cambios, van en el PR de T-15. Lo confirma al validar el hito. Las paradas no juzgan el sonido.
- **Estados del sonido:** al abrir la web empieza sin arrancar, activo o silenciado según lo que
  recuerda el navegador.

| Estado | Tecla o clic que no es `V` | `V` | Tecla o clic con el aviso de ventana pequeña | Suceso sonoro |
| --- | --- | --- | --- | --- |
| Activo sin arrancar | Arranca; pasa a Activo | Arranca, quita el sonido y lo recuerda; pasa a Silenciado | Nada; sigue en Activo sin arrancar | No suena ni da error; sigue en Activo sin arrancar |
| Silenciado sin arrancar | Arranca; pasa a Silenciado | Arranca, devuelve el sonido y lo recuerda; pasa a Activo | Nada; sigue en Silenciado sin arrancar | No suena ni da error; sigue en Silenciado sin arrancar |
| Activo | Nada para el sonido; sigue en Activo | Quita el sonido y lo recuerda; pasa a Silenciado | Nada; sigue en Activo | Suena; sigue en Activo |
| Silenciado | Nada; sigue en Silenciado | Devuelve el sonido y lo recuerda; pasa a Activo | Nada; sigue en Silenciado | No suena; sigue en Silenciado |

## Paradas

Dos, con `modo: manual`: una tras Víbora (T-08) y una al final de los juegos (T-14), que juzga
Desminado, Derrumbe y Marcianos juntos. **Las juzga Pedro, no un agente, y es a propósito.** Ninguna
otra tarea arranca con una parada abierta: las posteriores dependen de ella. No hay paradas tras
Desminado ni tras Derrumbe: T-10 y T-12 no se planifican (ver «Decisiones de Pedro»).

- **Qué hace Pedro:** en su equipo, `npm run build` y `uv run recreativa-web`, y en el navegador de
  Windows, `http://localhost:8765`. Juega a los juegos de la parada (y vuelve a mirar los anteriores si
  quiere): Víbora en T-08; Desminado, Derrumbe y Marcianos en T-14.
- **Qué juzga:** que se ve como sus imágenes (`docs/diseno/referencias/`), que responde bien a los
  controles y que se juega con gusto. El sonido no: llega después, con T-15 (ver «Sonido»).
- **Cómo se cierra:** si le gusta, cierra el issue a mano. Si pide cambios, se hacen en un PR de
  ajustes en la rama de la parada, que Pedro revisa y fusiona; después la cierra.

## Recorrido completo

T-16, al final: lo que comprueba el hito de punta a punta.

- **En el navegador, con la API de `contrato/`** (la configuración de Playwright de la plantilla
  sirve la web construida con `vite preview`): desde el menú, entrar en cada juego, pausar, abrir la
  ayuda, confirmar la salida, acabar una partida con marca (con semillas fijas) y verla en «Récords».
- **En el navegador, contra el back real** con la web construida: jugar, guardar una marca, parar el
  servidor, arrancarlo otra vez y ver la marca en «Récords». Lo hace el test del recorrido con las
  condiciones de «Decisiones de Pedro» (P1 del bloque técnico B): solo en ese fichero se deja pasar al
  navegador `127.0.0.1` con el puerto del back de pruebas, el back usa una base temporal y se para
  siempre al acabar, también si el test falla.
- **Capturas** del informe de cierre: el menú y una por juego, con datos de prueba.

## Pruebas

- Las comprobaciones ✅ se ejecutan en una sesión **sin red**, con las dependencias ya instaladas:
  `npm run …` y `uv run --frozen …`.
- **Front:** las reglas, en Vitest con el entorno de Node; los componentes, en jsdom con Testing
  Library; el dibujo, con un contexto de lienzo falso que apunta lo que se pinta; el sonido, con un
  doble de Web Audio. Lo que depende del tiempo, con `avanzar(segundos)` en las reglas y el reloj
  manual en el motor; nunca esperando a un fotograma ni a un temporizador real. Los tests de cada
  pieza llevan su nombre en el fichero, para filtrarlos: `vibora`, `desminado`, `derrumbe`,
  `marcianos`, `motor`, `mueble`, `menu`, `fin`, `records`, `cliente`, `sonido`, `capas`.
- **Capas:** un test comprueba que las reglas de los juegos no importan React, React Router ni nada
  del navegador, ni usan sus objetos globales.
- **Navegador:** Playwright en `web/e2e/`, con la API respondida desde `contrato/`; cada fichero, con
  el nombre de lo que prueba (`mueble`, `partida`, `desminado`, `recorrido`).
- **Back:** pytest en `tests/servidor/`, con `TestClient` y `base_url` local; `RECREATIVA_BD` y
  `RECREATIVA_WEB` en carpetas temporales. Ficheros: `test_servidor.py`, `test_bd_web.py`,
  `test_api_records.py` y `test_contrato.py` (recorre todos los ejemplos de `contrato/`). Los nombres
  no repiten los de la terminal.
- **Terminal:** sus tests siguen pasando sin cambios; `tests/test_dependencias.py` lo amplía el PR
  del hito 0.
- Lo que se compara con decimales (tiempo, posiciones de Marcianos), con tolerancia; el número de
  pasos, los puntos y las marcas, exactos.

## Decisiones de Pedro

Respuestas de Pedro al especificar el hito (2026-12-23). Las de las fases 2 a 6 ya están en
`../producto.md` y `../diseno.md` (por `cambios-hito-2.md`); se anotan para el revisor.

- **Una sola parada para Desminado, Derrumbe y Marcianos (2026-12-23).** Se quitan las paradas tras
  Desminado y tras Derrumbe: T-11 depende de T-09, T-13 de T-11 y T-14 juzga los tres juegos juntos.
  Queda la parada de Víbora (T-08). Motivo: que el modo automático no se pare entre juegos. Matiza «las
  cuatro paradas» de V1-R-13 y V1-R-32, que se conservan tal como se respondieron; T-10 y T-12 siguen en
  `hito-2.tareas.yaml` sin dependientes, y Pedro cierra sus issues como no planificados.
- **Bloque reabiertas, P1 · Back con Starlette y uvicorn** (ADR 0002).
- **Bloque reabiertas, P2 · Marca que no se puede escribir:** se pierde, con el aviso «No se ha
  podido guardar la marca»; no hay marcas pendientes en memoria («Datos» de `../diseno.md`).
- **Bloque reabiertas, P3 · Navegadores:** Chrome y Edge de escritorio actuales.
- **Ajustes al contrato:** un `GET` sin `Origin` se admite y con ella tiene que ser local; en el
  `POST` es obligatoria y local; sin `Sec-Fetch-Site` se admite. Los ejemplos del contrato van en un
  solo fichero de `contrato/`, que usan los tests del back y los datos de prueba del front. Abrir o
  recargar una ruta de la web devuelve la página; una ruta de `/api` que no existe da `404` en JSON.
- **Bloque técnico B, P1 · Recorrido contra el back real en el navegador (T-16).** La configuración
  de Playwright de la plantilla dice «No amplíes `bypass`» y Playwright fuerza las direcciones locales
  por su proxy. Pedro autoriza una excepción, con condiciones: **solo en el fichero del recorrido**, el
  contexto del navegador deja pasar además **solo `127.0.0.1` con el puerto del back de pruebas**; la
  configuración de la plantilla no se toca; el back de pruebas usa **una base de datos temporal**
  (`RECREATIVA_BD`), nunca la real; y **se para siempre al acabar, también si el test falla**. No es
  un incumplimiento de «No amplíes `bypass`»: es esta excepción, decidida por Pedro.
- **El menú solo enseña juegos hechos:** el catálogo de la web solo lleva los juegos ya hechos, y los
  de prueba solo existen en los tests. En la parada de Víbora se ve «Víbora» y «Récords», nada más.
- **T-15 en local, no en la nube de Claude Code (2026-12-28).** Decisión de Pedro, para no montar ese
  entorno. T-15 sigue en `modo: manual`; se corrige lo que decían «Sonido» (este documento),
  `../hitos.md` y `../diseno.md`.
- **`V` y CU-10 entran con T-15:** antes no se anuncia un sonido que todavía no existe; ni la tecla
  ni su línea en la ayuda.
- **Cierre de la V1 (2026-12-23), por decisión de Pedro, sin revisión de Codex.** Pedro cierra los
  cuatro hallazgos que quedaban sin resolver sin otra validación:
  - **V1-R-36, V1-R-37 y V1-R-39:** se escribe lo ya decidido en el informe de revisión. En el orden
    del paso de Marcianos (§ Marcianos), el segundo sin daño corre en el paso (1), antes de los
    impactos del (3); el disparo enemigo por intervalo aparece una sola vez, en el paso nuevo (5),
    y la oleada nueva pasa a ser el (6). La frase «Así, …» recoge los dos casos nuevos. C8 y C20 de
    `cambios-hito-2.md` dicen que el sonido arranca con la primera tecla o clic sin el aviso de
    ventana pequeña.
  - **V1-R-38:** T-01 no se parte; pasa a `complejidad: delicada`.
  - **T-03** se queda con `depende_de: [T-02]`, como salió de V1-R-19 y V1-R-25.
- **Preparación del entorno (2026-12-23) · Carpeta de la web construida:** es `web/dist/client`, no
  `build/client`. Es una corrección de Pedro al preparar el entorno (PR del hito 0), con
  `web/react-router.config.ts` (`appDirectory: "src"`, `buildDirectory: "dist"`) y `root: "web"` en
  `vite.config.ts`. En `cambios-hito-2.md` y en `../.menairos/estado-spec.toml` se lee todavía
  `build/client`: manda `web/dist/client`.

- **Autorrepetición de las teclas propias que alternan o cuentan una vez (2026-12-24, T-09).**
  Respuesta de Pedro al escalado de T-09: opción A, acotada a estas teclas. «Flechas mantenidas»
  admite que una tecla propia pida `repite: false` y solo lo piden dos: `M` de Desminado y `Espacio`
  de Derrumbe (T-11 lo cumple con su test: mantener `Espacio` deja caer una sola pieza). `Espacio` de
  Marcianos y las flechas no cambian. Pedro autoriza editar este documento solo en eso.

### V1-R-05, respuesta de Pedro

2026-12-23. Sobre `docs/specs/hito-2.md` § Marcianos. Elige la opción a) Empieza hacia la derecha; los centros de los enemigos van en x = 88 + 24 × columna (columnas 0 a 6) y el borde de arriba de cada fila en y = 32 + 20 × fila

### V1-R-08, respuesta de Pedro

2026-12-23. Sobre `docs/specs/hito-2.tareas.yaml` § T-03. Elige la opción a) T-03 pasa a crítica, con el motivo «Decide quién puede llamar al servidor local: un fallo deja que otra web escriba marcas o lea los ficheros»

### V1-R-24, respuesta de Pedro

2026-12-23. Sobre `docs/specs/hito-2.tareas.yaml` § T-03. Elige la opción a) En docs/specs/hito-2.tareas.yaml, T-03 lleva `critica: true` y `motivo_critica: "Hace las comprobaciones de origen que impiden que otra web meta marcas falsas en los récords («Riesgos» de diseno.md)."`

### V1-R-13, respuesta de Pedro

2026-12-23. Sobre `docs/producto.md` § Criterios de éxito. Su respuesta: como a), pero el sonido lo juzgo en T-15, antes de fusionarla (V1-R-14), y lo confirmo al validar el hito. Las cuatro paradas juzgan aspecto, controles y gusto. No hay parada de sonido nueva.

### V1-R-32, respuesta de Pedro

2026-12-23. Sobre `docs/producto.md` § Criterios de éxito. Su respuesta: como a), pero el sonido lo juzgo en T-15, antes de fusionarla (V1-R-14), y lo confirmo al validar el hito. Las cuatro paradas juzgan aspecto, controles y gusto. No hay parada de sonido nueva.

### V1-R-14, respuesta de Pedro

2026-12-23. Sobre `docs/specs/hito-2.tareas.yaml` § T-15. Elige la opción a) Añadir a T-15: «Pedro escucha cada efecto en su navegador y le suenan bien; si pide cambios, van en el PR de T-15 antes de fusionarlo»

### V1-R-15, respuesta de Pedro

2026-12-23. Sobre `docs/diseno.md` § Aspecto. Elige la opción a) El fondo cubre solo la capa 4:3 y las bandas laterales son negras. Se corrige en C18 «El fondo del juego cubre el hueco entero» por «El fondo del juego cubre la capa del juego entera»

### V1-R-16, respuesta de Pedro

2026-12-23. Sobre `docs/specs/hito-2.md` § Base de la web. Elige la opción a) Bandas negras y fondo solo en la capa 4:3; se ajusta C18 «Aspecto» para que diga lo mismo que hito-2.md

### V1-R-33, respuesta de Pedro

2026-12-23. Sobre `docs/diseno.md` § Aspecto. Elige la opción a) Bandas negras y fondo solo en la capa del juego. En C18 (cambios-hito-2.md), «El fondo del juego cubre el hueco entero» pasa a «El fondo del juego cubre la capa del juego entera; las bandas, negras»

### V1-R-23, respuesta de Pedro

2026-12-23. Sobre `docs/specs/hito-2.tareas.yaml` § T-15. Elige la opción a) Simplificación: manda la tabla de «Sonido» y el criterio la cita en vez de repetirla. En docs/specs/hito-2.tareas.yaml, el cuarto criterio de T-15 pasa a decir "Antes de la primera tecla o clic sin el aviso de ventana pequeña no se toca nada ni hay errores en la consola; con ella, el sonido arranca, como dice la tabla de hito-2.md#sonido (test `sonido` y test de navegador)". En docs/specs/hito-2.md, «Sonido», la viñeta «Antes de un gesto» pasa a decir "hasta la primera tecla o clic sin el aviso de ventana pequeña, no suena nada y no hay ningún error en la consola (con el aviso no responde ninguna tecla, así que ese gesto no cuenta)".

### V1-R-26, respuesta de Pedro

2026-12-23. Sobre `docs/specs/hito-2.md` § Estados de la partida. Elige la opción a) En «Estados de la partida» de hito-2.md, filas nuevas: con la confirmación abierta sobre la partida, perder el foco, ocultarse la pestaña o encoger meten la pausa debajo de la confirmación, y «N» o «Esc» llevan a la pausa. Se comprueba en el test `motor` de T-02

### V1-R-31, respuesta de Pedro

2026-12-23. Sobre `docs/specs/hito-2.tareas.yaml` § T-01. Elige la opción a) En docs/specs/hito-2.md, «Base de la web», tras «Ventana pequeña» y antes de «Rutas», una tabla de lo que hay encima del menú (Menú, Ayuda y Ventana pequeña × teclas, encoger y agrandar, sin celdas vacías; abrir el menú con la ventana ya pequeña empieza en Ventana pequeña; agrandar retira solo el aviso y deja lo que había debajo), independiente de la del aviso del arranque. En T-01, al final del criterio de `?`, "; cada fila de la tabla de lo que hay encima del menú da lo que dice, incluidos abrir el menú con la ventana ya pequeña y encoger y agrandar con la ayuda abierta, que la deja abierta"

## Validación funcional

- ✅ El front tiene formato y lint de Biome — `npm run lint`
- ✅ Los tipos del front pasan — `npm run typecheck`
- ✅ Los tests del front pasan (reglas, motor, páginas, cliente y sonido) — `npm run test`
- ✅ La web se construye — `npm run build`
- ✅ Los tests de navegador pasan, incluido el recorrido contra el back real — `npm run test:e2e`
- ✅ El código de Python tiene el formato de ruff — `uv run --frozen ruff format --check .`
- ✅ El lint de ruff pasa — `uv run --frozen ruff check .`
- ✅ Los tipos de Python pasan con pyright — `uv run --frozen pyright`
- ✅ Las reglas de los juegos de la web no importan React ni el navegador — `npm run test -- capas`
- ✅ Reglas de Víbora, las del hito 1 — `npm run test -- vibora`
- ✅ Reglas y ratón de Desminado, las del hito 1 — `npm run test -- desminado`
- ✅ Reglas de Derrumbe, las del hito 1 — `npm run test -- derrumbe`
- ✅ Reglas de Marcianos — `npm run test -- marcianos`
- ✅ Motor de partida: tabla de estados, foco y ventana pequeña — `npm run test -- motor`
- ✅ Servidor: rutas de la web, 404 de la API y cabeceras — `uv run --frozen pytest tests/servidor/test_servidor.py`
- ✅ Base de récords: ausente, dañada, ilegible y sin poder escribir — `uv run --frozen pytest tests/servidor/test_bd_web.py`
- ✅ API de récords según el contrato — `uv run --frozen pytest tests/servidor/test_api_records.py tests/servidor/test_contrato.py`
- ✅ La terminal del hito 1 sigue pasando sus tests — `uv run --frozen pytest`
- 👁 Pedro abre `http://localhost:8765` en el navegador de Windows con el servidor en WSL y está jugando en 3 teclas o menos.
- 👁 Los cuatro juegos se ven como sus imágenes, responden bien y se juegan con gusto (las dos paradas, T-08 y T-14, cerradas).
- 👁 Desminado se juega entero con ratón y con teclado.
- 👁 Los sonidos suenan bien y `V` los quita y los devuelve, también al volver a abrir la web.
- 👁 Consigue un récord, para el servidor, lo arranca otra vez y la marca sigue en «Récords».
- 👁 Con internet desactivado, todo funciona igual.
- 👁 `uv run recreativa` sigue abriendo la terminal del hito 1 como antes.

## Anexo

<!--
Aquí no se escribe: cada tarea deja su entrada en su propio fichero,
`hito-2/anexo/T-XX.md`, con la plantilla anexo-tarea.md, en el PR de la tarea.
-->
