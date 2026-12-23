import { describe, expect, test } from "vitest";
import { buscarJuego, CATALOGO } from "../catalogo";
import { JuegoDePrueba } from "../pruebas/juego";
import { LienzoDePixeles } from "../pruebas/lienzo";
import type { Casilla, Direccion } from "../reglas/juego";
import { PERIODO, Vibora } from "../reglas/vibora";
import { dibujarSprite, TRANSPARENTE } from "./sprites";
import {
  BANDA,
  DORADO,
  dibujarVibora,
  SPRITE_CUERPO,
  SPRITE_MANZANA,
  SPRITES_CABEZA,
  SPRITES_LENGUA,
  SPRITES_VIBORA,
  TABLERO,
} from "./vibora";

// El dibujo de Víbora (hito-2.md, «Juegos» y «Víbora»): el catálogo, la disposición en el lienzo
// de 320 × 240, los sprites y los ojos y la lengua de la cabeza, leídos de un lienzo falso que guarda
// los píxeles.

const BLANCO_OJO = "#FFFFFF";
const PUPILA = "#1B1B1B";
const LENGUA = "#FF3B3B";
const PALETA_DEL_CUERPO = ["#B5F06A", "#5FB82E", "#2E7D1F"];
const ROJO_MANZANA = "#E8352C";

function dibujar(juego: Vibora): LienzoDePixeles {
  const lienzo = new LienzoDePixeles();
  dibujarVibora(lienzo.contexto, juego);
  return lienzo;
}

/** Dónde está la cabeza, en casillas, según la escena. */
function cabezaDe(juego: Vibora): Casilla {
  const escena = juego.escena();
  if (escena.tipo !== "cuadricula") {
    throw new Error("Víbora tiene que dar una escena de cuadrícula");
  }
  for (const [fila, celdas] of escena.cuadricula.entries()) {
    const columna = celdas.findIndex((celda) => celda.startsWith("cabeza-"));
    if (columna >= 0) {
      return { fila, columna };
    }
  }
  throw new Error("No hay cabeza");
}

/** La esquina de arriba a la izquierda de una casilla, en píxeles del lienzo. */
function esquina(casilla: Casilla): { x: number; y: number } {
  return { x: 40 + casilla.columna * 8, y: 48 + casilla.fila * 8 };
}

/** Una partida cuya cabeza mira hacia `direccion` (con la semilla de siempre). */
function mirandoA(direccion: Direccion): Vibora {
  const juego = new Vibora(41);
  const giros: Record<Direccion, Direccion[]> = {
    derecha: [],
    arriba: ["arriba"],
    abajo: ["abajo"],
    izquierda: ["arriba", "izquierda"],
  };
  for (const giro of giros[direccion]) {
    juego.accion(giro);
    juego.avanzar(PERIODO);
  }
  return juego;
}

const DIRECCIONES = ["derecha", "izquierda", "arriba", "abajo"] as const;

function centro(puntos: [number, number][]): [number, number] {
  const suma = puntos.reduce(([x, y], [px, py]) => [x + px, y + py], [0, 0]);
  return [suma[0] / puntos.length, suma[1] / puntos.length];
}

