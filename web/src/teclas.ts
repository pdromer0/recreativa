import type { JuegoDelCatalogo } from "./catalogo";
import type { Direccion } from "./reglas/juego";

/** Una tecla con su nombre visible y su descripción en español. */
export interface Tecla {
  /** El valor de `KeyboardEvent.key`; las letras, en minúscula. */
  readonly tecla: string;
  readonly nombre: string;
  readonly descripcion: string;
}

/**
 * Las teclas comunes de la partida, una por tecla para poder quitar la que sustituya un juego. `V`
 * (quitar o devolver el sonido) la atiende el mueble en todas las páginas, no la partida.
 */
export const TECLAS_COMUNES: readonly Tecla[] = [
  { tecla: "ArrowLeft", nombre: "←", descripcion: "Moverse" },
  { tecla: "ArrowRight", nombre: "→", descripcion: "Moverse" },
  { tecla: "ArrowUp", nombre: "↑", descripcion: "Moverse" },
  { tecla: "ArrowDown", nombre: "↓", descripcion: "Moverse" },
  { tecla: "p", nombre: "P", descripcion: "Pausar y reanudar" },
  { tecla: "r", nombre: "R", descripcion: "Reiniciar la partida" },
  { tecla: "Escape", nombre: "Esc", descripcion: "Salir al menú" },
  { tecla: "?", nombre: "?", descripcion: "Abrir y cerrar la ayuda" },
  { tecla: "v", nombre: "V", descripcion: "Quitar o devolver el sonido" },
];

/** Las flechas, en el orden de `KeyboardEvent.key`. */
export const FLECHAS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"] as const;
export type Flecha = (typeof FLECHAS)[number];

export function esFlecha(tecla: string): tecla is Flecha {
  return (FLECHAS as readonly string[]).includes(tecla);
}

/** La dirección que pasa al juego cada flecha. */
export const DIRECCION: Record<Flecha, Direccion> = {
  ArrowLeft: "izquierda",
  ArrowRight: "derecha",
  ArrowUp: "arriba",
  ArrowDown: "abajo",
};

/** Si un `KeyboardEvent.key` es esa tecla; las letras valen en minúscula y en mayúscula. */
export function mismaTecla(clave: string, tecla: string): boolean {
  if (clave.length === 1 && tecla.length === 1) {
    return clave.toLowerCase() === tecla.toLowerCase();
  }
  return clave === tecla;
}

/** Una fila de la ayuda: las teclas que comparten descripción y la descripción. */
export interface FilaDeAyuda {
  readonly teclas: readonly string[];
  readonly descripcion: string;
}

/**
 * Las filas de la ayuda de un juego: las comunes que no sustituye ninguna propia, agrupadas por
 * descripción en su orden, y las propias, una por tecla.
 */
export function filasDeAyuda(juego: JuegoDelCatalogo): {
  comunes: FilaDeAyuda[];
  propias: FilaDeAyuda[];
} {
  const comunes: { teclas: string[]; descripcion: string }[] = [];
  for (const comun of TECLAS_COMUNES) {
    if (juego.teclas.some((propia) => mismaTecla(propia.tecla, comun.tecla))) {
      continue;
    }
    const fila = comunes.find((otra) => otra.descripcion === comun.descripcion);
    if (fila) {
      fila.teclas.push(comun.nombre);
    } else {
      comunes.push({ teclas: [comun.nombre], descripcion: comun.descripcion });
    }
  }
  const propias = juego.teclas.map((propia) => ({
    teclas: [propia.nombre],
    descripcion: propia.descripcion,
  }));
  return { comunes, propias };
}
