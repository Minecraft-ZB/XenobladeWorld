# XenobladeWorld（v0.23.2）MVU/Zod 变量链路与跨模块耦合深度审计报告

> **审计范围**：纯只读逆向审计，唯一权威输入为 `.sandbox/raw-decoded/ccv3.raw.json`（解包自只读基线 `baseline/XenobladeWorld-v0.23.2 (2).png`，SHA-256 `771F733D0BFE0ABAD9438938746D12FFB619CB491E6770E6A3C3FE7D31F4EFD4`，5,938,474 字节）。
> **审计对象全量盘点**：
> - **世界书（646 条）**：默认启用 141 条、默认禁用 505 条；其中 **16 条核心系统/变量/导演/交互条目**（含 **12 条 EJS 模板条目**），全部 646 条均已被 `XBW_Console` 分类器覆盖（0 条未匹配）。
> - **Tavern Helper 脚本（5 条，共 2,395,500 字节）**：`MVU`（91 B）、`XBW_Opening`（297,497 B / 6,324 行）、`XBW_Console`（955,745 B / 18,940 行）、`Zod`（26,182 B / 641 行）、`XBW_Phone`（1,115,985 B / 21,873 行）；`tavern_helper.variables` 初始为空对象 `{}`。
> - **正则脚本（14 条）**：13 条默认启用、1 条默认禁用（`RX[11] [杀八股]`）；其中 `RX[1] 状态栏界面`（16,863 B）是纯 HTML 骨架（含 79 个 `data-field` 槽位，0 行内联 `<script>`），由 `XBW_Console` 在宿主 DOM 中水合。
> - **卡片顶层**：`data.description`（268 B，含 `{{user}}`）、`data.first_mes`（369 B，含 `<div id="xbw-opening-shell">` + `<span id="xbw-opening-mount" data-xbw-opening="1">` + `<StatusPlaceHolderImpl/>`）。

---

## 核心结论速览（大白话先说重点）

1. **这套卡的数据架构不是“单表 MVU”，而是“1 套 MVU 核心状态 + 5 套平行状态面 + 1 个超级脚本总线”**：
   - 真正的游戏主状态在 `stat_data` 的 **9 大顶层域**里；但异域来客开局配置、小手机全部数据、世界书永久 Pro/粘性队列、跳章安全备份、3 轮跨章过渡提示等，全都在 `chatMetadata`、`localStorage`、IndexedDB 和 Tavern Helper 变量里另起炉灶。
   - `XBW_Console` 实际上是整张卡的“中枢神经”——它暴露 `HOST.__XBW_CONSOLE__`（100+ 方法），同时干着 **MVU 写入队列网关、状态栏 DOM 水合、646 条世界书动态启停引擎、高潮/角色事件导演结算器、多形态同步器、货币/背包原子记账器** 六份工。
2. **已实锤 4 个影响运行的真 Bug / 契约破坏点**：
   - **小手机世界书摘要恒为空 Bug**：`XBW_Console`（L18883）的 `getActiveWorldbookEntries()` 错把 `readWorldbookCached(name, force)` 调成了 `readWorldbookCached(false)`，漏传 `name` 导致永远返回 `[]` 且不触发 fallback，结果 `XBW_Phone` 的 `getActiveWorldbookDigest()` 永远拿不到激活世界书参考。
   - **小手机抽卡部署多形态异域来客违反 Zod 类型契约**：`XBW_Phone`（L6844-6845）往 `角色状态[id].已知信息` 写入了 **Number 类型**的 `wbProId`/`wbLiteId`（如 `1365`/`1367`），但 Zod 把 `已知信息` 严格定义为 `z.record(z.string(), z.string())`；同时还写了 Zod 未声明的 `多形态支持`、`突破阶` 和不合 5 段正则的 `当前态度`。
   - **跨章过渡提示双重注入 Bug**：`XBW_Console.syncTransPromptInjection()`（L13357-13371）连写两个独立 `if` 同时调用 `injectPrompts` 与 `setExtensionPrompt`，在正常酒馆+酒馆助手环境里会把 `_trans_prompt` 注入两份。
   - **MVU 宿主桥接启动竞态**：`XBW_Opening`（L2098）和 `XBW_Console`（L4138）都在抢先给 `HOST.Mvu.getMvuData/replaceMvuData` 打猴子补丁且实现不同（Opening 版每次写入都会 `await saveChat()` 阻塞落盘）。
3. **契约漂移与高耦合重灾区**：同一份常量/规则被复制粘贴到多处维护——`NON_HUMAN_DESIRE_CHARACTER_IDS` 复制了 **8 处**，`GUEST_REGISTRY` 与硬编码世界书 UID（`1365~1388`）复制了 **3 份**，EJS 兜底函数在多个条目里各自漂移，且 `元数据.异域来客配置`、`_隐藏` 等字段写了/读了却未进 Zod Schema，会被 Zod 静默剥离。

---

## 1. MVU 完整变量树与初始值全景

### 1.1 9 大顶层域三方对照总览（`[InitVar]` vs `Zod Schema` vs `当前变量列表` 投影）

> **重要机制：真下划线键 vs 投影伪下划线键**
> - **真 `_` 键**（真实存在于 `stat_data` 中，由 Zod 或脚本维护，禁止 AI 写）：`持有._收支账本`、`持有._终端托管`、`角色状态[id]._战斗力`、`._关系阶段`、`._信任阶段`、`._情欲阶段`、`私密档案._总高潮次数`。
> - **投影伪 `_` 键**（`stat_data` 里**没有**下划线，仅由 `公共函数` / `当前变量列表` 的 `xbwVisibleState()` 在拼装 `<status_current_variables>` 给 AI 看时临时改名加 `_`，以此“假装只读”阻止 AI 改动）：`身份._开局设定摘要`、`世界._作品ID/_大版本/_小版本/_章节号/_章节名/_模式`、`世界.地点._id`、`剧情状态._终止条件`、`世界线._原著主角处理模式/_是否是原著主角/_扮演原著主角ID`。

