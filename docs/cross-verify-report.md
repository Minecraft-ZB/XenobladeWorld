# XenobladeWorld XB2 / 黄金之国伊拉 译名修正、立绘与描述闭环交叉验证及构建报告

- **验证角色**：`w-cross-verifier`（独立只读交叉验证 + 打包构建校验，未修改任何 `src/`、`tools/`、`baseline/` 文件）
- **上游收口依据**：
  - `docs/audit-portraits-descriptions.md`（`@w-portrait-audit`，74 链下载 / 72 图真实视觉看图 + 设定全检）
  - `docs/rename-audit-worldbook.md`（`@w-fix-worldbook`，世界书与基础字段修正台账）
  - `docs/rename-audit-scripts.md`（`@w-fix-scripts`，脚本、立绘映射与稀有异刃卡池修正台账）
  - `.sandbox/rename-plan/master-mapping.json`（权威译名映射与避坑规则）

---

## 一、总结论（先看结论）

- **5 项独立交叉验证 + 视觉审计加测项：100% PASS（0 项 FAIL，0 次打回）**。
- **新版角色卡构建与独立回读核验：PASS**，已原子输出至 `dist/XenobladeWorld.json` 与 `dist/XenobladeWorld.png`，全部 31 个 PNG chunk 独立 CRC32 校验 31/31 通过，`chara === ccv3 === dist/XenobladeWorld.json`（0 字节差异、0 字段/键序差异）。
- **只读基线完整度：PASS**，`baseline/XenobladeWorld-v0.23.2 (2).png` 字节大小与 SHA-256 毫发无损。

> **【边界声明】离线构建与交叉验证通过 ≠ 真实酒馆实机验收**  
> 本报告仅证明源码静态一致性、脚本/正则/EJS 离线语法编译、PNG 封装与字节级往返核验全部通过；**不替代真实 SillyTavern 运行时验收**。涉及开局页交互、MVU/Zod 初始化与变量同步、状态栏渲染、控制台世界书动态开关、小手机抽卡/见闻坛/朋友圈及 `static.wikia.nocookie.net` 经 `images.weserv.nl` 代理拉图等实机行为，仍需在真实 SillyTavern 宿主环境中导入 `dist/XenobladeWorld.png` 完成最终实测。

---

## 二、5 项交叉验证逐项结果总表

| 检查项 | 结论 | 核心量化证据 |
| :--- | :---: | :--- |
| **检查 1｜旧错译残留扫描** | **PASS** | 全量扫描 `src/` 全部 665 个文件（第一批 20 组 + 第二批 19 组 + 彭苏苏/苏苏 + 机莉拉/莉拉 + 审计新查 7 类变体 + 词干补扫 + 稀有异刃 `结`），**白名单外正文、标题、显示名、greeting、forumHandle、朋友圈、开局预设 0 残留** |
| **检查 2｜叠词与范围外误伤扫描** | **PASS** | 全量 665 文件 **0 处人名叠词**；对比只读基线 `ccv3.raw.json`，`xb1/`、`xbx/`、`fc/`、`fr/`、`outworld/` **0 字节改动**，`xb3/` 仅 `XB3-C07` 合理同步 2 处 `波比 -> 花`；全部保护词（`索拉里斯`、`莫里斯·肖松`、`范丹`、`范达姆家`、`洛克`、`尼科尔`、`米科尔`、`泽克尔`、`戈特洛克`、`拉达里斯`、`奥齐克吕鲁斯` 等）**计数与基线 100% 持平** |
| **检查 3｜跨文件一致性与视觉审计闭环** | **PASS** | 46 个目标 ID（92 份详/略世界书）XML 头、`显示名`、`comment`、`contentFile`、`keys` **0 偏差**；默认开局地点在 `[InitVar]`、`03_zod_schema.js`（2 处）、`01_xbw_opening.js`（2 处）、`02_xbw_console.js`（1 处）**100% 逐字一致**；22 位稀有异刃在 Phone 与 Console **22/22 严格 1:1 一致、0 互换 URL、0 环形别名冲突、0 `结` 残留**；`audit-portraits-descriptions.md` 全部 P0/P1 问题 **100% 闭环修复** |
| **检查 4｜代码、正则与世界书结构健康** | **PASS** | 5/5 JS 脚本语法解析通过（含 ESM）；4/4 JSON manifest 合法；646 条世界书与磁盘 `.md` 精确 1:1 对应（0 缺失、0 孤儿、0 `id` 错序、0 `extensions` 31 键序偏差）；`src/card/` 原始 CRLF 与基线 100% 字节一致；`XBW_Console.nameMeta()` **645/646 与基线 100% 持平（0 退化）**；14/14 正则可编译；12/12 EJS 模板可编译 |
| **检查 5｜构建打包与独立回读核验** | **PASS** | `npm run build` 退出码 `0`；独立解析 `dist/XenobladeWorld.png` 31/31 chunk CRC32 通过、`IEND` 正常结尾且尾部 0 冗余字节；`chara === ccv3 === dist/XenobladeWorld.json`（0 字节/字段差异）；只读基线 PNG 大小与 SHA-256 完全一致 |

