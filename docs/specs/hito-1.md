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
  puesto (1 a 10) o `None` si no entra. En un empate va delante la más antigua (igualar la décima no
  entra), y una marca de 0 no entra nunca.
- **`almacen.py`**: implementa «Datos» de `../diseno.md` (ruta, formato JSON con `"version": 1`,
  fichero ausente, dañado o no escribible, relectura antes de guardar, escritura atómica).
  `ruta() -> Path`. `Almacen(ruta=None)` guarda en memoria las tablas de la sesión:
  `cargar() -> str | None` lee el fichero y devuelve el aviso, si lo hay; `tablas` da las tablas en
  memoria: lo leído más las marcas de la sesión (es lo que enseña la pantalla de récords);
  `guardar_marca(id_juego, marca, fecha, menor_es_mejor) -> tuple[int | None, str | None]` vuelve a
  leer el fichero, inserta, escribe y devuelve el puesto y el aviso. Los avisos son textos en español
  para mostrar al jugador. Lo que fecha el fichero apartado recibe la hora como parámetro opcional,
  para poder probarlo. Si ya existe un fichero con el nombre apartado, se añade `-2`, `-3`… hasta
  dar con uno libre: nunca se sustituye una copia existente.
- **Sin pérdida de datos** (además de «Datos» de `../diseno.md`):
  - Si no puede escribir, la marca queda **pendiente** en memoria, en una lista aparte de las
    marcas ya escritas; en el siguiente guardado que sí escribe, las pendientes se insertan en lo
    releído y la lista se vacía. No se eliminan duplicados: dos partidas con la misma marca y la
    misma fecha son dos entradas.
  - Un fichero que existe y no se ha podido leer o validar **nunca se sobrescribe**: si está dañado
    y no se puede apartar, o no se puede leer (por ejemplo, por permisos), se avisa y la sesión sigue
    en memoria, sin escribir en él. Cada guardado posterior lo vuelve a intentar desde la relectura:
    si el impedimento ha desaparecido, escribe (ver «Decisiones de Pedro», R-24).
  - Si al releer antes de guardar el fichero resulta dañado, se aparta igual que al cargar, se avisa
    y se escribe uno nuevo con las tablas de la sesión. Al apartarlo, todas las marcas de `tablas`
    (también las que se leyeron de él al cargar) pasan a la lista de **pendientes**, y lo siguen
    siendo hasta que se escriba con éxito el fichero nuevo: si esa escritura falla, el siguiente
    guardado relee (fichero ausente, o el que haya escrito otra ventana) e inserta todas ellas, cada
    una una sola vez.
- **Aislamiento de las pruebas:** `tests/conftest.py` define un fixture `autouse` que, en cada test,
  apunta `RECREATIVA_RECORDS`, `XDG_DATA_HOME` y `HOME` a carpetas temporales. Ningún test puede
  escribir en los récords reales de Pedro.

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
  T-08 pone por defecto un `Almacen()` real, llama a `cargar()` al arrancar, lee `tablas` en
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
recibido y termina con una acción.

- **Disposición**: marco alrededor del tablero; línea de marca (con `marcador()`); línea de ayuda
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
  nueva o vuelve al menú, «no» vuelve a donde estaba; `?` en la partida pausa y abre la ayuda, y
  desde la pausa abre la ayuda; en los dos casos, al cerrarla queda en la pausa; si la terminal se
  encoge, pausa con el aviso, y al agrandarla sigue en pausa hasta `P`; si se encoge con la ayuda o
  la confirmación abiertas, al agrandarla se retira solo el aviso y sigue lo que había. Las flechas y las teclas
  propias llaman a `juego.accion`.
- **Fin de la partida** (`juego.terminada`), en T-04: se detiene el temporizador, el tablero queda
  quieto y visible, y `Esc` vuelve al menú sin confirmación. T-08 lo sustituye por la ventana de fin.

## Juegos

