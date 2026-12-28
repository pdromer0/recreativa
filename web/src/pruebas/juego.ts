import type { Accion, Casilla, Direccion, Escena, Juego, Marcador, Suceso } from "../reglas/juego";

// El juego de prueba del motor, solo para los tests: cumple la interfaz común, cuenta el tiempo que
// recibe, apunta lo que le llega y termina cuando el test dice (con una acción o al llegar a un
// tiempo), ganando o no y con la marca que se le diga.

export interface OpcionesJuegoDePrueba {
  /** Si pide las flechas mantenidas (implementa `mantener`). */
  readonly mantenidas: boolean;
  /** Si admite el ratón (implementa `apuntar`). */
  readonly raton: boolean;
}

export class JuegoDePrueba implements Juego {
  readonly semilla: number;
  /** Cada `avanzar`, con sus segundos. */
  readonly avances: number[] = [];
  /** Cada acción, en orden. */
  readonly acciones: Accion[] = [];
  /** Cada lista de flechas mantenidas que le ha llegado. */
  readonly mantenidasRecibidas: (readonly Direccion[])[] = [];
  /** Cada casilla a la que se ha llevado el cursor. */
  readonly apuntadas: Casilla[] = [];

  /** Termina al recibir esta acción. */
  terminaCon: Accion | null = null;
  /** Termina al haber recibido estos segundos en total. */
  terminaA: number | null = null;
  /** Si gana al terminar. */
  ganaAlTerminar = false;
  /** La marca al terminar. */
  marcaAlTerminar: number | null = null;

  terminado = false;
  ganado = false;
  marca: number | null = null;

  readonly mantener?: (flechas: readonly Direccion[]) => void;
  readonly apuntar?: (casilla: Casilla) => void;

  private sucesos: Suceso[] = [];

  constructor(semilla: number, opciones: OpcionesJuegoDePrueba) {
    this.semilla = semilla;
    if (opciones.mantenidas) {
      this.mantener = (flechas) => {
        this.comprobarQueSigue("mantener");
        this.mantenidasRecibidas.push([...flechas]);
      };
    }
    if (opciones.raton) {
      this.apuntar = (casilla) => {
        this.comprobarQueSigue("apuntar");
        this.apuntadas.push(casilla);
      };
    }
  }

  /** El tiempo recibido en total. */
  get tiempo(): number {
    return this.avances.reduce((suma, segundos) => suma + segundos, 0);
  }

  /** Lo que ha recibido tras terminar: el motor no debería pasarle nada más. */
  readonly trasTerminar: string[] = [];

  private comprobarQueSigue(que: string) {
    if (this.terminado) {
      this.trasTerminar.push(que);
    }
  }

  private terminar() {
    this.terminado = true;
    this.ganado = this.ganaAlTerminar;
    this.marca = this.marcaAlTerminar;
    this.sucesos.push({ tipo: "fin" });
  }

  /** Hace que el juego dé un suceso (para el sonido) en el próximo `tomarSucesos`. */
  emitir(suceso: Suceso): void {
    this.sucesos.push(suceso);
  }

  accion(accion: Accion): void {
    this.comprobarQueSigue(`accion ${accion}`);
    this.acciones.push(accion);
    this.sucesos.push({ tipo: accion });
    if (accion === this.terminaCon) {
      this.terminar();
    }
  }

  avanzar(segundos: number): void {
    this.comprobarQueSigue("avanzar");
    this.avances.push(segundos);
    if (this.terminaA !== null && this.tiempo >= this.terminaA - 1e-9) {
      this.terminar();
    }
  }

  escena(): Escena {
    return {
      tipo: "cuadricula",
      cuadricula: [["vacia", "vacia"]],
      cursor: this.apuntadas.at(-1) ?? null,
      siguiente: null,
    };
  }

  marcador(): Marcador {
    return { tiempo: this.tiempo, acciones: this.acciones.length };
  }

  tomarSucesos(): Suceso[] {
    const sucesos = this.sucesos;
    this.sucesos = [];
    return sucesos;
  }
}

/** Los juegos de prueba creados, en orden; el último es el de la partida actual. */
export const JUEGOS_CREADOS: JuegoDePrueba[] = [];

/** Cómo se crea el juego de prueba con esas opciones; apunta cada uno en `JUEGOS_CREADOS`. */
export function crearJuegoDePrueba(opciones: OpcionesJuegoDePrueba) {
  return (semilla: number): JuegoDePrueba => {
    const juego = new JuegoDePrueba(semilla, opciones);
    JUEGOS_CREADOS.push(juego);
    return juego;
  };
}

/** El color con el que se dibuja el juego de prueba: lo que se pinta de él se reconoce. */
export const COLOR_DEL_JUEGO = "#00ff00";

/** Dibuja la escena del juego de prueba: un rectángulo por acción recibida. */
export function dibujarJuegoDePrueba(contexto: CanvasRenderingContext2D, juego: Juego): void {
  contexto.fillStyle = COLOR_DEL_JUEGO;
  contexto.fillRect(0, 0, 10, 10 + (juego.marcador().acciones ?? 0));
}

/** El tablero de 10 × 10 casillas de 10 px arriba a la izquierda del lienzo, para el ratón. */
export function casillaDePrueba(x: number, y: number): Casilla | null {
  if (x < 0 || y < 0 || x >= 100 || y >= 100) {
    return null;
  }
  return { fila: Math.floor(y / 10), columna: Math.floor(x / 10) };
}
