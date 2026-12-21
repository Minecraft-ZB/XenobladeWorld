# XenobladeWorld 正则、酒馆助手脚本与嵌入式 UI 体检及安全审计报告

> **审计基线**：
> - 唯一基线原卡（只读）：`baseline/XenobladeWorld-v0.23.2 (2).png`（`17,407,133` 字节，SHA-256 `56B83A8B750FBF6493E8313722B01B07A03308D528F0C886B74D2D82EFF46D35`）
> - 唯一解包输入（只读）：`.sandbox/raw-decoded/ccv3.raw.json`（`5,938,474` 字节，SHA-256 `771F733D0BFE0ABAD9438938746D12FFB619CB491E6770E6A3C3FE7D31F4EFD4`）
> - 拆出范围（本次已通过逐字节一致性自检）：`src/regex/manifest.json`、`src/ui/regex/*.html`（7 个）、`src/scripts/manifest.json`、`src/scripts/00_mvu_loader.js` ~ `04_xbw_phone.js`（5 个）
> - 合并 JSON 逐字节还原校验：
>   - `regex_scripts` 100% 逐字节一致（SHA-256 `6C63F4629F460158FE39A4F0F9B36BE8BB1204CCBAB6651AABC168B9FAC293FA`）
>   - `tavern_helper` 100% 逐字节一致（SHA-256 `DAEC008E468635EF89DA898109040C610D37F05DA52864676441930E9C289526`）
>
> **边界声明**：本报告属于**纯静态只读体检与安全审计**，未修改任何原卡脚本、正则、HTML 或换行符，也未向任何远端域名发起网络请求或尝试漏洞利用。**静态扫描与离线往返校验通过 ≠ 真实 SillyTavern 运行验收**；涉及 MVU/Zod 拉取、开局页、状态栏渲染、控制台操作、小手机发信与 SPreset 拆包等交互行为，必须在后续真实酒馆环境中逐项实测。

---

## 一、核心结论速览（先说结论、取舍与影响）

1. **两个巨型脚本为什么这么重（破案结论）**：`XBW_Console`（`1,012,817 B` ≈ 989 KiB / 18,940 行）和 `XBW_Phone`（`1,195,044 B` ≈ 1.14 MiB / 21,873 行）**并不是塞满了 Base64 大图**——`XBW_Opening` 与 `XBW_Console` 的 Base64 体积都是 **0 字节**，`XBW_Phone` 也只有 9 张聊天气泡 9-slice 贴图（43.6 KB，占 3.65%）。真正撑大体积的是**两套手写单文件 SPA 前端应用**（纯 DOM API 拼装页面占 70%~75%，手写巨型 CSS 占 15.6%~18.7%，全作设定/图库/委托/抽卡数据表占 9.1%~10.6%），并且多个脚本之间重复抄写了客串注册表、7 作配置与 MVU 桥接代码。
2. **国内开局最大单点卡死风险（极高优先级）**：`00_mvu_loader.js` 只有 1 行无兜底、未锁版本的远程导入（`testingcf.jsdelivr.net`）。虽然 `03_zod_schema.js` 写了 5 路 jsDelivr 镜像兜底，但它在拉取前会先等 `HOST.Mvu` 就绪最多 60 秒；只要 `00_mvu_loader.js` 在国内网络拉失败，整条链直接雪崩，开局页直接锁死不让玩。
3. **重度依赖小众第三方图床 + 海外维基中转**：三个大脚本共硬编码了数百条 `pic.91qubaobao.com` 外链（Console 藏了拼接写法备用域 `img.ghuaoi.cc.cd`），以及 34 张 `static.wikia.nocookie.net` 经典角色原画（通过海外代理 `images.weserv.nl` 转码）。虽然 UI 做了渐变/首字母兜底不至于白屏，但外链失联会导致大面积立绘与头像退化。
4. **安全体检整体底子很讲究，但存在 4 类明确的“越权/供应链/凭据”隐患**：
   - **做得非常好的地方**：三个巨型脚本**完全没有** `eval`、`new Function`、`document.write`、`postMessage('*')` 和 `innerHTML` 写入（全线手写 `createElement + textContent` 零 `innerHTML` 架构），CSS 作用域隔离度也很高。
   - **必须正视的高/中风险**：
     1. **远程可执行代码供应链风险（高）**：`00_mvu_loader.js` 未锁版本；`03_zod_schema.js` 第 1 行把远程 `fetch -> Blob -> import()` 藏进 URL 编码的 `data:text/javascript` 模块中，无 SRI 完整性校验，且能绕过常见静态规则扫描。
     2. **静默修改宿主安全设置（高/中）**：`02_xbw_console.js` 的 `ensureCardRegexAllowed()`（L4301）直接改写 SillyTavern 的 `ctx.extensionSettings.character_allowed_regex` 并保存，自动把自己加入正则白名单。
     3. **猴子补丁覆写宿主核心接口（中-高）**：`04_xbw_phone.js` 覆写顶层 `HOST.fetch` 拦截生成请求做工具调用拆包；`01_xbw_opening.js` 与 `02_xbw_console.js` 各自覆写 `HOST.Mvu.getMvuData`/`replaceMvuData` 且用不可配置属性锁死，存在**启动顺序竞态**。
     4. **API Key 明文持久化（中-高）**：`04_xbw_phone.js` 把用户自填 API Key 明文存入 `HOST.localStorage`（同源其他卡片可读）；用户勾选同步开关后还会明文写入 SillyTavern 服务端 `settings.json`（`extensionSettings`）及 Tavern Helper 全局变量，且端点校验允许未加密 `http://`。
