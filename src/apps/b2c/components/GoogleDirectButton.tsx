import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import authService from '../services/authService';
import { saveAuthReturnTo } from '../services/authReturnTo';

/**
 * Botón "Iniciar sesión con Google" directo (Google Identity Services).
 *
 * Con el flujo antiguo Google mostraba "Ir a <proyecto>.supabase.co" porque el
 * callback de OAuth vive en Supabase. Aquí Google entrega el ID token en esta
 * misma página y Supabase lo canjea con signInWithIdToken: la ventana de Google
 * muestra compensatuviaje.com.
 *
 * Si falta VITE_GOOGLE_CLIENT_ID o el script de Google no carga (bloqueador,
 * red), se muestra `children`: el botón del flujo antiguo, que sigue andando.
 */

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
const GIS_SRC = 'https://accounts.google.com/gsi/client';
const LOAD_TIMEOUT_MS = 8000;

interface GoogleIdApi {
  initialize: (config: Record<string, unknown>) => void;
  renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
}
declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleIdApi } };
  }
}

let gisPromise: Promise<GoogleIdApi> | null = null;
function loadGis(): Promise<GoogleIdApi> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  if (!gisPromise) {
    gisPromise = new Promise<GoogleIdApi>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = GIS_SRC;
      script.async = true;
      // El botón es lo principal de esta pantalla para las personas.
      script.setAttribute('fetchpriority', 'high');
      const timer = setTimeout(() => reject(new Error('GIS timeout')), LOAD_TIMEOUT_MS);
      script.onload = () => {
        clearTimeout(timer);
        const api = window.google?.accounts?.id;
        if (api) resolve(api);
        else reject(new Error('GIS sin google.accounts.id'));
      };
      script.onerror = () => {
        clearTimeout(timer);
        reject(new Error('GIS no cargó'));
      };
      document.head.appendChild(script);
    }).catch((error) => {
      gisPromise = null; // se reintenta en el próximo montaje
      throw error;
    });
  }
  return gisPromise;
}

/** Nonce aleatorio y su SHA-256 en hex (Google recibe el hash; Supabase, el valor crudo). */
async function makeNonce(): Promise<{ raw: string; hashed: string }> {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const raw = btoa(String.fromCharCode(...bytes)).replace(/[^a-zA-Z0-9]/g, '');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  const hashed = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  return { raw, hashed };
}

interface Props {
  /** Ruta interna a la que volver después de entrar (p. ej. la calculadora). */
  returnTo?: string;
  /** "signin_with" en el login, "continue_with" en el registro. */
  text?: 'signin_with' | 'continue_with' | 'signup_with';
  /** Botón del flujo antiguo: se muestra mientras carga Google o si falla. */
  children: React.ReactNode;
}

const GoogleDirectButton: React.FC<Props> = ({ returnTo, text = 'signin_with', children }) => {
  const navigate = useNavigate();
  const slotRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>(CLIENT_ID ? 'loading' : 'failed');
  const [busy, setBusy] = useState(false);
  // El callback de Google se registra una vez; returnTo puede cambiar después.
  const returnToRef = useRef(returnTo);
  returnToRef.current = returnTo;

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;

    (async () => {
      try {
        const [gis, nonce] = await Promise.all([loadGis(), makeNonce()]);
        if (cancelled || !slotRef.current) return;

        gis.initialize({
          client_id: CLIENT_ID,
          nonce: nonce.hashed,
          ux_mode: 'popup',
          auto_select: false,
          cancel_on_tap_outside: true,
          callback: async ({ credential }: { credential?: string }) => {
            if (!credential) return;
            setBusy(true);
            try {
              await authService.signInWithGoogleIdToken(credential, nonce.raw);
              // /auth/callback verifica con el backend (y crea la cuenta la
              // primera vez), igual que en el flujo antiguo.
              saveAuthReturnTo(returnToRef.current);
              navigate('/auth/callback', { replace: true });
            } catch (error) {
              console.error('[Google directo] signInWithIdToken falló:', error);
              toast.error('No se pudo iniciar sesión con Google', {
                description: 'Vuelve a intentarlo o recarga la página.',
              });
              setBusy(false);
            }
          },
        });

        const width = Math.round(Math.min(400, Math.max(200, slotRef.current.parentElement?.clientWidth || 320)));
        gis.renderButton(slotRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'rectangular',
          text,
          logo_alignment: 'center',
          locale: 'es',
          width,
        });
        setState('ready');
      } catch (error) {
        console.warn('[Google directo] Se usa el flujo con redirección:', error);
        if (!cancelled) setState('failed');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [navigate, text]);

  return (
    <>
      {/* Oculto hasta que Google pinta el botón; el ancho se toma del contenedor padre. */}
      <div
        ref={slotRef}
        aria-busy={busy}
        className="!w-full !flex !justify-center !min-h-[44px]"
        style={{ display: state === 'ready' ? 'flex' : 'none', opacity: busy ? 0.5 : 1, pointerEvents: busy ? 'none' : undefined }}
      />
      {state !== 'ready' && children}
    </>
  );
};

export default GoogleDirectButton;
