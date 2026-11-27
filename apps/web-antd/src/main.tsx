import { initPreferences, preferences, updatePreferences } from '@vben/preferences';
import { unmountGlobalLoading } from '@vben/utils';

import { overridesPreferences } from './preferences';

/**
 * مقداردهی تنظیمات پیش از راه‌اندازی برنامه
 */
async function initApplication() {
  // فضای نام ذخیره‌سازی: با تغییر آن تنظیمات ذخیره‌شده از نو شروع می‌شود
  const namespace = import.meta.env.VITE_APP_NAMESPACE;

  await initPreferences({ namespace, overrides: overridesPreferences });

  const { locale, name } = preferences.app;
  const app = {
    ...(locale !== 'fa-IR' ? { locale: 'fa-IR' } : {}),
    ...(['Vben Admin React', 'Vben Admin'].includes(name) ? { name: import.meta.env.VITE_APP_TITLE } : {}),
  };
  const copyright = preferences.copyright.companyName === 'Vben' ? { companyName: 'وبن' } : undefined;
  if (Object.keys(app).length || copyright) updatePreferences({ app, ...(copyright && { copyright }) });

  const { bootstrap } = await import('./bootstrap');
  await bootstrap(namespace);

  unmountGlobalLoading();
}

void initApplication();