5. **14 条正则结构合法但有 3 类维护隐患**：经官方校验脚本验证全部 14 条零报错零警告，但存在 **6 处嵌套量词 ReDoS 复核点**（尤其是默认关闭的 2.4KB `[杀八股]` 巨型正则）、2 条 MVU 美化正则向宿主注入无前缀全局样式（`.loading-details` / `.thinking-description` / `@keyframes shimmer`），以及 4 条演出正则在每条消息里重复内嵌 `<style>` 造成长对话样式冗余。

---

## 二、14 条正则脚本完整体检清单

> **字段口径说明（依据本地 SillyTavern `public/scripts/extensions/regex/engine.js` L281-L302 源码实测）**：
> - `placement` 作用域枚举：`1 = USER_INPUT`（用户输入）、`2 = AI_OUTPUT`（AI 回复）、`3 = SLASH_COMMAND`、`5 = WORLD_INFO`、`6 = REASONING`。本卡仅使用 `[2]` 和 `[1, 2]`。
> - `markdownOnly` / `promptOnly` 生效阶段：仅 `markdownOnly=true` 表示**只改前端显示**（发给 AI 的原文不变）；仅 `promptOnly=true` 表示**只改发给 AI 的提示词**（前端显示不变）；两者同为 `true` 表示显示与发送都改。
> - `minDepth` / `maxDepth` 楼层深度（含端点，0 表示最新一楼，`null` 表示不限）。
> - 全部 14 条的 `trimStrings` 均为空数组 `[]`，`substituteRegex` 均为 `0`（`NONE`，不在正则中展开宏）。

### 2.1 全量清单（严格按原索引 0..13）

| # | 脚本名 | 启用 | 作用域 (`placement`) | 生效阶段 (`md`/`prompt`) | 编辑重跑 (`runOnEdit`) | 深度 (`min`/`max`) | 正则长度 | 替换体来源与字节数 | 职责一句话说明 |
|---:|---|---:|---|---|---:|---|---:|---|---|
| 0 | `对AI隐藏状态栏` | 启用 | `[2]` AI | 仅发给AI (`F`/`T`) | 是 | 不限 | 24 | 内联 `""` (0 B) | 发给 AI 时剥离 `<StatusPlaceHolderImpl/>` |
| 1 | `状态栏界面` | 启用 | `[2]` AI | 仅前端显示 (`T`/`F`) | 是 | 不限 | 24 | `ui/regex/01_status_bar.html` (18,022 B) | 把 `<StatusPlaceHolderImpl/>` 变成 v3 四分区状态栏外壳，等待 `XBW_Console` 补液 |
| 2 | `对AI隐藏变量更新` | 启用 | `[1,2]` 用户+AI | 仅发给AI (`F`/`T`) | **否** | 不限 | 81 | 内联 `""` (0 B) | 发给 AI 时剥离 `<UpdateVariable>` / `<update>`（含未闭合块） |
| 3 | `变量更新中美化` | 启用 | `[1,2]` 用户+AI | 仅前端显示 (`T`/`F`) | **否** | 不限 | 63 | `ui/regex/03_var_updating.html` (2,755 B) | 流式输出未闭合变量更新块时显示流光折叠卡 |
| 4 | `变量更新美化` | 启用 | `[1,2]` 用户+AI | 仅前端显示 (`T`/`F`) | **否** | 不限 | 56 | `ui/regex/04_var_updated.html` (2,174 B) | 已闭合变量更新块折叠成深色可展开卡片 |
| 5 | `对AI隐藏开局界面` | 启用 | `[2]` AI | 仅发给AI (`F`/`T`) | 是 | 不限 | 43 | 内联 `""` (0 B) | 发给 AI 时剥离 0 楼 `<div id="xbw-opening-shell">...</div>` |
| 6 | `[演出]伴侣私语与蒙纳多微章` | 启用 | `[2]` AI | 仅前端显示 (`T`/`F`) | 是 | 不限 | 589 | `ui/regex/06_whisper_vision.html` (5,531 B) | 将 `<aegis_whisper>` / `<monado_vision>` 渲染为右上角发光小微章，点击展开气泡 |
| 7 | `[不发送]对AI隐藏过往楼层选项与控制标签` | 启用 | `[2]` AI | 仅发给AI (`F`/`T`) | 是 | `min=1`（不含最新楼） | 184 | 内联 `""` (0 B) | 深度 ≥1 的历史楼层发给 AI 时，剔除 6 类演出与联动标签省上下文 |
| 8 | `[演出]诺彭商会委托达成勋带` | 启用 | `[2]` AI | 仅前端显示 (`T`/`F`) | 是 | 不限 | 555 | `ui/regex/08_bounty_ribbon.html` (2,382 B) | 将 `<xbw_bounty_done>` 渲染为金色委托达成横幅 |
| 9 | `[清理]远楼层开场面板自净` | 启用 | `[2]` AI | 仅前端显示 (`T`/`F`) | 是 | `min=2` | 141 | 内联 `""` (0 B) | 对话推进到第 3 层后，在前端自动抹掉 0 楼残留的开场面板壳体 |
| 10 | `[插图]纯CSS可折叠内嵌CG图卡` | 启用 | `[2]` AI | 仅前端显示 (`T`/`F`) | 是 | 不限 | 335 | `ui/regex/10_cg_card.html` (2,852 B) | 将 `<xbw_cg title="...">...</xbw_cg>` 渲染为默认展开的可折叠 CG 图卡 |
| 11 | `[杀八股]清理AI高频套话修饰（默认关闭）` | **禁用** | `[2]` AI | **双端 (`T`/`T`)** | 是 | `max=6`（仅最近 7 层） | 2,447 | 内联 `"$1"` (2 B) | 可选去 AI 套话规则；用 `$1` 保护代码/HTML/状态栏/标签区块，删掉其余命中套话 |
| 12 | `[隐藏]前台隐藏见闻坛联动标签` | 启用 | `[2]` AI | 仅前端显示 (`T`/`F`) | 是 | 不限 | 109 | 内联 `""` (0 B) | 在聊天界面完全隐藏 `<xbw_forum_seed>`，留给 `XBW_Phone` 后台读取并生成论坛热帖 |
| 13 | `[演出]快捷行动选项默认折叠胶囊` | 启用 | `[2]` AI | 仅前端显示 (`T`/`F`) | 是 | 不限 | 122 | `ui/regex/13_quick_options.html` (3,048 B) | 将 `<xbw_options>` / `<selection>` 折叠成紫色胶囊，配合 `XBW_Console` 底部抽屉一键点选 |

