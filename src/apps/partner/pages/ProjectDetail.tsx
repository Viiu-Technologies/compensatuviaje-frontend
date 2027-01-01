import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useViewHeader } from '../../../shared/components/panel/viewHeader';
import type { ProjectEvidence } from '../../../types/evidence.types';
import { EsgProject, PROJECT_TYPE_LABELS } from '../../../types/partner.types';
import { cycleOf, unitInfo, type ProjectInCycle } from '../ciclo';
import Diario, { Adjuntos } from '../components/Diario';
import Estacas from '../components/Estacas';
import Parcela, { plotData } from '../components/Parcela';
import { diaryOf } from '../diario';
import { monthSteps, nextStepOf } from '../resumen';
import { getProjectEvidence } from '../services/evidenceApi';
import { deleteProject, getProjectById, submitProjectForReview } from '../services/partnerApi';
import {
  Aviso,
  btn,
  cx,
  Dialog,
  ErrorState,
  Field,
  fmtCLP,
  fmtDate,
  fmtInt,
  fmtNum,
  H2,
  PageHeader,
  ProjectStatusBadge,
  Skeleton,
} from '../ui';

const apiMessage = (err: unknown, fallback: string) =>
  (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message || fallback;

const isMissing = (err: unknown) => {
  const e = err as { status?: number; response?: { status?: number } } | null;
  return (e?.response?.status ?? e?.status) === 404;
};

/** Ficha de un proyecto: cómo va, qué le toca al partner y su diario de terreno. */
const ProjectDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const heroRef = useRef<HTMLElement>(null);
  const [project, setProject] = useState<EsgProject | null>(null);
  /** undefined: cargando; null: no se pudo consultar. */
  const [evidences, setEvidences] = useState<ProjectEvidence[] | null | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [fileUploadWarning, setFileUploadWarning] = useState<string | null>(
    (location.state as { fileUploadWarning?: string } | null)?.fileUploadWarning || null,
  );

  const loadEvidence = useCallback(() => {
    setEvidences(undefined);
    getProjectEvidence(id!).then((r) => setEvidences(r?.data?.evidences ?? null), () => setEvidences(null));
  }, [id]);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setFailed(false);
    try {
      const data = await getProjectById(id);
      setProject(data);
      if (data) loadEvidence();
    } catch (err) {
      setProject(null);
      setFailed(!isMissing(err));
    } finally {
      setLoading(false);
    }
  }, [id, loadEvidence]);

  useEffect(() => { void load(); }, [load]);

  const handleSubmitForReview = async () => {
    if (!id || !project) return;
    setSubmitting(true);
    try {
      // DOUBLE-LOCK: No se requiere precio - Admin lo define durante la aprobación
      const updated = await submitProjectForReview(id);
      if (updated) {
        setProject(updated);
        toast.success('Proyecto enviado a revisión');
      }
    } catch (err) {
      toast.error(apiMessage(err, 'No pudimos enviar el proyecto a revisión'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    setDeleting(true);
    try {
      if (await deleteProject(id)) {
        toast.success('Proyecto eliminado');
        navigate('/partner/projects', { replace: true });
        return;
      }
      throw new Error('no eliminado');
    } catch (err) {
      toast.error(apiMessage(err, 'No pudimos eliminar el proyecto'));
      setDeleting(false);
      setShowDelete(false);
    }
  };

  const item: ProjectInCycle | null = project && evidences !== undefined
    ? { project, evidences, cycle: cycleOf(project, evidences) }
    : null;
  const step = item && nextStepOf(item);
  const canUpload = item && ['corregir', 'subir', 'venta', 'por_activar'].includes(item.cycle.stage);
  const urgent = item && ['corregir', 'subir'].includes(item.cycle.stage);
  const name = project?.name;
  const uploadTo = canUpload ? `/partner/projects/${id}/restock` : null;
  const uploadText = urgent && step ? step.action : 'Subir evidencia';
  const header = useMemo(() => (name ? {
    condensed: {
      anchorRef: heroRef,
      summary: name,
      action: uploadTo ? <Link to={uploadTo} className={cx('campo', btn.primary, 'whitespace-nowrap')}>{uploadText}</Link> : undefined,
    },
  } : null), [name, uploadTo, uploadText]);
  useViewHeader(header);

  const back = { to: '/partner/projects', label: 'Mis proyectos' };

  if (loading) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <p className="sr-only" role="status">Cargando el proyecto</p>
        <Skeleton className="h-28 max-w-xl" />
        <Skeleton className="h-64" />
        <Skeleton className="h-96" />
      </div>
    );
  }
  if (failed) {
    return (
      <>
        <PageHeader back={back} title="Ficha del proyecto" />
        <ErrorState title="No pudimos cargar el proyecto" onRetry={load} />
      </>
    );
  }
  if (!project) {
    return (
      <PageHeader
        title="No encontramos este proyecto"
        subtitle="Puede que se haya eliminado o que el enlace no sea correcto."
        actions={<Link to="/partner/projects" className={btn.secondary}>Ver mis proyectos</Link>}
      />
    );
  }

  const unit = unitInfo(project);
  const canEdit = ['draft', 'rejected'].includes(project.status);
  const canDelete = project.status === 'draft';
  const canSubmit = canEdit;
  const hasEvaluation = ['active', 'approved', 'pending_review'].includes(project.status);
  const place = [project.location_region, project.location_country].filter(Boolean).join(', ');
  const steps = item && monthSteps(item);
  const diary = diaryOf(evidences ?? []);
  const hasInitial = diary.initial.photos.length > 0 || diary.initial.docs.length > 0;

  const data: { label: string; value: React.ReactNode }[] = [
    ...(project.stats ? [
      { label: 'Certificados emitidos', value: fmtInt(project.stats.certificates_issued) },
      { label: 'Órdenes de compensación', value: fmtInt(project.stats.compensation_orders) },
    ] : []),
    ...(project.provider_cost_unit_clp != null ? [{ label: `Tu costo por ${unit.one}`, value: fmtCLP(project.provider_cost_unit_clp) }] : []),
    ...((project.base_price_clp_per_ton ?? 0) > 0 ? [{ label: 'Precio por tonelada de CO₂', value: fmtCLP(project.base_price_clp_per_ton) }] : []),
    ...(project.carbon_capture_per_unit != null ? [{ label: `CO₂ que captura cada ${unit.one}`, value: `${fmtNum(project.carbon_capture_per_unit, 2)} kg` }] : []),
    ...(project.impact_ratio_per_ton != null ? [{ label: 'Unidades por tonelada de CO₂', value: fmtNum(project.impact_ratio_per_ton, 2) }] : []),
  ];

  return (
    <div>
      <PageHeader
        anchorRef={heroRef}
        back={back}
        meta={
          <>
            <ProjectStatusBadge status={project.status} />
            <span>{[PROJECT_TYPE_LABELS[project.type] ?? project.type, place].filter(Boolean).join(', ')}</span>
          </>
        }
        title={project.name}
        subtitle={step?.text}
        actions={
          <>
            {canDelete && <button type="button" onClick={() => setShowDelete(true)} className={btn.danger}>Eliminar</button>}
            {canEdit && <Link to={`/partner/projects/${project.id}/edit`} className={btn.secondary}>Editar</Link>}
            {hasEvaluation && <Link to={`/partner/projects/${project.id}/certification`} className={btn.secondary}>Ver evaluación</Link>}
            {canSubmit && (
              <button type="button" onClick={handleSubmitForReview} disabled={submitting} className={btn.primary}>
                {submitting ? 'Enviando…' : 'Enviar a revisión'}
              </button>
            )}
            {uploadTo && <Link to={uploadTo} className={urgent ? btn.primary : btn.secondary}>{uploadText}</Link>}
          </>
        }
      />

      <div className="flex flex-col gap-12 sm:gap-14">
        {fileUploadWarning && (
          <Aviso marca="pendiente" title="Faltan archivos" action={<button type="button" onClick={() => setFileUploadWarning(null)} className={btn.secondary}>Cerrar aviso</button>}>
            {fileUploadWarning}
          </Aviso>
        )}

        {evidences === undefined ? (
          <Skeleton className="h-64" />
        ) : (
          item && ((project.capacity_total ?? 0) > 0 || steps) && (
            <section aria-label="Capacidad y mes en curso">
              <Parcela data={plotData(item)} />
              {steps && <div className="mt-8"><Estacas label={`El mes de ${project.name}`} steps={steps} /></div>}
            </section>
          )
        )}

        <section aria-labelledby="ficha-diario">
          <h2 id="ficha-diario" className={H2}>Diario de terreno</h2>
          <div className="mt-6">
            {evidences === undefined && <Skeleton className="h-80" />}
            {evidences === null && <ErrorState title="No pudimos cargar tus evidencias" onRetry={loadEvidence} />}
            {evidences && (
              <>
                {diary.entries.length > 0
                  ? <Diario entries={diary.entries} unit={unit} />
                  : <p className="m-0 max-w-[62ch] text-base text-gray-600">Aquí quedará una página por cada evidencia mensual, con sus fotos y la respuesta de nuestro equipo.</p>}
                {hasInitial && (
                  <div className={cx('grid gap-6 lg:grid-cols-12 lg:gap-10', diary.entries.length ? 'border-t border-gray-300 pt-8' : 'mt-8')}>
                    <div className="lg:col-span-4">
                      <h3 className="m-0 text-2xl font-semibold leading-tight text-gray-900">Antes de empezar</h3>
                      <p className="m-0 mt-3 text-base text-gray-600">Lo que subiste al crear el proyecto.</p>
                    </div>
                    <div className="lg:col-span-8"><Adjuntos {...diary.initial} of="al crear el proyecto" /></div>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        <section aria-labelledby="ficha-datos" className="grid gap-8 border-t border-gray-300 pt-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <h2 id="ficha-datos" className={H2}>Ficha del proyecto</h2>
            <p className="m-0 mt-3 max-w-[65ch] text-base leading-relaxed text-gray-700 [overflow-wrap:anywhere]">{project.description || 'Sin descripción.'}</p>
            <dl className="m-0 mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <Field label="Código">{project.code}</Field>
              {(project.impact_unit_type || project.impact_unit_spec) && (
                <Field label="Qué entregas">{[unit.many, project.impact_unit_spec].filter(Boolean).join(', ')}</Field>
              )}
              {project.provider_organization && <Field label="Organización proveedora">{project.provider_organization}</Field>}
              {project.certification && <Field label="Certificación">{project.certification}</Field>}
              <Field label="Creado">{fmtDate(project.created_at, 'long')}</Field>
              <Field label="Última actualización">{fmtDate(project.updated_at, 'long')}</Field>
              {Array.isArray(project.co_benefits) && project.co_benefits.length > 0 && (
                <Field label="Otros beneficios" className="sm:col-span-2">{project.co_benefits.join(', ')}</Field>
              )}
              {project.transparency_url && (
                <Field label="Página de transparencia" className="sm:col-span-2">
                  <a href={project.transparency_url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-gray-900 underline underline-offset-4 break-all">{project.transparency_url}</a>
                </Field>
              )}
            </dl>
          </div>
          {data.length > 0 && (
            <dl className="m-0 self-start divide-y divide-gray-200 border-y border-gray-200 lg:col-span-5">
              {data.map((d) => (
                <div key={d.label} className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-base text-gray-700">{d.label}</dt>
                  <dd className="m-0 flex-shrink-0 text-base font-semibold tabular-nums text-gray-900">{d.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      </div>

      <Dialog
        open={showDelete}
        title="¿Eliminar este proyecto?"
        onClose={() => setShowDelete(false)}
        busy={deleting}
        footer={
          <>
            <button type="button" className={btn.secondary} onClick={() => setShowDelete(false)} disabled={deleting}>
              Cancelar
            </button>
            <button type="button" className={btn.danger} onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Eliminando…' : 'Eliminar'}
            </button>
          </>
        }
      >
        <p className="m-0">
          Se eliminará <strong>{project.name}</strong>. Esta acción no se puede deshacer.
        </p>
      </Dialog>
    </div>
  );
};

export default ProjectDetail;
