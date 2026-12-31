import { describe, expect, test } from 'vitest';
import { CUADRO, repartirPaneles } from './escenas';

const PANTALLAS: Array<[number, number]> = [[1024, 768], [1366, 768], [1440, 900], [1920, 1080], [2560, 1300]];

describe('repartirPaneles', () => {
  test.each(PANTALLAS)('en %i × %i llena el ancho sin ampliar ningún cuadro', (ancho, alto) => {
    const { destino, vecinas } = repartirPaneles(ancho, alto);
    const todos = [vecinas[0], destino, vecinas[1], vecinas[2]];
    expect(todos[0].x).toBe(0);
    expect(todos[3].x + todos[3].w).toBeCloseTo(ancho);
    todos.forEach((m) => {
      expect(m.w).toBeGreaterThan(100);
      expect(Math.max(m.w / CUADRO.ancho, m.h / CUADRO.alto)).toBeLessThanOrEqual(1);
    });
    expect(destino.w).toBeGreaterThan(vecinas[0].w);
  });

  test('en el celular el destino ocupa toda la pantalla', () => {
    expect(repartirPaneles(390, 844)).toEqual({ destino: { x: 0, y: 0, w: 390, h: 844 }, vecinas: [] });
  });
});
