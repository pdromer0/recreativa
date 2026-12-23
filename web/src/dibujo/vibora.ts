import { formatearPuntuacion } from "../marcas";
import type { Direccion, Juego } from "../reglas/juego";
import { CELDAS, COLUMNAS, FILAS, Vibora } from "../reglas/vibora";
import { dibujarSprite, type Sprite } from "./sprites";

/**
 * El dibujo de Víbora («Víbora» de hito-2.md): el tablero de 30 × 18 casillas de 8 px con su rejilla,
 * los sprites de la serpiente y la manzana, y el marcador. Todo dentro del lienzo de 320 × 240, sobre
 * el fondo del juego, que lo cubre entero.
 */

/** El lado de una casilla y de cada sprite, en píxeles del lienzo. */
export const CASILLA = 8;

/** Dónde va el tablero: centrado a lo ancho, bajo el marcador. */
export const TABLERO = {
  x: 40,
  y: 48,
  ancho: COLUMNAS * CASILLA,
  alto: FILAS * CASILLA,
} as const;

/** La banda del marcador, arriba, con «PUNTOS» a la izquierda y la puntuación a la derecha. */
export const BANDA = { x: 40, y: 12, ancho: 240, alto: 24 } as const;

export const FUENTE = '8px "Press Start 2P"';
export const TEXTO_PUNTOS = "PUNTOS";
/** El dorado de la puntuación, que contrasta 4,5:1 o más con la banda negra. */
export const DORADO = "#F8C64A";
export const COLOR_ETIQUETA = "#FFFFFF";
/** Fondo del tablero, de la banda y de la rejilla: translúcidos, para que se vea el bosque. */
export const COLOR_TABLERO = "rgba(0, 0, 0, 0.35)";
export const COLOR_BANDA = "rgba(0, 0, 0, 0.7)";
export const COLOR_REJILLA = "rgba(255, 255, 255, 0.1)";

/** Dónde empiezan los dos textos de la banda (alineados arriba y a la izquierda). */
export const POSICION_ETIQUETA = { x: BANDA.x + 8, y: BANDA.y + 8 } as const;
export const POSICION_PUNTUACION = {
  x: BANDA.x + BANDA.ancho - 8 - 6 * 8,
  y: BANDA.y + 8,
} as const;

const CUERPO = {
  L: "#B5F06A",
  M: "#5FB82E",
  S: "#2E7D1F",
};

const CABEZA = {
  ...CUERPO,
  B: "#FFFFFF",
  N: "#1B1B1B",
};

/** El cuerpo: un bloque verde con brillo. */
export const SPRITE_CUERPO: Sprite = {
  nombre: "cuerpo",
  ancho: 8,
  alto: 8,
  filas: [
    "LLLLLLLM",
    "LMMMMMMS",
    "LMMMMMMS",
    "LMMMMMMS",
    "LMMMMMMS",
    "LMMMMMMS",
    "LMMMMMMS",
    "MSSSSSSS",
  ],
  paleta: CUERPO,
};

/** La cabeza, con dos ojos (blanco y pupila) que miran hacia donde avanza. */
export const SPRITES_CABEZA: Readonly<Record<Direccion, Sprite>> = {
  derecha: {
    nombre: "cabeza-derecha",
    ancho: 8,
    alto: 8,
    filas: [
      "LLLLLLLM",
      "LMMMMMMS",
      "LMMMBNMS",
      "LMMMMMMS",
      "LMMMMMMS",
      "LMMMBNMS",
      "LMMMMMMS",
      "MSSSSSSS",
    ],
    paleta: CABEZA,
  },
  izquierda: {
    nombre: "cabeza-izquierda",
    ancho: 8,
    alto: 8,
    filas: [
      "LLLLLLLM",
      "LMMMMMMS",
      "LMNBMMMS",
      "LMMMMMMS",
      "LMMMMMMS",
      "LMNBMMMS",
      "LMMMMMMS",
      "MSSSSSSS",
    ],
    paleta: CABEZA,
  },
  arriba: {
    nombre: "cabeza-arriba",
    ancho: 8,
    alto: 8,
    filas: [
      "LLLLLLLM",
      "LMMMMMMS",
      "LMNMMNMS",
      "LMBMMBMS",
      "LMMMMMMS",
      "LMMMMMMS",
      "LMMMMMMS",
      "MSSSSSSS",
    ],
    paleta: CABEZA,
  },
  abajo: {
    nombre: "cabeza-abajo",
    ancho: 8,
    alto: 8,
    filas: [
      "LLLLLLLM",
      "LMMMMMMS",
      "LMMMMMMS",
      "LMMMMMMS",
      "LMBMMBMS",
      "LMNMMNMS",
      "LMMMMMMS",
      "MSSSSSSS",
    ],
    paleta: CABEZA,
  },
};

const LENGUA = { R: "#FF3B3B" };

