# 指标卡 · KPI

用纯 HTML 类名编写，不需要 JSON，也不依赖运行时。适合放在报告开头回答「规模多大、变化多剧烈、相对基线如何」。一页建议 3–5 张，最重要的放第一位。

```html
<div class="dr-kpi-grid">
  <article class="dr-kpi is-alert">
    <h3 class="dr-kpi-label">支付转化率 · 10:00–10:30</h3>
    <p class="dr-kpi-value is-red">58.7%</p>
    <div class="dr-kpi-foot">
      <span class="dr-delta dr-delta-red">↓ 28.4%</span>
      <span>较基线 <strong>82.0%</strong></span>
    </div>
    <p class="dr-kpi-note">窗口均值相对降幅；口径为支付成功订单数 ÷ 发起支付订单数。</p>
  </article>

  <article class="dr-kpi is-good">
    <h3 class="dr-kpi-label">根因解释度</h3>
    <p class="dr-kpi-value is-green">96%</p>
    <div class="dr-kpi-foot">
      <span class="dr-delta dr-delta-green">主因</span>
      <span>可归因于证书过期</span>
    </div>
    <p class="dr-kpi-note">剩余 4% 待人工复核。</p>
  </article>

  <article class="dr-kpi">
    <h3 class="dr-kpi-label">已剪枝分支</h3>
    <p class="dr-kpi-value is-blue">4<span class="dr-unit">条分支</span></p>
    <div class="dr-kpi-foot">
      <span class="dr-delta dr-delta-gray">已排除</span>
      <span>埋点 · 版本 · 网络 · 风控</span>
    </div>
  </article>
</div>
```

## 类名与含义

| 类名 | 作用 |
| --- | --- |
| `.dr-kpi-grid` | 响应式 4 列栅格：≤980px 变 2 列，≤680px 变 1 列。 |
| `.dr-kpi` | 白底圆角卡片；可加 `is-alert`（淡红描边与顶部渐变，表示恶化）或 `is-good`（淡绿描边，表示正向/关键好信号）。 |
| `.dr-kpi-label` | 顶部小号指标名，可带时间窗口、对象。 |
| `.dr-kpi-value` | 大号 tabular 数字，约 32px。颜色修饰：`is-red` 恶化、`is-green` 良好/根因、`is-blue` 中性强调；不加则墨色。 |
| `.dr-unit` | 放在数值 `<span>` 内的单位，小号弱化。只给纯计数或货币等有单位的数字用；`%` 直接写在数值里即可。 |
| `.dr-kpi-foot` | 数字下方一行：涨跌徽标 + 基线/对比说明。 |
| `.dr-delta` + `dr-delta-red` / `dr-delta-green` / `dr-delta-blue` / `dr-delta-gray` | 小号趋势胶囊。箭头用文本 `↑` `↓` 或直接写「主因」「已排除」。 |
| `.dr-kpi-note` | 可选虚线分隔的口径、注释或下一步提示，字号最小、颜色最浅。 |

## 颜色语义

- 红色表示**指标恶化**（转化率下降、失败率上升），绿色表示**指标向好或根因侧关键证据**，不要仅因为数值大就用红色。
- 「根因解释度 96%」用绿色是因为高解释度是好信号/重要定位，而不是因为 96 大于某个阈值。
- 下降是好事（如投诉率、超时率下降）时用绿色；上升是坏事时用红色。颜色服务于判断方向，不机械绑 `↓`/`↑`。

## 写法建议

- 数字与正文、图表、数据行必须一致；KPI 是同一批数据的摘要，不是另写一套。
- 涨跌写清口径：相对变化写 `↓ 28.4%`，百分点变化写 `↑ 63.1pp`，不要混用。
- 没有对比数据时不要编趋势；可以只留数字 + 口径注释。
- 长指标名可带对象与窗口，如「支付转化率 · 10:00–10:30」，比单个「转化率」更可复核。
