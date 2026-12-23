import { describe, expect, test } from "vitest";
import type { Accion, Casilla, Direccion, Juego } from "./juego";
import { crearVibora, PERIODO, Vibora } from "./vibora";

// Las reglas de Víbora: los criterios de reglas de T-05 de `hito-1.tareas.yaml` (hito-2.md, «Juegos»),
// con la semilla que diga cada test. Lo que depende del azar se lee de la escena, sin usar el código
// que se prueba para calcularlo.

const SALIDA: Casilla = { fila: 9, columna: 15 };
const DIRECCIONES = ["arriba", "abajo", "izquierda", "derecha"] as const;
const OPUESTA: Record<Direccion, Direccion> = {
  arriba: "abajo",
  abajo: "arriba",
  izquierda: "derecha",
  derecha: "izquierda",
};
const MOVIMIENTO: Record<Direccion, Casilla> = {
  arriba: { fila: -1, columna: 0 },
  abajo: { fila: 1, columna: 0 },
  izquierda: { fila: 0, columna: -1 },
  derecha: { fila: 0, columna: 1 },
};

function cuadricula(juego: Juego): readonly (readonly string[])[] {
  const escena = juego.escena();
  if (escena.tipo !== "cuadricula") {
    throw new Error("Víbora tiene que dar una escena de cuadrícula");
  }
  return escena.cuadricula;
}

/** Las casillas cuya celda cumple el predicado, de arriba abajo y de izquierda a derecha. */
function casillas(juego: Juego, cumple: (celda: string) => boolean): Casilla[] {
  return cuadricula(juego).flatMap((fila, f) =>
    fila.flatMap((celda, c) => (cumple(celda) ? [{ fila: f, columna: c }] : [])),
  );
}

function cabeza(juego: Juego): Casilla {
  const [unica, ...otras] = casillas(juego, (celda) => celda.startsWith("cabeza-"));
  expect(otras).toEqual([]);
  if (!unica) {
    throw new Error("No hay cabeza");
  }
  return unica;
}

function comida(juego: Juego): Casilla | null {
  const encontradas = casillas(juego, (celda) => celda === "comida");
  expect(encontradas.length).toBeLessThanOrEqual(1);
  return encontradas[0] ?? null;
}

/** Cuántas casillas ocupa la serpiente. */
function largo(juego: Juego): number {
  return casillas(juego, (celda) => celda === "cuerpo" || celda.startsWith("cabeza-")).length;
}

function mismaCasilla(a: Casilla | null, b: Casilla | null): boolean {
  return a !== null && b !== null && a.fila === b.fila && a.columna === b.columna;
}

function sumar(casilla: Casilla, direccion: Direccion, veces = 1): Casilla {
  const { fila, columna } = MOVIMIENTO[direccion];
  return { fila: casilla.fila + fila * veces, columna: casilla.columna + columna * veces };
}

/** La primera semilla desde 0 cuya partida, al empezar, cumple la condición. */
function semillaCon(cumple: (juego: Vibora) => boolean): number {
  for (let semilla = 0; semilla < 5000; semilla++) {
    if (cumple(new Vibora(semilla))) {
      return semilla;
    }
  }
  throw new Error("Ninguna semilla cumple la condición");
}

function puntos(juego: Juego): number {
  return juego.marcador().puntos ?? 0;
}

/**
 * Juega pasos de uno en uno hacia la comida (por el camino más corto que no pisa el cuerpo) hasta
 * tener esos puntos. La partida no puede terminar por el camino.
 */
function comerHasta(juego: Vibora, quiero: number): void {
  const clave = (c: Casilla) => `${c.fila},${c.columna}`;
  for (let paso = 0; paso < 3000; paso++) {
    if (puntos(juego) >= quiero) {
      return;
    }
    expect(juego.terminado).toBe(false);
    const rejilla = cuadricula(juego);
    const origen = cabeza(juego);
    const destino = comida(juego);
    if (!destino) {
      throw new Error("No hay comida");
    }
    // Búsqueda en anchura desde la cabeza: cada casilla recuerda la primera dirección del camino.
    const primera = new Map<string, Direccion>();
    const cola: Casilla[] = [origen];
    let elegida: Direccion | null = null;
    while (cola.length > 0 && elegida === null) {
      const actual = cola.shift() as Casilla;
      for (const dir of DIRECCIONES) {
        const siguiente = sumar(actual, dir);
        const celda = rejilla[siguiente.fila]?.[siguiente.columna];
        if (celda === undefined || celda === "cuerpo" || primera.has(clave(siguiente))) {
          continue;
        }
        if (mismaCasilla(siguiente, origen)) {
          continue;
        }
        const inicio = mismaCasilla(actual, origen)
          ? dir
          : (primera.get(clave(actual)) as Direccion);
        primera.set(clave(siguiente), inicio);
        if (mismaCasilla(siguiente, destino)) {
          elegida = inicio;
          break;
        }
        cola.push(siguiente);
      }
    }
    if (elegida === null) {
      throw new Error("No hay camino hasta la comida");
    }
    juego.accion(elegida);
    juego.avanzar(PERIODO);
  }
  throw new Error("No se ha llegado a los puntos pedidos");
}

