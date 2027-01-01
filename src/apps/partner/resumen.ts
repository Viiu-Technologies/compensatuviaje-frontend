import { fmtDate, fmtInt } from '../b2c/ui';
import type { OnboardingStatus } from '../../types/partner.types';
import type { KybStatusResponse } from '../../types/kyb.types';
import { getKybVisualStatus } from '../../types/kyb.types';
import type { Paso } from './components/Estacas';
import { unitInfo, type ProjectInCycle } from './ciclo';

export interface NextStep { title: string; text: string; action: string; to: string }

const quote = (reason?: string | null) => (reason?.trim() ? ` El motivo: «${reason.trim()}»` : '');

/** Qué pasa con el proyecto y qué sigue, en una frase cada cosa. */
export const nextStepOf = ({ project, cycle }: ProjectInCycle): NextStep => {
  const url = `/partner/projects/${project.id}`;
  const { name } = project;
  const { last, soldThisMonth } = cycle;
  const unit = unitInfo(project);
  const sold = `${fmtInt(soldThisMonth)} ${soldThisMonth === 1 ? unit.one : unit.many}`;
  const ends = project.stock_period_end ? ` El cupo del mes termina el ${fmtDate(project.stock_period_end)}.` : '';
  const paused = project.status === 'paused';
  const see = { action: 'Ver proyecto', to: url };
  switch (cycle.stage) {
    case 'corregir':
      return { title: `Corrige la evidencia de ${name}`, text: `La rechazamos${last?.reviewedAt ? ` el ${fmtDate(last.reviewedAt)}` : ''}.${paused ? ' El proyecto no se vende hasta que aprobemos la corrección.' : ''}${quote(last?.adminNotes)}`, action: 'Subir evidencia corregida', to: `${url}/restock` };
    case 'subir':
      return { title: `Sube la evidencia de ${name}`, text: `Del cupo vigente se vendieron ${sold}.${project.monthly_stock_remaining ? ends : ' No queda cupo: se renueva cuando aprobemos la evidencia.'}`, action: 'Subir evidencia', to: `${url}/restock` };
    case 'sin_cupo':
      return { title: `${name} está en pausa`, text: 'No tiene cupo para vender este mes.', ...see };
    case 'revision':
      return { title: `Revisamos la evidencia de ${name}`, text: `${last ? `La enviaste el ${fmtDate(last.createdAt)}. ` : ''}No tienes que hacer nada.`, action: 'Ver evidencia', to: `${url}/restock` };
    case 'venta':
      return { title: `${name} está en venta`, text: `Aún no se vende nada del cupo vigente.${ends}`, ...see };
    case 'por_activar':
      return { title: `${name} está aprobado`, text: 'Falta que nuestro equipo lo ponga en venta.', ...see };
    case 'enviado':
      return { title: `Revisamos ${name}`, text: 'Nuestro equipo decide si se publica. No tienes que hacer nada.', ...see };
    case 'borrador':
      return { title: `Termina y envía ${name}`, text: 'Sigue en borrador: nadie lo ha revisado todavía.', ...see };
    case 'rechazado':
      return { title: `${name} fue rechazado`, text: 'Puedes editar sus datos desde el proyecto.', ...see };
    case 'completado':
      return { title: `${name} está completado`, text: 'Ya no recibe ventas.', ...see };
    default:
      return { title: `No pudimos revisar ${name}`, text: 'Falló la consulta de su evidencia. Vuelve a cargar la página.', ...see };
  }
};

/** El mes de un proyecto en venta; null si todavía no está en ese ciclo. */
export const monthSteps = ({ project, cycle }: ProjectInCycle): Paso[] | null => {
  const current = { venta: 0, corregir: 1, subir: 1, revision: 2 }[cycle.stage as string];
  if (current === undefined) return null;
  const unit = unitInfo(project);
  const unsold = project.status === 'paused' ? 'En pausa por ahora' : 'Sin ventas del cupo vigente';
  const state = (i: number): Paso['state'] => (i < current ? 'listo' : i === current ? 'aqui' : 'luego');
  return [
    { title: 'Se vende', text: cycle.soldThisMonth > 0 ? `${fmtInt(cycle.soldThisMonth)} ${cycle.soldThisMonth === 1 ? unit.one : unit.many} del cupo` : unsold, state: state(0), waiting: true },
    { title: 'Entregas y subes evidencia', text: { corregir: 'Te toca: corregir las fotos', subir: 'Te toca: subir las fotos' }[cycle.stage as string] ?? 'Con fotos de lo entregado', state: state(1) },
    { title: 'La revisamos', text: cycle.stage === 'revision' ? 'Nuestro equipo la tiene' : 'Lo hace nuestro equipo', state: state(2), waiting: true },
    { title: 'Nuevo cupo', text: 'Por 30 días desde que aprobamos', state: state(3) },
  ];
};

