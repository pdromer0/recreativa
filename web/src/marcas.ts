import { ErrorDeApi } from "./api";

/**
 * Cómo se escriben las marcas y qué se dice de ellas («Fin de partida y récords» de hito-2.md).
 * Víbora, Derrumbe y Marcianos miden en puntos; Desminado, en décimas de segundo.
 */

/** Cómo se mide la marca de un juego (el `formato` de su entrada del catálogo). */
export type FormatoDeMarca = "puntos" | "decimas";

/** Lo que enseña la ventana de fin si la marca no se ha podido guardar y el servidor no dice más. */
export const TEXTO_NO_GUARDADA = "No se ha podido guardar la marca";

/** Lo que enseña la ventana de fin cuando no hay marca. */
export const TEXTO_SIN_MARCA = "Sin marca";

/** La marca con su formato: «1 punto», «42 puntos», «0 puntos» o «73,4 s» (734 décimas). */
export function formatearMarca(marca: number, formato: FormatoDeMarca): string {
  if (formato === "decimas") {
    return `${Math.floor(marca / 10)},${marca % 10} s`;
  }
  return marca === 1 ? "1 punto" : `${marca} puntos`;
}

/** La fecha de una marca, `AAAA-MM-DD`, como se enseña en «Récords»: `DD/MM/AAAA`. */
export function formatearFecha(fecha: string): string {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
  // Lo que no tiene la forma del contrato se enseña tal cual: no se inventa una fecha.
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : fecha;
}

/** La puntuación del marcador de la partida: 6 cifras con ceros a la izquierda (`000042`). */
export function formatearPuntuacion(puntos: number): string {
  return String(puntos).padStart(6, "0");
}

/** «Nuevo récord: puesto N». */
export function textoDeRecord(puesto: number): string {
  return `Nuevo récord: puesto ${puesto}`;
}

/**
 * Lo que enseña la ventana de fin cuando guardar la marca falla: con un `503`, su `mensaje`; con
 * cualquier otro estado, la red o los 5 s, «No se ha podido guardar la marca».
 */
export function mensajeDeFallo(error: unknown): string {
  if (error instanceof ErrorDeApi && error.estado === 503 && error.mensaje !== null) {
    return error.mensaje;
  }
  return TEXTO_NO_GUARDADA;
}
