import type { Mode } from './tokens';

import { usePreferences } from '@vben/preferences';

/** Light/dark mode from Vben preferences (replaces the standalone app's ThemeModeProvider). */
export function useThemeMode(): { mode: Mode } {
  const { isDark } = usePreferences();
  return { mode: isDark ? 'dark' : 'light' };
}
