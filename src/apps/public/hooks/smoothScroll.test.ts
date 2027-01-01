import { expect, test } from 'vitest';
import { impulsoDelDedo, limitarGesto } from './smoothScroll';
import { perseguir } from '../components/viaje/escenas';

test('un gesto fuerte no adelanta el destino más allá del máximo', () => {
  expect(limitarGesto(3000, 100, 100, 250)).toBe(250);
  expect(limitarGesto(100, 300, 100, 250)).toBe(50);
  expect(limitarGesto(-3000, 1000, 1000, 250)).toBe(-250);
});

test('con el máximo alcanzado el gesto sigue siendo de Lenis', () => {
  expect(limitarGesto(100, 350, 100, 250)).toBeGreaterThan(0);
});

test('un gesto durante un salto programado retoma el control desde lo que se ve', () => {
  expect(9000 + limitarGesto(100, 9000, 500, 250)).toBe(750);
});

test('el impulso sigue la velocidad del dedo, con tope, y es cero si se detuvo antes de soltar', () => {
  const dedo = (delta: number) => [0, 16, 32, 48].map((t) => ({ t, delta }));
  expect(impulsoDelDedo(dedo(16), 50, 700)).toBeCloseTo(325);
  expect(impulsoDelDedo(dedo(90), 50, 700)).toBe(700);
  expect(impulsoDelDedo(dedo(-90), 50, 700)).toBe(-700);
  expect(impulsoDelDedo(dedo(90), 400, 700)).toBe(0);
});

test('si el scroll salta al final, la escena se reproduce a su ritmo', () => {
  let q = 0;
  for (let t = 0; t < 1000; t += 16) q = perseguir(q, 1, 16, 2000);
  expect(q).toBeCloseTo(0.504, 2);
  expect(perseguir(0.99, 1, 100, 2000)).toBe(1);
});
