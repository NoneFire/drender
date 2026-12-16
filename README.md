# drender-skill

**一个可独立分发的 Agent Skill：用 HTML 组件产出可复核、可展示、可离线打开的数据报告。**

整个仓库只维护 [`drender-skill/`](drender-skill/) 这一个 Skill。没有旧版渲染器、DSH 插件、TypeScript 包或站点工程。Agent 读 [`drender-skill/SKILL.md`](drender-skill/SKILL.md)，用普通 HTML 加 `dr-*` 自定义元素写报告，一条命令合成**单个自包含 HTML**。

## 直接看效果

| 文件 | 内容 |
| --- | --- |
| [支付转化率骤降排查报告](drender-skill/examples/payment-investigation.html) | 单页数据排查工作台：顶部粘性标签导航、紧凑应用标题卡、4 张 KPI、左结论右证据的根因区、`<dr-sql>` 分时证据卡、左右并排的缩进推理流 `<dr-triage>` 排查图（10 个节点各自点开查看按需组合的视图与结论；其中 4 张卡只有数据+SQL）、与排查树同构的 XMind 风格 `<dr-testmap>` 数据测试用例图（9 条用例）、左右并排的口径与质量检查。**合成演示数据**。 |
| [全组件图鉴](drender-skill/examples/component-gallery.html) | 网页应用式全量组件图鉴（12 个章节）：顶部粘性标签导航与紧凑标题卡；静态组件、证据卡（三页签、无备注、仅数据+SQL 等变体）、排查图与 10 个自定义节点详情模板、XMind 风格数据测试用例图、11 种 ECharts 扩展图表（宽屏三列栅格）、JSON 指标/发现/排行/交叉表/口径/质量、代码块、Mermaid、Infographic、T8、Excalidraw、提示条、折叠、分栏、12 列仪表盘。 |

两个 HTML 都可以双击打开，断网也能用。可编辑源文件在 [`drender-skill/examples/src/`](drender-skill/examples/src/)，预览图在 [`drender-skill/examples/assets/`](drender-skill/examples/assets/)。

## 作为 Skill 使用

Skill 目录就是 [`drender-skill/`](drender-skill/)，自带说明、组件参考、主题样式、离线运行时、示例、合成与检查脚本：

```sh
# 1. 复制报告骨架
cp drender-skill/templates/report-source.html my-report.src.html

# 2. 用 HTML + 组件写报告（字段说明见 drender-skill/SKILL.md 与 drender-skill/components/）

# 3. 合成单个离线 HTML（只需 Node.js，无需 npm install）
node drender-skill/scripts/compose.mjs my-report.src.html -o my-report.html

# 4. 静态检查 JSON、字段引用、状态枚举、详情模板与离线资源
node drender-skill/scripts/check.mjs my-report.html
```

仓库内已通过 `.agents/skills/drender-skill` 软链指向 `drender-skill/`，克隆后即可被支持 `.agents/skills/` 的 Agent 发现；其他宿主可以把 `drender-skill/` 整个目录复制或软链到自己的 skills 目录。

## 依赖

- **使用 Skill 的唯一硬性运行时是 Node.js ≥ 22.13**：`compose.mjs` 与 `check.mjs` 只用 Node 内置模块，**不需要 `npm install`**。已在本机 v24.14.1 验证。
- **查看 / 验收需要一个现代浏览器**（Canvas、Custom Elements、ES2020）；最终读者不需要 Node。
- **产物运行时全部内置并按需内联**：AntV G2 5.4.8、Apache ECharts 6.1.0、Mermaid 12.2.0、AntV Infographic 0.2.20、AntV T8 0.3.1 均已随 Skill 分发；`assets/drender.css` 与核心 `assets/drender.js` 总是可用。无 CDN、远程字体、外部图片、数据库或网络请求。
- **只有重建运行时或开发校验时才需要仓库根开发依赖**：pnpm 11、esbuild、`@antv/g2`、`echarts`、`mermaid`、`@antv/infographic`、`@antv/t8`、`playwright-core`。它们全部声明在根 [`package.json`](package.json)，不再依赖任何旧工程目录。

完整版本、许可、组件对应关系与运行时大小见 [`drender-skill/DEPENDENCIES.md`](drender-skill/DEPENDENCIES.md)。

## 组件能力

