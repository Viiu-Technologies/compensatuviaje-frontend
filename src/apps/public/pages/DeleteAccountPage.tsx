import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ContactSection from '../components/ContactSection';
import { sectionTimeline, useGsapReveal } from '../hooks/useGsapReveal';
import { enterFrom } from '../hooks/motion';
import { tituloVivo } from '../hooks/vida';
import { LEGAL, LEGAL_ROUTES, OWNER_NAME } from '../../../shared/config/legal';
import { PUBLIC_SEO } from '../../../shared/config/publicSeo';
import { useSeo } from '../../../shared/utils/useSeo';
import '../components/landing/boton.css';
import './PaginaInterior.css';
import './DeleteAccountPage.css';

// Google Play y App Store exigen que esta página nombre la app y al
// responsable, dé los pasos y diga qué datos se borran o conservan y cuánto.
const SE_BORRA = [
  {
    dato: 'Tu cuenta y tus accesos',
    detalle:
      'Eliminamos el usuario, cerramos las sesiones y revocamos los accesos vinculados, incluido Sign in with Apple. Tu nombre, correo y foto de perfil quedan anónimos, y borramos tu suscripción al boletín.',
    plazo: 'Inmediato desde la app o la web. Hasta 30 días corridos si lo pides por formulario o correo.',
  },
  {
    dato: 'Tus trayectos y tu ubicación',
    detalle:
      'Eliminamos los puntos GPS de cada recorrido, con su velocidad, altitud, precisión, hora y actividad detectada. También las coordenadas de inicio y término y el trazado de la ruta.',
    plazo: 'Inmediato al ejecutar la baja.',
  },
  {
    dato: 'Cálculos sin compensar, viajes guardados, insignias y ranking',
    detalle: 'Desaparecen de tu historial y del ranking de forma permanente.',
    plazo: 'Inmediato al ejecutar la baja.',
  },
];

const SE_CONSERVA = [
  {
    dato: 'Compensaciones, pagos y documentos tributarios',
    plazo: '6 años',
    detalle: 'Desde la compra o emisión, por obligación legal y tributaria en Chile. Quedan desvinculados de tus accesos.',
  },
  {
    dato: 'Registro público de certificados (Polygon e IPFS)',
    plazo: 'Permanente',
    detalle: 'Permite comprobar que el certificado es válido. No incluye tu nombre, correo ni RUT.',
  },
  {
    dato: 'Registros técnicos y de seguridad del servidor',
    plazo: 'Hasta 12 meses',
    detalle: 'Solo para auditoría, prevención de fraude y estabilidad del servicio.',
  },
];

