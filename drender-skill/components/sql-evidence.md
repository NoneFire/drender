# SQL 证据卡 · `<dr-sql>`

一张卡里最多放三类可互相复核的证据，按需组合，不必每张卡都凑齐：

- **可视化（可选）**：AntV G2 图表（折线、面积、柱形、条形、环形、饼图、散点）。不声明 `visualization` 时完全不出现可视化页签。
- **数据（按需）**：与图表同源的行。点击列名可排序（升序 → 降序 → 恢复原顺序）。有可视化或数据页签时，`data.rows` 必须至少一行。
- **SQL（可选）**：格式化展示的源端取数 SQL，带轻量语法高亮和「复制 SQL」按钮。没有非空 `sql.code` 时不出现 SQL 页签，不再显示禁用的空页签。
- **底部读数要点（可选）**：声明了 `notes` 才渲染；可写口径、读数、提醒、来源、演示声明等。底部直接显示带彩色圆点的条目列表，**不再渲染「备注」标题或文档图标**。
- **超紧凑页签**：有两个或更多可用视图时才渲染页签条；页签高度约 21px、贴近文字本身高度，紧贴下方内容分隔线；页签右侧的 revision 版本说明也同步缩小并底部对齐。只剩一个视图时直接展示该视图内容，不画无意义的单页签条。

它是 HTML 自定义元素，不是 Markdown 围栏。用 `<script type="application/json">` 传配置：

```html
<dr-sql id="ev-conversion">
<script type="application/json">
{
  "kicker": "证据 01 · 分时趋势",
  "title": "支付转化率从 10:00 起快速偏离基线",
  "subtitle": "每 5 分钟一个观测点。",
  "visualization": {
    "type": "line",
    "x": "minute",
    "series": [
      { "field": "conversion_rate", "name": "实际转化率", "color": "#2563EB", "lineWidth": 2.4 },
      { "field": "baseline_rate", "name": "基线", "color": "#94A3B8", "lineWidth": 1.8 }
    ],
    "valueFormat": { "style": "percent", "decimals": 1 },
    "yDomain": [0.45, 0.9],
    "height": 310
  },
  "data": {
    "dataset": "dws_pay_conversion_minute",
    "updatedAt": "2026-10-16 11:05",
    "columns": [
      { "key": "minute", "label": "时段", "format": { "style": "text" } },
      { "key": "conversion_rate", "label": "实际支付转化率", "format": { "style": "percent", "decimals": 1 } },
      { "key": "baseline_rate", "label": "基线转化率", "format": { "style": "percent", "decimals": 1 } }
    ],
    "rows": [
      { "minute": "09:55", "conversion_rate": 0.821, "baseline_rate": 0.821 },
      { "minute": "10:00", "conversion_rate": 0.706, "baseline_rate": 0.822 }
    ]
  },
  "sql": {
    "dialect": "mysql",
    "label": "源端取数 SQL · dws_pay_conversion_minute",
    "code": "-- 示例\nSELECT minute, conversion_rate, baseline_rate\nFROM dws_pay_conversion_minute\nWHERE minute BETWEEN '09:55' AND '10:00'\nORDER BY minute;"
  },
  "notes": [
    { "tone": "info", "label": "口径", "text": "支付转化率 = 支付成功订单数 ÷ 发起支付订单数。" },
    { "tone": "warning", "label": "演示数据", "text": "以上数值为合成演示。" }
  ]
}
</script>
</dr-sql>
```

`id` 写在 `<dr-sql>` 上，就可以作为证据锚点：`<a class="dr-evidence-link" href="#ev-conversion">证据 01</a>`。

## 按需组合视图

可视化、数据、SQL 三者可以同时出现，也可以只出现其中一部分。常用组合：

