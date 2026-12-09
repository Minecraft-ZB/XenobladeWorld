# NEXT · 唯一续接与交接指针

- **更新日期**：2026-12-09
- **项目目标**：维护并迭代《异度之刃》全系列七作 SillyTavern MVU+Zod 角色卡源码工程（`g:/AntiGravity/SillyTavern/xenoblade-world`，公开仓库 `https://github.com/Minecraft-ZB/XenobladeWorld`），交付可无损构建且经真机验证的高稳定度 `.png` 角色卡。
- **当前所处阶段**：
  - Git 基线为 `main` 分支 `1aa2b31`（`v0.14.0`，与 `origin/main` 同步）；本次将 **`v0.14.1 → v0.17.1`** 全部 `124` 个已跟踪改动文件提交并推送至 `origin/main`（单分支、无未跟踪文件、无独立 worktree）。
  - 当前已打包成品：`dist/XenobladeWorld-v0.17.1.png`（`15.11 MiB` / `15,844,869` 字节，沿用 `700×1024` 封面 `src/cover.png`，SHA-256 `222e98d14dfa9bfc414bf91df16e419515234ea621183da7d8925399e42e55a8`）。
  - 已在本机仓库外搭好常驻独立测试酒馆 `g:/AntiGravity/SillyTavern/st-test-env`（端口 `8123`，`SillyTavern 1.19.1 'release' (82b64a4)` + `JS-Slash-Runner v4.13.0` + `ST-Prompt-Template v1.17.10.1` + `咩咩预设 - ver 6.1.2` + `咩咩破限独立版 - ver 6.1.2` + Custom OpenAI `<本机自配 OpenAI 兼容中转，详见 st-test-env>` 正文 `gemini-4-argon-low` / 小手机 `gemini-3.8-flash-low`；密钥仅隔离保存在该测试目录本地 `secrets.json` 与浏览器 `localStorage`，严禁写入 `xenoblade-world` 仓库；若重启会话后该服务已停，执行 `cd g:\AntiGravity\SillyTavern\st-test-env; node server.js` 即可秒启）。

---

## 一、本轮已完成的关键改动与涉及文件路径（`v0.14.1 → v0.17.1`）

### 修改文件总清单（共 `124` 个已跟踪文件，全部已在主工作区）
- **版本与工程配置（5）**：[manifest.json](manifest.json)、[package.json](package.json)、[src/card.meta.json](src/card.meta.json)、[README.md](README.md)、[NEXT.md](NEXT.md)
- **核心内置脚本（4）**：
  - [src/scripts/01-XBW_Opening.js](src/scripts/01-XBW_Opening.js)：`BUILD = '0.17.1'`；统一初始 `信用点` / `起源碎片: 10` / 纯不动产 `资产: {}`；开局自动按世界书 `starterLoadout` 装载登场角色初始装备与背包。
  - [src/scripts/02-XBW_Console.js](src/scripts/02-XBW_Console.js)：`revision = 'v0.17.1-r2-live-verified-20261208'`；状态栏动态注入第 6 页签 **`🎒 背包`**（双栏主从检视器 + 紧凑 `1+3` 币种胶囊 + 实时搜索/类型筛选/标星/穿戴切换/右侧详情含 `穿戴位置`）；补齐窄屏下 `.xbw-inv-shell`/`.xbw-inv-body-host`/`.xbw-inv-subfilters`/`.xbw-inv-split`/`.xbw-inv-search` 轨道约束与安全折行（零横向溢出且桌面双栏无回归）；新增 `parseWorldbookStarterLoadout()`、`hasAnyItemContent()` 与一次性自动水合（`初始装备已载入: true`，即使 LLM 建档已填非零金钱也照常补载装备且不覆盖已有资金、清空后不复生）；头像 `images.weserv.nl` Lanczos3 降采样抗锯齿；**梯度 1 全 7 作核心角色美术补齐（45 位角色 / 90 张 `https://img.ghuaoi.cc.cd/i/<code>.png` 图床外链，覆盖 63 个精确角色 ID 含 15/15 可扮演主角、25/25 专属事件女主与 XB2 真/灭/阿祖尔达，兼做 XB1/XB3 梅里亚与 XB2/XB3 尼娅跨时代拆分并完整保留原 10 位 Wikia 通道）**；**状态栏冷启动容器保护与布局自愈（`clearStatusFieldCollection()` + `hasCorruptedStatusStructure()`，零触碰 SHA-256 锁定段）**；**多楼层状态栏按 `mesid` 独立快照修复（`resolveStatusStateForRoot()` / `historicalRootUiState` UI 隔离 + 历史楼层只读保护 + `MESSAGE_SWIPED`/`EDITED`/`DELETED` 刷新联动，零触碰 SHA-256 锁定段）**；补齐 `work`/`workId` 与统一转账事务桥。
  - [src/scripts/03-Zod.js](src/scripts/03-Zod.js)：新增 `资金值`、`硬通货Schema`（`诺彭金币`/`以太结晶`/`起源碎片`）、`不动产资产条目`（仅 `住房`/`店铺`/`载具`）、巴别塔原生字段（`数量`/`位置`/`描述`/`品质`/`类型`/`标签`/`效果`）及防重生标记 `初始装备已载入`。
  - [src/scripts/04-XBW_Phone.js](src/scripts/04-XBW_Phone.js)：`BUILD = '0.17.1'`、`DEFAULT_PRESET_SCHEMA_REV = 4`；QQ 扁平无框中框列表 + `50px` 圆形高清头像 + 非换行水平按钮；移动端 `visualViewport` 全屏与双端分存悬浮球；三通道多端云同步；深度提示词预设工作室 + 读取酒馆预设列表 + `SPreset` 工具解包桥 + 请求侧残留占位工具隔离器 `sanitizePhoneGenerateRequestBody()`（剔除主预设泄露的 `mie_reply({ think })` 并关 `show_thoughts`）；`looksLikeThirdPersonPlan()` 拦截与防泄漏硬闸；设置页 `.xbw-p-scroll.scrollTop` 像素级保持、长折叠按钮 `.xbw-p-icon-btn.is-wrap` 安全折行与 `.xbw-p-btn.is-secondary` 深浅双主题高对比样式；四币种双向聊天转账托管（`2×2` 币种与快捷金额网格防截断、窄屏单行输入框占位符、确认/拒收退还同步写入 `pendingStorySync` 与撤回/删除清理联动、自动触发第一人称 `<sms>` 回信）；起源碎片同调抽卡与 MVU 实时互通；小手机 ↔ 正文双向联动全链路修复（无 `<summary>` 自动保底入队与手动「同步」保玩家原话、两阶段 Swipe 安全核销、优先读取 `stat?.身份?.姓名` 杜绝假联系人、剥离思考/规划块与代码示例、ST 1.19.1 `DOMPurify` 回填水合 `.xbw-inline-sms-card`、同楼层 `<xbw_call>` 与自动来信互斥、`mainlineInlineEnabled` 同步、以及 `installMainlineObserver()` 原地覆写防自激监听 + `180ms/700ms` 延时水合兜底）。
- **系统世界书规则（3）**：[0002_mvu_update变量更新规则.md](src/worldbook/system/0002_mvu_update变量更新规则.md)、[0004_InitVar请勿打开.md](src/worldbook/system/0004_InitVar请勿打开.md)、[0008_mvu_plot小手机与抽卡同步.md](src/worldbook/system/0008_mvu_plot小手机与抽卡同步.md)
- **全 7 作原著角色详细档案（110）**：`src/worldbook/{xb1,xb2,xb3,xbx,torna,fc,fr}/char-pro/*.md`（全部 110/110 写入无剧透的巴别塔 YAML 格式 `### 初始装备与背包` 区块）。
- **测试与护栏工具（2）**：[tools/test-phone-and-gacha.mjs](tools/test-phone-and-gacha.mjs)（扩充至 **33 项**回归测试）、[tools/validate.mjs](tools/validate.mjs)

