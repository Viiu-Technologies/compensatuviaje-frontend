import React, { useCallback, useEffect, useState } from 'react';
import Dinero from '../components/Dinero';
import { monthName } from '../resumen';
import { getPartnerSettlements, type PartnerSettlementItem, type PartnerSettlementsData } from '../services/partnerApi';
import { btn, cx, ErrorState, Estaca, fmtCLP, fmtDate, fmtInt, H2, Skeleton } from '../ui';

type StatusFilter = 'all' | 'pending' | 'paid';

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'pending', label: 'Por pagar' },
  { value: 'paid', label: 'Pagadas' },
];

/** Liquidación leída como comprobante: lo vendido, la comisión y lo que recibe el partner. */
const Comprobante: React.FC<{ item: PartnerSettlementItem }> = ({ item: s }) => {
  const paid = s.status === 'paid';
  return (
    <li className="comprobante">
      <h3 className="m-0 text-xl font-semibold leading-snug text-gray-900 first-letter:uppercase">{monthName(s.periodMonth)}</h3>
      <p className="m-0 mt-0.5 text-sm tabular-nums text-gray-600">Liquidación {s.code}</p>
      <dl className="m-0 mt-5">
        <div className="flex items-baseline justify-between gap-4 py-1.5">
          <dt className="text-base text-gray-700">{fmtInt(s.salesCount)} {s.salesCount === 1 ? 'venta' : 'ventas'}</dt>
          <dd className="m-0 text-base tabular-nums text-gray-900">{fmtCLP(s.totalAmountCollected)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 py-1.5">
          <dt className="text-base text-gray-700">Nuestra comisión</dt>
          <dd className="m-0 flex-shrink-0 text-base tabular-nums text-gray-900">−{fmtCLP(s.platformFee)}</dd>
        </div>
        <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-dashed border-gray-400 pt-3">
          <dt className="text-base font-semibold text-gray-900">{paid ? 'Recibiste' : 'Vas a recibir'}</dt>
          <dd className="m-0 font-display text-2xl font-semibold tabular-nums text-gray-900">{fmtCLP(s.partnerAmountOwed)}</dd>
        </div>
      </dl>
      <p className="m-0 mt-5 flex items-center gap-3 text-base text-gray-700">
        <Estaca marca={paid ? 'neutro' : 'pendiente'} className="flex-shrink-0" />
        <span className="min-w-0 [overflow-wrap:anywhere]">
          <strong className="block font-semibold text-gray-900">{paid ? `Pagada${s.paidAt ? ` el ${fmtDate(s.paidAt)}` : ''}` : 'Pendiente de pago'}</strong>
          {paid
            ? (s.paymentReference ? `Transferencia ${s.paymentReference}` : 'Transferencia registrada')
            : 'Emitida, aún sin transferir'}
        </span>
      </p>
    </li>
  );
};

/** Mis pagos: cuánto se debe, cuándo se pagó y el comprobante de cada mes. */
const PartnerSettlementsPage: React.FC = () => {
  const [filter, setFilter] = useState<StatusFilter>('all');
  /** Sin filtrar: de aquí salen los totales de arriba. */
  const [all, setAll] = useState<PartnerSettlementsData | null>(null);
  const [list, setList] = useState<PartnerSettlementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async (by: StatusFilter) => {
    setLoading(true);
    setError(false);
    try {
      const [total, filtered] = await Promise.all([
        getPartnerSettlements(),
        by === 'all' ? null : getPartnerSettlements({ status: by }),
      ]);
      setAll(total);
      setList((filtered ?? total).settlements);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(filter); }, [filter, load]);

  if (!all) {
    return error ? (
      <ErrorState title="No pudimos cargar tus pagos" onRetry={() => load(filter)} />
    ) : (
      <div className="flex flex-col gap-6" aria-busy="true">
        <p className="sr-only" role="status">Cargando tus pagos</p>
        <Skeleton className="h-36" />
        <Skeleton className="h-72" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-12">
      <Dinero money={all} onRetry={() => load(filter)} />

      {all.settlements.length > 0 ? (
        <section aria-labelledby="pagos-lista">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="pagos-lista" className={H2}>Comprobantes por mes</h2>
            <div className="flex" role="group" aria-label="Filtrar comprobantes">
              {FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setFilter(f.value)}
                  aria-pressed={filter === f.value}
                  className={cx(
                    '-ml-px min-h-11 cursor-pointer border px-4 text-sm font-semibold first:ml-0',
                    filter === f.value ? 'z-10 border-brand-900 bg-brand-900 text-white' : 'border-gray-500 bg-white text-gray-700 hover:bg-gray-100',
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-6" aria-live="polite" aria-busy={loading}>
            {error ? (
              <ErrorState title="No pudimos cargar estos comprobantes" onRetry={() => load(filter)} />
            ) : list.length === 0 ? (
              <p className="m-0 text-base text-gray-600">
                {loading ? 'Cargando comprobantes…' : filter === 'pending' ? 'No tienes liquidaciones por pagar.' : 'Todavía no te hemos pagado ninguna liquidación.'}
              </p>
            ) : (
              <ul className={cx('comprobantes', loading && 'opacity-60')}>{list.map((s) => <Comprobante key={s.id} item={s} />)}</ul>
            )}
          </div>
        </section>
      ) : all.summary.unsettledAmount > 0 && (
        <p className="m-0 max-w-[62ch] text-base text-gray-600">Cuando nuestro equipo cierre el período, aquí verás el comprobante con lo vendido, la comisión y lo que recibes.</p>
      )}

      <button type="button" className={cx(btn.secondary, 'self-start')} onClick={() => load(filter)} disabled={loading}>
        {loading ? 'Actualizando…' : 'Actualizar pagos'}
      </button>
    </div>
  );
};

export default PartnerSettlementsPage;
