# Cambios del hito 2

> Lo que cambia en `docs/producto.md` y `docs/diseno.md` al especificar el hito 2.
> Hasta que se fusiona, manda sobre esos documentos. `menairos spec aprobar` lo fusiona todo o
> nada, y lo fusionado se queda aquí como historial.

<!--
Un cambio por sección «## C<n> · Añadido», «## C<n> · Modificado» o «## C<n> · Quitado»,
numerados desde C1 y sin repetir. Cada uno lleva:

- **Sección:** el documento y el ancla de la sección de destino (`docs/diseno.md#datos`). En un
  añadido es el ancla de su encabezado nuevo, que todavía no existe.
- **Estado:** «propuesto» al escribirlo. «fusionado» lo pone `menairos spec aprobar`, y un
  cambio fusionado ya no se edita: lo que cambie después es otro cambio.
- **Dentro de:** solo en un añadido, y si hace falta: la sección al final de la cual va, con un
  encabezado un nivel más hondo. Sin él, va al final del documento, con «##».
- **Antes:** en un modificado y en un quitado, la sección tal como está ahora, con su
  encabezado, en un bloque de código. Si la sección cambia entretanto, el cambio queda en
  conflicto y no se aprueba hasta que su «Antes» se pone al día.
- **Después:** en un añadido y en un modificado, la sección nueva, con su encabezado, en un
  bloque de código. Un modificado no cambia el nivel del encabezado.

Cada bloque se abre con más acentos graves (o virgulillas) que cualquier bloque de código de la
sección, como los cuatro del ejemplo.

~~~~text
## C1 · Modificado

- **Sección:** `docs/diseno.md#datos`
- **Estado:** propuesto

**Antes:**

````markdown
## Datos

Lo que dice hoy.
````

**Después:**

````markdown
## Datos

Lo que dirá.
````
~~~~
-->

## C1 · Modificado

- **Sección:** `docs/producto.md#usuarios`
- **Estado:** fusionado

**Antes:**

`````markdown
## Usuarios

Un único usuario: **el jugador**, que es el dueño del ordenador y juega en ratos cortos. No hay
cuentas, perfiles ni nombres: los récords son anónimos y se guardan por juego.

Necesita:

- Pasar de abrir el programa a estar jugando en unos segundos, sin conexión.
- Controles coherentes: las teclas comunes (moverse, pausar, reiniciar y salir) son iguales en todos
  los juegos, y cada juego añade solo las que necesita; poder consultarlas sin salir del juego.
- Que sus mejores marcas queden guardadas y juntas, y saber al acabar si ha entrado entre ellas.
`````

**Después:**

`````markdown
## Usuarios

Un único usuario: **el jugador**, que es el dueño del ordenador y juega en ratos cortos. No hay
cuentas, perfiles ni nombres: los récords son anónimos y se guardan por juego.

Necesita:

- Pasar de abrir la web en su navegador a estar jugando en unos segundos, sin conexión a internet.
- Controles coherentes: las teclas comunes (moverse, pausar, reiniciar, salir al menú, ayuda y
  silenciar) son iguales en todos los juegos, y cada juego añade solo las que necesita; poder
  consultarlas sin salir del juego. En Desminado, además, el ratón.
- Que sus mejores marcas queden guardadas y juntas, y saber al acabar si ha entrado entre ellas.
- Poder quitar el sonido cuando no conviene, y que se quede quitado la próxima vez.
`````

## C2 · Modificado

- **Sección:** `docs/producto.md#casos-de-uso`
- **Estado:** fusionado

**Antes:**

`````markdown
## Casos de uso

Reglas comunes:

- **Marca de cada juego.** Es la puntuación al acabar la partida, salvo en el buscaminas, donde es el
  tiempo en ganar (menor es mejor) y solo cuenta si se gana.
- **Récords.** Cada juego guarda sus 10 mejores marcas, cada una con su fecha. En un empate va
  delante la marca más antigua (la que entró antes); por eso igualar la décima marca no entra en la tabla. Una marca de 0
  (por ejemplo, una serpiente que no come) se muestra al acabar, pero no es récord.
- **Partidas que no cuentan.** Si se sale o se reinicia a mitad de partida, esa partida no cuenta y no
  guarda marca.
- **Configuración fija.** Cada juego se juega siempre con la misma configuración: no hay elección de
  dificultad ni de teclas.

Casos:

- **CU-01 · Elegir un juego.** El jugador abre el programa y elige un juego en el menú principal;
  empieza una partida nueva de ese juego.
- **CU-02 · Ver las teclas.** El jugador consulta las teclas de un juego (las comunes y las suyas)
  antes de jugar o desde la pausa; al cerrar la ayuda vuelve a donde estaba.
- **CU-03 · Jugar una partida.** El jugador juega con las teclas comunes y las propias del juego, y
  ve en pantalla su marca en curso (puntuación o tiempo).
- **CU-04 · Pausar y reanudar.** El jugador pausa la partida, que queda congelada (el tiempo tampoco
  corre), y la reanuda donde la dejó. Durante la pausa el tablero queda tapado, en todos los juegos,
  para que no se pueda pensar la jugada con el tiempo parado.
- **CU-05 · Reiniciar.** El jugador reinicia a mitad de partida y empieza una nueva del mismo juego;
  la partida abandonada no cuenta y no guarda marca.
- **CU-06 · Salir al menú.** El jugador sale a mitad de partida y vuelve al menú principal; la partida
  abandonada no cuenta y no guarda marca.
- **CU-07 · Acabar una partida.** Al acabar la partida, el jugador ve su marca y si entra entre las 10
  mejores y en qué puesto (en el buscaminas, si pierde, ve que la partida no tiene marca); después
  elige volver a jugar o ir al menú.
- **CU-08 · Ver los récords.** Desde el menú, el jugador ve, para cada juego, sus 10 mejores marcas
  con su fecha, en orden.
- **CU-09 · Salir del programa.** Desde el menú principal, el jugador cierra el programa; los récords
  ya guardados se conservan para la próxima vez.
`````

**Después:**

`````markdown
## Casos de uso

Reglas comunes:

- **Marca de cada juego.** Es la puntuación al acabar la partida (mayor es mejor), salvo en
  Desminado, donde es el tiempo en ganar (menor es mejor) y solo cuenta si se gana. Marcianos no se
  gana: su marca son los puntos.
- **Récords.** Cada juego guarda sus 10 mejores marcas, cada una con su fecha. En un empate va
  delante la marca más antigua (la que entró antes); por eso igualar la décima marca no entra en la
  tabla. Una marca de 0 (por ejemplo, una víbora que no come) se muestra al acabar, pero no es
  récord y no se guarda.
- **Partidas que no cuentan.** Si se sale, se reinicia o se cierra la pestaña a mitad de partida,
  esa partida no cuenta y no guarda marca.
- **Configuración fija.** Cada juego se juega siempre con la misma configuración: no hay elección de
  dificultad ni de teclas.

Casos:

- **CU-01 · Elegir un juego.** El jugador abre en su navegador la dirección local de recreativa y
  elige un juego en el menú principal; empieza una partida nueva de ese juego.
- **CU-02 · Ver las teclas.** El jugador consulta las teclas de un juego (las comunes y las suyas, y
  en Desminado también el ratón) antes de jugar o desde la pausa; al cerrar la ayuda vuelve a donde
  estaba.
- **CU-03 · Jugar una partida.** El jugador juega con las teclas comunes y las propias del juego (en
  Desminado, también con el ratón: clic izquierdo descubre y clic derecho pone o quita la bandera), y
  ve en pantalla su marca en curso (puntuación, o tiempo y minas que faltan).
- **CU-04 · Pausar y reanudar.** El jugador pausa la partida, que queda congelada (el tiempo tampoco
  corre), y la reanuda donde la dejó. Durante la pausa el tablero queda tapado, en todos los juegos,
  para que no se pueda pensar la jugada con el tiempo parado. La partida también se pausa sola si la
  ventana pierde el foco o se queda pequeña, y sigue en pausa hasta que el jugador la reanuda.
- **CU-05 · Reiniciar.** El jugador reinicia a mitad de partida y empieza una nueva del mismo juego;
  la partida abandonada no cuenta y no guarda marca.
- **CU-06 · Salir al menú.** El jugador sale a mitad de partida y vuelve al menú principal; la partida
  abandonada no cuenta y no guarda marca.
- **CU-07 · Acabar una partida.** Al acabar la partida, el jugador ve su marca y si entra entre las 10
  mejores y en qué puesto (en Desminado, si pierde, ve que la partida no tiene marca); si la marca no
  se ha podido guardar, lo ve avisado y puede seguir jugando. Después elige volver a jugar o ir al
  menú.
- **CU-08 · Ver los récords.** Desde el menú, el jugador ve, para cada juego, sus 10 mejores marcas
  con su fecha, en orden.
- **CU-09 · Dejar de jugar.** El jugador cierra la pestaña: la web no tiene opción «Salir». Los
  récords ya guardados se conservan para la próxima vez, también si se reinicia el servidor.
- **CU-10 · Silenciar el sonido.** El jugador pulsa `V` en cualquier pantalla para quitar el sonido,
  y otra vez para devolverlo; el navegador lo recuerda la próxima vez que abre la web.
`````