describe("vibora: el catálogo", () => {
  test("incluye serpiente, «Víbora», mayor es mejor, sin teclas ni botones, y va primero", () => {
    const entrada = buscarJuego(CATALOGO, "serpiente");
    expect(entrada).toBeDefined();
    expect(CATALOGO[0]).toBe(entrada);
    expect(entrada?.nombre).toBe("Víbora");
    expect(entrada?.sentido).toBe("mayor");
    expect(entrada?.formato).toBe("puntos");
    expect(entrada?.teclas).toEqual([]);
    expect(entrada?.botones).toEqual({});
    expect(entrada?.fondo).toBe("/imagenes/vibora-bosque.png");
    expect(entrada?.ignoraRepeticion).toBe(true);
    expect(entrada?.casillaEn).toBeUndefined();
    expect(entrada?.finAlLado).toBeUndefined();
    expect(entrada?.crear(1)).toBeInstanceOf(Vibora);
  });

  test("los ids del catálogo no se repiten", () => {
    const ids = CATALOGO.map((juego) => juego.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("dibujar un juego que no es Víbora es un error", () => {
    const lienzo = new LienzoDePixeles();
    const ajeno = new JuegoDePrueba(1, { mantenidas: false, raton: false });
    expect(() => dibujarVibora(lienzo.contexto, ajeno)).toThrow(TypeError);
  });
});

describe("vibora: la disposición en el lienzo", () => {
  test("el tablero es de 30 × 18 casillas de 8 px, centrado a lo ancho", () => {
    expect(TABLERO).toEqual({ x: 40, y: 48, ancho: 240, alto: 144 });
    expect(TABLERO.x * 2 + TABLERO.ancho).toBe(320);
  });

  test("el tablero y el marcador caben en el lienzo de 320 × 240 y no se solapan", () => {
    const lienzo = dibujar(new Vibora(41));
    // Todo lo que se pinta está dentro del lienzo.
    for (const r of lienzo.rectangulos) {
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.x + r.ancho).toBeLessThanOrEqual(320);
      expect(r.y + r.alto).toBeLessThanOrEqual(240);
    }
    // La banda del marcador es el rectángulo de arriba; lo demás es del tablero y está dentro de él.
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
    // El fondo del tablero lo cubre entero.
    expect(lienzo.rectangulos).toContainEqual({
      ...TABLERO,
      color: "rgba(0, 0, 0, 0.35)",
    });
    expect(BANDA.y + BANDA.alto).toBeLessThanOrEqual(TABLERO.y);
  });

  test("el marcador dice «PUNTOS» y la puntuación de 6 cifras en #F8C64A, dentro de su banda", () => {
    const lienzo = dibujar(new Vibora(41));
    expect(lienzo.textos.map((texto) => texto.texto)).toEqual(["PUNTOS", "000000"]);
    const [etiqueta, puntuacion] = lienzo.textos;
    expect(puntuacion?.color).toBe("#F8C64A");
    expect(puntuacion?.color).toBe(DORADO);
    for (const texto of lienzo.textos) {
      expect(texto.fuente).toBe('8px "Press Start 2P"');
      expect(texto.x).toBeGreaterThanOrEqual(BANDA.x);
      expect(texto.y).toBeGreaterThanOrEqual(BANDA.y);
      expect(texto.x + texto.ancho).toBeLessThanOrEqual(BANDA.x + BANDA.ancho);
      expect(texto.y + texto.alto).toBeLessThanOrEqual(BANDA.y + BANDA.alto);
    }
    // Las cajas de los dos textos no se tocan.
    expect((etiqueta?.x ?? 0) + (etiqueta?.ancho ?? 0)).toBeLessThanOrEqual(puntuacion?.x ?? 0);
    // Y no tocan el tablero.
    for (const texto of lienzo.textos) {
      expect(texto.y + texto.alto).toBeLessThanOrEqual(TABLERO.y);
    }
  });

  test("la puntuación se escribe con 6 cifras: comer una vez da 000001", () => {
    // La comida en la fila de la salida, delante de la cabeza.
    let semilla = 0;
    while (semilla < 5000) {
      const casilla = comidaDe(new Vibora(semilla));
      if (casilla.fila === 9 && casilla.columna > 16 && casilla.columna < 28) {
        break;
      }
      semilla += 1;
    }
    const juego = new Vibora(semilla);
    juego.avanzar(PERIODO * (comidaDe(juego).columna - 15));
    expect(juego.marcador()).toEqual({ puntos: 1 });
    expect(dibujar(juego).textos.map((texto) => texto.texto)).toEqual(["PUNTOS", "000001"]);
  });

  test("tras chocar, el dibujo sigue dentro del lienzo", () => {
    const juego = new Vibora(41);
    juego.accion("arriba");
    juego.avanzar(10);
    expect(juego.terminado).toBe(true);
    const lienzo = dibujar(juego);
    for (const r of lienzo.rectangulos) {
      expect(r.x + r.ancho).toBeLessThanOrEqual(320);
      expect(r.y + r.alto).toBeLessThanOrEqual(240);
    }
  });
});

function comidaDe(juego: Vibora): Casilla {
  const escena = juego.escena();
  if (escena.tipo !== "cuadricula") {
    throw new Error("Víbora tiene que dar una escena de cuadrícula");
  }
  for (const [fila, celdas] of escena.cuadricula.entries()) {
    const columna = celdas.indexOf("comida");
    if (columna >= 0) {
      return { fila, columna };
    }
  }
  throw new Error("No hay comida");
}

describe("vibora: los sprites", () => {
  test("cada sprite mide 8 × 8, como las casillas, y solo usa letras de su paleta", () => {
    expect(SPRITES_VIBORA.length).toBe(1 + 4 + 4 + 1);
    const nombres = SPRITES_VIBORA.map((sprite) => sprite.nombre);
    expect(new Set(nombres).size).toBe(nombres.length);
    for (const sprite of SPRITES_VIBORA) {
      expect(sprite.ancho, sprite.nombre).toBe(8);
      expect(sprite.alto, sprite.nombre).toBe(8);
      expect(sprite.filas.length, sprite.nombre).toBe(sprite.alto);
      const usadas = new Set<string>();
      for (const fila of sprite.filas) {
        expect(fila.length, sprite.nombre).toBe(sprite.ancho);
        for (const letra of fila) {
          usadas.add(letra);
          if (letra !== TRANSPARENTE) {
            expect(Object.keys(sprite.paleta), `${sprite.nombre}: «${letra}»`).toContain(letra);
          }
        }
      }
      // Ni letras sin usar en la paleta ni colores que no sean `#RRGGBB`.
      for (const [letra, color] of Object.entries(sprite.paleta)) {
        expect(usadas.has(letra), `${sprite.nombre}: «${letra}» sin usar`).toBe(true);
        expect(color, sprite.nombre).toMatch(/^#[0-9A-F]{6}$/);
      }
    }
  });

  test("al dibujar un sprite solo salen colores de su paleta, dentro de su cuadrado", () => {
    for (const sprite of SPRITES_VIBORA) {
      const lienzo = new LienzoDePixeles();
      dibujarSprite(lienzo.contexto, sprite, 100, 60);
      const colores = Object.values(sprite.paleta);
      expect(lienzo.rectangulos.length, sprite.nombre).toBeGreaterThan(0);
      for (const r of lienzo.rectangulos) {
        expect(colores, sprite.nombre).toContain(r.color);
        expect(r.x).toBeGreaterThanOrEqual(100);
        expect(r.y).toBeGreaterThanOrEqual(60);
        expect(r.x + r.ancho).toBeLessThanOrEqual(108);
        expect(r.y + r.alto).toBeLessThanOrEqual(68);
      }
    }
  });

  test("cada píxel pintado es el que dice la matriz", () => {
    for (const sprite of SPRITES_VIBORA) {
      const lienzo = new LienzoDePixeles();
      dibujarSprite(lienzo.contexto, sprite, 20, 30);
      sprite.filas.forEach((fila, f) => {
        [...fila].forEach((letra, c) => {
          const esperado = letra === TRANSPARENTE ? null : (sprite.paleta[letra] ?? null);
          expect(lienzo.pixel(20 + c, 30 + f), `${sprite.nombre} (${c}, ${f})`).toBe(esperado);
        });
      });
    }
  });

  test("el cuerpo y la cabeza son verdes con brillo, con luz arriba a la izquierda y sombra abajo a la derecha", () => {
    expect(Object.values(SPRITE_CUERPO.paleta)).toEqual(PALETA_DEL_CUERPO);
    for (const sprite of [SPRITE_CUERPO, ...Object.values(SPRITES_CABEZA)]) {
      for (const color of PALETA_DEL_CUERPO) {
        expect(Object.values(sprite.paleta), sprite.nombre).toContain(color);
      }
      const lienzo = new LienzoDePixeles();
      dibujarSprite(lienzo.contexto, sprite, 0, 0);
      expect(lienzo.pixel(0, 0), sprite.nombre).toBe("#B5F06A");
      expect(lienzo.pixel(1, 0), sprite.nombre).toBe("#B5F06A");
      expect(lienzo.pixel(0, 1), sprite.nombre).toBe("#B5F06A");
      expect(lienzo.pixel(7, 7), sprite.nombre).toBe("#2E7D1F");
      expect(lienzo.pixel(6, 7), sprite.nombre).toBe("#2E7D1F");
      expect(lienzo.pixel(7, 6), sprite.nombre).toBe("#2E7D1F");
    }
  });

  test("el cuerpo es verde medio por dentro", () => {
    const lienzo = new LienzoDePixeles();
    dibujarSprite(lienzo.contexto, SPRITE_CUERPO, 0, 0);
    expect(lienzo.pixel(3, 3)).toBe("#5FB82E");
  });

  test("la manzana es roja #E8352C, con brillo, hoja verde y rabito", () => {
    const colores = Object.values(SPRITE_MANZANA.paleta);
    expect(colores).toContain(ROJO_MANZANA);
    expect(colores).toHaveLength(5);
    // Tiene un brillo más claro, una sombra más oscura, una hoja verde y un rabito marrón.
    const [rojo, brillo, sombra, rabito, hoja] = colores as [
      string,
      string,
      string,
      string,
      string,
    ];
    const luz = (color: string) => Number.parseInt(color.slice(1, 3), 16);
    expect(luz(brillo)).toBeGreaterThan(luz(rojo));
    expect(luz(sombra)).toBeLessThan(luz(rojo));
    expect(rabito).toBe("#6B3A1E");
    expect(hoja).toBe("#5FB82E");
  });

  test("la lengua es roja y solo roja", () => {
    for (const sprite of Object.values(SPRITES_LENGUA)) {
      expect(Object.values(sprite.paleta), sprite.nombre).toEqual([LENGUA]);
    }
  });
});

describe("vibora: lo que se ve de la partida", () => {
  test("la serpiente y la manzana se dibujan en sus casillas, con sus sprites", () => {
    const juego = new Vibora(41);
    const lienzo = dibujar(juego);
    const cabeza = cabezaDe(juego);
    const { x, y } = esquina(cabeza);
    // Su cabeza, sin lengua al empezar: la matriz de la derecha.
    SPRITES_CABEZA.derecha.filas.forEach((fila, f) => {
      [...fila].forEach((letra, c) => {
        expect(lienzo.pixel(x + c, y + f)).toBe(SPRITES_CABEZA.derecha.paleta[letra]);
      });
    });
    // Los dos trozos de cuerpo, a su izquierda.
    for (const columna of [14, 13]) {
      const otro = esquina({ fila: 9, columna });
      SPRITE_CUERPO.filas.forEach((fila, f) => {
        [...fila].forEach((letra, c) => {
          expect(lienzo.pixel(otro.x + c, otro.y + f)).toBe(SPRITE_CUERPO.paleta[letra]);
        });
      });
    }
    // La manzana, roja, en su casilla.
    const manzana = esquina(comidaDe(juego));
    expect(lienzo.pixelesDeColor(ROJO_MANZANA, manzana.x, manzana.y, 8, 8).length).toBeGreaterThan(
      10,
    );
  });

  test.each(DIRECCIONES)(
    "los ojos de la cabeza miran hacia %s: la pupila está de ese lado del blanco",
    (direccion) => {
      const juego = mirandoA(direccion);
      const lienzo = dibujar(juego);
      const { x, y } = esquina(cabezaDe(juego));
      const blancos = lienzo.pixelesDeColor(BLANCO_OJO, x, y, 8, 8);
      const pupilas = lienzo.pixelesDeColor(PUPILA, x, y, 8, 8);
      // Dos ojos, cada uno con su blanco y su pupila.
      expect(blancos).toHaveLength(2);
      expect(pupilas).toHaveLength(2);
      const [bx, by] = centro(blancos);
      const [px, py] = centro(pupilas);
      const esperado = {
        derecha: [1, 0],
        izquierda: [-1, 0],
        arriba: [0, -1],
        abajo: [0, 1],
      }[direccion];
      expect([Math.sign(px - bx), Math.sign(py - by)]).toEqual(esperado);
      // Y la pupila no se corre hacia los lados: solo se mueve en el eje en que avanza.
      expect(direccion === "derecha" || direccion === "izquierda" ? py - by : px - bx).toBe(0);
    },
  );

  test("la cabeza de cada dirección se dibuja en la casilla de la cabeza, mirando como avanza", () => {
    for (const direccion of DIRECCIONES) {
      const juego = mirandoA(direccion);
      const lienzo = dibujar(juego);
      const { x, y } = esquina(cabezaDe(juego));
      SPRITES_CABEZA[direccion].filas.forEach((fila, f) => {
        [...fila].forEach((letra, c) => {
          expect(lienzo.pixel(x + c, y + f), `${direccion} (${c}, ${f})`).toBe(
            SPRITES_CABEZA[direccion].paleta[letra],
          );
        });
      });
    }
  });
});

describe("vibora: la lengua", () => {
  /** Cuántos píxeles de lengua hay en la casilla de la cabeza. */
  function lengua(juego: Vibora): number {
    const { x, y } = esquina(cabezaDe(juego));
    return dibujar(juego).pixelesDeColor(LENGUA, x, y, 8, 8).length;
  }

  test("aparece y desaparece cada 0,5 s de partida", () => {
    const juego = new Vibora(41);
    const vista: [number, number][] = [];
    // Tiempo de partida acumulado: 0, 0,4, 0,5, 0,9, 1,0, 1,4, 1,5 s (sin llegar a la pared).
    let hasta = 0;
    for (const t of [0, 0.4, 0.5, 0.9, 1.0, 1.4, 1.5]) {
      juego.avanzar(t - hasta);
      hasta = t;
      vista.push([t, lengua(juego) > 0 ? 1 : 0]);
    }
    expect(vista).toEqual([
      [0, 0],
      [0.4, 0],
      [0.5, 1],
      [0.9, 1],
      [1.0, 0],
      [1.4, 0],
      [1.5, 1],
    ]);
  });

  test("no cambia mientras no pasa el tiempo de la partida", () => {
    const juego = new Vibora(41);
    juego.avanzar(0.6);
    const antes = lengua(juego);
    expect(antes).toBeGreaterThan(0);
    // Pintar varias veces sin darle tiempo (la partida detenida no recibe ninguno) la deja igual.
    for (let i = 0; i < 5; i++) {
      expect(lengua(juego)).toBe(antes);
    }
  });

  test.each(DIRECCIONES)("va por el borde de la cabeza hacia %s", (direccion) => {
    const juego = mirandoA(direccion);
    juego.avanzar(0.5);
    const { x, y } = esquina(cabezaDe(juego));
    const puntos = dibujar(juego).pixelesDeColor(LENGUA, x, y, 8, 8);
    expect(puntos.length).toBeGreaterThan(0);
    const [cx, cy] = centro(puntos);
    const lado = {
      derecha: cx - x > 5.5,
      izquierda: cx - x < 1.5,
      arriba: cy - y < 1.5,
      abajo: cy - y > 5.5,
    }[direccion];
    expect(lado).toBe(true);
  });
});
