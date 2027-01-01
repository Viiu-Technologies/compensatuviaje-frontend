import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { B2CCalculation } from '../../services/b2cApi';
import MonthChart from './MonthChart';

const NOW = new Date(2027, 0, 15);
const trip = (id: string, month: number, co2Kg: number, isCompensated = false, year = 2026) => ({
  id, type: 'flight', originAirport: 'SCL', destinationAirport: 'PUQ', co2Kg, isCompensated,
  date: new Date(year, month - 1, 5, 12).toISOString(),
}) as B2CCalculation;

const show = (trips: B2CCalculation[]) =>
  render(<MemoryRouter><MonthChart trips={trips} tripTitle={(t) => `Viaje ${t.id}`} now={NOW} /></MemoryRouter>);

const setWide = (matches: boolean) =>
  vi.spyOn(window, 'matchMedia').mockImplementation((media) => ({ matches, media, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList);

afterEach(() => vi.restoreAllMocks());

describe('MonthChart', () => {
  it('el título dice cuál fue el mes con más huella', () => {
    setWide(true);
    show([trip('a', 11, 400), trip('b', 12, 100)]);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Noviembre fue tu mes con más huella');
  });

  it('con dos meses iguales no elige uno', () => {
    setWide(true);
    show([trip('a', 11, 400), trip('b', 12, 400)]);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Tu huella mes a mes');
  });

  it('muestra seis meses con poca historia o en celular, y doce con más', () => {
    setWide(true);
    const short = show([trip('a', 12, 100)]);
    expect(within(screen.getAllByRole('list')[0]).getAllByRole('listitem')).toHaveLength(6);
    short.unmount();

    const long = [trip('a', 12, 100), trip('b', 4, 100)];
    const wide = show(long);
    expect(within(screen.getAllByRole('list')[0]).getAllByRole('listitem')).toHaveLength(12);
    wide.unmount();

    setWide(false);
    show(long);
    expect(within(screen.getAllByRole('list')[0]).getAllByRole('listitem')).toHaveLength(6);
  });

  it('elegir un mes muestra sus viajes y cuánto compensar', () => {
    setWide(true);
    show([trip('a', 11, 400), trip('b', 12, 100), trip('c', 12, 300, true)]);
    expect(screen.getByRole('button', { name: 'Diciembre 2026: 400 kg, 75 % compensado' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: /^Noviembre 2026/ }));
    expect(screen.getByText('Viaje a')).toBeInTheDocument();
    expect(screen.queryByText('Viaje b')).toBeNull();
    expect(screen.getByRole('link', { name: 'Compensar 400 kg' })).toBeInTheDocument();
  });
});
