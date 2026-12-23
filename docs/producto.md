# recreativa — producto

> **Estado:** borrador (2026-12-17). Lo escribe `/crear-spec` (fase 2); los encabezados son fijos.

## Visión

recreativa es una plataforma de juegos clásicos para jugar en el ordenador, sin conexión: se abre
el programa, se elige un juego en un menú, se juega y el récord queda guardado. Reúne en un solo
sitio versiones propias de géneros clásicos (serpiente, buscaminas, bloques que caen y, más
adelante, marcianos), con nombres y aspecto propios, sin marcas registradas, y con controles
coherentes: las teclas comunes (moverse, pausar, reiniciar y salir) son iguales en todos los juegos,
y cada juego añade solo las que necesita. Es para uso personal, en ratos cortos: desde que se abre hasta que se está
jugando pasan unos segundos.

Es también el proyecto piloto de Menairos: el hito 1 se hace en modo automático, así que cada pieza
tiene que ser pequeña y fácil de comprobar. Eso acota el alcance, pero el producto tiene que valer por
sí mismo: se hace para jugar de verdad.

Si corre en la terminal o en una ventana, y con qué librería, se decide en la fase 4 (Stack).

## Problema

Para jugar un rato corto hoy se usan juegos sueltos en la web. Eso tiene varios problemas:

- **Anuncios** que interrumpen y retrasan el empezar a jugar.
- **Dispersión**: cada juego está en un sitio distinto y con controles distintos.
- **Dependencia de la red**: sin conexión no se puede jugar.
- **Récords perdidos**: ninguno guarda las puntuaciones, y menos juntas en un mismo sitio.

recreativa lo resuelve con un único programa local, sin anuncios ni conexión, con controles
coherentes (las teclas comunes, es decir, moverse, pausar, reiniciar y salir, son iguales en todos
los juegos, y cada juego añade solo las que necesita) y un registro común de récords.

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
  gusto los juzga Pedro en dos paradas (una tras Víbora y otra tras Desminado, Derrumbe y Marcianos
  juntos), y el sonido, en la tarea de sonido, antes de fusionarla (lo confirma al validar el hito).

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
  gusto, en dos paradas (una tras Víbora y otra tras Desminado, Derrumbe y Marcianos juntos); el
  sonido, en la tarea de sonido, antes de fusionarla, y lo confirma al validar el hito.
- **Terminal (hito 1):** sigue cumpliendo los criterios con que se cerró el hito 1 (arranque en menos
  de 2 s, 3 teclas o menos hasta jugar, récords en su fichero).
