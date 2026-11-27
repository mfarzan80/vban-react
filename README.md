# Vben Admin React

بازنویسی کامل [Vue Vben Admin](https://github.com/vbenjs/vue-vben-admin) (نسخه‌ی ۵) با **React 19**، **Ant Design 6** و **TypeScript**؛ با رابط کاربری **فارسی** و چیدمان کاملاً **راست‌به‌چپ (RTL)**.

معماری monorepo، تنظیمات زنده‌ی ظاهر، هفت حالت چیدمان، کنترل دسترسی سمت کلاینت/سرور، زبانه‌ها با نگه‌داری وضعیت صفحه، فرم‌ساز schema-محور و سرور ماک جداگانه، همگی مطابق نسخه‌ی اصلی پیاده‌سازی شده‌اند.

## شروع سریع

پیش‌نیاز: Node.js نسخه‌ی ۲۰.۱۹ یا بالاتر.

```bash
npm install
npm run dev
```

دستور `npm run dev` دو سرویس را هم‌زمان اجرا می‌کند:

| سرویس | آدرس |
| --- | --- |
| برنامه‌ی وب (Vite) | http://localhost:5666 |
| سرور ماک (Hono) | http://localhost:5320/api |

حساب‌های آزمایشی (رمز عبور همه: `123456`):

| نام کاربری | نقش | صفحه‌ی خانه |
| --- | --- | --- |
| `vben` | super | میز کار |
| `admin` | admin | میز کار |
| `jack` | user | تحلیل‌ها |

### دستورات

| دستور | کار |
| --- | --- |
| `npm run dev` | اجرای سرور ماک و برنامه‌ی وب |
| `npm run dev:antd` | فقط برنامه‌ی وب |
| `npm run dev:mock` | فقط سرور ماک |
| `npm run build` | ساخت نسخه‌ی production در `apps/web-antd/dist` |
| `npm run preview` | پیش‌نمایش نسخه‌ی ساخته‌شده |
| `npm run typecheck` | بررسی نوع کل monorepo |

## ساختار پروژه

ساختار پوشه‌ها و نام پکیج‌ها با نسخه‌ی اصلی Vben یکی است:

```
apps/
  web-antd/                 برنامه‌ی اصلی (React + antd)
    src/
      adapter/              اتصال کامپوننت‌های antd به فرم‌ساز و جدول
      api/                  درخواست‌ها (request.ts + core/system/examples)
      layouts/              چیدمان پایه و احراز هویت برنامه
      locales/langs/fa-IR/  ترجمه‌های اختصاصی برنامه
      router/               مسیرها، نگهبان دسترسی و تولید مسیرهای پویا
      store/                store احراز هویت
      views/                صفحات
      preferences.ts        تنظیمات اختصاصی برنامه
  backend-mock/             سرور ماک (Hono + JWT + داده‌ی فارسی faker)
packages/
  @core/
    base/
      shared/               ابزارها: درخت، ادغام، رنگ، کش، تاریخ
      typings/              تایپ‌های پایه (مسیر، منو، زبانه، چیدمان)
      design/               توکن‌های طراحی CSS، انیمیشن‌ها
      icons/                آیکون‌های Font Awesome
    composables/            هوک‌های پایه (اسکرول، رسانه، تمام‌صفحه، ...)
    preferences/            مدیریت تنظیمات (zustand) و متغیرهای CSS
    ui-kit/
      base-ui/              کامپوننت‌های پایه (لوگو، دکمه‌ی آیکونی، اسکرول، ...)
      layout-ui/            VbenAdminLayout با هفت حالت چیدمان
      menu-ui/              منو (بر پایه‌ی antd Menu) و منوی دوستونه
      tabs-ui/              نوار زبانه‌ها (chrome / card / plain / brisk)
      form-ui/              فرم‌ساز schema-محور (useVbenForm)
      popup-ui/             مودال و کشو با API (useVbenModal / useVbenDrawer)
  effects/
    access/                 تولید مسیرهای قابل دسترس، useAccess، AccessControl
    common-ui/              صفحات ورود، خطا، داشبورد، پروفایل، Page، ...
    hooks/                  useRoute، useTabs، useRefresh، ...
    layouts/                BasicLayout، AuthPageLayout و ابزارک‌های سربرگ
    plugins/                ECharts
    request/                RequestClient (axios) با رهگیرها و refresh token
  constants/ icons/ locales/ preferences/ stores/ styles/ types/ utils/
internal/
  tsconfig/                 پیکربندی مشترک TypeScript
```

## مفاهیم اصلی

### تنظیمات (Preferences)

همه‌ی ظاهر برنامه از یک شیء تنظیمات می‌آید (`packages/@core/preferences/src/config.ts`). برای تغییر پیش‌فرض‌ها فقط مقادیر متفاوت را در `apps/web-antd/src/preferences.ts` بنویسید:

```ts
export const overridesPreferences = defineOverridesPreferences({
  app: { layout: 'sidebar-mixed-nav' },
  theme: { mode: 'light' },
});
```

تنظیمات کاربر در `localStorage` ذخیره می‌شود؛ پس از تغییر پیش‌فرض‌ها از «پاک کردن حافظه و خروج» در کشوی تنظیمات استفاده کنید. در کامپوننت‌ها از `usePreferences()` و خارج از React از `preferences` و `updatePreferences()` استفاده کنید.

### مسیرها و منو

منو و مسیر صفحات در [menu.json](apps/web-antd/src/router/routes/menu.json) تعریف می‌شوند. با ذخیرهٔ فایل هنگام اجرای `npm run dev`، صفحه‌های باز بدون رفرش به‌روز می‌شوند. نسخهٔ ساخته‌شده تنظیمات زمان ساخت را دارد.

```json
{
  "name": "Reports",
  "path": "/reports",
  "meta": { "title": "گزارش‌ها", "icon": "fa-solid:file-lines", "order": 10 },
  "page": {
    "description": "خلاصهٔ گزارش‌های سامانه",
    "actions": [
      { "label": "رفتن به داشبورد", "href": "/dashboard/analytics", "icon": "fa-solid:chart-area" }
    ],
    "blocks": [
      {
        "type": "grid",
        "columns": 2,
        "children": [
          { "type": "card", "children": [{ "type": "statistic", "title": "گزارش‌های فعال", "value": 12 }] },
          { "type": "card", "children": [{ "type": "text", "text": "گزارش‌ها روزانه به‌روز می‌شوند." }] }
        ]
      },
      {
        "type": "table",
        "columns": [
          { "field": "name", "title": "گزارش" },
          { "field": "date", "title": "تاریخ", "format": "date" }
        ],
        "rows": [{ "name": "گزارش ماهانه", "date": "2026-11-27" }]
      }
    ]
  }
}

```
- نمونه را به آرایهٔ فایل اضافه کنید تا مسیر `/reports` از JSON ساخته شود. برای نمایش یک صفحهٔ موجود، `component` را با مسیر آن در `views` مشخص کنید، مانند `"/dashboard/analytics"`. هر مسیر یکی از `page` یا `component` را می‌پذیرد.
- برای آیکون منو و زبانه از `meta.icon` و برای آیکون سربرگ از `page.icon` استفاده کنید. سبک آیکون را با `fa-solid:`، `fa-regular:` یا `fa-brands:` مشخص کنید. [مستندات Font Awesome](https://docs.fontawesome.com/web/setup/host-yourself/webfonts/)
- برای هر گزینه، `meta.title` را مستقیم به فارسی بنویسید. متن نشان در `meta.badge` و عنوان سفارشی زبانه در `meta.newTabTitle` نیز فارسی‌اند. شناسه‌ها، مسیرها و کدهای فنی مقدار اصلی خود را دارند. [راهنمای PDF ویرایش منو](docs/menu-json-guide-fa.pdf)
- نوع پیش‌فرض `menu` است. برای ساخت گروه از `catalog` و `children`، برای لینک خارجی از `link` و `meta.link`، برای iframe از `embedded` و `meta.iframeSrc` و برای مجوز دکمه از `button` و `authCode` استفاده کنید. مسیر نسبی فرزند به مسیر والد اضافه می‌شود. `redirect` یک آدرس داخلی مطلق است.
- `status` به‌طور پیش‌فرض ۱ است. مقدار ۰ گره و فرزندانش را از ناوبری و دسترسی خارج می‌کند. `id` اختیاری است و در نبود آن، `name` شناسهٔ فهرست مجوزهاست. `meta.authority` نقش‌های مجاز را تعیین می‌کند.
- `meta` تنظیمات آیکون، نشان، ترتیب، مسیر فعال، مسیرنما، چیدمان، پارامترهای ناوبری، نمایش ۴۰۳ و رفتار زبانه مانند `affixTab`، `keepAlive`، `hideInTab` و `maxNumOfOpenTab` را می‌پذیرد. فهرست مدیریت منو نمای فقط‌خواندنی همین درخت را نمایش می‌دهد.

#### محتوای صفحه از JSON

- عنوان سربرگ از `meta.title` می‌آید و با `page.title` قابل تغییر است. `description` و `actions` محتوای سربرگ، `blocks` محتوای اصلی و `footer` محتوای پاورقی را می‌سازند. برای پنهان کردن سربرگ از `showHeader: false` استفاده کنید.
- بلوک‌های `text`، `alert`، `button`، `input`، `statistic` و `table` برای محتوا و `card` و `grid` برای چیدمان هستند. کارت و شبکه آرایهٔ `children` می‌پذیرند. با `id` ثابت روی یک بلوک، افزودن یا جابه‌جایی بلوک‌های هم‌سطح وضعیت ورودی آن را حفظ می‌کند.
- برای شخصی‌سازی ظاهر از `className` روی بلوک و از `className`، `headerClass`، `contentClass` و `footerClass` روی صفحه استفاده کنید. ستون جدول با `format: "date"` یا `format: "dateTime"` تاریخ را در رابط کاربری به تقویم جلالی نمایش می‌دهد.
- برای کامپوننت اختصاصی از `{"type":"custom","component":"IconGallery","props":{"icons":["fa-solid:house"]}}` استفاده کنید. نام کامپوننت را در رجیستری ثبت کنید. صفحهٔ آیکون‌ها در `/demos/features/icons` از همین الگو استفاده می‌کند. [رجیستری اجزای صفحه](apps/web-antd/src/components/page-renderer/registry.tsx)

#### فونت آیکون‌ها

برای استفاده از Font Awesome Pro، فایل `Web/css/all.min.css` و پوشهٔ `Web/webfonts` را با همان ساختار در `apps/web-antd/vendor/fontawesome-pro/` قرار دهید. این پوشه محلی است. Vite در صورت وجود بسته از Pro استفاده می‌کند و در محیط‌های فاقد آن، مانند ساخت GitHub Pages، نسخهٔ Free را بارگذاری می‌کند. سبک‌های `fa-light:`، `fa-thin:` و `fa-duotone:` به بستهٔ Pro نیاز دارند.

### کنترل دسترسی

مقدار `app.accessMode`:

- `frontend` فیلتر نقش را روی تنظیمات JSON داخل مرورگر اعمال می‌کند.
- `backend` منوهای مجاز را از `GET /api/menu/all` می‌گیرد. سرور ماک نقش کاربر را روی همان JSON اعمال می‌کند.
- `mixed` مسیرهای سمت کلاینت و سرور را ترکیب می‌کند.

در سطح کامپوننت:

```tsx
<AccessControl codes={['AC_100100']} type="code">
  <Button>فقط با کد دسترسی</Button>
</AccessControl>

const { hasAccessByRoles, hasAccessByCodes } = useAccess();
```

### زبانه‌ها و نگه‌داری صفحه

صفحه‌هایی که `meta.keepAlive` دارند با کامپوننت `<Activity>` در React ۱۹ زنده نگه داشته می‌شوند؛ وضعیتشان هنگام جابه‌جایی بین زبانه‌ها حفظ می‌شود. هوک `useTabs()` عملیات بستن، سنجاق، تازه‌سازی و تغییر عنوان زبانه را فراهم می‌کند.

### فرم، مودال و جدول

```tsx
const [Form, formApi] = useVbenForm({
  schema: [{ component: 'Input', fieldName: 'name', label: 'نام', rules: 'required' }],
  handleSubmit: (values) => console.log(values),
});

const [Modal, modalApi] = useVbenModal({ title: 'ویرایش', onConfirm: save });
modalApi.setData(row).open();

const [Grid, tableApi] = useVbenTable({ api: getUserList, columns, formSchema });
```

کامپوننت‌های قابل استفاده در `schema` در `apps/web-antd/src/adapter/component.tsx` ثبت شده‌اند.

### درخواست‌ها

`requestClient` در `apps/web-antd/src/api/request.ts` توکن را اضافه می‌کند، پاسخ `{ code, data, message }` را باز می‌کند، خطای 401 را با ورود مجدد یا مودال انقضا مدیریت می‌کند و در صورت فعال بودن `enableRefreshToken` توکن را تازه می‌کند.

## تفاوت‌ها با نسخه‌ی Vue

| Vue Vben | این نسخه |
| --- | --- |
| Vue 3 + vue-router | React 19 + react-router 7 (`useRoutes` با مسیرهای پویا) |
| pinia | zustand |
| `<KeepAlive>` | `<Activity>` در React ۱۹ |
| router guard | کامپوننت `AccessGuard` |
| vue-i18n | i18next (درون‌یابی `{0}` حفظ شده است) |
| shadcn-ui + vee-validate | Ant Design 6 و `Form` آن |
| vxe-table | antd `Table` با `useVbenTable` |
| Nitro mock | Hono روی Node |
| pnpm + turbo | npm workspaces |

## ساخت و استقرار

```bash
npm run build
```

خروجی در `apps/web-antd/dist` است. آدرس API را با `VITE_GLOB_API_URL` در `apps/web-antd/.env.production` تنظیم کنید. سرور ماک فقط برای توسعه است و باید در production با API واقعی جایگزین شود.

## مجوز

MIT. بر پایه‌ی [Vue Vben Admin](https://github.com/vbenjs/vue-vben-admin) اثر vbenjs.

## دمو آنلاین

نسخه‌ی دمو روی GitHub Pages اجرا می‌شود و به بک‌اند نیاز ندارد: سرور ماک (Hono) داخل مرورگر اجرا می‌شود
(`npm run build:demo`). ورود: `vben` / `123456` (یا `admin`، `jack` با همان رمز).
