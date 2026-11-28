import type { ReactNode } from 'react';
import { useThemeMode } from '../theme/ThemeModeProvider';
import { grey, primary } from '../theme/tokens';

interface EmptyContentProps {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
}

/** Empty state: soft illustration, title, muted description, optional action. */
export function EmptyContent({ title, description, action, compact }: EmptyContentProps) {
  const { mode } = useThemeMode();
  const stroke = mode === 'light' ? grey[400] : grey[600];
  const fill = grey[200];
  return (
    <div className={`mnl-empty${compact ? ' mnl-empty--compact' : ''}`}>
      <svg width={compact ? 120 : 160} height={compact ? 90 : 120} viewBox="0 0 160 120" fill="none" aria-hidden>
        <ellipse cx="80" cy="108" rx="58" ry="8" fill={fill} />
        <path d="M34 44 80 26l46 18v44l-46 18-46-18V44Z" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
        <path d="M34 44 80 62l46-18M80 62v44" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
        <path d="M57 35 103 53v14" stroke={primary.main} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity=".7" />
        <circle cx="128" cy="24" r="4" fill={primary.light} opacity=".6" />
        <circle cx="26" cy="30" r="3" fill={stroke} />
      </svg>
      <div className="mnl-empty__title">{title}</div>
      {description && <div className="mnl-empty__desc">{description}</div>}
      {action && <div className="mnl-empty__action">{action}</div>}
    </div>
  );
}
