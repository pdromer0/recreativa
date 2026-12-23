import { createContext, useContext } from "react";

/** Una tecla propia de un juego: la tecla (`KeyboardEvent.key`), cómo se ve y qué hace. */
export interface TeclaPropia {
  /** El valor de `KeyboardEvent.key`: `"ArrowUp"`, `" "`, `"m"`… Las letras, en minúscula. */
  readonly tecla: string;
  /** Cómo se escribe en la ayuda: `"↑"`, `"Espacio"`, `"M"`… */
  readonly nombre: string;
  /** La acción lógica que recibe el juego: `"girar"`, `"descubrir"`… */
  readonly accion: string;
  /** Qué hace, en español, para la ayuda. */
  readonly descripcion: string;
}

/** Un juego hecho, tal como lo usa la web: menú, ayuda, página de juego y «Récords». */
export interface JuegoDelCatalogo {
  /** El nombre del contrato de la API y de la ruta `/juego/ID`: `"serpiente"`, `"buscaminas"`… */
  readonly id: string;
  /** El nombre que se ve: «Víbora», «Desminado»… */
  readonly nombre: string;
  /** Qué marca es mejor: la mayor (puntos) o la menor (el tiempo de Desminado). */
  readonly sentido: "mayor" | "menor";
  /** Cómo se escribe la marca: en puntos o en décimas de segundo. */
  readonly formato: "puntos" | "decimas";
  /** Las teclas propias; una que coincide con una común la sustituye. */
  readonly teclas: readonly TeclaPropia[];
  /** La acción que enciende cada botón del mueble (el azul es siempre `P`). */
  readonly botones: { readonly rojo?: string; readonly amarillo?: string };
}

/**
 * Los juegos hechos, en el orden del menú. Cada tarea de juego añade el suyo; al final del hito:
 * Víbora, Desminado, Derrumbe y Marcianos. Los juegos de prueba solo existen en los tests.
 */
export const CATALOGO: readonly JuegoDelCatalogo[] = [];

/** El catálogo que usan las páginas: el real, salvo que un test ponga otro con su proveedor. */
export const ContextoCatalogo = createContext<readonly JuegoDelCatalogo[]>(CATALOGO);

export function useCatalogo(): readonly JuegoDelCatalogo[] {
  return useContext(ContextoCatalogo);
}

/** El juego del catálogo con ese id, o `undefined` si no lo hay. */
export function buscarJuego(
  catalogo: readonly JuegoDelCatalogo[],
  id: string | undefined,
): JuegoDelCatalogo | undefined {
  return catalogo.find((juego) => juego.id === id);
}
