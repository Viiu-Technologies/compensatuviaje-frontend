import React from 'react';
import { useModalDialog } from '../../../shared/components/ui/useModalDialog';
import '../../../shared/components/panel/motion.css';
/** Íconos de react-icons (B2C) o lucide (partners). */
export type IconType = React.ComponentType<{ className?: string }>;

/**
 * Piezas comunes de B2C, B2B y Partner.
 *
 * Botón principal teal sólido (como el del sitio público), superficies planas
 * con borde y radio de 12 px, verde solo para avance y ámbar solo para lo
 * pendiente. Los neutros gray toman el tono de la marca dentro de .ctv-panel.
 */

export const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(' ');

/* Botones: clases para usar en <button> o <Link>. */
const btnBase =
  'inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold no-underline transition-colors border cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700';
export const btn = {
  primary: `${btnBase} bg-brand-900 border-brand-900 text-white hover:bg-[#0B5350] hover:border-[#0B5350] active:bg-brand-950 min-h-11 px-5 py-2`,
  secondary: `${btnBase} bg-white border-gray-500 text-brand-900 hover:bg-gray-50 hover:border-brand-900 active:bg-gray-100 min-h-11 px-5 py-2`,
  ghost: `${btnBase} bg-transparent border-transparent text-brand-700 underline-offset-4 hover:underline active:bg-brand-50 min-h-11 px-3 py-2`,
  danger: `${btnBase} bg-white border-rose-300 text-rose-700 hover:bg-rose-50 active:bg-rose-100 min-h-11 px-5 py-2`,
  icon: `${btnBase} bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:text-gray-900 w-11 h-11 p-0`,
  sm: 'text-[13px]',
};

export const Card: React.FC<{ className?: string; children: React.ReactNode; as?: 'div' | 'section' | 'article' }> = ({
  className,
  children,
  as: Tag = 'section',
}) => <Tag className={cx('bg-white rounded-xl border border-gray-200', className ?? 'p-5 sm:p-6')}>{children}</Tag>;

export const CardHeader: React.FC<{
  title: string;
  subtitle?: React.ReactNode;
  /** Se acepta por compatibilidad: los títulos ya no llevan ícono. */
  icon?: IconType;
  action?: React.ReactNode;
  className?: string;
}> = ({ title, subtitle, action, className }) => (
  <div className={cx('flex items-start justify-between gap-4 flex-wrap', className ?? 'mb-4')}>
    <div className="min-w-0">
      <h2 className="text-base font-semibold text-gray-900 m-0 leading-snug">{title}</h2>
      {subtitle && <p className="text-sm text-gray-500 m-0 mt-0.5">{subtitle}</p>}
    </div>
    {action && <div className="flex-shrink-0">{action}</div>}
  </div>
);

/** Cifra principal con etiqueta y contexto. */
export const Stat: React.FC<{
  label: string;
  value: React.ReactNode;
  unit?: string;
  hint?: React.ReactNode;
  icon?: IconType;
  tone?: 'default' | 'good' | 'warning';
}> = ({ label, value, unit, hint, tone = 'default' }) => (
  <div className="min-w-0">
    <div className="text-sm font-medium text-gray-500">{label}</div>
    <div
      className={cx(
        'mt-1.5 text-2xl font-semibold leading-none tabular-nums font-display',
        tone === 'good' ? 'text-brand-700' : tone === 'warning' ? 'text-amber-800' : 'text-gray-900',
      )}
    >
      {value}
      {unit && <span className="ml-1.5 text-sm font-medium text-gray-500">{unit}</span>}
    </div>
    {hint && <div className="mt-2 text-sm text-gray-500">{hint}</div>}
  </div>
);

/** Tarjeta con una cifra: para filas de indicadores. */
export const StatCard: React.FC<React.ComponentProps<typeof Stat>> = (props) => (
  <Card className="p-5">
    <Stat {...props} />
  </Card>
);

export type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'chain';

const TONES: Record<Tone, string> = {
  success: 'bg-brand-50 text-brand-700 border-brand-100',
  warning: 'bg-amber-50 text-amber-800 border-amber-100',
  danger: 'bg-rose-50 text-rose-700 border-rose-100',
  info: 'bg-sky-50 text-sky-800 border-sky-100',
  neutral: 'bg-gray-100 text-gray-700 border-gray-200',
  chain: 'bg-brand-900/5 text-brand-900 border-brand-900/15',
};

export const Badge: React.FC<{ tone?: Tone; icon?: IconType; children: React.ReactNode; className?: string }> = ({
  tone = 'neutral',
  icon: Icon,
  children,
  className,
}) => (
  <span
    className={cx(
      'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
      TONES[tone],
      className,
    )}
  >
    {Icon && <Icon className="text-[11px] [&.lucide]:w-3 [&.lucide]:h-3" aria-hidden="true" />}
    {children}
  </span>
);

