import {
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { matchPath, useLocation } from "react-router";
import { buscarJuego, useCatalogo } from "./catalogo";
import { esFlecha, type Flecha } from "./teclas";
import { useBloqueoDeTeclas, useVentanaPequena } from "./ventana";

/** El lienzo del juego: 320 × 240 píxeles internos, escalado a la capa del juego. */
export const ANCHO_LIENZO = 320;
export const ALTO_LIENZO = 240;
/** El negro con que se pinta el lienzo sin partida (al abrir la web y al salir de una partida). */
export const NEGRO_LIENZO = "#000000";

export const TEXTO_VENTANA_PEQUENA = "Agranda la ventana";

/** Hacia dónde se inclina el joystick con cada flecha. */
const INCLINACION: Record<Flecha, string> = {
  ArrowLeft: "izquierda",
  ArrowRight: "derecha",
  ArrowUp: "arriba",
  ArrowDown: "abajo",
};

/** Qué botones del mueble están encendidos; los enciende la página de juego. */
export interface Botones {
  readonly rojo: boolean;
  readonly amarillo: boolean;
  readonly azul: boolean;
}

const APAGADOS: Botones = { rojo: false, amarillo: false, azul: false };

interface ValorMueble {
  readonly lienzo: RefObject<HTMLCanvasElement | null>;
  readonly ponerBotones: (botones: Botones) => void;
}

const ContextoMueble = createContext<ValorMueble | null>(null);

/** El lienzo y los botones del mueble, para la página de juego. */
export function useMueble(): ValorMueble {
  const valor = useContext(ContextoMueble);
  if (!valor) {
    throw new Error("useMueble() solo vale dentro de <Mueble>");
  }
  return valor;
}

/**
 * Las flechas pulsadas, en el orden en que se pulsaron: manda la última. Se sueltan todas al perder
 * el foco (el `keyup` no llega) o con la ventana pequeña (las teclas no responden).
 */
function useFlechasPulsadas(pequena: boolean): Flecha | null {
  const [pulsadas, setPulsadas] = useState<readonly Flecha[]>([]);
  useEffect(() => {
    const bajar = (evento: KeyboardEvent) => {
      const tecla = evento.key;
      if (esFlecha(tecla)) {
        setPulsadas((antes) => [...antes.filter((otra) => otra !== tecla), tecla]);
      }
    };
    const subir = (evento: KeyboardEvent) => {
      const tecla = evento.key;
      if (esFlecha(tecla)) {
        setPulsadas((antes) => antes.filter((otra) => otra !== tecla));
      }
    };
    const soltarTodas = () => setPulsadas([]);
    window.addEventListener("keydown", bajar);
    window.addEventListener("keyup", subir);
    window.addEventListener("blur", soltarTodas);
    return () => {
      window.removeEventListener("keydown", bajar);
      window.removeEventListener("keyup", subir);
      window.removeEventListener("blur", soltarTodas);
    };
  }, []);
  useEffect(() => {
    if (pequena) {
      setPulsadas([]);
    }
  }, [pequena]);
  return pulsadas.at(-1) ?? null;
}

/** El texto de la marquesina: el nombre del juego en su página; «Recreativa» en las demás. */
function useMarquesina(): string {
  const { pathname } = useLocation();
  const catalogo = useCatalogo();
  const ruta = matchPath("/juego/:nombre", pathname);
  return buscarJuego(catalogo, ruta?.params.nombre)?.nombre ?? "Recreativa";
}

/**
 * El mueble de la recreativa alrededor de todas las páginas: la marquesina, el joystick y los
 * botones, y en el hueco de su pantalla la capa del juego (4:3, con bandas negras a los lados), con
 * el lienzo, la página, el aviso de ventana pequeña y el efecto CRT encima de todo.
 */
export function Mueble({ children }: { children: ReactNode }) {
  const pequena = useVentanaPequena();
  useBloqueoDeTeclas();
  const flecha = useFlechasPulsadas(pequena);
  const marquesina = useMarquesina();
  const lienzo = useRef<HTMLCanvasElement | null>(null);
  const [botones, ponerBotones] = useState<Botones>(APAGADOS);
  const valor = useMemo(() => ({ lienzo, ponerBotones }), []);

  useEffect(() => {
    const contexto = lienzo.current?.getContext("2d");
    if (!contexto) {
      return;
    }
    contexto.imageSmoothingEnabled = false;
    contexto.fillStyle = NEGRO_LIENZO;
    contexto.fillRect(0, 0, ANCHO_LIENZO, ALTO_LIENZO);
  }, []);

  return (
    <div className="sala">
      <div className="mueble" data-testid="mueble">
        <h1 className="marquesina">{marquesina}</h1>
        <div
          className="joystick"
          data-testid="joystick"
          data-inclinacion={flecha ? INCLINACION[flecha] : "reposo"}
          aria-hidden="true"
        >
          <div className="joystick-parche" />
          <div className="joystick-palanca" data-testid="palanca" />
        </div>
        {(["rojo", "amarillo", "azul"] as const).map((color) => (
          <div
            key={color}
            className={`boton boton-${color}`}
            data-testid={`boton-${color}`}
            data-encendido={botones[color]}
            aria-hidden="true"
          />
        ))}
        <div className="hueco" data-testid="hueco">
          <div className="capa" data-testid="capa">
            <canvas
              ref={lienzo}
              className="lienzo"
              data-testid="lienzo"
              width={ANCHO_LIENZO}
              height={ALTO_LIENZO}
            />
            <ContextoMueble.Provider value={valor}>
              <div className="pagina">{children}</div>
            </ContextoMueble.Provider>
            {pequena && (
              <div className="ventana-pequena" role="alert">
                {TEXTO_VENTANA_PEQUENA}
              </div>
            )}
          </div>
          <div className="crt" data-testid="crt" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
