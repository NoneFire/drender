# drender-skill 依赖清单

先看这张表，再开始写报告或改 skill。结论：**用这个 skill 只需要 Node.js（跑合成/检查）和一个现代浏览器（预览/验收）；没有 npm 包需要安装，没有数据库、API Key、网络或外部 CDN 依赖。** 用到的第三方运行时（AntV G2、Apache ECharts、Mermaid、AntV Infographic、AntV T8）都已作为官方压缩包内置在 `assets/vendor/`，由 compose 按页面实际用到的组件按需内联。`<dr-triage>` 排查图、节点详情与 `<dr-testmap>` XMind 风格数据测试用例图由核心 `drender.js` 的 DOM / SVG 代码绘制，不需要额外运行时。

## 1. 使用 skill 时

| 依赖 | 要求 | 是否必需 | 说明 |
| --- | --- | --- | --- |
| 文件读写能力 | Agent 能读 skill 目录、写源 HTML 和输出文件 | 必需 | 技能本身只是文档 + 静态资源 + 脚本。 |
| **Node.js** | **≥ 22.13**（本仓库在 v24.14.1 实测） | **必需** | 运行 `scripts/compose.mjs` 和 `scripts/check.mjs`。只使用 Node 内置模块（`node:fs/promises`、`node:path`、`node:url`），**不需要 `npm install`**。执行脚本需要宿主允许运行本地命令。 |
| 现代浏览器 | 支持 Custom Elements v1、Canvas 2D、ES2020；建议使用近两年的 Chrome / Edge / Safari / Firefox。本仓库在桌面版 Google Chrome 实测。 | 查看/验收时必需；生成 HTML 时不需要 | 接收者只需要浏览器；离线打开不需要 Node。 |
| 浏览器验收工具 | 无头 Chrome + `playwright-core`，或人工打开截图 | 可选 | 仅用于点击页签、排查图选中态与详情切换、扩展图表、图示与截图回归。不装它也能生成和交付 HTML。 |

**Node 不可用时**：`compose.mjs` 和 `check.mjs` 无法运行，只能换有 Node 的宿主；不要悄悄改成外链 CSS/JS 交付。生成报告本身不依赖 Python、pip、MCP、数据库驱动或宿主插件。

## 2. 产物运行时（全部已随 skill 内置，按需内联）

| 内置依赖 | 版本 / 许可 | 大小 | 何时被内联进 HTML |
| --- | --- | --- | --- |
| `assets/drender.css` | 本仓库主题 | 约 91 KB | 使用 `<!-- drender:styles -->` 时总是内联。纯 CSS，系统字体栈，无远程字体。单页数据应用视觉：最大 1480px 宽画布、紧凑应用标题卡、去编号模块标题、高密度卡片与左右并排工作台；`<dr-toc>` 为毛玻璃粘性顶部标签导航（含移动端横向滚动样式），打印隐藏；`<dr-testmap>` 的 XMind 风格分支色、节点卡片、画布点阵与窄容器平移样式。 |
| `assets/drender.js` | 本仓库 `src/runtime/` 构建 | 约 150 KB | 页面出现任一 `dr-*` 数据/图示/导航组件时内联；纯 HTML/CSS 页面不注入任何脚本。核心 UI：自定义元素注册、按需组合的证据卡视图（两页签以上才生成页签条）、排序/导出表格、SQL 高亮与复制、图表水合、指标注册表与 token、图示渲染、排查图（DOM 等宽等高卡片 + 逐级缩进 + SVG 圆角树状连接线 + 详情模板克隆）、数据测试用例图（中心主题 + 左右彩色分支 + 节点与预期断言 + SVG 贝塞尔曲线 + 窄屏对准中心主题 + 读屏文字大纲）、顶部粘性标签导航（品牌/徽标/短标签 + 按帧节流的滚动监听自动高亮 + 移动端将当前标签滚入视野）。 |
| `assets/vendor/g2.min.js` | **AntV G2 5.4.8**，MIT | 约 1.03 MB | `<dr-sql>` 实际启用了可视化视图（未用 `views` 排除）且 `visualization.type` 为基础 G2 类型（`line` `area` `column` `bar` `pie` `donut` `scatter`，默认 `line`）时；或 `<dr-chart>` 使用这些类型时。只有数据+SQL 的 `<dr-sql>` 不触发。 |
| `assets/vendor/echarts.min.js` | **Apache ECharts 6.1.0**，Apache-2.0 | 约 1.07 MB | `<dr-sql>`（实际启用可视化）或 `<dr-chart>` 的图表类型为扩展图表时：`funnel` `combo` `waterfall` `candlestick`/`kline` `boxplot` `heatmap` `sankey` `treemap` `radar` `gauge` `map`。 |
| `assets/vendor/mermaid.min.js` | **Mermaid 12.2.0**，MIT | 约 5.24 MB | 页面出现 `<dr-mermaid>` 时。 |
| `assets/vendor/infographic.min.js` | **AntV Infographic 0.2.20**，MIT | 约 0.84 MB | 页面出现 `<dr-infographic>` 时。 |
| `assets/vendor/t8.min.js` | **AntV T8 0.3.1**，MIT | 约 57 KB | 页面出现 `<dr-t8>` 时。 |
| （无额外 vendor） | 本仓库自带 Excalidraw 轻量只读 SVG 渲染器 | 已含在核心运行时 | `<dr-excalidraw>` 或 `<dr-excalidraw svg="…预导出SVG…">`。不加载 19 MB 的官方编辑器包。 |