### 已验证 vs. 未验证边界
- **离线自动化验证（最新产物全部通过）**：
  - `audit-rolecard-security.mjs --fail-on medium src/scripts/04-XBW_Phone.js`：`high: 0, medium: 0, low: 0`（零 `innerHTML` / 动态执行）；`src/scripts/02-XBW_Console.js` 维持基线 `0/3/0`（0 新增危险写法）。
  - `npm run validate -- --check-dist`：**32 / 32 通过**（4 条锁定红线 SHA-256 零变动，`proCount=110, coreFieldIssues=0`，`srcVsJsonDiffs=0, jsonVsPngDiffs=0`）。
  - `node tools/test-phone-and-gacha.mjs`：**33 / 33 通过**（覆盖第 31 项转账退还与窄屏布局、第 32 项双向联动与 DOMPurify/Swipe 安全、第 33 项流式原地覆写 `MutationObserver` 与 `180ms` 延时兜底回归测试）。
  - `npm run roundtrip`：最新产物 `dist/XenobladeWorld-v0.17.1.png`（`15,844,869` 字节，SHA-256 `222e98d14dfa9bfc414bf91df16e419515234ea621183da7d8925399e42e55a8`）实测通过，双沙盒回环 **`0` 差异**（`pngVsJsonDiffCount=0, reextractDiffCount=0`）。
  - 仓库 API Key 全量检索：**0 命中**（仓库零密钥）。
- **真实 SillyTavern 1.19.1 实机已验证（`http://127.0.0.1:8123/`，累计多轮删旧世界书重导实机复测零 `Console error` / `Pageerror`）**：
  - **严格重导流程（先删旧世界书再导入新 `.png` 并重建 615 条目世界书 + F5 刷新）**：已在新包 `15,740,597` 字节（双向联动）与最新包 `15,752,205` 字节（免刷新实时水合）两轮连续确认 `XBW_Phone`（最新 `537,051` 字符）与 `615` 条目世界书在真实浏览器生效。
  - **既有存档初始装备与状态栏（桌面 `1280×850`）**：第 2 回合既有存档中**尼娅**（`白虎双环刃`/`古拉轻甲战斗服`/`古拉烤鱼便当`/`应急回复药瓶`/`水以太晶尘`，保留 `1,350 信用点`）、**真**（5 件）、**灭**（4 件）、**巴纳**（5 件）、**阿祖尔达**（3 件）全部自动补载并持久化 `初始装备已载入: true`，右侧详情面板正常显示 `穿戴位置: 主武器` 与效果词条；复测后尼娅 5 子类型下 `.xbw-inv-split` 保持 `206.797px 263.188px` 左右双栏零塌陷。
  - **手机窄屏实机复测（`390×844`，`isMobile/hasTouch`）**：
    * 悬浮球位于安全区（`(332, 135)`）且可独立拖拽并经「连接 → 重置悬浮球位置」归位；小手机全屏贴合、5 Tab 底栏与聊天输入区正常。
    * 状态栏 `🎒 背包`（尼娅 5 子类型）：`.xbw-status-pane`（`276/276`）、`.xbw-inv-shell`（`254/254`）、`.xbw-inv-subfilters`（两行自然换行）、`.xbw-inv-split`（单列 `232px`）、`.xbw-inv-detail` 与 `[卸下]` 全部零向右溢出。
    * 小手机「连接」页：两枚长折叠按钮（`.is-wrap`）安全换行零溢出；「导出全部对话为标准 `<xbw_log>`」（`.xbw-p-btn.is-secondary`）在深色/浅色双主题均高对比清晰可读；`scrollTop` 在开关切换时像素级保持。
    * 小手机转账面板与聊天输入框：四币种与快捷金额（含 `1000 信用点`）均为 `2×2` 网格单行全称零截断、无词内折行（桌面 `400px` 抽屉同样零截断）；聊天输入框单行占位符完整无裁切。
  - **小手机 LLM 协议与转账全链路（桌面 `1280×850`）**：
    * `custom_api`（`gemini-3.8-flash-low` + 载入 `咩咩破限独立版`）与 `preset_main` 均零第三人称规划泄漏，正常输出第一人称 `<sms>` 气泡与表情包。
    * 玩家 → 角色：自动收款（`50 信用点`）、手动「确认对方收款」（`100 信用点`）与手动点击「对方拒收/退还」（`200 信用点`，全额退还玩家且卡片置灰防重）均通过，且退还后即时触发真实 LLM 第一人称 `<sms>` 回信并将 `【以太汇款】...对方已拒收退还...` 写入 `pendingStorySync`（含 `storySyncIds` 清理联动）。
    * 角色 → 玩家 `<transfer/>`：自然对话引导 2 轮因贴合第 1 章剧情角色婉拒掏钱；随后通过真实解析入口（`requestPrivateReply` → `parseAiSmsItems`）可控复现转账卡片，实测点击「✓ 确认收款」（`250 信用点`）与「退还」（`180 信用点`，双方资金零变动）均完成结算防重、触发真实 LLM 第一人称 `<sms>` 回信并写入 `pendingStorySync`（含 `【以太汇款】...玩家已婉拒退还，双方资金未变动...`）。
  - **小手机 ↔ 正文双向联动与免刷新实时水合（桌面 `1280×850` 两轮实机复测）**：
    * **小手机 → 正文保底入队 & Swipe 两阶段安全核销**：私聊无 `<summary>` 时自动触发 `buildAutoTurnStorySummary()` 生成摘要入队，手动点「同步」保留玩家「翡翠星尘」暗号原话；T1 实机抓包确认 `0008` 成功注入且同层 `.swipe_right` 重 roll 仍保留待同步队列与出站包（`consumed: false`），发下一回合 T2 后即时核销且 T2 出站包不重复注入。
    * **正文 → 小手机入库、真名识别 & DOMPurify 回填**：真实 T2 同时含 `<think>`/`<lore_search>`/`<story_driver>` 与 5 条 `<xbw_msg>` 时完整剥离思考/示例块、将玩家真名「徐空」归入右侧用户消息（通讯录仅 `["XB2-CHAR-NIA-001"]`，无假联系人「徐空」）；可控 `MESSAGE_RECEIVED` 实测验证合并双气泡 `.xbw-inline-sms-card`、「回信 ▸」直达私聊、`<xbw_call>` 拉起副模型发信且同楼层跳过 `autoTriggerFromStory`（共 `1` 次副模型请求），以及设置页开关关闭保留原文/重开恢复卡片。
    * **流式收尾原地覆写免刷新实时水合（最新包 `15,752,205` 字节复测通过）**：不发 `MESSAGE_UPDATED`、不刷新页面直接清空并原地覆写 T2 `.mes_text` 为 8 段裸文本 `<p>`，`350ms` 内自动水合出 `4` 张 `.xbw-inline-sms-card` 且 `950ms / 1850ms` 持续稳定 `4 → 4 → 4`（零重复渲染/自激循环）；新楼层触发 `MESSAGE_RECEIVED` 后延迟 `100ms` 原地覆写 `<p>` 同样免刷新稳定渲染 `1` 张合并气泡卡。
    * **轻微排版边界（刻意保留护栏）**：独立空行分段下裸文本可完整隐藏仅留内联卡；若 `<xbw_msg>` 紧贴前文叙事在同一 `<p>` 内且含 `「...」` 被 Markdown 拆成 `<q>` 节点，为保护前段叙事不误隐藏，该混排行会同时保留原段文本与内联卡。
  - **梯度 1 全 7 作核心角色美术补齐（0 Anlas · 自托管图床）**：基于 NAI 工作台原版「二游立绘画风」按状态栏已有资源标尺（完整全身暗底站姿 `832×1216` + 放大面部锁骨裁切头像 `1024×1024`）批产并全量肉眼品控 **45 位角色 / 90 张图**，统一托管至 PictureManager 隔离库 `XenobladeWorld 角色美术`（`lib_ff81e9d0fdca`，永久外链 `https://img.ghuaoi.cc.cd/i/<code>.png`），写入 `02-XBW_Console.js` 覆盖 **63 个精确角色 ID**（含 100% 可扮演主角 15/15、100% 专属事件女主 25/25、XB2 首章真/灭/阿祖尔达，以及 XB1/XB3 梅里亚、XB2/XB3 尼娅跨时代拆分，保留原 10 位 Wikia 及 `weserv.nl` 通道兼容）。
  - **状态栏冷启动容器误擦除修复（`02-XBW_Console.js`）**：收敛 `resetStatusRoot` / `!character` 分支至 `clearStatusFieldCollection()` 并新增 `hasCorruptedStatusStructure()` 布局自愈，根治全新浏览器空 `localStorage` 冷启动下状态栏 `portraitStage` / `avatarFrame` / `playerContent` / `statusContent` 被清空黑屏的问题（零触碰 SHA-256 锁定段）。
  - **实机验证记录（`v0.17.1-r5`，`15,804,237` 字节）**：先删旧世界书 `XenobladeWorld` 后重导新 `.png` 并重建 615 条目世界书，空 `localStorage` 冷启动下状态栏真/灭/阿祖尔达/尼娅立绘与头像、「隐藏界面」全屏立绘及小手机全 7 作通讯录（49/49 `200 image/png`）与视觉图库（6/6 `200 OK`）全部通过，`brokenImages=0`、`Console error=0`、`Pageerror=0`。
  - **多楼层状态栏按 `mesid` 独立快照修复与实机复测（`v0.17.1-r6`，`15,844,869` 字节）**：在 `02-XBW_Console.js` 新增 `resolveStatusStateForRoot()`、`historicalRootUiState` UI 隔离、历史楼层只读保护及 `MESSAGE_SWIPED`/`EDITED`/`DELETED` 刷新联动（零触碰 SHA-256 锁定段）；先删旧世界书 `XenobladeWorld` 后重导新 `.png` 并重建 615 条目世界书，在空 `localStorage` 冷启动下于 `sync-qa-r2-1280x850` 实测确认尼娅 Floor #4/#6/#8（`10:20`/`12:10`/`21:30`）与阿祖尔达 Floor #2/#4 各自独立显示当回合心里话、时间与地点，Floor #4 切换角色/页签零污染 Floor #8/#12，历史楼层点击标星/穿戴弹出 `只读快照` 提示且零 MVU 写入，`brokenImages=0`、`Console error=0`、`Pageerror=0`。
