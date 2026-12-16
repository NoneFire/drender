(() => {
  // drender-skill/src/runtime/format.js
  var EMPTY = "—";
  function normalize(format, fallbackDigits) {
    if (!format) return { style: "auto", decimals: fallbackDigits };
    if (typeof format === "string") return { style: format, decimals: fallbackDigits };
    return { ...format, decimals: format.decimals ?? fallbackDigits };
  }
  function formatValue(value, format, fallbackDigits) {
    if (value === null || value === void 0 || value === "") return EMPTY;
    const spec = normalize(format, fallbackDigits);
    const raw = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(raw)) return String(value);
    if (spec.style === "percent" || spec.style === "percentage-points") {
      const digits2 = spec.decimals ?? 1;
      const scaled = raw * 100;
      return `${new Intl.NumberFormat("zh-CN", {
        minimumFractionDigits: digits2,
        maximumFractionDigits: digits2
      }).format(scaled)}${spec.style === "percent" ? "%" : "pp"}`;
    }
    if (spec.style === "currency") {
      const currency = spec.currency || "CNY";
      const digits2 = spec.decimals ?? 2;
      try {
        return new Intl.NumberFormat("zh-CN", {
          style: "currency",
          currency,
          ...spec.compact ? { notation: "compact" } : {},
          minimumFractionDigits: digits2,
          maximumFractionDigits: digits2
        }).format(raw);
      } catch {
        return `${new Intl.NumberFormat("zh-CN", { maximumFractionDigits: digits2 }).format(raw)} ${currency}`;
      }
    }
    if (spec.style === "compact") {
      const digits2 = spec.decimals ?? 1;
      return new Intl.NumberFormat("zh-CN", {
        notation: "compact",
        maximumFractionDigits: digits2
      }).format(raw);
    }
    if (spec.style === "integer") {
      return new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 0 }).format(raw);
    }
    if (spec.style === "fixed") {
      const digits2 = spec.decimals ?? 2;
      return new Intl.NumberFormat("zh-CN", {
        minimumFractionDigits: digits2,
        maximumFractionDigits: digits2
      }).format(raw);
    }
    if (spec.style === "text" || spec.style === "string") return String(value);
    const digits = spec.decimals ?? 2;
    return new Intl.NumberFormat("zh-CN", { maximumFractionDigits: digits }).format(raw);
  }
  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]);
  }

  // drender-skill/src/runtime/sql-highlight.js
  var SQL_KEYWORDS = /* @__PURE__ */ new Set([
    "SELECT",
    "FROM",
    "WHERE",
    "AND",
    "OR",
    "NOT",
    "IN",
    "IS",
    "NULL",
    "AS",
    "ON",
    "JOIN",
    "LEFT",
    "RIGHT",
    "INNER",
    "OUTER",
    "FULL",
    "GROUP",
    "BY",
    "ORDER",
    "HAVING",
    "LIMIT",
    "OFFSET",
    "UNION",
    "ALL",
    "DISTINCT",
    "CASE",
    "WHEN",
    "THEN",
    "ELSE",
    "END",
    "WITH",
    "ASC",
    "DESC",
    "BETWEEN",
    "LIKE",
    "EXISTS",
    "OVER",
    "PARTITION",
    "ROWS",
    "RANGE",
    "PRECEDING",
    "FOLLOWING",
    "CURRENT",
    "ROW",
    "CAST",
    "COALESCE",
    "COUNT",
    "SUM",
    "AVG",
    "MIN",
    "MAX",
    "ROUND",
    "DATE",
    "INTERVAL",
    "TRUE",
    "FALSE",
    "INTERSECT",
    "EXCEPT",
    "CREATE",
    "VIEW",
    "INSERT",
    "INTO",
    "VALUES",
    "UPDATE",
    "SET",
    "DELETE",
    "TABLE",
    "IF",
    "RECURSIVE",
    "LATERAL"
  ]);
  function highlightSql(sql) {
    const source = String(sql ?? "");
    const pattern = /(--[^\n]*|\/\*[\s\S]*?\*\/)|('(?:''|[^'])*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)/g;
    let output = "";
    let last = 0;
    let match;
    while (match = pattern.exec(source)) {
      output += escapeHtml(source.slice(last, match.index));
      const [token, comment, string, number, word] = match;
      if (comment) output += `<span class="dr-tok-comment">${escapeHtml(token)}</span>`;
      else if (string) output += `<span class="dr-tok-string">${escapeHtml(token)}</span>`;
      else if (number) output += `<span class="dr-tok-number">${escapeHtml(token)}</span>`;
      else if (word && SQL_KEYWORDS.has(word.toUpperCase())) output += `<span class="dr-tok-keyword">${escapeHtml(token)}</span>`;
      else output += escapeHtml(token);
      last = match.index + token.length;
    }
    output += escapeHtml(source.slice(last));
    return output;
  }

  // drender-skill/src/runtime/metrics.js
  var cached;
  function readMetrics() {
    if (cached) return cached;
    const node = document.querySelector('script[type="application/json"][data-dr-metrics], #dr-metrics[type="application/json"]');
    if (!node) {
      cached = {};
      return cached;
    }
    try {
      const value = JSON.parse(node.textContent || "{}");
      cached = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch (error) {
      console.error("[drender-skill] metrics registry is not valid JSON:", error);
      cached = {};
    }
    return cached;
  }
  function metricSpec(ref) {
    const entry = readMetrics()[ref];
    return entry && typeof entry === "object" ? entry : void 0;
  }
  function formatOf(holder = {}, fallback = "auto") {
    const raw = holder.format ?? fallback;
    const base = typeof raw === "string" ? { style: raw } : { ...raw && typeof raw === "object" ? raw : { style: "auto" } };
    const out = { ...base };
    if (holder.currency !== void 0) out.currency = holder.currency;
    if (holder.decimals !== void 0) out.decimals = holder.decimals;
    if (holder.compact !== void 0) out.compact = holder.compact;
    if (holder.scale !== void 0 && typeof holder.scale === "number") out.scale = holder.scale;
    if ((out.style === "currency" || out.style === "number") && out.compact === true && out.decimals === void 0) out.decimals = 1;
    return out;
  }
  function formatMetricValue(value, holder = {}, fallback = "auto") {
    if (holder && holder.scale !== void 0 && Number.isFinite(Number(holder.scale))) {
      const scaled = Number(value) * Number(holder.scale);
      return formatValue(value === null || value === void 0 || value === "" ? value : scaled, formatOf(holder, fallback));
    }
    return formatValue(value, formatOf(holder, fallback));
  }
  function formatMetricByRef(ref) {
    const entry = metricSpec(ref);
    if (!entry) return void 0;
    return formatMetricValue(entry.value, entry, "auto");
  }
  function resolveTokens(text) {
    return String(text ?? "").replace(/\{\{\s*([A-Za-z][A-Za-z0-9._-]{0,127})\s*\}\}/g, (match, id) => {
      const formatted = formatMetricByRef(id);
      return formatted === void 0 ? match : formatted;
    });
  }
  function changeInfo(holder, metric) {
    let change = metric?.change;
    if (change === void 0) change = holder.change;
    if (change === void 0 && holder.changeField && holder.row) change = holder.row[holder.changeField];
    const parsed = typeof change === "number" ? change : typeof change === "string" && change.trim() !== "" ? Number(change) : void 0;
    if (parsed === void 0 || !Number.isFinite(parsed)) return void 0;
    const format = holder.changeFormat === "percentage-points" || holder.changeFormat === "pp" ? { style: "percentage-points", decimals: holder.decimals ?? 1 } : { style: "percent", decimals: holder.changeDecimals ?? 1 };
    const rawText = formatValue(parsed, format);
    const text = parsed > 0 ? `+${rawText}` : rawText;
    const good = holder.goodDirection ?? metric?.goodDirection ?? "up";
    let direction = holder.direction ?? metric?.direction;
    if (direction !== "positive" && direction !== "negative" && direction !== "neutral") {
      direction = parsed === 0 || good === "neutral" ? "neutral" : parsed > 0 === (good === "up") ? "positive" : "negative";
    }
    return { change: parsed, text, direction, period: holder.period ?? metric?.period ?? "" };
  }

  // drender-skill/src/runtime/echarts-charts.js
  var ECHARTS_KINDS = /* @__PURE__ */ new Set([
    "funnel",
    "combo",
    "waterfall",
    "candlestick",
    "kline",
    "boxplot",
    "heatmap",
    "sankey",
    "treemap",
    "radar",
    "gauge",
    "map"
  ]);
  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif';
  var COLORS = ["#2563EB", "#059669", "#D97706", "#7C3AED", "#0891B2", "#DC2626", "#DB2777", "#94A3B8"];
  var INK = "#111827";
  var MUTED = "#6B7280";
  var FAINT = "#9CA3AF";
  var LINE = "#E5E7EB";
  var instances = /* @__PURE__ */ new Set();
  var num = (value) => {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) return Number(value);
    return void 0;
  };
  var fieldOf = (spec, key) => typeof spec[key] === "string" ? spec[key] : "";
  var fmt = (value, format) => formatValue(value, format);
  function axisStyle(axis) {
    if (!axis || typeof axis !== "object") return;
    axis.axisLine = { ...axis.axisLine || {}, show: false, lineStyle: { color: LINE, ...axis.axisLine?.lineStyle || {} } };
    axis.axisTick = { ...axis.axisTick || {}, show: false };
    axis.axisLabel = { color: FAINT, fontSize: 11, fontFamily: FONT, ...axis.axisLabel || {} };
    axis.nameTextStyle = { color: FAINT, fontSize: 11, ...axis.nameTextStyle || {} };
    if (axis.type === "value" || axis.type === "log") {
      axis.splitLine = { ...axis.splitLine || {}, lineStyle: { color: LINE, type: "dashed", opacity: 0.8, ...axis.splitLine?.lineStyle || {} } };
    }
  }
  function applyAxes(option, defaultFormat) {
    const axes = [...[option.xAxis].flat(), ...[option.yAxis].flat()].filter(Boolean);
    for (const axis of axes) {
      const spec = axis.mdrFormat || defaultFormat;
      delete axis.mdrFormat;
      const isValue = axis.type === "value" || axis.type === "log";
      axisStyle(axis);
      if (isValue && spec) axis.axisLabel.formatter = (value) => fmt(value, spec);
    }
  }
  function polish(option, valueFormat) {
    option.color = option.color || COLORS;
    option.textStyle = { fontFamily: FONT, color: MUTED, fontSize: 12, ...option.textStyle || {} };
    option.animation = false;
    if (option.legend) {
      option.legend = { textStyle: { color: MUTED, fontSize: 12, fontFamily: FONT }, itemWidth: 12, itemHeight: 8, ...option.legend };
    }
    if (option.tooltip) {
      option.tooltip = {
        backgroundColor: "rgba(17,24,39,0.94)",
        borderWidth: 0,
        padding: [8, 11],
        textStyle: { color: "#F9FAFB", fontSize: 12, fontFamily: FONT },
        ...option.tooltip,
        ...option.tooltip.valueFormatter === void 0 && valueFormat ? { valueFormatter: (value) => fmt(value, valueFormat) } : {}
      };
    }
    if (option.grid) {
      const grids = Array.isArray(option.grid) ? option.grid : [option.grid];
      for (const grid of grids) {
        grid.containLabel = grid.containLabel ?? true;
        if (grid.left === void 0) grid.left = 16;
        if (grid.right === void 0) grid.right = 20;
        if (grid.top === void 0) grid.top = 24;
        if (grid.bottom === void 0) grid.bottom = 24;
        grid.borderWidth = 0;
      }
    }
    return option;
  }
  function buildEChartsOption(viz, rows) {
    const kind0 = String(viz.type || "").toLowerCase();
    const kind = kind0 === "kline" ? "candlestick" : kind0;
    const valueFormat = viz.valueFormat || { style: "auto" };
    const safeRows = Array.isArray(rows) ? rows : [];
    const xField = fieldOf(viz, "x");
    const yField = fieldOf(viz, "y") || fieldOf(viz, "value");
    const title = String(viz.title || "");
    if (kind === "gauge") {
      const value = num(viz.value) ?? num(safeRows[0]?.[yField]);
      if (value === void 0) return void 0;
      const min = num(viz.min) ?? 0;
      const max = num(viz.max) ?? 100;
      return polish({
        series: [{
          type: "gauge",
          min,
          max,
          startAngle: 210,
          endAngle: -30,
          radius: "92%",
          center: ["50%", "58%"],
          progress: { show: true, width: 16, roundCap: true, itemStyle: { color: "#2563EB" } },
          axisLine: { roundCap: true, lineStyle: { width: 16, color: [[1, "#E5E7EB"]] } },
          axisTick: { show: false },
          splitLine: { show: false },
          axisLabel: { show: true, distance: 18, fontSize: 10, color: FAINT },
          pointer: { width: 4, length: "58%", itemStyle: { color: "#1D4ED8" } },
          anchor: { show: true, size: 8, itemStyle: { color: "#1D4ED8" } },
          title: { show: false },
          detail: { formatter: (v) => fmt(v, valueFormat), fontSize: 24, fontWeight: 700, color: INK, offsetCenter: [0, "42%"] },
          data: [{ value, name: title }]
        }]
      }, valueFormat);
    }
    if (kind === "funnel") {
      const data = safeRows.flatMap((row) => {
        const value = num(row[yField]);
        return value === void 0 ? [] : [{ name: String(row[xField] ?? ""), value }];
      });
      if (!data.length) return void 0;
      return polish({
        tooltip: { trigger: "item", formatter: (p) => `${p.name}<br/>${fmt(p.value, valueFormat)}${p.percent !== void 0 ? ` · ${p.percent}%` : ""}` },
        legend: { type: "scroll", bottom: 0, left: "center" },
        series: [{
          type: "funnel",
          left: "7%",
          right: "7%",
          top: 14,
          bottom: 34,
          minSize: "22%",
          sort: viz.sort === "none" ? "none" : "descending",
          gap: 3,
          label: { position: "inside", formatter: (p) => `${p.name}  ${fmt(p.value, valueFormat)}`, color: "#FFFFFF", fontSize: 12, fontWeight: 600 },
          itemStyle: { borderWidth: 0, borderRadius: 5 },
          emphasis: { label: { fontWeight: "bold" } },
          data
        }]
      }, valueFormat);
    }
    if (kind === "combo") {
      const declared = Array.isArray(viz.series) ? viz.series.filter((entry) => entry && typeof entry === "object") : [];
      if (!declared.length) return void 0;
      const categories = [...new Set(safeRows.map((row) => String(row[xField] ?? "")))];
      const doubleAxis = declared.some((entry) => Number(entry.axis) === 1);
      const series = declared.flatMap((entry, index) => {
        const field = fieldOf(entry, "field");
        if (!field) return [];
        const type = fieldOf(entry, "type") || "line";
        const data = categories.map((category) => {
          const row = safeRows.find((candidate) => String(candidate[xField] ?? "") === category);
          return row === void 0 ? null : num(row[field]) ?? null;
        });
        const stacked = entry.stack === true || typeof entry.stack === "string";
        const color = entry.color || COLORS[index % COLORS.length];
        return [{
          name: String(entry.name || field),
          type: type === "area" ? "line" : type,
          ...doubleAxis ? { yAxisIndex: Number(entry.axis) === 1 ? 1 : 0 } : {},
          ...type === "bar" ? { barMaxWidth: 34, itemStyle: { borderRadius: [5, 5, 0, 0], color }, emphasis: { focus: "series" } } : {},
          ...type === "line" || type === "area" ? { smooth: true, symbolSize: 7, lineStyle: { width: 2.4, color }, itemStyle: { color }, ...type === "area" ? { areaStyle: { opacity: 0.16, color } } : {} } : {},
          ...stacked ? { stack: typeof entry.stack === "string" ? entry.stack : "total" } : {},
          data
        }];
      });
      if (!series.length) return void 0;
      const second = declared.find((entry) => Number(entry.axis) === 1);
      const secondFormat = second ? formatOf(second, "auto") : valueFormat;
      const yAxis = [
        { type: "value", mdrFormat: valueFormat },
        ...doubleAxis ? [{ type: "value", mdrFormat: secondFormat, splitLine: { show: false } }] : []
      ];
      return polish({
        tooltip: { trigger: "axis" },
        legend: { type: series.length > 5 ? "scroll" : "plain", top: 2, left: 0 },
        grid: { left: 12, right: doubleAxis ? 24 : 16, top: 42, bottom: 20, containLabel: true },
        xAxis: [{ type: "category", data: categories, boundaryGap: series.some((entry) => entry.type === "bar") }],
        yAxis,
        series
      }, valueFormat);
    }
    if (kind === "waterfall") {
      const totalField = fieldOf(viz, "totalField");
      const items = safeRows.flatMap((row) => {
        const delta = num(row[yField]);
        if (delta === void 0) return [];
        const isTotal = totalField ? Boolean(row[totalField]) : /合计|总计|期末|期初|total/i.test(String(row[xField] ?? ""));
        return [{ label: String(row[xField] ?? ""), delta, isTotal }];
      });
      if (!items.length) return void 0;
      const bases = [], rises = [], falls = [], totals = [];
      let running = 0;
      for (const item of items) {
        if (item.isTotal) {
          bases.push(0);
          rises.push(null);
          falls.push(null);
          totals.push(running + item.delta);
          running += item.delta;
          continue;
        }
        bases.push(item.delta >= 0 ? running : running + item.delta);
        rises.push(item.delta >= 0 ? item.delta : null);
        falls.push(item.delta < 0 ? Math.abs(item.delta) : null);
        totals.push(null);
        running += item.delta;
      }
      const bar = (name, data, color, label = false, negative = false) => ({
        name,
        type: "bar",
        stack: "wf",
        barMaxWidth: 36,
        itemStyle: { color, borderRadius: [4, 4, 0, 0] },
        emphasis: { focus: "series" },
        ...label ? { label: { show: true, position: "top", fontSize: 10, color: MUTED, formatter: (p) => p.value === null || p.value === void 0 ? "" : `${negative ? "-" : ""}${fmt(p.value, valueFormat)}` } } : {},
        data
      });
      return polish({
        tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, valueFormatter: (value) => fmt(value, valueFormat) },
        legend: { top: 2, left: 0, data: ["增加", "减少", "合计"] },
        grid: { left: 12, right: 16, top: 44, bottom: 20, containLabel: true },
        xAxis: [{ type: "category", data: items.map((item) => item.label), axisLabel: { hideOverlap: true, showMaxLabel: true, interval: 0 } }],
        yAxis: [{ type: "value", mdrFormat: valueFormat, min: 0 }],
        series: [
          { name: "base", type: "bar", stack: "wf", silent: true, itemStyle: { color: "transparent" }, data: bases, emphasis: { disabled: true }, tooltip: { show: false } },
          bar("增加", rises, "#059669", true),
          bar("减少", falls, "#DC2626", true, true),
          bar("合计", totals, "#2563EB", true)
        ]
      }, valueFormat);
    }
    if (kind === "candlestick") {
      const open = fieldOf(viz, "open"), high = fieldOf(viz, "high"), low = fieldOf(viz, "low"), close = fieldOf(viz, "close");
      const bars = safeRows.flatMap((row) => {
        const values = [open, high, low, close].map((field) => num(row[field]));
        return values.some((value) => value === void 0) ? [] : [{ label: String(row[xField] ?? ""), values }];
      });
      if (!bars.length) return void 0;
      const labels = bars.map((bar) => bar.label);
      const candles = bars.map((bar) => [bar.values[0], bar.values[3], bar.values[2], bar.values[1]]);
      const volumeField = fieldOf(viz, "volume");
      const volumes = volumeField ? safeRows.map((row) => num(row[volumeField]) ?? 0) : [];
      const withVolume = Boolean(volumeField);
      return polish({
        tooltip: { trigger: "axis", axisPointer: { type: "cross" } },
        axisPointer: { link: [{ xAxisIndex: "all" }] },
        grid: withVolume ? [{ left: 12, right: 16, top: 18, height: "54%", containLabel: true }, { left: 12, right: 16, top: "70%", height: "18%", containLabel: true }] : [{ left: 12, right: 16, top: 20, bottom: 28, containLabel: true }],
        xAxis: withVolume ? [
          { type: "category", gridIndex: 0, data: labels, boundaryGap: true, axisLabel: { hideOverlap: true, showMaxLabel: true } },
          { type: "category", gridIndex: 1, data: labels, boundaryGap: true, axisLabel: { show: false } }
        ] : [{ type: "category", data: labels, boundaryGap: true, axisLabel: { hideOverlap: true, showMaxLabel: true } }],
        yAxis: withVolume ? [{ type: "value", gridIndex: 0, scale: true, mdrFormat: valueFormat }, { type: "value", gridIndex: 1, splitLine: { show: false }, axisLabel: { show: false } }] : [{ type: "value", scale: true, mdrFormat: valueFormat }],
        series: [
          { name: title || "K 线", type: "candlestick", xAxisIndex: 0, yAxisIndex: 0, data: candles, itemStyle: { color: "#DC2626", color0: "#059669", borderColor: "#DC2626", borderColor0: "#059669" } },
          ...withVolume ? [{ name: "成交量", type: "bar", xAxisIndex: 1, yAxisIndex: 1, data: volumes, barMaxWidth: 6, itemStyle: { color: "rgba(148,163,184,0.45)" } }] : []
        ],
        ...withVolume ? { dataZoom: [{ type: "inside", xAxisIndex: [0, 1], filterMode: "filter" }, { type: "slider", xAxisIndex: [0, 1], height: 14, bottom: 2, borderColor: "transparent", fillerColor: "rgba(37,99,235,0.12)" }] } : {}
      }, valueFormat);
    }
    if (kind === "boxplot") {
      const groups = /* @__PURE__ */ new Map();
      for (const row of safeRows) {
        const value = num(row[yField]);
        if (value === void 0) continue;
        const key = String(row[xField] ?? "");
        groups.set(key, [...groups.get(key) ?? [], value]);
      }
      if (!groups.size) return void 0;
      const quantile = (sorted, q) => {
        if (!sorted.length) return 0;
        const position = (sorted.length - 1) * q;
        const base = Math.floor(position);
        const rest = position - base;
        const next = sorted[base + 1];
        return next === void 0 ? sorted[base] : sorted[base] + rest * (next - sorted[base]);
      };
      const categories = [...groups.keys()];
      const boxes = categories.map((category) => {
        const sorted = [...groups.get(category)].sort((a, b) => a - b);
        return [quantile(sorted, 0.05), quantile(sorted, 0.25), quantile(sorted, 0.5), quantile(sorted, 0.75), quantile(sorted, 0.95)];
      });
      return polish({
        tooltip: { trigger: "item" },
        grid: { left: 12, right: 16, top: 20, bottom: 24, containLabel: true },
        xAxis: [{ type: "category", data: categories }],
        yAxis: [{ type: "value", scale: true, mdrFormat: valueFormat }],
        series: [{ name: title || "分布", type: "boxplot", data: boxes, itemStyle: { borderColor: "#059669", color: "rgba(5,150,105,0.16)", borderWidth: 1.6 } }]
      }, valueFormat);
    }
    if (kind === "heatmap") {
      const valueField = fieldOf(viz, "value") || fieldOf(viz, "y2");
      const yNameField = fieldOf(viz, "y");
      const xs = [...new Set(safeRows.map((row) => String(row[xField] ?? "")))];
      const ys = [...new Set(safeRows.map((row) => String(row[yNameField] ?? "")))];
      const data = safeRows.flatMap((row) => {
        const value = num(row[valueField]);
        if (value === void 0) return [];
        return [[xs.indexOf(String(row[xField] ?? "")), ys.indexOf(String(row[yNameField] ?? "")), value]];
      });
      if (!data.length) return void 0;
      const values = data.map((entry) => entry[2]);
      return polish({
        tooltip: { position: "top", formatter: (p) => `${ys[p.value[1]]} · ${xs[p.value[0]]}<br/>${fmt(p.value[2], valueFormat)}` },
        grid: { left: 12, right: 18, top: 12, bottom: 64, containLabel: true },
        xAxis: [{ type: "category", data: xs, splitArea: { show: false }, axisLabel: { interval: 0 } }],
        yAxis: [{ type: "category", data: ys, splitArea: { show: false } }],
        visualMap: { min: Math.min(...values), max: Math.max(...values), calculable: true, orient: "horizontal", left: "center", bottom: 4, itemHeight: 92, itemWidth: 12, textStyle: { color: MUTED, fontSize: 11 }, inRange: { color: ["#60A5FA", "#2563EB", "#1D4ED8"] } },
        series: [{ name: title || "热力", type: "heatmap", data, label: { show: xs.length * ys.length <= 42, formatter: (p) => fmt(p.value[2], valueFormat), fontSize: 10, color: "#FFFFFF" }, itemStyle: { borderColor: "#FFFFFF", borderWidth: 2, borderRadius: 4 }, emphasis: { itemStyle: { shadowBlur: 6, shadowColor: "rgba(0,0,0,.2)" } } }]
      }, valueFormat);
    }
    if (kind === "sankey") {
      const sourceField = fieldOf(viz, "source"), targetField = fieldOf(viz, "target");
      const links = safeRows.flatMap((row) => {
        const value = num(row[yField]);
        const source = String(row[sourceField] ?? "");
        const target = String(row[targetField] ?? "");
        if (value === void 0 || !source || !target) return [];
        return [{ source, target, value }];
      });
      if (!links.length) return void 0;
      const names = [.../* @__PURE__ */ new Set([...links.map((link) => link.source), ...links.map((link) => link.target)])];
      return polish({
        tooltip: { trigger: "item", triggerOn: "mousemove" },
        series: [{ type: "sankey", left: 10, right: 58, top: 12, bottom: 14, nodeWidth: 14, nodeGap: 11, nodeAlign: "justify", emphasis: { focus: "adjacency" }, lineStyle: { color: "gradient", curveness: 0.5, opacity: 0.34 }, label: { color: "#374151", fontSize: 11 }, data: names.map((name) => ({ name })), links }]
      }, valueFormat);
    }
    if (kind === "treemap") {
      const data = safeRows.flatMap((row) => {
        const value = num(row[yField]);
        return value === void 0 ? [] : [{ name: String(row[xField] ?? ""), value }];
      });
      if (!data.length) return void 0;
      return polish({
        tooltip: { trigger: "item", formatter: (p) => `${p.name}<br/>${fmt(p.value, valueFormat)}` },
        series: [{ type: "treemap", roam: false, nodeClick: false, breadcrumb: { show: false }, upperLabel: { show: false }, itemStyle: { borderColor: "#FFFFFF", borderWidth: 2, gapWidth: 2, borderRadius: 5 }, label: { show: true, formatter: (p) => `${p.name}
${fmt(p.value, valueFormat)}`, fontSize: 12, color: "#FFFFFF", fontWeight: 600, lineHeight: 17 }, data }]
      }, valueFormat);
    }
    if (kind === "radar") {
      const scoreField = fieldOf(viz, "y");
      const seriesField = fieldOf(viz, "series");
      const dimensions = [...new Set(safeRows.map((row) => String(row[xField] ?? "")))];
      const groups = [...new Set(safeRows.map((row) => String(row[seriesField || "__single"] ?? "总计")))];
      if (!dimensions.length || !groups.length) return void 0;
      const max = Math.max(...safeRows.map((row) => num(row[scoreField]) ?? 0), 1);
      return polish({
        tooltip: { trigger: "item" },
        legend: seriesField ? { type: "scroll", bottom: 0, left: "center" } : { show: false },
        radar: { indicator: dimensions.map((name) => ({ name, max: Math.ceil(max * 1.1) })), radius: "62%", center: ["50%", seriesField ? "46%" : "52%"], axisName: { fontSize: 11, color: MUTED }, splitLine: { lineStyle: { color: LINE } }, splitArea: { areaStyle: { color: ["rgba(239,246,255,.45)", "rgba(255,255,255,.2)"] } }, axisLine: { lineStyle: { color: LINE } } },
        series: [{ type: "radar", data: groups.map((group) => ({ name: group, value: dimensions.map((dimension) => {
          const row = safeRows.find((candidate) => String(candidate[xField] ?? "") === dimension && String(candidate[seriesField || "__single"] ?? "总计") === group);
          return row ? num(row[scoreField]) ?? 0 : 0;
        }), areaStyle: { opacity: 0.12 } })) }]
      }, valueFormat);
    }
    if (kind === "map") {
      const geo = viz.geo && typeof viz.geo === "object" ? viz.geo : void 0;
      if (!geo) return void 0;
      const nameField = fieldOf(viz, "name") || xField;
      const valueField = fieldOf(viz, "value") || yField;
      const data = safeRows.flatMap((row) => {
        const value = num(row[valueField]);
        const name = String(row[nameField] ?? "");
        return value === void 0 || !name ? [] : [{ name, value }];
      });
      if (!data.length) return void 0;
      const values = data.map((slice) => slice.value);
      const mapName = fieldOf(viz, "mapName") || "dr-inline-map";
      return {
        geoConfig: { mapName, geo },
        option: polish({
          tooltip: { trigger: "item", formatter: (p) => `${p.name}<br/>${fmt(p.value, valueFormat)}` },
          visualMap: { min: Math.min(...values), max: Math.max(...values), calculable: true, orient: "horizontal", left: "center", bottom: 4, itemHeight: 84, textStyle: { color: MUTED, fontSize: 11 }, text: ["高", "低"], inRange: { color: ["#EFF6FF", "#93C5FD", "#2563EB"] } },
          series: [{ name: title || "分布", type: "map", map: mapName, roam: false, selectedMode: false, top: "4%", bottom: "20%", left: "8%", right: "8%", label: { show: true, fontSize: 11, color: "#1E3A8A" }, emphasis: { label: { show: true, color: INK }, itemStyle: { areaColor: "#BFDBFE" } }, itemStyle: { areaColor: "#EFF6FF", borderColor: "#FFFFFF", borderWidth: 1.5 }, data }]
        }, valueFormat)
      };
    }
    return void 0;
  }
  function renderECharts(element, viz, rows) {
    if (!element) return void 0;
    const echarts = window.echarts;
    if (!echarts || typeof echarts.init !== "function") {
      element.innerHTML = '<div class="dr-component-error">复杂图表运行时尚未加载（缺少 ECharts）。请用 drender-skill 的 compose 脚本合成页面。</div>';
      return void 0;
    }
    let built;
    try {
      built = buildEChartsOption(viz || {}, rows || []);
    } catch (error) {
      element.innerHTML = `<div class="dr-component-error">图表配置有误：${String(error && error.message ? error.message : error)}</div>`;
      return void 0;
    }
    if (!built) {
      element.innerHTML = '<div class="dr-view-empty">没有可绘制的数据</div>';
      return void 0;
    }
    const option = built.option || built;
    const geoConfig = built.geoConfig;
    const valueFormat = viz?.valueFormat || { style: "auto" };
    try {
      if (geoConfig) echarts.registerMap(geoConfig.mapName, geoConfig.geo);
      applyAxes(option, valueFormat);
      for (const visual of [option.visualMap].flat().filter(Boolean)) {
        if (visual && typeof visual === "object") visual.formatter = (value) => fmt(value, valueFormat);
      }
      const height = Math.max(200, Math.min(760, Number(viz.height) || 310));
      element.style.height = `${height}px`;
      const chart = echarts.init(element, null, { renderer: "canvas" });
      chart.setOption(option);
      element.__drChart = chart;
      element.dataset.engine = "echarts";
      instances.add(chart);
    } catch (error) {
      element.innerHTML = `<div class="dr-component-error">图表渲染失败：${String(error && error.message ? error.message : error)}</div>`;
    }
    return element.__drChart;
  }
  function refreshECharts() {
    for (const chart of instances) {
      try {
        if (chart && !chart.isDisposed?.()) chart.resize();
      } catch {
      }
    }
  }
  function disposeECharts(element) {
    const chart = element && element.__drChart;
    if (!chart) return;
    try {
      if (typeof chart.dispose === "function") chart.dispose();
      else if (typeof chart.destroy === "function") chart.destroy();
    } catch {
    }
    instances.delete(chart);
    try {
      delete element.__drChart;
    } catch {
      element.__drChart = void 0;
    }
  }
  var resizeTimer = 0;
  if (typeof window !== "undefined") {
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(refreshECharts, 80);
    }, { passive: true });
  }

  // drender-skill/src/runtime/charts.js
  var PALETTE = ["#2563EB", "#94A3B8", "#059669", "#D97706", "#7C3AED", "#DC2626", "#0891B2", "#DB2777"];
  var MUTED2 = "#6B7280";
  var FAINT2 = "#9CA3AF";
  var GRID = "#E5E7EB";
  var FONT2 = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif';
  var charts = /* @__PURE__ */ new Set();
  function toNumber(value) {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) return Number(value);
    return void 0;
  }
  function axisBase(axisFormat, grid) {
    return {
      title: false,
      line: false,
      tick: false,
      labelFill: FAINT2,
      labelOpacity: 1,
      labelFontSize: 11,
      labelFontFamily: FONT2,
      labelAutoHide: true,
      labelAutoRotate: false,
      labelFormatter: (value) => formatValue(value, axisFormat),
      ...grid ? { grid: true, gridStroke: GRID, gridLineDash: [3, 3], gridStrokeOpacity: 0.85 } : {}
    };
  }
  function buildChartSpec(viz, rows) {
    const type = String(viz.type || "line").toLowerCase();
    const rowsSafe = Array.isArray(rows) ? rows : [];
    const xField = viz.x || "x";
    const yField = viz.y || "y";
    const seriesField = typeof viz.series === "string" && viz.series ? viz.series : void 0;
    const seriesDefs = Array.isArray(viz.series) ? viz.series.map((entry) => typeof entry === "string" ? { field: entry, name: entry } : entry).filter((entry) => entry && entry.field) : void 0;
    const valueFormat = viz.valueFormat || { style: "auto" };
    const colors = Array.isArray(viz.colors) && viz.colors.length ? viz.colors : PALETTE;
    let colorMap = viz.seriesColors && typeof viz.seriesColors === "object" ? viz.seriesColors : void 0;
    let dashMap = viz.seriesDash && typeof viz.seriesDash === "object" ? viz.seriesDash : void 0;
    let widthMap = viz.seriesWidth && typeof viz.seriesWidth === "object" ? viz.seriesWidth : void 0;
    if (seriesDefs) {
      colorMap = {};
      seriesDefs.forEach((def, index) => {
        colorMap[def.name || def.field] = def.color || colors[index % colors.length];
      });
      if (seriesDefs.some((def) => Array.isArray(def.lineDash))) {
        dashMap = {};
        for (const def of seriesDefs) if (Array.isArray(def.lineDash)) dashMap[def.name || def.field] = def.lineDash;
      }
      if (seriesDefs.some((def) => def.lineWidth)) {
        widthMap = {};
        for (const def of seriesDefs) if (def.lineWidth) widthMap[def.name || def.field] = def.lineWidth;
      }
    }
    if (type === "pie" || type === "donut") {
      const data = rowsSafe.flatMap((row) => {
        const value = toNumber(row[yField]);
        return value === void 0 ? [] : [{ name: String(row[xField] ?? ""), value }];
      });
      if (!data.length) return void 0;
      const total = data.reduce((sum, item) => sum + item.value, 0);
      const pieColors = viz.colors && viz.colors.length ? viz.colors : ["#2563EB", "#60A5FA", "#059669", "#F59E0B", "#8B5CF6", "#EC4899", "#0891B2", "#94A3B8"];
      return {
        type: "interval",
        data,
        encode: { y: "value", color: "name" },
        transform: [{ type: "stackY" }],
        coordinate: { type: "theta", innerRadius: type === "donut" ? 0.62 : 0, outerRadius: 0.88 },
        scale: { color: { range: pieColors } },
        legend: {
          color: {
            position: "bottom",
            layout: { justifyContent: "center" },
            itemLabelFill: MUTED2,
            itemLabelFontSize: 12,
            itemLabelFontFamily: FONT2,
            itemMarkerSize: 8
          }
        },
        labels: data.length <= 8 ? [{
          position: "outside",
          fontSize: 11,
          fill: MUTED2,
          fontFamily: FONT2,
          text: (datum) => `${datum.name} ${total ? (Number(datum.value) / total * 100).toFixed(1) : "0.0"}%`
        }] : [],
        style: { stroke: "#FFFFFF", lineWidth: 2, radius: 4 },
        tooltip: {
          title: (datum) => String(datum.name ?? ""),
          items: [{ field: "value", name: viz.yLabel || "数值", valueFormatter: (value) => formatValue(value, valueFormat) }]
        },
        animate: false
      };
    }
    const flat = rowsSafe.flatMap((row) => {
      const rawX = row[xField];
      if (rawX === null || rawX === void 0 || rawX === "") return [];
      if (seriesDefs) {
        return seriesDefs.flatMap((def) => {
          const y2 = toNumber(row[def.field]);
          return y2 === void 0 ? [] : [{ x: String(rawX), y: y2, series: String(def.name || def.field) }];
        });
      }
      const y = toNumber(row[yField]);
      if (y === void 0) return [];
      const point = { x: String(rawX), y };
      if (seriesField) point.series = String(row[seriesField] ?? "总计");
      return [point];
    });
    if (!flat.length) return void 0;
    const seriesNames = [...new Set(flat.map((point) => String(point.series ?? "")))];
    const multiple = (Boolean(seriesField) || Boolean(seriesDefs)) && seriesNames.length > 1;
    const hasSeries = Boolean(seriesField) || Boolean(seriesDefs);
    const seriesColor = viz.color || colors[0];
    const mark = type === "scatter" ? "point" : type === "area" ? "area" : type === "column" || type === "bar" ? "interval" : "line";
    let style = {};
    if (mark === "interval") {
      style = { radiusTopLeft: 4, radiusTopRight: 4, maxWidth: 38, ...hasSeries ? {} : { fill: seriesColor } };
      if (type === "bar") style = { radiusTopRight: 5, radiusBottomRight: 5, radiusTopLeft: 0, radiusBottomLeft: 0, maxWidth: 28, ...hasSeries ? {} : { fill: seriesColor } };
    } else if (mark === "area") {
      style = { fillOpacity: 0.16, lineWidth: 2, ...hasSeries ? {} : { fill: seriesColor, stroke: seriesColor } };
    } else if (mark === "point") {
      style = { r: 4, fillOpacity: 0.82, ...hasSeries ? {} : { fill: seriesColor, stroke: "#FFFFFF", lineWidth: 1 } };
    } else {
      style = { lineWidth: 2.2, ...hasSeries ? {} : { stroke: seriesColor } };
      if (viz.curve === "smooth") style = { ...style, shapeField: "smooth" };
      if (typeof viz.lineDash === "string") style = { ...style, lineDash: viz.lineDash === "dashed" ? [5, 4] : viz.lineDash === "dotted" ? [2, 3] : void 0 };
    }
    if (mark === "line" || mark === "area") {
      const seriesOf = (datum) => Array.isArray(datum) ? datum[0]?.series : datum?.series;
      const fallbackDash = viz.lineDash === "dashed" ? [5, 4] : viz.lineDash === "dotted" ? [2, 3] : void 0;
      if (hasSeries && dashMap) {
        style = { ...style, lineDash: (datum) => dashMap[seriesOf(datum)] ?? fallbackDash };
      }
      if (hasSeries && widthMap) {
        style = { ...style, lineWidth: (datum) => widthMap[seriesOf(datum)] || 2.2 };
      }
      if (viz.point === false && mark === "line") style = { ...style, point: false };
    }
    const spec = {
      type: mark,
      data: flat,
      encode: { x: "x", y: "y", ...hasSeries ? { color: "series" } : {} },
      ...mark === "interval" && multiple ? { transform: [{ type: "dodgeX" }] } : {},
      ...type === "bar" ? { coordinate: { transform: [{ type: "transpose" }] } } : {},
      scale: {
        y: { nice: true, ...Array.isArray(viz.yDomain) ? { domain: viz.yDomain } : {} },
        ...hasSeries ? {
          color: {
            ...colorMap ? { domain: Object.keys(colorMap), range: Object.values(colorMap) } : { range: colors }
          }
        } : {}
      },
      axis: {
        x: {
          ...axisBase(viz.xFormat || { style: "text" }, false),
          ...viz.xTitle ? { title: viz.xTitle, titleFill: FAINT2, titleFontSize: 11, titleFontWeight: 400 } : {}
        },
        y: {
          ...axisBase(viz.yFormat || valueFormat, true),
          ...viz.yTitle ? { title: viz.yTitle, titleFill: FAINT2, titleFontSize: 11, titleFontWeight: 400 } : {}
        }
      },
      legend: hasSeries ? {
        color: {
          position: "top",
          layout: { justifyContent: "flex-start" },
          itemLabelFill: MUTED2,
          itemLabelFontSize: 12,
          itemLabelFontFamily: FONT2,
          itemMarkerSize: 8
        }
      } : false,
      style,
      tooltip: {
        title: (datum) => String(datum.x ?? ""),
        items: [{ channel: "y", name: viz.tooltipName || viz.yLabel || "数值", valueFormatter: (value) => formatValue(value, valueFormat) }]
      },
      animate: false
    };
    return spec;
  }
  function renderChart(element, viz, rows) {
    if (!element || element.__drChart) return element && element.__drChart;
    const requestedType = String(viz && viz.type || "line").toLowerCase();
    if (ECHARTS_KINDS.has(requestedType)) return renderECharts(element, viz || {}, rows || []);
    const library = window.G2;
    if (!library || typeof library.Chart !== "function") {
      element.innerHTML = '<div class="dr-component-error">图表运行时尚未加载（缺少 AntV G2）。请用 drender-skill 的 compose 脚本合成页面。</div>';
      return void 0;
    }
    let spec;
    try {
      spec = buildChartSpec(viz || {}, rows || []);
    } catch (error) {
      element.innerHTML = `<div class="dr-component-error">图表配置有误：${String(error && error.message ? error.message : error)}</div>`;
      return void 0;
    }
    if (!spec) {
      element.innerHTML = '<div class="dr-view-empty">没有可绘制的数据</div>';
      return void 0;
    }
    const height = Math.max(180, Math.min(720, Number(viz.height) || (spec.coordinate ? 300 : 300)));
    element.style.height = `${height}px`;
    try {
      const chart = new library.Chart({ container: element, autoFit: true });
      chart.options(spec);
      const rendering = chart.render();
      if (rendering && typeof rendering.catch === "function") {
        rendering.catch((error) => {
          element.innerHTML = `<div class="dr-component-error">图表渲染失败：${String(error && error.message ? error.message : error)}</div>`;
        });
      }
      element.__drChart = chart;
      charts.add(chart);
    } catch (error) {
      element.innerHTML = `<div class="dr-component-error">图表渲染失败：${String(error && error.message ? error.message : error)}</div>`;
      return void 0;
    }
    return element.__drChart;
  }
  function disposeChart(element) {
    if (!element || !element.__drChart) return;
    if (element.dataset.engine === "echarts") {
      disposeECharts(element);
      return;
    }
    const chart = element.__drChart;
    try {
      if (typeof chart.destroy === "function") chart.destroy();
    } catch {
    }
    charts.delete(chart);
    try {
      delete element.__drChart;
    } catch {
      element.__drChart = void 0;
    }
  }
  var resizeTimer2 = 0;
  if (typeof window !== "undefined") {
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer2);
      resizeTimer2 = setTimeout(() => {
        for (const chart of charts) {
          try {
            if (chart && typeof chart.forceFit === "function") chart.forceFit();
          } catch {
          }
        }
      }, 80);
    }, { passive: true });
  }
  function refreshCharts() {
    for (const chart of charts) {
      try {
        if (chart && typeof chart.forceFit === "function") chart.forceFit();
      } catch {
      }
    }
    refreshECharts();
  }

  // drender-skill/src/runtime/table.js
  function inferColumns(rows) {
    const first = rows.find((row) => row && typeof row === "object") || {};
    return Object.keys(first).map((key) => {
      const sample = rows.find((row) => row && row[key] !== null && row[key] !== void 0)?.[key];
      return {
        key,
        label: key,
        format: typeof sample === "number" ? { style: "auto" } : { style: "text" }
      };
    });
  }
  function compareValues(a, b) {
    if (a === b) return 0;
    if (a === null || a === void 0 || a === "") return 1;
    if (b === null || b === void 0 || b === "") return -1;
    if (typeof a === "number" && typeof b === "number") return a - b;
    const na = Number(a);
    const nb = Number(b);
    if (Number.isFinite(na) && Number.isFinite(nb) && String(a).trim() !== "" && String(b).trim() !== "") return na - nb;
    return String(a).localeCompare(String(b), "zh-CN");
  }
  function mountTable(container, options) {
    const rows = Array.isArray(options.rows) ? options.rows.filter((row) => row && typeof row === "object") : [];
    const columns = Array.isArray(options.columns) && options.columns.length ? options.columns : inferColumns(rows);
    const interactive = options.interactive !== false;
    container.innerHTML = "";
    if (!rows.length) {
      const empty2 = document.createElement("div");
      empty2.className = "dr-view-empty";
      empty2.textContent = "该数据集没有可展示的行。";
      container.appendChild(empty2);
      return;
    }
    const wrap = document.createElement("div");
    wrap.className = "dr-table-wrap";
    if (options.maxHeight) wrap.style.maxHeight = `${Number(options.maxHeight)}px`;
    const table = document.createElement("table");
    table.className = "dr-data-table";
    if (options.caption) {
      const caption = document.createElement("caption");
      caption.className = "dr-sr-only";
      caption.textContent = options.caption;
      table.appendChild(caption);
    }
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    const preferredSort = options.defaultSort && typeof options.defaultSort === "object" ? options.defaultSort : void 0;
    const preferredField = preferredSort?.field || preferredSort?.key;
    let sortState = preferredField && columns.some((column) => column.key === preferredField) ? { key: preferredField, direction: preferredSort.direction === "asc" || preferredSort.dir === "asc" ? "asc" : "desc" } : { key: null, direction: null };
    let displayRows = rows.slice();
    const renderBody = () => {
      if (sortState.key) {
        const column = columns.find((candidate) => candidate.key === sortState.key);
        if (column) {
          const factor = sortState.direction === "desc" ? -1 : 1;
          displayRows = rows.slice().sort((a, b) => compareValues(a[column.key], b[column.key]) * factor);
        }
      } else {
        displayRows = rows.slice();
      }
      const tbody = document.createElement("tbody");
      const fragment = document.createDocumentFragment();
      for (const row of displayRows) {
        const tr = document.createElement("tr");
        for (const column of columns) {
          const value = row[column.key];
          const td = document.createElement("td");
          const numeric = typeof value === "number" || column.format && ["percent", "percentage-points", "currency", "compact", "fixed", "integer"].includes(typeof column.format === "string" ? column.format : column.format.style);
          const isNumericFormat = column.format && typeof column.format === "object" ? ["percent", "percentage-points", "currency", "compact", "fixed", "integer"].includes(column.format.style) : ["percent", "percentage-points", "currency", "compact", "fixed", "integer"].includes(column.format);
          const align = column.align || (numeric || isNumericFormat ? "right" : "left");
          td.className = `dr-cell dr-align-${align}${value === null || value === void 0 ? " dr-cell-empty" : ""}`;
          if (column.badges && Object.prototype.hasOwnProperty.call(column.badges, String(value))) {
            const tone = column.badges[String(value)];
            td.innerHTML = `<span class="dr-badge dr-badge-${escapeHtml(tone)}"><span class="dr-badge-dot"></span>${escapeHtml(value)}</span>`;
          } else if (value === null || value === void 0 || value === "") {
            td.textContent = EMPTY;
          } else if (column.format) {
            td.textContent = formatValue(value, column.format);
          } else {
            td.textContent = String(value);
          }
          if (column.width) td.style.minWidth = `${Number(column.width)}px`;
          tr.appendChild(td);
        }
        fragment.appendChild(tr);
      }
      tbody.appendChild(fragment);
      const oldBody = table.querySelector("tbody");
      if (oldBody) oldBody.replaceWith(tbody);
      else table.appendChild(tbody);
    };
    for (const column of columns) {
      const th = document.createElement("th");
      th.scope = "col";
      const isNumeric = column.format && (typeof column.format === "string" ? ["percent", "percentage-points", "currency", "compact", "fixed", "integer"].includes(column.format) : ["percent", "percentage-points", "currency", "compact", "fixed", "integer"].includes(column.format.style));
      const align = column.align || (isNumeric ? "right" : "left");
      th.className = `dr-th dr-align-${align}`;
      if (interactive) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "dr-sort-btn";
        button.innerHTML = `<span>${escapeHtml(column.label ?? column.key)}</span><span class="dr-sort-icon" aria-hidden="true"></span>`;
        button.addEventListener("click", () => {
          const order = ["asc", "desc", null];
          const current = sortState.key === column.key ? sortState.direction : null;
          const next = order[(order.indexOf(current) + 1) % order.length];
          sortState = next ? { key: column.key, direction: next } : { key: null, direction: null };
          thead.querySelectorAll("th").forEach((cell) => cell.removeAttribute("aria-sort"));
          if (next) th.setAttribute("aria-sort", next === "asc" ? "ascending" : "descending");
          button.dataset.direction = next || "";
          renderBody();
        });
        if (sortState.key === column.key) {
          th.setAttribute("aria-sort", sortState.direction === "asc" ? "ascending" : "descending");
          button.dataset.direction = sortState.direction;
        }
        th.appendChild(button);
      } else {
        th.textContent = column.label ?? column.key;
      }
      headRow.appendChild(th);
    }
    thead.appendChild(headRow);
    table.appendChild(thead);
    renderBody();
    wrap.appendChild(table);
    container.appendChild(wrap);
  }

  // drender-skill/src/runtime/triage.js
  var TONE = {
    root: { badge: "", rail: "#2563EB" },
    active: { badge: "命中下钻", rail: "#2563EB" },
    lead: { badge: "聚焦根因", rail: "#10B981" },
    pruned: { badge: "已剪枝", rail: "#CBD5E1" },
    rootcause: { badge: "已锁定", rail: "#059669" }
  };
  var instanceCounter = 0;
  var fmt2 = (value) => String(Number(Number(value).toFixed(2)));
  function normalizeTree(spec) {
    let counter = 0;
    const visit = (raw) => {
      const source = raw && typeof raw === "object" ? raw : {};
      const node = { ...source };
      node.id = String(node.id ?? `triage-node-${++counter}`);
      node.status = node.status ?? "active";
      node.children = Array.isArray(node.children) ? node.children.map(visit) : [];
      return node;
    };
    return visit(spec.root || { label: spec.title || "排查图", status: "active", children: [] });
  }
  function toneOf(node, kind) {
    if (kind === "root") return "root";
    if (node.status === "pruned") return "pruned";
    if (node.status === "root-cause") return "rootcause";
    if (kind === "internal" && node.children.some((child) => child.status === "root-cause")) return "lead";
    return "active";
  }
  function nodeProcess(node) {
    return String(node.process ?? node.summary ?? node.core ?? node.delta ?? "");
  }
  function nodeConclusion(node) {
    return String(node.conclusion ?? node.verdict ?? "");
  }
  function nodeViewKey(node) {
    if (node.view !== void 0) return String(node.view ?? "");
    return String(node.id ?? "");
  }
  function collectRows(root) {
    let index = 0;
    const rows = [];
    const walk = (node, depth, parent) => {
      const kind = depth === 0 ? "root" : node.children.length ? "internal" : "leaf";
      const tone = toneOf(node, kind);
      const row = {
        id: node.id,
        index: index++,
        node,
        kind,
        depth,
        parent,
        tone,
        label: String(node.label ?? ""),
        children: []
      };
      rows.push(row);
      if (parent) parent.children.push(row);
      for (const child of node.children) walk(child, depth + 1, row);
      return row;
    };
    const rootRow = walk(root, 0, null);
    return { rows, rootRow };
  }
  function badgeText(row) {
    if (row.kind === "root") return "";
    const custom = row.node.badge;
    if (custom !== void 0) return String(custom ?? "");
    return TONE[row.tone]?.badge || "";
  }
  function statusLabel(row) {
    if (row.kind === "root") return "现象节点";
    return badgeText(row) || TONE[row.tone]?.badge || row.node.status || "active";
  }
  function mountTriage(root, rawSpec, options = {}) {
    if (!root) return void 0;
    const spec = rawSpec || {};
    instanceCounter += 1;
    const uid = instanceCounter;
    const selectable = spec.selectable !== false && spec.interactive !== false;
    const templates = options && options.templates instanceof Map ? options.templates : /* @__PURE__ */ new Map();
    if (!root.classList.contains("dr-triage")) root.classList.add("dr-triage");
    const titleId = `dr-triage-title-${uid}`;
    root.setAttribute("aria-labelledby", titleId);
    const rootNode = normalizeTree(spec);
    const { rows, rootRow } = collectRows(rootNode);
    const byId = new Map(rows.map((row) => [row.id, row]));
    let selectedId = null;
    let destroyed = false;
    let resizeObserver;
    let railFrame = 0;
    const listeners = new AbortController();
    const title = String(spec.title || "数据排查图");
    const subtitle = spec.subtitle ? String(spec.subtitle) : "";
    const legend = spec.legend === false ? "" : `<ul class="dr-triage-legend" aria-label="图例">
      <li class="dr-triage-legend-active"><span class="dr-legend-dot" aria-hidden="true"></span>命中下钻</li>
      <li class="dr-triage-legend-pruned"><span class="dr-legend-dot" aria-hidden="true"></span>已剪枝</li>
      <li class="dr-triage-legend-root"><span class="dr-legend-dot" aria-hidden="true"></span>根因锁定</li>
    </ul>`;
    const defaultHint = "点击任意节点查看它的详细排查过程与结论；选中只移动高亮，不改变节点状态。";
    const renderBadge = (row) => {
      const badge = badgeText(row);
      return badge ? `<span class="dr-flow-badge">${escapeHtml(badge)}</span>` : "";
    };
    const renderNodeInner = (row) => {
      const process = nodeProcess(row.node);
      const conclusion = nodeConclusion(row.node);
      if (row.kind === "root") {
        const tag = row.node.tag === void 0 ? "现象" : String(row.node.tag ?? "");
        const titleRow2 = `<span class="dr-flow-row"><span class="dr-flow-title">${tag ? `<span class="dr-flow-tag">${escapeHtml(tag)}</span>` : ""}${escapeHtml(row.label)}</span></span>`;
        return `${titleRow2}${process ? `<span class="dr-flow-summary">${escapeHtml(process)}</span>` : ""}`;
      }
      const titleRow = `<span class="dr-flow-row"><span class="dr-flow-title">${escapeHtml(row.label)}</span>${renderBadge(row)}</span>`;
      return `${titleRow}
      <span class="dr-flow-process"><span class="dr-flow-key">过程：</span>${escapeHtml(process)}</span>
      <span class="dr-flow-conclusion"><span class="dr-flow-key">结论：</span>${escapeHtml(conclusion)}</span>`;
    };
    const renderNode2 = (row, selected) => {
      const attrs = [
        `class="dr-flow-node dr-flow-node--${row.tone}${selected ? " is-selected" : ""}"`,
        `data-dr-node-id="${escapeHtml(row.id)}"`,
        `data-tone="${row.tone}"`
      ];
      if (row.kind === "root") attrs.push("data-dr-root-node");
      if (selectable) attrs.push('type="button"', `aria-pressed="${selected ? "true" : "false"}"`);
      else attrs.push('aria-disabled="true"');
      const tag = selectable ? "button" : "div";
      return `<${tag} ${attrs.join(" ")}>${renderNodeInner(row)}</${tag}>`;
    };
    const renderBranch2 = (row) => {
      const kids = row.children.length ? `<div class="dr-flow-children">${row.children.map((child) => `<div class="dr-flow-item" data-dr-flow-item="${escapeHtml(child.id)}">${renderBranch2(child)}</div>`).join("")}</div>` : "";
      return `<div class="dr-flow-branch" data-dr-branch="${escapeHtml(row.id)}">${renderNode2(row, false)}${kids}</div>`;
    };
    const initialHint = String(spec.selectionHint ?? defaultHint);
    root.innerHTML = `<header class="dr-triage-head">
      <div class="dr-triage-heading">
        <h3 class="dr-triage-title" id="${titleId}">${escapeHtml(title)}</h3>
        ${subtitle ? `<p class="dr-triage-sub">${escapeHtml(subtitle)}</p>` : ""}
      </div>
      ${legend}
    </header>
    <div class="dr-triage-body">
      <div class="dr-triage-main">
        <div class="dr-triage-flow-wrap">
          <div class="dr-flow-canvas" data-dr-flow-canvas role="group" aria-label="${escapeHtml(title)}的缩进推理流程">
            <svg class="dr-flow-lines" aria-hidden="true" focusable="false"></svg>
            <div class="dr-flow-tree" data-dr-flow-tree>${renderBranch2(rootRow)}</div>
          </div>
        </div>
        <div class="dr-triage-foot">
          <p class="dr-triage-selection" data-dr-triage-selection>${escapeHtml(initialHint)}</p>
          ${spec.caption ? `<p class="dr-triage-caption">${escapeHtml(spec.caption)}</p>` : ""}
        </div>
      </div>
      <section class="dr-triage-detail" data-dr-triage-detail aria-label="所选节点的详细排查过程与结论"></section>
    </div>
    <pre class="dr-sr-only" data-dr-triage-summary></pre>
    <div class="dr-sr-only" role="status" aria-live="polite" data-dr-triage-live></div>`;
    const flowCanvas = root.querySelector("[data-dr-flow-canvas]");
    const linesSvg = root.querySelector(".dr-flow-lines");
    const selectionNode = root.querySelector("[data-dr-triage-selection]");
    const detailNode = root.querySelector("[data-dr-triage-detail]");
    const summaryNode = root.querySelector("[data-dr-triage-summary]");
    const liveNode = root.querySelector("[data-dr-triage-live]");
    const buttons = Array.from(root.querySelectorAll("[data-dr-node-id]"));
    const buttonById = new Map(buttons.map((button) => [button.dataset.drNodeId, button]));
    const branches = new Map(Array.from(root.querySelectorAll("[data-dr-branch]")).map((branch) => [branch.dataset.drBranch, branch]));
    const drawRails = () => {
      if (destroyed || !flowCanvas || !linesSvg || !flowCanvas.isConnected) return;
      const canvasRect = flowCanvas.getBoundingClientRect();
      if (!canvasRect.width) return;
      const paths = [];
      for (const row of rows) {
        if (!row.children.length) continue;
        const button = buttonById.get(row.id);
        if (!button) continue;
        const pRect = button.getBoundingClientRect();
        let previousElbow = pRect.bottom;
        for (const child of row.children) {
          const childButton = buttonById.get(child.id);
          if (!childButton) continue;
          const cRect = childButton.getBoundingClientRect();
          const step = cRect.left - pRect.left;
          const spineOffset = Math.max(6, Math.min(20, step * 0.4));
          const spineX = pRect.left - canvasRect.left + spineOffset;
          const elbowGlobal = cRect.top + Math.min(30, cRect.height * 0.5);
          const startY = previousElbow - canvasRect.top;
          const endY = elbowGlobal - canvasRect.top;
          const childLeft = cRect.left - canvasRect.left;
          const bend = Math.min(8, Math.max(3, (childLeft - spineX) * 0.36));
          const tone = TONE[child.tone] || TONE.active;
          if (endY > startY + 0.5) {
            const d = `M ${fmt2(spineX)} ${fmt2(startY)} L ${fmt2(spineX)} ${fmt2(endY - bend)} Q ${fmt2(spineX)} ${fmt2(endY)} ${fmt2(spineX + bend)} ${fmt2(endY)} L ${fmt2(childLeft)} ${fmt2(endY)}`;
            paths.push(`<path d="${d}" fill="none" stroke="${tone.rail}" stroke-width="${child.tone === "pruned" ? 1.5 : 2}" stroke-linecap="round" stroke-linejoin="round" opacity="${child.tone === "pruned" ? 0.82 : 1}"/>`);
          } else {
            paths.push(`<path d="M ${fmt2(spineX)} ${fmt2(endY)} L ${fmt2(childLeft)} ${fmt2(endY)}" fill="none" stroke="${tone.rail}" stroke-width="${child.tone === "pruned" ? 1.5 : 1.8}" stroke-linecap="round" opacity="${child.tone === "pruned" ? 0.82 : 0.9}"/>`);
          }
          previousElbow = elbowGlobal;
        }
      }
      const w = flowCanvas.offsetWidth;
      const h = flowCanvas.offsetHeight;
      linesSvg.setAttribute("width", w);
      linesSvg.setAttribute("height", h);
      linesSvg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      linesSvg.innerHTML = paths.join("");
    };
    const scheduleRails = () => {
      if (destroyed || railFrame) return;
      railFrame = requestAnimationFrame(() => {
        railFrame = 0;
        try {
          drawRails();
        } catch {
        }
      });
    };
    const emptyDetailMarkup = () => `<div class="dr-triage-detail-empty">
      <div class="dr-triage-detail-mark" aria-hidden="true">
        <svg viewBox="0 0 180 54" width="180" height="54" fill="none">
          <rect x="1" y="3" width="178" height="48" rx="11" fill="#F8FAFC" stroke="#E2E8F0"/>
          <rect x="13" y="12" width="46" height="30" rx="6" fill="#EFF6FF" stroke="#BFDBFE"/>
          <path d="M21 33 L29 26 L37 30 L49 19" stroke="#60A5FA" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="49" cy="19" r="2.6" fill="#3B82F6"/>
          <rect x="70" y="15" width="38" height="6" rx="3" fill="#CBD5E1"/>
          <rect x="70" y="26" width="58" height="4.5" rx="2.25" fill="#E2E8F0"/>
          <rect x="70" y="35" width="32" height="4.5" rx="2.25" fill="#E2E8F0"/>
          <rect x="143" y="15" width="24" height="8" rx="4" fill="#DBEAFE"/>
          <rect x="143" y="28" width="24" height="8" rx="4" fill="#D1FAE5"/>
        </svg>
      </div>
      <p class="dr-triage-detail-lead">点击任意节点，查看该节点的详细排查过程</p>
      <p class="dr-triage-detail-desc">每个节点都可以配置独立的详情内容：SQL 证据卡、数据明细、图表、指标卡或任意 HTML。选中后，这里会展示对应的过程、证据与结论。</p>
      <ul class="dr-triage-detail-hints" aria-label="详情区可放入的内容">
        <li>SQL 证据卡</li><li>数据明细</li><li>图表</li><li>自定义 HTML</li>
      </ul>
    </div>`;
    const writeDetail = () => {
      if (!detailNode) return;
      const row = selectedId !== null ? byId.get(selectedId) : null;
      if (!row) {
        detailNode.innerHTML = emptyDetailMarkup();
        return;
      }
      const tone = row.tone;
      const badge = badgeText(row);
      const viewKey = nodeViewKey(row.node);
      const source = viewKey ? templates.get(viewKey) : null;
      detailNode.innerHTML = `<div class="dr-triage-detail-head">
        <div class="dr-triage-detail-heading">
          <div class="dr-triage-detail-kicker"><span class="dr-kicker-mark" aria-hidden="true"></span>排查过程 · 详细证据</div>
          <h4 class="dr-triage-detail-title">${escapeHtml(row.label)}</h4>
        </div>
        <div class="dr-triage-detail-meta">
          <span class="dr-flow-badge dr-flow-badge--${tone}">${escapeHtml(badge || statusLabel(row))}</span>
        </div>
      </div>
      <div class="dr-triage-detail-body" data-dr-triage-detail-body></div>
      <div class="dr-triage-conclusion dr-triage-conclusion--${tone}" data-dr-triage-conclusion="${escapeHtml(tone)}">
        <div class="dr-conclusion-label">结论</div>
        <p class="dr-conclusion-text">${escapeHtml(nodeConclusion(row.node) || "—")}</p>
      </div>`;
      const body = detailNode.querySelector("[data-dr-triage-detail-body]");
      if (!body) return;
      if (source) {
        body.dataset.drTriageView = viewKey;
        body.appendChild(source.cloneNode(true));
      } else {
        body.classList.add("is-missing");
        body.innerHTML = `<div class="dr-triage-detail-missing">
          <p class="dr-triage-detail-missing-title">该节点暂未配置详细排查内容</p>
          <p>在 <code>&lt;dr-triage&gt;</code> 内加入 <code>&lt;template data-dr-triage-view="${escapeHtml(viewKey || "节点id")}"&gt;…&lt;/template&gt;</code>，即可在该节点被选中时展示自定义的 SQL、数据、图表或任意 HTML${viewKey ? "" : "（当前节点没有 id，建议显式填写）"}。</p>
        </div>`;
      }
    };
    const srSummary = () => {
      const lines = rows.map((row2) => {
        const indent = "　".repeat(row2.depth);
        const selected = row2.id === selectedId ? "【当前选中】" : "";
        const parts = [];
        if (nodeProcess(row2.node)) parts.push(`过程：${nodeProcess(row2.node)}`);
        if (nodeConclusion(row2.node)) parts.push(`结论：${nodeConclusion(row2.node)}`);
        return `${indent}- ${selected}${row2.label}（${statusLabel(row2)}）。${parts.join("；")}`;
      });
      const row = selectedId !== null ? byId.get(selectedId) : null;
      let extra = "";
      if (row) {
        const viewKey = nodeViewKey(row.node);
        if (viewKey && templates.has(viewKey)) extra = `

当前选中节点已在下方内容框展示自定义详细证据，节点结论：${nodeConclusion(row.node)}`;
      }
      return `数据排查图文字版（只读，状态来自数据快照）：
${lines.join("\n")}${extra}`;
    };
    const syncSelection = () => {
      for (const button of buttons) {
        const selected = button.dataset.drNodeId === selectedId;
        button.classList.toggle("is-selected", selected);
        if (selectable) button.setAttribute("aria-pressed", selected ? "true" : "false");
      }
      const row = selectedId !== null ? byId.get(selectedId) : null;
      if (selectionNode) {
        selectionNode.textContent = row ? `已选中：${row.label}（${statusLabel(row)}）` : initialHint;
        selectionNode.classList.toggle("is-placeholder", !row);
      }
      if (summaryNode) summaryNode.textContent = srSummary();
      writeDetail();
    };
    const select = async (id) => {
      if (!selectable || destroyed) return;
      const key = String(id);
      const row = byId.get(key);
      if (!row || selectedId === key) return;
      selectedId = key;
      if (liveNode) liveNode.textContent = `已选中：${row.label}（${statusLabel(row)}）`;
      syncSelection();
      scheduleRails();
      root.dispatchEvent(new CustomEvent("dr-triage-select", {
        bubbles: true,
        detail: { id: row.id, label: row.label, status: row.node.status, tone: row.tone, kind: row.kind, node: row.node }
      }));
    };
    const clearSelection = async () => {
      if (destroyed || selectedId === null) return;
      const previous = selectedId;
      selectedId = null;
      if (liveNode) liveNode.textContent = "已取消选择";
      syncSelection();
      scheduleRails();
      root.dispatchEvent(new CustomEvent("dr-triage-select", {
        bubbles: true,
        detail: { id: null, previousId: previous }
      }));
    };
    flowCanvas?.addEventListener("click", (event) => {
      if (!selectable) return;
      const button = event.target?.closest?.(".dr-flow-node");
      if (button && flowCanvas.contains(button)) {
        const id = button.dataset.drNodeId;
        if (id) select(id);
        return;
      }
      if (!event.target?.closest?.(".dr-flow-node") && selectedId !== null) clearSelection();
    }, { signal: listeners.signal });
    flowCanvas?.addEventListener("keydown", (event) => {
      if (!selectable) return;
      const target = event.target?.closest?.(".dr-flow-node");
      if (!target) return;
      const index = buttons.indexOf(target);
      if (index < 0) return;
      let next = -1;
      if (event.key === "ArrowDown") next = Math.min(buttons.length - 1, index + 1);
      else if (event.key === "ArrowUp") next = Math.max(0, index - 1);
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = buttons.length - 1;
      if (next >= 0 && next !== index) {
        event.preventDefault();
        buttons[next].focus();
      }
    }, { signal: listeners.signal });
    root.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && selectedId !== null) {
        event.preventDefault();
        clearSelection();
      }
    }, { signal: listeners.signal });
    window.addEventListener("resize", scheduleRails, { passive: true, signal: listeners.signal });
    if (typeof ResizeObserver !== "undefined" && flowCanvas) {
      resizeObserver = new ResizeObserver(scheduleRails);
      resizeObserver.observe(flowCanvas);
    }
    const controller = {
      get rows() {
        return rows;
      },
      get state() {
        return { selectedId };
      },
      select,
      clearSelection,
      destroy() {
        if (destroyed) return;
        destroyed = true;
        listeners.abort();
        try {
          resizeObserver?.disconnect();
        } catch {
        }
        if (railFrame) cancelAnimationFrame(railFrame);
      }
    };
    root.__drTriage = controller;
    syncSelection();
    scheduleRails();
    try {
      if (document.fonts?.ready) {
        document.fonts.ready.then(() => {
          if (!destroyed) scheduleRails();
        }).catch(() => {
        });
      }
    } catch {
    }
    return controller;
  }

  // drender-skill/src/runtime/testmap.js
  var PALETTE2 = ["blue", "teal", "amber", "rose", "violet", "cyan", "emerald", "orange"];
  var TONES = {
    blue: { rail: "#3b82f6", accent: "#2563eb" },
    teal: { rail: "#14b8a6", accent: "#0d9488" },
    amber: { rail: "#f59e0b", accent: "#d97706" },
    rose: { rail: "#fb7185", accent: "#e11d48" },
    violet: { rail: "#8b5cf6", accent: "#7c3aed" },
    cyan: { rail: "#0ea5e9", accent: "#0284c7" },
    emerald: { rail: "#10b981", accent: "#059669" },
    orange: { rail: "#fb923c", accent: "#ea580c" }
  };
  var RESULTS = {
    pass: "通过",
    fail: "未通过",
    pending: "待执行",
    blocked: "阻塞"
  };
  var RESULT_ICONS = {
    pass: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="currentColor"/><path d="M4.7 8.2l2.1 2.1 4.5-4.7" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    fail: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="currentColor"/><path d="M5.5 5.5l5 5M10.5 5.5l-5 5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>',
    pending: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="currentColor"/><path d="M8 4.4V8l2.3 1.5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    blocked: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="currentColor"/><path d="M5 8h6" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/></svg>'
  };
  var PRIORITY_PATTERN = /^P[0-3]$/;
  var mapCounter = 0;
  var fmt3 = (value) => String(Number(Number(value).toFixed(2)));
  function subtreeWeight(node) {
    return 1 + node.children.reduce((total, child) => total + subtreeWeight(child), 0);
  }
  function normalizeTree2(spec) {
    const rawRoot = spec && typeof spec.root === "object" && !Array.isArray(spec.root) ? spec.root : null;
    if (!rawRoot) return { error: "缺少 root 中心主题配置。" };
    if (typeof rawRoot.label !== "string" || !rawRoot.label.trim()) return { error: "root.label 必须是非空字符串。" };
    let autoId = 0;
    const seen = /* @__PURE__ */ new Set();
    const visit = (raw, depth, parentId, inherited) => {
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("每个节点都必须是对象。");
      if (typeof raw.label !== "string" || !raw.label.trim()) throw new Error(`第 ${autoId + 1} 个节点缺少 label。`);
      let id;
      if (raw.id === void 0 || raw.id === null) {
        do {
          id = `topic-${++autoId}`;
        } while (seen.has(id));
      } else {
        id = String(raw.id);
      }
      if (!id.trim()) throw new Error("节点 id 不能为空。");
      if (seen.has(id)) throw new Error(`节点 id 重复："${id}"。`);
      seen.add(id);
      const children = raw.children === void 0 ? [] : raw.children;
      if (!Array.isArray(children)) throw new Error(`节点 ${id} 的 children 必须是数组。`);
      if (depth > 0) {
        if (typeof raw.code !== "string" || !raw.code.trim()) throw new Error(`节点 ${id} 缺少 code（用例编号）。`);
        if (typeof raw.expected !== "string" || !raw.expected.trim()) throw new Error(`节点 ${id} 缺少 expected（预期断言）。`);
        if (typeof raw.priority !== "string" || !PRIORITY_PATTERN.test(raw.priority)) throw new Error(`节点 ${id} 的 priority 必须是 P0、P1、P2 或 P3。`);
        if (raw.result !== void 0 && !Object.prototype.hasOwnProperty.call(RESULTS, raw.result)) throw new Error(`节点 ${id} 的 result 不支持 "${raw.result}"。`);
      }
      return {
        id,
        raw,
        label: raw.label,
        depth,
        parentId,
        tone: inherited,
        side: null,
        children: children.map((child) => visit(child, depth + 1, id, depth === 0 ? null : inherited)),
        rows: null
      };
    };
    let root;
    try {
      root = visit(rawRoot, 0, null, null);
    } catch (error) {
      return { error: error && error.message ? error.message : String(error) };
    }
    const topChildren = root.children;
    topChildren.forEach((child, index) => {
      child.tone = child.raw.color && TONES[child.raw.color] ? child.raw.color : PALETTE2[index % PALETTE2.length];
    });
    const weights = { left: 0, right: 0 };
    topChildren.forEach((child) => {
      const explicit = child.raw.side === "left" || child.raw.side === "right" ? child.raw.side : null;
      if (explicit) {
        child.side = explicit;
        weights[explicit] += subtreeWeight(child);
      }
    });
    topChildren.forEach((child) => {
      if (child.side) return;
      const side = weights.left < weights.right ? "left" : weights.right < weights.left ? "right" : "right";
      child.side = side;
      weights[side] += subtreeWeight(child);
    });
    const rows = [];
    const rootRow = { id: root.id, node: root, depth: 0, parentId: null, tone: null, side: null, children: [] };
    const assign = (item, row, side, tone) => {
      item.side = side;
      item.tone = tone;
      row.side = side;
      row.tone = tone;
      row.children = item.children.map((child) => {
        const childRow = { id: child.id, node: child, depth: child.depth, parentId: item.id, tone, side, children: [] };
        rows.push(childRow);
        return assign(child, childRow, side, tone);
      });
      return row;
    };
    topChildren.forEach((child, index) => {
      const toneName = child.tone || PALETTE2[index % PALETTE2.length];
      const row = { id: child.id, node: child, depth: child.depth, parentId: root.id, tone: toneName, side: child.side, children: [] };
      rows.push(row);
      rootRow.children.push(row);
      assign(child, row, child.side, toneName);
    });
    return { root, rootRow, rows, error: null };
  }
  function renderResult(result) {
    if (!result) return "";
    return `<span class="dr-tm-result dr-tm-result--${result}">${RESULT_ICONS[result]}<span>${RESULTS[result]}</span></span>`;
  }
  function renderNode(row) {
    const { node, depth } = row;
    if (depth === 0) {
      const eyebrow = node.raw.eyebrow ? `<span class="dr-tm-root-eyebrow">${escapeHtml(node.raw.eyebrow)}</span>` : "";
      const meta = node.raw.meta ? `<span class="dr-tm-root-meta">${escapeHtml(node.raw.meta)}</span>` : "";
      return `<div class="dr-tm-node dr-tm-node--root" data-dr-tm-node="${escapeHtml(node.id)}" data-dr-tm-depth="0">${eyebrow}<span class="dr-tm-root-label">${escapeHtml(node.label)}</span>${meta}</div>`;
    }
    const primary = depth === 1;
    const code = `<span class="dr-tm-code">${escapeHtml(node.raw.code)}</span>`;
    const priority = `<span class="dr-tm-priority dr-tm-priority--${node.raw.priority.toLowerCase()}">${escapeHtml(node.raw.priority)}</span>`;
    const result = renderResult(node.raw.result);
    return `<div class="dr-tm-node ${primary ? "dr-tm-node--primary" : "dr-tm-node--case"} dr-tm-tone-${row.tone}" data-dr-tm-node="${escapeHtml(node.id)}" data-dr-tm-depth="${depth}" data-dr-tm-tone="${row.tone}">
      <div class="dr-tm-node-meta">${code}${priority}${result}</div>
      <div class="dr-tm-label">${escapeHtml(node.label)}</div>
      <div class="dr-tm-expected"><span class="dr-tm-expected-key">预期</span><span>${escapeHtml(node.raw.expected)}</span></div>
    </div>`;
  }
  function renderBranch(row) {
    const node = renderNode(row);
    if (!row.children.length) return `<div class="dr-tm-branch dr-tm-branch--${row.side}" data-dr-tm-branch="${escapeHtml(row.id)}">${node}</div>`;
    const children = `<div class="dr-tm-children">${row.children.map((child) => renderBranch(child)).join("")}</div>`;
    return `<div class="dr-tm-branch dr-tm-branch--${row.side}" data-dr-tm-branch="${escapeHtml(row.id)}">${row.side === "left" ? `${children}${node}` : `${node}${children}`}</div>`;
  }
  function outlineText(rootRow) {
    const lines = [];
    const walk = (row, level) => {
      const { node } = row;
      if (row.depth === 0) {
        lines.push(`[中心主题] ${node.label}${node.raw.meta ? `（${node.raw.meta}）` : ""}`);
      } else {
        const result = node.raw.result ? ` · ${RESULTS[node.raw.result]}` : "";
        lines.push(`${"  ".repeat(level - 1)}- ${node.raw.code} [${node.raw.priority}${result}] ${node.label}；预期：${node.raw.expected}`);
      }
      row.children.forEach((child) => walk(child, level + 1));
    };
    walk(rootRow, 0);
    return lines.join("\n");
  }
  function mountTestmap(root, rawSpec) {
    if (!root) return void 0;
    const spec = rawSpec || {};
    const uid = ++mapCounter;
    const normalized = normalizeTree2(spec);
    if (normalized.error) {
      const box = document.createElement("div");
      box.className = "dr-card dr-component-error";
      box.setAttribute("role", "alert");
      box.innerHTML = `<strong>组件配置有误</strong><span>${escapeHtml(normalized.error)}</span>`;
      root.replaceChildren(box);
      return void 0;
    }
    const { rootRow, rows } = normalized;
    const title = String(spec.title || "数据测试用例图");
    const titleId = `dr-testmap-title-${uid}`;
    root.classList.add("dr-testmap");
    root.setAttribute("aria-labelledby", titleId);
    const caseRows = rows;
    const usedResults = [...new Set(caseRows.map((row) => row.node.raw.result).filter(Boolean))];
    const legend = usedResults.length ? `<ul class="dr-testmap-legend" aria-label="用例结果图例">${usedResults.map((result) => `<li class="dr-tm-legend-item dr-tm-result--${result}">${RESULT_ICONS[result]}<span>${RESULTS[result]}</span></li>`).join("")}</ul>` : "";
    const priorityCounts = ["P0", "P1", "P2", "P3"].map((priority) => ({ priority, count: caseRows.filter((row) => row.node.raw.priority === priority).length })).filter((entry) => entry.count);
    const maxDepth = rows.reduce((max, row) => Math.max(max, row.depth), 0);
    const summaryBits = [
      `<span><strong>${caseRows.length}</strong> 条用例</span>`,
      `<span><strong>${maxDepth}</strong> 层分支</span>`,
      ...priorityCounts.map((entry) => `<span class="dr-tm-summary-priority dr-tm-priority--${entry.priority.toLowerCase()}">${entry.priority} <strong>${entry.count}</strong></span>`)
    ];
    const leftRows = rootRow.children.filter((row) => row.side === "left");
    const rightRows = rootRow.children.filter((row) => row.side === "right");
    root.innerHTML = `<header class="dr-testmap-head">
      <div class="dr-testmap-heading">
        <div class="dr-testmap-title-line">
          <h3 class="dr-testmap-title" id="${titleId}">${escapeHtml(title)}</h3>
          ${spec.revision ? `<span class="dr-testmap-revision">${escapeHtml(spec.revision)}</span>` : ""}
        </div>
        ${spec.subtitle ? `<p class="dr-testmap-sub">${escapeHtml(spec.subtitle)}</p>` : ""}
      </div>
      ${legend}
    </header>
    <div class="dr-testmap-scroll" data-dr-testmap-scroll role="group" aria-label="${escapeHtml(title)}；可用方向键或触控横向平移画布">
      <div class="dr-testmap-board" data-dr-testmap-board aria-hidden="true">
        <svg class="dr-testmap-lines" aria-hidden="true" focusable="false"></svg>
        <div class="dr-tm-side dr-tm-side--left" data-dr-tm-side="left">${leftRows.map((row) => renderBranch(row)).join("")}</div>
        ${renderNode(rootRow)}
        <div class="dr-tm-side dr-tm-side--right" data-dr-tm-side="right">${rightRows.map((row) => renderBranch(row)).join("")}</div>
      </div>
    </div>
    <footer class="dr-testmap-foot">
      ${spec.caption ? `<p class="dr-testmap-caption">${escapeHtml(spec.caption)}</p>` : ""}
      <span class="dr-testmap-pan-hint" aria-hidden="true">左右滑动查看全图</span>
      <div class="dr-testmap-summary">${summaryBits.join("")}</div>
    </footer>
    <pre class="dr-sr-only" data-dr-testmap-outline>${escapeHtml(outlineText(rootRow))}</pre>`;
    const board = root.querySelector("[data-dr-testmap-board]");
    const scroller = root.querySelector("[data-dr-testmap-scroll]");
    const linesSvg = root.querySelector(".dr-testmap-lines");
    const nodeEls = new Map(Array.from(root.querySelectorAll("[data-dr-tm-node]")).map((element) => [element.dataset.drTmNode, element]));
    const rootNodeEl = nodeEls.get(rootRow.id);
    let destroyed = false;
    let railFrame = 0;
    let resizeObserver;
    const viewportEvents = new AbortController();
    let centered = false;
    let lastClientWidth = 0;
    const boardRectOf = (element, boardRect) => {
      const rect = element.getBoundingClientRect();
      return {
        left: rect.left - boardRect.left,
        right: rect.right - boardRect.left,
        top: rect.top - boardRect.top,
        bottom: rect.bottom - boardRect.top,
        cy: rect.top - boardRect.top + rect.height / 2,
        width: rect.width,
        height: rect.height
      };
    };
    const drawRails = () => {
      if (destroyed || !board || !linesSvg || !board.isConnected) return;
      const boardRect = board.getBoundingClientRect();
      if (!boardRect.width) return;
      const paths = [];
      for (const row of rows) {
        if (!row.parentId) continue;
        const parent = nodeEls.get(row.parentId);
        const child = nodeEls.get(row.id);
        if (!parent || !child) continue;
        const p = boardRectOf(parent, boardRect);
        const c = boardRectOf(child, boardRect);
        const toRight = c.left >= p.right - 1;
        const toLeft = c.right <= p.left + 1;
        if (!toRight && !toLeft) continue;
        const sx = toRight ? p.right : p.left;
        const ex = toRight ? c.left : c.right;
        const dx = ex - sx;
        const c1 = sx + dx * 0.48;
        const c2 = ex - dx * 0.48;
        const d = `M ${fmt3(sx)} ${fmt3(p.cy)} C ${fmt3(c1)} ${fmt3(p.cy)} ${fmt3(c2)} ${fmt3(c.cy)} ${fmt3(ex)} ${fmt3(c.cy)}`;
        const tone = TONES[row.tone] || TONES.blue;
        const primary = row.depth === 1;
        paths.push(`<path d="${d}" fill="none" stroke="${tone.rail}" stroke-width="${primary ? "2.8" : "1.9"}" stroke-linecap="round" opacity="${primary ? "0.94" : "0.86"}"/>`);
      }
      const width = board.offsetWidth;
      const height = board.offsetHeight;
      linesSvg.setAttribute("width", width);
      linesSvg.setAttribute("height", height);
      linesSvg.setAttribute("viewBox", `0 0 ${width} ${height}`);
      linesSvg.innerHTML = paths.join("");
    };
    const updateOverflow = () => {
      if (destroyed || !scroller) return;
      const width = scroller.clientWidth;
      const overflow = scroller.scrollWidth > width + 1;
      root.classList.toggle("is-scrollable", overflow);
      if (overflow) scroller.setAttribute("tabindex", "0");
      else scroller.removeAttribute("tabindex");
      if (!centered || Math.abs(width - lastClientWidth) > 1) {
        if (overflow && rootNodeEl) {
          const scrollerRect = scroller.getBoundingClientRect();
          const rootRect = rootNodeEl.getBoundingClientRect();
          const rootCenter = rootRect.left - scrollerRect.left + scroller.scrollLeft + rootRect.width / 2;
          scroller.scrollLeft = Math.max(0, Math.round(rootCenter - width / 2));
        }
        lastClientWidth = width;
        centered = true;
      }
    };
    const scheduleRails = () => {
      if (destroyed || railFrame) return;
      railFrame = requestAnimationFrame(() => {
        railFrame = 0;
        try {
          updateOverflow();
          drawRails();
        } catch {
        }
      });
    };
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(scheduleRails);
      resizeObserver.observe(board);
      resizeObserver.observe(scroller);
    }
    window.addEventListener("resize", scheduleRails, { passive: true, signal: viewportEvents.signal });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleRails).catch(() => {
    });
    scheduleRails();
    const controller = {
      rows,
      rootRow,
      destroy() {
        if (destroyed) return;
        destroyed = true;
        if (railFrame) cancelAnimationFrame(railFrame);
        if (resizeObserver) resizeObserver.disconnect();
        viewportEvents.abort();
      },
      redraw: scheduleRails
    };
    root.__drTestmap = controller;
    return controller;
  }

  // drender-skill/src/runtime/components-extra.js
  var extraUid = 0;
  var nextId = (p) => `${p}-x${++extraUid}`;
  function readSpec(element, { required = true } = {}) {
    const script = element.querySelector('script[type="application/json"]');
    if (!script) return { error: '缺少 <script type="application/json"> 配置。' };
    try {
      const spec = JSON.parse(script.textContent || "{}");
      if (!spec || typeof spec !== "object" || Array.isArray(spec)) return { error: "配置必须是 JSON 对象。" };
      return { spec };
    } catch (error) {
      return { error: `JSON 配置无法解析：${error && error.message ? error.message : String(error)}` };
    }
  }
  function errorCard(element, message) {
    const box = document.createElement("div");
    box.className = "dr-card dr-component-error";
    box.setAttribute("role", "alert");
    box.innerHTML = `<strong>组件配置有误</strong><span>${escapeHtml(message)}</span>`;
    element.replaceChildren(box);
  }
  function header(spec, id) {
    if (!spec.title && !spec.kicker && !spec.subtitle) return "";
    return `<header class="dr-card-head"><div class="dr-card-heading">
    ${spec.kicker ? `<div class="dr-kicker">${escapeHtml(spec.kicker)}</div>` : ""}
    ${spec.title ? `<h3 class="dr-card-title" id="${id}">${escapeHtml(spec.title)}</h3>` : ""}
    ${spec.subtitle ? `<p class="dr-card-sub">${escapeHtml(spec.subtitle)}</p>` : ""}
  </div></header>`;
  }
  var empty = '<div class="dr-view-empty">没有可展示的数据。</div>';
  var DrMetricElement = class extends HTMLElement {
    connectedCallback() {
      if (this.__drMounted) return;
      this.__drMounted = true;
      const ref = this.getAttribute("ref") || "";
      const entry = metricSpec(ref);
      const span = document.createElement("span");
      span.className = "dr-metric";
      if (!entry) {
        span.classList.add("dr-metric-missing");
        span.textContent = `{{${ref}}}`;
        span.title = `未在 [data-dr-metrics] 中找到指标 ${ref}`;
      } else {
        const has = (name) => this.hasAttribute(name);
        const holder = { ...entry };
        if (has("decimals")) holder.decimals = Number(this.getAttribute("decimals"));
        if (has("compact")) holder.compact = this.getAttribute("compact") !== "false";
        const formatted = formatMetricValue(entry.value, holder, "auto");
        span.textContent = has("with-unit") && entry.unit ? `${formatted} ${entry.unit}` : formatted;
        if (entry.definition) span.title = String(entry.definition);
      }
      this.replaceChildren(span);
    }
  };
  function sparklineSvg(points, label) {
    const nums = (Array.isArray(points) ? points : []).map(Number).filter(Number.isFinite);
    if (nums.length < 2) return "";
    const width = 104, height = 30, pad = 3;
    const min = Math.min(...nums), max = Math.max(...nums), span = max - min || 1;
    const stepX = (width - pad * 2) / (nums.length - 1);
    const coords = nums.map((value, index) => [pad + index * stepX, height - pad - (value - min) / span * (height - pad * 2)]);
    const path = coords.map(([x, y], index) => `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
    const last = coords[coords.length - 1];
    const trend = nums[nums.length - 1] >= nums[0] ? "up" : "down";
    const area = `${path} L${(width - pad).toFixed(1)} ${height - pad} L${pad} ${height - pad} Z`;
    return `<svg class="dr-spark dr-spark--${trend}" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escapeHtml(label)} 迷你趋势图"><path class="dr-spark-area" d="${area}"/><path class="dr-spark-line" d="${path}"/><circle class="dr-spark-dot" cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="2.6"/></svg>`;
  }
  var DrKpiElement = class extends HTMLElement {
    connectedCallback() {
      if (this.__drMounted) return;
      this.__drMounted = true;
      const { spec, error } = readSpec(this);
      if (error) return errorCard(this, error);
      const items = Array.isArray(spec.items) ? spec.items.slice(0, 12) : [];
      const id = nextId("dr-kpi");
      const cards = items.map((raw) => {
        if (!raw || typeof raw !== "object") return "";
        const metric = typeof raw.metricRef === "string" ? metricSpec(raw.metricRef) : void 0;
        const holder = { ...metric || {}, ...raw };
        const value = metric && raw.value === void 0 ? metric.value : raw.value;
        const label = String(raw.label || metric?.label || "指标");
        const display = formatMetricValue(value, holder, "auto");
        const unit = raw.unit ?? metric?.unit ?? "";
        const info = changeInfo(raw, metric);
        const direction = info?.direction || "neutral";
        const cls = direction === "positive" ? "is-good" : direction === "negative" ? "is-alert" : "";
        const valueColor = direction === "positive" ? " is-green" : direction === "negative" ? " is-red" : "";
        const deltaClass = direction === "positive" ? "green" : direction === "negative" ? "red" : "gray";
        const spark = Array.isArray(raw.spark) ? raw.spark : Array.isArray(raw.sparkline) ? raw.sparkline : void 0;
        const sparkHtml = spark ? sparklineSvg(spark, String(raw.sparkTitle || raw.label || metric?.label || "趋势")) : "";
        return `<article class="dr-kpi ${cls}">
        <h4 class="dr-kpi-label">${escapeHtml(label)}</h4>
        <div class="dr-kpi-value-row">
          <p class="dr-kpi-value${valueColor}">${escapeHtml(display)}${unit ? `<span class="dr-unit">${escapeHtml(unit)}</span>` : ""}</p>
          ${sparkHtml}
        </div>
        ${info ? `<div class="dr-kpi-foot"><span class="dr-delta dr-delta-${deltaClass}">${escapeHtml(info.text)}</span>${info.period ? `<span>${escapeHtml(info.period)}</span>` : ""}</div>` : ""}
        ${raw.note || metric?.note ? `<p class="dr-kpi-note">${escapeHtml(raw.note || metric?.note)}</p>` : ""}
      </article>`;
      }).join("");
      this.innerHTML = `<section class="dr-card dr-kpi-board" aria-labelledby="${id}-title">
      ${header(spec, `${id}-title`)}
      <div class="dr-kpi-board-body">${cards ? `<div class="dr-kpi-grid dr-kpi-live-grid">${cards}</div>` : empty}</div>
    </section>`;
    }
  };
  var DrRankingElement = class extends HTMLElement {
    connectedCallback() {
      if (this.__drMounted) return;
      this.__drMounted = true;
      const { spec, error } = readSpec(this);
      if (error) return errorCard(this, error);
      const rows = Array.isArray(spec.data?.rows) ? spec.data.rows : Array.isArray(spec.rows) ? spec.rows : [];
      const xField = typeof spec.x === "string" ? spec.x : "label";
      const yField = typeof spec.y === "string" ? spec.y : "value";
      const holder = { ...spec, format: spec.format ?? spec.valueFormat ?? "auto" };
      const limit = Math.max(1, Math.min(50, Number.isFinite(Number(spec.limit)) ? Number(spec.limit) : 10));
      const points = rows.flatMap((row) => {
        const value = typeof row[yField] === "number" ? row[yField] : Number(row[yField]);
        return Number.isFinite(value) && row[yField] !== null && row[yField] !== "" ? [{ label: String(row[xField] ?? ""), value }] : [];
      }).sort((a, b) => b.value - a.value || a.label.localeCompare(b.label, "zh-CN"));
      const id = nextId("dr-ranking");
      const shown = points.slice(0, limit);
      const total = points.reduce((sum, point) => sum + point.value, 0);
      const max = Math.max(...shown.map((point) => Math.abs(point.value)), 0);
      const showShare = spec.share !== false;
      const list = shown.map((point, index) => {
        const width = max === 0 ? 0 : Math.max(2, Math.min(100, Math.abs(point.value / max) * 100));
        const share = showShare && total !== 0 ? `<span class="dr-ranking-share">${(point.value / total * 100).toFixed(1)}%</span>` : "";
        return `<li class="dr-ranking-row">
        <span class="dr-ranking-rank">${index + 1}</span>
        <span class="dr-ranking-label" title="${escapeHtml(point.label)}">${escapeHtml(point.label)}</span>
        <span class="dr-ranking-track" aria-hidden="true"><span class="dr-ranking-bar${index === 0 ? " is-top" : ""}" style="width:${width.toFixed(1)}%"></span></span>
        <span class="dr-ranking-value">${escapeHtml(formatMetricValue(point.value, holder, "auto"))}</span>
        ${share}
      </li>`;
      }).join("");
      const note = points.length > shown.length ? `<p class="dr-card-footnote">显示前 ${shown.length} 项，共 ${points.length} 项</p>` : "";
      this.innerHTML = `<section class="dr-card dr-ranking-card" aria-labelledby="${id}-title">
      ${header({ ...spec, title: spec.title === void 0 ? "排行" : spec.title }, `${id}-title`)}
      <div class="dr-card-body">${shown.length ? `<ol class="dr-ranking-list">${list}</ol>${note}` : empty}</div>
    </section>`;
    }
  };
  var AGGREGATIONS = /* @__PURE__ */ new Set(["sum", "avg", "min", "max", "count", "first"]);
  function aggregate(values, agg) {
    if (agg === "count") return values.length;
    if (!values.length) return void 0;
    if (agg === "sum") return values.reduce((a, b) => a + b, 0);
    if (agg === "avg") return values.reduce((a, b) => a + b, 0) / values.length;
    if (agg === "min") return Math.min(...values);
    if (agg === "max") return Math.max(...values);
    return values[0];
  }
  var DrPivotElement = class extends HTMLElement {
    connectedCallback() {
      if (this.__drMounted) return;
      this.__drMounted = true;
      const { spec, error } = readSpec(this);
      if (error) return errorCard(this, error);
      const rows = Array.isArray(spec.data?.rows) ? spec.data.rows : Array.isArray(spec.rowsData) ? spec.rowsData : [];
      const rowField = typeof spec.rows === "string" ? spec.rows : "";
      const columnField = typeof spec.columns === "string" ? spec.columns : "";
      const valueField = typeof spec.value === "string" ? spec.value : "";
      const agg = AGGREGATIONS.has(spec.agg) ? spec.agg : "sum";
      const holder = { ...spec, format: spec.format ?? spec.valueFormat ?? "auto" };
      const rowKeys = [...new Set(rows.map((row) => String(row[rowField] ?? "")))];
      const columnKeys = [...new Set(rows.map((row) => String(row[columnField] ?? "")))];
      const id = nextId("dr-pivot");
      const values = (filter) => rows.filter(filter).flatMap((row) => {
        const raw = row[valueField];
        const numeric = typeof raw === "number" ? raw : typeof raw === "string" && raw.trim() !== "" ? Number(raw) : NaN;
        return Number.isFinite(numeric) ? [numeric] : [];
      });
      const cell = (rowKey, columnKey) => aggregate(values((row) => String(row[rowField] ?? "") === rowKey && String(row[columnField] ?? "") === columnKey), agg);
      const rowTotals = rowKeys.map((rowKey) => aggregate(values((row) => String(row[rowField] ?? "") === rowKey), agg));
      const columnTotals = columnKeys.map((columnKey) => aggregate(values((row) => String(row[columnField] ?? "") === columnKey), agg));
      const grandTotal = aggregate(values(() => true), agg);
      const rowTotal = spec.rowTotal !== false;
      const columnTotal = spec.columnTotal === true;
      const rowLabel = typeof spec.rowsLabel === "string" ? spec.rowsLabel : rowField;
      const columnLabel = typeof spec.columnsLabel === "string" ? spec.columnsLabel : columnField;
      const fmt4 = (value) => value === void 0 ? "—" : formatMetricValue(value, holder, "auto");
      const head = `<tr><th scope="col" class="dr-pivot-corner">${escapeHtml(rowLabel)} \\ ${escapeHtml(columnLabel)}</th>${columnKeys.map((key) => `<th scope="col">${escapeHtml(key)}</th>`).join("")}${rowTotal ? '<th scope="col" class="dr-pivot-total-head">合计</th>' : ""}</tr>`;
      const body = rowKeys.map((rowKey, rowIndex) => `<tr><th scope="row">${escapeHtml(rowKey)}</th>${columnKeys.map((columnKey) => `<td>${escapeHtml(fmt4(cell(rowKey, columnKey)))}</td>`).join("")}${rowTotal ? `<td class="dr-pivot-total">${escapeHtml(fmt4(rowTotals[rowIndex]))}</td>` : ""}</tr>`).join("");
      const footer = columnTotal ? `<tfoot><tr><th scope="row">合计</th>${columnTotals.map((value) => `<td>${escapeHtml(fmt4(value))}</td>`).join("")}${rowTotal ? `<td class="dr-pivot-total">${escapeHtml(fmt4(grandTotal))}</td>` : ""}</tr></tfoot>` : "";
      this.innerHTML = `<section class="dr-card dr-pivot-card" aria-labelledby="${id}-title">
      ${header({ ...spec, title: spec.title === void 0 ? "交叉表" : spec.title }, `${id}-title`)}
      <div class="dr-card-body">${rows.length && rowKeys.length && columnKeys.length ? `<div class="dr-table-wrap dr-pivot-wrap"><table class="dr-pivot-table"><caption class="dr-sr-only">${escapeHtml(spec.title || "交叉表")}</caption><thead>${head}</thead><tbody>${body}</tbody>${footer}</table></div>` : empty}</div>
    </section>`;
    }
  };
  var DrFindingsElement = class extends HTMLElement {
    connectedCallback() {
      if (this.__drMounted) return;
      this.__drMounted = true;
      const { spec, error } = readSpec(this);
      if (error) return errorCard(this, error);
      const labels = { risk: "风险", opportunity: "机会", info: "说明", positive: "正常" };
      const tokens = (value) => String(value ?? "").replace(/\{\{\s*([A-Za-z][A-Za-z0-9._-]{0,127})\s*\}\}/g, (match, id2) => formatMetricByRef(id2) ?? match);
      const items = Array.isArray(spec.items) ? spec.items.slice(0, 12) : [];
      const id = nextId("dr-findings");
      const cards = items.filter((item) => item && typeof item === "object").map((item) => {
        const severity = labels[item.severity] ? item.severity : "info";
        const evidence = Array.isArray(item.evidence) ? item.evidence : [];
        const links = evidence.map((entry) => {
          if (entry && typeof entry === "object" && entry.id) return `<a class="dr-finding-link" href="#${escapeHtml(entry.id)}">${escapeHtml(entry.label || entry.id)}</a>`;
          return `<a class="dr-finding-link" href="#${escapeHtml(entry)}">${escapeHtml(entry)}</a>`;
        }).join("");
        const value = typeof item.metricRef === "string" ? formatMetricByRef(item.metricRef) : item.value !== void 0 ? formatMetricValue(item.value, item, "auto") : void 0;
        const detail = item.detail ? `<p class="dr-finding-detail">${escapeHtml(tokens(item.detail))}</p>` : "";
        const action = item.action ? `<p class="dr-finding-action"><span>行动</span>${escapeHtml(tokens(item.action))}${item.owner ? `<em>${escapeHtml(tokens(item.owner))}</em>` : ""}</p>` : item.owner ? `<p class="dr-finding-action"><span>责任方</span>${escapeHtml(tokens(item.owner))}</p>` : "";
        return `<li class="dr-finding-card dr-finding-card--${severity}">
        <div class="dr-finding-card-head"><span class="dr-finding-severity">${labels[severity]}</span><span class="dr-finding-card-title">${escapeHtml(tokens(item.title) || "发现")}</span>${value !== void 0 ? `<span class="dr-finding-value">${escapeHtml(value)}</span>` : ""}</div>
        ${detail}${action}${links ? `<p class="dr-finding-evidence"><span>证据</span>${links}</p>` : ""}
      </li>`;
      }).join("");
      this.innerHTML = `<section class="dr-card dr-findings-board" aria-labelledby="${id}-title">
      ${header({ ...spec, title: spec.title ?? "关键发现" }, `${id}-title`)}
      <div class="dr-card-body">${cards ? `<ul class="dr-finding-cards">${cards}</ul>` : empty}</div>
    </section>`;
    }
  };
  var DrProvenanceElement = class extends HTMLElement {
    connectedCallback() {
      if (this.__drMounted) return;
      this.__drMounted = true;
      const { spec, error } = readSpec(this);
      if (error) return errorCard(this, error);
      const metrics = readMetrics();
      const requested = Array.isArray(spec.items) ? spec.items.filter((entry) => typeof entry === "string") : Object.keys(metrics);
      const rows = requested.flatMap((id2) => {
        const metric = metrics[id2];
        if (!metric || typeof metric !== "object") return [];
        return [`<tr><th scope="row">${escapeHtml(metric.label ?? id2)}</th><td>${escapeHtml(metric.definition ?? "—")}</td><td>${metric.numerator || metric.denominator ? `${escapeHtml(metric.numerator ?? "—")} / ${escapeHtml(metric.denominator ?? "—")}` : "—"}</td><td>${escapeHtml(metric.source ?? "—")}</td><td>${escapeHtml(metric.asOf ?? "—")}</td><td>${escapeHtml(metric.owner ?? "—")}</td></tr>`];
      }).join("");
      const id = nextId("dr-provenance");
      this.innerHTML = `<section class="dr-card dr-provenance-card" aria-labelledby="${id}-title">
      ${header({ ...spec, title: spec.title ?? "口径与来源" }, `${id}-title`)}
      <div class="dr-card-body">${rows ? `<div class="dr-table-wrap dr-provenance-wrap"><table class="dr-provenance-table"><thead><tr><th scope="col">指标</th><th scope="col">口径</th><th scope="col">分子 / 分母</th><th scope="col">来源</th><th scope="col">数据截至</th><th scope="col">责任方</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<div class="dr-view-empty">指标注册表为空，或 items 中的指标不存在。</div>'}</div>
    </section>`;
    }
  };
  var DrQualityElement = class extends HTMLElement {
    connectedCallback() {
      if (this.__drMounted) return;
      this.__drMounted = true;
      const { spec, error } = readSpec(this);
      if (error) return errorCard(this, error);
      const rawDatasets = spec.datasets ?? spec.data;
      const datasets = Array.isArray(rawDatasets) ? rawDatasets.map((item, index) => ({ id: item?.id || item?.name || `dataset_${index + 1}`, ...item })) : rawDatasets && typeof rawDatasets === "object" ? Object.entries(rawDatasets).map(([id2, item]) => ({ id: id2, ...item || {} })) : [];
      const cards = datasets.map((dataset) => {
        const rows = Array.isArray(dataset.rows) ? dataset.rows.filter((row) => row && typeof row === "object") : [];
        const columns = rows.length ? Object.keys(rows[0]) : Array.isArray(dataset.columns) ? dataset.columns.map((column) => typeof column === "string" ? column : column.name) : [];
        const missing = columns.map((column) => ({ column, count: rows.filter((row) => row[column] === null || row[column] === void 0 || row[column] === "").length })).filter((entry) => entry.count > 0).sort((a, b) => b.count - a.count).slice(0, 4);
        const missingText = missing.length ? missing.map((entry) => `${entry.column} ${entry.count}`).join("、") : "无";
        const meta = [dataset.source ? `来源 ${String(dataset.source).replace(/^\s*来源\s*/, "")}` : "", dataset.updatedAt ? `截至 ${dataset.updatedAt}` : "", dataset.fetchedAt ? `抓取于 ${dataset.fetchedAt}` : ""].filter(Boolean).join(" · ");
        const missingRate = rows.length && columns.length ? missing.reduce((sum, entry) => sum + entry.count, 0) / (rows.length * columns.length) * 100 : 0;
        return `<li class="dr-quality-card">
        <div class="dr-quality-head"><span class="dr-quality-id">${escapeHtml(dataset.id)}</span><span class="dr-quality-size">${rows.length.toLocaleString("zh-CN")} 行 · ${columns.length} 列</span></div>
        <div class="dr-quality-bar" aria-hidden="true"><span style="width:${Math.max(0.5, Math.min(100, 100 - missingRate)).toFixed(1)}%"></span></div>
        <dl class="dr-quality-meta"><div><dt>缺失值</dt><dd>${escapeHtml(missingText)}</dd></div>${meta ? `<div><dt>来源</dt><dd>${escapeHtml(meta)}</dd></div>` : ""}</dl>
      </li>`;
      }).join("");
      const notes = Array.isArray(spec.notes) ? spec.notes.filter((entry) => typeof entry === "string") : [];
      const noteList = notes.length ? `<ul class="dr-quality-notes">${notes.map((note) => `<li>${escapeHtml(note)}</li>`).join("")}</ul>` : "";
      const id = nextId("dr-quality");
      this.innerHTML = `<section class="dr-card dr-quality-live" aria-labelledby="${id}-title">
      ${header({ ...spec, title: spec.title ?? "数据质量" }, `${id}-title`)}
      <div class="dr-card-body">${cards ? `<ul class="dr-quality-grid">${cards}</ul>` : ""}${noteList}${!cards && !notes.length ? empty : ""}</div>
    </section>`;
    }
  };
  var DrCodeElement = class extends HTMLElement {
    connectedCallback() {
      if (this.__drMounted) return;
      this.__drMounted = true;
      const { spec, error } = readSpec(this);
      if (error) return errorCard(this, error);
      const language = String(spec.language || spec.dialect || "text").toLowerCase();
      const code = String(spec.code ?? "");
      const lines = code ? code.split("\n").length : 0;
      const highlighted = language === "sql" || language === "postgresql" || language === "mysql" || language === "sqlite" ? highlightSql(code) : escapeHtml(code);
      const label = spec.title || (language === "sql" ? "SQL 查询" : "代码");
      this.innerHTML = `<details class="dr-card dr-codeblock"${spec.open === true ? " open" : ""}>
      <summary class="dr-codeblock-summary">
        <span class="dr-codeblock-heading">${spec.kicker ? `<span class="dr-kicker">${escapeHtml(spec.kicker)}</span>` : ""}<span class="dr-codeblock-title">${escapeHtml(label)}</span></span>
        <span class="dr-codeblock-meta">${escapeHtml(spec.dialect || language)} · ${lines} 行</span>
        <svg class="dr-codeblock-chevron" viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </summary>
      <div class="dr-codeblock-body">
        <div class="dr-sql-panel"><div class="dr-sql-bar"><span class="dr-sql-dialect">${escapeHtml(spec.dialect || language)}</span><span class="dr-sql-label">${escapeHtml(spec.caption || `${label} · 仅供查看，不在浏览器中执行`)}</span><button type="button" class="dr-copy-btn" data-dr-code-copy>复制代码</button></div><pre class="dr-code" tabindex="0"><code class="language-${escapeHtml(language)}">${highlighted}</code></pre></div>
      </div>
    </details>`;
      const button = this.querySelector("[data-dr-code-copy]");
      button?.addEventListener("click", async () => {
        let copied = false;
        try {
          if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(code);
            copied = true;
          } else throw new Error("clipboard unavailable");
        } catch {
          try {
            const range = document.createRange();
            const selection = window.getSelection();
            range.selectNodeContents(this.querySelector("code"));
            selection.removeAllRanges();
            selection.addRange(range);
            copied = document.execCommand("copy");
          } catch {
            copied = false;
          }
        }
        button.textContent = copied ? "已复制" : "请手动复制";
        button.dataset.state = copied ? "copied" : "failed";
        clearTimeout(button.__drReset);
        button.__drReset = setTimeout(() => {
          button.textContent = "复制代码";
          delete button.dataset.state;
        }, 1800);
      });
    }
  };

  // drender-skill/src/runtime/diagrams.js
  var diagramUid = 0;
  function readSpec2(element) {
    const script = element.querySelector('script[type="application/json"]');
    if (!script) return { error: '缺少 <script type="application/json"> 配置。' };
    try {
      const spec = JSON.parse(script.textContent || "{}");
      if (!spec || typeof spec !== "object" || Array.isArray(spec)) return { error: "配置必须是 JSON 对象。" };
      return { spec };
    } catch (error) {
      return { error: `JSON 配置无法解析：${error && error.message ? error.message : String(error)}` };
    }
  }
  function errorCard2(element, message) {
    const box = document.createElement("div");
    box.className = "dr-card dr-component-error";
    box.setAttribute("role", "alert");
    box.innerHTML = `<strong>组件配置有误</strong><span>${escapeHtml(message)}</span>`;
    element.replaceChildren(box);
  }
  function header2(spec, id) {
    return `<header class="dr-card-head"><div class="dr-card-heading">
    ${spec.kicker ? `<div class="dr-kicker">${escapeHtml(spec.kicker)}</div>` : ""}
    <h3 class="dr-card-title" id="${id}">${escapeHtml(spec.title || "图示")}</h3>
    ${spec.subtitle ? `<p class="dr-card-sub">${escapeHtml(spec.subtitle)}</p>` : ""}
  </div></header>`;
  }
  function stageCard(element, spec, kind, bodyClass = "") {
    const id = `${kind}-${++diagramUid}`;
    element.innerHTML = `<section class="dr-card dr-diagram-card dr-${kind}-card" aria-labelledby="${id}-title">
    ${header2(spec, `${id}-title`)}
    <div class="dr-diagram-body ${bodyClass}" data-dr-diagram-stage></div>
  </section>`;
    return { id, stage: element.querySelector("[data-dr-diagram-stage]") };
  }
  var DrMermaidElement = class extends HTMLElement {
    async connectedCallback() {
      if (this.__drMounted) return;
      this.__drMounted = true;
      const { spec, error } = readSpec2(this);
      if (error) return errorCard2(this, error);
      const { id, stage } = stageCard(this, { ...spec, title: spec.title || "流程图" }, "mermaid");
      const library = window.mermaid;
      const source = resolveTokens(spec.code || "");
      if (!library || typeof library.render !== "function") {
        stage.innerHTML = '<div class="dr-component-error">Mermaid 运行时尚未加载。请用 compose 脚本合成页面。</div>';
        return;
      }
      try {
        if (!window.__drMermaidReady) {
          library.initialize({
            startOnLoad: false,
            securityLevel: "strict",
            suppressErrorRendering: true,
            theme: "base",
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif',
            themeVariables: {
              background: "#ffffff",
              primaryColor: "#EFF6FF",
              primaryTextColor: "#1F2937",
              primaryBorderColor: "#93C5FD",
              lineColor: "#64748B",
              secondaryColor: "#F0FDF9",
              tertiaryColor: "#F8FAFC",
              fontSize: "14px",
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif'
            },
            flowchart: { htmlLabels: false, curve: "basis", padding: 14 },
            sequence: { useMaxWidth: true }
          });
          window.__drMermaidReady = true;
        }
        const result = await library.render(`dr-mermaid-${id}`, source);
        stage.innerHTML = result.svg;
        if (typeof result.bindFunctions === "function") result.bindFunctions(stage);
        stage.classList.add("is-ready");
      } catch (renderError) {
        stage.innerHTML = `<div class="dr-diagram-fallback"><strong>Mermaid 图示无法渲染</strong><span>${escapeHtml(renderError && renderError.message ? renderError.message : String(renderError))}</span><pre>${escapeHtml(source)}</pre></div>`;
      }
    }
  };
  var DrInfographicElement = class extends HTMLElement {
    async connectedCallback() {
      if (this.__drMounted) return;
      this.__drMounted = true;
      const { spec, error } = readSpec2(this);
      if (error) return errorCard2(this, error);
      const { stage } = stageCard(this, { ...spec, title: spec.title || "信息图" }, "infographic");
      const library = window.AntVInfographic;
      const source = resolveTokens(spec.code || "");
      if (!library || typeof library.Infographic !== "function") {
        stage.innerHTML = '<div class="dr-component-error">AntV Infographic 运行时尚未加载。请用 compose 脚本合成页面。</div>';
        return;
      }
      try {
        library.setDefaultFont?.("Arial");
        const head = document.head;
        if (head && !head.dataset.drOfflineGuard) {
          head.dataset.drOfflineGuard = "1";
          const appendChild = head.appendChild.bind(head);
          head.appendChild = (node) => node && node.tagName === "LINK" && node.rel === "stylesheet" && /^(?:https?:)?\/\//i.test(node.href || "") ? node : appendChild(node);
        }
        const infographic = new library.Infographic({ container: stage, width: "100%", height: "100%", editable: false });
        await Promise.resolve(infographic.render(source));
        await new Promise((resolve) => setTimeout(resolve, 60));
        const svg = stage.querySelector("svg");
        const viewBox = svg?.viewBox?.baseVal;
        if (svg && viewBox && viewBox.width > 0 && viewBox.height > 0) {
          svg.setAttribute("width", String(viewBox.width));
          svg.setAttribute("height", String(viewBox.height));
        }
        stage.classList.add("is-ready");
      } catch (renderError) {
        stage.innerHTML = `<div class="dr-diagram-fallback"><strong>信息图无法渲染</strong><span>${escapeHtml(renderError && renderError.message ? renderError.message : String(renderError))}</span><pre>${escapeHtml(source)}</pre></div>`;
      }
    }
  };
  var DrT8Element = class extends HTMLElement {
    connectedCallback() {
      if (this.__drMounted) return;
      this.__drMounted = true;
      const { spec, error } = readSpec2(this);
      if (error) return errorCard2(this, error);
      const { stage } = stageCard(this, { ...spec, title: spec.title || "叙述" }, "t8");
      stage.classList.add("dr-t8-host");
      const library = window.T8;
      const source = resolveTokens(spec.text ?? spec.code ?? "");
      if (!library || typeof library.Text !== "function") {
        stage.innerHTML = '<div class="dr-component-error">AntV T8 运行时尚未加载。请用 compose 脚本合成页面。</div>';
        return;
      }
      try {
        new library.Text(stage).theme("light").render(source);
      } catch (renderError) {
        stage.innerHTML = `<div class="dr-diagram-fallback"><strong>T8 内容无法解析</strong><span>${escapeHtml(renderError && renderError.message ? renderError.message : String(renderError))}</span><pre class="dr-t8-fallback">${escapeHtml(source)}</pre></div>`;
      }
    }
  };
  var n = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
  var colorOr = (value, fallback) => typeof value === "string" && value.trim() ? value : fallback;
  var fillOf = (el) => {
    const bg = colorOr(el.backgroundColor, "transparent");
    return bg === "transparent" || bg === "none" ? "none" : bg;
  };
  function dashOf(el) {
    const sw = Math.max(0.5, n(el.strokeWidth, 1));
    return el.strokeStyle === "dashed" ? ` stroke-dasharray="${sw * 4} ${sw * 3}"` : el.strokeStyle === "dotted" ? ` stroke-dasharray="${sw} ${sw * 2.4}" stroke-linecap="round"` : "";
  }
  function drawExElement(el, index) {
    if (!el || el.isDeleted === true) return "";
    const x = n(el.x), y = n(el.y), w = n(el.width), h = n(el.height), angle = n(el.angle, 0);
    const stroke = colorOr(el.strokeColor, "#1e1e1e");
    const sw = Math.max(0, n(el.strokeWidth, 1));
    const opacity = n(el.opacity, 100) / 100 * n(el.strokeOpacity, 100) / 100;
    const fill = fillOf(el), bgOpacity = n(el.backgroundColor === "transparent" ? 100 : el.fillStyle === "solid" ? 100 : 55, 100) / 100;
    const common = `stroke="${escapeHtml(stroke)}" stroke-width="${sw}" fill="${escapeHtml(fill)}" fill-opacity="${fill === "none" ? 0 : bgOpacity}" opacity="${opacity.toFixed(3)}"${dashOf(el)} stroke-linejoin="round"`;
    let transform = "";
    if (angle) transform = ` transform="rotate(${(angle * 180 / Math.PI).toFixed(2)} ${x + w / 2} ${y + h / 2})"`;
    let body = "";
    if (el.type === "rectangle" || el.type === "frame") {
      const radius = el.roundness ? Math.min(14, Math.min(Math.abs(w), Math.abs(h)) * 0.22) : 0;
      body = `<rect x="${x}" y="${y}" width="${Math.abs(w)}" height="${Math.abs(h)}" rx="${radius.toFixed(1)}" ${common}/>`;
    } else if (el.type === "ellipse") {
      body = `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${Math.abs(w / 2)}" ry="${Math.abs(h / 2)}" ${common}/>`;
    } else if (el.type === "diamond") {
      const pts = [[x + w / 2, y], [x + w, y + h / 2], [x + w / 2, y + h], [x, y + h / 2]].map((p) => p.join(",")).join(" ");
      body = `<polygon points="${pts}" ${common}/>`;
    } else if (el.type === "line" || el.type === "arrow" || el.type === "freedraw") {
      const points = Array.isArray(el.points) && el.points.length ? el.points : [[0, 0], [w, h]];
      const pts = points.map(([dx, dy]) => `${x + n(dx)},${y + n(dy)}`).join(" ");
      const marker = el.type === "arrow" ? ` marker-end="url(#dr-ex-arrow-${index})"` : "";
      if (el.type === "freedraw") body = `<polyline points="${pts}" fill="none" stroke="${escapeHtml(stroke)}" stroke-width="${sw}" opacity="${opacity}" stroke-linecap="round" stroke-linejoin="round"/>`;
      else body = `<polyline points="${pts}" fill="none" stroke="${escapeHtml(stroke)}" stroke-width="${sw}" opacity="${opacity}" stroke-linecap="round" stroke-linejoin="round"${dashOf(el)}${marker}/>`;
    } else if (el.type === "text") {
      const fontSize = n(el.fontSize, 18);
      const text = String(el.text ?? el.originalText ?? "");
      const width = w || fontSize * Math.max(...text.split("\n").map((line) => line.length), 1);
      const height = h || fontSize * 1.25 * text.split("\n").length;
      const anchor = el.textAlign === "center" ? "middle" : el.textAlign === "right" ? "end" : "start";
      const tx = anchor === "middle" ? x + width / 2 : anchor === "end" ? x + width : x;
      const ty = y + height / 2;
      const lines = text.split("\n");
      const tspans = lines.map((line, i) => `<tspan x="${tx}" dy="${i === 0 ? 0 : fontSize * 1.25}">${escapeHtml(line)}</tspan>`).join("");
      body = `<text x="${tx}" y="${ty}" text-anchor="${anchor}" dominant-baseline="central" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif" font-size="${fontSize}" fill="${escapeHtml(stroke)}" opacity="${opacity}"${transform}>${tspans}</text>`;
      return body;
    } else if (el.type === "image") {
      body = `<rect x="${x}" y="${y}" width="${Math.abs(w)}" height="${Math.abs(h)}" rx="8" fill="#F3F4F6" stroke="#D1D5DB" stroke-dasharray="4 4"/><text x="${x + w / 2}" y="${y + h / 2}" text-anchor="middle" dominant-baseline="central" font-size="12" fill="#9CA3AF">图片元素</text>`;
      return body;
    } else {
      return "";
    }
    return transform ? `<g${transform}>${body.replace(transform, "")}</g>` : body;
  }
  function renderExcalidrawScene(scene, label) {
    const elements = (Array.isArray(scene.elements) ? scene.elements : []).filter((el) => el && el.isDeleted !== true);
    if (!elements.length) return "";
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const include = (px, py, pad2 = 0) => {
      minX = Math.min(minX, px - pad2);
      minY = Math.min(minY, py - pad2);
      maxX = Math.max(maxX, px + pad2);
      maxY = Math.max(maxY, py + pad2);
    };
    for (const el of elements) {
      const x = n(el.x), y = n(el.y), w = n(el.width), h = n(el.height);
      if (el.type === "line" || el.type === "arrow" || el.type === "freedraw") {
        const pts = Array.isArray(el.points) && el.points.length ? el.points : [[0, 0], [w, h]];
        for (const [dx, dy] of pts) include(x + n(dx), y + n(dy), 6);
      } else if (el.type === "text") {
        const fs = n(el.fontSize, 18), lines = String(el.text ?? "").split("\n");
        const tw = w || fs * Math.max(...lines.map((line) => line.length), 1), th = h || fs * 1.25 * lines.length;
        include(x, y);
        include(x + tw, y + th);
      } else {
        include(x, y);
        include(x + w, y + h);
      }
    }
    if (!Number.isFinite(minX)) return "";
    const pad = 22;
    minX -= pad;
    minY -= pad;
    maxX += pad;
    maxY += pad;
    const width = Math.max(1, maxX - minX), height = Math.max(1, maxY - minY);
    const background = colorOr(scene.appState?.viewBackgroundColor, "#FFFFFF");
    const markers = elements.map((el, index) => el && el.type === "arrow" && el.isDeleted !== true ? `<marker id="dr-ex-arrow-${index}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${escapeHtml(colorOr(el.strokeColor, "#1e1e1e"))}"/></marker>` : "").join("");
    const body = elements.map(drawExElement).join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX.toFixed(1)} ${minY.toFixed(1)} ${width.toFixed(1)} ${height.toFixed(1)}" role="img" aria-label="${escapeHtml(label)}" class="dr-excalidraw-svg"><defs>${markers}</defs><rect x="${minX.toFixed(1)}" y="${minY.toFixed(1)}" width="${width.toFixed(1)}" height="${height.toFixed(1)}" fill="${escapeHtml(background)}"/>${body}</svg>`;
  }
  var DrExcalidrawElement = class extends HTMLElement {
    connectedCallback() {
      if (this.__drMounted) return;
      this.__drMounted = true;
      const { spec, error } = readSpec2(this);
      if (error) return errorCard2(this, error);
      const scene = spec.scene && typeof spec.scene === "object" ? spec.scene : spec;
      const title = String(spec.title || "Excalidraw 示意图");
      const { stage } = stageCard(this, { ...spec, title }, "excalidraw");
      if (typeof spec.svg === "string" && spec.svg.trim().startsWith("<svg")) {
        stage.innerHTML = spec.svg;
        return;
      }
      const svg = renderExcalidrawScene(scene, title);
      if (!svg) {
        stage.innerHTML = '<div class="dr-view-empty">场景中没有可渲染的 elements。支持 rectangle / ellipse / diamond / line / arrow / text / freedraw。</div>';
        return;
      }
      stage.innerHTML = svg;
      if (Array.isArray(scene.elements)) stage.querySelector("svg")?.setAttribute("data-elements", String(scene.elements.filter((el) => el && !el.isDeleted).length));
    }
  };

  // drender-skill/src/runtime/toc.js
  var DrTocElement = class extends HTMLElement {
    connectedCallback() {
      if (this.__drMounted) return;
      this.__drMounted = true;
      const title = this.getAttribute("data-title") || "页面导航";
      const badge = this.getAttribute("data-badge") || "";
      let items = [];
      const script = this.querySelector('script[type="application/json"]');
      if (script) {
        try {
          const spec = JSON.parse(script.textContent || "{}");
          if (Array.isArray(spec.items)) {
            items = spec.items.filter((item) => item && item.id && item.label).map((item) => ({ id: String(item.id), label: String(item.label) }));
          }
        } catch (error) {
          console.warn("[drender-skill] dr-toc JSON ignored:", error);
        }
      }
      if (!items.length) {
        const seen = /* @__PURE__ */ new Set();
        for (const section of document.querySelectorAll(".dr-page .dr-section[id]")) {
          const heading = section.querySelector(".dr-section-title");
          if (!heading) continue;
          const id = section.id;
          if (seen.has(id)) continue;
          seen.add(id);
          items.push({ id, label: heading.getAttribute("data-nav") || section.getAttribute("data-nav") || heading.textContent.trim() });
        }
        for (const heading of document.querySelectorAll(".dr-page h2[id], .dr-page h3[id]")) {
          if (heading.closest("dr-sql,dr-chart,dr-table,dr-findings,dr-provenance,dr-quality,dr-kpi,dr-triage,dr-code,section.dr-card")) continue;
          const id = heading.id;
          if (!id || seen.has(id) || heading.closest(".dr-section-head")) continue;
          seen.add(id);
          items.push({ id, label: heading.getAttribute("data-nav") || heading.textContent.trim() });
        }
      }
      if (!items.length) {
        this.hidden = true;
        return;
      }
      this.innerHTML = `<nav class="dr-toc" aria-label="${escapeHtml(title)} 页面导航">
      <div class="dr-toc-brand">
        <span class="dr-toc-logo" aria-hidden="true"></span>
        <span class="dr-toc-brand-title">${escapeHtml(title)}</span>
        ${badge ? `<span class="dr-toc-badge">${escapeHtml(badge)}</span>` : ""}
      </div>
      <div class="dr-toc-links">${items.map((item, index) => `<a class="dr-toc-link" href="#${escapeHtml(item.id)}" data-dr-toc-link="${escapeHtml(item.id)}"><span class="dr-toc-num" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span><span class="dr-toc-label">${escapeHtml(item.label)}</span></a>`).join("")}</div>
    </nav>`;
      const nav = this.querySelector(".dr-toc");
      const linksHost = this.querySelector(".dr-toc-links");
      const links = Array.from(this.querySelectorAll(".dr-toc-link"));
      const targets = items.map((item) => ({ id: item.id, link: links.find((link) => link.dataset.drTocLink === item.id), element: document.getElementById(item.id) })).filter((entry) => entry.link && entry.element);
      if (!targets.length) {
        this.hidden = true;
        return;
      }
      let activeId = "";
      let ticking = false;
      let pinnedId = "";
      let pinTimer = 0;
      const setActive = (id, scrollLink = false) => {
        if (!id || id === activeId) return;
        activeId = id;
        for (const target of targets) {
          const active = target.id === id;
          target.link.classList.toggle("is-active", active);
          if (active) target.link.setAttribute("aria-current", "location");
          else target.link.removeAttribute("aria-current");
        }
        if (scrollLink) {
          const current = targets.find((target) => target.id === id)?.link;
          if (current && linksHost && linksHost.scrollWidth > linksHost.clientWidth + 2) {
            const left = current.offsetLeft - (linksHost.clientWidth - current.offsetWidth) / 2;
            linksHost.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
          }
        }
      };
      const update = () => {
        ticking = false;
        const threshold = nav.getBoundingClientRect().bottom + 56;
        let current = targets[0].id;
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
          const navBottom = nav.getBoundingClientRect().bottom;
          let bestVisible = -1;
          for (const target of targets) {
            const rect = target.element.getBoundingClientRect();
            const visible = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, navBottom));
            if (visible > bestVisible) {
              bestVisible = visible;
              current = target.id;
            }
          }
        } else {
          for (const target of targets) {
            if (target.element.getBoundingClientRect().top <= threshold) current = target.id;
            else break;
          }
        }
        setActive(current, true);
      };
      const armPinRelease = (delay = 200) => {
        clearTimeout(pinTimer);
        pinTimer = setTimeout(() => {
          pinnedId = "";
          pinTimer = 0;
        }, delay);
      };
      const onScroll = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          ticking = false;
          if (pinnedId) {
            armPinRelease();
            return;
          }
          update();
        });
      };
      const onResize = () => {
        activeId = "";
        pinnedId = "";
        clearTimeout(pinTimer);
        onScroll();
      };
      const scrollTopFor = (element) => {
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        const docTop = element.getBoundingClientRect().top + window.scrollY;
        const height = element.getBoundingClientRect().height;
        const margin = parseFloat(getComputedStyle(element).scrollMarginTop) || 56;
        const wanted = docTop - margin;
        if (wanted <= maxScroll) return Math.max(0, wanted);
        const topAtBottom = docTop - maxScroll;
        const bottomAtBottom = topAtBottom + height;
        const safeTop = nav.getBoundingClientRect().bottom + 6;
        if (topAtBottom >= safeTop && bottomAtBottom <= window.innerHeight + 1) return maxScroll;
        return Math.max(0, Math.min(maxScroll, docTop + height - window.innerHeight + 14));
      };
      for (const target of targets) target.link.addEventListener("click", (event) => {
        event.preventDefault();
        pinnedId = target.id;
        clearTimeout(pinTimer);
        pinTimer = setTimeout(() => {
          pinnedId = "";
          pinTimer = 0;
        }, 700);
        setActive(target.id, true);
        try {
          history.pushState(null, "", `#${target.id}`);
        } catch {
          window.location.hash = target.id;
        }
        const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: scrollTopFor(target.element), behavior: reduceMotion ? "auto" : "smooth" });
      });
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onResize, { passive: true });
      this.__cleanup = () => {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onResize);
        clearTimeout(pinTimer);
      };
      setActive(targets[0].id);
      requestAnimationFrame(update);
    }
    disconnectedCallback() {
      this.__cleanup?.();
      this.__cleanup = null;
      this.__drMounted = false;
    }
  };

  // drender-skill/src/runtime/components.js
  var uidCounter = 0;
  var nextId2 = (prefix) => `${prefix}-${++uidCounter}`;
  function readSpec3(element) {
    const script = element.querySelector('script[type="application/json"]');
    if (!script) return { error: '缺少 <script type="application/json"> 配置。' };
    try {
      const spec = JSON.parse(script.textContent || "{}");
      if (!spec || typeof spec !== "object" || Array.isArray(spec)) return { error: "配置必须是 JSON 对象。" };
      return { spec };
    } catch (error) {
      return { error: `JSON 配置无法解析：${error && error.message ? error.message : String(error)}` };
    }
  }
  function componentError(element, message) {
    const box = document.createElement("div");
    box.className = "dr-card dr-component-error";
    box.setAttribute("role", "alert");
    box.innerHTML = `<strong>组件配置有误</strong><span>${escapeHtml(message)}</span>`;
    element.replaceChildren(box);
  }
  function normalizeNotes(notes) {
    if (!notes) return [];
    const list = Array.isArray(notes) ? notes : [notes];
    return list.map((note) => {
      if (typeof note === "string") return { text: note };
      if (note && typeof note === "object") return note;
      return null;
    }).filter(Boolean).filter((note) => String(note.text ?? "").trim() !== "");
  }
  function renderNotes(notes) {
    const list = normalizeNotes(notes);
    if (!list.length) return "";
    const tones = /* @__PURE__ */ new Set(["info", "warning", "success", "source", "neutral"]);
    return `<footer class="dr-notes">
    <ul class="dr-notes-list">
      ${list.map((note) => {
      const tone = tones.has(note.tone) ? note.tone : "info";
      return `<li class="dr-note dr-note-${tone}"><span class="dr-note-dot" aria-hidden="true"></span><div class="dr-note-body">${note.label ? `<strong class="dr-note-label">${escapeHtml(note.label)}</strong>` : ""}<span>${escapeHtml(note.text)}</span></div></li>`;
    }).join("")}
    </ul>
  </footer>`;
  }
  function renderHeader({ kicker, title, subtitle, actions }, titleId) {
    return `<header class="dr-card-head">
    <div class="dr-card-heading">
      ${kicker ? `<div class="dr-kicker">${escapeHtml(kicker)}</div>` : ""}
      <h3 class="dr-card-title" id="${titleId}">${escapeHtml(title)}</h3>
      ${subtitle ? `<p class="dr-card-sub">${escapeHtml(subtitle)}</p>` : ""}
    </div>
    ${actions ? `<div class="dr-card-actions">${actions}</div>` : ""}
  </header>`;
  }
  function wireTabs(root, onChange) {
    const tabs = Array.from(root.querySelectorAll('[role="tab"]'));
    const enabledTabs = tabs.filter((tab) => !tab.disabled);
    if (!enabledTabs.length) return;
    const panels = new Map(Array.from(root.querySelectorAll('[role="tabpanel"]')).map((panel) => [panel.getAttribute("data-dr-panel"), panel]));
    const select = (name, focus) => {
      for (const tab of tabs) {
        const active = !tab.disabled && tab.getAttribute("data-dr-tab") === name;
        tab.setAttribute("aria-selected", active ? "true" : "false");
        tab.tabIndex = active ? 0 : -1;
        if (active && focus) tab.focus();
      }
      for (const [key, panel] of panels) panel.hidden = key !== name;
      if (typeof onChange === "function") onChange(name);
    };
    enabledTabs.forEach((tab, index) => {
      tab.addEventListener("click", () => select(tab.getAttribute("data-dr-tab")));
      tab.addEventListener("keydown", (event) => {
        const steps = { ArrowRight: 1, ArrowLeft: -1, Home: -index, End: enabledTabs.length - 1 - index };
        if (!(event.key in steps)) return;
        event.preventDefault();
        const next = enabledTabs[(index + steps[event.key] + enabledTabs.length) % enabledTabs.length];
        select(next.getAttribute("data-dr-tab"), true);
      });
    });
  }
  function wireCopy(root) {
    root.querySelectorAll("[data-dr-copy]").forEach((button) => {
      button.addEventListener("click", async () => {
        const scope = button.closest(".dr-sql, .dr-card, .dr-sql-panel") || root;
        const code = scope.querySelector(".dr-sql-panel code") || scope.querySelector("code");
        if (!code) return;
        const text = code.textContent || "";
        const resetLabel = button.dataset.drCopy || "复制";
        let copied = false;
        try {
          if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            copied = true;
          } else {
            throw new Error("clipboard unavailable");
          }
        } catch {
          try {
            const selection = window.getSelection();
            const range = document.createRange();
            range.selectNodeContents(code);
            selection.removeAllRanges();
            selection.addRange(range);
            copied = document.execCommand("copy");
          } catch {
            copied = false;
          }
        }
        button.textContent = copied ? "已复制" : "请手动复制";
        button.dataset.state = copied ? "copied" : "failed";
        clearTimeout(button.__drReset);
        button.__drReset = setTimeout(() => {
          button.textContent = resetLabel;
          delete button.dataset.state;
        }, 1800);
      });
    });
  }
  function chartAriaLabel(title, viz) {
    return viz && viz.ariaLabel ? String(viz.ariaLabel) : `${title} 可视化图表`;
  }
  var SQL_VIEWS = [
    { key: "visualization", name: "viz", label: "可视化" },
    { key: "data", name: "data", label: "数据" },
    { key: "sql", name: "sql", label: "SQL" }
  ];
  var SQL_VIEW_ALIASES = { visualization: "visualization", viz: "visualization", data: "data", sql: "sql" };
  var DrSqlElement = class extends HTMLElement {
    connectedCallback() {
      if (this.__drMounted) return;
      this.__drMounted = true;
      const { spec, error } = readSpec3(this);
      if (error) return componentError(this, error);
      const title = String(spec.title || "数据证据");
      const viz = spec.visualization && typeof spec.visualization === "object" ? spec.visualization : {};
      const data = spec.data && typeof spec.data === "object" ? spec.data : {};
      const rows = Array.isArray(data.rows) ? data.rows : [];
      const columns = Array.isArray(data.columns) && data.columns.length ? data.columns : void 0;
      const sql = spec.sql && typeof spec.sql === "object" ? spec.sql : {};
      const id = nextId2("dr-sql");
      const hasSql = typeof sql.code === "string" && sql.code.trim() !== "";
      const datasetName = String(data.dataset || sql.name || "");
      const dialect = String(sql.dialect || "sql");
      const rowCount = rows.length;
      if (spec.visualization !== void 0 && spec.visualization !== null && (typeof spec.visualization !== "object" || Array.isArray(spec.visualization))) return componentError(this, "visualization 必须是对象。");
      if (spec.visualization && typeof spec.visualization === "object" && !Array.isArray(spec.visualization) && !Object.keys(spec.visualization).length) return componentError(this, "visualization 不能是空对象；不需要图表时请省略该字段。");
      if (spec.data !== void 0 && spec.data !== null && (typeof spec.data !== "object" || Array.isArray(spec.data))) return componentError(this, "data 必须是对象。");
      if (spec.views === void 0 && spec.data !== void 0 && spec.data !== null && !rowCount) return componentError(this, "data.rows 至少需要一行。");
      if (spec.sql !== void 0 && spec.sql !== null && (typeof spec.sql !== "object" || Array.isArray(spec.sql))) return componentError(this, "sql 必须是对象。");
      if (sql.code !== void 0 && typeof sql.code !== "string") return componentError(this, "sql.code 必须是字符串。");
      const metaBits = [`<span>${rowCount.toLocaleString("zh-CN")} 行</span>`];
      if (data.updatedAt) metaBits.push(`<span>数据截至 ${escapeHtml(data.updatedAt)}</span>`);
      if (data.dataset) metaBits.push(`<span>数据集 <code>${escapeHtml(data.dataset)}</code></span>`);
      const hasViz = viz && !Array.isArray(viz) && Object.keys(viz).length > 0;
      const hasData = rowCount > 0;
      const available = { visualization: hasViz, data: hasData, sql: hasSql };
      let activeViews;
      if (spec.views !== void 0) {
        if (!Array.isArray(spec.views) || !spec.views.length) return componentError(this, 'views 必须是非空数组，例如 ["data", "sql"]。');
        const requested = /* @__PURE__ */ new Set();
        for (const raw of spec.views) {
          const key = SQL_VIEW_ALIASES[String(raw).toLowerCase()];
          if (!key) return componentError(this, `views 包含不支持的视图 "${raw}"，可用值为 visualization、data、sql。`);
          requested.add(key);
        }
        const missing = [...requested].filter((key) => !available[key]);
        if (missing.length) {
          const reason = missing.includes("visualization") && !hasViz ? "缺少 visualization 配置" : missing.includes("data") ? "缺少 data.rows 数据行" : "缺少 sql.code";
          return componentError(this, `views 请求了 ${missing.join("、")}，但${reason}。`);
        }
        activeViews = SQL_VIEWS.filter((view) => requested.has(view.key));
      } else {
        activeViews = SQL_VIEWS.filter((view) => available[view.key]);
      }
      if (!activeViews.length) return componentError(this, "至少需要提供 visualization、data 或 sql 之一。");
      const singleView = activeViews.length === 1;
      const activeNames = new Set(activeViews.map((view) => view.name));
      const tabButtons = activeViews.map((tab, index) => `<button type="button" class="dr-tab" role="tab" id="${id}-tab-${tab.name}" aria-controls="${id}-panel-${tab.name}" aria-selected="${index === 0 ? "true" : "false"}" tabindex="${index === 0 ? "0" : "-1"}" data-dr-tab="${tab.name}">${tab.label}</button>`).join("");
      const panelRole = (view, index) => singleView ? `role="region" aria-label="${escapeHtml(view.label)}"` : `role="tabpanel" aria-labelledby="${id}-tab-${view.name}"`;
      const panelAttrs = (view, index) => `id="${id}-panel-${view.name}" ${panelRole(view, index)} data-dr-panel="${view.name}"${index === 0 ? "" : " hidden"}`;
      const tabbar = singleView ? "" : `<div class="dr-tabs-bar">
        <div class="dr-tabs" role="tablist" aria-label="${escapeHtml(title)} 视图切换">${tabButtons}</div>
        <div class="dr-tabs-note">${spec.revision ? escapeHtml(spec.revision) : ""}</div>
      </div>`;
      const headerActions = singleView && spec.revision ? `<span class="dr-single-revision">${escapeHtml(spec.revision)}</span>` : "";
      this.innerHTML = `<section class="dr-card dr-sql" aria-labelledby="${id}-title" data-dr-views="${activeViews.map((view) => view.name).join(" ")}">
      ${renderHeader({ kicker: spec.kicker, title, subtitle: spec.subtitle, actions: headerActions }, `${id}-title`)}
      ${tabbar}
      <div class="dr-tab-panels">
        ${hasViz && activeNames.has("viz") ? `<div class="dr-tab-panel dr-viz-panel" ${panelAttrs(activeViews.find((view) => view.name === "viz"), activeViews.findIndex((view) => view.name === "viz"))}>
          <div class="dr-chart-canvas" data-dr-chart-canvas role="img" aria-label="${escapeHtml(chartAriaLabel(title, viz))}"></div>
        </div>` : ""}
        ${hasData && activeNames.has("data") ? `<div class="dr-tab-panel" ${panelAttrs(activeViews.find((view) => view.name === "data"), activeViews.findIndex((view) => view.name === "data"))}>
          <div class="dr-data-meta">${metaBits.join("")}<span class="dr-data-sort-hint">点击列名可排序</span></div>
          <div data-dr-table-host></div>
        </div>` : ""}
        ${hasSql && activeNames.has("sql") ? `<div class="dr-tab-panel" ${panelAttrs(activeViews.find((view) => view.name === "sql"), activeViews.findIndex((view) => view.name === "sql"))}>
          <div class="dr-sql-panel">
            <div class="dr-sql-bar">
              <span class="dr-sql-dialect">${escapeHtml(dialect)}</span>
              <span class="dr-sql-label">${escapeHtml(sql.label || (datasetName ? `源端取数 SQL · ${datasetName}` : "源端取数 SQL"))}</span>
              <button type="button" class="dr-copy-btn" data-dr-copy="复制 SQL" aria-label="复制 SQL">复制 SQL</button>
            </div>
            <pre class="dr-code" tabindex="0"><code class="language-sql">${highlightSql(sql.code)}</code></pre>
          </div>
        </div>` : ""}
      </div>
      ${renderNotes(spec.notes)}
    </section>`;
      const root = this.querySelector(".dr-sql");
      if (activeNames.has("viz")) {
        const canvas = root.querySelector("[data-dr-chart-canvas]");
        renderChart(canvas, viz, rows);
      }
      if (activeNames.has("data")) {
        const tableHost = root.querySelector("[data-dr-table-host]");
        mountTable(tableHost, {
          columns,
          rows,
          caption: `${title} 数据`,
          maxHeight: Number(data.maxHeight) || 360
        });
      }
      if (!singleView) {
        wireTabs(root, (name) => {
          if (name === "viz") requestAnimationFrame(() => refreshCharts());
        });
      }
      if (activeNames.has("sql")) wireCopy(root);
      this.__drRoot = root;
    }
    disconnectedCallback() {
      try {
        disposeChart(this.__drRoot?.querySelector("[data-dr-chart-canvas]"));
      } catch {
      }
    }
  };
  var DrChartElement = class extends HTMLElement {
    connectedCallback() {
      if (this.__drMounted) return;
      this.__drMounted = true;
      const { spec, error } = readSpec3(this);
      if (error) return componentError(this, error);
      const title = String(spec.title || "数据图表");
      const id = nextId2("dr-chart");
      const data = spec.data && typeof spec.data === "object" ? spec.data : {};
      const rows = Array.isArray(data.rows) ? data.rows : Array.isArray(spec.rows) ? spec.rows : [];
      const visualization = spec.visualization && typeof spec.visualization === "object" ? spec.visualization : spec.chart || {};
      const height = Number(visualization.height) || Number(spec.height) || 300;
      this.innerHTML = `<section class="dr-card dr-chart-card" aria-labelledby="${id}-title">
      ${renderHeader({ kicker: spec.kicker, title, subtitle: spec.subtitle }, `${id}-title`)}
      <div class="dr-chart-body">
        <div class="dr-chart-canvas" data-dr-chart-host role="img" aria-label="${escapeHtml(chartAriaLabel(title, visualization))}" style="height:${height}px"></div>
        ${spec.caption ? `<p class="dr-chart-caption">${escapeHtml(spec.caption)}</p>` : ""}
      </div>
      ${renderNotes(spec.notes)}
    </section>`;
      renderChart(this.querySelector("[data-dr-chart-host]"), visualization, rows);
      this.__drRoot = this.querySelector(".dr-chart-card");
    }
    disconnectedCallback() {
      try {
        disposeChart(this.querySelector("[data-dr-chart-host]"));
      } catch {
      }
    }
  };
  function toCsv(rows, columns) {
    const list = Array.isArray(columns) && columns.length ? columns : Object.keys(rows[0] || {}).map((key) => ({ key, label: key }));
    const cell = (value) => {
      const text = value === null || value === void 0 ? "" : String(value);
      return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };
    const head = list.map((column) => cell(column.label ?? column.key)).join(",");
    return `\uFEFF${[head, ...rows.map((row) => list.map((column) => cell(row[column.key])).join(","))].join("\r\n")}`;
  }
  var DrTableElement = class extends HTMLElement {
    connectedCallback() {
      if (this.__drMounted) return;
      this.__drMounted = true;
      const { spec, error } = readSpec3(this);
      if (error) return componentError(this, error);
      const title = String(spec.title || "数据明细");
      const id = nextId2("dr-table");
      const rows = (Array.isArray(spec.rows) ? spec.rows : Array.isArray(spec.data?.rows) ? spec.data.rows : []).filter((row) => row && typeof row === "object");
      const columns = Array.isArray(spec.columns) && spec.columns.length ? spec.columns : Array.isArray(spec.data?.columns) && spec.data.columns.length ? spec.data.columns : void 0;
      const exportable = spec.exportable !== false;
      const meta = [`<span>共 ${rows.length.toLocaleString("zh-CN")} 行</span>`];
      if (spec.dataset) meta.push(`<span>数据集 <code>${escapeHtml(spec.dataset)}</code></span>`);
      if (spec.updatedAt) meta.push(`<span>数据截至 ${escapeHtml(spec.updatedAt)}</span>`);
      const actions = exportable ? `<div class="dr-table-actions"><button type="button" class="dr-table-action" data-dr-table-export="csv">导出 CSV</button><button type="button" class="dr-table-action" data-dr-table-export="clipboard">复制表格</button></div>` : "";
      this.innerHTML = `<section class="dr-card dr-table-card" aria-labelledby="${id}-title">
      ${renderHeader({ kicker: spec.kicker, title, subtitle: spec.subtitle }, `${id}-title`)}
      <div class="dr-table-body">
        <div class="dr-table-toolbar"><div class="dr-data-meta">${meta.join("")}<span class="dr-data-sort-hint">点击列名可排序</span></div>${actions}</div>
        <p class="dr-table-status" role="status" aria-live="polite"></p>
        <div data-dr-table-host></div>
      </div>
      ${renderNotes(spec.notes)}
    </section>`;
      mountTable(this.querySelector("[data-dr-table-host]"), {
        columns,
        rows,
        caption: title,
        maxHeight: Number(spec.maxHeight) || 420,
        defaultSort: spec.defaultSort
      });
      const status = this.querySelector(".dr-table-status");
      const announce = (message) => {
        if (status) {
          status.textContent = message;
          clearTimeout(status.__drTimer);
          status.__drTimer = setTimeout(() => {
            status.textContent = "";
          }, 3200);
        }
      };
      this.querySelectorAll("[data-dr-table-export]").forEach((button) => {
        button.addEventListener("click", async () => {
          if (!rows.length) return;
          const csv = toCsv(rows, columns);
          if (button.dataset.drTableExport === "clipboard") {
            try {
              if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(csv.replace(/^\uFEFF/, ""));
                announce(`已复制 ${rows.length} 行到剪贴板。`);
                return;
              }
              throw new Error("clipboard unavailable");
            } catch {
              announce("当前环境无法写入剪贴板，请改用导出 CSV。");
              return;
            }
          }
          try {
            const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `${title}.csv`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 2e3);
            announce(`已导出 ${rows.length} 行 CSV。`);
          } catch {
            announce("导出失败，请更换浏览器重试。");
          }
        });
      });
      this.__drRoot = this.querySelector(".dr-table-card");
    }
    disconnectedCallback() {
      const status = this.querySelector(".dr-table-status");
      if (status?.__drTimer) clearTimeout(status.__drTimer);
    }
  };
  var DrTriageElement = class extends HTMLElement {
    connectedCallback() {
      if (this.__drMounted) return;
      this.__drMounted = true;
      const { spec, error } = readSpec3(this);
      if (error) return componentError(this, error);
      const templates = /* @__PURE__ */ new Map();
      for (const template of this.querySelectorAll("template[data-dr-triage-view]")) {
        const key = template.getAttribute("data-dr-triage-view");
        if (key && !templates.has(key)) templates.set(key, template.content.cloneNode(true));
      }
      this.innerHTML = '<section class="dr-triage"></section>';
      this.__drRoot = this.querySelector(".dr-triage");
      mountTriage(this.__drRoot, spec, { templates });
    }
    disconnectedCallback() {
      try {
        this.__drRoot?.__drTriage?.destroy?.();
      } catch {
      }
    }
  };
  var DrTestmapElement = class extends HTMLElement {
    connectedCallback() {
      if (this.__drMounted) return;
      this.__drMounted = true;
      const { spec, error } = readSpec3(this);
      if (error) return componentError(this, error);
      mountTestmap(this, spec);
      this.__drRoot = this.querySelector(".dr-testmap") || this;
    }
    disconnectedCallback() {
      try {
        this.__drRoot?.__drTestmap?.destroy?.();
      } catch {
      }
    }
  };
  if (typeof window !== "undefined" && typeof customElements !== "undefined") {
    const definitions = [
      ["dr-sql", DrSqlElement],
      ["dr-chart", DrChartElement],
      ["dr-table", DrTableElement],
      ["dr-triage", DrTriageElement],
      ["dr-testmap", DrTestmapElement],
      ["dr-metric", DrMetricElement],
      ["dr-kpi", DrKpiElement],
      ["dr-ranking", DrRankingElement],
      ["dr-pivot", DrPivotElement],
      ["dr-findings", DrFindingsElement],
      ["dr-provenance", DrProvenanceElement],
      ["dr-quality", DrQualityElement],
      ["dr-code", DrCodeElement],
      ["dr-mermaid", DrMermaidElement],
      ["dr-infographic", DrInfographicElement],
      ["dr-t8", DrT8Element],
      ["dr-excalidraw", DrExcalidrawElement],
      ["dr-toc", DrTocElement]
    ];
    for (const [name, ctor] of definitions) {
      if (!customElements.get(name)) customElements.define(name, ctor);
    }
  }
})();
