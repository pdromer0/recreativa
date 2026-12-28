// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, expectTypeOf, test, vi } from "vitest";
import { CATALOGO, type JuegoDelCatalogo } from "./catalogo";
import { crearMotor, crearSemillas } from "./motor";
import { ALTO_LIENZO, ANCHO_LIENZO, NEGRO_LIENZO } from "./mueble";
import { CATALOGO_DE_PRUEBA } from "./pruebas/catalogo";
import { crearContextoFalso, crearEntornoManual, type EntornoManual } from "./pruebas/entorno";
import {
  COLOR_DEL_JUEGO,
  crearJuegoDePrueba,
  JUEGOS_CREADOS,
  type JuegoDePrueba,
} from "./pruebas/juego";
import { type Montada, montarWeb, ponerVentana } from "./pruebas/montar";
import type { Juego } from "./reglas/juego";
import {
  PREGUNTA_REINICIAR,
  PREGUNTA_SALIR,
  TEXTO_PAUSA,
  TEXTO_TECLAS_PARTIDA,
} from "./routes/juego";

// El motor de partida a través de la página de juego, con el juego de prueba, el reloj manual y
// fotogramas provocados a mano (hito-2.md, «Partida» y «Estados de la partida»).

const GRANDE = [1024, 768] as const;
const PEQUENA = [600, 500] as const;
/** El tiempo que se mueve el reloj antes de cada evento, para ver si se pone al día. */
const PASO = 0.25;
const SEMILLA = 41;

let contexto: ReturnType<typeof crearContextoFalso>;
let entorno: EntornoManual;
let web: Montada;
let visibilidad: DocumentVisibilityState = "visible";

beforeEach(() => {
  JUEGOS_CREADOS.length = 0;
  contexto = crearContextoFalso();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () => contexto as unknown as CanvasRenderingContext2D,
  );
  // La capa del juego, a 640 × 480 en la esquina: cada píxel del lienzo son 2 × 2 de la pantalla.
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
  visibilidad = "visible";
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => visibilidad,
  });
  ponerVentana(...GRANDE);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Reflect.deleteProperty(document, "visibilityState");
});

/** Abre `/juego/ID` con un entorno manual nuevo. */
function abrir(id = "prueba-dos", { pequena = false, hora = 0 } = {}) {
  if (pequena) {
    ponerVentana(...PEQUENA);
  }
  entorno = crearEntornoManual({ semilla: SEMILLA, hora });
  web = montarWeb({ catalogo: CATALOGO_DE_PRUEBA, ruta: `/juego/${id}`, entorno });
}

/** El juego de la partida actual. */
function juego(): JuegoDePrueba {
  const ultimo = JUEGOS_CREADOS.at(-1);
  if (!ultimo) {
    throw new Error("No se ha creado ningún juego de prueba");
  }
  return ultimo;
}

/** El estado de la partida: `en-marcha`, `detenida:pausa ayuda`, `terminada:pequena`… */
function estado(): string {
  const partida = screen.getByTestId("partida");
  const encima = partida.getAttribute("data-encima");
  return `${partida.getAttribute("data-estado")}${encima ? `:${encima}` : ""}`;
}

function ruta(): string {
  return screen.getByTestId("ruta").textContent ?? "";
}

/** Un `keydown` en la página; da `false` si alguien quitó su efecto por defecto. */
function pulsar(key: string, init: KeyboardEventInit = {}): boolean {
  return fireEvent.keyDown(document.body, { key, ...init });
}

function soltar(key: string): void {
  fireEvent.keyUp(document.body, { key });
}

function provocar(): void {
  act(() => entorno.provocar());
}

/** Un clic en un punto de la pantalla (en la capa de 640 × 480). */
function clic(button: number, clientX: number, clientY: number): void {
  fireEvent.mouseDown(screen.getByTestId("partida"), { button, clientX, clientY });
}

