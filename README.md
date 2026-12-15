# drender-skill

**用 skill + HTML 组件，让 Agent 产出可复核、可展示的数据报告。**

`drender-skill` 是一个可独立分发的 Agent Skill：自带说明、组件参考、设计系统、离线运行时和合成脚本。Agent 读 [`SKILL.md`](drender-skill/SKILL.md)，用普通 HTML 加 `dr-*` 自定义元素写报告，一条命令合成**单个可离线打开的 HTML**。不需要安装插件、连数据库或访问 CDN。

## 先看效果

| 文件 | 内容 |
| --- | --- |
| [支付转化率骤降排查报告](drender-skill/examples/payment-investigation.html) | 结论先行的完整报告：KPI、根因标注、`<dr-sql>` 分时证据卡、缩进推理流 `<dr-triage>` 排查图（点击节点查看各自详细证据）、口径与质量检查。**合成演示数据**。 |
| [全组件图鉴](drender-skill/examples/component-gallery.html) | **迁移旧 drender 全部组件后的全量图鉴（11 个章节）**：静态组件、SQL 证据卡（含无备注变体）、缩进推理流排查图与 10 个自定义节点详情模板、11 种 ECharts 扩展图表、JSON 指标/发现/排行/交叉表/口径/质量、代码块、Mermaid、Infographic、T8、Excalidraw、提示条、折叠、2–6 栏、12 列仪表盘与悬浮目录。 |

两个 HTML 都可以双击打开，断网也能用。可编辑源文件在 [`drender-skill/examples/src/`](drender-skill/examples/src/)，预览图在 [`drender-skill/examples/assets/`](drender-skill/examples/assets/)。

## 快速开始

```sh
# 1. 复制骨架到工作区
cp drender-skill/templates/report-source.html my-report.src.html

# 2. 用 HTML + 组件写报告（字段说明见 drender-skill/components/）

# 3. 合成单文件（只需 Node.js，无需 npm install）
node drender-skill/scripts/compose.mjs my-report.src.html -o my-report.html

# 4. 静态检查 JSON、字段引用、状态枚举与外部资源
node drender-skill/scripts/check.mjs my-report.html
```

## 依赖（先看）

- **使用 skill 的唯一硬性运行时是 Node.js ≥ 22.13**：跑合成与检查脚本，只用内置模块，不需要 `npm install`。已在本机 v24.14.1 验证。
- **预览/验收需要一个现代浏览器**（Canvas、Custom Elements、ES2020）；最终读者同样只需要浏览器，不需要 Node。
- **产物运行时已全部内置并按需内联**：`assets/drender.css` 总是内联；核心 `assets/drender.js` 只在页面出现任一 `dr-*` 组件时注入（纯 HTML/CSS 页面约 64 KB，不含脚本）；AntV G2 5.4.8 / Apache ECharts 6.1.0 / Mermaid 12.2.0 / AntV Infographic 0.2.20 / AntV T8 0.3.1 均为官方离线包，只有用到对应组件或图表类型时才内联。`<dr-triage>` 排查图与节点详情模板由核心 DOM/SVG 运行时绘制，不再需要 G6；Excalidraw 场景由轻量只读 SVG 渲染器处理。无 CDN、远程字体、前端框架、地图瓦片或网络请求。
- **仅维护/重建/浏览器回归**需要仓库根开发依赖：pnpm、esbuild、`@antv/g2`、`playwright-core`（ECharts/Mermaid/Infographic/T8 的官方源文件取自旧包已安装依赖；`@antv/g6` 留在旧实现依赖里，drender-skill 不再使用）。
- **不需要**：数据库驱动、SQL 执行引擎、MCP、API Key、Python、pip 或云服务。

完整版本、许可、组件对应关系见 [`drender-skill/DEPENDENCIES.md`](drender-skill/DEPENDENCIES.md)。

## 组件库

