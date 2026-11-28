import type { NotificationItem } from '@vben/layouts';

import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';

import { AuthenticationLoginExpiredModal } from '@vben/common-ui';
import { useWatermark } from '@vben/hooks';
import {
  BasicLayout as VbenBasicLayout,
  LockScreen,
  Notification,
  UserDropdown,
} from '@vben/layouts';
import { usePreferences } from '@vben/preferences';
import { useAccessStore, useUserStore } from '@vben/stores';
import { openWindow } from '@vben/utils';

import { appConfig } from '#/config/app-config';
import { logout } from '#/store/auth';
import LoginForm from '#/views/_core/authentication/login';

/**
 * چیدمان پایه‌ی برنامه با ابزارک‌های اختصاصی
 */
function BasicLayout() {
  const navigate = useNavigate();
  const userInfo = useUserStore((s) => s.userInfo);
  const loginExpired = useAccessStore((s) => s.loginExpired);
  const { isDark, preferences } = usePreferences();
  const { destroyWatermark, updateWatermark } = useWatermark();
  const [notifications, setNotifications] = useState<NotificationItem[]>(appConfig.header.notifications);

  const avatar = userInfo?.avatar || preferences.app.defaultAvatar;
  const showDot = notifications.some((item) => !item.isRead);

  const { userDropdown } = appConfig.header;
  const menus = useMemo(
    () =>
      userDropdown.menus.map(({ href, icon, path, text }) => ({
        handler: () => (path ? navigate(path) : href && openWindow(href)),
        icon,
        text,
      })),
    [navigate, userDropdown.menus],
  );

  // واترمارک بر اساس تنظیمات
  useEffect(() => {
    if (preferences.app.watermark) {
      updateWatermark({
        content: preferences.app.watermarkContent || `${userInfo?.username ?? ''} - ${userInfo?.realName ?? ''}`,
      });
    } else {
      destroyWatermark();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preferences.app.watermark, preferences.app.watermarkContent, userInfo, isDark]);

  function handleClick(item: NotificationItem) {
    if (!item.link) return;
    if (/^https?:\/\//.test(item.link)) window.open(item.link, '_blank');
    else navigate(item.link);
  }

  return (
    <VbenBasicLayout
      extra={
        <AuthenticationLoginExpiredModal avatar={avatar} open={loginExpired}>
          <LoginForm />
        </AuthenticationLoginExpiredModal>
      }
      lockScreen={<LockScreen avatar={avatar} onToLogin={() => void logout()} />}
      notification={
        <Notification
          dot={showDot}
          notifications={notifications}
          onClear={() => setNotifications([])}
          onClick={handleClick}
          onMakeAll={() => setNotifications((list) => list.map((item) => ({ ...item, isRead: true })))}
          onRead={(item) =>
            setNotifications((list) => list.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)))
          }
          onRemove={(item) => setNotifications((list) => list.filter((n) => n.id !== item.id))}
        />
      }
      onClearPreferencesAndLogout={() => void logout(false)}
      userDropdown={
        <UserDropdown
          avatar={avatar}
          description={userDropdown.description}
          menus={menus}
          onLogout={() => void logout(false)}
          tagText={userDropdown.tagText}
          text={userInfo?.realName}
        />
      }
    />
  );
}

export { BasicLayout };