| 顶层域 | 子字段路径 | `[InitVar]` 初始值 (WB idx=4/id=4) | `Zod Schema` 定义 (脚本[3]) | `当前变量列表` 呈现 (WB idx=1/id=1 + idx=615) |
|---|---|---|---|---|
| **元数据** | `schema版本` | `3` | `z.coerce.number().prefault(3)` | **整域隐藏**（不发给 AI） |
| | `卡版本` | `'0.23.2'` | `z.string().prefault('0.23.2')` | 整域隐藏 |
| | `身份锁定` | `false` | `z.boolean().prefault(false)` | 整域隐藏 |
| | `最后更新` | `''` | `z.string().prefault('')` | 整域隐藏 |
| | *(未声明)* `异域来客配置` | **无** | **未声明（Zod 默认剥离！）** | 整域隐藏（Opening L4996 强写） |
| **身份** | `姓名` | `''` | `z.string().prefault('')` | 原样透出 |
| | `性别与代词` | `'男'` | `z.string().prefault('男')` | 原样透出 |
| | `年龄或外观年龄` | `18` | `z.coerce.number().transform(clamp 0..9999, NaN->18).prefault(18)` | 原样透出 |
| | `性格` / `种族或出身` / `语言口音与称呼偏好` / `阵营` / `当前目标` | 均 `''` | 均 `z.string().prefault('')` | 原样透出 |
| | `身份来历` | `'原作世界本地人'` | `z.string().prefault('原作世界本地人')` | 原样透出 |
| | `生死状态` | `'存活'` | `z.string().prefault('存活')` | 原样透出 |
| | `所在地点` | `'阿尔特斯·云海-阿祖尔达-巨神兽船腹-打捞平台-港口作业区'` | 同左 `.prefault(...)` | 原样透出 |
| | `开局设定摘要` | `''` | `z.string().prefault('')` | **投影重命名为 `_开局设定摘要`** |
| | `外观与衣着.{外貌,上装,下装,饰品,其他}` | 全 `''` | 5× `z.string().prefault('')` | 原样透出 |
| | `已知信息` | `{}` | `z.record(z.string(), z.string()).prefault({})` | 原样透出 |
| | `当前关系标签` | `{}` | `z.record(z.string(), z.boolean()).prefault({})` | 原样透出 |
| | *(finalizeState 清理)* `身体资料/私密档案/性爱日志` | 无 | `finalizeState` L627-629 强制 `delete` | — |
| **世界** | `作品ID` | `'xb2'` | `z.enum(['xb1','xb2','xb3','xbx','torna','fc','fr']).prefault('xb2')` | **投影重命名为 `_作品ID`** |
| | `大版本` | `'异度之刃2'` | `z.string().prefault('异度之刃2')` | **投影重命名为 `_大版本`** |
| | `小版本` | `'异度之刃2 / 1.0'` | `z.string().prefault('异度之刃2 / 1.0')` | **投影重命名为 `_小版本`** |
| | `章节号` | `1` | `z.coerce.number().transform(trunc clamp 0..999, NaN->1).prefault(1)` | **投影重命名为 `_章节号`** |
| | `章节名` | `'第一章 相遇'` | `z.string().prefault('第一章 相遇')` | **投影重命名为 `_章节名`** |
| | `地点.id` | `''` | `z.string().prefault('')` | **投影重命名为 `地点._id`** |
| | `地点.显示名` | `'阿尔特斯·云海-阿祖尔达-巨神兽船腹-打捞平台-港口作业区'` | 同左 `.prefault(...)` | 原样透出 |
| | `时间点` | `'0001-01-01 08:00'` | `z.string().prefault('0001-01-01 08:00')`（无格式校验，校验在日志 EJS） | 原样透出 |
| | `模式` | `'主线'` | `z.enum(['主线','自由探索','后日谈','自由模式','性爱场景']).prefault('主线')`；`finalizeState` 若 `控制.自由模式` 为真则强覆为 `'自由模式'` | **投影重命名为 `_模式`** |
| **剧情状态** | `长期目标` / `当前事件` / `当前节点` / `下一节点` / `上一事件` / `上一节点` / `章节推进依据` | 全 `''` | 全 `z.string().prefault('')` | 原样透出 |
| | `终止条件` | `''` | `z.string().prefault('')`（自由模式强清空） | **投影重命名为 `_终止条件`** |
| | `章节可推进` | `false` | `布尔值` preprocess + `z.boolean().prefault(false)`（自由模式强置 `false`） | 原样透出 |
| | `待处理事件` | `{}` | `z.record(z.string(), z.union([z.boolean(), z.string()])).prefault({})`；`finalizeState` 清理不在场/不可用/情欲锁定项 | **隐藏不发给 AI**（改由 `wb_0`/`wb_2`/`wb_6`/`wb_7` 导演精准下发回执键） |
| | `已完成角色事件` | `{}` | `z.record(z.string(), z.boolean()).prefault({})` | **隐藏不发给 AI** |
| | `剧情触发器` | `{}` | `z.record(z.string(), 剧情触发器条目).prefault({})`（13 个字符串子字段，见 1.2） | 原样透出 |
| **角色状态** | `[稳定ID]` | `{}` | `z.record(z.string(), 角色状态).prefault({})`；`finalizeState` 删除 `__player__`、自动置 `接触进展='已会合'`、锁定非人情欲 | 跳过 `__player__` 与 `_隐藏:true`；剔除 `初始装备已载入`/`详细版优先`/`_隐藏`；**三档投影**（见 1.2） |
| **持有** | `金钱` | `1500` | `资金值`（`round clamp 0..999999999`）`.prefault(1500)` | 原样透出 |
| | `硬通货.{诺彭金币,以太结晶,起源碎片}` | `0 / 0 / 10` | `玩家硬通货Schema`：`0 / 0 / 10`（均为 `资金值`） | 原样透出 |
| | `资产` | `{}` | `z.record(z.string(), 不动产资产条目).prefault({})`（8 字段） | 过滤 `_隐藏:true` 后透出 |
| | `装备` / `背包` / `素材` | 全 `{}` | 均 `z.record(z.string(), 持有条目).prefault({})`（13 字段，巴别塔格式） | 过滤 `_隐藏:true` 后透出 |
| | `_收支账本` | `[]` | `z.array(z.string()).transform(list => list.slice(-10)).prefault([])` | 原样透出（带 `_` 禁 AI 写） |
| | `_终端托管` | **无（缺失）** | `z.record(string, {chatKey,messageId,toId,toName,currencyId:enum(4币种),amount:int>0,note,createdAt}).optional()` | **隐藏不发给 AI**（`delete h._终端托管`） |
| **能力** | `能力条目` | `{}` | `z.record(z.string(), 能力条目).prefault({})`（`说明/现实作用/使用条件/当前损耗`） | 过滤 `_隐藏:true` 后透出 |
| | `当前限制` | `{}` | `z.record(z.string(), z.boolean()).prefault({})` | 原样透出 |
| **世界线** | `原著主角处理模式` | `'存在且顶替'` | `z.enum(['存在且顶替','扮演原著主角','存在且不顶替','不存在']).prefault('存在且顶替')` | **投影重命名为 `_原著主角处理模式`** |
| | `是否是原著主角` | `false` | `z.boolean().prefault(false)` | **投影重命名为 `_是否是原著主角`** |
| | `扮演原著主角ID` | `''` | `z.string().prefault('')` | **投影重命名为 `_扮演原著主角ID`** |
| | `关键事件承担者` | `'玩家'` | `z.string().prefault('玩家')` | 原样透出 |
| | `已发生世界线变化` | `{}` | `z.record(z.string(), z.string()).prefault({})` | 原样透出 |
| **控制** | `详细角色上限` | `3` | `z.coerce.number().transform(round clamp 1..8, NaN->3).prefault(3)` | **整域隐藏**（不发给 AI） |
| | `自由模式` | `false` | `z.boolean().prefault(false)` | 整域隐藏 |
| | `散落地点` | `{}` | `z.record(z.string(), z.string()).prefault({})` | 整域隐藏（但 `wb_617` 会按当前地点筛选出附近人名） |
| | `自由探索模式` / `后日谈模式` | 均 `false` | 均 `z.boolean().prefault(false)`（自由模式强置 `false`） | 整域隐藏 |
| | `世界书条目覆盖` | `{}` | `z.record(z.string(), z.string()).prefault({})`（值为 `'强制开'`/`'强制关'`） | 整域隐藏 |
| | `手动固定详细角色` | `{}` | `z.record(z.string(), z.boolean()).prefault({})` | 整域隐藏 |
| | `跨作品启用` | `true` | `z.boolean().prefault(true)`（自由模式强置 `true`） | 整域隐藏 |
| | `兽形情欲启用` | `true` | `z.boolean().prefault(true)` | 整域隐藏（影响 EJS 与 Zod 的非人情欲锁定判定） |

### 1.2 核心子对象 Schema 与 `角色状态` 投影细节

1. **`角色状态[稳定ID]`（Zod L410-471，共 36 个声明字段）**：
   - **基础与形态**：`显示名`、`性别`、`身份标签`、`当前形态`（可选文本 trim）、`可用形态`（`可选形态列表` 支持数组或 `、,，/|` 分隔串去重）、`已装配晶片`、`阵营`、`年龄或外观年龄?`（`number|string` 可选，历史残留）、`年龄?`（`number|string` 可选，历史残留）。
   - **战力派生链**：`战力基准`（`normalizeCombatTier`，`T0~T7 × 初阶/中阶/高阶/巅峰`，默认 `'T6 无战力级·巅峰'`）、`战力折损`（`0~31` 整数）、`御刃者契合度`（`normalizeAffinityStatus` 规范为 `S/A/B/C/D/E 级（分）` / `'无链接'` / `'不适用'`） -> **Zod `.transform()` 自动计算 `_战斗力`**（S~E 降 0~5 阶、无链接降 6 阶，再减去 `战力折损` 阶数）。
   - **三轴关系派生链**：
     - `好感度`（`-100~100`）-> 自动派生 `_关系阶段`（11 档：`仇恨憎恶`..`亲密`）及默认 `当前态度`（经 `ATTITUDE_FORMAT_RE` 5 段正则 + 模糊词黑名单校验，不合格则回退为该档默认模板）。
     - `信任度`（`0~100`）-> 自动派生 `_信任阶段`（6 档：`戒备观望`..`绝对托付`）。
     - `情欲度`（`0~100`）-> 自动派生 `_情欲阶段`（7 档：`平静克制`..`高潮爆发`）；若命中非人锁定且 `控制.兽形情欲启用 !== true`，`finalizeState` 强置 `情欲度=0`、`_情欲阶段='不适用'`、`即时状态.性爱进行中=false`。
   - **在场与行为**：`心里话`、`当前目标`、`当前在场`（`布尔值` preprocess，支持中文“在场/同行/离队/据点待命”等词转布尔）、`即时状态: Record<string, boolean>`、`生死状态`（默认 `'未知'`）、`所在地点`。
   - **身体/衣着/资产/私密**：`身体资料.{身高,体重,躯体特征,核心水晶}`、`外观与衣着.{外貌,上装,下装,饰品,其他}`、`金钱`（默认 `0`）、`硬通货.{诺彭金币:0,以太结晶:0,起源碎片:0}`（注意 NPC 起源碎片默认 `0`，玩家默认 `10`）、`资产`（不动产）、`背包.{装备,背包,素材}`、`初始装备已载入`（布尔，不发给 AI）、`私密档案.{性爱经验,持久痕迹,_总高潮次数(0..9999)}`、`性爱日志[id].{时间,内容,结果,高潮次数(0..999)}`、`已知信息: Record<string, string>`、`当前关系标签: Record<string, boolean>`、`详细版优先`（布尔，不发给 AI）。
   - **发给 AI 的三档压缩投影（`公共函数` L232-279）**：
     - **完整态**：当前在场（或 `控制.手动固定详细角色[id]===true`），且未触发自由模式拥挤压缩 -> 透出除 `初始装备已载入`/`详细版优先`/`_隐藏` 外的全部字段。
     - **离场折叠态**（`_ABSENT_FOLDED_FIELDS`）：仅保留 **17 个核心字段**（`显示名/性别/身份标签/阵营/_战斗力/御刃者契合度/当前在场/好感度/_关系阶段/信任度/_信任阶段/情欲度/_情欲阶段/当前态度/生死状态/所在地点/当前关系标签`）+ 最多 **11 个异乡来历键**（`已知信息` 中的 `来源世界/来源时点/降临方式/降临补充/抵达时间/适应阶段/初遇缘由/接触进展/当地认知/故乡牵挂/归返意愿`）。
     - **自由模式拥挤压缩态**（`自由模式` 且在场人数 > 8，超出 `详细角色上限` 且未手动固定、非 `性爱进行中` 的在场角色）：仅保留 **8 个极简字段**（`显示名/当前在场/当前形态/生死状态/好感度/信任度/当前关系标签/当前目标`）+ 非默认值的 `已知信息`。
