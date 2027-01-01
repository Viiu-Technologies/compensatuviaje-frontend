import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import ClipVivo from '../../public/components/ClipVivo';
import { sectionTimeline, useGsapReveal } from '../../public/hooks/useGsapReveal';
import { enterFrom } from '../../public/hooks/motion';
import { tituloVivo } from '../../public/hooks/vida';
import { useSeo } from '../../../shared/utils/useSeo';
import '../../public/components/landing/boton.css';
import './Acceso.css';

interface AccesoLayoutProps {
  /** Título de la pestaña. */
  titulo: string;
  /** Frase sobre el video. No es el título de la página: ese va en `children`. */
  lema: string;
  detalle?: string;
  children: ReactNode;
}

/** Marco de las pantallas de acceso: el puente de embarque a un lado y el formulario al otro. */
const AccesoLayout = ({ titulo, lema, detalle, children }: AccesoLayoutProps) => {
  useSeo({ title: titulo });
  const ref = useGsapReveal<HTMLDivElement>((root) => {
    sectionTimeline(root, { scrollTrigger: undefined, delay: 0.1 })
      .add(tituloVivo(root, '.acc-lema'), 0)
      .add(enterFrom('.acc-detalle', 'left', { x: -60 }), 0.3)
      .add(enterFrom('.acc-form > *', 'right', { x: 70, stagger: 0.06 }), 0.1);
  }, []);

  return (
    <div ref={ref} className="acc-page">
      <div className="acc-panel">
        <ClipVivo nombre="login" className="clip--fondo" portada />
        <Link to="/" className="acc-logo">
          <img src="/images/brand/logo-horizontal-clean.svg" alt="CompensaTuViaje, ir al inicio" width={1117} height={240} />
        </Link>
        <div className="acc-panel__texto">
          <p className="acc-lema">{lema}</p>
          {detalle && <p className="acc-detalle">{detalle}</p>}
        </div>
      </div>
      <main className="acc-main">
        <div className="acc-form">{children}</div>
      </main>
    </div>
  );
};

export default AccesoLayout;
