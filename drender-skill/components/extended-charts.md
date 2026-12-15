# 扩展图表（Apache ECharts 6.1.0，从旧 drender 迁移）

`<dr-chart>` 和 `<dr-sql>` 的 `visualization` 共用同一套紧凑配置。运行时按 `type` 自动选引擎：

- **AntV G2**：`line`、`area`、`column`、`bar`、`pie`、`donut`、`scatter`（见 [charts-tables.md](charts-tables.md) 与 [sql-evidence.md](sql-evidence.md)）。
- **Apache ECharts 6.1.0**：`funnel`、`combo`、`waterfall`、`candlestick`（别名 `kline`）、`boxplot`、`heatmap`、`sankey`、`treemap`、`radar`、`gauge`、`map`。

`compose.mjs` 会读取真实图表配置的 `type`，只在页面出现扩展类型时内联 `assets/vendor/echarts.min.js`（约 1.07 MB）。颜色默认使用报告主题蓝绿调色板；图表背景透明、字体跟随系统；离线可用。

```html
<dr-chart>
<script type="application/json">
{
  "kicker": "funnel · 漏斗", "title": "支付转化漏斗",
  "subtitle": "sort=none 保留业务阶段顺序。",
  "visualization": { "type": "funnel", "x": "stage", "y": "users", "sort": "none", "valueFormat": { "style": "integer" }, "height": 280 },
  "data": { "rows": [
    { "stage": "发起支付", "users": 10000 }, { "stage": "收银台打开", "users": 8200 },
    { "stage": "提交订单", "users": 6100 }, { "stage": "支付成功", "users": 5870 }
  ] }
}
</script>
</dr-chart>
```

## 通用字段

| 字段 | 说明 |
| --- | --- |
| `kicker` `title` `subtitle` `caption` `notes` | 外层卡片头/脚注，同 `<dr-chart>`。 |
| `visualization.type` | 上列 11 种之一，不区分大小写。 |
| `visualization.height` | 图表区高度 px（200–760，建议 260–340）。 |
| `visualization.valueFormat` | 数值格式对象（见 [data-components.md](data-components.md#数值格式速查)），用于数值轴刻度、tooltip、仪表/漏斗/热力/地图标签等。 |
| `data.rows` | 对象数组，字段名对应下面的配置字段。 |

所有字段都直接对应 `data.rows` 的键；不存在“dataRef 自动去数据集取数”，数据快照由 Agent 在生成 HTML 时写入。

## 每种类型的字段

### `funnel` 漏斗

- `x`：阶段名；`y`：阶段数值。
- `sort`：默认 `"descending"` 按数值降序；`"none"` 保持行顺序（业务阶段顺序推荐）。
- 输出带图例、tooltip、直接显示格式化数值的标签。

### `combo` 组合 / 双轴

- `x`：分类字段。
- `series`：1–6 个对象：`{field, type:"bar"|"line"|"area", axis:0|1, name?, color?, stack?, format?, decimals?}`。
- `axis:0` 走左轴并使用 `valueFormat`；`axis:1` 走右轴，右轴格式取该 series 的 `format/decimals`（如 `"format":"percent"`）。
- `stack:true` 或字符串堆叠名可堆叠。

```json
{"type":"combo","x":"month","valueFormat":{"style":"currency","compact":true,"decimals":1},
 "series":[{"field":"revenue","type":"bar","axis":0,"name":"月度营收"},
           {"field":"share_east","type":"line","axis":1,"name":"华东占比","format":"percent","decimals":1}]}
```

### `waterfall` 瀑布图

- `x`：项目名；`y`：增减值（正为增、负为减）。
- `totalField`：布尔列名；该列为真值的行画为从 0 起的合计柱。没有 `totalField` 时项目名匹配 `合计|总计|期末|期初|total` 视为合计。
- 起始合计行：`delta` 写期初值并设 `is_total:true`；中间行写增减；结束合计行写 `delta:0, is_total:true` 画当前累计值（见 gallery 示例）。
- 绿色增加、红色减少、蓝色合计；Y 轴从 0 起，负向变化以上界正高度堆叠显示。

### `candlestick` / `kline` K 线

- `x` 日期/时间标签；`open` `high` `low` `close` 四个数值字段；可选 `volume` 成交量字段（提供后出现副图与缩放条）。
- 红涨绿跌；`valueFormat` 用于价格轴与提示。

### `boxplot` 箱线图

- `x` 分组字段，`y` 原始数值字段；每组可以多行。渲染端计算 P5 / P25 / P50 / P75 / P95 并绘制箱线。

### `heatmap` 热力图

- `x` 横轴分类字段，`y` 纵轴分类字段，`value` 强度数值字段。
- 底部带可拖动色标（visualMap），白色标签显示格式化数值；单元格 ≤42 个时显示数值标签。

### `sankey` 桑基图

- `source` 来源字段、`target` 去向字段、`y` 流量数值字段；每个 row 是一条有向链接。
- 节点由来源/去向自动去重，fit 到画布宽度；右侧预留标签空间。

### `treemap` 矩形树图

- `x` 分类字段，`y` 数值字段；矩形面积映射数值，标签显示名称与格式化值，不使用下钻交互。

### `radar` 雷达图

- `x` 维度字段，`y` 分值字段，`series` 可选分组字段（省略按单组「总计」）。
- 指标最大值自动取数据最大值上浮 10%；多组时底部显示图例。

### `gauge` 仪表盘

- `y` 数值字段（读取第一行），或直接写 `visualization.value`。
- `min`、`max` 设置量程（默认 0–100）；大数字使用 `valueFormat` 格式化，如 `{"style":"percent","decimals":1}` 下的 `0.92` 显示为 92.0%。

### `map` 地图

- `name` 地区名称字段（缺省用 `x`），`value` 数值字段（缺省用 `y`）。
- `geo`：**内联 GeoJSON FeatureCollection**（每个 Feature 的 `properties.name` 与行里的地区名一致），随 HTML 离线交付，不请求在线地图服务。
- `mapName` 可选，默认 `dr-inline-map`。底部横向颜色图例（visualMap）。

```json
{"type":"map","name":"region","value":"revenue","valueFormat":{"style":"currency","compact":true,"decimals":1},
 "geo":{"type":"FeatureCollection","features":[
   {"type":"Feature","properties":{"name":"华东"},"geometry":{"type":"Polygon","coordinates":[[[0,4],[2.2,4],[2.2,6],[0,6],[0,4]]]}},
   {"type":"Feature","properties":{"name":"华南"},"geometry":{"type":"Polygon","coordinates":[[[0,0],[2.2,0],[2.2,3.8],[0,3.8],[0,0]]]}}
 ]}}
```

## 在 `<dr-sql>` 中也一样

把上面的 `visualization` 对象放进 `<dr-sql>` 的 `visualization`，同一份 `data.rows` 会自动出现在「数据」页签；「SQL」页签仍展示源端查询。例如 `type:"combo"` 或 `"waterfall"` 的 `<dr-sql>` 会同时内联 G2 与 ECharts 吗？——不会，compose 只按真实类型内联 ECharts，未出现 G2 类型时不内联 G2。

## 验证与排错

- `check.mjs` 会检查每种类型所需字段是否存在、数值字段是否为数字、combo 的 series 是否合法、map 是否有内联 geo。
- 浏览器里出现「复杂图表运行时尚未加载（缺少 ECharts）」说明手写 HTML 时漏了 compose 或删除了 `<!-- drender:runtime -->`；重新用 `compose.mjs` 合成即可。
- 图表配置错误会显示红色错误卡，不吞异常；先跑 `check.mjs`。
