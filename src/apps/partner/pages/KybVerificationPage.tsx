import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { KybEvaluation, KybHistoryResponse, KybStatusResponse } from '../../../types/kyb.types';
import { KYB_TIER_LABELS } from '../../../types/kyb.types';
import { getErrorMessage } from '../../../shared/utils/errorHandler';
import kybApi from '../services/kybApi';
import { usePolling } from '../hooks/usePolling';
import { usePartnerContext } from '../context/PartnerContext';
import PdfUploader from '../components/shared/PdfUploader';
import { Aviso, btn, cx, ErrorState, fmtDate, H2, HistorialEvaluaciones, inputCls, labelCls, PageHeader, ScoreRow, Skeleton } from '../ui';

type PageState = 'none' | 'processing' | 'ai_completed' | 'approved' | 'rejected' | 'error' | 'loading';

interface FormData {
  organizationName: string;
  rutTaxId: string;
  file: File | null;
}

const overallOf = (e: KybEvaluation) => e.overall_score ?? e.scores?.overall ?? 0;

const UploadForm: React.FC<{ onSubmit: (data: FormData) => Promise<void>; isSubmitting: boolean; initialOrgName?: string; isRetry?: boolean }> = ({
  onSubmit,
  isSubmitting,
  initialOrgName = '',
  isRetry,
}) => {
  const [formData, setFormData] = useState<FormData>({ organizationName: initialOrgName, rutTaxId: '', file: null });
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});

  useEffect(() => {
    if (initialOrgName) setFormData((p) => (p.organizationName ? p : { ...p, organizationName: initialOrgName }));
  }, [initialOrgName]);

  const validate = () => {
    const e: Partial<Record<keyof FormData, string>> = {};
    if (!formData.organizationName.trim()) e.organizationName = 'Escribe la razón social';
    if (!formData.rutTaxId.trim()) e.rutTaxId = 'Escribe el RUT de la empresa';
    else if (!/^[0-9]{7,8}-[0-9Kk]$/.test(formData.rutTaxId.trim())) e.rutTaxId = 'Formato no válido. Ej.: 76123456-7 (sin puntos)';
    if (!formData.file) e.file = 'Adjunta el dossier en PDF';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  return (
    <div className="grid items-start gap-10 lg:grid-cols-12">
      <section aria-labelledby="kyb-envio" className="lg:col-span-8">
        <h2 id="kyb-envio" className={cx(H2, 'mb-5')}>{isRetry ? 'Envía un dossier nuevo' : 'Envía el dossier de tu empresa'}</h2>
        <form
          noValidate
          onSubmit={async (ev) => {
            ev.preventDefault();
            if (validate()) await onSubmit(formData);
          }}
          className="space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="k-org" className={labelCls}>
                Razón social<span className="text-rose-700 ml-0.5" aria-hidden="true">*</span>
              </label>
              <input
                id="k-org"
                type="text"
                value={formData.organizationName}
                onChange={(e) => setFormData((p) => ({ ...p, organizationName: e.target.value }))}
                placeholder="Ej.: EcoForest Chile SpA"
                disabled={isSubmitting}
                aria-invalid={!!errors.organizationName || undefined}
                aria-describedby={errors.organizationName ? 'k-org-error' : undefined}
                className={cx(inputCls, errors.organizationName && 'border-rose-400')}
              />
              {errors.organizationName && <p id="k-org-error" className="m-0 mt-1.5 text-sm text-rose-700">{errors.organizationName}</p>}
            </div>
            <div>
              <label htmlFor="k-rut" className={labelCls}>
                RUT de la empresa<span className="text-rose-700 ml-0.5" aria-hidden="true">*</span>
              </label>
              <input
                id="k-rut"
                type="text"
                value={formData.rutTaxId}
                onChange={(e) => setFormData((p) => ({ ...p, rutTaxId: e.target.value }))}
                placeholder="76123456-7"
                disabled={isSubmitting}
                aria-invalid={!!errors.rutTaxId || undefined}
                aria-describedby="k-rut-ayuda"
                className={cx(inputCls, errors.rutTaxId && 'border-rose-400')}
              />
              {errors.rutTaxId ? (
                <p id="k-rut-ayuda" className="m-0 mt-1.5 text-sm text-rose-700">{errors.rutTaxId}</p>
              ) : (
                <p id="k-rut-ayuda" className="m-0 mt-1.5 text-sm text-gray-600">Sin puntos y con guion.</p>
              )}
            </div>
          </div>

          <div>
            <p className={cx(labelCls, 'm-0')}>
              Dossier empresarial (PDF)<span className="text-rose-700 ml-0.5" aria-hidden="true">*</span>
            </p>
            <PdfUploader
              onFileSelect={(file) => {
                setFormData((p) => ({ ...p, file }));
                setErrors((p) => ({ ...p, file: undefined }));
              }}
              disabled={isSubmitting}
              isUploading={isSubmitting}
            />
            {errors.file && <p role="alert" className="m-0 mt-1.5 text-sm text-rose-700">{errors.file}</p>}
          </div>

          <div className="pt-1">
            <button type="submit" disabled={isSubmitting} className={btn.primary}>
              {isSubmitting ? 'Enviando…' : 'Enviar para evaluación'}
            </button>
          </div>
        </form>
      </section>

      <aside className="lg:col-span-4">
        <h2 className={H2}>Qué debe incluir</h2>
        <ul className="m-0 mt-4 list-none divide-y divide-gray-200 border-y border-gray-200 p-0 text-base text-gray-900">
          {['Documentación legal', 'Solidez financiera', 'Capacidad técnica', 'Referencias comerciales'].map((t) => <li key={t} className="py-3">{t}</li>)}
        </ul>
        <p className="m-0 mt-4 text-base text-gray-600">
          Primero lo lee nuestra IA y después una persona del equipo toma la decisión. Suele tomar entre unas horas y un día.
        </p>
      </aside>
    </div>
  );
};