| 类别 | 组件 | 说明 |
| --- | --- | --- |
| 报告外壳与静态展示 | `.dr-page` `.dr-hero` `.dr-section` `.dr-grid-*` `.dr-footer-rule`；`.dr-kpi-grid` `.dr-kpi`；`.dr-findings` `.dr-callout` `.dr-defs` `.dr-checks` `.dr-badge` | 浅色纸面、响应式栅格、打印适配；静态 KPI 与发现/标注/口径/质量清单 |
| SQL 证据卡 | `<dr-sql>` | **可视化 / 数据 / SQL** 三页签（紧贴内容的下划线样式）；底部 `notes` 可选备注；G2 基础图表 + ECharts 扩展图表；可排序数据表；高亮可复制 SQL |
| 数据排查图 | `<dr-triage>` | **缩进推理流**（内置 DOM/SVG，无 G6）：红色现象根、蓝色命中下钻、绿白聚焦根因、浅绿已锁定；已剪枝明显淡化；**只读选中**：点击只选中节点并在下方加载该节点自定义的 `<template>` 详情（内嵌 `<dr-sql>`/`<dr-table>`/`<dr-chart>` 或任意 HTML）与结论，不收起/展开/改状态；原生按钮键盘可用与读屏摘要 |
| 指标与 JSON 数据组件 | `data-dr-metrics` `<dr-metric>` `<dr-kpi>` `<dr-findings>` `<dr-ranking>` `<dr-pivot>` `<dr-provenance>` `<dr-quality>` | 指标一次声明多处复用；JSON 指标卡带涨跌/迷你趋势；发现卡；排行；透视/交叉表；口径附录；质量快照自动统计 |
| 基础与扩展图表 | `<dr-chart>` `<dr-sql>` | AntV G2：line/area/column/bar/pie/donut/scatter；Apache ECharts：funnel/combo/waterfall/candlestick(K线)/boxplot/heatmap/sankey/treemap/radar/gauge/map |
| 独立数据表 | `<dr-table>` | 原生可排序表格、默认排序、徽标列、数值格式、导出 CSV、复制表格、可选备注 |
| 说明与图示 | `<dr-code>` `<dr-mermaid>` `<dr-infographic>` `<dr-t8>` `<dr-excalidraw>` | 可折叠 SQL 代码块与复制；Mermaid 流程图；AntV Infographic 信息图；AntV T8 叙述文本与 token；Excalidraw 场景轻量只读 SVG |
| 版面容器与导航 | `.dr-alert-note/warning/success` `<details class="dr-details">` `.dr-cols-2..6` `<dr-toc>` `.dr-dashboard` `.dr-panel` `.dr-span-1..12` | 提示条、折叠详情、2–6 栏并排分栏、左上角悬浮目录、12 列仪表盘面板栅格 |

每种组件的字段、交互与示例见 [`drender-skill/components/`](drender-skill/components/README.md)；完整说明见 [`drender-skill/README.md`](drender-skill/README.md)。

## 为什么是 skill + HTML

- **分发轻**：一个目录就是完整能力。样式、全部图表/图示运行时、合成与检查脚本全都随 skill 走，产物是自包含 HTML。
- **有边界**：数据用 JSON 快照，图表与表格同源；百分比、百分点等数值格式由列定义统一控制；运行时转义文本，不执行报告里的 SQL。
- **能展示也有品味**：内置一套为数据复盘设计的设计系统（KPI 语义色、证据卡紧凑页签、根因/剪枝颜色、11 种扩展图表、图示与版面容器、打印与移动端适配），不是让模型每次从零写 CSS。
- **可复核**：结论链接证据锚点，指标注册表让同一数字在正文/卡片/口径/T8 中一致；SQL 卡把图、明细、源端查询放在一起并允许写口径备注；口径定义、质量检查与只读选中、点开即见详细证据的排查图作为一等组件。

## 目录

```text
drender-skill/
  SKILL.md                 # Agent 入口（依赖置顶）
  DEPENDENCIES.md          # 使用 / 运行时 / 维护三类依赖明细
  README.md                # 面向使用者的详细说明
  components/              # 各组件字段、示例、交互与视觉规范（含扩展图表/数据组件/图示/版面）
  templates/report-source.html
  assets/drender.css       # 主题与组件样式（可直接编辑）
  assets/drender.js        # 运行时（构建产物，可读，约 127 KB）
  assets/vendor/           # G2 / ECharts / Mermaid / Infographic / T8 官方离线包
  src/runtime/             # 运行时源码（ES modules）
  src/build-runtime.mjs    # 重建运行时并同步 vendor
  scripts/compose.mjs      # 源 HTML → 自包含 HTML
  scripts/check.mjs        # 静态校验（覆盖全部迁移组件）
  examples/                # 成品、源文件、预览图
```

本地已可通过 `.agents/skills/drender-skill` 发现该 skill（指向仓库根目录下的 `drender-skill/`）。

## 开发

```sh
pnpm install
node drender-skill/src/build-runtime.mjs

node drender-skill/scripts/compose.mjs drender-skill/examples/src/payment-investigation.html -o drender-skill/examples/payment-investigation.html
node drender-skill/scripts/compose.mjs drender-skill/examples/src/component-gallery.html -o drender-skill/examples/component-gallery.html
node drender-skill/scripts/check.mjs drender-skill/examples/*.html
```

修改运行时请编辑 `drender-skill/src/runtime/` 后重新构建；修改主题直接编辑 `drender-skill/assets/drender.css`。`assets/drender.js` 与 `assets/vendor/*.min.js` 是构建/同步产物。

## 旧版实现

仓库早先的 `md-report/1` Markdown 渲染器与 DSH 插件仍保留在 `packages/`、`plugins/`、`.agents/skills/drender-report/` 中，供已有使用者参考；当前主推的数据报告分发形态是上面的 `drender-skill`。

## 许可证

MIT
