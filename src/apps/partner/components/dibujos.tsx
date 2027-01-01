import React from 'react';
import { Dibujo, type Props } from '../../../shared/components/panel/dibujos';

export { Brote, Comprobante } from '../../../shared/components/panel/dibujos';

/** Refugio de terreno, con su sendero. */
export const Refugio: React.FC<Props> = (props) => (
  <Dibujo {...props}>
    <path d="M31 9h5v8l-5-4z" fill="#7a4a2b" />
    <path d="M10 22v18h28V22L24 10z" fill="#f2d9a6" />
    <path d="M5 24 24 7l19 17-3.5 3.5L24 14 8.500 27.500z" fill="#2f8f83" />
    <path d="M20 40V29h8v11z" fill="#7a4a2b" />
    <path d="M4 41h40" />
  </Dibujo>
);

/** Quien trabaja el terreno, con sombrero de ala. */
export const Persona: React.FC<Props> = (props) => (
  <Dibujo {...props}>
    <path d="M7 43c0-8 7-12 17-12s17 4 17 12z" fill="#2f8f83" />
    <path d="M19 30v4c2 3 8 3 10 0v-4z" fill="#d99c6c" />
    <path d="M15 18v6c0 5 4 9 9 9s9-4 9-9v-6z" fill="#e8b184" />
    <path d="M16 16c0-7 3-11 8-11s8 4 8 11z" fill="#e9b94f" />
    <path d="M4 18c5-3 12-4 20-4s15 1 20 4c-5 3-12 4-20 4S9 21 4 18z" fill="#e9b94f" />
    <path d="M21 26.500c1.500 1.500 4.500 1.500 6 0" />
  </Dibujo>
);

/** Escudo de empresa revisada. */
export const Sello: React.FC<Props> = (props) => (
  <Dibujo {...props}>
    <path d="M24 4c5 4 11 5 17 5 1 17-5 29-17 35C12 38 6 26 7 9c6 0 12-1 17-5z" fill="#6fb0cf" />
    <path d="M24 4c5 4 11 5 17 5 1 17-5 29-17 35z" fill="#3f86ab" stroke="none" />
    <path d="M24 4c5 4 11 5 17 5 1 17-5 29-17 35C12 38 6 26 7 9c6 0 12-1 17-5z" />
    <path d="m16 24 6 6 11-12" stroke="#fff" strokeWidth="4" />
  </Dibujo>
);
