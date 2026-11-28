import type { CSSProperties, ReactNode } from 'react';

import type { JsonPageAction, JsonPageConfig, JsonPageWidget } from '@vben/types';

import { Component, Suspense } from 'react';
import { useNavigate } from 'react-router';

import { Alert, Button, Empty, Skeleton } from 'antd';

import { Page } from '@vben/common-ui';
import { FontAwesomeIcon } from '@vben/icons';
import { cn } from '@vben-core/shared';

import { widgetRegistry } from '#/widgets/registry';
import { PageRangeProvider } from '#/widgets/shared/range-store';

const DEFAULT_HEIGHT: Record<string, number> = { 'date-chart': 440, 'date-grid': 600 };

/** Column count per breakpoint: 1 on phones, up to layout.columns on wide screens. */
const gridColumns = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 lg:grid-cols-2',
  3: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
  4: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4',
};
const spanClasses = {
  1: '',
  2: 'lg:col-span-2',
  3: 'md:col-span-2 xl:col-span-3',
  4: 'md:col-span-2 xl:col-span-4',
};

function PageAction({ action }: { action: JsonPageAction }) {
  const navigate = useNavigate();
  const { href, icon, label, variant } = action;
  const internal = href.startsWith('/');
  return (
    <Button
      href={internal ? undefined : href}
      icon={icon && <FontAwesomeIcon icon={icon} />}
      onClick={internal ? () => navigate(href) : undefined}
      rel={internal ? undefined : 'noopener noreferrer'}
      target={internal ? undefined : '_blank'}
      type={variant}
    >
      {label}
    </Button>
  );
}

class WidgetBoundary extends Component<{ children: ReactNode; id: string }, { error?: Error }> {
  override state: { error?: Error } = {};

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  override componentDidCatch(error: Error) {
    console.error(`[widget ${this.props.id}]`, error);
  }

  override render() {
    if (this.state.error) {
      return <Alert description={this.state.error.message} showIcon title={`خطا در اجرای ویجت «${this.props.id}»`} type="error" />;
    }
    return this.props.children;
  }
}

function PageWidget({ columns, widget }: { columns: keyof typeof gridColumns; widget: JsonPageWidget }) {
  const WidgetComponent = widgetRegistry.get(widget.type);
  const span = Math.min(widget.span ?? 1, columns) as keyof typeof spanClasses;
  const height = widget.height ?? DEFAULT_HEIGHT[widget.type] ?? 400;
  const style: CSSProperties = { height: typeof height === 'number' ? `${height}px` : height };

  return (
    <section className={cn('min-w-0', spanClasses[span], widget.className)} data-widget={widget.id} style={style}>
      {WidgetComponent ? (
        <WidgetBoundary id={widget.id}>
          <Suspense fallback={<Skeleton active className="p-4" />}>
            <WidgetComponent widget={widget} />
          </Suspense>
        </WidgetBoundary>
      ) : (
        <Alert
          description={`نوع «${widget.type}» در src/widgets/registry.ts ثبت نشده است.`}
          showIcon
          title={`ویجت «${widget.id}» پیدا نشد`}
          type="error"
        />
      )}
    </section>
  );
}

/**
 * Renders a menu page from its JSON: optional header (title, description, actions)
 * and `layout.column` widgets flowing into a `layout.columns` grid.
 */
export default function JsonPageRenderer({ page, title }: { page: JsonPageConfig; title: string }) {
  const showHeader = page.showHeader !== false;
  const layout = page.layout;
  const columns = layout?.columns ?? 1;
  const heading = (
    <h1 className="flex items-center gap-2 text-lg font-semibold">
      {page.icon && <FontAwesomeIcon icon={page.icon} />}
      {page.title ?? title}
    </h1>
  );
  const actions = page.actions?.length ? (
    <div className="flex flex-wrap gap-2">
      {page.actions.map((action, index) => <PageAction action={action} key={index} />)}
    </div>
  ) : undefined;

  return (
    <Page
      className={page.className}
      contentClass="p-4"
      description={showHeader ? page.description : undefined}
      extra={showHeader ? actions : undefined}
      headerClass="flex-wrap items-center gap-3"
      title={showHeader ? heading : undefined}
    >
      {layout?.column.length ? (
        <PageRangeProvider>
          <div className={cn('grid', gridColumns[columns])} style={{ gap: layout.gap ?? 16 }}>
            {layout.column.map((widget) => <PageWidget columns={columns} key={widget.id} widget={widget} />)}
          </div>
        </PageRangeProvider>
      ) : (
        <Empty className="py-16" description="برای این صفحه هنوز ویجتی تعریف نشده است." />
      )}
    </Page>
  );
}
