# 数据排查图 · `<dr-triage>`（缩进推理流 + 可自定义节点详情）

用于展示一次数据异常排查的**现象、猜测路径、被剪枝的分支和最终根因**。组件分上下两块：

1. **主流程：缩进推理流（Indented Reasoning Flow）**。每张卡写清标题、过程与结论，**过程与结论分别占一行**（所有非根节点统一三行：标题行、过程行、结论行）；同一布局内所有卡片**等宽等高**，由圆角树状连接线从父卡左侧引向各子卡，层级清楚、右侧边缘随缩进阶梯外移。顶部是标题与三色图例「命中下钻 / 已剪枝 / 根因锁定」。已剪枝节点明显淡化，**卡片内部没有装饰性竖条**。
2. **详情区块：所选节点的详细排查过程 + 结论**。**容器宽度足够（≥1040px）时在右侧与主流程左右并排；宽度不足时移到主流程下方上下展示。** 未选中时显示操作提示；点击任意节点后，详情区立即换成该节点自己的内容——由作者用 `<template data-dr-triage-view="…">` 自定义，可以直接放 `<dr-sql>` 证据卡（可视化、数据、SQL 按需组合，可三页签全开，也可只显示数据与 SQL）、图表、数据表、指标卡、说明文案或任意 HTML；区块末尾固定显示该节点的 `conclusion` 结论条。

> **交互约定：点击节点只做“选中 + 切换详情区的详细过程与结论”。** `pruned`、`active`、`root-cause` 等状态，以及每张卡上的过程与结论，都是数据快照；选中只叠加蓝色外圈、底部“已选中”读行和详情内容，不会收起/展开、不会把“已剪枝”恢复成“未剪枝”，也不会改任何文字或布局。

组件由 `assets/drender.js` 内置的 DOM 运行时渲染主流程内容，连接线由一层 `pointer-events:none` 的 SVG 叠加在 Canvas 式画布背景上，**不需要额外 vendor 或图引擎**。主流程卡片是原生 `<button>`；详情框是普通 HTML 容器，模板里的 `dr-*` 组件在被选中时真实挂载。详情是作者自定义的 HTML 证据内容：过程长什么样完全由模板决定。

## 完整示例