/** Con `image` (foto ambiental de public/, decorativa) reemplaza al ícono. */
export const EmptyState: React.FC<{
  icon: IconType;
  image?: string;
  title: string;
  text?: React.ReactNode;
  action?: React.ReactNode;
}> = ({ icon: Icon, image, title, text, action }) => image ? (
  <div className="grid overflow-hidden rounded-lg border border-gray-200 sm:grid-cols-2">
    <img src={image} alt="" width={1280} height={720} decoding="async" className="h-44 w-full object-cover sm:h-full sm:min-h-64" />
    <div className="flex flex-col items-start justify-center gap-2 p-6 sm:p-8">
      <h3 className="text-lg font-semibold text-gray-900 m-0">{title}</h3>
      {text && <p className="text-sm text-gray-600 m-0">{text}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  </div>
) : (
  <div className="text-center py-10 px-6">
    <Icon className="mx-auto mb-3 block text-2xl text-gray-400 [&.lucide]:w-6 [&.lucide]:h-6" aria-hidden="true" />
    <h3 className="text-base font-semibold text-gray-900 m-0">{title}</h3>
    {text && <p className="text-sm text-gray-500 m-0 mt-1.5 max-w-md mx-auto">{text}</p>}
    {action && <div className="mt-5 flex justify-center">{action}</div>}
  </div>
);

export const ErrorState: React.FC<{ title?: string; text?: string; onRetry?: () => void }> = ({
  title = 'No pudimos cargar esta información',
  text = 'Revisa tu conexión y vuelve a intentarlo.',
  onRetry,
}) => (
  <Card className="p-8 text-center" as="div">
    <h2 role="alert" className="text-base font-semibold text-gray-900 m-0">{title}</h2>
    <p className="text-sm text-gray-500 m-0 mt-1.5">{text}</p>
    {onRetry && (
      <button type="button" onClick={onRetry} className={cx(btn.primary, 'mt-5')}>
        Reintentar
      </button>
    )}
  </Card>
);

export const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cx('animate-pulse rounded-xl bg-gray-200', className)} aria-hidden="true" />
);

/** Barra de progreso de un solo color (el de la marca). */
export const Progress: React.FC<{ value: number; label?: string; className?: string }> = ({ value, label, className }) => {
  const v = Math.max(0, Math.min(100, value || 0));
  return (
    <div
      className={cx('h-2 rounded-full bg-gray-100 overflow-hidden', className)}
      role="progressbar"
      aria-valuenow={Math.round(v)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div className="ctv-fill bg-brand-600" style={{ '--ctv-v': v } as React.CSSProperties} />
    </div>
  );
};

/** Barra de balance: el total es lo emitido y el relleno verde, lo compensado. */
export const BalanceBar: React.FC<{ percent: number; label: string; className?: string }> = ({ percent, label, className }) => {
  const v = Math.max(0, Math.min(100, percent || 0));
  return (
    <div
      className={cx('h-3 rounded-sm bg-gray-200 overflow-hidden', className)}
      role="progressbar"
      aria-valuenow={Math.round(v)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div className="ctv-fill bg-brand-600" style={{ '--ctv-v': v } as React.CSSProperties} />
    </div>
  );
};

/**
 * Diálogo modal simple sobre <dialog> nativo: Escape y clic fuera cierran
 * (salvo con busy); el navegador atrapa el foco y lo devuelve al elemento que
 * lo abrió.
 */
export const Dialog: React.FC<{
  open: boolean;
  title: string;
  onClose: () => void;
  busy?: boolean;
  footer?: React.ReactNode;
  children: React.ReactNode;
  size?: 'md' | 'lg';
}> = ({ open, title, onClose, busy = false, footer, children, size = 'md' }) => {
  const titleId = React.useId();
  const modal = useModalDialog({ open, onClose, busy });

  // m-auto: el preflight de Tailwind pone margin 0 y el <dialog> dejaría de centrarse.
  return (
    <dialog
      {...modal}
      aria-labelledby={titleId}
      className={cx(
        'ctv-dialog m-auto p-0 bg-white rounded-xl shadow-xl w-[calc(100%-2rem)] max-h-[90vh] overflow-y-auto outline-none overscroll-contain',
        'backdrop:bg-black/40 backdrop:overflow-hidden backdrop:overscroll-contain',
        size === 'lg' ? 'max-w-2xl' : 'max-w-md',
      )}
    >
      {open && (
        <>
          <div className="pl-6 pr-3 pt-3 pb-1 flex items-center justify-between gap-3">
            <h2 id={titleId} className="text-lg font-semibold text-gray-900 m-0">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              aria-label="Cerrar"
              className="shrink-0 inline-flex size-11 items-center justify-center rounded-lg border-0 bg-transparent text-gray-600 cursor-pointer hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <div className="px-6 pb-2 text-sm text-gray-700">{children}</div>
          {footer && <div className="px-6 pt-4 pb-5 flex justify-end gap-2 flex-wrap">{footer}</div>}
        </>
      )}
    </dialog>
  );
};

/** Clases de campos de formulario. El texto va en 16 px en celular para que iOS no haga zoom. */
export const inputCls =
  'w-full min-h-11 rounded-lg border border-gray-400 bg-white px-3 py-2 text-base sm:text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:border-brand-900 focus:ring-2 focus:ring-brand-700 disabled:bg-gray-50 disabled:text-gray-600 disabled:border-gray-200 disabled:cursor-not-allowed';
export const labelCls = 'block text-sm font-medium text-gray-700 mb-1.5';
