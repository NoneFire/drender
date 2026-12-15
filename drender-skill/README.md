# drender-skill

**用 skill + HTML 组件，让 Agent 产出可复核、可展示的数据报告。**

`drender-skill` 是一个可独立分发的 Agent Skill：目录自带说明、组件参考、主题样式、离线运行时和合成脚本。Agent 读 `SKILL.md`，用普通 HTML 加 `dr-*` 自定义元素写报告源文件，一条命令合成**单个可离线打开的 HTML**。不需要安装插件、连数据库或访问 CDN。

旧 drender 的全部组件已迁移到这套 HTML 组件体系中：基础报告组件、11 种 ECharts 扩展图表、排名/交叉表/口径/质量等 JSON 数据组件、Mermaid/Infographic/T8/Excalidraw 图示，以及提示条/折叠/分栏/仪表盘/悬浮目录等版面容器。

## 依赖（先看）

| 依赖 | 要求 | 何时需要 |
| --- | --- | --- |
| **Node.js** | **≥ 22.13**（实测 v24.14.1），只用内置模块 | **必需**：运行 `compose.mjs` / `check.mjs`。不需要 `npm install`。 |
| 现代浏览器 | Canvas、Custom Elements v1、ES2020 | 生成时不需要；预览、验收与最终读者需要。 |
| AntV G2 5.4.8 / AntV G6 5.1.1 | MIT，官方 UMD | **已内置**，仅 `<dr-sql>`/`<dr-chart>` 的基础类型或 `<dr-triage>` 时按需内联。 |
| Apache ECharts 6.1.0 | Apache-2.0，官方 UMD | **已内置**，仅漏斗、组合、瀑布、K 线、箱线、热力、桑基、树图、雷达、仪表、地图时内联。 |
| Mermaid 12.2.0 / AntV Infographic 0.2.20 / AntV T8 0.3.1 | MIT，官方 UMD | **已内置**，分别只在 `<dr-mermaid>` / `<dr-infographic>` / `<dr-t8>` 时内联。 |
| 核心 `assets/drender.css` + `assets/drender.js` | 本仓库自带 | **已内置**。样式总是内联；任一 `dr-*` 组件出现时才内联核心 JS；纯 HTML/CSS 页面不含脚本。 |
| Excalidraw 场景 | 本仓库自带轻量只读 SVG 渲染器 | **已内置**，无需 19 MB 官方编辑器。 |
| pnpm、esbuild、`@antv/g2`、`@antv/g6`、`playwright-core` | 仓库根开发依赖（扩展运行时取自旧包） | **仅维护/重建/浏览器回归时需要**。 |

不需要：数据库驱动、SQL 执行引擎、MCP、API Key、网络、CDN、远程字体、地图瓦片服务、Python 或任何外部前端框架。完整版本号、大小、许可与组件依赖矩阵见 [`DEPENDENCIES.md`](DEPENDENCIES.md)。

## 直接看效果

两个文件都可以双击在浏览器打开，断网也能用：

- [支付转化率骤降排查报告](examples/payment-investigation.html)：结论先行的完整报告。包含 KPI 指标卡、根因标注框、`<dr-sql>` 分时证据卡（可视化 / 数据 / SQL 三页签 + 底部备注）、`<dr-triage>` 只读排查树、口径定义与质量检查。
- [全组件图鉴](examples/component-gallery.html)：一页看全库组件。11 个章节覆盖静态组件、无备注 SQL 证据卡变体、AntV G2/G6、11 种 ECharts 扩展图表、JSON 指标/发现/排行/交叉表/口径/质量、代码块、Mermaid、Infographic、T8、Excalidraw、提示条、折叠、分栏、12 列仪表盘与悬浮目录。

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

`compose` 只把页面实际用到的运行时内联进去：纯 HTML/CSS 文案页约 60 KB（只有内联样式，不含脚本）；带 AntV G2 的证据卡加约 1.1 MB；带 G6 排查树再加约 1.35 MB；`<dr-kpi>`/`<dr-ranking>`/`<dr-table>` 等核心数据组件只增加约 136 KB 核心运行时。主排查报告约 2.6 MB。全量图鉴同时展示所有引擎约 10 MB。全部离线可用。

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
    vendor/                    # 官方 UMD：g2 / g6 / echarts / mermaid / infographic / t8
  src/runtime/                 # 运行时源码（ES modules）
  src/build-runtime.mjs        # 重建 assets/drender.js 并复制 vendor
  scripts/compose.mjs          # 源 HTML -> 自包含 HTML（按需内联）
  scripts/check.mjs            # 静态校验组件 JSON、字段与离线资源
  examples/                    # 成品、源文件与预览图
