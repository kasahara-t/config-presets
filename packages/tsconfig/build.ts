import { mkdir, writeFile } from 'node:fs/promises';

import base from './src/base.ts';
import node from './src/node.ts';
import viteReact from './src/vite-react.ts';

const output = new URL('./dist/', import.meta.url);
await mkdir(output, { recursive: true });
await Promise.all([
  writeFile(new URL('base.json', output), `${JSON.stringify(base)}\n`),
  writeFile(new URL('node.json', output), `${JSON.stringify(node)}\n`),
  writeFile(new URL('vite-react.json', output), `${JSON.stringify(viteReact)}\n`),
]);
