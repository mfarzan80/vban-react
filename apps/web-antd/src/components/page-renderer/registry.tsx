import type { ComponentType } from 'react';

import { FontAwesomeIcon } from '@vben/icons';
import { cn } from '@vben-core/shared';

interface CustomPageBlockProps {
  className?: string;
  data: Record<string, unknown>;
}

function IconGallery({ className, data }: CustomPageBlockProps) {
  const icons = Array.isArray(data.icons)
    ? data.icons.filter((icon): icon is string => typeof icon === 'string')
    : [];

  return (
    <div className={cn('flex flex-wrap gap-6', className)}>
      {icons.map((icon, index) => (
        <div className="flex-col-center gap-2" key={index}>
          <FontAwesomeIcon icon={icon} size={32} />
          <code className="text-xs text-muted-foreground" dir="ltr">{icon}</code>
        </div>
      ))}
    </div>
  );
}

const customPageBlocks = new Map<string, ComponentType<CustomPageBlockProps>>([
  ['IconGallery', IconGallery],
]);

export { customPageBlocks };
export type { CustomPageBlockProps };
