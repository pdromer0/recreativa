import { describe, expect, test } from "vitest";
import { crearAzar } from "./azar";
import type { Direccion, Objeto, Suceso } from "./juego";
import {
  chocan,
  intervalo,
  Marcianos,
  NAVE_APAGADA,
  type PreparacionDeMarcianos,
  type Rectangulo,
  velocidad,
} from "./marcianos";

// Las reglas de Marcianos (hito-2.md, «Marcianos»): pasos fijos de 1/120 s, la formación de salida y
// sus dos dibujos, el movimiento por oleadas, la nave y su disparo, los disparos enemigos, el escudo,
// las vidas, las oleadas y el fin, con la tabla de estados de la nave y el orden de cada paso. Los
// valores van escritos a mano desde hito-2.md, no sacados del código.

/** Un paso, en segundos. */
const PASO = 1 / 120;

/** Hace pasar `pasos` pasos de 1/120 s, de uno en uno. */
function pasos(juego: Marcianos, cuantos: number): void {
  for (let i = 0; i < cuantos; i++) {
    juego.avanzar(PASO);
  }
}

function tipos(sucesos: Suceso[]): string[] {
  return sucesos.map((suceso) => suceso.tipo);
}

/** Los enemigos de la escena (todo lo que no es la nave ni un disparo). */
function enemigosDe(juego: Marcianos): Objeto[] {
  const escena = juego.escena();
  if (escena.tipo !== "objetos") {
    throw new Error("Marcianos tiene que dar una escena de objetos");
  }
  return escena.objetos.filter(
    (objeto) => !["nave", "disparo", "disparo-enemigo"].includes(objeto.tipo),
  );
}

function naveDe(juego: Marcianos): Objeto {
  const escena = juego.escena();
  if (escena.tipo !== "objetos") {
    throw new Error("Marcianos tiene que dar una escena de objetos");
  }
  const nave = escena.objetos.find((objeto) => objeto.tipo === "nave");
  if (!nave) {
    throw new Error("La escena no tiene la nave");
  }
  return nave;
}

/** El borde derecho del enemigo vivo más a la derecha, y el izquierdo del más a la izquierda. */
function bordes(juego: Marcianos): { izquierda: number; derecha: number } {
  const vivos = juego.enemigosVivos;
  return {
    izquierda: Math.min(...vivos.map((enemigo) => enemigo.x)),
    derecha: Math.max(...vivos.map((enemigo) => enemigo.x + enemigo.ancho)),
  };
}

/** Una formación con solo esos enemigos vivos, como `[fila, columna]`. */
function solo(...vivos: [number, number][]): string[] {
  return [0, 1, 2].map((fila) =>
    [0, 1, 2, 3, 4, 5, 6]
      .map((columna) => (vivos.some(([f, c]) => f === fila && c === columna) ? "#" : "."))
      .join(""),
  );
}

/** Un disparo enemigo encima de la nave (en x = 152), que la alcanza en el primer paso. */
const SOBRE_LA_NAVE = { x: 159, y: 210 };

/** Una nave a la izquierda del todo, donde no le llega ningún disparo de la formación de salida. */
const NAVE_A_SALVO = 8;

describe("marcianos: pasos fijos de 1/120 s", () => {
  /** Una partida con la misma semilla y las mismas teclas, con el tiempo dado en esos tramos. */
  function jugar(tramos: number[]) {
    const juego = new Marcianos(7);
    juego.mantener(["izquierda"]);
    juego.accion("disparar");
    for (const tramo of tramos) {
      juego.avanzar(tramo);
    }
    return {
      escena: juego.escena(),
      marcador: juego.marcador(),
      pasos: juego.pasos,
      sucesos: juego.tomarSucesos(),
      disparos: juego.disparosEnemigos,
    };
  }

  test("avanzar(1) deja el mismo estado que 120 pasos de 1/120 s y que una mezcla que sume 1 s", () => {
    const largo = jugar([1]);
    expect(largo.pasos).toBe(120);
    expect(jugar(Array.from({ length: 120 }, () => PASO))).toEqual(largo);
    expect(jugar([0.3, 0.25, 0.005, 0.2, 0.245])).toEqual(largo);
  });

  test("también en 2,5 s, con disparos enemigos y la nave en el borde", () => {
    const largo = jugar([2.5]);
    expect(largo.pasos).toBe(300);
    expect(largo.disparos.length).toBeGreaterThan(0);
    expect(jugar(Array.from({ length: 300 }, () => PASO))).toEqual(largo);
    expect(jugar([0.001, 0.999, 0.75, 0.0125, 0.7375])).toEqual(largo);
  });

  test("lo que no llega a un paso se guarda para el siguiente", () => {
    const juego = new Marcianos(1);
    juego.avanzar(0.005);
    expect(juego.pasos).toBe(0);
    juego.avanzar(0.004);
    expect(juego.pasos).toBe(1);
    // Quedan 0,009 − 1/120 ≈ 0,00067 s: con 0,008 más ya hay otro paso.
    juego.avanzar(0.008);
    expect(juego.pasos).toBe(2);
  });

  test("con un reloj de 120 lecturas por segundo, cada lectura da justo un paso (sin perderlo por redondeo)", () => {
    // Las diferencias de 1000 + k/120 no son exactamente 1/120: unas quedan un pelo por debajo.
    const juego = new Marcianos(1);
    for (let k = 1; k <= 240; k++) {
      juego.avanzar(1000 + k / 120 - (1000 + (k - 1) / 120));
      expect(juego.pasos, `lectura ${k}`).toBe(k);
    }
  });

  test.each([
    ["0", 0],
    ["negativo", -1],
    ["NaN", Number.NaN],
    ["infinito", Number.POSITIVE_INFINITY],
  ])("avanzar con un tiempo %s no hace nada", (_, segundos) => {
    const juego = new Marcianos(1);
    juego.avanzar(segundos);
    expect(juego.pasos).toBe(0);
    juego.avanzar(PASO);
    expect(juego.pasos).toBe(1);
  });
});

