import React, { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { FaCheckCircle, FaDownload, FaExclamationCircle, FaTrashAlt } from 'react-icons/fa';
import api from '../../../../shared/services/api';
import { useConfirm } from '../../../../shared/components/ui';
import { Badge, btn, Card, cx, ErrorState, fmtDate, inputCls, labelCls, Progress, Skeleton, type Tone } from '../../ui';
import { DropZone, ErrorNote, fileSize } from '../viewKit';

interface DocumentFile {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  checksum?: string;
}

interface CompanyDocument {
  id: string;
  docType: string;
  status: string;
  uploadedAt: string;
  file: DocumentFile;
}

interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  completionPercentage: number;
  documentSummary: Record<string, { required: boolean; uploaded: number; maxFiles: number }>;
}

const DOC_TYPES: Record<string, { label: string; description: string }> = {
  rut_empresa: { label: 'RUT de la empresa', description: 'Obligatorio para validar la cuenta.' },
  escritura_constitucion: { label: 'Escritura de constitución', description: 'Opcional. Agiliza la aprobación.' },
  representante_legal: { label: 'Cédula del representante legal', description: 'Opcional. Por ambos lados.' },
  poder_notarial: { label: 'Poder notarial', description: 'Opcional. Si quien opera la cuenta no es el representante legal.' },
  otro: { label: 'Otro documento', description: 'Cualquier otro respaldo.' },
};

const STATUS: Record<string, { label: string; tone: Tone }> = {
  pending: { label: 'En revisión', tone: 'warning' },
  approved: { label: 'Aprobado', tone: 'success' },
  rejected: { label: 'Rechazado', tone: 'danger' },
};

const ALLOWED = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
const MAX_MB = 10;