---

## 三、分项详细核验记录

### 检查 1｜旧错译残留扫描与合法白名单核对
对 `src/worldbook/**`、`src/card/**`、`src/scripts/**`、`src/regex/**`、`src/ui/**` 共 **665 个文件**执行全词表 + 词干扫描，所有非白名单命中数均为 **0**。唯一留存的旧词全部属于明确允许的旧存档兼容白名单或范围外专有名词：

1. **`src/scripts/02_xbw_console.js` 合法旧档兼容白名单**：
   - `MULTI_FORM_GROUPS`（L805–L806）：带显式注释保留 `佩涅玛`、`普内玛` 检索别名，前端显示字段（`label` / `displayName` / `shortLabel`）已统一为 `觉醒圣杯`。
   - `CHARACTER_VISUAL_ASSETS`（L1454–L1540）：保留非冲突旧档兼容别名键（`佩涅玛`、`普内玛`、`托拉`、`珀比`、`波比`、`多罗马克`、`莫拉格`、`邦蒂`、`布利希德`、`布里吉德`、`齐克`、`潘多莉亚`、`阿祖尔达`、`艾盖翁`、`埃该翁`、`雨果`、`胡戈`），防止老存档人物立绘挂空。
   - 状态/剧透过滤正则（L15215–L15223）：带显式注释保留旧档兼容词 `潘多莉亚`、`普内玛`、`米诺斯`、`阿玛尔萨斯`，同时并列加入 `彩歌`、`普涅玛`、`觉醒圣杯`、`米诺奇`、`麦佩尼`。
2. **世界书导演条目合法旧档兼容白名单**：
   - `worldbook/core/plot/0006_id1355_待处理事件导演.md`（L106/109/110/111）与 `0007_id1356_角色专属事件导演.md`（L940/943/944/945）：`_HEROINE_ALIASES` 官中正名置顶，仅在带 `// 兼容旧档检索别名` 显式注释的映射行保留 `莫拉格`、`邦蒂`、`潘多莉亚`、`佩涅玛` 4 个旧名回退键；正文演出剧情与声线均已清零旧错译。
3. **`XB2-CHAR-ZEKE-001` 既有别名**：
   - `0046_id42_XB2-CHAR-ZEKE-001_齐格.md` 与略版 L6 的 `检索别名: 齐克、泽克` 及 `manifest.json` 检索键为基线既有检索别名；正文零星 `齐克`（莱克斯 L91、彩歌 L27–L29）已全部统一为 `齐格`。
4. **`src/scripts/04_xbw_phone.js` 旧档死链自愈列表**：
   - `MULTI_FORM_CANON_FALLBACK`（L637/L647）的 `legacyAvatarUrls` 仅在 L5447 `builtIn` 判定中识别老存档残留的 404 URL 以便自动切换到有效新链，不参与渲染输出。

