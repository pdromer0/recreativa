import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import { Ayuda } from "../ayuda";
import { buscarJuego, type JuegoDelCatalogo, useCatalogo } from "../catalogo";
import { useEntorno } from "../entorno";
import { VentanaFin } from "../fin";
import { crearMotor, type EstadoPartida } from "../motor";
import { ALTO_LIENZO, ANCHO_LIENZO, type Botones, NEGRO_LIENZO, useMueble } from "../mueble";
import { efectoDeSuceso, useSonido } from "../sonido";
import { mismaTecla } from "../teclas";
import { esVentanaPequena } from "../ventana";

/** La línea corta de ayuda de la pantalla de juego. */
export const TEXTO_TECLAS_PARTIDA = "P: pausa · ?: ayuda · Esc: menú";
export const TEXTO_PAUSA = "Pausa";
export const TEXTO_PAUSA_TECLAS = "P: seguir · ?: ayuda · R: reiniciar · Esc: menú";
export const PREGUNTA_REINICIAR = "¿Reiniciar la partida?";
export const PREGUNTA_SALIR = "¿Salir al menú?";
export const TEXTO_CONFIRMAR_TECLAS = "S: sí · N o Esc: no";

/** Las teclas que, en la página de juego, no hacen lo suyo en el navegador: desplazar o mover el foco. */
const TECLAS_DEL_NAVEGADOR = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  " ",
  "Tab",
]);

const APAGADOS: Botones = { rojo: false, amarillo: false, azul: false };

/**
 * La página de un juego del catálogo: la partida, con su motor. Un nombre que no está en el
 * catálogo lleva al menú, como cualquier ruta desconocida.
 */
export default function Juego() {
  const { nombre } = useParams();
  const entrada = buscarJuego(useCatalogo(), nombre);
  if (!entrada) {
    return <Navigate to="/" replace />;
  }
  return <Partida key={entrada.id} entrada={entrada} />;
}

/** El botón del mueble que enciende una tecla en este juego, o `null`. */
function botonDeTecla(entrada: JuegoDelCatalogo, clave: string): keyof Botones | null {
  if (mismaTecla(clave, "p")) {
    return "azul";
  }
  const propia = entrada.teclas.find((tecla) => mismaTecla(tecla.tecla, clave));
  if (propia && propia.accion === entrada.botones.rojo) {
    return "rojo";
  }
  if (propia && propia.accion === entrada.botones.amarillo) {
    return "amarillo";
  }
  return null;
}

/** Lo que hay encima de la partida, para los tests: de abajo arriba, separado por espacios. */
function encimaDe(estado: EstadoPartida): string {
  if (estado.tipo === "detenida") {
    return estado.encima.join(" ");
  }
  return estado.tipo === "terminada" && estado.aviso ? "pequena" : "";
}

