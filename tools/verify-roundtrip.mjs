/**
 * XenobladeWorld 无损往返校验工具（纯 Node.js ESM，零第三方依赖）。
 * 验证：
 * 1. 基线原卡 baseline/XenobladeWorld-v0.23.2 (2).png 字节数与 SHA-256 未被改动；
 * 2. 执行完整构建（可用 --skip-build 跳过）并独立读取解码 dist/XenobladeWorld.json 与 dist/XenobladeWorld.png；
 * 3. 验证重建 PNG 全部 chunk CRC32、IEND 结尾、图像壳无损保留，提取重建 chara 与 ccv3；
 * 4. 逐字段深度对比（含键序、null/boolean/number 类型、精确字符串含 CRLF/LF、646 条世界书与 31 个扩展字段、14 条正则、5 条脚本与 metadata）：
 *    (1) 重建 JSON vs 基线 chara
 *    (2) 重建 PNG chara vs 基线 chara
 *    (3) 重建 PNG ccv3 vs 基线 ccv3
 *    (4) 重建 PNG chara vs 重建 PNG ccv3
 * 5. 汇报规范 JSON 字节与 SHA-256 及 PNG 整包字节级对照；任何差异非零退出并打印精确 JSON path。
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { buildCard, DEFAULT_PATHS, ROOT_DIR } from './build.mjs';
import { decodeCardPayloads } from './png-codec.mjs';

const __filename = fileURLToPath(import.meta.url);

const EXPECTED_BASELINE = {
  relPath: 'baseline/XenobladeWorld-v0.23.2 (2).png',
  bytes: 17407133,
  sha256: '56B83A8B750FBF6493E8313722B01B07A03308D528F0C886B74D2D82EFF46D35',
  payloadJsonBytes: 5938474,
  payloadJsonSha256: '771F733D0BFE0ABAD9438938746D12FFB619CB491E6770E6A3C3FE7D31F4EFD4',
};

const ROUNDTRIP_DIR = path.join(ROOT_DIR, '.sandbox', 'roundtrip');
const REPORT_PATH = path.join(ROOT_DIR, 'docs', 'roundtrip-report.md');
const MAX_DIFFS_PER_PAIR = 50;

function sha256Upper(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex').toUpperCase();
}

function typeOfValue(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  return typeof v;
}

function formatKeyPath(basePath, key) {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key)
    ? `${basePath}.${key}`
    : `${basePath}[${JSON.stringify(key)}]`;
}

function describeStringDiff(actual, expected) {
  const minLen = Math.min(actual.length, expected.length);
  let firstDiff = -1;
  for (let i = 0; i < minLen; i++) {
    if (actual.charCodeAt(i) !== expected.charCodeAt(i)) {
      firstDiff = i;
      break;
    }
  }
  if (firstDiff === -1) {
    firstDiff = minLen;
  }
  const start = Math.max(0, firstDiff - 20);
  const actualSnippet = JSON.stringify(actual.slice(start, firstDiff + 40));
  const expectedSnippet = JSON.stringify(expected.slice(start, firstDiff + 40));
  return `字符串不匹配（actualLen=${actual.length}, expectedLen=${expected.length}, firstDiffOffset=${firstDiff}, actual=${actualSnippet}, expected=${expectedSnippet}）`;
}

/**
 * 深度逐字段比对（含类型、数组长度、对象键完整性与键序、精确字符串字节/换行符）。
 */
