import React, { useEffect, useState } from 'react';
import b2cApi, { type DashboardData, type DashboardPeriod } from '../../services/b2cApi';
import { Skeleton, btn, cx, fmtInt, fmtKgAuto } from '../../ui';

const PERIODS: { id: DashboardPeriod; label: string }[] = [
  { id: '30d', label: 'Últimos 30 días' },
  { id: '90d', label: 'Últimos 3 meses' },
  { id: '1y', label: 'Últimos 12 meses' },
  { id: 'all', label: 'Histórico total' },
];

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
        <h2 id="origen-titulo" className="sigue-titulo !mb-0">De dónde viene tu huella</h2>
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
            <ul className="m-0 mt-5 grid list-none gap-5 p-0">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <div className="flex items-baseline justify-between gap-3 text-base">
                    <span className="font-medium text-gray-900">{cat.name}</span>
                    <span className="text-gray-600 tabular-nums whitespace-nowrap">
                      {fmtKgAuto(cat.tons * 1000)}, {cat.percentage} %
                    </span>
                  </div>
                  <div className="mt-2 h-3 overflow-hidden rounded-sm bg-[#ebe3d1]" aria-hidden="true">
                    <div className="ctv-fill bg-brand-900" style={{ '--ctv-v': Math.max(0, Math.min(100, cat.percentage || 0)) } as React.CSSProperties} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
};

export default EmissionBreakdown;
