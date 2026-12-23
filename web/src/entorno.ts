import { createContext, useContext } from "react";
import { guardarMarca } from "./api";
import { crearSemillas, type FuenteDeSemillas, type Reloj } from "./motor";

/** Pide una llamada para el próximo fotograma y la cancela. */
export interface Fotogramas {
  pedir(llamada: () => void): number;
  cancelar(id: number): void;
}

/**
 * Lo que la partida toma de fuera: el reloj, los fotogramas, las semillas y el cliente de la API
 * para guardar la marca. En la web son los del navegador; los tests ponen un reloj manual y
 * fotogramas que provocan a mano, y pueden espiar el cliente.
 */
export interface EntornoDePartida {
  readonly reloj: Reloj;
  readonly fotogramas: Fotogramas;
  readonly semillas: FuenteDeSemillas;
  /** Guarda la marca de `juego` (`POST /api/records/{juego}`): el puesto, o `null` si no entra. */
  readonly guardarMarca: (juego: string, marca: number) => Promise<number | null>;
}

/**
 * El del navegador. Nada se toca al importar (la raíz se pinta al construir, en Node): el azar se
 * pide con la primera partida de la sesión.
 */
export const ENTORNO_DEL_NAVEGADOR: EntornoDePartida = {
  reloj: () => performance.now() / 1000,
  fotogramas: {
    pedir: (llamada) => requestAnimationFrame(() => llamada()),
    cancelar: (id) => cancelAnimationFrame(id),
  },
  semillas: crearSemillas(() => crypto.getRandomValues(new Uint32Array(1))[0] ?? 0),
  guardarMarca,
};

export const ContextoEntorno = createContext<EntornoDePartida>(ENTORNO_DEL_NAVEGADOR);

export function useEntorno(): EntornoDePartida {
  return useContext(ContextoEntorno);
}
