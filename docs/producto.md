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
  delante la marca más antigua; por eso igualar la décima marca no entra en la tabla.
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

<!-- Qué entra y qué queda fuera, con el motivo. -->

## Restricciones

<!-- Límites de coste, plataforma, datos, plazos o legales. -->

## Criterios de éxito

<!-- Cómo se sabrá que el producto cumple, con medidas comprobables. -->
