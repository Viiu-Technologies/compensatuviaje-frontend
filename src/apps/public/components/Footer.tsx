import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HiArrowRight } from 'react-icons/hi';
import { gsap, onRevealCleanup, useGsapReveal, sectionTimeline } from '../hooks/useGsapReveal';
import { letrasVivas, SplitText } from '../hooks/vida';
import { LEGAL, LEGAL_ROUTES, ownerLine } from '../../../shared/config/legal';
import { subscribeToNewsletter } from '../services/newsService';
import './Footer.css';
import AppDownload from './AppDownload';

// Rutas absolutas (el footer también se usa fuera de la landing, donde un
// "#faq" suelto no apunta a nada). Las anclas /#… las resuelve el Header.
// "Nosotros" se quitó: no existe esa página ni esa sección.
const SECTIONS = [
  {
    title: 'Servicios',
    links: [
      { label: 'Calculadora CO₂', href: '/calculadora' },
      { label: 'Proyectos', href: '/#proyectos' },
      { label: 'Empresas', href: '/#empresas' },
    ],
  },
  {
    title: 'Información',
    links: [
      { label: 'Blog', href: '/blog' },
      { label: 'Sé un aliado', href: '/aliados' },
      { label: 'Verificar certificado', href: '/#verificar' },
      { label: 'Metodología', href: '/metodologia' },
      { label: 'FAQ', href: '/#faq' },
    ],
  },
  {
    title: 'Contacto',
    links: [
      { label: 'Contáctanos', href: '/contacto' },
      { label: 'Soporte', href: '/soporte' },
      { label: 'Prensa', href: `mailto:${LEGAL.emails.contact}?subject=Prensa` },
      { label: 'Empresas', href: `mailto:${LEGAL.emails.contact}?subject=Empresas` },
      { label: 'Partners', href: `mailto:${LEGAL.emails.contact}?subject=Partners` },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Términos y Condiciones', href: LEGAL_ROUTES.terms },
      { label: 'Privacidad', href: LEGAL_ROUTES.privacy },
      { label: 'Reembolsos y Retracto', href: LEGAL_ROUTES.refunds },
      { label: 'Cookies', href: LEGAL_ROUTES.cookies },
      { label: 'Eliminar cuenta', href: '/eliminar-cuenta' },
    ],
  },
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
    tl.from('.ft-newsletter', { y: 12, autoAlpha: 0 }, 0.15);
    tl.from('.ft-col', { y: 10, autoAlpha: 0, stagger: 0.05 }, 0.2);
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

  return (
    <footer ref={scopeRef} className={`ft-footer ${curtain ? 'ft-footer--curtain' : ''}`}>
      {curtain && <div className="ft-curtain" aria-hidden="true" />}
      <div className="ft-footer-container">

        {/* ── Display block ── */}
        <div className="ft-display-block">
          <h2 className="ft-display">
            <span className="hero-line"><span className="hero-line__inner">La sostenibilidad</span></span>
            <span className="hero-line"><span className="hero-line__inner">es posible.</span></span>
          </h2>

          <Link to="/calculadora" className="ft-display-cta" data-magnetic>
            Calcula tu huella
            <HiArrowRight aria-hidden="true" />
          </Link>
        </div>

        {/* ── Newsletter ── */}
        <div className="ft-newsletter">
          <div className="ft-newsletter__copy">
            <p className="ft-newsletter__label">Newsletter</p>
            <h3 className="ft-newsletter__title">Recibe novedades de sostenibilidad en tu correo.</h3>
          </div>

          <div className="ft-newsletter__row">
            {status === 'done' ? (
              <p className="ft-newsletter__msg" role="status">{message}</p>
            ) : (
            <form className="ft-newsletter__form" onSubmit={handleSubscribe}>
              <input
                type="email"
                required
                placeholder="tu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-label="Correo electrónico"
                className="ft-newsletter__input"
                disabled={status === 'sending'}
              />
              <button type="submit" className="ft-newsletter__btn" disabled={status === 'sending'}>
                {status === 'sending' ? 'Enviando…' : 'Suscribirme'}
                <HiArrowRight aria-hidden="true" />
              </button>
            </form>
            )}
            {status === 'error' && <p className="ft-newsletter__msg ft-newsletter__msg--error" role="alert">{message}</p>}
            <p className="ft-newsletter__legal">
              Te enviaremos un correo para confirmar. Puedes darte de baja cuando quieras.
              Ver <Link to={LEGAL_ROUTES.privacy}>Política de Privacidad</Link>.
            </p>
          </div>
        </div>

        {/* ── Banner de Proyectos ESG / Partners ── */}
        <div className="ft-esg-banner">
          <div className="ft-esg-banner__copy">
            <span className="ft-esg-banner__pill">Proyectos ESG</span>
            <h3 className="ft-esg-banner__title">¿Tienes un proyecto de sostenibilidad?</h3>
            <p className="ft-esg-banner__text">
              Si quieres ser parte de nuestra red de compensación, postula a Proyectos ESG. Envíanos un email para presentar tu iniciativa e iniciar conversaciones.
            </p>
          </div>
          <a href={`mailto:${LEGAL.emails.contact}?subject=Postulacion%20Proyecto%20ESG`} className="ft-esg-banner__btn">
            Aplicar ahora
            <HiArrowRight aria-hidden="true" />
          </a>
        </div>

        {/* ── Columnas ── */}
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
              Compensamos la huella de carbono de tus viajes apoyando proyectos
              verificados en Chile y el mundo.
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

        {/* ── Bottom ── */}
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
