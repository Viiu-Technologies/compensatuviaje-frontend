import React, { useEffect, useState } from 'react';
import { FaCheckCircle } from 'react-icons/fa';
import { calculateTonsFromUnits, calculateUnitsFromTons } from '../../../utils/carbon';
import { createOrder, getBankDetails, type BankDetails, type EmissionDebt } from '../services/ordersService';
import type { Project } from '../services/projectsService';
import { btn, cx, Dialog, fmtCLP, fmtInt, fmtNum, unitFor } from '../ui';
import { BankTransfer, ErrorNote, tco2 } from './viewKit';

/** Stock del mes en toneladas equivalentes. */
export const availableTonsOf = (project: Project) =>
  project.carbon_capture_per_unit && project.availableUnits
    ? calculateTonsFromUnits(project.availableUnits, project.carbon_capture_per_unit)
    : project.availableUnits || 0;

/** Con qué cantidad se abre la compra: lo pendiente, limitado por el stock. */
export const suggestedTons = (project: Project, debt: EmissionDebt | null) =>
  debt && debt.tonsPending > 0 ? parseFloat(Math.min(debt.tonsPending, availableTonsOf(project)).toFixed(1)) : 1;

/** Compra por transferencia: crea la orden y muestra los datos del banco. */
const CheckoutDialog: React.FC<{
  open: boolean;
  project: Project;
  debt: EmissionDebt | null;
  onClose: () => void;
  onSuccess: () => void;
}> = ({ open, project, debt, onClose, onSuccess }) => {
  const [tons, setTons] = useState<number>(() => suggestedTons(project, debt));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<{ id: string; amount: number } | null>(null);
  const [bank, setBank] = useState<BankDetails | null>(null);

  const physicalUnits = project.carbon_capture_per_unit ? calculateUnitsFromTons(tons, project.carbon_capture_per_unit) : null;
  const availableTons = availableTonsOf(project);
  const debtMax = debt && debt.tonsPending > 0 ? debt.tonsPending : null;
  const sliderMax = Math.max(debtMax ? Math.min(availableTons, debtMax) : availableTons, 1);
  const sliderMin = 0.1;
  const isOverLimit = tons > 0 && tons > availableTons;
  const totalCLP = tons > 0 ? Math.round(tons * project.pricePerTonCLP) : 0;

  useEffect(() => {
    getBankDetails().then(setBank).catch(() => setBank(null));
  }, []);

  const submit = async () => {
    if (tons <= 0) return setError('Elige una cantidad válida de toneladas.');
    if (isOverLimit) return setError(`La cantidad supera el stock disponible (${fmtNum(availableTons, 1)} t).`);
    setSubmitting(true);
    setError(null);
    try {
      const response = await createOrder({
        projectId: project.id,
        tons_to_compensate: tons,
        tonsTco2: tons,
        // El backend congela las unidades físicas y los kg de la orden.
        ...(physicalUnits !== null && { physicalUnits }),
        co2KgToFreeze: tons * 1000,
      });
      setOrder({ id: response.order.id, amount: response.order.amount });
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'No pudimos crear la orden.');
    } finally {
      setSubmitting(false);
    }
  };

  const row = 'flex items-baseline justify-between gap-4';

  return (
    <Dialog
      open={open}
      title={order ? 'Orden creada' : project.name}
      onClose={onClose}
      busy={submitting}
      footer={
        order ? (
          <>
            <button type="button" className={btn.secondary} onClick={onClose}>Cerrar</button>
            <button type="button" className={btn.primary} onClick={onSuccess}>Ver mis órdenes</button>
          </>
        ) : (
          <>
            <button type="button" className={btn.secondary} onClick={onClose} disabled={submitting}>Cancelar</button>
            <button type="button" className={btn.primary} onClick={submit} disabled={submitting || tons <= 0 || isOverLimit}>
              {submitting ? 'Creando orden' : 'Crear orden'}
            </button>
          </>
        )
      }
    >
      {!order ? (
        <div className="flex flex-col gap-5">
          <p className="m-0 text-base text-gray-600">
            {debtMax ? `Tu empresa tiene ${tco2(debtMax)} por compensar.` : 'Elige cuántas toneladas compensar.'}
          </p>

          <div>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="co-tons" className="text-sm font-medium text-gray-700">Toneladas a compensar</label>
              <output htmlFor="co-tons" className="font-display text-3xl font-semibold text-gray-900 tabular-nums">{fmtNum(tons, 1)} t</output>
            </div>
            <input
              id="co-tons"
              type="range"
              min={sliderMin}
              max={sliderMax}
              step={sliderMax >= 10 ? 0.5 : 0.1}
              value={tons}
              onChange={(e) => {
                setTons(parseFloat(e.target.value));
                setError(null);
              }}
              className="mt-2 h-11 w-full cursor-pointer accent-brand-700"
              aria-valuetext={`${fmtNum(tons, 1)} toneladas`}
            />
            <div className="flex justify-between text-sm text-gray-600 tabular-nums">
              <span>{fmtNum(sliderMin, 1)} t</span>
              <span>{fmtNum(sliderMax, 1)} t</span>
            </div>
            {isOverLimit && <p role="alert" className="m-0 mt-2 text-sm text-rose-700">Este mes quedan {fmtNum(availableTons, 1)} t en el proyecto.</p>}
          </div>

          <dl className="m-0 flex flex-col gap-2 border-t border-gray-200 pt-4 text-sm tabular-nums">
            <div className={row}>
              <dt className="text-gray-600">Precio por tonelada</dt>
              <dd className="m-0 text-gray-900">{fmtCLP(project.pricePerTonCLP)}</dd>
            </div>
            {physicalUnits !== null && project.impact_unit && (
              <div className={row}>
                <dt className="text-gray-600">Se reservan</dt>
                <dd className="m-0 text-gray-900">{fmtInt(physicalUnits)} {unitFor(physicalUnits, project.impact_unit)}</dd>
              </div>
            )}
            <div className={cx(row, 'mt-1')}>
              <dt className="text-base font-semibold text-gray-900">Total</dt>
              <dd className="m-0 font-display text-2xl font-semibold text-gray-900">{fmtCLP(totalCLP)}</dd>
            </div>
          </dl>
          <p className="m-0 text-sm text-gray-600">Se paga por transferencia. Al crear la orden verás los datos del banco.</p>
          {error && <ErrorNote>{error}</ErrorNote>}
        </div>
      ) : (
        <div className="ctv-pop flex flex-col gap-5" role="status">
          <div className="flex items-start gap-3">
            <FaCheckCircle className="mt-1 h-5 w-5 flex-shrink-0 text-brand-700" aria-hidden="true" />
            <div>
              <p className="m-0 text-sm text-gray-600">Transfiere</p>
              <p className="m-0 font-display text-3xl font-semibold text-gray-900 tabular-nums">{fmtCLP(order.amount)}</p>
              <p className="m-0 mt-1 text-sm text-gray-600">
                con la referencia <strong className="text-gray-900">Orden {order.id.slice(0, 8)}</strong>. También te enviamos las instrucciones por correo.
              </p>
            </div>
          </div>
          <div className="border-t border-gray-200 pt-2">
            <BankTransfer
              bank={bank}
              pendingText="Nuestro equipo te enviará los datos de transferencia definitivos junto con la confirmación comercial de tu orden."
            />
          </div>
        </div>
      )}
    </Dialog>
  );
};

export default CheckoutDialog;
