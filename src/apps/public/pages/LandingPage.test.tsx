import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { fireEvent, render, renderHook, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LandingPage from './LandingPage';
import EnterpriseSuite from '../components/EnterpriseSuite';
import FAQ from '../components/FAQ';
import { asientoEn } from '../components/empresas/equipo';
import { factorOf } from '../components/factorBench/model';
import { setFlight, useFlight } from '../components/howItWorks/flight';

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

test('el panel de empresas calcula la huella del equipo con el vuelo y la tabla DEFRA', () => {
  setFlight(null);
  const { container } = render(<MemoryRouter><EnterpriseSuite /></MemoryRouter>);
  const { km, kg } = ejemplo();
  const anuncio = () => container.querySelector('[aria-live]')?.textContent;
  const cl = (n: number) => n.toLocaleString('es-CL', { maximumFractionDigits: 0 });
  expect(container).toHaveTextContent('Vuelo de ejemplo');
  expect(container).toHaveTextContent(`${cl(km)} km`);
  expect(anuncio()).toBe(`${cl(kg * 3)} kg de CO₂e para 3 personas`);
  expect(container).toHaveTextContent(`Tres personas de tu equipo, de Santiago a Punta Arenas${cl(kg * 3)} kg CO₂e`);

  fireEvent.change(screen.getByRole('slider', { name: 'Personas que viajan' }), { target: { value: '5' } });
  fireEvent.click(screen.getByRole('checkbox', { name: 'Ida y vuelta' }));
  expect(anuncio()).toBe(`${cl(kg * 5 * 2)} kg de CO₂e para 5 personas`);

  fireEvent.click(screen.getByRole('radio', { name: 'Ejecutiva' }));
  expect(anuncio()).toBe(`${cl(km * 2 * 5 * factorOf(km, 'business'))} kg de CO₂e para 5 personas`);
});

test('los asientos se cuentan por columnas desde la nariz', () => {
  expect(asientoEn(0, 0, 400, 160)).toBe(1);
  expect(asientoEn(45, 0, 400, 160)).toBe(5);
  expect(asientoEn(400, 160, 400, 160)).toBe(40);
});
