# Revisión del hito 2 — Web y Marcianos

> **Formato:** 2. **Validaciones:** 1. **En curso:** sí. **Actualizado:** 2026-12-23.

## Resumen

- **Tiempo de Pedro:** 19 min (medido: cota superior)
- **Vueltas:** 0
- **Pasadas:** 0
- **Hallazgos:** 23 (detalle 1, refuerza 4, contradiccion-interna 3, mejora 5, contradice-pedro 3, alcance-coste-autonomia 2, opciones 1, no-converge 4)
- **Hallazgos que le llegaron a Pedro:** 7
- **Revocado por Pedro:** 0 de 14 (0 %)
- **Preguntas que escaló la CLI:** 1 (0 con la propuesta del solucionador)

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
- **V1-R-19** · `docs/specs/hito-2.tareas.yaml` § T-03
  **Clase:** no-converge
  **Bloqueante:** B1
  **Qué pasa:** (B1) T-03 debe añadir ejemplos al fichero que crea T-01, pero declara `depende_de: []`. Puede empezar antes de que exista el fichero. T-04, que solo depende de T-03, también exige comprobar los dos ejemplos de T-01.
  **Cambio:** Simplificación: la dependencia sigue a quien crea el fichero. En docs/specs/hito-2.tareas.yaml, T-03, `depende_de: []` pasa a `depende_de: [T-01]`. Así T-03 añade sus casos al fichero de `contrato/` que ya existe, y T-04, que depende de T-03, tiene los dos ejemplos de T-01 que su criterio pide pasar. No se toca nada más: las tareas críticas siguen igual (solo T-04) y el orden coincide con el de «Objetivo» (base → back y récords).
  **Apoyo:** docs/specs/hito-2.md «Back», viñeta T-03 («lo crea T-01 con los dos casos de lectura del menú»); decisión de Pedro «Ajustes al contrato» (un solo fichero de `contrato/`); regla 2, B1.
  **Depende de:** V1-R-08
  **Decidido por:** sin-decidir
  **Estado:** aparcado
- **V1-R-23** · `docs/specs/hito-2.tareas.yaml` § T-15
  **Clase:** no-converge
  **Bloqueante:** no
  **Qué pasa:** El criterio exige arrancar el sonido con la primera tecla o clic. En la nueva tabla de «Sonido», las dos filas sin arrancar mantienen ese estado si el primer gesto ocurre con el aviso de ventana pequeña. Los dos requisitos dan resultados distintos para ese gesto. Contexto: La CLI te lo pasa: el revisor lo planteó como pregunta para Pedro.
  **Cambio:** ¿Vale lo que propone el solucionador (la opción a)?
  **Opciones:**
  - **a)** Simplificación: manda la tabla de «Sonido» y el criterio la cita en vez de repetirla. En docs/specs/hito-2.tareas.yaml, el cuarto criterio de T-15 pasa a decir "Antes de la primera tecla o clic sin el aviso de ventana pequeña no se toca nada ni hay errores en la consola; con ella, el sonido arranca, como dice la tabla de hito-2.md#sonido (test `sonido` y test de navegador)". En docs/specs/hito-2.md, «Sonido», la viñeta «Antes de un gesto» pasa a decir "hasta la primera tecla o clic sin el aviso de ventana pequeña, no suena nada y no hay ningún error en la consola (con el aviso no responde ninguna tecla, así que ese gesto no cuenta)". **Consecuencia:** Se escribe en la pasada, como propone el solucionador.
  - **b)** Dejar los documentos como están **Consecuencia:** No cambia nada: lo que señala el hallazgo sigue como está.
  **Recomendación:** a), es lo que propone el solucionador: docs/specs/hito-2.md «Base de la web», viñeta «Ventana pequeña» («no responde ninguna tecla»), y la tabla de «Sonido». Decisión de Pedro V2 R-33 de docs/specs/hito-1.md («Con «Agranda la terminal» no responde ninguna tecla»). No cambia lo que oye el usuario: con el aviso no hay ningún suceso sonoro.
  **Apoyo:** docs/specs/hito-2.md «Base de la web», viñeta «Ventana pequeña» («no responde ninguna tecla»), y la tabla de «Sonido». Decisión de Pedro V2 R-33 de docs/specs/hito-1.md («Con «Agranda la terminal» no responde ninguna tecla»). No cambia lo que oye el usuario: con el aviso no hay ningún suceso sonoro.
  **Depende de:** ninguno
  **Decidido por:** sin-decidir
  **Estado:** de-pedro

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
  **Revisión completa:** no
  **Mirar:** sin revisión completa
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
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto
- **V1-R-07** · `docs/specs/hito-2.md` § Fin de partida y récords
  **Clase:** refuerza
  **Bloqueante:** B1
  **Qué pasa:** (B1) La tabla del fin manda enviar toda marca de 1 o más y solo contempla respuestas `200`, `503` y fallo de red o tiempo. El contrato rechaza con `400` las superiores a 999 999. Marcianos permite oleadas sin límite y Desminado no fija una duración máxima. Una marca legítima puede dejar la ventana sin transición y desbordar las seis cifras del marcador.
  **Cambio:** En docs/specs/hito-2.md, «Fin de partida y récords», se añade: «Ninguna marca pasa de 999 999, el máximo del contrato y de las 6 cifras del marcador: la puntuación se queda en 999 999 y el cronómetro de Desminado en 99 999,9 s». En la tabla de la ventana de fin, la columna «Llega `503`» pasa a ser «Llega otro error (`503` u otro estado)». Su celda en Guardando dice: «Con `503`, enseña su `mensaje`; con otro estado, «No se ha podido guardar la marca»; pasa a No guardada». Las demás filas ya decían «Se ignora; sigue en …». En docs/specs/hito-2.tareas.yaml, el séptimo criterio de T-13 añade «(la puntuación no pasa de 999 999)» y el séptimo de T-09 añade «el tiempo no pasa de 99 999,9 s».
  **Apoyo:** El contrato limita la marca a un entero de 1 a 999 999 (C17, «Contrato de la API»), y el marcador tiene 6 cifras (hito-2.md, «Fin de partida y récords»). Regla 4: la tabla de estados no puede tener respuestas sin transición.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto
