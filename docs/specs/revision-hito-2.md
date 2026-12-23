# Revisión del hito 2 — Web y Marcianos

> **Formato:** 2. **Validaciones:** 1. **En curso:** no. **Actualizado:** 2026-12-23.

## Resumen

- V1: vuelta 1, vuelta 2, vuelta final; sin paradas.
- V1: pasada tras las respuestas de Pedro.
- **Tiempo de Pedro:** 23 min (medido: cota superior)
- **Vueltas:** 3
- **Pasadas:** 1
- **Hallazgos:** 39 (ya-cubierto 1, detalle 1, refuerza 6, contradiccion-interna 6, jurisprudencia 2, mejora 8, contradice-pedro 6, alcance-coste-autonomia 2, opciones 1, duda 1, no-converge 5)
- **Hallazgos que le llegaron a Pedro:** 12
- **Revocado por Pedro:** 0 de 23 (0 %)
- **Preguntas que escaló la CLI:** 1 (1 con la propuesta del solucionador)

## De Pedro

Ninguno.

## Resuelto

### detalle

- **V1-R-18** · `docs/specs/hito-2.md` § Pruebas
  **Clase:** detalle
  **Bloqueante:** no
  **Qué pasa:** La validación funcional ejecuta `npm run test -- capas`, pero ninguna tarea tiene asignado el criterio que crea esa comprobación. T-02 introduce la interfaz común y T-07 las primeras reglas reales. Si ambas dan por hecho que corresponde a otra tarea, la orden de cierre queda sin prueba.
  **Cambio:** En docs/specs/hito-2.tareas.yaml, T-02 tiene un criterio nuevo: «Un test `capas` comprueba que ningún fichero de la carpeta de las reglas de los juegos importa React, React Router ni API del navegador; recorre la carpeta entera, así que cubre también los juegos que se añadan después (test `capas`)». T-02 se queda en 8 criterios, porque V1-R-02 le quitó el de encoger en el navegador.
  **Apoyo:** hito-2.md, «Pruebas» («Capas») y «Validación funcional» (`npm run test -- capas`). T-02 crea la interfaz común de las reglas (hito-2.md, «Partida»).
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** sí
  **Estado:** resuelto

### refuerza

- **V1-R-04** · `docs/diseno.md` § Contrato de la API
  **Clase:** refuerza
  **Bloqueante:** B1
  **Qué pasa:** (B1) Los ejemplos compartidos solo describen marcas anteriores, petición y respuesta. Dos casos con las mismas marcas anteriores y la misma petición pueden exigir un `200` o cualquiera de los dos `503`, según el estado de la base. También falta distinguir el arranque con base ausente del arranque con base dañada, cuyo aviso contiene un nombre fechado. T-04 debe reproducir todos los ejemplos y comparar los cuerpos enteros.
  **Cambio:** En docs/specs/cambios-hito-2.md, C17 («Contrato de la API», bloque «Después»), párrafo «Ejemplos del contrato, en un solo sitio». Cada caso lleva ahora: nombre; condiciones de partida (estado de la base: sin base, con las marcas guardadas antes, dañada o que no se puede leer o apartar; si falla la escritura; y la fecha y hora del servidor cuando cambian la respuesta, como la fecha guardada o el nombre de la copia apartada); petición con método, ruta, cabeceras y cuerpo; y respuesta con estado y cuerpo. Se añade: «Dos casos con la misma petición y distinta respuesta se distinguen por sus condiciones de partida».
  **Apoyo:** Decisión de Pedro «Ajustes al contrato» (un solo fichero de ejemplos, que usan los tests del back y del front), hito-2.md, Decisiones de Pedro. Tabla «Estados de la base» de hito-2.md, «Back».
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** sí
  **Estado:** resuelto
- **V1-R-07** · `docs/specs/hito-2.md` § Fin de partida y récords
  **Clase:** refuerza
  **Bloqueante:** B1
  **Qué pasa:** (B1) La tabla del fin manda enviar toda marca de 1 o más y solo contempla respuestas `200`, `503` y fallo de red o tiempo. El contrato rechaza con `400` las superiores a 999 999. Marcianos permite oleadas sin límite y Desminado no fija una duración máxima. Una marca legítima puede dejar la ventana sin transición y desbordar las seis cifras del marcador.
  **Cambio:** En docs/specs/hito-2.md, «Fin de partida y récords», se añade: «Ninguna marca pasa de 999 999, el máximo del contrato y de las 6 cifras del marcador: la puntuación se queda en 999 999 y el cronómetro de Desminado en 99 999,9 s». En la tabla de la ventana de fin, la columna «Llega `503`» pasa a ser «Llega otro error (`503` u otro estado)». Su celda en Guardando dice: «Con `503`, enseña su `mensaje`; con otro estado, «No se ha podido guardar la marca»; pasa a No guardada». Las demás filas ya decían «Se ignora; sigue en …». En docs/specs/hito-2.tareas.yaml, el séptimo criterio de T-13 añade «(la puntuación no pasa de 999 999)» y el séptimo de T-09 añade «el tiempo no pasa de 99 999,9 s».
  **Apoyo:** El contrato limita la marca a un entero de 1 a 999 999 (C17, «Contrato de la API»), y el marcador tiene 6 cifras (hito-2.md, «Fin de partida y récords»). Regla 4: la tabla de estados no puede tener respuestas sin transición.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** sí
  **Estado:** resuelto
- **V1-R-12** · `docs/specs/hito-2.md` § Sonido
  **Clase:** refuerza
  **Bloqueante:** no
  **Qué pasa:** Falta la tabla de estados del sonido. T-15 exige que arranque con el primer gesto y que recuerde el silencio, pero queda sin precisar qué se oye si ese primer gesto es `V` o si se abre la web ya silenciada.
  **Cambio:** En docs/specs/hito-2.md, «Sonido», se añade «Estados del sonido». Al abrir la web, el sonido empieza sin arrancar, activo o silenciado según lo que recuerda el navegador. La tabla tiene cuatro estados (Activo sin arrancar, Silenciado sin arrancar, Activo y Silenciado) y cuatro eventos (tecla o clic que no es `V`, `V`, tecla o clic con el aviso de ventana pequeña, y suceso sonoro), sin celdas vacías. En docs/specs/hito-2.tareas.yaml, el tercer criterio de T-15 termina ahora en «(test `sonido` parametrizado por fila de la tabla de sonido)».
  **Apoyo:** Regla 4 (tabla de estados para todo lo que tiene dos estados o más). Decisión de Pedro «`V` y CU-10 entran con T-15» (hito-2.md, Decisiones de Pedro).
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** sí
  **Estado:** resuelto
- **V1-R-30** · `docs/specs/hito-2.tareas.yaml` § T-13
  **Clase:** refuerza
  **Bloqueante:** no
  **Qué pasa:** Ningún criterio comprueba los sucesos de Marcianos. T-15 comprueba el sonido que corresponde a un suceso recibido, pero podría pasar aunque el juego nunca emitiese disparo o explosión. Los otros tres juegos sí comprueban sus sucesos.
  **Cambio:** En docs/specs/hito-2.tareas.yaml, T-13, al final del criterio del escudo, las vidas, el fin y la oleada, antes de "(test)", añadido: "; disparo, explosión, impacto, vida perdida, oleada nueva y fin dan sus sucesos, uno por cada hecho que los provoca". Los sucesos son los mismos de la lista de docs/specs/hito-2.md, «Marcianos» ("Sucesos: disparo, explosión (enemigo), impacto (nave), vida perdida, oleada nueva y fin."). T-13 sigue teniendo 8 criterios.
  **Apoyo:** docs/specs/hito-2.md, «Marcianos» (lista de sucesos), y lo que ya piden a sus juegos T-07, T-09 y T-11 en docs/specs/hito-2.tareas.yaml («comer y el fin dan sus sucesos», «descubrir, bandera, mina y ganar dan sus sucesos», «Girar, fijar, línea completa (con su número) y fin dan sus sucesos»); sin ese criterio, el test de sonido de T-15 pasaría aunque Marcianos no emitiese nada.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto
- **V1-R-06** · `docs/specs/hito-2.md` § Marcianos
  **Clase:** refuerza
  **Bloqueante:** B1
  **Qué pasa:** (B1) Falta la tabla de estados del escudo y las vidas. No se resuelve qué ocurre si en el mismo paso muere el último enemigo y la nave pierde la última vida, o si un enemigo alcanza `y = 216` y recibe un disparo. Según el orden elegido cambian el fin, la puntuación y la aparición de otra oleada.
  **Cambio:** En docs/specs/hito-2.md, «Marcianos», tras «Fin», dos viñetas nuevas. La primera, «Orden de cada paso de 1/120 s»: (1) se mueven la nave, la formación y los disparos; (2) el disparo propio contra los enemigos; (3) los disparos enemigos contra la nave, uno a uno; (4) fin; (5) si no ha habido fin y no quedan enemigos, oleada nueva. Dice también los dos casos del hallazgo: si mueren el último enemigo y la última vida, cuentan los puntos, hay fin y no hay oleada; un enemigo alcanzado al llegar a y = 216 muere y no da fin. La segunda, «Estados de la nave», con su tabla: Vulnerable (escudo de 2 a 5 / escudo 1 con más vidas / escudo 1 en la última vida), Invulnerable y Terminada × impacto, vence el segundo sin daño, un enemigo llega a y = 216 y muere el último enemigo, sin celdas vacías. En docs/specs/hito-2.tareas.yaml, el séptimo criterio de T-13 termina en "(test parametrizado por fila de la tabla de la nave y por el orden del paso)".
  **Apoyo:** Regla de contenido 4 (tabla de estados para lo que tiene dos estados o más); «Escudo y vidas», «Oleadas» y «Fin» de hito-2.md, que la tabla no cambia.
  **Depende de:** V1-R-05
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto
- **V1-R-27** · `docs/specs/hito-2.md` § Estados de la partida
  **Clase:** refuerza
  **Bloqueante:** no
  **Qué pasa:** Falta la entrada inicial al abrir directamente una ruta de juego con una ventana ya pequeña. La tabla define encoger como cruzar el umbral y solo contempla retirar el aviso cuando ya había algo debajo. Una partida podría empezar a correr oculta hasta el primer cambio de tamaño.
  **Cambio:** En docs/specs/hito-2.md, «Estados de la partida», tras la definición de «encoger» y «agrandar»: "Si la partida empieza con la ventana ya por debajo de 640 × 540 (al abrir o recargar su ruta), empieza detenida, con la pausa y, encima, el aviso, igual que si se hubiera encogido jugando; al agrandar queda la pausa hasta pulsar `P`." En docs/specs/hito-2.tareas.yaml, en el criterio de T-02 sobre perder el foco, antes de "(test `motor`)": "abrir `/juego/NOMBRE` con la ventana por debajo del mínimo deja la partida en la pausa con el aviso encima, sin pasar tiempo al juego, y al agrandar sigue en la pausa". T-02 sigue con 8 criterios.
  **Apoyo:** Regla de contenido 4 (la tabla tiene que decir el estado inicial); CU-04 de C2 (la partida se pausa sola con la ventana pequeña y sigue en pausa hasta que el jugador la reanuda).
  **Depende de:** V1-R-26
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto

### contradiccion-interna

- **V1-R-01** · `docs/specs/hito-2.tareas.yaml` § T-01
  **Clase:** contradiccion-interna
  **Bloqueante:** B4
  **Qué pasa:** (B4) El sexto criterio exige probar el menú con ejemplos de `contrato/` con y sin aviso. T-03 crea el fichero y T-04 añade los casos de récords. T-01 no depende de ninguna de ellas y es la primera tarea del orden previsto.
  **Cambio:** En docs/specs/hito-2.tareas.yaml, en T-01, el sexto criterio dice ahora: «…con un doble de la API que responde con los ejemplos de `contrato/` que crea esta tarea (`GET /api/records` sin aviso y con el aviso de base dañada, con sus condiciones de partida) y con un fallo de red…». Además, "../diseno.md#contrato-de-la-api" entra en su especificación. En T-03, el séptimo criterio dice: «`contrato/` tiene además un caso por cada respuesta de cabeceras y rutas de esta tarea, y `tests/servidor/test_contrato.py` recorre esos casos contra el servidor y compara estado y cuerpo enteros; los de `/api/records` los pasa desde T-04». En T-04, el octavo criterio añade «también los dos de T-01». En docs/specs/hito-2.md, «Back», el texto de T-03 dice ahora: «Añade al fichero de `contrato/` (lo crea T-01 con los dos casos de lectura del menú) los casos de cabeceras y rutas».
  **Apoyo:** Decisión de Pedro «Ajustes al contrato» (los ejemplos van en un solo fichero de `contrato/`, que usan los tests del back y los datos de prueba del front), docs/specs/hito-2.md, Decisiones de Pedro. El orden de construcción empieza por T-01 (hito-2.md, «Objetivo»).
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** sí
  **Estado:** resuelto
- **V1-R-02** · `docs/specs/hito-2.tareas.yaml` § T-02
  **Clase:** contradiccion-interna
  **Bloqueante:** B4
  **Qué pasa:** (B4) Los criterios quinto y octavo exigen probar en el navegador una partida en marcha. La web construida tiene el catálogo vacío hasta T-07, los juegos de prueba están excluidos de esa construcción y Playwright sirve precisamente esa web construida. No hay una partida que abrir.
  **Cambio:** En docs/specs/hito-2.tareas.yaml, en T-02, el sexto criterio dice ahora: «Durante la partida, los `keydown` de las flechas, `Espacio` y `Tab` llegan con `defaultPrevented` (test `motor`)». Sale el criterio de encoger a 600 × 500 en el navegador. En T-07, el tercer criterio y el octavo se han unido en uno («El tablero de 30 × 18 casillas de 8 px y el marcador, con «PUNTOS» y la puntuación de 6 cifras en `#F8C64A`, quedan dentro del lienzo…»), y hay un criterio nuevo de navegador con Víbora en la web construida (tests `partida` y `mueble`): las teclas no desplazan la página ni mueven el foco, y al encoger a 600 × 500 se ve el aviso sobre la pausa, que sigue hasta pulsar `P`. "hito-2.md#estados-de-la-partida" entra en la especificación de T-07, que se queda en 8 criterios.
  **Apoyo:** Decisión de Pedro «El menú solo enseña juegos hechos» (hito-2.md, Decisiones de Pedro): el catálogo real está vacío hasta T-07, así que la web construida no tiene ninguna partida que abrir antes.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** sí
  **Estado:** resuelto
- **V1-R-03** · `docs/specs/hito-2.tareas.yaml` § T-06
  **Clase:** contradiccion-interna
  **Bloqueante:** B4
  **Qué pasa:** (B4) El tercer criterio exige ver diez marcas en el navegador. «Récords» solo presenta juegos del catálogo y en T-06 todavía no hay ninguno. Una respuesta de la API con diez marcas no hace que exista un juego en el catálogo.
  **Cambio:** En docs/specs/hito-2.tareas.yaml sale el tercer criterio de T-06 (diez marcas en el navegador). El criterio nuevo de navegador de T-07 dice además: «…y con 10 marcas de `serpiente` sacadas de `contrato/` (T-07 añade ese caso al fichero), la página «Récords» se ve entera dentro de la pantalla del mueble a 640 × 540». En docs/specs/hito-2.md, «Página «Récords»», se añade: «Con el catálogo vacío (solo antes de T-07) no hay ninguna página de juego: enseña «Sin marcas» y `Esc` vuelve al menú».
  **Apoyo:** Decisión de Pedro «El menú solo enseña juegos hechos» (hito-2.md, Decisiones de Pedro). «Récords» solo presenta juegos del catálogo (hito-2.md, «Fin de partida y récords»).
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** sí
  **Estado:** resuelto
