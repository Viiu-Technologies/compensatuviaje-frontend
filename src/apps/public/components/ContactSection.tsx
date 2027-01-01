import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useGsapReveal, sectionTimeline } from '../hooks/useGsapReveal';
import { enterFrom } from '../hooks/motion';
import { tituloVivo } from '../hooks/vida';
import { sendContactMessage } from '../services/publicApi';
import { LEGAL, LEGAL_ROUTES } from '../../../shared/config/legal';
import './landing/boton.css';
import './ContactSection.css';

const SUBJECT_OPTIONS = [
  { value: 'general', label: 'Consulta general', hint: 'Cuéntanos en qué podemos ayudarte.' },
  { value: 'b2b', label: 'Viajes de mi empresa', hint: 'Dinos cuántas personas viajan y si necesitas un reporte de Alcance 3.' },
  { value: 'alianzas', label: 'Publicar un proyecto ambiental', hint: 'Dinos el tipo de proyecto, dónde está y en qué etapa va.' },
  { value: 'soporte_tecnico', label: 'Ayuda con mi cuenta o un certificado', hint: 'Dinos qué ocurrió y, si lo tienes, el número del certificado.' },
  { value: 'Solicitud de eliminación de cuenta', label: 'Eliminar mi cuenta', hint: 'Escribe desde el correo de tu cuenta y dinos si entrabas con correo, Google o Apple.' },
  { value: 'otro', label: 'Otro tema', hint: 'Cuéntanos de qué se trata.' },
];

export interface ContactSectionProps {
  defaultSubject?: string;
  contactEmail?: string;
  sectionId?: string;
  title?: string;
  titleAs?: 'h1' | 'h2';
  lede?: string;
  submitLabel?: string;
  /** Enlaces a preguntas frecuentes y soporte, para la página de contacto. */
  showHelpLinks?: boolean;
}

export const ContactSection: React.FC<ContactSectionProps> = ({
  defaultSubject = 'general',
  contactEmail = LEGAL.emails.contact,
  sectionId = 'contacto',
  title = 'Escríbenos',
  titleAs: Title = 'h2',
  lede = 'Viajeros, empresas y proyectos ambientales: cuéntanos qué necesitas y te respondemos en menos de 24 horas hábiles.',
  submitLabel = 'Enviar mensaje',
  showHelpLinks = false,
}) => {
  // ?asunto=b2b preselecciona el asunto.
  const [searchParams] = useSearchParams();
  const subjectParam = searchParams.get('asunto');
  const isSubject = (value: string | null) => SUBJECT_OPTIONS.some((o) => o.value === value);
  const initialSubject = [subjectParam, defaultSubject].find(isSubject) ?? 'general';
  const emptyForm = { name: '', email: '', company: '', subject: initialSubject, message: '' };

  const [formData, setFormData] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const scopeRef = useGsapReveal<HTMLElement>((root) => {
    sectionTimeline(root)
      .add(tituloVivo(root, '.contact-title'), 0)
      .add(enterFrom('.contact-intro > :not(.contact-title)', 'left', { x: -60, stagger: 0.08 }), 0.15)
      .add(enterFrom('.contact-card', 'right', { x: 90, rotation: 3 }), 0.1);
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (errorMessage) setErrorMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.name.trim().length < 2) {
      setErrorMessage('Escribe tu nombre, con al menos 2 caracteres.');
      return;
    }

    if (formData.message.trim().length < 10) {
      setErrorMessage('Escribe un mensaje de al menos 10 caracteres.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const res = await sendContactMessage(formData);

      if (res.success) {
        setSubmitted(true);
        setStatusMessage(res.message);
      } else {
        setErrorMessage(res.message || 'No se pudo enviar el mensaje. Inténtalo otra vez.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'No se pudo conectar. Revisa tu conexión e inténtalo otra vez.');
    } finally {
      setLoading(false);
    }
  };

  const hint = SUBJECT_OPTIONS.find((o) => o.value === formData.subject)?.hint;

  return (
    <section ref={scopeRef} id={sectionId} className="contact-section">
      <div className="contact-grid">
        <div className="contact-intro">
          <Title className="contact-title">{title}</Title>
          <p className="contact-lede">{lede}</p>
          <p className="contact-correo">
            <span>También por correo</span>
            <a href={`mailto:${contactEmail}`} className="ctv-enlace">{contactEmail}</a>
          </p>
          {showHelpLinks && (
            <p className="contact-ayuda">
              Quizá ya está respondido en las <Link to="/#faq" className="ctv-enlace">preguntas frecuentes</Link> o
              en la <Link to="/soporte" className="ctv-enlace">página de soporte</Link>.
            </p>
          )}
        </div>

        <div className="contact-card">
          {submitted ? (
            <div className="contact-success" role="status">
              <h3 className="contact-success__title">Recibimos tu mensaje</h3>
              <p>{statusMessage || 'Te responderemos al correo que nos dejaste.'}</p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setFormData(emptyForm);
                }}
                className="ctv-boton ctv-boton--linea"
              >
                Enviar otro mensaje
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="contact-form" aria-label="Formulario de contacto">
              <div className="contact-field contact-field--ancho">
                <label htmlFor="contact-subject">Asunto</label>
                <select id="contact-subject" name="subject" value={formData.subject} onChange={handleChange}>
                  {SUBJECT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div className="contact-field">
                <label htmlFor="contact-name">Nombre</label>
                <input
                  id="contact-name" type="text" name="name" autoComplete="name"
                  required minLength={2} maxLength={120}
                  value={formData.name} onChange={handleChange}
                />
              </div>

              <div className="contact-field">
                <label htmlFor="contact-email">Correo electrónico</label>
                <input
                  id="contact-email" type="email" name="email" autoComplete="email"
                  required maxLength={255} placeholder="nombre@correo.com"
                  value={formData.email} onChange={handleChange}
                />
              </div>

              <div className="contact-field contact-field--ancho">
                <label htmlFor="contact-company">Empresa u organización (opcional)</label>
                <input
                  id="contact-company" type="text" name="company" autoComplete="organization" maxLength={200}
                  value={formData.company} onChange={handleChange}
                />
              </div>

              <div className="contact-field contact-field--ancho">
                <label htmlFor="contact-message">Mensaje</label>
                <p id="contact-hint" className="contact-hint">{hint}</p>
                <textarea
                  id="contact-message" name="message" aria-describedby="contact-hint"
                  required minLength={10} maxLength={5000} rows={5}
                  value={formData.message} onChange={handleChange}
                />
              </div>

              {errorMessage && <p className="contact-alert" role="alert">{errorMessage}</p>}

              <div className="contact-envio">
                <button type="submit" className="ctv-boton" disabled={loading}>
                  {loading ? 'Enviando…' : submitLabel}
                </button>
                <p>
                  Tratamos tus datos según la <Link to={LEGAL_ROUTES.privacy} className="ctv-enlace">política de privacidad</Link>.
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

export default ContactSection;
