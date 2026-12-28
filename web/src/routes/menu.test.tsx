// @vitest-environment jsdom
import { act, cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, expectTypeOf, test, vi } from "vitest";
import { leerAvisoDelArranque } from "../api";
import { crearAlmacenAviso, type EstadoAviso } from "../aviso";
import { CATALOGO } from "../catalogo";
import { ponerDobleDeApi } from "../pruebas/api";
import { CATALOGO_DE_PRUEBA } from "../pruebas/catalogo";
import { casoContrato } from "../pruebas/contrato";
import { montarWeb, ponerVentana } from "../pruebas/montar";
import type { Route } from "./+types/menu";
import Menu from "./menu";

const SIN_SERVIDOR = "No se puede hablar con el servidor: los récords no se guardarán";

beforeEach(() => {
  // jsdom no tiene lienzo 2D: sin contexto, el mueble no pinta.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  ponerVentana(1024, 768);
});

// Testing Library solo limpia por sí sola con `globals`, que está desactivado.
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function opciones(): HTMLElement[] {
  return within(screen.getByRole("list", { name: "Menú" })).getAllByRole("button");
}

function nombres(): string[] {
  return opciones().map((opcion) => opcion.textContent ?? "");
}

function senalada(): string {
  const marcadas = opciones().filter((opcion) => opcion.getAttribute("aria-current") === "true");
  expect(marcadas).toHaveLength(1);
  return marcadas[0]?.textContent ?? "";
}

function ruta(): string {
  return screen.getByTestId("ruta").textContent ?? "";
}

function ayudaAbierta(): boolean {
  return screen.queryByRole("dialog") !== null;
}

function avisoVentana(): boolean {
  return screen.queryByRole("alert") !== null;
}

/** Las filas de un grupo de la ayuda: [teclas, descripción]. */
function filasDe(titulo: string): string[][] {
  const grupo = within(screen.getByRole("dialog")).getByRole("heading", { name: titulo });
  const seccion = grupo.closest("section");
  if (!seccion) {
    throw new Error(`El grupo «${titulo}» no está en una sección`);
  }
  return [...seccion.querySelectorAll(".ayuda-fila")].map((fila) => [
    fila.querySelector("dt")?.textContent ?? "",
    fila.querySelector("dd")?.textContent ?? "",
  ]);
}

const RECORDS = "Récords";
const JUEGOS = CATALOGO_DE_PRUEBA.map((juego) => juego.nombre);

test("los tipos de la ruta se generan y los cumple la página", () => {
  // `Route` sale de `react-router typegen`: sin él, `npm run typecheck` falla aquí.
  expectTypeOf(Menu).toExtend<(props: Route.ComponentProps) => unknown>();
  expectTypeOf<Route.ComponentProps["loaderData"]>().toBeUndefined();
});

