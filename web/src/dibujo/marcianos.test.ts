import { describe, expect, test } from "vitest";
import { buscarJuego, CATALOGO } from "../catalogo";
import { JuegoDePrueba } from "../pruebas/juego";
import { LienzoDePixeles } from "../pruebas/lienzo";
import type { Objeto } from "../reglas/juego";
import { Marcianos, type PreparacionDeMarcianos } from "../reglas/marcianos";
import { filasDeAyuda, TECLAS_COMUNES } from "../teclas";
import {
  BANDA,
  CAMPO,
  COLOR_BANDA,
  DORADO,
  dibujarMarcianos,
  PALETA_DISPARO,
  PALETA_DISPARO_ENEMIGO,
  PALETA_ENEMIGO,
  PALETA_ESTELA,
  PALETA_NAVE,
  PALETA_SEGMENTO_VACIO,
  POSICION_ESCUDO,
  POSICION_VIDAS,
  SPRITE_DISPARO,
  SPRITE_DISPARO_ENEMIGO,
  SPRITE_NAVE,
  SPRITE_SEGMENTO,
  SPRITE_SEGMENTO_VACIO,
  SPRITE_VIDA,
  SPRITES_ENEMIGO,
  SPRITES_ESTELA,
  SPRITES_MARCIANOS,
} from "./marcianos";
import { type Sprite, TRANSPARENTE } from "./sprites";

// El dibujo de Marcianos (hito-2.md, «Juegos» y «Marcianos»): el catálogo, la disposición en el
// lienzo de 320 × 240 (marcador arriba, sin solaparse con el campo de juego), los sprites con su
// tamaño y su paleta y el marcador con las vidas, la puntuación de 6 cifras y los 5 segmentos del
// escudo, leídos de un lienzo falso que guarda los píxeles.

const MARCIANOS = buscarJuego(CATALOGO, "marcianos");
if (!MARCIANOS) {
  throw new Error("El catálogo no tiene Marcianos");
}

/** Los colores de hito-2.md («Marcianos»), copiados a mano. */
const DORADO_DEL_HITO = "#F8C64A";
const NUCLEO_DEL_HITO = "#FF5A1F";
const CIAN_DEL_HITO = "#2FD6C8";

/** Los tamaños de cada sprite, a mano: los de hito-2.md y los del marcador. */
const TAMANOS: Record<string, [number, number]> = {
  "rombo-0": [8, 8],
  "rombo-1": [8, 8],
  "alado-0": [12, 8],
  "alado-1": [12, 8],
  "acorazado-0": [16, 16],
  "acorazado-1": [16, 16],
  nave: [16, 8],
  "estela-0": [4, 4],
  "estela-1": [4, 4],
  disparo: [2, 6],
  "disparo-enemigo": [2, 6],
  vida: [8, 5],
  segmento: [6, 6],
  "segmento-vacio": [6, 6],
};

function dibujar(juego: Marcianos): LienzoDePixeles {
  const lienzo = new LienzoDePixeles();
  dibujarMarcianos(lienzo.contexto, juego);
  return lienzo;
}

function objetos(juego: Marcianos): readonly Objeto[] {
  const escena = juego.escena();
  if (escena.tipo !== "objetos") {
    throw new Error("Marcianos tiene que dar una escena de objetos");
  }
  return escena.objetos;
}

/** Los colores distintos pintados en un rectángulo (sin los vacíos). */
function coloresEn(
  lienzo: LienzoDePixeles,
  { x, y, ancho, alto }: { x: number; y: number; ancho: number; alto: number },
): string[] {
  const colores = new Set<string>();
  for (let f = Math.round(y); f < Math.round(y) + alto; f++) {
    for (let c = Math.round(x); c < Math.round(x) + ancho; c++) {
      const color = lienzo.pixel(c, f);
      if (color !== null) {
        colores.add(color);
      }
    }
  }
  return [...colores].sort();
}

