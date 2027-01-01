import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { gsap, onRevealCleanup, useGsapReveal, sectionTimeline } from '../hooks/useGsapReveal';
import { enterFrom } from '../hooks/motion';
import { rodarCifras, tituloVivo } from '../hooks/vida';
import { useDarkHeaderOver } from '../hooks/useHeaderTheme';
import { LEGAL, LEGAL_ROUTES, ownerLine } from '../../../shared/config/legal';
import { subscribeToNewsletter } from '../services/newsService';
import { POPULAR_AIRPORTS } from '../services/publicApi';
import { haversine, kgOf } from './factorBench/model';
import './landing/boton.css';
import './Footer.css';
import AppDownload from './AppDownload';

const entero = (valor: number) => Math.round(valor).toLocaleString('es-CL');
const SCL = POPULAR_AIRPORTS[0];

/** Huella por persona, solo ida y en económica, con la misma cuenta de la calculadora. */
const SALIDAS = ['PUQ', 'LIM', 'GRU', 'MIA', 'MAD'].map((code) => {
  const { city, lat, lon } = POPULAR_AIRPORTS.find((a) => a.code === code)!;
  const km = haversine([SCL.lat!, SCL.lon!], [lat!, lon!]);
  return { code, city, km: entero(km), kg: entero(kgOf(km, 'economy')) };
});

