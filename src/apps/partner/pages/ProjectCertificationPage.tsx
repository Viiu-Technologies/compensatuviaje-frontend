import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { CertHistoryResponse, CertificationEvaluation, CertScoreDetails, CertStatusResponse } from '../../../types/certification.types';
import { certLevelLabel, SCORE_LABELS } from '../../../types/certification.types';
import { usePolling } from '../hooks/usePolling';
import certificationApi from '../services/certificationApi';
import { Aviso, btn, ErrorState, fmtDate, H2, HistorialEvaluaciones, PageHeader, Plegable, ScoreRow, Skeleton } from '../ui';

type PageState = 'none' | 'processing' | 'ai_completed' | 'certified' | 'rejected' | 'error' | 'loading';

const STANDARD_LABELS: Record<string, string> = { iso14001: 'ISO 14001', ghg_protocol: 'GHG Protocol' };

const documentType = (type: string) => (type === 'technical_assessment' ? 'Documento técnico' : type);

/**
 * Markdown mínimo (títulos, negrita, cursiva). Se escapa el HTML antes de
 * convertir: el reporte viene de la IA y antes se insertaba tal cual.
 */
const renderBasicMarkdown = (md: string): string =>
  md
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/^### (.*)$/gim, '<h4 class="text-sm font-semibold text-gray-900 mt-4 mb-1">$1</h4>')
    .replace(/^## (.*)$/gim, '<h3 class="text-base font-semibold text-gray-900 mt-5 mb-1.5">$1</h3>')
    .replace(/^# (.*)$/gim, '<h2 class="text-lg font-bold text-gray-900 mt-5 mb-2">$1</h2>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br />');

const confidence = (v: number | null | undefined) => (v == null ? null : Math.round(v > 0 && v <= 1 ? v * 100 : v));

const Resultado: React.FC<{ evaluation: CertificationEvaluation; showAi?: boolean }> = ({ evaluation, showAi }) => {
  const scores = evaluation.details as CertScoreDetails | null;
  const standards = Object.keys(STANDARD_LABELS).filter((k) => evaluation.compliance?.[k] === true).map((k) => STANDARD_LABELS[k]);
  const sure = confidence(evaluation.confidence_score);
  const facts = [
    { label: 'Puntaje final', value: `${evaluation.final_score ?? 0} de 100` },
    { label: showAi ? 'Nivel propuesto' : 'Nivel', value: certLevelLabel(evaluation.level) },
    ...(sure != null ? [{ label: 'Confianza de la evaluación automática', value: `${sure} %` }] : []),
    ...(evaluation.project_type_detected ? [{ label: 'Tipo de proyecto detectado', value: evaluation.project_type_detected }] : []),
    ...(evaluation.certification_type ? [{ label: 'Tipo de documento', value: documentType(evaluation.certification_type) }] : []),
    ...(standards.length ? [{ label: 'Estándares que cumple', value: standards.join(', ') }] : []),
  ];
  return (
    <section aria-labelledby="cert-resultado" className="grid gap-8 lg:grid-cols-12 lg:gap-10">
      <div className={scores ? 'lg:col-span-5' : 'lg:col-span-7'}>
        <h2 id="cert-resultado" className={H2}>Resultado de la evaluación</h2>
        <dl className="m-0 mt-4 divide-y divide-gray-200 border-y border-gray-200">
          {facts.map((f) => (
            <div key={f.label} className="flex items-baseline justify-between gap-4 py-3">
              <dt className="text-base text-gray-600">{f.label}</dt>
              <dd className="m-0 min-w-0 text-right text-base font-semibold tabular-nums text-gray-900 [overflow-wrap:anywhere]">{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      {scores && (
        <ul className="m-0 list-none divide-y divide-gray-200 border-y border-gray-200 p-0 lg:col-span-7">
          {(['scoreB', 'scoreD', 'scoreE'] as const).map((k) => <ScoreRow key={k} label={SCORE_LABELS[k].label} score={scores[k]} notes={SCORE_LABELS[k].description} />)}
        </ul>
      )}
    </section>
  );
};

const headerOf = (state: PageState, e: CertificationEvaluation | null): { title: string; text: string } => {
  switch (state) {
    case 'processing':
      return { title: 'Estamos evaluando el documento', text: 'Suele tomar entre 5 y 15 minutos. Esta página se actualiza sola.' };
    case 'ai_completed':
      return { title: 'Falta la decisión de nuestro equipo', text: 'La evaluación automática terminó y una persona revisará los resultados. No tienes que hacer nada.' };
    case 'certified':
      return { title: 'Proyecto certificado', text: `Puede recibir compensaciones.${e?.admin_decided_at ? ` Lo certificamos el ${fmtDate(e.admin_decided_at, 'long')}.` : ''}` };
    case 'rejected':
      return { title: 'Rechazamos la certificación', text: 'Escríbenos si necesitas más información sobre la decisión.' };
    case 'error':
      return { title: 'No pudimos evaluar el documento', text: 'Hubo un problema con la evaluación. Escríbenos si se repite.' };
    default:
      return { title: 'Este proyecto aún no tiene evaluación', text: 'Empieza sola cuando subes el documento técnico al crear el proyecto.' };
  }
};

/** Evaluación del documento técnico de un proyecto. Solo lectura: se envía sola al crearlo. */
const ProjectCertificationPage: React.FC = () => {
  const { id: projectId } = useParams<{ id: string }>();
  const [pageState, setPageState] = useState<PageState>('loading');
  const [evaluation, setEvaluation] = useState<CertificationEvaluation | null>(null);
  const [history, setHistory] = useState<CertHistoryResponse | null>(null);
  const [projectName, setProjectName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const determinePageState = useCallback((s: CertStatusResponse): PageState => {
    if (!s.has_evaluation || !s.latest_evaluation) return 'none';
    const e = s.latest_evaluation;
    if (e.admin_decision === 'approved') return 'certified';
    if (e.admin_decision === 'rejected') return 'rejected';
    if (e.status === 'pending') return 'processing';
    if (e.status === 'error') return 'error';
    if (e.status === 'ai_approved' || e.status === 'ai_rejected') return 'ai_completed';
    return 'none';
  }, []);

  const handleStatusUpdate = useCallback(
    (status: CertStatusResponse) => {
      setError(null);
      setEvaluation(status.latest_evaluation);
      setProjectName(status.project?.name ?? '');
      setPageState(determinePageState(status));
    },
    [determinePageState],
  );

  const { refetch } = usePolling<CertStatusResponse>(
    () => certificationApi.getStatus(projectId!),
    (status) => status?.latest_evaluation?.status === 'pending' && !status?.latest_evaluation?.admin_decision,
    30000,
    {
      enabled: !!projectId,
      onSuccess: handleStatusUpdate,
      onError: () => setError('No pudimos obtener el estado de la evaluación.'),
    },
  );

  useEffect(() => {
    if ((pageState === 'certified' || pageState === 'rejected') && projectId) {
      certificationApi.getHistory(projectId).then(setHistory).catch(() => setHistory(null));
    }
  }, [pageState, projectId]);

  // El estado no trae los puntajes ni el informe.
  const detailId = pageState === 'certified' || pageState === 'ai_completed' ? evaluation?.id : undefined;
  useEffect(() => {
    if (!detailId) return;
    let current = true;
    certificationApi.getDetail(detailId).then(
      (detail) => current && setEvaluation((e) => (e?.id === detail.id ? { ...e, ...detail } : e)),
      () => current && setError('No pudimos cargar los puntajes ni el informe. Vuelve a cargar la página.'),
    );
    return () => { current = false; };
  }, [detailId]);

  const back = { to: projectId ? `/partner/projects/${projectId}` : '/partner/projects', label: 'Volver al proyecto' };

  if (!projectId) {
    return <PageHeader title="Falta elegir un proyecto" actions={<Link to="/partner/projects" className={btn.secondary}>Ver mis proyectos</Link>} />;
  }

  if (pageState === 'loading') {
    return error ? (
      <>
        <PageHeader back={back} title="Evaluación del proyecto" />
        <ErrorState title="No pudimos cargar la evaluación" onRetry={() => refetch()} />
      </>
    ) : (
      <div className="flex flex-col gap-6" aria-busy="true">
        <p className="sr-only" role="status">Cargando la evaluación</p>
        <Skeleton className="h-28 max-w-xl" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  const head = headerOf(pageState, evaluation);
  const pastEvaluations = history?.evaluations ?? [];
  const decided = pageState === 'certified' || pageState === 'rejected';

  return (
    <div>
      <PageHeader back={back} meta={projectName ? <span>{projectName}</span> : undefined} title={head.title} subtitle={head.text} />
      <div className="flex flex-col gap-12">
        {error && <Aviso alert marca="rechazo" title="Algo falló">{error}</Aviso>}
        {pageState === 'rejected' && evaluation?.admin_reason && <Aviso marca="rechazo" title="Por qué la rechazamos">{evaluation.admin_reason}</Aviso>}
        {pageState === 'processing' && evaluation?.document_name && (
          <Aviso marca="pendiente" title="Documento recibido">
            {evaluation.document_name}{evaluation.created_at && `, enviado el ${fmtDate(evaluation.created_at)}`}
          </Aviso>
        )}
        {(pageState === 'ai_completed' || pageState === 'certified') && evaluation && (
          <>
            <Resultado evaluation={evaluation} showAi={pageState === 'ai_completed'} />
            {evaluation.report_markdown && (
              <Plegable title="Informe completo de la evaluación">
                <div className="max-w-[75ch] text-base leading-relaxed text-gray-700" dangerouslySetInnerHTML={{ __html: renderBasicMarkdown(evaluation.report_markdown) }} />
              </Plegable>
            )}
          </>
        )}
        {decided && pastEvaluations.length > 0 && (
          <HistorialEvaluaciones
            items={pastEvaluations.map((ev) => ({
              id: ev.id,
              date: ev.created_at,
              text: [ev.document_name, ev.certification_type && documentType(ev.certification_type)].filter(Boolean).join(', '),
              marca: ev.admin_decision === 'approved' ? 'listo' : ev.admin_decision === 'rejected' ? 'rechazo' : 'neutro',
              status: ev.admin_decision === 'approved' ? (ev.level ? certLevelLabel(ev.level) : 'Aprobada') : ev.admin_decision === 'rejected' ? 'Rechazada' : 'Sin decisión',
              score: ev.final_score,
            }))}
          />
        )}
      </div>
    </div>
  );
};

export default ProjectCertificationPage;
