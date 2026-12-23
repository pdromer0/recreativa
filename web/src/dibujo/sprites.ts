/**
 * Los sprites de pixel art («Web · Dibujo» de docs/diseno.md): una matriz de letras con su paleta,
 * en el código. Una letra de la paleta es un color; el punto es transparente. Bisel: luz arriba a la
 * izquierda y sombra abajo a la derecha.
 */
export interface Sprite {
  readonly nombre: string;
  readonly ancho: number;
  readonly alto: number;
  /** Una cadena por fila, de `ancho` letras. */
  readonly filas: readonly string[];
  /** El color (`#RRGGBB`) de cada letra. */
  readonly paleta: Readonly<Record<string, string>>;
}

/** La letra de un píxel sin pintar. */
export const TRANSPARENTE = ".";

/** Pinta un sprite con su esquina de arriba a la izquierda en (`x`, `y`), por tiras de un color. */
export function dibujarSprite(
  contexto: CanvasRenderingContext2D,
  sprite: Sprite,
  x: number,
  y: number,
): void {
  sprite.filas.forEach((fila, f) => {
    let inicio = 0;
    while (inicio < fila.length) {
      const letra = fila.charAt(inicio);
      let fin = inicio + 1;
      while (fin < fila.length && fila.charAt(fin) === letra) {
        fin += 1;
      }
      const color = sprite.paleta[letra];
      if (letra !== TRANSPARENTE && color !== undefined) {
        contexto.fillStyle = color;
        contexto.fillRect(x + inicio, y + f, fin - inicio, 1);
      }
      inicio = fin;
    }
  });
}
