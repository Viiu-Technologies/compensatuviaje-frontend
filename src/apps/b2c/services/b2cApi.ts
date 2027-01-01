/**
 * B2C API Service - Todas las llamadas al backend B2C
 * Usa el token de Supabase para autenticación
 */

import authService from './authService';

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.VITE_APP_API_URL || 'http://localhost:3001/api';

/**
 * Helper para obtener headers con token de Supabase
 */
async function getAuthHeaders(): Promise<Record<string, string>> {
  const session = await authService.getSession();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (session?.access_token) {
    headers['Authorization'] = `Bearer ${session.access_token}`;
  }
  return headers;
}

/**
 * Helper para hacer requests autenticados
 */
async function authFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: { ...headers, ...options.headers as Record<string, string> },
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Error ${response.status}`);
  }
  
  return response.json();
}

/**
 * Helper para requests públicos (sin auth)
 */
async function publicFetch<T>(endpoint: string): Promise<T> {
  const response = await fetch(`${API_URL}${endpoint}`, {
    headers: { 'Content-Type': 'application/json' },
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Error ${response.status}`);
  }
  
  return response.json();
}

// ============================================
// Tipos
// ============================================

export interface B2CCalculation {
  id: string;
  /** 'ground' = viaje terrestre registrado en la app móvil (CTV-61). */
  type?: 'flight' | 'ground';
  transportMode?: string | null;
  groundTripId?: string | null;
  originAirport: string;
  destinationAirport: string;
  date: string;
  passengers: number;
  co2Kg: number;
  co2Tons: number;
  distanceKm: number;
  serviceClass: string;
  roundTrip: boolean;
  isCompensated: boolean;
  compensatedAt: string | null;
  certificateId: string | null;
}

export interface B2CCertificate {
  id: string;
  certificateNumber: string;
  date: string;
  co2Compensated: number;      // Toneladas de CO₂ (el backend envía tonsCompensated del certificado)
  unitsFinanced?: number;      // Unidades físicas congeladas (Ej: 50 árboles)
  impactUnit?: string | null;  // Nombre de la unidad (Ej: "árboles")
  // null cuando el certificado no tiene un proyecto vinculado: no se inventa un nombre.
  project: string | null;
  flightRoute?: string | null;
  status: 'verified' | 'pending' | string;
  // Equivalencias con fuente, calculadas en el backend (US EPA y DEFRA 2025).
  equivalencies: {
  trees: number;
  carKm: number;
  sources: { trees: string; carKm: string };
  };
  nftTxHash?: string | null;
  nftTokenId?: string | null;
  nftCustodyStatus?: 'custodied' | 'claimed' | null;
  nftWalletAddress?: string | null;
  nftMintedAt?: string | null;
  pdfUrl?: string | null;
  // URL pública para verificarlo. null cuando es un cálculo compensado sin certificado emitido:
  // en ese caso no hay documento que descargar ni verificar.
  verificationUrl?: string | null;
}

export interface B2CProject {
  id: string;
  name: string;
  code: string;
  projectType: string;
  description: string | null;
  country: string;
  region: string | null;
  status: string;
  providerOrganization: string;
  certification: string | null;
  pricePerTonCLP: number;
  capacityTotal: number;
  capacitySold: number;
  monthlyStockApproved: number;
  monthlyStockRemaining: number;
  availableUnits: number;
  isSoldOut: boolean;
  progress: number;
  coBenefits: any;
  // Unidades físicas (Enfoque B)
  impact_unit: string | null;          // Ej: "árboles", "paneles", "m3"
  carbon_capture_per_unit: number | null; // kg de CO2 capturado por unidad
  partner: { name: string; logoUrl: string | null } | null;
  metrics: { name: string; value: number; date: string }[];
  transparencyUrl: string | null;
  createdAt: string;
  // Evidence & AI evaluation
  photos: { url: string; thumbnailUrl: string | null }[];
  veritasAI: {
    finalScore: number | null;
    level: string | null;
    reportMarkdown: string | null;
  } | null;
}

export interface MonthlyEvolutionItem {
  month: string;
  year: number;
  emissions: number;
  compensated: number;
}

export interface EmissionCategoryItem {
  id: string;
  name: string;
  percentage: number;
  tons: number;
  color: string;
  icon?: string;
}