const KYB_STEP: Record<string, Omit<NextStep, 'to'> & { waiting?: boolean }> = {
  none: { title: 'Verifica tu empresa', text: 'Sube el dossier de tu organización. Lo revisamos antes de que puedas crear proyectos.', action: 'Ir a la verificación' },
  pending: { title: 'Estamos evaluando tu dossier', text: 'No tienes que hacer nada por ahora.', action: 'Ver estado', waiting: true },
  ai_approved_pending: { title: 'Falta la decisión de nuestro equipo', text: 'La evaluación automática de tu dossier terminó. No tienes que hacer nada por ahora.', action: 'Ver resultados', waiting: true },
  ai_rejected_pending: { title: 'Falta la decisión de nuestro equipo', text: 'La evaluación automática de tu dossier terminó. No tienes que hacer nada por ahora.', action: 'Ver resultados', waiting: true },
  rejected: { title: 'Envía otra vez tu dossier', text: 'Rechazamos la verificación de tu empresa.', action: 'Enviar un nuevo dossier' },
  error: { title: 'No pudimos evaluar tu dossier', text: 'Hubo un problema con la evaluación. Vuelve a subirlo.', action: 'Volver a intentarlo' },
};

/** Camino de un partner que todavía no tiene proyectos en marcha. */
export const startPath = (
  onboarding: OnboardingStatus,
  kyb: KybStatusResponse,
  hasProjects: boolean,
): { next: NextStep; steps: Paso[] } | null => {
  const evaluation = kyb.latest_evaluation ?? null;
  const visual = getKybVisualStatus(evaluation);
  const verified = visual === 'approved';
  if (onboarding.completed && verified && hasProjects) return null;

  const missing = [!onboarding.steps.logo && 'tu logo', !onboarding.steps.bank_details && 'tus datos bancarios', !onboarding.steps.profile && 'los datos de tu organización'].filter(Boolean);
  const kybStep = KYB_STEP[visual] ?? KYB_STEP.none;
  const next: NextStep = !onboarding.completed
    ? { title: 'Completa tu perfil', text: `${missing.length ? `Falta ${missing.join(' y ')}. ` : ''}Sin eso no puedes ${verified ? 'entrar a tus proyectos' : 'verificar tu empresa'}.`, action: 'Ir a mi perfil', to: '/partner/profile' }
    : !verified
      ? { ...kybStep, text: kybStep.text + (visual === 'rejected' ? quote(evaluation?.admin_reason) : ''), to: '/partner/kyb' }
      : { title: 'Crea tu primer proyecto', text: 'Necesitas al menos 3 fotos de la operación y un documento técnico en PDF.', action: 'Crear proyecto', to: '/partner/projects/create' };

  const done = [onboarding.completed, verified, hasProjects];
  const current = done.indexOf(false);
  const state = (i: number): Paso['state'] => (done[i] ? 'listo' : i === current ? 'aqui' : 'luego');
  return {
    next,
    steps: [
      { title: 'Completa tu perfil', text: 'Logo y datos bancarios', state: state(0) },
      { title: 'Verifica tu empresa', text: 'Revisamos tu dossier', state: state(1), waiting: kybStep.waiting },
      { title: 'Crea un proyecto', text: 'Con fotos y documentos', state: state(2) },
      { title: 'Lo revisamos y se vende', text: 'Cada mes subes evidencia', state: 'luego' },
    ],
  };
};

/** "diciembre de 2026" desde "2026-12". */
export const monthName = (period: string) => {
  const d = new Date(`${period}-15T12:00:00`);
  return Number.isNaN(d.getTime()) ? period : d.toLocaleDateString('es-CL', { month: 'long', year: 'numeric' });
};
