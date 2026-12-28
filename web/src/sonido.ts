import { createContext, useContext, useSyncExternalStore } from "react";
import type { Suceso } from "./reglas/juego";

/**
 * El sonido («Web · Sonido» de docs/diseno.md y «Sonido» de hito-2.md): efectos cortos hechos con
 * Web Audio, sin ficheros y sin música; `V` los quita o los devuelve. Nada de esto toca `window`,
 * `document` ni `localStorage` al importarlo (la raíz se pinta al construir, en Node): el navegador
 * entra por `EntornoDeSonido`, y los tests ponen un doble.
 */

/** Los efectos, uno por suceso sonoro de hito-2.md. */
export type Efecto =
  "comer" | "girar" | "linea" | "disparo" | "explosion" | "mina" | "bandera" | "fin" | "record";

/**
 * Lo que de Web Audio usa este módulo: los miembros de `AudioContext` y de sus nodos que tocamos. El
 * `AudioContext` real los cumple; el doble de los tests también.
 */
export interface ParametroDeAudio {
  value: number;
  setValueAtTime(valor: number, tiempo: number): unknown;
  linearRampToValueAtTime(valor: number, tiempo: number): unknown;
  exponentialRampToValueAtTime(valor: number, tiempo: number): unknown;
  cancelScheduledValues(tiempo: number): unknown;
}

export interface NodoDeAudio {
  connect(destino: unknown): unknown;
}

export interface FuenteDeAudio extends NodoDeAudio {
  start(tiempo: number): void;
  stop(tiempo: number): void;
}

export interface OsciladorDeAudio extends FuenteDeAudio {
  type: OscillatorType;
  readonly frequency: ParametroDeAudio;
}

export interface GananciaDeAudio extends NodoDeAudio {
  readonly gain: ParametroDeAudio;
}

export interface FiltroDeAudio extends NodoDeAudio {
  type: BiquadFilterType;
  readonly frequency: ParametroDeAudio;
}

export interface BufferDeAudio {
  getChannelData(canal: number): Float32Array;
}

export interface FuenteDeBufferDeAudio extends FuenteDeAudio {
  buffer: BufferDeAudio | null;
}

export interface ContextoDeAudio {
  readonly currentTime: number;
  readonly sampleRate: number;
  readonly state: string;
  readonly destination: unknown;
  resume(): Promise<void>;
  createOscillator(): OsciladorDeAudio;
  createGain(): GananciaDeAudio;
  createBiquadFilter(): FiltroDeAudio;
  createBuffer(canales: number, largo: number, tasa: number): BufferDeAudio;
  createBufferSource(): FuenteDeBufferDeAudio;
}

/** Una capa de un efecto: un oscilador (con su barrido de frecuencia) o ruido con paso bajo. */
type Voz =
  | {
      readonly tipo: "oscilador";
      readonly onda: OscillatorType;
      readonly desde: number;
      readonly hasta: number;
      readonly inicio: number;
      readonly duracion: number;
      readonly pico: number;
    }
  | {
      readonly tipo: "ruido";
      readonly corteDesde: number;
      readonly corteHasta: number;
      readonly inicio: number;
      readonly duracion: number;
      readonly pico: number;
    };

interface Receta {
  readonly voces: readonly Voz[];
  /** «Fin de partida» y «nuevo récord» no se descartan nunca, aunque haya muchos efectos sonando. */
  readonly prioritario: boolean;
}

/** Una nota fija: la misma frecuencia de principio a fin. */
function nota(
  onda: OscillatorType,
  hz: number,
  inicio: number,
  duracion: number,
  pico: number,
): Voz {
  return { tipo: "oscilador", onda, desde: hz, hasta: hz, inicio, duracion, pico };
}

/** Las notas de la afinación temperada (La 4 = 440 Hz), en Hz. */
const SOL4 = 392;
const MI4 = 329.63;
const DO4 = 261.63;
const DO5 = 523.25;
const MI5 = 659.26;
const SOL5 = 783.99;
const DO6 = 1046.5;

/**
 * Las recetas, con su pico (antes de la ganancia maestra): el de cada efecto entero, con las capas que
 * suenan a la vez sumadas (ruido y oscilador en `explosion` y `mina`).
 */
