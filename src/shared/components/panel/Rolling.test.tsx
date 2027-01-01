import { expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import Rolling from './Rolling';

it('se anuncia como una sola cifra y gira solo los dígitos', () => {
  const { container } = render(<h2>Te quedan <Rolling value="1,2 t" /> por compensar</h2>);
  expect(screen.getByRole('heading', { name: 'Te quedan 1,2 t por compensar' })).toBeInTheDocument();
  expect(container.querySelectorAll('.ctv-roll-digit')).toHaveLength(2);
});
