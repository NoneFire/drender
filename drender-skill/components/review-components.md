# 可复核类文案组件

这些组件是纯 HTML + CSS 类，不依赖运行时，适合放在结论、方法、口径和脚注位置。示例页面：[examples/src/payment-investigation.html](../examples/src/payment-investigation.html) 与 [examples/src/component-gallery.html](../examples/src/component-gallery.html)。

## 发现列表（结论 → 证据锚点）

```html
<ol class="dr-findings">
  <li class="dr-finding is-green">
    <span class="dr-finding-num">01</span>
    <div class="dr-finding-body">
      <h3 class="dr-finding-title">根因：证书过期导致 ApplePay 回调断连</h3>
      <p class="dr-finding-text">一句话解释发生了什么、影响多大、建议做什么。</p>
      <div class="dr-finding-evidence">
        <span class="dr-evidence-label">证据</span>
        <a class="dr-evidence-link" href="#ev-triage">排查图 · 根因锁定</a>
        <a class="dr-evidence-link" href="#ev-conversion">分时转化率</a>
      </div>
    </div>
  </li>
  <li class="dr-finding">…编号 02…</li>
  <li class="dr-finding is-gray">…编号 03，已排除或次要…</li>
</ol>
```

- `.dr-finding` 默认蓝色编号块；`is-green` 用于根因/关键正向发现，`is-gray` 用于已排除、次要信息。
- `.dr-evidence-link` 是带 `#` 前缀的蓝色证据胶囊，链接到带 `id` 的 `<dr-sql>`、`<dr-triage>` 或任意小节锚点。
- 编号按重要性排，不放没有证据支持的结论。

## 标注框 `.dr-callout`

适合突出「根因定位」「读数提示」「解读边界」「风险提醒」。图标可以是任意 19px 内联 SVG。

```html
<div class="dr-callout is-green">
  <div class="dr-callout-icon" aria-hidden="true"><!-- 内联 SVG 图标 --></div>
  <div class="dr-callout-body">
    <div class="dr-callout-label">根因定位</div>
    <h3 class="dr-callout-title">三方收单证书于 09:58 过期，ApplePay 回调断连</h3>
    <p class="dr-callout-text">解释证据链和建议动作。</p>
    <p class="dr-callout-text"><strong>建议：</strong>立即续签或切换备用证书。</p>
    <div class="dr-callout-actions">
      <a class="dr-evidence-link" href="#ev-conversion">证据 01 · 分时转化率</a>
    </div>
  </div>
</div>
```

配色变体：`is-green`（根因/确认）、`is-blue`（提示/口径说明）、`is-amber`（注意事项/边界）、`is-red`（风险/错误）、无修饰类为中性灰。`.dr-callout-actions` 用来放证据链接。

## 口径定义 `.dr-defs`

```html
<dl class="dr-defs">
  <div class="dr-def">
    <dt>支付转化率</dt>
    <dd><span class="dr-def-formula">支付成功订单数 ÷ 发起支付订单数</span></dd>
    <dd>补充分母范围、时间粒度、当前读数。</dd>
    <dd class="dr-def-source">来源：dwd_pay_order（演示口径）</dd>
  </div>
  <!-- 再放 2–3 个 .dr-def -->
</dl>
```

- 桌面默认 3 列，≤980px 变 2 列，≤680px 单列。
- `.dr-def-formula` 是蓝底等宽公式胶囊；`.dr-def-source` 是更浅的来源标注。
- 一个指标的定义、公式、来源应与正文中的读数一致。

## 质量检查清单 `.dr-checks`

```html
<ul class="dr-checks">
  <li class="dr-check">
    <span class="dr-badge dr-badge-green"><span class="dr-badge-dot"></span>通过</span>
    <div class="dr-check-body">
      <div class="dr-check-title">时间窗口对齐</div>
      <div class="dr-check-detail">实际与基线均按 5 分钟对齐，共 13 个观测点。</div>
    </div>
    <span class="dr-check-metric">13 / 13</span>
  </li>
  <li class="dr-check">
    <span class="dr-badge dr-badge-amber"><span class="dr-badge-dot"></span>待复核</span>
    <div class="dr-check-body">
      <div class="dr-check-title">归因解释度不是 100%</div>
      <div class="dr-check-detail">建议抽检剩余失败订单。</div>
    </div>
    <span class="dr-check-metric">96%</span>
  </li>
  <li class="dr-check">
    <span class="dr-badge dr-badge-neutral"><span class="dr-badge-dot"></span>演示</span>
    <div class="dr-check-body">
      <div class="dr-check-title">数据性质声明</div>
      <div class="dr-check-detail">本页数值为合成演示。</div>
    </div>
    <span class="dr-check-metric">合成数据</span>
  </li>
</ul>
```

- `.dr-check` 每行左侧状态徽标、中间标题+细节、右侧可选等宽数字。
- 常用状态：`dr-badge-green` 通过、`dr-badge-amber` 待复核/提醒、`dr-badge-red` 失败、`dr-badge-blue` 信息、`dr-badge-neutral` 中性/演示。
- 只写真的检查过的项目，并给出可复核的数字或结论；不要把「演示数据」写成「通过」。

## 状态徽标 `.dr-badge` 与状态胶囊 `.dr-status`

- 列表/表格里的行内徽标：

  ```html
  <span class="dr-badge dr-badge-red"><span class="dr-badge-dot"></span>异常</span>
  ```

- 报告头部右上角的状态胶囊（比徽标稍大，常用于整体结论）：

  ```html
  <span class="dr-status dr-status-green">已定位根因</span>
  ```

  可选色调：`green` `blue` `red` `amber` `neutral`。胶囊左侧自带状态圆点。

## 脚注 `.dr-footer-rule`

```html
<footer class="dr-footer-rule">
  <p><strong>数据说明</strong> 数据来源、口径限制与是否合成演示。</p>
  <p>离线单文件 · 图表由 AntV G2 渲染，排查图由内置 DOM / SVG 运行时绘制。</p>
</footer>
```

用于页面末尾的免责声明、数据性质、生成方式和可复现说明；不要只放在代码注释里，读者要能看见。
