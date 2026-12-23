/**
 * El cliente de la API («Contrato de la API» de docs/diseno.md): pide las tablas de récords y
 * guarda una marca. Cada petición se da por fallida a los 5 s sin respuesta entera.
 */

/** A los 5 s sin respuesta entera, la petición se da por fallida (como las demás de la web). */
export const TIEMPO_MAXIMO_MS = 5000;

/** Una marca guardada: su valor (puntos o décimas de segundo) y su fecha `AAAA-MM-DD`. */
export interface MarcaGuardada {
  readonly marca: number;
  readonly fecha: string;
}

/** Las marcas de un juego, de mejor a peor (como mucho 10; el puesto es la posición). */
export interface TablaDeJuego {
  readonly id: string;
  readonly marcas: readonly MarcaGuardada[];
}

/** La respuesta de `GET /api/records`. */
export interface Records {
  readonly juegos: readonly TablaDeJuego[];
  /** El aviso del arranque, o `null`. */
  readonly aviso: string | null;
}

/** El servidor respondió, pero no con un `200`: su estado y, si lo trae, su `mensaje`. */
export class ErrorDeApi extends Error {
  readonly estado: number;
  /** El `mensaje` del cuerpo (el `503` lo lleva), o `null`. */
  readonly mensaje: string | null;

  constructor(peticion: string, estado: number, mensaje: string | null) {
    super(`${peticion} respondió ${estado}`);
    this.name = "ErrorDeApi";
    this.estado = estado;
    this.mensaje = mensaje;
  }
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/**
 * Hace la petición y lee su cuerpo JSON, todo dentro de los 5 s. Si no responde `200`, lanza
 * `ErrorDeApi` con lo que traiga el cuerpo; si falla la red o se acaba el tiempo, lanza el error
 * del navegador.
 */
async function pedir(metodo: "GET" | "POST", ruta: string, cuerpo?: unknown): Promise<unknown> {
  const peticion = `${metodo} ${ruta}`;
  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), TIEMPO_MAXIMO_MS);
  try {
    const respuesta = await fetch(ruta, {
      method: metodo,
      headers:
        cuerpo === undefined
          ? { Accept: "application/json" }
          : { Accept: "application/json", "Content-Type": "application/json" },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      signal: control.signal,
    });
    if (!respuesta.ok) {
      let mensaje: string | null = null;
      try {
        const error: unknown = await respuesta.json();
        if (esObjeto(error) && typeof error.mensaje === "string" && error.mensaje !== "") {
          mensaje = error.mensaje;
        }
      } catch {
        // Un cuerpo que no es JSON: solo cuenta el estado.
      }
      throw new ErrorDeApi(peticion, respuesta.status, mensaje);
    }
    return await respuesta.json();
  } finally {
    clearTimeout(reloj);
  }
}

/** Pide los récords y da su `aviso` (texto o `null`); falla si la respuesta no es la del contrato. */
export async function leerAvisoDelArranque(): Promise<string | null> {
  const cuerpo = await pedir("GET", "/api/records");
  if (!esObjeto(cuerpo) || !("aviso" in cuerpo)) {
    throw new Error("GET /api/records no trae «aviso»");
  }
  const { aviso } = cuerpo;
  if (aviso !== null && typeof aviso !== "string") {
    throw new Error("GET /api/records trae un «aviso» que no es texto");
  }
  return aviso;
}

function leerMarca(valor: unknown): MarcaGuardada {
  if (!esObjeto(valor) || !Number.isInteger(valor.marca) || typeof valor.fecha !== "string") {
    throw new Error("GET /api/records trae una marca que no es la del contrato");
  }
  return { marca: valor.marca as number, fecha: valor.fecha };
}

function leerTabla(valor: unknown): TablaDeJuego {
  if (!esObjeto(valor) || typeof valor.id !== "string" || !Array.isArray(valor.marcas)) {
    throw new Error("GET /api/records trae un juego que no es el del contrato");
  }
  return { id: valor.id, marcas: valor.marcas.map(leerMarca) };
}

/** Pide las tablas de los juegos y el aviso; falla si la respuesta no es la del contrato. */
export async function leerRecords(): Promise<Records> {
  const cuerpo = await pedir("GET", "/api/records");
  if (!esObjeto(cuerpo) || !Array.isArray(cuerpo.juegos)) {
    throw new Error("GET /api/records no trae «juegos»");
  }
  const { aviso } = cuerpo;
  if (aviso !== null && typeof aviso !== "string") {
    throw new Error("GET /api/records no trae un «aviso» válido");
  }
  return { juegos: cuerpo.juegos.map(leerTabla), aviso };
}

/**
 * Guarda una marca de `juego` y da el puesto con que ha entrado (1 a 10), o `null` si no entra
 * entre las 10 mejores. Falla con `ErrorDeApi` si el servidor no responde `200`, y con otro error si
 * la red falla, se acaban los 5 s o la respuesta no es la del contrato.
 */
export async function guardarMarca(juego: string, marca: number): Promise<number | null> {
  const ruta = `/api/records/${encodeURIComponent(juego)}`;
  const cuerpo = await pedir("POST", ruta, { marca });
  if (!esObjeto(cuerpo) || !("puesto" in cuerpo)) {
    throw new Error(`POST ${ruta} no trae «puesto»`);
  }
  const { puesto } = cuerpo;
  if (puesto !== null && !Number.isInteger(puesto)) {
    throw new Error(`POST ${ruta} trae un «puesto» que no es un entero`);
  }
  return puesto as number | null;
}