- **V1-R-19** · `docs/specs/hito-2.tareas.yaml` § T-03
  **Clase:** contradiccion-interna
  **Bloqueante:** B1
  **Qué pasa:** (B1) T-03 debe añadir ejemplos al fichero que crea T-01, pero declara `depende_de: []`. Puede empezar antes de que exista el fichero. T-04, que solo depende de T-03, también exige comprobar los dos ejemplos de T-01.
  **Cambio:** En docs/specs/hito-2.tareas.yaml, T-03 queda con `depende_de: [T-02]` y no con [T-01]. Se aplica el cambio de V1-R-25 porque los dos cambios clasificados chocaban, y este resuelve también el hallazgo: T-02 depende de T-01, así que T-03 encuentra el fichero de `contrato/` y T-04, que depende de T-03, tiene los dos ejemplos de T-01.
  **Apoyo:** «Back» de hito-2.md (T-01 crea el fichero de `contrato/` y T-03 lo amplía) y el orden de «Objetivo» de hito-2.md: base, luego back.
  **Depende de:** V1-R-08
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto
- **V1-R-25** · `docs/specs/hito-2.tareas.yaml` § T-03
  **Clase:** contradiccion-interna
  **Bloqueante:** B1
  **Qué pasa:** (B1) La tarea no tiene dependencias, pero debe ampliar el fichero de ejemplos que crea T-01. «Back» de `docs/specs/hito-2.md` exige que ambas tareas escriban en el mismo fichero. El orden de ejecución permitido deja que T-03 empiece sin ese fichero y que ambas ramas lo creen por separado.
  **Cambio:** En docs/specs/hito-2.tareas.yaml, T-03, `depende_de: []` pasa a `depende_de: [T-02]`. Las tareas van en una sola cadena, en el orden de «Objetivo» de hito-2.md y de «Contenido» de docs/hitos.md, y ninguna rama en paralelo crea el mismo fichero de `contrato/`.
  **Apoyo:** «Back» de hito-2.md (T-03 añade al fichero que crea T-01); «Objetivo» de hito-2.md y «Contenido» del hito 2 en docs/hitos.md («en este orden»).
  **Depende de:** V1-R-08, V1-R-24
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto
- **V1-R-35** · `docs/specs/hito-2.tareas.yaml` § T-15
  **Clase:** contradiccion-interna
  **Bloqueante:** no
  **Qué pasa:** Se exige la línea de `V` en la ayuda de cada juego y del menú. T-01 solo define `?` sobre un juego para abrir la ayuda de ese juego. No hay una entrada definida para consultar una ayuda propia del menú, y «Récords» es una opción sobre la que no se abre ninguna.
  **Cambio:** En docs/specs/hito-2.md, «Sonido», "con su línea en la ayuda de cada juego y del menú" pasa a "con su línea en la ayuda de cada juego, la misma tanto si se abre desde el menú como desde la pausa". En docs/specs/hito-2.tareas.yaml, en el tercer criterio de T-15, "en la ayuda de cada juego y del menú" pasa a "en la ayuda de cada juego del catálogo, abierta desde el menú y desde la pausa". No existe una ayuda propia del menú: `?` sobre un juego abre la de ese juego.
  **Apoyo:** «Menú» de hito-2.md, «Base de la web» (`?` sobre un juego abre su ayuda); CU-02 de C2 (las teclas de un juego, antes de jugar o desde la pausa).
  **Depende de:** V1-R-14, V1-R-23
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto

### jurisprudencia

- **V1-R-29** · `docs/specs/hito-2.md` § Marcianos
  **Clase:** jurisprudencia
  **Bloqueante:** no
  **Qué pasa:** No se fija hacia qué lado empieza a moverse la formación ni hacia cuál sale la de una nueva oleada. Dos partidas con la misma semilla y las mismas teclas pueden tener trayectorias opuestas desde el primer paso y cumplir todos los criterios de T-13.
  **Cambio:** Lo responde la decisión de Pedro sobre V1-R-05 (empieza hacia la derecha). Añadido en docs/specs/hito-2.md, «Marcianos», al final de «Movimiento»: "Cada formación, la primera y la de cada oleada, empieza moviéndose hacia la derecha." En docs/specs/hito-2.tareas.yaml, en el criterio de la formación de T-13, después de "(comprobado en la 1, la 2 y la 13)": ", empieza hacia la derecha".
  **Apoyo:** Decisión de Pedro V1-R-05 (docs/specs/hito-2.md, Decisiones de Pedro).
  **Depende de:** V1-R-05
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto

### mejora

- **V1-R-09** · `docs/specs/hito-2.tareas.yaml` § T-01
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** (grande) Introduce más de una pieza nueva con estados. El menú carga el aviso del servidor, la ayuda se abre y se cierra, y el aviso de ventana pequeña bloquea y desbloquea la interacción en todas las páginas.
  **Cambio:** No se parte en esta vuelta: es la primera vez que se marca T-01 como grande, y la regla 5 solo la parte si el revisor la marca dos vueltas seguidas. Si vuelve a salir en la siguiente, se parte. Además, con el arreglo de V1-R-01 la carga del aviso sigue en T-01, pero sus datos ya no dependen de otras tareas. No cuenta en el tope de cinco mejoras.
  **Apoyo:** Regla 5 y «En el bucle»: con `"tarea_grande": "marcada"`, `resuelto` no vale.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** sí
  **Estado:** descartado: No se parte en esta vuelta: es la primera vez que se marca T-01 como grande, y la regla 5 solo la parte si el revisor la marca dos vueltas seguidas. Si vuelve a salir en la siguiente, se parte. Además, con el arreglo de V1-R-01 la carga del aviso sigue en T-01, pero sus datos ya no dependen de otras tareas. No cuenta en el tope de cinco mejoras.
- **V1-R-10** · `docs/specs/hito-2.tareas.yaml` § T-13
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** (grande) Introduce varias piezas nuevas con estados independientes. La formación cambia de dirección y oleada, la nave alterna vulnerabilidad e invulnerabilidad y los disparos aparecen, impactan y desaparecen. Sus ocho criterios incluyen además el dibujo y el marcador.
  **Cambio:** No se parte en esta vuelta: es la primera vez que se marca T-13 como grande, y la regla 5 solo la parte si el revisor la marca dos vueltas seguidas. Si vuelve a salir en la siguiente, se parte. La tabla de la nave de V1-R-06 deja escritas sus transiciones. No cuenta en el tope de cinco mejoras.
  **Apoyo:** Regla 5 y «En el bucle»: con `"tarea_grande": "marcada"`, `resuelto` no vale.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** sí
  **Estado:** descartado: No se parte en esta vuelta: es la primera vez que se marca T-13 como grande, y la regla 5 solo la parte si el revisor la marca dos vueltas seguidas. Si vuelve a salir en la siguiente, se parte. La tabla de la nave de V1-R-06 deja escritas sus transiciones. No cuenta en el tope de cinco mejoras.
- **V1-R-11** · `docs/specs/hito-2.md` § Estados de la partida
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** La fila En marcha × Soltar una flecha elimina la flecha sin poner al día el juego. En Marcianos, si se pulsa y se suelta entre dos fotogramas, se pierde todo el desplazamiento de ese intervalo.
  **Cambio:** En docs/specs/hito-2.md, «Estados de la partida», la fila «En marcha | Soltar una flecha» dice ahora «Poner al día; si termina, fin y nada más. Si no, la quita de las mantenidas | En marcha, o terminada». Ya la prueba el segundo criterio de T-02, que recorre la tabla fila a fila. Es la mejora 1 de 5 de esta vuelta.
  **Apoyo:** Regla 3: cuesta una frase y evita perder el desplazamiento de Marcianos. Es coherente con las demás filas de En marcha, que ponen al día antes de actuar (hito-2.md, «Estados de la partida»).
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** sí
  **Estado:** resuelto
