import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { gsap, onRevealCleanup, useGsapReveal, sectionTimeline } from '../hooks/useGsapReveal';
import { letrasVivas, SplitText } from '../hooks/vida';
import { LEGAL, LEGAL_ROUTES, ownerLine } from '../../../shared/config/legal';
import { subscribeToNewsletter } from '../services/newsService';
import './Footer.css';
import AppDownload from './AppDownload';

// Rutas absolutas: el pie también se usa fuera de la landing. Las anclas /#… las
// resuelve el Header.
const SECTIONS = [
  {
    title: 'Mide y compensa',
    links: [
      { label: 'Calculadora de vuelos', href: '/calculadora' },
      { label: 'Proyectos', href: '/#proyectos' },
      { label: 'Verificar un certificado', href: '/#verificar' },
      { label: 'Metodología', href: '/metodologia' },
      { label: 'Preguntas frecuentes', href: '/#faq' },
      { label: 'Blog', href: '/blog' },
    ],
  },
  {
    title: 'Trabaja con nosotros',
    links: [
      { label: 'Empresas', href: '/#empresas' },
      { label: 'Aliados', href: '/aliados' },
      { label: 'Prensa', href: `mailto:${LEGAL.emails.contact}?subject=Prensa` },
      { label: 'Contacto', href: '/contacto' },
      { label: 'Soporte', href: '/soporte' },
    ],
  },
];

const LEGALES = [
  { label: 'Términos y condiciones', href: LEGAL_ROUTES.terms },
  { label: 'Privacidad', href: LEGAL_ROUTES.privacy },
  { label: 'Reembolsos y retracto', href: LEGAL_ROUTES.refunds },
  { label: 'Cookies', href: LEGAL_ROUTES.cookies },
  { label: 'Eliminar cuenta', href: '/eliminar-cuenta' },
];

interface FooterProps {
  /**
   * Telón: la sección anterior termina en un borde redondeado y, al subir, deja
   * ver el pie, que llega desde atrás. Solo donde la sección anterior tiene el
   * fondo claro de la página (la landing).
   */
  curtain?: boolean;
}