2. **其他子条目 Schema**：
   - **`持有条目`（13 字段，Zod L313-327）**：`显示名`、`数量`(0..999999, default 1)、`位置`、`描述`、`品质`('普通')、`类型`('道具')、`标签`(string[])、`效果`(Record<string,string>)、`估值`(资金值)、`已装备`(false)、`标星`(false)、`来源`、`剧情关键`(false)。
   - **`不动产资产条目`（8 字段，Zod L330-339）**：`显示名`、`品质`('稀有')、`类型`('住房')、`位置`、`状态`('正常')、`描述`、`估值`、`标签`。
   - **`剧情触发器条目`（13 字段，Zod L366-380）**：`类型`('倒计时')、`标题`、`内容`、`相关角色`、`目标时间`、`倒计时`、`状态`('倒计时中')、`挂起原因`、`恢复条件`、`怀孕阶段`、`预计分娩`、`孩子父亲`、`备注`。

### 1.3 `stat_data` 之外的平行存储面全景

除了 MVU 楼层/聊天变量里的 `stat_data`（以及 `display_data` / `delta_data`），整张卡还有 **5 套独立的持久化/注入面**：

| 存储面 | 精确键名 / 标识 | 写入方 | 读取方 | 承载内容 |
|---|---|---|---|---|
| **ST `chatMetadata`** | `xbw_opening_guest_v1` | `XBW_Opening` (L2638) | `XBW_Console` (L2112), `XBW_Phone` (L5307) | 异域来客开局启用模式（`starter`/`pool_only`/`disabled`）与初始形态 |
| **ST `chatMetadata` + TH chat var + `localStorage`** | `xbw_phone_state` / `xenoblade-world:phone-chat:v1:<chatKey>` | `XBW_Phone` (L4953 三写) | `wb_8 小手机与抽卡同步` (EJS 读 `chatMetadata` & `getvar`), `XBW_Phone` | 联系人、私聊/群聊记录、转账账单、见闻坛、委托池/进行中/已完成/防重锁、朋友圈、抽卡池/保底/已拥有/里程碑、`pendingAwakenings`、`deployedBladeProfiles`、`pendingStorySync` |
| **ST `chatMetadata` + `localStorage`** | `xbw_worldbook_ctrl` / `xenoblade-world:wb-ctrl:<chatKey>` | `XBW_Console` (L16227) | `XBW_Console` (`autoSwitchWorldbook`) | `permanentProIds`（永久详版列表）+ `stickyQueue`（离场粘性倒计时队列） |
| **ST `chatMetadata` + `localStorage`** | `xbw_plot_backup` / `xenoblade-world:plot-backup:<chatKey>` | `XBW_Console` (L13257) | `XBW_Console` (`undoLastPlotJump`) | 跳章/推章前一键撤销快照（`world`/`plot`/`control`/`wbCtrl`） |
| **ST `chatMetadata` + `localStorage`** | `xbw_trans_prompt` / `xenoblade-world:trans-prompt:<chatKey>` | `XBW_Console` (L13322) | `XBW_Console` (`syncTransPromptInjection`) | 跨章 2~3 轮过渡提示文本与剩余轮次 |
| **ST `extension_settings` / TH global var / `localStorage` / IndexedDB** | `xbw_custom_visuals_v1`、`xbw_custom_visuals_db_v1`、`xenoblade_world_phone_sync_v1`、`xbw_phone_global_sync_v1`、`xenoblade-world:profiles:v1`、`settings:v1`、`draft:v1:*`、`console:v1`、`phone-api/stickers/prefs/wallpapers/prompt-presets/layout:v1` | `XBW_Opening` / `XBW_Console` / `XBW_Phone` | 各自脚本 | 跨存档的开局角色档案、自定义立绘/头像/背景、小手机 API/壁纸/表情包/预设、悬浮球与状态栏 UI 偏好 |
| **动态 Prompt 注入（非世界书）** | `xbw_trans_prompt`（`XBW_Console` L13360）；`xbw_bounty_outline_<id>`（`XBW_Phone` L11134） | `XBW_Console` / `XBW_Phone` | 主线 LLM 生成上下文 | 跳章过渡系统提示、进行中诺彭商会委托多阶段幕后大纲与 `<xbw_bounty_done/>` 完成信号 |

---

## 2. 跨模块字段读写链路矩阵

### 2.1 全部 16 条系统世界书条目清单（含 12 条 EJS）

| WB idx / id | 默认启用 | 插入位置 / depth / order | 名称 | 是否 EJS | 核心职责 |
|---:|---|---|---|---|---|
| `615 / 1358` | 启用 | `before_char` d=4 ord=-2 | `[本体][变量]公共函数` | 是 (`@@generate_before`) | 定义 6 个全局 EJS 函数：`xbwReadStatData`、`xbwParseTime`、`xbwIsPresent`、`xbwIsDesireLocked`、`xbwVisibleState`、`xbwFormatYaml` |
| `4 / 4` | **禁用** | `after_char` d=0 ord=9999 | `[本体][变量][InitVar]世界初始设定` | 否 | MVU 引擎读取的 YAML 初始状态模板（9 大顶层域） |
| `1 / 1` | 启用 | `after_char` d=1 ord=99996 | `[本体][变量]当前变量列表` | 是 | 调用 `xbwVisibleState` + `xbwFormatYaml` 输出 `<status_current_variables>` |
| `618 / 1361` | 启用 | `after_char` d=1 ord=99998 | `[本体][变量]mvu变量修改日志` | 是 | 对比当前楼层与上一 AI 楼层可见态差异 + 校验 `/世界/时间点` 格式，输出 `<mvu变量上一轮次修改日志>` |
| `2 / 2` | 启用 | `after_char` d=2 ord=99997 | `[本体][变量][mvu_update]变量更新规则` | 是 | 按模式/章节/待处理事件/契合度/情欲活跃度动态拼装 `variables_update_rules` |
| `616 / 1359` | 启用 | `after_char` d=2 ord=99998 | `[本体][变量][mvu_update]变量输出规则` | 否 | 定义 `<UpdateVariable>` / `<Analysis>` / `<JSONPatch>` 操作符（`replace/delta/insert/remove/move`）与禁 `null`/禁 `_` 规则 |
| `0 / 0` | 启用 | `after_char` d=0 ord=10000 | `[本体][变量]变量输出格式` | 是 | 强制回复末尾附 `<UpdateVariable>` + `<StatusPlaceHolderImpl/>`，并列举本轮必删待处理事件回执 |
| `619 / 1362` | **禁用** | `after_char` d=0 ord=10000 | `[本体][变量][mvu_update]额外模型变量输出格式` | 否 | 额外模型（双模型变量更新模式）专用输出格式 |
| `620 / 1363` | **禁用** | `after_char` d=1 ord=10000 | `[本体][变量][mvu_update]额外模型用户输入` | 是 | 额外模型读取 `lastUserMessage` |
| `3 / 3` | 启用 | `after_char` d=2 ord=99990 | `[本体][剧情][mvu_plot]核心主持规则` | 是 | 总叙事规则、自由/主线分支、推章门槛、可选 `<aegis_whisper>`/`<monado_vision>` 协议 |
| `617 / 1360` | 启用 | `after_char` d=2 ord=99991 | `[本体][剧情][mvu_plot]世界观与角色行为规则` | 是 | 世界线 4 模式分支、自由模式时空隧道与附近 `散落地点` 幕后提示、三轴演绎律、非人情欲开关 |
| `5 / 1354` | 启用 | `after_char` d=1 ord=998 | `[本体][剧情][mvu_plot]在场角色动态监视器` | 是 | 扫描在场角色信任(>=40/60/80)、好感(>80告白窗口)、情欲(>=20..100) 实时注入演绎约束 |
| `6 / 1355` | 启用 | `after_char` d=1 ord=999 | `[本体][剧情][mvu_plot]待处理事件导演` | 是 | 最高优先级拦截：`高潮事件::<id>` 或在场 `情欲度>=100` 注入 24 位女主专属高潮剧本 + 回执删除指令 |
| `7 / 1356` | 启用 | `after_char` d=1 ord=1000 | `[本体][剧情][mvu_plot]角色专属事件导演` | 是 | 无活跃高潮时生效：消费 `角色事件::<id>::<key>` 或实时检测 25 位女主 74 个里程碑（`aff_60`/`aff_85`/`des_50`），每轮至多注入 1 幕 |
| `8 / 1357` | 启用 | `after_char` d=1 ord=1001 | `[本体][剧情][mvu_plot]小手机与抽卡同步` | 是 | 读取 `xbw_phone_state`（非 MVU），将 `pendingAwakenings`、`deployedBladeProfiles`、`pendingStorySync`、联系人/群聊及 `<xbw_msg>`/`<xbw_call>`/`<xbw_bounty_done>`/`<xbw_forum_seed>` 协议注入主线 |
| `621 / 1364` | 启用 | `after_char` d=1 ord=1002 | `[本体][交互][mvu_plot]快捷行动选项` | 否 | 启用时要求 AI 在正文末尾输出 `<xbw_options>1..4</xbw_options>`（由控制台开关此条目本身） |

