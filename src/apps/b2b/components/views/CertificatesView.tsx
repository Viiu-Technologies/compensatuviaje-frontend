import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaCertificate, FaDownload } from 'react-icons/fa';
import { DemoModeNotice } from '../../../../shared/components/DemoModeBanner';
import { getMyCertificates, type B2BCertificate } from '../../services/certificatesService';
import { Badge, btn, Card, cx, EmptyState, ErrorState, fmtCLP, fmtDate, projectTypeLabel, Skeleton, type Tone } from '../../ui';
import { plural, StickyTable, tab, tco2 } from '../viewKit';

const STATUS: Record<B2BCertificate['status'], { label: string; tone: Tone }> = {
  issued: { label: 'Emitido', tone: 'success' },
  draft: { label: 'En preparación', tone: 'warning' },
  revoked: { label: 'Revocado', tone: 'danger' },
};
const dateOf = (c: B2BCertificate) => c.issuedAt || c.createdAt;
const place = (c: B2BCertificate) => [c.project?.type && projectTypeLabel(c.project.type), c.project?.country].filter(Boolean).join(', ');
const projectName = (c: B2BCertificate) => {
  if (!c.project?.name) return 'Proyecto sin nombre';
  const more = (c.projects?.length ?? 0) - 1;
  return `${c.project.name}${more > 0 ? ` y ${plural(more, 'proyecto más', 'proyectos más')}` : ''}`;
};
const noPdf = (c: B2BCertificate) => (c.status === 'revoked' ? 'Sin PDF' : 'Estamos generando el PDF');

const CertificatesView: React.FC<{ onNavigate?: (tab: string) => void }> = () => {
  const [certificates, setCertificates] = useState<B2BCertificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      setCertificates((await getMyCertificates()).certificates);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <p className="sr-only" role="status">Cargando tus certificados</p>
        <Skeleton className="h-72" />
        <Skeleton className="h-40" />
      </div>
    );
  }
  if (failed) return <ErrorState title="No pudimos cargar tus certificados" onRetry={load} />;
  if (certificates.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <DemoModeNotice />
        <Card>
          <EmptyState
            icon={FaCertificate}
            image="/images/realistic_eco_seedling.webp"
            title="Todavía no tienes certificados"
            text="Emitimos uno cuando aprobamos la transferencia de una orden de compensación."
            action={<Link to={tab('proyectos')} className={btn.primary}>Ver proyectos</Link>}
          />
        </Card>
      </div>
    );
  }

  const byDate = [...certificates].sort((a, b) => dateOf(b).localeCompare(dateOf(a)));
  const latest = byDate.find((c) => c.status === 'issued') ?? byDate[0];
  const rest = byDate.filter((c) => c !== latest);
  const valid = certificates.filter((c) => c.status !== 'revoked');
  const tons = valid.reduce((acc, c) => acc + (Number(c.tonsCompensated) || 0), 0);
  const invested = valid.reduce((acc, c) => acc + (Number(c.totalAmountClp) || 0), 0);
  const facts = [
    ['Número', latest.number],
    ['Emitido', fmtDate(dateOf(latest), 'long')],
    ['Inversión', fmtCLP(latest.totalAmountClp)],
    // Los alcances internos (b2b_transfer) no le dicen nada a la empresa.
    ['Alcance', /^[a-z0-9_]+$/.test(latest.scope ?? '') ? '' : latest.scope],
  ].filter(([, v]) => v);

  return (
    <div className="flex flex-col gap-6">
      <DemoModeNotice />

      <section aria-labelledby="b2b-cert" className="grid overflow-hidden rounded-xl border border-gray-200 bg-white lg:grid-cols-[1.2fr_1fr]">
        <div className="bg-brand-900 p-5 text-white sm:p-8">
          <h2 id="b2b-cert" className="m-0 text-base font-medium text-white">
            {latest.status === 'issued' ? 'Tu último certificado' : STATUS[latest.status]?.label ?? 'Certificado'}
          </h2>
          <p className="m-0 mt-3 font-display text-4xl font-semibold leading-tight text-white tabular-nums sm:text-5xl">{tco2(latest.tonsCompensated)}</p>
          <p className="m-0 mt-2 text-base text-white">compensadas{latest.project?.name ? ` con ${projectName(latest)}` : ''}</p>
          {place(latest) && <p className="m-0 mt-1 text-sm text-white">{place(latest)}</p>}
          {latest.pdfUrl ? (
            <a
              href={latest.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cx(btn.primary, 'mt-6 w-full !border-white !bg-white !text-brand-900 hover:!bg-gray-100 focus-visible:!outline-white sm:w-auto')}
            >
              <FaDownload aria-hidden="true" />
              Descargar PDF
            </a>
          ) : (
            <p className="m-0 mt-6 text-sm text-white">{noPdf(latest)}</p>
          )}
        </div>
        <dl className="m-0 flex flex-col justify-center divide-y divide-gray-200 px-5 py-2 sm:px-8">
          {facts.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 py-3.5 text-sm">
              <dt className="text-gray-600">{label}</dt>
              <dd className="m-0 text-right font-medium text-gray-900 tabular-nums [overflow-wrap:anywhere]">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {rest.length > 0 && (
        <StickyTable
          title="Certificados anteriores"
          text={`En total, ${plural(valid.length, 'certificado', 'certificados')}: ${tco2(tons)} por ${fmtCLP(invested)}`}
        >
          <table className="ctv-table">
            <thead>
              <tr>
                <th scope="col">Número</th>
                <th scope="col">Proyecto</th>
                <th scope="col">Emitido</th>
                <th scope="col" className="ctv-num">Compensado</th>
                <th scope="col" className="ctv-num">Inversión</th>
                <th scope="col">Estado</th>
                <th scope="col"><span className="sr-only">Archivo</span></th>
              </tr>
            </thead>
            <tbody>
              {rest.map((c) => {
                const st = STATUS[c.status] ?? { label: c.status, tone: 'neutral' as Tone };
                return (
                  <tr key={c.id}>
                    <td className="ctv-title font-semibold text-gray-900 tabular-nums">{c.number}</td>
                    <td data-label="Proyecto">{projectName(c)}</td>
                    <td data-label="Emitido" className="sm:whitespace-nowrap">{fmtDate(dateOf(c))}</td>
                    <td data-label="Compensado" className="ctv-num font-semibold text-gray-900">{tco2(c.tonsCompensated)}</td>
                    <td data-label="Inversión" className="ctv-num">{fmtCLP(c.totalAmountClp)}</td>
                    <td data-label="Estado"><Badge tone={st.tone}>{st.label}</Badge></td>
                    <td className="sm:text-right">
                      {c.pdfUrl ? (
                        <a href={c.pdfUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-700 underline underline-offset-4">
                          Descargar PDF<span className="sr-only"> {c.number}</span>
                        </a>
                      ) : (
                        <span className="text-sm text-gray-600">{noPdf(c)}</span>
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

export default CertificatesView;
