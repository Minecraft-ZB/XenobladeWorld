import fs from 'node:fs';
import path from 'node:path';
import {
  decodeCardFromPngBuffer,
  detectEol,
  sha256Buffer,
  sha256File,
  sha256Text,
} from './lib/png-card.mjs';

const TEXT_FIELDS = [
  { key: 'description', file: 'description.md' },
  { key: 'first_mes', file: 'first_mes.html' },
  { key: 'system_prompt', file: 'system_prompt.md' },
  { key: 'post_history_instructions', file: 'post_history_instructions.md' },
  { key: 'personality', file: 'personality.md' },
  { key: 'scenario', file: 'scenario.md' },
  { key: 'mes_example', file: 'mes_example.md' },
  { key: 'creator_notes', file: 'creator_notes.md' },
];

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--input') args.input = argv[++i];
    else if (token === '--out') args.out = argv[++i];
    else if (token === '--force') args.force = true;
    else if (token === '--help' || token === '-h') args.help = true;
    else throw new Error(`Unknown argument: ${token}`);
  }
  return args;
}

function sanitizeSegment(raw, maxLen = 64) {
  const cleaned = String(raw || '')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .replace(/[\[\]]/g, '')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[._]+|[._]+$/g, '');
  return (cleaned || 'entry').slice(0, maxLen).replace(/[._]+$/g, '') || 'entry';
}

function ensureSafeChild(rootDir, relPath) {
  const resolvedRoot = path.resolve(rootDir);
  const resolvedTarget = path.resolve(resolvedRoot, relPath);
  if (
    resolvedTarget !== resolvedRoot
    && !resolvedTarget.startsWith(resolvedRoot + path.sep)
  ) {
    throw new Error(`Path escapes output root: ${relPath}`);
  }
  return resolvedTarget;
}

function writeUtf8(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function classifyWorldbookEntry(entry) {
  const comment = String(entry.comment || entry.name || '');
  const k0 = Array.isArray(entry.keys) && entry.keys[0] ? String(entry.keys[0]) : '';

  if (
    entry.id <= 4
    || /^\[(?:mvu_update|mvu_plot|InitVar)\]|^变量列表$/.test(comment)
  ) {
    return {
      category: 'system',
      slug: sanitizeSegment(comment || `sys_${entry.id}`),
    };
  }

  let game = 'misc';
  const mKey = k0.match(/^(XB1|XB2|XB3|XBX|TORNA|FC|FR)-/);
  const mCmt = comment.match(/\[(XB1|XB2|XB3|XBX|TORNA|FC|FR)-/);
  if (mKey) game = mKey[1].toLowerCase();
  else if (mCmt) game = mCmt[1].toLowerCase();
  else if (/^\[异域\]/.test(comment) || /^GUEST-/.test(k0)) game = 'guest';

  let kind = 'other';
  if (/\[Pro\]|·详细\]|\[详版\]/.test(comment)) kind = 'char-pro';
  else if (/\[Lite\]|·缩略\]|\[略版\]/.test(comment)) kind = 'char-lite';
  else if (/·章节\]/.test(comment)) kind = 'chapters';
  else if (/·事件\]/.test(comment)) kind = 'events';
  else if (/·节点\]/.test(comment)) kind = 'nodes';
  else if (/·地点\]/.test(comment)) kind = 'locations';
  else if (/·地图\]/.test(comment)) kind = 'edges';
  else if (/·资源\]/.test(comment)) kind = 'resources';
  else if (/·规则\]/.test(comment)) kind = 'rules';

  let slugSource = comment;
  const codeMatch = k0.match(/^(?:XB1|XB2|XB3|XBX|TORNA|FC|FR)-[A-Z0-9-]+$/);
  const titleTail = comment.replace(/^\[[^\]]+\]\s*/, '').replace(/\s*\[(?:Pro|Lite|C\d+[^\]]*)\]/g, '').trim();
  if (codeMatch && titleTail) {
    slugSource = `${codeMatch[0]}_${titleTail}`;
  } else if (codeMatch) {
    slugSource = codeMatch[0];
  } else {
    const cmtCode = comment.match(/^\[([A-Z0-9-]+)·[^\]]+\]\s*(.*)$/);
    if (cmtCode) slugSource = `${cmtCode[1]}_${cmtCode[2]}`;
  }

  return {
    category: `${game}/${kind}`,
    slug: sanitizeSegment(slugSource, 72),
  };
}

