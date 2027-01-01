import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import b2cApi, { type DashboardData } from '../services/b2cApi';
import ForestScene from './ForestScene';

vi.mock('../services/b2cApi', () => ({ default: { getDashboardStats: vi.fn() } }));
const stats = vi.mocked(b2cApi.getDashboardStats);
const withTrees = (treesCount: number) => stats.mockResolvedValue({ planetEquivalent: { treesCount } } as DashboardData);

beforeEach(() => { stats.mockReset(); });

describe('ForestScene', () => {
  it('dibuja un árbol por cada uno de los que equivale la compensación', async () => {
    withTrees(5);
    const { container } = render(<ForestScene collapsed={false} userKey="uno" />);
    expect(await screen.findByText('5 árboles')).toBeInTheDocument();
    expect(container.querySelectorAll('.bosque-brota')).toHaveLength(5);
  });

  it('con muchos llena el paisaje y la cifra sigue siendo la real', async () => {
    withTrees(1240);
    const { container } = render(<ForestScene collapsed={false} userKey="dos" />);
    expect(await screen.findByText('1.240 árboles')).toBeInTheDocument();
    expect(container.querySelectorAll('.bosque-brota')).toHaveLength(18);
  });

  it('no muestra los árboles de otra persona', async () => {
    withTrees(3);
    const first = render(<ForestScene collapsed={false} userKey="tres" />);
    await screen.findByText('3 árboles');
    first.unmount();
    withTrees(0);
    render(<ForestScene collapsed={false} userKey="cuatro" />);
    expect(screen.queryByText('3 árboles')).toBeNull();
    expect(await screen.findByText('Aquí crece tu bosque cuando compensas')).toBeInTheDocument();
  });

  it('si falla la consulta no inventa una cifra', async () => {
    stats.mockRejectedValue(new Error('sin red'));
    const { container } = render(<ForestScene collapsed={false} userKey="cinco" />);
    await waitFor(() => expect(stats).toHaveBeenCalled());
    expect(container.querySelector('p')).toBeNull();
    expect(container.querySelectorAll('.bosque-brota')).toHaveLength(0);
  });
});
