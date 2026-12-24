import { formatearPuntuacion } from "../marcas";
import type { Juego, Objeto } from "../reglas/juego";
import { ALTO, ANCHO, ESCUDO, Marcianos, NAVE_APAGADA, OBJETOS, VIDAS } from "../reglas/marcianos";
import { dibujarSprite, type Sprite } from "./sprites";

/**
 * El dibujo de Marcianos («Marcianos» de hito-2.md): arriba, la banda del marcador con las vidas
 * (naves pequeñas) a la izquierda, la puntuación dorada de 6 cifras en el centro y los 5 segmentos
 * del escudo a la derecha; debajo, el campo de juego con los enemigos dorados, la nave cian con su
 * estela y los disparos. Las reglas ya dan cada objeto en píxeles del lienzo de 320 × 240; aquí se
 * redondean al píxel y se recortan al campo, para que nada pise el marcador.
 */

/** La banda del marcador, arriba del todo. */
export const BANDA = { x: 0, y: 0, ancho: ANCHO, alto: 24 } as const;

/** El campo de juego: todo lo de debajo de la banda. La formación empieza en y = 32. */
export const CAMPO = { x: 0, y: BANDA.alto, ancho: ANCHO, alto: ALTO - BANDA.alto } as const;

export const FUENTE = '8px "Press Start 2P"';
/** El dorado de la puntuación: contrasta 4,5:1 o más con la banda aun con blanco detrás. */
export const DORADO = "#F8C64A";
/** La banda: translúcida, para que se vea el cielo del planeta rojo. */
export const COLOR_BANDA = "rgba(0, 0, 0, 0.7)";

/** Dónde va la puntuación: centrada a lo ancho, alineada arriba. */
export const POSICION_PUNTUACION = { x: ANCHO / 2, y: 8 } as const;

/** Dónde van las vidas: la primera en `x`, y cada una `paso` px a la derecha de la anterior. */
export const POSICION_VIDAS = { x: 8, y: 9, paso: 12 } as const;

/** Dónde van los segmentos del escudo: el primero en `x`, cada uno `paso` px a la derecha; el último acaba en 312. */
export const POSICION_ESCUDO = { x: 274, y: 9, paso: 8 } as const;

/** Lo que va la estela por debajo de la nave y a su derecha (la nave mide 16 × 8). */
export const ESTELA = { dx: 6, dy: 8 } as const;

/** Los cian de la nave y del disparo propio, el núcleo naranja y los dorados de los enemigos. */
export const CIAN = "#2FD6C8";
export const NUCLEO_ENEMIGO = "#FF5A1F";
export const NUCLEO_NAVE = "#FF8A1F";

/** Los tonos de los enemigos: luz arriba a la izquierda, dorado, sombra abajo a la derecha y núcleo. */
export const PALETA_ENEMIGO = {
  L: "#FFE9A8",
  M: DORADO,
  S: "#B07A1E",
  N: NUCLEO_ENEMIGO,
} as const;

/** Los tonos de la nave, sus vidas y el escudo: luz, cian, sombra y el núcleo naranja. */
export const PALETA_NAVE = { L: "#A8F5EE", M: CIAN, S: "#177A72", N: NUCLEO_NAVE } as const;
const PALETA_CIAN = { L: PALETA_NAVE.L, M: CIAN, S: PALETA_NAVE.S } as const;

/** La estela: amarilla y naranja. */
export const PALETA_ESTELA = { A: "#FFE08A", B: NUCLEO_NAVE } as const;

/** Los disparos: el propio, cian; los enemigos, naranjas. */
export const PALETA_DISPARO = { L: "#D6FFFB", M: CIAN } as const;
export const PALETA_DISPARO_ENEMIGO = { L: "#FFC27A", M: "#FF7A1F" } as const;

/** El segmento perdido del escudo: solo su contorno, en un cian oscuro. */
export const PALETA_SEGMENTO_VACIO = { D: "#1B4A47" } as const;

function sprite(
  nombre: string,
  filas: readonly string[],
  paleta: Readonly<Record<string, string>>,
): Sprite {
  return { nombre, ancho: (filas[0] as string).length, alto: filas.length, filas, paleta };
}

