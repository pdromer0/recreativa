import { createContext, useContext } from "react";
import { dibujarDerrumbe } from "./dibujo/derrumbe";
import { casillaEn, dibujarDesminado } from "./dibujo/desminado";
import { dibujarMarcianos } from "./dibujo/marcianos";
import { dibujarVibora } from "./dibujo/vibora";
import { crearDerrumbe } from "./reglas/derrumbe";
import { crearDesminado } from "./reglas/desminado";
import type { Accion, Casilla, CrearJuego, Juego } from "./reglas/juego";
import { crearMarcianos } from "./reglas/marcianos";
import { crearVibora } from "./reglas/vibora";

/** Una tecla propia de un juego: la tecla (`KeyboardEvent.key`), cómo se ve y qué hace. */
export interface TeclaPropia {
  /** El valor de `KeyboardEvent.key`: `"ArrowUp"`, `" "`, `"m"`… Las letras, en minúscula. */
  readonly tecla: string;
  /** Cómo se escribe en la ayuda: `"↑"`, `"Espacio"`, `"M"`… */
  readonly nombre: string;
  /** La acción lógica que recibe el juego: `"girar"`, `"descubrir"`… */
  readonly accion: Accion;
  /** Qué hace, en español, para la ayuda. */
  readonly descripcion: string;
  /**
   * Si la autorrepetición del teclado (`repeat`) de esta tecla llega al juego como pulsación (por
   * defecto, sí). `false` en la tecla propia cuya pulsación debe contar una sola vez: `M` de
   * Desminado (la bandera alterna) y `Espacio` de Derrumbe (una sola pieza); hito-2.md, «Flechas
   * mantenidas». No se usa en una tecla que también sea una flecha: el motor no seguiría la flecha
   * mantenida.
   */
  readonly repite?: boolean;
}

/** Un juego hecho, tal como lo usa la web: menú, ayuda, página de juego y «Récords». */
export interface JuegoDelCatalogo {
  /** El nombre del contrato de la API y de la ruta `/juego/ID`: `"serpiente"`, `"buscaminas"`… */
  readonly id: string;
  /** El nombre que se ve: «Víbora», «Desminado»… */
  readonly nombre: string;
  /** Qué marca es mejor: la mayor (puntos) o la menor (el tiempo de Desminado). */
  readonly sentido: "mayor" | "menor";
  /** Cómo se escribe la marca: en puntos o en décimas de segundo. */
  readonly formato: "puntos" | "decimas";
  /** Las teclas propias; una que coincide con una común la sustituye. */
  readonly teclas: readonly TeclaPropia[];
  /** La acción que enciende cada botón del mueble (el azul es siempre `P`). */
  readonly botones: { readonly rojo?: Accion; readonly amarillo?: Accion };
  /** Cómo se crea una partida: las reglas del juego, con su semilla. */
  readonly crear: CrearJuego;
  /**
   * Dibuja la escena y el marcador del juego en el lienzo de 320 × 240, que el motor ha dejado
   * limpio, sobre el fondo. Con la partida detenida no se llama.
   */
  readonly dibujar: (contexto: CanvasRenderingContext2D, juego: Juego) => void;
  /** La imagen de fondo del juego (`/imagenes/NOMBRE.png`), o `null` si no tiene. */
  readonly fondo: string | null;
  /** Si la autorrepetición del teclado (`repeat`) no le llega (Víbora). */
  readonly ignoraRepeticion: boolean;
  /**
   * Solo el juego que admite el ratón (Desminado): la casilla que hay en un punto del lienzo (en
   * píxeles de 320 × 240), o `null` si cae fuera del tablero.
   */
  readonly casillaEn?: (x: number, y: number) => Casilla | null;
  /**
   * Solo Desminado: la ventana de fin va al lado del tablero, sin taparlo, para que se vean las
   * minas. Sin ello, va en el centro.
   */
  readonly finAlLado?: boolean;
}

/** Víbora: sin teclas propias ni botones, y la autorrepetición de las flechas no le llega. */
const VIBORA: JuegoDelCatalogo = {
  id: "serpiente",
  nombre: "Víbora",
  sentido: "mayor",
  formato: "puntos",
  teclas: [],
  botones: {},
  crear: crearVibora,
  dibujar: dibujarVibora,
  fondo: "/imagenes/vibora-bosque.png",
  ignoraRepeticion: true,
};

