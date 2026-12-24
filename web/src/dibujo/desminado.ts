import { formatearMarca } from "../marcas";
import { CELDAS, COLUMNAS, Desminado, FILAS, NUMEROS } from "../reglas/desminado";
import type { Casilla, Juego } from "../reglas/juego";
import { dibujarSprite, type Sprite } from "./sprites";

/**
 * El dibujo de Desminado («Desminado» de hito-2.md): el tablero de 16 × 16 casillas de 12 px, con sus
 * sprites de piedra, número, bandera y mina, el cursor y el marcador. Todo dentro del lienzo de
 * 320 × 240, sobre el fondo del juego, que lo cubre entero.
 */

/** El lado de una casilla y de cada sprite, en píxeles del lienzo. */
export const CASILLA = 12;

/**
 * Dónde va el tablero: a la izquierda, bajo el marcador y por encima de la línea de teclas de la
 * partida (que empieza en y ≈ 231); a su derecha queda sitio para la ventana de fin.
 */
export const TABLERO = {
  x: 16,
  y: 36,
  ancho: COLUMNAS * CASILLA,
  alto: FILAS * CASILLA,
} as const;

/** La banda del marcador, arriba, con el tiempo a la izquierda y las minas que faltan a la derecha. */
export const BANDA = { x: 16, y: 4, ancho: 288, alto: 24 } as const;

export const FUENTE = '8px "Press Start 2P"';
export const TEXTO_TIEMPO = "TIEMPO";
export const TEXTO_MINAS = "MINAS";
/**
 * El dorado de los valores del marcador. Contrasta 4,5:1 o más con la banda aun sobre lo más claro
 * que pueda haber detrás de ella (blanco visto a través de su 70 % de negro: unos 5,4:1).
 */
export const DORADO = "#F8C64A";
export const COLOR_ETIQUETA = "#FFFFFF";
/** El fondo de la banda: translúcido, para que se vea el jardín. */
export const COLOR_BANDA = "rgba(0, 0, 0, 0.7)";

/** Dónde empiezan los cuatro textos de la banda (alineados arriba y a la izquierda). */
export const POSICION_TIEMPO = { x: BANDA.x + 8, y: BANDA.y + 8 } as const;
export const POSICION_VALOR_TIEMPO = { x: POSICION_TIEMPO.x + 7 * 8, y: BANDA.y + 8 } as const;
export const POSICION_MINAS = { x: BANDA.x + 160, y: BANDA.y + 8 } as const;
export const POSICION_VALOR_MINAS = { x: POSICION_MINAS.x + 6 * 8, y: BANDA.y + 8 } as const;

/** El color de una casilla destapada, clara y lisa. */
export const FONDO_DESTAPADA = "#DCEBE2";

/** El color de cada número, del 1 al 8; todos contrastan 4,5:1 o más con `FONDO_DESTAPADA`. */
export const COLORES_NUMERO: Readonly<Record<number, string>> = {
  1: "#0000FF",
  2: "#007000",
  3: "#D00000",
  4: "#000080",
  5: "#800000",
  6: "#007070",
  7: "#000000",
  8: "#505050",
};

const PIEDRA = {
  L: "#B5D3AE",
  M: "#7FA878",
  S: "#4E7A52",
  G: "#2F6B35",
};

/** La piedra verde con bisel (luz arriba a la izquierda, sombra abajo a la derecha), sin motas. */
const FILAS_DE_PIEDRA: readonly string[] = [
  "LLLLLLLLLLLM",
  ...Array.from({ length: 10 }, () => "LMMMMMMMMMMS"),
  "MSSSSSSSSSSS",
];

/** Dónde van las motas de musgo (fila, columna) en cada una de las 7 variantes de casilla tapada. */
const MOTAS: readonly (readonly (readonly [number, number])[])[] = [
  [
    [2, 3],
    [3, 3],
    [7, 8],
  ],
  [
    [3, 7],
    [4, 7],
    [8, 3],
  ],
  [
    [2, 8],
    [6, 2],
    [7, 2],
  ],
  [
    [8, 6],
    [8, 7],
    [3, 2],
  ],
  [
    [5, 5],
    [5, 6],
    [9, 9],
  ],
  [
    [2, 5],
    [6, 8],
    [9, 3],
  ],
  [
    [4, 3],
    [7, 5],
    [4, 9],
  ],
];

function piedraConMotas(variante: number, motas: readonly (readonly [number, number])[]): Sprite {
  const filas = FILAS_DE_PIEDRA.map((fila, f) =>
    [...fila]
      .map((letra, c) => (motas.some(([mf, mc]) => mf === f && mc === c) ? "G" : letra))
      .join(""),
  );
  return { nombre: `tapada-${variante}`, ancho: CASILLA, alto: CASILLA, filas, paleta: PIEDRA };
}

