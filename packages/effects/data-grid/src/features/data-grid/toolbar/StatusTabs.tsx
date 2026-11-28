import { Tabs } from 'antd';
import { Label } from '../../../components/Label';
import { toFaDigits } from '../../../utils/format';
import type { StatusOption } from '../types';

interface StatusTabsProps {
  value: string;
  onChange: (v: string) => void;
  options: StatusOption[];
  counts: Record<string, number>;
  total: number;
}

/** Minimals-style status tabs: the active tab's counter switches from soft to filled. */
export function StatusTabs({ value, onChange, options, counts, total }: StatusTabsProps) {
  const items = [{ value: 'all', label: 'همه', color: 'default' as const }, ...options].map((o) => ({
    key: o.value,
    label: (
      <>
        {o.label}
        <Label color={o.color} variant={o.value === value ? 'filled' : 'soft'}>
          {toFaDigits(o.value === 'all' ? total : (counts[o.value] ?? 0))}
        </Label>
      </>
    ),
  }));
  return <Tabs className="mnl-tabs" activeKey={value} onChange={onChange} items={items} />;
}