### 2.2 跨模块核心字段读写链路矩阵

> 图例：`I`=初始化、`W`=写入/修改、`R`=读取、`D`=派生计算、`P`=投影重命名/过滤、`X`=清理/核销、`H`=UI 渲染/水合（注：`RX[1] 状态栏界面` 是纯 HTML 壳，实际由 `XBW_Console` 读 `stat_data` 后写入 79 个 `data-field` DOM 节点，并挂接 3 个原地微编辑写回点 `location`/`time`/`affection`）。

| 核心字段域 / 字段 | `[InitVar]` | `Zod Schema` | WB 更新规则/格式 (idx=0,2,616) | WB EJS / 公共函数 / 导演 (idx=1,3,5,6,7,8,615,617,618) | `XBW_Opening` | `XBW_Console` | `XBW_Phone` | 状态栏正则 (`RX[1]`) & 其他正则 |
|---|---|---|---|---|---|---|---|---|
| `元数据.身份锁定` / `最后更新` | I | R/W(默认) | 禁 AI 写 | P(整域隐藏) | **R/W**(锁开局) | **W**(`最后更新`) | — | — |
| `元数据.异域来客配置` | — | **剥离!** | — | P(整域隐藏) | **W**(L4996) | R(兜底读) | R(兜底读) | — |
| `身份.{姓名,性别,年龄,性格,来历,目标,地点,衣着,已知信息,关系标签}` | I | R/W + 清理旧键 | 指示 AI 写 | R + P(`开局设定摘要`->`_`) | **W**(开局锁入) | R/W(水合/清理) | R(玩家名/地点) | H(`player` 面板 14 槽) |
| `世界.{作品ID,大版本,小版本,章节号,章节名}` | I | R/W(enum/clamp) | 禁 AI 写 | R(驱动剧透红线/推章开关) + P(加`_`) | **W**(开局选作/章) | **R/W**(跳章/推章/驱动 WB 切换) | R(驱动论坛/委托/抽卡里程碑) | H(`story` 面板 + 顶栏徽章) |
| `世界.地点.{id,显示名}` & `时间点` | I | R/W | 指示 AI 写(`显示名`/`时间点`) | R + `wb_618` 校验时间格式 + P(`id`->`_id`) | **W**(默认/自定义) | **R/W**(含顶栏 `✎` 微编辑) | R(聊天时间戳/上下文) | H(顶栏 + `story` + 微编辑按钮) |
| `世界.模式` | I(`主线`) | R/W(5 枚举) + 自由模式覆写 | 驱动分支规则 | R(自由/主线/性爱分支) + P(加`_`) | **W**(开局模式) | **R/W**(模式切换/`syncFreeWorld`) | R(上下文/自由队伍上限) | H(顶栏 `mode` + `storyMode`) |
| `剧情状态.{当前/上一/下一事件节点,长期目标,终止条件}` | I | R/W(自由模式清空`终止条件`) | 指示 AI 写(除`终止条件`) | R + P(`终止条件`->`_`) | **W**(开局锚点) | **R/W**(跳章/推章/章节卡填`终止条件`) | R(LLM 上下文) | H(`story` 面板 6 槽) |
| `剧情状态.{章节可推进,章节推进依据}` | I | R/W(自由模式强`false`) | 指示 AI 判达标置 `true` | R(`wb_0`/`wb_2`/`wb_3`) | W(`false`) | **R/W**(显示推章横幅+推章清零) | — | 控制台内提示横幅 |
| `剧情状态.待处理事件` | I(`{}`) | R/X(离场/锁定清理) | 仅允许 AI `remove` 回执 | **R**(`wb_0/2/3/6/7` 驱动强制导演) + P(隐藏) | W(`{}`) | **R/W/X**(核心引擎：自动挂号高潮/专属事件 + 核销回执) | — | — |
| `剧情状态.已完成角色事件` | I(`{}`) | R/W | 仅兜底允许 `insert` | **R**(`wb_0/2/7` 防重复) + P(隐藏) | W(`{}`) | **R/W**(核销 `角色事件::` 自动记 `true`) | — | — |
| `剧情状态.剧情触发器` | I(`{}`) | R/W(13 子字段) | 指示 AI 维护倒计时/怀孕 | R(`wb_2` 检怀孕触发器) | W(保留) | R(水合显示) | — | H(`storyTriggers`) |
| `角色状态[id].当前在场` / `即时状态` | I(`{}`) | R/W(`布尔值` preprocess) + 自动`已会合` | 指示 AI 显式布尔写 | **R**(决定投影折叠/监视器/导演触发) | **W**(开局同伴/异域) | **R/W**(驱动 WB 详/略切换 + 随行调度) | **R/W**(抽卡入队/待命切换) | H(`presence`/`intimacy` 徽章) |
| `角色状态[id].好感度/信任度/情欲度` & `_阶段` & `当前态度` | — | R/W + **D**(3 个`_阶段`+`当前态度`校验) | 指示 AI 用 `delta`、禁减情欲、禁写`_` | **R**(`wb_5/6/7` 阈值驱动演出) | **W**(开局关系) | **R/W/D**(强制情欲只增不减 + 高潮回落 + `✎` 好感微编辑) | **R**(好感 40/75/90 里程碑送碎片) + **W**(入队初值) | H(好感卡/进度条/微编辑) |
| `角色状态[id].战力基准/折损/御刃者契合度/_战斗力` | — | R/W + **D**(`_战斗力`) | 禁 AI 写 `_战斗力` | R(`wb_617`/`wb_2` 契合度开关) | **W**(从档案取) | **R/W/D**(从世界书回填 + 切形态更新) | **W**(抽卡初值) | H(`combatPower`/`affinity`) |
| `角色状态[id].当前形态/可用形态/已装配晶片` | — | R/W(trim/去重) | 指示切形态禁清好感 | R(`wb_1/3/8`) | **W**(异域多形态) | **R/W**(手动/AI 切形态 + 同步 WB + 派发 `xbw:form-changed`) | **R/W**(抽卡写入英文ID + 监听形态事件同步头像) | H(`formSwitchSlot`/`equippedChipBadge`) |
| `角色状态[id].私密档案._总高潮次数` & `性爱日志` | — | R/W(仅 clamp，**不自动汇总**) | 禁 AI 写 `_总高潮次数` | R(`wb_2/6`) | — | **W**(高潮回执核销时 `_总高潮次数` +1；支持 UI 删除日志) | W(入队空初值) | H(`sexLogSummary`/`sexLogs`) |
| `角色状态[id].初始装备已载入` / `详细版优先` | — | R/W | 禁 AI 写 | P(隐藏不发给 AI) | W(`false`/`true`) | **R/W**(从 123 条 WB 解析并一次性发初始装备/资金) | W(`false`) | — |
| `持有.{金钱,硬通货,资产,装备,背包,素材}` | I(1500/0/0/10) | R/W(clamp) | 指示 AI 维护+禁重算终端转账 | R + P(过滤 `_隐藏`) | **W**(开局物品) | **R/W**(钱包/背包 UI + 统一原子记账 API + 货币微编辑) | **R/W**(抽卡扣碎片/复抽补信用点/委托发奖/转账结算) | H(`inventory` 面板 + `playerHoldings`) |
| `持有._收支账本` | I(`[]`) | R/W(截断最近 10 条) | 禁 AI 写 + 防重算凭据 | R(发给 AI 防重算) | W(截断 10) | **W**(货币变动追加) | **W**(转账/抽卡/委托追加“终端已结算”) | H(背包面板内嵌流水) |
| `持有._终端托管` | 无 | R/W(`.optional()`) | 禁 AI 写 | P(隐藏不发给 AI) | — | — | **R/W/X**(玩家发出转账先扣入托管，收款/退回原子消单，加载时崩恢复) | — |
| `能力.{能力条目,当前限制}` | I(`{}`) | R/W | 指示 AI 维护 | R + P(过滤 `_隐藏`) | **W**(开局能力) | R(水合显示) + X(清旧 `战斗力层级`) | — | H(`playerAbilityList`/`abilityList`) |
| `世界线.*` | I(`存在且顶替`) | R/W(4 枚举) | 禁 AI 改 3 个锁定位 | R(`wb_617` 4 模式分支) + P(3 键加`_`) | **W**(开局模式) | **R**(决定男主条目屏蔽/扮演本人屏蔽) | — | H(`worldlineChanges`/`playerOriginalProtagonist`) |
| `控制.*` | I | R/W + 自由模式联动覆写 | 禁 AI 写 | P(整域隐藏；`wb_617` 读 `散落地点`、`跨作品启用`、`兽形情欲启用`；`wb_1/2/5/6/7/615` 读 `兽形情欲启用`、`自由模式`、`详细角色上限`、`手动固定详细角色`) | **W**(开局写入) | **R/W**(控制面板直接改写 + 驱动 646 条 WB 开关) | R(`跨作品启用`/`兽形情欲启用`/`自由模式`) | — |
| `chatMetadata.xbw_phone_state` | — | — | — | **R**(`wb_8` 读待觉醒/随行/待命/待同步动态/联系人) | — | R(未读红点/随行名单) | **R/W**(全权维护 + 三写备份) | `RX[7]/[8]/[12]` 配合处理委托/见闻坛标签 |

