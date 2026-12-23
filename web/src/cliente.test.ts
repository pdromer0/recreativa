import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  ErrorDeApi,
  guardarMarca,
  leerAvisoDelArranque,
  leerRecords,
  TIEMPO_MAXIMO_MS,
} from "./api";
import { type DobleDeApi, ponerDobleDeApi } from "./pruebas/api";
import { casoContrato } from "./pruebas/contrato";

// El cliente de la API (hito-2.md, «Cliente de la API»): pide y lee lo del contrato y da por
// fallida una petición a los 5 s. Los datos de prueba salen solo de contrato/records.json.

let api: DobleDeApi;

beforeEach(() => {
  api = ponerDobleDeApi();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** La marca y el juego de la petición de un caso `POST /api/records/{juego}`. */
function peticionDe(nombre: string): { juego: string; marca: number } {
  const { ruta, cuerpo } = casoContrato(nombre).peticion;
  return {
    juego: ruta.replace("/api/records/", ""),
    marca: (cuerpo as { marca: number }).marca,
  };
}

/** Lo que rechaza la promesa, o falla el test si se resuelve. */
async function rechazo(promesa: Promise<unknown>): Promise<unknown> {
  try {
    await promesa;
  } catch (error) {
    return error;
  }
  throw new Error("La promesa no se ha rechazado");
}

describe("leer los récords", () => {
  test.each(["records-sin-aviso", "records-con-marcas", "records-aviso-base-danada"])(
    "%s: pide GET /api/records y lee las tablas y el aviso del contrato",
    async (nombre) => {
      const promesa = leerRecords();
      api.responder(nombre);
      const { juegos, aviso } = await promesa;
      const esperado = casoContrato(nombre).respuesta.cuerpo as {
        juegos: unknown;
        aviso: string | null;
      };
      expect(juegos).toEqual(esperado.juegos);
      expect(aviso).toBe(esperado.aviso);
      expect(api.hechas()[0]?.cabeceras.accept).toBe("application/json");
    },
  );

  test("un error del servidor es un ErrorDeApi con su estado", async () => {
    const promesa = leerRecords();
    api.responder("origin-get-ajeno", { peticion: "cualquiera" });
    const error = await rechazo(promesa);
    expect(error).toBeInstanceOf(ErrorDeApi);
    expect((error as ErrorDeApi).estado).toBe(403);
    expect((error as ErrorDeApi).mensaje).toBeNull();
  });

  test("una respuesta que no es la del contrato falla", async () => {
    const promesa = leerRecords();
    // La respuesta de un POST (`{puesto}`) no trae los juegos.
    api.responder("marca-entra-sin-base", { peticion: "cualquiera" });
    expect(await rechazo(promesa)).toBeInstanceOf(Error);
  });
});

describe("el aviso del arranque", () => {
  test.each(["records-sin-aviso", "records-aviso-base-danada", "records-aviso-ilegible"])(
    "%s: da el aviso del contrato",
    async (nombre) => {
      const promesa = leerAvisoDelArranque();
      api.responder(nombre);
      const esperado = (casoContrato(nombre).respuesta.cuerpo as { aviso: string | null }).aviso;
      expect(await promesa).toBe(esperado);
    },
  );

  test("lee la respuesta con las mismas reglas que las tablas: sin «juegos» falla", async () => {
    const promesa = leerAvisoDelArranque();
    // La respuesta de un POST no trae ni «juegos» ni «aviso».
    api.responder("marca-entra-sin-base", { peticion: "cualquiera" });
    expect(await rechazo(promesa)).toBeInstanceOf(Error);
  });
});

describe("guardar una marca", () => {
  test.each([
    ["marca-entra-sin-base", 1],
    ["marca-entra-con-marcas", 4],
    ["marca-desminado-entra", 1],
    ["marca-no-entra", null],
  ])(
    "%s: manda POST /api/records/{juego} con la marca y da el puesto %s",
    async (nombre, puesto) => {
      const { juego, marca } = peticionDe(nombre);
      const promesa = guardarMarca(juego, marca);
      api.responder(nombre);
      expect(await promesa).toBe(puesto);
      // La petición lleva el cuerpo JSON y su tipo; el Origin y el Host los pone el navegador.
      const hecha = api.hechas()[0];
      expect(hecha?.cabeceras["content-type"]).toBe("application/json");
      expect(hecha?.cuerpo).toBe(JSON.stringify({ marca }));
    },
  );

  test.each([
    ["marca-no-guardada-escritura", 503, "No se ha podido guardar la marca"],
    ["marca-no-guardada-sesion", 503, "Las marcas de esta sesión no se guardarán"],
  ])("%s: falla con el estado y el mensaje del servidor", async (nombre, estado, mensaje) => {
    const { juego, marca } = peticionDe(nombre);
    const promesa = guardarMarca(juego, marca);
    api.responder(nombre);
    const error = await rechazo(promesa);
    expect(error).toBeInstanceOf(ErrorDeApi);
    expect([(error as ErrorDeApi).estado, (error as ErrorDeApi).mensaje]).toEqual([
      estado,
      mensaje,
    ]);
  });

  test.each([
    ["marca-no-valida-decimal", 400],
    ["marca-juego-desconocido", 404],
  ])("%s: falla con su estado y sin mensaje", async (nombre, estado) => {
    const promesa = guardarMarca("serpiente", 3);
    api.responder(nombre, { peticion: "cualquiera" });
    const error = await rechazo(promesa);
    expect(error).toBeInstanceOf(ErrorDeApi);
    expect([(error as ErrorDeApi).estado, (error as ErrorDeApi).mensaje]).toEqual([estado, null]);
  });

  test("un fallo de red falla", async () => {
    const promesa = guardarMarca("serpiente", 42);
    api.fallarRed();
    const error = await rechazo(promesa);
    expect(error).toBeInstanceOf(TypeError);
    expect(error).not.toBeInstanceOf(ErrorDeApi);
  });

  test("una respuesta que no es la del contrato falla", async () => {
    const promesa = guardarMarca("serpiente", 42);
    // La respuesta de un GET (`{juegos, aviso}`) no trae el puesto.
    api.responder("records-sin-aviso", { peticion: "cualquiera" });
    expect(await rechazo(promesa)).toBeInstanceOf(Error);
  });

  test.each([0, 11, -1, 2.5, "3"])(
    "un puesto fuera de 1 a 10 o que no es un entero (%j) no vale",
    async (puesto) => {
      // Una respuesta que el contrato no admite no puede salir de sus ejemplos: se escribe aquí.
      vi.stubGlobal(
        "fetch",
        async () =>
          new Response(JSON.stringify({ puesto }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
      );
      expect(await rechazo(guardarMarca("serpiente", 42))).toBeInstanceOf(Error);
    },
  );

  test("el nombre del juego se escapa en la ruta", async () => {
    const promesa = guardarMarca("a/b c", 42);
    api.responder("marca-entra-sin-base", { peticion: "cualquiera" });
    await promesa;
    expect(api.hechas()[0]?.url).toBe("/api/records/a%2Fb%20c");
  });
});

describe("el tiempo máximo", () => {
  test("a los 5 s sin respuesta, la petición falla", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    expect(TIEMPO_MAXIMO_MS).toBe(5000);
    const promesa = rechazo(guardarMarca("serpiente", 42));
    await vi.advanceTimersByTimeAsync(4999);
    let rechazada = false;
    promesa.then(() => {
      rechazada = true;
    });
    await vi.advanceTimersByTimeAsync(0);
    expect(rechazada).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    const error = await promesa;
    expect((error as Error).name).toBe("AbortError");
  });

  test("una respuesta a tiempo no la cancela después", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const promesa = leerRecords();
    api.responder("records-sin-aviso");
    await promesa;
    expect(vi.getTimerCount()).toBe(0);
  });

  test("el mismo plazo vale para leer los récords", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const promesa = rechazo(leerRecords());
    await vi.advanceTimersByTimeAsync(TIEMPO_MAXIMO_MS);
    expect(((await promesa) as Error).name).toBe("AbortError");
  });
});