function regexSlug(index, scriptName) {
  const map = {
    '对AI隐藏状态栏': 'hide-status',
    '状态栏界面': 'status-ui',
    '对AI隐藏变量更新': 'hide-update',
    '变量更新中美化': 'update-loading',
    '变量更新美化': 'update-done',
    '对AI隐藏开局界面': 'hide-opening',
  };
  const label = map[scriptName] || sanitizeSegment(scriptName, 36);
  return `${String(index).padStart(2, '0')}-${label}`;
}

export function extractCard({ inputPath, outRoot, force = false }) {
  if (!inputPath || !outRoot) {
    throw new Error('Both --input and --out are required');
  }
  const absInput = path.resolve(inputPath);
  const absOut = path.resolve(outRoot);

  if (!fs.existsSync(absInput)) {
    throw new Error(`Input file does not exist: ${absInput}`);
  }
  const stat = fs.statSync(absInput);
  if (!stat.isFile()) {
    throw new Error(`Input path is not a file: ${absInput}`);
  }
  if (path.extname(absInput).toLowerCase() !== '.png') {
    throw new Error(`Unsupported input extension (expected .png): ${absInput}`);
  }
  if (absOut === path.dirname(absInput)) {
    throw new Error('Refusing to extract directly into the input file directory');
  }
  if (absOut === absInput) {
    throw new Error('Input and output paths must not alias');
  }

  const srcDir = ensureSafeChild(absOut, 'src');
  const snapshotDir = ensureSafeChild(absOut, 'snapshot');
  if (fs.existsSync(srcDir) && !force) {
    throw new Error(`Target src directory already exists (${srcDir}). Pass --force to overwrite.`);
  }

  const pngBuffer = fs.readFileSync(absInput);
  const inputSha256 = sha256Buffer(pngBuffer);
  const decoded = decodeCardFromPngBuffer(pngBuffer);
  const card = decoded.card;
  if (!card || typeof card !== 'object' || !card.data || typeof card.data !== 'object') {
    throw new Error('Decoded card JSON missing object .data');
  }

  // 1. Write read-only evidence snapshot
  fs.mkdirSync(snapshotDir, { recursive: true });
  const snapshotPngPath = path.join(snapshotDir, path.basename(absInput));
  if (fs.existsSync(snapshotPngPath)) {
    try { fs.chmodSync(snapshotPngPath, 0o666); } catch {}
  }
  fs.writeFileSync(snapshotPngPath, pngBuffer);
  try { fs.chmodSync(snapshotPngPath, 0o444); } catch {}

  const decodedJsonPath = path.join(snapshotDir, 'decoded-card.json');
  writeUtf8(decodedJsonPath, JSON.stringify(card, null, 2) + '\n');

  const shellPath = path.join(snapshotDir, 'avatar-shell.png');
  fs.writeFileSync(shellPath, decoded.shellBuffer);
  const shellSha256 = sha256Buffer(decoded.shellBuffer);

  // Clean old src tree when --force
  if (fs.existsSync(srcDir)) {
    fs.rmSync(srcDir, { recursive: true, force: true });
  }
  fs.mkdirSync(srcDir, { recursive: true });

  const data = card.data;
  const textFieldKeySet = new Set(TEXT_FIELDS.map(f => f.key));

  // 2. Top-level & data metadata
  const topLevel = {};
  for (const k of Object.keys(card)) {
    if (k !== 'data') topLevel[k] = card[k];
  }
  const dataMeta = {};
  for (const k of Object.keys(data)) {
    if (!textFieldKeySet.has(k) && k !== 'character_book' && k !== 'extensions') {
      dataMeta[k] = data[k];
    }
  }
  const ext = data.extensions || {};
  const extensionsMeta = {};
  for (const k of Object.keys(ext)) {
    if (k !== 'regex_scripts' && k !== 'tavern_helper') {
      extensionsMeta[k] = ext[k];
    }
  }

  const th = ext.tavern_helper;
  const thIsArray = Array.isArray(th);
  let thScripts = [];
  let tavernHelperMeta = null;
  if (thIsArray) {
    tavernHelperMeta = { isArray: true, otherEntries: [] };
    for (const pair of th) {
      if (Array.isArray(pair) && pair[0] === 'scripts') {
        thScripts = pair[1] || [];
      } else {
        tavernHelperMeta.otherEntries.push(pair);
      }
    }
  } else if (th && typeof th === 'object') {
    const rest = {};
    for (const k of Object.keys(th)) {
      if (k !== 'scripts') rest[k] = th[k];
    }
    thScripts = Array.isArray(th.scripts) ? th.scripts : [];
    tavernHelperMeta = {
      isArray: false,
      keyOrder: Object.keys(th),
      rest,
    };
  }

  writeUtf8(
    path.join(srcDir, 'card.meta.json'),
    JSON.stringify({
      schemaVersion: 1,
      topLevelKeyOrder: Object.keys(card),
      topLevel,
      dataKeyOrder: Object.keys(data),
      dataMeta,
      extensionsKeyOrder: Object.keys(ext),
      extensionsMeta,
      hasCharacterBook: 'character_book' in data,
      hasRegexScripts: 'regex_scripts' in ext,
      hasTavernHelper: 'tavern_helper' in ext,
      tavernHelperMeta,
    }, null, 2) + '\n',
  );

  // 3. Traditional text fields
  const fieldsMeta = [];
  for (const field of TEXT_FIELDS) {
    if (!(field.key in data)) continue;
    const rawValue = String(data[field.key] ?? '');
    const eol = detectEol(rawValue);
    const normalized = rawValue.replace(/\r\n/g, '\n');
    const rel = `fields/${field.file}`;
    writeUtf8(ensureSafeChild(srcDir, rel), normalized);
    fieldsMeta.push({
      key: field.key,
      file: field.file,
      eol,
      bytes: Buffer.byteLength(rawValue, 'utf8'),
      sha256: sha256Text(rawValue),
    });
  }
  writeUtf8(
    path.join(srcDir, 'fields', '_meta.json'),
    JSON.stringify({ schemaVersion: 1, fields: fieldsMeta }, null, 2) + '\n',
  );

  // 4. Regex scripts
  const regexList = Array.isArray(ext.regex_scripts) ? ext.regex_scripts : [];
  const regexIndex = [];
  const seenRegexFiles = new Set();
  regexList.forEach((script, idx) => {
    const base = regexSlug(idx, script.scriptName);
    const metaCopy = { ...script };
    const keyOrder = Object.keys(script);
    const replaceStr = String(script.replaceString ?? '');
    let replaceStringFile = null;
    let replaceStringEol = null;
    if (replaceStr.length >= 120 || replaceStr.includes('\n')) {
      replaceStringFile = `${base}.html`;
      if (seenRegexFiles.has(replaceStringFile)) {
        throw new Error(`Duplicate regex output file: ${replaceStringFile}`);
      }
      seenRegexFiles.add(replaceStringFile);
      replaceStringEol = detectEol(replaceStr);
      writeUtf8(
        ensureSafeChild(srcDir, `regex/${replaceStringFile}`),
        replaceStr.replace(/\r\n/g, '\n'),
      );
      delete metaCopy.replaceString;
    }
    regexIndex.push({
      slug: base,
      keyOrder,
      replaceStringFile,
      replaceStringEol,
      replaceStringSha256: sha256Text(replaceStr),
      entry: metaCopy,
    });
  });
  writeUtf8(
    path.join(srcDir, 'regex', 'index.json'),
    JSON.stringify({ schemaVersion: 1, count: regexIndex.length, scripts: regexIndex }, null, 2) + '\n',
  );

  // 5. Tavern Helper scripts
  const scriptIndex = [];
  const seenScriptFiles = new Set();
  thScripts.forEach((script, idx) => {
    const safeName = sanitizeSegment(script.name || `script_${idx}`, 48);
    const fileName = `${String(idx).padStart(2, '0')}-${safeName}.js`;
    if (seenScriptFiles.has(fileName)) {
      throw new Error(`Duplicate helper script output file: ${fileName}`);
    }
    seenScriptFiles.add(fileName);
    const rawContent = String(script.content ?? '');
    const contentEol = detectEol(rawContent);
    writeUtf8(
      ensureSafeChild(srcDir, `scripts/${fileName}`),
      rawContent.replace(/\r\n/g, '\n'),
    );
    const metaCopy = { ...script };
    delete metaCopy.content;
    scriptIndex.push({
      contentFile: fileName,
      contentEol,
      contentSha256: sha256Text(rawContent),
      keyOrder: Object.keys(script),
      entry: metaCopy,
    });
  });
  writeUtf8(
    path.join(srcDir, 'scripts', 'index.json'),
    JSON.stringify({ schemaVersion: 1, count: scriptIndex.length, scripts: scriptIndex }, null, 2) + '\n',
  );

  // 6. Worldbook entries grouped by game & category
  const cb = data.character_book || { name: '', extensions: {}, entries: [] };
  const rawEntries = Array.isArray(cb.entries) ? cb.entries : Object.values(cb.entries || {});
  const bookMeta = {};
  for (const k of Object.keys(cb)) {
    if (k !== 'entries') bookMeta[k] = cb[k];
  }

  const categoryMap = new Map();
  const globalOrder = [];
  const seenIds = new Set();

  rawEntries.forEach((entry, arrayIdx) => {
    const id = entry.id ?? entry.uid ?? arrayIdx;
    if (seenIds.has(id)) {
      throw new Error(`Duplicate worldbook entry id: ${id}`);
    }
    seenIds.add(id);

    const { category, slug } = classifyWorldbookEntry(entry);
    if (!categoryMap.has(category)) {
      categoryMap.set(category, { entries: [], seenFiles: new Set() });
    }
    const bucket = categoryMap.get(category);
    const padded = String(id).padStart(4, '0');
    const fileName = `${padded}_${slug}.md`;
    if (bucket.seenFiles.has(fileName)) {
      throw new Error(`Duplicate worldbook content file in ${category}: ${fileName}`);
    }
    bucket.seenFiles.add(fileName);

    const rawContent = String(entry.content ?? '');
    const contentEol = detectEol(rawContent);
    writeUtf8(
      ensureSafeChild(srcDir, `worldbook/${category}/${fileName}`),
      rawContent.replace(/\r\n/g, '\n'),
    );

    const metaCopy = { ...entry };
    delete metaCopy.content;

    bucket.entries.push({
      id,
      arrayIdx,
      contentFile: fileName,
      contentEol,
      contentSha256: sha256Text(rawContent),
      keyOrder: Object.keys(entry),
      entry: metaCopy,
    });
    globalOrder.push({ id, category });
  });

  const categories = [...categoryMap.keys()].sort();
  for (const cat of categories) {
    const bucket = categoryMap.get(cat);
    writeUtf8(
      ensureSafeChild(srcDir, `worldbook/${cat}/_index.json`),
      JSON.stringify({
        schemaVersion: 1,
        category: cat,
        count: bucket.entries.length,
        entries: bucket.entries,
      }, null, 2) + '\n',
    );
  }

  writeUtf8(
    path.join(srcDir, 'worldbook', 'book.meta.json'),
    JSON.stringify({
      schemaVersion: 1,
      bookKeyOrder: Object.keys(cb),
      bookMeta,
      entriesIsArray: Array.isArray(cb.entries),
      entryCount: rawEntries.length,
      categories,
      globalOrder,
    }, null, 2) + '\n',
  );

  // 7. Provenance manifest
  const manifest = {
    schemaVersion: 1,
    extractedAt: new Date().toISOString(),
    extractorScript: 'tools/extract.mjs',
    extractorSha256: sha256File(new URL(import.meta.url)),
    source: {
      basename: path.basename(absInput),
      bytes: stat.size,
      mtime: stat.mtime.toISOString(),
      sha256: inputSha256,
      primaryPayload: decoded.primaryKey,
      payloadKeywords: decoded.payloadKeywords,
      textChunks: decoded.textChunkSummary,
    },
    artifacts: {
      snapshotPng: `snapshot/${path.basename(absInput)}`,
      decodedCardJson: 'snapshot/decoded-card.json',
      avatarShellPng: 'snapshot/avatar-shell.png',
      avatarShellSha256: shellSha256,
    },
    counts: {
      textFields: fieldsMeta.length,
      regexScripts: regexIndex.length,
      tavernHelperScripts: scriptIndex.length,
      worldbookEntries: rawEntries.length,
      worldbookCategories: categories.length,
    },
  };
  writeUtf8(
    path.join(snapshotDir, 'snapshot-manifest.json'),
    JSON.stringify(manifest, null, 2) + '\n',
  );

  return manifest;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log('Usage: node tools/extract.mjs --input <card.png> --out <workspace-dir> [--force]');
    process.exit(0);
  }
  const result = extractCard({
    inputPath: args.input,
    outRoot: args.out,
    force: Boolean(args.force),
  });
  console.log(JSON.stringify(result, null, 2));
}
