/**
 * AntV G2 图表水合：一份数据、一份轻量配置，图表与「数据」页签共用同一批行。
 * The page never calls G2 directly; it hydrates [data-dr-chart] / visualization specs.
 */
import { formatValue } from './format.js';
import { ECHARTS_KINDS, disposeECharts, refreshECharts, renderECharts } from './echarts-charts.js';

const PALETTE = ['#2563EB', '#94A3B8', '#059669', '#D97706', '#7C3AED', '#DC2626', '#0891B2', '#DB2777'];
const INK = '#111827';
const MUTED = '#6B7280';
const FAINT = '#9CA3AF';
const GRID = '#E5E7EB';
const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif';

const charts = new Set();

function toNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
  return undefined;
}

function axisBase(axisFormat, grid) {
  return {
    title: false,
    line: false,
    tick: false,
    labelFill: FAINT,
    labelOpacity: 1,
    labelFontSize: 11,
    labelFontFamily: FONT,
    labelAutoHide: true,
    labelAutoRotate: false,
    labelFormatter: (value) => formatValue(value, axisFormat),
    ...(grid
      ? { grid: true, gridStroke: GRID, gridLineDash: [3, 3], gridStrokeOpacity: 0.85 }
      : {}),
  };
}

/**
 * Turn a compact visualization spec into an AntV G2 option object.
 * spec: { type, x, y, series?, valueFormat?, seriesColors?, seriesDash?, height?, yDomain?, smooth? }
 */
