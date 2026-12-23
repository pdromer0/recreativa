# Revisión del hito 2 — Web y Marcianos

> **Formato:** 2. **Validaciones:** 1. **En curso:** sí. **Actualizado:** 2026-12-23.

## Resumen

- **Tiempo de Pedro:** 19 min (medido: cota superior)
- **Vueltas:** 0
- **Pasadas:** 0
- **Hallazgos:** 18 (detalle 1, refuerza 4, contradiccion-interna 1, jurisprudencia 3, mejora 3, contradice-pedro 3, alcance-coste-autonomia 2, opciones 1)
- **Hallazgos que le llegaron a Pedro:** 6
- **Revocado por Pedro:** 0 de 2 (0 %)

## De Pedro

- **V1-R-05** · `docs/specs/hito-2.md` § Marcianos
  **Clase:** opciones
  **Bloqueante:** B1
  **Qué pasa:** (B1) La formación no tiene sentido inicial de marcha y las columnas no tienen una referencia horizontal común definida para enemigos de 8, 12 y 16 px. Alinear sus centros o sus bordes cambia los blancos y los choques. T-13 exige comprobar las posiciones de salida y el movimiento de la formación. Contexto: La formación no tiene sentido inicial, y con anchos de 8, 12 y 16 px «columnas cada 24 px» vale tanto para los centros como para los bordes izquierdos. Según cuál se elija, cambian los blancos, los choques y el momento del primer descenso.
  **Cambio:** ¿Hacia qué lado empieza a moverse cada oleada de Marcianos, y qué punto de cada enemigo se alinea en su columna?
  **Opciones:**
  - **a)** Empieza hacia la derecha; los centros de los enemigos van en x = 88 + 24 × columna (columnas 0 a 6) y el borde de arriba de cada fila en y = 32 + 20 × fila **Consecuencia:** Las columnas quedan centradas, como en el género. El acorazado sigue empezando con su borde izquierdo en x = 80, así que el texto actual se mantiene.
  - **b)** Empieza hacia la derecha; los bordes izquierdos van en x = 80 + 24 × columna **Consecuencia:** Los enemigos pequeños quedan desplazados a la izquierda dentro de su columna. Es más fácil de calcular, pero se ve menos alineado.
  - **c)** Empieza hacia la izquierda, con los centros alineados como en a) **Consecuencia:** El primer descenso llega antes por el lado izquierdo. Por lo demás, igual que a).
  **Recomendación:** a), porque es lo habitual en el género, encaja con «borde izquierdo en x = 80» y se puede ajustar en la parada T-14.
  **Apoyo:** docs/specs/hito-2.md, «Marcianos»: solo dice «borde izquierdo en x = 80» y «columnas cada 24 px», con enemigos de 8, 12 y 16 px. Quien juega nota la diferencia, y T-13 comprueba las posiciones de salida.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** de-pedro
