import { crearAzar } from "./azar";
import type {
  Accion,
  Casilla,
  CrearJuego,
  Cuadricula,
  Escena,
  Juego,
  Marcador,
  Suceso,
} from "./juego";

/**
 * Las reglas de Derrumbe («Juegos» y «Derrumbe» de hito-2.md, con las de T-07 de hito-1.tareas.yaml y
 * las «Decisiones de Pedro» V1 R-21, R-22, R-33 y R-36 y V2 R-22): siete formas de cuatro bloques
 * que caen en un pozo de 10 × 20, giran con desplazamientos, se fijan y borran las filas completas.
 * TypeScript puro: con la misma semilla y las mismas llamadas, el resultado es el mismo; el orden de
 * las piezas sale de un generador propio, no del azar del navegador.
 */

/** Las columnas y las filas del pozo. */
export const COLUMNAS = 10;
export const FILAS = 20;

/** Los segundos por fila de caída sin líneas hechas. */
export const PERIODO_INICIAL = 0.8;

/** El periodo más corto: nunca cae más deprisa. */
export const PERIODO_MINIMO = 0.1;

/** Lo que baja el periodo cada 10 líneas, y las líneas que hacen falta para cada rebaja. */
export const REBAJA_POR_DECENA = 0.05;
export const LINEAS_POR_DECENA = 10;

/** El margen para que varios avances pequeños sumen un periodo exacto (16 × 0,05 s). */
const TOLERANCIA = 1e-9;

/** Las columnas que se prueba a desplazar una pieza que choca al girar, en este orden. */
export const DESPLAZAMIENTOS: readonly number[] = [-1, 1, -2, 2];

/** Los segundos por fila de caída con esas líneas hechas: 0,8 − 0,05 por cada 10, y como poco 0,1. */
export function periodo(lineas: number): number {
  const rebaja = REBAJA_POR_DECENA * Math.floor(lineas / LINEAS_POR_DECENA);
  return Math.max(PERIODO_MINIMO, PERIODO_INICIAL - rebaja);
}

/** Las casillas de la caja de una pieza, de arriba abajo; `true` es ocupada. */
export type Matriz = readonly (readonly boolean[])[];

/** Las siete formas, por su letra. */
export type IdDeForma = "i" | "o" | "t" | "s" | "z" | "j" | "l";

/** Lo que hay en cada casilla de la escena: vacía, o un bloque de una de las siete formas. */
export const CELDAS = {
  vacia: "vacia",
  i: "forma-i",
  o: "forma-o",
  t: "forma-t",
  s: "forma-s",
  z: "forma-z",
  j: "forma-j",
  l: "forma-l",
} as const;

/** Una forma: su caja al aparecer, su celda y la columna del pozo donde aparece su caja. */
export interface Forma {
  readonly id: IdDeForma;
  readonly celda: string;
  readonly matriz: Matriz;
  /** La columna del pozo donde aparece el borde izquierdo de su caja (la fila es siempre la 0). */
  readonly columna: number;
}

/** Una matriz desde sus filas de texto: `#` ocupada, `.` libre. */
function matrizDe(...filas: string[]): Matriz {
  return filas.map((fila) => [...fila].map((letra) => letra === "#"));
}

/** Las siete formas, con las matrices de V1 R-22, en el orden I, O, T, S, Z, J, L. */
export const FORMAS: readonly Forma[] = [
  { id: "i", celda: CELDAS.i, matriz: matrizDe("####", "....", "....", "...."), columna: 3 },
  { id: "o", celda: CELDAS.o, matriz: matrizDe("##", "##"), columna: 4 },
  { id: "t", celda: CELDAS.t, matriz: matrizDe(".#.", "###", "..."), columna: 3 },
  { id: "s", celda: CELDAS.s, matriz: matrizDe(".##", "##.", "..."), columna: 3 },
  { id: "z", celda: CELDAS.z, matriz: matrizDe("##.", ".##", "..."), columna: 3 },
  { id: "j", celda: CELDAS.j, matriz: matrizDe("#..", "###", "..."), columna: 3 },
  { id: "l", celda: CELDAS.l, matriz: matrizDe("..#", "###", "..."), columna: 3 },
];

/** La matriz girada en sentido horario: una sola regla para las siete formas, sin excepciones. */
export function girada(matriz: Matriz): Matriz {
  const alto = matriz.length;
  const ancho = (matriz[0] as readonly boolean[]).length;
  return Array.from({ length: ancho }, (_, f) =>
    Array.from(
      { length: alto },
      (_, c) => (matriz[alto - 1 - c] as readonly boolean[])[f] === true,
    ),
  );
}

/** La matriz de una forma con su celda en las ocupadas y `vacia` en las libres (la pieza siguiente). */
function vista(forma: Forma): Cuadricula {
  return forma.matriz.map((fila) => fila.map((ocupada) => (ocupada ? forma.celda : CELDAS.vacia)));
}

