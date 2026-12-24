/**
 * El azar de las reglas de los juegos: un generador que depende solo de la semilla, porque las reglas
 * no pueden usar el azar del navegador («Web · Reglas de los juegos» de docs/diseno.md). Con la misma
 * semilla y las mismas llamadas, da la misma serie.
 */

/** Un generador de números en [0, 1) que depende solo de la semilla (mulberry32). */
export function crearAzar(semilla: number): () => number {
  let estado = semilla >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
