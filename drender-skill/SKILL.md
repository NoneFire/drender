---
name: drender-skill
description: 用 skill + HTML 组件制作可复核、可展示的数据报告、分析复盘和异常排查页。当用户要生成经营分析、指标复盘、数据质量报告、支付/转化排查等带 KPI、图表、数据明细、SQL、排查图的数据页面时使用；最终交付单个可离线打开的 HTML。
---

# drender-skill

把数据写成一份**可复核、可展示**的 HTML 报告：结论先行，证据可切换查看，口径与数据质量可检查。交付物是一个自包含的 HTML 文件；本目录就是完整的分发单元（说明、组件文档、样式、离线运行时、合成脚本）。

## 先看依赖（开工前确认）

| 阶段 | 依赖 | 是否必需 | 说明 |
| --- | --- | --- | --- |
| 生成 / 检查 | **Node.js ≥ 22.13**（实测 v24.14.1） | **必需** | 运行 `scripts/compose.mjs`、`scripts/check.mjs`。只用 Node 内置模块，**不需要 `npm install`**；需要能执行本地命令。 |
| 查看 / 验收 | 现代浏览器（Canvas、Custom Elements v1、ES2020） | 查看时必需 | 接收者只要有浏览器；验收可用人工打开，或可选的 Chrome + `playwright-core`。 |
| 核心运行时 | `assets/drender.css`；`assets/drender.js` | **已内置**，按需 | 本 skill 自带。纯 HTML/CSS 页面只内联样式；页面出现任一 `dr-*` 数据/图示/目录组件时才注入核心运行时，无需安装。 |
| 基础可视化 | **AntV G2 5.4.8**（MIT） | **已内置**，按需 | `assets/vendor/g2.min.js`；`<dr-sql>`/`<dr-chart>` 使用折线、面积、柱形、条形、饼图/环形、散点时内联。 |
| 扩展图表 | **Apache ECharts 6.1.0**（Apache-2.0） | **已内置**，按需 | `assets/vendor/echarts.min.js`；仅漏斗、组合、瀑布、K 线、箱线、热力、桑基、树图、雷达、仪表、地图时内联。 |
| 流程图 | **Mermaid 12.2.0**（MIT） | **已内置**，按需 | `assets/vendor/mermaid.min.js`；仅 `<dr-mermaid>` 时内联。 |
| 信息图 | **AntV Infographic 0.2.20**（MIT） | **已内置**，按需 | `assets/vendor/infographic.min.js`；仅 `<dr-infographic>` 时内联。 |
| 叙述文本 | **AntV T8 0.3.1**（MIT） | **已内置**，按需 | `assets/vendor/t8.min.js`；仅 `<dr-t8>` 时内联。 |
| 关系示意图 | 本 skill 自带轻量 Excalidraw 场景 SVG 渲染器 | **已内置**，无需额外运行时 | `<dr-excalidraw>` 读取官方 scene 的 elements 子集；不加载完整 Excalidraw 编辑器。 |
| 维护 skill 源码 | pnpm 11 + esbuild + G2 / ECharts / Mermaid / Infographic / T8 官方包 | **仅重建时需要** | 使用 skill 生成报告不需要 `npm install`；`playwright-core` 只用于可选浏览器回归。完整清单见 [DEPENDENCIES.md](DEPENDENCIES.md)。 |

**不需要**：pip/Python、数据库驱动或 SQL 执行引擎、MCP、API Key、网络请求、CDN、远程字体、任何外部 npm 运行时或前端框架。若宿主没有 Node 或不能执行本地脚本，应在开工前说明；不要假设 compose/check 能运行。纯 HTML 类组件（外壳、KPI、发现列表、标注框、口径卡、质量检查）不依赖 JS，合成时只内联约 91 KB 样式，不注入脚本。完整版本号、许可、组件对应关系和验证命令见 [DEPENDENCIES.md](DEPENDENCIES.md)。

## 工作流

