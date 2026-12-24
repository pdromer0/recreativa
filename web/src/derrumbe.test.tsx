// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { buscarJuego, CATALOGO, type JuegoDelCatalogo } from "./catalogo";
import { CAJA, COLOR_CAJA, COLOR_POZO, PALETAS, POZO } from "./dibujo/derrumbe";
import { crearMotor } from "./motor";
import { crearEntornoManual, type EntornoManual } from "./pruebas/entorno";
import { LienzoDePixeles } from "./pruebas/lienzo";
import { montarWeb, ponerVentana } from "./pruebas/montar";
import { Derrumbe, type IdDeForma, type PreparacionDeDerrumbe } from "./reglas/derrumbe";
import type { Suceso } from "./reglas/juego";

// Derrumbe dentro de la partida (hito-2.md, «Partida» y «Derrumbe»): `↑` gira y se repite como una
// flecha, `Espacio` deja caer una sola pieza aunque se mantenga, los botones del mueble, la ayuda, la
// pieza siguiente tapada con la partida detenida, los sucesos y el fin, con las reglas y el dibujo
// reales y la entrada del catálogo real (solo `crear` lleva un registro y, a veces, un pozo preparado).

const SEMILLA = 41;
const REAL = buscarJuego(CATALOGO, "bloques") as JuegoDelCatalogo;
const VACIA = "..........";

/** La primera partida (por semilla) cuya primera pieza es esa forma, con esa preparación. */
function nuevaConForma(forma: IdDeForma, preparacion?: PreparacionDeDerrumbe): Derrumbe {
  for (let semilla = 1; semilla <= 2000; semilla++) {
    const juego = new Derrumbe(semilla, preparacion);
    if (juego.pieza.forma === forma) {
      return juego;
    }
  }
  throw new Error(`ninguna semilla da la forma ${forma} primero`);
}

/** Las partidas creadas, en orden; la última es la de la partida actual. */
const creados: Derrumbe[] = [];

/** El catálogo con Derrumbe, que crea siempre la partida que diga el test y la apunta. */
function catalogoCon(forma: IdDeForma, preparacion?: PreparacionDeDerrumbe) {
  return [
    {
      ...REAL,
      crear: () => {
        const juego = nuevaConForma(forma, preparacion);
        creados.push(juego);
        return juego;
      },
    },
  ] as const;
}

let lienzo: LienzoDePixeles;
let entorno: EntornoManual;
let guardar: ReturnType<typeof vi.fn<(juego: string, marca: number) => Promise<number | null>>>;

