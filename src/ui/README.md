# XenobladeWorld 嵌入式界面索引（`src/ui/`）

> **基线来源**：`baseline/XenobladeWorld-v0.23.2 (2).png`（经 `.sandbox/raw-decoded/ccv3.raw.json` 100% 原样无损拆解，未改动任何 HTML/CSS/JS 字节）。
> **定位说明**：本文件是全卡所有前端界面入口的地图索引，涵盖开场白挂载点、7 个独立拆出的正则 HTML 美化模板，以及 3 个内置单文件 SPA 级酒馆助手脚本的内部页面/弹窗/样式/静态数据精确行号与体积占比。

---

## 一、界面架构总览（先看结论）

这张角色卡的前端界面分为**三层**，总计 **2,592,286 字节（约 2.47 MiB）**（不含 91 B 的 MVU 加载器与 32.6 KB 的 Zod Schema）：

1. **开局挂载壳（`first_mes`）**：仅 517 字节，在 0 楼正文里放一个占位容器 `#xbw-opening-mount` 和状态栏占位符 `<StatusPlaceHolderImpl/>`，实际交互界面由 `01_xbw_opening.js` 启动后直接接管并渲染到宿主页面。
2. **楼层内嵌正则模板（`src/ui/regex/*.html`，共 7 个文件，36,764 字节）**：由 SillyTavern 正则引擎在楼层渲染（`markdownOnly`）阶段把自定义标签替换为 HTML；其中除状态栏外，其余 6 个均为**纯 CSS 交互**（`<details>` 或隐藏 `checkbox + 兄弟选择器`），不依赖额外 JS。
3. **宿主顶层 SPA 脚本（`01_xbw_opening.js`、`02_xbw_console.js`、`04_xbw_phone.js`，合计 2,556,372 字节）**：三个脚本全部采用**零 `innerHTML` 的纯 DOM API 构建方式**，并突破酒馆助手的脚本 iframe，直接把样式表（`<style>`）和全屏弹窗/悬浮窗挂到宿主顶层文档（`window.parent.document` / `window.top.document`）。

---

## 二、开局白挂载入口（`first_mes`）

- **源文件**：`src/card/first_mes.html`（由 `w-worldbook-lore` 拆出；原样保留 CRLF `\r\n`，共 517 字节 / 7 行）
- **核心挂载节点**：
  - `#xbw-opening-shell`：开局外壳容器。送给 AI 时由正则 #5（`对AI隐藏开局界面`）整块剥离；对话超过 2 层后由正则 #9（`[清理]远楼层开场面板自净`）在前端隐藏清理。
  - `.xbw-fallback`：当宿主未安装或未启用酒馆助手时显示的静态兜底提示条（提示可用 `/xbw-plot-console` 或 `/xbw-worldbook-console`）。
  - `#xbw-opening-mount[data-xbw-opening="1"]`：`01_xbw_opening.js` 的 `mountOpening()` 真正挂载开局大厅的锚点，挂载成功后替换为 `#xbw-opening-root`。
  - `<StatusPlaceHolderImpl/>`：触发正则 #1 渲染状态栏壳体（`01_status_bar.html`），并由 `02_xbw_console.js` 补液填充真实 MVU 状态数据。

---

## 三、7 个正则内嵌 HTML/CSS 模板（`src/ui/regex/`）

以下 7 个文件均对应 `src/regex/manifest.json` 中使用 `replaceStringFile` 引用的条目，内容为原卡 `replaceString` 的精确 UTF-8 字节（均为纯 LF `\n`，末尾无多余换行）：

