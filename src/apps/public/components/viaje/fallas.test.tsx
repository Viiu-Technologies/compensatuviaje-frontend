import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Arboleda from './Arboleda';
import Boleto from './Boleto';
import Ventanilla from './Ventanilla';
import { getSectionScroller } from '../../hooks/smoothScroll';
import { setFlight } from '../howItWorks/flight';

vi.mock('../QuickFlightCalculator', () => ({ default: () => <div>calculadora</div> }));

let movimiento = true;
const oyentes = new Set<() => void>();

beforeEach(() => {
  movimiento = true;
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return query.includes('no-preference') && movimiento;
    },
    media: query,
    addEventListener: (_: string, f: () => void) => oyentes.add(f),
    removeEventListener: (_: string, f: () => void) => oyentes.delete(f),
  }));
  vi.stubGlobal('IntersectionObserver', class {
    observe() {}
    disconnect() {}
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  setFlight(null);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  oyentes.clear();
});

test('al girar el teléfono la cifra final reemplaza al conteo en cero', async () => {
  const { container } = render(<MemoryRouter><Ventanilla /></MemoryRouter>);
  await act(() => new Promise((ok) => setTimeout(ok, 60)));
  expect(container.querySelector('.vt-kg')).toHaveTextContent(/^0 kg/);
  movimiento = false;
  act(() => oyentes.forEach((f) => f()));
  expect(container.querySelector('.vt-kg')).toHaveTextContent(/^274 kg/);
});

test('las anclas de las escenas llegan cuando ya hay algo que ver', () => {
  const ir = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  const { container } = render(<MemoryRouter><Boleto animado="scroll" id="como-funciona" /><Arboleda /></MemoryRouter>);
  for (const id of ['como-funciona', 'entorno-verde']) {
    Object.defineProperty(container.querySelector(`#${id}`), 'offsetHeight', { value: window.innerHeight + 1000 });
    getSectionScroller(id)?.('auto');
    expect(ir).toHaveBeenLastCalledWith({ top: 900, behavior: 'auto' });
  }
});
