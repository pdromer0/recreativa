import { formatearPuntuacion } from "../marcas";
import { COLUMNAS, Derrumbe, FILAS, FORMAS, type IdDeForma } from "../reglas/derrumbe";
import type { Cuadricula, Juego } from "../reglas/juego";
import { dibujarSprite, type Sprite } from "./sprites";

/**
 * El dibujo de Derrumbe («Derrumbe» de hito-2.md): el pozo de 10 × 20 casillas de 8 px con bloques de
 * cristal (bisel y una faceta en X), y a su lado, en un marco cian, la caja de la pieza siguiente, la
 * puntuación y las líneas. Todo dentro del lienzo de 320 × 240, sobre el fondo del juego, que lo cubre
 * entero.
 */

/** El lado de una casilla y de cada sprite, en píxeles del lienzo. */
export const CASILLA = 8;

/** Dónde va el pozo: en el centro oscuro del fondo, por encima de la línea de teclas de la partida. */
export const POZO = {
  x: 80,
  y: 40,
  ancho: COLUMNAS * CASILLA,
  alto: FILAS * CASILLA,
} as const;

/** El filete cian de 1 px que rodea el pozo por fuera. */
export const BORDE_POZO = {
  x: POZO.x - 1,
  y: POZO.y - 1,
  ancho: POZO.ancho + 2,
  alto: POZO.alto + 2,
} as const;

/** El marco cian del panel, a la derecha del pozo y de su misma altura. */
export const MARCO = { x: 168, y: 40, ancho: 72, alto: 160 } as const;

/** El grosor del marco cian, en píxeles. */
export const GROSOR_MARCO = 2;

/** La caja de la pieza siguiente: 4 × 4 casillas, centrada en el panel. */
export const CAJA = {
  x: MARCO.x + (MARCO.ancho - 4 * CASILLA) / 2,
  y: 60,
  ancho: 4 * CASILLA,
  alto: 4 * CASILLA,
} as const;

export const FUENTE = '8px "Press Start 2P"';
export const TEXTO_SIGUIENTE = "PROXIMA";
export const TEXTO_PUNTOS = "PUNTOS";
export const TEXTO_LINEAS = "LINEAS";

/**
 * El dorado de los valores del panel. Contrasta 4,5:1 o más con el panel aun sobre lo más claro que
 * pueda haber detrás (blanco visto a través de su 70 % de negro: unos 5,4:1).
 */
export const DORADO = "#F8C64A";
export const COLOR_ETIQUETA = "#FFFFFF";
/** El cian del marco y del filete del pozo. */
export const CIAN = "#4DE1F2";
/** Los fondos del pozo, del panel y de la caja: translúcidos, para que se vea la cueva de hielo. */
export const COLOR_POZO = "rgba(0, 0, 0, 0.55)";
export const COLOR_PANEL = "rgba(0, 0, 0, 0.7)";
export const COLOR_CAJA = "rgba(0, 0, 0, 0.6)";

/** Dónde empiezan los textos del panel (alineados arriba y a la izquierda). */
export const POSICION_SIGUIENTE = { x: MARCO.x + 8, y: 48 } as const;
export const POSICION_PUNTOS = { x: MARCO.x + 8, y: 108 } as const;
export const POSICION_VALOR_PUNTOS = { x: MARCO.x + 8, y: 120 } as const;
export const POSICION_LINEAS = { x: MARCO.x + 8, y: 140 } as const;
export const POSICION_VALOR_LINEAS = { x: MARCO.x + 8, y: 152 } as const;

/**
 * Los cuatro tonos de cada forma: `M` es el color de hito-2.md («Derrumbe»); `L` (luz), `F` (faceta) y
 * `S` (sombra) salen de mezclarlo con blanco al 50 % y al 25 % y con negro al 40 %.
 */
export const PALETAS: Readonly<Record<IdDeForma, Readonly<Record<"L" | "F" | "M" | "S", string>>>> =
  {
    i: { L: "#9FECF7", F: "#6FE2F3", M: "#3FD8EF", S: "#26828F" },
    o: { L: "#F2FBFF", F: "#ECF9FF", M: "#E6F7FF", S: "#8A9499" },
    t: { L: "#CCAEF8", F: "#B385F4", M: "#9A5CF0", S: "#5C3790" },
    s: { L: "#8FE4DA", F: "#57D6C7", M: "#1FC8B4", S: "#13786C" },
    z: { L: "#F8A2AC", F: "#F47383", M: "#F0445A", S: "#902936" },
    j: { L: "#ACD0FF", F: "#83B9FF", M: "#5AA2FF", S: "#366199" },
    l: { L: "#E2CDFF", F: "#D3B4FF", M: "#C49BFF", S: "#765D99" },
  };

/**
 * Un bloque de cristal: bisel con luz arriba a la izquierda y sombra abajo a la derecha, y una faceta
 * en X (las dos diagonales del interior de 6 × 6).
 */
const FILAS_DE_BLOQUE: readonly string[] = [
  "LLLLLLLM",
  "LFMMMMFS",
  "LMFMMFMS",
  "LMMFFMMS",
  "LMMFFMMS",
  "LMFMMFMS",
  "LFMMMMFS",
  "MSSSSSSS",
];

function spriteDeBloque(id: IdDeForma): Sprite {
  return {
    nombre: `bloque-${id}`,
    ancho: CASILLA,
    alto: CASILLA,
    filas: FILAS_DE_BLOQUE,
    paleta: PALETAS[id],
  };
}