- **V1-R-12** · `docs/specs/hito-2.md` § Sonido
  **Clase:** refuerza
  **Bloqueante:** no
  **Qué pasa:** Falta la tabla de estados del sonido. T-15 exige que arranque con el primer gesto y que recuerde el silencio, pero queda sin precisar qué se oye si ese primer gesto es `V` o si se abre la web ya silenciada.
  **Cambio:** En docs/specs/hito-2.md, «Sonido», se añade «Estados del sonido». Al abrir la web, el sonido empieza sin arrancar, activo o silenciado según lo que recuerda el navegador. La tabla tiene cuatro estados (Activo sin arrancar, Silenciado sin arrancar, Activo y Silenciado) y cuatro eventos (tecla o clic que no es `V`, `V`, tecla o clic con el aviso de ventana pequeña, y suceso sonoro), sin celdas vacías. En docs/specs/hito-2.tareas.yaml, el tercer criterio de T-15 termina ahora en «(test `sonido` parametrizado por fila de la tabla de sonido)».
  **Apoyo:** Regla 4 (tabla de estados para todo lo que tiene dos estados o más). Decisión de Pedro «`V` y CU-10 entran con T-15» (hito-2.md, Decisiones de Pedro).
  **Depende de:** ninguno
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
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto
- **V1-R-02** · `docs/specs/hito-2.tareas.yaml` § T-02
  **Clase:** contradiccion-interna
  **Bloqueante:** B4
  **Qué pasa:** (B4) Los criterios quinto y octavo exigen probar en el navegador una partida en marcha. La web construida tiene el catálogo vacío hasta T-07, los juegos de prueba están excluidos de esa construcción y Playwright sirve precisamente esa web construida. No hay una partida que abrir.
  **Cambio:** En docs/specs/hito-2.tareas.yaml, en T-02, el sexto criterio dice ahora: «Durante la partida, los `keydown` de las flechas, `Espacio` y `Tab` llegan con `defaultPrevented` (test `motor`)». Sale el criterio de encoger a 600 × 500 en el navegador. En T-07, el tercer criterio y el octavo se han unido en uno («El tablero de 30 × 18 casillas de 8 px y el marcador, con «PUNTOS» y la puntuación de 6 cifras en `#F8C64A`, quedan dentro del lienzo…»), y hay un criterio nuevo de navegador con Víbora en la web construida (tests `partida` y `mueble`): las teclas no desplazan la página ni mueven el foco, y al encoger a 600 × 500 se ve el aviso sobre la pausa, que sigue hasta pulsar `P`. "hito-2.md#estados-de-la-partida" entra en la especificación de T-07, que se queda en 8 criterios.
  **Apoyo:** Decisión de Pedro «El menú solo enseña juegos hechos» (hito-2.md, Decisiones de Pedro): el catálogo real está vacío hasta T-07, así que la web construida no tiene ninguna partida que abrir antes.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto
