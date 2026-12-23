import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vitest/config";

// `root: "web"` hace que `web/public` y `web/.env.local` funcionen sin más configuración. El plugin
// de React Router solo hace falta para construir y servir: Vitest prueba sin él, en el entorno de
// Node; los tests que piden DOM llevan `// @vitest-environment jsdom`.
export default defineConfig({
  root: "web",
  plugins: [!process.env.VITEST && reactRouter()],
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
