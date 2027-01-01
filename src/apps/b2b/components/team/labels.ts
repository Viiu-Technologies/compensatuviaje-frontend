import type { ReportReason, TeamVehicle, VehicleFuel, VehicleMode } from '../../services/teamService';
import type { Tone } from '../../ui';

export const MODE_LABEL: Record<VehicleMode, string> = {
  truck: 'Camión',
  van: 'Furgón',
  car: 'Auto o camioneta',
  motorcycle: 'Moto',
};

export const FUEL_LABEL: Record<VehicleFuel, string> = {
  diesel: 'Diésel',
  gasoline: 'Gasolina',
  hybrid: 'Híbrido',
  electric: 'Eléctrico',
  cng: 'Gas natural (GNC)',
};

export const REASON_LABEL: Record<ReportReason, string> = {
  different_vehicle: 'Maneja otro vehículo',
  wrong_data: 'Un dato del vehículo está mal',
  other: 'Otro problema',
};

export const SKIP_LABEL: Record<string, string> = {
  invalid_email: 'el correo no es válido',
  other_company: 'ya pertenece a otra empresa',
  already_invited: 'ya estaba invitado',
};

export const MEMBER_STATUS: Record<string, { label: string; tone: Tone }> = {
  invited: { label: 'Invitado', tone: 'warning' },
  active: { label: 'Activo', tone: 'success' },
};

export const apiMessage = (err: unknown, fallback: string) =>
  (err as { message?: string })?.message || fallback;

export const vehicleName = (v: TeamVehicle | null | undefined) =>
  v ? [v.plate, v.label].filter(Boolean).join(' · ') : 'Sin vehículo';
