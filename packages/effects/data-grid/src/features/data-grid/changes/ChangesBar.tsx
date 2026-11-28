import { Button, Popover, Tooltip } from 'antd';
import { toFaDigits } from '../../../utils/format';
import type { Command, Row } from '../state/commands';
import { icons } from '../../../icons';
const IconHistory = icons['history-bold'];
const IconRedo = icons['undo-right-round-bold'];
const IconUndo = icons['undo-left-round-bold'];

interface ChangesBarProps<T extends Row> {
  showUndo: boolean;
  showSubmit: boolean;
  total: number;
  errorCount: number;
  past: Command<T>[];
  future: Command<T>[];
  saving: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onJump: (to: number) => void;
  onDiscard: () => void;
  onSubmit: () => void;
}

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
export const MOD = isMac ? '⌘' : 'Ctrl';

function TipWithKeys({ text, keys }: { text: string; keys: string[] }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      {text}
      <span style={{ display: 'inline-flex', gap: 2 }}>
        {keys.map((k) => (
          <kbd key={k} style={{ background: 'rgba(255,255,255,.16)', color: '#fff', boxShadow: 'none' }}>
            {k}
          </kbd>
        ))}
      </span>
    </span>
  );
}

function HistoryList<T extends Row>({ past, future, onJump }: { past: Command<T>[]; future: Command<T>[]; onJump: (to: number) => void }) {
  const entries = [
    { label: 'وضعیت ذخیره‌شده', to: 0 },
    ...past.map((c, i) => ({ label: c.label, to: i + 1 })),
    ...future.map((c, i) => ({ label: c.label, to: past.length + i + 1 })),
  ];
  return (
    <div style={{ width: 300 }}>
      <div className="mnl-section-title">تاریخچه‌ی تغییرات — برای بازگشت به هر مرحله کلیک کنید</div>
      <div style={{ maxHeight: 320, overflow: 'auto', display: 'flex', flexDirection: 'column-reverse' }}>
        {entries.map((e) => (
          <button
            key={e.to}
            type="button"
            className={`mnl-history-item${e.to === past.length ? ' is-current' : ''}${e.to > past.length ? ' is-future' : ''}`}
            onClick={() => onJump(e.to)}
          >
            <span className="mnl-history-item__dot" />
            <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Floating bar that only exists while there is something to save, undo or redo. */
export function ChangesBar<T extends Row>(p: ChangesBarProps<T>) {
  if (p.total === 0 && p.past.length === 0 && p.future.length === 0) return null;
  const lastPast = p.past[p.past.length - 1];
  const nextFuture = p.future[0];
  const hasErrors = p.errorCount > 0;

  return (
    <div className="mnl-changes-bar" role="region" aria-label="تغییرات ذخیره‌نشده">
      <div className="mnl-changes-bar__summary">
        <span className={`mnl-changes-bar__dot${hasErrors ? ' is-error' : ''}`} />
        <span>
          {p.total === 0 ? (
            'بدون تغییر'
          ) : (
            <>
              {toFaDigits(p.total)} <span className="mnl-changes-bar__summary-text">تغییر ذخیره‌نشده</span>
            </>
          )}
          {hasErrors && <span style={{ color: 'var(--mnl-error)', marginInlineStart: 8 }}>· {toFaDigits(p.errorCount)} خطا</span>}
        </span>
      </div>
      {p.showUndo && (
      <>
      <Tooltip title={lastPast ? <TipWithKeys text={`بازگردانی: ${lastPast.label}`} keys={[MOD, 'Z']} /> : 'چیزی برای بازگردانی نیست'}>
        <Button type="text" shape="circle" icon={<IconUndo />} onClick={p.onUndo} disabled={!lastPast || p.saving} aria-label="بازگردانی" />
      </Tooltip>
      <Tooltip title={nextFuture ? <TipWithKeys text={`انجام دوباره: ${nextFuture.label}`} keys={[MOD, 'Shift', 'Z']} /> : 'چیزی برای انجام دوباره نیست'}>
        <Button type="text" shape="circle" icon={<IconRedo />} onClick={p.onRedo} disabled={!nextFuture || p.saving} aria-label="انجام دوباره" />
      </Tooltip>
      <Popover trigger="click" placement="top" content={<HistoryList past={p.past} future={p.future} onJump={p.onJump} />} arrow={false}>
        <Tooltip title="تاریخچه">
          <Button type="text" shape="circle" icon={<IconHistory />} disabled={p.saving} aria-label="تاریخچه" />
        </Tooltip>
      </Popover>
      </>
      )}
      <Button type="text" onClick={p.onDiscard} disabled={p.total === 0 || p.saving}>
        <span className="mnl-changes-bar__discard-text">لغو همه</span>
        <span className="mnl-changes-bar__discard-icon" aria-hidden />
      </Button>
      {p.showSubmit && (
        <Tooltip title={<TipWithKeys text="بازبینی و ثبت" keys={[MOD, 'S']} />}>
          <Button className="mnl-changes-bar__submit" onClick={p.onSubmit} loading={p.saving} disabled={p.total === 0}>
            ثبت تغییرات
          </Button>
        </Tooltip>
      )}
    </div>
  );
}