describe("vibora: el tablero y la salida", () => {
  test("el tablero es de 18 filas de 30 casillas y la serpiente de 3 sale al centro hacia la derecha", () => {
    const juego = new Vibora(41);
    const rejilla = cuadricula(juego);
    expect(rejilla.length).toBe(18);
    for (const fila of rejilla) {
      expect(fila.length).toBe(30);
    }
    expect(cabeza(juego)).toEqual(SALIDA);
    expect(rejilla[9]?.[15]).toBe("cabeza-derecha");
    expect(rejilla[9]?.[14]).toBe("cuerpo");
    expect(rejilla[9]?.[13]).toBe("cuerpo");
    expect(largo(juego)).toBe(3);
    expect(juego.marcador()).toEqual({ puntos: 0 });
    expect(juego.terminado).toBe(false);
    expect(juego.ganado).toBe(false);
    expect(juego.marca).toBeNull();
    expect(juego.tomarSucesos()).toEqual([]);
  });

  test("no tiene cursor ni pieza siguiente", () => {
    const escena = new Vibora(41).escena();
    expect(escena.tipo).toBe("cuadricula");
    if (escena.tipo === "cuadricula") {
      expect(escena.cursor).toBeNull();
      expect(escena.siguiente).toBeNull();
    }
  });

  test("un tablero demasiado pequeño no se crea", () => {
    expect(() => new Vibora(1, 3, 2)).toThrow(RangeError);
    expect(() => new Vibora(1, 4, 0)).toThrow(RangeError);
    expect(() => new Vibora(1, 4.5, 3)).toThrow(RangeError);
    expect(() => new Vibora(1, 6, Number.NaN)).toThrow(RangeError);
  });

  test("crearVibora crea una partida del tamaño de la web", () => {
    const juego = crearVibora(7);
    expect(juego).toBeInstanceOf(Vibora);
    expect(cuadricula(juego).length).toBe(18);
  });
});

describe("vibora: el tiempo", () => {
  /** Cuántas casillas se ha movido la cabeza hacia la derecha desde la salida. */
  function pasosDados(juego: Juego): number {
    return cabeza(juego).columna - SALIDA.columna;
  }

  test.each([
    ["0,125 s dan 1 paso", [0.125], 1],
    ["0,1 s y 0,05 s dan 1", [0.1, 0.05], 1],
    ["0,5 s dan 4", [0.5], 4],
    ["0,124 s no dan ninguno", [0.124], 0],
    ["cinco veces 0,025 s dan 1 (con la tolerancia)", [0.025, 0.025, 0.025, 0.025, 0.025], 1],
    ["0 y un tiempo negativo no hacen nada", [0, -1], 0],
    ["0,3 s dan 2 y sobran 0,05", [0.3], 2],
    ["0,3 s y luego 0,075 s dan 3", [0.3, 0.075], 3],
  ] as const)("%s", (_nombre, avances, esperados) => {
    const juego = new Vibora(41);
    for (const segundos of avances) {
      juego.avanzar(segundos);
    }
    expect(pasosDados(juego)).toBe(esperados);
  });

  test("el mismo tiempo en trozos distintos deja el mismo estado", () => {
    const largo1 = new Vibora(41);
    const trozos = new Vibora(41);
    largo1.avanzar(1);
    for (let i = 0; i < 8; i++) {
      trozos.avanzar(0.125);
    }
    expect(trozos.escena()).toEqual(largo1.escena());
    expect(trozos.marcador()).toEqual(largo1.marcador());
  });
});

