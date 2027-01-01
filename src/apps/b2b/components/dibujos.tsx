import React from 'react';
import { Dibujo, type Props } from '../../../shared/components/panel/dibujos';

/** Carta desplegada con la ruta trazada. */
export const Carta: React.FC<Props> = (props) => (
  <Dibujo {...props}>
    <path d="m4 11 13-5 14 5 13-5v31l-13 5-14-5-13 5z" fill="#f2d9a6" />
    <path d="M17 6v31l14 5V11z" fill="#bfe0d6" />
    <path d="M10 31c5-10 12-3 16-9s5-6 11-6" strokeDasharray="1 4.500" strokeWidth="2.500" />
    <circle cx="10" cy="31" r="2.500" fill="#fffaf0" />
    <circle cx="37.500" cy="16" r="3.500" fill="#e0714f" />
  </Dibujo>
);

/** Avión de pasajeros en ascenso. */
export const Avion: React.FC<Props> = (props) => (
  <Dibujo {...props}>
    <path d="m21 21-15-7 4-4 20 3zM27 27l7 15 4-4-3-20z" fill="#3f86ab" />
    <path d="m12 32-7-2 3-3 8 1zM16 36l2 7 3-3-1-8z" fill="#3f86ab" />
    <path d="M11 37c-2-2 2-8 7-13L32 10c4-4 9-6 11-5s-1 7-5 11L24 30c-5 5-11 9-13 7z" fill="#fffaf0" />
    <path d="m35 9 4 4" stroke="#3f86ab" strokeWidth="3" />
  </Dibujo>
);

/** Dos personas del equipo. */
export const Equipo: React.FC<Props> = (props) => (
  <Dibujo {...props}>
    <path d="M23 42c0-8 4-12 10-12s11 4 11 12z" fill="#e0714f" />
    <circle cx="33" cy="20" r="7" fill="#d99c6c" />
    <path d="M26 19c0-6 3-8 7-8s7 3 7 8c-4 0-6-1-8-3-1 2-3 3-6 3z" fill="#5f3920" />
    <path d="M3 43c0-9 5-14 13-14s13 5 13 14z" fill="#2f8f83" />
    <circle cx="16" cy="18" r="8" fill="#e8b184" />
    <path d="M8 18c-1-8 3-12 8-12s9 4 8 12c-2-1-3-3-3-5-3 2-8 2-10 1 0 2-1 3-3 4z" fill="#7a4a2b" />
  </Dibujo>
);

/** Carpeta con papeles. */
export const Carpeta: React.FC<Props> = (props) => (
  <Dibujo {...props}>
    <path d="M5 11a2 2 0 0 1 2-2h11l4 5h17a2 2 0 0 1 2 2v23H5z" fill="#d48f24" />
    <path d="M11 17h25v16H11z" fill="#fffaf0" />
    <path d="M16 22h12" />
    <path d="M3 26h42l-4 15H7z" fill="#eeae3c" />
  </Dibujo>
);

/** Edificio de la empresa. */
export const Edificio: React.FC<Props> = (props) => (
  <Dibujo {...props}>
    <path d="M26 18h16v25H26z" fill="#f2d9a6" />
    <path d="M7 5h21v38H7z" fill="#6fb0cf" />
    <path d="M12 11h4v4h-4zM20 11h4v4h-4zM12 20h4v4h-4zM20 20h4v4h-4zM33 25h4v4h-4zM33 34h4v4h-4z" fill="#fffaf0" strokeWidth="1.500" />
    <path d="M14 43V31h7v12z" fill="#7a4a2b" />
    <path d="M3 43h42" />
  </Dibujo>
);

/** Perillas de ajuste. */
export const Ajustes: React.FC<Props> = (props) => (
  <Dibujo {...props}>
    <rect x="5" y="6" width="38" height="36" rx="4" fill="#dfe6df" />
    <path d="M14 12v24M24 12v24M34 12v24" strokeWidth="2.500" />
    <circle cx="14" cy="28" r="4.500" fill="#e0714f" />
    <circle cx="24" cy="18" r="4.500" fill="#eeae3c" />
    <circle cx="34" cy="30" r="4.500" fill="#2f8f83" />
  </Dibujo>
);