说明：

- 第三方运行时均来自 npm 官方包，原样复制、固定版本、离线内联；其内部传递依赖已经打进各自的官方 UMD 压缩文件。许可说明见 [`assets/vendor/LICENSES.md`](assets/vendor/LICENSES.md)。
- 运行时不依赖 React、Vue、Tailwind、D3、Tabulator 或任何 CDN；也不依赖任何仓库外子包。离线产物只需 `assets/` 中随 Skill 分发的文件。
- 合成后的 HTML 是自包含单文件；接收者不需要 Node、网络或这些源码文件。跨域图片、远程字体、外部脚本被工作流禁止；Mermaid 输出不加载外部字体，Infographic 运行时会拦截外链字体样式表。
- Excalidraw 场景由内置的轻量 SVG 渲染器绘制（rectangle / ellipse / diamond / line / arrow / text / freedraw 子集），不内联官方 `@excalidraw/utils`（prod 单文件约 19 MB）。需要官方手绘风格可先用外部工具导出 SVG，再把 SVG 字符串放进 `svg` 字段。

### 各组件实际用到什么

| 组件 | 外部安装 | 随产物内联的运行时 |
| --- | --- | --- |
| 报告外壳、静态 KPI、`.dr-findings` 列表、`.dr-callout`、`.dr-defs`、`.dr-checks`、`.dr-alert-*`、`.dr-details`、`.dr-dashboard`、`.dr-cols-*`（纯 HTML/CSS 类） | 无 | 无 JavaScript；只内联 CSS |
| `<dr-sql>`（只提供数据与 SQL，或用 `views` 排除可视化） | 无 | 仅核心 `drender.js`；不渲染图表，不加载 G2 / ECharts |
| `<dr-sql>`、`<dr-chart>`（启用基础 G2 可视化） | 无 | 核心 `drender.js` + AntV G2 |
| `<dr-sql>`、`<dr-chart>`（启用扩展 ECharts 可视化） | 无 | 核心 `drender.js` + Apache ECharts |
| `<dr-triage>` | 无 | 仅核心 `drender.js`（DOM/SVG 主流程 + 克隆 `<template>` 详情，内部若嵌 `<dr-sql>` 等再按上面规则引入对应运行时） |
| `<dr-testmap>` | 无 | 仅核心 `drender.js`（DOM 思维导图布局 + SVG 贝塞尔曲线，不需要图表或图示 vendor） |
| `<dr-table>` `<dr-metric>` `<dr-kpi>` `<dr-ranking>` `<dr-pivot>` `<dr-findings>` `<dr-provenance>` `<dr-quality>` `<dr-code>` `<dr-toc>` `<dr-excalidraw>` | 无 | 仅核心 `drender.js` |
| `<dr-mermaid>` | 无 | 核心 `drender.js` + Mermaid |
| `<dr-infographic>` | 无 | 核心 `drender.js` + AntV Infographic |
| `<dr-t8>` | 无 | 核心 `drender.js` + AntV T8 |