- **尚未实机验证的边界**：
  1. 剩余次要配角/反派（约 52 位）与 22 位抽卡稀有异刃（梯度 2/扩展）按需后续补图；
  2. 角色在纯自然对话下自发吐出 `<transfer/>` 与主模型在无特定诱导下自发吐出 `<xbw_call/>` 的低概率实机触发（均已走真实解析/触发链路可控验毕）；
  3. 玩家本人亲自试玩确认 **`driver-accepted`**（自动化与本地测试环境不能替代用户最终验收）。

---

## 二、本轮已定死的方案、偏好与硬红线（严禁触碰）

1. **4 条 SHA-256 锁定红线（一字节都不要改）**：
   - 历史基线原卡 `../XenobladeWorld-v0.60.png`（`06d5da86…b9d52e`）
   - MVU 单源加载脚本 [src/scripts/00-MVU.js](src/scripts/00-MVU.js)（`16e4dc80…25bf87b`，严禁改为多源）
   - 状态栏正则模板 [src/regex/01-status-ui.html](src/regex/01-status-ui.html)（`c94f795c…619a81`）
   - [src/scripts/02-XBW_Console.js](src/scripts/02-XBW_Console.js) 中从 `function playerStatusPaneMarkup()` 到 `function characterVisualFor(` 的状态栏锁定段（`91351627…60a486`）
2. **安全与前端红线**：
   - [src/scripts/04-XBW_Phone.js](src/scripts/04-XBW_Phone.js) 严禁 `.innerHTML =` / `.outerHTML =` / `document.write(` / `eval(` / `new Function(`，必须保持安全审计 `0/0/0`。
   - 严禁把任何 API Key 写入 `xenoblade-world` 仓库、`chatMetadata`、MVU 变量、交接文档或导出角色卡。
3. **本轮定死的产品与设计方案（勿推翻重来）**：
   - **经济体系**：全 7 作统一基础货币 **`信用点`** + 仅保留 **3 种**通用可交易硬通货（**`诺彭金币`** / **`以太结晶`** / **`起源碎片`**）；严禁用“核心水晶”称呼外部抽卡/交易货币（防与异刃躯体核心水晶歧义）；同调抽卡统一消耗 **`起源碎片`**（标准 `1` / 精粹 `3` / 史诗 `5`）并与状态栏同源。
   - **资产边界**：`资产` 栏位**严格只存长期不动产（`住房` / `店铺` / `载具`）**及主角收支账本，不混入普通道具/消耗品。
   - **视觉风格**：状态栏暂维持当前暗黑黑曜石视觉风格，未获明确指示前不改整体换肤。
   - **初始装备格式**：原著角色初始装备按《巴别塔 v4.3.4》YAML 格式保存在各角色 `[Pro]` 世界书的 `### 初始装备与背包` 区块中，运行时一次性水合后置 `初始装备已载入: true`，绝不复生。
   - **Git 与发布规范**：未经用户明确授权不执行 `git commit` / `git push` / GitHub Release；GitHub Releases **只上传 `.png` 文件，绝不上传 `.json`**；`dist/` 与 `../XenobladeWorld-v0.60.png` 保持 `.gitignore` 排除。
   - **沟通偏好**：`TW_GUIDANCE_LEVEL=熟练`，全程大白话，先给结论/影响再给依据与下一步。

---

## 三、已知坑点与待拍板事项

- **已踩过并已加护栏的 2 个高危真机坑（后续改代码务必防回退）**：
  1. **主预设残留全局工具坑**：`咩咩预设 - ver 6.1.2` 的 `SPreset` 会向酒馆全局 `ToolManager` 注册仅含 `think` 参数的占位工具 `mie_reply`；任何经 `TavernHelper.generateRaw` 发出的小手机请求都会被酒馆顺带塞进这枚工具，导致模型把推理文本填进 `mie_reply.think` 而不吐 `<sms>`。现已由 `PHONE_NO_TOOLS_MARKER` + `sanitizePhoneGenerateRequestBody()` 在请求侧彻底隔离，**切勿移除该请求净化桥**。
  2. **非零金钱屏蔽初始装备水合坑**：正文 LLM 初次建档原著角色时会自填非零 `金钱` 与空 `背包`；判断初始装备水合必须仅看 `hasAnyItemContent(record)`（不能看 `金钱 > 0`），且合并时保留已有非零金钱。
  3. **校验护栏细节**：[src/scripts/02-XBW_Console.js](src/scripts/02-XBW_Console.js) 中 `normalizeInventoryEntryRow` 保留了 `if (item && typeof item === 'object' && !Array.isArray(item))` 字符串检查；各 `char-pro/*.md` 中的 `### 初始装备与背包` 必须位于 `### 能力与武器` 之后、`### 阶段差异表` 之前，才能保证 `validate.mjs` 32/32 全绿。
  4. **本地酒馆更新角色卡必须先删旧世界书再导入**：在酒馆更新/重导角色卡前，**必须先删除当前绑定的旧世界书（如 `XenobladeWorld`）再导入新版 `.png` 并重建世界书**，然后 F5 刷新；绝不允许不删旧世界书直接覆盖更新，避免旧世界书残留。
- **待用户拍板的问题**：
  1. 手机窄屏、转账边界、「小手机 ↔ 正文双向联动 + 流式收尾免刷新水合」、`v0.17.1-r5` 梯度 1 核心角色美术（45 角色 / 90 图）与状态栏冷启动修复、以及 `v0.17.1-r6` 多楼层按 `mesid` 独立快照修复均已完成删旧世界书重导真机复测；请玩家本人试玩确认 **`driver-accepted`** 后，授权执行最终 `git commit` 与 `v0.17.1` 仅 `.png` GitHub Release。

---

## 四、下一阶段具体任务与 `/swarm` 并行拆解建议

> 手机窄屏（`390×844`）、转账边界、小手机 ↔ 正文双向联动/流式水合、`v0.17.1-r5` 角色美术/冷启动修复及 `v0.17.1-r6` 多楼层状态栏独立快照复测均已全绿；后续仅剩最终核验、可选梯度 2 补图与发布门控：

1. **任务 A `[已完成]` — 手机窄屏、转账边界、双向联动、梯度 1 角色美术、冷启动修复与多楼层独立快照实机复测**：
   - 已修复并经多轮删旧世界书重导真机复测通过：状态栏 `🎒 背包` 窄屏防溢出、连接页 `.is-wrap`/`.xbw-p-btn.is-secondary`、转账面板 `2×2` 网格、拒收/退还 `pendingStorySync` 联动、双向联动 6 项修复 + 流式收尾原地覆写免刷新实时水合、梯度 1 核心角色美术补齐（45 角色 / 90 图）、状态栏冷启动容器保护与布局自愈、以及多楼层状态栏按 `mesid` 独立快照与只读隔离。
2. **任务 B `[可并行 · 独立文案/数据精修（若用户需要）]` — 经济/初始装备或视觉细化**：
   - 如用户后续要微调部分角色初始装备/不动产、或启动状态栏浅色/米纸风视觉重构（需先确认不触碰 2 条状态栏 HTML 锁定红线），可由独立前端/世界书队员分目录施工（`src/worldbook/` 与 `src/scripts/04-XBW_Phone.js` 互不冲突）。