| 想要的效果 | 写法 | 实际渲染 |
| --- | --- | --- |
| 图 + 明细 + SQL | 同时提供 `visualization`、`data.rows`、`sql.code` | 三个页签，默认选中「可视化」 |
| 只核对数据和 SQL（最常用精简组合） | 只提供 `data` 与 `sql`，省略整个 `visualization`；或写 `"views": ["data", "sql"]` | 只有「数据 / SQL」两个页签，默认选中「数据」；不渲染可视化页签，这张卡也不挂载图表 |
| 看图 + 明细，不放 SQL | 提供 `visualization` 与 `data`，省略 `sql` 或写 `"views": ["visualization", "data"]` | 只有「可视化 / 数据」两个页签 |
| 只要图和同源明细数据、不显示数据页 | 三者配置都存在，但写 `"views": ["visualization"]` 或 `"views": ["visualization", "sql"]` | 只渲染明确选择的视图；`data.rows` 仍作为图表数据源参与校验 |
| 只有数据或只有 SQL | 只提供 `data`（或只提供 `sql.code`） | 不渲染页签条，直接展示数据表或 SQL 面板 |

规则：

1. **省略 `views` 时按内容自动推断。** `visualization` 是非空对象就有「可视化」，`data.rows` 非空就有「数据」，`sql.code` 非空就有「SQL」。顺序固定为「可视化 → 数据 → SQL」。
2. **显式 `views` 可以进一步裁剪。** 它是字符串数组，可选值为 `"visualization"`（简写 `"viz"`）、`"data"`、`"sql"`；重复项自动去重。请求了某视图却没有对应内容（如 `views:["data","sql"]` 但缺少 `data.rows` 或 `sql.code`）时，`check.mjs` 与运行时都会报错。`views: []` 或没有提供任何内容同样报错。
3. **不声明 `visualization` 是最简单的「数据 + SQL」写法。** 不需要空图表配置或 `views`；反之如果想保留图表配置却暂时不展示，可以用 `views` 将它隐藏，此时校验器和合成器都只检查实际启用的视图，不会为这张卡引入图表运行时。
4. **页签只在有多个视图时出现。** 单视图直接展示；`notes` 无论有几种视图，都固定在页签内容下方。

只出现数据和 SQL：

```html
<dr-sql id="ev-channel-raw">
<script type="application/json">
{
  "kicker": "证据 · 直接核对",
  "title": "各收单通道支付超时率",
  "data": {
    "dataset": "dws_pay_channel_health",
    "columns": [
      { "key": "channel", "label": "收单通道", "format": { "style": "text" } },
      { "key": "timeout_rate", "label": "支付超时率", "format": { "style": "percent", "decimals": 1 } }
    ],
    "rows": [
      { "channel": "ApplePay", "timeout_rate": 0.642 },
      { "channel": "云闪付", "timeout_rate": 0.021 }
    ]
  },
  "sql": {
    "dialect": "mysql",
    "label": "源端取数 SQL · dws_pay_channel_health",
    "code": "SELECT acquirer_channel AS channel,\n       ROUND(SUM(timeout_cnt) / NULLIF(SUM(pay_cnt), 0), 4) AS timeout_rate\nFROM dws_pay_channel_health\nWHERE dt = '2026-10-16'\nGROUP BY 1\nORDER BY timeout_rate DESC;"
  },
  "notes": [
    { "tone": "warning", "label": "演示数据", "text": "以上数值与 SQL 均为合成演示。" }
  ]
}
</script>
</dr-sql>
```

显式限定子集：

```json
{
  "title": "保留图表配置，但只展示图与 SQL",
  "views": ["visualization", "sql"],
  "visualization": { "type": "line", "x": "minute", "y": "conversion_rate" },
  "data": { "rows": [{ "minute": "10:00", "conversion_rate": 0.706 }] },
  "sql": { "dialect": "mysql", "code": "SELECT minute, conversion_rate FROM dws_pay_conversion_minute" }
}
```

## 顶层字段

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `kicker` | string | 否 | 标题上方的小号眉题，蓝色、字距略大。 |
| `title` | string | 是 | 卡片标题，写结论而不是字段名。 |
| `subtitle` | string | 否 | 一句话交代读图方法和时间粒度。 |
| `revision` | string | 否 | 显示在页签条右侧的快照版本或更新时间。 |
| `views` | string[] | 否 | 明确选择要渲染的视图：`"visualization"`（或 `"viz"`）、`"data"`、`"sql"` 的任意非空子集。省略时按提供的内容推断。 |
| `visualization` | object | 条件 | 可视化配置，详见下文。只有想显示图表时才需要；省略则无「可视化」页签。 |
| `data` | object | 条件 | `rows`：有可视化或数据页签时至少一行；只显示 SQL 时可省略。`columns`、`dataset`、`updatedAt`、`maxHeight` 按需。 |
| `sql` | object | 可选 | `dialect`、`label`、`code`。没有非空 `code` 时不渲染 SQL 页签；需要 SQL 复核时请提供。 |
| `notes` | string \| array | 否 | 不声明或空数组时，底部备注区完全不渲染。 |
| `notesTitle` | — | 已废弃 | 不再渲染备注区标题；即使旧配置里保留该字段也会被忽略。底部只显示 `notes` 条目列表。 |

