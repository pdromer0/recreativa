import type {
  Accion,
  Casilla,
  CrearJuego,
  Direccion,
  Escena,
  Juego,
  Marcador,
  Suceso,
} from "./juego";

/**
 * Las reglas de Víbora («Juegos» y «Víbora» de hito-2.md): una serpiente que come y crece en un
 * tablero cerrado. TypeScript puro: con la misma semilla y las mismas llamadas, el resultado es el
 * mismo; la comida sale de un generador propio, no del azar del navegador.
 */

/** Los segundos entre dos pasos de la serpiente. */
export const PERIODO = 0.125;

/** El margen para que varios avances pequeños sumen un periodo exacto (5 × 0,025 s). */
const TOLERANCIA = 1e-9;

/** Las casillas de la serpiente al empezar. */
export const LARGO_INICIAL = 3;

/** Las columnas y las filas del tablero de la partida. */
export const COLUMNAS = 30;
export const FILAS = 18;

/** Cada cuántos segundos de partida aparece o desaparece la lengua. */
export const MEDIO_PERIODO_DE_LENGUA = 0.5;

/** Lo que hay en cada casilla de la escena (la cabeza lleva la dirección en que avanza). */
export const CELDAS = {
  vacia: "vacia",
  comida: "comida",
  cuerpo: "cuerpo",
  cabeza: {
    arriba: "cabeza-arriba",
    abajo: "cabeza-abajo",
    izquierda: "cabeza-izquierda",
    derecha: "cabeza-derecha",
  },
} as const;

const MOVIMIENTOS: Readonly<Record<Direccion, { df: number; dc: number }>> = {
  arriba: { df: -1, dc: 0 },
  abajo: { df: 1, dc: 0 },
  izquierda: { df: 0, dc: -1 },
  derecha: { df: 0, dc: 1 },
};

const OPUESTAS: Readonly<Record<Direccion, Direccion>> = {
  arriba: "abajo",
  abajo: "arriba",
  izquierda: "derecha",
  derecha: "izquierda",
};

function esDireccion(accion: Accion): accion is Direccion {
  return Object.hasOwn(MOVIMIENTOS, accion);
}

