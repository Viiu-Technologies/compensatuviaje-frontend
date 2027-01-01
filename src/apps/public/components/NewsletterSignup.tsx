import { useState } from 'react';
import { Link } from 'react-router-dom';
import { subscribeToNewsletter } from '../services/newsService';
import { LEGAL_ROUTES } from '../../../shared/config/legal';
import './landing/boton.css';

/** Alta en el boletín con doble confirmación: esto solo envía el correo para confirmar. */
const NewsletterSignup = () => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setStatus('sending');
    const res = await subscribeToNewsletter(email.trim());
    setMessage(res.message);
    setStatus(res.ok ? 'done' : 'error');
    if (res.ok) setEmail('');
  };

  return (
    <section className="blog-newsletter">
      <div className="blog-newsletter__panel">
        <div>
          <h2 className="blog-newsletter__title">Las noticias de la semana, en tu correo</h2>
          <p className="blog-newsletter__lead">
            Un envío semanal sobre regulación, emisiones y transporte. Puedes darte de baja cuando quieras.
          </p>
        </div>

        <div>
          {status === 'done' ? (
            <p className="blog-newsletter__success" role="status">{message}</p>
          ) : (
            <form onSubmit={submit}>
              <label htmlFor="blog-correo">Correo electrónico</label>
              <div className="blog-newsletter__form">
                <input
                  id="blog-correo"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nombre@correo.com"
                  className="blog-newsletter__input"
                  disabled={status === 'sending'}
                />
                <button type="submit" className="ctv-boton" disabled={status === 'sending'}>
                  {status === 'sending' ? 'Enviando…' : 'Suscribirme'}
                </button>
              </div>
            </form>
          )}

          {status === 'error' && <p className="blog-newsletter__error" role="alert">{message}</p>}

          <p className="blog-newsletter__legal">
            Te enviaremos un correo para confirmar. Lee la <Link to={LEGAL_ROUTES.privacy} className="ctv-enlace">política de privacidad</Link>.
          </p>
        </div>
      </div>
    </section>
  );
};

export default NewsletterSignup;