```html
<dr-triage id="ev-triage">
<script type="application/json">
{
  "title": "数据排查图 · 缩进推理流 + 节点详情",
  "subtitle": "支付转化率骤降（-28.4%）· 合成演示数据",
  "caption": "读图：蓝色命中下钻，淡灰色已剪枝，绿色锁定根因；点击节点查看对应的详细过程与结论。",
  "root": {
    "id": "root",
    "label": "支付转化率骤降 28.4%（10:00–10:30）",
    "status": "active",
    "process": "转化率均值由基线 82.0% 跌至 58.7%，10:30 单点仅 50.2%。",
    "conclusion": "根因锁定：三方收单 ApplePay 回调 TLS 证书于 09:58 过期，解释 96% 的转化跌幅。",
    "children": [
      {
        "id": "tracking",
        "label": "L1 猜测 1：上游埋点 / 日志上报延迟",
        "status": "pruned",
        "process": "核对 Kafka 积压、埋点上报量与订单库表",
        "conclusion": "库表与埋点一致，误差 <0.2%，采集链路正常",
        "children": []
      },
      {
        "id": "certificate",
        "label": "L4 根因：三方收单 ApplePay 回调 TLS 证书 09:58 过期",
        "status": "root-cause",
        "process": "核对网关出口 SSL 握手报错时间点",
        "conclusion": "断连率 64.2%，解释 96% 跌幅；立即续签或切备用证书并补单对账"
      }
    ]
  }
}
</script>

<!-- 节点的详情模板：key 默认等于节点 id；也可用节点 "view": "其他key" 引用 -->
<template data-dr-triage-view="root">
  <p class="dr-triage-brief"><strong>排查思路</strong> 先用分时曲线确认异常起点与幅度，再沿「非支付链路排除 → 支付链路下钻 → 收单通道收敛」逐层定位。点击其他节点可查看对应环节的取数、图表与 SQL。</p>
  <dr-sql>
  <script type="application/json">
  {
    "kicker": "L0 · 现象基线",
    "title": "支付转化率 10:00 起快速偏离基线",
    "subtitle": "每 5 分钟一个观测点；09:55 前与基线几乎重合，10:00 起明显走弱。",
    "revision": "聚合快照 · 合成演示数据",
    "visualization": {
      "type": "line", "x": "minute",
      "series": [
        { "field": "conversion_rate", "name": "实际转化率", "color": "#2563EB" },
        { "field": "baseline_rate", "name": "基线", "color": "#94A3B8", "lineDash": [5, 4] }
      ],
      "valueFormat": { "style": "percent", "decimals": 1 },
      "yDomain": [0.45, 0.9], "height": 250
    },
    "data": {
      "dataset": "dws_pay_conversion_minute",
      "columns": [
        { "key": "minute", "label": "时段", "format": { "style": "text" } },
        { "key": "conversion_rate", "label": "实际转化率", "format": { "style": "percent", "decimals": 1 } },
        { "key": "baseline_rate", "label": "基线转化率", "format": { "style": "percent", "decimals": 1 } }
      ],
      "rows": [
        { "minute": "09:55", "conversion_rate": 0.821, "baseline_rate": 0.821 },
        { "minute": "10:00", "conversion_rate": 0.706, "baseline_rate": 0.822 },
        { "minute": "10:30", "conversion_rate": 0.502, "baseline_rate": 0.818 }
      ]
    },
    "sql": {
      "dialect": "mysql",
      "label": "源端取数 SQL · dws_pay_conversion_minute",
      "code": "SELECT minute, conversion_rate, baseline_rate\nFROM dws_pay_conversion_minute\nWHERE dt = '2026-10-16' AND minute BETWEEN '09:55' AND '10:30'\nORDER BY minute;"
    },
    "notes": [{ "tone": "info", "label": "口径", "text": "支付转化率 = 支付成功订单数 ÷ 发起支付订单数；以上为合成演示数据。" }]
  }
  </script>
  </dr-sql>
</template>

<template data-dr-triage-view="tracking">
  <div class="dr-alert dr-alert-note"><span><strong>核验方式</strong> 核对 Kafka 积压、埋点上报量与订单库支付成功单量，再比较埋点与库表的偏差。这里可以放任意 HTML，不限于组件。</span></div>
</template>

<template data-dr-triage-view="certificate">
  <p class="dr-triage-brief"><strong>根因证据</strong> ApplePay 回调断连率在 09:58 证书过期后陡升，窗口均值 64.2%，与转化率跌幅对齐后解释度约 96%。</p>
</template>
</dr-triage>
```

完整参考配置（10 个节点、10 个独立详情模板，每张模板都含一段排查说明和一张按需组合的证据卡）见 [examples/src/payment-investigation.html](../examples/src/payment-investigation.html) 或 [examples/src/component-gallery.html](../examples/src/component-gallery.html)。其中根节点、客户端维度、网关、收单通道、证书与风控误杀核算 6 个环节提供「可视化 / 数据 / SQL」三页签；埋点、iOS 版本、弱网与用券核验 4 个已剪枝环节只需要直接核对明细与取数，因此省略了 `visualization`，卡片只有「数据 / SQL」两个页签。

