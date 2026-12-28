import type { Efecto } from "../sonido";
import type { Toque } from "./sonido";

// Lo que suena con cada efecto, escrito a mano a partir de la tabla del plan de T-15 (afinación
// temperada, La 4 = 440 Hz), sin importar las recetas del código que se prueba. Solo para los tests.

export interface VozEsperada {
  readonly tipo: "oscilador" | "ruido";
  readonly onda: string | null;
  /** Frecuencias del oscilador (o cortes del filtro, en el ruido): inicial y, si hay barrido, final. */
  readonly hz: readonly number[];
  readonly inicio: number;
  readonly duracion: number;
  readonly pico: number;
}

function osc(onda: string, hz: readonly number[], inicio: number, duracion: number, pico: number) {
  return { tipo: "oscilador", onda, hz, inicio, duracion, pico } satisfies VozEsperada;
}
function ruido(hz: readonly number[], duracion: number, pico: number) {
  return { tipo: "ruido", onda: null, hz, inicio: 0, duracion, pico } satisfies VozEsperada;
}

export const ESPERADO: Record<Efecto, readonly VozEsperada[]> = {
  comer: [osc("triangle", [523.25, 880], 0, 0.09, 0.5)],
  girar: [osc("square", [440, 520], 0, 0.04, 0.3)],
  linea: [
    osc("square", [523.25], 0, 0.07, 0.5),
    osc("square", [659.26], 0.07, 0.07, 0.5),
    osc("square", [783.99], 0.14, 0.07, 0.5),
  ],
  disparo: [osc("square", [880, 220], 0, 0.08, 0.25)],
  explosion: [ruido([1800, 200], 0.3, 0.35), osc("sawtooth", [110, 40], 0, 0.3, 0.25)],
  mina: [ruido([1200, 100], 0.6, 0.45), osc("sine", [90, 30], 0, 0.6, 0.25)],
  bandera: [osc("square", [660], 0, 0.03, 0.3), osc("square", [880], 0.03, 0.04, 0.3)],
  fin: [
    osc("triangle", [392], 0, 0.1, 0.5),
    osc("triangle", [329.63], 0.1, 0.1, 0.5),
    osc("triangle", [261.63], 0.2, 0.1, 0.5),
  ],
  record: [
    osc("square", [523.25], 0.3, 0.09, 0.5),
    osc("square", [659.26], 0.39, 0.09, 0.5),
    osc("square", [783.99], 0.48, 0.09, 0.5),
    osc("square", [1046.5], 0.57, 0.09, 0.5),
  ],
};
export const EFECTOS = Object.keys(ESPERADO) as Efecto[];

/** El pico del efecto entero, con las capas que suenan a la vez sumadas (el plan, apartado 4). */
export const PICO_DEL_EFECTO: Record<Efecto, number> = {
  comer: 0.5,
  girar: 0.3,
  linea: 0.5,
  disparo: 0.25,
  explosion: 0.6,
  mina: 0.7,
  bandera: 0.3,
  fin: 0.5,
  record: 0.5,
};

/** Qué efecto es un toque del doble de Web Audio, o `null` si no es ninguno: por sus voces. */
export function identificar(toque: Toque): Efecto | null {
  const firma = (voces: readonly { tipo: string; onda: string | null; hz: readonly number[] }[]) =>
    voces.map((voz) => `${voz.tipo}:${voz.onda}:${voz.hz.join("-")}`).join("|");
  const del = firma(
    toque.voces.map((voz) => ({
      tipo: voz.tipo,
      onda: voz.onda,
      hz: voz.tipo === "ruido" ? voz.cortes : voz.frecuencias,
    })),
  );
  return EFECTOS.find((efecto) => firma(ESPERADO[efecto]) === del) ?? null;
}
