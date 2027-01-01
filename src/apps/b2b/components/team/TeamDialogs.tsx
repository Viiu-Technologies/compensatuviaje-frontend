import React, { useEffect, useId, useRef, useState } from 'react';
import { toast } from 'sonner';
import { FaExclamationTriangle, FaPlus, FaTrashAlt } from 'react-icons/fa';
import {
  createTeamVehicle,
  inviteTeamMembers,
  resolveVehicleReport,
  updateTeamVehicle,
  type TeamVehicle,
  type VehicleCatalogMode,
  type VehicleFuel,
  type VehicleInput,
  type VehicleMode,
  type VehicleReport,
} from '../../services/teamService';
import { btn, cx, Dialog, inputCls, labelCls } from '../../ui';
import { ErrorNote, plural } from '../viewKit';
import { apiMessage, FUEL_LABEL, MODE_LABEL, REASON_LABEL, SKIP_LABEL, vehicleName } from './labels';
import './team.css';

/**
 * El error aparece con :user-invalid (tras usar el campo o enviar) y solo
 * entonces se enlaza, para que el lector de pantalla no lo lea desde el principio.
 */
function syncValidity(e: React.SyntheticEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
  const el = e.currentTarget;
  const invalid = el.matches(':user-invalid');
  el.setAttribute('aria-invalid', invalid ? 'true' : 'false');
  const errorId = el.dataset.error;
  if (!errorId) return;
  const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== errorId);
  if (invalid) ids.push(errorId);
  if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
  else el.removeAttribute('aria-describedby');
}
// Sin onChange: lo usa cada campo para su estado; onInput cubre lo mismo.
const validityHandlers = { onBlur: syncValidity, onInput: syncValidity, onInvalid: syncValidity };

const FieldError: React.FC<{ id: string; children: React.ReactNode }> = ({ id, children }) => (
  <p id={id} className="team-field-error m-0 mt-1.5 items-start gap-1.5 text-sm text-rose-700">
    <FaExclamationTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-px" role="img" aria-label="Error" />
    <span>{children}</span>
  </p>
);

