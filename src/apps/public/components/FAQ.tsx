import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { HiPlus, HiMinus } from 'react-icons/hi';
import { useGsapReveal, sectionTimeline } from '../hooks/useGsapReveal';
import { tituloVivo } from '../hooks/vida';
import './FAQ.css';

const FAQS_B2C = [
  {
    id: 1,
    q: '¿Cómo calculo mi huella de carbono?',
    a: 'Ingresa tu vuelo: origen, destino, clase de cabina y número de pasajeros. Obtienes el resultado al instante en kg de CO₂e, calculado con los factores oficiales DEFRA 2025.',
  },
  {
    id: 2,
    q: '¿Qué es la compensación de carbono?',
    a: 'Es invertir en proyectos verificados que reducen o capturan emisiones (reforestación, energías renovables, conservación) para equilibrar tu propio impacto.',
  },
  {
    id: 6,
    q: '¿Cuánto cuesta compensar un viaje?',
    a: 'Depende de tu vuelo y del proyecto que elijas: cada proyecto tiene su propio precio por tonelada. La calculadora te muestra el monto exacto antes de pagar.',
  },
  {
    id: 7,
    q: '¿Recibo un certificado?',
    a: 'Sí, recibes un certificado digital con código único y sello de integridad SHA-256 verificable públicamente al instante. De forma opcional, también puedes registrarlo como NFT en Polygon bajo custodia de CompensaTuViaje y reclamarlo cuando quieras a tu propia wallet. Las empresas reciben certificados corporativos con el detalle del impacto.',
  },
  {
    id: 5,
    q: '¿Qué hacen con mis datos?',
    a: 'Tus datos viajan cifrados (HTTPS) y los tratamos según la ley chilena de protección de datos personales. Solo los compartimos con quienes necesitamos para operar, como el procesador de pagos. El detalle está en nuestra Política de Privacidad.',
  },
];

const FAQS_B2B = [
  {
    id: 101,
    q: '¿Cómo calculo la huella corporativa?',
    a: 'Sube a la plataforma los vuelos de tu equipo y obtienes el cálculo agregado según el GHG Protocol.',
  },
  {
    id: 102,
    q: '¿Qué tipo de certificados entregan a empresas?',
    a: 'Entregamos certificados corporativos emitidos por CompensaTuViaje, que respaldan tus aportes en reportes ESG y memorias de sostenibilidad. No corresponden a créditos de carbono de registros internacionales.',
  },
  {
    id: 103,
    q: '¿Podemos integrar la API a nuestro sistema de reservas?',
    a: 'Hoy la carga de viajes se hace subiendo los archivos de tu agencia (Excel o CSV). Si necesitas una integración directa con tu sistema de reservas, escríbenos y la evaluamos contigo.',
  },
  {
    id: 104,
    q: '¿Los proyectos tienen beneficios tributarios?',
    a: 'No ofrecemos beneficios tributarios directos. Los certificados sirven como respaldo de tus aportes en reportes de sostenibilidad; si un aporte tiene efectos tributarios depende de tu caso, así que conviene revisarlo con tu asesor.',
  },
];

const FAQS_PARTNER = [
  {
    id: 201,
    q: 'Tengo un proyecto de sostenibilidad, ¿cómo puedo ser parte?',
    a: 'Si posees o gestionas un proyecto de reforestación, conservación, energías renovables u otro impacto ESG, puedes postular enviándonos un correo con la ficha técnica. Evaluamos factibilidad y metodologías de certificación.',
  },
  {
    id: 202,
    q: '¿Qué tipo de verificación requieren los proyectos?',
    a: 'Cada proyecto pasa por Veritas AI, nuestro proceso de verificación: agentes de IA revisan la documentación (titularidad, permisos, evidencia de impacto y coherencia de las cifras) y luego una persona de nuestro equipo la valida antes de aprobar la publicación.',
  },
  {
    id: 203,
    q: '¿Cómo reciben aportes los proyectos?',
    a: 'Tu proyecto se publica en nuestra plataforma para personas y empresas. Cada compensación queda registrada con su certificado y te liquidamos lo recaudado según el acuerdo firmado. No emitimos ni vendemos créditos de carbono de registros internacionales.',
  },
  {
    id: 204,
    q: '¿Qué costo tiene para el desarrollador del proyecto?',
    a: 'No cobramos costos de incorporación ni cuotas anuales. Cobramos una comisión según el volumen transado en la plataforma.',
  },
];

const PESTANAS = [
  { id: 'b2c', nombre: 'Viajeros' },
  { id: 'b2b', nombre: 'Empresas' },
  { id: 'partner', nombre: 'Partners' },
] as const;