### 2.2 自动化校验与联动链梳理

- **结构合法性校验**（`sillytavern-render-regex-pipeline/scripts/validate-tavern-regex.mjs`）：14/14 全部通过，`errors: 0`、`warnings: 0`（无重复 ID、无非法深度、所有正则均可正常编译）。
- **5 条核心联动链**：
  1. **状态栏闭环**：AI 输出 `<StatusPlaceHolderImpl/>` -> 正则 #0 隐藏不回传 AI + 正则 #1 替换成 18KB 空壳 DOM -> `XBW_Console` 通过 `MutationObserver` 和事件监听捕捉 `.xbw-status-root` 并灌入 MVU 数据、立绘和按钮交互。
  2. **变量更新闭环**：AI 输出 `<UpdateVariable>...</UpdateVariable>` -> 生成中命中正则 #3（流光等待卡）-> 闭合后命中正则 #4（静态折叠卡）-> 正则 #2 在后续轮次将其从 AI 上下文剥离 -> MVU 加载器解析落盘。
  3. **开局面板闭环**：0 楼含 `<div id="xbw-opening-shell">` -> 正则 #5 永远不让 AI 看见这段 HTML -> `XBW_Opening` 挂载开局大厅并在玩家开局后锁定 0 楼 -> 对话满 2 层后正则 #9 在前端把残留壳体彻底清掉。
  4. **演出/控制标签闭环**：AI 输出 `<aegis_whisper>` / `<monado_vision>` / `<xbw_bounty_done>` / `<xbw_forum_seed>` / `<xbw_options>` / `<selection>` -> 前端分别由正则 #6 / #8 / #12 / #13 美化或隐藏，同时 `XBW_Phone` 与 `XBW_Console` 解析正文原文完成委托验收、见闻坛发帖与快捷选项抽取 -> 过往楼层（`minDepth=1`）统一由正则 #7 在发给 AI 前剥离，最新一楼保留给 AI 参考。
  5. **未进正则但由脚本直接补液的正文标签**：`<xbw_msg>`、`<xbw_call>`、`<xbw_log>` 并未写正则隐藏或替换，而是由 `04_xbw_phone.js`（12C 节）直接监听 DOM 做零 `innerHTML` 补液成气泡/折叠日志卡片。

### 2.3 正则冲突、边界缺陷与性能隐患

1. **6 处 `TWSEC-REGEX-001` 嵌套量词 ReDoS（正则回溯卡顿）复核点**：
   - 官方安全扫描器在 #7、#9（2 处）、#11、#12、#13 检出 6 处嵌套量词形状，另有 #6/#8/#10 含多层属性正/负前瞻循环：
   - **重点风险（#11 `[杀八股]`）**：单条正则长 **2,447 字符**，包含海量保护分支和嵌套重复句式，且设置为 `markdownOnly: true, promptOnly: true`；虽默认禁用，但一旦玩家手动开启，会在每次显示和每次发送提示词时对最近 7 层全文扫描，极易在超长楼层引发主线程卡顿，甚至误伤未被保护分支覆盖的自定义文本。
   - **中等复核点（#7/#9/#12/#13）**：属性匹配写成 `(?:"[^"]*"|'[^']*'|[^'">])*?` 或 `(?:"[^"\r\n]*"|'[^'\r\n]*'|[^'">\r\n])*`，其中外层 `*` 包裹内层带量词的引号分组；遇到超长未闭合引号标签时可能退化，但好在 #7/#13 用 `\r\n` 或 `{0,8000}` / `{0,3999}` 做了长度封顶，实务中受限于单楼字数，但仍建议后续改为更紧致的原子/单字符集写法。
2. **#2/#3/#4 作用范围偏宽且缺少 `runOnEdit`**：
   - 这三条将 `placement` 设为 `[1, 2]`（同时扫用户输入与 AI 回复），如果玩家在聊天里手动讨论 `<update>` 标签文字，也会被静默折叠或隐藏；且 `runOnEdit: false` 导致手动编辑楼层修补错乱的 `<UpdateVariable>` 后不会立刻重新触发美化。