- **V1-R-06** · `docs/specs/hito-2.md` § Marcianos
  **Clase:** refuerza
  **Bloqueante:** B1
  **Qué pasa:** (B1) Falta la tabla de estados del escudo y las vidas. No se resuelve qué ocurre si en el mismo paso muere el último enemigo y la nave pierde la última vida, o si un enemigo alcanza `y = 216` y recibe un disparo. Según el orden elegido cambian el fin, la puntuación y la aparición de otra oleada.
  **Cambio:** En docs/specs/hito-2.md, «Marcianos», añadiría el orden de cada paso de 1/120 s: (1) se mueven la nave, la formación y los disparos; (2) el disparo propio contra los enemigos (el enemigo muere y suma sus puntos); (3) los disparos enemigos contra la nave, uno a uno; (4) fin, sin vidas o con un enemigo vivo cuyo borde de abajo llega a y = 216; (5) si no ha habido fin y no quedan enemigos, oleada nueva. Añadiría también la tabla de la nave, con los estados Vulnerable (escudo de 2 a 5 / escudo 1 con más de una vida / escudo 1 en la última vida), Invulnerable y Terminada, y los eventos «Impacto de un disparo enemigo», «Vence el segundo sin daño», «Un enemigo vivo llega a y = 216» y «Muere el último enemigo». Vulnerable con escudo de 2 a 5: el impacto quita un segmento y sigue. Con escudo 1 y más vidas: pierde una vida, el escudo vuelve a 5 y pasa a Invulnerable. En la última vida: fin y pasa a Terminada. Invulnerable: el disparo desaparece sin quitar nada; al vencer el segundo, vuelve a Vulnerable; con la última oleada vaciada, oleada nueva y sigue Invulnerable. En cualquier estado, el enemigo que llega a y = 216 da fin y pasa a Terminada. Terminada: nada, y sigue Terminada. Ninguna celda queda vacía. Así, si en el mismo paso muere el último enemigo y se pierde la última vida, cuentan los puntos, hay fin y no sale otra oleada; y un enemigo que recibe un disparo al llegar a y = 216 muere y no da fin. En T-13, el séptimo criterio diría «(test parametrizado por fila de la tabla de la nave y por el orden del paso)».
  **Apoyo:** Regla 4 (tabla de estados para lo que tiene dos estados o más; no cuenta en el tope de mejoras). El orden sale del texto actual: «Fin: … un enemigo vivo» y «Oleadas: al morir el último enemigo».
  **Depende de:** V1-R-05
  **Decidido por:** sin-decidir
  **Estado:** aparcado
- **V1-R-08** · `docs/specs/hito-2.tareas.yaml` § T-03
  **Clase:** alcance-coste-autonomia
  **Bloqueante:** no
  **Qué pasa:** La tarea decide qué peticiones admite el servidor local y comprueba las cabeceras que impiden que otra web escriba marcas. Carece de `critica`, aunque T-04 cita precisamente ese riesgo para justificar su etiqueta. Contexto: T-03 escribe las comprobaciones de `Host`, `Origin`, `Sec-Fetch-Site` y `Content-Type`, que impiden que otra web escriba marcas en el servidor local. Hoy se fusiona sin el OK de Pedro; T-04, que sí es crítica, no revisa ese código.
  **Cambio:** ¿Pasa T-03 (servidor y comprobación de origen) a ser crítica, con `critica: true` y esperando `aprobado-pedro`?
  **Opciones:**
  - **a)** T-03 pasa a crítica, con el motivo «Decide quién puede llamar al servidor local: un fallo deja que otra web escriba marcas o lea los ficheros» **Consecuencia:** La barrera de seguridad pasa por Pedro. Hay una espera más de `aprobado-pedro` al principio del hito, y T-04 depende de T-03.
  - **b)** T-03 sigue sin ser crítica, y el motivo de T-04 deja de citar el rechazo de peticiones **Consecuencia:** Una espera menos. El control de acceso se fusiona solo con la revisión automática y sus tests.
  **Recomendación:** a), porque es la única protección frente a otras webs, y el propio motivo de T-04 cuenta con ella.
  **Apoyo:** Cambiar qué tareas son críticas cambia la autonomía. La preparación solo hace crítica «la tarea de récords del back», y el motivo de T-04 cita un riesgo (rechazar peticiones de otras webs) cuyo código está en T-03.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** de-pedro
