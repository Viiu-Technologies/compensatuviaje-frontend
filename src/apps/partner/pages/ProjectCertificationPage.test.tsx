import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ProjectCertificationPage from './ProjectCertificationPage';

const get = vi.hoisted(() => vi.fn());
vi.mock('../../../shared/services/api', () => ({ default: { get } }));

const base = {
  id: 'ev1', status: 'ai_approved', certification_type: 'technical_assessment', level: 'BRONCE', final_score: 70,
  confidence_score: 0.9, document_name: 'documento.pdf', created_at: '2026-12-01T12:00:00Z', admin_decision: null,
};
const detail = {
  ...base,
  details: { scoreB: 100, scoreD: 0, scoreE: 50 },
  compliance: { ambiental_B: { has_baseline: true }, medicion_E: { has_methodology: true } },
  report_markdown: 'Texto del informe',
};

const given = (detailResponse: () => Promise<unknown>) =>
  get.mockImplementation((url: string) => {
    if (url === '/partner/projects/p1/certification/status') {
      return Promise.resolve({ success: true, data: { project: { id: 'p1', name: 'Quillayes' }, has_evaluation: true, latest_evaluation: base } });
    }
    if (url === '/partner/certification/ev1') return detailResponse();
    return Promise.reject({ status: 404 });
  });

const open = () => render(
  <MemoryRouter initialEntries={['/p1']}>
    <Routes><Route path="/:id" element={<ProjectCertificationPage />} /></Routes>
  </MemoryRouter>,
);

beforeEach(() => { get.mockReset(); });

describe('ProjectCertificationPage', () => {
  it('muestra los puntajes y el informe, que solo vienen en el detalle', async () => {
    given(() => Promise.resolve({ success: true, data: detail }));
    open();
    expect(await screen.findByText('Adicionalidad')).toBeTruthy();
    expect(screen.getByText('Impacto ambiental')).toBeTruthy();
    expect(screen.getByText('Medición')).toBeTruthy();
    expect(screen.getByText('Texto del informe')).toBeTruthy();
    expect(screen.getByText('Bronce')).toBeTruthy();
    expect(screen.queryByText(/ambiental_B/)).toBeNull();
  });

  it('si falla el detalle, conserva el resultado y lo avisa', async () => {
    given(() => Promise.reject({ status: 500 }));
    open();
    expect(await screen.findByText(/No pudimos cargar los puntajes/)).toBeTruthy();
    expect(screen.getByText('70 de 100')).toBeTruthy();
  });
});
