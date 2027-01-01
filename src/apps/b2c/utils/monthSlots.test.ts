import { describe, expect, it } from 'vitest';
import type { B2CCalculation } from '../services/b2cApi';
import { compensateUrl, monthSlots } from './tripRoutes';

const NOW = new Date(2027, 0, 15);
const trip = (over: Partial<B2CCalculation>) => ({
  id: 'a', type: 'flight', originAirport: 'SCL', destinationAirport: 'PUQ', co2Kg: 100,
  isCompensated: false, date: new Date(2027, 0, 5, 12).toISOString(), ...over,
}) as B2CCalculation;

describe('monthSlots', () => {
  it('entrega doce meses seguidos y termina en el actual', () => {
    const months = monthSlots([], NOW);
    expect(months).toHaveLength(12);
    expect(months[0].id).toBe('2026-02');
    expect(months[11].id).toBe('2027-01');
    expect(months.every((m) => m.trips.length === 0 && m.kg === 0)).toBe(true);
  });

  it('separa lo pendiente de lo compensado dentro del mes', () => {
    const months = monthSlots([trip({}), trip({ id: 'b', co2Kg: 300, isCompensated: true })], NOW);
    expect(months[11].kg).toBe(400);
    expect(months[11].pendingKg).toBe(100);
    expect(months[11].pending.map((t) => t.id)).toEqual(['a']);
  });

  it('retrocede de doce en doce sin repetir meses', () => {
    const months = monthSlots([trip({ date: new Date(2026, 0, 20, 12).toISOString() })], NOW, 1);
    expect(months[0].id).toBe('2025-02');
    expect(months[11].id).toBe('2026-01');
    expect(months[11].trips).toHaveLength(1);
  });

  it('puede mostrar seis meses y retroceder de a seis', () => {
    expect(monthSlots([], NOW, 0, 6).map((m) => m.id)).toEqual(['2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01']);
    expect(monthSlots([], NOW, 1, 6)[5].id).toBe('2026-07');
  });

  it('no cuenta viajes sin fecha válida', () => {
    expect(monthSlots([trip({ date: '' })], NOW).every((m) => m.trips.length === 0)).toBe(true);
  });
});

describe('compensateUrl', () => {
  it('manda un vuelo a la calculadora con su cálculo guardado', () => {
    const url = new URL(compensateUrl([trip({ passengers: 2, roundTrip: true })]), 'http://x');
    expect(url.pathname).toBe('/b2c/calculator');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      origin: 'SCL', destination: 'PUQ', cabin: 'economy', passengers: '2', roundTrip: 'true', calculationId: 'a',
    });
  });

  it('manda un viaje terrestre directo a los proyectos', () => {
    const url = compensateUrl([trip({ type: 'ground', co2Kg: 4.2 } as Partial<B2CCalculation>)]);
    expect(url).toBe('/b2c/projects?calcId=a&kg=4.2');
  });

  it('junta varios viajes, con un máximo de 50', () => {
    const many = Array.from({ length: 60 }, (_, i) => trip({ id: `t${i}`, co2Kg: 1 }));
    const url = new URL(compensateUrl(many), 'http://x');
    expect(url.pathname).toBe('/b2c/projects');
    expect(url.searchParams.get('calcIds')!.split(',')).toHaveLength(50);
    expect(url.searchParams.get('kg')).toBe('50');
  });
});
