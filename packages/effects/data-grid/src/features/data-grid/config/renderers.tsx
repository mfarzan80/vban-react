import { Rate, Switch, Tooltip } from 'antd';
import type { CustomCellRendererProps } from 'ag-grid-react';
import type { ComponentType, CSSProperties } from 'react';
import { Label, type LabelColor } from '../../../components/Label';
import { alpha, grey, palettes } from '../../../theme/tokens';
import { formatDate, formatNumber, formatPercent, toFaDigits } from '../../../utils/format';
import type { GridContext } from '../types';
import type { OptionItem, RendererName } from './types';
import { icons } from '../../../icons';
const IconBag = icons['bag-4-bold-duotone'];
const IconBox = icons['box-bold-duotone'];
const IconCosmetic = icons['cosmetic-bold-duotone'];
const IconHeadphones = icons['headphones-round-bold-duotone'];
const IconHome = icons['home-smile-bold-duotone'];
const IconRunning = icons['running-round-bold-duotone'];
const IconShirt = icons['t-shirt-bold-duotone'];

/**
 * Cell renderers referenced by name from grid.config.json (`columns[].renderer`).
 * Anything a renderer needs from the config (option lists, field names) arrives as `cellRendererParams`.
 */
type DataRow = Record<string, unknown> & { id: string };
export interface RendererParams {
  options?: OptionItem[];
  /** Options of other columns, by field (for the product thumbnail and subtitles). */
  optionsByField?: Record<string, OptionItem[] | undefined>;
  editable?: boolean;
  suffix?: string | null;
  compareField?: string;
  subtitleFields?: string[];
  thumbnailFrom?: string;
  placeholder?: string;
  field: string;
}
type P<V = unknown> = CustomCellRendererProps<DataRow, V, GridContext<DataRow>> & RendererParams;

/** Group/pivot rows carry aggregates such as `{ value, count }`; show the number, rounded. */
const num = (v: unknown): number | null => {
  const x = v && typeof v === 'object' && 'value' in v ? (v as { value: unknown }).value : v;
  return typeof x === 'number' ? Math.round(x) : null;
};

export const ICONS: Record<string, ComponentType<{ style?: CSSProperties }>> = {
  't-shirt': IconShirt,
  running: IconRunning,
  bag: IconBag,
  headphones: IconHeadphones,
  home: IconHome,
  cosmetic: IconCosmetic,
  box: IconBox,
};

const isPalette = (c?: string): c is LabelColor => !!c && (c === 'default' || c in palettes);
const optionLabel = (options: OptionItem[] | undefined, v: unknown) => options?.find((o) => o.value === v)?.label ?? (v == null ? '' : String(v));
const Empty = () => <span className="mnl-muted">—</span>;

/** Renders text with Find-in-cells matches marked (AG Grid only highlights its own default cells). */
function Found({ p, text }: { p: P; text: string }) {
  if (!p.api || !p.node || !p.column || !text) return <>{text}</>;
  let parts: { value: string; match?: boolean; activeMatch?: boolean }[] = [];
  try {
    parts = p.api.findGetParts({ value: text, node: p.node, column: p.column }) ?? [];
  } catch {
    return <>{text}</>;
  }
  if (!parts.some((x) => x.match)) return <>{text}</>;
  return (
    <>
      {parts.map((x, i) =>
        x.match ? (
          <mark key={i} className={`mnl-find-mark${x.activeMatch ? ' is-active' : ''}`}>
            {x.value}
          </mark>
        ) : (
          <span key={i}>{x.value}</span>
        ),
      )}
    </>
  );
}

export function Thumb({ option }: { option?: OptionItem }) {
  const Icon = (option?.icon && ICONS[option.icon]) || IconBox;
  const color = option?.color && !isPalette(option.color) ? option.color : grey[500];
  return (
    <span className="mnl-product-cell__thumb" style={{ background: alpha(color, 0.12), color }}>
      <Icon />
    </span>
  );
}

/** Thumbnail + title + subtitle built from other fields, as in the Minimals product list. */
function ProductRenderer(p: P<string>) {
  const d = p.data;
  if (!d) return null;
  const thumbField = p.thumbnailFrom;
  const thumbOption = thumbField ? p.optionsByField?.[thumbField]?.find((o) => o.value === d[thumbField]) : undefined;
  const subtitle = (p.subtitleFields ?? [])
    .map((f) => optionLabel(p.optionsByField?.[f], d[f]))
    .filter(Boolean)
    .join(' · ');
  return (
    <div className="mnl-product-cell">
      {thumbField && <Thumb option={thumbOption} />}
      <div className="mnl-product-cell__text">
        <span className={`mnl-product-cell__name${p.value ? '' : ' is-empty'}`}>{p.value ? <Found p={p as P} text={String(p.value)} /> : p.placeholder || '—'}</span>
        {p.subtitleFields && <span className="mnl-product-cell__sub">{subtitle || '—'}</span>}
      </div>
    </div>
  );
}

