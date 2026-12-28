import { type ChildProcess, spawn } from "node:child_process";
import { mkdtemp, rm, stat } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { type Browser, type BrowserContext, expect, type Page, test } from "@playwright/test";
import { CATALOGO } from "../src/catalogo";
import { formatearFecha, formatearMarca, textoDeRecord } from "../src/marcas";
import { casoContrato } from "../src/pruebas/contrato";
import { PERIODO, Vibora } from "../src/reglas/vibora";
import { captura } from "./captura";

// El recorrido del hito de punta a punta («Recorrido completo» de hito-2.md), en la web construida:
// primero con la API respondida desde contrato/records.json y después contra el back real.
//
// La partida con marca es Víbora con una semilla fija: el test busca, con las mismas reglas, una
// semilla con la que la serpiente, sin pulsar nada, come y después choca. Así la marca no depende del
// ritmo de los fotogramas del navegador. La semilla se fija dando ese valor a la única llamada de la
// web a `crypto.getRandomValues` con un `Uint32Array` de 1 (la primera partida de cada carga).

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "../..");
const VIBORA = CATALOGO[0];
if (VIBORA?.id !== "serpiente") {
  throw new Error("el recorrido espera Víbora como primer juego del catálogo");
}

/** La marca de Víbora sin pulsar nada con esa semilla: la partida, paso a paso, en Node. */
function marcaSinTeclas(semilla: number): number {
  const juego = new Vibora(semilla);
  for (let paso = 0; paso < 10_000 && juego.marca === null; paso++) {
    juego.avanzar(PERIODO);
  }
  return juego.marca ?? 0;
}

/** La primera semilla con la que la serpiente, sin pulsar nada, acaba con marca, y esa marca. */
function semillaConMarca(): { semilla: number; marca: number } {
  for (let semilla = 1; semilla < 10_000; semilla++) {
    const marca = marcaSinTeclas(semilla);
    if (marca > 0) {
      return { semilla, marca };
    }
  }
  throw new Error("ninguna semilla da marca sin teclas");
}

const { semilla: SEMILLA, marca: MARCA } = semillaConMarca();

/** Las peticiones que hace el navegador en un contexto, por su URL. */
function apuntarPeticiones(contexto: BrowserContext): string[] {
  const urls: string[] = [];
  contexto.on("request", (peticion) => {
    urls.push(peticion.url());
  });
  return urls;
}

/** Ninguna petición sale de `127.0.0.1` o `localhost`, por HTTP. */
function comprobarPeticionesLocales(urls: readonly string[]) {
  expect(urls.length).toBeGreaterThan(0);
  const ajenas = urls.filter((texto) => {
    const url = new URL(texto);
    return url.protocol !== "http:" || !["127.0.0.1", "localhost"].includes(url.hostname);
  });
  expect(ajenas, "peticiones fuera de 127.0.0.1 o localhost").toEqual([]);
}

/**
 * Toda llamada a `crypto.getRandomValues` con un `Uint32Array` de 1 da `semilla`; la web solo la hace
 * para la primera partida de cada carga de la página (las siguientes usan la anterior + 1).
 */
async function fijarSemilla(contexto: BrowserContext, semilla: number) {
  await contexto.addInitScript((valor) => {
    const original = crypto.getRandomValues.bind(crypto);
    const fijo = (datos: ArrayBufferView<ArrayBuffer>) => {
      if (datos instanceof Uint32Array && datos.length === 1) {
        datos[0] = valor;
        return datos;
      }
      return original(datos);
    };
    crypto.getRandomValues = fijo as typeof crypto.getRandomValues;
  }, semilla);
}

/**
 * Espera a que la página de juego atienda las teclas. Sus oyentes se ponen en un efecto, después de
 * pintar la partida «en marcha», en el mismo paso que el fondo del lienzo: con el fondo puesto, ya
 * están. Sin esperar, una tecla pulsada justo después puede perderse.
 */