| 原索引 | 文件路径（相对于 `src/`） | 原正则名 | 字节数 | 行数 | 匹配标签 | 界面结构与交互方式 | 是否依赖 JS 接管 |
|---:|---|---|---:|---:|---|---|---|
| 1 | `ui/regex/01_status_bar.html` | `状态栏界面` | 18,022 B | 254 L | `<StatusPlaceHolderImpl/>` | v3 四分区状态栏外壳（`.xbw-status-root`，含立绘舞台、顶部地点/时间/快捷按钮、主角/角色/背包/剧情 4 个 Tab、角色区“状态/牵绊/资料” 3 子 Tab、选项胶囊） | **强依赖**：无内联 `<style>`，全部样式与数据填充/按钮事件由 `02_xbw_console.js` 注入与补液 |
| 3 | `ui/regex/03_var_updating.html` | `变量更新中美化` | 2,755 B | 110 L | 未闭合 `<UpdateVariable>` / `<update>` | 流式生成中的深色折叠卡片（`.loading-details` + `.shimmer-effect` 流光条），内联 `<style>`（L64-L110） | 否（纯 HTML `<details>` + CSS 动画） |
| 4 | `ui/regex/04_var_updated.html` | `变量更新美化` | 2,174 B | 86 L | 已闭合 `<UpdateVariable>` / `<update>` | 生成完成后的深色折叠卡片（`.thinking-description`，`data-close`/`data-open` 伪元素切换提示），内联 `<style>`（L40-L86） | 否（纯 HTML `<details>` + CSS） |
| 6 | `ui/regex/06_whisper_vision.html` | `[演出]伴侣私语与蒙纳多微章` | 5,531 B | 44 L | `<aegis_whisper>` / `<monado_vision>` | 右对齐 22px 发光徽章（翡翠核心水晶 / 蒙纳多红蓝圆环），点击隐藏 checkbox（`.xbw-whisper-cb`）展开私语/预知气泡，内联 `<style>`（L13-L44） | 否（纯 CSS checkbox 切换） |
| 8 | `ui/regex/08_bounty_ribbon.html` | `[演出]诺彭商会委托达成勋带` | 2,382 B | 26 L | `<xbw_bounty_done>` | 金色左边框委托完成横幅（`.xbw-bounty-ribbon`，星章 + 标题 + 编号 + `DONE` 印章），内联 `<style>`（L12-L26） | 仅视觉独立；正文标签同步结算由 `04_xbw_phone.js` 监听处理 |
| 10 | `ui/regex/10_cg_card.html` | `[插图]纯CSS可折叠内嵌CG图卡` | 2,852 B | 35 L | `<xbw_cg>` | 默认展开的可折叠插画卡片（`.xbw-cg-card`，使用 CSS Grid `0fr`/`1fr` 平滑收放），内联 `<style>`（L14-L35） | 否（纯 CSS checkbox 切换） |
| 13 | `ui/regex/13_quick_options.html` | `[演出]快捷行动选项默认折叠胶囊` | 3,048 B | 35 L | `<xbw_options>` / `<selection>` | 默认折叠的紫色行动选项胶囊（`.xbw-qopt-wrap`），点开看原文预览，提示点击底部「快捷选项」选用，内联 `<style>`（L14-L35） | 视觉独立；真正的「快捷选项」抽屉由 `02_xbw_console.js` 提供 |

---

## 四、3 个内置 SPA 级脚本的内部 UI 与静态数据索引

### 4.1 开局大厅：`src/scripts/01_xbw_opening.js`

- **总规模**：`348,511` 字节（`297,497` 字符 / `6,324` 行）
- **样式注入**：向宿主 `DOC.head` 注入 `<style id="xbw-opening-style">`（273 条选择器，100% 作用域隔离在 `#xbw-opening-root` 下）
- **挂载位置**：将 0 楼中的 `#xbw-opening-mount` 替换为 `#xbw-opening-root`，通过 `HOST.__XBW_OPENING__` 暴露全局控制接口。

