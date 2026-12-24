import { describe, expect, test } from "vitest";
import { crearAzar } from "./azar";
import {
  Bolsa,
  crearDerrumbe,
  Derrumbe,
  type IdDeForma,
  type PreparacionDeDerrumbe,
} from "./derrumbe";
import type { Accion, Juego } from "./juego";

// Las reglas de Derrumbe: los criterios de reglas de T-07 de `hito-1.tareas.yaml` (hito-2.md, «Juegos» y
// «Derrumbe»), con las «Decisiones de Pedro» V1 R-21, R-22, R-33 y R-36 y V2 R-22. Los tableros se leen
// como texto de 10 letras por fila (`.` vacío; la letra de la forma, en mayúscula, un bloque) y las
// matrices, los giros y los periodos, que son lo propio de la tarea, se escriben a mano.

const IDS: readonly IdDeForma[] = ["i", "o", "t", "s", "z", "j", "l"];
const VACIA = "..........";

/** Cada forma al aparecer: las filas 0 a 3 del pozo, con la caja en la fila 0. */
const SALIDA: Record<IdDeForma, string[]> = {
  i: ["...IIII...", VACIA, VACIA, VACIA],
  o: ["....OO....", "....OO....", VACIA, VACIA],
  t: ["....T.....", "...TTT....", VACIA, VACIA],
  s: ["....SS....", "...SS.....", VACIA, VACIA],
  z: ["...ZZ.....", "....ZZ....", VACIA, VACIA],
  j: ["...J......", "...JJJ....", VACIA, VACIA],
  l: [".....L....", "...LLL....", VACIA, VACIA],
};

/** Cada forma tras un solo `girar` en sentido horario, dentro de su misma caja. */
const GIRADA: Record<IdDeForma, string[]> = {
  i: ["......I...", "......I...", "......I...", "......I..."],
  o: ["....OO....", "....OO....", VACIA, VACIA],
  t: ["....T.....", "....TT....", "....T.....", VACIA],
  s: ["....S.....", "....SS....", ".....S....", VACIA],
  z: [".....Z....", "....ZZ....", "....Z.....", VACIA],
  j: ["....JJ....", "....J.....", "....J.....", VACIA],
  l: ["....L.....", "....L.....", "....LL....", VACIA],
};

/** La pieza siguiente de cada forma: su matriz (la de V1 R-22), con `.` en las casillas libres. */
const SIGUIENTE: Record<IdDeForma, string[]> = {
  i: ["IIII", "....", "....", "...."],
  o: ["OO", "OO"],
  t: [".T.", "TTT", "..."],
  s: [".SS", "SS.", "..."],
  z: ["ZZ.", ".ZZ", "..."],
  j: ["J..", "JJJ", "..."],
  l: ["..L", "LLL", "..."],
};

/** Una celda de la escena como letra: `.` la vacía y la letra de la forma, en mayúscula, el bloque. */
function letra(celda: string): string {
  return celda === "vacia" ? "." : celda.replace("forma-", "").toUpperCase();
}

function cuadricula(juego: Juego): readonly (readonly string[])[] {
  const escena = juego.escena();
  if (escena.tipo !== "cuadricula") {
    throw new Error("Derrumbe tiene que dar una escena de cuadrícula");
  }
  return escena.cuadricula;
}

/** Las filas del pozo de `desde` a `hasta` (las dos incluidas), como texto. */
function filas(juego: Juego, desde: number, hasta: number): string[] {
  return cuadricula(juego)
    .slice(desde, hasta + 1)
    .map((fila) => fila.map(letra).join(""));
}

/** El pozo entero, de arriba abajo, como texto. */
function pozo(juego: Juego): string[] {
  return filas(juego, 0, 19);
}

/** Cuántos bloques hay en el pozo, con la pieza que cae. */
function bloques(juego: Juego): number {
  return pozo(juego).join("").replaceAll(".", "").length;
}

function siguiente(juego: Juego): string[] {
  const escena = juego.escena();
  if (escena.tipo !== "cuadricula" || escena.siguiente === null) {
    throw new Error("Derrumbe tiene que enseñar la pieza siguiente");
  }
  return escena.siguiente.map((fila) => fila.map(letra).join(""));
}

/** El pozo preparado con esas filas de texto, por su número de fila; las demás, hasta la 19, vacías. */
function pozoCon(porFila: Record<number, string>): string[] {
  const primera = Math.min(...Object.keys(porFila).map(Number));
  return Array.from({ length: 20 - primera }, (_, i) => porFila[primera + i] ?? VACIA);
}

