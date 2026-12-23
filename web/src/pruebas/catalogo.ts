import type { JuegoDelCatalogo } from "../catalogo";
import { casillaDePrueba, crearJuegoDePrueba, dibujarJuegoDePrueba } from "./juego";

// Un catálogo de prueba de dos juegos, solo para los tests: la web construida no lo lleva. El
// primero ignora la autorrepetición y pide las flechas mantenidas, como Víbora y Marcianos; el
// segundo sustituye `↑` con una tecla propia, como hará Derrumbe, y admite el ratón, como Desminado.

export const CATALOGO_DE_PRUEBA: readonly JuegoDelCatalogo[] = [
  {
    id: "prueba-uno",
    nombre: "Prueba uno",
    sentido: "mayor",
    formato: "puntos",
    teclas: [],
    botones: {},
    crear: crearJuegoDePrueba({ mantenidas: true, raton: false }),
    dibujar: dibujarJuegoDePrueba,
    fondo: "/imagenes/vibora-bosque.png",
    ignoraRepeticion: true,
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
    crear: crearJuegoDePrueba({ mantenidas: false, raton: true }),
    dibujar: dibujarJuegoDePrueba,
    fondo: null,
    ignoraRepeticion: false,
    casillaEn: casillaDePrueba,
    finAlLado: true,
  },
];
