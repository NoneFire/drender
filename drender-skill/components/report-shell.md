# 报告外壳、分节与工作台版式

drender-skill 的页面就是普通 HTML，主题样式在 `assets/drender.css`。骨架从 [`templates/report-source.html`](../templates/report-source.html) 复制，最终由 `scripts/compose.mjs` 内联成单文件。

整体视觉是**单页应用 / 数据工作台**：宽画布、紧凑的应用标题卡、粘性的横向标签导航、去编号的模块标题与高密度卡片；不是带章节编号和长目录抽屉的文档排版。

## 页面骨架

```html
<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>报告标题</title>
  <!-- drender:styles -->
</head>
<body class="dr-body">
<main class="dr-page">
  <dr-toc data-title="数据分析工作台" data-badge="报告">
  <script type="application/json">
  { "items": [
    { "id": "summary", "label": "概览" },
    { "id": "evidence", "label": "证据" }
  ] }
  </script>
  </dr-toc>
  <header class="dr-hero">…</header>
  <section class="dr-section" id="summary">…</section>
  <section class="dr-section" id="evidence">…</section>
  <!-- 更多 section / 组件 -->
  <footer class="dr-footer-rule">…</footer>
</main>
<!-- drender:runtime -->
</body>
</html>
```

两个占位符必须原样保留。`compose.mjs` 把 `<!-- drender:styles -->` 替换为内联主题；把 `<!-- drender:runtime -->` 替换为实际用到的 AntV 运行时加 drender 核心脚本。不需要也不应手写 `<script src>` 或 `<link rel="stylesheet">`。

## 顶部粘性导航 `<dr-toc>`