1. **先定读者问题和结论。** 用一句话写清读者要做什么决定、核心发现是什么。没有数据支撑的判断不要写；区分事实、估算和建议。
2. **准备数据快照。** 把要展示的行整理成对象数组。数据小可直接写进组件的 JSON 配置；数据大先用宿主提供的查询能力聚合好，再把结果行放进来。本 skill 自己**不执行 SQL、不连接数据库、不发网络请求**；页面里的 SQL 是供人复核的源端查询文本，数值来自你写入的数据快照。使用合成/演示数据时，必须在页面元信息、备注和脚注里明确标注。
3. **复制模板并写 HTML。** 从 [templates/report-source.html](templates/report-source.html) 复制一份源文件到用户工作区，按“报告外壳 → 核心指标/结论 → 证据组件 → 口径与质量检查 → 脚注”的顺序填写。普通排版用 HTML + 主题类名；数据组件用下面的自定义元素，每个元素内部放一段 `<script type="application/json">` 配置。
4. **合成离线单文件。** 确认 Node.js 可用后，在任意目录运行：

   ```sh
   node <skill目录>/scripts/compose.mjs report.src.html -o report.html
   ```

   合成脚本会把主题样式和页面实际用到的运行时（核心 UI、AntV G2、Apache ECharts、Mermaid、AntV Infographic、AntV T8）内联进 HTML；纯文案页只内联样式。不需要 npm install。源文件里的 `<!-- drender:styles -->` 和 `<!-- drender:runtime -->` 两个占位符必须保留。依赖总表见 [DEPENDENCIES.md](DEPENDENCIES.md)。
5. **检查再交付。** 先跑静态检查：

   ```sh
   node <skill目录>/scripts/check.mjs report.html
   ```

   再用浏览器打开或截图确认：没有红色错误卡、图表和排查图真实渲染、点击节点后详情模板里的证据卡与结论正常切换、证据卡只显示实际提供的视图、测试用例图的曲线和节点完整、窄屏不溢出。发现数据或结论问题要回去改配置，不要只改描述性文字掩盖。

## 组件索引

| 需要表达什么 | 用什么 | 详细说明 |
| --- | --- | --- |
| 报告外壳：标题区、分节、脚注、栅格 | `.dr-page` `.dr-hero` `.dr-section` `.dr-grid-*` `.dr-footer-rule` | [components/report-shell.md](components/report-shell.md) |
| 静态关键数字、变化、基线、口径提示 | `.dr-kpi-grid` + `.dr-kpi` 等 HTML 类 | [components/kpi.md](components/kpi.md) |
| 按需组合可视化、数据明细、SQL（可三者都有，也可只显示数据+SQL），底部可选备注 | `<dr-sql>` | [components/sql-evidence.md](components/sql-evidence.md) |
| 数据异常排查路径：缩进推理流；**点击只选中节点，下方切换该节点自定义的 SQL / 数据 / 图表等详细证据，不改变状态** | `<dr-triage>`（内置 DOM，无额外运行时） | [components/triage-tree.md](components/triage-tree.md) |
| 沿排查树结构列数据测试用例：XMind 风格中心主题、左右彩色分支、优先级与预期断言 | `<dr-testmap>`（内置 DOM / SVG，无额外运行时） | [components/testmap.md](components/testmap.md) |
| 指标注册表、行内 token、JSON 指标卡、发现卡 | `data-dr-metrics` `<dr-metric>` `<dr-kpi>` `<dr-findings>` | [components/data-components.md](components/data-components.md) |
| 排行榜、交叉表、口径附录、数据质量 | `<dr-ranking>` `<dr-pivot>` `<dr-provenance>` `<dr-quality>` | [components/data-components.md](components/data-components.md) |
| 基础图表、独立可排序/可导出表格 | `<dr-chart>` `<dr-table>` | [components/charts-tables.md](components/charts-tables.md) |
| 漏斗、组合、瀑布、K 线、箱线、热力、桑基、树图、雷达、仪表、地图 | `<dr-chart>`/`<dr-sql>` 的扩展可视化配置 | [components/extended-charts.md](components/extended-charts.md) |
| 独立代码块、Mermaid、信息图、T8 叙述、Excalidraw 场景 | `<dr-code>` `<dr-mermaid>` `<dr-infographic>` `<dr-t8>` `<dr-excalidraw>` | [components/diagrams.md](components/diagrams.md) |
| 提示条、折叠、2–6 栏分栏、单页应用式粘性顶部标签导航、12 列面板仪表盘 | `.dr-alert-*` `.dr-details` `.dr-cols-2..6` `<dr-toc>` `.dr-dashboard` `.dr-panel` `.dr-span-N` | [components/layout-containers.md](components/layout-containers.md) |
| 静态发现列表、标注框、口径卡、质量检查、徽标 | `.dr-findings` `.dr-callout` `.dr-defs` `.dr-checks` `.dr-badge` | [components/review-components.md](components/review-components.md) |