---

## 3. 契约漂移与一致性缺陷

### 3.1 严重/高风险缺陷（运行期真实失效或破坏契约）

| 编号 | 缺陷名称 | 精确来源位置 | 现象与影响（大白话） |
|---|---|---|---|
| **D-01** | **小手机获取激活世界书恒返回空数组（实锤 Bug）** | `XBW_Console` L13978 (`readWorldbookCached(name, force)`) & L18881-18888 (`getActiveWorldbookEntries`); `XBW_Phone` L8571-8592 (`getActiveWorldbookDigest`) | `XBW_Console` 暴露给小手机的 `getActiveWorldbookEntries()` 写成了 `await readWorldbookCached(false)`，漏传了第一个参数 `name`（世界书名）。因为 `readWorldbookCached` 第一行就是 `if (!name) return []`，它既不报错也不走 `catch` 兜底，永远直接返回 `[]`。导致小手机发私聊/群聊/论坛 LLM 请求时，提示词里的“当前激活世界书参考”**永远是空的**。 |
| **D-02** | **抽卡部署多形态异域来客往 `已知信息` 塞 Number，违反 Zod 类型契约** | `XBW_Phone` L6844-6845 (`knownInfo.wbProId = guestForm.wbProId`, `wbLiteId` 均为数值 `1365~1376`) vs `Zod` L446 (`已知信息: z.record(z.string(), z.string())`) | `DEFAULT_GUEST_REGISTRY` 里 `wbProId` 和 `wbLiteId` 全是 JS Number。小手机把它们直接写进 `角色状态[id].已知信息`，但 Zod 要求 `已知信息` 的值必须全是 String。下一轮 MVU 跑 Zod 校验时会直接类型不匹配（报错或被 MVU 容错回退清空 `已知信息`）。 |
| **D-03** | **跨章过渡提示双重注入** | `XBW_Console` L13341-13372 (`resolvePromptInjectApi` + `syncTransPromptInjection`) | 跳章/推章后注入 `_trans_prompt` 时，写了两个并列的 `if (api.inject)` 和 `if (api.setExtensionPrompt)`（对比 `XBW_Phone` L11156-11168 正确写了 `if ... else if`）。在装有酒馆助手的 SillyTavern 里两者同时存在，导致同一段过渡提示在 depth=1 被注入两遍，白占上下文。 |
| **D-04** | **`XBW_Opening` 与 `XBW_Console` 竞态劫持 `HOST.Mvu` 且行为不一致** | `XBW_Opening` L2071-2147 vs `XBW_Console` L4101-4208 | 两个脚本启动时都在 `HOST.Mvu` 上挂猴子补丁重写 `getMvuData`/`replaceMvuData`，通过 `mvu.__xbwHostBridgeInstalled` 先到先得。但 Opening 的版本每次 `replaceMvuData` 都无条件 `await context.saveChat()`（阻塞式全量保存）且兜底对象缺 `__xbwFallback` 标记；Console 版做了非阻塞优化。由于脚本列表顺序 Opening 在 Console 之前（index 1 vs 2），**大多数时候其实是老版阻塞实现赢了竞态**。 |

### 3.2 Schema 与写入方之间的契约漂移

| 编号 | 漂移字段 / 规则 | 涉及位置 | 具体不一致表现 |
|---|---|---|---|
| **D-05** | `元数据.异域来客配置` 未进 Zod Schema | `XBW_Opening` L4996 写；`XBW_Console` L2117 & `XBW_Phone` L5307 兜底读；`Zod` L474-479 未声明 | `BaseSchema.元数据` 只有 4 个键且未开 `.passthrough()`。Opening 写进 `stat_data.元数据.异域来客配置` 的数据，会在下一次 MVU Zod 校验时被无声抹掉；功能目前全靠 `chatMetadata.xbw_opening_guest_v1` 撑着。 |
| **D-06** | `角色状态[id].多形态支持` / `突破阶` 未进 Zod Schema | `XBW_Phone` L6898、L6901 写；`Zod` L410-449 未声明 | 小手机抽卡写入的这两个字段在下次 MVU 校验时都会被 Zod 剥离。 |
| **D-07** | `当前形态` / `可用形态` 值格式分裂（中文名 vs 英文 ID） | `XBW_Opening` L5018-5019 & `XBW_Console` L2038-2044（写中文显示名如 `'卡提希娅'`）vs `XBW_Phone` L6896-6899（写英文 ID 如 `'cartethyia'`） | 依赖 `XBW_Console.normalizeCommittedMvuState()`（L3856-3863）在提交网关里事后擦屁股翻回中文；若未来绕过 Console 网关或新增形态不在 `MULTI_FORM_GROUPS`，就会出现中英混杂。 |
| **D-08** | `XBW_Phone` 写入的 `当前态度` 不合 Zod 5 段正则 | `XBW_Phone` L6867-6868（2 段/缺 `边界：` 的 4 段）vs `Zod` L166 (`ATTITUDE_FORMAT_RE`) | 每次抽卡建档写的自定义态度都会被 Zod 当场否决，静默覆盖成 `好感度=15（留意）` 的默认通用模板。 |
| **D-09** | `持有.金钱` 兜底初值分裂 & `兽形情欲启用` 开局取反风险 | `[InitVar]`/`Zod`/`Opening`/`Console` 默认 `金钱=1500` vs `XBW_Phone` L5865/L5941/L5983/L11403 兜底 `金钱=0`；`XBW_Opening` L4823 `Boolean(statData.控制?.兽形情欲启用)` | 若遇空白 `stat_data`，Phone 兜底会少 1500 信用点；Opening L4823 没像同段 `跨作品启用 !== false` 那样判默认 `true`，缺失时会意外把默认开启的 `兽形情欲启用` 翻成 `false`。 |
| **D-10** | `世界.模式 = '性爱场景'` 在自由模式下被强制覆盖 | `Zod` L565-569 & `XBW_Console` L3749 | Zod 枚举允许 `'性爱场景'`，但只要 `控制.自由模式 === true`，`finalizeState` 与 `syncFreeWorld` 都会强行把 `世界.模式` 改回 `'自由模式'`，导致自由模式里切 `'性爱场景'` 无效（仅单角色的 `即时状态.性爱进行中` 生效）。 |
| **D-11** | 高潮 / 专属事件“同回合离场”吞核销竞态 | `Zod` L595-623 vs `XBW_Console` L3590-3634 | 如果某角色在同一轮里既演完了高潮/专属事件、又在同轮把 `当前在场` 改成了 `false`，Zod `finalizeState` 会直接删掉待处理键，且 Console `reconcilePendingClimaxEvents` 里的 `if (!isMilestonePresent(record)) return` 也会跳过结算，造成 `_总高潮次数` 漏加、情欲不回落、`已完成角色事件` 漏登记。 |
| **D-12** | `XB2-CHAR-NIA-001` 专属事件与高潮模板不对称 | `wb_6` L68-107（24 位女主）vs `wb_7` L167-192 & `XBW_Console` L1600-1603（25 位女主、74 事件） | 其余 24 位女主都有 3 幕专属事件（`aff_60`/`aff_85`/`des_50`）+ 专属高潮剧本；唯独 `XB2-CHAR-NIA-001` 缺 `des_50` 且在 `wb_6._CLIMAX_PROFILES` 中缺失，但 `wb_6._HEROINE_ALIASES`（L105）仍把 `'尼娅'` 映射给它导致查出空串（原年龄锁定策略撤除后留下的半截改动）。 |
| **D-13** | EJS 内联兜底函数多处漂移 | `wb_615 公共函数` vs `wb_0`/`wb_1`/`wb_2`/`wb_3`/`wb_5`/`wb_6`/`wb_7`/`wb_8`/`wb_617`/`wb_618` | 一旦 `公共函数`（`@@generate_before`）因宿主插件顺序或版本未先执行，各条目自带的兜底逻辑行为不一：`wb_0/2/3/5/6/7/8/617` 的 `_read` 缺 swipe/continue 回退与 `getMessageVar`；`wb_618` 的 `_visibleState` 兜底缺自由模式 >8 人压缩与离场 11 项来历保留；`wb_1` 的在场判定缺 `公共函数` 里的离队关键词正则排除。 |