/** Una pieza en el pozo: su forma, su matriz (girada o no) y dónde está su caja. */
export interface Pieza {
  readonly forma: IdDeForma;
  readonly celda: string;
  readonly matriz: Matriz;
  /** La fila y la columna de la esquina de arriba a la izquierda de su caja. */
  readonly fila: number;
  readonly columna: number;
}

function piezaNueva(forma: Forma): Pieza {
  return {
    forma: forma.id,
    celda: forma.celda,
    matriz: forma.matriz,
    fila: 0,
    columna: forma.columna,
  };
}

/** Las casillas del pozo que ocupa una pieza, de arriba abajo. */
function casillasDe(pieza: Pieza): Casilla[] {
  const casillas: Casilla[] = [];
  pieza.matriz.forEach((fila, f) => {
    fila.forEach((ocupada, c) => {
      if (ocupada) {
        casillas.push({ fila: pieza.fila + f, columna: pieza.columna + c });
      }
    });
  });
  return casillas;
}

/**
 * El pozo y las líneas con que se puede empezar una partida, para las pruebas (igual que Desminado
 * acepta las minas): `pozo` son las filas de abajo (las últimas del pozo), una cadena de 10 letras
 * por fila, con `.` para el hueco y `I`, `O`, `T`, `S`, `Z`, `J` o `L` (siempre en mayúscula, aunque el
 * `id` de la forma sea una minúscula) para un bloque de esa forma;
 * ninguna puede estar completa. `lineas` son las líneas ya hechas, que fijan el periodo.
 */
export interface PreparacionDeDerrumbe {
  readonly pozo?: readonly string[];
  readonly lineas?: number;
}

function filaVacia(): string[] {
  return Array.from({ length: COLUMNAS }, () => CELDAS.vacia as string);
}

/** El pozo de una preparación, con sus filas de texto bien formadas, o un `RangeError`. */
function pozoPreparado(filas: readonly string[]): string[][] {
  if (filas.length > FILAS) {
    throw new RangeError(`el pozo preparado tiene ${filas.length} filas y caben ${FILAS}`);
  }
  const pozo = Array.from({ length: FILAS - filas.length }, filaVacia);
  for (const texto of filas) {
    const celdas = [...texto].map((letra) => {
      if (letra === ".") {
        return CELDAS.vacia as string;
      }
      const forma = FORMAS.find((otra) => otra.id.toUpperCase() === letra);
      if (!forma) {
        throw new RangeError(`el pozo preparado no entiende «${letra}» en «${texto}»`);
      }
      return forma.celda;
    });
    if (celdas.length !== COLUMNAS) {
      throw new RangeError(`la fila «${texto}» no tiene ${COLUMNAS} casillas`);
    }
    if (!celdas.includes(CELDAS.vacia)) {
      throw new RangeError(`la fila «${texto}» está completa`);
    }
    pozo.push(celdas);
  }
  return pozo;
}

/** El orden de las piezas: cada 7 seguidas son las siete formas, barajadas con el azar de la partida. */
export class Bolsa {
  private readonly azar: () => number;
  /** Las formas de la bolsa que aún no han salido; sale la última. */
  private pendientes: Forma[] = [];

  constructor(azar: () => number) {
    this.azar = azar;
  }

  siguiente(): Forma {
    if (this.pendientes.length === 0) {
      const formas = [...FORMAS];
      // Fisher–Yates con el generador de la partida.
      for (let i = formas.length - 1; i > 0; i--) {
        const j = Math.floor(this.azar() * (i + 1));
        [formas[i], formas[j]] = [formas[j] as Forma, formas[i] as Forma];
      }
      this.pendientes = formas;
    }
    return this.pendientes.pop() as Forma;
  }
}

/** Derrumbe: cumple `Juego`. La marca son los puntos (10 × n² por n filas a la vez); cuantos más, mejor. */
export class Derrumbe implements Juego {
  private readonly bolsa: Bolsa;
  /** Los bloques ya fijados, de arriba abajo, con la celda de su forma. */
  private pozo: string[][];
  private actual: Pieza;
  private proxima: Forma;
  private acumulado = 0;
  private cuentaDePuntos = 0;
  private cuentaDeLineas: number;
  private cuentaDeFijadas = 0;
  private sucesos: Suceso[] = [];
  terminado = false;
  ganado = false;

  constructor(semilla: number, preparacion: PreparacionDeDerrumbe = {}) {
    const { pozo = [], lineas = 0 } = preparacion;
    if (!Number.isInteger(lineas) || lineas < 0) {
      throw new RangeError(`las líneas preparadas (${lineas}) no son un entero de 0 o más`);
    }
    this.bolsa = new Bolsa(crearAzar(semilla));
    this.pozo = pozoPreparado(pozo);
    this.cuentaDeLineas = lineas;
    this.actual = piezaNueva(this.bolsa.siguiente());
    this.proxima = this.bolsa.siguiente();
    if (!this.cabe(this.actual)) {
      this.terminar();
    }
  }

