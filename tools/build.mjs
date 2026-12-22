/**
 * XenobladeWorld 无损源码打包器（纯 Node.js ESM，零第三方依赖）。
 * - 读取 src/ 4 个 manifest 及全部外部引用文件（禁止路径逃逸出 src/）
 * - 校验重复 ID、缺失文件、字段冲突与 KeyOrder 完整性
 * - 严格按 KeyOrder 组装完整角色卡 JSON
 * - 先在系统临时目录原子暂存并回读校验 PNG CRC32 与 chara/ccv3 解码一致，校验通过后原子发布到 dist/ 并自动清理临时目录
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { decodeCardPayloads, embedCardIntoPng } from './png-codec.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const ROOT_DIR = path.resolve(__dirname, '..');
export const DEFAULT_PATHS = {
  srcDir: path.join(ROOT_DIR, 'src'),
  coverPng: path.join(ROOT_DIR, 'src', 'card', 'cover.png'),
  baselinePng: path.join(ROOT_DIR, 'baseline', 'XenobladeWorld-v0.23.2 (2).png'),
  stagingDir: null,
  distDir: path.join(ROOT_DIR, 'dist'),
  jsonName: null,
  pngName: null,
};

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function sha256Upper(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex').toUpperCase();
}

function readJsonFile(absPath, label) {
  if (!fs.existsSync(absPath)) {
    throw new Error(`[${label}] 找不到清单文件: ${path.relative(ROOT_DIR, absPath)}`);
  }
  const raw = fs.readFileSync(absPath, 'utf8');
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new Error(`[${label}] JSON 解析失败 (${path.relative(ROOT_DIR, absPath)}): ${err.message}`);
  }
}

/**
 * 按契约第 3 节统一使用 path.resolve(srcDir, relPath) 解析外部引用文件，禁止路径逃逸出 src/。
 */
export function resolveSrcFile(srcDir, relPath, contextLabel) {
  if (typeof relPath !== 'string' || relPath.length === 0) {
    throw new Error(`[${contextLabel}] 引用路径必须为非空字符串`);
  }
  if (relPath.includes('\0')) {
    throw new Error(`[${contextLabel}] 引用路径包含非法空字节`);
  }
  if (path.isAbsolute(relPath)) {
    throw new Error(`[${contextLabel}] 禁止使用绝对路径: ${relPath}`);
  }
  if (relPath.includes('\\')) {
    throw new Error(`[${contextLabel}] 引用路径必须使用正斜杠: ${relPath}`);
  }

  const normalizedSrc = path.resolve(srcDir);
  const resolved = path.resolve(normalizedSrc, relPath);
  const relCheck = path.relative(normalizedSrc, resolved);
  if (relCheck === '' || relCheck.startsWith('..') || path.isAbsolute(relCheck)) {
    throw new Error(`[${contextLabel}] 路径逃逸出 src/ 目录: ${relPath}`);
  }

  if (!fs.existsSync(resolved)) {
    throw new Error(`[${contextLabel}] 引用文件不存在: ${relPath}`);
  }
  const stat = fs.statSync(resolved);
  if (!stat.isFile()) {
    throw new Error(`[${contextLabel}] 引用路径不是普通文件: ${relPath}`);
  }
  return resolved;
}

/**
 * 严格按 keyOrder 组装对象，校验缺失键、多余键和重复键序。
 */
export function assembleOrderedObject(fields, keyOrder, contextLabel) {
  if (!isPlainObject(fields)) {
    throw new Error(`[${contextLabel}] 字段映射必须为普通对象`);
  }
  if (!Array.isArray(keyOrder) || keyOrder.length === 0) {
    throw new Error(`[${contextLabel}] keyOrder 必须为非空数组`);
  }

  const seenOrderKeys = new Set();
  for (const key of keyOrder) {
    if (typeof key !== 'string') {
      throw new Error(`[${contextLabel}] keyOrder 包含非字符串键: ${String(key)}`);
    }
    if (seenOrderKeys.has(key)) {
      throw new Error(`[${contextLabel}] keyOrder 存在重复键: ${key}`);
    }
    seenOrderKeys.add(key);
  }

  const actualKeys = Object.keys(fields);
  const missingKeys = keyOrder.filter((k) => !Object.prototype.hasOwnProperty.call(fields, k));
  if (missingKeys.length > 0) {
    throw new Error(`[${contextLabel}] 缺少 KeyOrder 声明的必填字段: ${missingKeys.join(', ')}`);
  }

  const extraKeys = actualKeys.filter((k) => !seenOrderKeys.has(k));
  if (extraKeys.length > 0) {
    throw new Error(`[${contextLabel}] 存在未在 KeyOrder 声明的多余字段: ${extraKeys.join(', ')}`);
  }

  const ordered = {};
  for (const key of keyOrder) {
    ordered[key] = fields[key];
  }
  return ordered;
}

