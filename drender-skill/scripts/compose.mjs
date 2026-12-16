#!/usr/bin/env node
/**
 * drender-skill composer — turn an authored HTML page into one offline file.
 *
 *   node scripts/compose.mjs report.src.html -o report.html
 *
 * The source is ordinary HTML with two optional placeholder comments:
 *   <!-- drender:styles -->   inline assets/drender.css
 *   <!-- drender:runtime -->  inline needed vendor runtimes (AntV G2, ECharts, Mermaid, Infographic, T8) + drender.js
 *
 * No npm install is needed at compose time; everything is shipped inside the skill.
 */
import { readFile, writeFile, stat } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const skillRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function parseArgs(argv) {
  const args = { input: undefined, output: undefined };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === '-o' || value === '--output') {
      args.output = argv[++index];
    } else if (value === '-h' || value === '--help') {
      args.help = true;
    } else if (!args.input) {
      args.input = value;
    } else {
      throw new Error(`Unexpected argument: ${value}`);
    }
  }
  return args;
}

async function readAsset(relativePath) {
  return readFile(resolve(skillRoot, relativePath), 'utf8');
}

function inlineScript(code) {
  return code.replace(/<\/script/gi, '<\\/script');
}

function inlineStyle(css) {
  return css.replace(/<\/style/gi, '<\\/style');
}

const ECHARTS_TYPES = new Set(['funnel', 'combo', 'waterfall', 'candlestick', 'kline', 'boxplot', 'heatmap', 'sankey', 'treemap', 'radar', 'gauge', 'map']);