/** La primera partida (por semilla) cuya pieza que cae es esa forma, con esa preparación. */
function juegoCon(forma: IdDeForma, preparacion?: PreparacionDeDerrumbe): Derrumbe {
  for (let semilla = 1; semilla <= 2000; semilla++) {
    const juego = new Derrumbe(semilla, preparacion);
    if (juego.pieza.forma === forma) {
      return juego;
    }
  }
  throw new Error(`ninguna semilla da la forma ${forma} primero`);
}

function repetir(juego: Juego, accion: Accion, veces: number): void {
  for (let i = 0; i < veces; i++) {
    juego.accion(accion);
  }
}

/** Todo lo que se puede ver o preguntar a una partida, para comparar dos. */
function estado(juego: Derrumbe): string {
  return JSON.stringify([
    pozo(juego),
    siguiente(juego),
    juego.pieza,
    juego.marcador(),
    juego.terminado,
    juego.marca,
    juego.fijadas,
  ]);
}

describe("derrumbe: el pozo y las piezas", () => {
  test("el pozo es de 10 columnas por 20 filas, sin cursor, y empieza solo con la pieza que cae", () => {
    const juego = new Derrumbe(7);
    const escena = juego.escena();
    expect(escena.tipo).toBe("cuadricula");
    expect(cuadricula(juego)).toHaveLength(20);
    for (const fila of cuadricula(juego)) {
      expect(fila).toHaveLength(10);
    }
    expect(escena.tipo === "cuadricula" && escena.cursor).toBeNull();
    expect(bloques(juego)).toBe(4);
    expect(juego.terminado).toBe(false);
    expect(juego.ganado).toBe(false);
    expect(juego.marca).toBeNull();
  });

  test.each(IDS)(
    "la forma %s aparece en la fila 0, con su caja desde la columna 3 (la O, desde la 4)",
    (forma) => {
      const juego = juegoCon(forma);
      expect(filas(juego, 0, 3)).toEqual(SALIDA[forma]);
      expect(pozo(juego).slice(4)).toEqual(Array(16).fill(VACIA));
      expect(juego.pieza.fila).toBe(0);
      expect(juego.pieza.columna).toBe(forma === "o" ? 4 : 3);
    },
  );

  test.each(IDS)(
    "la forma %s, como pieza siguiente, enseña su matriz de V1 R-22 y luego sale a jugar",
    (forma) => {
      let juego = new Derrumbe(1);
      for (let semilla = 2; semilla <= 2000 && juego.formaSiguiente !== forma; semilla++) {
        juego = new Derrumbe(semilla);
      }
      expect(juego.formaSiguiente).toBe(forma);
      expect(siguiente(juego)).toEqual(SIGUIENTE[forma]);
      juego.accion("soltar");
      expect(juego.pieza.forma).toBe(forma);
      expect(filas(juego, 0, 1)).toEqual(SALIDA[forma].slice(0, 2));
    },
  );

  test("la pieza que cae y lo fijado llevan la celda «forma-X» de su forma", () => {
    const juego = juegoCon("t");
    expect([...new Set(cuadricula(juego).flat())].sort()).toEqual(["forma-t", "vacia"]);
    juego.accion("soltar");
    const celdas = new Set(cuadricula(juego).flat());
    expect(celdas.has("forma-t")).toBe(true);
    for (const celda of celdas) {
      expect(celda).toMatch(/^(vacia|forma-[iotszjl])$/);
    }
  });
});