/**
 * Desminado: `Espacio` descubre (botón rojo) y `M` marca (botón amarillo); el clic izquierdo
 * descubre y el derecho marca, y la ayuda lo dice junto a cada tecla. Menor es mejor, en décimas.
 * La ventana de fin va al lado del tablero, para que se vean las minas.
 */
const DESMINADO: JuegoDelCatalogo = {
  id: "buscaminas",
  nombre: "Desminado",
  sentido: "menor",
  formato: "decimas",
  teclas: [
    {
      tecla: " ",
      nombre: "Espacio",
      accion: "descubrir",
      descripcion: "Descubrir o clic izquierdo",
    },
    {
      tecla: "m",
      nombre: "M",
      accion: "marcar",
      descripcion: "Bandera o clic derecho",
      repite: false,
    },
  ],
  botones: { rojo: "descubrir", amarillo: "marcar" },
  crear: crearDesminado,
  dibujar: dibujarDesminado,
  fondo: "/imagenes/desminado-jardin.png",
  ignoraRepeticion: false,
  casillaEn,
  finAlLado: true,
};

/**
 * Derrumbe: `↑` gira (sustituye a la flecha; botón rojo) y `Espacio` deja caer la pieza (botón
 * amarillo). Mayor es mejor, en puntos. Mantener `Espacio` deja caer una sola pieza: su
 * autorrepetición no llega al juego (`repite: false`); la de las flechas sí.
 */
const DERRUMBE: JuegoDelCatalogo = {
  id: "bloques",
  nombre: "Derrumbe",
  sentido: "mayor",
  formato: "puntos",
  teclas: [
    { tecla: "ArrowUp", nombre: "↑", accion: "girar", descripcion: "Girar la pieza" },
    {
      tecla: " ",
      nombre: "Espacio",
      accion: "soltar",
      descripcion: "Dejar caer la pieza",
      repite: false,
    },
  ],
  botones: { rojo: "girar", amarillo: "soltar" },
  crear: crearDerrumbe,
  dibujar: dibujarDerrumbe,
  fondo: "/imagenes/derrumbe-hielo.png",
  ignoraRepeticion: false,
};

/**
 * Marcianos: `Espacio` dispara (botón rojo) y su autorrepetición sí llega (mantenerlo vuelve a
 * disparar en cuanto no hay otro disparo en vuelo). Las reglas piden las flechas mantenidas
 * (implementan `mantener`): `←` y `→` mueven la nave mientras se mantienen; `↑` y `↓` no hacen nada.
 * Mayor es mejor, en puntos; la ventana de fin, en el centro.
 */
const MARCIANOS: JuegoDelCatalogo = {
  id: "marcianos",
  nombre: "Marcianos",
  sentido: "mayor",
  formato: "puntos",
  teclas: [{ tecla: " ", nombre: "Espacio", accion: "disparar", descripcion: "Disparar" }],
  botones: { rojo: "disparar" },
  crear: crearMarcianos,
  dibujar: dibujarMarcianos,
  fondo: "/imagenes/marcianos-planeta-rojo.png",
  ignoraRepeticion: false,
};

/**
 * Los juegos hechos, en el orden del menú: Víbora, Desminado, Derrumbe y Marcianos. Los juegos de
 * prueba solo existen en los tests.
 */
export const CATALOGO: readonly JuegoDelCatalogo[] = [VIBORA, DESMINADO, DERRUMBE, MARCIANOS];

/** El catálogo que usan las páginas: el real, salvo que un test ponga otro con su proveedor. */
export const ContextoCatalogo = createContext<readonly JuegoDelCatalogo[]>(CATALOGO);

export function useCatalogo(): readonly JuegoDelCatalogo[] {
  return useContext(ContextoCatalogo);
}

/** El juego del catálogo con ese id, o `undefined` si no lo hay. */
export function buscarJuego(
  catalogo: readonly JuegoDelCatalogo[],
  id: string | undefined,
): JuegoDelCatalogo | undefined {
  return catalogo.find((juego) => juego.id === id);
}
