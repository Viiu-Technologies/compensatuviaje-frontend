import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Download, UserMinus, Users } from 'lucide-react';
import { toast } from 'sonner';
import adminNewsApi from '../services/adminNewsApi';
import type { NewsSubscriberRow, SubscriberStats } from '../../../types/news.types';
import {
  EmptyState, KpiCard, PageHeader, Pagination, SearchField, Segmented, Skeleton, StatusBadge,
  TableSkeletonRows, formatInt, timeAgo, useAdminConfirm,
} from '../ui';
import { STATUS, sourceLabel, toCsv } from './subscribers/subscribers';

/**
 * Suscriptores del boletín.
 *
 * Para saber quién recibe el boletín sin entrar a la base de datos. La única
 * acción es dar de baja (cuando alguien lo pide por correo): suscribir a mano
 * no existe, porque el consentimiento lo da la propia persona.
 */

const PAGE_SIZE = 50;

const FILTERS = [
  { value: '', label: 'Todos' },
  { value: 'activo', label: 'Activos' },
  { value: 'pendiente', label: 'Pendientes' },
  { value: 'baja', label: 'Bajas' },
  { value: 'bloqueado', label: 'Bloqueados' },
];

const BOUNCE: Record<string, string> = { hard: 'el correo rebotó', complaint: 'lo marcó como spam' };

