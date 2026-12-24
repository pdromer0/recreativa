// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { buscarJuego, CATALOGO, type JuegoDelCatalogo } from "./catalogo";
import { PALETA_ENEMIGO, PALETA_NAVE } from "./dibujo/marcianos";
import { crearMotor } from "./motor";
import { crearEntornoManual, type EntornoManual } from "./pruebas/entorno";
import { LienzoDePixeles } from "./pruebas/lienzo";
import { montarWeb, ponerVentana } from "./pruebas/montar";
import type { Suceso } from "./reglas/juego";
import { Marcianos, type PreparacionDeMarcianos } from "./reglas/marcianos";

// Marcianos dentro de la partida (hito-2.md, «Partida» y «Marcianos»): las flechas mantenidas mueven
// la nave con el reloj manual, detener la partida las vacía, `Espacio` dispara también con su
// autorrepetición, `↑` y `↓` no hacen nada, el botón rojo, la ayuda, el tapado, los sucesos y el fin,
// con las reglas y el dibujo reales y la entrada del catálogo real (solo `crear` apunta las partidas
// y, a veces, lleva una preparación).

const SEMILLA = 41;
const REAL = buscarJuego(CATALOGO, "marcianos") as JuegoDelCatalogo;

/** Un disparo enemigo encima de la nave de salida (x = 152): le da en el primer paso. */
const SOBRE_LA_NAVE = { x: 159, y: 210 };

/** Las partidas creadas, en orden; la última es la de la partida actual. */
const creados: Marcianos[] = [];

