import { Button, Tooltip } from 'antd';
import type { CustomCellRendererProps } from 'ag-grid-react';
import type { Row } from '../state/commands';
import type { GridContext } from '../types';
import { icons } from '../../../icons';
const IconAdd = icons['add-circle-bold'];
const IconCopy = icons['copy-bold'];
const IconTrash = icons['trash-bin-trash-bold'];

/**
 * «کپی» and «حذف» as small icon buttons in the first column, right after the drag handle and checkbox
 * (features.rowActions). They show on every row so the actions are never hidden behind a menu.
 */
export function RowActionsInline(props: CustomCellRendererProps<Row, unknown, GridContext>) {
  const row = props.data;
  const ctx = props.context;
  if (!row || ctx.readOnly || props.node.rowPinned || props.node.group) return null;
  const items = ctx.rowActionItems;
  const stop = (e: React.MouseEvent) => e.stopPropagation();
  return (
    <span className="mnl-row-actions-inline" onMouseDown={stop} onDoubleClick={stop}>
      {items.includes('duplicate') && (
        <Tooltip title="کپی" mouseEnterDelay={0.4}>
          <Button
            type="text"
            size="small"
            shape="circle"
            icon={<IconCopy />}
            aria-label="کپی سطر"
            onClick={(e) => {
              e.stopPropagation();
              ctx.actions.duplicate(row);
            }}
          />
        </Tooltip>
      )}
      {items.includes('delete') && (
        <Tooltip title="حذف" mouseEnterDelay={0.4}>
          <Button
            type="text"
            size="small"
            shape="circle"
            danger
            icon={<IconTrash />}
            aria-label="حذف سطر"
            onClick={(e) => {
              e.stopPropagation();
              ctx.actions.remove(row);
            }}
          />
        </Tooltip>
      )}
    </span>
  );
}

/** Pinned last row of the grid: one click adds an empty row and starts typing in it. */
export function AddRowRenderer(props: CustomCellRendererProps<Row, unknown, GridContext>) {
  return (
    <div className="mnl-add-row" onClick={() => props.context.addBlankRow()} role="button" tabIndex={-1}>
      <IconAdd style={{ fontSize: 20 }} />
      سطر جدید
      <span style={{ marginInlineStart: 'auto', display: 'inline-flex', gap: 4, direction: 'ltr' }}>
        <kbd>Alt</kbd>
        <kbd>N</kbd>
      </span>
    </div>
  );
}