describe("marcianos: la formación de salida", () => {
  test("3 filas de 7: rombos de 8 × 8, alados de 12 × 8 y acorazados de 16 × 16, en sus posiciones", () => {
    const juego = new Marcianos(1);
    const enemigos = enemigosDe(juego);
    expect(enemigos).toHaveLength(21);
    const tamanos = [
      ["rombo", 8, 8],
      ["alado", 12, 8],
      ["acorazado", 16, 16],
    ] as const;
    enemigos.forEach((enemigo, i) => {
      const fila = Math.floor(i / 7);
      const columna = i % 7;
      const [tipo, ancho, alto] = tamanos[fila] as (typeof tamanos)[number];
      expect(enemigo.tipo, `(${fila}, ${columna})`).toBe(tipo);
      expect([enemigo.ancho, enemigo.alto], `(${fila}, ${columna})`).toEqual([ancho, alto]);
      // El centro en x = 88 + 24 × columna y el borde de arriba en y = 32 + 20 × fila.
      expect(enemigo.x + enemigo.ancho / 2, `(${fila}, ${columna})`).toBe(88 + 24 * columna);
      expect(enemigo.y, `(${fila}, ${columna})`).toBe(32 + 20 * fila);
    });
    // Las izquierdas de cada fila, a mano.
    expect(enemigos.slice(0, 7).map((enemigo) => enemigo.x)).toEqual([
      84, 108, 132, 156, 180, 204, 228,
    ]);
    expect(enemigos.slice(7, 14).map((enemigo) => enemigo.x)).toEqual([
      82, 106, 130, 154, 178, 202, 226,
    ]);
    expect(enemigos.slice(14).map((enemigo) => enemigo.x)).toEqual([
      80, 104, 128, 152, 176, 200, 224,
    ]);
    expect(bordes(juego)).toEqual({ izquierda: 80, derecha: 240 });
  });

  test.each([
    [0, 30],
    [1, 20],
    [2, 10],
  ])("un enemigo de la fila %i vale %i puntos", (fila, puntos) => {
    // El disparo, justo debajo del enemigo de la columna 3 de esa fila: le da en el primer paso.
    const arriba = 32 + 20 * fila;
    const alto = fila === 2 ? 16 : 8;
    const juego = new Marcianos(1, {
      formacion: solo([fila, 3], [0, 0]),
      disparo: { x: 159, y: arriba + alto },
    });
    pasos(juego, 1);
    expect(juego.marcador().puntos).toBe(puntos);
    expect(tipos(juego.tomarSucesos())).toEqual(["explosion"]);
    expect(juego.enemigosVivos.map(({ fila: f, columna }) => [f, columna])).toEqual([[0, 0]]);
  });

  test("cada enemigo alterna sus dos dibujos cada 0,5 s, todos a la vez", () => {
    const juego = new Marcianos(1, { naveX: NAVE_A_SALVO });
    const dibujos = () => [...new Set(enemigosDe(juego).map((enemigo) => enemigo.dibujo))];
    expect(dibujos()).toEqual([0]);
    pasos(juego, 59);
    expect(dibujos()).toEqual([0]);
    pasos(juego, 1);
    expect(dibujos()).toEqual([1]);
    pasos(juego, 59);
    expect(dibujos()).toEqual([1]);
    pasos(juego, 1);
    expect(dibujos()).toEqual([0]);
  });
});

