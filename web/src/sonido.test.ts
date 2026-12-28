import { readdirSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { EFECTOS, ESPERADO, PICO_DEL_EFECTO } from "./pruebas/efectos";
import { type ContextoDeAudioFalso, crearSonidoDePrueba, type Voz } from "./pruebas/sonido";
import { efectoDeSuceso } from "./sonido";

// El sonido sin React: qué se toca con el doble de Web Audio, cuándo, con qué envolvente, y los
// estados de «Sonido» de hito-2.md. Los valores esperados están escritos a mano (la afinación
// temperada, La 4 = 440 Hz), sin importar las recetas del código que se prueba.

/** Las frecuencias de una voz: las del oscilador o, en el ruido, las del corte del filtro. */
function frecuenciasDe(voz: Voz): number[] {
  return voz.tipo === "ruido" ? voz.cortes : voz.frecuencias;
}

/** Un sonido con el gesto ya dado: arrancado, con su contexto falso. */
function arrancado(opciones: Parameters<typeof crearSonidoDePrueba>[0] = {}) {
  const prueba = crearSonidoDePrueba(opciones);
  prueba.sonido.gesto();
  return { ...prueba, audio: prueba.contexto() as ContextoDeAudioFalso };
}

describe("sonido: lo que suena con cada efecto", () => {
  test.each(EFECTOS)("%s: sus voces, su frecuencia y su envolvente 0 → pico → 0", (efecto) => {
    const { sonido, audio } = arrancado();
    audio.avanzar(2);
    sonido.tocar(efecto);
    const toques = audio.toques();
    expect(toques).toHaveLength(1);
    const voces = toques[0]?.voces ?? [];
    const esperadas = ESPERADO[efecto];
    expect(voces).toHaveLength(esperadas.length);
    esperadas.forEach((esperada, i) => {
      const voz = voces[i] as Voz;
      expect(voz.tipo).toBe(esperada.tipo);
      expect(voz.onda).toBe(esperada.onda);
      expect(frecuenciasDe(voz)).toEqual(esperada.hz);
      // Empieza en el momento en que se toca (2 s), más su retraso en la receta.
      expect(voz.inicio).toBeCloseTo(2 + esperada.inicio, 9);
      // Envolvente: 0 al empezar, sube al pico en 5 ms (o la mitad de una nota corta) y baja a 0.
      const subida = Math.min(0.005, esperada.duracion / 2);
      expect(voz.envolvente.map((evento) => evento.orden)).toEqual(["valor", "lineal", "lineal"]);
      expect(voz.envolvente[0]?.valor).toBe(0);
      expect(voz.envolvente[1]?.valor).toBe(esperada.pico);
      expect(voz.envolvente[1]?.tiempo).toBeCloseTo(voz.inicio + subida, 9);
      expect(voz.envolvente[2]?.valor).toBe(0);
      expect(voz.envolvente[2]?.tiempo).toBeCloseTo(voz.inicio + esperada.duracion, 9);
      // La fuente se para después de llegar a 0: sin chasquido al acabar.
      expect(voz.parada).toBeGreaterThan(voz.envolvente[2]?.tiempo ?? Infinity);
    });
  });

  test.each(EFECTOS)(
    "%s: el pico de sus capas a la vez es el de su receta, sin pasarse",
    (efecto) => {
      const { sonido, audio } = arrancado();
      sonido.tocar(efecto);
      const voces = audio.voces();
      // Lo que suena en el instante en que empieza cada voz: la suma de los picos de las que cubren ese
      // instante (empiezan antes o a la vez y no han llegado a 0).
      const sumas = voces.map((voz) =>
        voces
          .filter(
            (otra) => otra.inicio <= voz.inicio && voz.inicio < (otra.envolvente[2]?.tiempo ?? 0),
          )
          .reduce((total, otra) => total + (otra.envolvente[1]?.valor ?? 0), 0),
      );
      expect(Math.max(...sumas)).toBeCloseTo(PICO_DEL_EFECTO[efecto], 9);
    },
  );

  test("el ruido se genera en el navegador: un buffer lleno de valores entre -1 y 1", () => {
    const { sonido, audio } = arrancado();
    sonido.tocar("mina");
    const datos = audio.buffers[0] as Float32Array;
    expect(datos.length).toBeGreaterThanOrEqual(0.6 * audio.sampleRate);
    expect(datos.every((valor) => valor >= -1 && valor <= 1)).toBe(true);
    expect(new Set(datos).size).toBeGreaterThan(100);
  });

  test("todas las voces pasan por la ganancia maestra de 0,3, que no se mueve al tocar", () => {
    const { sonido, audio } = arrancado();
    sonido.tocar("linea");
    // La primera ganancia que se crea es la maestra: va a la salida y vale 0,3.
    const maestra = audio.ganancias[0];
    expect(maestra?.gain.value).toBe(0.3);
    expect(maestra?.salidas).toEqual([audio.destination]);
    expect(maestra?.gain.eventos).toEqual([]);
  });
});

describe("sonido: qué suceso de cada juego suena", () => {
  test.each([
    ["comer", "comer"],
    ["girar", "girar"],
    ["linea", "linea"],
    ["disparo", "disparo"],
    ["explosion", "explosion"],
    ["mina", "mina"],
    ["bandera", "bandera"],
  ] as const)("el suceso %s toca el efecto %s", (tipo, efecto) => {
    expect(efectoDeSuceso({ tipo })).toBe(efecto);
  });

  test("la línea completa toca el mismo efecto con cualquier número de líneas", () => {
    for (const cantidad of [1, 2, 3, 4]) {
      expect(efectoDeSuceso({ tipo: "linea", cantidad })).toBe("linea");
    }
  });

  test.each([
    "fin",
    "fijar",
    "descubrir",
    "ganar",
    "impacto",
    "vida",
    "oleada",
    "constructor",
    "toString",
    "",
  ])("el suceso %j no suena", (tipo) => {
    expect(efectoDeSuceso({ tipo })).toBeNull();
  });
});

describe("sonido: los estados (tabla de «Sonido» de hito-2.md)", () => {
  test("sin arrancar no se crea el contexto: tocar no suena ni da error", () => {
    const { sonido, creados } = crearSonidoDePrueba();
    expect(sonido.estado()).toEqual({ arrancado: false, silenciado: false });
    for (const efecto of EFECTOS) {
      sonido.tocar(efecto);
    }
    expect(creados()).toBe(0);
    expect(sonido.estado()).toEqual({ arrancado: false, silenciado: false });
  });

  test("un gesto arranca (crea un solo contexto y lo reanuda); repetirlo no crea otro", () => {
    const { sonido, creados, contexto } = crearSonidoDePrueba();
    sonido.gesto();
    expect(sonido.estado()).toEqual({ arrancado: true, silenciado: false });
    expect(creados()).toBe(1);
    expect(contexto()?.reanudaciones).toBe(1);
    expect(contexto()?.state).toBe("running");
    sonido.gesto();
    sonido.gesto();
    expect(creados()).toBe(1);
    // Ya corre: no se vuelve a pedir.
    expect(contexto()?.reanudaciones).toBe(1);
  });

  test("si el contexto sigue suspendido, cada gesto pide reanudarlo otra vez", () => {
    const { sonido, contexto } = crearSonidoDePrueba({ corre: false });
    sonido.gesto();
    sonido.gesto();
    sonido.gesto();
    expect(contexto()?.reanudaciones).toBe(3);
    expect(sonido.estado().arrancado).toBe(true);
  });

  test("Activo sin arrancar + V: arranca, quita el sonido y lo recuerda", () => {
    const { sonido, almacen, creados } = crearSonidoDePrueba();
    sonido.alternar();
    expect(creados()).toBe(1);
    expect(sonido.estado()).toEqual({ arrancado: true, silenciado: true });
    expect(almacen).toMatchObject({ valor: "silenciado", escrituras: 1 });
  });

  test("Silenciado sin arrancar + V: arranca, devuelve el sonido y lo recuerda", () => {
    const { sonido, almacen, creados } = crearSonidoDePrueba({ guardado: "silenciado" });
    expect(sonido.estado()).toEqual({ arrancado: false, silenciado: true });
    sonido.alternar();
    expect(creados()).toBe(1);
    expect(sonido.estado()).toEqual({ arrancado: true, silenciado: false });
    expect(almacen).toMatchObject({ valor: "activo", escrituras: 1 });
  });

  test("Silenciado sin arrancar + gesto: arranca y sigue silenciado, sin recordar nada nuevo", () => {
    const { sonido, almacen, audio } = arrancado({ guardado: "silenciado" });
    expect(sonido.estado()).toEqual({ arrancado: true, silenciado: true });
    expect(almacen.escrituras).toBe(0);
    sonido.tocar("comer");
    expect(audio.voces()).toHaveLength(0);
  });

  test("Activo: suena; V lo quita y deja de sonar; V otra vez lo devuelve y suena", () => {
    const { sonido, audio } = arrancado();
    sonido.tocar("comer");
    expect(audio.toques()).toHaveLength(1);
    sonido.alternar();
    expect(sonido.estado().silenciado).toBe(true);
    audio.avanzar(1);
    sonido.tocar("comer");
    expect(audio.toques()).toHaveLength(1);
    sonido.alternar();
    expect(sonido.estado().silenciado).toBe(false);
    sonido.tocar("comer");
    expect(audio.toques()).toHaveLength(2);
  });

  test("un gesto con el sonido silenciado no lo devuelve", () => {
    const { sonido } = arrancado();
    sonido.alternar();
    sonido.gesto();
    expect(sonido.estado().silenciado).toBe(true);
  });

  test("el estado es el mismo objeto mientras no cambia, y los oyentes oyen cada cambio", () => {
    const { sonido } = crearSonidoDePrueba();
    const antes = sonido.estado();
    expect(sonido.estado()).toBe(antes);
    let avisos = 0;
    const dejar = sonido.suscribir(() => {
      avisos += 1;
    });
    sonido.gesto();
    sonido.gesto();
    expect(avisos).toBe(1);
    sonido.alternar();
    expect(avisos).toBe(2);
    dejar();
    sonido.alternar();
    expect(avisos).toBe(2);
  });

  test.each([
    [null, false],
    ["activo", false],
    ["silenciado", true],
    ["otra cosa", false],
    ["", false],
  ])("lo recordado %j empieza silenciado: %s", (guardado, silenciado) => {
    expect(crearSonidoDePrueba({ guardado }).sonido.estado().silenciado).toBe(silenciado);
  });
});

describe("sonido: nada falla ni da error", () => {
  test.each([
    ["no hay Web Audio", { sinWebAudio: true }],
    ["crear el contexto lanza", { fallaAlCrear: true }],
  ])("%s: arrancar y tocar no lanzan, y no suena nada", (_, opciones) => {
    const { sonido, creados } = crearSonidoDePrueba(opciones);
    sonido.gesto();
    for (const efecto of EFECTOS) {
      sonido.tocar(efecto);
    }
    sonido.alternar();
    expect(creados()).toBe(0);
    expect(sonido.estado()).toEqual({ arrancado: true, silenciado: true });
  });

  test("reanudar el contexto se rechaza: sin error (ni promesa sin atender)", async () => {
    const { sonido } = crearSonidoDePrueba({ rechaza: true });
    sonido.gesto();
    sonido.alternar();
    await Promise.resolve();
    await Promise.resolve();
    expect(sonido.estado().arrancado).toBe(true);
  });

  test("el almacenamiento bloqueado: empieza activo y V alterna en memoria sin lanzar", () => {
    const { sonido } = crearSonidoDePrueba({ almacenBloqueado: true });
    expect(sonido.estado().silenciado).toBe(false);
    sonido.alternar();
    expect(sonido.estado().silenciado).toBe(true);
    sonido.alternar();
    expect(sonido.estado().silenciado).toBe(false);
  });
});

describe("sonido: efectos cortos y sin molestar", () => {
  test("el mismo efecto no se repite antes de 0,1 s (la autorrepetición de una tecla)", () => {
    const { sonido, audio } = arrancado();
    sonido.tocar("girar");
    sonido.tocar("girar");
    expect(audio.toques()).toHaveLength(1);
    audio.avanzar(0.099);
    sonido.tocar("girar");
    expect(audio.toques()).toHaveLength(1);
    audio.avanzar(0.001);
    sonido.tocar("girar");
    expect(audio.toques()).toHaveLength(2);
  });

  test("otro efecto en el mismo instante sí suena", () => {
    const { sonido, audio } = arrancado();
    sonido.tocar("girar");
    sonido.tocar("comer");
    expect(audio.toques()).toHaveLength(2);
  });

  test("el máximo de 6 cuenta efectos, no notas: «fin» y «nuevo récord» tocan todas sus notas", () => {
    const { sonido, audio } = arrancado();
    // Seis efectos a la vez (varias notas y capas en total, más de seis voces).
    for (const efecto of ["comer", "girar", "linea", "disparo", "explosion", "bandera"] as const) {
      sonido.tocar(efecto);
    }
    expect(audio.toques()).toHaveLength(6);
    expect(audio.voces().length).toBeGreaterThan(6);
    // El séptimo, corriente, se descarta…
    sonido.tocar("mina");
    expect(audio.toques()).toHaveLength(6);
    // …pero «fin» y «nuevo récord» suenan enteros.
    sonido.tocar("fin");
    sonido.tocar("record");
    const toques = audio.toques();
    expect(toques).toHaveLength(8);
    expect(toques[6]?.voces.map((voz) => voz.frecuencias[0])).toEqual([392, 329.63, 261.63]);
    expect(toques[7]?.voces.map((voz) => voz.frecuencias[0])).toEqual([
      523.25, 659.26, 783.99, 1046.5,
    ]);
  });

  test("con el contexto sin correr (el reloj parado) no se acumulan efectos que suenen todos juntos al reanudar", () => {
    const { sonido, audio } = arrancado({ corre: false });
    expect(audio.state).toBe("suspended");
    sonido.tocar("comer");
    sonido.tocar("disparo");
    sonido.tocar("explosion");
    expect(audio.toques()).toHaveLength(1);
    // «Fin de partida» y «nuevo récord» no se descartan nunca.
    sonido.tocar("fin");
    expect(audio.toques()).toHaveLength(2);
  });

  test("al acabar un efecto deja sitio: con los seis acabados, vuelve a sonar otro", () => {
    const { sonido, audio } = arrancado();
    for (const efecto of ["comer", "girar", "linea", "disparo", "explosion", "bandera"] as const) {
      sonido.tocar(efecto);
    }
    audio.avanzar(1);
    sonido.tocar("mina");
    expect(audio.toques()).toHaveLength(7);
  });
});

describe("sonido: V calla al instante lo que suena o está programado", () => {
  test("«nuevo récord», programado 0,3 s después, se corta con una bajada corta y no vuelve", () => {
    const { sonido, audio } = arrancado();
    audio.avanzar(5);
    sonido.tocar("record");
    audio.avanzar(0.05);
    sonido.alternar();
    const [toque] = audio.toques();
    const ahora = 5.05;
    for (const voz of toque?.voces ?? []) {
      // La ganancia del efecto se cancela y baja a 0 en 20 ms: sin chasquido.
      expect(voz.efecto.map((evento) => evento.orden)).toEqual(["cancelar", "valor", "lineal"]);
      expect(voz.efecto[2]?.valor).toBe(0);
      expect(voz.efecto[2]?.tiempo).toBeCloseTo(ahora + 0.02, 9);
      // Y la fuente se para justo después de bajar; las notas aún sin empezar no llegan a sonar.
      expect(voz.parada).toBeCloseTo(ahora + 0.03, 9);
      expect(voz.parada).toBeLessThan(voz.inicio);
    }
    // Lo cortado no vuelve al devolver el sonido: nada reactiva su ganancia ni retrasa su parada.
    audio.avanzar(0.001);
    sonido.alternar();
    expect(sonido.estado().silenciado).toBe(false);
    for (const voz of toque?.voces ?? []) {
      expect(voz.efecto).toHaveLength(3);
      expect(voz.parada).toBeCloseTo(ahora + 0.03, 9);
    }
    // La maestra no se toca: lo nuevo suena con su ganancia de siempre.
    expect(audio.ganancias[0]?.gain.eventos).toEqual([]);
    sonido.tocar("comer");
    expect(audio.toques()).toHaveLength(2);
  });

  test("lo que ya suena al quitar el sonido (varias capas) también se corta", () => {
    const { sonido, audio } = arrancado();
    sonido.tocar("mina");
    sonido.tocar("fin");
    sonido.alternar();
    for (const voz of audio.voces()) {
      expect(voz.efecto.at(-1)).toMatchObject({ orden: "lineal", valor: 0 });
      expect(voz.parada).toBeCloseTo(0.03, 9);
    }
  });

  test("si una fuente falla al pararla, las demás del efecto se paran igual", () => {
    const { sonido, audio } = arrancado();
    sonido.tocar("record");
    const primera = audio.osciladores[0];
    if (!primera) {
      throw new Error("«nuevo récord» tiene que crear osciladores");
    }
    primera.stop = () => {
      throw new Error("ya parada");
    };
    sonido.alternar();
    for (const voz of audio.voces().slice(1)) {
      expect(voz.parada).toBeCloseTo(0.03, 9);
    }
  });

  test("lo que ya acabó no se toca al quitar el sonido", () => {
    const { sonido, audio } = arrancado();
    sonido.tocar("girar");
    audio.avanzar(1);
    sonido.alternar();
    expect(audio.voces()[0]?.efecto).toEqual([]);
  });
});

describe("sonido: sin ficheros de audio", () => {
  const WEB = join(dirname(fileURLToPath(import.meta.url)), "..");
  const AUDIO = new Set([
    ".mp3",
    ".wav",
    ".ogg",
    ".oga",
    ".opus",
    ".flac",
    ".aac",
    ".m4a",
    ".weba",
    ".mid",
    ".midi",
    ".aif",
    ".aiff",
    ".wma",
    ".amr",
  ]);

  /** Los ficheros de audio bajo una carpeta (por la extensión), sin entrar en `node_modules`. */
  function audiosEn(carpeta: string): string[] {
    return readdirSync(carpeta, { recursive: true, withFileTypes: true })
      .filter((entrada) => entrada.isFile() && AUDIO.has(extname(entrada.name).toLowerCase()))
      .map((entrada) => join(entrada.parentPath, entrada.name))
      .filter((ruta) => !ruta.split("/").includes("node_modules"));
  }

  test("no hay ninguno en web/ (con su carpeta construida web/dist/client, si existe)", () => {
    expect(audiosEn(WEB)).toEqual([]);
  });

  test("el detector reconoce un fichero de audio por su extensión", () => {
    expect(AUDIO.has(extname("explosion.WAV").toLowerCase())).toBe(true);
    expect(AUDIO.has(extname("mueble.png").toLowerCase())).toBe(false);
  });
});
