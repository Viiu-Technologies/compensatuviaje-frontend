import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ClipVivo from '../components/ClipVivo';
import { boletoDe, useFlight } from '../components/howItWorks/flight';
import { sectionTimeline, useGsapReveal } from '../hooks/useGsapReveal';
import { enterFrom } from '../hooks/motion';
import { tituloVivo } from '../hooks/vida';
import { useDarkHeaderOver } from '../hooks/useHeaderTheme';
import { LEGAL_ROUTES } from '../../../shared/config/legal';
import { useSiteConfig } from '../../../shared/services/siteConfig';
import { useSeo } from '../../../shared/utils/useSeo';
import { PUBLIC_SEO } from '../../../shared/config/publicSeo';
import '../components/landing/boton.css';
import './PaginaInterior.css';
import './PaymentMethodsPage.css';

const PASOS = [
  {
    titulo: 'Eliges el viaje y el proyecto',
    texto: 'Puedes pagar varios viajes juntos. Antes de seguir ves el total en pesos chilenos.',
  },
  {
    titulo: 'Pasas a la página de Webpay',
    texto: 'Ahí escribes los datos de tu tarjeta. Nosotros solo recibimos el resultado.',
  },
  {
    titulo: 'Transbank nos avisa el resultado',
    texto: 'Si el banco rechaza el pago o lo cancelas, no hay cobro. Tu viaje sigue guardado para intentarlo otra vez.',
  },
  {
    titulo: 'Emitimos tu certificado',
    texto: 'Queda en tu cuenta con un número que cualquiera puede buscar en nuestro verificador.',
  },
];

const TARJETAS = [
  { nombre: 'Débito', nota: 'Se descuenta de tu cuenta.' },
  { nombre: 'Crédito', nota: 'Con tu cupo disponible.' },
  { nombre: 'Prepago', nota: 'Con el saldo que ya cargaste.' },
];

