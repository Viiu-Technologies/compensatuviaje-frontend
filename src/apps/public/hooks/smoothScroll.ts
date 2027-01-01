import type Lenis from 'lenis';

/**
 * Registro del scroll de la landing.
 *
 * · Lenis (scroll suave) solo vive mientras la landing está montada; fuera de
 *   ella `getSmoothScroller()` devuelve null y se usa el scroll nativo.
 * · Algunas anclas no se pueden alcanzar con scrollIntoView: la calculadora
 *   está dentro del hero pinneado y su posición real depende del ScrollTrigger.
 *   El hero registra aquí cómo llegar a ella.
 */

let lenis: Lenis | null = null;

export const setSmoothScroller = (instance: Lenis | null) => {
  lenis = instance;
};

export const getSmoothScroller = () => lenis;

/**
 * Ritmo de la rueda y del panel táctil. `adelanto` es cuánto puede ir el destino
 * por delante de lo que se ve, en pantallas: con `lerp` fija la velocidad máxima
 * (al bajar, 1,4 pantallas por segundo, y 1,2 en las escenas fijadas al scroll),
 * así un gesto fuerte no se salta las animaciones. Al subir ya se vieron: va más libre.
 */
const RITMO = {
  subir: { lerp: 0.1, adelanto: 0.7 },
  bajar: { lerp: 0.08, adelanto: 0.3 },
  escena: { lerp: 0.07, adelanto: 0.28 },
} as const;

/** Delta que deja el destino a no más de `maximo` px de lo que se ve. Nunca 0: Lenis soltaría el gesto al scroll nativo. */
export const limitarGesto = (delta: number, destino: number, visible: number, maximo: number) => {
  const adelanto = Math.min(maximo, Math.max(-maximo, destino - visible + delta));
  return visible + adelanto - destino || Math.sign(delta) * 0.01;
};

/** Hay una escena a la vista con recorrido por delante; incluye el paso de una a la siguiente. */
const enEscena = () =>
  [...document.querySelectorAll('[data-escena]')].some((el) => {
    const { top, bottom } = el.getBoundingClientRect();
    return top < window.innerHeight && bottom > window.innerHeight + 1;
  });

/** Tope de lo que avanza la página al soltar el dedo dentro de una escena, en pantallas. */
const IMPULSO = 0.9;
/** Cuánto sigue el impulso a la velocidad del dedo: px = (px por ms) × esto, como en iOS. */
const INERCIA_MS = 325;
/** Ventana para medir la velocidad: lo anterior al último tramo del gesto no cuenta. */
const MUESTRA_MS = 80;

type Muestra = { t: number; delta: number };

/** Píxeles que sigue la página al soltar, según los últimos movimientos del dedo. */
export const impulsoDelDedo = (muestras: Muestra[], t: number, maximo: number) => {
  const cerca = muestras.filter((m) => t - m.t <= MUESTRA_MS);
  if (cerca.length < 2) return 0; // el dedo se detuvo antes de soltar
  const duracion = Math.max(8, cerca[cerca.length - 1].t - cerca[0].t);
  const recorrido = cerca.slice(1).reduce((total, m) => total + m.delta, 0);
  return Math.max(-maximo, Math.min(maximo, (recorrido / duracion) * INERCIA_MS));
};

/**
 * El impulso nativo de un dedo cruza unas tres pantallas y se salta escenas
 * enteras. Al bajar por una escena lo maneja Lenis; en el resto de la página, y
 * al subir, queda el del teléfono. Se decide una vez por gesto, en su primer movimiento.
 */
let muestras: Muestra[] = [];
const ritmoDelDedo = (l: Lenis, deltaY: number, event: TouchEvent) => {
  if (event.type === 'touchstart') {
    muestras = [];
    l.options.syncTouch = enEscena();
  } else if (event.touches.length > 1) {
    l.options.syncTouch = false; // pellizco para ampliar
  } else if (event.type === 'touchmove' && deltaY) {
    if (!muestras.length) l.options.syncTouch = deltaY > 0 && enEscena();
    muestras.push({ t: event.timeStamp, delta: deltaY });
  } else if (event.type === 'touchend' && l.options.syncTouch && muestras.length) {
    const destino = l.animatedScroll + impulsoDelDedo(muestras, event.timeStamp, window.innerHeight * IMPULSO);
    // Después de que Lenis ponga su propio impulso, que no tiene tope.
    queueMicrotask(() => l.scrollTo(destino, { programmatic: false, lerp: 0.06 }));
  }
};

/** Opción `virtualScroll` de Lenis. */
export const ritmoDelGesto = (data: { deltaY: number; event: WheelEvent | TouchEvent }) => {
  if (!lenis) return true;
  if (data.event.type !== 'wheel') {
    ritmoDelDedo(lenis, data.deltaY, data.event as TouchEvent);
    return true;
  }
  if (!data.deltaY) return true;
  const { lerp, adelanto } = RITMO[data.deltaY < 0 ? 'subir' : enEscena() ? 'escena' : 'bajar'];
  lenis.options.lerp = lerp;
  data.deltaY = limitarGesto(data.deltaY, lenis.targetScroll, lenis.animatedScroll, window.innerHeight * adelanto);
  return true;
};

type SectionScroller = (behavior: ScrollBehavior) => void;
const scrollers = new Map<string, SectionScroller>();

/** Devuelve la función que deshace el registro (para el cleanup del efecto). */
export const registerSectionScroller = (id: string, fn: SectionScroller) => {
  scrollers.set(id, fn);
  return () => {
    if (scrollers.get(id) === fn) scrollers.delete(id);
  };
};

export const getSectionScroller = (id: string) => scrollers.get(id);

/** Lleva el scroll a `y` (px de documento) con Lenis si está activo. */
export const scrollToY = (y: number, behavior: ScrollBehavior = 'smooth') => {
  if (lenis && behavior === 'smooth') {
    lenis.scrollTo(y, { duration: 1.4 });
  } else {
    if (lenis) lenis.scrollTo(y, { immediate: true });
    else window.scrollTo({ top: y, behavior });
  }
};
