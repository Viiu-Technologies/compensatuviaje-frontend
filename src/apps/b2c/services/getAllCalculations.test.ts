import { afterEach, expect, it, vi } from 'vitest';
import { getAllCalculations } from './b2cApi';

vi.mock('./authService', () => ({ default: { getAccessToken: async () => null, getSession: async () => null } }));

afterEach(() => vi.unstubAllGlobals());

const serve = (total: number) => {
  const fetchMock = vi.fn(async (url: string | URL | Request) => {
    const params = new URL(String(url), 'http://x').searchParams;
    const page = Number(params.get('page'));
    const limit = Number(params.get('limit'));
    const count = Math.max(0, Math.min(limit, total - (page - 1) * limit));
    const calculations = Array.from({ length: count }, (_, i) => ({ id: String((page - 1) * limit + i) }));
    return new Response(JSON.stringify({ success: true, calculations, total, stats: {} }), { status: 200 });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

it('pide las páginas que hagan falta y no repite viajes', async () => {
  const fetchMock = serve(230);
  const trips = await getAllCalculations();
  expect(new Set(trips.map((t) => t.id)).size).toBe(230);
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

it('con pocos viajes hace una sola petición', async () => {
  const fetchMock = serve(12);
  expect(await getAllCalculations()).toHaveLength(12);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
