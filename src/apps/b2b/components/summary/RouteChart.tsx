import React, { useMemo, useState } from 'react';
import RouteMap, { type MapRoute } from '../../../../shared/components/map/RouteMap';
import type { FlightRoute } from '../../services/batchService';
import { btn, cx, fmtNum, fmtPercent } from '../../ui';
import { plural, tco2 } from '../viewKit';
import type { MonthPoint } from './summaryData';
import { commonHub, fromHub, leader, routeMonths, routeName, routesIn, routeWidth } from './routeData';
import './RouteChart.css';

const SHOWN = 5;
const share = (part: number, total: number) => fmtPercent(total > 0 ? (part / total) * 100 : 0);
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

interface RouteChartProps {
  /** null: la API no entregó las rutas. */
  routes: FlightRoute[] | null;
  batchesWithoutDetail: number;
  /** Meses según las planillas: se usan si las rutas no cubren toda la historia. */
  batchMonths: MonthPoint[];
  onRetry: () => void;
  /** Cifra principal y acciones. */
  children: React.ReactNode;
}

/** La carta de la empresa: por dónde vuela, cuánto emite cada tramo y en qué mes. */
const RouteChart: React.FC<RouteChartProps> = ({ routes, batchesWithoutDetail, batchMonths, onRetry, children }) => {
  const [month, setMonth] = useState<string | null>(null);
  const [routeId, setRouteId] = useState<string | null>(null);
  const [all, setAll] = useState(false);

  const named = useMemo(() => fromHub(routes ?? []), [routes]);
  const months = useMemo(
    () => (named.length > 0 && batchesWithoutDetail === 0 ? routeMonths(named) : batchMonths),
    [named, batchesWithoutDetail, batchMonths],
  );
  const hub = useMemo(() => commonHub(named), [named]);
  const shown = useMemo(() => routesIn(named, month), [named, month]);
  const maxKg = shown[0]?.kg ?? 0;
  const totalKg = shown.reduce((sum, r) => sum + r.kg, 0);
  const picked = shown.find((r) => r.id === routeId) ?? null;
  const drawn = useMemo<MapRoute[]>(
    () => shown.map((r) => ({ id: r.id, from: r.from, to: r.to, tone: 'flown', width: routeWidth(r.kg, shown[0].kg) })),
    [shown],
  );

  const point = months.find((m) => m.key === month) ?? null;
  const top = leader(shown, (r) => r.kg);
  const topMonth = leader(months, (m) => m.tons);
  const maxTons = Math.max(...months.map((m) => m.tons), 0);
  const monthTons = months.reduce((sum, m) => sum + m.tons, 0);

  const pickMonth = (key: string | null) => {
    setMonth(key);
    setRouteId(null);
  };
  const pickRoute = (id: string) => setRouteId((now) => (now === id ? null : id));

  const when = point ? ` en ${point.name}` : '';
  const title = picked
    ? routeName(picked)
    : top && shown.length > 1 ? `${routeName(top)} es el tramo que más emite${when}` : `Los vuelos de tu empresa${when}`;
  const about = picked ?? (shown.length > 1 ? top : null);

  return (
    <div className="carta">
      <div className="carta-margen">
        {children}

        {shown.length > 0 && (
          <section aria-labelledby="carta-tramos" className="carta-tramos">
            <h2 id="carta-tramos">{hub ? `Desde ${hub}` : 'Tramos'}{point && `, ${point.name}`}</h2>
            <ol>
              {shown.slice(0, all ? undefined : SHOWN).map((r) => (
                <li key={r.id}>
                  <button type="button" aria-pressed={r.id === routeId} onClick={() => pickRoute(r.id)}>
                    <span className="carta-trazo" aria-hidden="true"><span style={{ height: routeWidth(r.kg, maxKg) }} /></span>
                    <span className="min-w-0 flex-1">{hub ? r.to.name : routeName(r)}</span>
                    <strong>{tco2(r.kg / 1000)}</strong>
                  </button>
                </li>
              ))}
            </ol>
            {shown.length > SHOWN && (
              <button type="button" className={cx(btn.ghost, '!px-0')} aria-expanded={all} onClick={() => setAll(!all)}>
                {all ? 'Ver menos tramos' : `Ver los ${shown.length} tramos`}
              </button>
            )}
          </section>
        )}
      </div>

      <div className="carta-mapa">
        {named.length > 0 ? (
          <>
            <div className="carta-titulo" role="status">
              <h2>{title}</h2>
              <p>
                {about
                  ? `${tco2(about.kg / 1000)} en ${plural(about.flights, 'vuelo', 'vuelos')}, el ${share(about.kg, totalKg)} ${point ? 'de ese mes' : 'de las emisiones'}.`
                  : shown.length > 0 ? `${tco2(totalKg / 1000)} en ${plural(shown.reduce((n, r) => n + r.flights, 0), 'vuelo', 'vuelos')}.` : 'Sin vuelos con detalle en ese mes.'}
                {' '}Línea más gruesa, más emisiones.
              </p>
            </div>
            <RouteMap
              chart
              className="carta-lienzo"
              routes={drawn}
              selectedId={picked?.id}
              onSelect={pickRoute}
              label={`Mapa de ${plural(shown.length, 'tramo', 'tramos')}${when}. La lista de tramos tiene las mismas cifras.`}
            />
          </>
        ) : (
          <div className="carta-aviso">
            {routes === null ? (
              <p role="alert">
                No pudimos cargar el mapa de rutas.{' '}
                <button type="button" onClick={onRetry} className={cx(btn.ghost, '!px-1')}>Reintentar</button>
              </p>
            ) : (
              <p>Tus planillas no guardaron el detalle de cada vuelo. El mapa aparece con la próxima que subas.</p>
            )}
          </div>
        )}
        {named.length > 0 && batchesWithoutDetail > 0 && (
          <p className="carta-nota">
            {batchesWithoutDetail === 1
              ? 'Una planilla antigua cuenta en el total, pero no en el mapa: no guardó cada vuelo.'
              : `${fmtNum(batchesWithoutDetail, 0)} planillas antiguas cuentan en el total, pero no en el mapa: no guardaron cada vuelo.`}
          </p>
        )}

        {months.length > 0 && (
          <section aria-labelledby="carta-meses" className="carta-meses">
            <div>
              <h2 id="carta-meses">
                {months.length === 1
                  ? `Todo es de ${months[0].name}`
                  : topMonth ? `${capital(topMonth.name)} concentra el ${share(topMonth.tons, monthTons)}` : 'Emisiones por mes'}
              </h2>
              <p>En tCO₂e. {named.length > 0 && 'Elige un mes para verlo en el mapa.'}</p>
              {named.length > 0 && months.length > 1 && (
                <button type="button" className={cx(btn.secondary, 'mt-3')} aria-pressed={month === null} disabled={month === null} onClick={() => pickMonth(null)}>
                  Ver todos los meses
                </button>
              )}
            </div>
            <ol style={{ '--n': months.length } as React.CSSProperties}>
              {months.map((m, i) => {
                const bar = (
                  <>
                    <span className="carta-zona" aria-hidden="true">
                      {m.tons > 0 && <span className="carta-cifra">{fmtNum(m.tons, 1)}</span>}
                      <span className="carta-barra" style={{ '--alto': maxTons ? m.tons / maxTons : 0, '--i': i } as React.CSSProperties} />
                    </span>
                    <span aria-hidden="true">{m.label}</span>
                    <span className="sr-only">{capital(m.name)}: {tco2(m.tons)}, {plural(m.flights, 'vuelo', 'vuelos')}</span>
                  </>
                );
                return (
                  <li key={m.key}>
                    {named.length > 0 && m.flights > 0
                      ? <button type="button" aria-pressed={m.key === month} onClick={() => pickMonth(m.key === month ? null : m.key)}>{bar}</button>
                      : <div>{bar}</div>}
                  </li>
                );
              })}
            </ol>
          </section>
        )}
      </div>
    </div>
  );
};

export default RouteChart;
