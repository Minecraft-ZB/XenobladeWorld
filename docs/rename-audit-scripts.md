# 脚本、立绘映射与稀有异刃卡池修正台账（`w-fix-scripts`）

- **执行角色**：`w-fix-scripts`（仅修改 `src/scripts/**`，未触碰世界书、角色卡基础字段、`tools/**`、`dist/**`、`baseline/**` 或其他受保护文件）
- **权威依据**：
  - `.sandbox/rename-plan/master-mapping.json`（第一批 20 位 + 第二批 19 位 + 配角千造/菊 + 卡池 6 位错位稀有异刃）
  - `docs/audit-portraits-descriptions.md`（`@w-portrait-audit` 74 链 / 72 图视觉实看与描述审计结论，新增第 7 位错名异刃 `XB2-BLADE-KORA-001` 及 `MULTI_FORM_CANON_FALLBACK` 死链修复项）

---

## 一、改动范围总览

| 文件路径 | 改动状态 | 核心内容 |
| :--- | :--- | :--- |
| `src/scripts/00_mvu_loader.js` | 核查无旧名（未改动） | 仅含 MVU 加载器，经 ESM 语法校验通过 |
| `src/scripts/01_xbw_opening.js` | **已修正（13 处编辑）** | 默认开局地点（2 处）、第 2 章地点（`梅勒芙追捕区`）、主角预设与同伴列表显示名/文案（青龙、柯蕾尔、虎、花、尤格、迦具土、绵津见、白虎、佐田彦、米诺奇、泽塔、梅勒芙），消除 `白虎多罗马克` 叠词与漏网异体 `米海尔` |
| `src/scripts/02_xbw_console.js` | **已修正（14 处编辑）** | 圣杯多形态组（`觉醒圣杯` 显示名 + 旧档兼容别名）、`RARE_BLADE_VISUAL_ENTRIES` 7 位稀有异刃纠偏（0 环形别名残留）、`CHARACTER_VISUAL_ASSETS` 新官中键补齐 + 跨时代映射闭环（补挂 `XB2-CHAR-FAN-001` / `芳·勒·诺伦`，不误挂幼龙/幼童图）、默认章节地点、注释及状态过滤正则新旧兼容词 |
| `src/scripts/03_zod_schema.js` | **已修正（2 处编辑）** | 两处 `prefault` 初始默认地点同步为 `阿尔特斯·云海-青龙-巨神兽船腹-打捞平台-港口作业区` |
| `src/scripts/04_xbw_phone.js` | **已修正（9 处编辑）** | `MULTI_FORM_CANON_FALLBACK` 修复 2 条 404 死链与 1 条空链并同步 `觉醒圣杯` + L5447 旧档死链 URL 兼容识别；`RARE_BLADE_POOL` 修正 7 位错名稀有异刃（原 6 位环形错位 + 新发现 `Kora` `结`->`石榴`）；论坛人设与朋友圈种子同步（`彩歌`、`虎`、`虎的工坊`） |
| `src/scripts/manifest.json` | 核查无旧名（未改动） | JSON 合法，5 个脚本条目完整 |
| `src/regex/manifest.json` | 核查无旧名（未改动） | JSON 合法，全部 13 条正则可正常编译 |
| `src/ui/**`（README + 7 个 HTML） | 核查无旧名（未改动） | 全量扫描 0 处目标角色旧错译 |

---

## 二、逐文件精确改动明细

### 1. `src/scripts/01_xbw_opening.js`
- **默认章节地点**：
  - `L776`：`阿尔特斯·云海-阿祖尔达-巨神兽船腹-打捞平台-港口作业区` -> `阿尔特斯·云海-青龙-巨神兽船腹-打捞平台-港口作业区`
  - `L777`：`...旅店街-莫拉格追捕区` -> `...旅店街-梅勒芙追捕区`
- **XB2 / 伊拉主角预设与开局关系**：
  - `L1445, L1449, L1450, L1461`（莱克斯）：`阿祖尔达` -> `青龙`（含 `location` 同步）；`L1462`：`科琳（XB2-CHAR-CORINNE-001）` -> `柯蕾尔（XB2-CHAR-CORINNE-001）`
  - `L1496`（焰）：`阿祖尔达（XB2-CHAR-AZURDA-001）` -> `青龙（XB2-CHAR-AZURDA-001）`
  - `L1533-L1535`（光·XB2）：`托拉` -> `虎`、`珀比` -> `花`、`阿祖尔达` -> `青龙`
  - `L1551-L1554`（光·伊拉）：`雨果` -> `尤格`、`邦蒂` -> `迦具土`、`艾盖翁` -> `绵津见`、`阿祖尔达` -> `青龙`
  - `L1569, L1578, L1580, L1584, L1588`（尼娅）：`白虎多罗马克` -> **`白虎`**（杜绝 `白虎白虎` 叠词），`多罗马克` -> `白虎`
  - `L1749, L1752, L1757, L1769`（劳拉）：`米哈伊尔` -> `佐田彦`
  - `L1788, L1793, L1804-L1807`（阿德尔）：`雨果` -> `尤格`、`米诺斯` -> `米诺奇`、`阿祖尔达` -> `青龙`、`泽塔尔` -> `泽塔`
