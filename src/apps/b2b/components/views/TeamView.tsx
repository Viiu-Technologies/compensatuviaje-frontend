import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { FaExclamationTriangle, FaShieldAlt } from 'react-icons/fa';
import { withPanelTransition } from '../../../../shared/components/panel/viewTransition';
import {
  archiveTeamVehicle,
  assignMemberVehicle,
  getTeamMembers,
  getTeamShifts,
  getTeamSummary,
  getTeamVehicles,
  getVehicleCatalog,
  getVehicleReports,
  removeTeamMember,
  type TeamMember,
  type TeamShift,
  type TeamSummary,
  type TeamVehicle,
  type VehicleCatalogMode,
  type VehicleReport,
} from '../../services/teamService';
import { Badge, btn, Card, cx, ErrorState, fmtDate, fmtInt, fmtNum, inputCls, Skeleton, type Tone } from '../../ui';
import { apiMessage, FUEL_LABEL, MEMBER_STATUS, REASON_LABEL, vehicleName } from '../team/labels';
import { ConfirmDialog, InviteDialog, ResolveDialog, VehicleDialog } from '../team/TeamDialogs';
import { EmptyScene, plural, StickyTable, tco2 } from '../viewKit';

type TabId = 'members' | 'vehicles' | 'shifts';