describe("vibora: la comida", () => {
  test("sale en una casilla libre, nunca sobre la serpiente, con 200 semillas", () => {
    for (let semilla = 0; semilla < 200; semilla++) {
      const juego = new Vibora(semilla);
      const sitio = comida(juego);
      expect(sitio, `semilla ${semilla}`).not.toBeNull();
      const serpiente = casillas(
        juego,
        (celda) => celda === "cuerpo" || celda.startsWith("cabeza-"),
      );
      expect(serpiente.some((otra) => mismaCasilla(otra, sitio))).toBe(false);
    }
  });

  test("la misma semilla da la misma posición y las semillas distintas dan varias", () => {
    const posiciones = new Set<string>();
    for (let semilla = 0; semilla < 200; semilla++) {
      const una = comida(new Vibora(semilla));
      const otra = comida(new Vibora(semilla));
      expect(otra).toEqual(una);
      posiciones.add(`${una?.fila},${una?.columna}`);
    }
    // Con 507 casillas libres, 200 semillas no caen todas en el mismo sitio ni en unos pocos.
    expect(posiciones.size).toBeGreaterThan(100);
  });

  test("la misma semilla y las mismas llamadas dan la misma partida", () => {
    const uno = new Vibora(99);
    const otro = new Vibora(99);
    comerHasta(uno, 3);
    comerHasta(otro, 3);
    expect(otro.escena()).toEqual(uno.escena());
  });
});

describe("vibora: comer", () => {
  test("suma 1 punto, crece 1 casilla y sale comida nueva", () => {
    // La comida en la fila de la salida, a la derecha: a `distancia` pasos de la cabeza.
    const semilla = semillaCon((juego) => {
      const sitio = comida(juego);
      return sitio !== null && sitio.fila === 9 && sitio.columna > 16 && sitio.columna < 28;
    });
    const juego = new Vibora(semilla);
    const primera = comida(juego) as Casilla;
    const distancia = primera.columna - SALIDA.columna;
    juego.avanzar(PERIODO * (distancia - 1));
    expect(juego.marcador()).toEqual({ puntos: 0 });
    expect(largo(juego)).toBe(3);
    juego.tomarSucesos();
    juego.avanzar(PERIODO);
    expect(juego.marcador()).toEqual({ puntos: 1 });
    expect(largo(juego)).toBe(4);
    expect(cabeza(juego)).toEqual(primera);
    const nueva = comida(juego);
    expect(nueva).not.toBeNull();
    expect(mismaCasilla(nueva, primera)).toBe(false);
    expect(juego.tomarSucesos()).toEqual([{ tipo: "comer" }]);
    expect(juego.tomarSucesos()).toEqual([]);
    // Sigue en marcha y aún sin marca.
    expect(juego.terminado).toBe(false);
    expect(juego.marca).toBeNull();
  });

  test("tres comidas dan 3 puntos y 6 casillas", () => {
    const juego = new Vibora(5);
    comerHasta(juego, 3);
    expect(juego.marcador()).toEqual({ puntos: 3 });
    expect(largo(juego)).toBe(6);
  });
});

describe("vibora: las flechas", () => {
  test("la que repite la dirección y la opuesta se ignoran sin gastar el giro", () => {
    const juego = new Vibora(41);
    juego.accion("derecha");
    juego.accion("izquierda");
    juego.accion("arriba");
    juego.avanzar(PERIODO);
    expect(cabeza(juego)).toEqual({ fila: 8, columna: 15 });
  });

  test("antes de un paso queda pendiente solo la primera flecha válida", () => {
    const juego = new Vibora(41);
    juego.accion("arriba");
    juego.accion("abajo");
    juego.avanzar(PERIODO);
    expect(cabeza(juego)).toEqual({ fila: 8, columna: 15 });
    // Y con otra flecha antes del mismo paso, también manda la primera.
    const otro = new Vibora(41);
    otro.accion("abajo");
    otro.accion("arriba");
    otro.avanzar(PERIODO);
    expect(cabeza(otro)).toEqual({ fila: 10, columna: 15 });
  });

  test("avanzando a la derecha, derecha y luego arriba la hacen subir", () => {
    const juego = new Vibora(41);
    juego.accion("derecha");
    juego.accion("arriba");
    juego.avanzar(PERIODO);
    expect(cabeza(juego)).toEqual({ fila: 8, columna: 15 });
  });

  test("tras el paso, el giro queda gastado y vuelve a valer otra flecha", () => {
    const juego = new Vibora(41);
    juego.accion("arriba");
    juego.avanzar(PERIODO);
    // Ahora sube: la opuesta (abajo) se ignora y la izquierda vale.
    juego.accion("abajo");
    juego.accion("izquierda");
    juego.avanzar(PERIODO);
    expect(cabeza(juego)).toEqual({ fila: 8, columna: 14 });
    expect(cuadricula(juego)[8]?.[14]).toBe("cabeza-izquierda");
  });

  test("las demás acciones no hacen nada", () => {
    const juego = new Vibora(41);
    for (const accion of ["descubrir", "marcar", "girar", "soltar", "disparar"] as const) {
      juego.accion(accion);
    }
    // Ni una cadena heredada de los objetos (`constructor`) se toma por una dirección.
    juego.accion("constructor" as unknown as Accion);
    juego.avanzar(PERIODO);
    expect(cabeza(juego)).toEqual({ fila: 9, columna: 16 });
  });

  test.each([
    ["arriba", { fila: 8, columna: 15 }],
    ["abajo", { fila: 10, columna: 15 }],
  ] as const)("%s y un paso dejan la cabeza en %o", (direccion, esperada) => {
    const juego = new Vibora(41);
    juego.accion(direccion);
    juego.avanzar(PERIODO);
    expect(cabeza(juego)).toEqual(esperada);
    expect(cuadricula(juego)[esperada.fila]?.[esperada.columna]).toBe(`cabeza-${direccion}`);
  });
});

