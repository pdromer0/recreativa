import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { textoDelAviso, useAlmacenAviso, useEstadoAviso } from "../aviso";
import { Ayuda } from "../ayuda";
import { type JuegoDelCatalogo, useCatalogo } from "../catalogo";
import { esVentanaPequena } from "../ventana";

export const TEXTO_RECORDS = "Récords";

/** Una opción del menú: un juego del catálogo o «Récords». */
type Opcion =
  { readonly tipo: "juego"; readonly juego: JuegoDelCatalogo } | { readonly tipo: "records" };

/** Las teclas que se quedan sin efecto con la ayuda abierta (no mueven el foco ni pulsan nada). */
const TECLAS_DEL_MENU = new Set(["ArrowUp", "ArrowDown", "Enter", "Tab", " "]);

/**
 * El menú: los juegos del catálogo, en su orden, y «Récords», con el primero señalado. La señal y el
 * foco van juntos: `↑` y `↓` mueven los dos y se paran en los extremos; `Tab` y `Mayús+Tab` mueven
 * el foco y la señal le sigue. `Enter` elige y `?` abre la ayuda del juego señalado.
 */
export default function Menu() {
  const catalogo = useCatalogo();
  const navegar = useNavigate();
  const almacen = useAlmacenAviso();
  const aviso = textoDelAviso(useEstadoAviso(almacen));
  const opciones: Opcion[] = [
    ...catalogo.map((juego) => ({ tipo: "juego" as const, juego })),
    { tipo: "records" },
  ];
  const [senalada, setSenalada] = useState(0);
  const [ayuda, setAyuda] = useState<JuegoDelCatalogo | null>(null);
  const botones = useRef<(HTMLButtonElement | null)[]>([]);

  // Abrir el menú pide los datos del aviso (salvo si ya se están pidiendo).
  useEffect(() => {
    almacen.despachar({ tipo: "abrir" });
  }, [almacen]);

  // Al abrir, el foco va a la opción señalada.
  useEffect(() => {
    botones.current[0]?.focus();
  }, []);

  const elegir = (opcion: Opcion) => {
    navegar(opcion.tipo === "juego" ? `/juego/${opcion.juego.id}` : "/records");
  };

  const senalar = (indice: number) => {
    setSenalada(indice);
    botones.current[indice]?.focus();
  };

  // Lo último que hace falta al pulsar una tecla, sin volver a suscribirse en cada pintado.
  const actual = useRef({ opciones, senalada, ayuda, elegir, senalar });
  actual.current = { opciones, senalada, ayuda, elegir, senalar };

  useEffect(() => {
    const pulsar = (evento: KeyboardEvent) => {
      const { opciones, senalada, ayuda, elegir, senalar } = actual.current;
      // Con Ctrl, Alt o Meta es un atajo del navegador, no una tecla del menú.
      if (evento.ctrlKey || evento.altKey || evento.metaKey) {
        return;
      }
      if (ayuda) {
        if (evento.key === "?" || evento.key === "Escape") {
          evento.preventDefault();
          setAyuda(null);
        } else if (TECLAS_DEL_MENU.has(evento.key)) {
          evento.preventDefault();
        }
        return;
      }
      const opcion = opciones[senalada];
      switch (evento.key) {
        case "ArrowUp":
          evento.preventDefault();
          senalar(Math.max(0, senalada - 1));
          break;
        case "ArrowDown":
          evento.preventDefault();
          senalar(Math.min(opciones.length - 1, senalada + 1));
          break;
        case "Enter":
          evento.preventDefault();
          // Mantener Enter elige una sola vez: la autorrepetición no cuenta.
          if (opcion && !evento.repeat) {
            elegir(opcion);
          }
          break;
        case "?":
          evento.preventDefault();
          if (opcion?.tipo === "juego") {
            setAyuda(opcion.juego);
          }
          break;
      }
    };
    window.addEventListener("keydown", pulsar);
    return () => window.removeEventListener("keydown", pulsar);
  }, []);

  return (
    <div className="menu">
      <ul className="menu-opciones" aria-label="Menú">
        {opciones.map((opcion, indice) => (
          <li key={opcion.tipo === "juego" ? opcion.juego.id : "records"}>
            <button
              type="button"
              className="menu-opcion"
              ref={(boton) => {
                botones.current[indice] = boton;
              }}
              aria-current={indice === senalada ? "true" : undefined}
              onFocus={() => setSenalada(indice)}
              onClick={() => {
                // Con la ayuda o el aviso encima no se elige nada, tampoco con un clic que el
                // navegador saque de una tecla (Espacio sobre el botón, al soltarla).
                if (!actual.current.ayuda && !esVentanaPequena(innerWidth, innerHeight)) {
                  elegir(opcion);
                }
              }}
            >
              {opcion.tipo === "juego" ? opcion.juego.nombre : TEXTO_RECORDS}
            </button>
          </li>
        ))}
      </ul>
      <p className="menu-aviso" role="status">
        {aviso}
      </p>
      {ayuda && <Ayuda juego={ayuda} />}
    </div>
  );
}
