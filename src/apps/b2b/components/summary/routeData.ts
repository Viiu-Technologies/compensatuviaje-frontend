import type { FlightRoute } from '../../services/batchService';
import { monthlyPoints, type MonthPoint } from './summaryData';

/** El aeropuerto con más tramos va primero: la ruta se lee y se dibuja desde la base de la empresa. */
export const fromHub = (routes: FlightRoute[]): FlightRoute[] => {
  const degree = new Map<string, number>();
  for (const r of routes) for (const p of [r.from, r.to]) degree.set(p.code, (degree.get(p.code) ?? 0) + 1);
  return routes.map((r) => (degree.get(r.to.code)! > degree.get(r.from.code)! ? { ...r, from: r.to, to: r.from } : r));
};

/** El aeropuerto del que salen todos los tramos, si existe. Con un solo tramo no hace falta. */
export const commonHub = (routes: FlightRoute[]): string | null =>
  routes.length > 1 && routes.every((r) => r.from.code === routes[0].from.code) ? routes[0].from.name : null;

export const routeName = (r: FlightRoute) => `${r.from.name} – ${r.to.name}`;

/** Tramos de un mes ("2026-10") o de toda la historia, de mayor a menor emisión. */
export const routesIn = (routes: FlightRoute[], month: string | null): FlightRoute[] =>
  (month === null
    ? [...routes]
    : routes.flatMap((r) => {
        const m = r.months.find((x) => x.month === month);
        return m ? [{ ...r, flights: m.flights, passengers: m.passengers, kg: m.kg }] : [];
      })
  ).sort((a, b) => b.kg - a.kg);

export const routeMonths = (routes: FlightRoute[]): MonthPoint[] =>
  monthlyPoints(routes.flatMap((r) => r.months.map((m) => ({
    periodMonth: `${m.month}-01`,
    emissionsTco2: m.kg / 1000,
    flightsCount: m.flights,
  } as Parameters<typeof monthlyPoints>[0][number]))));

/** Grosor en píxeles. El área pintada crece con la emisión, no el ancho: así el menor no desaparece. */
export const routeWidth = (kg: number, maxKg: number) => (maxKg > 0 ? 2 + 7 * Math.sqrt(Math.max(kg, 0) / maxKg) : 2);

/** El primero de la lista si de verdad supera al resto; con empate no hay ganador. */
export const leader = <T,>(list: T[], value: (item: T) => number): T | null => {
  const max = Math.max(0, ...list.map(value));
  const winners = list.filter((item) => value(item) === max);
  return max > 0 && winners.length === 1 ? winners[0] : null;
};
