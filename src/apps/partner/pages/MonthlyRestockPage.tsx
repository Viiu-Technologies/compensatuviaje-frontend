import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import FileUploader from '../../../shared/components/FileUploader';
import type { ProjectEvidence } from '../../../types/evidence.types';
import type { EsgProject } from '../../../types/partner.types';
import { ACCEPTS_EVIDENCE, cycleOf, unitInfo } from '../ciclo';
import Diario from '../components/Diario';
import { diaryOf } from '../diario';
import { nextStepOf } from '../resumen';
import { getProjectEvidence, submitMonthlyEvidence } from '../services/evidenceApi';
import { getProjectById } from '../services/partnerApi';
import { Aviso, btn, ErrorState, fmtDate, fmtInt, H2, inputCls, labelCls, PageHeader, Skeleton } from '../ui';

const isMissing = (err: unknown) => {
  const e = err as { status?: number; response?: { status?: number } } | null;
  return (e?.response?.status ?? e?.status) === 404;
};

const Required = () => <span className="ml-0.5 text-rose-700" aria-hidden="true">*</span>;

/** Evidencia del mes: qué subir, hasta cuándo y qué se abre al aprobarla. */
const MonthlyRestockPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  const [project, setProject] = useState<EsgProject | null>(null);
  const [history, setHistory] = useState<ProjectEvidence[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [unitsDelivered, setUnitsDelivered] = useState<number | ''>('');
  const [newStockRequested, setNewStockRequested] = useState<number | ''>('');
  const [note, setNote] = useState('');
  const [files, setFiles] = useState<File[]>([]);

  const loadData = async () => {
    try {
      setLoading(true);
      setLoadFailed(false);
      const [projRes, evRes] = await Promise.all([getProjectById(id!), getProjectEvidence(id!)]);
      setProject(projRes);
      if (evRes?.success) setHistory(evRes.data?.evidences ?? []);
    } catch (err) {
      if (isMissing(err)) setProject(null);
      else setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitsDelivered || !newStockRequested || files.length === 0) {
      setError('Completa las unidades entregadas, el cupo que pides y sube al menos un archivo de evidencia.');
      return;
    }
    try {
      setSubmitting(true);
      setError(null);
      await submitMonthlyEvidence(
        id!,
        { unitsDelivered: Number(unitsDelivered), newStockRequested: Number(newStockRequested), note },
        files,
      );
      toast.success('Evidencia enviada. Queda en revisión.');
      setUnitsDelivered('');
      setNewStockRequested('');
      setNote('');
      setFiles([]);
      await loadData();
    } catch (err: any) {
      setError(
        err?.code === 'ECONNABORTED'
          ? 'El envío tardó demasiado. Revisa tu conexión o prueba con archivos más livianos.'
          : err?.response?.data?.message || 'No pudimos enviar la evidencia. Inténtalo de nuevo.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const back = { to: `/partner/projects/${id}`, label: 'Volver al proyecto' };

  if (loading) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <p className="sr-only" role="status">Cargando la evidencia del proyecto</p>
        <Skeleton className="h-24 max-w-xl" />
        <Skeleton className="h-28" />
        <Skeleton className="h-96" />
      </div>
    );
  }
  if (loadFailed) {
    return (
      <>
        <PageHeader back={back} title="Evidencia del mes" />
        <ErrorState title="No pudimos cargar la evidencia" onRetry={loadData} />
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
  const cycle = cycleOf(project, history);
  const accepts = ACCEPTS_EVIDENCE.includes(cycle.stage);
  const step = nextStepOf({ project, cycle, evidences: history });
  const { entries } = diaryOf(history);
  const sold = cycle.soldThisMonth;
  const free = Math.max(0, (project.capacity_total ?? 0) - (project.capacity_sold ?? 0));
  const ends = project.stock_period_end;
  const ended = !!ends && new Date(ends).getTime() < Date.now();

  const facts = [
    {
      q: 'Qué subir',
      a: sold > 0 ? `Fotos de la entrega de ${fmtInt(sold)} ${sold === 1 ? unit.one : unit.many}, lo vendido del cupo vigente.` : cycle.stage === 'corregir' ? 'Fotos nuevas que resuelvan el motivo del rechazo.' : 'Fotos de lo que entregaste este mes.',
    },
    {
      q: 'Hasta cuándo',
      a: project.status === 'paused' ? 'No hay plazo, pero el proyecto sigue en pausa hasta que aprobemos la corrección.' : ends ? `El cupo vigente ${ended ? 'terminó' : 'termina'} el ${fmtDate(ends, 'long')}.` : 'Este proyecto no tiene un cupo con fecha de término.',
    },
    { q: 'Qué se abre', a: 'Un cupo nuevo para vender por 30 días, desde que aprobamos tu evidencia.' },
  ];

  return (
    <div>
      <PageHeader back={back} title={accepts || cycle.stage === 'revision' ? step.title : `${project.name} no recibe evidencia ahora`} subtitle={step.text} />

      {accepts && (
        <>
          <dl className="m-0 mb-10 grid divide-gray-200 border-y border-gray-200 max-md:divide-y md:grid-cols-3 md:gap-8">
            {facts.map((f) => (
              <div key={f.q} className="py-4">
                <dt className="text-base font-semibold text-gray-900">{f.q}</dt>
                <dd className="m-0 mt-1 text-base text-gray-600">{f.a}</dd>
              </div>
            ))}
          </dl>

          <form onSubmit={handleSubmit} noValidate aria-label="Evidencia del mes" className="max-w-3xl space-y-7">
            {error && <Aviso alert marca="rechazo" title="Falta algo para enviarla">{error}</Aviso>}

            <div>
              <FileUploader
                label="Fotos de lo entregado"
                description="Al menos una foto. También puedes sumar guías de despacho o reportes en PDF."
                accept="image/*,application/pdf"
                maxFiles={10}
                required
                files={files}
                onFilesChange={setFiles}
              />
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="r-units" className={labelCls}>Cuánto entregaste, en {unit.many}<Required /></label>
                <input
                  id="r-units"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  required
                  aria-describedby="r-units-ayuda"
                  value={unitsDelivered}
                  onChange={(e) => setUnitsDelivered(e.target.value ? Number(e.target.value) : '')}
                  className={inputCls}
                />
                <p id="r-units-ayuda" className="m-0 mt-1.5 text-sm text-gray-600">{sold > 0 ? `Del cupo vigente se vendieron ${fmtInt(sold)}.` : 'Nuestro equipo lo compara con las fotos.'}</p>
              </div>
              <div>
                <label htmlFor="r-stock" className={labelCls}>Cupo que pides para el próximo mes<Required /></label>
                <input
                  id="r-stock"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  required
                  aria-describedby="r-stock-ayuda"
                  value={newStockRequested}
                  onChange={(e) => setNewStockRequested(e.target.value ? Number(e.target.value) : '')}
                  className={inputCls}
                />
                <p id="r-stock-ayuda" className="m-0 mt-1.5 text-sm text-gray-600">
                  {project.capacity_total ? `Al proyecto le quedan ${fmtInt(free)} ${free === 1 ? unit.one : unit.many} libres.` : 'Es lo que podrás vender.'}
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="r-note" className={labelCls}>Nota para nuestro equipo (opcional)</label>
              <textarea
                id="r-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Dónde se hizo la entrega, qué se ve en las fotos…"
                className={inputCls}
              />
            </div>

            <button type="submit" disabled={submitting} className={`${btn.primary} max-sm:w-full`}>
              {submitting ? 'Enviando…' : 'Enviar evidencia'}
            </button>
          </form>
        </>
      )}

      <section aria-labelledby="ev-diario" className="mt-14">
        <h2 id="ev-diario" className={H2}>{entries.length ? 'Lo que has enviado' : 'Todavía no has enviado evidencia mensual'}</h2>
        {entries.length > 0 && <div className="mt-6"><Diario entries={entries} unit={unit} /></div>}
      </section>
    </div>
  );
};

export default MonthlyRestockPage;
