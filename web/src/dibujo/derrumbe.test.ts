import { describe, expect, test } from "vitest";
import { buscarJuego, CATALOGO } from "../catalogo";
import { JuegoDePrueba } from "../pruebas/juego";
import { LienzoDePixeles } from "../pruebas/lienzo";
import { Derrumbe, type IdDeForma, type PreparacionDeDerrumbe } from "../reglas/derrumbe";
import { filasDeAyuda, TECLAS_COMUNES } from "../teclas";
import {
  BORDE_POZO,
  CAJA,
  CASILLA,
  CIAN,
  COLOR_CAJA,
  COLOR_PANEL,
  COLOR_POZO,
  DORADO,
  dibujarDerrumbe,
  GROSOR_MARCO,
  MARCO,
  PALETAS,
  POZO,
  SPRITES_BLOQUE,
  SPRITES_DERRUMBE,
} from "./derrumbe";
import { dibujarSprite, type Sprite, TRANSPARENTE } from "./sprites";

// El dibujo de Derrumbe (hito-2.md, «Juegos» y «Derrumbe»): el catálogo, la disposición en el lienzo de
// 320 × 240, los colores de las siete formas, los sprites con su bisel y su faceta en X y la pieza
// siguiente, leídos de un lienzo falso que guarda los píxeles.

const IDS: readonly IdDeForma[] = ["i", "o", "t", "s", "z", "j", "l"];
const VACIA = "..........";
const BLANCO = "#FFFFFF";

/** Los 7 colores de hito-2.md («Derrumbe»), copiados a mano: el medio de cada forma. */
const COLORES_DEL_HITO: Record<IdDeForma, string> = {
  i: "#3FD8EF",
  o: "#E6F7FF",
  t: "#9A5CF0",
  s: "#1FC8B4",
  z: "#F0445A",
  j: "#5AA2FF",
  l: "#C49BFF",
};

const DERRUMBE = buscarJuego(CATALOGO, "bloques");
if (!DERRUMBE) {
  throw new Error("El catálogo no tiene Derrumbe");
}

function dibujar(juego: Derrumbe): LienzoDePixeles {
  const lienzo = new LienzoDePixeles();
  dibujarDerrumbe(lienzo.contexto, juego);
  return lienzo;
}

/** La primera partida (por semilla) cuya pieza que cae, o cuya pieza siguiente, es esa forma. */
function juegoCon(
  forma: IdDeForma,
  cual: "pieza" | "siguiente" = "pieza",
  preparacion?: PreparacionDeDerrumbe,
): Derrumbe {
  for (let semilla = 1; semilla <= 2000; semilla++) {
    const juego = new Derrumbe(semilla, preparacion);
    if ((cual === "pieza" ? juego.pieza.forma : juego.formaSiguiente) === forma) {
      return juego;
    }
  }
  throw new Error(`ninguna semilla da la forma ${forma}`);
}

interface Rectangulo {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

function dentro(r: Rectangulo, zona: Rectangulo): boolean {
  return (
    r.x >= zona.x &&
    r.y >= zona.y &&
    r.x + r.ancho <= zona.x + zona.ancho &&
    r.y + r.alto <= zona.y + zona.alto
  );
}

function solapan(a: Rectangulo, b: Rectangulo): boolean {
  return a.x < b.x + b.ancho && b.x < a.x + a.ancho && a.y < b.y + b.alto && b.y < a.y + a.alto;
}

/** Los colores distintos de los píxeles de una zona, salvo los de fondo que se le diga. */
function coloresEn(lienzo: LienzoDePixeles, zona: Rectangulo, salvo: readonly string[]): string[] {
  const colores = new Set<string>();
  for (let y = zona.y; y < zona.y + zona.alto; y++) {
    for (let x = zona.x; x < zona.x + zona.ancho; x++) {
      const color = lienzo.pixel(x, y);
      if (color !== null && !salvo.includes(color)) {
        colores.add(color);
      }
    }
  }
  return [...colores].sort();
}

/** La caja que ocupan los píxeles de una zona que no son de su fondo, o `null` si no hay ninguno. */
function cajaDeLoPintado(
  lienzo: LienzoDePixeles,
  zona: Rectangulo,
  fondo: string,
): Rectangulo | null {
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let y = zona.y; y < zona.y + zona.alto; y++) {
    for (let x = zona.x; x < zona.x + zona.ancho; x++) {
      const color = lienzo.pixel(x, y);
      if (color !== null && color !== fondo) {
        [minX, minY, maxX, maxY] = [
          Math.min(minX, x),
          Math.min(minY, y),
          Math.max(maxX, x),
          Math.max(maxY, y),
        ];
      }
    }
  }
  return minX === Infinity
    ? null
    : { x: minX, y: minY, ancho: maxX - minX + 1, alto: maxY - minY + 1 };
}

