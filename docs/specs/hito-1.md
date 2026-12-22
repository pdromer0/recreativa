# Hito 1 — Tres clásicos con récords

> **Estado:** borrador (2026-12-17). Tareas: `hito-1.tareas.yaml`. Objetivo,
> criterios de salida y demo funcional: `../hitos.md`.

## Objetivo

Construir la plataforma completa de recreativa en la terminal (menú, partida con pausa, confirmación y
ayuda, fin de partida y récords) y tres juegos sobre ella: **Víbora** (serpiente), **Desminado**
(buscaminas) y **Derrumbe** (bloques que caen). Al acabar, Pedro abre el programa, elige un juego,
juega una partida completa y su marca queda entre los récords, también al volver a abrirlo.

Es el piloto de Menairos en modo automático: 8 tareas, cada una comprobable con tests sin red y sin
terminal real. Este documento fija lo que comparten las tareas (interfaces, reglas de pantalla,
convenciones de pruebas); el detalle de cada pieza está en los criterios de aceptación de su tarea en
`hito-1.tareas.yaml`. El diseño general está en `../diseno.md` (Arquitectura, Componentes, Datos y el
resumen «Textual: lo que usa recreativa», que sustituye a la documentación de Textual, a la que las
sesiones no tienen acceso). Código en español sin tildes ni ñ en los identificadores (`../diseno.md`,
Idioma del código).

## Base

Lo que usan todas las demás piezas, en `src/recreativa/`:

- **`reglas/juego.py`**: los tipos comunes de las reglas, sin importar Textual.
  - `Accion` (`Enum`): `ARRIBA`, `ABAJO`, `IZQUIERDA`, `DERECHA`, `DESCUBRIR`, `MARCAR`, `GIRAR`,
    `SOLTAR`.
  - `Celda` (`Enum`): lo que hay en una casilla, sin decir cómo se dibuja: `VACIA`, `CABEZA`,
    `CUERPO`, `COMIDA`, `OCULTA`, `BANDERA`, `MINA`, `LIBRE`, `NUMERO_1` a `NUMERO_8`, y un valor por
    cada forma de Derrumbe: `FORMA_I`, `FORMA_O`, `FORMA_T`, `FORMA_S`, `FORMA_Z`, `FORMA_J` y
    `FORMA_L` (los usan los bloques fijados, la pieza que cae y la vista previa).
  - `Juego` (`Protocol`): `accion(a: Accion) -> None`; `avanzar(segundos: float) -> None`;
    `tablero() -> tuple[tuple[Celda, ...], ...]` (filas de arriba abajo); `cursor() -> tuple[int, int]
    | None` (fila, columna); `marcador() -> tuple[tuple[str, str], ...]` (pares etiqueta y valor ya
    formateados, para la línea de marca); `vista_previa() -> tuple[tuple[Celda, ...], ...] | None`;
    y las propiedades `terminada: bool`, `ganada: bool` y `marca: int | None`.
  - Cada juego se crea con una semilla entera (`Clase(semilla)`) y usa `random.Random(semilla)`; con
    la misma semilla y las mismas llamadas, el resultado es idéntico.
- **`catalogo.py`**: `EntradaJuego` (dataclass congelada) con `id`, `nombre`, `crear` (de semilla a
  `Juego`), `menor_es_mejor`, `teclas` (teclas propias: tecla de Textual, acción y descripción) y
  `formato_marca` (de `int` a texto). `CATALOGO` es la tupla ordenada de entradas, con ids únicos; al
  acabar el hito:
  `serpiente` («Víbora»), `buscaminas` («Desminado») y `bloques` («Derrumbe»), en ese orden. Cada
  tarea de juego añade la suya.
- **`teclas.py`**: el mapa único de teclas comunes con su descripción: flechas → `ARRIBA`, `ABAJO`,
  `IZQUIERDA`, `DERECHA`; `p` y `P` → pausa; `r` y `R` → reiniciar; `escape` → salir al menú;
  `question_mark` → ayuda (es el nombre que da Textual a `?`, comprobado en 8.2.8). Del menú: flechas
  y `enter`. De la confirmación: `s` y `S` → sí; `n`, `N` y `escape` → no. Una tecla propia de un
  juego sustituye a la común con la misma tecla en ese juego (en Derrumbe, `up` gira en vez de
  mover). Una función devuelve el texto de la ayuda de un juego (comunes y propias, ya con esa
  sustitución) a partir del mapa y del catálogo.

## Récords

- **`reglas/records.py`** (Python puro): una tabla es una lista de marcas con fecha, de mejor a peor,
  con 10 como mucho. `insertar(tabla, marca, fecha, menor_es_mejor)` devuelve la tabla nueva y el
  puesto (1 a 10) o `None` si no entra. En un empate va delante la más antigua, la que entró antes
  (igualar la décima no entra), y una marca de 0 no entra nunca.
- **`almacen.py`**: implementa «Datos» de `../diseno.md` (ruta, formato JSON con `"version": 1`,
  fichero ausente, dañado, ilegible o no escribible, una sola ventana, escritura atómica).
  `ruta() -> Path`. `Almacen(ruta=None, catalogo=None)` guarda en memoria las tablas de la sesión;
  `catalogo` (por defecto, `None`: usa `CATALOGO`) dice qué juegos conoce y su `menor_es_mejor`.
  Al cargar, la tabla de un juego del catálogo que venga desordenada **no** es fichero dañado: se
  ordena según su `menor_es_mejor` (ordenación estable: en un empate se respeta el orden del
  fichero, que es el de llegada), sin aviso. Las de
  juegos que no están en el catálogo se validan igual salvo el orden y se conservan y escriben tal
  cual. Lo demás que no cumpla «Datos» (estructura, fechas, marcas, más de 10) sí es fichero dañado
  (V1 R-35):
  `cargar() -> str | None` lee el fichero, una sola vez, al arrancar, y devuelve el aviso, si lo hay;
  `tablas` da las tablas en memoria: lo leído más las marcas de la sesión (es lo que enseña la
  pantalla de récords); `guardar_marca(id_juego, marca, fecha, menor_es_mejor) -> tuple[int | None,
  str | None]` inserta la marca en memoria, escribe todas las tablas de memoria **sin volver a leer
  el fichero** y devuelve el puesto y el aviso. Los juegos que no conoce se escriben tal como se
  leyeron. Los avisos son textos en español
  para mostrar al jugador. Lo que fecha el fichero apartado recibe la hora como parámetro opcional,
  para poder probarlo. Si ya existe un fichero con el nombre apartado, se añade `-2`, `-3`… hasta
  dar con uno libre: nunca se sustituye una copia existente.
- **Sin pérdida de datos** (además de «Datos» de `../diseno.md`):
  - Si no puede escribir, avisa y la marca sigue en `tablas`. Como cada guardado escribe todas las
    tablas de memoria, el siguiente que funcione la incluye si sigue entre las 10 mejores (V3 R-17): no hay lista aparte de pendientes. No se
    eliminan duplicados: dos partidas con la misma marca y la misma fecha son dos entradas.
  - Un fichero que existe y no se ha podido leer o validar **nunca se sobrescribe**: si está dañado
    y no se puede apartar, o no se puede leer (por ejemplo, por permisos), la sesión entera sigue en
    memoria y no escribe el fichero, aunque el impedimento desaparezca durante la sesión. El aviso de
    `cargar()` y el de cada `guardar_marca` de esa sesión contienen «Las marcas de esta sesión no se guardarán» (ver
    «Decisiones de Pedro», V1 R-24). Se vuelve a intentar al abrir de nuevo el programa.
  - **Una sola ventana** (ver «Datos» de `../diseno.md`): lo que otro programa escriba en el fichero
    después de `cargar()` se pierde en el siguiente guardado; gana el último que guarda.
- **Aislamiento de las pruebas:** `tests/conftest.py` define un fixture `autouse` que, en cada test,
  pone `RECREATIVA_RECORDS` en `tmp_path / "records.json"` (la ruta del fichero, no una carpeta) y
  `XDG_DATA_HOME` y `HOME` en carpetas temporales. Ningún test puede escribir en los récords reales
  de Pedro.

## Aplicación y menú

- **`app.py`**: `class Recreativa(App, inherit_bindings=False)` con `ENABLE_COMMAND_PALETTE = False`
  y `main()`, que la arranca. `pyproject.toml` declara `[project.scripts] recreativa =
  "recreativa.app:main"`, para `uv run recreativa`; `__main__.py` permite `python -m recreativa`. La
  App recibe cinco parámetros opcionales para los tests: `catalogo` (por defecto, `CATALOGO`);
  `semilla` (por defecto, `None`: cada partida, una al azar; si se da, la partida k-ésima de la
  sesión, contando desde 0, usa `semilla + k`); y `reloj` (por defecto, `time.monotonic`), una
  función sin argumentos que devuelve segundos y que la App pasa a cada `PantallaJuego`; y
  `almacen`, cualquier objeto con los tres miembros de la interfaz de `Almacen` de «Récords»
  (`cargar()`, `tablas` y `guardar_marca`) (en T-04, por defecto `None`, y ninguna partida guarda;
  T-08 pone por defecto un `Almacen(catalogo=catalogo)` real, con el catálogo de la App, llama a
  `cargar()` al arrancar, lee `tablas` en
  «Récords» y llama a `guardar_marca` al terminar la partida); y `hoy`,
  que añade T-08: una función sin argumentos que devuelve un `datetime.date` (por defecto,
  `datetime.date.today`), de la que sale la fecha con la que se guarda cada marca.
