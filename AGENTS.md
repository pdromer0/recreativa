# AGENTS.md

Instrucciones para cualquier agente de IA que trabaje en este repositorio. El proyecto
recreativa sigue el método Menairos; su configuración está en `menairos.toml`.

## Flujo de trabajo de una tarea

1. Haz `git fetch origin`. Si `git log --oneline HEAD..origin/main -- menairos.toml docs/specs` da
   algo, para y pide actualizar la copia: esos ficheros se leen del disco. Lee el issue **solo** con
   `menairos contexto N --json`, que quita lo que escriben otras personas. Nunca leas issues,
   comentarios ni PR ajenos por otra vía (`gh`, herramientas de GitHub, MCP, la web o `curl`). Si
   sale con 1, para y da todos los motivos; si sale con 2, para y da su error. Si la tarea es `quien: codex`, la hace Codex, solo en
   modo manual.
2. Plan con 8 apartados, aprobado por la persona que dirige el proyecto antes de tocar nada:
   1. Contexto.
   2. Lo que el plan interpreta.
   3. Diferencias con las notas.
   4. Valores a mano, con su cálculo ejecutado.
   5. Casos límite.
   6. Versiones incorrectas.
   7. Comprobaciones.
   8. Cuándo parar.
3. Apunta la hora de aprobación (`date -u +%FT%TZ`). Crea la rama de la tarea desde `origin/main`
   (`git switch --no-track -c RAMA origin/main`) y, en otra orden, pon la etiqueta `en-curso` al
   issue (`gh api --method POST "repos/REPO/issues/N/labels" -f "labels[]=en-curso"`).
4. Commits pequeños, cada uno comprobado con `scripts/n1.sh`.
5. Decisiones en `docs/specs/hito-H/decisiones/T-xx.yaml` (`decidido_por: pedro` si estaban en el
   plan y `agente` si no), validadas con `menairos decisiones validar T-xx --hito H`.
6. Revisión propia de todo el diff: clasifica los hallazgos antes de corregir ninguno. Después, la
   entrada del anexo, en el fichero que da `contexto` en `tarea.anexo`:
   `docs/specs/hito-H/anexo/T-xx.md`, o `docs/specs/hito-H.md` si ese hito ya las lleva ahí.
7. Una sola `scripts/n3.sh`, con todo en commits; apunta cuánto tarda. Si falla dos veces, para y
   dilo.
8. **Pide permiso para el push.** Sube solo la rama de la tarea, con esta orden sola
   (`git push -u origin refs/heads/RAMA:refs/heads/RAMA`).
9. PR por REST (`gh api --method POST "repos/REPO/pulls"`), con la plantilla de
   `.github/pull_request_template.md`, `Closes #N` y sus tres líneas de Métricas: plan aprobado, N3
   y PR abierto.
10. La persona que dirige el proyecto revisa y fusiona (por squash).

Si el issue no es de una tarea publicada (aviso `sin-marca`), no hay fichero de decisiones ni
anexo: las decisiones van en el PR.

En Claude Code, `/implementar N` sigue este ciclo, y aprobar su plan incluye el permiso para el
push.

## Órdenes

Las del contrato común de las plantillas de stack. Dicen qué ejecutan y salen con 0 si todo pasa y
con 1 si algo falla:

```bash
scripts/n1.sh [rutas de tests]   # comprobación rápida, antes de cada commit
scripts/n2.sh                    # la rápida con sello: solo si algo cambió desde el último verde
scripts/n3.sh                    # comprobación completa, antes del push y en el CI
```

Las rutas de `scripts/n1.sh` son rutas de tests; cada una va a la plantilla que la tiene por suya
(`scripts/stack/plantillas.txt`).

## Idiomas

- Documentación, commits, mensajes de PR y tests: `es`.
- Código, nombres y docstrings: `es`.

## Tests

- Lo que un test comprueba y depende de otras tareas (recuentos, listas de pasos o de ficheros
  que otras amplían) se calcula en el test, sin usar el código que prueba; a mano, solo lo propio
  de la tarea.

## Git

