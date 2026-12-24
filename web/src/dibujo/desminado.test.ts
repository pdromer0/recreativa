import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { buscarJuego, CATALOGO } from "../catalogo";
import { JuegoDePrueba } from "../pruebas/juego";
import { LienzoDePixeles } from "../pruebas/lienzo";
import { Desminado } from "../reglas/desminado";
import type { Accion, Casilla } from "../reglas/juego";
import { filasDeAyuda, TECLAS_COMUNES } from "../teclas";
import {
  BANDA,
  CASILLA,
  COLOR_BANDA,
  COLORES_NUMERO,
  casillaEn,
  DORADO,
  dibujarDesminado,
  FONDO_DESTAPADA,
  SPRITE_BANDERA,
  SPRITE_CURSOR,
  SPRITE_MINA,
  SPRITE_ROJA,
  SPRITES_DESMINADO,
  SPRITES_NUMERO,
  SPRITES_TAPADA,
  TABLERO,
  varianteDeTapada,
} from "./desminado";
import { dibujarSprite, type Sprite, TRANSPARENTE } from "./sprites";

// El dibujo de Desminado (hito-2.md, «Juegos» y «Desminado»): el catálogo, la disposición en el lienzo
// de 320 × 240, los sprites, los números, las minas al acabar y el cursor, leídos de un lienzo falso
// que guarda los píxeles.

const ROJO_CASILLA = "#E8352C";
const COLOR_MINA = "#1B1B1B";
const ROJO_BANDERA = "#E02020";
const BLANCO = "#FFFFFF";
const NEGRO = "#000000";
const MUSGO = "#2F6B35";
const SEMILLA = 41;
const DESMINADO = buscarJuego(CATALOGO, "buscaminas");
if (!DESMINADO) {
  throw new Error("El catálogo no tiene Desminado");
}

function dibujar(juego: Desminado): LienzoDePixeles {
  const lienzo = new LienzoDePixeles();
  dibujarDesminado(lienzo.contexto, juego);
  return lienzo;
}

function en(juego: Desminado, fila: number, columna: number, accion: Accion): void {
  juego.apuntar({ fila, columna });
  juego.accion(accion);
}

/** La esquina de arriba a la izquierda de una casilla, en píxeles del lienzo. */
function esquina({ fila, columna }: Casilla): { x: number; y: number } {
  return { x: 16 + columna * 12, y: 36 + fila * 12 };
}

function clave({ fila, columna }: Casilla): string {
  return `${fila},${columna}`;
}

/** Las 40 minas dadas: N de las vecinas de (8, 8) y las demás en las primeras casillas lejanas. */
function minasConNumeroEnElCentro(n: number): Casilla[] {
  const cercanas: Casilla[] = [];
  for (let f = 7; f <= 9; f++) {
    for (let c = 7; c <= 9; c++) {
      if (f !== 8 || c !== 8) {
        cercanas.push({ fila: f, columna: c });
      }
    }
  }
  const lejanas: Casilla[] = [];
  for (let i = 0; lejanas.length < 40 - n; i++) {
    lejanas.push({ fila: Math.floor(i / 16), columna: i % 16 });
  }
  return [...cercanas.slice(0, n), ...lejanas];
}

/** La primera casilla (de arriba abajo) oculta y sin mina. */
function ocultaSinMina(juego: Desminado): Casilla {
  const minas = new Set(juego.minas().map(clave));
  const escena = juego.escena();
  for (let fila = 0; fila < 16; fila++) {
    for (let columna = 0; columna < 16; columna++) {
      const celda = escena.tipo === "cuadricula" ? escena.cuadricula[fila]?.[columna] : undefined;
      if (celda === "oculta" && !minas.has(clave({ fila, columna }))) {
        return { fila, columna };
      }
    }
  }
  throw new Error("no queda ninguna casilla oculta sin mina");
}