- **V1-R-03** · `docs/specs/hito-2.tareas.yaml` § T-06
  **Clase:** contradiccion-interna
  **Bloqueante:** B4
  **Qué pasa:** (B4) El tercer criterio exige ver diez marcas en el navegador. «Récords» solo presenta juegos del catálogo y en T-06 todavía no hay ninguno. Una respuesta de la API con diez marcas no hace que exista un juego en el catálogo.
  **Cambio:** En docs/specs/hito-2.tareas.yaml sale el tercer criterio de T-06 (diez marcas en el navegador). El criterio nuevo de navegador de T-07 dice además: «…y con 10 marcas de `serpiente` sacadas de `contrato/` (T-07 añade ese caso al fichero), la página «Récords» se ve entera dentro de la pantalla del mueble a 640 × 540». En docs/specs/hito-2.md, «Página «Récords»», se añade: «Con el catálogo vacío (solo antes de T-07) no hay ninguna página de juego: enseña «Sin marcas» y `Esc` vuelve al menú».
  **Apoyo:** Decisión de Pedro «El menú solo enseña juegos hechos» (hito-2.md, Decisiones de Pedro). «Récords» solo presenta juegos del catálogo (hito-2.md, «Fin de partida y récords»).
  **Depende de:** ninguno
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
- **V1-R-11** · `docs/specs/hito-2.md` § Estados de la partida
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** La fila En marcha × Soltar una flecha elimina la flecha sin poner al día el juego. En Marcianos, si se pulsa y se suelta entre dos fotogramas, se pierde todo el desplazamiento de ese intervalo.
  **Cambio:** En docs/specs/hito-2.md, «Estados de la partida», la fila «En marcha | Soltar una flecha» dice ahora «Poner al día; si termina, fin y nada más. Si no, la quita de las mantenidas | En marcha, o terminada». Ya la prueba el segundo criterio de T-02, que recorre la tabla fila a fila. Es la mejora 1 de 5 de esta vuelta.
  **Apoyo:** Regla 3: cuesta una frase y evita perder el desplazamiento de Marcianos. Es coherente con las demás filas de En marcha, que ponen al día antes de actuar (hito-2.md, «Estados de la partida»).
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto
- **V1-R-17** · `docs/specs/hito-2.tareas.yaml` § T-16
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** El recorrido exige terminar cada juego con una marca que después aparezca en «Récords». Las semillas son fijas, las respuestas simuladas solo pueden proceder de `contrato/` y T-04 no exige ejemplos con las marcas alcanzables en esos recorridos. Es probable que quien haga T-16 tenga que decidir si puede ampliar el fichero compartido y sus comprobaciones del back.
  **Cambio:** En docs/specs/hito-2.md, «Back», tras T-04, se añade el punto «Casos nuevos del contrato»: «cualquier tarea que necesite otro caso (T-07, con 10 marcas de `serpiente`; T-16, con las marcas de sus partidas con semilla fija) lo añade al mismo fichero de `contrato/` sin cambiar el contrato, con sus condiciones de partida, y `test_contrato.py` lo pasa también contra el servidor». En docs/specs/hito-2.tareas.yaml, el primer criterio de T-16 añade «los casos que falten se añaden a `contrato/` y los pasa `test_contrato.py`». Es la mejora 2 de 5 de esta vuelta.
  **Apoyo:** Regla 3: cuesta una frase y evita una duda probable en T-16. Decisión de Pedro «Ajustes al contrato» (un solo fichero de ejemplos para el back y el front), hito-2.md, Decisiones de Pedro.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto
