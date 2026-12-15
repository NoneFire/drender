/**
 * Build the single offline runtime shipped with drender-skill.
 *
 *   pnpm run build
 *   node drender-skill/src/build-runtime.mjs
 *
 * Outputs:
 *   assets/drender.js                 UI + charts + tables + triage (IIFE, readable)
 *   assets/vendor/g2.min.js           AntV G2 5.4.8 (MIT)
 *   assets/vendor/echarts.min.js      Apache ECharts 6.1.0 (Apache-2.0)
 *   assets/vendor/mermaid.min.js      Mermaid 12.2.0 (MIT)
 *   assets/vendor/infographic.min.js  AntV Infographic 0.2.20 (MIT)
 *   assets/vendor/t8.min.js           AntV T8 0.3.1 (MIT)
 *
 * All source files come from this repository's own devDependencies, so the
 * checkout is fully self-contained.
 */
import { build } from 'esbuild';
import { copyFile, mkdir, stat, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const skillRoot = resolve(here, '..');
const repoRoot = resolve(skillRoot, '..');

await mkdir(resolve(skillRoot, 'assets/vendor'), { recursive: true });

await build({
  entryPoints: [resolve(here, 'runtime/components.js')],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2020'],
  outfile: resolve(skillRoot, 'assets/drender.js'),
  legalComments: 'none',
  charset: 'utf8',
});

const vendors = [
  ['node_modules/@antv/g2/dist/g2.min.js', 'g2.min.js'],
  ['node_modules/echarts/dist/echarts.min.js', 'echarts.min.js'],
  ['node_modules/mermaid/dist/mermaid.min.js', 'mermaid.min.js'],
  ['node_modules/@antv/infographic/dist/infographic.min.js', 'infographic.min.js'],
  ['node_modules/@antv/t8/dist/t8.min.js', 't8.min.js'],
];
for (const [source, target] of vendors) {
  await copyFile(resolve(repoRoot, source), resolve(skillRoot, 'assets/vendor', target));
}

await writeFile(resolve(skillRoot, 'assets/vendor/LICENSES.md'), [
  '# Vendored browser runtimes',
  '',
  'These files are unmodified official builds copied from the npm packages below so generated reports open offline.',
  '',
  '- `g2.min.js` — AntV G2 5.4.8, MIT License, https://github.com/antvis/G2',
  '- `echarts.min.js` — Apache ECharts 6.1.0, Apache-2.0 License, https://github.com/apache/echarts',
  '- `mermaid.min.js` — Mermaid 12.2.0, MIT License, https://github.com/mermaid-js/mermaid',
  '- `infographic.min.js` — AntV Infographic 0.2.20, MIT License, https://github.com/antvis/Infographic',
  '- `t8.min.js` — AntV T8 0.3.1, MIT License, https://github.com/antvis/T8',
  '',
  'Each project keeps its own copyright and license; full license texts are distributed in the corresponding npm packages.',
  '',
].join('\n'), 'utf8');

for (const file of ['assets/drender.js', ...vendors.map(([, target]) => `assets/vendor/${target}`)]) {
  const info = await stat(resolve(skillRoot, file));
  console.log(`${file.padEnd(30)} ${(info.size / 1024).toFixed(1)} KB`);
}