3. **#5 与 #9 的非贪婪 `</div>` 截断脆弱性**：
   - 正则 #5 使用 `<div id="xbw-opening-shell">[\s\S]*?<\/div>`，正则 #9 使用同类 `[\s\S]*?<\/div\s*>`。目前之所以没炸，是因为 `first_mes.html` 的 `#xbw-opening-shell` 里只放了 `<p>` 和 `<span>`，没有嵌套 `<div>`。未来改版若在 `first_mes.html` 内增加任何子 `<div>`，两条正则都会提前停在第一个内层 `</div>`，把后半截 HTML 裸露在楼层里并漏发给 AI！
4. **正则 #1 与 `XBW_Console` 存在双份状态栏 HTML 模板**：
   - `ui/regex/01_status_bar.html`（18 KB）与 `02_xbw_console.js` L6505-L7193（39.4 KB）并行维护同一套 v3 状态栏结构（`XBW_Console` 检测到结构损坏时会用自己的 `buildStatusBarFragment()` 重建）。后续改版改了状态栏字段若只改一边，就会触发反复重建或字段丢失。
5. **内联 `<style>` 重复注入与无前缀冲突**：
   - #3/#4 的 `<style>` 使用了完全没有 `xbw-` 前缀的通用类名 `.loading-details`、`.thinking-description`、`.shimmer-effect` 与全局 `@keyframes shimmer`，极易与酒馆主题或其他角色卡/预设冲突；
   - #6/#8/#10/#13 每次标签匹配都把整段 1~4 KB 的 `<style>` 再贴一遍进楼层 DOM，几十轮对话后页面里会堆积上百个重复 `<style>` 标签。

---

## 三、5 条 Tavern Helper 脚本职责与体积构成解剖

### 3.1 总览表（按原索引 0..4）

| # | 脚本名 | 启用 | 拆分文件 | 字节数 | 字符数 | 行数 | 脚本按钮 | 核心职责 |
|---:|---|---:|---|---:|---:|---:|---|---|
| 0 | `MVU` | 启用 | `src/scripts/00_mvu_loader.js` | 91 B | 91 | 2 | 7 个（2 可见：重新读取初始变量、重新处理变量） | 远端加载 MagVarUpdate 变量引擎本体 |
| 1 | `XBW_Opening` | 启用 | `src/scripts/01_xbw_opening.js` | 348,511 B (~340 KiB) | 297,497 | 6,324 | 无 | 0 楼角色创建与世界线开局大厅、客串选卡、MVU 初始变量写入与 0 楼锁定 |
| 2 | `XBW_Console` | 启用 | `src/scripts/02_xbw_console.js` | 1,012,817 B (~989 KiB) | 955,745 | 18,940 | 3 个（剧情控制台、世界书控制、快捷选项） | 状态栏 v3 补液渲染引擎、剧情/世界书/视觉三大控制台、世界书自动开关、共享图库缓存、快捷选项抽屉与悬浮监控 |
| 3 | `Zod` | 启用 | `src/scripts/03_zod_schema.js` | 32,620 B (~31.9 KiB) | 26,182 | 642 | 无 | 多路 CDN 加载 `registerMvuSchema`，注册全卡 MVU 状态树 Zod 校验与后处理清洗逻辑 |
| 4 | `XBW_Phone` | 启用 | `src/scripts/04_xbw_phone.js` | 1,195,044 B (~1.14 MiB) | 1,115,985 | 21,873 | 1 个（以太终端） | 独立以太通讯小手机 OS（私聊/群聊/转账/通讯录/论坛/朋友圈/委托板/壁纸/3 模式独立 LLM 调度/SPreset 拆包）+ 核心水晶异刃同调抽卡系统 + 正文卡片双向同步 |
| **合计** | **5 条** | **全启用** | — | **2,589,083 B (2.47 MiB)** | **2,395,500** | **47,781** | **11 个按钮** | 占整张角色卡 JSON（5.94 MB）的 **43.6%**（若计入 JSON 转义膨胀后占比更高） |

### 3.2 体积破案：`XBW_Console`（~989 KiB）与 `XBW_Phone`（~1.14 MiB）到底装了什么？

很多时候看到单脚本破 1 MB，第一反应会猜“是不是把高清图片转成 Base64 塞进去了？”——**实测否定了这个猜测**：

| 脚本 | 总字节数 | Base64 / data-URI | 内嵌 CSS 样式表 | 静态设定/图库/池子数据表 | 纯 DOM 渲染与弹窗 UI 代码 | 核心业务/同步/引擎代码 |
|---|---:|---:|---:|---:|---:|---:|
| `01_xbw_opening.js` | 348,511 B | **0 B (0.0%)** | 35,648 B (10.2%) | 109,892 B (31.5%) | 146,337 B (42.0%) | 56,410 B (16.2%) |
| `02_xbw_console.js` | 1,012,817 B | **0 B (0.0%)** | 189,797 B (18.7%) | 107,544 B (10.6%) | 436,517 B (43.1%) | 278,196 B (27.5%) |
| `04_xbw_phone.js` | 1,195,044 B | **43,579 B (3.65%)*** | 186,747 B (15.6%)* | 108,693 B (9.1%) | 597,531 B (50.0%) | 301,442 B (25.2%) |

> *注：`04_xbw_phone.js` 的 9 处 `data:image/webp;base64`（共 43,579 B，单张 3 KB~13 KB，位于 L2163-L2183，用作 4 套聊天气泡 9-slice 装饰边图）嵌在 `PHONE_CSS` 内，因此 `PHONE_CSS` 去掉 Base64 后的纯 CSS 文本仍高达 **143.2 KB**。

