import React, { useState } from 'react';
import { uploadManifest, type UploadBatchResult } from '../../services/batchService';
import { btn, cx } from '../../ui';
import { DropZone, ErrorNote, fileSize } from '../viewKit';

// cabin acepta economy/económica, premium, business/ejecutiva y first/primera.
// tipo_viaje es opcional: negocio (GHG cat. 6) o turno (cat. 7, traslados a faena).
const CSV_TEMPLATE = `flight_number,flight_date,origin,destination,cabin,passengers,round_trip,tipo_viaje
LA500,2026-01-15,SCL,MIA,economy,1,false,negocio
LA501,2026-01-16,SCL,JFK,ejecutiva,2,true,negocio
LA340,2026-01-20,SCL,CJC,economy,12,true,turno`;

const downloadTemplate = () => {
  const url = URL.createObjectURL(new Blob([CSV_TEMPLATE], { type: 'text/csv' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'manifiesto_ejemplo.csv';
  a.click();
  URL.revokeObjectURL(url);
};

/** Elegir o soltar una planilla, subirla y avisar el resultado. */
const UploadPanel: React.FC<{
  pickRef?: React.RefObject<HTMLButtonElement | null>;
  onUploaded: (result: UploadBatchResult) => void;
}> = ({ pickRef, onUploaded }) => {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const select = (next: File) => {
    const ext = next.name.split('.').pop()?.toLowerCase();
    if (!['csv', 'xlsx', 'xls'].includes(ext ?? '')) {
      setError('Solo se aceptan archivos CSV o Excel (.csv, .xlsx, .xls).');
      return;
    }
    setFile(next);
    setError(null);
  };

  const upload = async () => {
    if (!file) return;
    setUploading(true);
    setProgress(0);
    setError(null);
    try {
      const result = await uploadManifest(file, setProgress);
      setFile(null);
      onUploaded(result);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'No pudimos procesar el archivo.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <DropZone
        accept=".csv,.xlsx,.xls"
        disabled={uploading}
        label="Elige la planilla o arrástrala aquí"
        hint="CSV o Excel, hasta 10 MB y 5.000 filas"
        file={file && { name: file.name, detail: `${fileSize(file.size)}${uploading ? '' : '. Toca para elegir otra'}` }}
        pickRef={pickRef}
        onFile={select}
      />

      {uploading && (
        <div className="mt-4">
          <div className="h-2 overflow-hidden rounded-sm bg-gray-200" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Subida de la planilla">
            <div className="ctv-fill bg-brand-600" style={{ '--ctv-v': progress } as React.CSSProperties} />
          </div>
          <p role="status" className="m-0 mt-2 text-sm text-gray-600 tabular-nums">{progress < 100 ? `Subiendo, ${progress} %` : 'Calculando las emisiones de cada fila'}</p>
        </div>
      )}
      {error && <ErrorNote className="mt-4">{error}</ErrorNote>}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {file && !uploading && (
          <>
            <button type="button" className={cx(btn.primary, 'ctv-pop')} onClick={upload}>Procesar planilla</button>
            <button type="button" className={btn.ghost} onClick={() => setFile(null)}>Quitar</button>
          </>
        )}
        {!file && <button type="button" onClick={downloadTemplate} className={cx(btn.ghost, '!px-0 underline')}>Descargar plantilla CSV</button>}
      </div>
    </div>
  );
};

export default UploadPanel;
