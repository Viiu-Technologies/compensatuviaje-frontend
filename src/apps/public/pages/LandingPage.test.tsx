import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LandingPage from './LandingPage';
import FAQ from '../components/FAQ';

vi.mock('../components/Header', () => ({ default: () => null }));
vi.mock('../components/QuickFlightCalculator', () => ({ default: () => <div>calculadora</div> }));
vi.mock('../../../shared/utils/useForceLightTheme', () => ({ useForceLightTheme: () => {} }));
vi.mock('../hooks/useSmoothScroll', () => ({ useSmoothScroll: () => {} }));

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  // Nunca avisa: las secciones diferidas quedan en su espacio reservado.
  class ObservadorMudo {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal('IntersectionObserver', ObservadorMudo);
  vi.stubGlobal('ResizeObserver', ObservadorMudo);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test('las anclas del inicio siguen el orden de la página', () => {
  const { container } = render(<MemoryRouter><LandingPage /></MemoryRouter>);
  const ids = [...container.querySelectorAll('main > [id]')].map((el) => el.id);
  expect(ids).toEqual(['inicio', 'como-funciona', 'entorno-verde', 'proyectos', 'verificar', 'empresas', 'app', 'faq']);
  expect(container.querySelector('#calculadora')).not.toBeNull();
});

test('las preguntas de viajeros son cinco', () => {
  render(<MemoryRouter><FAQ /></MemoryRouter>);
  const preguntas = screen.getAllByRole('button', { hidden: true }).filter((b) => b.textContent?.startsWith('¿'));
  expect(preguntas.map((b) => b.textContent)).toEqual([
    '¿Cómo calculo mi huella de carbono?',
    '¿Qué es la compensación de carbono?',
    '¿Cuánto cuesta compensar un viaje?',
    '¿Recibo un certificado?',
    '¿Mis datos están seguros?',
  ]);
});