export interface RecentTripItem {
  id: string;
  origin: string;
  destination: string;
  date: string;
  co2Tons: number;
  isCompensated: boolean;
  routeType: 'Internacional' | 'Nacional' | null;
  transportMode: string;
  /** CTV-61: los viajes terrestres no tienen origen ni destino. */
  type: 'flight' | 'ground';
  mode: string | null;
  distanceKm: number;
}

export interface NextAchievementItem {
  title: string;
  targetDescription: string;
  targetKg: number;
  currentKg: number;
  progressPercentage: number;
  remainingKg: number;
}

export type DashboardPeriod = '30d' | '90d' | '1y' | 'all';

export interface DashboardData {
  user: {
    nombre: string;
    email: string;
    avatarUrl: string | null;
    memberSince: string;
  };
  stats: {
    totalFlights: number;
    totalEmissionsKg: number;
    totalEmissionsTons: number;
    totalCompensatedKg: number;
    totalCompensatedTons: number;
    totalPendingKg: number;
    totalPendingTons: number;
    certificatesCount: number;
    treesEquivalent: number;
    compensationRate: number;
    /** null cuando no hay período anterior con el que comparar. */
    emissionsDeltaPercentage: number | null;
    flightsDeltaCount: number | null;
    pendingRate: number;
    /** Historial completo, independiente del período elegido. */
    lifetimeEmissionsKg: number;
    lifetimeCompensatedKg: number;
    lifetimeCompensationRate: number;
  };
  recentFlights: {
    id: string;
    origin: string;
    destination: string;
    date: string;
    co2Tons: number;
    isCompensated: boolean;
    routeType?: string | null;
    transportMode?: string;
  }[];
  recentTrips: RecentTripItem[];
  recentCertificates: {
    id: string;
    number: string;
    date: string;
    tons: number;
    project: string;
  }[];
  monthlyEvolution: MonthlyEvolutionItem[];
  emissionsByCategory: EmissionCategoryItem[];
  /** null cuando ya alcanzó el nivel máximo. */
  nextAchievement: NextAchievementItem | null;
  planetEquivalent: {
    treesCount: number;
    periodText: string;
  };
}

/**
 * Niveles de logro: los de B2CAchievementsPage y shareService.js. Semilla se
 * obtiene con la primera compensación (allí, 0,001 kg); aquí 1 kg para que la
 * barra de progreso no salte de 0 a 100 %.
 */
const ACHIEVEMENT_LEVELS = [
  { title: 'Semilla Climática', targetKg: 1, targetDescription: 'Compensa tu primer vuelo' },
  { title: 'Viajero Consciente', targetKg: 1000, targetDescription: 'Compensa 1 tCO₂e' },
  { title: 'Guardián del Clima', targetKg: 5000, targetDescription: 'Compensa 5 tCO₂e' },
];

const CATEGORY_COLORS: Record<string, string> = {
  international: '#046302',
  national: '#93DC88',
  ground: '#2F7D6D',
};

/** Próximo nivel según lo compensado en todo el historial; null si ya tiene el máximo. */
function nextAchievementFor(compensatedKg: number): NextAchievementItem | null {
  const next = ACHIEVEMENT_LEVELS.find((level) => compensatedKg < level.targetKg);
  if (!next) return null;
  const currentKg = Math.round(compensatedKg);
  return {
    ...next,
    currentKg,
    progressPercentage: Math.min(100, Math.round((compensatedKg / next.targetKg) * 100)),
    remainingKg: Math.max(0, Math.round(next.targetKg - compensatedKg)),
  };
}

/**
 * Adapta la respuesta del backend al formato del dashboard.
 *
 * Solo transforma datos reales: si un campo falta, queda en 0 o vacío y el
 * componente muestra su estado vacío. Nunca se rellena con cifras de ejemplo:
 * un usuario nuevo vería una huella, vuelos y certificados que no son suyos.
 */