describe("derrumbe: la bolsa de 7", () => {
  test("cada grupo de 7 piezas seguidas desde el inicio tiene las siete formas, con 200 semillas y 70 piezas", () => {
    for (let semilla = 1; semilla <= 200; semilla++) {
      const bolsa = new Bolsa(crearAzar(semilla));
      const piezas = Array.from({ length: 70 }, () => bolsa.siguiente().id);
      for (let grupo = 0; grupo < 10; grupo++) {
        const siete = piezas.slice(grupo * 7, grupo * 7 + 7);
        expect([...siete].sort(), `semilla ${semilla}, grupo ${grupo}`).toEqual([...IDS].sort());
      }
    }
  });

  test("la misma semilla da el mismo orden, y las semillas no dan todas el mismo", () => {
    const orden = (semilla: number) => {
      const bolsa = new Bolsa(crearAzar(semilla));
      return Array.from({ length: 21 }, () => bolsa.siguiente().id).join("");
    };
    for (let semilla = 1; semilla <= 20; semilla++) {
      expect(orden(semilla)).toBe(orden(semilla));
    }
    const distintos = new Set(Array.from({ length: 200 }, (_, i) => orden(i + 1)));
    expect(distintos.size).toBeGreaterThan(150);
    const primeras = new Set(Array.from({ length: 200 }, (_, i) => orden(i + 1)[0]));
    expect(primeras.size).toBe(7);
  });

  test("la partida saca las piezas en el orden de la bolsa: la que cae y la siguiente", () => {
    for (let semilla = 1; semilla <= 30; semilla++) {
      const bolsa = new Bolsa(crearAzar(semilla));
      const orden = Array.from({ length: 9 }, () => bolsa.siguiente().id);
      const juego = new Derrumbe(semilla);
      for (let i = 0; i < 8; i++) {
        expect(juego.pieza.forma, `semilla ${semilla}, pieza ${i}`).toBe(orden[i]);
        expect(juego.formaSiguiente, `semilla ${semilla}, siguiente ${i}`).toBe(orden[i + 1]);
        juego.accion("soltar");
      }
      expect(juego.terminado).toBe(false);
    }
  });

  test("la misma semilla da la misma partida con las mismas acciones", () => {
    const jugar = (semilla: number) => {
      const juego = new Derrumbe(semilla);
      for (const accion of [
        "izquierda",
        "girar",
        "soltar",
        "derecha",
        "abajo",
        "soltar",
      ] as const) {
        juego.accion(accion);
      }
      juego.avanzar(2.3);
      return estado(juego);
    };
    expect(jugar(11)).toBe(jugar(11));
    expect(jugar(11)).not.toBe(jugar(12));
  });

  test("crearDerrumbe crea una partida con la semilla dada", () => {
    const juego = crearDerrumbe(5);
    expect(juego).toBeInstanceOf(Derrumbe);
    expect(estado(juego as Derrumbe)).toBe(estado(new Derrumbe(5)));
  });
});

