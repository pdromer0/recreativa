# Ejemplos del contrato de la API

`records.json` es el único sitio con los ejemplos del contrato de la API («Contrato de la API» de
`docs/diseno.md`). Los tests del back los recorren todos contra el servidor y comparan la respuesta
entera; los dobles de la API del front (Vitest y Playwright) salen solo de aquí. Cambiar el contrato es
cambiar este fichero y esa sección en el mismo PR.

Formato: un objeto con la lista `casos`. Cada caso tiene:

- `nombre`: único, en minúsculas y con guiones; los tests buscan el caso por él.
- `descripcion`: qué enseña el caso, en una frase.
- `condiciones`: el estado de partida del servidor.
  - `base`: `sin-base` (no existe el fichero), `con-marcas` (con las de `marcas`), `danada` (se
    aparta al arrancar) o `ilegible` (no se puede leer ni apartar). Los tests del back preparan
    `danada` con un fichero que no es SQLite e `ilegible` con un directorio en la ruta de la base.
  - `marcas` (con `con-marcas`): las guardadas antes, por juego y en orden de llegada (no hace falta
    que vayan de mejor a peor): `{"serpiente": [{"marca": 42, "fecha": "2026-12-23"}]}`.
  - `falla_escritura` (opcional): `true` si la escritura de la base falla. Los tests del back la
    preparan después de arrancar: con base, con *triggers* que abortan al insertar y al borrar; sin
    ella, con un directorio en su ruta.
  - `fecha_hora` (opcional): la fecha y hora local del servidor (`AAAA-MM-DDTHH:MM:SS`), cuando
    cambia la respuesta (la fecha guardada o el nombre de la copia apartada).
- `peticion`: `metodo`, `ruta`, `cabeceras` (las que manda el caso, y ninguna más: si no lleva
  `Host`, la petición va sin él; el puerto es el de por defecto, 8765) y `cuerpo` (JSON, o `null` si
  no lleva).
- `respuesta`: `estado` y `cuerpo` (el JSON entero de la respuesta).

Dos casos con la misma petición y distinta respuesta se distinguen por sus `condiciones`.

Solo hay respuestas JSON de la API: la página de la web (el `index.html` y sus ficheros, fuera de
`/api/`) depende de lo construido y la prueban los tests del servidor. Los casos de cabeceras que
se admiten piden `/api/otra`, que no existe: su `404 no-existe` dice que la petición pasó las
comprobaciones de «Quién puede llamar»; `records-origin-local-admitido` lo hace contra
`/api/records`.
