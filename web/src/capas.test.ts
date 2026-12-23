import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";

// Las reglas de los juegos (web/src/reglas/) son TypeScript puro: no importan React, React Router
// ni nada del navegador, ni usan sus objetos globales («Pruebas» de hito-2.md). El test recorre la
// carpeta entera, con sus subcarpetas, así que cubre también los juegos que se añadan después.

const CARPETA = join(dirname(fileURLToPath(import.meta.url)), "reglas");

/**
 * Los objetos globales que las reglas no pueden usar: los del navegador (la ventana y el documento,
 * el almacenamiento, los fotogramas, la red y Web Audio, y `globalThis` y `self`, con los que se
 * llega a ellos) y los del reloj y el azar, porque las reglas reciben el tiempo y la semilla
 * («Arquitectura» de docs/diseno.md).
 *
 * La búsqueda es por nombre, sin saber a qué se refiere cada uno: una variable o una clave propias
 * que se llamen igual (`const history = …`, `{ self: … }`) también fallan. Es a propósito: se
 * equivoca hacia el lado seguro y basta con cambiarles el nombre.
 */
const GLOBALES = [
  "window",
  "document",
  "navigator",
  "localStorage",
  "sessionStorage",
  "indexedDB",
  "location",
  "history",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "fetch",
  "XMLHttpRequest",
  "AudioContext",
  "webkitAudioContext",
  "OfflineAudioContext",
  "AudioNode",
  "OscillatorNode",
  "GainNode",
  "Audio",
  "globalThis",
  "self",
  "performance",
  "Date",
  "crypto",
  "setTimeout",
  "setInterval",
];

const PATRON_GLOBAL = new RegExp(
  `(?<![\\w$.])(${GLOBALES.join("|")}|Math\\s*\\.\\s*random)(?![\\w$])`,
  "g",
);

