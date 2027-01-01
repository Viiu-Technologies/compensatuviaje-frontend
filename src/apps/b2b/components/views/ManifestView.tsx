import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FaExclamationCircle } from 'react-icons/fa';
import { getBatchDetail, listBatches, type BatchStatus, type UploadBatch, type UploadBatchDetail, type UploadBatchResult } from '../../services/batchService';
import { Badge, btn, Card, cx, ErrorState, fmtDate, fmtInt, inputCls, labelCls, Skeleton, type Tone } from '../../ui';
import PlanillaMap from '../manifests/PlanillaMap';
import UploadPanel from '../manifests/UploadPanel';
import UploadResult, { RowErrors } from '../manifests/UploadResult';
import { useViewHeader } from '../../../../shared/components/panel/viewHeader';
import { useEmissionsReport } from '../summary/useEmissionsReport';
import { EmptyScene, ErrorNote, FilterChips, plural, SectionTitle, StickyTable, tco2 } from '../viewKit';

const MAX_DETAILS = 12;
const STATUS: Record<BatchStatus, { label: string; tone: Tone }> = {
  uploaded: { label: 'Subida', tone: 'info' },
  validating: { label: 'Validando', tone: 'info' },
  processing: { label: 'Procesando', tone: 'info' },
  done: { label: 'Procesada', tone: 'success' },
  failed: { label: 'Con errores', tone: 'danger' },
};
const undatedOf = (d?: UploadBatchDetail) => (d?.metrics as { rowsWithoutDate?: number } | null | undefined)?.rowsWithoutDate ?? 0;
const failedRows = (b: UploadBatch) => b.metrics?.rowsFailed ?? 0;

/** Una planilla con algo por corregir; las filas se abren a pedido. */
const ProblemRow: React.FC<{ batch: UploadBatch; detail?: UploadBatchDetail }> = ({ batch, detail }) => {
  const undated = undatedOf(detail);
  const errors = detail?.metrics?.errors ?? [];
  const facts = [
    batch.status === 'failed' && (batch.errorMessage || 'Ninguna de sus filas entró al cálculo.'),
    batch.status === 'done' && failedRows(batch) > 0 && `${plural(failedRows(batch), 'fila quedó', 'filas quedaron')} fuera del cálculo.`,
    undated > 0 && `${plural(undated, 'vuelo sin fecha, contado', 'vuelos sin fecha, contados')} en el mes de la subida.`,
  ].filter(Boolean);
  return (
    <li className="flex gap-3 py-4">
      <FaExclamationCircle className="mt-1 h-4 w-4 flex-shrink-0 text-amber-600" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <h3 className="m-0 text-base font-semibold text-gray-900 [overflow-wrap:anywhere]">{batch.filename}</h3>
        <p className="m-0 mt-1 text-sm text-gray-600">{facts.join(' ')}</p>
        {errors.length > 0 && (
          <details className="mt-1">
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-brand-700 underline underline-offset-4">Ver filas con error</summary>
            <RowErrors errors={errors} />
          </details>
        )}
      </div>
    </li>
  );
};

