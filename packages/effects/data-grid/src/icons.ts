import { createFontAwesomeIcon } from '@vben/icons';

/** FontAwesome replacements for the Solar icons used by the original grid. */
export const icons = {
  'add-circle-bold': createFontAwesomeIcon('fa-solid:circle-plus'),
  'alt-arrow-down-linear': createFontAwesomeIcon('fa-solid:chevron-down'),
  'alt-arrow-left-linear': createFontAwesomeIcon('fa-solid:chevron-left'),
  'alt-arrow-right-linear': createFontAwesomeIcon('fa-solid:chevron-right'),
  'alt-arrow-up-linear': createFontAwesomeIcon('fa-solid:chevron-up'),
  'bag-4-bold-duotone': createFontAwesomeIcon('fa-solid:bag-shopping'),
  'box-bold-duotone': createFontAwesomeIcon('fa-solid:box'),
  'checklist-minimalistic-bold': createFontAwesomeIcon('fa-solid:list-check'),
  'close-circle-bold': createFontAwesomeIcon('fa-solid:circle-xmark'),
  'copy-bold': createFontAwesomeIcon('fa-solid:copy'),
  'cosmetic-bold-duotone': createFontAwesomeIcon('fa-solid:spray-can-sparkles'),
  'export-bold': createFontAwesomeIcon('fa-solid:file-export'),
  'headphones-round-bold-duotone': createFontAwesomeIcon('fa-solid:headphones'),
  'history-bold': createFontAwesomeIcon('fa-solid:clock-rotate-left'),
  'home-smile-bold-duotone': createFontAwesomeIcon('fa-solid:house'),
  'magnifer-linear': createFontAwesomeIcon('fa-solid:magnifying-glass'),
  'menu-dots-bold': createFontAwesomeIcon('fa-solid:ellipsis'),
  'refresh-bold': createFontAwesomeIcon('fa-solid:rotate-right'),
  'running-round-bold-duotone': createFontAwesomeIcon('fa-solid:person-running'),
  't-shirt-bold-duotone': createFontAwesomeIcon('fa-solid:shirt'),
  'trash-bin-trash-bold': createFontAwesomeIcon('fa-solid:trash-can'),
  'undo-left-round-bold': createFontAwesomeIcon('fa-solid:rotate-left'),
  'undo-right-round-bold': createFontAwesomeIcon('fa-solid:rotate-right'),
} as const;