export const InviteDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  vehicles: TeamVehicle[];
  onDone: () => void;
}> = ({ open, onClose, vehicles, onDone }) => {
  const formId = useId();
  const [rows, setRows] = useState<{ key: number; email: string; vehicleId: string }[]>([{ key: 1, email: '', vehicleId: '' }]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nextKey = useRef(2);

  useEffect(() => {
    if (!open) return;
    setRows([{ key: 1, email: '', vehicleId: '' }]);
    setError(null);
  }, [open]);

  const update = (key: number, patch: Partial<{ email: string; vehicleId: string }>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const members = rows.filter((r) => r.email.trim()).map((r) => ({ email: r.email.trim(), vehicleId: r.vehicleId || null }));
    if (members.length === 0) return;
    setError(null);
    setBusy(true);
    try {
      const result = await inviteTeamMembers(members);
      if (result.invited.length > 0) {
        toast.success(
          result.invited.length === 1
            ? 'Invitamos a 1 trabajador. Te avisaremos cuando tenga acceso a la app.'
            : `Invitamos a ${result.invited.length} trabajadores. Te avisaremos cuando tengan acceso a la app.`,
        );
      }
      for (const s of result.skipped) toast.warning(`${s.email ?? 'Un correo'}: ${SKIP_LABEL[s.reason] ?? 'no se pudo invitar'}`);
      onDone();
      onClose();
    } catch (err) {
      setError(apiMessage(err, 'No pudimos enviar las invitaciones'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      busy={busy}
      size="lg"
      title="Invitar trabajadores"
      footer={
        <>
          <button type="button" className={btn.secondary} onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button type="submit" form={formId} className={btn.primary} disabled={busy}>
            {busy ? 'Invitando' : 'Invitar'}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="team-form flex flex-col gap-4">
        <p className="m-0 text-sm text-gray-600">
          Usa el correo de Google (o Apple ID, en iPhone) con que cada trabajador entrará a la app. Cuando lo invites, le damos acceso a
          la versión de prueba y la app lo une a tu empresa al iniciar sesión.
        </p>
        <ul className="m-0 p-0 flex list-none flex-col gap-3">
          {rows.map((r, i) => {
            const emailId = `${formId}-email-${r.key}`;
            const errId = `${emailId}-error`;
            return (
              <li key={r.key} className="grid grid-cols-1 sm:grid-cols-[1fr_14rem_auto] gap-2 items-start">
                <div>
                  <label htmlFor={emailId} className={i === 0 ? labelCls : 'sr-only'}>
                    Correo
                  </label>
                  <input
                    id={emailId}
                    type="email"
                    required={i === 0}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="nombre@gmail.com"
                    value={r.email}
                    onChange={(e) => update(r.key, { email: e.target.value })}
                    data-error={errId}
                    aria-invalid="false"
                    {...validityHandlers}
                    className={inputCls}
                  />
                  <FieldError id={errId}>Escribe un correo con el formato nombre@dominio.com.</FieldError>
                </div>
                <div>
                  <label htmlFor={`${emailId}-v`} className={i === 0 ? labelCls : 'sr-only'}>
                    Vehículo
                  </label>
                  <select
                    id={`${emailId}-v`}
                    value={r.vehicleId}
                    onChange={(e) => update(r.key, { vehicleId: e.target.value })}
                    className={inputCls}
                  >
                    <option value="">Sin vehículo por ahora</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {vehicleName(v)}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  className={cx(btn.icon, i === 0 && 'sm:mt-[1.85rem]')}
                  aria-label={`Quitar la fila ${i + 1}`}
                  disabled={rows.length === 1}
                  onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
                >
                  <FaTrashAlt className="w-4 h-4" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          className={cx(btn.ghost, 'self-start')}
          disabled={rows.length >= 50}
          onClick={() => setRows((rs) => [...rs, { key: nextKey.current++, email: '', vehicleId: '' }])}
        >
          <FaPlus className="h-3.5 w-3.5" aria-hidden="true" />
          Agregar otro correo
        </button>
        {error && <ErrorNote>{error}</ErrorNote>}
      </form>
    </Dialog>
  );
};

const emptyVehicle = (catalog: VehicleCatalogMode[]): VehicleInput => {
  const first = catalog[0];
  return {
    mode: first?.mode ?? 'truck',
    subtype: first?.subtypes[0]?.code ?? '',
    plate: '',
    brand: '',
    model: '',
    year: null,
    fuel: 'diesel',
    refrigerated: false,
    ownership: 'company',
    notes: '',
  };
};

export const VehicleDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  catalog: VehicleCatalogMode[];
  vehicle: TeamVehicle | null;
  onDone: () => void;
}> = ({ open, onClose, catalog, vehicle, onDone }) => {
  const formId = useId();
  const [form, setForm] = useState<VehicleInput>(() => emptyVehicle(catalog));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const maxYear = new Date().getFullYear() + 1;

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      vehicle
        ? {
            mode: vehicle.mode,
            subtype: vehicle.subtype,
            plate: vehicle.plate ?? '',
            brand: vehicle.brand ?? '',
            model: vehicle.model ?? '',
            year: vehicle.year,
            fuel: vehicle.fuel,
            refrigerated: vehicle.refrigerated,
            ownership: vehicle.ownership,
            notes: vehicle.notes ?? '',
          }
        : emptyVehicle(catalog),
    );
  }, [open, vehicle, catalog]);

  const subtypes = catalog.find((m) => m.mode === form.mode)?.subtypes ?? [];
  const set = (patch: Partial<VehicleInput>) => setForm((f) => ({ ...f, ...patch }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const payload: VehicleInput = {
      ...form,
      plate: form.plate?.trim() || null,
      brand: form.brand?.trim() || null,
      model: form.model?.trim() || null,
      notes: form.notes?.trim() || null,
      refrigerated: form.mode === 'truck' || form.mode === 'van' ? Boolean(form.refrigerated) : false,
    };
    try {
      if (vehicle) await updateTeamVehicle(vehicle.id, payload);
      else await createTeamVehicle(payload);
      toast.success(vehicle ? 'Vehículo actualizado' : 'Vehículo registrado');
      onDone();
      onClose();
    } catch (err) {
      setError(apiMessage(err, 'No pudimos guardar el vehículo'));
    } finally {
      setBusy(false);
    }
  };

  const id = (name: string) => `${formId}-${name}`;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      busy={busy}
      size="lg"
      title={vehicle ? 'Editar vehículo' : 'Registrar vehículo'}
      footer={
        <>
          <button type="button" className={btn.secondary} onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button type="submit" form={formId} className={btn.primary} disabled={busy || subtypes.length === 0}>
            {busy ? 'Guardando' : 'Guardar'}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="team-form grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={id('mode')} className={labelCls}>Tipo</label>
          <select
            id={id('mode')}
            value={form.mode}
            onChange={(e) => {
              const mode = e.target.value as VehicleMode;
              set({ mode, subtype: catalog.find((m) => m.mode === mode)?.subtypes[0]?.code ?? '' });
            }}
            className={inputCls}
          >
            {catalog.map((m) => (
              <option key={m.mode} value={m.mode}>{MODE_LABEL[m.mode]}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={id('subtype')} className={labelCls}>Tamaño o modelo</label>
          <select id={id('subtype')} required value={form.subtype} onChange={(e) => set({ subtype: e.target.value })} className={inputCls}>
            {subtypes.map((s) => (
              <option key={s.code} value={s.code}>{s.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={id('plate')} className={labelCls}>Patente</label>
          <input
            id={id('plate')}
            type="text"
            maxLength={20}
            autoComplete="off"
            value={form.plate ?? ''}
            onChange={(e) => set({ plate: e.target.value.toUpperCase() })}
            placeholder="KJTR-21"
            className={cx(inputCls, 'uppercase')}
          />
        </div>
        <div>
          <label htmlFor={id('fuel')} className={labelCls}>Combustible</label>
          <select id={id('fuel')} value={form.fuel ?? ''} onChange={(e) => set({ fuel: (e.target.value || null) as VehicleFuel | null })} className={inputCls}>
            <option value="">No lo sé</option>
            {(Object.keys(FUEL_LABEL) as VehicleFuel[]).map((f) => (
              <option key={f} value={f}>{FUEL_LABEL[f]}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={id('brand')} className={labelCls}>Marca</label>
          <input id={id('brand')} type="text" maxLength={60} value={form.brand ?? ''} onChange={(e) => set({ brand: e.target.value })} className={inputCls} />
        </div>
        <div className="grid grid-cols-[1fr_7rem] gap-3">
          <div>
            <label htmlFor={id('model')} className={labelCls}>Modelo</label>
            <input id={id('model')} type="text" maxLength={60} value={form.model ?? ''} onChange={(e) => set({ model: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label htmlFor={id('year')} className={labelCls}>Año</label>
            <input
              id={id('year')}
              type="number"
              inputMode="numeric"
              min={1950}
              max={maxYear}
              value={form.year ?? ''}
              onChange={(e) => set({ year: e.target.value ? Number(e.target.value) : null })}
              data-error={`${id('year')}-error`}
              aria-invalid="false"
              {...validityHandlers}
              className={inputCls}
            />
            <FieldError id={`${id('year')}-error`}>Entre 1950 y {maxYear}.</FieldError>
          </div>
        </div>

        <fieldset className="sm:col-span-2 m-0 p-0 border-0">
          <legend className={labelCls}>¿De quién es el vehículo?</legend>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {([
              ['company', 'De la empresa'],
              ['third_party', 'De terceros (subcontratado o del trabajador)'],
            ] as const).map(([value, label]) => (
              <label key={value} className="inline-flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
                <input
                  type="radio"
                  name={id('ownership')}
                  value={value}
                  checked={form.ownership === value}
                  onChange={() => set({ ownership: value })}
                  className="w-4 h-4 accent-brand-700"
                />
                {label}
              </label>
            ))}
          </div>
          <p className="m-0 mt-1.5 text-sm text-gray-600">
            Define cómo se reportan sus emisiones: propio es Alcance 1; de terceros, Alcance 3.
          </p>
        </fieldset>

        {(form.mode === 'truck' || form.mode === 'van') && (
          <label className="sm:col-span-2 inline-flex items-start gap-2 text-sm text-gray-800 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.refrigerated)}
              onChange={(e) => set({ refrigerated: e.target.checked })}
              className="mt-0.5 w-4 h-4 accent-brand-700"
            />
            <span>
              Refrigerado
              <span className="block text-sm text-gray-600">El equipo de frío suma emisiones; usamos el factor refrigerado.</span>
            </span>
          </label>
        )}

        <div className="sm:col-span-2">
          <label htmlFor={id('notes')} className={labelCls}>Notas para el trabajador</label>
          <textarea
            id={id('notes')}
            maxLength={500}
            rows={2}
            value={form.notes ?? ''}
            onChange={(e) => set({ notes: e.target.value })}
            placeholder="Ej.: base Quilicura, turno de mañana"
            className={cx(inputCls, 'resize-y')}
          />
          <p className="m-0 mt-1 text-sm text-gray-600">El trabajador ve todos estos datos en la app al confirmar su vehículo.</p>
        </div>
        {error && <ErrorNote className="sm:col-span-2">{error}</ErrorNote>}
      </form>
    </Dialog>
  );
};

export const ResolveDialog: React.FC<{
  report: VehicleReport | null;
  vehicles: TeamVehicle[];
  onClose: () => void;
  onDone: () => void;
}> = ({ report, vehicles, onClose, onDone }) => {
  const formId = useId();
  const [vehicleId, setVehicleId] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!report) return;
    setError(null);
    // Si el trabajador dio una patente que ya está registrada, se propone esa.
    const match = report.actual.plate ? vehicles.find((v) => v.plate === report.actual.plate) : null;
    setVehicleId(match?.id ?? '');
    setNote('');
  }, [report, vehicles]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!report) return;
    setError(null);
    setBusy(true);
    try {
      const out = await resolveVehicleReport(report.id, { vehicleId: vehicleId || null, resolutionNote: note.trim() || undefined });
      toast.success(
        out.recalculatedTrips > 0
          ? `Reporte resuelto. Recalculamos ${plural(out.recalculatedTrips, 'viaje', 'viajes')} con el vehículo correcto.`
          : 'Reporte resuelto',
      );
      onDone();
      onClose();
    } catch (err) {
      setError(apiMessage(err, 'No pudimos resolver el reporte'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={Boolean(report)}
      onClose={onClose}
      busy={busy}
      title="Resolver reporte de vehículo"
      footer={
        <>
          <button type="button" className={btn.secondary} onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button type="submit" form={formId} className={btn.primary} disabled={busy}>
            {busy ? 'Guardando' : 'Resolver'}
          </button>
        </>
      }
    >
      {report && (
        <form id={formId} onSubmit={submit} className="team-form flex flex-col gap-4">
          <dl className="m-0 grid grid-cols-1 gap-2 rounded-lg bg-gray-100 p-4 text-sm">
            <div><dt className="inline text-gray-600">Trabajador: </dt><dd className="inline m-0">{report.member?.name || report.member?.email}</dd></div>
            <div><dt className="inline text-gray-600">Motivo: </dt><dd className="inline m-0">{REASON_LABEL[report.reason]}</dd></div>
            <div><dt className="inline text-gray-600">Asignado: </dt><dd className="inline m-0">{vehicleName(report.assignedVehicle)}</dd></div>
            {report.actual.plate && (
              <div><dt className="inline text-gray-600">Dice que maneja: </dt><dd className="inline m-0 font-semibold">{report.actual.plate}</dd></div>
            )}
            {report.note && <div><dt className="inline text-gray-600">Comentario: </dt><dd className="inline m-0">{report.note}</dd></div>}
          </dl>
          <div>
            <label htmlFor={`${formId}-v`} className={labelCls}>Vehículo correcto</label>
            <select id={`${formId}-v`} value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} className={inputCls}>
              <option value="">Dejar el que tiene asignado</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>{vehicleName(v)}</option>
              ))}
            </select>
            <p className="m-0 mt-1 text-sm text-gray-600">
              Sus viajes pendientes de revisión se recalculan con este vehículo. Si no está en la lista, regístralo primero.
            </p>
          </div>
          <div>
            <label htmlFor={`${formId}-n`} className={labelCls}>Nota (opcional)</label>
            <textarea id={`${formId}-n`} maxLength={500} rows={2} value={note} onChange={(e) => setNote(e.target.value)} className={cx(inputCls, 'resize-y')} />
          </div>
          {error && <ErrorNote>{error}</ErrorNote>}
        </form>
      )}
    </Dialog>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  text: React.ReactNode;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}> = ({ open, title, text, confirmLabel, onCancel, onConfirm }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      busy={busy}
      title={title}
      footer={
        <>
          <button type="button" className={btn.secondary} onClick={onCancel} disabled={busy} autoFocus>
            Cancelar
          </button>
          <button
            type="button"
            className={btn.danger}
            disabled={busy}
            onClick={async () => {
              setError(null);
    setBusy(true);
              try {
                await onConfirm();
              } finally {
                setBusy(false);
              }
            }}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="m-0">{text}</p>
      {error && <ErrorNote className="mt-4">{error}</ErrorNote>}
    </Dialog>
  );
};
