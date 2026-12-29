# Informe del hito 2

<!-- Lo genera `menairos informe 2`. Marca tus veredictos aquí mismo (6.2); `menairos cierre --aprobar` los lee. -->

Cambia `Versión: pendiente` por la versión que se publica (`X.Y.Z`): la etiqueta y la Release serán `vX.Y.Z`.

Versión: 0.2.0

## Decisiones marcadas

130 decisiones en el hito (11 de Pedro, 119 del agente); 9 marcadas, difíciles de revertir o de impacto alto o señaladas por el revisor (8).

Cambia cada `Veredicto: pendiente` por `aceptada`, `corregir` o `elevar-a-adr`.

### T-03-D11

- Tarea: T-03 · Decidida por: agente · Reversibilidad: reversible · Impacto: bajo · Marcada por el revisor

> **Decisión:** Los 18 casos nuevos de contrato/records.json son solo de respuestas JSON (cabeceras rechazadas y admitidas, la consulta previa de CORS, los 404 de /api y el 405 fuera de /api), todos con condiciones sin-base. Los admitidos piden /api/otra, cuyo 404 no-existe dice que pasaron las comprobaciones. El index.html y los ficheros de la web no son casos del contrato: los prueba test_servidor.py. test_contrato.py manda las cabeceras exactas de cada caso con un scope ASGI propio (TestClient vuelve a poner Host) y salta por nombre los dos casos de récords de T-01 (DE_T04), que T-04 vacía.
>
> **Motivo:** El README del contrato dice que el cuerpo es el JSON entero de la respuesta y los dobles del front responden a /api/** con estos casos; el HTML depende de lo construido. Un admitido contra /api/records daría la respuesta de T-04, que aún no existe.
>
> **Alternativas:**
> - Casos del index.html con el cuerpo como texto.
> - Admitidos contra /api/records, saltados hasta T-04.
> - Saltar todos los casos de /api/records por su ruta.

Veredicto: aceptada

### T-03-D13

- Tarea: T-03 · Decidida por: agente · Reversibilidad: reversible · Impacto: bajo · Marcada por el revisor

> **Decisión:** Con el servidor real, una petición HTTP/1.1 sin Host o con dos Host la rechaza h11 (el protocolo de uvicorn sin extras) con 400 antes de llegar a la aplicación; la aplicación da el 403 del contrato a todo lo demás (HTTP/1.0 sin Host, Host ajeno). Los tests del 403 sin Host o repetido van a nivel ASGI, y un test del servidor real comprueba el 400 de h11 y que no sirve la web.
>
> **Motivo:** HTTP/1.1 exige un solo Host y h11 lo hace cumplir; cambiarlo pediría otro protocolo o una dependencia nueva (httptools), fuera de los ADR.
>
> **Alternativas:**
> - Instalar httptools (uvicorn[standard]).

Veredicto: aceptada

### T-04-D4

- Tarea: T-04 · Decidida por: agente · Reversibilidad: reversible · Impacto: bajo · Marcada por el revisor

> **Decisión:** La comprobación del arranque lee los 16 primeros bytes (sin «SQLite format 3», también un fichero vacío: dañada) y abre la base con sqlite3 en modo rw y solo lecturas: integrity_check, user_version, forma, cada fila (juego texto UTF-8 no vacío, marca entera de 1 a 999 999, fecha AAAA-MM-DD con cifras ASCII y que existe) y como mucho 10 por juego conocido. La conexión se cierra antes de apartar la base.
>
> **Motivo:** Es el orden de «Datos». El modo rw deja que SQLite recupere el diario de una escritura cortada (un corte del propio servidor a mitad de guardar); con ro la base quedaría ilegible en cada arranque. Sin diario, la comprobación no cambia ni un byte (lo prueban los tests de la copia).
>
> **Alternativas:**
> - Modo ro, y una base con diario caliente como Sin escribir.
> - Modo immutable (no recupera el diario y podría apartar una base sana).

Veredicto: aceptada

### T-04-D6

- Tarea: T-04 · Decidida por: agente · Reversibilidad: reversible · Impacto: bajo · Marcada por el revisor

> **Decisión:** «Las marcas de juegos desconocidos se conservan»: en una base sana sus filas no se tocan, no cuentan para el límite de 10, no se enseñan en el GET y siguen tras cada guardado; su formato sí se comprueba (una fila mala de un juego desconocido es base dañada). En una base dañada van, tal cual, en la copia apartada; no se pasan a la base nueva.
>
> **Motivo:** La tabla de estados dice que tras apartar se sigue con las tablas vacías y que la primera marca crea una base nueva; una base dañada puede no ser legible, así que no se puede copiar nada de ella. La copia byte a byte las conserva.
>
> **Alternativas:**
> - Copiar a la base nueva las filas de juegos desconocidos que se puedan leer.

Veredicto: aceptada

### T-05-D7

- Tarea: T-05 · Decidida por: agente · Reversibilidad: reversible · Impacto: bajo · Marcada por el revisor

> **Decisión:** Las marcas se escriben sin separador de millares («1000 puntos», «99999,9 s») y la puntuación del marcador con padStart a 6 cifras (formatearPuntuacion, sin recortar a 999 999). Una marca de 0 se enseña («0 puntos», «0,0 s») aunque no se guarde; sin marca, «Sin marca».
>
> **Motivo:** hito-2.md da los formatos con «N puntos», «73,4 s» y `000042`; los 999 999 y 99 999,9 s con espacio de la prosa son el tope que respetan los juegos, no un formato. El recorte a 999 999 es de las reglas de cada juego (T-07 a T-13), no de la ventana.
>
> **Alternativas:**
> - Separador de millares con espacio fino.
> - Recortar en el formato a 999 999.

Veredicto: aceptada

### T-08-D4

- Tarea: T-08 · Decidida por: pedro · Reversibilidad: reversible · Impacto: alto

> **Decisión:** Se quitan las paradas intermedias: T-11 depende de T-09 y T-13 de T-11, y T-14 pasa a ser «Parada: Desminado, Derrumbe y Marcianos». Queda la parada de Víbora (T-08, ya juzgada) y la final (T-14). T-10 y T-12 no se tocan en el fichero de tareas; Pedro cierra sus issues como no planificados y publica tras fusionar.
>
> **Motivo:** Que el modo automático no se pare entre juegos.
>
> **Alternativas:**
> - Mantener las cuatro paradas (el modo automático se detiene tras cada juego).

Veredicto: aceptada

### T-09-D8

- Tarea: T-09 · Decidida por: pedro · Reversibilidad: reversible · Impacto: bajo · Marcada por el revisor

> **Decisión:** Opción A de Pedro, acotada a estas teclas: `TeclaPropia` tiene un campo opcional `repite` (por defecto, sí) que el motor respeta, y `M` de Desminado lo pone a `false`: mantenerla no hace parpadear la bandera, y soltarla y pulsarla otra vez es una pulsación nueva. `Espacio` de Desminado y las flechas siguen repitiéndose. hito-2.md («Flechas mantenidas», «Derrumbe» y «Decisiones de Pedro») ya lo dice: solo piden `repite: false` `M` de Desminado y `Espacio` de Derrumbe (T-11 lo cumple con su test); `Espacio` de Marcianos sigue recibiendo la autorrepetición.
>
> **Motivo:** Respuesta de Pedro al escalado
>
> **Alternativas:**
> - B) Quitar `repite` y dejar que la autorrepetición llegue siempre (salvo en Víbora): `M` mantenida pone y quita la bandera sin parar y llena de sucesos `bandera` (la primera corrección de la ronda 1 lo hizo así, antes de la respuesta).
> - C) `repite: false` solo para `M` de Desminado, con una excepción escrita en hito-2.md, y que Derrumbe no lo use.
> - Que `Desminado.marcar` ignore las repeticiones (el juego no sabe qué es una repetición: la interfaz solo recibe acciones).

Veredicto: aceptada

### T-09-D9

- Tarea: T-09 · Decidida por: agente · Reversibilidad: reversible · Impacto: bajo · Marcada por el revisor

> **Decisión:** El test de navegador es uno, `web/e2e/desminado.spec.ts`: clic derecho (bandera y sin menú), clic izquierdo (con la primera apertura protegida), clics fuera del tablero, perder descubriendo en orden hasta pisar una mina (las minas del azar del navegador no se conocen), la ventana de fin al lado sin tapar ninguna casilla (cada centro de casilla comprobado con `elementFromPoint`), el tablero quieto tras terminar y la ayuda dentro de la pantalla con cada descripción en una línea. Dos capturas (`desminado` y `desminado-fin`). Ganar por clics se prueba en Vitest con minas conocidas (`desminado.test.tsx`).
>
> **Motivo:** Los tests de navegador son de humo (como mucho cinco flujos): uno cubre todo lo que solo se puede ver con la web construida (cancelación del menú, geometría real, ayuda). Lo demás, en jsdom con reloj manual.
>
> **Alternativas:**
> - Varios flujos separados (más tiempo de N3 y de construcción para lo mismo).
> - Sembrar la semilla desde el test para conocer las minas (el motor no la admite desde fuera).

Veredicto: aceptada

### T-11-D5

- Tarea: T-11 · Decidida por: agente · Reversibilidad: reversible · Impacto: bajo · Marcada por el revisor

> **Decisión:** Disposición en el lienzo de 320 × 240: el pozo de 80 × 160 en (80, 40), con un filete cian de 1 px por fuera, y a su derecha el panel en un marco cian de 2 px en (168, 40) de 72 × 160: «PROXIMA», la caja de la pieza siguiente de 4 × 4 casillas (32 × 32) en (188, 60) con la pieza centrada por las casillas que ocupa, «PUNTOS» con la puntuación de 6 cifras en dorado #F8C64A y «LINEAS» con su valor, también en dorado. Los textos van sin tilde. El pozo acaba en y = 200, por encima de la línea de teclas de la partida (y ≈ 231); la ventana de fin no cambia.
>
> **Motivo:** La especificación da el tamaño del pozo y qué lleva el panel, no sus coordenadas. El hueco oscuro del fondo mide unos 140 px de ancho en el centro: pozo y panel suman 160 px y cubren algo del borde decorado, como Desminado. Sin tilde porque no se puede comprobar el glifo de la fuente en una prueba; el dorado se calcula contra el peor fondo tras el panel, como en Desminado.
>
> **Alternativas:**
> - El panel a la izquierda o debajo del pozo (no cabe debajo: el pozo ya ocupa hasta y = 200).
> - Una banda de marcador arriba, como Víbora y Desminado (la especificación pide el marcador al lado del pozo, en el marco cian).

Veredicto: aceptada

## Validación funcional

El agente ha ejecutado cada ✅: `[x]` es que su orden pasó. Las 👁 son tuyas: marca `[x]` lo que funciona (con un matiz, añade `nota: …` detrás), o cambia `[ ]` por `[!]` y añade `fallo: …` con lo que has visto.

En el PR de cierre de Actions, marca cada ✅ por su id en tu «Request changes»: `V2: al siguiente hito` para una que falla, y `V3: relanzar`, `V3: pasa` o `V3: falla` para una no-ejecutada.

- [x] ✅ El front tiene formato y lint de Biome — `npm run lint`
  Comprobación `V1`: pasa <!-- menairos:comprobacion id=V1 resultado=pasa -->
- [x] ✅ Los tipos del front pasan — `npm run typecheck`
  Comprobación `V2`: pasa <!-- menairos:comprobacion id=V2 resultado=pasa -->
- [x] ✅ Los tests del front pasan (reglas, motor, páginas, cliente y sonido) — `npm run test`
  Comprobación `V3`: pasa <!-- menairos:comprobacion id=V3 resultado=pasa -->
- [x] ✅ La web se construye — `npm run build`
  Comprobación `V4`: pasa <!-- menairos:comprobacion id=V4 resultado=pasa -->
- [x] ✅ Los tests de navegador pasan, incluido el recorrido contra el back real — `npm run test:e2e`
  Comprobación `V5`: pasa <!-- menairos:comprobacion id=V5 resultado=pasa -->
- [x] ✅ El código de Python tiene el formato de ruff — `uv run --frozen ruff format --check .`
  Comprobación `V6`: pasa <!-- menairos:comprobacion id=V6 resultado=pasa -->
- [x] ✅ El lint de ruff pasa — `uv run --frozen ruff check .`
  Comprobación `V7`: pasa <!-- menairos:comprobacion id=V7 resultado=pasa -->
- [x] ✅ Los tipos de Python pasan con pyright — `uv run --frozen pyright`
  Comprobación `V8`: pasa <!-- menairos:comprobacion id=V8 resultado=pasa -->
- [x] ✅ Las reglas de los juegos de la web no importan React ni el navegador — `npm run test -- capas`
  Comprobación `V9`: pasa <!-- menairos:comprobacion id=V9 resultado=pasa -->
- [x] ✅ Reglas de Víbora, las del hito 1 — `npm run test -- vibora`
  Comprobación `V10`: pasa <!-- menairos:comprobacion id=V10 resultado=pasa -->
- [x] ✅ Reglas y ratón de Desminado, las del hito 1 — `npm run test -- desminado`
  Comprobación `V11`: pasa <!-- menairos:comprobacion id=V11 resultado=pasa -->
- [x] ✅ Reglas de Derrumbe, las del hito 1 — `npm run test -- derrumbe`
  Comprobación `V12`: pasa <!-- menairos:comprobacion id=V12 resultado=pasa -->
- [x] ✅ Reglas de Marcianos — `npm run test -- marcianos`
  Comprobación `V13`: pasa <!-- menairos:comprobacion id=V13 resultado=pasa -->
- [x] ✅ Motor de partida: tabla de estados, foco y ventana pequeña — `npm run test -- motor`
  Comprobación `V14`: pasa <!-- menairos:comprobacion id=V14 resultado=pasa -->
- [x] ✅ Servidor: rutas de la web, 404 de la API y cabeceras — `uv run --frozen pytest tests/servidor/test_servidor.py`
  Comprobación `V15`: pasa <!-- menairos:comprobacion id=V15 resultado=pasa -->
- [x] ✅ Base de récords: ausente, dañada, ilegible y sin poder escribir — `uv run --frozen pytest tests/servidor/test_bd_web.py`
  Comprobación `V16`: pasa <!-- menairos:comprobacion id=V16 resultado=pasa -->
- [x] ✅ API de récords según el contrato — `uv run --frozen pytest tests/servidor/test_api_records.py tests/servidor/test_contrato.py`
  Comprobación `V17`: pasa <!-- menairos:comprobacion id=V17 resultado=pasa -->
- [x] ✅ La terminal del hito 1 sigue pasando sus tests — `uv run --frozen pytest`
  Comprobación `V18`: pasa <!-- menairos:comprobacion id=V18 resultado=pasa -->
- [x] 👁 Pedro abre `http://localhost:8765` en el navegador de Windows con el servidor en WSL y está jugando en 3 teclas o menos.
- [x] 👁 Los cuatro juegos se ven como sus imágenes, responden bien y se juegan con gusto (las dos paradas, T-08 y T-14, cerradas).
- [x] 👁 Desminado se juega entero con ratón y con teclado.
- [x] 👁 Los sonidos suenan bien y `V` los quita y los devuelve, también al volver a abrir la web.
- [x] 👁 Consigue un récord, para el servidor, lo arranca otra vez y la marca sigue en «Récords».
- [x] 👁 Con internet desactivado, todo funciona igual.
- [x] 👁 `uv run recreativa` sigue abriendo la terminal del hito 1 como antes.

## Capturas

Las hacen los tests de navegador al cerrar el hito, con datos de prueba (`menairos informe N --capturas`). Están en `capturas/`, junto a este informe.

![derrumbe](capturas/derrumbe.png)

![desminado-fin](capturas/desminado-fin.png)

![desminado](capturas/desminado.png)

![inicio](capturas/inicio.png)

![marcianos](capturas/marcianos.png)

![menu](capturas/menu.png)

![records-vibora](capturas/records-vibora.png)

![vibora](capturas/vibora.png)

## Métricas

16 tareas; 13 con PR, de ellos 13 fusionados. PR descartados por su autor o su rama: 0.

| Tarea | PR | Estado | Abierto → fusionado | Plan aprobado | N3 | Rondas | Ajustes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T-01 | [#43](https://github.com/pdromer0/recreativa/pull/43) | fusionado | 0:25:59 | 2026-12-23T16:02:30Z | 121 s | 0 | sí |
| T-02 | [#44](https://github.com/pdromer0/recreativa/pull/44) | fusionado | 0:29:04 | 2026-12-23T16:59:25Z | 140 s | 0 | sí |
| T-03 | [#45](https://github.com/pdromer0/recreativa/pull/45) | fusionado | 0:14:40 | 2026-12-23T18:06:03Z | 130 s | 0 | no |
| T-04 | [#46](https://github.com/pdromer0/recreativa/pull/46) | fusionado | 0:09:12 | 2026-12-23T19:01:46Z | 146 s | 0 | no |
| T-05 | [#47](https://github.com/pdromer0/recreativa/pull/47) | fusionado | 0:18:31 | 2026-12-23T19:55:46Z | 123 s | 0 | sí |
| T-06 | [#49](https://github.com/pdromer0/recreativa/pull/49) | fusionado | 0:08:55 | 2026-12-23T20:29:56Z | 137 s | 0 | no |
| T-07 | [#50](https://github.com/pdromer0/recreativa/pull/50) | fusionado | 0:06:28 | 2026-12-23T20:56:05Z | 150 s | 0 | no |
| T-08 | [#51](https://github.com/pdromer0/recreativa/pull/51) | fusionado | 0:21:01 | 2026-12-23T22:32:28Z | 2 min 29 s | 0 | no |
| T-09 | [#52](https://github.com/pdromer0/recreativa/pull/52) | fusionado | 9:07:40 | 2026-12-23T23:17:21Z | sin dato | 0 | sí |
| T-10 | sin PR | — | — | — | — | — | — |
| T-11 | [#53](https://github.com/pdromer0/recreativa/pull/53) | fusionado | 0:05:48 | 2026-12-24T08:59:10Z | 140 s | 0 | no |
| T-12 | sin PR | — | — | — | — | — | — |
| T-13 | [#54](https://github.com/pdromer0/recreativa/pull/54) | fusionado | 0:06:08 | 2026-12-24T09:38:35Z | 143 s | 0 | no |
| T-14 | sin PR | — | — | — | — | — | — |
| T-15 | [#55](https://github.com/pdromer0/recreativa/pull/55) | fusionado | 0:04:07 | 2026-12-28T18:30:13Z | 2 min 46 s | 0 | no |
| T-16 | [#56](https://github.com/pdromer0/recreativa/pull/56) | fusionado | 0:04:53 | 2026-12-28T21:58:55Z | 159 s | 0 | no |

## Métricas de la especificación

Salen del Resumen de `docs/specs/revision-hito-2.md`. El tiempo de Pedro se mide con marcas de hora y es una cota superior; se corrige en ese informe. Sin un informe de formato 2, todo sale como «sin dato».

- **Tiempo de Pedro:** 23 min (medido: cota superior)
- **Vueltas:** 3
- **Pasadas:** 1
- **Hallazgos:** 39 (ya-cubierto 1, detalle 1, refuerza 6, contradiccion-interna 6, jurisprudencia 2, mejora 8, contradice-pedro 6, alcance-coste-autonomia 2, opciones 1, duda 1, no-converge 5)
- **Hallazgos que le llegaron a Pedro:** 12
- **Revocado por Pedro:** 0 de 23 (0 %)

## Consumo y guardarraíles

34 sesiones con métricas (34 de las tareas); duración 7:21:20 y 2516 turnos, sin dato en 0 y 0.

| Tarea | Papel | Intento | Ejecución | Duración | Turnos |
| --- | --- | --- | --- | --- | --- |
| T-01 | implementar | 1 | 51373682365 | 0:29:22 | 191 |
| T-01 | revisar | 1 | 51380840470 | 0:03:25 | 11 |
| T-01 | corregir | 1 | 51381986146 | 0:12:19 | 100 |
| T-01 | revisar | 1 | 51385063321 | 0:04:16 | 12 |
| T-02 | implementar | 1 | 51386384673 | 0:29:51 | 222 |
| T-02 | revisar | 1 | 51393362377 | 0:03:53 | 11 |
| T-02 | corregir | 1 | 51394566163 | 0:14:00 | 136 |
| T-02 | revisar | 1 | 51397975438 | 0:04:35 | 13 |
| T-03 | implementar | 1 | 51399354883 | 0:32:13 | 204 |
| T-03 | revisar | 1 | 51406728455 | 0:03:33 | 11 |
| T-04 | implementar | 1 | 51409722270 | 0:49:11 | 162 |
| T-04 | revisar | 1 | 51420467197 | 0:04:15 | 12 |
| T-05 | implementar | 1 | 51422308801 | 0:14:44 | 138 |
| T-05 | revisar | 1 | 51426100546 | 0:03:01 | 9 |
| T-05 | corregir | 1 | 51426972357 | 0:07:06 | 71 |
| T-05 | revisar | 1 | 51428831278 | 0:02:30 | 12 |
| T-06 | implementar | 1 | 51429751895 | 0:11:59 | 83 |
| T-06 | revisar | 1 | 51432976357 | 0:03:26 | 12 |
| T-07 | implementar | 1 | 51434676562 | 0:21:27 | 120 |
| T-07 | revisar | 1 | 51439628010 | 0:04:23 | 12 |
| T-09 | implementar | 1 | 51459828027 | 0:33:26 | 180 |
| T-09 | revisar | 1 | 51466445420 | 0:03:58 | 10 |
| T-09 | corregir | 1 | 51467331553 | 0:07:32 | 65 |
| T-09 | corregir | 1 | 51544139201 | 0:08:03 | 90 |
| T-09 | revisar | 1 | 51545880277 | 0:04:45 | 11 |
| T-09 | corregir | 1 | 51546923995 | 0:09:24 | 90 |
| T-09 | revisar | 1 | 51548856547 | 0:03:33 | 12 |
| T-11 | implementar | 1 | 51549734673 | 0:27:42 | 132 |
| T-11 | revisar | 1 | 51555030684 | 0:03:50 | 12 |
| T-13 | implementar | 1 | 51555992942 | 0:33:37 | 143 |
| T-13 | revisar | 1 | 51562216899 | 0:03:48 | 10 |
| T-16 | implementar | 1 | 52372515562 | 0:12:44 | 79 |
| T-16 | implementar | 2 | 52393679837 | 0:26:10 | 128 |
| T-16 | revisar | 1 | 52398481950 | 0:03:02 | 12 |

**Tokens por modelo**

| Modelo | Entrada | Salida | Caché leída | Caché creada |
| --- | --- | --- | --- | --- |
| `claude-opus-5-5` | 2910 | 1460823 | 177301034 | 5015913 |
| `claude-sonnet-5-5` | 1490 | 740848 | 111565612 | 1981513 |

**Disparos de las sesiones**

- T-02 · implementar · intento 1: `sesion-turnos` · 222 de 275

**Denegaciones**

`Bash` 242, `Edit` 6, `Write` 6

**Órdenes denegadas, por programa**

`cd` (31) · `otro` (25) · `cat` (20) · `menairos` (18) · `sed` (16) · `grep` (13) · `ls` (13) · `node` (11) · `python3` (10) · `n3.sh` (9) · `uv` (9) · `git` (8) · `npx` (8) · `rm` (8) · `date` (7) · `mkdir` (6) · `npm` (5) · `for` (4) · `mv` (4) · `jq` (3) · `n1.sh` (3) · `cp` (2) · `find` (2) · `python` (2) · `bash` (1) · `echo` (1) · `printf` (1) · `time` (1) · `timeout` (1)

**Avisos de las sesiones**

1 en total: `n3-sin-dato` 1.

- T-09 · corregir · intento 1: `n3-sin-dato`

**Presupuesto del día**

- 2026-12-23: cerca del tope

**Hito**

Sin disparo: 34 sesiones de las tareas.

## Desviaciones y pendientes

Ninguna.

## Disparadores del método

Estado de cada módulo en `menairos.toml` y su disparador escrito. Los disparadores se evalúan a mano.

| Módulo | Estado | Disparador | Evaluación |
| --- | --- | --- | --- |
| revisor_plan | activo | sin disparador definido | a mano |
| mutante | inactivo | más de 2 versiones incorrectas por tarea, o el árbol se ensucia (5.7) | a mano |
| orquestador | sin efecto | sin disparador definido | a mano |
| auto_merge | sin efecto | sin disparador definido | a mano |

## Ajustes propuestos

Los propone un script sin modelo. Acepta o rechaza cada uno en tu «Request changes» del PR de cierre (`A1: acepto`, `A2: rechazo`): el que no cites queda rechazado, y los aceptados se escriben en `menairos.toml`.

- `A1` · `guardarrailes.sesiones_por_tarea` = 9 <!-- menairos:ajuste id=A1 clave=guardarrailes.sesiones_por_tarea valor=9 -->

## Lecciones del método

Cambia «Ninguna.» por una lista, con un elemento `- …` por lección sobre Menairos: `menairos cierre --aprobar` abre un issue por cada una en el repo de Menairos.

- Una sesión automática puede quedarse sin poder escribir a mitad de trabajo y acabar en «la sesión no terminó», sin causa. En T-16 se denegaron todos los Write y Edit, también en la carpeta de la sesión. Causa probable, sin confirmar: los permisos son relativos (`Edit(./**)`) y la sesión cambió de carpeta.
- Tras un `fallo`, la tarea espera al cron del repaso, que llega tarde: T-16 estuvo parada casi dos horas hasta lanzarlo a mano. Relanzar al publicar el fallo.
- El cierre no comprueba las capturas: `menu.png` salió sin el mueble ni la fuente, porque se hizo antes de cargar las imágenes, y nadie lo avisó.
