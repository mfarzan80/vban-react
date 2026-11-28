import { Button, Select, Switch } from 'antd';
import { formatNumber, toFaDigits } from '../../../utils/format';
import { icons } from '../../../icons';
const IconNext = icons['alt-arrow-left-linear'];
const IconPrev = icons['alt-arrow-right-linear'];

export interface RangeStats {
  count: number;
  numericCount: number;
  sum: number;
  avg: number;
}

interface GridFooterProps {
  showDensity: boolean;
  showPager: boolean;
  pageSizes: number[];
  dense: boolean;
  onDenseChange: (v: boolean) => void;
  pageSize: number;
  onPageSizeChange: (n: number) => void;
  page: number;
  totalPages: number;
  rowCount: number;
  onPage: (page: number) => void;
  rangeStats: RangeStats | null;
}

/** "Dense" switch on the start side, rows-per-page and pager on the end side, as in Minimals. */
export function GridFooter(p: GridFooterProps) {
  const from = p.rowCount === 0 ? 0 : p.page * p.pageSize + 1;
  const to = Math.min(p.rowCount, (p.page + 1) * p.pageSize);
  return (
    <div className="mnl-grid-footer">
      {p.showDensity && (
        <label className="mnl-grid-footer__dense">
          <Switch size="small" checked={p.dense} onChange={p.onDenseChange} />
          فشرده
        </label>
      )}
      {p.rangeStats && (
        <span className="mnl-muted" style={{ display: 'inline-flex', gap: 16 }} aria-live="polite">
          <span>تعداد: {toFaDigits(p.rangeStats.count)}</span>
          {p.rangeStats.numericCount > 0 && <span>جمع: {formatNumber(p.rangeStats.sum)}</span>}
          {p.rangeStats.numericCount > 0 && <span>میانگین: {formatNumber(Math.round(p.rangeStats.avg))}</span>}
        </span>
      )}
      <div className="mnl-grid-footer__spacer" />
      {!p.showPager && <span className="mnl-grid-footer__range">{toFaDigits(p.rowCount)} ردیف</span>}
      {p.showPager && (
        <>
      <span className="mnl-grid-footer__size-label">تعداد در صفحه:</span>
      <Select
        variant="borderless"
        value={p.pageSize}
        onChange={p.onPageSizeChange}
        options={(p.pageSizes.includes(p.pageSize) ? p.pageSizes : [...p.pageSizes, p.pageSize].sort((a, b) => a - b)).map((n) => ({ value: n, label: toFaDigits(n) }))}
        popupMatchSelectWidth={false}
      />
      <span className="mnl-grid-footer__range">
        {toFaDigits(from)}–{toFaDigits(to)} از {toFaDigits(p.rowCount)}
      </span>
      <Button type="text" shape="circle" icon={<IconPrev />} disabled={p.page <= 0} onClick={() => p.onPage(p.page - 1)} aria-label="صفحه قبل" />
      <Button type="text" shape="circle" icon={<IconNext />} disabled={p.page >= p.totalPages - 1} onClick={() => p.onPage(p.page + 1)} aria-label="صفحه بعد" />
        </>
      )}
    </div>
  );
}
