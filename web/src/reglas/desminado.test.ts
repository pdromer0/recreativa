import { describe, expect, test } from "vitest";
import {
  CELDAS,
  COLUMNAS,
  CURSOR_INICIAL,
  Desminado,
  FILAS,
  MARCA_MAXIMA,
  MINAS,
  NUMEROS,
} from "./desminado";
import type { Accion, Casilla } from "./juego";

// Las reglas de Desminado (hito-2.md, «Juegos» y «Desminado»; los criterios de T-06 del hito 1): el
// tablero y el cursor, las minas del primer descubrimiento, la cascada, las banderas, el marcador, el
// cronómetro, ganar, perder y lo que queda tras terminar.

const SEMILLA = 41;

function cuadricula(juego: Desminado): readonly (readonly string[])[] {
  const escena = juego.escena();
  if (escena.tipo !== "cuadricula") {
    throw new Error("Desminado tiene que dar una escena de cuadrícula");
  }
  return escena.cuadricula;
}

function cursor(juego: Desminado): Casilla | null {
  const escena = juego.escena();
  return escena.tipo === "cuadricula" ? escena.cursor : null;
}

function celda(juego: Desminado, fila: number, columna: number): string {
  return cuadricula(juego)[fila]?.[columna] ?? "fuera";
}

/** Lleva el cursor a una casilla y pulsa la acción. */
function en(juego: Desminado, fila: number, columna: number, accion: Accion): void {
  juego.apuntar({ fila, columna });
  juego.accion(accion);
}

/** Las casillas que rodean a otra dentro del tablero, calculadas aquí, sin las reglas. */
function vecinasDe({ fila, columna }: Casilla): Casilla[] {
  const resultado: Casilla[] = [];
  for (let f = fila - 1; f <= fila + 1; f++) {
    for (let c = columna - 1; c <= columna + 1; c++) {
      if ((f !== fila || c !== columna) && f >= 0 && f < 16 && c >= 0 && c < 16) {
        resultado.push({ fila: f, columna: c });
      }
    }
  }
  return resultado;
}

function clave({ fila, columna }: Casilla): string {
  return `${fila},${columna}`;
}

/** Una partida cuyo primer descubrimiento (en `donde`) ya ha puesto las minas. */
function empezada(semilla: number, donde: Casilla = CURSOR_INICIAL): Desminado {
  const juego = new Desminado(semilla);
  en(juego, donde.fila, donde.columna, "descubrir");
  return juego;
}

/** Descubre todas las casillas sin mina que siguen ocultas; con las minas de la partida. */
function abrirLasSinMina(juego: Desminado): void {
  const minas = new Set(juego.minas().map(clave));
  for (let fila = 0; fila < 16; fila++) {
    for (let columna = 0; columna < 16; columna++) {
      if (!minas.has(clave({ fila, columna })) && celda(juego, fila, columna) === "oculta") {
        en(juego, fila, columna, "descubrir");
      }
    }
  }
}

function contar(juego: Desminado, valor: string): number {
  return cuadricula(juego)
    .flat()
    .filter((otra) => otra === valor).length;
}