- **开局同伴兜底表 `NATIVE_COMPANION_FALLBACKS`**：
  - `L2918`：`XB2-CHAR-TORA-001` `托拉` -> `虎`
  - `L2920`：`XB2-CHAR-MORAG-001` `莫拉格` -> `梅勒芙`
  - `L2922`：`XB2-CHAR-AZURDA-001` `阿祖尔达` -> `青龙`
  - `L2940`：`TORNA-CHAR-HUGO-001` `雨果` -> `尤格`
  - `L2941`：`TORNA-CHAR-MIKHAIL-001` `米海尔`（漏网变体） -> `佐田彦`

### 2. `src/scripts/02_xbw_console.js`
- **多形态定义 `MULTI_FORM_GROUPS`（`XB2-CHAR-PYRA-001`）**：
  - `L805-L806`：`aliases` 补充 `觉醒圣杯`、`灵魂`、`普涅玛`，并带显式注释保留旧档检索兼容别名 `佩涅玛`、`普内玛`。
  - `L864-L866`：`formId: 'pneuma'` 的 `label`、`displayName`、`shortLabel` 统一由 `佩涅玛` 改为 `觉醒圣杯`。
- **稀有异刃立绘表 `RARE_BLADE_VISUAL_ENTRIES`（`L1322-L1338`）**：
  - 7 位错名稀有异刃全部修正为 `[官中正名, 英文名]`，**不保留任何错误旧中文名**，且依据视觉实看结论 **0 处互换 URL**（详见第三节）。
- **角色立绘映射表 `CHARACTER_VISUAL_ASSETS`（`L1349-L1557`）**：
  - **新增官方简体主名键**：`觉醒圣杯`、`灵魂`、`普涅玛`（`PNEUMA_VISUAL_ASSETS`）；`虎`（`TORA_VISUAL_ASSETS`）；`花`、`花JS`、`花JK`、`花JD`（`POPPI_VISUAL_ASSETS`）；`白虎`（已存在，`DROMARCH_VISUAL_ASSETS`）；`梅勒芙`（已存在，`MORAG_VISUAL_ASSETS`）；`迦具土`（`BRIGHID_VISUAL_ASSETS`）；`彩歌`（`PANDORIA_VISUAL_ASSETS`）；`青龙`（`AZURDA_VISUAL_ASSETS`）；`绵津见`（`AEGAEON_VISUAL_ASSETS`）；`尤格`（`HUGO_VISUAL_ASSETS`）；`'芳·勒·诺伦'`（`HAZE_VISUAL_ASSETS`）。
  - **保留非冲突旧档兼容别名**：`佩涅玛`、`普内玛`、`托拉`、`珀比`、`波比`、`多罗马克`、`莫拉格`、`邦蒂`、`布利希德`、`布里吉德`、`潘多莉亚`、`阿祖尔达`、`艾盖翁`、`埃该翁`、`雨果`、`胡戈`。
  - **按 `@w-portrait-audit` 实看证据处理跨时代映射**：
    - **已补挂**：`L1416` 新增 `'XB2-CHAR-FAN-001': HAZE_VISUAL_ASSETS`（与 `'芳·勒·诺伦'` 同貌同核一致）。
    - **已避坑未盲挂**：`TORNA-CHAR-AZURDA-001` 未挂 `AZURDA_VISUAL_ASSETS`（实看为 60cm 幼龙，不适配黄金国盛年巨龙，已在 `L1394` 注释说明）；`XB2-CHAR-MIKHAIL-001` 与裸名 `佐田彦` 均未挂 `MIKHAIL_TORNA_VISUAL_ASSETS`（实看为 12 岁金发幼童，仅精准绑定 `TORNA-CHAR-MIKHAIL-001`，避免 XB2 成年佐田彦按裸名兜底误挂幼童立绘，已在 `L1419` 注释说明）。
    - **基线说明**：`XB2-CHAR-ROC-001`（朱雀）在基线脚本中无内置 `*_VISUAL_ASSETS` 资产定义，未凭空伪造外链。
