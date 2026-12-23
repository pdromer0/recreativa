// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { guardarMarca } from "./api";
import type { JuegoDelCatalogo } from "./catalogo";
import { TEXTO_FIN, TEXTO_FIN_TECLAS, TEXTO_GANADA } from "./fin";
import {
  formatearMarca,
  formatearPuntuacion,
  TEXTO_NO_GUARDADA,
  TEXTO_SIN_MARCA,
  textoDeRecord,
} from "./marcas";
import { type DobleDeApi, ponerDobleDeApi } from "./pruebas/api";
import { CATALOGO_DE_PRUEBA } from "./pruebas/catalogo";
import { casoContrato } from "./pruebas/contrato";
import { crearContextoFalso, crearEntornoManual, type EntornoManual } from "./pruebas/entorno";
import { JUEGOS_CREADOS, type JuegoDePrueba } from "./pruebas/juego";
import { type Montada, montarWeb, ponerVentana } from "./pruebas/montar";

// La ventana de fin y el guardado de la marca (hito-2.md, «Fin de partida y récords»), a través de
// la página de juego, con el juego de prueba, el reloj manual y la API respondida con los casos de
// contrato/records.json. Los juegos del catálogo de prueba llevan los nombres de los del contrato
// (`serpiente`, en puntos, y `buscaminas`, en décimas de segundo) para que las peticiones coincidan.

const SEMILLA = 41;
const SERPIENTE = "serpiente";
const BUSCAMINAS = "buscaminas";

const CATALOGO: readonly JuegoDelCatalogo[] = [
  { ...(CATALOGO_DE_PRUEBA[0] as JuegoDelCatalogo), id: SERPIENTE, nombre: "Víbora" },
  { ...(CATALOGO_DE_PRUEBA[1] as JuegoDelCatalogo), id: BUSCAMINAS, nombre: "Desminado" },
];

let api: DobleDeApi;
let entorno: EntornoManual;
let guardar: ReturnType<typeof vi.fn<typeof guardarMarca>>;
let web: Montada;

