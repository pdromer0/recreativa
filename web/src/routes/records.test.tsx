// @vitest-environment jsdom
import { act, cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, expectTypeOf, test, vi } from "vitest";
import type { TablaDeJuego } from "../api";
import type { JuegoDelCatalogo } from "../catalogo";
import { formatearFecha } from "../marcas";
import { ponerDobleDeApi } from "../pruebas/api";
import { CATALOGO_DE_PRUEBA } from "../pruebas/catalogo";
import { casoContrato } from "../pruebas/contrato";
import { montarWeb, ponerVentana } from "../pruebas/montar";
import {
  type EstadoRecords,
  type EventoRecords,
  RECORDS_INICIAL,
  transicionRecords,
} from "../records";
import type { Route } from "./+types/records";
import Records from "./records";

beforeEach(() => {
  // jsdom no tiene lienzo 2D: sin contexto, el mueble no pinta.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  ponerVentana(1024, 768);
});

// Testing Library solo limpia por sí sola con `globals`, que está desactivado.
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

// Los datos salen de contrato/records.json. En «records-con-marcas» (el orden de la respuesta es
// serpiente, buscaminas, bloques y marcianos): serpiente tiene 3 marcas, buscaminas 2, bloques 1 y
// marcianos ninguna.
const CON_MARCAS = "records-con-marcas";
const SIN_MARCAS = "records-sin-aviso";

function tablasDe(nombre: string): readonly TablaDeJuego[] {
  return (casoContrato(nombre).respuesta.cuerpo as { juegos: TablaDeJuego[] }).juegos;
}

function marcasDelContrato(id: string): TablaDeJuego["marcas"] {
  const tabla = tablasDe(CON_MARCAS).find((otra) => otra.id === id);
  if (!tabla) {
    throw new Error(`«records-con-marcas» no trae «${id}»`);
  }
  return tabla.marcas;
}

/** `AAAA-MM-DD` → `DD/MM/AAAA`, calculado aquí y no con el código que se prueba. */
function fecha(valor: string): string {
  return valor.split("-").reverse().join("/");
}

/**
 * Un catálogo de prueba con ids del contrato, en un orden que no es el de la respuesta: primero un
 * juego sin marcas, luego uno con 3 (puntos) y uno con 2 (décimas de segundo). `bloques`, que la
 * respuesta trae con una marca, no está en él.
 */
const CATALOGO: readonly JuegoDelCatalogo[] = [
  { ...(CATALOGO_DE_PRUEBA[0] as JuegoDelCatalogo), id: "marcianos", nombre: "Marcianos" },
  { ...(CATALOGO_DE_PRUEBA[0] as JuegoDelCatalogo), id: "serpiente", nombre: "Víbora" },
  { ...(CATALOGO_DE_PRUEBA[1] as JuegoDelCatalogo), id: "buscaminas", nombre: "Desminado" },
];

const NOMBRES = CATALOGO.map((juego) => juego.nombre);

function abrir(catalogo: readonly JuegoDelCatalogo[] = CATALOGO) {
  const api = ponerDobleDeApi();
  const web = montarWeb({ catalogo, ruta: "/records" });
  return { api, web };
}

/** El estado de la página (`data-estado`). */
function estado(): string | null {
  return screen.getByTestId("records").getAttribute("data-estado");
}

function ruta(): string {
  return screen.getByTestId("ruta").textContent ?? "";
}

/** El juego que se ve (su `h3`), o `null` si no hay (catálogo vacío, o sin datos). */
function juegoVisible(): string | null {
  return screen.queryByRole("heading", { level: 3 })?.textContent ?? null;
}

/** Las filas de la tabla de marcas que se ve: [puesto, marca, fecha]. */
function filas(): string[][] {
  const tabla = screen.queryByRole("table");
  if (!tabla) {
    return [];
  }
  return within(tabla)
    .getAllByRole("row")
    .slice(1)
    .map((fila) =>
      within(fila)
        .getAllByRole("cell")
        .map((celda) => celda.textContent ?? ""),
    );
}

function textoDe(nombre: string): boolean {
  return screen.queryByText(nombre) !== null;
}

