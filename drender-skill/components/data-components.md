# JSON 数据组件（从旧 drender 迁移）

本页覆盖：指标注册表、`<dr-metric>`、`<dr-kpi>`、`<dr-ranking>`、`<dr-pivot>`、`<dr-findings>`、`<dr-provenance>`、`<dr-quality>`。所有组件都是 HTML 自定义元素：标签内部放 `<script type="application/json">`，数值格式与 [`<dr-sql>`](sql-evidence.md) 共用同一套 `formatValue`。完整可运行例子见 [examples/src/component-gallery.html](../examples/src/component-gallery.html) 第 07–08 节。

## 数值格式速查

`format` 可写字符串或对象：`{"style":"percent","decimals":1}`。可用 style：`auto` / `number` / `percent`（输入小数 0.587 → 58.7%）/ `percentage-points`（输入小数差 0.021 → +2.1pp）/ `currency`（`currency` 默认 CNY，`compact:true` 时如 ¥138.0万）/ `compact`（12.4万）/ `integer` / `fixed` / `text`。格式化实现位于 `src/runtime/format.js`。

## 指标注册表 `data-dr-metrics`

同一数字要在正文 token、指标卡、发现卡、口径附录、T8 / Infographic 中复用时，在页面放一次 JSON 注册表（位置任意，建议 `body` 顶部、组件之前）：

```html
<script type="application/json" data-dr-metrics>
{
  "revenue_total": {
    "label": "10 月营收", "value": 1380000,
    "format": "currency", "compact": true, "decimals": 1,
    "change": 0.12, "changeFormat": "percent", "period": "环比", "goodDirection": "up",
    "definition": "10 月已支付订单金额合计", "numerator": "各区域已支付订单金额", "denominator": "—",
    "source": "交易库 dws_monthly_revenue", "asOf": "2026-10-31", "owner": "增长分析组"
  },
  "share_east": {
    "label": "华东营收占比", "value": 0.3478, "format": "percent", "decimals": 1,
    "change": 0.021, "changeFormat": "percentage-points", "period": "环比", "goodDirection": "up",
    "definition": "华东区域营收占全国营收的比重", "numerator": "华东区域营收", "denominator": "全国营收",
    "source": "交易库 dws_regional_revenue", "asOf": "2026-10-31", "owner": "增长分析组"
  }
}
</script>
```

- `value` 必填（字面值；本 skill 不连接数据源，取数请在生成页面前完成并写入快照）。
- `label`、`format`、`unit`、`currency`、`decimals`、`compact`、`change`、`changeFormat`、`period`、`goodDirection`（`up`/`down`/`neutral`）、`direction`（直接覆盖涨跌配色 `positive`/`negative`/`neutral`）、`note` 用于显示。
- `definition`、`numerator`、`denominator`、`source`、`asOf`、`owner` 只被 `<dr-provenance>` 读取。
- 运行时只读一次；每个页面只放一个 `data-dr-metrics` 脚本。

### 行内 token `<dr-metric>`

```html
<p>10 月营收 <dr-metric ref="revenue_total"></dr-metric>，华东占比 <dr-metric ref="share_east"></dr-metric>，支付转化率 <dr-metric ref="conversion_rate" with-unit></dr-metric>。</p>
```

| 属性 | 说明 |
| --- | --- |
| `ref` | 必填，注册表中的指标 ID。未找到时显示 `{{id}}` 并标红提示。 |
| `with-unit` | 布尔属性，存在时在值后附加 `unit`（如 `人`、`单`）。 |
| `decimals` | 可选，覆盖小数位。 |
| `compact="false"` | 可选，关闭紧凑格式。 |

`<dr-metric>` 是旧 drender 正文 `{{metric_id}}` token 的 HTML 等价物。`<dr-t8>`、`<dr-mermaid>`、`<dr-infographic>` 的 `code/text` 中也可写 `{{metric_id}}`，运行时用同一注册表替换。未使用注册表的 `<dr-metric>` 不会报错，但会显示缺失占位。

