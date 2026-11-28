import { Button, Checkbox, Dropdown } from 'antd';
import { Label } from '../../../components/Label';
import { toFaDigits } from '../../../utils/format';
import type { StatusOption } from '../types';
import { icons } from '../../../icons';
const IconCopy = icons['copy-bold'];
const IconStatus = icons['checklist-minimalistic-bold'];
const IconTrash = icons['trash-bin-trash-bold'];

interface BulkActionsBarProps {
  count: number;
  total: number;
  onSelectAll: (checked: boolean) => void;
  onDelete?: () => void;
  onDuplicate?: () => void;
  statusOptions?: StatusOption[];
  onSetStatus?: (value: string) => void;
  readOnly?: boolean;
}

/** Replaces the toolbar while rows are selected: «۴ مورد انتخاب شد» followed directly by its actions. */
export function BulkActionsBar(p: BulkActionsBarProps) {
  return (
    <div className="mnl-bulkbar" role="toolbar" aria-label="عملیات گروهی">
      <Checkbox checked={p.count === p.total} indeterminate={p.count > 0 && p.count < p.total} onChange={(e) => p.onSelectAll(e.target.checked)} />
      <span className="mnl-bulkbar__count">{toFaDigits(p.count)} مورد انتخاب شد</span>
      {!p.readOnly && p.onDuplicate && (
        <Button type="text" icon={<IconCopy />} onClick={p.onDuplicate}>
          کپی همه
        </Button>
      )}
      {!p.readOnly && p.onDelete && (
        <Button type="text" danger icon={<IconTrash />} onClick={p.onDelete}>
          حذف همه
        </Button>
      )}
      {!p.readOnly && p.statusOptions && p.onSetStatus && (
        <Dropdown
          trigger={['click']}
          menu={{
            items: p.statusOptions.map((s) => ({ key: s.value, label: <Label color={s.color}>{s.label}</Label> })),
            onClick: ({ key }) => p.onSetStatus?.(key),
          }}
        >
          <Button type="text" icon={<IconStatus />}>
            تغییر وضعیت
          </Button>
        </Dropdown>
      )}
    </div>
  );
}
