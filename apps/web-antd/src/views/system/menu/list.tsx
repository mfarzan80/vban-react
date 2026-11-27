import type { TableColumnsType } from 'antd';
import type { MenuEntry } from '@vben/utils';

import { Table, Tag } from 'antd';

import { Page } from '@vben/common-ui';
import { VbenIcon } from '@vben/icons';

import { $t } from '#/locales';
import { useMenuConfig } from '#/router/menu-source';

const typeMeta: Record<MenuEntry['type'], { color: string; label: string }> = {
  button: { color: 'warning', label: 'system.menu.typeButton' },
  catalog: { color: 'processing', label: 'system.menu.typeCatalog' },
  embedded: { color: 'purple', label: 'system.menu.typeEmbedded' },
  link: { color: 'cyan', label: 'system.menu.typeLink' },
  menu: { color: 'success', label: 'system.menu.typeMenu' },
};

const columns: TableColumnsType<MenuEntry> = [
  {
    dataIndex: ['meta', 'title'],
    render: (_, row) => (
      <span className="inline-flex items-center gap-2">
        {row.meta.icon && <VbenIcon icon={row.meta.icon} size={16} />}
        {row.meta.title}
      </span>
    ),
    title: $t('system.menu.menuTitle'),
    width: 240,
  },
  {
    dataIndex: 'type',
    render: (type: MenuEntry['type']) => <Tag color={typeMeta[type].color}>{$t(typeMeta[type].label)}</Tag>,
    title: $t('system.menu.type'),
    width: 110,
  },
  { dataIndex: 'authCode', title: $t('system.menu.authCode'), width: 180 },
  { dataIndex: 'path', render: (value) => <code dir="ltr">{value}</code>, title: $t('system.menu.path'), width: 220 },
  { dataIndex: 'component', render: (value) => <code dir="ltr">{value}</code>, title: $t('system.menu.component'), width: 220 },
  {
    dataIndex: 'status',
    render: (status: MenuEntry['status']) => (
      <Tag color={status ? 'success' : 'error'}>{$t(status ? 'common.enabled' : 'common.disabled')}</Tag>
    ),
    title: $t('system.menu.status'),
    width: 100,
  },
];

export default function SystemMenuList() {
  const entries = useMenuConfig((state) => state.entries);
  return (
    <Page autoContentHeight title={$t('system.menu.title')}>
      <Table columns={columns} dataSource={entries} pagination={false} rowKey="id" scroll={{ x: 'max-content' }} />
    </Page>
  );
}