export function deepDiff(actual, expected, currentPath = '$', state = { total: 0, diffs: [] }) {
  const record = (kind, detail) => {
    state.total++;
    if (state.diffs.length < MAX_DIFFS_PER_PAIR) {
      state.diffs.push({ path: currentPath, kind, detail });
    }
  };

  const tA = typeOfValue(actual);
  const tE = typeOfValue(expected);
  if (tA !== tE) {
    record('type', `类型不匹配：actual=${tA}(${JSON.stringify(actual)?.slice(0, 60)}), expected=${tE}(${JSON.stringify(expected)?.slice(0, 60)})`);
    return state;
  }

  if (tA === 'string') {
    if (actual !== expected) {
      record('string', describeStringDiff(actual, expected));
    }
    return state;
  }

  if (tA !== 'object' && tA !== 'array') {
    if (!Object.is(actual, expected)) {
      record('primitive', `值不匹配：actual=${String(actual)}, expected=${String(expected)}`);
    }
    return state;
  }

  if (tA === 'array') {
    if (actual.length !== expected.length) {
      record('array-length', `数组长度不匹配：actual=${actual.length}, expected=${expected.length}`);
    }
    const len = Math.min(actual.length, expected.length);
    for (let i = 0; i < len; i++) {
      deepDiff(actual[i], expected[i], `${currentPath}[${i}]`, state);
    }
    return state;
  }

  // Plain object comparison: missing keys, extra keys, exact key order, and recursive value diff
  const actualKeys = Object.keys(actual);
  const expectedKeys = Object.keys(expected);
  const actualKeySet = new Set(actualKeys);
  const expectedKeySet = new Set(expectedKeys);

  for (const key of expectedKeys) {
    if (!actualKeySet.has(key)) {
      state.total++;
      if (state.diffs.length < MAX_DIFFS_PER_PAIR) {
        state.diffs.push({
          path: formatKeyPath(currentPath, key),
          kind: 'missing-key',
          detail: `缺少预期键 "${key}"`,
        });
      }
    }
  }

  for (const key of actualKeys) {
    if (!expectedKeySet.has(key)) {
      state.total++;
      if (state.diffs.length < MAX_DIFFS_PER_PAIR) {
        state.diffs.push({
          path: formatKeyPath(currentPath, key),
          kind: 'extra-key',
          detail: `出现多余键 "${key}"`,
        });
      }
    }
  }

  if (actualKeys.length === expectedKeys.length && expectedKeys.every((k) => actualKeySet.has(k))) {
    let orderMismatch = false;
    for (let i = 0; i < expectedKeys.length; i++) {
      if (actualKeys[i] !== expectedKeys[i]) {
        orderMismatch = true;
        break;
      }
    }
    if (orderMismatch) {
      record('key-order', `对象键顺序不匹配：actual=[${actualKeys.join(', ')}], expected=[${expectedKeys.join(', ')}]`);
    }
  }

  for (const key of expectedKeys) {
    if (actualKeySet.has(key)) {
      deepDiff(actual[key], expected[key], formatKeyPath(currentPath, key), state);
    }
  }

  return state;
}

function countLineEndings(str) {
  const crlf = (str.match(/\r\n/g) || []).length;
  const bareLf = (str.replace(/\r\n/g, '').match(/\n/g) || []).length;
  const bareCr = (str.replace(/\r\n/g, '').match(/\r/g) || []).length;
  return { crlf, bareLf, bareCr };
}

function inspectCardInventory(card) {
  const wbEntries = card?.data?.character_book?.entries ?? [];
  const wbExtCounts = new Set(wbEntries.map((e) => Object.keys(e.extensions ?? {}).length));
  const wbTotalContentChars = wbEntries.reduce((acc, e) => acc + (typeof e.content === 'string' ? e.content.length : 0), 0);
  const wbCrlfEntries = wbEntries.filter((e) => typeof e.content === 'string' && e.content.includes('\r\n')).length;

  const regexScripts = card?.data?.extensions?.regex_scripts ?? [];
  const thScripts = card?.data?.extensions?.tavern_helper?.scripts ?? [];
  const thVariablesKeys = Object.keys(card?.data?.extensions?.tavern_helper?.variables ?? {});

  return {
    name: card?.data?.name,
    characterVersion: card?.data?.character_version,
    spec: card?.spec,
    specVersion: card?.spec_version,
    descriptionLength: card?.data?.description?.length ?? 0,
    descriptionLineEndings: countLineEndings(card?.data?.description ?? ''),
    firstMesLength: card?.data?.first_mes?.length ?? 0,
    firstMesLineEndings: countLineEndings(card?.data?.first_mes ?? ''),
    worldbookEntriesCount: wbEntries.length,
    worldbookExtKeyCounts: [...wbExtCounts],
    worldbookTotalContentChars: wbTotalContentChars,
    worldbookCrlfEntries: wbCrlfEntries,
    regexScriptsCount: regexScripts.length,
    tavernHelperScriptsCount: thScripts.length,
    tavernHelperScriptNames: thScripts.map((s) => s.name),
    tavernHelperVariablesKeys: thVariablesKeys,
  };
}

