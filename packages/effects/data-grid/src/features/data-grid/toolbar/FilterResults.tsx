import { Button } from 'antd';
import { toFaDigits } from '../../../utils/format';
import type { StatusOption } from '../types';
import { icons } from '../../../icons';
const IconTrash = icons['trash-bin-trash-bold'];

interface FilterResultsProps {
  count: number;
  status: string;
  statusOptions?: StatusOption[];
  onClearStatus: () => void;
  search: string;
  onClearSearch: () => void;
  columnFilterCount: number;
  onClearColumnFilters: () => void;
  sorts: { colId: string; label: string; dir: 'asc' | 'desc' }[];
  onClearSort: (colId: string) => void;
  onClearAll: () => void;
}

function Chip({ children, onRemove }: { children: React.ReactNode; onRemove: () => void }) {
  return (
    <span className="mnl-chip">
      {children}
      <button type="button" onClick={onRemove} aria-label="حذف">
        ✕
      </button>
    </span>
  );
}

function Block({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span className="mnl-filter-block">
      <span className="mnl-filter-block__label">{label}:</span>
      {children}
    </span>
  );
}

/** "N results found" row with removable chips — the Minimals pattern for showing active filters. */
export function FilterResults(p: FilterResultsProps) {
  const statusLabel = p.statusOptions?.find((s) => s.value === p.status)?.label;
  return (
    <div className="mnl-filter-results">
      <div className="mnl-filter-results__count">
        <strong>{toFaDigits(p.count)}</strong> <span>نتیجه یافت شد</span>
      </div>
      {p.status !== 'all' && statusLabel && (
        <Block label="وضعیت">
          <Chip onRemove={p.onClearStatus}>{statusLabel}</Chip>
        </Block>
      )}
      {p.search && (
        <Block label="جستجو">
          <Chip onRemove={p.onClearSearch}>{p.search}</Chip>
        </Block>
      )}
      {p.columnFilterCount > 0 && (
        <Block label="فیلتر ستون‌ها">
          <Chip onRemove={p.onClearColumnFilters}>{toFaDigits(p.columnFilterCount)} ستون</Chip>
        </Block>
      )}
      {p.sorts.length > 0 && (
        <Block label="مرتب‌سازی">
          {p.sorts.map((s) => (
            <Chip key={s.colId} onRemove={() => p.onClearSort(s.colId)}>
              {s.label} {s.dir === 'asc' ? '↑' : '↓'}
            </Chip>
          ))}
        </Block>
      )}
      <Button type="text" danger icon={<IconTrash />} onClick={p.onClearAll} style={{ fontWeight: 700 }}>
        پاک کردن
      </Button>
    </div>
  );
}