function solapan(
  a: { x: number; y: number; ancho: number; alto: number },
  b: { x: number; y: number; ancho: number; alto: number },
): boolean {
  return a.x < b.x + b.ancho && b.x < a.x + a.ancho && a.y < b.y + b.alto && b.y < a.y + a.alto;
}

function dentro(
  a: { x: number; y: number; ancho: number; alto: number },
  b: { x: number; y: number; ancho: number; alto: number },
): boolean {
  return a.x >= b.x && a.y >= b.y && a.x + a.ancho <= b.x + b.ancho && a.y + a.alto <= b.y + b.alto;
}

function luminancia(color: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const canal = Number.parseInt(color.slice(i, i + 2), 16) / 255;
    return canal <= 0.03928 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (r as number) + 0.7152 * (g as number) + 0.0722 * (b as number);
}

function contraste(a: string, b: string): number {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return ((claro as number) + 0.05) / ((oscuro as number) + 0.05);
}

/** El primer píxel pintado de un sprite leyendo de arriba abajo, y el último. */
function extremos(sprite: Sprite): [string, string] {
  const letras = sprite.filas.join("").replaceAll(TRANSPARENTE, "");
  return [letras.charAt(0), letras.charAt(letras.length - 1)];
}

describe("marcianos: el catálogo", () => {
  test("incluye marcianos, «Marcianos», mayor es mejor, en puntos, el último tras Víbora, Desminado y Derrumbe", () => {
    expect(CATALOGO.map((juego) => juego.id)).toEqual([
      "serpiente",
      "buscaminas",
      "bloques",
      "marcianos",
    ]);
    expect(MARCIANOS.nombre).toBe("Marcianos");
    expect(MARCIANOS.sentido).toBe("mayor");
    expect(MARCIANOS.formato).toBe("puntos");
    expect(MARCIANOS.fondo).toBe("/imagenes/marcianos-planeta-rojo.png");
    expect(MARCIANOS.ignoraRepeticion).toBe(false);
    expect(MARCIANOS.casillaEn).toBeUndefined();
    expect(MARCIANOS.finAlLado).toBeUndefined();
    expect(MARCIANOS.crear(1)).toBeInstanceOf(Marcianos);
  });

  test("Espacio dispara (botón rojo), y su autorrepetición llega (no lleva `repite: false`)", () => {
    expect(
      MARCIANOS.teclas.map(({ tecla, nombre, accion }) => ({ tecla, nombre, accion })),
    ).toEqual([{ tecla: " ", nombre: "Espacio", accion: "disparar" }]);
    expect(MARCIANOS.botones).toEqual({ rojo: "disparar" });
    expect(MARCIANOS.teclas.map((tecla) => tecla.repite)).toEqual([undefined]);
  });

  test("pide las flechas mantenidas: sus reglas implementan `mantener`", () => {
    expect(typeof MARCIANOS.crear(1).mantener).toBe("function");
  });

  test("↑ y ↓ no hacen nada: ni como acción ni mantenidas", () => {
    const quieto = MARCIANOS.crear(9);
    const conFlechas = MARCIANOS.crear(9);
    conFlechas.accion("arriba");
    conFlechas.accion("abajo");
    conFlechas.mantener?.(["arriba", "abajo"]);
    for (const juego of [quieto, conFlechas]) {
      juego.avanzar(2);
    }
    expect(conFlechas.escena()).toEqual(quieto.escena());
    expect(conFlechas.marcador()).toEqual(quieto.marcador());
    expect(conFlechas.tomarSucesos()).toEqual(quieto.tomarSucesos());
  });

  test("la ayuda lista Espacio con «Disparar» y todas las comunes", () => {
    const { comunes, propias } = filasDeAyuda(MARCIANOS);
    expect(propias).toEqual([{ teclas: ["Espacio"], descripcion: "Disparar" }]);
    expect(comunes.flatMap((fila) => fila.teclas).sort()).toEqual(
      TECLAS_COMUNES.map((comun) => comun.nombre).sort(),
    );
  });

  test("dibujar un juego que no es Marcianos es un error", () => {
    const lienzo = new LienzoDePixeles();
    const ajeno = new JuegoDePrueba(1, { mantenidas: true, raton: false });
    expect(() => dibujarMarcianos(lienzo.contexto, ajeno)).toThrow(TypeError);
  });
});

