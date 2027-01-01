import { describe, expect, it } from 'vitest';
import { WORLD, boundsOf, fitView, mixView, nearest, project, routePoints, worldCopies, type MapPlace } from './mapMath';

const SCL: MapPlace = { code: 'SCL', lat: -33.393, lon: -70.7858 };
const PUQ: MapPlace = { code: 'PUQ', lat: -53.0026, lon: -70.8546 };
const MAD: MapPlace = { code: 'MAD', lat: 40.4719, lon: -3.5626 };
const SYD: MapPlace = { code: 'SYD', lat: -33.9461, lon: 151.1772 };

describe('project', () => {
  it('pone el cruce del ecuador y Greenwich en el centro', () => {
    const [x, y] = project(0, 0);
    expect(x).toBeCloseTo(WORLD / 2);
    expect(y).toBeCloseTo(WORLD / 2);
  });

  it('el sur queda más abajo que el norte', () => {
    expect(project(-53, -70)[1]).toBeGreaterThan(project(40, -70)[1]);
  });

  it('no se va al infinito en los polos', () => {
    expect(Number.isFinite(project(90, 0)[1])).toBe(true);
    expect(Number.isFinite(project(-90, 0)[1])).toBe(true);
  });
});

describe('routePoints', () => {
  it('empieza y termina en los aeropuertos', () => {
    const points = routePoints(SCL, MAD);
    const from = project(SCL.lat, SCL.lon);
    const to = project(MAD.lat, MAD.lon);
    expect(points[0][0]).toBeCloseTo(from[0], 3);
    expect(points[0][1]).toBeCloseTo(from[1], 3);
    expect(points[points.length - 1][0]).toBeCloseTo(to[0], 3);
    expect(points[points.length - 1][1]).toBeCloseTo(to[1], 3);
  });

  it('cruza el Pacífico sin saltar de un borde al otro', () => {
    const points = routePoints(SCL, SYD);
    const jumps = points.slice(1).map((p, i) => Math.abs(p[0] - points[i][0]));
    expect(Math.max(...jumps)).toBeLessThan(WORLD / 8);
    expect(points[points.length - 1][0]).toBeLessThan(0);
  });

  it('dos aeropuertos en el mismo punto no dan NaN', () => {
    expect(routePoints(SCL, SCL).flat().every(Number.isFinite)).toBe(true);
  });
});

describe('nearest', () => {
  it('acerca una ruta un mundo entero, sin deformarla', () => {
    const points = routePoints(SYD, MAD);
    const moved = nearest(points, project(0, -70)[0]);
    expect((moved[0][0] - points[0][0]) % WORLD).toBeCloseTo(0);
    expect(moved[5][0] - moved[0][0]).toBeCloseTo(points[5][0] - points[0][0]);
  });
});

describe('fitView', () => {
  it('deja la ruta completa dentro del recuadro con su margen', () => {
    const b = boundsOf(routePoints(SCL, MAD));
    const view = fitView(b, 480, 320, 40);
    expect((b.maxX - b.minX) * view.k).toBeLessThanOrEqual(400 + 1e-6);
    expect((b.maxY - b.minY) * view.k).toBeLessThanOrEqual(240 + 1e-6);
  });

  it('una ruta vertical como Santiago a Punta Arenas también cabe', () => {
    const b = boundsOf(routePoints(SCL, PUQ));
    const view = fitView(b, 480, 320, 40);
    expect((b.maxY - b.minY) * view.k).toBeLessThanOrEqual(240 + 1e-6);
    expect(Number.isFinite(view.k)).toBe(true);
  });

  it('una ruta muy corta no se acerca más que minSpan', () => {
    const b = boundsOf([[100, 100], [101, 101]]);
    expect(fitView(b, 400, 400, 0, 800).k).toBeCloseTo(0.5);
  });
});

describe('mixView y worldCopies', () => {
  it('parte en un encuadre y termina en el otro', () => {
    const a = { x: 0, y: 0, k: 0.1 };
    const b = { x: 10, y: 20, k: 0.4 };
    expect(mixView(a, b, 0)).toEqual(a);
    expect(mixView(a, b, 1).k).toBeCloseTo(0.4);
    expect(mixView(a, b, 0.5).k).toBeCloseTo(0.2);
  });

  it('repite el mundo solo cuando el encuadre se sale', () => {
    expect(worldCopies({ x: project(0, -70)[0], y: 0, k: 1 }, 500)).toEqual([0]);
    expect(worldCopies({ x: 0, y: 0, k: 0.1 }, 500)).toEqual([-1, 0]);
  });

  it('al ver Europa incluye la copia donde están Eurasia y África', () => {
    expect(worldCopies({ x: project(40, -3.5)[0], y: 0, k: 0.1 }, 500)).toEqual([0, 1]);
  });
});
