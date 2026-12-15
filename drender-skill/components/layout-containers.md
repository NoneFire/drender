# 版面容器与目录

覆盖四类版面容器（提示条、折叠、分栏、12 列面板栅格）和页内嵌目录。它们以纯 HTML/CSS 为主；`<dr-toc>` 需要核心运行时。完整示例见 [examples/src/component-gallery.html](../examples/src/component-gallery.html) 第 11 节。

## 提示条：note / warning / success

三种提示条对应主题类名：

```html
<div class="dr-alert dr-alert-note"><span><strong>note · 提示：</strong>补充说明、背景信息或阅读建议。</span></div>
<div class="dr-alert dr-alert-warning"><span><strong>warning · 注意：</strong>口径限制、风险提醒或需要用户注意的事项。</span></div>
<div class="dr-alert dr-alert-success"><span><strong>success · 完成：</strong>正向结论、已确认事项或通过检查。</span></div>
```

- `dr-alert-note` 蓝色左条与淡蓝底；`dr-alert-warning` 琥珀色；`dr-alert-success` 绿色。
- 可叠加间距用 `.dr-stack`，或在页面里自行加 `style="margin:…"`。
- 更丰富的卡片式说明（带图标、标题、操作链接、红色风险）用 `.dr-callout`（见 [review-components.md](review-components.md)）。两者不冲突。

## 折叠详情 `<details class="dr-details">`

使用原生 `<details>`，键盘可操作、默认折叠，无需 JavaScript：

```html
<details class="dr-details">
  <summary>展开查看：口径与限制</summary>
  <div class="dr-details-body">
    <p>这里放次要说明、口径限制或补充证据；支持任意 HTML 与组件。</p>
  </div>
</details>
```

- 默认折叠；加 `open` 属性默认展开：`<details class="dr-details" open>`。
- 主题提供蓝色三角箭头与展开旋转、打开后的分隔线；折叠内容仍存在于 HTML 中，不适合放秘密数据。
- `.dr-details-body` 是带内边距的内容区；直接写在 `<details>` 内不加 `.dr-details-body` 也可以但排版较紧。

## 并排分栏 2–6 栏

2–6 栏并排使用显式栅格容器：

```html
<div class="dr-cols-3">
  <div class="dr-col">
    <div class="dr-col-title">诊断</div>
    <p class="dr-col-text">先给结论与根因，再展开证据链。</p>
  </div>
  <div class="dr-col"><!-- 第二栏 --></div>
  <div class="dr-col"><!-- 第三栏 --></div>
</div>
```

| 类名 | 列数 | ≤980px | ≤680px |
| --- | --- | --- | --- |
| `.dr-cols-2` | 2 | 2 | 1 |
| `.dr-cols-3` | 3 | 3 | 1 |
| `.dr-cols-4` | 4 | 2 | 1 |
| `.dr-cols-5` | 5 | 3 | 1 |
| `.dr-cols-6` | 6 | 3 | 1 |

- `.dr-col` 为子项（`min-width:0`）；`.dr-col-title` 小标题、`.dr-col-text` 小号正文是可选辅助类。
- 栏内可以放任意组件（包括 `<dr-sql>`、`<dr-chart>` 等），它们会按容器宽度自适应；容器 `align-items:start` 避免不同高度卡片被拉伸。
- `.dr-grid-5` / `.dr-grid-6` 提供同样的 5/6 列等宽栅格（`.dr-grid-2..4` 见 [report-shell.md](report-shell.md)）。
- 可选内联 `style="margin-top:…"` 控制与相邻内容的间距。

## 仪表盘 12 列面板栅格

12 列仪表盘使用 `.dr-dashboard`、`.dr-panel` 与 `.dr-span-N`：

```html
<div class="dr-dashboard" role="group" aria-label="经营看板">
  <article class="dr-panel dr-span-7">
    <h4 class="dr-panel-title">营收趋势</h4>
    <p class="dr-panel-text">主面板占 7 列，可放较大的趋势图或证据卡。</p>
  </article>
  <article class="dr-panel dr-span-5">
    <h4 class="dr-panel-title">核心指标</h4>
    <p class="dr-panel-value">¥138.0万</p>
    <p class="dr-panel-text">侧栏面板占 5 列，显示摘要数字或补充说明。</p>
  </article>
  <article class="dr-panel dr-span-4">…一行三块各占 4 列…</article>
  <article class="dr-panel dr-span-4">…</article>
  <article class="dr-panel dr-span-4">…</article>
</div>
```

- `.dr-dashboard`：12 列 CSS Grid，间距 16px，内边距 18px，浅灰蓝底圆角容器。
- `.dr-panel`：白色圆角面板，默认占 6 列；`dr-span-1` … `dr-span-12` 设置 `--dr-span`。同一行 spans 之和 ≤12 自动排在一行，超出换行。
- `.dr-panel-title`（左侧蓝色短竖条）、`.dr-panel-text`、`.dr-panel-value` 是可选面板内排版类；面板内部可放任意 HTML 与数据组件（包括嵌套 `<dr-kpi>`、`<dr-sql>`、`<dr-chart>`）。
- 响应式：≤980px 保持 12 列栅格（面板按比例缩窄）；≤680px 全部面板变为单列全宽。
- 主题为浅色纸面；如需要深色皮肤可在页面自行加 CSS 覆盖颜色变量。

## 页内嵌目录 `<dr-toc>`

放在页面顶部的紧凑目录按钮；展开后在正常文档流中显示多列章节导航，不再固定悬浮在视口左上角遮挡内容：

```html
<dr-toc data-title="目录"></dr-toc>
```

- 默认自动收集 `.dr-page .dr-section[id]` 的 `.dr-section-title` 作为一级条目，以及不重复的带 `id` 的独立 h2/h3。
- 收起态：页首右侧一枚约 30px 高的圆角胶囊按钮，依次显示三横线图标、`data-title` 标签、「N 节」计数与向下的小箭头；按钮属于正常文档流，不再使用 `position:fixed`。
- 展开态：点击按钮（或键盘聚焦后按 Enter / 空格）后，面板在按钮正下方展开并占据正文流空间，把后面的标题与卡片自然下推，不会盖住页面内容。桌面多列排布（`auto-fit`，约 230px 起），窄屏单列并可滚动；每个条目带 `01` 等序号与标题，点击后收起目录并跳转到锚点。
- 收起方式：再次点击按钮、点击目录外部、Tab 焦点移出目录，或按 `Esc`（焦点回到按钮）。初始 `aria-expanded="false"`，展开时同步为 `true` 并移除面板 `hidden`。
- 移动端也可使用；打印时隐藏。
- 自定义目录项（可选）：

```html
<dr-toc data-title="快速导航">
<script type="application/json">
{ "items": [
  { "id": "summary", "label": "核心结论", "level": 2 },
  { "id": "evidence", "label": "分时证据", "level": 3 }
] }
</script>
</dr-toc>
```

- `data-title` 控制面板标题；`items[].level` 为 2 或 3（3 缩进）。
- 目录是导航辅助，不替代报告内的章节编号；没有可收集条目时组件隐藏。

## 运行时提示

- 提示条、折叠、分栏、仪表盘栅格全部是纯 CSS，不需要 JavaScript，也不需要额外依赖。
- `<dr-toc>` 由核心运行时注册；只使用 `<dr-toc>` 的静态页面 compose 也会内联约 124 KB 的核心运行时（不含任何 AntV/ECharts 引擎）。