- **Todas las pantallas** se declaran con `inherit_bindings=False`; las únicas teclas activas son las
  de `teclas.py` y las propias de cada juego.
- **Menú**: una línea por juego del catálogo (su `nombre`) y «Salir»; T-08 añade «Récords» entre los
  juegos y «Salir». Flechas arriba y abajo mueven la selección y se paran en los extremos; `enter`
  elige. «Salir» cierra el programa sin confirmar. `?` sobre un juego abre la **ayuda** de ese juego
  (pantalla superpuesta; `escape` o `?` la cierran y se vuelve al menú). Una línea con `id="aviso"`
  muestra avisos (vacía si no hay).
- **Elegir un juego** llama a `Recreativa.abrir_juego(entrada)`; en T-03 solo guarda la entrada
  elegida en `Recreativa.ultimo_juego`; T-04 hace que abra la pantalla de juego y adapta
  `tests/pantallas/test_menu.py` (juego falso, reloj manual y partida abierta en lugar de
  `ultimo_juego`).
- **Terminal pequeña**: si el tamaño es menor que 80×24, se ve «Agranda la terminal» por encima de
  todo; al agrandarla, desaparece. Mientras se ve, ninguna tecla hace nada, en ninguna pantalla
  (V2 R-33). En la partida, además, la detiene (ver «Pantalla de juego»).

## Pantalla de juego

Una única `PantallaJuego(entrada, semilla, reloj=time.monotonic)` para todos los juegos; la semilla y
el reloj se los da la App (`random.SystemRandom` y `time.monotonic`, o los fijos de los tests). Se
prueba con un juego de mentira (`tests/pantallas/juego_falso.py`) que cumple `Juego`, cuenta el tiempo
recibido y termina con una acción; se configura si termina ganando o no y con qué marca (un número o
`None`).

- **Disposición**: marco alrededor del tablero; línea de marca (`id="marca"`, con las etiquetas y
  valores de `marcador()`, que se actualiza tras cada acción y cada avance); línea de ayuda
  corta con las teclas. Cada casilla ocupa 2 columnas. En Derrumbe (T-07, V3 R-19), la marca y la vista previa van en
  un panel a la derecha del pozo. Comprobado con Textual 8.2.8 en 80×24: Víbora ocupa 62×20 (más
  marca y ayuda, 22 filas), Desminado 34×18 (20 filas) y Derrumbe 22×22 con el panel al lado (23
  filas); los tres caben. Un widget `Tablero` dibuja cada `Celda` con dos caracteres propios y marca
  la casilla del `cursor()`.
- **Colores de Derrumbe** (T-07, V3 R-19): cada forma tiene su color, igual en el pozo, en la pieza que cae y en la
  vista previa. Paleta propia: `FORMA_I` `#E07A5F` (terracota), `FORMA_O` `#F2CC8F` (arena),
  `FORMA_T` `#81B29A` (salvia), `FORMA_S` `#5DA9E9` (azul cielo), `FORMA_Z` `#C77DFF` (lila),
  `FORMA_J` `#F15BB5` (fucsia) y `FORMA_L` `#9C6644` (marrón).
- **Tiempo**: un único temporizador por partida llama a `tic()` cada 0,05 s. `tic()` lee el `reloj`
  inyectado, calcula lo transcurrido desde la referencia anterior, se lo pasa a `juego.avanzar` y
  redibuja. **No se sustituye `time.monotonic`**: asyncio usa esa misma función y, congelada, las
  esperas de Textual no terminan.

### Estados de la partida

Una partida está siempre en uno de tres estados:

- **En marcha**: no hay nada encima; el temporizador corre y el tablero se ve.
- **Detenida**: hay algo encima, y manda lo que está arriba del todo: la **pausa**, la **ayuda**
  (siempre sobre la pausa), la **confirmación** (sobre la partida o sobre la pausa) o el aviso de
  **terminal pequeña** (sobre cualquiera de las anteriores). El temporizador está pausado, el juego
  no recibe tiempo ni acciones y el tablero está tapado (no dibuja casillas), y en Derrumbe también la vista previa (V3 R-29).
- **Terminada**: el juego ha terminado (`juego.terminada`). El temporizador está parado, el tablero
  queda quieto y destapado en los tres juegos (V3 R-18), y el juego no recibe nada más. T-08 añade a este estado la ventana de fin.

La tabla usa cuatro pasos:

- **Poner al día**: llamar a `tic()`, para que el juego reciba el tiempo hasta ese momento. Solo se
  hace en marcha; en los otros estados no hay tiempo que pasar.
- **Fin**: si, tras un `tic` o una acción, el juego tiene `terminada`, la partida pasa a terminada:
  se para el temporizador y el tablero queda visible; desde T-08, se guarda la marca si la hay y se
  abre la ventana de fin. Solo hay fin desde en marcha, y en terminada no se pasa nada al juego: por
  eso se procesa una sola vez.
- **Detener**: pausar el temporizador y tapar el tablero.
- **Reanudar**: tomar una referencia de tiempo nueva, reanudar el temporizador y destapar el
  tablero; el tiempo detenido no cuenta.

Si al poner al día el juego termina, se procesa el fin y la tecla que lo provocó ya no hace nada
más: no llega al juego ni abre la pausa, la ayuda o la confirmación (V2 R-34). «Encoger» es que la
terminal pase a menos de 80×24; «agrandar», que vuelva a 80×24 o más.

| Estado (lo de arriba) | Tecla o evento | Qué hace | Lleva a |
| --- | --- | --- | --- |
| En marcha | `tic` del temporizador | Poner al día; si el juego termina, fin | En marcha, o terminada |
| En marcha | Flecha o tecla propia | Poner al día; si el juego termina, fin y la tecla no llega al juego. Si no, pasa su acción al juego (las flechas, `ARRIBA`, `ABAJO`, `IZQUIERDA` y `DERECHA`, salvo las que sustituya una tecla propia del juego, V3 R-16) y, si termina, fin | En marcha, o terminada |
| En marcha | `P` | Poner al día; si el juego termina, fin y nada más. Si no, detener y abrir la pausa | Detenida (pausa), o terminada |
| En marcha | `?` | Poner al día; si el juego termina, fin y nada más. Si no, detener, abrir la pausa y, encima, la ayuda | Detenida (ayuda), o terminada |
| En marcha | `R` o `Esc` | Poner al día; si el juego termina, fin y nada más. Si no, detener y abrir la confirmación de reiniciar (`R`) o de salir al menú (`Esc`) | Detenida (confirmación), o terminada |
| En marcha | `S` o `N` | Nada | En marcha |
| En marcha | Encoger | Poner al día; si el juego termina, fin y el aviso «Agranda la terminal» encima. Si no, detener, abrir la pausa y, encima, el aviso | Detenida (terminal pequeña), o terminada con el aviso |
| En marcha | Cambio de tamaño sin bajar de 80×24 | Nada | En marcha |
| En marcha | Fin del juego | Fin (dentro de las filas de `tic` y de las teclas) | Terminada |
| Detenida (pausa) | `P` | Cerrar la pausa y reanudar | En marcha |
| Detenida (pausa) | `?` | Abrir la ayuda encima | Detenida (ayuda) |
| Detenida (pausa) | `R` o `Esc` | Abrir la confirmación encima | Detenida (confirmación) |
| Detenida (pausa) | Flecha, tecla propia, `S` o `N` | Nada | Detenida (pausa) |
| Detenida (ayuda) | `?` o `Esc` | Cerrar la ayuda | Detenida (pausa) |
| Detenida (ayuda) | Cualquier otra tecla | Nada | Detenida (ayuda) |
| Detenida (confirmación) | `S`, tras `R` | Sustituir la pantalla de juego por una nueva, del mismo juego y con la semilla siguiente de la sesión (también desde la pausa) | En marcha (partida nueva) |
| Detenida (confirmación) | `S`, tras `Esc` | Retirar la pantalla de juego; la partida abandonada no cuenta | Menú |
| Detenida (confirmación) | `N` o `Esc` | Cerrar la confirmación: si debajo está la partida, reanudar; si está la pausa, quedarse en ella | En marcha, o detenida (pausa) |
| Detenida (confirmación) | Cualquier otra tecla | Nada | Detenida (confirmación) |
| Detenida (pausa, ayuda o confirmación) | Encoger | Abrir el aviso encima | Detenida (terminal pequeña) |
| Detenida (terminal pequeña) | Cualquier tecla | Nada (V2 R-33) | Detenida (terminal pequeña) |
| Detenida (terminal pequeña) | Agrandar | Retirar el aviso; queda lo que había debajo (la pausa, si se encogió jugando) | Detenida (lo de debajo) |
| Detenida (cualquiera) | `tic` | Nada: el temporizador está pausado y un `tic` no pone al día | El mismo |
| Detenida (cualquiera) | Fin del juego | No puede pasar: el juego no recibe tiempo ni acciones | No ocurre |
| Terminada | `Esc` | Volver al menú sin confirmación | Menú |
| Terminada | `R` | Hasta T-08, nada. Con la ventana de fin (T-08), sustituir la pantalla de juego por una nueva, como `S` tras `R` | Terminada; con T-08, en marcha (partida nueva) |
| Terminada | Flecha, tecla propia, `P`, `?`, `S`, `N` o `tic` | Nada | Terminada |
| Terminada | Encoger o agrandar | Poner o retirar el aviso; con él, ninguna tecla hace nada | Terminada |
| Terminada | Fin del juego | No vuelve a pasar: el juego ya no recibe nada | No ocurre |

