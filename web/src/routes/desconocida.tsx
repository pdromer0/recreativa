import { Navigate } from "react-router";

/** Cualquier ruta que la web no conoce lleva al menú. */
export default function Desconocida() {
  return <Navigate to="/" replace />;
}