describe("desminado: el tablero y el cursor", () => {
  test("es de 16 × 16 con 40 minas, todo oculto, y el marcador empieza en «0,0 s» y 40 minas", () => {
    expect([FILAS, COLUMNAS, MINAS]).toEqual([16, 16, 40]);
    const juego = new Desminado(SEMILLA);
    const filas = cuadricula(juego);
    expect(filas).toHaveLength(16);
    for (const fila of filas) {
      expect(fila).toEqual(Array.from({ length: 16 }, () => CELDAS.oculta));
    }
    expect(juego.marcador()).toEqual({ tiempo: 0, minas: 40 });
    expect(juego.terminado).toBe(false);
    expect(juego.ganado).toBe(false);
    expect(juego.marca).toBeNull();
    expect(juego.minas()).toEqual([]);
  });

  test("el cursor empieza en la fila 7 y la columna 7 y las flechas lo mueven", () => {
    const juego = new Desminado(SEMILLA);
    expect(CURSOR_INICIAL).toEqual({ fila: 7, columna: 7 });
    expect(cursor(juego)).toEqual({ fila: 7, columna: 7 });
    juego.accion("arriba");
    expect(cursor(juego)).toEqual({ fila: 6, columna: 7 });
    juego.accion("izquierda");
    expect(cursor(juego)).toEqual({ fila: 6, columna: 6 });
    juego.accion("abajo");
    juego.accion("abajo");
    expect(cursor(juego)).toEqual({ fila: 8, columna: 6 });
    juego.accion("derecha");
    expect(cursor(juego)).toEqual({ fila: 8, columna: 7 });
  });

  test("el cursor se para en los cuatro bordes", () => {
    const casos: [Accion, Casilla][] = [
      ["arriba", { fila: 0, columna: 7 }],
      ["abajo", { fila: 15, columna: 7 }],
      ["izquierda", { fila: 7, columna: 0 }],
      ["derecha", { fila: 7, columna: 15 }],
    ];
    for (const [accion, esperada] of casos) {
      const juego = new Desminado(SEMILLA);
      for (let i = 0; i < 30; i++) {
        juego.accion(accion);
      }
      expect(cursor(juego), accion).toEqual(esperada);
    }
  });

  test("mover el cursor no descubre nada ni arranca el cronómetro; las acciones ajenas, tampoco", () => {
    const juego = new Desminado(SEMILLA);
    for (const accion of ["arriba", "izquierda", "girar", "soltar", "disparar"] as const) {
      juego.accion(accion);
    }
    juego.avanzar(5);
    expect(contar(juego, CELDAS.oculta)).toBe(256);
    expect(juego.marcador()).toEqual({ tiempo: 0, minas: 40 });
    expect(juego.minas()).toEqual([]);
    expect(juego.tomarSucesos()).toEqual([]);
  });

  test("apuntar lleva el cursor a la casilla sin descubrirla; fuera del tablero no hace nada", () => {
    const juego = new Desminado(SEMILLA);
    juego.apuntar({ fila: 2, columna: 13 });
    expect(cursor(juego)).toEqual({ fila: 2, columna: 13 });
    expect(contar(juego, CELDAS.oculta)).toBe(256);
    for (const fuera of [
      { fila: -1, columna: 3 },
      { fila: 3, columna: -1 },
      { fila: 16, columna: 3 },
      { fila: 3, columna: 16 },
      { fila: 1.5, columna: 3 },
      { fila: Number.NaN, columna: 3 },
    ]) {
      juego.apuntar(fuera);
      expect(cursor(juego), JSON.stringify(fuera)).toEqual({ fila: 2, columna: 13 });
    }
    // Apuntar copia la casilla: cambiar el objeto de fuera no mueve el cursor.
    const casilla = { fila: 5, columna: 5 };
    juego.apuntar(casilla);
    casilla.fila = 9;
    expect(cursor(juego)).toEqual({ fila: 5, columna: 5 });
  });
});

