import { beforeEach, expect, test, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CertificateSearch from '../CertificateSearch';
import { searchCertificateByNumber } from '../../../../shared/services/blockchainApi';

vi.mock('../../../../shared/services/blockchainApi', () => ({ searchCertificateByNumber: vi.fn(), publicVerifyCertificate: vi.fn() }));
vi.mock('../../hooks/useGsapReveal', () => ({ useGsapReveal: () => ({ current: null }), sectionTimeline: vi.fn(), gsap: { registerPlugin: vi.fn(), quickTo: vi.fn(), killTweensOf: vi.fn() } }));
vi.mock('../../hooks/useHeaderTheme', () => ({ useDarkHeaderOver: () => {} }));

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() });
});

const buscar = (numero: string) => {
  const vista = render(<MemoryRouter><CertificateSearch /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText(/Número de certificado/), { target: { value: numero } });
  expect(vista.container.querySelector('.cv-numero')).toHaveTextContent(numero);
  fireEvent.click(screen.getByRole('button', { name: 'Verificar' }));
  return vista.container;
};

test('un número que no existe lo dice, y al corregirlo el certificado vuelve a ser el ejemplo', async () => {
  vi.mocked(searchCertificateByNumber).mockResolvedValue({ valid: false, status: 'not_found', certificate: null } as never);
  const pagina = buscar('CERT-0');
  expect(await screen.findByText('Certificado no encontrado')).toBeInTheDocument();
  expect(pagina.querySelector('.cv--invalido')).not.toBeNull();
  fireEvent.change(screen.getByLabelText(/Número de certificado/), { target: { value: 'CERT-1' } });
  expect(pagina.querySelector('.cv--ejemplo')).not.toBeNull();
  expect(screen.queryByText('Certificado no encontrado')).toBeNull();
});

test('un fallo de conexión no marca el certificado como inexistente', async () => {
  vi.mocked(searchCertificateByNumber).mockRejectedValue(new Error('sin red'));
  const pagina = buscar('CERT-2');
  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(pagina.querySelector('.cv--ejemplo')).not.toBeNull();
});