const SECTIONS = [
  {
    title: 'Viajeros',
    links: [
      { label: 'Calculadora de vuelos', href: '/calculadora' },
      { label: 'Proyectos', href: '/#proyectos' },
      { label: 'Verificar un certificado', href: '/#verificar' },
      { label: 'Métodos de pago', href: '/pagos' },
    ],
  },
  {
    title: 'Organizaciones',
    links: [
      { label: 'Empresas', href: '/#empresas' },
      { label: 'Aliados', href: '/aliados' },
      { label: 'Prensa', href: `mailto:${LEGAL.emails.contact}?subject=Prensa` },
    ],
  },
  {
    title: 'Ayuda',
    links: [
      { label: 'Metodología', href: '/metodologia' },
      { label: 'Preguntas frecuentes', href: '/#faq' },
      { label: 'Blog', href: '/blog' },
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
  /** Telón: la sección anterior se levanta y deja ver el pie. Solo si su fondo es el claro de la página. */
  curtain?: boolean;
}

const Footer = ({ curtain = false }: FooterProps) => {
  const year = new Date().getFullYear();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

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
    const tl = sectionTimeline(root)
      .add(tituloVivo(root, '.ft-title'), 0)
      .add(enterFrom('.ft-salidas__copy > :not(.ft-title)', 'left', { stagger: 0.08 }), 0.2)
      .add(enterFrom('.ft-salida', 'right', { x: 140, stagger: 0.07 }), 0.1);
    root.querySelectorAll<HTMLElement>('.ft-salida__kg b').forEach((cifra, i) => {
      const { giro, devolver } = rodarCifras(cifra);
      onRevealCleanup(devolver);
      tl.add(giro, 0.25 + i * 0.07);
    });

    const marca = root.querySelector('.ft-marca');
    gsap.fromTo('.ft-marca__nombre', { yPercent: 55, backgroundPosition: '50% 100%' }, {
      yPercent: 0, backgroundPosition: '50% 25%', ease: 'none',
      scrollTrigger: { trigger: marca, start: 'top bottom', end: 'bottom bottom', scrub: 0.5 },
    });

    if (curtain) {
      gsap.fromTo(
        '.ft-footer-container',
        { y: -140 },
        { y: 0, ease: 'none', scrollTrigger: { trigger: root, start: 'top bottom', end: 'top 15%', scrub: true } },
      );
    }
  }, [curtain]);
  useDarkHeaderOver(scopeRef);

  // La foto de las letras se descarga solo si alguien se acerca al final.
  const [conFoto, setConFoto] = useState(false);
  useEffect(() => {
    const el = scopeRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([aviso]) => {
      if (!aviso.isIntersecting) return;
      setConFoto(true);
      io.disconnect();
    });
    io.observe(el);
    return () => io.disconnect();
  }, [scopeRef]);

  // El blog ya trae su propio formulario del boletín.
  const enBlog = useLocation().pathname.startsWith('/blog');

  return (
    <footer ref={scopeRef} className={`ft-footer ${curtain ? 'ft-footer--curtain' : ''}`}>
      {curtain && <div className="ft-curtain" aria-hidden="true" />}
      <div className="ft-footer-container">
        <section className="ft-salidas" aria-labelledby="ft-title">
          <div className="ft-salidas__copy">
            <h2 id="ft-title" className="ft-title">¿A dónde vuelas ahora?</h2>
            <p>Huella por persona desde Santiago, solo ida y en clase económica. Elige un destino y ajusta tu viaje.</p>
            <Link to="/calculadora" className="ctv-boton ctv-boton--claro">Calcular otra ruta</Link>
          </div>
          <ul className="ft-salidas__lista">
            {SALIDAS.map(({ code, city, km, kg }) => (
              <li key={code} className="ft-salida">
                <Link to={`/calculadora?destino=${code}`} aria-label={`${city}: ${km} km, ${kg} kg de CO₂e. Calcular`}>
                  <span className="ft-salida__ciudad">{city}</span>
                  <span className="ft-salida__km">{km} km</span>
                  <span className="ft-salida__kg"><b>{kg}</b> kg CO₂e</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="ft-mapa">
          <div className="ft-mapa__marca">
            {enBlog ? (
              <p className="ft-tagline">Mide la huella de tus viajes y compénsala con proyectos ambientales evaluados.</p>
            ) : (
              <>
                <h3 className="ft-boletin__title">Las noticias de la semana, en tu correo</h3>
                {status === 'done' ? (
                  <p className="ft-boletin__msg" role="status">{message}</p>
                ) : (
                  <form onSubmit={handleSubscribe}>
                    <label htmlFor="ft-correo">Correo electrónico</label>
                    <div className="ft-boletin__form">
                      <input
                        id="ft-correo"
                        type="email"
                        autoComplete="email"
                        required
                        placeholder="nombre@correo.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={status === 'sending'}
                      />
                      <button type="submit" className="ctv-boton ctv-boton--claro" disabled={status === 'sending'}>
                        {status === 'sending' ? 'Enviando…' : 'Suscribirme'}
                      </button>
                    </div>
                  </form>
                )}
                {status === 'error' && <p className="ft-boletin__msg ft-boletin__msg--error" role="alert">{message}</p>}
                <p className="ft-boletin__legal">
                  Te enviaremos un correo para confirmar. Puedes darte de baja cuando quieras.
                  Lee la <Link to={LEGAL_ROUTES.privacy}>política de privacidad</Link>.
                </p>
              </>
            )}
            <AppDownload variant="compact" />
          </div>

          <nav className="ft-cols" aria-label="Pie de página">
            {SECTIONS.map((section) => (
              <div key={section.title} className="ft-col">
                <h3 className="ft-col__title">{section.title}</h3>
                <ul>
                  {section.links.map((link) => (
                    <li key={link.label}>
                      {link.href.startsWith('/') ? (
                        <Link to={link.href} className="ft-link">{link.label}</Link>
                      ) : (
                        <a href={link.href} className="ft-link">{link.label}</a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="ft-bottom">
          <ul aria-label="Información legal">
            {LEGALES.map(({ label, href }) => (
              <li key={href}><Link to={href} className="ft-link">{label}</Link></li>
            ))}
          </ul>
          <p>
            © {year} CompensaTuViaje. Todos los derechos reservados.
            {ownerLine() && <> {ownerLine().replace(/ · /g, ', ')}.</>}
          </p>
        </div>
      </div>

      <div className="ft-marca" aria-hidden="true">
        <span className={`ft-marca__nombre${conFoto ? ' ft-marca__nombre--foto' : ''}`}>compensatuviaje</span>
      </div>
    </footer>
  );
};

export default Footer;