## C3 · Modificado

- **Sección:** `docs/producto.md#alcance`
- **Estado:** fusionado

**Antes:**

`````markdown
## Alcance

Entra:

- **Menú principal** para elegir juego, ver los récords, ver las teclas y salir del programa
  (CU-01, CU-02, CU-08, CU-09).
- **Juegos**: serpiente, buscaminas y bloques que caen; más adelante, marcianos. Se reparten por
  hitos en `hitos.md`.
- **Partida**: jugar, pausar con el tablero tapado, reanudar, reiniciar, salir al menú y pantalla de
  fin con la marca y su puesto (CU-03 a CU-07).
- **Récords**: las 10 mejores marcas de cada juego con su fecha, guardadas entre sesiones.
- **Ayuda de teclas** de cada juego (comunes y propias), antes de jugar y desde la pausa.
- **Solo teclado**, también en el buscaminas (cursor con flechas, una tecla para descubrir y otra
  para marcar).

Queda fuera:

- **Elegir dificultad, iniciales al batir un récord, ratón en el buscaminas y sonido.** Motivo:
  posibles mejoras para más adelante; en el piloto añaden pantallas, entradas y pruebas, y el sonido
  suele dar problemas en WSL.
- **Perfiles de jugador, cambiar teclas y estadísticas.** Motivo: no hacen falta para un único
  jugador y añaden configuración que guardar y probar; cambiar teclas, además, choca con los
  controles coherentes.
- **Juego en línea, multijugador y cualquier conexión.** Motivo: el producto es local y sin red.
- **Distribución pública (instaladores, tiendas).** Motivo: es para uso personal.
`````

**Después:**

`````markdown
## Alcance

Entra:

- **Web local:** recreativa se abre en el navegador del ordenador del jugador, con aspecto de mueble
  de recreativa; el servidor corre en ese mismo ordenador.
- **Menú principal** para elegir juego, ver los récords y ver las teclas (CU-01, CU-02, CU-08). No
  tiene «Salir»: se cierra la pestaña (CU-09).
- **Juegos:** Víbora (serpiente), Desminado (buscaminas), Derrumbe (bloques que caen) y Marcianos.
  Los tres primeros conservan las reglas del hito 1.
- **Partida:** jugar, pausar con el tablero tapado, reanudar, reiniciar, salir al menú y ventana de
  fin con la marca y su puesto (CU-03 a CU-07); pausa sola al perder el foco o con la ventana
  pequeña.
- **Récords:** las 10 mejores marcas de cada juego con su fecha, guardadas en el servidor entre
  sesiones. Empiezan de cero: no se pasan los de la terminal.
- **Ayuda de teclas** de cada juego (comunes y propias), antes de jugar y desde la pausa.
- **Controles:** todo con teclado; en Desminado, también con ratón.
- **Sonido:** efectos cortos, sin música, que se quitan y se devuelven con `V` (CU-10).
- **La versión de terminal del hito 1 se conserva tal como está:** sigue funcionando y sus tests
  siguen pasando, pero no recibe Marcianos, ratón ni sonido, y sus récords van aparte.

Queda fuera:

- **Elegir dificultad e iniciales al batir un récord.** Motivo: posibles mejoras para más adelante;
  añaden pantallas, entradas y pruebas, y la dificultad obligaría a separar los récords.
- **Perfiles de jugador, cambiar teclas y estadísticas.** Motivo: no hacen falta para un único
  jugador y añaden configuración que guardar y probar; cambiar teclas, además, choca con los
  controles coherentes.
- **Móvil, tableta y pantallas táctiles.** Motivo: se juega con teclado en un ordenador, y el mueble
  pide una ventana de 640 × 540 como mínimo.
- **Ratón fuera de Desminado y música.** Motivo: el resto de los juegos se juega con teclado, y el
  sonido son solo efectos cortos.
- **Juego en línea, multijugador y publicación en internet.** Motivo: el producto es local; el
  servidor solo escucha en el propio ordenador.
- **Distribución pública (instaladores, tiendas).** Motivo: es para uso personal.
`````

## C4 · Modificado

- **Sección:** `docs/producto.md#restricciones`
- **Estado:** fusionado

**Antes:**

`````markdown
## Restricciones

- **Plataforma:** solo Linux, incluido WSL.
- **Coste:** cero; sin servicios ni dependencias de pago.
- **Red:** ninguna en ejecución; el programa funciona sin conexión.
- **Idioma:** los textos del programa van en español.
- **Juegos originales:** nombres, gráficos y textos propios. Se toman géneros, nunca el nombre, el
  aspecto ni los niveles de un juego concreto, ni marcas registradas.
- **Datos:** solo los récords, en un fichero local que vive fuera del repositorio (la ruta se fija en
  la fase 5 de la especificación, Arquitectura y datos).
- **Licencias:** las dependencias, libres y compatibles entre sí.
- **Piloto en modo automático:** la lógica de cada juego y la de los récords se prueban sin pantalla,
  con tests que ejecuta el agente; lo visual se comprueba a ojo en la demo.
`````

**Después:**

`````markdown
## Restricciones

- **Plataforma:** el servidor, en Linux, incluido WSL; el navegador, en el mismo ordenador (en el de
  Pedro, el de Windows contra el servidor de WSL). Navegadores: Chrome y Edge de escritorio
  actuales.
- **Tamaño de la ventana:** 640 × 540 como mínimo; por debajo, la web lo avisa y pausa la partida.
- **Coste:** cero; sin servicios ni dependencias de pago.
- **Red:** ninguna conexión a internet en ejecución: el código, la fuente y las imágenes los sirve el
  propio servidor. El servidor solo escucha en el propio ordenador y rechaza las peticiones que
  vengan de otras webs. Sin usuarios ni claves.
- **Idioma:** los textos de la web van en español.
- **Juegos originales:** nombres, gráficos, sonidos y textos propios. Se toman géneros, nunca el
  nombre, el aspecto ni los niveles de un juego concreto, ni marcas registradas. Las imágenes del
  mueble y de los fondos las aporta Pedro, con permiso para usarlas en el repositorio público.
- **Datos:** solo los récords, en una base de datos local que vive fuera del repositorio (la ruta se
  fija en «Datos» de `diseno.md`), y en el navegador, si el sonido está quitado.
- **Licencias:** las dependencias y la fuente, libres y compatibles entre sí.
- **Modo automático:** la lógica de cada juego, la de los récords y la API se prueban sin pantalla,
  con tests que ejecuta el agente; el parecido con las imágenes, los controles y si se juega con
  gusto los juzga Pedro en una parada tras cada juego, y el sonido, en la tarea de sonido, antes de
  fusionarla (lo confirma al validar el hito).
`````

## C5 · Modificado

- **Sección:** `docs/producto.md#criterios-de-éxito`
- **Estado:** fusionado

**Antes:**

`````markdown
## Criterios de éxito

- **Arranque:** de lanzar el programa a ver el menú, menos de 2 s, medido en el ordenador de Pedro
  (no en la integración continua).
- **Rapidez:** de abrir el programa a estar jugando, 3 teclas o menos.
- **Sin red:** funciona igual con la red desactivada.
- **Récords persistentes:** se conservan al cerrar y reabrir el programa.
- **Fichero de récords ausente:** el programa arranca con la tabla vacía, sin avisar.
- **Fichero de récords dañado:** el programa no lo sobrescribe; lo aparta con otro nombre, avisa y
  arranca con la tabla vacía.
- **Tests:** las reglas de cada juego y de la tabla de récords tienen tests automáticos que pasan en
  la integración continua.
- **Uso real (criterio de producto, no de hito):** en las dos semanas siguientes a acabar el hito 1,
  Pedro usa recreativa en lugar de los juegos web. Lo valora él después; no es condición para cerrar
  el hito 1.
`````

