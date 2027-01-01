import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { getEmissionDebt } from '../services/ordersService';
import Cordillera, { filledCurves } from './Cordillera';

vi.mock('../services/ordersService', () => ({ getEmissionDebt: vi.fn() }));
const debt = vi.mocked(getEmissionDebt);
const withDebt = (totalEmitted: number, totalCompensated: number) =>
  debt.mockResolvedValue({ totalEmitted, totalCompensated, tonsPending: totalEmitted - totalCompensated });
const green = (c: HTMLElement) => c.querySelectorAll('path[data-on]').length;

beforeEach(() => { debt.mockReset(); });

describe('Cordillera', () => {
  it('la cumbre solo se pinta al llegar al 100 %', () => {
    expect([null, 0, 0.4, 39, 99.9, 100, 140].map(filledCurves)).toEqual([0, 0, 1, 3, 9, 10, 10]);
  });

  it('pinta las curvas y dice el porcentaje real', async () => {
    withDebt(62.5, 24.5);
    const { container } = render(<Cordillera collapsed={false} userKey="uno" section="panel" />);
    expect(await screen.findByText(/39 ?% compensado/)).toBeInTheDocument();
    expect(green(container)).toBe(3);
  });

  it('sin huella registrada no muestra un porcentaje', async () => {
    withDebt(0, 0);
    const { container } = render(<Cordillera collapsed={false} userKey="dos" section="panel" />);
    await waitFor(() => expect(debt).toHaveBeenCalled());
    expect(container.querySelector('p')).toBeNull();
    expect(green(container)).toBe(0);
  });

  it('no muestra el avance de otra empresa', async () => {
    withDebt(10, 10);
    const first = render(<Cordillera collapsed={false} userKey="tres" section="panel" />);
    await screen.findByText(/100 ?% compensado/);
    first.unmount();
    debt.mockRejectedValue(new Error('sin red'));
    const { container } = render(<Cordillera collapsed={false} userKey="cuatro" section="panel" />);
    await waitFor(() => expect(debt).toHaveBeenCalledTimes(2));
    expect(container.querySelector('p')).toBeNull();
    expect(green(container)).toBe(0);
  });
});