function catalogoCon(preparacion?: PreparacionDeMarcianos) {
  return [
    {
      ...REAL,
      crear: (semilla: number) => {
        const juego = new Marcianos(semilla, preparacion);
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

function abrir(preparacion?: PreparacionDeMarcianos): void {
  montarWeb({ catalogo: catalogoCon(preparacion), ruta: "/juego/marcianos", entorno });
}

function juego(): Marcianos {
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

/** Mueve el reloj y provoca un fotograma. */
function pasar(segundos: number): void {
  entorno.mover(segundos);
  fotograma();
}

function estado(): string {
  const partida = screen.getByTestId("partida");
  const encima = partida.getAttribute("data-encima");
  return `${partida.getAttribute("data-estado")}${encima ? `:${encima}` : ""}`;
}

function encendido(color: string): string | null {
  return screen.getByTestId(`boton-${color}`).getAttribute("data-encendido");
}

/** Cuántos píxeles del lienzo son de los colores del juego (enemigos y nave). */
function pintadoDelJuego(): number {
  return [...Object.values(PALETA_ENEMIGO), ...Object.values(PALETA_NAVE)].reduce(
    (total, color) => total + lienzo.pixelesDeColor(color).length,
    0,
  );
}

describe("marcianos: en la página de juego", () => {
  test("la ruta /juego/marcianos abre una partida en marcha con la marquesina «Marcianos» y su marcador", () => {
    abrir();
    expect(estado()).toBe("en-marcha");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Marcianos");
    fotograma();
    expect(lienzo.textos.map((texto) => texto.texto)).toContain("000000");
    // Se ven la nave y la formación.
    expect(lienzo.pixelesDeColor(PALETA_NAVE.N, 152, 216, 16, 8).length).toBeGreaterThan(0);
    expect(lienzo.pixelesDeColor(PALETA_ENEMIGO.N).length).toBeGreaterThan(0);
  });

  test("← mantenida mueve la nave a 96 px/s con el reloj manual; al soltarla se para", () => {
    abrir();
    pulsar("ArrowLeft");
    pasar(0.5);
    expect(juego().nave.x).toBeCloseTo(104, 6);
    soltar("ArrowLeft");
    pasar(0.5);
    expect(juego().nave.x).toBeCloseTo(104, 6);
    pulsar("ArrowRight");
    pasar(0.25);
    expect(juego().nave.x).toBeCloseTo(128, 6);
  });

  test("con ← y → a la vez no se mueve; al soltar una, va hacia la otra", () => {
    abrir();
    pulsar("ArrowLeft");
    pulsar("ArrowRight");
    pasar(0.5);
    expect(juego().nave.x).toBe(152);
    soltar("ArrowLeft");
    pasar(0.5);
    expect(juego().nave.x).toBeCloseTo(200, 6);
  });

  test("la autorrepetición de una flecha no cambia nada: la nave sigue a 96 px/s", () => {
    abrir();
    pulsar("ArrowLeft");
    for (let i = 0; i < 10; i++) {
      entorno.mover(0.05);
      pulsar("ArrowLeft", true);
    }
    fotograma();
    expect(juego().nave.x).toBeCloseTo(104, 6);
  });

  test("↑ y ↓ no hacen nada: ni mueven la nave ni disparan", () => {
    abrir();
    pulsar("ArrowUp");
    pulsar("ArrowDown");
    pulsar("ArrowUp", true);
    pasar(0.5);
    expect(juego().nave.x).toBe(152);
    expect(juego().disparo).toBeNull();
    expect(estado()).toBe("en-marcha");
  });

  test("detener la partida vacía las flechas mantenidas: al reanudar hay que volver a pulsarlas", () => {
    abrir();
    pulsar("ArrowLeft");
    pulsar("p");
    expect(estado()).toBe("detenida:pausa");
    pasar(5);
    pulsar("p");
    pasar(0.5);
    expect(juego().nave.x).toBe(152);
    pulsar("ArrowLeft");
    pasar(0.5);
    expect(juego().nave.x).toBeCloseTo(104, 6);
  });

  test("Espacio dispara; mantenido, su autorrepetición vuelve a disparar en cuanto no hay otro en vuelo", () => {
    abrir({ naveX: 8 });
    pulsar(" ");
    expect(juego().disparo).toEqual({ x: 15, y: 210, ancho: 2, alto: 6 });
    pasar(0.5);
    const enVuelo = juego().disparo;
    pulsar(" ", true);
    expect(juego().disparo).toEqual(enVuelo);
    // A x = 15 no hay enemigos: sale por arriba a los 1,125 s.
    pasar(0.75);
    expect(juego().disparo).toBeNull();
    pulsar(" ", true);
    expect(juego().disparo?.y).toBe(210);
  });

  test("Espacio enciende el botón rojo mientras se mantiene; ninguna tecla enciende el amarillo", () => {
    abrir();
    expect([encendido("rojo"), encendido("amarillo"), encendido("azul")]).toEqual([
      "false",
      "false",
      "false",
    ]);
    pulsar(" ");
    expect([encendido("rojo"), encendido("amarillo")]).toEqual(["true", "false"]);
    soltar(" ");
    pulsar("ArrowUp");
    pulsar("ArrowLeft");
    expect([encendido("rojo"), encendido("amarillo")]).toEqual(["false", "false"]);
  });

  test("la ayuda dice «Espacio: Disparar» y las flechas comunes", () => {
    abrir();
    pulsar("?");
    expect(estado()).toBe("detenida:pausa ayuda");
    const ayuda = screen.getByRole("dialog").textContent ?? "";
    expect(ayuda).toContain("Ayuda: Marcianos");
    expect(ayuda).toContain("EspacioDisparar");
    expect(ayuda).toContain("← → ↑ ↓Moverse");
  });

  test.each([
    ["la pausa", () => pulsar("p"), () => pulsar("p"), "detenida:pausa"],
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
    "con %s no se dibuja nada del juego ni pasa su tiempo, y al reanudar vuelve",
    (_, detener, reanudar, encima) => {
      abrir();
      fotograma();
      expect(pintadoDelJuego()).toBeGreaterThan(0);
      detener();
      expect(estado()).toBe(encima);
      pasar(3);
      expect(pintadoDelJuego()).toBe(0);
      expect(juego().pasos).toBe(0);
      reanudar();
      expect(estado()).toBe("en-marcha");
      fotograma();
      expect(pintadoDelJuego()).toBeGreaterThan(0);
    },
  );
});

/** Una partida de Marcianos en su motor, con el reloj a mano y los sucesos apuntados. */
function crearPartida(preparacion?: PreparacionDeMarcianos) {
  let ahora = 0;
  const sucesos: Suceso[] = [];
  const marcas: number[] = [];
  const motor = crearMotor({
    entrada: { ...REAL, crear: (semilla) => new Marcianos(semilla, preparacion) },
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

describe("marcianos: los sucesos y el fin en el motor", () => {
  test("el disparo y la explosión salen por el motor, uno por cada hecho", () => {
    // Con la nave en x = 162, el disparo propio (x = 169) da al acorazado de la columna 3, que a los
    // 0,64 s, cuando el disparo llega a su altura, va de x = 162 a 178.
    const { motor, sucesos, mover } = crearPartida({ naveX: 162 });
    motor.pulsar(" ", false);
    expect(sucesos).toEqual([{ tipo: "disparo" }]);
    motor.pulsar(" ", true);
    expect(sucesos).toEqual([{ tipo: "disparo" }]);
    mover(1);
    motor.fotograma();
    expect(sucesos).toEqual([{ tipo: "disparo" }, { tipo: "explosion" }]);
    expect(motor.juego().marcador().puntos).toBe(10);
  });

  test("perder la última vida da impacto, vida y fin, termina la partida y guarda la marca", async () => {
    const { motor, sucesos, marcas, mover } = crearPartida({
      vidas: 1,
      escudo: 1,
      puntos: 120,
      disparosEnemigos: [SOBRE_LA_NAVE],
    });
    mover(1 / 120);
    motor.fotograma();
    expect(sucesos.map((suceso) => suceso.tipo)).toEqual(["impacto", "vida", "fin"]);
    expect(motor.estado().tipo).toBe("terminada");
    expect(motor.juego().ganado).toBe(false);
    expect(motor.juego().marca).toBe(120);
    await vi.waitFor(() => expect(marcas).toEqual([120]));
  });
});

describe("marcianos: la ventana de fin", () => {
  test("sin vidas y sin puntos abre «Fin de la partida» con «0 puntos», sin guardar nada", () => {
    abrir({ vidas: 1, escudo: 1, disparosEnemigos: [SOBRE_LA_NAVE] });
    pasar(1 / 120);
    expect(estado()).toBe("terminada");
    const ventana = screen.getByRole("dialog");
    expect(ventana.textContent).toContain("Fin de la partida");
    expect(ventana.textContent).toContain("0 puntos");
    expect(guardar).not.toHaveBeenCalled();
    // La ventana va en el centro, y terminada la partida el juego no recibe nada más.
    expect(ventana.className).not.toContain("partida-fin-lado");
    pulsar(" ");
    pulsar("ArrowLeft");
    pasar(1);
    expect(juego().disparo).toBeNull();
    expect(juego().pasos).toBe(1);
  });

  test("con 30 puntos guarda la marca y dice «Nuevo récord: puesto 1»", async () => {
    abrir({ vidas: 1, escudo: 1, puntos: 30, disparosEnemigos: [SOBRE_LA_NAVE] });
    pasar(1 / 120);
    expect(estado()).toBe("terminada");
    expect(guardar).toHaveBeenCalledWith("marcianos", 30);
    expect((await screen.findByRole("dialog")).textContent).toContain("30 puntos");
    expect(await screen.findByText("Nuevo récord: puesto 1")).toBeDefined();
  });
});
