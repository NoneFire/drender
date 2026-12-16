# drender-skill

**用 skill + HTML 组件，让 Agent 产出可复核、可展示的数据报告。**

`drender-skill` 是一个可独立分发的 Agent Skill：目录自带说明、组件参考、主题样式、离线运行时和合成脚本。Agent 读 `SKILL.md`，用普通 HTML 加 `dr-*` 自定义元素写报告源文件，一条命令合成**单个可离线打开的 HTML**。不需要安装插件、连数据库或访问 CDN。

组件库覆盖基础报告组件、11 种 ECharts 扩展图表、排名/交叉表/口径/质量等 JSON 数据组件、Mermaid/Infographic/T8/Excalidraw 图示，以及提示条/折叠/分栏/仪表盘等版面容器。整页按**单页数据应用 / 工作台**设计：宽画布、紧凑应用标题卡、去章节编号、高密度卡片、左右并排的证据工作台，以及粘性横向标签导航。

## 依赖（先看）

| 依赖 | 要求 | 何时需要 |
| --- | --- | --- |
| **Node.js** | **≥ 22.13**（实测 v24.14.1），只用内置模块 | **必需**：运行 `compose.mjs` / `check.mjs`。不需要 `npm install`。 |
| 现代浏览器 | Canvas、Custom Elements v1、ES2020 | 生成时不需要；预览、验收与最终读者需要。 |
| AntV G2 5.4.8 | MIT，官方 UMD | **已内置**，仅 `<dr-sql>`/`<dr-chart>`（以及模板内的同类证据卡）使用基础图表类型时按需内联。 |
| Apache ECharts 6.1.0 | Apache-2.0，官方 UMD | **已内置**，仅漏斗、组合、瀑布、K 线、箱线、热力、桑基、树图、雷达、仪表、地图时内联。 |
| Mermaid 12.2.0 / AntV Infographic 0.2.20 / AntV T8 0.3.1 | MIT，官方 UMD | **已内置**，分别只在 `<dr-mermaid>` / `<dr-infographic>` / `<dr-t8>` 时内联。 |
| 核心 `assets/drender.css` + `assets/drender.js` | 本仓库自带 | **已内置**。样式总是内联；任一 `dr-*` 组件出现时才内联核心 JS；纯 HTML/CSS 页面不含脚本。 |
| Excalidraw 场景 | 本仓库自带轻量只读 SVG 渲染器 | **已内置**，无需 19 MB 官方编辑器。 |
| pnpm、esbuild、`@antv/g2`、`echarts`、`mermaid`、`@antv/infographic`、`@antv/t8`、`playwright-core` | 仓库根开发依赖 | **仅维护/重建/浏览器回归时需要**。 |

不需要：数据库驱动、SQL 执行引擎、MCP、API Key、网络、CDN、远程字体、地图瓦片服务、Python 或任何外部前端框架。完整版本号、大小、许可与组件依赖矩阵见 [`DEPENDENCIES.md`](DEPENDENCIES.md)。

## 直接看效果

两个文件都可以双击在浏览器打开，断网也能用：

- [支付转化率骤降排查报告](examples/payment-investigation.html)：单页数据排查工作台。顶部是带品牌与 4 个短标签的粘性导航；紧凑应用标题卡下是 4 张 KPI、左结论右证据并排的根因区（`.dr-workbench`）、左右并排的缩进推理流 `<dr-triage>` 排查图（10 个节点分别点开详细证据）、左右并排的口径与质量检查（`.dr-review-grid`）。
- [全组件图鉴](examples/component-gallery.html)：网页应用式全量图鉴。顶部为带 11 个短标签的粘性导航（滚动自动高亮）；11 个章节在宽画布上紧凑排布，覆盖静态组件、无备注 SQL 证据卡变体、AntV G2、11 种 ECharts 扩展图表（宽屏三列）、缩进推理流排查图与节点详情模板、JSON 指标/发现/排行/交叉表/口径/质量、代码块、Mermaid、Infographic、T8、Excalidraw、提示条、折叠、分栏与 12 列仪表盘。

