# 数据测试用例图 · `<dr-testmap>`（XMind 风格思维导图）

把排查树里的每个判断写成可执行的数据测试用例，再用 **XMind 风格思维导图**展示：中心是深色圆角主题，一级分支从中心向左右展开为彩色实底主题，子用例用同一分支色的浅底卡片沿平滑曲线向外排列。每个非根节点就是一条测试用例，和 `<dr-triage>` 使用相同的 `root / children` 树结构，便于把同一张排查树原样映射成测试清单。

## 它长什么样

- **中心主题**：深蓝黑圆角卡片，可写 `eyebrow`（小眉题）、`label`（主标题，支持 `\n` 换行）与 `meta`（底部说明或用例数量）。
- **彩色主分支**：每个一级分支一种颜色，深色渐变实底、白字、白色“预期”小标签；默认从左到右依次取色，也可在顶层节点用 `color` 指定，或用 `side: "left" | "right"` 指定展开方向。
- **子用例**：当前分支下所有后代继承同一个分支色，显示为白到浅色渐变的圆角卡片。层级越深越向外延伸，兄弟节点自动等距堆叠，父子之间由 SVG 三次贝塞尔曲线连接（`stroke-linecap="round"`，一级连线略粗、深层连线略细，曲线颜色取分支色）。
- **用例元信息**：卡片顶部依次显示 `code`（用例编号）、`priority`（P0–P3 优先级）与可选的 `result`（通过 / 未通过 / 待执行 / 阻塞）。结果图例只在出现对应结果时显示；底部自动汇总用例数、分支层数与各优先级数量。
- **纯静态、无外部依赖**：布局由 DOM + CSS 完成，曲线由核心 `drender.js` 的内嵌 SVG 画在节点下方。不需要 Mermaid、ECharts 或其他 vendor；颜色只用于区分分支，不需要额外引擎。

## 完整示例

```html
<dr-testmap id="ev-testmap">
<script type="application/json">
{
  "title": "数据测试用例图 · XMind 思维导图",
  "subtitle": "与排查树同构：每个非根节点对应一条数据测试。",
  "revision": "9 条用例 · 合成演示",
  "root": {
    "id": "root",
    "eyebrow": "数据测试用例",
    "label": "支付转化率骤降\n28.4%",
    "meta": "9 条用例 · 4 层排查",
    "children": [
      {
        "id": "tracking",
        "label": "上游埋点 / 日志延迟",
        "side": "left",
        "color": "teal",
        "code": "TC-01",
        "priority": "P1",
        "result": "pass",
        "expected": "Kafka 无积压；埋点上报量与订单库表偏差 < 0.2%"
      },
      {
        "id": "dimension",
        "label": "客户端或流量渠道异常",
        "side": "right",
        "color": "blue",
        "code": "TC-02",
        "priority": "P0",
        "result": "pass",
        "expected": "仅 iOS 跌幅达 46.2%，Android / H5 接近基线",
        "children": [
          {
            "id": "ios-version",
            "label": "iOS v4.12 版本 Bug",
            "code": "TC-03",
            "priority": "P1",
            "result": "pass",
            "expected": "v4.12 跌 45.8%，历史版本跌 46.5%，差 < 1pp"
          }
        ]
      },
      {
        "id": "risk",
        "label": "风控或优惠券策略异常",
        "side": "left",
        "color": "amber",
        "code": "TC-08",
        "priority": "P1",
        "result": "pending",
        "expected": "误杀仅占总单量 0.8%，用券 / 无券同步下跌"
      }
    ]
  },
  "caption": "读图：同一分支共用一种曲线色；优先级与结果徽标为合成演示。"
}
</script>
</dr-testmap>
```

> 上例为了压缩篇幅只节选了 4 条用例，结构保持合法：`tracking`、`dimension`、`risk` 是并列的顶层分支，`ios-version` 挂在 `dimension` 下。仓库里的报告与图鉴示例是完整的 9 条用例，并演示了更深的四层嵌套。

完整参考配置见 [examples/src/payment-investigation.html](../examples/src/payment-investigation.html) 的 `#ev-testmap`，或 [examples/src/component-gallery.html](../examples/src/component-gallery.html) 的 `#gallery-testmap`。两者都与同页 `<dr-triage>` 的 9 个非根节点一一对应，建议实际项目也保持相同的节点 `id` 与父子关系，方便逐条对照。

## 顶层字段

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `title` | string | 否 | 卡片标题，默认「数据测试用例图」。 |
| `subtitle` | string | 否 | 标题旁的补充说明。 |
| `revision` | string | 否 | 标题右侧的小胶囊标签，适合写「9 条用例 · 合成演示」。 |
| `caption` | string | 否 | 底部读图说明、口径或数据性质声明。 |
| `root` | object | 是 | 中心主题；必须有 `label`，以及至少一个 `children` 分支。 |

## 中心主题与用例节点

`root` 是唯一的中心主题，其余所有后代都是测试用例节点。