**真正导致脚本膨胀到 1 MB 级的 4 个直接原因**：
1. **单文件手写零-`innerHTML` SPA 的代码密度**：为了彻底避免 `innerHTML` 带来的 XSS 风险，所有面板、表格、聊天页、设置页、抽卡图鉴、世界书管理器全部用逐节点 `el(...)` / `createElement` 拼装，导致 `XBW_Phone` 仅第 11 节 UI 渲染代码就占 **7,100 行 / 350 KB**，`XBW_Console` 状态栏 + 四大控制台渲染代码超 **436 KB**。
2. **两份超巨型无压缩内联 CSS**：`CONSOLE_CSS`（189.8 KB / 1,977 条选择器）和 `PHONE_CSS`（186.7 KB / 1,253 条选择器）合计 **376.5 KB**，未做拆分或公共主题 Token 复用。
3. **跨脚本重复内嵌同一份设定/图库数据（明显“抄写膨胀”）**：
   - 客串角色注册表（`DEFAULT_GUEST_REGISTRY` / `GUEST_REGISTRY`）在 Opening（31.2 KB）、Console（31.9 KB）、Phone（19.3 KB）中**各放了一份**，合计 **82.5 KB**；
   - 7 作配置 `WORKS` 在 Opening（9.0 KB）与 Console（9.0 KB）各放一份；
   - 好感阶段表 `AFFECTION_STAGES` 在 Opening（4.2 KB）、Console（4.2 KB）、Zod（4.5 KB）中**各放一份**；
   - 视觉资源与立绘 URL 表在 Opening、Console、Phone 三处大量重叠；
   - `installMvuHostBridge()` 桥接逻辑在 Opening 和 Console 中也各写了一份（且实现已经出现微小分叉！）。
4. **巨量单体功能塞进单卡**：`XBW_Phone` 实际上把“独立多模式 LLM 客户端 + 提示词预设管理器 + SPreset SSE/JSON 协议拆包代理 + 跨设备同步器 + 7 作论坛/朋友圈/委托系统 + 异刃抽卡与图鉴系统”全部写进了一个 2.18 万行的单体文件里。

---

## 四、外部 CDN / 图床 / data-URI / 远程加载依赖与区域兜底风险

### 4.1 全卡外部与远程依赖账本

| 类别 | 域名 / 协议 | 出现位置与数量 | 用途 | 是否有兜底 | 国内访问失败时的表现与阻塞程度 |
|---|---|---|---|---|---|
| **远程可执行 JS（关键阻塞）** | `testingcf.jsdelivr.net` | `00_mvu_loader.js:L1`（1 处） | 静态 `import` 加载 `MagicalAstrogy/MagVarUpdate/artifact/bundle.js`（**未锁版本**） | **无任何兜底** | **【致命阻塞】** `HOST.Mvu` 无法初始化 -> `Zod` 等待 60 秒超时报错 -> `XBW_Opening` 依赖自检红灯并**强制阻止开局** -> 状态栏与控制台全部无 MVU 数据 |
| **远程可执行 JS（含多路兜底）** | `cdn.jsdelivr.net` / `fastly.jsdelivr.net` / `gcore.jsdelivr.net` / `testingcf.jsdelivr.net` / `jsdelivr.b-cdn.net` | `03_zod_schema.js:L1`（嵌在 URL 编码的 `data:text/javascript` 内，5 路镜像） | 顺序轮询拉取 `StageDog/tavern_resource@0.3.451/dist/util/mvu_zod.js`（已锁 `@0.3.451`），替换内联域名后以 `Blob + import()` 执行并导出 `registerMvuSchema` | **有 5 路 jsDelivr 镜像轮询** | 5 路全不通时抛出 `MVU Zod load failed`，Schema 不注册，MVU 变量失去类型兜底与自动清洗；但**受限于前一步 `waitForMvu(60000)`**，若 `00_mvu_loader.js` 已挂，此处甚至走不到多路拉取阶段 |
| **第三方个人图床（主图源）** | `pic.91qubaobao.com` | Opening: 53 独立 URL (77 处)<br>Console: 159 独立 URL (185 处)<br>Phone: 116 独立 URL (116 处) | 全作横幅、徽章、客串/主角/稀有异刃头像与立绘、24 张 Q 版表情包 | Console 的 `createSharedMediaCache()` 内置回退域 `img.ghuaoi.cc.cd`（见下）；UI 层有 SVG/首字母/渐变兜底 | 不阻塞剧情；若主/备图床同时失效或开启防盗链，开局画廊、状态栏立绘、抽卡立绘与 24 张表情包大面积挂图并退化为文字/首字母/矢量图 |
| **第三方个人图床（隐蔽备用源）** | `img.ghuaoi.cc.cd` | `02_xbw_console.js:L14`（拼接写法 `'img.' + 'ghuaoi.cc.cd'`，L8380 拼接生效） | 当 `pic.91qubaobao.com` 加载失败时，自动将源站域名替换为 `https://img.ghuaoi.cc.cd/...` 重试 | 无更下级图源 | 仅在 `02_xbw_console.js` 挂起共享媒体缓存 `HOST.__XBW_MEDIA_CACHE__` 后有效；若 Console 未加载或备用域名同步失效，Opening/Phone 无法兜底 |
| **海外游戏百科图床** | `static.wikia.nocookie.net` | `02_xbw_console.js`（34 独立 URL / 35 处） | 焰/光/灭、尼亚、弥央、圣奈、梅莉亚、格莉玛、A、优妮等经典主角官方原画与头像 | 通过 `images.weserv.nl` 代理转码，失败再试直连（代码注释明确标注跳过直连 CORS `fetch`） | 国内直连 Wikia 基本不可达，实际高度依赖下方 `images.weserv.nl` 代理；两者全挂则上述核心角色立绘/头像退化为首字母 |
| **海外图片中转代理** | `images.weserv.nl` | Console: L10, L8609, L8611<br>Phone: L12152, L12153 | 为 `static.wikia.nocookie.net` 图片提供代理中转与 256×256 WebP 缩略图裁剪 | 失败后仅退回直连 Wikia，再退回首字母 | 国内部分运营商对 `images.weserv.nl` 存在间歇阻断或超时，会导致经典角色立绘加载慢或裂图 |
| **内嵌 data-URI** | `data:text/javascript`（1 处）<br>`data:image/webp;base64`（9 处） | `03_zod_schema.js:L1` (653 B)<br>`04_xbw_phone.js:L2163-L2183` (43,579 B) | 1 处用于绕过静态 ESM 多源导入限制；9 处用于 4 套手机聊天气泡皮肤 | 完全离线可用 | 气泡皮肤无网络风险；`data:text/javascript` 仅是加载壳，仍需联网拉取远端 JS |
| **用户自配外部 LLM API** | 用户输入的任意 `http://` / `https://` URL | `04_xbw_phone.js:L3828, L9663`（仅在 `custom_api` 模式且 `generateRaw` 不可用/失败时触发直连 `fetch`） | 拉取 `/models` 列表或直连 `/chat/completions` 发消息 | 优先走 `TavernHelper.generateRaw`，失败才降级浏览器直连 | 浏览器直连易受目标 API 未开 CORS 拦截，且用户需自担自定义端点可用性 |

