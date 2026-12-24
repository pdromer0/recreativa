// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { buscarJuego, CATALOGO, type JuegoDelCatalogo } from "./catalogo";
import { TEXTO_FIN, TEXTO_GANADA } from "./fin";
import { crearMotor } from "./motor";
import { crearEntornoManual, type EntornoManual } from "./pruebas/entorno";
import { LienzoDePixeles } from "./pruebas/lienzo";
import { montarWeb, ponerVentana } from "./pruebas/montar";
import { Desminado } from "./reglas/desminado";
import type { Casilla, Suceso } from "./reglas/juego";

// Desminado dentro de la partida (hito-2.md, «Partida» y «Desminado»): el teclado, el ratón con los
// dos botones, el clic derecho sin menú del navegador, los clics que no hacen nada y el fin, con las
// reglas y el dibujo reales y la entrada del catálogo real (solo `crear` lleva un registro y, cuando
// el test lo pide, unas minas conocidas).

const SEMILLA = 41;
const REAL = buscarJuego(CATALOGO, "buscaminas") as JuegoDelCatalogo;

/** Las minas conocidas: las 40 primeras casillas (las filas 0 y 1 y la mitad de la 2). */
const MINAS_ARRIBA: Casilla[] = Array.from({ length: 40 }, (_, i) => ({
  fila: Math.floor(i / 16),
  columna: i % 16,
}));

/** Las partidas creadas, en orden; la última es la de la partida actual. */
const creados: Desminado[] = [];

/** El catálogo con Desminado, que apunta cada partida creada y puede llevar minas conocidas. */
function catalogoCon(minas?: readonly Casilla[]): readonly JuegoDelCatalogo[] {
  return [
    {
      ...REAL,
      crear: (semilla) => {
        const juego = new Desminado(semilla, minas);
        creados.push(juego);
        return juego;
      },
    },
  ];
}

let lienzo: LienzoDePixeles;
let entorno: EntornoManual;
let guardar: ReturnType<typeof vi.fn<(juego: string, marca: number) => Promise<number | null>>>;

