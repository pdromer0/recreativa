// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expectTypeOf, test } from "vitest";
import type { Route } from "./+types/inicio";
import Inicio from "./inicio";

// Testing Library solo limpia por sí sola con `globals`, que está desactivado.
afterEach(cleanup);

test("la página muestra el título «Recreativa»", () => {
  render(<Inicio />);
  screen.getByRole("heading", { level: 1, name: "Recreativa" });
});

// `Route` sale de los tipos que genera `react-router typegen`. Sin ellos, `npm run typecheck` falla
// al no encontrar `./+types/inicio`: así se nota que `typecheck` dejó de generarlos. Vitest no
// comprueba tipos: lo hace `tsc`, que revisa este fichero.
test("los tipos de la ruta se generan y los cumple la página", () => {
  expectTypeOf(Inicio).toExtend<(props: Route.ComponentProps) => unknown>();
  expectTypeOf<Route.ComponentProps["loaderData"]>().toBeUndefined();
});