function assertNoKeyCollisions(baseObj, addedKeys, contextLabel) {
  for (const key of addedKeys) {
    if (Object.prototype.hasOwnProperty.call(baseObj, key)) {
      throw new Error(`[${contextLabel}] 字段冲突：不应同时在基础对象中声明 "${key}"`);
    }
  }
}

/**
 * 原子写入文件：先写入同目录临时文件再 rename 覆盖目标。
 */
function writeFileAtomic(targetPath, buffer) {
  const dir = path.dirname(targetPath);
  fs.mkdirSync(dir, { recursive: true });
  const baseName = path.basename(targetPath);
  const tmpPath = path.join(dir, `.${baseName}.tmp.${process.pid}.${Date.now()}`);
  try {
    fs.writeFileSync(tmpPath, buffer);
    fs.renameSync(tmpPath, targetPath);
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // ignore cleanup errors
    }
    throw err;
  }
}

function buildWorldbook(srcDir) {
  const manifestPath = path.join(srcDir, 'worldbook', 'manifest.json');
  const manifest = readJsonFile(manifestPath, 'worldbook/manifest.json');

  if (manifest.schemaVersion !== 1) {
    throw new Error(`[worldbook/manifest.json] 不支持的 schemaVersion: ${manifest.schemaVersion}`);
  }
  if (typeof manifest.name !== 'string') {
    throw new Error('[worldbook/manifest.json] 缺少字符串字段 name');
  }
  if (!isPlainObject(manifest.extensions)) {
    throw new Error('[worldbook/manifest.json] 缺少对象字段 extensions');
  }
  if (!Array.isArray(manifest.entries)) {
    throw new Error('[worldbook/manifest.json] 缺少数组字段 entries');
  }

  const seenIds = new Set();
  const seenFiles = new Set();
  const builtEntries = [];

  for (let i = 0; i < manifest.entries.length; i++) {
    const entry = manifest.entries[i];
    const ctx = `worldbook.entries[${i}]`;
    if (!isPlainObject(entry)) {
      throw new Error(`[${ctx}] 条目必须为对象`);
    }
    if (entry.id === undefined || entry.id === null) {
      throw new Error(`[${ctx}] 缺少 id 字段`);
    }
    if (seenIds.has(entry.id)) {
      throw new Error(`[${ctx}] 检测到重复的世界书条目 id: ${entry.id}`);
    }
    seenIds.add(entry.id);

    const hasInlineContent = Object.prototype.hasOwnProperty.call(entry, 'content');
    const hasContentFile = Object.prototype.hasOwnProperty.call(entry, 'contentFile');
    if (hasInlineContent && hasContentFile) {
      throw new Error(`[${ctx}] (id=${entry.id}) content 与 contentFile 冲突，禁止同时存在`);
    }
    if (!hasContentFile) {
      throw new Error(`[${ctx}] (id=${entry.id}) 缺少必填字段 contentFile`);
    }

    const absContentPath = resolveSrcFile(srcDir, entry.contentFile, `${ctx}(id=${entry.id}).contentFile`);
    if (seenFiles.has(absContentPath)) {
      throw new Error(`[${ctx}] (id=${entry.id}) 重复引用同一个世界书正文文件: ${entry.contentFile}`);
    }
    seenFiles.add(absContentPath);

    const contentText = fs.readFileSync(absContentPath, 'utf8');
    const { contentFile: _ignored, ...restFields } = entry;
    const assembled = assembleOrderedObject(
      { ...restFields, content: contentText },
      manifest.entryKeyOrder,
      `${ctx}(id=${entry.id})`
    );
    builtEntries.push(assembled);
  }

  return assembleOrderedObject(
    {
      entries: builtEntries,
      name: manifest.name,
      extensions: manifest.extensions,
    },
    manifest.bookKeyOrder,
    'character_book'
  );
}

