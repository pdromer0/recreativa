import { expect, type Page, test } from "@playwright/test";
import { CASILLA, TABLERO } from "../src/dibujo/desminado";
import { casoContrato } from "../src/pruebas/contrato";
import { TECLAS_COMUNES } from "../src/teclas";
import { captura } from "./captura";

// Desminado con el ratón en la web construida, con la API respondida desde contrato/records.json. El
// juego usa una semilla del azar del navegador, así que el test no sabe dónde están las minas: lee del
// lienzo lo que se ve y, para perder, descubre casillas en orden hasta que una es una mina.

const TOLERANCIA = 1;

const FONDO_DESTAPADA: Color = [220, 235, 226];
const BANDERA: Color = [224, 32, 32];
const MINA: Color = [27, 27, 27];
const CASILLA_ROJA: Color = [232, 53, 44];
const NEGRO: Color = [0, 0, 0];

type Color = [number, number, number];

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

/** La caja de un elemento por su `data-testid`. */
async function caja(page: Page, testid: string) {
  const medida = await page.getByTestId(testid).boundingBox();
  if (!medida) {
    throw new Error(`«${testid}» no se ve`);
  }
  return medida;
}

/** El centro de una casilla en la pantalla: el lienzo de 320 × 240 escalado a su caja. */
async function centroDe(page: Page, fila: number, columna: number) {
  const lienzo = await caja(page, "lienzo");
  const escala = lienzo.width / 320;
  return {
    x: lienzo.x + (TABLERO.x + columna * CASILLA + CASILLA / 2) * escala,
    y: lienzo.y + (TABLERO.y + fila * CASILLA + CASILLA / 2) * escala,
  };
}

/** Cuántos píxeles de un rectángulo del lienzo (en píxeles de 320 × 240) tienen ese color. */
async function contar(page: Page, color: Color, x: number, y: number, ancho: number, alto: number) {
  return page.getByTestId("lienzo").evaluate(
    (lienzo, { color, x, y, ancho, alto }) => {
      const contexto = (lienzo as HTMLCanvasElement).getContext("2d");
      if (!contexto) {
        throw new Error("el lienzo no tiene contexto 2D");
      }
      const datos = contexto.getImageData(x, y, ancho, alto).data;
      let encontrados = 0;
      for (let i = 0; i < datos.length; i += 4) {
        if (
          datos[i] === color[0] &&
          datos[i + 1] === color[1] &&
          datos[i + 2] === color[2] &&
          datos[i + 3] === 255
        ) {
          encontrados += 1;
        }
      }
      return encontrados;
    },
    { color, x, y, ancho, alto },
  );
}

/** Cuántos píxeles de una casilla tienen ese color. */
function enCasilla(page: Page, color: Color, fila: number, columna: number) {
  return contar(page, color, TABLERO.x + columna * CASILLA, TABLERO.y + fila * CASILLA, 12, 12);
}

/** Si la casilla está destapada: un píxel de su fondo liso, lejos del recuadro del cursor y del número. */
async function estaDestapada(page: Page, fila: number, columna: number) {
  const x = TABLERO.x + columna * CASILLA + 2;
  const y = TABLERO.y + fila * CASILLA + 3;
  return (await contar(page, FONDO_DESTAPADA, x, y, 1, 1)) === 1;
}

/**
 * Las primeras `cuantas` casillas que el lienzo muestra tapadas, de abajo arriba y de derecha a
 * izquierda (siempre quedan al menos las 40 minas). Se llama sin banderas puestas y con el cursor en
 * una casilla destapada; `estaDestapada` lee un píxel que el recuadro del cursor (2 px) no toca.
 */
async function casillasTapadas(page: Page, cuantas: number) {
  const halladas: [number, number][] = [];
  for (let fila = 15; fila >= 0 && halladas.length < cuantas; fila--) {
    for (let columna = 15; columna >= 0 && halladas.length < cuantas; columna--) {
      if (!(await estaDestapada(page, fila, columna))) {
        halladas.push([fila, columna]);
      }
    }
  }
  return halladas;
}

/** Una huella de todo el tablero: cambia si cambia cualquier píxel. */
function huellaDelTablero(page: Page) {
  return page.getByTestId("lienzo").evaluate(
    (lienzo, { x, y, ancho, alto }) => {
      const contexto = (lienzo as HTMLCanvasElement).getContext("2d");
      if (!contexto) {
        throw new Error("el lienzo no tiene contexto 2D");
      }
      const datos = contexto.getImageData(x, y, ancho, alto).data;
      let huella = 0;
      for (let i = 0; i < datos.length; i++) {
        huella = (huella * 31 + (datos[i] ?? 0) + i) % 2_147_483_647;
      }
      return huella;
    },
    { x: TABLERO.x, y: TABLERO.y, ancho: TABLERO.ancho, alto: TABLERO.alto },
  );
}

