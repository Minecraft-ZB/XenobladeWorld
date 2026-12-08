# XenobladeWorld — 《异度之刃》全系列七作 SillyTavern 角色卡

> **非官方、非商业同人 RPG 角色卡工程**  
> 《异度之刃》（*Xenoblade Chronicles*）全系列世界观、角色与设定版权归 **Nintendo / Monolith Soft** 所有；本项目由作者本人自早期 `v0.60` 版本持续迭代重构至今，仅用于个人 SillyTavern 游玩与开源交流，严禁商业用途。

当前版本：**`v0.14.0`**

---

## 1. 这是什么卡？

《XenobladeWorld》是一张覆盖《异度之刃》全系列七部作品的大型文字冒险 RPG 角色卡，内置完整世界观、角色档案、状态栏、开局创建器、剧情控制台、以太通讯终端（小手机）与核心水晶同调抽卡：

- **七作全覆盖**：收录《异度之刃 1》《异度之刃 2》《异度之刃 3》《异度之刃 X》《黄金之国伊拉》《相连的未来》《崭新的未来》，支持章节沙盒推进与跨时代角色自动互斥切换。
- **自由开局**：支持自定义原创角色，也可一键扮演 15 位原著主角开局，自带初始能力、武器道具与人物关系网。
- **角色追踪与专属剧情**：实时追踪好感度 / 信任度 / 情欲度，内置 7 作 25 位成年核心女主的 100 段独立剧情事件。
- **以太通讯终端（小手机）**：
  - 支持私聊多气泡回复、多人群聊、`@成员` 与空输入随机接话、24+ 枚异度主题表情包、氛围照片卡、位置卡、引用跳转、双击头像戳一戳、基于游戏内时间的时间分隔线。
  - 支持日夜双主题、可选桌面悬浮球、各地见闻坛，以及正文内联短信卡片（「回信 ▸」直达会话）与折叠通讯记录。
- **《异度之刃 2》核心水晶同调抽卡**：收录普通 / 稀有 / 史诗核心水晶、4 种心相增幅器、100 点硬保底与 22 位官方中文稀有异刃零重复池，抽中后可一键写入状态栏并融入主线剧情。

---

## 2. 玩家安装与开玩

### 2.1 环境需求

导入角色卡前，请确认你的 **SillyTavern（酒馆）** 已安装并启用以下两个扩展：

1. **酒馆助手**
2. **提示词模板**

### 2.2 下载与导入（`v0.14.0`）

1. 前往本仓库右侧的 **Releases** 页面下载最新的角色卡文件：**`XenobladeWorld-v0.14.0.png`**（Releases 页面仅发布 `.png` 角色卡文件）。
2. 将 `XenobladeWorld-v0.14.0.png` 直接拖入 SillyTavern 导入为角色卡。
3. **导入或覆盖更新后，请按 `F5` 刷新一次页面**，确保内置面板与按钮正常加载。
4. 确认酒馆助手按钮栏出现 **`剧情控制台`**、**`世界书控制`**、**`以太终端`** 与 **`重新处理变量`** 按钮。

### 2.3 常用快捷命令

- `/xbw-phone`：打开 / 切换以太通讯终端（小手机）
- `/xbw-gacha`：直达核心水晶同调抽卡页
- `/xbw-plot-console` / `/xbw-worldbook-console`：打开剧情控制台 / 世界书控制
- `/xbw-visuals`：打开立绘与状态栏背景图自定义设置

---

## 3. 开发者说明与源码架构

本仓库由作者本人将早期 `v0.60` 单文件版本持续重构成源码工程并开源维护。为控制公开仓库体积，作者本地保留的历史基线快照 `v0.60` 与 `dist/` 构建产物均已通过 `.gitignore` 排除、不上传进 Git 树；**GitHub Releases 仅发布 `.png` 角色卡文件**。

<details>
<summary>展开查看仓库目录结构、本地构建命令（Node.js &gt;= 20）与开发红线</summary>

### 目录地图

| 路径 | 用途说明 |
|---|---|
| `src/fields/` | 角色卡基础文本字段（`description.md`、`first_mes.html` 等） |
| `src/regex/` | 6 条酒馆局部正则与状态栏 / 变量更新美化模板 |
| `src/scripts/` | 5 个内置脚本（`00-MVU.js`、`01-XBW_Opening.js`、`02-XBW_Console.js`、`03-Zod.js`、`04-XBW_Phone.js`） |
| `src/worldbook/` | 615 条绑定世界书条目（系统规则模板 + 七作章节、人物、地点与规则） |
| `src/cover.png` | 角色卡构建封面图（700×1024） |
| `src/card.meta.json` | 角色卡顶层元信息与键序清单 |
| `tools/` | 零第三方依赖的 Node.js 工具链（`extract.mjs`、`build.mjs`、`validate.mjs`、`roundtrip.mjs`、`test-phone-and-gacha.mjs`） |
| `snapshot/snapshot-manifest.json` | 历史基线快照校验清单 |
| `manifest.json` | 版本、世界书启用清单与护栏锚点 |
| `AGENTS.md` / `creative-authority.md` / `NEXT.md` | 工程守则、长期决策账本与版本续接记录 |

### 常用构建与验证命令（`Node.js >= 20`）

```bash
# 运行全部工程护栏、语法与版本一致性校验
npm run validate

# 按 src/ 无损构建 dist/ 角色卡产物
npm run build

# 校验 src 与 dist/ 产物一致性
npm run validate -- --check-dist

# 运行双沙盒无损打包-解包回环验证
npm run roundtrip

# 运行以太终端与核心水晶抽卡单元测试
node tools/test-phone-and-gacha.mjs
```

### 工程红线

修改 `src/` 前请先阅读 [AGENTS.md](AGENTS.md) 与 [creative-authority.md](creative-authority.md)：

1. **MVU 单源锁定**：`src/scripts/00-MVU.js` 保持单一远程源，禁止改为多源加载。
2. **状态栏布局锁定**：`src/regex/01-status-ui.html` 与 `src/scripts/02-XBW_Console.js` 内状态栏模板片段受 SHA-256 护栏锁定。
3. **前端零 `innerHTML` 安全要求**：`04-XBW_Phone.js` 严禁出现 `.innerHTML =`、`.outerHTML =`、`document.write(`、`eval(` 或 `new Function(`。
4. **旧存档向后兼容**：未经明确授权，不变更既有 MVU 变量路径、稳定角色 ID 或 `localStorage` 键名。

</details>

---

## 4. 致谢

- 感谢《异度之刃》系列原作团队以及 SillyTavern 开源社区生态提供的扩展基础。
- 本项目由作者本人自早期 `v0.60` 版本持续迭代重构与开源维护。
