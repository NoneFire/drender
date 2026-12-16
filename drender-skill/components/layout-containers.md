# 版面容器与目录

覆盖四类版面容器（提示条、折叠、分栏、12 列面板栅格）和单页应用式粘性顶部导航。它们以纯 HTML/CSS 为主；`<dr-toc>` 需要核心运行时。完整示例见 [examples/src/component-gallery.html](../examples/src/component-gallery.html) 第 11 节。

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

## 应用式粘性顶部导航 `<dr-toc>`

`<dr-toc>` 现在是一条像 Web 应用顶栏的横向标签导航：左侧是渐变九宫格小 Logo、`data-title` 品牌名和可选的 `data-badge` 小徽标，右侧是一排可直接点击的章节标签。它不再是需要展开的文档目录弹层，也不在视口角落悬浮一个独立按钮。

```html
<dr-toc data-title="支付排查工作台" data-badge="支付增长">
<script type="application/json">
{ "items": [
  { "id": "summary", "label": "概览" },
  { "id": "root-cause", "label": "根因证据" },
  { "id": "investigation", "label": "排查图" },
  { "id": "test-cases", "label": "测试用例" },
  { "id": "review", "label": "口径与质量" }
] }
</script>
</dr-toc>
```

- **位置与外观**：放在 `<main class="dr-page">` 的第一个子节点；`.dr-toc { position: sticky; top: 8px; z-index: 60; }` 让整条半透明白色导航在滚动时吸附在视口顶部，带毛玻璃背景与轻投影。桌面高度约 36px、圆角 13px；移动端约 34px、圆角 11px。
- **品牌区**：`data-title` 显示在左侧品牌位，`data-badge` 是紧随其后的浅蓝小胶囊（如「组件图鉴」「支付增长」），移动端自动隐藏徽标以给标签留空间。Logo 与九宫格点阵由 CSS 绘制，无需图片。
- **标签区**：每个条目显示 `01` 等小号序号与短标签（示例见下）。标签默认灰色，悬停浅灰底；当前章节变为浅蓝底、蓝色内描边与深蓝文字，并设置 `aria-current="location"`。
- **滚动联动（scroll-spy）**：监听 `scroll` / `resize` 并用 `requestAnimationFrame` 节流；常规滚动时把越过导航阈值的最近一个章节判为激活项。页面底部若同时露出最后几节，则选视口内可见面积最大的一节，而不是机械地选最后一项。点击标签后立即切换并保持该激活态，平滑跳到对应 `#id` 锚点并写入 hash；移动端横向标签栏会自动把激活标签弹到中间。对于靠近页尾、顶部无法滚到导航下方的短章节，运行时改为把它对齐到视口下沿并保持其高亮，避免点击后被推出屏幕或错误高亮下一节。`.dr-section` 的 `scroll-margin-top` 为 56px（移动 50px），常规跳转后标题不被粘性导航挡住。
- **响应式与溢出**：导航始终在文档流与视口中居中于 `.dr-page` 内容宽度；标签区 `overflow-x:auto`、隐藏滚动条、支持触控横向滑动与键盘 Tab，不会撑出页面横向滚动。打印时隐藏。
- **配置方式**：可以像上面一样用 JSON `items` 显式指定短标签，`id` 对应章节/标题的 DOM id，`label` 写 2–8 个字的导航词；省略 JSON 时会自动收集 `.dr-page .dr-section[id]` 的标题（可用标题或 section 上的 `data-nav` 提供短标签），再收集带 `id` 的独立 h2/h3。没有有效目标时组件隐藏。

## 运行时提示

- 提示条、折叠、分栏、仪表盘栅格全部是纯 CSS，不需要 JavaScript，也不需要额外依赖。
- `<dr-toc>` 由核心运行时注册；只使用 `<dr-toc>` 的静态页面 compose 也会内联约 150 KB 的核心运行时（不含任何 AntV/ECharts 引擎）。
