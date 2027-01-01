import React from 'react';

/**
 * Dibujos de los menús: objetos rellenos y con contorno de tinta. El color es
 * el del objeto, no un estado. Aquí van los que usan dos paneles o más.
 */
export type Props = { className?: string; 'aria-hidden'?: boolean | 'true' };

const TINTA = '#073d3d';

export const Dibujo: React.FC<Props & { children: React.ReactNode }> = ({ children, ...rest }) => (
  <svg viewBox="0 0 48 48" width="48" height="48" stroke={TINTA} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" fill="none" {...rest}>
    {children}
  </svg>
);

/** Brote recién plantado. */
export const Brote: React.FC<Props> = (props) => (
  <Dibujo {...props}>
    <path d="M24 36V20" strokeWidth="2.500" />
    <path d="M24 23C12 23 7 16 7 7c11 0 17 6 17 16z" fill="#7dbb4f" />
    <path d="M24 28c0-9 6-14 17-14 0 9-6 14-17 14z" fill="#3f9a4b" />
    <path d="M5 42c3-6 10-8 19-8s16 2 19 8z" fill="#7a4a2b" />
  </Dibujo>
);

/** Comprobante de liquidación con su moneda. */
export const Comprobante: React.FC<Props> = (props) => (
  <Dibujo {...props}>
    <path d="M8 5h25v37l-4-3-4 3-4.500-3-4.500 3-4-3-4 3z" fill="#fffaf0" />
    <path d="M14 13h13M14 20h8" />
    <circle cx="33" cy="30" r="10" fill="#eeae3c" />
    <path d="M36 26.500c-1-1.500-6-1.800-6 1 0 3 6 1.800 6 5 0 3-5 2.600-6.300.8M33 23.500v13" />
  </Dibujo>
);

/** Calculadora de escritorio. */
export const Calculadora: React.FC<Props> = (props) => (
  <Dibujo {...props}>
    <rect x="9" y="4" width="30" height="40" rx="4" fill="#3f86ab" />
    <rect x="14" y="9" width="20" height="9" rx="1.5" fill="#dff0d2" />
    <path d="M26 13.500h4" />
    <path d="M14 23h5v5h-5zM21.500 23h5v5h-5zM14 32h5v6h-5zM21.500 32h5v6h-5z" fill="#fffaf0" strokeWidth="1.500" />
    <path d="M29 23h5v5h-5z" fill="#eeae3c" strokeWidth="1.500" />
    <path d="M29 32h5v6h-5z" fill="#e0714f" strokeWidth="1.500" />
  </Dibujo>
);

/** Certificado con su sello de cinta. */
export const Certificado: React.FC<Props> = (props) => (
  <Dibujo {...props}>
    <rect x="4" y="7" width="40" height="28" rx="2" fill="#fffaf0" />
    <path d="M11 15h20M11 21h13M11 27h9" />
    <path d="m29 32-2 12 6-3 6 3-2-12z" fill="#e0714f" />
    <circle cx="33" cy="28" r="7.500" fill="#eeae3c" />
    <circle cx="33" cy="28" r="3" fill="#fbe3a6" strokeWidth="1.500" />
  </Dibujo>
);

/** Copa de quien llegó arriba. */
export const Copa: React.FC<Props> = (props) => (
  <Dibujo {...props}>
    <path d="M13 11H5c0 9 4 13 10 13M35 11h8c0 9-4 13-10 13" />
    <path d="M12 5h24c0 14-3 23-12 23S12 19 12 5z" fill="#eeae3c" />
    <path d="M18 10c0 6 1 10 3 13" stroke="#fbe3a6" strokeWidth="3" />
    <path d="M21 28h6v8h-6z" fill="#d48f24" />
    <path d="M13 36h22v7H13z" fill="#7a4a2b" />
  </Dibujo>
);

/** Dos globos: pregunta y respuesta. */
export const Conversacion: React.FC<Props> = (props) => (
  <Dibujo {...props}>
    <path d="M20 17h21a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3h-2v7l-8-7H20z" fill="#2f8f83" />
    <path d="M7 5h22a3 3 0 0 1 3 3v15a3 3 0 0 1-3 3H17l-8 7v-7H7a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z" fill="#fffaf0" />
    <path d="M11 13h14M11 19h8" />
  </Dibujo>
);
