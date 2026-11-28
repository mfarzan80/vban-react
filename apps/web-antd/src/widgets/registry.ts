import type { ComponentType, LazyExoticComponent } from 'react';

import type { WidgetProps } from './types';

import { lazy } from 'react';

type WidgetComponent = LazyExoticComponent<ComponentType<WidgetProps>>;

/**
 * Widget types available to page JSON (`layout.column[].type`).
 * To add a widget: create a folder under src/widgets and register it here.
 */
const widgetRegistry = new Map<string, WidgetComponent>([
  ['date-chart', lazy(() => import('./date-chart'))],
  ['date-grid', lazy(() => import('./date-grid'))],
]);

export { widgetRegistry };
