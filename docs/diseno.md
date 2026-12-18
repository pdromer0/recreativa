# recreativa — diseño

> **Estado:** borrador (2026-12-17). Lo escribe `/crear-spec` (fases 4 a 6); los encabezados son
> fijos.

## Arquitectura

Un programa local de terminal en dos capas. Las **reglas** (cada juego y la tabla de récords) son
Python puro: no importan Textual, no leen el reloj ni usan el azar por su cuenta (reciben el tiempo
que pasa y una semilla), así que sus tests son deterministas. La **pantalla** (Textual) traduce teclas
en acciones, hace avanzar el tiempo con un temporizador, dibuja el estado y guarda las marcas a
través del **almacén**.

```text
 teclado ─► ┌──────────────── pantalla (Textual) ─────────────────┐
            │ App · Menú · Récords · Juego (con su Tablero)        │
            │ superpuestas: Pausa · Confirmar · Ayuda · Fin        │
            └──────┬──────────────────┬───────────────────┬────────┘
     acción(...),  │                  │ qué juegos hay,   │ leer / guardar
     avanzar(dt)   │                  │ qué teclas        │ marca
            ┌──────▼────────┐  ┌──────▼──────────┐  ┌─────▼──────┐
            │ reglas (puro) │  │ catálogo, teclas│  │ almacén    ├─► records.json
            │ juegos, tabla │  └─────────────────┘  └────────────┘   (fuera del repo)
            └───────────────┘
```

### Flujo de pantallas y teclas

- **Menú.** Flechas para moverse y `Enter` para elegir. Opciones: un juego por línea, «Récords» y
  «Salir». `?` abre la ayuda de teclas del juego señalado. «Salir» cierra el programa sin confirmar.
- **Teclas comunes en la partida:** flechas (moverse), `P` (pausar y reanudar), `R` (reiniciar),
  `Esc` (salir al menú), `?` (ayuda). **Buscaminas:** `Espacio` descubre, `M` marca. **Bloques que
  caen:** `↑` gira, `Espacio` deja caer la pieza. **Serpiente:** ninguna propia.
- **Partida detenida.** Siempre que hay algo encima de la partida (pausa, confirmación, ayuda o aviso
  de terminal pequeña), el temporizador está en pausa (`timer.pause()`) y el tablero, tapado.
- **Pausa** (`P`): `P` otra vez reanuda.
- **Confirmación** (`R` o `Esc` con una partida en curso, también desde la pausa): pregunta con una
  tecla: `S` es «sí»; `N` o `Esc`, «no». «Sí»: tras `R` empieza otra partida del mismo juego; tras
  `Esc` vuelve al menú; la partida abandonada no cuenta. «No»: vuelve a donde estaba (la partida o la
  pausa).
- **Ayuda** (`?`): durante la partida, la pausa y abre la ayuda; al cerrarla queda en la pausa.
- **Terminal pequeña.** Los tableros tienen tamaño fijo, pensado para 80×24. Si la terminal no llega,
  se muestra «Agranda la terminal». Si se encoge a mitad de partida, se trata como una pausa (se
  detiene y se tapa); al agrandarla queda en pausa hasta pulsar `P`.
- **Récords:** un juego por página; `←` y `→` cambian de juego; `Esc` vuelve al menú.
- **Fin de partida:** dice si la partida se ha ganado o ha terminado, muestra la marca y, si entra
  entre las 10 mejores, su puesto. `R` vuelve a jugar y `Esc` va al menú, sin confirmación (ya no hay
  partida en curso). En el buscaminas no tapa el tablero, para que se vean las minas.
- **Nombres de los juegos:** los que se muestran se fijan en la especificación del hito 1; en el
  código, los identificadores son `serpiente`, `buscaminas` y `bloques`.
- **Teclas de Textual desactivadas.** La App y las pantallas se declaran con
  `inherit_bindings=False` y `ENABLE_COMMAND_PALETTE = False`, para que no queden activas `Ctrl+Q`
  (cierra el programa sin preguntar), `Ctrl+C` (aviso de salida), `Ctrl+P` (paleta de comandos) ni
  `Tab` y `Mayús+Tab` (mueven el foco). Las únicas teclas activas son las de esta lista.