完整可运行样例：

- [examples/payment-investigation.html](examples/payment-investigation.html)：支付转化率骤降排查报告（KPI + 可按需组合视图的 `<dr-sql>` 证据卡 + `<dr-triage>` + 与排查树同构的 9 条用例 `<dr-testmap>` + 口径/质量检查）。可编辑源文件在 [examples/src/payment-investigation.html](examples/src/payment-investigation.html)。
- [examples/component-gallery.html](examples/component-gallery.html)：**全量组件图鉴**（12 个章节）：静态组件 + 三页签/无备注/仅数据+SQL 等证据卡变体 + 缩进推理流排查图（10 个节点各配独立详情模板）+ XMind 风格数据测试用例图 + 11 种 ECharts 扩展图表 + JSON 指标/发现/排行/交叉表/口径/质量 + Mermaid / Infographic / T8 / Excalidraw + 代码块、提示条、折叠、分栏、12 列仪表盘。源文件在 [examples/src/component-gallery.html](examples/src/component-gallery.html)。

## 必须遵守的规则

- **只用本地资源。** 不引用 CDN、外部脚本、外部样式、远程字体或远程图片。样式和运行时由 compose 内联；用户自己的图片请内嵌为 data URI，或改画成组件。
- **证据卡视图按需组合，出现的内容必须同源。** `<dr-sql>` 的「可视化 / 数据 / SQL」页签不再强制同时出现：省略 `visualization` 就只显示「数据 / SQL」（最常用的精简组合），只有两个及以上视图时才画页签条；也可用 `views: ["visualization" | "data" | "sql"]` 显式限定子集。不要把无关图表硬塞进纯核对卡，也不要在 SQL 卡里留空的禁用页签。同一张卡启用的「可视化」和「数据」页签读取同一份 `data.rows`，`sql.code` 只供复核、不执行；正文引用的关键数字要与数据行、备注一致。`notes` 仍位于视图之外，只要声明就始终可见。
- **排查图只读选中 + 自定义详情 + 响应式左右/上下布局。** `<dr-triage>` 主流程是缩进推理流：每个非根节点固定三行——标题、过程、结论分别独立成行；**同一布局内所有卡片等宽等高**。容器宽度 ≥1040px 时主流程在左（632px）、详情在右并排，卡片统一 **440×70px**、每层缩进 40px；容器不足 1040px 时详情移到主流程下方，视口 ≥1024px 时卡片统一 **720×70px**、每层缩进 50px；更窄屏幕宽度自适应、高度随换行变化。主流程由一层 `pointer-events:none` 的 SVG 绘制带圆角的树状连接线（竖干从父卡左侧向下，弯入各子卡）；**卡片内部没有装饰性竖条**。线色跟随子节点状态：活跃蓝 `#2563EB`、聚焦绿 `#10B981`、根因绿 `#059669`、已剪枝淡灰 `#CBD5E1`。根节点是红描边现象卡，`active` 为蓝色命中下钻，直接托着 `root-cause` 的 `active` 中间层为绿白聚焦态，`pruned` 为明显淡化的灰卡，根因叶子为浅绿底已锁定。每个节点必须写 `label/status/process/conclusion`；点击（或键盘激活）只移动单选高亮、更新底部“已选中”读行，并把详情区换成该节点的 `<template data-dr-triage-view="节点id或view">` 模板内容 + 结论条。模板里可直接写按需组合视图的 `<dr-sql>`、`<dr-table>`、`<dr-chart>`、`.dr-triage-brief` 文案或任意 HTML；模板按需克隆挂载，未配置则显示提示。它**不能**收起/展开、恢复剪枝或改任何状态/过程/结论，连接线颜色也不会因选中改变。点空白处或按 Esc 取消选择；需要联动外部界面时监听 `dr-triage-select` 事件（`event.detail` 含 `id/label/status/node`，取消时 `id` 为 `null`）。
- **数据测试用例图沿用排查树结构。** 需要把排查路径写成测试清单时，用 `<dr-testmap>`：中心主题 `root` + 递归 `children`，与 `<dr-triage>` 保持相同拓扑与节点 id；每个非根节点必须写 `label/code/priority/expected`，`result` 可选（`pass/fail/pending/blocked`）。`side` 与 `color` 只写在 `root.children` 的顶层分支；后代自动继承分支色。它是只读 XMind 风格思维导图，不执行测试、不推断结果；合成演示时结果状态也必须声明为演示。导图在窄容器内由卡片自己横向平移并自动对准中心主题，不能把整页撑宽。
- **指标一次声明。** 同一数字在正文、指标卡、发现卡、口径附录、T8/Infographic 中出现时，优先放到页面顶部 `data-dr-metrics` 注册表，再用 `<dr-metric ref="...">`、`metricRef` 或 `{{metric_id}}` token 引用；不要各处手抄不同版本。
- **百分比按小数存储。** `58.7%` 在数据里写 `0.587`，列格式用 `{"style":"percent","decimals":1}`。百分点差值同样存小数：`-11.6pp` 写 `-0.116`，格式用 `percentage-points`。详细格式见 SQL 组件文档。
- **安全地写 JSON。** JSON 字符串里的换行写 `\n`，引号转义；不要让 JSON 文本里出现字面量 `</script>`。原始数据中的文本会由运行时转义后再插入页面，作者不需要也不应该拼 innerHTML。
- **每个结论有证据锚点。** 用 `<dr-sql id="ev-xxx">` 或 `<dr-triage id="ev-xxx">` 给证据加锚点，在发现列表或根因标注框里用 `<a class="dr-evidence-link" href="#ev-xxx">…</a>` 链接过去。
- **备注是可选的，不是装饰。** `<dr-sql>` 不声明 `notes` 时底部备注区完全不渲染；声明时只显示紧凑的彩色圆点条目列表，不渲染「备注」标题或图标（`notesTitle` 已废弃）。内容优先写三类信息：口径（怎么算）、读数（这张图说明了什么）、边界/数据性质（不能说明什么、是否合成数据）。多视图时的页签保持超紧凑：约 21px 高、贴近文字高度，紧贴下方内容分隔线。
- **颜色表示语义。** 红 = 恶化/异常，绿 = 良好或根因，蓝 = 活跃证据/中性强调，琥珀 = 待复核或提醒，灰 = 已排除/普通信息。同时用文字和图形区分，不能只靠颜色。
- **不要手改内置产物。** `assets/drender.js`、`assets/vendor/*.min.js` 是构建产物；要改运行时、组件或主题，编辑 `src/runtime/` 或 `assets/drender.css` 后运行 `node src/build-runtime.mjs`。文档和样式可以直接维护。

