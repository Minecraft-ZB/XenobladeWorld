# XenobladeWorld 角色卡项目常驻规则

- **项目**：《XenobladeWorld》异度之刃全系列七作大世界 SillyTavern 角色卡（`mvu_zod` 主类型，由作者本人自早期 `v0.60` 版本持续迭代重构）。
- **唯一可编辑源码**：`src/`（改设定、改脚本、改正则一律改 `src/`，禁止直接改 `dist/` 或 `snapshot/`）。
- **唯一续接文档**：`NEXT.md`（进度与下一门只写这一份）；长期决策与依赖账本在 `creative-authority.md`。

## 硬红线（由 `tools/validate.mjs` 机器拦截）

1. **历史基线只读**：作者本地保留的历史基线快照 `../XenobladeWorld-v0.60.png` 永远一字节不动（只读证据副本在 `snapshot/`，均已通过 `.gitignore` 排除、不上传进公开 Git 树）。
2. **MVU 保持单源**：`src/scripts/00-MVU.js` 锁定单源 `testingcf.jsdelivr.net`，禁止改成多源加载（多源会引发已知 bug）。
3. **MVU 状态栏布局锁定**：`src/regex/01-status-ui.html` 与 `src/scripts/02-XBW_Console.js` 的状态栏模板（`playerStatusPaneMarkup` / `characterStatusPaneMarkup`）视为最终版，禁止改动布局。
4. **默认兼容旧存档**：除非驾驶员明确授权迁移，禁止改名 MVU 变量路径、稳定角色 ID 或 `localStorage` 键名。
5. **版本与 Schema 同步**：`manifest.json` 声明 `cardVersion` 与 `schemaVersionTarget`，`src/card.meta.json`、`[InitVar]`、`01-XBW_Opening.js`、`02-XBW_Console.js`、`03-Zod.js` 必须保持一致。
6. **不覆盖酒馆预设 + 双模型边界**：保持 `system_prompt` 与 `post_history_instructions` 为空；剧情主持规则只维护在 `[mvu_plot]`，变量写入规则只维护在 `[mvu_update]`。

## 标准工作流命令（在 `xenoblade-world/` 下运行）

- 校验护栏与语法：`npm run validate`（加 `-- --check-dist` 同时校验产物一致性）
- 重新打包 JSON + PNG：`npm run build`（产物写入 `dist/`，自动校验 CRC 与 `chara`/`ccv3` 双块一致）
- 双沙盒回环测试：`npm run roundtrip`

## 验证边界

- `npm run validate` 和 `npm run roundtrip` 仅证明离线源码、语法、护栏与打包一致性。
- 涉及开局页、控制台、状态栏、动态世界书切换或 MVU 变量更新的改动，必须导入真实 SillyTavern 试跑后才能视为验收通过；自动化不得写入 `driver-accepted`。