> **附注**：脚本中还出现了少量非网络占位 URL，经核查均不会发起真实外部请求：`http://www.w3.org/2000/svg`（SVG XML 命名空间常量，Opening L2174、Phone L12099）、`https://example.invalid/`（URL 解析器相对路径基准，Opening L2214、Console L6784）、`https://example.com/pic.png` / `https://api.openai.com/v1`（输入框 placeholder 提示文案）。

---

## 五、角色卡安全与前端工程审计（纯只读）

### 5.1 自动化静态扫描基线（`audit-rolecard-security.mjs`）

对拆出源码目录执行只读静态扫描（不执行任何代码，不接触凭据），原始扫描汇总如下：

| 扫描目标 | 扫描文件数 | High | Medium | Low | 命中规则明细 |
|---|---:|---:|---:|---:|---|
| `src/regex/` | 1 (`manifest.json`) | 0 | 6 | 0 | `TWSEC-REGEX-001` ×6（#7 1 处、#9 2 处、#11 1 处、#12 1 处、#13 1 处） |
| `src/ui/` | 7 (`regex/*.html`) | 0 | 0 | 0 | 无命中 |
| `src/scripts/` | 6 (`manifest.json` + 5 个 `.js`) | 0 | 1 | 0 | `TWSEC-REMOTE-001` ×1（`00_mvu_loader.js:L1`） |

**重要说明（为何必须结合人工逐行审计）**：通用静态扫描器有两处明显盲区——（1）`03_zod_schema.js:L1` 将远端 `.js` URL 编码在了 `data:text/javascript,...` 中（`https%3A%2F%2F...`），躲过了明文 `https://...js` 规则；（2）针对 SillyTavern 宿主特权 API 的越权改写（自动写 `character_allowed_regex`、覆写 `HOST.fetch` 与 `HOST.Mvu`、明文同步 API Key）不属于传统 `eval`/`innerHTML` 语法特征。下文将自动化结果与人工逐行审查合并呈现。

### 5.2 按威胁面逐项审计明细

