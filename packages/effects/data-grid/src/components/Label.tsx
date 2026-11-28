import type { CSSProperties, ReactNode } from 'react';
import { useThemeMode } from '../theme/ThemeModeProvider';
import { alpha, grey, palettes, type PaletteName } from '../theme/tokens';

export type LabelColor = PaletteName | 'default';

interface LabelProps {
  color?: LabelColor;
  variant?: 'soft' | 'filled' | 'outlined';
  startIcon?: ReactNode;
  children: ReactNode;
  style?: CSSProperties;
  title?: string;
}

/** Status pill: a compact status pill. The soft variant uses a 16% tint with the dark shade as text. */
export function Label({ color = 'default', variant = 'soft', startIcon, children, style, title }: LabelProps) {
  const { mode } = useThemeMode();
  const isLight = mode === 'light';

  let bg: string;
  let fg: string;
  let border = 'transparent';
  if (color === 'default') {
    bg = variant === 'filled' ? grey[800] : variant === 'soft' ? alpha(grey[500], 0.16) : 'transparent';
    fg = variant === 'filled' ? 'hsl(var(--background))' : grey[600];
    if (variant === 'outlined') border = alpha(grey[500], 0.32);
  } else {
    const p = palettes[color];
    bg = variant === 'filled' ? p.main : variant === 'soft' ? alpha(p.main, 0.16) : 'transparent';
    fg = variant === 'filled' ? '#FFFFFF' : isLight ? p.dark : p.light;
    if (variant === 'outlined') border = p.main;
  }

  return (
    <span
      className="mnl-label"
      title={title}
      style={{ background: bg, color: fg, borderColor: border, ...style }}
    >
      {startIcon && <span className="mnl-label__icon">{startIcon}</span>}
      {children}
    </span>
  );
}