export const RECETAS: Readonly<Record<Efecto, Receta>> = {
  comer: {
    prioritario: false,
    voces: [
      {
        tipo: "oscilador",
        onda: "triangle",
        desde: DO5,
        hasta: 880,
        inicio: 0,
        duracion: 0.09,
        pico: 0.5,
      },
    ],
  },
  girar: {
    prioritario: false,
    voces: [
      {
        tipo: "oscilador",
        onda: "square",
        desde: 440,
        hasta: 520,
        inicio: 0,
        duracion: 0.04,
        pico: 0.3,
      },
    ],
  },
  linea: {
    prioritario: false,
    voces: [
      nota("square", DO5, 0, 0.07, 0.5),
      nota("square", MI5, 0.07, 0.07, 0.5),
      nota("square", SOL5, 0.14, 0.07, 0.5),
    ],
  },
  disparo: {
    prioritario: false,
    voces: [
      {
        tipo: "oscilador",
        onda: "square",
        desde: 880,
        hasta: 220,
        inicio: 0,
        duracion: 0.08,
        pico: 0.25,
      },
    ],
  },
  explosion: {
    prioritario: false,
    voces: [
      { tipo: "ruido", corteDesde: 1800, corteHasta: 200, inicio: 0, duracion: 0.3, pico: 0.35 },
      {
        tipo: "oscilador",
        onda: "sawtooth",
        desde: 110,
        hasta: 40,
        inicio: 0,
        duracion: 0.3,
        pico: 0.25,
      },
    ],
  },
  mina: {
    prioritario: false,
    voces: [
      { tipo: "ruido", corteDesde: 1200, corteHasta: 100, inicio: 0, duracion: 0.6, pico: 0.45 },
      {
        tipo: "oscilador",
        onda: "sine",
        desde: 90,
        hasta: 30,
        inicio: 0,
        duracion: 0.6,
        pico: 0.25,
      },
    ],
  },
  bandera: {
    prioritario: false,
    voces: [nota("square", 660, 0, 0.03, 0.3), nota("square", 880, 0.03, 0.04, 0.3)],
  },
  fin: {
    prioritario: true,
    voces: [
      nota("triangle", SOL4, 0, 0.1, 0.5),
      nota("triangle", MI4, 0.1, 0.1, 0.5),
      nota("triangle", DO4, 0.2, 0.1, 0.5),
    ],
  },
  // Empieza 0,30 s después para no pisar a «fin», que suena al abrirse la ventana (la respuesta de
  // la API llega casi a la vez).
  record: {
    prioritario: true,
    voces: [
      nota("square", DO5, 0.3, 0.09, 0.5),
      nota("square", MI5, 0.39, 0.09, 0.5),
      nota("square", SOL5, 0.48, 0.09, 0.5),
      nota("square", DO6, 0.57, 0.09, 0.5),
    ],
  },
};

/** La ganancia maestra: efectos cortos y a un volumen moderado. */
export const GANANCIA_MAESTRA = 0.3;
/** Lo que tarda en subir cada nota desde 0 (y que no haya chasquido al empezar). */
const SUBIDA = 0.005;
/** Lo que tarda en bajar a 0 lo que `V` calla (y que no haya chasquido). */
const BAJADA = 0.02;
/** Cuánto después de llegar a 0 se para una fuente. */
const MARGEN = 0.01;
/** Cuántos efectos suenan a la vez como mucho; los prioritarios no cuentan para este tope. */
export const MAXIMO_DE_EFECTOS = 6;
/** El mismo efecto no vuelve a sonar antes de estos segundos (la autorrepetición de una tecla). */
export const INTERVALO_MINIMO = 0.1;
/** La duración del ruido que se genera: lo más largo que dura una capa de ruido (la mina, 0,6 s). */
const SEGUNDOS_DE_RUIDO = 0.7;

/** El efecto de cada suceso de los juegos; los demás sucesos no suenan. */
const EFECTO_DE_SUCESO: ReadonlyMap<string, Efecto> = new Map<string, Efecto>([
  ["comer", "comer"],
  ["girar", "girar"],
  ["linea", "linea"],
  ["disparo", "disparo"],
  ["explosion", "explosion"],
  ["mina", "mina"],
  ["bandera", "bandera"],
]);

/** El efecto que suena con un suceso del juego, o `null` si ese suceso no suena. */
export function efectoDeSuceso(suceso: Suceso): Efecto | null {
  return EFECTO_DE_SUCESO.get(suceso.tipo) ?? null;
}

/** Lo que el sonido toma de fuera: el `AudioContext` y dónde se recuerda si está quitado. */
export interface EntornoDeSonido {
  /** Crea el contexto de audio, o da `null` si no hay Web Audio. Puede lanzar. */
  crearContexto(): ContextoDeAudio | null;
  /** Lo recordado (`"silenciado"` o `"activo"`), o `null` si no hay nada o no se puede leer. */
  leer(): string | null;
  /** Recuerda `"silenciado"` o `"activo"`. Puede lanzar. */
  escribir(valor: string): void;
}

/** La clave con la que el navegador recuerda si el sonido está quitado. */
export const CLAVE_DE_SONIDO = "recreativa.sonido";

