import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { fireEvent, render, renderHook, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LandingPage from './LandingPage';
import EnterpriseSuite from '../components/EnterpriseSuite';
import FAQ from '../components/FAQ';
import { boletoDe, setFlight, useFlight } from '../components/howItWorks/flight';

const ejemplo = () => renderHook(() => useFlight()).result.current;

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
    '¿Qué hacen con mis datos?',
  ]);
});

test('las pestañas de preguntas se recorren con las flechas y anuncian la elegida', () => {
  render(<MemoryRouter><FAQ /></MemoryRouter>);
  const viajeros = screen.getByRole('tab', { name: 'Viajeros' });
  expect(viajeros).toHaveAttribute('aria-selected', 'true');
  fireEvent.keyDown(viajeros, { key: 'ArrowRight' });
  const empresas = screen.getByRole('tab', { name: 'Empresas' });
  expect(empresas).toHaveAttribute('aria-selected', 'true');
  expect(empresas).toHaveFocus();
  expect(viajeros).toHaveAttribute('tabindex', '-1');
  expect(screen.getByRole('tabpanel', { name: 'Empresas' })).toHaveTextContent('¿Cómo calculo la huella corporativa?');
});

test('el panel de empresas muestra la cuenta del vuelo, no métricas inventadas', () => {
  setFlight(null);
  const { container } = render(<MemoryRouter><EnterpriseSuite /></MemoryRouter>);
  const cifras = [...container.querySelectorAll('.es-m-val')].map((el) => el.textContent);
  const { km, factor, total } = boletoDe(ejemplo());
  expect(cifras).toEqual([km, factor, `${total} kg`]);
  expect(container).toHaveTextContent('Vuelo de ejemplo');
});
