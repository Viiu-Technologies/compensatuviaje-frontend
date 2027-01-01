import { describe, expect, it } from 'vitest';
import type { EsgProject } from '../../types/partner.types';
import type { ProjectEvidence } from '../../types/evidence.types';
import { byUrgency, cycleOf, hasPendingMonthly, unitInfo, type Stage } from './ciclo';
import { plotOf } from './components/Parcela';
import { monthSteps, nextStepOf, startPath } from './resumen';

const project = (over: Partial<EsgProject> = {}) => ({
  id: 'p1', name: 'Quillayes', status: 'active', impact_unit: 'tree', impact_unit_type: 'Árbol',
  capacity_total: 1000, capacity_sold: 100, monthly_stock_approved: 50, monthly_stock_remaining: 20, ...over,
}) as EsgProject;

const evidence = (over: Partial<ProjectEvidence> = {}) => ({
  id: 'e1', evidenceType: 'monthly_restock', status: 'approved', unitsVerified: 40, createdAt: '2026-12-01T12:00:00Z', files: [], ...over,
}) as ProjectEvidence;

const stage = (p: Partial<EsgProject>, list: ProjectEvidence[] | null = []) => cycleOf(project(p), list).stage;

describe('evidencia pendiente', () => {
  it('no cuenta las fotos con que se creó el proyecto', () => {
    expect(hasPendingMonthly([evidence({ evidenceType: 'initial', status: 'pending_approval' })])).toBe(false);
    expect(hasPendingMonthly([evidence({ status: 'pending_approval' })])).toBe(true);
  });
});

describe('cycleOf', () => {
  const pending = evidence({ status: 'pending_approval', createdAt: '2026-12-20T12:00:00Z' });
  const rejected = evidence({ status: 'rejected', createdAt: '2026-12-20T12:00:00Z' });
  const unsold = { monthly_stock_remaining: 50 };
  const cases: [string, Partial<EsgProject>, ProjectEvidence[] | null, Stage][] = [
    ['con ventas del cupo toca subir', {}, [], 'subir'],
    ['sin ventas está en venta', unsold, [], 'venta'],
    ['evidencia mensual pendiente', {}, [pending], 'revision'],
    ['la inicial pendiente no lo pone en revisión', {}, [evidence({ evidenceType: 'initial', status: 'pending_approval' })], 'subir'],
    ['última rechazada', {}, [evidence(), rejected], 'corregir'],
    ['rechazada y luego aprobada', unsold, [rejected, evidence({ createdAt: '2026-12-28T12:00:00Z' })], 'venta'],
    ['en pausa por rechazo toca corregir', { status: 'paused' }, [rejected, evidence()], 'corregir'],
    ['en pausa sin rechazo', { status: 'paused' }, [], 'sin_cupo'],
    ['en pausa con la última aprobada', { status: 'paused' }, [evidence({ status: 'rejected', createdAt: '2026-11-01T12:00:00Z' }), evidence()], 'sin_cupo'],
    ['en pausa con la corrección enviada', { status: 'paused' }, [rejected, evidence({ status: 'pending_approval', createdAt: '2026-12-28T12:00:00Z' })], 'revision'],
    ['aprobado sin ventas', { status: 'approved', ...unsold }, [], 'por_activar'],
    ['falló la consulta', {}, null, 'desconocido'],
    ['borrador', { status: 'draft' }, [], 'borrador'],
    ['enviado', { status: 'pending_review' }, [], 'enviado'],
    ['rechazado', { status: 'rejected' }, [], 'rechazado'],
  ];
  it.each(cases)('%s', (_, over, list, expected) => expect(stage(over, list)).toBe(expected));

  it('suma solo las unidades aprobadas de evidencias mensuales', () => {
    const list = [evidence(), evidence({ unitsVerified: 10 }), pending, evidence({ evidenceType: 'initial', unitsVerified: 99 })];
    expect(cycleOf(project(), list).verified).toBe(50);
    expect(cycleOf(project(), null).verified).toBeNull();
  });

  it('pone primero lo que espera al partner y lo que vence antes', () => {
    const at = (name: string, over: Partial<EsgProject>) => {
      const p = project({ name, ...over });
      return { project: p, evidences: [], cycle: cycleOf(p, []) };
    };
    const list = [at('venta', unsold), at('tarde', { stock_period_end: '2027-01-20' }), at('pronto', { stock_period_end: '2027-01-05' })];
    expect(list.sort(byUrgency).map((i) => i.project.name)).toEqual(['pronto', 'tarde', 'venta']);
  });
});

