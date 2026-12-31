import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import BlogPage from './BlogPage';
import ContactPage from './ContactPage';
import PartnersGuidePage from './PartnersGuidePage';
import { fetchNews, fetchNewsCategories } from '../services/newsService';
import { sendContactMessage } from '../services/publicApi';

vi.mock('../components/Header', () => ({ default: () => null }));
vi.mock('../components/Footer', () => ({ default: () => null }));
vi.mock('../services/newsService', async (original) => ({
  ...(await original<typeof import('../services/newsService')>()),
  fetchNews: vi.fn(),
  fetchNewsCategories: vi.fn(),
}));
vi.mock('../services/publicApi', async (original) => ({
  ...(await original<typeof import('../services/publicApi')>()),
  sendContactMessage: vi.fn(),
}));

const nota = (slug: string, title: string) => ({
  slug, title, summary: 'Resumen', categories: ['regulacion'], publishedAt: '2026-12-10T12:00:00Z',
  source: { name: 'Medio', url: 'https://medio.example' }, image: null, whyItMatters: null,
});

const abrir = (ui: React.ReactElement, ruta = '/') =>
  render(<MemoryRouter initialEntries={[ruta]}>{ui}</MemoryRouter>);

beforeEach(() => {
  window.scrollTo = vi.fn();
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(),
  });
  vi.mocked(fetchNewsCategories).mockResolvedValue([{ slug: 'regulacion', label: 'Regulación' }]);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

test('blog: si la API falla lo dice y permite volver a cargar', async () => {
  vi.mocked(fetchNews).mockResolvedValueOnce({ articles: [], pagination: null, failed: true });
  vi.mocked(fetchNews).mockResolvedValueOnce({ articles: [nota('a', 'Nota A')] as never, pagination: null });
  abrir(<BlogPage />);
  expect((await screen.findByRole('alert')).textContent).toContain('No pudimos cargar');
  fireEvent.click(screen.getByRole('button', { name: 'Cargar de nuevo' }));
  expect((await screen.findByRole('link', { name: 'Nota A' })).getAttribute('href')).toBe('/blog/a');
});

test('blog: el filtro pide la categoría y queda marcado', async () => {
  vi.mocked(fetchNews).mockResolvedValue({ articles: [nota('a', 'Nota A')] as never, pagination: null });
  abrir(<BlogPage />);
  const filtro = await screen.findByRole('button', { name: 'Regulación' });
  fireEvent.click(filtro);
  await waitFor(() => expect(fetchNews).toHaveBeenLastCalledWith({ category: 'regulacion', limit: 13 }));
  expect(screen.getByRole('button', { name: 'Regulación' }).getAttribute('aria-pressed')).toBe('true');
});

test('contacto: el asunto de la URL queda elegido y cambia la ayuda', () => {
  abrir(<ContactPage />, '/contacto?asunto=b2b');
  const asunto = screen.getByLabelText('Asunto') as HTMLSelectElement;
  expect(asunto.value).toBe('b2b');
  expect(screen.getByText(/cuántas personas viajan/)).toBeTruthy();
  fireEvent.change(asunto, { target: { value: 'alianzas' } });
  expect(screen.getByText(/tipo de proyecto/)).toBeTruthy();
});

test('contacto: valida, envía y confirma', async () => {
  vi.mocked(sendContactMessage).mockResolvedValue({ success: true, message: 'Te responderemos pronto.' });
  abrir(<ContactPage />);
  const form = screen.getByRole('form', { name: 'Formulario de contacto' });
  fireEvent.submit(form);
  expect(screen.getByRole('alert').textContent).toContain('nombre');
  expect(sendContactMessage).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Ana' } });
  fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: 'ana@example.com' } });
  fireEvent.change(screen.getByLabelText('Mensaje'), { target: { value: 'Necesito un reporte.' } });
  fireEvent.submit(form);
  expect(await screen.findByText('Te responderemos pronto.')).toBeTruthy();
  expect(sendContactMessage).toHaveBeenCalledTimes(1);
});

test('aliados: seis pasos, postulación por correo y ningún proyecto inventado', () => {
  abrir(<PartnersGuidePage />);
  expect(document.querySelectorAll('.pg-paso')).toHaveLength(6);
  expect(screen.getByRole('link', { name: 'Escribir la postulación' }).getAttribute('href')).toContain('mailto:partners@compensatuviaje.com');
  expect(document.body.textContent).not.toMatch(/PLATINUM|45\.000 t|Certificación Activa/);
});