/** Resultado de la evaluación: nivel, puntaje general y cada dimensión con su comentario. */
const Resultado: React.FC<{ evaluation: KybEvaluation; showAi?: boolean }> = ({ evaluation, showAi }) => {
  const { scores, ai_insights: notes } = evaluation;
  const facts = [
    { label: 'Puntaje general', value: `${overallOf(evaluation)} de 100` },
    { label: 'Nivel', value: evaluation.partner_tier ? KYB_TIER_LABELS[evaluation.partner_tier] : 'Por definir' },
    ...(showAi ? [{ label: 'Recomendación automática', value: evaluation.ai_status === 'ai_approved' ? 'Aprobar' : 'Rechazar' }] : []),
  ];
  return (
    <section aria-labelledby="kyb-resultado" className="grid gap-8 lg:grid-cols-12 lg:gap-10">
      <div className="lg:col-span-4">
        <h2 id="kyb-resultado" className={H2}>Resultado de la evaluación</h2>
        <dl className="m-0 mt-4 divide-y divide-gray-200 border-y border-gray-200">
          {facts.map((f) => (
            <div key={f.label} className="flex items-baseline justify-between gap-4 py-3">
              <dt className="text-base text-gray-600">{f.label}</dt>
              <dd className="m-0 text-base font-semibold tabular-nums text-gray-900">{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      {scores && (
        <ul className="m-0 list-none divide-y divide-gray-200 border-y border-gray-200 p-0 lg:col-span-8">
          <ScoreRow label="Legal" score={scores.legal} notes={notes?.legal_notes} />
          <ScoreRow label="Financiero" score={scores.financial} notes={notes?.financial_notes} />
          <ScoreRow label="Técnico" score={scores.technical} notes={notes?.technical_notes} />
          <ScoreRow label="Referencias" score={scores.references} notes={notes?.references_notes} />
        </ul>
      )}
    </section>
  );
};

const History: React.FC<{ evaluations: KybHistoryResponse['evaluations'] }> = ({ evaluations }) => (
  <HistorialEvaluaciones
    items={evaluations.map((ev) => ({
      id: ev.id,
      date: ev.created_at,
      text: ev.document_name ?? 'Dossier',
      marca: ev.admin_decision === 'approved' ? 'listo' : ev.admin_decision === 'rejected' ? 'rechazo' : 'neutro',
      status: ev.admin_decision === 'approved' ? 'Aprobada' : ev.admin_decision === 'rejected' ? 'Rechazada' : 'Sin decisión',
      score: ev.overall_score,
    }))}
  />
);

/** Qué pasa y qué sigue, para el título de la página. */
const headerOf = (state: PageState, e: KybEvaluation | null): { title: string; text: string } => {
  switch (state) {
    case 'processing':
      return { title: 'Estamos evaluando tu dossier', text: `Lo recibimos${e?.created_at ? ` el ${fmtDate(e.created_at, 'long')}` : ''}. Suele tomar entre unas horas y un día. Esta página se actualiza sola.` };
    case 'ai_completed':
      return { title: 'Falta la decisión de nuestro equipo', text: 'La evaluación automática terminó y una persona revisará los resultados. No tienes que hacer nada.' };
    case 'approved':
      return { title: 'Tu empresa está verificada', text: `Puedes crear y publicar proyectos.${e?.admin_decided_at ? ` La verificamos el ${fmtDate(e.admin_decided_at, 'long')}.` : ''}` };
    case 'rejected':
      return { title: 'Rechazamos la verificación', text: 'Corrige la documentación y envía un dossier nuevo.' };
    case 'error':
      return { title: 'No pudimos evaluar tu dossier', text: 'Hubo un problema con la evaluación. Vuelve a enviar el documento; si se repite, escríbenos.' };
    default:
      return { title: 'Verifica tu empresa', text: 'Revisamos tu organización antes de que puedas crear proyectos. Necesitas un PDF con su documentación legal, financiera y técnica.' };
  }
};

const KybVerificationPage: React.FC = () => {
  const { refetch: refetchPartnerContext } = usePartnerContext();

  const [pageState, setPageState] = useState<PageState>('loading');
  const [summary, setSummary] = useState<KybEvaluation | null>(null);
  const [history, setHistory] = useState<KybHistoryResponse | null>(null);
  const [partnerName, setPartnerName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<KybEvaluation | null>(null);
  const [showUploadForm, setShowUploadForm] = useState(false);

  const determinePageState = useCallback((s: KybStatusResponse): PageState => {
    if (!s.has_evaluation || !s.latest_evaluation) return 'none';
    const e = s.latest_evaluation;
    if (e.admin_decision === 'approved') return 'approved';
    if (e.admin_decision === 'rejected') return 'rejected';
    if (e.ai_status === 'pending') return 'processing';
    if (e.ai_status === 'error') return 'error';
    if (e.ai_status === 'ai_approved' || e.ai_status === 'ai_rejected') return 'ai_completed';
    return 'none';
  }, []);

  const handleStatusUpdate = useCallback(
    (status: KybStatusResponse) => {
      setError(null);
      setSummary(status.latest_evaluation);
      setPartnerName(status.partner?.name ?? '');
      setPageState(determinePageState(status));
      // Avisar al PartnerLayout (doble candado de navegación) del cambio de
      // estado: cubre la subida inicial del dossier y la decisión del admin
      // detectada por polling, sin esperar al ciclo propio del PartnerContext.
      refetchPartnerContext();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [determinePageState],
  );

  // Consulta cada 30 s mientras la IA está procesando
  const { refetch } = usePolling<KybStatusResponse>(
    () => kybApi.getStatus(),
    (status) => status?.latest_evaluation?.ai_status === 'pending' && !status?.latest_evaluation?.admin_decision,
    30000,
    {
      onSuccess: handleStatusUpdate,
      onError: () => setError('No pudimos obtener el estado de la verificación.'),
    },
  );

  useEffect(() => {
    if (pageState === 'approved' || pageState === 'rejected') {
      kybApi.getHistory().then(setHistory).catch(() => setHistory(null));
    }
  }, [pageState]);

  // El estado llega sin puntajes, comentarios ni motivo; el detalle sí los trae.
  const detailId = ['ai_completed', 'approved', 'rejected'].includes(pageState) ? summary?.id : undefined;
  useEffect(() => {
    if (!detailId) return;
    let live = true;
    kybApi.getDetail(detailId).then((d) => { if (live) setDetail(d); }, () => {});
    return () => { live = false; };
  }, [detailId, summary?.admin_decision]);
  const evaluation = summary && detail?.id === summary.id ? { ...summary, ...detail } : summary;

  const handleSubmit = async (formData: FormData) => {
    if (!formData.file) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('file', formData.file);
      fd.append('organizationName', formData.organizationName);
      fd.append('rutTaxId', formData.rutTaxId);
      await kybApi.upload(fd);
      setShowUploadForm(false);
      setPageState('processing');
      await refetch();
    } catch (err) {
      setError(getErrorMessage(err, 'No pudimos enviar el dossier. Vuelve a intentarlo en unos momentos.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const showForm = pageState === 'none' || showUploadForm;
  const pastEvaluations = history?.evaluations ?? [];
  const head = headerOf(pageState, evaluation);
  const why = evaluation?.admin_reason;

  if (pageState === 'loading') {
    return error ? (
      <ErrorState title="No pudimos cargar tu verificación" onRetry={() => refetch()} />
    ) : (
      <div className="flex flex-col gap-6" aria-busy="true">
        <p className="sr-only" role="status">Cargando tu verificación</p>
        <Skeleton className="h-28 max-w-xl" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  const canResend = pageState === 'rejected' || pageState === 'error';
  return (
    <div>
      <PageHeader
        title={head.title}
        subtitle={head.text}
        actions={
          showUploadForm && pageState !== 'none' ? (
            <button type="button" className={btn.secondary} onClick={() => setShowUploadForm(false)}>Cancelar</button>
          ) : canResend ? (
            <button type="button" className={btn.primary} onClick={() => setShowUploadForm(true)}>Enviar un dossier nuevo</button>
          ) : pageState === 'approved' ? (
            <Link to="/partner/projects" className={btn.secondary}>Ver mis proyectos</Link>
          ) : undefined
        }
      />

      <div className="flex flex-col gap-12">
        {error && <Aviso alert marca="rechazo" title="Algo falló">{error}</Aviso>}
        {pageState === 'rejected' && why && <Aviso marca="rechazo" title="Por qué la rechazamos">{why}</Aviso>}

        {showForm ? (
          <UploadForm onSubmit={handleSubmit} isSubmitting={isSubmitting} initialOrgName={partnerName} isRetry={pageState !== 'none'} />
        ) : (
          <>
            {pageState === 'processing' && evaluation?.document_name && (
              <Aviso marca="pendiente" title="Dossier recibido">{evaluation.document_name}</Aviso>
            )}
            {(pageState === 'ai_completed' || pageState === 'approved') && evaluation && (
              <Resultado evaluation={evaluation} showAi={pageState === 'ai_completed'} />
            )}
            {(pageState === 'approved' || pageState === 'rejected') && pastEvaluations.length > 0 && <History evaluations={pastEvaluations} />}
          </>
        )}
      </div>
    </div>
  );
};

export default KybVerificationPage;