function buildRegexScripts(srcDir) {
  const manifestPath = path.join(srcDir, 'regex', 'manifest.json');
  const manifest = readJsonFile(manifestPath, 'regex/manifest.json');

  if (manifest.schemaVersion !== 1) {
    throw new Error(`[regex/manifest.json] 不支持的 schemaVersion: ${manifest.schemaVersion}`);
  }
  if (!Array.isArray(manifest.scripts)) {
    throw new Error('[regex/manifest.json] 缺少数组字段 scripts');
  }

  const seenIds = new Set();
  const builtScripts = [];

  for (let i = 0; i < manifest.scripts.length; i++) {
    const item = manifest.scripts[i];
    const ctx = `regex.scripts[${i}]`;
    if (!isPlainObject(item)) {
      throw new Error(`[${ctx}] 正则项必须为对象`);
    }
    if (typeof item.id !== 'string' || item.id.length === 0) {
      throw new Error(`[${ctx}] 缺少非空字符串 id`);
    }
    if (seenIds.has(item.id)) {
      throw new Error(`[${ctx}] 检测到重复的正则 id: ${item.id}`);
    }
    seenIds.add(item.id);

    const hasInline = Object.prototype.hasOwnProperty.call(item, 'replaceString');
    const hasFile = Object.prototype.hasOwnProperty.call(item, 'replaceStringFile');
    if (hasInline && hasFile) {
      throw new Error(`[${ctx}] (id=${item.id}) replaceString 与 replaceStringFile 冲突，只能二选一`);
    }
    if (!hasInline && !hasFile) {
      throw new Error(`[${ctx}] (id=${item.id}) 缺少 replaceString 或 replaceStringFile`);
    }

    let replaceString;
    if (hasFile) {
      const absFile = resolveSrcFile(srcDir, item.replaceStringFile, `${ctx}(id=${item.id}).replaceStringFile`);
      replaceString = fs.readFileSync(absFile, 'utf8');
    } else {
      if (typeof item.replaceString !== 'string') {
        throw new Error(`[${ctx}] (id=${item.id}) 内联 replaceString 必须为字符串`);
      }
      replaceString = item.replaceString;
    }

    const { replaceStringFile: _ignored, ...restFields } = item;
    const assembled = assembleOrderedObject(
      { ...restFields, replaceString },
      manifest.itemKeyOrder,
      `${ctx}(id=${item.id})`
    );
    builtScripts.push(assembled);
  }

  return builtScripts;
}

function buildTavernHelper(srcDir) {
  const manifestPath = path.join(srcDir, 'scripts', 'manifest.json');
  const manifest = readJsonFile(manifestPath, 'scripts/manifest.json');

  if (manifest.schemaVersion !== 1) {
    throw new Error(`[scripts/manifest.json] 不支持的 schemaVersion: ${manifest.schemaVersion}`);
  }
  if (!isPlainObject(manifest.variables)) {
    throw new Error('[scripts/manifest.json] 缺少对象字段 variables');
  }
  if (!Array.isArray(manifest.scripts)) {
    throw new Error('[scripts/manifest.json] 缺少数组字段 scripts');
  }

  const seenIds = new Set();
  const seenFiles = new Set();
  const builtScripts = [];

  for (let i = 0; i < manifest.scripts.length; i++) {
    const script = manifest.scripts[i];
    const ctx = `scripts.scripts[${i}]`;
    if (!isPlainObject(script)) {
      throw new Error(`[${ctx}] 脚本项必须为对象`);
    }
    if (typeof script.id !== 'string' || script.id.length === 0) {
      throw new Error(`[${ctx}] 缺少非空字符串 id`);
    }
    if (seenIds.has(script.id)) {
      throw new Error(`[${ctx}] 检测到重复的 Tavern Helper 脚本 id: ${script.id}`);
    }
    seenIds.add(script.id);

    const hasInline = Object.prototype.hasOwnProperty.call(script, 'content');
    const hasFile = Object.prototype.hasOwnProperty.call(script, 'contentFile');
    if (hasInline && hasFile) {
      throw new Error(`[${ctx}] (id=${script.id}) content 与 contentFile 冲突，禁止同时存在`);
    }
    if (!hasFile) {
      throw new Error(`[${ctx}] (id=${script.id}) 缺少必填字段 contentFile`);
    }

    const absFile = resolveSrcFile(srcDir, script.contentFile, `${ctx}(id=${script.id}).contentFile`);
    if (seenFiles.has(absFile)) {
      throw new Error(`[${ctx}] (id=${script.id}) 重复引用同一个脚本文件: ${script.contentFile}`);
    }
    seenFiles.add(absFile);

    const content = fs.readFileSync(absFile, 'utf8');
    const { contentFile: _ignored, ...restFields } = script;
    const assembled = assembleOrderedObject(
      { ...restFields, content },
      manifest.scriptKeyOrder,
      `${ctx}(id=${script.id})`
    );
    builtScripts.push(assembled);
  }

  return assembleOrderedObject(
    {
      scripts: builtScripts,
      variables: manifest.variables,
    },
    manifest.helperKeyOrder,
    'tavern_helper'
  );
}