beforeEach(() => {
  creados.length = 0;
  lienzo = new LienzoDePixeles();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => lienzo.contexto);
  // La capa del juego, a 640 × 480: cada píxel del lienzo son 2 × 2 de la pantalla.
  vi.spyOn(HTMLCanvasElement.prototype, "getBoundingClientRect").mockReturnValue({
    left: 0,
    top: 0,
    right: 640,
    bottom: 480,
    width: 640,
    height: 480,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
  ponerVentana(1024, 768);
  guardar = vi.fn(async () => 1);
  entorno = crearEntornoManual({ semilla: SEMILLA, guardar });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function abrir(minas?: readonly Casilla[]): void {
  montarWeb({ catalogo: catalogoCon(minas), ruta: "/juego/buscaminas", entorno });
}

function juego(): Desminado {
  const ultimo = creados.at(-1);
  if (!ultimo) {
    throw new Error("No se ha creado ninguna partida");
  }
  return ultimo;
}

function pulsar(key: string): void {
  fireEvent.keyDown(document.body, { key });
}

function soltar(key: string): void {
  fireEvent.keyUp(document.body, { key });
}

/** Un clic en un punto del lienzo de 320 × 240 (la pantalla es de 640 × 480). */
function clicEn(boton: "izquierdo" | "derecho", x: number, y: number): void {
  fireEvent.mouseDown(screen.getByTestId("partida"), {
    button: boton === "izquierdo" ? 0 : 2,
    clientX: x * 2,
    clientY: y * 2,
  });
}

/** El centro de una casilla, en píxeles del lienzo. */
function centro({ fila, columna }: Casilla): { x: number; y: number } {
  return { x: 16 + columna * 12 + 6, y: 36 + fila * 12 + 6 };
}

function clic(boton: "izquierdo" | "derecho", casilla: Casilla): void {
  const { x, y } = centro(casilla);
  clicEn(boton, x, y);
}

function estado(): string {
  const partida = screen.getByTestId("partida");
  const encima = partida.getAttribute("data-encima");
  return `${partida.getAttribute("data-estado")}${encima ? `:${encima}` : ""}`;
}

function celda(fila: number, columna: number): string {
  const escena = juego().escena();
  return escena.tipo === "cuadricula" ? (escena.cuadricula[fila]?.[columna] ?? "fuera") : "fuera";
}

function cursor(): Casilla | null {
  const escena = juego().escena();
  return escena.tipo === "cuadricula" ? escena.cursor : null;
}

function fotograma(): void {
  act(() => entorno.provocar());
}

/** Lo que dice el marcador: el tiempo y las minas que faltan, de lo último que se pintó. */
function marcador(): [string, string] {
  const textos = lienzo.textos.slice(-4).map((texto) => texto.texto);
  return [textos[2] as string, textos[3] as string];
}

/** Todos los píxeles del tablero, para comparar si algo cambió. */
function huellaDelTablero(): string {
  const colores: (string | null)[] = [];
  for (let y = 36; y < 228; y++) {
    for (let x = 16; x < 208; x++) {
      colores.push(lienzo.pixel(x, y));
    }
  }
  return colores.join("|");
}

describe("desminado: en la página de juego", () => {
  test("la ruta /juego/buscaminas abre una partida en marcha con la marquesina «Desminado» y su marcador", () => {
    abrir();
    expect(estado()).toBe("en-marcha");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Desminado");
    fotograma();
    expect(marcador()).toEqual(["0,0 s", "40"]);
    expect(cursor()).toEqual({ fila: 7, columna: 7 });
    // Se ve el tablero tapado: la casilla de arriba a la izquierda es piedra.
    expect(lienzo.pixel(16, 36)).toBe("#B5D3AE");
  });

  test("las flechas mueven el cursor, Espacio descubre y M pone y quita la bandera", () => {
    abrir();
    pulsar("ArrowLeft");
    pulsar("ArrowUp");
    expect(cursor()).toEqual({ fila: 6, columna: 6 });
    pulsar("m");
    expect(celda(6, 6)).toBe("bandera");
    expect(marcador()[1]).toBe("39");
    pulsar("M");
    expect(celda(6, 6)).toBe("oculta");
    pulsar(" ");
    expect(celda(6, 6)).not.toBe("oculta");
    expect(estado()).toBe("en-marcha");
  });

  test("la autorrepetición llega como pulsación, como en todos los juegos menos Víbora: la de M alterna la bandera y la de las flechas mueve el cursor", () => {
    abrir();
    pulsar("m");
    expect(celda(7, 7)).toBe("bandera");
    // Cada repetición de `M` mantenida es otra alternancia (hito-2.md, «Flechas mantenidas»).
    fireEvent.keyDown(document.body, { key: "m", repeat: true });
    expect(celda(7, 7)).toBe("oculta");
    fireEvent.keyDown(document.body, { key: "m", repeat: true });
    expect(celda(7, 7)).toBe("bandera");
    expect(marcador()[1]).toBe("39");
    // Una flecha mantenida mueve el cursor con cada repetición.
    for (let i = 0; i < 3; i++) {
      fireEvent.keyDown(document.body, { key: "ArrowRight", repeat: true });
    }
    expect(cursor()).toEqual({ fila: 7, columna: 10 });
  });

  test("Espacio enciende el botón rojo y M el amarillo mientras se mantienen", () => {
    abrir();
    const encendido = (color: string) =>
      screen.getByTestId(`boton-${color}`).getAttribute("data-encendido");
    expect([encendido("rojo"), encendido("amarillo"), encendido("azul")]).toEqual([
      "false",
      "false",
      "false",
    ]);
    pulsar(" ");
    expect([encendido("rojo"), encendido("amarillo")]).toEqual(["true", "false"]);
    soltar(" ");
    pulsar("m");
    expect([encendido("rojo"), encendido("amarillo")]).toEqual(["false", "true"]);
    soltar("m");
    expect([encendido("rojo"), encendido("amarillo")]).toEqual(["false", "false"]);
  });

  test("la ayuda dice las teclas propias, el clic izquierdo y el derecho", () => {
    abrir();
    pulsar("?");
    expect(estado()).toBe("detenida:pausa ayuda");
    const ayuda = screen.getByRole("dialog");
    expect(ayuda.textContent).toContain("Ayuda: Desminado");
    expect(ayuda.textContent).toContain("EspacioDescubrir o clic izquierdo");
    expect(ayuda.textContent).toContain("MBandera o clic derecho");
  });

  test("el cronómetro corre desde el primer descubrimiento, con el reloj manual", () => {
    abrir();
    entorno.mover(5);
    fotograma();
    expect(marcador()[0]).toBe("0,0 s");
    pulsar(" ");
    entorno.mover(1.25);
    fotograma();
    expect(marcador()[0]).toBe("1,2 s");
    // Detenida, el tiempo no cuenta.
    pulsar("p");
    entorno.mover(30);
    pulsar("p");
    entorno.mover(0.5);
    fotograma();
    expect(marcador()[0]).toBe("1,7 s");
  });
});

describe("desminado: el ratón", () => {
  test("el clic izquierdo descubre la casilla pulsada y lleva el cursor a ella", () => {
    abrir();
    clic("izquierdo", { fila: 3, columna: 4 });
    expect(cursor()).toEqual({ fila: 3, columna: 4 });
    expect(celda(3, 4)).not.toBe("oculta");
    expect(estado()).toBe("en-marcha");
    // El recuadro del cursor está pintado sobre ella.
    expect(lienzo.pixel(16 + 4 * 12, 36 + 3 * 12)).toBe("#000000");
  });

  test("el clic derecho pone la bandera en la casilla pulsada y otro clic derecho la quita", () => {
    abrir();
    clic("derecho", { fila: 10, columna: 12 });
    expect(cursor()).toEqual({ fila: 10, columna: 12 });
    expect(celda(10, 12)).toBe("bandera");
    expect(marcador()[1]).toBe("39");
    expect(
      lienzo.pixelesDeColor("#E02020", 16 + 12 * 12, 36 + 10 * 12, 12, 12).length,
    ).toBeGreaterThan(10);
    clic("derecho", { fila: 10, columna: 12 });
    expect(celda(10, 12)).toBe("oculta");
    expect(marcador()[1]).toBe("40");
    expect(lienzo.pixelesDeColor("#E02020")).toEqual([]);
  });

  test("el clic derecho no abre el menú del navegador en la pantalla, y en otro juego sí", () => {
    abrir();
    const partida = screen.getByTestId("partida");
    expect(fireEvent.contextMenu(partida)).toBe(false);
    // También sobre lo que se abre encima de la partida.
    pulsar("p");
    expect(fireEvent.contextMenu(screen.getByRole("dialog"))).toBe(false);
    cleanup();
    // Víbora no usa el ratón: su menú contextual no se toca.
    montarWeb({ catalogo: CATALOGO, ruta: "/juego/serpiente", entorno });
    expect(fireEvent.contextMenu(screen.getByTestId("partida"))).toBe(true);
  });

  test("el primer clic está protegido igual que la primera tecla: la casilla y sus vecinas, sin minas", () => {
    const puntos: Casilla[] = [
      { fila: 0, columna: 0 },
      { fila: 0, columna: 15 },
      { fila: 15, columna: 0 },
      { fila: 15, columna: 15 },
      { fila: 0, columna: 8 },
      { fila: 8, columna: 15 },
      { fila: 7, columna: 7 },
    ];
    for (const punto of puntos) {
      for (const como of ["clic", "tecla"] as const) {
        cleanup();
        creados.length = 0;
        abrir();
        if (como === "clic") {
          clic("izquierdo", punto);
        } else {
          juego().apuntar(punto);
          pulsar(" ");
        }
        const donde = `${como} en (${punto.fila}, ${punto.columna})`;
        expect(estado(), donde).toBe("en-marcha");
        expect(juego().minas(), donde).toHaveLength(40);
        // Sin minas alrededor, la casilla es libre y abre a todas sus vecinas.
        expect(celda(punto.fila, punto.columna), donde).toBe("libre");
        for (let f = Math.max(0, punto.fila - 1); f <= Math.min(15, punto.fila + 1); f++) {
          for (let c = Math.max(0, punto.columna - 1); c <= Math.min(15, punto.columna + 1); c++) {
            expect(celda(f, c), `${donde}: (${f}, ${c})`).not.toBe("oculta");
          }
        }
      }
    }
  });

  test("un clic fuera del tablero no hace nada: ni mueve el cursor ni arranca el reloj", () => {
    abrir();
    entorno.mover(2);
    // La banda del marcador, la derecha del tablero, bajo él y las esquinas del lienzo.
    const fuera: [number, number][] = [
      [100, 10],
      [250, 100],
      [100, 232],
      [15.5, 100],
      [208, 100],
      [0, 0],
      [319, 239],
    ];
    for (const [x, y] of fuera) {
      clicEn("izquierdo", x, y);
      clicEn("derecho", x, y);
    }
    expect(cursor()).toEqual({ fila: 7, columna: 7 });
    expect(juego().minas()).toEqual([]);
    expect(juego().marcador()).toEqual({ tiempo: 0, minas: 40 });
    expect(estado()).toBe("en-marcha");
    // Y el reloj no ha empezado: el tiempo que pasa sigue sin contar.
    entorno.mover(3);
    fotograma();
    expect(marcador()[0]).toBe("0,0 s");
  });

  test.each([
    ["la pausa", () => pulsar("p"), "detenida:pausa"],
    ["la ayuda", () => pulsar("?"), "detenida:pausa ayuda"],
    ["la confirmación de reiniciar", () => pulsar("r"), "detenida:confirmar-reiniciar"],
    ["la confirmación de salir", () => pulsar("Escape"), "detenida:confirmar-salir"],
    [
      "el aviso de ventana pequeña",
      () => act(() => ponerVentana(600, 500)),
      "detenida:pausa pequena",
    ],
  ] as const)("con la partida detenida por %s, un clic no hace nada", (_, detener, encima) => {
    abrir();
    detener();
    expect(estado()).toBe(encima);
    for (const { x, y } of [centro({ fila: 3, columna: 4 }), centro({ fila: 9, columna: 9 })]) {
      clicEn("izquierdo", x, y);
      clicEn("derecho", x, y);
    }
    expect(estado()).toBe(encima);
    expect(cursor()).toEqual({ fila: 7, columna: 7 });
    expect(juego().minas()).toEqual([]);
    expect(juego().marcador()).toEqual({ tiempo: 0, minas: 40 });
    expect(celda(3, 4)).toBe("oculta");
    expect(celda(9, 9)).toBe("oculta");
  });
});

describe("desminado: el fin de la partida", () => {
  test("pisar una mina termina la partida: se ven todas las minas, la pisada sobre casilla roja, sin marca y la ventana al lado del tablero", () => {
    abrir(MINAS_ARRIBA);
    clic("izquierdo", { fila: 0, columna: 0 });
    expect(estado()).toBe("terminada");
    expect(juego().terminado).toBe(true);
    expect(juego().ganado).toBe(false);
    expect(screen.getByTestId("partida").getAttribute("data-fin")).toBe("sin-puesto");
    expect(guardar).not.toHaveBeenCalled();
    // La ventana de fin va al lado del tablero (su clase pone el CSS) y no dice ninguna marca.
    const ventana = screen.getByRole("dialog");
    expect(ventana.getAttribute("aria-label")).toBe(TEXTO_FIN);
    expect(ventana.className).toContain("partida-fin-lado");
    expect(ventana.textContent).toContain("Sin marca");
    // El lienzo sigue destapado: las 40 minas, y la pisada sobre rojo.
    expect(lienzo.pixelesDeColor("#1B1B1B").length).toBeGreaterThan(40 * 20);
    expect(lienzo.pixelesDeColor("#E8352C", 16, 36, 12, 12).length).toBeGreaterThan(8);
    expect(lienzo.pixelesDeColor("#E8352C", 16 + 12, 36, 12, 12)).toEqual([]);
  });

  test("tras terminar, un clic izquierdo o derecho no cambia nada", () => {
    abrir(MINAS_ARRIBA);
    clic("izquierdo", { fila: 0, columna: 0 });
    expect(estado()).toBe("terminada");
    const antes = huellaDelTablero();
    const marcadorAntes = JSON.stringify(juego().marcador());
    for (const casilla of [
      { fila: 5, columna: 5 },
      { fila: 15, columna: 15 },
      { fila: 1, columna: 1 },
    ]) {
      clic("izquierdo", casilla);
      clic("derecho", casilla);
    }
    expect(huellaDelTablero()).toBe(antes);
    expect(JSON.stringify(juego().marcador())).toBe(marcadorAntes);
    expect(cursor()).toEqual({ fila: 0, columna: 0 });
    expect(estado()).toBe("terminada");
  });

  test("ganar guarda la marca en décimas hacia abajo y la ventana dice «Partida ganada», el tiempo y el puesto", async () => {
    abrir(MINAS_ARRIBA);
    // Una bandera impide que la primera apertura lo abra todo y se gane al instante.
    clic("derecho", { fila: 15, columna: 15 });
    clic("izquierdo", { fila: 8, columna: 8 });
    expect(estado()).toBe("en-marcha");
    expect(celda(15, 15)).toBe("bandera");
    entorno.mover(1.29);
    // Un clic izquierdo sobre la bandera no la abre; el derecho la quita y entonces sí.
    clic("izquierdo", { fila: 15, columna: 15 });
    expect(celda(15, 15)).toBe("bandera");
    clic("derecho", { fila: 15, columna: 15 });
    expect(celda(15, 15)).toBe("oculta");
    expect(estado()).toBe("en-marcha");
    clic("izquierdo", { fila: 15, columna: 15 });
    expect(estado()).toBe("terminada");
    expect(juego().ganado).toBe(true);
    expect(juego().marca).toBe(12);
    await act(async () => {
      await guardar.mock.results[0]?.value;
    });
    expect(guardar).toHaveBeenCalledExactlyOnceWith("buscaminas", 12);
    const ventana = screen.getByRole("dialog");
    expect(ventana.getAttribute("aria-label")).toBe(TEXTO_GANADA);
    expect(ventana.textContent).toContain("1,2 s");
    expect(ventana.textContent).toContain("Nuevo récord: puesto 1");
    // Ganando también se ven todas las minas, y ninguna casilla roja.
    expect(lienzo.pixelesDeColor("#1B1B1B").length).toBeGreaterThan(40 * 20);
    expect(lienzo.pixelesDeColor("#E8352C")).toEqual([]);
  });
});

/** Una partida de Desminado en su motor, con el reloj a mano y los sucesos apuntados. */
function crearPartida(minas: readonly Casilla[]) {
  let ahora = 0;
  const sucesos: Suceso[] = [];
  const motor = crearMotor({
    entrada: catalogoCon(minas)[0] as JuegoDelCatalogo,
    reloj: () => ahora,
    semillas: { siguiente: () => SEMILLA },
    pequena: false,
    alSalir: () => {},
    guardarMarca: async () => 1,
    alSuceso: (suceso) => sucesos.push(suceso),
  });
  return { motor, sucesos, mover: (segundos: number) => (ahora += segundos) };
}

describe("desminado: los sucesos en el motor", () => {
  test("bandera, descubrir, mina y ganar salen en cuanto pasan, con teclas y con clics", () => {
    const { motor, sucesos } = crearPartida(MINAS_ARRIBA);
    const { x: xa, y: ya } = centro({ fila: 15, columna: 15 });
    const { x: xb, y: yb } = centro({ fila: 8, columna: 8 });
    motor.clic("derecho", xa, ya);
    expect(sucesos).toEqual([{ tipo: "bandera" }]);
    motor.clic("izquierdo", xb, yb);
    expect(sucesos.at(-1)).toEqual({ tipo: "descubrir" });
    motor.clic("derecho", xa, ya);
    motor.pulsar("ArrowLeft", false);
    motor.pulsar("ArrowUp", false);
    motor.pulsar(" ", false);
    expect(sucesos.map((suceso) => suceso.tipo)).toEqual(["bandera", "descubrir", "bandera"]);
    motor.clic("izquierdo", xa, ya);
    expect(sucesos.map((suceso) => suceso.tipo)).toEqual([
      "bandera",
      "descubrir",
      "bandera",
      "descubrir",
      "ganar",
    ]);
    expect(motor.estado().tipo).toBe("terminada");
  });

  test("pisar una mina da «mina» una sola vez", () => {
    const { motor, sucesos } = crearPartida(MINAS_ARRIBA);
    const { x, y } = centro({ fila: 0, columna: 0 });
    motor.clic("izquierdo", x, y);
    motor.clic("izquierdo", x, y);
    motor.clic("derecho", x, y);
    motor.pulsar(" ", false);
    expect(sucesos).toEqual([{ tipo: "mina" }]);
  });
});