3. **任务 C `[串行门控 · 需用户授权]` — 最终全套回归与 `v0.17.1` Git 提交/发布**：
   - 必须等用户亲自试玩确认 `driver-accepted` 并明确授权后，再串行执行：`npm run build` → `npm run validate -- --check-dist` → `npm run roundtrip` → `node tools/test-phone-and-gacha.mjs` → `audit-rolecard-security.mjs` → `git commit` + `git push` + 创建仅含 `.png` 的 GitHub Release。

---

## 历史版本详录（供追溯参考）

### v0.17.1-r6 · 多楼层状态栏按 `mesid` 独立快照与历史楼层只读隔离修复（2026-12-09）

1. **按楼层 `mesid` 独立解析 MVU 快照（[02-XBW_Console.js](src/scripts/02-XBW_Console.js)）**：
   - 根因定位：原 `renderStatusBars()` 全程仅读取最新一条 `findMvuData()?.data?.stat_data` 并配合全局 `lastKnownStatusState()` 覆盖渲染所有楼层状态栏（含滚屏懒加载重绘），导致历史上每层楼显示相同的心里话/时间/地点。
   - 修复：新增 `statusRootFloorIndex()`、`findLatestMvuFloorIndex()`、`resolveStatusFloorSnapshot()`、`buildLatestStatusContext()`、`resolveStatusStateForRoot()` 与多楼层 `characterModelsCache`；最新有效楼层（`data-xbw-historical="false"`）保持原 `liveState` + 缓存合并与自动水合；历史楼层（`floorIdx < latestMvuFloorIdx`，`data-xbw-historical="true"`）直读 `readHostMessageMvu(messages[floorIdx])` 对应 `swipe_id` 快照（缺快照则向 `floorIdx - 1` 倒找），绝不与最新全局状态合并，同时在懒加载跳过条件补齐 `xbwHistorical` 与 `xbwFloorSwipe` 判定。
2. **历史楼层 UI 隔离、只读保护与事件联动（[02-XBW_Console.js](src/scripts/02-XBW_Console.js)）**：
   - 渲染历史楼层时完全屏蔽 `rememberStatusState()`、`rememberStatusView()`、`maybeScheduleProfileAutoHeal()`、`maybeNotifyChapterExitReady()`；新增 `historicalRootUiState`（`WeakMap`）与 `latestRootUiStateAdapter` 隔离页签、角色、背包筛选/搜索与视觉切换状态。
   - 历史楼层对会写 MVU 的按钮（`☆ 标星`、`穿戴/卸下`、兽形情欲开关、`打开剧情控制台推进下一章`）附加 `.is-readonly`/`aria-disabled` 并在点击时拦截弹出 `历史楼层状态栏为只读快照，请在最新楼层操作`；监听 `MESSAGE_SWIPED`、`MESSAGE_EDITED`、`MESSAGE_DELETED`，按 `mesId` 定向重绘历史楼层新 `swipe_id` 或升降级最新楼层，零触碰 SHA-256 锁定段。
3. **离线门禁与多楼层实机复测全绿（`15,844,869` B / SHA-256 `222e98d14dfa9bfc414bf91df16e419515234ea621183da7d8925399e42e55a8`）**：
   - 先删旧世界书 `XenobladeWorld` 后重导新 `.png` 并重建 615 条目世界书，空 `localStorage` 冷启动下于 `sync-qa-r2-1280x850` 实测尼娅 Floor #4/#6/#8 与阿祖尔达 Floor #2/#4 均各自独立呈现当回合心里话/时间/地点，Floor #4 跨楼层交互零串扰，历史楼层只读拦截零写入，`brokenImages=0`、`Console error=0`、`Pageerror=0`。

### v0.17.1-r5 · 梯度 1 全 7 作核心角色美术补齐（45 角色 / 90 图）与状态栏冷启动容器保护修复（2026-12-09）

1. **梯度 1 全 7 作核心角色美术补齐（[02-XBW_Console.js](src/scripts/02-XBW_Console.js)）**：
   - 基于 NAI 工作台原版「二游立绘画风」，严格对齐状态栏已有资源标尺（完整全身暗底站姿立绘 `832×1216` + 放大面部锁骨裁切头像 `1024×1024`）批产并全量肉眼品控 **45 位角色 / 90 张图**，托管于 PictureManager 隔离图库 `XenobladeWorld 角色美术`（`lib_ff81e9d0fdca`，永久外链 `https://img.ghuaoi.cc.cd/i/<code>.png`）。
   - 在 `CHARACTER_VISUAL_ASSETS` 中写入覆盖 **63 个精确角色 ID**（含 15/15 可扮演主角、25/25 专属事件女主、XB2 首章真/灭/阿祖尔达及 85 条别名兜底），完成 `MELIA_VISUAL_ASSETS` / `MELIA_XB3_VISUAL_ASSETS` 与 `NIA_VISUAL_ASSETS` / `NIA_XB3_VISUAL_ASSETS` 等 5 组跨时代隔离拆分，同时保留原 10 位角色 Wikia 与 `images.weserv.nl` 降采样通道。
2. **状态栏冷启动 `[data-field]` 容器误擦除修复与布局自愈（[02-XBW_Console.js](src/scripts/02-XBW_Console.js)）**：
   - 收敛 `resetStatusRoot()`、`renderStatusPlayer(!character)` 与 `renderStatusCharacter(!character)` 至共享助手 `clearStatusFieldCollection()`：严格保护结构容器（`portraitStage`、`bgStage`、`bgScrim`、`avatarFrame`、`playerContent`、`statusContent`、`visualSwitches`、`thoughtSection`、`combatSection` 及任何含子元素/嵌套节点的 `[data-field]`）不执行 `.textContent = ''`；保留 `<img>` 节点仅安全隐藏清 `src`；动态列表改用 `replaceChildren()` 并清理缓存签名防串话；跳过 `uiToggleLabel` 保持按钮文案。
   - 新增 `hasCorruptedStatusStructure()` 与 `ensureCustomVisualStatusNodes()` 空壳 `bgStage` 修复：即使 `alreadyHydrated === true` 若核心容器或图片槽缺失仍自动重建恢复，零触碰 SHA-256 锁定段。
3. **跨端实机复测全绿（`15,804,237` B / SHA-256 `3902229eedaee4e48197f678d37b887c598b1733cf88336c38ed4fcea3f2a1d2`）**：
   - 先删旧世界书 `XenobladeWorld` 再重导新 `.png` 并重建 615 条目世界书，在全新空 `localStorage` 冷启动下完成状态栏真/灭/阿祖尔达/尼娅立绘头像、「隐藏界面」全屏立绘以及小手机全 7 作通讯录 49/49（`200 image/png`）与视觉图库 6/6（`200 OK`）真机复测，`brokenImages=0`、`Console error=0`、`Pageerror=0`。

### v0.17.1-r4 · 小手机 ↔ 正文双向联动 6 项修复与流式收尾免刷新实时水合（2026-12-08）

1. **小手机 → 正文自动保底入队、手动同步保原话与 Swipe 两阶段核销（[04-XBW_Phone.js](src/scripts/04-XBW_Phone.js)）**：
   - `requestPrivateReply` / `requestGroupReplies` 重试提示词补齐 `<summary>`；若副模型未返回 `<summary>` 且开启 `autoSyncChatToStory`，由 `buildAutoTurnStorySummary()` + `queueTurnStorySummary()` 自动提炼精简摘要入队并绑定 `storySyncIds`；顶栏「同步」改用 `buildManualSyncDigest()` 覆盖最近 8 条消息并确保包含最新玩家发言及后续角色回复。
   - `settleInjectedPhoneSyncOnStoryReply()` 改为两阶段核销：`MESSAGE_RECEIVED` 仅打 `injectedAtFloor` 不消费；同层 Swipe/Regenerate 时 `0008` EJS 仍完整注入；下回合发送非 swipe/regenerate 消息时由 `commitInjectedPhoneSyncOnNextTurn()` 标记 `consumed: true` 并清理对应 `pendingAwakenings`；`MESSAGE_DELETED` 删楼由 `reboundDeletedFloorSyncItems()` 回弹待注入。
