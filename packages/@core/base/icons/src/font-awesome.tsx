import type { ComponentPropsWithoutRef } from 'react';

import '@fortawesome/fontawesome-free/css/all.min.css';

interface FontAwesomeIconProps extends ComponentPropsWithoutRef<'span'> {
  icon: string;
  size?: number | string;
}

function FontAwesomeIcon({ className, icon, size, style, ...props }: FontAwesomeIconProps) {
  const match = /^(fa-(?:solid|regular|light|thin|duotone|brands)):([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(icon);
  if (!match) return null;

  return (
    <span
      aria-hidden="true"
      {...props}
      className={`inline-flex shrink-0 items-center justify-center ${className ?? ''}`}
      style={{ fontSize: size, ...style }}
    >
      <i className={`${match[1]} fa-${match[2]}`} />
    </span>
  );
}

function createFontAwesomeIcon(icon: string) {
  function Icon(props: Omit<FontAwesomeIconProps, 'icon'>) {
    return <FontAwesomeIcon {...props} icon={icon} />;
  }
  Icon.displayName = `Icon(${icon})`;
  return Icon;
}

export { createFontAwesomeIcon, FontAwesomeIcon };
export type { FontAwesomeIconProps };
