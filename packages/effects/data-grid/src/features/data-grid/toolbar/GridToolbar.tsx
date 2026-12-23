import { Button, Dropdown, Input, Tooltip, type MenuProps } from 'antd';
import type { ReactNode } from 'react';
import { icons } from '../../../icons';
const IconExport = icons['export-bold'];
const IconSearch = icons['magnifer-linear'];
const IconMore = icons['menu-dots-bold'];

interface GridToolbarProps {
  showSearch: boolean;
  showExport: boolean;
  search: string;
  onSearch: (v: string) => void;
  placeholder: string;
  primaryAction?: ReactNode;
  exportItems: MenuProps['items'];
  onExport: MenuProps['onClick'];
  moreItems: MenuProps['items'];
  onMore: MenuProps['onClick'];
}

/**
 * Search, the primary action, export and "more". Columns (show/hide, order, pinning, grouping, Pivot)
 * and filters live in the grid's own side bar.
 */
export function GridToolbar(p: GridToolbarProps) {
  return (
    <div className="mnl-toolbar">
      {p.showSearch && (
        <Input
          className="mnl-toolbar__search"
          allowClear
          prefix={<IconSearch style={{ fontSize: 20, color: 'var(--mnl-text-disabled)' }} />}
          placeholder={p.placeholder}
          value={p.search}
          onChange={(e) => p.onSearch(e.target.value)}
          aria-label="جستجو"
        />
      )}
      <div className="mnl-toolbar__spacer" />
      {p.primaryAction}
      {p.showExport && (
        <Dropdown menu={{ items: p.exportItems, onClick: p.onExport }} trigger={['click']} placement="bottomLeft">
          <Button type="text" className="mnl-toolbar__btn" icon={<IconExport />} >
            <span className="mnl-toolbar__btn-text">خروجی</span>
          </Button>
        </Dropdown>
      )}
      <Dropdown menu={{ items: p.moreItems, onClick: p.onMore }} trigger={['click']} placement="bottomLeft">
        <Tooltip title="ابزارهای بیشتر">
          <Button type="text" shape="circle" className="mnl-toolbar__btn" icon={<IconMore />} aria-label="ابزارهای بیشتر" />
        </Tooltip>
      </Dropdown>
    </div>
  );
}