## 顶层字段（JSON 配置）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `title` | string | 卡片标题，默认「数据排查图」。 |
| `subtitle` | string | 标题右侧的补充说明，可选。 |
| `caption` | string | 主流程底部的小号读图说明，可选。 |
| `selectionHint` | string | 未选中任何节点时 `.dr-triage-selection` 读出行显示的提示；选中后会被“已选中：…”替换，取消选择后恢复。 |
| `legend` | boolean | 默认 `true` 显示右上角图例「命中下钻 / 已剪枝 / 根因锁定」；设 `false` 隐藏图例（节点上仍有文字状态）。 |
| `selectable` | boolean | 默认 `true`。设 `false` 后节点渲染为不可聚焦的 `div`，点击和控制器 `select()` 都不改变选中；`interactive: false` 作为旧别名同样支持。只读查看通常保持默认 `true`。 |
| `root` | object | 根节点，必须有 `label/process/conclusion` 且 `status: "active"`。 |

## 节点字段

节点分两种角色：`root` 是现象根；其余节点有非空 `children` 时是**中间层**，没有子节点时是**叶子**。非根节点都可以继续挂 `children`，角色只影响读取方式，不限制可填字段。

| 字段 | 适用 | 说明 |
| --- | --- | --- |
| `id` | 全部 | 推荐显式填写，整棵树唯一；省略时运行时补 `triage-node-N`。默认用节点 `id` 匹配详情模板，所以不写 `id` 时要配 `view` 或模板 key 与自动 id 一致。 |
| `label` | 全部 | 必填，卡片标题。建议带层级与猜测语义，例如 `L1 猜测 2：特定客户端或流量渠道异常`、`L4 根因：…`。自动换行。 |
| `status` | 全部 | 必填，只能是 `"active"`（命中下钻）、`"pruned"`（已剪枝）、`"root-cause"`（根因锁定）。根节点固定 `"active"`；完整排查图应恰有一个 `root-cause` 叶子。 |
| `process` | 全部 | 必填，主卡上的简短过程。根节点作为现象描述直接显示在标题下；非根节点自动加 `过程：` 前缀。也会进入读屏文字摘要。长段落请放详情模板。 |
| `conclusion` | 全部 | 必填。非根节点自动加 `结论：` 前缀，独立成行显示在主卡上；任意节点被选中时，详情区末尾结论条显示的也是这份文本。根节点主卡不重复显示它，只在结论条出现。 |
| `view` | 全部（可选） | 字符串，指定使用哪个详情模板的 key。省略时用节点自己的 `id`。显式写了一个不存在的 `view` 时 `check.mjs` 报错；省略时没有对应模板则运行时显示“未配置详情”的提示与结论。多个节点可共用同一个模板。 |
| `badge` | 非根 | 可选，覆盖卡片右上角的状态文字。例如活跃节点默认「命中下钻」，可改成 `"聚焦 L4"`。**只改文字，不改颜色或 `status`**。 |
| `tag` | 根 | 根节点标题前的小标签，默认 `"现象"`；`tag: ""` 会隐藏它。 |
| `children` | 全部 | 子节点数组，可选；省略或空数组即没有子节点。 |
| `width` / `summary` / `core` / `verdict` / `delta` / `dag` | — | 均已废弃，不属于当前 `<dr-triage>` 字段。`process`、`conclusion` 与模板详情替代旧字段；`check.mjs` 遇到旧字段或 `dag` 会提示错误。 |

### 状态如何决定样式

| 行类型 | 触发条件 | 主流程外观 | 右上角默认文字 |
| --- | --- | --- | --- |
| 现象根 | 根节点 | 白底、浅红描边 `#FCA5A5`，无任何侧边竖条；标题前红字「现象」；正文一行灰蓝描述。 | 无 |
| 命中下钻 | 非根、`status: "active"`，且没有直接挂着 `root-cause` 子节点 | 白底、浅蓝描边 `#93C5FD`，无侧边竖条；标题加粗；过程、结论各占独立一行，结论蓝色加粗。 | 命中下钻 |
| 聚焦根因 | 非根、`status: "active"`，且直接子节点里有 `status: "root-cause"` | 白底、浅绿描边 `#6EE7B7`，无侧边竖条；结构不变，只是用绿色边框与结论文字强调已聚焦到根因前一层。 | 聚焦根因 |
| 已剪枝 | `status: "pruned"`（中间层或叶子） | 白底、极浅灰描边 `#E2E8F0`、无投影；标题降为 `#475569`、正文 `#64748B`；整体不透明度约 **0.64**，悬停 `.84`，被选中 `.9`，比活跃节点明显更淡。同样把「过程：」「结论：」分成两行，不再合并成一行。 | 已剪枝 |
| 根因锁定 | 叶子 `status: "root-cause"` | 浅绿底 `#ECFDF5`、绿色描边 `#34D399`、柔和绿投影；标题深绿加粗；「过程：」「结论：」分两行展示。 | 已锁定 |

