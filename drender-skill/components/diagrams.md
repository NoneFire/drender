# 说明与图示组件（从旧 drender 迁移）

覆盖：独立代码块 `<dr-code>`、Mermaid `<dr-mermaid>`、AntV Infographic `<dr-infographic>`、AntV T8 `<dr-t8>`、Excalidraw 场景 `<dr-excalidraw>`。所有组件都自带卡片头（`kicker` / `title` / `subtitle`），与主题一致；数据文本支持指标 token `{{metric_id}}`（从 `data-dr-metrics` 取值并格式化），未注册的 token 原样保留。

完整可运行示例见 [examples/src/component-gallery.html](../examples/src/component-gallery.html) 第 10 节。

## 独立代码块 `<dr-code>`

旧 drender 的 `sql` 围栏代码块（默认折叠、只展示不执行）。区别于证据卡 `<dr-sql>`：这里是纯代码说明组件，不带图表页签。

```html
<dr-code>
<script type="application/json">
{
  "kicker": "dr-code", "title": "只读口径复核示例",
  "language": "sql", "dialect": "sqlite", "caption": "仅供阅读，不在浏览器中执行",
  "open": false,
  "code": "SELECT region, SUM(amount) AS revenue\nFROM order_details\nWHERE status = 'paid'\nGROUP BY region\nORDER BY revenue DESC;"
}
</script>
</dr-code>
```

| 字段 | 说明 |
| --- | --- |
| `title` | 折叠条标题；默认 SQL 代码块显示「SQL 查询」，其他显示「代码」。 |
| `kicker` | 可选眉题。 |
| `language` | `sql` / `postgresql` / `mysql` / `sqlite` 时启用 SQL 关键字、字符串、数字、注释高亮；其他语言按纯文本显示。 |
| `dialect` | 显示在摘要右侧与代码面板顶部的方言标签；缺省用 `language`。 |
| `code` | 必填字符串，换行用 JSON `\n` 转义。**只展示，不执行。** |
| `open` | 默认 `false` 折叠；`true` 初始展开。 |
| `caption` | 可选，代码面板顶部说明。 |

摘要栏显示语言与行数，点击/Enter 展开或收起（原生 `<details>`）。展开后有与证据卡相同的深色代码面板、语法高亮和「复制代码」按钮；复制内容是未经高亮标记的原始代码。需要 SQL + 可视化 + 数据三视图请用 [`<dr-sql>`](sql-evidence.md)，不要用 `<dr-code>` 代替。

## 流程图 / 图 `<dr-mermaid>`

```html
<dr-mermaid>
<script type="application/json">
{
  "kicker": "mermaid · 流程图", "title": "渲染链路",
  "code": "flowchart LR\n  A[准备数据快照] --> B[选择组件]\n  B --> C[compose 合成]\n  C --> D[离线 HTML]"
}
</script>
</dr-mermaid>
```

- `code`：Mermaid 官方语法字符串（flowchart、sequenceDiagram、gantt 等 Mermaid 支持的类型）。换行写 `\n`。
- 运行时：内置 **Mermaid 12.2.0**（MIT，约 5.2 MB），只在页面出现 `<dr-mermaid>` 时由 compose 内联，首次渲染会稍慢。
- 配置：`securityLevel:'strict'`、`startOnLoad:false`、浅色 base 主题、系统字体、`htmlLabels:false`；不执行外部脚本。
- 输出 SVG 自适应宽度，窄屏横向滚动不挤压文字。渲染失败时显示错误说明与原始源码回退块，不会导致整页白屏。
- 支持 `{{metric_id}}` token 替换。Mermaid 源码错误不会让 `check.mjs` 静态阶段识别，请在浏览器验收。

## 信息图 `<dr-infographic>`

```html
<dr-infographic>
<script type="application/json">
{
  "kicker": "infographic · AntV", "title": "本月三个关键读数",
  "code": "infographic list-row-simple-horizontal-arrow\ndata\n  lists\n    - label: 10 月营收\n      desc: {{revenue_total}}\n    - label: 华东占比\n      desc: {{share_east}}\n    - label: 支付转化率\n      desc: {{conversion_rate}}"
}
</script>
</dr-infographic>
```

- `code`：AntV Infographic 语法。官方内置模板如 `list-row-simple-horizontal-arrow`、`list-grid-simple`；`desc` 可使用 `{{metric_id}}` token。
- 运行时：内置 **AntV Infographic 0.2.20**（MIT，约 0.86 MB），仅 `<dr-infographic>` 时内联。
- 运行时设置 `editable:false`、`setDefaultFont('Arial')`，并拦截模板可能追加的远程字体 `<link>`，保证离线无外部请求；渲染后按 SVG 自然尺寸显示，窄屏等比缩小/滚动。

