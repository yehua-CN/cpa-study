# CPA 会计 · 随身学

手机优先的 CPA《会计》学习应用（PWA）。一线数据源是 `content/` 下的卡片 JSON，所有视图由它派生。

## 线上地址

- 正式版：https://yehua-cn.github.io/cpa-study/ （GitHub Pages，push 到 `main` 自动部署，`.github/workflows/pages.yml`）
- 仓库：https://github.com/yehua-CN/cpa-study
- 推送到远端：`git push https://x-access-token:<TOKEN>@github.com/yehua-CN/cpa-study.git main:main`（token 只存在 `.shots/tok`，不入库）
- Pages Source 必须是 **GitHub Actions**（`build_type=workflow`），改回 Deploy from a branch 会导致 404。
- 注意：`package.json` 的 scripts 曾被清空导致 CI 报 `Missing script: "build"`，别再让它被覆盖。

## 命令

```bash
npm run dev      # 开发，已开 --host 0.0.0.0，手机同 Wi-Fi 可访问
npm run build    # 产出 dist/
npm run preview  # 预览构建产物
npm run check    # vue-tsc 类型检查
```

依赖只有 vue；构建用 vite。Node ≥ 20。

> Windows 下若 `npm` 调用报 `'C:\Program' is not recognized`，直接 `node node_modules/vite/bin/vite.js build`。
> 若 build 报 `esbuild ... remove C:\Users\...\Temp\esbuild-xxx: Access is denied`，设工作区临时目录再跑：`TMP=.shots/tmp TEMP=.shots/tmp node node_modules/vite/bin/vite.js build`。

## 目录

```
content/          # 唯一数据源，chNN.json，构建时自动全部载入
  ch03.json       # 第三章 固定资产：40 卡
  ch06.json       # 第六章 长投：15 卡（第一节 4 / 第二节 7 / 第三节 4）
  meta/*.json     # 章主线 + 每节主线
  exams/ch03.json # 真题（只收有文字答案的，标年份+出处）
src/
  lib/data.ts     # 载入 + 搜索索引 + 题池（卡片题 + 真题）
  lib/store.ts    # localStorage：已学 / 错题 / 做题记录（key: cpa-study-v1）
  lib/router.ts   # hash 路由
  components/DiagramMap.vue     # 可点思维导图（横向树，点节点展开/收起）
  components/QuestionBlock.vue  # 单题作答（单选/多选/判断/分录自评）
  views/          # Map / Card / Search / Quiz / Wrong / Me / Topic
public/           # manifest、图标、sw.js（导航 network-first，静态资源 cache-first）
```

## 自测入口

- `#/quiz` 常规 10 题；`#/quiz?mode=exam` 直接开真题题库。
- `#/import` 导入题目：粘贴 `【题干】/A. /【答案】/【解析】/难度：` 文本 → 解析预览 → 存本机（localStorage `cpa-bank-v1`）→ 并入真题题库 → 可导出 JSON。解析逻辑在 `src/lib/bank.ts`。
- qid 约定：卡片题 `${cardId}#${index}`，真题 `exam-ch03-YYYY-NN`，导入题 `custom-*`；错题本用 qid 反查题干。

## 开发注意（Windows）

- 改完 `src/` 后若浏览器行为没变，先怀疑缓存：Vite dev server 偶发返回旧模块，`curl http://127.0.0.1:5173/src/...` 对比，不行就重启；浏览器端还有 service worker，`sw.js` 已改成导航 network-first，旧版刷新一次即接管。
- 导图：点节点展开/收起，展开后容器会自动右滑露出卡片；验证交互用 headless Chrome + CDP（`Network.setBypassServiceWorker` 跳过 SW）。
- 交互验证脚本在 `.shots/cdp*.mjs`（不进构建，已在 .gitignore）。

## 卡片 schema

```jsonc
{
  "id": "ch03-01",                 // 章节前缀决定分组
  "chapter": "第三章 固定资产",
  "section": "第一节 固定资产的确认和初始计量",
  "title": "固定资产的定义与确认条件",
  "judge": ["情况 → 处理"],         // 判断树，2–4 条
  "entry": ["借：固定资产", "贷：预计负债"],  // 分录模板；不以借贷开头的行自动缩进为续行
  "pitfall": ["易错点"],
  "tags": ["固定资产"],
  "links": ["ch03-10"],            // 跨章关联，未建卡自动忽略
  // 五色讲解：point=结论(绿) / plain=大白话(蓝) / case=举例(紫) / mixup=易混(橙) / step=易错(红)
  "teach": [{ "k": "point", "t": "遇到什么情况就怎么做" }],
  "examples": [
    {
      "kind": "计算",
      "stem": "脱敏变式题干（可带数字）",
      "steps": ["解题动作"],
      "solution": ["第1步 …列式 1 000×3.546=3 546（万元）", "第2步 …"],
      "answer": "最终答案：3 546 万元"
    }
  ],
  "quiz": [
    { "type": "single", "stem": "…", "options": ["A", "B"], "answer": "B", "explain": "…" },
    { "type": "judge",  "stem": "…", "answer": "对", "explain": "…" },
    { "type": "entry",  "stem": "…", "answer": "借：…\n贷：…", "explain": "…" }
  ]
}
```

