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

/** Las teclas que se dejan al navegador aunque la ventana sea pequeña: sus atajos. */
function esAtajoDelNavegador(evento: KeyboardEvent): boolean {
  return evento.ctrlKey || evento.metaKey || evento.altKey || /^F\d{1,2}$/.test(evento.key);
}

/**
 * Con la ventana pequeña no responde ninguna tecla: un `keydown` se para en la captura de `window`,
 * antes de llegar a React o a cualquier otro oyente, y sin su efecto por defecto (`Tab` no mueve el
 * foco y `Enter` o `Espacio` no pulsan un botón). Los atajos del navegador siguen funcionando.
 */
export function useBloqueoDeTeclas(): void {
  useEffect(() => {
    const bloquear = (evento: KeyboardEvent) => {
      if (!pequenaAhora() || esAtajoDelNavegador(evento)) {
        return;
      }
      evento.stopImmediatePropagation();
      evento.preventDefault();
    };
    window.addEventListener("keydown", bloquear, { capture: true });
    return () => window.removeEventListener("keydown", bloquear, { capture: true });
  }, []);
}