## 叙述文本 `<dr-t8>`

```html
<dr-t8>
<script type="application/json">
{
  "kicker": "antv-t8 · 叙述文本", "title": "把数字放回句子里",
  "text": "10 月营收为 [{{revenue_total}}](metric_value)，华东占比 [{{share_east}}](ratio_value, assessment=\"positive\")。"
}
</script>
</dr-t8>
```

- `text`（别名 `code`）：AntV T8 语法，方括号后跟括号声明文本角色与 `assessment="positive|negative"` 等；`{{metric_id}}` 会先替换成注册表格式化值再交给 T8。
- 运行时：内置 **AntV T8 0.3.1**（MIT，约 57 KB），仅 `<dr-t8>` 时内联；主题 `light`。
- 解析失败时显示错误说明与源码回退。
- 旧 drender 的自动 origin 校验依赖静态数据引擎，本 skill 的 `<dr-t8>` 只负责运行时渲染；引用 token 即可保证数字与注册表一致，手写字面数字需自行核对。

## Excalidraw 场景 `<dr-excalidraw>`

旧 drender 用 Node 端官方 `@excalidraw/utils` 导出静态 SVG。新 skill 不再分发 19 MB 编辑器运行时，而是内置一个**轻量只读 SVG 渲染器**，读取官方 scene JSON 的 `elements` 子集，离线、零额外运行时。

```html
<dr-excalidraw>
<script type="application/json">
{
  "kicker": "excalidraw · 关系图", "title": "支付异常处理链路",
  "type": "excalidraw",
  "elements": [
    { "id": "box1", "type": "rectangle", "x": 0, "y": 30, "width": 150, "height": 64,
      "strokeColor": "#1D4ED8", "backgroundColor": "#EFF6FF", "fillStyle": "solid", "strokeWidth": 2, "roundness": { "type": 3 } },
    { "id": "t1", "type": "text", "x": 0, "y": 30, "width": 150, "height": 64,
      "text": "用户发起支付", "fontSize": 16, "textAlign": "center", "verticalAlign": "middle", "strokeColor": "#1E3A8A" },
    { "id": "a1", "type": "arrow", "x": 155, "y": 62, "width": 58, "height": 0,
      "points": [[0, 0], [58, 0]], "strokeColor": "#64748B", "strokeWidth": 2, "endArrowhead": "arrow" }
  ]
}
</script>
</dr-excalidraw>
```

- 顶层可直接放官方 scene 字段（`type:"excalidraw"`, `elements`, `appState`），也可放 `scene` 子对象；`title/kicker` 用于卡片头。
- 轻量渲染器支持元素：`rectangle`、`diamond`、`ellipse`、`line`、`arrow`、`text`（含多行）、`freedraw`；忽略 `frame` 之外的图片/嵌入内容（`image` 显示占位框）。读取 `strokeColor`、`backgroundColor`、`fillStyle`、`strokeWidth`、`strokeStyle`（dashed/dotted）、`roundness`、`opacity`、`angle`、`points`、`fontSize`、`textAlign` 等常用字段；`roughness` 手绘抖动被有意忽略，输出干净的几何 SVG。
- 自动计算包围盒 + 22px 内边距与 `viewBox`；`appState.viewBackgroundColor` 作为画布底色；每个箭头带独立 marker。
- 不加载完整 Excalidraw 编辑器，不支持在页面内编辑/拖拽。需要像素级还原官方手绘风格时，请先在 Excalidraw 导出 SVG，再用 `svg` 字段提供可信的预导出 `<svg>…</svg>` 字符串（`svg` 优先于 scene）。
- 渲染失败/空场景显示空状态，不执行脚本。

## 运行时按需内联一览

| 标签 | 必需 vendor | 大约增加体积 |
| --- | --- | --- |
| `<dr-code>` | 无（仅核心 UI） | 0 |
| `<dr-mermaid>` | `mermaid.min.js` | ~5.2 MB |
| `<dr-infographic>` | `infographic.min.js` | ~0.86 MB |
| `<dr-t8>` | `t8.min.js` | ~57 KB |
| `<dr-excalidraw>` | 无（内置轻量渲染） | 0 |

同页同时使用多种图示会叠加内联体积；`compose.mjs` 只内联实际出现标签的运行时，未使用的不会打入 HTML。