### 检查 2｜叠词与范围外误伤核验
- **叠词扫描**：全量匹配全部新官中名及其重复变体（含 `X/X`、`X（X）` 形式），**0 处人名叠词异常**（仅有的 3 处正则命中分别为成语 `虎虎生风`×2 与自然列举 `花（花JS/花JK/花JD三态）`×1）。
- **范围外精确比对（对照只读基线 `ccv3.raw.json`）**：
  - `worldbook/xb1/`、`xbx/`、`fc/`、`fr/`、`outworld/` 全部条目内容、标题与检索键与基线 **100% 逐字节一致（0 差异）**。
  - `worldbook/xb3/` 仅 `0522_id518_XB3-C07_第7章_时间重新流动.md` L26 合理同步 2 处 XB2 客串角色名（`尼娅与波比 -> 尼娅与花`、`重获自由的波比 -> 重获自由的花`），其余条目 0 差异。
  - `01_xbw_opening.js` 中 XBX `范丹`（L1730）、FR `范达姆家`（L1824/1833/1837/1876）、FR `尼科尔` / `戈特洛克`（L845）及 `02_xbw_console.js` 中 `索拉里斯`（L273/5576）全部完好无损。
  - 保护词世界书全局计数对比基线全部一致：`索拉里斯 (6=6)`、`莫里斯·肖松 (7=7)`、`范丹 (85=85)`、`洛克 (15=15)`、`尼科尔 (126=126)`、`米科尔 (19=19)`、`泽克尔 (4=4)`、`戈特洛克 (15=15)`、`拉达里斯 (10=10)`、`盖尔尼卡·范达姆 (2=2)`、`莫妮卡·范达姆 (1=1)`、`奥齐克吕鲁斯 (2=2)`。

### 检查 3｜跨文件一致性与视觉审计 P0/P1 闭环核对
1. **46 个 XB2/伊拉角色 ID（39 组角色）世界书与脚本一致性**：
   - 92 份详/略世界书的 `manifest.json` `comment` 后缀、`contentFile` 文件名、`keys`、正文 `<角色档案_* name="...">` 与 `显示名:` **46/46（92/92）全部精确一致，0 失败**。
   - 17 条关联地点/资源条目（如 `虎的藏身处`、`梅勒芙的巨神兽战舰`、`芳·勒·诺伦的半边核心水晶`、`彩歌的半边核心水晶`、`米诺奇的短剑`、`花的武装组件`、`迦具土的火焰鞭`、`绵津见的显现武具（剑盾）`、`XB2-RES-AB-001_花`、`XB2-RES-AB-002_菊`、`迦具土的转生日志` 等）全部同步重命名且无旧名残留。
   - `01_xbw_opening.js`（23 处 diff）、`02_xbw_console.js`（27 处 diff）、`03_zod_schema.js`（2 处 diff）、`04_xbw_phone.js`（27 处 diff）逐块对照基线审查，全部为预期修正，无架构变动、无无关修改。
2. **默认开局地点逐字一致**：
   - `阿尔特斯·云海-青龙-巨神兽船腹-打捞平台-港口作业区` 已在 `[InitVar]`（`0004_id4_世界初始设定.md` ×2）、`03_zod_schema.js`（×2）、`01_xbw_opening.js`（×2）、`02_xbw_console.js`（×1）全部同步，`阿尔特斯·云海-阿祖尔达` 全局 **0 残留**；`XB2-C01` 章节地点基准亦同步为 `青龙`。
3. **22 位稀有异刃 Phone vs Console 1:1 核对（含 7 位错名纠偏）**：
   - `04_xbw_phone.js`（`RARE_BLADE_POOL`，22 条）与 `02_xbw_console.js`（`RARE_BLADE_VISUAL_ENTRIES`，22 条）的 `id`、`name`、`en`、`avatar` **22/22 严格 1:1 一致**，且全部 22 条头像 URL 与只读基线 **100% 相同（0 互换）**。
   - 6 位环形错位异刃 + 视觉审计新发现的 `XB2-BLADE-KORA-001`（`结 -> 石榴`）全部修正：`八重切 (Zenobia)`、`时叶 (Perun)`、`石榴 (Kora)`、`宫比罗 (Dagas)`、`婆娑罗 (Perceval)`、`红莲 (Godfrey)`、`雄黄 (Gorg)`；Console 别名均为 `[官中正名, 英文名]`，**全局别名 0 重复、0 环形冲突、0 `结` 残留**；`greeting` 与 `forumHandle` 均无旧错名。
