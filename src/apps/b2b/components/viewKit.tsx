import React, { useEffect, useRef, useState } from 'react';
import { FaCheck, FaCloudUploadAlt, FaFileAlt, FaRegCopy } from 'react-icons/fa';
import { withPanelTransition } from '../../../shared/components/panel/viewTransition';
import type { BankDetails } from '../services/ordersService';
import { btn, Card, cx, fmtNum } from '../ui';

/** Piezas que se repiten entre las vistas del panel de empresas. */

export const tab = (id: string) => `/b2b/dashboard?tab=${id}`;
export const tco2 = (t: number) => `${fmtNum(t, t !== 0 && Math.abs(t) < 0.1 ? 2 : 1)}\u00a0tCO₂e`;
export const plural = (n: number, one: string, many: string) => `${fmtNum(n, 0)} ${n === 1 ? one : many}`;

export const SectionTitle: React.FC<{ id?: string; children: React.ReactNode; text?: React.ReactNode }> = ({ id, children, text }) => (
  <div>
    <h2 id={id} className="m-0 text-xl font-semibold leading-snug text-gray-900">{children}</h2>
    {text && <p className="m-0 mt-1 max-w-[65ch] text-base text-gray-600">{text}</p>}
  </div>
);

/** Error de una acción: va junto al botón que la lanzó. */
export const ErrorNote: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <p role="alert" className={cx('m-0 rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800', className)}>{children}</p>
);

/** Vista sin datos: qué pasa, qué hacer y una ilustración del tema. */
export const EmptyScene: React.FC<{
  image: string;
  title: string;
  text: React.ReactNode;
  children?: React.ReactNode;
}> = ({ image, title, text, children }) => (
  <Card className="grid overflow-hidden sm:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
    <div className="min-w-0 self-center p-5 sm:p-8">
      <h2 className="m-0 max-w-[20ch] text-2xl font-semibold leading-tight text-gray-900 sm:text-3xl">{title}</h2>
      <p className="m-0 mt-3 max-w-[46ch] text-base text-gray-600">{text}</p>
      {children && <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">{children}</div>}
    </div>
    <img src={`/images/empresas/${image}.svg`} alt="" width={464} height={400} className="order-first h-52 w-full border-b border-brand-900 object-cover sm:order-none sm:h-full sm:border-b-0 sm:border-l" />
  </Card>
);

/** Filtro de una lista. Las filas con .ctv-move se deslizan a su nuevo lugar. */
export const FilterChips: React.FC<{
  label: string;
  value: string;
  options: { id: string; label: string }[];
  onChange: (id: string) => void;
}> = ({ label, value, options, onChange }) => (
  <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
    {options.map((o) => (
      <button
        key={o.id}
        type="button"
        aria-pressed={value === o.id}
        onClick={() => withPanelTransition(() => onChange(o.id))}
        className={cx(
          'min-h-11 cursor-pointer rounded-lg border px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 sm:min-h-9',
          value === o.id ? 'border-brand-900 bg-brand-900 text-white' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-100',
        )}
      >
        {o.label}
      </button>
    ))}
  </div>
);

/**
 * Tabla larga: el título con los filtros y la cabecera quedan fijos bajo el
 * encabezado del panel. La altura del bloque fijo se mide porque los filtros
 * pueden ocupar dos líneas.
 */
export const StickyTable: React.FC<{
  title?: string;
  text?: React.ReactNode;
  tools?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, text, tools, children }) => {
  const bar = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(60);
  useEffect(() => {
    const el = bar.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => setHeight(el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <Card className="px-5 pb-2 sm:px-6">
      <div ref={bar} className="sticky top-16 z-20 -mx-px flex flex-wrap items-center justify-between gap-x-6 gap-y-3 bg-white pb-3 pt-5">
        {title && (
          <div className="min-w-0">
            <h2 className="m-0 text-base font-semibold text-gray-900">{title}</h2>
            {text && <p className="m-0 mt-0.5 text-sm text-gray-600 tabular-nums">{text}</p>}
          </div>
        )}
        {tools}
      </div>
      <div
        style={{ '--b2b-th': `${64 + height}px` } as React.CSSProperties}
        className="sm:[&_th]:sticky sm:[&_th]:top-(--b2b-th) sm:[&_th]:z-10 sm:[&_th]:bg-white"
      >
        {children}
      </div>
    </Card>
  );
};

/** Elegir o soltar un archivo. Lo usan la subida de planillas y la de documentos. */
export const DropZone: React.FC<{
  accept: string;
  disabled?: boolean;
  label: string;
  hint: React.ReactNode;
  file?: { name: string; detail: React.ReactNode } | null;
  pickRef?: React.RefObject<HTMLButtonElement | null>;
  onFile: (file: File) => void;
}> = ({ accept, disabled = false, label, hint, file, pickRef, onFile }) => {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={accept}
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = '';
        }}
      />
      <button
        ref={pickRef}
        type="button"
        disabled={disabled}
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files[0];
          if (f && !disabled) onFile(f);
        }}
        className={cx(
          'flex min-h-36 w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-5 text-center text-base transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700',
          disabled ? 'cursor-not-allowed' : 'cursor-pointer hover:border-brand-900 hover:bg-gray-50',
          dragging ? 'border-brand-900 bg-gray-100' : 'border-gray-500 bg-white',
        )}
      >
        {file ? (
          <span key={file.name} className="ctv-pop flex max-w-full flex-col items-center gap-1">
            <FaFileAlt className="h-6 w-6 text-brand-900" aria-hidden="true" />
            <span className="max-w-full font-semibold text-gray-900 [overflow-wrap:anywhere]">{file.name}</span>
            <span className="text-sm text-gray-600">{file.detail}</span>
          </span>
        ) : (
          <>
            <FaCloudUploadAlt className="h-7 w-7 text-brand-900" aria-hidden="true" />
            <span className="font-semibold text-gray-900">{label}</span>
            <span className="text-sm text-gray-600">{hint}</span>
          </>
        )}
      </button>
    </>
  );
};

