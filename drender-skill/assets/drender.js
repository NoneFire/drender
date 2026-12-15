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
  var FONT3 = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif';
  var TONE = {
    blue: { line: "#3B82F6", chipBg: "#EFF6FF", chipStroke: "#DBEAFE", text: "#1D4ED8", dot: "#3B82F6" },
    green: { line: "#059669", chipBg: "#ECFDF5", chipStroke: "#A7F3D0", text: "#047857", dot: "#10B981" },
    gray: { line: "#CBD5E1", chipBg: "#F1F5F9", chipStroke: "#E2E8F0", text: "#64748B", dot: "#94A3B8" }
  };
  var LEAF = {
    gray: {
      fill: "#FFFFFF",
      stroke: "#E2E8F0",
      lineWidth: 1.2,
      opacity: 0.94,
      title: "#475569",
      titleSize: 13,
      titleWeight: 600,
      core: "#64748B",
      coreWeight: 400,
      verdict: "#94A3B8",
      verdictWeight: 400,
      verdictSize: 11,
      pillBg: "#F1F5F9",
      pillText: "#64748B",
      pillWeight: 600,
      pill: "已剪枝",
      pillW: 48
    },
    blue: {
      fill: "#EFF6FF",
      stroke: "#60A5FA",
      lineWidth: 1.5,
      opacity: 1,
      title: "#1E3A8A",
      titleSize: 13,
      titleWeight: 700,
      core: "#1D4ED8",
      coreWeight: 500,
      verdict: "#2563EB",
      verdictWeight: 500,
      verdictSize: 11,
      pillBg: "#DBEAFE",
      pillText: "#1D4ED8",
      pillWeight: 700,
      pill: "未剪枝",
      pillW: 48
    },
    green: {
      fill: "#ECFDF5",
      stroke: "#10B981",
      lineWidth: 1.6,
      opacity: 1,
      title: "#064E3B",
      titleSize: 13.2,
      titleWeight: 700,
      core: "#065F46",
      coreWeight: 600,
      verdict: "#047857",
      verdictWeight: 500,
      verdictSize: 11.2,
      pillBg: "#D1FAE5",
      pillText: "#047857",
      pillWeight: 700,
      pill: "根因块",
      pillW: 52,
      shadowColor: "rgba(5, 150, 105, 0.16)",
      shadowBlur: 10,
      shadowOffsetY: 3
    }
  };
  var TOP = 12;
  var GAP = 9;
  var measureContext;
  function measure(text, size, weight = 400) {
    if (!measureContext) measureContext = document.createElement("canvas").getContext("2d");
    measureContext.font = `${weight} ${size}px ${FONT3}`;
    return measureContext.measureText(String(text ?? "")).width;
  }
  function normalizeTree(spec) {
    let counter = 0;
    const visit = (raw) => {
      const node = { ...raw };
      node.id = String(node.id ?? `triage-node-${++counter}`);
      node.children = Array.isArray(node.children) ? node.children.map(visit) : [];
      return node;
    };
    return visit(spec.root || { label: spec.title || "排查树", children: [] });
  }
  function createLayout(root, selectedId) {
    const rows = [];
    const byId = /* @__PURE__ */ new Map();
    const topRef = { value: TOP };
    function walk(node, depth, parent) {
      const hasChildren = node.children.length > 0;
      const kind = depth === 0 ? "root" : hasChildren ? "internal" : "leaf";
      const top = topRef.value;
      const base = { id: node.id, node, kind, depth, top, parent, children: [], selected: node.id === selectedId };
      let tone = "blue";
      if (kind === "root") tone = "blue";
      else if (kind === "internal") tone = node.status === "pruned" ? "gray" : node.children.some((child) => child.status === "root-cause") ? "green" : "blue";
      else if (node.status === "root-cause") tone = "green";
      else if (node.status === "pruned") tone = "gray";
      else tone = "blue";
      if (kind === "root") {
        const title = String(node.label ?? "");
        const delta = node.delta ? String(node.delta) : "";
        const titleW = measure(title, 12, 600);
        const pillW = Math.max(170, Math.ceil(titleW + 30));
        const deltaW = delta ? Math.ceil(measure(delta, 11.5, 600)) + 24 : 0;
        const width = pillW + (delta ? 10 + deltaW : 0);
        Object.assign(base, {
          left: 24,
          width,
          height: 26,
          pillW,
          deltaW,
          title,
          delta,
          spineX: 46,
          anchorY: top + 13,
          trunkStart: top + 26,
          tone
        });
      } else if (kind === "internal") {
        const title = String(node.label ?? "");
        const originalSummary = String(node.summary ?? "");
        const summary = tone === "gray" && originalSummary && !originalSummary.startsWith("↳") ? `↳ ${originalSummary}` : originalSummary;
        const titleW = measure(title, 13, tone === "gray" ? 500 : 600);
        const summaryW = Math.ceil(measure(summary, 11.5, tone === "gray" ? 500 : 600));
        const chipW = summaryW + 24;
        if (parent) base.left = parent.spineX + 22;
        const width = Math.ceil(titleW + 10 + chipW + 4);
        Object.assign(base, {
          left: base.left,
          width,
          height: 26,
          title,
          titleW,
          summary,
          summaryW,
          chipW,
          tone: tone === "gray" ? "gray" : tone === "green" ? "green" : "blue",
          spineX: base.left + 16,
          anchorY: top + 13,
          trunkStart: tone === "gray" ? top + 13 : top + 24
        });
      } else {
        const toneKey = tone === "green" ? "green" : tone === "blue" ? "blue" : "gray";
        const look = LEAF[toneKey];
        if (parent) base.left = parent.spineX + 22;
        const title = String(node.label ?? "");
        const core = node.core ? `核心数据：${node.core}` : "";
        let verdict = "";
        if (toneKey === "green") verdict = node.verdict ? `剪枝状态：${node.verdict}` : "";
        else if (toneKey === "gray") verdict = node.verdict ? `剪枝结论：${node.verdict}` : "";
        else verdict = node.verdict ? `核验状态：${node.verdict}` : "";
        const height = toneKey === "green" ? 72 : 62;
        const titleW = measure(title, look.titleSize, look.titleWeight);
        const coreW = core ? measure(core, 11.5, look.coreWeight) : 0;
        const verdictW = verdict ? measure(verdict, look.verdictSize, look.verdictWeight) : 0;
        const autoWidth = Math.ceil(Math.max(280, 13 + titleW + 11 + look.pillW + 13, coreW + 27, verdictW + 27));
        const width = Number.isFinite(Number(node.width)) ? Math.max(240, Number(node.width)) : autoWidth;
        Object.assign(base, {
          left: base.left,
          width,
          height,
          title,
          core,
          verdict,
          titleW,
          tone: toneKey,
          spineX: base.left + 16,
          anchorY: top + height / 2
        });
      }
      topRef.value = top + base.height + GAP;
      rows.push(base);
      byId.set(base.id, base);
      if (parent) parent.children.push(base);
      for (const child of node.children) walk(child, depth + 1, base);
      if (base.children.length) base.trunkEnd = base.children[base.children.length - 1].anchorY;
      return base;
    }
    walk(root, 0, null);
    return { rows, byId, height: Math.ceil(topRef.value - GAP + 16) };
  }
  function statusLabel(row) {
    if (row.kind === "root") return "根节点";
    if (row.kind === "internal") return row.node.status === "pruned" ? "已剪枝分支" : "活跃分支";
    if (row.node.status === "root-cause") return "根因块";
    return row.node.status === "pruned" ? "已剪枝" : "未剪枝（活跃）";
  }
  function srSummary(rows, selectedId) {
    return rows.map((row) => {
      const node = row.node;
      const status = statusLabel(row);
      const indent = "　".repeat(Math.max(0, row.depth));
      const extras = row.kind === "internal" ? `：${row.summary || ""}` : row.kind === "leaf" ? `。${row.core || ""}。${row.verdict || ""}` : row.delta ? `（${row.delta}）` : "";
      const selected = row.id === selectedId ? "【当前选中】" : "";
      return `${indent}- ${selected}${row.title || node.label}（${status}）${extras}`;
    }).join("\n");
  }
  var registered = false;
  function ensureRegistered(G6) {
    if (registered) return;
    registered = true;
    class DrTriageNode extends G6.BaseNode {
      drawKeyShape(attributes, container) {
        const a = attributes;
        const W = a.boxW;
        const H = a.boxH;
        const rx = (absoluteX) => absoluteX - a.x;
        const ry = (absoluteY) => absoluteY - a.y;
        const boxLeft = rx(a.absLeft);
        const boxTop = ry(a.absTop);
        const tone = TONE[a.tone] || TONE.blue;
        const upsert = (name, type, style) => type === false ? this.upsert(name, "rect", false, container) : this.upsert(name, type, style, container);
        const cursor = a.selectable ? "pointer" : "default";
        if (a.selected) {
          const ring = a.kind === "root" ? { left: a.absLeft - 4, top: a.absTop - 4, width: W + 8, height: H + 8, radius: 11, fill: "rgba(59,130,246,0.08)" } : a.kind === "internal" ? { left: a.absLeft - 8, top: a.absTop - 4, width: W + 16, height: H + 8, radius: 9, fill: "rgba(59,130,246,0.07)" } : { left: a.absLeft - 4, top: a.absTop - 4, width: W + 8, height: H + 8, radius: 12, fill: "rgba(59,130,246,0.05)" };
          upsert("selection", "rect", {
            x: rx(ring.left),
            y: ry(ring.top),
            width: ring.width,
            height: ring.height,
            radius: ring.radius,
            fill: ring.fill,
            stroke: "#2563EB",
            lineWidth: 1.8,
            pointerEvents: "none"
          });
        }
        if (a.kind !== "root" && Number.isFinite(a.parentSpine)) {
          const y = a.anchorY;
          const startX = a.parentSpine;
          const endX = a.kind === "leaf" ? a.absLeft : a.absLeft - 6;
          const curve = 7;
          const d = `M ${rx(startX)} ${ry(y - curve)} Q ${rx(startX)} ${ry(y)} ${rx(startX + curve)} ${ry(y)} L ${rx(endX)} ${ry(y)}`;
          upsert("connector-in", "path", {
            d,
            stroke: tone.line,
            lineWidth: a.tone === "gray" ? 1.6 : 1.9,
            lineCap: "round",
            lineJoin: "round",
            fill: "none",
            opacity: a.tone === "gray" ? 0.9 : 1,
            pointerEvents: "none"
          });
        }
        if (Number.isFinite(a.trunkEnd) && a.trunkEnd > (a.trunkStart ?? 0)) {
          const trunkTone = a.kind === "root" ? TONE.blue : tone;
          const d = `M ${rx(a.spineX)} ${ry(a.trunkStart)} L ${rx(a.spineX)} ${ry(a.trunkEnd)}`;
          upsert("trunk", "path", {
            d,
            stroke: trunkTone.line,
            lineWidth: a.kind === "internal" && a.tone === "gray" ? 1.6 : 1.9,
            lineCap: "round",
            fill: "none",
            opacity: a.tone === "gray" ? 0.88 : 0.95,
            pointerEvents: "none"
          });
        } else {
          upsert("trunk", false);
        }
        if (a.kind === "root") {
          upsert("key", "rect", {
            x: boxLeft,
            y: boxTop,
            width: W,
            height: H,
            radius: 8,
            fill: "rgba(0,0,0,0.001)",
            stroke: "transparent",
            lineWidth: 0,
            cursor
          });
          upsert("pill", "rect", {
            x: boxLeft,
            y: boxTop,
            width: a.pillW,
            height: 26,
            radius: 8,
            fill: "#0F172A",
            cursor,
            shadowColor: "rgba(15,23,42,0.16)",
            shadowBlur: 8,
            shadowOffsetY: 2
          });
          upsert("title", "text", {
            x: rx(a.absLeft + 14),
            y: ry(a.absTop + 13),
            text: a.title,
            fill: "#FFFFFF",
            fontSize: 12,
            fontWeight: 600,
            fontFamily: FONT3,
            textBaseline: "middle",
            textAlign: "left",
            cursor
          });
          if (a.delta && a.deltaW) {
            const deltaLeft = a.absLeft + a.pillW + 10;
            upsert("delta-bg", "rect", {
              x: rx(deltaLeft),
              y: ry(a.absTop),
              width: a.deltaW,
              height: 26,
              radius: 8,
              fill: "#FEF2F2",
              stroke: "#FECACA",
              lineWidth: 1,
              cursor
            });
            upsert("delta", "text", {
              x: rx(deltaLeft + a.deltaW / 2),
              y: ry(a.absTop + 13),
              text: a.delta,
              fill: "#DC2626",
              fontSize: 11.5,
              fontWeight: 600,
              fontFamily: FONT3,
              textBaseline: "middle",
              textAlign: "center",
              cursor
            });
          } else {
            upsert("delta", false);
          }
          upsert("pill-bg", false);
          upsert("pill-text", false);
          upsert("summary", false);
          upsert("summary-bg", false);
          upsert("summary-dot", false);
          upsert("underline", false);
          upsert("core", false);
          upsert("verdict", false);
          return this.getShape("key");
        }
        if (a.kind === "internal") {
          upsert("key", "rect", {
            x: boxLeft,
            y: boxTop,
            width: W,
            height: H,
            radius: 6,
            fill: "rgba(0,0,0,0.001)",
            stroke: "transparent",
            lineWidth: 0,
            cursor
          });
          upsert("pill", false);
          upsert("pill-bg", false);
          upsert("pill-text", false);
          upsert("core", false);
          upsert("verdict", false);
          upsert("delta", false);
          upsert("delta-bg", false);
          const centerY = a.absTop + 13;
          upsert("title", "text", {
            x: rx(a.absLeft),
            y: ry(centerY),
            text: a.title,
            fill: a.tone === "gray" ? "#475569" : "#0F172A",
            fontSize: 13,
            fontWeight: a.tone === "gray" ? 500 : 600,
            fontFamily: FONT3,
            textBaseline: "middle",
            textAlign: "left",
            cursor
          });
          const chipLeft = a.absLeft + a.titleW + 10;
          upsert("summary-bg", "rect", {
            x: rx(chipLeft),
            y: ry(a.absTop + 2.5),
            width: a.chipW,
            height: 21,
            radius: 6.5,
            fill: tone.chipBg,
            stroke: tone.chipStroke,
            lineWidth: 1,
            cursor
          });
          upsert("summary-dot", "circle", {
            cx: rx(chipLeft + 10),
            cy: ry(centerY),
            r: 2.4,
            fill: tone.dot,
            cursor
          });
          upsert("summary", "text", {
            x: rx(chipLeft + 16),
            y: ry(centerY),
            text: a.summary,
            fill: tone.text,
            fontSize: 11.5,
            fontWeight: a.tone === "gray" ? 500 : 600,
            fontFamily: FONT3,
            textBaseline: "middle",
            textAlign: "left",
            cursor
          });
          upsert("underline", false);
          return this.getShape("key");
        }
        const look = LEAF[a.tone] || LEAF.gray;
        const opacity = look.opacity;
        const keyStyle = {
          x: boxLeft,
          y: boxTop,
          width: W,
          height: H,
          radius: a.tone === "green" ? 10 : 9,
          fill: look.fill,
          stroke: look.stroke,
          lineWidth: look.lineWidth,
          opacity,
          cursor
        };
        if (look.shadowColor) {
          keyStyle.shadowColor = look.shadowColor;
          keyStyle.shadowBlur = look.shadowBlur;
          keyStyle.shadowOffsetY = look.shadowOffsetY;
        }
        upsert("key", "rect", keyStyle);
        upsert("pill", false);
        upsert("delta", false);
        upsert("summary", false);
        upsert("underline", false);
        upsert("summary-bg", false);
        upsert("summary-dot", false);
        const padX = 13;
        const isRootCause = a.tone === "green";
        const titleY = a.absTop + (isRootCause ? 18.5 : 17.5);
        const coreY = a.absTop + (isRootCause ? 38 : 34.5);
        const verdictY = a.absTop + (isRootCause ? 56 : 50);
        const pillY = titleY;
        const pillLeft = a.absLeft + W - 12 - look.pillW;
        upsert("pill-bg", "rect", {
          x: rx(pillLeft),
          y: ry(pillY - 9.5),
          width: look.pillW,
          height: 19,
          radius: 6,
          fill: look.pillBg,
          opacity,
          cursor
        });
        upsert("pill-text", "text", {
          x: rx(pillLeft + look.pillW / 2),
          y: ry(pillY),
          text: look.pill,
          fill: look.pillText,
          fontSize: 10.5,
          fontWeight: look.pillWeight,
          fontFamily: FONT3,
          textAlign: "center",
          textBaseline: "middle",
          opacity,
          cursor
        });
        upsert("title", "text", {
          x: rx(a.absLeft + padX),
          y: ry(titleY),
          text: a.title,
          fill: look.title,
          fontSize: look.titleSize,
          fontWeight: look.titleWeight,
          fontFamily: FONT3,
          textAlign: "left",
          textBaseline: "middle",
          opacity,
          cursor
        });
        if (a.core) {
          upsert("core", "text", {
            x: rx(a.absLeft + padX),
            y: ry(coreY),
            text: a.core,
            fill: look.core,
            fontSize: 11.5,
            fontWeight: look.coreWeight,
            fontFamily: FONT3,
            textAlign: "left",
            textBaseline: "middle",
            opacity,
            cursor
          });
        } else {
          upsert("core", false);
        }
        if (a.verdict) {
          upsert("verdict", "text", {
            x: rx(a.absLeft + padX),
            y: ry(verdictY),
            text: a.verdict,
            fill: look.verdict,
            fontSize: look.verdictSize,
            fontWeight: look.verdictWeight,
            fontFamily: FONT3,
            textAlign: "left",
            textBaseline: "middle",
            opacity,
            cursor
          });
        } else {
          upsert("verdict", false);
        }
        return this.getShape("key");
      }
    }
    G6.register(G6.ExtensionCategory.NODE, "dr-triage-node", DrTriageNode);
  }
  function mountTriage(element, rawSpec) {
    const G6 = window.G6;
    const spec = rawSpec || {};
    const graphHost = element.querySelector(".dr-triage-canvas");
    if (!graphHost) return void 0;
    if (!G6 || !G6.Graph) {
      graphHost.innerHTML = '<div class="dr-component-error">画布运行时尚未加载（缺少 AntV G6）。请用 drender-skill 的 compose 脚本合成页面。</div>';
      return void 0;
    }
    ensureRegistered(G6);
    const root = normalizeTree(spec);
    const selectable = spec.selectable !== false && spec.interactive !== false;
    const live = element.querySelector("[data-dr-triage-live]");
    const summaryNode = element.querySelector("[data-dr-triage-summary]");
    const selectionNode = element.querySelector("[data-dr-triage-selection]");
    const inspector = element.querySelector("[data-dr-triage-inspector]");
    const idleSelectionText = selectionNode ? selectionNode.textContent : "";
    let rows = [];
    let graph;
    let destroyed = false;
    let selectedId = null;
    const field = (label, value) => `<div class="dr-insp-field"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value || "—")}</dd></div>`;
    const writeInspector = () => {
      if (!inspector) return;
      const row = rows.find((candidate) => candidate.id === selectedId);
      const options = rows.map((candidate) => `<option value="${escapeHtml(candidate.id)}"${candidate.id === selectedId ? " selected" : ""}>${escapeHtml(candidate.title)}</option>`).join("");
      const keyboard = selectable ? `<label class="dr-triage-kbd"><span>键盘选择节点</span><select data-dr-triage-kbd-select aria-label="选择排查树节点"><option value="">— 未选择 —</option>${options}</select></label>` : "";
      if (!row) {
        const pruned = rows.filter((candidate) => candidate.kind === "leaf" && candidate.node.status === "pruned").length;
        const rootCause = rows.filter((candidate) => candidate.node.status === "root-cause").length;
        inspector.innerHTML = `<div class="dr-triage-insp-kicker">节点详情</div>
        <p class="dr-triage-insp-lead">点击左侧节点查看数据快照</p>
        <p class="dr-triage-insp-desc">选中只会高亮节点并在这里显示它的信息，不会改变任何状态或剪枝结论。</p>
        <div class="dr-triage-insp-stats">
          <div><strong>${rows.length}</strong><span>节点总数</span></div>
          <div><strong>${pruned}</strong><span>已剪枝</span></div>
          <div><strong>${rootCause}</strong><span>根因块</span></div>
        </div>${keyboard}`;
        return;
      }
      const badge = row.tone === "green" ? "green" : row.tone === "gray" ? "neutral" : "blue";
      let fields = "";
      if (row.kind === "root") fields = field("现象摘要", row.delta) + field("节点层级", "根节点");
      else if (row.kind === "internal") fields = field("结论摘要", row.node.summary) + field("节点层级", "中间层级");
      else {
        const verdictLabel = row.tone === "green" ? "剪枝状态" : row.tone === "gray" ? "剪枝结论" : "核验状态";
        fields = field("核心数据", row.node.core) + field(verdictLabel, row.node.verdict) + field("节点层级", "叶子节点");
      }
      inspector.innerHTML = `<div class="dr-triage-insp-kicker">节点详情</div>
      <p class="dr-triage-insp-title">${escapeHtml(row.title)}</p>
      <div class="dr-triage-insp-meta"><span class="dr-badge dr-badge-${badge}"><span class="dr-badge-dot"></span>${escapeHtml(statusLabel(row))}</span></div>
      <dl class="dr-triage-insp-fields">${fields}</dl>
      <p class="dr-triage-insp-note">仅查看：选中不会修改该节点的状态、结论或布局。</p>${keyboard}`;
    };
    const writeSelectionText = () => {
      const row = rows.find((candidate) => candidate.id === selectedId);
      if (selectionNode) selectionNode.textContent = row ? `已选中：${row.title}（${statusLabel(row)}）` : idleSelectionText;
      if (summaryNode) summaryNode.textContent = `数据排查树文字版（只读，状态来自数据快照）：
${srSummary(rows, selectedId)}`;
      writeInspector();
    };
    inspector?.addEventListener("change", async (event) => {
      const selectEl = event.target.closest?.("[data-dr-triage-kbd-select]");
      if (!selectEl) return;
      const id = selectEl.value;
      if (id) await select(id);
      else await clearSelection();
      inspector.querySelector("[data-dr-triage-kbd-select]")?.focus();
    });
    inspector?.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && selectedId !== null) {
        event.preventDefault();
        clearSelection();
      }
    });
    const render = async () => {
      if (destroyed) return;
      const layout = createLayout(root, selectedId);
      rows = layout.rows;
      const height = layout.height;
      graphHost.style.height = `${height}px`;
      const width = Math.max(720, graphHost.clientWidth || 824);
      const nodes = rows.map((row) => ({
        id: row.id,
        style: {
          x: row.left + row.width / 2,
          y: row.top + row.height / 2,
          boxW: row.width,
          boxH: row.height,
          absLeft: row.left,
          absTop: row.top,
          kind: row.kind,
          tone: row.tone,
          selected: row.id === selectedId,
          selectable,
          title: row.title,
          delta: row.delta,
          summary: row.summary,
          core: row.core,
          verdict: row.verdict,
          pillW: row.pillW || 48,
          deltaW: row.deltaW,
          titleW: row.titleW,
          chipW: row.chipW,
          parentSpine: row.parent ? row.parent.spineX : void 0,
          spineX: row.spineX,
          anchorY: row.anchorY,
          trunkStart: row.trunkStart,
          trunkEnd: row.trunkEnd,
          label: false,
          halo: false,
          icon: false,
          badge: false,
          port: false
        }
      }));
      if (graph) {
        try {
          graph.destroy();
        } catch {
        }
        graph = void 0;
        graphHost.replaceChildren();
      }
      graph = new G6.Graph({
        container: graphHost,
        width,
        height,
        autoFit: false,
        padding: 0,
        zoom: 1,
        animation: false,
        data: { nodes },
        node: { type: "dr-triage-node" },
        behaviors: []
      });
      graph.on("node:click", (event) => {
        const id = event?.target?.id ?? event?.target?.getAttribute?.("id");
        if (id) select(String(id));
      });
      graph.on("canvas:click", () => {
        if (selectedId !== null) clearSelection();
      });
      await graph.render();
      graphHost.querySelectorAll("canvas").forEach((canvas) => {
        canvas.tabIndex = -1;
        canvas.setAttribute("aria-hidden", "true");
      });
      writeSelectionText();
    };
    const select = async (id) => {
      if (!selectable || destroyed) return;
      const row = rows.find((candidate) => candidate.id === id);
      if (!row || selectedId === id) return;
      selectedId = id;
      if (live) live.textContent = `已选中：${row.title}（${statusLabel(row)}）`;
      await render();
      element.dispatchEvent(new CustomEvent("dr-triage-select", {
        bubbles: true,
        detail: { id: row.id, label: row.title, status: row.node.status, tone: row.tone, kind: row.kind, node: row.node }
      }));
    };
    const clearSelection = async () => {
      if (destroyed || selectedId === null) return;
      const previous = selectedId;
      selectedId = null;
      if (live) live.textContent = "已取消选择";
      await render();
      element.dispatchEvent(new CustomEvent("dr-triage-select", {
        bubbles: true,
        detail: { id: null, previousId: previous }
      }));
    };
    const onResize = () => {
      if (!destroyed) render().catch(() => {
      });
    };
    let resizeTimer3 = 0;
    const scheduleResize = () => {
      clearTimeout(resizeTimer3);
      resizeTimer3 = setTimeout(onResize, 120);
    };
    window.addEventListener("resize", scheduleResize, { passive: true });
    const controller = {
      get graph() {
        return graph;
      },
      get rows() {
        return rows;
      },
      get state() {
        return { selectedId };
      },
      select,
      clearSelection,
      destroy() {
        destroyed = true;
        clearTimeout(resizeTimer3);
        window.removeEventListener("resize", scheduleResize);
        try {
          graph?.destroy();
        } catch {
        }
      }
    };
    element.__drTriage = controller;
    render().catch((error) => {
      console.error("[drender-skill] triage render failed", error);
      graphHost.innerHTML = `<div class="dr-component-error">排查树渲染失败：${escapeHtml(error && error.message ? error.message : String(error))}</div>`;
    });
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
      const fmt2 = (value) => value === void 0 ? "—" : formatMetricValue(value, holder, "auto");
      const head = `<tr><th scope="col" class="dr-pivot-corner">${escapeHtml(rowLabel)} \\ ${escapeHtml(columnLabel)}</th>${columnKeys.map((key) => `<th scope="col">${escapeHtml(key)}</th>`).join("")}${rowTotal ? '<th scope="col" class="dr-pivot-total-head">合计</th>' : ""}</tr>`;
      const body = rowKeys.map((rowKey, rowIndex) => `<tr><th scope="row">${escapeHtml(rowKey)}</th>${columnKeys.map((columnKey) => `<td>${escapeHtml(fmt2(cell(rowKey, columnKey)))}</td>`).join("")}${rowTotal ? `<td class="dr-pivot-total">${escapeHtml(fmt2(rowTotals[rowIndex]))}</td>` : ""}</tr>`).join("");
      const footer = columnTotal ? `<tfoot><tr><th scope="row">合计</th>${columnTotals.map((value) => `<td>${escapeHtml(fmt2(value))}</td>`).join("")}${rowTotal ? `<td class="dr-pivot-total">${escapeHtml(fmt2(grandTotal))}</td>` : ""}</tr></tfoot>` : "";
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
  var tocUid = 0;
  var DrTocElement = class extends HTMLElement {
    connectedCallback() {
      if (this.__drMounted) return;
      this.__drMounted = true;
      const title = this.getAttribute("data-title") || "目录";
      let items = [];
      const script = this.querySelector('script[type="application/json"]');
      if (script) {
        try {
          const spec = JSON.parse(script.textContent || "{}");
          if (Array.isArray(spec.items)) items = spec.items.filter((item) => item && item.id && item.label).map((item) => ({ id: String(item.id), label: String(item.label), level: Number(item.level) || 2 }));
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
          items.push({ id, label: heading.textContent.trim(), level: 2 });
        }
        for (const heading of document.querySelectorAll(".dr-page h2[id], .dr-page h3[id]")) {
          if (heading.closest("dr-sql,dr-chart,dr-table,dr-findings,dr-provenance,dr-quality,dr-kpi,dr-triage,dr-code,section.dr-card")) continue;
          const id = heading.id;
          if (!id || seen.has(id) || heading.closest(".dr-section-head")) continue;
          seen.add(id);
          items.push({ id, label: heading.textContent.trim(), level: heading.tagName === "H3" ? 3 : 2 });
        }
      }
      if (!items.length) {
        this.hidden = true;
        return;
      }
      const panelId = `dr-toc-panel-${++tocUid}`;
      this.innerHTML = `<nav class="dr-toc" aria-label="${escapeHtml(title)}">
      <button type="button" class="dr-toc-grip" aria-expanded="false" aria-controls="${panelId}" aria-label="展开${escapeHtml(title)}"><span></span><span></span><span></span></button>
      <div class="dr-toc-panel" id="${panelId}" hidden>
        <div class="dr-toc-title">${escapeHtml(title)}</div>
        <ol class="dr-toc-list">${items.map((item) => `<li class="dr-toc-item dr-toc-level-${item.level}"><a href="#${escapeHtml(item.id)}">${escapeHtml(item.label)}</a></li>`).join("")}</ol>
      </div>
    </nav>`;
      const nav = this.querySelector(".dr-toc");
      const grip = this.querySelector(".dr-toc-grip");
      const panel = this.querySelector(".dr-toc-panel");
      let pinned = false;
      let hovering = false;
      const focused = () => nav.contains(document.activeElement);
      const sync = () => {
        const open = pinned || hovering || focused();
        panel.hidden = !open;
        nav.classList.toggle("is-open", open);
        grip.setAttribute("aria-expanded", open ? "true" : "false");
      };
      nav.addEventListener("pointerenter", () => {
        hovering = true;
        sync();
      });
      nav.addEventListener("pointerleave", () => {
        hovering = false;
        sync();
      });
      nav.addEventListener("focusin", sync);
      nav.addEventListener("focusout", () => setTimeout(sync, 0));
      grip.addEventListener("click", (event) => {
        event.preventDefault();
        pinned = !pinned;
        sync();
      });
      this.querySelectorAll(".dr-toc-list a").forEach((link) => link.addEventListener("click", () => {
        pinned = false;
        hovering = false;
        setTimeout(sync, 0);
      }));
      const onDocClick = (event) => {
        if (pinned && !nav.contains(event.target)) {
          pinned = false;
          sync();
        }
      };
      const onKey = (event) => {
        if (event.key === "Escape" && !panel.hidden) {
          pinned = false;
          hovering = false;
          if (document.activeElement && typeof document.activeElement.blur === "function") document.activeElement.blur();
          sync();
        }
      };
      document.addEventListener("click", onDocClick);
      document.addEventListener("keydown", onKey);
      this.__cleanup = () => {
        document.removeEventListener("click", onDocClick);
        document.removeEventListener("keydown", onKey);
      };
      sync();
    }
    disconnectedCallback() {
      this.__cleanup?.();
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
  function renderNotes(notes, title) {
    const list = normalizeNotes(notes);
    if (!list.length) return "";
    const tones = /* @__PURE__ */ new Set(["info", "warning", "success", "source", "neutral"]);
    return `<footer class="dr-notes">
    <div class="dr-notes-heading">
      <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true"><path d="M3.25 2.5h6.1l2.9 2.9v7.35a.75.75 0 0 1-.75.75H3.25a.75.75 0 0 1-.75-.75V3.25a.75.75 0 0 1 .75-.75Z" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/><path d="M9.25 2.75V5.5h2.75M5 8.2h5.5M5 10.55h3.6" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <span>${escapeHtml(title || "备注")}</span>
    </div>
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
      const metaBits = [`<span>${rowCount.toLocaleString("zh-CN")} 行</span>`];
      if (data.updatedAt) metaBits.push(`<span>数据截至 ${escapeHtml(data.updatedAt)}</span>`);
      if (data.dataset) metaBits.push(`<span>数据集 <code>${escapeHtml(data.dataset)}</code></span>`);
      const tabs = [
        { name: "viz", label: "可视化" },
        { name: "data", label: "数据" },
        { name: "sql", label: "SQL" }
      ];
      const tabButtons = tabs.map((tab, index) => {
        const disabled = tab.name === "sql" && !hasSql;
        return `<button type="button" class="dr-tab" role="tab" id="${id}-tab-${tab.name}" aria-controls="${id}-panel-${tab.name}" aria-selected="${index === 0 ? "true" : "false"}" tabindex="${index === 0 ? "0" : "-1"}" data-dr-tab="${tab.name}"${disabled ? ' disabled title="本组件未提供 SQL"' : ""}>${tab.label}</button>`;
      }).join("");
      this.innerHTML = `<section class="dr-card dr-sql" aria-labelledby="${id}-title">
      ${renderHeader({ kicker: spec.kicker, title, subtitle: spec.subtitle }, `${id}-title`)}
      <div class="dr-tabs-bar">
        <div class="dr-tabs" role="tablist" aria-label="${escapeHtml(title)} 视图切换">${tabButtons}</div>
        <div class="dr-tabs-note">${spec.revision ? escapeHtml(spec.revision) : ""}</div>
      </div>
      <div class="dr-tab-panels">
        <div class="dr-tab-panel dr-viz-panel" id="${id}-panel-viz" role="tabpanel" aria-labelledby="${id}-tab-viz" data-dr-panel="viz">
          <div class="dr-chart-canvas" data-dr-chart-canvas role="img" aria-label="${escapeHtml(chartAriaLabel(title, viz))}"></div>
        </div>
        <div class="dr-tab-panel" id="${id}-panel-data" role="tabpanel" aria-labelledby="${id}-tab-data" data-dr-panel="data" hidden>
          <div class="dr-data-meta">${metaBits.join("")}<span class="dr-data-sort-hint">点击列名可排序</span></div>
          <div data-dr-table-host></div>
        </div>
        <div class="dr-tab-panel" id="${id}-panel-sql" role="tabpanel" aria-labelledby="${id}-tab-sql" data-dr-panel="sql" hidden>
          ${hasSql ? `<div class="dr-sql-panel">
            <div class="dr-sql-bar">
              <span class="dr-sql-dialect">${escapeHtml(dialect)}</span>
              <span class="dr-sql-label">${escapeHtml(sql.label || (datasetName ? `源端取数 SQL · ${datasetName}` : "源端取数 SQL"))}</span>
              <button type="button" class="dr-copy-btn" data-dr-copy="复制 SQL" aria-label="复制 SQL">复制 SQL</button>
            </div>
            <pre class="dr-code" tabindex="0"><code class="language-sql">${highlightSql(sql.code)}</code></pre>
          </div>` : '<div class="dr-view-empty">本组件未提供 SQL。</div>'}
        </div>
      </div>
      ${renderNotes(spec.notes, spec.notesTitle)}
    </section>`;
      const root = this.querySelector(".dr-sql");
      const canvas = root.querySelector("[data-dr-chart-canvas]");
      renderChart(canvas, viz, rows);
      const tableHost = root.querySelector("[data-dr-table-host]");
      mountTable(tableHost, {
        columns,
        rows,
        caption: `${title} 数据`,
        maxHeight: Number(data.maxHeight) || 360
      });
      wireTabs(root, (name) => {
        if (name === "viz") requestAnimationFrame(() => refreshCharts());
      });
      wireCopy(root);
      this.__drRoot = root;
    }
    disconnectedCallback() {
      try {
        this.__drRoot?.querySelector("[data-dr-chart-canvas]")?.__drChart?.destroy?.();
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
      ${renderNotes(spec.notes, spec.notesTitle)}
    </section>`;
      renderChart(this.querySelector("[data-dr-chart-host]"), visualization, rows);
      this.__drRoot = this.querySelector(".dr-chart-card");
    }
    disconnectedCallback() {
      try {
        this.querySelector("[data-dr-chart-host]")?.__drChart?.destroy?.();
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
      ${renderNotes(spec.notes, spec.notesTitle)}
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
      const title = String(spec.title || "数据排查树");
      const subtitle = spec.subtitle ? String(spec.subtitle) : "";
      const legend = spec.legend === false ? "" : `<ul class="dr-triage-legend" aria-label="图例">
      <li><span class="dr-legend-dot dr-legend-active"></span>未剪枝(活跃)</li>
      <li><span class="dr-legend-dot dr-legend-pruned"></span>已剪枝</li>
      <li><span class="dr-legend-dot dr-legend-root"></span>根因块</li>
    </ul>`;
      this.innerHTML = `<section class="dr-triage" aria-labelledby="dr-triage-title-${++uidCounter}">
      <header class="dr-triage-head">
        <div class="dr-triage-heading">
          <h3 class="dr-triage-title" id="dr-triage-title-${uidCounter}">${escapeHtml(title)}</h3>
          ${subtitle ? `<p class="dr-triage-sub">${escapeHtml(subtitle)}</p>` : ""}
        </div>
        ${legend}
      </header>
      <div class="dr-triage-layout">
        <div class="dr-triage-main">
          <div class="dr-triage-scroll">
            <div class="dr-triage-canvas" role="img" aria-label="${escapeHtml(title)}。${escapeHtml(subtitle || "树形排查画布，详情见右侧节点详情与下方文字版摘要")}"></div>
          </div>
          <div class="dr-triage-foot">
            <p class="dr-triage-selection" data-dr-triage-selection>${escapeHtml(spec.selectionHint || "点击任意节点可选中；状态与剪枝结论来自数据快照，不会因点击而改变。")}</p>
            ${spec.caption ? `<p class="dr-triage-caption">${escapeHtml(spec.caption)}</p>` : ""}
          </div>
          <div class="dr-triage-kbd" data-dr-triage-kbd hidden></div>
        </div>
        <aside class="dr-triage-inspector" data-dr-triage-inspector aria-label="选中节点详情"></aside>
      </div>
      <pre class="dr-sr-only" data-dr-triage-summary></pre>
      <div class="dr-sr-only" role="status" aria-live="polite" data-dr-triage-live></div>
    </section>`;
      this.__drRoot = this.querySelector(".dr-triage");
      mountTriage(this.__drRoot, spec);
    }
    disconnectedCallback() {
      try {
        this.__drRoot?.__drTriage?.destroy?.();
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