4. **`docs/audit-portraits-descriptions.md` 全部 P0/P1 加测项闭环核验**：
   - **脚本侧 4 项**：① `XB2-BLADE-KORA-001` 改 `石榴`（PASS）；② `04_xbw_phone.js` `MULTI_FORM_CANON_FALLBACK` 的 `pyra`/`mythra` 404 死链与 `pneuma` 空链全部替换为 Console 同步的 Wikia 头像链、`pneuma.name` 改 `觉醒圣杯`，且 L5447 保留对旧 404 URL 的自愈识别（PASS）；③ `02_xbw_console.js` `CHARACTER_VISUAL_ASSETS` 已补挂 `'XB2-CHAR-FAN-001'` 与 `'芳·勒·诺伦'` -> `HAZE_VISUAL_ASSETS`，且未绑定 `'TORNA-CHAR-AZURDA-001'`、`'XB2-CHAR-MIKHAIL-001'` 与裸名 `'佐田彦'`（PASS；备注：因 `characterVisualFor` 架构保留按裸名兜底查表且按 `master-mapping.json` 需保留 `'青龙'`/`'阿祖尔达'` 键，黄金国青龙若触发裸名回退仍同基线原状，属既有架构边界，不破坏本轮约束）；④ `CHARACTER_FORUM_PERSONAS['XB2-CHAR-ZEKE-001']` 与 `MOMENT_STARTER_BY_WORK.xb2[0]` 零星旧名已清零（PASS）。
   - **世界书侧 5 项**：① `XB2-CHAR-RHYS-001`（利利奥）详/略已彻底修正为古拉人猫耳孤儿少年、0 `嗼`、0 误写诺彭（PASS）；② `XB2-CHAR-COLE-001`（考尔）L31 已修正为麦佩尼唤醒、后与阿德尔并肩作战（PASS）；③ `XB2-CHAR-TATAZO-001`（建造）L23 已修正为 `承父亲千造遗志`（PASS）；④ 绵津见×4（无露脸深蓝全覆头盔+发光眼缝+三束金色以太管）、芳·勒·诺伦/霞×4 + 导演表×2（浅茶棕/淡褐长发+纯白淡青金边神女袍）、尤格×4（深蓝黑短发+蔚蓝眼眸+约 170cm 偏娇小精悍年轻皇帝，严守黄金国时代不剧透边界）、佐田彦 XB2×2（金色后梳中短发+蓝瞳）全部闭环（PASS）；⑤ 7 类漏网异体旧译名（`涅法尔`、`寅`、`苏苏`、`莉拉`、`克尔`、`伊欧娜`、`戈特`）+ `小米哈` + 正文 `齐克` 全量清零且 0 误伤（PASS）。
   - **单字/常见词触发安全**：`虎` 略版、`花` 略版、`建造` 详/略版、`XB2-RES-AB-001_花`、`XB2-RES-AB-002_菊`、`XB2-RULE-006_人造刃` 均配置 `selective: true, extensions.selectiveLogic: 0` + 上下文 `secondary_keys`；`觉醒圣杯` 严格使用 `["XB2-CHAR-PNEUMA-001","觉醒圣杯","普涅玛","Pneuma"]`（不含裸词 `灵魂`）。

