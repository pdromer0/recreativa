import type { JuegoDelCatalogo } from "./catalogo";
import { formatearMarca, TEXTO_SIN_MARCA, textoDeRecord } from "./marcas";
import type { VentanaDeFin } from "./motor";
import type { Juego } from "./reglas/juego";

/** La ventana de fin: el título según se haya ganado o no. */
export const TEXTO_GANADA = "Partida ganada";
export const TEXTO_FIN = "Fin de la partida";
export const TEXTO_FIN_TECLAS = "R: otra partida · Esc: menú";

/** Lo que dice la ventana de fin según su estado, o `null` mientras guarda o si no hay nada. */
function textoDeLaVentana(ventana: VentanaDeFin): string | null {
  switch (ventana.tipo) {
    case "con-puesto":
      return textoDeRecord(ventana.puesto);
    case "no-guardada":
      return ventana.mensaje;
    case "guardando":
    case "sin-puesto":
      return null;
  }
}

/**
 * La ventana de fin de la partida terminada («Fin de partida y récords» de hito-2.md): el título,
 * la marca con su formato (o «Sin marca»), el récord o el aviso, y las teclas. En el juego que lo
 * pide (Desminado) va al lado del tablero, sin taparlo.
 */
export function VentanaFin({
  entrada,
  juego,
  ventana,
}: {
  entrada: JuegoDelCatalogo;
  juego: Juego;
  ventana: VentanaDeFin;
}) {
  const titulo = juego.ganado ? TEXTO_GANADA : TEXTO_FIN;
  const marca =
    juego.marca === null ? TEXTO_SIN_MARCA : formatearMarca(juego.marca, entrada.formato);
  const resultado = textoDeLaVentana(ventana);
  return (
    <div
      className={entrada.finAlLado ? "partida-aviso partida-fin-lado" : "partida-aviso"}
      role="dialog"
      aria-label={titulo}
    >
      <h2>{titulo}</h2>
      <p className="partida-fin-marca">{marca}</p>
      {resultado !== null && <p className="partida-fin-resultado">{resultado}</p>}
      <p>{TEXTO_FIN_TECLAS}</p>
    </div>
  );
}
