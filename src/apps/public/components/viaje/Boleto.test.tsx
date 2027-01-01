import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Boleto from './Boleto';
import { boletoDe, compensationUrl, flightFromEstimate, setFlight, type Flight } from '../howItWorks/flight';
import type { EstimateResponse } from '../../services/publicApi';

const vuelo = (passengers: number) =>
  flightFromEstimate(
    {
      status: 'success',
      meta: {
        tripType: 'round_trip', distanceKmOneWay: 10719.66, distanceKmTotal: 21439.33, haulType: 'long',
        route: {
          origin: { code: 'SCL', city: 'Santiago', country: 'Chile' },
          destination: { code: 'MAD', city: 'Madrid', country: 'España' },
        },
      },
      emissions: { kgCO2e: 2509.26 * passengers, tonCO2e: 1, factorUsed: 0.11704, methodology: 'DEFRA 2025', passengers },
    } as EstimateResponse,
    'economy',
  ) as Flight;

const montar = () => render(<MemoryRouter><Boleto /></MemoryRouter>);

describe('Boleto', () => {
  beforeEach(() => setFlight(null));
  afterEach(() => setFlight(null));

  test('sin cálculo se marca como ejemplo y no ofrece compensar', () => {
    montar();
    expect(screen.getByText(/vuelo de ejemplo/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Compensar huella' })).toBeNull();
  });

  test('muestra los datos del vuelo y lleva ese vuelo a compensar', () => {
    const f = vuelo(2);
    montar();
    act(() => setFlight(f));
    const b = boletoDe(f);
    for (const dato of [b.ruta, b.km, b.factor, b.pasajeros as string, b.total]) {
      expect(screen.getAllByText(dato).length).toBeGreaterThan(0);
    }
    expect(screen.queryByText(/vuelo de ejemplo/i)).toBeNull();
    expect(screen.getByRole('link', { name: 'Compensar huella' })).toHaveAttribute('href', compensationUrl(f));
  });

  test('con un pasajero no hay pieza de pasajeros', () => {
    setFlight(vuelo(1));
    montar();
    expect(screen.queryByText('Pasajeros')).toBeNull();
  });
});
