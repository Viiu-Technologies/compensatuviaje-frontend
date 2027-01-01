import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Badge, cx, fmtDate, type Tone } from '../../b2c/ui';
import type { EsgProject, ProjectStatus } from '../../../types/partner.types';
import { PROJECT_STATUS_LABELS } from '../../../types/partner.types';
import { unitInfo } from '../ciclo';

/**
 * Piezas del portal de partners. Reutiliza el kit del área B2C (tarjetas,
 * botones, cifras, etiquetas) para que las tres áreas se vean iguales, y suma
 * lo propio del portal: cabecera de página, campos de solo lectura y estado de
 * proyecto.
 */
export * from '../../b2c/ui';

/** Cabecera de la vista: qué es y qué sigue. `anchorRef` marca lo que resume el encabezado al bajar. */
export const PageHeader: React.FC<{
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  back?: { to: string; label: string };
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  anchorRef?: React.Ref<HTMLElement>;
}> = ({ title, subtitle, back, meta, actions, anchorRef }) => (
  <header ref={anchorRef} className="mb-8">
    {back && (
      <Link to={back.to} className="mb-2 inline-flex min-h-11 items-center gap-1.5 text-base text-gray-600 underline-offset-4 hover:text-gray-900 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {back.label}
      </Link>
    )}
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
      <div className="min-w-0">
        {meta && <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-base text-gray-600">{meta}</div>}
        <h2 className="m-0 max-w-[26ch] text-balance text-3xl font-semibold leading-tight text-gray-900 [overflow-wrap:anywhere] sm:text-4xl">{title}</h2>
        {subtitle && <div className="m-0 mt-3 max-w-[62ch] text-base text-gray-600 [overflow-wrap:anywhere]">{subtitle}</div>}
      </div>
      {actions && <div className="flex flex-shrink-0 flex-wrap items-center gap-2 max-sm:[&>*:not([aria-label])]:flex-1">{actions}</div>}
    </div>
  </header>
);

/** Título de sección dentro de una vista. */
export const H2 = 'm-0 text-xl font-semibold leading-snug text-gray-900';

export type Marca = 'listo' | 'pendiente' | 'rechazo' | 'espera' | 'neutro';

/** Estaca de color: el estado de algo, siempre junto a su texto. */
export const Estaca: React.FC<{ marca: Marca; className?: string }> = ({ marca, className }) => (
  <svg viewBox="0 0 14 32" className={cx('estaca', className)} data-marca={marca} aria-hidden="true">
    <path d="M1 1H13V22L7 31L1 22Z" />
  </svg>
);

/** Aviso con su estaca, para lo que cambia lo que el partner puede hacer. */
export const Aviso: React.FC<{ marca: Marca; title: string; children?: React.ReactNode; action?: React.ReactNode; className?: string; alert?: boolean }> = ({
  marca,
  title,
  children,
  action,
  className,
  alert,
}) => (
  <div role={alert ? 'alert' : undefined} className={cx('flex items-start gap-4 border border-gray-300 bg-white p-5', className)}>
    <Estaca marca={marca} className="mt-0.5 flex-shrink-0" />
    <div className="min-w-0 flex-1">
      <p className="m-0 text-base font-semibold text-gray-900">{title}</p>
      {children && <div className="mt-1 max-w-[65ch] text-base text-gray-700 [overflow-wrap:anywhere]">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  </div>
);

/** Par etiqueta/valor de solo lectura. */
export const Field: React.FC<{ label: string; children: React.ReactNode; className?: string }> = ({
  label,
  children,
  className,
}) => (
  <div className={cx('min-w-0', className)}>
    <dt className="text-sm text-gray-600">{label}</dt>
    <dd className="m-0 mt-1 text-base text-gray-900 break-words">{children}</dd>
  </div>
);

const PROJECT_TONES: Record<ProjectStatus, Tone> = {
  draft: 'neutral',
  pending_review: 'warning',
  approved: 'info',
  rejected: 'danger',
  active: 'success',
  paused: 'warning',
  completed: 'chain',
};

export const ProjectStatusBadge: React.FC<{ status: ProjectStatus | string }> = ({ status }) => (
  <Badge tone={PROJECT_TONES[status as ProjectStatus] ?? 'neutral'}>
    {PROJECT_STATUS_LABELS[status as ProjectStatus] ?? status}
  </Badge>
);

/** Unidad de impacto del proyecto, en plural ("árboles"). */
export const unitOf = (p?: Pick<EsgProject, 'impact_unit' | 'impact_unit_type'> | null) => unitInfo(p).many;

/** Tono de un puntaje 0–100: verde desde 70, ámbar desde 50, rojo bajo eso. */
export const scoreTone = (score: number): 'good' | 'warning' | 'danger' =>
  score >= 70 ? 'good' : score >= 50 ? 'warning' : 'danger';

const SCORE_BAR = { good: 'bg-brand-900', warning: 'bg-[#9a6a1c]', danger: 'bg-rose-700' };
const SCORE_WORD = { good: 'Bien', warning: 'Justo', danger: 'Bajo' };

/** Puntaje de una dimensión: nombre, barra, cifra y comentario a la vista. */
export const ScoreRow: React.FC<{ label: string; score?: number | null; notes?: string | null }> = ({ label, score, notes }) => {
  const v = Math.max(0, Math.min(100, Math.round(score ?? 0)));
  const tone = scoreTone(v);
  return (
    <li className="py-4">
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-base font-semibold text-gray-900">{label}</span>
        <span className="text-base tabular-nums text-gray-600">
          {SCORE_WORD[tone]}, <strong className="font-semibold text-gray-900">{v}</strong> de 100
        </span>
      </div>
      <div className="mt-2 h-2 bg-gray-200" aria-hidden="true">
        <div className={cx('h-full', SCORE_BAR[tone])} style={{ width: `${v}%` }} />
      </div>
      {notes && <p className="m-0 mt-2 max-w-[70ch] text-base text-gray-600 [overflow-wrap:anywhere]">{notes}</p>}
    </li>
  );
};

/** Bloque plegable, cerrado al entrar. */
export const Plegable: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <details className="group border-y border-gray-200">
    <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-2 text-base font-semibold text-gray-900 [&::-webkit-details-marker]:hidden">
      {title}
      <span className="text-base font-normal text-gray-600 underline underline-offset-4">
        <span className="group-open:hidden">Ver</span>
        <span className="hidden group-open:inline">Ocultar</span>
      </span>
    </summary>
    <div className="pb-5">{children}</div>
  </details>
);

export interface Evaluacion { id: string; date: string; text: string; marca: Marca; status: string; score?: number | null }

/** Evaluaciones anteriores, la más reciente primero. */
export const HistorialEvaluaciones: React.FC<{ items: Evaluacion[] }> = ({ items }) => (
  <Plegable title={`Historial de evaluaciones (${items.length})`}>
    <ul className="m-0 list-none divide-y divide-gray-200 p-0">
      {items.map((e) => (
        <li key={e.id} className="flex items-center gap-4 py-3">
          <Estaca marca={e.marca} className="flex-shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="m-0 text-base font-semibold text-gray-900">{e.status} <span className="font-normal text-gray-600">{fmtDate(e.date)}</span></p>
            <p className="m-0 text-sm text-gray-600 [overflow-wrap:anywhere]">{e.text}</p>
          </div>
          <span className="flex-shrink-0 text-base tabular-nums text-gray-600">{e.score == null ? 'Sin puntaje' : `${e.score} de 100`}</span>
        </li>
      ))}
    </ul>
  </Plegable>
);
