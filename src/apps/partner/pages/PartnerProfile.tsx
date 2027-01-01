import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  BankDetailsResponse,
  ChangePasswordRequest,
  OnboardingStatus,
  PARTNER_STATUS_LABELS,
  PartnerProfile as PartnerProfileType,
  PartnerStatus,
  UpdateBankDetailsRequest,
  UpdatePartnerProfileRequest,
} from '../../../types/partner.types';
import {
  changePassword,
  getBankDetails,
  getOnboardingStatus,
  getPartnerProfile,
  updateBankDetails,
  updatePartnerLogo,
  updatePartnerProfile,
} from '../services/partnerApi';
import { usePartnerContext } from '../context/PartnerContext';
import { Aviso, btn, cx, ErrorState, Estaca, Field, fmtDate, H2, inputCls, labelCls, PageHeader, Skeleton } from '../ui';

const apiMessage = (err: unknown, fallback: string) =>
  (err as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback;

const STATUS_TEXT: Record<PartnerStatus, string> = {
  onboarding: 'Cuenta en configuración',
  active: 'Cuenta activa',
  suspended: 'Cuenta suspendida',
  inactive: 'Cuenta inactiva',
};

const Label: React.FC<{ htmlFor: string; required?: boolean; children: React.ReactNode }> = ({ htmlFor, required, children }) => (
  <label htmlFor={htmlFor} className={labelCls}>
    {children}
    {required && (
      <span className="text-rose-700 ml-0.5" aria-hidden="true">
        *
      </span>
    )}
  </label>
);

const FormError: React.FC<{ message: string | null }> = ({ message }) =>
  message ? <Aviso alert marca="rechazo" title="No se guardó" className="mb-5">{message}</Aviso> : null;

/** Bloque de una sección, con su título y su acción. */
const Bloque: React.FC<{ title: string; text?: string; action?: React.ReactNode; children: React.ReactNode }> = ({ title, text, action, children }) => (
  <section className="not-first:border-t not-first:border-gray-300 not-first:pt-8">
    <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h3 className={H2}>{title}</h3>
        {text && <p className="m-0 mt-1 max-w-[62ch] text-base text-gray-600">{text}</p>}
      </div>
      {action}
    </div>
    {children}
  </section>
);

type TabType = 'profile' | 'bank' | 'security';

const Tabs: React.FC<{ active: TabType; onChange: (t: TabType) => void; onboarding?: OnboardingStatus }> = ({ active, onChange, onboarding }) => {
  const tabs: { id: TabType; label: string; missing?: boolean }[] = [
    { id: 'profile', label: 'Organización', missing: !!onboarding && (!onboarding.steps.profile || !onboarding.steps.logo) },
    { id: 'bank', label: 'Datos bancarios', missing: !!onboarding && !onboarding.steps.bank_details },
    { id: 'security', label: 'Contraseña' },
  ];
  return (
    <div className="mb-8 flex flex-wrap gap-x-5 border-b border-gray-300" role="group" aria-label="Secciones del perfil">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-pressed={active === t.id}
          onClick={() => onChange(t.id)}
          className={cx(
            '-mb-px inline-flex min-h-12 cursor-pointer items-center gap-2 border-0 border-b-[3px] border-solid bg-transparent px-0 text-base',
            active === t.id ? 'border-brand-900 font-semibold text-gray-900' : 'border-transparent text-gray-600 hover:text-gray-900',
          )}
        >
          {t.missing && <Estaca marca="pendiente" className="h-5! w-2.5!" />}
          {t.label}
          {t.missing && <span className="text-sm font-normal text-gray-600">por completar</span>}
        </button>
      ))}
    </div>
  );
};