/**
 * 从 src/ 组装完整角色卡对象（不写磁盘）。
 */
export function assembleCardFromSrc(srcDir = DEFAULT_PATHS.srcDir) {
  const cardManifestPath = path.join(srcDir, 'card', 'card.json');
  const cardManifest = readJsonFile(cardManifestPath, 'card/card.json');

  if (cardManifest.schemaVersion !== 1) {
    throw new Error(`[card/card.json] 不支持的 schemaVersion: ${cardManifest.schemaVersion}`);
  }
  if (!isPlainObject(cardManifest.topLevel)) {
    throw new Error('[card/card.json] 缺少对象字段 topLevel');
  }
  if (!isPlainObject(cardManifest.data)) {
    throw new Error('[card/card.json] 缺少对象字段 data');
  }
  if (!isPlainObject(cardManifest.textFiles)) {
    throw new Error('[card/card.json] 缺少对象字段 textFiles');
  }
  if (!isPlainObject(cardManifest.extensionsMeta)) {
    throw new Error('[card/card.json] 缺少对象字段 extensionsMeta');
  }

  const loadedTextFiles = {};
  for (const [fieldName, relPath] of Object.entries(cardManifest.textFiles)) {
    const absPath = resolveSrcFile(srcDir, relPath, `card.textFiles.${fieldName}`);
    loadedTextFiles[fieldName] = fs.readFileSync(absPath, 'utf8');
  }

  assertNoKeyCollisions(cardManifest.topLevel, ['data'], 'card.topLevel');
  assertNoKeyCollisions(
    cardManifest.data,
    [...Object.keys(loadedTextFiles), 'extensions', 'character_book'],
    'card.data'
  );
  assertNoKeyCollisions(cardManifest.extensionsMeta, ['regex_scripts', 'tavern_helper'], 'card.extensionsMeta');

  const characterBook = buildWorldbook(srcDir);
  const regexScripts = buildRegexScripts(srcDir);
  const tavernHelper = buildTavernHelper(srcDir);

  const extensions = assembleOrderedObject(
    {
      ...cardManifest.extensionsMeta,
      regex_scripts: regexScripts,
      tavern_helper: tavernHelper,
    },
    cardManifest.extensionsKeyOrder,
    'data.extensions'
  );

  const data = assembleOrderedObject(
    {
      ...cardManifest.data,
      ...loadedTextFiles,
      extensions,
      character_book: characterBook,
    },
    cardManifest.dataKeyOrder,
    'data'
  );

  const card = assembleOrderedObject(
    {
      ...cardManifest.topLevel,
      data,
    },
    cardManifest.topLevelKeyOrder,
    'card'
  );

  return {
    card,
    stats: {
      worldbookEntries: characterBook.entries.length,
      regexScripts: regexScripts.length,
      tavernHelperScripts: tavernHelper.scripts.length,
      textFileKeys: Object.keys(loadedTextFiles),
    },
  };
}

/**
 * 执行完整构建流程：组装 -> staging 原子写入 -> staging 回读校验 -> dist 原子发布。
 */
