import type { ReactNode } from "react";
import { Links, Meta, Outlet, Scripts, ScrollRestoration } from "react-router";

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
  return <Outlet />;
}
