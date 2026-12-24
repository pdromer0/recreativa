import { crearAzar } from "./azar";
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
 * Las reglas de Desminado («Juegos» y «Desminado» de hito-2.md; las de T-06 del hito 1): abrir las
 * casillas sin mina de un tablero de 16 × 16. TypeScript puro: con la misma semilla y las mismas
 * llamadas, el resultado es el mismo; las minas salen de un generador propio, no del azar del
 * navegador, al primer descubrimiento efectivo.
 */

export const FILAS = 16;
export const COLUMNAS = 16;
export const MINAS = 40;

/** La casilla en la que empieza el cursor. */
export const CURSOR_INICIAL: Casilla = { fila: 7, columna: 7 };

/** Las décimas de segundo que no se pasan: 99 999,9 s, el máximo del contrato y de la API. */
export const MARCA_MAXIMA = 999_999;

/** El margen para que varios avances pequeños sumen una décima exacta (10 × 0,1 s). */
const TOLERANCIA = 1e-9;

/** Lo que hay en cada casilla de la escena; las abiertas son `libre` o `numero-N` (N de 1 a 8). */
export const CELDAS = {
  oculta: "oculta",
  bandera: "bandera",
  libre: "libre",
  mina: "mina",
  /** La mina que se ha destapado al perder. */
  minaDestapada: "mina-destapada",
} as const;

/** La celda de una casilla abierta según sus minas alrededor (0 a 8). */
export const NUMEROS: readonly string[] = [
  CELDAS.libre,
  "numero-1",
  "numero-2",
  "numero-3",
  "numero-4",
  "numero-5",
  "numero-6",
  "numero-7",
  "numero-8",
];

const MOVIMIENTOS: Readonly<Record<Direccion, { df: number; dc: number }>> = {
  arriba: { df: -1, dc: 0 },
  abajo: { df: 1, dc: 0 },
  izquierda: { df: 0, dc: -1 },
  derecha: { df: 0, dc: 1 },
};

function esDireccion(accion: Accion): accion is Direccion {
  return Object.hasOwn(MOVIMIENTOS, accion);
}

/** El número de una casilla en el tablero, contando por filas de arriba abajo. */
function indice({ fila, columna }: Casilla): number {
  return fila * COLUMNAS + columna;
}

function casillaDe(i: number): Casilla {
  return { fila: Math.floor(i / COLUMNAS), columna: i % COLUMNAS };
}

/** Si la casilla es una del tablero: coordenadas enteras dentro de las 16 × 16. */
function dentro({ fila, columna }: Casilla): boolean {
  return (
    Number.isInteger(fila) &&
    Number.isInteger(columna) &&
    fila >= 0 &&
    fila < FILAS &&
    columna >= 0 &&
    columna < COLUMNAS
  );
}

/** Los números de las casillas que rodean a una (hasta 8). */
function vecinas(i: number): number[] {
  const { fila, columna } = casillaDe(i);
  const resultado: number[] = [];
  for (let f = Math.max(0, fila - 1); f <= Math.min(FILAS - 1, fila + 1); f++) {
    for (let c = Math.max(0, columna - 1); c <= Math.min(COLUMNAS - 1, columna + 1); c++) {
      if (f !== fila || c !== columna) {
        resultado.push(indice({ fila: f, columna: c }));
      }
    }
  }
  return resultado;
}

/**
 * Desminado: cumple `Juego`. La marca son las décimas de segundo al ganar, y cuantas menos, mejor;
 * al perder no hay marca.
 */
export class Desminado implements Juego {
  private readonly azar: () => number;
  private posicion: Casilla = CURSOR_INICIAL;
  private minado = new Set<number>();
  /** Las minas que tiene cada casilla alrededor; vacío hasta que se colocan las minas. */
  private cuentas: number[] = [];
  /** Si ya están colocadas las minas. */
  private colocadas = false;
  /** Si ha habido un descubrimiento efectivo: desde entonces corre el cronómetro. */
  private empezada = false;
  private readonly abiertas = new Set<number>();
  private readonly banderas = new Set<number>();
  private pisada: number | null = null;
  private segundos = 0;
  private sucesos: Suceso[] = [];
  terminado = false;
  ganado = false;

  /**
   * `minasDadas` es solo para las pruebas: las 40 minas ya puestas, que el primer descubrimiento no
   * mueve ni protege. Sin ellas, se colocan al primer descubrimiento efectivo.
   */
  constructor(semilla: number, minasDadas?: readonly Casilla[]) {
    this.azar = crearAzar(semilla);
    if (minasDadas) {
      for (const mina of minasDadas) {
        if (!dentro(mina)) {
          throw new RangeError(`la mina (${mina.fila}, ${mina.columna}) no está en el tablero`);
        }
      }
      const dadas = new Set(minasDadas.map(indice));
      if (dadas.size !== MINAS || minasDadas.length !== MINAS) {
        throw new RangeError(
          `hacen falta exactamente ${MINAS} minas distintas: se pasaron ${minasDadas.length} y ${dadas.size} son distintas`,
        );
      }
      this.fijarMinas(dadas);
    }
  }

  /** Las minas de la partida, de arriba abajo y de izquierda a derecha (vacío antes de empezar). */
  minas(): Casilla[] {
    return [...this.minado].sort((a, b) => a - b).map(casillaDe);
  }