**Reiniciar sustituye la pantalla de juego por una nueva**, también con `R` en la ventana de fin:
no reutiliza la misma con otro juego, para que Textual pare el temporizador de la anterior al
retirarla.

## Juegos

Cada juego es una tarea: reglas en `reglas/<id>.py`, entrada en `CATALOGO` con sus teclas propias y
su formato de marca, y tests en `tests/reglas/test_<id>.py`. Las reglas concretas están en los
criterios de aceptación de T-05 (Víbora), T-06 (Desminado) y T-07 (Derrumbe). Formatos de marca:
Víbora y Derrumbe, «1 punto» y «N puntos» (también «0 puntos»), siempre con `formato_marca`;
Desminado, segundos con una cifra decimal y coma («73,4 s»).

## Fin de partida y récords

T-08 cambia dos cosas de tareas anteriores y actualiza sus tests: el menú de T-03 pasa a tener
«Récords» entre los juegos y «Salir» (`tests/pantallas/test_menu.py`), y el fin de partida de T-04 pasa
a abrir la ventana de fin (`tests/pantallas/test_juego.py`).

- **Ventana de fin** (superpuesta, al terminar): dice si la partida se ha ganado («Partida ganada»)
  o ha terminado («Fin de la partida»); la marca con el formato del juego, o «Sin marca»; si entra
  entre las 10 mejores, «Nuevo récord: puesto N». Se guarda con `guardar_marca` solo si hay marca.
  `R` empieza otra partida y `Esc` vuelve al menú, sin confirmación. Si el almacén devuelve un aviso,
  se ve en su línea `id="aviso"`. En Desminado no tapa el tablero (va a su lado), para que se vean
  las minas; ahí el aviso se ajusta en varias líneas dentro del panel (V2 R-23).
- **Pantalla de récords** (opción «Récords» del menú): enseña `Almacen.tablas`, la memoria de la
  sesión, sin volver a leer el fichero. Un juego por página, en el orden del catálogo y empezando
  por el primero: su nombre y sus marcas (puesto, marca con su formato y fecha `DD/MM/AAAA`), o
  «Sin marcas». `←` y `→` pasan al juego anterior y al siguiente y se paran en los extremos (T-08
  las añade a `teclas.py` para esta pantalla). Las 10 marcas de un juego caben en 80×24. `Esc`
  vuelve al menú.
- **Aviso al arrancar**: si `cargar()` devuelve un aviso (fichero dañado, o ilegible o sin poder
  apartarlo), se ve en la línea de aviso del menú. Si la sesión no puede guardar (V1 R-24), la ventana
  de fin muestra «Las marcas de esta sesión no se guardarán» cada vez que una marca no se guarda.

## Pruebas

- Las comprobaciones ✅ se ejecutan en una sesión **sin red y sin terminal real**: solo
  `uv run --frozen …` con las dependencias ya instaladas; las pantallas se prueban con
  `App.run_test(size=(80, 24))` y `Pilot`.
- Lo que depende del tiempo se prueba en las reglas con `avanzar(segundos)`, o en la pantalla con
  un **reloj manual** (`tests/pantallas/reloj_manual.py`: una clase invocable que devuelve un tiempo
  fijo y un método `mover(segundos)`), moviéndolo y llamando a `tic()` o a `PantallaJuego.avanzar`;
  nunca esperando al temporizador. Todos los tests con una partida en marcha pasan un reloj manual a
  la App o a `PantallaJuego`, también `test_recorrido.py`. Ningún test sustituye `time.monotonic`.
  Con un reloj manual que el test no mueve, `tic()` pasa 0 (comprobado con Textual 8.2.8: las esperas
  de `Pilot` terminan, la pausa no deja pasar tics y al reanudar solo cuenta lo que se mueve el
  reloj).
- No se espera al temporizador: lo exigible se comprueba llamando a `tic()` a mano y con un espía
  sobre `pause()` y `resume()` del `Timer`. Un test que mueve el reloj manual y después pulsa una
  tecla pausa antes el temporizador de la pantalla, para que ningún tic real se cuele entre las dos
  cosas (V2 R-35). Una espera real (`pilot.pause(…)`) solo vale como prueba complementaria y nunca
  exige que haya un tic en un plazo.
- Los intervalos de tiempo que se calculan con `float` (lo que `tic()` pasa a `avanzar`) se comparan
  con `pytest.approx`; el número de pasos, los puntos y las marcas enteras, de forma exacta.
- **Dependencias:** `tests/test_dependencias.py` lleva escrita la lista de dependencias permitidas
  (las del ADR 0001) y la compara con `pyproject.toml`; no lee `../diseno.md`, que es texto para
  personas. Una tarea que añada una dependencia cambia esa lista, y se ve en el PR.
- Rutas de los tests (las usan las órdenes de «Validación funcional»): `tests/test_base.py`,
  `tests/test_capas.py`, `tests/test_dependencias.py`, `tests/test_aislamiento.py`, `tests/test_almacen.py`,
  `tests/reglas/test_records.py`, `tests/reglas/test_serpiente.py`,
  `tests/reglas/test_buscaminas.py`, `tests/reglas/test_bloques.py`, `tests/pantallas/test_menu.py`,
  `tests/pantallas/test_juego.py`, `tests/pantallas/test_tamano.py`,
  `tests/pantallas/test_fin.py` y `tests/pantallas/test_recorrido.py`. Los nombres de fichero no se
  repiten entre carpetas.

## Decisiones de Pedro

- **V1 R-18 · Marca 0.** Una marca de 0 no es récord: la ventana de fin la muestra («0 puntos»), pero
  no entra nunca en la tabla y un fichero que la contenga está dañado (T-02 y T-08). La excepción
  queda también en «Reglas comunes» de `../producto.md` y en «Datos» de `../diseno.md`.
- **V1 R-19 · Interfaz del almacén.** Vale la de «Récords» de este documento: `cargar() -> str | None`
  devuelve solo el aviso, las tablas se leen en `Almacen.tablas` y
  `guardar_marca(id_juego, marca, fecha, menor_es_mejor)` lleva cuatro argumentos. «Almacén de
  récords» de `../diseno.md` se ha actualizado para que coincida.
- **V1 R-20 · Tiempo en las pruebas de pantalla.** Las comprobaciones de tiempo son deterministas:
  llamadas a `tic()` hechas por el test, el reloj manual y un espía sobre `pause()` y `resume()` del
  `Timer`. Las esperas con `pilot.pause(…)` quedan como prueba complementaria, sin exigir ningún tic
  en ningún plazo (T-04, «Pruebas»).
- **V1 R-21 · `ABAJO` en Derrumbe.** Solo la caída automática bloqueada y `SOLTAR` fijan la pieza.
  Pulsar `ABAJO` cuando no puede bajar no hace nada: la pieza aún se mueve a los lados hasta el
  siguiente periodo (T-07).
- **V1 R-22 · Piezas de Derrumbe al aparecer.** Matrices de su caja, filas de arriba abajo (`#`
  ocupada, `.` libre): I (4×4) `####` / `....` / `....` / `....`; O (2×2) `##` / `##`;
  T `.#.` / `###` / `...`; S `.##` / `##.` / `...`; Z `##.` / `.##` / `...`; J `#..` / `###` /
  `...`; L `..#` / `###` / `...` (las cinco últimas, 3×3). La caja aparece en la fila 0, desde la
  columna 3, salvo la de la O, desde la columna 4: la O ocupa las columnas 4 y 5 (centrada).
  `GIRAR` gira la matriz en sentido horario dentro de su caja, con la misma regla para las siete
  formas, sin excepciones: la O, con su caja de 2×2 llena, queda igual (V1 R-33). La vista previa es
  la misma matriz, con `VACIA` en las casillas libres (T-07).