async function esperarTeclasDeLaPartida(page: Page) {
  await expect(page.getByTestId("lienzo")).toHaveCSS("background-image", /url\(/);
}

/** Con el menú recién cargado, `Enter` abre Víbora en marcha: devuelve las teclas pulsadas. */
async function jugarAVibora(page: Page): Promise<number> {
  const opciones = page.getByRole("list", { name: "Menú" }).getByRole("button");
  await expect(opciones.first()).toBeFocused();
  await expect(opciones.first()).toHaveText(VIBORA?.nombre ?? "");
  let teclas = 0;
  await page.keyboard.press("Enter");
  teclas += 1;
  await expect(page).toHaveURL(/\/juego\/serpiente$/);
  await expect(page.getByTestId("partida")).toHaveAttribute("data-estado", "en-marcha");
  return teclas;
}

/** Espera al fin de la partida de Víbora con su marca y el puesto. */
async function comprobarFin(page: Page, puesto: number) {
  const partida = page.getByTestId("partida");
  await expect(partida).toHaveAttribute("data-estado", "terminada", { timeout: 15_000 });
  await expect(partida).toHaveAttribute("data-fin", "con-puesto");
  const ventana = page.getByRole("dialog", { name: "Fin de la partida" });
  await expect(ventana.locator(".partida-fin-marca")).toHaveText(formatearMarca(MARCA, "puntos"));
  await expect(ventana.locator(".partida-fin-resultado")).toHaveText(textoDeRecord(puesto));
}

/** La primera fila de la tabla de Víbora en «Récords». */
function primeraMarcaDeVibora(page: Page) {
  return page.getByRole("table", { name: "Marcas de Víbora" }).getByRole("row").nth(1);
}

test.describe("recorrido con la API de contrato/", () => {
  test("cada juego se pausa, enseña su ayuda y confirma la salida; la marca se ve al acabar y en «Récords»", async ({
    context,
    page,
  }) => {
    const urls = apuntarPeticiones(context);
    await fijarSemilla(context, SEMILLA);

    // El doble de la API, con estado y solo con casos de contrato/: las tablas vacías hasta guardar
    // la marca, y con ella después.
    const antes = casoContrato("records-sin-aviso");
    const guardar = casoContrato("marca-vibora-sin-base");
    const despues = casoContrato("records-vibora-una-marca");
    expect(guardar.peticion.cuerpo).toEqual({ marca: MARCA });
    const cuerpos: unknown[] = [];
    await page.route("**/api/records", (ruta) => {
      const caso = cuerpos.length === 0 ? antes : despues;
      return ruta.fulfill({
        status: caso.respuesta.estado,
        contentType: "application/json",
        body: JSON.stringify(caso.respuesta.cuerpo),
      });
    });
    await page.route("**/api/records/*", (ruta) => {
      const peticion = ruta.request();
      cuerpos.push({
        metodo: peticion.method(),
        ruta: new URL(peticion.url()).pathname,
        cuerpo: peticion.postDataJSON(),
      });
      return ruta.fulfill({
        status: guardar.respuesta.estado,
        contentType: "application/json",
        body: JSON.stringify(guardar.respuesta.cuerpo),
      });
    });

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    expect(MARCA, "la marca de la semilla, calculada con las reglas").toBeGreaterThan(0);
    await captura(page, "menu");

    // Desde el menú, con `Enter`, se juega al primer juego en 3 teclas o menos (aquí, 1).
    const teclas = await jugarAVibora(page);
    expect(teclas).toBeLessThanOrEqual(3);

    // Sin pulsar nada, la serpiente come y choca: la marca entra la primera.
    await comprobarFin(page, (guardar.respuesta.cuerpo as { puesto: number }).puesto);
    expect(cuerpos).toEqual([
      {
        metodo: guardar.peticion.metodo,
        ruta: guardar.peticion.ruta,
        cuerpo: guardar.peticion.cuerpo,
      },
    ]);

    // `Esc` vuelve al menú, y «Récords» (la opción tras los juegos) enseña la marca.
    await page.keyboard.press("Escape");
    const opciones = page.getByRole("list", { name: "Menú" }).getByRole("button");
    await expect(opciones.first()).toBeFocused();
    for (let i = 0; i < CATALOGO.length; i++) {
      await page.keyboard.press("ArrowDown");
    }
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/records$/);
    await expect(page.getByTestId("records")).toHaveAttribute("data-estado", "con-datos");
    const guardada = (despues.respuesta.cuerpo as { juegos: { marcas: { fecha: string }[] }[] })
      .juegos[0]?.marcas[0];
    await expect(primeraMarcaDeVibora(page)).toContainText(formatearMarca(MARCA, "puntos"));
    await expect(primeraMarcaDeVibora(page)).toContainText(formatearFecha(guardada?.fecha ?? ""));

    // Cada juego del catálogo, desde el menú: en marcha, pausa, ayuda, la ayuda se cierra, la
    // confirmación de salir, y `S` al menú.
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
      await esperarTeclasDeLaPartida(page);
      // La pausa enseguida: sin teclas, Víbora acaba en menos de 2 s.
      await page.keyboard.press("p");
      await expect(partida).toHaveAttribute("data-encima", "pausa");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(juego.nombre);
      await page.keyboard.press("?");
      await expect(page.getByRole("dialog", { name: `Ayuda: ${juego.nombre}` })).toBeVisible();
      await page.keyboard.press("?");
      await expect(page.getByRole("dialog", { name: `Ayuda: ${juego.nombre}` })).toHaveCount(0);
      await expect(partida).toHaveAttribute("data-encima", "pausa");
      await page.keyboard.press("Escape");
      await expect(partida).toHaveAttribute("data-encima", "pausa confirmar-salir");
      await page.keyboard.press("s");
      await expect(page).toHaveURL(/\/$/);
      await expect(opciones).toHaveText([...CATALOGO.map((otro) => otro.nombre), "Récords"]);
    }

    // Una captura de cada juego en marcha, aparte: después de la captura no se comprueba nada, así
    // que da igual si Víbora ya ha chocado mientras se hacía.
    for (const [indice, juego] of CATALOGO.entries()) {
      await page.goto("/");
      await expect(opciones.first()).toBeFocused();
      for (let i = 0; i < indice; i++) {
        await page.keyboard.press("ArrowDown");
      }
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("partida")).toHaveAttribute("data-estado", "en-marcha");
      await captura(page, nombreDeCaptura(juego.nombre));
    }

    comprobarPeticionesLocales(urls);
  });
});

