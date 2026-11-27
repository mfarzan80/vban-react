import type { ReactNode } from 'react';
import type { UserInfo } from '@vben/types';
import type { MenuEntry } from '@vben/utils';

import { useEffect, useState } from 'react';
import { matchPath, Navigate, useLocation, useNavigate } from 'react-router';

import { LOGIN_PATH } from '@vben/constants';
import { useRoute } from '@vben/hooks';
import { preferences } from '@vben/preferences';
import { useAccessStore, useTimezoneStore, useUserStore } from '@vben/stores';
import { flattenRoutes } from '@vben/utils';
import { VbenFullScreenLoading } from '@vben-core/base-ui';

import { $t } from '#/locales';
import { fetchUserInfo, useAuthStore } from '#/store/auth';

import { generateAccess } from './access';
import { getMenuConfig, useMenuConfig } from './menu-source';
import { syncMenuTabs } from './menu-tabs';

let accessPromise: null | Promise<{ homePath?: string }> = null;
let appliedMenu: MenuEntry[] | undefined;

async function buildAccess(entries: MenuEntry[], user: UserInfo) {
  const { accessibleMenus, accessibleRoutes, accessCodes } = await generateAccess(entries, user.roles ?? []);
  return { accessCodes, accessMenus: accessibleMenus, accessRoutes: accessibleRoutes, isAccessChecked: true };
}

function resolveHomePath(userHome = useUserStore.getState().userInfo?.homePath) {
  const records = flattenRoutes(useAccessStore.getState().accessRoutes);
  const routed = records.filter((route) => !route.meta.link && (route.component || route.redirect));
  return [userHome, preferences.app.defaultHomePath].find(
    (path) => path && routed.some((route) => matchPath(route.fullPath, path)),
  ) ?? routed.find((route) => route.component && !route.meta.hideInMenu && !/[:*?]/.test(route.fullPath))?.fullPath;
}

function useLiveMenuAccess() {
  const entries = useMenuConfig((state) => state.entries);
  const accessToken = useAccessStore((state) => state.accessToken);
  const isAccessChecked = useAccessStore((state) => state.isAccessChecked);

  useEffect(() => {
    const user = useUserStore.getState().userInfo;
    if (!accessToken || !isAccessChecked || !user || entries === appliedMenu) return;
    let cancelled = false;
    void buildAccess(entries, user).then((access) => {
      const current = useAccessStore.getState();
      if (cancelled || getMenuConfig() !== entries || useUserStore.getState().userInfo !== user ||
          current.accessToken !== accessToken || !current.isAccessChecked) return;
      appliedMenu = entries;
      syncMenuTabs(current.accessRoutes, access.accessRoutes);
      useAccessStore.setState(access);
    }).catch((error) => {
      if (!cancelled) console.error('[menu.json]', error);
    });
    return () => { cancelled = true; };
  }, [accessToken, entries, isAccessChecked]);
}

/**
 * تولید مسیرهای دسترسی (یک بار، حتی اگر چند نگهبان هم‌زمان درخواست کنند)
 */
function ensureAccess() {
  if (!accessPromise) {
    accessPromise = (async () => {
      const userInfo = useUserStore.getState().userInfo || (await fetchUserInfo());
      let entries = getMenuConfig();
      let access = await buildAccess(entries, userInfo);
      while (entries !== getMenuConfig()) {
        entries = getMenuConfig();
        access = await buildAccess(entries, userInfo);
      }
      if (useUserStore.getState().userInfo !== userInfo || !useAccessStore.getState().accessToken) return {};
      appliedMenu = entries;
      syncMenuTabs(useAccessStore.getState().accessRoutes, access.accessRoutes);
      useAccessStore.setState(access);
      void useTimezoneStore.getState().initTimezone().catch(() => undefined);
      return { homePath: userInfo.homePath };
    })().finally(() => {
      accessPromise = null;
    });
  }
  return accessPromise;
}

function AccessLoader() {
  const location = useLocation();
  const navigate = useNavigate();
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    ensureAccess()
      .then(({ homePath }) => {
        if (cancelled) return;
        // ورود به خانه‌ی پیش‌فرض → خانه‌ی اختصاصی کاربر
        const path = location.pathname;
        if (path === '/' || path === homePath || path === preferences.app.defaultHomePath) {
          const destination = resolveHomePath(homePath);
          if (destination && destination !== path) navigate(destination, { replace: true });
        }
      })
      .catch((error_) => {
        console.error(error_);
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error) {
    return (
      <div className="flex-col-center h-full gap-2 text-muted-foreground">
        <span>{$t('ui.fallback.internalErrorDesc')}</span>
      </div>
    );
  }
  return <VbenFullScreenLoading text={`${$t('common.loadingMenu')}...`} />;
}

/**
 * نگهبان دسترسی (معادل router guard در Vben):
 * بدون توکن → صفحه‌ی ورود؛ توکن بدون مسیرهای دسترسی → تولید مسیرها
 */
function AccessGuard({ children }: { children: ReactNode }) {
  const location = useLocation();
  const route = useRoute();
  const accessToken = useAccessStore((s) => s.accessToken);
  const isAccessChecked = useAccessStore((s) => s.isAccessChecked);
  const loginExpired = useAccessStore((s) => s.loginExpired);

  // در حالت «مودال» انقضای ورود، صفحه باقی می‌ماند و مودال ورود نمایش داده می‌شود
  if (!accessToken && !(loginExpired && isAccessChecked)) {
    if (route.meta?.ignoreAccess) return <>{children}</>;
    const fullPath = `${location.pathname}${location.search}`;
    const query =
      fullPath === preferences.app.defaultHomePath || fullPath === '/'
        ? ''
        : `?redirect=${encodeURIComponent(fullPath)}`;
    return <Navigate replace to={`${LOGIN_PATH}${query}`} />;
  }

  if (!isAccessChecked) return <AccessLoader />;

  return <>{children}</>;
}

/**
 * اگر کاربر وارد شده و به صفحه‌ی ورود رفت، به مقصد هدایت شود
 */
function GuestGuard({ children }: { children: ReactNode }) {
  const location = useLocation();
  const accessToken = useAccessStore((s) => s.accessToken);
  const userInfo = useUserStore((s) => s.userInfo);
  const loginLoading = useAuthStore((s) => s.loginLoading);
  // در حین ورود، هدایت بر عهده‌ی authLogin است
  if (accessToken && !loginLoading && location.pathname === LOGIN_PATH) {
    const redirect = new URLSearchParams(location.search).get('redirect');
    return (
      <Navigate
        replace
        to={redirect ? decodeURIComponent(redirect) : userInfo?.homePath || preferences.app.defaultHomePath}
      />
    );
  }
  return <>{children}</>;
}

export { AccessGuard, GuestGuard, resolveHomePath, useLiveMenuAccess };