/** Un generador de números en [0, 1) que depende solo de la semilla (mulberry32). */
function crearAzar(semilla: number): () => number {
  let estado = semilla >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Víbora: cumple `Juego`. La marca son los puntos (las comidas); cuantos más, mejor. */
export class Vibora implements Juego {
  private readonly columnas: number;
  private readonly filas: number;
  private readonly azar: () => number;
  /** La serpiente, con la cabeza primero y la cola al final. */
  private cuerpo: Casilla[];
  private direccion: Direccion = "derecha";
  /** El giro del próximo paso: solo la primera flecha válida. */
  private pendiente: Direccion | null = null;
  private acumulado = 0;
  private segundos = 0;
  private puntos = 0;
  private comida: Casilla | null;
  private sucesos: Suceso[] = [];
  terminado = false;
  ganado = false;

  constructor(semilla: number, columnas = COLUMNAS, filas = FILAS) {
    if (
      !Number.isInteger(columnas) ||
      !Number.isInteger(filas) ||
      columnas < LARGO_INICIAL + 1 ||
      filas < 1
    ) {
      throw new RangeError(`el tablero de ${columnas}×${filas} es demasiado pequeño`);
    }
    this.columnas = columnas;
    this.filas = filas;
    this.azar = crearAzar(semilla);
    const fila = Math.floor(filas / 2);
    const columna = Math.floor(columnas / 2);
    this.cuerpo = Array.from({ length: LARGO_INICIAL }, (_, i) => ({
      fila,
      columna: columna - i,
    }));
    this.comida = this.nuevaComida();
  }

  /** Una casilla libre al azar, o `null` si no queda ninguna. */
  private nuevaComida(): Casilla | null {
    const ocupadas = new Set(
      this.cuerpo.map(({ fila, columna }) => fila * this.columnas + columna),
    );
    const libres: Casilla[] = [];
    for (let fila = 0; fila < this.filas; fila++) {
      for (let columna = 0; columna < this.columnas; columna++) {
        if (!ocupadas.has(fila * this.columnas + columna)) {
          libres.push({ fila, columna });
        }
      }
    }
    return libres[Math.floor(this.azar() * libres.length)] ?? null;
  }

  /** Una flecha válida queda pendiente para el paso siguiente; lo demás no hace nada. */
  accion(accion: Accion): void {
    if (this.terminado || !esDireccion(accion) || this.pendiente !== null) {
      return;
    }
    if (accion === this.direccion || accion === OPUESTAS[this.direccion]) {
      return;
    }
    this.pendiente = accion;
  }

  /** Acumula el tiempo y da un paso por cada periodo completo. */
  avanzar(segundos: number): void {
    if (this.terminado || !(segundos > 0)) {
      return;
    }
    this.segundos += segundos;
    this.acumulado += segundos;
    while (this.acumulado + TOLERANCIA >= PERIODO && !this.terminado) {
      this.acumulado = Math.max(this.acumulado - PERIODO, 0);
      this.paso();
    }
  }

  private terminar(ganado: boolean): void {
    this.terminado = true;
    this.ganado = ganado;
    this.sucesos.push({ tipo: "fin" });
  }

  private paso(): void {
    if (this.pendiente !== null) {
      this.direccion = this.pendiente;
      this.pendiente = null;
    }
    const { df, dc } = MOVIMIENTOS[this.direccion];
    const cabeza = this.cuerpo[0] as Casilla;
    const nueva: Casilla = { fila: cabeza.fila + df, columna: cabeza.columna + dc };
    const come = this.comida?.fila === nueva.fila && this.comida.columna === nueva.columna;
    // La cola deja su casilla en este paso si no come, y cuenta como libre. Si come, la casilla
    // nueva es la comida, que nunca está bajo la serpiente: da igual.
    const fuera =
      nueva.fila < 0 ||
      nueva.fila >= this.filas ||
      nueva.columna < 0 ||
      nueva.columna >= this.columnas;
    const choca =
      fuera ||
      this.cuerpo
        .slice(0, -1)
        .some(({ fila, columna }) => fila === nueva.fila && columna === nueva.columna);
    if (choca) {
      this.terminar(false);
      return;
    }
    this.cuerpo.unshift(nueva);
    if (!come) {
      this.cuerpo.pop();
      return;
    }
    this.puntos += 1;
    this.sucesos.push({ tipo: "comer" });
    this.comida = this.nuevaComida();
    if (this.comida === null) {
      this.terminar(true);
    }
  }

  escena(): Escena {
    const cuadricula: string[][] = Array.from({ length: this.filas }, () =>
      Array.from({ length: this.columnas }, () => CELDAS.vacia as string),
    );
    if (this.comida) {
      (cuadricula[this.comida.fila] as string[])[this.comida.columna] = CELDAS.comida;
    }
    this.cuerpo.forEach(({ fila, columna }, i) => {
      (cuadricula[fila] as string[])[columna] =
        i === 0 ? CELDAS.cabeza[this.direccion] : CELDAS.cuerpo;
    });
    return { tipo: "cuadricula", cuadricula, cursor: null, siguiente: null };
  }

  marcador(): Marcador {
    return { puntos: this.puntos };
  }

  /** Los segundos de partida que ha recibido (los que mueven la lengua); parados al terminar. */
  get tiempo(): number {
    return this.segundos;
  }

  /** Si la lengua se ve: aparece y desaparece cada 0,5 s de partida, empezando oculta. */
  get lengua(): boolean {
    return Math.floor((this.segundos + TOLERANCIA) / MEDIO_PERIODO_DE_LENGUA) % 2 === 1;
  }

  /** Los puntos al terminar la partida (también 0); `null` mientras se juega. */
  get marca(): number | null {
    return this.terminado ? this.puntos : null;
  }

  tomarSucesos(): Suceso[] {
    const sucesos = this.sucesos;
    this.sucesos = [];
    return sucesos;
  }
}

/** Cómo se crea una partida de Víbora, con su semilla. */
export const crearVibora: CrearJuego = (semilla) => new Vibora(semilla);
