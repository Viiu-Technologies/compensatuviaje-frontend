import { useState } from 'react';
import { downloadEmissionsReport, type EmissionsReportFormat } from '../../services/batchService';

/** Descarga el informe de emisiones y expone qué formato se está generando y el error, si hubo. */
export const useEmissionsReport = () => {
  const [busy, setBusy] = useState<EmissionsReportFormat | null>(null);
  const [error, setError] = useState<string | null>(null);

  const download = async (format: EmissionsReportFormat, from?: string, to?: string) => {
    setBusy(format);
    setError(null);
    try {
      const url = URL.createObjectURL(await downloadEmissionsReport(from || undefined, to || undefined, format));
      const stamp = new Date().toISOString().slice(0, 10);
      const a = document.createElement('a');
      a.href = url;
      a.download = format === 'pdf' ? `resumen-emisiones-${stamp}.pdf` : `informe-emisiones-${stamp}.xlsx`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'No pudimos generar el informe.');
    } finally {
      setBusy(null);
    }
  };

  return { busy, error, download };
};