| 模块区块 | 精确行号段 | 行数 | 字节数 | 体积占比 | 包含的界面元素 / 静态数据块 |
|---|---|---:|---:|---:|---|
| 常量与开局图床配置 | `L1-L41` | 41 | 1,898 B | 0.54% | 挂载 ID、localStorage 键名、`XBW_UI_ASSETS`（17 张 WebP 背景/横幅/作品徽章） |
| 客串角色静态注册表 | `L42-L747` | 706 | 37,312 B | 10.71% | `DEFAULT_GUEST_REGISTRY`（跨作品/客串角色头像、立绘、基础设定） |
| 7 作世界观配置与好感表 | `L748-L990` | 243 | 19,097 B | 5.48% | `WORKS`（L748-L851，8,994 B）、`AFFECTION_STAGES`（L854-L867，4,197 B）与路径规范化 |
| **开局大厅完整 CSS** | `L991-L1196` | 206 | 35,648 B | **10.23%** | `OPENING_CSS`（移动端/桌面端响应式布局、作品卡片、角色选卡样式） |
| 兜底状态与可选原著主角表 | `L1197-L1884` | 688 | 55,008 B | **15.78%** | `createFallbackStatData()`、`PLAYABLE_PROTAGONISTS`（L1287-L1884，52,222 B，14.98%） |
| MVU 宿主桥接与依赖探测 | `L1885-L2161` | 277 | 11,336 B | 3.25% | `captureMvuTarget()`、`installMvuHostBridge()`（L2098-L2147） |
| **开局大厅外壳与基础表单** | `L2162-L2904` | 743 | 28,876 B | 8.29% | `ensureStyles()`、SVG 兜底徽章、`buildOpeningShell()`（L2262）、`addWorkGallery()`（L2352 作品画廊轮播）、档案存取（`addProfileActions` L2779）、身份流（`addIdentityFlow` L2809）、基础/出身表单（L2855-L2904） |
| **同行伙伴与客串选卡面板** | `L2905-L4119` | 1,215 | 55,291 B | **15.86%** | `NATIVE_COMPANION_FALLBACKS`（L2905-L2952，3,430 B）、`addCompanionHubSection()`（L3089-L4119，46,253 B，含多形态/原作同行/客串角色可视化选择器与好感微调） |
| 开局场景表单与协议拼装 | `L4120-L4747` | 628 | 33,001 B | 9.47% | `addOpeningFields()`（L4120）、详细角色上限滑块（L4172）、动态行（`makeDynamicRow` L4195）、`[XBW_OPENING]` 文本生成与解析器（L4284-L4747） |
| 状态写入、客串世界书与锁定 | `L4748-L5803` | 1,056 | 47,550 B | 13.64% | `applyOpeningState()`（L4748）、`applyOpeningGuestWorldbook()`（L5075）、`lockOpeningMessage()`（L5207）、主角预设回填与表单双向同步 |
| **挂载入口、依赖面板与启动** | `L5804-L6324` | 521 | 23,484 B | 6.74% | `updateDependencyPanel()`（L5661 依赖自检条）、`mountOpening()`（L5804-L6139，15,889 B）、`refreshDependencies()`（L6162）、`boot()`（L6257） |

---

### 4.2 剧情/世界书/视觉控制台与状态栏引擎：`src/scripts/02_xbw_console.js`

- **总规模**：`1,012,817` 字节（`955,745` 字符 / `18,940` 行）
- **样式注入**：向宿主 `DOC.head` 注入 `<style id="xbw-console-style">`（1,977 条选择器，同时负责楼层内 `.xbw-status-root` 状态栏样式 + 所有弹窗/浮窗/灯箱样式）
- **触发入口**：
  - 酒馆助手按钮（3 个）：`剧情控制台`、`世界书控制`、`快捷选项`
  - 斜杠命令（4 个）：`/xbw-plot-console`、`/xbw-worldbook-console`、`/xbw-visuals`、`/xbw-options`
  - 状态栏内置按钮：`自定义图`（打开视觉图库控制台）、`终端`（拉起 `XBW_Phone`）、`⚡ 选项`（打开快捷选项抽屉）、地点/时间/好感旁 `✎`（原地微编辑气泡）、`?`（帮助气泡）、点击头像/立绘（全屏图片灯箱）
  - 宿主顶层挂载 DOM ID：`#xbw-console-overlay`（主弹窗）、`#xbw-statusbar-float`（可拖拽悬浮状态条 HUD）、`#xbw-wb-float-monitor`（世界书激活监视浮窗）、`#xbw-image-lightbox`（全屏图片灯箱）、`#xbw-micro-edit-popover`（原地微编辑弹窗）、`#xbw-help-popover`（帮助说明气泡）。