  /** Si sus casillas ocupadas están dentro del pozo y libres (ninguna por encima de la fila 0). */
  private cabe(pieza: Pieza): boolean {
    return casillasDe(pieza).every(
      ({ fila, columna }) =>
        fila >= 0 &&
        fila < FILAS &&
        columna >= 0 &&
        columna < COLUMNAS &&
        (this.pozo[fila] as string[])[columna] === CELDAS.vacia,
    );
  }

  private mover(filas: number, columnas: number): boolean {
    const movida = {
      ...this.actual,
      fila: this.actual.fila + filas,
      columna: this.actual.columna + columnas,
    };
    if (!this.cabe(movida)) {
      return false;
    }
    this.actual = movida;
    return true;
  }

  /** Gira en sentido horario; si choca, prueba los desplazamientos; si ninguno cabe, no gira. */
  private girar(): void {
    const giro = { ...this.actual, matriz: girada(this.actual.matriz) };
    for (const desplazamiento of [0, ...DESPLAZAMIENTOS]) {
      const candidata = { ...giro, columna: giro.columna + desplazamiento };
      if (this.cabe(candidata)) {
        this.actual = candidata;
        this.sucesos.push({ tipo: "girar" });
        return;
      }
    }
  }

  private terminar(): void {
    this.terminado = true;
    this.sucesos.push({ tipo: "fin" });
  }

  /** Fija la pieza, borra las filas completas, suma los puntos y saca la siguiente. */
  private fijar(): void {
    for (const { fila, columna } of casillasDe(this.actual)) {
      (this.pozo[fila] as string[])[columna] = this.actual.celda;
    }
    this.cuentaDeFijadas += 1;
    this.sucesos.push({ tipo: "fijar" });
    const restantes = this.pozo.filter((fila) => fila.includes(CELDAS.vacia));
    const borradas = FILAS - restantes.length;
    if (borradas > 0) {
      this.pozo = [...Array.from({ length: borradas }, filaVacia), ...restantes];
      this.cuentaDeLineas += borradas;
      this.cuentaDePuntos += 10 * borradas * borradas;
      this.sucesos.push({ tipo: "linea", cantidad: borradas });
    }
    this.actual = piezaNueva(this.proxima);
    this.proxima = this.bolsa.siguiente();
    if (!this.cabe(this.actual)) {
      this.terminar();
    }
  }

  /** Mueve, gira o suelta la pieza; `abajo` solo baja si cabe y nunca la fija ni toca el tiempo. */
  accion(accion: Accion): void {
    if (this.terminado) {
      return;
    }
    switch (accion) {
      case "izquierda":
        this.mover(0, -1);
        return;
      case "derecha":
        this.mover(0, 1);
        return;
      case "abajo":
        this.mover(1, 0);
        return;
      case "girar":
        this.girar();
        return;
      case "soltar":
        while (this.mover(1, 0)) {
          // Baja hasta que no cabe.
        }
        this.acumulado = 0;
        this.fijar();
        return;
      default:
    }
  }

  /**
   * Acumula el tiempo y, por cada periodo, baja una fila o fija la pieza. El periodo se recalcula en
   * cada vuelta: lo que sobra cuenta para la pieza nueva con el periodo nuevo, así que un `avanzar`
   * largo equivale a muchos cortos (V1 R-36).
   */
  avanzar(segundos: number): void {
    if (this.terminado || !(segundos > 0)) {
      return;
    }
    this.acumulado += segundos;
    while (!this.terminado && this.acumulado + TOLERANCIA >= periodo(this.cuentaDeLineas)) {
      this.acumulado = Math.max(this.acumulado - periodo(this.cuentaDeLineas), 0);
      if (!this.mover(1, 0)) {
        this.fijar();
      }
    }
  }

  escena(): Escena {
    const cuadricula = this.pozo.map((fila) => [...fila]);
    if (!this.terminado) {
      for (const { fila, columna } of casillasDe(this.actual)) {
        (cuadricula[fila] as string[])[columna] = this.actual.celda;
      }
    }
    return { tipo: "cuadricula", cuadricula, cursor: null, siguiente: vista(this.proxima) };
  }

  marcador(): Marcador {
    return { puntos: this.cuentaDePuntos, lineas: this.cuentaDeLineas };
  }

  /** Los puntos al terminar la partida (también 0); `null` mientras se juega. */
  get marca(): number | null {
    return this.terminado ? this.cuentaDePuntos : null;
  }

  /** La pieza que cae (para los tests): su forma, su matriz y dónde está su caja. */
  get pieza(): Pieza {
    return this.actual;
  }

  /** La forma de la pieza siguiente (para los tests). */
  get formaSiguiente(): IdDeForma {
    return this.proxima.id;
  }

  /** Cuántas piezas se han fijado desde el comienzo (para los tests). */
  get fijadas(): number {
    return this.cuentaDeFijadas;
  }

  tomarSucesos(): Suceso[] {
    const sucesos = this.sucesos;
    this.sucesos = [];
    return sucesos;
  }
}

/** Cómo se crea una partida de Derrumbe, con su semilla. */
export const crearDerrumbe: CrearJuego = (semilla) => new Derrumbe(semilla);
