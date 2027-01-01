import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FaCertificate, FaDownload, FaShare, FaCheckCircle, FaCubes, FaClock, FaPlane } from 'react-icons/fa';
import B2CLayout from '../components/B2CLayout';
import Reveal from '../../../shared/components/panel/Reveal';
import b2cApi, { type B2CCertificate } from '../services/b2cApi';
import { MintNFTModal } from '../../../shared/components/blockchain';
import { downloadCertificatePDF } from '../utils/CertificatePDF';
import { getErrorMessage } from '../../../shared/utils/errorHandler';
import { toast } from 'sonner';
import {
  Badge, Card, Dialog, EmptyState, ErrorState, Skeleton, btn, cx, fmtDate, fmtInt, fmtNum, unitFor
} from '../ui';

/**
 * Certificados de compensación del usuario.
 *
 * co2Compensated llega en toneladas (tonsCompensated del certificado).
 * Antes cada tarjeta mostraba "Árboles plantados" y "Litros de agua"
 * calculados aquí (×50 y ×5.000): no eran árboles plantados y no hay una
 * relación entre CO₂ y agua que respalde la cifra. Ahora se muestran las
 * unidades que el certificado realmente financió (unitsFinanced) y la
 * equivalencia en árboles se rotula como tal.
 *
 * La equivalencia en árboles la calcula el backend (una sola regla para toda
 * la plataforma); aquí solo se muestra.
 */

const statusBadge = (status: string) =>
  status === 'verified' || status === 'issued' ? (
    <Badge tone="success" icon={FaCheckCircle}>Emitido</Badge>
  ) : status === 'pending' ? (
    <Badge tone="warning" icon={FaClock}>En proceso</Badge>
  ) : (
    <Badge tone="neutral">{status}</Badge>
  );

const unitsText = (cert: B2CCertificate) =>
  cert.unitsFinanced ? `Financió ${fmtInt(cert.unitsFinanced)} ${unitFor(cert.unitsFinanced, cert.impactUnit || 'unidades de impacto')}` : null;