- **V1-R-13** · `docs/producto.md` § Criterios de éxito
  **Clase:** contradice-pedro
  **Bloqueante:** no
  **Qué pasa:** El cambio C5 exige que Pedro juzgue el sonido en la parada que sigue a cada juego. C4 y los riesgos de diseño también sitúan allí esa comprobación. Contexto: Los cambios C4, C5 y C20 dicen que el sonido se juzga en la parada de cada juego, pero el sonido no existe hasta T-15, que va detrás de la última parada. «Paradas» de hito-2.md ya no menciona el sonido, y la validación funcional lo deja en un 👁 final.
  **Cambio:** ¿Cuándo juzga Pedro el sonido, si llega con T-15, después de las cuatro paradas?
  **Opciones:**
  - **a)** Las cuatro paradas juzgan aspecto, controles y gusto, y el sonido de los cuatro juegos se juzga una vez, al terminar T-15. Se corrigen C4, C5 y la fila de C20 en docs/specs/cambios-hito-2.md **Consecuencia:** Coincide con su decisión sobre `V` y con el orden del hito. El sonido se juzga una sola vez.
  - **b)** Cada tarea de juego trae sus sonidos y cada parada los juzga; T-15 solo añade `V` y los de la ventana de fin **Consecuencia:** Cambia su decisión de que `V` entra con T-15 (habría sonido sin poder quitarlo hasta el final) y encarece cada tarea de juego.
  - **c)** Una parada de sonido nueva, manual, tras T-15 **Consecuencia:** El sonido tiene su propio momento de juicio, pero el hito pasa a 17 tareas.
  **Recomendación:** a), porque respeta su decisión sobre `V` y el orden, y solo corrige el texto de producto y diseño.
  **Apoyo:** Decisión de Pedro «`V` y CU-10 entran con T-15» y el orden de la preparación (sonido tras la última parada), frente a C5 («Juicio de Pedro … en la parada que sigue a cada juego»), C4 («Modo automático») y C20 («Lo juzga Pedro en la parada»), que recogen respuestas de Pedro de las fases 2 a 6.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** de-pedro
- **V1-R-14** · `docs/specs/hito-2.tareas.yaml` § T-15
  **Clase:** alcance-coste-autonomia
  **Bloqueante:** no
  **Qué pasa:** La tarea de sonido depende de T-14, la última parada. Además, «Decisiones de Pedro» excluye expresamente el sonido y `V` antes de T-15. Es imposible cumplir en ese orden el juicio de sonido que pide producto en cada parada. Contexto: T-15 se hace en manual en la nube de Claude Code, donde no se oye nada; sus criterios solo comprueban con un doble de Web Audio. Si a Pedro no le gusta un efecto al final, el arreglo llega después de T-16.
  **Cambio:** ¿Añade T-15 un criterio en el que Pedro escucha el sonido y le da su OK antes de darla por terminada?
  **Opciones:**
  - **a)** Añadir a T-15: «Pedro escucha cada efecto en su navegador y le suenan bien; si pide cambios, van en el PR de T-15 antes de fusionarlo» **Consecuencia:** Los ajustes de sonido se hacen antes del recorrido final. Pedro tiene que construir la rama en su equipo.
  - **b)** Dejarlo solo en el 👁 final de «Validación funcional» **Consecuencia:** Sin paso extra en T-15, pero un sonido que no gusta se arregla fuera de tarea, al cerrar el hito.
  **Recomendación:** a), porque arreglar el sonido en su propia tarea cuesta menos que hacerlo tras el recorrido completo.
  **Apoyo:** Pasar un juicio de Pedro a una tarea cambia qué pasa por él (autonomía). Va con V1-R-13: hoy el único juicio del sonido es el 👁 de «Validación funcional», al final del hito.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** de-pedro
