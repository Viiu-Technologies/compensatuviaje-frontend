import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getBankDetails, getMyOrders, type B2BOrder, type BankDetails } from '../../services/ordersService';
import { Badge, btn, Card, cx, ErrorState, fmtCLP, fmtDate, Skeleton, type Tone } from '../../ui';
import { BankTransfer, CopyButton, EmptyScene, FilterChips, plural, StickyTable, tab, tco2 } from '../viewKit';

const STATUS: Record<string, { label: string; filter: string; tone: Tone }> = {
  pending: { label: 'Esperando transferencia', filter: 'Por transferir', tone: 'warning' },
  approved: { label: 'Aprobada', filter: 'Aprobadas', tone: 'success' },
  rejected: { label: 'Rechazada', filter: 'Rechazadas', tone: 'danger' },
  expired: { label: 'Expirada', filter: 'Expiradas', tone: 'neutral' },
};
const shortId = (o: B2BOrder) => o.id.slice(0, 8);

/** Qué pasó con la orden y el siguiente paso, si lo hay. */
const OrderOutcome: React.FC<{ order: B2BOrder }> = ({ order }) => {
  const link = 'inline-flex min-h-11 items-center text-sm font-semibold text-brand-700 underline underline-offset-4';
  if (order.status === 'approved') {
    return (
      <span className="inline-flex flex-wrap justify-end gap-x-4">
        <Link to={tab('certificados')} className={link}>Ver certificado</Link>
        {order.invoicePdfUrl && (
          <a href={order.invoicePdfUrl} target="_blank" rel="noopener noreferrer" className={link}>Descargar factura</a>
        )}
      </span>
    );
  }
  if (order.status === 'rejected') return <span className="text-sm text-gray-700">No pudimos verificar la transferencia. Escríbenos si ya la hiciste.</span>;
  return null;
};

