#!/usr/bin/env node
/**
 * Lightweight static checks for a drender-skill source or composed report.
 *   node scripts/check.mjs <file.html> [more.html ...]
 *
 * It does not run SQL and does not judge whether the analysis is correct.
 * It catches broken JSON, missing fields, unknown statuses, duplicate triage ids,
 * dangling chart/table column references and non-offline external resources.
 */
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const G2_TYPES = new Set(['line', 'area', 'column', 'bar', 'pie', 'donut', 'scatter']);
const ECHARTS_TYPES = new Set(['funnel', 'combo', 'waterfall', 'candlestick', 'kline', 'boxplot', 'heatmap', 'sankey', 'treemap', 'radar', 'gauge', 'map']);
const CHART_TYPES = new Set([...G2_TYPES, ...ECHARTS_TYPES]);
const FORMATS = new Set(['auto', 'number', 'percent', 'percentage-points', 'currency', 'compact', 'integer', 'fixed', 'text', 'string']);
const TONES = new Set(['info', 'warning', 'success', 'source', 'neutral']);
const STATUSES = new Set(['active', 'pruned', 'root-cause']);
const BADGE_TONES = new Set(['green', 'blue', 'red', 'amber', 'neutral']);
const TESTMAP_PRIORITIES = new Set(['P0', 'P1', 'P2', 'P3']);
const TESTMAP_RESULTS = new Set(['pass', 'fail', 'pending', 'blocked']);
const TESTMAP_COLORS = new Set(['blue', 'teal', 'amber', 'rose', 'violet', 'cyan', 'emerald', 'orange']);

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isNum = (value) => typeof value === 'number' && Number.isFinite(value);
const short = (value) => String(value).slice(0, 80);

function checkFormat(errors, where, format) {
  if (format === undefined) return;
  if (typeof format === 'string') {
    if (!FORMATS.has(format)) errors.push(`${where}: unknown format "${format}"`);
    return;
  }
  if (!isObject(format)) { errors.push(`${where}: format must be a string or object`); return; }
  if (format.style !== undefined && !FORMATS.has(format.style)) errors.push(`${where}: unknown format.style "${format.style}"`);
  if (format.decimals !== undefined && (!Number.isInteger(format.decimals) || format.decimals < 0 || format.decimals > 6)) errors.push(`${where}: decimals must be an integer from 0 to 6`);
}

function checkColumns(errors, where, columns, rows) {
  if (columns === undefined) return;
  if (!Array.isArray(columns)) { errors.push(`${where}: columns must be an array`); return; }
  const keys = new Set();
  columns.forEach((column, index) => {
    const at = `${where}.columns[${index}]`;
    if (!isObject(column) || typeof column.key !== 'string' || !column.key) { errors.push(`${at}: key is required`); return; }
    if (keys.has(column.key)) errors.push(`${at}: duplicate column key "${column.key}"`);
    keys.add(column.key);
    checkFormat(errors, at, column.format);
    if (column.badges !== undefined) {
      if (!isObject(column.badges)) errors.push(`${at}: badges must be an object mapping value -> tone`);
      else for (const [value, tone] of Object.entries(column.badges)) {
        if (!BADGE_TONES.has(tone)) errors.push(`${at}.badges["${value}"]: unknown tone "${tone}" (use green | blue | red | amber | neutral)`);
      }
    }
  });
  rows.forEach((row, rowIndex) => {
    if (!isObject(row)) return;
    for (const key of keys) {
      if (!(key in row)) errors.push(`${where}.rows[${rowIndex}]: missing column "${key}"`);
    }
  });
}