- **V1-R-15** · `docs/diseno.md` § Aspecto
  **Clase:** contradice-pedro
  **Bloqueante:** no
  **Qué pasa:** C18 exige bandas negras a los lados de la capa 4:3 y también que el fondo del juego cubra el hueco entero. El hueco mide 610 × 427 px y la capa 4:3 ocupa aproximadamente 569 × 427 px. Quedan unos 41 px de ancho cuyo aspecto se describe de dos maneras. Contexto: El hueco mide 610 × 427 px y la capa 4:3, unos 569 × 427; sobran unos 41 px de ancho. Los fondos son 4:3 (1024 × 768), y Pedro juzga el resultado en las cuatro paradas.
  **Cambio:** ¿Qué se ve a los lados de la capa del juego, bandas negras o el fondo del juego cubriendo todo el hueco?
  **Opciones:**
  - **a)** El fondo cubre solo la capa 4:3 y las bandas laterales son negras. Se corrige en C18 «El fondo del juego cubre el hueco entero» por «El fondo del juego cubre la capa del juego entera» **Consecuencia:** Coincide con hito-2.md y con las imágenes 4:3, sin deformarlas. Se ven dos bandas negras de unos 20 px.
  - **b)** El fondo cubre el hueco entero, también detrás de las bandas, y la capa del juego sigue en 4:3. Se corrigen «Mueble» y «Disposición» de hito-2.md **Consecuencia:** No hay bandas negras, pero la imagen 4:3 hay que recortarla o estirarla para llenar 1,43:1.
  **Recomendación:** a), porque las imágenes ya son 4:3 y es lo que dicen hito-2.md y sus criterios.
  **Apoyo:** La preparación («3. El mueble») dice las dos cosas, «las dos bandas laterales que sobran quedan en negro» y «El fondo del juego cubre el hueco entero», y C18 («Aspecto») las copia. hito-2.md («Base de la web» y «Juegos · Disposición») solo se queda con las bandas negras.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** de-pedro
- **V1-R-16** · `docs/specs/hito-2.md` § Base de la web
  **Clase:** contradice-pedro
  **Bloqueante:** no
  **Qué pasa:** La base prescribe bandas negras y «Juegos» manda cubrir el lienzo entero con la imagen del juego. A diferencia de C18, permite que el fondo termine en el borde del lienzo. La diferencia afecta a las imágenes que Pedro juzgará en las cuatro paradas. Contexto: hito-2.md y C18 describen de forma distinta lo que se ve a los lados de la capa del juego. Afecta a lo que Pedro juzga en las cuatro paradas.
  **Cambio:** Es la misma pregunta que V1-R-15, y una respuesta vale para las dos: ¿bandas negras a los lados de la capa 4:3, o el fondo del juego cubriendo todo el hueco?
  **Opciones:**
  - **a)** Bandas negras y fondo solo en la capa 4:3; se ajusta C18 «Aspecto» para que diga lo mismo que hito-2.md **Consecuencia:** Los dos documentos describen el mismo resultado, y las imágenes 4:3 no se deforman.
  - **b)** Fondo en todo el hueco; se ajustan «Mueble» y «Disposición» de hito-2.md **Consecuencia:** Sin bandas, con la imagen recortada o estirada a 1,43:1.
  **Recomendación:** a), por lo mismo que en V1-R-15.
  **Apoyo:** La preparación («3. El mueble») dice las dos cosas; hito-2.md («Base de la web», «Juegos · Disposición») se queda con las bandas, y C18 («Aspecto») con las dos.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** de-pedro

## Resuelto

### mejora

- **V1-R-09** · `docs/specs/hito-2.tareas.yaml` § T-01
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** (grande) Introduce más de una pieza nueva con estados. El menú carga el aviso del servidor, la ayuda se abre y se cierra, y el aviso de ventana pequeña bloquea y desbloquea la interacción en todas las páginas.
  **Cambio:** No se parte en esta vuelta: es la primera vez que se marca T-01 como grande, y la regla 5 solo la parte si el revisor la marca dos vueltas seguidas. Si vuelve a salir en la siguiente, se parte. Además, con el arreglo de V1-R-01 la carga del aviso sigue en T-01, pero sus datos ya no dependen de otras tareas. No cuenta en el tope de cinco mejoras.
  **Apoyo:** Regla 5 y «En el bucle»: con `"tarea_grande": "marcada"`, `resuelto` no vale.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** descartado: No se parte en esta vuelta: es la primera vez que se marca T-01 como grande, y la regla 5 solo la parte si el revisor la marca dos vueltas seguidas. Si vuelve a salir en la siguiente, se parte. Además, con el arreglo de V1-R-01 la carga del aviso sigue en T-01, pero sus datos ya no dependen de otras tareas. No cuenta en el tope de cinco mejoras.