const NewsSubscribersPage: React.FC = () => {
  const { confirm, dialog } = useAdminConfirm();
  const [stats, setStats] = useState<SubscriberStats | null>(null);
  const [rows, setRows] = useState<NewsSubscriberRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    try {
      setStats((await adminNewsApi.getSubscriberStats()).data);
    } catch {
      setStats(null);
    }
  }, []);

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminNewsApi.getSubscribers({ status: status || undefined, q: query || undefined, page, pageSize: PAGE_SIZE });
      setRows(data.items);
      setTotal(data.total);
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [status, query, page]);

  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => { loadRows(); }, [loadRows]);

  const pick = (value: string) => { setStatus(value); setPage(1); };
  const submit = (e: React.FormEvent) => { e.preventDefault(); setQuery(search.trim()); setPage(1); };

  const download = async () => {
    setBusy('csv');
    try {
      const { data } = await adminNewsApi.getSubscribers({ status: status || undefined, q: query || undefined, page: 1, pageSize: 1000 });
      const url = URL.createObjectURL(new Blob([toCsv(data.items)], { type: 'text/csv;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `suscriptores-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      if (data.total > data.items.length) toast.warning(`Se descargaron ${formatInt(data.items.length)} de ${formatInt(data.total)}. Filtra para bajar el resto.`);
    } catch {
      toast.error('No se pudo descargar la lista.');
    } finally {
      setBusy(null);
    }
  };

  const unsubscribe = async (r: NewsSubscriberRow) => {
    const ok = await confirm({
      title: '¿Dar de baja a esta persona?',
      description: `${r.email} dejará de recibir el boletín. Hazlo solo si lo pidió; queda registrado que fuiste tú.`,
      confirmLabel: 'Dar de baja',
      tone: 'danger',
    });
    if (!ok) return;
    setBusy(r.id);
    try {
      await adminNewsApi.unsubscribeSubscriber(r.id);
      toast.success('Listo: ya no recibirá el boletín.');
      await Promise.all([loadRows(), loadStats()]);
    } catch {
      toast.error('No se pudo dar de baja. Intenta de nuevo.');
    } finally {
      setBusy(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="adm-page">
      <PageHeader
        title="Suscriptores"
        description="Quién recibe el boletín, quién no ha confirmado y quién lo rechazó."
        actions={
          <button type="button" className="adm-btn" onClick={download} disabled={busy === 'csv' || total === 0}>
            <Download aria-hidden="true" /> Descargar CSV
          </button>
        }
      />

      {stats ? (
        <div className="adm-kpis adm-kpis--5">
          <KpiCard label="Activos" value={formatInt(stats.elegibles)} context="Confirmaron: reciben el boletín" />
          <KpiCard label="Pendientes" value={formatInt(stats.sinConfirmar)} context="Invitados o anotados, sin confirmar" />
          <KpiCard label="Se dieron de baja" value={formatInt(stats.bajas)} context="Pidieron no recibir más" />
          <KpiCard label="Bloqueados" value={formatInt(stats.suprimidos)} context="Rebote o spam: no se les escribe" />
          <KpiCard
            label="Sin decidir"
            value={stats.sinDecidir == null ? '—' : formatInt(stats.sinDecidir)}
            context="Tienen cuenta en la app y nunca entraron a la lista"
          />
        </div>
      ) : (
        <div className="adm-kpis adm-kpis--5">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} height={104} />)}</div>
      )}

      {loadError && (
        <div role="alert" className="adm-alert adm-alert--danger">
          <AlertTriangle aria-hidden="true" />
          <div><b>No se pudo cargar la lista.</b> Revisa la conexión y vuelve a intentar.</div>
        </div>
      )}

      <section className="adm-table-card">
        <div className="adm-toolbar">
          <form onSubmit={submit} role="search">
            <SearchField label="Buscar suscriptores" placeholder="Buscar por nombre o correo" value={search} onChange={(e) => setSearch(e.target.value)} />
            <button type="submit" className="adm-btn">Buscar</button>
          </form>
          <Segmented label="Filtrar por estado" options={FILTERS} value={status} onChange={pick} />
        </div>

        <div className="adm-table-scroll">
          <table className="adm-table">
            <thead>
              <tr>
                <th scope="col">Persona</th>
                <th scope="col">Estado</th>
                <th scope="col">Cómo llegó</th>
                <th scope="col">Alta</th>
                <th scope="col">Último cambio</th>
                <th scope="col" className="adm-col-actions"><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <TableSkeletonRows columns={6} />
              ) : rows.length > 0 ? (
                rows.map((r) => {
                  const last = r.suppressedAt ?? r.unsubscribedAt ?? r.confirmedAt;
                  return (
                    <tr key={r.id}>
                      <td>
                        <div className="adm-cell-main">
                          <span className="adm-cell-initial" aria-hidden="true">{(r.name || r.email).charAt(0).toUpperCase()}</span>
                          <span>
                            <span className="adm-cell-title">{r.name || <span className="adm-cell-mute">Sin nombre</span>}</span>
                            <span className="adm-cell-sub">{r.email}</span>
                          </span>
                        </div>
                      </td>
                      <td>
                        <StatusBadge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</StatusBadge>
                        {r.status === 'bloqueado' && r.bounceType && (
                          <span className="adm-cell-sub">{BOUNCE[r.bounceType] ?? r.bounceType}</span>
                        )}
                      </td>
                      <td>{sourceLabel(r.source)}</td>
                      <td title={new Date(r.createdAt).toLocaleString('es-CL')}>{timeAgo(r.createdAt)}</td>
                      <td>{last ? <span title={new Date(last).toLocaleString('es-CL')}>{timeAgo(last)}</span> : <span className="adm-cell-mute">—</span>}</td>
                      <td className="adm-col-actions">
                        {(r.status === 'activo' || r.status === 'pendiente') && (
                          <button
                            type="button"
                            className="adm-icon-btn"
                            onClick={() => unsubscribe(r)}
                            disabled={busy === r.id}
                            title="Dar de baja"
                            aria-label={`Dar de baja a ${r.email}`}
                          >
                            <UserMinus aria-hidden="true" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      icon={Users}
                      title="No hay suscriptores con este filtro"
                      text={query || status ? 'Prueba con otra búsqueda o quita el filtro.' : undefined}
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {!loading && total > 0 && (
          <Pagination page={page} totalPages={totalPages} total={total} shown={rows.length} noun="suscriptores" onPage={setPage} />
        )}
      </section>
      {dialog}
    </div>
  );
};

export default NewsSubscribersPage;