| 模块区块 | 精确行号段 | 行数 | 字节数 | 体积占比 | 包含的界面元素 / 静态数据块 |
|---|---|---:|---:|---:|---|
| 顶部常量、UI 资源与焰/光/灭图库 | `L1-L175` | 175 | 7,449 B | 0.74% | 媒体代理/回退主机配置、`XBW_UI_ASSETS`、`WORK_THEME_TOKENS`、`PYRA_VISUAL_ASSETS` 等 |
| 客串注册表与多形态角色组 | `L176-L890` | 715 | 38,625 B | 3.81% | `GUEST_REGISTRY`（L176-L751，31,941 B）、`MULTI_FORM_GROUPS`（L766-L890，5,957 B） |
| 全作角色立绘/头像与稀有异刃图库 | `L891-L1537` | 647 | 25,210 B | 2.49% | 全作立绘 URL 映射、`RARE_BLADE_VISUAL_ENTRIES`（L1318-L1346）、`CHARACTER_VISUAL_ASSETS`（L1347-L1537，7,961 B） |
| 好感表、角色事件表与 7 作配置 | `L1538-L2504` | 967 | 53,042 B | 5.24% | `AFFECTION_STAGES`（L1538）、`CHARACTER_EVENT_REGISTRY`（L1589-L1715，9,123 B）、`WORKS`（L2333-L2436，8,968 B） |
| **控制台与状态栏总 CSS** | `L2505-L3367` | 863 | 189,797 B | **18.74%** | `CONSOLE_CSS`（含状态栏 v3 全部视觉主题、弹窗、背包双栏、灯箱、浮窗与响应式规则） |
| MVU 同步修正、宿主桥接与设置 | `L3368-L4521` | 1,154 | 46,527 B | 4.59% | `reconcilePendingClimaxEvents()`、`commitMvuChanges()`、`installMvuHostBridge()`（L4138）、`ensureStyles()`（L4224）、`ensureCardRegexAllowed()`（L4301） |
| 通用弹窗壳、背包/货币/形态逻辑 | `L4522-L6504` | 1,983 | 89,388 B | 8.83% | `openOverlay()`（L4522）、世界书起步装备解析、背包穿脱、货币转账与多形态切换 |
| **状态栏 DOM 模板与片段重建器** | `L6505-L7193` | 689 | 39,395 B | 3.89% | `playerStatusPaneMarkup()`（L6505）、`characterStatusPaneMarkup()`（L6563）、`statusBarMarkup()`（L6673）、`buildStatusBarFragment()`（L6964-L7193，与 `01_status_bar.html` 并行维护） |
| **自定义图库存储（IDB）与灯箱** | `L7194-L8272` | 1,079 | 46,033 B | 4.55% | URL 校验、IndexedDB 本地图片存储、`openImageLightbox()`（L8012 全屏预览灯箱） |
| 共享媒体缓存与图片加载管线 | `L8273-L9121` | 849 | 34,137 B | 3.37% | `createSharedMediaCache()`（L8273，内存 LRU + CacheStorage L2 + 备用域名切换）、`setStatusImage()`、`ensureCustomVisualStatusNodes()`（L8832）、`installPhoneUnreadListener()`（L9105） |
| **悬浮状态 HUD、快捷选项抽屉与气泡** | `L9122-L10116` | 995 | 42,700 B | 4.22% | `renderFloatingStatusHud()`（L9212）、`openActionOptionsDrawer()`（L9593 底部/全屏快捷行动抽屉）、`openHelpPopover()`（L9762）、`openMicroEditPopover()`（L9934 原地微编辑弹窗） |
| **状态栏事件绑定、布局校验与渲染** | `L10117-L13279` | 3,163 | 141,291 B | **13.95%** | `bindStatusInteractions()`（L10117）、`ensureStatusLayout()`（L10605）、`buildCharacterModels()`（L10809）、主角/角色/背包/好感信任情欲条/剧情区渲染（L11134-L12460）、`renderStatusBars()`（L12970）与懒加载/DOM 监听器 |
| **剧情控制台弹窗** | `L13280-L13897` | 618 | 29,291 B | 2.89% | 剧情快照备份/回滚、章节跳转安全闸、`openPlotConsole()`（L13596-L13859） |
| 世界书缓存、角色档案解析与自动开关 | `L13898-L16412` | 2,515 | 112,152 B | **11.07%** | 绑定世界书校验、分组缓存、章节就绪横幅（L14509）、角色资料解析与 `autoSwitchWorldbook()` |
| **世界书监视浮窗、世界书控制台与清理** | `L16413-L17240` | 828 | 37,763 B | 3.73% | `renderWorldbookFloatMonitor()`（L16413）、`openWorldbookConsole()`（L16785-L17118，含 Token 预算统计）、`installConsoleUnloadCleanup()`（L17184） |
| **自定义视觉图库控制台弹窗** | `L17241-L18441` | 1,201 | 59,283 B | **5.85%** | `openVisualsConsole()`（L17398-L18441，52,994 B：支持头像/立绘/状态栏背景的本地上传、外链配置、遮罩透明度与跨设备同步） |
| 命令注册、路由入口、启动与全局 API | `L18442-L18940` | 499 | 20,718 B | 2.05% | `registerCommands()`（L18442）、`openPanel()`（L18594）、`boot()`（L18617）与 `HOST.__XBW_CONSOLE__` 导出 |