beforeEach(() => {
  JUEGOS_CREADOS.length = 0;
  const contexto = crearContextoFalso();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () => contexto as unknown as CanvasRenderingContext2D,
  );
  ponerVentana(1024, 768);
  api = ponerDobleDeApi();
  // El espía del cliente: deja pasar la llamada al cliente real, que habla con el doble de la API.
  guardar = vi.fn(guardarMarca);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function abrir(id: string) {
  entorno = crearEntornoManual({ semilla: SEMILLA, guardar });
  web = montarWeb({ catalogo: CATALOGO, ruta: `/juego/${id}`, entorno });
}

function juego(): JuegoDePrueba {
  const ultimo = JUEGOS_CREADOS.at(-1);
  if (!ultimo) {
    throw new Error("No se ha creado ningún juego de prueba");
  }
  return ultimo;
}

interface Final {
  readonly marca: number | null;
  readonly ganado?: boolean;
}

/** Hace que el juego de la partida actual termine con el siguiente fotograma. */
function prepararFin({ marca, ganado = false }: Final): void {
  juego().terminaA = 0.1;
  juego().marcaAlTerminar = marca;
  juego().ganaAlTerminar = ganado;
}

/** Termina la partida actual: el juego acaba en el siguiente fotograma. */
function terminar(final: Final): void {
  prepararFin(final);
  entorno.mover(0.1);
  act(() => entorno.provocar());
}

/** El estado de la ventana de fin (`data-fin`), o `null` si la partida no ha terminado. */
function estadoFin(): string | null {
  return screen.getByTestId("partida").getAttribute("data-fin");
}

function estado(): string | null {
  return screen.getByTestId("partida").getAttribute("data-estado");
}

function ventana(): HTMLElement {
  return screen.getByRole("dialog");
}

function ruta(): string {
  return screen.getByTestId("ruta").textContent ?? "";
}

function pulsar(key: string): void {
  fireEvent.keyDown(document.body, { key });
}

/** Responde la petición pendiente más antigua (o la `cual`-ésima) con un caso del contrato. */
async function responder(
  nombre: string,
  opciones?: Parameters<DobleDeApi["responder"]>[1],
): Promise<void> {
  await act(async () => {
    api.responder(nombre, opciones);
  });
}

/**
 * Espera a que acabe la petición de guardado número `indice` (de 0), con lo que sea: el motor ya
 * se había suscrito a ella antes, así que cuando esto vuelve ya ha reaccionado.
 */
async function esperarGuardado(indice: number): Promise<void> {
  const promesa = guardar.mock.results[indice]?.value as Promise<unknown> | undefined;
  await act(async () => {
    await promesa?.catch(() => {});
  });
}

/** La marca y el juego de la petición de un caso del contrato. */
function peticionDe(nombre: string): { juego: string; marca: number } {
  const { ruta: url, cuerpo } = casoContrato(nombre).peticion;
  return { juego: url.replace("/api/records/", ""), marca: (cuerpo as { marca: number }).marca };
}

/** El aviso de récord de un caso del contrato que da un puesto: lo lee de su respuesta. */
function recordDe(nombre: string): string {
  const { puesto } = casoContrato(nombre).respuesta.cuerpo as { puesto: number };
  return textoDeRecord(puesto);
}

/** El `mensaje` de un caso del contrato con error. */
function mensajeDe(nombre: string): string {
  return (casoContrato(nombre).respuesta.cuerpo as { mensaje: string }).mensaje;
}

describe("formatos", () => {
  test.each([
    [0, "0 puntos"],
    [1, "1 punto"],
    [2, "2 puntos"],
    [42, "42 puntos"],
    [999999, "999999 puntos"],
  ])("en puntos, %i es «%s»", (marca, texto) => {
    expect(formatearMarca(marca, "puntos")).toBe(texto);
  });

  test.each([
    [734, "73,4 s"],
    [5, "0,5 s"],
    [0, "0,0 s"],
    [600, "60,0 s"],
    [10, "1,0 s"],
    [999999, "99999,9 s"],
  ])("en décimas, %i es «%s»", (marca, texto) => {
    expect(formatearMarca(marca, "decimas")).toBe(texto);
  });

  test.each([
    [42, "000042"],
    [0, "000000"],
    [7, "000007"],
    [123456, "123456"],
    [999999, "999999"],
  ])("la puntuación del marcador, %i, es «%s»", (puntos, texto) => {
    expect(formatearPuntuacion(puntos)).toBe(texto);
  });

  test("el aviso de récord lleva el puesto", () => {
    expect(textoDeRecord(4)).toBe("Nuevo récord: puesto 4");
  });
});

describe("la ventana de fin al terminar", () => {
  test.each([
    [SERPIENTE, { marca: 42, ganado: true }, TEXTO_GANADA, "42 puntos"],
    [SERPIENTE, { marca: 1, ganado: false }, TEXTO_FIN, "1 punto"],
    [SERPIENTE, { marca: 0, ganado: false }, TEXTO_FIN, "0 puntos"],
    [SERPIENTE, { marca: null, ganado: false }, TEXTO_FIN, TEXTO_SIN_MARCA],
    [BUSCAMINAS, { marca: 734, ganado: true }, TEXTO_GANADA, "73,4 s"],
    [BUSCAMINAS, { marca: 0, ganado: false }, TEXTO_FIN, "0,0 s"],
    [BUSCAMINAS, { marca: null, ganado: false }, TEXTO_FIN, TEXTO_SIN_MARCA],
  ] as const)("%s con %o dice «%s» y «%s»", (id, final, titulo, marca) => {
    abrir(id);
    terminar(final);
    expect(estado()).toBe("terminada");
    expect(ventana().getAttribute("aria-label")).toBe(titulo);
    expect(screen.getByRole("heading", { name: titulo })).toBeTruthy();
    expect(ventana().textContent).toContain(marca);
    expect(ventana().textContent).toContain(TEXTO_FIN_TECLAS);
  });

  test.each([
    [{ marca: 42 }, "guardando"],
    [{ marca: 1 }, "guardando"],
    [{ marca: 999999 }, "guardando"],
    [{ marca: 0 }, "sin-puesto"],
    [{ marca: null }, "sin-puesto"],
  ])("con %o nace en %s", (final, esperado) => {
    abrir(SERPIENTE);
    expect(estadoFin()).toBeNull();
    terminar(final);
    expect(estadoFin()).toBe(esperado);
  });

  test("con una marca de 1 o más, pide guardarla una sola vez, con su juego y su marca", () => {
    abrir(BUSCAMINAS);
    terminar({ marca: 734 });
    expect(guardar).toHaveBeenCalledTimes(1);
    expect(guardar).toHaveBeenCalledWith(BUSCAMINAS, 734);
    expect(api.hechas().map(({ metodo, url, cuerpo }) => [metodo, url, cuerpo])).toEqual([
      ["POST", "/api/records/buscaminas", JSON.stringify({ marca: 734 })],
    ]);
  });

  test("el fin se procesa una sola vez: nada más lo repite", async () => {
    abrir(SERPIENTE);
    terminar({ marca: 42 });
    entorno.mover(3);
    act(() => entorno.provocar());
    pulsar("p");
    pulsar("?");
    pulsar("ArrowLeft");
    fireEvent.blur(window);
    await responder("marca-entra-sin-base");
    await waitFor(() => expect(estadoFin()).toBe("con-puesto"));
    act(() => entorno.provocar());
    expect(guardar).toHaveBeenCalledTimes(1);
    expect(api.peticiones()).toBe(1);
  });

  test("en Desminado va al lado del tablero; en los demás, en el centro", () => {
    abrir(BUSCAMINAS);
    terminar({ marca: 734 });
    expect(ventana().classList.contains("partida-fin-lado")).toBe(true);
    cleanup();
    abrir(SERPIENTE);
    terminar({ marca: 42 });
    expect(ventana().classList.contains("partida-fin-lado")).toBe(false);
  });
});

describe("las respuestas, estando en Guardando", () => {
  /** Los casos del contrato que llegan a cada estado: su nombre, el estado y lo que enseña. */
  const CASOS: readonly [string, string, () => string | null][] = [
    ["marca-entra-sin-base", "con-puesto", () => recordDe("marca-entra-sin-base")],
    ["marca-entra-con-marcas", "con-puesto", () => recordDe("marca-entra-con-marcas")],
    ["marca-desminado-entra", "con-puesto", () => recordDe("marca-desminado-entra")],
    ["marca-no-entra", "sin-puesto", () => null],
    // Con 503, su mensaje; la marca de cada caso es la que manda la partida.
    ["marca-no-guardada-escritura", "no-guardada", () => mensajeDe("marca-no-guardada-escritura")],
    ["marca-no-guardada-sesion", "no-guardada", () => mensajeDe("marca-no-guardada-sesion")],
    // Con otro estado, el texto de siempre.
    ["marca-no-valida-decimal", "no-guardada", () => TEXTO_NO_GUARDADA],
  ];

  test.each(CASOS)("%s lleva a %s", async (nombre, esperado, texto) => {
    const { juego: id, marca } = peticionDe(nombre);
    abrir(id);
    terminar({ marca });
    expect(estadoFin()).toBe("guardando");
    await responder(nombre);
    await waitFor(() => expect(estadoFin()).toBe(esperado));
    const dicho = texto();
    if (dicho === null) {
      expect(screen.queryByText(/récord|guardar|guardarán/i)).toBeNull();
    } else {
      expect(screen.getByText(dicho)).toBeTruthy();
    }
    // La marca de la partida sigue a la vista.
    expect(ventana().textContent).toContain(
      formatearMarca(marca, id === BUSCAMINAS ? "decimas" : "puntos"),
    );
  });

  test("con otro estado que no es 503 (404), enseña «No se ha podido guardar la marca»", async () => {
    abrir(SERPIENTE);
    terminar({ marca: 42 });
    await responder("marca-juego-desconocido", { peticion: "cualquiera" });
    await waitFor(() => expect(estadoFin()).toBe("no-guardada"));
    expect(screen.getByText(TEXTO_NO_GUARDADA)).toBeTruthy();
  });

  test("si falla la red, enseña «No se ha podido guardar la marca» y pasa a No guardada", async () => {
    abrir(SERPIENTE);
    terminar({ marca: 42 });
    await act(async () => {
      api.fallarRed();
    });
    await waitFor(() => expect(estadoFin()).toBe("no-guardada"));
    expect(screen.getByText(TEXTO_NO_GUARDADA)).toBeTruthy();
  });

  test("a los 5 s sin respuesta, la petición falla y pasa a No guardada", async () => {
    abrir(SERPIENTE);
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    terminar({ marca: 42 });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(4999);
    });
    expect(estadoFin()).toBe("guardando");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(estadoFin()).toBe("no-guardada");
    expect(screen.getByText(TEXTO_NO_GUARDADA)).toBeTruthy();
  });

  test("con el aviso de ventana pequeña encima, la respuesta también cambia la ventana", async () => {
    abrir(SERPIENTE);
    terminar({ marca: 42 });
    act(() => ponerVentana(600, 500));
    expect(screen.getByTestId("partida").getAttribute("data-encima")).toBe("pequena");
    await responder("marca-entra-sin-base");
    await waitFor(() => expect(estadoFin()).toBe("con-puesto"));
    // Con el aviso, ninguna tecla hace nada.
    pulsar("r");
    pulsar("Escape");
    expect(estado()).toBe("terminada");
    expect(JUEGOS_CREADOS).toHaveLength(1);
    expect(ruta()).toBe("/juego/serpiente");
  });
});