- **其余地点、注释与状态检测正则**：
  - `L1961`：注释 `佩涅玛` -> `觉醒圣杯`；`L3753`：注释 `雨果` -> `尤格`。
  - `L2381-L2382`：XB2 第 1 章默认地点改为 `阿尔特斯·云海-青龙-巨神兽船腹-打捞平台-港口作业区`，第 2 章改为 `古拉领-托里格镇-城镇中心-旅店街-梅勒芙追捕区`。
  - `L15215-L15216`（`isCoreCrystalStatusText`）：核心词正则升级为 `(?:彩歌|潘多莉亚|洛戈斯|普涅玛|普内玛|觉醒圣杯)核心`（含旧档检索兼容词注释）。
  - `L15222-L15223`（`isLeakedCoreLoreSegment`）：同步新增 `米诺奇是食人种，核心保留刃` 与 `麦佩尼不能凭旧御刃者关系命令他`，保留旧词句作旧档兼容（含显式注释）。

### 3. `src/scripts/03_zod_schema.js`
- `L490`（`身份.所在地点`）与 `L505`（`世界.地点.显示名`）：两处 `prefault` 均同步更新为 `阿尔特斯·云海-青龙-巨神兽船腹-打捞平台-港口作业区`。

### 4. `src/scripts/04_xbw_phone.js`
- **`MULTI_FORM_CANON_FALLBACK['XB2-CHAR-PYRA-001']` 死链与空链修复（`L636-L656`, `L5446-L5448`）**：
  - `pyra.avatarUrl`：`0yB4r7o9p3sQ.webp`（404 死链）-> `https://static.wikia.nocookie.net/xenoblade/images/e/ee/Pyra_pic.png/revision/latest?cb=20240607232908`（与 Console 同步，小手机内置 `images.weserv.nl` 自动代理）
  - `mythra.avatarUrl`：`5P9A4b7kL2mD.webp`（404 死链）-> `https://static.wikia.nocookie.net/xenoblade/images/5/56/Mythra-portrait.png/revision/latest?cb=20171222071213`
  - `pneuma.name`：`佩涅玛` -> `觉醒圣杯`；`pneuma.avatarUrl`：`''` -> `https://static.wikia.nocookie.net/xenoblade/images/1/15/NSO_Pneuma_Character_Icon.png/revision/latest?cb=20250130031344`
  - **旧档死链自动自愈兼容**：在 `pyra`/`mythra` 上保留 `legacyAvatarUrls`（含两条历史 404 URL），并在 `resolveCharacterAvatarUrl`（`L5446-L5448`）的 `builtIn` 判定中同步匹配 `legacyAvatarUrls`，使旧档缓存过死链的用户自动切换为新有效头像而不破坏用户手动自定义头像。
- **卡池 7 位错名稀有异刃纠偏（`RARE_BLADE_POOL`，详见下表）**。
- **论坛人设与朋友圈种子**：
  - `L1110`（`CHARACTER_FORUM_PERSONAS['XB2-CHAR-ZEKE-001']`）：`被潘多莉亚拆台` -> `被彩歌拆台`
  - `L1659-L1664`（`MOMENT_STARTER_BY_WORK.xb2[0]`）：`authorName: '托拉'` -> `'虎'`、`托里格镇·托拉的工坊` -> `托里格镇·虎的工坊`、`place: '托拉的工坊'` -> `'虎的工坊'`、莱克斯评论 `不愧是托拉！` -> `不愧是虎！`

---

## 三、卡池 7 位错名稀有异刃修正总表（Phone & Console 1:1 同步）

> 经 `@w-portrait-audit` 实看全部 22 张稀有异刃头像，**22/22 图片 URL 均画的是各自 `id`/`en` 本人，未互换任何一条 URL**；`02_xbw_console.js` `RARE_BLADE_VISUAL_ENTRIES` 中全部 7 位仅保留 `[官中正名, 英文名]`，**0 环形别名冲突、0 `结` 错名残留**。

