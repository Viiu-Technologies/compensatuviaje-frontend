import type { UnitMark } from '../ciclo';

/** Lo que entrega cada proyecto, con la base en (0, 0) y unas 17 unidades de alto. */
export const MARCAS: Record<UnitMark, string> = {
  arbol: 'M-.9 0L-.5 -7H.5L.9 0ZM-5 -9a5 3.6 0 1 0 10 0a5 3.6 0 1 0 -10 0ZM-3.6 -13.4a3.6 3.2 0 1 0 7.2 0a3.6 3.2 0 1 0 -7.2 0Z',
  kilo: 'M-5.5 0Q-7 -6 -3 -10.5L-4.4 -14H4.4L3 -10.5Q7 -6 5.5 0Z',
  agua: 'M0 -17Q6 -9 6 -5.6A6 5.6 0 0 1 -6 -5.6Q-6 -9 0 -17Z',
  hectarea: 'M-6 0Q-5.5 -8 -8 -12Q-3.5 -9 -2.6 -4Q-2 -12 0 -17Q2 -12 2.6 -4Q3.5 -9 8 -12Q5.5 -8 6 0Z',
  unidad: 'M-6 0V-9L-3 -13H7V-4L4 0Z',
};
