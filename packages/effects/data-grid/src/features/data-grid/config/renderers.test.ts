import type { ComponentProps } from 'react';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { RENDERERS } from './renderers';

function renderText(parts: unknown) {
  const findGetParts = vi.fn(() => parts);
  const props = {
    api: { findGetParts },
    column: {},
    field: 'task',
    node: {},
    value: 'تعمیر موتور',
  } as ComponentProps<typeof RENDERERS.text>;
  return { html: renderToStaticMarkup(createElement(RENDERERS.text, props)), findGetParts };
}

describe('text renderer Find highlighting', () => {
  it('keeps the cell text when the grid returns no Find parts', () => {
    const { html, findGetParts } = renderText(undefined);
    expect(findGetParts).toHaveBeenCalledOnce();
    expect(html).toBe('<span>تعمیر موتور</span>');
  });

  it('keeps the cell text when no matches exist', () => {
    expect(renderText([{ value: 'تعمیر موتور' }]).html).toBe('<span>تعمیر موتور</span>');
  });

  it('marks matching text and the active match', () => {
    const { html } = renderText([
      { value: 'تعمیر ' },
      { value: 'موتور', match: true, activeMatch: true },
    ]);
    expect(html).toContain('<mark class="mnl-find-mark is-active">موتور</mark>');
    expect(html).toContain('تعمیر ');
  });
});