function hayReintentar(): boolean {
  return screen.queryByRole("button", { name: "Reintentar" }) !== null;
}

/** Espera a que llegue la respuesta y la página la pinte. */
async function respondiendo(api: ReturnType<typeof ponerDobleDeApi>, caso: string) {
  await act(async () => api.responder(caso));
}

/** Los tres estados de la página. */
type Fila = "cargando" | "con-datos" | "con-error";

/** Lleva la página a uno de sus tres estados, con el catálogo de prueba. */
async function llevarA(fila: Fila) {
  const montada = abrir();
  if (fila === "con-datos") {
    await respondiendo(montada.api, CON_MARCAS);
  } else if (fila === "con-error") {
    await act(async () => montada.api.fallarRed());
  }
  expect(estado()).toBe(fila);
  return montada;
}

test("los tipos de la ruta se generan y los cumple la página", () => {
  // `Route` sale de `react-router typegen`: sin él, `npm run typecheck` falla aquí.
  expectTypeOf(Records).toExtend<(props: Route.ComponentProps) => unknown>();
});

describe("la tabla de estados, sin la página", () => {
  const tablas = tablasDe(CON_MARCAS);
  const CARGANDO: EstadoRecords = { tipo: "cargando" };
  const ERROR: EstadoRecords = { tipo: "con-error" };
  const datos = (indice: number): EstadoRecords => ({ tipo: "con-datos", tablas, indice });
  const PAGINAS = 3;

  test("se empieza en Cargando", () => {
    expect(RECORDS_INICIAL).toEqual(CARGANDO);
  });

  // [estado, evento, estado siguiente]: una por celda de la tabla de «Récords» de hito-2.md.
  const CELDAS: [string, EstadoRecords, EventoRecords, EstadoRecords][] = [
    ["Cargando · llegan las tablas", CARGANDO, { tipo: "llegan", tablas }, datos(0)],
    ["Cargando · falla la carga", CARGANDO, { tipo: "falla" }, ERROR],
    ["Cargando · Reintentar (no hay botón)", CARGANDO, { tipo: "reintentar" }, CARGANDO],
    ["Cargando · ←", CARGANDO, { tipo: "anterior" }, CARGANDO],
    ["Cargando · →", CARGANDO, { tipo: "siguiente" }, CARGANDO],
    ["Con datos · llegan las tablas", datos(1), { tipo: "llegan", tablas: [] }, datos(1)],
    ["Con datos · falla la carga", datos(1), { tipo: "falla" }, datos(1)],
    ["Con datos · Reintentar (no hay botón)", datos(1), { tipo: "reintentar" }, datos(1)],
    ["Con datos · ← en el medio", datos(1), { tipo: "anterior" }, datos(0)],
    ["Con datos · → en el medio", datos(1), { tipo: "siguiente" }, datos(2)],
    ["Con datos · ← en el primero", datos(0), { tipo: "anterior" }, datos(0)],
    ["Con datos · → en el último", datos(PAGINAS - 1), { tipo: "siguiente" }, datos(PAGINAS - 1)],
    ["Con error · llegan las tablas", ERROR, { tipo: "llegan", tablas }, ERROR],
    ["Con error · falla la carga", ERROR, { tipo: "falla" }, ERROR],
    ["Con error · Reintentar", ERROR, { tipo: "reintentar" }, CARGANDO],
    ["Con error · ←", ERROR, { tipo: "anterior" }, ERROR],
    ["Con error · →", ERROR, { tipo: "siguiente" }, ERROR],
  ];

  test.each(CELDAS)("%s", (_nombre, antes, evento, despues) => {
    expect(transicionRecords(antes, evento, PAGINAS)).toEqual(despues);
  });

  test("con el catálogo vacío, ← y → no hacen nada", () => {
    expect(transicionRecords(datos(0), { tipo: "siguiente" }, 0)).toEqual(datos(0));
    expect(transicionRecords(datos(0), { tipo: "anterior" }, 0)).toEqual(datos(0));
  });
});