/** Las formas de importar algo: `import … from`, `export … from`, `import()` y `require()`. */
const IMPORTACIONES = [
  /\bimport\s+(?:type\s+)?[^'"`;]*?\bfrom\s*["']([^"']+)["']/g,
  /\bimport\s*["']([^"']+)["']/g,
  /\bexport\s+(?:type\s+)?[^'"`;]*?\bfrom\s*["']([^"']+)["']/g,
  /\bimport\s*\(\s*["']([^"']+)["']/g,
  /\brequire\s*\(\s*["']([^"']+)["']/g,
];

/** Las palabras tras las que una `/` abre una expresión regular, no una división. */
const ANTES_DE_EXPRESION = new Set([
  "return",
  "typeof",
  "case",
  "do",
  "else",
  "in",
  "of",
  "new",
  "delete",
  "void",
  "throw",
  "instanceof",
  "yield",
  "await",
]);

/**
 * Si una `/` (que no abre un comentario) abre una expresión regular, según lo que va antes: nada, un
 * operador o una puntuación que pide un valor, o una de `ANTES_DE_EXPRESION` (que no sea una
 * propiedad, como `obj.in`). Tras un nombre, un número, `++`, `--`, `)`, `]` o `}`, es una división.
 * Si se equivoca, `separar` se protege: una expresión o un texto que no cierran en su línea no lo son.
 */
function empiezaExpresionRegular(anterior: string): boolean {
  const recortado = anterior.trimEnd();
  const ultimo = recortado.at(-1);
  if (recortado.endsWith("++") || recortado.endsWith("--")) {
    return false;
  }
  if (ultimo === undefined || "(,=:[!&|?{;+-*%<>~^".includes(ultimo)) {
    return true;
  }
  const [palabra, antes] = partirPalabra(recortado);
  return antes !== "." && ANTES_DE_EXPRESION.has(palabra);
}

/** La palabra del final de `texto` y el carácter que va antes de ella (sin blancos). */
function partirPalabra(texto: string): [string, string | undefined] {
  const palabra = /[\w$]+$/.exec(texto)?.[0] ?? "";
  return [
    palabra,
    texto
      .slice(0, texto.length - palabra.length)
      .trimEnd()
      .at(-1),
  ];
}

/**
 * Dónde acaba la expresión regular literal que empieza en `inicio` (tras sus banderas): en la `/` sin
 * escapar fuera de `[…]`. `null` si no cierra en su línea: entonces no era una expresión.
 */
function finDeExpresion(fuente: string, inicio: number): number | null {
  let fin = inicio + 1;
  let enClase = false;
  while (fin < fuente.length && fuente[fin] !== "\n") {
    const actual = fuente[fin];
    if (actual === "\\") {
      fin += fuente[fin + 1] === "\n" ? 1 : 2;
      continue;
    }
    if (actual === "[") {
      enClase = true;
    } else if (actual === "]") {
      enClase = false;
    } else if (actual === "/" && !enClase) {
      fin += 1;
      while (fin < fuente.length && /[a-z]/i.test(fuente[fin] ?? "")) {
        fin += 1;
      }
      return fin;
    }
    fin += 1;
  }
  return null;
}

/**
 * Dónde acaba el texto entre comillas que empieza en `inicio` (tras su comilla de cierre). `null` si
 * no cierra en su línea (una barra al final de la línea la continúa): entonces no era un texto.
 */
function finDeTexto(fuente: string, inicio: number): number | null {
  const comilla = fuente[inicio];
  let fin = inicio + 1;
  while (fin < fuente.length && fuente[fin] !== "\n") {
    if (fuente[fin] === "\\") {
      fin += 2;
    } else if (fuente[fin] === comilla) {
      return fin + 1;
    } else {
      fin += 1;
    }
  }
  return null;
}

/**
 * El código sin comentarios: `conTextos` deja los textos entre comillas (para leer las
 * importaciones) y `sinTextos` los quita también (para buscar los objetos globales). Dentro de una
 * plantilla, lo que va en `${…}` es código.
 */
function separar(fuente: string): { conTextos: string; sinTextos: string } {
  let conTextos = "";
  let sinTextos = "";
  /** Las llaves abiertas dentro de cada `${` de las plantillas en curso. */
  const plantillas: number[] = [];
  let i = 0;
  const codigo = (texto: string) => {
    conTextos += texto;
    sinTextos += texto;
  };
  const texto = (trozo: string) => {
    conTextos += trozo;
    sinTextos += trozo.replace(/[^\n]/g, " ");
  };
  const comentario = (trozo: string) => {
    const blanco = trozo.replace(/[^\n]/g, " ");
    conTextos += blanco;
    sinTextos += blanco;
  };
  /** Lee el resto de una plantilla desde `i` (tras la comilla o tras la `}` de un `${…}`). */
  const leerPlantilla = () => {
    const inicio = i;
    while (i < fuente.length) {
      const caracter = fuente[i];
      if (caracter === "\\") {
        i += 2;
      } else if (caracter === "`") {
        i += 1;
        texto(fuente.slice(inicio, i));
        return;
      } else if (caracter === "$" && fuente[i + 1] === "{") {
        texto(fuente.slice(inicio, i));
        codigo("${");
        i += 2;
        plantillas.push(0);
        return;
      } else {
        i += 1;
      }
    }
    texto(fuente.slice(inicio));
  };
  while (i < fuente.length) {
    const caracter = fuente[i] ?? "";
    const siguiente = fuente[i + 1];
    if (caracter === "/" && siguiente === "/") {
      const fin = fuente.indexOf("\n", i);
      const hasta = fin === -1 ? fuente.length : fin;
      comentario(fuente.slice(i, hasta));
      i = hasta;
    } else if (caracter === "/" && siguiente === "*") {
      const fin = fuente.indexOf("*/", i + 2);
      const hasta = fin === -1 ? fuente.length : fin + 2;
      comentario(fuente.slice(i, hasta));
      i = hasta;
    } else if (caracter === "/" && empiezaExpresionRegular(conTextos)) {
      // Una expresión regular literal: su contenido no es código ni un texto entre comillas (una
      // comilla dentro no abre un texto). Si no cierra en su línea, la `/` es código.
      const fin = finDeExpresion(fuente, i);
      if (fin === null) {
        codigo(caracter);
        i += 1;
      } else {
        comentario(fuente.slice(i, fin));
        i = fin;
      }
    } else if (caracter === '"' || caracter === "'") {
      // Un texto entre comillas; si no cierra en su línea, la comilla es código (lo de después se
      // sigue mirando).
      const fin = finDeTexto(fuente, i);
      if (fin === null) {
        codigo(caracter);
        i += 1;
      } else {
        texto(fuente.slice(i, fin));
        i = fin;
      }
    } else if (caracter === "`") {
      texto("`");
      i += 1;
      leerPlantilla();
    } else if (plantillas.length > 0 && caracter === "{") {
      plantillas[plantillas.length - 1] = (plantillas.at(-1) ?? 0) + 1;
      codigo(caracter);
      i += 1;
    } else if (plantillas.length > 0 && caracter === "}") {
      const abiertas = plantillas.at(-1) ?? 0;
      if (abiertas === 0) {
        plantillas.pop();
        texto("}");
        i += 1;
        leerPlantilla();
      } else {
        plantillas[plantillas.length - 1] = abiertas - 1;
        codigo(caracter);
        i += 1;
      }
    } else {
      codigo(caracter);
      i += 1;
    }
  }
  return { conTextos, sinTextos };
}

/** Si una importación vale en un fichero de las reglas: solo de la propia carpeta (y `vitest` en sus tests). */
function importacionValida(ruta: string, especificador: string): boolean {
  if (especificador.startsWith("./") || especificador.startsWith("../")) {
    const destino = resolve(dirname(ruta), especificador);
    const dentro = relative(CARPETA, destino);
    return dentro !== ".." && !dentro.startsWith(`..${sep}`) && !isAbsolute(dentro);
  }
  return /\.test\.[cm]?[jt]s$/.test(ruta) && especificador === "vitest";
}

/** Lo que incumple un fichero de las reglas (vacío si nada). `ruta` es absoluta. */
function problemas(ruta: string, fuente: string): string[] {
  const encontrados: string[] = [];
  if (/\.[jt]sx$/.test(ruta)) {
    encontrados.push("es JSX, que necesita React");
  }
  const { conTextos, sinTextos } = separar(fuente);
  for (const patron of IMPORTACIONES) {
    for (const [, especificador = ""] of conTextos.matchAll(patron)) {
      if (!importacionValida(ruta, especificador)) {
        encontrados.push(`importa «${especificador}»`);
      }
    }
  }
  for (const [, global] of sinTextos.matchAll(PATRON_GLOBAL)) {
    encontrados.push(`usa «${global}»`);
  }
  return encontrados;
}

/** Todos los ficheros de una carpeta y sus subcarpetas, con su ruta absoluta. */
function ficheros(carpeta: string): string[] {
  return readdirSync(carpeta, { withFileTypes: true }).flatMap((entrada) => {
    const ruta = join(carpeta, entrada.name);
    return entrada.isDirectory() ? ficheros(ruta) : [ruta];
  });
}

describe("las reglas de los juegos", () => {
  test("ningún fichero de la carpeta importa React, React Router ni el navegador, ni usa sus globales", () => {
    const todos = ficheros(CARPETA);
    expect(todos.map((ruta) => relative(CARPETA, ruta))).toContain("juego.ts");
    const malos = todos
      .map(
        (ruta) => [relative(CARPETA, ruta), problemas(ruta, readFileSync(ruta, "utf-8"))] as const,
      )
      .filter(([, encontrados]) => encontrados.length > 0);
    expect(malos).toEqual([]);
  });

  test("el recorrido entra en las subcarpetas", () => {
    const raiz = mkdtempSync(join(tmpdir(), "capas-"));
    try {
      mkdirSync(join(raiz, "uno", "dos"), { recursive: true });
      writeFileSync(join(raiz, "uno", "dos", "hondo.ts"), "");
      writeFileSync(join(raiz, "arriba.ts"), "");
      expect(
        ficheros(raiz)
          .map((ruta) => relative(raiz, ruta))
          .sort(),
      ).toEqual(["arriba.ts", join("uno", "dos", "hondo.ts")]);
    } finally {
      rmSync(raiz, { recursive: true, force: true });
    }
  });
});

describe("la comprobación de capas", () => {
  const RUTA = join(CARPETA, "otro", "juego.ts");

  test.each([
    ['import { useState } from "react";', "importa «react»"],
    ["import type { Route } from 'react-router';", "importa «react-router»"],
    ['import { createRoot } from "react-dom/client";', "importa «react-dom/client»"],
    ['import "@react-router/dev/routes";', "importa «@react-router/dev/routes»"],
    ['export { CATALOGO } from "../../catalogo";', "importa «../../catalogo»"],
    ['import { useMueble } from "../../mueble";', "importa «../../mueble»"],
    ['const m = await import("react");', "importa «react»"],
    ['const m = require("react-dom");', "importa «react-dom»"],
    ['import { expect } from "vitest";', "importa «vitest»"],
    ["window.addEventListener('keydown', f);", "usa «window»"],
    ["const titulo = document.title;", "usa «document»"],
    ["navigator.vibrate(10);", "usa «navigator»"],
    ['localStorage.getItem("x");', "usa «localStorage»"],
    ["requestAnimationFrame(paso);", "usa «requestAnimationFrame»"],
    ["const audio = new AudioContext();", "usa «AudioContext»"],
    ["const ruido = new OscillatorNode(c);", "usa «OscillatorNode»"],
    ["const w = globalThis.window;", "usa «globalThis»"],
    ["const azar = Math.random();", "usa «Math.random»"],
    ["const ahora = performance.now();", "usa «performance»"],
    ["const hoy = Date.now();", "usa «Date»"],
    ["const semilla = crypto.getRandomValues(a);", "usa «crypto»"],
    ["setTimeout(paso, 100);", "usa «setTimeout»"],
    // biome-ignore lint/suspicious/noTemplateCurlyInString: es código de ejemplo con una plantilla.
    ["const plantilla = `${window.innerWidth} px`;", "usa «window»"],
    // biome-ignore lint/suspicious/noTemplateCurlyInString: es código de ejemplo con una plantilla.
    ["const anidada = `${`${document.title}`}`;", "usa «document»"],
    ['const comilla = /"/; window.alert(1);', "usa «window»"],
    ["const comillas = /['`]/g.test(x) ? document : 0;", "usa «document»"],
    ["const clase = /[/]'/; navigator.vibrate(1);", "usa «navigator»"],
    ["if (x) return /'/; localStorage.clear();", "usa «localStorage»"],
    ["const escala = ancho / window.devicePixelRatio / 2;", "usa «window»"],
    ["const y = vidas++ / 2; window.alert(1); const z = 1 / 2;", "usa «window»"],
    ["const y = vidas-- / 2; window.alert(1); const z = 1 / 2;", "usa «window»"],
    ["const z = obj.in / window.devicePixelRatio / 2;", "usa «window»"],
    ["let of = 3; const r = of / window.devicePixelRatio;", "usa «window»"],
    ["const r = /abc\\\nwindow.alert(1); /x/;", "usa «window»"],
    ["if (x) /'/.test(s); window.alert(1);", "usa «window»"],
    ["const otra = (alto) / document.body.clientHeight / 2;", "usa «document»"],
  ])("detecta %s", (fuente, problema) => {
    expect(problemas(RUTA, fuente)).toContain(problema);
  });

  test("detecta un fichero con JSX", () => {
    expect(problemas(join(CARPETA, "dibujo.tsx"), "export const x = 1;")).toEqual([
      "es JSX, que necesita React",
    ]);
  });

  test.each([
    "// Sin window ni document: solo un comentario.",
    "/* requestAnimationFrame, en un comentario de bloque */",
    'const texto = "window y document";',
    // biome-ignore lint/suspicious/noTemplateCurlyInString: es código de ejemplo con una plantilla.
    "const plantilla = `navigator ${1 + 2} localStorage`;",
    "const ventana = { ancho: 320 }; ventana.ancho += 1;",
    "estado.window = 3; const documento = estado.document;",
    "const suelo = Math.floor(x / 8); const fecha = estado.Date;",
    "const patron = /window|document\\/self/gi;",
    "const clase = /[/window]/u.test(x);",
    'import type { Juego } from "../juego";',
    'import { avanzar } from "./paso";',
    'export * from "./tablero";',
  ])("deja pasar %s", (fuente) => {
    expect(problemas(RUTA, fuente)).toEqual([]);
  });

  test("en un test de las reglas deja pasar vitest", () => {
    expect(problemas(join(CARPETA, "vibora.test.ts"), 'import { test } from "vitest";')).toEqual(
      [],
    );
  });

  test("una importación que sale de la carpeta y vuelve a entrar sigue dentro", () => {
    expect(problemas(join(CARPETA, "juego.ts"), 'import { x } from "../reglas/otro";')).toEqual([]);
    expect(problemas(join(CARPETA, "juego.ts"), 'import { x } from "../reglas";')).toEqual([]);
    expect(problemas(join(CARPETA, "juego.ts"), 'import { x } from "../reglas-otras/x";')).toEqual([
      "importa «../reglas-otras/x»",
    ]);
  });
});
