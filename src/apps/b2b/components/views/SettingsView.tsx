import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import { useAuth } from '../../../auth/context/AuthContext';
import api from '../../../../shared/services/api';
import { LEGAL } from '../../../../shared/config/legal';
import { Badge, btn, cx, inputCls, labelCls, Skeleton, type Tone } from '../../ui';
import SectionIndex from '../SectionIndex';
import { ErrorNote } from '../viewKit';

const COMPANY_STATUS: Record<string, { label: string; tone: Tone }> = {
  active: { label: 'Activa', tone: 'success' },
  registered: { label: 'Pendiente de verificación', tone: 'warning' },
  pending_contract: { label: 'Contrato pendiente', tone: 'warning' },
  signed: { label: 'Contrato firmado', tone: 'info' },
  suspended: { label: 'Suspendida', tone: 'danger' },
};

const apiMessage = (e: unknown, fallback: string) => (e as any)?.response?.data?.message || (e as any)?.message || fallback;

const Labeled: React.FC<{ id: string; label: string; hint?: string; children: React.ReactNode; className?: string }> = ({ id, label, hint, children, className }) => (
  <div className={className}>
    <label htmlFor={id} className={labelCls}>
      {label}
    </label>
    {children}
    {hint && <p className="m-0 mt-1.5 text-sm text-gray-600">{hint}</p>}
  </div>
);