/** El brillo relativo de un color `#RRGGBB` (WCAG). */
function luminancia(color: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const canal = Number.parseInt(color.slice(i, i + 2), 16) / 255;
    return canal <= 0.03928 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (r as number) + 0.7152 * (g as number) + 0.0722 * (b as number);
}

/** El contraste de WCAG entre dos colores `#RRGGBB`. */
function contraste(a: string, b: string): number {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return ((claro as number) + 0.05) / ((oscuro as number) + 0.05);
}

describe("derrumbe: el catálogo", () => {
  test("incluye bloques, «Derrumbe», mayor es mejor, en puntos, tercero tras Víbora y Desminado", () => {
    expect(CATALOGO.indexOf(DERRUMBE)).toBe(2);
    expect(DERRUMBE.id).toBe("bloques");
    expect(DERRUMBE.nombre).toBe("Derrumbe");
    expect(DERRUMBE.sentido).toBe("mayor");
    expect(DERRUMBE.formato).toBe("puntos");
    expect(DERRUMBE.fondo).toBe("/imagenes/derrumbe-hielo.png");
    expect(DERRUMBE.ignoraRepeticion).toBe(false);
    expect(DERRUMBE.casillaEn).toBeUndefined();
    expect(DERRUMBE.finAlLado).toBeUndefined();
    expect(DERRUMBE.crear(1)).toBeInstanceOf(Derrumbe);
  });

  test("↑ gira (botón rojo) y Espacio deja caer (botón amarillo), y mantener Espacio no repite", () => {
    expect(DERRUMBE.teclas.map(({ tecla, nombre, accion }) => ({ tecla, nombre, accion }))).toEqual(
      [
        { tecla: "ArrowUp", nombre: "↑", accion: "girar" },
        { tecla: " ", nombre: "Espacio", accion: "soltar" },
      ],
    );
    expect(DERRUMBE.botones).toEqual({ rojo: "girar", amarillo: "soltar" });
    // Solo `Espacio` lo pide (hito-2.md, «Flechas mantenidas»); `↑` es una flecha y no puede.
    expect(DERRUMBE.teclas.map((tecla) => tecla.repite)).toEqual([undefined, false]);
  });

  test("la ayuda lista las teclas propias y las comunes sin la ↑ que sustituye", () => {
    const { comunes, propias } = filasDeAyuda(DERRUMBE);
    expect(propias).toEqual([
      { teclas: ["↑"], descripcion: "Girar la pieza" },
      { teclas: ["Espacio"], descripcion: "Dejar caer la pieza" },
    ]);
    expect(comunes.flatMap((fila) => fila.teclas).sort()).toEqual(
      TECLAS_COMUNES.filter((comun) => comun.tecla !== "ArrowUp")
        .map((comun) => comun.nombre)
        .sort(),
    );
    // Cada descripción cabe en una línea de la ayuda: 28 columnas de 8 px entre el margen y la tecla.
    for (const fila of propias) {
      expect(fila.descripcion.length).toBeLessThanOrEqual(28);
    }
  });

  test("dibujar un juego que no es Derrumbe es un error", () => {
    const lienzo = new LienzoDePixeles();
    const ajeno = new JuegoDePrueba(1, { mantenidas: false, raton: false });
    expect(() => dibujarDerrumbe(lienzo.contexto, ajeno)).toThrow(TypeError);
  });
});

