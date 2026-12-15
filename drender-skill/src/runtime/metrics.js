/**
 * 指标注册表与跨组件一致的显示语义。
 *
 * 在页面任意位置放一段（只放一次）：
 *   <script type="application/json" data-dr-metrics>{ "revenue_total": { ... } }</script>
 * 之后 <dr-metric ref="revenue_total">、<dr-kpi>、<dr-findings>、<dr-provenance>、
 * <dr-mermaid>/<dr-infographic>/<dr-t8> 里的 {{revenue_total}} 都读取同一个值和格式。
 */
import { formatValue } from './format.js';

let cached;
export function readMetrics() {
  if (cached) return cached;
  const node = document.querySelector('script[type="application/json"][data-dr-metrics], #dr-metrics[type="application/json"]');
  if (!node) { cached = {}; return cached; }
  try {
    const value = JSON.parse(node.textContent || '{}');
    cached = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch (error) {
    console.error('[drender-skill] metrics registry is not valid JSON:', error);
    cached = {};
  }
  return cached;
}

export function metricSpec(ref) {
  const entry = readMetrics()[ref];
  return entry && typeof entry === 'object' ? entry : undefined;
}

/** Convert a string/object format plus shorthand fields to a formatValue() spec. */
export function formatOf(holder = {}, fallback = 'auto') {
  const raw = holder.format ?? fallback;
  const base = typeof raw === 'string' ? { style: raw } : { ...(raw && typeof raw === 'object' ? raw : { style: 'auto' }) };
  const out = { ...base };
  if (holder.currency !== undefined) out.currency = holder.currency;
  if (holder.decimals !== undefined) out.decimals = holder.decimals;
  if (holder.compact !== undefined) out.compact = holder.compact;
  if (holder.scale !== undefined && typeof holder.scale === 'number') out.scale = holder.scale;
  if ((out.style === 'currency' || out.style === 'number') && out.compact === true && out.decimals === undefined) out.decimals = 1;
  return out;
}

export function formatMetricValue(value, holder = {}, fallback = 'auto') {
  if (holder && holder.scale !== undefined && Number.isFinite(Number(holder.scale))) {
    const scaled = Number(value) * Number(holder.scale);
    return formatValue(value === null || value === undefined || value === '' ? value : scaled, formatOf(holder, fallback));
  }
  return formatValue(value, formatOf(holder, fallback));
}

export function formatMetricByRef(ref) {
  const entry = metricSpec(ref);
  if (!entry) return undefined;
  return formatMetricValue(entry.value, entry, 'auto');
}

/** Replace {{metric_id}} tokens with the same formatted values used by cards and charts. */
export function resolveTokens(text) {
  return String(text ?? '').replace(/\{\{\s*([A-Za-z][A-Za-z0-9._-]{0,127})\s*\}\}/g, (match, id) => {
    const formatted = formatMetricByRef(id);
    return formatted === undefined ? match : formatted;
  });
}

export function changeInfo(holder, metric) {
  let change = metric?.change;
  if (change === undefined) change = holder.change;
  if (change === undefined && holder.changeField && holder.row) change = holder.row[holder.changeField];
  const parsed = typeof change === 'number' ? change : typeof change === 'string' && change.trim() !== '' ? Number(change) : undefined;
  if (parsed === undefined || !Number.isFinite(parsed)) return undefined;
  const format = holder.changeFormat === 'percentage-points' || holder.changeFormat === 'pp' ? { style: 'percentage-points', decimals: holder.decimals ?? 1 } : { style: 'percent', decimals: holder.changeDecimals ?? 1 };
  const rawText = formatValue(parsed, format);
  const text = parsed > 0 ? `+${rawText}` : rawText;
  const good = holder.goodDirection ?? metric?.goodDirection ?? 'up';
  let direction = holder.direction ?? metric?.direction;
  if (direction !== 'positive' && direction !== 'negative' && direction !== 'neutral') {
    direction = parsed === 0 || good === 'neutral' ? 'neutral' : (parsed > 0) === (good === 'up') ? 'positive' : 'negative';
  }
  return { change: parsed, text, direction, period: holder.period ?? metric?.period ?? '' };
}