describe("las respuestas, estando en Con puesto, Sin puesto o No guardada: se ignoran", () => {
  // Una ventana fuera de Guardando solo recibe la respuesta de una partida abandonada: se abandona
  // con `R` una terminada en Guardando, la nueva llega al estado de la fila y entonces contesta la
  // vieja. Cada columna de respuesta de la tabla (`null` es un fallo de red).
  const LLEGADAS: readonly [string, string | null][] = [
    ["200 con puesto", "marca-entra-con-marcas"],
    ["200 con null", "marca-no-entra"],
    ["503", "marca-no-guardada-sesion"],
    ["otro estado", "marca-no-valida-decimal"],
    ["fallo de red", null],
  ];

  /** Cómo la partida nueva llega a cada estado: su nombre y cómo se llega. */
  const ESTADOS: readonly [string, () => Promise<void>][] = [
    [
      "con-puesto",
      async () => {
        terminar({ marca: 42 });
        // La petición de la partida nueva es la segunda; la primera es la de la abandonada.
        await responder("marca-entra-sin-base", { cual: 1 });
        await waitFor(() => expect(estadoFin()).toBe("con-puesto"));
      },
    ],
    ["sin-puesto", async () => terminar({ marca: 0 })],
    [
      "no-guardada",
      async () => {
        terminar({ marca: 42 });
        await responder("marca-no-guardada-escritura", { cual: 1 });
        await waitFor(() => expect(estadoFin()).toBe("no-guardada"));
      },
    ],
  ];

  test.each(
    ESTADOS.flatMap(([estadoNuevo, llegar]) =>
      LLEGADAS.map(([cual, nombre]) => [estadoNuevo, cual, llegar, nombre] as const),
    ),
  )(
    "en %s, la respuesta de la partida abandonada (%s) se ignora",
    async (esperado, _, llegar, nombre) => {
      abrir(SERPIENTE);
      terminar({ marca: 42 });
      pulsar("r");
      expect(estado()).toBe("en-marcha");
      // La petición de la partida abandonada es la primera pendiente; la de la nueva, la segunda.
      await llegar();
      expect(api.peticiones()).toBe(esperado === "sin-puesto" ? 1 : 2);
      expect(estadoFin()).toBe(esperado);
      const antes = ventana().textContent;
      const peticiones = api.peticiones();
      if (nombre === null) {
        await act(async () => {
          api.fallarRed();
        });
      } else {
        await responder(nombre, { peticion: "cualquiera" });
      }
      await esperarGuardado(0);
      expect(estadoFin()).toBe(esperado);
      expect(ventana().textContent).toBe(antes);
      expect(estado()).toBe("terminada");
      expect(api.peticiones()).toBe(peticiones);
    },
  );
});