function checkExtendedVisualization(errors, where, viz, rows) {
  const type = viz.type.toLowerCase();
  const needFields = (fields) => {
    for (const field of fields) {
      if (typeof viz[field] !== 'string' || !viz[field]) { errors.push(`${where}: ${type} requires field "${field}"`); continue; }
      rows.forEach((row, index) => { if (isObject(row) && !(viz[field] in row)) errors.push(`${where}.rows[${index}]: missing field "${viz[field]}"`); });
    }
  };
  const needNumeric = (fields) => {
    for (const field of fields) {
      rows.forEach((row, index) => {
        if (!isObject(row)) return;
        const value = row[field];
        if (!(field in row)) errors.push(`${where}.rows[${index}]: missing measure "${field}"`);
        else if (value !== null && value !== undefined && typeof value !== 'number') errors.push(`${where}.rows[${index}].${field}: expected number`);
      });
    }
  };
  if (type === 'gauge') {
    const field = typeof viz.y === 'string' && viz.y ? viz.y : typeof viz.value === 'string' ? viz.value : 'value';
    if (!(isNum(viz.value) || rows.some((row) => isNum(row?.[field])))) errors.push(`${where}: gauge needs viz.value or a numeric "${field}" in rows`);
    if (viz.min !== undefined && !isNum(viz.min)) errors.push(`${where}: gauge min must be a number`);
    if (viz.max !== undefined && !isNum(viz.max)) errors.push(`${where}: gauge max must be a number`);
  } else if (type === 'combo') {
    if (!Array.isArray(viz.series) || !viz.series.length) errors.push(`${where}: combo requires a non-empty series array of {field,type,axis,name}`);
    else {
      needFields(['x']);
      for (const [index, entry] of viz.series.entries()) {
        if (!isObject(entry) || typeof entry.field !== 'string') { errors.push(`${where}.series[${index}]: field is required`); continue; }
        if (!['bar', 'line', 'area'].includes(entry.type || 'line')) errors.push(`${where}.series[${index}]: type must be bar | line | area`);
        if (entry.axis !== undefined && entry.axis !== 0 && entry.axis !== 1) errors.push(`${where}.series[${index}]: axis must be 0 or 1`);
        needNumeric([entry.field]);
      }
    }
  } else if (type === 'waterfall') {
    needFields(['x']); needNumeric([viz.y || '']);
  } else if (type === 'candlestick' || type === 'kline') {
    needFields(['x', 'open', 'high', 'low', 'close']); needNumeric(['open', 'high', 'low', 'close']); if (viz.volume) needNumeric([viz.volume]);
  } else if (type === 'boxplot') {
    needFields(['x']); needNumeric([viz.y || '']);
  } else if (type === 'heatmap') {
    needFields(['x', 'y']); needNumeric([viz.value || '']);
  } else if (type === 'sankey') {
    needFields(['source', 'target']); needNumeric([viz.y || '']);
  } else if (type === 'treemap') {
    needFields(['x']); needNumeric([viz.y || '']);
  } else if (type === 'radar') {
    needFields(['x', ...(typeof viz.series === 'string' && viz.series ? ['series'] : [])]); needNumeric([viz.y || '']);
  } else if (type === 'map') {
    needFields(['name']); needNumeric([viz.value || '']);
    if (!isObject(viz.geo) || !Array.isArray(viz.geo.features) || !viz.geo.features.length) errors.push(`${where}: map requires an inline geo GeoJSON FeatureCollection with features`);
  } else if (type === 'funnel') {
    needFields(['x']); needNumeric([viz.y || '']);
  }
}

