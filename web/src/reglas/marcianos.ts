import { crearAzar } from "./azar";
import type {
  Accion,
  CrearJuego,
  Direccion,
  Escena,
  Juego,
  Marcador,
  Objeto,
  Suceso,
} from "./juego";

/**
 * Las reglas de Marcianos («Marcianos» de hito-2.md): una formación de 3 × 7 enemigos que se mueve
 * de lado y baja, una nave que se mueve mientras se mantienen `←` o `→` y dispara con `Espacio`,
 * disparos enemigos, escudo, vidas y oleadas. Todo en píxeles del lienzo de 320 × 240 (`x` hacia la
 * derecha e `y` hacia abajo). Las reglas avanzan en pasos fijos de 1/120 s: un `avanzar` largo deja
 * el mismo estado que varios cortos que sumen lo mismo. TypeScript puro: con la misma semilla y las
 * mismas llamadas, el resultado es el mismo; el azar sale de un generador propio.
 */

/** El lienzo, en píxeles. */
export const ANCHO = 320;
export const ALTO = 240;

/** Los pasos de las reglas por segundo, y lo que dura cada uno. */
export const PASOS_POR_SEGUNDO = 120;
export const PASO = 1 / PASOS_POR_SEGUNDO;

/** El margen para que varios avances pequeños sumen un paso o un intervalo exacto. */
const TOLERANCIA = 1e-9;

/** La formación: filas y columnas. */
export const FILAS = 3;
export const COLUMNAS = 7;

/** Lo que se queda la formación de cada borde antes de bajar, y lo que queda la nave. */
export const MARGEN = 8;

/** Lo que baja la formación al llegar a un lado. */
export const BAJADA = 8;

/** La velocidad de la formación en la oleada 1, lo que se multiplica en cada una y su tope (px/s). */
export const VELOCIDAD_INICIAL = 16;
export const AUMENTO_DE_VELOCIDAD = 1.1;
export const VELOCIDAD_MAXIMA = 48;

/** El intervalo entre disparos enemigos en la oleada 1, lo que se multiplica en cada una y su mínimo (s). */
export const INTERVALO_INICIAL = 1;
export const REBAJA_DE_INTERVALO = 0.9;
export const INTERVALO_MINIMO = 0.4;

/** Los disparos enemigos que puede haber a la vez en vuelo. */
export const MAXIMO_DE_DISPAROS_ENEMIGOS = 3;

/** La nave: su tamaño, el borde de arriba y su velocidad (px/s). */
export const NAVE = { ancho: 16, alto: 8, y: 216, velocidad: 96 } as const;

/** Los disparos (propio y enemigos) miden 2 × 6; el propio sube a 192 px/s y los enemigos bajan a 96. */
export const DISPARO = { ancho: 2, alto: 6 } as const;
export const VELOCIDAD_DEL_DISPARO = 192;
export const VELOCIDAD_DEL_DISPARO_ENEMIGO = 96;

/** Las vidas y los segmentos del escudo al empezar. */
export const VIDAS = 3;
export const ESCUDO = 5;

/** Los pasos sin daño tras perder una vida (1 s). */
export const PASOS_SIN_DANO = PASOS_POR_SEGUNDO;

/** La altura de la nave: un enemigo vivo cuyo borde de abajo llega a ella termina la partida. */
export const ALTURA_DE_FIN = NAVE.y;

/** La puntuación nunca pasa de aquí (la marca máxima del contrato). */
export const PUNTUACION_MAXIMA = 999_999;

/** Los pasos de cada uno de los dos dibujos de los enemigos (0,5 s). */
export const PASOS_POR_DIBUJO = PASOS_POR_SEGUNDO / 2;

/** Los pasos de cada fase de la estela de la nave y de su parpadeo en el segundo sin daño. */
export const PASOS_DE_ESTELA = 6;
export const PASOS_DE_PARPADEO = 12;

/** El `dibujo` de la nave cuando el parpadeo la apaga: no se pinta. */
export const NAVE_APAGADA = 2;