- **V1 R-23 · Recuperar el tamaño con algo encima.** Si la terminal se encoge con la ayuda o la
  confirmación abiertas, al recuperar el tamaño se retira solo el aviso y queda la pila que había
  (la ayuda o la confirmación, con la partida detenida). Nada reanuda la partida solo por el cambio
  de tamaño (T-04).
- **V1 R-24 · Fichero ilegible o que no se puede apartar.** Cambia con V1 R-37: como el almacén no
  vuelve a leer el fichero, no se reintenta durante la sesión. Si al arrancar no se puede leer o no
  se puede apartar, la sesión entera sigue en memoria y no escribe el fichero, aunque el impedimento
  desaparezca; se vuelve a intentar al abrir el programa otra vez. El aviso lo dice claro:
  «Las marcas de esta sesión no se guardarán». Se ve en el menú al arrancar y en la ventana de fin cada vez que una marca
  no se guarda, y lo comprueban tests de T-02 y T-08.
- **V1 R-25 · Primer descubrimiento en Desminado.** Solo cuenta la primera apertura efectiva de una
  casilla sin bandera: `DESCUBRIR` sobre una bandera antes de empezar no coloca minas ni arranca el
  cronómetro (T-06).
- **V1 R-29 · Lo que dice la línea de marca.** Se comprueba su texto, no solo su sitio: en T-04, con el
  juego falso, al abrir la partida y tras una acción que cambia `marcador()`; en `test_tamano.py`,
  con cada juego del catálogo real al abrirlo (incluidos los puntos y las líneas del panel de
  Derrumbe).
- **V1 R-30 · El temporizador, comprobado.** Un espía sobre `PantallaJuego.set_interval`, que llama al
  original, comprueba un registro por partida (también tras reiniciar), con periodo 0,05 y la
  función `tic`, e invoca la función registrada con el reloj manual para ver que el juego recibe lo
  que se movió el reloj (T-04). Para que nunca haya dos temporizadores a la vez, reiniciar sustituye
  la `PantallaJuego` por una nueva y la anterior sale de la pila: Textual para sus temporizadores al
  retirarla (T-04; `R` en la ventana de fin, T-08).
- **V1 R-31 · «Salir» en el recorrido.** El recorrido de T-08, tras ver la marca en «Récords», vuelve al
  menú, elige «Salir» con `Pilot`, comprueba que la primera App ha terminado y abre la segunda con la
  misma ruta de récords, donde sigue viendo la marca.
- **V1 R-32 · T-02 sigue dependiendo de T-01.** El hito 1 se hace con paralelismo 1, así que quitar la
  dependencia no permite hacer T-01 y T-02 a la vez; y T-02, crítica, se beneficia de tener la base y
  `test_capas.py`.
- **V1 R-33 · La O gira sin excepción.** La O tiene su propia caja de 2×2 (`##` / `##`) desde la
  columna 4: ocupa las mismas columnas que antes y girarla la deja igual con la regla común. El test
  parametrizado de giro cubre las siete formas con la misma regla (V1 R-22, T-07).
- **V1 R-34 · Escribir tras un fichero ilegible.** La resolvieron V1 R-37 y V1 R-24: sin relectura no hay
  reintento en la sesión, y `../diseno.md` («Datos») y este documento («Récords» y V1 R-24) dicen lo
  mismo: la sesión entera no escribe el fichero y se vuelve a intentar al abrir el programa.
- **V1 R-35 · Validar las tablas al cargar.** `Almacen(ruta=None, catalogo=None)`; con `None` usa
  `CATALOGO`, y la App le pasa el suyo. En los juegos del catálogo, una tabla desordenada no es
  fichero dañado: se ordena al cargar según su `menor_es_mejor`, y en un empate se respeta el orden
  del fichero, el de llegada (cambiado por V2 R-19; antes, la fecha más antigua); la estructura, las fechas, las marcas y más de 10 entradas siguen siendo fichero
  dañado. Los juegos desconocidos se validan igual salvo el orden y se conservan y escriben tal cual.
  Lo prueba T-02 con un catálogo de prueba de los dos sentidos.
- **V1 R-36 · Tiempo al cambiar de pieza en Derrumbe.** `SOLTAR` fija la pieza y la siguiente empieza
  con el acumulador a 0 (un periodo completo). En la caída automática, `avanzar` consume el tiempo de
  periodo en periodo: en cada uno la pieza baja una fila o, si no puede, se fija, se borran líneas,
  sale la siguiente y se recalcula el periodo; lo que sobra sigue contando para la pieza nueva con el
  periodo nuevo, así que un `avanzar` largo equivale a muchos cortos. `ABAJO` no toca el acumulador
  (T-07).
- **V1 R-37 · Una sola ventana** (también resuelve V1 R-27). La revisión de cierre de la ronda 2 vio que
  las marcas pendientes que venían de un fichero apartado no tenían con qué ordenarse. Pedro decide
  que el almacén funciona con una sola ventana: lee el fichero al arrancar y, al guardar, escribe lo
  que tiene en memoria, sin volver a leer. Si el programa se abre dos veces a la vez, gana el último
  que guarde: es una limitación conocida («Datos» y «Riesgos» de `../diseno.md`). Se mantienen el
  apartado del fichero dañado sin sobrescribirlo (`-2`, `-3`…), la escritura atómica y las marcas en
  memoria cuando no se puede escribir, que entran en el siguiente guardado que funcione si siguen
  entre las 10 mejores (V3 R-17). Desaparecen
  la relectura, la lista de pendientes y el fichero dañado al releer (T-02).
- **V2 R-05 · T-08 no es crítica.** Pasa a `complejidad: delicada` (Opus), sin `critica` ni
  `aprobado-pedro`: la protección de los récords está en T-02, que sí es crítica, y el fixture
  `autouse` de «Récords» impide que los tests toquen los récords reales.
- **V2 R-19 · Empates por orden de llegada.** En un empate va delante la marca que entró antes,
  tanto al insertar (la nueva, detrás de la igual guardada; igualar la décima no entra) como al
  cargar una tabla desordenada (ordenación estable que respeta el orden del fichero, aunque las
  fechas digan otra cosa). Sustituye a «la fecha más antigua» de V1 R-35 (T-02).
- **V2 R-20 · «1 punto».** Víbora y Derrumbe escriben «1 punto» y «N puntos» (también «0 puntos»),
  en la ventana de fin y en «Récords», siempre con `formato_marca` (T-05, T-07 y T-08).
- **V2 R-21 · Finales de los juegos reales.** Las transiciones comunes (pausa, confirmación,
  ayuda) se comprueban con el juego falso. Con `Pilot` y los juegos reales, T-08 comprueba un final
  de cada uno: Víbora con récord, Desminado perdido y ganado (con marca y puesto) y Derrumbe hasta
  llenar el pozo («0 puntos», sin récord). Hacer puntos en Derrumbe con `Pilot` exigiría completar
  líneas con piezas al azar y daría un test frágil.
- **V2 R-22 · Qué tiene que caber al girar en Derrumbe.** Solo las casillas ocupadas de la pieza:
  dentro del pozo y libres. La parte vacía de la caja puede salir por los lados o por abajo. Ninguna
  casilla ocupada queda por encima de la fila 0: si el giro lo exigiría, no gira. El test de giro
  incluye la I junto a las dos paredes, junto al suelo y recién aparecida (T-07).
- **V2 R-23 · Aviso de fin en Desminado.** El aviso de la ventana de fin, que en Desminado va en el
  panel al lado del tablero, puede ocupar varias líneas (ajuste de línea dentro del panel). En
  80×24 se ve completo y la ventana no se solapa con el tablero (T-08).
- **V2 R-24 y V2 R-26 · Reloj al día y fin una sola vez.** Ya no son reglas aparte: poner al día y
  el fin son pasos de la tabla de «Estados de la partida» (R-03 y R-24 son filas de poner al día;
  R-26, la de una tecla cuya puesta al día termina el juego) (T-04 y T-08).
- **V2 R-34 · La pantalla de juego es una tabla de estados.** La revisión de cierre de la ronda 2
  vio que poner al día antes de detener la partida puede terminarla, y no se decía qué pasa entonces
  con la pausa, la ayuda o la confirmación. Pedro decide que la pantalla de juego no converge con
  reglas sueltas: se describe con una tabla de tres estados (en marcha, detenida y terminada), y
  cada tecla o evento dice qué hace y a qué estado lleva. Si al poner al día el juego termina, manda
  el fin: la tecla no abre nada más; si lo que llegó fue encoger la terminal, el aviso sale igual,
  encima de todo. T-04 recorre la tabla con un test parametrizado; T-08 solo añade la ventana de fin
  al estado terminada.
- **V2 R-35 · Temporizador pausado en los tests de teclas.** El test del fin al poner al día no era
  determinista: un tic real podía colarse entre mover el reloj y pulsar la tecla. Un test que mueve
  el reloj y después pulsa una tecla pausa antes el temporizador de la pantalla («Pruebas»).
- **V2 R-27 · Vista previa sin recortar.** Basta con que su región mida al menos 4 filas y 8
  columnas (una pieza de 4×4), sin leer el texto dibujado (T-04).
