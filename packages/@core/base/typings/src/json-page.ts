/** A button in the page header. */
interface JsonPageAction {
  href: string;
  icon?: string;
  label: string;
  variant?: 'default' | 'primary' | 'text';
}

type JsonPageSpan = 1 | 2 | 3 | 4;

/**
 * One widget placed on the page. A widget is a small set of connected components
 * (e.g. date range picker + grid + details modal) configured entirely by JSON:
 * `preset` picks the widget's JSON files, `props` overrides any of their properties.
 */
interface JsonPageWidget {
  className?: string;
  /** Dataset file name under config/data (without .json). */
  data?: string;
  /** Height of the widget frame in px (or any CSS length). */
  height?: number | string;
  /** Unique within the page. */
  id: string;
  /** Preset folder under config/widgets/<type>/. */
  preset?: string;
  /** Deep-merged over the preset files (arrays replace). */
  props?: Record<string, unknown>;
  /** Columns the widget occupies (clamped to layout.columns). */
  span?: JsonPageSpan;
  /** Share the date range with another widget on the same page (its id). */
  syncRangeWith?: string;
  type: string;
}

interface JsonPageLayout {
  /** Widgets in reading order; they flow into the column grid. */
  column: JsonPageWidget[];
  /** Number of grid columns on wide screens (1 on mobile). Default 1. */
  columns?: JsonPageSpan;
  /** Gap between widgets in px. Default 16. */
  gap?: number;
}

interface JsonPageConfig {
  actions?: JsonPageAction[];
  className?: string;
  description?: string;
  icon?: string;
  /** Widgets of the page; a page without layout shows an empty state. */
  layout?: JsonPageLayout;
  showHeader?: boolean;
  title?: string;
}

export type { JsonPageAction, JsonPageConfig, JsonPageLayout, JsonPageSpan, JsonPageWidget };