Cada juego es una tarea: reglas en `reglas/<id>.py`, entrada en `CATALOGO` con sus teclas propias y
su formato de marca, y tests en `tests/reglas/test_<id>.py`. Las reglas concretas están en los
criterios de aceptación de T-05 (Víbora), T-06 (Desminado) y T-07 (Derrumbe). Formatos de marca:
Víbora y Derrumbe, «N puntos»; Desminado, segundos con una cifra decimal y coma («73,4 s»).

## Fin de partida y récords

T-08 cambia dos cosas de tareas anteriores y actualiza sus tests: el menú de T-03 pasa a tener
«Récords» entre los juegos y «Salir» (`tests/pantallas/test_menu.py`), y el fin de partida de T-04 pasa
a abrir la ventana de fin (`tests/pantallas/test_juego.py`).

- **Ventana de fin** (superpuesta, al terminar): dice si la partida se ha ganado («Partida ganada»)
  o ha terminado («Fin de la partida»); la marca con el formato del juego, o «Sin marca»; si entra
  entre las 10 mejores, «Nuevo récord: puesto N». Se guarda con `guardar_marca` solo si hay marca.
  `R` empieza otra partida y `Esc` vuelve al menú, sin confirmación. Si el almacén devuelve un aviso,
  se ve en su línea `id="aviso"`. En Desminado no tapa el tablero (va a su lado), para que se vean
  las minas.
- **Pantalla de récords** (opción «Récords» del menú): enseña `Almacen.tablas`, la memoria de la
  sesión, sin volver a leer el fichero. Un juego por página, en el orden del catálogo y empezando
  por el primero: su nombre y sus marcas (puesto, marca con su formato y fecha `DD/MM/AAAA`), o
  «Sin marcas». `←` y `→` pasan al juego anterior y al siguiente y se paran en los extremos (T-08
  las añade a `teclas.py` para esta pantalla). Las 10 marcas de un juego caben en 80×24. `Esc`
  vuelve al menú.
- **Aviso al arrancar**: si `cargar()` devuelve un aviso (fichero dañado), se ve en la línea de aviso
  del menú.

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
- Rutas de los tests (las usan las órdenes de «Validación funcional»): `tests/test_base.py`,
  `tests/test_capas.py`, `tests/test_aislamiento.py`, `tests/test_almacen.py`,
  `tests/reglas/test_records.py`, `tests/reglas/test_serpiente.py`,
  `tests/reglas/test_buscaminas.py`, `tests/reglas/test_bloques.py`, `tests/pantallas/test_menu.py`,
  `tests/pantallas/test_juego.py`, `tests/pantallas/test_tamano.py`,
  `tests/pantallas/test_fin.py` y `tests/pantallas/test_recorrido.py`. Los nombres de fichero no se
  repiten entre carpetas.

## Decisiones de Pedro

- **R-18 · Marca 0.** Una marca de 0 no es récord: la ventana de fin la muestra («0 puntos»), pero
  no entra nunca en la tabla y un fichero que la contenga está dañado (T-02 y T-08). La excepción
  queda también en «Reglas comunes» de `../producto.md` y en «Datos» de `../diseno.md`.
- **R-19 · Interfaz del almacén.** Vale la de «Récords» de este documento: `cargar() -> str | None`
  devuelve solo el aviso, las tablas se leen en `Almacen.tablas` y
  `guardar_marca(id_juego, marca, fecha, menor_es_mejor)` lleva cuatro argumentos. «Almacén de
  récords» de `../diseno.md` se ha actualizado para que coincida.
- **R-20 · Tiempo en las pruebas de pantalla.** Las comprobaciones de tiempo son deterministas:
  llamadas a `tic()` hechas por el test, el reloj manual y un espía sobre `pause()` y `resume()` del
  `Timer`. Las esperas con `pilot.pause(…)` quedan como prueba complementaria, sin exigir ningún tic
  en ningún plazo (T-04, «Pruebas»).
- **R-21 · `ABAJO` en Derrumbe.** Solo la caída automática bloqueada y `SOLTAR` fijan la pieza.
  Pulsar `ABAJO` cuando no puede bajar no hace nada: la pieza aún se mueve a los lados hasta el
  siguiente periodo (T-07).