function Partida({ entrada }: { entrada: JuegoDelCatalogo }) {
  const { lienzo, ponerBotones } = useMueble();
  const { reloj, fotogramas, semillas, guardarMarca } = useEntorno();
  const navegar = useNavigate();
  const pantalla = useRef<HTMLDivElement | null>(null);
  // Lo último de la página, para el motor, que se crea una vez por partida.
  const salir = useRef(() => {});
  salir.current = () => navegar("/");
  const sonidoDeLaPagina = useSonido();
  const sonido = useRef(sonidoDeLaPagina);
  sonido.current = sonidoDeLaPagina;
  const [motor] = useState(() =>
    crearMotor({
      entrada,
      reloj,
      semillas,
      pequena: esVentanaPequena(innerWidth, innerHeight),
      alSalir: () => salir.current(),
      guardarMarca: (marca) => guardarMarca(entrada.id, marca),
      // El sonido: el efecto de cada suceso, en el mismo fotograma, y los de la ventana de fin.
      alSuceso: (suceso) => {
        const efecto = efectoDeSuceso(suceso);
        if (efecto) {
          sonido.current.tocar(efecto);
        }
      },
      alVentanaDeFin: (cambio) => sonido.current.tocar(cambio === "abierta" ? "fin" : "record"),
    }),
  );
  const estado = useSyncExternalStore(motor.suscribir, motor.estado, motor.estado);

  useEffect(() => {
    const lienzoDelMueble = lienzo.current;
    const contexto = lienzoDelMueble?.getContext("2d") ?? null;
    if (lienzoDelMueble && entrada.fondo) {
      lienzoDelMueble.style.backgroundImage = `url("${entrada.fondo}")`;
      lienzoDelMueble.style.backgroundSize = "100% 100%";
    }

    // Detenida, el lienzo está tapado: solo se ve el fondo; el juego no dibuja nada.
    const pintar = () => {
      if (!contexto) {
        return;
      }
      contexto.clearRect(0, 0, ANCHO_LIENZO, ALTO_LIENZO);
      if (!motor.tapado()) {
        // Lo que el juego cambie del contexto (transformación, transparencia…) no sale de su dibujo:
        // el borrado y el negro del final se pintan siempre con el estado de partida.
        contexto.save();
        try {
          entrada.dibujar(contexto, motor.juego());
        } finally {
          contexto.restore();
        }
      }
    };
    pintar();
    const dejarDePintar = motor.suscribir(pintar);

    let fotograma = fotogramas.pedir(function cuadro() {
      motor.fotograma();
      fotograma = fotogramas.pedir(cuadro);
    });

    let botones = APAGADOS;
    const encender = (boton: keyof Botones | null, encendido: boolean) => {
      if (boton && botones[boton] !== encendido) {
        botones = { ...botones, [boton]: encendido };
        ponerBotones(botones);
      }
    };

    const bajar = (evento: KeyboardEvent) => {
      // Con Ctrl, Alt o Meta es un atajo del navegador, no una tecla de la partida.
      if (evento.ctrlKey || evento.altKey || evento.metaKey) {
        return;
      }
      if (TECLAS_DEL_NAVEGADOR.has(evento.key) || motor.usaTecla(evento.key)) {
        evento.preventDefault();
      }
      if (!evento.repeat) {
        encender(botonDeTecla(entrada, evento.key), true);
      }
      motor.pulsar(evento.key, evento.repeat);
    };
    const subir = (evento: KeyboardEvent) => {
      encender(botonDeTecla(entrada, evento.key), false);
      motor.soltar(evento.key);
    };
    const perderFoco = () => {
      botones = APAGADOS;
      ponerBotones(botones);
      motor.perderFoco();
    };
    const recuperarFoco = () => motor.recuperarFoco();
    const cambiarVisibilidad = () => {
      if (document.visibilityState === "hidden") {
        perderFoco();
      } else {
        motor.recuperarFoco();
      }
    };
    const cambiarTamano = () => motor.cambiarVentana(esVentanaPequena(innerWidth, innerHeight));
    const pulsarRaton = (evento: MouseEvent) => {
      const boton = evento.button === 0 ? "izquierdo" : evento.button === 2 ? "derecho" : null;
      const caja = lienzoDelMueble?.getBoundingClientRect();
      if (!boton || !caja || caja.width <= 0 || caja.height <= 0) {
        return;
      }
      motor.clic(
        boton,
        ((evento.clientX - caja.left) * ANCHO_LIENZO) / caja.width,
        ((evento.clientY - caja.top) * ALTO_LIENZO) / caja.height,
      );
    };
    // En el juego con ratón, el clic derecho marca: sin el menú del navegador.
    const menuContextual = (evento: MouseEvent) => {
      if (entrada.casillaEn) {
        evento.preventDefault();
      }
    };

    // Por si la ventana cambió entre crear la partida y llegar aquí.
    cambiarTamano();
    const elemento = pantalla.current;
    window.addEventListener("keydown", bajar);
    window.addEventListener("keyup", subir);
    window.addEventListener("blur", perderFoco);
    window.addEventListener("focus", recuperarFoco);
    window.addEventListener("resize", cambiarTamano);
    document.addEventListener("visibilitychange", cambiarVisibilidad);
    elemento?.addEventListener("mousedown", pulsarRaton);
    elemento?.addEventListener("contextmenu", menuContextual);
    return () => {
      window.removeEventListener("keydown", bajar);
      window.removeEventListener("keyup", subir);
      window.removeEventListener("blur", perderFoco);
      window.removeEventListener("focus", recuperarFoco);
      window.removeEventListener("resize", cambiarTamano);
      document.removeEventListener("visibilitychange", cambiarVisibilidad);
      elemento?.removeEventListener("mousedown", pulsarRaton);
      elemento?.removeEventListener("contextmenu", menuContextual);
      fotogramas.cancelar(fotograma);
      dejarDePintar();
      // Al salir de la partida, el lienzo vuelve a negro (pintado, como lo deja el mueble) y los
      // botones se apagan.
      if (contexto) {
        contexto.fillStyle = NEGRO_LIENZO;
        contexto.fillRect(0, 0, ANCHO_LIENZO, ALTO_LIENZO);
      }
      if (lienzoDelMueble) {
        lienzoDelMueble.style.backgroundImage = "";
        lienzoDelMueble.style.backgroundSize = "";
      }
      ponerBotones(APAGADOS);
    };
  }, [motor, entrada, lienzo, fotogramas, ponerBotones]);

  // Encima, lo de arriba del todo; el aviso de ventana pequeña lo pone el mueble.
  const arriba =
    estado.tipo === "detenida" ? estado.encima.filter((cosa) => cosa !== "pequena").at(-1) : null;

  return (
    <div
      ref={pantalla}
      className="partida"
      data-testid="partida"
      data-estado={estado.tipo}
      data-encima={encimaDe(estado)}
      data-fin={estado.tipo === "terminada" ? estado.ventana.tipo : undefined}
    >
      {arriba === "pausa" && (
        <div className="partida-aviso" role="dialog" aria-label={TEXTO_PAUSA}>
          <h2>{TEXTO_PAUSA}</h2>
          <p>{TEXTO_PAUSA_TECLAS}</p>
        </div>
      )}
      {estado.tipo === "terminada" && (
        <VentanaFin entrada={entrada} juego={motor.juego()} ventana={estado.ventana} />
      )}
      {arriba === "ayuda" && <Ayuda juego={entrada} />}
      {(arriba === "confirmar-reiniciar" || arriba === "confirmar-salir") && (
        <Confirmar
          pregunta={arriba === "confirmar-reiniciar" ? PREGUNTA_REINICIAR : PREGUNTA_SALIR}
        />
      )}
      <p className="partida-teclas">{TEXTO_TECLAS_PARTIDA}</p>
    </div>
  );
}

function Confirmar({ pregunta }: { pregunta: string }) {
  return (
    <div className="partida-aviso" role="dialog" aria-label={pregunta}>
      <h2>{pregunta}</h2>
      <p>{TEXTO_CONFIRMAR_TECLAS}</p>
    </div>
  );
}
