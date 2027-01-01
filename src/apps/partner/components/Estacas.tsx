import React from 'react';

export interface Paso {
  title: string;
  text?: React.ReactNode;
  state: 'listo' | 'aqui' | 'luego';
  /** El paso actual depende de nuestro equipo, no del partner. */
  waiting?: boolean;
}

const STATE_TEXT = { listo: 'Listo: ', aqui: 'Paso actual: ', luego: '' };

/** Pasos como estacas unidas por una cuerda. */
const Estacas: React.FC<{ label: string; steps: Paso[]; vertical?: boolean }> = ({ label, steps, vertical }) => (
  <ol className="estacas" aria-label={label} data-vertical={vertical || undefined}>
    {steps.map((s) => (
      <li key={s.title} data-paso={s.state} data-espera={s.waiting || undefined} aria-current={s.state === 'aqui' ? 'step' : undefined}>
        <svg viewBox="0 0 14 32" aria-hidden="true">
          <path d={s.state === 'aqui' ? 'M0 0H14V23L7 32L0 23Z' : 'M2 2H12V20L7 27L2 20Z'} />
        </svg>
        <strong><span className="sr-only">{STATE_TEXT[s.state]}</span>{s.title}</strong>
        {s.text}
      </li>
    ))}
  </ol>
);

export default Estacas;