补充：

- `status: "pruned"` 的中间层仍可保留 `children`，它的后代继续以各自数据中的状态展示（通常是同样淡化的已剪枝结论），用于复查排除依据。被剪枝的父层不会因为被点击而展开、收起或恢复。
- `tone` 由运行时的 `status` 与结构计算；节点的过程/结论文字不会被改动或自动拼接，只有「过程：」「结论：」「 → 」这些前缀装饰由组件统一添加。
- **卡片内无竖条**：所有状态（含根节点）都不使用左侧色条、顶栏色条或任何内部装饰线；状态只靠圆角边框、文字/结论/徽标颜色与剪枝淡化区分。只有详情模板里的 `.dr-triage-brief` 说明条保有自己的浅蓝引导线。
- **树状连接线（SVG）**：每个有子节点的父卡在左侧约 20px 处向下引出 2px 竖干，到每个子卡顶部约 30px 处以圆角弯入左边缘。每条分支线的颜色与粗细跟随其子节点：活跃蓝 `#2563EB`、聚焦绿 `#10B981`、根因绿 `#059669`、已剪枝淡灰 `#CBD5E1`（1.5px、约 0.82 不透明度）。线是 SVG `pointer-events:none` 装饰路径，不进入 Tab 顺序，选中/取消只重绘相同路径，颜色与位置不变。
- **统一尺寸与间距**：同一布局内所有节点卡等宽等高、文字垂直居中。左右并排时（容器 ≥1040px）卡片统一 `440×70px`，每层缩进 40px，同级间距 6px；上下布局且视口 ≥1024px 时卡片统一 `720×70px`，每层缩进 50px；视口 ≤1023px 时卡片随可用宽度自适应、高度随换行内容变化。主卡标题 12px、过程/结论约 10.9px，全部非根节点都显示标题、过程、结论三行；详情区与嵌套证据卡同样使用紧凑字号与内边距。
- 选中态只叠加：蓝色外圈（2px 实线 + 浅蓝扩散环）、底部蓝色读行「已选中：标题（状态文字）」、详情区更新。卡片本身的背景、描边、文字、右上角状态及外部连接线都保持不变；已剪枝卡被选中后仍是淡化的「已剪枝」，只是外圈和读行变成选中态。

## 节点详情模板：想放什么就放什么

详情内容写在 `<dr-triage>` 内部、JSON `<script>` 之后的 `<template data-dr-triage-view="KEY">…</template>` 里。模板在页面加载时是惰性的，不渲染、不占位、不进入无障碍树；当对应节点被选中时，运行时把模板内容克隆进详情区 `.dr-triage-detail-body[data-dr-triage-view="KEY"]`（宽容器在右、窄容器在下），浏览器会正常升级并挂载其中的自定义元素。

### 模板规则