---

### 4.3 以太通讯终端（小手机 + 核心水晶抽卡）：`src/scripts/04_xbw_phone.js`

- **总规模**：`1,195,044` 字节（`1,115,985` 字符 / `21,873` 行）
- **样式注入**：向宿主 `DOC.head` 注入 `<style id="xbw-phone-style">`（1,253 条选择器，支持深色黑曜石 / 浅色飞讯双主题与动态字号缩放 `--xbw-p-font-scale`，并内嵌 **9 张 Base64 WebP 聊天气泡贴图**共 `43,579` 字节）
- **触发入口**：
  - 酒馆助手按钮（1 个）：`以太终端`
  - 状态栏顶部 `终端` 按钮（带未读红点，通过 `CustomEvent('xbw:phone-unread')` 联动）
  - 可选桌面拖拽悬浮球（`#xbw-phone-ball`）与侧边消息通知气泡
  - 斜杠命令（通过 `ctx.SlashCommandParser` 注册）
  - 宿主顶层挂载 DOM ID：`#xbw-phone-overlay`（主手机壳）、`#xbw-phone-ball`（可选悬浮球），同时直接将正文中的 `<xbw_msg>` / `<xbw_call>` / `<xbw_log>` 补液成气泡卡片（`.xbw-inline-sms-card` / `.xbw-log-shell`）。

#### （1）全文件一级区块分布