const PaymentMethodsPage = () => {
  useSeo(PUBLIC_SEO['/pagos']);
  const config = useSiteConfig();
  const dePrueba = Boolean(config && (config.demoMode || config.webpayEnvironment === 'integration'));
  const { ruta, total } = boletoDe(useFlight());

  const [paso, setPaso] = useState(0);
  const pasosRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // El recibo se completa con el paso que cruza los dos tercios de la pantalla.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || !pasosRef.current) return;
    const items = [...pasosRef.current.children];
    const io = new IntersectionObserver(
      (avisos) => avisos.forEach((a) => a.isIntersecting && setPaso(items.indexOf(a.target))),
      { rootMargin: '-66% 0px -34% 0px' },
    );
    items.forEach((item) => io.observe(item));
    return () => io.disconnect();
  }, []);

  const heroRef = useGsapReveal<HTMLElement>((root) => {
    sectionTimeline(root, { scrollTrigger: undefined, delay: 0.1 })
      .add(tituloVivo(root, '.pi-title'), 0)
      .add(enterFrom('.pi-lead, .pi-actions, .pgs-aviso', 'left', { x: -60, stagger: 0.1 }), 0.3);
  }, []);
  useDarkHeaderOver(heroRef);

  const tarjetasRef = useGsapReveal<HTMLElement>((root) => {
    sectionTimeline(root)
      .add(tituloVivo(root, '.pi-h2'), 0)
      .add(enterFrom('.pgs-tarjeta', 'right', { x: 140, stagger: 0.12 }), 0.1);
  }, []);

  const filas = [
    ['Viaje', ruta],
    ['Huella', `${total} kg CO₂e`],
    ['Medio de pago', 'Webpay'],
    ['Resultado', 'Aprobado'],
    ['Certificado', 'Emitido'],
  ];
  const visibles = [2, 3, 4, 5][paso];

  return (
    <div className="pi-page">
      <Header transparentAtTop />
      <main>
        <section ref={heroRef} className="pi-hero">
          <ClipVivo nombre="pagos" className="clip--fondo" portada />
          <div className="pi-container">
            <h1 className="pi-title">Pagas con Webpay, en pesos chilenos.</h1>
            <p className="pi-lead">
              Los datos de tu tarjeta los escribes en la página de Transbank. Nosotros no los vemos ni los guardamos.
            </p>
            {/* Mientras el servidor responde se reserva su lugar, para que la página no salte. */}
            {(dePrueba || !config) && (
              <p className={config ? 'pgs-aviso' : 'pgs-aviso pgs-aviso--espera'} role="note">
                <strong>Acceso anticipado:</strong> por ahora los pagos se hacen con tarjetas de prueba. No se cobra
                dinero y los certificados todavía no tienen validez.
              </p>
            )}
            <div className="pi-actions">
              <Link to="/calculadora" className="ctv-boton ctv-boton--claro">Calcular mi vuelo</Link>
              <Link to={LEGAL_ROUTES.refunds} className="ctv-boton ctv-boton--linea-clara">Ver la política de reembolsos</Link>
            </div>
          </div>
        </section>

        <section className="pi-section">
          <div className="pi-container pgs-recorrido">
            <div>
              <h2 className="pi-h2">Del viaje al certificado</h2>
              <ol ref={pasosRef} className="pgs-pasos">
                {PASOS.map((p, i) => (
                  <li key={p.titulo} className={i <= paso ? 'pgs-paso pgs-paso--hecho' : 'pgs-paso'}>
                    <h3>{p.titulo}</h3>
                    <p>{p.texto}</p>
                  </li>
                ))}
              </ol>
            </div>
            <div className="pgs-recibo" aria-hidden="true">
              <p className="pgs-recibo__titulo">Recibo de ejemplo</p>
              <dl>
                {filas.map(([nombre, valor], i) => (
                  <div key={nombre} className={i < visibles ? 'pgs-fila pgs-fila--lista' : 'pgs-fila'}>
                    <dt>{nombre}</dt>
                    <dd>{valor}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <section ref={tarjetasRef} className="pi-section pgs-tarjetas" data-tone="dark">
          <div className="pi-container">
            <h2 className="pi-h2">Tarjetas que acepta Webpay</h2>
            <ul>
              {TARJETAS.map((t) => (
                <li key={t.nombre} className="pgs-tarjeta">
                  <span className="pgs-tarjeta__nombre">{t.nombre}</span>
                  <span>{t.nota}</span>
                </li>
              ))}
            </ul>
            <p className="pi-texto">Si tu tarjeta fue emitida fuera de Chile, que funcione depende de tu banco y de Transbank.</p>
          </div>
        </section>

        <section className="pi-section">
          <div className="pi-container pi-dos">
            <h2 className="pi-h2">Si algo no sale bien</h2>
            <div>
              <details className="pi-pregunta" open>
                <summary>Me cobraron y no recibí el certificado</summary>
                <div className="pi-pregunta__cuerpo">
                  <p>
                    Cuando no podemos asignar tu compensación, el sistema pide la devolución a Transbank en ese momento.
                    Si la devolución automática falla, nuestro equipo recibe una alerta para hacerla a mano.
                  </p>
                </div>
              </details>
              <details className="pi-pregunta">
                <summary>Me arrepentí de la compra</summary>
                <div className="pi-pregunta__cuerpo">
                  <p>
                    Tienes 10 días corridos para ejercer tu derecho de retracto. Al devolverte el dinero, el certificado
                    queda revocado.
                  </p>
                  <Link to={`${LEGAL_ROUTES.refunds}#retracto`} className="ctv-enlace">Cómo pedir el retracto</Link>
                </div>
              </details>
              <details className="pi-pregunta">
                <summary>¿Cuándo veo la devolución en mi cuenta?</summary>
                <div className="pi-pregunta__cuerpo">
                  <p>La hacemos al mismo medio de pago que usaste. El plazo en que aparece depende de tu banco.</p>
                </div>
              </details>
              <details className="pi-pregunta">
                <summary>Mi pago quedó pendiente</summary>
                <div className="pi-pregunta__cuerpo">
                  <p>Escríbenos con la fecha aproximada y el correo de tu cuenta para revisarlo.</p>
                  <Link to="/contacto?asunto=soporte_tecnico" className="ctv-enlace">Escribir a soporte</Link>
                </div>
              </details>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default PaymentMethodsPage;
