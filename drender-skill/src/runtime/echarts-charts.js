/**
 * ECharts 复杂图表运行时：从旧 drender 迁移的 11 种图表。
 * funnel / combo / waterfall / candlestick / boxplot / heatmap / sankey /
 * treemap / radar / gauge / map。基础统计图继续由 AntV G2 渲染。
 * 只在页面用到这些类型时由 compose 内联 assets/vendor/echarts.min.js。
 */
import { formatValue } from './format.js';
import { formatOf } from './metrics.js';

export const ECHARTS_KINDS = new Set([
  'funnel', 'combo', 'waterfall', 'candlestick', 'kline', 'boxplot', 'heatmap',
  'sankey', 'treemap', 'radar', 'gauge', 'map',
]);

const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif';
const COLORS = ['#2563EB', '#059669', '#D97706', '#7C3AED', '#0891B2', '#DC2626', '#DB2777', '#94A3B8'];
const INK = '#111827';
const MUTED = '#6B7280';
const FAINT = '#9CA3AF';
const LINE = '#E5E7EB';
const SURFACE = '#FFFFFF';
const instances = new Set();

const num = (value) => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
  return undefined;
};
const fieldOf = (spec, key) => (typeof spec[key] === 'string' ? spec[key] : '');
const fmt = (value, format) => formatValue(value, format);

function axisStyle(axis) {
  if (!axis || typeof axis !== 'object') return;
  axis.axisLine = { ...(axis.axisLine || {}), show: false, lineStyle: { color: LINE, ...(axis.axisLine?.lineStyle || {}) } };
  axis.axisTick = { ...(axis.axisTick || {}), show: false };
  axis.axisLabel = { color: FAINT, fontSize: 11, fontFamily: FONT, ...(axis.axisLabel || {}) };
  axis.nameTextStyle = { color: FAINT, fontSize: 11, ...(axis.nameTextStyle || {}) };
  if (axis.type === 'value' || axis.type === 'log') {
    axis.splitLine = { ...(axis.splitLine || {}), lineStyle: { color: LINE, type: 'dashed', opacity: 0.8, ...(axis.splitLine?.lineStyle || {}) } };
  }
}

function applyAxes(option, defaultFormat) {
  const axes = [...[option.xAxis].flat(), ...[option.yAxis].flat()].filter(Boolean);
  for (const axis of axes) {
    const spec = axis.mdrFormat || defaultFormat;
    delete axis.mdrFormat;
    const isValue = axis.type === 'value' || axis.type === 'log';
    axisStyle(axis);
    if (isValue && spec) axis.axisLabel.formatter = (value) => fmt(value, spec);
  }
}

function polish(option, valueFormat) {
  option.color = option.color || COLORS;
  option.textStyle = { fontFamily: FONT, color: MUTED, fontSize: 12, ...(option.textStyle || {}) };
  option.animation = false;
  if (option.legend) {
    option.legend = { textStyle: { color: MUTED, fontSize: 12, fontFamily: FONT }, itemWidth: 12, itemHeight: 8, ...option.legend };
  }
  if (option.tooltip) {
    option.tooltip = {
      backgroundColor: 'rgba(17,24,39,0.94)', borderWidth: 0, padding: [8, 11],
      textStyle: { color: '#F9FAFB', fontSize: 12, fontFamily: FONT },
      ...option.tooltip,
      ...(option.tooltip.valueFormatter === undefined && valueFormat ? { valueFormatter: (value) => fmt(value, valueFormat) } : {}),
    };
  }
  if (option.grid) {
    const grids = Array.isArray(option.grid) ? option.grid : [option.grid];
    for (const grid of grids) {
      grid.containLabel = grid.containLabel ?? true;
      if (grid.left === undefined) grid.left = 16;
      if (grid.right === undefined) grid.right = 20;
      if (grid.top === undefined) grid.top = 24;
      if (grid.bottom === undefined) grid.bottom = 24;
      grid.borderWidth = 0;
    }
  }
  return option;
}

