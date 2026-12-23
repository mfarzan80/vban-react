# Vben Admin React

بازنویسی کامل [Vue Vben Admin](https://github.com/vbenjs/vue-vben-admin) (نسخه‌ی ۵) با **React 19**، **Ant Design 6** و **TypeScript**؛ با رابط کاربری **فارسی** و چیدمان کاملاً **راست‌به‌چپ (RTL)**.

معماری monorepo، تنظیمات زنده‌ی ظاهر، هفت حالت چیدمان، کنترل دسترسی سمت کلاینت/سرور، زبانه‌ها با نگه‌داری وضعیت صفحه، فرم‌ساز schema-محور و سرور ماک جداگانه، همگی مطابق نسخه‌ی اصلی پیاده‌سازی شده‌اند.

## شروع سریع

### اجرای خودکار در ویندوز

روی [run-local.cmd](run-local.cmd) دوبار کلیک کنید. فایل [run-local.ps1](run-local.ps1) باید کنار آن باشد. اگر دو فایل را بیرون از مخزن اجرا کنید، اسکریپت پروژه را در پوشهٔ `vban-react` کنار همان فایل‌ها از GitHub کلون می‌کند. در کپی موجود، برای به‌روزرسانی شاخهٔ فعلی از `git pull --ff-only` استفاده می‌کند. می‌توانید مسیر دیگری را از PowerShell تعیین کنید.

```powershell
.\run-local.cmd -ProjectPath "C:\Projects\vban-react"
```

اسکریپت در صورت نیاز Git و Node.js LTS را با WinGet نصب می‌کند، وابستگی‌ها را از `package-lock.json` نصب می‌کند و برنامه را در مرورگر در [127.0.0.1:5666](http://127.0.0.1:5666) باز می‌کند. سرور ماک هم‌زمان در [127.0.0.1:5320/api](http://127.0.0.1:5320/api) اجرا می‌شود و به دیتابیس نیاز ندارد. با `Ctrl+C` هر دو سرویس متوقف می‌شوند.

برای دریافت کد و وابستگی‌ها اتصال اینترنت لازم است. اگر Git یا Node.js سازگار از قبل نصب نشده باشد، برای نصب خودکار به WinGet (بخشی از App Installer ویندوز) نیاز دارید.

### اجرای دستی

Node.js ۲۴ LTS پیشنهاد می‌شود. از شاخهٔ ۲۲، نسخهٔ ۲۲.۱۳ به بالا قابل استفاده است.

```bash
npm ci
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
      adapter/              اتصال کامپوننت‌های antd به فرم‌ساز
      api/                  درخواست‌ها (request.ts + core)
      components/           page-render (چیدمان صفحه از JSON) و اقدام‌های منو
      config/               app.json، menu.json، پیش‌تنظیم ویجت‌ها و داده‌های ماکت
      widgets/              ویجت‌ها (date-grid، date-chart) و رجیستری آن‌ها
      layouts/              چیدمان پایه و احراز هویت برنامه
      locales/langs/fa-IR/  ترجمه‌های اختصاصی برنامه
      router/               مسیرها، نگهبان دسترسی و تولید مسیرهای پویا
      store/                store احراز هویت
      views/_core/          صفحات ورود و خطا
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
    data-grid/              گرید AG Grid پیکربندی‌شونده با JSON (منتقل‌شده از ag-grid-minimal، با تم Vben)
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

### پیکربندی با JSON

کل پرتال از فایل‌های پوشهٔ [apps/web-antd/src/config](apps/web-antd/src/config) ساخته می‌شود:

| فایل | نقش |
| --- | --- |
| [app.json](apps/web-antd/src/config/app.json) | هدر و پنل: `preferences` (هر بخش از تنظیمات Vben مانند `app`، `theme`، `sidebar`، `tabbar`، `widget`، `copyright`)، `header.userDropdown` (توضیح، برچسب و گزینه‌های منوی کاربر با `path` یا `href`) و `header.notifications` |
| [menu.json](apps/web-antd/src/config/menu.json) | درخت منو و چیدمان هر صفحه (`page.layout`) |
| `widgets/<type>/<preset>/*.json` | پیش‌تنظیم هر ویجت؛ چند صفحه می‌توانند از یک پیش‌تنظیم استفاده کنند |
| `data/<name>.json` | داده‌های ماکت هر صفحه با شکل `{ "rows": [...] }`؛ هر فایل یک chunk جداست و فقط هنگام باز شدن صفحه بارگذاری می‌شود |

تنظیمات ذخیره‌شدهٔ کاربر در مرورگر بر `app.json → preferences` اولویت دارند؛ برای دیدن تغییر، از «پاک کردن حافظه و خروج» استفاده کنید. با `npm run dev` تغییر `menu.json` بدون رفرش اعمال می‌شود.

#### صفحه: layout و ویجت‌ها

همهٔ صفحات با page-render ساخته می‌شوند. ویجت‌ها به ترتیب در یک شبکهٔ `columns` ستونی (۱ تا ۴؛ در موبایل همیشه ۱) قرار می‌گیرند و هر ویجت با `span` عرض خود را تعیین می‌کند:

```json
{
  "name": "AdminLeaveRequests",
  "path": "leave-requests",
  "meta": { "title": "درخواست مرخصی", "icon": "fa-solid:umbrella-beach" },
  "page": {
    "description": "فهرست، جست‌وجو و روند درخواست‌ها",
    "layout": {
      "columns": 2,
      "gap": 16,
      "column": [
        { "id": "list-1", "type": "date-grid", "span": 2, "preset": "hr-leave", "data": "admin-leave-requests",
          "props": { "widget": { "title": "درخواست مرخصی" } } },
        { "id": "chart-1", "type": "date-chart", "span": 2, "preset": "hr-leave", "data": "admin-leave-requests",
          "syncRangeWith": "list-1", "height": 440 }
      ]
    }
  }
}
```

- `id` در صفحه یکتاست. `type` نوع ویجت، `preset` پوشهٔ پیش‌تنظیم و `data` نام فایل داده است. `height` ارتفاع قاب ویجت (پیش‌فرض گرید ۶۰۰ و نمودار ۴۴۰) است.
- `props` هر ویژگی فایل‌های پیش‌تنظیم را بازنویسی می‌کند (ادغام عمیق؛ آرایه‌ها جایگزین می‌شوند): برای گرید `props.grid` روی `grid.config.json` و `props.widget` روی `widget.config.json`، برای نمودار `props.chart` روی `chart.config.json`.
- `syncRangeWith` بازهٔ تاریخ ویجت را با ویجت دیگری از همان صفحه یکی می‌کند؛ تغییر تاریخ در یکی، دیگری را هم فیلتر می‌کند.
- `title`، `description`، `icon`، `actions` و `showHeader` سربرگ صفحه را تنظیم می‌کنند.
- خطای JSON ویجت به‌جای خود ویجت با نام فایل و مسیر فیلد نمایش داده می‌شود.

#### ویجت date-grid

بازهٔ تاریخ جلالی + گرید AG Grid (فقط‌خواندنی، با جست‌وجو، زبانه‌های وضعیت، فیلتر، خروجی) + مودال جزئیات با کلیک روی ردیف.

- `grid.config.json`: ستون‌ها، فهرست‌های انتخابی و امکانات گرید ([schema](packages/effects/data-grid/src/grid-json/schemas/grid-config.schema.json)). `mode` باید `view` باشد.
- `widget.config.json`: `title`، `gridSettings` (تنظیمات اولیهٔ کاربر: تراکم، اندازهٔ صفحه، مرتب‌سازی)، `rangePicker` (`field` ستون تاریخ، برچسب، قالب، `initialRange` با دو تاریخ میلادی یا `null`) و `modal` (عنوان، عرض، ترتیب `fields`) ([schema](apps/web-antd/src/widgets/date-grid/widget.schema.json)).

#### ویجت date-chart

بازهٔ تاریخ جلالی + گروه‌بندی روزانه/هفتگی/ماهانه + نمودار ECharts + کاشی‌های خلاصه. `chart.config.json` ([schema](apps/web-antd/src/widgets/date-chart/chart.schema.json)):

- `dateField`، `rangePicker`، `groupBy` و `groupByOptions`.
- `chart.type`: `bar`، `line`، `area` یا `pie`؛ به‌همراه `stack`، `smooth`، `legend` و `colors`.
- `series`: هر سری با `label`، `aggregate` (`count`، `sum`، `avg`، `min`، `max`) و `field` عددی.
- `splitBy`: یک سری برای هر مقدار یک فیلد (مثلاً وضعیت) با `labels` فارسی؛ نمودار دایره‌ای به آن نیاز دارد.
- `summary.items`: کاشی‌های خلاصه با همان تجمیع‌ها و `suffix`.

ویجت جدید را در یک پوشه زیر `src/widgets` بسازید و در [registry.ts](apps/web-antd/src/widgets/registry.ts) ثبت کنید.

#### منو

- نوع پیش‌فرض `menu` است. برای گروه از `catalog` و `children`، لینک خارجی `link` با `meta.link`، iframe با `embedded` و `meta.iframeSrc`، مجوز دکمه با `button` و `authCode`، و برای اقدام از `"type": "action"` با `"action": "logout"` استفاده کنید. مسیر نسبی فرزند به مسیر والد اضافه می‌شود.
- `meta.title` فارسی است (حروف و اعداد لاتین کنار متن فارسی مجازند، مانند «گزارش MWT»). آیکون‌ها با `fa-solid:`، `fa-regular:` یا `fa-brands:` مشخص می‌شوند. ترتیب منو همان ترتیب آرایه است مگر `meta.order` تعیین شود.
- `status: 0` گره را پنهان می‌کند و `meta.authority` نقش‌های مجاز را تعیین می‌کند.
- `npm test` همهٔ صفحات `menu.json` را با فایل‌های پیش‌تنظیم و داده‌شان اعتبارسنجی می‌کند.

#### لایسنس AG Grid

گرید از ماژول‌های Enterprise استفاده می‌کند. کلید لایسنس را در `VITE_AG_GRID_LICENSE_KEY` (فایل `.env.local`) قرار دهید؛ بدون کلید همهٔ امکانات کار می‌کنند ولی واترمارک و پیام کنسول نسخهٔ آزمایشی نمایش داده می‌شود.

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
