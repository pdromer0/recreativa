import { createContext, useContext } from "react";
import { crearSemillas, type FuenteDeSemillas, type Reloj } from "./motor";

/** Pide una llamada para el próximo fotograma y la cancela. */
export interface Fotogramas {
  pedir(llamada: () => void): number;
  cancelar(id: number): void;
}

/**
 * Lo que la partida toma de fuera: el reloj, los fotogramas y las semillas. En la web son los del
 * navegador; los tests ponen un reloj manual y fotogramas que provocan a mano.
 */
export interface EntornoDePartida {
  readonly reloj: Reloj;
  readonly fotogramas: Fotogramas;
  readonly semillas: FuenteDeSemillas;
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
};

export const ContextoEntorno = createContext<EntornoDePartida>(ENTORNO_DEL_NAVEGADOR);

export function useEntorno(): EntornoDePartida {
  return useContext(ContextoEntorno);
}
