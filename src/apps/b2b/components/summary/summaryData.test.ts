import { describe, expect, it } from 'vitest';
import type { MonthlySummary, UploadBatch, UploadBatchDetail } from '../../services/batchService';
import { monthlyPoints, pendingItems } from './summaryData';

const month = (periodMonth: string, emissionsTco2: number, flightsCount = 1) =>
  ({ periodMonth, emissionsTco2, flightsCount, passengers: 1, distanceKm: 1, coveragePct: 100 }) as MonthlySummary;
const batch = (status: UploadBatch['status'], rowsFailed: number, filename = 'a.csv') =>
  ({ id: filename, filename, status, metrics: { rowsTotal: 5, rowsSuccess: 5 - rowsFailed, rowsFailed, totalTonsCO2e: 1 } }) as UploadBatch;

describe('monthlyPoints', () => {
  it('suma el mismo mes de varias planillas y rellena los meses sin vuelos', () => {
    const points = monthlyPoints([month('2026-11-01T00:00:00.000Z', 2), month('2027-01-01T00:00:00.000Z', 1), month('2026-11-01T00:00:00.000Z', 3, 2)]);
    expect(points.map((p) => [p.key, p.tons, p.flights])).toEqual([['2026-11', 5, 3], ['2026-12', 0, 0], ['2027-01', 1, 1]]);
  });

  it('muestra como máximo los últimos 12 meses', () => {
    const points = monthlyPoints([month('2024-01-01T00:00:00.000Z', 2), month('2026-03-01T00:00:00.000Z', 1)]);
    expect(points).toHaveLength(12);
    expect(points[0].key).toBe('2025-04');
  });

  it('sin planillas no hay puntos', () => expect(monthlyPoints([])).toEqual([]));
});

describe('pendingItems', () => {
  it('separa filas con error, planillas fallidas, vuelos sin fecha y documentos', () => {
    const detail = { ...batch('done', 0), metrics: { rowsWithoutDate: 2 } } as unknown as UploadBatchDetail;
    const items = pendingItems([batch('done', 3), batch('failed', 5, 'b.csv'), batch('done', 0, 'c.csv')], [detail], {
      total: 1, required: 1, uploaded: 0, completionPercentage: 0, isValid: false,
    });
    expect(items.map((i) => i.title)).toEqual([
      '3 filas quedaron fuera de a.csv',
      'No pudimos usar b.csv',
      '2 vuelos no traían fecha',
      'Falta 1 documento obligatorio',
    ]);
  });

  it('no inventa pendientes cuando todo está completo', () => {
    expect(pendingItems([batch('done', 0)], [], { total: 1, required: 1, uploaded: 1, completionPercentage: 100, isValid: true })).toEqual([]);
  });
});