| 类别 | 组件 | 说明 |
| --- | --- | --- |
| 报告外壳与静态展示 | `.dr-page` `.dr-hero` `.dr-section` `.dr-grid-*` `.dr-grid-auto` `.dr-workbench` `.dr-review-grid` `.dr-kpi-grid` `.dr-kpi` `.dr-findings` `.dr-callout` `.dr-defs` `.dr-checks` `.dr-badge` | 单页应用式宽画布（最大 1480px）、紧凑应用标题卡、去编号模块标题、高密度卡片与响应式栅格；`.dr-workbench` 左右并排结论与证据，`.dr-review-grid` 并排口径与质检，`.dr-grid-auto` 自适应 3/2/1 列图表；打印适配 |
| 证据卡 | `<dr-sql>` | **可视化 / 数据 / SQL 按需组合**：可三者都有，也可省略图表只保留「数据 / SQL」，或用 `views` 指定子集；单视图不显示页签条；多页签约 21px 高、贴近文字；可选读数要点列表（不显示「备注」标题）；G2 / ECharts 仅在启用可视化时按需内联；同源可排序明细；高亮可复制 SQL |
| 数据排查图 | `<dr-triage>` | **缩进推理流**（内置 DOM + SVG 树状连线）：每个非根节点的标题、过程、结论分三行，同一布局内所有卡片等宽等高；宽容器（≥1040px）主流程在左、详情在右左右并排，窄容器上下展示；圆角树状连接线按状态着色，卡片内部无装饰竖条；点击节点只选中并加载该节点自己的 `<template>` 详情（可内嵌 SQL 证据卡、图表、数据表、任意 HTML）与结论 |
| 数据测试用例图 | `<dr-testmap>` | **XMind 风格思维导图**（内置 DOM + SVG 曲线，无额外运行时）：深色中心主题、左右彩色主分支、同色浅底子用例卡片、平滑贝塞尔连线；按排查树结构组织，每个非根节点是一条用例，显示编号、P0–P3 优先级、预期断言与可选结果；宽屏完整展开，窄容器卡片内平移并自动对准中心主题；带读屏文字大纲 |
| 指标与 JSON 数据组件 | `data-dr-metrics` `<dr-metric>` `<dr-kpi>` `<dr-findings>` `<dr-ranking>` `<dr-pivot>` `<dr-provenance>` `<dr-quality>` | 指标一次声明多处复用；KPI 卡、发现卡、排行、交叉表、口径、质量检查 |
| 图表与独立数据表 | `<dr-chart>` `<dr-table>` | G2 基础图表 + ECharts 11 种扩展图表；原生可排序、导出 CSV、复制表格 |
| 说明与图示 | `<dr-code>` `<dr-mermaid>` `<dr-infographic>` `<dr-t8>` `<dr-excalidraw>` | 折叠代码块、Mermaid 流程图、Infographic 信息图、T8 叙述文本、Excalidraw 轻量只读 SVG |
| 版面容器与导航 | `.dr-alert-*` `.dr-details` `.dr-cols-2..6` `<dr-toc>` `.dr-dashboard` `.dr-panel` `.dr-span-1..12` | 提示条、折叠、分栏、12 列仪表盘；`<dr-toc>` 是单页应用式粘性顶部标签导航：小 Logo + 品牌名 + 小徽标 + 可直接点击的短标签，随滚动吸附并自动高亮当前章节，移动端横向滑动；不是文档目录弹层 |

字段、交互和视觉规范见 [`drender-skill/components/`](drender-skill/components/README.md)，使用说明见 [`drender-skill/README.md`](drender-skill/README.md)。

## 仓库结构

```text
drender.git/
├── README.md                     # 本文件：项目总览与开发入口
├── LICENSE
├── package.json                  # 仅 Skill 构建/示例/检查脚本与开发依赖
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── .agents/skills/drender-skill  # -> ../../drender-skill，本地 Skill 发现
└── drender-skill/                # 完整分发单元（可直接拿走使用）
    ├── SKILL.md                  # Agent 入口：依赖、工作流、组件索引、硬规则
    ├── README.md                 # 面向使用者的详细说明
    ├── DEPENDENCIES.md           # 使用 / 产物运行时 / 维护三类依赖
    ├── components/               # 各组件的字段、示例、交互与视觉规范
    ├── templates/report-source.html
    ├── assets/drender.css        # 主题与全部组件样式
    ├── assets/drender.js         # 核心运行时（构建产物，可读）
    ├── assets/vendor/            # G2 / ECharts / Mermaid / Infographic / T8 官方离线包
    ├── src/runtime/              # 运行时源码（ES modules）
    ├── src/build-runtime.mjs     # 重建 drender.js + 从根 node_modules 同步 vendor
    ├── scripts/compose.mjs       # 源 HTML -> 自包含 HTML（按需内联）
    ├── scripts/check.mjs         # 静态校验（含模板内嵌套组件）
    └── examples/                 # 成品 HTML、可编辑源文件与预览图
```

## 开发与维护

```sh
pnpm install                 # 仅安装构建/示例/检查所需的开发依赖
pnpm run build               # 重建 assets/drender.js 并同步 vendor
pnpm run examples:skill      # 重新合成支付排查报告与全量图鉴
pnpm run check:skill         # 静态检查两份成品
pnpm run verify              # 依次执行以上三步
```

也可以直接运行 `node drender-skill/src/build-runtime.mjs`。修改运行时请编辑 `drender-skill/src/runtime/` 后重新构建；修改样式直接编辑 `drender-skill/assets/drender.css`。`assets/drender.js` 与 `assets/vendor/*.min.js` 是构建/同步产物，不要手改内置产物。浏览器回归为可选，需要本机 Chrome 与 `playwright-core`。

## 许可证

MIT