2. **正文 → 小手机真名识别、思考/示例剥离、DOMPurify 回填 & `<xbw_call>` 互斥（[04-XBW_Phone.js](src/scripts/04-XBW_Phone.js)）**：
   - `getPlayerDisplayName()` / `isPlayerAliasName()` / `resolveMainlineTarget()` 等统一优先读 `stat?.身份?.姓名`（兼顾 `stat?.玩家?.姓名` 兜底）与 `rec?.显示名 || rec?.姓名`，避免把玩家真名建为假联系人。
   - `stripMainlineNonNarrativeBlocks()` 在 `parseMainlinePhoneTags()` 前剥离成对或未闭合 `<think>`/`<lore_search>`/`<story_driver>`/`<update>`/`<updatevariable>` 与围栏/行内代码，并由 `isPlaceholderMainlineMsg()` 过滤模板占位示例。
   - `hydrateMessageElement()` + `hydratePurifiedMessagesInMes()` 绕开 ST 1.19.1 `DOMPurify` 剥标签行为，回填渲染 `.xbw-inline-sms-card`（零 `innerHTML`）并保持玩家气泡方向/混合段落叙事完整；`reconcileMainlineMessages()` 遇 `<xbw_call>` 推进 `lastStoryFloorTriggered` 与 `autoTriggerFromStory` 互斥，且 `apiSettings.inlineStoryCards` 与 `phoneState.mainlineInlineEnabled` 双向同步（关闭时不隐藏原文）。
3. **流式收尾原地覆写免刷新实时水合（[04-XBW_Phone.js](src/scripts/04-XBW_Phone.js) + [test-phone-and-gacha.mjs](tools/test-phone-and-gacha.mjs)）**：
   - `hydrateMainlineCards()` 新增 `isHydratingMainline` 重入锁并在 `finally` 调用 `activeMainlineObserver?.takeRecords?.()`；`installMainlineObserver()` 扩展监听已有 `.mes_text` 内部子节点增删及 `characterData`（过滤自身 `.xbw-inline-sms-card` / `.xbw-log-shell` / `.xbw-purify-slot` / `.xbw-purify-span` 节点，防无限自激循环），并在 `MESSAGE_RECEIVED` / `GENERATION_ENDED` 后挂载 `180ms` / `700ms` 单次延时 `schedulePostGenHydrateFallbacks()` 兜底（于 `CHAT_CHANGED` 与 `destroy()` 清理）。
   - `tools/test-phone-and-gacha.mjs` 新增第 32、33 项回归测试，33/33 全数通过。

### v0.17.1-r3 · 手机窄屏（390×844）与转账边界真机补测专项修复（2026-12-08）

1. **状态栏「🎒 背包」多子类型窄屏防溢出（[02-XBW_Console.js](src/scripts/02-XBW_Console.js)）**：
   - 为 `.xbw-status-pane` / `.xbw-status-list` / `.xbw-inv-shell` / `.xbw-inv-body-host` 等单列 Grid 容器补齐 `grid-template-columns: minmax(0, 1fr); min-width: 0; max-width: 100%; box-sizing: border-box;`，`.xbw-inv-search` 补齐 `width: 100%; min-width: 0; box-sizing: border-box;`。
   - `@media (max-width:720px)` 下 `.xbw-inv-split` 改为 `minmax(0, 1fr)`、`.xbw-inv-subfilters` 改为 `flex-wrap: wrap`，消除尼娅等 5 子类型角色下顶栏币种胶囊、列表 `×N` 与详情 `[卸下]` 向右裁切；`1280×850` 桌面双栏保持零回归。
2. **小手机「连接」页长折叠按钮换行 & 导出按钮高对比度样式（[04-XBW_Phone.js](src/scripts/04-XBW_Phone.js)）**：
   - 新增 `.xbw-p-icon-btn.is-wrap`（安全换行占满卡片宽度）并挂载于「展开编辑有序提示词块」与「展开高级请求扩展」按钮，`.xbw-p-card` 补齐 `min-width: 0; max-width: 100%; box-sizing: border-box;`，同时保留顶部短图标按钮 `white-space: nowrap`。
   - 在 `PHONE_CSS` 中按现有主题 CSS 变量补齐 `.xbw-p-btn` 与 `.xbw-p-btn.is-secondary`（含 `:hover` 及 `[data-theme="light"]`），解决「导出全部对话为标准 `<xbw_log>`」白底浅字几乎不可读的问题。
3. **小手机转账面板 `2×2` 排版、输入框占位符 & 拒收退还 `pendingStorySync` 联动（[04-XBW_Phone.js](src/scripts/04-XBW_Phone.js) + [test-phone-and-gacha.mjs](tools/test-phone-and-gacha.mjs)）**：
   - `.xbw-p-tx-cur-row` 与 `.xbw-p-tx-quick-row` 改为 `2×2` 网格（`repeat(2, minmax(0, 1fr))`），`.xbw-p-tx-quick-btn` 补 `white-space: nowrap`，消除四币种截断与 `1000 信用点` 词内折行。
   - `textarea.xbw-p-input` 精简为单行占位符并添加 `::placeholder` 省略保护（完整快捷键提示保留在 `title`），解决 390px 下占位符换行微裁。
   - `settleChatTransfer()` 在「玩家发款被拒收/退还」与「角色发款被玩家婉拒/退还」两条分支均补齐 `queueStorySyncItem('以太汇款', ...)`（同步关联 `storySyncIds` / `txsys.storySyncId` 供 `recallLastUserTurn` 与 `batchDeleteThreadMessages` 清理，且未结算撤回/删除仍静默退还不入队），并在 `tools/test-phone-and-gacha.mjs` 新增第 31 项回归测试覆盖。

### v0.17.1 · 实机反馈 4 项专项修复与全角色初始装备库（2026-12-08）

1. **全 110 位原著角色巴别塔格式「初始装备与背包」入世界书 + 开局/空包存档自动载入（`src/worldbook/{xb1,xb2,xb3,xbx,torna,fc,fr}/char-pro/*.md` + [03-Zod.js](src/scripts/03-Zod.js) + [01-XBW_Opening.js](src/scripts/01-XBW_Opening.js) + [02-XBW_Console.js](src/scripts/02-XBW_Console.js)）**：
   - 参照《巴别塔 v4.3.4》结构化变量格式，为全 7 部作品 **110 / 110 位原著角色**的 `[Pro]` 世界书条目写入无剧透的 `### 初始装备与背包` YAML 区块（含 `金钱`、`硬通货`、`装备`、`背包`、`素材` 与不动产 `资产`，每件装备/道具完整携带 `品质`/`类型`/`位置`/`数量`/`标签`/`效果`/`描述`）。以尼娅为例，开局即携带 `680 信用点`、`2 诺彭金币 / 6 以太结晶 / 1 起源碎片`、`白虎双环刃`（`主武器`）、`古拉轻甲战斗服`（`护甲`）、`古拉烤鱼便当 ×2`、`应急回复药瓶 ×3` 与 `水以太晶尘 ×4`。
   - [03-Zod.js](src/scripts/03-Zod.js) 补齐 `数量`/`位置`/`描述` 原生字段与防重生标记 `初始装备已载入`；[01-XBW_Opening.js](src/scripts/01-XBW_Opening.js) 开局即从角色档案自动装配初始背包装备与资金；[02-XBW_Console.js](src/scripts/02-XBW_Console.js) 新增 `parseWorldbookStarterLoadout` 解析器、状态栏右侧详情面板 `穿戴位置` 展示，以及对旧空包存档的一次性自动水合（载入后置 `初始装备已载入: true`，后续交易清空绝不重复刷新）。
2. **根治小手机仍出现第三人称规划泄漏（[04-XBW_Phone.js](src/scripts/04-XBW_Phone.js)）**：
   - 默认内置预设升至 **`schemaRev = 4`**：修正末尾消息角色为 `user`（去除原末尾游离 `system` 块），并将主动发信任务词改为直接第一人称指令（`你现在就是「尼娅」本人…`）。
   - 加固 SPreset 工具调用解包桥（`installPhoneToolCallUnwrapBridge`）：在 `preset_main` 的 `user_input` 与 `injects` 双向注入 `[XBW_PHONE_REQ]` 并扩展 5 种请求特征匹配；提取工具参数时忽略 `think`/`thought`/`reasoning` 等思考字段；当模型只调用 SPreset 同步工具 `context` 而漏调 `reply_output` 时输出 `<xbw_tool_context_only/>` 标记并立即自动切回纯净 `raw_main` 重试。
   - 升级 `looksLikeThirdPersonPlan()` 精准拦截实机截图同款句式（`第一章刚开始，地点在…尼娅此时…以尼娅…的口吻打招呼发短信` 及斜杠并列替身词），并加装最终气泡防泄漏硬闸——即便重试仍只吐出第三人称构思也直接拦截并弹提示，不再污染聊天记录。