export function normalizeDashboardData(raw: Partial<DashboardData>): DashboardData {
  const rawStats: Partial<DashboardData['stats']> = raw.stats ?? {};
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : Number(v) || 0);

  const totalEmissionsTons = num(rawStats.totalEmissionsTons);
  const totalCompensatedTons = num(rawStats.totalCompensatedTons);
  const totalPendingTons = num(rawStats.totalPendingTons);
  const compensationRate = num(rawStats.compensationRate);
  const lifetimeCompensatedKg = num(rawStats.lifetimeCompensatedKg);

  const stats: DashboardData['stats'] = {
    totalFlights: num(rawStats.totalFlights),
    totalEmissionsKg: num(rawStats.totalEmissionsKg),
    totalEmissionsTons,
    totalCompensatedKg: num(rawStats.totalCompensatedKg),
    totalCompensatedTons,
    totalPendingKg: num(rawStats.totalPendingKg),
    totalPendingTons,
    certificatesCount: num(rawStats.certificatesCount),
    treesEquivalent: num(rawStats.treesEquivalent),
    compensationRate,
    emissionsDeltaPercentage: rawStats.emissionsDeltaPercentage ?? null,
    flightsDeltaCount: rawStats.flightsDeltaCount ?? null,
    pendingRate: totalEmissionsTons > 0 ? Math.max(0, 100 - compensationRate) : 0,
    lifetimeEmissionsKg: num(rawStats.lifetimeEmissionsKg),
    lifetimeCompensatedKg,
    lifetimeCompensationRate: num(rawStats.lifetimeCompensationRate),
  };

  const recentFlights = raw.recentFlights ?? [];
  const asRouteType = (r: unknown) => (r === 'Internacional' || r === 'Nacional' ? r : null);
  // CTV-61: el backend manda recentTrips con vuelos Y viajes terrestres de la
  // app. Antes se armaba desde recentFlights y los terrestres salían como
  // "GND → GND" o no salían.
  const rawTrips = (raw as unknown as { recentTrips?: Array<Record<string, unknown>> }).recentTrips;
  const recentTrips: RecentTripItem[] = Array.isArray(rawTrips) && rawTrips.length > 0
    ? rawTrips.map((t) => {
        const ground = t.type === 'ground';
        return {
          id: String(t.calculationId || t.id),
          origin: ground ? '' : String(t.origin ?? ''),
          destination: ground ? '' : String(t.destination ?? ''),
          date: String(t.date ?? t.createdAt ?? ''),
          co2Tons: num(t.co2Tons),
          isCompensated: Boolean(t.isCompensated),
          routeType: ground ? null : asRouteType(t.routeType),
          transportMode: ground ? String(t.mode ?? '') : 'Avión',
          type: ground ? 'ground' : 'flight',
          mode: ground ? (t.mode ? String(t.mode) : null) : null,
          distanceKm: num(t.distanceKm),
        };
      })
    : recentFlights.map((f) => ({
        id: f.id,
        origin: f.origin,
        destination: f.destination,
        date: f.date,
        co2Tons: num(f.co2Tons),
        isCompensated: Boolean(f.isCompensated),
        routeType: asRouteType(f.routeType),
        transportMode: f.transportMode || 'Avión',
        type: 'flight' as const,
        mode: null,
        distanceKm: 0,
      }));

  return {
    user: {
      nombre: raw.user?.nombre ?? '',
      email: raw.user?.email ?? '',
      avatarUrl: raw.user?.avatarUrl ?? null,
      memberSince: raw.user?.memberSince ?? '',
    },
    stats,
    recentFlights,
    recentTrips,
    recentCertificates: raw.recentCertificates ?? [],
    monthlyEvolution: raw.monthlyEvolution ?? [],
    emissionsByCategory: (raw.emissionsByCategory ?? []).map((c) => ({
      ...c,
      color: CATEGORY_COLORS[c.id] ?? '#079705',
      icon: c.id === 'ground' ? 'ground' : 'plane',
    })),
    nextAchievement: nextAchievementFor(lifetimeCompensatedKg),
    planetEquivalent: {
      treesCount: stats.treesEquivalent,
      periodText: 'durante 1 año',
    },
  };
}

// ============================================
// API Methods
// ============================================

/**
 * Dashboard - Datos agregados del usuario.
 *
 * Si el backend falla, el error sube: el dashboard muestra un aviso con
 * reintento en vez de datos que no son del usuario.
 *
 * @param period Ventana de los totales. `all` (por defecto) = historial completo.
 */