/** Un tipo de enemigo: su nombre en la escena, su tamaño y sus puntos. */
export interface TipoDeEnemigo {
  readonly tipo: string;
  readonly ancho: number;
  readonly alto: number;
  readonly puntos: number;
}

/** Los tipos de enemigo de cada fila, de arriba abajo. */
export const TIPOS: readonly TipoDeEnemigo[] = [
  { tipo: "rombo", ancho: 8, alto: 8, puntos: 30 },
  { tipo: "alado", ancho: 12, alto: 8, puntos: 20 },
  { tipo: "acorazado", ancho: 16, alto: 16, puntos: 10 },
];

/** Los nombres de los objetos de la escena que no son enemigos. */
export const OBJETOS = {
  nave: "nave",
  disparo: "disparo",
  disparoEnemigo: "disparo-enemigo",
} as const;

/** El centro de un enemigo de esa columna en la posición de salida. */
export function centroDeSalida(columna: number): number {
  return 88 + 24 * columna;
}

/** El borde de arriba de un enemigo de esa fila en la posición de salida. */
export function arribaDeSalida(fila: number): number {
  return 32 + 20 * fila;
}

/** La velocidad de la formación en la oleada `n` (desde 1): 16 × 1,1^(n − 1), y como mucho 48. */
export function velocidad(oleada: number): number {
  return Math.min(VELOCIDAD_MAXIMA, VELOCIDAD_INICIAL * AUMENTO_DE_VELOCIDAD ** (oleada - 1));
}

/** El intervalo entre disparos enemigos en la oleada `n`: max(0,4; 1,0 × 0,9^(n − 1)). */
export function intervalo(oleada: number): number {
  return Math.max(INTERVALO_MINIMO, INTERVALO_INICIAL * REBAJA_DE_INTERVALO ** (oleada - 1));
}

