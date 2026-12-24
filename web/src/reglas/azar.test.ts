import { describe, expect, test } from "vitest";
import { crearAzar } from "./azar";

// El generador de las reglas de los juegos (hito-2.md, «Juegos»): depende solo de la semilla.

function serie(semilla: number, cuantos: number): number[] {
  const azar = crearAzar(semilla);
  return Array.from({ length: cuantos }, () => azar());
}

describe("azar: el generador con semilla", () => {
  test("la misma semilla da la misma serie y otra semilla, otra", () => {
    expect(serie(7, 50)).toEqual(serie(7, 50));
    expect(serie(7, 50)).not.toEqual(serie(8, 50));
  });

  test("todos los números están en [0, 1) y no se repiten en una serie corta", () => {
    const numeros = serie(123456, 1000);
    for (const numero of numeros) {
      expect(numero).toBeGreaterThanOrEqual(0);
      expect(numero).toBeLessThan(1);
    }
    expect(new Set(numeros).size).toBe(numeros.length);
  });

  test("la semilla es un entero de 32 bits sin signo: 2^32 + 5 y 5 dan lo mismo", () => {
    expect(serie(2 ** 32 + 5, 10)).toEqual(serie(5, 10));
  });
});
