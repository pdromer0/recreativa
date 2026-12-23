import { useEffect, useSyncExternalStore } from "react";

/** El mínimo de ventana: por debajo, de ancho o de alto, se ve «Agranda la ventana». */
export const ANCHO_MINIMO = 640;
export const ALTO_MINIMO = 540;

export function esVentanaPequena(ancho: number, alto: number): boolean {
  return ancho < ANCHO_MINIMO || alto < ALTO_MINIMO;
}

function suscribir(oyente: () => void): () => void {
  window.addEventListener("resize", oyente);
  return () => window.removeEventListener("resize", oyente);
}

function pequenaAhora(): boolean {
  return esVentanaPequena(window.innerWidth, window.innerHeight);
}

/** Al construir, en Node, no hay ventana: se pinta como grande y se corrige al hidratar. */
function pequenaAlConstruir(): boolean {
  return false;
}

/** Si la ventana está por debajo del mínimo; cambia con `resize`. */
export function useVentanaPequena(): boolean {
  return useSyncExternalStore(suscribir, pequenaAhora, pequenaAlConstruir);
}

/**
 * Las teclas cuyo efecto por defecto actúa sobre la página, lleven o no modificador: pulsar el botón
 * con foco (`Enter`, `Espacio`), mover el foco (`Tab`) o ir atrás y adelante (`Alt+←`, `Alt+→`).
 */
const TECLAS_DE_LA_PAGINA = new Set([
  "Enter",
  " ",
  "Tab",
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
]);

/** Las teclas cuyo efecto por defecto se deja al navegador aunque la ventana sea pequeña. */
function esAtajoDelNavegador(evento: KeyboardEvent): boolean {
  if (/^F\d{1,2}$/.test(evento.key)) {
    return true;
  }
  const conModificador = evento.ctrlKey || evento.metaKey || evento.altKey;
  return conModificador && !TECLAS_DE_LA_PAGINA.has(evento.key);
}

/**
 * Con la ventana pequeña no responde ninguna tecla: todo `keydown` se para en la captura de
 * `window`, antes de llegar a React o a cualquier otro oyente de la página, también con Ctrl, Alt o
 * Meta. Salvo en los atajos del navegador (recargar, cerrar, el zoom…), se quita además su efecto
 * por defecto: `Tab` no mueve el foco, `Enter` o `Espacio` no pulsan un botón (tampoco con Ctrl) y
 * `Alt+←` no vuelve atrás.
 */
export function useBloqueoDeTeclas(): void {
  useEffect(() => {
    const bloquear = (evento: KeyboardEvent) => {
      if (!pequenaAhora()) {
        return;
      }
      evento.stopImmediatePropagation();
      if (!esAtajoDelNavegador(evento)) {
        evento.preventDefault();
      }
    };
    window.addEventListener("keydown", bloquear, { capture: true });
    return () => window.removeEventListener("keydown", bloquear, { capture: true });
  }, []);
}
