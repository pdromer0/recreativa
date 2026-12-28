// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { CATALOGO, type JuegoDelCatalogo } from "./catalogo";
import { TEXTO_SONIDO_ACTIVO, TEXTO_SONIDO_QUITADO } from "./mueble";
import { CATALOGO_DE_PRUEBA } from "./pruebas/catalogo";
import { identificar } from "./pruebas/efectos";
import { crearContextoFalso, crearEntornoManual, type EntornoManual } from "./pruebas/entorno";
import { JUEGOS_CREADOS, type JuegoDePrueba } from "./pruebas/juego";
import { montarWeb, ponerVentana } from "./pruebas/montar";
import { crearSonidoDePrueba, type SonidoDePrueba } from "./pruebas/sonido";
import type { Efecto } from "./sonido";
import { CLAVE_DE_SONIDO, crearSonido, ENTORNO_DE_SONIDO_DEL_NAVEGADOR } from "./sonido";

// El sonido en la web («Sonido» de hito-2.md): cada suceso toca su efecto en el mismo fotograma, la
// ventana de fin toca «nuevo récord» y «fin de partida», `V` quita o devuelve el sonido en todas las
// páginas, y nada suena ni da error antes del primer gesto. Con el doble de Web Audio.

const SEMILLA = 41;
const GRANDE = [1024, 768] as const;
const PEQUENA = [600, 500] as const;
const JUEGO = "/juego/prueba-uno";

let entorno: EntornoManual;
let prueba: SonidoDePrueba;