## JSON 指标卡 `<dr-kpi>`

静态 KPI 用 `.dr-kpi-grid` HTML 类即可（见 [kpi.md](kpi.md)）；需要**迷你趋势线、metricRef、自动涨跌方向**时用 `<dr-kpi>`。

```html
<dr-kpi>
<script type="application/json">
{
  "kicker": "dr-kpi · JSON 指标卡", "title": "核心指标", "subtitle": "可选副标题",
  "items": [
    { "metricRef": "revenue_total", "spark": [86, 94, 102, 110, 122, 138], "sparkTitle": "近 6 月营收趋势", "note": "来自注册表" },
    { "label": "支付转化率", "value": 0.587, "format": "percent", "change": -0.284, "changeFormat": "percent", "period": "环比", "goodDirection": "up" },
    { "label": "单均金额", "value": 168.4, "format": "currency", "currency": "CNY", "decimals": 2 }
  ]
}
</script>
</dr-kpi>
```

- `items` 1–12 条。每条三选一：`metricRef`（读注册表），或 `value`（字面值），或同时给 `label/value/format`。`item` 的字段覆盖注册表同名字段。
- `change` 是小数字面变化，`changeFormat` 取 `percent`（相对变化）或 `percentage-points`（百分点）；`period` 写「环比」「同比」等。`goodDirection` 决定方向配色：正向绿色、负向红色、中性灰。
- `direction` 显式覆盖配色语义为 `positive`/`negative`/`neutral`；`goodDirection:"down"` 适合投诉率等越低越好的指标。
- `spark` 是数字数组（至少 2 个点），渲染为行内 SVG 迷你趋势；`sparkTitle` 是它的无障碍标签。旧字段 `sparkline` 也兼容为数组。
- `note` 可选口径/说明，显示在卡片底部虚线下方。
- 内部自动 4 列自适应；嵌在 `.dr-panel` 窄区域内自动换行，不溢出。

## 发现卡 `<dr-findings>`

```html
<dr-findings>
<script type="application/json">
{
  "kicker": "dr-findings", "title": "关键发现",
  "items": [
    {
      "severity": "risk", "title": "证书过期是主因", "metricRef": "conversion_rate",
      "detail": "根因解释度 96%，断连率升至 64.2%。",
      "action": "立即续签或切换备用证书", "owner": "支付平台组",
      "evidence": [{ "id": "ev-triage", "label": "排查图 · 根因锁定" }, { "id": "ev-conversion", "label": "分时证据" }]
    },
    { "severity": "opportunity", "title": "华东仍是增长引擎", "detail": "10 月营收 {{revenue_total}}，华东占比 {{share_east}}。", "evidence": ["gallery-ranking"] },
    { "severity": "positive", "title": "口径已对齐" },
    { "severity": "info", "title": "本页为合成演示" }
  ]
}
</script>
</dr-findings>
```

- `items` 最多展示 12 条。`severity` 四选一：`risk`（风险，红）、`opportunity`（机会，蓝）、`info`（说明，灰）、`positive`（正常，绿）。
- `title` / `detail` / `action` / `owner` 支持 `{{metric_id}}` token。
- `metricRef` 在卡片右侧显示格式化值；`value` 也可给字面值并按 `format` 格式化。
- `evidence` 是锚点 ID 数组或 `{id,label}` 对象数组，渲染为可跳转链接。锚点通常是 `<dr-sql id>`、`<dr-triage id>` 或任意带 `id` 的小节。
- `action` 可选，显示行动建议；有 `owner` 时靠右显示责任方。

## 排行榜 `<dr-ranking>`

```html
<dr-ranking>
<script type="application/json">
{
  "kicker": "dr-ranking", "title": "区域营收排行", "x": "region", "y": "revenue",
  "format": "currency", "compact": true, "decimals": 1, "limit": 5, "share": true,
  "data": { "rows": [
    { "region": "华东", "revenue": 480000 }, { "region": "华南", "revenue": 336000 },
    { "region": "华北", "revenue": 268000 }, { "region": "西南", "revenue": 172000 }, { "region": "其他", "revenue": 124000 }
  ] }
}
</script>
</dr-ranking>
```