/** El del navegador: nada se toca al importar, solo al usarlo. */
export const ENTORNO_DE_SONIDO_DEL_NAVEGADOR: EntornoDeSonido = {
  crearContexto: () => (typeof AudioContext === "undefined" ? null : new AudioContext()),
  leer: () => localStorage.getItem(CLAVE_DE_SONIDO),
  escribir: (valor) => localStorage.setItem(CLAVE_DE_SONIDO, valor),
};

/**
 * El estado del sonido (hito-2.md, «Sonido»): `arrancado` desde la primera tecla o clic sin el aviso
 * de ventana pequeña; `silenciado` según `V` y lo que recuerda el navegador.
 */
export interface EstadoDeSonido {
  readonly arrancado: boolean;
  readonly silenciado: boolean;
}

export interface Sonido {
  /** El estado; el mismo objeto mientras no cambia. */
  estado(): EstadoDeSonido;
  suscribir(oyente: () => void): () => void;
  /** Una tecla o un clic que no es `V`: arranca el sonido si no lo estaba. */
  gesto(): void;
  /** `V`: arranca si hace falta, quita o devuelve el sonido y lo recuerda. */
  alternar(): void;
  /** Toca un efecto en este instante. Sin arrancar o silenciado, no hace nada. */
  tocar(efecto: Efecto): void;
}

/** Lo que hay sonando de un efecto, para cortarlo con `V`. */
interface Toque {
  readonly efecto: GananciaDeAudio;
  readonly fuentes: readonly FuenteDeAudio[];
  readonly termina: number;
}

/** Ruido determinista (un generador congruencial), de -1 a 1: la misma forma en cada arranque. */
function llenarDeRuido(datos: Float32Array): void {
  let semilla = 12345;
  for (let i = 0; i < datos.length; i++) {
    semilla = (Math.imul(semilla, 1664525) + 1013904223) >>> 0;
    datos[i] = semilla / 2147483648 - 1;
  }
}

