import React from 'react';
import { Link } from 'react-router-dom';
import { NextAchievementItem } from '../../services/b2cApi';
import { SproutSvg, GlobeSvg, TreeSvg } from '../badges/BadgeSvgs';
import { Card, Progress, btn, fmtKgAuto } from '../../ui';

function resolveAchievementSvg(title: string) {
  if (title.toLowerCase().includes('viajero')) return GlobeSvg;
  if (title.toLowerCase().includes('guardi')) return TreeSvg;
  return SproutSvg;
}

export const NextAchievement: React.FC<{ achievement: NextAchievementItem }> = ({ achievement }) => {
  const Art = resolveAchievementSvg(achievement.title);

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-center gap-4 sm:gap-6">
        <div className="size-20 flex-shrink-0 sm:size-28" aria-hidden="true">
          <Art className="w-full h-full" />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="m-0 text-base font-semibold text-gray-900">Próxima insignia: {achievement.title}</h2>
          <p className="m-0 mt-0.5 text-sm text-gray-500">{achievement.targetDescription}</p>
          <Progress className="mt-3 max-w-sm" value={achievement.progressPercentage} label={`Progreso hacia ${achievement.title}`} />
          <p className="m-0 mt-1.5 text-sm text-gray-600 tabular-nums">
            {achievement.currentKg > 0
              ? `${achievement.progressPercentage} %, faltan ${fmtKgAuto(achievement.remainingKg)} CO₂e`
              : 'Se activa con tu primera compensación'}
          </p>
        </div>
      </div>
      <Link to="/b2c/achievements" className={`${btn.ghost} mt-2 -ml-3`}>Ver mis logros</Link>
    </Card>
  );
};

export default NextAchievement;
