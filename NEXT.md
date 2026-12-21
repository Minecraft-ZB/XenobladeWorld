# XenobladeWorld（净空逆向重建版）进度与交接

> 唯一进度账本 · 最后更新：2026-12-22

## 当前阶段
- **状态**：**`v0.23.3` 构建与文档收口完成**（从 `v0.23.2` 只读基线净空逆向重建 → 字节级无损校验通过 → 保留原架构完成 XB2/伊拉 39 组角色与卡池 7 位异刃译名对齐、72 张立绘视觉核验、坏链与描述纠偏、5 项交叉验证 100% PASS → 版本号递增至 `v0.23.3` 并提取无损封面壳 `src/card/cover.png` 使源码仓独立可构建 → 同步替换 GitHub 仓库内容）
- **下一关卡**：将 `dist/XenobladeWorld-v0.23.3.png` 导入本地 SillyTavern 测试环境完成实机验收；如需顺手对齐其余 5 作（XB1/FC/XB3/FR/XBX）译名或发布 GitHub Release，待用户指令推进。

## 版本与构建产物证据
- **只读基线原卡（未入库，本地只读完好无损）**：`baseline/XenobladeWorld-v0.23.2 (2).png`
  - 大小：`17,407,133` 字节 ｜ SHA-256：`56B83A8B750FBF6493E8313722B01B07A03308D528F0C886B74D2D82EFF46D35`
- **当前版本 `v0.23.3` 构建产物（`npm run build` 实测退出码 0，独立回读自检通过）**：
  - `dist/XenobladeWorld-v0.23.3.json`：`5,938,795` 字节 ｜ SHA-256：`1A8C2B7B1327D92EE34FC40FC9ED6918AABC9D76E24FBD9F2A9C6DA9A13EE130`
  - `dist/XenobladeWorld-v0.23.3.png`：`17,316,707` 字节 ｜ 30/30 PNG chunk CRC32 通过、`chara === ccv3 === dist JSON` ｜ SHA-256：`23B905D1771374367704C35415EBDE6C4C8DBCD86619463D7013A9B5B8ABF41A`
- **仓库独立构建封面壳**：`src/card/cover.png`（已更换为焰持火夜景立绘，`833×1000` 24-bit RGB 无损 PNG，`1,479,880` 字节，28 chunks CRC32 全通过，SHA-256 `1567F5EA3AF8F18E2A19C72A6A2A2F96E5C992AC0783C3E810942D5C7865ACBE`，零 `chara`/`ccv3` 负载，已纳入仓库确保 `git clone` 后 `npm run build` 开箱可用）

## 本轮改动与交叉验证闭环摘要
1. **版本号继承递增（`0.23.2` → `0.23.3`）**：同步更新 `package.json`、`src/card/card.json`（`character_version`）、`[InitVar]`、`公共函数`、`01_xbw_opening.js`、`02_xbw_console.js`、`03_zod_schema.js`、`04_xbw_phone.js` 及 `tools/build.mjs` 自动版本命名输出。
2. **译名对齐（对照乐园数据管理室 `xenoblade2.cn` & 官中简体）**：
   - XB2/伊拉第一批 20 组 + 第二批 19 组 + 档案内配角（千造、菊）+ 7 类漏网异体旧译名全量清理；
   - 默认开局地点在 `[InitVar]`、`Zod`、`Opening`、`Console` 与世界书中统一为 `阿尔特斯·云海-青龙-巨神兽船腹-打捞平台-港口作业区`；
   - 花三形态同步为 `花JS / 花JK / 花JD`；全部英文稳定 ID 与代码架构 100% 保留。
3. **卡池 7 位错名稀有异刃纠偏**：
   - `Zenobia`→**八重切**、`Perun`→**时叶**、`Kora`→**石榴**、`Dagas`→**宫比罗**、`Perceval`→**婆娑罗**、`Godfrey`→**红莲**、`Gorg`→**雄黄**；Phone 与 Console 22/22 严格 1:1 对齐，0 环形别名冲突。
4. **72 张立绘/头像视觉看图与坏链修复**：
   - 22 位稀有异刃 + 22 组 XB2/伊拉核心角色（72 张图）实看 **100% 对应本人**；
   - 修复 `04_xbw_phone.js` `MULTI_FORM_CANON_FALLBACK` 中焰/光 2 条 404 死链与觉醒圣杯空链，保留老存档自愈识别；
   - `02_xbw_console.js` 补全全部新官中主名键、补挂 `XB2-CHAR-FAN-001`/`芳·勒·诺伦`、保留非冲突旧译别名，严防跨时代幼龙/幼童误挂。
5. **人设与外貌硬伤纠偏**：修正利利奥、考尔、建造 3 项 P0 设定错乱，以及绵津见、芳·勒·诺伦/霞、尤格、佐田彦 4 项 P1 外貌与立绘/原作冲突。
6. **独立 5 项交叉验证**：100% PASS（0 非白名单旧译残留、0 人名叠词、0 范围外误伤、646:646 世界书与 `XBW_Console.nameMeta()` 0 退化、5/5 JS + 14/14 正则 + 12/12 EJS 编译全过）。

## 文档索引（`docs/`）
- `docs/audit-portraits-descriptions.md` — 72 张立绘视觉实看与人设描述审计
- `docs/rename-audit-worldbook.md` — 世界书译名与描述修正台账
- `docs/rename-audit-scripts.md` — 脚本、立绘映射与卡池异刃修正台账
- `docs/cross-verify-report.md` — 独立 5 项交叉验证与构建报告
- `docs/roundtrip-report.md` / `docs/reverse-audit-*.md` — Stage 0 无损拆解与基线体检档案

## 未验证边界（待真实酒馆实测）
- **离线构建与 5 项交叉验证通过 ≠ 真实 SillyTavern 运行验收**。
- 待用户在真实 SillyTavern 宿主中导入 `dist/XenobladeWorld-v0.23.3.png` 实测开局页、状态栏立绘、世界书自动开关、小手机抽卡/朋友圈与旧档兼容。
