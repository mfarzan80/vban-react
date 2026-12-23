import { fileURLToPath } from 'node:url';

import { build } from 'vite';
import { expect, it } from 'vitest';

it('retains AG Grid module registration when bundling the public named export', async () => {
  const entry = fileURLToPath(new URL('./__grid_registration_entry__.ts', import.meta.url));
  const result = await build({
    configFile: false,
    logLevel: 'silent',
    plugins: [{
      name: 'grid-registration-test',
      resolveId: (id) => id === entry ? `\0${entry}` : undefined,
      load: (id) => id === `\0${entry}` ? 'export { EditableDataGrid } from "@vben/data-grid";' : undefined,
    }],
    build: {
      write: false,
      minify: false,
      lib: { entry, formats: ['es'] },
      rolldownOptions: {
        external: (id) => !id.startsWith('.') && !id.startsWith('/') && !id.startsWith('\0')
          && id !== entry && id !== '@vben/data-grid',
      },
    },
  });
  const outputs = Array.isArray(result) ? result : [result];
  const setupPath = fileURLToPath(new URL('./setup.ts', import.meta.url));
  const setup = outputs.flatMap((output) => 'output' in output ? output.output : [])
    .flatMap((chunk) => chunk.type === 'chunk' ? [chunk.modules[setupPath]] : [])
    .find((module) => module !== undefined);
  expect(setup?.renderedLength).toBeGreaterThan(0);
}, 30_000);