**Después:**

`````markdown
## Criterios de éxito

- **Rapidez:** de abrir la web a estar jugando, 3 teclas o menos.
- **Sin internet:** funciona igual con internet desactivado.
- **Controles:** los cuatro juegos se juegan enteros con teclado; Desminado, también con ratón.
- **Récords persistentes:** se conservan al cerrar la pestaña y al reiniciar el servidor.
- **Base de récords ausente:** la web arranca con las tablas vacías, sin avisar.
- **Base de récords dañada:** no se sobrescribe; se aparta con otro nombre, se avisa y se arranca
  con las tablas vacías.
- **Sin poder guardar:** se avisa y se puede seguir jugando.
- **Tests:** las reglas de cada juego, la tabla de récords y la API tienen tests automáticos que
  pasan en la integración continua; los de la terminal del hito 1 siguen pasando.
- **Juicio de Pedro:** el parecido con sus imágenes, los controles y que cada juego se juega con
  gusto, en la parada que sigue a cada juego; el sonido, en la tarea de sonido, antes de fusionarla,
  y lo confirma al validar el hito.
- **Terminal (hito 1):** sigue cumpliendo los criterios con que se cerró el hito 1 (arranque en menos
  de 2 s, 3 teclas o menos hasta jugar, récords en su fichero).
`````

## C6 · Modificado

- **Sección:** `docs/diseno.md#stack`
- **Estado:** fusionado

**Antes:**

`````markdown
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
`````

**Después:**

`````markdown
## Stack

Decisiones y alternativas en [ADR 0001](decisiones/0001-python-textual-en-terminal.md) (la terminal)
y [ADR 0002](decisiones/0002-web-react-router-y-starlette.md) (la web).

- **Plantillas de stack:** `base`, `python-uv` y `typescript-node`.
- **Web (front):** TypeScript con React 19 y React Router 8 en modo SPA (`ssr: false`): se construye
  a una web estática, sin servidor de Node. Herramientas de la plantilla `typescript-node`: Node 26,
  npm, TypeScript 7, Biome, Vite, Vitest y Playwright.
- **Back:** Python 3.14 con uv; Starlette servido con uvicorn; SQLite con el módulo `sqlite3` de la
  biblioteca estándar.
- **Terminal (hito 1, congelada):** Python 3.14 con Textual (≥ 8.2.8, < 9), en dos capas (reglas en
  Python puro y pantalla aparte).
- **Las reglas de cada juego de la web van en TypeScript puro**, sin React ni API del navegador, igual
  que las de la terminal van sin Textual: cambiar de framework obliga a rehacer solo las páginas.

### Dependencias

Todas entran en un PR de Pedro del hito 0, antes de la primera tarea, fijadas en `package-lock.json`
y en `uv.lock`: las sesiones automáticas no tienen red para instalar nada, y **ninguna tarea del hito
2 añade dependencias**. Ese PR amplía también la lista de `tests/test_dependencias.py`.

Consultadas el **2026-12-23** en el registro de npm (`https://registry.npmjs.org/NOMBRE`) y en PyPI
(`https://pypi.org/pypi/NOMBRE/json`). Cada versión es la última publicada hasta el 2026-12-16, para
cumplir los 7 días que exige el `.npmrc` de la plantilla (`min-release-age=7`); entre paréntesis, la
fecha de publicación.

npm, de ejecución (`dependencies`, versión exacta):

| Paquete | Versión | Licencia | Para qué |
| --- | --- | --- | --- |
| `react` | 19.3.1 (2026-10-14) | MIT | Componentes |
| `react-dom` | 19.3.1 (2026-10-14) | MIT | Pintar en el navegador |
| `react-router` | 8.5.4 (2026-12-09) | MIT | Rutas de la SPA |
| `@react-router/node` | 8.5.4 (2026-12-09) | MIT | Lo usa la construcción del modo SPA, aunque no haya servidor de Node |
| `@fontsource/press-start-2p` | 5.3.1 (2026-12-06) | OFL-1.1 | Fuente pixel Press Start 2P, servida desde la propia web |

npm, de desarrollo (`devDependencies`, versión exacta), además de las de la plantilla
(`@biomejs/biome` 2.6.11, `@playwright/test` 1.66.0, `@types/node` 26.6.12, `typescript` 7.0.2,
`vite` 8.4.2 y `vitest` 5.1.2):

| Paquete | Versión | Licencia | Para qué |
| --- | --- | --- | --- |
| `@react-router/dev` | 8.5.4 (2026-12-09) | MIT | Plugin de Vite y orden `react-router build` |
| `@types/react` | 19.3.4 (2026-12-14) | MIT | Tipos de React |
| `@types/react-dom` | 19.3.0 (2026-09-09) | MIT | Tipos de React DOM |
| `jsdom` | 31.3.0 (2026-12-13) | MIT | DOM para los tests de Vitest que pintan React (admite Node ≥ 26) |
| `@testing-library/react` | 16.3.3 (2026-08-27) | MIT | Pintar y consultar componentes en los tests |
| `@testing-library/dom` | 10.4.2 (2026-09-13) | MIT | La pide `@testing-library/react` |
| `@testing-library/user-event` | 14.6.15 (2026-12-10) | MIT | Teclas y clics en los tests de componentes |

PyPI (en `pyproject.toml`, con la versión exacta en `uv.lock`):

| Paquete | Requisito | Versión | Licencia | Para qué |
| --- | --- | --- | --- | --- |
| `starlette` | `>=1.10.0,<2` | 1.10.0 (2026-10-24) | BSD-3-Clause | API y ficheros de la web |
| `uvicorn` | `>=0.57.0,<1` | 0.57.0 (2026-12-14) | BSD-3-Clause | Servidor HTTP (sin el extra `standard`) |
| `httpx` (desarrollo) | `>=0.29.0,<1` | 0.29.0 (2026-11-26) | BSD-3-Clause | La pide el `TestClient` de Starlette |
| `textual` | `>=8.2.8,<9` | sin cambios | MIT | Terminal (hito 1) |

Las de desarrollo de la plantilla `python-uv` y `pytest-asyncio` siguen igual. Compatibilidad: React
Router 8.5.4 pide Node ≥ 22.22.0 y admite Vite 7 u 8 y TypeScript 5 a 7; Starlette, uvicorn y httpx
declaran Python 3.14 en PyPI.

- **Herramientas:** front con Biome (formato y lint), `tsc` (tipos), Vitest (tests de reglas y
  componentes) y Playwright (navegador, solo *headless shell* de Chromium); back y terminal con ruff,
  pyright y pytest. Sin snapshots visuales: lo visual lo juzga Pedro.
- **Limitación conocida (terminal):** en la terminal no se sabe cuándo se suelta una tecla. No afecta
  a la web, donde el navegador avisa al soltarla (`keyup`); por eso Marcianos solo existe en la web.
`````

## C7 · Modificado

- **Sección:** `docs/diseno.md#coste`
- **Estado:** fusionado

**Antes:**

`````markdown
## Coste

- **Construirlo:** cero en dinero. Todas las dependencias son software libre (Textual, MIT;
  pytest-asyncio, Apache-2.0; las de la plantilla, libres) y no hay servicios de pago. El coste real
  es el de las sesiones de los agentes que hacen las tareas.
- **Ejecutarlo:** cero; corre en local, sin red ni servicios.
- **Mantenerlo:** bajo. Las versiones van acotadas por arriba (`<9`, `<2`) y fijadas en `uv.lock`;
  subir Textual de versión mayor o Python a 3.15 es una decisión aparte.
`````

**Después:**

