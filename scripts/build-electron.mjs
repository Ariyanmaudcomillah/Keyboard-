import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve('dist-electron');
fs.mkdirSync(outDir, { recursive: true });

await Promise.all([
  esbuild.build({
    entryPoints: ['src/main/main.ts'],
    bundle: true,
    platform: 'node',
    target: 'node20',
    format: 'cjs',
    outfile: path.join(outDir, 'main.cjs'),
    external: ['electron', 'sql.js'],
    sourcemap: false,
  }),
  esbuild.build({
    entryPoints: ['src/preload/preload.ts'],
    bundle: true,
    platform: 'node',
    target: 'node20',
    format: 'cjs',
    outfile: path.join(outDir, 'preload.cjs'),
    external: ['electron'],
    sourcemap: false,
  }),
]);

console.log('Electron main and preload scripts compiled to dist-electron/.');