### Textual: lo que usa recreativa

Resumen para las sesiones automáticas, que no pueden leer la documentación de Textual. Consultado el
2026-12-17 sobre Textual 8.2.8; las firmas se comprobaron con `inspect.signature` en esa versión.

**Pantallas** — <https://textual.textualize.io/guide/screens/>

- `App.push_screen(screen, callback=None)` apila una pantalla y la hace activa; `App.pop_screen()` la
  quita; `App.switch_screen(screen)` sustituye la de arriba.
- `ModalScreen[T]`: pantalla superpuesta; sus `BINDINGS` tienen prioridad sobre los de la App.
  `self.dismiss(resultado)` la cierra y pasa `resultado` al `callback` de `push_screen`. No se espera
  (`await`) el `dismiss` dentro de un manejador de la propia pantalla que se cierra: da `ScreenError`
  (<https://textual.textualize.io/api/screen/#textual.screen.Screen.dismiss>).
- La pantalla de abajo sigue en la pila sin destruirse; solo la de arriba recibe teclas. Lo que se ve
  es otra cosa: una superpuesta que no tapa toda la pantalla deja ver la de debajo (así se ve el
  tablero de Desminado con `Fin` al lado); lo comprueba T-08 en lo que se ve.
- **Fondo de una superpuesta** (comprobado en 8.2.8 el 2026-12-18): una `ModalScreen` con fondo
  opaco (p. ej. `background: black`) tapa toda la pantalla, aunque su contenido ocupe solo una
  parte, y la de debajo deja de verse. Con el fondo por defecto de `ModalScreen` la de debajo se ve
  y se redibuja si cambia. `Fin` usa el fondo por defecto de `ModalScreen` o uno transparente.
- **Lo que se ve, en un test** (comprobado en 8.2.8 el 2026-12-18): `App.export_screenshot(*,
  title=None, simplify=False) -> str` devuelve un SVG con la pantalla compuesta, también lo que se ve
  de la de debajo. Para leer su texto: tomar el contenido de los elementos `<text>`, quitar las
  etiquetas, deshacer las entidades HTML (`html.unescape`) y cambiar `\xa0` por un espacio.
- `App.exit(result=None, return_code=0)` termina el programa
  (<https://textual.textualize.io/api/app/#textual.app.App.exit>); se arranca con `App().run()`.

**Teclas** — <https://textual.textualize.io/guide/input/> y
<https://textual.textualize.io/guide/actions/>

- `BINDINGS = [Binding("p", "pausa", "Pausa"), …]` en la App, una pantalla o un widget; cada acción
  `"x"` llama a `action_x()`. Varias teclas a una acción: `"r,t"`. `Binding(…, priority=True)` se
  atiende antes que el widget con el foco; `show=False` lo oculta del pie
  (<https://textual.textualize.io/api/binding/#textual.binding.Binding>).
- Nombres: `"up"`, `"down"`, `"left"`, `"right"`, `"escape"`, `"enter"`, `"space"`, y la letra para
  las letras (`"p"`; con mayúsculas, `"P"`).
- `check_action(action, parameters)` devuelve `False` para desactivar una acción según el estado; los
  bindings no se cambian en ejecución.
- **Teclas que trae Textual por defecto** (comprobado en 8.2.8): en la App, `ctrl+q` → `quit` (con
  prioridad: cierra el programa) y `ctrl+c` → `help_quit`; en cada pantalla, `tab` y `shift+tab`
  (foco) y `ctrl+c` (copiar); y `ctrl+p` abre la paleta de comandos (`App.COMMAND_PALETTE_BINDING`).
- Para quitarlas: `class MiApp(App, inherit_bindings=False)` y lo mismo en cada `Screen` (es un
  argumento de la clase; un atributo `INHERIT_BINDINGS` no hace nada), y `ENABLE_COMMAND_PALETTE =
  False` en la App. Comprobado en 8.2.8: con eso, `ctrl+q`, `ctrl+c`, `ctrl+p` y `tab` no hacen
  nada.
- Solo existe el evento de **pulsar** (`events.Key`, con `key` y `character`); no hay evento de soltar
  tecla (comprobado en 8.2.8). Mantener una tecla depende de la autorrepetición de la terminal.

**Temporizador** — <https://textual.textualize.io/api/message_pump/> y
<https://textual.textualize.io/api/timer/>

- `self.set_interval(segundos, callback, *, pause=False) -> Timer` llama a `callback` periódicamente;
  `self.set_timer(segundos, callback)`, una vez.
- `Timer.pause()`, `Timer.resume()`, `Timer.stop()`, `Timer.reset()`.
- **Ojo:** el temporizador de una pantalla **sigue corriendo** con una `ModalScreen` encima
  (comprobado en 8.2.8). Pausar la partida exige `timer.pause()` explícito, y `resume()` al volver.

**Tamaño de la terminal** — comprobado en Textual 8.2.8 el 2026-12-17 (`resize_terminal`, en
<https://textual.textualize.io/api/pilot/>)

- `on_resize(self, event: events.Resize)` en la pantalla; `event.size.width` y `event.size.height`.
  `self.app.size` da el tamaño actual. Comprobado en 8.2.8: el evento puede llegar repetido con el
  mismo tamaño, así que su manejador tiene que poder ejecutarse dos veces sin efecto extra.

**Dibujar** — <https://textual.textualize.io/guide/widgets/> y
<https://textual.textualize.io/guide/reactivity/>

- Un widget propio define `render()` y devuelve una cadena (admite marcado `[b]…[/b]`) o un texto de
  Rich; `refresh()` lo vuelve a dibujar. `Static.update(contenido)` cambia el contenido de un
  `Static`.
- Un atributo `reactive(valor)` vuelve a dibujar el widget al asignarle un valor distinto.

**Pruebas con `run_test()` y `Pilot`** — <https://textual.textualize.io/guide/testing/> y
<https://textual.textualize.io/api/pilot/>

- `async with app.run_test(size=(80, 24)) as pilot:` arranca la App sin terminal y da un `Pilot`.
- `await pilot.press("up", "p", "escape")` pulsa teclas; `await pilot.pause()` espera a que se
  procesen los mensajes pendientes (`pause(0.3)`, además, deja pasar ese tiempo).
  `await pilot.resize_terminal(60, 20)` cambia el tamaño de la terminal simulada.
- Se inspecciona con `app.screen` (pantalla activa), `app.screen_stack` y `app.query_one(Clase)`.
- Con `asyncio_mode = "auto"`, los tests `async def` no necesitan `@pytest.mark.asyncio`.
- No hay forma documentada de controlar el reloj, y **no se sustituye `time.monotonic`**: asyncio
  usa esa misma función y, congelada, las esperas de Textual no terminan. El reloj se inyecta: la App
  y la pantalla de juego reciben un `reloj` (por defecto, `time.monotonic`) y los tests pasan uno
  manual que solo avanza cuando el test lo mueve (comprobado en 8.2.8 el 2026-12-17). Lo que depende
  del tiempo se prueba en las reglas, que reciben el tiempo de fuera.

## Componentes

Paquete `recreativa` en `src/recreativa/`. Las reglas viven en `reglas/` y no importan nada de
`pantallas/` ni de Textual.

### Reglas de los juegos (`reglas/serpiente.py`, `reglas/buscaminas.py`, `reglas/bloques.py`)

- **Qué hace:** el estado y las reglas de cada juego, sin pantalla.
- **Qué expone:** una interfaz común, `Juego`, que cumplen los tres: se crea con una **semilla**
  (minas, piezas y comida reproducibles); `accion(a)` recibe una acción lógica (`ARRIBA`, `ABAJO`,
  `IZQUIERDA`, `DERECHA` y las propias: `DESCUBRIR`, `MARCAR`, `GIRAR`, `SOLTAR`), no una tecla;
  `avanzar(segundos)` hace pasar el tiempo (la serpiente y los bloques se mueven cuando acumulan su
  periodo; el buscaminas suma su cronómetro); `tablero()` devuelve una cuadrícula neutra de celdas
  (qué hay en cada una, no cómo se dibuja); `terminada`, `ganada` y `marca` (puntuación o, en el
  buscaminas, tiempo, solo si se gana).
- **De qué depende:** solo de la biblioteca estándar.

### Tabla de récords (`reglas/records.py`)

- **Qué hace:** las 10 mejores marcas de un juego.
- **Qué expone:** insertar una marca con su fecha y devolver la tabla nueva y el puesto (o ninguno si
  no entra); el sentido de la comparación (mayor es mejor, o menor en el buscaminas); en un empate, la
  más antigua (la que entró antes) va delante, así que igualar la décima no entra.
- **De qué depende:** solo de la biblioteca estándar.

### Almacén de récords (`almacen.py`)

- **Qué hace:** lee y escribe el fichero de récords (formato en «Datos»).
- **Qué expone:** `cargar()` lee el fichero al arrancar y devuelve el aviso, si lo hubo; `tablas` da
  las tablas en memoria (lo leído más las marcas de la sesión); `guardar_marca(juego, marca, fecha,
  menor_es_mejor)` inserta la marca en memoria, escribe todas las tablas de memoria de forma atómica,
  sin volver a leer el fichero, y devuelve el puesto y, si lo hubo, un aviso.
- **Errores:** fichero ausente → tablas vacías, sin aviso. Fichero dañado → lo aparta, avisa y sigue
  con tablas vacías. No se puede escribir → avisa y sigue con la tabla en memoria (la marca se
  escribe en el siguiente guardado que funcione, si sigue entre las 10 mejores de su juego); el programa no se cierra. Un fichero que no se ha
  podido leer o apartar nunca se sobrescribe: en esa sesión no se escribe.
- **Una sola ventana:** lee el fichero solo al arrancar (ver «Datos»).
- **De qué depende:** la tabla de récords y la biblioteca estándar (`json`, `os`, `pathlib`).

### Catálogo (`catalogo.py`)

- **Qué hace:** la lista de juegos: identificador, nombre que se muestra, cómo se crea, sentido de la
  marca y sus teclas propias.
- **Qué expone:** la lista ordenada, de la que salen el menú, los récords y la ayuda. Añadir
  marcianos en el hito 2 es añadir un módulo de reglas y una entrada aquí.
- **De qué depende:** las reglas de cada juego.

### Teclas (`teclas.py`)

- **Qué hace:** el mapa único de teclas: las comunes (flechas, `P`, `R`, `Esc`, `?`) y las del menú
  (flechas y `Enter`); cada juego añade las suyas desde el catálogo.
- **Qué expone:** de tecla a acción, y el texto de la ayuda de cada juego, que sale de este mismo mapa.
- **De qué depende:** el catálogo.

### Pantalla (`app.py` y `pantallas/`)

- **Qué hace:** todo lo que se ve y se pulsa, con Textual. `app.py` define la App (sin las teclas por
  defecto ni la paleta de comandos) y arranca en el menú; `__main__.py` permite `python -m
  recreativa`.
- **Pantallas:** `Menú`, `Récords` y `Juego` (con un widget `Tablero` que dibuja la cuadrícula
  neutra en caracteres). Superpuestas (`ModalScreen`): `Pausa`, `Confirmar`, `Ayuda` y `Fin`, más el
  aviso «Agranda la terminal».
- **Reglas de la pantalla de juego:** un único temporizador por partida (`set_interval`) llama a
  `avanzar` con el tiempo transcurrido según el `reloj` inyectado; se pausa con todo lo que se pone encima y se reanuda solo al volver a la
  partida. Al terminar, pide al almacén que guarde la marca (solo si la hay) y abre `Fin`.
- **De qué depende:** Textual, el catálogo, las teclas y el almacén.

## Datos

Solo se guardan los récords.

- **Dónde:** en `$XDG_DATA_HOME/recreativa/records.json`; sin `XDG_DATA_HOME`,
  `~/.local/share/recreativa/records.json`. Fuera del repositorio. La variable de entorno
  `RECREATIVA_RECORDS` sustituye la ruta completa; los tests la usan para no tocar los récords reales.
  La carpeta se crea al guardar la primera marca.
- **Formato:** JSON en UTF-8, con número de versión del formato:

  ```json
  {
    "version": 1,
    "juegos": {
      "serpiente": [{"marca": 42, "fecha": "2026-12-17"}],
      "buscaminas": [{"marca": 734, "fecha": "2026-12-17"}],
      "bloques": []
    }
  }
  ```

  Cada lista va ordenada de mejor a peor, con 10 elementos como mucho (si la de un juego conocido
  llega desordenada, se ordena al cargar; no es fichero dañado). `fecha` es la fecha local
  `AAAA-MM-DD`. La marca es un entero mayor o igual que 1: puntos o, en el buscaminas, décimas de
  segundo (734 = 73,4 s); una marca de 0 no es récord y no se guarda.
- **Lectura:** una sola vez, al arrancar; después el programa no vuelve a leer el fichero. Si falta,
  tablas vacías sin aviso. Si no es JSON, si no cumple el formato o si su `version` no es 1, se
  considera dañado: se renombra a `records.json.danado-AAAAMMDD-HHMMSS` en la misma carpeta (si ese
  nombre ya existe, se añade `-2`, `-3`…: nunca se sustituye una copia existente), se avisa y se
  sigue con tablas vacías; el primer guardado escribe un fichero nuevo. Si no se puede apartar, o no
  se puede leer (por ejemplo, por permisos), tampoco se sobrescribe: se avisa y la sesión entera
  sigue en memoria, sin escribir el fichero, porque escribirlo sustituiría un contenido que no se ha
  leído; el aviso lo dice claro: «Las marcas de esta sesión no se guardarán». Se vuelve a intentar
  la próxima vez que se abra el programa.
- **Escritura:** cada guardado inserta la marca en las tablas de memoria y escribe todas ellas, sin
  volver a leer el fichero; los juegos que el programa no conoce se escriben tal como se leyeron. Se
  escribe en un fichero temporal de la misma carpeta y se renombra encima (`os.replace`), para que
  un corte no lo deje a medias. Si no se puede escribir, se avisa y se sigue con la tabla en memoria;
  como cada guardado escribe toda la memoria, el siguiente que funcione incluye las marcas que no se
  pudieron escribir antes y siguen entre las 10 mejores de su juego (si otra mejor la ha sacado de
  la tabla, esa marca ya no se escribe). No se eliminan duplicados (dos partidas con la misma marca y la misma
  fecha son dos entradas).
- **Una sola ventana (limitación conocida):** el almacén supone que solo hay un programa abierto. Si
  se abre dos veces a la vez, cada uno escribe sus tablas de memoria y gana el último que guarde: las
  marcas que solo había guardado el otro desaparecen del fichero. Lo mismo pasa con un cambio hecho a
  mano en el fichero con el programa abierto.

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

- **Desarrollo:** WSL2 con Ubuntu 24.04 en el ordenador de Pedro; uv ≥ 0.13.10 y Python 3.14
  gestionado por uv.
- **Pruebas:**
  - Locales: los ganchos de pre-commit (ruff, pyright) y `uv run --frozen pytest`.
  - Integración continua: GitHub Actions en Ubuntu, con las plantillas `base` y `python-uv`
    (`uv sync --frozen`, formato, lint, tipos y tests).
  - Sesiones automáticas: en GitHub Actions (el entorno por defecto del modo automático), **sin red
    para instalar librerías**; usan las dependencias de `uv.lock` instaladas al preparar el entorno.
    Los tests usan `RECREATIVA_RECORDS` para no tocar ningún fichero de récords real.
- **Ejecución:** en la terminal de WSL, con `uv run recreativa`. Más adelante, si se quiere, como orden
  propia con `uv tool install`. El fichero de récords vive fuera del repositorio
  (`~/.local/share/recreativa/`).
- **Repositorio:** `pdromer0/recreativa`, público (no hay secretos: ni red, ni servicios, y los
  récords quedan fuera del repo).
- **Modo de trabajo por defecto:** `automatico`; el hito 1 es el piloto de Menairos en ese modo.
- **Revisores:** la especificación, codex; los PR, claude. **Esfuerzo de los modelos:** `high` como
  máximo en todos los papeles, nunca `xhigh` ni `max`. Módulos `orquestador` y `auto_merge` en
  `piloto`: solo informan en el informe del hito; el modo automático lo ponen en marcha los workflows
  que instala `/preparar-entorno`. Lo demás de `menairos.toml`, con sus valores por defecto.

### Idioma del código

`idioma_codigo = "es"`:

- Nombres (módulos, clases, funciones, variables, constantes), docstrings y comentarios, en español.
- **Sin tildes ni ñ en los identificadores** (`almacen`, `catalogo`, `anadir`); en docstrings,
  comentarios y textos del programa, con ortografía normal.
- **Se quedan en inglés** los nombres que imponen Textual, Python o pytest: métodos y atributos que
  Textual llama por su nombre (`compose`, `render`, `on_mount`, `on_resize`, `action_…`, `BINDINGS`),
  los de Python (`__init__`, `__main__`) y los de pytest (`test_…`, `conftest.py`).

## Coste

- **Construirlo:** cero en dinero. Todas las dependencias son software libre (Textual, MIT;
  pytest-asyncio, Apache-2.0; las de la plantilla, libres) y no hay servicios de pago. El coste real
  es el de las sesiones de los agentes que hacen las tareas.
- **Ejecutarlo:** cero; corre en local, sin red ni servicios.
- **Mantenerlo:** bajo. Las versiones van acotadas por arriba (`<9`, `<2`) y fijadas en `uv.lock`;
  subir Textual de versión mayor o Python a 3.15 es una decisión aparte.

## Riesgos

| Riesgo | Probabilidad | Impacto | Qué se hace |
| --- | --- | --- | --- |
| **El temporizador sigue corriendo bajo la pausa.** Comprobado en Textual 8.2.8: el de una pantalla sigue llamando con una `ModalScreen` encima; la partida y el cronómetro del buscaminas avanzarían en pausa. | Alta si no se trata | Alto | Regla: todo lo que se pone encima de la partida (pausa, confirmación, ayuda, aviso de terminal pequeña) llama a `timer.pause()`, y solo al volver a la partida se llama a `resume()`. Un test con `Pilot` comprueba que el estado no avanza mientras hay algo encima. |
| **Teclas mantenidas.** La terminal no informa de cuándo se suelta una tecla; moverse manteniéndola depende de la autorrepetición. | Segura | Bajo en el hito 1; puede ser alto en marcianos | Se revisa antes de hacer marcianos (hito 2); si no basta, se valora otra capa de pantalla (ADR 0001). |
| **Teclas de Textual que cierran el programa o abren otras pantallas** (`Ctrl+Q`, `Ctrl+C`, `Ctrl+P`, `Tab`). | Alta si no se trata | Medio (perder una partida) | `inherit_bindings=False` en la App y en cada pantalla, y `ENABLE_COMMAND_PALETTE = False`. Tests con `Pilot` que pulsan esas teclas y comprueban que no pasa nada; en la demo, `Ctrl+C` en la terminal real (👁). |
| **Tests de pantalla frágiles por depender del tiempo.** | Media | Medio (fallos intermitentes en la integración continua) | Lo que depende del tiempo se prueba en las reglas con `avanzar(segundos)`; los tests de pantalla usan un reloj manual inyectado (nunca se sustituye `time.monotonic`) y comprueban estados y pantallas, sin esperar a que el temporizador dispare. |
| **Dos ventanas guardan marcas a la vez.** El almacén no relee el fichero antes de guardar (una sola ventana). | Baja (uso de un solo jugador, en ratos cortos) | Bajo (se pierden las marcas que solo guardó una de las ventanas) | Se acepta como limitación conocida («Datos»). La escritura atómica evita que el fichero quede a medias; no se intenta combinar lo de las dos ventanas. |
| **Las sesiones automáticas usan mal la API de Textual** (no pueden leer su documentación). | Media | Medio | El resumen «Textual: lo que usa recreativa» de este documento, `pyright` y los tests con `Pilot`. |
| **El arranque pasa de 2 s.** | Baja (importar Textual tarda unos 0,22 s, medido el 2026-12-17) | Bajo | Se mide en la demo en el ordenador de Pedro; si pasa, se perfila el arranque. |
| **Nombres o aspecto demasiado parecidos a un juego concreto.** | Baja | Alto (restricción del producto) | Nombres y textos propios, fijados en la especificación del hito; se revisan en la demo (👁). |
