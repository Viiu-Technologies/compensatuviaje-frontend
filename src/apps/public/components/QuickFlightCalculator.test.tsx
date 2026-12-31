import { afterEach, expect, test, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import QuickFlightCalculator from './QuickFlightCalculator';
import { estimateEmissions } from '../services/publicApi';

vi.mock('../../auth/context/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('../services/publicApi', async (original) => ({
  ...(await original<typeof import('../services/publicApi')>()),
  estimateEmissions: vi.fn(),
}));

afterEach(() => vi.clearAllMocks());

const montar = (onEstimate = vi.fn()) => {
  render(<MemoryRouter><QuickFlightCalculator variant="compact" onFly={() => {}} onEstimate={onEstimate} /></MemoryRouter>);
  return onEstimate;
};
const respuesta = (kg: number) => ({ status: 'success', emissions: { kgCO2e: kg, tonCO2e: kg / 1000, passengers: 1 } });

test('una respuesta atrasada no reemplaza a la última', async () => {
  const resolver: Array<(r: unknown) => void> = [];
  vi.mocked(estimateEmissions).mockImplementation(() => new Promise((ok) => { resolver.push(ok as never); }));
  const onEstimate = montar();
  fireEvent.click(screen.getByRole('radio', { name: 'Ida y vuelta' }));
  await act(async () => resolver[1](respuesta(619)));
  await act(async () => resolver[0](respuesta(309)));
  expect(screen.getByText('619')).toBeInTheDocument();
  expect(onEstimate).toHaveBeenCalledTimes(1);
});

test('sin conexión se explica el error y no se puede volar', async () => {
  vi.mocked(estimateEmissions).mockRejectedValue(new Error('sin red'));
  montar();
  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Volar esta ruta' })).toBeDisabled();
});

test('si un cálculo falla no queda en pantalla el vuelo anterior', async () => {
  const onError = vi.fn();
  vi.mocked(estimateEmissions).mockResolvedValueOnce(respuesta(309) as never).mockRejectedValueOnce(new Error('sin red'));
  render(<MemoryRouter><QuickFlightCalculator variant="compact" onFly={() => {}} onError={onError} /></MemoryRouter>);
  expect(await screen.findByText('309')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('radio', { name: 'Ida y vuelta' }));
  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(screen.queryByText('309')).toBeNull();
  expect(onError).toHaveBeenCalledTimes(1);
});

test('mientras calcula no se puede volar', async () => {
  vi.mocked(estimateEmissions).mockResolvedValueOnce(respuesta(309) as never).mockReturnValueOnce(new Promise(() => {}));
  montar();
  await screen.findByText('309');
  fireEvent.click(screen.getByRole('radio', { name: 'Ida y vuelta' }));
  expect(screen.getByRole('button', { name: 'Volar esta ruta' })).toBeDisabled();
});