const B2CCertificatesPage: React.FC = () => {
  const [certificates, setCertificates] = useState<B2CCertificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [selected, setSelected] = useState<B2CCertificate | null>(null);
  const [mintCert, setMintCert] = useState<B2CCertificate | null>(null);

  useEffect(() => {
    const fetchCertificates = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await b2cApi.getCertificates();
        setCertificates(data.certificates || []);
      } catch (err: any) {
        console.error('Error fetching certificates:', err);
        setError(getErrorMessage(err, 'No pudimos cargar tus certificados. Vuelve a intentarlo en unos momentos.'));
      } finally {
        setLoading(false);
      }
    };
    fetchCertificates();
  }, [reloadKey]);

  const totalTons = certificates.reduce((sum, cert) => sum + cert.co2Compensated, 0);
  const totalTrees = certificates.reduce((sum, cert) => sum + (cert.equivalencies?.trees ?? 0), 0);
  const onChain = certificates.filter((c) => c.nftTxHash).length;

  // Un cálculo compensado sin certificado emitido (verificationUrl null) no tiene documento.
  const canDownload = (cert: B2CCertificate) => cert.verificationUrl !== null;

  const handleDownload = (cert: B2CCertificate) =>
    downloadCertificatePDF({ id: cert.id, certificateNumber: cert.certificateNumber });

  const handleShare = async (cert: B2CCertificate) => {
    const withProject = cert.project ? ` con el proyecto ${cert.project}` : '';
    const text = `Compensé ${fmtNum(cert.co2Compensated, 2)} t de CO₂e de mi viaje${withProject}. #CompensaTuViaje`;
    // Antes se compartía solo el texto: WhatsApp no tenía enlace y no mostraba
    // vista previa. El enlace de verificación trae número, CO₂ y proyecto.
    const url = cert.verificationUrl || undefined;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Certificado de compensación', text, url });
      } else {
        await navigator.clipboard.writeText(url ? `${text} ${url}` : text);
        toast.success('Texto copiado. Pégalo donde quieras compartirlo.');
      }
    } catch {
      // El usuario cerró el diálogo de compartir: no es un error.
    }
  };

  const layout = (content: React.ReactNode) => (
    <B2CLayout title="Certificados">
      {content}
    </B2CLayout>
  );

  if (loading) {
    return layout(
      <div className="space-y-4" aria-busy="true">
        <p className="sr-only" role="status">Cargando tus certificados</p>
        <Skeleton className="h-16" />
        <Skeleton className="h-72" />
      </div>,
    );
  }

  if (error) {
    return layout(<ErrorState title="No pudimos cargar tus certificados" text={error} onRetry={() => setReloadKey((k) => k + 1)} />);
  }

  return layout(
    <div className="space-y-6">
      {certificates.length === 0 ? (
        <Card>
          <EmptyState
            icon={FaCertificate}
            image="/clips/aliados.webp"
            title="Aún no tienes certificados"
            text="Cuando compenses un viaje, aquí aparecerá su certificado para descargar o compartir."
            action={<Link to="/b2c/calculator" className={btn.primary}>Compensar un viaje</Link>}
          />
        </Card>
      ) : (
        <>
          <div>
            <h2 className="m-0 text-2xl font-semibold leading-tight text-gray-900 tabular-nums">
              {fmtNum(totalTons, 2)} tCO₂e compensadas en {fmtInt(certificates.length)}{' '}
              {certificates.length === 1 ? 'certificado' : 'certificados'}
            </h2>
            <p className="m-0 mt-1.5 text-base text-gray-600">
              {totalTrees > 0 && `Equivale a lo que absorben unos ${fmtInt(totalTrees)} árboles urbanos en un año (US EPA). `}
              {onChain > 0 && `${fmtInt(onChain)} ${onChain === 1 ? 'registrado' : 'registrados'} en blockchain.`}
            </p>
          </div>

          <Reveal>
          <Card>
            <table className="ctv-table">
              <thead>
                <tr>
                  <th scope="col">Certificado</th>
                  <th scope="col">Fecha</th>
                  <th scope="col" className="ctv-num">CO₂e</th>
                  <th scope="col">Estado</th>
                  <th scope="col"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody className="ctv-rows">
                {certificates.map((cert) => {
                  const about = [cert.project, cert.flightRoute, unitsText(cert)].filter(Boolean).join(' · ');
                  return (
                    <tr key={cert.id}>
                      <td data-label="Certificado" className="ctv-title">
                        <span className="min-w-0">
                          <span className="block font-mono text-sm text-gray-900">{cert.certificateNumber || cert.id.slice(0, 8)}</span>
                          {about && <span className="block text-xs text-gray-500">{about}</span>}
                        </span>
                      </td>
                      <td data-label="Fecha" className="whitespace-nowrap text-gray-600">{fmtDate(cert.date)}</td>
                      <td data-label="CO₂e" className="ctv-num font-semibold text-gray-900">{fmtNum(cert.co2Compensated, 2)} t</td>
                      <td data-label="Estado">
                        <span className="inline-flex flex-wrap justify-end sm:justify-start gap-1.5">
                          {statusBadge(cert.status)}
                          {cert.nftTxHash && <Badge tone="chain" icon={FaCubes}>NFT</Badge>}
                        </span>
                      </td>
                      <td>
                        <span className="flex w-full justify-end gap-2">
                          <button type="button" onClick={() => setSelected(cert)} className={cx(btn.secondary, btn.sm, 'px-3')}>
                            Ver detalle
                          </button>
                          {canDownload(cert) && (
                            <button
                              type="button"
                              onClick={() => handleDownload(cert)}
                              className={btn.icon}
                              title="Descargar PDF"
                              aria-label={`Descargar PDF del certificado ${cert.certificateNumber}`}
                            >
                              <FaDownload aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleShare(cert)}
                            className={btn.icon}
                            title="Compartir"
                            aria-label={`Compartir certificado ${cert.certificateNumber}`}
                          >
                            <FaShare aria-hidden="true" />
                          </button>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
          </Reveal>
        </>
      )}

      <Dialog
        open={!!selected}
        title="Certificado de compensación"
        onClose={() => setSelected(null)}
        size="lg"
        footer={
          selected && (
            <>
              {!selected.nftTxHash && (
                <button type="button" className={btn.secondary} onClick={() => { setMintCert(selected); setSelected(null); }}>
                  <FaCubes aria-hidden="true" /> Registrar como NFT
                </button>
              )}
              <button type="button" className={btn.secondary} onClick={() => handleShare(selected)}>
                <FaShare aria-hidden="true" /> Compartir
              </button>
              {canDownload(selected) && (
                <button type="button" className={btn.primary} onClick={() => handleDownload(selected)}>
                  <FaDownload aria-hidden="true" /> Descargar PDF
                </button>
              )}
            </>
          )
        }
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <span className="font-mono text-gray-800">{selected.certificateNumber || selected.id.slice(0, 8)}</span>
              {statusBadge(selected.status)}
            </div>
            <div>
              <div className="text-3xl font-semibold text-gray-900 tabular-nums font-display">
                {fmtNum(selected.co2Compensated, 2)} <span className="text-base font-medium text-gray-500">tCO₂e</span>
              </div>
              <div className="mt-1 text-sm text-gray-600">
                {unitsText(selected) ?? 'compensadas'}
              </div>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 m-0">
              {selected.project && (
                <div><dt className="text-gray-500">Proyecto</dt><dd className="m-0 font-medium text-gray-900">{selected.project}</dd></div>
              )}
              <div><dt className="text-gray-500">Fecha de emisión</dt><dd className="m-0 font-medium text-gray-900">{fmtDate(selected.date, 'long')}</dd></div>
              {selected.flightRoute && (
                <div><dt className="text-gray-500">Vuelo</dt><dd className="m-0 font-medium text-gray-900 flex items-center gap-2"><FaPlane className="text-gray-400" aria-hidden="true" />{selected.flightRoute}</dd></div>
              )}
              <div>
                <dt className="text-gray-500">Equivalencia</dt>
                <dd className="m-0 font-medium text-gray-900">
                  Lo que absorben unos {fmtInt(selected.equivalencies?.trees ?? 0)} árboles urbanos en un año (US EPA)
                </dd>
              </div>
            </dl>
            {selected.nftTxHash && (
              <div className="rounded-xl border border-brand-900/15 bg-brand-900/5 p-4">
                <div className="font-semibold text-brand-900">Registrado en blockchain</div>
                <div className="mt-1 font-mono text-xs text-gray-600 break-all">Transacción: {selected.nftTxHash}</div>
              </div>
            )}
          </div>
        )}
      </Dialog>

      {mintCert && (
        <MintNFTModal
          isOpen={!!mintCert}
          onClose={() => setMintCert(null)}
          compensationId={mintCert.id}
          compensationData={{
            co2Amount: mintCert.co2Compensated * 1000, // toneladas a kg
            projectName: mintCert.project ?? 'Sin proyecto asignado',
            travelType: 'flight',
          }}
          onSuccess={() => {
            b2cApi.getCertificates().then((data) => setCertificates(data.certificates || []));
          }}
        />
      )}
    </div>,
  );
};

export default B2CCertificatesPage;