export function buildChartSpec(viz, rows) {
  const type = String(viz.type || 'line').toLowerCase();
  const rowsSafe = Array.isArray(rows) ? rows : [];
  const xField = viz.x || 'x';
  const yField = viz.y || 'y';
  const seriesField = typeof viz.series === 'string' && viz.series ? viz.series : undefined;
  // Wide format: several measure columns in one row -> one line per declared series.
  const seriesDefs = Array.isArray(viz.series)
    ? viz.series.map((entry) => (typeof entry === 'string' ? { field: entry, name: entry } : entry)).filter((entry) => entry && entry.field)
    : undefined;
  const valueFormat = viz.valueFormat || { style: 'auto' };
  const colors = Array.isArray(viz.colors) && viz.colors.length ? viz.colors : PALETTE;
  let colorMap = viz.seriesColors && typeof viz.seriesColors === 'object' ? viz.seriesColors : undefined;
  let dashMap = viz.seriesDash && typeof viz.seriesDash === 'object' ? viz.seriesDash : undefined;
  let widthMap = viz.seriesWidth && typeof viz.seriesWidth === 'object' ? viz.seriesWidth : undefined;
  if (seriesDefs) {
    colorMap = {};
    seriesDefs.forEach((def, index) => { colorMap[def.name || def.field] = def.color || colors[index % colors.length]; });
    if (seriesDefs.some((def) => Array.isArray(def.lineDash))) {
      dashMap = {};
      for (const def of seriesDefs) if (Array.isArray(def.lineDash)) dashMap[def.name || def.field] = def.lineDash;
    }
    if (seriesDefs.some((def) => def.lineWidth)) {
      widthMap = {};
      for (const def of seriesDefs) if (def.lineWidth) widthMap[def.name || def.field] = def.lineWidth;
    }
  }

  if (type === 'pie' || type === 'donut') {
    const data = rowsSafe.flatMap((row) => {
      const value = toNumber(row[yField]);
      return value === undefined ? [] : [{ name: String(row[xField] ?? ''), value }];
    });
    if (!data.length) return undefined;
    const total = data.reduce((sum, item) => sum + item.value, 0);
    const pieColors = viz.colors && viz.colors.length ? viz.colors : ['#2563EB', '#60A5FA', '#059669', '#F59E0B', '#8B5CF6', '#EC4899', '#0891B2', '#94A3B8'];
    return {
      type: 'interval',
      data,
      encode: { y: 'value', color: 'name' },
      transform: [{ type: 'stackY' }],
      coordinate: { type: 'theta', innerRadius: type === 'donut' ? 0.62 : 0, outerRadius: 0.88 },
      scale: { color: { range: pieColors } },
      legend: {
        color: {
          position: 'bottom',
          layout: { justifyContent: 'center' },
          itemLabelFill: MUTED,
          itemLabelFontSize: 12,
          itemLabelFontFamily: FONT,
          itemMarkerSize: 8,
        },
      },
      labels: data.length <= 8 ? [{
        position: 'outside',
        fontSize: 11,
        fill: MUTED,
        fontFamily: FONT,
        text: (datum) => `${datum.name} ${total ? ((Number(datum.value) / total) * 100).toFixed(1) : '0.0'}%`,
      }] : [],
      style: { stroke: '#FFFFFF', lineWidth: 2, radius: 4 },
      tooltip: {
        title: (datum) => String(datum.name ?? ''),
        items: [{ field: 'value', name: viz.yLabel || '数值', valueFormatter: (value) => formatValue(value, valueFormat) }],
      },
      animate: false,
    };
  }

  const flat = rowsSafe.flatMap((row) => {
    const rawX = row[xField];
    if (rawX === null || rawX === undefined || rawX === '') return [];
    if (seriesDefs) {
      return seriesDefs.flatMap((def) => {
        const y = toNumber(row[def.field]);
        return y === undefined ? [] : [{ x: String(rawX), y, series: String(def.name || def.field) }];
      });
    }
    const y = toNumber(row[yField]);
    if (y === undefined) return [];
    const point = { x: String(rawX), y };
    if (seriesField) point.series = String(row[seriesField] ?? '总计');
    return [point];
  });
  if (!flat.length) return undefined;
  const seriesNames = [...new Set(flat.map((point) => String(point.series ?? '')))];
  const multiple = (Boolean(seriesField) || Boolean(seriesDefs)) && seriesNames.length > 1;
  const hasSeries = Boolean(seriesField) || Boolean(seriesDefs);
  const seriesColor = viz.color || colors[0];
  const mark = type === 'scatter' ? 'point' : type === 'area' ? 'area' : type === 'column' || type === 'bar' ? 'interval' : 'line';

  let style = {};
  if (mark === 'interval') {
    style = { radiusTopLeft: 4, radiusTopRight: 4, maxWidth: 38, ...(hasSeries ? {} : { fill: seriesColor }) };
    if (type === 'bar') style = { radiusTopRight: 5, radiusBottomRight: 5, radiusTopLeft: 0, radiusBottomLeft: 0, maxWidth: 28, ...(hasSeries ? {} : { fill: seriesColor }) };
  } else if (mark === 'area') {
    style = { fillOpacity: 0.16, lineWidth: 2, ...(hasSeries ? {} : { fill: seriesColor, stroke: seriesColor }) };
  } else if (mark === 'point') {
    style = { r: 4, fillOpacity: 0.82, ...(hasSeries ? {} : { fill: seriesColor, stroke: '#FFFFFF', lineWidth: 1 }) };
  } else {
    style = { lineWidth: 2.2, ...(hasSeries ? {} : { stroke: seriesColor }) };
    if (viz.curve === 'smooth') style = { ...style, shapeField: 'smooth' };
    if (typeof viz.lineDash === 'string') style = { ...style, lineDash: viz.lineDash === 'dashed' ? [5, 4] : viz.lineDash === 'dotted' ? [2, 3] : undefined };
  }
  if (mark === 'line' || mark === 'area') {
    // G2 calls a line/area style callback once per series and passes that series' data array.
    const seriesOf = (datum) => (Array.isArray(datum) ? datum[0]?.series : datum?.series);
    const fallbackDash = viz.lineDash === 'dashed' ? [5, 4] : viz.lineDash === 'dotted' ? [2, 3] : undefined;
    if (hasSeries && dashMap) {
      style = { ...style, lineDash: (datum) => dashMap[seriesOf(datum)] ?? fallbackDash };
    }
    if (hasSeries && widthMap) {
      style = { ...style, lineWidth: (datum) => widthMap[seriesOf(datum)] || 2.2 };
    }
    if (viz.point === false && mark === 'line') style = { ...style, point: false };
  }

  const spec = {
    type: mark,
    data: flat,
    encode: { x: 'x', y: 'y', ...(hasSeries ? { color: 'series' } : {}) },
    ...(mark === 'interval' && multiple ? { transform: [{ type: 'dodgeX' }] } : {}),
    ...(type === 'bar' ? { coordinate: { transform: [{ type: 'transpose' }] } } : {}),
    scale: {
      y: { nice: true, ...(Array.isArray(viz.yDomain) ? { domain: viz.yDomain } : {}) },
      ...(hasSeries
        ? {
            color: {
              ...(colorMap ? { domain: Object.keys(colorMap), range: Object.values(colorMap) } : { range: colors }),
            },
          }
        : {}),
    },
    axis: {
      x: {
        ...axisBase(viz.xFormat || { style: 'text' }, false),
        ...(viz.xTitle ? { title: viz.xTitle, titleFill: FAINT, titleFontSize: 11, titleFontWeight: 400 } : {}),
      },
      y: {
        ...axisBase(viz.yFormat || valueFormat, true),
        ...(viz.yTitle ? { title: viz.yTitle, titleFill: FAINT, titleFontSize: 11, titleFontWeight: 400 } : {}),
      },
    },
    legend: hasSeries
      ? {
          color: {
            position: 'top',
            layout: { justifyContent: 'flex-start' },
            itemLabelFill: MUTED,
            itemLabelFontSize: 12,
            itemLabelFontFamily: FONT,
            itemMarkerSize: 8,
          },
        }
      : false,
    style,
    tooltip: {
      title: (datum) => String(datum.x ?? ''),
      items: [{ channel: 'y', name: viz.tooltipName || viz.yLabel || '数值', valueFormatter: (value) => formatValue(value, valueFormat) }],
    },
    animate: false,
  };
  return spec;
}