function TextRenderer(p: P) {
  return p.value == null || p.value === '' ? <Empty /> : <span><Found p={p} text={optionLabel(p.options, p.value)} /></span>;
}

function LabelRenderer(p: P<string>) {
  const opt = p.options?.find((o) => o.value === p.value);
  if (!opt) return p.value ? <Label>{String(p.value)}</Label> : null;
  return <Label color={isPalette(opt.color) ? opt.color : 'default'}>{opt.label}</Label>;
}

function NumberRenderer(p: P<number | null>) {
  const value = num(p.value);
  if (value == null) return <Empty />;
  return (
    <span>
      {formatNumber(value)} {p.suffix && <small className="mnl-muted">{p.suffix}</small>}
    </span>
  );
}

function CurrencyRenderer(p: P<number | null>) {
  const value = num(p.value);
  if (value == null) return <Empty />;
  return (
    <span className="mnl-price">
      <span>
        {formatNumber(value)} <small className="mnl-muted">{p.suffix ?? ''}</small>
      </span>
    </span>
  );
}

/** Discounted price with the percentage off, compared against another column (validation.lessThanField). */
function SalePriceRenderer(p: P<number | null>) {
  const value = num(p.value);
  if (value == null) return <Empty />;
  const base = p.compareField ? (p.data?.[p.compareField] as number | null | undefined) : undefined;
  const off = base ? 1 - value / base : 0;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      <span>
        {formatNumber(value)} <small className="mnl-muted">{p.suffix ?? ''}</small>
      </span>
      {off > 0 && <Label color="error">{formatPercent(off)}−</Label>}
    </span>
  );
}

function StockRenderer(p: P<number | null>) {
  const v = num(p.value);
  if (v == null) return <Empty />;
  const pct = Math.min(1, v / 100);
  const [color, text] =
    v === 0 ? ['var(--mnl-error)', 'ناموجود'] : v < 10 ? ['var(--mnl-warning)', `${toFaDigits(v)} ${p.suffix ?? ''} · کم`] : ['var(--mnl-success)', `${formatNumber(v)} در انبار`];
  return (
    <div className="mnl-stock">
      <div className="mnl-stock__bar">
        <span style={{ width: `${Math.max(v === 0 ? 0 : 6, pct * 100)}%`, background: color }} />
      </div>
      <span>{text}</span>
    </div>
  );
}

function TagsRenderer(p: P<string[]>) {
  const tags = Array.isArray(p.value) ? p.value : [];
  if (!tags.length) return <Empty />;
  return (
    <div className="mnl-tags">
      {tags.slice(0, 2).map((t) => (
        <Label key={t}>{optionLabel(p.options, t)}</Label>
      ))}
      {tags.length > 2 && (
        <Tooltip title={tags.slice(2).map((t) => optionLabel(p.options, t)).join('، ')}>
          <span>
            <Label variant="outlined">+{toFaDigits(tags.length - 2)}</Label>
          </span>
        </Tooltip>
      )}
    </div>
  );
}

function RatingRenderer(p: P<number>) {
  if (!p.data) {
    // Group row: show the average as a number.
    const avg = p.value as unknown;
    const n = avg && typeof avg === 'object' && 'value' in avg ? (avg as { value: number }).value : null;
    return typeof n === 'number' ? <span>{toFaDigits(n.toFixed(1))}</span> : null;
  }
  const locked = p.context.readOnly || !p.editable;
  return <Rate allowHalf value={p.value ?? 0} disabled={locked} style={{ fontSize: 14 }} onChange={(v) => p.context.update(p.data!, p.field, v)} aria-label="امتیاز" />;
}

function SwitchRenderer(p: P<boolean>) {
  if (!p.data) return null;
  const locked = p.context.readOnly || !p.editable;
  return <Switch size="small" checked={!!p.value} disabled={locked} onChange={(v) => p.context.update(p.data!, p.field, v)} />;
}

function DateRenderer(p: P<string>) {
  return p.value ? <span>{formatDate(p.value)}</span> : <Empty />;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const RENDERERS: Record<RendererName, ComponentType<any>> = {
  text: TextRenderer,
  product: ProductRenderer,
  label: LabelRenderer,
  number: NumberRenderer,
  currency: CurrencyRenderer,
  salePrice: SalePriceRenderer,
  stock: StockRenderer,
  tags: TagsRenderer,
  rating: RatingRenderer,
  switch: SwitchRenderer,
  date: DateRenderer,
};
