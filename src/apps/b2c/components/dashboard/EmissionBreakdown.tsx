import React, { useEffect, useState } from 'react';
import b2cApi, { type DashboardData, type DashboardPeriod, type EmissionCategoryItem } from '../../services/b2cApi';
import Reveal from '../../../../shared/components/panel/Reveal';
import { Skeleton, btn, cx, fmtInt, fmtKgAuto } from '../../ui';
import './EmissionBreakdown.css';

const PERIODS: { id: DashboardPeriod; label: string }[] = [
  { id: '30d', label: 'Últimos 30 días' },
  { id: '90d', label: 'Últimos 3 meses' },
  { id: '1y', label: 'Últimos 12 meses' },
  { id: 'all', label: 'Histórico total' },
];

/** Un color por tipo de viaje, siempre el mismo aunque cambie el orden. */
const COLORS: Record<string, string> = { international: '#1d5b96', national: '#4296d8', ground: '#b0661c' };

const headline = (categories: EmissionCategoryItem[]) => {
  const [first, second] = [...categories].sort((a, b) => b.tons - a.tons);
  if (!first) return 'De dónde viene tu huella';
  const name = first.name.toLowerCase();
  if (!second) return `Toda tu huella viene de ${name}`;
  return first.percentage === second.percentage ? 'De dónde viene tu huella' : `Los ${name} pesan más`;
};

/** Variación contra el período anterior; vacío cuando no hay con qué comparar. */
const deltaText = (pct: number | null) =>
  pct ? `, ${Math.abs(pct)} % ${pct > 0 ? 'más' : 'menos'} que en el período anterior` : '';

/** Qué tipo de viaje pesa más en la huella, en el período elegido. */
const EmissionBreakdown: React.FC = () => {
  const [period, setPeriod] = useState<DashboardPeriod>('1y');
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    b2cApi.getDashboardStats(period, { fresh: reloadKey > 0 })
      .then((d) => { if (active) setData(d); })
      .catch((err) => {
        console.error('Error cargando el período:', err);
        if (active) setFailed(true);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [period, reloadKey]);

  const stats = data?.stats;
  const categories = data?.emissionsByCategory ?? [];

  return (
    <section aria-labelledby="origen-titulo" aria-busy={loading}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="origen-titulo" className="sigue-titulo !mb-0">{failed ? 'De dónde viene tu huella' : headline(categories)}</h2>
        <div>
          <label htmlFor="b2c-period" className="sr-only">Período</label>
          <select
            id="b2c-period"
            value={period}
            onChange={(e) => setPeriod(e.target.value as DashboardPeriod)}
            className="min-h-11 rounded-lg border border-gray-500 bg-white px-3 text-base font-medium text-gray-900 cursor-pointer"
          >
            {PERIODS.map((opt) => <option key={opt.id} value={opt.id}>{opt.label}</option>)}
          </select>
        </div>
      </div>

      {failed ? (
        <p role="alert" className="m-0 mt-4 text-base text-rose-800">
          No pudimos cargar este período.{' '}
          <button type="button" onClick={() => setReloadKey((k) => k + 1)} className={cx(btn.secondary, btn.sm, 'ml-2')}>
            Reintentar
          </button>
        </p>
      ) : !stats ? (
        <Skeleton className="mt-5 h-32" />
      ) : (
        <>
          <p className="m-0 mt-2 text-base text-gray-600 tabular-nums" role="status">
            {stats.totalFlights > 0
              ? `${fmtKgAuto(stats.totalEmissionsKg)} en ${fmtInt(stats.totalFlights)} ${stats.totalFlights === 1 ? 'viaje' : 'viajes'}${deltaText(stats.emissionsDeltaPercentage)}.`
              : 'No registraste viajes en este período.'}
          </p>
          {categories.length > 0 && (
            <Reveal key={period}>
              <div className="origen-barra" aria-hidden="true">
                {categories.map((cat) => (
                  <span key={cat.id} style={{ flexGrow: cat.tons, background: COLORS[cat.id] }} />
                ))}
              </div>
              <ul className="origen-lista">
                {categories.map((cat) => (
                  <li key={cat.id} style={{ '--color': COLORS[cat.id] } as React.CSSProperties}>
                    <strong>{cat.percentage} %</strong>
                    <span>{cat.name}</span>
                    <span>{fmtKgAuto(cat.tons * 1000)}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          )}
        </>
      )}
    </section>
  );
};

export default EmissionBreakdown;
