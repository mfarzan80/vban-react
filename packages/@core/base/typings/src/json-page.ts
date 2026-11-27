interface JsonPageBlockBase {
  className?: string;
  id?: string;
}

interface JsonPageAction {
  href: string;
  icon?: string;
  label: string;
  variant?: 'default' | 'primary' | 'text';
}

type JsonPageCell = boolean | number | string | null;

type JsonPageBlock = JsonPageBlockBase & (
  | { type: 'alert'; description?: string; title: string; tone?: 'error' | 'info' | 'success' | 'warning' }
  | { type: 'button' } & JsonPageAction
  | { type: 'card'; children: JsonPageBlock[]; title?: string }
  | { type: 'custom'; component: string; props?: Record<string, unknown> }
  | { type: 'grid'; children: JsonPageBlock[]; columns?: 1 | 2 | 3 | 4 }
  | { type: 'input'; defaultValue?: string; label: string; placeholder?: string }
  | { type: 'statistic'; icon?: string; title: string; value: number | string }
  | {
      type: 'table';
      columns: { field: string; format?: 'date' | 'dateTime'; title: string }[];
      rows: Record<string, JsonPageCell>[];
    }
  | { type: 'text'; text: string; variant?: 'heading' | 'muted' | 'paragraph' }
);

interface JsonPageConfig {
  actions?: JsonPageAction[];
  autoContentHeight?: boolean;
  blocks?: JsonPageBlock[];
  className?: string;
  contentClass?: string;
  description?: string;
  footer?: JsonPageBlock[];
  footerClass?: string;
  headerClass?: string;
  icon?: string;
  showHeader?: boolean;
  title?: string;
}

export type { JsonPageAction, JsonPageBlock, JsonPageCell, JsonPageConfig };