describe("marcianos: el movimiento de la formación", () => {
  test("velocidad 16 × 1,1^(n − 1) px/s con tope de 48, e intervalo max(0,4; 0,9^(n − 1)) s", () => {
    expect(velocidad(1)).toBe(16);
    expect(velocidad(2)).toBeCloseTo(17.6, 9);
    expect(velocidad(12)).toBeCloseTo(45.6499, 4);
    expect(velocidad(13)).toBe(48);
    expect(velocidad(40)).toBe(48);
    expect(intervalo(1)).toBe(1);
    expect(intervalo(2)).toBeCloseTo(0.9, 9);
    expect(intervalo(3)).toBeCloseTo(0.81, 9);
    expect(intervalo(9)).toBeCloseTo(0.43047, 5);
    expect(intervalo(10)).toBe(0.4);
  });

  test.each([
    [1, 16],
    [2, 17.6],
    [13, 48],
  ])("en la oleada %i se mueve a %d px/s, empezando hacia la derecha", (oleada, pxPorSegundo) => {
    const juego = new Marcianos(1, { oleada, naveX: NAVE_A_SALVO });
    expect(juego.sentido).toBe(1);
    pasos(juego, 60);
    expect(juego.desplazamiento.x).toBeCloseTo(pxPorSegundo / 2, 6);
    expect(juego.desplazamiento.y).toBe(0);
  });

  test("a 8 px del borde derecho baja 8 px y cambia de sentido; después, a 8 px del izquierdo", () => {
    const juego = new Marcianos(1, { naveX: NAVE_A_SALVO });
    // De 240 a 312 son 72 px: 4,5 s (540 pasos) a 16 px/s.
    pasos(juego, 539);
    expect(juego.sentido).toBe(1);
    expect(juego.desplazamiento.y).toBe(0);
    pasos(juego, 1);
    expect(juego.sentido).toBe(-1);
    expect(juego.desplazamiento.y).toBe(8);
    expect(bordes(juego).derecha).toBeCloseTo(312, 9);
    pasos(juego, 1);
    expect(bordes(juego).derecha).toBeLessThan(312);
    // Hacia la izquierda, de 152 a 8 son 144 px: 9 s.
    pasos(juego, 1078);
    expect(juego.sentido).toBe(-1);
    pasos(juego, 1);
    expect(juego.sentido).toBe(1);
    expect(juego.desplazamiento.y).toBe(16);
    expect(bordes(juego).izquierda).toBeCloseTo(8, 9);
  });

  test("lo que cuenta es el enemigo vivo más a un lado: sin la columna 6, llega más lejos", () => {
    const formacion = ["######.", "######.", "######."];
    const juego = new Marcianos(1, { formacion, naveX: NAVE_A_SALVO });
    // El borde derecho es el del acorazado de la columna 5: 216; hasta 312, 96 px (6 s).
    expect(bordes(juego).derecha).toBe(216);
    pasos(juego, 719);
    expect(juego.sentido).toBe(1);
    pasos(juego, 1);
    expect(juego.sentido).toBe(-1);
    expect(bordes(juego).derecha).toBeCloseTo(312, 9);
  });
});

describe("marcianos: la nave", () => {
  test("empieza centrada, de 16 × 8 y con el borde de arriba en y = 216", () => {
    const juego = new Marcianos(1);
    expect(juego.nave).toEqual({ x: 152, y: 216, ancho: 16, alto: 8 });
  });

  test.each<[string, Direccion[], number]>([
    ["← mantenida", ["izquierda"], 104],
    ["→ mantenida", ["derecha"], 200],
    ["las dos", ["izquierda", "derecha"], 152],
    ["↑ y ↓", ["arriba", "abajo"], 152],
    ["ninguna", [], 152],
  ])("con %s, en 0,5 s va a x = %d (96 px/s)", (_, flechas, x) => {
    const juego = new Marcianos(1);
    juego.mantener(flechas);
    pasos(juego, 60);
    expect(juego.nave.x).toBeCloseTo(x, 6);
  });

  test("las acciones de las flechas no la mueven: solo las flechas mantenidas", () => {
    const juego = new Marcianos(1);
    for (const accion of ["izquierda", "derecha", "arriba", "abajo"] as const) {
      juego.accion(accion);
    }
    pasos(juego, 30);
    expect(juego.nave.x).toBe(152);
    expect(juego.tomarSucesos()).toEqual([]);
  });

  test("se para a 8 px de cada borde, y al soltar la flecha se queda donde está", () => {
    const juego = new Marcianos(1);
    juego.mantener(["izquierda"]);
    pasos(juego, 240);
    expect(juego.nave.x).toBe(8);
    juego.mantener(["derecha"]);
    pasos(juego, 480);
    expect(juego.nave.x).toBe(296);
    expect(juego.nave.x + juego.nave.ancho).toBe(312);
    juego.mantener(["derecha", "izquierda"]);
    juego.mantener([]);
    juego.mantener(["izquierda"]);
    pasos(juego, 12);
    juego.mantener([]);
    pasos(juego, 60);
    expect(juego.nave.x).toBeCloseTo(296 - 9.6, 6);
  });
});