const ProfileTab: React.FC<{ profile: PartnerProfileType | null; onUpdate: () => void }> = ({ profile, onUpdate }) => {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingLogo, setSavingLogo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<UpdatePartnerProfileRequest>({ name: '', contact_email: '', website_url: '' });
  const [logoUrl, setLogoUrl] = useState('');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoMode, setLogoMode] = useState<'url' | 'file'>('file');

  const reset = () => {
    if (!profile) return;
    setFormData({ name: profile.name, contact_email: profile.contact_email, website_url: profile.website_url || '' });
  };

  useEffect(() => {
    reset();
    if (profile) {
      setLogoUrl(profile.logo_url || '');
      setLogoMode(profile.logo_url ? 'url' : 'file');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await updatePartnerProfile(formData);
      toast.success('Datos de la organización guardados');
      setEditing(false);
      onUpdate();
    } catch (err) {
      setError(apiMessage(err, 'No pudimos guardar los datos. Inténtalo de nuevo.'));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveLogo = async () => {
    if (logoMode === 'url' && !logoUrl.trim()) return;
    if (logoMode === 'file' && !logoFile) return;
    setSavingLogo(true);
    try {
      await updatePartnerLogo({
        logo_url: logoMode === 'url' ? logoUrl.trim() : undefined,
        logo_file: logoMode === 'file' ? logoFile : undefined,
      });
      toast.success('Logo actualizado');
      setLogoFile(null);
      onUpdate();
    } catch (err) {
      toast.error(apiMessage(err, 'No pudimos actualizar el logo'));
    } finally {
      setSavingLogo(false);
    }
  };

  const preview = logoMode === 'file' && logoFile ? URL.createObjectURL(logoFile) : profile?.logo_url;

  return (
    <div className="max-w-3xl space-y-10">
      <Bloque title="Logo" text="Se muestra en tus proyectos y en los certificados.">
        <div className="flex flex-col sm:flex-row gap-5">
          <div className="w-28 h-28 rounded-xl border border-gray-200 bg-white flex items-center justify-center p-2 flex-shrink-0">
            {preview ? (
              <img src={preview} alt="Logo de la organización" className="max-w-full max-h-full object-contain" />
            ) : (
              <span className="text-sm text-gray-600">Sin logo</span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="mb-3 flex" role="group" aria-label="Origen del logo">
              {(['file', 'url'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={logoMode === m}
                  onClick={() => setLogoMode(m)}
                  className={cx(
                    '-ml-px min-h-11 cursor-pointer border px-4 text-sm font-semibold first:ml-0',
                    logoMode === m ? 'border-brand-900 bg-brand-900 text-white' : 'border-gray-500 bg-white text-gray-700 hover:bg-gray-100',
                  )}
                >
                  {m === 'file' ? 'Subir archivo' : 'Usar una URL'}
                </button>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              {logoMode === 'url' ? (
                <input
                  type="url"
                  aria-label="URL del logo"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="https://ejemplo.com/logo.png"
                  className={cx(inputCls, 'flex-1 min-w-0')}
                />
              ) : (
                <input
                  type="file"
                  aria-label="Archivo del logo"
                  accept="image/jpeg,image/png,image/webp,image/svg+xml"
                  onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)}
                  className={cx(
                    inputCls,
                    'flex-1 min-w-0 py-2 file:mr-3 file:rounded-xl file:border-0 file:bg-gray-100 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-brand-800',
                  )}
                />
              )}
              <button
                type="button"
                onClick={handleSaveLogo}
                disabled={savingLogo || (logoMode === 'url' ? !logoUrl.trim() || logoUrl.trim() === profile?.logo_url : !logoFile)}
                className={btn.primary}
              >
                {savingLogo ? 'Guardando…' : 'Guardar logo'}
              </button>
            </div>
            <p className="m-0 mt-1.5 text-sm text-gray-600">PNG, JPG, WEBP o SVG. Mejor con fondo transparente.</p>
          </div>
        </div>
      </Bloque>

      <Bloque
          title="Datos de la organización"
          action={
            !editing ? (
              <button type="button" onClick={() => setEditing(true)} className={cx(btn.secondary, btn.sm)}>
                Editar
              </button>
            ) : undefined
          }
        >
        {!editing ? (
          <dl className="m-0 grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <Field label="Nombre">{profile?.name || 'Sin nombre'}</Field>
            <Field label="Email de contacto">{profile?.contact_email || 'Sin email'}</Field>
            <Field label="Sitio web" className="sm:col-span-2">
              {profile?.website_url ? (
                <a href={profile.website_url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-gray-900 underline underline-offset-4 break-all">
                  {profile.website_url}
                </a>
              ) : (
                <span className="text-gray-600">Sin sitio web</span>
              )}
            </Field>
          </dl>
        ) : (
          <form onSubmit={handleSaveProfile}>
            <FormError message={error} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <Label htmlFor="p-name" required>
                  Nombre de la organización
                </Label>
                <input
                  id="p-name"
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <Label htmlFor="p-email" required>
                  Email de contacto
                </Label>
                <input
                  id="p-email"
                  type="email"
                  required
                  value={formData.contact_email}
                  onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="p-web">Sitio web</Label>
                <input
                  id="p-web"
                  type="url"
                  value={formData.website_url}
                  onChange={(e) => setFormData({ ...formData, website_url: e.target.value })}
                  placeholder="https://www.ejemplo.cl"
                  className={inputCls}
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2 mt-6 pt-5 border-t border-gray-200">
              <button
                type="button"
                className={btn.secondary}
                onClick={() => {
                  setEditing(false);
                  setError(null);
                  reset();
                }}
              >
                Cancelar
              </button>
              <button type="submit" disabled={saving} className={btn.primary}>
                {saving ? 'Guardando…' : 'Guardar cambios'}
              </button>
            </div>
          </form>
        )}
      </Bloque>
    </div>
  );
};

const BANKS = [
  'Banco de Chile', 'Banco Estado', 'Banco Santander Chile', 'Banco BCI', 'Banco Itaú Chile', 'Banco Scotiabank Chile',
  'Banco BICE', 'Banco Security', 'Banco Falabella', 'Banco Ripley', 'Banco Consorcio', 'Otro',
];

const EMPTY_BANK: UpdateBankDetailsRequest = {
  bank_name: '',
  account_type: 'checking',
  account_number: '',
  account_holder_name: '',
  account_holder_rut: '',
  currency: 'CLP',
};

const formatRut = (value: string): string => {
  const cleaned = value.replace(/[^0-9kK]/g, '');
  if (cleaned.length <= 1) return cleaned;
  const body = cleaned.slice(0, -1);
  const dv = cleaned.slice(-1).toUpperCase();
  return `${body.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}-${dv}`;
};

const BankTab: React.FC<{ onUpdate: () => void }> = ({ onUpdate }) => {
  const [bankDetails, setBankDetails] = useState<BankDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<UpdateBankDetailsRequest>(EMPTY_BANK);

  const loadBankDetails = async () => {
    try {
      setLoading(true);
      setLoadFailed(false);
      const data = await getBankDetails();
      setBankDetails(data);
      if (!data) setEditing(true);
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBankDetails();
  }, []);

  // Antes "Modificar" abría el formulario vacío y había que reescribir todo.
  const startEditing = () => {
    if (bankDetails) {
      setFormData({
        bank_name: bankDetails.bank_name,
        account_type: bankDetails.account_type === 'savings' ? 'savings' : 'checking',
        account_number: bankDetails.account_number,
        account_holder_name: bankDetails.account_holder_name,
        account_holder_rut: bankDetails.account_holder_rut,
        currency: 'CLP',
      });
    }
    setError(null);
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await updateBankDetails(formData);
      toast.success('Datos bancarios guardados');
      setEditing(false);
      loadBankDetails();
      onUpdate();
    } catch (err) {
      setError(apiMessage(err, 'No pudimos guardar los datos bancarios. Inténtalo de nuevo.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Skeleton className="h-72" />;
  if (loadFailed) return <ErrorState title="No pudimos cargar tus datos bancarios" onRetry={loadBankDetails} />;

  return (
    <div className="max-w-3xl space-y-10">
      <Bloque
        title={!editing && bankDetails ? 'Cuenta registrada' : bankDetails ? 'Modificar cuenta' : 'Agrega tu cuenta bancaria'}
        text="Aquí te transferimos los pagos por las compensaciones de tus proyectos."
        action={!editing && bankDetails ? (
                <button type="button" onClick={startEditing} className={cx(btn.secondary, btn.sm)}>
                  Modificar
                </button>
        ) : undefined}
      >
        {!editing && bankDetails ? (
          <>
            <dl className="m-0 grid gap-x-6 gap-y-5 sm:grid-cols-2">
              <Field label="Banco">{bankDetails.bank_name}</Field>
              <Field label="Tipo de cuenta">{bankDetails.account_type === 'savings' ? 'Cuenta de ahorro' : 'Cuenta corriente'}</Field>
              <Field label="Número de cuenta">
                <span className="tabular-nums">{bankDetails.account_number}</span>
              </Field>
              <Field label="Titular">{bankDetails.account_holder_name}</Field>
              <Field label="RUT del titular">
                <span className="tabular-nums">{bankDetails.account_holder_rut}</span>
              </Field>
              <Field label="Moneda">{bankDetails.currency}</Field>
            </dl>
            {bankDetails.updated_at && (
              <p className="m-0 mt-6 pt-4 border-t border-gray-200 text-sm text-gray-600">
                Actualizado el {fmtDate(bankDetails.updated_at, 'long')}
              </p>
            )}
          </>
        ) : (
          <>
            <form onSubmit={handleSave}>
              <FormError message={error} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <Label htmlFor="b-bank" required>
                    Banco
                  </Label>
                  <select
                    id="b-bank"
                    required
                    value={formData.bank_name}
                    onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                    className={inputCls}
                  >
                    <option value="">Selecciona un banco</option>
                    {BANKS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="b-type" required>
                    Tipo de cuenta
                  </Label>
                  <select
                    id="b-type"
                    required
                    value={formData.account_type}
                    onChange={(e) => setFormData({ ...formData, account_type: e.target.value as 'checking' | 'savings' })}
                    className={inputCls}
                  >
                    <option value="checking">Cuenta corriente</option>
                    <option value="savings">Cuenta de ahorro</option>
                  </select>
                </div>
                <div>
                  <Label htmlFor="b-number" required>
                    Número de cuenta
                  </Label>
                  <input
                    id="b-number"
                    type="text"
                    inputMode="numeric"
                    required
                    value={formData.account_number}
                    onChange={(e) => setFormData({ ...formData, account_number: e.target.value.replace(/[^0-9]/g, '') })}
                    placeholder="Ej.: 12345678"
                    className={inputCls}
                  />
                </div>
                <div>
                  <Label htmlFor="b-holder" required>
                    Nombre del titular
                  </Label>
                  <input
                    id="b-holder"
                    type="text"
                    required
                    value={formData.account_holder_name}
                    onChange={(e) => setFormData({ ...formData, account_holder_name: e.target.value })}
                    placeholder="Nombre completo o razón social"
                    className={inputCls}
                  />
                </div>
                <div>
                  <Label htmlFor="b-rut" required>
                    RUT del titular
                  </Label>
                  <input
                    id="b-rut"
                    type="text"
                    required
                    maxLength={12}
                    value={formData.account_holder_rut}
                    onChange={(e) => setFormData({ ...formData, account_holder_rut: formatRut(e.target.value) })}
                    placeholder="12.345.678-9"
                    className={inputCls}
                  />
                </div>
                <div>
                  <Label htmlFor="b-currency">Moneda</Label>
                  <select id="b-currency" value="CLP" disabled className={inputCls}>
                    <option value="CLP">Peso chileno (CLP)</option>
                  </select>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mt-6 pt-5 border-t border-gray-200">
                {bankDetails && (
                  <button type="button" onClick={() => setEditing(false)} className={btn.secondary}>
                    Cancelar
                  </button>
                )}
                <button type="submit" disabled={saving} className={btn.primary}>
                  {saving ? 'Guardando…' : 'Guardar datos bancarios'}
                </button>
              </div>
            </form>
          </>
        )}
      </Bloque>
    </div>
  );
};

const SecurityTab: React.FC = () => {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<ChangePasswordRequest & { confirmPassword: string }>({
    current_password: '',
    new_password: '',
    confirmPassword: '',
  });

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (formData.new_password.length < 8) return setError('La nueva contraseña debe tener al menos 8 caracteres.');
    if (formData.new_password !== formData.confirmPassword) return setError('Las contraseñas nuevas no coinciden.');
    setSaving(true);
    try {
      await changePassword({ current_password: formData.current_password, new_password: formData.new_password });
      toast.success('Contraseña actualizada');
      setFormData({ current_password: '', new_password: '', confirmPassword: '' });
    } catch (err) {
      setError(apiMessage(err, 'No pudimos cambiar la contraseña. Revisa la contraseña actual.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Bloque title="Cambiar contraseña">
      <form onSubmit={handleChangePassword} className="max-w-md">
        <FormError message={error} />
        <div className="space-y-5">
          <div>
            <Label htmlFor="s-current" required>
              Contraseña actual
            </Label>
            <input
              id="s-current"
              type="password"
              autoComplete="current-password"
              required
              value={formData.current_password}
              onChange={(e) => setFormData({ ...formData, current_password: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <Label htmlFor="s-new" required>
              Nueva contraseña
            </Label>
            <input
              id="s-new"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={formData.new_password}
              onChange={(e) => setFormData({ ...formData, new_password: e.target.value })}
              className={inputCls}
            />
            <p className="m-0 mt-1.5 text-sm text-gray-600">Mínimo 8 caracteres.</p>
          </div>
          <div>
            <Label htmlFor="s-confirm" required>
              Repite la nueva contraseña
            </Label>
            <input
              id="s-confirm"
              type="password"
              autoComplete="new-password"
              required
              value={formData.confirmPassword}
              onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>
        <button type="submit" disabled={saving} className={cx(btn.primary, 'mt-6')}>
          {saving ? 'Guardando…' : 'Cambiar contraseña'}
        </button>
      </form>
    </Bloque>
  );
};

const PartnerProfilePage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('profile');
  const [profile, setProfile] = useState<PartnerProfileType | null>(null);
  const [onboarding, setOnboarding] = useState<OnboardingStatus | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const { refetch: refetchPartnerContext } = usePartnerContext();

  const loadData = async () => {
    try {
      const [p, o] = await Promise.allSettled([getPartnerProfile(), getOnboardingStatus()]);
      if (p.status === 'fulfilled') setProfile(p.value);
      if (o.status === 'fulfilled') setOnboarding(o.value || undefined);
      // Avisar al PartnerLayout (y cualquier otra pantalla) del cambio,
      // para que el "doble candado" de navegación se actualice sin F5.
      refetchPartnerContext();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const missing = onboarding && ([
    !onboarding.steps.logo && { text: 'tu logo', tab: 'profile' },
    !onboarding.steps.profile && { text: 'los datos de tu organización', tab: 'profile' },
    !onboarding.steps.bank_details && { text: 'tus datos bancarios', tab: 'bank' },
  ].filter(Boolean) as { text: string; tab: TabType }[]);
  const status = profile && (STATUS_TEXT[profile.status] ?? PARTNER_STATUS_LABELS[profile.status] ?? profile.status);

  if (!loading && !profile) return <ErrorState title="No pudimos cargar tu perfil" onRetry={() => { setLoading(true); void loadData(); }} />;

  return (
    <div>
      {loading ? (
        <>
          <p className="sr-only" role="status">Cargando tu perfil</p>
          <Skeleton className="mb-8 h-24 max-w-xl" />
        </>
      ) : missing?.length ? (
        <PageHeader
          title={`Falta ${missing.map((m) => m.text).join(', ').replace(/, ([^,]+)$/, ' y $1')}`}
          subtitle="Con tu perfil completo puedes verificar tu empresa y crear proyectos."
          actions={activeTab !== missing[0].tab ? <button type="button" className={btn.primary} onClick={() => setActiveTab(missing[0].tab)}>Completar {missing[0].tab === 'bank' ? 'datos bancarios' : 'organización'}</button> : undefined}
        />
      ) : (
        <PageHeader
          title={onboarding ? 'Tu perfil está completo' : 'Datos de tu organización'}
          subtitle={[status && `${status}.`, 'Aquí puedes cambiar tus datos, tu cuenta bancaria y tu contraseña.'].filter(Boolean).join(' ')}
        />
      )}

      <Tabs active={activeTab} onChange={setActiveTab} onboarding={onboarding} />

      {activeTab === 'profile' && (loading ? <Skeleton className="h-96" /> : <ProfileTab profile={profile} onUpdate={loadData} />)}
      {activeTab === 'bank' && <BankTab onUpdate={loadData} />}
      {activeTab === 'security' && <div><SecurityTab /></div>}
    </div>
  );
};

export default PartnerProfilePage;
