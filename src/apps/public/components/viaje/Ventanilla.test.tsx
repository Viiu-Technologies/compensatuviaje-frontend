import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Ventanilla from './Ventanilla';
import { flightFromEstimate, setFlight } from '../howItWorks/flight';
import type { EstimateResponse } from '../../services/publicApi';

vi.mock('../QuickFlightCalculator', () => ({ default: () => <div>calculadora</div> }));

const pedidos: string[] = [];
class ImagenFalsa {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  width = 540;
  height = 800;
  set src(url: string) {
    pedidos.push(url);
    setTimeout(() => this.onload?.(), 5);
  }
}

const conMovimiento = (si: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('no-preference') ? si : query.includes('reduce') ? !si : false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));

const volarA = (code: string, city: string) =>
  setFlight(
    flightFromEstimate(
      {
        status: 'success',
        meta: {
          tripType: 'one_way',
          distanceKmOneWay: 6657.73,
          distanceKmTotal: 6657.73,
          haulType: 'long',
          route: {
            origin: { code: 'SCL', city: 'Santiago', country: 'Chile' },
            destination: { code, city, country: '' },
          },
        },
        emissions: { kgCO2e: 779.22, tonCO2e: 0.78, factorUsed: 0.11704, methodology: 'DEFRA 2025', passengers: 1 },
        equivalencies: { trees: 13, carKm: 1, sources: { trees: '', carKm: '' } },
      } as EstimateResponse,
      'economy',
    ),
  );

const montar = () => render(<MemoryRouter><Ventanilla /></MemoryRouter>);

describe('Ventanilla', () => {
  beforeEach(() => {
    pedidos.length = 0;
    vi.stubGlobal('Image', ImagenFalsa);
    // jsdom no dibuja: sin contexto, el componente sigue funcionando.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    conMovimiento(true);
    setFlight(null);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test('muestra el titular y la calculadora desde el primer render', () => {
    montar();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('¿Cuánto pesa tu próximo vuelo?');
    expect(screen.getByText('calculadora')).toBeInTheDocument();
  });

  test('el video se puede pausar y reanudar', () => {
    montar();
    fireEvent.click(screen.getByRole('button', { name: 'Pausar video' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir video' }));
    expect(screen.getByRole('button', { name: 'Pausar video' })).toBeInTheDocument();
  });

  test('con movimiento reducido no hay video y la cifra final ya está', () => {
    conMovimiento(false);
    const { container } = montar();
    expect(screen.queryByRole('button', { name: /video/ })).toBeNull();
    expect(container.querySelector('.vt-kg')).toHaveTextContent('274');
    expect(screen.getByText('Lo mismo que recorrer 1.640 km en auto.')).toBeInTheDocument();
  });

  test('tras varios cambios seguidos queda el último destino', async () => {
    const { container } = montar();
    act(() => volarA('MIA', 'Miami'));
    act(() => volarA('MAD', 'Madrid'));
    await waitFor(() => expect(container.querySelector('canvas')).toHaveAttribute('data-vista', 'MAD'), { timeout: 3000 });
  });

  test('un destino sin vista propia no pide imágenes de otra ciudad', async () => {
    volarA('BOG', 'Bogotá');
    const { container } = montar();
    await waitFor(() => expect(container.querySelector('canvas')).toHaveAttribute('data-vista', 'BOG'));
    expect(pedidos).toEqual([]);
  });
});