判分规则：single 按选项字母；multi 按字母排序后比较（正确项全选且无多选才判对）；judge 按「对/错」；entry 自行对照答案，用户自评对错。

渲染规则：`teach` 按 point→plain→case→mixup→step 顺序显示五色块；`examples[].solution` 逐行带序号显示，模板会自动去掉行首「第N步」，所以正文不必再写一次「第N步」。

## 图解规范（用户 2026-12 追加）

- **不是死图片**：图由卡片里的 `fig` 数据渲染（`src/components/CardFigure.vue`），坐标按比例现算，改数字图跟着变，深色模式自动换色。
- **只给难章/难点配图**：用户明确「不用全部弄，考虑成本」——长投、合并报表、金融工具这类难点才配；固定资产这类直白的保持纯文字。
- 三种形态：`axis`（持股比例轴：区间 + 刻度 + 散点）、`ledger`（一图管多明细，如长投四个抽屉）、`matrix`（转换/对照，如成本法↔权益法）。
- 判断标准：**画出来能减少"记混"才画**；纯记忆清单不画。

## 内容口径补充（用户 2026-12 追加）

- 卡片不能只给结论：没学过的知识点（如双倍余额递减、安全生产费、分期付款）必须讲清「为什么这样处理 + 具体怎么算」。
- 例题必须给完整解题步骤（含算式与数字）和最终答案，不能只给结论或"解题动作"。
- 三色固定：绿=关键结论、橙=易混点、红=易错步骤；全章统一。

## 真题 schema（content/exams/*.json）

```jsonc
{ "chapter": "第三章 固定资产", "note": "…", "sources": ["url"],
  "questions": [{ "id": "exam-ch03-2017-01", "type": "single", "level": "真题",
    "year": "2017", "source": "2017 年 CPA《会计》单选题", "url": "https://…",
    "stem": "…", "options": ["…"], "answer": "A", "explain": "…" }] }
```

- `level` 三档：基础 / 真题 / 提高（答题页顶部显示彩色标签）。
- 选择题必须有文字答案；主观题（`type: "entry"`）在纸上写、点"写好了对答案"→自评→看解析（解析用 `\n` 分行给完整步骤，CSS `pre-line` 保留换行）。
- 只收公开汇编里有文字答案的题，年份/出处标在答题页顶部；无法核对答案的不收。
- 题库同时是"AI 出题参照"：新增章节时先照这个难度铺 10–20 道，再回填到卡片例题。
- 题库现状：**692 道** = 轻1·经典习题班（张志凤 Word 版，373 道，28 章，全部带答案解析）+ 赵小彬习题班（70 道）+ 历年真题（15 道）+ 母题精研班（234 道）。单选/多选为主，主观 5 道。
- 题库来源与解析脚本：`.shots/more/jx.txt`（docx 转文本）→ `.shots/parse_jx.py` → `content/exams/jx-*.json`（按章分文件，`.shots/merge_jx.mjs` 生成，自动去重）。
- 自测页有"题库范围"下拉：按章筛选，`QuizView.vue` 的 `chapterSel` / `chapters`。

## 内容口径（硬约束）

- 卡片主体（判断树/讲解/易错）是提炼版：只放判断与结论，不放讲义原文成段、不放原例题。
- 例题允许带数字：用讲义例题的数字脱敏改编（改公司名、改年份），但不得整段复制原文。
- 讲义源：`C:\Users\Asus\Desktop\注会-会计\讲义\`，只读，不改原件。
- 新增章节：把 `chNN.json` 放进 `content/` 即可，地图/搜索/自测自动生效。

## 现状

- 已完成：知识地图（列表/可点导图双视图）、卡片、搜索、自测判分（含多选）、错题本 + 7/14/30 复习、专题、进度统计、导出/导入、深浅色、PWA manifest + 图标（PNG/maskable/apple-touch）+ SW。
- 内容：**401 卡 / 23 章**（第二至第二十四章）：
  - 二 存货 21 · 三 固定资产 40 · 四 无形资产 15 · 五 投资性房地产 15 · 六 长投 19 · 七 资产减值 17 · 八 负债 17 · 九 职工薪酬 15
  - 十 股份支付 15 · 十一 借款费用 13 · 十二 或有事项 11 · 十三 金融工具 24 · 十四 租赁 19
  - 十五 持有待售 12 · 十六 所有者权益 14 · 十七 收入 22 · 十八 政府补助 11 · 十九 所得税 18
  - 二十 非货币性资产交换 17 · 二十一 债务重组 16 · 二十二 外币折算 14 · 二十三 财务报告 22 · 二十四 政策/估计变更与差错更正 14
  - 全部「结论+大白话+举例+易混+易错」五段讲解、带数字 solution 的例题、可点/可走步的图：161 张图；505 道例题、1063 道练习题。
  - `src/lib/data.ts` 的 `normalizeFig` 兼容两套 fig schema（新：note/root/foot/axis.bands/rows 数字下标；旧：subtitle/center/notes/zones/rows 字符串），渲染统一用旧字段。
- 未做：其余章（第二十五至三十章）、错因分析、3 年真题 OCR、母题刷套卷入库、跨设备同步。