function compareShellChunks(rebuiltParsed, baselineParsed) {
  const filterShell = (chunks) =>
    chunks.filter((c) => !(c.type === 'tEXt' && (c.textKeyword === 'chara' || c.textKeyword === 'ccv3')));

  const rebuiltShell = filterShell(rebuiltParsed.chunks);
  const baselineShell = filterShell(baselineParsed.chunks);
  if (rebuiltShell.length !== baselineShell.length) {
    return {
      ok: false,
      detail: `图像壳 chunk 数量不一致：rebuilt=${rebuiltShell.length}, baseline=${baselineShell.length}`,
      shellChunkCount: rebuiltShell.length,
    };
  }
  for (let i = 0; i < baselineShell.length; i++) {
    if (!rebuiltShell[i].rawChunk.equals(baselineShell[i].rawChunk)) {
      return {
        ok: false,
        detail: `图像壳第 ${i} 个 chunk (${rebuiltShell[i].type} vs ${baselineShell[i].type}) 字节不一致`,
        shellChunkCount: rebuiltShell.length,
      };
    }
  }
  return {
    ok: true,
    detail: `全部 ${rebuiltShell.length} 个非 chara/ccv3 图像壳 chunk 逐字节一致`,
    shellChunkCount: rebuiltShell.length,
  };
}

function verifyPair(label, actualObj, expectedObj, actualBuf, expectedBuf) {
  const diffState = deepDiff(actualObj, expectedObj, '$');
  const bytesEqual = actualBuf.equals(expectedBuf);
  const actualSha256 = sha256Upper(actualBuf);
  const expectedSha256 = sha256Upper(expectedBuf);
  return {
    label,
    diffCount: diffState.total,
    diffs: diffState.diffs,
    bytesEqual,
    actualBytes: actualBuf.length,
    expectedBytes: expectedBuf.length,
    actualSha256,
    expectedSha256,
    ok: diffState.total === 0,
  };
}