可编辑的源文件在 [`examples/src/`](examples/src/)，预览截图在 [`examples/assets/`](examples/assets/)。

## 快速开始

```sh
# 1. 复制模板到你的工作区
cp drender-skill/templates/report-source.html my-report.src.html

# 2. 按需要填写 HTML 和组件 JSON（语法见 SKILL.md 和 components/）

# 3. 合成自包含 HTML（只需要 Node.js，无需 npm install）
node drender-skill/scripts/compose.mjs my-report.src.html -o my-report.html

# 4. 静态检查
node drender-skill/scripts/check.mjs my-report.html
```

`compose` 只把页面实际用到的运行时内联进去：纯 HTML/CSS 文案页约 78 KB（只有内联样式，不含脚本）；带 AntV G2 的证据卡加约 1.06 MB；`<dr-kpi>`/`<dr-ranking>`/`<dr-table>`/`<dr-triage>`/`<dr-toc>` 等核心组件只需约 128 KB 核心运行时（`<dr-triage>` 的排查图、节点详情模板与嵌套证据卡切换都在这份运行时里）。主排查报告约 1.3 MB；全量图鉴同时展示所有引擎约 8.7 MB。全部离线可用。

## 目录

```text
drender-skill/
  SKILL.md                     # Agent 入口：依赖、工作流、硬规则、路由
  DEPENDENCIES.md              # 依赖清单：使用/运行时/维护三类依赖与版本
  README.md                    # 本文件
  components/                  # 各组件的字段、示例、交互与视觉规范
  templates/report-source.html # 报告骨架
  assets/
    drender.css                # 主题与全部组件样式（可直接编辑）
    drender.js                 # 构建后的运行时（UI + 数据组件 + 图示 + 图表水合）
    vendor/                    # 官方 UMD：g2 / echarts / mermaid / infographic / t8
  src/runtime/                 # 运行时源码（ES modules）
  src/build-runtime.mjs        # 重建 assets/drender.js 并复制 vendor
  scripts/compose.mjs          # 源 HTML -> 自包含 HTML（按需内联）
  scripts/check.mjs            # 静态校验组件 JSON、字段与离线资源
  examples/                    # 成品、源文件与预览图
```

## 组件库全览

### 1. 报告外壳与静态展示

- 应用外壳：`.dr-page`（最大 1480px 宽画布）`.dr-hero`（紧凑应用标题卡，桌面左标题摘要、右 2×2 元信息小方块）`.dr-eyebrow` `.dr-status` `.dr-deck` `.dr-hero-meta` `.dr-section` `.dr-section-head`（去大号章节编号）`.dr-grid-*` `.dr-grid-auto` `.dr-workbench` `.dr-review-grid` `.dr-footer-rule`。
- 静态指标卡：`.dr-kpi-grid` `.dr-kpi`（`is-alert` / `is-good`）`.dr-kpi-value` `.dr-delta` `.dr-unit` `.dr-kpi-note`。
- 可复核文案：`.dr-findings` 发现列表、`.dr-evidence-link`、`.dr-callout`（绿/蓝/琥珀/红）、`.dr-defs` 口径卡、`.dr-checks` 质量清单、`.dr-badge`、`.dr-status`。

### 2. SQL 证据卡 `<dr-sql>`（重点）

一张卡三个页签：**可视化 / 数据 / SQL**；页签采用紧贴内容分隔线的下划线样式与浅蓝底，高度压到约 21px、与文字本身差不多高，视觉上和下方图表连成一体。底部 `notes` 可选，直接显示带彩色圆点的条目，不再出现「备注」标题或图标。

- 可视化支持 AntV G2 基础类型与 Apache ECharts 扩展类型（引擎自动选择）。
- 数据页签是同一份 `data.rows`，点击列名排序；数值格式统一由列定义控制。
- SQL 页签展示带语法高亮的源端查询，可一键复制；SQL 只供复核，不在浏览器执行。
- `notes` 省略时底部完全不渲染；声明后可写口径、读数、数据性质声明。切页签仍可见。