describe("marcianos: el disparo propio", () => {
  test("Espacio dispara desde el centro de la nave un disparo de 2 × 6, con su suceso", () => {
    const juego = new Marcianos(1);
    juego.accion("disparar");
    expect(juego.disparo).toEqual({ x: 159, y: 210, ancho: 2, alto: 6 });
    expect(tipos(juego.tomarSucesos())).toEqual(["disparo"]);
  });

  test("con otro disparo propio en vuelo no dispara", () => {
    const juego = new Marcianos(1, { naveX: NAVE_A_SALVO });
    juego.accion("disparar");
    juego.tomarSucesos();
    pasos(juego, 10);
    const antes = juego.disparo;
    juego.accion("disparar");
    expect(juego.disparo).toEqual(antes);
    expect(juego.tomarSucesos()).toEqual([]);
  });

  test("sube a 192 px/s y desaparece al salir por arriba; entonces se puede volver a disparar", () => {
    const juego = new Marcianos(1, { naveX: NAVE_A_SALVO });
    juego.accion("disparar");
    pasos(juego, 60);
    expect(juego.disparo?.y).toBeCloseTo(210 - 96, 6);
    expect(juego.disparo?.x).toBe(15);
    // Sale entero por arriba al bajar de y = −6: (210 + 6) / 192 = 1,125 s.
    pasos(juego, 70);
    expect(juego.disparo).not.toBeNull();
    pasos(juego, 10);
    expect(juego.disparo).toBeNull();
    juego.tomarSucesos();
    juego.accion("disparar");
    expect(tipos(juego.tomarSucesos())).toEqual(["disparo"]);
  });

  test("al dar a un enemigo lo mata, suma sus puntos y desaparece; la puntuación no pasa de 999 999", () => {
    const juego = new Marcianos(1, {
      formacion: solo([0, 3], [2, 0]),
      disparo: { x: 159, y: 40 },
      puntos: 999_990,
    });
    pasos(juego, 1);
    expect(juego.disparo).toBeNull();
    expect(juego.marcador().puntos).toBe(999_999);
    expect(juego.enemigosVivos).toHaveLength(1);
    expect(tipos(juego.tomarSucesos())).toEqual(["explosion"]);
  });

  test("chocar es solaparse: tocarse por un borde o por una esquina no es chocar", () => {
    const enemigo = { x: 100, y: 50, ancho: 8, alto: 8 };
    const disparo = (x: number, y: number) => ({ x, y, ancho: 2, alto: 6 });
    expect(chocan(disparo(98, 52), enemigo)).toBe(false);
    expect(chocan(disparo(108, 52), enemigo)).toBe(false);
    expect(chocan(disparo(103, 44), enemigo)).toBe(false);
    expect(chocan(disparo(103, 58), enemigo)).toBe(false);
    expect(chocan(disparo(98, 44), enemigo)).toBe(false);
    expect(chocan(disparo(98.5, 52), enemigo)).toBe(true);
    expect(chocan(disparo(107.5, 52), enemigo)).toBe(true);
    expect(chocan(disparo(103, 44.5), enemigo)).toBe(true);
    expect(chocan(disparo(103, 57.5), enemigo)).toBe(true);
    expect(chocan(enemigo, disparo(103, 57.5))).toBe(true);
  });

  test("tras terminar, Espacio ya no dispara", () => {
    const juego = new Marcianos(1, {
      vidas: 1,
      escudo: 1,
      disparosEnemigos: [SOBRE_LA_NAVE],
    });
    pasos(juego, 1);
    expect(juego.terminado).toBe(true);
    juego.tomarSucesos();
    juego.accion("disparar");
    expect(juego.disparo).toBeNull();
    expect(juego.tomarSucesos()).toEqual([]);
  });
});

