import React, { useEffect, useMemo, useState } from 'react';
import RouteMap, { type MapRoute } from '../../../../shared/components/map/RouteMap';
import { getFlightRoutes, type FlightRoute, type UploadBatch } from '../../services/batchService';
import { btn, cx, fmtDate } from '../../ui';
import { fromHub, leader, routeName, routesIn, routeWidth } from '../summary/routeData';
import { plural, tco2 } from '../viewKit';
import { RowErrors } from './UploadResult';

interface PlanillaMapProps {
  batch: UploadBatch;
  errors: string[];
  undated: number;
  headingRef?: React.Ref<HTMLHeadingElement>;
}

/** Los vuelos de una planilla en el mapa y, al lado, las filas que quedaron fuera. */
const PlanillaMap: React.FC<PlanillaMapProps> = ({ batch, errors, undated, headingRef }) => {
  /** undefined: cargando. null: no respondió. */
  const [routes, setRoutes] = useState<FlightRoute[] | null | undefined>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setRoutes(undefined);
    getFlightRoutes(batch.id)
      .then((r) => { if (active) setRoutes(routesIn(fromHub(r.routes), null)); })
      .catch(() => { if (active) setRoutes(null); });
    return () => { active = false; };
  }, [batch.id, attempt]);

  const drawn = useMemo<MapRoute[]>(
    () => (routes ?? []).map((r, _, all) => ({ id: r.id, from: r.from, to: r.to, tone: 'flown', width: all.length > 1 ? routeWidth(r.kg, all[0].kg) : 3 })),
    [routes],
  );
  const top = leader(routes ?? [], (r) => r.kg);
  const flights = batch.metrics?.rowsSuccess ?? batch.rowsCount ?? 0;
  const out = batch.metrics?.rowsFailed ?? 0;

  return (
    <section aria-labelledby="planilla-mapa" className="carta carta-caja">
      <div className="carta-margen">
        <div>
          <h2 id="planilla-mapa" ref={headingRef} tabIndex={-1} className="text-xl leading-snug outline-none! [overflow-wrap:anywhere]">{batch.filename}</h2>
          <p className="!mt-2 text-base text-gray-700 tabular-nums">
            {tco2(batch.metrics?.totalTonsCO2e ?? 0)} en {plural(flights, 'vuelo', 'vuelos')}. Subida el {fmtDate(batch.createdAt)}.
          </p>
          {undated > 0 && (
            <p className="!mt-2 text-sm text-gray-600">{plural(undated, 'vuelo sin fecha, contado', 'vuelos sin fecha, contados')} en el mes de la subida.</p>
          )}
        </div>
        {out > 0 ? (
          <div>
            <h3 className="m-0 border-b border-brand-900 pb-2 text-lg font-semibold text-gray-900">{plural(out, 'fila por corregir', 'filas por corregir')}</h3>
            {errors.length > 0 && <RowErrors errors={errors} />}
            <p className="!mt-3 text-sm text-gray-600">Corrige solo estas filas y súbelas en un archivo aparte.</p>
          </div>
        ) : (
          <p className="text-sm text-gray-600">Todas las filas entraron al cálculo.</p>
        )}
      </div>

      <div className="carta-mapa" aria-busy={routes === undefined}>
        {routes && routes.length > 0 ? (
          <>
            <div className="carta-titulo">
              <h3>{top && routes.length > 1 ? `${routeName(top)} es el tramo que más emite` : `${plural(routes.length, 'tramo', 'tramos')} en esta planilla`}</h3>
              <p>{top && routes.length > 1 ? `${tco2(top.kg / 1000)} en ${plural(top.flights, 'vuelo', 'vuelos')}. Línea más gruesa, más emisiones.` : routes.map(routeName).join(', ')}</p>
            </div>
            <RouteMap
              chart
              className="carta-lienzo"
              routes={drawn}
              label={`Mapa de la planilla: ${routes.map((r) => `${routeName(r)}, ${tco2(r.kg / 1000)}`).join('; ')}`}
            />
          </>
        ) : (
          <div className="carta-aviso">
            {routes === undefined && <p role="status">Dibujando los vuelos</p>}
            {routes === null && (
              <p role="alert">
                No pudimos cargar el mapa de esta planilla.{' '}
                <button type="button" onClick={() => setAttempt((n) => n + 1)} className={cx(btn.ghost, '!px-1')}>Reintentar</button>
              </p>
            )}
            {routes?.length === 0 && <p>Esta planilla no guardó el detalle de cada vuelo, así que no se puede dibujar.</p>}
          </div>
        )}
      </div>
    </section>
  );
};

export default PlanillaMap;