- `x` 分类字段、`y` 数值字段，从 `data.rows`（或顶层 `rows`）读取；按数值降序，同值按中文标签排序。
- `limit` 1–50，默认 10；超出时底部注明「显示前 N 项，共 M 项」。
- `share` 默认 `true`：右侧显示该项占全部（排序后全部行之和）的百分比，保留 1 位小数；`false` 隐藏。
- `format` / `compact` / `decimals` / `currency` / `unit` 控制值格式；条形长度相对第一名，第一名的数字和条形用更深的蓝色强调。
- 负值也按绝对值画条长并保留负号格式。

## 交叉表 `<dr-pivot>`

```html
<dr-pivot>
<script type="application/json">
{
  "kicker": "dr-pivot", "title": "区域 × 月份营收",
  "rows": "region", "columns": "month", "value": "revenue", "agg": "sum",
  "format": "currency", "compact": true, "decimals": 1,
  "rowTotal": true, "columnTotal": true, "rowsLabel": "区域", "columnsLabel": "月份",
  "data": { "rows": [
    { "region": "华东", "month": "9 月", "revenue": 430000 },
    { "region": "华东", "month": "10 月", "revenue": 480000 }
  ] }
}
</script>
</dr-pivot>
```

- `rows` = 行维度字段名，`columns` = 列维度字段名，`value` = 度量字段名；数据行放 `data.rows`（或 `rowsData`）。注意不要和 `data.rows` 键混淆。
- `agg`：`sum`（默认）/ `avg` / `min` / `max` / `count` / `first`；对同一行列交叉处的数值做聚合，缺失显示 `—`。
- `rowTotal` 默认 `true` 显示行合计列；`columnTotal` 默认 `false`，显式设 `true` 才在底部显示列合计行与总计。
- `rowsLabel` / `columnsLabel` 是左上角标题；`format` 等同数值组件。合计单元格用蓝色底强调，首列滚动时吸左。

## 口径附录 `<dr-provenance>`

```html
<dr-provenance>
<script type="application/json">
{ "kicker": "dr-provenance", "title": "指标口径附录", "items": ["revenue_total", "share_east"] }
</script>
</dr-provenance>
```

- 读取全局 `data-dr-metrics` 注册表；`items` 是指标 ID 数组，省略时列出全部已声明指标。
- 固定六列：指标（`label`）、口径（`definition`）、分子 / 分母（`numerator/denominator`）、来源（`source`）、数据截至（`asOf`）、责任方（`owner`）；缺失字段显示 `—`。
- 注册表为空或 ID 不存在时显示空状态。

## 数据质量 `<dr-quality>`

```html
<dr-quality>
<script type="application/json">
{
  "kicker": "dr-quality", "title": "数据质量",
  "notes": ["缺失值按 null、undefined 与空字符串统计。", "本页为合成演示。"],
  "datasets": [
    { "id": "dwd_pay_order", "source": "交易库订单明细", "updatedAt": "2026-10-16 11:05",
      "rows": [ { "order_id": "O1001", "coupon": "CP12" }, { "order_id": "O1002", "coupon": null } ] }
  ]
}
</script>
</dr-quality>
```

- `datasets` 可以是数组（每项用 `id`/`name` 作卡片标题）或 `{ id: {...} }` 映射（兼容旧 `data` 键别名）。省略或空时只显示 `notes`。
- 每项行数据放 `rows`；列取首行键，或没有行时的 `columns` 数组。组件自动统计**行数、列数、每列缺失值个数**（`null`、`undefined`、空字符串），列出缺失最多的最多 4 列；无缺失显示「无」。
- 卡片顶部细绿条表示非缺失单元格占比。
- `source`、`updatedAt`、`fetchedAt` 可选，合并显示在来源行。
- `notes` 可选，显示在卡片下方项目符号列表。