describe("marcianos: los disparos enemigos", () => {
  test.each([
    [1, 120],
    [2, 108],
    [13, 48],
  ])("en la oleada %i el primero sale a los %i pasos (su intervalo)", (oleada, cuantos) => {
    const juego = new Marcianos(1, { oleada, naveX: NAVE_A_SALVO });
    pasos(juego, cuantos - 1);
    expect(juego.disparosEnemigos).toHaveLength(0);
    pasos(juego, 1);
    expect(juego.disparosEnemigos).toHaveLength(1);
  });

  test("sale del enemigo vivo más bajo de la columna, centrado, y baja a 96 px/s", () => {
    // Solo la columna 4, con el rombo y el alado: dispara el alado (fila 1).
    const juego = new Marcianos(1, { formacion: solo([0, 4], [1, 4]), naveX: NAVE_A_SALVO });
    pasos(juego, 120);
    const [disparo] = juego.disparosEnemigos;
    // La formación se ha movido 16 px: el centro del alado está en 88 + 96 + 16 = 200 y su borde de
    // abajo, en 52 + 8 = 60.
    expect(disparo?.x).toBeCloseTo(199, 6);
    expect(disparo?.y).toBeCloseTo(60, 6);
    expect([disparo?.ancho, disparo?.alto]).toEqual([2, 6]);
    pasos(juego, 60);
    expect(juego.disparosEnemigos[0]?.y).toBeCloseTo(60 + 48, 6);
  });

  test("la columna sale solo de entre las que tienen algún enemigo vivo", () => {
    for (let semilla = 1; semilla <= 20; semilla++) {
      const juego = new Marcianos(semilla, {
        oleada: 10,
        formacion: solo([0, 1], [2, 5]),
        naveX: NAVE_A_SALVO,
      });
      // Cada disparo, al salir: su centro, menos lo que se ha movido la formación, es el de la
      // columna 1 (88 + 24) o el de la 5 (88 + 120).
      let salidos = 0;
      for (let i = 0; i < 48 * 3; i++) {
        pasos(juego, 1);
        const disparos = juego.disparosEnemigos;
        if (disparos.length > salidos) {
          const centro = (disparos.at(-1)?.x ?? 0) + 1 - juego.desplazamiento.x;
          expect(
            [112, 208].some((esperado) => Math.abs(centro - esperado) < 1e-6),
            `${semilla}: ${centro}`,
          ).toBe(true);
        }
        salidos = disparos.length;
      }
      expect(salidos).toBe(3);
    }
  });

  test("con la misma semilla, los mismos disparos; con otras semillas, otras columnas", () => {
    const disparos = (semilla: number) => {
      const juego = new Marcianos(semilla, { oleada: 10, naveX: NAVE_A_SALVO });
      pasos(juego, 48 * 3);
      return juego.disparosEnemigos;
    };
    expect(disparos(5)).toEqual(disparos(5));
    const primeros = new Set(Array.from({ length: 20 }, (_, i) => disparos(i + 1)[0]?.x));
    expect(primeros.size).toBeGreaterThan(1);
  });

  test("como mucho 3 a la vez: el disparo de un intervalo con 3 en vuelo no sale", () => {
    // Oleada 10: uno cada 0,4 s (48 pasos); bajan 96 px/s y tardan más de 1,6 s en salir.
    const juego = new Marcianos(1, { oleada: 10, naveX: NAVE_A_SALVO });
    pasos(juego, 48 * 3);
    expect(juego.disparosEnemigos).toHaveLength(3);
    pasos(juego, 48);
    expect(juego.disparosEnemigos).toHaveLength(3);
    for (let i = 0; i < 600; i++) {
      pasos(juego, 1);
      expect(juego.disparosEnemigos.length).toBeLessThanOrEqual(3);
    }
  });

  test("salen siempre en un múltiplo del intervalo: el que no sale con 3 en vuelo no se aplaza", () => {
    // Oleada 10, con la nave a salvo: cada disparo sale y acaba saliendo por abajo.
    const juego = new Marcianos(1, { oleada: 10, naveX: NAVE_A_SALVO });
    // Un disparo nuevo es el último de la lista cuando no es el último de antes 0,8 px más abajo.
    const salidas: number[] = [];
    let ultimo: number | undefined;
    for (let paso = 1; paso <= 720; paso++) {
      pasos(juego, 1);
      const y = juego.disparosEnemigos.at(-1)?.y;
      if (y !== undefined && (ultimo === undefined || Math.abs(y - (ultimo + 0.8)) > 1e-6)) {
        salidas.push(paso);
      }
      ultimo = y;
    }
    expect(salidas.length).toBeGreaterThan(3);
    expect(salidas.filter((paso) => paso % 48 !== 0)).toEqual([]);
  });

  test("desaparecen al salir por abajo", () => {
    const juego = new Marcianos(1, { disparosEnemigos: [{ x: 300, y: 238 }] });
    pasos(juego, 2);
    expect(juego.disparosEnemigos).toHaveLength(1);
    pasos(juego, 1);
    expect(juego.disparosEnemigos).toHaveLength(0);
  });
});

/** Lo que se ve de la nave en un momento: para las filas de la tabla. */
function estadoDe(juego: Marcianos) {
  return {
    terminado: juego.terminado,
    invulnerable: juego.invulnerable,
    vidas: juego.vidas,
    escudo: juego.escudo,
    oleada: juego.oleada,
  };
}

/**
 * Las preparaciones de cada fila de la tabla «Estados de la nave»: Vulnerable con escudo de 2 a 5,
 * Vulnerable con escudo 1 y más de una vida, Vulnerable con escudo 1 en la última vida e
 * Invulnerable (recién perdida una vida, con 119 pasos sin daño por delante).
 */
const FILAS_DE_LA_TABLA: Record<
  string,
  { preparacion: PreparacionDeMarcianos; invulnerable: boolean }
> = {
  "Vulnerable, escudo 3": { preparacion: { escudo: 3 }, invulnerable: false },
  "Vulnerable, escudo 1 y 2 vidas": { preparacion: { escudo: 1, vidas: 2 }, invulnerable: false },
  "Vulnerable, escudo 1 en la última vida": {
    preparacion: { escudo: 1, vidas: 1 },
    invulnerable: false,
  },
  Invulnerable: { preparacion: { escudo: 1, vidas: 3 }, invulnerable: true },
};

/**
 * Una partida en ese estado de la tabla, con el resto de lo que pide el evento: para Invulnerable,
 * se pierde una vida en el primer paso con un disparo que llega encima de la nave.
 */
function enEstado(fila: string, extra: PreparacionDeMarcianos = {}): Marcianos {
  const { preparacion, invulnerable } = FILAS_DE_LA_TABLA[
    fila
  ] as (typeof FILAS_DE_LA_TABLA)[string];
  const sobreLaNave = { x: (extra.naveX ?? 152) + 7, y: 210 };
  const disparos = [...(invulnerable ? [sobreLaNave] : []), ...(extra.disparosEnemigos ?? [])];
  const juego = new Marcianos(1, { ...preparacion, ...extra, disparosEnemigos: disparos });
  if (invulnerable) {
    pasos(juego, 1);
    expect(estadoDe(juego)).toMatchObject({ invulnerable: true, vidas: 2, escudo: 5 });
    juego.tomarSucesos();
  }
  return juego;
}