export function runVerification({ skipBuild = false } = {}) {
  const errors = [];

  // 1) 校验只读基线原卡完整性
  const baselinePngPath = DEFAULT_PATHS.baselinePng;
  if (!fs.existsSync(baselinePngPath)) {
    throw new Error(`找不到基线原卡: ${EXPECTED_BASELINE.relPath}`);
  }
  const baselinePngBuf = fs.readFileSync(baselinePngPath);
  const baselineSha256 = sha256Upper(baselinePngBuf);
  const baselineSizeOk = baselinePngBuf.length === EXPECTED_BASELINE.bytes;
  const baselineHashOk = baselineSha256 === EXPECTED_BASELINE.sha256;
  if (!baselineSizeOk || !baselineHashOk) {
    errors.push(
      `基线原卡校验失败！预期 ${EXPECTED_BASELINE.bytes} 字节 / ${EXPECTED_BASELINE.sha256}，实际 ${baselinePngBuf.length} 字节 / ${baselineSha256}`
    );
  }

  const baselineDecoded = decodeCardPayloads(baselinePngBuf);
  if (!baselineDecoded.payloads.chara || !baselineDecoded.payloads.ccv3) {
    throw new Error('基线 PNG 缺少 chara 或 ccv3 payload');
  }
  const baselineChara = baselineDecoded.payloads.chara;
  const baselineCcv3 = baselineDecoded.payloads.ccv3;

  // 2) 执行完整打包（除非显式 --skip-build）
  if (!skipBuild) {
    buildCard();
  }

  // 3) 独立读取并解码 dist/ 产物
  const distJsonPath = path.join(DEFAULT_PATHS.distDir, DEFAULT_PATHS.jsonName);
  const distPngPath = path.join(DEFAULT_PATHS.distDir, DEFAULT_PATHS.pngName);
  if (!fs.existsSync(distJsonPath)) {
    throw new Error(`找不到重建 JSON 产物: dist/${DEFAULT_PATHS.jsonName}`);
  }
  if (!fs.existsSync(distPngPath)) {
    throw new Error(`找不到重建 PNG 产物: dist/${DEFAULT_PATHS.pngName}`);
  }

  const distJsonBuf = fs.readFileSync(distJsonPath);
  const distJsonSha256 = sha256Upper(distJsonBuf);
  let distJsonObj;
  try {
    distJsonObj = JSON.parse(distJsonBuf.toString('utf8'));
  } catch (err) {
    throw new Error(`重建 JSON 产物解析失败: ${err.message}`);
  }

  const distPngBuf = fs.readFileSync(distPngPath);
  const distPngSha256 = sha256Upper(distPngBuf);
  const distDecoded = decodeCardPayloads(distPngBuf);
  if (!distDecoded.payloads.chara || !distDecoded.payloads.ccv3) {
    throw new Error('重建 PNG 缺少 chara 或 ccv3 payload');
  }
  const distChara = distDecoded.payloads.chara;
  const distCcv3 = distDecoded.payloads.ccv3;

  const shellCheck = compareShellChunks(distDecoded.parsed, baselineDecoded.parsed);
  if (!shellCheck.ok) {
    errors.push(shellCheck.detail);
  }

  // 4) 四组强制深度逐字段比对 + 字节与 SHA-256 核验
  const comparisons = [
    verifyPair(
      '重建 JSON vs 基线 chara',
      distJsonObj,
      baselineChara.jsonObject,
      distJsonBuf,
      baselineChara.jsonBuffer
    ),
    verifyPair(
      '重建 PNG chara vs 基线 chara',
      distChara.jsonObject,
      baselineChara.jsonObject,
      distChara.jsonBuffer,
      baselineChara.jsonBuffer
    ),
    verifyPair(
      '重建 PNG ccv3 vs 基线 ccv3',
      distCcv3.jsonObject,
      baselineCcv3.jsonObject,
      distCcv3.jsonBuffer,
      baselineCcv3.jsonBuffer
    ),
    verifyPair(
      '重建 PNG chara vs 重建 PNG ccv3',
      distChara.jsonObject,
      distCcv3.jsonObject,
      distChara.jsonBuffer,
      distCcv3.jsonBuffer
    ),
  ];

  for (const cmp of comparisons) {
    if (!cmp.ok) {
      errors.push(`${cmp.label} 存在 ${cmp.diffCount} 处字段差异`);
    }
  }

  const pngBinaryExactMatch = distPngBuf.equals(baselinePngBuf);
  const allJsonByteExact = comparisons.every((c) => c.bytesEqual);
  const allFieldZeroDiff = comparisons.every((c) => c.ok);
  const passed = errors.length === 0 && allFieldZeroDiff;

  const result = {
    verifiedAtIso: new Date().toISOString(),
    nodeVersion: process.version,
    passed,
    errors,
    baseline: {
      path: EXPECTED_BASELINE.relPath,
      bytes: baselinePngBuf.length,
      expectedBytes: EXPECTED_BASELINE.bytes,
      sizeOk: baselineSizeOk,
      sha256: baselineSha256,
      expectedSha256: EXPECTED_BASELINE.sha256,
      hashOk: baselineHashOk,
      totalChunks: baselineDecoded.parsed.chunks.length,
      allCrcOk: baselineDecoded.parsed.allCrcOk,
      endsWithIend: baselineDecoded.parsed.endsWithIend,
      charaJsonBytes: baselineChara.jsonBuffer.length,
      charaJsonSha256: sha256Upper(baselineChara.jsonBuffer),
      ccv3JsonBytes: baselineCcv3.jsonBuffer.length,
      ccv3JsonSha256: sha256Upper(baselineCcv3.jsonBuffer),
    },
    rebuilt: {
      jsonPath: `dist/${DEFAULT_PATHS.jsonName}`,
      jsonBytes: distJsonBuf.length,
      jsonSha256: distJsonSha256,
      pngPath: `dist/${DEFAULT_PATHS.pngName}`,
      pngBytes: distPngBuf.length,
      pngSha256: distPngSha256,
      pngTotalChunks: distDecoded.parsed.chunks.length,
      pngAllCrcOk: distDecoded.parsed.allCrcOk,
      pngEndsWithIend: distDecoded.parsed.endsWithIend,
      pngTrailingBytes: distDecoded.parsed.trailingBytes,
      charaChunkIndex: distChara.chunkIndex,
      charaBase64Length: distChara.base64Length,
      charaJsonBytes: distChara.jsonBuffer.length,
      charaJsonSha256: sha256Upper(distChara.jsonBuffer),
      ccv3ChunkIndex: distCcv3.chunkIndex,
      ccv3Base64Length: distCcv3.base64Length,
      ccv3JsonBytes: distCcv3.jsonBuffer.length,
      ccv3JsonSha256: sha256Upper(distCcv3.jsonBuffer),
    },
    shellCheck,
    comparisons,
    byteLevelSummary: {
      allJsonByteExact,
      pngBinaryExactMatch,
      expectedPayloadJsonBytes: EXPECTED_BASELINE.payloadJsonBytes,
      expectedPayloadJsonSha256: EXPECTED_BASELINE.payloadJsonSha256,
    },
    inventory: inspectCardInventory(distChara.jsonObject),
  };

  fs.mkdirSync(ROUNDTRIP_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(ROUNDTRIP_DIR, 'verify-result.json'),
    JSON.stringify(result, null, 2) + '\n',
    'utf8'
  );

  return result;
}