export const fileSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${fmtNum(bytes / (1024 * 1024), 1)} MB`;

export const CopyButton: React.FC<{ text: string; label: string; children?: React.ReactNode; className?: string }> = ({ text, label, children, className }) => {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);
  const Icon = copied ? FaCheck : FaRegCopy;
  return (
    <button
      type="button"
      aria-label={children ? undefined : label}
      title={children ? undefined : label}
      onClick={() => navigator.clipboard?.writeText(text).then(() => setCopied(true)).catch(() => {})}
      className={children ? cx(btn.secondary, className) : cx('inline-flex size-11 flex-shrink-0 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-gray-600 hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-brand-700', className)}
    >
      <Icon key={String(copied)} className={cx('ctv-pop h-4 w-4', copied && 'text-brand-700')} aria-hidden="true" />
      {children && (copied ? 'Copiado' : children)}
      <span className="sr-only" role="status">{copied && !children ? 'Copiado' : ''}</span>
    </button>
  );
};

/** Los datos para transferir, cada uno con su botón de copiar. */
export const BankTransfer: React.FC<{ bank: BankDetails | null; pendingText: string }> = ({ bank, pendingText }) => {
  const ready = bank && bank.configured !== false && bank.bankName?.trim() && bank.accountNumber?.trim() && bank.rut?.trim();
  if (!ready) return <p className="m-0 text-sm text-gray-700">{pendingText}</p>;
  const rows = [
    ['Banco', bank.bankName],
    ['Tipo de cuenta', bank.accountType],
    ['N.º de cuenta', bank.accountNumber],
    ['Titular', bank.accountHolder],
    ['RUT', bank.rut],
    ['Email', bank.email],
  ].filter(([, v]) => v);
  return (
    <>
      <dl className="m-0 divide-y divide-gray-200 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex min-h-11 items-center gap-3">
            <dt className="w-28 flex-shrink-0 text-gray-600">{label}</dt>
            <dd className="m-0 min-w-0 flex-1 font-medium text-gray-900 [overflow-wrap:anywhere]">{value}</dd>
            <CopyButton text={value} label={`Copiar ${label}`} className="-mr-3" />
          </div>
        ))}
      </dl>
      {bank.message && <p className="m-0 mt-3 text-sm text-gray-700">{bank.message}</p>}
    </>
  );
};