/** Los dos dibujos de cada enemigo, por su tipo en la escena. */
export const SPRITES_ENEMIGO: Readonly<Record<string, readonly [Sprite, Sprite]>> = {
  rombo: [
    sprite(
      "rombo-0",
      [
        "...LL...",
        "..LLMM..",
        ".LMNNMM.",
        "LMNNNNMS",
        "LMNNNNMS",
        ".MMNNMS.",
        "..MMSS..",
        "...SS...",
      ],
      PALETA_ENEMIGO,
    ),
    sprite(
      "rombo-1",
      [
        "...LL...",
        "..LLMM..",
        ".LMMMMS.",
        "LMMNNMMS",
        "LMMNNMMS",
        ".MMMMMS.",
        "..MMSS..",
        "...SS...",
      ],
      PALETA_ENEMIGO,
    ),
  ],
  alado: [
    sprite(
      "alado-0",
      [
        "L....LM....S",
        "LM..LMMS..MS",
        ".LMLMNNMSMS.",
        "..LMNNNNMS..",
        "..LMNNNNMS..",
        "...MMNNSS...",
        "....MMSS....",
        ".....SS.....",
      ],
      PALETA_ENEMIGO,
    ),
    sprite(
      "alado-1",
      [
        ".....LM.....",
        "....LMMS....",
        "...LMNNMS...",
        "..LMNNNNMS..",
        ".LMLNNNNMSM.",
        "LM..MNNS..MS",
        "L....MS....S",
        ".....SS.....",
      ],
      PALETA_ENEMIGO,
    ),
  ],
  acorazado: [
    sprite(
      "acorazado-0",
      [
        "......LLMM......",
        ".....LMMMMS.....",
        "....LMMMMMMS....",
        "...LMMNNNNMMS...",
        "..LMMNNNNNNMMS..",
        ".LMMNNNNNNNNMMS.",
        "LMMMNNNNNNNNMMMS",
        "LMMMMNNNNNNMMMMS",
        "LMMMMMNNNNMMMMMS",
        "LMMMMMMMMMMMMMMS",
        ".MMMMMMMMMMMMMS.",
        "..MMSS....MMSS..",
        ".MMS........MMS.",
        ".MS..........MS.",
        "MS............MS",
        "S..............S",
      ],
      PALETA_ENEMIGO,
    ),
    sprite(
      "acorazado-1",
      [
        "......LLMM......",
        ".....LMMMMS.....",
        "....LMMMMMMS....",
        "...LMMNNNNMMS...",
        "..LMMNNNNNNMMS..",
        ".LMMNNNNNNNNMMS.",
        "LMMMNNNNNNNNMMMS",
        "LMMMMNNNNNNMMMMS",
        "LMMMMMNNNNMMMMMS",
        "LMMMMMMMMMMMMMMS",
        ".MMMMMMMMMMMMMS.",
        "..MMSS....MMSS..",
        "...MMS....MMS...",
        "....MS....MS....",
        "...MS......MS...",
        "..S..........S..",
      ],
      PALETA_ENEMIGO,
    ),
  ],
};

/** La nave: 16 × 8, cian con el núcleo naranja. */
export const SPRITE_NAVE = sprite(
  "nave",
  [
    ".......LM.......",
    "......LMMS......",
    "......LNNS......",
    "...L..LNNS..M...",
    "..LM.LMNNMS.MS..",
    ".LMMMMMMMMMMMMS.",
    "LMMMMMMMMMMMMMMS",
    "MSSS..SSSS..SSSS",
  ],
  PALETA_NAVE,
);

/** La estela bajo la nave, que parpadea entre larga y corta. */
export const SPRITES_ESTELA: readonly [Sprite, Sprite] = [
  sprite("estela-0", [".AA.", ".AB.", ".BB.", "..B."], PALETA_ESTELA),
  sprite("estela-1", [".AA.", ".BB.", "....", "...."], PALETA_ESTELA),
];

export const SPRITE_DISPARO = sprite(
  "disparo",
  ["LM", "LM", "LM", "LM", "MM", "MM"],
  PALETA_DISPARO,
);
export const SPRITE_DISPARO_ENEMIGO = sprite(
  "disparo-enemigo",
  ["MM", "LM", "LM", "MM", "MM", "LM"],
  PALETA_DISPARO_ENEMIGO,
);

/** Una vida del marcador: una nave pequeña de 8 × 5. */
export const SPRITE_VIDA = sprite(
  "vida",
  ["...LM...", "..LMMS..", ".LMMMMS.", "LMMMMMMS", "MS.SS.SS"],
  PALETA_CIAN,
);

/** Un segmento del escudo, de 6 × 6: lleno, o vacío (perdido). */
export const SPRITE_SEGMENTO = sprite(
  "segmento",
  ["LLLLLM", "LMMMMS", "LMMMMS", "LMMMMS", "LMMMMS", "MSSSSS"],
  PALETA_CIAN,
);
export const SPRITE_SEGMENTO_VACIO = sprite(
  "segmento-vacio",
  ["DDDDDD", "D....D", "D....D", "D....D", "D....D", "DDDDDD"],
  PALETA_SEGMENTO_VACIO,
);

