import "@fontsource/press-start-2p/400.css";
import "./estilos.css";
import { type ReactNode, useState } from "react";
import { Links, Meta, Outlet, Scripts, ScrollRestoration } from "react-router";
import { leerAvisoDelArranque } from "./api";
import { ContextoAviso, crearAlmacenAviso } from "./aviso";
import { Mueble } from "./mueble";
import { ContextoSonido, crearSonido, ENTORNO_DE_SONIDO_DEL_NAVEGADOR } from "./sonido";

// La raíz se pinta al construir, en Node: nada de `window`, `document` ni `localStorage` aquí.

// El título va en `meta` y no fijo en `Layout`: una ruta puede sustituirlo con el suyo.
export function meta() {
  return [{ title: "Recreativa" }];
}

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function Raiz() {
  // El aviso del arranque dura lo que la web abierta: al volver al menú no se pierde su estado.
  const [almacenAviso] = useState(() => crearAlmacenAviso(leerAvisoDelArranque));
  // Igual el sonido (arrancado o no, quitado o no): crearlo no toca el navegador, que se usa al arrancar.
  const [sonido] = useState(() => crearSonido(ENTORNO_DE_SONIDO_DEL_NAVEGADOR));
  return (
    <ContextoAviso.Provider value={almacenAviso}>
      <ContextoSonido.Provider value={sonido}>
        <Mueble>
          <Outlet />
        </Mueble>
      </ContextoSonido.Provider>
    </ContextoAviso.Provider>
  );
}
