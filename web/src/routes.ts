import { index, type RouteConfig, route } from "@react-router/dev/routes";

export default [
  index("routes/menu.tsx"),
  route("juego/:nombre", "routes/juego.tsx"),
  route("records", "routes/records.tsx"),
  route("*", "routes/desconocida.tsx"),
] satisfies RouteConfig;