- **V1-R-17** · `docs/specs/hito-2.tareas.yaml` § T-16
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** El recorrido exige terminar cada juego con una marca que después aparezca en «Récords». Las semillas son fijas, las respuestas simuladas solo pueden proceder de `contrato/` y T-04 no exige ejemplos con las marcas alcanzables en esos recorridos. Es probable que quien haga T-16 tenga que decidir si puede ampliar el fichero compartido y sus comprobaciones del back.
  **Cambio:** En docs/specs/hito-2.md, «Back», tras T-04, se añade el punto «Casos nuevos del contrato»: «cualquier tarea que necesite otro caso (T-07, con 10 marcas de `serpiente`; T-16, con las marcas de sus partidas con semilla fija) lo añade al mismo fichero de `contrato/` sin cambiar el contrato, con sus condiciones de partida, y `test_contrato.py` lo pasa también contra el servidor». En docs/specs/hito-2.tareas.yaml, el primer criterio de T-16 añade «los casos que falten se añaden a `contrato/` y los pasa `test_contrato.py`». Es la mejora 2 de 5 de esta vuelta.
  **Apoyo:** Regla 3: cuesta una frase y evita una duda probable en T-16. Decisión de Pedro «Ajustes al contrato» (un solo fichero de ejemplos para el back y el front), hito-2.md, Decisiones de Pedro.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** sí
  **Estado:** resuelto
- **V1-R-22** · `docs/specs/hito-2.tareas.yaml` § T-07
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** El nuevo criterio exige añadir un ejemplo de respuesta de la API con diez marcas, pero la tarea no cita el contrato que establece el formato y las condiciones de partida de esos ejemplos.
  **Cambio:** Añadido "../diseno.md#contrato-de-la-api" a `especificacion` de T-07 en docs/specs/hito-2.tareas.yaml. Es la misma ancla que ya usan T-01, T-03, T-05, T-06 y T-16, así que la tarea que añade el caso de 10 marcas de `serpiente` a `contrato/` tiene el formato y las condiciones de partida de los ejemplos. Es la mejora 1 de 5 de esta vuelta.
  **Apoyo:** Regla 3 (cuesta una línea y evita un ejemplo de contrato mal formado); el último criterio de T-07 pide añadir ese caso a `contrato/`.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** sí
  **Estado:** resuelto
- **V1-R-34** · `docs/specs/hito-2.md` § Marcianos
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** T-13 puede detenerse al resolver un paso en el que el último enemigo muere y un disparo enemigo agota la última vida. «Oleadas» exige crear otra formación y «Fin» exige terminar. El orden afecta al estado final y a los sucesos que recibirá T-15.
  **Cambio:** Lo cierra el arreglo de V1-R-06. En su orden del paso, el fin (4) va antes de la oleada nueva (5), y su frase dice que, si coinciden la muerte del último enemigo y la pérdida de la última vida, cuentan los puntos y hay fin, pero no sale otra oleada ni su suceso. La tabla de estados de la nave y el criterio de T-13, parametrizado por el orden del paso, lo prueban. No hace falta otra frase ni otro criterio.
  **Apoyo:** El arreglo de V1-R-06 en «Marcianos» de hito-2.md y en el séptimo criterio de T-13 (regla 3: no se gasta una mejora en lo que ya queda cubierto).
  **Depende de:** V1-R-05
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** descartado: Lo cierra el arreglo de V1-R-06. En su orden del paso, el fin (4) va antes de la oleada nueva (5), y su frase dice que, si coinciden la muerte del último enemigo y la pérdida de la última vida, cuentan los puntos y hay fin, pero no sale otra oleada ni su suceso. La tabla de estados de la nave y el criterio de T-13, parametrizado por el orden del paso, lo prueban. No hace falta otra frase ni otro criterio.

### contradice-pedro

- **V1-R-13** · `docs/producto.md` § Criterios de éxito
  **Clase:** contradice-pedro
  **Bloqueante:** no
  **Qué pasa:** El cambio C5 exige que Pedro juzgue el sonido en la parada que sigue a cada juego. C4 y los riesgos de diseño también sitúan allí esa comprobación. Contexto: Los cambios C4, C5 y C20 dicen que el sonido se juzga en la parada de cada juego, pero el sonido no existe hasta T-15, que va detrás de la última parada. «Paradas» de hito-2.md ya no menciona el sonido, y la validación funcional lo deja en un 👁 final.
  **Cambio:** Decisión de Pedro (responde): como a), pero el sonido lo juzgo en T-15, antes de fusionarla (V1-R-14), y lo confirmo al validar el hito. Las cuatro paradas juzgan aspecto, controles y gusto. No hay parada de sonido nueva.
  **Opciones:**
  - **a)** Las cuatro paradas juzgan aspecto, controles y gusto, y el sonido de los cuatro juegos se juzga una vez, al terminar T-15. Se corrigen C4, C5 y la fila de C20 en docs/specs/cambios-hito-2.md **Consecuencia:** Coincide con su decisión sobre `V` y con el orden del hito. El sonido se juzga una sola vez.
  - **b)** Cada tarea de juego trae sus sonidos y cada parada los juzga; T-15 solo añade `V` y los de la ventana de fin **Consecuencia:** Cambia su decisión de que `V` entra con T-15 (habría sonido sin poder quitarlo hasta el final) y encarece cada tarea de juego.
  - **c)** Una parada de sonido nueva, manual, tras T-15 **Consecuencia:** El sonido tiene su propio momento de juicio, pero el hito pasa a 17 tareas.
  **Recomendación:** a), porque respeta su decisión sobre `V` y el orden, y solo corrige el texto de producto y diseño.
  **Apoyo:** Respuesta de Pedro al informe de la validación.
  **Depende de:** ninguno
  **Decidido por:** pedro
  **Estado:** resuelto
- **V1-R-15** · `docs/diseno.md` § Aspecto
  **Clase:** contradice-pedro
  **Bloqueante:** no
  **Qué pasa:** C18 exige bandas negras a los lados de la capa 4:3 y también que el fondo del juego cubra el hueco entero. El hueco mide 610 × 427 px y la capa 4:3 ocupa aproximadamente 569 × 427 px. Quedan unos 41 px de ancho cuyo aspecto se describe de dos maneras. Contexto: El hueco mide 610 × 427 px y la capa 4:3, unos 569 × 427; sobran unos 41 px de ancho. Los fondos son 4:3 (1024 × 768), y Pedro juzga el resultado en las cuatro paradas.
  **Cambio:** Decisión de Pedro (responde): opción a) El fondo cubre solo la capa 4:3 y las bandas laterales son negras. Se corrige en C18 «El fondo del juego cubre el hueco entero» por «El fondo del juego cubre la capa del juego entera»
  **Opciones:**
  - **a)** El fondo cubre solo la capa 4:3 y las bandas laterales son negras. Se corrige en C18 «El fondo del juego cubre el hueco entero» por «El fondo del juego cubre la capa del juego entera» **Consecuencia:** Coincide con hito-2.md y con las imágenes 4:3, sin deformarlas. Se ven dos bandas negras de unos 20 px.
  - **b)** El fondo cubre el hueco entero, también detrás de las bandas, y la capa del juego sigue en 4:3. Se corrigen «Mueble» y «Disposición» de hito-2.md **Consecuencia:** No hay bandas negras, pero la imagen 4:3 hay que recortarla o estirarla para llenar 1,43:1.
  **Recomendación:** a), porque las imágenes ya son 4:3 y es lo que dicen hito-2.md y sus criterios.
  **Apoyo:** Respuesta de Pedro al informe de la validación.
  **Depende de:** ninguno
  **Decidido por:** pedro
  **Estado:** resuelto
