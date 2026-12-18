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

- Pasar de abrir el programa a estar jugando en unos segundos, sin conexión.
- Controles coherentes: las teclas comunes (moverse, pausar, reiniciar y salir) son iguales en todos
  los juegos, y cada juego añade solo las que necesita; poder consultarlas sin salir del juego.
- Que sus mejores marcas queden guardadas y juntas, y saber al acabar si ha entrado entre ellas.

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