/** El nombre de la captura de un juego: su nombre en minúsculas y sin tildes. */
function nombreDeCaptura(nombre: string): string {
  return nombre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Un puerto libre de `127.0.0.1`, que da el sistema. */
function puertoLibre(): Promise<number> {
  return new Promise((resolver, rechazar) => {
    const servidor = createServer();
    servidor.once("error", rechazar);
    servidor.listen(0, "127.0.0.1", () => {
      const direccion = servidor.address();
      servidor.close(() => {
        if (direccion && typeof direccion === "object") {
          resolver(direccion.port);
        } else {
          rechazar(new Error("sin puerto"));
        }
      });
    });
  });
}

/**
 * El back real (`uv run --frozen recreativa-web`), en su grupo de procesos, listo para atender. Lo
 * apunta en `procesos` nada más lanzarlo, para pararlo aunque no llegue a arrancar.
 */
function arrancarBack(
  puerto: number,
  base: string,
  procesos: ChildProcess[],
): Promise<ChildProcess> {
  const proceso = spawn("uv", ["run", "--frozen", "recreativa-web"], {
    cwd: RAIZ,
    detached: true,
    stdio: ["ignore", "pipe", "pipe"],
    env: {
      ...process.env,
      RECREATIVA_PUERTO: String(puerto),
      RECREATIVA_WEB: join(RAIZ, "web/dist/client"),
      RECREATIVA_BD: base,
    },
  });
  procesos.push(proceso);
  let salida = "";
  const listo = `recreativa: http://localhost:${puerto} `;
  return new Promise((resolver, rechazar) => {
    const plazo = setTimeout(() => {
      rechazar(new Error(`el back no arrancó en 60 s:\n${salida}`));
    }, 60_000);
    const leer = (trozo: Buffer) => {
      salida += trozo.toString();
      if (salida.includes(listo)) {
        clearTimeout(plazo);
        resolver(proceso);
      }
    };
    proceso.stdout?.on("data", leer);
    proceso.stderr?.on("data", leer);
    proceso.once("error", (fallo) => {
      clearTimeout(plazo);
      rechazar(fallo);
    });
    proceso.once("exit", (codigo) => {
      clearTimeout(plazo);
      rechazar(new Error(`el back salió con ${codigo} antes de arrancar:\n${salida}`));
    });
  });
}

/** Si el proceso sigue vivo. */
function vivo(proceso: ChildProcess): boolean {
  return proceso.exitCode === null && proceso.signalCode === null;
}

/** Manda la señal a todo el grupo del proceso; si el grupo ya no existe, no hace nada. */
function senalAlGrupo(pid: number, senal: NodeJS.Signals | 0): boolean {
  try {
    process.kill(-pid, senal);
    return true;
  } catch (fallo) {
    if ((fallo as NodeJS.ErrnoException).code === "ESRCH") {
      return false;
    }
    throw fallo;
  }
}

/**
 * Para el back: Ctrl+C (SIGINT) a su grupo y, si en 10 s sigue algo vivo en él, SIGKILL. La señal va
 * al grupo aunque `uv` ya haya salido, por si el servidor de Python siguiera vivo.
 */
async function pararBack(proceso: ChildProcess): Promise<void> {
  const pid = proceso.pid;
  if (pid === undefined) {
    return;
  }
  if (!senalAlGrupo(pid, "SIGINT")) {
    return;
  }
  for (let espera = 0; espera < 100; espera++) {
    // La señal 0 solo pregunta si queda algún proceso en el grupo.
    if (!senalAlGrupo(pid, 0) && !vivo(proceso)) {
      return;
    }
    await new Promise((resolver) => setTimeout(resolver, 100));
  }
  senalAlGrupo(pid, "SIGKILL");
  if (vivo(proceso)) {
    await new Promise((resolver) => proceso.once("exit", resolver));
  }
}

/**
 * Un contexto del navegador que llega además al back de pruebas. Es la excepción a «No amplíes
 * `bypass`» de playwright.config.ts que autoriza Pedro («Decisiones de Pedro», bloque técnico B,
 * P1): solo en este fichero, y solo `127.0.0.1` con el puerto de ese back.
 */
async function contextoDelBack(browser: Browser, puerto: number): Promise<BrowserContext> {
  const proxy = test.info().project.use.proxy;
  if (!proxy) {
    throw new Error("playwright.config.ts no tiene proxy");
  }
  const contexto = await browser.newContext({
    baseURL: `http://127.0.0.1:${puerto}`,
    viewport: { width: 1280, height: 720 },
    proxy: {
      ...proxy,
      bypass: [proxy.bypass, `127.0.0.1:${puerto}`].filter(Boolean).join(","),
    },
  });
  await fijarSemilla(contexto, SEMILLA);
  return contexto;
}

/** El back de pruebas de un test: su puerto, su base temporal y cómo arrancarlo y pararlo. */
interface BackDePruebas {
  readonly puerto: number;
  readonly base: string;
  arrancar(): Promise<ChildProcess>;
  parar(proceso: ChildProcess): Promise<void>;
}

// El back como *fixture*: su final para todo lo que arrancó y borra la carpeta temporal siempre,
// también si el test falla o se pasa de tiempo (Playwright lo corre después del test en todo caso).
const conBack = test.extend<{ back: BackDePruebas }>({
  // biome-ignore lint/correctness/noEmptyPattern: Playwright pide desestructurar las fixtures.
  back: async ({}, usar) => {
    const carpeta = await mkdtemp(join(tmpdir(), "recreativa-recorrido-"));
    const base = join(carpeta, "records.sqlite3");
    const procesos: ChildProcess[] = [];
    try {
      const puerto = await puertoLibre();
      await usar({
        puerto,
        base,
        arrancar: async () => {
          const proceso = await arrancarBack(puerto, base, procesos);
          return proceso;
        },
        parar: pararBack,
      });
    } finally {
      for (const proceso of procesos) {
        await pararBack(proceso);
      }
      await rm(carpeta, { recursive: true, force: true });
    }
  },
});

conBack.describe("recorrido contra el back real", () => {
  conBack.setTimeout(180_000);

  conBack(
    "una marca guardada sigue en «Récords» al parar y volver a arrancar el servidor",
    async ({ browser, back }) => {
      // Primera vez: se juega y se guarda la marca, la primera de una base vacía.
      const primero = await back.arrancar();
      const contexto = await contextoDelBack(browser, back.puerto);
      const urls = apuntarPeticiones(contexto);
      const page = await contexto.newPage();
      await page.goto("/");
      expect(await jugarAVibora(page)).toBeLessThanOrEqual(3);
      await comprobarFin(page, 1);
      await contexto.close();
      // La base es la de la carpeta temporal.
      expect((await stat(back.base)).isFile()).toBe(true);

      await back.parar(primero);
      expect(vivo(primero), "el servidor se ha parado").toBe(false);

      // Segunda vez, con la misma base: la marca sigue en «Récords».
      await back.arrancar();
      const otro = await contextoDelBack(browser, back.puerto);
      const urlsOtro = apuntarPeticiones(otro);
      const records = await otro.newPage();
      await records.goto("/records");
      await expect(records.getByTestId("records")).toHaveAttribute("data-estado", "con-datos");
      await expect(primeraMarcaDeVibora(records)).toContainText(formatearMarca(MARCA, "puntos"));
      await otro.close();
      comprobarPeticionesLocales([...urls, ...urlsOtro]);
    },
  );
});
