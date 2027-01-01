import React, { useMemo, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { FaCheckCircle, FaChevronLeft, FaChevronRight, FaClock } from 'react-icons/fa';
import Reveal from '../../../../shared/components/panel/Reveal';
import { TREES } from '../../../../shared/components/nature/trees';
import type { B2CCalculation } from '../../services/b2cApi';
import { btn, fmtDate, fmtInt, fmtKgAuto, fmtPercent } from '../../ui';
import { MAX_PER_PAYMENT, compensateUrl, groupByMonth, monthSlots, sumKg, type MonthSlot } from '../../utils/tripRoutes';
import './MonthChart.css';

interface MonthChartProps {
  trips: B2CCalculation[];
  tripTitle: (t: B2CCalculation) => string;
  now?: Date;
}

/** Viajes a la vista en el mes elegido; el resto se ve en Mis viajes. */
const TRIPS_SHOWN = 4;

const WIDE = '(min-width: 640px)';
const useIsWide = () =>
  useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(WIDE);
      query.addEventListener('change', notify);
      return () => query.removeEventListener('change', notify);
    },
    () => window.matchMedia(WIDE).matches,
    () => true,
  );

const donePercent = (m: MonthSlot) => (m.kg > 0 ? ((m.kg - m.pendingKg) / m.kg) * 100 : 0);
const monthName = (m: MonthSlot) => m.label.split(' ')[0].toLowerCase();

/** El mes más reciente con algo pendiente o, si no hay, el último con viajes. */
const defaultMonth = (months: MonthSlot[]) => {
  const recent = [...months].reverse();
  return recent.find((m) => m.pending.length > 0) ?? recent.find((m) => m.trips.length > 0);
};