const FAQ = () => {
  const [activeTab, setActiveTab] = useState<(typeof PESTANAS)[number]['id']>('b2c');
  const [openId, setOpenId] = useState<number | null>(1);
  const panelsRef = useRef<Map<number, HTMLDivElement>>(new Map());

  const scopeRef = useGsapReveal<HTMLElement>((root) => {
    const tl = sectionTimeline(root);

    tl.add(tituloVivo(root, '.faq-title'), 0.05);
    tl.from('.faq-tabs', { x: -120, opacity: 0, duration: 0.7 }, 0.2);
    // Las preguntas llegan por turnos desde un lado y del otro.
    tl.from('.faq-item', {
      x: (i: number) => (i % 2 ? 1 : -1) * Math.min(420, window.innerWidth * 0.6),
      skewX: (i: number) => (i % 2 ? -10 : 10),
      opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.09, clearProps: 'transform,opacity',
    }, 0.25);
    tl.from('.faq-cta', { y: 60, opacity: 0, duration: 0.7, ease: 'back.out(1.6)' }, 0.7);
  }, []);
  const pestanaPrevia = useRef(activeTab);

  const currentFaqs = activeTab === 'b2c' ? FAQS_B2C : activeTab === 'b2b' ? FAQS_B2B : FAQS_PARTNER;

  useEffect(() => {
    if (currentFaqs.length > 0) {
      setOpenId(currentFaqs[0].id);
    }

    // Solo al cambiar de pestaña: al montar ya corre la entrada de la sección.
    const cambio = pestanaPrevia.current !== activeTab;
    pestanaPrevia.current = activeTab;
    if (cambio && scopeRef.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const items = scopeRef.current.querySelectorAll('.faq-item');
      if (items.length > 0) {
        gsap.fromTo(
          items,
          { y: 35, autoAlpha: 0 },
          { 
            y: 0, 
            autoAlpha: 1, 
            stagger: 0.06, 
            duration: 0.5, 
            ease: 'power3.out',
            clearProps: 'transform,opacity' 
          }
        );
      }
    }
  }, [activeTab]);

  // Animar apertura/cierre del panel con GSAP
  useEffect(() => {
    panelsRef.current.forEach((panel, id) => {
      const isOpen = openId === id;
      gsap.to(panel, {
        height: isOpen ? 'auto' : 0,
        autoAlpha: isOpen ? 1 : 0,
        duration: 0.4,
        ease: 'power3.out',
      });
    });
  }, [openId]);

  const toggle = (id: number) => setOpenId((curr) => (curr === id ? null : id));

  const moverPestana = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const actual = PESTANAS.findIndex((p) => p.id === activeTab);
    const destino = { ArrowRight: actual + 1, ArrowLeft: actual - 1, Home: 0, End: PESTANAS.length - 1 }[e.key];
    if (destino === undefined) return;
    e.preventDefault();
    const { id } = PESTANAS[(destino + PESTANAS.length) % PESTANAS.length];
    setActiveTab(id);
    e.currentTarget.querySelector<HTMLElement>(`#faq-tab-${id}`)?.focus();
  };

  return (
    <section ref={scopeRef} className="faq-section" id="faq">
      <div className="faq-container">
        <header className="faq-header">
          <h2 className="faq-title">Preguntas frecuentes</h2>
        </header>

        <div className="faq-tabs ctv-reveal" role="tablist" aria-label="Preguntas según quién eres" onKeyDown={moverPestana}>
          {PESTANAS.map(({ id, nombre }) => (
            <button
              key={id}
              id={`faq-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              aria-controls="faq-panel"
              tabIndex={activeTab === id ? 0 : -1}
              className={`faq-tab ${activeTab === id ? 'faq-tab--active' : ''}`}
              onClick={() => setActiveTab(id)}
            >
              {nombre}
            </button>
          ))}
        </div>

        <div id="faq-panel" role="tabpanel" aria-labelledby={`faq-tab-${activeTab}`}>
        <ul className="faq-list">
          {currentFaqs.map((f) => {
            const isOpen = openId === f.id;
            return (
              <li key={f.id} className={`faq-item ${isOpen ? 'faq-item--open' : ''}`}>
                <button
                  type="button"
                  className="faq-item__head"
                  onClick={() => toggle(f.id)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-respuesta-${f.id}`}
                >
                  <span className="faq-item__q">{f.q}</span>
                  <span className="faq-item__icon" aria-hidden="true">
                    {isOpen ? <HiMinus /> : <HiPlus />}
                  </span>
                </button>

                <div
                  id={`faq-respuesta-${f.id}`}
                  className="faq-item__panel"
                  ref={(el) => {
                    if (el) panelsRef.current.set(f.id, el);
                    else panelsRef.current.delete(f.id);
                  }}
                  style={{ height: isOpen ? 'auto' : 0, opacity: isOpen ? 1 : 0, overflow: 'hidden' }}
                >
                  <p className="faq-item__a">{f.a}</p>
                </div>
              </li>
            );
          })}
        </ul>
        </div>

        <div className="faq-cta">
          <p className="faq-cta__text">¿Te queda otra duda?</p>
          <Link to="/contacto" className="faq-cta__link" data-magnetic>
            Escríbenos
          </Link>
        </div>
      </div>
    </section>
  );
};

export default FAQ;