describe("los estados en la página", () => {
  test("al abrirla, pide los datos y está en Cargando, sin texto de estado", () => {
    const { api } = abrir();
    expect(estado()).toBe("cargando");
    expect(api.peticiones()).toBe(1);
    expect(api.hechas()[0]).toMatchObject({ url: "/api/records", metodo: "GET" });
    expect(juegoVisible()).toBeNull();
    expect(hayReintentar()).toBe(false);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Récords");
  });

  test("llegan las tablas: Con datos, con el primer juego del catálogo", async () => {
    const { api } = abrir();
    await respondiendo(api, CON_MARCAS);
    expect(estado()).toBe("con-datos");
    expect(juegoVisible()).toBe(NOMBRES[0]);
    expect(hayReintentar()).toBe(false);
  });

  // La carga falla con la red, con un estado que no es 200 (un caso del contrato) o a los 5 s.
  const FALLOS: [string, (api: ReturnType<typeof ponerDobleDeApi>) => Promise<void>][] = [
    ["la red", async (api) => api.fallarRed()],
    ["un 403 del contrato", async (api) => api.responder("host-ajeno", { peticion: "cualquiera" })],
    [
      "los 5 s",
      async () => {
        await vi.advanceTimersByTimeAsync(5000);
      },
    ],
  ];

  test.each(FALLOS)(
    "falla la carga por %s: Con error, con su texto y «Reintentar»",
    async (_n, fallar) => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      const { api } = abrir();
      await act(async () => fallar(api));
      expect(estado()).toBe("con-error");
      expect(textoDe("No se pueden cargar los récords")).toBe(true);
      expect(hayReintentar()).toBe(true);
      expect(juegoVisible()).toBeNull();
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Reintentar" }));
    },
  );

  test("Enter reintenta en Con error: pasa a Cargando, pide otra vez y sin botón", async () => {
    const usuario = userEvent.setup();
    const { api } = await llevarA("con-error");
    await usuario.keyboard("{Enter}");
    expect(estado()).toBe("cargando");
    expect(api.peticiones()).toBe(2);
    expect(hayReintentar()).toBe(false);
    await respondiendo(api, CON_MARCAS);
    expect(estado()).toBe("con-datos");
  });

  test("el clic en «Reintentar» también reintenta", async () => {
    const usuario = userEvent.setup();
    const { api } = await llevarA("con-error");
    await usuario.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(estado()).toBe("cargando");
    expect(api.peticiones()).toBe(2);
  });

  test("mantener Enter reintenta una sola vez", async () => {
    const usuario = userEvent.setup();
    const { api } = await llevarA("con-error");
    await usuario.keyboard("{Enter>3/}");
    expect(api.peticiones()).toBe(2);
  });

  test("dos Enter seguidos reintentan una sola vez: el segundo ya es de Cargando", async () => {
    const usuario = userEvent.setup();
    const { api } = await llevarA("con-error");
    await usuario.keyboard("{Enter}{Enter}");
    expect(estado()).toBe("cargando");
    expect(api.peticiones()).toBe(2);
  });

  test("tras otro fallo, Con error vuelve a ofrecer «Reintentar»", async () => {
    const usuario = userEvent.setup();
    const { api } = await llevarA("con-error");
    await usuario.keyboard("{Enter}");
    await act(async () => api.fallarRed());
    expect(estado()).toBe("con-error");
    expect(hayReintentar()).toBe(true);
  });

  // Las celdas «Enter» de las filas sin botón, y ← → de las filas sin juegos, con el teclado.
  test.each([
    ["Cargando", "cargando"],
    ["Con datos", "con-datos"],
  ] as const)("%s: Enter no hace nada", async (_n, fila) => {
    const usuario = userEvent.setup();
    const { api } = await llevarA(fila);
    await usuario.keyboard("{Enter}");
    expect(estado()).toBe(fila);
    expect(api.peticiones()).toBe(1);
  });

  test.each([
    ["Cargando", "cargando"],
    ["Con error", "con-error"],
  ] as const)("%s: ← y → no hacen nada", async (_n, fila) => {
    const usuario = userEvent.setup();
    const { api } = await llevarA(fila);
    await usuario.keyboard("{ArrowRight}{ArrowLeft}{ArrowRight}");
    expect(estado()).toBe(fila);
    expect(api.peticiones()).toBe(1);
    expect(juegoVisible()).toBeNull();
    // Y lo que llegue después sigue su camino: en Cargando, las tablas llegan y se ve el primero.
    if (fila === "cargando") {
      await respondiendo(api, CON_MARCAS);
      expect(juegoVisible()).toBe(NOMBRES[0]);
    }
  });

  test.each([
    ["Cargando", "cargando"],
    ["Con datos", "con-datos"],
    ["Con error", "con-error"],
  ] as const)("%s: Esc vuelve al menú", async (_n, fila) => {
    const usuario = userEvent.setup();
    await llevarA(fila);
    expect(ruta()).toBe("/records");
    await usuario.keyboard("{Escape}");
    expect(ruta()).toBe("/");
  });

  test.each([
    ["Cargando", "cargando"],
    ["Con datos", "con-datos"],
    ["Con error", "con-error"],
  ] as const)("%s: abrir la página otra vez pide los datos y pasa a Cargando", async (_n, fila) => {
    const { api, web } = await llevarA(fila);
    await act(() => web.router.navigate("/"));
    await act(() => web.router.navigate("/records"));
    expect(estado()).toBe("cargando");
    expect(api.peticiones()).toBe(2);
    expect(juegoVisible()).toBeNull();
  });

  test("la respuesta de una visita anterior no pisa la nueva", async () => {
    const { api, web } = abrir();
    await act(() => web.router.navigate("/"));
    await act(() => web.router.navigate("/records"));
    expect(api.peticiones()).toBe(2);
    // Llega la primera (la de la visita cerrada): se descarta y se sigue en Cargando.
    await act(async () => api.responder(CON_MARCAS, { cual: 0 }));
    expect(estado()).toBe("cargando");
    await act(async () => api.fallarRed());
    expect(estado()).toBe("con-error");
  });

  test("con Ctrl, Alt o Meta no se atiende ninguna tecla", async () => {
    const usuario = userEvent.setup();
    const { api } = await llevarA("con-datos");
    for (const modificador of ["Control", "Alt", "Meta"]) {
      await usuario.keyboard(`{${modificador}>}{ArrowRight}{Escape}{/${modificador}}`);
      expect(juegoVisible(), modificador).toBe(NOMBRES[0]);
      expect(ruta(), modificador).toBe("/records");
    }
    expect(api.peticiones()).toBe(1);
  });

  test("con la ventana pequeña no responde nada, tampoco el clic en «Reintentar»", async () => {
    const usuario = userEvent.setup();
    const { api } = await llevarA("con-error");
    act(() => ponerVentana(600, 500));
    await usuario.keyboard("{Enter}{Escape}");
    expect(estado()).toBe("con-error");
    expect(ruta()).toBe("/records");
    await usuario.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(estado()).toBe("con-error");
    expect(api.peticiones()).toBe(1);
  });
});