/** La casilla tapada: piedra verde con bisel y motas de musgo; una variante por posición de las motas. */
export const SPRITES_TAPADA: readonly Sprite[] = MOTAS.map((motas, i) => piedraConMotas(i, motas));

/** Qué variante de casilla tapada toca a una casilla: fija para cada una y distinta de la de sus vecinas. */
export function varianteDeTapada({ fila, columna }: Casilla): number {
  return (3 * fila + 5 * columna) % SPRITES_TAPADA.length;
}

/** La casilla destapada: clara y lisa. */
export const SPRITE_DESTAPADA: Sprite = {
  nombre: "destapada",
  ancho: CASILLA,
  alto: CASILLA,
  filas: Array.from({ length: CASILLA }, () => "F".repeat(CASILLA)),
  paleta: { F: FONDO_DESTAPADA },
};

/** La casilla roja de la mina que se ha destapado al perder. */
export const SPRITE_ROJA: Sprite = {
  nombre: "roja",
  ancho: CASILLA,
  alto: CASILLA,
  filas: [
    ...Array.from({ length: CASILLA - 1 }, () => `${"R".repeat(CASILLA - 1)}D`),
    "D".repeat(CASILLA),
  ],
  paleta: { R: "#E8352C", D: "#A81E18" },
};

/** Los glifos de los números, de 5 × 7. */
const GLIFOS: Readonly<Record<number, readonly string[]>> = {
  1: ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  2: [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  3: ["#####", "...#.", "..#..", "...#.", "....#", "#...#", ".###."],
  4: ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  5: ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  6: ["..##.", ".#...", "#....", "####.", "#...#", "#...#", ".###."],
  7: ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
  8: [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
};

/** Una casilla destapada con su número en su color: el glifo, centrado, sobre el fondo liso. */
function spriteDeNumero(n: number): Sprite {
  const glifo = GLIFOS[n] as readonly string[];
  const filas = Array.from({ length: CASILLA }, (_, f) => {
    const fila = glifo[f - 2];
    return Array.from({ length: CASILLA }, (_, c) => {
      const letra = fila === undefined ? undefined : fila[c - 3];
      return letra === "#" ? "N" : "F";
    }).join("");
  });
  return {
    nombre: `numero-${n}`,
    ancho: CASILLA,
    alto: CASILLA,
    filas,
    paleta: { F: FONDO_DESTAPADA, N: COLORES_NUMERO[n] as string },
  };
}

/** Los sprites de los números del 1 al 8 (en el índice 0, el 1). */
export const SPRITES_NUMERO: readonly Sprite[] = [1, 2, 3, 4, 5, 6, 7, 8].map(spriteDeNumero);

/** La bandera: roja, con el mástil y la base blancos; se pinta sobre una casilla tapada. */
export const SPRITE_BANDERA: Sprite = {
  nombre: "bandera",
  ancho: CASILLA,
  alto: CASILLA,
  filas: [
    "............",
    "............",
    "....BRRRRR..",
    "....BRRRRR..",
    "....BRRRRQ..",
    "....BRRRQ...",
    "....BRQQ....",
    "....B.......",
    "....B.......",
    "...BBB......",
    "..BBBBB.....",
    "............",
  ],
  paleta: { B: "#FFFFFF", R: "#E02020", Q: "#9E1414" },
};

/** La mina: una esfera oscura con pinchos y un brillo; se pinta sobre una casilla destapada o roja. */
export const SPRITE_MINA: Sprite = {
  nombre: "mina",
  ancho: CASILLA,
  alto: CASILLA,
  filas: [
    "............",
    ".....KK.....",
    "..K..KK..K..",
    "...KKKKKK...",
    ".KKKHKKKKKK.",
    "KKKKKKKKKKKK",
    "KKKKKKKKKKKK",
    ".KKKKKKKKKK.",
    "...KKKKKK...",
    "..K..KK..K..",
    ".....KK.....",
    "............",
  ],
  paleta: { K: "#1B1B1B", H: "#FFFFFF" },
};

/** El cursor: un recuadro de dos rayas (negra por fuera y dorada por dentro), visible sobre cualquier casilla. */
export const SPRITE_CURSOR: Sprite = {
  nombre: "cursor",
  ancho: CASILLA,
  alto: CASILLA,
  filas: [
    "KKKKKKKKKKKK",
    "KOOOOOOOOOOK",
    ...Array.from({ length: CASILLA - 4 }, () => `KO${".".repeat(CASILLA - 4)}OK`),
    "KOOOOOOOOOOK",
    "KKKKKKKKKKKK",
  ],
  paleta: { K: "#000000", O: DORADO },
};

/** Todos los sprites de Desminado. */
export const SPRITES_DESMINADO: readonly Sprite[] = [
  ...SPRITES_TAPADA,
  SPRITE_DESTAPADA,
  SPRITE_ROJA,
  ...SPRITES_NUMERO,
  SPRITE_BANDERA,
  SPRITE_MINA,
  SPRITE_CURSOR,
];

/** La casilla del tablero que hay en un punto del lienzo (en píxeles de 320 × 240), o `null` si cae fuera. */
export function casillaEn(x: number, y: number): Casilla | null {
  const dentro =
    x >= TABLERO.x &&
    x < TABLERO.x + TABLERO.ancho &&
    y >= TABLERO.y &&
    y < TABLERO.y + TABLERO.alto;
  if (!dentro) {
    return null;
  }
  return {
    fila: Math.floor((y - TABLERO.y) / CASILLA),
    columna: Math.floor((x - TABLERO.x) / CASILLA),
  };
}

function dibujarMarcador(contexto: CanvasRenderingContext2D, tiempo: number, minas: number): void {
  contexto.fillStyle = COLOR_BANDA;
  contexto.fillRect(BANDA.x, BANDA.y, BANDA.ancho, BANDA.alto);
  contexto.font = FUENTE;
  contexto.textAlign = "left";
  contexto.textBaseline = "top";
  contexto.fillStyle = COLOR_ETIQUETA;
  contexto.fillText(TEXTO_TIEMPO, POSICION_TIEMPO.x, POSICION_TIEMPO.y);
  contexto.fillText(TEXTO_MINAS, POSICION_MINAS.x, POSICION_MINAS.y);
  contexto.fillStyle = DORADO;
  contexto.fillText(
    formatearMarca(tiempo, "decimas"),
    POSICION_VALOR_TIEMPO.x,
    POSICION_VALOR_TIEMPO.y,
  );
  contexto.fillText(String(minas), POSICION_VALOR_MINAS.x, POSICION_VALOR_MINAS.y);
}

/** Dibuja lo que hay en una casilla: sus sprites, de abajo arriba. */
function dibujarCasilla(
  contexto: CanvasRenderingContext2D,
  celda: string,
  casilla: Casilla,
  x: number,
  y: number,
): void {
  const tapada = SPRITES_TAPADA[varianteDeTapada(casilla)] as Sprite;
  switch (celda) {
    case CELDAS.oculta:
      dibujarSprite(contexto, tapada, x, y);
      return;
    case CELDAS.bandera:
      dibujarSprite(contexto, tapada, x, y);
      dibujarSprite(contexto, SPRITE_BANDERA, x, y);
      return;
    case CELDAS.mina:
      dibujarSprite(contexto, SPRITE_DESTAPADA, x, y);
      dibujarSprite(contexto, SPRITE_MINA, x, y);
      return;
    case CELDAS.minaDestapada:
      dibujarSprite(contexto, SPRITE_ROJA, x, y);
      dibujarSprite(contexto, SPRITE_MINA, x, y);
      return;
    default: {
      const numero = NUMEROS.indexOf(celda);
      if (numero === 0) {
        dibujarSprite(contexto, SPRITE_DESTAPADA, x, y);
      } else if (numero > 0) {
        dibujarSprite(contexto, SPRITES_NUMERO[numero - 1] as Sprite, x, y);
      }
    }
  }
}

/** Dibuja la partida de Desminado: el marcador, el tablero con lo que hay en cada casilla y el cursor. */
export function dibujarDesminado(contexto: CanvasRenderingContext2D, juego: Juego): void {
  if (!(juego instanceof Desminado)) {
    throw new TypeError("dibujarDesminado solo dibuja partidas de Desminado");
  }
  const escena = juego.escena();
  if (escena.tipo !== "cuadricula") {
    throw new TypeError("Desminado tiene que dar una escena de cuadrícula");
  }
  const marcador = juego.marcador();
  dibujarMarcador(contexto, marcador.tiempo ?? 0, marcador.minas ?? 0);
  escena.cuadricula.forEach((fila, f) => {
    fila.forEach((celda, c) => {
      const casilla = { fila: f, columna: c };
      dibujarCasilla(contexto, celda, casilla, TABLERO.x + c * CASILLA, TABLERO.y + f * CASILLA);
    });
  });
  if (escena.cursor) {
    dibujarSprite(
      contexto,
      SPRITE_CURSOR,
      TABLERO.x + escena.cursor.columna * CASILLA,
      TABLERO.y + escena.cursor.fila * CASILLA,
    );
  }
}