| 规则 | 说明 |
| --- | --- |
| 位置与标识 | `<template>` 必须是 `<dr-triage>` 的直接/后代子节点，并带 `data-dr-triage-view="KEY"`。`KEY` 不能为空，同一张排查图内不能重复。 |
| 绑定方式 | 节点 `"view": "KEY"` 显式引用；省略 `view` 时使用节点 `id` 作为 `KEY`。多个节点可以写同一个 `view` 共用模板。`check.mjs` 会检查显式 `view` 是否指向存在的模板。 |
| 内容形式 | 任意普通 HTML：`<div>`、`<p>`、`<ul>`、标题、图片 data URI、内联 SVG 等；以及任意 `dr-*` 自定义元素。常用 `<dr-sql>`（可视化、数据、SQL 按需组合；趋势类给三个页签，核对类只给数据+SQL）、`<dr-chart>`、`<dr-table>`、`<dr-kpi>`。这些元素内部照常写 `<script type="application/json">` 配置，格式见对应组件文档。 |
| 嵌套证据卡 | `<dr-sql>`、`<dr-chart>`、`<dr-table>` 等模板内的组件和页面顶层组件用法一致。每个嵌套组件都会独立生成唯一 id 并挂载图表、表格、排序、复制、SQL 页签。嵌入式组件数量也会计入 `check.mjs` 的组件统计，并由 `compose.mjs` 自动判定要内联的运行时（例如模板里用 G2 `line/column/bar/donut` 就会内联 G2，无需在顶层再放一张卡）。 |
| 模板切换 | 每次选中另一个节点都会用模板重新克隆一份内容，旧内容被移除、旧图表走 `disconnectedCallback` 销毁；因此新内容的页签回到第一个启用的视图（通常「可视化」；只有数据+SQL 的卡默认显示「数据」），不保留上次在某张卡里切到 SQL 的状态。再次点击已选中的同一节点不会重建。取消选择后内容框恢复操作提示。 |
| 结论条 | 详情区依次渲染：小标题「排查过程 · 详细证据」+ 节点标题 + 右上角状态文字；`.dr-triage-detail-body` 自定义内容；底部 `.dr-triage-conclusion` 结论条（`结论` 标签 + 节点的 `conclusion`）。结论条配色随状态：活跃蓝、聚焦/根因浅绿、已剪枝与现象根中性灰蓝。结论文字只来自 JSON 的 `conclusion`，不会从模板或图表里自动提取。 |
| 未配置模板 | 节点被选中仍会更新外圈、读行、标题与结论条，内容区显示“该节点暂未配置详细排查内容”并提示应补的 `data-dr-triage-view` key。 |
| 编写安全 | 模板是页面作者写的静态可信 HTML；运行时不会执行 JSON 配置里的 SQL。JSON 字符串里的引号与换行请按 JSON 规则转义，不要让 JSON 文本里出现字面量 `</script>`。模板正文里不要出现字面量 `</template>`，否则会提前结束模板。 |

### 可用的排版辅助类

- `.dr-triage-brief`：推荐的排查说明条，浅灰蓝底、左侧蓝线、圆角；内部可用 `<strong>` 写小标题、`<code>` 写字段名。示例：`<p class="dr-triage-brief"><strong>排查思路</strong> 先核对……</p>`。
- `.dr-triage-detail-body[data-dr-triage-view]` 会给**顶层相邻块**之间自动加 10px 间距，所以模板里直接并列 `<p>`、`<dr-sql>`、`<dr-table>` 即可，不需要手写间距。
- 需要并排布局时可在模板内使用主题已有的 `.dr-grid-2`、`.dr-cols-2` 等容器类；嵌套证据卡保留自己的白底、圆角、描边、当前启用的页签与读数要点列表，组件会移除它的外投影以免和详情面板重复。
- 模板内的表格、图表、代码块在窄屏沿用各组件自己的响应式行为（宽表/代码块横向滚动）；不要在模板里写固定大宽度，以免出现页面级横向滚动。

### 一个模板能放多少内容？

