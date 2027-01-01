import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import Bienvenida from './Bienvenida';
import { alQuedarVisible } from './entrada';

const conMovimiento = (matches: boolean) => {
  window.matchMedia = vi.fn().mockReturnValue({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() });
};
const boton = () => screen.queryByRole('button', { name: 'Saltar bienvenida' });

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  conMovimiento(true);
  // La foto nunca termina de cargar.
  HTMLImageElement.prototype.decode = () => new Promise(() => {});
});
afterEach(cleanup);

test('sale en la primera visita, se puede saltar y suelta el titular', () => {
  render(<Bienvenida />);
  const entrar = vi.fn();
  alQuedarVisible(entrar);
  expect(entrar).not.toHaveBeenCalled();
  fireEvent.click(boton()!);
  expect(boton()).toBeNull();
  expect(entrar).toHaveBeenCalledTimes(1);
});

test('no sale si ya se vio, con movimiento reducido ni al llegar a una sección', () => {
  localStorage.setItem('ctv:bienvenida', '1');
  const vista = render(<Bienvenida />);
  expect(boton()).toBeNull();
  vista.unmount();
  localStorage.clear();
  conMovimiento(false);
  const quieta = render(<Bienvenida />);
  expect(boton()).toBeNull();
  quieta.unmount();
  conMovimiento(true);
  window.history.replaceState(null, '', '/#faq');
  render(<Bienvenida />);
  expect(boton()).toBeNull();
});

test('?bienvenida la repite, y si la foto no llega se entra directo', () => {
  vi.useFakeTimers();
  localStorage.setItem('ctv:bienvenida', '1');
  window.history.replaceState(null, '', '/?bienvenida');
  render(<Bienvenida />);
  expect(boton()).not.toBeNull();
  vi.advanceTimersByTime(2000);
  vi.useRealTimers();
  return vi.waitFor(() => expect(boton()).toBeNull());
});
