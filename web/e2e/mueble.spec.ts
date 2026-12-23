import { expect, type Locator, type Page, test } from "@playwright/test";
import { CATALOGO } from "../src/catalogo";
import { casoContrato } from "../src/pruebas/contrato";
import { captura } from "./captura";

// El mueble y el menú en la web construida, con la API respondida desde contrato/records.json.

/** El hueco de la pantalla en el mueble, en fracciones de su ancho y de su alto (la spec). */
const HUECO = { izquierda: 0.201, derecha: 0.797, arriba: 0.284, abajo: 0.74 };
const TOLERANCIA = 1;

async function responderApi(page: Page) {
  const caso = casoContrato("records-sin-aviso");
  await page.route("**/api/records", (ruta) =>
    ruta.fulfill({
      status: caso.respuesta.estado,
      contentType: "application/json",
      body: JSON.stringify(caso.respuesta.cuerpo),
    }),
  );
}

async function caja(page: Page, testid: string) {
  const medida = await page.getByTestId(testid).boundingBox();
  if (!medida) {
    throw new Error(`«${testid}» no se ve`);
  }
  return medida;
}

/** Luminancia relativa de WCAG 2 de un color `rgb(r, g, b)` o `#rrggbb`. */
function luminancia(color: string): number {
  const partes = color.startsWith("#")
    ? [1, 3, 5].map((i) => Number.parseInt(color.slice(i, i + 2), 16))
    : (color.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
  const [r = 0, g = 0, b = 0] = partes.map((valor) => {
    const c = valor / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contraste de WCAG 2 entre dos colores. */
function contraste(uno: string, otro: string): number {
  const [claro, oscuro] = [luminancia(uno), luminancia(otro)].sort((a, b) => b - a);
  return ((claro ?? 0) + 0.05) / ((oscuro ?? 0) + 0.05);
}

/**
 * Cada texto de `ambito` (por defecto, la capa del juego) contrasta 4,5:1 o más con el primer fondo
 * pintado de sus antepasados. Ese fondo y el texto tienen que ser opacos: con transparencia, el
 * color que se ve depende de lo de debajo y esta cuenta no valdría.
 */
async function comprobarContrastes(page: Page, donde: string, ambito?: Locator) {
  const textos = await (ambito ?? page.getByTestId("capa")).evaluate((raiz) => {
    const fondoDe = (inicio: Element) => {
      for (let el: Element | null = inicio; el; el = el.parentElement) {
        const fondo = getComputedStyle(el).backgroundColor;
        if (!/^rgba\(.*, 0\)$/.test(fondo) && fondo !== "transparent") {
          return fondo;
        }
      }
      return "rgb(0, 0, 0)";
    };
    return [raiz, ...raiz.querySelectorAll("*")]
      .filter((el) =>
        [...el.childNodes].some(
          (nodo) => nodo.nodeType === Node.TEXT_NODE && nodo.textContent?.trim(),
        ),
      )
      .map((el) => ({
        texto: el.textContent ?? "",
        color: getComputedStyle(el).color,
        fondo: fondoDe(el),
      }));
  });
  expect(textos.length, donde).toBeGreaterThan(0);
  for (const { texto, color, fondo } of textos) {
    const cual = `${donde}: «${texto}»`;
    expect(color, cual).toMatch(/^rgb\(/);
    expect(fondo, cual).toMatch(/^rgb\(/);
    expect(contraste(color, fondo), cual).toBeGreaterThanOrEqual(4.5);
  }
  return textos.map((texto) => texto.color);
}

test("el mueble encaja a cada tamaño, con el lienzo nítido y el aviso de ventana pequeña", async ({
  page,
}) => {
  await responderApi(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await expect(page.getByRole("list", { name: "Menú" })).toBeVisible();

  for (const [ancho, alto] of [
    [1280, 720],
    [800, 600],
  ] as const) {
    await page.setViewportSize({ width: ancho, height: alto });
    const mueble = await caja(page, "mueble");
    const capa = await caja(page, "capa");
    const donde = `${ancho} × ${alto}`;
    // El mueble entero cabe en la ventana.
    expect(mueble.x, donde).toBeGreaterThanOrEqual(-TOLERANCIA);
    expect(mueble.y, donde).toBeGreaterThanOrEqual(-TOLERANCIA);
    expect(mueble.x + mueble.width, donde).toBeLessThanOrEqual(ancho + TOLERANCIA);
    expect(mueble.y + mueble.height, donde).toBeLessThanOrEqual(alto + TOLERANCIA);
    // La capa del juego, entera dentro del hueco y en 4:3.
    expect(capa.x, donde).toBeGreaterThanOrEqual(
      mueble.x + HUECO.izquierda * mueble.width - TOLERANCIA,
    );
    expect(capa.x + capa.width, donde).toBeLessThanOrEqual(
      mueble.x + HUECO.derecha * mueble.width + TOLERANCIA,
    );
    expect(capa.y, donde).toBeGreaterThanOrEqual(
      mueble.y + HUECO.arriba * mueble.height - TOLERANCIA,
    );
    expect(capa.y + capa.height, donde).toBeLessThanOrEqual(
      mueble.y + HUECO.abajo * mueble.height + TOLERANCIA,
    );
    expect(Math.abs(capa.width / capa.height / (4 / 3) - 1), donde).toBeLessThanOrEqual(0.01);
  }

  // El lienzo: 320 × 240 internos, sin suavizado y escalado con `pixelated`.
  const lienzo = await page.getByTestId("lienzo").evaluate((elemento) => {
    const canvas = elemento as HTMLCanvasElement;
    return {
      ancho: canvas.width,
      alto: canvas.height,
      suavizado: canvas.getContext("2d")?.imageSmoothingEnabled,
      escalado: getComputedStyle(canvas).imageRendering,
    };
  });
  expect(lienzo).toEqual({ ancho: 320, alto: 240, suavizado: false, escalado: "pixelated" });

  // Con el mínimo de ventana, la capa mide al menos 320 × 240 y no hay aviso.
  await page.setViewportSize({ width: 640, height: 540 });
  const minima = await caja(page, "capa");
  expect(minima.width).toBeGreaterThanOrEqual(320);
  expect(minima.height).toBeGreaterThanOrEqual(240);
  await expect(page.getByRole("alert")).toHaveCount(0);

  // Por debajo, de ancho o de alto, «Agranda la ventana» y ninguna tecla hace nada.
  for (const [ancho, alto] of [
    [639, 540],
    [640, 539],
  ] as const) {
    await page.setViewportSize({ width: ancho, height: alto });
    await expect(page.getByRole("alert")).toHaveText("Agranda la ventana");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/$/);
  }
  await page.setViewportSize({ width: 800, height: 600 });
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("el menú se usa con teclado, con el foco visible, buen contraste, joystick y CRT", async ({
  page,
}) => {
  await responderApi(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  const esperadas = [...CATALOGO.map((juego) => juego.nombre), "Récords"];
  const opciones = page.getByRole("list", { name: "Menú" }).getByRole("button");
  await expect(opciones).toHaveText(esperadas);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Recreativa");
  await page.evaluate(() => document.fonts.ready);

  // Tab y Mayús+Tab recorren las opciones con un recuadro de 2 px que contrasta 3:1 con el fondo.
  // Al abrir, el foco está en la primera opción, la señalada. Un clic en la marquesina (antes del
  // menú y sin foco) lo quita, para que también con una sola opción la recorran Tab y Mayús+Tab.
  const recuadroDelFoco = async (indice: number) => {
    const opcion = opciones.nth(indice);
    await expect(opcion).toBeFocused();
    const foco = await opcion.evaluate((elemento) => {
      const estilo = getComputedStyle(elemento);
      let fondo = "rgba(0, 0, 0, 0)";
      for (let el = elemento.parentElement; el; el = el.parentElement) {
        fondo = getComputedStyle(el).backgroundColor;
        if (!/^rgba\(.*, 0\)$/.test(fondo) && fondo !== "transparent") {
          break;
        }
      }
      return {
        estilo: estilo.outlineStyle,
        ancho: Number.parseFloat(estilo.outlineWidth),
        color: estilo.outlineColor,
        fondo,
      };
    });
    const donde = `foco en «${esperadas[indice]}»`;
    expect(foco.estilo, donde).toBe("solid");
    expect(foco.ancho, donde).toBeGreaterThanOrEqual(2);
    expect(contraste(foco.color, foco.fondo), donde).toBeGreaterThanOrEqual(3);
  };
  await expect(opciones.first()).toBeFocused();
  await page.getByRole("heading", { level: 1 }).click();
  await expect(opciones.first()).not.toBeFocused();
  for (let i = 0; i < esperadas.length; i++) {
    await page.keyboard.press("Tab");
    await recuadroDelFoco(i);
  }
  // Tras la última, Tab sale del menú y Mayús+Tab vuelve a ella y sube hasta la primera.
  await page.keyboard.press("Tab");
  const focoEnElMenu = () =>
    page
      .getByRole("list", { name: "Menú" })
      .evaluate((menu) => menu.contains(document.activeElement));
  expect(await focoEnElMenu()).toBe(false);
  for (let i = esperadas.length - 1; i >= 0; i--) {
    await page.keyboard.press("Shift+Tab");
    await recuadroDelFoco(i);
  }

  // El texto de la pantalla y el dorado contrastan 4,5:1 con su fondo.
  const colores = await comprobarContrastes(page, "menú");
  expect(colores).toContain("rgb(248, 198, 74)");
  expect(contraste("#F8C64A", "#000000")).toBeGreaterThanOrEqual(4.5);
  // La marquesina: #212122 sobre la crema #FEF4D9 del mueble.
  await expect(page.getByRole("heading", { level: 1 })).toHaveCSS("color", "rgb(33, 33, 34)");
  expect(contraste("#212122", "#FEF4D9")).toBeGreaterThanOrEqual(4.5);

  // Las flechas inclinan el joystick mientras se mantienen; al soltarlas, reposo.
  const joystick = page.getByTestId("joystick");
  const palanca = page.getByTestId("palanca");
  await page.keyboard.down("ArrowLeft");
  await expect(joystick).toHaveAttribute("data-inclinacion", "izquierda");
  await expect(palanca).toBeVisible();
  expect(await palanca.evaluate((el) => getComputedStyle(el).transform)).not.toBe("none");
  await page.keyboard.up("ArrowLeft");
  await expect(joystick).toHaveAttribute("data-inclinacion", "reposo");
  await expect(palanca).toBeHidden();

  await captura(page, "menu");

  // Lo demás que hay en la pantalla también contrasta: «Récords», el aviso «Agranda la ventana» y
  // la ayuda del primer juego del catálogo.
  await expect(opciones.first()).toBeFocused();
  for (const juego of CATALOGO.slice(0, 1)) {
    await page.keyboard.press("?");
    await expect(page.getByRole("dialog")).toBeVisible();
    await comprobarContrastes(page, `ayuda de ${juego.nombre}`);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  for (let i = 1; i < esperadas.length; i++) {
    await page.keyboard.press("ArrowDown");
  }
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/records$/);
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Récords");
  await comprobarContrastes(page, "Récords");
  await page.setViewportSize({ width: 600, height: 500 });
  await expect(page.getByRole("alert")).toHaveText("Agranda la ventana");
  await comprobarContrastes(page, "Agranda la ventana", page.getByRole("alert"));
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(page.getByRole("alert")).toHaveCount(0);

  // El efecto CRT parpadea, salvo con `prefers-reduced-motion: reduce`.
  const animacion = () =>
    page.getByTestId("crt").evaluate((el) => getComputedStyle(el).animationName);
  expect(await animacion()).not.toBe("none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await animacion()).toBe("none");
});

test("«Récords» con 10 marcas de Víbora se ve entera dentro de la pantalla del mueble", async ({
  page,
}) => {
  // Las 10 marcas salen de `contrato/`, no de datos escritos aquí.
  const caso = casoContrato("records-diez-marcas-serpiente");
  await page.route("**/api/records", (ruta) =>
    ruta.fulfill({
      status: caso.respuesta.estado,
      contentType: "application/json",
      body: JSON.stringify(caso.respuesta.cuerpo),
    }),
  );
  await page.setViewportSize({ width: 640, height: 540 });
  await page.goto("/records");
  const records = page.getByTestId("records");
  await expect(records).toHaveAttribute("data-estado", "con-datos");
  await expect(page.getByRole("heading", { level: 3 })).toHaveText("Víbora");
  const filas = page.getByRole("table", { name: "Marcas de Víbora" }).getByRole("row");
  // La cabecera y las 10 marcas, de mejor a peor.
  await expect(filas).toHaveCount(11);
  await expect(filas.nth(1)).toContainText("91 puntos");
  await expect(filas.nth(10)).toContainText("5 puntos");

  // Todo cabe dentro de la capa del juego (la pantalla), sin recortes ni solapes con la línea de teclas.
  const capa = await caja(page, "capa");
  const cajas = async (localizadores: Locator[], donde: string) => {
    for (const [i, localizador] of localizadores.entries()) {
      const medida = await localizador.boundingBox();
      if (!medida) {
        throw new Error(`${donde} ${i} no se ve`);
      }
      expect(medida.x, `${donde} ${i}`).toBeGreaterThanOrEqual(capa.x - TOLERANCIA);
      expect(medida.y, `${donde} ${i}`).toBeGreaterThanOrEqual(capa.y - TOLERANCIA);
      expect(medida.x + medida.width, `${donde} ${i}`).toBeLessThanOrEqual(
        capa.x + capa.width + TOLERANCIA,
      );
      expect(medida.y + medida.height, `${donde} ${i}`).toBeLessThanOrEqual(
        capa.y + capa.height + TOLERANCIA,
      );
    }
  };
  await cajas(
    [
      page.getByRole("heading", { level: 2 }),
      page.getByRole("heading", { level: 3 }),
      ...(await filas.all()),
      records.locator(".records-teclas"),
    ],
    "Récords",
  );
  const ultima = await filas.nth(10).boundingBox();
  const teclas = await records.locator(".records-teclas").boundingBox();
  if (!ultima || !teclas) {
    throw new Error("Récords no se ve");
  }
  expect(ultima.y + ultima.height).toBeLessThanOrEqual(teclas.y + TOLERANCIA);
  await comprobarContrastes(page, "Récords con 10 marcas");
  await captura(page, "records-vibora");
});