function checkVisualization(errors, where, viz, rows) {
  if (!isObject(viz)) { errors.push(`${where}: visualization object is required`); return; }
  const type = String(viz.type || 'line').toLowerCase();
  if (!CHART_TYPES.has(type)) errors.push(`${where}: unsupported chart type "${type}"`);
  if (ECHARTS_TYPES.has(type)) { checkExtendedVisualization(errors, where, viz, rows); return; }
  if (typeof viz.x !== 'string' || !viz.x) errors.push(`${where}: x field is required`);
  const wide = Array.isArray(viz.series);
  if (wide) {
    if (!viz.series.length) errors.push(`${where}: series array is empty`);
    viz.series.forEach((entry, index) => {
      if (!isObject(entry) || typeof entry.field !== 'string') errors.push(`${where}.series[${index}]: field is required`);
    });
  } else if (typeof viz.y !== 'string' || !viz.y) {
    errors.push(`${where}: y field is required when series is not an array of {field,name}`);
  }
  if (typeof viz.series === 'string' && !viz.series) errors.push(`${where}: series field cannot be empty`);
  checkFormat(errors, where, viz.valueFormat);
  if (viz.height !== undefined && (!isNum(viz.height) || viz.height < 120 || viz.height > 900)) errors.push(`${where}: height should be 120–900 px`);
  if (viz.yDomain !== undefined && (!Array.isArray(viz.yDomain) || viz.yDomain.length !== 2 || !viz.yDomain.every(isNum))) errors.push(`${where}: yDomain must be [min, max]`);
  const numericFields = new Set(wide ? viz.series.map((entry) => entry.field) : [viz.y]);
  const categorical = [];
  if (typeof viz.x === 'string') categorical.push(viz.x);
  if (typeof viz.series === 'string') categorical.push(viz.series);
  rows.forEach((row, index) => {
    if (!isObject(row)) return;
    for (const field of categorical) if (!(field in row)) errors.push(`${where}.data.rows[${index}]: missing field "${field}"`);
    for (const field of numericFields) {
      if (!(field in row)) errors.push(`${where}.data.rows[${index}]: missing measure "${field}"`);
      else if (row[field] !== null && row[field] !== undefined && !isNum(row[field])) errors.push(`${where}.data.rows[${index}].${field}: expected number`);
    }
  });
}

function checkNotes(errors, where, notes) {
  if (notes === undefined) return;
  const list = Array.isArray(notes) ? notes : [notes];
  list.forEach((note, index) => {
    const at = `${where}.notes[${index}]`;
    if (typeof note === 'string') return;
    if (!isObject(note) || typeof note.text !== 'string') { errors.push(`${at}: must be a string or {text,...}`); return; }
    if (note.tone !== undefined && !TONES.has(note.tone)) errors.push(`${at}: unknown tone "${note.tone}"`);
  });
}

function checkSql(errors, spec) {
  const where = 'dr-sql';
  const viewAliases = { visualization: 'visualization', viz: 'visualization', data: 'data', sql: 'sql' };
  const viewOrder = ['visualization', 'data', 'sql'];
  const dataProvided = spec.data !== undefined && spec.data !== null;
  const data = isObject(spec.data) ? spec.data : {};
  const rows = Array.isArray(data.rows) ? data.rows : [];
  const viz = isObject(spec.visualization) ? spec.visualization : null;
  const hasViz = Boolean(viz && Object.keys(viz).length);
  const hasData = rows.length > 0;
  const hasSql = isObject(spec.sql) && typeof spec.sql.code === 'string' && spec.sql.code.trim() !== '';
  const available = { visualization: hasViz, data: hasData, sql: hasSql };

  if (dataProvided && !isObject(spec.data)) errors.push(`${where}: data must be an object`);
  if (spec.data !== undefined && isObject(spec.data) && spec.data.rows !== undefined && !Array.isArray(spec.data.rows)) errors.push(`${where}.data.rows must be an array`);
  if (spec.visualization !== undefined && spec.visualization !== null && !isObject(spec.visualization)) errors.push(`${where}.visualization must be an object`);
  if (viz && !Object.keys(viz).length) errors.push(`${where}.visualization must not be empty`);
  if (spec.sql !== undefined) {
    if (!isObject(spec.sql)) errors.push(`${where}: sql must be an object`);
    else if (spec.sql.code !== undefined && typeof spec.sql.code !== 'string') errors.push(`${where}: sql.code must be a string`);
  }

  let requested = null;
  if (spec.views !== undefined) {
    if (!Array.isArray(spec.views) || !spec.views.length) {
      errors.push(`${where}.views: must be a non-empty array of "visualization" | "data" | "sql"`);
    } else {
      requested = new Set();
      spec.views.forEach((raw, index) => {
        const key = typeof raw === 'string' ? viewAliases[raw.toLowerCase()] : undefined;
        if (!key) errors.push(`${where}.views[${index}]: unknown view ${JSON.stringify(raw)} (use "visualization" | "data" | "sql")`);
        else requested.add(key);
      });
      for (const key of viewOrder) {
        if (!requested.has(key) || available[key]) continue;
        const missing = key === 'visualization' ? `${where}.visualization is required for the requested visualization view` : key === 'data' ? `${where}.data.rows must contain at least one row for the requested data view` : `${where}.sql.code is required for the requested SQL view`;
        errors.push(missing);
      }
    }
  }

  const active = requested
    ? new Set(viewOrder.filter((key) => requested.has(key) && available[key]))
    : new Set(viewOrder.filter((key) => key === 'data' ? dataProvided : available[key]));
  if (!requested && !active.size && !errors.length) errors.push(`${where}: provide at least one of visualization, data or sql`);
  if (active.has('visualization')) checkVisualization(errors, `${where}.visualization`, viz || {}, rows);
  if ((active.has('data') || active.has('visualization')) && !hasData) errors.push(`${where}: data.rows must contain at least one row`);
  if (active.has('data') && data.columns !== undefined) checkColumns(errors, `${where}.data`, data.columns, rows);
  checkNotes(errors, where, spec.notes);
  return viewOrder.filter((key) => active.has(key));
}

