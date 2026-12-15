# drender-skill 组件索引

所有组件共享一套浅色数据报告主题（`assets/drender.css`）。数据组件是 HTML 自定义元素：作者写语义化标签 + 一段 JSON 数据，离线运行时（`assets/drender.js` 与 AntV 运行时）负责水合。静态文案组件直接用类名。

| 文件 | 覆盖内容 | 是否需要运行时 |
| --- | --- | --- |
| [report-shell.md](report-shell.md) | `.dr-page` `.dr-hero` `.dr-section` `.dr-grid-*` `.dr-prose` 排版与打印 | 否 |
| [kpi.md](kpi.md) | `.dr-kpi-grid` `.dr-kpi` `.dr-delta` `.dr-unit` | 否 |
| [sql-evidence.md](sql-evidence.md) | `<dr-sql>`：可视化 / 数据 / SQL 三页签 + 底部可选备注 | 是（AntV G2 + UI） |
| [triage-tree.md](triage-tree.md) | `<dr-triage>`：数据排查树、叶子节点块视图、AntV G6 Canvas | 是（AntV G6） |
| [charts-tables.md](charts-tables.md) | `<dr-chart>` 独立图表、`<dr-table>` 可排序/导出表格 | 是（G2 基础图表；表格用核心 UI） |
| [extended-charts.md](extended-charts.md) | 11 种 ECharts 扩展图表：funnel / combo / waterfall / candlestick(K线) / boxplot / heatmap / sankey / treemap / radar / gauge / map | 是（按图表类型按需内联 ECharts） |
| [data-components.md](data-components.md) | `data-dr-metrics` 注册表、`<dr-metric>`、`<dr-kpi>`、`<dr-findings>`、`<dr-ranking>`、`<dr-pivot>`、`<dr-provenance>`、`<dr-quality>` | 是（仅核心 UI） |
| [diagrams.md](diagrams.md) | `<dr-code>` 折叠代码块、`<dr-mermaid>`、`<dr-infographic>`、`<dr-t8>`、`<dr-excalidraw>` 轻量场景渲染 | 是（按标签按需内联 Mermaid / Infographic / T8） |
| [layout-containers.md](layout-containers.md) | `.dr-alert-note/warning/success` 提示条、`.dr-details` 折叠、`.dr-cols-2..6` 分栏、`.dr-dashboard` 12 列面板栅格、`<dr-toc>` 悬浮目录 | 纯 CSS 不需要；`<dr-toc>` 用核心 UI |
| [review-components.md](review-components.md) | 静态 `.dr-findings` `.dr-callout` `.dr-defs` `.dr-checks` `.dr-badge` `.dr-status` `.dr-footer-rule` | 否 |

## 运行时与文件

- `assets/drender.css`：主题与全部组件样式，可直接修改。
- `src/runtime/components.js`：注册全部自定义元素与 SQL/图表/表格/排查树水合；`charts.js`：G2 配置构造与引擎路由；`echarts-charts.js`：11 种 ECharts 图表；`table.js`：排序/导出表格；`triage.js`：G6 布局、自定义节点绘制与只读选中；`format.js`：统一数值格式；`metrics.js`：指标注册表与 token；`components-extra.js`：KPI/排名/交叉表/发现/口径/质量/代码块；`diagrams.js`：Mermaid/Infographic/T8/Excalidraw；`toc.js`：悬浮目录；`sql-highlight.js`：SQL 高亮。
- `assets/drender.js`：以上运行时代码构建后的单文件 IIFE（可读、不压缩）。
- `assets/vendor/`：官方压缩版 UMD，供离线内联 —— G2 5.4.8（MIT）、G6 5.1.1（MIT）、ECharts 6.1.0（Apache-2.0）、Mermaid 12.2.0（MIT）、Infographic 0.2.20（MIT）、T8 0.3.1（MIT）。
- `src/build-runtime.mjs` 输出 `assets/drender.js`（约 136 KB）并同步全部 vendor。
- `scripts/compose.mjs`：合成单文件，只内联实际用到的 G2 / G6 / ECharts / Mermaid / Infographic / T8；纯 HTML/CSS 页面不注入脚本。
- `scripts/check.mjs`：静态校验 JSON、字段引用、状态枚举与外部资源。

重新构建运行时：

```sh
node src/build-runtime.mjs
```

（在仓库根目录已安装依赖后运行；构建脚本只用于维护 skill，使用 skill 生成报告不需要构建或安装依赖。）