| 原节号与区块 | 精确行号段 | 行数 | 字节数 | 体积占比 | 核心内容说明 |
|---|---|---:|---:|---:|---|
| 头部常量与重复实例回收 | `L1-L43` | 43 | 1,795 B | 0.15% | 顶层窗口定位、启动前调用旧 `HOST.__XBW_PHONE__.destroy()` |
| `1.` 货币/客串/稀有异刃/抽卡配置 | `L44-L963` | 920 | 51,745 B | 4.33% | `PHONE_CURRENCIES`、`GUEST_GACHA_ASSETS`（L110-L240）、`DEFAULT_GUEST_REGISTRY`（L247-L625，19.3 KB）、`RARE_BLADE_POOL`（L672-L960，22.8 KB） |
| `2.` 内置 24 枚 Q 版表情包表 | `L964-L993` | 30 | 4,162 B | 0.35% | `BUILTIN_STICKERS`（24 张 WebP 外链 + SVG 兜底） |
| `3.` 7 作论坛板块与角色马甲表 | `L994-L1200` | 207 | 14,081 B | 1.18% | `FORUM_WORK_CONFIG`（L996-L1101）、`CHARACTER_FORUM_PERSONAS`（L1102-L1141） |
| `3B.` 7 作诺彭委托池与初始动态 | `L1201-L1729` | 529 | 33,742 B | 2.82% | `BOUNTY_WORK_CONFIG`（L1203-L1632，27.6 KB）、`MOMENT_STARTER_BY_WORK`（L1654-L1731） |
| **`4.` 终端总样式表 `PHONE_CSS`** | `L1730-L2843` | 1,114 | 186,747 B | **15.63%** | 深浅双主题、分屏/紧凑模式、聊天/论坛/委托/抽卡动画，含 **L2163-L2183 9 张 Base64 WebP 气泡皮肤（43,579 B，占全文件 3.65%）** |
| `5.` URL 安全、偏好、游戏时钟与 API 设置 | `L2844-L3888` | 1,045 | 41,679 B | 3.49% | `sanitizeAssetUrl` / `sanitizeApiBaseUrl`、壁纸/布局/API 设置 `localStorage` 读写、`/models` 拉取 |
| `5B.` 提示词预设与跨设备宿主同步引擎 | `L3889-L4982` | 1,094 | 52,814 B | 4.42% | 独立提示词预设导入导出、向 `ctx.extensionSettings` 与全局变量同步配置、`normalizePhoneState()` |
| `6.` 角色目录、头像解析与媒体标签 | `L4983-L5751` | 769 | 35,472 B | 2.97% | 角色检索、Wikia 代理头像候选链、图片/位置/转账标签解析、论坛发言资格门控 |
| `7.` 核心水晶异刃同调抽卡引擎 | `L5752-L7151` | 1,400 | 65,883 B | 5.51% | 抽卡保底/里程碑扫描、`rollSingleResonance()`、实装抽卡角色到剧情与状态栏（`deployPullToStoryAndStatusBar`） |
| `8.` 通讯录/群聊/转账/正文同步辅助 | `L7152-L8368` | 1,217 | 57,932 B | 4.85% | 钱包实时读算、转账发起/领取结算、撤回/拍一拍/批量删消息、手机记录回写正文队列 |
| `9.` 上下文打包器与三模式 LLM 调度 | `L8369-L9027` | 659 | 31,904 B | 2.67% | 读取世界书与主线摘要、支持 `raw_main` / `preset_main` / `custom_api` 三种调用路径 |
| `9A.` SPreset 工具调用拆包桥与回复请求 | `L9028-L11021` | 1,994 | 103,626 B | **8.67%** | `installPhoneToolCallUnwrapBridge()`（覆写 `HOST.fetch` 拆包 OpenAI/Claude/Gemini SSE 与 JSON 工具调用）、`callPhoneLlm()`、私聊/群聊/论坛发帖请求器 |
| `9B.` 委托提示词注入与 MVU 结算 | `L11022-L11585` | 564 | 25,526 B | 2.14% | `injectBountyOutlinePrompt()`、委托接取/放弃/自动验收与奖励入账 |
| `9C.` 见闻坛种子与伴侣朋友圈生成 | `L11586-L12096` | 511 | 26,105 B | 2.18% | `<xbw_forum_seed>` 解析与朋友圈点赞/评论/发帖 |
| `10.` 零 `innerHTML` DOM 与矢量 SVG 构建器 | `L12097-L12555` | 459 | 23,679 B | 1.98% | `el()`、`buildBuiltinStickerSvg()`、`buildTransferCardNode()` 等纯 DOM/SVG 工厂 |
| **`11.` 终端主外壳与全部应用页面渲染** | `L12556-L19655` | 7,100 | 350,175 B | **29.30%** | 完整手机操作系统 UI（下方单独拆出 10 个子页精确行号） |
| `12A.` `<xbw_log>` 格式化与解析器 | `L19656-L19885` | 230 | 9,512 B | 0.80% | 聊天记录同步块的双向序列化 |
| `12B.` 正文 `<xbw_msg>` / `<xbw_call>` 纠偏 | `L19886-L20216` | 331 | 15,319 B | 1.28% | `reconcileMainlineMessages()` 防重复与楼层回退对齐 |
| **`12C.` 正文内嵌通讯卡片与日志补液器** | `L20217-L20924` | 708 | 28,075 B | 2.35% | 零 `innerHTML` 将聊天正文中的 `<xbw_msg>`/`<xbw_call>`/`<xbw_log>` 渲染为气泡/折叠卡片 |
| **`12D.` 可拖拽悬浮球与侧边通知气泡** | `L20925-L21199` | 275 | 11,897 B | 1.00% | `ensureFloatingBall()`（L21028）与未读侧边浮条 |
| `13.` 生命周期、事件、命令、销毁与 API | `L21200-L21873` | 674 | 23,153 B | 1.94% | `installMainlineObserver()`（L21259）、`bindRuntimeEvents()`（L21452）、`destroy()`（L21624-L21873）与 `HOST.__XBW_PHONE__` |

