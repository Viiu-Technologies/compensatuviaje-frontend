import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CreateProjectRequest,
  EsgProject,
  PROJECT_TYPE_LABELS,
  ProjectType,
  UpdateProjectRequest,
} from '../../../types/partner.types';
import { IMPACT_UNIT_TYPES } from '../../../types/evidence.types';
import { createProject, getProjectById, updateProject } from '../services/partnerApi';
import { uploadProjectFiles } from '../services/evidenceApi';
import FileUploader from '../../../shared/components/FileUploader';
import { unitInfo } from '../ciclo';
import Parcela from '../components/Parcela';
import { firstInvalid, missingIn, SECCIONES } from '../formulario';
import { Aviso, btn, cx, ErrorState, Estaca, inputCls, labelCls, PageHeader, Skeleton } from '../ui';

const FormField: React.FC<{
  label: string;
  htmlFor?: string;
  required?: boolean;
  error?: string;
  help?: string;
  className?: string;
  children: React.ReactNode;
}> = ({ label, htmlFor, required, error, help, className, children }) => (
  <div className={className}>
    <label htmlFor={htmlFor} className={labelCls}>
      {label}
      {required && (
        <span className="text-rose-700 ml-0.5" aria-hidden="true">
          *
        </span>
      )}
    </label>
    {children}
    {error ? (
      <p id={htmlFor ? `${htmlFor}-error` : undefined} className="m-0 mt-1.5 text-sm text-rose-700">
        {error}
      </p>
    ) : (
      help && <p className="m-0 mt-1.5 text-sm text-gray-600">{help}</p>
    )}
  </div>
);

