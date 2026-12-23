// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect } from "react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { type Botones, Mueble, useMueble } from "./mueble";
import { CATALOGO_DE_PRUEBA } from "./pruebas/catalogo";
import { montarWeb, ponerVentana } from "./pruebas/montar";

const AGRANDA = "Agranda la ventana";

/** Un contexto 2D falso que apunta lo que se le hace. */
function contextoFalso() {
  return {
    imageSmoothingEnabled: true,
    fillStyle: "",
    pintados: [] as [number, number, number, number, string][],
    fillRect(x: number, y: number, ancho: number, alto: number) {
      this.pintados.push([x, y, ancho, alto, this.fillStyle]);
    },
    // La página de juego borra el lienzo antes de dibujar y guarda su estado alrededor del dibujo.
    clearRect() {},
    save() {},
    restore() {},
  };
}

let contexto: ReturnType<typeof contextoFalso>;

beforeEach(() => {
  contexto = contextoFalso();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () => contexto as unknown as CanvasRenderingContext2D,
  );
  ponerVentana(1024, 768);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function inclinacion(): string | null {
  return screen.getByTestId("joystick").getAttribute("data-inclinacion");
}

function marquesina(): string {
  return screen.getByRole("heading", { level: 1 }).textContent ?? "";
}

function avisoVentana(): HTMLElement | null {
  return screen.queryByRole("alert");
}

describe("lienzo", () => {
  test("mide 320 × 240 internos y se pinta sin suavizado", () => {
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    const lienzo = screen.getByTestId("lienzo") as HTMLCanvasElement;
    expect([lienzo.width, lienzo.height]).toEqual([320, 240]);
    expect(lienzo.closest("[data-testid=capa]")).not.toBeNull();
    expect(contexto.imageSmoothingEnabled).toBe(false);
    expect(contexto.pintados).toEqual([[0, 0, 320, 240, "#000000"]]);
  });
});

describe("marquesina", () => {
  test("dice «Recreativa» en el menú y en «Récords», y el nombre del juego en su página", async () => {
    const web = montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    expect(marquesina()).toBe("Recreativa");
    for (const juego of CATALOGO_DE_PRUEBA) {
      await act(() => web.router.navigate(`/juego/${juego.id}`));
      expect(marquesina()).toBe(juego.nombre);
    }
    await act(() => web.router.navigate("/records"));
    expect(marquesina()).toBe("Recreativa");
    await act(() => web.router.navigate("/"));
    expect(marquesina()).toBe("Recreativa");
  });
});

describe("joystick", () => {
  test("en reposo mientras no se pulsa nada", () => {
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    expect(inclinacion()).toBe("reposo");
  });

  test.each([
    ["ArrowLeft", "izquierda"],
    ["ArrowRight", "derecha"],
    ["ArrowUp", "arriba"],
    ["ArrowDown", "abajo"],
  ])("%s lo inclina mientras se mantiene y al soltarla vuelve a reposo", async (tecla, lado) => {
    const usuario = userEvent.setup();
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    await usuario.keyboard(`{${tecla}>}`);
    expect(inclinacion()).toBe(lado);
    await usuario.keyboard(`{${tecla}>3}`);
    expect(inclinacion()).toBe(lado);
    await usuario.keyboard(`{/${tecla}}`);
    expect(inclinacion()).toBe("reposo");
  });

  test("con dos flechas manda la última; al soltarla vuelve la otra", async () => {
    const usuario = userEvent.setup();
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    await usuario.keyboard("{ArrowLeft>}{ArrowRight>}");
    expect(inclinacion()).toBe("derecha");
    await usuario.keyboard("{/ArrowRight}");
    expect(inclinacion()).toBe("izquierda");
    await usuario.keyboard("{/ArrowLeft}");
    expect(inclinacion()).toBe("reposo");
  });

  test("al perder el foco de la ventana vuelve a reposo", async () => {
    const usuario = userEvent.setup();
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    await usuario.keyboard("{ArrowLeft>}");
    act(() => {
      window.dispatchEvent(new Event("blur"));
    });
    expect(inclinacion()).toBe("reposo");
  });

  test("otras teclas no lo mueven", async () => {
    const usuario = userEvent.setup();
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    await usuario.keyboard("{p>}{ >}{Enter>}");
    expect(inclinacion()).toBe("reposo");
  });
});

describe("ventana pequeña", () => {
  test.each([
    [639, 540, true],
    [640, 539, true],
    [600, 500, true],
    [640, 540, false],
    [1280, 720, false],
  ])("a %i × %i, el aviso se ve: %s", (ancho, alto, pequena) => {
    ponerVentana(ancho, alto);
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    expect(avisoVentana()?.textContent ?? null).toBe(pequena ? AGRANDA : null);
  });

  test("aparece al encoger, encima de la página, y desaparece al agrandar", () => {
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    expect(avisoVentana()).toBeNull();
    act(() => ponerVentana(639, 720));
    const aviso = avisoVentana();
    expect(aviso?.textContent).toBe(AGRANDA);
    expect(aviso?.closest("[data-testid=capa]")).not.toBeNull();
    act(() => ponerVentana(640, 540));
    expect(avisoVentana()).toBeNull();
  });

  test("ninguna tecla hace nada, tampoco el joystick, en el menú ni en «Récords»", async () => {
    const usuario = userEvent.setup();
    const web = montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    act(() => ponerVentana(600, 500));
    await usuario.keyboard("{ArrowDown>}");
    expect(inclinacion()).toBe("reposo");
    await usuario.keyboard("{/ArrowDown}{Enter}");
    expect(screen.getByTestId("ruta").textContent).toBe("/");
    await act(() => web.router.navigate("/records"));
    await usuario.keyboard("{Escape}");
    expect(screen.getByTestId("ruta").textContent).toBe("/records");
    act(() => ponerVentana(800, 600));
    await usuario.keyboard("{Escape}");
    expect(screen.getByTestId("ruta").textContent).toBe("/");
  });

  test("con Ctrl, Alt o Meta tampoco: ni el joystick ni «Récords» las atienden", async () => {
    const usuario = userEvent.setup();
    const web = montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    await act(() => web.router.navigate("/records"));
    act(() => ponerVentana(600, 500));
    for (const modificador of ["Control", "Alt", "Meta"]) {
      await usuario.keyboard(`{${modificador}>}{ArrowLeft>}`);
      expect(inclinacion(), modificador).toBe("reposo");
      await usuario.keyboard(`{/ArrowLeft}{Escape}{/${modificador}}`);
      expect(screen.getByTestId("ruta").textContent, modificador).toBe("/records");
    }
  });

  test("a los atajos del navegador les deja su efecto; a las teclas de la página, no", () => {
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    act(() => ponerVentana(600, 500));
    // `fireEvent` devuelve false si alguien quitó el efecto por defecto.
    const conEfecto = (init: KeyboardEventInit) => fireEvent.keyDown(document.body, init);
    for (const atajo of [
      { key: "r", ctrlKey: true },
      { key: "w", metaKey: true },
      { key: "-", ctrlKey: true },
      { key: "F5" },
      { key: "F11" },
    ]) {
      expect(conEfecto(atajo), JSON.stringify(atajo)).toBe(true);
    }
    // Las que actúan sobre la página, también con modificador: pulsar, mover el foco, ir atrás.
    for (const tecla of [
      { key: "Tab" },
      { key: "Enter" },
      { key: " " },
      { key: "Enter", ctrlKey: true },
      { key: " ", metaKey: true },
      { key: "ArrowLeft", altKey: true },
      { key: "ArrowRight", altKey: true },
      { key: "r" },
    ]) {
      expect(conEfecto(tecla), JSON.stringify(tecla)).toBe(false);
    }
  });

  test("encoger con una flecha pulsada deja el joystick en reposo", async () => {
    const usuario = userEvent.setup();
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    await usuario.keyboard("{ArrowUp>}");
    expect(inclinacion()).toBe("arriba");
    act(() => ponerVentana(600, 500));
    expect(inclinacion()).toBe("reposo");
  });
});

/** Una página que enciende los botones del mueble, como hará la de juego. */
function Encender({ botones }: { botones: Botones }) {
  const { ponerBotones } = useMueble();
  useEffect(() => ponerBotones(botones), [ponerBotones, botones]);
  return null;
}

describe("botones", () => {
  test("apagados en reposo; los enciende la página", () => {
    const { rerender } = render(
      <MemoryRouter>
        <Mueble>{null}</Mueble>
      </MemoryRouter>,
    );
    const estado = () =>
      ["rojo", "amarillo", "azul"].map((color) =>
        screen.getByTestId(`boton-${color}`).getAttribute("data-encendido"),
      );
    expect(estado()).toEqual(["false", "false", "false"]);
    rerender(
      <MemoryRouter>
        <Mueble>
          <Encender botones={{ rojo: true, amarillo: false, azul: true }} />
        </Mueble>
      </MemoryRouter>,
    );
    expect(estado()).toEqual(["true", "false", "true"]);
  });
});

describe("efecto CRT", () => {
  test("va encima de todo lo de la pantalla y no recibe el ratón", () => {
    montarWeb({ catalogo: CATALOGO_DE_PRUEBA });
    const crt = screen.getByTestId("crt");
    const hueco = screen.getByTestId("hueco");
    expect(crt.parentElement).toBe(hueco);
    expect(hueco.lastElementChild).toBe(crt);
    expect(crt.getAttribute("aria-hidden")).toBe("true");
  });
});