describe("marcianos: la disposición en el lienzo", () => {
  test("la banda del marcador va arriba y el campo de juego debajo, sin solaparse, y cubren el lienzo", () => {
    expect(BANDA).toEqual({ x: 0, y: 0, ancho: 320, alto: 24 });
    expect(CAMPO).toEqual({ x: 0, y: 24, ancho: 320, alto: 216 });
    expect(solapan(BANDA, CAMPO)).toBe(false);
  });

  test("la formación de salida, la nave en sus dos topes y su estela caben en el campo, sobre la línea de teclas", () => {
    for (const naveX of [8, 296]) {
      const juego = new Marcianos(1, { naveX });
      for (const objeto of objetos(juego)) {
        expect(dentro(objeto, CAMPO), `${objeto.tipo} en (${objeto.x}, ${objeto.y})`).toBe(true);
      }
      const lienzo = dibujar(juego);
      // La estela, bajo la nave: lo más bajo que se pinta del juego queda por encima de y = 231.
      const pintado = lienzo.rectangulos.filter((rectangulo) => rectangulo.y >= CAMPO.y);
      expect(Math.max(...pintado.map((r) => r.y + r.alto))).toBeLessThanOrEqual(231);
      expect(lienzo.pixelesDeColor(PALETA_NAVE.N, naveX, 216, 16, 8).length).toBeGreaterThan(0);
      // La estela, amarilla, justo debajo del centro de la nave.
      expect(lienzo.pixelesDeColor(PALETA_ESTELA.A, naveX + 6, 224, 4, 4).length).toBeGreaterThan(
        0,
      );
    }
  });

  test("todo lo que se pinta está dentro del lienzo y es de la banda o del campo, nunca de los dos", () => {
    // Con disparos que salen por arriba y por abajo, que se recortan al campo.
    const juego = new Marcianos(1, {
      disparo: { x: 100, y: 20 },
      disparosEnemigos: [{ x: 200, y: 236 }],
    });
    const lienzo = dibujar(juego);
    expect(lienzo.rectangulos.length).toBeGreaterThan(0);
    for (const rectangulo of lienzo.rectangulos) {
      const nombre = `${rectangulo.color} en (${rectangulo.x}, ${rectangulo.y})`;
      expect(dentro(rectangulo, { x: 0, y: 0, ancho: 320, alto: 240 }), nombre).toBe(true);
      expect(dentro(rectangulo, BANDA) || dentro(rectangulo, CAMPO), nombre).toBe(true);
    }
    // El disparo propio solo se ve de y = 24 para abajo (sus dos filas de abajo).
    const cian = [...Object.values(PALETA_DISPARO)];
    const delDisparo = cian.flatMap((color) => lienzo.pixelesDeColor(color, 100, 0, 2, 40));
    expect(delDisparo.map(([, y]) => y).sort()).toEqual([24, 24, 25, 25]);
    // El enemigo, solo hasta y = 239.
    const naranja = [...Object.values(PALETA_DISPARO_ENEMIGO)];
    const delEnemigo = naranja.flatMap((color) => lienzo.pixelesDeColor(color, 200, 230, 2, 10));
    expect(Math.max(...delEnemigo.map(([, y]) => y))).toBe(239);
  });

  test("con posiciones que no son enteras, todo se pinta en píxeles enteros, redondeado al más cercano", () => {
    const juego = new Marcianos(1, {
      naveX: 100.4,
      disparo: { x: 50.6, y: 120.5 },
      disparosEnemigos: [{ x: 200.2, y: 150.7 }],
    });
    juego.avanzar(0.3);
    const lienzo = dibujar(juego);
    for (const rectangulo of lienzo.rectangulos) {
      expect(
        Number.isInteger(rectangulo.x) && Number.isInteger(rectangulo.y),
        `(${rectangulo.x}, ${rectangulo.y})`,
      ).toBe(true);
    }
    // La nave, en x = 100,4 → 100.
    expect(lienzo.pixel(100, 222)).toBe(PALETA_NAVE.L);
  });

  test("el marcador: vidas a la izquierda, puntuación de 6 cifras en dorado en el centro y escudo a la derecha, sin solaparse", () => {
    const lienzo = dibujar(new Marcianos(1));
    const [puntuacion] = lienzo.textos;
    expect(lienzo.textos).toHaveLength(1);
    expect(puntuacion?.texto).toBe("000000");
    expect(puntuacion?.color).toBe(DORADO_DEL_HITO);
    expect(DORADO).toBe(DORADO_DEL_HITO);
    const texto = puntuacion as NonNullable<typeof puntuacion>;
    expect(texto.x + texto.ancho / 2).toBe(160);
    const vidas = {
      x: POSICION_VIDAS.x,
      y: POSICION_VIDAS.y,
      ancho: 2 * POSICION_VIDAS.paso + SPRITE_VIDA.ancho,
      alto: SPRITE_VIDA.alto,
    };
    const escudo = {
      x: POSICION_ESCUDO.x,
      y: POSICION_ESCUDO.y,
      ancho: 4 * POSICION_ESCUDO.paso + SPRITE_SEGMENTO.ancho,
      alto: SPRITE_SEGMENTO.alto,
    };
    for (const caja of [vidas, texto, escudo]) {
      expect(dentro(caja, BANDA)).toBe(true);
    }
    expect(solapan(vidas, texto)).toBe(false);
    expect(solapan(texto, escudo)).toBe(false);
    expect(escudo.x + escudo.ancho).toBe(312);
    expect(vidas.x + vidas.ancho).toBeLessThan(texto.x);
  });

  test.each<[string, PreparacionDeMarcianos, number, number, string]>([
    ["al empezar", {}, 3, 5, "000000"],
    ["con 2 vidas, 3 segmentos y 420 puntos", { vidas: 2, escudo: 3, puntos: 420 }, 2, 3, "000420"],
    [
      "con 1 vida, 1 segmento y el máximo",
      { vidas: 1, escudo: 1, puntos: 999_999 },
      1,
      1,
      "999999",
    ],
  ])(
    "el marcador %s enseña las vidas, los 5 segmentos y la puntuación",
    (_, preparacion, vidas, llenos, texto) => {
      const lienzo = dibujar(new Marcianos(1, preparacion));
      expect(lienzo.textos.map((t) => t.texto)).toEqual([texto]);
      // Cada vida es una nave pequeña; las que faltan no se pintan.
      for (let i = 0; i < 3; i++) {
        const caja = {
          x: POSICION_VIDAS.x + i * POSICION_VIDAS.paso,
          y: POSICION_VIDAS.y,
          ancho: SPRITE_VIDA.ancho,
          alto: SPRITE_VIDA.alto,
        };
        const colores = coloresEn(lienzo, caja).filter((color) => color !== COLOR_BANDA);
        expect(colores.length > 0, `vida ${i + 1}`).toBe(i < vidas);
      }
      // Siempre 5 segmentos: llenos (cian) los que quedan y vacíos (contorno oscuro) los perdidos.
      for (let i = 0; i < 5; i++) {
        const caja = {
          x: POSICION_ESCUDO.x + i * POSICION_ESCUDO.paso,
          y: POSICION_ESCUDO.y,
          ancho: SPRITE_SEGMENTO.ancho,
          alto: SPRITE_SEGMENTO.alto,
        };
        const colores = coloresEn(lienzo, caja);
        if (i < llenos) {
          expect(colores, `segmento ${i + 1}`).toContain(CIAN_DEL_HITO);
        } else {
          expect(colores, `segmento ${i + 1}`).toEqual(
            [COLOR_BANDA, PALETA_SEGMENTO_VACIO.D].sort(),
          );
        }
      }
    },
  );

  test("el dorado contrasta 4,5:1 o más con la banda aun con blanco detrás", () => {
    // La banda es negro al 70 %: sobre blanco se ve un gris de 255 × 0,3 ≈ 77 (#4D4D4D).
    expect(COLOR_BANDA).toBe("rgba(0, 0, 0, 0.7)");
    expect(contraste(DORADO, "#4D4D4D")).toBeGreaterThanOrEqual(4.5);
  });
});

