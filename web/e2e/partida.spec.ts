import { expect, type Page, test } from "@playwright/test";
import { CATALOGO } from "../src/catalogo";
import { CATALOGO_DE_PRUEBA } from "../src/pruebas/catalogo";
import { casoContrato } from "../src/pruebas/contrato";

// La partida en la web construida, con la API respondida desde contrato/records.json. Los juegos de
// prueba solo existen en los tests: la web construida enseña los del catálogo real.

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

test("el menú enseña los juegos del catálogo real y cada uno abre su partida", async ({ page }) => {
  await responderApi(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  const opciones = page.getByRole("list", { name: "Menú" }).getByRole("button");
  await expect(opciones).toHaveText([...CATALOGO.map((juego) => juego.nombre), "Récords"]);

  // Abrir una ruta directamente devuelve la web, no un 404 del servidor. Los juegos de prueba no van
  // en la web construida: su ruta lleva al menú, como una desconocida.
  expect(CATALOGO_DE_PRUEBA.length).toBeGreaterThan(0);
  for (const juego of CATALOGO_DE_PRUEBA) {
    const respuesta = await page.goto(`/juego/${juego.id}`);
    expect(respuesta?.status(), juego.id).toBe(200);
    expect(respuesta?.headers()["content-type"], juego.id).toContain("text/html");
    await expect(page).toHaveTitle("Recreativa");
    await expect(page).toHaveURL(/\/$/);
    await expect(opciones).toHaveText([...CATALOGO.map((otro) => otro.nombre), "Récords"]);
  }

  // Cada juego del catálogo: Enter abre su partida en marcha, P la pausa y Esc y S vuelven al menú.
  for (const [indice, juego] of CATALOGO.entries()) {
    await page.goto("/");
    await expect(opciones.first()).toBeFocused();
    for (let i = 0; i < indice; i++) {
      await page.keyboard.press("ArrowDown");
    }
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`/juego/${juego.id}$`));
    const partida = page.getByTestId("partida");
    await expect(partida).toHaveAttribute("data-estado", "en-marcha");
    // Los oyentes de las teclas se ponen en el mismo efecto que el fondo del lienzo: con el fondo,
    // ya están (sin esperar, la `p` puede perderse).
    await expect(page.getByTestId("lienzo")).toHaveCSS("background-image", /url\(/);
    await page.keyboard.press("p");
    await expect(partida).toHaveAttribute("data-encima", "pausa");
    await page.keyboard.press("Escape");
    await page.keyboard.press("s");
    await expect(page).toHaveURL(/\/$/);
  }
});

test("Víbora: las teclas no desplazan la página ni mueven el foco, y la ventana pequeña deja la pausa", async ({
  page,
}) => {
  await responderApi(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/juego/serpiente");
  const partida = page.getByTestId("partida");
  await expect(partida).toHaveAttribute("data-estado", "en-marcha");
  await expect(page).toHaveTitle("Recreativa");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Víbora");

  // Un oyente que se añade después del de la partida ve si su `keydown` ya canceló la acción del
  // navegador (desplazar la página o mover el foco).
  await page.evaluate(() => {
    const vistas: [string, boolean][] = [];
    (window as unknown as { teclasVistas: typeof vistas }).teclasVistas = vistas;
    window.addEventListener("keydown", (evento) => {
      vistas.push([evento.key, evento.defaultPrevented]);
    });
  });
  const teclas = ["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft", "Space", "Tab"];
  for (const tecla of teclas) {
    await page.keyboard.press(tecla);
  }
  const resultado = await page.evaluate(() => ({
    vistas: (window as unknown as { teclasVistas: [string, boolean][] }).teclasVistas,
    desplazamiento: [window.scrollX, window.scrollY],
    foco: document.activeElement === document.body,
  }));
  expect(resultado.vistas).toEqual(
    ["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft", " ", "Tab"].map((tecla) => [tecla, true]),
  );
  expect(resultado.desplazamiento).toEqual([0, 0]);
  expect(resultado.foco).toBe(true);

  // A mitad de partida: encoger a 600 × 500 enseña el aviso sobre la pausa, y agrandar deja la
  // pausa hasta pulsar P.
  await page.goto("/juego/serpiente");
  await expect(partida).toHaveAttribute("data-estado", "en-marcha");
  await page.setViewportSize({ width: 600, height: 500 });
  await expect(page.getByRole("alert")).toHaveText("Agranda la ventana");
  await expect(partida).toHaveAttribute("data-estado", "detenida");
  await expect(partida).toHaveAttribute("data-encima", "pausa pequena");
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(partida).toHaveAttribute("data-estado", "detenida");
  await expect(partida).toHaveAttribute("data-encima", "pausa");
  await page.keyboard.press("p");
  await expect(partida).toHaveAttribute("data-estado", "en-marcha");
});