describe("opciones", () => {
  test("lista los juegos del catálogo en su orden y «Récords», con el primero señalado", () => {
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    expect(nombres()).toEqual([...JUEGOS, RECORDS]);
    expect(senalada()).toBe(JUEGOS[0]);
    expect(document.activeElement).toBe(opciones()[0]);
  });

  test("con el catálogo real, enseña sus juegos y «Récords» (vacío, solo «Récords»)", () => {
    montarWeb({ catalogo: CATALOGO });
    const esperados = [...CATALOGO.map((juego) => juego.nombre), RECORDS];
    expect(nombres()).toEqual(esperados);
    expect(senalada()).toBe(esperados[0]);
  });

  test("↑ y ↓ mueven la señal y el foco y se paran en los extremos", async () => {
    const usuario = userEvent.setup();
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    const todas = [...JUEGOS, RECORDS];
    await usuario.keyboard("{ArrowUp}");
    expect(senalada()).toBe(todas[0]);
    for (let i = 1; i < todas.length; i++) {
      await usuario.keyboard("{ArrowDown}");
      expect(senalada()).toBe(todas[i]);
      expect(document.activeElement?.textContent).toBe(todas[i]);
    }
    await usuario.keyboard("{ArrowDown}{ArrowDown}");
    expect(senalada()).toBe(RECORDS);
    for (let i = todas.length - 2; i >= 0; i--) {
      await usuario.keyboard("{ArrowUp}");
      expect(senalada()).toBe(todas[i]);
    }
    await usuario.keyboard("{ArrowUp}");
    expect(senalada()).toBe(todas[0]);
  });

  test.each<[string, number, string]>([
    ...CATALOGO_DE_PRUEBA.map((juego, indice): [string, number, string] => [
      juego.nombre,
      indice,
      `/juego/${juego.id}`,
    ]),
    [RECORDS, CATALOGO_DE_PRUEBA.length, "/records"],
  ])("Enter sobre «%s» lleva a su ruta", async (_nombre, indice, destino) => {
    const usuario = userEvent.setup();
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    for (let i = 0; i < indice; i++) {
      await usuario.keyboard("{ArrowDown}");
    }
    await usuario.keyboard("{Enter}");
    expect(ruta()).toBe(destino);
  });

  test("Tab y Mayús+Tab mueven el foco por las opciones y la señal le sigue", async () => {
    const usuario = userEvent.setup();
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    const todas = [...JUEGOS, RECORDS];
    for (let i = 1; i < todas.length; i++) {
      await usuario.tab();
      expect(document.activeElement).toBe(opciones()[i]);
      expect(senalada()).toBe(todas[i]);
    }
    for (let i = todas.length - 2; i >= 0; i--) {
      await usuario.tab({ shift: true });
      expect(document.activeElement).toBe(opciones()[i]);
      expect(senalada()).toBe(todas[i]);
    }
    // Enter elige la opción a la que se llegó con Tab.
    await usuario.tab();
    await usuario.keyboard("{Enter}");
    expect(ruta()).toBe(`/juego/${CATALOGO_DE_PRUEBA[1]?.id}`);
  });

  test.each(["/otra/cosa", "/juego/no-existe", "/juego", "/records/x"])(
    "una ruta desconocida (%s) lleva al menú",
    (desconocida) => {
      montarWeb({ catalogo: CATALOGO_DE_PRUEBA, ruta: desconocida });
      expect(ruta()).toBe("/");
      expect(nombres()).toEqual([...JUEGOS, RECORDS]);
    },
  );
});

describe("ayuda", () => {
  test("? sobre un juego sin teclas propias abre sus teclas comunes, con V", async () => {
    const usuario = userEvent.setup();
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    await usuario.keyboard("?");
    const ayuda = screen.getByRole("dialog");
    within(ayuda).getByRole("heading", { name: `Ayuda: ${JUEGOS[0]}` });
    expect(filasDe("Teclas comunes")).toEqual([
      ["← → ↑ ↓", "Moverse"],
      ["P", "Pausar y reanudar"],
      ["R", "Reiniciar la partida"],
      ["Esc", "Salir al menú"],
      ["?", "Abrir y cerrar la ayuda"],
      ["V", "Quitar o devolver el sonido"],
    ]);
    expect(within(ayuda).queryByRole("heading", { name: /^Teclas de/ })).toBeNull();
  });

  test("? sobre un juego que sustituye ↑ da sus propias y quita ↑ de las comunes", async () => {
    const usuario = userEvent.setup();
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    await usuario.keyboard("{ArrowDown}?");
    const juego = CATALOGO_DE_PRUEBA[1];
    within(screen.getByRole("dialog")).getByRole("heading", { name: `Ayuda: ${juego?.nombre}` });
    expect(filasDe("Teclas comunes")).toEqual([
      ["← → ↓", "Moverse"],
      ["P", "Pausar y reanudar"],
      ["R", "Reiniciar la partida"],
      ["Esc", "Salir al menú"],
      ["?", "Abrir y cerrar la ayuda"],
      ["V", "Quitar o devolver el sonido"],
    ]);
    expect(filasDe(`Teclas de ${juego?.nombre}`)).toEqual([
      ["↑", "Girar la pieza"],
      ["Espacio", "Dejar caer la pieza"],
    ]);
  });

  test.each(["?", "{Escape}"])("%s cierra la ayuda", async (tecla) => {
    const usuario = userEvent.setup();
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    await usuario.keyboard("?");
    expect(ayudaAbierta()).toBe(true);
    await usuario.keyboard(tecla);
    expect(ayudaAbierta()).toBe(false);
    expect(senalada()).toBe(JUEGOS[0]);
  });
});

