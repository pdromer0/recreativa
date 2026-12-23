Bloque: técnico B
Estado: lista

Fases 7 y 8 del hito 2. Borradores: docs/hitos.md (Vista general e «Hito 2 — Web y Marcianos»),
docs/specs/hito-2.md y docs/specs/hito-2.tareas.yaml (16 tareas: 12 de desarrollo y 4 paradas).

## P1 · Fase 8 · riesgo · Prueba de navegador contra el back real (T-16)

La configuración de Playwright de la plantilla manda todo a un proxy que no existe salvo 127.0.0.1:4173
(vite preview), y Playwright fuerza las direcciones locales por ese proxy: el navegador no llega al
puerto del back. Se puede ejecutar en la sesión automática (uv está, la web ya se construye antes de
los tests y se pueden abrir puertos locales) si:

- a) Solo en el fichero del recorrido, el contexto del navegador deja pasar también el puerto del back
  de pruebas en 127.0.0.1, y nada más (recomendada).
- b) Sin navegador: pytest contra el back real con la web construida (index.html, rutas, API y
  reinicio); el navegador contra el back, solo en tus pasos 👁.
- otra.

Respuesta: a, con condiciones (solo el fichero del recorrido, solo 127.0.0.1 y el puerto del back de pruebas, base temporal, servidor parado siempre); anotado en «Decisiones de Pedro»
