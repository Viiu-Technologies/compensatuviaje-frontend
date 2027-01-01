import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import B2CLayout from './B2CLayout';
import b2cApi, { type B2CCalculation, type DashboardData } from '../services/b2cApi';
import { useAirports } from '../services/airports';
import EmissionBreakdown from './dashboard/EmissionBreakdown';
import MonthChart from './dashboard/MonthChart';
import NextSteps from './dashboard/NextSteps';
import { NewsletterPrompt } from './NewsletterPreference';
import FlightRoute from './FlightRoute';
import Rolling from '../../../shared/components/panel/Rolling';
import Reveal from '../../../shared/components/panel/Reveal';
import { useAuth } from '../context/AuthContext';
import { ErrorState, Skeleton, btn, cx, fmtInt, fmtKgAuto, fmtPercent, firstName } from '../ui';
import { isGroundTrip, tripModeLabel } from '../utils/tripMode';
import './B2CDashboard.css';

const NO_TRIPS: B2CCalculation[] = [];

export const B2CDashboard: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [dataFailed, setDataFailed] = useState(false);
  const [trips, setTrips] = useState<B2CCalculation[] | null>(null);
  const [tripsFailed, setTripsFailed] = useState(false);
  const [dataKey, setDataKey] = useState(0);
  const [tripsKey, setTripsKey] = useState(0);
  const summaryRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let active = true;
    setDataFailed(false);
    b2cApi.getDashboardStats('all', { fresh: dataKey > 0 })
      .then((d) => { if (active) setData(d); })
      .catch((err) => {
        console.error('Error cargando el resumen:', err);
        if (active) setDataFailed(true);
      });
    return () => { active = false; };
  }, [dataKey]);

  useEffect(() => {
    let active = true;
    setTripsFailed(false);
    b2cApi.getAllCalculations()
      .then((t) => { if (active) setTrips(t); })
      .catch((err) => {
        console.error('Error cargando los viajes:', err);
        if (active) setTripsFailed(true);
      });
    return () => { active = false; };
  }, [tripsKey]);

  const codes = useMemo(
    () => (trips ?? NO_TRIPS).filter((t) => !isGroundTrip(t)).flatMap((t) => [t.originAirport, t.destinationAirport]).filter(Boolean),
    [trips],
  );
  const { airports, ready: airportsReady } = useAirports(codes);
  const city = (code: string) => airports[code]?.city || code;
  const tripTitle = (t: B2CCalculation) =>
    isGroundTrip(t) ? tripModeLabel(t.transportMode) : `${city(t.originAirport)} a ${city(t.destinationAirport)}`;

  if (dataFailed && !data) {
    return (
      <B2CLayout>
        <ErrorState title="No pudimos cargar tu resumen" onRetry={() => setDataKey((k) => k + 1)} />
      </B2CLayout>
    );
  }

  if (!data) {
    return (
      <B2CLayout>
        <div className="space-y-4" aria-busy="true">
          <p className="sr-only" role="status">Cargando tu resumen</p>
          <Skeleton className="h-56" />
          <Skeleton className="h-96" />
        </div>
      </B2CLayout>
    );
  }

  const { stats, nextAchievement, planetEquivalent } = data;
  const displayName = firstName(user?.nombre || data.user.nombre, user?.email);
  const hasPending = stats.totalPendingKg > 0;
  const hasTrips = stats.totalFlights > 0;

  return (
    <B2CLayout
      title={displayName ? `Hola, ${displayName}` : 'Hola'}
      condensed={
        hasPending
          ? {
              summary: `${fmtKgAuto(stats.totalPendingKg)} sin compensar`,
              action: <Link to="/b2c/projects" className={cx(btn.primary, btn.sm)}>Compensar</Link>,
              anchorRef: summaryRef,
            }
          : undefined
      }
    >
      <div className="inicio">
        <Reveal className="inicio-huella">
          <div>
            <h2 ref={summaryRef}>
              {hasPending
                ? <>Te quedan <b><Rolling value={fmtKgAuto(stats.totalPendingKg)} /></b> por compensar</>
                : hasTrips ? 'Compensaste todos tus viajes' : 'Todavía no registras viajes'}
            </h2>
            <p>
              {hasTrips ? (
                <>
                  Emitiste {fmtKgAuto(stats.totalEmissionsKg)} de CO₂e en {fmtInt(stats.totalFlights)}{' '}
                  {stats.totalFlights === 1 ? 'viaje' : 'viajes'}.
                  {stats.totalCompensatedKg > 0 && ` Ya compensaste ${fmtKgAuto(stats.totalCompensatedKg)}`}
                  {stats.totalCompensatedKg > 0 && planetEquivalent.treesCount > 0
                    && `, lo que capturan cerca de ${fmtInt(planetEquivalent.treesCount)} árboles en un año`}
                  {stats.totalCompensatedKg > 0 && '.'}
                </>
              ) : 'Elige una ruta y verás cuánto CO₂e emite y cuánto cuesta compensarla.'}
            </p>
            {!hasTrips && <Link to="/b2c/calculator" className={`${btn.primary} mt-5`}>Calcular un vuelo</Link>}
          </div>
          {hasTrips ? (
            <FlightRoute
              tone="balance"
              percent={stats.compensationRate}
              label="Parte de tu huella compensada"
              start={<><strong className="inicio-avance"><Rolling value={fmtPercent(stats.compensationRate)} /></strong> compensado</>}
              end={hasPending ? `Faltan ${fmtKgAuto(stats.totalPendingKg)}` : 'Sin pendientes'}
            />
          ) : (
            <FlightRoute tone="balance" percent={0} />
          )}
        </Reveal>

        {hasTrips && (
          tripsFailed ? (
            <ErrorState title="No pudimos cargar tus viajes" onRetry={() => setTripsKey((k) => k + 1)} />
          ) : trips && airportsReady ? (
            <>
              <Reveal>
                <NextSteps
                  trips={trips}
                  airports={airports}
                  tripTitle={tripTitle}
                  achievement={nextAchievement}
                  certificates={stats.certificatesCount}
                />
              </Reveal>
              <MonthChart trips={trips} tripTitle={tripTitle} />
            </>
          ) : (
            <div aria-busy="true">
              <p className="sr-only" role="status">Cargando tus viajes</p>
              <Skeleton className="h-[28rem]" />
            </div>
          )
        )}

        {/* Pregunta única por el boletín: desaparece cuando responde. */}
        <NewsletterPrompt />

        {hasTrips && <EmissionBreakdown />}
      </div>
    </B2CLayout>
  );
};

export default B2CDashboard;
