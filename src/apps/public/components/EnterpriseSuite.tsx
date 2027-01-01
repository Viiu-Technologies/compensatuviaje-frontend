import React from 'react';
import { Link } from 'react-router-dom';
import { gsap, onRevealCleanup, useGsapReveal, sectionTimeline } from '../hooks/useGsapReveal';
import { enterFrom } from '../hooks/motion';
import { letrasVivas, SplitText } from '../hooks/vida';
import { flightKey, useFlight } from './howItWorks/flight';
import ClipVivo from './ClipVivo';
import CabinaEquipo from './empresas/CabinaEquipo';
import { cuentaDe, EQUIPO_DEL_VIDEO } from './empresas/equipo';
import './EnterpriseSuite.css';

const Marca = ({ children }: { children: string }) => <mark className="es-marca">{children}</mark>;

const CAPACIDADES = [
  {
    titulo: 'Carga masiva de itinerarios',
    texto: 'Sube los archivos Excel o CSV de tu agencia de viajes y obtén el cálculo consolidado.',
  },
  {
    titulo: 'Resumen mensual',
    texto: 'Consulta en tu panel las emisiones de cada mes, calculadas con factores DEFRA documentados, para tus reportes CMF y CSRD.',
  },
  {
    titulo: 'Integraciones a medida',
    texto: 'Si necesitas conectar tu sistema de reservas, evaluamos la integración contigo.',
  },
];