export function buildCard(options = {}) {
  const cfg = { ...DEFAULT_PATHS, ...options };
  const shellPngPath = fs.existsSync(cfg.coverPng)
    ? cfg.coverPng
    : cfg.baselinePng;
  if (!fs.existsSync(shellPngPath)) {
    throw new Error(`找不到 PNG 图像壳: ${path.relative(ROOT_DIR, cfg.coverPng)} 或 ${path.relative(ROOT_DIR, cfg.baselinePng)}`);
  }

  const { card, stats } = assembleCardFromSrc(cfg.srcDir);
  const ver = String(card?.data?.character_version || '').trim();
  const safeName = String(card?.data?.name || 'XenobladeWorld').replace(/[<>:"/\\|?*]/g, '_');
  const versionSuffix = ver ? `-v${ver}` : '';
  const jsonName = cfg.jsonName || `${safeName}${versionSuffix}.json`;
  const pngName = cfg.pngName || `${safeName}${versionSuffix}.png`;

  const jsonText = JSON.stringify(card);
  const jsonBuffer = Buffer.from(jsonText, 'utf8');

  const shellPngBuffer = fs.readFileSync(shellPngPath);
  const pngBuffer = embedCardIntoPng(shellPngBuffer, jsonBuffer);

  // 1) 原子写入临时暂存区（未显式指定 stagingDir 时使用系统临时目录，发布后自动清理，不在项目内留残渣）
  const ownTempStaging = !cfg.stagingDir;
  const effectiveStagingDir = ownTempStaging
    ? fs.mkdtempSync(path.join(os.tmpdir(), 'xbw-build-'))
    : cfg.stagingDir;
  const stagingJsonPath = path.join(effectiveStagingDir, jsonName);
  const stagingPngPath = path.join(effectiveStagingDir, pngName);

  try {
    writeFileAtomic(stagingJsonPath, jsonBuffer);
    writeFileAtomic(stagingPngPath, pngBuffer);

    // 2) 回读校验暂存产物（PNG 全部 chunk CRC32 + chara/ccv3 解码与 JSON 字节一致）
    const readBackJson = fs.readFileSync(stagingJsonPath);
    if (!readBackJson.equals(jsonBuffer)) {
      throw new Error('暂存区 JSON 回读字节不一致，中止发布到 dist/');
    }

    const readBackPng = fs.readFileSync(stagingPngPath);
    const { parsed, payloads } = decodeCardPayloads(readBackPng);
    if (!payloads.chara || !payloads.ccv3) {
      throw new Error('暂存区 PNG 回读缺少 chara 或 ccv3 chunk，中止发布到 dist/');
    }
    if (!payloads.chara.jsonBuffer.equals(jsonBuffer)) {
      throw new Error('暂存区 PNG 回读 chara payload 与 JSON 字节不一致，中止发布到 dist/');
    }
    if (!payloads.ccv3.jsonBuffer.equals(jsonBuffer)) {
      throw new Error('暂存区 PNG 回读 ccv3 payload 与 JSON 字节不一致，中止发布到 dist/');
    }

    // 3) 自检通过后，原子输出到 dist/
    const distJsonPath = path.join(cfg.distDir, jsonName);
    const distPngPath = path.join(cfg.distDir, pngName);
    writeFileAtomic(distJsonPath, readBackJson);
    writeFileAtomic(distPngPath, readBackPng);

    return {
      version: ver,
      stats,
      staging: {
        jsonPath: stagingJsonPath,
        pngPath: stagingPngPath,
      },
      dist: {
        jsonName,
        pngName,
        jsonPath: distJsonPath,
        pngPath: distPngPath,
        jsonBytes: readBackJson.length,
        jsonSha256: sha256Upper(readBackJson),
        pngBytes: readBackPng.length,
        pngSha256: sha256Upper(readBackPng),
        pngChunkCount: parsed.chunks.length,
      },
    };
  } finally {
    if (ownTempStaging) {
      fs.rmSync(effectiveStagingDir, { recursive: true, force: true });
    }
  }
}

const isCliEntry = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isCliEntry) {
  try {
    const result = buildCard();
    console.log('[build] 构建成功并已通过暂存区回读自检：');
    console.log(`  - 角色卡版本: v${result.version}`);
    console.log(`  - 世界书条目: ${result.stats.worldbookEntries}`);
    console.log(`  - 正则脚本:   ${result.stats.regexScripts}`);
    console.log(`  - 助手脚本:   ${result.stats.tavernHelperScripts}`);
    console.log(`  - 输出 JSON:  dist/${result.dist.jsonName} (${result.dist.jsonBytes.toLocaleString('en-US')} bytes, SHA-256: ${result.dist.jsonSha256})`);
    console.log(`  - 输出 PNG:   dist/${result.dist.pngName} (${result.dist.pngBytes.toLocaleString('en-US')} bytes, chunks: ${result.dist.pngChunkCount}, SHA-256: ${result.dist.pngSha256})`);
  } catch (err) {
    console.error(`[build] 构建失败: ${err.message}`);
    process.exit(1);
  }
}