- **R-22 · Piezas de Derrumbe al aparecer.** Matrices de su caja, filas de arriba abajo (`#`
  ocupada, `.` libre): I (4×4) `####` / `....` / `....` / `....`; O `.##` / `.##` / `...`;
  T `.#.` / `###` / `...`; S `.##` / `##.` / `...`; Z `##.` / `.##` / `...`; J `#..` / `###` /
  `...`; L `..#` / `###` / `...`. Con la caja desde la columna 3, la O ocupa las columnas 4 y 5
  (centrada). `GIRAR` gira esa matriz dentro de su caja. La vista previa es la misma matriz, con
  `VACIA` en las casillas libres (T-07).
- **R-23 · Recuperar el tamaño con algo encima.** Si la terminal se encoge con la ayuda o la
  confirmación abiertas, al recuperar el tamaño se retira solo el aviso y queda la pila que había
  (la ayuda o la confirmación, con la partida detenida). Nada reanuda la partida solo por el cambio
  de tamaño (T-04).
- **R-24 · Reintentar tras un fichero ilegible.** Cada guardado vuelve a leer el fichero: si ahora
  es válido, inserta y escribe, con las pendientes; si está dañado y se puede apartar, lo aparta y
  escribe uno nuevo; si sigue sin poder leerse o apartarse, no lo toca, avisa y sigue en memoria.
  No hay bloqueo hasta reiniciar (T-02).
- **R-25 · Primer descubrimiento en Desminado.** Solo cuenta la primera apertura efectiva de una
  casilla sin bandera: `DESCUBRIR` sobre una bandera antes de empezar no coloca minas ni arranca el
  cronómetro (T-06).
- **Cierre de la ronda 2.** Pedro dio su OK a cerrar los bloqueantes R-26, R-27 y R-28 con una
  revisión corta. La revisión de cierre encontró un bloqueante nuevo, R-37: las marcas pendientes
  que vienen de un fichero apartado no tienen con qué ordenarse (se relaciona con R-35). R-26, R-27
  y R-28 siguen abiertos y la especificación vuelve a `/crear-spec`.

## Validación funcional

- ✅ El código tiene el formato de ruff — `uv run --frozen ruff format --check .`
- ✅ El lint de ruff pasa — `uv run --frozen ruff check .`
- ✅ Los tipos pasan con pyright — `uv run --frozen pyright`
- ✅ Las reglas no importan Textual ni nada de `pantallas` — `uv run --frozen pytest tests/test_capas.py`
- ✅ Ningún test escribe en los récords reales — `uv run --frozen pytest tests/test_aislamiento.py`
- ✅ Interfaz `Juego`, catálogo y mapa de teclas — `uv run --frozen pytest tests/test_base.py`
- ✅ Tabla de récords: top 10, empates y marca 0 — `uv run --frozen pytest tests/reglas/test_records.py`
- ✅ Almacén: ruta, formato, ausente, dañado, no escribible y relectura — `uv run --frozen pytest tests/test_almacen.py`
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
- 👁 Pedro juega una partida completa de Víbora, Desminado y Derrumbe: se ven bien en 80×24, los controles responden, las 7 formas de Derrumbe se distinguen por su color y los nombres, textos y aspecto son propios y en español.
- 👁 En la pausa el tablero queda tapado y la ayuda muestra las teclas comunes y las del juego.
- 👁 Pedro consigue una marca, cierra el programa, lo vuelve a abrir y la ve en «Récords» con su fecha.
- 👁 Encoge la terminal a mitad de partida: se pausa y avisa; al agrandarla sigue en pausa hasta pulsar `P`.
- 👁 `Ctrl+C`, `Ctrl+Q` y `Ctrl+P` en su terminal real no cierran el programa ni abren nada.
- 👁 Con la red desactivada, todo funciona igual.

## Anexo

<!-- Una entrada por tarea, con la plantilla anexo-tarea.md, en el PR de la tarea. -->