/** Pestañas con flechas, Inicio y Fin. */
const Tabs: React.FC<{
  tabs: { id: TabId; label: string }[];
  active: TabId;
  onChange: (id: TabId) => void;
  idPrefix: string;
}> = ({ tabs, active, onChange, idPrefix }) => {
  const list = useRef<HTMLDivElement>(null);
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const i = tabs.findIndex((t) => t.id === active);
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    onChange(tabs[next].id);
    list.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  };
  return (
    <div ref={list} role="tablist" aria-label="Secciones del equipo" onKeyDown={onKeyDown} className="flex flex-wrap gap-2">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          id={`${idPrefix}-tab-${t.id}`}
          aria-controls={`${idPrefix}-panel`}
          aria-selected={t.id === active}
          tabIndex={t.id === active ? 0 : -1}
          onClick={() => onChange(t.id)}
          className={cx(
            'min-h-11 cursor-pointer rounded-lg border px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 sm:min-h-9',
            t.id === active ? 'border-brand-900 bg-brand-900 text-white' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-100',
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
};

const Head: React.FC<{ headers: string[] }> = ({ headers }) => (
  <thead>
    <tr>{headers.map((h) => <th key={h} scope="col" className={cx(h.startsWith('Km') || h === 'Diferencia' ? 'ctv-num' : undefined)}>{h === 'Acciones' ? <span className="sr-only">{h}</span> : h}</th>)}</tr>
  </thead>
);

/** "Volvo FM 2021, diésel, refrigerado". */
const vehicleDetail = (v: TeamVehicle) => {
  const fuel = v.fuel && FUEL_LABEL[v.fuel];
  const text = [
    [v.brand, v.model, v.year].filter(Boolean).join(' '),
    fuel && fuel[0].toLowerCase() + fuel.slice(1),
    v.refrigerated && 'refrigerado',
    v.ownership === 'company' ? 'de la empresa' : 'de terceros',
  ].filter(Boolean).join(', ');
  return text[0].toUpperCase() + text.slice(1);
};

const TeamView: React.FC = () => {
  const tabsId = useId();
  const [summary, setSummary] = useState<TeamSummary | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [vehicles, setVehicles] = useState<TeamVehicle[]>([]);
  const [reports, setReports] = useState<VehicleReport[]>([]);
  const [shifts, setShifts] = useState<TeamShift[]>([]);
  const [catalog, setCatalog] = useState<VehicleCatalogMode[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<TabId>('members');

  const [inviteOpen, setInviteOpen] = useState(false);
  const [vehicleDialog, setVehicleDialog] = useState<{ open: boolean; vehicle: TeamVehicle | null }>({ open: false, vehicle: null });
  const [resolving, setResolving] = useState<VehicleReport | null>(null);
  const [removing, setRemoving] = useState<TeamMember | null>(null);
  const [archiving, setArchiving] = useState<TeamVehicle | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [s, m, v, r, sh] = await Promise.all([
        getTeamSummary(),
        getTeamMembers(),
        getTeamVehicles(),
        getVehicleReports('open'),
        getTeamShifts(),
      ]);
      setSummary(s);
      setMembers(m);
      setVehicles(v);
      setReports(r);
      setShifts(sh);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    getVehicleCatalog().then(setCatalog).catch(() => setCatalog([]));
  }, [load]);

  const assign = async (member: TeamMember, vehicleId: string) => {
    try {
      const updated = await assignMemberVehicle(member.id, vehicleId || null);
      setMembers((ms) => ms.map((m) => (m.id === member.id ? updated : m)));
      toast.success(vehicleId ? 'Vehículo asignado. La app le pedirá confirmarlo en su próximo turno.' : 'Vehículo quitado');
      getTeamVehicles().then(setVehicles).catch(() => {});
    } catch (err) {
      toast.error(apiMessage(err, 'No pudimos asignar el vehículo'));
    }
  };

  const tabs = useMemo(
    () => [
      { id: 'members' as const, label: `Trabajadores (${fmtInt(members.length)})` },
      { id: 'vehicles' as const, label: `Vehículos (${fmtInt(vehicles.length)})` },
      { id: 'shifts' as const, label: 'Turnos' },
    ],
    [members.length, vehicles.length],
  );

  if (loading) {
    return (
      <div className="flex flex-col gap-8" aria-busy="true">
        <p className="sr-only" role="status">Cargando tu equipo</p>
        <Skeleton className="h-28 max-w-2xl" />
        <Skeleton className="h-96" />
      </div>
    );
  }
  if (failed) return <ErrorState title="No pudimos cargar tu equipo" onRetry={() => { setLoading(true); load(); }} />;

  const openVehicle = (vehicle: TeamVehicle | null) => setVehicleDialog({ open: true, vehicle });
  const addVehicle = (style: string) => (
    <button type="button" className={style} onClick={() => openVehicle(null)} disabled={catalog.length === 0}>Registrar vehículo</button>
  );
  const invite = <button type="button" className={btn.primary} onClick={() => setInviteOpen(true)}>Invitar trabajadores</button>;
  const empty = members.length === 0 && vehicles.length === 0 && shifts.length === 0;
  const rowAction = cx(btn.ghost, 'min-h-11 max-sm:-ml-4 max-sm:min-w-11 sm:min-h-9');

  const headline = reports.length > 0
    ? `${plural(reports.length, 'vehículo', 'vehículos')} por revisar`
    : summary && summary.totals.trips > 0
      ? `${plural(summary.totals.trips, 'viaje', 'viajes')} en 30 días`
      : 'Sin viajes de trabajo en los últimos 30 días';
  const facts = summary && [
    `${plural(summary.members.active, 'trabajador activo', 'trabajadores activos')}`,
    summary.members.invited > 0 && `${plural(summary.members.invited, 'invitación pendiente', 'invitaciones pendientes')}`,
    reports.length > 0 && summary.totals.trips > 0 && `${plural(summary.totals.trips, 'viaje', 'viajes')} en 30 días`,
    summary.totals.trips > 0 && `${fmtNum(summary.totals.km, 0)} km`,
    summary.totals.trips > 0 && tco2(summary.totals.co2Tons),
  ].filter(Boolean).join(', ');

  const tables: Record<TabId, React.ReactNode> = {
    members: members.length === 0 ? (
      <p className="m-0 py-8 text-base text-gray-600">Aún no invitas trabajadores. Basta con sus correos de Google.</p>
    ) : (
      <>
        <table className="ctv-table">
          <caption className="sr-only">Trabajadores del equipo</caption>
          <Head headers={['Trabajador', 'Estado', 'Vehículo', 'Acciones']} />
          <tbody>
            {members.map((m) => {
              const status = MEMBER_STATUS[m.status] ?? { label: m.status, tone: 'neutral' as Tone };
              return (
                <tr key={m.id}>
                  <td>
                    <span className="block text-left">
                      <span className="block font-semibold text-gray-900 [overflow-wrap:anywhere]">{m.name || m.email}</span>
                      {m.name && <span className="block text-sm text-gray-600 [overflow-wrap:anywhere]">{m.email}</span>}
                    </span>
                  </td>
                  <td data-label="Estado">
                    <span className="flex flex-wrap justify-end gap-1.5 sm:justify-start">
                      <Badge tone={status.tone}>{status.label}</Badge>
                      {m.appAccess === 'pending' && <Badge tone="neutral">Preparando su acceso a la app</Badge>}
                      {m.openReport && <Badge tone="warning">Reportó un problema</Badge>}
                    </span>
                  </td>
                  <td data-label="Vehículo">
                    <span className="block min-w-0 max-w-64">
                      <label htmlFor={`veh-${m.id}`} className="sr-only">Vehículo de {m.name || m.email}</label>
                      <select id={`veh-${m.id}`} value={m.vehicle?.id ?? ''} onChange={(e) => assign(m, e.target.value)} className={inputCls}>
                        <option value="">Sin vehículo</option>
                        {vehicles.map((v) => <option key={v.id} value={v.id}>{vehicleName(v)}</option>)}
                      </select>
                      {m.vehicle && (
                        <span className="mt-1 flex items-center gap-1.5 text-left text-sm text-gray-600">
                          {m.vehicleConfirmedAt ? <><FaShieldAlt className="h-3 w-3 flex-shrink-0 text-brand-700" aria-hidden="true" />Confirmado el {fmtDate(m.vehicleConfirmedAt)}</> : 'Lo confirmará en su próximo turno'}
                        </span>
                      )}
                    </span>
                  </td>
                  <td className="ctv-num">
                    <button type="button" className={rowAction} onClick={() => setRemoving(m)}>Quitar<span className="sr-only"> a {m.name || m.email}</span></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="border-t border-gray-200 py-4">
          <p className="m-0 max-w-[75ch] text-sm text-gray-600">
            Solo ves los viajes que tus trabajadores marcan como «Trabajo»: fecha, kilómetros, medio y CO₂e. No ves su recorrido en el mapa ni sus viajes personales.
          </p>
        </div>
      </>
    ),
    vehicles: vehicles.length === 0 ? (
      <div className="flex flex-wrap items-center justify-between gap-4 py-8">
        <p className="m-0 max-w-[55ch] text-base text-gray-600">Registra cada vehículo con su patente y tamaño: así calculamos sus emisiones y el trabajador no tiene que elegir nada.</p>
        {addVehicle(btn.secondary)}
      </div>
    ) : (
      <table className="ctv-table">
        <caption className="sr-only">Vehículos de trabajo</caption>
        <Head headers={['Vehículo', 'Detalle', 'Asignado a', 'Acciones']} />
        <tbody>
          {vehicles.map((v) => (
            <tr key={v.id}>
              <td>
                <span className="block text-left">
                  <span className="block font-semibold text-gray-900">{v.plate || 'Sin patente'}</span>
                  <span className="block text-sm text-gray-600">{v.label}</span>
                </span>
              </td>
              <td data-label="Detalle">
                <span className="block text-gray-700">
                  {vehicleDetail(v)}
                </span>
              </td>
              <td data-label="Asignado a">{v.assignedTo && v.assignedTo.length > 0 ? v.assignedTo.map((a) => a.email).join(', ') : 'Nadie'}</td>
              <td className="ctv-num">
                <button type="button" className={rowAction} onClick={() => openVehicle(v)}>Editar<span className="sr-only"> {vehicleName(v)}</span></button>
                <button type="button" className={rowAction} onClick={() => setArchiving(v)}>Archivar<span className="sr-only"> {vehicleName(v)}</span></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    ),
    shifts: shifts.length === 0 ? (
      <p className="m-0 max-w-[60ch] py-8 text-base text-gray-600">Cuando alguien inicie un turno en la app, verás aquí los kilómetros que midió la app y los del odómetro.</p>
    ) : (
      <>
        <table className="ctv-table">
          <caption className="sr-only">Turnos de los últimos 30 días</caption>
          <Head headers={['Trabajador', 'Turno', 'Vehículo', 'Km app', 'Km odómetro', 'Diferencia']} />
          <tbody>
            {shifts.map((sh) => (
              <tr key={sh.id}>
                <td>
                  <span className="block text-left">
                    <span className="block font-semibold text-gray-900 [overflow-wrap:anywhere]">{sh.member.name || sh.member.email}</span>
                    <span className="block text-sm text-gray-600 tabular-nums">{plural(sh.trips, 'viaje', 'viajes')}, {fmtNum(sh.co2Kg, 1)} kg CO₂e</span>
                  </span>
                </td>
                <td data-label="Turno">
                  <span className="block">{fmtDate(sh.startedAt)}</span>
                  {!sh.endedAt && <Badge tone="info">En curso</Badge>}
                  {sh.endedAt && sh.endReason === 'auto_timeout' && <span className="block text-sm text-gray-600">Se cerró solo</span>}
                </td>
                <td data-label="Vehículo">{vehicleName(sh.vehicle)}</td>
                <td className="ctv-num" data-label="Km app">{fmtNum(sh.appKm, 1)}</td>
                <td className="ctv-num" data-label="Km odómetro">{sh.odometerKm != null ? fmtInt(sh.odometerKm) : 'Sin dato'}</td>
                <td className="ctv-num" data-label="Diferencia">{sh.differencePct != null ? `${sh.differencePct > 0 ? '+' : ''}${fmtNum(sh.differencePct, 1)}\u00a0%` : 'Sin dato'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t border-gray-200 py-4">
          <p className="m-0 max-w-[75ch] text-sm text-gray-600">
            «Km app» suma los viajes que registró la app durante el turno. Si difiere mucho del odómetro, revisa los permisos de ubicación del celular.
          </p>
        </div>
      </>
    ),
  };

  return (
    <div className="flex flex-col gap-8">
      {empty && reports.length === 0 ? (
        <EmptyScene image="equipo" title="Mide los viajes de trabajo de tu equipo" text="Invita a tus trabajadores con su correo de Google y asígnales un vehículo. La app registra los viajes que marquen como «Trabajo».">
          {invite}
          {addVehicle(btn.secondary)}
        </EmptyScene>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
            <div>
              <h2 className="m-0 max-w-[24ch] font-display text-3xl font-semibold leading-tight text-gray-900 tabular-nums sm:text-4xl">{headline}</h2>
              {facts && <p className="m-0 mt-2 max-w-[65ch] text-base text-gray-600 tabular-nums">{facts}.</p>}
            </div>
            <div className="flex flex-wrap gap-3">
              {invite}
              {addVehicle(btn.secondary)}
            </div>
          </div>

          {reports.length > 0 && (
            <Card className="px-5 sm:px-6" as="section" aria-label="Reportes de vehículos por resolver">
              <p className="m-0 flex items-start gap-3 border-b border-gray-200 py-4 text-sm text-gray-700">
                <FaExclamationTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600" aria-hidden="true" />
                Los viajes de estas personas quedan pendientes hasta que resuelvas su reporte.
              </p>
              <ul className="m-0 list-none divide-y divide-gray-200 p-0">
                {reports.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
                    <div className="min-w-0 flex-1 basis-64">
                      <p className="m-0 text-base font-semibold text-gray-900 [overflow-wrap:anywhere]">{r.member?.name || r.member?.email}</p>
                      <p className="m-0 mt-0.5 text-sm text-gray-700">{REASON_LABEL[r.reason]}{r.actual.plate && <>: dice que maneja <strong className="whitespace-nowrap font-semibold">{r.actual.plate}</strong></>}</p>
                      <p className="m-0 mt-0.5 text-sm text-gray-600">Asignado: {vehicleName(r.assignedVehicle)}. Reportado el {fmtDate(r.createdAt)}.</p>
                      {r.note && <p className="m-0 mt-2 text-sm text-gray-700">«{r.note}»</p>}
                    </div>
                    <button type="button" className={btn.secondary} onClick={() => setResolving(r)}>Resolver<span className="sr-only"> el reporte de {r.member?.name || r.member?.email}</span></button>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <StickyTable tools={<Tabs tabs={tabs} active={tab} onChange={(id) => withPanelTransition(() => setTab(id))} idPrefix={tabsId} />}>
            <div role="tabpanel" id={`${tabsId}-panel`} aria-labelledby={`${tabsId}-tab-${tab}`}>{tables[tab]}</div>
          </StickyTable>
        </>
      )}

      <InviteDialog open={inviteOpen} onClose={() => setInviteOpen(false)} vehicles={vehicles} onDone={load} />
      <VehicleDialog
        open={vehicleDialog.open}
        vehicle={vehicleDialog.vehicle}
        catalog={catalog}
        onClose={() => setVehicleDialog({ open: false, vehicle: null })}
        onDone={load}
      />
      <ResolveDialog report={resolving} vehicles={vehicles} onClose={() => setResolving(null)} onDone={load} />
      <ConfirmDialog
        open={Boolean(removing)}
        title="¿Quitar del equipo?"
        text={
          <>
            {removing?.name || removing?.email} dejará de compartir sus viajes de trabajo con tu empresa. Sus viajes anteriores siguen en el
            resumen. Si tiene un turno abierto, se cierra.
          </>
        }
        confirmLabel="Quitar"
        onCancel={() => setRemoving(null)}
        onConfirm={async () => {
          if (!removing) return;
          await removeTeamMember(removing.id);
          toast.success('Trabajador quitado del equipo');
          setRemoving(null);
          load();
        }}
      />
      <ConfirmDialog
        open={Boolean(archiving)}
        title="¿Archivar este vehículo?"
        text={<>{vehicleName(archiving)} deja de estar disponible y se quita a quien lo tenía asignado. Sus viajes y turnos pasados se conservan.</>}
        confirmLabel="Archivar"
        onCancel={() => setArchiving(null)}
        onConfirm={async () => {
          if (!archiving) return;
          await archiveTeamVehicle(archiving.id);
          toast.success('Vehículo archivado');
          setArchiving(null);
          load();
        }}
      />
    </div>
  );
};

export default TeamView;
