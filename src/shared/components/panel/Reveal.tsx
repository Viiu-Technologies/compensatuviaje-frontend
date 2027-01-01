import React, { useLayoutEffect, useRef } from 'react';

/** Margen para lo que se pinta un instante después del bloque (las barras de recharts). */
const LATE_MS = 300;

/**
 * Anima la entrada de un bloque una sola vez, cuando llega a la pantalla.
 *
 * Escribe data-reveal directo en el DOM: "wait" (abajo, aún sin ver), "in"
 * (entrando) y "done". Las reglas están en motion.css. En "done" ya no se anima
 * nada, así que una fila que aparece después por un filtro no repite la entrada.
 */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    let timer = 0;
    let alive = true;
    const show = () => {
      el.dataset.reveal = 'in';
      const entering = (el.getAnimations?.({ subtree: true }) ?? []).filter((a) => a.effect?.getComputedTiming().endTime !== Infinity);
      Promise.allSettled(entering.map((a) => a.finished)).then(() => {
        if (alive) timer = window.setTimeout(() => { el.dataset.reveal = 'done'; }, LATE_MS);
      });
    };

    if (el.getBoundingClientRect().top < window.innerHeight) {
      show();
      return () => { alive = false; window.clearTimeout(timer); };
    }

    el.dataset.reveal = 'wait';
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        show();
      },
      { rootMargin: '0px 0px -24px 0px' },
    );
    io.observe(el);
    return () => {
      alive = false;
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  return ref;
}

interface RevealProps {
  as?: 'div' | 'section' | 'ul';
  className?: string;
  /** Entran los hijos, uno tras otro, en vez del bloque entero. */
  stagger?: boolean;
  children: React.ReactNode;
}

const Reveal: React.FC<RevealProps> = ({ as = 'div', className, stagger, children }) => {
  const ref = useReveal<HTMLElement>();
  return React.createElement(as, { ref, className, 'data-stagger': stagger ? '' : undefined }, children);
};

export default Reveal;