没有硬性上限，但建议一个节点聚焦一条证据链：通常是一段排查说明 + 一张 `<dr-sql>`（或用 `<dr-table>` / `<dr-chart>` 补充），必要时再加一张小卡。完整报告示例的 10 个模板各放一张证据卡：6 张有三页签，覆盖折线、分组柱形、分组条形、环形图四种可视化；4 张只有数据+SQL 页签，不放多余的图。所有卡都带可复制 SQL 与读数备注。若要把同一棵排查树呈现为测试用例，可在 `<dr-triage>` 下方另放 `<dr-testmap>`（也可放进模板），方法见 [testmap.md](testmap.md)。数据、透视、排行、口径、质量、指标卡等配置见 [data-components.md](data-components.md)、[charts-tables.md](charts-tables.md)、[extended-charts.md](extended-charts.md)。

## 交互：只有“选中”这一个状态

| 动作 | 结果 | 不做什么 |
| --- | --- | --- |
| 点击 / 键盘激活任意节点（现象根、活跃中间层、聚焦层、剪枝节点、根因） | 单选该节点：仅该节点出现蓝色外圈；底部 `.dr-triage-selection` 更新为「已选中：节点标题（状态文字）」；`aria-live` 播报；详情区换成该节点模板渲染的详细证据与 `conclusion` 结论条；向宿主派发 `dr-triage-select`。 | 不收起/展开子节点、不增删行、不改 `status` / `process` / `conclusion` / 节点文案、不改任何卡片尺寸或连线颜色。 |
| 再次点击已选中的节点 | 保持选中与当前内容（包括嵌套证据卡里已切换的页签）；不产生新事件。 | — |
| 点击主流程空白处（不是任何节点） | 取消选择：清除蓝色外圈；底部读行恢复未选中提示；详情区移除模板内容、恢复操作提示；派发 `id: null` 的取消事件。 | 不影响任何节点状态或主流程布局。 |
| 按 `Esc` | 当组件内有选中项时取消选择，效果同空白点击。 | 在嵌套输入控件里按 Esc 也会冒泡到选择器并取消当前选择；需要保留 SQL 文本选区时请用复制按钮或鼠标选区。 |
| 键盘 `Tab` 聚焦节点、`Enter` / 空格 | 原生 `<button>` 行为，效果与点击相同。`ArrowDown` / `ArrowUp` / `Home` / `End` 在同一组件节点间移动焦点，不改变选中，直到按激活键。 | 焦点移动不是选择，也不会改状态。 |
| 操作详情里的页签 / 排序 / 复制 / 导出 | 这些是嵌套 `<dr-sql>`、`<dr-table>` 等组件自己的标准交互，只在当前内容框内生效。 | 不改变选中节点或主流程状态。 |

### 宿主联动

```js
document.querySelector('#ev-triage').addEventListener('dr-triage-select', (event) => {
  // 选中：{ id, label, status, tone, kind, node }；取消：{ id: null, previousId }
  // status 仍是原始 active | pruned | root-cause；tone 是派生视觉：root | active | lead | pruned | rootcause
  console.log(event.detail);
});
```

调试/测试控制器：`document.querySelector('.dr-triage').__drTriage` 暴露 `rows`（前序节点行，含 `id/node/kind/depth/tone/label/children` 等）、`state`（`{ selectedId }`）、`select(id)`、`clearSelection()`、`destroy()`。**没有** `toggle`、`collapse`、`restore`、`mutate` 等修改状态的方法。可观察 DOM：当前内容框 `.dr-triage-detail-body[data-dr-triage-view]` 的 `data-dr-triage-view` 值等于所用模板 key；结论条 `.dr-triage-conclusion[data-dr-triage-conclusion]` 的值等于节点 `tone`。

## 可访问性