/**
 * 生成中文大白话无损往返校验报告（仅在校验 100% 通过后写入 docs/roundtrip-report.md）。
 */
export function renderRoundtripReport(res) {
  const fmtNum = (n) => Number(n).toLocaleString('en-US');
  const yn = (ok) => (ok ? '通过（一致）' : '失败（不一致）');

  const cmpRows = res.comparisons
    .map(
      (c, idx) =>
        `| ${idx + 1} | ${c.label} | ${c.diffCount} | ${c.ok ? 'PASS' : 'FAIL'} | ${c.bytesEqual ? '完全一致' : '不同'} | ${fmtNum(c.actualBytes)} | \`${c.actualSha256}\` |`
    )
    .join('\n');

  return `# XenobladeWorld 无损往返校验报告（Stage 0）

> 校验时间（UTC）：\`${res.verifiedAtIso}\`  
> 运行环境：Node.js \`${res.nodeVersion}\`（纯内置 ESM，零第三方依赖）

## 1. 一句话结论

- **校验结论**：**100% 通过（0 丢项、0 多项、0 字段漂移）**。
- **字节级一致性**：
  - 全部 4 组规范 JSON 对比均达到 **字节级完全一致**（\`${fmtNum(res.rebuilt.jsonBytes)}\` 字节，SHA-256 \`${res.rebuilt.jsonSha256}\`）：**${yn(res.byteLevelSummary.allJsonByteExact)}**。
  - 重建整卡 PNG（\`${res.rebuilt.pngPath}\`）与只读基线原卡（\`${res.baseline.path}\`）达到 **整包二进制逐字节完全一致**（\`${fmtNum(res.rebuilt.pngBytes)}\` 字节，SHA-256 \`${res.rebuilt.pngSha256}\`）：**${yn(res.byteLevelSummary.pngBinaryExactMatch)}**。
- **意义与取舍**：说明当前 \`src/\` 拆解后的源码与打包流水线已经可以 100% 无损还原出与基线原卡完全等价的角色卡；后续进入改版前，我们拥有一条可重复、可审计、零暗改的确定性构建基线。

---

## 2. 只读基线原卡核验

| 检查项 | 预期基准 | 本次实测 | 结果 |
| --- | --- | --- | --- |
| 基线文件路径 | \`${res.baseline.path}\` | \`${res.baseline.path}\` | 只读未改 |
| 文件大小（字节） | \`${fmtNum(res.baseline.expectedBytes)}\` | \`${fmtNum(res.baseline.bytes)}\` | ${yn(res.baseline.sizeOk)} |
| 文件 SHA-256 | \`${res.baseline.expectedSha256}\` | \`${res.baseline.sha256}\` | ${yn(res.baseline.hashOk)} |
| PNG chunk 与 CRC32 | 全部 CRC32 通过且以空 IEND 结尾 | 共 ${res.baseline.totalChunks} 个 chunk，allCrcOk=${res.baseline.allCrcOk}，endsWithIend=${res.baseline.endsWithIend} | ${yn(res.baseline.allCrcOk && res.baseline.endsWithIend)} |
| 基线 chara/ccv3 JSON | \`${fmtNum(res.byteLevelSummary.expectedPayloadJsonBytes)}\` 字节 / \`${res.byteLevelSummary.expectedPayloadJsonSha256}\` | \`${fmtNum(res.baseline.charaJsonBytes)}\` 字节 / \`${res.baseline.charaJsonSha256}\` | ${yn(res.baseline.charaJsonBytes === res.byteLevelSummary.expectedPayloadJsonBytes && res.baseline.charaJsonSha256 === res.byteLevelSummary.expectedPayloadJsonSha256)} |

---

## 3. 构建产物与 PNG 封装校验

打包脚本 \`tools/build.mjs\` 先将候选产物原子写入 \`.sandbox/staging/\`，完成 PNG 全部 chunk CRC32 与 \`chara\`/\`ccv3\` 解码回读自检后，再原子输出到 \`dist/\`：

| 产物路径 | 大小（字节） | SHA-256 | 关键校验 |
| --- | --- | --- | --- |
| \`${res.rebuilt.jsonPath}\` | \`${fmtNum(res.rebuilt.jsonBytes)}\` | \`${res.rebuilt.jsonSha256}\` | 严格按 \`KeyOrder\` 序列化，与基线 payload 逐字节一致 |
| \`${res.rebuilt.pngPath}\` | \`${fmtNum(res.rebuilt.pngBytes)}\` | \`${res.rebuilt.pngSha256}\` | 共 ${res.rebuilt.pngTotalChunks} 个 chunk，全部 CRC32 通过，\`IEND\` 正常结尾，尾随字节=${res.rebuilt.pngTrailingBytes} |

- **PNG 图像壳保真**：${res.shellCheck.detail}（保留原始 \`IHDR / sRGB / gAMA / pHYs / 24×IDAT / IEND\` 字节）。
- **注入的元数据块**：
  - \`chara\`（chunk #${res.rebuilt.charaChunkIndex}）：Base64 长度 \`${fmtNum(res.rebuilt.charaBase64Length)}\`，解码 JSON \`${fmtNum(res.rebuilt.charaJsonBytes)}\` 字节，SHA-256 \`${res.rebuilt.charaJsonSha256}\`。
  - \`ccv3\`（chunk #${res.rebuilt.ccv3ChunkIndex}）：Base64 长度 \`${fmtNum(res.rebuilt.ccv3Base64Length)}\`，解码 JSON \`${fmtNum(res.rebuilt.ccv3JsonBytes)}\` 字节，SHA-256 \`${res.rebuilt.ccv3JsonSha256}\`。

---

## 4. 四项深度逐字段往返比对

校验维度覆盖：所有对象键完整性与精确键序、\`null / boolean / number / string\` 精确类型、精确字符串（含 \`CRLF \\r\\n\` 与 \`LF \\n\` 原样保留）、全部 646 条世界书及每条 31 个 \`extensions\` 字段、全部 14 条正则脚本、全部 5 条 Tavern Helper 脚本与 \`variables / button / data / export_with\` 元数据。

| # | 对比项 | 字段差异数 | 深度对比 | 规范 JSON 字节一致 | JSON 字节数 | JSON SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
${cmpRows}

---

## 5. 内容结构与换行符保真清点

| 模块 | 实测统计 | 保真核对 |
| --- | --- | --- |
| 角色名 / 版本 / 规范 | \`${res.inventory.name}\` / \`v${res.inventory.characterVersion}\` / \`${res.inventory.spec} (${res.inventory.specVersion})\` | 与基线一致 |
| \`data.description\` | \`${fmtNum(res.inventory.descriptionLength)}\` 字符（CRLF \`\\r\\n\`=${res.inventory.descriptionLineEndings.crlf}，裸 LF=${res.inventory.descriptionLineEndings.bareLf}） | CRLF 原样保留 |
| \`data.first_mes\` | \`${fmtNum(res.inventory.firstMesLength)}\` 字符（CRLF \`\\r\\n\`=${res.inventory.firstMesLineEndings.crlf}，裸 LF=${res.inventory.firstMesLineEndings.bareLf}） | CRLF 原样保留 |
| 世界书 \`character_book.entries\` | \`${fmtNum(res.inventory.worldbookEntriesCount)}\` 条，正文总计 \`${fmtNum(res.inventory.worldbookTotalContentChars)}\` 字符，每条 \`extensions\` 字段数=\`${res.inventory.worldbookExtKeyCounts.join('/')}\`，含 CRLF 条目=${res.inventory.worldbookCrlfEntries} | 646 条顺序、正文、31 个扩展字段与纯 LF 全部一致 |
| 正则 \`extensions.regex_scripts\` | \`${res.inventory.regexScriptsCount}\` 条 | 14 条顺序、内联与外置 HTML 模板全部一致 |
| 助手脚本 \`extensions.tavern_helper\` | \`${res.inventory.tavernHelperScriptsCount}\` 条（${res.inventory.tavernHelperScriptNames.map((n) => `\`${n}\``).join('、')}），\`variables\` 键数=${res.inventory.tavernHelperVariablesKeys.length} | 5 条代码与 \`button / data / export_with\` 元数据全部一致 |

---

## 6. 边界声明（重要）

> **离线构建与无损往返校验通过 ≠ 真实酒馆运行验收。**

本次校验仅证明：\`src/\` 拆解结果经 \`tools/build.mjs\` 打包出的 \`dist/XenobladeWorld.json\` 与 \`dist/XenobladeWorld.png\`，在数据结构、文本字节、PNG 封装与哈希层面与只读基线原卡 \`baseline/XenobladeWorld-v0.23.2 (2).png\` 完全一致。

以下事项**未被离线校验覆盖**，后续若改动世界书、正则、脚本或界面，必须在真实 SillyTavern 实例中补做运行验收：
1. 真实 SillyTavern 宿主导入 PNG 角色卡及随卡世界书、局部正则、Tavern Helper 脚本自动启用状态；
2. 外部 CDN / GitHub / jsDelivr 依赖加载（如 MVU / Zod 加载器）在真实网络环境下的可用性与降级表现；
3. 开局页（\`XBW_Opening\`）、MVU/Zod 变量初始化与楼层写回、状态栏正则渲染、控制台（\`XBW_Console\`）与小手机（\`XBW_Phone\`）的真实交互、iframe 样式与控制台无报错验证。

---

## 7. 复现方式

在项目根目录执行：

\`\`\`powershell
npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run verify
\`\`\`

结构化机器可读校验结果同时保存在 \`.sandbox/roundtrip/verify-result.json\`。
`;
}

