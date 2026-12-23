/**
 * Lo que el menú necesita de la API: el aviso del arranque de `GET /api/records` («Contrato de la
 * API» de docs/diseno.md). El cliente completo, con las marcas, llega con T-05.
 */

/** A los 5 s sin respuesta entera, la petición se da por fallida (como las demás de la web). */
export const TIEMPO_MAXIMO_MS = 5000;

/** Pide los récords y da su `aviso` (texto o `null`); falla si la respuesta no es la del contrato. */
export async function leerAvisoDelArranque(): Promise<string | null> {
  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), TIEMPO_MAXIMO_MS);
  try {
    const respuesta = await fetch("/api/records", {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: control.signal,
    });
    if (!respuesta.ok) {
      throw new Error(`GET /api/records respondió ${respuesta.status}`);
    }
    const cuerpo: unknown = await respuesta.json();
    if (typeof cuerpo !== "object" || cuerpo === null || !("aviso" in cuerpo)) {
      throw new Error("GET /api/records no trae «aviso»");
    }
    const { aviso } = cuerpo;
    if (aviso !== null && typeof aviso !== "string") {
      throw new Error("GET /api/records trae un «aviso» que no es texto");
    }
    return aviso;
  } finally {
    clearTimeout(reloj);
  }
}