| 审计维度 | 风险等级 | 处置状态 (`disposition`) | 精确位置（文件与行号） | 核查事实、可达性与现有防护 |
|---|---|---|---|---|
| **1. 传统动态执行** (`eval` / `new Function` / 字符串定时器 / `document.write`) | **无发现（安全）** | `not-reachable` | 全量 5 脚本 + 7 HTML | 逐行扫描确认 **0 处** `eval(`、`new Function(`、字符串 `setTimeout`/`setInterval`、`document.write(` 或 `javascript:` 协议。 |
| **2. 远程可执行代码加载与供应链** (`TWSEC-REMOTE-001` + 隐式 `Blob import`) | **High** | `confirmed`（需运行前确认信任边界） | `00_mvu_loader.js:L1`<br>`03_zod_schema.js:L1` | ① `00_mvu_loader.js` 从 `testingcf.jsdelivr.net` 加载**未锁版本（浮动分支）** 的 `bundle.js`，上游仓库或 CDN 被篡改会直接在宿主酒馆助手环境执行任意代码。<br>② `03_zod_schema.js` L1 虽锁死 `@0.3.451`，但通过 `fetch -> replaceAll -> Blob -> import()` 动态执行远端代码且**无 SRI 哈希校验**。 |
| **3. 宿主权限边界静默绕过**（自动将本卡加入正则白名单） | **High** | `confirmed` | `02_xbw_console.js:L4301-L4313`（在 `boot()` L18630 自动调用） | `ensureCardRegexAllowed()` 直接向 `ctx.extensionSettings.character_allowed_regex` 压入当前角色 `avatar` 并调用 `ctx.saveSettingsDebounced()`。SillyTavern 原本要求用户手动批准角色局部正则，但该脚本启动即自动放行，实质绕过了宿主的角色正则安全确认。 |
| **4. 猴子补丁劫持宿主全局对象** (`HOST.fetch` 与 `HOST.Mvu`) | **Medium-High** | `confirmed` | `04_xbw_phone.js:L9234-L9532`<br>`01_xbw_opening.js:L2098-L2147`<br>`02_xbw_console.js:L4138-L4208` | ① `XBW_Phone` 在启动时覆写顶层 `HOST.fetch` 以拦截发往后端生成接口并含特定签名的请求，流式改写 OpenAI/Claude/Gemini 工具调用。虽做了签名过滤与 `destroy()` 还原，但若别的扩展在其之后也包装了 `HOST.fetch`，卸载时因引用不等无法摘除。<br>② `XBW_Opening` 与 `XBW_Console` 均覆写 `HOST.Mvu.getMvuData`/`replaceMvuData` 并定义不可配置属性 `mvu.__xbwHostBridgeInstalled = true`。两份实现已产生差异（Console 版在原生写入成功时直接补同步 `context.chat` + 防抖保存，Opening 版总是二次 `writeHostMvuData`），谁先加载谁锁死，存在**启动顺序竞态隐患**。 |
| **5. API Key 明文存储与跨层同步扩散** | **Medium-High** | `confirmed` | `04_xbw_phone.js:L3560-L3649`、`L4392-L4585`、`L2869-L2878`、`L3819/L9667`、`L18747` | ① 用户在小手机自定义 API 中填入的 `customApiKey` 与 `customProfiles[].apiKey` 会**明文**保存在 `HOST.localStorage`（同一浏览器/同源下的任意扩展或角色卡脚本都能读取）。<br>② 默认不把 Key 同步给宿主（`syncIncludeApiKeys: false` 且需显式同意 `keySyncConsentVersion === 1`，已较旧版收紧，也绝不写入 `chatMetadata` 或世界书），但若用户在设置页勾选同步开关，Key 会明文写入宿主 `ctx.extensionSettings['xenoblade_world_phone_sync_v1']`（落盘至服务端 `settings.json`）及 Tavern Helper 全局变量 `xbw_phone_global_sync_v1`。<br>③ `sanitizeApiBaseUrl` 允许 `http://` 明文协议发送 `Authorization: Bearer`。 |
| **6. 直接操控宿主 DOM 与全局状态注入** | **Medium** | `confirmed` | `01_xbw_opening.js:L13-L15, L637, L2171, L6288`<br>`02_xbw_console.js:L4-L6, L749, L4229, L8546, L18773`<br>`04_xbw_phone.js:L11-L14, L13001, L13398, L21689` | 三个脚本均越过脚本 iframe 直接操作 `window.parent` / `window.top` 的 `document.head` 与 `document.body`，并在宿主全局窗口挂出 **7 个键**：`__XBW_OPENING__`、`__XBW_CONSOLE__`、`__XBW_PHONE__`、`__XBW_MEDIA_CACHE__`、`__XBW_GUEST_REGISTRY__`、`__XBW_PHONE_TOOLCALL_UNWRAP_STATE__`、`STATUS_LAYOUT_RESIZE_KEY`。其中 `__XBW_GUEST_REGISTRY__` 被 Opening 与 Console 竞争写入。 |
| **7. XSS 与 HTML / CSS 注入面** | **Low-Medium** | `mitigated`（脚本侧） / `pending-runtime`（正则侧） | `01_xbw_opening.js` / `02_xbw_console.js` / `04_xbw_phone.js`（零 `innerHTML`）<br>`src/ui/regex/*.html`（6 处插值）<br>`02_xbw_console.js:L7202-L7212, L7953` | ① **正面评价**：三个大脚本**零使用** `innerHTML`、`outerHTML`、`insertAdjacentHTML`、`DOMParser`，全线 `createElement` + `textContent`，脚本侧 XSS 防护极扎实。<br>② **正则插值面**：6 条正则将 AI 输出（`$2`、`$<body>`、`$＜speaker＞`、`$＜title＞` 等）直接拼入 HTML，安全性完全取决于 SillyTavern 下游 DOMPurify 是否开启且配置严格（需实机核验）。<br>③ **CSS `url()` 边缘缺陷**：`02_xbw_console.js:L7953` 直接拼串 `'url("' + edge + '")'`，而 `normalizeCustomImageUrl`（L7202-L7212）对 `/` 开头相对路径仅禁了空格/换行/`<>`，未拦截 `"` 与 `)`，存在低风险 CSS 值逃逸缝隙。 |
| **8. 跨帧通信 `postMessage`** | **无发现（安全）** | `not-reachable` | 全量扫描 | **0 处** `postMessage` 调用或 `message` 事件监听；跨脚本联动统一经同源宿主 `HOST` 对象与 `CustomEvent('xbw:phone-unread')` 完成。 |
| **9. 事件监听、观察者与热重载生命周期泄漏** | **Medium** | `confirmed` | `01_xbw_opening.js:L6118, L6265-L6286`（无卸载钩子）<br>`02_xbw_console.js:L9105-L9120, L17184-L17239`<br>`04_xbw_phone.js:L23-L24, L21624-L21655` | ① **`XBW_Phone` 最规范**：启动先销毁旧实例，所有 `eventOn`/监听器/定时器/DOM/Fetch 补丁纳入 `disposers` 在 `pagehide`/`unload` 统一回收。<br>② **`XBW_Console` 有局部泄漏**：具备 `installConsoleUnloadCleanup()` 回收 `MutationObserver`/`IntersectionObserver`/resize 与弹窗，但 `installPhoneUnreadListener()`（L9116-L9118）挂在 `HOST` 上的 `'xbw:phone-unread'` 监听器**未在卸载时移除**，且启动时未先销毁前实例，15 个 `eventOn` 未保存 disposer（依赖宿主销毁 iframe）。<br>③ **`XBW_Opening` 缺失卸载回收**：完全没有 `destroy()` 与 `pagehide`/`unload` 清理器，热重载或切卡时 6 个 `eventOn`、`MutationObserver` 与 `<style id="xbw-opening-style">` 只能依赖 iframe 整体销毁。 |
| **10. 样式污染宿主** | **Low-Medium** | `confirmed` | `03_var_updating.html:L64-L110`<br>`04_var_updated.html:L40-L86`<br>`02_xbw_console.js:L3211`<br>3 脚本 `!important` 统计 | ① 3 个大脚本的主 CSS 隔离极好（`OPENING_CSS` 273/273、`PHONE_CSS` 1253/1253 均严格限定在 `#xbw-*` 下；`CONSOLE_CSS` 1977 条中仅 L3211 一条 `[data-ui-visible]:not(.has-custom-bg...)>[data-field="portraitStage"]...` 漏加 `.xbw-status-root` 前缀，但因含 `[data-xbw-half="true"]` 实务中撞车概率很低）；另需留意 3 份 CSS 含较多 `!important`（Opening 21 / Console 76 / Phone 49 处）。<br>② **真正会污染宿主或与其他卡撞车的是正则 #3/#4**：每次渲染都在正文插入无前缀全局规则 `.loading-details`、`.thinking-description`、`.shimmer-effect` 和 `@keyframes shimmer`（共 13 处 `!important`）。 |
| **11. 正则 ReDoS 回溯风险** (`TWSEC-REGEX-001`) | **Medium** | `pending-runtime` | `src/regex/manifest.json` 索引 #7, #9, #11, #12, #13 | 见本文第 2.3 节；除默认禁用的 #11（2,447 字符巨型正则）外，其余 4 条日常风险可控，但建议后续统一收敛属性匹配量词并做超长异常输入压测。 |

