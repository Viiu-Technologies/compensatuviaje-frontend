import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import calculatorService from '../../services/calculatorService';
import CalculatorView from './CalculatorView';

const airport = (code: string, city: string, lat: number, lon: number) => ({ id: code, code, city, name: city, country: 'X', lat, lon, label: city });
const PLACES = { Origen: airport('SCL', 'Santiago', -33.4, -70.8), Destino: airport('MAD', 'Madrid', 40.5, -3.6) };

vi.mock('../../services/calculatorService', async (original) => ({
  ...(await original<typeof import('../../services/calculatorService')>()),
  default: { calculateEmissions: vi.fn() },
}));
vi.mock('../calculator/AirportField', () => ({
  default: ({ label, onChange }: { label: 'Origen' | 'Destino'; onChange: (a: unknown) => void }) => (
    <button type="button" onClick={() => onChange(PLACES[label])}>{label}</button>
  ),
}));
const calculate = vi.mocked(calculatorService.calculateEmissions);

const response = (pricing: unknown) => ({
  status: 'success',
  meta: { tripType: 'one_way', distanceKmTotal: 10719 },
  emissions: { kgCO2e: 1254.6, tonCO2e: 1.2546, passengers: 1 },
  pricing,
  equivalencies: { trees: 0 },
}) as any;
const open = () => render(<MemoryRouter><CalculatorView /></MemoryRouter>);
const choose = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Origen' }));
  fireEvent.click(screen.getByRole('button', { name: 'Destino' }));
};

beforeEach(() => { calculate.mockReset(); });

describe('CalculatorView', () => {
  it('calcula al tener los dos aeropuertos y muestra el costo que entrega el servicio', async () => {
    calculate.mockResolvedValue(response({ fromPricePerTonCLP: 357143, fromTotalCLP: 448072 }));
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Origen' }));
    expect(screen.getByText('Falta un aeropuerto para trazar la ruta.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Destino' }));
    expect(await screen.findByText('Compensarla cuesta desde')).toBeInTheDocument();
    expect(screen.getByText('$448.072')).toBeInTheDocument();
    expect(calculate).toHaveBeenCalledTimes(1);
  });

  it('sin proyectos con cupo muestra la huella y no inventa un costo', async () => {
    calculate.mockResolvedValue(response(null));
    open();
    choose();
    expect(await screen.findByText('Huella del vuelo')).toBeInTheDocument();
    expect(screen.queryByText('Compensarla cuesta desde')).toBeNull();
  });

  it('si falla lo dice y permite reintentar', async () => {
    calculate.mockRejectedValueOnce({ message: 'Sin conexión' }).mockResolvedValue(response(null));
    open();
    choose();
    expect(await screen.findByRole('alert')).toHaveTextContent('Sin conexión');
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Huella del vuelo')).toBeInTheDocument();
  });

  it('al cambiar los pasajeros vuelve a estimar con el dato nuevo', async () => {
    calculate.mockResolvedValue(response(null));
    open();
    choose();
    await screen.findByText('Huella del vuelo');
    fireEvent.click(screen.getByRole('button', { name: 'Agregar un pasajero' }));
    await waitFor(() => expect(calculate).toHaveBeenLastCalledWith(expect.objectContaining({ passengers: 2 })));
  });
});
