import { useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import ClipVivo from '../components/ClipVivo';
import { useDarkHeaderOver } from '../hooks/useHeaderTheme';
import Footer from '../components/Footer';
import { gsap, onRevealCleanup, sectionTimeline, useGsapReveal } from '../hooks/useGsapReveal';
import { enterFrom, parallax } from '../hooks/motion';
import { tituloVivo } from '../hooks/vida';
import { useSeo } from '../../../shared/utils/useSeo';
import { PUBLIC_SEO } from '../../../shared/config/publicSeo';
import '../components/landing/boton.css';
import './PartnersGuidePage.css';

const CORREO = 'partners@compensatuviaje.com';

const POSTULACION = `mailto:${CORREO}?subject=${encodeURIComponent('Postulación de proyecto ambiental')}&body=${encodeURIComponent(
  ['Organización:', 'Tipo de proyecto:', 'Ubicación:', 'Etapa en que está:', 'Documentos que ya tienen:'].join('\n\n'),
)}`;

const TIPOS = [
  'Reforestación',
  'Conservación',
  'Energía renovable',
  'Agricultura sostenible',
  'Gestión de residuos',
  'Agua limpia',
];

const PASOS = [
  {
    titulo: 'Recibes tu acceso por correo',
    texto: 'El ingreso es por invitación. Nuestro equipo crea la cuenta y envía una contraseña temporal al correo de contacto de tu organización.',
  },
  {
    titulo: 'Cambias la contraseña temporal',
    texto: 'En tu primer ingreso eliges una propia, de al menos 8 caracteres.',
  },
  {
    titulo: 'Completas los datos de tu organización',
    texto: 'Subes el logo y los datos de contacto, y registras la cuenta bancaria donde recibirás los pagos.',
  },
  {
    titulo: 'Verificamos tu organización',
    texto: 'Envías un PDF de hasta 10 MB con tu documentación. Un sistema con IA evalúa lo legal, lo financiero, lo técnico y tus referencias; después decide una persona del equipo.',
  },
  {
    titulo: 'Cargas tu proyecto',
    texto: 'Lo guardas como borrador y lo editas cuanto necesites. Cuando está completo, lo envías a revisión con sus documentos técnicos.',
  },
  {
    titulo: 'El proyecto se publica',
    texto: 'Una vez aprobado, viajeros y empresas pueden elegirlo. Cada mes subes evidencia del avance, y el pago se libera cuando la aprobamos.',
  },
];

const PREGUNTAS = [
  {
    q: '¿Cuánto demora la verificación de mi organización?',
    a: 'La evaluación automática suele terminar en algunas horas. Después una persona revisa el resultado, normalmente en 1 a 2 días hábiles.',
  },
  {
    q: '¿Qué pasa si rechazan mi documentación?',
    a: 'Te mostramos el motivo. Puedes corregirla y enviarla otra vez.',
  },
  {
    q: '¿Puedo editar un proyecto que ya envié?',
    a: 'Mientras está en revisión o activo, no. Puedes editarlo si está en borrador o si fue rechazado.',
  },
];

const PartnersGuidePage = () => {
  useSeo(PUBLIC_SEO['/aliados']);
  const [paso, setPaso] = useState(0);

  const heroRef = useGsapReveal<HTMLElement>((root) => {
    sectionTimeline(root, { scrollTrigger: undefined, delay: 0.1 })
      .add(tituloVivo(root, '.pg-hero__title'), 0)
      .add(enterFrom('.pg-hero__lead', 'left', { x: -60 }), 0.3)
      .add(enterFrom('.pg-hero__actions', 'left', { x: -60 }), 0.45);
    gsap.fromTo('.pg-hero__foto .clip', { scale: 1.12 }, {
      scale: 1, yPercent: 6, ease: 'none',
      scrollTrigger: { trigger: root, start: 'top top', end: 'bottom top', scrub: true },
    });
  }, []);

  useDarkHeaderOver(heroRef);

  const tiposRef = useGsapReveal<HTMLElement>((root) => {
    sectionTimeline(root)
      .add(enterFrom('.pg-tipos__title', 'left', { x: -60 }), 0)
      .from('.pg-tipos__lista li', { x: (i: number) => (i % 2 ? 140 : -140), opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.07 }, 0.1);
    parallax('.pg-tipos__foto', root, 40);
  }, []);

  const pasosRef = useGsapReveal<HTMLElement>((root) => {
    gsap.fromTo('.pg-ruta__avance', { scaleY: 0 }, {
      scaleY: 1, ease: 'none',
      scrollTrigger: { trigger: '.pg-ruta', start: 'top 55%', end: 'bottom 55%', scrub: 0.4 },
    });
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setPaso(Number((e.target as HTMLElement).dataset.paso))),
      { rootMargin: '-50% 0px -45% 0px' },
    );
    root.querySelectorAll('.pg-paso').forEach((el) => observer.observe(el));
    onRevealCleanup(() => observer.disconnect());
  }, []);

  const postularRef = useGsapReveal<HTMLElement>((root) => {
    sectionTimeline(root)
      .add(tituloVivo(root, '.pg-postular__title'), 0)
      .add(enterFrom('.pg-postular__accion', 'right', { x: 80 }), 0.25);
  }, []);

  return (
    <div className="pg-page">
      <Header transparentAtTop />
      <main>
        <section ref={heroRef} className="pg-hero">
          <div className="pg-hero__copy">
            <h1 className="pg-hero__title">Publica tu proyecto ambiental donde lo ven quienes viajan.</h1>
            <p className="pg-hero__lead">
              Personas y empresas miden aquí la huella de sus vuelos y eligen un proyecto para compensarla.
              El tuyo puede ser uno de ellos.
            </p>
            <div className="pg-hero__actions">
              <a href="#postular" className="ctv-boton ctv-boton--claro">Postular mi proyecto</a>
              <a href="#pasos" className="ctv-boton ctv-boton--linea-clara">Ver los 6 pasos</a>
            </div>
          </div>
          <div className="pg-hero__foto">
            <ClipVivo nombre="aliados" portada />
          </div>
        </section>

        <section ref={tiposRef} className="pg-tipos">
          <div className="pg-contenedor pg-tipos__grid">
            <div>
              <h2 className="pg-tipos__title">Qué proyectos buscamos</h2>
              <ul className="pg-tipos__lista">
                {TIPOS.map((tipo) => <li key={tipo}>{tipo}</li>)}
              </ul>
            </div>
            <figure className="pg-tipos__foto">
              <img src="/images/atacama_solar_park.webp" alt="Paneles solares en el desierto, con montañas al fondo" width={1376} height={768} loading="lazy" />
              <figcaption>Imagen referencial, creada con IA.</figcaption>
            </figure>
          </div>
        </section>

        <section ref={pasosRef} className="pg-pasos" id="pasos">
          <div className="pg-contenedor pg-pasos__grid">
            <header className="pg-pasos__cabeza">
              <h2 className="pg-pasos__title">De la invitación a tu proyecto publicado</h2>
              <p className="pg-pasos__lead">En tu panel ves en qué estado están tu cuenta y tus proyectos.</p>
              <p className="pg-pasos__cuenta" aria-hidden="true">
                <span key={paso}>{paso + 1}</span> de {PASOS.length}
              </p>
            </header>
            <div className="pg-ruta">
              <div className="pg-ruta__linea" aria-hidden="true"><div className="pg-ruta__avance" /></div>
              <ol className="pg-ruta__lista">
                {PASOS.map(({ titulo, texto }, i) => (
                  <li key={titulo} className={`pg-paso ${i <= paso ? 'pg-paso--hecho' : ''}`} data-paso={i}>
                    <span className="pg-paso__num" aria-hidden="true">{i + 1}</span>
                    <h3 className="pg-paso__title">{titulo}</h3>
                    <p className="pg-paso__texto">{texto}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section ref={postularRef} className="pg-postular" id="postular">
          <div className="pg-contenedor pg-postular__grid">
            <h2 className="pg-postular__title">Cuéntanos de tu proyecto</h2>
            <div className="pg-postular__accion">
              <p>
                Escríbenos con el tipo de proyecto, dónde está y en qué etapa va. Si cumple los requisitos,
                te enviamos la invitación. Solemos responder en 2 a 3 días hábiles.
              </p>
              <a href={POSTULACION} className="ctv-boton ctv-boton--claro">Escribir la postulación</a>
              <p className="pg-postular__correo">
                También puedes escribir directo a <a href={`mailto:${CORREO}`}>{CORREO}</a>
              </p>
            </div>
          </div>
        </section>

        <section className="pg-faq">
          <div className="pg-contenedor pg-faq__grid">
            <div>
              <h2 className="pg-faq__title">Antes de postular</h2>
              <Link to="/login?perfil=partner" className="ctv-boton ctv-boton--linea">Ya soy aliado, iniciar sesión</Link>
            </div>
            <div>
              {PREGUNTAS.map(({ q, a }) => (
                <div key={q} className="pg-faq__item">
                  <h3>{q}</h3>
                  <p>{a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default PartnersGuidePage;
