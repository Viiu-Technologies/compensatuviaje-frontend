import { describe, expect, it } from 'vitest';
import { firstInvalid, missingIn, SECCIONES } from './formulario';

describe('formulario de proyecto', () => {
  it('cuenta lo que falta por sección', () => {
    const errors = { name: 'x', code: 'x', photos: 'x' };
    expect(SECCIONES.map((s) => missingIn(errors, s))).toEqual([2, 0, 0, 1]);
  });

  it('lleva al primer error en el orden de la pantalla', () => {
    expect(firstInvalid({ capacity_total: 'x', provider_cost_unit_clp: 'x', impact_unit_type: 'x' })).toBe('impact_unit_type');
    expect(firstInvalid({})).toBeUndefined();
  });
});