describe("derrumbe: la disposición en el lienzo", () => {
  test("el pozo es de 10 × 20 casillas de 8 px (80 × 160), sobre la línea de teclas y a la izquierda del panel", () => {
    expect(CASILLA).toBe(8);
    expect(POZO).toEqual({ x: 80, y: 40, ancho: 80, alto: 160 });
    expect(POZO.y + POZO.alto).toBeLessThanOrEqual(231);
    expect(BORDE_POZO).toEqual({ x: 79, y: 39, ancho: 82, alto: 162 });
    expect(BORDE_POZO.x + BORDE_POZO.ancho).toBeLessThan(MARCO.x);
  });

  test("el marco cian del panel, con la caja de la siguiente (al menos 4 × 4 casillas), cabe sin solaparse con el pozo", () => {
    expect(MARCO.x + MARCO.ancho).toBeLessThanOrEqual(320);
    expect(MARCO.y + MARCO.alto).toBeLessThanOrEqual(231);
    expect(CAJA.ancho).toBeGreaterThanOrEqual(4 * CASILLA);
    expect(CAJA.alto).toBeGreaterThanOrEqual(4 * CASILLA);
    const interior = {
      x: MARCO.x + GROSOR_MARCO,
      y: MARCO.y + GROSOR_MARCO,
      ancho: MARCO.ancho - 2 * GROSOR_MARCO,
      alto: MARCO.alto - 2 * GROSOR_MARCO,
    };
    expect(dentro(CAJA, interior)).toBe(true);
    expect(solapan(BORDE_POZO, MARCO)).toBe(false);
  });

  test("el marco es cian: sus cuatro lados, en un color de verde y azul altos y poco rojo", () => {
    const lienzo = dibujar(new Derrumbe(3));
    const rojo = Number.parseInt(CIAN.slice(1, 3), 16);
    const verde = Number.parseInt(CIAN.slice(3, 5), 16);
    const azul = Number.parseInt(CIAN.slice(5, 7), 16);
    expect(verde).toBeGreaterThanOrEqual(0xc0);
    expect(azul).toBeGreaterThanOrEqual(0xc0);
    expect(rojo).toBeLessThan(0x80);
    for (const [x, y] of [
      [MARCO.x, MARCO.y],
      [MARCO.x + MARCO.ancho - 1, MARCO.y],
      [MARCO.x, MARCO.y + MARCO.alto - 1],
      [MARCO.x + MARCO.ancho - 1, MARCO.y + MARCO.alto - 1],
      [MARCO.x + MARCO.ancho / 2, MARCO.y],
      [MARCO.x + MARCO.ancho / 2, MARCO.y + MARCO.alto - 1],
      [MARCO.x, MARCO.y + MARCO.alto / 2],
      [MARCO.x + MARCO.ancho - 1, MARCO.y + MARCO.alto / 2],
      [MARCO.x + GROSOR_MARCO - 1, MARCO.y + MARCO.alto / 2],
    ] as const) {
      expect(lienzo.pixel(x, y), `(${x}, ${y})`).toBe(CIAN);
    }
    // Por dentro del marco ya no es cian.
    expect(lienzo.pixel(MARCO.x + GROSOR_MARCO, MARCO.y + MARCO.alto / 2)).toBe(COLOR_PANEL);
  });

  test("todo lo que se pinta está dentro del lienzo, y es del pozo o del panel, nunca de los dos", () => {
    const juego = new Derrumbe(9);
    juego.accion("soltar");
    juego.accion("izquierda");
    juego.accion("soltar");
    const lienzo = dibujar(juego);
    expect(lienzo.rectangulos.length).toBeGreaterThan(0);
    for (const r of lienzo.rectangulos) {
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.x + r.ancho).toBeLessThanOrEqual(320);
      expect(r.y + r.alto).toBeLessThanOrEqual(240);
      expect(dentro(r, BORDE_POZO) !== dentro(r, MARCO), JSON.stringify(r)).toBe(true);
    }
    // Y no hay hueco en el pozo: cada casilla, vacía o con bloque, está pintada.
    let huecos = 0;
    for (let y = POZO.y; y < POZO.y + POZO.alto; y++) {
      for (let x = POZO.x; x < POZO.x + POZO.ancho; x++) {
        huecos += lienzo.pixel(x, y) === null ? 1 : 0;
      }
    }
    expect(huecos).toBe(0);
    // Y nada entre el pozo y el panel, ni por debajo.
    expect(lienzo.pixel(POZO.x + POZO.ancho + 2, POZO.y + 10)).toBeNull();
    expect(lienzo.pixel(POZO.x + 10, POZO.y + POZO.alto + 2)).toBeNull();
  });

  test("las etiquetas, la puntuación de 6 cifras en dorado y las líneas quedan dentro del marco, sin solaparse", () => {
    const lienzo = dibujar(new Derrumbe(3));
    expect(lienzo.textos.map((texto) => [texto.texto, texto.color])).toEqual([
      ["PROXIMA", BLANCO],
      ["PUNTOS", BLANCO],
      ["LINEAS", BLANCO],
      ["000000", DORADO],
      ["0", DORADO],
    ]);
    expect(DORADO).toBe("#F8C64A");
    const interior = {
      x: MARCO.x + GROSOR_MARCO,
      y: MARCO.y + GROSOR_MARCO,
      ancho: MARCO.ancho - 2 * GROSOR_MARCO,
      alto: MARCO.alto - 2 * GROSOR_MARCO,
    };
    for (const texto of lienzo.textos) {
      expect(texto.fuente).toBe('8px "Press Start 2P"');
      expect(dentro(texto, interior), texto.texto).toBe(true);
      expect(solapan(texto, CAJA), texto.texto).toBe(false);
    }
    for (const [i, a] of lienzo.textos.entries()) {
      for (const b of lienzo.textos.slice(i + 1)) {
        expect(solapan(a, b), `«${a.texto}» y «${b.texto}»`).toBe(false);
      }
    }
  });

  test("con 160 puntos y 4 líneas, el marcador dice «000160» y «4»; el valor más ancho cabe en el marco", () => {
    // Una I de pie cierra las cuatro filas de abajo, que solo tienen libre la columna 6.
    const pozo = Array.from({ length: 4 }, () => "OOOOOO.OOO");
    let juego = new Derrumbe(1, { pozo });
    for (let semilla = 2; semilla <= 2000 && juego.pieza.forma !== "i"; semilla++) {
      juego = new Derrumbe(semilla, { pozo });
    }
    juego.accion("girar");
    juego.accion("soltar");
    expect(juego.marcador()).toEqual({ puntos: 160, lineas: 4 });
    const lienzo = dibujar(juego);
    expect(lienzo.textos.slice(3).map((texto) => texto.texto)).toEqual(["000160", "4"]);
    const interior = {
      x: MARCO.x + GROSOR_MARCO,
      y: MARCO.y + GROSOR_MARCO,
      ancho: MARCO.ancho - 2 * GROSOR_MARCO,
      alto: MARCO.alto - 2 * GROSOR_MARCO,
    };
    // 6 cifras es lo más ancho de la puntuación: 48 px de 68 útiles.
    expect(lienzo.textos[3]?.ancho).toBe(48);
    expect(dentro(lienzo.textos[3] as Rectangulo, interior)).toBe(true);
  });

  test("el dorado y las etiquetas contrastan 4,5:1 o más con lo más claro que puede haber tras el panel", () => {
    const alfa = Number.parseFloat(
      /rgba\(0,\s*0,\s*0,\s*([\d.]+)\)/.exec(COLOR_PANEL)?.[1] ?? "NaN",
    );
    expect(alfa).toBeGreaterThan(0);
    expect(alfa).toBeLessThanOrEqual(1);
    const canal = Math.round(255 * (1 - alfa))
      .toString(16)
      .padStart(2, "0");
    const peorFondo = `#${canal}${canal}${canal}`.toUpperCase();
    expect(contraste(DORADO, peorFondo)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(BLANCO, peorFondo)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("derrumbe: los colores de las siete formas", () => {
  test("el color medio de cada forma es el de hito-2.md, y los siete son distintos entre sí", () => {
    for (const id of IDS) {
      expect(PALETAS[id].M, id).toBe(COLORES_DEL_HITO[id]);
    }
    expect(new Set(IDS.map((id) => PALETAS[id].M)).size).toBe(7);
    // Ni siquiera dos tonos cualesquiera de formas distintas coinciden: ninguna se confunde con otra.
    const tonos = IDS.flatMap((id) => Object.values(PALETAS[id]));
    expect(new Set(tonos).size).toBe(tonos.length);
  });

  test.each(IDS)(
    "la forma %s se dibuja igual en la pieza que cae, ya fijada y como pieza siguiente",
    (id) => {
      const tonos = Object.values(PALETAS[id]).sort();
      const fondos = [COLOR_POZO, COLOR_CAJA];

      const cayendo = dibujar(juegoCon(id, "pieza"));
      expect(coloresEn(cayendo, POZO, fondos), "la pieza que cae").toEqual(tonos);

      const fijada = juegoCon(id, "pieza");
      fijada.accion("soltar");
      const trasFijar = dibujar(fijada);
      // Abajo del pozo, donde ha quedado fijada, y arriba la siguiente, sin mezclar los tonos de abajo.
      const abajo = {
        x: POZO.x,
        y: POZO.y + POZO.alto - 4 * CASILLA,
        ancho: POZO.ancho,
        alto: 4 * CASILLA,
      };
      expect(coloresEn(trasFijar, abajo, fondos), "la pieza fijada").toEqual(tonos);

      const proxima = dibujar(juegoCon(id, "siguiente"));
      expect(coloresEn(proxima, CAJA, fondos), "la pieza siguiente").toEqual(tonos);
    },
  );

  test("cada casilla con bloque lleva el color de su forma, en su casilla del pozo", () => {
    const juego = juegoCon("t", "pieza");
    juego.accion("soltar");
    const lienzo = dibujar(juego);
    const escena = juego.escena();
    if (escena.tipo !== "cuadricula") {
      throw new Error("Derrumbe tiene que dar una escena de cuadrícula");
    }
    let bloques = 0;
    escena.cuadricula.forEach((fila, f) => {
      fila.forEach((celda, c) => {
        const x = POZO.x + c * CASILLA;
        const y = POZO.y + f * CASILLA;
        if (celda === "vacia") {
          expect(lienzo.pixel(x + 3, y + 3), `(${f}, ${c})`).toBe(COLOR_POZO);
          return;
        }
        bloques += 1;
        const id = celda.replace("forma-", "") as IdDeForma;
        expect(lienzo.pixel(x, y), `(${f}, ${c})`).toBe(PALETAS[id].L);
        expect(lienzo.pixel(x + 7, y + 7), `(${f}, ${c})`).toBe(PALETAS[id].S);
      });
    });
    expect(bloques).toBe(8);
  });
});

describe("derrumbe: los sprites", () => {
  test("hay 7, uno por forma, de 8 × 8 como las casillas, y solo usan letras y colores de su paleta", () => {
    expect(SPRITES_DERRUMBE).toHaveLength(7);
    expect(SPRITES_DERRUMBE.map((sprite) => sprite.nombre)).toEqual(
      IDS.map((id) => `bloque-${id}`),
    );
    for (const sprite of SPRITES_DERRUMBE) {
      expect(sprite.ancho, sprite.nombre).toBe(CASILLA);
      expect(sprite.alto, sprite.nombre).toBe(CASILLA);
      expect(sprite.filas, sprite.nombre).toHaveLength(8);
      const usadas = new Set<string>();
      for (const fila of sprite.filas) {
        expect(fila, sprite.nombre).toHaveLength(8);
        for (const letra of fila) {
          usadas.add(letra);
          expect(Object.keys(sprite.paleta), `${sprite.nombre}: «${letra}»`).toContain(letra);
        }
      }
      for (const [letra, color] of Object.entries(sprite.paleta)) {
        expect(usadas.has(letra), `${sprite.nombre}: «${letra}» sin usar`).toBe(true);
        expect(color, sprite.nombre).toMatch(/^#[0-9A-F]{6}$/);
      }
    }
  });

  test("al dibujar un sprite sale cada píxel con el color de su letra, dentro de su cuadrado de 8 × 8", () => {
    for (const sprite of SPRITES_DERRUMBE) {
      const lienzo = new LienzoDePixeles();
      dibujarSprite(lienzo.contexto, sprite, 100, 60);
      const colores = Object.values(sprite.paleta);
      for (const r of lienzo.rectangulos) {
        expect(colores, sprite.nombre).toContain(r.color);
        expect(r.x).toBeGreaterThanOrEqual(100);
        expect(r.y).toBeGreaterThanOrEqual(60);
        expect(r.x + r.ancho).toBeLessThanOrEqual(108);
        expect(r.y + r.alto).toBeLessThanOrEqual(68);
      }
      sprite.filas.forEach((fila, f) => {
        [...fila].forEach((letra, c) => {
          const esperado = letra === TRANSPARENTE ? null : (sprite.paleta[letra] ?? null);
          expect(lienzo.pixel(100 + c, 60 + f), `${sprite.nombre} (${c}, ${f})`).toBe(esperado);
        });
      });
    }
  });

  /** Dónde está cada letra de un sprite, como `fila,columna`. */
  function posiciones(sprite: Sprite, letra: string): string[] {
    return sprite.filas.flatMap((fila, f) =>
      [...fila].flatMap((otra, c) => (otra === letra ? [`${f},${c}`] : [])),
    );
  }

  test("el bisel tiene la luz arriba a la izquierda y la sombra abajo a la derecha", () => {
    for (const sprite of SPRITES_DERRUMBE) {
      const { L, M, S } = sprite.paleta as Record<string, string>;
      // Luz: el borde de arriba y el de la izquierda; sombra: el de abajo y el de la derecha.
      expect(sprite.filas[0]?.slice(0, 7), sprite.nombre).toBe("LLLLLLL");
      expect(
        sprite.filas.slice(0, 7).map((fila) => fila[0]),
        sprite.nombre,
      ).toEqual(Array(7).fill("L"));
      expect(sprite.filas[7]?.slice(1), sprite.nombre).toBe("SSSSSSS");
      expect(
        sprite.filas.slice(1).map((fila) => fila[7]),
        sprite.nombre,
      ).toEqual(Array(7).fill("S"));
      // Las esquinas que tocan la luz y la sombra son del tono medio.
      expect(sprite.filas[0]?.[7], sprite.nombre).toBe("M");
      expect(sprite.filas[7]?.[0], sprite.nombre).toBe("M");
      // Y la luz es más clara que el medio y el medio que la sombra.
      expect(luminancia(L as string), sprite.nombre).toBeGreaterThan(luminancia(M as string));
      expect(luminancia(M as string), sprite.nombre).toBeGreaterThan(luminancia(S as string));
    }
  });

  test("la faceta en X son las dos diagonales del interior de 6 × 6, en un tono entre la luz y el medio", () => {
    const diagonales = [1, 2, 3, 4, 5, 6].flatMap((r) => [`${r},${r}`, `${r},${7 - r}`]);
    for (const sprite of SPRITES_DERRUMBE) {
      const { L, F, M } = sprite.paleta as Record<string, string>;
      expect(posiciones(sprite, "F").sort(), sprite.nombre).toEqual(
        [...new Set(diagonales)].sort(),
      );
      expect(luminancia(F as string), sprite.nombre).toBeGreaterThan(luminancia(M as string));
      expect(luminancia(F as string), sprite.nombre).toBeLessThan(luminancia(L as string));
      // El resto del interior es del tono medio.
      const medio = posiciones(sprite, "M").length;
      expect(medio, sprite.nombre).toBe(36 - new Set(diagonales).size + 2);
    }
  });

  test("los siete sprites son del mismo dibujo con otra paleta", () => {
    const [primero, ...demas] = SPRITES_DERRUMBE;
    for (const sprite of demas) {
      expect(sprite.filas).toEqual(primero?.filas);
    }
    expect(SPRITES_BLOQUE.i.paleta).toEqual(PALETAS.i);
  });
});

describe("derrumbe: la pieza siguiente", () => {
  /** Lo que mide cada pieza siguiente, en píxeles: (ancho, alto) de las casillas que ocupa. */
  const TAMANOS: Record<IdDeForma, [number, number]> = {
    i: [32, 8],
    o: [16, 16],
    t: [24, 16],
    s: [24, 16],
    z: [24, 16],
    j: [24, 16],
    l: [24, 16],
  };

  test.each(IDS)("la %s se dibuja entera, centrada en su caja de 4 × 4 casillas", (id) => {
    const lienzo = dibujar(juegoCon(id, "siguiente"));
    const caja = cajaDeLoPintado(lienzo, CAJA, COLOR_CAJA);
    const [ancho, alto] = TAMANOS[id];
    expect(caja).not.toBeNull();
    expect(caja?.ancho).toBe(ancho);
    expect(caja?.alto).toBe(alto);
    expect((caja?.x ?? 0) + ancho / 2).toBe(CAJA.x + CAJA.ancho / 2);
    expect((caja?.y ?? 0) + alto / 2).toBe(CAJA.y + CAJA.alto / 2);
  });

  test("la caja de la siguiente es de un fondo propio y lo de fuera de ella, del panel", () => {
    const lienzo = dibujar(juegoCon("t", "siguiente"));
    expect(lienzo.pixel(CAJA.x, CAJA.y)).toBe(COLOR_CAJA);
    expect(lienzo.pixel(CAJA.x - 1, CAJA.y)).toBe(COLOR_PANEL);
    expect(lienzo.pixel(CAJA.x + CAJA.ancho, CAJA.y + CAJA.alto - 1)).toBe(COLOR_PANEL);
  });

  test("la pieza siguiente cambia cuando se fija la que cae", () => {
    const juego = new Derrumbe(4);
    const antes = coloresEn(dibujar(juego), CAJA, [COLOR_CAJA]);
    expect(antes).toEqual(Object.values(PALETAS[juego.formaSiguiente]).sort());
    juego.accion("soltar");
    const despues = coloresEn(dibujar(juego), CAJA, [COLOR_CAJA]);
    expect(despues).toEqual(Object.values(PALETAS[juego.formaSiguiente]).sort());
    expect(despues).not.toEqual(antes);
  });

  test("con la partida terminada no se dibuja la pieza que no cabe, y la siguiente sigue en su caja", () => {
    // Un bloque en la fila 1: la I (solo ocupa la fila 0) cabe, y la forma que sale después no.
    const juego = juegoCon("i", "pieza", { pozo: ["....O.....", ...Array(18).fill(VACIA)] });
    juego.accion("soltar");
    expect(juego.terminado).toBe(true);
    const lienzo = dibujar(juego);
    const arriba = { x: POZO.x, y: POZO.y, ancho: POZO.ancho, alto: 2 * CASILLA };
    // Solo la I fijada en la fila 0 y la O de la fila 1: la pieza nueva que no cabía no se pinta.
    expect(coloresEn(lienzo, arriba, [COLOR_POZO]).sort()).toEqual(
      [...Object.values(PALETAS.i), ...Object.values(PALETAS.o)].sort(),
    );
    expect(cajaDeLoPintado(lienzo, CAJA, COLOR_CAJA)).not.toBeNull();
  });
});