/** Un clic en una casilla, con el botón que sea. */
async function pulsarCasilla(
  page: Page,
  fila: number,
  columna: number,
  button: "left" | "right" = "left",
) {
  const { x, y } = await centroDe(page, fila, columna);
  await page.mouse.click(x, y, { button });
}

test("Desminado: el ratón descubre y marca sin menú del navegador, y al perder se ven las minas con la ventana al lado del tablero", async ({
  page,
}) => {
  await responderApi(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/juego/buscaminas");
  const partida = page.getByTestId("partida");
  await expect(partida).toHaveAttribute("data-estado", "en-marcha");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Desminado");
  await page.evaluate(() => document.fonts.ready);

  // Un oyente que se añade después del de la partida ve si ya canceló el menú del navegador.
  await page.evaluate(() => {
    const vistos: boolean[] = [];
    (window as unknown as { menusVistos: boolean[] }).menusVistos = vistos;
    window.addEventListener("contextmenu", (evento) => {
      vistos.push(evento.defaultPrevented);
    });
  });
  const menusVistos = () =>
    page.evaluate(() => (window as unknown as { menusVistos: boolean[] }).menusVistos);

  // Clic derecho: pone la bandera en la casilla pulsada, y otro la quita. Sin menú del navegador.
  expect(await enCasilla(page, BANDERA, 10, 12)).toBe(0);
  await pulsarCasilla(page, 10, 12, "right");
  expect(await enCasilla(page, BANDERA, 10, 12)).toBeGreaterThan(10);
  expect(await enCasilla(page, NEGRO, 10, 12), "el cursor va a la casilla").toBe(44);
  await pulsarCasilla(page, 10, 12, "right");
  expect(await enCasilla(page, BANDERA, 10, 12)).toBe(0);
  expect(await menusVistos()).toEqual([true, true]);
  await expect(partida).toHaveAttribute("data-estado", "en-marcha");

  // Clic izquierdo: descubre la casilla pulsada, y la primera apertura está protegida: la casilla y
  // sus vecinas se abren (no tienen minas, así que la casilla es libre y abre a las 8).
  await pulsarCasilla(page, 3, 4);
  for (let fila = 2; fila <= 4; fila++) {
    for (let columna = 3; columna <= 5; columna++) {
      expect(await estaDestapada(page, fila, columna), `(${fila}, ${columna})`).toBe(true);
    }
  }
  await expect(partida).toHaveAttribute("data-estado", "en-marcha");
  expect(await enCasilla(page, NEGRO, 3, 4), "el cursor va a la casilla").toBe(44);

  // Un clic fuera del tablero (la banda del marcador, la derecha, el pie) no hace nada; el derecho
  // tampoco abre el menú.
  const antes = await huellaDelTablero(page);
  const lienzo = await caja(page, "lienzo");
  const escala = lienzo.width / 320;
  for (const [x, y] of [
    [100, 12],
    [250, 100],
    [100, 233],
  ] as const) {
    for (const button of ["left", "right"] as const) {
      await page.mouse.click(lienzo.x + x * escala, lienzo.y + y * escala, { button });
    }
  }
  expect(await huellaDelTablero(page)).toBe(antes);
  expect((await menusVistos()).at(-1)).toBe(true);
  expect(await menusVistos()).toHaveLength(5);
  await expect(partida).toHaveAttribute("data-estado", "en-marcha");

  // Dos banderas y una captura de la partida en marcha. La cascada de la primera apertura es de
  // tamaño imprevisible (la semilla es del navegador), así que las banderas van en casillas que el
  // lienzo muestra tapadas: siempre quedan las 40 minas.
  const paraBanderas = await casillasTapadas(page, 2);
  expect(paraBanderas, "casillas tapadas para las banderas").toHaveLength(2);
  for (const [fila, columna] of paraBanderas) {
    await pulsarCasilla(page, fila, columna, "right");
    expect(await enCasilla(page, BANDERA, fila, columna), `(${fila}, ${columna})`).toBeGreaterThan(
      10,
    );
  }
  await captura(page, "desminado");

  // Para perder: descubrir en orden hasta pisar una mina (la primera de arriba abajo que quede).
  // Ganar antes exigiría abrir en cascada todas las casillas sin mina que quedan tras la primera mina
  // sin bandera: no pasa con 40 minas al azar, y si pasara el test fallaría en `data-fin`, no en falso.
  buscar: for (let fila = 0; fila < 16; fila++) {
    for (let columna = 0; columna < 16; columna++) {
      if ((await partida.getAttribute("data-estado")) === "terminada") {
        break buscar;
      }
      await pulsarCasilla(page, fila, columna);
    }
  }
  await expect(partida).toHaveAttribute("data-estado", "terminada");
  await expect(partida).toHaveAttribute("data-fin", "sin-puesto");

  // La ventana de fin está al lado del tablero, dentro de la pantalla y sin tapar ninguna casilla.
  const ventana = page.getByRole("dialog", { name: "Fin de la partida" });
  await expect(ventana).toBeVisible();
  const medida = await ventana.boundingBox();
  const capa = await caja(page, "capa");
  if (!medida) {
    throw new Error("la ventana de fin no se ve");
  }
  const derechaDelTablero = lienzo.x + (TABLERO.x + TABLERO.ancho) * escala;
  expect(medida.x).toBeGreaterThanOrEqual(derechaDelTablero - TOLERANCIA);
  expect(medida.x + medida.width).toBeLessThanOrEqual(capa.x + capa.width + TOLERANCIA);
  expect(medida.y).toBeGreaterThanOrEqual(capa.y - TOLERANCIA);
  expect(medida.y + medida.height).toBeLessThanOrEqual(capa.y + capa.height + TOLERANCIA);
  const tapadas = await page.evaluate(
    ({ x0, y0, lado, casillas }) => {
      let cuantas = 0;
      for (let fila = 0; fila < casillas; fila++) {
        for (let columna = 0; columna < casillas; columna++) {
          const arriba = document.elementFromPoint(
            x0 + (columna + 0.5) * lado,
            y0 + (fila + 0.5) * lado,
          );
          cuantas += arriba?.closest('[role="dialog"]') ? 1 : 0;
        }
      }
      return cuantas;
    },
    {
      x0: lienzo.x + TABLERO.x * escala,
      y0: lienzo.y + TABLERO.y * escala,
      lado: CASILLA * escala,
      casillas: 16,
    },
  );
  expect(tapadas, "casillas bajo la ventana de fin").toBe(0);

  // Se ven las 40 minas (cada una con unos 60 píxeles oscuros) y la pisada, sobre casilla roja.
  expect(
    await contar(page, MINA, TABLERO.x, TABLERO.y, TABLERO.ancho, TABLERO.alto),
  ).toBeGreaterThan(40 * 40);
  expect(
    await contar(page, CASILLA_ROJA, TABLERO.x, TABLERO.y, TABLERO.ancho, TABLERO.alto),
  ).toBeGreaterThan(8);
  await captura(page, "desminado-fin");

  // Terminada la partida, un clic no cambia nada, y el clic derecho sigue sin abrir el menú.
  const fin = await huellaDelTablero(page);
  const menus = (await menusVistos()).length;
  await pulsarCasilla(page, 5, 5);
  await pulsarCasilla(page, 5, 5, "right");
  await pulsarCasilla(page, 15, 15, "right");
  expect(await huellaDelTablero(page)).toBe(fin);
  expect((await menusVistos()).slice(menus)).toEqual([true, true]);

  // `R` empieza otra partida, y la ayuda dice el ratón en una línea cada tecla, dentro de la pantalla.
  await page.keyboard.press("r");
  await expect(partida).toHaveAttribute("data-estado", "en-marcha");
  await page.keyboard.press("?");
  const ayuda = page.getByRole("dialog", { name: "Ayuda: Desminado" });
  await expect(ayuda).toBeVisible();
  await expect(ayuda).toContainText("Descubrir o clic izquierdo");
  await expect(ayuda).toContainText("Bandera o clic derecho");
  const elementos = await ayuda.locator(".ayuda-fila, .ayuda-pie").all();
  // Las filas comunes (las de `TECLAS_COMUNES` que Desminado no sustituye, agrupadas por descripción),
  // las 2 propias y el pie.
  const filasComunes = new Set(TECLAS_COMUNES.map((comun) => comun.descripcion)).size;
  expect(elementos).toHaveLength(filasComunes + 2 + 1);
  for (const [i, elemento] of elementos.entries()) {
    const m = await elemento.boundingBox();
    if (!m) {
      throw new Error(`el elemento ${i} de la ayuda no se ve`);
    }
    expect(m.x, `elemento ${i}`).toBeGreaterThanOrEqual(capa.x - TOLERANCIA);
    expect(m.x + m.width, `elemento ${i}`).toBeLessThanOrEqual(capa.x + capa.width + TOLERANCIA);
    expect(m.y, `elemento ${i}`).toBeGreaterThanOrEqual(capa.y - TOLERANCIA);
    expect(m.y + m.height, `elemento ${i}`).toBeLessThanOrEqual(capa.y + capa.height + TOLERANCIA);
  }
  const descripciones = await ayuda.locator("dd").evaluateAll((els) =>
    els.map((el) => ({
      alto: el.getBoundingClientRect().height,
      linea: Number.parseFloat(getComputedStyle(el).lineHeight),
    })),
  );
  for (const { alto, linea } of descripciones) {
    expect(alto, "cada descripción cabe en una línea").toBeLessThanOrEqual(linea + TOLERANCIA);
  }
  // La última fila de la ayuda no toca la línea de teclas de la partida.
  const ultima = await ayuda.locator(".ayuda-pie").boundingBox();
  const teclas = await page.locator(".partida-teclas").boundingBox();
  if (!ultima || !teclas) {
    throw new Error("la ayuda o la línea de teclas no se ven");
  }
  expect(ultima.y + ultima.height).toBeLessThanOrEqual(teclas.y + TOLERANCIA);
});