const OrdersView: React.FC<{ onNavigate?: (tab: string) => void }> = () => {
  const [orders, setOrders] = useState<B2BOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [bank, setBank] = useState<BankDetails | null>(null);
  const [filter, setFilter] = useState('all');

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const [data, details] = await Promise.all([getMyOrders(), getBankDetails().catch(() => null)]);
      setOrders(data.orders);
      setBank(details);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <p className="sr-only" role="status">Cargando tus órdenes</p>
        <Skeleton className="h-72" />
        <Skeleton className="h-48" />
      </div>
    );
  }
  if (failed) return <ErrorState title="No pudimos cargar tus órdenes" onRetry={load} />;
  if (orders.length === 0) {
    return (
      <EmptyScene
        image="ordenes"
        title="Todavía no tienes órdenes"
        text="Elige un proyecto y cuántas toneladas compensar. Aquí verás los datos para transferir y el estado de cada compra."
      >
        <Link to={tab('proyectos')} className={btn.primary}>Ver proyectos</Link>
      </EmptyScene>
    );
  }

  const pending = orders.filter((o) => o.status === 'pending');
  const approved = orders.filter((o) => o.status === 'approved');
  const tons = approved.reduce((acc, o) => acc + (Number(o.tonsTco2) || 0), 0);
  const invested = approved.reduce((acc, o) => acc + (Number(o.amount) || 0), 0);
  const statuses = Object.keys(STATUS).filter((s) => orders.some((o) => o.status === s));
  const visible = filter === 'all' ? orders : orders.filter((o) => o.status === filter);

  return (
    <div className="flex flex-col gap-8">
      {pending.length > 0 && (
        <Card className="grid lg:grid-cols-2">
          <div className="flex flex-col gap-6 p-5 sm:p-8">
            {pending.map((o, i) => (
              <div key={o.id} className={cx(i > 0 && 'border-t border-gray-200 pt-6')}>
                <h2 className="m-0 font-semibold leading-tight text-gray-900">
                  <span className="block text-base">Transfiere</span>
                  <span className={cx('block font-display tabular-nums', i === 0 ? 'text-4xl sm:text-5xl' : 'text-2xl')}>{fmtCLP(o.amount)}</span>
                </h2>
                <p className="m-0 mt-3 text-base text-gray-600">
                  Para compensar {tco2(o.tonsTco2)}{o.project?.name ? ` con ${o.project.name}` : ''}. Orden creada el {fmtDate(o.createdAt)}.
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
                  <p className="m-0 text-sm text-gray-600">
                    Escribe en el comentario <strong className="block text-base text-gray-900 tabular-nums">Orden {shortId(o)}</strong>
                  </p>
                  <CopyButton text={`Orden ${shortId(o)}`} label="Copiar referencia">Copiar referencia</CopyButton>
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-200 bg-gray-50 p-5 max-lg:rounded-b-xl sm:p-8 lg:rounded-r-xl lg:border-l lg:border-t-0">
            <h3 className="m-0 mb-3 text-base font-semibold text-gray-900">Datos para transferir</h3>
            <BankTransfer
              bank={bank}
              pendingText="Nuestro equipo te enviará los datos de transferencia definitivos junto con la confirmación de tu orden."
            />
            <p className="m-0 mt-4 text-sm text-gray-600">Cuando verifiquemos la transferencia, emitimos el certificado.</p>
          </div>
        </Card>
      )}

      <StickyTable
        title={pending.length > 0 ? 'Historial de órdenes' : 'No tienes transferencias pendientes'}
        text={approved.length > 0 ? `${plural(approved.length, 'orden aprobada', 'órdenes aprobadas')}: ${tco2(tons)} por ${fmtCLP(invested)}` : plural(orders.length, 'orden', 'órdenes')}
        tools={statuses.length > 1 && (
          <FilterChips
            label="Filtrar por estado"
            value={filter}
            onChange={setFilter}
            options={[{ id: 'all', label: 'Todas' }, ...statuses.map((s) => ({ id: s, label: STATUS[s].filter }))]}
          />
        )}
      >
        <table className="ctv-table">
          <thead>
            <tr>
              <th scope="col">Proyecto</th>
              <th scope="col">Orden</th>
              <th scope="col">Fecha</th>
              <th scope="col" className="ctv-num">Compensa</th>
              <th scope="col" className="ctv-num">Monto</th>
              <th scope="col">Estado</th>
              <th scope="col"><span className="sr-only">Siguiente paso</span></th>
            </tr>
          </thead>
          <tbody>
            {visible.map((o) => {
              const st = STATUS[o.status] ?? { label: o.status, tone: 'neutral' as Tone };
              return (
                <tr key={o.id} className="ctv-move" style={{ '--ctv-name': `b2b-orden-${o.id}` } as React.CSSProperties}>
                  <td className="ctv-title">
                    <span className="font-semibold text-gray-900">{o.project?.name || 'Proyecto'}</span>
                    {o.project?.country && (
                      <span className="block text-sm text-gray-600">{[o.project.region, o.project.country].filter(Boolean).join(', ')}</span>
                    )}
                  </td>
                  <td data-label="Orden">
                    <span className="inline-flex items-center tabular-nums">
                      {shortId(o)}
                      <CopyButton text={o.id} label={`Copiar el número completo de la orden ${shortId(o)}`} />
                    </span>
                  </td>
                  <td data-label="Fecha" className="sm:whitespace-nowrap">{fmtDate(o.createdAt)}</td>
                  <td data-label="Compensa" className="ctv-num">{tco2(o.tonsTco2)}</td>
                  <td data-label="Monto" className="ctv-num font-semibold text-gray-900">{fmtCLP(o.amount)}</td>
                  <td data-label="Estado"><Badge tone={st.tone}>{st.label}</Badge></td>
                  <td className="sm:text-right">{(o.status === 'approved' || o.status === 'rejected') && <OrderOutcome order={o} />}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </StickyTable>
    </div>
  );
};

export default OrdersView;