### 3.3 孤儿变量、僵尸标签与历史残留清单

| 类型 | 精确名称 | 出现位置 | 诊断结论 |
|---|---|---|---|
| **已定义但 0 写入（且会被 Zod 剥离）** | `_隐藏` | `wb_1`、`wb_615`、`wb_618` 的 `_dropHiddenMap` | 5 个脚本 0 处写入，Zod 4 个子 Schema 全未声明；即便手动注入也会被 Zod 剥离，属彻底的幽灵过滤逻辑。 |
| **Zod 声明但已被废除的残留字段与桩函数** | `角色状态Schema.年龄或外观年龄`、`年龄`；`HARD_DESIRE_LOCKED_CHARACTER_IDS = Set([])`；`isProtectedAge()`、`isProtectedPlayer()`、`_young()` | `Zod` L127-135, L186, L424-425；`XBW_Console` L1716-1724；`wb_0/1/2/3/5/6/7/615/618` | 早期“未成年情欲锁”废除后的空壳代码，仍残留在 Zod、Console 与 9 条世界书 EJS 中增加维护噪音。 |
| **无引导提示词、无对 AI 隐藏的孤儿演出正则** | `<xbw_cg title="...">...</xbw_cg>` | `RX[10] [插图]纯CSS可折叠内嵌CG图卡`（2,816 B）；`XBW_Console` L9356（仅 1 处清洗文本时顺手剥除） | 全 646 条世界书 0 处教 AI 使用 `<xbw_cg>`，且 `RX[7]` 对 AI 隐藏过往控制标签的列表里**漏了 `xbw_cg`**。 |
| **全量失效的 Route-B 剧情节点引擎** | `story-event`、`story-node`、`syncEventToNode()`、`enforceEventNodeSync()`、`XB2_MINIMUM_EVENT_BY_NODE` | `XBW_Console` L1872-1877, L14368-14445, L15907-15955 | 全 7 部作品都已加入 `ROUTE_A_SANDBOX_WORKS`，646 条世界书中 0 条 `story-event` / `story-node` 条目，整套自动对齐节点逻辑永不触发。 |
| **仅剩历史兼容读/删的废弃路径** | `持有.{货币,武器,道具,收支账本}`、`能力.战斗力层级`、`控制.战斗力结算版本`、`身份.{外貌,身体资料,私密档案,性爱日志}`、`角色状态.__player__`、`世界.{当前地点,当前区域,位置}`、`玩家.姓名`、`世界线.{原著主角是否存在,顶替所有原著主角,跨作品启用}` | `XBW_Opening` L4785, L4812-4814, L4828, L4866, L4914-4916；`XBW_Console` L5761-5776, L15392, L15627-15638；`XBW_Phone` L7156, L11042-11044, L11405-11407, L14173, L19769, L19896 | 注意 `XBW_Phone` L11407 在委托发奖兜底里甚至还会写回 `if (s.持有.货币 !== undefined) s.持有.货币 = s.持有.金钱`。 |

### 3.4 世界书动态开关机制全景（505 条默认禁用条目如何被激活？）

经脚本实测，`ccv3.raw.json` 全部 **646 条**世界书（141 启用 + 505 禁用）100% 落在 `XBW_Console.nameMeta()`（L14046-14156）+ 快捷选项分类下，**0 条未识别、110 对本体角色与 12 对异域角色 100% 详略成对**：

| 分类 (`nameMeta.kind`) | 总数 | 基线启用 | 基线禁用 | 动态开关控制器与激活条件 |
|---|---:|---:|---:|---|
| `system` (`[本体][变量\|剧情]`) | 15 | 12 | **3** | **不受 `autoSwitchWorldbook` 控制**。3 条禁用项为：`id=4 [InitVar]`（MVU 引擎按注释名静态读取，刻意禁用避免进 prompt）、`id=1362/1363 额外模型*`（仅用户开 MVU 额外模型模式时手动启用） |
| `quick-options` (`[本体][交互]`) | 1 | 1 | 0 | `XBW_Console.setActionOptionsEnabled()`（L9543）通过 `updateWorldbookWith` 单独开关，与「快捷选项」抽屉按钮双向同步 |
| `character-detailed` (`[角色·详]`) | 110 | 3 | **107** | `XBW_Console.autoSwitchWorldbook()`（L16611）按以下优先级动态启停：<br>① 拦截器 `characterGroupBlocker()`：世界线排斥（`ALL_MALE_PROTAGONIST_IDS` 8 人 / 扮演本人）、跨作品关闭（`控制.跨作品启用=false`）、跨时代互斥（`ERA_VARIANT_GROUPS` 15 组，自由模式豁免）、多形态非激活态（`MULTI_FORM_GROUPS`）；<br>② 手动模式：`控制.世界书条目覆盖[id]`（`'强制关'` > `'永久Pro'` > `'强制开'` > `控制.手动固定详细角色` > `'自动'`）；<br>③ 自动详版名额：受 `控制.详细角色上限`（1~8，默认 3）限制，优先选 `角色状态[id].当前在场===true` 者，余槽按离场粘性队列 `xbw_worldbook_ctrl.stickyQueue`（0~5 轮）+ 同作 + `详细优先` + 最近 6 楼提及排序补位；**命中详版时自动开 `[角色·详]` 并关 `[角色·略]`** |
| `character-brief` (`[角色·略]`) | 110 | 95 | **15** | 与 `[角色·详]` 互斥配对：通过拦截器但未入选详版的角色开 `[角色·略]`、关 `[角色·详]`；被拦截器挡掉的角色详略全关。*(注：基线静态禁用 15 条 = 3 详版替换[焰/托拉/光] + 1 男主[XB2 莱克斯] + 11 时代变体；但另有 8 条男主/伊拉时代变体[XB1 修尔克/XB3 诺亚/TORNA 阿德尔/FR 马修/TORNA 劳拉/霞/米哈伊尔/米诺斯]在基线静态为 `enabled:true`，会在首次 `autoSwitchWorldbook` 运行时自动关闭)* |
| `guest-detailed` & `guest-brief` (`[异域][角色]`) | 24 (12+12) | 0 | **24** | **三路联控**：<br>① 开局锁定时 `XBW_Opening.applyOpeningGuestWorldbook()`（L5075）按硬编码 UID（`1365~1388`）把 `mode==='starter'` 的初始形态详版打开，其余全关；<br>② 局内切形态时 `XBW_Console.syncWorldbookEntriesForForm()`（L2230）按 `wbProId/wbLiteId` 切换目标形态详版并关闭其他形态；<br>③ 常规轮次由 `autoSwitchWorldbook()` 依据 `chatMetadata.xbw_opening_guest_v1`（`disabled` 则拦截）及在场/多形态状态维护详略 |
| `story-chapter` (`[章节]`) | 67 | 1 | **66** | `autoSwitchWorldbook()` -> `storyEntryVisible()`（L15933）：仅当非自由模式、同 `世界.作品ID` 且 `章节号 === 当前章节号` 时开启（默认仅 `XB2-C01` 开启） |
| `location` (`[地点]`) | 119 | 10 | **109** | `storyEntryVisible()`：同 `世界.作品ID`；自由模式全开，非自由模式要求正文 `首次可见：Cxx` / 注释 `·Cxx` `<= 当前章节号`（无章节标记则全程开） |
| `map-edge` (`[连线]`) | 75 | 3 | **72** | 同 `location`（同作 + `<= 当前章节号`，自由模式全开） |
| `resource` (`[资源]`) | 86 | 8 | **78** | 同 `location`（同作 + `<= 当前章节号`，自由模式全开） |
| `world-rule` (`[规则]`) | 39 | 8 | **31** | 同 `location`（同作 + `<= 当前章节号`，自由模式全开） |
| **合计** | **646** | **141** | **505** | 全部由 `Tavern Helper` 的 `getCharWorldbookNames` / `rebindCharWorldbooks` / `getWorldbook` / `updateWorldbookWith` 在 `boot`、`CHAT_CHANGED`、`VARIABLE_UPDATE_ENDED`、`GENERATION_ENDED`、跳章/推章、切形态、开局锁定时触发 |