describe("desminado: las minas del primer descubrimiento", () => {
  const DONDES: Casilla[] = [
    { fila: 0, columna: 0 },
    { fila: 0, columna: 15 },
    { fila: 15, columna: 0 },
    { fila: 15, columna: 15 },
    { fila: 0, columna: 7 },
    { fila: 7, columna: 15 },
    { fila: 15, columna: 8 },
    { fila: 9, columna: 0 },
    { fila: 7, columna: 7 },
  ];

  test("siempre 40 minas distintas dentro del tablero, fuera de la casilla y sus vecinas (200 semillas)", () => {
    for (let semilla = 0; semilla < 200; semilla++) {
      for (const donde of DONDES) {
        const juego = empezada(semilla, donde);
        const minas = juego.minas();
        expect(minas, `semilla ${semilla} en ${clave(donde)}`).toHaveLength(40);
        expect(new Set(minas.map(clave)).size).toBe(40);
        const prohibidas = new Set([donde, ...vecinasDe(donde)].map(clave));
        for (const mina of minas) {
          expect(mina.fila).toBeGreaterThanOrEqual(0);
          expect(mina.fila).toBeLessThan(16);
          expect(mina.columna).toBeGreaterThanOrEqual(0);
          expect(mina.columna).toBeLessThan(16);
          expect(
            prohibidas.has(clave(mina)),
            `mina en ${clave(mina)}, semilla ${semilla}, primera ${clave(donde)}`,
          ).toBe(false);
        }
        // La primera casilla no es mina: la partida sigue.
        expect(juego.terminado).toBe(false);
        expect(celda(juego, donde.fila, donde.columna)).not.toBe(CELDAS.oculta);
      }
    }
    // 20 s solo para este test: 200 semillas tardan ~2 s solo, pero más de 5 s cuando Vitest corre todos
    // los ficheros a la vez en un equipo cargado.
  }, 20_000);

  test("misma semilla y misma casilla, mismas minas; otra semilla u otra casilla, otras", () => {
    const base = empezada(7, { fila: 3, columna: 4 }).minas();
    expect(empezada(7, { fila: 3, columna: 4 }).minas()).toEqual(base);
    expect(empezada(8, { fila: 3, columna: 4 }).minas()).not.toEqual(base);
    expect(empezada(7, { fila: 12, columna: 4 }).minas()).not.toEqual(base);
  });

  test("las minas salen en orden de filas y no se vuelven a colocar al descubrir más", () => {
    const juego = empezada(SEMILLA);
    const minas = juego.minas();
    const ordenadas = [...minas].sort((a, b) => a.fila - b.fila || a.columna - b.columna);
    expect(minas).toEqual(ordenadas);
    en(juego, 0, 0, "descubrir");
    en(juego, 15, 15, "marcar");
    expect(juego.minas()).toEqual(minas);
  });

  test("descubrir una de las minas termina la partida perdida", () => {
    const juego = empezada(SEMILLA);
    const mina = juego.minas()[0] as Casilla;
    en(juego, mina.fila, mina.columna, "descubrir");
    expect(juego.terminado).toBe(true);
    expect(juego.ganado).toBe(false);
  });

  test("con minas dadas, el primer descubrimiento no las mueve y se exigen 40 distintas", () => {
    const minas = Array.from({ length: 40 }, (_, i) => ({
      fila: Math.floor(i / 16),
      columna: i % 16,
    }));
    const juego = new Desminado(SEMILLA, minas);
    expect(juego.minas()).toEqual(minas);
    en(juego, 0, 0, "descubrir");
    expect(juego.terminado).toBe(true);
    expect(juego.minas()).toEqual(minas);
    expect(() => new Desminado(SEMILLA, minas.slice(1))).toThrow(RangeError);
    expect(() => new Desminado(SEMILLA, [...minas.slice(1), minas[1] as Casilla])).toThrow(
      RangeError,
    );
    // Una casilla fuera del tablero se nombra en el error, y el recuento dice cuántas distintas hay
    // entre las que se pasaron (una repetida y una de más no se confunden).
    expect(() => new Desminado(SEMILLA, [...minas.slice(1), { fila: 16, columna: 0 }])).toThrow(
      new RangeError("la mina (16, 0) no está en el tablero"),
    );
    expect(() => new Desminado(SEMILLA, [...minas.slice(1), minas[1] as Casilla])).toThrow(
      new RangeError(
        "hacen falta exactamente 40 minas distintas: se pasaron 40 y 39 son distintas",
      ),
    );
    expect(() => new Desminado(SEMILLA, [...minas, minas[0] as Casilla])).toThrow(
      new RangeError(
        "hacen falta exactamente 40 minas distintas: se pasaron 41 y 40 son distintas",
      ),
    );
  });
});

// Un tablero con las minas a la vista (`X`) y lo que debe verse tras descubrir la casilla (0, 0) con
// una bandera en (8, 8): `_` casilla libre abierta, una cifra es una casilla abierta con ese número,
// `.` oculta sin mina, `X` mina oculta y `P` bandera. Calculado a mano (no con las reglas): hay
// varias expansiones seguidas de casillas libres, una frontera de números, la bandera dentro de la
// zona y casillas ocultas fuera de ella (el anillo, el hueco de arriba y lo que queda tras el muro de
// la columna 11).
const CASCADA = [
  "______1.........",
  "______2X...X....",
  "______2XX..X....",
  "__123333213X....",
  "__2XXXX2__3X....",
  "__3X..X3__3X....",
  "__2XXXX2__3X....",
  "__123321__3X....",
  "________P_3X....",
  "1221______3X....",
  ".XX2______3X....",
  "13X2_1221_3X.X..",
  "_111_1XX313X.XX.",
  "_____13XX..X.X..",
  "______12213X....",
  "__________2X..X.",
];

