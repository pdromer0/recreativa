import type { JuegoDelCatalogo } from "../catalogo";

// Un catálogo de prueba de dos juegos, solo para los tests: la web construida no lo lleva. El segundo
// sustituye `↑` con una tecla propia, como hará Derrumbe.

export const CATALOGO_DE_PRUEBA: readonly JuegoDelCatalogo[] = [
  {
    id: "prueba-uno",
    nombre: "Prueba uno",
    sentido: "mayor",
    formato: "puntos",
    teclas: [],
    botones: {},
  },
  {
    id: "prueba-dos",
    nombre: "Prueba dos",
    sentido: "menor",
    formato: "decimas",
    teclas: [
      { tecla: "ArrowUp", nombre: "↑", accion: "girar", descripcion: "Girar la pieza" },
      { tecla: " ", nombre: "Espacio", accion: "soltar", descripcion: "Dejar caer la pieza" },
    ],
    botones: { rojo: "girar", amarillo: "soltar" },
  },
];