#### （2）第 11 节（终端内部各 App 页面/弹窗）精确行号索引

| 子页面 / 组件 | 精确行号段 | 行数 | 字节数 | 占全文件比 | 说明 |
|---|---|---:|---:|---:|---|
| 壁纸解析与矢量 App 图标包 | `L12556-L13541` | 986 | 53,410 B | 4.47% | `appIconShape()`、`appPackShapes()`、主题样式注入、视口与键盘 ESC / 侧滑返回手势 |
| 手机总外壳与壁纸编辑器卡片 | `L13542-L14168` | 627 | 28,638 B | 2.40% | `renderPhone()`（顶部状态栏、生成锁定横幅、左右分栏/单栏自适应、底部导航）、`buildWallpaperEditorCard()` |
| 桌面主屏（Home） | `L14169-L14323` | 155 | 7,883 B | 0.66% | `renderHomeTab()`（12 格可拖拽图标桌面 + 快捷组件卡） |
| 消息会话列表与建群页 | `L14324-L15206` | 883 | 39,268 B | 3.29% | `renderThreadRoster()`、`renderCreateGroupView()`、`showChatMemory()`、`makeStickerPicker()`（L15028） |
| 转账页与聊天对话主视图 | `L15207-L16212` | 1,006 | 49,149 B | 4.11% | `renderTransferPage()`（L15207）、`renderConversationView()`（L15419-L16212，38.4 KB：私聊/群聊气泡、搜索、引用、语音/照片/定位/转账/表情包发送） |
| 通讯录页 | `L16213-L16794` | 582 | 28,719 B | 2.40% | `renderContactsTab()`（联系人分组、添加角色、自定义头像/壁纸入口） |
| 各地见闻坛与伴侣朋友圈 | `L16795-L17104` | 310 | 15,178 B | 1.27% | `renderFeedDetail()`、`renderFeedComposer()`、`renderForumTab()` |
| 诺彭商会委托板 | `L17105-L17495` | 391 | 19,097 B | 1.60% | `renderBountiesTab()`（接取、刷新、自定义委托、奖励预览与验收） |
| 核心水晶同调抽卡 / 图鉴 / 历史 | `L17496-L18348` | 853 | 45,989 B | 3.85% | `renderGachaTab()`（L17496）、`renderPullResults()`（L17969）、`renderGachaCodexView()`（L18051）、`renderGachaHistoryView()`（L18282） |
| 终端设置中心 | `L18349-L19655` | 1,307 | 62,835 B | 5.26% | `buildDeviceCards()`、`buildGachaOddsCard()`、`buildIncomingCard()`、`renderSettingsTab()`（L18679-L19655，46.9 KB：设备外观、3 模式 API、预设编辑器、跨设备同步与同步 API Key 开关） |

---

## 五、非界面后台脚本（供交叉定位）

- `src/scripts/00_mvu_loader.js`（91 B / 2 行）：仅 1 行远端 `import` 语句，加载 `MagVarUpdate` 主引擎（无 UI，负责在宿主注册 `Mvu` 全局对象及 7 个变量操作按钮）。
- `src/scripts/03_zod_schema.js`（32,620 B / 642 行）：第 1 行通过内嵌 `data:text/javascript` 多路 CDN 拉取 `registerMvuSchema`，后续为全卡 MVU 状态树 Zod 校验与规范化逻辑（无 UI）。
