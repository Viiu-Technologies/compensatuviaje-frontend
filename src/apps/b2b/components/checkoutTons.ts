import { calculateTonsFromUnits, calculateUnitsFromTons } from '../../../utils/carbon';
import type { EmissionDebt } from '../services/ordersService';
import type { Project } from '../services/projectsService';

/** La compra se elige en décimas de tonelada. */
export const TON_STEP = 0.1;

/** Cupo del mes en toneladas equivalentes, para mostrarlo. */
export const availableTonsOf = (project: Project) =>
  project.carbon_capture_per_unit && project.availableUnits
    ? calculateTonsFromUnits(project.availableUnits, project.carbon_capture_per_unit)
    : project.availableUnits || 0;

/** Lo que de verdad se puede comprar: el cupo redondeado hacia abajo a la décima. */
export const purchasableTons = (project: Project) => {
  const units = project.availableUnits || 0;
  const capture = project.carbon_capture_per_unit;
  const tenths = Math.floor(capture ? (units * capture) / 100 : units * 10);
  // Las unidades se redondean hacia arriba y un decimal binario puede sumar una de más.
  const fits = !capture || calculateUnitsFromTons(tenths / 10, capture) <= units;
  return Math.max(0, fits ? tenths : tenths - 1) / 10;
};

/** Tope del control: lo pendiente, limitado por el cupo. */
export const maxTons = (project: Project, debt: EmissionDebt | null) => {
  const limit = purchasableTons(project);
  if (!debt || debt.tonsPending <= 0) return limit;
  return Math.min(limit, Math.max(TON_STEP, parseFloat(debt.tonsPending.toFixed(1))));
};

/** Con qué cantidad se abre la compra: lo pendiente o, sin deuda, 1 t. */
export const suggestedTons = (project: Project, debt: EmissionDebt | null) =>
  debt && debt.tonsPending > 0 ? maxTons(project, debt) : Math.min(1, purchasableTons(project));