- **V1-R-10** · `docs/specs/hito-2.tareas.yaml` § T-13
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** (grande) Introduce varias piezas nuevas con estados independientes. La formación cambia de dirección y oleada, la nave alterna vulnerabilidad e invulnerabilidad y los disparos aparecen, impactan y desaparecen. Sus ocho criterios incluyen además el dibujo y el marcador.
  **Cambio:** No se parte en esta vuelta: es la primera vez que se marca T-13 como grande, y la regla 5 solo la parte si el revisor la marca dos vueltas seguidas. Si vuelve a salir en la siguiente, se parte. La tabla de la nave de V1-R-06 deja escritas sus transiciones. No cuenta en el tope de cinco mejoras.
  **Apoyo:** Regla 5 y «En el bucle»: con `"tarea_grande": "marcada"`, `resuelto` no vale.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** descartado: No se parte en esta vuelta: es la primera vez que se marca T-13 como grande, y la regla 5 solo la parte si el revisor la marca dos vueltas seguidas. Si vuelve a salir en la siguiente, se parte. La tabla de la nave de V1-R-06 deja escritas sus transiciones. No cuenta en el tope de cinco mejoras.

## Sin resolver

- **V1-R-01** · `docs/specs/hito-2.tareas.yaml` § T-01
  **Clase:** contradiccion-interna
  **Bloqueante:** B4
  **Qué pasa:** (B4) El sexto criterio exige probar el menú con ejemplos de `contrato/` con y sin aviso. T-03 crea el fichero y T-04 añade los casos de récords. T-01 no depende de ninguna de ellas y es la primera tarea del orden previsto.
  **Cambio:** Escribiría que T-01 crea el fichero de `contrato/` con los dos casos de lectura que necesita el menú, y que T-03 y T-04 lo amplían. En docs/specs/hito-2.tareas.yaml, T-01, sexto criterio: «…con un doble de la API que responde con los ejemplos de `contrato/` que crea esta tarea (`GET /api/records` sin aviso y con el aviso de base dañada, con sus condiciones de partida) y con un fallo de red…». Añadiría "../diseno.md#contrato-de-la-api" a su especificación. En T-03, séptimo criterio: «`contrato/` tiene además un caso por cada respuesta de cabeceras y rutas de esta tarea, y `tests/servidor/test_contrato.py` recorre esos casos contra el servidor y compara estado y cuerpo enteros; los de `/api/records` los pasa desde T-04». En T-04, octavo criterio: «…y `test_contrato.py` los pasa todos, también los dos de T-01». En docs/specs/hito-2.md, «Back», T-03: «Crea en `contrato/` el fichero de ejemplos…» pasa a «Añade al fichero de `contrato/` (lo crea T-01 con los dos casos de lectura del menú) los casos de cabeceras y rutas».
  **Apoyo:** Decisión de Pedro «Ajustes al contrato» (docs/specs/hito-2.md, Decisiones de Pedro): un solo fichero de `contrato/` para los tests del back y los datos de prueba del front. T-01 no depende de T-03 ni de T-04 (regla 2, B4). No cambia lo que ve el usuario ni qué tareas son críticas.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** abierto
