# 报告外壳、分节与版式

drender-skill 的页面就是普通 HTML，主题样式在 `assets/drender.css`。骨架从 [`templates/report-source.html`](../templates/report-source.html) 复制，最终由 `scripts/compose.mjs` 内联成单文件。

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
  <header class="dr-hero">…</header>
  <section class="dr-section" id="summary">…</section>
  <!-- 更多 section / 组件 -->
  <footer class="dr-footer-rule">…</footer>
</main>
<!-- drender:runtime -->
</body>
</html>
```

两个占位符必须原样保留。`compose.mjs` 把 `<!-- drender:styles -->` 替换为内联主题；把 `<!-- drender:runtime -->` 替换为实际用到的 AntV 运行时加 drender 核心脚本。不需要也不应手写 `<script src>` 或 `<link rel="stylesheet">`。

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

- `.dr-page` 居中，最大宽度 1120px，左右 28px 内边距；浅色渐变纸面由 `body.dr-body` 提供。
- `.dr-eyebrow` 是顶部蓝色主题胶囊；`.dr-hero h1` 响应式 30–42px；`.dr-deck` 是导语；`.dr-hero-meta` 是带竖线分隔的元信息行（分析窗口、基线、快照时间、数据性质等）。
- 报告的 H1 只放在 hero 里，正文用 H2（`.dr-section-title`）与 H3（卡片标题），不要重复 H1。

## 分节 `.dr-section`

```html
<section class="dr-section" id="evidence">
  <div class="dr-section-head">
    <span class="dr-section-num">02</span>
    <div>
      <h2 class="dr-section-title">根因与核心证据</h2>
      <p class="dr-section-desc">这一节回答什么、读者该怎么看。</p>
    </div>
  </div>
  <!-- 卡片 / 组件 -->
</section>
```

- `.dr-section` 上间距约 42px，带 `scroll-margin-top`，支持文内锚点平滑跳转。
- `.dr-section-num` 是墨色等宽编号小标签（写 `01` `02` 或 `A1` 都可）；`.dr-section-title` 21px 加粗；`.dr-section-desc` 灰色说明。
- 分节按「结论 → 证据 → 路径 → 复核」组织；每节只承担一个阅读任务。

## 布局工具类

| 类名 | 说明 |
| --- | --- |
| `.dr-stack` | 纵向堆叠，间距 16px。 |
| `.dr-grid-2` / `.dr-grid-3` / `.dr-grid-4` | 等宽 2/3/4 列栅格，间距 16px；≤980px 时 3/4 列变 2 列，≤680px 全部单列。 |
| `.dr-prose` | 正文段落块：14px、行高 1.8、柔和深灰；直接包普通 `<p>` `<strong>` `<code>`。 |
| `.dr-inline-code` 或 `.dr-prose code` | 行内代码浅灰底等宽胶囊。 |
| `.dr-sr-only` | 视觉隐藏但读屏器可读。 |

需要自定义版式时直接写内联 `style` 或补充页面级 CSS，不必局限于这些类。

## 排版与可访问性

- 字体使用系统无衬线栈（`-apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", …`），不加载远程字体；代码用系统等宽字体栈。
- 颜色、间距、阴影源自 `assets/drender.css` 顶部的 `--dr-*` 变量；改主题优先改变量，不要在页面里散落硬编码颜色。
- 正文颜色对比度按浅色纸面设计；状态永远有文字（如「已剪枝」「根因锁定」「待复核」），不只靠颜色。
- 所有可点击控件（页签、排序按钮、复制按钮、证据链接）有可见键盘焦点样式。
- 尊重 `prefers-reduced-motion`；打印时移除卡片阴影并对主要模块设置避免拆页。
- 图片如需使用，用 data URI 内嵌并在 `alt` 中描述；不要把本地文件路径或远程 URL 留在交付 HTML 里。