/** La lengua roja, que se pinta sobre la cabeza en el borde por donde avanza. */
export const SPRITES_LENGUA: Readonly<Record<Direccion, Sprite>> = {
  derecha: {
    nombre: "lengua-derecha",
    ancho: 8,
    alto: 8,
    filas: [
      "........",
      "........",
      ".......R",
      "......RR",
      "......RR",
      ".......R",
      "........",
      "........",
    ],
    paleta: LENGUA,
  },
  izquierda: {
    nombre: "lengua-izquierda",
    ancho: 8,
    alto: 8,
    filas: [
      "........",
      "........",
      "R.......",
      "RR......",
      "RR......",
      "R.......",
      "........",
      "........",
    ],
    paleta: LENGUA,
  },
  arriba: {
    nombre: "lengua-arriba",
    ancho: 8,
    alto: 8,
    filas: [
      "..R..R..",
      "...RR...",
      "........",
      "........",
      "........",
      "........",
      "........",
      "........",
    ],
    paleta: LENGUA,
  },
  abajo: {
    nombre: "lengua-abajo",
    ancho: 8,
    alto: 8,
    filas: [
      "........",
      "........",
      "........",
      "........",
      "........",
      "........",
      "...RR...",
      "..R..R..",
    ],
    paleta: LENGUA,
  },
};

/** La manzana: roja con brillo, una hoja verde y el rabito. */
export const SPRITE_MANZANA: Sprite = {
  nombre: "manzana",
  ancho: 8,
  alto: 8,
  filas: [
    "....TVV.",
    ".RRRTRRR",
    "RHHRRRRD",
    "RHRRRRRD",
    "RRRRRRRD",
    "RRRRRRDD",
    ".RRRRDD.",
    "..DDDD..",
  ],
  paleta: {
    R: "#E8352C",
    H: "#FF8A80",
    D: "#A81E18",
    T: "#6B3A1E",
    V: "#5FB82E",
  },
};

/** Todos los sprites de Víbora. */
export const SPRITES_VIBORA: readonly Sprite[] = [
  SPRITE_CUERPO,
  ...Object.values(SPRITES_CABEZA),
  ...Object.values(SPRITES_LENGUA),
  SPRITE_MANZANA,
];

const DIRECCIONES: readonly Direccion[] = ["arriba", "abajo", "izquierda", "derecha"];

/** La dirección de una celda de cabeza (`"cabeza-arriba"`…), o `null` si no es una cabeza. */
function direccionDeCabeza(celda: string): Direccion | null {
  return DIRECCIONES.find((direccion) => CELDAS.cabeza[direccion] === celda) ?? null;
}

function dibujarMarcador(contexto: CanvasRenderingContext2D, puntos: number): void {
  contexto.fillStyle = COLOR_BANDA;
  contexto.fillRect(BANDA.x, BANDA.y, BANDA.ancho, BANDA.alto);
  contexto.font = FUENTE;
  contexto.textAlign = "left";
  contexto.textBaseline = "top";
  contexto.fillStyle = COLOR_ETIQUETA;
  contexto.fillText(TEXTO_PUNTOS, POSICION_ETIQUETA.x, POSICION_ETIQUETA.y);
  contexto.fillStyle = DORADO;
  contexto.fillText(formatearPuntuacion(puntos), POSICION_PUNTUACION.x, POSICION_PUNTUACION.y);
}

function dibujarTablero(contexto: CanvasRenderingContext2D): void {
  contexto.fillStyle = COLOR_TABLERO;
  contexto.fillRect(TABLERO.x, TABLERO.y, TABLERO.ancho, TABLERO.alto);
  // La rejilla tenue: una línea de 1 px en el borde de arriba y de la izquierda de cada casilla.
  contexto.fillStyle = COLOR_REJILLA;
  for (let columna = 0; columna < COLUMNAS; columna++) {
    contexto.fillRect(TABLERO.x + columna * CASILLA, TABLERO.y, 1, TABLERO.alto);
  }
  for (let fila = 0; fila < FILAS; fila++) {
    contexto.fillRect(TABLERO.x, TABLERO.y + fila * CASILLA, TABLERO.ancho, 1);
  }
}

/** Dibuja la partida de Víbora: el marcador, el tablero con su rejilla y lo que hay en cada casilla. */
export function dibujarVibora(contexto: CanvasRenderingContext2D, juego: Juego): void {
  if (!(juego instanceof Vibora)) {
    throw new TypeError("dibujarVibora solo dibuja partidas de Víbora");
  }
  const escena = juego.escena();
  if (escena.tipo !== "cuadricula") {
    throw new TypeError("Víbora tiene que dar una escena de cuadrícula");
  }
  dibujarMarcador(contexto, juego.marcador().puntos ?? 0);
  dibujarTablero(contexto);
  escena.cuadricula.forEach((fila, f) => {
    fila.forEach((celda, c) => {
      const x = TABLERO.x + c * CASILLA;
      const y = TABLERO.y + f * CASILLA;
      const direccion = direccionDeCabeza(celda);
      if (direccion) {
        dibujarSprite(contexto, SPRITES_CABEZA[direccion], x, y);
        if (juego.lengua) {
          dibujarSprite(contexto, SPRITES_LENGUA[direccion], x, y);
        }
      } else if (celda === CELDAS.cuerpo) {
        dibujarSprite(contexto, SPRITE_CUERPO, x, y);
      } else if (celda === CELDAS.comida) {
        dibujarSprite(contexto, SPRITE_MANZANA, x, y);
      }
    });
  });
}
