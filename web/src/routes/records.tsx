import { useEffect } from "react";
import { useNavigate } from "react-router";

/** La página «Récords». Sus tablas llegan con T-06; de momento, `Esc` vuelve al menú. */
export default function Records() {
  const navegar = useNavigate();
  useEffect(() => {
    const pulsar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") {
        evento.preventDefault();
        navegar("/");
      }
    };
    window.addEventListener("keydown", pulsar);
    return () => window.removeEventListener("keydown", pulsar);
  }, [navegar]);
  return (
    <div className="records">
      <h2>Récords</h2>
      <p>Esc: volver al menú</p>
    </div>
  );
}