/** Build an ECharts option from the compact skill spec. */
export function buildEChartsOption(viz, rows) {
  const kind0 = String(viz.type || '').toLowerCase();
  const kind = kind0 === 'kline' ? 'candlestick' : kind0;
  const valueFormat = viz.valueFormat || { style: 'auto' };
  const safeRows = Array.isArray(rows) ? rows : [];
  const xField = fieldOf(viz, 'x');
  const yField = fieldOf(viz, 'y') || fieldOf(viz, 'value');
  const title = String(viz.title || '');

  if (kind === 'gauge') {
    const value = num(viz.value) ?? num(safeRows[0]?.[yField]);
    if (value === undefined) return undefined;
    const min = num(viz.min) ?? 0;
    const max = num(viz.max) ?? 100;
    return polish({
      series: [{
        type: 'gauge', min, max, startAngle: 210, endAngle: -30, radius: '92%', center: ['50%', '58%'],
        progress: { show: true, width: 16, roundCap: true, itemStyle: { color: '#2563EB' } },
        axisLine: { roundCap: true, lineStyle: { width: 16, color: [[1, '#E5E7EB']] } },
        axisTick: { show: false }, splitLine: { show: false },
        axisLabel: { show: true, distance: 18, fontSize: 10, color: FAINT },
        pointer: { width: 4, length: '58%', itemStyle: { color: '#1D4ED8' } },
        anchor: { show: true, size: 8, itemStyle: { color: '#1D4ED8' } },
        title: { show: false },
        detail: { formatter: (v) => fmt(v, valueFormat), fontSize: 24, fontWeight: 700, color: INK, offsetCenter: [0, '42%'] },
        data: [{ value, name: title }],
      }],
    }, valueFormat);
  }

  if (kind === 'funnel') {
    const data = safeRows.flatMap((row) => {
      const value = num(row[yField]);
      return value === undefined ? [] : [{ name: String(row[xField] ?? ''), value }];
    });
    if (!data.length) return undefined;
    return polish({
      tooltip: { trigger: 'item', formatter: (p) => `${p.name}<br/>${fmt(p.value, valueFormat)}${p.percent !== undefined ? ` · ${p.percent}%` : ''}` },
      legend: { type: 'scroll', bottom: 0, left: 'center' },
      series: [{
        type: 'funnel', left: '7%', right: '7%', top: 14, bottom: 34, minSize: '22%',
        sort: viz.sort === 'none' ? 'none' : 'descending', gap: 3,
        label: { position: 'inside', formatter: (p) => `${p.name}  ${fmt(p.value, valueFormat)}`, color: '#FFFFFF', fontSize: 12, fontWeight: 600 },
        itemStyle: { borderWidth: 0, borderRadius: 5 },
        emphasis: { label: { fontWeight: 'bold' } },
        data,
      }],
    }, valueFormat);
  }

  if (kind === 'combo') {
    const declared = Array.isArray(viz.series) ? viz.series.filter((entry) => entry && typeof entry === 'object') : [];
    if (!declared.length) return undefined;
    const categories = [...new Set(safeRows.map((row) => String(row[xField] ?? '')))];
    const doubleAxis = declared.some((entry) => Number(entry.axis) === 1);
    const series = declared.flatMap((entry, index) => {
      const field = fieldOf(entry, 'field');
      if (!field) return [];
      const type = fieldOf(entry, 'type') || 'line';
      const data = categories.map((category) => {
        const row = safeRows.find((candidate) => String(candidate[xField] ?? '') === category);
        return row === undefined ? null : num(row[field]) ?? null;
      });
      const stacked = entry.stack === true || typeof entry.stack === 'string';
      const color = entry.color || COLORS[index % COLORS.length];
      return [{
        name: String(entry.name || field), type: type === 'area' ? 'line' : type,
        ...(doubleAxis ? { yAxisIndex: Number(entry.axis) === 1 ? 1 : 0 } : {}),
        ...(type === 'bar' ? { barMaxWidth: 34, itemStyle: { borderRadius: [5, 5, 0, 0], color }, emphasis: { focus: 'series' } } : {}),
        ...(type === 'line' || type === 'area' ? { smooth: true, symbolSize: 7, lineStyle: { width: 2.4, color }, itemStyle: { color }, ...(type === 'area' ? { areaStyle: { opacity: 0.16, color } } : {}) } : {}),
        ...(stacked ? { stack: typeof entry.stack === 'string' ? entry.stack : 'total' } : {}),
        data,
      }];
    });
    if (!series.length) return undefined;
    const second = declared.find((entry) => Number(entry.axis) === 1);
    const secondFormat = second ? formatOf(second, 'auto') : valueFormat;
    const yAxis = [
      { type: 'value', mdrFormat: valueFormat },
      ...(doubleAxis ? [{ type: 'value', mdrFormat: secondFormat, splitLine: { show: false } }] : []),
    ];
    return polish({
      tooltip: { trigger: 'axis' },
      legend: { type: series.length > 5 ? 'scroll' : 'plain', top: 2, left: 0 },
      grid: { left: 12, right: doubleAxis ? 24 : 16, top: 42, bottom: 20, containLabel: true },
      xAxis: [{ type: 'category', data: categories, boundaryGap: series.some((entry) => entry.type === 'bar') }],
      yAxis,
      series,
    }, valueFormat);
  }

  if (kind === 'waterfall') {
    const totalField = fieldOf(viz, 'totalField');
    const items = safeRows.flatMap((row) => {
      const delta = num(row[yField]);
      if (delta === undefined) return [];
      const isTotal = totalField ? Boolean(row[totalField]) : /合计|总计|期末|期初|total/i.test(String(row[xField] ?? ''));
      return [{ label: String(row[xField] ?? ''), delta, isTotal }];
    });
    if (!items.length) return undefined;
    const bases = [], rises = [], falls = [], totals = [];
    let running = 0;
    for (const item of items) {
      if (item.isTotal) { bases.push(0); rises.push(null); falls.push(null); totals.push(running + item.delta); running += item.delta; continue; }
      bases.push(item.delta >= 0 ? running : running + item.delta);
      // ECharts stacks positive values upward only: a falling bar is a positive-height
      // segment stacked on top of the lower bound (running + delta).
      rises.push(item.delta >= 0 ? item.delta : null);
      falls.push(item.delta < 0 ? Math.abs(item.delta) : null);
      totals.push(null);
      running += item.delta;
    }
    const bar = (name, data, color, label = false, negative = false) => ({
      name, type: 'bar', stack: 'wf', barMaxWidth: 36,
      itemStyle: { color, borderRadius: [4, 4, 0, 0] },
      emphasis: { focus: 'series' },
      ...(label ? { label: { show: true, position: 'top', fontSize: 10, color: MUTED, formatter: (p) => (p.value === null || p.value === undefined ? '' : `${negative ? '-' : ''}${fmt(p.value, valueFormat)}`) } } : {}),
      data,
    });
    return polish({
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (value) => fmt(value, valueFormat) },
      legend: { top: 2, left: 0, data: ['增加', '减少', '合计'] },
      grid: { left: 12, right: 16, top: 44, bottom: 20, containLabel: true },
      xAxis: [{ type: 'category', data: items.map((item) => item.label), axisLabel: { hideOverlap: true, showMaxLabel: true, interval: 0 } }],
      yAxis: [{ type: 'value', mdrFormat: valueFormat, min: 0 }],
      series: [
        { name: 'base', type: 'bar', stack: 'wf', silent: true, itemStyle: { color: 'transparent' }, data: bases, emphasis: { disabled: true }, tooltip: { show: false } },
        bar('增加', rises, '#059669', true), bar('减少', falls, '#DC2626', true, true), bar('合计', totals, '#2563EB', true),
      ],
    }, valueFormat);
  }

  if (kind === 'candlestick') {
    const open = fieldOf(viz, 'open'), high = fieldOf(viz, 'high'), low = fieldOf(viz, 'low'), close = fieldOf(viz, 'close');
    const bars = safeRows.flatMap((row) => {
      const values = [open, high, low, close].map((field) => num(row[field]));
      return values.some((value) => value === undefined) ? [] : [{ label: String(row[xField] ?? ''), values }];
    });
    if (!bars.length) return undefined;
    const labels = bars.map((bar) => bar.label);
    const candles = bars.map((bar) => [bar.values[0], bar.values[3], bar.values[2], bar.values[1]]);
    const volumeField = fieldOf(viz, 'volume');
    const volumes = volumeField ? safeRows.map((row) => num(row[volumeField]) ?? 0) : [];
    const withVolume = Boolean(volumeField);
    return polish({
      tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
      axisPointer: { link: [{ xAxisIndex: 'all' }] },
      grid: withVolume
        ? [{ left: 12, right: 16, top: 18, height: '54%', containLabel: true }, { left: 12, right: 16, top: '70%', height: '18%', containLabel: true }]
        : [{ left: 12, right: 16, top: 20, bottom: 28, containLabel: true }],
      xAxis: withVolume
        ? [
            { type: 'category', gridIndex: 0, data: labels, boundaryGap: true, axisLabel: { hideOverlap: true, showMaxLabel: true } },
            { type: 'category', gridIndex: 1, data: labels, boundaryGap: true, axisLabel: { show: false } },
          ]
        : [{ type: 'category', data: labels, boundaryGap: true, axisLabel: { hideOverlap: true, showMaxLabel: true } }],
      yAxis: withVolume
        ? [{ type: 'value', gridIndex: 0, scale: true, mdrFormat: valueFormat }, { type: 'value', gridIndex: 1, splitLine: { show: false }, axisLabel: { show: false } }]
        : [{ type: 'value', scale: true, mdrFormat: valueFormat }],
      series: [
        { name: title || 'K 线', type: 'candlestick', xAxisIndex: 0, yAxisIndex: 0, data: candles, itemStyle: { color: '#DC2626', color0: '#059669', borderColor: '#DC2626', borderColor0: '#059669' } },
        ...(withVolume ? [{ name: '成交量', type: 'bar', xAxisIndex: 1, yAxisIndex: 1, data: volumes, barMaxWidth: 6, itemStyle: { color: 'rgba(148,163,184,0.45)' } }] : []),
      ],
      ...(withVolume ? { dataZoom: [{ type: 'inside', xAxisIndex: [0, 1], filterMode: 'filter' }, { type: 'slider', xAxisIndex: [0, 1], height: 14, bottom: 2, borderColor: 'transparent', fillerColor: 'rgba(37,99,235,0.12)' }] } : {}),
    }, valueFormat);
  }

  if (kind === 'boxplot') {
    const groups = new Map();
    for (const row of safeRows) {
      const value = num(row[yField]);
      if (value === undefined) continue;
      const key = String(row[xField] ?? '');
      groups.set(key, [...(groups.get(key) ?? []), value]);
    }
    if (!groups.size) return undefined;
    const quantile = (sorted, q) => {
      if (!sorted.length) return 0;
      const position = (sorted.length - 1) * q;
      const base = Math.floor(position); const rest = position - base; const next = sorted[base + 1];
      return next === undefined ? sorted[base] : sorted[base] + rest * (next - sorted[base]);
    };
    const categories = [...groups.keys()];
    const boxes = categories.map((category) => {
      const sorted = [...groups.get(category)].sort((a, b) => a - b);
      return [quantile(sorted, 0.05), quantile(sorted, 0.25), quantile(sorted, 0.5), quantile(sorted, 0.75), quantile(sorted, 0.95)];
    });
    return polish({
      tooltip: { trigger: 'item' },
      grid: { left: 12, right: 16, top: 20, bottom: 24, containLabel: true },
      xAxis: [{ type: 'category', data: categories }],
      yAxis: [{ type: 'value', scale: true, mdrFormat: valueFormat }],
      series: [{ name: title || '分布', type: 'boxplot', data: boxes, itemStyle: { borderColor: '#059669', color: 'rgba(5,150,105,0.16)', borderWidth: 1.6 } }],
    }, valueFormat);
  }

  if (kind === 'heatmap') {
    const valueField = fieldOf(viz, 'value') || fieldOf(viz, 'y2');
    const yNameField = fieldOf(viz, 'y');
    const xs = [...new Set(safeRows.map((row) => String(row[xField] ?? '')))];
    const ys = [...new Set(safeRows.map((row) => String(row[yNameField] ?? '')))];
    const data = safeRows.flatMap((row) => {
      const value = num(row[valueField]);
      if (value === undefined) return [];
      return [[xs.indexOf(String(row[xField] ?? '')), ys.indexOf(String(row[yNameField] ?? '')), value]];
    });
    if (!data.length) return undefined;
    const values = data.map((entry) => entry[2]);
    return polish({
      tooltip: { position: 'top', formatter: (p) => `${ys[p.value[1]]} · ${xs[p.value[0]]}<br/>${fmt(p.value[2], valueFormat)}` },
      grid: { left: 12, right: 18, top: 12, bottom: 64, containLabel: true },
      xAxis: [{ type: 'category', data: xs, splitArea: { show: false }, axisLabel: { interval: 0 } }],
      yAxis: [{ type: 'category', data: ys, splitArea: { show: false } }],
      visualMap: { min: Math.min(...values), max: Math.max(...values), calculable: true, orient: 'horizontal', left: 'center', bottom: 4, itemHeight: 92, itemWidth: 12, textStyle: { color: MUTED, fontSize: 11 }, inRange: { color: ['#60A5FA', '#2563EB', '#1D4ED8'] } },
      series: [{ name: title || '热力', type: 'heatmap', data, label: { show: xs.length * ys.length <= 42, formatter: (p) => fmt(p.value[2], valueFormat), fontSize: 10, color: '#FFFFFF' }, itemStyle: { borderColor: '#FFFFFF', borderWidth: 2, borderRadius: 4 }, emphasis: { itemStyle: { shadowBlur: 6, shadowColor: 'rgba(0,0,0,.2)' } } }],
    }, valueFormat);
  }

  if (kind === 'sankey') {
    const sourceField = fieldOf(viz, 'source'), targetField = fieldOf(viz, 'target');
    const links = safeRows.flatMap((row) => {
      const value = num(row[yField]); const source = String(row[sourceField] ?? ''); const target = String(row[targetField] ?? '');
      if (value === undefined || !source || !target) return [];
      return [{ source, target, value }];
    });
    if (!links.length) return undefined;
    const names = [...new Set([...links.map((link) => link.source), ...links.map((link) => link.target)])];
    return polish({
      tooltip: { trigger: 'item', triggerOn: 'mousemove' },
      series: [{ type: 'sankey', left: 10, right: 58, top: 12, bottom: 14, nodeWidth: 14, nodeGap: 11, nodeAlign: 'justify', emphasis: { focus: 'adjacency' }, lineStyle: { color: 'gradient', curveness: 0.5, opacity: 0.34 }, label: { color: '#374151', fontSize: 11 }, data: names.map((name) => ({ name })), links }],
    }, valueFormat);
  }

  if (kind === 'treemap') {
    const data = safeRows.flatMap((row) => {
      const value = num(row[yField]);
      return value === undefined ? [] : [{ name: String(row[xField] ?? ''), value }];
    });
    if (!data.length) return undefined;
    return polish({
      tooltip: { trigger: 'item', formatter: (p) => `${p.name}<br/>${fmt(p.value, valueFormat)}` },
      series: [{ type: 'treemap', roam: false, nodeClick: false, breadcrumb: { show: false }, upperLabel: { show: false }, itemStyle: { borderColor: '#FFFFFF', borderWidth: 2, gapWidth: 2, borderRadius: 5 }, label: { show: true, formatter: (p) => `${p.name}\n${fmt(p.value, valueFormat)}`, fontSize: 12, color: '#FFFFFF', fontWeight: 600, lineHeight: 17 }, data }],
    }, valueFormat);
  }

  if (kind === 'radar') {
    const scoreField = fieldOf(viz, 'y');
    const seriesField = fieldOf(viz, 'series');
    const dimensions = [...new Set(safeRows.map((row) => String(row[xField] ?? '')))];
    const groups = [...new Set(safeRows.map((row) => String(row[seriesField || '__single'] ?? '总计')))];
    if (!dimensions.length || !groups.length) return undefined;
    const max = Math.max(...safeRows.map((row) => num(row[scoreField]) ?? 0), 1);
    return polish({
      tooltip: { trigger: 'item' },
      legend: seriesField ? { type: 'scroll', bottom: 0, left: 'center' } : { show: false },
      radar: { indicator: dimensions.map((name) => ({ name, max: Math.ceil(max * 1.1) })), radius: '62%', center: ['50%', seriesField ? '46%' : '52%'], axisName: { fontSize: 11, color: MUTED }, splitLine: { lineStyle: { color: LINE } }, splitArea: { areaStyle: { color: ['rgba(239,246,255,.45)', 'rgba(255,255,255,.2)'] } }, axisLine: { lineStyle: { color: LINE } } },
      series: [{ type: 'radar', data: groups.map((group) => ({ name: group, value: dimensions.map((dimension) => { const row = safeRows.find((candidate) => String(candidate[xField] ?? '') === dimension && String(candidate[seriesField || '__single'] ?? '总计') === group); return row ? num(row[scoreField]) ?? 0 : 0; }), areaStyle: { opacity: 0.12 } })) }],
    }, valueFormat);
  }

  if (kind === 'map') {
    const geo = viz.geo && typeof viz.geo === 'object' ? viz.geo : undefined;
    if (!geo) return undefined;
    const nameField = fieldOf(viz, 'name') || xField;
    const valueField = fieldOf(viz, 'value') || yField;
    const data = safeRows.flatMap((row) => {
      const value = num(row[valueField]); const name = String(row[nameField] ?? '');
      return value === undefined || !name ? [] : [{ name, value }];
    });
    if (!data.length) return undefined;
    const values = data.map((slice) => slice.value);
    const mapName = fieldOf(viz, 'mapName') || 'dr-inline-map';
    return {
      geoConfig: { mapName, geo },
      option: polish({
        tooltip: { trigger: 'item', formatter: (p) => `${p.name}<br/>${fmt(p.value, valueFormat)}` },
        visualMap: { min: Math.min(...values), max: Math.max(...values), calculable: true, orient: 'horizontal', left: 'center', bottom: 4, itemHeight: 84, textStyle: { color: MUTED, fontSize: 11 }, text: ['高', '低'], inRange: { color: ['#EFF6FF', '#93C5FD', '#2563EB'] } },
        series: [{ name: title || '分布', type: 'map', map: mapName, roam: false, selectedMode: false, top: '4%', bottom: '20%', left: '8%', right: '8%', label: { show: true, fontSize: 11, color: '#1E3A8A' }, emphasis: { label: { show: true, color: INK }, itemStyle: { areaColor: '#BFDBFE' } }, itemStyle: { areaColor: '#EFF6FF', borderColor: '#FFFFFF', borderWidth: 1.5 }, data }],
      }, valueFormat),
    };
  }

  return undefined;
}