- **V1-R-16** · `docs/specs/hito-2.md` § Base de la web
  **Clase:** contradice-pedro
  **Bloqueante:** no
  **Qué pasa:** La base prescribe bandas negras y «Juegos» manda cubrir el lienzo entero con la imagen del juego. A diferencia de C18, permite que el fondo termine en el borde del lienzo. La diferencia afecta a las imágenes que Pedro juzgará en las cuatro paradas. Contexto: hito-2.md y C18 describen de forma distinta lo que se ve a los lados de la capa del juego. Afecta a lo que Pedro juzga en las cuatro paradas.
  **Cambio:** Decisión de Pedro (responde): opción a) Bandas negras y fondo solo en la capa 4:3; se ajusta C18 «Aspecto» para que diga lo mismo que hito-2.md
  **Opciones:**
  - **a)** Bandas negras y fondo solo en la capa 4:3; se ajusta C18 «Aspecto» para que diga lo mismo que hito-2.md **Consecuencia:** Los dos documentos describen el mismo resultado, y las imágenes 4:3 no se deforman.
  - **b)** Fondo en todo el hueco; se ajustan «Mueble» y «Disposición» de hito-2.md **Consecuencia:** Sin bandas, con la imagen recortada o estirada a 1,43:1.
  **Recomendación:** a), por lo mismo que en V1-R-15.
  **Apoyo:** Respuesta de Pedro al informe de la validación.
  **Depende de:** ninguno
  **Decidido por:** pedro
  **Estado:** resuelto
- **V1-R-26** · `docs/specs/hito-2.md` § Estados de la partida
  **Clase:** contradice-pedro
  **Bloqueante:** B2
  **Qué pasa:** (B2) En la fila de confirmación, perder el foco no hace nada y cancelar con `N` o `Esc` reanuda si debajo estaba la partida. Así, abrir la confirmación, cambiar de pestaña, volver y cancelarla permite seguir jugando sin pulsar `P`. También ocurre al encoger y agrandar durante esa confirmación. CU-04 y «Flujo de la web y teclas» exigen que la pausa se mantenga hasta reanudarla. Contexto: En «Estados de la partida», con la confirmación abierta, perder el foco o encoger no cambia nada, y después «N» o «Esc» reanudan la partida sin `P`. V1 R-23 (terminal) dejaba la pila tal cual; CU-04 pide que siga en pausa hasta que el jugador la reanude.
  **Cambio:** Decisión de Pedro (responde): opción a) En «Estados de la partida» de hito-2.md, filas nuevas: con la confirmación abierta sobre la partida, perder el foco, ocultarse la pestaña o encoger meten la pausa debajo de la confirmación, y «N» o «Esc» llevan a la pausa. Se comprueba en el test `motor` de T-02
  **Opciones:**
  - **a)** En «Estados de la partida» de hito-2.md, filas nuevas: con la confirmación abierta sobre la partida, perder el foco, ocultarse la pestaña o encoger meten la pausa debajo de la confirmación, y «N» o «Esc» llevan a la pausa. Se comprueba en el test `motor` de T-02 **Consecuencia:** Se cumple CU-04 también en este caso. En la web, encoger con la confirmación abierta ya no deja la pila igual que la dejaba V1 R-23 en la terminal.
  - **b)** Dejar la tabla como está y añadir a CU-04 (C2) y a «Flujo de la web y teclas» (C8) que cancelar una confirmación abierta jugando reanuda la partida, aunque entretanto se haya perdido el foco o encogido la ventana **Consecuencia:** Funciona igual que el hito 1. Al volver a la pestaña, un «N» deja la partida corriendo sin pulsar `P`.
  **Recomendación:** a), porque la pérdida de foco es nueva en la web, el hito 1 no la tenía, y CU-04, reabierto en este hito, pide que la partida siga en pausa hasta que el jugador la reanude.
  **Apoyo:** Respuesta de Pedro al informe de la validación.
  **Depende de:** ninguno
  **Decidido por:** pedro
  **Estado:** resuelto
- **V1-R-32** · `docs/producto.md` § Criterios de éxito
  **Clase:** contradice-pedro
  **Bloqueante:** no
  **Qué pasa:** El cambio C5 exige que Pedro juzgue el sonido en la parada que sigue a cada juego. C4 también lo exige en «Restricciones» y C20 de `docs/diseno.md` lo repite en «Riesgos». Las cuatro paradas terminan antes de T-15, que introduce el sonido y depende de la última. ¿Cuándo debe darse por bueno el sonido? Contexto: C4 y C5 (producto.md) y C20 (diseno.md, «Riesgos») dicen que Pedro juzga el sonido en la parada de cada juego, pero el sonido llega con T-15, después de las cuatro paradas. «Validación funcional» de hito-2.md y el paso 7 de la demo de docs/hitos.md ya lo juzgan al final.
  **Cambio:** Decisión de Pedro (responde): como a), pero el sonido lo juzgo en T-15, antes de fusionarla (V1-R-14), y lo confirmo al validar el hito. Las cuatro paradas juzgan aspecto, controles y gusto. No hay parada de sonido nueva.
  **Opciones:**
  - **a)** Mantener el orden. En cambios-hito-2.md: C4, "el parecido con las imágenes y si se juega con gusto los juzga Pedro en una parada tras cada juego; el sonido, al validar el hito"; C5, "Juicio de Pedro: el parecido con sus imágenes y que cada juego se juega con gusto, en la parada que sigue a cada juego; el sonido, al validar el hito, tras la tarea de sonido"; C20, en el riesgo del sonido, "Lo juzga Pedro al validar el hito." **Consecuencia:** No cambia ninguna tarea. En las paradas no se juzga el sonido.
  - **b)** Añadir una parada de sonido (`modo: manual`) después de T-15 **Consecuencia:** El hito pasa a 17 tareas y cambian «Contenido» y «Criterios de salida» de docs/hitos.md. Pedro dedica más tiempo, pero puede pedir ajustes del sonido en un PR, como con los juegos.
  **Recomendación:** a), porque la preparación ya pone el sonido después de la última parada y su juicio ya está en la validación funcional del hito.
  **Apoyo:** Respuesta de Pedro al informe de la validación.
  **Depende de:** ninguno
  **Decidido por:** pedro
  **Estado:** resuelto
- **V1-R-33** · `docs/diseno.md` § Aspecto
  **Clase:** contradice-pedro
  **Bloqueante:** no
  **Qué pasa:** El cambio C18 pide que las bandas laterales que sobran sean negras y que el fondo del juego cubra el hueco entero. El hueco mide 610 × 427 y la capa 4:3 ocupa aproximadamente 569 × 427, por lo que hay unos 41 px de diferencia. ¿Qué debe verse en esas bandas? Contexto: El hueco mide 610 × 427 (1,43) y la capa 4:3, unos 569 × 427, así que quedan unos 41 px. La contradicción viene de la propia preparación, y quien usa la web ve la diferencia.
  **Cambio:** Decisión de Pedro (responde): opción a) Bandas negras y fondo solo en la capa del juego. En C18 (cambios-hito-2.md), «El fondo del juego cubre el hueco entero» pasa a «El fondo del juego cubre la capa del juego entera; las bandas, negras»
  **Opciones:**
  - **a)** Bandas negras y fondo solo en la capa del juego. En C18 (cambios-hito-2.md), «El fondo del juego cubre el hueco entero» pasa a «El fondo del juego cubre la capa del juego entera; las bandas, negras» **Consecuencia:** Coincide con «Base de la web» y «Juegos». Los fondos, que son 4:3 (1024 × 768), se ven enteros y sin deformar, con dos franjas negras de unos 20 px.
  - **b)** El fondo cubre el hueco entero, con las bandas incluidas, y el lienzo 4:3 va centrado encima **Consecuencia:** No hay franjas negras, pero la imagen 4:3 hay que recortarla o deformarla hasta 1,43. Cambian «Base de la web», «Juegos» y el primer criterio de T-01.
  **Recomendación:** a), porque los fondos son 4:3 y la propia preparación dice que las bandas son negras («son pantalla»).
  **Apoyo:** Respuesta de Pedro al informe de la validación.
  **Depende de:** ninguno
  **Decidido por:** pedro
  **Estado:** resuelto