  private fijarMinas(minas: Set<number>): void {
    this.minado = minas;
    this.cuentas = Array.from(
      { length: FILAS * COLUMNAS },
      (_, i) => vecinas(i).filter((otra) => minas.has(otra)).length,
    );
    this.colocadas = true;
  }

  /** Las 40 minas al azar, fuera de `abierta` y sus vecinas: Fisher–Yates parcial en orden de filas. */
  private colocarMinas(abierta: number): void {
    const protegidas = new Set([abierta, ...vecinas(abierta)]);
    const candidatas: number[] = [];
    for (let i = 0; i < FILAS * COLUMNAS; i++) {
      if (!protegidas.has(i)) {
        candidatas.push(i);
      }
    }
    for (let k = 0; k < MINAS; k++) {
      const j = k + Math.floor(this.azar() * (candidatas.length - k));
      const intercambio = candidatas[j] as number;
      candidatas[j] = candidatas[k] as number;
      candidatas[k] = intercambio;
    }
    this.fijarMinas(new Set(candidatas.slice(0, MINAS)));
  }

  /** Mueve el cursor, descubre o marca la casilla señalada; lo demás, nada. */
  accion(accion: Accion): void {
    if (this.terminado) {
      return;
    }
    if (esDireccion(accion)) {
      const { df, dc } = MOVIMIENTOS[accion];
      this.posicion = {
        fila: Math.min(Math.max(this.posicion.fila + df, 0), FILAS - 1),
        columna: Math.min(Math.max(this.posicion.columna + dc, 0), COLUMNAS - 1),
      };
    } else if (accion === "descubrir") {
      this.descubrir(indice(this.posicion));
    } else if (accion === "marcar") {
      this.marcar(indice(this.posicion));
    }
  }

  /** Lleva el cursor a una casilla (el clic); fuera del tablero, o terminada la partida, nada. */
  apuntar(casilla: Casilla): void {
    if (!this.terminado && dentro(casilla)) {
      this.posicion = { fila: casilla.fila, columna: casilla.columna };
    }
  }

  private marcar(i: number): void {
    if (this.abiertas.has(i)) {
      return;
    }
    if (!this.banderas.delete(i)) {
      this.banderas.add(i);
    }
    this.sucesos.push({ tipo: "bandera" });
  }

  private descubrir(i: number): void {
    // Una bandera protege la casilla, y descubrir sobre ella no cuenta como el primero.
    if (this.banderas.has(i) || this.abiertas.has(i)) {
      return;
    }
    if (!this.colocadas) {
      this.colocarMinas(i);
    }
    this.empezada = true;
    if (this.minado.has(i)) {
      this.pisada = i;
      this.terminado = true;
      this.sucesos.push({ tipo: "mina" });
      return;
    }
    this.abrir(i);
    this.sucesos.push({ tipo: "descubrir" });
    if (this.abiertas.size === FILAS * COLUMNAS - this.minado.size) {
      this.terminado = true;
      this.ganado = true;
      this.sucesos.push({ tipo: "ganar" });
    }
  }

  /** Abre `inicio` y, desde cada casilla sin minas alrededor, sus vecinas, salvo las banderas. */
  private abrir(inicio: number): void {
    const pendientes = [inicio];
    while (pendientes.length > 0) {
      const i = pendientes.pop() as number;
      if (this.abiertas.has(i) || this.banderas.has(i)) {
        continue;
      }
      this.abiertas.add(i);
      if (this.cuentas[i] === 0) {
        pendientes.push(...vecinas(i));
      }
    }
  }

  /** Suma tiempo al cronómetro, que corre solo desde el primer descubrimiento y hasta terminar. */
  avanzar(segundos: number): void {
    if (this.terminado || !this.empezada || !(segundos > 0)) {
      return;
    }
    this.segundos += segundos;
  }

  /** Las décimas de segundo enteras (redondeando hacia abajo), sin pasar de 99 999,9 s. */
  private decimas(): number {
    return Math.min(Math.floor(this.segundos * 10 + TOLERANCIA), MARCA_MAXIMA);
  }

  private celda(i: number): string {
    if (this.terminado && this.minado.has(i)) {
      return i === this.pisada ? CELDAS.minaDestapada : CELDAS.mina;
    }
    if (this.abiertas.has(i)) {
      return NUMEROS[this.cuentas[i] as number] as string;
    }
    return this.banderas.has(i) ? CELDAS.bandera : CELDAS.oculta;
  }

  escena(): Escena {
    const cuadricula = Array.from({ length: FILAS }, (_, fila) =>
      Array.from({ length: COLUMNAS }, (_, columna) => this.celda(indice({ fila, columna }))),
    );
    return { tipo: "cuadricula", cuadricula, cursor: this.posicion, siguiente: null };
  }

  /** El tiempo en décimas de segundo (`tiempo`) y las minas que faltan (`minas`, puede ser negativo). */
  marcador(): Marcador {
    return { tiempo: this.decimas(), minas: MINAS - this.banderas.size };
  }

  /** Las décimas al ganar (también 0); `null` mientras se juega o al perder. */
  get marca(): number | null {
    return this.ganado ? this.decimas() : null;
  }

  tomarSucesos(): Suceso[] {
    const sucesos = this.sucesos;
    this.sucesos = [];
    return sucesos;
  }
}

/** Cómo se crea una partida de Desminado, con su semilla. */
export const crearDesminado: CrearJuego = (semilla) => new Desminado(semilla);
