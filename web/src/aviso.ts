import { createContext, useContext, useSyncExternalStore } from "react";

/** Texto del menú cuando falla la petición de los récords. */
export const TEXTO_SIN_SERVIDOR = "No se puede hablar con el servidor: los récords no se guardarán";

/** Los estados del aviso del arranque en el menú (hito-2.md, «Base de la web»). */
export type EstadoAviso =
  | { readonly tipo: "cargando" }
  | { readonly tipo: "sin-aviso" }
  | { readonly tipo: "con-aviso"; readonly texto: string }
  | { readonly tipo: "sin-servidor" };

/** Lo que le pasa: se abre el menú, llega la respuesta (con su aviso o `null`) o falla. */
export type EventoAviso =
  | { readonly tipo: "abrir" }
  | { readonly tipo: "respuesta"; readonly aviso: string | null }
  | { readonly tipo: "fallo" };

/**
 * Antes de abrir el menú por primera vez no hay nada que enseñar ni nada pedido: se empieza en Sin
 * aviso, y así la primera apertura pide los datos como cualquier otra.
 */
export const AVISO_INICIAL: EstadoAviso = { tipo: "sin-aviso" };

/**
 * La tabla de estados del aviso del arranque: el estado siguiente y si hay que pedir los datos. Solo
 * en Cargando cuenta la respuesta o el fallo; solo fuera de él, abrir el menú pide otra vez.
 */
export function transicion(
  estado: EstadoAviso,
  evento: EventoAviso,
): { estado: EstadoAviso; pedir: boolean } {
  if (estado.tipo === "cargando") {
    switch (evento.tipo) {
      case "abrir":
        return { estado, pedir: false };
      case "respuesta":
        return {
          estado:
            evento.aviso === null
              ? { tipo: "sin-aviso" }
              : { tipo: "con-aviso", texto: evento.aviso },
          pedir: false,
        };
      case "fallo":
        return { estado: { tipo: "sin-servidor" }, pedir: false };
    }
  }
  if (evento.tipo === "abrir") {
    return { estado: { tipo: "cargando" }, pedir: true };
  }
  return { estado, pedir: false };
}

/** El texto que enseña el menú en cada estado, o `null` si no enseña nada. */
export function textoDelAviso(estado: EstadoAviso): string | null {
  switch (estado.tipo) {
    case "con-aviso":
      return estado.texto;
    case "sin-servidor":
      return TEXTO_SIN_SERVIDOR;
    default:
      return null;
  }
}

/** El estado del aviso del arranque, que dura mientras la web está abierta, no solo el menú. */
export interface AlmacenAviso {
  estado(): EstadoAviso;
  suscribir(oyente: () => void): () => void;
  despachar(evento: EventoAviso): void;
}

/** Crea el almacén; `pedir` hace la petición y da el aviso o falla. */
export function crearAlmacenAviso(
  pedir: () => Promise<string | null>,
  inicial: EstadoAviso = AVISO_INICIAL,
): AlmacenAviso {
  let actual = inicial;
  const oyentes = new Set<() => void>();
  const almacen: AlmacenAviso = {
    estado: () => actual,
    suscribir(oyente) {
      oyentes.add(oyente);
      return () => {
        oyentes.delete(oyente);
      };
    },
    despachar(evento) {
      const siguiente = transicion(actual, evento);
      if (siguiente.estado !== actual) {
        actual = siguiente.estado;
        for (const oyente of oyentes) {
          oyente();
        }
      }
      if (siguiente.pedir) {
        pedir().then(
          (aviso) => almacen.despachar({ tipo: "respuesta", aviso }),
          () => almacen.despachar({ tipo: "fallo" }),
        );
      }
    },
  };
  return almacen;
}

export const ContextoAviso = createContext<AlmacenAviso | null>(null);

/** El almacén del aviso que da la raíz (o un test). */
export function useAlmacenAviso(): AlmacenAviso {
  const almacen = useContext(ContextoAviso);
  if (!almacen) {
    throw new Error("Falta el proveedor del aviso del arranque (ContextoAviso)");
  }
  return almacen;
}

export function useEstadoAviso(almacen: AlmacenAviso): EstadoAviso {
  return useSyncExternalStore(almacen.suscribir, almacen.estado, almacen.estado);
}
