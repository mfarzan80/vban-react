import type { DataRow } from '@vben/data-grid';

import type { IsoRange } from '../shared/jalali-dates';
import type { WidgetProps } from '../types';

import { useCallback, useId, useMemo, useState } from 'react';

import { Alert, Button, Descriptions, Modal, Skeleton, Typography } from 'antd';

import { buildGrid, createMemoryBackend, EditableDataGrid } from '@vben/data-grid';

import { IssueList, WidgetIssues } from '../shared/issue-list';
import { JalaliRangePicker } from '../shared/jalali-range-picker';
import { isInDateRange, parseWorkDate, toWorkDate } from '../shared/jalali-dates';
import { useSharedRange } from '../shared/range-store';
import { resolvePresetFile, useDataset } from '../shared/resolve';
import { loadDateGrid } from './load';

import '@vben/data-grid/style.css';
import './widget.css';

type LoadedWidget = Extract<ReturnType<typeof loadDateGrid>, { ok: true }>;

function DateGridContent({ loaded, rangeKey }: { loaded: LoadedWidget; rangeKey: string }) {
  const { config, grid, warnings } = loaded;
  const { modal, rangePicker } = config;
  const rangeId = useId();
  const [range, setRange] = useSharedRange(rangeKey, rangePicker.initialRange);
  const [selectedRow, setSelectedRow] = useState<DataRow | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const built = useMemo(() => buildGrid(grid.config), [grid.config]);
  const backend = useMemo(() => createMemoryBackend(grid.data.rows, built.uniqueFields), [grid.data.rows, built.uniqueFields]);
  const dateValue = useMemo<[Date | null, Date | null] | null>(
    () => (range ? [parseWorkDate(range[0]), parseWorkDate(range[1])] : null),
    [range],
  );
  const externalRowFilter = useMemo(
    () =>
      range
        ? { matches: (row: DataRow) => isInDateRange(row[rangePicker.field], range), onClear: () => setRange(null) }
        : undefined,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [range, rangePicker.field],
  );
  const openDetails = useCallback((row: DataRow) => {
    setSelectedRow(row);
    setDetailsOpen(true);
  }, []);
  const closeDetails = () => setDetailsOpen(false);

  return (
    <div className="mnl-fullpage date-grid">
      {warnings.length > 0 && (
        <Alert banner closable description={<IssueList issues={warnings} />} showIcon title="هشدار در تنظیمات ویجت" type="warning" />
      )}
      <div aria-labelledby={rangeId} className="date-grid__filters" role="group">
        {config.title && (
          <div className="date-grid__heading">
            <Typography.Text strong>{config.title}</Typography.Text>
            {config.description && <Typography.Text type="secondary">{config.description}</Typography.Text>}
          </div>
        )}
        <div className="date-grid__range">
          <Typography.Text id={rangeId} type="secondary">{rangePicker.label}</Typography.Text>
          <label className="date-grid__visually-hidden" htmlFor={`${rangeId}-start`}>{rangePicker.placeholder[0]}</label>
          <label className="date-grid__visually-hidden" htmlFor={`${rangeId}-end`}>{rangePicker.placeholder[1]}</label>
          <JalaliRangePicker
            allowClear={rangePicker.allowClear}
            className="date-grid__picker"
            classNames={{ popup: { root: 'date-grid__calendar' } }}
            format={rangePicker.format}
            id={{ end: `${rangeId}-end`, start: `${rangeId}-start` }}
            onChange={(dates) => {
              if (!dates) setRange(null);
              else if (dates[0] && dates[1]) setRange([toWorkDate(dates[0]), toWorkDate(dates[1])] as IsoRange);
            }}
            placeholder={rangePicker.placeholder}
            size={rangePicker.size}
            value={dateValue}
          />
        </div>
      </div>
      <EditableDataGrid<DataRow>
        {...built}
        entityName={grid.config.entity.name}
        externalRowFilter={externalRowFilter}
        features={grid.config.features}
        gridId={grid.config.id}
        initialSettings={grid.settings}
        loadRows={backend.fetchRows}
        onRowActivate={openDetails}
        readOnly
        saveRows={backend.saveRows}
        searchPlaceholder={grid.config.features.search.placeholder}
      />
      <Modal
        footer={<Button onClick={closeDetails}>{modal.closeText}</Button>}
        onCancel={closeDetails}
        open={detailsOpen}
        title={modal.title}
        width={modal.width}
      >
        {selectedRow && (
          <Descriptions
            bordered
            column={{ sm: modal.columns, xs: 1 }}
            items={modal.fields.map((field) => ({
              children: built.formatValue(field, selectedRow[field]) || modal.emptyText,
              key: field,
              label: built.fieldLabels[field],
            }))}
            size="small"
          />
        )}
      </Modal>
    </div>
  );
}

/**
 * date-grid: Jalali date range picker + read-only AG Grid + row details modal.
 * Configured by config/widgets/date-grid/<preset>/{grid,widget}.config.json,
 * overridden per page with `props.grid` / `props.widget`.
 */
export default function DateGridWidget({ widget }: WidgetProps) {
  const dataset = useDataset(widget.data);
  const loaded = useMemo(() => {
    if (dataset.status !== 'ok') return undefined;
    const gridFile = resolvePresetFile(widget, 'grid.config.json', 'grid');
    const widgetFile = resolvePresetFile(widget, 'widget.config.json', 'widget');
    const issues = [gridFile.issue, widgetFile.issue].filter((issue) => issue !== undefined);
    if (issues.length > 0) return { errors: issues, ok: false as const };
    return loadDateGrid(dataset.rows as DataRow[], widgetFile.value, gridFile.value, {
      grid: gridFile.file!,
      widget: widgetFile.file!,
    });
  }, [dataset, widget]);

  if (dataset.status === 'loading') return <Skeleton active className="p-4" paragraph={{ rows: 8 }} />;
  if (dataset.status === 'error') return <WidgetIssues issues={[{ file: 'menu.json', message: dataset.error, path: `${widget.id}.data` }]} title="داده‌ی ویجت بارگذاری نشد" />;
  if (!loaded?.ok) return <WidgetIssues issues={loaded?.errors ?? []} title="فایل‌های JSON ویجت نامعتبرند" />;
  return <DateGridContent loaded={loaded} rangeKey={widget.syncRangeWith ?? widget.id} />;
}