### alcance-coste-autonomia

- **V1-R-08** · `docs/specs/hito-2.tareas.yaml` § T-03
  **Clase:** alcance-coste-autonomia
  **Bloqueante:** no
  **Qué pasa:** La tarea decide qué peticiones admite el servidor local y comprueba las cabeceras que impiden que otra web escriba marcas. Carece de `critica`, aunque T-04 cita precisamente ese riesgo para justificar su etiqueta. Contexto: T-03 escribe las comprobaciones de `Host`, `Origin`, `Sec-Fetch-Site` y `Content-Type`, que impiden que otra web escriba marcas en el servidor local. Hoy se fusiona sin el OK de Pedro; T-04, que sí es crítica, no revisa ese código.
  **Cambio:** Decisión de Pedro (responde): opción a) T-03 pasa a crítica, con el motivo «Decide quién puede llamar al servidor local: un fallo deja que otra web escriba marcas o lea los ficheros»
  **Opciones:**
  - **a)** T-03 pasa a crítica, con el motivo «Decide quién puede llamar al servidor local: un fallo deja que otra web escriba marcas o lea los ficheros» **Consecuencia:** La barrera de seguridad pasa por Pedro. Hay una espera más de `aprobado-pedro` al principio del hito, y T-04 depende de T-03.
  - **b)** T-03 sigue sin ser crítica, y el motivo de T-04 deja de citar el rechazo de peticiones **Consecuencia:** Una espera menos. El control de acceso se fusiona solo con la revisión automática y sus tests.
  **Recomendación:** a), porque es la única protección frente a otras webs, y el propio motivo de T-04 cuenta con ella.
  **Apoyo:** Respuesta de Pedro al informe de la validación.
  **Depende de:** ninguno
  **Decidido por:** pedro
  **Estado:** resuelto
- **V1-R-14** · `docs/specs/hito-2.tareas.yaml` § T-15
  **Clase:** alcance-coste-autonomia
  **Bloqueante:** no
  **Qué pasa:** La tarea de sonido depende de T-14, la última parada. Además, «Decisiones de Pedro» excluye expresamente el sonido y `V` antes de T-15. Es imposible cumplir en ese orden el juicio de sonido que pide producto en cada parada. Contexto: T-15 se hace en manual en la nube de Claude Code, donde no se oye nada; sus criterios solo comprueban con un doble de Web Audio. Si a Pedro no le gusta un efecto al final, el arreglo llega después de T-16.
  **Cambio:** Decisión de Pedro (responde): opción a) Añadir a T-15: «Pedro escucha cada efecto en su navegador y le suenan bien; si pide cambios, van en el PR de T-15 antes de fusionarlo»
  **Opciones:**
  - **a)** Añadir a T-15: «Pedro escucha cada efecto en su navegador y le suenan bien; si pide cambios, van en el PR de T-15 antes de fusionarlo» **Consecuencia:** Los ajustes de sonido se hacen antes del recorrido final. Pedro tiene que construir la rama en su equipo.
  - **b)** Dejarlo solo en el 👁 final de «Validación funcional» **Consecuencia:** Sin paso extra en T-15, pero un sonido que no gusta se arregla fuera de tarea, al cerrar el hito.
  **Recomendación:** a), porque arreglar el sonido en su propia tarea cuesta menos que hacerlo tras el recorrido completo.
  **Apoyo:** Respuesta de Pedro al informe de la validación.
  **Depende de:** ninguno
  **Decidido por:** pedro
  **Estado:** resuelto

### opciones

- **V1-R-05** · `docs/specs/hito-2.md` § Marcianos
  **Clase:** opciones
  **Bloqueante:** B1
  **Qué pasa:** (B1) La formación no tiene sentido inicial de marcha y las columnas no tienen una referencia horizontal común definida para enemigos de 8, 12 y 16 px. Alinear sus centros o sus bordes cambia los blancos y los choques. T-13 exige comprobar las posiciones de salida y el movimiento de la formación. Contexto: La formación no tiene sentido inicial, y con anchos de 8, 12 y 16 px «columnas cada 24 px» vale tanto para los centros como para los bordes izquierdos. Según cuál se elija, cambian los blancos, los choques y el momento del primer descenso.
  **Cambio:** Decisión de Pedro (responde): opción a) Empieza hacia la derecha; los centros de los enemigos van en x = 88 + 24 × columna (columnas 0 a 6) y el borde de arriba de cada fila en y = 32 + 20 × fila
  **Opciones:**
  - **a)** Empieza hacia la derecha; los centros de los enemigos van en x = 88 + 24 × columna (columnas 0 a 6) y el borde de arriba de cada fila en y = 32 + 20 × fila **Consecuencia:** Las columnas quedan centradas, como en el género. El acorazado sigue empezando con su borde izquierdo en x = 80, así que el texto actual se mantiene.
  - **b)** Empieza hacia la derecha; los bordes izquierdos van en x = 80 + 24 × columna **Consecuencia:** Los enemigos pequeños quedan desplazados a la izquierda dentro de su columna. Es más fácil de calcular, pero se ve menos alineado.
  - **c)** Empieza hacia la izquierda, con los centros alineados como en a) **Consecuencia:** El primer descenso llega antes por el lado izquierdo. Por lo demás, igual que a).
  **Recomendación:** a), porque es lo habitual en el género, encaja con «borde izquierdo en x = 80» y se puede ajustar en la parada T-14.
  **Apoyo:** Respuesta de Pedro al informe de la validación.
  **Depende de:** ninguno
  **Decidido por:** pedro
  **Estado:** resuelto

### duda

- **V1-R-31** · `docs/specs/hito-2.tareas.yaml` § T-01
  **Clase:** duda
  **Bloqueante:** no
  **Qué pasa:** (grande) Tiene ocho criterios e introduce más de una pieza con estados propios. El menú carga los avisos del servidor, la ayuda se abre y se cierra, y el aviso de ventana pequeña bloquea y devuelve los controles. Solo la primera pieza tiene tabla de estados. Contexto: La ayuda del menú y el aviso de ventana pequeña tienen estados, pero solo el aviso del arranque tiene tabla. La tabla sería un arreglo mío (regla 4), pero el bucle no deja dar por resuelto este hallazgo en su primera marca. Añadirla no suma criterios ni piezas a T-01: la ayuda y el aviso ya estaban en la tarea.
  **Cambio:** Decisión de Pedro (responde): opción a) En docs/specs/hito-2.md, «Base de la web», tras «Ventana pequeña» y antes de «Rutas», una tabla de lo que hay encima del menú (Menú, Ayuda y Ventana pequeña × teclas, encoger y agrandar, sin celdas vacías; abrir el menú con la ventana ya pequeña empieza en Ventana pequeña; agrandar retira solo el aviso y deja lo que había debajo), independiente de la del aviso del arranque. En T-01, al final del criterio de `?`, "; cada fila de la tabla de lo que hay encima del menú da lo que dice, incluidos abrir el menú con la ventana ya pequeña y encoger y agrandar con la ayuda abierta, que la deja abierta"
  **Opciones:**
  - **a)** En docs/specs/hito-2.md, «Base de la web», tras «Ventana pequeña» y antes de «Rutas», una tabla de lo que hay encima del menú (Menú, Ayuda y Ventana pequeña × teclas, encoger y agrandar, sin celdas vacías; abrir el menú con la ventana ya pequeña empieza en Ventana pequeña; agrandar retira solo el aviso y deja lo que había debajo), independiente de la del aviso del arranque. En T-01, al final del criterio de `?`, "; cada fila de la tabla de lo que hay encima del menú da lo que dice, incluidos abrir el menú con la ventana ya pequeña y encoger y agrandar con la ayuda abierta, que la deja abierta" **Consecuencia:** Se cumple la regla 4 y quien implementa no tiene que adivinar qué pasa al encoger con la ayuda abierta. T-01 sigue con 8 criterios.
  - **b)** Dejar T-01 como está hasta que vuelva a salir grande **Consecuencia:** No cambia nada en esta vuelta. El hueco de la regla 4 sigue abierto y es probable que el revisor lo vuelva a marcar.
  **Recomendación:** a), porque falta una tabla que pide la regla 4, cuesta poco y no hace más grande T-01.
  **Apoyo:** Respuesta de Pedro al informe de la validación.
  **Depende de:** ninguno
  **Decidido por:** pedro
  **Estado:** resuelto