export async function getDashboardStats(
  period: DashboardPeriod = 'all',
  { fresh = false }: { fresh?: boolean } = {}
): Promise<DashboardData> {
  // La barra lateral, el dashboard y Logros piden lo mismo al cargar: se
  // comparte la petición en curso y la respuesta vale 10 s. Los errores no
  // se guardan, así "Reintentar" vuelve a pedir.
  const now = Date.now();
  const hit = dashboardCache.get(period);
  if (!fresh && hit && (hit.pending || now - hit.at < DASHBOARD_TTL_MS)) return hit.promise;

  const promise = authFetch<{ success: boolean; data: DashboardData }>(`/b2c/dashboard?period=${period}`)
    .then((res) => normalizeDashboardData(res.data));
  const entry = { promise, at: now, pending: true };
  dashboardCache.set(period, entry);
  promise.then(
    () => { entry.pending = false; entry.at = Date.now(); },
    () => { if (dashboardCache.get(period) === entry) dashboardCache.delete(period); }
  );
  return promise;
}

const DASHBOARD_TTL_MS = 10_000;
const dashboardCache = new Map<DashboardPeriod, { promise: Promise<DashboardData>; at: number; pending: boolean }>();

/** Para después de pagar o borrar: la próxima lectura va al servidor. */
export function invalidateDashboardCache(): void {
  dashboardCache.clear();
}

/**
 * Cálculos/Vuelos - Listar cálculos del usuario
 */
export async function getCalculations(page = 1, limit = 50, type: 'all' | 'flight' | 'ground' = 'all'): Promise<{
  calculations: B2CCalculation[];
  total: number;
  stats: {
    totalFlights: number;
    totalCompensatedKg: number;
    totalPendingKg: number;
    totalCompensatedTons: number;
    totalPendingTons: number;
  };
}> {
  const res = await authFetch<{ success: boolean; calculations: B2CCalculation[]; total: number; stats: any }>(
    // CTV-61: sin type el backend devuelve solo vuelos y escondía los viajes de la app.
    `/b2c/calculations?page=${page}&limit=${limit}&type=${type}`
  );
  return { calculations: res.calculations, total: res.total, stats: res.stats };
}

/** Viajes por petición: el máximo que entrega el backend. */
const TRIPS_PAGE = 100;
/** Tope de peticiones, por si `total` no calza con lo que llega. */
const MAX_TRIP_PAGES = 20;

/** Todos los viajes de la persona. Con una sola página, los totales quedaban cortos. */
export async function getAllCalculations(): Promise<B2CCalculation[]> {
  const trips: B2CCalculation[] = [];
  for (let page = 1; page <= MAX_TRIP_PAGES; page++) {
    const { calculations = [], total } = await getCalculations(page, TRIPS_PAGE);
    trips.push(...calculations);
    if (calculations.length < TRIPS_PAGE || trips.length >= total) break;
  }
  return trips;
}

/**
 * Certificados - Listar certificados del usuario
 */
export async function getCertificates(): Promise<{
  certificates: B2CCertificate[];
  total: number;
  totalCO2Compensated: number;
}> {
  const res = await authFetch<{ success: boolean; certificates: B2CCertificate[]; total: number; totalCO2Compensated: number }>(
    '/b2c/certificates'
  );
  return { certificates: res.certificates, total: res.total, totalCO2Compensated: res.totalCO2Compensated };
}

/**
 * Certificado específico
 */
export async function getCertificate(id: string): Promise<any> {
  const res = await authFetch<{ success: boolean; certificate: any }>(`/b2c/certificates/${id}`);
  return res.certificate;
}

/**
 * Certificado en PDF. El servidor lo arma con los datos guardados del certificado
 * y solo se lo entrega a su dueño: aquí solo se manda el id.
 */