export function crearSonido(entorno: EntornoDeSonido): Sonido {
  const oyentes = new Set<() => void>();
  // Lo recordado se lee la primera vez que se pide el estado, ya en el navegador.
  let estado: EstadoDeSonido | null = null;
  let contexto: ContextoDeAudio | null = null;
  let maestra: GananciaDeAudio | null = null;
  let ruido: BufferDeAudio | null = null;
  let intentado = false;
  let activos: Toque[] = [];
  const ultimoInicio = new Map<Efecto, number>();

  const actual = (): EstadoDeSonido => {
    if (estado === null) {
      let guardado: string | null = null;
      try {
        guardado = entorno.leer();
      } catch {
        // Sin almacenamiento: empieza activo.
      }
      estado = { arrancado: false, silenciado: guardado === "silenciado" };
    }
    return estado;
  };

  const cambiar = (nuevo: EstadoDeSonido) => {
    estado = nuevo;
    for (const oyente of oyentes) {
      oyente();
    }
  };

  /** Crea el contexto la primera vez; después, solo vuelve a pedir que se reanude si no corre. */
  const arrancar = () => {
    if (!intentado) {
      intentado = true;
      try {
        const nuevo = entorno.crearContexto();
        if (nuevo) {
          const salida = nuevo.createGain();
          salida.gain.value = GANANCIA_MAESTRA;
          salida.connect(nuevo.destination);
          const largo = Math.ceil(nuevo.sampleRate * SEGUNDOS_DE_RUIDO);
          const buffer = nuevo.createBuffer(1, largo, nuevo.sampleRate);
          llenarDeRuido(buffer.getChannelData(0));
          contexto = nuevo;
          maestra = salida;
          ruido = buffer;
        }
      } catch {
        contexto = null;
        maestra = null;
        ruido = null;
      }
    }
    if (contexto && contexto.state !== "running") {
      try {
        Promise.resolve(contexto.resume()).catch(() => {});
      } catch {
        // Un navegador que no deja reanudar: el sonido sigue sin sonar, sin error.
      }
    }
    if (!actual().arrancado) {
      cambiar({ ...actual(), arrancado: true });
    }
  };

  /** Calla al instante lo que suena o está programado, con una bajada corta. Lo cortado no vuelve. */
  const callar = () => {
    if (!contexto) {
      return;
    }
    const ahora = contexto.currentTime;
    for (const toque of activos) {
      if (toque.termina <= ahora) {
        continue;
      }
      try {
        toque.efecto.gain.cancelScheduledValues(ahora);
        toque.efecto.gain.setValueAtTime(1, ahora);
        toque.efecto.gain.linearRampToValueAtTime(0, ahora + BAJADA);
      } catch {
        // Un nodo que ya acabó: no hay nada que bajar.
      }
      // Cada fuente aparte: que una falle no deja las demás sonando hasta su parada original.
      for (const fuente of toque.fuentes) {
        try {
          fuente.stop(ahora + BAJADA + MARGEN);
        } catch {
          // Una fuente que ya acabó: no hay nada que cortar.
        }
      }
    }
    activos = [];
  };

  /** Planifica las voces de un efecto desde `ahora`, cada una con su envolvente 0 → pico → 0. */
  const planificar = (
    audio: ContextoDeAudio,
    salida: GananciaDeAudio,
    receta: Receta,
    ahora: number,
  ): Toque => {
    const efecto = audio.createGain();
    efecto.gain.value = 1;
    efecto.connect(salida);
    const fuentes: FuenteDeAudio[] = [];
    let termina = ahora;
    for (const voz of receta.voces) {
      const t0 = ahora + voz.inicio;
      const t1 = t0 + voz.duracion;
      const envolvente = audio.createGain();
      envolvente.gain.value = 0;
      envolvente.gain.setValueAtTime(0, t0);
      envolvente.gain.linearRampToValueAtTime(voz.pico, t0 + Math.min(SUBIDA, voz.duracion / 2));
      envolvente.gain.linearRampToValueAtTime(0, t1);
      envolvente.connect(efecto);
      let fuente: FuenteDeAudio;
      if (voz.tipo === "oscilador") {
        const oscilador = audio.createOscillator();
        oscilador.type = voz.onda;
        oscilador.frequency.setValueAtTime(voz.desde, t0);
        if (voz.hasta !== voz.desde) {
          oscilador.frequency.exponentialRampToValueAtTime(voz.hasta, t1);
        }
        oscilador.connect(envolvente);
        fuente = oscilador;
      } else {
        const origen = audio.createBufferSource();
        origen.buffer = ruido;
        const filtro = audio.createBiquadFilter();
        filtro.type = "lowpass";
        filtro.frequency.setValueAtTime(voz.corteDesde, t0);
        filtro.frequency.exponentialRampToValueAtTime(voz.corteHasta, t1);
        origen.connect(filtro);
        filtro.connect(envolvente);
        fuente = origen;
      }
      fuente.start(t0);
      fuente.stop(t1 + MARGEN);
      fuentes.push(fuente);
      termina = Math.max(termina, t1 + MARGEN);
    }
    return { efecto, fuentes, termina };
  };

  return {
    estado: actual,
    suscribir(oyente) {
      oyentes.add(oyente);
      return () => {
        oyentes.delete(oyente);
      };
    },

    gesto() {
      arrancar();
    },

    alternar() {
      arrancar();
      const silenciado = !actual().silenciado;
      if (silenciado) {
        callar();
      }
      cambiar({ ...actual(), silenciado });
      try {
        entorno.escribir(silenciado ? "silenciado" : "activo");
      } catch {
        // Sin almacenamiento: el cambio vale mientras la web siga abierta.
      }
    },

    tocar(efecto) {
      const estadoActual = actual();
      if (!estadoActual.arrancado || estadoActual.silenciado || !contexto || !maestra) {
        return;
      }
      const receta = RECETAS[efecto];
      const ahora = contexto.currentTime;
      activos = activos.filter((toque) => toque.termina > ahora);
      if (!receta.prioritario) {
        const anterior = ultimoInicio.get(efecto);
        if (anterior !== undefined && ahora - anterior < INTERVALO_MINIMO) {
          return;
        }
        if (activos.length >= MAXIMO_DE_EFECTOS) {
          return;
        }
        // Con el contexto sin correr, el reloj no avanza y lo planificado esperaría a que se
        // reanude para sonar todo junto: solo se deja uno (el del gesto que lo arranca).
        if (contexto.state !== "running" && activos.length > 0) {
          return;
        }
      }
      try {
        activos.push(planificar(contexto, maestra, receta, ahora));
        ultimoInicio.set(efecto, ahora);
      } catch {
        // Web Audio que falla a medias: el efecto no suena, sin error.
      }
    },
  };
}

/** Un sonido sin Web Audio ni almacenamiento: el de las páginas montadas sin proveedor. */
export const SONIDO_INERTE: Sonido = crearSonido({
  crearContexto: () => null,
  leer: () => null,
  escribir: () => {},
});

export const ContextoSonido = createContext<Sonido>(SONIDO_INERTE);

export function useSonido(): Sonido {
  return useContext(ContextoSonido);
}

/** Al construir, en Node, no hay nada recordado: se pinta como activo y se corrige al hidratar. */
const ESTADO_AL_CONSTRUIR: EstadoDeSonido = { arrancado: false, silenciado: false };

/** El estado del sonido, que cambia con `V`. */
export function useEstadoDeSonido(): EstadoDeSonido {
  const sonido = useSonido();
  return useSyncExternalStore(sonido.suscribir, sonido.estado, () => ESTADO_AL_CONSTRUIR);
}
