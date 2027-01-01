import { useEffect, useRef, useState } from 'react';
import { gsap } from '../../hooks/useGsapReveal';
import { getSmoothScroller } from '../../hooks/smoothScroll';
import { useMedia } from '../viaje/useMedia';
import './CintaDestinos.css';

const CIUDADES = [
  ['PUQ', 'Punta Arenas'],
  ['LIM', 'Lima'],
  ['MIA', 'Miami'],
  ['MAD', 'Madrid'],
] as const;
const COPIAS = [0, 1, 2, 3];
/** Píxeles por segundo en reposo; el scroll los acelera. */
const PASO = 80;

/**
 * Dos cintas que corren en sentidos opuestos entre la historia del vuelo y los
 * proyectos: las ciudades de la ventanilla, cada una con su letra, y la
 * pregunta de la página. Es adorno: todo su texto ya está en otras secciones.
 */
const CintaDestinos = () => {
  const conMovimiento = useMedia('(prefers-reduced-motion: no-preference)');
  const [pausada, setPausada] = useState(false);
  const pausadaRef = useRef(pausada);
  pausadaRef.current = pausada;
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = caja.current;
    if (!el || !conMovimiento) return;
    const filas = [...el.querySelectorAll<HTMLElement>('.cd-fila')];
    const x = filas.map(() => 0);
    const mover = (_: number, dt: number) => {
      if (pausadaRef.current) return;
      const v = getSmoothScroller()?.velocity ?? 0;
      filas.forEach((fila, i) => {
        const ancho = fila.scrollWidth / COPIAS.length;
        if (!ancho) return;
        const sentido = (i ? 1 : -1) * (v < 0 ? -1 : 1);
        x[i] = gsap.utils.wrap(-ancho, 0, x[i] + (sentido * (PASO + Math.abs(v) * 45) * Math.min(dt, 60)) / 1000);
        fila.style.transform = `translate3d(${x[i]}px, 0, 0) skewX(${gsap.utils.clamp(-10, 10, v * 0.3)}deg)`;
      });
    };
    const io = new IntersectionObserver((avisos) => {
      gsap.ticker.remove(mover);
      if (avisos[avisos.length - 1].isIntersecting) gsap.ticker.add(mover);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      gsap.ticker.remove(mover);
      filas.forEach((fila) => fila.style.removeProperty('transform'));
    };
  }, [conMovimiento]);

  return (
    <div ref={caja} className="cd">
      <div aria-hidden="true">
        <div className="cd-fila">
          {COPIAS.map((n) => (
            <span key={n} className="cd-grupo">
              {CIUDADES.map(([code, nombre]) => (
                <span key={code} className="cd-ciudad" data-fuente={code}>{nombre}</span>
              ))}
            </span>
          ))}
        </div>
        <div className="cd-fila cd-fila--linea">
          {COPIAS.map((n) => (
            <span key={n} className="cd-grupo">
              <span>¿Cuánto pesa tu próximo vuelo?</span>
            </span>
          ))}
        </div>
      </div>
      {conMovimiento && (
        <button type="button" className="cd-pausa" onClick={() => setPausada((p) => !p)}>
          {pausada ? 'Reanudar cinta' : 'Pausar cinta'}
        </button>
      )}
    </div>
  );
};

export default CintaDestinos;