const DocumentsView: React.FC = () => {
  const pickRef = useRef<HTMLButtonElement>(null);
  const { confirm, dialog } = useConfirm();
  const [documents, setDocuments] = useState<CompanyDocument[]>([]);
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [docType, setDocType] = useState('rut_empresa');
  const [description, setDescription] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const loadData = async () => {
    setFailed(false);
    try {
      const [docsRes, validationRes] = await Promise.all([api.get('/b2b/documents') as any, api.get('/b2b/documents/validation') as any]);
      setDocuments(Array.isArray(docsRes?.data) ? docsRes.data : []);
      const v = validationRes?.data || validationRes;
      setValidation(v && typeof v === 'object' ? { ...v, errors: v.errors ?? [], warnings: v.warnings ?? [] } : null);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpload = async (file: File) => {
    setUploadError(null);
    if (file.size > MAX_MB * 1024 * 1024) return setUploadError(`El archivo pesa más de ${MAX_MB} MB.`);
    if (!ALLOWED.includes(file.type)) return setUploadError('Formato no permitido. Usa PDF, JPG o PNG.');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('docType', docType);
      if (description.trim()) formData.append('description', description.trim());
      await api.post('/b2b/documents', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Documento subido');
      setDescription('');
      await loadData();
    } catch (err: any) {
      setUploadError(err?.response?.data?.message || 'No pudimos subir el documento. Inténtalo de nuevo.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (doc: CompanyDocument) => {
    const ok = await confirm({
      title: '¿Eliminar este documento?',
      description: 'Se borrará de forma permanente y tendrás que volver a subirlo si lo necesitas.',
      confirmLabel: 'Eliminar',
      confirmVariant: 'destructive',
    });
    if (!ok) return;
    setBusyId(doc.id);
    try {
      await api.delete(`/b2b/documents/${doc.id}`);
      toast.success('Documento eliminado');
      await loadData();
    } catch {
      toast.error('No pudimos eliminar el documento');
    } finally {
      setBusyId(null);
    }
  };

  // El archivo se pide con la cabecera de autorización; el enlace con token queda como respaldo.
  const handleDownload = async (doc: CompanyDocument) => {
    setBusyId(doc.id);
    try {
      const blob = (await api.get(`/b2b/documents/${doc.id}/download`, { responseType: 'blob' })) as unknown as Blob;
      if (!(blob instanceof Blob)) throw new Error('respuesta inesperada');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.file.fileName || 'documento';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      const token = localStorage.getItem('access_token');
      const baseURL = (api.defaults as any).baseURL || '';
      window.open(`${baseURL}/b2b/documents/${doc.id}/download?token=${token}`, '_blank', 'noopener');
    } finally {
      setBusyId(null);
    }
  };

  const chooseType = (type: string) => {
    setDocType(type);
    setUploadError(null);
    pickRef.current?.scrollIntoView({ block: 'center' });
    pickRef.current?.focus({ preventScroll: true });
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <p className="sr-only" role="status">Cargando tus documentos</p>
        <Skeleton className="h-96" />
        <Skeleton className="h-64" />
      </div>
    );
  }
  if (failed) return <ErrorState title="No pudimos cargar tus documentos" onRetry={loadData} />;

  const has = (type: string) => documents.some((d) => d.docType === type);
  const rejected = documents.find((d) => d.status === 'rejected');
  const missingRut = !has('rut_empresa');
  const complete = validation ? validation.isValid : !missingRut;
  const title = missingRut
    ? 'Falta el RUT de la empresa'
    : rejected
      ? `Hay que corregir: ${DOC_TYPES[rejected.docType]?.label ?? rejected.docType}`
      : complete ? 'Tu documentación está completa' : 'Te falta completar la documentación';
  const notes = [...(validation?.errors ?? []), ...(validation?.warnings ?? [])];

  return (
    <div className="flex flex-col gap-8">
      <Card className="grid overflow-hidden lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 p-5 sm:p-8">
          <h2 className="m-0 max-w-[24ch] text-2xl font-semibold leading-tight text-gray-900 sm:text-3xl">{title}</h2>
          <p className="m-0 mt-3 max-w-[56ch] text-base text-gray-600">
            {missingRut ? 'Lo usamos para validar los datos de tu empresa. El resto es opcional.' : 'Puedes agregar otros respaldos cuando quieras.'}
          </p>
          {validation && !complete && (
            <div className="mt-5 flex max-w-md items-center gap-3">
              <Progress value={validation.completionPercentage ?? 0} label="Documentación completa" className="flex-1" />
              <span className="text-sm text-gray-600 tabular-nums">{validation.completionPercentage ?? 0}&nbsp;% completo</span>
            </div>
          )}
          {notes.length > 0 && (
            <ul className="m-0 mt-5 flex list-none flex-col gap-2 p-0">
              {notes.map((note) => (
                <li key={note} className="flex items-start gap-2.5 text-sm text-gray-700">
                  <FaExclamationCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600" aria-hidden="true" />
                  {note}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-6 grid gap-5 border-t border-gray-200 pt-6 sm:grid-cols-2">
            <div>
              <label htmlFor="d-type" className={labelCls}>Tipo de documento</label>
              <select id="d-type" value={docType} onChange={(e) => setDocType(e.target.value)} className={inputCls}>
                {Object.entries(DOC_TYPES).map(([key, val]) => <option key={key} value={key}>{val.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="d-desc" className={labelCls}>Descripción (opcional)</label>
              <input id="d-desc" type="text" value={description} onChange={(e) => setDescription(e.target.value)} className={inputCls} />
            </div>
          </div>
          <div className="mt-5" aria-busy={uploading}>
            <DropZone
              accept=".pdf,.jpg,.jpeg,.png"
              disabled={uploading}
              pickRef={pickRef}
              label={uploading ? 'Subiendo el documento' : `Elige el archivo de ${DOC_TYPES[docType].label} o arrástralo aquí`}
              hint={`PDF, JPG o PNG, hasta ${MAX_MB} MB. Se sube al elegirlo.`}
              onFile={handleUpload}
            />
          </div>
          {uploadError && <ErrorNote className="mt-4">{uploadError}</ErrorNote>}
        </div>
        <img src="/images/empresas/documentos.svg" alt="" width={464} height={400} loading="lazy" className="hidden h-full w-full border-l border-brand-900 object-cover lg:block" />
      </Card>

      <section aria-labelledby="d-list">
        <h2 id="d-list" className="m-0 mb-4 text-xl font-semibold leading-snug text-gray-900">Tus documentos</h2>
        <ul className="m-0 list-none divide-y divide-gray-200 border-y border-gray-200 p-0">
          {Object.entries(DOC_TYPES).filter(([key]) => key !== 'otro' || has(key)).map(([key, val]) => {
            const files = documents.filter((d) => d.docType === key);
            return (
              <li key={key} className="py-4">
                <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
                  <div className="flex min-w-0 flex-1 basis-60 gap-3">
                    {files.length > 0 ? (
                      <FaCheckCircle className="mt-1 h-4 w-4 flex-shrink-0 text-brand-700" role="img" aria-label="Subido" />
                    ) : (
                      <span className="mt-1 size-4 flex-shrink-0 rounded-full border-2 border-gray-500" role="img" aria-label="Sin subir" />
                    )}
                    <div>
                      <h3 className="m-0 text-base font-semibold text-gray-900">{val.label}</h3>
                      <p className="m-0 mt-0.5 text-sm text-gray-600">{val.description}</p>
                    </div>
                  </div>
                  <button type="button" onClick={() => chooseType(key)} className={cx(btn.secondary, 'ml-7 sm:ml-0')}>
                    {files.length > 0 ? 'Subir otro' : 'Subir'}<span className="sr-only">: {val.label}</span>
                  </button>
                </div>
                {files.map((doc) => {
                  const st = STATUS[doc.status] ?? STATUS.pending;
                  const name = doc.file?.fileName || 'Documento';
                  return (
                    <div key={doc.id} className="ml-7 mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-white px-4 py-2">
                      <div className="min-w-0 flex-1 basis-48">
                        <p className="m-0 text-sm font-medium text-gray-900 [overflow-wrap:anywhere]">{name}</p>
                        <p className="m-0 mt-0.5 text-sm text-gray-600">{fileSize(doc.file?.sizeBytes ?? 0)}, subido el {fmtDate(doc.uploadedAt)}</p>
                      </div>
                      <Badge tone={st.tone}>{st.label}</Badge>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => handleDownload(doc)} disabled={busyId === doc.id} className={btn.icon} aria-label={`Descargar ${name}`} title="Descargar">
                          <FaDownload className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button type="button" onClick={() => handleDelete(doc)} disabled={busyId === doc.id} className={btn.icon} aria-label={`Eliminar ${name}`} title="Eliminar">
                          <FaTrashAlt className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </li>
            );
          })}
        </ul>
      </section>
      {dialog}
    </div>
  );
};

export default DocumentsView;