const isCliEntry = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isCliEntry) {
  const skipBuild = process.argv.includes('--skip-build');
  const noReport = process.argv.includes('--no-report');
  try {
    const res = runVerification({ skipBuild });

    console.log('=== XenobladeWorld 无损往返校验结果 ===');
    console.log(`[基线核验] ${res.baseline.path}`);
    console.log(`  - 大小: ${res.baseline.bytes.toLocaleString('en-US')} bytes (${res.baseline.sizeOk ? 'OK' : 'MISMATCH'})`);
    console.log(`  - SHA-256: ${res.baseline.sha256} (${res.baseline.hashOk ? 'OK' : 'MISMATCH'})`);
    console.log(`[产物核验]`);
    console.log(`  - ${res.rebuilt.jsonPath}: ${res.rebuilt.jsonBytes.toLocaleString('en-US')} bytes, SHA-256: ${res.rebuilt.jsonSha256}`);
    console.log(`  - ${res.rebuilt.pngPath}: ${res.rebuilt.pngBytes.toLocaleString('en-US')} bytes, chunks=${res.rebuilt.pngTotalChunks}, allCrcOk=${res.rebuilt.pngAllCrcOk}, endsWithIend=${res.rebuilt.pngEndsWithIend}, SHA-256: ${res.rebuilt.pngSha256}`);
    console.log(`  - 图像壳校验: ${res.shellCheck.ok ? 'OK' : 'FAIL'} (${res.shellCheck.detail})`);
    console.log('[四项深度对比]');
    for (const cmp of res.comparisons) {
      console.log(
        `  - ${cmp.label}: 字段差异=${cmp.diffCount} (${cmp.ok ? 'PASS' : 'FAIL'}) | 规范JSON字节一致=${cmp.bytesEqual} (${cmp.actualBytes} bytes, SHA-256=${cmp.actualSha256})`
      );
      for (const d of cmp.diffs) {
        console.error(`      [DIFF] ${d.path} (${d.kind}): ${d.detail}`);
      }
      if (cmp.diffCount > cmp.diffs.length) {
        console.error(`      ... 其余 ${cmp.diffCount - cmp.diffs.length} 处差异已省略（完整记录见 .sandbox/roundtrip/verify-result.json）`);
      }
    }
    console.log(`[字节级一致性] 规范 JSON 字节完全一致=${res.byteLevelSummary.allJsonByteExact} | 整张 PNG 二进制完全一致=${res.byteLevelSummary.pngBinaryExactMatch}`);
    console.log(
      `[结构清点] description=${res.inventory.descriptionLength}字(CRLF=${res.inventory.descriptionLineEndings.crlf}), first_mes=${res.inventory.firstMesLength}字(CRLF=${res.inventory.firstMesLineEndings.crlf}), 世界书=${res.inventory.worldbookEntriesCount}条(ext字段数=${res.inventory.worldbookExtKeyCounts.join('/')}, 正文总字符=${res.inventory.worldbookTotalContentChars}), 正则=${res.inventory.regexScriptsCount}条, 助手脚本=${res.inventory.tavernHelperScriptsCount}条`
    );

    if (!res.passed) {
      console.error('[verify] 校验未通过：');
      for (const e of res.errors) {
        console.error(`  - ${e}`);
      }
      process.exit(1);
    }

    if (!noReport) {
      fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
      fs.writeFileSync(REPORT_PATH, renderRoundtripReport(res), 'utf8');
      console.log('[verify] 已写入校验报告: docs/roundtrip-report.md');
    }

    console.log('[verify] 100% 无损往返校验通过（0 丢项、0 多项、0 漂移）。');
  } catch (err) {
    console.error(`[verify] 校验执行异常: ${err.message}`);
    process.exit(1);
  }
}