export const EnterpriseSuite: React.FC = () => {
  const vuelo = useFlight();
  const { kg } = cuentaDe(vuelo.km, vuelo.cabin, EQUIPO_DEL_VIDEO, vuelo.roundTrip);

  const scopeRef = useGsapReveal<HTMLElement>((root) => {
    const ancho = window.innerWidth;

    // Las líneas del título cruzan en sentidos opuestos y se encuentran en su lugar.
    root.querySelectorAll<HTMLElement>('.es-linea').forEach((linea, i) => {
      gsap.fromTo(
        linea,
        { x: (i % 2 ? 1 : -1) * ancho * 0.45 },
        { x: 0, ease: 'power2.out', scrollTrigger: { trigger: '.es-title', start: 'top 100%', end: 'top 45%', scrub: 0.5 } },
      );
      const corte = SplitText.create(linea.querySelectorAll('.es-letras'), { type: 'words,chars', aria: 'none' });
      onRevealCleanup(letrasVivas(linea, corte.chars as HTMLElement[], true));
    });

    // El marcador pasa por cada palabra clave cuando llega a la zona de lectura.
    root.querySelectorAll<HTMLElement>('.es-marca').forEach((marca) => {
      gsap.fromTo(
        marca,
        { '--es-marca': 0 },
        { '--es-marca': 1, ease: 'none', scrollTrigger: { trigger: marca, start: 'top 72%', end: 'top 50%', scrub: 0.4 } },
      );
    });

    // El video se abre hasta llenar la pantalla y queda de fondo mientras el panel sube sobre él.
    gsap.fromTo(
      '.es-fondo',
      { clipPath: 'inset(8% 20% 20% round 32px)' },
      { clipPath: 'inset(0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: '.es-escena', start: 'top 90%', end: 'top 0%', scrub: 0.4 } },
    );
    gsap.fromTo(
      '.es-clip > img, .es-clip > video',
      { scale: 1.2 },
      { scale: 1, ease: 'none', scrollTrigger: { trigger: '.es-escena', start: 'top bottom', end: 'bottom bottom', scrub: true } },
    );
    gsap.fromTo(
      '.es-velo',
      { opacity: 0 },
      { opacity: 1, ease: 'none', scrollTrigger: { trigger: '.es-grid', start: 'top 95%', end: 'top 50%', scrub: 0.3 } },
    );
    gsap.from('.es-tres > *', {
      x: -ancho * 0.25,
      opacity: 0,
      ease: 'power2.out',
      stagger: 0.2,
      scrollTrigger: { trigger: '.es-escena', start: 'top 45%', end: 'top 0%', scrub: 0.4 },
    });

    gsap.fromTo(
      '.es-panel',
      { rotationX: 42, y: 140, scale: 0.86, transformPerspective: 1200, transformOrigin: '50% 100%' },
      { rotationX: 0, y: 0, scale: 1, ease: 'power1.out', scrollTrigger: { trigger: '.es-grid', start: 'top 100%', end: 'top 35%', scrub: 0.6 } },
    );

    root.querySelectorAll<HTMLElement>('.es-cap').forEach((cap, i) => {
      gsap.from(cap.children, {
        x: (i % 2 ? 1 : -1) * Math.min(260, ancho * 0.3),
        opacity: 0,
        ease: 'power2.out',
        stagger: 0.15,
        scrollTrigger: { trigger: cap, start: 'top 98%', end: 'top 68%', scrub: 0.5 },
      });
    });

    const grilla = root.querySelector<HTMLElement>('.es-grid');
    if (grilla) {
      sectionTimeline(grilla)
        .add(enterFrom('.es-content > p', 'left', { x: -90, stagger: 0.12 }), 0.1)
        .add(enterFrom('.es-actions', 'left', { x: -60 }), 0.5);
    }
  }, []);

  return (
    <section ref={scopeRef} className="es-section" id="empresas" aria-label="Soluciones corporativas de compensación para empresas">
      <div className="es-container">
        <h2 className="es-title" aria-label="Automatiza la huella Scope 3 de los viajes de tu empresa">
          <span className="es-linea" aria-hidden="true"><span className="es-letras">Automatiza la huella</span></span>
          <span className="es-linea" aria-hidden="true"><Marca>Scope 3</Marca> <span className="es-letras">de los viajes</span></span>
          <span className="es-linea" aria-hidden="true"><span className="es-letras">de tu</span> <Marca>empresa</Marca></span>
        </h2>
      </div>

      <div className="es-escena">
        <div className="es-fondo">
          <ClipVivo nombre="empresas" className="es-clip" />
          <div className="es-velo" />
        </div>
        <div className="es-encima es-container">
          <p className="es-tres">
            <span>{`Tres personas de tu equipo, de ${vuelo.cityFrom} a ${vuelo.cityTo}${vuelo.roundTrip ? ', ida y vuelta' : ''}`}</span>
            <strong>{`${kg.toLocaleString('es-CL', { maximumFractionDigits: 0 })} kg CO₂e`}</strong>
          </p>
        <div className="es-grid">
          <div className="es-content">
            <p className="es-lede">
              Mide las emisiones de los viajes de negocios de toda tu organización y contribuye a proyectos ambientales verificados.
            </p>
            <p>
              Los reportes desglosan el <Marca>Scope 3</Marca>, Categoría 6, y sirven para informar bajo la{' '}
              <Marca>NCG 461</Marca> de la CMF y la <Marca>CSRD</Marca>.
            </p>
            <p>
              Cada compensación queda en un <Marca>certificado corporativo</Marca> consolidado, con su detalle, para el comité de
              sustentabilidad, la memoria anual y la auditoría.
            </p>
            <div className="es-actions">
              {/* El formulario de contacto vive en /contacto, no en la landing. */}
              <Link to="/contacto?asunto=b2b#contacto" className="es-btn es-btn--primary" data-magnetic>
                Pedir una reunión
              </Link>
              <Link to="/#calculadora" className="es-btn es-btn--ghost">
                Calcular un vuelo
              </Link>
            </div>
          </div>

          <div className="es-panel">
            {/* La clave reinicia el panel cuando llega otro vuelo de la calculadora. */}
            <CabinaEquipo key={flightKey(vuelo)} vuelo={vuelo} />
          </div>
        </div>

        </div>
      </div>

      <div className="es-container">
        <ul className="es-capacidades">
          {CAPACIDADES.map(({ titulo, texto }) => (
            <li key={titulo} className="es-cap">
              <h3>{titulo}</h3>
              <p>{texto}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default EnterpriseSuite;