### 3. 数据排查图 `<dr-triage>`（重点，缩进推理流 + 自定义详情）

主流程是「缩进推理流（Indented Reasoning Flow）」，由内置 DOM 运行时绘制，整页采用高密度紧凑排版：

- 每个非根节点都分三行展示：标题行、独立的过程行、独立的结论行（已剪枝与根因锁定也不再合并成一行）。同一布局内所有卡片**等宽等高**：宽容器左右并排时统一 `440×70px`、每层缩进 40px；窄容器上下展示且视口 ≥1024px 时统一 `720×70px`、每层缩进 50px；手机等 ≤1023px 宽度自适应、高度随换行内容变化。父卡左侧由圆角树状连接线弯入各子卡，卡片内部不加装饰竖条。
- 蓝色「命中下钻」是追踪路径（结论蓝字加粗，连线蓝 `#2563EB`）；直接托着根因的那一层自动变为绿白「聚焦根因」（连线绿 `#10B981`）；灰化的「已剪枝」整体更淡（约 0.64 不透明度、无投影，连线淡灰 `#CBD5E1`）；根因叶子为浅绿底、绿描边与深绿文字「已锁定」（连线绿 `#059669`）。悬停/选中只会稍微提起可读性并加蓝色外圈，不改变状态、文案或连线颜色。
- **点击 / 键盘激活只能选中对应节点**：只移动选中高亮与底部「已选中：xxx（状态）」读行，同时把详情区切换成该节点的详细排查过程（宽屏在右侧，窄屏在下方）。不收起/展开、不恢复剪枝、不改任何状态或文字；点击空白处或按 Esc 取消选择。
- **响应式左右 / 上下布局**：`.dr-triage` 使用容器查询，宽度 ≥1040px 时主流程在左（632px）、详情在右（剩余宽度），中间 1px 竖线分隔；窄于 1040px 时详情移到主流程下方，以 1px 横线分隔。多个节点可共用模板，同一时刻只显示被选中节点的内容。
- **详情内容完全自定义**：在 `<dr-triage>` 里为每个节点写 `<template data-dr-triage-view="节点id或自定义view">`，里面可以放 `<dr-sql>`（同一张卡可视化 / 数据 / SQL 三页签）、`<dr-chart>`、`<dr-table>`、`.dr-triage-brief` 说明条或任意 HTML。选中哪个节点，就克隆并挂载哪个模板，并在详情区末尾显示该节点的 `conclusion` 结论条。未配置模板会给出明确提示。
- 报告示例与全量图鉴的 10 个节点各有独立详情：排查说明 + 一张证据卡，覆盖折线、分组柱形、分组条形、环形图，全部带数据明细、SQL 与读数备注。宿主可监听 `dr-triage-select` 事件联动外部界面。

### 4. 完整组件能力清单

