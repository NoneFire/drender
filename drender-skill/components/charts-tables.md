# 独立图表 `<dr-chart>` 与可排序数据表 `<dr-table>`

当一张图不需要 SQL 页签、或一张表不需要配套图表时，用这两个自定义元素单独成卡。它们与 `<dr-sql>` 共用同一套主题 token、同一套数值格式与同样的无依赖离线合成方式。基础图表由 AntV G2 渲染，扩展图表由 Apache ECharts 渲染（见 [extended-charts.md](extended-charts.md)）。

## `<dr-chart>`

```html
<dr-chart>
<script type="application/json">
{
  "kicker": "dr-chart · AntV G2",
  "title": "支付渠道发起量结构",
  "subtitle": "按发起支付订单数拆分（合成演示）。",
  "visualization": {
    "type": "donut",
    "x": "channel",
    "y": "share",
    "valueFormat": { "style": "percent", "decimals": 0 },
    "height": 320
  },
  "data": {
    "rows": [
      { "channel": "支付宝", "share": 0.34 },
      { "channel": "微信支付", "share": 0.28 },
      { "channel": "ApplePay", "share": 0.18 },
      { "channel": "银行卡快捷", "share": 0.12 },
      { "channel": "其他", "share": 0.08 }
    ]
  },
  "caption": "环形图适合表示构成占比；比较大小或看趋势时优先柱形图或折线图。"
}
</script>
</dr-chart>
```

| 字段 | 说明 |
| --- | --- |
| `kicker` `title` `subtitle` | 与证据卡相同的卡片头部。 |
| `visualization` | 与 [`<dr-sql>` 的 visualization](sql-evidence.md#visualization-配置) 完全相同的配置：`type`、`x`、`y`、`series`、`valueFormat`、`yDomain`、`height`、`color`、`colors`、`ariaLabel` 等。 |
| `data.rows` | 对象数组（也兼容顶层 `rows`）。 |
| `caption` | 可选，图表下方说明文字。 |
| `notes` / `notesTitle` | 可选底部备注区，格式与证据卡相同。 |

G2 支持的 `type`：`line`、`area`、`column`（竖向柱）、`bar`（横向条）、`pie`、`donut`、`scatter`，默认折线。另有 11 种 ECharts 扩展类型：`funnel`、`combo`、`waterfall`、`candlestick`/`kline`、`boxplot`、`heatmap`、`sankey`、`treemap`、`radar`、`gauge`、`map`，字段、示例与运行时说明见 [extended-charts.md](extended-charts.md)。

使用建议：

- 趋势用 `line` / `area`，分类对比用 `column` / `bar`，构成占比用 `donut` / `pie`，相关关系用 `scatter`。
- 饼图/环形图不超过 6–8 个切片，总和应为 100%；数值以小数存储。
- 图表是图片角色 `role="img"`，请写有意义的 `title` 或 `ariaLabel`；关键读数应在正文或备注里用文字给出，不要只放在 tooltip 里。
- 图表在浏览器内用 Canvas 渲染（G2 或 ECharts，按类型自动选择）；无数据时显示空状态，配置不合法时显示错误卡。
- `dr-chart` 不包含数据/SQL 页签；需要同卡复核明细与 SQL 用 `<dr-sql>`。

## `<dr-table>`

```html
<dr-table>
<script type="application/json">
{
  "kicker": "dr-table · 可排序",
  "title": "收单通道巡检结果",
  "subtitle": "状态徽标由列配置的 badges 映射渲染。",
  "dataset": "dws_pay_channel_health",
  "updatedAt": "2026-10-16 11:05",
  "columns": [
    { "key": "channel", "label": "收单通道", "format": { "style": "text" } },
    { "key": "status", "label": "状态", "badges": { "异常": "red", "观察": "amber", "正常": "green" } },
    { "key": "timeout_rate", "label": "支付超时率", "format": { "style": "percent", "decimals": 1 } }
  ],
  "rows": [
    { "channel": "ApplePay", "status": "异常", "timeout_rate": 0.642 },
    { "channel": "微信支付", "status": "正常", "timeout_rate": 0.014 }
  ],
  "maxHeight": 340,
  "notes": [
    { "tone": "source", "label": "来源", "text": "dws_pay_channel_health · 2026-10-16 11:05 快照（合成演示）。" }
  ]
}
</script>
</dr-table>
```

| 字段 | 说明 |
| --- | --- |
| `kicker` `title` `subtitle` | 卡片头部。 |
| `rows` | 必填，对象数组；也兼容 `data.rows`。 |
| `columns` | 列定义数组，字段同证据卡：`key`、`label`、`format`、`align`，以及可选的 `badges`、`width`。省略时按键自动推断。 |
| `dataset` `updatedAt` | 显示在表格上方的元信息。 |
| `maxHeight` | 可选，滚动容器最大高度（px），默认 420。表头在滚动时吸顶。 |
| `defaultSort` | 可选初始排序 `{ "field": "timeout_rate", "direction": "desc" }`；字段必须存在于列中，方向 `asc`/`desc`。首次渲染即按此排序并设置 `aria-sort`。 |
| `exportable` | 默认 `true`；工具栏显示「导出 CSV」「复制表格」两个按钮，`false` 隐藏。 |
| `notes` / `notesTitle` | 可选底部备注区。 |
| `caption` | 可选，用作表格的屏幕阅读器 caption（`<dr-sql>` 的数据页签会用标题自动生成）。 |

### 行为

- 每个表头是一个按钮：点击按 升序 → 降序 → 原始顺序 循环；`aria-sort` 同步，当前排序列的箭头变蓝。排序只改变视图，不修改原始数据。
- **导出 CSV**：按当前列定义导出全部行与原始值（带 UTF-8 BOM，Excel 可直接打开）；文件名为「标题.csv」。**复制表格**：把同样的 CSV 文本（不含 BOM）写入剪贴板，并显示「已复制 N 行」状态；环境不支持 Clipboard API 时提示改用导出。导出始终是全部行，不受表格排序影响，也不受 `maxHeight` 虚拟视口影响。
- 工具栏按钮是普通 `<button>`，有键盘焦点；操作结果通过 `role="status" aria-live="polite"` 播报。
- 数值列（带数值格式或右对齐）右对齐并启用 tabular 数字；空值显示 `—` 并弱化。表格首行冻结在滚动容器顶部。
- 所有单元格文本经过转义；徽标映射只渲染受控色调，不接收任意 HTML。
- 列多时容器横向滚动，不挤压列宽；窄屏下不隐藏关键列。

## 什么时候用哪个

| 场景 | 选择 |
| --- | --- |
| 图、明细、SQL 要放在一起供复核 | `<dr-sql>` |
| 只需要一张图/一个环形图作展示 | `<dr-chart>` |
| 只需要一张可排序的明细或巡检表 | `<dr-table>` |
| 表格属于某张图的证据快照 | 用 `<dr-sql>` 的「数据」页签，避免同一份数据写两遍 |
