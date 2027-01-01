import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import { fetchNews, subscribeToNewsletter } from '../services/newsService';

const sesion = vi.hoisted(() => ({ b2c: null as { nombre: string } | null }));
vi.mock('../../auth/context/AuthContext', () => ({
  useAuth: () => ({ isAuthenticated: false, user: null, logout: vi.fn() }),
}));
vi.mock('../../b2c/context/AuthContext', () => ({ useAuth: () => ({ user: sesion.b2c, logout: vi.fn() }) }));
vi.mock('../../../shared/utils/routePrefetch', () => ({ prefetchRoute: vi.fn() }));
vi.mock('../services/newsService', async (original) => ({
  ...(await original<typeof import('../services/newsService')>()),
  fetchNews: vi.fn(),
  subscribeToNewsletter: vi.fn(),
}));

const abrir = (ui: React.ReactElement, ruta = '/contacto') =>
  render(<MemoryRouter initialEntries={[ruta]}>{ui}</MemoryRouter>);

beforeEach(() => {
  sesion.b2c = null;
  vi.mocked(fetchNews).mockResolvedValue({ articles: [{ slug: 'a', title: 'Nota A' }], pagination: null } as never);
});
afterEach(cleanup);

test('el video del panel cambia con la entrada señalada', async () => {
  const { container } = abrir(<Header />);
  fireEvent.click(screen.getByRole('button', { name: 'Organizaciones' }));
  const panel = await screen.findByRole('region', { name: 'Organizaciones' });
  expect(container.querySelector('.hd-vista img')?.getAttribute('src')).toBe('/clips/empresas.webp');
  fireEvent.mouseEnter(within(panel).getByRole('link', { name: /Aliados/ }));
  await waitFor(() => expect(container.querySelector('.hd-vista img[src="/clips/aliados.webp"]')).not.toBeNull());
});

test('con teclado el foco entra al panel y Escape lo devuelve al botón', async () => {
  abrir(<Header />);
  const boton = screen.getByRole('button', { name: 'Recursos' });
  boton.focus();
  fireEvent.click(boton, { detail: 0 });
  await waitFor(() => expect(document.activeElement?.textContent).toContain('Metodología'));
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(document.activeElement).toBe(boton);
  expect(boton.getAttribute('aria-expanded')).toBe('false');
});

test('quien entró con su cuenta personal ve su panel en vez de "Entrar"', () => {
  sesion.b2c = { nombre: 'Ana' };
  abrir(<Header />);
  expect(screen.getByRole('link', { name: 'Mi panel' }).getAttribute('href')).toBe('/b2c/dashboard');
  expect(screen.queryByRole('link', { name: 'Entrar' })).toBeNull();
});

test('cada salida del pie abre la calculadora con su destino', () => {
  abrir(<Footer />);
  expect(screen.getByRole('link', { name: /^Lima: 2\.462 km, 310 kg/ }).getAttribute('href')).toBe('/calculadora?destino=LIM');
});

test('el boletín del pie confirma el envío y no aparece en el blog', async () => {
  vi.mocked(subscribeToNewsletter).mockResolvedValue({ ok: true, message: 'Revisa tu correo' });
  abrir(<Footer />);
  fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: 'ana@example.com' } });
  fireEvent.click(screen.getByRole('button', { name: 'Suscribirme' }));
  expect((await screen.findByRole('status')).textContent).toBe('Revisa tu correo');
  cleanup();
  abrir(<Footer />, '/blog');
  expect(screen.queryByLabelText('Correo electrónico')).toBeNull();
});
