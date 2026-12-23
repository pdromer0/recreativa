import { Navigate, useParams } from "react-router";
import { buscarJuego, useCatalogo } from "../catalogo";

/**
 * La página de un juego del catálogo. La partida (motor, lienzo y superpuestas) llega con T-02; un
 * nombre que no está en el catálogo lleva al menú, como cualquier ruta desconocida.
 */
export default function Juego() {
  const { nombre } = useParams();
  const juego = buscarJuego(useCatalogo(), nombre);
  if (!juego) {
    return <Navigate to="/" replace />;
  }
  return null;
}
