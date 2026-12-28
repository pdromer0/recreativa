import type { JuegoDelCatalogo } from "./catalogo";
import { mensajeDeFallo } from "./marcas";
import type { Accion, Direccion, Juego, Suceso } from "./reglas/juego";
import { DIRECCION, esFlecha, mismaTecla } from "./teclas";

/**
 * El motor de partida («Web · Motor de partida» de docs/diseno.md): lleva una partida según la
 * tabla de estados de hito-2.md («Estados de la partida»). No toca React ni el navegador: la página
 * de juego le pasa cada tecla, clic y evento, y le pide un fotograma tras otro.
 */

/** Da la hora en segundos; solo importa la diferencia entre dos lecturas. */
export type Reloj = () => number;

/** De dónde salen las semillas de las partidas de la sesión. */
export interface FuenteDeSemillas {
  siguiente(): number;
}

/**
 * Las semillas de la sesión: la primera sale de `azar` (la pide al usarla por primera vez) y cada
 * partida nueva usa la siguiente, en 32 bits sin signo.
 */
export function crearSemillas(azar: () => number): FuenteDeSemillas {
  let ultima: number | null = null;
  return {
    siguiente() {
      ultima = ultima === null ? azar() >>> 0 : (ultima + 1) >>> 0;
      return ultima;
    },
  };
}

/**
 * La ventana de fin de una partida terminada («Fin de partida y récords» de hito-2.md): Guardando
 * (a la espera de la respuesta de la API), Con puesto, Sin puesto o No guardada.
 */
export type VentanaDeFin =
  | { readonly tipo: "guardando" }
  | { readonly tipo: "con-puesto"; readonly puesto: number }
  | { readonly tipo: "sin-puesto" }
  /** `mensaje`: lo que se enseña de por qué no se guardó. */
  | { readonly tipo: "no-guardada"; readonly mensaje: string };

/** Lo que puede haber encima de la partida detenida. */
export type Encima = "pausa" | "ayuda" | "confirmar-reiniciar" | "confirmar-salir" | "pequena";

/** El estado de la partida. */
export type EstadoPartida =
  | { readonly tipo: "en-marcha" }
  /** `encima`, de abajo arriba; manda lo de arriba del todo (el último). */
  | { readonly tipo: "detenida"; readonly encima: readonly Encima[] }
  /** `aviso`: si encima está el aviso de ventana pequeña; `ventana`: la ventana de fin. */
  | { readonly tipo: "terminada"; readonly aviso: boolean; readonly ventana: VentanaDeFin };

/** Una tecla de la partida, ya sin las que no usa. */
type Tecla =
  | {
      readonly tipo: "juego";
      readonly accion: Accion;
      readonly flecha: Direccion | null;
      /** Si su autorrepetición llega como pulsación (la de una tecla propia puede pedir que no). */
      readonly repite: boolean;
    }
  | { readonly tipo: "pausa" | "ayuda" | "reiniciar" | "salir" | "si" | "no" };

const EN_MARCHA: EstadoPartida = { tipo: "en-marcha" };

function esConfirmacion(encima: Encima | undefined): boolean {
  return encima === "confirmar-reiniciar" || encima === "confirmar-salir";
}

export interface OpcionesMotor {
  readonly entrada: JuegoDelCatalogo;
  readonly reloj: Reloj;
  readonly semillas: FuenteDeSemillas;
  /** Si la ventana ya es pequeña al empezar: entonces empieza detenida, con la pausa y el aviso. */
  readonly pequena: boolean;
  /** Ir al menú (`S` tras `Esc`, o `Esc` con la partida terminada). */
  readonly alSalir: () => void;
  /**
   * Guarda la marca de una partida terminada: da el puesto con que entra o `null` si no entra, y
   * falla si no se puede guardar. Solo se llama con marcas de 1 o más.
   */
  readonly guardarMarca: (marca: number) => Promise<number | null>;
  /** Los sucesos del juego, en cuanto salen (para el sonido). */
  readonly alSuceso?: (suceso: Suceso) => void;
  /**
   * La ventana de fin (para el sonido): `"abierta"` una vez al pasar a Terminada y `"con-puesto"` una
   * vez al pasar la ventana de Guardando a Con puesto (no con Sin puesto ni No guardada).
   */
  readonly alVentanaDeFin?: (cambio: "abierta" | "con-puesto") => void;
}

