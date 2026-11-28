import { Button, Skeleton } from 'antd';
import type { CustomLoadingOverlayProps, CustomNoRowsOverlayProps } from 'ag-grid-react';
import { EmptyContent } from '../../../components/EmptyContent';
import { icons } from '../../../icons';
const IconAdd = icons['add-circle-bold'];

/** Skeleton rows that mirror the real row layout, so the page doesn't jump when data arrives. */
export function LoadingOverlay(_props: CustomLoadingOverlayProps) {
  return (
    <div style={{ width: '100%', height: '100%', padding: '72px 24px 0', background: 'var(--mnl-bg-paper)', alignSelf: 'stretch' }} aria-busy="true" aria-label="در حال بارگذاری">
      {Array.from({ length: 7 }, (_, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 16, height: 64, borderBottom: '1px dashed var(--mnl-divider)' }}>
          <Skeleton.Avatar active shape="square" size={44} style={{ borderRadius: 10 }} />
          <div style={{ flex: 2 }}>
            <Skeleton.Input active size="small" style={{ width: '70%', minWidth: 0 }} />
          </div>
          <div style={{ flex: 1 }}>
            <Skeleton.Input active size="small" style={{ width: '60%', minWidth: 0 }} />
          </div>
          <div style={{ flex: 1 }}>
            <Skeleton.Button active size="small" style={{ width: 72, minWidth: 0 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export interface NoRowsParams {
  getState: () => { totalRows: number; entityName: string; readOnly: boolean };
  onAdd: () => void;
  onClearFilters: () => void;
}

/** Distinguishes "there is nothing yet" from "your filters hide everything", with the right next step for each. */
export function NoRowsOverlay(props: CustomNoRowsOverlayProps & NoRowsParams) {
  const { totalRows, entityName, readOnly } = props.getState();
  if (totalRows === 0) {
    return (
      <EmptyContent
        title={`هنوز ${entityName}ی ثبت نشده است`}
        description="اولین مورد را اضافه کنید؛ پس از ثبت تغییرات ذخیره می‌شود."
        action={
          !readOnly && (
            <Button color="default" variant="solid" icon={<IconAdd />} onClick={props.onAdd}>
              افزودن {entityName}
            </Button>
          )
        }
      />
    );
  }
  return (
    <EmptyContent
      title="نتیجه‌ای یافت نشد"
      description="هیچ ردیفی با جستجو یا فیلترهای فعلی مطابقت ندارد."
      action={<Button onClick={props.onClearFilters}>پاک کردن فیلترها</Button>}
    />
  );
}