## `visualization` 配置

| 字段 | 说明 |
| --- | --- |
| `type` | 基础（AntV G2）：`line`（默认）、`area`、`column`（竖向柱）、`bar`（横向条）、`pie`、`donut`、`scatter`。扩展（Apache ECharts，字段见 [extended-charts.md](extended-charts.md)）：`funnel`、`combo`、`waterfall`、`candlestick`/`kline`、`boxplot`、`heatmap`、`sankey`、`treemap`、`radar`、`gauge`、`map`。 |
| `x` | 分类/时间字段名，对应 `data.rows` 的键。饼图/环形图中它是分类名。 |
| `y` | 度量字段名，单系列或长表多系列时使用。饼图/环形图中它是数值。 |
| `series` | 两种写法：① 字符串：行里表示系列名的字段（长表，如每个时段多行）；② 对象数组：宽表多指标，每项 `{ "field": "conversion_rate", "name": "实际转化率", "color": "#2563EB", "lineWidth": 2.4 }`，从同一行画出多条线。 |
| `valueFormat` | 数值格式对象，如 `{ "style": "percent", "decimals": 1 }`；用于坐标轴、tooltip 与饼图提示。 |
| `xFormat` / `yFormat` | 需要单独设置坐标轴格式时覆盖 `valueFormat`。 |
| `xTitle` / `yTitle` | 可选坐标轴标题。 |
| `yDomain` | 可选 `[min, max]`，固定 y 轴范围，避免不同卡片基线不可比。数值按原始小数，如 `[0.45, 0.9]`。 |
| `height` | 图表区高度（px），默认 300，建议 240–420。 |
| `color` | 单系列主色。默认 `#2563EB`。 |
| `colors` | 覆盖默认调色板（数组）；饼图/环形图可用。 |
| `ariaLabel` | 给读屏器的图表替代文字；默认是「标题 + 可视化图表」。 |

多系列对象数组里可用的样式：`color`、`lineWidth`、`lineDash`（如 `[5, 4]`，适合把基线画成虚线）。长表字符串模式也支持 `seriesColors`（系列名到颜色的映射）、`seriesWidth` 与 `seriesDash`（系列名到线宽/虚线数组的映射）。环形图/饼图仅使用 `x` 与 `y`。

## `data` 配置

| 字段 | 说明 |
| --- | --- |
| `rows` | 对象数组，一行一个观测。每条记录用列名作键；数值字段必须是数字而不是带 `%` 的字符串。 |
| `columns` | 数据页签的列定义数组，顺序即展示顺序。省略时按首行键自动推断，但格式退化为自动数字/文本。 |
| `dataset` | 数据集名称，显示在数据页签的元信息里。 |
| `updatedAt` | 数据截止/快照时间，原样显示。 |
| `maxHeight` | 数据页签滚动区域最大高度（px），默认 360。 |

列定义 `columns[]`：

| 字段 | 说明 |
| --- | --- |
| `key` | 必填，对应 `rows` 中的字段名。每一行都应包含该键（值可为 null）。 |
| `label` | 表头文案；缺省用 `key`。 |
| `format` | 字符串或对象。见「数值格式」。没有 `format` 时按原始值显示，数值列仍会自动右对齐。 |
| `align` | `left` / `right` / `center`，覆盖按格式推断的对齐。 |
| `badges` | 映射表，如 `{ "异常": "red", "正常": "green" }`。单元格值命中时渲染为带圆点的状态徽标；徽标色调可用 `green` `blue` `red` `amber` `neutral`。 |

### 数值格式与存储约定