### no-converge

- **V1-R-23** · `docs/specs/hito-2.tareas.yaml` § T-15
  **Clase:** no-converge
  **Bloqueante:** no
  **Qué pasa:** El criterio exige arrancar el sonido con la primera tecla o clic. En la nueva tabla de «Sonido», las dos filas sin arrancar mantienen ese estado si el primer gesto ocurre con el aviso de ventana pequeña. Los dos requisitos dan resultados distintos para ese gesto. Contexto: La CLI te lo pasa: el revisor lo planteó como pregunta para Pedro.
  **Cambio:** Decisión de Pedro (responde): opción a) Simplificación: manda la tabla de «Sonido» y el criterio la cita en vez de repetirla. En docs/specs/hito-2.tareas.yaml, el cuarto criterio de T-15 pasa a decir "Antes de la primera tecla o clic sin el aviso de ventana pequeña no se toca nada ni hay errores en la consola; con ella, el sonido arranca, como dice la tabla de hito-2.md#sonido (test `sonido` y test de navegador)". En docs/specs/hito-2.md, «Sonido», la viñeta «Antes de un gesto» pasa a decir "hasta la primera tecla o clic sin el aviso de ventana pequeña, no suena nada y no hay ningún error en la consola (con el aviso no responde ninguna tecla, así que ese gesto no cuenta)".
  **Opciones:**
  - **a)** Simplificación: manda la tabla de «Sonido» y el criterio la cita en vez de repetirla. En docs/specs/hito-2.tareas.yaml, el cuarto criterio de T-15 pasa a decir "Antes de la primera tecla o clic sin el aviso de ventana pequeña no se toca nada ni hay errores en la consola; con ella, el sonido arranca, como dice la tabla de hito-2.md#sonido (test `sonido` y test de navegador)". En docs/specs/hito-2.md, «Sonido», la viñeta «Antes de un gesto» pasa a decir "hasta la primera tecla o clic sin el aviso de ventana pequeña, no suena nada y no hay ningún error en la consola (con el aviso no responde ninguna tecla, así que ese gesto no cuenta)". **Consecuencia:** Se escribe en la pasada, como propone el solucionador.
  - **b)** Dejar los documentos como están **Consecuencia:** No cambia nada: lo que señala el hallazgo sigue como está.
  **Recomendación:** a), es lo que propone el solucionador: docs/specs/hito-2.md «Base de la web», viñeta «Ventana pequeña» («no responde ninguna tecla»), y la tabla de «Sonido». Decisión de Pedro V2 R-33 de docs/specs/hito-1.md («Con «Agranda la terminal» no responde ninguna tecla»). No cambia lo que oye el usuario: con el aviso no hay ningún suceso sonoro.
  **Apoyo:** Respuesta de Pedro al informe de la validación.
  **Depende de:** ninguno
  **Decidido por:** pedro
  **Estado:** resuelto
- **V1-R-24** · `docs/specs/hito-2.tareas.yaml` § T-03
  **Clase:** no-converge
  **Bloqueante:** B3
  **Qué pasa:** (B3) Falta `critica: true`. Esta tarea establece quién puede acceder al servidor local y rechaza peticiones de otras webs. «Riesgos» de `docs/diseno.md` identifica expresamente la posibilidad de introducir marcas falsas si fallan esas comprobaciones. La etiqueta de T-04 no cubre el PR anterior que incorpora las protecciones. Contexto: T-03 hace las comprobaciones de `Host`, `Origin`, `Sec-Fetch-Site` y `Content-Type`, que «Riesgos» relaciona con las marcas falsas. Solo T-04 es crítica. La preparación solo pide que sea crítica la tarea de récords, y T-03 ya tuvo hallazgos en la vuelta anterior.
  **Cambio:** Decisión de Pedro (responde): opción a) En docs/specs/hito-2.tareas.yaml, T-03 lleva `critica: true` y `motivo_critica: "Hace las comprobaciones de origen que impiden que otra web meta marcas falsas en los récords («Riesgos» de diseno.md)."`
  **Opciones:**
  - **a)** En docs/specs/hito-2.tareas.yaml, T-03 lleva `critica: true` y `motivo_critica: "Hace las comprobaciones de origen que impiden que otra web meta marcas falsas en los récords («Riesgos» de diseno.md)."` **Consecuencia:** Un PR más espera `aprobado-pedro`. Ninguna protección del servidor entra sin el OK de Pedro.
  - **b)** Dejarlo como está: T-03 no es crítica **Consecuencia:** No hay que esperar más. El código de las comprobaciones se fusiona sin el OK de Pedro, aunque no se puede escribir nada hasta T-04, que sí es crítica y cuyo motivo ya habla de las peticiones que hay que rechazar.
  - **c)** Pasar los criterios de cabeceras de T-03 a T-04 **Consecuencia:** Quedan dentro de la tarea crítica sin añadir otra, pero T-04 pasa de 8 criterios y queda grande (regla 5).
  **Recomendación:** a), porque es el cambio más sencillo y deja la protección que señala «Riesgos» bajo la revisión de Pedro sin hacer más grande T-04.
  **Apoyo:** Respuesta de Pedro al informe de la validación.
  **Depende de:** ninguno
  **Decidido por:** pedro
  **Estado:** resuelto
- **V1-R-20** · `docs/specs/hito-2.md` § Fin de partida y récords
  **Clase:** no-converge
  **Bloqueante:** no
  **Qué pasa:** Con el catálogo vacío se exige «Sin marcas», pero la celda Cargando × Llegan tablas con alguna marca manda enseñar un juego inexistente. La API puede devolver marcas de cualquiera de sus cuatro juegos aunque el catálogo esté vacío. La celda Vacía × `←` o `→` también manda cambiar de juego.
  **Cambio:** Simplificada la tabla de «Récords» en docs/specs/hito-2.md, «Fin de partida y récords»: se juntan Vacía y Con datos, que se ven igual, y la tabla se queda con tres estados (Cargando, Con datos, Con error) y una sola columna «Llegan las tablas». La celda Cargando × Llegan las tablas dice "Enseña el primer juego del catálogo con sus marcas, o «Sin marcas»; con el catálogo vacío, solo «Sin marcas»; pasa a Con datos". La celda Con datos × `←` o `→` dice "Pasa al juego anterior o siguiente del catálogo; en los extremos, o con el catálogo vacío, nada; sigue en Con datos". Las demás celdas siguen como estaban y ninguna queda vacía. A la frase del catálogo vacío se ha añadido "`←` y `→` no hacen nada, y las marcas de juegos que no están en el catálogo no se enseñan". En docs/specs/hito-2.tareas.yaml, el primer criterio de T-06 dice ahora "(Cargando, Con datos y Con error, con «Reintentar»)". Ningún otro documento de la especificación nombraba el estado Vacía.
  **Apoyo:** Regla 4 (tabla de estados sin celdas vacías); «Página «Récords»» de hito-2.md («solo los del catálogo»); decisión de Pedro «El menú solo enseña juegos hechos» (hito-2.md): la simplificación la refuerza y no cambia lo que ve el usuario.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** sí
  **Estado:** resuelto
