Bloque: reabiertas
Estado: lista

Fases 2 a 6 del hito 2, reabiertas con el OK de Pedro. Borradores: docs/specs/cambios-hito-2.md (C1 a C21),
docs/decisiones/0002-web-react-router-y-starlette.md, menairos.toml ([stack] y [sesion]) y docs/abiertas.md.

## P1 · Fase 4 · opciones · Framework del back

- a) Starlette 1.10.0 + uvicorn 0.57.0 (recomendada): 4 paquetes en ejecución; la validación del cuerpo
  (un campo) se escribe a mano y se prueba.
- b) FastAPI 0.168.1 + uvicorn 0.57.0: valida con pydantic y da su 422; arrastra pydantic, pydantic-core
  (binario), opentelemetry-api y otros.
- c) Litestar 2.25.0: más completo; arrastra msgspec, rich, pyyaml, httpx, polyfactory y más.
- otra.

Respuesta: a

## P2 · Fase 5 · riesgo (datos) · Marca que no se puede escribir

- a) Se pierde, con aviso «No se ha podido guardar la marca» (recomendada): cada guardado es una
  transacción, sin pendientes en memoria.
- b) El back la guarda en memoria y la escribe en el siguiente guardado que funcione, mientras siga en
  marcha y siga entre las 10 mejores (como en la terminal): más estados y tests en la tarea crítica.
- otra.

Respuesta: a

## P3 · Fase 3 · alcance · Navegadores

- a) Chrome y Edge de escritorio actuales (recomendada): el mismo motor que los tests de navegador.
- b) Además Firefox, que Pedro mira en cada parada (👁): sin test automático.
- otra.

Respuesta: a

Ajustes de Pedro aplicados: cabeceras Origin y Sec-Fetch-Site, ejemplos del contrato en contrato/, rutas de la web y 404 de /api.
