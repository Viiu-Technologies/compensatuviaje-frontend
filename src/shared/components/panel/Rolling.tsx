import React from 'react';
import './Rolling.css';

/** Dos vueltas de cifras: aunque el número sea bajo, siempre se alcanza a ver girar. */
const STRIP = '0123456789'.repeat(2).split('').join('\n');

/** Cifra que gira como un tablero de aeropuerto al entrar y cada vez que cambia. */
const Rolling: React.FC<{ value: string }> = ({ value }) => {
  const chars = [...value];
  return (
    <span className="ctv-roll">
      <span className="sr-only">{value}</span>
      <span aria-hidden="true">
        {chars.map((char, i) => {
          // Desde la derecha: las unidades siguen siendo las mismas al sumar cifras.
          const key = chars.length - i;
          if (!/\d/.test(char)) return <React.Fragment key={key}>{char}</React.Fragment>;
          return (
            <span key={key} className="ctv-roll-digit">
              {char}
              <span><span style={{ '--d': Number(char), '--i': i } as React.CSSProperties}>{STRIP}</span></span>
            </span>
          );
        })}
      </span>
    </span>
  );
};

export default Rolling;
