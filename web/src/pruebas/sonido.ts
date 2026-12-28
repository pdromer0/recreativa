import {
  type BufferDeAudio,
  type ContextoDeAudio,
  crearSonido,
  type EntornoDeSonido,
  type FiltroDeAudio,
  type FuenteDeBufferDeAudio,
  type GananciaDeAudio,
  type OsciladorDeAudio,
  type ParametroDeAudio,
  type Sonido,
} from "../sonido";

// El doble de Web Audio de los tests del sonido: un `AudioContext` falso que apunta cada nodo que se
// crea, cómo se conectan y cada orden sobre sus parámetros, con un reloj (`currentTime`) que mueve el
// test. De lo apuntado salen las «voces» (cada fuente que arranca) y los «toques» (el grupo de voces
// de un efecto), que es lo que comprueban los tests: qué se toca, cuándo y con qué envolvente.

export interface EventoDeParametro {
  readonly orden: "valor" | "lineal" | "exponencial" | "cancelar";
  readonly valor: number;
  readonly tiempo: number;
}

class ParametroFalso implements ParametroDeAudio {
  value = 0;
  readonly eventos: EventoDeParametro[] = [];
  setValueAtTime(valor: number, tiempo: number) {
    this.eventos.push({ orden: "valor", valor, tiempo });
  }
  linearRampToValueAtTime(valor: number, tiempo: number) {
    this.eventos.push({ orden: "lineal", valor, tiempo });
  }
  exponentialRampToValueAtTime(valor: number, tiempo: number) {
    this.eventos.push({ orden: "exponencial", valor, tiempo });
  }
  cancelScheduledValues(tiempo: number) {
    this.eventos.push({ orden: "cancelar", valor: 0, tiempo });
  }
}

export class NodoFalso {
  readonly salidas: unknown[] = [];
  connect(destino: unknown) {
    this.salidas.push(destino);
    return destino;
  }
}

class GananciaFalsa extends NodoFalso implements GananciaDeAudio {
  readonly gain = new ParametroFalso();
}

class FuenteFalsa extends NodoFalso {
  inicio: number | null = null;
  /** Cada llamada a `stop`, en orden. */
  readonly paradas: number[] = [];
  start(tiempo: number) {
    this.inicio = tiempo;
  }
  stop(tiempo: number) {
    this.paradas.push(tiempo);
  }
}

class OsciladorFalso extends FuenteFalsa implements OsciladorDeAudio {
  type: OscillatorType = "sine";
  readonly frequency = new ParametroFalso();
}

class FuenteDeBufferFalsa extends FuenteFalsa implements FuenteDeBufferDeAudio {
  buffer: BufferDeAudio | null = null;
}

class FiltroFalso extends NodoFalso implements FiltroDeAudio {
  type: BiquadFilterType = "lowpass";
  readonly frequency = new ParametroFalso();
}

/** Una fuente que ha arrancado, con lo que se sabe de ella al mirar el grafo hasta la salida. */
export interface Voz {
  readonly tipo: "oscilador" | "ruido";
  readonly onda: string | null;
  /** Los valores que se le ponen a la frecuencia del oscilador (inicial y final del barrido). */
  readonly frecuencias: number[];
  /** Los de la frecuencia de corte del filtro, si es ruido. */
  readonly cortes: number[];
  readonly inicio: number;
  /** La última parada pedida. */
  readonly parada: number | null;
  /** Los eventos de su envolvente (su ganancia propia). */
  readonly envolvente: readonly EventoDeParametro[];
  /** Los de la ganancia de su efecto, que `V` baja para callarlo. */
  readonly efecto: readonly EventoDeParametro[];
  /** El nodo de la ganancia del efecto: las voces de un mismo toque lo comparten. */
  readonly nodoDelEfecto: object;
}

/** Un efecto que suena: las voces que comparten ganancia de efecto. */
export interface Toque {
  readonly voces: readonly Voz[];
  /** Cuándo empieza la primera voz. */
  readonly inicio: number;
}

export class ContextoDeAudioFalso implements ContextoDeAudio {
  currentTime = 0;
  readonly sampleRate = 8000;
  state = "suspended";
  readonly destination = new NodoFalso();
  /** Cuántas veces se ha llamado a `resume`. */
  reanudaciones = 0;
  readonly osciladores: OsciladorFalso[] = [];
  /** Las fuentes (osciladores y de buffer) en el orden en que se crearon. */
  private readonly fuentes: FuenteFalsa[] = [];
  readonly fuentesDeBuffer: FuenteDeBufferFalsa[] = [];
  readonly ganancias: GananciaFalsa[] = [];
  readonly filtros: FiltroFalso[] = [];
  readonly buffers: Float32Array[] = [];

  constructor(private readonly opciones: { corre: boolean; rechaza: boolean }) {}

