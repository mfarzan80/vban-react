import { existsSync, readFileSync, watch } from 'node:fs';

import type { MenuEntry } from '../../../../packages/utils/src/helpers/menu-config';
import { getMenuViewCandidates, parseMenuConfig } from '../../../../packages/utils/src/helpers/menu-config';

const menuFile = new URL('../../../web-antd/src/router/routes/menu.json', import.meta.url);
const viewsDirectory = new URL('../../../web-antd/src/views/', import.meta.url);

function parseMenuFile(raw: string) {
  return parseMenuConfig(raw, (component) => getMenuViewCandidates(component).some(
    (file) => existsSync(new URL(file.slice(1), viewsDirectory)),
  ));
}

function validateMenuFile() {
  return parseMenuFile(readFileSync(menuFile, 'utf8'));
}

function createMenuSource(live: boolean): () => MenuEntry[] {
  if (!live) {
    const entries = validateMenuFile();
    return () => entries;
  }

  let lastRead: string | undefined;
  let entries: MenuEntry[] = [];

  function refresh() {
    try {
      const raw = readFileSync(menuFile, 'utf8');
      if (raw !== lastRead) {
        lastRead = raw;
        entries = parseMenuFile(raw);
      }
    } catch (error) {
      console.error('[menu.json]', error);
    }
    return entries;
  }

  refresh();
  watch(new URL('.', menuFile), { persistent: false }, (_, filename) => {
    if (filename === 'menu.json' || filename === null) refresh();
  }).on('error', (error) => console.error('[menu.json]', error));
  return refresh;
}

export { createMenuSource, validateMenuFile };
