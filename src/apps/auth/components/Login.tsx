import React, { useState, useMemo, FormEvent, ChangeEvent } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAuth as useB2CAuth } from '../../b2c/context/AuthContext';
import { DEV_LOGIN_ENABLED } from '../../b2c/services/authService';
import { getRedirectPath } from '../services/authService';
import { BsGoogle } from 'react-icons/bs';
import { toast } from 'sonner';
import GoogleDirectButton from '../../b2c/components/GoogleDirectButton';
import { tripOf, routeOf } from './compensationRoute/model';
import { POPULAR_AIRPORTS } from '../../public/services/publicApi';
import AccesoLayout from './AccesoLayout';

interface LocationState {
  from?: {
    pathname: string;
    search?: string;
  };
}

interface FormData {
  email: string;
  password: string;
  rememberMe: boolean;
}

// Cuentas que crea `pnpm prisma:seed` con SEED_DEV_DATA=true (backend).
// Solo se muestran en desarrollo; ver backend/docs/entorno-local.md.
const DEV_ACCOUNTS = [
  { label: 'Empresa (B2B)', email: 'empresa@example.com' },
  { label: 'Partner', email: 'partner@example.com' },
];
const DEV_SEED_PASSWORD = import.meta.env.VITE_DEV_SEED_PASSWORD || 'Prueba1234!';

/**
 * Perfil con el que se entra (CTV-38). Hay dos formas de entrar y antes se
 * mostraban juntas sin explicar cuál era de quién: las personas entran solo con
 * Google; empresas, partners y el equipo, con correo y contraseña. Una persona
 * que escribía su correo recibía "credenciales inválidas" sin saber por qué.
 */
type Profile = 'persona' | 'empresa' | 'partner';

const PROFILES: { id: Profile; label: string; hint: string }[] = [
  { id: 'persona', label: 'Persona', hint: 'Compensas tus propios vuelos.' },
  { id: 'empresa', label: 'Empresa', hint: 'Gestionas los vuelos de tu equipo.' },
  { id: 'partner', label: 'Partner', hint: 'Tienes un proyecto ambiental.' },
];

const PROFILE_STORAGE_KEY = 'ctv.loginProfile';

/** Perfil inicial: ?perfil=, la página de la que viene, el vuelo de la calculadora o la última elección. */
function initialProfile(search: string, fromPath: string | undefined, hasTrip: boolean): Profile {
  const param = new URLSearchParams(search).get('perfil');
  if (param === 'persona' || param === 'empresa' || param === 'partner') return param;
  if (fromPath) {
    if (/^\/(b2c|calculator|impacto)/.test(fromPath)) return 'persona';
    if (/^\/(b2b|onboarding|company)/.test(fromPath)) return 'empresa';
    if (fromPath.startsWith('/partner')) return 'partner';
  }
  if (hasTrip) return 'persona';
  try {
    const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (saved === 'persona' || saved === 'empresa' || saved === 'partner') return saved;
  } catch {
    // Sin almacenamiento (modo privado): se usa el valor por defecto.
  }
  return 'empresa';
}