const Footer = ({ curtain = false }: FooterProps) => {
  const year = new Date().getFullYear();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  // Misma lista que el boletín del blog: doble opt-in, el backend solo envía
  // el correo de confirmación.
  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus('sending');
    const res = await subscribeToNewsletter(email.trim());
    setMessage(res.message);
    setStatus(res.ok ? 'done' : 'error');
    if (res.ok) setEmail('');
  };

  const scopeRef = useGsapReveal<HTMLElement>((root) => {
    const tl = sectionTimeline(root);
    // Las letras del cierre caen y rebotan; después el puntero las empuja.
    const titulo = root.querySelector<HTMLElement>('.ft-display');
    if (titulo) {
      const { chars } = SplitText.create(titulo, { type: 'words,chars' });
      let soltar = () => {};
      onRevealCleanup(() => soltar());
      tl.from(chars, {
        y: () => gsap.utils.random(-320, -120),
        rotation: () => gsap.utils.random(-90, 90),
        autoAlpha: 0, duration: 1.2, ease: 'bounce.out', stagger: { amount: 0.8, from: 'random' },
        onComplete: () => {
          soltar();
          soltar = letrasVivas(titulo, chars as HTMLElement[], true);
        },
      }, 0);
    }
    if (root.querySelector('.ft-newsletter')) tl.from('.ft-newsletter', { y: 12, opacity: 0 }, 0.15);
    tl.from('.ft-col', { y: 10, opacity: 0, stagger: 0.05 }, 0.2);
    tl.from('.ft-bottom > *', { y: 8, autoAlpha: 0, stagger: 0.05, duration: 0.4 }, 0.3);

    // Telón: el contenido sube más lento que la página mientras el pie entra,
    // como si la sección anterior se levantara y lo dejara al descubierto.
    if (curtain) {
      gsap.fromTo(
        '.ft-footer-container',
        { y: -140 },
        { y: 0, ease: 'none', scrollTrigger: { trigger: root, start: 'top bottom', end: 'top 15%', scrub: true } },
      );
    }
  }, [curtain]);

  // El blog ya trae su propio formulario del boletín.
  const enBlog = useLocation().pathname.startsWith('/blog');

  return (
    <footer ref={scopeRef} className={`ft-footer ${curtain ? 'ft-footer--curtain' : ''}`}>
      {curtain && <div className="ft-curtain" aria-hidden="true" />}
      <div className="ft-footer-container">

        <div className="ft-display-block">
          <h2 className="ft-display">
            <span className="hero-line"><span className="hero-line__inner">La sostenibilidad</span></span>
            <span className="hero-line"><span className="hero-line__inner">es posible.</span></span>
          </h2>

          <Link to="/calculadora" className="ft-display-cta" data-magnetic>
            Calcula tu huella
          </Link>
        </div>

        {!enBlog && <div className="ft-newsletter">
          <h3 className="ft-newsletter__title">Recibe novedades de sostenibilidad en tu correo.</h3>

          <div className="ft-newsletter__row">
            {status === 'done' ? (
              <p className="ft-newsletter__msg" role="status">{message}</p>
            ) : (
            <form onSubmit={handleSubscribe}>
              <label htmlFor="ft-correo" className="ft-newsletter__label">Correo electrónico</label>
              <div className="ft-newsletter__form">
              <input
                id="ft-correo"
                type="email"
                autoComplete="email"
                required
                placeholder="nombre@correo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="ft-newsletter__input"
                disabled={status === 'sending'}
              />
              <button type="submit" className="ft-newsletter__btn" disabled={status === 'sending'}>
                {status === 'sending' ? 'Enviando…' : 'Suscribirme'}
              </button>
              </div>
            </form>
            )}
            {status === 'error' && <p className="ft-newsletter__msg ft-newsletter__msg--error" role="alert">{message}</p>}
            <p className="ft-newsletter__legal">
              Te enviaremos un correo para confirmar. Puedes darte de baja cuando quieras.
              Lee la <Link to={LEGAL_ROUTES.privacy}>política de privacidad</Link>.
            </p>
          </div>
        </div>}

        <div className="ft-esg-banner">
          <div className="ft-esg-banner__copy">
            <h3 className="ft-esg-banner__title">¿Tienes un proyecto de sostenibilidad?</h3>
            <p className="ft-esg-banner__text">
              Postúlalo por correo con su ficha técnica. Si lo aprobamos, personas y empresas podrán compensar en él.
            </p>
          </div>
          <a href={`mailto:${LEGAL.emails.contact}?subject=Postulacion%20Proyecto%20ESG`} className="ft-esg-banner__btn">
            Postular un proyecto
          </a>
        </div>

        <div className="ft-cols">
          <div className="ft-col ft-col--brand">
            <img
              src="/images/brand/logo-horizontal-white.svg"
              alt="CompensaTuViaje"
              className="ft-logo"
              width={1117}
              height={240}
            />
            <p className="ft-tagline">
              Mide la huella de tus viajes y compénsala con proyectos ambientales
              evaluados.
            </p>
            <AppDownload variant="compact" />
          </div>

          {SECTIONS.map((section) => (
            <div key={section.title} className="ft-col">
              <h4 className="ft-col__title">{section.title}</h4>
              <ul className="ft-col__list">
                {section.links.map((link) => (
                  <li key={link.label}>
                    {link.href.startsWith('/') ? (
                      <Link to={link.href} className="ft-col__link">{link.label}</Link>
                    ) : (
                      <a href={link.href} className="ft-col__link">{link.label}</a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <ul className="ft-legales" aria-label="Información legal">
          {LEGALES.map(({ label, href }) => (
            <li key={href}><Link to={href} className="ft-col__link">{label}</Link></li>
          ))}
        </ul>

        <div className="ft-bottom">
          <p className="ft-bottom__copy">
            © {year} CompensaTuViaje. Todos los derechos reservados.
          </p>
          {ownerLine() && <p className="ft-bottom__legal">{ownerLine()}</p>}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
