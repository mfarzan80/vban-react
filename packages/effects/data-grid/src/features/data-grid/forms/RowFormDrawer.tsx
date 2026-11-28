import { Button, Drawer, Form, Input, Rate, Select, Switch, type FormInstance } from 'antd';
import type { ReactNode } from 'react';
import { Label, type LabelColor } from '../../../components/Label';
import { formatNumber, parseNumber } from '../../../utils/format';
import { fromIsoDate, JALALI_FORMAT, JalaliDatePicker, toIsoDate } from '../../../utils/jalali';
import type { Row } from '../state/commands';
import { validateValue, type Rule, type Schema } from '../state/validation';
import type { FormFieldDef } from '../types';

interface RowFormDrawerProps<T extends Row> {
  open: boolean;
  mode: 'create' | 'edit';
  entityName: string;
  initial: T | null;
  fields: FormFieldDef[];
  schema: Schema<T>;
  onClose: () => void;
  onSubmit: (values: T) => void;
}

/** Number input that accepts Persian digits and shows thousands separators. */
function NumberField({ value, onChange, suffix, placeholder }: { value?: number | null; onChange?: (v: number | null) => void; suffix?: string; placeholder?: string }) {
  return (
    <Input
      inputMode="decimal"
      value={value === null || value === undefined ? '' : formatNumber(value)}
      placeholder={placeholder}
      suffix={suffix ? <span className="mnl-muted">{suffix}</span> : undefined}
      onChange={(e) => onChange?.(parseNumber(e.target.value))}
    />
  );
}

function DateField({ value, onChange }: { value?: string | null; onChange?: (v: string | null) => void }) {
  return <JalaliDatePicker style={{ width: '100%' }} format={JALALI_FORMAT} value={fromIsoDate(value)} onChange={(d) => onChange?.(toIsoDate(d))} />;
}

function renderControl(f: FormFieldDef): ReactNode {
  switch (f.type) {
    case 'text':
      return <Input placeholder={f.placeholder} />;
    case 'textarea':
      return <Input.TextArea autoSize={{ minRows: 3, maxRows: 6 }} maxLength={500} showCount placeholder={f.placeholder} />;
    case 'number':
      return <NumberField suffix={f.suffix} placeholder={f.placeholder} />;
    case 'select':
      return (
        <Select
          showSearch={{ optionFilterProp: 'label' }}
          placeholder={f.placeholder ?? 'انتخاب کنید'}
          options={f.options?.map((o) => ({ value: o.value, label: o.label, color: o.color }))}
          optionRender={(opt) => (opt.data.color ? <Label color={opt.data.color as LabelColor}>{opt.data.label as string}</Label> : (opt.data.label as string))}
        />
      );
    case 'tags':
      return <Select mode="tags" placeholder={f.placeholder ?? 'انتخاب یا تایپ کنید'} options={f.options?.map((o) => ({ value: o.value, label: o.label }))} />;
    case 'date':
      return <DateField />;
    case 'switch':
      return <Switch />;
    case 'rating':
      return <Rate allowHalf />;
  }
}

/**
 * The guided way to add or edit a row: one field per line, inline validation, clear primary action.
 * The result goes into the same pending-changes history as inline edits.
 */
export function RowFormDrawer<T extends Row>(p: RowFormDrawerProps<T>) {
  const [form] = Form.useForm();

  const rulesFor = (field: string) => [
    {
      validator: async (_: unknown, value: unknown) => {
        const all = { ...(p.initial ?? {}), ...(form as FormInstance).getFieldsValue() } as T;
        const msg = validateValue(value, all, (p.schema as unknown as Record<string, Rule<T>[] | undefined>)[field]);
        if (msg) throw new Error(msg);
      },
    },
  ];
  const isRequired = (field: string) => !!(p.schema as Record<string, { required?: boolean }[] | undefined>)[field]?.some((r) => r.required);

  const submit = async () => {
    const values = await form.validateFields();
    p.onSubmit({ ...(p.initial as T), ...values });
  };

  return (
    <Drawer
      open={p.open}
      onClose={p.onClose}
      title={p.mode === 'create' ? `${p.entityName} جدید` : `ویرایش ${p.entityName}`}
      placement="left"
      size={480}
      destroyOnHidden
      footer={
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button onClick={p.onClose}>انصراف</Button>
          <Button color="default" variant="solid" onClick={submit}>
            {p.mode === 'create' ? `افزودن ${p.entityName}` : 'اعمال تغییرات'}
          </Button>
        </div>
      }
      styles={{ footer: { padding: 16, borderTop: '1px dashed var(--mnl-divider)' }, body: { paddingTop: 8 } }}
    >
      <Form
        key={p.initial?.id ?? 'empty'}
        form={form}
        layout="vertical"
        requiredMark="optional"
        initialValues={p.initial ?? undefined}
        onFinish={submit}
        validateTrigger={['onBlur', 'onChange']}
      >
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 16 }}>
          {p.fields.map((f) => (
            <Form.Item
              key={f.field}
              name={f.field}
              label={f.label}
              required={isRequired(f.field)}
              rules={rulesFor(f.field)}
              valuePropName={f.type === 'switch' ? 'checked' : 'value'}
              extra={f.help}
              style={{ gridColumn: f.wide ? '1 / -1' : undefined }}
            >
              {renderControl(f)}
            </Form.Item>
          ))}
        </div>
        <button type="submit" hidden />
      </Form>
      <p className="mnl-muted" style={{ fontSize: 12, marginTop: 4 }}>
        تغییرات پس از «ثبت تغییرات» در پایین صفحه ذخیره می‌شوند.
      </p>
    </Drawer>
  );
}
