import { Input, Select, type InputRef } from 'antd';
import type { SuppressKeyboardEventParams } from 'ag-grid-community';
import { useGridCellEditor, type CustomCellEditorProps } from 'ag-grid-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Label, type LabelColor } from '../../../components/Label';
import { normalizeDigits, parseNumber } from '../../../utils/format';
import { fromIsoDate, JALALI_FORMAT, JalaliDatePicker, toIsoDate } from '../../../utils/jalali';

/**
 * Cell editors built from antd controls so editing inside the grid looks and behaves like the
 * rest of the panel. Dropdowns render inside the editor's own container, which lives in AG Grid's
 * popup layer, so clicking an option never counts as "clicking outside" the grid.
 */

export interface EditorOption {
  value: string;
  label: string;
  color?: LabelColor;
}

/** Lets antd handle Enter and arrow keys while a dropdown editor is open. */
export const suppressDropdownKeys = (p: SuppressKeyboardEventParams) =>
  p.editing && ['Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(p.event.key);

/** Allows Enter for new lines in multi-line editors; Ctrl/Cmd+Enter still commits. */
export const suppressEnterForNewline = (p: SuppressKeyboardEventParams) =>
  p.editing && p.event.key === 'Enter' && !(p.event.ctrlKey || p.event.metaKey);

function initialText(props: CustomCellEditorProps, toText: (v: unknown) => string) {
  const { eventKey, value } = props;
  if (eventKey === 'Backspace' || eventKey === 'Delete') return '';
  if (eventKey && eventKey.length === 1) return eventKey;
  return value === null || value === undefined ? '' : toText(value);
}

export function TextEditor(props: CustomCellEditorProps) {
  const ref = useRef<InputRef>(null);
  const typedFirst = !!props.eventKey && props.eventKey.length === 1;
  const [text, setText] = useState(() => initialText(props, String));

  useEffect(() => {
    if (text !== (props.value ?? '')) props.onValueChange(text === '' ? null : text);
    const input = ref.current?.input;
    input?.focus();
    if (typedFirst) input?.setSelectionRange(text.length, text.length);
    else input?.select();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Input
      ref={ref}
      className="mnl-cell-input"
      variant="borderless"
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        props.onValueChange(e.target.value === '' ? null : e.target.value);
      }}
    />
  );
}

export function NumberEditor(props: CustomCellEditorProps & { suffix?: string; integer?: boolean }) {
  const ref = useRef<InputRef>(null);
  const typedFirst = !!props.eventKey && props.eventKey.length === 1;
  const [text, setText] = useState(() => normalizeDigits(initialText(props, (v) => String(v))));
  const parsed = parseNumber(text);
  const invalid = text.trim() !== '' && (parsed === null || (props.integer && !Number.isInteger(parsed)));

  useGridCellEditor({ isCancelAfterEnd: () => !!invalid });

  useEffect(() => {
    props.onValueChange(parseNumber(text));
    const input = ref.current?.input;
    input?.focus();
    if (typedFirst) input?.setSelectionRange(text.length, text.length);
    else input?.select();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Input
      ref={ref}
      className="mnl-cell-input mnl-cell-input--number"
      variant="borderless"
      inputMode="decimal"
      status={invalid ? 'error' : undefined}
      value={text}
      suffix={props.suffix ? <span className="mnl-muted">{props.suffix}</span> : undefined}
      onChange={(e) => {
        const v = normalizeDigits(e.target.value);
        setText(v);
        props.onValueChange(parseNumber(v));
      }}
    />
  );
}

function PopupShell({ width, children }: { width: number; children: (container: () => HTMLElement) => ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div ref={ref} className="mnl-popup-editor" style={{ width }}>
      {children(() => ref.current ?? document.body)}
    </div>
  );
}

export function SelectEditor(props: CustomCellEditorProps & { options: EditorOption[]; allowClear?: boolean }) {
  const width = Math.max(props.column.getActualWidth(), 200);
  return (
    <PopupShell width={width}>
      {(container) => (
        <Select
          autoFocus
          defaultOpen
          showSearch={{ optionFilterProp: 'label' }}
          allowClear={props.allowClear}
          style={{ width: '100%' }}
          value={props.value ?? undefined}
          getPopupContainer={container}
          listHeight={280}
          options={props.options.map((o) => ({ value: o.value, label: o.label, color: o.color }))}
          optionRender={(opt) =>
            opt.data.color ? <Label color={opt.data.color as LabelColor}>{opt.data.label as string}</Label> : <span>{opt.data.label as string}</span>
          }
          onChange={(v) => {
            props.onValueChange(v ?? null);
            setTimeout(() => props.stopEditing(), 0);
          }}
        />
      )}
    </PopupShell>
  );
}

export function TagsEditor(props: CustomCellEditorProps & { options: string[] }) {
  const width = Math.max(props.column.getActualWidth(), 280);
  const [value, setValue] = useState<string[]>(Array.isArray(props.value) ? props.value : []);
  return (
    <PopupShell width={width}>
      {(container) => (
        <Select
          mode="tags"
          autoFocus
          defaultOpen
          style={{ width: '100%' }}
          value={value}
          placeholder="برچسب را انتخاب یا تایپ کنید"
          getPopupContainer={container}
          options={props.options.map((t) => ({ value: t, label: t }))}
          onChange={(v: string[]) => {
            setValue(v);
            props.onValueChange(v);
          }}
          tokenSeparators={['،', ',']}
        />
      )}
    </PopupShell>
  );
}

export function DateEditor(props: CustomCellEditorProps) {
  return (
    <PopupShell width={Math.max(props.column.getActualWidth(), 220)}>
      {(container) => (
        <JalaliDatePicker
          autoFocus
          defaultOpen
          style={{ width: '100%' }}
          format={JALALI_FORMAT}
          value={fromIsoDate(props.value)}
          getPopupContainer={container}
          allowClear={false}
          onChange={(d) => {
            props.onValueChange(toIsoDate(d));
            setTimeout(() => props.stopEditing(), 0);
          }}
        />
      )}
    </PopupShell>
  );
}

export function LongTextEditor(props: CustomCellEditorProps) {
  const [text, setText] = useState(() => initialText(props, String));
  return (
    <div className="mnl-popup-editor mnl-popup-editor--textarea">
      <Input.TextArea
        autoFocus
        value={text}
        autoSize={{ minRows: 3, maxRows: 8 }}
        maxLength={500}
        showCount
        onChange={(e) => {
          setText(e.target.value);
          props.onValueChange(e.target.value);
        }}
        onFocus={(e) => e.target.setSelectionRange(e.target.value.length, e.target.value.length)}
      />
      <div className="mnl-popup-editor__hint">
        <kbd>Ctrl</kbd>+<kbd>Enter</kbd> ثبت · <kbd>Esc</kbd> انصراف
      </div>
    </div>
  );
}