// La tabla de lo que hay encima del menú (hito-2.md, «Base de la web»), fila a fila.
describe("encima del menú", () => {
  test("Menú: las teclas funcionan; ? abre la ayuda de un juego y no la de «Récords»; Esc no hace nada; encoger pone el aviso", async () => {
    const usuario = userEvent.setup();
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    await usuario.keyboard("{ArrowDown}");
    expect(senalada()).toBe(JUEGOS[1]);
    await usuario.keyboard("{Escape}");
    expect(ruta()).toBe("/");
    expect(ayudaAbierta()).toBe(false);
    expect(senalada()).toBe(JUEGOS[1]);
    await usuario.keyboard("{ArrowDown}?");
    expect(senalada()).toBe(RECORDS);
    expect(ayudaAbierta()).toBe(false);
    await usuario.keyboard("{ArrowUp}?");
    expect(ayudaAbierta()).toBe(true);
    await usuario.keyboard("?");
    act(() => ponerVentana(639, 720));
    expect(avisoVentana()).toBe(true);
    expect(nombres()).toEqual([...JUEGOS, RECORDS]);
  });

  test("Ayuda: ↑, ↓, Enter, Tab y Mayús+Tab no hacen nada; ? y Esc la cierran; encoger pone el aviso encima", async () => {
    const usuario = userEvent.setup();
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    await usuario.keyboard("?");
    const foco = document.activeElement;
    for (const tecla of [
      "{ArrowDown}",
      "{ArrowUp}",
      "{Enter}",
      "{Tab}",
      "{Shift>}{Tab}{/Shift}",
      " ",
    ]) {
      await usuario.keyboard(tecla);
      expect(ayudaAbierta(), tecla).toBe(true);
      expect(senalada(), tecla).toBe(JUEGOS[0]);
      expect(document.activeElement, tecla).toBe(foco);
      expect(ruta(), tecla).toBe("/");
    }
    act(() => ponerVentana(1024, 539));
    expect(avisoVentana()).toBe(true);
    expect(ayudaAbierta()).toBe(true);
  });

  test.each([
    ["la ayuda", true],
    ["el aviso de ventana pequeña", false],
  ])("con %s encima, un clic en una opción no la elige", async (_encima, conAyuda) => {
    const usuario = userEvent.setup();
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    if (conAyuda) {
      await usuario.keyboard("?");
    } else {
      act(() => ponerVentana(600, 500));
    }
    // Como el clic que algunos navegadores sacan de Espacio al soltarla, sobre el botón con foco.
    act(() => opciones()[0]?.click());
    expect(ruta()).toBe("/");
  });

  test("las teclas con Ctrl, Alt o Meta son del navegador, no del menú", async () => {
    const usuario = userEvent.setup();
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    for (const modificador of ["Control", "Alt", "Meta"]) {
      await usuario.keyboard(`{${modificador}>}{ArrowDown}?{/${modificador}}`);
      expect(senalada(), modificador).toBe(JUEGOS[0]);
      expect(ayudaAbierta(), modificador).toBe(false);
      expect(ruta(), modificador).toBe("/");
    }
  });

  test.each([
    ["el menú", false],
    ["la ayuda", true],
  ])(
    "Ventana pequeña sobre %s: ninguna tecla hace nada; encoger más no cambia nada; agrandar deja lo de debajo",
    async (_debajo, conAyuda) => {
      const usuario = userEvent.setup();
      montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
      if (conAyuda) {
        await usuario.keyboard("?");
      }
      act(() => ponerVentana(600, 500));
      expect(avisoVentana()).toBe(true);
      const foco = document.activeElement;
      for (const tecla of [
        "{ArrowDown}",
        "{ArrowUp}",
        "{Enter}",
        "{Tab}",
        "{Shift>}{Tab}{/Shift}",
        "?",
        "{Escape}",
        " ",
        "{Control>}{Enter}{/Control}",
        "{Alt>}{Escape}{/Alt}",
        "{Meta>}?{/Meta}",
      ]) {
        await usuario.keyboard(tecla);
        expect(avisoVentana(), tecla).toBe(true);
        expect(ayudaAbierta(), tecla).toBe(conAyuda);
        expect(senalada(), tecla).toBe(JUEGOS[0]);
        expect(document.activeElement, tecla).toBe(foco);
        expect(ruta(), tecla).toBe("/");
      }
      act(() => ponerVentana(500, 400));
      expect(avisoVentana()).toBe(true);
      expect(ayudaAbierta()).toBe(conAyuda);
      act(() => ponerVentana(640, 540));
      expect(avisoVentana()).toBe(false);
      expect(ayudaAbierta()).toBe(conAyuda);
      // Las teclas vuelven a responder.
      await usuario.keyboard(conAyuda ? "{Escape}" : "{ArrowDown}");
      expect(ayudaAbierta()).toBe(false);
      expect(senalada()).toBe(conAyuda ? JUEGOS[0] : JUEGOS[1]);
    },
  );

  test("abrir el menú con la ventana ya pequeña empieza con el aviso y el menú debajo", async () => {
    const usuario = userEvent.setup();
    ponerVentana(800, 500);
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    expect(avisoVentana()).toBe(true);
    expect(nombres()).toEqual([...JUEGOS, RECORDS]);
    await usuario.keyboard("{ArrowDown}?");
    expect(senalada()).toBe(JUEGOS[0]);
    expect(ayudaAbierta()).toBe(false);
    act(() => ponerVentana(800, 600));
    expect(avisoVentana()).toBe(false);
    expect(ayudaAbierta()).toBe(false);
  });
});