/** Un rectángulo en píxeles del lienzo. */
export interface Rectangulo {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

/** Si dos rectángulos se solapan; tocarse por el borde no es solaparse. */
export function chocan(a: Rectangulo, b: Rectangulo): boolean {
  return a.x < b.x + b.ancho && b.x < a.x + a.ancho && a.y < b.y + b.alto && b.y < a.y + a.alto;
}

/** Un enemigo vivo, con su fila, su columna y su rectángulo. */
export interface Enemigo extends Rectangulo {
  readonly fila: number;
  readonly columna: number;
}

/** Un punto: la esquina de arriba a la izquierda de un disparo, o el desplazamiento de la formación. */
export interface Punto {
  readonly x: number;
  readonly y: number;
}

/**
 * Lo que se puede preparar al empezar, para las pruebas (como el pozo de Derrumbe): la oleada, qué
 * enemigos viven (`formacion`: 3 cadenas de 7 letras, `#` vivo y `.` muerto, con alguno vivo), cuánto
 * se ha desplazado la formación desde la salida y hacia dónde va, dónde está la nave, las vidas, el
 * escudo, los puntos, el disparo propio y los disparos enemigos en vuelo (por su esquina de arriba a
 * la izquierda, en cualquier sitio).
 */
export interface PreparacionDeMarcianos {
  readonly oleada?: number;
  readonly formacion?: readonly string[];
  readonly desplazamiento?: Punto;
  readonly sentido?: 1 | -1;
  readonly naveX?: number;
  readonly vidas?: number;
  readonly escudo?: number;
  readonly puntos?: number;
  readonly disparo?: Punto;
  readonly disparosEnemigos?: readonly Punto[];
}

function enteroEntre(nombre: string, valor: number, minimo: number, maximo: number): number {
  if (!Number.isInteger(valor) || valor < minimo || valor > maximo) {
    throw new RangeError(`${nombre} (${valor}) no es un entero de ${minimo} a ${maximo}`);
  }
  return valor;
}

function finito(nombre: string, valor: number): number {
  if (!Number.isFinite(valor)) {
    throw new RangeError(`${nombre} (${valor}) no es un número finito`);
  }
  return valor;
}

/** Los vivos de una formación preparada, o un `RangeError`. */
function formacionPreparada(filas: readonly string[]): boolean[][] {
  if (filas.length !== FILAS) {
    throw new RangeError(`la formación preparada tiene ${filas.length} filas y son ${FILAS}`);
  }
  const vivos = filas.map((texto) => {
    if (texto.length !== COLUMNAS || !/^[#.]+$/.test(texto)) {
      throw new RangeError(`la fila «${texto}» no son ${COLUMNAS} letras «#» o «.»`);
    }
    return [...texto].map((letra) => letra === "#");
  });
  if (!vivos.some((fila) => fila.includes(true))) {
    throw new RangeError("la formación preparada no tiene ningún enemigo vivo");
  }
  return vivos;
}

function formacionEntera(): boolean[][] {
  return Array.from({ length: FILAS }, () => Array.from({ length: COLUMNAS }, () => true));
}

/** Marcianos: cumple `Juego`. La marca son los puntos; cuantos más, mejor. Nunca se gana. */
export class Marcianos implements Juego {
  private readonly azar: () => number;
  private numeroDeOleada: number;
  /** Qué enemigos viven, por fila y columna. */
  private vivos: boolean[][];
  /** Lo que se ha movido la formación desde la posición de salida. */
  private dx: number;
  private dy: number;
  private haciaDonde: 1 | -1;
  private naveX: number;
  private izquierda = false;
  private derecha = false;
  private propio: Punto | null = null;
  private enemigos: Punto[];
  private cuentaDeVidas: number;
  private cuentaDeEscudo: number;
  /** Los pasos que quedan del segundo sin daño (0: vulnerable). */
  private sinDano = 0;
  private cuentaDePuntos = 0;
  private cuentaDePasos = 0;
  /** El tiempo desde el último disparo enemigo por intervalo. */
  private desdeElDisparo = 0;
  /** El tiempo recibido que aún no llega a un paso. */
  private acumulado = 0;
  private sucesos: Suceso[] = [];
  terminado = false;
  readonly ganado = false;

  constructor(semilla: number, preparacion: PreparacionDeMarcianos = {}) {
    this.azar = crearAzar(semilla);
    this.numeroDeOleada = enteroEntre("la oleada", preparacion.oleada ?? 1, 1, 1_000_000);
    this.vivos = preparacion.formacion
      ? formacionPreparada(preparacion.formacion)
      : formacionEntera();
    this.dx = finito("el desplazamiento en x", preparacion.desplazamiento?.x ?? 0);
    this.dy = finito("el desplazamiento en y", preparacion.desplazamiento?.y ?? 0);
    const sentido = preparacion.sentido ?? 1;
    if (sentido !== 1 && sentido !== -1) {
      throw new RangeError(`el sentido (${sentido}) no es 1 ni −1`);
    }
    this.haciaDonde = sentido;
    this.naveX = finito("la x de la nave", preparacion.naveX ?? (ANCHO - NAVE.ancho) / 2);
    if (this.naveX < MARGEN || this.naveX > ANCHO - MARGEN - NAVE.ancho) {
      throw new RangeError(`la nave (${this.naveX}) no está entre los márgenes`);
    }
    this.cuentaDeVidas = enteroEntre("las vidas", preparacion.vidas ?? VIDAS, 1, VIDAS);
    this.cuentaDeEscudo = enteroEntre("el escudo", preparacion.escudo ?? ESCUDO, 1, ESCUDO);
    this.cuentaDePuntos = enteroEntre("los puntos", preparacion.puntos ?? 0, 0, PUNTUACION_MAXIMA);
    if (preparacion.disparo) {
      this.propio = {
        x: finito("la x del disparo", preparacion.disparo.x),
        y: finito("la y del disparo", preparacion.disparo.y),
      };
    }
    const disparos = preparacion.disparosEnemigos ?? [];
    if (disparos.length > MAXIMO_DE_DISPAROS_ENEMIGOS) {
      throw new RangeError(
        `hay ${disparos.length} disparos enemigos y caben ${MAXIMO_DE_DISPAROS_ENEMIGOS}`,
      );
    }
    this.enemigos = disparos.map(({ x, y }) => ({
      x: finito("la x de un disparo", x),
      y: finito("la y de un disparo", y),
    }));
  }

  /** El rectángulo de un enemigo, esté vivo o no, donde está ahora la formación. */
  private rectanguloDe(fila: number, columna: number): Enemigo {
    const tipo = TIPOS[fila] as TipoDeEnemigo;
    return {
      fila,
      columna,
      x: centroDeSalida(columna) - tipo.ancho / 2 + this.dx,
      y: arribaDeSalida(fila) + this.dy,
      ancho: tipo.ancho,
      alto: tipo.alto,
    };
  }

  private vivosAhora(): Enemigo[] {
    const vivos: Enemigo[] = [];
    this.vivos.forEach((fila, f) => {
      fila.forEach((vive, c) => {
        if (vive) {
          vivos.push(this.rectanguloDe(f, c));
        }
      });
    });
    return vivos;
  }

  private rectanguloDeLaNave(): Rectangulo {
    return { x: this.naveX, y: NAVE.y, ancho: NAVE.ancho, alto: NAVE.alto };
  }

  private suceso(tipo: string): void {
    this.sucesos.push({ tipo });
  }

  /** (1) La nave, la formación y los disparos se mueven, y corre el segundo sin daño. */
  private mover(): void {
    if (this.izquierda !== this.derecha) {
      const paso = (this.derecha ? 1 : -1) * NAVE.velocidad * PASO;
      this.naveX = Math.min(ANCHO - MARGEN - NAVE.ancho, Math.max(MARGEN, this.naveX + paso));
    }
    this.moverFormacion();
    if (this.propio) {
      const y = this.propio.y - VELOCIDAD_DEL_DISPARO * PASO;
      this.propio = y + DISPARO.alto <= 0 ? null : { x: this.propio.x, y };
    }
    this.enemigos = this.enemigos
      .map(({ x, y }) => ({ x, y: y + VELOCIDAD_DEL_DISPARO_ENEMIGO * PASO }))
      .filter(({ y }) => y < ALTO);
    if (this.sinDano > 0) {
      this.sinDano -= 1;
    }
  }

  /**
   * La formación avanza de lado; si el enemigo vivo más a ese lado llega a 8 px del borde, se queda
   * justo ahí, baja 8 px y cambia de sentido (lo que sobra de ese paso no se mueve).
   */
  private moverFormacion(): void {
    this.dx += this.haciaDonde * velocidad(this.numeroDeOleada) * PASO;
    const vivos = this.vivosAhora();
    if (vivos.length === 0) {
      return;
    }
    if (this.haciaDonde > 0) {
      const derecha = Math.max(...vivos.map((enemigo) => enemigo.x + enemigo.ancho));
      if (derecha + TOLERANCIA >= ANCHO - MARGEN) {
        this.dx -= derecha - (ANCHO - MARGEN);
        this.dy += BAJADA;
        this.haciaDonde = -1;
      }
    } else {
      const izquierda = Math.min(...vivos.map((enemigo) => enemigo.x));
      if (izquierda - TOLERANCIA <= MARGEN) {
        this.dx += MARGEN - izquierda;
        this.dy += BAJADA;
        this.haciaDonde = 1;
      }
    }
  }

  /** (2) El disparo propio contra los enemigos: el primero que alcanza muere y suma sus puntos. */
  private disparoContraEnemigos(): void {
    if (!this.propio) {
      return;
    }
    const disparo = { ...this.propio, ...DISPARO };
    const alcanzado = this.vivosAhora().find((enemigo) => chocan(disparo, enemigo));
    if (!alcanzado) {
      return;
    }
    (this.vivos[alcanzado.fila] as boolean[])[alcanzado.columna] = false;
    const puntos = (TIPOS[alcanzado.fila] as TipoDeEnemigo).puntos;
    this.cuentaDePuntos = Math.min(PUNTUACION_MAXIMA, this.cuentaDePuntos + puntos);
    this.propio = null;
    this.suceso("explosion");
  }

  /**
   * (3) Los disparos enemigos contra la nave, uno a uno (tabla «Estados de la nave»): en el segundo
   * sin daño el disparo desaparece sin quitar nada; si no, quita un segmento y, al llegar a 0, una
   * vida. Sin vidas la nave ya está terminada y los disparos que quedan no hacen nada.
   */
  private disparosContraLaNave(): void {
    const nave = this.rectanguloDeLaNave();
    const quedan: Punto[] = [];
    for (const disparo of this.enemigos) {
      if (this.cuentaDeVidas === 0 || !chocan({ ...disparo, ...DISPARO }, nave)) {
        quedan.push(disparo);
        continue;
      }
      if (this.sinDano > 0) {
        continue;
      }
      this.cuentaDeEscudo -= 1;
      this.suceso("impacto");
      if (this.cuentaDeEscudo === 0) {
        this.cuentaDeVidas -= 1;
        this.suceso("vida");
        if (this.cuentaDeVidas > 0) {
          this.cuentaDeEscudo = ESCUDO;
          this.sinDano = PASOS_SIN_DANO;
        }
      }
    }
    this.enemigos = quedan;
  }

  /** (4) Fin, si no quedan vidas o si el borde de abajo de un enemigo vivo llega a la nave. */
  private hayFin(): boolean {
    return (
      this.cuentaDeVidas === 0 ||
      this.vivosAhora().some((enemigo) => enemigo.y + enemigo.alto >= ALTURA_DE_FIN)
    );
  }

  /**
   * (5) Si toca un disparo por intervalo y hay menos de 3 en vuelo, dispara el enemigo vivo más bajo
   * de una columna elegida con la semilla entre las que tienen alguno. Con 3 en vuelo, ese disparo
   * se pierde.
   */
  private dispararEnemigo(): void {
    this.desdeElDisparo += PASO;
    const espera = intervalo(this.numeroDeOleada);
    if (this.desdeElDisparo + TOLERANCIA < espera) {
      return;
    }
    this.desdeElDisparo = Math.max(this.desdeElDisparo - espera, 0);
    if (this.enemigos.length >= MAXIMO_DE_DISPAROS_ENEMIGOS) {
      return;
    }
    const columnas = Array.from({ length: COLUMNAS }, (_, c) => c).filter((c) =>
      this.vivos.some((fila) => fila[c]),
    );
    if (columnas.length === 0) {
      return;
    }
    const columna = columnas[Math.floor(this.azar() * columnas.length)] as number;
    let fila = FILAS - 1;
    while (!(this.vivos[fila] as boolean[])[columna]) {
      fila -= 1;
    }
    const enemigo = this.rectanguloDe(fila, columna);
    this.enemigos.push({
      x: enemigo.x + (enemigo.ancho - DISPARO.ancho) / 2,
      y: enemigo.y + enemigo.alto,
    });
  }

  /** (6) Sin enemigos, la formación de la oleada siguiente, en la salida y hacia la derecha. */
  private nuevaOleada(): void {
    this.numeroDeOleada += 1;
    this.vivos = formacionEntera();
    this.dx = 0;
    this.dy = 0;
    this.haciaDonde = 1;
    this.desdeElDisparo = 0;
    this.suceso("oleada");
  }

  /** Un paso de 1/120 s, en el orden de hito-2.md. */
  private paso(): void {
    this.cuentaDePasos += 1;
    this.mover();
    this.disparoContraEnemigos();
    this.disparosContraLaNave();
    if (this.hayFin()) {
      this.terminado = true;
      this.suceso("fin");
      return;
    }
    this.dispararEnemigo();
    if (!this.vivos.some((fila) => fila.includes(true))) {
      this.nuevaOleada();
    }
  }

  /** `disparar` saca un disparo de la nave si no hay otro en vuelo; las flechas no hacen nada aquí. */
  accion(accion: Accion): void {
    if (this.terminado || accion !== "disparar" || this.propio) {
      return;
    }
    this.propio = {
      x: this.naveX + (NAVE.ancho - DISPARO.ancho) / 2,
      y: NAVE.y - DISPARO.alto,
    };
    this.suceso("disparo");
  }

  /** Las flechas mantenidas: con `←` o `→` (no las dos) la nave se mueve; `↑` y `↓` no hacen nada. */
  mantener(flechas: readonly Direccion[]): void {
    this.izquierda = flechas.includes("izquierda");
    this.derecha = flechas.includes("derecha");
  }

  /** Acumula el tiempo y da los pasos de 1/120 s que caben; lo que sobra cuenta para el siguiente. */
  avanzar(segundos: number): void {
    if (this.terminado || !Number.isFinite(segundos) || !(segundos > 0)) {
      return;
    }
    this.acumulado += segundos;
    while (!this.terminado && this.acumulado + TOLERANCIA >= PASO) {
      this.acumulado = Math.max(this.acumulado - PASO, 0);
      this.paso();
    }
  }

  escena(): Escena {
    const dibujo = Math.floor(this.cuentaDePasos / PASOS_POR_DIBUJO) % 2;
    const objetos: Objeto[] = this.vivosAhora().map(({ fila, x, y, ancho, alto }) => ({
      tipo: (TIPOS[fila] as TipoDeEnemigo).tipo,
      x,
      y,
      ancho,
      alto,
      dibujo,
    }));
    if (this.propio) {
      objetos.push({ tipo: OBJETOS.disparo, ...this.propio, ...DISPARO, dibujo: 0 });
    }
    for (const disparo of this.enemigos) {
      objetos.push({ tipo: OBJETOS.disparoEnemigo, ...disparo, ...DISPARO, dibujo: 0 });
    }
    const apagada =
      !this.terminado && this.sinDano > 0 && Math.floor(this.sinDano / PASOS_DE_PARPADEO) % 2 === 1;
    objetos.push({
      tipo: OBJETOS.nave,
      ...this.rectanguloDeLaNave(),
      dibujo: apagada ? NAVE_APAGADA : Math.floor(this.cuentaDePasos / PASOS_DE_ESTELA) % 2,
    });
    return { tipo: "objetos", objetos };
  }

  marcador(): Marcador {
    return {
      puntos: this.cuentaDePuntos,
      vidas: this.cuentaDeVidas,
      escudo: this.cuentaDeEscudo,
      oleada: this.numeroDeOleada,
    };
  }

  /** Los puntos al terminar la partida (también 0); `null` mientras se juega. */
  get marca(): number | null {
    return this.terminado ? this.cuentaDePuntos : null;
  }

  /** La nave (para los tests). */
  get nave(): Rectangulo {
    return this.rectanguloDeLaNave();
  }

  /** El disparo propio en vuelo, o `null` (para los tests). */
  get disparo(): Rectangulo | null {
    return this.propio ? { ...this.propio, ...DISPARO } : null;
  }

  /** Los disparos enemigos en vuelo, en el orden en que salieron (para los tests). */
  get disparosEnemigos(): Rectangulo[] {
    return this.enemigos.map((disparo) => ({ ...disparo, ...DISPARO }));
  }

  /** Los enemigos vivos, por filas de arriba abajo y de izquierda a derecha (para los tests). */
  get enemigosVivos(): Enemigo[] {
    return this.vivosAhora();
  }

  /** Lo que se ha movido la formación desde la salida (para los tests). */
  get desplazamiento(): Punto {
    return { x: this.dx, y: this.dy };
  }

  /** Hacia dónde va la formación: 1 a la derecha y −1 a la izquierda (para los tests). */
  get sentido(): 1 | -1 {
    return this.haciaDonde;
  }

  get oleada(): number {
    return this.numeroDeOleada;
  }

  get vidas(): number {
    return this.cuentaDeVidas;
  }

  get escudo(): number {
    return this.cuentaDeEscudo;
  }

  /** Si está en el segundo sin daño (para los tests). */
  get invulnerable(): boolean {
    return this.sinDano > 0;
  }

  /** Los pasos de 1/120 s dados desde el comienzo (para los tests). */
  get pasos(): number {
    return this.cuentaDePasos;
  }

  tomarSucesos(): Suceso[] {
    const sucesos = this.sucesos;
    this.sucesos = [];
    return sucesos;
  }
}

/** Cómo se crea una partida de Marcianos, con su semilla. */
export const crearMarcianos: CrearJuego = (semilla) => new Marcianos(semilla);
