import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaCheckCircle, FaExclamationCircle } from 'react-icons/fa';
import Reveal from '../../../../shared/components/panel/Reveal';
import { getBatchDetail, listBatches, type UploadBatch, type UploadBatchDetail } from '../../services/batchService';
import { getCompanyDashboard, type DashboardResponse } from '../../services/dashboardService';
import { getEmissionDebt, getMyOrders, type B2BOrder, type EmissionDebt } from '../../services/ordersService';
import { getProjects, type Project } from '../../services/projectsService';
import { getTeamSummary, type TeamSummary } from '../../services/teamService';
import { btn, Card, CardHeader, cx, ErrorState, fmtCLP, fmtDate, fmtInt, fmtNum, fmtPercent, Skeleton } from '../../ui';
import { useViewHeader } from '../panelHeader';
import MonthlyEmissions from '../summary/MonthlyEmissions';
import { monthlyPoints, pendingItems } from '../summary/summaryData';
import { useEmissionsReport } from '../summary/useEmissionsReport';
import { EmptyScene, tab, tco2 } from '../viewKit';

const MAX_DETAILS = 12;
const percent = (n: number) => fmtPercent(n).replace(' ', '\u00a0');
const onDark = {
  primary: cx(btn.primary, '!bg-white !border-white !text-brand-900 hover:!bg-gray-100 focus-visible:!outline-white'),
  secondary: cx(btn.secondary, '!bg-transparent !border-white/60 !text-white hover:!border-white hover:!bg-white/10 focus-visible:!outline-white'),
};

/** "Hace 3 días" o la fecha. */
const relative = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const hours = Math.floor((Date.now() - d.getTime()) / 3_600_000);
  if (hours < 1) return 'Hace menos de una hora';
  if (hours < 24) return `Hace ${hours} ${hours === 1 ? 'hora' : 'horas'}`;
  const days = Math.floor(hours / 24);
  return days < 7 ? `Hace ${days} ${days === 1 ? 'día' : 'días'}` : fmtDate(iso);
};

interface SummaryData {
  company: DashboardResponse;
  debt: EmissionDebt | null;
  /** null: la API no respondió. */
  batches: UploadBatch[] | null;
  details: UploadBatchDetail[];
  orders: B2BOrder[] | null;
  projects: Project[];
  team: TeamSummary | null;
}

const valueOf = <T,>(r: PromiseSettledResult<T>): T | null => (r.status === 'fulfilled' ? r.value : null);

const loadSummary = async (): Promise<SummaryData | null> => {
  const [company, debt, batches, orders, projects, team] = await Promise.allSettled([
    getCompanyDashboard(),
    getEmissionDebt(),
    listBatches(),
    getMyOrders(),
    getProjects(),
    getTeamSummary(),
  ]);
  const dashboard = valueOf(company);
  if (!dashboard) return null;
  const list = valueOf(batches)?.batches ?? null;
  const details = await Promise.allSettled((list ?? []).filter((b) => b.status === 'done').slice(0, MAX_DETAILS).map((b) => getBatchDetail(b.id)));
  return {
    company: dashboard,
    debt: valueOf(debt),
    batches: list,
    details: details.flatMap((d) => (d.status === 'fulfilled' && d.value?.batch ? [d.value.batch] : [])),
    orders: valueOf(orders)?.orders ?? null,
    projects: valueOf(projects) ?? [],
    team: valueOf(team),
  };
};