## 写作与设计基调

- 面向需要复核和决策的读者：标题给判断，摘要给答案，指标卡给规模，证据卡给细节，排查图给路径、点击节点给该环节的详细证据，口径与质量检查给可信度。
- 一页只讲一个核心问题。先写最重要的结论和根因，再展开次要发现；不要把所有能画的图都堆上去。
- 版式是**单页数据应用 / 工作台，不是文档或目录站**：`.dr-page` 最大宽度 1480px（宽画布，桌面内边距约 24px），默认正文约 12.6px、卡片正文约 10.8–12.5px 的高密度尺度，间距反复收紧。头部 `.dr-hero` 是紧凑应用标题卡：桌面左标题摘要、右 2×2 元信息小方块，约 12px 内边距；分节不再使用大号章节编号（`.dr-section-num` 隐藏），标题约 15.6px、说明约 11.3px，上间距约 14px。用 `.dr-workbench` 把结论卡与证据卡左右并排、`.dr-review-grid` 把口径与质检左右并排、`.dr-grid-auto` 让多张图表自适应 3/2/1 列。数字用 `font-variant-numeric: tabular-nums`（主题已处理），单位与口径紧跟数字。`<dr-toc>` 是页首的**粘性横向标签导航**：左侧小 Logo、品牌名 `data-title` 与小徽标 `data-badge`，右侧短标签 `items` 直接点击；整体 `position:sticky; top:8px` 带毛玻璃与轻投影，随滚动自动高亮当前章节，移动端标签区横向滑动。不是可展开的目录抽屉，也不在角落放独立悬浮按钮。
- 中文正文用简洁直白的句子；避免空泛的“赋能”“全面提升”。不确定就写“待复核”“估计”“基于当前证据”。
- 可访问性：页签支持方向键、Home、End（单视图不渲染页签条）；数据表可点击列名排序；`<dr-sql>` 图表有 `role="img"` 与 `aria-label`；`<dr-triage>` 节点是原生按钮（`aria-pressed`、方向键移动焦点、Enter/Space 选择、Esc 取消），维护读屏可读的文字版摘要并用 `aria-live` 通报选中结果，嵌套证据卡保留各自的可访问性；`<dr-testmap>` 视觉画布隐藏给读屏器，另提供按树顺序输出编号、优先级、结果、标题与断言的文字大纲。