3. **修复小手机设置页每切换一个开关就滚回顶部（[04-XBW_Phone.js](src/scripts/04-XBW_Phone.js)）**：
   - 在 `renderPhone()` 中按当前视图键（`currentPhoneViewKey()`）记忆并恢复 `.xbw-p-scroll.scrollTop`（辅以滚动事件实时记录与重绘帧回填），在「连接」设置页等非聊天页切换任意开关、主题或下拉项时停留在原位不动。
4. **补齐转账确认与拒收后的角色消息回复联动（[04-XBW_Phone.js](src/scripts/04-XBW_Phone.js)）**：
   - 手动点击转账卡片上的 `确认对方收款` / `对方拒收/退还` / `✓ 确认收款` / `退还` 按钮结算时，传入 `triggerAiReply: true`，立刻唤起对应角色结合金额与备注发回第一人称 `<sms>` 确认或拒收吐槽气泡（不再只有一条冷冰冰的灰色系统提示）。
   - AI 主动通过 `{{accept_transfer}}` / `{{refund_transfer}}` 结算转账时，若模型只返回标记而漏写 `<sms>` 台词，立即触发补句重试与非静默兜底，确保收款或拒收必有角色文字回应。

## 此前已完成（v0.17.0 · 1+3 精简经济体系 + 双栏主从背包装备/不动产 UI + 小手机四币种与起源碎片抽卡）

1. **全 7 作统一「1 + 3」可交易货币与纯不动产资产数据结构（[03-Zod.js](src/scripts/03-Zod.js) + [0004_InitVar请勿打开.md](src/worldbook/system/0004_InitVar请勿打开.md) + [0002_mvu_update变量更新规则.md](src/worldbook/system/0002_mvu_update变量更新规则.md) + [0008_mvu_plot小手机与抽卡同步.md](src/worldbook/system/0008_mvu_plot小手机与抽卡同步.md) + [01-XBW_Opening.js](src/scripts/01-XBW_Opening.js)）**：
   - **基础货币全 7 作统一为 `信用点`**（存 `/持有/金钱` 及 `/角色状态/<id>/金钱`，告别不同作品 `G`/`信用点` 来回切换）。
   - **3 种通用可交易硬通货**（存 `/持有/硬通货` 及 `/角色状态/<id>/硬通货`）：
     1. **`诺彭金币`**：高阶交易 / 稀缺素材兑换 / 史诗与传说图纸及饰品；
     2. **`以太结晶`**：武器 / 核心晶片 / 宝珠锻造、高级修缮与机偶设施供能；
     3. **`起源碎片`**（初始 `10` 枚，与角色躯体「核心水晶」彻底脱钩零歧义）：顶级神兵锻造 + **统一驱动小手机同调抽卡**（标准 `1` / 精粹 `3` / 史诗 `5` 枚）。
   - **严格纯不动产 `资产`（`/持有/资产` & `/角色状态/<id>/资产`）**：仅存放长期不动产（**`住房`**、**`店铺`**、**`载具`**），普通消耗品与材料留在背包/素材中；扩展 `持有条目` 可选高阶字段（`品质`/`类型`/`标签`/`估值`/`效果`/`已装备`/`标星`），100% 向后兼容旧存档。
2. **状态栏「双栏主从检视器」背包装备与不动产资产 UI（[02-XBW_Console.js](src/scripts/02-XBW_Console.js)，保持当前暗黑黑曜石视觉风格，零改动锁定红线 HTML）**：
   - 移除原先占满整宽的金色大钱袋横幅，改为参考图同款**单行顶栏**：左侧二级切换 **`[🎒 背包 N]` · `[🛡️ 装备 N]` · `[🏛️ 资产 N]`**，右侧紧贴紧凑 1+3 币种胶囊（`🪙 信用点` · `🟡 诺彭金` · `⚡ 以太晶` · `💠 起源片`，非玩家角色末尾带紧凑 `💸 转账` 按钮）。
   - 下方配有**全宽圆角实时搜索栏**（按名称 / 类型 / 标签即时筛选且保持输入焦点）+ **水平下划线细分类型筛选条** + **左列表右详情双栏主从布局**：左侧展示 6 档品质色点、名称/类型、标签胶囊与 `×N` 数量；右侧粘性详情面板展示品质、类型、数量、参考估值、来源/所在地、标签、描述、效果词条，并支持 **`☆/★ 标星`** 与 **`穿戴/卸下`** 一键切换写入 MVU；主角的 `收支账本` 收纳在主角 `🏛️ 资产` 页底部。
3. **小手机四币种聊天转账 + 起源碎片同调抽卡互通（[04-XBW_Phone.js](src/scripts/04-XBW_Phone.js)，零 `innerHTML` / 安全扫描 0/0/0）**：
   - **四币种双向聊天转账**：转账面板新增 **`🪙 信用点` / `🟡 诺彭金币` / `⚡ 以太结晶` / `💠 起源碎片`** 4 枚币种切换按钮，动态展示双方该币种实时余额并自动切换快捷金额（信用点 `50/100/500/1000`；硬通货 `1/2/5/10` 或 `1/3/5/10`）；支持角色通过 `<transfer currency="..." amount="..." note="..."/>` 主动发任意币种，撤回/删除未收款消息自动原币种退还。
   - **起源碎片统一驱动抽卡**：同调页实时显示与状态栏互通的 `💠 持有起源碎片：N 枚`，标准/精粹/史诗三档分别消耗 `1 / 3 / 5` 枚起源碎片并即时同步扣减 MVU `/持有/硬通货/起源碎片`，右上角 `+ 测试补给` 同步补发 `+15 起源碎片` 与四系心相增幅器。

## 此前已完成（v0.16.0 · 全角色状态栏背包/资金栏位 + 小手机聊天栏双向转账）

1. **全角色背包分类与专属金钱数据结构（[03-Zod.js](src/scripts/03-Zod.js) + [0004_InitVar请勿打开.md](src/worldbook/system/0004_InitVar请勿打开.md) + [0002_mvu_update变量更新规则.md](src/worldbook/system/0002_mvu_update变量更新规则.md) + [01-XBW_Opening.js](src/scripts/01-XBW_Opening.js)）**：
   - 玩家 `/持有` 新增 `金钱`（默认 `1500`，整数限幅 `0..999,999,999`）、`装备` 分类与 `收支账本`（滚动保留最近 10 条），向后兼容旧存档 `武器`/`道具`/`素材` 字段并同步镜像至 `/角色状态/__player__/金钱`。
   - 每位 NPC `/角色状态/<id>` 新增专属 `金钱`（整数）与 `背包: { 装备, 背包, 素材 }` 结构；旧存档 `携带物品` 自动按关键词分类并去重，不破坏任何旧存档。
   - 按《异度之刃》原作自动匹配货币单位：《异度之刃 X》为 **`信用点`**，其余 6 作品为 **`G`**；在 `0002_mvu_update` 与 `0008_mvu_plot` 中写入「终端已结算防重复扣款/加钱」红线规则。
2. **状态栏全角色背包页签与资金面板（[02-XBW_Console.js](src/scripts/02-XBW_Console.js)，零改动锁定红线 HTML）**：
   - 在不触碰 `src/regex/01-status-ui.html` 与 `02-XBW_Console.js` 锁定模板块的前提下，运行时动态注入底部第 6 页签 **`🎒 背包`**（自动同步 `--xbw-status-tab-count: 6`）与独立背包视图，可一键切换查看 **主角与所有同行/已结识角色** 的实时资金余额、物品总数、分类筛选（`全部 / 装备 / 背包 / 素材`）及主角收支账本。
   - 同步升级「主角」页的 `资金与背包` 与「状态」页每个角色的 `资金与背包`，并在非玩家角色的资金栏右侧提供 **`💸 小手机转账`** 快捷入口直达私聊转账面板。
   - 暴露统一读写与事务接口 `getCurrencyUnit` / `formatCurrencyAmount` / `getCharacterMoney` / `adjustCharacterMoney` / `transferMoneyBetweenCharacters`。