- **V2 R-28 · Tiempo sobrante en Derrumbe: descartada.** Ya lo cubre el test de `avanzar(5)` frente
  a cien de 0,05 (T-07).
- **V2 R-29 · Bytes que no son UTF-8** cuentan como fichero dañado, y la copia apartada queda byte a
  byte igual (T-02).
- **V2 R-30 · Sentido de Desminado de punta a punta.** El recorrido de Desminado empieza con una
  marca peor ya guardada («99,9 s») y comprueba que la nueva queda delante, en la ventana de fin y
  en «Récords» (T-08).
- **V2 R-31 · Lo que se ve bajo una superpuesta.** Se corrige la frase de `../diseno.md` («Textual:
  lo que usa recreativa») que decía que solo se dibuja la pantalla de arriba: solo ella recibe
  teclas, pero una superpuesta que no tapa toda la pantalla deja ver la de debajo. Es la corrección
  de un dato, no un cambio de decisión: la fase 5 no se reabre. T-08 comprueba las minas en lo que se
  ve con `Fin` abierto.
- **V2 R-32 · Victoria de Desminado de menos de una décima:** resuelta sin test nuevo. «0 puntos» es
  solo de Víbora y Derrumbe (V2 R-20); en Desminado la marca 0 se escribe «0,0 s» y no entra (V1
  R-18).
- **V2 R-33 · Con «Agranda la terminal» no responde ninguna tecla**, en ninguna pantalla, hasta
  recuperar 80×24 (T-03, T-04 y T-08).
- **V3 R-16 · Flechas sustituidas por una tecla propia.** Manda lo que ya dice «Base» (`teclas.py`,
  T-01): una tecla propia de un juego sustituye a la común con la misma tecla. En la tabla de
  «Estados de la partida», las flechas pasan `ARRIBA`, `ABAJO`, `IZQUIERDA` y `DERECHA` salvo las
  que sustituya el juego (en Derrumbe, `up` pasa `GIRAR`). T-04 lo prueba con `Pilot` y una
  flecha sustituida en el juego falso.
- **V3 R-17 · Una marca pendiente puede quedar fuera.** Manda el límite de 10: el siguiente
  guardado que funcione escribe las tablas de memoria, y una marca que no se pudo escribir solo
  llega al fichero si sigue entre las 10 mejores; si otra mejor la ha sacado, no. T-02 lo prueba
  con una expulsión antes de recuperar la escritura.
- **V3 R-18 · El tablero, destapado al terminar.** En los tres juegos, con la partida terminada y la
  ventana de fin abierta, el tablero queda destapado (`Tablero.tapado` es `False`). Solo en
  Desminado se exige además que la ventana no se solape con el tablero (V2 R-23), para que se vean
  las minas (T-04 y T-08).
- **V3 R-19 · T-04 se aligera.** La vista previa, la paleta de las 7 formas y las comprobaciones
  del panel de Derrumbe pasan a T-07, que es quien tiene una pieza siguiente. T-04 se queda con el
  tablero genérico, el temporizador, las superpuestas y la tabla de estados. T-05 y T-06 no usan
  nada de lo que se mueve (sus juegos no tienen vista previa). Sustituye a «(T-04)» de V2 R-27.
- **V3 R-20 · Tiempo del recorrido ganador de Desminado.** El recorrido descubre solo las casillas
  sin mina que siguen ocultas tras cada cascada. T-08 mide lo que tarda y le pone a ese test un
  límite propio de `pytest-timeout`, el triple de lo medido, y anota la medida en su anexo.
- **V3 R-29 · La vista previa también se tapa.** Mientras la partida está detenida (pausa, ayuda,
  confirmación o terminal pequeña), la vista previa de Derrumbe no dibuja la pieza siguiente, igual
  que el tablero, para que no se pueda pensar la jugada con el tiempo parado (CU-04). Al reanudar
  vuelve a verse (T-07).
- **V3 R-21, R-22 y R-23 · Cierre de la ronda 2.** Pedro dio su OK a cerrar la ronda 2 con una
  revisión corta: se arreglaron los tres bloqueantes (T-04, T-08 y T-02) y la revisión de cierre,
  sobre ese diff, salió limpia (2026-12-18).

## Validación funcional

- ✅ El código tiene el formato de ruff — `uv run --frozen ruff format --check .`
- ✅ El lint de ruff pasa — `uv run --frozen ruff check .`
- ✅ Los tipos pasan con pyright — `uv run --frozen pyright`
- ✅ Las reglas no importan Textual ni nada de `recreativa` fuera de `reglas` — `uv run --frozen pytest tests/test_capas.py`
- ✅ No hay dependencias fuera del ADR 0001 — `uv run --frozen pytest tests/test_dependencias.py`
- ✅ Ningún test escribe en los récords reales — `uv run --frozen pytest tests/test_aislamiento.py`
- ✅ Interfaz `Juego`, catálogo y mapa de teclas — `uv run --frozen pytest tests/test_base.py`
- ✅ Tabla de récords: top 10, empates y marca 0 — `uv run --frozen pytest tests/reglas/test_records.py`
- ✅ Almacén: ruta, formato, ausente, dañado, ilegible, no escribible y una sola ventana — `uv run --frozen pytest tests/test_almacen.py`
- ✅ App y menú, teclas de Textual desactivadas y terminal pequeña — `uv run --frozen pytest tests/pantallas/test_menu.py`
- ✅ Pantalla de juego: tabla de estados (en marcha, detenida y terminada), temporizador y, al acabar, ventana de fin abierta — `uv run --frozen pytest tests/pantallas/test_juego.py`
- ✅ Reglas de Víbora — `uv run --frozen pytest tests/reglas/test_serpiente.py`
- ✅ Reglas de Desminado — `uv run --frozen pytest tests/reglas/test_buscaminas.py`
- ✅ Reglas de Derrumbe — `uv run --frozen pytest tests/reglas/test_bloques.py`
- ✅ Los tres juegos caben en 80×24 con marco, marca y ayuda — `uv run --frozen pytest tests/pantallas/test_tamano.py`
- ✅ Ventana de fin y pantalla de récords — `uv run --frozen pytest tests/pantallas/test_fin.py`
- ✅ Recorrido completo sin red, con récord que se conserva al reabrir — `uv run --frozen pytest tests/pantallas/test_recorrido.py`
- ✅ Toda la batería de tests pasa — `uv run --frozen pytest`
- 👁 Pedro lanza `uv run recreativa` en su terminal: el menú aparece en menos de 2 s y está jugando en 3 teclas o menos.
- 👁 Pedro juega una partida completa de Víbora, Desminado y Derrumbe: se ven bien en 80×24, los controles responden, las 7 formas de Derrumbe se distinguen por su color (las comprueba entre el pozo y la vista previa y, si en una partida no salen todas, juega otra) y los nombres, textos y aspecto son propios y en español.
- 👁 En la pausa el tablero queda tapado (en Derrumbe, también la vista previa) y la ayuda muestra las teclas comunes y las del juego.
- 👁 Pedro consigue una marca que muestre «Nuevo récord: puesto N», apunta el juego, la marca y la fecha, cierra el programa, lo vuelve a abrir y la ve en «Récords» con esa fecha.
- 👁 Encoge la terminal a mitad de partida: se pausa y avisa; al agrandarla sigue en pausa hasta pulsar `P`.
- 👁 `Ctrl+C`, `Ctrl+Q` y `Ctrl+P` en su terminal real no cierran el programa ni abren nada.
- 👁 Con la red desactivada, todo funciona igual.

## Anexo

<!-- Una entrada por tarea, con la plantilla anexo-tarea.md, en el PR de la tarea. -->

### T-01 · Base: interfaz Juego, catálogo y mapa de teclas

- **Qué se hizo:** `reglas/juego.py` (`Accion`, 8 valores; `Celda`, 23 valores; protocolo
  `Juego`, `@runtime_checkable`, con sus 9 miembros); `catalogo.py` (`TeclaPropia`,
  `EntradaJuego` y `CATALOGO`, vacío hasta T-05); `teclas.py` (`Tecla[T]`, las tuplas
  `COMUNES`, `MENU` y `CONFIRMACION`, los `StrEnum` `Orden`, `OrdenMenu` y `Respuesta`, y
  `mapa`, `teclas_partida`, `mapa_partida`, `nombre_visible` y `texto_ayuda`). Tests:
  `test_base.py`, `test_capas.py` y `test_dependencias.py`.
- **Para las tareas siguientes:** las teclas de la partida de un juego salen de
  `mapa_partida(entrada)` (de tecla a `Accion` u `Orden`); las del menú y de la confirmación,
  de `mapa(MENU)` y `mapa(CONFIRMACION)`. Los valores de `Orden`, `OrdenMenu` y `Respuesta`
  (`"pausa"`, `"subir"`, `"si"`…) valen como nombres de acción de Textual. `question_mark` en
  el menú no está en `MENU`: T-03 lo toma de `COMUNES` (`Orden.AYUDA`). La ayuda de un juego es
  `texto_ayuda(entrada)`. Cada tarea de juego añade su entrada a `CATALOGO`; un test de
  `test_base.py` comprueba que sus teclas propias no se repiten ni dejan al juego sin tecla
  para pausa, reiniciar, salir o ayuda.
