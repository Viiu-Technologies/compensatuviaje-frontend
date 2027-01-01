import React, { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import authService from '../services/authService';
import AccesoLayout from './AccesoLayout';
import { getErrorMessage } from '../../../shared/utils/errorHandler';

const MIN_LENGTH = 8;

// Destino del enlace del correo de recuperación. Acepta el token como
// /reset-password?token=... o /reset-password/:token.
const ResetPassword = () => {
  const { token: tokenParam } = useParams();
  const [searchParams] = useSearchParams();
  const token = tokenParam ?? searchParams.get('token') ?? '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < MIN_LENGTH) {
      setError(`La contraseña debe tener al menos ${MIN_LENGTH} caracteres.`);
      return;
    }
    if (password !== confirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setIsLoading(true);
    try {
      await authService.resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AccesoLayout titulo="Nueva contraseña" lema="Recupera tu acceso">
      <h1 className="acc-title">Crea una nueva contraseña</h1>

      {!token ? (
        <p role="alert" className="acc-aviso acc-aviso--error">
          El enlace no es válido o está incompleto. <Link to="/forgot-password" className="ctv-enlace">Pide uno nuevo</Link>.
        </p>
      ) : done ? (
        <p role="status" className="acc-aviso acc-aviso--ok">
          Tu contraseña se actualizó. <Link to="/login" className="ctv-enlace">Inicia sesión</Link> con la nueva.
        </p>
      ) : (
        <>
          <p className="acc-texto">Usa al menos {MIN_LENGTH} caracteres.</p>
          {error && <p role="alert" className="acc-aviso acc-aviso--error">{error}</p>}

          <form onSubmit={handleSubmit} className="acc-campos">
            <div className="acc-campo">
              <label htmlFor="new-password">Nueva contraseña</label>
              <input
                type="password"
                id="new-password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={MIN_LENGTH}
                disabled={isLoading}
              />
            </div>
            <div className="acc-campo">
              <label htmlFor="confirm-password">Repite la contraseña</label>
              <input
                type="password"
                id="confirm-password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
                minLength={MIN_LENGTH}
                disabled={isLoading}
              />
            </div>
            <button type="submit" className="ctv-boton" disabled={isLoading}>
              {isLoading ? 'Guardando…' : 'Guardar contraseña'}
            </button>
          </form>
        </>
      )}

      <p className="acc-pie"><Link to="/login" className="ctv-enlace">Volver a iniciar sesión</Link></p>
    </AccesoLayout>
  );
};

export default ResetPassword;