function minasDelMapa(mapa: readonly string[]): Casilla[] {
  return mapa.flatMap((fila, f) =>
    [...fila].flatMap((letra, c) => (letra === "X" ? [{ fila: f, columna: c }] : [])),
  );
}

/** Lo que debe dar la escena para ese mapa: la `X` y el `.` son casillas ocultas. */
function escenaDelMapa(mapa: readonly string[]): string[][] {
  return mapa.map((fila) =>
    [...fila].map((letra) => {
      if (letra === "_") {
        return CELDAS.libre;
      }
      if (letra === "P") {
        return CELDAS.bandera;
      }
      return letra === "." || letra === "X" ? CELDAS.oculta : `numero-${letra}`;
    }),
  );
}

describe("desminado: la cascada", () => {
  test("el mapa de prueba tiene 40 minas y 141 casillas abiertas", () => {
    expect(minasDelMapa(CASCADA)).toHaveLength(40);
    const abiertas = CASCADA.join("").replace(/[X.P]/g, "");
    expect(abiertas).toHaveLength(141);
  });

  test("una casilla libre abre en cascada sus vecinas, sin abrir las banderas: el conjunto abierto es el esperado", () => {
    const juego = new Desminado(SEMILLA, minasDelMapa(CASCADA));
    en(juego, 8, 8, "marcar");
    en(juego, 0, 0, "descubrir");
    expect(cuadricula(juego)).toEqual(escenaDelMapa(CASCADA));
    expect(juego.terminado).toBe(false);
    expect(juego.marcador().minas).toBe(39);
  });

  test("sin la bandera, la casilla (8, 8) se abre también y no cambia nada más", () => {
    const juego = new Desminado(SEMILLA, minasDelMapa(CASCADA));
    en(juego, 0, 0, "descubrir");
    const esperado = escenaDelMapa(CASCADA);
    (esperado[8] as string[])[8] = CELDAS.libre;
    expect(cuadricula(juego)).toEqual(esperado);
  });

  test("una casilla con un número abre solo esa; una oculta rodeada de minas no se abre sola", () => {
    const juego = new Desminado(SEMILLA, minasDelMapa(CASCADA));
    en(juego, 3, 3, "descubrir");
    const esperado = escenaDelMapa(CASCADA.map((fila) => fila.replace(/[_1-9P]/g, ".")));
    (esperado[3] as string[])[3] = "numero-2";
    expect(cuadricula(juego)).toEqual(esperado);
    expect(juego.tomarSucesos()).toEqual([{ tipo: "descubrir" }]);
  });

  test("cada casilla abierta da su número, de 0 (libre) a 8", () => {
    expect(NUMEROS).toEqual(["libre", ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `numero-${n}`)]);
    for (let n = 0; n <= 8; n++) {
      // N de las vecinas de (8, 8) con mina, y las demás minas en las primeras casillas lejanas.
      const centro = { fila: 8, columna: 8 };
      const cercanas = vecinasDe(centro).slice(0, n);
      const prohibidas = new Set([centro, ...vecinasDe(centro)].map(clave));
      const lejanas: Casilla[] = [];
      for (let i = 0; lejanas.length < 40 - n; i++) {
        const casilla = { fila: Math.floor(i / 16), columna: i % 16 };
        if (!prohibidas.has(clave(casilla))) {
          lejanas.push(casilla);
        }
      }
      const juego = new Desminado(SEMILLA, [...cercanas, ...lejanas]);
      en(juego, 8, 8, "descubrir");
      expect(celda(juego, 8, 8), `${n} minas alrededor`).toBe(NUMEROS[n]);
    }
  });
});