const DashboardPanelView: React.FC = () => {
  const [data, setData] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const heroRef = useRef<HTMLDivElement>(null);
  const report = useEmissionsReport();

  const load = useCallback(() => {
    setLoading(true);
    loadSummary().then(setData).finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const emitted = data?.debt?.totalEmitted ?? 0;
  const compensated = data?.debt?.totalCompensated ?? 0;
  const pending = data?.debt?.tonsPending ?? 0;
  const order = data?.orders?.find((o) => o.status === 'pending') ?? null;

  const header = useMemo(() => {
    if (!data?.debt || emitted === 0) return null;
    const cta = cx(btn.primary, 'whitespace-nowrap');
    return {
      condensed: {
        anchorRef: heroRef,
        summary: pending > 0 ? `${tco2(pending)} por compensar` : `${tco2(compensated)} compensadas`,
        action: order ? (
          <Link to={tab('ordenes')} className={cta}>Ver orden</Link>
        ) : pending > 0 ? (
          <Link to={tab('proyectos')} className={cta}>Compensar</Link>
        ) : (
          <Link to={tab('certificados')} className={cta}>Ver certificados</Link>
        ),
      },
    };
  }, [data, emitted, compensated, pending, order]);
  useViewHeader(header);

  if (loading) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <p className="sr-only" role="status">Cargando el resumen de tu empresa</p>
        <Skeleton className="h-80" />
        <Skeleton className="h-48" />
      </div>
    );
  }
  if (!data) return <ErrorState title="No pudimos cargar el resumen de tu empresa" onRetry={load} />;

  const { company, debt, batches, details, projects, team } = data;
  const coverage = emitted > 0 ? Math.min(100, (compensated / emitted) * 100) : 0;
  const items = pendingItems(batches ?? [], details, company.documents);
  const usedBatches = (batches ?? []).filter((b) => b.status === 'done');
  const flights = usedBatches.reduce((sum, b) => sum + (b.metrics?.rowsSuccess ?? 0), 0);
  const points = monthlyPoints(details.flatMap((d) => d.metrics?.monthlySummaries ?? []));
  const charted = points.reduce((sum, p) => sum + p.tons, 0);
  const top = points.reduce<(typeof points)[number] | null>((best, p) => (!best || p.tons > best.tons ? p : best), null);
  const biggest = [...usedBatches].sort((a, b) => (b.metrics?.totalTonsCO2e ?? 0) - (a.metrics?.totalTonsCO2e ?? 0)).slice(0, 4);
  const project = projects.find((p) => p.status === 'active' && !p.isSoldOut) ?? null;
  const activity = (company.timeline ?? []).slice(0, 5);
  const teamTrips = team?.totals.trips ?? 0;

  return (
    <div className="flex flex-col gap-10 sm:gap-12">
      <div ref={heroRef}>
        {!debt ? (
          <ErrorState title="No pudimos cargar la huella de tu empresa" onRetry={load} />
        ) : emitted === 0 ? (
          <EmptyScene
            image="resumen-vacio"
            title="Todavía no has subido vuelos"
            text="Sube la planilla de vuelos de tu empresa. Con ella calculamos las emisiones de cada mes y cuánto falta por compensar."
          >
            <Link to={tab('manifiestos')} className={btn.primary}>Subir planilla</Link>
            <Link to={tab('calculadora')} className={btn.secondary}>Calcular un vuelo</Link>
          </EmptyScene>
        ) : (
          <section className="relative overflow-hidden rounded-xl bg-brand-900 text-white">
            <img
              src="/images/projects/ref-bosque-nativo.webp"
              alt=""
              width={960}
              height={560}
              fetchPriority="high"
              className="h-28 w-full object-cover sm:absolute sm:inset-y-0 sm:right-0 sm:h-full sm:w-3/5"
            />
            <div className="absolute inset-y-0 right-0 hidden w-3/5 bg-linear-to-r from-brand-900 to-transparent sm:block" aria-hidden="true" />
            <div className="relative p-5 sm:max-w-[34rem] sm:p-8 lg:py-10">
              <h2 className="m-0 font-semibold leading-tight text-white tabular-nums">
                {pending > 0 ? (
                  <>
                    <span className="block font-display text-4xl sm:text-5xl">{tco2(pending)}</span>
                    <span className="mt-1 block text-xl">por compensar</span>
                  </>
                ) : (
                  <span className="block text-2xl sm:text-3xl">Toda la huella registrada está compensada</span>
                )}
              </h2>
              <div
                className="mt-6 h-3 overflow-hidden rounded-sm bg-white/20"
                role="progressbar"
                aria-valuenow={Math.round(coverage)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Parte de la huella compensada"
              >
                <div className="ctv-fill bg-brand-400" style={{ '--ctv-v': coverage } as React.CSSProperties} />
              </div>
              <p className="m-0 mt-3 text-base text-white tabular-nums">
                {tco2(compensated)} compensadas de {tco2(emitted)} ({percent(coverage)})
                {flights > 0 && `, en ${fmtInt(flights)} ${flights === 1 ? 'vuelo' : 'vuelos'}`}.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                {order ? (
                  <Link to={tab('ordenes')} className={onDark.primary}>Ver orden por transferir</Link>
                ) : pending > 0 ? (
                  <Link to={tab('proyectos')} className={onDark.primary}>Compensar la huella</Link>
                ) : (
                  <Link to={tab('certificados')} className={onDark.primary}>Ver certificados</Link>
                )}
                <Link to={tab('manifiestos')} className={onDark.secondary}>Subir vuelos</Link>
              </div>
            </div>
          </section>
        )}
      </div>

      <section aria-labelledby="b2b-falta" className="grid gap-5 lg:grid-cols-[16rem_1fr] lg:gap-10">
        <div>
          <h2 id="b2b-falta" className="m-0 text-xl font-semibold leading-snug text-gray-900">
            {items.length > 0 ? 'Qué falta completar' : batches ? 'No falta nada por completar' : 'Qué falta completar'}
          </h2>
          {emitted > 0 && (
            <>
              <p className="m-0 mt-2 text-sm text-gray-600">El informe de emisiones incluye los vuelos de tus planillas.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={() => report.download('pdf')} disabled={report.busy !== null} className={btn.secondary}>
                  {report.busy === 'pdf' ? 'Generando PDF' : 'Informe en PDF'}
                </button>
                <button type="button" onClick={() => report.download('xlsx')} disabled={report.busy !== null} className={btn.ghost}>
                  {report.busy === 'xlsx' ? 'Generando Excel' : 'En Excel'}
                </button>
              </div>
              {report.error && <p role="alert" className="m-0 mt-2 text-sm text-rose-700">{report.error}</p>}
            </>
          )}
        </div>

        {!batches && (
          <p role="alert" className="m-0 text-sm text-gray-700">
            No pudimos revisar tus planillas.{' '}
            <button type="button" onClick={load} className={cx(btn.ghost, '!px-1')}>Reintentar</button>
          </p>
        )}
        {items.length > 0 && (
          <ul className="m-0 list-none divide-y divide-gray-200 border-y border-gray-200 p-0 lg:col-start-2">
            {items.map((it) => (
              <li key={it.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:gap-5">
                <div className="flex min-w-0 flex-1 gap-3">
                  <FaExclamationCircle className="mt-1 h-4 w-4 flex-shrink-0 text-amber-600" aria-hidden="true" />
                  <div className="min-w-0">
                    <h3 className="m-0 text-base font-semibold text-gray-900 [overflow-wrap:anywhere]">{it.title}</h3>
                    <p className="m-0 mt-1 max-w-[60ch] text-sm text-gray-600">{it.text}</p>
                  </div>
                </div>
                <Link to={tab(it.tab)} className={cx(btn.secondary, 'ml-7 flex-shrink-0 self-start sm:ml-0 sm:self-auto')}>{it.action}</Link>
              </li>
            ))}
          </ul>
        )}
        {items.length === 0 && batches && (
          <p className="m-0 flex items-start gap-3 text-base text-gray-700">
            <FaCheckCircle className="mt-1 h-4 w-4 flex-shrink-0 text-brand-700" aria-hidden="true" />
            {emitted > 0 ? 'Todas las filas de tus planillas entraron al cálculo y tus documentos están al día.' : 'Tus documentos están al día.'}
          </p>
        )}
      </section>

      {points.length > 0 && top && (
        <Reveal as="section">
          <h2 className="m-0 text-xl font-semibold leading-snug text-gray-900">De dónde viene la huella</h2>
          <p className="m-0 mt-1 text-base text-gray-600 tabular-nums">
            {points.length > 1
              ? `El mes con más emisiones fue ${top.name}: ${tco2(top.tons)}, el ${percent((top.tons / charted) * 100)} del total de estos meses.`
              : `Todos los vuelos son de ${top.name}.`}
          </p>
          <div className="mt-5 grid gap-4 lg:grid-cols-12">
            <Card className="p-5 sm:p-6 lg:col-span-7">
              <CardHeader
                title="Emisiones por mes"
                subtitle={usedBatches.length > details.length ? `En tCO₂e, con ${fmtInt(details.length)} de tus ${fmtInt(usedBatches.length)} planillas` : 'En tCO₂e'}
              />
              <MonthlyEmissions points={points} />
            </Card>
            <div className="lg:col-span-5 lg:px-4 lg:py-6">
              <h3 className="m-0 text-base font-semibold text-gray-900">Planillas que más suman</h3>
              <ul className="m-0 mt-4 flex list-none flex-col gap-5 p-0">
                {biggest.map((b) => {
                  const tons = b.metrics?.totalTonsCO2e ?? 0;
                  return (
                    <li key={b.id}>
                      <div className="flex items-baseline justify-between gap-4 text-sm">
                        <span className="min-w-0 truncate text-gray-700" title={b.filename}>{b.filename}</span>
                        <span className="flex-shrink-0 font-semibold text-gray-900 tabular-nums">{tco2(tons)}</span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-sm bg-gray-200" aria-hidden="true">
                        <div className="ctv-fill bg-brand-900" style={{ '--ctv-v': (tons / (biggest[0].metrics?.totalTonsCO2e || 1)) * 100 } as React.CSSProperties} />
                      </div>
                    </li>
                  );
                })}
              </ul>
              {teamTrips > 0 && team && (
                <p className="m-0 mt-6 border-t border-gray-200 pt-4 text-sm text-gray-600 tabular-nums">
                  Aparte de este total, tu equipo registró {fmtInt(teamTrips)} {teamTrips === 1 ? 'viaje' : 'viajes'} en los últimos 30 días: {tco2(team.totals.co2Tons)}.{' '}
                  <Link to={tab('equipo')} className="font-semibold text-brand-700 underline underline-offset-4">Ver equipo</Link>
                </p>
              )}
            </div>
          </div>
        </Reveal>
      )}

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
        {(order || project) && (
          <section className="lg:col-span-7">
            <h2 className="m-0 text-xl font-semibold leading-snug text-gray-900">Qué puedes hacer ahora</h2>
            {order ? (
              <Card className="mt-5 flex flex-col gap-5 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-6">
                <div className="min-w-0">
                  <h3 className="m-0 text-base font-semibold text-gray-900">Transferir la orden de {tco2(order.tonsTco2)}</h3>
                  <p className="m-0 mt-2 font-display text-3xl font-semibold text-gray-900 tabular-nums">{fmtCLP(order.amount)}</p>
                  <p className="m-0 mt-2 text-sm text-gray-600">
                    {order.project?.name ? `${order.project.name}, creada` : 'Creada'} el {fmtDate(order.createdAt)}
                  </p>
                </div>
                <Link to={tab('ordenes')} className={cx(btn.primary, 'flex-shrink-0')}>Ver datos para transferir</Link>
              </Card>
            ) : project && (
              <Card className="mt-5 overflow-hidden">
                {project.photos[0] && (
                  <img src={project.photos[0].url} alt={`Foto de ${project.name}`} width={800} height={400} loading="lazy" decoding="async" className="h-52 w-full object-cover" />
                )}
                <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-6">
                  <div className="min-w-0">
                    <h3 className="m-0 text-base font-semibold text-gray-900">{project.name}</h3>
                    <p className="m-0 mt-1 text-sm text-gray-600">{project.location}</p>
                    <p className="m-0 mt-3 text-sm text-gray-600">
                      <span className="text-xl font-semibold text-gray-900 tabular-nums">{fmtCLP(project.pricePerTonCLP)}</span> por tonelada
                    </p>
                  </div>
                  <Link to={tab('proyectos')} className={cx(btn.secondary, 'flex-shrink-0')}>Ver proyectos</Link>
                </div>
              </Card>
            )}
          </section>
        )}
        <section className={order || project ? 'lg:col-span-5' : 'lg:col-span-12'}>
          <h2 className="m-0 text-xl font-semibold leading-snug text-gray-900">Actividad reciente</h2>
          {activity.length === 0 ? (
            <p className="m-0 mt-3 text-sm text-gray-600">Aquí verás los cambios de estado y los documentos de tu empresa.</p>
          ) : (
            <ul className="m-0 mt-3 list-none divide-y divide-gray-200 p-0">
              {activity.map((ev, i) => (
                <li key={`${ev.timestamp}-${i}`} className="flex items-baseline justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="m-0 text-sm font-medium text-gray-900">{ev.title}</p>
                    {ev.description && <p className="m-0 mt-0.5 text-sm text-gray-600">{ev.description}</p>}
                  </div>
                  <span className="flex-shrink-0 text-sm text-gray-500">{relative(ev.timestamp)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

export default DashboardPanelView;