export interface Motor {
  /** El estado; el mismo objeto mientras no cambia. */
  estado(): EstadoPartida;
  /** El juego de la partida actual (cambia al reiniciar). */
  juego(): Juego;
  /** La semilla de la partida actual. */
  semilla(): number;
  /** Si el lienzo está tapado (la partida, detenida). */
  tapado(): boolean;
  /** Avisa de cada cambio de estado o del juego. */
  suscribir(oyente: () => void): () => void;
  /** Si la partida usa esa tecla (`KeyboardEvent.key`), en cualquier estado. */
  usaTecla(tecla: string): boolean;
  fotograma(): void;
  /** Un `keydown` sin Ctrl, Alt ni Meta; `repeticion` es su `repeat`. */
  pulsar(tecla: string, repeticion: boolean): void;
  /** Un `keyup`. */
  soltar(tecla: string): void;
  /** Un clic izquierdo o derecho en un punto del lienzo (en píxeles de 320 × 240). */
  clic(boton: "izquierdo" | "derecho", x: number, y: number): void;
  /** `blur` de la ventana, o la pestaña oculta. */
  perderFoco(): void;
  /** `focus` de la ventana, o la pestaña visible otra vez. */
  recuperarFoco(): void;
  /** Un cambio de tamaño de la ventana: si queda por debajo del mínimo. */
  cambiarVentana(pequena: boolean): void;
}

