/**
 * CompensaTuViaje - NFT Minting Modal
 * Modal para mintear certificado NFT
 */

import React, { useState } from 'react';
import { Dialog, btn, fmtKgAuto } from '../../../apps/b2c/ui';
import blockchainApi from '../../services/blockchainApi';
import type { MintResult } from '../../../types/blockchain.types';

interface MintNFTModalProps {
  isOpen: boolean;
  onClose: () => void;
  compensationId: string;
  compensationData: {
    co2Amount: number;
    projectName: string;
    travelType: string;
  };
  onSuccess?: (result: MintResult) => void;
}

type MintingStatus = 'idle' | 'minting' | 'success' | 'error';

const MintNFTModal: React.FC<MintNFTModalProps> = ({
  isOpen,
  onClose,
  compensationId,
  compensationData,
  onSuccess
}) => {
  const [status, setStatus] = useState<MintingStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mintResult, setMintResult] = useState<MintResult | null>(null);

  const isDemoMode = Boolean((mintResult as { demoMode?: boolean } | null)?.demoMode);

  const handleMint = async () => {
    setStatus('minting');
    setErrorMessage(null);

    try {
      const result = await blockchainApi.mintNFTCertificate({ compensationId });

      if (!result.success) {
        throw new Error('Minting failed');
      }

      setMintResult(result);
      setStatus('success');
      onSuccess?.(result);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo crear el NFT');
      setStatus('error');
    }
  };

  const handleRetry = () => {
    setStatus('idle');
    setErrorMessage(null);
  };

  const rows = (items: [string, React.ReactNode][]) => (
    <dl className="m-0 mt-4 divide-y divide-gray-200 border-y border-gray-200">
      {items.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 py-2">
          <dt className="text-gray-600">{label}</dt>
          <dd className="m-0 text-right font-medium text-gray-900">{value}</dd>
        </div>
      ))}
    </dl>
  );

  const footer = {
    idle: (
      <>
        <button type="button" className={btn.secondary} onClick={onClose}>Cancelar</button>
        <button type="button" className={btn.primary} onClick={handleMint}>Registrar NFT</button>
      </>
    ),
    minting: undefined,
    error: (
      <>
        <button type="button" className={btn.secondary} onClick={onClose}>Cerrar</button>
        <button type="button" className={btn.primary} onClick={handleRetry}>Intentar de nuevo</button>
      </>
    ),
    success: (
      <>
        {!isDemoMode && mintResult?.explorerUrl && (
          <a href={mintResult.explorerUrl} target="_blank" rel="noopener noreferrer" className={btn.secondary}>Ver en Polygonscan</a>
        )}
        {!isDemoMode && mintResult?.openSeaUrl && (
          <a href={mintResult.openSeaUrl} target="_blank" rel="noopener noreferrer" className={btn.secondary}>Ver en OpenSea</a>
        )}
        <button type="button" className={btn.primary} onClick={onClose}>Listo</button>
      </>
    ),
  }[status];

  return (
    <Dialog open={isOpen} title="Registrar como NFT" onClose={onClose} busy={status === 'minting'} footer={footer}>
      {status === 'idle' && (
        <>
          <p className="m-0">
            Se crea un registro de esta compensación en la red Polygon. No necesitas billetera: CompensaTuViaje
            guarda el NFT en custodia y puedes reclamarlo después.
          </p>
          {rows([
            ['CO₂e compensado', fmtKgAuto(compensationData.co2Amount)],
            ['Proyecto', compensationData.projectName],
            ['Titular del NFT', 'CompensaTuViaje (custodia)'],
          ])}
        </>
      )}

      {status === 'minting' && (
        <p className="m-0 py-4" role="status">Registrando tu NFT en la blockchain. No cierres esta ventana.</p>
      )}

      {status === 'error' && (
        <div role="alert">
          <p className="m-0 font-semibold text-gray-900">No se pudo registrar el NFT</p>
          <p className="m-0 mt-1 text-red-700">{errorMessage}</p>
          <p className="m-0 mt-2">Tu certificado no cambió. Puedes intentarlo otra vez o más tarde.</p>
        </div>
      )}

      {status === 'success' && mintResult && (
        <div role="status">
          <p className="m-0 font-semibold text-gray-900">NFT registrado</p>
          <p className="m-0 mt-1">
            {isDemoMode
              ? 'Quedó registrado en modo demostración, sin blockchain real.'
              : 'Tu compensación quedó registrada como NFT en Polygon.'}
          </p>
          {rows([
            ['Token', <span className="font-mono">#{mintResult.tokenId}</span>],
            ['Custodia', mintResult.custodyStatus === 'claimed' ? 'En tu billetera' : 'CompensaTuViaje'],
          ])}
        </div>
      )}
    </Dialog>
  );
};

export default MintNFTModal;