---

## 4. 高耦合点与脆弱联动清单

### 4.1 “牵一发而动全身”枢纽字段（Top 8）

1. **`世界.作品ID` + `世界.章节号`**：同时驱动 ① 646 条世界书中 386 条章节/地点/连线/资源/规则的启停；② 15 组跨时代角色互斥；③ `wb_0`/`wb_2`/`wb_3` 的章节终止条件与推章提示开关；④ `wb_6`/`wb_7` 的 6 处防剧透红线分支；⑤ `wb_617` 的本地视角与 XBX 平行宇宙边界；⑥ `XBW_Phone` 的论坛板块、委托池、朋友圈与首达第 2+ 章碎片里程碑；⑦ 状态栏作品主题色与徽章。
2. **`控制.自由模式` + `世界.模式`**：两处双写联动（Zod + Console 强同步），一旦开启自由模式，直接改变世界书开关逻辑（全开地点/规则、关章节卡、解除跨时代互斥）、改写 `<status_current_variables>` 的拥挤压缩策略（>8 人在场）、改写 `wb_2`/`wb_3`/`wb_617` 提示词规则、启用 `散落地点` 幕后线索、关闭跳章/推章面板，并锁死 `世界.模式 = '自由模式'`。
3. **`角色状态[id].当前在场` + `即时状态.据点待命`**：既是世界书 `[角色·详]`/`[角色·略]` 切换和粘性队列刷新的主信号，也是 `<status_current_variables>` 17 字段折叠的开关、在场监视器（`wb_5`）与事件导演（`wb_6`/`wb_7`）的准入门槛，还会在 `Zod.finalizeState` 中自动改写 `已知信息.接触进展 = '已会合'`。
4. **`角色状态[id].情欲度` + `剧情状态.待处理事件` + `剧情状态.已完成角色事件`**：横跨 4 层（AI 输出 `delta` -> `XBW_Console` 拦截并强制只增不减 + 达 100/阈值挂号 -> 4 条世界书 EJS `wb_0/2/6/7` 读取挂号键生成回执指令 -> AI 下一轮 `remove` 回执 -> `XBW_Console` 监听 `VARIABLE_UPDATE_ENDED` 核销并回落情欲/累计 `_总高潮次数`/记已完成）。任何一环改名或跳过都会造成高潮死循环或永久不触发。
5. **`持有._终端托管` + `持有._收支账本`**：小手机转账采用“两阶段托管（发出扣款入 `_终端托管` + 写 `｜终端已结算` 账本 -> 对方收款/退回原子消单）”+ `wb_2`/`wb_8` 提示词防重算约束。若改写账本文案格式或清掉 `_终端托管`，AI 会重复扣钱、小手机重开无法恢复未结转账。
6. **`角色状态[id].当前形态` + `可用形态`**：牵动 `XBW_Console` 的 `MULTI_FORM_GROUPS` 自动覆盖 `显示名/身份标签/战力/身体/衣着`、触发 `syncWorldbookEntriesForForm` 切世界书 UID、派发自定义 DOM 事件 `xbw:form-changed` 通知 `XBW_Phone` 同步联系人头像与当前形态。
7. **`控制.兽形情欲启用`**：横跨 Zod、Console、Phone、以及 9 条世界书 EJS，靠复制在 **8 处**的 19 个硬编码 ID 集合 + 相同正则 `/诺彭|巨神兽|兽型|兽形|人造刃/` 保持一致。
8. **`元数据.身份锁定` + `[XBW_OPENING]`**：开局锁定的唯一门闩，决定是否销毁 `#xbw-opening-mount`、是否允许写入初始状态与异域世界书。

### 4.2 严重硬编码复制清单（改一处漏一处就漂移）

- **`NON_HUMAN_DESIRE_CHARACTER_IDS`（19 个 ID）**：原样复制在 **8 处**（`Zod`、`XBW_Console`、`wb_1`、`wb_5`、`wb_6`、`wb_7`、`wb_615`、`wb_618`）；配套正则 `/诺彭|巨神兽|兽型|兽形|人造刃/` 出现在 **11 处**。
- **`GUEST_REGISTRY` 与硬编码世界书 UID（`1365~1388`）**：在 `XBW_Opening`、`XBW_Console`、`XBW_Phone` 三个脚本里各维护一份完整表！**重排或增删世界书条目改变 `id` 会直接炸掉异域来客开关与切形态**。
- **25 位女主 / 74 幕专属事件表**：`XBW_Console.CHARACTER_EVENT_REGISTRY`（决定挂号）与 `wb_7._EVENTS`（决定演出剧本）分处两地，必须保持 key/metric/min 100% 一致；`wb_6._CLIMAX_PROFILES`（24 位）与 `_HEROINE_ALIASES`（`wb_6`/`wb_7` 两份）也需联动维护。
- **好感/信任/情欲分段与 `ATTITUDE_FORMAT_RE`**：在 `Zod`、`XBW_Opening`、`XBW_Console`、`XBW_Phone`（L7024-7036 另有独立数组版）多处重复定义。
- **7 部作品配置（章节数/默认地点/时间起点）**：在 `XBW_Opening`、`XBW_Console`、`wb_0`/`wb_2`/`wb_3`（`_maxChapters`）多处重复定义。

### 4.3 隐式协议、标签与正则脆弱耦合清单