/** Descubre todas las casillas sin mina que siguen ocultas. */
function ganar(juego: Desminado): void {
  const minas = new Set(juego.minas().map(clave));
  for (let fila = 0; fila < 16; fila++) {
    for (let columna = 0; columna < 16; columna++) {
      const escena = juego.escena();
      const celda = escena.tipo === "cuadricula" ? escena.cuadricula[fila]?.[columna] : undefined;
      if (!minas.has(clave({ fila, columna })) && celda === "oculta") {
        en(juego, fila, columna, "descubrir");
      }
    }
  }
}

/** El contraste de WCAG entre dos colores `#RRGGBB`. */
function contraste(a: string, b: string): number {
  const luminancia = (color: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const canal = Number.parseInt(color.slice(i, i + 2), 16) / 255;
      return canal <= 0.03928 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * (r as number) + 0.7152 * (g as number) + 0.0722 * (bl as number);
  };
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return ((claro as number) + 0.05) / ((oscuro as number) + 0.05);
}

describe("desminado: el catálogo", () => {
  test("incluye buscaminas, «Desminado», menor es mejor, en décimas, y va después de Víbora", () => {
    const entrada = buscarJuego(CATALOGO, "buscaminas");
    expect(entrada).toBeDefined();
    expect(CATALOGO.indexOf(entrada as NonNullable<typeof entrada>)).toBe(1);
    expect(entrada?.nombre).toBe("Desminado");
    expect(entrada?.sentido).toBe("menor");
    expect(entrada?.formato).toBe("decimas");
    expect(entrada?.fondo).toBe("/imagenes/desminado-jardin.png");
    expect(entrada?.ignoraRepeticion).toBe(false);
    expect(entrada?.finAlLado).toBe(true);
    expect(entrada?.casillaEn).toBe(casillaEn);
    expect(entrada?.crear(1)).toBeInstanceOf(Desminado);
  });

  test("Espacio descubre y M marca, con el botón rojo y el amarillo", () => {
    const entrada = buscarJuego(CATALOGO, "buscaminas");
    expect(entrada?.teclas.map(({ tecla, nombre, accion }) => ({ tecla, nombre, accion }))).toEqual(
      [
        { tecla: " ", nombre: "Espacio", accion: "descubrir" },
        { tecla: "m", nombre: "M", accion: "marcar" },
      ],
    );
    expect(entrada?.botones).toEqual({ rojo: "descubrir", amarillo: "marcar" });
    // La bandera alterna: su autorrepetición no llega (hito-2.md, «Flechas mantenidas»). Espacio, que
    // no alterna, no lo pide.
    expect(entrada?.teclas.map((tecla) => tecla.repite)).toEqual([undefined, false]);
  });

  test("la ayuda dice también el clic izquierdo y el derecho, junto a sus teclas", () => {
    const { comunes, propias } = filasDeAyuda(DESMINADO);
    expect(propias).toEqual([
      { teclas: ["Espacio"], descripcion: "Descubrir o clic izquierdo" },
      { teclas: ["M"], descripcion: "Bandera o clic derecho" },
    ]);
    // Las comunes siguen: no sustituye ninguna (todas las de `TECLAS_COMUNES`, agrupadas en filas).
    expect(comunes.flatMap((fila) => fila.teclas).sort()).toEqual(
      TECLAS_COMUNES.map((comun) => comun.nombre).sort(),
    );
    // Cada descripción cabe en una línea de la ayuda: 28 columnas de 8 px entre el margen y la tecla.
    for (const fila of propias) {
      expect(fila.descripcion.length).toBeLessThanOrEqual(28);
    }
  });

  test("dibujar un juego que no es Desminado es un error", () => {
    const lienzo = new LienzoDePixeles();
    const ajeno = new JuegoDePrueba(1, { mantenidas: false, raton: false });
    expect(() => dibujarDesminado(lienzo.contexto, ajeno)).toThrow(TypeError);
  });
});