beforeEach(() => {
  creados.length = 0;
  lienzo = new LienzoDePixeles();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => lienzo.contexto);
  ponerVentana(1024, 768);
  guardar = vi.fn(async () => 1);
  entorno = crearEntornoManual({ semilla: SEMILLA, guardar });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function abrir(forma: IdDeForma = "t", preparacion?: PreparacionDeDerrumbe): void {
  montarWeb({ catalogo: catalogoCon(forma, preparacion), ruta: "/juego/bloques", entorno });
}

function juego(): Derrumbe {
  const ultimo = creados.at(-1);
  if (!ultimo) {
    throw new Error("No se ha creado ninguna partida");
  }
  return ultimo;
}

function pulsar(key: string, repeat = false): void {
  fireEvent.keyDown(document.body, { key, repeat });
}

function soltar(key: string): void {
  fireEvent.keyUp(document.body, { key });
}

function fotograma(): void {
  act(() => entorno.provocar());
}

function estado(): string {
  const partida = screen.getByTestId("partida");
  const encima = partida.getAttribute("data-encima");
  return `${partida.getAttribute("data-estado")}${encima ? `:${encima}` : ""}`;
}

/** Las filas del pozo de `desde` a `hasta`, como texto de 10 letras. */
function filas(desde: number, hasta: number): string[] {
  const escena = juego().escena();
  if (escena.tipo !== "cuadricula") {
    throw new Error("Derrumbe tiene que dar una escena de cuadrícula");
  }
  return escena.cuadricula
    .slice(desde, hasta + 1)
    .map((fila) =>
      fila
        .map((celda) => (celda === "vacia" ? "." : celda.replace("forma-", "").toUpperCase()))
        .join(""),
    );
}

/** Cuántos píxeles de la caja de la pieza siguiente no son de su fondo (0 si no se ha pintado nada). */
function pintadoEnLaCaja(): number {
  let pintados = 0;
  for (let y = CAJA.y; y < CAJA.y + CAJA.alto; y++) {
    for (let x = CAJA.x; x < CAJA.x + CAJA.ancho; x++) {
      const color = lienzo.pixel(x, y);
      pintados += color !== null && color !== COLOR_CAJA ? 1 : 0;
    }
  }
  return pintados;
}

function encendido(color: string): string | null {
  return screen.getByTestId(`boton-${color}`).getAttribute("data-encendido");
}

describe("derrumbe: en la página de juego", () => {
  test("la ruta /juego/bloques abre una partida en marcha con la marquesina «Derrumbe» y su marcador", () => {
    abrir();
    expect(estado()).toBe("en-marcha");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Derrumbe");
    fotograma();
    expect(lienzo.textos.slice(-2).map((texto) => texto.texto)).toEqual(["000000", "0"]);
    // Se ve el pozo, con la T que cae, y la pieza siguiente en su caja.
    expect(lienzo.pixel(POZO.x + 4 * 8, POZO.y)).toBe(PALETAS.t.L);
    expect(pintadoEnLaCaja()).toBeGreaterThan(0);
  });

  test("las flechas mueven la pieza y ↓ la baja una fila", () => {
    abrir();
    pulsar("ArrowLeft");
    expect(filas(0, 1)).toEqual(["...T......", "..TTT....."]);
    pulsar("ArrowRight");
    pulsar("ArrowRight");
    expect(filas(0, 1)).toEqual([".....T....", "....TTT..."]);
    pulsar("ArrowDown");
    expect(filas(0, 2)).toEqual([VACIA, ".....T....", "....TTT..."]);
    expect(estado()).toBe("en-marcha");
  });

  test("↑ gira la pieza en vez de moverla hacia arriba, y su autorrepetición sigue girando como una flecha", () => {
    abrir();
    pulsar("ArrowUp");
    expect(filas(0, 2)).toEqual(["....T.....", "....TT....", "....T....."]);
    expect(juego().pieza.fila).toBe(0);
    pulsar("ArrowUp", true);
    expect(filas(0, 2)).toEqual([VACIA, "...TTT....", "....T....."]);
    pulsar("ArrowUp", true);
    expect(filas(0, 2)).toEqual(["....T.....", "...TT.....", "....T....."]);
    expect(estado()).toBe("en-marcha");
  });

  test("mantener Espacio deja caer una sola pieza: su autorrepetición no llega al juego", () => {
    abrir();
    pulsar(" ");
    expect(juego().fijadas).toBe(1);
    for (let i = 0; i < 6; i++) {
      pulsar(" ", true);
    }
    expect(juego().fijadas).toBe(1);
    expect(filas(18, 19)).toEqual(["....T.....", "...TTT...."]);
    // Soltar y pulsar otra vez es una pieza nueva.
    soltar(" ");
    pulsar(" ");
    expect(juego().fijadas).toBe(2);
  });

  test("la autorrepetición de ↓ sí llega: mantenerla baja la pieza fila a fila", () => {
    abrir();
    pulsar("ArrowDown");
    for (let i = 0; i < 4; i++) {
      pulsar("ArrowDown", true);
    }
    expect(juego().pieza.fila).toBe(5);
  });

  test("↑ enciende el botón rojo y Espacio el amarillo mientras se mantienen", () => {
    abrir();
    expect([encendido("rojo"), encendido("amarillo"), encendido("azul")]).toEqual([
      "false",
      "false",
      "false",
    ]);
    pulsar("ArrowUp");
    expect([encendido("rojo"), encendido("amarillo")]).toEqual(["true", "false"]);
    soltar("ArrowUp");
    pulsar(" ");
    expect([encendido("rojo"), encendido("amarillo")]).toEqual(["false", "true"]);
    soltar(" ");
    expect([encendido("rojo"), encendido("amarillo")]).toEqual(["false", "false"]);
  });

  test("la ayuda dice las teclas propias y no repite ↑ entre las comunes", () => {
    abrir();
    pulsar("?");
    expect(estado()).toBe("detenida:pausa ayuda");
    const ayuda = screen.getByRole("dialog").textContent ?? "";
    expect(ayuda).toContain("Ayuda: Derrumbe");
    expect(ayuda).toContain("↑Girar la pieza");
    expect(ayuda).toContain("EspacioDejar caer la pieza");
    expect(ayuda).toContain("← → ↓Moverse");
    expect(ayuda).not.toContain("↑Moverse");
  });

  test("la pieza cae con el reloj manual, una fila por 0,8 s, y detenida no cuenta el tiempo", () => {
    abrir();
    entorno.mover(0.79);
    fotograma();
    expect(juego().pieza.fila).toBe(0);
    entorno.mover(0.01);
    fotograma();
    expect(juego().pieza.fila).toBe(1);
    pulsar("p");
    entorno.mover(30);
    pulsar("p");
    fotograma();
    expect(juego().pieza.fila).toBe(1);
    entorno.mover(0.8);
    fotograma();
    expect(juego().pieza.fila).toBe(2);
  });
});

describe("derrumbe: la pieza siguiente con la partida detenida", () => {
  test.each([
    ["la pausa", () => pulsar("p"), () => pulsar("p"), "detenida:pausa"],
    [
      "la ayuda",
      () => pulsar("?"),
      () => {
        pulsar("?");
        pulsar("p");
      },
      "detenida:pausa ayuda",
    ],
    [
      "la confirmación de reiniciar",
      () => pulsar("r"),
      () => pulsar("n"),
      "detenida:confirmar-reiniciar",
    ],
    [
      "la confirmación de salir",
      () => pulsar("Escape"),
      () => pulsar("n"),
      "detenida:confirmar-salir",
    ],
    [
      "el aviso de ventana pequeña",
      () => act(() => ponerVentana(600, 500)),
      () => {
        act(() => ponerVentana(1024, 768));
        pulsar("p");
      },
      "detenida:pausa pequena",
    ],
  ] as const)(
    "con %s no se dibuja la pieza siguiente ni nada del juego, y al reanudar vuelve",
    (_, detener, reanudar, encima) => {
      abrir();
      fotograma();
      expect(pintadoEnLaCaja()).toBeGreaterThan(0);
      expect(lienzo.pixel(POZO.x + 4 * 8, POZO.y)).toBe(PALETAS.t.L);

      detener();
      expect(estado()).toBe(encima);
      fotograma();
      // El lienzo está tapado: ni la pieza siguiente, ni su caja, ni el pozo, ni la pieza que cae.
      expect(pintadoEnLaCaja()).toBe(0);
      expect(lienzo.pixel(CAJA.x, CAJA.y)).toBeNull();
      expect(lienzo.pixel(POZO.x + 4 * 8, POZO.y)).toBeNull();
      expect(lienzo.pixel(POZO.x + 1, POZO.y + 100)).toBeNull();

      reanudar();
      expect(estado()).toBe("en-marcha");
      fotograma();
      expect(pintadoEnLaCaja()).toBeGreaterThan(0);
      expect(lienzo.pixel(CAJA.x, CAJA.y)).toBe(COLOR_CAJA);
      expect(lienzo.pixel(POZO.x + 4 * 8, POZO.y)).toBe(PALETAS.t.L);
      expect(lienzo.pixel(POZO.x + 1, POZO.y + 100)).toBe(COLOR_POZO);
    },
  );
});

/** Una partida de Derrumbe en su motor, con el reloj a mano y los sucesos apuntados. */
function crearPartida(forma: IdDeForma, preparacion?: PreparacionDeDerrumbe) {
  let ahora = 0;
  const sucesos: Suceso[] = [];
  const marcas: number[] = [];
  const motor = crearMotor({
    entrada: { ...REAL, crear: () => nuevaConForma(forma, preparacion) },
    reloj: () => ahora,
    semillas: { siguiente: () => SEMILLA },
    pequena: false,
    alSalir: () => {},
    guardarMarca: async (marca) => {
      marcas.push(marca);
      return 1;
    },
    alSuceso: (suceso) => sucesos.push(suceso),
  });
  return {
    motor,
    sucesos,
    marcas,
    mover: (segundos: number) => {
      ahora += segundos;
    },
  };
}

describe("derrumbe: los sucesos y el fin en el motor", () => {
  test("girar, fijar y la línea completa (con su número) dan sus sucesos", () => {
    // Una I de pie cierra las dos filas de abajo, que solo tienen libre la columna 6.
    const { motor, sucesos } = crearPartida("i", { pozo: ["OOOOOO.OOO", "OOOOOO.OOO"] });
    motor.pulsar("ArrowUp", false);
    expect(sucesos).toEqual([{ tipo: "girar" }]);
    motor.pulsar(" ", false);
    expect(sucesos).toEqual([{ tipo: "girar" }, { tipo: "fijar" }, { tipo: "linea", cantidad: 2 }]);
    expect(motor.estado().tipo).toBe("en-marcha");
  });

  test("la caída automática también da «fijar», y ↑ contra una pared que no deja girar no da suceso", () => {
    const { motor, sucesos, mover } = crearPartida("t");
    for (let i = 0; i < 30; i++) {
      motor.pulsar("ArrowDown", false);
    }
    mover(0.8);
    motor.fotograma();
    expect(sucesos).toEqual([{ tipo: "fijar" }]);

    // La I tumbada sobre el suelo no cabe de pie: no gira y no da suceso.
    const tumbada = crearPartida("i");
    for (let i = 0; i < 30; i++) {
      tumbada.motor.pulsar("ArrowDown", false);
    }
    tumbada.motor.pulsar("ArrowUp", false);
    expect(tumbada.sucesos).toEqual([]);
  });

  test("el fin da «fijar» y «fin», abre la ventana de fin y guarda la marca de 1 o más puntos", async () => {
    // Una I de pie cierra dos filas (40 puntos) y luego se amontonan piezas hasta llenar el pozo.
    const filasPreparadas = Array.from({ length: 16 }, () => ".OOOOOOOOO");
    const { motor, sucesos, marcas } = crearPartida("i", {
      pozo: [...Array(2).fill("OOOOOO.OOO"), ...filasPreparadas],
    });
    motor.pulsar("ArrowUp", false);
    motor.pulsar(" ", false);
    expect(sucesos.at(-1)).toEqual({ tipo: "linea", cantidad: 2 });
    for (let i = 0; i < 40 && motor.estado().tipo === "en-marcha"; i++) {
      motor.pulsar(" ", false);
    }
    expect(motor.estado().tipo).toBe("terminada");
    expect(sucesos.filter((suceso) => suceso.tipo === "fin")).toHaveLength(1);
    expect(sucesos.at(-1)).toEqual({ tipo: "fin" });
    expect(motor.juego().marca).toBe(40);
    expect(motor.juego().ganado).toBe(false);
    await vi.waitFor(() => expect(marcas).toEqual([40]));
  });
});

describe("derrumbe: la ventana de fin", () => {
  test("llenar el pozo sin puntos abre «Fin de la partida» con «0 puntos», sin guardar nada", () => {
    // Un bloque en la fila 1: la I (solo ocupa la fila 0) cabe, y la forma que sale después no.
    abrir("i", { pozo: ["....O.....", ...Array(18).fill(VACIA)] });
    pulsar(" ");
    expect(estado()).toBe("terminada");
    expect(juego().terminado).toBe(true);
    const ventana = screen.getByRole("dialog");
    expect(ventana.textContent).toContain("Fin de la partida");
    expect(ventana.textContent).toContain("0 puntos");
    expect(ventana.textContent).not.toContain("Nuevo récord");
    expect(guardar).not.toHaveBeenCalled();
    // La ventana va en el centro: no es la de Desminado, que va al lado del tablero.
    expect(ventana.className).not.toContain("partida-fin-lado");
    // Terminada, el juego no recibe nada más.
    pulsar("ArrowUp");
    pulsar("ArrowLeft");
    expect(juego().terminado).toBe(true);
  });

  test("con 40 puntos guarda la marca y dice «Nuevo récord: puesto 1»", async () => {
    abrir("i", {
      pozo: [...Array(2).fill("OOOOOO.OOO"), ...Array.from({ length: 16 }, () => ".OOOOOOOOO")],
    });
    pulsar("ArrowUp");
    pulsar(" ");
    for (let i = 0; i < 40 && estado() === "en-marcha"; i++) {
      pulsar(" ");
    }
    expect(estado()).toBe("terminada");
    expect(guardar).toHaveBeenCalledWith("bloques", 40);
    expect((await screen.findByRole("dialog")).textContent).toContain("40 puntos");
    expect(await screen.findByText("Nuevo récord: puesto 1")).toBeDefined();
  });
});
