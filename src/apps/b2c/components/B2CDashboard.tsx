import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import B2CLayout from './B2CLayout';
import b2cApi, { type DashboardData, type DashboardPeriod } from '../services/b2cApi';
import EmissionEvolutionChart from './dashboard/EmissionEvolutionChart';
import EmissionBreakdown from './dashboard/EmissionBreakdown';
import RecentTripsTable from './dashboard/RecentTripsTable';
import NextAchievement from './dashboard/NextAchievement';
import { NewsletterPrompt } from './NewsletterPreference';
import FlightRoute from './FlightRoute';
import Reveal from '../../../shared/components/panel/Reveal';
import { useAuth } from '../context/AuthContext';
import { Card, ErrorState, Skeleton, btn, cx, fmtNum, fmtPercent, fmtInt, firstName } from '../ui';

const PERIOD_OPTIONS: { id: DashboardPeriod; label: string }[] = [
  { id: '30d', label: 'Últimos 30 días' },
  { id: '90d', label: 'Últimos 3 meses' },
  { id: '1y', label: 'Últimos 12 meses' },
  { id: 'all', label: 'Histórico total' },
];

/** Variación contra el período anterior; null cuando no hay con qué comparar. */
const deltaText = (pct: number | null) => {
  if (pct === null || pct === 0) return null;
  return `${Math.abs(pct)} % ${pct > 0 ? 'más' : 'menos'} que el período anterior`;
};

export const B2CDashboard: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<DashboardPeriod>('30d');
  const [reloadKey, setReloadKey] = useState(0);
  const summaryRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(false);
        // "Reintentar" (reloadKey > 0) siempre va al servidor.
        const dashData = await b2cApi.getDashboardStats(selectedPeriod, { fresh: reloadKey > 0 });
        setData(dashData);
      } catch (err) {
        console.error('Error cargando dashboard:', err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [selectedPeriod, reloadKey]);

  if (loading && !data) {
    return (
      <B2CLayout>
        <div className="space-y-4" aria-busy="true">
          <p className="sr-only" role="status">Cargando tu resumen</p>
          <Skeleton className="h-[26rem]" />
          <Skeleton className="h-64" />
        </div>
      </B2CLayout>
    );
  }

  if (error && !data) {
    return (
      <B2CLayout>
        <ErrorState title="No pudimos cargar tu resumen" onRetry={() => setReloadKey((k) => k + 1)} />
      </B2CLayout>
    );
  }

  if (!data) return null;

  const { stats, monthlyEvolution, emissionsByCategory, recentTrips, nextAchievement, planetEquivalent } = data;

  const displayName = firstName(user?.nombre || data.user.nombre, user?.email);
  const hasPending = stats.totalPendingTons > 0;
  const hasTrips = stats.totalFlights > 0;
  const trips = `${fmtInt(stats.totalFlights)} ${stats.totalFlights === 1 ? 'viaje' : 'viajes'}`;
  const delta = deltaText(stats.emissionsDeltaPercentage);

  const periodSelect = (
    <>
      <label htmlFor="b2c-period" className="sr-only">Período</label>
      <select
        id="b2c-period"
        value={selectedPeriod}
        onChange={(e) => setSelectedPeriod(e.target.value as DashboardPeriod)}
        className="min-h-11 max-w-[11rem] rounded-lg border border-gray-400 bg-white px-2 text-sm font-medium text-gray-900 cursor-pointer"
      >
        {PERIOD_OPTIONS.map((opt) => (
          <option key={opt.id} value={opt.id}>{opt.label}</option>
        ))}
      </select>
    </>
  );

  return (
    <B2CLayout
      title={displayName ? `Hola, ${displayName}` : 'Hola'}
      headerRightExtra={periodSelect}
      condensed={
        hasPending
          ? {
              summary: `${fmtNum(stats.totalPendingTons)} tCO₂e sin compensar`,
              action: <Link to="/b2c/projects" className={cx(btn.primary, btn.sm)}>Compensar</Link>,
              anchorRef: summaryRef,
            }
          : undefined
      }
    >
      <div className="space-y-8" aria-busy={loading}>
        {error && (
          <p role="alert" className="m-0 rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            No pudimos actualizar el período. Estás viendo las cifras anteriores.{' '}
            <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="border-0 bg-transparent p-0 font-semibold underline cursor-pointer text-rose-800">
              Reintentar
            </button>
          </p>
        )}

        <Reveal>
        <Card className="p-5 sm:p-8">
          <h2 ref={summaryRef} className="m-0 text-2xl sm:text-3xl font-semibold leading-tight text-gray-900 tabular-nums">
            {hasPending
              ? `Te quedan ${fmtNum(stats.totalPendingTons)} tCO₂e sin compensar`
              : hasTrips
                ? 'Contribuiste por toda la huella del período'
                : 'Todavía no registras viajes en este período'}
          </h2>
          <p className="m-0 mt-2 text-base text-gray-600">
            {hasTrips
              ? `${fmtNum(stats.totalEmissionsTons)} tCO₂e emitidas en ${trips}${delta ? `, ${delta}` : ''}.`
              : 'Calcula tu próximo vuelo para saber cuánto emite.'}
          </p>

          {hasTrips ? (
            <FlightRoute
              className="mt-5"
              tone="balance"
              percent={stats.compensationRate}
              label="Parte de tu huella compensada"
              start={
                <>
                  <span className="font-semibold text-brand-700">{fmtNum(stats.totalCompensatedTons)} tCO₂e compensadas</span>
                  {` (${fmtPercent(stats.compensationRate)})`}
                  {stats.totalCompensatedTons > 0 && `, lo que capturan cerca de ${fmtInt(planetEquivalent.treesCount)} árboles en un año`}
                </>
              }
              end="100 %"
            />
          ) : (
            <FlightRoute className="mt-5" tone="balance" percent={0} />
          )}

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            {hasPending ? (
              <>
                <Link to="/b2c/projects" className={btn.primary}>Compensar huella</Link>
                <Link to="/b2c/calculator" className={btn.secondary}>Calcular un viaje</Link>
              </>
            ) : hasTrips ? (
              <>
                <Link to="/b2c/certificates" className={btn.primary}>Ver certificados</Link>
                <Link to="/b2c/calculator" className={btn.secondary}>Calcular un viaje</Link>
              </>
            ) : (
              <Link to="/b2c/calculator" className={btn.primary}>Calcular un vuelo</Link>
            )}
          </div>
        </Card>
        </Reveal>

        {/* Pregunta única por el boletín: desaparece cuando responde. */}
        <NewsletterPrompt />

        <Reveal><RecentTripsTable trips={recentTrips} /></Reveal>

        <Reveal stagger className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7 min-w-0">
            <EmissionEvolutionChart data={monthlyEvolution} />
          </div>
          <div className="lg:col-span-5 min-w-0">
            <EmissionBreakdown categories={emissionsByCategory} />
          </div>
        </Reveal>

        {nextAchievement && <Reveal><NextAchievement achievement={nextAchievement} /></Reveal>}
      </div>
    </B2CLayout>
  );
};

export default B2CDashboard;
