import { defineOverridesPreferences } from '@vben/preferences';
import { mergeWithArrayOverride } from '@vben-core/shared';

import { appConfig } from './config/app-config';

/**
 * تنظیمات اختصاصی این برنامه از config/app.json (بخش preferences) خوانده می‌شود.
 * تنظیمات ذخیره‌شده‌ی کاربر در مرورگر اولویت دارند؛ برای دیدن تغییرات، حافظه‌ی مرورگر را پاک کنید.
 */
export const overridesPreferences = defineOverridesPreferences(
  mergeWithArrayOverride(appConfig.preferences, { app: { name: import.meta.env.VITE_APP_TITLE } }),
);
