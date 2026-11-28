import { Modal } from 'antd';
import { Fragment } from 'react';
import { MOD } from './ChangesBar';

const GROUPS: { title: string; items: [string, string[]][] }[] = [
  {
    title: 'ویرایش',
    items: [
      ['شروع ویرایش سلول', ['Enter']],
      ['شروع ویرایش با تایپ', ['حرف یا عدد']],
      ['ثبت و رفتن به سطر پایین', ['Enter']],
      ['ثبت و رفتن به سلول بعد', ['Tab']],
      ['انصراف از ویرایش', ['Esc']],
      ['پاک کردن سلول‌های انتخاب‌شده', ['Delete']],
    ],
  },
  {
    title: 'سطرها',
    items: [
      ['سطر جدید', ['Alt', 'N']],
      ['جابجایی سطر به بالا / پایین', ['Alt', '↑ / ↓']],
      ['حذف سطرهای انتخاب‌شده', ['Shift', 'Delete']],
      ['انتخاب سطر', ['Space']],
    ],
  },
  {
    title: 'تاریخچه و ثبت',
    items: [
      ['بازگردانی', [MOD, 'Z']],
      ['انجام دوباره', [MOD, 'Shift', 'Z']],
      ['بازبینی و ثبت تغییرات', [MOD, 'S']],
    ],
  },
  {
    title: 'جدول',
    items: [
      ['کپی / چسباندن (مثل اکسل)', [MOD, 'C / V']],
      ['انتخاب بازه', ['Shift', '← ↑ → ↓']],
      ['منوی ستون', ['Alt', '↓']],
      ['همین راهنما', ['?']],
    ],
  },
];

export function ShortcutsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onCancel={onClose} footer={null} title="میانبرهای صفحه‌کلید" width={520}>
      {GROUPS.map((g) => (
        <div key={g.title} style={{ marginBottom: 20 }}>
          <div className="mnl-section-title">{g.title}</div>
          <div className="mnl-shortcuts">
            {g.items.map(([label, keys]) => (
              <Fragment key={label}>
                <span>{label}</span>
                <span className="mnl-shortcuts__keys">
                  {keys.map((k) => (
                    <kbd key={k}>{k}</kbd>
                  ))}
                </span>
              </Fragment>
            ))}
          </div>
        </div>
      ))}
    </Modal>
  );
}