`````markdown
## Coste

- **Construirlo:** cero en dinero. Todas las dependencias son software libre (React, React Router,
  jsdom y Testing Library, MIT; Starlette, uvicorn y httpx, BSD-3-Clause; Textual, MIT;
  pytest-asyncio, Apache-2.0; las de las plantillas, libres) y la fuente Press Start 2P es OFL-1.1.
  Las imágenes las aporta Pedro. No hay servicios de pago. El coste real es el de las sesiones de los
  agentes que hacen las tareas.
- **Ejecutarlo:** cero; corre en local, sin red ni servicios.
- **Mantenerlo:** bajo a medio. Las versiones van fijadas en `package-lock.json` y `uv.lock`, y las de
  PyPI acotadas por arriba. React Router publica a menudo: subirlo, como subir de versión mayor
  cualquier dependencia o Python a 3.15, es una decisión aparte, con su PR de Pedro.
`````

## C8 · Modificado

- **Sección:** `docs/diseno.md#arquitectura`
- **Estado:** fusionado

**Antes:**

`````markdown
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
`````

**Después:**

`````markdown
## Arquitectura

recreativa tiene dos programas en el mismo repositorio, que no comparten datos:

- **La web** (desde el hito 2), que es el producto: un servidor local en Python sirve, en un mismo
  puerto y solo en `127.0.0.1`, la web ya construida y la API de récords. Los juegos corren enteros
  en el navegador, en TypeScript.
- **La terminal** (hito 1), congelada: no cambia, sigue arrancando con `uv run recreativa` y sus tests
  siguen pasando. Se describe al final de esta sección.

### Web

```text
 navegador ──────────────────────────────────────────┐        servidor (Linux o WSL, 127.0.0.1)
 │ páginas (React Router, SPA): Menú · Juego · Récords│        ┌──────────────────────────────┐
 │   Juego = mueble + pantalla (lienzo 320×240)       │  HTTP  │ /api/records ─► almacén ─────┼─► records.sqlite3
 │           + superpuestas                           │ ─────► │                              │   (fuera del repo)
 │ motor de partida: estados, bucle, teclas, foco     │ ◄───── │ /… ─► web construida         │
 │ reglas puras de los cuatro juegos                  │        │   (build/client)             │
 │ dibujo · sonido (Web Audio) · cliente de la API    │        └──────────────────────────────┘
 └────────────────────────────────────────────────────┘
```

- **Reglas** (TypeScript puro): cada juego, sin React ni API del navegador, sin leer el reloj ni usar
  el azar por su cuenta (reciben el tiempo que pasa y una semilla), así que sus tests son
  deterministas.
- **Motor de partida:** traduce teclas y clics en acciones, hace avanzar el tiempo con un bucle por
  fotograma y un reloj que se inyecta, lleva la tabla de estados de la partida (en marcha, detenida,
  terminada; en `specs/hito-2.md`), pausa al perder el foco o con la ventana pequeña, y lanza los
  sonidos.
- **Páginas:** menú, juego y récords, dentro del mueble. El juego se dibuja en un lienzo de 320 × 240
  que se escala entero en el hueco de la pantalla del mueble.
- **Back:** solo guarda récords. Sabe qué juegos hay y en qué sentido se compara su marca, pero nada
  de sus reglas.
- **Una orden arranca todo:** `uv run recreativa-web` arranca el servidor en `http://localhost:8765`
  (otro puerto con `RECREATIVA_PUERTO`) y sirve lo que deja `npm run build` en `build/client`. Sin la
  web construida, no arranca y dice cómo construirla. Con el puerto ocupado, no arranca y lo dice.

### Flujo de la web y teclas

- **Menú.** Flechas `↑` y `↓` y `Enter` para elegir, y también `Tab`, `Mayús+Tab` y `Enter`, con el
  foco visible. Opciones: los cuatro juegos y «Récords». `?` abre la ayuda del juego señalado. Sin
  «Salir»: se cierra la pestaña.
- **Teclas comunes en la partida:** flechas (moverse), `P` (pausar y reanudar), `R` (reiniciar),
  `Esc` (salir al menú), `?` (ayuda) y `V` (quitar o devolver el sonido; también en el menú y en
  «Récords»). **Desminado:** `Espacio` descubre y `M` marca; con el ratón, clic izquierdo descubre y
  clic derecho pone o quita la bandera. **Derrumbe:** `↑` gira y `Espacio` deja caer la pieza.
  **Marcianos:** `←` y `→` mueven la nave mientras se mantienen y `Espacio` dispara. **Víbora:**
  ninguna propia.
- **Partida detenida.** Siempre que hay algo encima de la partida (pausa, confirmación, ayuda o aviso
  de ventana pequeña), el juego no recibe tiempo ni acciones y el tablero está tapado.
- **Pausa** (`P`): `P` otra vez reanuda. **Confirmación** (`R` o `Esc` con una partida en curso,
  también desde la pausa): `S` es «sí»; `N` o `Esc`, «no». **Ayuda** (`?`): pausa la partida y abre
  la ayuda; al cerrarla queda en la pausa. Igual que en el hito 1.
- **Foco perdido** (otra pestaña u otra ventana): la partida se pausa y sigue en pausa hasta pulsar
  `P`.
- **Ventana pequeña** (menos de 640 de ancho o de 540 de alto): aviso «Agranda la ventana» encima de
  la pausa; con el aviso no responde ninguna tecla. Al agrandarla, se retira el aviso y queda la
  pausa hasta pulsar `P`.
- **Récords:** un juego por página; `←` y `→` cambian de juego; `Esc` vuelve al menú.
- **Fin de partida:** dice si se ha ganado o ha terminado, la marca y, si entra entre las 10
  mejores, su puesto. `R` vuelve a jugar y `Esc` va al menú, sin confirmación. En Desminado no tapa
  el tablero, para que se vean las minas.
- **Teclas del navegador.** Las teclas que usa la web no hacen lo suyo en el navegador (las flechas y
  `Espacio` no desplazan la página). Los atajos del navegador (cerrar o recargar la pestaña) sí
  funcionan: recargar o cerrar a mitad de partida la abandona, y no cuenta.
- **El mueble reacciona** a las teclas: las flechas inclinan el joystick; el botón rojo es la acción
  principal (disparar, girar, descubrir), el amarillo la segunda (soltar, bandera) y el azul la
  pausa. Es solo visual.
- **Sonido:** suena desde la primera tecla o clic sin el aviso de ventana pequeña (antes, el navegador no deja).

### Lo que usa la web: resumen de las API

Resumen para las sesiones automáticas, que casi no tienen red. Consultado el 2026-12-23 sobre las
versiones de «Stack»; los enlaces son la fuente.

**React Router 8.5.4 en modo SPA** — <https://reactrouter.com/how-to/spa>

- `ssr: false` en `react-router.config.ts` (tipo `Config` de `@react-router/dev/config`) quita el
  servidor. `react-router build` deja la web en `build/client`, con un `index.html` que vale para
  cualquier ruta: el servidor lo devuelve para toda ruta que no sea un fichero ni `/api/…`.
- La ruta raíz se pinta **al construir**, en Node: nada de `window`, `document`, `localStorage` ni Web
  Audio durante el primer render; van en efectos (`useEffect`) o en manejadores de eventos. La ruta
  raíz puede exportar `HydrateFallback`, lo que se ve mientras carga.
- En modo SPA no hay `loader` salvo en la raíz; los datos de una página se piden en el navegador
  (`clientLoader`, o desde el componente).
- Hace falta `@react-router/node` aunque no haya servidor de Node.

**React 19.3.1** — <https://react.dev/reference/react/useEffect> y
<https://react.dev/reference/react/StrictMode>

- `useEffect(() => { …; return limpiar; }, [deps])` para suscribirse a `keydown`, `keyup`, `blur`,
  `visibilitychange` y `resize`, y quitar la suscripción al desmontar.
- En desarrollo, `StrictMode` monta, desmonta y vuelve a montar cada componente una vez más: los
  efectos tienen que poder ejecutarse dos veces sin dejar dos suscripciones ni dos bucles.

**El navegador** — <https://developer.mozilla.org/>

- Teclado: `KeyboardEvent.key` (`"ArrowUp"`, `"ArrowDown"`, `"ArrowLeft"`, `"ArrowRight"`, `" "`,
  `"Enter"`, `"Escape"`, `"?"`, y la letra en minúscula o mayúscula: `"p"` o `"P"`).
  `KeyboardEvent.repeat` es `true` en la autorrepetición de una tecla mantenida; `keyup` dice cuándo
  se suelta. `preventDefault()` impide que la tecla desplace la página.
