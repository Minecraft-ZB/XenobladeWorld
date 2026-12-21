# XenobladeWorld（v0.23.3）

《异度之刃》全系列七部作品（XB1 / XB2 / XB3 / XBX / 黄金之国伊拉 / 相连的未来 / 崭新的未来）SillyTavern V3 角色卡源码工程与零依赖构建流水线。

本仓库以 `v0.23.2` 角色卡 PNG 为唯一基线净空逆向重建，完成了 100% 字节级无损拆解校验后，在保留全部原有脚本架构与交互逻辑不变的前提下，于 **`v0.23.3`** 完成《异度神剑2》及《黄金之国伊拉》译名对齐（对照乐园数据管理室 `xenoblade2.cn` 与官方简体中文）、小手机卡池 7 位错名稀有异刃纠偏、72 张立绘/头像视觉实看核验、坏链修复与角色描述纠偏。

---

## 快速构建

环境要求：**Node.js >= 22**（零第三方 npm 依赖，克隆即用）。

```bash
npm run build
```

构建脚本会从 `src/`（含 `src/card/cover.png` 无损封面壳）自动组装并在暂存区完成 PNG CRC32 与 `chara` / `ccv3` 双区块回读自检后，原子输出至 `dist/`：

- `dist/XenobladeWorld-v0.23.3.json`
- `dist/XenobladeWorld-v0.23.3.png`（直接拖入 SillyTavern 导入）

---

## 目录结构

```text
.
├── AGENTS.md                 # 项目协作规则与只读基线红线
├── NEXT.md                   # 唯一进度与交接账本
├── package.json              # 零依赖 Node.js ESM 构建入口（v0.23.3）
├── src/
│   ├── card/                 # 基础元数据、简介、开场白与无损封面图壳 cover.png
│   ├── worldbook/            # 646 条模块化世界书正文（54 个子目录）与 manifest.json
│   ├── regex/                # 14 条角色局部正则清单 manifest.json
│   ├── scripts/              # 5 条 Tavern Helper 脚本（MVU / Opening / Console / Zod / Phone）
│   └── ui/                   # 7 套嵌入式正则 HTML/CSS 模板与界面索引 README.md
├── tools/
│   ├── png-codec.mjs         # 纯内置 Buffer 实现的 PNG chunk / CRC32 / chara+ccv3 编解码器
│   ├── build.mjs             # 原子化打包与回读自检脚本
│   └── verify-roundtrip.mjs  # 面向只读基线的字段级无损往返校验工具
└── docs/                     # 逆向体检、立绘视觉核验、译名修正台账与独立交叉验证报告
```

---

## v0.23.3 核心变更摘要

1. **译名全量对齐（对照乐园数据管理室 `xenoblade2.cn` 与官方简体中文）**：
   - 完成 XB2 与《黄金之国伊拉》全部 **39 组角色**（含迦具土、彩歌、梅勒芙、虎、花/花JS/花JK/花JD、白虎、青龙、朱雀、绵津见、凡达姆、麦佩尼、佐田彦、弁庆、神威、斩铁、罗候、大锤、芳·勒·诺伦、尤格、考尔、米诺奇等）及档案内关联配角（千造、菊）与 7 类异体旧译名清理；
   - 默认开局地点在 `[InitVar]`、`Zod`、`XBW_Opening`、`XBW_Console` 与世界书中统一同步为 `阿尔特斯·云海-青龙-巨神兽船腹-打捞平台-港口作业区`。
2. **卡池 7 位错名稀有异刃纠偏**：
   - 修复 `04_xbw_phone.js` 与 `02_xbw_console.js` 中 6 位环形串台异刃与视觉审计新揪出的 `Kora`（**八重切、时叶、石榴、宫比罗、婆娑罗、红莲、雄黄**），消除环形别名冲突。
3. **72 张立绘/头像视觉核验与坏链修复**：
   - 确认 22 位稀有异刃与 22 组 XB2/伊拉核心角色（共 72 张有效图）100% 对应本人；
   - 修复 `04_xbw_phone.js` `MULTI_FORM_CANON_FALLBACK` 中焰/光 2 条 404 死链与觉醒圣杯空链，并保留老存档自愈识别；
   - `02_xbw_console.js` 补全全部新官中主名立绘映射并保留非冲突旧档兼容键，避免跨时代幼龙/幼童误挂。
4. **角色设定与外貌描写纠偏**：
   - 修正利利奥（古拉人猫耳孤儿少年）、考尔（麦佩尼唤醒）、建造（父亲千造）3 项设定错乱，以及绵津见、芳·勒·诺伦/霞、尤格、佐田彦 4 项外貌与原作/立绘冲突。

---

## 审计与校验文档索引

- [立绘视觉核验与人设描述全量审计报告](docs/audit-portraits-descriptions.md)
- [世界书译名与描述修正台账](docs/rename-audit-worldbook.md)
- [脚本、立绘映射与卡池异刃修正台账](docs/rename-audit-scripts.md)
- [独立 5 项交叉验证与构建报告](docs/cross-verify-report.md)
- [Stage 0 无损往返校验报告](docs/roundtrip-report.md)
- [Stage 0 世界书逆向体检报告](docs/reverse-audit-worldbook.md)
- [Stage 0 正则、脚本与 UI 审计报告](docs/reverse-audit-scripts-ui.md)
- [Stage 0 MVU/Zod 变量链路与耦合审计报告](docs/reverse-audit-vars.md)
