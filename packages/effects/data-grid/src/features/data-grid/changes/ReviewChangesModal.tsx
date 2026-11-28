import { Alert, Button, Modal, Segmented } from 'antd';
import { useMemo, useState, type ReactNode } from 'react';
import { Label, type LabelColor } from '../../../components/Label';
import { toFaDigits } from '../../../utils/format';
import type { Row } from '../state/commands';
import type { ChangeSet } from '../state/diff';
import type { FieldErrors } from '../state/gridStore';

interface ReviewChangesModalProps<T extends Row> {
  open: boolean;
  changes: ChangeSet<T>;
  rows: T[];
  errors: FieldErrors;
  saving: boolean;
  serverMessage: string | null;
  rowTitle: (row: T) => string;
  fieldLabels: Record<string, string>;
  formatValue: (field: string, value: unknown) => ReactNode;
  onClose: () => void;
  onConfirm: () => void;
  onGoToError: (id: string, field: string) => void;
  afterClose?: () => void;
}

type Filter = 'all' | 'added' | 'updated' | 'removed' | 'moved';

const KIND: Record<Exclude<Filter, 'all'>, { label: string; color: LabelColor }> = {
  added: { label: 'جدید', color: 'success' },
  updated: { label: 'ویرایش', color: 'info' },
  removed: { label: 'حذف', color: 'error' },
  moved: { label: 'جابجایی', color: 'warning' },
};

export function ReviewChangesModal<T extends Row>(p: ReviewChangesModalProps<T>) {
  const [filter, setFilter] = useState<Filter>('all');
  const byId = useMemo(() => new Map(p.rows.map((r) => [r.id, r])), [p.rows]);
  const errorEntries = Object.entries(p.errors).flatMap(([id, fields]) => Object.entries(fields).map(([field, msg]) => ({ id, field, msg })));
  const hasErrors = errorEntries.length > 0;
  const fl = (f: string) => p.fieldLabels[f] ?? f;
  const shown = (f: Filter) => filter === 'all' || filter === f;
  const val = (field: string, v: unknown) => {
    const out = p.formatValue(field, v);
    return out === '' || out === null || out === undefined ? '—' : out;
  };

  const counts = {
    added: p.changes.added.length,
    updated: p.changes.updated.length,
    removed: p.changes.removed.length,
    moved: p.changes.moved.length,
  };
  const options = [
    { value: 'all', label: `همه (${toFaDigits(p.changes.total)})` },
    ...(Object.keys(KIND) as (keyof typeof KIND)[])
      .filter((k) => counts[k] > 0)
      .map((k) => ({ value: k, label: `${KIND[k].label} (${toFaDigits(counts[k])})` })),
  ];

  return (
    <Modal
      open={p.open}
      onCancel={p.onClose}
      afterClose={p.afterClose}
      focusable={{ focusTriggerAfterClose: false }}
      title="بازبینی تغییرات پیش از ثبت"
      width={640}
      destroyOnHidden
      footer={[
        <Button key="back" onClick={p.onClose}>
          بازگشت به جدول
        </Button>,
        <Button key="ok" color="default" variant="solid" loading={p.saving} disabled={hasErrors || p.changes.total === 0} onClick={p.onConfirm} autoFocus>
          ثبت {toFaDigits(p.changes.total)} تغییر
        </Button>,
      ]}
    >
      {p.serverMessage && <Alert type="error" showIcon title={p.serverMessage} style={{ marginBottom: 16 }} />}
      {hasErrors && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          title={`پیش از ثبت، ${toFaDigits(errorEntries.length)} خطا را برطرف کنید`}
          description={
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
              {errorEntries.slice(0, 6).map((e) => (
                <span key={`${e.id}-${e.field}`}>
                  «{byId.get(e.id) ? p.rowTitle(byId.get(e.id)!) : 'ردیف'}» — {fl(e.field)}: {e.msg}{' '}
                  <Button type="link" size="small" onClick={() => p.onGoToError(e.id, e.field)} style={{ padding: 0, height: 'auto' }}>
                    رفتن به سلول
                  </Button>
                </span>
              ))}
              {errorEntries.length > 6 && <span>و {toFaDigits(errorEntries.length - 6)} مورد دیگر…</span>}
            </div>
          }
        />
      )}
      {options.length > 2 && <Segmented block options={options} value={filter} onChange={(v) => setFilter(v as Filter)} style={{ marginBottom: 16 }} />}
      <div className="mnl-review-list">
        {shown('added') &&
          p.changes.added.map((r) => (
            <div key={r.id} className="mnl-review-item">
              <Label color="success">جدید</Label>
              <div className="mnl-review-item__body">
                <div className="mnl-review-item__title">{p.rowTitle(r) || 'بدون نام'}</div>
              </div>
            </div>
          ))}
        {shown('updated') &&
          p.changes.updated.map((u) => (
            <div key={u.id} className="mnl-review-item">
              <Label color="info">ویرایش</Label>
              <div className="mnl-review-item__body">
                <div className="mnl-review-item__title">{p.rowTitle(u.after)}</div>
                <div className="mnl-review-item__fields">
                  {u.fields.map((f) => (
                    <div key={f.field} className="mnl-diff">
                      <span className="mnl-review-item__field-name">{fl(f.field)}:</span>
                      <del>{val(f.field, f.from)}</del>
                      <span aria-hidden>←</span>
                      <ins>{val(f.field, f.to)}</ins>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        {shown('removed') &&
          p.changes.removed.map((r) => (
            <div key={r.id} className="mnl-review-item">
              <Label color="error">حذف</Label>
              <div className="mnl-review-item__body">
                <div className="mnl-review-item__title" style={{ textDecoration: 'line-through', opacity: 0.7 }}>
                  {p.rowTitle(r)}
                </div>
              </div>
            </div>
          ))}
        {shown('moved') && p.changes.moved.length > 0 && (
          <div className="mnl-review-item">
            <Label color="warning">جابجایی</Label>
            <div className="mnl-review-item__body">
              <div className="mnl-review-item__title">ترتیب {toFaDigits(p.changes.moved.length)} ردیف تغییر کرده است</div>
              <div className="mnl-review-item__fields mnl-muted">
                {p.changes.moved
                  .slice(0, 5)
                  .map((id) => (byId.get(id) ? p.rowTitle(byId.get(id)!) : id))
                  .join('، ')}
                {p.changes.moved.length > 5 && '…'}
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