describe("derrumbe: girar", () => {
  test.each(IDS)(
    "la forma %s gira en sentido horario dentro de su caja, con la misma regla",
    (forma) => {
      const juego = juegoCon(forma);
      juego.accion("girar");
      expect(filas(juego, 0, 3)).toEqual(GIRADA[forma]);
      expect(bloques(juego)).toBe(4);
    },
  );

  test("la O queda igual al girar (V1 R-33) y cuatro giros devuelven cada forma a como estaba", () => {
    for (const forma of IDS) {
      const juego = juegoCon(forma);
      repetir(juego, "girar", 4);
      expect(filas(juego, 0, 3), forma).toEqual(SALIDA[forma]);
    }
    const o = juegoCon("o");
    o.accion("girar");
    expect(filas(o, 0, 3)).toEqual(SALIDA.o);
  });

  test("con espacio libre, el giro no desplaza la caja", () => {
    const juego = juegoCon("t");
    repetir(juego, "abajo", 5);
    repetir(juego, "derecha", 2);
    const { fila, columna } = juego.pieza;
    juego.accion("girar");
    expect([juego.pieza.fila, juego.pieza.columna]).toEqual([fila, columna]);
  });

  test("la I recién aparecida gira sin desplazarse: de pie, y tumbada en la fila 3 de su caja", () => {
    const juego = juegoCon("i");
    juego.accion("girar");
    expect(filas(juego, 0, 3)).toEqual(GIRADA.i);
    juego.accion("girar");
    expect(filas(juego, 0, 3)).toEqual([VACIA, VACIA, VACIA, "...IIII..."]);
  });

  test("la I de pie en la columna 0, junto a la pared izquierda, no cabe tumbada de ningún modo y no gira", () => {
    const juego = juegoCon("i");
    juego.accion("girar");
    repetir(juego, "izquierda", 10);
    expect(filas(juego, 0, 3)).toEqual(Array(4).fill("I........."));
    juego.tomarSucesos();
    juego.accion("girar");
    expect(filas(juego, 0, 3)).toEqual(Array(4).fill("I........."));
    expect(juego.tomarSucesos()).toEqual([]);
  });

  test("la I de pie en la columna 2 gira desplazándose +1, y en la 1, +2, junto a la pared izquierda", () => {
    for (const [columna, izquierdas] of [
      [2, 4],
      [1, 5],
    ] as const) {
      const juego = juegoCon("i");
      juego.accion("girar");
      repetir(juego, "izquierda", izquierdas);
      const dePie = `${".".repeat(columna)}I${".".repeat(9 - columna)}`;
      expect(filas(juego, 0, 3), `columna ${columna}`).toEqual(Array(4).fill(dePie));
      juego.accion("girar");
      expect(filas(juego, 0, 3), `columna ${columna}`).toEqual([VACIA, VACIA, VACIA, "IIII......"]);
    }
  });

  test("la I junto a la pared derecha gira sin desplazarse, tumbada y de pie", () => {
    const juego = juegoCon("i");
    repetir(juego, "derecha", 3);
    expect(filas(juego, 0, 0)).toEqual(["......IIII"]);
    juego.accion("girar");
    expect(filas(juego, 0, 3)).toEqual(Array(4).fill(".........I"));
    juego.accion("girar");
    expect(filas(juego, 0, 3)).toEqual([VACIA, VACIA, VACIA, "......IIII"]);
  });

  test("la I junto al suelo: de pie sobre él gira, tumbada sobre él no cabe y no gira", () => {
    const dePie = juegoCon("i");
    dePie.accion("girar");
    repetir(dePie, "abajo", 30);
    expect(filas(dePie, 16, 19)).toEqual(Array(4).fill("......I..."));
    dePie.accion("girar");
    expect(filas(dePie, 16, 19)).toEqual([VACIA, VACIA, VACIA, "...IIII..."]);

    const tumbada = juegoCon("i");
    repetir(tumbada, "abajo", 30);
    expect(filas(tumbada, 18, 19)).toEqual([VACIA, "...IIII..."]);
    tumbada.accion("girar");
    expect(filas(tumbada, 16, 19)).toEqual([VACIA, VACIA, VACIA, "...IIII..."]);
    expect(tumbada.tomarSucesos().filter((suceso) => suceso.tipo === "girar")).toEqual([]);
  });

  test("al girar con un bloque en medio, el desplazamiento prueba −1 antes que +1", () => {
    const juego = juegoCon("t", { pozo: pozoCon({ 2: "....O....." }) });
    juego.accion("girar");
    expect(filas(juego, 0, 2)).toEqual(["...T......", "...TT.....", "...TO....."]);
  });

  test("el desplazamiento prueba −2 si fallan 0, −1 y +1; +1 si falla −1; y +2 si falla también −2", () => {
    // La I, de pie en la columna 5, tumbada sin desplazar ocuparía las columnas 2 a 5 de la fila 3.
    const preparar = (filaTres: string) => {
      const juego = juegoCon("i", { pozo: pozoCon({ 3: filaTres }) });
      juego.accion("girar");
      juego.accion("izquierda");
      expect(filas(juego, 0, 2)).toEqual(Array(3).fill(".....I...."));
      return juego;
    };
    const menosDos = preparar("....O.....");
    menosDos.accion("girar");
    expect(filas(menosDos, 3, 3)).toEqual(["IIIIO....."]);

    const masUno = preparar("..O.......");
    masUno.accion("girar");
    expect(filas(masUno, 3, 3)).toEqual(["..OIIII..."]);

    const masDos = preparar(".O.O......");
    masDos.accion("girar");
    expect(filas(masDos, 3, 3)).toEqual([".O.OIIII.."]);
  });

  test("si ninguno de los cinco sitios cabe, no gira ni da suceso", () => {
    const juego = juegoCon("i", { pozo: pozoCon({ 3: ".O.O...O.." }) });
    juego.accion("girar");
    juego.accion("izquierda");
    const antes = pozo(juego);
    juego.tomarSucesos();
    juego.accion("girar");
    expect(pozo(juego)).toEqual(antes);
    expect(filas(juego, 3, 3)).toEqual([".O.O.I.O.."]);
    expect(juego.tomarSucesos()).toEqual([]);
  });

  test("solo cuentan las casillas ocupadas: la T de pie, con la columna vacía de su caja fuera del pozo, gira desplazándose +1", () => {
    const juego = juegoCon("t");
    juego.accion("girar");
    repetir(juego, "izquierda", 10);
    expect(juego.pieza.columna).toBe(-1);
    expect(filas(juego, 0, 2)).toEqual(["T.........", "TT........", "T........."]);
    juego.accion("girar");
    expect(juego.pieza.columna).toBe(0);
    expect(filas(juego, 0, 2)).toEqual([VACIA, "TTT.......", ".T........"]);
  });
});

