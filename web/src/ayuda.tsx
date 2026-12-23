import type { JuegoDelCatalogo } from "./catalogo";
import { type FilaDeAyuda, filasDeAyuda } from "./teclas";

function Filas({ titulo, filas }: { titulo: string; filas: readonly FilaDeAyuda[] }) {
  return (
    <section className="ayuda-grupo">
      <h3>{titulo}</h3>
      <dl>
        {filas.map((fila) => (
          <div className="ayuda-fila" key={fila.teclas.join(" ")}>
            <dt>{fila.teclas.join(" ")}</dt>
            <dd>{fila.descripcion}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** La ayuda de un juego: sus teclas comunes, sin las que sustituye, y las propias. */
export function Ayuda({ juego }: { juego: JuegoDelCatalogo }) {
  const { comunes, propias } = filasDeAyuda(juego);
  return (
    <div
      className="superpuesta ayuda"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ayuda-titulo"
    >
      <h2 id="ayuda-titulo">Ayuda: {juego.nombre}</h2>
      <Filas titulo="Teclas comunes" filas={comunes} />
      {propias.length > 0 && <Filas titulo={`Teclas de ${juego.nombre}`} filas={propias} />}
      <p className="ayuda-pie">? o Esc: cerrar</p>
    </div>
  );
}