- **Decisiones:** 9, todas del agente, en `hito-1/decisiones/T-01.yaml` (formato de la ayuda,
  tipos de las teclas, capas y dependencias más estrictas que la spec sin contradecirla).
- **Versiones incorrectas comprobadas:** protocolo sin `vista_previa`; `EntradaJuego` sin
  `frozen`; dos entradas con el mismo id; `p` → reiniciar; `mapa_partida` que muta un mapa
  compartido; la ayuda con la común sustituida; letras en mayúscula en la ayuda; capas por
  prefijo de texto y sin resolver relativas; un módulo de reglas que importa `..teclas`;
  dependencias sin `ruff`, sin quitar extras, leyendo `diseno.md` y sin `[tool.uv]`;
  `JuegoPrueba` sin `marcador` (pyright). Cada una hizo fallar su test.
- **Revisión propia** (`/code-review medium`): 7 hallazgos. Corregidos: la ayuda con dos «P»
  si un juego sustituye solo `p`; teclas propias repetidas o que dejan al juego sin salir o sin
  ayuda (test sobre `CATALOGO`); `dev-dependencies` de `[tool.uv]`. Sin cambio: nombres de
  tecla poco frecuentes en crudo (ningún juego los usa) y un `malo.py` vacío sin seguimiento
  en la copia de trabajo (ver el PR). El anexo era el paso siguiente.

### T-02 · Tabla y almacén de récords

- **Qué se hizo:** `reglas/records.py` (`MAXIMO = 10`; `Entrada(marca, fecha: date)`,
  congelada; `Tabla`, tupla de entradas; `insertar` y `ordenar`, estable y solo por la marca);
  `almacen.py` (`ruta()`, `Almacen(ruta=None, catalogo=None)` con `cargar(ahora=None)`,
  `tablas` de solo lectura y `guardar_marca`, y las constantes de los avisos). Tests:
  `tests/reglas/test_records.py`, `test_almacen.py`, `test_aislamiento.py` y
  `tests/conftest.py`.
- **Para las tareas siguientes:** T-08 llama a `cargar()` al arrancar (sin argumentos) y pasa
  a `guardar_marca` el `id` del catálogo, `juego.marca` (un `int`; otro tipo lanza
  `TypeError`) y `hoy()` (un `date`; un `datetime` se guarda con su día). `tablas[id]` es una
  tupla de `Entrada` de mejor a peor; un juego sin marcas no aparece (`tablas.get(id, ())`).
  Todo aviso de una sesión que no guarda contiene `NO_SE_GUARDARAN`; el más largo es el de
  referencia de T-08 (143 caracteres) y un test comprueba que los demás no lo pasan. En los
  tests, `monkeypatch.context()` y nunca `monkeypatch.undo()`, que deshace el fixture
  `autouse` (`test_aislamiento.py` lo comprueba).
- **Aislamiento:** además del fixture `autouse`, `pytest_configure` pone `RECREATIVA_RECORDS`
  en una carpeta temporal antes de importar los tests. Motivo: al comprobar la versión
  incorrecta «ruta calculada al importar», los tests escribieron en `~/.local/share/recreativa`
  del runner de Actions (efímero; se borró). Con la red, esa versión escribe en la temporal.
- **Decisiones:** 13, todas del agente, en `hito-1/decisiones/T-02.yaml` (formato estricto:
  claves de más o repetidas, BOM y UTF-16 son fichero dañado; textos de los avisos; la sesión
  no escribe hasta cargar bien; enlaces simbólicos; red de seguridad de los tests).
- **Versiones incorrectas comprobadas:** empate delante de la igual; tabla sin cortar a 10;
  marca 0 que entra; ordenar por marca y fecha; `bool` como entero; fecha solo con
  `fromisoformat`; apartar sin buscar nombre libre; `guardar_marca` que relee; escritura
  directa sin temporal; bloqueo solo en `cargar`; ruta y `CATALOGO` fijados al importar;
  desconocidos ordenados; `cargar` que crea la carpeta; pendiente olvidada tras un fallo; sin
  copiar permisos; conftest sin `HOME` y sin la red; sesión que empieza pudiendo escribir;
  enlace sustituido; `datetime` sin recortar; descriptor sin cerrar. Cada una hizo fallar su
  test.
- **Revisión del plan** (`revisor-plan`, ronda 1, sin bloqueantes): un id con un sustituto
  suelto hacía lanzar `UnicodeEncodeError` al guardar (ahora es fichero dañado); decodificar
  UTF-8 antes de `json.loads`; probar «misma carpeta»; conservar los permisos.
- **Revisión propia** (`/code-review high`): 8 hallazgos. Corregidos 7: una excepción al
  cargar dejaba escribir sobre un fichero no leído; `datetime` y marcas no enteras daban un
  fichero que el siguiente arranque apartaba; un id imposible bloqueaba los guardados; aviso
  de pendientes; enlaces; descriptor; `~` y rutas relativas. Sin cambio: el aviso de carga
  repetido si se guarda antes de cargar (uso no previsto). Segunda revisión ligera, limpia.

### T-03 · Aplicación, menú y terminal pequeña

- **Qué se hizo:** `app.py` (`Recreativa(App, inherit_bindings=False)` con `ENABLE_COMMAND_PALETTE =
  False`; parámetros `catalogo`, `semilla` y `reloj`; `abrir_juego`, `ultimo_juego`; `main()`),
  `__main__.py`, el script `recreativa` en `pyproject.toml` y `pantallas/` (`menu.py`,
  `ayuda.py`, `pequena.py`). Tests: `tests/pantallas/test_menu.py` (48).
- **Para las tareas siguientes:** `Menu(catalogo, abrir_juego)` guarda la selección en
  `Menu.seleccion` (índice; la última opción es «Salir») y tiene la línea `#aviso`, vacía, sin
  método para escribirla (la usa T-08). `PantallaAyuda(entrada)` es la ayuda: T-04 la abre con
  `push_screen` desde la partida. «Agranda la terminal» es `PantallaPequena`, una pantalla que la
  App apila con `ANCHO_MINIMO`×`ALTO_MINIMO` (80×24) y retira sola; no tiene teclas ni foco, así
  que nada llega a las pantallas de debajo. Si hay otra encima, se retira al quedar arriba. T-04
  añade `almacen` y T-08 `hoy`; T-04 cambia `abrir_juego` para abrir la partida.
- **Textual 8.2.8:** el `on_resize` de la App corre antes de que `self.size` cambie: se usa
  `event.size`. `ctrl+c` sin quitar los enlaces de la App solo muestra una notificación, y
  `ctrl+q` cierra: el test de teclas mira ambas (`app._notifications`).
- **Decisiones:** 5, todas del agente, en `hito-1/decisiones/T-03.yaml` (solo tres parámetros de
  la App, el aviso como pantalla, `event.size`, el menú sin widgets con foco, la línea de aviso).
- **Versiones incorrectas comprobadas:** App sin `inherit_bindings=False` (falla `ctrl+q` y
  `ctrl+c`); `ENABLE_COMMAND_PALETTE = True` (`ctrl+p`); selección que da la vuelta, hacia
  abajo y hacia arriba; `?` sobre «Salir» que abre ayuda; aviso que no se retira; umbral de alto
  23; `reloj` por defecto `time.time`; aviso que no se retira al quedar arriba. Cada una hizo
  fallar su test. `tab` y `shift+tab` no se pueden distinguir: el menú no tiene widgets con foco.
- **Revisión propia** (`/code-review medium`): 3 hallazgos. Corregido 1: un aviso con otra
  pantalla encima no se retiraba al cerrarla con la terminal ya grande. Sin cambio: `?` sobre
  «Salir» no hace nada (lo pide la spec) y el tamaño al montar (los tests con 60×20 lo cubren).

### T-04 · Pantalla de juego: temporizador, pausa, confirmación y ayuda

- **Qué se hizo:** `pantallas/juego.py` (`EstadoPartida`, `PantallaJuego` con `tic`, `avanzar`,
  `poner_al_dia`, `terminar`, `detener`, `reanudar` y `al_encoger`), `pantallas/tablero.py`
  (`Tablero`, `DIBUJO`, `dibujar`), `pantallas/pausa.py` y `pantallas/confirmar.py`. La App
  abre la partida, da las semillas de la sesión (`siguiente_semilla`) y acepta `almacen` (un
  `Protocol`, `AlmacenDeRecords`), sin usarlo; se quita `ultimo_juego`. Tests:
  `test_juego.py` (226, unos 60 s), `test_tamano.py` y `test_menu.py` adaptado, con
  `juego_falso.py`, `reloj_manual.py` y `almacen_espia.py`.
