import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { FaCertificate, FaPlane } from 'react-icons/fa';
import RouteMap from '../../../../shared/components/map/RouteMap';
import type { B2CCalculation, NextAchievementItem } from '../../services/b2cApi';
import type { Airport } from '../../services/airports';
import { Progress, btn, fmtInt, fmtKgAuto } from '../../ui';
import { isGroundTrip } from '../../utils/tripMode';
import { MAX_PER_PAYMENT, compensateUrl, groupRoutes, mapRoutes, sumKg } from '../../utils/tripRoutes';
import { GlobeSvg, SproutSvg, TreeSvg } from '../badges/BadgeSvgs';
import './NextSteps.css';

interface NextStepsProps {
  trips: B2CCalculation[];
  airports: Record<string, Airport>;
  tripTitle: (t: B2CCalculation) => string;
  achievement: NextAchievementItem | null;
  certificates: number;
}

function badgeArt(title: string) {
  if (title.toLowerCase().includes('viajero')) return GlobeSvg;
  if (title.toLowerCase().includes('guardi')) return TreeSvg;
  return SproutSvg;
}

/** Qué aporta el viaje pendiente a la insignia, con las cifras de la persona. */
function badgeHint(achievement: NextAchievementItem, trip: B2CCalculation | undefined, title: string) {
  if (!trip) return achievement.targetDescription;
  const left = achievement.remainingKg - trip.co2Kg;
  return left <= 0
    ? `La consigues al compensar ${title}.`
    : `Al compensar ${title} quedarías a ${fmtKgAuto(left)}.`;
}

/** Lo que la persona puede hacer ahora: una acción principal y otras a mano. */
const NextSteps: React.FC<NextStepsProps> = ({ trips, airports, tripTitle, achievement, certificates }) => {
  const pending = useMemo(
    () => trips.filter((t) => !t.isCompensated).sort((a, b) => b.co2Kg - a.co2Kg),
    [trips],
  );
  const main: B2CCalculation | undefined = pending[0];
  const routes = useMemo(() => mapRoutes(groupRoutes(main ? [main] : trips), airports), [main, trips, airports]);
  const batch = pending.slice(0, MAX_PER_PAYMENT);
  const batchKg = sumKg(batch);
  const mainTitle = main ? tripTitle(main) : '';
  const showMap = !main || !isGroundTrip(main);
  const Art = achievement && badgeArt(achievement.title);

  return (
    <section aria-labelledby="sigue-titulo">
      <h2 id="sigue-titulo" className="sigue-titulo">Lo que sigue</h2>
      <div className="sigue">
        <article className="sigue-principal">
          {showMap && (
            <RouteMap
              routes={routes}
              label={main ? `Mapa de la ruta ${mainTitle}` : 'Mapa de tus rutas compensadas'}
              className="sigue-mapa"
            />
          )}
          <div className="sigue-cuerpo">
            {main ? (
              <>
                <h3>Compensa {mainTitle}</h3>
                <p>
                  Son {fmtKgAuto(main.co2Kg)} de CO₂e{!isGroundTrip(main) && main.roundTrip ? ', ida y vuelta' : ''}.
                  {pending.length > 1 && ' Es tu viaje pendiente con más huella.'}
                </p>
                <div className="sigue-botones">
                  <Link to={compensateUrl([main])} className={btn.primary}>Compensar este viaje</Link>
                  {batch.length > 1 && (
                    <Link to={compensateUrl(batch)} className={btn.secondary}>
                      {batch.length === 2 ? 'Los 2 juntos' : `Los ${fmtInt(batch.length)} juntos`}, {fmtKgAuto(batchKg)}
                    </Link>
                  )}
                </div>
              </>
            ) : (
              <>
                <h3>Calcula tu próximo vuelo</h3>
                <p>No te queda ningún viaje por compensar. Elige una ruta y verás su huella y su costo al instante.</p>
                <div className="sigue-botones">
                  <Link to="/b2c/calculator" className={btn.primary}>Calcular un vuelo</Link>
                </div>
              </>
            )}
          </div>
        </article>

        <ul className="sigue-otras">
          {achievement && Art && (
            <li>
              <Link to="/b2c/achievements">
                <div className="sigue-insignia" aria-hidden="true"><Art /></div>
                <span className="min-w-0 flex-1">
                  <strong>
                    {achievement.currentKg > 0
                      ? `Te faltan ${fmtKgAuto(achievement.remainingKg)} para ${achievement.title}`
                      : `Consigue tu primera insignia, ${achievement.title}`}
                  </strong>
                  <span className="sigue-nota">{badgeHint(achievement, main, mainTitle)}</span>
                  <Progress className="mt-3" value={achievement.progressPercentage} label={`Avance hacia ${achievement.title}`} />
                </span>
              </Link>
            </li>
          )}
          {main && (
            <li>
              <Link to="/b2c/calculator">
                <FaPlane className="sigue-icono" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <strong>Calcula tu próximo vuelo</strong>
                  <span className="sigue-nota">Ves la huella y el costo antes de viajar.</span>
                </span>
              </Link>
            </li>
          )}
          {certificates > 0 && (
            <li>
              <Link to="/b2c/certificates">
                <FaCertificate className="sigue-icono" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <strong>{certificates === 1 ? 'Revisa tu certificado' : `Revisa tus ${fmtInt(certificates)} certificados`}</strong>
                  <span className="sigue-nota">Ahí está el PDF de cada compensación.</span>
                </span>
              </Link>
            </li>
          )}
        </ul>
      </div>
    </section>
  );
};

export default NextSteps;