export function crearMotor(opciones: OpcionesMotor): Motor {
  const { entrada, reloj, semillas, alSalir, alSuceso, alVentanaDeFin, guardarMarca } = opciones;
  const oyentes = new Set<() => void>();
  let semilla = semillas.siguiente();
  let juego = entrada.crear(semilla);
  /** Cuántas veces se ha reiniciado: la respuesta de una partida abandonada ya no cuenta. */
  let numeroDePartida = 0;
  let referencia = reloj();
  let pequena = opciones.pequena;
  let estado: EstadoPartida = pequena
    ? { tipo: "detenida", encima: ["pausa", "pequena"] }
    : EN_MARCHA;
  /** Las flechas mantenidas, en el orden en que se pulsaron. */
  let mantenidas: Direccion[] = [];

  const avisar = () => {
    for (const suceso of juego.tomarSucesos()) {
      alSuceso?.(suceso);
    }
    for (const oyente of oyentes) {
      oyente();
    }
  };

  const ponerMantenidas = (nuevas: Direccion[]) => {
    const cambian =
      nuevas.length !== mantenidas.length || nuevas.some((flecha, i) => flecha !== mantenidas[i]);
    mantenidas = nuevas;
    if (cambian) {
      juego.mantener?.(mantenidas);
    }
  };

  /** Pasa al juego el tiempo transcurrido desde la referencia anterior. Solo en marcha. */
  const ponerAlDia = () => {
    const ahora = reloj();
    const segundos = ahora - referencia;
    referencia = ahora;
    if (segundos > 0) {
      juego.avanzar(segundos);
    }
  };

  /** Guarda la marca de la partida actual y, si la respuesta llega a tiempo, la enseña. */
  const guardar = (marca: number) => {
    const partida = numeroDePartida;
    const llega = (ventana: VentanaDeFin) => {
      // Solo cuenta la respuesta de esta partida, y solo si la ventana la sigue esperando: con `R`
      // o `Esc` la marca se guarda, pero ya no se enseña.
      if (
        partida === numeroDePartida &&
        estado.tipo === "terminada" &&
        estado.ventana.tipo === "guardando"
      ) {
        estado = { ...estado, ventana };
        if (ventana.tipo === "con-puesto") {
          alVentanaDeFin?.("con-puesto");
        }
        avisar();
      }
    };
    guardarMarca(marca).then(
      (puesto) => llega(puesto === null ? { tipo: "sin-puesto" } : { tipo: "con-puesto", puesto }),
      (error: unknown) => llega({ tipo: "no-guardada", mensaje: mensajeDeFallo(error) }),
    );
  };

  /**
   * Si el juego ha terminado (solo desde en marcha), la partida pasa a terminada y abre la ventana
   * de fin: en Guardando, con la petición hecha, si hay una marca de 1 o más; si no, en Sin puesto.
   * Desde entonces el juego no recibe nada más.
   */
  const fin = (aviso = false): boolean => {
    if (estado.tipo === "en-marcha" && juego.terminado) {
      const marca = juego.marca;
      const hayMarca = marca !== null && marca >= 1;
      estado = {
        tipo: "terminada",
        aviso,
        ventana: hayMarca ? { tipo: "guardando" } : { tipo: "sin-puesto" },
      };
      alVentanaDeFin?.("abierta");
      if (hayMarca) {
        guardar(marca);
      }
      return true;
    }
    return false;
  };

  const detener = (encima: Encima[]) => {
    estado = { tipo: "detenida", encima };
    ponerMantenidas([]);
  };

  const reanudar = () => {
    referencia = reloj();
    estado = EN_MARCHA;
  };

  const reiniciar = () => {
    numeroDePartida += 1;
    semilla = semillas.siguiente();
    juego = entrada.crear(semilla);
    mantenidas = [];
    reanudar();
  };

  /** Qué es una tecla para esta partida, o `null` si no la usa. */
  const clasificar = (clave: string): Tecla | null => {
    const propia = entrada.teclas.find((otra) => mismaTecla(otra.tecla, clave));
    const flecha = esFlecha(clave) ? DIRECCION[clave] : null;
    if (propia) {
      return { tipo: "juego", accion: propia.accion, flecha, repite: propia.repite !== false };
    }
    if (flecha) {
      return { tipo: "juego", accion: flecha, flecha, repite: true };
    }
    const comunes = [
      ["p", "pausa"],
      ["?", "ayuda"],
      ["r", "reiniciar"],
      ["Escape", "salir"],
      ["s", "si"],
      ["n", "no"],
    ] as const;
    const comun = comunes.find(([tecla]) => mismaTecla(tecla, clave));
    return comun ? { tipo: comun[1] } : null;
  };

  /** Lo que hace una tecla en marcha; devuelve si cambió algo. */
  const pulsarEnMarcha = (tecla: Tecla): boolean => {
    if (tecla.tipo === "si" || tecla.tipo === "no") {
      return false;
    }
    ponerAlDia();
    if (fin()) {
      return true;
    }
    switch (tecla.tipo) {
      case "juego":
        // Una flecha que sustituye una tecla propia (en Derrumbe, ↑ gira) no es una dirección.
        if (tecla.flecha && tecla.accion === tecla.flecha) {
          ponerMantenidas([...mantenidas.filter((otra) => otra !== tecla.flecha), tecla.flecha]);
        }
        juego.accion(tecla.accion);
        fin();
        return true;
      case "pausa":
        detener(["pausa"]);
        return true;
      case "ayuda":
        detener(["pausa", "ayuda"]);
        return true;
      case "reiniciar":
        detener(["confirmar-reiniciar"]);
        return true;
      case "salir":
        detener(["confirmar-salir"]);
        return true;
    }
  };

  /** Lo que hace una tecla con la partida detenida; devuelve si cambió algo. */
  const pulsarDetenida = (encima: readonly Encima[], tecla: Tecla): boolean => {
    const arriba = encima.at(-1);
    const debajo = encima.slice(0, -1);
    switch (arriba) {
      case "pausa":
        if (tecla.tipo === "pausa") {
          reanudar();
        } else if (tecla.tipo === "ayuda") {
          estado = { tipo: "detenida", encima: [...encima, "ayuda"] };
        } else if (tecla.tipo === "reiniciar" || tecla.tipo === "salir") {
          const confirmar = tecla.tipo === "reiniciar" ? "confirmar-reiniciar" : "confirmar-salir";
          estado = { tipo: "detenida", encima: [...encima, confirmar] };
        } else {
          return false;
        }
        return true;
      case "ayuda":
        if (tecla.tipo === "ayuda" || tecla.tipo === "salir") {
          estado = { tipo: "detenida", encima: debajo };
          return true;
        }
        return false;
      case "confirmar-reiniciar":
      case "confirmar-salir":
        if (tecla.tipo === "si") {
          if (arriba === "confirmar-reiniciar") {
            reiniciar();
          } else {
            alSalir();
          }
          return true;
        }
        if (tecla.tipo === "no" || tecla.tipo === "salir") {
          if (debajo.length === 0) {
            reanudar();
          } else {
            estado = { tipo: "detenida", encima: debajo };
          }
          return true;
        }
        return false;
      default:
        // Con el aviso de ventana pequeña, ninguna tecla hace nada.
        return false;
    }
  };

  const motor: Motor = {
    estado: () => estado,
    juego: () => juego,
    semilla: () => semilla,
    tapado: () => estado.tipo === "detenida",
    suscribir(oyente) {
      oyentes.add(oyente);
      return () => {
        oyentes.delete(oyente);
      };
    },
    usaTecla: (tecla) => clasificar(tecla) !== null,

    fotograma() {
      if (estado.tipo !== "en-marcha") {
        return;
      }
      ponerAlDia();
      fin();
      avisar();
    },

    pulsar(clave, repeticion) {
      const tecla = clasificar(clave);
      if (!tecla) {
        return;
      }
      // La autorrepetición llega como pulsación a las teclas del juego, salvo en el que la ignora y
      // en las teclas propias que piden no repetirse (`M` en Desminado, `Espacio` en Derrumbe); en
      // las de la partida (P, ?, R, Esc, S y N) no cuenta.
      if (repeticion && (tecla.tipo !== "juego" || entrada.ignoraRepeticion || !tecla.repite)) {
        return;
      }
      let cambia = false;
      if (estado.tipo === "en-marcha") {
        cambia = pulsarEnMarcha(tecla);
      } else if (estado.tipo === "detenida") {
        cambia = pulsarDetenida(estado.encima, tecla);
      } else if (!estado.aviso && (tecla.tipo === "reiniciar" || tecla.tipo === "salir")) {
        // Terminada, con la ventana de fin: `R` empieza otra partida y `Esc` va al menú, sin
        // confirmación y esté como esté la ventana. Con el aviso de ventana pequeña, nada.
        if (tecla.tipo === "reiniciar") {
          reiniciar();
          cambia = true;
        } else {
          alSalir();
        }
      }
      if (cambia) {
        avisar();
      }
    },

    soltar(clave) {
      if (estado.tipo !== "en-marcha" || !esFlecha(clave)) {
        return;
      }
      ponerAlDia();
      if (!fin()) {
        const flecha = DIRECCION[clave];
        ponerMantenidas(mantenidas.filter((otra) => otra !== flecha));
      }
      avisar();
    },

    clic(boton, x, y) {
      if (estado.tipo !== "en-marcha" || !entrada.casillaEn || !juego.apuntar) {
        return;
      }
      const casilla = entrada.casillaEn(x, y);
      if (!casilla) {
        return;
      }
      ponerAlDia();
      if (!fin()) {
        juego.apuntar(casilla);
        juego.accion(boton === "izquierdo" ? "descubrir" : "marcar");
        fin();
      }
      avisar();
    },

    perderFoco() {
      if (estado.tipo === "en-marcha") {
        ponerAlDia();
        if (!fin()) {
          detener(["pausa"]);
        }
        avisar();
      } else if (estado.tipo === "detenida" && esConfirmacion(estado.encima[0])) {
        // La confirmación sobre la partida: la pausa entra debajo y la confirmación sigue.
        estado = { tipo: "detenida", encima: ["pausa", ...estado.encima] };
        avisar();
      }
    },

    recuperarFoco() {
      // Recuperar el foco no reanuda: la partida sigue como estaba hasta pulsar `P`.
    },

    cambiarVentana(ahora) {
      if (ahora === pequena) {
        return;
      }
      pequena = ahora;
      if (pequena) {
        if (estado.tipo === "en-marcha") {
          ponerAlDia();
          if (!fin(true)) {
            detener(["pausa", "pequena"]);
          }
        } else if (estado.tipo === "detenida") {
          const debajo = esConfirmacion(estado.encima[0])
            ? ["pausa" as const, ...estado.encima]
            : estado.encima;
          estado = { tipo: "detenida", encima: [...debajo, "pequena"] };
        } else {
          estado = { ...estado, aviso: true };
        }
      } else if (estado.tipo === "detenida" && estado.encima.at(-1) === "pequena") {
        estado = { tipo: "detenida", encima: estado.encima.slice(0, -1) };
      } else if (estado.tipo === "terminada") {
        estado = { ...estado, aviso: false };
      }
      avisar();
    },
  };
  return motor;
}
