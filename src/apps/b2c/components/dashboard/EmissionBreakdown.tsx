import React from 'react';
import { EmissionCategoryItem } from '../../services/b2cApi';
import { Card, CardHeader, fmtNum } from '../../ui';

export const EmissionBreakdown: React.FC<{ categories: EmissionCategoryItem[] }> = ({ categories }) => (
  <Card className="h-full p-5 sm:p-6">
    <CardHeader title="De dónde vienen tus emisiones" />
    {categories.length === 0 ? (
      <p className="m-0 text-sm text-gray-600">No hay emisiones registradas en este período.</p>
    ) : (
      <ul className="m-0 p-0 list-none space-y-4">
        {categories.map((cat) => (
          <li key={cat.id}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium text-gray-900">{cat.name}</span>
              <span className="text-gray-600 tabular-nums whitespace-nowrap">
                {fmtNum(cat.tons)} t · {cat.percentage} %
              </span>
            </div>
            <div className="mt-1.5 h-2 rounded-sm bg-gray-100 overflow-hidden" aria-hidden="true">
              <div className="ctv-fill bg-brand-900" style={{ '--ctv-v': Math.max(0, Math.min(100, cat.percentage || 0)) } as React.CSSProperties} />
            </div>
          </li>
        ))}
      </ul>
    )}
  </Card>
);

export default EmissionBreakdown;