const DeleteAccountPage = () => {
  useSeo(PUBLIC_SEO['/eliminar-cuenta']);

  useEffect(() => {
    if (!window.location.hash) window.scrollTo(0, 0);
  }, []);

  const inicioRef = useGsapReveal<HTMLElement>((root) => {
    sectionTimeline(root, { scrollTrigger: undefined, delay: 0.1 })
      .add(tituloVivo(root, '.da-title'), 0)
      .add(enterFrom('.da-inicio .pi-texto, .da-inicio .pi-actions', 'left', { x: -60, stagger: 0.1 }), 0.3);
  }, []);

  const conservaRef = useGsapReveal<HTMLElement>((root) => {
    sectionTimeline(root)
      .add(tituloVivo(root, '.pi-h2'), 0)
      .add(enterFrom('.da-conserva li', 'right', { x: 120, stagger: 0.12 }), 0.1);
  }, []);

  return (
    <div className="pi-page">
      <Header />
      <main>
        <section ref={inicioRef} className="da-inicio">
          <div className="pi-container">
            <h1 className="da-title">Elimina tu cuenta de {LEGAL.brand}</h1>
            <p className="pi-texto">
              Aquí ves cómo borrar tu cuenta de la app {LEGAL.brand} (Android y iPhone) y de la web, qué datos se eliminan
              y cuáles debemos conservar. El responsable es {OWNER_NAME}{LEGAL.rut && `, RUT ${LEGAL.rut}`}.
            </p>
            <div className="pi-actions">
              <Link to="/b2c/cuenta" className="ctv-boton">Ir a mi cuenta y privacidad</Link>
              <a href="#solicitar-eliminacion" className="ctv-boton ctv-boton--linea">Pedirlo sin iniciar sesión</a>
            </div>
          </div>
        </section>

        <section className="pi-section">
          <div className="pi-container">
            <h2 className="pi-h2">Tres formas de hacerlo</h2>
            <div className="da-via">
              <h3>Desde la app</h3>
              <ol>
                <li>Abre {LEGAL.brand} en tu teléfono e inicia sesión.</li>
                <li>Entra a tu perfil o a los ajustes de la cuenta y toca <strong>Eliminar cuenta</strong>.</li>
                <li>Confirma. Si entraste con Apple, el teléfono te pedirá tu Apple ID para revocar el acceso.</li>
              </ol>
            </div>
            <div className="da-via">
              <h3>Desde la web</h3>
              <ol>
                <li>
                  Inicia sesión y entra a <Link to="/b2c/cuenta" className="ctv-enlace">Mi cuenta y privacidad</Link>.
                </li>
                <li>Si quieres una copia, toca <strong>Descargar mis datos</strong> antes de seguir.</li>
                <li>Toca <strong>Eliminar mi cuenta</strong> y escribe <strong>ELIMINAR</strong> para confirmar.</li>
              </ol>
              <p>Si entraste con Apple, debes confirmarlo desde la app de iPhone. Si no la tienes, pídelo por formulario.</p>
            </div>
            <div className="da-via">
              <h3>Sin iniciar sesión</h3>
              <ol>
                <li>
                  Completa el <a href="#solicitar-eliminacion" className="ctv-enlace">formulario</a> con el correo de tu
                  cuenta, o escribe a{' '}
                  <a href={`mailto:${LEGAL.emails.privacy}?subject=Solicitud%20de%20eliminaci%C3%B3n%20de%20cuenta`} className="ctv-enlace">
                    {LEGAL.emails.privacy}
                  </a>.
                </li>
                <li>Comprobamos que la solicitud venga de quien tiene ese correo.</li>
                <li>Borramos la cuenta y te lo confirmamos por correo en un máximo de 30 días corridos.</li>
              </ol>
            </div>
          </div>
        </section>

        <section className="pi-section pi-section--tinted">
          <div className="pi-container pi-dos">
            <h2 className="pi-h2">Lo que borramos</h2>
            <dl className="da-borra">
              {SE_BORRA.map((f) => (
                <div key={f.dato}>
                  <dt>{f.dato}</dt>
                  <dd>{f.detalle}</dd>
                  <dd className="da-plazo">{f.plazo}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section ref={conservaRef} className="pi-section da-oscuro" data-tone="dark">
          <div className="pi-container">
            <h2 className="pi-h2">Lo que debemos conservar</h2>
            <ul className="da-conserva">
              {SE_CONSERVA.map((f) => (
                <li key={f.dato}>
                  <p className="da-conserva__plazo">{f.plazo}</p>
                  <div>
                    <h3>{f.dato}</h3>
                    <p>{f.detalle}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="pi-texto">
              El detalle completo está en la <Link to={LEGAL_ROUTES.privacy} className="ctv-enlace">política de privacidad</Link>.
            </p>
          </div>
        </section>

        <ContactSection
          defaultSubject="Solicitud de eliminación de cuenta"
          contactEmail={LEGAL.emails.privacy}
          sectionId="solicitar-eliminacion"
          title="Pide el borrado de tu cuenta"
          lede="Usa el mismo correo de tu cuenta, para comprobar que es tuya."
          submitLabel="Enviar solicitud"
        />
      </main>
      <Footer />
    </div>
  );
};

export default DeleteAccountPage;