// La tabla de estados del aviso del arranque, con un doble de la API que responde con los ejemplos de
// contrato/records.json o falla como sin red.
describe("aviso del arranque", () => {
  const AVISO_DANADA = (
    casoContrato("records-aviso-base-danada").respuesta.cuerpo as { aviso: string }
  ).aviso;

  type Fila = EstadoAviso["tipo"];
  const TEXTO: Record<Fila, string> = {
    cargando: "",
    "sin-aviso": "",
    "con-aviso": AVISO_DANADA,
    "sin-servidor": SIN_SERVIDOR,
  };

  /** Monta el menú y lo lleva al estado de la fila con el doble de la API. */
  async function llevarA(fila: Fila) {
    const api = ponerDobleDeApi();
    const almacen = crearAlmacenAviso(leerAvisoDelArranque);
    const web = montarWeb({ catalogo: CATALOGO_DE_PRUEBA, almacen });
    expect(api.peticiones()).toBe(1);
    if (fila === "sin-aviso") {
      api.responder("records-sin-aviso");
    } else if (fila === "con-aviso") {
      api.responder("records-aviso-base-danada");
    } else if (fila === "sin-servidor") {
      api.fallarRed();
    }
    await vi.waitFor(() => expect(almacen.estado().tipo).toBe(fila));
    comprobar(almacen.estado().tipo, fila);
    return { api, almacen, web };
  }

  function comprobar(estado: Fila, esperado: Fila) {
    expect(estado).toBe(esperado);
    expect(screen.getByRole("status").textContent).toBe(TEXTO[esperado]);
  }

  test("sin respuesta a los 5 s, la petición falla y pasa a Sin servidor; antes, sigue en Cargando", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const api = ponerDobleDeApi();
      const almacen = crearAlmacenAviso(leerAvisoDelArranque);
      montarWeb({ catalogo: CATALOGO_DE_PRUEBA, almacen });
      await act(() => vi.advanceTimersByTimeAsync(4999));
      comprobar(almacen.estado().tipo, "cargando");
      await act(() => vi.advanceTimersByTimeAsync(1));
      comprobar(almacen.estado().tipo, "sin-servidor");
      expect(api.peticiones()).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  /** Lo que debe pasar en cada fila con cada evento: el estado al que lleva y si pide otra vez. */
  const FILAS: readonly [
    Fila,
    { abrir: Fila; pideAlAbrir: boolean; sinAviso: Fila; conAviso: Fila; fallo: Fila },
  ][] = [
    [
      "cargando",
      {
        abrir: "cargando",
        pideAlAbrir: false,
        sinAviso: "sin-aviso",
        conAviso: "con-aviso",
        fallo: "sin-servidor",
      },
    ],
    [
      "sin-aviso",
      {
        abrir: "cargando",
        pideAlAbrir: true,
        sinAviso: "sin-aviso",
        conAviso: "sin-aviso",
        fallo: "sin-aviso",
      },
    ],
    [
      "con-aviso",
      {
        abrir: "cargando",
        pideAlAbrir: true,
        sinAviso: "con-aviso",
        conAviso: "con-aviso",
        fallo: "con-aviso",
      },
    ],
    [
      "sin-servidor",
      {
        abrir: "cargando",
        pideAlAbrir: true,
        sinAviso: "sin-servidor",
        conAviso: "sin-servidor",
        fallo: "sin-servidor",
      },
    ],
  ];

  describe.each(FILAS)("%s", (fila, esperado) => {
    test("se abre el menú", async () => {
      const { api, almacen, web } = await llevarA(fila);
      // Se sale a una página que no pide nada (no a «Récords», que pide sus tablas) y se vuelve.
      await act(() => web.router.navigate(`/juego/${CATALOGO_DE_PRUEBA[0]?.id}`));
      await act(() => web.router.navigate("/"));
      expect(api.peticiones()).toBe(esperado.pideAlAbrir ? 2 : 1);
      comprobar(almacen.estado().tipo, esperado.abrir);
    });

    test("llega la respuesta sin aviso", async () => {
      const { api, almacen } = await llevarA(fila);
      if (fila === "cargando") {
        api.responder("records-sin-aviso");
        await vi.waitFor(() => expect(almacen.estado().tipo).not.toBe("cargando"));
      } else {
        act(() => almacen.despachar({ tipo: "respuesta", aviso: null }));
      }
      comprobar(almacen.estado().tipo, esperado.sinAviso);
    });

    test("llega la respuesta con aviso", async () => {
      const { api, almacen } = await llevarA(fila);
      if (fila === "cargando") {
        api.responder("records-aviso-base-danada");
        await vi.waitFor(() => expect(almacen.estado().tipo).not.toBe("cargando"));
      } else {
        act(() => almacen.despachar({ tipo: "respuesta", aviso: AVISO_DANADA }));
      }
      comprobar(almacen.estado().tipo, esperado.conAviso);
    });

    test("falla la petición", async () => {
      const { api, almacen } = await llevarA(fila);
      if (fila === "cargando") {
        api.fallarRed();
        await vi.waitFor(() => expect(almacen.estado().tipo).not.toBe("cargando"));
      } else {
        act(() => almacen.despachar({ tipo: "fallo" }));
      }
      comprobar(almacen.estado().tipo, esperado.fallo);
    });

    test("↑, ↓, Enter, Tab y ? funcionan y el estado sigue", async () => {
      const usuario = userEvent.setup();
      const { api, almacen } = await llevarA(fila);
      await usuario.keyboard("{ArrowDown}");
      expect(senalada()).toBe(JUEGOS[1]);
      await usuario.keyboard("{ArrowUp}");
      expect(senalada()).toBe(JUEGOS[0]);
      await usuario.tab();
      expect(senalada()).toBe(JUEGOS[1]);
      await usuario.keyboard("?");
      expect(ayudaAbierta()).toBe(true);
      await usuario.keyboard("?");
      comprobar(almacen.estado().tipo, fila);
      await usuario.keyboard("{Enter}");
      expect(ruta()).toBe(`/juego/${CATALOGO_DE_PRUEBA[1]?.id}`);
      expect(almacen.estado().tipo).toBe(fila);
      expect(api.peticiones()).toBe(1);
    });
  });
});