describe("desminado: la disposición en el lienzo", () => {
  test("el tablero es de 16 × 16 casillas de 12 px (192 × 192) y deja sitio a su derecha", () => {
    expect(CASILLA).toBe(12);
    expect(TABLERO).toEqual({ x: 16, y: 36, ancho: 192, alto: 192 });
    expect(TABLERO.x + TABLERO.ancho).toBeLessThan(320);
    // Por encima de la línea de teclas de la partida, que ocupa la última línea de 10 px menos su aire.
    expect(TABLERO.y + TABLERO.alto).toBeLessThanOrEqual(231);
  });

  test("todo lo que se pinta está dentro del lienzo, y el marcador no se solapa con el tablero", () => {
    const lienzo = dibujar(new Desminado(SEMILLA));
    for (const r of lienzo.rectangulos) {
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.x + r.ancho).toBeLessThanOrEqual(320);
      expect(r.y + r.alto).toBeLessThanOrEqual(240);
    }
    const banda = lienzo.rectangulos.filter((r) => r.y < TABLERO.y);
    const tablero = lienzo.rectangulos.filter((r) => r.y >= TABLERO.y);
    expect(banda).toEqual([{ ...BANDA, color: "rgba(0, 0, 0, 0.7)" }]);
    expect(tablero.length).toBeGreaterThan(0);
    for (const r of tablero) {
      expect(r.x).toBeGreaterThanOrEqual(TABLERO.x);
      expect(r.y).toBeGreaterThanOrEqual(TABLERO.y);
      expect(r.x + r.ancho).toBeLessThanOrEqual(TABLERO.x + TABLERO.ancho);
      expect(r.y + r.alto).toBeLessThanOrEqual(TABLERO.y + TABLERO.alto);
    }
    expect(BANDA.y + BANDA.alto).toBeLessThanOrEqual(TABLERO.y);
    // Cada casilla, tapada y con el cursor, está pintada entera: no queda ningún hueco en el tablero.
    let huecos = 0;
    for (let y = TABLERO.y; y < TABLERO.y + TABLERO.alto; y++) {
      for (let x = TABLERO.x; x < TABLERO.x + TABLERO.ancho; x++) {
        huecos += lienzo.pixel(x, y) === null ? 1 : 0;
      }
    }
    expect(huecos).toBe(0);
    // Y nada fuera del tablero y de la banda.
    expect(lienzo.pixel(TABLERO.x - 1, TABLERO.y)).toBeNull();
    expect(lienzo.pixel(TABLERO.x + TABLERO.ancho, TABLERO.y)).toBeNull();
    expect(lienzo.pixel(TABLERO.x, TABLERO.y + TABLERO.alto)).toBeNull();
  });

  test("la ventana de fin, a la derecha, no llega al tablero (según el CSS)", () => {
    const css = readFileSync(new URL("../estilos.css", import.meta.url), "utf8");
    const bloque = /\.partida-fin-lado\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
    const derecha = Number.parseFloat(/right:\s*([\d.]+)%/.exec(bloque)?.[1] ?? "NaN");
    const ancho = Number.parseFloat(/max-width:\s*([\d.]+)%/.exec(bloque)?.[1] ?? "NaN");
    expect(derecha).toBeGreaterThanOrEqual(0);
    expect(ancho).toBeGreaterThan(0);
    const izquierdaDeLaVentana = (320 * (100 - derecha - ancho)) / 100;
    expect(izquierdaDeLaVentana).toBeGreaterThanOrEqual(TABLERO.x + TABLERO.ancho);
  });

  test("el marcador dice el tiempo y las minas que faltan, con sus colores, dentro de su banda", () => {
    const lienzo = dibujar(new Desminado(SEMILLA));
    expect(lienzo.textos.map((texto) => [texto.texto, texto.color])).toEqual([
      ["TIEMPO", "#FFFFFF"],
      ["MINAS", "#FFFFFF"],
      ["0,0 s", DORADO],
      ["40", DORADO],
    ]);
    expect(DORADO).toBe("#F8C64A");
    // La banda es negra translúcida: lo más claro que puede quedar detrás del texto es el fondo del
    // jardín blanco visto a través de ella. Con ese peor caso, el dorado y las etiquetas contrastan
    // 4,5:1 o más (docs/diseno.md pide AA para el texto de Desminado).
    const alfa = Number.parseFloat(
      /rgba\(0,\s*0,\s*0,\s*([\d.]+)\)/.exec(COLOR_BANDA)?.[1] ?? "NaN",
    );
    expect(alfa).toBeGreaterThan(0);
    expect(alfa).toBeLessThanOrEqual(1);
    const canal = Math.round(255 * (1 - alfa))
      .toString(16)
      .padStart(2, "0");
    const peorFondo = `#${canal}${canal}${canal}`.toUpperCase();
    expect(contraste(DORADO, peorFondo)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(BLANCO, peorFondo)).toBeGreaterThanOrEqual(4.5);
    for (const texto of lienzo.textos) {
      expect(texto.fuente).toBe('8px "Press Start 2P"');
      expect(texto.x).toBeGreaterThanOrEqual(BANDA.x);
      expect(texto.y).toBeGreaterThanOrEqual(BANDA.y);
      expect(texto.x + texto.ancho).toBeLessThanOrEqual(BANDA.x + BANDA.ancho);
      expect(texto.y + texto.alto).toBeLessThanOrEqual(BANDA.y + BANDA.alto);
    }
  });

  test("el tiempo sube con la partida, no pasa de 99 999,9 s y las minas cuentan las banderas", () => {
    const juego = new Desminado(SEMILLA);
    en(juego, 7, 7, "descubrir");
    juego.avanzar(73.45);
    en(juego, 0, 0, "marcar");
    const [, , tiempo, minas] = dibujar(juego).textos;
    expect(tiempo?.texto).toBe("73,4 s");
    expect(minas?.texto).toBe("39");
    juego.avanzar(1e9);
    expect(dibujar(juego).textos[2]?.texto).toBe("99999,9 s");
  });

  test("el valor más ancho de cada dato (99999,9 s y -215 minas) cabe en la banda sin pisar la etiqueta ni al otro", () => {
    // Solo se abre (8, 8), con un 8; las otras 255 casillas se marcan: 40 − 255 = −215.
    const juego = new Desminado(SEMILLA, minasConNumeroEnElCentro(8));
    en(juego, 8, 8, "descubrir");
    juego.avanzar(1e9);
    for (let i = 0; i < 256; i++) {
      en(juego, Math.floor(i / 16), i % 16, "marcar");
    }
    const textos = dibujar(juego).textos;
    expect(textos.map((texto) => texto.texto)).toEqual(["TIEMPO", "MINAS", "99999,9 s", "-215"]);
    for (const texto of textos) {
      expect(texto.x).toBeGreaterThanOrEqual(BANDA.x);
      expect(texto.x + texto.ancho).toBeLessThanOrEqual(BANDA.x + BANDA.ancho);
    }
    // Ningún texto pisa a otro.
    for (const [i, a] of textos.entries()) {
      for (const b of textos.slice(i + 1)) {
        const separados = a.x + a.ancho <= b.x || b.x + b.ancho <= a.x;
        expect(separados, `«${a.texto}» y «${b.texto}»`).toBe(true);
      }
    }
  });
});