- **V1-R-02** · `docs/specs/hito-2.tareas.yaml` § T-02
  **Clase:** jurisprudencia
  **Bloqueante:** B4
  **Qué pasa:** (B4) Los criterios quinto y octavo exigen probar en el navegador una partida en marcha. La web construida tiene el catálogo vacío hasta T-07, los juegos de prueba están excluidos de esa construcción y Playwright sirve precisamente esa web construida. No hay una partida que abrir.
  **Cambio:** Pasaría a T-07 las comprobaciones de navegador que necesitan una partida real. En docs/specs/hito-2.tareas.yaml, T-02: el criterio de `preventDefault` quedaría como «Durante la partida, los `keydown` de las flechas, `Espacio` y `Tab` llegan con `defaultPrevented` (test `motor`)», y saldría el criterio de encoger a 600 × 500 en el navegador, que ya cubren las filas de la tabla en el test `motor`. El primer criterio sigue como está: con el catálogo vacío se puede comprobar. En T-07, uniría el tercer criterio y el octavo («El tablero de 30 × 18 casillas de 8 px y el marcador, con «PUNTOS» y la puntuación de 6 cifras en `#F8C64A`, quedan dentro del lienzo de 320 × 240 sin solaparse (test con el contexto falso)») y añadiría «Con Víbora en la web construida (tests de navegador `partida` y `mueble`): las flechas, `Espacio` y `Tab` no desplazan la página ni mueven el foco; a 1280 × 720, encoger a 600 × 500 a mitad de partida enseña «Agranda la ventana» sobre la pausa, y volver a 1280 × 720 deja la pausa hasta pulsar `P`». T-07 se queda en 8 criterios, y su especificación suma "hito-2.md#estados-de-la-partida".
  **Apoyo:** Decisión de Pedro «El menú solo enseña juegos hechos» (docs/specs/hito-2.md, Decisiones de Pedro): los juegos de prueba solo existen en los tests y la web construida no los lleva. Regla 5: ninguna tarea pasa de 8 criterios.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** abierto
