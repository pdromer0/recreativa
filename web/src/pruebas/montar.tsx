import { render } from "@testing-library/react";
import { createMemoryRouter, Outlet, RouterProvider, useLocation } from "react-router";
import { type AlmacenAviso, ContextoAviso, crearAlmacenAviso } from "../aviso";
import { ContextoCatalogo, type JuegoDelCatalogo } from "../catalogo";
import { ContextoEntorno, type EntornoDePartida } from "../entorno";
import { Mueble } from "../mueble";
import Desconocida from "../routes/desconocida";
import Juego from "../routes/juego";
import Menu from "../routes/menu";
import Records from "../routes/records";
import { ContextoSonido, type Sonido } from "../sonido";
import { crearEntornoManual } from "./entorno";
import { crearSonidoDePrueba } from "./sonido";

// Monta la web como la raíz (el mueble con las rutas de routes.ts) en un router de memoria, con el
// catálogo, el almacén del aviso y el entorno de la partida que diga el test. Solo para los tests.

/** Enseña la ruta actual, para comprobar adónde lleva una tecla. */
function Ruta() {
  return <span data-testid="ruta">{useLocation().pathname}</span>;
}

/** Como la raíz: el mueble alrededor de la página, que no se vuelve a montar al cambiar de ruta. */
function Raiz() {
  return (
    <>
      <Mueble>
        <Outlet />
      </Mueble>
      <Ruta />
    </>
  );
}

export interface Montada {
  readonly router: ReturnType<typeof createMemoryRouter>;
  readonly almacen: AlmacenAviso;
  readonly desmontar: () => void;
}

export function montarWeb({
  ruta = "/",
  catalogo,
  almacen = crearAlmacenAviso(() => new Promise(() => {})),
  entorno = crearEntornoManual(),
  sonido = crearSonidoDePrueba().sonido,
}: {
  ruta?: string;
  catalogo: readonly JuegoDelCatalogo[];
  almacen?: AlmacenAviso;
  /** El reloj, los fotogramas y las semillas de la partida; por defecto, manuales. */
  entorno?: EntornoDePartida;
  /** El sonido; por defecto, uno con el doble de Web Audio que nadie mira. */
  sonido?: Sonido;
}): Montada {
  const router = createMemoryRouter(
    [
      {
        path: "/",
        element: <Raiz />,
        children: [
          { index: true, element: <Menu /> },
          { path: "juego/:nombre", element: <Juego /> },
          { path: "records", element: <Records /> },
          { path: "*", element: <Desconocida /> },
        ],
      },
    ],
    { initialEntries: [ruta] },
  );
  const { unmount } = render(
    <ContextoCatalogo.Provider value={catalogo}>
      <ContextoAviso.Provider value={almacen}>
        <ContextoEntorno.Provider value={entorno}>
          <ContextoSonido.Provider value={sonido}>
            <RouterProvider router={router} />
          </ContextoSonido.Provider>
        </ContextoEntorno.Provider>
      </ContextoAviso.Provider>
    </ContextoCatalogo.Provider>,
  );
  return { router, almacen, desmontar: unmount };
}

/** Pone el tamaño de la ventana de jsdom y avisa con `resize`. */
export function ponerVentana(ancho: number, alto: number): void {
  Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: ancho });
  Object.defineProperty(window, "innerHeight", { configurable: true, writable: true, value: alto });
  window.dispatchEvent(new Event("resize"));
}
