import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaDownload } from 'react-icons/fa';
import { useAuth } from '../../../auth/context/AuthContext';
import { DemoModeNotice } from '../../../../shared/components/DemoModeBanner';
import { getMyCertificates, type B2BCertificate } from '../../services/certificatesService';
import { Badge, btn, ErrorState, fmtCLP, fmtDate, projectTypeLabel, Skeleton, type Tone } from '../../ui';
import { EmptyScene, plural, StickyTable, tab, tco2 } from '../viewKit';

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
  const { user } = useAuth();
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
        <EmptyScene
          image="certificados"
          title="Todavía no tienes certificados"
          text="Emitimos uno cuando aprobamos la transferencia de una orden de compensación."
        >
          <Link to={tab('proyectos')} className={btn.primary}>Ver proyectos</Link>
        </EmptyScene>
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
    ['Emitido', fmtDate(dateOf(latest), 'long')],
    ['Inversión', fmtCLP(latest.totalAmountClp)],
    // Los alcances internos (b2b_transfer) no le dicen nada a la empresa.
    ['Alcance', /^[a-z0-9_]+$/.test(latest.scope ?? '') ? '' : latest.scope],
  ].filter(([, v]) => v);

  return (
    <div className="flex flex-col gap-6">
      <DemoModeNotice />

      <article aria-labelledby="b2b-cert" className="certificado">
        <div className="certificado-hoja">
          <header>
            <h2 id="b2b-cert">Certificado de compensación</h2>
            <p>{latest.number}</p>
          </header>
          <div>
            {user?.companyName && <p className="text-xl font-semibold text-gray-900">{user.companyName}</p>}
            <p className="mt-1 text-base text-gray-700">{latest.status === 'revoked' ? 'Este certificado fue revocado. Registraba' : latest.status === 'draft' ? 'Certificado en preparación por' : 'compensó'}</p>
            <p className="certificado-cifra">{tco2(latest.tonsCompensated)}</p>
            {latest.project?.name && <p className="text-base text-gray-900">con {projectName(latest)}</p>}
            {place(latest) && <p className="mt-1 text-base text-gray-700">{place(latest)}</p>}
          </div>
          <dl>
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </article>
      <div className="flex flex-wrap items-center justify-center gap-4">
        {latest.pdfUrl ? (
          <a href={latest.pdfUrl} target="_blank" rel="noopener noreferrer" className={btn.primary}>
            <FaDownload aria-hidden="true" />
            Descargar PDF
          </a>
        ) : (
          <p className="m-0 text-base text-gray-700">{noPdf(latest)}</p>
        )}
      </div>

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
