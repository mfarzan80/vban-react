import { useEffect } from 'react';

import { VbenFullScreenLoading } from '@vben-core/base-ui';

import { logout } from '#/store/auth';

/** Route of a menu item with `"type": "action", "action": "logout"`. */
export default function LogoutAction() {
  useEffect(() => {
    void logout();
  }, []);
  return <VbenFullScreenLoading />;
}