function cambiarVisibilidad(valor: DocumentVisibilityState): void {
  visibilidad = valor;
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

function evento(nombre: string): void {
  act(() => {
    window.dispatchEvent(new Event(nombre));
  });
}

function ventana(tamano: readonly [number, number]): void {
  act(() => ponerVentana(...tamano));
}

/** Lo que se ve de la partida y lo que le ha llegado al juego. */
function foto() {
  const partida = juego();
  return {
    estado: estado(),
    tiempo: partida.tiempo,
    acciones: [...partida.acciones],
    mantenidas: partida.mantenidasRecibidas.length,
    apuntadas: partida.apuntadas.length,
    juegos: JUEGOS_CREADOS.length,
    ruta: ruta(),
    encima: screen.queryByRole("dialog")?.textContent ?? null,
    aviso: screen.queryByRole("alert")?.textContent ?? null,
  };
}

/** Los eventos de la tabla de estados, sobre `prueba-dos` (con ratón y teclas propias). */
const EVENTOS = {
  fotograma: () => provocar(),
  flecha: () => pulsar("ArrowLeft"),
  "tecla propia": () => pulsar(" "),
  "soltar una flecha": () => soltar("ArrowLeft"),
  "clic izquierdo": () => clic(0, 25, 15),
  "clic derecho": () => clic(2, 25, 15),
  P: () => pulsar("p"),
  "?": () => pulsar("?"),
  R: () => pulsar("r"),
  Esc: () => pulsar("Escape"),
  S: () => pulsar("s"),
  N: () => pulsar("n"),
  "perder el foco": () => evento("blur"),
  "ocultarse la pestaña": () => cambiarVisibilidad("hidden"),
  "recuperar el foco": () => evento("focus"),
  "volver a la pestaña": () => cambiarVisibilidad("visible"),
  encoger: () => ventana(PEQUENA),
  agrandar: () => ventana(GRANDE),
  "cambio de tamaño sin encoger": () => ventana([900, 700]),
} as const;
type Evento = keyof typeof EVENTOS;

/** Cómo se llega a cada estado (lo de arriba) desde la partida recién abierta. */
const ESTADOS = {
  "en marcha": () => {},
  pausa: () => pulsar("p"),
  ayuda: () => pulsar("?"),
  "confirmación de R sobre la partida": () => pulsar("r"),
  "confirmación de Esc sobre la partida": () => pulsar("Escape"),
  "confirmación de R sobre la pausa": () => {
    pulsar("p");
    pulsar("r");
  },
  "confirmación de Esc sobre la pausa": () => {
    pulsar("p");
    pulsar("Escape");
  },
  "ventana pequeña sobre la pausa": () => ventana(PEQUENA),
  "ventana pequeña sobre la confirmación sobre la pausa": () => {
    pulsar("r");
    ventana(PEQUENA);
  },
  terminada: () => {
    juego().terminaA = 0.1;
    entorno.mover(0.1);
    provocar();
  },
  "terminada con el aviso": () => {
    juego().terminaA = 0.1;
    entorno.mover(0.1);
    provocar();
    ventana(PEQUENA);
  },
} as const;
type Estado = keyof typeof ESTADOS;

/** Lo que debe quedar: el estado y, si hace falta, algo más. */
interface Esperado {
  readonly lleva: string;
  /** El tiempo que ha recibido el juego (sin contar el de llegar al estado). */
  readonly tiempo?: number;
  readonly acciones?: readonly string[];
  readonly comprobar?: () => void;
}

/** Una fila de la tabla: el estado, los eventos de su columna y lo que hacen. */
type Fila = readonly [Estado, readonly Evento[], Esperado | "nada"];

const EN_MARCHA_AL_DIA = { tiempo: PASO, acciones: [] };

const FILAS: readonly Fila[] = [
  ["en marcha", ["fotograma"], { lleva: "en-marcha", ...EN_MARCHA_AL_DIA }],
  ["en marcha", ["flecha"], { lleva: "en-marcha", tiempo: PASO, acciones: ["izquierda"] }],
  ["en marcha", ["tecla propia"], { lleva: "en-marcha", tiempo: PASO, acciones: ["soltar"] }],
  ["en marcha", ["soltar una flecha"], { lleva: "en-marcha", ...EN_MARCHA_AL_DIA }],
  [
    "en marcha",
    ["clic izquierdo"],
    {
      lleva: "en-marcha",
      tiempo: PASO,
      acciones: ["descubrir"],
      comprobar: () => expect(juego().apuntadas).toEqual([{ fila: 0, columna: 1 }]),
    },
  ],
  [
    "en marcha",
    ["clic derecho"],
    {
      lleva: "en-marcha",
      tiempo: PASO,
      acciones: ["marcar"],
      comprobar: () => expect(juego().apuntadas).toEqual([{ fila: 0, columna: 1 }]),
    },
  ],
  [
    "en marcha",
    ["P"],
    {
      lleva: "detenida:pausa",
      ...EN_MARCHA_AL_DIA,
      comprobar: () => expect(screen.getByRole("dialog", { name: TEXTO_PAUSA })).toBeTruthy(),
    },
  ],
  [
    "en marcha",
    ["?"],
    {
      lleva: "detenida:pausa ayuda",
      ...EN_MARCHA_AL_DIA,
      comprobar: () =>
        expect(screen.getByRole("dialog").textContent).toContain("Ayuda: Prueba dos"),
    },
  ],
  [
    "en marcha",
    ["R"],
    {
      lleva: "detenida:confirmar-reiniciar",
      ...EN_MARCHA_AL_DIA,
      comprobar: () =>
        expect(screen.getByRole("dialog", { name: PREGUNTA_REINICIAR })).toBeTruthy(),
    },
  ],
  [
    "en marcha",
    ["Esc"],
    {
      lleva: "detenida:confirmar-salir",
      ...EN_MARCHA_AL_DIA,
      comprobar: () => expect(screen.getByRole("dialog", { name: PREGUNTA_SALIR })).toBeTruthy(),
    },
  ],
  [
    "en marcha",
    ["perder el foco", "ocultarse la pestaña"],
    { lleva: "detenida:pausa", ...EN_MARCHA_AL_DIA },
  ],
  [
    "en marcha",
    ["encoger"],
    {
      lleva: "detenida:pausa pequena",
      ...EN_MARCHA_AL_DIA,
      comprobar: () => expect(screen.getByRole("alert").textContent).toBe("Agranda la ventana"),
    },
  ],
  ["en marcha", ["S", "N", "recuperar el foco", "cambio de tamaño sin encoger"], "nada"],

  ["pausa", ["P"], { lleva: "en-marcha", tiempo: 0 }],
  ["pausa", ["?"], { lleva: "detenida:pausa ayuda", tiempo: 0 }],
  ["pausa", ["R"], { lleva: "detenida:pausa confirmar-reiniciar", tiempo: 0 }],
  ["pausa", ["Esc"], { lleva: "detenida:pausa confirmar-salir", tiempo: 0 }],
  [
    "pausa",
    [
      "flecha",
      "tecla propia",
      "clic izquierdo",
      "clic derecho",
      "S",
      "N",
      "fotograma",
      "perder el foco",
      "ocultarse la pestaña",
      "recuperar el foco",
      "volver a la pestaña",
    ],
    "nada",
  ],

  ["ayuda", ["?", "Esc"], { lleva: "detenida:pausa", tiempo: 0 }],
  [
    "ayuda",
    [
      "flecha",
      "tecla propia",
      "P",
      "R",
      "S",
      "N",
      "clic izquierdo",
      "clic derecho",
      "fotograma",
      "perder el foco",
      "ocultarse la pestaña",
      "recuperar el foco",
    ],
    "nada",
  ],

  [
    "confirmación de R sobre la partida",
    ["S"],
    {
      lleva: "en-marcha",
      comprobar: () => {
        expect(JUEGOS_CREADOS.map((otro) => otro.semilla)).toEqual([SEMILLA, SEMILLA + 1]);
        expect(juego().tiempo).toBe(0);
        expect(ruta()).toBe("/juego/prueba-dos");
      },
    },
  ],
  [
    "confirmación de R sobre la pausa",
    ["S"],
    {
      lleva: "en-marcha",
      comprobar: () => {
        expect(JUEGOS_CREADOS.map((otro) => otro.semilla)).toEqual([SEMILLA, SEMILLA + 1]);
        expect(juego().tiempo).toBe(0);
      },
    },
  ],
  ...(["confirmación de Esc sobre la partida", "confirmación de Esc sobre la pausa"] as const).map(
    (desde): Fila => [
      desde,
      ["S"],
      {
        lleva: "",
        tiempo: 0,
        comprobar: () => {
          expect(ruta()).toBe("/");
          expect(screen.queryByTestId("partida")).toBeNull();
          expect(JUEGOS_CREADOS).toHaveLength(1);
        },
      },
    ],
  ),
  ["confirmación de R sobre la partida", ["N", "Esc"], { lleva: "en-marcha", tiempo: 0 }],
  ["confirmación de Esc sobre la partida", ["N", "Esc"], { lleva: "en-marcha", tiempo: 0 }],
  ["confirmación de R sobre la pausa", ["N", "Esc"], { lleva: "detenida:pausa", tiempo: 0 }],
  ["confirmación de Esc sobre la pausa", ["N", "Esc"], { lleva: "detenida:pausa", tiempo: 0 }],
  [
    "confirmación de R sobre la partida",
    ["perder el foco", "ocultarse la pestaña"],
    {
      lleva: "detenida:pausa confirmar-reiniciar",
      tiempo: 0,
      comprobar: () =>
        expect(screen.getByRole("dialog", { name: PREGUNTA_REINICIAR })).toBeTruthy(),
    },
  ],
  [
    "confirmación de Esc sobre la partida",
    ["perder el foco", "ocultarse la pestaña"],
    { lleva: "detenida:pausa confirmar-salir", tiempo: 0 },
  ],
  [
    "confirmación de R sobre la partida",
    ["encoger"],
    { lleva: "detenida:pausa confirmar-reiniciar pequena", tiempo: 0 },
  ],
  ["confirmación de R sobre la pausa", ["perder el foco", "ocultarse la pestaña"], "nada"],
  [
    "confirmación de R sobre la partida",
    [
      "flecha",
      "tecla propia",
      "P",
      "?",
      "R",
      "clic izquierdo",
      "clic derecho",
      "fotograma",
      "recuperar el foco",
    ],
    "nada",
  ],
  [
    "confirmación de Esc sobre la pausa",
    ["flecha", "tecla propia", "P", "?", "R", "clic izquierdo", "fotograma", "recuperar el foco"],
    "nada",
  ],
  ["pausa", ["encoger"], { lleva: "detenida:pausa pequena", tiempo: 0 }],
  ["ayuda", ["encoger"], { lleva: "detenida:pausa ayuda pequena", tiempo: 0 }],
  [
    "confirmación de R sobre la pausa",
    ["encoger"],
    { lleva: "detenida:pausa confirmar-reiniciar pequena", tiempo: 0 },
  ],
  [
    "ventana pequeña sobre la pausa",
    [
      "flecha",
      "tecla propia",
      "P",
      "?",
      "R",
      "Esc",
      "S",
      "N",
      "clic izquierdo",
      "fotograma",
      "perder el foco",
      "ocultarse la pestaña",
      "recuperar el foco",
      "encoger",
    ],
    "nada",
  ],
  [
    "ventana pequeña sobre la confirmación sobre la pausa",
    ["S", "N", "Esc", "P", "fotograma", "perder el foco"],
    "nada",
  ],
  [
    "ventana pequeña sobre la pausa",
    ["agrandar"],
    {
      lleva: "detenida:pausa",
      tiempo: 0,
      comprobar: () => expect(screen.queryByRole("alert")).toBeNull(),
    },
  ],
  [
    "ventana pequeña sobre la confirmación sobre la pausa",
    ["agrandar"],
    { lleva: "detenida:pausa confirmar-reiniciar", tiempo: 0 },
  ],

  ["terminada", ["Esc"], { lleva: "", comprobar: () => expect(ruta()).toBe("/") }],
  // Con la ventana de fin (T-05), `R` empieza otra partida: la semilla siguiente y el juego nuevo
  // en marcha, sin tiempo recibido todavía.
  [
    "terminada",
    ["R"],
    {
      lleva: "en-marcha",
      comprobar: () => {
        expect(JUEGOS_CREADOS).toHaveLength(2);
        expect(juego().semilla).toBe(SEMILLA + 1);
        expect(ruta()).toBe("/juego/prueba-dos");
      },
    },
  ],
  [
    "terminada",
    [
      "flecha",
      "tecla propia",
      "clic izquierdo",
      "clic derecho",
      "P",
      "?",
      "S",
      "N",
      "fotograma",
      "perder el foco",
      "ocultarse la pestaña",
      "recuperar el foco",
      "soltar una flecha",
    ],
    "nada",
  ],
  ["terminada", ["encoger"], { lleva: "terminada:pequena", tiempo: 0 }],
  ["terminada con el aviso", ["agrandar"], { lleva: "terminada", tiempo: 0 }],
  ["terminada con el aviso", ["Esc", "R", "P", "flecha"], "nada"],
];

describe("tabla de estados de la partida", () => {
  test.each(
    FILAS.flatMap(([desde, eventos, esperado]) =>
      eventos.map((nombre) => [desde, nombre, esperado] as const),
    ),
  )("%s · %s", (desde, nombre, esperado) => {
    abrir();
    ESTADOS[desde]();
    // Lo que el juego ha recibido para llegar al estado no cuenta.
    const tiempoAntes = juego().tiempo;
    const accionesAntes = juego().acciones.length;
    const antes = foto();
    entorno.mover(PASO);
    EVENTOS[nombre]();
    if (esperado === "nada") {
      expect(foto()).toEqual(antes);
      expect(juego().trasTerminar).toEqual([]);
      return;
    }
    if (esperado.lleva) {
      expect(estado()).toBe(esperado.lleva);
    }
    if (esperado.tiempo !== undefined) {
      expect(juego().tiempo - tiempoAntes).toBeCloseTo(esperado.tiempo, 9);
    }
    if (esperado.acciones !== undefined) {
      expect(juego().acciones.slice(accionesAntes)).toEqual(esperado.acciones);
    }
    esperado.comprobar?.();
    expect(juego().trasTerminar).toEqual([]);
  });

  test("con la ventana pequeña, al agrandar queda lo de debajo y P reanuda sin el tiempo detenido", () => {
    abrir();
    entorno.mover(PASO);
    ventana(PEQUENA);
    entorno.mover(1);
    provocar();
    ventana(GRANDE);
    expect(estado()).toBe("detenida:pausa");
    entorno.mover(1);
    pulsar("p");
    expect(estado()).toBe("en-marcha");
    entorno.mover(0.5);
    provocar();
    expect(juego().tiempo).toBeCloseTo(PASO + 0.5, 9);
  });

  test("las letras valen en mayúscula y en minúscula", () => {
    abrir();
    pulsar("P");
    expect(estado()).toBe("detenida:pausa");
    pulsar("R");
    expect(estado()).toBe("detenida:pausa confirmar-reiniciar");
    pulsar("N");
    expect(estado()).toBe("detenida:pausa");
    pulsar("p");
    expect(estado()).toBe("en-marcha");
  });

  test("la autorrepetición de P, ?, R, Esc, S y N no cuenta", () => {
    abrir();
    pulsar("p");
    pulsar("p", { repeat: true });
    expect(estado()).toBe("detenida:pausa");
    for (const tecla of ["?", "r", "Escape"]) {
      pulsar(tecla, { repeat: true });
      expect(estado(), tecla).toBe("detenida:pausa");
    }
    pulsar("r");
    pulsar("s", { repeat: true });
    expect(estado()).toBe("detenida:pausa confirmar-reiniciar");
    expect(JUEGOS_CREADOS).toHaveLength(1);
  });

  test("las teclas con Ctrl, Alt o Meta no son de la partida", () => {
    abrir();
    for (const modificador of ["ctrlKey", "altKey", "metaKey"]) {
      pulsar("p", { [modificador]: true });
      pulsar("ArrowLeft", { [modificador]: true });
      expect(estado(), modificador).toBe("en-marcha");
    }
    expect(juego().acciones).toEqual([]);
  });

  test("un clic fuera del tablero, o en un juego sin ratón, no hace nada", () => {
    abrir();
    entorno.mover(PASO);
    clic(0, 300, 15);
    clic(2, 25, 300);
    expect(juego().tiempo).toBe(0);
    expect(juego().acciones).toEqual([]);
    cleanup();
    abrir("prueba-uno");
    entorno.mover(PASO);
    clic(0, 25, 15);
    expect(juego().tiempo).toBe(0);
    expect(juego().acciones).toEqual([]);
  });

  test("con ↑ sustituida por una tecla propia, ↑ pasa su acción y no la flecha", () => {
    abrir();
    pulsar("ArrowUp");
    pulsar("ArrowDown");
    expect(juego().acciones).toEqual(["girar", "abajo"]);
  });
});

describe("fin al poner al día", () => {
  const CASOS: readonly [string, () => void][] = [
    ["P", () => pulsar("p")],
    ["?", () => pulsar("?")],
    ["R", () => pulsar("r")],
    ["Esc", () => pulsar("Escape")],
    ["una flecha", () => pulsar("ArrowLeft")],
    ["una tecla propia", () => pulsar(" ")],
    ["soltar una flecha", () => soltar("ArrowLeft")],
    ["un clic", () => clic(0, 25, 15)],
    ["perder el foco", () => evento("blur")],
    ["ocultarse la pestaña", () => cambiarVisibilidad("hidden")],
  ];

  test.each(CASOS)(
    "con %s, termina y lo que lo provocó no llega al juego ni abre nada",
    (_, hacer) => {
      abrir();
      juego().terminaA = 0.5;
      entorno.mover(0.5);
      hacer();
      expect(estado()).toBe("terminada");
      expect(juego().terminado).toBe(true);
      expect(juego().acciones).toEqual([]);
      expect(juego().apuntadas).toEqual([]);
      // Lo único encima es la ventana de fin (T-05): ni pausa, ni ayuda ni confirmación.
      expect(screen.getByRole("dialog").getAttribute("aria-label")).toBe("Fin de la partida");
      expect(ruta()).toBe("/juego/prueba-dos");
      expect(JUEGOS_CREADOS).toHaveLength(1);
    },
  );

  test("al encoger, termina y el aviso sale igual, encima de todo", () => {
    abrir();
    juego().terminaA = 0.5;
    entorno.mover(0.5);
    ventana(PEQUENA);
    expect(estado()).toBe("terminada:pequena");
    expect(screen.getByRole("alert").textContent).toBe("Agranda la ventana");
    expect(screen.getByRole("dialog").getAttribute("aria-label")).toBe("Fin de la partida");
  });

  test("una acción que termina el juego lleva a terminada; el juego no recibe nada más", () => {
    abrir();
    juego().terminaCon = "soltar";
    juego().ganaAlTerminar = true;
    juego().marcaAlTerminar = 7;
    pulsar(" ");
    expect(estado()).toBe("terminada");
    expect([juego().ganado, juego().marca]).toEqual([true, 7]);
    entorno.mover(1);
    provocar();
    pulsar("ArrowLeft");
    expect(juego().trasTerminar).toEqual([]);
    expect(juego().tiempo).toBe(0);
  });
});

describe("foco y ventana pequeña", () => {
  test.each([
    ["perder el foco", () => evento("blur"), () => evento("focus")],
    [
      "ocultarse la pestaña",
      () => cambiarVisibilidad("hidden"),
      () => cambiarVisibilidad("visible"),
    ],
  ])(
    "%s pausa; recuperarlo no reanuda; el tiempo detenido no llega al reanudar con P",
    (_, perder, recuperar) => {
      abrir();
      entorno.mover(0.2);
      perder();
      expect(estado()).toBe("detenida:pausa");
      entorno.mover(3);
      recuperar();
      provocar();
      expect(estado()).toBe("detenida:pausa");
      pulsar("p");
      entorno.mover(0.3);
      provocar();
      expect(juego().tiempo).toBeCloseTo(0.5, 9);
    },
  );

  test.each(["n", "Escape"])(
    "con la confirmación abierta sobre la partida, perder el foco mete la pausa debajo y %s lleva a ella",
    (tecla) => {
      abrir();
      pulsar("Escape");
      evento("blur");
      expect(estado()).toBe("detenida:pausa confirmar-salir");
      evento("focus");
      pulsar(tecla);
      expect(estado()).toBe("detenida:pausa");
      entorno.mover(1);
      provocar();
      expect(juego().tiempo).toBe(0);
    },
  );

  test("abrir la partida con la ventana pequeña la deja en la pausa con el aviso, sin pasar tiempo; al agrandar sigue en la pausa", () => {
    abrir("prueba-dos", { pequena: true });
    expect(estado()).toBe("detenida:pausa pequena");
    expect(screen.getByRole("alert").textContent).toBe("Agranda la ventana");
    entorno.mover(1);
    provocar();
    pulsar("p");
    expect(juego().tiempo).toBe(0);
    ventana(GRANDE);
    expect(estado()).toBe("detenida:pausa");
    expect(screen.getByRole("dialog", { name: TEXTO_PAUSA })).toBeTruthy();
    entorno.mover(1);
    provocar();
    expect(juego().tiempo).toBe(0);
    pulsar("p");
    entorno.mover(0.2);
    provocar();
    expect(juego().tiempo).toBeCloseTo(0.2, 9);
  });
});

describe("flechas mantenidas y autorrepetición", () => {
  test("el motor pasa las flechas mantenidas al juego que las pide; detener las vacía", () => {
    abrir("prueba-uno");
    pulsar("ArrowLeft");
    pulsar("ArrowRight");
    expect(juego().mantenidasRecibidas).toEqual([["izquierda"], ["izquierda", "derecha"]]);
    soltar("ArrowLeft");
    expect(juego().mantenidasRecibidas.at(-1)).toEqual(["derecha"]);
    pulsar("p");
    expect(juego().mantenidasRecibidas.at(-1)).toEqual([]);
    const recibidas = juego().mantenidasRecibidas.length;
    // Detenida, ni pulsar ni soltar cuentan; al reanudar hay que volver a pulsarlas.
    pulsar("ArrowUp");
    soltar("ArrowRight");
    pulsar("p");
    provocar();
    expect(juego().mantenidasRecibidas).toHaveLength(recibidas);
    pulsar("ArrowDown");
    expect(juego().mantenidasRecibidas.at(-1)).toEqual(["abajo"]);
  });

  test("una flecha sustituida por una tecla propia no cuenta como mantenida", () => {
    const [, dos] = CATALOGO_DE_PRUEBA;
    if (!dos) {
      throw new Error("Falta el segundo juego de prueba");
    }
    // Como prueba-dos (↑ gira), pero pidiendo las flechas mantenidas.
    const tres = {
      ...dos,
      id: "prueba-tres",
      crear: crearJuegoDePrueba({ mantenidas: true, raton: false }),
    };
    entorno = crearEntornoManual({ semilla: SEMILLA });
    web = montarWeb({ catalogo: [tres], ruta: "/juego/prueba-tres", entorno });
    pulsar("ArrowUp");
    pulsar("ArrowLeft");
    expect(juego().acciones).toEqual(["girar", "izquierda"]);
    expect(juego().mantenidasRecibidas).toEqual([["izquierda"]]);
  });

  test("al juego que no las pide no se le pasan", () => {
    abrir("prueba-dos");
    expect(juego().mantener).toBeUndefined();
    pulsar("ArrowLeft");
    pulsar("p");
    expect(juego().acciones).toEqual(["izquierda"]);
  });

  test("en el juego que ignora la autorrepetición, un keydown con repeat no llega", () => {
    abrir("prueba-uno");
    pulsar("ArrowLeft");
    entorno.mover(PASO);
    pulsar("ArrowLeft", { repeat: true });
    expect(juego().acciones).toEqual(["izquierda"]);
    expect(juego().tiempo).toBe(0);
  });

  test("en los demás, la autorrepetición llega como pulsación", () => {
    abrir("prueba-dos");
    pulsar("ArrowLeft");
    pulsar("ArrowLeft", { repeat: true });
    pulsar(" ", { repeat: true });
    expect(juego().acciones).toEqual(["izquierda", "izquierda", "soltar"]);
  });

  test("una tecla propia con `repite: false` no recibe la autorrepetición, y la pulsación sí", () => {
    const base = CATALOGO_DE_PRUEBA[1] as JuegoDelCatalogo;
    const catalogo: readonly JuegoDelCatalogo[] = [
      {
        ...base,
        teclas: [
          { tecla: "m", nombre: "M", accion: "marcar", descripcion: "Marcar", repite: false },
          { tecla: " ", nombre: "Espacio", accion: "soltar", descripcion: "Soltar" },
        ],
      },
    ];
    entorno = crearEntornoManual({ semilla: SEMILLA });
    web = montarWeb({ catalogo, ruta: "/juego/prueba-dos", entorno });
    pulsar("m");
    pulsar("m", { repeat: true });
    pulsar("m", { repeat: true });
    expect(juego().acciones).toEqual(["marcar"]);
    // Las demás teclas del juego, sin ese campo, siguen recibiéndola.
    pulsar(" ", { repeat: true });
    pulsar("ArrowLeft", { repeat: true });
    expect(juego().acciones).toEqual(["marcar", "soltar", "izquierda"]);
    // Y soltarla y pulsarla otra vez es una pulsación nueva.
    soltar("m");
    pulsar("m");
    expect(juego().acciones).toEqual(["marcar", "soltar", "izquierda", "marcar"]);
  });
});

describe("teclas del navegador", () => {
  const TECLAS: readonly [string, KeyboardEventInit][] = [
    ["ArrowLeft", {}],
    ["ArrowRight", {}],
    ["ArrowUp", {}],
    ["ArrowDown", {}],
    [" ", {}],
    ["Tab", {}],
    ["Tab", { shiftKey: true }],
  ];

  test.each(["en marcha", "pausa"] as const)(
    "%s, los keydown de las flechas, Espacio y Tab llegan con defaultPrevented",
    (desde) => {
      abrir("prueba-uno");
      ESTADOS[desde]();
      for (const [tecla, init] of TECLAS) {
        expect(pulsar(tecla, init), `${tecla} ${JSON.stringify(init)}`).toBe(false);
      }
    },
  );

  test("con Ctrl, Alt o Meta, el navegador conserva su efecto", () => {
    abrir();
    expect(pulsar("ArrowLeft", { altKey: true })).toBe(true);
    expect(pulsar("Tab", { ctrlKey: true })).toBe(true);
  });
});

describe("lienzo", () => {
  /** Las órdenes de la página, alrededor del dibujo del juego: el borrado y guardar su estado. */
  const DE_LA_PAGINA = new Set(["clearRect", "save", "restore"]);

  /** Las órdenes del dibujo del juego: todas menos las de la página. */
  function delJuego() {
    return contexto.ordenes.filter((orden) => !DE_LA_PAGINA.has(orden.orden));
  }

  test.each([
    ["la pausa", ["p"], false],
    ["la ayuda", ["?"], false],
    ["la confirmación", ["r"], false],
    ["la confirmación sobre la pausa", ["p", "Escape"], false],
    ["el aviso de ventana pequeña", [], true],
  ] as const)("detenida con %s, el lienzo no dibuja nada del juego", (_, teclas, encoger) => {
    abrir();
    provocar();
    expect(delJuego().length).toBeGreaterThan(0);
    // Desde antes de detener: al detener se borra el lienzo y después no se dibuja nada del juego.
    contexto.ordenes.length = 0;
    for (const tecla of teclas) {
      pulsar(tecla);
    }
    if (encoger) {
      ventana(PEQUENA);
    }
    for (let i = 0; i < 3; i++) {
      entorno.mover(PASO);
      provocar();
    }
    pulsar("ArrowLeft");
    clic(0, 25, 15);
    expect(delJuego()).toEqual([]);
    expect(contexto.ordenes.length).toBeGreaterThan(0);
    expect(contexto.ordenes.every((orden) => orden.orden === "clearRect")).toBe(true);
  });

  test("en marcha se dibuja en cada fotograma y al reanudar vuelve a dibujarse", () => {
    abrir();
    contexto.ordenes.length = 0;
    provocar();
    expect(delJuego().map(({ orden, color }) => [orden, color])).toEqual([
      ["fillRect", COLOR_DEL_JUEGO],
    ]);
    // El dibujo del juego va entre save y restore: lo que cambie del contexto no sale de él.
    expect(contexto.ordenes.map(({ orden }) => orden)).toEqual([
      "clearRect",
      "save",
      "fillRect",
      "restore",
    ]);
    pulsar("p");
    pulsar("p");
    expect(delJuego().length).toBeGreaterThan(1);
  });

  test("terminada, el lienzo queda destapado", () => {
    abrir();
    juego().terminaA = 0.1;
    entorno.mover(0.1);
    contexto.ordenes.length = 0;
    provocar();
    expect(estado()).toBe("terminada");
    expect(delJuego()).toHaveLength(1);
  });

  test("el fondo del juego va en el lienzo; al salir se quita y el lienzo queda pintado de negro", async () => {
    abrir("prueba-uno");
    provocar();
    const lienzo = screen.getByTestId("lienzo");
    expect(lienzo.style.backgroundImage).toContain("/imagenes/vibora-bosque.png");
    contexto.ordenes.length = 0;
    await act(() => web.router.navigate("/"));
    expect(lienzo.style.backgroundImage).toBe("");
    expect(contexto.ordenes.at(-1)).toEqual({
      orden: "fillRect",
      argumentos: [0, 0, ANCHO_LIENZO, ALTO_LIENZO],
      color: NEGRO_LIENZO,
    });
  });
});

describe("partida nueva y salida", () => {
  test("S tras R empieza otra partida con la semilla siguiente", () => {
    abrir();
    entorno.mover(PASO);
    provocar();
    pulsar("r");
    pulsar("s");
    expect(estado()).toBe("en-marcha");
    expect(JUEGOS_CREADOS.map((otro) => otro.semilla)).toEqual([SEMILLA, SEMILLA + 1]);
    entorno.mover(0.1);
    provocar();
    expect(juego().tiempo).toBeCloseTo(0.1, 9);
    pulsar("p");
    pulsar("r");
    pulsar("s");
    expect(JUEGOS_CREADOS.map((otro) => otro.semilla)).toEqual([SEMILLA, SEMILLA + 1, SEMILLA + 2]);
  });

  test("S tras Esc lleva al menú y la partida deja de pedir fotogramas", () => {
    abrir();
    pulsar("Escape");
    pulsar("s");
    expect(ruta()).toBe("/");
    expect(screen.queryByTestId("partida")).toBeNull();
    expect(entorno.pedidos()).toBe(0);
  });

  test("abrir otro juego desde el menú también usa la semilla siguiente", async () => {
    abrir("prueba-uno");
    await act(() => web.router.navigate("/"));
    await act(() => web.router.navigate("/juego/prueba-dos"));
    expect(JUEGOS_CREADOS.map((otro) => otro.semilla)).toEqual([SEMILLA, SEMILLA + 1]);
  });

  test("las semillas van en 32 bits sin signo", () => {
    const semillas = crearSemillas(() => 2 ** 32 - 1);
    expect([semillas.siguiente(), semillas.siguiente()]).toEqual([2 ** 32 - 1, 0]);
  });
});

describe("página de juego", () => {
  test("/juego/NOMBRE abre la partida de ese juego con una semilla; movido el reloj 0,3 s y provocado un fotograma, el juego recibe 0,3 s", () => {
    abrir("prueba-dos", { hora: 10 });
    expect(JUEGOS_CREADOS).toHaveLength(1);
    expect(juego().semilla).toBe(SEMILLA);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Prueba dos");
    expect(estado()).toBe("en-marcha");
    entorno.mover(0.3);
    provocar();
    expect(juego().avances).toHaveLength(1);
    expect(juego().tiempo).toBeCloseTo(0.3, 9);
  });

  test("enseña la línea corta de ayuda con las teclas", () => {
    abrir();
    expect(screen.getByText(TEXTO_TECLAS_PARTIDA)).toBeTruthy();
  });

  test("los botones del mueble se encienden mientras se mantienen sus teclas", () => {
    abrir("prueba-dos");
    const botones = () =>
      ["rojo", "amarillo", "azul"].map(
        (color) => screen.getByTestId(`boton-${color}`).getAttribute("data-encendido") === "true",
      );
    pulsar("ArrowUp");
    expect(botones()).toEqual([true, false, false]);
    pulsar(" ");
    expect(botones()).toEqual([true, true, false]);
    soltar("ArrowUp");
    soltar(" ");
    expect(botones()).toEqual([false, false, false]);
    pulsar("p");
    expect(botones()).toEqual([false, false, true]);
    evento("blur");
    expect(botones()).toEqual([false, false, false]);
    // Ocultar la pestaña también los apaga: el keyup de lo que se mantenía no llegará.
    pulsar(" ");
    expect(botones()).toEqual([false, true, false]);
    cambiarVisibilidad("hidden");
    expect(botones()).toEqual([false, false, false]);
  });

  test("el juego de prueba cumple la interfaz común y no está en el catálogo real", () => {
    expectTypeOf(juego).returns.toExtend<Juego>();
    const ids = CATALOGO_DE_PRUEBA.map((otro) => otro.id);
    expect(CATALOGO.filter((otro) => ids.includes(otro.id))).toEqual([]);
  });
});

describe("la ventana de fin avisa (para el sonido)", () => {
  /** Un motor con el juego de prueba, el reloj a mano y lo que avisa la ventana de fin apuntado. */
  function crear(guardarMarca: (marca: number) => Promise<number | null>) {
    let ahora = 0;
    const cambios: string[] = [];
    const motor = crearMotor({
      entrada: CATALOGO_DE_PRUEBA[0] as JuegoDelCatalogo,
      reloj: () => ahora,
      semillas: crearSemillas(() => SEMILLA),
      pequena: false,
      alSalir: () => {},
      guardarMarca,
      alVentanaDeFin: (cambio) => cambios.push(cambio),
    });
    return {
      motor,
      cambios,
      /** Hace que el juego termine con esa marca en el siguiente fotograma. */
      terminarCon(marca: number | null) {
        const partida = JUEGOS_CREADOS.at(-1) as JuegoDePrueba;
        partida.terminaA = 0.1;
        partida.marcaAlTerminar = marca;
        ahora += 0.1;
        motor.fotograma();
      },
      mover(segundos: number) {
        ahora += segundos;
      },
    };
  }

  /** Una promesa que el test resuelve o rechaza cuando quiere. */
  function respuesta() {
    let resolver: (puesto: number | null) => void = () => {};
    let rechazar: (error: unknown) => void = () => {};
    const promesa = new Promise<number | null>((si, no) => {
      resolver = si;
      rechazar = no;
    });
    return { promesa, resolver, rechazar };
  }

  beforeEach(() => {
    JUEGOS_CREADOS.length = 0;
  });

  test("avisa «abierta» una sola vez, al pasar a Terminada, y nada más mientras guarda", () => {
    const { promesa } = respuesta();
    const { motor, cambios, terminarCon, mover } = crear(() => promesa);
    expect(cambios).toEqual([]);
    terminarCon(5);
    expect(motor.estado().tipo).toBe("terminada");
    expect(cambios).toEqual(["abierta"]);
    mover(1);
    motor.fotograma();
    motor.pulsar("p", false);
    expect(cambios).toEqual(["abierta"]);
  });

  test("avisa «con-puesto» al llegar el puesto, después de «abierta»", async () => {
    const { promesa, resolver } = respuesta();
    const { cambios, terminarCon } = crear(() => promesa);
    terminarCon(5);
    resolver(3);
    await promesa;
    expect(cambios).toEqual(["abierta", "con-puesto"]);
  });

  test.each([
    ["Sin puesto (no entra)", async () => null],
    [
      "No guardada (falla)",
      async () => {
        throw new Error("sin red");
      },
    ],
  ])("con %s solo avisa «abierta»", async (_, guardarMarca) => {
    const { motor, cambios, terminarCon } = crear(guardarMarca);
    terminarCon(5);
    await Promise.resolve();
    await Promise.resolve();
    expect(motor.estado()).toMatchObject({ tipo: "terminada" });
    expect(cambios).toEqual(["abierta"]);
  });

  test("sin marca (nada que guardar) avisa «abierta» y no pide nada", () => {
    let pedidas = 0;
    const { cambios, terminarCon } = crear(async () => {
      pedidas += 1;
      return 1;
    });
    terminarCon(0);
    expect(cambios).toEqual(["abierta"]);
    expect(pedidas).toBe(0);
  });

  test("si se reinicia antes de que llegue el puesto, la respuesta tardía no avisa", async () => {
    const { promesa, resolver } = respuesta();
    const { motor, cambios, terminarCon } = crear(() => promesa);
    terminarCon(5);
    motor.pulsar("r", false);
    resolver(1);
    await promesa;
    expect(cambios).toEqual(["abierta"]);
  });

  test("al terminar otra partida avisa «abierta» otra vez, una por partida", () => {
    const { promesa } = respuesta();
    const { motor, cambios, terminarCon } = crear(() => promesa);
    terminarCon(5);
    motor.pulsar("r", false);
    terminarCon(7);
    expect(cambios).toEqual(["abierta", "abierta"]);
  });

  test("terminar al encoger la ventana también avisa «abierta», una vez", () => {
    const { promesa } = respuesta();
    const { motor, cambios, mover } = crear(() => promesa);
    (JUEGOS_CREADOS.at(-1) as JuegoDePrueba).terminaA = 0.1;
    (JUEGOS_CREADOS.at(-1) as JuegoDePrueba).marcaAlTerminar = 5;
    mover(0.1);
    motor.cambiarVentana(true);
    expect(motor.estado()).toMatchObject({ tipo: "terminada", aviso: true });
    expect(cambios).toEqual(["abierta"]);
    motor.cambiarVentana(false);
    expect(cambios).toEqual(["abierta"]);
  });
});
