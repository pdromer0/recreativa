import { guardarMarca } from "../api";
import type { EntornoDePartida } from "../entorno";
import { crearSemillas } from "../motor";

// El entorno de la partida en los tests: un reloj manual, que solo avanza cuando el test lo mueve,
// fotogramas que el test provoca a mano y semillas fijas. Ningún test espera a un fotograma real.

export interface EntornoManual extends EntornoDePartida {
  /** Mueve el reloj esos segundos. */
  mover(segundos: number): void;
  /** Provoca un fotograma: llama a lo que estaba pedido (lo que se pida dentro, al siguiente). */
  provocar(): void;
  /** Cuántas llamadas hay pedidas para el próximo fotograma. */
  pedidos(): number;
}

export function crearEntornoManual({
  semilla = 41,
  hora = 0,
  guardar = guardarMarca,
}: {
  semilla?: number;
  hora?: number;
  /** El cliente para guardar la marca; por defecto, el real (con el `fetch` que ponga el test). */
  guardar?: EntornoDePartida["guardarMarca"];
} = {}): EntornoManual {
  let ahora = hora;
  let siguienteId = 1;
  let pendientes = new Map<number, () => void>();
  return {
    reloj: () => ahora,
    fotogramas: {
      pedir(llamada) {
        const id = siguienteId++;
        pendientes.set(id, llamada);
        return id;
      },
      cancelar(id) {
        pendientes.delete(id);
      },
    },
    semillas: crearSemillas(() => semilla),
    guardarMarca: guardar,
    mover(segundos) {
      ahora += segundos;
    },
    provocar() {
      const llamadas = [...pendientes.values()];
      pendientes = new Map();
      for (const llamada of llamadas) {
        llamada();
      }
    },
    pedidos: () => pendientes.size,
  };
}

/** Un contexto 2D falso que apunta cada orden que recibe (método y argumentos) y el color. */
export function crearContextoFalso() {
  const ordenes: { orden: string; argumentos: unknown[]; color: unknown }[] = [];
  const contexto = {
    imageSmoothingEnabled: true,
    fillStyle: "" as unknown,
    ordenes,
  };
  return new Proxy(contexto, {
    get(objetivo, clave, receptor) {
      if (clave in objetivo) {
        return Reflect.get(objetivo, clave, receptor);
      }
      return (...argumentos: unknown[]) => {
        ordenes.push({ orden: String(clave), argumentos, color: objetivo.fillStyle });
      };
    },
  });
}