- **V1-R-03** · `docs/specs/hito-2.tareas.yaml` § T-06
  **Clase:** jurisprudencia
  **Bloqueante:** B4
  **Qué pasa:** (B4) El tercer criterio exige ver diez marcas en el navegador. «Récords» solo presenta juegos del catálogo y en T-06 todavía no hay ninguno. Una respuesta de la API con diez marcas no hace que exista un juego en el catálogo.
  **Cambio:** Pasaría a T-07 la comprobación de navegador con diez marcas. En docs/specs/hito-2.tareas.yaml, T-06, saldría el tercer criterio. En T-07, el criterio de navegador nuevo de V1-R-02 añadiría «…y con 10 marcas de `serpiente` sacadas de `contrato/` (T-07 añade ese caso al fichero; ver V1-R-17), la página «Récords» se ve entera dentro de la pantalla del mueble a 640 × 540». En docs/specs/hito-2.md, «Página «Récords»», añadiría: «Con el catálogo vacío (solo antes de T-07) no hay ninguna página de juego: enseña «Sin marcas» y `Esc` vuelve al menú».
  **Apoyo:** Decisión de Pedro «El menú solo enseña juegos hechos» (docs/specs/hito-2.md, Decisiones de Pedro): «Récords» solo presenta juegos del catálogo, y la web construida no lleva juegos de prueba. Regla 2 (B4).
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** abierto
- **V1-R-04** · `docs/diseno.md` § Contrato de la API
  **Clase:** refuerza
  **Bloqueante:** B1
  **Qué pasa:** (B1) Los ejemplos compartidos solo describen marcas anteriores, petición y respuesta. Dos casos con las mismas marcas anteriores y la misma petición pueden exigir un `200` o cualquiera de los dos `503`, según el estado de la base. También falta distinguir el arranque con base ausente del arranque con base dañada, cuyo aviso contiene un nombre fechado. T-04 debe reproducir todos los ejemplos y comparar los cuerpos enteros.
  **Cambio:** En docs/specs/cambios-hito-2.md, C17 («Contrato de la API», bloque «Después»), en el párrafo «Ejemplos del contrato, en un solo sitio», cambiaría lo que lleva cada caso por: «nombre; condiciones de partida (estado de la base: sin base, con las marcas guardadas antes, dañada o que no se puede leer o apartar; si falla la escritura; y la fecha y hora del servidor cuando cambian la respuesta, como la fecha guardada o el nombre de la copia apartada); petición con método, ruta, cabeceras y cuerpo; y respuesta con estado y cuerpo». Añadiría también: «Dos casos con la misma petición y distinta respuesta se distinguen por sus condiciones de partida».
  **Apoyo:** Decisión de Pedro «Ajustes al contrato» (los ejemplos los usan los tests del back) y C17: los tests del back recorren todos los casos y comparan la respuesta entera, así que cada caso tiene que poder reproducirse (regla 2, B1).
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** abierto
- **V1-R-07** · `docs/specs/hito-2.md` § Fin de partida y récords
  **Clase:** refuerza
  **Bloqueante:** B1
  **Qué pasa:** (B1) La tabla del fin manda enviar toda marca de 1 o más y solo contempla respuestas `200`, `503` y fallo de red o tiempo. El contrato rechaza con `400` las superiores a 999 999. Marcianos permite oleadas sin límite y Desminado no fija una duración máxima. Una marca legítima puede dejar la ventana sin transición y desbordar las seis cifras del marcador.
  **Cambio:** En docs/specs/hito-2.md, «Fin de partida y récords», añadiría: «Ninguna marca pasa de 999 999, el máximo del contrato y de las 6 cifras del marcador: la puntuación se queda en 999 999 y el cronómetro de Desminado en 99 999,9 s». En la tabla de la ventana de fin, la columna «Llega `503`» pasaría a «Llega otro error (`503` u otro estado)». En Guardando: «Con `503`, enseña su `mensaje`; con otro estado, «No se ha podido guardar la marca»; pasa a No guardada». En las demás filas: «Se ignora; sigue en …». En docs/specs/hito-2.tareas.yaml, el séptimo criterio de T-13 añadiría «(la puntuación no pasa de 999 999)» y el séptimo de T-09, «(el tiempo no pasa de 99 999,9 s)».
  **Apoyo:** Regla 4 (sin celdas vacías: hoy un error que no es `503` deja la ventana sin transición). Decisión de Pedro «Bloque reabiertas, P2» (una marca que no se puede escribir se pierde, con el aviso «No se ha podido guardar la marca»). C17 («Contrato de la API»: marca de 1 a 999 999) y «Fin de partida y récords» (6 cifras).
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** abierto
- **V1-R-11** · `docs/specs/hito-2.md` § Estados de la partida
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** La fila En marcha × Soltar una flecha elimina la flecha sin poner al día el juego. En Marcianos, si se pulsa y se suelta entre dos fotogramas, se pierde todo el desplazamiento de ese intervalo.
  **Cambio:** En docs/specs/hito-2.md, «Estados de la partida», la fila «En marcha | Soltar una flecha» pasaría a «Poner al día; si termina, fin y nada más. Si no, la quita de las mantenidas | En marcha, o terminada». El segundo criterio de T-02 ya prueba cada fila. Es la mejora 1 de 5 de esta vuelta.
  **Apoyo:** Regla 3: cuesta una frase y evita un fallo probable (en Marcianos, un toque corto entre dos fotogramas no movería la nave). Así todas las filas de En marcha ponen al día antes de actuar.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** abierto
