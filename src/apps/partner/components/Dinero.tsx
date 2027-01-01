import React from 'react';
import { Link } from 'react-router-dom';
import { monthName } from '../resumen';
import type { PartnerSettlementsData } from '../services/partnerApi';
import { btn, cx, fmtCLP, fmtDate, H2 } from '../ui';

/** Cuánto se le debe al partner y cuándo se le pagó. `link` lleva al detalle desde otra vista. */
const Dinero: React.FC<{ money: PartnerSettlementsData | null; onRetry: () => void; link?: boolean }> = ({ money, onRetry, link }) => {
  if (!money) {
    return (
      <section>
        <h2 className={H2}>No pudimos cargar tus pagos</h2>
        <button type="button" onClick={onRetry} className={cx(btn.secondary, 'mt-3')}>Reintentar</button>
      </section>
    );
  }
  const { summary, settlements } = money;
  const pending = settlements.filter((s) => s.status === 'pending');
  const last = settlements.filter((s) => s.status === 'paid' && s.paidAt).sort((a, b) => b.paidAt!.localeCompare(a.paidAt!))[0];
  if (!settlements.length && !summary.unsettledAmount) {
    return (
      <section>
        <h2 className={H2}>Todavía no hay ventas que pagarte</h2>
        <p className="m-0 mt-2 max-w-[60ch] text-base text-gray-600">Cuando se vendan unidades de tus proyectos, aquí verás cuánto te debemos y cuándo te pagamos.</p>
      </section>
    );
  }
  const rows = [
    { label: 'Vendido y aún sin liquidar', value: summary.unsettledAmount },
    ...(last ? [{ label: `Último pago, el ${fmtDate(last.paidAt)}`, value: last.partnerAmountOwed }] : []),
    { label: 'Pagado en total', value: summary.totalPaid },
  ];
  return (
    <section aria-labelledby="ptr-pagos" className="grid gap-6 lg:grid-cols-12 lg:gap-10">
      <div className="lg:col-span-5">
        <h2 id="ptr-pagos" className={cx('m-0 font-semibold leading-tight tabular-nums text-gray-900', link ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl')}>
          {summary.totalPending > 0 ? <>Te debemos {fmtCLP(summary.totalPending)}</> : 'No tienes pagos pendientes'}
        </h2>
        <p className="m-0 mt-2 text-base text-gray-600">
          {pending.length === 1 && `Es la liquidación de ${monthName(pending[0].periodMonth)}: está emitida y aún sin transferir.`}
          {pending.length > 1 && `Son ${pending.length} liquidaciones emitidas y aún sin transferir.`}
          {pending.length === 0 && 'Todas tus liquidaciones emitidas están pagadas.'}
        </p>
        {link && <Link to="/partner/payments" className={cx(btn.secondary, 'mt-4')}>Ver mis pagos</Link>}
      </div>
      <dl className="m-0 divide-y divide-gray-200 border-y border-gray-200 lg:col-span-7">
        {rows.map((r) => (
          <div key={r.label} className="flex items-baseline justify-between gap-4 py-3">
            <dt className="text-base text-gray-700">{r.label}</dt>
            <dd className="m-0 flex-shrink-0 text-base font-semibold tabular-nums text-gray-900">{fmtCLP(r.value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
};

export default Dinero;
