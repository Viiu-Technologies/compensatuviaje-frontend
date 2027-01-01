import { describe, expect, it } from 'vitest';
import type { B2CCalculation } from '../services/b2cApi';
import { groupByMonth, groupRoutes, mapRoutes } from './tripRoutes';

const trip = (over: Partial<B2CCalculation>): B2CCalculation => ({
  id: Math.random().toString(36), originAirport: 'SCL', destinationAirport: 'LIM', date: '2026-12-10', passengers: 1,
  co2Kg: 300, co2Tons: 0.3, distanceKm: 2460, serviceClass: 'economy', roundTrip: false, isCompensated: false,
  compensatedAt: null, certificateId: null, ...over,
});
const airport = (code: string, lat?: number, lon?: number) => ({ code, name: code, city: code, country: 'X', lat, lon });

describe('groupRoutes', () => {
  it('une la ida y el regreso, y suma solo lo pendiente', () => {
    const [route, ...rest] = groupRoutes([
      trip({}),
      trip({ originAirport: 'LIM', destinationAirport: 'SCL', co2Kg: 310 }),
      trip({ isCompensated: true }),
    ]);
    expect(rest).toHaveLength(0);
    expect(route.trips).toHaveLength(3);
    expect(route.pending).toHaveLength(2);
    expect(route.pendingKg).toBe(610);
  });

  it('deja fuera los viajes terrestres y ordena por cantidad de viajes', () => {
    const routes = groupRoutes([
      trip({ type: 'ground', originAirport: 'GND', destinationAirport: 'GND' }),
      trip({ destinationAirport: 'PUQ' }),
      trip({}), trip({}),
    ]);
    expect(routes.map((r) => r.id)).toEqual(['LIM-SCL', 'PUQ-SCL']);
  });
});

describe('mapRoutes', () => {
  it('omite la ruta si falta un aeropuerto o sus coordenadas', () => {
    const routes = groupRoutes([trip({}), trip({ destinationAirport: 'PUQ' }), trip({ destinationAirport: 'MAD' })]);
    const drawn = mapRoutes(routes, { SCL: airport('SCL', -33, -70), LIM: airport('LIM', -12, -77), MAD: airport('MAD') });
    expect(drawn.map((r) => r.id)).toEqual(['LIM-SCL']);
  });

  it('marca compensada solo si no queda ningún viaje pendiente', () => {
    const places = { SCL: airport('SCL', -33, -70), LIM: airport('LIM', -12, -77) };
    expect(mapRoutes(groupRoutes([trip({ isCompensated: true })]), places)[0].tone).toBe('done');
    expect(mapRoutes(groupRoutes([trip({ isCompensated: true }), trip({})]), places)[0].tone).toBe('pending');
  });
});

describe('groupByMonth', () => {
  it('agrupa del mes más reciente al más antiguo', () => {
    const months = groupByMonth([trip({ date: '2026-11-30' }), trip({ date: '2027-01-01' }), trip({ date: '2026-11-01' })]);
    expect(months.map((m) => m.label)).toEqual(['Enero 2027', 'Noviembre 2026']);
    expect(months[1].trips).toHaveLength(2);
  });

  it('una fecha inválida no rompe la lista y queda al final', () => {
    const months = groupByMonth([trip({ date: '' }), trip({})]);
    expect(months.map((m) => m.label)).toEqual(['Diciembre 2026', 'Sin fecha']);
  });
});