describe("derrumbe: movimientos", () => {
  test("izquierda y derecha mueven una columna y se paran en las paredes", () => {
    const juego = juegoCon("t");
    juego.accion("izquierda");
    expect(filas(juego, 0, 1)).toEqual(["...T......", "..TTT....."]);
    repetir(juego, "izquierda", 10);
    expect(filas(juego, 0, 1)).toEqual([".T........", "TTT......."]);
    repetir(juego, "derecha", 10);
    expect(filas(juego, 0, 1)).toEqual(["........T.", ".......TTT"]);
  });

  test("izquierda y derecha no mueven contra un bloque", () => {
    const juego = juegoCon("t", { pozo: pozoCon({ 1: "..O...O..." }) });
    juego.accion("izquierda");
    expect(filas(juego, 0, 1)).toEqual(["....T.....", "..OTTTO..."]);
    juego.accion("derecha");
    expect(filas(juego, 0, 1)).toEqual(["....T.....", "..OTTTO..."]);
  });

  test("abajo baja una fila y, si no cabe, no hace nada ni fija la pieza", () => {
    const juego = juegoCon("t");
    juego.accion("abajo");
    expect(filas(juego, 0, 2)).toEqual([VACIA, "....T.....", "...TTT...."]);
    repetir(juego, "abajo", 40);
    // Con la parte vacía de su caja (la fila 20) fuera del pozo, por abajo.
    expect(filas(juego, 17, 19)).toEqual([VACIA, "....T.....", "...TTT...."]);
    expect(juego.pieza.fila).toBe(18);
    expect(juego.fijadas).toBe(0);
    expect(juego.terminado).toBe(false);
  });

  test("abajo contra bloques tampoco fija: la pieza aún se mueve a los lados (V1 R-21)", () => {
    const juego = juegoCon("t", { pozo: pozoCon({ 4: "....O....." }) });
    repetir(juego, "abajo", 10);
    expect(juego.pieza.fila).toBe(2);
    expect(filas(juego, 2, 4)).toEqual(["....T.....", "...TTT....", "....O....."]);
    expect(juego.fijadas).toBe(0);
    juego.accion("izquierda");
    expect(filas(juego, 2, 3)).toEqual(["...T......", "..TTT....."]);
    expect(juego.fijadas).toBe(0);
  });

  test("las acciones que no son de Derrumbe no hacen nada", () => {
    const juego = juegoCon("t");
    const antes = estado(juego);
    for (const accion of ["arriba", "descubrir", "marcar", "disparar"] as const) {
      juego.accion(accion);
    }
    expect(estado(juego)).toBe(antes);
    expect(juego.tomarSucesos()).toEqual([]);
  });
});