describe("desminado: las banderas", () => {
  test("marcar pone y quita la bandera en una casilla oculta", () => {
    const juego = new Desminado(SEMILLA);
    juego.accion("marcar");
    expect(celda(juego, 7, 7)).toBe(CELDAS.bandera);
    expect(juego.marcador().minas).toBe(39);
    juego.accion("marcar");
    expect(celda(juego, 7, 7)).toBe(CELDAS.oculta);
    expect(juego.marcador().minas).toBe(40);
  });

  test("marcar no hace nada en una casilla descubierta", () => {
    const juego = new Desminado(SEMILLA, minasDelMapa(CASCADA));
    en(juego, 0, 0, "descubrir");
    expect(celda(juego, 3, 3)).toBe("numero-2");
    juego.tomarSucesos();
    en(juego, 3, 3, "marcar");
    en(juego, 0, 0, "marcar");
    expect(celda(juego, 3, 3)).toBe("numero-2");
    expect(celda(juego, 0, 0)).toBe(CELDAS.libre);
    expect(juego.marcador().minas).toBe(40);
    expect(juego.tomarSucesos()).toEqual([]);
  });

  test("descubrir sobre una bandera no hace nada, y quitada la bandera, sí", () => {
    const juego = new Desminado(SEMILLA, minasDelMapa(CASCADA));
    en(juego, 3, 3, "marcar");
    juego.tomarSucesos();
    juego.accion("descubrir");
    expect(celda(juego, 3, 3)).toBe(CELDAS.bandera);
    expect(juego.tomarSucesos()).toEqual([]);
    juego.accion("marcar");
    juego.accion("descubrir");
    expect(celda(juego, 3, 3)).toBe("numero-2");
  });

  test("el marcador cuenta 40 menos las banderas y puede ser negativo", () => {
    const juego = new Desminado(SEMILLA);
    for (let i = 0; i < 41; i++) {
      en(juego, Math.floor(i / 16), i % 16, "marcar");
    }
    expect(juego.marcador().minas).toBe(-1);
    en(juego, 0, 0, "marcar");
    expect(juego.marcador().minas).toBe(0);
  });

  test("descubrir sobre una bandera antes de empezar no coloca minas ni arranca el cronómetro", () => {
    const juego = new Desminado(SEMILLA);
    juego.accion("marcar");
    juego.accion("descubrir");
    juego.avanzar(5);
    expect(juego.minas()).toEqual([]);
    expect(juego.marcador().tiempo).toBe(0);
    expect(contar(juego, CELDAS.oculta)).toBe(255);
    // La primera apertura de una casilla sin bandera sigue protegida, con la casilla y sus 8 vecinas
    // (la que tiene la bandera es una de ellas).
    en(juego, 7, 8, "descubrir");
    const protegidas = new Set(
      [{ fila: 7, columna: 8 }, ...vecinasDe({ fila: 7, columna: 8 })].map(clave),
    );
    expect(juego.minas()).toHaveLength(40);
    for (const mina of juego.minas()) {
      expect(protegidas.has(clave(mina))).toBe(false);
    }
    expect(celda(juego, 7, 7)).toBe(CELDAS.bandera);
  });
});

describe("desminado: el cronómetro y el marcador", () => {
  test("empieza con el primer descubrimiento: lo que se pasa antes no cuenta", () => {
    const juego = new Desminado(SEMILLA);
    juego.avanzar(30);
    expect(juego.marcador().tiempo).toBe(0);
    juego.accion("descubrir");
    expect(juego.marcador().tiempo).toBe(0);
    juego.avanzar(1.25);
    expect(juego.marcador().tiempo).toBe(12);
  });

  test("las décimas son enteras, hacia abajo, y varios avances pequeños suman una décima exacta", () => {
    const juego = empezada(SEMILLA);
    for (let i = 0; i < 10; i++) {
      juego.avanzar(0.1);
    }
    expect(juego.marcador().tiempo).toBe(10);
    juego.avanzar(0.0999);
    expect(juego.marcador().tiempo).toBe(10);
    juego.avanzar(0.0001);
    expect(juego.marcador().tiempo).toBe(11);
  });

  test("un avance que no es positivo no cambia el tiempo", () => {
    const juego = empezada(SEMILLA);
    juego.avanzar(2);
    for (const segundos of [0, -3, Number.NaN]) {
      juego.avanzar(segundos);
    }
    expect(juego.marcador().tiempo).toBe(20);
  });

  test("el tiempo no pasa de 99 999,9 s", () => {
    expect(MARCA_MAXIMA).toBe(999_999);
    const juego = empezada(SEMILLA);
    juego.avanzar(99_999.9);
    expect(juego.marcador().tiempo).toBe(999_999);
    juego.avanzar(500);
    expect(juego.marcador().tiempo).toBe(999_999);
    juego.avanzar(1e12);
    expect(juego.marcador().tiempo).toBe(999_999);
  });

  test("tras terminar el cronómetro no corre", () => {
    const juego = empezada(SEMILLA);
    juego.avanzar(2);
    const mina = juego.minas()[0] as Casilla;
    en(juego, mina.fila, mina.columna, "descubrir");
    expect(juego.terminado).toBe(true);
    juego.avanzar(10);
    expect(juego.marcador().tiempo).toBe(20);
  });
});