- Foco: `blur` y `focus` en `window`, y `visibilitychange` con `document.hidden`.
- Tamaño: `resize` en `window`, con `innerWidth` e `innerHeight`.
- Bucle: `requestAnimationFrame(cb)` llama a `cb(tiempo)` una vez por fotograma; se para en una
  pestaña oculta.
- Lienzo: `getContext("2d")` con `imageSmoothingEnabled = false`, y `image-rendering: pixelated` en
  el CSS del lienzo, para escalar sin emborronar.
- Ratón: `pointerdown` o `mousedown` con `button` 0 (izquierdo) o 2 (derecho); `contextmenu` con
  `preventDefault()` quita el menú del clic derecho sobre el tablero.
- Sonido: `AudioContext` nace `suspended` hasta un gesto del usuario; `resume()` dentro de un
  manejador de tecla o clic. Efectos con `OscillatorNode`, `GainNode` y un `AudioBuffer` de ruido.
- `localStorage` guarda si el sonido está quitado; `matchMedia("(prefers-reduced-motion: reduce)")`
  dice si hay que quitar el parpadeo.

**Tests del front** — <https://vitest.dev/>, <https://testing-library.com/docs/react-testing-library/intro/>
y <https://playwright.dev/docs/api/class-page>

- Vitest: las reglas, en el entorno de Node; los componentes, en jsdom (comentario
  `// @vitest-environment jsdom` al principio del fichero). jsdom **no tiene lienzo 2D**
  (`getContext` devuelve `null`) **ni Web Audio**: el dibujo se prueba con un contexto falso que
  apunta lo que se pinta, y el sonido con un doble de `AudioContext`.
- Testing Library: `render(<Componente />)`, `screen.getByRole(…)` y `userEvent.setup()` con
  `await user.keyboard("{ArrowUp}")` o `await user.click(…)`.
- Playwright (`web/e2e/`): la configuración de la plantilla construye la web y la sirve con
  `vite preview` en `127.0.0.1:4173`, **sin el back**: los tests de navegador responden a `/api/…` con
  `page.route("**/api/**", …)` y las respuestas de los ejemplos de `contrato/`. `page.keyboard.press/down/up`, `page.mouse.click(x, y, { button:
  "right" })`, `page.setViewportSize(…)` y `page.emulateMedia({ reducedMotion: "reduce" })`. Las
  capturas del informe, con `captura(page, nombre)` de `web/e2e/captura.ts`.

**Starlette 1.10.0 y uvicorn 0.57.0** — <https://starlette.dev/> y <https://uvicorn.dev/>

- `Starlette(routes=[…], middleware=[…], lifespan=…)`; `Route(ruta, función, methods=[…])` y
  `Mount(ruta, app=…)`. En la función: `request.path_params`, `request.headers` (sin distinguir
  mayúsculas) y `await request.json()`. Respuestas: `JSONResponse(contenido, status_code=…)` y
  `FileResponse(ruta)`; ficheros: `StaticFiles(directory=…)`.
- `TrustedHostMiddleware(allowed_hosts=[…])` rechaza otra cabecera `Host`.
- `uvicorn.run(app, host="127.0.0.1", port=8765)` arranca el servidor.
- Tests: `TestClient(app, base_url="http://127.0.0.1:8765")` (con httpx). Su `Host` por defecto es
  `testserver`, que el servidor rechaza: los tests dan siempre `base_url`. Como gestor de contexto
  (`with TestClient(app) as cliente:`) ejecuta el `lifespan`.

**SQLite** — <https://docs.python.org/3.14/library/sqlite3.html>

- `sqlite3.connect(ruta)` crea el fichero si no existe; un fichero que no es una base de datos da
  `sqlite3.DatabaseError` al primer acceso. `PRAGMA integrity_check` devuelve `ok` si está sana y
  `PRAGMA user_version` lee o fija la versión del formato.
- `with conexion:` confirma la transacción al salir o la deshace si hay una excepción; no cierra la
  conexión.

### Terminal (hito 1)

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

#### Flujo de pantallas y teclas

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

#### Textual: lo que usa recreativa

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
`````

## C9 · Modificado

- **Sección:** `docs/diseno.md#catálogo-catalogopy`
- **Estado:** fusionado

**Antes:**

`````markdown
### Catálogo (`catalogo.py`)

- **Qué hace:** la lista de juegos: identificador, nombre que se muestra, cómo se crea, sentido de la
  marca y sus teclas propias.
- **Qué expone:** la lista ordenada, de la que salen el menú, los récords y la ayuda. Añadir
  marcianos en el hito 2 es añadir un módulo de reglas y una entrada aquí.
- **De qué depende:** las reglas de cada juego.
`````

**Después:**

`````markdown
### Catálogo (`catalogo.py`)

- **Qué hace:** la lista de juegos de la terminal: identificador, nombre que se muestra, cómo se
  crea, sentido de la marca y sus teclas propias.
- **Qué expone:** la lista ordenada, de la que salen el menú, los récords y la ayuda. La terminal
  queda congelada con sus tres juegos: Marcianos solo existe en la web.
- **De qué depende:** las reglas de cada juego.
`````

## C10 · Añadido

- **Sección:** `docs/diseno.md#web-y-back-dónde-está-cada-cosa`
- **Estado:** fusionado
- **Dentro de:** `docs/diseno.md#componentes`

**Después:**

`````markdown
### Web y back: dónde está cada cosa

Lo de arriba es la terminal (hito 1, congelada). La web va en `web/` (TypeScript) y el back en un
paquete propio dentro de `src/recreativa/` (Python), que no toca nada de la terminal. Las reglas de
los juegos de la web van en una carpeta propia del front que no importa React, React Router ni API
del navegador; un test lo comprueba, como `tests/test_capas.py` en la terminal. Los nombres de
juego compartidos por el front, el back y la base de datos son `serpiente` (Víbora), `buscaminas`
(Desminado), `bloques` (Derrumbe) y `marcianos` (Marcianos).
`````

## C11 · Añadido

- **Sección:** `docs/diseno.md#web--reglas-de-los-juegos`
- **Estado:** fusionado
- **Dentro de:** `docs/diseno.md#componentes`

**Después:**

`````markdown
### Web · Reglas de los juegos

- **Qué hace:** el estado y las reglas de Víbora, Desminado, Derrumbe y Marcianos, sin pantalla. Las
  de los tres primeros son las del hito 1 (sus criterios de T-05, T-06 y T-07 y «Decisiones de
  Pedro» de `specs/hito-1.md`), con los mismos casos de prueba; no hace falta que una semilla dé la
  misma partida que en Python.
- **Qué expone:** una interfaz común a los cuatro: se crea con una **semilla**; recibe **acciones
  lógicas** (las flechas y las propias: descubrir, marcar, girar, soltar, disparar), no teclas, y
  Marcianos recibe además qué flechas están mantenidas; **avanzar(segundos)** hace pasar el tiempo;
  da una **escena** neutra (qué hay y dónde, no cómo se dibuja: una cuadrícula en Víbora, Desminado
  y Derrumbe, y objetos con su posición en el lienzo en Marcianos), el **marcador**, si ha
  **terminado**, si se ha **ganado** y la **marca**; y los **sucesos** de cada paso (comer, girar,
  línea completa, disparo, explosión, mina, bandera…), de los que salen los sonidos.
- **De qué depende:** de nada más que TypeScript.
`````

## C12 · Añadido

- **Sección:** `docs/diseno.md#web--motor-de-partida`
- **Estado:** fusionado
- **Dentro de:** `docs/diseno.md#componentes`

**Después:**

`````markdown
### Web · Motor de partida

- **Qué hace:** lleva una partida: traduce teclas y clics en acciones del juego, hace avanzar el
  tiempo una vez por fotograma con el tiempo transcurrido según un **reloj inyectado** (en los tests,
  uno manual que solo avanza cuando el test lo mueve), y cambia de estado según la tabla de estados de
  la partida de `specs/hito-2.md`. Pausa al perder el foco o con la ventana pequeña. Al terminar,
  pide guardar la marca (solo si la hay) y abre la ventana de fin.
- **Qué expone:** el estado de la partida (en marcha, detenida con lo que hay encima, terminada), la
  escena que dibujar, qué botones del mueble están pulsados y los sucesos para el sonido.
- **De qué depende:** las reglas, el cliente de la API y el sonido.
`````

