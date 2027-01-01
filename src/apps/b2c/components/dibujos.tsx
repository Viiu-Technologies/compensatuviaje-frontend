import React from 'react';
import { Dibujo, type Props } from '../../../shared/components/panel/dibujos';

/** Ventanilla de avión con cielo y nube. */
export const Ventanilla: React.FC<Props> = (props) => (
  <Dibujo {...props}>
    <rect x="8" y="3" width="32" height="42" rx="15" fill="#fffaf0" />
    <rect x="13" y="8" width="22" height="32" rx="11" fill="#8cc7e0" />
    <path d="M13.500 29c3-4 7-4 9-1 3-4 8-3 12 1-1 7-5 11-10.500 11S14.500 36 13.500 29z" fill="#fff" strokeWidth="1.500" />
    <circle cx="27" cy="17" r="3.500" fill="#eeae3c" strokeWidth="1.500" />
  </Dibujo>
);

/** Maleta con etiquetas de viaje. */
export const Maleta: React.FC<Props> = (props) => (
  <Dibujo {...props}>
    <path d="M17 13V6h14v7" strokeWidth="2.500" />
    <rect x="5" y="13" width="38" height="27" rx="4" fill="#e0714f" />
    <path d="M12 13h5v27h-5zM31 13h5v27h-5z" fill="#7a4a2b" />
    <circle cx="24" cy="26" r="4.500" fill="#fbe3a6" />
    <path d="M12 40v3M36 40v3" strokeWidth="3" />
  </Dibujo>
);

/** Árbol crecido: el proyecto que se elige. */
export const Arbol: React.FC<Props> = (props) => (
  <Dibujo {...props}>
    <path d="M21 27h6l1 15h-8z" fill="#7a4a2b" />
    <path d="M24 4c6 0 9 4 9 7 5 0 9 4 9 9 0 6-5 9-10 9H16C11 29 6 26 6 20c0-5 4-9 9-9 0-3 3-7 9-7z" fill="#3f9a4b" />
    <path d="M14 19c0-3 2-4 4-4M22 12c1-2 3-3 5-2" stroke="#a8d977" strokeWidth="3" />
    <path d="M6 43h36" />
  </Dibujo>
);

/** Bloques enlazados: el certificado guardado en cadena. */
export const Bloques: React.FC<Props> = (props) => (
  <Dibujo {...props}>
    <path d="m24 4 10 5.500v11L24 26l-10-5.500v-11z" fill="#6fb0cf" />
    <path d="m14 9.500 10 5.500 10-5.500M24 15v11" />
    <path d="m13 23 10 5.500v11L13 45 3 39.500v-11z" fill="#eeae3c" />
    <path d="M3 28.500 13 34l10-5.500M13 34v11" />
    <path d="m35 23 10 5.500v11L35 45l-10-5.500v-11z" fill="#2f8f83" />
    <path d="M25 28.500 35 34l10-5.500M35 34v11" />
  </Dibujo>
);

/** Pasaporte: los datos de quien viaja. */
export const Pasaporte: React.FC<Props> = (props) => (
  <Dibujo {...props}>
    <path d="M14 8 35 3v36l-5 4" fill="#fffaf0" />
    <rect x="9" y="8" width="26" height="36" rx="3" fill="#2f6f8a" />
    <circle cx="22" cy="22" r="7" fill="#fbe3a6" />
    <path d="M15 22h14M22 15c-4 4-4 10 0 14 4-4 4-10 0-14z" strokeWidth="1.500" />
    <path d="M16 36h12" stroke="#fbe3a6" strokeWidth="2.500" />
  </Dibujo>
);