describe("marcianos: los sprites", () => {
  test("cada sprite tiene su tamaño, y solo usa letras y colores de su paleta (todas usadas)", () => {
    expect(SPRITES_MARCIANOS.map((sprite) => sprite.nombre).sort()).toEqual(
      Object.keys(TAMANOS).sort(),
    );
    for (const sprite of SPRITES_MARCIANOS) {
      expect([sprite.ancho, sprite.alto], sprite.nombre).toEqual(TAMANOS[sprite.nombre]);
      expect(sprite.filas, sprite.nombre).toHaveLength(sprite.alto);
      const usadas = new Set<string>();
      for (const fila of sprite.filas) {
        expect(fila, sprite.nombre).toHaveLength(sprite.ancho);
        for (const letra of fila) {
          if (letra !== TRANSPARENTE) {
            usadas.add(letra);
            expect(Object.keys(sprite.paleta), `${sprite.nombre}: «${letra}»`).toContain(letra);
          }
        }
      }
      expect([...usadas].sort(), sprite.nombre).toEqual(Object.keys(sprite.paleta).sort());
      for (const color of Object.values(sprite.paleta)) {
        expect(color, sprite.nombre).toMatch(/^#[0-9A-F]{6}$/);
      }
    }
  });

  test("los enemigos son dorados con núcleo naranja; la nave, cian con núcleo naranja; los disparos, cian y naranjas", () => {
    for (const [tipo, dibujos] of Object.entries(SPRITES_ENEMIGO)) {
      for (const sprite of dibujos) {
        expect(Object.values(sprite.paleta), `${tipo}: ${sprite.nombre}`).toContain(
          DORADO_DEL_HITO,
        );
        expect(Object.values(sprite.paleta), `${tipo}: ${sprite.nombre}`).toContain(
          NUCLEO_DEL_HITO,
        );
      }
    }
    expect(PALETA_ENEMIGO.M).toBe(DORADO_DEL_HITO);
    expect(PALETA_ENEMIGO.N).toBe(NUCLEO_DEL_HITO);
    expect(SPRITE_NAVE.paleta.M).toBe(CIAN_DEL_HITO);
    expect(Object.values(SPRITE_DISPARO.paleta)).toContain(CIAN_DEL_HITO);
    // Naranja: mucho rojo, algo de verde y poco azul.
    const naranja = (color: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(color.slice(i, i + 2), 16));
      return (
        (r as number) >= 0xe0 &&
        (g as number) >= 0x50 &&
        (g as number) <= 0xc8 &&
        (b as number) <= 0x80
      );
    };
    expect(naranja(SPRITE_NAVE.paleta.N as string)).toBe(true);
    for (const color of Object.values(SPRITE_DISPARO_ENEMIGO.paleta)) {
      expect(naranja(color), color).toBe(true);
    }
  });

  test("bisel: los enemigos, la nave, las vidas y el segmento empiezan con luz arriba a la izquierda y acaban con sombra abajo a la derecha", () => {
    const conBisel = [
      ...Object.values(SPRITES_ENEMIGO).flat(),
      SPRITE_NAVE,
      SPRITE_VIDA,
      SPRITE_SEGMENTO,
    ];
    for (const sprite of conBisel) {
      expect(extremos(sprite), sprite.nombre).toEqual(["L", "S"]);
    }
  });

  test("cada enemigo tiene dos dibujos distintos, y la estela también", () => {
    for (const [tipo, [uno, otro]] of Object.entries(SPRITES_ENEMIGO)) {
      expect(uno.filas, tipo).not.toEqual(otro.filas);
    }
    expect(SPRITES_ESTELA[0].filas).not.toEqual(SPRITES_ESTELA[1].filas);
    expect(SPRITE_SEGMENTO_VACIO.filas).not.toEqual(SPRITE_SEGMENTO.filas);
  });

  test("al dibujar, cada objeto sale en su sitio con el dibujo que le toca y solo con colores de su paleta", () => {
    const juego = new Marcianos(1, {
      disparo: { x: 100, y: 150 },
      disparosEnemigos: [{ x: 200, y: 150 }],
    });
    const lienzo = dibujar(juego);
    const paletas: Record<string, Readonly<Record<string, string>>> = {
      rombo: PALETA_ENEMIGO,
      alado: PALETA_ENEMIGO,
      acorazado: PALETA_ENEMIGO,
      nave: PALETA_NAVE,
      disparo: PALETA_DISPARO,
      "disparo-enemigo": PALETA_DISPARO_ENEMIGO,
    };
    const lista = objetos(juego);
    expect(lista).toHaveLength(24);
    for (const objeto of lista) {
      const nombre = `${objeto.tipo} en (${objeto.x}, ${objeto.y})`;
      const colores = coloresEn(lienzo, objeto);
      expect(colores.length, nombre).toBeGreaterThan(0);
      for (const color of colores) {
        expect(Object.values(paletas[objeto.tipo] ?? {}), `${nombre}: ${color}`).toContain(color);
      }
    }
    // Píxel a píxel, el primer acorazado con su primer dibujo: x = 80, y = 72.
    const [acorazado] = SPRITES_ENEMIGO.acorazado as readonly [Sprite, Sprite];
    acorazado.filas.forEach((fila, f) => {
      [...fila].forEach((letra, c) => {
        const esperado = letra === TRANSPARENTE ? null : acorazado.paleta[letra];
        expect(lienzo.pixel(80 + c, 72 + f), `(${c}, ${f})`).toBe(esperado);
      });
    });
  });

  test("a los 0,5 s los enemigos se dibujan con su otro dibujo", () => {
    const juego = new Marcianos(1, { naveX: 8 });
    juego.avanzar(0.5);
    const lienzo = dibujar(juego);
    const [, segundo] = SPRITES_ENEMIGO.rombo as readonly [Sprite, Sprite];
    const [rombo] = juego.enemigosVivos;
    const x = Math.round(rombo?.x ?? 0);
    const y = Math.round(rombo?.y ?? 0);
    segundo.filas.forEach((fila, f) => {
      [...fila].forEach((letra, c) => {
        const esperado = letra === TRANSPARENTE ? null : segundo.paleta[letra];
        expect(lienzo.pixel(x + c, y + f), `(${c}, ${f})`).toBe(esperado);
      });
    });
  });

  test("la nave apagada por el parpadeo no se pinta, ni su estela", () => {
    const juego = new Marcianos(1, { escudo: 1, vidas: 2, disparosEnemigos: [{ x: 159, y: 210 }] });
    let apagada = false;
    for (let i = 0; i < 60 && !apagada; i++) {
      juego.avanzar(1 / 120);
      apagada = objetos(juego).some((objeto) => objeto.tipo === "nave" && objeto.dibujo === 2);
    }
    expect(apagada).toBe(true);
    const lienzo = dibujar(juego);
    expect(coloresEn(lienzo, { x: 152, y: 216, ancho: 16, alto: 16 })).toEqual([]);
  });
});