- **V1-R-22** · `docs/specs/hito-2.tareas.yaml` § T-07
  **Clase:** mejora
  **Bloqueante:** no
  **Qué pasa:** El nuevo criterio exige añadir un ejemplo de respuesta de la API con diez marcas, pero la tarea no cita el contrato que establece el formato y las condiciones de partida de esos ejemplos.
  **Cambio:** Añadido "../diseno.md#contrato-de-la-api" a `especificacion` de T-07 en docs/specs/hito-2.tareas.yaml. Es la misma ancla que ya usan T-01, T-03, T-05, T-06 y T-16, así que la tarea que añade el caso de 10 marcas de `serpiente` a `contrato/` tiene el formato y las condiciones de partida de los ejemplos. Es la mejora 1 de 5 de esta vuelta.
  **Apoyo:** Regla 3 (cuesta una línea y evita un ejemplo de contrato mal formado); el último criterio de T-07 pide añadir ese caso a `contrato/`.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto

### no-converge

- **V1-R-20** · `docs/specs/hito-2.md` § Fin de partida y récords
  **Clase:** no-converge
  **Bloqueante:** no
  **Qué pasa:** Con el catálogo vacío se exige «Sin marcas», pero la celda Cargando × Llegan tablas con alguna marca manda enseñar un juego inexistente. La API puede devolver marcas de cualquiera de sus cuatro juegos aunque el catálogo esté vacío. La celda Vacía × `←` o `→` también manda cambiar de juego.
  **Cambio:** Simplificada la tabla de «Récords» en docs/specs/hito-2.md, «Fin de partida y récords»: se juntan Vacía y Con datos, que se ven igual, y la tabla se queda con tres estados (Cargando, Con datos, Con error) y una sola columna «Llegan las tablas». La celda Cargando × Llegan las tablas dice "Enseña el primer juego del catálogo con sus marcas, o «Sin marcas»; con el catálogo vacío, solo «Sin marcas»; pasa a Con datos". La celda Con datos × `←` o `→` dice "Pasa al juego anterior o siguiente del catálogo; en los extremos, o con el catálogo vacío, nada; sigue en Con datos". Las demás celdas siguen como estaban y ninguna queda vacía. A la frase del catálogo vacío se ha añadido "`←` y `→` no hacen nada, y las marcas de juegos que no están en el catálogo no se enseñan". En docs/specs/hito-2.tareas.yaml, el primer criterio de T-06 dice ahora "(Cargando, Con datos y Con error, con «Reintentar»)". Ningún otro documento de la especificación nombraba el estado Vacía.
  **Apoyo:** Regla 4 (tabla de estados sin celdas vacías); «Página «Récords»» de hito-2.md («solo los del catálogo»); decisión de Pedro «El menú solo enseña juegos hechos» (hito-2.md): la simplificación la refuerza y no cambia lo que ve el usuario.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto
- **V1-R-21** · `docs/specs/hito-2.tareas.yaml` § T-02
  **Clase:** no-converge
  **Bloqueante:** no
  **Qué pasa:** El nuevo criterio de `capas` solo comprueba importaciones. Las reglas podrían usar directamente `window` o `document` y pasar la comprobación pese a depender del navegador.
  **Cambio:** El criterio `capas` de T-02 en docs/specs/hito-2.tareas.yaml dice ahora "Un test `capas` comprueba que ningún fichero de la carpeta de las reglas de los juegos importa React, React Router ni API del navegador, ni usa sus objetos globales (`window`, `document`, `navigator`, `localStorage`, `requestAnimationFrame` y Web Audio); recorre la carpeta entera, así que cubre también los juegos que se añadan después (test `capas`)". En docs/specs/hito-2.md, «Pruebas», la viñeta «Capas» dice "no importan React, React Router ni nada del navegador, ni usan sus objetos globales". T-02 sigue con 8 criterios.
  **Apoyo:** «Pruebas», viñeta «Capas», de hito-2.md (las reglas no dependen del navegador); regla 1: el criterio dice la invariante entera. No cambia ni el alcance ni ninguna decisión de Pedro.
  **Depende de:** ninguno
  **Decidido por:** solucionador
  **Revisión completa:** no
  **Mirar:** sin revisión completa
  **Estado:** resuelto

## Sin resolver

Ninguno.