- **V1-R-21** · `docs/specs/hito-2.tareas.yaml` § T-02
  **Clase:** no-converge
  **Bloqueante:** no
  **Qué pasa:** El nuevo criterio de `capas` solo comprueba importaciones. Las reglas podrían usar directamente `window` o `document` y pasar la comprobación pese a depender del navegador.
  **Cambio:** El criterio `capas` de T-02 en docs/specs/hito-2.tareas.yaml dice ahora "Un test `capas` comprueba que ningún fichero de la carpeta de las reglas de los juegos importa React, React Router ni API del navegador, ni usa sus objetos globales (`window`, `document`, `navigator`, `localStorage`, `requestAnimationFrame` y Web Audio); recorre la carpeta entera, así que cubre también los juegos que se añadan después (test `capas`)". En docs/specs/hito-2.md, «Pruebas», la viñeta «Capas» dice "no importan React, React Router ni nada del navegador, ni usan sus objetos globales". T-02 sigue con 8 criterios.
  **Apoyo:** «Pruebas», viñeta «Capas», de hito-2.md (las reglas no dependen del navegador); regla 1: el criterio dice la invariante entera. No cambia ni el alcance ni ninguna decisión de Pedro.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** sí
  **Estado:** resuelto
- **V1-R-28** · `docs/specs/hito-2.md` § Fin de partida y récords
  **Clase:** no-converge
  **Bloqueante:** no
  **Qué pasa:** La tabla de «Récords» reúne en Con datos las marcas visibles, el juego sin marcas y el catálogo vacío. Falta el estado Vacía y su transición al cambiar de un juego sin marcas a otro con marcas. T-06 tampoco exige comprobar ese cambio.
  **Cambio:** Simplifico en vez de añadir un estado Vacía. En docs/specs/hito-2.md, «Fin de partida y récords», tras la tabla de «Récords», añadida la frase: "En Con datos, qué juego se enseña y si tiene marcas no es otro estado: `←` y `→` solo cambian el juego que se ve, y «Sin marcas» es lo que se ve de un juego sin marcas o con el catálogo vacío." En docs/specs/hito-2.tareas.yaml, T-06, segundo criterio, antes de "(test `records`)", añadido: "; con un catálogo de prueba, `←` y `→` pasan de un juego con «Sin marcas» a uno con marcas y vuelven, y con el catálogo vacío se ve «Sin marcas» y `←` y `→` no hacen nada". La tabla no cambia y no tiene celdas vacías; T-06 sigue con 2 criterios.
  **Apoyo:** Regla 4 (la tabla de «Récords» ya cubre cada estado × evento, y la fila Con datos × `←`/`→` ya dice qué pasa en los extremos y con el catálogo vacío) y la descripción de la «Página «Récords»» en docs/specs/hito-2.md, que ya trata «Sin marcas» como contenido de la página y no como estado. La pieza tuvo hallazgos en la vuelta anterior, así que se simplifica en vez de parchearla.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto

## Sin resolver

- **V1-R-36** · `docs/specs/hito-2.md` § Marcianos
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** El nuevo orden del paso omite el vencimiento del segundo sin daño, aunque la tabla de la nave lo incluye. Un impacto justo al cumplirse ese segundo puede quitar un segmento o ignorarse según cuándo se procese el vencimiento.
  **Cambio:** En docs/specs/hito-2.md, «Marcianos», viñeta «Orden de cada paso de 1/120 s», el paso (1) pasaría a decir "(1) se mueven la nave, la formación y los disparos, y corre el segundo sin daño: si se cumple en este paso, la nave vuelve a ser vulnerable antes de los impactos de (3)". Al final de la frase «Así, …» se añadiría "; y un impacto en el paso en que se cumple el segundo sin daño quita un segmento". La tabla «Estados de la nave» no cambia: su columna «Vence el segundo sin daño» ya existe y su cabecera remite a este orden.
  **Apoyo:** Regla de contenido 3 (cuesta una frase y evita un fallo probable: el test de T-13 «parametrizado por fila de la tabla de la nave y por el orden del paso» no tendría un resultado único). Ninguna decisión de Pedro lo toca, y la diferencia de 1/120 s no se nota al jugar. Es la mejora 1 de 2 de esta vuelta.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** sin-resolver
- **V1-R-37** · `docs/specs/hito-2.md` § Marcianos
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** El nuevo orden tampoco sitúa el disparo enemigo que toca por intervalo. Si en ese paso muere el último enemigo de una columna, puede disparar antes de morir o quedar excluido de la elección.
  **Cambio:** En docs/specs/hito-2.md, «Marcianos», viñeta «Orden de cada paso de 1/120 s», entre el paso (4) y el antiguo (5) iría un paso nuevo: "(5) si no ha habido fin y toca un disparo enemigo por intervalo, dispara (si hay menos de 3 en vuelo) el enemigo vivo más bajo de una columna elegida con la semilla entre las que aún tienen alguno; si no queda ninguno, ese disparo no sale". El antiguo (5) pasaría a ser "(6) si no ha habido fin y no quedan enemigos, oleada nueva". A la frase «Así, …» se añadiría "; un enemigo que muere en un paso ya no dispara en él".
  **Apoyo:** Regla de contenido 3 (una frase que evita resultados distintos según quién implemente, en el test de T-13 «por el orden del paso»). Concuerda con «Disparos enemigos» («entre las que tienen alguno») y con «Fin». Ninguna decisión de Pedro lo toca. Es la mejora 2 de 2 de esta vuelta.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** sin-resolver
- **V1-R-38** · `docs/specs/hito-2.tareas.yaml` § T-01
  **Clase:** ya-cubierto
  **Bloqueante:** no
  **Qué pasa:** (grande) La tarea exige comprobar dos piezas nuevas con estados independientes: el aviso del arranque y lo que hay encima del menú. Cada una tiene su propia tabla en «Base de la web».
  **Cambio:** No hay nada que escribir en esta vuelta: lo que pide el hallazgo («marcar T-01 como grande») ya lo hace el bucle con «tarea_grande: marcada», y que se parta si vuelve a salir en la vuelta siguiente ya lo dice la regla 5. Al ser la primera vez que sale, no se parte. T-01 tiene 8 criterios, pero tiene dos piezas nuevas con estados (el aviso del arranque y lo que hay encima del menú, cada una con su tabla en «Base de la web»), así que es grande por la regla 5. Si vuelve a salir marcada, se partirá separando el aviso del arranque y sus casos de `contrato/`. T-01 no es crítica, así que partirla no cambiaría cuáles lo son.
  **Apoyo:** Regla de contenido 5 y la regla del bucle para «tarea_grande: marcada» (la primera vez no se parte y `resuelto` no vale); docs/specs/hito-2.tareas.yaml, T-01.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** sin-resolver
- **V1-R-39** · `docs/specs/cambios-hito-2.md` § C20 · Modificado
  **Clase:** jurisprudencia
  **Bloqueante:** no
  **Qué pasa:** La mitigación del riesgo de sonido sigue diciendo que arranca con la primera tecla o clic. La nueva regla de «Sonido» y el criterio de T-15 excluyen los gestos con el aviso de ventana pequeña.
  **Cambio:** En docs/specs/cambios-hito-2.md, C20, bloque «Después», fila «El sonido no suena o da error», columna «Qué se hace»: "El sonido arranca con la primera tecla o clic; antes no suena y no da error." pasaría a "El sonido arranca con la primera tecla o clic sin el aviso de ventana pequeña; antes no suena y no da error.". Por coherencia, en C8, bloque «Después», «Flujo de la web y teclas», "**Sonido:** suena desde la primera tecla o clic (antes, el navegador no deja)." pasaría a "**Sonido:** suena desde la primera tecla o clic sin el aviso de ventana pequeña (antes, el navegador no deja).". Los bloques «Antes» no se tocan.
  **Apoyo:** Decisión de Pedro V1-R-23 (docs/specs/hito-2.md, Decisiones de Pedro): el sonido empieza con la primera tecla o clic sin el aviso de ventana pequeña. Ya está escrita en «Sonido» de hito-2.md y en el cuarto criterio de T-15, y aquí solo se aplica al diff de diseno.md.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** sin-resolver