| 协议 / 通道 | 生产方 | 消费方 | 脆弱点与缺口 |
|---|---|---|---|
| `[XBW_OPENING]...[\/XBW_OPENING]` | `XBW_Opening` 拼用户首楼消息 | `XBW_Opening.parseOpeningMessage()` 按行冒号 + `\|` 解析 | 依赖固定中文行前缀（如 `作品ID：`、`版本与章节：`、`异域来客：`），且**没有任何正则对 AI 隐藏这段用户首楼文本**（刻意留给 AI 当开局提示） |
| `[XBW_PHONE_REQ]` & `[XBW_PHONE_NO_TOOLS]` | `XBW_Phone` 注入到小手机 LLM 请求首条消息 | `XBW_Phone.installPhoneToolCallUnwrapBridge()` **全局劫持宿主 `fetch`** 拦截 `/api/backends/chat-completions/generate`，剥离 tool 定义并把 OpenAI/Gemini/Claude SSE 里的 `tool_calls` 解包成 `<xbw_tool_out>` / `<xbw_tool_context_only/>` | 极高宿主耦合：SillyTavern 路由变动、反向代理格式变化、或其他插件同样 monkey-patch `fetch` 都可能打断小手机回复 |
| `<StatusPlaceHolderImpl/>` + 79 个 `data-field` | AI 按 `wb_0` 输出在每楼末尾 + `first_mes` | `RX[0]` 对 AI 隐藏、`RX[1]` 渲染 16.8KB 纯 HTML 壳 -> `XBW_Console` 通过 MutationObserver + 定时刷新把 `stat_data` 水合到 79 个 `data-field` 并绑定 7 个 action / 3 个 micro-edit | `RX[1]` 与 `XBW_Console` 通过 79 个 `data-field` 名称与 CSS 类名强绑定；改 HTML 属性名必炸水合 |
| `<UpdateVariable>` / `<Analysis>` / `<JSONPatch>` | AI 按 `wb_0`/`wb_616` 输出 | MVU 引擎解析执行；`RX[2]` 对 AI 隐藏（**`runOnEdit: false`!**）；`RX[3]`/`RX[4]` 前台折叠美化 | `RX[2]` 未勾 `runOnEdit`，若玩家手工编辑含 `<UpdateVariable>` 的旧楼层需留意 prompt 过滤时机 |
| `<xbw_msg>` / `<xbw_call>` / `<xbw_log>` | AI 按 `wb_8` 输出（或小手机导出 `<xbw_log>`） | `XBW_Phone` DOM 水合为内联短信卡/折叠记录卡 + 双向写入 `phoneState` + 触发角色主动发私信；还含 ST 1.19.1 DOMPurify 剥标签后的回填逻辑（L20880） | **`RX[7]` 未对 AI 隐藏过往楼层的 `<xbw_call>`**（若模型看到旧楼层 `<xbw_call>` 可能产生模仿噪声；好在 `phoneState.firedCallHashes` 防了重复触发） |
| `<xbw_bounty_done>` / `<xbw_forum_seed>` | AI 按动态注入的委托大纲 / `wb_8` 输出 | `XBW_Phone` 扫描最近 10 楼自动发奖（带 `settledLocks` 幂等锁）或生成论坛帖；`RX[8]` 渲染勋带、`RX[12]` 前台隐藏 `forum_seed`、`RX[7]` (`minD=1`) 对 AI 隐藏过往楼层 | `RX[7]` 的 `minD=1` 保留了最新 1 楼不隐藏，属于刻意设计；但若开 `RX[11] [杀八股]`，需确保其保护正则同步覆盖全部控制标签 |
| `<xbw_options>` / `<selection>` | AI 按 `wb_621` 输出 | `RX[13]` 渲染默认折叠胶囊、`RX[7]` (`minD=1`) 对 AI 隐藏、`XBW_Console` 解析进「快捷选项」抽屉 | `RX[11] [杀八股]` 白名单只保护了 `selection`，**漏保护了 `xbw_options`**（用户若开启默认关闭的 `[杀八股]`，可能误伤选项文案） |
| `<aegis_whisper>` / `<monado_vision>` | AI 按 `wb_3` 可选输出 | `RX[6]` 渲染可展开微章、`RX[7]` (`minD=1`) 对 AI 隐藏 | 同上，`RX[11]` 只保护了 `.xbw-whisper-head`，未保护正文 |
| 世界书注释 & 正文隐式文本协议 | 646 条世界书文本 | `XBW_Console.nameMeta()` / `entryMeta()` / `parseWorldbookStarterLoadout()` / `worldbookSection()` | 强依赖注释前缀正则（`[本体][XB2][角色·详]ID_名`、`[异域][角色][详版]...`）及正文里的 `人物ID：`、`首次可见：Cxx`、`详细优先：`、`阶段差异表`、`初始装备与背包`（123 条角色条目）格式 |
| 外部 CDN 运行时加载 | `MVU` 脚本[0] & `Zod` 脚本[3] | 浏览器启动时动态 `import()` / `fetch()` | `Zod` 配了 5 个 jsDelivr 镜像容灾（锁定 `StageDog/tavern_resource@0.3.451`），但 **`MVU` 加载器只写死了单个 `testingcf.jsdelivr.net`（未锁版本 `@latest`）**，国内/校园网或上游变更时单点失效 |
| 跨脚本全局总线 & 自定义事件 | `XBW_Console` / `XBW_Phone` / `XBW_Opening` | 挂在 `HOST`（父窗口）上的 `__XBW_CONSOLE__`、`__XBW_PHONE__`、`__XBW_OPENING__`、`__XBW_GUEST_REGISTRY__`、`__XBW_MEDIA_CACHE__`；事件 `xbw:form-changed`、`xbw:phone-unread`、`luker:regex-runtime-scripts-changed` | 三脚本彼此通过 `HOST.__XBW_*` 弱引用互调，启动先后顺序不确定（全靠 `setTimeout` 轮询重试与可选链兜底） |

---

## 5. 面向下一阶段改版的重构风险提示

### 5.1 动刀前必须先补的保护（P0 红线）

1. **先建一套“跨模块单一事实源（Single Source of Truth）”构建校验，再改任何字段/ID**：
   - 严禁手改任何角色 ID、异域来客世界书 UID（`1365~1388`）、`NON_HUMAN_DESIRE_CHARACTER_IDS`、专属事件表或 `data-field` 名称。下一阶段进入源码工程化后，必须把这些共享表抽成唯一配置文件（由构建脚本编译/注入到 Zod、Console、Phone、Opening 与 EJS），并用自动化脚本校验 0 漂移。
2. **绝不轻易修改 646 条世界书的注释命名格式与正文锚点键**：
   - `XBW_Console` 的 `nameMeta()`、`entryMeta()`、`parseWorldbookStarterLoadout()` 直接用正则啃世界书注释和正文。改注释前缀格式 = 整套 505 条自动开关瘫痪；改 `初始装备与背包` 标题 = 123 个角色开局发不出装备。
3. **修改 `stat_data` 字段前，必须先跑通“MVU 写入 -> Zod 校验 -> EJS 投影 -> 状态栏水合 -> 刷新重进”闭环**：
   - 凡要持久化在 `stat_data` 里的字段（如 `元数据.异域来客配置` 或新增的突破/形态元信息），**必须先加进 Zod Schema**，否则会在下一轮被 Zod 静默吃掉；而凡加了 `_` 前缀的键，必须分清是“真 `_` 键”还是“仅给 AI 看的投影伪 `_` 键”，并在 `wb_2`/`wb_616` 同步登记。
4. **保护 MVU 写入序列化与防串档机制（`commitMvuChanges` + `captureMvuTarget` + `XBW_STALE_TARGET`）**：
   - 三个脚本并发改 `stat_data`（尤其是小手机转账/抽卡 + 控制台微编辑 + MVU 回合更新），目前全靠 `XBW_Console.commitMvuChanges` 的 Promise 串行链和切档校验保命。重构时绝对不能让任何脚本绕过统一提交网关直写 `message.variables`。

### 5.2 优先止血清单（P1：投入极小、收益立竿见影的实锤 Bug 修复）

1. **修复 `XBW_Console.getActiveWorldbookEntries()`（1 行修复）**：先 `const wbName = await resolveWorldbookName();` 再调用 `readWorldbookCached(wbName, false)`，立刻恢复小手机 AI 的世界书参考注入。
2. **修复 `XBW_Phone` 抽卡部署写入违反 Zod 契约**：停止把 Number 类型的 `wbProId`/`wbLiteId` 写进 `已知信息`（或改为 String / 仅存在 `phoneState`），清理或向 Zod 声明 `多形态支持`/`突破阶`，把部署时的 `当前形态`/`可用形态` 统一为中文显示名，把初始 `当前态度` 补全为标准 5 段格式。
3. **修复 `XBW_Console.syncTransPromptInjection()` 双重注入**：将第二个 `if (api.setExtensionPrompt)` 改为 `else if`，避免 `_trans_prompt` 注入两份。
4. **消除 `installMvuHostBridge()` 双脚本竞态**：只保留 `XBW_Console` 一处实现，或让 Opening 与 Console 共用完全一致的非阻塞实现并补齐 `兽形情欲启用 !== false` 判定。
5. **给 `MVU` 加载器补多镜像容灾 + 锁定版本**（对齐 `Zod` 的 5 镜像策略），避免单点 CDN 波动导致整张卡变量系统瘫痪。

### 5.3 适合优先瘦身与解耦的方向（P2：大幅降低后续维护成本）

1. **拆分 `XBW_Console`（956 KB）与 `XBW_Phone`（1.12 MB）的静态数据壳与逻辑层**：
   - 两个脚本超过一半体积是内置视觉图床 URL 表、角色立绘资产表、论坛/委托/朋友圈静态文案、内嵌 CSS。进入源码工程后拆分为模块 + 构建打包，既方便改版又大幅降低单文件认知负担。
2. **清理已证实的死代码与幽灵机制**：
   - 移除 Route-B `story-event`/`story-node` & `syncEventToNode` 死代码；
   - 移除 9 处恒 `false` 的未成年锁定桩函数与 `年龄`/`年龄或外观年龄` 废弃角色字段；
   - 明确处置 `_隐藏`（要么进 Zod 并做 UI 入口，要么从 3 条 EJS 彻底删除）与 `<xbw_cg>`（要么补进提示词与 `RX[7]` 隐藏规则，要么下线 `RX[10]`）；
   - 补齐 `XB2-CHAR-NIA-001` 的 `des_50` 与 `wb_6` 高潮剧本（或从 `_HEROINE_ALIASES` 明确豁免），消除不对称。
3. **收敛 10 条 EJS 的内联兜底与 8 处非人名单**：
   - 将构建期共享片段注入到 `公共函数` 及必要兜底中，杜绝手改一处忘改另外七处的漂移。
4. **明确 `stat_data` 与 `chatMetadata` 的边界**：
   - 审视“开局异域配置 / 跳章备份 / 世界书永久 Pro”是否应统一收口至单一命名空间（例如统一的 `chatMetadata.xbw_runtime_v1`），并给小手机 `fetch` 拦截桥加上可观测降级提示，避免宿主升级时静默失灵。
