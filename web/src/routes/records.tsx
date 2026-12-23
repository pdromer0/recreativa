import { useCallback, useEffect, useReducer, useRef } from "react";
import { useNavigate } from "react-router";
import { leerRecords, type MarcaGuardada } from "../api";
import { type JuegoDelCatalogo, useCatalogo } from "../catalogo";
import { formatearFecha, formatearMarca } from "../marcas";
import {
  type EstadoRecords,
  type EventoRecords,
  marcasDe,
  RECORDS_INICIAL,
  TEXTO_ERROR_RECORDS,
  TEXTO_REINTENTAR,
  TEXTO_SIN_MARCAS,
  transicionRecords,
} from "../records";
import { esVentanaPequena } from "../ventana";

const TEXTO_RECORDS = "Récords";
const TEXTO_TECLAS_VOLVER = "Esc: menú";
const TEXTO_TECLAS_JUEGOS = "← →: otro juego · Esc: menú";
const TEXTO_TECLAS_REINTENTAR = "Enter: reintentar · Esc: menú";

/** Las marcas de un juego: puesto, marca con su formato y fecha; o «Sin marcas». */
function Tabla({ juego, marcas }: { juego: JuegoDelCatalogo; marcas: readonly MarcaGuardada[] }) {
  if (marcas.length === 0) {
    return <p className="records-vacio">{TEXTO_SIN_MARCAS}</p>;
  }
  return (
    <table className="records-tabla" aria-label={`Marcas de ${juego.nombre}`}>
      <thead>
        <tr>
          <th scope="col">Puesto</th>
          <th scope="col">Marca</th>
          <th scope="col">Fecha</th>
        </tr>
      </thead>
      <tbody>
        {marcas.map((marca, anteriores) => {
          const puesto = anteriores + 1;
          return (
            <tr key={puesto}>
              <td>{puesto}</td>
              <td>{formatearMarca(marca.marca, juego.formato)}</td>
              <td>{formatearFecha(marca.fecha)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/**
 * La página «Récords» («Fin de partida y récords» de hito-2.md): pide las tablas al abrirse y enseña
 * un juego del catálogo por página, en su orden. `←` y `→` pasan de uno a otro y se paran en los
 * extremos; `Enter` reintenta tras un error; `Esc` vuelve al menú en cualquier estado.
 */
export default function Records() {
  const catalogo = useCatalogo();
  const navegar = useNavigate();
  const [estado, despachar] = useReducer(
    (actual: EstadoRecords, evento: EventoRecords) =>
      transicionRecords(actual, evento, catalogo.length),
    RECORDS_INICIAL,
  );
  const boton = useRef<HTMLButtonElement | null>(null);

  // Una respuesta que sobra no hace daño: la tabla de estados la ignora fuera de Cargando, y la de
  // una visita ya cerrada llega a una página que ya no existe (cada visita tiene su estado).
  const pedir = useCallback(() => {
    leerRecords().then(
      (records) => despachar({ tipo: "llegan", tablas: records.juegos }),
      () => despachar({ tipo: "falla" }),
    );
  }, []);

  // Abrir la página pide los datos.
  useEffect(pedir, [pedir]);

  const reintentar = () => {
    if (actual.current.estado.tipo === "con-error") {
      despachar({ tipo: "reintentar" });
      pedir();
    }
  };

  // Lo último que hace falta al pulsar una tecla, sin volver a suscribirse en cada pintado.
  const actual = useRef({ estado, reintentar });
  actual.current = { estado, reintentar };

  useEffect(() => {
    const pulsar = (evento: KeyboardEvent) => {
      // Con Ctrl, Alt o Meta es un atajo del navegador, no una tecla de la página.
      if (evento.ctrlKey || evento.altKey || evento.metaKey) {
        return;
      }
      switch (evento.key) {
        case "Escape":
          evento.preventDefault();
          navegar("/");
          break;
        case "ArrowLeft":
          evento.preventDefault();
          despachar({ tipo: "anterior" });
          break;
        case "ArrowRight":
          evento.preventDefault();
          despachar({ tipo: "siguiente" });
          break;
        case "Enter":
          evento.preventDefault();
          // Mantener Enter reintenta una sola vez: la autorrepetición no cuenta.
          if (!evento.repeat) {
            actual.current.reintentar();
          }
          break;
      }
    };
    window.addEventListener("keydown", pulsar);
    return () => window.removeEventListener("keydown", pulsar);
  }, [navegar]);

  // Con el error a la vista, el foco va a «Reintentar».
  useEffect(() => {
    if (estado.tipo === "con-error") {
      boton.current?.focus();
    }
  }, [estado.tipo]);

  const juego = estado.tipo === "con-datos" ? catalogo[estado.indice] : undefined;
  let cuerpo = null;
  let teclas = TEXTO_TECLAS_VOLVER;
  if (estado.tipo === "con-error") {
    teclas = TEXTO_TECLAS_REINTENTAR;
    cuerpo = (
      <>
        <p role="status">{TEXTO_ERROR_RECORDS}</p>
        <button
          type="button"
          className="records-reintentar"
          ref={boton}
          onClick={() => {
            // Con la ventana pequeña no responde nada, tampoco un clic que saque una tecla.
            if (!esVentanaPequena(innerWidth, innerHeight)) {
              actual.current.reintentar();
            }
          }}
        >
          {TEXTO_REINTENTAR}
        </button>
      </>
    );
  } else if (estado.tipo === "con-datos") {
    if (juego) {
      teclas = TEXTO_TECLAS_JUEGOS;
      cuerpo = (
        <>
          <h3>{juego.nombre}</h3>
          <Tabla juego={juego} marcas={marcasDe(estado.tablas, juego)} />
        </>
      );
    } else {
      // Con el catálogo vacío (solo antes de T-07) no hay página de juego.
      cuerpo = <p className="records-vacio">{TEXTO_SIN_MARCAS}</p>;
    }
  }

  return (
    <div className="records" data-testid="records" data-estado={estado.tipo}>
      <h2>{TEXTO_RECORDS}</h2>
      {cuerpo}
      <p className="records-teclas">{teclas}</p>
    </div>
  );
}
