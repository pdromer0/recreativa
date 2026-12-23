import { ALTO_LIENZO, ANCHO_LIENZO } from "../mueble";

// Un lienzo 2D falso que guarda lo que se pinta, solo para los tests: cada rectángulo y cada texto
// con su color, y el color de cada píxel (el último que se pintó), para leer lo que se ha dibujado.

export interface RectanguloPintado {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
  readonly color: string;
}

/** Un texto pintado, con la caja que ocupa (cada carácter mide lo que el cuerpo de la fuente). */
export interface TextoPintado {
  readonly texto: string;
  readonly color: string;
  readonly fuente: string;
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

interface Estilo {
  fillStyle: string;
  font: string;
  textAlign: string;
  textBaseline: string;
}

export class LienzoDePixeles {
  imageSmoothingEnabled = true;
  fillStyle = "#000000";
  font = "10px sans-serif";
  textAlign = "start";
  textBaseline = "alphabetic";

  readonly rectangulos: RectanguloPintado[] = [];
  readonly textos: TextoPintado[] = [];
  private readonly pixeles = new Map<number, string>();
  private readonly guardados: Estilo[] = [];

  /** El contexto, con el tipo que usan los juegos. */
  get contexto(): CanvasRenderingContext2D {
    return this as unknown as CanvasRenderingContext2D;
  }

  save(): void {
    const { fillStyle, font, textAlign, textBaseline } = this;
    this.guardados.push({ fillStyle, font, textAlign, textBaseline });
  }

  restore(): void {
    const estilo = this.guardados.pop();
    if (estilo) {
      Object.assign(this, estilo);
    }
  }

  fillRect(x: number, y: number, ancho: number, alto: number): void {
    this.rectangulos.push({ x, y, ancho, alto, color: this.fillStyle });
    for (let f = Math.max(0, y); f < Math.min(ALTO_LIENZO, y + alto); f++) {
      for (let c = Math.max(0, x); c < Math.min(ANCHO_LIENZO, x + ancho); c++) {
        this.pixeles.set(f * ANCHO_LIENZO + c, this.fillStyle);
      }
    }
  }

  clearRect(x: number, y: number, ancho: number, alto: number): void {
    for (let f = Math.max(0, y); f < Math.min(ALTO_LIENZO, y + alto); f++) {
      for (let c = Math.max(0, x); c < Math.min(ANCHO_LIENZO, x + ancho); c++) {
        this.pixeles.delete(f * ANCHO_LIENZO + c);
      }
    }
  }

  fillText(texto: string, x: number, y: number): void {
    const cuerpo = Number.parseFloat(/(\d+(?:\.\d+)?)px/.exec(this.font)?.[1] ?? "10");
    const ancho = texto.length * cuerpo;
    let izquierda = x;
    if (this.textAlign === "center") {
      izquierda = x - ancho / 2;
    } else if (this.textAlign === "right" || this.textAlign === "end") {
      izquierda = x - ancho;
    }
    const arriba = this.textBaseline === "top" ? y : y - cuerpo;
    this.textos.push({
      texto,
      color: this.fillStyle,
      fuente: this.font,
      x: izquierda,
      y: arriba,
      ancho,
      alto: cuerpo,
    });
  }

  /** El color del píxel (el último que se pintó), o `null` si no hay nada. */
  pixel(x: number, y: number): string | null {
    return this.pixeles.get(y * ANCHO_LIENZO + x) ?? null;
  }

  /** Los píxeles de un rectángulo (por defecto, todo el lienzo) que tienen ese color, como `[x, y]`. */
  pixelesDeColor(
    color: string,
    x = 0,
    y = 0,
    ancho = ANCHO_LIENZO,
    alto = ALTO_LIENZO,
  ): [number, number][] {
    const encontrados: [number, number][] = [];
    for (let f = y; f < y + alto; f++) {
      for (let c = x; c < x + ancho; c++) {
        if (this.pixel(c, f) === color) {
          encontrados.push([c, f]);
        }
      }
    }
    return encontrados;
  }
}