`format` 可写成字符串（如 `"percent"`）或对象 `{ "style": "percent", "decimals": 1, "compact": false, "currency": "CNY" }`。

| `style` | 输入约定 | 输出示例 |
| --- | --- | --- |
| `percent` | 小数。`0.587` 表示 58.7% | `58.7%`（默认 1 位小数，可设 `decimals: 0..6`） |
| `percentage-points` | 小数差值。`-0.116` 表示下降 11.6 个百分点 | `-11.6pp` |
| `currency` | 金额数字；`currency` 默认 `CNY`；`decimals` 默认 2 | `¥1,280.00` |
| `compact` | 任意数值；中文紧凑计数 | `12.4万` |
| `integer` | 四舍五入为整数 | `1,280` |
| `fixed` | 固定小数位，`decimals` 默认 2 | `3.14` |
| `text` / `string` | 原样作为文本 | `09:30` |
| `number` / `auto` | 最多两位小数，不加多余零 | `1,280` / `12.5` |

正负号、单位、百分号不要预先拼进数值字段；需要 `↓`、`↑` 等趋势符号时写在普通文案里，不要在数据里伪造数值。`null` / 空字符串单元格显示为 `—`。

## `sql` 配置

```json
{
  "dialect": "mysql",
  "label": "源端取数 SQL · dws_pay_conversion_minute",
  "code": "SELECT ...\nFROM ..."
}
```

- `dialect` 仅作为标签展示（如 `mysql`、`sqlite`、`hive`、`postgresql`），不会执行或校验 SQL。
- `label` 显示在 SQL 面板顶部；缺省时若 `data.dataset` 存在，会显示 `源端取数 SQL · <dataset>`。
- `code` 保留换行，运行时做轻量关键字/字符串/数字/注释高亮；不自动格式化，请把 SQL 写成易读的缩进和换行。不要粘贴凭据、密钥或敏感连接串。
- 右上是复制按钮；复制的是未加高亮标签的原始 SQL 文本。键盘 `Tab` 可聚焦代码区横向滚动。

## `notes` 配置

`notes` 可以是一个字符串、一组字符串，或一组对象：

```json
{
  "tone": "info | warning | success | source | neutral",
  "label": "口径",
  "text": "说明正文，会按纯文本转义显示。"
}
```

- `tone` 只影响圆点颜色和提醒语气；`warning` 的标签为琥珀色，用于演示数据声明、口径限制、待复核事项。
- 常见组合：口径 `info`、读数 `success`、边界或提醒 `warning`、来源 `source`、补充说明 `neutral`。
- 底部备注始终显示在页签内容之外，因此切到数据或 SQL 页签时读者仍能看见口径与声明；视觉上只保留紧凑的条目列表（彩色小圆点 + 可选的加粗小标签 + 正文），没有任何「备注」字样或标题行。
- 不想显示备注就删掉 `notes` 字段或传空数组；不会留下空白页脚。

## 行为与可访问性

- 有两个或更多视图时，页签使用 ARIA `tablist / tab / tabpanel`，`aria-selected` 与 `hidden` 同步，`tabindex` 只在当前页签为 `0`；支持鼠标、Enter/Space，以及左右方向键、Home、End。只有一个视图时不出现 `tablist`，面板以带 `aria-label` 的 `region` 呈现。渲染后的 `.dr-sql` 带 `data-dr-views="viz data sql"` 一类的属性，记录当前实际启用的视图。
- 只为启用的视图初始化组件：启用可视化才调用图表渲染，启用数据才挂载可排序表格，启用 SQL 才绑定复制按钮；切回可视化页签会刷新图表尺寸。
- 数据表使用真实 `<table>`、`scope="col"`、排序按钮与 `aria-sort`；所有单元格文本经 HTML 转义。
- 图表容器和画布由 AntV G2 在同一张卡内渲染；无数据时显示空状态，配置错误时显示可读的错误卡而不是空白。
- 不依赖网络、数据库或第三方 CDN；离线单文件即可使用已启用的视图与复制降级逻辑（无 Clipboard API 时回退到选中文本并尝试 `execCommand`）。合成器只对实际启用的可视化视图按需内联 G2 / ECharts；省略可视化或通过 `views` 隐藏它时，卡片只使用核心 UI 运行时。
