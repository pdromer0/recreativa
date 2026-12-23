import { expect, vi } from "vitest";
import { casoContrato } from "./contrato";

// Un doble de `fetch` para los tests de Vitest: cada petición queda pendiente hasta que el test la
// responde con un caso de contrato/records.json o la hace fallar como un fallo de red.

/** Lo que llegó en una petición. */
export interface PeticionHecha {
  readonly url: string;
  readonly metodo: string;
  /** Las cabeceras que mandó el cliente (nombres en minúscula). */
  readonly cabeceras: Readonly<Record<string, string>>;
  /** El cuerpo tal como se mandó (texto), o `null` si no llevaba. */
  readonly cuerpo: string | null;
}

interface Pendiente extends PeticionHecha {
  readonly responder: (respuesta: Response) => void;
  readonly fallar: (error: unknown) => void;
}

export interface DobleDeApi {
  /** Cuántas peticiones se han hecho. */
  readonly peticiones: () => number;
  /** Las peticiones hechas, en orden. */
  readonly hechas: () => readonly PeticionHecha[];
  /**
   * Responde la petición más antigua (o la `cual`-ésima de las pendientes, desde 0) con el caso.
   * Por defecto comprueba que la petición es la del caso (método, ruta y cuerpo); con
   * `{ peticion: "cualquiera" }` no lo comprueba, para dar la respuesta de un caso a otra petición
   * (un juego o una marca que el catálogo no tiene).
   */
  readonly responder: (
    nombre: string,
    opciones?: { peticion?: "cualquiera"; cual?: number },
  ) => void;
  /** Hace fallar la petición más antigua (o la `cual`-ésima de las pendientes), como sin red. */
  readonly fallarRed: (cual?: number) => void;
}

export function ponerDobleDeApi(): DobleDeApi {
  const pendientes: Pendiente[] = [];
  const hechas: PeticionHecha[] = [];
  const doble = (entrada: RequestInfo | URL, opciones?: RequestInit) => {
    return new Promise<Response>((responder, fallar) => {
      const peticion: PeticionHecha = {
        url: String(entrada),
        metodo: opciones?.method ?? "GET",
        cabeceras: Object.fromEntries(new Headers(opciones?.headers).entries()),
        cuerpo: typeof opciones?.body === "string" ? opciones.body : null,
      };
      hechas.push(peticion);
      const pendiente = { ...peticion, responder, fallar };
      pendientes.push(pendiente);
      // Como `fetch`: si la señal se aborta, la petición falla y ya no se puede responder.
      opciones?.signal?.addEventListener("abort", () => {
        const indice = pendientes.indexOf(pendiente);
        if (indice >= 0) {
          pendientes.splice(indice, 1);
        }
        fallar(new DOMException("La petición se ha abortado", "AbortError"));
      });
    });
  };
  vi.stubGlobal("fetch", doble);
  const siguiente = (cual = 0): Pendiente => {
    if (!Number.isInteger(cual) || cual < 0 || cual >= pendientes.length) {
      throw new Error(
        `El doble de la API no tiene la petición pendiente ${cual} (hay ${pendientes.length})`,
      );
    }
    return pendientes.splice(cual, 1)[0] as Pendiente;
  };
  return {
    peticiones: () => hechas.length,
    hechas: () => hechas,
    responder(nombre, opciones) {
      const caso = casoContrato(nombre);
      const pendiente = siguiente(opciones?.cual);
      if (opciones?.peticion !== "cualquiera") {
        expect(pendiente.url).toBe(caso.peticion.ruta);
        expect(pendiente.metodo).toBe(caso.peticion.metodo);
        expect(pendiente.cuerpo === null ? null : JSON.parse(pendiente.cuerpo)).toEqual(
          caso.peticion.cuerpo,
        );
      }
      pendiente.responder(
        new Response(JSON.stringify(caso.respuesta.cuerpo), {
          status: caso.respuesta.estado,
          headers: { "Content-Type": "application/json" },
        }),
      );
    },
    fallarRed(cual) {
      siguiente(cual).fallar(new TypeError("Failed to fetch"));
    },
  };
}