function checkChart(errors, spec) {
  const rows = Array.isArray(spec.data?.rows) ? spec.data.rows : Array.isArray(spec.rows) ? spec.rows : [];
  if (!rows.length) errors.push('dr-chart: data.rows must contain at least one row');
  checkVisualization(errors, 'dr-chart.visualization', spec.visualization || spec.chart || {}, rows);
  checkNotes(errors, 'dr-chart', spec.notes);
}

function checkTable(errors, spec) {
  const rows = Array.isArray(spec.rows) ? spec.rows : Array.isArray(spec.data?.rows) ? spec.data.rows : [];
  const columns = Array.isArray(spec.columns) && spec.columns.length ? spec.columns : spec.data?.columns;
  if (!rows.length) errors.push('dr-table: rows must contain at least one row');
  if (columns) checkColumns(errors, 'dr-table', columns, rows);
  checkNotes(errors, 'dr-table', spec.notes);
}

function checkExtraComponent(errors, tag, spec) {
  if (tag === 'dr-kpi') {
    if (!Array.isArray(spec.items) || !spec.items.length) errors.push('dr-kpi: items must be a non-empty array');
    else spec.items.forEach((item, index) => { if (!isObject(item)) errors.push(`dr-kpi.items[${index}]: must be an object`); });
  } else if (tag === 'dr-ranking') {
    const rows = Array.isArray(spec.data?.rows) ? spec.data.rows : Array.isArray(spec.rows) ? spec.rows : [];
    if (!rows.length) errors.push('dr-ranking: data.rows must contain at least one row');
    for (const field of ['x', 'y']) if (typeof spec[field] !== 'string' || !spec[field]) errors.push(`dr-ranking: "${field}" field name is required`);
    checkFormat(errors, 'dr-ranking', spec.format ?? spec.valueFormat);
    if (spec.limit !== undefined && (!Number.isInteger(spec.limit) || spec.limit < 1 || spec.limit > 50)) errors.push('dr-ranking: limit must be an integer from 1 to 50');
  } else if (tag === 'dr-pivot') {
    const rows = Array.isArray(spec.data?.rows) ? spec.data.rows : [];
    if (!rows.length) errors.push('dr-pivot: data.rows must contain at least one row');
    for (const field of ['rows', 'columns', 'value']) if (typeof spec[field] !== 'string' || !spec[field]) errors.push(`dr-pivot: "${field}" field name is required`);
    if (spec.agg !== undefined && !['sum', 'avg', 'min', 'max', 'count', 'first'].includes(spec.agg)) errors.push(`dr-pivot: unsupported agg "${spec.agg}"`);
    checkFormat(errors, 'dr-pivot', spec.format ?? spec.valueFormat);
  } else if (tag === 'dr-findings') {
    if (!Array.isArray(spec.items)) errors.push('dr-findings: items must be an array');
    else spec.items.forEach((item, index) => { if (!isObject(item)) errors.push(`dr-findings.items[${index}]: must be an object`); else if (item.severity && !['risk', 'opportunity', 'info', 'positive'].includes(item.severity)) errors.push(`dr-findings.items[${index}]: unknown severity "${item.severity}"`); });
  } else if (tag === 'dr-provenance') {
    if (spec.items !== undefined && (!Array.isArray(spec.items) || !spec.items.every((item) => typeof item === 'string'))) errors.push('dr-provenance: items must be an array of metric ids');
  } else if (tag === 'dr-quality') {
    const d = spec.datasets ?? spec.data;
    if (d !== undefined && !(Array.isArray(d) || isObject(d))) errors.push('dr-quality: datasets must be an array or object map');
  } else if (tag === 'dr-code') {
    if (typeof spec.code !== 'string' || !spec.code.trim()) errors.push('dr-code: code string is required');
  } else if (tag === 'dr-mermaid' || tag === 'dr-infographic') {
    if (typeof spec.code !== 'string' || !spec.code.trim()) errors.push(`${tag}: code string is required`);
  } else if (tag === 'dr-t8') {
    if (typeof (spec.text ?? spec.code) !== 'string' || !(spec.text ?? spec.code).trim()) errors.push('dr-t8: text string is required');
  } else if (tag === 'dr-excalidraw') {
    const scene = isObject(spec.scene) ? spec.scene : spec;
    const hasSvg = typeof spec.svg === 'string' && spec.svg.trim().startsWith('<svg');
    if (!hasSvg && !Array.isArray(scene.elements)) errors.push('dr-excalidraw: elements array (or pre-exported svg) is required');
    else if (!hasSvg && !scene.elements.length) errors.push('dr-excalidraw: elements array is empty');
  }
}