describe("desminado: los sprites", () => {
  test("hay 20: 7 tapadas, la destapada, la roja, 8 números, bandera, mina y cursor", () => {
    expect(SPRITES_TAPADA).toHaveLength(7);
    expect(SPRITES_NUMERO).toHaveLength(8);
    expect(SPRITES_DESMINADO).toHaveLength(20);
    expect(new Set(SPRITES_DESMINADO.map((sprite) => sprite.nombre)).size).toBe(20);
  });

  test("cada sprite mide 12 × 12 y solo usa letras de su paleta (o el punto transparente)", () => {
    for (const sprite of SPRITES_DESMINADO) {
      expect([sprite.ancho, sprite.alto], sprite.nombre).toEqual([12, 12]);
      expect(sprite.filas, sprite.nombre).toHaveLength(12);
      for (const fila of sprite.filas) {
        expect(fila, sprite.nombre).toHaveLength(12);
        for (const letra of fila) {
          expect(
            letra === TRANSPARENTE || Object.hasOwn(sprite.paleta, letra),
            `${sprite.nombre}: «${letra}»`,
          ).toBe(true);
        }
      }
      for (const [letra, color] of Object.entries(sprite.paleta)) {
        expect(color, `${sprite.nombre} ${letra}`).toMatch(/^#[0-9A-F]{6}$/);
        // Y cada color de la paleta se usa: no sobra ninguno.
        expect(
          sprite.filas.some((fila) => fila.includes(letra)),
          `${sprite.nombre}: «${letra}» no se usa`,
        ).toBe(true);
      }
    }
  });

  test("todo lo que se pinta de una partida acabada sale de las paletas (y la banda)", () => {
    const juego = new Desminado(SEMILLA);
    en(juego, 7, 7, "descubrir");
    en(juego, 0, 0, "marcar");
    const mina = juego.minas()[0] as Casilla;
    en(juego, mina.fila, mina.columna, "descubrir");
    const permitidos = new Set<string>(["rgba(0, 0, 0, 0.7)"]);
    for (const sprite of SPRITES_DESMINADO) {
      for (const color of Object.values(sprite.paleta)) {
        permitidos.add(color);
      }
    }
    for (const r of dibujar(juego).rectangulos) {
      expect(permitidos.has(r.color), r.color).toBe(true);
    }
  });

  test("dibujarSprite pinta cada casilla con los colores de su matriz", () => {
    const lienzo = new LienzoDePixeles();
    dibujarSprite(lienzo.contexto, SPRITES_TAPADA[0] as Sprite, 0, 0);
    // Luz arriba a la izquierda, sombra abajo a la derecha.
    expect(lienzo.pixel(0, 0)).toBe("#B5D3AE");
    expect(lienzo.pixel(5, 11)).toBe("#4E7A52");
    expect(lienzo.pixel(11, 5)).toBe("#4E7A52");
    expect(lienzo.pixel(5, 5)).toBe("#7FA878");
  });
});

describe("desminado: las casillas tapadas y el musgo", () => {
  test("hay 7 variantes distintas, cada una con 3 motas de musgo sobre la misma piedra", () => {
    const motas = SPRITES_TAPADA.map((sprite) => {
      const posiciones: string[] = [];
      sprite.filas.forEach((fila, f) => {
        [...fila].forEach((letra, c) => {
          if (letra === "G") {
            posiciones.push(`${f},${c}`);
          }
        });
      });
      return posiciones.join(" ");
    });
    for (const posiciones of motas) {
      expect(posiciones.split(" ")).toHaveLength(3);
    }
    expect(new Set(motas).size).toBe(7);
  });

  test("el musgo de cada casilla es fijo y cambia entre casillas contiguas, también en diagonal", () => {
    for (let fila = 0; fila < 16; fila++) {
      for (let columna = 0; columna < 16; columna++) {
        const variante = varianteDeTapada({ fila, columna });
        expect(variante).toBe(varianteDeTapada({ fila, columna }));
        for (const [df, dc] of [
          [0, 1],
          [1, 0],
          [1, 1],
          [1, -1],
        ] as const) {
          if (columna + dc >= 0 && columna + dc < 16 && fila + df < 16) {
            expect(
              varianteDeTapada({ fila: fila + df, columna: columna + dc }),
              `(${fila}, ${columna}) y (${fila + df}, ${columna + dc})`,
            ).not.toBe(variante);
          }
        }
      }
    }
  });

  test("en el lienzo, dos casillas contiguas tienen las motas en sitios distintos y la misma casilla, siempre en el mismo", () => {
    const motasDe = (lienzo: LienzoDePixeles, casilla: Casilla) => {
      const { x, y } = esquina(casilla);
      return lienzo
        .pixelesDeColor(MUSGO, x, y, 12, 12)
        .map(([px, py]) => `${px - x},${py - y}`)
        .join(" ");
    };
    const lienzo = dibujar(new Desminado(SEMILLA));
    const otro = dibujar(new Desminado(SEMILLA + 1));
    const a = motasDe(lienzo, { fila: 3, columna: 3 });
    const b = motasDe(lienzo, { fila: 3, columna: 4 });
    expect(a.split(" ")).toHaveLength(3);
    expect(a).not.toBe(b);
    expect(motasDe(otro, { fila: 3, columna: 3 })).toBe(a);
  });
});

describe("desminado: los números", () => {
  test("usan los colores de la especificación y cada uno contrasta 4,5:1 o más con #DCEBE2", () => {
    const esperados = [
      "#0000FF",
      "#007000",
      "#D00000",
      "#000080",
      "#800000",
      "#007070",
      "#000000",
      "#505050",
    ];
    expect(FONDO_DESTAPADA).toBe("#DCEBE2");
    for (const [i, color] of esperados.entries()) {
      const n = i + 1;
      expect(COLORES_NUMERO[n], `color del ${n}`).toBe(color);
      expect(SPRITES_NUMERO[i]?.paleta, `paleta del ${n}`).toEqual({ F: "#DCEBE2", N: color });
      expect(contraste(color, "#DCEBE2"), `contraste del ${n}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  test("cada casilla destapada del tablero lleva su número, en su color, sobre el fondo liso", () => {
    for (let n = 1; n <= 8; n++) {
      const juego = new Desminado(SEMILLA, minasConNumeroEnElCentro(n));
      en(juego, 8, 8, "descubrir");
      // El cursor queda en (8, 8): se mira otra casilla abierta... no hay: se aparta el cursor.
      juego.apuntar({ fila: 15, columna: 15 });
      const lienzo = dibujar(juego);
      const { x, y } = esquina({ fila: 8, columna: 8 });
      const color = COLORES_NUMERO[n] as string;
      const pintados = lienzo.pixelesDeColor(color, x, y, 12, 12);
      expect(pintados.length, `número ${n}`).toBeGreaterThan(8);
      expect(lienzo.pixel(x, y), `fondo del ${n}`).toBe("#DCEBE2");
      // Los píxeles del número están dentro de la casilla, sin tocar su borde.
      for (const [px, py] of pintados) {
        expect(px).toBeGreaterThan(x);
        expect(px).toBeLessThan(x + 11);
        expect(py).toBeGreaterThan(y);
        expect(py).toBeLessThan(y + 11);
      }
    }
  });

  test("una casilla abierta sin minas alrededor es lisa, sin número", () => {
    const juego = new Desminado(SEMILLA, minasConNumeroEnElCentro(0));
    // Una bandera en (15, 15) impide que se abra todo y se gane: el cursor sigue libre.
    en(juego, 15, 15, "marcar");
    en(juego, 8, 8, "descubrir");
    expect(juego.terminado).toBe(false);
    juego.apuntar({ fila: 15, columna: 15 });
    const lienzo = dibujar(juego);
    const { x, y } = esquina({ fila: 8, columna: 8 });
    for (let dy = 0; dy < 12; dy++) {
      for (let dx = 0; dx < 12; dx++) {
        expect(lienzo.pixel(x + dx, y + dy)).toBe("#DCEBE2");
      }
    }
  });
});

describe("desminado: la bandera, las minas y el cursor", () => {
  test("la bandera es roja con el mástil blanco y se pinta sobre la piedra", () => {
    const juego = new Desminado(SEMILLA);
    en(juego, 4, 9, "marcar");
    juego.apuntar({ fila: 15, columna: 15 });
    const lienzo = dibujar(juego);
    const { x, y } = esquina({ fila: 4, columna: 9 });
    expect(lienzo.pixelesDeColor(ROJO_BANDERA, x, y, 12, 12).length).toBeGreaterThan(10);
    expect(lienzo.pixelesDeColor(BLANCO, x, y, 12, 12).length).toBeGreaterThan(5);
    // El borde de arriba a la izquierda es la piedra (su luz).
    expect(lienzo.pixel(x, y)).toBe("#B5D3AE");
    expect(SPRITE_BANDERA.paleta.R).toBe(ROJO_BANDERA);
    expect(SPRITE_BANDERA.paleta.B).toBe(BLANCO);
  });

  test("al perder se ven todas las minas y la destapada va sobre casilla roja", () => {
    const juego = new Desminado(SEMILLA);
    en(juego, 7, 7, "descubrir");
    const sinMina = ocultaSinMina(juego);
    en(juego, sinMina.fila, sinMina.columna, "marcar");
    const minas = juego.minas();
    en(juego, (minas[3] as Casilla).fila, (minas[3] as Casilla).columna, "marcar");
    const pisada = minas[5] as Casilla;
    en(juego, pisada.fila, pisada.columna, "descubrir");
    expect(juego.terminado).toBe(true);
    const lienzo = dibujar(juego);
    for (const mina of minas) {
      const { x, y } = esquina(mina);
      expect(lienzo.pixelesDeColor(COLOR_MINA, x, y, 12, 12).length, clave(mina)).toBeGreaterThan(
        20,
      );
      // Un píxel que no toca ni el recuadro del cursor (que se queda en la mina pisada) ni la esfera.
      const fondo = clave(mina) === clave(pisada) ? ROJO_CASILLA : "#DCEBE2";
      expect(lienzo.pixel(x + 2, y + 3), `fondo de ${clave(mina)}`).toBe(fondo);
    }
    // Hay una sola casilla roja y ninguna bandera sobre una mina.
    const roja = esquina(pisada);
    const rojos = lienzo.pixelesDeColor(ROJO_CASILLA);
    expect(rojos.length).toBeGreaterThan(8);
    expect(rojos).toEqual(lienzo.pixelesDeColor(ROJO_CASILLA, roja.x, roja.y, 12, 12));
    const { x: bx, y: by } = esquina(minas[3] as Casilla);
    expect(lienzo.pixelesDeColor(ROJO_BANDERA, bx, by, 12, 12)).toEqual([]);
    // La bandera donde no había mina sigue.
    const falsa = esquina(sinMina);
    expect(lienzo.pixelesDeColor(ROJO_BANDERA, falsa.x, falsa.y, 12, 12).length).toBeGreaterThan(
      10,
    );
  });

  test("al ganar también se ven todas las minas, sin casilla roja", () => {
    const juego = new Desminado(SEMILLA);
    en(juego, 7, 7, "descubrir");
    const minas = juego.minas();
    en(juego, (minas[0] as Casilla).fila, (minas[0] as Casilla).columna, "marcar");
    ganar(juego);
    expect(juego.ganado).toBe(true);
    const lienzo = dibujar(juego);
    for (const mina of minas) {
      const { x, y } = esquina(mina);
      expect(lienzo.pixelesDeColor(COLOR_MINA, x, y, 12, 12).length, clave(mina)).toBeGreaterThan(
        20,
      );
      expect(lienzo.pixel(x + 2, y + 3), `fondo de ${clave(mina)}`).toBe("#DCEBE2");
    }
    expect(lienzo.pixelesDeColor(ROJO_CASILLA)).toEqual([]);
    expect(lienzo.pixelesDeColor(ROJO_BANDERA)).toEqual([]);
    expect(SPRITE_MINA.paleta.K).toBe(COLOR_MINA);
    expect(SPRITE_ROJA.paleta.R).toBe(ROJO_CASILLA);
  });

  test("el cursor es un recuadro que se ve sobre una casilla tapada y sobre una destapada, y sigue al cursor", () => {
    expect(SPRITE_CURSOR.paleta).toEqual({ K: NEGRO, O: DORADO });
    const juego = new Desminado(SEMILLA, minasConNumeroEnElCentro(0));
    // Una bandera en (15, 15) impide que al abrir (8, 8) se abra todo y se gane.
    en(juego, 15, 15, "marcar");
    // Sobre una tapada: en (7, 7).
    juego.apuntar({ fila: 7, columna: 7 });
    let lienzo = dibujar(juego);
    let { x, y } = esquina({ fila: 7, columna: 7 });
    const piedra = new Set(Object.values(SPRITES_TAPADA[0]?.paleta ?? {}));
    expect([lienzo.pixel(x, y), lienzo.pixel(x + 11, y + 11), lienzo.pixel(x + 5, y)]).toEqual([
      NEGRO,
      NEGRO,
      NEGRO,
    ]);
    expect([
      lienzo.pixel(x + 1, y + 1),
      lienzo.pixel(x + 10, y + 10),
      lienzo.pixel(x + 1, y + 6),
    ]).toEqual([DORADO, DORADO, DORADO]);
    expect(piedra.has(NEGRO) || piedra.has(DORADO)).toBe(false);
    // El centro de la casilla es la piedra, no el recuadro.
    expect(piedra.has(lienzo.pixel(x + 5, y + 5) as string)).toBe(true);
    // Sobre una destapada: se abre el tablero (sin minas cerca de (8, 8)) y el cursor se queda en (8, 8).
    en(juego, 8, 8, "descubrir");
    expect(juego.terminado).toBe(false);
    lienzo = dibujar(juego);
    ({ x, y } = esquina({ fila: 8, columna: 8 }));
    expect([lienzo.pixel(x, y), lienzo.pixel(x + 11, y + 11)]).toEqual([NEGRO, NEGRO]);
    expect([lienzo.pixel(x + 1, y + 1), lienzo.pixel(x + 10, y + 10)]).toEqual([DORADO, DORADO]);
    expect(lienzo.pixel(x + 5, y + 5)).toBe("#DCEBE2");
    expect(contraste(NEGRO, "#DCEBE2")).toBeGreaterThanOrEqual(4.5);
    // Al moverlo, el recuadro va a la casilla nueva y deja la anterior.
    juego.accion("derecha");
    lienzo = dibujar(juego);
    expect(lienzo.pixel(x, y)).toBe("#DCEBE2");
    expect(lienzo.pixel(x + 12, y)).toBe(NEGRO);
    // Solo hay un recuadro: 44 píxeles negros y 36 dorados.
    expect(lienzo.pixelesDeColor(NEGRO, TABLERO.x, TABLERO.y, 192, 192)).toHaveLength(44);
    expect(lienzo.pixelesDeColor(DORADO, TABLERO.x, TABLERO.y, 192, 192)).toHaveLength(36);
  });
});

describe("desminado: el ratón sobre el lienzo", () => {
  test("casillaEn da la casilla de cada punto del tablero y null fuera de él", () => {
    expect(casillaEn(16, 36)).toEqual({ fila: 0, columna: 0 });
    expect(casillaEn(27.99, 47.99)).toEqual({ fila: 0, columna: 0 });
    expect(casillaEn(28, 48)).toEqual({ fila: 1, columna: 1 });
    expect(casillaEn(16 + 7 * 12 + 6, 36 + 7 * 12 + 6)).toEqual({ fila: 7, columna: 7 });
    expect(casillaEn(207.99, 227.99)).toEqual({ fila: 15, columna: 15 });
    expect(casillaEn(207.99, 36)).toEqual({ fila: 0, columna: 15 });
    expect(casillaEn(16, 227.99)).toEqual({ fila: 15, columna: 0 });
    // Fuera: cada borde por un píxel, la banda, el resto del lienzo y lo que no es un número.
    expect(casillaEn(15.99, 100)).toBeNull();
    expect(casillaEn(100, 35.99)).toBeNull();
    expect(casillaEn(208, 100)).toBeNull();
    expect(casillaEn(100, 228)).toBeNull();
    expect(casillaEn(100, 10)).toBeNull();
    expect(casillaEn(0, 0)).toBeNull();
    expect(casillaEn(319, 239)).toBeNull();
    expect(casillaEn(-5, -5)).toBeNull();
    expect(casillaEn(Number.NaN, 100)).toBeNull();
    expect(casillaEn(100, Number.NaN)).toBeNull();
    expect(casillaEn(Number.POSITIVE_INFINITY, 100)).toBeNull();
  });

  test("el centro de cada casilla del tablero se convierte en esa casilla", () => {
    for (let fila = 0; fila < 16; fila++) {
      for (let columna = 0; columna < 16; columna++) {
        const { x, y } = esquina({ fila, columna });
        expect(casillaEn(x + 6, y + 6)).toEqual({ fila, columna });
      }
    }
  });
});
