/**
 * La interfaz común de las reglas de los juegos de la web («Web · Reglas de los juegos» de
 * docs/diseno.md). Esta carpeta es TypeScript puro: no importa React, React Router ni nada del
 * navegador, ni usa sus objetos globales, y no lee el reloj ni usa el azar por su cuenta (lo
 * comprueba el test `capas`). Cada juego se crea con una semilla y recibe el tiempo que pasa.
 */

/** Las cuatro direcciones de las flechas. */
export type Direccion = "izquierda" | "derecha" | "arriba" | "abajo";

/** Una acción lógica que el motor pasa al juego: las direcciones y las propias, no teclas. */
export type Accion = Direccion | "descubrir" | "marcar" | "girar" | "soltar" | "disparar";

/** Una casilla de una cuadrícula, contando desde arriba a la izquierda y desde 0. */
export interface Casilla {
  readonly fila: number;
  readonly columna: number;
}

/** Lo que hay en una casilla, con el nombre que le da cada juego (`"cabeza"`, `"mina"`…). */
export type Celda = string;

/** Una cuadrícula de celdas, por filas de arriba abajo. */
export type Cuadricula = readonly (readonly Celda[])[];

/** La escena de Víbora, Desminado y Derrumbe: su cuadrícula, el cursor y la pieza siguiente. */
export interface EscenaCuadricula {
  readonly tipo: "cuadricula";
  readonly cuadricula: Cuadricula;
  /** La casilla señalada, o `null` si el juego no tiene cursor. */
  readonly cursor: Casilla | null;
  /** La pieza siguiente, o `null` si el juego no la enseña. */
  readonly siguiente: Cuadricula | null;
}

/** Un objeto con su rectángulo en píxeles del lienzo (`x` a la derecha, `y` hacia abajo). */
export interface Objeto {
  /** Qué es, con el nombre que le da el juego (`"nave"`, `"disparo"`…). */
  readonly tipo: string;
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
  /** Cuál de sus dibujos toca, si tiene varios (0 si no). */
  readonly dibujo: number;
}

/** La escena de Marcianos: los objetos con su posición en el lienzo. */
export interface EscenaObjetos {
  readonly tipo: "objetos";
  readonly objetos: readonly Objeto[];
}

/** Qué hay y dónde, sin decir cómo se dibuja. */
export type Escena = EscenaCuadricula | EscenaObjetos;

/** Los números del marcador, por su nombre (`puntos`, `tiempo`, `minas`, `vidas`…). */
export type Marcador = Readonly<Record<string, number>>;

/** Algo que ha pasado en un paso (comer, girar, línea completa…), del que sale un sonido. */
export interface Suceso {
  readonly tipo: string;
  /** Cuántos, si el suceso los cuenta (las líneas completas de Derrumbe). */
  readonly cantidad?: number;
}

/** Lo que el motor de partida sabe hacer con las reglas de cualquier juego. */
export interface Juego {
  /** Aplica una acción lógica. */
  accion(accion: Accion): void;
  /** Hace pasar el tiempo, en segundos. */
  avanzar(segundos: number): void;
  /**
   * Las flechas que se mantienen pulsadas, cada vez que cambian (también vacías al detener la
   * partida). Solo lo implementa el juego que las pide (Marcianos).
   */
  mantener?(flechas: readonly Direccion[]): void;
  /** Lleva el cursor a una casilla. Solo lo implementa el juego que admite el ratón (Desminado). */
  apuntar?(casilla: Casilla): void;
  /** Qué hay y dónde. */
  escena(): Escena;
  /** Los números del marcador. */
  marcador(): Marcador;
  /** Si la partida ha terminado. */
  readonly terminado: boolean;
  /** Si ha terminado ganando. */
  readonly ganado: boolean;
  /** La marca de la partida, o `null` si no la hay. */
  readonly marca: number | null;
  /** Los sucesos desde la última vez que se pidieron; después, ya no los vuelve a dar. */
  tomarSucesos(): Suceso[];
}

/** Cómo se crea un juego: con una semilla entera, la misma semilla da la misma partida. */
export type CrearJuego = (semilla: number) => Juego;
