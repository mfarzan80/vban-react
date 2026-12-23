import { serve } from '@hono/node-server';
import { logger } from 'hono/logger';

import { app } from './app';
import { createMenuSource } from './utils/menu-source';

const PORT = Number(process.env.MOCK_PORT ?? 5320);
const hostname = process.env.MOCK_HOST;
const getMenuConfig = createMenuSource(process.argv.includes('--live-menu'));

app.use('*', logger());

serve({ fetch: (request) => app.fetch(request, { getMenuConfig }), hostname, port: PORT }, (info) => {
  console.log(`🚀 Mock service is running at http://${hostname ?? 'localhost'}:${info.port}/api`);
});