describe("derrumbe: la caída, fijar y el tiempo", () => {
  /** El periodo, a mano: 0,8 − 0,05 por cada 10 líneas y, como poco, 0,1. */
  const PERIODOS: [number, number][] = [
    [0, 0.8],
    [9, 0.8],
    [10, 0.75],
    [139, 0.15],
    [140, 0.1],
    [200, 0.1],
  ];

  test.each(PERIODOS)("con %i líneas, la pieza baja una fila cada %f s", (lineas, periodo) => {
    const juego = juegoCon("t", { lineas });
    juego.avanzar(periodo - 0.01);
    expect(juego.pieza.fila).toBe(0);
    juego.avanzar(0.01);
    expect(juego.pieza.fila).toBe(1);
    juego.avanzar(periodo * 3);
    expect(juego.pieza.fila).toBe(4);
  });

  test("acumula el tiempo: varios avances cortos suman un periodo", () => {
    const juego = juegoCon("t");
    for (let i = 0; i < 15; i++) {
      juego.avanzar(0.05);
    }
    expect(juego.pieza.fila).toBe(0);
    juego.avanzar(0.05);
    expect(juego.pieza.fila).toBe(1);
  });

  test("avanzar con 0, negativo o NaN no cuenta como tiempo", () => {
    const juego = juegoCon("t");
    juego.avanzar(0.5);
    juego.avanzar(0);
    juego.avanzar(-3);
    juego.avanzar(Number.NaN);
    juego.avanzar(0.29);
    expect(juego.pieza.fila).toBe(0);
    juego.avanzar(0.01);
    expect(juego.pieza.fila).toBe(1);
  });

  test("una pieza se fija cuando la caída automática le toca bajar y no puede, no antes", () => {
    const juego = juegoCon("t");
    repetir(juego, "abajo", 30);
    juego.avanzar(0.79);
    expect(juego.fijadas).toBe(0);
    expect(filas(juego, 18, 19)).toEqual(["....T.....", "...TTT...."]);
    juego.avanzar(0.01);
    expect(juego.fijadas).toBe(1);
    expect(filas(juego, 18, 19)).toEqual(["....T.....", "...TTT...."]);
    expect(juego.pieza.fila).toBe(0);
  });

  test("soltar baja la pieza del todo y la fija al momento, y sale la siguiente", () => {
    const juego = juegoCon("t");
    const proxima = juego.formaSiguiente;
    juego.accion("soltar");
    expect(juego.fijadas).toBe(1);
    expect(filas(juego, 18, 19)).toEqual(["....T.....", "...TTT...."]);
    expect(juego.pieza.forma).toBe(proxima);
    expect(juego.pieza.fila).toBe(0);
    expect(bloques(juego)).toBe(8);
  });

  test("tiempo al cambiar de pieza (V1 R-36), caso (a): soltar deja el acumulador a 0 para la siguiente", () => {
    const juego = juegoCon("t");
    juego.avanzar(0.79);
    juego.accion("soltar");
    expect(juego.fijadas).toBe(1);
    expect(juego.pieza.fila).toBe(0);
    juego.avanzar(0.7);
    expect(juego.pieza.fila).toBe(0);
    juego.avanzar(0.2);
    expect(juego.pieza.fila).toBe(1);
  });

  test("tiempo al cambiar de pieza (V1 R-36), caso (b): al fijar en la caída, la siguiente hereda lo que sobra", () => {
    const juego = juegoCon("t");
    repetir(juego, "abajo", 30);
    juego.avanzar(1.0);
    expect(juego.fijadas).toBe(1);
    expect(juego.pieza.fila).toBe(0);
    juego.avanzar(0.5);
    expect(juego.pieza.fila).toBe(0);
    juego.avanzar(0.2);
    expect(juego.pieza.fila).toBe(1);
  });

  test("abajo no toca el acumulador (V1 R-36): con 0,5 acumulados, baja una fila y avanzar(0.3) baja otra", () => {
    const juego = juegoCon("t");
    juego.avanzar(0.5);
    expect(juego.pieza.fila).toBe(0);
    juego.accion("abajo");
    expect(juego.pieza.fila).toBe(1);
    juego.avanzar(0.3);
    expect(juego.pieza.fila).toBe(2);
  });

  test("un avanzar largo equivale a muchos cortos, aunque en medio se hagan líneas y cambie el periodo (V1 R-36)", () => {
    // La fila 2 solo tiene libres las columnas 3 a 6 y las de debajo, la 0: una I tumbada que caiga
    // por la salida completa la fila 2 y, con las 9 líneas previas, llega a 10 y baja el periodo a 0,75.
    const preparacion: PreparacionDeDerrumbe = {
      lineas: 9,
      pozo: pozoCon({
        2: "OOO....OOO",
        ...Object.fromEntries(Array.from({ length: 17 }, (_, i) => [3 + i, ".OOOOOOOOO"])),
      }),
    };
    let comprobadas = 0;
    for (let semilla = 1; semilla <= 200; semilla++) {
      if (new Derrumbe(semilla, preparacion).pieza.forma !== "i") {
        continue;
      }
      const largo = new Derrumbe(semilla, preparacion);
      largo.avanzar(5);
      const cortos = new Derrumbe(semilla, preparacion);
      for (let i = 0; i < 100; i++) {
        cortos.avanzar(0.05);
      }
      expect(estado(largo), `semilla ${semilla}`).toBe(estado(cortos));
      // Se han fijado al menos dos piezas, y el borrado ha llevado las líneas a 10 (el periodo, de 0,8 a 0,75).
      expect(cortos.fijadas, `semilla ${semilla}`).toBeGreaterThanOrEqual(2);
      expect(cortos.marcador().lineas, `semilla ${semilla}`).toBeGreaterThanOrEqual(10);
      comprobadas += 1;
    }
    expect(comprobadas).toBeGreaterThanOrEqual(10);
  });

  test("tras el borrado que cambia el periodo, lo que sobra cuenta con el periodo nuevo (V1 R-36)", () => {
    // La I cae dos filas (0,8 s cada una) y se fija a los 2,4 s, ya con 10 líneas: la pieza siguiente
    // baja su primera fila a los 2,4 + 0,75 = 3,15 s, no a los 3,2.
    const preparacion: PreparacionDeDerrumbe = {
      lineas: 9,
      pozo: pozoCon({
        2: "OOO....OOO",
        ...Object.fromEntries(Array.from({ length: 17 }, (_, i) => [3 + i, ".OOOOOOOOO"])),
      }),
    };
    const largo = juegoCon("i", preparacion);
    largo.avanzar(3.17);
    expect(largo.fijadas).toBe(1);
    expect(largo.marcador().lineas).toBe(10);
    expect(largo.pieza.fila).toBe(1);
    const cortos = juegoCon("i", preparacion);
    for (let i = 0; i < 63; i++) {
      cortos.avanzar(0.05);
    }
    cortos.avanzar(0.02);
    expect(estado(cortos)).toBe(estado(largo));
  });
});