const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, error, clearError, isLoading: authLoading } = useAuth();
  const { login: loginWithGoogle, loginAsTestUser, loading: googleLoading } = useB2CAuth();
  const [isTestSigningIn, setIsTestSigningIn] = useState(false);

  const [formData, setFormData] = useState<FormData>({
    email: '',
    password: '',
    rememberMe: false,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  // Página que pidió el login (p. ej. la calculadora con el vuelo puesto).
  const googleFrom = (location.state as LocationState | null)?.from;
  const googleReturnTo = googleFrom?.pathname ? `${googleFrom.pathname}${googleFrom.search ?? ''}` : undefined;

  // Vuelo que trae la URL de destino (la calculadora pública manda aquí con
  // /b2c/calculator?origin=…&destination=…). Personaliza el titular.
  const trip = useMemo(() => tripOf((location.state as LocationState | null)?.from?.search), [location.state]);
  const destinationCity = trip ? POPULAR_AIRPORTS.find((a) => a.code === trip.destination)?.city ?? trip.destination : null;

  const [profile, setProfile] = useState<Profile>(() =>
    initialProfile(location.search, (location.state as LocationState | null)?.from?.pathname, Boolean(trip))
  );
  const chooseProfile = (next: Profile) => {
    setProfile(next);
    clearError();
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, next);
    } catch {
      // Sin almacenamiento: la elección dura hasta recargar.
    }
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    clearError();
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await login(formData.email, formData.password, formData.rememberMe);
      
      if (response.success && response.user_info) {
        const userType = response.user_info.user_type;
        const state = location.state as LocationState;
        // Se conserva el search: el destino guardado puede llevar datos en la
        // query (p. ej. /b2c/calculator?origin=SCL&destination=LIM al venir de
        // la calculadora publica). Quedarse solo con el pathname obligaba al
        // usuario a volver a introducir su vuelo despues de identificarse.
        const from = state?.from?.pathname
          ? `${state.from.pathname}${state.from.search ?? ''}`
          : undefined;
        const redirectPath = from || getRedirectPath(userType);
        navigate(redirectPath, { replace: true });
      }
    } catch (err) {
      // Los errores del servidor (credenciales, cuenta bloqueada…) ya se
      // muestran en el formulario. Antes además salía un aviso de "Revisa tu
      // conexión", que contradecía el mensaje real.
      if (!(err as { status?: number })?.status) {
        toast.error('No se pudo completar el inicio de sesión', {
          description: 'Revisa tu conexión e inténtalo de nuevo.',
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const loading = isLoading || authLoading;

  return (
    <AccesoLayout
      titulo="Iniciar sesión"
      lema={trip ? `Compensa tu vuelo a ${destinationCity}` : 'Sigue donde lo dejaste'}
      detalle={
        trip
          ? 'Al entrar calculamos tu vuelo con los datos que ingresaste.'
          : 'Tus vuelos, tus compensaciones y tus certificados están en tu cuenta.'
      }
    >
      <h1 className="acc-title">Iniciar sesión</h1>
      {trip && <p className="acc-texto">Accede para compensar tu vuelo {routeOf(trip)}.</p>}

      <fieldset className="acc-perfiles">
        <legend>¿Cómo usas CompensaTuViaje?</legend>
        <div className="acc-perfiles__opciones">
          {PROFILES.map((p) => (
            <label key={p.id} className="acc-perfil">
              <input type="radio" name="perfil" value={p.id} checked={profile === p.id} onChange={() => chooseProfile(p.id)} />
              <span>{p.label}</span>
            </label>
          ))}
        </div>
        <p className="acc-pista" aria-live="polite">{PROFILES.find((p) => p.id === profile)?.hint}</p>
      </fieldset>

      {error && (
        <div role="alert" className="acc-aviso acc-aviso--error">
          {error}
          {profile !== 'persona' && <> Si usas CompensaTuViaje como persona, elige «Persona» y entra con Google.</>}
        </div>
      )}

      {profile === 'persona' ? (
        <div className="acc-google">
          <GoogleDirectButton returnTo={googleReturnTo} text="signin_with">
            <button
              type="button"
              className="ctv-boton ctv-boton--linea"
              onClick={async () => {
                try {
                  setIsGoogleSigningIn(true);
                  await loginWithGoogle(googleReturnTo);
                } catch (err) {
                  console.error('Error al iniciar sesión con Google:', err);
                  // Sin esto el fallo era invisible: el boton volvia a su
                  // estado normal y el usuario no sabia que habia pasado.
                  toast.error('No se pudo iniciar sesión con Google', {
                    description: 'Vuelve a intentarlo o recarga la página.',
                  });
                  setIsGoogleSigningIn(false);
                }
              }}
              disabled={googleLoading || isGoogleSigningIn || loading}
            >
              <BsGoogle aria-hidden="true" />
              {isGoogleSigningIn ? 'Conectando con Google…' : 'Iniciar sesión con Google'}
            </button>
          </GoogleDirectButton>
          <p className="acc-pie">No necesitas contraseña. La primera vez que entras se crea tu cuenta.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="acc-campos">
          <div className="acc-campo">
            <label htmlFor="email">Correo electrónico</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              autoComplete="email"
              placeholder="nombre@organizacion.com"
              disabled={loading}
            />
          </div>

          <div className="acc-campo">
            <label htmlFor="password">Contraseña</label>
            <div className="acc-campo__caja acc-campo__caja--clave">
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
                autoComplete="current-password"
                disabled={loading}
              />
              <button
                type="button"
                className="acc-ver"
                onClick={() => setShowPassword(!showPassword)}
                disabled={loading}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {showPassword ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
          </div>

          <div className="acc-fila">
            <label className="acc-recordar">
              <input type="checkbox" name="rememberMe" checked={formData.rememberMe} onChange={handleChange} disabled={loading} />
              Recordarme
            </label>
            <Link to="/forgot-password" className="ctv-enlace">¿Olvidaste tu contraseña?</Link>
          </div>

          <button type="submit" className="ctv-boton" disabled={loading}>
            {loading ? 'Iniciando sesión…' : 'Iniciar sesión'}
          </button>
        </form>
      )}

      {profile === 'empresa' && (
        <p className="acc-pie">
          ¿Tu empresa aún no tiene cuenta?{' '}
          <Link to="/register/empresa" state={location.state} className="ctv-enlace">Regístrala aquí</Link>
        </p>
      )}
      {profile === 'partner' && (
        <p className="acc-pie">
          ¿Quieres ser partner? <Link to="/aliados" className="ctv-enlace">Mira cómo postular</Link>
        </p>
      )}

      {DEV_LOGIN_ENABLED && (
        <div className="acc-dev">
          <p><strong>Entorno local de pruebas</strong></p>
          <button
            type="button"
            className="ctv-boton ctv-boton--linea"
            onClick={async () => {
              try {
                setIsTestSigningIn(true);
                await loginAsTestUser();
                navigate('/b2c/dashboard', { replace: true });
              } catch (err: any) {
                toast.error('No se pudo entrar como persona de prueba', {
                  description: err?.message,
                });
              } finally {
                setIsTestSigningIn(false);
              }
            }}
            disabled={isTestSigningIn || loading}
          >
            {isTestSigningIn ? 'Entrando…' : 'Entrar como persona de prueba (B2C, sin Google)'}
          </button>
          {DEV_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              type="button"
              className="ctv-boton ctv-boton--linea"
              onClick={() => {
                if (profile === 'persona') chooseProfile('empresa');
                setFormData((prev) => ({ ...prev, email: account.email, password: DEV_SEED_PASSWORD }));
              }}
            >
              Usar cuenta: {account.label}
            </button>
          ))}
          <p>Las cuentas de empresa y partner se crean con <code>pnpm prisma:seed</code>. Solo visible en desarrollo.</p>
        </div>
      )}
    </AccesoLayout>
  );
};

export default Login;