| 能力 | 组件 | 说明 |
| --- | --- | --- |
| KPI、sparkline、指标 token | `<dr-kpi>` `<dr-metric>` + `data-dr-metrics` 注册表 | 一次声明，在正文/卡片/发现卡/口径/T8/Infographic 复用 |
| 基础统计图 line/area/column/bar/pie/scatter（+ donut） | `<dr-chart>` `<dr-sql>`（AntV G2） | 宽表多指标、长表多系列、颜色/线宽/虚线 |
| funnel / combo / waterfall / candlestick(K 线) / boxplot / heatmap / sankey / treemap / radar / gauge / map | `<dr-chart>` `<dr-sql>`（Apache ECharts 自动路由） | 11 种扩展类型，字段与示例见 `components/extended-charts.md` |
| ranking 排行 | `<dr-ranking>` | 降序、柱长、格式化值、占比、limit |
| pivot 交叉表 | `<dr-pivot>` | sum/avg/min/max/count/first、行/列合计、行标题 |
| data-table 数据表 | `<dr-table>`（原生表格） | 排序、默认排序、徽标列、数值格式、吸顶表头、导出 CSV、复制表格 |
| findings 发现卡 | `<dr-findings>`（JSON）与 `.dr-findings`（静态） | risk/opportunity/info/positive、metricRef、行动/责任方、证据锚点 |
| provenance 口径附录 | `<dr-provenance>` 与 `.dr-defs` | definition/numerator/denominator/source/asOf/owner |
| quality 数据质量 | `<dr-quality>` 与 `.dr-checks` | 从行快照自动统计行数、列数、缺失值；可加备注 |
| sql 代码块 | `<dr-code>` | 可折叠、SQL 高亮、复制，只展示不执行 |
| mermaid | `<dr-mermaid>` | Mermaid 12.2.0 离线运行时 |
| infographic | `<dr-infographic>` | AntV Infographic 0.2.20 离线运行时，支持 token |
| antv-t8 | `<dr-t8>` | AntV T8 0.3.1 叙述文本，支持 token 与 assessment |
| excalidraw 关系图 | `<dr-excalidraw>` | 轻量只读 SVG 渲染官方 scene 常见元素 |
| note / warning / success 提示条 | `.dr-alert-note` `.dr-alert-warning` `.dr-alert-success` | 纯 CSS |
| details 折叠块 | `<details class="dr-details">` | 原生折叠、键盘可用 |
| column 并排分栏 2–6 列 | `.dr-cols-2` … `.dr-cols-6` | 响应式自动堆叠 |
| dashboard 12 列 panel 栅格 | `.dr-dashboard` `.dr-panel` `.dr-span-1..12` | 浅色主题面板栅格 |
| 粘性顶部标签导航 | `<dr-toc data-title="品牌" data-badge="徽标">` + JSON `items` | 左小 Logo、品牌、徽标 + 右侧横向短标签（带序号，可直接点击跳转）；`position:sticky; top:8px` 毛玻璃吸顶，滚动时自动高亮当前章节（`aria-current="location"`），移动端标签区横向滑动；没有目录展开按钮或弹层 |

字段与示例见 [`components/README.md`](components/README.md) 索引。

## 维护与构建

仅重建运行时和跑浏览器回归时需要仓库根开发依赖：`esbuild`、`@antv/g2`、`echarts`、`mermaid`、`@antv/infographic`、`@antv/t8`、`playwright-core`。全部 vendor 源文件都来自本仓库根 `node_modules`，详见 [`DEPENDENCIES.md`](DEPENDENCIES.md)。修改 `src/runtime/` 或 `assets/drender.css` 后：

```sh
pnpm run build                 # 重建 assets/drender.js 并同步全部 vendor
pnpm run examples:skill        # 重新合成报告与全量图鉴
pnpm run check:skill           # 静态检查两个成品
pnpm run verify                # 依次执行以上三步
```

`assets/drender.js` 是构建产物，Skill 使用者不需要安装依赖或运行构建。

## 边界

- Skill 本身不连接数据库、不执行 SQL、不抓取数据。Agent 负责把查询/计算好的结果行写入快照；页面内的 SQL 是供复核的源端查询文本。使用合成数据时页面必须标明。
- 输出默认浅色主题，面向桌面阅读与打印；窄屏下卡片单列、主排查流不横向滚动，宽表、代码块与详情内证据卡在各自容器横向滚动。
- Excalidraw 为轻量只读 SVG 渲染（常见形状子集），不带编辑器与官方手绘抖动；需要官方导出效果可先用外部工具导出 SVG 放入 `svg` 字段。
- 排查图节点是原生按钮：支持 Tab、方向键移动焦点、Enter/空格选中、Esc/空白取消；宿主联动可监听 `dr-triage-select` 事件或使用只读控制器。
- 主题、组件和运行时都是本仓库源码，可直接扩展新的 `dr-*` 组件或在 `components/` 增补文档。