describe("vibora: los choques", () => {
  test("con la pared termina sin ganar y la marca son los puntos", () => {
    // Sin comida en el camino: la fila de la salida, a la derecha, está libre de comida.
    const semilla = semillaCon((juego) => comida(juego)?.fila !== 9);
    const juego = new Vibora(semilla);
    // Desde la columna 15 hay 14 casillas más hasta la pared: el paso 15 choca.
    juego.avanzar(PERIODO * 14);
    expect(juego.terminado).toBe(false);
    expect(cabeza(juego)).toEqual({ fila: 9, columna: 29 });
    juego.tomarSucesos();
    juego.avanzar(PERIODO);
    expect(juego.terminado).toBe(true);
    expect(juego.ganado).toBe(false);
    expect(juego.marca).toBe(0);
    expect(cabeza(juego)).toEqual({ fila: 9, columna: 29 });
    expect(juego.tomarSucesos()).toEqual([{ tipo: "fin" }]);
  });

  test("con la pared de arriba y la de abajo también", () => {
    for (const [direccion, pasos] of [
      ["arriba", 9],
      ["abajo", 8],
    ] as const) {
      const juego = new Vibora(41);
      juego.accion(direccion);
      // Hasta la última fila posible, sin chocar.
      juego.avanzar(PERIODO * pasos);
      expect(juego.terminado, direccion).toBe(false);
      juego.avanzar(PERIODO);
      expect(juego.terminado, direccion).toBe(true);
      expect(juego.ganado, direccion).toBe(false);
    }
  });

  test("consigo misma termina; la casilla que deja la cola cuenta como libre si no come", () => {
    // Con 4 casillas, el giro en U (de lado, atrás, al otro lado) cae justo en la cola, que ya se
    // ha ido: sigue. Con 5, cae sobre el cuerpo: termina y la cabeza se queda donde estaba.
    for (const [comidas, termina] of [
      [1, false],
      [2, true],
    ] as const) {
      const juego = new Vibora(41);
      comerHasta(juego, comidas);
      expect(largo(juego)).toBe(3 + comidas);
      const inicio = cabeza(juego);
      const direccion = DIRECCIONES.find(
        (dir) => cuadricula(juego)[inicio.fila]?.[inicio.columna] === `cabeza-${dir}`,
      );
      if (!direccion) {
        throw new Error("La cabeza no mira a ningún lado");
      }
      const sitio = comida(juego);
      // Un lado con sitio para el giro y sin comida en el camino (comer cambiaría el largo).
      const lado = DIRECCIONES.find((dir) => {
        if (dir === direccion || dir === OPUESTA[direccion]) {
          return false;
        }
        const uno = sumar(inicio, dir);
        const dos = sumar(uno, OPUESTA[direccion]);
        return [uno, dos].every(
          (c) =>
            c.fila >= 0 &&
            c.fila < 18 &&
            c.columna >= 0 &&
            c.columna < 30 &&
            !mismaCasilla(c, sitio),
        );
      });
      if (!lado) {
        throw new Error("No hay sitio para el giro en U");
      }
      const tras = sumar(inicio, OPUESTA[direccion]);
      for (const giro of [lado, OPUESTA[direccion], OPUESTA[lado]] as const) {
        juego.accion(giro);
        juego.avanzar(PERIODO);
      }
      expect(juego.terminado, `${comidas} comidas`).toBe(termina);
      expect(juego.ganado).toBe(false);
      if (termina) {
        // Choca al tercer paso: la cabeza se queda en la casilla del paso anterior.
        expect(cabeza(juego)).toEqual(sumar(sumar(inicio, lado), OPUESTA[direccion]));
        expect(juego.marca).toBe(comidas);
      } else {
        // Entra en la casilla de su cola, que ya la dejó.
        expect(cabeza(juego)).toEqual(tras);
        expect(largo(juego)).toBe(4);
      }
    }
  });
});

