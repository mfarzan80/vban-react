import { normalizeRoutes } from '@vben/utils';

import { authRoutes, coreRoutes, fallbackNotFoundRoute } from './core';

/** نسخه‌ی نرمال‌شده‌ی مسیرهای ثابت (برای meta و عنوان صفحات) */
const normalizedCoreRoutes = normalizeRoutes([...coreRoutes, fallbackNotFoundRoute]);

export { authRoutes, fallbackNotFoundRoute, normalizedCoreRoutes };
