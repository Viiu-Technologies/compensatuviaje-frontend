import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import PaymentMethodsPage from './PaymentMethodsPage';
import SupportPage from './SupportPage';
import DeleteAccountPage from './DeleteAccountPage';
import NotFoundPage from './NotFoundPage';
import NewsDetailPage from './NewsDetailPage';
import Login from '../../auth/components/Login';
import { fetchNewsBySlug } from '../services/newsService';
import { useSiteConfig } from '../../../shared/services/siteConfig';

const login = vi.fn();
vi.mock('../components/Header', () => ({ default: () => null }));
vi.mock('../components/Footer', () => ({ default: () => null }));
vi.mock('../../../shared/services/siteConfig', () => ({ useSiteConfig: vi.fn() }));
vi.mock('../services/newsService', async (original) => ({
  ...(await original<typeof import('../services/newsService')>()),
  fetchNewsBySlug: vi.fn(),
}));
vi.mock('../../auth/context/AuthContext', () => ({
  useAuth: () => ({ login, error: null, clearError: vi.fn(), isLoading: false }),
}));
vi.mock('../../b2c/context/AuthContext', () => ({
  useAuth: () => ({ login: vi.fn(), loginAsTestUser: vi.fn(), loading: false }),
}));
vi.mock('../../b2c/components/GoogleDirectButton', () => ({ default: ({ children }: { children: React.ReactNode }) => children }));

type Entrada = string | { pathname: string; hash?: string; state?: unknown };
const abrir = (ui: React.ReactElement, ruta: Entrada = '/') =>
  render(<MemoryRouter initialEntries={[ruta]}>{ui}</MemoryRouter>);

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(),
  });
  vi.mocked(useSiteConfig).mockReturnValue(null);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

test('pagos: avisa de las tarjetas de prueba solo mientras el servidor lo diga', () => {
  vi.mocked(useSiteConfig).mockReturnValue({ webpayEnvironment: 'integration', demoMode: true } as never);
  const { unmount } = abrir(<PaymentMethodsPage />);
  expect(screen.getByRole('note').textContent).toContain('tarjetas de prueba');
  unmount();
  vi.mocked(useSiteConfig).mockReturnValue({ webpayEnvironment: 'production', demoMode: false } as never);
  abrir(<PaymentMethodsPage />);
  expect(screen.queryByRole('note')).toBeNull();
});

test('pagos: no promete lo que no está comprobado', () => {
  abrir(<PaymentMethodsPage />);
  expect(document.body.textContent).not.toMatch(/instantánea|grado militar|blockchain|sin tarifas|factura/i);
});

test('soporte: el ancla abre su guía y las demás quedan cerradas', () => {
  abrir(<SupportPage />, { pathname: '/soporte', hash: '#pagos' });
  const abiertas = [...document.querySelectorAll('details')].filter((d) => d.open).map((d) => d.id);
  expect(abiertas).toEqual(['pagos']);
});

test('eliminar cuenta: conserva lo que exigen las tiendas', () => {
  abrir(<DeleteAccountPage />);
  const texto = document.body.textContent ?? '';
  ['ELIMINAR', '30 días corridos', '6 años', 'Hasta 12 meses', 'Permanente', 'Android'].forEach((t) => expect(texto).toContain(t));
});

test('404: muestra la ruta, aunque venga mal codificada', () => {
  abrir(<NotFoundPage />, '/ruta-%E0%A4%A');
  expect(screen.getByText('/ruta-%E0%A4%A')).toBeTruthy();
});

test('noticia: enlaza la fuente y muestra puntos y motivo', async () => {
  vi.mocked(fetchNewsBySlug).mockResolvedValue({
    slug: 'a', title: 'Nota A', summary: 'Resumen', categories: ['regulacion'], publishedAt: '2026-12-10T12:00:00Z',
    source: { name: 'Medio', url: 'https://medio.example' }, image: null, whyItMatters: 'Porque sí importa',
    keyPoints: ['Punto uno'], related: [],
  } as never);
  render(
    <MemoryRouter initialEntries={['/blog/a']}>
      <Routes><Route path="/blog/:slug" element={<NewsDetailPage />} /></Routes>
    </MemoryRouter>,
  );
  expect((await screen.findByRole('link', { name: /Leer la nota original/ })).getAttribute('href')).toBe('https://medio.example');
  expect(screen.getByText('Punto uno')).toBeTruthy();
  expect(screen.getByText('Porque sí importa')).toBeTruthy();
});

test('login: el perfil cambia entre Google y contraseña, y se recuerda', () => {
  abrir(<Login />, '/login?perfil=persona');
  expect(screen.queryByLabelText('Contraseña')).toBeNull();
  expect(screen.getByRole('button', { name: 'Iniciar sesión con Google' })).toBeTruthy();
  fireEvent.click(screen.getByRole('radio', { name: 'Empresa' }));
  expect(screen.getByLabelText('Contraseña')).toBeTruthy();
  expect(localStorage.getItem('ctv.loginProfile')).toBe('empresa');
});

test('login: vuelve a la página de origen con su query', async () => {
  login.mockResolvedValue({ success: true, user_info: { user_type: 'b2b' } });
  render(
    <MemoryRouter initialEntries={[{ pathname: '/login', search: '?perfil=empresa', state: { from: { pathname: '/destino', search: '?a=1' } } }]}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/destino" element={<p>Llegaste</p>} />
      </Routes>
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: 'a@example.com' } });
  fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'secreta12' } });
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
  await waitFor(() => expect(screen.getByText('Llegaste')).toBeTruthy());
  expect(login).toHaveBeenCalledWith('a@example.com', 'secreta12', false);
});