export function renderChart(element, viz, rows) {
  if (!element || element.__drChart) return element && element.__drChart;
  const requestedType = String((viz && viz.type) || 'line').toLowerCase();
  if (ECHARTS_KINDS.has(requestedType)) return renderECharts(element, viz || {}, rows || []);
  const library = window.G2;
  if (!library || typeof library.Chart !== 'function') {
    element.innerHTML = '<div class="dr-component-error">图表运行时尚未加载（缺少 AntV G2）。请用 drender-skill 的 compose 脚本合成页面。</div>';
    return undefined;
  }
  let spec;
  try {
    spec = buildChartSpec(viz || {}, rows || []);
  } catch (error) {
    element.innerHTML = `<div class="dr-component-error">图表配置有误：${String(error && error.message ? error.message : error)}</div>`;
    return undefined;
  }
  if (!spec) {
    element.innerHTML = '<div class="dr-view-empty">没有可绘制的数据</div>';
    return undefined;
  }
  const height = Math.max(180, Math.min(720, Number(viz.height) || (spec.coordinate ? 300 : 300)));
  element.style.height = `${height}px`;
  try {
    const chart = new library.Chart({ container: element, autoFit: true });
    chart.options(spec);
    const rendering = chart.render();
    if (rendering && typeof rendering.catch === 'function') {
      rendering.catch((error) => {
        element.innerHTML = `<div class="dr-component-error">图表渲染失败：${String(error && error.message ? error.message : error)}</div>`;
      });
    }
    element.__drChart = chart;
    charts.add(chart);
  } catch (error) {
    element.innerHTML = `<div class="dr-component-error">图表渲染失败：${String(error && error.message ? error.message : error)}</div>`;
    return undefined;
  }
  return element.__drChart;
}

/** Dispose whichever engine owns this canvas (used when a detail template is swapped out). */
export function disposeChart(element) {
  if (!element || !element.__drChart) return;
  if (element.dataset.engine === 'echarts') {
    disposeECharts(element);
    return;
  }
  const chart = element.__drChart;
  try { if (typeof chart.destroy === 'function') chart.destroy(); } catch { /* already disposed */ }
  charts.delete(chart);
  try { delete element.__drChart; } catch { element.__drChart = undefined; }
}

let resizeTimer = 0;
if (typeof window !== 'undefined') {
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      for (const chart of charts) {
        try {
          if (chart && typeof chart.forceFit === 'function') chart.forceFit();
        } catch { /* chart may be disposed */ }
      }
    }, 80);
  }, { passive: true });
}

export function refreshCharts() {
  for (const chart of charts) {
    try {
      if (chart && typeof chart.forceFit === 'function') chart.forceFit();
    } catch { /* ignore */ }
  }
  refreshECharts();
}