describe("desminado: ganar", () => {
  test("descubrir todas las casillas sin mina gana, con la marca en décimas hacia abajo (73,45 s → 734)", () => {
    const juego = empezada(SEMILLA);
    juego.avanzar(73.45);
    expect(juego.terminado).toBe(false);
    abrirLasSinMina(juego);
    expect(juego.terminado).toBe(true);
    expect(juego.ganado).toBe(true);
    expect(juego.marca).toBe(734);
    expect(juego.marcador().tiempo).toBe(734);
  });

  test("redondea hacia abajo, no al más cercano (73,99 s → 739), y una victoria al instante marca 0", () => {
    const lento = empezada(SEMILLA);
    lento.avanzar(73.99);
    abrirLasSinMina(lento);
    expect(lento.marca).toBe(739);
    const rapido = empezada(SEMILLA);
    abrirLasSinMina(rapido);
    expect(rapido.ganado).toBe(true);
    expect(rapido.marca).toBe(0);
  });

  test("la marca no pasa de 999 999", () => {
    const juego = empezada(SEMILLA);
    juego.avanzar(1e9);
    abrirLasSinMina(juego);
    expect(juego.marca).toBe(999_999);
  });

  test("con una sola casilla sin mina por abrir todavía no se gana; al abrirla, sí", () => {
    // En el mapa de la cascada, la casilla (5, 4) está dentro del anillo de minas: ninguna cascada
    // llega a ella y se puede dejar la última.
    const dadas = minasDelMapa(CASCADA);
    const minas = new Set(dadas.map(clave));
    const juego = new Desminado(SEMILLA, dadas);
    juego.avanzar(1);
    for (let fila = 0; fila < 16; fila++) {
      for (let columna = 0; columna < 16; columna++) {
        const ultima = fila === 5 && columna === 4;
        if (
          !ultima &&
          !minas.has(clave({ fila, columna })) &&
          celda(juego, fila, columna) === "oculta"
        ) {
          en(juego, fila, columna, "descubrir");
        }
      }
    }
    expect(celda(juego, 5, 4)).toBe(CELDAS.oculta);
    expect(contar(juego, CELDAS.oculta)).toBe(41);
    expect(juego.terminado).toBe(false);
    expect(juego.ganado).toBe(false);
    expect(juego.marca).toBeNull();
    en(juego, 5, 4, "descubrir");
    expect(juego.terminado).toBe(true);
    expect(juego.ganado).toBe(true);
    // El cronómetro de unas minas dadas corre desde el primer descubrimiento, no desde el principio.
    expect(juego.marca).toBe(0);
  });

  test("al ganar se ven todas las minas, también las que tenían bandera", () => {
    const juego = empezada(SEMILLA);
    const minas = juego.minas();
    for (const mina of minas.slice(0, 3)) {
      en(juego, mina.fila, mina.columna, "marcar");
    }
    abrirLasSinMina(juego);
    expect(juego.ganado).toBe(true);
    for (const mina of minas) {
      expect(celda(juego, mina.fila, mina.columna), clave(mina)).toBe(CELDAS.mina);
    }
    expect(contar(juego, CELDAS.mina)).toBe(40);
    expect(contar(juego, CELDAS.minaDestapada)).toBe(0);
    expect(contar(juego, CELDAS.oculta)).toBe(0);
    expect(contar(juego, CELDAS.bandera)).toBe(0);
  });
});

