import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CalculatorPage from './CalculatorPage';
import MethodologyPage from './MethodologyPage';
import { estimateEmissions, getMethodology } from '../services/publicApi';

vi.mock('../components/Header', () => ({ default: () => null }));
vi.mock('../components/Footer', () => ({ default: () => null }));
vi.mock('../components/factorRings/FactorRings', () => ({ default: () => <div>anillos</div> }));
vi.mock('../../auth/context/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('../../../shared/utils/useForceLightTheme', () => ({ useForceLightTheme: () => {} }));
vi.mock('../services/publicApi', async (original) => ({
  ...(await original<typeof import('../services/publicApi')>()),
  estimateEmissions: vi.fn(),
  getMethodology: vi.fn(),
}));

const LIMA = {
  status: 'success',
  meta: {
    tripType: 'one_way',
    distanceKmOneWay: 2461.89,
    distanceKmTotal: 2461.89,
    haulType: 'Short-haul',
    route: {
      origin: { code: 'SCL', city: 'Santiago', country: 'Chile' },
      destination: { code: 'LIM', city: 'Lima', country: 'Perú' },
    },
  },
  emissions: {
    kgCO2e: 309.61,
    tonCO2e: 0.30961,
    factorUsed: 0.12576,
    methodology: 'DEFRA 2025',
    passengers: 1,
    withoutRf: { kgCO2e: 183.02, tonCO2e: 0.18302, factorUsed: 0.07434 },
  },
  equivalencies: { trees: 5, carKm: 1800, sources: { trees: 'EPA', carKm: 'EPA' } },
  pricing: { fromPricePerTonCLP: 14000, fromTotalCLP: 4335 },
} as const;

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.mocked(getMethodology).mockResolvedValue({} as never);
});
afterEach(() => vi.restoreAllMocks());

const montar = () => render(<MemoryRouter><CalculatorPage /></MemoryRouter>);

// Va primero: el vuelo se guarda fuera de la página y aquí todavía no hay ninguno.
test('sin conexión hay un error y el boleto se declara como ejemplo', async () => {
  vi.mocked(estimateEmissions).mockRejectedValue(new Error('sin red'));
  montar();
  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(screen.getByText('Vuelo de ejemplo')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Compensar huella' })).toBeNull();
});

test('el resultado es el boleto y no se repite en el formulario', async () => {
  vi.mocked(estimateEmissions).mockResolvedValue(LIMA as never);
  const { container } = montar();
  const boleto = within(screen.getByRole('region', { name: 'Cuenta de tu huella' }));
  expect(await boleto.findByText('309,61', { selector: '.bol-oculto' })).toBeInTheDocument();
  expect(boleto.getByRole('link', { name: 'Compensar huella' })).toHaveAttribute(
    'href',
    expect.stringContaining('/b2c/calculator?'),
  );
  expect(container.querySelector('.qfc-metric-number')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Compensar huella' })).toBeNull();
});

test('«Cómo se calculó» parte cerrado y explica el valor sin altura', async () => {
  vi.mocked(estimateEmissions).mockResolvedValue(LIMA as never);
  const { container } = montar();
  const detalle = container.querySelector('details');
  expect(detalle).not.toBeNull();
  expect(detalle).not.toHaveAttribute('open');
  expect(detalle!.querySelector('summary')).toHaveTextContent('Cómo se calculó');
  await waitFor(() => expect(detalle).toHaveTextContent('183,02 kg'));
});

test('los anillos de factores viven en metodología', async () => {
  vi.mocked(estimateEmissions).mockResolvedValue(LIMA as never);
  const { unmount } = montar();
  await screen.findAllByText('309,61');
  expect(screen.queryByText('anillos')).toBeNull();
  unmount();
  render(<MemoryRouter><MethodologyPage /></MemoryRouter>);
  expect(await screen.findByText('anillos')).toBeInTheDocument();
});

test.each([
  ['?destino=MAD', 'MAD'],
  ['?destino=XXX', 'PUQ'],
])('el enlace %s calcula hacia %s', async (busqueda, destino) => {
  vi.mocked(estimateEmissions).mockResolvedValue(LIMA as never);
  render(<MemoryRouter initialEntries={[`/calculadora${busqueda}`]}><CalculatorPage /></MemoryRouter>);
  await waitFor(() =>
    expect(estimateEmissions).toHaveBeenLastCalledWith(expect.objectContaining({ destination: destino })));
});