### 检查 4｜代码、正则与世界书结构健康检查
- **5 个 Tavern Helper JS 脚本**：`00_mvu_loader.js`（ESM）、`01_xbw_opening.js`（Classic）、`02_xbw_console.js`（Classic）、`03_zod_schema.js`（ESM）、`04_xbw_phone.js`（Classic）**5/5 语法校验通过**。
- **4 个 JSON manifest**：`src/card/card.json`、`src/worldbook/manifest.json`（646 条）、`src/regex/manifest.json`（**14 条**；注：`docs/rename-audit-scripts.md` 笔误写为 13 条，实测索引 `0..13` 共 14 条）、`src/scripts/manifest.json`（5 条）全部合法。
- **世界书 1:1 文件与结构完整性**：磁盘 `.md` 数量 = 646、`manifest.entries` 数量 = 646、唯一 `contentFile` = 646，**0 缺失、0 孤儿**；全部 646 条 `id` 顺序与 31 个 `extensions` 键序相对基线 **0 偏差**；全部 216 份修改文件 XML 外层标签 **0 破损**。
- **基础字段原始 CRLF**：`src/card/description.md` 与 `src/card/first_mes.html` 与基线逐字节一致且原始 `\r\n` 完好保留。
- **`XBW_Console.nameMeta()` 实机逻辑模拟**：直接从 `src/scripts/02_xbw_console.js` 提取真实 `nameMeta()` 与 `WORKS` 对 646 条新/旧 `comment` 逐条比对：
  - 基线识别：**645/646**（唯一未匹配 `id=1364 [本体][交互][mvu_plot]快捷行动选项`，由脚本常量 `ACTION_OPTIONS_WB_COMMENT` 独立接管）
  - 新版识别：**645/646**（同一条未改动的 `id=1364`）
  - 全部 646 条的结构元信息（`kind / category / work / pairId / id / chapter`）相对基线 **0 偏差、0 退化**。
- **正则与 EJS 编译**：14/14 条正则均可正常编译为 JS `RegExp`；全部 12 份含 `<% ... %>` 模板的世界书条目经 `new Function` 编译 **12/12 通过，0 SyntaxError**。

### 检查 5｜构建产物与只读基线核验清单

`npm run build` 执行退出码 **`0`**，独立 PNG 解析器（自建 IEEE 802.3 CRC32 表）回读核验结果如下：

| 产物 / 基线路径 | 字节大小 | SHA-256（大写） | 独立核验结论 |
| :--- | ---: | :--- | :--- |
| `dist/XenobladeWorld.json` | **5,938,795** bytes | `3BE3C458B38E9BEE3421A58D474A2DC2B7EA1D4EB212B80266C7350E63750607` | JSON 合法；含 646 世界书 / 14 正则 / 5 助手脚本；CRLF 完整 |
| `dist/XenobladeWorld.png` | **17,407,989** bytes | `0F43B36B9B4B195B4DA11909D366D9C7EA9E573708BD0DE65A440A7A894423A1` | 31/31 PNG chunk CRC32 通过；`IEND` 结尾且尾部 0 字节；`chara === ccv3 === dist/XenobladeWorld.json`（0 字节/字段/键序差异） |
| `baseline/XenobladeWorld-v0.23.2 (2).png`（只读基线） | **17,407,133** bytes | `56B83A8B750FBF6493E8313722B01B07A03308D528F0C886B74D2D82EFF46D35` | **100% 完好无损**（与约定基线大小及 SHA-256 逐字一致） |

---

## 四、建议的真实酒馆实机冒烟清单（后续手工/浏览器实测）

导入 `dist/XenobladeWorld.png` 至真实 SillyTavern 实例后，建议重点实测以下 5 项以完成最终实机闭环：
1. 开局界面（`XBW_Opening`）：确认 XB2 第 1 章默认地点显示为 `阿尔特斯·云海-青龙-巨神兽船腹-打捞平台-港口作业区`，主角预设与开局同伴显示官中名（青龙/虎/花/梅勒芙/迦具土/彩歌/白虎/尤格/佐田彦等）。
2. MVU / Zod 初始化：开局后检查状态栏变量中的默认地点与人物名，无报错、无回滚。
3. 控制台（`XBW_Console`）：打开角色立绘面板核对迦具土/彩歌/梅勒芙/虎/花/白虎/青龙/绵津见/尤格/芳·勒·诺伦/觉醒圣杯及世界书自动开关工作正常。
4. 小手机（`XBW_Phone`）：核对朋友圈（虎的工坊）、见闻坛（齐格/彩歌）、焰/光/觉醒圣杯多形态头像经 `images.weserv.nl` 代理正常显示，以及稀有异刃图鉴/抽卡中 7 位修正异刃（八重切、时叶、石榴、宫比罗、婆娑罗、红莲、雄黄）名图完全对应。
5. 旧存档兼容（如有）：在旧档中确认 `CHARACTER_VISUAL_ASSETS` 旧名别名与 `MULTI_FORM_CANON_FALLBACK.legacyAvatarUrls` 自愈逻辑不导致头像裂图。