```

## 组件库全览

### 1. 报告外壳与静态展示

- 报告外壳：`.dr-page` `.dr-hero` `.dr-eyebrow` `.dr-status` `.dr-deck` `.dr-hero-meta` `.dr-section` `.dr-section-head` `.dr-grid-*` `.dr-footer-rule`。
- 静态指标卡：`.dr-kpi-grid` `.dr-kpi`（`is-alert` / `is-good`）`.dr-kpi-value` `.dr-delta` `.dr-unit` `.dr-kpi-note`。
- 可复核文案：`.dr-findings` 发现列表、`.dr-evidence-link`、`.dr-callout`（绿/蓝/琥珀/红）、`.dr-defs` 口径卡、`.dr-checks` 质量清单、`.dr-badge`、`.dr-status`。

### 2. SQL 证据卡 `<dr-sql>`（重点）

一张卡三个页签：**可视化 / 数据 / SQL**；页签采用紧贴内容分隔线的下划线样式与浅蓝底，视觉上和下方图表连成一体。底部 `notes` 可选。

- 可视化支持 AntV G2 基础类型与 Apache ECharts 扩展类型（引擎自动选择）。
- 数据页签是同一份 `data.rows`，点击列名排序；数值格式统一由列定义控制。
- SQL 页签展示带语法高亮的源端查询，可一键复制；SQL 只供复核，不在浏览器执行。
- `notes` 省略时底部完全不渲染；声明后可写口径、读数、数据性质声明。切页签仍可见。

### 3. 数据排查树 `<dr-triage>`（重点，只读选中）

保留「叶子节点块视图」的信息结构，用 AntV G6 的 Canvas 自定义节点绘制，并做了紧凑化与视觉升级：

- 根节点：深色圆角胶囊 + 浅红降幅徽标；中间层级只留「加粗标题 + 带圆点的彩色结论胶囊」；叶子落成圆角卡片，固定展示**名称 / 核心数据 / 剪枝状态**；浅点阵底纹、更小的行距/缩进与清晰的字号层级。
- 蓝色是仍在追踪的活跃路径；绿色是通向根因的最后一层与根因块；被剪枝的叶子灰化淡化但仍可读。
- 布局利用横向空间：左侧是紧凑画布，右侧是只读「节点详情」栏。未选中时显示节点总数 / 已剪枝 / 根因块统计；选中后显示节点状态、核心数据或结论摘要，并注明“仅查看，不会修改状态”。
- **点击只能选中对应节点**：选中态只是叠加蓝色选中框/浅蓝底、底部「已选中：xxx（状态）」读出行与右侧详情。它不会收起/展开，也不会修改「已剪枝」「根因块」等任何状态、文案或布局；点击空白处取消选择。右侧详情栏底部还提供「键盘选择节点」下拉框，用键盘选择与点击效果一致。宿主可监听 `dr-triage-select` 事件联动外部界面。

### 4. 旧 drender 完整迁移清单

| 旧能力 | 新组件 | 说明 |
| --- | --- | --- |
| KPI、sparkline、指标 token | `<dr-kpi>` `<dr-metric>` + `data-dr-metrics` 注册表 | 一次声明，在正文/卡片/发现卡/口径/T8/Infographic 复用 |
| 基础统计图 line/area/column/bar/pie/scatter（+ donut） | `<dr-chart>` `<dr-sql>`（AntV G2） | 宽表多指标、长表多系列、颜色/线宽/虚线 |
| funnel / combo / waterfall / candlestick(K 线) / boxplot / heatmap / sankey / treemap / radar / gauge / map | `<dr-chart>` `<dr-sql>`（Apache ECharts 自动路由） | 11 种扩展类型，字段与示例见 `components/extended-charts.md` |
| ranking 排行 | `<dr-ranking>` | 降序、柱长、格式化值、占比、limit |
| pivot 交叉表 | `<dr-pivot>` | sum/avg/min/max/count/first、行/列合计、行标题 |
| data-table 数据表 | `<dr-table>`（旧 Tabulator 能力以原生表格实现） | 排序、默认排序、徽标列、数值格式、吸顶表头、导出 CSV、复制表格 |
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
| 左上角悬浮目录 TOC | `<dr-toc data-title="目录">` | 三条短横线，悬停/聚焦展开、点击固定、Esc 收起 |

字段与示例见 [`components/README.md`](components/README.md) 索引。

## 维护与构建

仅重建运行时和跑浏览器回归时需要仓库根开发依赖：`esbuild`、`@antv/g2`、`@antv/g6`、`playwright-core`，扩展运行时源文件由旧包依赖提供（详见 [`DEPENDENCIES.md`](DEPENDENCIES.md)）。修改 `src/runtime/` 或 `assets/drender.css` 后：

```sh
node drender-skill/src/build-runtime.mjs        # 重建 assets/drender.js 并同步全部 vendor
pnpm run examples:skill                         # 重新合成报告与全量图鉴
pnpm run check:skill                            # 静态检查两个成品
```

`assets/drender.js` 是构建产物，Skill 使用者不需要安装依赖或运行构建。

## 边界

- Skill 本身不连接数据库、不执行 SQL、不抓取数据。Agent 负责把查询/计算好的结果行写入快照；页面内的 SQL 是供复核的源端查询文本。使用合成数据时页面必须标明。
- 输出默认浅色主题，面向桌面阅读与打印；窄屏下卡片单列、宽表与排查画布横向滚动。
- Excalidraw 为轻量只读 SVG 渲染（常见形状子集），不带编辑器与官方手绘抖动；需要官方导出效果可先用外部工具导出 SVG 放入 `svg` 字段。
- 排查树交互仅为指针单选；键盘/宿主联动可通过 `dr-triage-select` 事件与控制器扩展，画布内不提供键盘移动选中框。
- 主题、组件和运行时都是本仓库源码，可直接扩展新的 `dr-*` 组件或在 `components/` 增补文档。
