import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import authService from '../services/authService';
import AccesoLayout from './AccesoLayout';
import { getErrorMessage } from '../../../shared/utils/errorHandler';

// Antes pedía forgotPassword a useAuth(), pero el AuthContext no la expone:
// el envío fallaba siempre con "forgotPassword is not a function".
const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setMessage(null);

    try {
      await authService.forgotPassword(email.trim());
      // Mensaje genérico: no revela si el correo tiene cuenta.
      setMessage('Si el correo está registrado, te enviaremos las instrucciones para restablecer tu contraseña.');
      setEmail('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AccesoLayout titulo="Recuperar contraseña" lema="Recupera tu acceso">
      <h1 className="acc-title">¿Olvidaste tu contraseña?</h1>
      <p className="acc-texto">Escribe el correo de tu cuenta de empresa o partner y te enviamos un enlace para crear otra.</p>

      {message && <p role="status" className="acc-aviso acc-aviso--ok">{message}</p>}
      {error && <p role="alert" className="acc-aviso acc-aviso--error">{error}</p>}

      <form onSubmit={handleSubmit} className="acc-campos">
        <div className="acc-campo">
          <label htmlFor="email">Correo electrónico</label>
          <input
            type="email"
            id="email"
            name="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="nombre@organizacion.com"
            disabled={isLoading}
          />
        </div>
        <button type="submit" className="ctv-boton" disabled={isLoading}>
          {isLoading ? 'Enviando…' : 'Enviar enlace'}
        </button>
      </form>

      <p className="acc-pie">
        Si entras con Google, no usas contraseña. <Link to="/login" className="ctv-enlace">Volver a iniciar sesión</Link>
      </p>
    </AccesoLayout>
  );
};

export default ForgotPassword;
