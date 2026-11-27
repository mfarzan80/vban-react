export interface UserInfo {
  homePath?: string;
  id: number;
  password: string;
  realName: string;
  roles: string[];
  username: string;
}

export interface TimezoneOption {
  label: string;
  offset: number;
  timezone: string;
}

export const MOCK_USERS: UserInfo[] = [
  {
    homePath: '/dashboard/workspace',
    id: 0,
    password: '123456',
    realName: 'وبن',
    roles: ['super'],
    username: 'vben',
  },
  {
    homePath: '/dashboard/workspace',
    id: 1,
    password: '123456',
    realName: 'مدیر سیستم',
    roles: ['admin'],
    username: 'admin',
  },
  {
    homePath: '/dashboard/analytics',
    id: 2,
    password: '123456',
    realName: 'جک',
    roles: ['user'],
    username: 'jack',
  },
];

export const TIME_ZONE_OPTIONS: TimezoneOption[] = [
  { label: 'Asia/Tehran (GMT+3:30)', offset: 3.5, timezone: 'Asia/Tehran' },
  { label: 'Asia/Dubai (GMT+4)', offset: 4, timezone: 'Asia/Dubai' },
  { label: 'Europe/Istanbul (GMT+3)', offset: 3, timezone: 'Europe/Istanbul' },
  { label: 'Europe/London (GMT0)', offset: 0, timezone: 'Europe/London' },
  { label: 'America/New_York (GMT-5)', offset: -5, timezone: 'America/New_York' },
  { label: 'Asia/Shanghai (GMT+8)', offset: 8, timezone: 'Asia/Shanghai' },
  { label: 'Asia/Tokyo (GMT+9)', offset: 9, timezone: 'Asia/Tokyo' },
];
