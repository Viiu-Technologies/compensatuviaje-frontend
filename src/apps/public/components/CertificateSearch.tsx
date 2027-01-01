import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaShieldAlt, FaCheckCircle, FaTimesCircle,
  FaExternalLinkAlt,
} from 'react-icons/fa';
import { searchCertificateByNumber, publicVerifyCertificate } from '../../../shared/services/blockchainApi';
import type { PublicVerification } from '../../../types/blockchain.types';
import { useGsapReveal, sectionTimeline } from '../hooks/useGsapReveal';
import { enterFrom, expandPlate } from '../hooks/motion';
import { tituloVivo } from '../hooks/vida';
import { useDarkHeaderOver } from '../hooks/useHeaderTheme';
import { Button, Input } from '../../../shared/components/ui';
import { getErrorMessage } from '../../../shared/utils/errorHandler';
import CertificadoVivo, { type EstadoCertificado } from './certificadoVivo/CertificadoVivo';
import ClampText from './landing/ClampText';
import './CertificateSearch.css';

const CertificateSearch: React.FC = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PublicVerification | null>(null);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scopeRef = useGsapReveal<HTMLElement>((root) => {
    expandPlate('.cs-plate', root);

    // El texto y el buscador entran por la izquierda; el certificado, por la
    // derecha y girando, y al final cae el sello.
    const tl = sectionTimeline(root);
    tl.add(tituloVivo(root, '.cs-title'), 0.05);
    tl.add(enterFrom('.cs-sub', 'left', { x: -60 }), 0.25);
    tl.from('.cs-form', { clipPath: 'inset(0% 100% 0% 0% round 16px)', duration: 0.9, ease: 'power3.inOut', clearProps: 'clipPath' }, 0.35);
    tl.add(enterFrom('.cs-visual', 'right', { x: 260, rotationY: -55, rotation: 8, duration: 1.2 }), 0.15);
    tl.from('.cv-sello', { scale: 3, rotation: -35, opacity: 0, duration: 0.45, ease: 'power4.in' }, 1.2);
  }, []);
  // Sección oscura: el header pasa a texto claro mientras está encima.
  useDarkHeaderOver(scopeRef);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);
    setSearched(true);

    try {
      const trimmed = query.trim();
      const res: PublicVerification =
        trimmed.startsWith('CERT-') || trimmed.startsWith('cert-')
          ? await searchCertificateByNumber(trimmed)
          : await publicVerifyCertificate(trimmed);
      setResult(res);
    } catch (err: any) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Un certificado es válido si está emitido, tenga o no NFT.
  const minted = Boolean(result?.blockchain?.minted && result.blockchain.txHash && result.certificate?.tokenId);

  // Un fallo de conexión no dice nada del certificado: la imagen sigue como ejemplo.
  const estado: EstadoCertificado = loading
    ? 'buscando'
    : result?.valid && result.certificate
      ? 'valido'
      : result
        ? 'invalido'
        : 'ejemplo';

  return (
    <section ref={scopeRef} className="cs-section" id="verificar" data-tone="dark">
      <div className="cs-plate" aria-hidden="true" />
      <div className="cs-container">
        <div className="cs-grid">
          {/* Columna izquierda: formulario y resultados */}
          <div className="cs-content">
            <header className="cs-header">
              <h2 className="cs-title">
                <span className="hero-line"><span className="hero-line__inner">Verifica tu certificado</span></span>{' '}
                <span className="hero-line"><span className="hero-line__inner">con su número.</span></span>
              </h2>

              <ClampText className="cs-sub ctv-reveal" lines={2}>
                Cualquiera puede consultarlo, sin cuenta. Si el certificado también está
                registrado en blockchain, verás su transacción en Polygon.
              </ClampText>
            </header>

            <form className="cs-form ctv-reveal" onSubmit={handleSearch}>
              <Input
                label="Número de certificado o ID de compensación"
                bare
                fullWidth={false}
                type="search"
                autoComplete="off"
                spellCheck={false}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setResult(null);
                  setError(null);
                  setSearched(false);
                }}
                placeholder="CERT-XXXXXXXX"
              />
              <Button
                type="submit"
                variant="secondary"
                loading={loading}
                loadingLabel="Verificando certificado…"
                disabled={!query.trim()}
              >
                Verificar
              </Button>
            </form>

            {/* Resultados */}
            {searched && !loading && (
              <div className="cs-result-wrap" data-tone="light">
                {result?.valid && result.certificate && (
                  <div className="cs-result cs-result--ok">
                    <div className="cs-result__head">
                      <FaCheckCircle className="cs-result__icon" aria-hidden="true" />
                      <div>
                        <p className="cs-result__title">Certificado válido</p>
                        <p className="cs-result__sub">
                          {minted
                            ? 'Emitido por CompensaTuViaje y registrado en la blockchain de Polygon.'
                            : 'Emitido por CompensaTuViaje y vigente en nuestro registro.'}
                        </p>
                      </div>
                    </div>

                    <dl className="cs-stats">
                      <div className="cs-stat">
                        <dt>N.º de certificado</dt>
                        <dd>{result.certificate.certificateNumber}</dd>
                      </div>
                      <div className="cs-stat">
                        <dt>CO₂ de la contribución</dt>
                        <dd>{result.certificate.co2AmountKg.toFixed(2)} kg</dd>
                      </div>
                      <div className="cs-stat">
                        <dt>Proyecto</dt>
                        <dd className="cs-stat__sm">{result.certificate.projectName}</dd>
                      </div>
                      {result.certificate.integrityHash && (
                        <div className="cs-stat">
                          <dt>Sello SHA-256</dt>
                          <dd className="cs-stat__sm" title={result.certificate.integrityHash}>
                            {result.certificate.integrityHash.slice(0, 16)}…
                          </dd>
                        </div>
                      )}
                    </dl>

                    <div className="cs-result-actions">
                      <button
                        className="cs-action"
                        onClick={() => navigate(`/verificar/${encodeURIComponent(result.certificate!.certificateNumber)}`)}
                      >
                        <FaShieldAlt aria-hidden="true" />
                        Ver certificado completo
                      </button>
                      {minted && result.blockchain?.txHash && (
                        <a
                          href={`https://polygonscan.com/tx/${result.blockchain.txHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="cs-action cs-action--ghost"
                        >
                          <FaExternalLinkAlt aria-hidden="true" />
                          Polygonscan
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {(!result?.valid || !result?.certificate) && !error && (
                  <div className="cs-result cs-result--err" role="status">
                    <FaTimesCircle className="cs-result__icon" aria-hidden="true" />
                    <div>
                      {result?.status === 'revoked' ? (
                        <>
                          <p className="cs-result__title">Certificado revocado</p>
                          <p className="cs-result__sub">
                            Este certificado fue anulado y ya no es válido. Si tienes dudas, escríbenos.
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="cs-result__title">Certificado no encontrado</p>
                          <p className="cs-result__sub">Revisa que el número esté completo, con sus guiones, y vuelve a buscarlo.</p>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {error && (
                  <div className="cs-result cs-result--err" role="alert">
                    <FaTimesCircle className="cs-result__icon" aria-hidden="true" />
                    <div>
                      <p className="cs-result__title">No se pudo completar la verificación</p>
                      <p className="cs-result__sub">{error}</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Columna derecha: el certificado que emite la plataforma */}
          <div className="cs-visual ctv-reveal">
            <CertificadoVivo estado={estado} numero={result?.certificate?.certificateNumber ?? query} />
          </div>
        </div>
      </div>
    </section>
  );
};

export default CertificateSearch;
