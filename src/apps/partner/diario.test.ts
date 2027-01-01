import { describe, expect, it } from 'vitest';
import type { ProjectEvidence, ProjectEvidenceFile } from '../../types/evidence.types';
import { diaryOf, periodOf } from './diario';

const file = (id: string, mimeType = 'image/jpeg') => ({ id, mimeType, fileName: id }) as ProjectEvidenceFile;
const evidence = (over: Partial<ProjectEvidence>) => ({ id: 'e', evidenceType: 'monthly_restock', periodMonth: '2026-12-01T03:00:00.000Z', createdAt: '2026-12-02', files: [], ...over }) as ProjectEvidence;

describe('diario', () => {
  it('ordena los envíos del más nuevo al más antiguo', () => {
    const { entries } = diaryOf([evidence({ id: 'a', createdAt: '2026-11-30' }), evidence({ id: 'b', createdAt: '2026-12-07' })]);
    expect(entries.map((e) => e.evidence.id)).toEqual(['b', 'a']);
  });

  it('junta en un solo bloque los archivos con que se creó el proyecto', () => {
    const { entries, initial } = diaryOf([
      evidence({ evidenceType: 'initial', files: [file('foto')] }),
      evidence({ evidenceType: 'initial', files: [file('informe', 'application/pdf')] }),
    ]);
    expect(entries).toEqual([]);
    expect(initial.photos.map((f) => f.id)).toEqual(['foto']);
    expect(initial.docs.map((f) => f.id)).toEqual(['informe']);
  });

  it('toma el mes que cubre sin moverlo por la zona horaria', () => {
    expect(periodOf(evidence({}))).toBe('2026-12');
  });
});