`compose.mjs` 只检测真实标签/真实图表配置类型，不会因为文档注释里出现组件示例就引入对应运行时；`<template>` 里的 `<dr-sql>`/`<dr-chart>` 也会被检测并按其图表类型内联运行时。`<dr-sql>` 省略 `visualization` 或用 `views` 隐藏可视化时不会触发图表引擎。纯 HTML/CSS 页面不注入脚本，单组件按需内联。全量图鉴因为同时展示所有运行时约 8.6 MB；主排查报告只用 G2 + 核心 UI，约 1.3 MB。

## 3. 仅维护/二次开发 skill 时需要

下面这些已声明在仓库根 `package.json` 的 `devDependencies`，用 `pnpm install` 安装即可；**使用 skill 生成报告的人不需要安装**。仓库没有其他子包或旧工程，`pnpm install` 只安装这份精简清单。

| 依赖 | 仓库版本 | 用途 |
| --- | --- | --- |
| Node.js | ≥ 22.13（实测 v24.14.1） | 运行构建脚本与工具 |
| pnpm | 11.21.0（`packageManager` 字段） | 安装/管理仓库开发依赖 |
| `esbuild` | ^0.25.12 | 把 `src/runtime/` 的全部 ES 模块打成单文件 IIFE `assets/drender.js` |
| `@antv/g2` | 5.4.8 | 构建脚本从根 `node_modules/@antv/g2/dist/g2.min.js` 复制到 `assets/vendor/` |
| `echarts` | 6.1.0 | 从根 `node_modules/echarts/dist/echarts.min.js` 复制到 `assets/vendor/echarts.min.js` |
| `mermaid` | 12.2.0 | 从根 `node_modules/mermaid/dist/mermaid.min.js` 复制到 `assets/vendor/mermaid.min.js` |
| `@antv/infographic` | 0.2.20 | 从根 `node_modules/@antv/infographic/dist/infographic.min.js` 复制到 `assets/vendor/infographic.min.js` |
| `@antv/t8` | 0.3.1 | 从根 `node_modules/@antv/t8/dist/t8.min.js` 复制到 `assets/vendor/t8.min.js` |
| `playwright-core` | ^1.66.0 | 可选；用本机 Google Chrome 做离线页签、排序/导出、排查图只读选中与模板详情、扩展图表/图示、移动端和截图验收 |
| Google Chrome | 本机 `/Applications/Google Chrome.app` | 可选；Playwright 驱动的浏览器 |

重建运行时需要 `esbuild` 与上表 5 个官方运行时包；仓库根 `package.json` 只声明 Skill 自身的构建/示例/校验工具。`pnpm install` 只安装这些开发依赖；只想使用 Skill 生成报告时不需要这一步。

## 4. 明确不需要 / 不包含

- 不需要数据库连接、SQLite/MySQL 驱动、查询执行引擎或数据仓库插件；SQL 只是供人复核的文本，数据由 Agent 预先整理成 JSON 快照写入页面。数据质量组件只统计传入的 `rows` 快照。
- 不需要 API Key、MCP Server、网络请求、CDN、远程字体、图床、地图瓦片服务或任何云服务；`map` 图表的 GeoJSON 必须内联。
- 不需要 Python、pip、虚拟环境。
- 不需要安装 npm 依赖即可合成报告或打开产物；需要安装的只有“改 skill 源码并重建”这条维护路径。
- 剪贴板复制优先用浏览器 Clipboard API，不可用时回退到选区 + `execCommand('copy')`（CSV 复制不支持时提示改用导出），不引入第三方剪贴板库。
- 不加载完整 Excalidraw 编辑器；需要官方手绘导出时可在外部预处理成 SVG。
- 不执行 Mermaid/T8/Infographic 中的任意脚本；Mermaid 使用 `securityLevel:'strict'`。

## 5. 快速确认环境

```sh
node -v        # 应为 v22.13+；使用 skill 的唯一硬性运行时
node drender-skill/scripts/compose.mjs --help
node drender-skill/scripts/check.mjs drender-skill/examples/payment-investigation.html

# 只有要重建/跑浏览器回归时才需要（仓库根目录）：
pnpm install
pnpm run verify
```

如果 `node` 不在 PATH、版本过低或宿主禁止执行脚本，应在开工前直接告诉用户；不要假定可以运行后端工具。