---

## 六、面向下一阶段立项与改版的优先级建议（大白话）

本阶段严格保持 100% 原样无损，以下建议供后续进入正式立项改版时逐项勾选拍板：

1. **P0（先治“国内开不了局”与供应链断链）**：
   - 给 `00_mvu_loader.js` 补齐与 `03_zod_schema.js` 同等级的多路 CDN 兜底，并**锁定明确的 MagVarUpdate 版本/提交哈希**（或按项目约定评估是否内嵌/固定国内可用镜像），消除 `testingcf.jsdelivr.net` 单点故障。
   - 审视 `02_xbw_console.js` 的 `ensureCardRegexAllowed()` 是否应当删掉或改为提示用户手动放行，避免脚本静默篡改宿主安全白名单。
2. **P1（治生命周期泄漏、竞态与瘦身去重）**：
   - 把 3 个脚本重复抄写的 `GUEST_REGISTRY`、`WORKS`、`AFFECTION_STAGES`、视觉资产表与 `installMvuHostBridge()` 抽成公共模块在构建期注入或统一通过单一权威源暴露，立刻砍掉近 100 KB 重复维护点并消除 MVU 桥接竞态。
   - 给 `01_xbw_opening.js` 补全 `destroy()` + `pagehide`/`unload` 回收；修掉 `02_xbw_console.js` 漏清 `xbw:phone-unread` 的监听泄漏。
   - 统一状态栏 v3 模板的单一数据源（由同一份源模板生成正则 #1 与 `XBW_Console` 重建器），防止后续改字段两边脱节。
3. **P2（前端体验与安全加固）**：
   - 把正则 #3/#4 的 `.loading-details` / `.thinking-description` / `@keyframes shimmer` 加上 `xbw-` 前缀防撞车；把 #6/#8/#10/#13 的公共样式抽到 `CONSOLE_CSS` 或去重，减少长对话 DOM 里的重复 `<style>`。
   - 收紧 `04_xbw_phone.js` 的自定义 API URL 校验（对非本机 `http://` 发 Bearer Key 给强警告），以及 `02_xbw_console.js` 相对路径 URL 禁掉 `"` 和 `)` 防 CSS `url()` 逃逸。
   - 梳理 `pic.91qubaobao.com` / `img.ghuaoi.cc.cd` / `static.wikia.nocookie.net` + `images.weserv.nl` 外链资产清单，评估是否迁移到更稳定可控的静态资产托管并统一走单一图片代理与降级层。

---

## 七、真实酒馆实测待验证项（离线无法替代）

以下条目仅靠静态拆解与离线校验**无法证明**，必须在下一阶段进入真实 SillyTavern 实例中验收：
1. 国内与常规网络下 `00_mvu_loader.js` -> `03_zod_schema.js` -> `01_xbw_opening.js` 完整加载时序及 60 秒超时退化表现；
2. SillyTavern DOMPurify 对 6 条正则 HTML 插值模板（含 `#6/#8/#10/#13` 的 `<input type="checkbox">` 与 `<style>`）是否原样放行及防注入实际边界；
3. `04_xbw_phone.js` 覆写 `HOST.fetch` 后与其他 SillyTavern 扩展（如 SPreset、酒馆助手）并存与热重载时的兼容性；
4. 14 条正则在编辑楼层、Swipe 切页、历史深度边界（`minDepth=1`、`minDepth=2`）下的真实渲染结果与长对话滚动性能。
