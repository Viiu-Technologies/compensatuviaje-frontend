import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaCheckCircle, FaChevronLeft, FaChevronRight, FaClock } from 'react-icons/fa';
import Reveal from '../../../../shared/components/panel/Reveal';
import type { B2CCalculation } from '../../services/b2cApi';
import { btn, fmtDate, fmtInt, fmtKgAuto, fmtPercent } from '../../ui';
import { MAX_PER_PAYMENT, compensateUrl, groupByMonth, monthSlots, sumKg, type MonthSlot } from '../../utils/tripRoutes';
import './MonthWindows.css';

interface MonthWindowsProps {
  trips: B2CCalculation[];
  tripTitle: (t: B2CCalculation) => string;
  now?: Date;
}

/** Viajes a la vista en el mes elegido; el resto se ve en Mis viajes. */
const TRIPS_SHOWN = 4;

const donePercent = (m: MonthSlot) => (m.kg > 0 ? ((m.kg - m.pendingKg) / m.kg) * 100 : 0);

/** El mes más reciente con algo pendiente o, si no hay, el último con viajes. */
const defaultMonth = (months: MonthSlot[]) => {
  const recent = [...months].reverse();
  return recent.find((m) => m.pending.length > 0) ?? recent.find((m) => m.trips.length > 0);
};

/**
 * Doce meses como ventanillas de avión. La cortina sube según la parte de la
 * huella de ese mes que ya se compensó, y deja ver el bosque.
 */
const MonthWindows: React.FC<MonthWindowsProps> = ({ trips, tripTitle, now }) => {
  const [today] = useState(() => now ?? new Date());
  const [back, setBack] = useState(0);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const months = useMemo(() => monthSlots(trips, today, back), [trips, today, back]);
  const hasOlder = useMemo(
    () => groupByMonth(trips).some((m) => m.id && m.id < months[0].id),
    [trips, months],
  );
  const month = months.find((m) => m.id === pickedId && m.trips.length > 0) ?? defaultMonth(months);
  const done = month ? donePercent(month) : 0;
  const batch = month?.pending.slice(0, MAX_PER_PAYMENT) ?? [];

  const move = (step: number) => {
    setBack((b) => b + step);
    setPickedId(null);
  };

  return (
    <section aria-labelledby="ventanas-titulo">
      <div className="ventanas-cabeza">
        <div>
          <h2 id="ventanas-titulo" className="sigue-titulo">Tu año por la ventanilla</h2>
          <p>La cortina sube a medida que compensas los viajes de cada mes.</p>
        </div>
        {(hasOlder || back > 0) && (
          <div className="flex gap-2">
            <button type="button" className={btn.icon} onClick={() => move(1)} disabled={!hasOlder} aria-label="Ver los 12 meses anteriores">
              <FaChevronLeft aria-hidden="true" />
            </button>
            <button type="button" className={btn.icon} onClick={() => move(-1)} disabled={back === 0} aria-label="Ver los 12 meses siguientes">
              <FaChevronRight aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <Reveal key={back}>
        <ol className="ventanas">
          {months.map((m, i) => {
            const percent = donePercent(m);
            const style = { '--i': i, '--sube': `${-percent * 0.92}%` } as React.CSSProperties;
            const pane = (
              <>
                <span className="ventana-ano" aria-hidden="true">{i === 0 || m.id.endsWith('-01') ? m.year : ''}</span>
                <span className="ventana" data-empty={m.trips.length === 0 || undefined} aria-hidden="true">
                  <span className="ventana-vista">{m.trips.length > 0 && <span className="ventana-cortina" />}</span>
                </span>
                <span className="ventana-mes" aria-hidden="true">{m.short}</span>
                <span className="ventana-kg" aria-hidden="true">{m.trips.length > 0 ? fmtKgAuto(m.kg) : ''}</span>
              </>
            );
            return (
              <li key={m.id} style={style}>
                {m.trips.length > 0 ? (
                  <button type="button" aria-pressed={m.id === month?.id} onClick={() => setPickedId(m.id)}>
                    {pane}
                    <span className="sr-only">{m.label}: {fmtKgAuto(m.kg)}, {fmtPercent(percent)} compensado</span>
                  </button>
                ) : (
                  <div>{pane}<span className="sr-only">{m.label}: sin viajes</span></div>
                )}
              </li>
            );
          })}
        </ol>
      </Reveal>

      {month ? (
        <div className="ventanas-detalle">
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
            <Link to="/b2c/flights" className="ventanas-todos">
              {month.trips.length > TRIPS_SHOWN ? `Ver los ${fmtInt(month.trips.length)} en Mis viajes` : 'Ver todos mis viajes'}
            </Link>
          </div>
        </div>
      ) : (
        <p className="m-0 mt-6 text-base text-gray-600">No registraste viajes en estos 12 meses.</p>
      )}
    </section>
  );
};

export default MonthWindows;
