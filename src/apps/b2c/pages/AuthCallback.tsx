import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import authService from '../services/authService';
import { useAuth } from '../context/AuthContext';
import { takeAuthReturnTo } from '../services/authReturnTo';
import { useForceLightTheme } from '../../../shared/utils/useForceLightTheme';
import { useTailwindSpacing } from '../../../shared/utils/useTailwindSpacing';
import '../../../shared/components/panel/panel.css';

const AuthCallback: React.FC = () => {
  useTailwindSpacing();
  useForceLightTheme();
  const navigate = useNavigate();
  const { setAuthenticatedUser } = useAuth();
  const [status, setStatus] = useState<'processing' | 'success' | 'error'>('processing');
  const [errorMessage, setErrorMessage] = useState('');
  // StrictMode ejecuta el efecto dos veces en desarrollo: sin esto se
  // verificaba el token dos veces.
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    handleCallback();
  }, []);

  const handleCallback = async () => {
    try {
      setStatus('processing');

      // Supabase lee la sesión de la URL y el backend la verifica (y crea la
      // cuenta la primera vez). Devuelve la persona ya verificada.
      const user = await authService.handleOAuthCallback();
      if (!user) {
        throw new Error('No se pudo autenticar al usuario');
      }

      // Se usa esa misma persona. Antes se volvía a pedir a /b2c/auth/me con un
      // límite de 5 s y, si tardaba o fallaba, la sesión quedaba en null y la
      // ruta protegida devolvía al login justo después de entrar.
      setAuthenticatedUser(user);
      setStatus('success');

      // Datos completos en segundo plano; si falla, se conserva la persona verificada.
      void authService.getCurrentUser().then((fresh) => {
        if (fresh) setAuthenticatedUser(fresh);
      });

      // replace: con "atrás" no se vuelve a este callback, que ya no tiene la sesión en la URL.
      navigate(takeAuthReturnTo() ?? '/b2c/dashboard', { replace: true });
    } catch (error: any) {
      console.error('Error en callback:', error);
      setStatus('error');
      setErrorMessage(error.message || 'Error desconocido al autenticar');

      // Redirigir al login despues de 3 segundos
      setTimeout(() => {
        navigate('/login?perfil=persona', { replace: true });
      }, 3000);
    }
  };

  return (
    <div className="ctv-panel font-sans min-h-screen flex items-center justify-center p-4">
      <div
        className="w-full max-w-md bg-white rounded-xl border border-gray-200 p-6 sm:p-8"
        role={status === 'error' ? 'alert' : 'status'}
      >
        {status === 'processing' && (
          <>
            <Loader2 className="w-8 h-8 text-brand-900 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            <h1 className="mt-4 mb-2 text-2xl font-semibold text-gray-900">Verificando tu cuenta</h1>
            <p className="m-0 text-gray-600">Estamos comprobando tu inicio de sesión.</p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle className="w-8 h-8 text-brand-700" aria-hidden="true" />
            <h1 className="mt-4 mb-2 text-2xl font-semibold text-gray-900">Sesión iniciada</h1>
            <p className="m-0 text-gray-600">Te llevamos a tu resumen.</p>
          </>
        )}

        {status === 'error' && (
          <>
            <AlertCircle className="w-8 h-8 text-rose-700" aria-hidden="true" />
            <h1 className="mt-4 mb-2 text-2xl font-semibold text-gray-900">No pudimos iniciar tu sesión</h1>
            <p className="m-0 mb-3 text-gray-600">{errorMessage}</p>
            <p className="m-0 text-sm text-gray-500">Volvemos al ingreso en unos segundos.</p>
          </>
        )}
      </div>
    </div>
  );
};

export default AuthCallback;