const ManifestView: React.FC<{ onNavigate?: (tab: string) => void }> = () => {
  const [batches, setBatches] = useState<UploadBatch[]>([]);
  const [details, setDetails] = useState<Record<string, UploadBatchDetail>>({});
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [result, setResult] = useState<UploadBatchResult | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [filter, setFilter] = useState('all');
  /** Planilla que se ve en el mapa; sin elegir, la última procesada. */
  const [mappedId, setMappedId] = useState<string | null>(null);
  const mapRef = useRef<HTMLHeadingElement>(null);
  const report = useEmissionsReport();
  const totalRef = useRef<HTMLDivElement>(null);
  const pickRef = useRef<HTMLButtonElement>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const list = (await listBatches())?.batches ?? [];
      setBatches(list);
      setLoading(false);
      const loaded = await Promise.allSettled(list.filter((b) => b.status === 'done').slice(0, MAX_DETAILS).map((b) => getBatchDetail(b.id)));
      setDetails(Object.fromEntries(loaded.flatMap((d) => (d.status === 'fulfilled' && d.value?.batch ? [[d.value.batch.id, d.value.batch]] : []))));
    } catch {
      setFailed(true);
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const done = batches.filter((b) => b.status === 'done');
  const tons = done.reduce((acc, b) => acc + (b.metrics?.totalTonsCO2e ?? 0), 0);
  const flights = done.reduce((acc, b) => acc + (b.metrics?.rowsSuccess ?? b.rowsCount ?? 0), 0);

  const header = useMemo(() => {
    if (done.length === 0) return null;
    const goUpload = () => {
      pickRef.current?.scrollIntoView({ block: 'center' });
      pickRef.current?.focus({ preventScroll: true });
    };
    return {
      condensed: {
        anchorRef: totalRef,
        summary: `${tco2(tons)} en ${plural(flights, 'vuelo', 'vuelos')}`,
        action: <button type="button" onClick={goUpload} className={cx(btn.primary, 'whitespace-nowrap')}>Subir planilla</button>,
      },
    };
  }, [done.length, tons, flights]);
  useViewHeader(header);

  const onUploaded = (r: UploadBatchResult) => {
    setResult(r);
    if (r.status === 'done') setMappedId(r.batchId);
    load();
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <p className="sr-only" role="status">Cargando tus planillas</p>
        <Skeleton className="h-72" />
        <Skeleton className="h-48" />
      </div>
    );
  }
  if (failed) return <ErrorState title="No pudimos cargar tus planillas" onRetry={() => { setLoading(true); load(); }} />;

  const mapped = done.find((b) => b.id === mappedId) ?? done[0];
  const showOnMap = (id: string) => {
    setMappedId(id);
    mapRef.current?.focus({ preventScroll: true });
    mapRef.current?.closest('section')?.scrollIntoView({ block: 'start' });
  };
  const problems = batches.filter((b) => b.id !== mapped?.id && (b.status === 'failed' || failedRows(b) > 0 || undatedOf(details[b.id]) > 0));
  const statuses = (Object.keys(STATUS) as BatchStatus[]).filter((s) => batches.some((b) => b.status === s));
  const visible = filter === 'all' ? batches : batches.filter((b) => b.status === filter);

  return (
    <div className="flex flex-col gap-8">
      {done.length === 0 ? (
        <EmptyScene
          image="manifiestos"
          title="Sube los vuelos de tu empresa"
          text="Con la planilla calculamos las emisiones de cada mes. Si no tienes una, completa nuestra plantilla."
        >
          <div className="w-full"><UploadPanel pickRef={pickRef} onUploaded={onUploaded} /></div>
        </EmptyScene>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          <Card className="p-5 sm:p-8 lg:col-span-7">
            <div ref={totalRef}>
              <h2 className="m-0 font-semibold leading-tight text-gray-900 tabular-nums">
                <span className="block font-display text-4xl sm:text-5xl">{tco2(tons)}</span>
                <span className="mt-1 block text-xl">en {plural(flights, 'vuelo', 'vuelos')}</span>
              </h2>
              <p className="m-0 mt-2 text-base text-gray-600">
                Suma de {plural(done.length, 'planilla procesada', 'planillas procesadas')}, con factores DEFRA 2025.
              </p>
            </div>
            <div className="mt-6 border-t border-gray-200 pt-6">
              <h3 className="m-0 text-base font-semibold text-gray-900">Informe de emisiones</h3>
              <div className="mt-4 grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
                <div>
                  <label htmlFor="m-from" className={labelCls}>Desde</label>
                  <input id="m-from" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label htmlFor="m-to" className={labelCls}>Hasta</label>
                  <input id="m-to" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={inputCls} />
                </div>
              </div>
              <p className="m-0 mt-2 text-sm text-gray-600">Sin fechas, incluye todos los vuelos.</p>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <button type="button" className={btn.primary} onClick={() => report.download('pdf', from, to)} disabled={report.busy !== null}>
                  {report.busy === 'pdf' ? 'Generando PDF' : 'Descargar resumen en PDF'}
                </button>
                <button type="button" className={btn.secondary} onClick={() => report.download('xlsx', from, to)} disabled={report.busy !== null}>
                  {report.busy === 'xlsx' ? 'Generando Excel' : 'Detalle en Excel'}
                </button>
              </div>
              {report.error && <ErrorNote className="mt-4">{report.error}</ErrorNote>}
              <p className="m-0 mt-4 text-sm text-gray-600">
                El Excel trae una fila por vuelo, con y sin forzamiento radiativo. Las planillas anteriores a noviembre de 2026 no guardaban ese detalle.
              </p>
            </div>
          </Card>
          <Card className="p-5 sm:p-8 lg:col-span-5">
            <h2 className="m-0 mb-4 text-xl font-semibold leading-snug text-gray-900">Agregar vuelos</h2>
            <UploadPanel pickRef={pickRef} onUploaded={onUploaded} />
            <p className="m-0 mt-2 text-sm text-gray-600">Sube solo vuelos nuevos: si repites una planilla, se suman dos veces.</p>
          </Card>
        </div>
      )}

      {result && <UploadResult key={result.batchId} result={result} />}

      {mapped && (
        <PlanillaMap batch={mapped} errors={details[mapped.id]?.metrics?.errors ?? []} undated={undatedOf(details[mapped.id])} headingRef={mapRef} />
      )}

      {problems.length > 0 && (
        <section aria-labelledby="m-fix" className="grid gap-5 lg:grid-cols-[16rem_1fr] lg:gap-10">
          <SectionTitle id="m-fix">Otras planillas por corregir</SectionTitle>
          <div>
            <ul className="m-0 list-none divide-y divide-gray-200 border-y border-gray-200 p-0">
              {problems.map((b) => <ProblemRow key={b.id} batch={b} detail={details[b.id]} />)}
            </ul>
            {problems.some((b) => failedRows(b) > 0) && (
              <p className="m-0 mt-3 max-w-[65ch] text-sm text-gray-600">Corrige solo las filas con error y súbelas en un archivo aparte.</p>
            )}
          </div>
        </section>
      )}

      {batches.length > 0 && (
        <StickyTable
          title="Historial de planillas"
          text={plural(batches.length, 'planilla', 'planillas')}
          tools={statuses.length > 1 && (
            <FilterChips
              label="Filtrar por estado"
              value={filter}
              onChange={setFilter}
              options={[{ id: 'all', label: 'Todas' }, ...statuses.map((s) => ({ id: s, label: STATUS[s].label }))]}
            />
          )}
        >
          <table className="ctv-table">
            <thead>
              <tr>
                <th scope="col">Archivo</th>
                <th scope="col">Subida</th>
                <th scope="col" className="ctv-num">Filas</th>
                <th scope="col" className="ctv-num">Con error</th>
                <th scope="col" className="ctv-num">Emisiones</th>
                <th scope="col">Estado</th>
                <th scope="col"><span className="sr-only">Mapa</span></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((b) => {
                const st = STATUS[b.status] ?? { label: b.status, tone: 'neutral' as Tone };
                return (
                  <tr key={b.id} className="ctv-move" style={{ '--ctv-name': `b2b-planilla-${b.id}` } as React.CSSProperties}>
                    <td className="ctv-title font-semibold text-gray-900 [overflow-wrap:anywhere]">{b.filename}</td>
                    <td data-label="Subida" className="sm:whitespace-nowrap">{fmtDate(b.createdAt)}</td>
                    <td data-label="Filas" className="ctv-num">{b.rowsCount != null ? fmtInt(b.rowsCount) : 'Sin dato'}</td>
                    <td data-label="Con error" className="ctv-num">{b.metrics ? fmtInt(failedRows(b)) : 'Sin dato'}</td>
                    <td data-label="Emisiones" className="ctv-num font-semibold text-gray-900">{b.metrics?.totalTonsCO2e != null ? tco2(b.metrics.totalTonsCO2e) : 'Sin dato'}</td>
                    <td data-label="Estado"><Badge tone={st.tone}>{st.label}</Badge></td>
                    <td className="sm:text-right">
                      {b.status === 'done' && (
                        <button type="button" aria-pressed={b.id === mapped?.id} onClick={() => showOnMap(b.id)} className={cx(btn.ghost, '!px-0 whitespace-nowrap underline')}>
                          Ver en el mapa<span className="sr-only">: {b.filename}</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </StickyTable>
      )}
    </div>
  );
};

export default ManifestView;
