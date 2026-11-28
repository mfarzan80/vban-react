import type { ECOption } from '@vben/plugins/echarts';

import type { IsoRange } from '../shared/jalali-dates';
import type { WidgetProps } from '../types';
import type { Bucket, GroupBy, Row } from './aggregate';
import type { DateChartConfig } from './load';

import { useId, useMemo, useState } from 'react';

import { Segmented, Skeleton, Typography } from 'antd';

import { formatCompact, formatNumber } from '@vben/data-grid/format';
import { EchartsUI } from '@vben/plugins/echarts';
import { getEffectivePrimaryColor, usePreferences } from '@vben/preferences';
import { convertToHex } from '@vben/utils';

import { WidgetIssues } from '../shared/issue-list';
import { JalaliRangePicker } from '../shared/jalali-range-picker';
import { isInDateRange, parseWorkDate, toWorkDate } from '../shared/jalali-dates';
import { useSharedRange } from '../shared/range-store';
import { resolvePresetFile, useDataset } from '../shared/resolve';
import { aggregate, bucketRows } from './aggregate';
import { loadDateChart } from './load';

import '../date-grid/widget.css';

const GROUP_LABELS: Record<GroupBy, string> = { day: 'روزانه', month: 'ماهانه', week: 'هفتگی' };
const DEFAULT_COLORS = ['#0ea5e9', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#64748b'];

function categoriesOf(rows: Row[], field: string, labels: Record<string, string> = {}) {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const value = row[field];
    if (value === null || value === undefined || value === '') continue;
    counts.set(String(value), (counts.get(String(value)) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([value]) => ({ label: labels[value] ?? value, value }));
}

function buildOptions(config: DateChartConfig, rows: Row[], buckets: Bucket[], colors: string[], isDark: boolean): ECOption {
  const { chart, splitBy } = config;
  const axisColor = isDark ? '#a1a1aa' : '#71717a';
  const lineColor = isDark ? '#3f3f46' : '#e4e4e7';
  const base = {
    color: colors,
    legend: chart.legend === false ? undefined : { bottom: 0, icon: 'circle', itemHeight: 8, itemWidth: 8, textStyle: { color: axisColor } },
    tooltip: { trigger: chart.type === 'pie' ? 'item' : 'axis', valueFormatter: (value: unknown) => formatNumber(Number(value)) },
  };

  if (chart.type === 'pie' && splitBy) {
    return {
      ...base,
      series: [{
        avoidLabelOverlap: true,
        data: categoriesOf(rows, splitBy.field, splitBy.labels).map(({ label, value }) => ({
          name: label,
          value: aggregate(rows.filter((row) => String(row[splitBy.field]) === value), splitBy.aggregate, splitBy.valueField),
        })),
        itemStyle: { borderColor: isDark ? '#18181b' : '#fff', borderRadius: 6, borderWidth: 2 },
        label: { color: axisColor },
        radius: ['42%', '70%'],
        type: 'pie',
      }],
    } as ECOption;
  }

  const seriesType = (type: string) => (type === 'area' ? 'line' : type);
  const extra = (type: string) => ({
    ...(type === 'area' && { areaStyle: { opacity: 0.18 } }),
    ...(type !== 'bar' && { showSymbol: buckets.length <= 31, smooth: chart.smooth ?? true }),
    ...(type === 'bar' && { barMaxWidth: 28, itemStyle: { borderRadius: chart.stack ? 0 : [4, 4, 0, 0] } }),
  });
  const series: Record<string, unknown>[] = [];
  if (splitBy) {
    for (const { label, value } of categoriesOf(rows, splitBy.field, splitBy.labels)) {
      series.push({
        data: buckets.map((bucket) => aggregate(bucket.rows.filter((row) => String(row[splitBy.field]) === value), splitBy.aggregate, splitBy.valueField)),
        name: label,
        stack: chart.stack ? 'split' : undefined,
        type: seriesType(chart.type),
        ...extra(chart.type),
      });
    }
  }
  config.series?.forEach((item) => {
    const type = item.type ?? chart.type;
    series.push({
      data: buckets.map((bucket) => aggregate(bucket.rows, item.aggregate, item.field)),
      itemStyle: item.color ? { color: item.color } : undefined,
      name: item.label,
      stack: chart.stack && !splitBy ? 'series' : undefined,
      type: seriesType(type),
      ...extra(type),
    });
  });

  return {
    ...base,
    grid: { bottom: chart.legend === false ? 8 : 36, containLabel: true, left: 8, right: 8, top: 16 },
    series,
    xAxis: {
      axisLabel: { color: axisColor },
      axisLine: { lineStyle: { color: lineColor } },
      boundaryGap: chart.type === 'bar',
      data: buckets.map((bucket) => bucket.label),
      type: 'category',
    },
    yAxis: {
      axisLabel: { color: axisColor, formatter: (value: number) => formatCompact(value) },
      splitLine: { lineStyle: { color: lineColor, type: 'dashed' } },
      type: 'value',
    },
  } as ECOption;
}

function DateChartContent({ config, rangeKey, rows }: { config: DateChartConfig; rangeKey: string; rows: Row[] }) {
  const { rangePicker } = config;
  const rangeId = useId();
  const { isDark, preferences } = usePreferences();
  const [range, setRange] = useSharedRange(rangeKey, rangePicker.initialRange);
  const [groupBy, setGroupBy] = useState<GroupBy>(config.groupBy);
  const primary = convertToHex(getEffectivePrimaryColor(preferences));

  const rowsInRange = useMemo(
    () => rows.filter((row) => (range ? isInDateRange(row[config.dateField], range) : parseWorkDate(String(row[config.dateField] ?? '')) !== null)),
    [rows, range, config.dateField],
  );
  const options = useMemo(() => {
    const buckets = bucketRows(rows, config.dateField, groupBy, range);
    return buildOptions(config, rowsInRange, buckets, config.chart.colors ?? [primary, ...DEFAULT_COLORS], isDark);
  }, [config, rows, rowsInRange, groupBy, range, primary, isDark]);
  const dateValue = useMemo<[Date | null, Date | null] | null>(
    () => (range ? [parseWorkDate(range[0]), parseWorkDate(range[1])] : null),
    [range],
  );
  const summary = config.summary?.enabled ? config.summary.items : [];

  return (
    <div className="mnl-fullpage date-chart">
      <div aria-labelledby={rangeId} className="date-grid__filters" role="group">
        {config.title && (
          <div className="date-grid__heading">
            <Typography.Text strong>{config.title}</Typography.Text>
            {config.description && <Typography.Text type="secondary">{config.description}</Typography.Text>}
          </div>
        )}
        <div className="date-grid__range">
          {config.chart.type !== 'pie' && (config.groupByOptions?.length ?? 0) > 1 && (
            <Segmented
              onChange={(value) => setGroupBy(value as GroupBy)}
              options={config.groupByOptions!.map((value) => ({ label: GROUP_LABELS[value], value }))}
              size={rangePicker.size === 'large' ? 'large' : 'middle'}
              value={groupBy}
            />
          )}
          <Typography.Text id={rangeId} type="secondary">{rangePicker.label}</Typography.Text>
          <JalaliRangePicker
            allowClear={rangePicker.allowClear}
            className="date-grid__picker"
            classNames={{ popup: { root: 'date-grid__calendar' } }}
            format={rangePicker.format}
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
      {summary.length > 0 && (
        <div className="grid grid-cols-2 gap-3 px-4 pt-3 sm:grid-cols-[repeat(auto-fit,minmax(140px,1fr))]">
          {summary.map((item, index) => (
            <div className="rounded-md border border-border px-3 py-2" key={index}>
              <div className="text-xs text-muted-foreground">{item.label}</div>
              <div className="text-lg font-semibold">
                {formatNumber(aggregate(rowsInRange, item.aggregate, item.field))}
                {item.suffix && <span className="ms-1 text-xs font-normal text-muted-foreground">{item.suffix}</span>}
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="min-h-0 flex-1 p-3">
        {rowsInRange.length === 0 ? (
          <div className="flex-center h-full text-muted-foreground">در این بازه داده‌ای وجود ندارد</div>
        ) : (
          <EchartsUI height="100%" options={options} />
        )}
      </div>
    </div>
  );
}

/**
 * date-chart: Jalali date range picker + day/week/month grouping + ECharts chart + summary tiles.
 * Configured by config/widgets/date-chart/<preset>/chart.config.json (override with `props.chart`).
 */
export default function DateChartWidget({ widget }: WidgetProps) {
  const dataset = useDataset(widget.data);
  const loaded = useMemo(() => {
    if (dataset.status !== 'ok') return undefined;
    const chartFile = resolvePresetFile(widget, 'chart.config.json', 'chart');
    if (chartFile.issue) return { errors: [chartFile.issue], ok: false as const };
    return loadDateChart(dataset.rows, chartFile.value, chartFile.file);
  }, [dataset, widget]);

  if (dataset.status === 'loading') return <Skeleton active className="p-4" paragraph={{ rows: 6 }} />;
  if (dataset.status === 'error') return <WidgetIssues issues={[{ file: 'menu.json', message: dataset.error, path: `${widget.id}.data` }]} title="داده‌ی ویجت بارگذاری نشد" />;
  if (!loaded?.ok) return <WidgetIssues issues={loaded?.errors ?? []} title="فایل JSON نمودار نامعتبر است" />;
  return <DateChartContent config={loaded.config} rangeKey={widget.syncRangeWith ?? widget.id} rows={dataset.rows} />;
}