describe("derrumbe: líneas y puntos", () => {
  /** Una I de pie cae por la columna 6 sobre `n` filas de abajo que solo tienen ese hueco. */
  function conHuecoEnLaColumna6(n: number): Derrumbe {
    const filasDeAbajo: Record<number, string> = {};
    for (let i = 0; i < n; i++) {
      filasDeAbajo[19 - i] = "OOOOOO.OOO";
    }
    const juego = juegoCon("i", { pozo: pozoCon(filasDeAbajo) });
    juego.accion("girar");
    juego.tomarSucesos();
    return juego;
  }

  test.each([
    [1, 10],
    [2, 40],
    [3, 90],
    [4, 160],
  ])("%i fila(s) a la vez suman %i puntos y bajan lo de arriba", (n, puntos) => {
    const juego = conHuecoEnLaColumna6(n);
    juego.accion("soltar");
    expect(juego.marcador()).toEqual({ puntos, lineas: n });
    // De la I quedan sus 4 − n bloques de arriba, que han bajado n filas: sobre el suelo.
    expect(filas(juego, 4, 19)).toEqual([
      ...Array(16 - (4 - n)).fill(VACIA),
      ...Array(4 - n).fill("......I..."),
    ]);
    expect(juego.terminado).toBe(false);
    expect(juego.marca).toBeNull();
  });

  test("los bloques que bajan conservan su color, y las líneas y los puntos se acumulan", () => {
    const juego = juegoCon("i", {
      pozo: pozoCon({ 17: "..Z.......", 18: "T.Z......S", 19: "OOOOOO.OOO" }),
    });
    juego.accion("girar");
    juego.accion("soltar");
    expect(filas(juego, 17, 19)).toEqual(["......I...", "..Z...I...", "T.Z...I..S"]);
    expect(juego.marcador()).toEqual({ puntos: 10, lineas: 1 });
  });

  test("no se borra nada si no hay fila completa", () => {
    const juego = juegoCon("t");
    juego.accion("soltar");
    expect(juego.marcador()).toEqual({ puntos: 0, lineas: 0 });
    expect(bloques(juego)).toBe(8);
  });
});

describe("derrumbe: fin de la partida", () => {
  /** Un bloque en la fila 1: la I (solo ocupa la fila 0) cabe, y cualquier otra forma no. */
  const BLOQUE_EN_LA_SALIDA: PreparacionDeDerrumbe = { pozo: pozoCon({ 1: "....O....." }) };

  test("si la pieza nueva no cabe, termina sin ganar y con marca igual a los puntos (0)", () => {
    const juego = juegoCon("i", BLOQUE_EN_LA_SALIDA);
    expect(juego.terminado).toBe(false);
    expect(juego.marca).toBeNull();
    juego.accion("soltar");
    expect(juego.terminado).toBe(true);
    expect(juego.ganado).toBe(false);
    expect(juego.marca).toBe(0);
    expect(juego.marcador()).toEqual({ puntos: 0, lineas: 0 });
  });

  test("al terminar, la pieza nueva que no cabe no se dibuja sobre el pozo", () => {
    const juego = juegoCon("i", BLOQUE_EN_LA_SALIDA);
    juego.accion("soltar");
    expect(filas(juego, 0, 1)).toEqual(["...IIII...", "....O....."]);
  });

  test("una partida sin preparar acaba al llenarse el pozo, con la marca de sus puntos", () => {
    const juego = new Derrumbe(3);
    for (let i = 0; i < 40 && !juego.terminado; i++) {
      juego.accion("soltar");
    }
    expect(juego.terminado).toBe(true);
    expect(juego.ganado).toBe(false);
    expect(juego.marca).toBe(juego.marcador().puntos);
  });

  test("con puntos hechos, la marca son los puntos", () => {
    // Una I de pie completa las filas 2 y 3 (40 puntos) y luego se amontonan piezas hasta el fin.
    const juego = juegoCon("i", {
      pozo: pozoCon({
        2: "OOOOOO.OOO",
        3: "OOOOOO.OOO",
        ...Object.fromEntries(Array.from({ length: 16 }, (_, i) => [4 + i, ".OOOOOOOOO"])),
      }),
    });
    juego.accion("girar");
    juego.accion("soltar");
    expect(juego.marcador()).toEqual({ puntos: 40, lineas: 2 });
    expect(juego.terminado).toBe(false);
    for (let i = 0; i < 40 && !juego.terminado; i++) {
      juego.accion("soltar");
    }
    expect(juego.terminado).toBe(true);
    expect(juego.marca).toBe(40);
    expect(juego.marcador().puntos).toBe(40);
  });

  test("tras terminar, accion y avanzar no cambian nada ni dan sucesos", () => {
    const juego = juegoCon("i", BLOQUE_EN_LA_SALIDA);
    juego.accion("soltar");
    juego.tomarSucesos();
    const antes = estado(juego);
    for (const accion of ["izquierda", "derecha", "abajo", "girar", "soltar", "arriba"] as const) {
      juego.accion(accion);
    }
    juego.avanzar(100);
    expect(estado(juego)).toBe(antes);
    expect(juego.tomarSucesos()).toEqual([]);
  });

  test("un pozo preparado en que la primera pieza no cabe empieza terminado", () => {
    const juego = juegoCon("t", { pozo: pozoCon({ 1: "...O......" }) });
    expect(juego.terminado).toBe(true);
    expect(juego.marca).toBe(0);
  });
});

