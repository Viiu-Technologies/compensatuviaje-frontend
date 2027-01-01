import type { ProjectEvidence, ProjectEvidenceFile } from '../../types/evidence.types';

export interface Archivos { photos: ProjectEvidenceFile[]; docs: ProjectEvidenceFile[] }

const split = (files: ProjectEvidenceFile[]): Archivos => ({
  photos: files.filter((f) => f.mimeType?.startsWith('image/')),
  docs: files.filter((f) => !f.mimeType?.startsWith('image/')),
});

/** "2026-12" del mes que cubre la evidencia. */
export const periodOf = (e: Pick<ProjectEvidence, 'periodMonth'>) => (e.periodMonth ?? '').slice(0, 7);

/**
 * Separa el diario: los envíos del mes, del más nuevo al más antiguo, y los
 * archivos con que se creó el proyecto, que llegan en varios registros.
 */
export const diaryOf = (evidences: ProjectEvidence[]) => ({
  entries: evidences
    .filter((e) => e.evidenceType === 'monthly_restock')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((e) => ({ evidence: e, ...split(e.files ?? []) })),
  initial: split(evidences.filter((e) => e.evidenceType === 'initial').flatMap((e) => e.files ?? [])),
});

export type Entrada = ReturnType<typeof diaryOf>['entries'][number];

export const urlOf = (f: ProjectEvidenceFile) => f.signedUrl || f.storageUrl;