- 每个流程节点是真实的原生 `<button type="button">`，`aria-pressed` 表示当前是否选中；整组节点包在带 `aria-label` 的 `role="group"` 中。选中/取消后焦点留在原节点，键盘用户不会被弹走。
- 视觉选中同时有蓝色外圈 + 底部文字读行 + 详情内容切换 + `aria-pressed`，不只靠颜色。焦点有清晰的 `:focus-visible` 蓝色描边。
- 组件维护两类隐藏文本：`<pre class="dr-sr-only">` 的整张排查图文字版（含各节点过程与结论；当前选中项带【当前选中】标记，若已加载模板则附节点结论），以及 `role="status" aria-live="polite"`，在选择/取消时播报「已选中：…」或「已取消选择」。模板内容未选中时是惰性的，不进入无障碍树；选中后作为普通详情内容可被读屏器浏览。
- 详情区块 `section.dr-triage-detail[aria-label="所选节点的详细排查过程与结论"]` 位于 `.dr-triage-body` 内、主流程旁或下方；嵌套 `<dr-sql>`/`<dr-table>` 保留自己的页签键盘方向键、表头排序、导出按钮状态播报、SQL 复制按钮等可访问性实现。
- `selectable:false`（或 `interactive:false`）时节点不是按钮、没有 `aria-pressed`，不可点击或键盘聚焦选中；文字摘要仍会生成。一般只读展示也应保持默认 `selectable:true`，因为“选中看详情”本身就是只读行为。

## 响应式与打印

- **宽容器（`.dr-triage` 宽度 ≥1040px）左右并排**：`.dr-triage-body` 为两列网格，主流程左列 632px、详情区在右占剩余宽度，中间用 1px 竖线分隔；卡片统一 `440×70px`，每层缩进 40px，根卡片右边缘与详情分隔线之间留白。未选中时详情提示在右栏垂直居中；选中后结论条随主流程高度伸展或自然撑高整行。桌面常见视口下 `.dr-page` 宽画布约 1232–1392px，此组件自然处于左右并排布局，详情区约 600–760px 宽。
- **窄容器（<1040px）上下展示**：主流程在上、详情区在下，以 1px 横线分隔；视口 ≥1024px 时卡片统一 `720×70px`、每层缩进 50px。视口 ≤1023px 时卡片宽度改为占满所在层级的可用宽度（`width:100%`）、取消固定高度、由文字自动换行撑高；≤680px 时内边距与字号再略收紧，每层缩进从 50px 收到 22px。所有断点切换与缩放后，连接线算法读取实时 DOM 几何自动重算，主流程不需要横向滚动；底部读行、结论条、说明条随宽度换行。详情里的证据卡、图表、宽表遵循各自组件的移动端规则，只在自身容器内滚动，页面本身无横向溢出。
- **打印**：组件与节点卡阴影移除；单张节点卡避免被拆页；详情头部、结论条和模板顶层块尽量整块保留。当前只有被选中节点的详情会被克隆进 DOM，所以打印前先点选要带上的节点。

## 常见错误

- 只写了 `label` / `status`：`check.mjs` 会要求 `process` 与 `conclusion`。每个节点都要有主卡用的过程与结论。
- 想展示 SQL、数据或图表却只改了节点的 `process`/`conclusion`：详情内容来自 `<template data-dr-triage-view="节点id">`，不是从 JSON 文本自动生成。
- 模板 key 拼错或重复：显式 `view` 指向不存在的模板会报错；`data-dr-triage-view` 重复、为空或模板内容为空也会被静态检查指出。
- 在 `<template>` 内直接写自由文本但没有包标签：可以写，但用 `<p>`、`<div>` 或 `.dr-triage-brief` 等块级元素包起来才能获得顶层 10px 间距和正常排版。
- 把长段落写进主卡 `process`/`conclusion`：会撑宽或撑高卡片；详细论证放模板里。`conclusion` 可以简洁，结论条会自动换行。
- 期待点击已剪枝节点会“恢复核验”或隐藏其他分支：组件是只读数据快照 + 查看详情，不是状态编辑故事板。需要改结论或换详情内容，应修改 JSON / 模板后重新合成页面。
- 想从控制器拿 `graph` 实例或调用 `window.G6`：排查图是内置 DOM，没有 graph 实例，也不需要任何图引擎。
