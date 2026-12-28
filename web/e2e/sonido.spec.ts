import { readdirSync } from "node:fs";
import { extname, join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { casoContrato } from "../src/pruebas/contrato";

// El sonido en la web construida («Sonido» de hito-2.md): con un `AudioContext` que cuenta lo que se
// crea y se toca (el real por debajo), sin gesto no se toca nada ni hay errores en la consola; el
// primer gesto lo arranca; `V` lo quita y el navegador lo recuerda; con el aviso de ventana pequeña
// no responde; un efecto suena en una partida; y la web construida no lleva ficheros de audio.

interface RegistroDeAudio {
  contextos: number;
  osciladores: number;
}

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

/** Lo que ha creado la página de Web Audio desde que se cargó. */
function registro(page: Page): Promise<RegistroDeAudio> {
  return page.evaluate(
    () => (window as unknown as { __audio: RegistroDeAudio }).__audio as RegistroDeAudio,
  );
}

const EXTENSIONES_DE_AUDIO = new Set([
  ".mp3",
  ".wav",
  ".ogg",
  ".oga",
  ".opus",
  ".flac",
  ".aac",
  ".m4a",
  ".weba",
  ".mid",
  ".midi",
  ".aif",
  ".aiff",
]);

test("el sonido arranca con el primer gesto, V lo quita y se recuerda, y la web no lleva audio", async ({
  page,
}) => {
  const errores: string[] = [];
  page.on("console", (mensaje) => {
    if (mensaje.type() === "error" || mensaje.type() === "warning") {
      errores.push(mensaje.text());
    }
  });
  page.on("pageerror", (error) => errores.push(String(error)));
  // Cuenta los contextos y los osciladores que crea la página, sin quitar el audio de verdad.
  await page.addInitScript(() => {
    const contadores = { contextos: 0, osciladores: 0 };
    (window as unknown as { __audio: RegistroDeAudio }).__audio = contadores;
    const Real = window.AudioContext;
    window.AudioContext = class extends Real {
      constructor(opciones?: AudioContextOptions) {
        super(opciones);
        contadores.contextos += 1;
      }
      createOscillator() {
        contadores.osciladores += 1;
        return super.createOscillator();
      }
    };
  });
  await responderApi(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  const icono = page.getByTestId("sonido");

  // Antes de cualquier tecla o clic: no se toca nada, y el icono dice que está activo.
  await page.goto("/");
  await expect(page.getByRole("list", { name: "Menú" })).toBeVisible();
  await expect(icono).toHaveAttribute("data-sonido", "activo");
  expect((await registro(page)).contextos).toBe(0);

  // La primera tecla que no es V lo arranca, y V lo quita y el navegador lo recuerda.
  await page.keyboard.press("ArrowDown");
  expect((await registro(page)).contextos).toBe(1);
  await expect(icono).toHaveAttribute("data-sonido", "activo");
  await page.keyboard.press("v");
  await expect(icono).toHaveAttribute("data-sonido", "silenciado");
  expect(await page.evaluate(() => localStorage.getItem("recreativa.sonido"))).toBe("silenciado");

  // Al volver a abrir la web sigue quitado y sin arrancar; un clic lo arranca.
  await page.reload();
  await expect(icono).toHaveAttribute("data-sonido", "silenciado");
  expect((await registro(page)).contextos).toBe(0);
  await page.mouse.click(5, 5);
  expect((await registro(page)).contextos).toBe(1);
  await expect(icono).toHaveAttribute("data-sonido", "silenciado");

  // Con el aviso de ventana pequeña no responde ninguna tecla ni clic: ni arranca ni cambia con V.
  await page.reload();
  await page.setViewportSize({ width: 600, height: 500 });
  await expect(page.getByRole("alert")).toHaveText("Agranda la ventana");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("v");
  await page.mouse.click(5, 5);
  expect((await registro(page)).contextos).toBe(0);
  await expect(icono).toHaveAttribute("data-sonido", "silenciado");
  expect(await page.evaluate(() => localStorage.getItem("recreativa.sonido"))).toBe("silenciado");

  // Agrandada la ventana, V devuelve el sonido (y lo arranca).
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.keyboard.press("v");
  await expect(icono).toHaveAttribute("data-sonido", "activo");
  expect((await registro(page)).contextos).toBe(1);

  // En una partida, un suceso toca su efecto: el disparo de Marcianos.
  await page.goto("/juego/marcianos");
  await expect(page.getByTestId("partida")).toHaveAttribute("data-estado", "en-marcha");
  expect((await registro(page)).osciladores).toBe(0);
  await page.keyboard.press(" ");
  await expect.poll(async () => (await registro(page)).osciladores).toBeGreaterThan(0);

  // Nada de lo anterior dio un error ni un aviso en la consola.
  expect(errores).toEqual([]);

  // La web construida no lleva ficheros de audio.
  const construida = join(process.cwd(), "web", "dist", "client");
  const audios = readdirSync(construida, { recursive: true, withFileTypes: true })
    .filter((entrada) => entrada.isFile())
    .filter((entrada) => EXTENSIONES_DE_AUDIO.has(extname(entrada.name).toLowerCase()))
    .map((entrada) => join(entrada.parentPath, entrada.name));
  expect(audios).toEqual([]);
});
