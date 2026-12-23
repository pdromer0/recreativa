import type { TablaDeJuego } from "./api";
import type { JuegoDelCatalogo } from "./catalogo";

/** Lo que enseña «Récords» cuando falla la carga, y su botón. */
export const TEXTO_ERROR_RECORDS = "No se pueden cargar los récords";
export const TEXTO_REINTENTAR = "Reintentar";

/** Lo que enseña «Récords» de un juego sin marcas y con el catálogo vacío. */
export const TEXTO_SIN_MARCAS = "Sin marcas";

/**
 * Los estados de la página «Récords» (hito-2.md, «Fin de partida y récords»). Qué juego se ve en
 * Con datos no es otro estado: es el `indice` del catálogo, que solo cambian `←` y `→`.
 */
export type EstadoRecords =
  | { readonly tipo: "cargando" }
  | {
      readonly tipo: "con-datos";
      readonly tablas: readonly TablaDeJuego[];
      readonly indice: number;
    }
  | { readonly tipo: "con-error" };

/**
 * Lo que le pasa a la página. Abrirla no es un evento: cada visita nace en Cargando y pide los
 * datos, que es lo que dice la tabla de las tres filas.
 */
export type EventoRecords =
  | { readonly tipo: "llegan"; readonly tablas: readonly TablaDeJuego[] }
  | { readonly tipo: "falla" }
  | { readonly tipo: "reintentar" }
  | { readonly tipo: "anterior" }
  | { readonly tipo: "siguiente" };

export const RECORDS_INICIAL: EstadoRecords = { tipo: "cargando" };

/**
 * La tabla de estados de la página. `paginas` es cuántos juegos tiene el catálogo: `←` y `→` se
 * paran en los extremos, y con el catálogo vacío no hacen nada.
 */
export function transicionRecords(
  estado: EstadoRecords,
  evento: EventoRecords,
  paginas: number,
): EstadoRecords {
  switch (estado.tipo) {
    case "cargando":
      if (evento.tipo === "llegan") {
        return { tipo: "con-datos", tablas: evento.tablas, indice: 0 };
      }
      if (evento.tipo === "falla") {
        return { tipo: "con-error" };
      }
      return estado;
    case "con-datos":
      if (evento.tipo === "anterior") {
        return { ...estado, indice: Math.max(0, estado.indice - 1) };
      }
      if (evento.tipo === "siguiente") {
        return { ...estado, indice: Math.max(0, Math.min(paginas - 1, estado.indice + 1)) };
      }
      return estado;
    case "con-error":
      return evento.tipo === "reintentar" ? { tipo: "cargando" } : estado;
  }
}

/** Las marcas de un juego del catálogo en la respuesta; sin entrada, ninguna. */
export function marcasDe(
  tablas: readonly TablaDeJuego[],
  juego: JuegoDelCatalogo,
): TablaDeJuego["marcas"] {
  return tablas.find((tabla) => tabla.id === juego.id)?.marcas ?? [];
}
