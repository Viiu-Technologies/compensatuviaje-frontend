import { useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Header from '../components/Header';
import { sectionTimeline, useGsapReveal } from '../hooks/useGsapReveal';
import { enterFrom } from '../hooks/motion';
import { tituloVivo } from '../hooks/vida';
import { useDarkHeaderOver } from '../hooks/useHeaderTheme';
import { useSeo } from '../../../shared/utils/useSeo';
import './NotFoundPage.css';

const SALIDAS = [
  { a: '/', nombre: 'Inicio' },
  { a: '/calculadora', nombre: 'Calculadora de vuelos' },
  { a: '/#verificar', nombre: 'Verificar un certificado' },
  { a: '/soporte', nombre: 'Soporte' },
];

const legible = (ruta: string) => {
  try {
    return decodeURI(ruta);
  } catch {
    return ruta;
  }
};

const NotFoundPage = () => {
  // Vercel responde 200 a cualquier ruta (SPA); el noindex evita que Google
  // indexe URLs inexistentes como páginas válidas (soft 404).
  useSeo({ title: 'Página no encontrada', noindex: true });
  const ruta = legible(useLocation().pathname);

  const mainRef = useRef<HTMLElement>(null);
  useDarkHeaderOver(mainRef);
  const contenidoRef = useGsapReveal<HTMLDivElement>((root) => {
    sectionTimeline(root, { scrollTrigger: undefined, delay: 0.1 })
      .add(tituloVivo(root, '.nf-title'), 0)
      .add(enterFrom('.nf-text', 'left', { x: -60 }), 0.3)
      .add(enterFrom('.nf-salidas > li', 'right', { x: 120, stagger: 0.09 }), 0.3);
  }, []);

  return (
    <>
      <Header transparentAtTop />
      <main ref={mainRef} className="nf-page">
        <img className="nf-foto" src="/clips/perdido.webp" alt="" width={1600} height={900} fetchPriority="high" />
        <div ref={contenidoRef} className="nf-inner">
          <div>
            <h1 className="nf-title">Esta página no existe</h1>
            <p className="nf-text">
              No encontramos <span className="nf-ruta">{ruta}</span>. Puede que el enlace esté mal escrito o que la
              página se haya movido.
            </p>
          </div>
          <ul className="nf-salidas" aria-label="Otras páginas">
            {SALIDAS.map((s) => (
              <li key={s.a}>
                <Link to={s.a}>{s.nombre}</Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </>
  );
};

export default NotFoundPage;
