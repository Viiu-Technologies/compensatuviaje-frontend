/**
 * Certificados NFT del usuario (registro en Polygon).
 *
 * Los NFT se listan desde la cuenta del usuario, sin necesidad de billetera.
 * Quedan en custodia de la plataforma y el usuario puede reclamarlos a su
 * propia billetera cuando quiera.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import B2CLayout from '../components/B2CLayout';
import Reveal from '../../../shared/components/panel/Reveal';
import * as b2cApi from '../services/b2cApi';
import type { B2CCertificate } from '../services/b2cApi';
import { claimNFTCertificate } from '../../../shared/services/blockchainApi';
import walletService from '../../../shared/services/walletService';
import { ACTIVE_CHAIN, CHAIN_CONFIGS } from '../../../types/blockchain.types';
import { FaCubes, FaSyncAlt, FaExternalLinkAlt, FaCheckCircle } from 'react-icons/fa';
import { getErrorMessage } from '../../../shared/utils/errorHandler';
import { Badge, Card, CardHeader, EmptyState, ErrorState, Skeleton, btn, fmtInt, fmtKgAuto, inputCls } from '../ui';

const hasBlockExplorer = Boolean(CHAIN_CONFIGS[ACTIVE_CHAIN].blockExplorer);

const B2CNFTCertificatesPage: React.FC = () => {
  const [certificates, setCertificates] = useState<B2CCertificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [claimError, setClaimError] = useState<{ id: string; message: string } | null>(null);
  const [claimedId, setClaimedId] = useState<string | null>(null);

  const fetchCertificates = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await b2cApi.getCertificates();
      setCertificates((data.certificates || []).filter((c) => !!c.nftTokenId));
    } catch (err: any) {
      setError(getErrorMessage(err, 'No se pudieron cargar los certificados.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCertificates();
  }, [fetchCertificates]);

  const handleClaim = async (cert: B2CCertificate) => {
    setClaimError(null);
    setClaimedId(null);
    if (!walletService.isMetaMaskInstalled()) {
      setClaimError({
        id: cert.id,
        message:
          'Necesitas MetaMask para reclamar este NFT. No te preocupes: sigue seguro en custodia de CompensaTuViaje y puedes reclamarlo más adelante.',
      });
      return;
    }
    setClaimingId(cert.id);
    try {
      const address = await walletService.connect();
      await claimNFTCertificate({ compensationId: cert.id, walletAddress: address });
      await fetchCertificates();
      setClaimedId(cert.id);
    } catch (err: any) {
      setClaimError({ id: cert.id, message: getErrorMessage(err, 'No se pudo reclamar el NFT. Inténtalo nuevamente.') });
    } finally {
      setClaimingId(null);
    }
  };

  const totalKg = certificates.reduce((sum, c) => sum + Number(c.co2Compensated || 0) * 1000, 0);
  const q = search.trim().toLowerCase();
  const filtered = certificates.filter(
    (c) =>
      !q ||
      (c.nftTokenId || '').toLowerCase().includes(q) ||
      (c.project || '').toLowerCase().includes(q) ||
      (c.certificateNumber || '').toLowerCase().includes(q),
  );

  return (
    <B2CLayout title="Certificados NFT" subtitle="Registrados en la red Polygon">
      <div className="space-y-6">
        {certificates.length > 0 && (
          <h2 className="m-0 text-2xl font-semibold leading-tight text-gray-900 tabular-nums">
            {fmtInt(certificates.length)} NFT con {fmtKgAuto(totalKg)} de CO₂e registrados
          </h2>
        )}

        <Card>
          <CardHeader
            title="Tus NFT"
            action={
              <div className="flex w-full sm:w-auto items-center gap-2">
                {certificates.length > 0 && <div className="relative flex-1 sm:flex-none">
                  <input
                    type="search"
                    aria-label="Buscar NFT"
                    placeholder="Buscar por token o proyecto"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className={`${inputCls} sm:w-64`}
                  />
                </div>}
                <button type="button" onClick={fetchCertificates} disabled={loading} className={btn.icon} aria-label="Actualizar" title="Actualizar">
                  <FaSyncAlt className={loading ? 'animate-spin' : ''} aria-hidden="true" />
                </button>
              </div>
            }
          />
          <div className="flex flex-col gap-4">
            <p className="text-sm text-gray-600 m-0">
                Tus NFT quedan en custodia de CompensaTuViaje y no necesitas billetera para verlos. Si quieres, puedes reclamarlos a tu propia billetera.
            </p>
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-64" />)}</div>
            ) : error ? (
              <ErrorState title="No pudimos leer tus NFT" text={error} onRetry={fetchCertificates} />
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={FaCubes}
                title={q ? 'Sin resultados' : 'Aún no tienes NFT'}
                text={q ? 'Prueba con otro término.' : 'Crea un NFT desde cualquiera de tus certificados.'}
                action={!q ? <Link to="/b2c/certificates" className={btn.primary}>Ir a Certificados</Link> : undefined}
              />
            ) : (
              <Reveal stagger className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filtered.map((cert) => {
                  const custodied = cert.nftCustodyStatus === 'custodied';
                  const claimed = cert.nftCustodyStatus === 'claimed';
                  return (
                    <div key={cert.id} className="rounded-xl border border-gray-200 bg-white p-5 flex flex-col gap-3">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-mono text-sm text-gray-900">Token #{cert.nftTokenId}</span>
                        {custodied && <Badge tone="chain">Custodiado por CompensaTuViaje</Badge>}
                        {claimed && <Badge tone="success">En tu billetera</Badge>}
                      </div>
                      <dl className="text-sm space-y-1 m-0">
                        <div className="flex justify-between gap-2">
                          <dt className="text-gray-500">Proyecto</dt>
                          <dd className="m-0 text-gray-900 text-right">{cert.project}</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-gray-500">CO₂e</dt>
                          <dd className="m-0 text-gray-900">{fmtKgAuto(Number(cert.co2Compensated || 0) * 1000)}</dd>
                        </div>
                        {claimed && cert.nftWalletAddress && (
                          <div className="flex justify-between gap-2">
                            <dt className="text-gray-500">Billetera</dt>
                            <dd className="m-0 font-mono text-gray-900">{walletService.shortenAddress(cert.nftWalletAddress)}</dd>
                          </div>
                        )}
                      </dl>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                        {cert.nftTxHash && hasBlockExplorer && (
                          <a href={walletService.getExplorerUrl(cert.nftTxHash)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 sm:min-h-0 items-center gap-1 font-medium text-brand-700">
                            Ver transacción <FaExternalLinkAlt className="text-xs" aria-hidden="true" />
                          </a>
                        )}
                        {cert.nftTokenId && hasBlockExplorer && (
                          <a href={walletService.getTokenUrl(cert.nftTokenId)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 sm:min-h-0 items-center gap-1 font-medium text-brand-700">
                            Ver token <FaExternalLinkAlt className="text-xs" aria-hidden="true" />
                          </a>
                        )}
                        <a href={`/verify/${cert.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 sm:min-h-0 items-center gap-1 font-medium text-brand-700">
                          Verificar <FaExternalLinkAlt className="text-xs" aria-hidden="true" />
                        </a>
                      </div>
                      {custodied && (
                        <button
                          type="button"
                          onClick={() => handleClaim(cert)}
                          disabled={claimingId !== null}
                          className={`${btn.primary} mt-auto`}
                        >
                          {claimingId === cert.id ? 'Reclamando...' : 'Reclamar a mi billetera'}
                        </button>
                      )}
                      {claimError?.id === cert.id && (
                        <p role="alert" className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 m-0">
                          {claimError.message}
                        </p>
                      )}
                      {claimedId === cert.id && (
                        <p role="status" className="text-sm text-brand-700 flex items-center gap-2 m-0">
                          <FaCheckCircle aria-hidden="true" /> Listo, tu NFT ahora está en tu billetera.
                        </p>
                      )}
                    </div>
                  );
                })}
              </Reveal>
            )}
          </div>
        </Card>
      </div>
    </B2CLayout>
  );
};

export default B2CNFTCertificatesPage;