function checkTriage(errors, spec) {
  const where = 'dr-triage';
  if (!isObject(spec.root)) { errors.push(`${where}: root is required`); return { nodes: 0, leaves: 0 }; }
  const ids = new Set();
  let nodes = 0;
  let leaves = 0;
  let rootCause = 0;
  const walk = (node, path) => {
    if (!isObject(node)) { errors.push(`${path}: node must be an object`); return; }
    nodes += 1;
    if (typeof node.label !== 'string' || !node.label.trim()) errors.push(`${path}: label is required`);
    if (node.id !== undefined) {
      if (typeof node.id !== 'string' || !node.id) errors.push(`${path}: id must be a non-empty string`);
      else if (ids.has(node.id)) errors.push(`${path}: duplicate node id "${node.id}"`);
      else ids.add(node.id);
    }
    if (!STATUSES.has(node.status)) errors.push(`${path}: status must be active | pruned | root-cause (got ${short(node.status)})`);
    if (node.status === 'root-cause') rootCause += 1;
    if (typeof node.process !== 'string' || !node.process.trim()) errors.push(`${path}: process is required (short investigation text shown on the flow card)`);
    if (typeof node.conclusion !== 'string' || !node.conclusion.trim()) errors.push(`${path}: conclusion is required (shown on the flow card and in the detail conclusion block)`);
    if (node.badge !== undefined && typeof node.badge !== 'string') errors.push(`${path}: badge must be a string`);
    if (node.tag !== undefined && typeof node.tag !== 'string') errors.push(`${path}: tag must be a string`);
    if (node.view !== undefined && (typeof node.view !== 'string' || !node.view.trim())) errors.push(`${path}: view must be a non-empty template key string when provided (omit it to use node.id)`);
    if (node.dag !== undefined) errors.push(`${path}: dag is not a dr-triage field; put rich SQL/data/chart HTML inside <template data-dr-triage-view="..."> instead`);
    const children = Array.isArray(node.children) ? node.children : [];
    if (node.children !== undefined && !Array.isArray(node.children)) errors.push(`${path}: children must be an array`);
    if (!children.length) leaves += 1;
    children.forEach((child, index) => walk(child, `${path}.children[${index}]`));
  };
  walk(spec.root, '$.root');
  if (spec.root.status !== 'active') errors.push(`${where}: root status must be active (got ${short(spec.root.status)})`);
  if (!rootCause) errors.push(`${where}: a complete investigation tree should mark one leaf as root-cause`);
  if (rootCause > 1) errors.push(`${where}: expected one root-cause leaf, found ${rootCause}`);
  if (spec.selectable !== undefined && typeof spec.selectable !== 'boolean') errors.push(`${where}: selectable must be boolean`);
  if (spec.interactive !== undefined && typeof spec.interactive !== 'boolean') errors.push(`${where}: interactive must be boolean`);
  if (spec.legend !== undefined && typeof spec.legend !== 'boolean') errors.push(`${where}: legend must be boolean`);
  for (const key of ['title', 'subtitle', 'caption', 'selectionHint']) if (spec[key] !== undefined && typeof spec[key] !== 'string') errors.push(`${where}: ${key} must be a string`);
  return { nodes, leaves };
}