放在 `.dr-page` 的第一个子节点，渲染为「小 Logo + 品牌名 + 小徽标 + 横向章节标签」。`position:sticky; top:8px` 让它在滚动时保持吸顶，滚动位置经过某节时自动高亮对应标签，点击标签平滑跳到锚点。`data-title` 是品牌名，`data-badge` 是可选小徽标；`items` 用短标签（2–8 个字）而不是长标题。完整字段、自动收集规则与移动端横向滑动行为见 [layout-containers.md](layout-containers.md#应用式粘性顶部导航-dr-toc)。

## 报告头部 `.dr-hero`

```html
<header class="dr-hero">
  <div class="dr-hero-top">
    <span class="dr-eyebrow">数据排查 · 支付增长</span>
    <span class="dr-status dr-status-green">已定位根因</span>
  </div>
  <h1>支付转化率为什么在 10:00 骤降？</h1>
  <p class="dr-deck">先给答案的 1–2 句话：发生了什么、为什么、下一步做什么。</p>
  <ul class="dr-hero-meta">
    <li><strong>分析窗口</strong> 2026-10-16 10:00–10:30</li>
    <li><strong>对比基线</strong> 前 4 周同一时段</li>
    <li><strong>数据快照</strong> 2026-10-16 11:05</li>
    <li><strong>页面性质</strong> 合成演示数据</li>
  </ul>
</header>
```

- `.dr-page` 宽画布居中：最大宽度 **1480px**，桌面内边距约 24px（顶 10px、底 30px）；`body.dr-body` 默认 12.6px、背景为极浅灰蓝纸面加两团柔和径向光晕。1280px 视口内容宽度约 1232px，1440px 约 1392px。
- `.dr-hero` 是紧凑的应用标题卡（白底微蓝渐变、1px 描边、约 15px 圆角、极轻投影）：桌面两列网格，左侧放 H1 与摘要，右侧 2×2 元信息小方块；内边距约 11–12px / 16px，1440px 视口整体高度约 138px，把原先散落的标题、导语与元信息收进一张完整的工作台头部卡里。
- `.dr-eyebrow` 是小号蓝色主题胶囊，`.dr-hero h1` 为 `clamp(22px, 2vw, 27px)` 的紧凑标题；`.dr-deck` 约 12.4px；`.dr-hero-meta` 的每个 `<li>` 是一个带标签的浅色小信息块，`<strong>` 独占一行作为小标题。
- ≤980px 时英雄区变单列，元信息块自动排成两列；≤680px 时标题约 20.5px、徽标与摘要更小，保持网页首屏的紧凑感。
- 报告的 H1 只放在 hero 里，正文用 H2（`.dr-section-title`）与 H3（卡片标题），不要重复 H1。

## 分节 `.dr-section`

```html
<section class="dr-section" id="evidence">
  <div class="dr-section-head">
    <div>
      <h2 class="dr-section-title">根因与核心证据</h2>
      <p class="dr-section-desc">一句话说明这一节回答什么、怎么看。</p>
    </div>
  </div>
  <!-- 卡片 / 组件 -->
</section>
```

- 网页应用风不再使用大号章节编号：`.dr-section-num` 在当前主题中隐藏，示例与模板已移除该标签；需要兼容旧页面时保留也不会显示。分节只靠紧凑模块标题、间距与顶部粘性导航定位。
- `.dr-section` 上间距约 14px（移动 12px），`scroll-margin-top` 约 56px。`.dr-section-title` 约 15.6px / 745 字重，`.dr-section-desc` 约 11.3px 灰色一行说明，最大宽度不限。
- 分节按「结论 → 证据 → 路径 → 复核」组织；在宽画布上优先左右并排相关证据，避免把同一信息的标题、说明与卡片纵向堆成文档章节。

## 工作台布局工具类

| 类名 | 说明 |
| --- | --- |
| `.dr-stack` | 纵向堆叠，间距约 8px。 |
| `.dr-grid-2` / `.dr-grid-3` / `.dr-grid-4` 等 | 等宽 2/3/4 列栅格，间距约 9px；≤980px 时 3/4 列变 2 列，≤680px 全部单列。 |
| `.dr-grid-auto` | 自适应多列网格：`repeat(auto-fit, minmax(380px, 1fr))`。宽屏通常 3 列、中屏 2 列、手机 1 列，常与 `.dr-grid-2` 叠加用于图鉴的 11 张 ECharts 卡片（1440px 下为三列约 458px 宽）。 |
| `.dr-workbench` | 报告根因区的典型“左结论、右证据”双栏：`minmax(290px, 360px) minmax(0, 1fr)`，间距 10px；左侧放 `.dr-callout`，右侧放 `<dr-sql>` 或图表，≤980px 自动上下堆叠。 |
| `.dr-review-grid` | 复核区双栏：左口径定义 `.dr-defs`（三列小卡），右质量检查 `.dr-checks`，间距 10px；≤980px 自动单列。 |
| `.dr-prose` | 正文段落块，适合少量说明文字；当前主题正文字号约 12px、行高约 1.65。 |
| `.dr-inline-code` 或 `.dr-prose code` | 行内代码浅灰底等宽胶囊。 |
| `.dr-sr-only` | 视觉隐藏但读屏器可读。 |

需要自定义版式时直接写内联 `style` 或补充页面级 CSS，不必局限于这些类。报告示例的根因与核心证据区把 callout 和分时证据卡放进 `.dr-workbench`，复核区用 `.dr-review-grid`；全量图鉴给 ECharts 区域增加 `.dr-grid-auto`。

## 高密度组件尺度

- `.dr-card` 圆角约 11px、头内边距约 10px / 14px、标题约 13.6px、副标题约 11px、正文内边距约 9px / 14px。
- KPI 卡间距 8px、内边距约 8–11px、数值约 24px、标签约 10.8px、脚注约 10px；发现卡、口径卡、质量检查、提示条、详情卡等同步采用紧凑内边距与 10.8–12.5px 正文。
- 表格、代码块、图示、仪表盘与页脚均保留各自语义与可访问性，只收紧尺寸；表格与代码块在窄容器内仍各自横向滚动，页面本身不横向溢出。
- 字体使用系统无衬线栈（`-apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", …`），不加载远程字体；代码用系统等宽字体栈。
- 颜色、间距、阴影源自 `assets/drender.css` 顶部的 `--dr-*` 变量与末尾的应用主题覆盖；改主题优先改变量或覆盖规则，不要在页面里散落硬编码颜色。
- 所有可点击控件（导航标签、页签、排序按钮、复制按钮、证据链接、排查图节点）有可见键盘焦点样式；尊重 `prefers-reduced-motion`；打印时移除卡片阴影、隐藏粘性导航并对主要模块设置避免拆页。
- 图片如需使用，用 data URI 内嵌并在 `alt` 中描述；不要把本地文件路径或远程 URL 留在交付 HTML 里。