export function renderECharts(element, viz, rows) {
  if (!element) return undefined;
  const echarts = window.echarts;
  if (!echarts || typeof echarts.init !== 'function') {
    element.innerHTML = '<div class="dr-component-error">复杂图表运行时尚未加载（缺少 ECharts）。请用 drender-skill 的 compose 脚本合成页面。</div>';
    return undefined;
  }
  let built;
  try { built = buildEChartsOption(viz || {}, rows || []); }
  catch (error) { element.innerHTML = `<div class="dr-component-error">图表配置有误：${String(error && error.message ? error.message : error)}</div>`; return undefined; }
  if (!built) { element.innerHTML = '<div class="dr-view-empty">没有可绘制的数据</div>'; return undefined; }
  // Most builders return an option object directly; map returns { geoConfig, option }.
  const option = built.option || built;
  const geoConfig = built.geoConfig;
  const valueFormat = viz?.valueFormat || { style: 'auto' };
  try {
    if (geoConfig) echarts.registerMap(geoConfig.mapName, geoConfig.geo);
    // Format axes after builders so both common and chart-specific axes share one pass.
    applyAxes(option, valueFormat);
    // visualMap formatter (heatmap / map).
    for (const visual of [option.visualMap].flat().filter(Boolean)) {
      if (visual && typeof visual === 'object') visual.formatter = (value) => fmt(value, valueFormat);
    }
    const height = Math.max(200, Math.min(760, Number(viz.height) || 310));
    element.style.height = `${height}px`;
    const chart = echarts.init(element, null, { renderer: 'canvas' });
    chart.setOption(option);
    element.__drChart = chart;
    element.dataset.engine = 'echarts';
    instances.add(chart);
  } catch (error) {
    element.innerHTML = `<div class="dr-component-error">图表渲染失败：${String(error && error.message ? error.message : error)}</div>`;
  }
  return element.__drChart;
}

export function refreshECharts() {
  for (const chart of instances) {
    try { if (chart && !chart.isDisposed?.()) chart.resize(); } catch { /* ignore */ }
  }
}

export function disposeECharts(element) {
  const chart = element && element.__drChart;
  if (!chart) return;
  try {
    if (typeof chart.dispose === 'function') chart.dispose();
    else if (typeof chart.destroy === 'function') chart.destroy();
  } catch { /* already disposed */ }
  instances.delete(chart);
  try { delete element.__drChart; } catch { element.__drChart = undefined; }
}

let resizeTimer = 0;
if (typeof window !== 'undefined') {
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(refreshECharts, 80);
  }, { passive: true });
}