describe("los juegos", () => {
  test("uno por página, en el orden del catálogo (no el de la respuesta), con tope en los extremos", async () => {
    const usuario = userEvent.setup();
    const { api } = abrir();
    await respondiendo(api, CON_MARCAS);
    const vistos: (string | null)[] = [juegoVisible()];
    for (let i = 0; i < NOMBRES.length + 2; i++) {
      await usuario.keyboard("{ArrowRight}");
      vistos.push(juegoVisible());
    }
    // Al final se queda en el último: no da la vuelta, y `bloques` (fuera del catálogo) no sale.
    expect(vistos).toEqual([...NOMBRES, NOMBRES[2], NOMBRES[2], NOMBRES[2]]);
    const atras: (string | null)[] = [];
    for (let i = 0; i < NOMBRES.length + 2; i++) {
      await usuario.keyboard("{ArrowLeft}");
      atras.push(juegoVisible());
    }
    expect(atras).toEqual([NOMBRES[1], NOMBRES[0], NOMBRES[0], NOMBRES[0], NOMBRES[0]]);
    expect(api.peticiones()).toBe(1);
  });

  test("pasa de un juego sin marcas a uno con marcas y vuelve", async () => {
    const usuario = userEvent.setup();
    const { api } = abrir();
    await respondiendo(api, CON_MARCAS);
    // Marcianos: la respuesta lo trae con la lista vacía.
    expect(juegoVisible()).toBe("Marcianos");
    expect(filas()).toEqual([]);
    expect(textoDe("Sin marcas")).toBe(true);
    await usuario.keyboard("{ArrowRight}");
    expect(juegoVisible()).toBe("Víbora");
    expect(filas().length).toBeGreaterThan(0);
    expect(textoDe("Sin marcas")).toBe(false);
    await usuario.keyboard("{ArrowLeft}");
    expect(juegoVisible()).toBe("Marcianos");
    expect(filas()).toEqual([]);
    expect(textoDe("Sin marcas")).toBe(true);
  });

  test("puesto, marca con su formato y fecha DD/MM/AAAA, con marcas del contrato", async () => {
    const usuario = userEvent.setup();
    const { api } = abrir();
    await respondiendo(api, CON_MARCAS);
    await usuario.keyboard("{ArrowRight}");
    // Víbora, en puntos: de las marcas del contrato, con puestos 1, 2 y 3 (un empate no lo cambia).
    const serpiente = marcasDelContrato("serpiente");
    expect(serpiente).toHaveLength(3);
    expect(filas()).toEqual(
      serpiente.map((marca, i) => [String(i + 1), `${marca.marca} puntos`, fecha(marca.fecha)]),
    );
    expect(filas()).toEqual([
      ["1", "42 puntos", "21/12/2026"],
      ["2", "42 puntos", "22/12/2026"],
      ["3", "30 puntos", "20/12/2026"],
    ]);
    // Desminado, en décimas de segundo: 734 → «73,4 s» y 812 → «81,2 s».
    await usuario.keyboard("{ArrowRight}");
    expect(juegoVisible()).toBe("Desminado");
    expect(filas()).toEqual([
      ["1", "73,4 s", "22/12/2026"],
      ["2", "81,2 s", "21/12/2026"],
    ]);
  });

  test("un juego del catálogo que la respuesta no trae enseña «Sin marcas»", async () => {
    const { api } = abrir(CATALOGO_DE_PRUEBA);
    await respondiendo(api, CON_MARCAS);
    expect(juegoVisible()).toBe(CATALOGO_DE_PRUEBA[0]?.nombre);
    expect(textoDe("Sin marcas")).toBe(true);
    expect(filas()).toEqual([]);
  });

  test("con todas las tablas vacías, el primer juego enseña «Sin marcas»", async () => {
    const { api } = abrir();
    await respondiendo(api, SIN_MARCAS);
    expect(juegoVisible()).toBe(NOMBRES[0]);
    expect(textoDe("Sin marcas")).toBe(true);
  });

  test("con el catálogo vacío se ve «Sin marcas» y ← y → no hacen nada", async () => {
    const usuario = userEvent.setup();
    const { api } = abrir([]);
    await respondiendo(api, CON_MARCAS);
    expect(estado()).toBe("con-datos");
    expect(juegoVisible()).toBeNull();
    expect(filas()).toEqual([]);
    expect(textoDe("Sin marcas")).toBe(true);
    await usuario.keyboard("{ArrowRight}{ArrowRight}{ArrowLeft}");
    expect(estado()).toBe("con-datos");
    expect(textoDe("Sin marcas")).toBe(true);
    expect(ruta()).toBe("/records");
    await usuario.keyboard("{Escape}");
    expect(ruta()).toBe("/");
  });

  test("las teclas que enseña la página dicen lo que hace cada estado", async () => {
    const { api } = abrir();
    const teclas = () => document.querySelector(".records-teclas")?.textContent;
    expect(teclas()).toBe("Esc: menú");
    await respondiendo(api, CON_MARCAS);
    expect(teclas()).toBe("← →: otro juego · Esc: menú");
  });
});

describe("formatearFecha", () => {
  test("pone día, mes y año", () => {
    expect(formatearFecha("2026-12-23")).toBe("23/12/2026");
  });

  test("lo que no tiene la forma del contrato se enseña tal cual", () => {
    expect(formatearFecha("23/12/2026")).toBe("23/12/2026");
    expect(formatearFecha("")).toBe("");
  });
});
