/**
 * Shared number formatting for charts and data tables.
 * One rule everywhere: percent values are stored as decimals (0.587 -> 58.7%).
 */

export const EMPTY = '—';

function normalize(format, fallbackDigits) {
  if (!format) return { style: 'auto', decimals: fallbackDigits };
  if (typeof format === 'string') return { style: format, decimals: fallbackDigits };
  return { ...format, decimals: format.decimals ?? fallbackDigits };
}

export function formatValue(value, format, fallbackDigits) {
  if (value === null || value === undefined || value === '') return EMPTY;
  const spec = normalize(format, fallbackDigits);
  const raw = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(raw)) return String(value);

  if (spec.style === 'percent' || spec.style === 'percentage-points') {
    const digits = spec.decimals ?? 1;
    const scaled = raw * 100;
    return `${new Intl.NumberFormat('zh-CN', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(scaled)}${spec.style === 'percent' ? '%' : 'pp'}`;
  }

  if (spec.style === 'currency') {
    const currency = spec.currency || 'CNY';
    const digits = spec.decimals ?? 2;
    try {
      return new Intl.NumberFormat('zh-CN', {
        style: 'currency',
        currency,
        ...(spec.compact ? { notation: 'compact' } : {}),
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      }).format(raw);
    } catch {
      return `${new Intl.NumberFormat('zh-CN', { maximumFractionDigits: digits }).format(raw)} ${currency}`;
    }
  }

  if (spec.style === 'compact') {
    const digits = spec.decimals ?? 1;
    return new Intl.NumberFormat('zh-CN', {
      notation: 'compact',
      maximumFractionDigits: digits,
    }).format(raw);
  }

  if (spec.style === 'integer') {
    return new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 }).format(raw);
  }

  if (spec.style === 'fixed') {
    const digits = spec.decimals ?? 2;
    return new Intl.NumberFormat('zh-CN', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(raw);
  }

  if (spec.style === 'text' || spec.style === 'string') return String(value);

  // auto / number: keep up to two decimals, but never pad integers or simple values.
  const digits = spec.decimals ?? 2;
  return new Intl.NumberFormat('zh-CN', { maximumFractionDigits: digits }).format(raw);
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}