3. **小手机聊天栏双向转账（[04-XBW_Phone.js](src/scripts/04-XBW_Phone.js)，零 `innerHTML` / 安全扫描 0/0/0）**：
   - 聊天输入框左侧 **`+`** 面板新增 **`💸 转账`**（支持私聊与群聊指定收款人），打开后实时展示**我的可用余额**与**对方当前余额**、快捷金额按钮（`50` / `100` / `500` / `1000`）、自定义金额与备注。
   - **安全托管防卡钱模型**：
     * **玩家 → 角色**：发款时校验余额不足即拦截；校验通过后立即从玩家托管扣款并发出橙色转账卡片，同时提示角色按人设回复 `{{accept_transfer}}`（自动结算入对方余额并写账本/同步主线）或 `{{refund_transfer}}`（全额退还玩家）；卡片本身也提供手动「确认对方收款 / 撤回退还」兜底，且撤回/删除未收款消息自动退还托管款。
     * **角色 → 玩家**：支持角色主动通过 `<transfer amount="数值" note="备注"/>` 发出分红/还钱卡片，玩家点击卡片 **`✓ 确认收款`** 自动原子转移余额并置灰为「已收款」，或点 **`退还`** 婉拒。

## 此前已完成（v0.15.2 · SPreset 工具调用解包根治聊天异常 + QQ 扁平排版去框中框 + 4h-xhigh 模拟调优）

1. **彻底查明并根治“回复总是两句第三人称总结”的底层机制（[04-XBW_Phone.js](src/scripts/04-XBW_Phone.js)）**：
   - **已证实根因**：酒馆破限预设启用了 **SPreset 单工具输出框架（`reply_output`）**，模型在调用 `reply_output({ content: "<sms>...</sms>" })` 前会先在 `message.content` 里吐出 2 句无标签构思；而 `TavernHelper.generate` / `generateRaw` 会直接丢弃 `tool_calls`，且预设自带的 `bbi-toolcall-unwrap.js` 只拦截柏宝绘/柏宝书特征，导致真正的多气泡回复全部丢失、只剩两句构思显示在聊天气泡里。
   - **根治方案**：
     * 新增仅针对 `[XBW_PHONE_REQ]` 标记请求生效的 **SPreset 工具调用解包桥（`installPhoneToolCallUnwrapBridge`）**，100% 放行主聊天与第三方插件，支持 OpenAI / Gemini / Claude 的 JSON 与 SSE 流式响应，将 `reply_output` / `mie_reply` 参数正文包裹进 `<xbw_tool_out>` 后由 `stripThinkingAndMeta()` 优先提取并自动丢弃工具前导废话；同步修复 `extractOpenAiResponseText()` 优先提取 `tool_calls`。
     * `preset_main` 模式在 `user_input` 最末行钉死 `<sms>` 格式锁（压制 SPreset `setLastMessage` 焦点偏移），显式暂停主卡 `0000_mvu_update` 与 `0008_mvu_plot` 规则，禁用 `prefill_sms` 误套壳；自动重试时安全回落 `raw_main`。
     * `importPromptPresetJson()` 导入含 SPreset 的酒馆预设时，自动去重重复 marker、修正 `chatHistory` 角色为 `user`、清理 `<run_tool_replacement>`/`catgodml`/`<|sep|>`/`<|merge|>` 与禁用 SPreset 专属占位块，并独立补齐缺失的 `<sms>` / 贴图 / 思考锁宏（同时保护末尾 `assistant` 预填位置）。
2. **由 `gemini-4-hydrogen-xhigh`（`chat-sim`）完成 2 轮飞讯模拟实演与预设 v3 调优**：
   - 修复 `resolveCharacterProfile` 字段拼写 Bug（`knownInfo` → `knownInformation?.行为与气质` 并去重拼接），使尼娅与焰等角色拿到真实的日常性格与口吻，不再误用沉重设定句。
   - 默认预设升至 `schemaRev = 3`：去掉易诱发照抄与越界的具名剧透例句，消除“微信/QQ”用词自相矛盾，修复群聊 `isGroup: true` 错把群名当单个人格的问题并补齐群聊防第三人称自动重试；增强 `looksLikeThirdPersonPlan()` 精准截停多种第三人称规划变体且 0 误杀真实口语。
3. **对照 QQ 全面扁平化「消息」与「通讯录」UI（去框中框、放大圆形头像、修按钮竖排挤压）**：
   - 彻底移除消息列表与通讯录（「发现已结识角色」「已添加联系人」「按世界书添加联系人」）的嵌套圆角外框（`框中框`），改为贴边通栏 QQ/飞讯扁平列表（`.xbw-p-scroll.is-flush` + `.xbw-p-list-item` / `.xbw-p-flat-row` + 左侧缩进细分割线）。
   - 列表头像升级为与 QQ 一致的 **`50×50px` 圆形高清头像**（去外边框压缩；聊天气泡 `44px`、对话顶栏 `40px`），未读红点直接停靠头像右上角。
   - 根治「已添加联系人」按钮被竖排挤成 `发\n消\n息`：列表行仅展示 `formatShortContactSubtitle()` 单行截断简介，右侧操作区锁定 `flex-shrink: 0; flex-wrap: nowrap; white-space: nowrap` 的水平紧凑按钮（`发消息` + `编辑`），完整简介与头像/备注编辑收纳进点击 `编辑` 后展开的内联抽屉中。

## 此前已完成（v0.15.1 · 头像放大与抗锯齿 + 酒馆预设直连 + 仿飞讯真实聊天重构）

1. **头像放大至微信/QQ 比例 + 状态栏/小手机双端抗锯齿修复（[02-XBW_Console.js](src/scripts/02-XBW_Console.js) + [04-XBW_Phone.js](src/scripts/04-XBW_Phone.js)）**：
   - 小手机头像升至微信/QQ 标准比例：消息与通讯录列表 `48×48px`（圆角 `11px`）、聊天气泡与正文内联卡 `42×42px`（圆角 `10px`，较原先 `32px` 面积增大 72%）、对话顶栏 `38×38px`、大卡片 `60×60px`。
   - 根治锯齿：`setStatusImage`（状态栏头像）与 `buildAvatarImageCandidates`（小手机头像）对 Wikia 高清原图优先通过 `images.weserv.nl` 服务端 Lanczos3 平滑降采样为 `256×256` 高清 WebP（`&w=256&h=256&fit=cover&a=top&we&output=webp&q=92`，失败自动回退原图，不压缩立绘与大图灯箱），同时补全本地上传 Canvas `imageSmoothingQuality = 'high'` 与 CSS `object-position: center top` + GPU 平滑合成。
2. **直接读取酒馆完整预设列表 + 一键直用 / 载入编辑器**：
   - `getAvailablePresets()` 扩展为多源探测（`TavernHelper.getPresetNames` + SillyTavern 原生 `getPresetManager('openai').getAllPresets()` + `getPresetManager()` + `chatCompletionSettings.preset_names`），且在「连接」页**始终可见**（不限于 `preset_main` 模式）。
   - 新增 `readHostSillyTavernPreset()`，选中任意酒馆预设后既可一键「直接用此酒馆预设回复」，也可一键「载入到小手机编辑器」直接读取其真实提示词块与参数。
3. **仿 `wuwa-release` 重构真实聊天预设 + 第三人称计划泄漏自动重发兜底**：
   - 将默认内置预设升级为 v2 架构（自动平滑升级旧默认预设，不覆盖用户自定义预设）：引入 `<perspective_limited>` 反全知视角、`<RULE_XBW_Chat_Logic>` 真实聊天交互法则（对话延续性不冷场、分寸节奏、线上反差缓冲、突发消息反应流、5 档聊天模式 + 真实《异度之刃》短句多气泡示范、单条 10 字左右、标点随意、表情包克制规范）以及 4 档思考输出协议（`直出短消息` / `强制 <sms> 预填` / `构思 + ### 正文 分隔` / `DeepSeek 推理适配`）。
   - `stripThinkingAndMeta()` 新增 `### 正文` / `【正文】` 切分；新增 `looksLikeThirdPersonPlan()` 检测并在模型漏写 `<sms>` 直接吐出第三人称人物分析（如“尼娅与徐空已熟识……催促徐空……”）时自动触发 1 次强制 `<sms>` 预填重发，彻底杜绝设定分析掉进聊天气泡。

## 此前已完成（v0.15.0 · 多端云同步 + 深度提示词预设架构 + CoT 泄漏根治）

