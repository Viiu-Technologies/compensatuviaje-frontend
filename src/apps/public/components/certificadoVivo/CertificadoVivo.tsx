import { useEffect, useRef } from 'react';
import { gsap } from '../../hooks/useGsapReveal';
import './CertificadoVivo.css';

export type EstadoCertificado = 'ejemplo' | 'buscando' | 'valido' | 'invalido';

interface CertificadoVivoProps {
  estado: EstadoCertificado;
  /** Lo que la persona escribe en el buscador: se imprime en el certificado. */
  numero: string;
}

const PIE: Record<EstadoCertificado, string> = {
  ejemplo: 'Así es un certificado. Los datos son de ejemplo.',
  buscando: 'Buscando el certificado en nuestro registro.',
  valido: 'Certificado encontrado. En la imagen, solo el número es real.',
  invalido: 'No encontramos un certificado vigente con ese número.',
};

/**
 * El mismo certificado que emite la plataforma (certificateTemplate.js del backend),
 * impreso con datos de ejemplo. Sigue al puntero, muestra el número que se
 * escribe y pierde el sello si no existe.
 */
const CertificadoVivo = ({ estado, numero }: CertificadoVivoProps) => {
  const caja = useRef<HTMLElement>(null);
  const papel = useRef<HTMLDivElement>(null);
  const texto = numero.trim().toUpperCase().slice(0, 36);

  useEffect(() => {
    const zona = caja.current?.closest('section');
    if (!zona || !papel.current) return;
    if (!window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
    const girarY = gsap.quickTo(papel.current, 'rotationY', { duration: 0.9, ease: 'power3.out' });
    const girarX = gsap.quickTo(papel.current, 'rotationX', { duration: 0.9, ease: 'power3.out' });
    const mover = (e: PointerEvent) => {
      const r = zona.getBoundingClientRect();
      girarY(((e.clientX - r.left) / r.width - 0.5) * 22);
      girarX((0.5 - (e.clientY - r.top) / r.height) * 14);
    };
    const soltar = () => {
      girarY(0);
      girarX(0);
    };
    zona.addEventListener('pointermove', mover);
    zona.addEventListener('pointerleave', soltar);
    return () => {
      zona.removeEventListener('pointermove', mover);
      zona.removeEventListener('pointerleave', soltar);
      gsap.killTweensOf(papel.current);
    };
  }, []);

  return (
    <figure ref={caja} className={`cv cv--${estado}`}>
      <div className="cv-escena">
        <div ref={papel} className="cv-papel">
          <img
            className="cv-hoja"
            src="/images/certificado/ejemplo.webp"
            alt="Certificado de compensación de ejemplo, de Santiago a Punta Arenas, con número, código QR y proyecto"
            width={1500}
            height={1060}
            loading="lazy"
          />
          <span
            className="cv-numero"
            style={{ '--largo': Math.max(20, texto.length) } as React.CSSProperties}
            aria-hidden="true"
          >
            {texto || 'CERT-EJEMPLO'}
          </span>
          <span className="cv-sello" aria-hidden="true">
            {/* La clave repite la caída del sello con cada resultado. */}
            <img key={estado} src="/images/certificado/sello.webp" alt="" width={348} height={348} loading="lazy" />
          </span>
          {estado === 'buscando' && <span className="cv-luz" aria-hidden="true" />}
        </div>
      </div>
      <figcaption>{PIE[estado]}</figcaption>
    </figure>
  );
};

export default CertificadoVivo;