/**
 * Un disparo enemigo que alcanza la nave (en x = 152) en el paso siguiente al de `enEstado`. Para
 * Invulnerable, el primer paso ya se ha dado: el disparo sale de más arriba (209,8 tras ese paso, sin
 * tocarla; 210,6 tras el siguiente, ya encima).
 */
function impactoSiguiente(fila: string): PreparacionDeMarcianos {
  return { disparosEnemigos: [{ x: 159, y: FILAS_DE_LA_TABLA[fila]?.invulnerable ? 209 : 210 }] };
}

/** El acorazado de la columna 6, solo y a punto de llegar abajo a la derecha: baja a y = 216 en el paso siguiente. */
function aPuntoDeLlegar(fila: string): PreparacionDeMarcianos {
  const invulnerable = FILAS_DE_LA_TABLA[fila]?.invulnerable === true;
  return {
    formacion: solo([2, 6]),
    desplazamiento: { x: invulnerable ? 71.9 - 16 / 120 : 71.9, y: 120 },
  };
}

/**
 * El acorazado de la columna 3 (y = 72…88), solo, con el disparo propio justo debajo: muere en el paso
 * siguiente. Para Invulnerable, el disparo sale de más abajo (88,8 tras el primer paso, sin tocarlo).
 */
function ultimoEnemigo(fila: string): PreparacionDeMarcianos {
  const invulnerable = FILAS_DE_LA_TABLA[fila]?.invulnerable === true;
  return { formacion: solo([2, 3]), disparo: { x: 160, y: invulnerable ? 90.4 : 88 } };
}

describe("marcianos: la tabla de estados de la nave", () => {
  test.each([
    [
      "Vulnerable, escudo 3",
      { escudo: 2, vidas: 3, invulnerable: false, terminado: false },
      ["impacto"],
    ],
    [
      "Vulnerable, escudo 1 y 2 vidas",
      { escudo: 5, vidas: 1, invulnerable: true, terminado: false },
      ["impacto", "vida"],
    ],
    [
      "Vulnerable, escudo 1 en la última vida",
      { escudo: 0, vidas: 0, invulnerable: false, terminado: true },
      ["impacto", "vida", "fin"],
    ],
    ["Invulnerable", { escudo: 5, vidas: 2, invulnerable: true, terminado: false }, []],
  ])("%s · impacto de un disparo enemigo", (fila, esperado, sucesos) => {
    const juego = enEstado(fila, impactoSiguiente(fila));
    pasos(juego, 1);
    expect(juego.disparosEnemigos).toEqual([]);
    expect(estadoDe(juego)).toMatchObject(esperado);
    expect(tipos(juego.tomarSucesos())).toEqual(sucesos);
    if (esperado.terminado) {
      expect(juego.ganado).toBe(false);
      expect(juego.marca).toBe(0);
    }
  });

  test.each([
    "Vulnerable, escudo 3",
    "Vulnerable, escudo 1 y 2 vidas",
    "Vulnerable, escudo 1 en la última vida",
  ])("%s · vence el segundo sin daño: no ocurre, sigue vulnerable", (fila) => {
    const juego = enEstado(fila, { naveX: NAVE_A_SALVO });
    pasos(juego, 150);
    expect(juego.invulnerable).toBe(false);
    expect(juego.tomarSucesos()).toEqual([]);
  });

  test("Invulnerable · vence el segundo sin daño: deja de parpadear y vuelve a Vulnerable con el escudo a 5", () => {
    const juego = enEstado("Invulnerable", { naveX: NAVE_A_SALVO });
    // El segundo empezó en el paso 1: vence en el paso 121, 120 pasos después.
    const dibujos = new Set<number>();
    for (let i = 0; i < 119; i++) {
      pasos(juego, 1);
      dibujos.add(naveDe(juego).dibujo);
      expect(juego.invulnerable).toBe(true);
    }
    expect(dibujos.has(NAVE_APAGADA)).toBe(true);
    pasos(juego, 1);
    expect(estadoDe(juego)).toMatchObject({ invulnerable: false, escudo: 5, vidas: 2 });
    for (let i = 0; i < 120; i++) {
      pasos(juego, 1);
      expect(naveDe(juego).dibujo).not.toBe(NAVE_APAGADA);
    }
  });

  test.each(Object.keys(FILAS_DE_LA_TABLA))(
    "%s · un enemigo vivo llega a y = 216: fin, terminada",
    (fila) => {
      const juego = enEstado(fila, aPuntoDeLlegar(fila));
      expect(juego.terminado).toBe(false);
      pasos(juego, 1);
      const [enemigo] = juego.enemigosVivos;
      expect((enemigo?.y ?? 0) + (enemigo?.alto ?? 0)).toBe(216);
      expect(juego.terminado).toBe(true);
      expect(juego.ganado).toBe(false);
      expect(juego.marca).toBe(0);
      expect(tipos(juego.tomarSucesos())).toEqual(["fin"]);
    },
  );

  test.each(Object.keys(FILAS_DE_LA_TABLA))(
    "%s · muere el último enemigo: oleada nueva, en la salida y hacia la derecha; la nave sigue igual",
    (fila) => {
      const juego = enEstado(fila, ultimoEnemigo(fila));
      const antes = estadoDe(juego);
      pasos(juego, 1);
      expect(tipos(juego.tomarSucesos())).toEqual(["explosion", "oleada"]);
      expect(estadoDe(juego)).toEqual({ ...antes, oleada: 2 });
      expect(juego.enemigosVivos).toHaveLength(21);
      expect(juego.desplazamiento).toEqual({ x: 0, y: 0 });
      expect(juego.sentido).toBe(1);
      expect(juego.marcador().puntos).toBe(10);
    },
  );

  test("Terminada · nada: ni impactos, ni el segundo, ni enemigos, ni acciones, ni el tiempo", () => {
    const juego = new Marcianos(1, {
      vidas: 1,
      escudo: 1,
      disparosEnemigos: [SOBRE_LA_NAVE, { x: 159, y: 209.5 }],
    });
    pasos(juego, 1);
    // El segundo disparo llega en el mismo paso, después del que acaba la partida: no hace nada.
    expect(tipos(juego.tomarSucesos())).toEqual(["impacto", "vida", "fin"]);
    expect(juego.disparosEnemigos).toHaveLength(1);
    const escena = juego.escena();
    const marcador = juego.marcador();
    juego.mantener(["izquierda"]);
    juego.accion("disparar");
    juego.avanzar(5);
    expect(juego.escena()).toEqual(escena);
    expect(juego.marcador()).toEqual(marcador);
    expect(juego.pasos).toBe(1);
    expect(juego.tomarSucesos()).toEqual([]);
  });
});

