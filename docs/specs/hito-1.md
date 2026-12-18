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
    tablas de memoria, el siguiente que funcione la incluye: no hay lista aparte de pendientes. No se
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
  todo; al agrandarla, desaparece. En la partida, además, pausa (ver «Pantalla de juego»).

## Pantalla de juego

Una única `PantallaJuego(entrada, semilla, reloj=time.monotonic)` para todos los juegos; la semilla y
el reloj se los da la App (`random.SystemRandom` y `time.monotonic`, o los fijos de los tests). Se
prueba con un juego de mentira (`tests/pantallas/juego_falso.py`) que cumple `Juego`, cuenta el tiempo
recibido y termina con una acción; se configura si termina ganando o no y con qué marca (un número o
`None`).

- **Disposición**: marco alrededor del tablero; línea de marca (`id="marca"`, con las etiquetas y
  valores de `marcador()`, que se actualiza tras cada acción y cada avance); línea de ayuda
  corta con las teclas. Cada casilla ocupa 2 columnas. En Derrumbe, la marca y la vista previa van en
  un panel a la derecha del pozo. Comprobado con Textual 8.2.8 en 80×24: Víbora ocupa 62×20 (más
  marca y ayuda, 22 filas), Desminado 34×18 (20 filas) y Derrumbe 22×22 con el panel al lado (23
  filas); los tres caben. Un widget `Tablero` dibuja cada `Celda` con dos caracteres propios y marca
  la casilla del `cursor()`.
- **Colores de Derrumbe**: cada forma tiene su color, igual en el pozo, en la pieza que cae y en la
  vista previa. Paleta propia: `FORMA_I` `#E07A5F` (terracota), `FORMA_O` `#F2CC8F` (arena),
  `FORMA_T` `#81B29A` (salvia), `FORMA_S` `#5DA9E9` (azul cielo), `FORMA_Z` `#C77DFF` (lila),
  `FORMA_J` `#F15BB5` (fucsia) y `FORMA_L` `#9C6644` (marrón).
- **Tiempo**: un único `set_interval(0.05, self.tic)` por partida. `tic()` lee el `reloj` inyectado,
  calcula lo transcurrido desde el tic anterior y llama a `avanzar(segundos)`, que lo pasa a
  `juego.avanzar`, redibuja y comprueba si la partida ha terminado. **No se sustituye
  `time.monotonic`**: asyncio usa esa misma función y, congelada, las esperas de Textual no terminan.
  Con un reloj manual que el test no mueve, `tic()` pasa 0 (comprobado con Textual 8.2.8: las esperas
  de `Pilot` terminan, la pausa no deja pasar tics y al reanudar solo cuenta lo que se mueve el
  reloj).
- **Partida detenida**: con cualquier cosa encima (pausa, confirmación, ayuda o terminal pequeña) el
  temporizador está pausado (`timer.pause()`) y el tablero, tapado (`Tablero.tapado` es `True` y no
  dibuja casillas). Al volver a la partida se toma una referencia de tiempo nueva y después
  `timer.resume()`: el tiempo detenido no cuenta.
- **Teclas en la partida**: las de `../diseno.md` («Flujo de pantallas y teclas»): `P` pausa y
  reanuda; `R` y `Esc` piden confirmación (también desde la pausa) y «sí» reinicia con una semilla
  nueva o vuelve al menú. **Reiniciar sustituye la `PantallaJuego` por una nueva** (también con `R`
  en la ventana de fin): no reutiliza la misma con otro juego, para que Textual pare el temporizador
  de la anterior al retirarla. «No» vuelve a donde estaba; «no» vuelve a donde estaba; `?` en la partida pausa y abre la ayuda, y
  desde la pausa abre la ayuda; en los dos casos, al cerrarla queda en la pausa; si la terminal se
  encoge, pausa con el aviso, y al agrandarla sigue en pausa hasta `P`; si se encoge con la ayuda o
  la confirmación abiertas, al agrandarla se retira solo el aviso y sigue lo que había. Las flechas y las teclas
  propias llaman a `juego.accion`, tras poner al día el reloj («Reloj al día»).
- **Reloj al día**: `PantallaJuego.poner_al_dia()` es el único método que pone al día el reloj: si
  la partida está en marcha (ni detenida ni terminada), llama a `tic()`; si no, no hace nada. Se
  llama antes de pasar cualquier acción al juego y antes de detener la partida (pausa, ayuda,
  confirmación, terminal pequeña), una sola vez aunque se apilen varias cosas encima: con la partida
  ya detenida no hace nada. Así el juego recibe todo el tiempo hasta ese momento y el detenido no
  cuenta.
- **Fin, una sola vez**: el fin de la partida se procesa en un solo sitio y una sola vez, con una
  señal en `PantallaJuego` que se activa al procesarlo. Lo llaman tanto `avanzar` como el paso de
  una acción al juego, cuando ven `juego.terminada`. Tras procesarlo, no llega ninguna acción al
  juego, no se llama otra vez a `guardar_marca` y no se abre otra ventana de fin (T-08). Si la
  puesta al día previa a una tecla termina la partida, esa tecla ya no se pasa al juego.