describe("vibora: el tablero lleno", () => {
  // La vuelta de un tablero de 4 × 2 sin soltarse: derecha, arriba, tres a la izquierda, abajo y dos
  // a la derecha, que acaba en la salida. La serpiente recorre todas sus casillas.
  const VUELTA = [
    "derecha",
    "arriba",
    "izquierda",
    "izquierda",
    "izquierda",
    "abajo",
    "derecha",
    "derecha",
  ] as const;

  test("si al comer no queda ninguna casilla libre, gana", () => {
    for (const semilla of [0, 1, 2, 41, 99]) {
      const juego = new Vibora(semilla, 4, 2);
      expect(cabeza(juego)).toEqual({ fila: 1, columna: 2 });
      expect(casillas(juego, (celda) => celda === "cuerpo")).toEqual([
        { fila: 1, columna: 0 },
        { fila: 1, columna: 1 },
      ]);
      // Hay 8 casillas y 3 son de la serpiente: 5 comidas la llenan.
      for (let paso = 0; paso < 200 && !juego.terminado; paso++) {
        juego.accion(VUELTA[paso % VUELTA.length] as Direccion);
        juego.avanzar(PERIODO);
      }
      expect(juego.terminado, `semilla ${semilla}`).toBe(true);
      expect(juego.ganado, `semilla ${semilla}`).toBe(true);
      expect(juego.marca).toBe(5);
      expect(juego.marcador()).toEqual({ puntos: 5 });
      expect(largo(juego)).toBe(8);
      expect(comida(juego)).toBeNull();
      const sucesos = juego.tomarSucesos().map((suceso) => suceso.tipo);
      expect(sucesos).toEqual(["comer", "comer", "comer", "comer", "comer", "fin"]);
    }
  });
});

describe("vibora: tras terminar", () => {
  test("accion y avanzar no cambian nada", () => {
    const juego = new Vibora(41);
    juego.accion("arriba");
    juego.avanzar(PERIODO * 20);
    expect(juego.terminado).toBe(true);
    juego.tomarSucesos();
    const escena = JSON.stringify(juego.escena());
    const marcador = JSON.stringify(juego.marcador());
    const tiempo = juego.tiempo;
    const lengua = juego.lengua;
    juego.accion("derecha");
    juego.avanzar(5);
    expect(JSON.stringify(juego.escena())).toBe(escena);
    expect(JSON.stringify(juego.marcador())).toBe(marcador);
    expect(juego.tiempo).toBe(tiempo);
    expect(juego.lengua).toBe(lengua);
    expect(juego.tomarSucesos()).toEqual([]);
    expect(juego.marca).toBe(puntos(juego));
  });

  test("el fin se avisa una sola vez", () => {
    const juego = new Vibora(41);
    juego.accion("arriba");
    juego.avanzar(PERIODO * 10);
    juego.avanzar(PERIODO * 10);
    expect(juego.tomarSucesos().filter((suceso) => suceso.tipo === "fin")).toHaveLength(1);
  });

  test("un avance largo se para en el choque", () => {
    const juego = new Vibora(41);
    juego.accion("arriba");
    juego.avanzar(100);
    expect(juego.terminado).toBe(true);
    expect(cabeza(juego)).toEqual({ fila: 0, columna: 15 });
  });
});

describe("vibora: la lengua", () => {
  test("aparece y desaparece cada 0,5 s de partida, empezando oculta", () => {
    const juego = new Vibora(41);
    expect(juego.lengua).toBe(false);
    juego.avanzar(0.49);
    expect(juego.lengua).toBe(false);
    juego.avanzar(0.01);
    expect(juego.tiempo).toBeCloseTo(0.5, 9);
    expect(juego.lengua).toBe(true);
    juego.avanzar(0.49);
    expect(juego.lengua).toBe(true);
    juego.avanzar(0.01);
    expect(juego.lengua).toBe(false);
    juego.avanzar(0.5);
    expect(juego.lengua).toBe(true);
  });

  test("solo corre con el tiempo que recibe", () => {
    const juego = new Vibora(41);
    juego.avanzar(0.6);
    const antes = juego.lengua;
    expect(antes).toBe(true);
    // Nada recibido: nada cambia, pase lo que pase fuera.
    expect(juego.lengua).toBe(antes);
    expect(juego.tiempo).toBeCloseTo(0.6, 9);
  });
});
