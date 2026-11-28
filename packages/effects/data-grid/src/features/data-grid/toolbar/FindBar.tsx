import { Button, Input, Tooltip, type InputRef } from 'antd';
import { useEffect, useRef } from 'react';
import { toFaDigits } from '../../../utils/format';
import { icons } from '../../../icons';
const IconDown = icons['alt-arrow-down-linear'];
const IconUp = icons['alt-arrow-up-linear'];
const IconClose = icons['close-circle-bold'];
const IconSearch = icons['magnifer-linear'];

interface FindBarProps {
  value: string;
  onChange: (v: string) => void;
  total: number;
  active: number;
  onNext: () => void;
  onPrevious: () => void;
  onClose: () => void;
}

/**
 * Find-in-cells (features.find): unlike search it doesn't hide rows — it highlights every match
 * and steps through them. Enter = next, Shift+Enter = previous, Esc = close.
 */
export function FindBar(p: FindBarProps) {
  const ref = useRef<InputRef>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div className="mnl-findbar" role="search">
      <Input
        ref={ref}
        size="small"
        value={p.value}
        placeholder="یافتن در سلول‌ها…"
        prefix={<IconSearch style={{ color: 'var(--mnl-text-disabled)' }} />}
        onChange={(e) => p.onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.shiftKey ? p.onPrevious : p.onNext)();
          if (e.key === 'Escape') p.onClose();
        }}
        style={{ maxWidth: 320 }}
        aria-label="یافتن در سلول‌ها"
      />
      <span className="mnl-muted" style={{ fontSize: 13, minWidth: 80 }} aria-live="polite">
        {p.value ? (p.total ? `${toFaDigits(p.active || 0)} از ${toFaDigits(p.total)}` : 'موردی پیدا نشد') : ''}
      </span>
      <Tooltip title="قبلی (Shift+Enter)">
        <Button type="text" size="small" shape="circle" icon={<IconUp />} disabled={!p.total} onClick={p.onPrevious} aria-label="مورد قبلی" />
      </Tooltip>
      <Tooltip title="بعدی (Enter)">
        <Button type="text" size="small" shape="circle" icon={<IconDown />} disabled={!p.total} onClick={p.onNext} aria-label="مورد بعدی" />
      </Tooltip>
      <span style={{ flex: 1 }} />
      <Button type="text" size="small" shape="circle" icon={<IconClose />} onClick={p.onClose} aria-label="بستن" />
    </div>
  );
}
