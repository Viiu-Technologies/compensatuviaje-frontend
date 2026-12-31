import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ClipVivo from '../components/ClipVivo';
import ContactSection from '../components/ContactSection';
import { sectionTimeline, useGsapReveal } from '../hooks/useGsapReveal';
import { enterFrom } from '../hooks/motion';
import { tituloVivo } from '../hooks/vida';
import { useDarkHeaderOver } from '../hooks/useHeaderTheme';
import { LEGAL, LEGAL_ROUTES } from '../../../shared/config/legal';
import { PUBLIC_SEO } from '../../../shared/config/publicSeo';
import { useSeo } from '../../../shared/utils/useSeo';
import '../components/landing/boton.css';
import './PaginaInterior.css';
import './SupportPage.css';

const TEMAS = [
  {
    id: 'acceso',
    corto: 'Entrar a mi cuenta',
    titulo: 'No puedo entrar a mi cuenta',
    cuerpo: (
      <>
        <p>
          Entra con la misma cuenta que usaste la primera vez, sea Google, Apple o correo. Si elegiste ocultar tu correo
          con Apple, vuelve a entrar con Apple. Así conservas tus trayectos y certificados.
        </p>
        <p>Si aun así no puedes, escríbenos desde el correo de tu cuenta.</p>
        <Link to="/forgot-password" className="ctv-enlace">Recuperar la contraseña de una cuenta con correo</Link>
      </>
    ),
  },
  {
    id: 'trayectos',
    corto: 'Trayectos y GPS',
    titulo: 'La app no mide mi trayecto o lo deja abierto',
    cuerpo: (
      <>
        <p>
          Para medir la distancia y el modo de transporte, la app necesita permiso de ubicación y de movimiento mientras
          registras el recorrido. Revísalos en los ajustes de tu teléfono Android o iPhone.
        </p>
        <p>Después comprueba tu conexión: el trayecto tiene que sincronizarse.</p>
        <Link to={`${LEGAL_ROUTES.privacy}#ubicacion`} className="ctv-enlace">Cómo usamos tu ubicación</Link>
      </>
    ),
  },
  {
    id: 'pagos',
    corto: 'Pagos y certificados',
    titulo: 'Mi pago quedó pendiente o no encuentro mi certificado',
    cuerpo: (
      <>
        <p>
          Tus cálculos y certificados son los mismos en Android, iPhone y la web. Puedes buscar cualquier certificado por
          su número en el <Link to="/#verificar" className="ctv-enlace">verificador público</Link>.
        </p>
        <p>
          Si un pago con Webpay quedó pendiente o quieres un reembolso, escríbenos con la fecha aproximada y el correo de
          tu cuenta.
        </p>
        <Link to={LEGAL_ROUTES.refunds} className="ctv-enlace">Política de reembolsos</Link>
      </>
    ),
  },
  {
    id: 'eliminar-cuenta',
    corto: 'Eliminar mi cuenta',
    titulo: 'Quiero eliminar mi cuenta',
    cuerpo: (
      <>
        <p>
          Puedes hacerlo desde la app, desde la web o con una solicitud sin iniciar sesión. Si entraste con Apple, la app
          te pedirá confirmar con tu Apple ID.
        </p>
        <Link to="/eliminar-cuenta" className="ctv-enlace">Ver los pasos y qué datos se conservan</Link>
      </>
    ),
  },
];

const SupportPage = () => {
  useSeo(PUBLIC_SEO['/soporte']);
  const { hash } = useLocation();
  const pedido = TEMAS.find((t) => `#${t.id}` === hash)?.id;
  const [abierto, setAbierto] = useState<string | null>(pedido ?? TEMAS[0].id);

  useEffect(() => {
    if (!pedido) window.scrollTo(0, 0);
    else {
      setAbierto(pedido);
      document.getElementById(pedido)?.scrollIntoView();
    }
  }, [pedido]);

  const irA = (id: string) => {
    setAbierto(id);
    const tema = document.getElementById(id);
    tema?.querySelector('summary')?.focus({ preventScroll: true });
    tema?.scrollIntoView({ block: 'center' });
  };

  const heroRef = useGsapReveal<HTMLElement>((root) => {
    sectionTimeline(root, { scrollTrigger: undefined, delay: 0.1 })
      .add(tituloVivo(root, '.pi-title'), 0)
      .add(enterFrom('.pi-lead', 'left', { x: -60 }), 0.3)
      .add(enterFrom('.sp-atajos button', 'right', { x: 90, stagger: 0.07 }), 0.35);
  }, []);
  useDarkHeaderOver(heroRef);

  const temasRef = useGsapReveal<HTMLElement>((root) => {
    sectionTimeline(root)
      .add(tituloVivo(root, '.pi-h2'), 0)
      .add(enterFrom('.pi-pregunta', 'right', { x: 70, stagger: 0.08 }), 0.1);
  }, []);

  return (
    <div className="pi-page">
      <Header transparentAtTop />
      <main>
        <section ref={heroRef} className="pi-hero">
          <ClipVivo nombre="soporte" className="clip--fondo" portada />
          <div className="pi-container">
            <h1 className="pi-title">¿Qué necesitas resolver?</h1>
            <p className="pi-lead">Ayuda para la app de {LEGAL.brand} en Android y iPhone, y para la web.</p>
            <div className="sp-atajos">
              {TEMAS.map((t) => (
                <button key={t.id} type="button" className="ctv-boton ctv-boton--claro" onClick={() => irA(t.id)}>
                  {t.corto}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section ref={temasRef} className="pi-section">
          <div className="pi-container pi-dos">
            <div>
              <h2 className="pi-h2">Guías rápidas</h2>
              <p className="pi-texto">
                Sobre la huella y los factores, mira las{' '}
                <Link to="/#faq" className="ctv-enlace">preguntas frecuentes</Link> o la{' '}
                <Link to="/metodologia" className="ctv-enlace">metodología</Link>.
              </p>
            </div>
            <div>
              {TEMAS.map((t) => (
                <details key={t.id} id={t.id} className="pi-pregunta sp-tema" open={abierto === t.id}>
                  <summary
                    onClick={(e) => {
                      e.preventDefault();
                      setAbierto((id) => (id === t.id ? null : t.id));
                    }}
                  >
                    {t.titulo}
                  </summary>
                  <div className="pi-pregunta__cuerpo">{t.cuerpo}</div>
                </details>
              ))}
            </div>
          </div>
        </section>

        <div className="pi-section--tinted">
          <ContactSection
            defaultSubject="soporte_tecnico"
            contactEmail={LEGAL.emails.support}
            sectionId="formulario-soporte"
            title="Cuéntanos qué pasó"
            lede="Dinos qué teléfono usas y qué intentabas hacer. Te respondemos en menos de 24 horas hábiles."
          />
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default SupportPage;
