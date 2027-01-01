import React, { useState } from 'react';
import type { ProjectEvidenceFile } from '../../../types/evidence.types';
import { periodOf, urlOf, type Archivos, type Entrada } from '../diario';
import { monthName } from '../resumen';
import type { UnitInfo } from '../ciclo';
import { cx, Estaca, fmtCLP, fmtDate, fmtInt, type Marca } from '../ui';

const DOC_LABEL: Record<string, string> = { technical_doc: 'Documento técnico', operational_doc: 'Documento operativo' };

const Foto: React.FC<{ file: ProjectEvidenceFile; label: string; big?: boolean }> = ({ file, label, big }) => {
  const [failed, setFailed] = useState(false);
  const src = big ? urlOf(file) : file.thumbnailUrl || urlOf(file);
  if (failed) {
    return <span className={cx('diario-foto grid place-items-center border border-dashed border-gray-400 p-3 text-center text-sm text-gray-600')}>No pudimos mostrar esta foto</span>;
  }
  return (
    <a href={urlOf(file)} target="_blank" rel="noopener noreferrer" aria-label={`${label}, abrir en otra pestaña`} className="diario-foto block">
      <img src={src} alt="" width={big ? 960 : 320} height={big ? 640 : 240} loading="lazy" decoding="async" onError={() => setFailed(true)} />
    </a>
  );
};

export const Fotos: React.FC<{ photos: ProjectEvidenceFile[]; of: string }> = ({ photos, of }) => (
  <div className="diario-fotos">
    {photos.map((f, i) => <Foto key={f.id} file={f} big={i === 0} label={`Foto ${i + 1} de ${photos.length}, ${of}`} />)}
  </div>
);

export const Documentos: React.FC<{ docs: ProjectEvidenceFile[] }> = ({ docs }) => (
  <ul className="m-0 list-none divide-y divide-gray-200 border-y border-gray-200 p-0">
    {docs.map((d) => (
      <li key={d.id}>
        <a href={urlOf(d)} target="_blank" rel="noopener noreferrer" className="block py-3 text-base text-gray-900 underline decoration-gray-400 underline-offset-4 hover:decoration-gray-900 [overflow-wrap:anywhere]">
          {d.fileName}
          <span className="ml-2 inline-block text-sm text-gray-600">{DOC_LABEL[d.fileType] ?? 'Documento'}</span>
        </a>
      </li>
    ))}
  </ul>
);

export const Adjuntos: React.FC<Archivos & { of: string }> = ({ photos, docs, of }) => (
  <div className="flex flex-col gap-4">
    {photos.length > 0 && <Fotos photos={photos} of={of} />}
    {docs.length > 0 && <Documentos docs={docs} />}
    {!photos.length && !docs.length && <p className="m-0 text-base text-gray-600">Este envío no tiene archivos.</p>}
  </div>
);

const STATUS: Record<string, { marca: Marca; text: string }> = {
  pending_approval: { marca: 'pendiente', text: 'En revisión' },
  approved: { marca: 'listo', text: 'Aprobada' },
  rejected: { marca: 'rechazo', text: 'Rechazada' },
};

/** Una página del diario: el mes, qué se entregó, en qué quedó y sus fotos. */
const Pagina: React.FC<{ entry: Entrada; unit: UnitInfo }> = ({ entry: { evidence: e, photos, docs }, unit }) => {
  const period = monthName(periodOf(e));
  const status = STATUS[e.status] ?? { marca: 'neutro' as Marca, text: e.status };
  const rows = [
    { label: 'Entregados, según tu reporte', value: e.unitsDelivered },
    { label: 'Verificados por nosotros', value: e.status === 'approved' ? e.unitsVerified : null },
    { label: 'Cupo que pediste', value: e.newStockRequested },
    { label: 'Cupo aprobado', value: e.status === 'approved' ? e.newStockApproved : null },
  ].filter((r) => r.value != null);
  return (
    <li className="grid gap-6 pb-8 not-first:border-t not-first:border-gray-300 not-first:pt-8 lg:grid-cols-12 lg:gap-10">
      <div className="lg:col-span-4">
        <h3 className="m-0 text-2xl font-semibold leading-tight text-gray-900 first-letter:uppercase">{period}</h3>
        <p className="m-0 mt-3 flex items-center gap-3 text-base text-gray-700">
          <Estaca marca={status.marca} className="flex-shrink-0" />
          <span>
            <strong className="block font-semibold text-gray-900">{status.text}{e.reviewedAt && e.status !== 'pending_approval' && ` el ${fmtDate(e.reviewedAt)}`}</strong>
            Enviada el {fmtDate(e.createdAt)}
          </span>
        </p>
        {e.adminNotes && (
          <p className="m-0 mt-4 text-base text-gray-900 [overflow-wrap:anywhere]">
            <strong className="block font-semibold">{e.status === 'rejected' ? 'Por qué la rechazamos' : 'Comentario de nuestro equipo'}</strong>
            {e.adminNotes}
          </p>
        )}
        {rows.length > 0 && (
          <dl className="m-0 mt-4 divide-y divide-gray-200 border-y border-gray-200">
            {rows.map((r) => (
              <div key={r.label} className="flex items-baseline justify-between gap-4 py-2">
                <dt className="text-sm text-gray-600">{r.label}</dt>
                <dd className="m-0 flex-shrink-0 text-base font-semibold tabular-nums text-gray-900">{fmtInt(r.value)} {r.value === 1 ? unit.one : unit.many}</dd>
              </div>
            ))}
            {e.payoutApproved && e.payoutAmount != null && (
              <div className="flex items-baseline justify-between gap-4 py-2">
                <dt className="text-sm text-gray-600">Monto aprobado</dt>
                <dd className="m-0 flex-shrink-0 text-base font-semibold tabular-nums text-gray-900">{fmtCLP(e.payoutAmount)}</dd>
              </div>
            )}
          </dl>
        )}
        {e.note && (
          <p className="m-0 mt-4 text-base text-gray-700 [overflow-wrap:anywhere]">
            <strong className="block font-semibold text-gray-900">Tu nota</strong>
            {e.note}
          </p>
        )}
      </div>
      <div className="lg:col-span-8"><Adjuntos photos={photos} docs={docs} of={period} /></div>
    </li>
  );
};

/** Diario de terreno: un envío por página, del más nuevo al más antiguo. */
const Diario: React.FC<{ entries: Entrada[]; unit: UnitInfo }> = ({ entries, unit }) => (
  <ol className="m-0 list-none p-0">
    {entries.map((entry) => <Pagina key={entry.evidence.id} entry={entry} unit={unit} />)}
  </ol>
);

export default Diario;
