import type { Config } from "@react-router/dev/config";

// Modo SPA: la web se construye a ficheros estáticos en `web/dist/client`, sin servidor de Node.
export default {
  appDirectory: "src",
  buildDirectory: "dist",
  ssr: false,
} satisfies Config;