describe("desminado: perder", () => {
  test("descubrir una mina termina con ganado falso y sin marca, y se ven todas las minas", () => {
    const juego = empezada(SEMILLA);
    juego.avanzar(3);
    const minas = juego.minas();
    // Una mina con bandera, otra sin ella y una bandera donde no hay mina.
    en(juego, (minas[1] as Casilla).fila, (minas[1] as Casilla).columna, "marcar");
    const sinMina = (() => {
      for (let fila = 0; fila < 16; fila++) {
        for (let columna = 0; columna < 16; columna++) {
          if (
            celda(juego, fila, columna) === "oculta" &&
            !minas.some((m) => m.fila === fila && m.columna === columna)
          ) {
            return { fila, columna };
          }
        }
      }
      return null;
    })();
    if (sinMina) {
      en(juego, sinMina.fila, sinMina.columna, "marcar");
    }
    const pisada = minas[0] as Casilla;
    en(juego, pisada.fila, pisada.columna, "descubrir");
    expect(juego.terminado).toBe(true);
    expect(juego.ganado).toBe(false);
    expect(juego.marca).toBeNull();
    for (const mina of minas) {
      const esperada = clave(mina) === clave(pisada) ? CELDAS.minaDestapada : CELDAS.mina;
      expect(celda(juego, mina.fila, mina.columna), clave(mina)).toBe(esperada);
    }
    expect(contar(juego, CELDAS.mina)).toBe(39);
    expect(contar(juego, CELDAS.minaDestapada)).toBe(1);
    // La bandera donde no había mina se queda como está.
    if (sinMina) {
      expect(celda(juego, sinMina.fila, sinMina.columna)).toBe(CELDAS.bandera);
    }
  });
});

describe("desminado: tras terminar no cambia nada", () => {
  test.each([
    [
      "perdida",
      () => {
        const juego = empezada(SEMILLA);
        const mina = juego.minas()[0] as Casilla;
        en(juego, mina.fila, mina.columna, "descubrir");
        return juego;
      },
    ],
    [
      "ganada",
      () => {
        const juego = empezada(SEMILLA);
        abrirLasSinMina(juego);
        return juego;
      },
    ],
  ] as const)("partida %s", (_, crear) => {
    const juego = crear();
    juego.tomarSucesos();
    const antes = JSON.stringify([juego.escena(), juego.marcador(), juego.marca]);
    for (const accion of [
      "arriba",
      "abajo",
      "izquierda",
      "derecha",
      "descubrir",
      "marcar",
    ] as const) {
      juego.accion(accion);
    }
    juego.apuntar({ fila: 0, columna: 0 });
    juego.avanzar(100);
    expect(JSON.stringify([juego.escena(), juego.marcador(), juego.marca])).toBe(antes);
    expect(juego.tomarSucesos()).toEqual([]);
    expect(juego.terminado).toBe(true);
  });
});

describe("desminado: los sucesos", () => {
  test("descubrir, bandera, mina y ganar, cada uno una vez y en su momento", () => {
    const juego = new Desminado(SEMILLA, minasDelMapa(CASCADA));
    en(juego, 8, 8, "marcar");
    expect(juego.tomarSucesos()).toEqual([{ tipo: "bandera" }]);
    en(juego, 8, 8, "marcar");
    expect(juego.tomarSucesos()).toEqual([{ tipo: "bandera" }]);
    en(juego, 0, 0, "descubrir");
    expect(juego.tomarSucesos()).toEqual([{ tipo: "descubrir" }]);
    // Ya no quedan: se dan una sola vez.
    expect(juego.tomarSucesos()).toEqual([]);
    // Descubrir lo ya abierto no da nada.
    en(juego, 0, 0, "descubrir");
    expect(juego.tomarSucesos()).toEqual([]);
    en(juego, 1, 7, "descubrir");
    expect(juego.tomarSucesos()).toEqual([{ tipo: "mina" }]);
  });

  test("al ganar, tras el descubrimiento llega «ganar»", () => {
    const juego = empezada(SEMILLA);
    juego.tomarSucesos();
    abrirLasSinMina(juego);
    const tipos = juego.tomarSucesos().map((suceso) => suceso.tipo);
    expect(tipos.at(-1)).toBe("ganar");
    expect(tipos.at(-2)).toBe("descubrir");
    expect(tipos.filter((tipo) => tipo === "ganar")).toHaveLength(1);
    expect(tipos).not.toContain("mina");
  });
});

describe("desminado: la partida es la misma con la misma semilla", () => {
  test("las mismas llamadas dan la misma escena y el mismo marcador", () => {
    const jugar = () => {
      const juego = new Desminado(99);
      en(juego, 4, 4, "descubrir");
      juego.avanzar(3.3);
      en(juego, 10, 2, "marcar");
      en(juego, 12, 12, "descubrir");
      return JSON.stringify([juego.escena(), juego.marcador(), juego.minas()]);
    };
    expect(jugar()).toBe(jugar());
  });
});