## C13 · Añadido

- **Sección:** `docs/diseno.md#web--páginas-y-mueble`
- **Estado:** fusionado
- **Dentro de:** `docs/diseno.md#componentes`

**Después:**

`````markdown
### Web · Páginas y mueble

- **Qué hace:** todo lo que se ve y se pulsa, con React y React Router: el **mueble** (marco,
  marquesina, joystick y botones) alrededor de todas las páginas, y dentro de su pantalla el
  **menú**, el **juego** (lienzo y marcador) y los **récords**. Superpuestas dentro de la pantalla:
  pausa, confirmación, ayuda, fin y el aviso «Agranda la ventana».
- **Rutas:** el menú en `/`, cada juego en `/juego/NOMBRE` (con los nombres de «Web y back») y los
  récords en `/records`. Una ruta que no existe lleva al menú.
- **De qué depende:** el motor, el dibujo, el sonido y el cliente de la API.
`````

## C14 · Añadido

- **Sección:** `docs/diseno.md#web--dibujo`
- **Estado:** fusionado
- **Dentro de:** `docs/diseno.md#componentes`

**Después:**

`````markdown
### Web · Dibujo

- **Qué hace:** pinta la escena de cada juego en un lienzo interno de 320 × 240 con sprites de pixel
  art, y el efecto CRT encima.
- **Sprites:** cada uno es una matriz de letras con su paleta, en el código; sin ficheros de imagen
  para los sprites. Rejilla de 8 × 8 (12 × 12 las casillas de Desminado; hasta 16 × 16 los enemigos
  grandes). Luz arriba a la izquierda y sombra abajo a la derecha.
- **De qué depende:** del lienzo del navegador; las paletas y los tamaños de cada juego están en
  `specs/hito-2.md`.
`````

## C15 · Añadido

- **Sección:** `docs/diseno.md#web--sonido`
- **Estado:** fusionado
- **Dentro de:** `docs/diseno.md#componentes`

**Después:**

`````markdown
### Web · Sonido

- **Qué hace:** efectos cortos generados en el navegador con Web Audio, sin ficheros: comer, girar,
  línea completa, disparo, explosión, mina, bandera, nuevo récord y fin de partida. Sin música.
- **Qué expone:** tocar un efecto por su suceso, y quitar o devolver el sonido (`V`), que se guarda en
  el navegador. Sin un gesto del usuario todavía, no suena nada y no da error.
- **De qué depende:** de Web Audio; en los tests, de un doble.
`````

## C16 · Añadido

- **Sección:** `docs/diseno.md#back--servidor-y-almacén-de-récords`
- **Estado:** fusionado
- **Dentro de:** `docs/diseno.md#componentes`

**Después:**

`````markdown
### Back · Servidor y almacén de récords

- **Servidor:** Starlette con uvicorn, solo en `127.0.0.1`. Sirve la API («Contrato de la API») y los
  ficheros de `build/client`, y para cualquier otra ruta que no sea `/api/…`, el `index.html`.
  Arranca con `uv run recreativa-web`.
- **Almacén:** la base de datos SQLite de «Datos»: comprobarla al arrancar (apartarla si está
  dañada), dar las tablas y guardar una marca. Las reglas de la tabla (10 mejores, empates por orden
  de llegada, marca 0) son las del hito 1.
- **De qué depende:** Starlette, uvicorn y `sqlite3`.
`````

## C17 · Añadido

- **Sección:** `docs/diseno.md#contrato-de-la-api`
- **Estado:** fusionado
- **Dentro de:** `docs/diseno.md#componentes`

**Después:**

`````markdown
### Contrato de la API

El front y el back hablan solo por aquí, en JSON UTF-8. Los criterios de las tareas lo citan; no lo
repiten con otras palabras. `PUERTO` es el del servidor (8765 por defecto). Toda respuesta de
`/api/…` lleva `Cache-Control: no-store`. Los errores tienen siempre la forma
`{"error": "codigo"}`, con `"mensaje"` cuando el front tiene que enseñarlo.

**Quién puede llamar** (a todas las rutas, también a los ficheros de la web). Se comprueba en este
orden y el primer fallo responde:

1. El servidor solo escucha en `127.0.0.1`: nadie de fuera del ordenador llega.
2. **`Host`**, en toda petición: tiene que ser `localhost:PUERTO` o `127.0.0.1:PUERTO`; si falta o es
   otro, `403 {"error": "origen-no-permitido"}` (así otra web no puede llegar por un nombre que
   apunte a `127.0.0.1`).
3. **`Origin`**:
   - En un `GET` (y en cualquier método que no sea `POST`): si falta, se admite, porque el navegador
     no la manda al pedir a su propio origen; si llega, tiene que ser `http://localhost:PUERTO` o
     `http://127.0.0.1:PUERTO`, y si no, `403 {"error": "origen-no-permitido"}`.
   - En un `POST`: obligatoria y local; si falta o es otra, `403 {"error": "origen-no-permitido"}`.
4. **`Sec-Fetch-Site`**: si falta, se admite (navegadores antiguos y clientes que no son navegador,
   como los tests); si llega, tiene que ser `same-origin` o `none`, y si no, `403 {"error":
   "origen-no-permitido"}`.
5. **`Content-Type`** de un `POST`: tiene que ser `application/json` (se admite `; charset=utf-8`);
   si no, `415 {"error": "tipo-no-valido"}`. Una web ajena no puede mandar ese tipo sin una consulta
   previa de CORS, y el servidor no contesta a CORS: ninguna respuesta lleva
   `Access-Control-Allow-Origin`.

**`GET /api/records`** — las tablas de los cuatro juegos.

- Respuesta `200`, con los cuatro juegos en el orden del menú, cada uno con sus marcas de mejor a
  peor (como mucho 10; el puesto es la posición), y el aviso del arranque o `null`:

  ```json
  {
    "juegos": [
      {"id": "serpiente", "marcas": [{"marca": 42, "fecha": "2026-12-23"}]},
      {"id": "buscaminas", "marcas": [{"marca": 734, "fecha": "2026-12-23"}]},
      {"id": "bloques", "marcas": []},
      {"id": "marcianos", "marcas": []}
    ],
    "aviso": null
  }
  ```

- `aviso`: el texto que el menú enseña si al arrancar la base estaba dañada («La base de récords
  estaba dañada: se ha apartado como NOMBRE y se empieza de cero») o no se podía leer o apartar («No
  se pueden leer los récords. Las marcas de esta sesión no se guardarán»).
- Errores: `403`.

**`POST /api/records/{juego}`** — guarda una marca de `juego`, con la fecha local del servidor.

- Cuerpo: `{"marca": N}`, un objeto con esa única clave y un entero de 1 a 999 999 (puntos, o
  décimas de segundo en Desminado). El front no manda marcas de 0 ni de partidas abandonadas.
- Respuesta `200 {"puesto": P}`: el puesto (1 a 10) con que ha entrado, o `null` si no entra entre
  las 10 mejores (y entonces no se guarda nada).
- Errores: `400 {"error": "marca-no-valida"}` (el cuerpo no es JSON, no es un objeto, trae otras
  claves o la marca no es un entero entre 1 y 999 999; `true` y `3.0` no valen); `404 {"error":
  "juego-desconocido"}`; `403`; `415`; `503 {"error": "no-guardado", "mensaje": "…"}` si la marca no
  se ha podido escribir («No se ha podido guardar la marca») o la sesión no escribe («Las marcas de
  esta sesión no se guardarán»).

**Lo demás:**

- Otro método en `/api/records` o en `/api/records/{juego}`: `405 {"error": "metodo-no-permitido"}`.
- Cualquier otra ruta bajo `/api/` (también `/api` y `/api/records/x/y`), con cualquier método:
  `404 {"error": "no-existe"}`, en JSON; nunca la página de la web.
- Fuera de `/api/`, un `GET` da el fichero de `build/client` si existe; si no, el `index.html` de la
  web con `200`, para que abrir o recargar directamente `/juego/serpiente`, `/records` o cualquier
  otra ruta de la web funcione (la web decide qué enseña; una ruta que no conoce lleva al menú). Otro
  método fuera de `/api/`: `405 {"error": "metodo-no-permitido"}`.

