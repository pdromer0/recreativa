// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { CATALOGO } from "./catalogo";
import { crearMotor } from "./motor";
import { crearEntornoManual, type EntornoManual } from "./pruebas/entorno";
import { LienzoDePixeles } from "./pruebas/lienzo";
import { montarWeb, ponerVentana } from "./pruebas/montar";
import type { Casilla, Juego, Suceso } from "./reglas/juego";
import { PERIODO, Vibora } from "./reglas/vibora";
import { filasDeAyuda } from "./teclas";

// Víbora dentro de la partida (hito-2.md, «Partida» y «Víbora»): el reloj manual y la lengua, la
// autorrepetición y los sucesos, con las reglas y el dibujo reales y la entrada del catálogo real.

const LENGUA = "#FF3B3B";
const SEMILLA = 41;
const VIBORA = CATALOGO.find((juego) => juego.id === "serpiente");
if (!VIBORA) {
  throw new Error("El catálogo no tiene Víbora");
}

let lienzo: LienzoDePixeles;
let entorno: EntornoManual;

beforeEach(() => {
  lienzo = new LienzoDePixeles();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => lienzo.contexto);
  ponerVentana(1024, 768);
  entorno = crearEntornoManual({ semilla: SEMILLA });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function pulsar(key: string) {
  fireEvent.keyDown(document.body, { key });
}

function fotograma() {
  act(() => entorno.provocar());
}

/** Cuántos píxeles de lengua se ven en el lienzo. */
function lengua(): number {
  return lienzo.pixelesDeColor(LENGUA).length;
}

function estado(): string {
  const partida = screen.getByTestId("partida");
  const encima = partida.getAttribute("data-encima");
  return `${partida.getAttribute("data-estado")}${encima ? `:${encima}` : ""}`;
}

describe("vibora: en la página de juego", () => {
  test("la ruta /juego/serpiente abre una partida en marcha con la marquesina «Víbora»", () => {
    montarWeb({ catalogo: CATALOGO, ruta: "/juego/serpiente", entorno });
    expect(estado()).toBe("en-marcha");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Víbora");
    fotograma();
    // Se ve su marcador y su tablero en el lienzo.
    expect(lienzo.textos.at(-1)?.texto).toBe("000000");
    expect(lienzo.pixel(40, 48)).not.toBeNull();
  });

  test("la ayuda no tiene teclas propias y lista las comunes", () => {
    const { comunes, propias } = filasDeAyuda(VIBORA);
    expect(propias).toEqual([]);
    expect(comunes.flatMap((fila) => fila.teclas)).toEqual([
      "←",
      "→",
      "↑",
      "↓",
      "P",
      "R",
      "Esc",
      "?",
      "V",
    ]);
  });

  test("la lengua aparece y desaparece cada 0,5 s de partida, con el reloj manual", () => {
    montarWeb({ catalogo: CATALOGO, ruta: "/juego/serpiente", entorno });
    fotograma();
    expect(lengua()).toBe(0);
    entorno.mover(0.4);
    fotograma();
    expect(lengua()).toBe(0);
    entorno.mover(0.2);
    fotograma();
    expect(lengua(), "a los 0,6 s").toBeGreaterThan(0);
    entorno.mover(0.5);
    fotograma();
    expect(lengua(), "a los 1,1 s").toBe(0);
    entorno.mover(0.5);
    fotograma();
    expect(lengua(), "a los 1,6 s").toBeGreaterThan(0);
  });

  test("con la partida detenida la lengua no cambia: el tiempo detenido no cuenta", () => {
    montarWeb({ catalogo: CATALOGO, ruta: "/juego/serpiente", entorno });
    fotograma();
    entorno.mover(0.6);
    fotograma();
    expect(lengua()).toBeGreaterThan(0);
    expect(lienzo.pixel(40, 48)).not.toBeNull();
    pulsar("p");
    expect(estado()).toBe("detenida:pausa");
    // Detenida, el lienzo está tapado: no se ve nada del juego, pase el tiempo que pase.
    entorno.mover(0.5);
    fotograma();
    expect(lengua()).toBe(0);
    expect(lienzo.pixel(40, 48)).toBeNull();
    // Al reanudar, sigue en 0,6 s de partida (si hubiera contado, serían 1,1 y no se vería).
    pulsar("p");
    expect(estado()).toBe("en-marcha");
    fotograma();
    expect(lengua()).toBeGreaterThan(0);
    entorno.mover(0.4);
    fotograma();
    expect(lengua(), "a 1,0 s de partida").toBe(0);
  });
});

/** Una partida de Víbora en su motor, con el reloj a mano y los sucesos apuntados. */
function crearPartida(semilla = SEMILLA) {
  let ahora = 0;
  const sucesos: Suceso[] = [];
  const marcas: number[] = [];
  const motor = crearMotor({
    entrada: VIBORA as NonNullable<typeof VIBORA>,
    reloj: () => ahora,
    semillas: { siguiente: () => semilla },
    pequena: false,
    alSalir: () => {},
    guardarMarca: async (marca) => {
      marcas.push(marca);
      return 1;
    },
    alSuceso: (suceso) => sucesos.push(suceso),
  });
  return {
    motor,
    sucesos,
    marcas,
    mover: (segundos: number) => {
      ahora += segundos;
    },
  };
}

function cabeza(juego: Juego): Casilla {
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

describe("vibora: las flechas y los sucesos en el motor", () => {
  test("la autorrepetición de las flechas no llega a Víbora; la pulsación sí", () => {
    const { motor, mover } = crearPartida();
    expect(VIBORA.ignoraRepeticion).toBe(true);
    // Una flecha que repite (`repeat`) no gira la serpiente.
    motor.pulsar("ArrowUp", true);
    mover(PERIODO);
    motor.fotograma();
    expect(cabeza(motor.juego())).toEqual({ fila: 9, columna: 16 });
    // La misma flecha sin repetir, sí.
    motor.pulsar("ArrowUp", false);
    mover(PERIODO);
    motor.fotograma();
    expect(cabeza(motor.juego())).toEqual({ fila: 8, columna: 16 });
    // Y mantenida: las repeticiones siguientes no añaden nada.
    motor.pulsar("ArrowLeft", true);
    mover(PERIODO);
    motor.fotograma();
    expect(cabeza(motor.juego())).toEqual({ fila: 7, columna: 16 });
  });

  test("comer y el fin dan sus sucesos, y la marca se guarda", async () => {
    // La comida en la fila de la salida, delante de la cabeza.
    let semilla = 0;
    while (semilla < 5000) {
      const juego = new Vibora(semilla);
      const escena = juego.escena();
      const fila = escena.tipo === "cuadricula" ? escena.cuadricula[9] : undefined;
      const columna = fila?.indexOf("comida") ?? -1;
      if (columna > 16 && columna < 28) {
        break;
      }
      semilla += 1;
    }
    const { motor, sucesos, marcas, mover } = crearPartida(semilla);
    const distancia = (() => {
      const escena = motor.juego().escena();
      return escena.tipo === "cuadricula" ? (escena.cuadricula[9]?.indexOf("comida") ?? 0) - 15 : 0;
    })();
    mover(PERIODO * distancia);
    motor.fotograma();
    expect(sucesos).toEqual([{ tipo: "comer" }]);
    expect(motor.estado().tipo).toBe("en-marcha");
    // Hacia arriba hasta la pared: el fin, y su marca (1 o más puntos) se guarda.
    motor.pulsar("ArrowUp", false);
    mover(PERIODO * 20);
    motor.fotograma();
    expect(sucesos.at(-1)).toEqual({ tipo: "fin" });
    expect(sucesos.filter((suceso) => suceso.tipo === "fin")).toHaveLength(1);
    expect(motor.estado().tipo).toBe("terminada");
    const marca = motor.juego().marca;
    expect(marca).toBeGreaterThanOrEqual(1);
    expect(marcas).toEqual([marca]);
  });
});
