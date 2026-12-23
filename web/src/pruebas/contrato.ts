import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Los ejemplos del contrato de la API (contrato/records.json), los únicos datos de prueba de la API
// del front: los dobles de Vitest y las respuestas de Playwright salen de aquí. Solo para los tests.

export interface CasoContrato {
  readonly nombre: string;
  readonly condiciones: Readonly<Record<string, unknown>>;
  readonly peticion: {
    readonly metodo: string;
    readonly ruta: string;
    readonly cabeceras: Readonly<Record<string, string>>;
    readonly cuerpo: unknown;
  };
  readonly respuesta: { readonly estado: number; readonly cuerpo: unknown };
}

// Con una ruta de texto: en jsdom, `URL` es la de jsdom y `readFileSync` no la acepta.
const FICHERO = join(dirname(fileURLToPath(import.meta.url)), "../../../contrato/records.json");

/** Todos los casos del contrato, leídos del fichero cada vez. */
export function casosContrato(): CasoContrato[] {
  const datos = JSON.parse(readFileSync(FICHERO, "utf-8")) as { casos: CasoContrato[] };
  return datos.casos;
}

/** El caso del contrato con ese nombre; falla si no existe. */
export function casoContrato(nombre: string): CasoContrato {
  const caso = casosContrato().find((otro) => otro.nombre === nombre);
  if (!caso) {
    throw new Error(`contrato/records.json no tiene el caso «${nombre}»`);
  }
  return caso;
}