function checkTestmap(errors, spec) {
  const where = 'dr-testmap';
  for (const key of ['title', 'subtitle', 'caption', 'revision']) if (spec[key] !== undefined && typeof spec[key] !== 'string') errors.push(`${where}: ${key} must be a string`);
  if (!isObject(spec.root)) { errors.push(`${where}: root is required`); return { cases: 0, depth: 0 }; }
  const ids = new Set();
  let cases = 0;
  let maxDepth = 0;
  const walk = (node, depth, path) => {
    if (!isObject(node)) { errors.push(`${path}: node must be an object`); return; }
    if (typeof node.label !== 'string' || !node.label.trim()) errors.push(`${path}: label is required`);
    if (node.id !== undefined) {
      if (typeof node.id !== 'string' || !node.id.trim()) errors.push(`${path}: id must be a non-empty string`);
      else if (ids.has(node.id)) errors.push(`${path}: duplicate node id "${node.id}"`);
      else ids.add(node.id);
    }
    if (node.children !== undefined && !Array.isArray(node.children)) errors.push(`${path}: children must be an array`);
    const children = Array.isArray(node.children) ? node.children : [];
    if (depth === 0) {
      for (const key of ['eyebrow', 'meta']) if (node[key] !== undefined && typeof node[key] !== 'string') errors.push(`${path}.${key}: must be a string`);
      if (!children.length) errors.push(`${where}: root.children must contain at least one branch`);
    } else {
      cases += 1;
      maxDepth = Math.max(maxDepth, depth);
      if (typeof node.code !== 'string' || !node.code.trim()) errors.push(`${path}: code is required (test case id such as TC-01)`);
      if (typeof node.expected !== 'string' || !node.expected.trim()) errors.push(`${path}: expected is required (the assertion this data test checks)`);
      if (typeof node.priority !== 'string' || !TESTMAP_PRIORITIES.has(node.priority)) errors.push(`${path}: priority must be P0 | P1 | P2 | P3`);
      if (node.result !== undefined && !TESTMAP_RESULTS.has(node.result)) errors.push(`${path}: result must be pass | fail | pending | blocked`);
    }
    if (node.side !== undefined) {
      if (depth !== 1) errors.push(`${path}: side is only allowed on top-level branches`);
      else if (node.side !== 'left' && node.side !== 'right') errors.push(`${path}: side must be left | right`);
    }
    if (node.color !== undefined) {
      if (depth !== 1) errors.push(`${path}: color is only allowed on top-level branches`);
      else if (typeof node.color !== 'string' || !TESTMAP_COLORS.has(node.color)) errors.push(`${path}: color must be one of ${[...TESTMAP_COLORS].join(' | ')}`);
    }
    children.forEach((child, index) => walk(child, depth + 1, `${path}.children[${index}]`));
  };
  walk(spec.root, 0, '$.root');
  return { cases, depth: maxDepth };
}