describe("derrumbe: sucesos", () => {
  test("girar da «girar» solo si de verdad gira, también la O", () => {
    const juego = juegoCon("o");
    juego.accion("girar");
    expect(juego.tomarSucesos()).toEqual([{ tipo: "girar" }]);
    expect(juego.tomarSucesos()).toEqual([]);
  });

  test("mover y bajar no dan sucesos", () => {
    const juego = juegoCon("t");
    for (const accion of ["izquierda", "derecha", "abajo"] as const) {
      juego.accion(accion);
    }
    juego.avanzar(0.8);
    expect(juego.tomarSucesos()).toEqual([]);
  });

  test("fijar da «fijar», por soltar o por la caída automática", () => {
    const juego = juegoCon("t");
    juego.accion("soltar");
    expect(juego.tomarSucesos()).toEqual([{ tipo: "fijar" }]);
    repetir(juego, "abajo", 30);
    juego.avanzar(0.8);
    expect(juego.tomarSucesos()).toEqual([{ tipo: "fijar" }]);
  });

  test("una línea completa da «fijar» y «linea» con el número de filas", () => {
    for (const n of [1, 2, 3, 4]) {
      const filasDeAbajo: Record<number, string> = {};
      for (let i = 0; i < n; i++) {
        filasDeAbajo[19 - i] = "OOOOOO.OOO";
      }
      const juego = juegoCon("i", { pozo: pozoCon(filasDeAbajo) });
      juego.accion("girar");
      juego.tomarSucesos();
      juego.accion("soltar");
      expect(juego.tomarSucesos(), `${n} filas`).toEqual([
        { tipo: "fijar" },
        { tipo: "linea", cantidad: n },
      ]);
    }
  });

  test("el fin da «fijar» y «fin», y una sola vez", () => {
    const juego = juegoCon("i", { pozo: pozoCon({ 1: "....O....." }) });
    juego.accion("soltar");
    expect(juego.tomarSucesos()).toEqual([{ tipo: "fijar" }, { tipo: "fin" }]);
    juego.avanzar(10);
    juego.accion("soltar");
    expect(juego.tomarSucesos()).toEqual([]);
  });
});

describe("derrumbe: el marcador y la preparación", () => {
  test("el marcador da puntos y líneas, y empieza en 0 y 0", () => {
    expect(new Derrumbe(1).marcador()).toEqual({ puntos: 0, lineas: 0 });
    expect(new Derrumbe(1, { lineas: 12 }).marcador()).toEqual({ puntos: 0, lineas: 12 });
  });

  test("un pozo o unas líneas mal preparados dan un RangeError", () => {
    expect(() => new Derrumbe(1, { pozo: Array(21).fill(VACIA) })).toThrow(RangeError);
    expect(() => new Derrumbe(1, { pozo: ["........."] })).toThrow(RangeError);
    expect(() => new Derrumbe(1, { pozo: ["...........", VACIA] })).toThrow(RangeError);
    expect(() => new Derrumbe(1, { pozo: ["....x....."] })).toThrow(RangeError);
    expect(() => new Derrumbe(1, { pozo: ["OOOOOOOOOO"] })).toThrow(/completa/);
    expect(() => new Derrumbe(1, { lineas: -1 })).toThrow(RangeError);
    expect(() => new Derrumbe(1, { lineas: 1.5 })).toThrow(RangeError);
  });
});