describe("marcianos: el orden de cada paso", () => {
  test("si en el mismo paso muere el último enemigo y se pierde la última vida, los puntos cuentan, hay fin y no sale otra oleada", () => {
    const juego = new Marcianos(1, {
      ...ultimoEnemigo("Vulnerable, escudo 3"),
      vidas: 1,
      escudo: 1,
      disparosEnemigos: [SOBRE_LA_NAVE],
    });
    pasos(juego, 1);
    expect(tipos(juego.tomarSucesos())).toEqual(["explosion", "impacto", "vida", "fin"]);
    expect(juego.terminado).toBe(true);
    expect(juego.marca).toBe(10);
    expect(juego.oleada).toBe(1);
    expect(juego.enemigosVivos).toEqual([]);
  });

  test("un enemigo que recibe el disparo en el paso en que llega a y = 216 muere y no da fin", () => {
    // Tras el paso, el acorazado de la columna 6 queda en x = 296…312 e y = 200…216.
    const juego = new Marcianos(1, {
      formacion: solo([2, 6], [0, 0]),
      desplazamiento: { x: 71.9, y: 120 },
      disparo: { x: 303, y: 216 },
      naveX: NAVE_A_SALVO,
    });
    pasos(juego, 1);
    expect(tipos(juego.tomarSucesos())).toEqual(["explosion"]);
    expect(juego.terminado).toBe(false);
    expect(juego.enemigosVivos.map(({ fila, columna }) => [fila, columna])).toEqual([[0, 0]]);
  });

  test("un impacto en el paso en que se cumple el segundo sin daño quita un segmento", () => {
    // El primer disparo quita la vida en el paso 1; el segundo llega a la nave en el paso 121.
    const juego = new Marcianos(1, {
      escudo: 1,
      vidas: 2,
      disparosEnemigos: [SOBRE_LA_NAVE, { x: 159, y: 113.6 }],
    });
    pasos(juego, 1);
    expect(tipos(juego.tomarSucesos())).toEqual(["impacto", "vida"]);
    pasos(juego, 119);
    expect(juego.invulnerable).toBe(true);
    expect(juego.escudo).toBe(5);
    pasos(juego, 1);
    expect(tipos(juego.tomarSucesos())).toEqual(["impacto"]);
    expect(estadoDe(juego)).toMatchObject({ invulnerable: false, escudo: 4, vidas: 1 });
  });

  test("un enemigo que muere en un paso ya no dispara en él", () => {
    // Dos enemigos: el rombo de la columna 0 y el acorazado de la columna 3, que el disparo propio
    // alcanza en el paso 120, el del primer disparo enemigo. Con esta semilla, entre las columnas 0 y
    // 3 se elegiría la 3; muerto el acorazado, solo queda la 0.
    let semilla = 1;
    while (crearAzar(semilla)() < 0.5) {
      semilla += 1;
    }
    const juego = new Marcianos(semilla, {
      formacion: solo([0, 0], [2, 3]),
      disparo: { x: 175, y: 279 },
      naveX: NAVE_A_SALVO,
    });
    pasos(juego, 119);
    expect(juego.enemigosVivos).toHaveLength(2);
    expect(juego.disparosEnemigos).toHaveLength(0);
    pasos(juego, 1);
    expect(juego.enemigosVivos.map(({ fila, columna }) => [fila, columna])).toEqual([[0, 0]]);
    // Sale del rombo de la columna 0: centro en 88 + 16 y borde de abajo en 40.
    expect(juego.disparosEnemigos).toHaveLength(1);
    expect(juego.disparosEnemigos[0]?.x).toBeCloseTo(103, 6);
    expect(juego.disparosEnemigos[0]?.y).toBeCloseTo(40, 6);
  });
});

