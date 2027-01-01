import React from 'react';
import { Link } from 'react-router-dom';
import { HiOutlineDocumentReport, HiOutlineCloudUpload, HiOutlineCode, HiCheck } from 'react-icons/hi';
import { gsap, onRevealCleanup, useGsapReveal, sectionTimeline } from '../hooks/useGsapReveal';
import { enterFrom } from '../hooks/motion';
import { rodarCifras, tituloVivo } from '../hooks/vida';
import { boletoDe, useFlight } from './howItWorks/flight';
import ClipVivo from './ClipVivo';
import ClampText from './landing/ClampText';
import './EnterpriseSuite.css';

const B2B_BENEFITS = [
  'Reportes con desglose Scope 3 (Categoría 6: viajes de negocio), útiles para informar bajo la NCG 461 de la CMF y la CSRD',
  'Certificados corporativos consolidados con el detalle de cada compensación',
];

const CAPACIDADES = [
  {
    Icono: HiOutlineCloudUpload,
    titulo: 'Carga masiva de itinerarios',
    texto: 'Sube los archivos Excel o CSV de tu agencia de viajes y obtén el cálculo consolidado.',
  },
  {
    Icono: HiOutlineDocumentReport,
    titulo: 'Resumen mensual para tus reportes CMF y CSRD',
    texto: 'Consulta en tu panel las emisiones de cada mes, calculadas con factores DEFRA documentados.',
  },
  {
    Icono: HiOutlineCode,
    titulo: 'Integraciones a medida',
    texto: 'Si necesitas conectar tu sistema de reservas, evaluamos la integración contigo.',
  },
];

export const EnterpriseSuite: React.FC = () => {
  const vuelo = useFlight();
  const { ruta, km, factor, total } = boletoDe(vuelo);
  const cuenta = [
    { etiqueta: 'Distancia', cifra: km },
    { etiqueta: 'Factor por km', cifra: factor },
    { etiqueta: 'Huella CO₂e', cifra: `${total} kg` },
  ];

  const scopeRef = useGsapReveal<HTMLElement>((root) => {
    // El panel está acostado y se levanta con el scroll mientras sus cifras
    // ruedan; el texto entra por la izquierda y las capacidades por la derecha.
    gsap.fromTo(
      '.es-panel',
      { rotationX: 48, y: 160, scale: 0.84, transformPerspective: 1200, transformOrigin: '50% 100%' },
      {
        rotationX: 0, y: 0, scale: 1, ease: 'power1.out',
        scrollTrigger: { trigger: '.es-grid', start: 'top 100%', end: 'top 30%', scrub: 0.6 },
      },
    );
    const tl = sectionTimeline(root)
      .add(tituloVivo(root, '.es-title'), 0.05)
      .add(enterFrom('.es-lede', 'left', { x: -60 }), 0.25)
      .add(enterFrom('.es-benefit-item', 'left', { x: -120, stagger: 0.1 }), 0.35)
      .add(enterFrom('.es-actions', 'left', { x: -60 }), 0.6)
      .from('.es-m', { x: (i: number) => [-120, 0, 120][i] ?? 0, y: (i: number) => (i === 1 ? -90 : 0), rotation: (i: number) => [-10, 0, 10][i] ?? 0, autoAlpha: 0, duration: 0.8, ease: 'back.out(1.5)', stagger: 0.08 }, 0.4)
      .add(enterFrom('.es-feature-item', 'right', { x: 110, stagger: 0.1 }), 0.6);
    root.querySelectorAll<HTMLElement>('.es-m-val').forEach((cifra, i) => {
      const { giro, devolver } = rodarCifras(cifra);
      onRevealCleanup(devolver);
      tl.add(giro, 0.6 + i * 0.12);
    });
  }, []);

  return (
    <section ref={scopeRef} className="es-section" id="empresas" aria-label="Soluciones corporativas de compensación para empresas">
      <div className="es-container">
        <ClipVivo nombre="empresas" className="es-clip" />
        <div className="es-grid">
          <div className="es-content">
            <h2 className="es-title">
              Automatiza la huella Scope 3 de los viajes de tu empresa.
            </h2>

            <ClampText className="es-lede" lines={3}>
              Mide las emisiones de los viajes de negocios de toda tu organización y contribuye a proyectos ambientales verificados.
              Los reportes sirven para el comité de sustentabilidad, la memoria anual y la auditoría.
            </ClampText>

            <ul className="es-benefits">
              {B2B_BENEFITS.map((b) => (
                <li key={b} className="es-benefit-item">
                  <HiCheck className="es-benefit-check" aria-hidden="true" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>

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
            <div className="es-panel__cabeza">
              <p className="es-panel__titulo">Así se calcula cada viaje de tu equipo</p>
              <p className="es-panel__vuelo">
                {vuelo.example ? 'Vuelo de ejemplo' : 'Tu vuelo de la calculadora'}, {ruta}
              </p>
              <dl className="es-metrics-row">
                {cuenta.map(({ etiqueta, cifra }) => (
                  <div key={etiqueta} className="es-m">
                    <dt className="es-m-label">{etiqueta}</dt>
                    {/* La clave repone el nodo al cambiar el vuelo: rodarCifras reemplaza su contenido. */}
                    <dd key={cifra} className="es-m-val">{cifra}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <ul className="es-features-list">
              {CAPACIDADES.map(({ Icono, titulo, texto }) => (
                <li key={titulo} className="es-feature-item">
                  <Icono className="es-f-icon" aria-hidden="true" />
                  <div className="es-f-text">
                    <h3>{titulo}</h3>
                    <p>{texto}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};

export default EnterpriseSuite;
