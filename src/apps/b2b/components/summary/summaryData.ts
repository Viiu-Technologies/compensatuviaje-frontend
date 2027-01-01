import type { MonthlySummary, UploadBatch, UploadBatchDetail } from '../../services/batchService';
import type { DashboardResponse } from '../../services/dashboardService';
import { fmtInt } from '../../ui';

export interface MonthPoint {
  key: string;
  /** "oct" */
  label: string;
  /** "octubre de 2026" */
  name: string;
  tons: number;
  flights: number;
}

export interface PendingItem {
  id: string;
  title: string;
  text: string;
  tab: string;
  action: string;
}

const MAX_MONTHS = 12;
const monthKey = (iso: string) => iso.slice(0, 7);
const count = (n: number, one: string, many: string) => `${fmtInt(n)} ${n === 1 ? one : many}`;

/** Suma los meses de todas las planillas y rellena con cero los que faltan en medio. */
export const monthlyPoints = (summaries: MonthlySummary[]): MonthPoint[] => {
  const byMonth = new Map<string, { tons: number; flights: number }>();
  for (const s of summaries) {
    const key = monthKey(s.periodMonth);
    const prev = byMonth.get(key) ?? { tons: 0, flights: 0 };
    byMonth.set(key, { tons: prev.tons + Number(s.emissionsTco2 || 0), flights: prev.flights + Number(s.flightsCount || 0) });
  }
  const keys = [...byMonth.keys()].sort();
  if (!keys.length) return [];

  const points: MonthPoint[] = [];
  const [endYear, endMonth] = keys[keys.length - 1].split('-').map(Number);
  for (let i = MAX_MONTHS - 1; i >= 0; i -= 1) {
    const date = new Date(endYear, endMonth - 1 - i, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    if (key < keys[0]) continue;
    points.push({
      key,
      label: date.toLocaleDateString('es-CL', { month: 'short' }).replace('.', ''),
      name: date.toLocaleDateString('es-CL', { month: 'long', year: 'numeric' }),
      ...(byMonth.get(key) ?? { tons: 0, flights: 0 }),
    });
  }
  return points;
};

type RowsMetrics = { rowsWithoutDate?: number } | null;

/** Lo que falta completar, solo con datos que entrega la API. */
export const pendingItems = (
  batches: UploadBatch[],
  details: UploadBatchDetail[],
  documents: DashboardResponse['documents'] | undefined,
): PendingItem[] => {
  const items: PendingItem[] = [];

  const withErrors = batches.filter((b) => b.status === 'done' && (b.metrics?.rowsFailed ?? 0) > 0);
  const rows = withErrors.reduce((sum, b) => sum + (b.metrics?.rowsFailed ?? 0), 0);
  if (rows > 0) {
    const where = withErrors.length === 1 ? `de ${withErrors[0].filename}` : `de ${fmtInt(withErrors.length)} planillas`;
    items.push({
      id: 'rows',
      title: `${count(rows, 'fila quedó', 'filas quedaron')} fuera ${where}`,
      text: 'Corrige solo esas filas y súbelas en un archivo aparte. Si repites la planilla completa, los vuelos se suman dos veces.',
      tab: 'manifiestos',
      action: 'Ver planillas',
    });
  }

  const failed = batches.filter((b) => b.status === 'failed');
  if (failed.length > 0) {
    items.push({
      id: 'failed',
      title: failed.length === 1 ? `No pudimos usar ${failed[0].filename}` : `No pudimos usar ${fmtInt(failed.length)} planillas`,
      text: 'Ninguna de sus filas entró al cálculo. Revisa el formato y vuelve a subirla.',
      tab: 'manifiestos',
      action: 'Ver planillas',
    });
  }

  const undated = details.reduce((sum, b) => sum + ((b.metrics as RowsMetrics)?.rowsWithoutDate ?? 0), 0);
  if (undated > 0) {
    items.push({
      id: 'undated',
      title: `${count(undated, 'vuelo no traía', 'vuelos no traían')} fecha`,
      text: 'Cuentan en el total, pero en el mes en que subiste la planilla. Inclúyela en los próximos archivos.',
      tab: 'manifiestos',
      action: 'Ver planillas',
    });
  }

  const missing = Math.max(0, (documents?.required ?? 0) - (documents?.uploaded ?? 0));
  if (documents && !documents.isValid && missing > 0) {
    items.push({
      id: 'documents',
      title: `${missing === 1 ? 'Falta' : 'Faltan'} ${count(missing, 'documento obligatorio', 'documentos obligatorios')}`,
      text: 'Lo usamos para validar los datos de tu empresa.',
      tab: 'documentos',
      action: 'Subir documento',
    });
  }
  return items;
};