/** Todos los sprites de Marcianos. */
export const SPRITES_MARCIANOS: readonly Sprite[] = [
  ...Object.values(SPRITES_ENEMIGO).flat(),
  SPRITE_NAVE,
  ...SPRITES_ESTELA,
  SPRITE_DISPARO,
  SPRITE_DISPARO_ENEMIGO,
  SPRITE_VIDA,
  SPRITE_SEGMENTO,
  SPRITE_SEGMENTO_VACIO,
];

/** Pinta un sprite redondeado al píxel y solo en las filas que caen dentro del campo de juego. */
function dibujarEnElCampo(
  contexto: CanvasRenderingContext2D,
  dibujo: Sprite,
  x: number,
  y: number,
): void {
  const izquierda = Math.round(x);
  const arriba = Math.round(y);
  const desde = Math.max(0, CAMPO.y - arriba);
  const hasta = Math.min(dibujo.alto, CAMPO.y + CAMPO.alto - arriba);
  if (desde >= hasta) {
    return;
  }
  const filas = dibujo.filas.slice(desde, hasta);
  dibujarSprite(contexto, { ...dibujo, alto: filas.length, filas }, izquierda, arriba + desde);
}

function dibujarObjeto(contexto: CanvasRenderingContext2D, objeto: Objeto): void {
  const enemigo = SPRITES_ENEMIGO[objeto.tipo];
  if (enemigo) {
    dibujarEnElCampo(contexto, enemigo[objeto.dibujo % 2] as Sprite, objeto.x, objeto.y);
    return;
  }
  switch (objeto.tipo) {
    case OBJETOS.disparo:
      dibujarEnElCampo(contexto, SPRITE_DISPARO, objeto.x, objeto.y);
      return;
    case OBJETOS.disparoEnemigo:
      dibujarEnElCampo(contexto, SPRITE_DISPARO_ENEMIGO, objeto.x, objeto.y);
      return;
    case OBJETOS.nave:
      if (objeto.dibujo === NAVE_APAGADA) {
        return;
      }
      dibujarEnElCampo(contexto, SPRITE_NAVE, objeto.x, objeto.y);
      dibujarEnElCampo(
        contexto,
        SPRITES_ESTELA[objeto.dibujo % 2] as Sprite,
        objeto.x + ESTELA.dx,
        objeto.y + ESTELA.dy,
      );
      return;
    default:
  }
}

/** El marcador: las vidas que quedan, la puntuación de 6 cifras y los 5 segmentos del escudo. */
function dibujarMarcador(
  contexto: CanvasRenderingContext2D,
  puntos: number,
  vidas: number,
  escudo: number,
): void {
  contexto.fillStyle = COLOR_BANDA;
  contexto.fillRect(BANDA.x, BANDA.y, BANDA.ancho, BANDA.alto);
  for (let i = 0; i < Math.min(vidas, VIDAS); i++) {
    dibujarSprite(
      contexto,
      SPRITE_VIDA,
      POSICION_VIDAS.x + i * POSICION_VIDAS.paso,
      POSICION_VIDAS.y,
    );
  }
  contexto.font = FUENTE;
  contexto.textAlign = "center";
  contexto.textBaseline = "top";
  contexto.fillStyle = DORADO;
  contexto.fillText(formatearPuntuacion(puntos), POSICION_PUNTUACION.x, POSICION_PUNTUACION.y);
  for (let i = 0; i < ESCUDO; i++) {
    dibujarSprite(
      contexto,
      i < escudo ? SPRITE_SEGMENTO : SPRITE_SEGMENTO_VACIO,
      POSICION_ESCUDO.x + i * POSICION_ESCUDO.paso,
      POSICION_ESCUDO.y,
    );
  }
}

/** Dibuja la partida de Marcianos: el marcador arriba y, en el campo, los enemigos, los disparos y la nave. */
export function dibujarMarcianos(contexto: CanvasRenderingContext2D, juego: Juego): void {
  if (!(juego instanceof Marcianos)) {
    throw new TypeError("dibujarMarcianos solo dibuja partidas de Marcianos");
  }
  const escena = juego.escena();
  if (escena.tipo !== "objetos") {
    throw new TypeError("Marcianos tiene que dar una escena de objetos");
  }
  const marcador = juego.marcador();
  dibujarMarcador(contexto, marcador.puntos ?? 0, marcador.vidas ?? 0, marcador.escudo ?? 0);
  for (const objeto of escena.objetos) {
    dibujarObjeto(contexto, objeto);
  }
}
