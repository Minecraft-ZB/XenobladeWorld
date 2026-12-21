# XenobladeWorld 无损往返校验报告（Stage 0）

> 校验时间（UTC）：`2026-12-21T18:21:47.855Z`  
> 运行环境：Node.js `v24.16.0`（纯内置 ESM，零第三方依赖）

## 1. 一句话结论

- **校验结论**：**100% 通过（0 丢项、0 多项、0 字段漂移）**。
- **字节级一致性**：
  - 全部 4 组规范 JSON 对比均达到 **字节级完全一致**（`5,938,474` 字节，SHA-256 `771F733D0BFE0ABAD9438938746D12FFB619CB491E6770E6A3C3FE7D31F4EFD4`）：**通过（一致）**。
  - 重建整卡 PNG（`dist/XenobladeWorld.png`）与只读基线原卡（`baseline/XenobladeWorld-v0.23.2 (2).png`）达到 **整包二进制逐字节完全一致**（`17,407,133` 字节，SHA-256 `56B83A8B750FBF6493E8313722B01B07A03308D528F0C886B74D2D82EFF46D35`）：**通过（一致）**。
- **意义与取舍**：说明当前 `src/` 拆解后的源码与打包流水线已经可以 100% 无损还原出与基线原卡完全等价的角色卡；后续进入改版前，我们拥有一条可重复、可审计、零暗改的确定性构建基线。

---

## 2. 只读基线原卡核验

| 检查项 | 预期基准 | 本次实测 | 结果 |
| --- | --- | --- | --- |
| 基线文件路径 | `baseline/XenobladeWorld-v0.23.2 (2).png` | `baseline/XenobladeWorld-v0.23.2 (2).png` | 只读未改 |
| 文件大小（字节） | `17,407,133` | `17,407,133` | 通过（一致） |
| 文件 SHA-256 | `56B83A8B750FBF6493E8313722B01B07A03308D528F0C886B74D2D82EFF46D35` | `56B83A8B750FBF6493E8313722B01B07A03308D528F0C886B74D2D82EFF46D35` | 通过（一致） |
| PNG chunk 与 CRC32 | 全部 CRC32 通过且以空 IEND 结尾 | 共 31 个 chunk，allCrcOk=true，endsWithIend=true | 通过（一致） |
| 基线 chara/ccv3 JSON | `5,938,474` 字节 / `771F733D0BFE0ABAD9438938746D12FFB619CB491E6770E6A3C3FE7D31F4EFD4` | `5,938,474` 字节 / `771F733D0BFE0ABAD9438938746D12FFB619CB491E6770E6A3C3FE7D31F4EFD4` | 通过（一致） |

---

## 3. 构建产物与 PNG 封装校验

打包脚本 `tools/build.mjs` 先将候选产物原子写入 `.sandbox/staging/`，完成 PNG 全部 chunk CRC32 与 `chara`/`ccv3` 解码回读自检后，再原子输出到 `dist/`：

| 产物路径 | 大小（字节） | SHA-256 | 关键校验 |
| --- | --- | --- | --- |
| `dist/XenobladeWorld.json` | `5,938,474` | `771F733D0BFE0ABAD9438938746D12FFB619CB491E6770E6A3C3FE7D31F4EFD4` | 严格按 `KeyOrder` 序列化，与基线 payload 逐字节一致 |
| `dist/XenobladeWorld.png` | `17,407,133` | `56B83A8B750FBF6493E8313722B01B07A03308D528F0C886B74D2D82EFF46D35` | 共 31 个 chunk，全部 CRC32 通过，`IEND` 正常结尾，尾随字节=0 |

- **PNG 图像壳保真**：全部 29 个非 chara/ccv3 图像壳 chunk 逐字节一致（保留原始 `IHDR / sRGB / gAMA / pHYs / 24×IDAT / IEND` 字节）。
- **注入的元数据块**：
  - `chara`（chunk #28）：Base64 长度 `7,917,968`，解码 JSON `5,938,474` 字节，SHA-256 `771F733D0BFE0ABAD9438938746D12FFB619CB491E6770E6A3C3FE7D31F4EFD4`。
  - `ccv3`（chunk #29）：Base64 长度 `7,917,968`，解码 JSON `5,938,474` 字节，SHA-256 `771F733D0BFE0ABAD9438938746D12FFB619CB491E6770E6A3C3FE7D31F4EFD4`。