describe('unitInfo', () => {
  it('usa la unidad real y no el «tree» que escribe el backend', () => {
    expect(unitInfo({ impact_unit: 'tree', impact_unit_type: 'Kilogramo' }).many).toBe('kilos');
    expect(unitInfo({ impact_unit: 'tree' }).many).toBe('unidades');
  });
});

describe('plotOf', () => {
  const base = { capacity: 1000, sold: 100, verified: 40, soldThisMonth: 30, leftThisMonth: 20 };
  it('reparte la capacidad en 100 dibujos', () => {
    expect(plotOf(base)).toEqual({ scale: 10, cells: 100, soldCells: 10, greenCells: 4, monthFrom: 7, monthTo: 12 });
  });
  it('lo que existe ocupa al menos un dibujo y lo pendiente no desaparece', () => {
    expect(plotOf({ ...base, sold: 1, verified: 0 }).soldCells).toBe(1);
    expect(plotOf({ ...base, verified: 99 }).greenCells).toBe(9);
  });
  it('no pasa de la capacidad', () => {
    const plot = plotOf({ ...base, capacity: 7, sold: 9, verified: 9, leftThisMonth: 5 });
    expect(plot).toMatchObject({ cells: 7, soldCells: 7, greenCells: 7, monthTo: 7 });
  });
});

describe('textos del resumen', () => {
  it('un proyecto en pausa por rechazo lleva a corregir y dice el motivo', () => {
    const p = project({ status: 'paused' });
    const list = [evidence({ status: 'rejected', adminNotes: 'Fotos borrosas' })];
    const step = nextStepOf({ project: p, evidences: list, cycle: cycleOf(p, list) });
    expect(step.to).toBe('/partner/projects/p1/restock');
    expect(step.text).toContain('Fotos borrosas');
    expect(step.text).toContain('no se vende');
  });
  it('marca el paso del mes', () => {
    const p = project();
    expect(monthSteps({ project: p, evidences: [], cycle: cycleOf(p, []) })?.map((s) => s.state)).toEqual(['listo', 'aqui', 'luego', 'luego']);
    const draft = project({ status: 'draft' });
    expect(monthSteps({ project: draft, evidences: [], cycle: cycleOf(draft, []) })).toBeNull();
  });
});

describe('startPath', () => {
  const onboarding = (completed: boolean) => ({ completed, percentage: 0, steps: { profile: completed, logo: completed, bank_details: completed } }) as never;
  const kyb = (e: object | null) => ({ latest_evaluation: e }) as never;
  const approved = kyb({ admin_decision: 'approved' });
  it('sigue el orden perfil, verificación, proyecto', () => {
    expect(startPath(onboarding(false), kyb(null), false)?.next.to).toBe('/partner/profile');
    expect(startPath(onboarding(true), kyb(null), false)?.next.to).toBe('/partner/kyb');
    expect(startPath(onboarding(true), approved, false)?.next.to).toBe('/partner/projects/create');
    expect(startPath(onboarding(true), approved, true)).toBeNull();
  });
  it('dice el motivo del rechazo', () => {
    expect(startPath(onboarding(true), kyb({ admin_decision: 'rejected', admin_reason: 'Falta el RUT' }), false)?.next.text).toContain('Falta el RUT');
  });
});