  resume(): Promise<void> {
    this.reanudaciones += 1;
    if (this.opciones.rechaza) {
      return Promise.reject(new Error("no se puede reanudar"));
    }
    if (this.opciones.corre) {
      this.state = "running";
    }
    return Promise.resolve();
  }
  createOscillator() {
    const nodo = new OsciladorFalso();
    this.osciladores.push(nodo);
    this.fuentes.push(nodo);
    return nodo;
  }
  createGain() {
    const nodo = new GananciaFalsa();
    this.ganancias.push(nodo);
    return nodo;
  }
  createBiquadFilter() {
    const nodo = new FiltroFalso();
    this.filtros.push(nodo);
    return nodo;
  }
  createBuffer(_canales: number, largo: number) {
    const datos = new Float32Array(largo);
    this.buffers.push(datos);
    return { getChannelData: () => datos };
  }
  createBufferSource() {
    const nodo = new FuenteDeBufferFalsa();
    this.fuentesDeBuffer.push(nodo);
    this.fuentes.push(nodo);
    return nodo;
  }

  /** Mueve el reloj del contexto. */
  avanzar(segundos: number) {
    this.currentTime += segundos;
  }

  /** Cuántos nodos se han creado en total. */
  nodos(): number {
    return (
      this.osciladores.length +
      this.fuentesDeBuffer.length +
      this.ganancias.length +
      this.filtros.length
    );
  }

  /** Las fuentes que han arrancado, en el orden en que se crearon. */
  voces(): Voz[] {
    const fuentes = this.fuentes.filter((fuente) => fuente.inicio !== null);
    return fuentes.map((fuente): Voz => {
      // La cadena de una fuente: [filtro], envolvente, ganancia del efecto, maestra.
      let nodo: unknown = fuente.salidas[0];
      let filtro: FiltroFalso | null = null;
      if (nodo instanceof FiltroFalso) {
        filtro = nodo;
        nodo = nodo.salidas[0];
      }
      const envolvente = nodo as GananciaFalsa;
      const efecto = envolvente.salidas[0] as GananciaFalsa;
      return {
        tipo: fuente instanceof OsciladorFalso ? "oscilador" : "ruido",
        onda: fuente instanceof OsciladorFalso ? fuente.type : null,
        frecuencias:
          fuente instanceof OsciladorFalso
            ? fuente.frequency.eventos.map((evento) => evento.valor)
            : [],
        cortes: filtro ? filtro.frequency.eventos.map((evento) => evento.valor) : [],
        inicio: fuente.inicio ?? 0,
        parada: fuente.paradas.at(-1) ?? null,
        envolvente: envolvente.gain.eventos,
        efecto: efecto.gain.eventos,
        nodoDelEfecto: efecto,
      };
    });
  }

  /** Los efectos que suenan, en orden: las voces agrupadas por su ganancia de efecto. */
  toques(): Toque[] {
    const grupos = new Map<object, Voz[]>();
    for (const voz of this.voces()) {
      grupos.set(voz.nodoDelEfecto, [...(grupos.get(voz.nodoDelEfecto) ?? []), voz]);
    }
    return [...grupos.values()].map((voces) => ({
      voces,
      inicio: Math.min(...voces.map((voz) => voz.inicio)),
    }));
  }
}

export interface OpcionesDeSonidoDePrueba {
  /** Si `resume` deja el contexto en marcha (por defecto sí). */
  readonly corre?: boolean;
  /** Si `resume` se rechaza. */
  readonly rechaza?: boolean;
  /** Si no hay Web Audio (`crearContexto` da `null`). */
  readonly sinWebAudio?: boolean;
  /** Si crear el contexto lanza. */
  readonly fallaAlCrear?: boolean;
  /** Lo que ya recuerda el navegador. */
  readonly guardado?: string | null;
  /** Si leer o escribir lo recordado lanza (almacenamiento bloqueado). */
  readonly almacenBloqueado?: boolean;
}

export interface SonidoDePrueba {
  readonly sonido: Sonido;
  readonly entorno: EntornoDeSonido;
  /** El contexto falso, o `null` mientras no se ha creado (sin arrancar). */
  contexto(): ContextoDeAudioFalso | null;
  /** Cuántos contextos se han creado. */
  creados(): number;
  /** Lo que hay recordado, y cuántas veces se ha escrito. */
  readonly almacen: { valor: string | null; escrituras: number };
}

/** Un sonido real con el doble de Web Audio y un almacenamiento en memoria. */
export function crearSonidoDePrueba(opciones: OpcionesDeSonidoDePrueba = {}): SonidoDePrueba {
  const almacen = { valor: opciones.guardado ?? null, escrituras: 0 };
  const creados: ContextoDeAudioFalso[] = [];
  const entorno: EntornoDeSonido = {
    crearContexto() {
      if (opciones.fallaAlCrear) {
        throw new Error("sin audio");
      }
      if (opciones.sinWebAudio) {
        return null;
      }
      const contexto = new ContextoDeAudioFalso({
        corre: opciones.corre ?? true,
        rechaza: opciones.rechaza ?? false,
      });
      creados.push(contexto);
      return contexto;
    },
    leer() {
      if (opciones.almacenBloqueado) {
        throw new Error("almacenamiento bloqueado");
      }
      return almacen.valor;
    },
    escribir(valor) {
      if (opciones.almacenBloqueado) {
        throw new Error("almacenamiento bloqueado");
      }
      almacen.valor = valor;
      almacen.escrituras += 1;
    },
  };
  return {
    sonido: crearSonido(entorno),
    entorno,
    contexto: () => creados.at(-1) ?? null,
    creados: () => creados.length,
    almacen,
  };
}