describe("R y Esc en cada estado de la ventana de fin", () => {
  /** Cómo se llega a cada estado, desde la partida recién abierta. */
  const ESTADOS: readonly [string, () => Promise<void>][] = [
    ["guardando", async () => terminar({ marca: 42 })],
    [
      "con-puesto",
      async () => {
        terminar({ marca: 42 });
        await responder("marca-entra-sin-base");
        await waitFor(() => expect(estadoFin()).toBe("con-puesto"));
      },
    ],
    ["sin-puesto", async () => terminar({ marca: 0 })],
    [
      "no-guardada",
      async () => {
        terminar({ marca: 42 });
        await responder("marca-no-guardada-escritura");
        await waitFor(() => expect(estadoFin()).toBe("no-guardada"));
      },
    ],
  ];

  test.each(ESTADOS)(
    "%s · R empieza otra partida, sin confirmación y sin otra petición",
    async (_, llegar) => {
      abrir(SERPIENTE);
      await llegar();
      const peticiones = api.peticiones();
      pulsar("r");
      expect(estado()).toBe("en-marcha");
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(JUEGOS_CREADOS).toHaveLength(2);
      expect(juego().semilla).toBe(SEMILLA + 1);
      expect(ruta()).toBe("/juego/serpiente");
      expect(api.peticiones()).toBe(peticiones);
    },
  );

  test.each(ESTADOS)("%s · Esc va al menú, sin confirmación", async (_, llegar) => {
    abrir(SERPIENTE);
    await llegar();
    pulsar("Escape");
    expect(ruta()).toBe("/");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test.each(ESTADOS)("%s · las demás teclas no hacen nada", async (_, llegar) => {
    abrir(SERPIENTE);
    await llegar();
    const peticiones = api.peticiones();
    const antes = [estadoFin(), ventana().textContent, JUEGOS_CREADOS.length, ruta()];
    for (const tecla of ["p", "?", "s", "n", "ArrowLeft", "ArrowUp", " ", "Enter", "v"]) {
      pulsar(tecla);
    }
    expect([estadoFin(), ventana().textContent, JUEGOS_CREADOS.length, ruta()]).toEqual(antes);
    expect(estado()).toBe("terminada");
    expect(api.peticiones()).toBe(peticiones);
  });

  test("R en Guardando: la marca se guarda, pero la respuesta no se enseña", async () => {
    abrir(SERPIENTE);
    terminar({ marca: 42 });
    pulsar("r");
    expect(estado()).toBe("en-marcha");
    await responder("marca-entra-sin-base");
    await esperarGuardado(0);
    expect(guardar).toHaveBeenCalledTimes(1);
    expect(estado()).toBe("en-marcha");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByTestId("partida").getAttribute("data-fin")).toBeNull();
  });

  test("la respuesta de una partida abandonada no toca la nueva, aunque también esté en Guardando", async () => {
    abrir(SERPIENTE);
    terminar({ marca: 42 });
    pulsar("r");
    terminar({ marca: 42 });
    expect(estadoFin()).toBe("guardando");
    expect(api.peticiones()).toBe(2);
    // La más antigua es la de la partida abandonada: no cambia lo que se ve.
    await responder("marca-entra-sin-base");
    await esperarGuardado(0);
    expect(estadoFin()).toBe("guardando");
    // La de la partida actual, sí.
    await responder("marca-entra-con-marcas");
    await waitFor(() => expect(estadoFin()).toBe("con-puesto"));
    expect(screen.getByText(recordDe("marca-entra-con-marcas"))).toBeTruthy();
  });

  test("Esc en Guardando: la respuesta que llega después no rompe nada", async () => {
    abrir(SERPIENTE);
    terminar({ marca: 42 });
    pulsar("Escape");
    expect(ruta()).toBe("/");
    await responder("marca-entra-sin-base");
    await esperarGuardado(0);
    expect(ruta()).toBe("/");
  });
});

describe("lo que no hace ningún POST", () => {
  test("una marca de 0 o ninguna: nace en Sin puesto, sin pedir nada", () => {
    for (const marca of [0, null]) {
      for (const id of [SERPIENTE, BUSCAMINAS]) {
        abrir(id);
        terminar({ marca });
        expect(estadoFin()).toBe("sin-puesto");
        cleanup();
      }
    }
    expect(guardar).not.toHaveBeenCalled();
    expect(api.peticiones()).toBe(0);
  });

  test("abandonar con R y confirmar no guarda nada, ni con una marca que valdría", () => {
    abrir(SERPIENTE);
    // La partida terminaría con 42 a los 0,1 s, pero se abandona antes de que nadie se lo pase.
    prepararFin({ marca: 42 });
    pulsar("r");
    entorno.mover(1);
    pulsar("s");
    expect(JUEGOS_CREADOS).toHaveLength(2);
    expect(JUEGOS_CREADOS[0]?.terminado).toBe(false);
    expect(estado()).toBe("en-marcha");
    pulsar("Escape");
    pulsar("s");
    expect(ruta()).toBe("/");
    expect(guardar).not.toHaveBeenCalled();
    expect(api.peticiones()).toBe(0);
  });

  test("abandonar con R o Esc sin confirmar (N) y seguir jugando tampoco", () => {
    abrir(SERPIENTE);
    pulsar("r");
    pulsar("n");
    pulsar("Escape");
    pulsar("Escape");
    expect(estado()).toBe("en-marcha");
    expect(guardar).not.toHaveBeenCalled();
    expect(api.peticiones()).toBe(0);
  });

  test("salir de la página en marcha no guarda nada", () => {
    abrir(SERPIENTE);
    juego().marcaAlTerminar = 42;
    entorno.mover(1);
    act(() => entorno.provocar());
    act(() => {
      web.router.navigate("/");
    });
    expect(ruta()).toBe("/");
    web.desmontar();
    expect(guardar).not.toHaveBeenCalled();
    expect(api.peticiones()).toBe(0);
  });

  test("con la partida abandonada tras terminar otra, sigue habiendo solo la petición de la terminada", () => {
    abrir(SERPIENTE);
    terminar({ marca: 42 });
    pulsar("r");
    pulsar("r");
    pulsar("s");
    expect(JUEGOS_CREADOS).toHaveLength(3);
    expect(guardar).toHaveBeenCalledTimes(1);
    expect(api.peticiones()).toBe(1);
  });
});
