import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import Arboleda from './Arboleda';
import { cuantosDibujar } from './arbol';
import { setFlight, type Flight } from '../howItWorks/flight';

const vuelo = (trees: number | null): Flight => ({
  from: { code: 'SCL', lat: 0, lon: 0 }, to: { code: 'MIA', lat: 0, lon: 0 }, cityFrom: 'Santiago', cityTo: 'Miami',
  km: 1, cabin: 'economy', pax: 1, roundTrip: false, factor: 1, kg: 1, priceCLP: null, methodology: 'DEFRA 2025',
  carKm: null, trees, example: false,
});

describe('Arboleda', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    setFlight(null);
  });

  test('nombra los árboles de la huella', () => {
    setFlight(vuelo(5));
    render(<Arboleda />);
    expect(screen.getByRole('heading')).toHaveTextContent('5 árboles urbanos');
  });

  test('un solo árbol va en singular', () => {
    setFlight(vuelo(1));
    render(<Arboleda />);
    expect(screen.getByRole('heading')).toHaveTextContent('1 árbol urbano');
  });

  test('sin equivalencia no hay cifra ni dibujo, pero el ancla sigue', () => {
    setFlight(vuelo(null));
    const { container } = render(<Arboleda />);
    expect(screen.queryByRole('heading')).toBeNull();
    expect(container.querySelector('#entorno-verde')).not.toBeNull();
  });

  test('en pantallas chicas dibuja 30 como máximo y lo dice', () => {
    expect(cuantosDibujar(42, 390)).toBe(30);
    expect(cuantosDibujar(42, 1440)).toBe(42);
    expect(cuantosDibujar(1050, 1440)).toBe(90);
    setFlight(vuelo(1050));
    render(<Arboleda />);
    expect(screen.getByRole('heading')).toHaveTextContent('1.050 árboles urbanos');
    expect(screen.getByText(/En este dibujo entran/)).toBeInTheDocument();
  });
});
