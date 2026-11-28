import type { NotificationItem } from '@vben/layouts';

import rawConfig from './app.json';

interface UserMenuConfig {
  href?: string;
  icon?: string;
  path?: string;
  text: string;
}

interface AppConfig {
  header: {
    notifications: NotificationItem[];
    userDropdown: { description?: string; menus: UserMenuConfig[]; tagText?: string };
  };
  preferences: Record<string, unknown>;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * app.json: header/panel settings and Vben preference overrides.
 * Structure is documented by schemas/app.schema.json; invalid parts fall back to defaults.
 */
function readAppConfig(raw: unknown): AppConfig {
  const config = isObject(raw) ? raw : {};
  const header = isObject(config.header) ? config.header : {};
  const dropdown = isObject(header.userDropdown) ? header.userDropdown : {};
  const menus = Array.isArray(dropdown.menus)
    ? dropdown.menus.filter((item): item is UserMenuConfig => isObject(item) && typeof item.text === 'string')
    : [];
  const notifications = Array.isArray(header.notifications)
    ? header.notifications.filter(
        (item): item is NotificationItem => isObject(item) && typeof item.title === 'string' && item.id !== undefined,
      ).map((item) => ({ ...item, avatar: item.avatar ?? '', isRead: item.isRead ?? false }))
    : [];
  if (!isObject(config.preferences) && config.preferences !== undefined) console.error('[app.json] preferences باید شیء باشد');
  return {
    header: {
      notifications,
      userDropdown: {
        description: typeof dropdown.description === 'string' ? dropdown.description : undefined,
        menus,
        tagText: typeof dropdown.tagText === 'string' ? dropdown.tagText : undefined,
      },
    },
    preferences: isObject(config.preferences) ? config.preferences : {},
  };
}

const appConfig = readAppConfig(rawConfig);

export { appConfig };
export type { AppConfig, UserMenuConfig };