describe("marcianos: sucesos, oleadas y fin", () => {
  test("dos disparos que dan a la nave en el mismo paso son dos impactos", () => {
    const juego = new Marcianos(1, { disparosEnemigos: [SOBRE_LA_NAVE, { x: 153, y: 210 }] });
    pasos(juego, 1);
    expect(tipos(juego.tomarSucesos())).toEqual(["impacto", "impacto"]);
    expect(juego.escudo).toBe(3);
  });

  test("la oleada nueva va hacia la derecha, con la velocidad y el intervalo de la siguiente, y los disparos en vuelo siguen", () => {
    // La formación iba hacia la izquierda cuando muere el último enemigo.
    const juego = new Marcianos(1, {
      ...ultimoEnemigo("Vulnerable, escudo 3"),
      sentido: -1,
      naveX: NAVE_A_SALVO,
      disparosEnemigos: [{ x: 300, y: 100 }],
    });
    pasos(juego, 1);
    expect(juego.oleada).toBe(2);
    expect(juego.sentido).toBe(1);
    expect(juego.disparosEnemigos).toHaveLength(1);
    // A 17,6 px/s; el primer disparo enemigo de la oleada sale a los 0,9 s (108 pasos).
    pasos(juego, 60);
    expect(juego.desplazamiento.x).toBeCloseTo(8.8, 6);
    pasos(juego, 47);
    expect(juego.disparosEnemigos).toHaveLength(1);
    pasos(juego, 1);
    expect(juego.disparosEnemigos).toHaveLength(2);
  });

  test("el marcador da puntos, vidas, escudo y oleada; la marca es null mientras se juega", () => {
    const juego = new Marcianos(1);
    expect(juego.marcador()).toEqual({ puntos: 0, vidas: 3, escudo: 5, oleada: 1 });
    expect(juego.marca).toBeNull();
    expect(juego.terminado).toBe(false);
    expect(juego.ganado).toBe(false);
  });

  test("sin tocar nada, la formación acaba llegando a la nave: fin con los puntos como marca", () => {
    const juego = new Marcianos(3, { naveX: NAVE_A_SALVO });
    juego.avanzar(200);
    expect(juego.terminado).toBe(true);
    expect(juego.ganado).toBe(false);
    expect(juego.marca).toBe(0);
    expect(tipos(juego.tomarSucesos()).filter((tipo) => tipo === "fin")).toHaveLength(1);
  });

  test("la escena tiene los enemigos, los disparos y la nave, con sus tamaños", () => {
    const juego = new Marcianos(1, {
      disparo: { x: 100, y: 150 },
      disparosEnemigos: [{ x: 200, y: 150 }],
    });
    const escena = juego.escena();
    if (escena.tipo !== "objetos") {
      throw new Error("Marcianos tiene que dar una escena de objetos");
    }
    const resto = escena.objetos
      .slice(21)
      .map(({ tipo, x, y, ancho, alto }) => ({ tipo, x, y, ancho, alto }));
    expect(resto).toEqual<(Rectangulo & { tipo: string })[]>([
      { tipo: "disparo", x: 100, y: 150, ancho: 2, alto: 6 },
      { tipo: "disparo-enemigo", x: 200, y: 150, ancho: 2, alto: 6 },
      { tipo: "nave", x: 152, y: 216, ancho: 16, alto: 8 },
    ]);
  });

  test.each<[string, PreparacionDeMarcianos]>([
    ["una oleada 0", { oleada: 0 }],
    ["una formación de 2 filas", { formacion: ["#######", "#######"] }],
    ["una fila de 6", { formacion: ["######", "#######", "#######"] }],
    ["otra letra", { formacion: ["###x###", "#######", "#######"] }],
    ["sin vivos", { formacion: [".......", ".......", "......."] }],
    ["la nave fuera de los márgenes", { naveX: 4 }],
    ["4 vidas", { vidas: 4 }],
    ["escudo 0", { escudo: 0 }],
    [
      "4 disparos enemigos",
      { disparosEnemigos: [SOBRE_LA_NAVE, SOBRE_LA_NAVE, SOBRE_LA_NAVE, SOBRE_LA_NAVE] },
    ],
    ["puntos de más", { puntos: 1_000_000 }],
    ["un desplazamiento infinito", { desplazamiento: { x: Number.POSITIVE_INFINITY, y: 0 } }],
  ])("una preparación con %s es un error", (_, preparacion) => {
    expect(() => new Marcianos(1, preparacion)).toThrow(RangeError);
  });
});
