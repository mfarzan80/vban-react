import { DatePicker } from 'antd';
import pickerFaIR from 'antd/es/date-picker/locale/fa_IR';
import type { ComponentProps } from 'react';
import { jalaliAdapter } from './jalali-dates';

const { RangePicker } = DatePicker.generatePicker<Date>(jalaliAdapter);
const popupAlign = { overflow: { adjustX: true, adjustY: true, shiftX: true } };
const locale: typeof pickerFaIR = {
  ...pickerFaIR,
  lang: {
    ...pickerFaIR.lang,
    locale: 'fa_IR',
    yearFormat: 'YYYY',
    cellYearFormat: 'YYYY',
    cellDateFormat: 'D',
    monthFormat: 'MMMM',
    monthBeforeYear: false,
  },
};

export function JalaliRangePicker(props: ComponentProps<typeof RangePicker>) {
  return <RangePicker locale={locale} popupAlign={popupAlign} {...props} />;
}