**Ejemplos del contrato, en un solo sitio.** Los tests de navegador no pasan por el back, así que el
contrato se comprueba con unos ejemplos compartidos: un fichero JSON en `contrato/`, en la raíz del
repo, con un caso por elemento (nombre; condiciones de partida (estado de la base: sin base, con las
marcas guardadas antes, dañada o que no se puede leer o apartar; si falla la escritura; y la fecha y
hora del servidor cuando cambian la respuesta, como la fecha guardada o el nombre de la copia
apartada); petición con método, ruta, cabeceras y cuerpo; y respuesta con estado y cuerpo). Dos
casos con la misma petición y distinta respuesta se distinguen por sus condiciones de partida. Hay
al menos un caso por respuesta de esta sección:
tablas vacías y con marcas, marca que entra y que no entra, cada error y cada cabecera rechazada o
admitida. Los tests del back los recorren todos contra el servidor y comparan la respuesta entera;
los datos de prueba del front (los dobles de la API en Vitest y las respuestas de `page.route` en
Playwright) salen solo de ese fichero, nunca escritos aparte. Cambiar el contrato es cambiar ese
fichero y esta sección en el mismo PR.
`````

## C18 · Añadido

- **Sección:** `docs/diseno.md#aspecto`
- **Estado:** fusionado
- **Dentro de:** `docs/diseno.md#componentes`

**Después:**

`````markdown
### Aspecto

Lo que ve el usuario en todas las páginas. El de cada juego (paletas, sprites y marcador) está en
`specs/hito-2.md`; las imágenes de inspiración de Pedro, en `docs/diseno/referencias/`.

- **La web es un mueble de recreativa** y cada página va dentro de su pantalla. El marco es la imagen
  de Pedro `mueble.png` (1024 × 936), tal cual, sobre el fondo de la sala `#484548`. Colores del
  mueble: negro mate `#212122`, franjas laterales `#971AA2` y `#13E3D7`, marquesina `#FEF4D9` con
  franjas `#C617BA`, pantalla `#000000` con marco `#4B4B4C`, panel `#1D1D1D`, joystick `#FC4041` y
  botones rojo `#FB2116`, amarillo `#FEDC0B` y azul `#016EE9`.
- **Hueco de la pantalla:** de 20,1 % a 79,7 % del ancho del mueble y de 28,4 % a 74,0 % de su alto
  (610 × 427 px en la imagen). Se coloca en porcentajes, para que encaje a cualquier tamaño. Dentro,
  la capa del juego es 4:3 y va centrada; las bandas que sobran a los lados son negras. El fondo del
  juego cubre la capa del juego entera, no las bandas.
- **Escala:** el mueble entero cabe siempre en la ventana. Con el mínimo de 640 × 540, el lienzo del
  juego nunca se ve a menos de su tamaño real (320 × 240); los bordes de los píxeles se ven nítidos a
  cualquier escala, también no entera.
- **Marquesina:** «Recreativa» en el menú y en «Récords», y el nombre del juego durante la partida.
- **Fondos:** una imagen de Pedro por juego, sin nada del juego encima: Víbora
  `vibora-bosque.png`, Derrumbe `derrumbe-hielo.png`, Marcianos `marcianos-planeta-rojo.png` y
  Desminado `desminado-jardin.png`. El menú y «Récords», sobre negro.
- **Efecto CRT:** líneas de barrido finas y un leve oscurecimiento en las esquinas, encima de todo lo
  de la pantalla. Con `prefers-reduced-motion`, sin parpadeo.
- **Tipografía:** Press Start 2P en la marquesina, los menús y los marcadores. Puntuaciones de 6
  cifras con ceros a la izquierda, en dorado `#F8C64A`.
- **Oscuro siempre:** no hay tema claro.
- **Accesibilidad mínima:** el texto y los números de Desminado, con contraste AA (4,5:1) sobre su
  fondo; todo se usa con teclado; el foco se ve en los menús; los textos, en español.
`````

## C19 · Modificado

- **Sección:** `docs/diseno.md#datos`
- **Estado:** fusionado

**Antes:**

`````markdown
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
`````

**Después:**

`````markdown
## Datos

Solo se guardan los récords, y la web y la terminal tienen cada una los suyos. Además, el navegador
recuerda si el sonido está quitado (en su almacenamiento local; no es un dato del servidor).

### Web: `records.sqlite3`

- **Dónde:** en `$XDG_DATA_HOME/recreativa/records.sqlite3`; sin `XDG_DATA_HOME`,
  `~/.local/share/recreativa/records.sqlite3`. Fuera del repositorio. La variable de entorno
  `RECREATIVA_BD` sustituye la ruta completa; los tests la usan para no tocar los récords reales. La
  carpeta y el fichero se crean al guardar la primera marca.
- **Formato:** SQLite 3, con la versión del formato en `PRAGMA user_version = 1`. Una tabla de
  marcas; cada fila, con el juego (`serpiente`, `buscaminas`, `bloques`, `marcianos` u otro que el
  servidor no conozca), la marca (entero de 1 a 999 999: puntos o, en Desminado, décimas de
  segundo), la fecha local del servidor al guardarla (`AAAA-MM-DD`) y su orden de llegada (entero
  que crece).
- **Tabla de cada juego:** sus 10 mejores marcas, de mejor a peor (mayor es mejor, salvo en
  Desminado); en un empate va delante la que llegó antes, así que igualar la décima no entra. Una
  marca de 0 no se guarda nunca. Se guardan solo las 10 mejores de cada juego: la que sale de la
  tabla se borra en la misma transacción que guarda la nueva.
- **Al arrancar** el servidor se comprueba la base, una vez. Si falta, tablas vacías sin aviso. Está
  **dañada** si no es una base SQLite, si falla `PRAGMA integrity_check`, si su `user_version` no es
  1, si su tabla no tiene la forma del formato, si una fila no lo cumple o si un juego conocido tiene
  más de 10 marcas. Dañada: se renombra a `records.sqlite3.danado-AAAAMMDD-HHMMSS` en la misma
  carpeta (si ese nombre existe, se añade `-2`, `-3`…: nunca se sustituye una copia), se avisa y se
  sigue con tablas vacías; el primer guardado crea una base nueva. Las marcas de juegos que el
  servidor no conoce se conservan tal cual.
- **No se puede leer o apartar** (por ejemplo, por permisos): no se toca; se avisa («Las marcas de
  esta sesión no se guardarán») y, mientras el servidor siga en marcha, no se escribe ninguna marca.
  Se vuelve a intentar al arrancarlo otra vez.
- **Escritura:** cada marca se guarda en una transacción (la nueva y, si sale una, su borrado): o
  queda todo o nada. Si no se puede escribir (disco lleno, permisos), se deshace, la marca se pierde
  y el front avisa («No se ha podido guardar la marca»); se puede seguir jugando y la siguiente marca
  se intenta guardar igual.
- **Varias pestañas** usan el mismo servidor, que es el único que escribe: no hay limitación de una
  sola ventana. Un segundo servidor en el mismo puerto no arranca.

### Terminal: `records.json`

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
`````

## C20 · Modificado

- **Sección:** `docs/diseno.md#riesgos`
- **Estado:** fusionado

**Antes:**

`````markdown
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
`````

**Después:**

