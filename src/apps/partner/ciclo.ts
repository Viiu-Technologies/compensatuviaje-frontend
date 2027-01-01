import type { EsgProject } from '../../types/partner.types';
import type { ProjectEvidence } from '../../types/evidence.types';

export type UnitMark = 'arbol' | 'kilo' | 'agua' | 'hectarea' | 'unidad';
export interface UnitInfo { mark: UnitMark; one: string; many: string }

const UNITS: Record<string, UnitInfo> = {
  árbol: { mark: 'arbol', one: 'árbol', many: 'árboles' },
  kilogramo: { mark: 'kilo', one: 'kilo', many: 'kilos' },
  tonelada: { mark: 'kilo', one: 'tonelada', many: 'toneladas' },
  'metro cúbico': { mark: 'agua', one: 'm³', many: 'm³' },
  hectárea: { mark: 'hectarea', one: 'hectárea', many: 'hectáreas' },
  unidad: { mark: 'unidad', one: 'unidad', many: 'unidades' },
};

type WithUnit = Pick<EsgProject, 'impact_unit' | 'impact_unit_type'>;

/** El backend escribe «tree» en impact_unit cuando nadie la indicó: no dice la unidad real. */
export const unitInfo = (p?: WithUnit | null): UnitInfo => {
  const raw = (p?.impact_unit_type || p?.impact_unit || '').trim();
  const known = UNITS[raw.toLowerCase()];
  if (known) return known;
  return !raw || raw.toLowerCase() === 'tree' ? UNITS.unidad : { mark: 'unidad', one: raw, many: raw };
};

/** Las fotos con que se crea el proyecto quedan pendientes para siempre; solo cuenta la evidencia del mes. */
const monthly = (list: ProjectEvidence[]) => list.filter((e) => e.evidenceType === 'monthly_restock');

export const hasPendingMonthly = (list: ProjectEvidence[]) => monthly(list).some((e) => e.status === 'pending_approval');

export const lastMonthly = (list: ProjectEvidence[]): ProjectEvidence | null =>
  monthly(list).reduce<ProjectEvidence | null>((last, e) => (!last || e.createdAt > last.createdAt ? e : last), null);

/** En el orden en que conviene atenderlos. */
const STAGES = [
  'corregir',
  'subir',
  'borrador',
  'rechazado',
  'desconocido',
  'revision',
  'por_activar',
  'enviado',
  'sin_cupo',
  'venta',
  'completado',
] as const;
export type Stage = (typeof STAGES)[number];

/** El partner tiene algo que hacer en estas etapas. */
export const NEEDS_PARTNER: Stage[] = ['corregir', 'subir', 'borrador', 'rechazado'];

/** El backend recibe evidencia mensual en estas etapas. */
export const ACCEPTS_EVIDENCE: Stage[] = ['corregir', 'subir', 'venta', 'por_activar'];

export interface Cycle {
  stage: Stage;
  last: ProjectEvidence | null;
  /** Unidades vendidas del cupo vigente. */
  soldThisMonth: number;
  /** Unidades aprobadas en evidencias mensuales; null si no se pudieron consultar. */
  verified: number | null;
}

/** En qué paso del mes está un proyecto. `evidences` es null si la consulta falló. */
export const cycleOf = (project: EsgProject, evidences: ProjectEvidence[] | null): Cycle => {
  const last = evidences && lastMonthly(evidences);
  const soldThisMonth = Math.max(0, (project.monthly_stock_approved ?? 0) - (project.monthly_stock_remaining ?? 0));
  const verified = evidences
    && monthly(evidences).reduce((sum, e) => sum + (e.status === 'approved' ? Number(e.unitsVerified ?? 0) : 0), 0);

  const stage = (): Stage => {
    switch (project.status) {
      case 'draft': return 'borrador';
      case 'pending_review': return 'enviado';
      case 'rejected': return 'rechazado';
      case 'completed': return 'completado';
      default:
    }
    if (!evidences) return 'desconocido';
    if (hasPendingMonthly(evidences)) return 'revision';
    if (last?.status === 'rejected') return 'corregir';
    // De un proyecto en pausa el backend solo recibe la corrección de lo rechazado.
    if (project.status === 'paused') return 'sin_cupo';
    if (soldThisMonth > 0) return 'subir';
    return project.status === 'approved' ? 'por_activar' : 'venta';
  };

  return { stage: stage(), last, soldThisMonth, verified };
};

export interface ProjectInCycle { project: EsgProject; cycle: Cycle; evidences: ProjectEvidence[] | null }

/** Primero lo que espera al partner; a igual etapa, el cupo que termina antes. */
export const byUrgency = (a: ProjectInCycle, b: ProjectInCycle) =>
  STAGES.indexOf(a.cycle.stage) - STAGES.indexOf(b.cycle.stage)
  || (a.project.stock_period_end ?? '9999').localeCompare(b.project.stock_period_end ?? '9999')
  || a.project.name.localeCompare(b.project.name, 'es');
