// Bundles tests/store.test.jsx with esbuild (ships with Vite) and runs it in Node.
import { build } from 'esbuild';
import { pathToFileURL } from 'node:url';

import { join, resolve } from 'node:path';
const out = join('node_modules', '.cache-realpool-store.test.mjs');
await build({ entryPoints: ['tests/store.test.jsx'], bundle: true, platform: 'node', format: 'esm', jsx: 'automatic', loader: { '.js': 'jsx' }, outfile: out, packages: 'external', logLevel: 'error' });
await import(pathToFileURL(resolve(out)).href);
