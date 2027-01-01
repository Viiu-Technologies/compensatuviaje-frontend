import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { McpConnectTrigger } from '../../../shared/components/McpConnectTrigger';
import { useViewHeader } from '../../../shared/components/panel/viewHeader';
import type { PartnerStats } from '../../../types/partner.types';
import { byUrgency, cycleOf, NEEDS_PARTNER, type ProjectInCycle } from '../ciclo';
import Dinero from '../components/Dinero';
import Estacas from '../components/Estacas';
import Parcela, { plotData } from '../components/Parcela';
import ProjectPhoto from '../components/ProjectPhoto';
import { usePartnerContext } from '../context/PartnerContext';
import { monthSteps, nextStepOf, startPath } from '../resumen';
import { getProjectEvidence } from '../services/evidenceApi';
import { getPartnerProjects, getPartnerSettlements, getPartnerStats, type PartnerSettlementsData } from '../services/partnerApi';
import { btn, cx, ErrorState, fmtInt, fmtKgAuto, H2, Skeleton } from '../ui';

/** El máximo que entrega la API por página. */
const PAGE = 50;
const SHOWN = 6;
/** Los demás todavía no tienen evidencia mensual que consultar. */
const WITH_EVIDENCE = ['active', 'approved', 'paused'];

interface SummaryData {
  /** null: la API no respondió. */
  projects: ProjectInCycle[] | null;
  total: number;
  money: PartnerSettlementsData | null;
  stats: PartnerStats | null;
}

const valueOf = <T,>(r: PromiseSettledResult<T>): T | null => (r.status === 'fulfilled' ? r.value : null);

const loadSummary = async (): Promise<SummaryData> => {
  const [list, money, stats] = await Promise.allSettled([getPartnerProjects({ limit: PAGE }), getPartnerSettlements(), getPartnerStats()]);
  const found = valueOf(list);
  const projects = found && await Promise.all(found.projects.map(async (project): Promise<ProjectInCycle> => {
    const evidences = WITH_EVIDENCE.includes(project.status)
      ? await getProjectEvidence(project.id, { type: 'monthly_restock' }).then((r) => r?.data?.evidences ?? null, () => null)
      : [];
    return { project, evidences, cycle: cycleOf(project, evidences) };
  }));
  return {
    projects: projects && projects.sort(byUrgency),
    total: found?.pagination?.total ?? found?.projects.length ?? 0,
    money: valueOf(money),
    stats: valueOf(stats),
  };
};

