import { describe, expect, test } from 'vitest';
import { cuadroEn, pesoDeKg, suave, tramo } from './escenas';
import { clipDe, cuadroMasCercano } from './clips';

describe('escenas', () => {
  test('tramo va de 0 a 1 y no se sale', () => {
    expect([tramo(0, 0.2, 0.4), tramo(0.3, 0.2, 0.4), tramo(1, 0.2, 0.4)].map((n) => +n.toFixed(3))).toEqual([0, 0.5, 1]);
    expect(suave(0.5)).toBe(0.5);
  });

  test('el peso de la letra sigue los kg', () => {
    expect(pesoDeKg(250)).toBe(200);
    expect(pesoDeKg(2600)).toBe(900);
    expect(pesoDeKg(9000)).toBe(900);
    expect(pesoDeKg(0)).toBe(200);
    expect(pesoDeKg(1254)).toBeGreaterThan(pesoDeKg(779));
  });

  test('los cuadros van y vuelven sin salirse', () => {
    expect([0, 47, 48, 95, 96].map((t) => cuadroEn(t, 48))).toEqual([0, 47, 47, 0, 0]);
  });
});

describe('clips', () => {
  test('un destino sin clip no usa el de otra ciudad', () => {
    expect(clipDe('BOG')).toBeNull();
    expect(clipDe('LIM')?.base).toBe('/ventanilla/LIM');
  });

  test('mientras carga, usa el cuadro más cercano', () => {
    expect(cuadroMasCercano(['a', undefined, undefined, 'd'], 1)).toBe('a');
    expect(cuadroMasCercano(['a', undefined, undefined, 'd'], 2)).toBe('d');
    expect(cuadroMasCercano([undefined, undefined], 1)).toBeUndefined();
  });
});
