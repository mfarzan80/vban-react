import { Hono } from 'hono';

import { verifyAccessToken } from '../utils/jwt';
import { TIME_ZONE_OPTIONS } from '../utils/mock-data';
import {
  sleep,
  unAuthorizedResponse,
  useResponseError,
  useResponseSuccess,
} from '../utils/response';

const misc = new Hono();

/* --------------------------- منطقه‌ی زمانی --------------------------- */

const userTimezones = new Map<string, string>();

misc.get('/timezone/getTimezoneOptions', (c) => c.json(useResponseSuccess(TIME_ZONE_OPTIONS)));

misc.get('/timezone/getTimezone', async (c) => {
  const user = await verifyAccessToken(c);
  if (!user) return unAuthorizedResponse(c);
  return c.json(useResponseSuccess(userTimezones.get(user.username) ?? null));
});

misc.post('/timezone/setTimezone', async (c) => {
  const user = await verifyAccessToken(c);
  if (!user) return unAuthorizedResponse(c);
  const { timezone } = await c.req.json();
  userTimezones.set(user.username, timezone);
  return c.json(useResponseSuccess({}));
});

/* --------------------------- آپلود و وضعیت --------------------------- */

misc.post('/upload', async (c) => {
  if (!(await verifyAccessToken(c))) return unAuthorizedResponse(c);
  await sleep(800);
  return c.json(
    useResponseSuccess({
      url: 'https://unpkg.com/@vbenjs/static-source@0.1.7/source/logo-v1.webp',
    }),
  );
});

misc.get('/status', (c) => {
  const status = Number(c.req.query('status') ?? '200');
  if (status >= 400) {
    return c.json(useResponseError(`Status ${status}`, `Status ${status}`), status as any);
  }
  return c.json(useResponseSuccess({ status }), status as any);
});

misc.get('/test', (c) => c.text('Test get handler'));
misc.post('/test', (c) => c.text('Test post handler'));

export { misc };