/** Resumen del partner: qué hacer ahora, cuánto se le debe y cómo van sus proyectos. */
const PartnerDashboard: React.FC = () => {
  const { onboarding, kybStatus, isDataLoaded, isProfileComplete, isKybVerified, refetch } = usePartnerContext();
  const [data, setData] = useState<SummaryData | null>(null);
  const heroRef = useRef<HTMLDivElement>(null);

  const load = useCallback(() => {
    setData(null);
    loadSummary().then(setData);
  }, []);
  useEffect(load, [load]);

  const first = data?.projects?.[0] ?? null;
  const path = onboarding && kybStatus && data?.projects ? startPath(onboarding, kybStatus, data.projects.length > 0) : null;
  const next = path?.next ?? (first ? nextStepOf(first) : null);

  const title = next?.title;
  const action = next?.action;
  const to = next?.to;
  const header = useMemo(() => (title && action && to ? {
    condensed: { anchorRef: heroRef, summary: title, action: <Link to={to} className={cx('campo', btn.primary, 'whitespace-nowrap')}>{action}</Link> },
  } : null), [title, action, to]);
  useViewHeader(header);

  if (!isDataLoaded || !data) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <p className="sr-only" role="status">Cargando el resumen de tus proyectos</p>
        <Skeleton className="h-24 max-w-xl" />
        <Skeleton className="h-64" />
        <Skeleton className="h-40" />
      </div>
    );
  }
  const retry = () => { void refetch(); load(); };
  if (!onboarding || !kybStatus) return <ErrorState title="No pudimos cargar el estado de tu cuenta" onRetry={retry} />;

  const money = <Dinero money={data.money} onRetry={load} link />;
  if (!data.projects) {
    return (
      <div className="flex flex-col gap-12">
        <ErrorState title="No pudimos cargar tus proyectos" onRetry={retry} />
        {money}
      </div>
    );
  }

  const others = path ? data.projects : data.projects.slice(1);
  const pendingOthers = others.filter((p) => NEEDS_PARTNER.includes(p.cycle.stage)).length;
  const steps = path?.steps ?? (first && monthSteps(first));
  const waits = !path && first && !NEEDS_PARTNER.includes(first.cycle.stage);
  const unlocked = isProfileComplete && isKybVerified;
  const hasMoney = data.money && (data.money.settlements.length > 0 || data.money.summary.unsettledAmount > 0);
  const compensated = data.stats?.compensations;

  return (
    <div className="flex flex-col gap-12 sm:gap-14">
      {next && (
        <section aria-labelledby="ptr-ahora">
          <div ref={heroRef} className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div className="min-w-0">
              <h2 id="ptr-ahora" className="m-0 max-w-[24ch] text-balance text-3xl font-semibold leading-tight text-gray-900 [overflow-wrap:anywhere] sm:text-4xl">{next.title}</h2>
              <p className="m-0 mt-3 max-w-[62ch] text-base text-gray-600 [overflow-wrap:anywhere]">{next.text}</p>
            </div>
            <Link to={next.to} className={cx(waits || path?.steps.some((s) => s.state === 'aqui' && s.waiting) ? btn.secondary : btn.primary, 'flex-shrink-0')}>{next.action}</Link>
          </div>
          {!path && first && <div className="mt-6"><Parcela key={first.project.id} data={plotData(first)} /></div>}
          {steps && <div className="mt-8"><Estacas label={path ? 'Camino para vender tu primer proyecto' : `El mes de ${first!.project.name}`} steps={steps} /></div>}
        </section>
      )}

      {others.length > 0 && (
        <section aria-labelledby="ptr-proyectos">
          <h2 id="ptr-proyectos" className={H2}>
            {path ? 'Tus proyectos' : pendingOthers > 0 ? `${pendingOthers === 1 ? 'Otro proyecto espera' : `Otros ${fmtInt(pendingOthers)} proyectos esperan`} algo de ti` : 'Tus otros proyectos no necesitan nada'}
          </h2>
          <ul className="m-0 mt-4 list-none divide-y divide-gray-200 border-y border-gray-200 p-0">
            {others.slice(0, SHOWN).map((item) => {
              const step = nextStepOf(item);
              return (
                <li key={item.project.id} className={cx('grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 py-4 md:gap-x-6', unlocked ? 'md:grid-cols-[auto_minmax(0,1fr)_11rem_9.5rem]' : 'md:grid-cols-[auto_minmax(0,1fr)_11rem]')}>
                  <ProjectPhoto item={item} />
                  <div className="min-w-0">
                    <h3 className="m-0 text-base font-semibold leading-snug text-gray-900 [overflow-wrap:anywhere]">{unlocked ? step.title : item.project.name}</h3>
                    <p className="m-0 mt-1 text-sm text-gray-600 [overflow-wrap:anywhere]">{step.text}</p>
                  </div>
                  <div className="col-span-2 hidden md:col-span-1 md:block"><Parcela mini data={plotData(item)} /></div>
                  {unlocked && (
                    <Link to={step.to} aria-label={`${step.action}: ${item.project.name}`} className={cx(btn.secondary, 'col-span-2 md:col-span-1')}>{step.action}</Link>
                  )}
                </li>
              );
            })}
          </ul>
          {unlocked && others.length > SHOWN && (
            <Link to="/partner/projects" className={cx(btn.secondary, 'mt-4')}>Ver los {fmtInt(data.total)} proyectos</Link>
          )}
        </section>
      )}

      {(!path || hasMoney || !data.money) && money}

      <section className="flex flex-col gap-4 border-t border-gray-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="m-0 max-w-[60ch] text-base text-gray-600">
          {compensated && compensated.total_kg_co2 > 0
            ? `Con tus proyectos se han compensado ${fmtKgAuto(compensated.total_kg_co2)} de CO₂. Puedes consultar estos datos desde Claude o ChatGPT.`
            : 'Puedes consultar los datos de tus proyectos desde Claude o ChatGPT.'}
        </p>
        <McpConnectTrigger role="partner" />
      </section>
    </div>
  );
};

export default PartnerDashboard;