beforeEach(() => {
  JUEGOS_CREADOS.length = 0;
  const contexto = crearContextoFalso();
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
  // «Récords» pide los datos al abrirse: que la petición quede pendiente, sin red.
  vi.stubGlobal("fetch", () => new Promise<Response>(() => {}));
  localStorage.clear();
  ponerVentana(...GRANDE);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

/** Abre la web en una ruta, con el sonido de prueba (o el que diga el test). */
function abrir(
  ruta: string,
  {
    catalogo = CATALOGO_DE_PRUEBA,
    ...opciones
  }: Parameters<typeof crearSonidoDePrueba>[0] & {
    catalogo?: readonly JuegoDelCatalogo[];
    guardar?: (marca: number) => Promise<number | null>;
  } = {},
) {
  prueba = crearSonidoDePrueba(opciones);
  entorno = crearEntornoManual({
    semilla: SEMILLA,
    guardar: opciones.guardar ?? (async () => null),
  });
  montarWeb({ catalogo, ruta, entorno, sonido: prueba.sonido });
}

function juego(): JuegoDePrueba {
  const ultimo = JUEGOS_CREADOS.at(-1);
  if (!ultimo) {
    throw new Error("No se ha creado ningún juego de prueba");
  }
  return ultimo;
}

function tecla(key: string, opciones: Partial<KeyboardEventInit> = {}): void {
  fireEvent.keyDown(document.body, { key, ...opciones });
}

function clic(): void {
  fireEvent.mouseDown(document.body);
}

/** El estado del icono del mueble: `activo` o `silenciado`. */
function icono(): string | null {
  return screen.getByTestId("sonido").getAttribute("data-sonido");
}

/** Un fotograma, con lo que el juego tenga pendiente. */
function fotograma(): void {
  act(() => entorno.provocar());
}

/** Los efectos que han sonado, en orden, por sus voces. */
function sonados(): (Efecto | null)[] {
  return (prueba.contexto()?.toques() ?? []).map(identificar);
}

describe("el icono y la tecla V", () => {
  test("el icono está en el mueble, activo al abrir la web, con su texto accesible", () => {
    abrir("/");
    const iconoEnMueble = screen.getByTestId("sonido");
    expect(screen.getByTestId("mueble").contains(iconoEnMueble)).toBe(true);
    expect(iconoEnMueble.getAttribute("role")).toBe("img");
    expect(iconoEnMueble.getAttribute("aria-label")).toBe(TEXTO_SONIDO_ACTIVO);
    expect(icono()).toBe("activo");
    // El icono no cambia el texto de la marquesina.
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Recreativa");
  });

  test.each([
    ["el menú", "/"],
    ["la partida", JUEGO],
    ["«Récords»", "/records"],
  ])("V quita y devuelve el sonido en %s, y el icono lo dice", (_, ruta) => {
    abrir(ruta);
    tecla("v");
    expect(icono()).toBe("silenciado");
    expect(screen.getByTestId("sonido").getAttribute("aria-label")).toBe(TEXTO_SONIDO_QUITADO);
    expect(prueba.almacen.valor).toBe("silenciado");
    tecla("v");
    expect(icono()).toBe("activo");
    expect(screen.getByTestId("sonido").getAttribute("aria-label")).toBe(TEXTO_SONIDO_ACTIVO);
    expect(prueba.almacen.valor).toBe("activo");
  });

  test.each([
    ["en marcha", []],
    ["en pausa", ["p"]],
    ["con la ayuda", ["?"]],
    ["con la ayuda sobre la pausa", ["p", "?"]],
    ["con la confirmación de reiniciar", ["r"]],
    ["con la confirmación de salir", ["Escape"]],
  ])("V en la partida %s la deja como está y cambia el sonido", (_, teclas) => {
    abrir(JUEGO);
    for (const una of teclas) {
      tecla(una);
    }
    const partida = screen.getByTestId("partida");
    const antes = [partida.getAttribute("data-estado"), partida.getAttribute("data-encima")];
    tecla("v");
    expect([partida.getAttribute("data-estado"), partida.getAttribute("data-encima")]).toEqual(
      antes,
    );
    expect(icono()).toBe("silenciado");
  });

  test("V con la ventana de fin abierta también quita el sonido, y la ventana sigue", () => {
    abrir(JUEGO);
    juego().terminaA = 0.1;
    entorno.mover(0.1);
    fotograma();
    expect(screen.getByTestId("partida").getAttribute("data-estado")).toBe("terminada");
    tecla("v");
    expect(icono()).toBe("silenciado");
    expect(screen.getByTestId("partida").getAttribute("data-estado")).toBe("terminada");
  });

  test("V con Ctrl, Alt o Meta no cambia el sonido; Mayús + V sí", () => {
    abrir("/");
    tecla("v", { ctrlKey: true });
    tecla("v", { altKey: true });
    tecla("v", { metaKey: true });
    expect(icono()).toBe("activo");
    expect(prueba.almacen.escrituras).toBe(0);
    tecla("V", { shiftKey: true });
    expect(icono()).toBe("silenciado");
  });

  test("mantener V no alterna una y otra vez: la autorrepetición no cuenta", () => {
    abrir("/");
    tecla("v");
    tecla("v", { repeat: true });
    tecla("v", { repeat: true });
    expect(icono()).toBe("silenciado");
    expect(prueba.almacen.escrituras).toBe(1);
  });

  test("con el aviso de ventana pequeña V no responde, ni a su vuelta cambia nada", () => {
    abrir("/");
    ponerVentana(...PEQUENA);
    tecla("v");
    expect(icono()).toBe("activo");
    expect(prueba.almacen.escrituras).toBe(0);
    ponerVentana(...GRANDE);
    tecla("v");
    expect(icono()).toBe("silenciado");
  });

  test("se recuerda al volver a abrir la web: el icono sale quitado antes de ningún gesto", () => {
    abrir("/");
    tecla("v");
    expect(prueba.almacen.valor).toBe("silenciado");
    cleanup();
    abrir("/", { guardado: prueba.almacen.valor });
    expect(icono()).toBe("silenciado");
    expect(prueba.creados()).toBe(0);
    tecla("v");
    expect(icono()).toBe("activo");
  });

  test("con el almacenamiento del navegador: V se guarda en localStorage y la web nueva lo lee", () => {
    const real = crearSonido(ENTORNO_DE_SONIDO_DEL_NAVEGADOR);
    expect(real.estado().silenciado).toBe(false);
    real.alternar();
    expect(localStorage.getItem(CLAVE_DE_SONIDO)).toBe("silenciado");
    // jsdom no tiene Web Audio: arrancar y tocar no da error.
    real.tocar("fin");
    expect(real.estado()).toEqual({ arrancado: true, silenciado: true });
    expect(crearSonido(ENTORNO_DE_SONIDO_DEL_NAVEGADOR).estado().silenciado).toBe(true);
    real.alternar();
    expect(localStorage.getItem(CLAVE_DE_SONIDO)).toBe("activo");
    expect(crearSonido(ENTORNO_DE_SONIDO_DEL_NAVEGADOR).estado().silenciado).toBe(false);
  });
});

interface FilaDeLaTabla {
  readonly estado: string;
  readonly guardado: string | null;
  /** Si ya hubo un gesto antes. */
  readonly arrancado: boolean;
  /** Tras una tecla o clic que no es V: si queda arrancado y el icono. */
  readonly tecla: { readonly arrancado: boolean; readonly icono: string };
  /** Tras V: el icono y lo que se recuerda. */
  readonly v: { readonly icono: string; readonly guardado: string };
  /** Si un suceso suena. */
  readonly suena: boolean;
}

/** La tabla de «Sonido» de hito-2.md, una fila por estado. */
const TABLA: readonly FilaDeLaTabla[] = [
  {
    estado: "Activo sin arrancar",
    guardado: null,
    arrancado: false,
    tecla: { arrancado: true, icono: "activo" },
    v: { icono: "silenciado", guardado: "silenciado" },
    suena: false,
  },
  {
    estado: "Silenciado sin arrancar",
    guardado: "silenciado",
    arrancado: false,
    tecla: { arrancado: true, icono: "silenciado" },
    v: { icono: "activo", guardado: "activo" },
    suena: false,
  },
  {
    estado: "Activo",
    guardado: null,
    arrancado: true,
    tecla: { arrancado: true, icono: "activo" },
    v: { icono: "silenciado", guardado: "silenciado" },
    suena: true,
  },
  {
    estado: "Silenciado",
    guardado: "silenciado",
    arrancado: true,
    tecla: { arrancado: true, icono: "silenciado" },
    v: { icono: "activo", guardado: "activo" },
    suena: false,
  },
];

describe.each(TABLA)("la tabla de sonido: $estado", (fila) => {
  function preparar() {
    const errores = vi.spyOn(console, "error");
    abrir(JUEGO, { guardado: fila.guardado });
    if (fila.arrancado) {
      tecla("x");
    }
    expect(prueba.creados()).toBe(fila.arrancado ? 1 : 0);
    expect(icono()).toBe(fila.guardado === null ? "activo" : "silenciado");
    return errores;
  }

  test.each([
    ["una tecla", tecla],
    ["un clic", clic],
  ] as const)("%s que no es V: %s", (_, gesto) => {
    const errores = preparar();
    gesto === tecla ? tecla("x") : clic();
    expect(prueba.creados()).toBe(1);
    expect(prueba.sonido.estado().arrancado).toBe(fila.tecla.arrancado);
    expect(icono()).toBe(fila.tecla.icono);
    expect(prueba.almacen.escrituras).toBe(0);
    // Un gesto más no cambia nada.
    tecla("x");
    expect(prueba.creados()).toBe(1);
    expect(icono()).toBe(fila.tecla.icono);
    expect(errores).not.toHaveBeenCalled();
  });

  test("V", () => {
    const errores = preparar();
    tecla("v");
    expect(prueba.creados()).toBe(1);
    expect(prueba.sonido.estado().arrancado).toBe(true);
    expect(icono()).toBe(fila.v.icono);
    expect(prueba.almacen.valor).toBe(fila.v.guardado);
    expect(errores).not.toHaveBeenCalled();
  });

  test.each([
    ["una tecla", () => tecla("x")],
    ["un clic", () => clic()],
    ["V", () => tecla("v")],
  ])("con el aviso de ventana pequeña, %s: nada", (_, gesto) => {
    const errores = preparar();
    const creados = prueba.creados();
    ponerVentana(...PEQUENA);
    gesto();
    expect(prueba.creados()).toBe(creados);
    expect(prueba.sonido.estado().arrancado).toBe(fila.arrancado);
    expect(icono()).toBe(fila.guardado === null ? "activo" : "silenciado");
    expect(prueba.almacen.escrituras).toBe(0);
    expect(errores).not.toHaveBeenCalled();
  });

  test(`un suceso del juego ${fila.suena ? "suena" : "no suena, ni arranca ni da error"}`, () => {
    const errores = preparar();
    juego().emitir({ tipo: "disparo" });
    fotograma();
    expect(sonados()).toEqual(fila.suena ? ["disparo"] : []);
    expect(prueba.creados()).toBe(fila.arrancado ? 1 : 0);
    expect(prueba.sonido.estado().arrancado).toBe(fila.arrancado);
    expect(errores).not.toHaveBeenCalled();
  });
});

describe("el arranque", () => {
  test("antes del primer gesto no se crea ningún contexto ni hay errores en consola", () => {
    const errores = vi.spyOn(console, "error");
    const avisos = vi.spyOn(console, "warn");
    abrir(JUEGO);
    juego().emitir({ tipo: "disparo" });
    fotograma();
    ponerVentana(...PEQUENA);
    ponerVentana(...GRANDE);
    expect(prueba.creados()).toBe(0);
    expect(errores).not.toHaveBeenCalled();
    expect(avisos).not.toHaveBeenCalled();
  });

  test("sin Web Audio en el navegador, jugar entero no da error", () => {
    const errores = vi.spyOn(console, "error");
    abrir(JUEGO, { sinWebAudio: true });
    tecla("x");
    juego().emitir({ tipo: "disparo" });
    juego().terminaA = 0.1;
    entorno.mover(0.1);
    fotograma();
    expect(prueba.creados()).toBe(0);
    expect(errores).not.toHaveBeenCalled();
  });

  test("el primer gesto arranca antes de que la partida lo procese: el suceso de esa misma tecla suena", () => {
    abrir("/juego/prueba-dos");
    juego().emitir({ tipo: "disparo" });
    expect(prueba.creados()).toBe(0);
    // `Espacio` es la tecla propia del juego; el gesto arranca en la captura y el juego ya la oye en Activo.
    tecla(" ");
    fotograma();
    expect(sonados()).toEqual(["disparo"]);
  });
});

describe("cada suceso lanza su efecto en el mismo fotograma", () => {
  const SUCESOS: readonly [string, Efecto | null, number?][] = [
    ["comer", "comer"],
    ["girar", "girar"],
    ["linea", "linea", 1],
    ["linea", "linea", 4],
    ["disparo", "disparo"],
    ["explosion", "explosion"],
    ["mina", "mina"],
    ["bandera", "bandera"],
    ["fin", null],
    ["fijar", null],
    ["descubrir", null],
    ["ganar", null],
    ["impacto", null],
    ["vida", null],
    ["oleada", null],
  ];

  test.each(SUCESOS)("el suceso %s (cantidad %s) toca %s", (tipo, efecto, cantidad) => {
    abrir(JUEGO);
    tecla("x");
    juego().emitir(cantidad === undefined ? { tipo } : { tipo, cantidad });
    // Aún no ha habido fotograma: el suceso sale en el siguiente, y suena en esa misma llamada.
    expect(sonados()).toEqual([]);
    fotograma();
    expect(sonados()).toEqual(efecto ? [efecto] : []);
  });

  test("también con el suceso de una tecla o de un clic, en esa misma pulsación", () => {
    abrir("/juego/prueba-dos");
    tecla("x");
    juego().emitir({ tipo: "girar" });
    tecla("ArrowUp");
    expect(sonados()).toEqual(["girar"]);
    juego().emitir({ tipo: "bandera" });
    fireEvent.mouseDown(screen.getByTestId("partida"), { clientX: 10, clientY: 10, button: 2 });
    expect(sonados()).toEqual(["girar", "bandera"]);
  });

  test("con el sonido quitado no suena ninguno", () => {
    abrir(JUEGO);
    tecla("v");
    for (const [tipo] of SUCESOS) {
      juego().emitir({ tipo });
    }
    fotograma();
    expect(sonados()).toEqual([]);
  });
});

describe("la ventana de fin", () => {
  /** Una respuesta del guardado que el test resuelve o rechaza cuando quiere. */
  function respuesta() {
    let resolver: (puesto: number | null) => void = () => {};
    let rechazar: (error: unknown) => void = () => {};
    const promesa = new Promise<number | null>((si, no) => {
      resolver = si;
      rechazar = no;
    });
    return { promesa, resolver, rechazar };
  }

  function terminar(marca: number | null) {
    juego().terminaA = 0.1;
    juego().marcaAlTerminar = marca;
    entorno.mover(0.1);
    fotograma();
  }

  test("al abrirse suena «fin de partida» una sola vez, aunque el juego dé su suceso fin", () => {
    const { promesa } = respuesta();
    abrir(JUEGO, { guardar: () => promesa });
    tecla("x");
    terminar(5);
    expect(screen.getByTestId("partida").getAttribute("data-fin")).toBe("guardando");
    expect(sonados()).toEqual(["fin"]);
    // Otro fotograma, una tecla que no hace nada o el sonido que se quita y se devuelve no repiten.
    entorno.mover(1);
    fotograma();
    tecla("p");
    tecla("x");
    expect(sonados()).toEqual(["fin"]);
  });

  test("al pasar a Con puesto suena «nuevo récord», después de «fin»", async () => {
    const { promesa, resolver } = respuesta();
    abrir(JUEGO, { guardar: () => promesa });
    tecla("x");
    terminar(5);
    expect(sonados()).toEqual(["fin"]);
    await act(async () => {
      resolver(3);
      await promesa;
    });
    expect(screen.getByTestId("partida").getAttribute("data-fin")).toBe("con-puesto");
    expect(sonados()).toEqual(["fin", "record"]);
  });

  test.each([
    ["Sin puesto (no entra)", async () => null, "sin-puesto"],
    [
      "No guardada (falla)",
      async () => {
        throw new Error("sin red");
      },
      "no-guardada",
    ],
  ] as const)("con %s solo suena «fin»", async (_, guardar, ventana) => {
    abrir(JUEGO, { guardar });
    tecla("x");
    terminar(5);
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByTestId("partida").getAttribute("data-fin")).toBe(ventana);
    expect(sonados()).toEqual(["fin"]);
  });

  test("sin marca (nada que guardar) suena «fin» y no «nuevo récord»", () => {
    abrir(JUEGO);
    tecla("x");
    terminar(null);
    expect(screen.getByTestId("partida").getAttribute("data-fin")).toBe("sin-puesto");
    expect(sonados()).toEqual(["fin"]);
  });

  test("con el sonido quitado no suena ninguno de los dos", async () => {
    const { promesa, resolver } = respuesta();
    abrir(JUEGO, { guardar: () => promesa });
    tecla("v");
    terminar(5);
    await act(async () => {
      resolver(1);
      await promesa;
    });
    expect(screen.getByTestId("partida").getAttribute("data-fin")).toBe("con-puesto");
    expect(sonados()).toEqual([]);
  });

  test("la partida nueva con R vuelve a sonar «fin» al terminar, una vez por partida", () => {
    abrir(JUEGO);
    tecla("x");
    terminar(5);
    tecla("r");
    expect(screen.getByTestId("partida").getAttribute("data-estado")).toBe("en-marcha");
    entorno.mover(1);
    terminar(7);
    expect(sonados()).toEqual(["fin", "fin"]);
  });

  test("«nuevo récord» no suena si la respuesta llega a una partida abandonada", async () => {
    const { promesa, resolver } = respuesta();
    abrir(JUEGO, { guardar: () => promesa });
    tecla("x");
    terminar(5);
    tecla("r");
    await act(async () => {
      resolver(1);
      await promesa;
    });
    expect(sonados()).toEqual(["fin"]);
  });
});

describe("la ayuda de cada juego lleva «V: quitar o devolver el sonido»", () => {
  /** Las filas de la ayuda abierta: tecla y descripción. */
  function filasDeLaAyuda(): string[][] {
    const ayuda = screen.getByRole("dialog");
    return [...ayuda.querySelectorAll(".ayuda-fila")].map((fila) => [
      fila.querySelector("dt")?.textContent ?? "",
      fila.querySelector("dd")?.textContent ?? "",
    ]);
  }

  describe.each(CATALOGO.map((entrada, indice) => ({ entrada, indice })))(
    "$entrada.nombre",
    ({ entrada, indice }) => {
      test("abierta desde el menú", () => {
        abrir("/", { catalogo: CATALOGO });
        for (let i = 0; i < indice; i++) {
          tecla("ArrowDown");
        }
        tecla("?");
        within(screen.getByRole("dialog")).getByRole("heading", {
          name: `Ayuda: ${entrada.nombre}`,
        });
        expect(filasDeLaAyuda()).toContainEqual(["V", "Quitar o devolver el sonido"]);
      });

      test("abierta desde la pausa", () => {
        abrir(`/juego/${entrada.id}`, { catalogo: CATALOGO });
        tecla("p");
        tecla("?");
        within(screen.getByRole("dialog")).getByRole("heading", {
          name: `Ayuda: ${entrada.nombre}`,
        });
        expect(filasDeLaAyuda()).toContainEqual(["V", "Quitar o devolver el sonido"]);
      });

      test("V funciona con la ayuda abierta", () => {
        abrir(`/juego/${entrada.id}`, { catalogo: CATALOGO });
        tecla("?");
        tecla("v");
        expect(icono()).toBe("silenciado");
      });
    },
  );
});