- **Para las tareas siguientes:** T-08 engancha la ventana de fin en `terminar()` (el único
  sitio donde la partida pasa a `TERMINADA`) y cambia `R` en terminada, que hoy no hace nada
  (`on_key`). Reiniciar es `PantallaJuego(entrada, semillas(), reloj, semillas=semillas)` y
  `switch_screen`: la App pasa `semillas=self.siguiente_semilla`. Las superpuestas no tocan la
  pila: avisan a la partida, que apila y retira. El aviso de terminal pequeña sigue en la App,
  que llama a `al_encoger()` antes de apilarlo. T-07 da color a las formas (`DIBUJO` las dibuja
  todas `██`) y añade la vista previa. Los tests pausan el temporizador y espían `pause`,
  `resume` y `stop` (`_espiar_temporizador`), y la tabla es la lista `FILAS` de `test_juego.py`.
- **Textual 8.2.8:** `Screen` registra su propio `set_interval` de refresco
  (`name="screen_update"`); el espía del temporizador lo separa por su nombre. El temporizador
  llama a `tic` directamente, sin mensaje. La pausa, la ayuda y la confirmación son cajas opacas
  que cubren el tablero del juego falso: lo tapado se comprueba en lo que dibuja el propio
  widget (`render_lines`, `tests/pantallas/dibujado.py`), no en la captura.
- **Decisiones:** 14, todas del agente, en `hito-1/decisiones/T-04.yaml` (parámetro `semillas`,
  `al_encoger` desde la App, superpuestas sin tocar la pila, teclas con `on_key`, guardas
  también en `tic` y `avanzar`, dibujo de las celdas, espía de `set_interval`, `almacen` como
  `Protocol`, partida que se encoge antes de montarse, lo dibujado leído del widget).
- **Versiones incorrectas comprobadas:** reanudar sin referencia nueva; detener sin `pause()`;
  `tic` y `avanzar` sin guarda; tecla que sigue tras el fin al poner al día; reiniciar sin
  sustituir la pantalla; semilla que no avanza; `N` sobre la pausa que reanuda; `terminar` sin
  guarda; tablero tapado que dibuja (en `dibujar` y, desde la revisión, en `Tablero.render`);
  encoger sin poner al día o sin abrir la pausa; flecha sustituida que pasa `ARRIBA`; periodo
  0,1; `setattr` sobre `monotonic`; marca sin actualizar; `Esc` en terminada; la App sin abrir
  la partida; cursor sin marcar; referencia a 0 y temporizador en marcha al montarse. Cada una
  hizo fallar su test. Solo la guarda de `tic` sin la de `avanzar` sobrevive: las dos se
  cubren (decisión D5).
- **Revisión propia** (`/code-review medium`): 2 hallazgos. Corregido 1: un `Resize` atendido
  antes del `on_mount` de la partida pasaba al juego el tiempo desde 0 y fallaba al detener
  (D13). Sin cambio: la línea de ayuda corta y el texto de la pausa son fijos (D10); la ayuda
  completa (`?`) sale del mapa de teclas.
- **Ajustes de la revisión (ronda 1):** el test del tablero tapado y la línea de marca leen lo
  que dibuja el widget, no la captura ni `content` (versiones incorrectas: `Tablero.render` sin
  `tapado` y una marca recortada, que fallan); el caso `terminar` con el juego terminado sin
  procesar pausa antes el temporizador, porque un tic real se colaba (V2 R-35). Revisión propia
  de la ronda: 3 menores, corregidos (recorte con `outer_size`, `linea_entera` compartida y una
  línea larga del anexo).

### T-05 · Víbora (serpiente)

- **Qué se hizo:** `reglas/serpiente.py` (`Serpiente(semilla, columnas=30, filas=18)`, cumple
  `Juego`, Python puro) y la entrada `serpiente` («Víbora») en `CATALOGO`, con `formato_puntos`
  («1 punto», «N puntos», «0 puntos») en `catalogo.py`, para que T-07 lo reutilice. Tests en
  `tests/reglas/test_serpiente.py` (61). `test_tamano.py` ya recorría `CATALOGO` y comprueba que
  Víbora cabe en 80×24.
- **Para las tareas siguientes:** T-08 lee `marca` solo con la partida terminada (`None` mientras
  se juega, los puntos después, también 0). La victoria (`ganada=True`) llega al comer cuando no
  queda casilla libre. `PERIODO` (0,125 s) y `Casilla` se pueden importar de `reglas/serpiente.py`.
- **Reglas:** un paso por cada 0,125 s acumulados (tolerancia de 1e-9 s); la dirección «actual» es
  la del último paso y solo la primera flecha válida queda pendiente; la cola cuenta como libre
  al no comer; la comida sale de `random.Random(semilla).choice` entre las casillas libres en
  orden de filas. Un tablero con menos de 4 columnas o 0 filas da `ValueError`.
- **Decisiones:** 4, todas del agente, en `hito-1/decisiones/T-05.yaml` (`marca` y
  `formato_puntos`, tolerancia del tiempo, tamaños mínimos y elección de la comida, comida
  colocada a mano en los tests).
- **Versiones incorrectas comprobadas:** cola ocupada al no comer; la opuesta o la repetida
  gastan el giro; la segunda flecha sustituye a la primera; periodo 0,1; tiempo sin tolerancia
  (solo lo mata el caso de diez avances de 0,0125 s); comida sobre la serpiente; comer sin punto
  o sin crecer; ganar sin `ganada`; marca distinta de los puntos; cuerpo inicial a la derecha;
  pared sin comprobar la fila. Cada una hizo fallar su test. Sobreviven dos equivalentes, que no
  cambian nada observable: la guarda de `avanzar` tras terminar (la del bucle ya corta) y la de
  `accion` tras terminar (el giro pendiente nunca se aplica).
- **Revisión propia** (`/code-review medium`): 3 menores, sin cambios. El giro que se descarta
  si ya hay uno pendiente es lo que pide la spec; un `avanzar` enorme termina en la pared en
  menos de 30 pasos porque la dirección es fija; la copia de la lista en cada paso cuesta lo
  mismo que 540 casillas.

### T-06 · Desminado (buscaminas)

- **Qué se hizo:** `reglas/buscaminas.py` (`Buscaminas(semilla)`, 16×16, 40 minas, cursor en
  (7, 7); cumple `Juego`, Python puro) y la entrada `buscaminas` («Desminado») en `CATALOGO`,
  con `space` → `DESCUBRIR`, `m`/`M` → `MARCAR` y `formato_decimas` («73,4 s»). Tests en
  `tests/reglas/test_buscaminas.py` (86). La pantalla de juego no cambia: `test_tamano.py` ya
  recorría `CATALOGO` y comprueba que Desminado cabe en 80×24.
- **Para las tareas siguientes:** T-08 lee `marca` solo con la partida terminada: `None` al
  perder y mientras se juega, y las décimas enteras al ganar (0 si dura menos de una décima, que
  no entra en la tabla, V2 R-32). `Buscaminas.minas()` da las minas tras la primera apertura (la
  usa el recorrido de T-08). `formato_decimas`, `decimas`, `vecinas` y `Casilla` se pueden importar
  de `reglas/buscaminas.py`. La ventana de fin de Desminado debe dejar ver el tablero con las
  minas: al terminar, todas son `MINA`, también las que tenían bandera.
- **Reglas:** las minas salen de `random.Random(semilla).sample` entre las casillas fuera de la
  apertura y sus vecinas, en orden de filas, al primer `DESCUBRIR` sobre una casilla sin bandera
  (V1 R-25). La cascada sigue las 8 vecinas desde cada casilla sin minas alrededor y no abre ni
  atraviesa banderas. El cronómetro corre desde esa primera apertura y se para al terminar; la marca
  es `floor(t × 10 + 1e-9)` (73,45 s → 734, 73,46 s → 734). El marcador da «Tiempo» y «Minas» (40
  menos banderas, puede ser negativo). Al perder, las banderas sobre casillas sin mina siguen
  siendo `BANDERA`.
- **Decisiones:** 5, todas del agente, en `hito-1/decisiones/T-06.yaml` (marca y formato,
  tolerancia del tiempo, colocación de las minas, banderas falsas al perder, tamaño fijo y tests
  con minas fijadas a mano).
- **Versiones incorrectas comprobadas** (cada una hizo fallar su test): proteger solo la casilla
  abierta; cascada que abre banderas, sin cascada o solo en cruz; números sin diagonales;
  `DESCUBRIR` que abre una bandera o que cuenta como primera apertura; cronómetro que corre antes de
  empezar o tras terminar; marca con `round`, con `ceil` o sin tolerancia; marcador sin restar
  banderas o recortado a 0; minas con bandera sin verse como `MINA` al terminar; marca al perder;
  cursor que da la vuelta; azar global; `MARCAR` sobre una casilla abierta; mover el cursor tras
  terminar; minas que nunca caen en una fila; cursor inicial, 39 minas, victoria con una casilla
  menos y `minas()` lleno antes de empezar.