const ProfileSection: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: user?.name || '', phone: '' });

  useEffect(() => {
    (async () => {
      try {
        const res = (await api.get('/b2b/profile')) as any;
        if (res?.success && res.data) setForm({ name: res.data.name || user?.name || '', phone: res.data.phone || '' });
      } catch {
        /* se muestran los datos de la sesión */
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.name.trim()) return setError('Escribe tu nombre.');
    setSaving(true);
    try {
      const res = (await api.put('/b2b/profile', { name: form.name.trim(), phone: form.phone.trim() || undefined })) as any;
      if (!res?.success) throw new Error(res?.message);
      toast.success('Perfil guardado');
    } catch (err) {
      setError(apiMessage(err, 'No pudimos guardar tu perfil.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Skeleton className="h-64" />;
  return (
    <form onSubmit={save} className="flex max-w-xl flex-col gap-5">
      <Labeled id="s-name" label="Nombre completo">
        <input id="s-name" type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} autoComplete="name" />
      </Labeled>
      <Labeled id="s-email" label="Email" hint="El email no se puede cambiar desde aquí. Escríbenos si necesitas hacerlo.">
        <input id="s-email" type="email" value={user?.email || ''} disabled className={inputCls} />
      </Labeled>
      <Labeled id="s-phone" label="Teléfono">
        <input
          id="s-phone"
          type="tel"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          placeholder="+56 9 0000 0000"
          className={inputCls}
          autoComplete="tel"
        />
      </Labeled>
      {error && <ErrorNote>{error}</ErrorNote>}
      <div>
        <button type="submit" disabled={saving} className={btn.primary}>
          {saving ? 'Guardando' : 'Guardar cambios'}
        </button>
      </div>
    </form>
  );
};

const SecuritySection: React.FC = () => {
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.next.length < 6) return setError('La nueva contraseña debe tener al menos 6 caracteres.');
    if (form.next !== form.confirm) return setError('Las contraseñas nuevas no coinciden.');
    setSaving(true);
    try {
      const res = (await api.put('/b2b/profile/password', { currentPassword: form.current, newPassword: form.next })) as any;
      if (!res?.success) throw new Error(res?.message);
      setForm({ current: '', next: '', confirm: '' });
      toast.success('Contraseña actualizada');
    } catch (err) {
      setError(apiMessage(err, 'No pudimos cambiar la contraseña. Revisa la contraseña actual.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="flex max-w-xl flex-col gap-5">
      <Labeled id="p-current" label="Contraseña actual">
        <input id="p-current" type={show ? 'text' : 'password'} value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} className={inputCls} autoComplete="current-password" required />
      </Labeled>
      <Labeled id="p-next" label="Nueva contraseña" hint="Mínimo 6 caracteres.">
        <div className="relative">
          <input id="p-next" type={show ? 'text' : 'password'} value={form.next} onChange={(e) => setForm({ ...form, next: e.target.value })} className={cx(inputCls, 'pr-12')} autoComplete="new-password" required />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Ocultar contraseñas' : 'Mostrar contraseñas'}
            className="absolute right-0 top-0 flex size-11 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-gray-600 hover:text-gray-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-700"
          >
            {show ? <FaEyeSlash className="w-4 h-4" aria-hidden="true" /> : <FaEye className="w-4 h-4" aria-hidden="true" />}
          </button>
        </div>
      </Labeled>
      <Labeled id="p-confirm" label="Repite la nueva contraseña">
        <input id="p-confirm" type={show ? 'text' : 'password'} value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} className={inputCls} autoComplete="new-password" required />
      </Labeled>
      {error && <ErrorNote>{error}</ErrorNote>}
      <button type="submit" disabled={saving || !form.current || !form.next || !form.confirm} className={cx(btn.primary, 'self-start')}>
        {saving ? 'Actualizando' : 'Cambiar contraseña'}
      </button>
    </form>
  );
};

/** Rubro de la empresa: decide las secciones del panel y qué medios ve su equipo en la app. */
const COMPANY_TYPES: { value: string; label: string }[] = [
  { value: 'TRANSPORT', label: 'Transporte de pasajeros o carga' },
  { value: 'LOGISTICS', label: 'Logística y distribución' },
  { value: 'CORPORATE', label: 'Empresa con viajes de trabajo' },
  { value: 'TRAVEL_AGENCY', label: 'Agencia de viajes o aerolínea' },
  { value: 'EVENTS', label: 'Eventos y turismo' },
  { value: 'OTHER', label: 'Otro' },
];

const CompanySection: React.FC<{ onStatus: (s: string) => void }> = ({ onStatus }) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [form, setForm] = useState({ razonSocial: '', nombreComercial: '', rut: '', giroSii: '', companyType: 'OTHER', direccion: '', phone: '' });

  useEffect(() => {
    (async () => {
      try {
        const res = (await api.get('/b2b/company')) as any;
        if (res?.success && res.data) {
          const c = res.data;
          setForm({ razonSocial: c.razonSocial || '', nombreComercial: c.nombreComercial || '', rut: c.rut || '', giroSii: c.giroSii || '', companyType: c.companyType || 'OTHER', direccion: c.direccion || '', phone: c.phone || '' });
          onStatus(c.status || '');
        }
      } catch {
        setLoadFailed(true);
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const { rut: _rut, ...payload } = form;
      const res = (await api.put('/b2b/company', payload)) as any;
      if (!res?.success) throw new Error(res?.message);
      toast.success('Datos de la empresa guardados');
    } catch (err) {
      setError(apiMessage(err, 'No pudimos guardar los datos de la empresa.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Skeleton className="h-80" />;
  // Sin los datos actuales, guardar los reemplazaría por campos vacíos.
  if (loadFailed) return <p role="alert" className="m-0 text-sm text-gray-700">No pudimos cargar los datos de la empresa. Recarga la página para editarlos.</p>;
  return (
    <form onSubmit={save} className="flex flex-col gap-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Labeled id="c-razon" label="Razón social">
          <input id="c-razon" type="text" value={form.razonSocial} onChange={(e) => setForm({ ...form, razonSocial: e.target.value })} className={inputCls} />
        </Labeled>
        <Labeled id="c-comercial" label="Nombre comercial">
          <input id="c-comercial" type="text" value={form.nombreComercial} onChange={(e) => setForm({ ...form, nombreComercial: e.target.value })} className={inputCls} />
        </Labeled>
        <Labeled id="c-rut" label="RUT" hint="No se puede cambiar. Escríbenos si hay un error.">
          <input id="c-rut" type="text" value={form.rut} disabled className={inputCls} />
        </Labeled>
        <Labeled id="c-giro" label="Giro">
          <input id="c-giro" type="text" value={form.giroSii} onChange={(e) => setForm({ ...form, giroSii: e.target.value })} placeholder="Ej.: transporte aéreo de pasajeros" className={inputCls} />
        </Labeled>
        <Labeled id="c-type" label="Rubro" hint="Define las secciones del panel y los vehículos que ve tu equipo en la app.">
          <select id="c-type" value={form.companyType} onChange={(e) => setForm({ ...form, companyType: e.target.value })} className={inputCls}>
            {COMPANY_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </Labeled>
        <Labeled id="c-dir" label="Dirección" className="sm:col-span-2">
          <input id="c-dir" type="text" value={form.direccion} onChange={(e) => setForm({ ...form, direccion: e.target.value })} className={inputCls} />
        </Labeled>
        <Labeled id="c-phone" label="Teléfono de contacto">
          <input id="c-phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+56 2 0000 0000" className={inputCls} />
        </Labeled>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      <button type="submit" disabled={saving} className={cx(btn.primary, 'self-start')}>
        {saving ? 'Guardando' : 'Guardar cambios'}
      </button>
    </form>
  );
};

const SettingsView: React.FC = () => {
  const [companyStatus, setCompanyStatus] = useState('');
  const status = COMPANY_STATUS[companyStatus];

  return (
    <SectionIndex
      label="Secciones de configuración"
      sections={[
        { id: 'config-perfil', label: 'Perfil', title: 'Datos personales', content: <ProfileSection /> },
        { id: 'config-clave', label: 'Contraseña', title: 'Cambiar contraseña', content: <SecuritySection /> },
        {
          id: 'config-empresa',
          label: 'Empresa',
          title: 'Datos de la empresa',
          aside: status && <Badge tone={status.tone}>{status.label}</Badge>,
          content: <CompanySection onStatus={setCompanyStatus} />,
        },
        {
          id: 'config-ayuda',
          label: 'Ayuda',
          title: 'Ayuda',
          text: 'Cuéntanos qué pasó y desde qué cuenta escribes.',
          content: <a href={`mailto:${LEGAL.emails.support}`} className={cx(btn.secondary, 'max-w-full [overflow-wrap:anywhere]')}>Escribir a {LEGAL.emails.support}</a>,
        },
      ]}
    />
  );
};

export default SettingsView;
