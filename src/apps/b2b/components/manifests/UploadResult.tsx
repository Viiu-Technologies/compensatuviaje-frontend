import React from 'react';
import { Link } from 'react-router-dom';
import { FaCheckCircle, FaExclamationCircle } from 'react-icons/fa';
import type { UploadBatchResult } from '../../services/batchService';
import { btn, Card, cx, fmtInt } from '../../ui';
import { plural, tab, tco2 } from '../viewKit';

export const RowErrors: React.FC<{ errors: string[] }> = ({ errors }) => (
  <ul className="m-0 max-h-60 list-none divide-y divide-gray-200 overflow-y-auto overscroll-contain p-0 text-sm text-gray-700" tabIndex={0} aria-label="Filas con error">
    {errors.map((e, i) => <li key={i} className="py-2.5 [overflow-wrap:anywhere]">{e}</li>)}
  </ul>
);

/** Lo que pasó con la planilla recién subida. */
const UploadResult: React.FC<{ result: UploadBatchResult }> = ({ result }) => {
  const ok = result.status === 'done';
  const Icon = ok ? FaCheckCircle : FaExclamationCircle;
  const undated = result.rowsWithoutDate ?? 0;
  return (
    <Card className={cx('ctv-pop p-5 sm:p-6', ok ? 'border-brand-900' : 'border-rose-300')}>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 gap-3" role="status">
          <Icon className={cx('mt-1.5 h-5 w-5 flex-shrink-0', ok ? 'text-brand-700' : 'text-rose-700')} aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="m-0 text-xl font-semibold leading-snug text-gray-900 tabular-nums">
              {ok ? `${tco2(result.totalTonsCO2e)} en ${plural(result.rowsProcessed, 'vuelo', 'vuelos')}` : 'No pudimos usar esta planilla'}
            </h2>
            <p className="m-0 mt-1 text-sm text-gray-600 [overflow-wrap:anywhere]">
              {result.filename}, {plural(result.rowsTotal, 'fila', 'filas')}
              {result.rowsFailed > 0 && `, ${fmtInt(result.rowsFailed)} con error`}
            </p>
          </div>
        </div>
        {ok && <Link to={tab('proyectos')} className={cx(btn.primary, 'flex-shrink-0')}>Compensar</Link>}
      </div>

      {undated > 0 && (
        <p className="m-0 mt-5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {plural(undated, 'vuelo no traía', 'vuelos no traían')} fecha: cuentan en el total, pero en el mes de hoy. Inclúyela en los próximos archivos.
        </p>
      )}

      {result.monthlySummaries?.length > 0 && (
        <table className="ctv-table mt-5">
          <caption className="pb-2 text-left text-sm font-semibold text-gray-900">Por mes</caption>
          <thead>
            <tr>
              <th scope="col">Mes</th>
              <th scope="col" className="ctv-num">Vuelos</th>
              <th scope="col" className="ctv-num">Pasajeros</th>
              <th scope="col" className="ctv-num">Kilómetros</th>
              <th scope="col" className="ctv-num">Emisiones</th>
              <th scope="col" className="ctv-num">Cobertura</th>
            </tr>
          </thead>
          <tbody>
            {result.monthlySummaries.map((s) => (
              <tr key={s.periodMonth}>
                <td className="ctv-title font-semibold text-gray-900">{new Date(s.periodMonth).toLocaleDateString('es-CL', { year: 'numeric', month: 'long', timeZone: 'UTC' })}</td>
                <td data-label="Vuelos" className="ctv-num">{fmtInt(s.flightsCount)}</td>
                <td data-label="Pasajeros" className="ctv-num">{fmtInt(s.passengers)}</td>
                <td data-label="Kilómetros" className="ctv-num">{fmtInt(s.distanceKm)}</td>
                <td data-label="Emisiones" className="ctv-num font-semibold text-gray-900">{tco2(s.emissionsTco2)}</td>
                <td data-label="Cobertura" className="ctv-num">{fmtInt(s.coveragePct)}&nbsp;%</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Si entró alguna fila, los errores se ven junto al mapa de la planilla. */}
      {!ok && result.errors?.length > 0 && (
        <div className="mt-5">
          <h3 className="m-0 mb-1 text-sm font-semibold text-gray-900">Filas con error</h3>
          <RowErrors errors={result.errors} />
        </div>
      )}
    </Card>
  );
};

export default UploadResult;
