import type { JsonPageAction, JsonPageBlock, JsonPageCell, JsonPageConfig } from '@vben/types';

import { Alert, Button, Card, Input, Statistic, Table } from 'antd';
import { useNavigate } from 'react-router';

import { Page } from '@vben/common-ui';
import { FontAwesomeIcon } from '@vben/icons';
import { cn, formatJalali, formatJalaliDateTime } from '@vben-core/shared';

import { customPageBlocks } from './registry';

const gridColumns = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
};

function PageAction({ action, className }: { action: JsonPageAction; className?: string }) {
  const navigate = useNavigate();
  const { href, icon, label, variant } = action;
  const internal = href.startsWith('/');

  return (
    <Button
      className={className}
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

function renderCell(value: JsonPageCell | undefined, format?: 'date' | 'dateTime') {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean') return value ? 'بله' : 'خیر';
  if (format === 'date') return formatJalali(value);
  if (format === 'dateTime') return formatJalaliDateTime(value);
  return value;
}

function PageBlock({ block }: { block: JsonPageBlock }) {
  const { className } = block;

  switch (block.type) {
    case 'alert':
      return <Alert className={className} description={block.description} showIcon title={block.title} type={block.tone} />;
    case 'button':
      return <PageAction action={block} className={cn('self-start justify-self-start', className)} />;
    case 'card':
      return (
        <Card className={className} title={block.title}>
          <PageBlocks blocks={block.children} />
        </Card>
      );
    case 'custom': {
      const Component = customPageBlocks.get(block.component);
      if (!Component) return <Alert className={className} description={block.component} title="جزء صفحه پیدا نشد." type="error" />;
      return <Component className={className} data={block.props ?? {}} />;
    }
    case 'grid':
      return (
        <div className={cn('grid gap-4', gridColumns[block.columns ?? 2], className)}>
          <PageBlocks blocks={block.children} />
        </div>
      );
    case 'input':
      return (
        <label className={cn('grid w-full max-w-md gap-2', className)}>
          <span>{block.label}</span>
          <Input defaultValue={block.defaultValue} placeholder={block.placeholder} />
        </label>
      );
    case 'statistic':
      return (
        <Statistic
          className={className}
          prefix={block.icon && <FontAwesomeIcon icon={block.icon} />}
          title={block.title}
          value={block.value}
        />
      );
    case 'table':
      return (
        <Table
          className={className}
          columns={block.columns.map(({ field, format, title }) => ({
            key: field,
            render: (_, { cells }) => renderCell(Object.hasOwn(cells, field) ? cells[field] : undefined, format),
            title,
          }))}
          dataSource={block.rows.map((cells, key) => ({ cells, key }))}
          scroll={{ x: 'max-content' }}
        />
      );
    case 'text':
      return block.variant === 'heading'
        ? <h2 className={cn('text-lg font-semibold', className)}>{block.text}</h2>
        : <p className={cn('whitespace-pre-wrap', block.variant === 'muted' && 'text-muted-foreground', className)}>{block.text}</p>;
  }
}

function PageBlocks({ blocks }: { blocks?: JsonPageBlock[] }) {
  return blocks?.map((block, index) => (
    <PageBlock block={block} key={block.id ? `id:${block.id}` : `index:${index}`} />
  ));
}

export default function JsonPageRenderer({ page, title }: { page: JsonPageConfig; title: string }) {
  const showHeader = page.showHeader !== false;
  const heading = (
    <h1 className="flex items-center gap-2">
      {page.icon && <FontAwesomeIcon icon={page.icon} />}
      {page.title ?? title}
    </h1>
  );
  const actions = page.actions?.length ? (
    <div className="flex flex-wrap gap-2">
      {page.actions.map((action, index) => <PageAction action={action} key={index} />)}
    </div>
  ) : undefined;
  const footer = page.footer?.length ? (
    <div className="flex flex-wrap items-center gap-4">
      <PageBlocks blocks={page.footer} />
    </div>
  ) : undefined;

  return (
    <Page
      autoContentHeight={page.autoContentHeight}
      className={page.className}
      contentClass={page.contentClass}
      description={showHeader ? page.description : undefined}
      extra={showHeader ? actions : undefined}
      footer={footer}
      footerClass={page.footerClass}
      headerClass={cn('flex-wrap items-center gap-3', page.headerClass)}
      title={showHeader ? heading : undefined}
    >
      <div className="flex flex-col gap-4">
        <PageBlocks blocks={page.blocks} />
      </div>
    </Page>
  );
}