/** La conclusión del gráfico, para no tener que buscarla en las barras. */
function headline(months: MonthSlot[], top: MonthSlot | undefined, isCurrent: boolean) {
  if (!top) return 'Sin viajes en estos meses';
  const withTrips = months.filter((m) => m.trips.length > 0).length;
  if (months.filter((m) => m.kg === top.kg).length > 1) return 'Tu huella mes a mes';
  const name = monthName(top);
  if (withTrips === 1) return `Tu huella está toda en ${name}`;
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${isCurrent ? 'es' : 'fue'} tu mes con más huella`;
}

const Grove: React.FC = () => (
  <svg viewBox="0 0 80 40" preserveAspectRatio="xMidYMax slice">
    {([['cipres', 8, 0.95], ['araucaria', 24, 1.15], ['coihue', 41, 0.95], ['cipres', 57, 1.2], ['araucaria', 73, 0.9]] as const).map(([kind, x, s]) => (
      <path key={x} d={TREES[kind]} transform={`translate(${x} 40) scale(${s})`} />
    ))}
  </svg>
);

/** Huella por mes: el alto es lo emitido y lo verde, lo que ya se compensó. */
const MonthChart: React.FC<MonthChartProps> = ({ trips, tripTitle, now }) => {
  const isWide = useIsWide();
  const [today] = useState(() => now ?? new Date());
  // Con doce barras en celular, cada una queda más angosta que un dedo; con poca
  // historia, serían casi todas vacías.
  const size = useMemo(() => {
    const [firstOfSix] = monthSlots([], today, 0, 6);
    return isWide && groupByMonth(trips).some((m) => m.id && m.id < firstOfSix.id) ? 12 : 6;
  }, [isWide, trips, today]);
  const [back, setBack] = useState(0);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const months = useMemo(() => monthSlots(trips, today, back, size), [trips, today, back, size]);
  const hasOlder = useMemo(() => groupByMonth(trips).some((m) => m.id && m.id < months[0].id), [trips, months]);
  const top = months.reduce<MonthSlot | undefined>((best, m) => (m.kg > (best?.kg ?? 0) ? m : best), undefined);
  const totalKg = months.reduce((sum, m) => sum + m.kg, 0);
  const month = months.find((m) => m.id === pickedId && m.trips.length > 0) ?? defaultMonth(months);
  const done = month ? donePercent(month) : 0;
  const batch = month?.pending.slice(0, MAX_PER_PAYMENT) ?? [];

  const move = (step: number) => {
    setBack((b) => Math.max(0, b + step));
    setPickedId(null);
  };

  return (
    <section aria-labelledby="meses-titulo" className="meses-seccion" data-size={size}>
      <div>
        <div className="meses-cabeza">
          <div>
            <h2 id="meses-titulo" className="sigue-titulo">{headline(months, top, back === 0 && top === months[size - 1])}</h2>
            <p>
              {top && `${fmtKgAuto(top.kg)} de los ${fmtKgAuto(totalKg)} que emitiste en estos ${size} meses.`}
            </p>
          </div>
          {(hasOlder || back > 0) && (
            <div className="flex gap-2">
              <button type="button" className={btn.icon} onClick={() => move(1)} disabled={!hasOlder} aria-label={`Ver los ${size} meses anteriores`}>
                <FaChevronLeft aria-hidden="true" />
              </button>
              <button type="button" className={btn.icon} onClick={() => move(-1)} disabled={back === 0} aria-label={`Ver los ${size} meses siguientes`}>
                <FaChevronRight aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <p className="meses-leyenda" aria-hidden="true">
          <span data-tone="done">Compensado</span>
          <span data-tone="pending">Por compensar</span>
        </p>

        <Reveal key={`${back}-${size}`}>
          <ol className="meses" style={{ '--n': size } as React.CSSProperties}>
            {months.map((m, i) => {
              const percent = donePercent(m);
              const style = { '--i': i, '--alto': top ? m.kg / top.kg : 0, '--hecho': `${percent}%` } as React.CSSProperties;
              const bar = (
                <span aria-hidden="true">
                  <span className="mes-zona">
                    {m.kg > 0 && (
                      <>
                        <span className="mes-kg">{fmtKgAuto(m.kg)}</span>
                        <span className="mes-barra">{percent > 0 && <span className="mes-hecho"><Grove /></span>}</span>
                      </>
                    )}
                  </span>
                  <span className="mes-nombre">{m.short}</span>
                  <span className="mes-ano">{i === 0 || m.id.endsWith('-01') ? m.year : ''}</span>
                </span>
              );
              return (
                <li key={m.id} style={style} data-top={m === top || undefined}>
                  {m.trips.length > 0 ? (
                    <button type="button" aria-pressed={m.id === month?.id} onClick={() => setPickedId(m.id)}>
                      {bar}
                      <span className="sr-only">{m.label}: {fmtKgAuto(m.kg)}, {fmtPercent(percent)} compensado</span>
                    </button>
                  ) : (
                    <div>{bar}<span className="sr-only">{m.label}: sin viajes</span></div>
                  )}
                </li>
              );
            })}
          </ol>
        </Reveal>
      </div>

      {month && (
        <div className="meses-detalle">
          <div>
            <h3>{month.label}</h3>
            <p role="status">
              {fmtKgAuto(month.kg)} en {fmtInt(month.trips.length)} {month.trips.length === 1 ? 'viaje' : 'viajes'}.{' '}
              {month.pending.length === 0
                ? 'Todo compensado.'
                : done > 0 ? `Compensaste ${fmtKgAuto(month.kg - month.pendingKg)}.` : 'Nada compensado todavía.'}
            </p>
            {batch.length > 0 && (
              <Link to={compensateUrl(batch)} className={`${btn.primary} mt-4`}>
                Compensar {fmtKgAuto(sumKg(batch))}
              </Link>
            )}
          </div>
          <div className="min-w-0">
            <ul>
              {month.trips.slice(0, TRIPS_SHOWN).map((t) => (
                <li key={t.id}>
                  {t.isCompensated
                    ? <FaCheckCircle className="text-brand-700" aria-label="Compensado" />
                    : <FaClock className="text-amber-700" aria-label="Pendiente" />}
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-gray-900">{tripTitle(t)}</span>
                    <span className="block text-sm text-gray-600">{fmtDate(t.date)}</span>
                  </span>
                  <span className="font-semibold text-gray-900 tabular-nums whitespace-nowrap">{fmtKgAuto(t.co2Kg)}</span>
                </li>
              ))}
            </ul>
            <Link to="/b2c/flights" className="meses-todos">
              {month.trips.length > TRIPS_SHOWN ? `Ver los ${fmtInt(month.trips.length)} en Mis viajes` : 'Ver todos mis viajes'}
            </Link>
          </div>
        </div>
      )}
    </section>
  );
};

export default MonthChart;