| 字段 | 适用 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | 全部 | 推荐 | 树内唯一。省略时运行时自动生成 `topic-N`；建议与同页 `<dr-triage>` 的对应节点 id 保持一致。 |
| `label` | 全部 | 是 | 中心标题或用例标题；文字自动换行，`root.label` 支持 `\n`。建议用例标题保持精炼，把判断标准写进 `expected`。 |
| `children` | 全部 | 否 | 子节点数组；中心主题必须有非空 `children`，其余节点可省略。 |
| `eyebrow` / `meta` | 仅 `root` | 否 | 中心主题上方的小眉题与底部补充说明，如「9 条用例 · 4 层排查」。 |
| `code` | 非根 | 是 | 用例编号，如 `TC-01`。以等宽小标签显示在卡片顶部。 |
| `priority` | 非根 | 是 | 只能为 `P0`、`P1`、`P2`、`P3`；徽标配色分别为红、琥珀、蓝、灰。 |
| `expected` | 非根 | 是 | 这条数据测试的预期断言或核对标准；显示在「预期」小标签后，可自动换行。 |
| `result` | 非根 | 否 | `pass`（通过）/ `fail`（未通过）/ `pending`（待执行）/ `blocked`（阻塞）。省略时不显示结果徽标。 |
| `color` | 仅顶层分支 | 否 | 指定顶层分支颜色：`blue` `teal` `amber` `rose` `violet` `cyan` `emerald` `orange`。后代自动继承。 |
| `side` | 仅顶层分支 | 否 | `left` 或 `right`，指定该主分支在中心左侧还是右侧展开；不写时运行时按子树大小自动左右平衡。 |

- 非根节点的 `color`、`side` 不会生效，`check.mjs` 会报错提示：颜色与方向只配置在 `root.children` 的顶层节点上。
- 所有文本按纯文本转义显示；不要把 HTML 写进 `label/expected/code`。节点颜色只表示主题分类，优先级与结果另有语义色，不靠颜色单独传达信息。
- 结果只是展示字段：组件不执行测试、不连接数据库，也不会根据 `expected` 推断结果。示例里的 `result` 为合成演示状态，真实报告请按实际执行结果填写，或省略全部 `result` 只作为用例规划图。

## 版式、滚动与打印

- 画布是中心主题 + 左右两侧分支的横向思维导图。中心主题固定在两侧分支之间；左右子树叶数不同时，画布宽度会按较长一侧延展，因此中心主题在整张图中的几何位置不一定正中，但始终是两侧主干汇合的结构中心。默认宽屏变量：用例卡片宽 150px、中心主题 148px，父节点到子列间距 17px，中心到顶层主题间距 34px。节点高度随标题与断言换行自然伸展，同一行的父节点与子节点列整体垂直居中对齐。
- 容器 ≤1220px 时自动收紧为卡片 134px、中心 126px、子间距 11px；容器 ≤1080px 时进一步收紧为卡片 128px、中心 118px、子间距 9px，同时略微缩小字号和徽标内边距。1280px 和 1024px 桌面视口下完整导图可一次看全。
- 更窄的容器（平板、手机）不会把文字压扁，也不会让整个页面横向溢出：导图在 `.dr-testmap-scroll` 内横向平移，初始视野自动对准中心主题，底部浮出「↔ 左右滑动查看全图」提示；支持触控滑动、触控板横向滚动、Shift + 滚轮，以及聚焦画布后的左右方向键。容器变宽到能完整容纳导图时滚动提示自动隐藏。
- 曲线由 `ResizeObserver` 在节点尺寸或容器宽度变化后按真实几何重绘；SVG 为绝对定位且 `pointer-events:none`，不进入 Tab 顺序，位于节点下方。
- 打印时卡片阴影移除，导图尽量避免被拆页；滚动画布改为可见溢出（如果打印宽度不够，超出部分可能被纸张裁切，重要交付建议同时保留宽屏截图）。

## 可访问性与调试

- 视觉画布为 `aria-hidden="true"`，组件另外生成一份按树遍历顺序的隐藏文字大纲（`pre[data-dr-testmap-outline]`）：中心主题一行，每条用例写出「编号 [优先级 · 结果] 标题；预期：断言」，读屏器无需理解视觉连线也能按顺序获取全部内容。
- 顶部图例使用文字 + 图标，不只依赖颜色；底部汇总用例总数、分支层数与优先级分布。
- 测试/调试控制器：`document.querySelector('<dr-testmap 的 id>').__drTestmap` 暴露 `rows`（按前序排列的用例行，含 `id/node/depth/parentId/tone/side/children`）、`rootRow`、`redraw()` 与 `destroy()`。

## 常见错误

- 把 `<dr-testmap>` 当成普通 XMind 文件导入：它是离线 HTML 组件，不读取 `.xmind` 文件；作者在 JSON 里声明树，运行时渲染成 XMind 风格的思维导图。
- 只有中心标题或非根节点缺少 `code` / `priority` / `expected`：`check.mjs` 会报错，运行时也会显示配置错误卡。
- 把 `side`、`color` 写进二级以下节点：它们不会生效；只在 `root.children` 的顶层分支上设置。
- 认为 `priority` 可以用 `P4` 或小写 `p0`：只接受 `P0`–`P3` 大写；`result` 只接受小写的 `pass` / `fail` / `pending` / `blocked`。
- 用导图代替排查树：排查路径、重过程轻结论的剪枝状态仍应由 `<dr-triage>` 承载；`<dr-testmap>` 只把同一棵树变成可执行的测试断言，二者可以上下相邻、节点 id 对齐。