- **V1-R-12** · `docs/specs/hito-2.md` § Sonido
  **Clase:** refuerza
  **Bloqueante:** no
  **Qué pasa:** Falta la tabla de estados del sonido. T-15 exige que arranque con el primer gesto y que recuerde el silencio, pero queda sin precisar qué se oye si ese primer gesto es `V` o si se abre la web ya silenciada.
  **Cambio:** En docs/specs/hito-2.md, «Sonido», añadiría la tabla de estados del sonido. Estado inicial: el que recuerda el navegador, sin arrancar. Estados: Activo sin arrancar, Silenciado sin arrancar, Activo y Silenciado. Eventos: «Tecla o clic que no es `V`», «`V`», «Tecla o clic con el aviso de ventana pequeña» y «Suceso sonoro». Activo sin arrancar: con una tecla o clic, arranca y pasa a Activo; con `V`, arranca, quita el sonido, lo recuerda y pasa a Silenciado; con el aviso, nada y sigue; con un suceso, no suena, no da error y sigue. Silenciado sin arrancar: con una tecla o clic, arranca y sigue en Silenciado; con `V`, arranca, devuelve el sonido, lo recuerda y pasa a Activo; con el aviso, nada y sigue; con un suceso, no suena y sigue. Activo: con una tecla o clic, nada para el sonido y sigue; con `V`, quita el sonido, lo recuerda y pasa a Silenciado; con el aviso, nada y sigue; con un suceso, suena y sigue. Silenciado: con una tecla o clic, nada y sigue; con `V`, devuelve el sonido, lo recuerda y pasa a Activo; con el aviso, nada y sigue; con un suceso, no suena y sigue. En docs/specs/hito-2.tareas.yaml, T-15, el tercer criterio diría «(test `sonido` parametrizado por fila de la tabla de sonido)».
  **Apoyo:** Regla 4 (falta la tabla de estados; no cuenta en el tope de mejoras). Decisión de Pedro «`V` y CU-10 entran con T-15» y «Sonido» de hito-2.md: con el aviso de ventana pequeña no responde ninguna tecla.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** abierto
- **V1-R-17** · `docs/specs/hito-2.tareas.yaml` § T-16
  **Clase:** jurisprudencia
  **Bloqueante:** no
  **Qué pasa:** El recorrido exige terminar cada juego con una marca que después aparezca en «Récords». Las semillas son fijas, las respuestas simuladas solo pueden proceder de `contrato/` y T-04 no exige ejemplos con las marcas alcanzables en esos recorridos. Es probable que quien haga T-16 tenga que decidir si puede ampliar el fichero compartido y sus comprobaciones del back.
  **Cambio:** En docs/specs/hito-2.md, «Back», tras lo de T-04, añadiría: «Cualquier tarea que necesite otro caso (T-07, con 10 marcas de `serpiente`; T-16, con las marcas de sus partidas con semilla fija) lo añade al mismo fichero de `contrato/` sin cambiar el contrato, con sus condiciones de partida, y `test_contrato.py` lo pasa también contra el servidor». En docs/specs/hito-2.tareas.yaml, el primer criterio de T-16 añadiría «(los casos que falten se añaden a `contrato/` y los pasa `test_contrato.py`)».
  **Apoyo:** Decisión de Pedro «Ajustes al contrato» (docs/specs/hito-2.md): los ejemplos van en un solo fichero de `contrato/` y de él salen los datos de prueba del front. C17 lo confirma: los tests del back recorren todos y los datos del front «nunca escritos aparte». Añadir un caso no es cambiar el contrato.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** abierto
- **V1-R-18** · `docs/specs/hito-2.md` § Pruebas
  **Clase:** detalle
  **Bloqueante:** no
  **Qué pasa:** La validación funcional ejecuta `npm run test -- capas`, pero ninguna tarea tiene asignado el criterio que crea esa comprobación. T-02 introduce la interfaz común y T-07 las primeras reglas reales. Si ambas dan por hecho que corresponde a otra tarea, la orden de cierre queda sin prueba.
  **Cambio:** Asignaría la comprobación de capas a T-02, que crea la interfaz común y la carpeta de las reglas, no a T-07. En docs/specs/hito-2.tareas.yaml, T-02, añadiría: «Un test `capas` comprueba que ningún fichero de la carpeta de las reglas de los juegos importa React, React Router ni API del navegador; recorre la carpeta entera, así que cubre también los juegos que se añadan después (test `capas`)». T-02 se queda en 8 criterios, porque V1-R-02 le quita el de encoger en el navegador.
  **Apoyo:** C10 de docs/specs/cambios-hito-2.md («un test lo comprueba») y «Validación funcional» de hito-2.md (`npm run test -- capas`). Regla 1: lo comprobable va en un criterio de la tarea.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** abierto