- **Fin de la partida** (`juego.terminada`), en T-04, en el sitio único de «Fin, una sola vez»: se
  detiene el temporizador, el tablero queda
  quieto y visible, y `Esc` vuelve al menú sin confirmación. T-08 lo sustituye por la ventana de fin.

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
- El temporizador de Textual no se controla desde el test: lo exigible se comprueba llamando a
  `tic()` a mano y con un espía sobre `pause()` y `resume()` del `Timer`. Una espera real
  (`pilot.pause(…)`) solo vale como prueba complementaria y nunca exige que haya un tic en un plazo.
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
  memoria cuando no se puede escribir, que entran en el siguiente guardado que funcione. Desaparecen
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
- **V2 R-24 y V2 R-26 · Reloj al día y fin una sola vez.** Dos reglas generales de «Pantalla de
  juego», no arreglos sueltos: un único `poner_al_dia()` antes de cada acción y antes de detener la
  partida (R-03 y R-24 son casos suyos), y el fin procesado en un solo sitio y una sola vez, con una
  señal (R-26 es un caso suyo) (T-04 y T-08).
- **V2 R-24 a V2 R-26 · La revisión de cierre encontró bloqueantes.** Pedro dio su OK a cerrar la
  ronda 2 con una revisión corta. Esa revisión encontró dos bloqueantes nuevos en los arreglos: V2
  R-34 (la puesta al día antes de detener la partida puede terminarla, y no se dice qué pasa con la
  pausa, la ayuda o la confirmación) y V2 R-35 (el test de fin en la puesta al día no es
  determinista). R-24, R-25 y R-26 siguen abiertos y la especificación vuelve a `/crear-spec`.

## Validación funcional

- ✅ El código tiene el formato de ruff — `uv run --frozen ruff format --check .`
- ✅ El lint de ruff pasa — `uv run --frozen ruff check .`
- ✅ Los tipos pasan con pyright — `uv run --frozen pyright`
- ✅ Las reglas no importan Textual ni nada de `pantallas` — `uv run --frozen pytest tests/test_capas.py`
- ✅ No hay dependencias fuera del ADR 0001 — `uv run --frozen pytest tests/test_dependencias.py`
- ✅ Ningún test escribe en los récords reales — `uv run --frozen pytest tests/test_aislamiento.py`
- ✅ Interfaz `Juego`, catálogo y mapa de teclas — `uv run --frozen pytest tests/test_base.py`
- ✅ Tabla de récords: top 10, empates y marca 0 — `uv run --frozen pytest tests/reglas/test_records.py`
- ✅ Almacén: ruta, formato, ausente, dañado, ilegible, no escribible y una sola ventana — `uv run --frozen pytest tests/test_almacen.py`
- ✅ App y menú, teclas de Textual desactivadas y terminal pequeña — `uv run --frozen pytest tests/pantallas/test_menu.py`
- ✅ Pantalla de juego: temporizador, pausa, confirmación, ayuda y, al acabar, temporizador detenido y ventana de fin abierta — `uv run --frozen pytest tests/pantallas/test_juego.py`
- ✅ Reglas de Víbora — `uv run --frozen pytest tests/reglas/test_serpiente.py`
- ✅ Reglas de Desminado — `uv run --frozen pytest tests/reglas/test_buscaminas.py`
- ✅ Reglas de Derrumbe — `uv run --frozen pytest tests/reglas/test_bloques.py`
- ✅ Los tres juegos caben en 80×24 con marco, marca y ayuda — `uv run --frozen pytest tests/pantallas/test_tamano.py`
- ✅ Ventana de fin y pantalla de récords — `uv run --frozen pytest tests/pantallas/test_fin.py`
- ✅ Recorrido completo sin red, con récord que se conserva al reabrir — `uv run --frozen pytest tests/pantallas/test_recorrido.py`
- ✅ Toda la batería de tests pasa — `uv run --frozen pytest`
- 👁 Pedro lanza `uv run recreativa` en su terminal: el menú aparece en menos de 2 s y está jugando en 3 teclas o menos.
- 👁 Pedro juega una partida completa de Víbora, Desminado y Derrumbe: se ven bien en 80×24, los controles responden, las 7 formas de Derrumbe se distinguen por su color (las comprueba entre el pozo y la vista previa y, si en una partida no salen todas, juega otra) y los nombres, textos y aspecto son propios y en español.
- 👁 En la pausa el tablero queda tapado y la ayuda muestra las teclas comunes y las del juego.
- 👁 Pedro consigue una marca, cierra el programa, lo vuelve a abrir y la ve en «Récords» con su fecha.
- 👁 Encoge la terminal a mitad de partida: se pausa y avisa; al agrandarla sigue en pausa hasta pulsar `P`.
- 👁 `Ctrl+C`, `Ctrl+Q` y `Ctrl+P` en su terminal real no cierran el programa ni abren nada.
- 👁 Con la red desactivada, todo funciona igual.

## Anexo

<!-- Una entrada por tarea, con la plantilla anexo-tarea.md, en el PR de la tarea. -->