| 角色 ID | 英文名 | 原错名 | 修正官中名 | `04_xbw_phone.js` 同步字段 | `02_xbw_console.js` 别名键 | 头像 URL（保持不变，HTTP 200 实看确认） |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `XB2-BLADE-ZENOBIA-001` | `Zenobia` | ~~婆娑罗~~ | **八重切** | `name` / `greeting` / `forumHandle: '珍稀种猎手八重切'` | `['八重切', 'Zenobia']` | `.../VFm2uqlPG3lM.webp` |
| `XB2-BLADE-PERUN-001` | `Perun` | ~~红莲~~ | **时叶** | `name` / `greeting` / `forumHandle: '冰枪义侠时叶'` | `['时叶', 'Perun']` | `.../P5aP2oQeicMa.webp` |
| `XB2-BLADE-DAGAS-001` | `Dagas` | ~~时叶~~ | **宫比罗** | `name` / `greeting` / `forumHandle: '真王宫比罗驾到'` | `['宫比罗', 'Dagas']` | `.../E0l21MZh2tJE.webp` |
| `XB2-BLADE-PERCEVAL-001` | `Perceval` | ~~宫比罗~~ | **婆娑罗** | `name` / `greeting`（`forumHandle` 为 `无名夜行刀` 无旧名） | `['婆娑罗', 'Perceval']` | `.../rDFDlw0X9KwI.webp` |
| `XB2-BLADE-GODFREY-001` | `Godfrey` | ~~雄黄~~ | **红莲** | `name` / `greeting` / `forumHandle: '正义之焰红莲'` | `['红莲', 'Godfrey']` | `.../ieRD9eGiTc5y.webp` |
| `XB2-BLADE-GORG-001` | `Gorg` | ~~八重切~~ | **雄黄** | `name` / `greeting`（`forumHandle` 为 `巨斧甜点铺` 无旧名） | `['雄黄', 'Gorg']` | `.../VOw66vLalh19.webp` |
| `XB2-BLADE-KORA-001`（审计新发现） | `Kora` | ~~结~~ | **石榴** | `name` / `greeting`（`forumHandle` 为 `阿尔斯特八卦女王` 无旧名） | `['石榴', 'Kora']` | `.../9DiyoRN2VCvi.webp` |

---

## 四、防误伤与合法白名单留痕（供 `@w-cross-verifier` 对账）

1. **未误伤的范围外条目（100% 保持原样）**：
   - `01_xbw_opening.js` `L1730`：`范丹（XBX-CHAR-VANDHAM-001）`（XBX 角色）
   - `01_xbw_opening.js` `L1824, L1833, L1837, L1876`：`范达姆家`（FR 马修 / XB3 官中范达姆家，属范围外非 XB2 凡达姆）
   - `01_xbw_opening.js` `L845`、`02_xbw_console.js` `L2450`、`04_xbw_phone.js` `L1725-L1726`：`尼科尔` / `戈特洛克`（FR 角色与地名，未受 `科尔`/`戈特` 误伤）
   - `02_xbw_console.js` `L273, L5576`：`索拉里斯`（异域来客设定，未受 `里斯` 误伤）
2. **显式保留的旧档兼容词（均位于合法白名单）**：
   - `02_xbw_console.js` `L805-L806`：`MULTI_FORM_GROUPS` 别名含旧档兼容 `佩涅玛`/`普内玛`（带显式注释）
   - `02_xbw_console.js` `L1454-L1540`：`CHARACTER_VISUAL_ASSETS` 保留非冲突旧档兼容别名键（`佩涅玛`/`普内玛`/`托拉`/`珀比`/`波比`/`多罗马克`/`莫拉格`/`邦蒂`/`布利希德`/`布里吉德`/`齐克`/`潘多莉亚`/`阿祖尔达`/`艾盖翁`/`埃该翁`/`雨果`/`胡戈`）
   - `02_xbw_console.js` `L15215-L15223`：`isCoreCrystalStatusText` 与 `isLeakedCoreLoreSegment` 保留旧档兼容词 `潘多莉亚`/`普内玛`/`米诺斯`/`阿玛尔萨斯`（带显式注释）
   - `04_xbw_phone.js` `L637, L647`：`legacyAvatarUrls` 仅用于 `L5447` 识别老存档曾缓存的 404 URL，不再对外渲染。

---

## 五、自检结果记录

- **脚本语法校验（Node.js v24.16.0）**：`00_mvu_loader.js`（ESM）、`01_xbw_opening.js`、`02_xbw_console.js`、`03_zod_schema.js`（ESM）、`04_xbw_phone.js` **5/5 通过（exit=0）**。
- **配置与正则校验**：`src/scripts/manifest.json`（5 脚本）与 `src/regex/manifest.json`（13 条正则）均合法且全部可编译。
- **卡池与默认地点一致性**：
  - `04_xbw_phone.js`（22 条）与 `02_xbw_console.js`（22 条）稀有异刃 `id / name / en / avatar` **22/22 严格 1:1 一致、0 别名冲突**；
  - 默认初始地点 `阿尔特斯·云海-青龙-巨神兽船腹-打捞平台-港口作业区` 在 `01_xbw_opening.js`（2 处）、`02_xbw_console.js`（1 处）、`03_zod_schema.js`（2 处）**逐字一致**；
  - 全量扫描 15 个归属文件：**0 叠词异常、0 白名单外旧错译残留**。
- **边界声明**：本台账仅代表源码侧离线静态语法与一致性自检通过，**不替代完整打包构建及真实 SillyTavern 宿主环境实机验收**。