## 自检清单

- [ ] 开工前已确认 Node.js ≥ 22.13 可用；成品验收环境有现代浏览器。
- [ ] `compose.mjs` 输出显示 `self-contained`，没有外部资源警告。
- [ ] `check.mjs` 对交付的 HTML 返回 OK，没有指向不存在字段的图表配置。
- [ ] 合成数据/演示口径已在页面显著位置声明；真实数据没有编造来源或更新时间。
- [ ] `<dr-sql>` 只显示实际启用的视图：三页签卡都能切换、仅数据+SQL 的卡没有可视化页签、单视图没有多余页签条；页签紧贴内容，SQL 高亮与复制可用；省略 `visualization` 或 `sql.code` 时对应视图完全不出现。
- [ ] `<dr-triage>` 至少定位到一个根因（`root-cause` 叶子）；每个节点都有 `process`、`conclusion` 与对应 `<template data-dr-triage-view>` 详情；点击任意节点只移动选中态并在下方加载该节点的模板（含其中的 SQL / 数据 / 图表）与结论，剪枝/根因状态、主卡文案和布局保持不变；未配置模板时有友好提示；剪枝节点明显淡化。
- [ ] `<dr-testmap>` 的父子关系与排查树一致；每个非根节点都有 `code/priority/expected`，结果只使用允许的枚举并标明是否为演示；宽屏能看到左右彩色分支与完整贝塞尔曲线，窄屏在卡片内横向平移、初始视野对准中心且页面无横向溢出。
- [ ] 用到扩展图表、Mermaid、Infographic、T8 时对应运行时已由 compose 自动内联；`dr-table` 的导出 CSV、复制表格正常。
- [ ] 在 1440 / 1280 宽屏检查整体呈工作台感：顶部粘性标签导航吸顶且滚动时高亮当前章节；hero 为紧凑应用标题卡，分节无大号编号，根因区与复核区按左右双栏、ECharts 多列栅格利用宽画布；整体高度较文档式排版明显下降。手机宽度下卡片单列、导航标签可横向滑动、宽表与详情内证据卡各自横向滚动，排查图主流程不挤压变形，页面无横向溢出。
- [ ] 打印样式下卡片阴影移除、主要模块不被拆页。
