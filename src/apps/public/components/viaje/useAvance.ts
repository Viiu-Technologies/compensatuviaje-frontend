import { useEffect, useRef, type RefObject } from 'react';
import { registerSectionScroller, scrollToY } from '../../hooks/smoothScroll';
import { limitar } from './escenas';

/** Avance al que llega un enlace a la escena: con sus piezas ya en su lugar. */
const LLEGADA_ANCLA = 0.9;

/**
 * En una escena fijada, el comienzo está vacío porque las piezas todavía no
 * llegan. Un enlace a `id` lleva al punto donde ya se puede leer.
 */
export function useAnclaDeEscena(seccion: RefObject<HTMLElement | null>, activa: boolean, id?: string) {
  useEffect(() => {
    if (!activa || !id) return;
    return registerSectionScroller(id, (behavior) => {
      const el = seccion.current;
      if (!el) return;
      const recorrido = Math.max(0, el.offsetHeight - window.innerHeight);
      scrollToY(el.getBoundingClientRect().top + window.scrollY + recorrido * LLEGADA_ANCLA, behavior);
    });
  }, [seccion, activa, id]);
}

/**
 * Llama a `pintar(q)` con el avance (0 a 1) de una sección fijada, solo
 * mientras está en pantalla y el avance cambia. Con `activa` en false pinta
 * una vez el estado final. `clave`: al cambiar, vuelve a pintar.
 */
export function useAvance(
  seccion: RefObject<HTMLElement | null>,
  activa: boolean,
  clave: string,
  pintar: (q: number) => void,
) {
  const pintarRef = useRef(pintar);
  pintarRef.current = pintar;

  useEffect(() => {
    const el = seccion.current;
    if (!el) return;
    if (!activa) {
      const final = () => pintarRef.current(1);
      final();
      window.addEventListener('resize', final);
      return () => window.removeEventListener('resize', final);
    }
    let frame = 0;
    let previo = NaN;
    const ciclo = () => {
      const q = limitar(-el.getBoundingClientRect().top / Math.max(1, el.offsetHeight - window.innerHeight));
      if (q !== previo) {
        previo = q;
        pintarRef.current(q);
      }
      frame = requestAnimationFrame(ciclo);
    };
    const repintar = () => {
      previo = NaN;
    };
    pintarRef.current(0);
    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) frame = requestAnimationFrame(ciclo);
    });
    io.observe(el);
    window.addEventListener('resize', repintar);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      window.removeEventListener('resize', repintar);
    };
  }, [seccion, activa, clave]);
}
