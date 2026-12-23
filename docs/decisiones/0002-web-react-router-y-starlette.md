# ADR 0002 — Web local: React 19 con React Router 8 (SPA) y back en Python con Starlette y SQLite

- **Estado:** Aceptada
- **Fecha:** 2026-12-23
- **Tipo:** stack
- **Decidido por:** pedro
- **Reversibilidad:** media; las reglas de cada juego van en TypeScript puro, sin React ni el
  navegador, y el back solo guarda récords detrás de un contrato de API (`diseno.md`, «Contrato de la
  API»), así que cambiar el framework del front o el del back obliga a rehacer solo esa capa.

## Contexto

En el hito 2 recreativa pasa de la terminal a una web local con aspecto de mueble de recreativa
(`specs/hito-2-preparacion.md`, aprobada por Pedro el 2026-12-23). Lo que ya decidió Pedro:

- Los juegos corren en el navegador, en TypeScript. El back, en Python con SQLite, solo guarda récords.
- Una sola orden arranca todo: el back sirve la web ya construida y la API en el mismo puerto, solo
  en local, y rechaza las peticiones de otras webs. Sin usuarios ni claves.
- Framework del front: el recomendado por la plantilla `typescript-node` (ADR 0036 de Menairos):
  React 19 con React Router 8 en modo SPA. El del back se compara aquí.
- La terminal del hito 1 (ADR 0001) queda congelada y sus tests siguen pasando.
- Las dependencias de npm y PyPI, la fuente y las imágenes entran en un PR de Pedro del hito 0, antes
  de la primera tarea: las sesiones automáticas no tienen red para instalar nada.

La plantilla `typescript-node` 1.0.0 trae Node 26, npm, TypeScript 7.0.2, Biome 2.6.11, Vite 8.4.2,
Vitest 5.1.2 y Playwright 1.66.0, y su `.npmrc` no admite versiones publicadas hace menos de 7 días.
Por eso cada versión de abajo es la última publicada hasta el **2026-12-16** (siete días antes de la
consulta), comprobada en el registro de npm (`registry.npmjs.org`) y en PyPI (`pypi.org/pypi/…/json`)
el **2026-12-23**.

## Decisión

- **Plantillas de stack:** `base`, `python-uv` y `typescript-node`.
- **Front:** React 19.3.1 con React Router 8.5.4 en modo SPA (`ssr: false`): la construcción deja una
  web estática en `web/dist/client`, sin servidor de Node. La fuente pixel, Press Start 2P
  (`@fontsource/press-start-2p` 5.3.1, licencia OFL-1.1), va como dependencia de npm para que funcione
  sin red.
- **Back:** Starlette 1.10.0 servido con uvicorn 0.57.0: la API de récords y los ficheros de la web en
  el mismo puerto, escuchando solo en `127.0.0.1`.
- **Base de datos:** SQLite, con el módulo `sqlite3` de la biblioteca estándar de Python 3.14: no
  añade dependencia.
- **Tests:** las reglas y los componentes del front, con Vitest (en jsdom los que pintan React, con
  Testing Library); el recorrido en el navegador, con Playwright (de la plantilla); el back, con pytest
  y el `TestClient` de Starlette, que necesita httpx.
- La lista exacta de dependencias, con versión y fuente, está en `diseno.md` («Stack»).

## Alternativas consideradas

Front (lo decidió Pedro en la preparación; se anota lo comparado en el ADR 0036 de Menairos):

- **React 19 con React Router 8 en modo SPA (elegido, el recomendado).**
  <https://reactrouter.com/how-to/spa>, consultado el 2026-12-23. `react-router` 8.5.4 pide Node ≥
  22.22.0 y `@react-router/dev` 8.5.4 admite Vite 7 u 8 y TypeScript 5, 6 o 7: compatible con la
  plantilla (Node 26, Vite 8.4.2, TypeScript 7.0.2).
- **Next, SvelteKit, Nuxt o Astro:** descartados en el ADR 0036 (Next trae su propio servidor de Node,
  que aquí sobra).

Back (cada opción sirve la API y los ficheros estáticos en el mismo puerto; las tres admiten Python
3.14 según sus clasificadores en PyPI):

- **Starlette 1.10.0 con uvicorn 0.57.0 (elegido).** <https://starlette.dev/> y
  <https://uvicorn.dev/>, consultados el 2026-12-23. Licencia BSD-3-Clause las dos. En ejecución
  arrastra solo `anyio` (y `idna`), y uvicorn `click` y `h11`. Trae `StaticFiles`, `TestClient` y
  `TrustedHostMiddleware`. La validación del cuerpo (un solo campo) se escribe a mano y se prueba.
- **FastAPI 0.168.1 con uvicorn 0.57.0.** <https://fastapi.tiangolo.com/>, consultado el 2026-12-23.
  Licencia MIT. Valida el cuerpo con pydantic y da un error 422 propio, pero arrastra Starlette,
  pydantic, pydantic-core (binario), `typing-inspection`, `annotated-doc` y `opentelemetry-api`: más
  de lo que necesita una API de dos operaciones.
- **Litestar 2.25.0.** <https://docs.litestar.dev/>, consultado el 2026-12-23. Licencia MIT. Más
  completo, pero arrastra en ejecución `httpx`, `msgspec`, `rich`, `rich-click`, `pyyaml`,
  `polyfactory`, `multidict` y otras.
- **Solo la biblioteca estándar (`http.server`):** sin dependencias, pero sin enrutado, sin cliente
  de pruebas y sin servir ficheros con seguridad sin escribirlo a mano; descartado.

Base de datos:

- **SQLite de la biblioteca estándar (elegido por Pedro en la preparación).**
  <https://docs.python.org/3.14/library/sqlite3.html>, consultado el 2026-12-23.
- **El fichero JSON del hito 1:** descartado por la preparación; la web empieza sus récords de cero.

## Consecuencias

- **Dos lenguajes y dos cadenas de herramientas** en el mismo repo: `npm` (Biome, `tsc`, Vitest,
  Playwright) y `uv` (ruff, pyright, pytest). La N1 y la N3 de cada plantilla se ocupan de lo suyo.
- **La construcción del modo SPA pinta la ruta raíz al construir:** el código que se ejecuta en el
  primer render no puede usar `window`, `document` ni Web Audio; va en efectos o en manejadores.
- **La web hay que construirla** (`npm run build`) antes de arrancar el servidor; sin ella, el
  servidor no arranca y lo dice.
- **Ninguna tarea del hito 2 añade dependencias:** todas entran en el PR de Pedro del hito 0, con
  `tests/test_dependencias.py` ampliado allí.
- **La terminal no cambia:** Textual y el ADR 0001 siguen valiendo para ella.