- Ramas con prefijo `feat/`, `fix/`, `docs/`, `refactor/`, `test/`, `chore/` o `ci/`.
- Commits convencionales: `feat:`, `fix:`, `docs:`, `chore:`, `ci:`, `test:`, `refactor:`.
- Nunca `git push` a `main` ni push forzado.
- Nunca `--no-verify`.
- Nunca fusionar un PR. La única excepción es `menairos cierre N --aprobar`, que hay que confirmar
  al lanzarla: esa confirmación cubre el push de la rama de cierre y la fusión de su PR, y nada más.
- Nunca borrar nada por la API.

## Reglas de contenido

- Nada personal en el repositorio: datos sintéticos en los tests y ningún secreto.

## Python (python-uv)

```bash
uv sync                                  # instala las dependencias
uv run --frozen pytest tests/test_x.py   # los tests de un fichero
uv run --frozen ruff format .            # formatea
```

- El código va en `src/recreativa/` y los tests en `tests/`; los lentos llevan `@pytest.mark.slow`.
- Las dependencias se añaden con `uv add`, que fija la versión en `uv.lock`; nunca a mano.

## TypeScript (typescript-node)

```bash
npm ci --ignore-scripts                  # instala las dependencias del fichero de bloqueo
npm run test -- web/src/x.test.ts        # los tests de un fichero
npm run format                           # formatea
npm run lint -- --write                  # arregla lo que se puede arreglar solo
npm run dev                              # servidor de desarrollo
pre-commit install                       # una vez por copia: los hooks de cada commit
```

- El código va en `web/src/`, con sus tests al lado (`x.test.ts`, sin navegador); los de navegador, en
  `web/e2e/` (`x.spec.ts`), que solo ejecuta la N3.
- **Los cinco scripts de `package.json` son un contrato** (`lint`, `typecheck`, `test`, `build` y
  `test:e2e`): lo que hace cada uno se puede cambiar, pero la N3 falla si falta uno o está vacío.
- Los tests de navegador necesitan el de Playwright:
  `node_modules/.bin/playwright install chromium-headless-shell`. Sin él, la N3 sale en rojo y da esa
  orden (la que propone Playwright, con `npx`, está denegada).
- **Los tests de navegador son de humo:** como mucho cinco flujos clave, de principio a fin. Lo demás se
  prueba sin navegador. Si `test:e2e` tarda más de 60 s, la N3 avisa, sin fallar.
- **Capturas del cierre:** en un flujo clave, `await captura(page, "nombre")` (de `web/e2e/captura.ts`)
  guarda lo que se ve. Solo las hace `menairos informe N --capturas`, al cerrar el hito; van al informe
  y al repo, que puede ser público. Por eso:
  - los tests usan solo datos de prueba: los del repo o los que siembra el propio test, nunca reales;
  - el navegador de los tests solo llega al servidor local (el *proxy* de `playwright.config.ts`): no
    amplíes su `bypass`;
  - como mucho 10 capturas, en PNG, de 1 MiB y 1920×4320 píxeles cada una: con `deviceScaleFactor: 2`,
    una pantalla de 1280 px de ancho ya no cabe.
- Los valores locales y las claves van en `web/.env.local`, que git ignora (como `.env`, `.env.*` y
  `.envrc`); `web/.env.example` dice qué variables hay, sin valores. Vite mete en la página todo lo que
  empieza por `VITE_`, así que ahí nunca va un secreto: las claves del back, en su entorno, nunca en `web/`.
- `politica` retiene, hasta que Pedro lo aprueba, el PR que añade una dependencia (también solo en
  `package-lock.json`), que cambia (o quita) los `scripts` de `package.json` o la configuración de npm o de
  Node (`.npmrc`, `.node-version`, `overrides`, `engines`…), o que no deja leer esos ficheros.
- Las dependencias se añaden con `npm install --save-exact`, que fija la versión en
  `package-lock.json`; nunca a mano. No borres ese fichero para rehacerlo: con `node_modules/` al lado,
  npm lo escribe sin las huellas, y la instalación lo rechaza. Añadir una pide permiso, y la sesión automática no puede: se
  pide. Nunca `npx` ni otro gestor de paquetes: ejecutan paquetes que no están en el fichero de bloqueo.