const fieldCls = (hasError?: boolean) => cx(inputCls, hasError && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15');

/** Un grupo del formulario. El índice enlaza a su id. */
const Seccion: React.FC<{ index: number; text?: string; children: React.ReactNode }> = ({ index, text, children }) => (
  <fieldset id={SECCIONES[index].id} className={cx('m-0 min-w-0 scroll-mt-24 border-0 p-0', index > 0 && 'mt-10 border-t border-solid border-gray-300 pt-8')}>
    <legend className={cx('float-left w-full p-0 font-display text-xl font-semibold leading-snug text-gray-900', !text && 'mb-5')}>{SECCIONES[index].title}</legend>
    <div className="clear-both">
      {text && <p className="m-0 mb-5 pt-1 text-base text-gray-600">{text}</p>}
      {children}
    </div>
  </fieldset>
);

const COUNTRIES = [
  'Chile', 'Argentina', 'Bolivia', 'Brasil', 'Colombia', 'Ecuador', 'Paraguay', 'Perú', 'Uruguay', 'Venezuela',
  'México', 'Costa Rica', 'Panamá', 'Guatemala', 'Estados Unidos', 'Canadá', 'España', 'Otro',
];

const CHILE_REGIONS = [
  'Arica y Parinacota', 'Tarapacá', 'Antofagasta', 'Atacama', 'Coquimbo', 'Valparaíso', 'Metropolitana', "O'Higgins",
  'Maule', 'Ñuble', 'Biobío', 'Araucanía', 'Los Ríos', 'Los Lagos', 'Aysén', 'Magallanes',
];

const MIN_PHOTOS = 3;

const ProjectForm: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditing = !!id;

  const [loading, setLoading] = useState(isEditing);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState<CreateProjectRequest>({
    name: '',
    code: '',
    projectType: 'reforestation',
    description: '',
    country: 'Chile',
    region: '',
    providerOrganization: '',
    transparencyUrl: '',
    provider_cost_unit_clp: undefined,
    capacity_total: undefined,
    impact_unit_type: '',
    impact_unit_spec: '',
    monthly_stock: undefined,
  });

  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [techDocFiles, setTechDocFiles] = useState<File[]>([]);
  const [operationalDocFiles, setOperationalDocFiles] = useState<File[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);

  const loadProject = async () => {
    try {
      setLoading(true);
      setLoadFailed(false);
      const project = await getProjectById(id!);
      if (!project) throw new Error('sin proyecto');
      setFormData({
        name: project.name,
        code: project.code,
        projectType: project.type,
        description: project.description || '',
        country: project.location_country,
        region: project.location_region || '',
        providerOrganization: '',
        transparencyUrl: project.transparency_url || '',
        provider_cost_unit_clp: project.provider_cost_unit_clp,
        capacity_total: project.capacity_total,
        impact_unit_type: project.impact_unit_type || '',
        impact_unit_spec: project.impact_unit_spec || '',
        monthly_stock: project.monthly_stock_approved || undefined,
      });
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isEditing && id) loadProject();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isEditing]);

  // Antes varios campos marcados con * no se validaban y el error llegaba
  // recién desde el servidor (o el proyecto se creaba incompleto).
  const validateForm = (): Record<string, string> => {
    const e: Record<string, string> = {};
    if (!formData.name.trim()) e.name = 'Escribe el nombre del proyecto';
    if (!formData.code.trim()) e.code = 'Escribe un código o genera uno';
    else if (!/^[A-Z0-9-_]+$/i.test(formData.code)) e.code = 'Solo letras, números, guiones y guiones bajos';
    if (!formData.projectType) e.projectType = 'Elige el tipo de proyecto';
    if (!formData.country) e.country = 'Elige el país';
    if (!formData.description?.trim()) e.description = 'Describe el proyecto y su impacto ambiental';
    if (!formData.provider_cost_unit_clp || formData.provider_cost_unit_clp <= 0) {
      e.provider_cost_unit_clp = 'Indica el costo por unidad (debe ser mayor a 0)';
    }
    if (!formData.capacity_total || formData.capacity_total <= 0) {
      e.capacity_total = 'Indica la capacidad total de unidades del proyecto';
    }
    if (!isEditing) {
      if (!formData.impact_unit_type) e.impact_unit_type = 'Elige la unidad de impacto';
      if (!formData.impact_unit_spec?.trim()) e.impact_unit_spec = 'Indica la especie o el tipo';
      if (!formData.monthly_stock || formData.monthly_stock <= 0) e.monthly_stock = 'Indica cuántas unidades puedes entregar este mes';
      if (photoFiles.length < MIN_PHOTOS) e.photos = `Sube al menos ${MIN_PHOTOS} fotos (llevas ${photoFiles.length})`;
      if (techDocFiles.length < 1) e.techDocs = 'Sube al menos un documento técnico en PDF';
    }
    if (formData.transparencyUrl && !/^https?:\/\/.+/.test(formData.transparencyUrl)) {
      e.transparencyUrl = 'La dirección debe comenzar con http:// o https://';
    }
    return e;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const found = validateForm();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      // Lleva al primer campo con error
      const box = document.getElementById(`f-${firstInvalid(found) ?? Object.keys(found)[0]}`);
      const field = box?.matches('input, select, textarea') ? box : box?.querySelector<HTMLElement>('[role="button"]');
      box?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
      field?.focus({ preventScroll: true });
      return;
    }

    setError(null);
    setSaving(true);
    try {
      let projectResult: EsgProject | null = null;
      if (isEditing) {
        const updateData: UpdateProjectRequest & { transparencyUrl?: string } = {
          name: formData.name,
          description: formData.description,
          country: formData.country,
          region: formData.region,
          transparency_url: formData.transparencyUrl,
          transparencyUrl: formData.transparencyUrl,
          provider_cost_unit_clp: formData.provider_cost_unit_clp,
          capacity_total: formData.capacity_total,
        };
        projectResult = await updateProject(id!, updateData);
      } else {
        projectResult = await createProject(formData);
      }

      if (projectResult && !isEditing) {
        const projectId = projectResult.id;
        setUploadingFiles(true);
        let uploadWarning: string | undefined;
        try {
          if (photoFiles.length > 0) await uploadProjectFiles(projectId, photoFiles, 'photo');
          if (techDocFiles.length > 0) await uploadProjectFiles(projectId, techDocFiles, 'technical_doc');
          if (operationalDocFiles.length > 0) await uploadProjectFiles(projectId, operationalDocFiles, 'operational_doc');
        } catch (uploadErr: any) {
          // El proyecto ya se creó: no se bloquea la navegación, pero se avisa.
          uploadWarning =
            uploadErr?.code === 'ECONNABORTED'
              ? 'El proyecto se creó, pero la subida de archivos tardó demasiado y no se completó. Puedes agregarlos luego desde el detalle del proyecto.'
              : 'El proyecto se creó, pero algunos archivos no se pudieron subir. Puedes intentarlo de nuevo desde el detalle del proyecto.';
        } finally {
          setUploadingFiles(false);
        }
        navigate(`/partner/projects/${projectId}`, { state: uploadWarning ? { fileUploadWarning: uploadWarning } : undefined });
      } else if (projectResult) {
        navigate(`/partner/projects/${id}`);
      }
    } catch (err: any) {
      setError(
        err?.code === 'ECONNABORTED'
          ? 'La operación tardó demasiado. Revisa tu conexión e inténtalo de nuevo.'
          : err?.response?.data?.message || 'No pudimos guardar el proyecto. Inténtalo de nuevo.',
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  const clearError = (key: string) => {
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleChange = (field: keyof CreateProjectRequest, value: string | number | undefined) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    clearError(field);
  };

  const generateCode = () => {
    const prefix = formData.projectType?.substring(0, 3).toUpperCase() || 'PRJ';
    handleChange('code', `${prefix}-${Date.now().toString(36).toUpperCase()}`);
  };

  const numberValue = (v?: number) => (v === undefined || Number.isNaN(v) ? '' : v);
  const parseNum = (s: string) => (s === '' ? undefined : parseInt(s, 10));
  const aria = (key: string) => ({ 'aria-invalid': !!errors[key] || undefined, 'aria-describedby': errors[key] ? `f-${key}-error` : undefined });

  const back = isEditing ? { to: `/partner/projects/${id}`, label: 'Volver al proyecto' } : { to: '/partner/projects', label: 'Mis proyectos' };

  if (loading) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <p className="sr-only" role="status">Cargando el proyecto</p>
        <Skeleton className="h-24 max-w-xl" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (loadFailed) {
    return (
      <>
        <PageHeader back={back} title="Editar proyecto" />
        <ErrorState title="No pudimos cargar el proyecto" onRetry={loadProject} />
      </>
    );
  }

  const unit = unitInfo({ impact_unit_type: formData.impact_unit_type });
  const pending = validateForm();
  const sections = SECCIONES.filter((s) => !isEditing || s.id !== 's-fotos');
  const totalMissing = sections.reduce((n, s) => n + missingIn(pending, s), 0);
  const capacity = formData.capacity_total ?? 0;

  return (
    <div>
      <PageHeader
        back={back}
        title={isEditing ? 'Editar proyecto' : 'Nuevo proyecto'}
        subtitle={
          isEditing
            ? 'Actualiza la información de tu proyecto.'
            : 'Registra un proyecto de compensación. Nuestro equipo lo revisará antes de publicarlo.'
        }
      />

      {error && (
        <Aviso alert marca="rechazo" title="No se guardó" className="mb-8">{error}</Aviso>
      )}

      <div className="grid gap-10 lg:grid-cols-12">
        <aside className="self-start lg:sticky lg:top-24 lg:order-2 lg:col-span-4">
          <nav aria-label="Secciones del formulario">
            <p className="m-0 text-base font-semibold text-gray-900" role="status">
              {totalMissing === 0 ? (isEditing ? 'Listo para guardar' : 'Listo para crear') : totalMissing === 1 ? 'Falta 1 dato' : `Faltan ${totalMissing} datos`}
            </p>
            <ol className="m-0 mt-3 list-none divide-y divide-gray-200 border-y border-gray-200 p-0">
              {sections.map((s) => {
                const n = missingIn(pending, s);
                return (
                  <li key={s.id}>
                    <a href={`#${s.id}`} className="flex min-h-12 items-center gap-3 text-base text-gray-900 no-underline hover:underline">
                      <Estaca marca={n ? 'pendiente' : 'neutro'} className="h-6! w-2.5! flex-shrink-0" />
                      <span className="flex-1">{s.title}</span>
                      <span className="text-sm text-gray-600">{n ? (n === 1 ? 'Falta 1' : `Faltan ${n}`) : 'Completa'}</span>
                    </a>
                  </li>
                );
              })}
            </ol>
          </nav>
        </aside>

      <form onSubmit={handleSubmit} noValidate aria-label={isEditing ? 'Editar proyecto' : 'Nuevo proyecto'} className="min-w-0 lg:col-span-8">
        <Seccion index={0}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <FormField label="Nombre del proyecto" htmlFor="f-name" required error={errors.name}>
              <input
                id="f-name"
                type="text"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="Ej.: Reforestación bosque nativo Araucanía"
                className={fieldCls(!!errors.name)}
                {...aria('name')}
              />
            </FormField>

            <FormField
              label="Código del proyecto"
              htmlFor="f-code"
              required
              error={errors.code}
              help={isEditing ? 'El código no se puede cambiar.' : 'Identificador interno. Puedes generarlo.'}
            >
              <div className="flex gap-2">
                <input
                  id="f-code"
                  type="text"
                  value={formData.code}
                  onChange={(e) => handleChange('code', e.target.value.toUpperCase())}
                  placeholder="REF-ABC123"
                  disabled={isEditing}
                  className={cx(fieldCls(!!errors.code), 'flex-1 min-w-0')}
                  {...aria('code')}
                />
                {!isEditing && (
                  <button type="button" onClick={generateCode} className={btn.secondary} aria-label="Generar código">
                    Generar
                  </button>
                )}
              </div>
            </FormField>

            <FormField label="Tipo de proyecto" htmlFor="f-projectType" required error={errors.projectType} help={isEditing ? 'El tipo no se puede cambiar.' : undefined}>
              <select
                id="f-projectType"
                value={formData.projectType}
                onChange={(e) => handleChange('projectType', e.target.value as ProjectType)}
                disabled={isEditing}
                className={fieldCls(!!errors.projectType)}
              >
                {Object.entries(PROJECT_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="País" htmlFor="f-country" required error={errors.country}>
              <select
                id="f-country"
                value={formData.country}
                onChange={(e) => {
                  handleChange('country', e.target.value);
                  if (e.target.value !== 'Chile') handleChange('region', '');
                }}
                className={fieldCls(!!errors.country)}
              >
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </FormField>

            {formData.country === 'Chile' && (
              <FormField label="Región" htmlFor="f-region">
                <select id="f-region" value={formData.region} onChange={(e) => handleChange('region', e.target.value)} className={inputCls}>
                  <option value="">Selecciona una región</option>
                  {CHILE_REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </FormField>
            )}

            <FormField
              label="Descripción"
              htmlFor="f-description"
              required
              error={errors.description}
              help="Qué hace el proyecto y qué impacto ambiental genera."
              className="sm:col-span-2"
            >
              <textarea
                id="f-description"
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                rows={4}
                placeholder="Describe el proyecto, sus objetivos y el impacto esperado"
                className={cx(fieldCls(!!errors.description), 'resize-y')}
                {...aria('description')}
              />
            </FormField>
          </div>
        </Seccion>

        <Seccion index={1} text="La unidad que entregas por cada compensación.">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <FormField label="Tipo de unidad" htmlFor="f-impact_unit_type" required={!isEditing} error={errors.impact_unit_type}>
              <select
                id="f-impact_unit_type"
                value={formData.impact_unit_type}
                onChange={(e) => handleChange('impact_unit_type', e.target.value)}
                disabled={isEditing}
                className={fieldCls(!!errors.impact_unit_type)}
                {...aria('impact_unit_type')}
              >
                <option value="">Selecciona</option>
                {IMPACT_UNIT_TYPES.map(({ value }) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              label="Especificación"
              htmlFor="f-impact_unit_spec"
              required={!isEditing}
              error={errors.impact_unit_spec}
              help="Ej.: quillay nativo, ropa textil recuperada, agua potable."
            >
              <input
                id="f-impact_unit_spec"
                type="text"
                value={formData.impact_unit_spec}
                onChange={(e) => handleChange('impact_unit_spec', e.target.value)}
                placeholder="Ej.: quillay nativo"
                disabled={isEditing}
                className={fieldCls(!!errors.impact_unit_spec)}
                {...aria('impact_unit_spec')}
              />
            </FormField>
          </div>
          {formData.impact_unit_type && formData.impact_unit_spec && (
            <p className="m-0 mt-4 text-base text-gray-700">
              Cada unidad será: <strong>1 {formData.impact_unit_type.toLowerCase()}</strong> de <strong>{formData.impact_unit_spec}</strong>
            </p>
          )}
        </Seccion>

        <Seccion index={2} text="Los montos van en pesos chilenos.">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <FormField
              label={`Costo por ${unit.one}`}
              htmlFor="f-provider_cost_unit_clp"
              required
              error={errors.provider_cost_unit_clp}
              help="Lo que te cuesta entregar una unidad."
            >
              <input
                id="f-provider_cost_unit_clp"
                type="number"
                inputMode="numeric"
                min="1"
                value={numberValue(formData.provider_cost_unit_clp)}
                onChange={(e) => handleChange('provider_cost_unit_clp', parseNum(e.target.value))}
                placeholder="Ej.: 432"
                className={fieldCls(!!errors.provider_cost_unit_clp)}
                {...aria('provider_cost_unit_clp')}
              />
            </FormField>

            <FormField
              label="Cupo para este mes"
              htmlFor="f-monthly_stock"
              required={!isEditing}
              error={errors.monthly_stock}
              help={isEditing ? 'Se actualiza con la evidencia mensual.' : 'Unidades que puedes entregar en los próximos 30 días.'}
            >
              <input
                id="f-monthly_stock"
                type="number"
                inputMode="numeric"
                min="0"
                value={numberValue(formData.monthly_stock)}
                onChange={(e) => handleChange('monthly_stock', parseNum(e.target.value))}
                placeholder="Ej.: 5000"
                disabled={isEditing}
                className={fieldCls(!!errors.monthly_stock)}
                {...aria('monthly_stock')}
              />
            </FormField>

            <FormField
              label="Capacidad total"
              htmlFor="f-capacity_total"
              required
              error={errors.capacity_total}
              help="Unidades que el proyecto puede entregar en toda su vida."
            >
              <input
                id="f-capacity_total"
                type="number"
                inputMode="numeric"
                min="1"
                value={numberValue(formData.capacity_total)}
                onChange={(e) => handleChange('capacity_total', parseNum(e.target.value))}
                placeholder="Ej.: 50000"
                className={fieldCls(!!errors.capacity_total)}
                {...aria('capacity_total')}
              />
            </FormField>

            <FormField label="Página de transparencia" htmlFor="f-transparencyUrl" error={errors.transparencyUrl} help="Enlace público con información del proyecto.">
              <input
                id="f-transparencyUrl"
                type="url"
                value={formData.transparencyUrl}
                onChange={(e) => handleChange('transparencyUrl', e.target.value)}
                placeholder="https://"
                className={fieldCls(!!errors.transparencyUrl)}
                {...aria('transparencyUrl')}
              />
            </FormField>
          </div>

          {!isEditing && capacity > 0 && (
            <div className="mt-8">
              <Parcela data={{ capacity, sold: 0, verified: 0, soldThisMonth: 0, leftThisMonth: Math.min(capacity, Math.max(0, formData.monthly_stock || 0)), unit }} />
            </div>
          )}

          <p className="m-0 mt-6 max-w-[65ch] text-base text-gray-600">
            El precio por tonelada y la captura de CO₂ los define nuestro equipo durante la revisión, con los documentos del proyecto.
          </p>
        </Seccion>

        {!isEditing && (
          <Seccion index={3} text="Fotos reales y documentos que demuestren que el proyecto existe.">
            <div className="space-y-6">
              <div id="f-photos">
                <FileUploader
                  label="Fotos de la operación"
                  description={`Sube al menos ${MIN_PHOTOS} fotos de tu operación actual (plantaciones, centro de reciclaje, etc.)`}
                  accept="image/jpeg,image/png,image/webp"
                  maxFiles={10}
                  maxSizeMB={15}
                  required
                  files={photoFiles}
                  onFilesChange={(f) => {
                    setPhotoFiles(f);
                    if (f.length >= MIN_PHOTOS) clearError('photos');
                  }}
                />
                {errors.photos && <p role="alert" className="m-0 mt-1.5 text-sm text-rose-700">{errors.photos}</p>}
              </div>
              <div id="f-techDocs">
                <FileUploader
                  label="Documentación técnica o científica"
                  description="Al menos un PDF. Ej.: estudio de impacto, certificación forestal."
                  accept="application/pdf"
                  maxFiles={5}
                  maxSizeMB={15}
                  required
                  files={techDocFiles}
                  onFilesChange={(f) => {
                    setTechDocFiles(f);
                    if (f.length > 0) clearError('techDocs');
                  }}
                />
                {errors.techDocs && <p role="alert" className="m-0 mt-1.5 text-sm text-rose-700">{errors.techDocs}</p>}
              </div>
              <FileUploader
                label="Documentación operativa (opcional)"
                description="Guías de despacho, facturas, contratos. Aumenta la confianza en la revisión."
                accept="application/pdf,image/jpeg,image/png"
                maxFiles={5}
                maxSizeMB={15}
                files={operationalDocFiles}
                onFilesChange={setOperationalDocFiles}
              />
            </div>
          </Seccion>
        )}

        <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-gray-300 pt-6">
          <Link to={back.to} className={btn.secondary}>
            Cancelar
          </Link>
          <button type="submit" disabled={saving} className={btn.primary}>
            {saving ? (uploadingFiles ? 'Subiendo archivos…' : 'Guardando…') : isEditing ? 'Guardar cambios' : 'Crear proyecto'}
          </button>
        </div>
      </form>
      </div>
    </div>
  );
};

export default ProjectForm;