function stripScripts(html) { return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ''); }

async function checkFile(file) {
  const html = await readFile(file, 'utf8');
  // Component markup inside HTML comments is documentation, not a live component.
  const markup = html.replace(/<!--[\s\S]*?-->/g, '');
  const errors = [];
  const stats = [];
  const pattern = /<(dr-sql|dr-chart|dr-table|dr-triage|dr-testmap|dr-kpi|dr-ranking|dr-pivot|dr-findings|dr-provenance|dr-quality|dr-code|dr-mermaid|dr-infographic|dr-t8|dr-excalidraw)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
  const templatePattern = /<template\b([^>]*)>([\s\S]*?)<\/template>/gi;
  let count = 0;

  const inspectComponents = (source, scope = '') => {
    const localPattern = new RegExp(pattern.source, pattern.flags);
    let match;
    let nestedCount = 0;
    let nestedErrors = 0;
    while ((match = localPattern.exec(source))) {
      count += 1;
      nestedCount += 1;
      const [, rawTag, , body] = match;
      const tag = rawTag.toLowerCase();
      const label = scope ? `${scope}/${tag} #${count}` : `${tag} #${count}`;
      const errorsBefore = errors.length;
      const json = /<script\b[^>]*type=["']application\/json["'][^>]*>([\s\S]*?)<\/script>/i.exec(body);
      if (!json) { errors.push(`${label}: missing <script type="application/json">`); nestedErrors += errors.length - errorsBefore; continue; }
      let spec;
      try { spec = JSON.parse(json[1]); } catch (error) { errors.push(`${label}: invalid JSON — ${error.message}`); nestedErrors += errors.length - errorsBefore; continue; }
      if (!isObject(spec)) { errors.push(`${label}: config must be a JSON object`); nestedErrors += errors.length - errorsBefore; continue; }
      if (tag === 'dr-sql') {
        const views = checkSql(errors, spec);
        const rows = spec.data?.rows?.length || 0;
        const viewLabel = { visualization: 'viz', data: 'data', sql: 'sql' };
        stats.push(`${label}: ${rows} rows, views=${views.map((view) => viewLabel[view]).join('+') || 'none'}, chart=${views.includes('visualization') ? String(spec.visualization?.type || 'line') : 'off'}, notes=${spec.notes ? (Array.isArray(spec.notes) ? spec.notes.length : 1) : 0}`);
      } else if (tag === 'dr-chart') {
        checkChart(errors, spec);
        stats.push(`${label}: chart=${String(spec.visualization?.type || 'line')}`);
      } else if (tag === 'dr-table') {
        checkTable(errors, spec);
        stats.push(`${label}: ${(spec.rows || spec.data?.rows || []).length} rows`);
      } else if (tag === 'dr-triage') {
        const info = checkTriage(errors, spec);
        const templates = [];
        const keys = new Set();
        let templateMatch;
        const templateRegex = new RegExp(templatePattern.source, templatePattern.flags);
        while ((templateMatch = templateRegex.exec(body))) {
          const attrs = templateMatch[1];
          const keyMatch = /\bdata-dr-triage-view\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attrs);
          if (!keyMatch) { errors.push(`${label}: <template> inside dr-triage needs a data-dr-triage-view="key" attribute`); continue; }
          const key = keyMatch[1] ?? keyMatch[2] ?? keyMatch[3] ?? '';
          if (!key.trim()) { errors.push(`${label}: template data-dr-triage-view cannot be empty`); continue; }
          if (keys.has(key)) { errors.push(`${label}: duplicate detail template "${key}"`); continue; }
          keys.add(key);
          const content = templateMatch[2];
          if (!content.trim()) { errors.push(`${label}: detail template "${key}" is empty`); continue; }
          templates.push({ key, content });
        }
        stats.push(`${label}: ${info.nodes} nodes, ${info.leaves} leaves, ${templates.length} detail template(s)`);
        const explicitViews = [];
        const collectViews = (node, path) => { if (!isObject(node)) return; if (node.view !== undefined && typeof node.view === 'string') explicitViews.push({ view: node.view, path }); (Array.isArray(node.children) ? node.children : []).forEach((child, index) => collectViews(child, `${path}.children[${index}]`)); };
        collectViews(spec.root, '$.root');
        for (const entry of explicitViews) {
          if (entry.view && !keys.has(entry.view)) errors.push(`${label}: ${entry.path}.view references missing detail template "${entry.view}"`);
        }
        for (const template of templates) {
          const nested = inspectComponents(template.content, `template[${template.key}]`);
          stats.push(`${label} → template[${template.key}]: ${nested.count} embedded component(s)${nested.errors ? `, ${nested.errors} error(s)` : ''}`);
        }
        const newNodeErrors = errors.slice(errorsBefore).filter((message) => !message.includes('template[')).length;
        if (newNodeErrors) stats.push(`${label}: ${newNodeErrors} error(s)`);
        nestedErrors += errors.length - errorsBefore;
        continue;
      } else if (tag === 'dr-testmap') {
        const info = checkTestmap(errors, spec);
        stats.push(`${label}: ${info.cases} case(s), ${info.depth} level(s)`);
      } else {
        checkExtraComponent(errors, tag, spec);
        stats.push(`${label}: ok`);
      }
      const added = errors.length - errorsBefore;
      nestedErrors += added;
      if (added) stats.push(`${label}: ${added} error(s)`);
    }
    return { count: nestedCount, errors: nestedErrors };
  };

  inspectComponents(markup);
  // Authoring hygiene on the whole document.
  const composed = html.includes('<!-- drender-skill runtime') || html.includes('dr-sql {') || html.includes('--dr-bg');
  if (composed) {
    if (/<!--\s*drender:(?:styles|runtime)\s*-->/.test(html)) errors.push('document: unresolved <!-- drender:... --> placeholder');
    const noScripts = stripScripts(html);
    const external = [...noScripts.matchAll(/<(?:script|link|img|iframe|video|audio|source)\b[^>]*\b(?:src|href)=["']([^"']+)["'][^>]*>/gi)].map((m) => m[1]).filter((url) => !url.startsWith('#') && !url.startsWith('data:') && !url.startsWith('mailto:'));
    if (external.length) errors.push(`document: external resources are not offline-safe: ${[...new Set(external)].join(', ')}`);
    const cssUrls = [...html.matchAll(/url\(\s*["']?(https?:)?\/\//gi)];
    if (cssUrls.length) errors.push('document: CSS references external URLs');
  }
  return { file, count, errors, stats };
}

const files = process.argv.slice(2);
if (!files.length) {
  console.error('Usage: node scripts/check.mjs <file.html> [more.html ...]');
  process.exit(2);
}
let failed = false;
for (const file of files) {
  const absolute = resolve(process.cwd(), file);
  try {
    const result = await checkFile(absolute);
    console.log(`${result.errors.length ? 'FAIL' : 'OK'} ${file} — ${result.count} component(s)`);
    for (const line of result.stats) console.log(`  · ${line}`);
    for (const error of result.errors) console.log(`  ✗ ${error}`);
    if (result.errors.length) failed = true;
  } catch (error) {
    console.log(`FAIL ${file} — ${error && error.message ? error.message : error}`);
    failed = true;
  }
}
process.exit(failed ? 1 : 0);
