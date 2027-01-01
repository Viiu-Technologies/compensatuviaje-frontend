import { describe, expect, test } from 'vitest';
import { boletoDe, compensationUrl, flightFromEstimate, type Flight } from './flight';
import type { EstimateResponse } from '../../services/publicApi';

const respuesta = (extra: Partial<EstimateResponse> = {}): EstimateResponse => ({
  status: 'success',
  meta: {
    tripType: 'round_trip',
    distanceKmOneWay: 10719.66,
    distanceKmTotal: 21439.33,
    haulType: 'long',
    route: {
      origin: { code: 'SCL', city: 'Santiago', country: 'Chile' },
      destination: { code: 'MAD', city: 'Madrid', country: 'España' },
    },
  },
  emissions: { kgCO2e: 5018.52, tonCO2e: 5.02, factorUsed: 0.11704, methodology: 'DEFRA 2025', passengers: 2 },
  equivalencies: { trees: 84, carKm: 1, sources: { trees: '', carKm: '' } },
  ...extra,
});
const vuelo = (extra?: Partial<EstimateResponse>) => flightFromEstimate(respuesta(extra), 'economy') as Flight;
const numero = (texto: string) => Number(texto.replace(/[^\d,]/g, '').replace(',', '.'));

describe('vuelo del viaje', () => {
  test('lleva ciudades y árboles del backend', () => {
    expect(vuelo()).toMatchObject({ cityFrom: 'Santiago', cityTo: 'Madrid', trees: 84 });
  });

  test('sin equivalencias no inventa árboles', () => {
    expect(vuelo({ equivalencies: undefined }).trees).toBeNull();
  });

  test('los datos del boleto, multiplicados, dan el total', () => {
    const b = boletoDe(vuelo());
    expect(b.ruta).toBe('SCL ⇄ MAD');
    expect(b.pasajeros).toBe('× 2');
    const cuenta = numero(b.km) * numero(b.factor) * 2;
    expect(Math.abs(cuenta - numero(b.total)) / numero(b.total)).toBeLessThan(0.001);
  });

  test('con un pasajero no hay pieza de pasajeros', () => {
    const r = respuesta();
    r.emissions!.passengers = 1;
    r.meta!.tripType = 'one_way';
    const b = boletoDe(flightFromEstimate(r, 'economy') as Flight);
    expect(b.pasajeros).toBeNull();
    expect(b.ruta).toBe('SCL → MAD');
  });

  test('compensar conserva el vuelo', () => {
    const url = new URL(compensationUrl(vuelo()), 'https://x.cl');
    expect(url.pathname).toBe('/b2c/calculator');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      origin: 'SCL', destination: 'MAD', cabin: 'economy', passengers: '2', roundTrip: 'true',
    });
  });
});
