import { expect, vi } from "vitest";
import { casoContrato } from "./contrato";

// Un doble de `fetch` para los tests de Vitest: cada petición queda pendiente hasta que el test la
// responde con un caso de contrato/records.json o la hace fallar como un fallo de red.

interface Pendiente {
  readonly url: string;
  readonly metodo: string;
  readonly responder: (respuesta: Response) => void;
  readonly fallar: (error: unknown) => void;
}

export interface DobleDeApi {
  /** Cuántas peticiones se han hecho. */
  readonly peticiones: () => number;
  /** Responde la petición más antigua con el caso; comprueba que la petición es la del caso. */
  readonly responder: (nombre: string) => void;
  /** Hace fallar la petición más antigua, como sin red. */
  readonly fallarRed: () => void;
}

export function ponerDobleDeApi(): DobleDeApi {
  const pendientes: Pendiente[] = [];
  let hechas = 0;
  const doble = (entrada: RequestInfo | URL, opciones?: RequestInit) => {
    hechas += 1;
    return new Promise<Response>((responder, fallar) => {
      const pendiente = {
        url: String(entrada),
        metodo: opciones?.method ?? "GET",
        responder,
        fallar,
      };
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
  const siguiente = (): Pendiente => {
    const pendiente = pendientes.shift();
    if (!pendiente) {
      throw new Error("El doble de la API no tiene ninguna petición pendiente");
    }
    return pendiente;
  };
  return {
    peticiones: () => hechas,
    responder(nombre) {
      const caso = casoContrato(nombre);
      const pendiente = siguiente();
      expect(pendiente.url).toBe(caso.peticion.ruta);
      expect(pendiente.metodo).toBe(caso.peticion.metodo);
      pendiente.responder(
        new Response(JSON.stringify(caso.respuesta.cuerpo), {
          status: caso.respuesta.estado,
          headers: { "Content-Type": "application/json" },
        }),
      );
    },
    fallarRed() {
      siguiente().fallar(new TypeError("Failed to fetch"));
    },
  };
}