- **Revisión propia** (`/code-review medium`): 3 menores, sin cambios. Las minas que faltan
  negativas y la cascada que no abre las banderas de la zona protegida son lo que pide la spec;
  la marca 0 no entra en la tabla (`insertar` rechaza `marca < 1`).

### T-07 · Derrumbe (bloques que caen)

- **Qué se hizo:** `reglas/bloques.py` (`Bloques(semilla)`, pozo de 10×20, cumple `Juego`,
  Python puro; `Forma`, `FORMAS`, `Pieza`, `Bolsa`, `girada` y `periodo`) y la entrada `bloques`
  («Derrumbe») en `CATALOGO`, con `up` → `GIRAR`, `space` → `SOLTAR` y `formato_puntos`. En la
  pantalla: `VistaPrevia` y `COLORES` en `tablero.py`; `PantallaJuego` pone, solo si
  `vista_previa()` no es `None`, un panel a la derecha del pozo (`#panel`: «Siguiente», `#vista`
  de 8×4 y `#marca`) y tapa la vista previa con la partida detenida. Tests: `test_bloques.py`
  (106), `test_derrumbe.py` (19), dos nuevos en `test_tamano.py`; `juego_falso.py` admite una
  vista previa y `dibujado.py` lee el color de cada casilla.
- **Para las tareas siguientes:** T-08 lee `marca` solo con la partida terminada (`None` jugando,
  los puntos después, también 0 → «0 puntos», que no entra en la tabla); `ganada` es siempre
  `False`. Para llenar el pozo con `Pilot` basta `SOLTAR` repetido (cada pieza cae en las
  columnas 3-6); el final llega con 10 a 12 piezas (medido con 200 semillas). El panel mide 54×22 con el marco: con la línea
  de ayuda, 23 filas en 80×24.
- **Reglas:** el orden de las piezas es una bolsa de 7 que baraja `random.Random(semilla)`; la
  pieza que cae y la vista previa salen de la misma bolsa. Giro horario con
  `zip(*reversed(matriz))`; si choca, desplazamientos −1, +1, −2 y +2; «cabe» solo mira las
  casillas ocupadas. `avanzar` resta periodos recalculando el de cada vuelta (tolerancia de 1e-9
  s, como T-05 y T-06): un avance de 5 s da el mismo estado que cien de 0,05. Las filas se borran
  antes de sacar la siguiente pieza; `10 × n²` puntos. La pieza que no cabe no se dibuja.
- **Textual 8.2.8:** `Strip` de `render_lines` da el color de cada segmento
  (`style.color.get_truecolor().hex`); las dos columnas de una casilla llevan el mismo.
  El panel de 36 columnas deja la línea de marca en una línea con 7 cifras de puntos.
- **Decisiones:** 6, todas del agente, en `hito-1/decisiones/T-07.yaml` (marca y fin, tipos y
  `fijadas` del módulo, giro y «cabe», disposición del panel, colores y el test de T-04 que se
  adapta, línea de ayuda corta sin cambios).
- **Versiones incorrectas comprobadas** (cada una hizo fallar su test): periodo sin `max`, sin
  decenas o con otra rebaja, inicial o mínimo; bolsa sin barajar, con `choice` suelto o que repite;
  giro antihorario; la O o la I en otra columna; desplazamientos en otro orden, sin ±2 o sin
  probar el sitio actual; «cabe» sin fila 0, suelo, paredes o pozo; `ABAJO` que fija o reinicia
  el acumulador; `SOLTAR` sin reiniciarlo; `avanzar` que lo pone a 0 al fijar o descarta lo que
  sobra; periodo sin recalcular en la vuelta; sin tolerancia (solo la mata 0,7 + 0,1); puntos 10·n;
  líneas mal contadas; filas borradas que pierden su forma, solo una o rellenadas por abajo; fin
  sin detectar o con la fila siguiente; `marca` distinta de los puntos; acciones y tiempo tras el
  fin; la pieza que no cupo dibujada; vista previa de la pieza actual o `None`; vista previa sin
  tapar, sin destapar, sin refrescar, sin color o siempre visible; paleta con dos colores iguales;
  panel sin vista previa, estrecho o ausente.
- **Revisión propia** (`/code-review medium`): 2 nits, sin cambios. La pieza que no cupo no se
  dibuja (D1): los bloques que la estorban se ven. La línea de ayuda corta sigue diciendo
  «Flechas: mover» en Derrumbe (D6); `?` da la ayuda completa con «Girar» y «Soltar». Si Pedro
  quiere una línea corta por juego, es un cambio de T-04.

### T-08 · Fin de partida, pantalla de récords y recorrido completo

- **Qué se hizo:** `pantallas/fin.py` (`PantallaFin`, la ventana de fin: título, marca o «Sin
  marca», «Nuevo récord: puesto N», `#aviso` y teclas) y `pantallas/records.py`
  (`PantallaRecords`, un juego por página con `#linea-0…9` y «Sin marcas»). `terminar()` guarda
  la marca (solo si la hay) con `hoy()` y abre la ventana; `R` en ella sustituye la partida
  (semilla siguiente) y `Esc` vuelve al menú. La App usa por defecto `Almacen(catalogo=…)`,
  acepta `hoy`, llama a `cargar()` al montarse y pasa el aviso al menú, que añade «Récords».
  `teclas.py` añade `OrdenRecords` y `RECORDS`. Tests: `test_fin.py` (45), `test_recorrido.py`
  (6); `test_juego.py` y `test_menu.py` adaptados.
- **Para las tareas siguientes:** `PantallaJuego(…, almacen=, hoy=)` por nombre; el Protocol
  `AlmacenDeRecords` vive en `pantallas/juego.py` y `ANCHO_MINIMO`/`ALTO_MINIMO` en
  `pantallas/pequena.py` (la App reexporta los tres). La ventana de fin va al lado si a la derecha
  de la partida, en 80 columnas, quedan 23 o más (`ancho_al_lado`): hoy, solo Desminado; un juego
  nuevo más estrecho también la tendrá al lado. `almacen_espia.py` admite `puesto`, `aviso`,
  `aviso_carga` y `tablas`; `texto_de_la_captura` está en `dibujado.py`.
- **Tabla de estados:** en terminada, `R` lleva a una partida nueva y el resto de teclas y `tic`
  no hacen nada ni vuelven a guardar (con el espía en todas las filas). `on_key` de la partida ya
  no atiende nada en terminada: la ventana de fin siempre está encima (D3).
- **Recorrido de Desminado (V3 R-20):** tras cada `space`, a la oculta sin mina más cercana, con
  semilla 7 (174 teclas; en serpenteo, 367). Medido en el runner de Actions: **11,4 s** (23,3 s en
  serpenteo); `@pytest.mark.timeout(35)` y `slow`. Cada tecla de `Pilot` cuesta unos 60 ms.
- **Textual 8.2.8:** un `Static` con ancho fijo parte un aviso largo en varias líneas y corta las
  palabras más largas que la línea (el nombre apartado, de 38 caracteres, en 23 columnas). La
  captura (`export_screenshot`) con la ventana de fin encima sigue dejando ver las 40 minas de
  Desminado con el fondo por defecto de `ModalScreen`; con `background: black`, no.
  `pilot.app` es `App[None]` para pyright: el reloj se lee de `PantallaJuego.reloj`.
- **Decisiones:** 8, todas del agente, en `hito-1/decisiones/T-08.yaml` (dónde va la ventana de
  fin, `almacen` y `hoy` en la partida, la ventana sin tocar la pila, sus textos, «Récords» con
  líneas fijas, `cargar()` al montarse, el recorrido de Desminado y las ayudas de los tests).
- **Versiones incorrectas comprobadas** (cada una hizo fallar su test): `terminar` sin guardar o
  sin abrir la ventana; guardar con marca `None`; `hoy` sin usar; la tecla que sigue tras el fin
  al poner al día; `R` que reutiliza la pantalla o repite la semilla; la ventana siempre centrada;
  el aviso sin ajuste de línea; la ventana con fondo opaco; «Récords» que relee el fichero;
  flechas que dan la vuelta; «Récords» detrás de «Salir»; `enter` en «Récords» que no la abre;
  juegos del menú en otro orden; el aviso de `cargar()` sin mostrar; la App que no carga; almacén
  por defecto `None`; «Nuevo récord» sin puesto; fecha en ISO; la marca con el sentido contrario;
  el aviso vacío visible; el panel sin su ancho. Sobreviven dos equivalentes: guardar desde
  `on_key` en terminada (rama muerta, quitada) y la fecha con `%Y` (en este Python ya rellena a
  cuatro cifras; el formato explícito es por portabilidad).
- **Revisión propia** (`/code-review medium`): 4 menores. Corregidos 3: el ancho del panel y el
  mínimo de 80 columnas repetidos en constantes sueltas; el aviso vacío que ocupaba dos filas; la
  fecha con años de menos de cuatro cifras. Sin cambio: `guardar_marca` escribe en el hilo de la
  interfaz al terminar (el almacén de T-02 es síncrono y el fichero es local).
