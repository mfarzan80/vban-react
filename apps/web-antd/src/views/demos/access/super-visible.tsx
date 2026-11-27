import { Fallback } from '@vben/common-ui';

/**
 * صفحه‌ای که فقط برای نقش مدیر ارشد قابل مشاهده است
 */
export default function AccessVisiblePage() {
  return (
    <Fallback
      description="این صفحه فقط در منوی کاربرانی با نقش مدیر ارشد نمایش داده می‌شود."
      showBack={false}
      status="coming-soon"
      title="فقط برای مدیر ارشد قابل مشاهده"
    />
  );
}
