# NEXT · 唯一续接指针

- **更新日期**：2026-12-08
- **当前阶段**：**`v0.14.0`「飞讯风格以太通讯终端升级 + 富媒体气泡 + 正文双向内联联动 + `<xbw_log>` 标准协议」已完成并打包**，安全零 `innerHTML` / 零动态执行、离线 **32/32** 护栏校验、无损回环 **0 差异**与 **12/12** 全链路测试全部通过；待真实 SillyTavern 导入实测 `v0.14.0`。
- **当前发布与本地校验产物**：公开发布仅保留 `dist/XenobladeWorld-v0.14.0.png`（13.75 MiB / 14,420,957 字节，沿用 700×1024 封面 `src/cover.png`，SHA-256 `cbaf7c6f10aae98c978524b44e9711d6731afd177d6e10622d65cf611a223f43`；GitHub Releases 仅发布 `.png`，不上传 `.json`）；本地构建同步生成的 `.json` 仅作开发校对用途。作者本地历史基线 `../XenobladeWorld-v0.60.png` 与基线壳 `snapshot/avatar-shell.png` 始终一字节未改（基线 SHA-256 `06d5da86…b9d52e`）。

## 本次已完成（v0.14.0 · 飞讯高质感终端与正文双向联动升级）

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

## 未验证项（待真实宿主）

- 尚未在真实 SillyTavern 导入 `dist/XenobladeWorld-v0.14.0.png` 实机验证：
  1. 覆盖导入并按 **F5** 后，确认原生按钮 **`以太终端`**、`/xbw-phone`、可选桌面悬浮球及日夜双主题切换体验；
  2. 在「连接」页点击「测试终端 AI 连接」，验证私聊多气泡 `<sms>`、表情大图、照片卡、位置卡、攒发、撤回重编辑、双击头像戳一戳与群聊 `@`/随机接话；
  3. 验证主线正文中出现 `<xbw_msg>`、`<xbw_call>` 与 `<xbw_log>` 时的正文内联卡片水合、「回信 ▸」直达、折叠开关，以及重 roll/删楼后的幽灵消息自动清理；
  4. 在「同调」页实抽核心水晶并点「写入状态栏并融入剧情」，确认状态栏联动与 `0008` 觉醒衔接。

## 下一道门 / 下一步从哪继续

1. 导入 `dist/XenobladeWorld-v0.14.0.png` 覆盖更新并按 **F5** 刷新，按上面 4 点实机体验 `v0.14.0` 飞讯级通讯与抽卡联动体验。
2. 如在真实宿主下有任何细节打磨需求，随时继续微调。