`````markdown
## Riesgos

| Riesgo | Probabilidad | Impacto | Qué se hace |
| --- | --- | --- | --- |
| **Otra web llama a la API del servidor local** (una petición entre sitios o un nombre que apunta a `127.0.0.1`). | Baja | Medio (marcas falsas en los récords) | El servidor solo escucha en `127.0.0.1`, comprueba `Host`, `Origin` y `Sec-Fetch-Site`, exige JSON en el `POST` y no contesta a CORS («Contrato de la API»). Tests del back que mandan cada cabecera mala. |
| **La partida sigue corriendo sin verse:** el bucle por fotograma se para en una pestaña oculta y al volver llegaría de golpe todo el tiempo perdido. | Alta si no se trata | Alto (se pierde la partida) | Perder el foco o esconder la pestaña pausa la partida, y reanudar toma una referencia de tiempo nueva: el tiempo detenido no cuenta. Tests con el reloj manual. |
| **El navegador se queda las teclas:** las flechas y `Espacio` desplazan la página; `Tab` mueve el foco a mitad de partida. | Alta si no se trata | Medio | Las teclas que usa la web no hacen lo suyo en el navegador; tests de componentes y de navegador. Recargar o cerrar la pestaña abandona la partida, y no cuenta. |
| **La construcción del modo SPA ejecuta la raíz en Node**, donde no hay `window` ni Web Audio. | Media | Medio (la construcción falla) | Esas API, solo en efectos y manejadores («Lo que usa la web»); `npm run build` está en la N3. |
| **Los tests de navegador de la plantilla no pasan por el back** (sirven la web con `vite preview`). | Segura | Bajo | En ellos la API se contesta con `page.route` y los ejemplos de `contrato/`, los mismos que recorren los tests del back («Contrato de la API»); el recorrido completo del hito prueba además la web construida contra el back real (`specs/hito-2.md`). Si `vite preview` no sirviera la construcción de React Router, se ajusta en el PR de Pedro del hito 0. |
| **jsdom no tiene lienzo 2D ni Web Audio.** | Segura | Bajo | Dibujo con un contexto falso que apunta lo que se pinta; sonido con un doble de `AudioContext`. |
| **El sonido no suena o da error** porque el navegador no deja sonar antes de un gesto. | Alta si no se trata | Bajo | El sonido arranca con la primera tecla o clic sin el aviso de ventana pequeña; antes no suena y no da error. Lo juzga Pedro en la tarea de sonido, antes de fusionarla, y lo confirma al validar el hito. |
| **Los píxeles se ven borrosos al escalar.** | Media | Medio (no se parece a sus imágenes) | Lienzo sin suavizado y escalado `pixelated`; lo juzga Pedro en cada parada. |
| **El navegador de Windows no llega al servidor de WSL.** | Baja (comprobado el 2026-12-23 en modo NAT) | Alto (no se puede jugar) | Se usa `http://localhost:8765`; si deja de funcionar, el modo de red `mirrored` de WSL. Nunca se escucha en `0.0.0.0`. |
| **Las sesiones automáticas usan mal React Router 8, TypeScript 7 o Starlette** (casi no tienen red). | Media | Medio | El resumen «Lo que usa la web», los dominios de documentación de `menairos.toml`, `tsc`, pyright y los tests. |
| **La base de récords se daña o no se puede escribir.** | Baja | Medio (se pierden marcas) | Nunca se sobrescribe una base que no se ha podido leer; la dañada se aparta sin sustituir copias; cada guardado es una transacción («Datos»). Tests del back con cada caso. |
| **Nombres o aspecto demasiado parecidos a un juego concreto.** | Baja | Alto (restricción del producto) | Nombres, sprites, sonidos y textos propios, fijados en la especificación del hito; los revisa Pedro en las paradas y, los sonidos, en la tarea de sonido (👁). |
| **Terminal: el temporizador sigue corriendo bajo la pausa** (Textual 8.2.8). | Tratado en el hito 1 | Alto | `timer.pause()` con todo lo que se pone encima; tests con `Pilot`. Sin cambios. |
| **Terminal: teclas mantenidas.** La terminal no informa de cuándo se suelta una tecla. | Segura | Ninguno ahora | Marcianos solo está en la web, donde el navegador avisa al soltar la tecla. La revisión prevista antes de Marcianos ya no hace falta. |
| **Terminal: teclas de Textual que cierran el programa** (`Ctrl+Q`, `Ctrl+C`, `Ctrl+P`, `Tab`). | Tratado en el hito 1 | Medio | `inherit_bindings=False` y `ENABLE_COMMAND_PALETTE = False`; tests con `Pilot`. Sin cambios. |
| **Terminal: dos ventanas guardan marcas a la vez** (el almacén no relee el fichero). | Baja | Bajo | Limitación conocida de la terminal («Datos»). La web no la tiene. |
`````

## C21 · Modificado

- **Sección:** `docs/diseno.md#entornos`
- **Estado:** fusionado

**Antes:**

`````markdown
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
`````

**Después:**

`````markdown
## Entornos

- **Desarrollo:** WSL2 con Ubuntu 24.04 en el ordenador de Pedro; uv ≥ 0.13.10 y Python 3.14
  gestionado por uv; Node 26 con npm (en su equipo, Node 26.15.1 y npm 11.21.3, comprobado el
  2026-12-23).
- **Navegador:** el de Windows (Chrome o Edge), contra el servidor de WSL. WSL2 en su modo de red por
  defecto (NAT) lleva `localhost` de Windows al `127.0.0.1` de WSL: comprobado el 2026-12-23 en el
  equipo de Pedro (`wslinfo --networking-mode` da `nat`, y un servidor en `127.0.0.1:8765` de WSL
  contesta desde Windows a `http://localhost:8765/` y a `http://127.0.0.1:8765/`). Si dejara de
  funcionar, el modo `mirrored` de `.wslconfig` también lo permite
  (<https://learn.microsoft.com/en-us/windows/wsl/networking>, consultado el 2026-12-23). El servidor
  nunca escucha en `0.0.0.0`.
- **Pruebas:**
  - Locales: los ganchos de pre-commit (ruff, pyright, Biome y `tsc`), `uv run --frozen pytest`,
    `npm run test` y `npm run test:e2e`.
  - Integración continua: GitHub Actions en Ubuntu, con las plantillas `base`, `python-uv` y
    `typescript-node` (`uv sync --frozen`, `npm ci --ignore-scripts`, formato, lint, tipos, tests,
    construcción y tests de navegador).
  - Sesiones automáticas: en GitHub Actions, **sin red para instalar librerías**; usan lo de
    `uv.lock` y `package-lock.json` instalado antes de la sesión, con el navegador *headless shell*
    de Playwright. Pueden leer la documentación de los dominios de las plantillas y de
    `sesion.dominios_documentacion` de `menairos.toml` (React, React Router, Testing Library,
    Starlette, uvicorn y la de Python). Los tests usan `RECREATIVA_BD` y `RECREATIVA_RECORDS` para no
    tocar ningún récord real.
  - Nube de Claude Code: la tarea de sonido (modo manual) se hace ahí, el entorno por defecto del
    modo manual. El PR de Pedro del hito 0 pone al día el script del entorno de la nube
    (`scripts/entorno-nube.sh`, que genera `menairos entorno`) para que instale también Node y las
    dependencias de npm.
- **Ejecución:** tras cada cambio, `npm run build`; después, `uv run recreativa-web` en la terminal de
  WSL, y en el navegador de Windows, `http://localhost:8765`. La base de récords vive fuera del
  repositorio (`~/.local/share/recreativa/`). La terminal sigue con `uv run recreativa`.
- **Repositorio:** `pdromer0/recreativa`, público (no hay secretos: ni red, ni servicios, y los
  récords quedan fuera del repo). Las imágenes son de Pedro, con permiso para el repositorio público
  (2026-12-22).
- **Modo de trabajo por defecto:** `automatico`. Las cuatro paradas y la tarea de sonido van en
  `manual`.
- **Revisores:** la especificación, codex; los PR, claude. **Esfuerzo de los modelos:** `high` como
  máximo en todos los papeles, nunca `xhigh` ni `max`. Módulos `orquestador` y `auto_merge` en
  `piloto`: solo informan en el informe del hito; el modo automático lo ponen en marcha los workflows
  que instala `/preparar-entorno`. Lo demás de `menairos.toml`, con sus valores por defecto.

### Idioma del código

`idioma_codigo = "es"`, en Python y en TypeScript:

- Nombres (módulos, ficheros, componentes, clases, funciones, variables, constantes), docstrings y
  comentarios, en español.
- **Sin tildes ni ñ en los identificadores** (`almacen`, `catalogo`, `anadir`); en docstrings,
  comentarios y textos de la web, con ortografía normal.
- **Se quedan en inglés** los nombres que imponen las herramientas: los que Textual llama por su
  nombre (`compose`, `render`, `on_mount`, `on_resize`, `action_…`, `BINDINGS`), los de Python
  (`__init__`, `__main__`), los de pytest (`test_…`, `conftest.py`), los de React y React Router
  (`useEffect`, `HydrateFallback`, `clientLoader`, `routes.ts`, `root.tsx`), los de Starlette
  (`lifespan`), los del navegador (`keydown`, `requestAnimationFrame`) y los de Vitest y Playwright
  (`describe`, `it`, `expect`, `*.test.ts`, `*.spec.ts`).
`````