1. **多端云同步（电脑 / 手机自动同步，不入卡、不入聊天存档）**：
   - 新增三通道时间戳合并引擎（SillyTavern 服务端 `extensionSettings` + 酒馆助手 `global` 全局变量 + 本机 `localStorage`），自动同步：API 模式与多套副 API 方案、小手机深度提示词预设库、外观与悬浮球开关、以及自定义表情包（桌面/手机悬浮球屏幕坐标各自独立不冲突；单局聊天记录/通讯录/群聊/抽卡本就随酒馆 `chatMetadata` 自动同步）。
   - 提供「多端云同步」开关、独立的「同步时包含 API Key」开关与「立即双端同步」按钮；API Key 严禁写入 `chatMetadata`、MVU 变量或导出角色卡。
2. **尼娅回复变成第三人称思考分析（CoT 泄漏）根治**：
   - 升级 `stripThinkingAndMeta()`：完整剥离成对 `<think>/<thinking>/<thought>/<reasoning>/<analysis>/<cot>/<scratchpad>/<reflection>` 标签、孤立闭合标签（`... </thought>`）与截断未闭合思考块，同时拉高默认 `max_tokens` 至 `2048` 避免思考模型未写到正文即截断；
   - 默认提示词与 `preset_main` 融合模式均补强「第一人称短消息隔离格式锁」，并新增「查看最近一次原始返回」诊断窗方便一键定位模型原始回包。
3. **小手机深度提示词预设工作室（对齐酒馆 Chat Completion 预设深度）**：
   - 支持多套小手机预设切换、复制、改名、删除，以及 **JSON 导出 / 导入（同时兼容原生格式与 SillyTavern 酒馆 Chat Completion 预设 JSON）**；
   - 每套预设支持完整的**有序多段提示词块编辑器**（`system`/`user`/`assistant` 角色、单块启停、上下排序、增删、动态宏 `{{user}}`/`{{char}}`/`{{char_profile}}`/`{{world_context}}`/`{{sticker_hint}}`/`{{format_rules}}`/`{{chat_history}}`/`{{task_prompt}}`/`{{style_prompt}}`、助手开头预填 Prefill 自动回拼）；
   - 支持每套预设独立配置 `temperature` / `top_p` / `max_tokens` / `frequency_penalty` / `presence_penalty`、多轮消息数组开关、思考链剥离开关、**标准 OpenAI `tool_calls` / `function_call` 自动解包**，以及高级折叠区 `tools` / `tool_choice` / `extra_body` JSON 原样透传（严格经 `JSON.parse` 校验、零 `eval`）。

## 此前已完成（v0.14.1 · 实机反馈 3 项专项修复与手机端适配）

1. **通讯录「角色名后空方框 `[]`」根治（[04-XBW_Phone.js](src/scripts/04-XBW_Phone.js) + [02-XBW_Console.js](src/scripts/02-XBW_Console.js)）**：
   - 原因：`02-XBW_Console.js` 的 `buildCharacterProfileCache()` 未在角色档案对象上挂 `work` 字段，而 `04-XBW_Phone.js` 写死 `${p.name} [${safeText(p.work).toUpperCase()}]`，导致所有世界书角色渲染成 `焰 []`、`尼娅 []` 且作品筛选失效。
   - 修复：在 `02-XBW_Console.js` 补全 `work`/`workId`，并在 `04-XBW_Phone.js` 新增 `inferWorkIdFromProfile()`（从 `work`/`workId`/`id` 前缀兜底识别）与中文短标，显示为 `焰 · 异度2`（无作品归属则不拼符号），同时恢复「按作品筛选」与作品主题头像。
2. **自定义副 API 交互升级（「连接」页）**：
   - 将 **API Key** 调到 **模型名** 之前（支持一键显示/隐藏，仍仅存本机 `localStorage` 且在 `getApiSettings()` 脱敏）。
   - 新增 **「拉取模型列表」**（优先调用酒馆助手 `getModelList` 走后端免跨域，回退直连 `GET /models` 支持 OpenAI/Claude/Gemini 格式，拉取后可下拉选择或继续手填）。
   - 新增 **多预设方案管理**（最多 30 套，支持切换、保存为新方案、覆盖更新当前方案、删除方案，全部仅存本机 `localStorage` 且脱敏）。
3. **手机端悬浮球与终端全屏 `visualViewport` 适配**：
   - `HOST` 优先定位 `window.top`（兼容多层 iframe）；新增 `getViewportMetrics()` 统一读取 `HOST.visualViewport`（`offsetLeft`/`offsetTop`/`width`/`height`）并监听 `resize` / `orientationchange` / `visualViewport.resize` / `visualViewport.scroll`。
   - **终端全屏锁齐可视屏**：`#xbw-phone-overlay` 显式写入 `top`/`left`/`width`/`height` 与 `.is-compact` 样式（断点扩展至 `<= 768px` 及触屏设备，顶栏由 `<header>` 改为 `<div>` 隔离酒馆全局 CSS，补齐刘海屏 `safe-area-inset-top/bottom`），避免移动端只露出下半部分或右侧「关闭」被裁切。
   - **手机端悬浮球必现与防跑偏**：桌面/手机分存拖拽坐标（`ballPosDesktop` / `ballPosMobile`），取消可能掉出可视区的 `right`/`bottom` 定位，改用 `visualViewport` 显式像素钳位（手机端默认置于右上安全区 `46px`、避开顶栏与底部输入框），支持触摸拖动防背景滚动、启动延迟补齐与「连接」页一键「重置悬浮球位置」。

1. **多气泡短句 AI 协议与富媒体卡片（[04-XBW_Phone.js](src/scripts/04-XBW_Phone.js)）**：
   - 升级 `requestPrivateReply` 与 `requestGroupReplies` 提示词及解析器 `parseAiSmsItems`，支持 `<sms>`（含 `[引用:#N]`）、`<emoji>[sticker:...]</emoji>`、`<photo place="...">...</photo>`、`<location>...</location>` 与 `{{poke}}`，并完美兼容弱模型纯文本回退与群聊 JSON/XML 双格式。
   - **纯安全 DOM / SVG 富媒体**：纯表情包消息去气泡框放大至 `104px`；`[照片·地点: 描述]` 渲染为基于 FNV-1a 哈希与 10 套异度主题调色板的径向光晕毛玻璃照片卡；`[位置: 地名]` 渲染为矢量位置卡；消息支持 `#seqId` 引用条点击跳转高亮。
   - **双击头像戳一戳 + 动态居中时间胶囊**：沿用 `xenoblade-world` 原生 `YYYY-MM-DD HH:mm` 历法，按跨天/间隔阈值插入可点击切换相对与完整时间的时间胶囊。
2. **微信式输入体验、日夜双主题与可选悬浮球**：
   - 自适应 `<textarea>`（`Enter` 发送、`Shift+Enter` 换行）、左侧 `+` 扩展面板（照片/位置/表情/戳一戳）、**「攒发」** 批量上下文合并回复、**「撤回重编辑」**、**「多选批量删除」**（联动清理未消费 `pendingStorySync`），群聊空输入切换 **「随机接话 🎲」** 及 `@成员名` 优先唤醒。
   - 新增日夜双主题（以太黑曜石 / 飞讯清爽浅色）、单聊/群聊二级页自动隐藏底部 5 Tab 栏、可拖拽悬浮球（未读红点与侧边来信提示气泡，可在「连接」页开关）。
3. **正文双向内联卡片（`<xbw_msg>` / `<xbw_call>`）与 `<xbw_log>` 折叠卡片**：
   - 更新 [0008_mvu_plot小手机与抽卡同步.md](src/worldbook/system/0008_mvu_plot小手机与抽卡同步.md)：保留空闲严格 0 字符（`""`）前提下，当存在联系人或群聊时注入 `<xbw_msg>` / `<xbw_call>` 正文联动协议。
   - 纯 DOM `MutationObserver` + TreeWalker（严格零 `innerHTML`）将正文 `<xbw_msg>` 水合为可合并相邻气泡的 `.xbw-inline-sms-card`（带**「回信 ▸」**直达按钮），隐藏 `<xbw_call>` 并托管 `MESSAGE_SWIPED` / `MESSAGE_EDITED` / `MESSAGE_DELETED` 幽灵消息对账；支持标准 `formatXbwLog()` / `parseXbwLog()` 导出导入与默认折叠的 `.xbw-log-shell` 终端卡。
4. **完整保留原有核心功能与离线验证**：
   - 100% 保留 22 位稀有异刃核心水晶同调抽卡、24+ 枚矢量表情包、7 部作品论坛与 `canCharacterUseForum` 隔离。
   - `npm run validate -- --check-dist` **32/32 全绿**（4 条锁定红线哈希零变动）；`npm run roundtrip` **0 差异**；`node tools/test-phone-and-gacha.mjs` **12/12 全部通过**。
