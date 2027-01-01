import React, { useState } from 'react';
import type { ProjectInCycle } from '../ciclo';
import { cx } from '../ui';

/** La foto más reciente que subió el partner. */
const ProjectPhoto: React.FC<{ item: ProjectInCycle; className?: string }> = ({ item, className = 'h-20 w-24 sm:w-28' }) => {
  const [failed, setFailed] = useState(false);
  const photo = [...(item.evidences ?? [])]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .flatMap((e) => e.files)
    .find((f) => f.fileType === 'photo');
  const src = photo && (photo.thumbnailUrl || photo.signedUrl || photo.storageUrl);
  const box = cx('flex-shrink-0 rounded-sm', className);
  return src && !failed ? (
    <img src={src} alt={`Última foto de ${item.project.name}`} width={320} height={240} loading="lazy" decoding="async" onError={() => setFailed(true)} className={cx(box, 'object-cover')} />
  ) : (
    <span className={cx(box, 'grid place-items-center border border-dashed border-gray-400 px-2 text-center text-sm text-gray-600')}>
      {failed ? 'Foto no disponible' : 'Sin fotos aún'}
    </span>
  );
};

export default ProjectPhoto;