---

## 4. 四项深度逐字段往返比对

校验维度覆盖：所有对象键完整性与精确键序、`null / boolean / number / string` 精确类型、精确字符串（含 `CRLF \r\n` 与 `LF \n` 原样保留）、全部 646 条世界书及每条 31 个 `extensions` 字段、全部 14 条正则脚本、全部 5 条 Tavern Helper 脚本与 `variables / button / data / export_with` 元数据。

| # | 对比项 | 字段差异数 | 深度对比 | 规范 JSON 字节一致 | JSON 字节数 | JSON SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 重建 JSON vs 基线 chara | 0 | PASS | 完全一致 | 5,938,474 | `771F733D0BFE0ABAD9438938746D12FFB619CB491E6770E6A3C3FE7D31F4EFD4` |
| 2 | 重建 PNG chara vs 基线 chara | 0 | PASS | 完全一致 | 5,938,474 | `771F733D0BFE0ABAD9438938746D12FFB619CB491E6770E6A3C3FE7D31F4EFD4` |
| 3 | 重建 PNG ccv3 vs 基线 ccv3 | 0 | PASS | 完全一致 | 5,938,474 | `771F733D0BFE0ABAD9438938746D12FFB619CB491E6770E6A3C3FE7D31F4EFD4` |
| 4 | 重建 PNG chara vs 重建 PNG ccv3 | 0 | PASS | 完全一致 | 5,938,474 | `771F733D0BFE0ABAD9438938746D12FFB619CB491E6770E6A3C3FE7D31F4EFD4` |

---

## 5. 内容结构与换行符保真清点

| 模块 | 实测统计 | 保真核对 |
| --- | --- | --- |
| 角色名 / 版本 / 规范 | `XenobladeWorld` / `v0.23.2` / `chara_card_v3 (3.0)` | 与基线一致 |
| `data.description` | `268` 字符（CRLF `\r\n`=2，裸 LF=0） | CRLF 原样保留 |
| `data.first_mes` | `369` 字符（CRLF `\r\n`=6，裸 LF=0） | CRLF 原样保留 |
| 世界书 `character_book.entries` | `646` 条，正文总计 `1,115,308` 字符，每条 `extensions` 字段数=`31`，含 CRLF 条目=0 | 646 条顺序、正文、31 个扩展字段与纯 LF 全部一致 |
| 正则 `extensions.regex_scripts` | `14` 条 | 14 条顺序、内联与外置 HTML 模板全部一致 |
| 助手脚本 `extensions.tavern_helper` | `5` 条（`MVU`、`XBW_Opening`、`XBW_Console`、`Zod`、`XBW_Phone`），`variables` 键数=0 | 5 条代码与 `button / data / export_with` 元数据全部一致 |

---

## 6. 边界声明（重要）

> **离线构建与无损往返校验通过 ≠ 真实酒馆运行验收。**

本次校验仅证明：`src/` 拆解结果经 `tools/build.mjs` 打包出的 `dist/XenobladeWorld.json` 与 `dist/XenobladeWorld.png`，在数据结构、文本字节、PNG 封装与哈希层面与只读基线原卡 `baseline/XenobladeWorld-v0.23.2 (2).png` 完全一致。

以下事项**未被离线校验覆盖**，后续若改动世界书、正则、脚本或界面，必须在真实 SillyTavern 实例中补做运行验收：
1. 真实 SillyTavern 宿主导入 PNG 角色卡及随卡世界书、局部正则、Tavern Helper 脚本自动启用状态；
2. 外部 CDN / GitHub / jsDelivr 依赖加载（如 MVU / Zod 加载器）在真实网络环境下的可用性与降级表现；
3. 开局页（`XBW_Opening`）、MVU/Zod 变量初始化与楼层写回、状态栏正则渲染、控制台（`XBW_Console`）与小手机（`XBW_Phone`）的真实交互、iframe 样式与控制台无报错验证。

---

## 7. 复现方式

在项目根目录执行：

```powershell
npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run verify
```

结构化机器可读校验结果同时保存在 `.sandbox/roundtrip/verify-result.json`。