export async function downloadCertificatePdf(id: string): Promise<{ blob: Blob; filename: string }> {
  const { Authorization } = await getAuthHeaders();
  const response = await fetch(`${API_URL}/b2c/certificates/${encodeURIComponent(id)}/pdf`, {
    headers: Authorization ? { Authorization } : {},
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Error ${response.status}`);
  }

  const disposition = response.headers.get('Content-Disposition') || '';
  const filename = /filename="([^"]+)"/.exec(disposition)?.[1] || 'certificado-compensatuviaje.pdf';
  return { blob: await response.blob(), filename };
}

/**
 * Proyectos públicos aprobados/activos
 */
export async function getPublicProjects(): Promise<B2CProject[]> {
  const res = await publicFetch<{ success: boolean; projects: B2CProject[]; total: number }>('/public/projects');
  return res.projects;
}

/**
 * Historial de pagos
 */
export async function getPaymentHistory(): Promise<any[]> {
  const res = await authFetch<{ success: boolean; payments: any[]; total: number }>('/b2c/payments/history');
  return res.payments;
}

/**
 * Crear transacción de pago (Webpay) — server-side price calculation
 * Frontend only sends calculationId + projectId; backend calculates amount.
 */
export async function createPaymentTransaction(params: {
  calculationId: string;
  /** Orden 9: varios viajes en un solo pago (el backend ya lo acepta). */
  calculationIds?: string[];
  projectId: string;
  physicalUnits?: number;
  co2KgToFreeze?: number;
}): Promise<{
  success: boolean;
  url: string;
  token: string;
  buyOrder: string;
  paymentId: string;
  amountCLP: number;
  project: { id: string; name: string };
}> {
  return authFetch('/b2c/payments/create-transaction', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

// ── Viajes terrestres registrados a mano en la web (Orden 9) ──────────────

export interface GroundFactorSubtype { code: string; label: string; kgCo2PerKm: number }
export interface GroundFactorMode {
  mode: string;
  defaultSubtype: string;
  divideByPassengers: boolean;
  subtypes: GroundFactorSubtype[];
}
export interface GroundFactorsCatalog { version: string; source: string; modes: GroundFactorMode[] }

/** Los mismos factores que usa la app móvil (y el backend al guardar). */
export async function getGroundEmissionFactors(): Promise<GroundFactorsCatalog> {
  const res = await publicFetch<{ success: boolean; data: GroundFactorsCatalog }>('/public/emission-factors/ground');
  return res.data;
}

export interface ManualGroundTrip {
  tripId: string;
  calculationId: string;
  mode: string;
  passengers: number;
  distanceKm: number;
  co2Kg: number;
  compensation?: { estimatedPriceCLP: number; canPaySingleTrip: boolean };
}

/**
 * Guarda un viaje ya terminado. Es el mismo POST /b2c/ground-trips de la app:
 * con endedAt el backend lo cierra y crea su cálculo en el acto. El prefijo
 * "web-" del clientTripId distingue los registrados a mano de los de GPS.
 */
export async function createManualGroundTrip(input: {
  mode: string;
  vehicleSubtype?: string;
  passengers: number;
  distanceKm: number;
  /** AAAA-MM-DD, hora local. */
  date: string;
}): Promise<ManualGroundTrip> {
  const at = new Date(`${input.date}T12:00:00`);
  const when = (Number.isNaN(at.getTime()) ? new Date() : at).toISOString();
  const res = await authFetch<{ success: boolean; data: ManualGroundTrip }>('/b2c/ground-trips', {
    method: 'POST',
    body: JSON.stringify({
      clientTripId: `web-${crypto.randomUUID()}`,
      startedAt: when,
      endedAt: when,
      mode: input.mode,
      vehicleSubtype: input.vehicleSubtype,
      passengers: input.passengers,
      distanceMeters: Math.round(input.distanceKm * 1000),
      purpose: 'personal',
    }),
  });
  return res.data;
}

/**
 * Obtener datos del usuario (auth/me)
 */
export async function getUserProfile(): Promise<any> {
  const res = await authFetch<{ success: boolean; data: any }>('/b2c/auth/me');
  return res.data;
}

export interface B2CChatTurn {
  role: 'user' | 'model';
  content: string;
}

export interface B2CAssistantReply {
  message: string;
  toolsUsed?: string[];
}

const HISTORY_LIMIT = 10;
const ASSISTANT_TIMEOUT_MS = 60_000;

/**
 * Envía una pregunta al asistente Doctor IA con el token B2C (Supabase o dev).
 * Incluye el historial reciente de la conversación (máx. 10 turnos).
 */
export async function askAssistant(
  message: string,
  history: B2CChatTurn[] = []
): Promise<B2CAssistantReply> {
  const headers = await getAuthHeaders();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ASSISTANT_TIMEOUT_MS);
  try {
    const response = await fetch(`${API_URL}/shared/chat/doctor-ia`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        message,
        history: history.slice(-HISTORY_LIMIT),
      }),
      signal: controller.signal,
    });

    // Doctor IA responde { success, data: { message, toolsUsed } } (igual que en B2B);
    // en error, { success: false, error }.
    const body = await response.json().catch(() => ({}));
    const reply = body?.data?.message;
    if (!response.ok || typeof reply !== 'string' || !reply.trim()) {
      const err: any = new Error(body?.error || body?.message || 'El asistente no devolvió respuesta.');
      err.status = response.status;
      err.data = body;
      throw err;
    }

    return {
      message: reply,
      toolsUsed: Array.isArray(body.data.toolsUsed) ? body.data.toolsUsed : undefined,
    };
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      const timeoutErr: any = new Error('La consulta tardó demasiado.');
      timeoutErr.code = 'ECONNABORTED';
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export function assistantErrorMessage(err: unknown): string {
  const e = err as { status?: number; data?: { message?: string; error?: string }; code?: string; message?: string };
  if (e?.status === 503) return 'El asistente no está disponible en este momento.';
  if (e?.status === 429) return 'Has hecho muchas consultas seguidas. Espera un minuto y vuelve a intentarlo.';
  if (e?.code === 'ECONNABORTED') return 'La consulta tardó demasiado. Intenta con una pregunta más corta.';
  return e?.data?.message || e?.data?.error || e?.message || 'No se pudo consultar al asistente. Inténtalo de nuevo.';
}

export interface B2CBadgeItem {
  id: string;
  code: string;
  title: string;
  description: string;
  thresholdKg: number;
  icon: string;
  unlocked: boolean;
  earnedAt: string | null;
  progress: number;
  remainingKg: number;
}

export interface B2CBadgesResponse {
  totalCompensatedKg: number;
  badges: B2CBadgeItem[];
  currentBadge: B2CBadgeItem | null;
}

export async function getBadges(): Promise<B2CBadgesResponse> {
  try {
    const res = await authFetch<{ success: boolean; data: B2CBadgesResponse }>('/b2c/badges');
    return res.data ?? { totalCompensatedKg: 0, badges: [], currentBadge: null };
  } catch {
    return { totalCompensatedKg: 0, badges: [], currentBadge: null };
  }
}

export interface ShareCardData {
  /** Enlace que se comparte (el backend responde a WhatsApp con la vista previa). */
  shareUrl: string;
  /** La misma imagen que recibe WhatsApp en og:image; null sin insignia. */
  ogImageUrl: string | null;
}

/**
 * Datos de la tarjeta para compartir el perfil. Pedirlos hace que el backend
 * genere la imagen antes de que la persona comparta: la primera vista previa
 * en WhatsApp ya no sale sin imagen.
 */
export async function getShareCard(userId: string): Promise<ShareCardData | null> {
  try {
    const res = await fetch(`${API_URL}/public/share/profile/${encodeURIComponent(userId)}/data`);
    if (!res.ok) return null;
    const json = await res.json();
    return json?.success ? { shareUrl: json.shareUrl, ogImageUrl: json.ogImageUrl ?? null } : null;
  } catch {
    return null;
  }
}

/**
 * Eliminar un cálculo/vuelo (solo si no está compensado)
 */
export async function deleteCalculation(id: string): Promise<{ success: boolean; message: string }> {
  invalidateDashboardCache();
  const res = await authFetch<{ success: boolean; message: string }>(`/b2c/calculations/${id}`, {
    method: 'DELETE'
  });
  return res;
}

const b2cApi = {
  getDashboardStats,
  getCalculations,
  getAllCalculations,
  getCertificates,
  getCertificate,
  downloadCertificatePdf,
  getPublicProjects,
  getPaymentHistory,
  createPaymentTransaction,
  getUserProfile,
  getBadges,
  getShareCard,
  deleteCalculation,
  askAssistant,
  assistantErrorMessage,
};

// ── Boletín ─────────────────────────────────────────────────────────────

export interface NewsletterPreference {
  /** null: nunca entró a la lista. */
  status: 'activo' | 'pendiente' | 'baja' | 'bloqueado' | null;
  subscribed: boolean;
  /** Ya respondió la pregunta del panel: no se le vuelve a mostrar. */
  prompted: boolean;
  /** false si su correo rebotó o marcó spam. */
  canSubscribe: boolean;
}

export async function getNewsletterPreference(): Promise<NewsletterPreference> {
  return (await authFetch<{ success: boolean; data: NewsletterPreference }>('/b2c/newsletter')).data;
}

export async function setNewsletterPreference(subscribe: boolean): Promise<NewsletterPreference> {
  const res = await authFetch<{ success: boolean; data: NewsletterPreference }>('/b2c/newsletter', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subscribe }),
  });
  return res.data;
}

export default b2cApi;