/** El bloque de cada una de las siete formas. */
export const SPRITES_BLOQUE: Readonly<Record<IdDeForma, Sprite>> = {
  i: spriteDeBloque("i"),
  o: spriteDeBloque("o"),
  t: spriteDeBloque("t"),
  s: spriteDeBloque("s"),
  z: spriteDeBloque("z"),
  j: spriteDeBloque("j"),
  l: spriteDeBloque("l"),
};

/** Todos los sprites de Derrumbe. */
export const SPRITES_DERRUMBE: readonly Sprite[] = FORMAS.map((forma) => SPRITES_BLOQUE[forma.id]);

/** El sprite del bloque de una celda de la escena, o `null` si está vacía. */
function spriteDeCelda(celda: string): Sprite | null {
  const forma = FORMAS.find((otra) => otra.celda === celda);
  return forma ? SPRITES_BLOQUE[forma.id] : null;
}

function rectangulo(
  contexto: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  ancho: number,
  alto: number,
): void {
  contexto.fillStyle = color;
  contexto.fillRect(x, y, ancho, alto);
}

/** Una línea de borde de `grosor` px por dentro del rectángulo dado. */
function borde(
  contexto: CanvasRenderingContext2D,
  color: string,
  { x, y, ancho, alto }: { x: number; y: number; ancho: number; alto: number },
  grosor: number,
): void {
  rectangulo(contexto, color, x, y, ancho, grosor);
  rectangulo(contexto, color, x, y + alto - grosor, ancho, grosor);
  rectangulo(contexto, color, x, y + grosor, grosor, alto - 2 * grosor);
  rectangulo(contexto, color, x + ancho - grosor, y + grosor, grosor, alto - 2 * grosor);
}

function dibujarPanel(contexto: CanvasRenderingContext2D, puntos: number, lineas: number): void {
  rectangulo(contexto, COLOR_PANEL, MARCO.x, MARCO.y, MARCO.ancho, MARCO.alto);
  borde(contexto, CIAN, MARCO, GROSOR_MARCO);
  rectangulo(contexto, COLOR_CAJA, CAJA.x, CAJA.y, CAJA.ancho, CAJA.alto);
  contexto.font = FUENTE;
  contexto.textAlign = "left";
  contexto.textBaseline = "top";
  contexto.fillStyle = COLOR_ETIQUETA;
  contexto.fillText(TEXTO_SIGUIENTE, POSICION_SIGUIENTE.x, POSICION_SIGUIENTE.y);
  contexto.fillText(TEXTO_PUNTOS, POSICION_PUNTOS.x, POSICION_PUNTOS.y);
  contexto.fillText(TEXTO_LINEAS, POSICION_LINEAS.x, POSICION_LINEAS.y);
  contexto.fillStyle = DORADO;
  contexto.fillText(formatearPuntuacion(puntos), POSICION_VALOR_PUNTOS.x, POSICION_VALOR_PUNTOS.y);
  contexto.fillText(String(lineas), POSICION_VALOR_LINEAS.x, POSICION_VALOR_LINEAS.y);
}

/** La pieza siguiente, centrada en su caja por las casillas que ocupa (no por su caja de 2 × 2 a 4 × 4). */
function dibujarSiguiente(contexto: CanvasRenderingContext2D, siguiente: Cuadricula): void {
  const ocupadas = siguiente.flatMap((fila, f) =>
    fila.flatMap((celda, c) => (spriteDeCelda(celda) ? [{ f, c, celda }] : [])),
  );
  if (ocupadas.length === 0) {
    return;
  }
  const filaMinima = Math.min(...ocupadas.map(({ f }) => f));
  const filaMaxima = Math.max(...ocupadas.map(({ f }) => f));
  const columnaMinima = Math.min(...ocupadas.map(({ c }) => c));
  const columnaMaxima = Math.max(...ocupadas.map(({ c }) => c));
  const x0 = CAJA.x + (CAJA.ancho - (columnaMaxima - columnaMinima + 1) * CASILLA) / 2;
  const y0 = CAJA.y + (CAJA.alto - (filaMaxima - filaMinima + 1) * CASILLA) / 2;
  for (const { f, c, celda } of ocupadas) {
    dibujarSprite(
      contexto,
      spriteDeCelda(celda) as Sprite,
      x0 + (c - columnaMinima) * CASILLA,
      y0 + (f - filaMinima) * CASILLA,
    );
  }
}

/** Dibuja la partida de Derrumbe: el pozo con la pieza que cae y lo fijado, y el panel con la siguiente. */
export function dibujarDerrumbe(contexto: CanvasRenderingContext2D, juego: Juego): void {
  if (!(juego instanceof Derrumbe)) {
    throw new TypeError("dibujarDerrumbe solo dibuja partidas de Derrumbe");
  }
  const escena = juego.escena();
  if (escena.tipo !== "cuadricula") {
    throw new TypeError("Derrumbe tiene que dar una escena de cuadrícula");
  }
  const marcador = juego.marcador();
  borde(contexto, CIAN, BORDE_POZO, 1);
  rectangulo(contexto, COLOR_POZO, POZO.x, POZO.y, POZO.ancho, POZO.alto);
  dibujarPanel(contexto, marcador.puntos ?? 0, marcador.lineas ?? 0);
  if (escena.siguiente) {
    dibujarSiguiente(contexto, escena.siguiente);
  }
  escena.cuadricula.forEach((fila, f) => {
    fila.forEach((celda, c) => {
      const sprite = spriteDeCelda(celda);
      if (sprite) {
        dibujarSprite(contexto, sprite, POZO.x + c * CASILLA, POZO.y + f * CASILLA);
      }
    });
  });
}