/** Inspect real <dr-sql>/<dr-chart> configs to decide which chart engine(s) a page needs. */
function chartEngines(markup) {
  let g2 = false;
  let echarts = false;
  const elementPattern = /<(dr-sql|dr-chart)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let match;
  while ((match = elementPattern.exec(markup))) {
    let type = 'line';
    const json = /<script\b[^>]*type=["']application\/json["'][^>]*>([\s\S]*?)<\/script>/i.exec(match[2]);
    if (json) {
      try {
        const spec = JSON.parse(json[1]);
        const isSql = match[1].toLowerCase() === 'dr-sql';
        let useViz = true;
        if (isSql) {
          const views = Array.isArray(spec.views)
            ? spec.views.map((view) => String(view).toLowerCase())
            : null;
          useViz = Boolean(spec.visualization && typeof spec.visualization === 'object')
            && (!views || views.includes('visualization') || views.includes('viz'));
        }
        if (!useViz) continue;
        const viz = isSql ? spec.visualization : (spec.visualization || spec.chart);
        if (viz && typeof viz.type === 'string') type = viz.type.toLowerCase();
      } catch { /* check.mjs reports invalid JSON; keep the default engine for composing */ }
    }
    if (ECHARTS_TYPES.has(type)) echarts = true;
    else g2 = true;
  }
  return { g2, echarts };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.input) {
    console.log('Usage: node scripts/compose.mjs <source.html> [-o <output.html>]');
    process.exit(args.help ? 0 : 2);
  }
  const inputPath = resolve(process.cwd(), args.input);
  const outputPath = resolve(process.cwd(), args.output || inputPath.replace(/\.html?$/i, '') + '.report.html');
  let source = await readFile(inputPath, 'utf8');

  // Look at real markup only: HTML comments (including the placeholders and commented snippets) must not pull in runtimes.
  const markupOnly = source.replace(/<!--[\s\S]*?-->/g, '');
  const usesSqlEl = /<dr-(?:sql|chart)[\s>]/i.test(markupOnly);
  const usesMermaid = /<dr-mermaid[\s>]/i.test(markupOnly);
  const usesInfographic = /<dr-infographic[\s>]/i.test(markupOnly);
  const usesT8 = /<dr-t8[\s>]/i.test(markupOnly);
  const engines = usesSqlEl ? chartEngines(markupOnly) : { g2: false, echarts: false };
  const usesG2 = engines.g2;
  const usesECharts = engines.echarts;
  const coreTags = ['sql', 'chart', 'table', 'triage', 'testmap', 'metric', 'kpi', 'ranking', 'pivot', 'findings', 'provenance', 'quality', 'code', 'mermaid', 'infographic', 't8', 'excalidraw', 'toc'];
  const usesRuntime = new RegExp(`<dr-(?:${coreTags.join('|')})[\\s>]`, 'i').test(markupOnly);
  const missingMarkers = [];
  let inlined = { css: false, runtime: false };

  if (/<!--\s*drender:styles\s*-->/.test(source)) {
    const css = await readAsset('assets/drender.css');
    source = source.replace(/<!--\s*drender:styles\s*-->/g, () => `<style>\n${inlineStyle(css)}\n</style>`);
    inlined.css = true;
  }
  if (/<!--\s*drender:runtime\s*-->/.test(source)) {
    const parts = [];
    if (usesRuntime) {
      const libraries = [
        usesG2 ? 'AntV G2 5.4.8 (MIT)' : null,
        usesECharts ? 'Apache ECharts 6.1.0 (Apache-2.0)' : null,
        usesMermaid ? 'Mermaid 12.2.0 (MIT)' : null,
        usesInfographic ? 'AntV Infographic 0.2.20 (MIT)' : null,
        usesT8 ? 'AntV T8 0.3.1 (MIT)' : null,
        'drender UI',
      ].filter(Boolean).join(', ');
      parts.push(`<!-- drender-skill runtime: ${libraries}. Content is inlined for offline use. -->`);
      const vendorScripts = [
        [usesG2, 'g2.min.js'], [usesECharts, 'echarts.min.js'],
        [usesInfographic, 'infographic.min.js'], [usesT8, 't8.min.js'], [usesMermaid, 'mermaid.min.js'],
      ];
      for (const [needed, file] of vendorScripts) {
        if (needed) parts.push(`<script>\n${inlineScript(await readAsset(`assets/vendor/${file}`))}\n</script>`);
      }
      parts.push(`<script>\n${inlineScript(await readAsset('assets/drender.js'))}\n</script>`);
    } else {
      parts.push('<!-- drender-skill: 本页仅使用纯 HTML/CSS 组件，无需注入 JavaScript 运行时。 -->');
    }
    source = source.replace(/<!--\s*drender:runtime\s*-->/g, () => parts.join('\n'));
    inlined.runtime = true;
  }

  if (!inlined.css) missingMarkers.push('<!-- drender:styles -->');
  if (!inlined.runtime) missingMarkers.push('<!-- drender:runtime -->');
  if (missingMarkers.length) {
    console.warn(`Warning: placeholder(s) not found: ${missingMarkers.join(', ')}. The output may depend on external files.`);
  }
  const externalDependencies = [...source.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)=["']([^"']+)["'][^>]*>/gi)]
    .map((match) => match[1])
    .filter((url) => !url.startsWith('#') && !url.startsWith('data:'));
  if (externalDependencies.length) {
    console.warn(`Warning: output still references external resources: ${externalDependencies.join(', ')}`);
  }

  await writeFile(outputPath, source, 'utf8');
  const info = await stat(outputPath);
  console.log(`Composed ${basename(inputPath)} -> ${outputPath}`);
  const runtimeLabel = !usesRuntime
    ? '无需 JavaScript（纯 HTML/CSS 组件）'
    : [usesG2 ? 'AntV G2' : null, usesECharts ? 'ECharts' : null, usesMermaid ? 'Mermaid' : null, usesInfographic ? 'AntV Infographic' : null, usesT8 ? 'AntV T8' : null, 'drender UI'].filter(Boolean).join(', ');
  console.log(`  runtime: ${runtimeLabel}`);
  console.log(`  size: ${(info.size / 1024).toFixed(1)} KB${externalDependencies.length ? ` · ${externalDependencies.length} external reference(s)` : ' · self-contained'}`);
}

main().catch((error) => {
  console.error(error && error.message ? error.message : error);
  process.exit(1);
});
