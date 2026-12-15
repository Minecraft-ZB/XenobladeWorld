import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assembleCardFromSource } from './build.mjs';
import { decodeCardFromPngBuffer, diffJson, sha256File, sha256Text } from './lib/png-card.mjs';

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--root') args.root = argv[++i];
    else if (token === '--check-dist') args.checkDist = true;
    else if (token === '--help' || token === '-h') args.help = true;
    else throw new Error(`Unknown argument: ${token}`);
  }
  return args;
}

function checkJsSyntax(filePath) {
  const src = fs.readFileSync(filePath, 'utf8');
  // Validate as ES module syntax via Node without executing any code
  execFileSync(process.execPath, ['--input-type=module', '--check'], {
    input: src,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
}

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let cachedEjsHelpers = null;
const validateEjsBox = {
  ctx: { chat: [], chatMetadata: {} },
  getvar: () => undefined,
  getMessageVar: () => undefined,
};
const validateStShim = {
  getContext: () => validateEjsBox.ctx,
};

function compileLocalEjs(template) {
  const cleaned = String(template || '').replace(/^(?:@@[^\r\n]*\r?\n)+/, '');
  const tokens = [];
  const tagRe = /<%([_-]?)([\s\S]*?)([_-]?)%>/g;
  let lastIdx = 0;
  let m;
  while ((m = tagRe.exec(cleaned)) !== null) {
    let literal = cleaned.slice(lastIdx, m.index);
    const openFlag = m[1];
    const code = m[2];
    const closeFlag = m[3];
    if (openFlag === '_') literal = literal.replace(/[ \t]+$/, '');
    if (literal) tokens.push({ type: 'text', value: literal });
    if (openFlag === '-' || code.startsWith('=')) {
      tokens.push({ type: 'expr', value: code.replace(/^=/, '').trim() });
    } else {
      tokens.push({ type: 'code', value: code });
    }
    lastIdx = m.index + m[0].length;
    if (closeFlag === '_') {
      const rest = cleaned.slice(lastIdx);
      const ws = rest.match(/^[ \t]*\r?\n/);
      if (ws) lastIdx += ws[0].length;
    }
  }
  if (lastIdx < cleaned.length) {
    tokens.push({ type: 'text', value: cleaned.slice(lastIdx) });
  }
  const body = ['let __out = "";'];
  for (const tok of tokens) {
    if (tok.type === 'text') body.push(`__out += ${JSON.stringify(tok.value)};`);
    else if (tok.type === 'expr') body.push(`__out += String((${tok.value}) ?? "");`);
    else body.push(tok.value);
  }
  body.push('return __out;');
  return body.join('\n');
}

function renderLocalEjs(template, statData = {}, rootDir = DEFAULT_ROOT) {
  const hasStat = Boolean(statData && typeof statData === 'object' && Object.keys(statData).length > 0);
  const callerST = globalThis.SillyTavern;
  const resolveContext = () => (callerST && typeof callerST.getContext === 'function' ? callerST.getContext() : { chat: [], chatMetadata: {} });
  validateEjsBox.ctx = resolveContext();
  validateEjsBox.getvar = name => (name === 'stat_data' && hasStat ? statData : undefined);
  validateEjsBox.getMessageVar = (name, opt = {}) => {
    if (name !== 'stat_data') return undefined;
    const id = opt?.withMsg?.id;
    const chat = resolveContext()?.chat;
    if (typeof id === 'number' && Array.isArray(chat) && chat[id]) {
      const msg = chat[id];
      const sw = Number(msg.swipe_id ?? 0);
      const slot = Array.isArray(msg.variables) ? msg.variables[sw] : msg.variables;
      if (slot?.stat_data) return slot.stat_data;
    }
    return hasStat ? statData : (opt?.defaults ?? undefined);
  };
  if (!cachedEjsHelpers) {
    const defines = {};
    const commonPath = path.join(rootDir || DEFAULT_ROOT, 'src', 'worldbook', 'system', '0009_公共函数.md');
    if (fs.existsSync(commonPath)) {
      const commonCode = compileLocalEjs(fs.readFileSync(commonPath, 'utf8'));
      const defineFn = (name, fn) => { defines[name] = fn; };
      const initFn = new Function('getvar', 'getMessageVar', 'SillyTavern', 'define', commonCode);
      const prevST = globalThis.SillyTavern;
      try {
        globalThis.SillyTavern = { getContext: () => resolveContext() };
        initFn(
          (...a) => validateEjsBox.getvar(...a),
          (...a) => validateEjsBox.getMessageVar(...a),
          globalThis.SillyTavern,
          defineFn,
        );
      } finally {
        if (prevST === undefined) delete globalThis.SillyTavern;
        else globalThis.SillyTavern = prevST;
      }
    }
    cachedEjsHelpers = defines;
  }
  const helperEntries = Object.entries(cachedEjsHelpers);
  const argNames = ['getvar', 'getMessageVar', 'SillyTavern', 'define', ...helperEntries.map(([k]) => k)];
  const activeST = callerST && typeof callerST.getContext === 'function' ? callerST : validateStShim;
  const argVals = [
    (...a) => validateEjsBox.getvar(...a),
    (...a) => validateEjsBox.getMessageVar(...a),
    activeST,
    (name, fn) => { cachedEjsHelpers[name] = fn; },
    ...helperEntries.map(([, v]) => v),
  ];
  const fn = new Function(...argNames, compileLocalEjs(template));
  const prevST = globalThis.SillyTavern;
  try {
    globalThis.SillyTavern = activeST;
    return fn(...argVals);
  } finally {
    if (prevST === undefined) delete globalThis.SillyTavern;
    else globalThis.SillyTavern = prevST;
  }
}

function extractConsoleMarkupBlock(consoleText) {
  const lines = consoleText.replace(/\r\n/g, '\n').split('\n');
  const startIdx = lines.findIndex(l => l.startsWith('  function playerStatusPaneMarkup() {'));
  if (startIdx < 0) return null;
  let endIdx = -1;
  for (let i = startIdx + 1; i < lines.length; i += 1) {
    if (lines[i] === '  }' && lines[i + 1] === '' && lines[i + 2]?.startsWith('  function ') && i > startIdx + 100) {
      endIdx = i;
      break;
    }
  }
  if (endIdx < 0) return null;
  return lines.slice(startIdx, endIdx + 1).join('\n');
}

export function validateWorkspace({ rootDir, checkDist = false }) {
  const absRoot = path.resolve(rootDir || process.cwd());
  const manifest = JSON.parse(fs.readFileSync(path.join(absRoot, 'manifest.json'), 'utf8'));
  const errors = [];
  const warnings = [];
  const checks = [];

  const record = (name, ok, detail) => {
    checks.push({ name, ok, detail });
    if (!ok) errors.push(`${name}: ${detail}`);
  };

  // 1. Original received PNG untouched (strictly enforced locally; skipped gracefully in standalone public clones)
  const origPath = path.resolve(absRoot, manifest.paths.originalReceivedPng);
  const origExists = fs.existsSync(origPath);
  if (origExists) {
    const origSha = sha256File(origPath);
    record(
      'guardrail.originalPngUnchanged',
      origSha === manifest.guardrails.originalPngSha256,
      `sha256=${origSha}`,
    );
  } else {
    const skipMsg = `external baseline ${manifest.paths.originalReceivedPng} not present; skipped in standalone clone`;
    warnings.push(`guardrail.originalPngUnchanged: ${skipMsg}`);
    console.warn(`[validate] ${skipMsg}`);
    record('guardrail.originalPngUnchanged', true, skipMsg);
  }

  // 2. Red-line guardrail: MVU single-source script locked
  const mvuPath = path.join(absRoot, manifest.guardrails.mvuSingleSourceScript.file);
  const mvuContent = fs.readFileSync(mvuPath, 'utf8');
  const mvuSha = sha256Text(mvuContent);
  const mvuUrls = mvuContent.match(/https?:\/\/[^\s'"`<>)]+/g) || [];
  record(
    'guardrail.mvuSingleSource',
    mvuSha === manifest.guardrails.mvuSingleSourceScript.sha256 && mvuUrls.length === 1,
    `sha256=${mvuSha}, urlCount=${mvuUrls.length}`,
  );

  // 3. Red-line guardrail: MVU status bar regex HTML locked
  const statusHtmlPath = path.join(absRoot, manifest.guardrails.statusBarRegexHtml.file);
  const statusHtmlSha = sha256Text(fs.readFileSync(statusHtmlPath, 'utf8'));
  record(
    'guardrail.statusBarRegexLayout',
    statusHtmlSha === manifest.guardrails.statusBarRegexHtml.sha256,
    `sha256=${statusHtmlSha}`,
  );

  // 4. Red-line guardrail: XBW_Console status pane markup locked
  const consolePath = path.join(absRoot, manifest.guardrails.consoleStatusPaneMarkup.file);
  const consoleText = fs.readFileSync(consolePath, 'utf8');
  const markupBlock = extractConsoleMarkupBlock(consoleText);
  const markupSha = markupBlock ? sha256Text(markupBlock) : null;
  record(
    'guardrail.consoleStatusPaneMarkup',
    markupSha === manifest.guardrails.consoleStatusPaneMarkup.sha256,
    `sha256=${markupSha}`,
  );

  // 5. JS syntax check for all helper scripts (static parse only, never executed)
  const scriptIndex = JSON.parse(
    fs.readFileSync(path.join(absRoot, 'src', 'scripts', 'index.json'), 'utf8'),
  );
  for (const s of scriptIndex.scripts) {
    const sPath = path.join(absRoot, 'src', 'scripts', s.contentFile);
    try {
      checkJsSyntax(sPath);
      record(`syntax.${s.contentFile}`, true, 'valid ESM syntax');
    } catch (err) {
      record(`syntax.${s.contentFile}`, false, String(err.stderr || err.message).trim());
    }
  }

  // 6. Assemble full card from src and run structural + contract checks
  const card = assembleCardFromSource(path.join(absRoot, 'src'));
  const data = card.data || {};
  const cb = data.character_book || {};
  const entries = Array.isArray(cb.entries) ? cb.entries : [];

  record(
    'card.specAndWorldBinding',
    card.spec === 'chara_card_v3'
      && typeof cb.extensions === 'object'
      && cb.extensions !== null
      && data.extensions?.world === cb.name
      && cb.name === manifest.worldbook.boundName,
    `spec=${card.spec}, world=${data.extensions?.world}, book=${cb.name}`,
  );

  // Worldbook integrity
  const ids = new Set();
  let dupIds = 0;
  let emptyEntries = 0;
  let missingKeysNonConst = 0;
  for (const e of entries) {
    if (ids.has(e.id)) dupIds += 1;
    ids.add(e.id);
    if (!String(e.content || '').trim()) emptyEntries += 1;
    if (!e.constant && (!Array.isArray(e.keys) || e.keys.length === 0)) missingKeysNonConst += 1;
  }
  record(
    'worldbook.integrity',
    entries.length > 0 && dupIds === 0 && emptyEntries === 0 && missingKeysNonConst === 0,
    `entries=${entries.length}, dupIds=${dupIds}, empty=${emptyEntries}, noKeysNonConst=${missingKeysNonConst}`,
  );

  // System MVU entries, depth hierarchy (before_char / d=2 / d=1 / d=0), extra_model disabled & InitVar state
  const byId = new Map(entries.map(e => [e.id, e]));
  const systemEntries = entries.filter(e => /^\[本体\]\[(?:变量|剧情|交互)\]/.test(e.comment || ''));
  const sysEnabledOk = manifest.worldbook.systemEnabledIds.every(id => byId.get(id)?.enabled === true);
  const initVarEntry = byId.get(manifest.worldbook.initVarId);
  const initVarDisabledOk = Boolean(initVarEntry && initVarEntry.enabled === false);
  const extraModelDisabledOk = Boolean(byId.get(1362)?.enabled === false && byId.get(1363)?.enabled === false);
  const quickOpt1364Ok = byId.get(1364)?.comment === '[本体][交互][mvu_plot]快捷行动选项';
  const sysDepthsOk = Boolean(
    byId.get(1358)?.position === 'before_char'
    && [1359, 2, 3, 1360].every(id => byId.get(id)?.extensions?.depth === 2)
    && [1, 1361, 1354, 1355, 1356, 1357, 1363, 1364].every(id => byId.get(id)?.extensions?.depth === 1)
    && [0, 1362, 4].every(id => byId.get(id)?.extensions?.depth === 0),
  );
  const format0000Text = String(byId.get(0)?.content || '');
  const format0000DeltaNoNull = format0000Text.includes('delta') && /NEVER emit `null`/i.test(format0000Text);
  record(
    'worldbook.systemMvuStates',
    Boolean(systemEntries.length === 16 && sysEnabledOk && initVarDisabledOk && extraModelDisabledOk && quickOpt1364Ok && sysDepthsOk && format0000DeltaNoNull),
    `sysCount=${systemEntries.length}, sysEnabledOk=${sysEnabledOk}, initVarDisabled=${initVarDisabledOk}, extraDisabled=${extraModelDisabledOk}, quickOpt1364Ok=${quickOpt1364Ok}, depthsOk=${sysDepthsOk}, format0000=${format0000DeltaNoNull}`,
  );

  // Regex checks
  const regexes = data.extensions?.regex_scripts || [];
  let regexCompileErrors = 0;
  for (const r of regexes) {
    if (!Array.isArray(r.placement) || r.placement.length === 0) regexCompileErrors += 1;
    const m = String(r.findRegex || '').match(/^\/([\s\S]*)\/([a-z]*)$/);
    try {
      if (m) new RegExp(m[1], m[2]);
      else new RegExp(String(r.findRegex || ''));
    } catch {
      regexCompileErrors += 1;
    }
  }
  const statusRegex = regexes.find(r => r.scriptName === '状态栏界面');
  const antiClicheRegex = regexes.find(r => /^\[杀八股\]/.test(r.scriptName || ''));
  const statusRegexFlagsOk = Boolean(
    statusRegex
    && statusRegex.disabled === false
    && statusRegex.markdownOnly === true
    && statusRegex.promptOnly === false
    && Array.isArray(statusRegex.placement)
    && statusRegex.placement.includes(2),
  );
  const antiClicheDefaultOffOk = Boolean(
    antiClicheRegex
    && antiClicheRegex.disabled === true
    && antiClicheRegex.maxDepth === 6,
  );
  const nonOptionalEnabledOk = regexes
    .filter(r => r !== antiClicheRegex)
    .every(r => r.disabled === false);
  record(
    'regex.integrity',
    regexes.length === 14 && regexCompileErrors === 0 && statusRegexFlagsOk && antiClicheDefaultOffOk && nonOptionalEnabledOk,
    `count=${regexes.length}, compileErrors=${regexCompileErrors}, statusFlagsOk=${statusRegexFlagsOk}, antiClicheOff=${antiClicheDefaultOffOk}, othersEnabled=${nonOptionalEnabledOk}`,
  );

  // 7. Version & schema consistency across all 5 version sites and 4 schema sites
  const targetVer = manifest.cardVersion;
  const targetSchema = manifest.schemaVersionTarget;
  const openingText = fs.readFileSync(path.join(absRoot, 'src', 'scripts', '01-XBW_Opening.js'), 'utf8');
  const zodText = fs.readFileSync(path.join(absRoot, 'src', 'scripts', '03-Zod.js'), 'utf8');
  const phoneText = fs.readFileSync(path.join(absRoot, 'src', 'scripts', '04-XBW_Phone.js'), 'utf8');
  const initVarText = String(initVarEntry?.content || '');

  const versionSites = {
    character_version: data.character_version,
    initVar: (initVarText.match(/卡版本:\s*([^\s\r\n]+)/)?.[1] ?? '').replace(/^['"]|['"]$/g, '') || null,
    openingBuild: openingText.match(/const BUILD = '([^']+)'/)?.[1] ?? null,
    consoleFallback: consoleText.match(/卡版本:\s*'([^']+)'/)?.[1] ?? null,
    zodPrefault: zodText.match(/卡版本:\s*z\.string\(\)\.prefault\('([^']+)'\)/)?.[1] ?? null,
    phoneBuild: phoneText.match(/const BUILD = '([^']+)'/)?.[1] ?? null,
  };
  const allVersionsMatch = Object.values(versionSites).every(v => v === targetVer);
  record(
    'consistency.cardVersion',
    allVersionsMatch,
    `expected=${targetVer}, actual=${JSON.stringify(versionSites)}`,
  );

  const openingSchemaFallback = Number(openingText.match(/元数据:\s*\{\s*schema版本:\s*(\d+)/)?.[1]);
  const openingSchemaApply = Number(openingText.match(/statData\.元数据\.schema版本\s*=\s*(\d+)/)?.[1]);
  const consoleSchema = Number(consoleText.match(/元数据:\s*\{\s*schema版本:\s*(\d+)/)?.[1]);
  const zodSchema = Number(zodText.match(/schema版本:\s*z\.coerce\.number\(\)\.prefault\((\d+)\)/)?.[1]);
  const initVarSchema = Number(initVarText.match(/schema版本:\s*(\d+)/)?.[1]);
  const schemaSites = {
    initVar: initVarSchema,
    openingFallback: openingSchemaFallback,
    openingApply: openingSchemaApply,
    consoleFallback: consoleSchema,
    zodPrefault: zodSchema,
  };
  const allSchemasMatch = Object.values(schemaSites).every(v => v === targetSchema);
  record(
    'consistency.schemaVersion',
    allSchemasMatch,
    `expected=${targetSchema}, actual=${JSON.stringify(schemaSites)}`,
  );

  // 7b. Dual-model prompt boundary & preset safety guardrails (Scheme 1)
  const noPresetOverride = data.system_prompt === '' && data.post_history_instructions === '';
  record(
    'prompt.noPresetOverride',
    noPresetOverride,
    `system_prompt_len=${(data.system_prompt || '').length}, post_history_len=${(data.post_history_instructions || '').length}`,
  );

  const plotEntry = byId.get(3);
  const formatEntry = byId.get(0);
  const outputRuleEntry = byId.get(1359);
  const fn0009Entry = byId.get(1358);
  const worldBehaviorEntry = byId.get(1360);
  const currentVarEntry = byId.get(1);
  const changeLogEntry = byId.get(1361);
  const plotText = String(plotEntry?.content || '');
  const formatText = String(formatEntry?.content || '');
  const outputRuleText = String(outputRuleEntry?.content || '');
  const fn0009Text = String(fn0009Entry?.content || '');
  const worldBehaviorText = String(worldBehaviorEntry?.content || '');
  const currentVarText = String(currentVarEntry?.content || '');
  const changeLogText = String(changeLogEntry?.content || '');
  const plotHasMarker = String(plotEntry?.comment || '').includes('[mvu_plot]');
  const plotForbidsJsonPatch = /禁止在正文中暴露好感度|变量更新统一置于回复末尾的\s*<UpdateVariable>/.test(plotText);
  const plotNoContradictoryWrite = !/在同一轮\s*JSONPatch\s*更新/.test(plotText);
  const formatHasRequiredTags = formatText.includes('<StatusPlaceHolderImpl/>')
    && formatText.includes('<UpdateVariable>')
    && formatText.includes('<Analysis>')
    && formatText.includes('<JSONPatch>')
    && formatText.includes('delta')
    && /NEVER emit `null`/i.test(formatText);
  const outputRuleOk = String(outputRuleEntry?.comment || '').includes('[mvu_update]')
    && outputRuleText.includes('delta')
    && /NEVER emit `null`/i.test(outputRuleText);
  record(
    'prompt.dualModelBoundary',
    plotHasMarker && plotForbidsJsonPatch && plotNoContradictoryWrite && formatHasRequiredTags && outputRuleOk,
    `plotMarker=${plotHasMarker}, plotForbidsPatch=${plotForbidsJsonPatch}, noContradiction=${plotNoContradictoryWrite}, formatTags=${formatHasRequiredTags}, outputRule=${outputRuleOk}`,
  );

  // 7c. Route A Full 7-Work Chapter Sandbox Cards, XML+YAML Integrity & Character Sanity checks
  const expectedWorkChapters = {
    XB1: { chapters: 19, anchors: 106 },
    XB2: { chapters: 10, anchors: 62 },
    XB3: { chapters: 7, anchors: 47 },
    XBX: { chapters: 14, anchors: 74 },
    TORNA: { chapters: 8, anchors: 41 },
    FC: { chapters: 4, anchors: 21 },
    FR: { chapters: 5, anchors: 23 },
  };
  const allChapters = entries.filter(e => /^\[本体\]\[(XB1|XB2|XB3|XBX|TORNA|FC|FR)\]\[章节\]((?:XB1|XB2|XB3|XBX|TORNA|FC|FR)-C\d{2})_(.+)$/.test(e.comment || ''));
  const allStandaloneRail = entries.filter(e => /^\[(?:XB1|XB2|XB3|XBX|TORNA|FC|FR)-C\d{2}-[EN]\d{2}·/.test(e.comment || ''));
  const perWorkSummary = {};
  let totalPoolAnchors = 0;
  let totalExitCount = 0;
  let totalJargonHits = 0;
  let allWorksMatch = true;

  for (const [code, exp] of Object.entries(expectedWorkChapters)) {
    const chs = allChapters.filter(e => (e.comment || '').startsWith(`[本体][${code}][章节]`));
    let anchors = 0;
    let exits = 0;
    let jargon = 0;
    const lineRe = new RegExp(`^${code}-C\\d{2}-E\\d{2}\\s*[｜|]\\s*[^｜|\\n]+`);
    for (const ch of chs) {
      const txt = String(ch.content || '').replace(/\r\n?/g, '\n');
      const hasXml = /^<章节\s+[^\n>]*>/.test(txt.trim()) && /<\/章节>\s*$/.test(txt.trim());
      if (hasXml && /(?:^|\n)章节终止条件[：:]/.test(txt)) exits += 1;
      if (/L168|状态落盘|开场脚本|译注：|在同一轮\s*JSONPatch|_异度神剑2/.test(txt)) jargon += 1;
      const m = txt.match(/(?:^|\n)本章事件锚点池[：:]\s*\n((?:[ \t]+.*\n?)*)/);
      const lines = (m?.[1] || '')
        .split('\n')
        .map(l => l.trim().replace(/^-\s*/, '').replace(/^['"]|['"]$/g, '').trim())
        .filter(Boolean);
      for (const line of lines) {
        if (lineRe.test(line)) anchors += 1;
      }
    }
    totalPoolAnchors += anchors;
    totalExitCount += exits;
    totalJargonHits += jargon;
    if (chs.length !== exp.chapters || exits !== exp.chapters || anchors !== exp.anchors || jargon !== 0) {
      allWorksMatch = false;
    }
    perWorkSummary[code] = `${chs.length}ch/${anchors}a`;
  }
  record(
    'routeA.allWorksSandboxChapters',
    allWorksMatch && allChapters.length === 67 && allStandaloneRail.length === 0 && totalExitCount === 67 && totalPoolAnchors === 374 && totalJargonHits === 0,
    `chapters=${allChapters.length}, standaloneRail=${allStandaloneRail.length}, exits=${totalExitCount}, poolAnchors=${totalPoolAnchors}, jargonHits=${totalJargonHits}, works=${JSON.stringify(perWorkSummary)}`,
  );

  // 7c-2. v0.21.12 646-entry XML+YAML structural integrity & secondary_keys coverage (incl. guest 1365-1388)
  const nonSysEntries = entries.filter(e => !/^\[本体\]\[(?:变量|剧情|交互)\]/.test(e.comment || ''));
  const commentTagSpec = [
    { re: /^\[本体\]\[(XB1|XB2|XB3|XBX|TORNA|FC|FR)\]\[角色·详\]((?:XB1|XB2|XB3|XBX|TORNA|FC|FR)-CHAR-[A-Z0-9-]+)_(.+)$/, tag: '角色档案_详' },
    { re: /^\[本体\]\[(XB1|XB2|XB3|XBX|TORNA|FC|FR)\]\[角色·略\]((?:XB1|XB2|XB3|XBX|TORNA|FC|FR)-CHAR-[A-Z0-9-]+)_(.+)$/, tag: '角色档案_略' },
    { re: /^\[异域\]\[角色\]\[详版\].+$/, tag: '角色档案_详' },
    { re: /^\[异域\]\[角色\]\[略版\].+$/, tag: '角色档案_略' },
    { re: /^\[本体\]\[(XB1|XB2|XB3|XBX|TORNA|FC|FR)\]\[地点\]((?:XB1|XB2|XB3|XBX|TORNA|FC|FR)-LOC-[A-Z0-9-]+)(?:·(C\d{2}))?_(.+)$/, tag: '地点' },
    { re: /^\[本体\]\[(XB1|XB2|XB3|XBX|TORNA|FC|FR)\]\[资源\]((?:XB1|XB2|XB3|XBX|TORNA|FC|FR)-RES-[A-Z0-9-]+)(?:·(C\d{2}))?_(.+)$/, tag: '资源' },
    { re: /^\[本体\]\[(XB1|XB2|XB3|XBX|TORNA|FC|FR)\]\[连线\]((?:XB1|XB2|XB3|XBX|TORNA|FC|FR)-EDGE-[A-Z0-9-]+)(?:·(C\d{2}))?_(.+)$/, tag: '连线' },
    { re: /^\[本体\]\[(XB1|XB2|XB3|XBX|TORNA|FC|FR)\]\[章节\]((?:XB1|XB2|XB3|XBX|TORNA|FC|FR)-C(\d{2}))_(.+)$/, tag: '章节' },
    { re: /^\[本体\]\[(XB1|XB2|XB3|XBX|TORNA|FC|FR)\]\[规则\]((?:XB1|XB2|XB3|XBX|TORNA|FC|FR)-RULE-\d{3})(?:·(C\d{2}))?_(.+)$/, tag: '规则' },
  ];
  let badCommentCount = 0;
  let badXmlCount = 0;
  let badYamlNullCount = 0;
  let rulesTotal = 0;
  let rulesWithSecondary = 0;
  let chaptersConstUnselective = 0;
  for (const e of nonSysEntries) {
    const cmt = String(e.comment || '');
    const spec = commentTagSpec.find(s => s.re.test(cmt));
    if (!spec) {
      badCommentCount += 1;
      continue;
    }
    const body = String(e.content || '').replace(/\r\n?/g, '\n').trim();
    const openRe = new RegExp(`^<${spec.tag}\\s+[^>]+>\\n`);
    const closeRe = new RegExp(`\\n<\\/${spec.tag}>$`);
    if (!openRe.test(body) || !closeRe.test(body)) {
      badXmlCount += 1;
    } else {
      const innerLines = body.replace(openRe, '').replace(closeRe, '').split('\n');
      const hasTopKey = innerLines.some(l => /^[\u4e00-\u9fa5A-Za-z0-9_]+[：:]/.test(l));
      const hasUnquotedNull = innerLines.some(l => /:\s*(?:null|undefined)\s*$/i.test(l));
      if (!hasTopKey || hasUnquotedNull) badYamlNullCount += 1;
    }
    if (spec.tag === '规则') {
      rulesTotal += 1;
      if (Array.isArray(e.secondary_keys) && e.secondary_keys.length > 0 && e.extensions?.selectiveLogic === 0) {
        rulesWithSecondary += 1;
      }
    }
    if (spec.tag === '章节') {
      if (e.constant === true && e.selective === false && (!e.keys || e.keys.length === 0) && (!e.secondary_keys || e.secondary_keys.length === 0)) {
        chaptersConstUnselective += 1;
      }
    }
  }
  record(
    'worldbook.v018XmlYamlAndSecondaryKeys',
    entries.length === 646
      && nonSysEntries.length === 630
      && badCommentCount === 0
      && badXmlCount === 0
      && badYamlNullCount === 0
      && rulesTotal === 39
      && rulesWithSecondary === 39
      && chaptersConstUnselective === 67,
    `total=${entries.length}/646, works=${nonSysEntries.length}/630, badComment=${badCommentCount}, badXml=${badXmlCount}, badYaml=${badYamlNullCount}, rulesSec=${rulesWithSecondary}/${rulesTotal}, chaptersConst=${chaptersConstUnselective}/67`,
  );

  const xb2Chars = entries.filter(e => (e.keys?.[0] || '').startsWith('XB2-CHAR-'));
  const dupAgeHits = xb2Chars.filter(e => (e.content || '').includes('成年，成年')).length;
  const nonBladeMislabel = xb2Chars.filter(e => (
    ['XB2-CHAR-MORAG-001', 'XB2-CHAR-TATAZO-001', 'XB2-CHAR-ZEKE-001'].includes(e.keys?.[0])
    && (e.content || '').includes('成年刃')
  )).length;
  const requiredAliasPairs = [
    ['XB2-CHAR-ZEKE-001', '泽克'],
    ['XB2-CHAR-PNEUMA-001', '普内玛'],
    ['XB2-CHAR-DROMARCH-001', '白虎'],
    ['XB2-CHAR-AZURDA-001', '青龙'],
    ['XB2-CHAR-AMALTHUS-001', '玛尔贝尼'],
    ['XB2-CHAR-VANDHAM-001', '范达姆'],
  ];
  const missingAliasCount = requiredAliasPairs.reduce((acc, [code, alias]) => {
    const matches = xb2Chars.filter(e => (e.keys || []).includes(code));
    return acc + (matches.length === 2 && matches.every(e => (e.keys || []).includes(alias)) ? 0 : 1);
  }, 0);
  record(
    'xb2.characterSanity',
    xb2Chars.length === 98 && dupAgeHits === 0 && nonBladeMislabel === 0 && missingAliasCount === 0,
    `xb2Chars=${xb2Chars.length}, dupAgeHits=${dupAgeHits}, nonBladeMislabel=${nonBladeMislabel}, missingAliases=${missingAliasCount}`,
  );

  // Match by the stable ID in the entry, including alternate forms and cross-era names.
  const castPairs = new Map();
  const castIssues = [];
  const castField = (body, key) => body.match(new RegExp('^ *' + key + '[:：] *([^\\r\\n]+)', 'm'))?.[1]?.trim() || '';
  for (const { content } of entries) {
    const tag = content?.match(/^<角色档案_(详|略) id="([^"]+)"/);
    if (!tag) continue;
    const [, mode, id] = tag;
    const pair = castPairs.get(id) || {};
    if (pair[mode]) castIssues.push(id + ':duplicate-' + mode);
    pair[mode] = content;
    castPairs.set(id, pair);
  }
  for (const [id, { 详: full, 略: brief }] of castPairs) {
    if (!full || !brief) {
      castIssues.push(id + ':missing-pair');
      continue;
    }
    for (const key of ['人物ID', '作品ID', '显示名', '性别', '战力等级', '主要御刃者']) {
      if (castField(full, key) !== castField(brief, key)) castIssues.push(id + ':' + key);
    }
    for (const key of ['年龄', '身高']) {
      const number = body => castField(body, key).match(/\d+/)?.[0];
      if (castField(brief, key) && number(full) !== number(brief)) castIssues.push(id + ':' + key);
    }
    const voice = castField(full, '语言风格');
    const sample = castField(brief, '对话口吻');
    if (!voice || !sample.includes(voice) || !castField(full, '与<user>的动态关系') || !castField(brief, '性格速写')) {
      castIssues.push(id + ':voice-or-interaction');
    }
    if (/死心塌地|好感度?[^。\n]{0,8}(?:拉满|瞬间直冲|直线攀升)/.test(full + brief)) castIssues.push(id + ':forced-bond');
  }
  const pairedFacts = {
    'TORNA-CHAR-ZETTAR-001': s => /叔父/.test(s) && !/庶兄|庶出兄长/.test(s),
    'TORNA-CHAR-ADDAM-001': s => /叔父/.test(s),
    'TORNA-CHAR-MIKHAIL-001': s => /埃斯塔姆/.test(s) && /人类.{0,8}劫掠/.test(s) && !/波顿村灭灾|被灭屠毁/.test(s),
    'FC-CHAR-RADZAM-001': s => /机械族/.test(s) && !/高阶层长老|高阶层长者/.test(s),
    'FR-CHAR-A-001': s => /旧都市遇袭/.test(s) && /冈多/.test(s) && !/存在十余年|分道扬镳十余年/.test(s),
    'FR-CHAR-SHULK-001': s => /巨神肩.{0,22}失去未来视/.test(s) && /阿尔法.{0,6}失去右臂/.test(s),
    'XB1-CHAR-FIORA-001': s => castField(s, '年龄') === '18岁' && castField(s, '身高') === '160cm',
    'XB3-CHAR-NOAH-001': s => /18岁.*第9期/.test(castField(s, '年龄')),
    'XB3-CHAR-MIO-001': s => /19岁.*第10期/.test(castField(s, '年龄')),
  };
  for (const [id, matches] of Object.entries(pairedFacts)) {
    const pair = castPairs.get(id);
    if (!pair || !matches(pair.详 || '') || !matches(pair.略 || '')) castIssues.push(id + ':canon');
  }
  record(
    'characters.pairedProfilesAndCanon',
    castPairs.size === 122 && !castIssues.length,
    'pairs=' + castPairs.size + ', issues=' + castIssues.length + ' ' + castIssues.slice(0, 12).join(', '),
  );

  // 7d. Remaining 6 works character canon & alias sanity checks
  const findPair = code => entries.filter(e => (e.keys || []).includes(code));
  const checkBoth = (code, fn) => {
    const pair = findPair(code);
    return pair.length === 2 && pair.every(fn);
  };
  const sixWorksChecks = {
    xb3NNotVirgin: checkBoth('XB3-CHAR-N-001', e => /是否为处女[：:]\s*['"]?否['"]?/.test(e.content || '') && !(e.content || '').includes('无法接受主角位承担者之死')),
    tornaHazeWind: checkBoth('TORNA-CHAR-HAZE-001', e => (e.content || '').includes('风属性') && !(e.content || '').includes('水属性刃')),
    tornaGortBladeEater: checkBoth('TORNA-CHAR-GORT-001', e => (e.content || '').includes('食刃种') && !(e.content || '').includes('食人种实验体')),
    tornaHugoMorArdain: checkBoth('TORNA-CHAR-HUGO-001', e => (e.content || '').includes('莫尔·阿尔丹') && !(e.content || '').includes('摩尔斯丁') && (e.keys || []).includes('胡戈')),
    fcNeneBioDaughter: checkBoth('FC-CHAR-NENE-001', e => (e.content || '').includes('力奇亲生长女') && !(e.content || '').includes('力奇养女') && /是否为处女[：:]\s*['"]?不记录['"]?/.test(e.content || '')),
    fcTyreaStepsister: checkBoth('FC-CHAR-TYREA-001', e => (e.content || '').includes('异父异母继姐妹') && !(e.content || '').includes('同母异父姐妹')),
    xbxLinProtected: checkBoth('XBX-CHAR-LIN-001', e => /是否为处女[：:]\s*['"]?不记录['"]?/.test(e.content || '') && (e.keys || []).includes('林·李·库')),
    sixWorksAliases: [
      ['XB1-CHAR-SHULK-001', '舒尔克'],
      ['XB1-CHAR-DUNBAN-001', '丹巴'],
      ['XB3-CHAR-EUNIE-001', '尤妮'],
      ['XB3-CHAR-SENA-001', '塞娜'],
      ['XB3-CHAR-RIKU-001', '里库'],
      ['FR-CHAR-NAEL-001', '奈尔'],
      ['FR-CHAR-GLIMMER-001', '格琳玛'],
    ].every(([code, alias]) => checkBoth(code, e => (e.keys || []).includes(alias))),
  };
  const sixWorksAllOk = Object.values(sixWorksChecks).every(Boolean);
  record(
    'characters.sixWorksSanity',
    sixWorksAllOk,
    JSON.stringify(sixWorksChecks),
  );

  // 7e. Class A cross-era character splits & XB2 Rex de-mixing guardrails
  const expectedEraSplitIds = [
    'FR-CHAR-REX-001',
    'FR-CHAR-SHULK-001',
    'TORNA-CHAR-JIN-001',
    'TORNA-CHAR-MYTHRA-001',
    'TORNA-CHAR-MALOS-001',
    'TORNA-CHAR-AMALTHUS-001',
    'TORNA-CHAR-AZURDA-001',
    'TORNA-CHAR-BRIGHID-001',
    'TORNA-CHAR-AEGAEON-001',
    'XB3-CHAR-MELIA-001',
    'XB3-CHAR-NIA-001',
  ];
  const nonBladeEraSplitIds = [
    'FR-CHAR-REX-001',
    'FR-CHAR-SHULK-001',
    'TORNA-CHAR-AMALTHUS-001',
    'TORNA-CHAR-AZURDA-001',
    'XB3-CHAR-MELIA-001',
    'XB3-CHAR-NIA-001',
  ];
  const xb2RexClean = checkBoth('XB2-CHAR-REX-001', e => (
    !(e.content || '').includes('XBW-REX-ADULT-MERGE')
    && !(e.content || '').includes('解放者联合领袖')
    && !(e.keys || []).includes('FR-CHAR-REX-001')
  ));
  const frRexCanonFixed = checkBoth('FR-CHAR-REX-001', e => (
    !(e.content || '').includes('承认火光和尼科尔是自己的子女')
    && !(e.content || '').includes('尼科尔：儿子')
  ));
  const all11PairsExistDisabled = expectedEraSplitIds.every(id => (
    checkBoth(id, e => e.enabled === false)
  ));
  const nonBladeNoAffinityTrap = nonBladeEraSplitIds.every(id => {
    const pro = findPair(id).find(e => /\[角色·详\]/.test(e.comment || ''));
    if (!pro) return false;
    const race = (pro.content.match(/^[ \t]*种族与身份[：:]\s*(.+)$/m) || [])[1] || '';
    const group = (pro.content.match(/^[ \t]*人物分组[：:]\s*(.+)$/m) || [])[1] || '';
    return !/异刃|食人种|食刃种|天之圣杯|人工异刃/.test(`${race} / ${group}`);
  });
  const consoleHasEraRules = consoleText.includes('const ERA_VARIANT_GROUPS =')
    && consoleText.includes('const WORK_NATIVE_SHARED_CHARACTERS =')
    && consoleText.includes('function eraVariantBlocked(');
  const eraSplitChecks = {
    xb2RexClean,
    frRexCanonFixed,
    all11PairsExistDisabled,
    nonBladeNoAffinityTrap,
    consoleHasEraRules,
  };
  record(
    'characters.classAEraSplits',
    Object.values(eraSplitChecks).every(Boolean),
    JSON.stringify(eraSplitChecks),
  );

  // 7f. Class B within-work multi-stage single-ID tables & parser safety
  const classBIds = [
    'XB1-CHAR-FIORA-001',
    'XB1-CHAR-SHULK-001',
    'XB1-CHAR-ALVIS-001',
    'XB2-CHAR-NIA-001',
    'XB2-CHAR-PYRA-001',
    'XB2-CHAR-MYTHRA-001',
    'XB2-CHAR-REX-001',
    'XB2-CHAR-POPPI-001',
    'XB2-CHAR-AZURDA-001',
    'XB3-CHAR-MIO-001',
    'XB3-CHAR-NOAH-001',
    'XBX-CHAR-ELMA-001',
    'XBX-CHAR-LAO-001',
    'TORNA-CHAR-JIN-001',
    'TORNA-CHAR-GORT-001',
    'FC-CHAR-TYREA-001',
    'FR-CHAR-GLIMMER-001',
    'FR-CHAR-NAEL-001',
  ];
  let classBProOk = 0;
  let classBLiteOk = 0;
  let classBParserSafe = true;
  for (const id of classBIds) {
    const pair = findPair(id);
    const pro = pair.find(e => /\[角色·详\]/.test(e.comment || ''));
    const lite = pair.find(e => /\[角色·略\]/.test(e.comment || ''));
    if (pro) {
      const c = String(pro.content || '');
      const stageIdx = c.indexOf('阶段差异表:');
      const outfitIdx = Math.max(c.indexOf('外貌描写:'), c.indexOf('外貌与核心水晶:'));
      const interIdx = c.indexOf('交互与状态修正:');
      if (stageIdx > 0 && outfitIdx > 0 && stageIdx > outfitIdx && (interIdx < 0 || stageIdx < interIdx) && /阶段与适用窗口[：:]/.test(c)) {
        classBProOk += 1;
      }
      const stageSlice = stageIdx > 0 ? c.slice(stageIdx, interIdx > stageIdx ? interIdx : undefined) : '';
      if (/^[ \t]{0,2}(?:外貌|上装|下装|核心水晶|战力等级|种族与身份|主要御刃者|御刃者契合度)[：:]/m.test(stageSlice)) {
        classBParserSafe = false;
      }
    }
    if (lite && /阶段差异[：:]/.test(String(lite.content || ''))) {
      classBLiteOk += 1;
    }
  }
  const updateRuleText = String(byId.get(2)?.content || '');
  const systemRulesAligned = plotText.includes('阶段差异表') && updateRuleText.includes('阶段差异表');
  record(
    'characters.classBStageTables',
    classBProOk === 18 && classBLiteOk === 18 && classBParserSafe && systemRulesAligned,
    `proOk=${classBProOk}/18, liteOk=${classBLiteOk}/18, parserSafe=${classBParserSafe}, systemRulesAligned=${systemRulesAligned}`,
  );

  // 7g. Concise core crystal fields (all 110 Pro profiles) & Console anti-proliferation/self-heal guards
  const allProChars = entries.filter(e => (
    /\[角色·详\]/.test(e.comment || '')
    && /^(?:XB1|XB2|XB3|XBX|TORNA|FC|FR)-CHAR-/.test(e.keys?.[0] || '')
  ));
  const coreFieldIssues = [];
  for (const e of allProChars) {
    const id = e.keys?.[0] || String(e.id);
    const cleaned = String(e.content || '').replace(/(?:^|\n)[ \t]*阶段差异(?:表)?[：:][\s\S]*?(?=\n[A-Za-z\u4e00-\u9fa5_]+[：:]|\n<\/|$)/, '');
    const m = cleaned.match(/^[ \t]*核心水晶[：:]\s*([^\r\n]+)/m);
    const val = m ? m[1].trim().replace(/^['"]|['"]$/g, '').trim() : '';
    if (!val || val.length > 36 || /。(?=.)/.test(val)) {
      coreFieldIssues.push(`${id}(len=${val.length})`);
    }
  }
  const consoleAntiLoopGuards = consoleText.includes('function dedupeStatusSegments(')
    && consoleText.includes('function isLeakedCoreLoreSegment(')
    && consoleText.includes('const shouldShrinkVerboseCore =')
    && consoleText.includes("const isAlrestWork = profileWork === 'xb2' || profileWork === 'torna';")
    && consoleText.includes('function needsCharacterProfileHealing(')
    && consoleText.includes('function scheduleProfileRefresh(')
    && consoleText.includes('const migratedDisplay = migrateCoreCrystalProfile(');
  record(
    'characters.conciseCoreCrystalAndNoLoop',
    allProChars.length === 110 && coreFieldIssues.length === 0 && consoleAntiLoopGuards,
    `proCount=${allProChars.length}, coreFieldIssues=${coreFieldIssues.length}${coreFieldIssues.length ? ` [${coreFieldIssues.slice(0, 5).join(', ')}]` : ''}, consoleAntiLoopGuards=${consoleAntiLoopGuards}`,
  );

  // 7g-2. v0.19.0 Pack E 11-section char-pro & 6-section char-lite YAML structure + console parser support
  const requiredProSections = [
    '基本信息',
    '背景故事',
    '外貌描写',
    '穿着',
    '身体数据',
    '情感与亲密偏好',
    '性格特征',
    '人际关系与对话示例',
    '目标动机',
    '战斗能力',
    '个人物品',
  ];
  const requiredLiteSections = [
    '基本信息',
    '外貌与核心特征',
    '性格速写',
    '战斗与立场',
    '对话口吻',
  ];
  const allLiteChars = entries.filter(e => (
    /\[角色·略\]/.test(e.comment || '')
    && /^(?:XB1|XB2|XB3|XBX|TORNA|FC|FR)-CHAR-/.test(e.keys?.[0] || '')
  ));
  const packEProIssues = [];
  for (const e of allProChars) {
    const id = e.keys?.[0] || String(e.id);
    const body = String(e.content || '').replace(/\r\n?/g, '\n');
    for (const sec of requiredProSections) {
      if (!new RegExp(`^  ${sec}[：:]`, 'm').test(body)) {
        packEProIssues.push(`${id}:missing-${sec}`);
      }
    }
    if (!body.includes('主导/核心') || !body.includes('次要/表象') || !body.includes('本质/内核')) {
      packEProIssues.push(`${id}:missing-3layer-traits`);
    }
    if (!/^[ \t]+行为模式[：:]/m.test(body) || !/^[ \t]+对话示例[：:]/m.test(body)) {
      packEProIssues.push(`${id}:missing-behavior-or-dialogue`);
    }
    if (/catbox\.moe|TODO|待补充/.test(body)) {
      packEProIssues.push(`${id}:forbidden-placeholder`);
    }
  }
  const packELiteIssues = [];
  for (const e of allLiteChars) {
    const id = e.keys?.[0] || String(e.id);
    const body = String(e.content || '').replace(/\r\n?/g, '\n');
    for (const sec of requiredLiteSections) {
      if (!new RegExp(`^${sec}[：:]`, 'm').test(body)) {
        packELiteIssues.push(`${id}:missing-${sec}`);
      }
    }
  }
  const consoleParsesPackE = consoleText.includes("worldbookSection(source, '战斗能力')")
    && consoleText.includes("worldbookField(source, '与<user>的动态关系')")
    && consoleText.includes("worldbookField(source, '短期目标')")
    && consoleText.includes("worldbookSection(content, '外貌描写')");
  record(
    'characters.v019ElevenSectionSchema',
    allProChars.length === 110
      && allLiteChars.length === 110
      && packEProIssues.length === 0
      && packELiteIssues.length === 0
      && consoleParsesPackE,
    `pro=${allProChars.length}/110, lite=${allLiteChars.length}/110, proIssues=${packEProIssues.length}${packEProIssues.length ? ` [${packEProIssues.slice(0, 5).join(', ')}]` : ''}, liteIssues=${packELiteIssues.length}, consoleParsesPackE=${consoleParsesPackE}`,
  );

  // 7h. Custom visuals (avatar, portrait, status-bar background) & cross-device URL sync guardrails
  const customVisualGuards = {
    entryInjection: consoleText.includes('function ensureCustomVisualStatusNodes(')
      && consoleText.includes("dataset.xbwStatusAction = 'open-visuals'"),
    urlValidator: consoleText.includes('function normalizeCustomImageUrl(')
      && consoleText.includes('function sanitizeCustomVisualConfig('),
    crossDeviceSync: consoleText.includes('function syncCustomVisualConfigFromHost(')
      && consoleText.includes('function saveCustomVisualConfig(')
      && consoleText.includes("CUSTOM_VISUAL_EXT_KEY = 'xbw_custom_visuals_v1'"),
    localIndexedDb: consoleText.includes('function openCustomVisualIdb(')
      && consoleText.includes('function compressLocalImageFile('),
    bgStageAndModal: consoleText.includes('function renderStatusBackground(')
      && consoleText.includes('async function openVisualsConsole(')
      && consoleText.includes('if (style.textContent !== CONSOLE_CSS)'),
    lightboxAndGenderFix: consoleText.includes('function openImageLightbox(')
      && consoleText.includes('function syncStatusUiHiddenHeight(')
      && consoleText.includes('function hasUsefulGenderValue(')
      && consoleText.includes('function prewarmEmbeddedCharacterProfiles('),
    mobileTopbarPolish: consoleText.includes('.xbw-status-root:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"])>.xbw-status-topbar')
      && consoleText.includes('.custom-xbw-status-root[data-ui-visible="false"]>.custom-xbw-status-footer{display:none!important}')
      && consoleText.includes('.xbw-status-root:not([data-xbw-collapsed="true"]) .xbw-status-world-meta')
      && consoleText.includes('grid-template-columns:minmax(0,1fr) auto')
      && consoleText.includes('.xbw-status-root:not([data-xbw-collapsed="true"]) .xbw-status-quick-actions')
      && consoleText.includes('@media(max-width:360px)'),
    conciseSubtitleAndMobileHeader: consoleText.includes('function buildConciseCharacterSubtitle(')
      && consoleText.includes('function compactSubtitleTag(')
      && !consoleText.includes('subtitle: [title, profile?.identity, faction, location]')
      && consoleText.includes('-webkit-line-clamp:2')
      && consoleText.includes('.xbw-status-root[data-xbw-layout="v3"] .xbw-status-affection,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-affection{grid-column:1/-1;display:flex;'),
  };
  record(
    'ui.customVisualsAndCrossDeviceSync',
    Object.values(customVisualGuards).every(Boolean),
    JSON.stringify(customVisualGuards),
  );

  // 7i. Native Tavern Helper script buttons for MVU & XBW_Console (no manual #send_form / #qr--bar injection)
  const rawTh = data.extensions?.tavern_helper;
  const thScripts = Array.isArray(rawTh)
    ? (rawTh.find(pair => Array.isArray(pair) && pair[0] === 'scripts')?.[1] || [])
    : (Array.isArray(rawTh?.scripts) ? rawTh.scripts : []);
  const mvuScript = thScripts.find(item => item?.name === 'MVU');
  const mvuButtons = Array.isArray(mvuScript?.button?.buttons) ? mvuScript.button.buttons : [];
  const consoleScript = thScripts.find(item => item?.name === 'XBW_Console');
  const consoleButtons = Array.isArray(consoleScript?.button?.buttons) ? consoleScript.button.buttons : [];
  const hasVisibleButton = (list, label) => list.some(btn => btn?.name === label && btn?.visible === true);
  const nativeThButtonGuards = {
    mvuButtonEnabled: mvuScript?.button?.enabled === true,
    hasMvuReprocessButton: hasVisibleButton(mvuButtons, '重新处理变量'),
    scriptButtonEnabled: consoleScript?.button?.enabled === true,
    hasPlotButton: hasVisibleButton(consoleButtons, '剧情控制台'),
    hasWorldbookButton: hasVisibleButton(consoleButtons, '世界书控制'),
    hasQuickOptionsButton: hasVisibleButton(consoleButtons, '快捷选项'),
    registersNativeEvents: consoleText.includes('function registerTavernHelperButtons(')
      && consoleText.includes('getButtonEvent(')
      && consoleText.includes('function removeLegacyManualConsoleButtons(')
      && consoleText.includes('function installConsoleUnloadCleanup('),
    reprocessReplacesCache: consoleText.includes('const replaceCache = options?.replaceCache === true;')
      && /refreshStatusBars\([^,]+,\s*\{\s*replaceCache:\s*true\s*\}\);/.test(consoleText),
    noManualDomInjection: !consoleText.includes('#send_form>.xbw-console-entry-bar')
      && !consoleText.includes('function makeConsoleEntryButton('),
  };
  record(
    'ui.tavernHelperNativeButtons',
    Object.values(nativeThButtonGuards).every(Boolean),
    JSON.stringify(nativeThButtonGuards),
  );

  // 7j. Protagonist overhaul: female leads protected, 4-mode opening + play-as-protagonist, zero machine placeholders
  const placeholderLeakRe = /主角位承担者|旧时代原著主角位|原著主角位|\[原著主角边界\]|原著主角条目：|原著主角边界按条目顶部执行|仅在对应原著主角存在且不顶替/;
  const nonSystemEntries = entries.filter(e => !manifest.worldbook.systemEnabledIds.includes(e.id) && e.id !== manifest.worldbook.initVarId);
  const placeholderLeaks = nonSystemEntries.filter(e => placeholderLeakRe.test(String(e.content || '')));
  const maleSetBlock = consoleText.match(/const ALL_MALE_PROTAGONIST_IDS = new Set\(\[([\s\S]*?)\]\);/)?.[1] || '';
  const protagByWorkBlock = consoleText.match(/const PROTAGONIST_BY_WORK = Object\.freeze\(\{([\s\S]*?)\}\);/)?.[1] || '';
  const protagonistOverhaulGuards = {
    zeroWorldbookPlaceholders: placeholderLeaks.length === 0,
    allEightMaleProtagonistsListed: [
      'XB1-CHAR-SHULK-001',
      'FR-CHAR-SHULK-001',
      'XB2-CHAR-REX-001',
      'FR-CHAR-REX-001',
      'XB3-CHAR-NOAH-001',
      'XBX-CHAR-CROSS-001',
      'TORNA-CHAR-ADDAM-001',
      'FR-CHAR-MATTHEW-001',
    ].every(id => maleSetBlock.includes(id)),
    femaleLeadsProtected: !/XB3-CHAR-MIO-001|XB1-CHAR-MELIA-001|TORNA-CHAR-LORA-001/.test(`${maleSetBlock}\n${protagByWorkBlock}`),
    consolePlayOriginalLogic: consoleText.includes('function isPlayOriginalMode(')
      && consoleText.includes('function resolvePlayedProtagonistId(')
      && consoleText.includes('function isSameCharacterIdentity('),
    openingFourModesAndPresets: openingText.includes('const PLAYABLE_PROTAGONISTS =')
      && openingText.includes("mode.id = 'xbw-protagonist-mode'")
      && openingText.includes('function applyPlayedProtagonistPreset(')
      && openingText.includes('function protagonistOpeningDefaults(')
      && openingText.includes('function syncAutoDynamicList(')
      && openingText.includes('const extractRelationshipTarget =')
      && openingText.includes('dataset.xbwAutoPreset')
      && !openingText.includes('白虎多尔梅斯')
      && openingText.includes('addOpeningFields(openingSection, identitySection);')
      && openingText.indexOf('addOpeningFields(openingSection, identitySection);') < openingText.indexOf('addIdentityFlow(identitySection);')
      && openingText.includes('#xbw-opening-root .xbw-summary-ribbon')
      && openingText.includes('#xbw-opening-root [hidden]{display:none!important}'),
    zodInitPlotAligned: zodText.includes('扮演原著主角ID:')
      && initVarText.includes('扮演原著主角ID:')
      && worldBehaviorText.includes('扮演原著主角（扮演原著主角本人）'),
  };
  record(
    'protagonist.cleanModesAndNoPlaceholders',
    Object.values(protagonistOverhaulGuards).every(Boolean),
    `leaks=${placeholderLeaks.length}, guards=${JSON.stringify(protagonistOverhaulGuards)}`,
  );

  // 7k. v0.9.6 mobile holdings layout, chapter-exit manual prompt, and mobile UI performance guards
  const formatRuleText = String(byId.get(0)?.content || '');
  const v096Guards = {
    mobileHoldingsLayoutAndFallback: consoleText.includes('.xbw-status-list-row,.custom-xbw-status-list-row{grid-template-columns:minmax(0,1fr);gap:5px;padding:8px 9px}')
      && consoleText.includes("if (item && typeof item === 'object' && !Array.isArray(item))")
      && consoleText.includes('container.dataset.xbwListSig'),
    chapterExitManualPrompt: zodText.includes('章节可推进: 布尔值.prefault(false)')
      && zodText.includes("章节推进依据: z.string().prefault('')")
      && initVarText.includes('章节可推进: false')
      && initVarText.includes("章节推进依据: ''")
      && formatRuleText.includes('章节可推进')
      && updateRuleText.includes('/剧情状态/章节可推进')
      && consoleText.includes('function isChapterReadyToAdvance(')
      && consoleText.includes('function maybeNotifyChapterExitReady(')
      && consoleText.includes('function renderChapterReadyBanner(')
      && consoleText.includes("dataset.xbwStatusAction = 'open-plot-advance'"),
    mobileUiPerfAndStormFix: openingText.includes('if (isIdentityLocked()) {')
      && openingText.includes('openingRootObserver.disconnect();')
      && openingText.includes("openingRootObserver.observe(DOC.getElementById('chat') || DOC.body")
      && consoleText.includes('backdrop-filter:none!important')
      && consoleText.includes('function ensureStatusLazyObserver(')
      && consoleText.includes('let isRenderingStatusBars = false;')
      && consoleText.includes('async function readWorldbookCached(')
      && consoleText.includes('async function runPostUpdateHousekeeping(')
      && consoleText.includes('function scheduleAutoSwitchWorldbook('),
  };
  record(
    'runtime.mobileHoldingsChapterExitAndPerf',
    Object.values(v096Guards).every(Boolean),
    JSON.stringify(v096Guards),
  );

  // 7l. v0.9.9 Trust & Desire MVU variables, tiered safety lock (hard minors + toggleable non-human), starter-kit trust, and dynamic status-bar UI guards
  const v097Guards = {
    zodTrustDesireAndTieredLock: zodText.includes('const TRUST_STAGES = Object.freeze([')
      && zodText.includes('const DESIRE_STAGES = Object.freeze([')
      && zodText.includes('const HARD_DESIRE_LOCKED_CHARACTER_IDS = new Set([')
      && zodText.includes('const NON_HUMAN_DESIRE_CHARACTER_IDS = new Set([')
      && !zodText.includes("'XB1-CHAR-ALVIS-001'")
      && !zodText.includes("'XB2-CHAR-GALEA-001'")
      && zodText.includes('兽形情欲启用: z.boolean().prefault(false)')
      && initVarText.includes('兽形情欲启用: false')
      && zodText.includes('信任度: 百分值.prefault(0)')
      && zodText.includes("_信任阶段: z.string().prefault('戒备观望')")
      && zodText.includes('情欲度: 百分值.prefault(0)')
      && zodText.includes("_情欲阶段: z.string().prefault('平静克制')")
      && zodText.includes('delete roles.__player__;')
      && zodText.includes('if (protectedPlayer || isDesireLockedEntry(id, record, allowNonHumanDesire))'),
    rulesDecoupledDesireAndToggle: outputRuleText.includes('好感度/信任度/情欲度')
      && worldBehaviorText.includes('完全独立于好感与信任')
      && worldBehaviorText.includes('/控制/兽形情欲启用')
      && updateRuleText.includes('_信任阶段')
      && updateRuleText.includes('_情欲阶段')
      && updateRuleText.includes('情欲度: number')
      && updateRuleText.includes('/控制/兽形情欲启用')
      && !updateRuleText.includes('好感度低于 60 或信任度低于 50 时')
      && worldBehaviorText.includes('完全独立于好感与信任')
      && !worldBehaviorText.includes('好感度低于 60 或信任度低于 50 时'),
    openingTrustPresetsAndParser: openingText.includes('function normalizeTrust(')
      && openingText.includes('function trustStageFor(')
      && openingText.includes("makeField('信任度', trust)")
      && openingText.includes('信任度 ${trust}；信任阶段 ${trustStage.name}')
      && openingText.includes('const trustMatch = details.match(/信任度'),
    consoleTrustDesireAndToggleUi: consoleText.includes('function normalizeTrust(')
      && consoleText.includes('function normalizeDesire(')
      && consoleText.includes('function isHardDesireLockedCharacter(')
      && consoleText.includes('function isNonHumanDesireCharacter(')
      && consoleText.includes('function isDesireLockedForCharacter(')
      && consoleText.includes('async function toggleNonHumanDesireSetting(')
      && consoleText.includes('function renderCharacterTrustDesireBar(')
      && consoleText.includes("dataset.xbwStatusAction = 'toggle-nonhuman-desire'")
      && consoleText.includes('.xbw-status-td-strip,.custom-xbw-status-td-strip')
      && consoleText.includes('.xbw-status-td-toggle-btn,.custom-xbw-status-td-toggle-btn')
      && consoleText.includes('is-trust-only')
      && consoleText.includes("desireLocked ? '不适用' : desireStageFor(desire).name"),
  };
  record(
    'runtime.trustAndDesireSystem',
    Object.values(v097Guards).every(Boolean),
    JSON.stringify(v097Guards),
  );

  // 7m. v0.10.0 Hybrid EJS system worldbook templates + universal pending event bus + 100-Desire climax loop
  const monitorEntry = byId.get(1354);
  const charEventEntry = byId.get(1356);
  const charEventText = String(charEventEntry?.content || '');
  const directorEntry = byId.get(1355);
  const monitorText = String(monitorEntry?.content || '');
  const directorText = String(directorEntry?.content || '');
  let ejsRenderChecks = {
    emptyZeroToken: false,
    worldlineTrimmed: false,
    nonAlrestTrimmed: false,
    monitorActiveCues: false,
    directorClimaxInjected: false,
    updateReceiptInjected: false,
    minorNeverInMonitor: false,
    currentVarAndChangeLogRendered: false,
  };
  let ejsRenderError = '';
  try {
    const emptyMonitor = renderLocalEjs(monitorText, {}, absRoot).trim();
    const emptyDirector = renderLocalEjs(directorText, {}, absRoot).trim();
    const emptyCurrentVar = renderLocalEjs(currentVarText, {}, absRoot).trim();
    const emptyChangeLog = renderLocalEjs(changeLogText, {}, absRoot).trim();
    const xb1State = {
      世界: { 作品ID: 'xb1', 章节号: 19, 模式: '自由探索' },
      世界线: { 原著主角处理模式: '扮演原著主角' },
      控制: { 兽形情欲启用: false, 跨作品启用: false },
      剧情状态: { 待处理事件: {} },
      角色状态: {
        $meta: { extensible: true },
        'XB2-CHAR-REX-001': { 显示名: '莱克斯', 当前在场: true, 好感度: 50, 信任度: 20, 情欲度: 100 },
      },
    };
    const xb1Plot = renderLocalEjs(worldBehaviorText, xb1State, absRoot);
    const xb1Update = renderLocalEjs(updateRuleText, xb1State, absRoot);
    const xb1Monitor = renderLocalEjs(monitorText, xb1State, absRoot).trim();

    const climaxState = {
      世界: { 作品ID: 'xb2', 章节号: 2, 模式: '主线', 时间点: '0001-01-01 09:00' },
      世界线: { 原著主角处理模式: '存在且顶替' },
      控制: { 兽形情欲启用: false, 跨作品启用: true },
      剧情状态: {
        待处理事件: {
          $meta: { extensible: true },
          '高潮事件::XB2-CHAR-PYRA-001': '焰',
        },
      },
      角色状态: {
        $meta: { extensible: true },
        'XB2-CHAR-PYRA-001': {
          显示名: '焰',
          当前在场: true,
          好感度: 90,
          信任度: 85,
          情欲度: 100,
          即时状态: { 性爱进行中: false },
        },
      },
    };
    const climaxMonitor = renderLocalEjs(monitorText, climaxState, absRoot);
    const climaxDirector = renderLocalEjs(directorText, climaxState, absRoot);
    const climaxUpdate = renderLocalEjs(updateRuleText, climaxState, absRoot);
    const climaxFormat = renderLocalEjs(formatRuleText, climaxState, absRoot);
    const activeCurrentVar = renderLocalEjs(currentVarText, climaxState, absRoot);

    const prevClimaxState = JSON.parse(JSON.stringify(climaxState));
    prevClimaxState.世界.时间点 = '0001-01-01 08:00';
    prevClimaxState.角色状态['XB2-CHAR-PYRA-001'].好感度 = 80;
    const prevSTForLog = globalThis.SillyTavern;
    let activeChangeLog = '';
    try {
      globalThis.SillyTavern = {
        getContext: () => ({
          chat: [
            { is_user: false, is_system: false, swipe_id: 0, variables: [{ stat_data: prevClimaxState }] },
            { is_user: false, is_system: false, swipe_id: 0, variables: [{ stat_data: climaxState }] },
          ],
          chatMetadata: {},
        }),
      };
      activeChangeLog = renderLocalEjs(changeLogText, climaxState, absRoot);
    } finally {
      if (prevSTForLog === undefined) delete globalThis.SillyTavern;
      else globalThis.SillyTavern = prevSTForLog;
    }

    // Both ST-Prompt-Template helpers and isolated entry fallbacks must handle a stale MVU queue.
    const gateChecks = () => {
      const pyra = 'XB2-CHAR-PYRA-001';
      const blocked = [
        { 当前在场: false }, { 当前在场: true, 生死状态: '阵亡' },
        { 当前在场: true, 即时状态: { 据点待命: true } }, { 当前在场: true, 年龄: '16岁' },
        { 当前在场: true, 即时状态: { 昏迷: true } }, {},
      ];
      const cases = blocked.map(rec => ({ id: pyra, rec }));
      cases.push({ id: pyra, rec: { 当前在场: true }, 身份: { 年龄或外观年龄: 15 } });
      cases.push({ id: pyra, rec: { 当前在场: true }, 世界线: { 扮演原著主角ID: 'XB2-CHAR-REX-001' } });
      for (const id of ['GUEST-CHAR-MIKOTO-001', 'XB2-CHAR-NIA-001', 'XBX-CHAR-TATSU-001', 'FC-CHAR-TEELAN-001']) {
        cases.push({ id, rec: { 当前在场: true } });
      }
      return cases.every(({ id, rec, 身份, 世界线 }) => {
        const data = {
          世界: { 作品ID: 'xb2', 章节号: 2 }, 身份, 世界线, 控制: { 兽形情欲启用: true },
          剧情状态: { 待处理事件: { ['高潮事件::' + id]: '旧事件', ['角色事件::' + id + '::des_50']: true } },
          角色状态: { [id]: { ...rec, 情欲度: 100, 私密档案: { 旧字段: '不得输出测试' } } },
        };
        const render = template => renderLocalEjs(template, data, absRoot);
        return !render(directorText).trim() && !render(charEventText).trim()
          && ((id === pyra && !身份 && !世界线 && !rec.年龄) || !render(currentVarText).includes('不得输出测试'))
          && !render(monitorText).includes('高潮爆发')
          && !render(updateRuleText).includes('本轮待核销事件回执')
          && !render(formatRuleText).includes('MANDATORY PENDING-EVENT RECEIPTS');
      });
    };
    const sharedGates = gateChecks();
    const savedHelpers = cachedEjsHelpers;
    let fallbackGates;
    try {
      cachedEjsHelpers = {};
      fallbackGates = gateChecks();
    } finally {
      cachedEjsHelpers = savedHelpers;
    }
    ejsRenderChecks = {
      sharedGates, fallbackGates,
      emptyZeroToken: emptyMonitor === '' && emptyDirector === '' && emptyChangeLog === '' && emptyCurrentVar.includes('{}'),
      worldlineTrimmed: xb1Plot.includes('扮演原著主角（扮演原著主角本人）')
        && !xb1Plot.includes('存在且顶替（顶替原著主角）')
        && !xb1Plot.includes('存在且不顶替（原著主角共存）'),
      nonAlrestTrimmed: !xb1Plot.includes('《异度之刃X》为独立平行宇宙')
        && !xb1Plot.includes('御刃者契合度与好感、信任、情欲完全脱钩')
        && !xb1Update.includes('御刃者契合度` 格式为')
        && !xb1Update.includes('当前非阿尔斯特异刃主线')
        && !xb1Update.includes('章节终止条件判定（只提示，不自动跳章）'),
      monitorActiveCues: climaxMonitor.includes('焰（XB2-CHAR-PYRA-001）')
        && climaxMonitor.includes('生死相托')
        && climaxMonitor.includes('心动告白窗口')
        && climaxMonitor.includes('高潮爆发（100）'),
      directorClimaxInjected: climaxDirector.includes('强制性高潮爆发')
        && climaxDirector.includes('XB2-CHAR-PYRA-001')
        && climaxDirector.includes('/剧情状态/待处理事件/高潮事件::XB2-CHAR-PYRA-001'),
      directorFailsafeDirectDesire100: (() => {
        const directOnlyState = {
          世界: { 作品ID: 'xb2', 章节号: 2, 模式: '主线' },
          控制: { 兽形情欲启用: false },
          剧情状态: { 待处理事件: {} },
          角色状态: {
            'XB2-CHAR-PYRA-001': { 显示名: '焰', 当前在场: true, 好感度: 90, 信任度: 85, 情欲度: 100, 即时状态: { 性爱进行中: false } },
            'XB2-CHAR-REX-001': { 显示名: '莱克斯', 当前在场: true, 好感度: 80, 信任度: 80, 情欲度: 100 },
          },
        };
        const out = renderLocalEjs(directorText, directOnlyState, absRoot);
        return out.includes('强制性高潮爆发') && out.includes('XB2-CHAR-PYRA-001') && !out.includes('XB2-CHAR-REX-001');
      })(),
      updateReceiptInjected: climaxUpdate.includes('本轮待核销事件回执')
        && climaxUpdate.includes('/剧情状态/待处理事件/高潮事件::XB2-CHAR-PYRA-001')
        && climaxFormat.includes('高潮事件::XB2-CHAR-PYRA-001')
        && climaxFormat.includes('MANDATORY PENDING-EVENT RECEIPTS'),
      minorNeverInMonitor: !xb1Monitor.includes('情欲') && !xb1Monitor.includes('高潮'),
      currentVarAndChangeLogRendered: activeCurrentVar.includes('<status_current_variables>')
        && activeCurrentVar.includes('_作品ID: xb2')
        && activeCurrentVar.includes('XB2-CHAR-PYRA-001')
        && !activeCurrentVar.includes('待处理事件')
        && activeChangeLog.includes('<mvu变量上一轮次修改日志>')
        && activeChangeLog.includes('推进1小时')
        && activeChangeLog.includes('好感度+10'),
    };
  } catch (err) {
    ejsRenderError = String(err?.message || err);
  }
  const v0100Guards = {
    stPromptTemplateDeclared: Array.isArray(manifest.capabilities)
      && manifest.capabilities.includes('ejs_prompt_template')
      && (manifest.runtimeDependencies || []).some(dep => dep?.id === 'st-prompt-template' && dep?.required === true),
    newSystemEjsEntriesPresent: Boolean(
      monitorEntry?.enabled === true
      && monitorEntry?.constant === true
      && monitorEntry?.insertion_order === 998
      && monitorEntry?.extensions?.role === 1
      && monitorEntry?.extensions?.prevent_recursion === true
      && monitorEntry?.extensions?.exclude_recursion === true
      && directorEntry?.enabled === true
      && directorEntry?.constant === true
      && directorEntry?.insertion_order === 999
      && directorEntry?.extensions?.role === 1
      && directorEntry?.extensions?.prevent_recursion === true
      && directorEntry?.extensions?.exclude_recursion === true
    ),
    schemaAndConsoleClimaxBus: zodText.includes("name: '高潮爆发'")
      && zodText.includes('_总高潮次数:')
      && zodText.includes('待处理事件:')
      && initVarText.includes('待处理事件: {}')
      && consoleText.includes("const PENDING_CLIMAX_PREFIX = '高潮事件::';")
      && consoleText.includes('function reconcilePendingClimaxEvents(')
      && consoleText.includes('function findPreviousFloorMvuStatData(')
      && consoleText.includes('function installMvuLifecycleListeners(')
      && !((consoleText.slice(consoleText.indexOf('  function installMvuLifecycleListeners('), consoleText.indexOf('  async function boot()')) || '').includes('ensureMvuInstance('))
      && consoleText.includes('reconcilePendingClimaxEvents(liveStat, prevStat, { settleReceipts: true })')
      && consoleText.includes('const sumSexLogClimaxes = rec =>')
      && consoleText.includes('const targetAfterglow = record.即时状态?.性爱进行中 === true ? 25 : 10;')
      && consoleText.includes('.xbw-status-td-item.is-desire.is-desire-climax'),
    ejsMultiScopeGetvar: fn0009Text.includes("scope: 'message'")
      && [formatRuleText, updateRuleText, plotText, worldBehaviorText, monitorText, directorText].every(txt => txt.includes('xbwReadStatData')),
    monotonicIncreaseOnlyDesire: outputRuleText.includes('never _-prefixed stages')
      && updateRuleText.includes('只增不减，仅高潮核销后回落')
      && !updateRuleText.includes('经历长时间跳过、过夜休整或冷静分开后，回落至 0~10')
      && worldBehaviorText.includes('只增不减'),
    noEjsRenderError: ejsRenderError === '',
    ...ejsRenderChecks,
  };
  record(
    'ejs.hybridTemplatesAndClimaxBus',
    Object.values(v0100Guards).every(Boolean),
    ejsRenderError ? `renderError=${ejsRenderError}` : JSON.stringify(v0100Guards),
  );

  // 7n. v0.12.0 Per-character exclusive milestone & climax library (All 7 works: 25 character event sets, XB2 Nia restricted to friendship) + zero-cliche audit
  const all25HeroineIds = [
    // XB2 (7)
    'XB2-CHAR-PYRA-001',
    'XB2-CHAR-MYTHRA-001',
    'XB2-CHAR-NIA-001',
    'XB2-CHAR-MORAG-001',
    'XB2-CHAR-BRIGHID-001',
    'XB2-CHAR-PANDORIA-001',
    'XB2-CHAR-PNEUMA-001',
    // XB1 (3, Melia shared with FC)
    'XB1-CHAR-FIORA-001',
    'XB1-CHAR-SHARLA-001',
    'XB1-CHAR-MELIA-001',
    // XB3 (5)
    'XB3-CHAR-MIO-001',
    'XB3-CHAR-EUNIE-001',
    'XB3-CHAR-SENA-001',
    'XB3-CHAR-MELIA-001',
    'XB3-CHAR-NIA-001',
    // XBX (2)
    'XBX-CHAR-ELMA-001',
    'XBX-CHAR-IRINA-001',
    // Torna (4)
    'TORNA-CHAR-LORA-001',
    'TORNA-CHAR-HAZE-001',
    'TORNA-CHAR-MYTHRA-001',
    'TORNA-CHAR-BRIGHID-001',
    // FC (1 + shared XB1 Melia)
    'FC-CHAR-TYREA-001',
    // FR (3)
    'FR-CHAR-A-001',
    'FR-CHAR-GLIMMER-001',
    'FR-CHAR-NAEL-001',
  ];
  const forbiddenMinorEventIds = [
    'XB2-CHAR-REX-001',
    'XBX-CHAR-LIN-001',
    'FC-CHAR-NENE-001',
  ];
  const consoleRegSlice = consoleText.slice(
    consoleText.indexOf('const CHARACTER_EVENT_REGISTRY = Object.freeze({'),
    consoleText.indexOf('function isDesireLockedForCharacter('),
  );
  const dirProfilesSlice = directorText.slice(
    directorText.indexOf('const _CLIMAX_PROFILES = {'),
    directorText.indexOf('const _HEROINE_ALIASES = {'),
  );
  const charEventsSlice = charEventText.slice(
    charEventText.indexOf('const _EVENTS = {'),
    charEventText.indexOf('const _HEROINE_ALIASES = {'),
  );
  const bannedClicheRe = /空气仿佛凝固|时间仿佛静止|仿佛时间|眼底闪过一丝|眸中闪过|不易察觉|微不可察|理智的弦|防线彻底崩塌|理智彻底崩塌|仿佛某种|像是某种|难以言喻|不仅是[^。\n]*更是|与其说是[^。\n]*不如说是|化作一滩春水|喉间溢出|指尖泛白|指节发白|低声呢喃|宣誓主权|彻底沦陷|无声的默契|刻进骨血/;
  const stripProseBanRule = txt => String(txt || '').replace(/文风约束（严禁八股）[^\n]*/g, '');
  const directorClicheHit = stripProseBanRule(directorText).match(bannedClicheRe)?.[0] || '';
  const charEventClicheHit = stripProseBanRule(charEventText).match(bannedClicheRe)?.[0] || '';

  let charEventRenderChecks = {
    idleZeroToken: false,
    queuedNiaAff60NoDupAndSpoilerGuard: false,
    failsafeBrighidAff85AfterAff60Done: false,
    climaxYieldsAndBespokeProfiles: false,
    completedMilestoneNeverRepeats: false,
    openingSameLocTriggersAndSleepingExcluded: false,
    explicitFalseSameLocFoldedAndExcluded: false,
    all6RemainingWorksGuardsAndEraAliases: false,
  };
  let charEventRenderError = '';
  try {
    const emptyCharEvent = renderLocalEjs(charEventText, {}).trim();
    const niaQueueState = {
      世界: { 作品ID: 'xb2', 章节号: 2, 模式: '主线' },
      控制: { 兽形情欲启用: false },
      剧情状态: {
        待处理事件: { '角色事件::XB2-CHAR-NIA-001::aff_60': '尼娅·营火边放松的猫耳' },
        已完成角色事件: {},
      },
      角色状态: {
        'XB2-CHAR-NIA-001': { 显示名: '尼娅', 当前在场: true, 好感度: 62, 信任度: 40, 情欲度: 15 },
      },
    };
    const niaCharOut = renderLocalEjs(charEventText, niaQueueState);
    const niaDirOut = renderLocalEjs(directorText, niaQueueState).trim();

    const brighidFailsafeState = {
      世界: { 作品ID: 'xb2', 章节号: 5, 模式: '主线' },
      控制: { 兽形情欲启用: false },
      剧情状态: {
        待处理事件: {},
        已完成角色事件: { 'XB2-CHAR-BRIGHID-001::aff_60': true },
      },
      角色状态: {
        'XB2-CHAR-BRIGHID-001': { 显示名: '邦蒂', 当前在场: true, 好感度: 88, 信任度: 65, 情欲度: 20 },
      },
    };
    const brighidFailsafeOut = renderLocalEjs(charEventText, brighidFailsafeState);

    const clashState = {
      世界: { 作品ID: 'xb2', 章节号: 2, 模式: '主线' },
      控制: { 兽形情欲启用: false },
      剧情状态: {
        待处理事件: {
          '高潮事件::XB2-CHAR-PYRA-001': '焰',
          '角色事件::XB2-CHAR-NIA-001::aff_60': '尼娅·营火边放松的猫耳',
        },
        已完成角色事件: {},
      },
      角色状态: {
        'XB2-CHAR-PYRA-001': { 显示名: '焰', 当前在场: true, 好感度: 80, 信任度: 70, 情欲度: 100, 即时状态: { 性爱进行中: false } },
        'XB2-CHAR-NIA-001': { 显示名: '尼娅', 当前在场: true, 好感度: 65, 信任度: 50, 情欲度: 20 },
      },
    };
    const clashCharOut = renderLocalEjs(charEventText, clashState).trim();
    const clashDirOut = renderLocalEjs(directorText, clashState);
    const clashUpdateOut = renderLocalEjs(updateRuleText, clashState);

    const niaClimaxC02Out = renderLocalEjs(directorText, {
      世界: { 作品ID: 'xb2', 章节号: 2, 模式: '主线' },
      控制: { 兽形情欲启用: false },
      剧情状态: { 待处理事件: { '高潮事件::XB2-CHAR-NIA-001': '尼娅' } },
      角色状态: {
        'XB2-CHAR-NIA-001': { 显示名: '尼娅', 当前在场: true, 好感度: 75, 信任度: 60, 情欲度: 100, 即时状态: { 性爱进行中: false } },
      },
    });

    const completedDoneState = {
      世界: { 作品ID: 'xb2', 章节号: 4, 模式: '主线' },
      控制: { 兽形情欲启用: false },
      剧情状态: {
        待处理事件: {},
        已完成角色事件: { 'XB2-CHAR-PYRA-001::aff_60': true },
      },
      角色状态: {
        'XB2-CHAR-PYRA-001': { 显示名: '焰', 当前在场: true, 好感度: 72, 信任度: 50, 情欲度: 20 },
      },
    };
    const completedDoneOut = renderLocalEjs(charEventText, completedDoneState).trim();

    const openingSameLocState = {
      世界: { 作品ID: 'xb2', 章节号: 2, 模式: '主线', 地点: { id: '', 显示名: '古拉-托里格镇-商业街-旅店客房' } },
      控制: { 兽形情欲启用: false },
      剧情状态: { 待处理事件: {}, 已完成角色事件: {} },
      角色状态: {
        'XB2-CHAR-MYTHRA-001': {
          显示名: '光',
          当前在场: false,
          好感度: 88,
          情欲度: 0,
          所在地点: '古拉-托里格镇-商业街-旅店客房',
          已知信息: { 开局档案: '共享同一核心的半身，目前仍沉睡在深层意识中' },
        },
        'XB2-CHAR-PYRA-001': {
          显示名: '焰',
          当前在场: true,
          好感度: 68,
          情欲度: 0,
          所在地点: '古拉-托里格镇-商业街-旅店客房',
          已知信息: { 开局档案: '正在身旁同行' },
        },
      },
    };
    const openingSameLocOut = renderLocalEjs(charEventText, openingSameLocState);
    const openingSameLocVarOut = renderLocalEjs(currentVarText, openingSameLocState);

    const explicitFalseSameLocState = {
      世界: { 作品ID: 'xb2', 章节号: 2, 模式: '主线', 地点: { id: '', 显示名: '古拉-托里格镇-商业街-旅店客房' } },
      控制: { 兽形情欲启用: false },
      剧情状态: { 待处理事件: {}, 已完成角色事件: {} },
      角色状态: {
        'XB2-CHAR-PYRA-001': {
          显示名: '焰',
          当前在场: false,
          好感度: 68,
          信任度: 60,
          情欲度: 0,
          所在地点: '古拉-托里格镇-商业街-旅店客房',
          即时状态: { 同行中: true },
          已知信息: { 开局档案: '在隔壁房间整理行李' },
        },
      },
    };
    const explicitFalseVarOut = renderLocalEjs(currentVarText, explicitFalseSameLocState);
    const explicitFalseCharOut = renderLocalEjs(charEventText, explicitFalseSameLocState).trim();

    // Spot-check all 6 newly added works (spoiler/era/consent guards + work-aware era alias disambiguation)
    const fioraC02Out = renderLocalEjs(charEventText, {
      世界: { 作品ID: 'xb1', 章节号: 2, 模式: '主线' },
      控制: { 兽形情欲启用: false },
      剧情状态: { 待处理事件: {}, 已完成角色事件: {} },
      角色状态: { 'XB1-CHAR-FIORA-001': { 显示名: '菲奥伦', 当前在场: true, 好感度: 62, 情欲度: 0 } },
    });
    const mioC04Out = renderLocalEjs(charEventText, {
      世界: { 作品ID: 'xb3', 章节号: 4, 模式: '主线' },
      控制: { 兽形情欲启用: false },
      剧情状态: { 待处理事件: {}, 已完成角色事件: {} },
      角色状态: { 'XB3-CHAR-MIO-001': { 显示名: '弥央', 当前在场: true, 好感度: 65, 情欲度: 10 } },
    });
    const elmaC05Out = renderLocalEjs(charEventText, {
      世界: { 作品ID: 'xbx', 章节号: 5, 模式: '主线' },
      控制: { 兽形情欲启用: false },
      剧情状态: { 待处理事件: {}, 已完成角色事件: {} },
      角色状态: { 'XBX-CHAR-ELMA-001': { 显示名: '艾尔玛', 当前在场: true, 好感度: 65, 情欲度: 10 } },
    });
    const tornaMythraOut = renderLocalEjs(charEventText, {
      世界: { 作品ID: 'torna', 章节号: 3, 模式: '主线' },
      控制: { 兽形情欲启用: false },
      剧情状态: { 待处理事件: {}, 已完成角色事件: {} },
      角色状态: { '光': { 显示名: '光', 当前在场: true, 好感度: 65, 情欲度: 10 } },
    });
    const tornaBrighidOut = renderLocalEjs(directorText, {
      世界: { 作品ID: 'torna', 章节号: 3, 模式: '主线' },
      控制: { 兽形情欲启用: false },
      剧情状态: { 待处理事件: {} },
      角色状态: { '迦具土': { 显示名: '邦蒂', 当前在场: true, 好感度: 80, 情欲度: 100 } },
    });
    const xb3MeliaAliasOut = renderLocalEjs(charEventText, {
      世界: { 作品ID: 'xb3', 章节号: 7, 模式: '主线' },
      控制: { 兽形情欲启用: false },
      剧情状态: { 待处理事件: {}, 已完成角色事件: {} },
      角色状态: { '梅里亚': { 显示名: '梅里亚', 当前在场: true, 好感度: 65, 情欲度: 10 } },
    });
    const xb1MeliaAliasOut = renderLocalEjs(charEventText, {
      世界: { 作品ID: 'xb1', 章节号: 9, 模式: '主线' },
      控制: { 兽形情欲启用: false },
      剧情状态: { 待处理事件: {}, 已完成角色事件: {} },
      角色状态: { '梅里亚': { 显示名: '梅里亚', 当前在场: true, 好感度: 65, 情欲度: 10 } },
    });
    const fcTyreaOut = renderLocalEjs(charEventText, {
      世界: { 作品ID: 'fc', 章节号: 2, 模式: '主线' },
      控制: { 兽形情欲启用: false },
      剧情状态: { 待处理事件: {}, 已完成角色事件: {} },
      角色状态: { 'FC-CHAR-TYREA-001': { 显示名: '泰蕾娅', 当前在场: true, 好感度: 65, 情欲度: 10 } },
    });
    const frNaelClimaxOut = renderLocalEjs(directorText, {
      世界: { 作品ID: 'fr', 章节号: 4, 模式: '主线' },
      控制: { 兽形情欲启用: false },
      剧情状态: { 待处理事件: {} },
      角色状态: { 'FR-CHAR-NAEL-001': { 显示名: '娜艾尔', 当前在场: true, 好感度: 75, 情欲度: 100 } },
    });

    charEventRenderChecks = {
      idleZeroToken: emptyCharEvent === '',
      queuedNiaAff60NoDupAndSpoilerGuard: niaCharOut.includes('营火边放松的猫耳')
        && niaCharOut.includes('绝对禁止暴露')
        && niaCharOut.includes('/剧情状态/待处理事件/角色事件::XB2-CHAR-NIA-001::aff_60')
        && niaDirOut === '',
      failsafeBrighidAff85AfterAff60Done: brighidFailsafeOut.includes('睁开的紫色双瞳')
        && brighidFailsafeOut.includes('/剧情状态/已完成角色事件/XB2-CHAR-BRIGHID-001::aff_85'),
      climaxYieldsAndBespokeProfiles: clashCharOut === ''
        && clashDirOut.includes('焰专属高潮演出')
        && clashUpdateOut.includes('/剧情状态/待处理事件/高潮事件::XB2-CHAR-PYRA-001')
        && !clashUpdateOut.includes('/剧情状态/待处理事件/角色事件::XB2-CHAR-NIA-001::aff_60')
        && niaClimaxC02Out.trim() === '',
      completedMilestoneNeverRepeats: completedDoneOut === '',
      openingSameLocTriggersAndSleepingExcluded: openingSameLocOut.includes('灶火旁停下的手')
        && !openingSameLocOut.includes('被戳破的逞强')
        && openingSameLocVarOut.includes('正在身旁同行')
        && !openingSameLocVarOut.includes('沉睡在深层意识中'),
      explicitFalseSameLocFoldedAndExcluded: explicitFalseVarOut.includes('XB2-CHAR-PYRA-001')
        && explicitFalseVarOut.includes('当前在场: false')
        && !explicitFalseVarOut.includes('整理行李')
        && explicitFalseCharOut === '',
      all6RemainingWorksGuardsAndEraAliases: fioraC02Out.includes('多备的那一份热饭')
        && fioraC02Out.includes('严禁提前剧透机神兵改造')
        && mioC04Out.includes('合上日记本的夜风')
        && mioC04Out.includes('绝对禁止剧透或暗示 M 换体真相')
        && elmaC05Out.includes('下班后的那杯新茶')
        && elmaC05Out.includes('绝对禁止泄露拟形体')
        && tornaMythraOut.includes('差点又端出的烤焦料理')
        && tornaMythraOut.includes('TORNA-CHAR-MYTHRA-001')
        && tornaMythraOut.includes('绝对禁止提及“焰”')
        && tornaBrighidOut.includes('黄金国邦蒂专属高潮演出')
        && tornaBrighidOut.includes('绝对禁止提及五百年后的莫拉格')
        && xb3MeliaAliasOut.includes('寝宫里的旧剑微光')
        && xb3MeliaAliasOut.includes('XB3-CHAR-MELIA-001')
        && xb1MeliaAliasOut.includes('卸下礼仪的片刻')
        && xb1MeliaAliasOut.includes('XB1-CHAR-MELIA-001')
        && fcTyreaOut.includes('磨刃时的那句嫌弃')
        && frNaelClimaxOut.includes('娜艾尔专属高潮演出')
        && frNaelClimaxOut.includes('完全脱离阿尔法附身控制'),
    };
  } catch (err) {
    charEventRenderError = String(err?.message || err);
  }

  const v0120Guards = {
    entry1356Configured: Boolean(
      charEventEntry?.enabled === true
      && charEventEntry?.constant === true
      && charEventEntry?.insertion_order === 1000
      && charEventEntry?.extensions?.role === 1
      && charEventEntry?.extensions?.prevent_recursion === true
      && charEventEntry?.extensions?.exclude_recursion === true
      && charEventText.includes("scope: 'message'")
    ),
    liveHostReaderAndNoCacheAcrossAll6Ejs: fn0009Text.includes('SillyTavern?.getContext?.()')
      && fn0009Text.includes('noCache: true')
      && fn0009Text.includes("scope: 'message'")
      && [formatRuleText, updateRuleText, plotText, worldBehaviorText, monitorText, directorText, charEventText].every(txt => (
        txt.includes('xbwReadStatData')
        && txt.includes("scope: 'message'")
      )),
    preGenManualEditReconcileWired: consoleText.includes('function reconcileLiveHostStatDataInPlace()')
      && consoleText.includes('tavernEvents.GENERATION_AFTER_COMMANDS')
      && consoleText.includes('tavernEvents.GENERATION_STARTED')
      && consoleText.includes('onPreGenReconcile();'),
    completionLedgerWired: zodText.includes('已完成角色事件:')
      && initVarText.includes('已完成角色事件: {}')
      && openingText.includes('已完成角色事件: {},')
      && consoleText.includes("const PENDING_CHAR_EVENT_PREFIX = '角色事件::';")
      && consoleText.includes('const CHARACTER_EVENT_REGISTRY = Object.freeze({')
      && updateRuleText.includes('/剧情状态/已完成角色事件'),
    all25HeroinesAcross7WorksCovered: all25HeroineIds.every(id => (
      consoleRegSlice.includes(`'${id}':`)
      && (id === 'XB2-CHAR-NIA-001' ? !dirProfilesSlice.includes("'XB2-CHAR-NIA-001':") : dirProfilesSlice.includes(`'${id}':`))
      && charEventsSlice.includes(`'${id}':`)
    )),
    tier1MinorsExcludedFromEventLibraries: forbiddenMinorEventIds.every(id => (
      !consoleRegSlice.includes(`'${id}':`)
      && !dirProfilesSlice.includes(`'${id}':`)
      && !charEventsSlice.includes(`'${id}':`)
    )),
    zeroAiClicheInEventScripts: directorClicheHit === '' && charEventClicheHit === '',
    noCharEventRenderError: charEventRenderError === '',
    ...charEventRenderChecks,
  };
  record(
    'ejs.all7WorksExclusiveHeroineEvents',
    Object.values(v0120Guards).every(Boolean),
    charEventRenderError
      ? `renderError=${charEventRenderError}`
      : `${JSON.stringify(v0120Guards)}${directorClicheHit || charEventClicheHit ? ` cliche=${directorClicheHit || charEventClicheHit}` : ''}`,
  );

  // 7o. v0.15.0 Aether Phone Terminal, Cross-Device Sync, Modular Prompt Presets & Core Crystal Gacha guards
  const phoneSyncEntry = byId.get(1357);
  const phoneSyncText = String(phoneSyncEntry?.content || '');
  const phoneScriptMeta = scriptIndex.scripts.find(s => s.contentFile === '04-XBW_Phone.js')?.entry;
  const rareBladeIds = [...phoneText.matchAll(/'(XB2-BLADE-[A-Z]+-001)'/g)].map(m => m[1]);
  const uniqueRareBladeIds = [...new Set(rareBladeIds)];
  const stickerTagMatches = [...phoneText.matchAll(/\{\s*tag:\s*'([^']+)',\s*cat:/g)].map(m => m[1]);
  let phoneEjsIdleZero = false;
  let phoneEjsActiveOk = false;
  let phoneEjsInlineProtoOk = false;
  let phoneEjsError = '';
  try {
    phoneEjsIdleZero = renderLocalEjs(phoneSyncText, {}).trim() === '';
    const renderPhoneEjsWithMeta = (statData, phoneMeta) => {
      const prevST = globalThis.SillyTavern;
      try {
        globalThis.SillyTavern = {
          getContext: () => ({
            chat: [{ is_system: false, swipe_id: 0, variables: [{ stat_data: statData }] }],
            chatMetadata: { xbw_phone_state: phoneMeta },
          }),
        };
        return renderLocalEjs(phoneSyncText, statData);
      } finally {
        if (prevST === undefined) delete globalThis.SillyTavern;
        else globalThis.SillyTavern = prevST;
      }
    };
    const activePhoneOut = renderPhoneEjsWithMeta(
      {
        世界: { 时间点: '0001-01-02 18:30' },
        角色状态: {
          'XB2-BLADE-ZENOBIA-001': { 显示名: '婆娑罗', 当前在场: true, 生死状态: '存活' },
        },
      },
      {
        syncToStoryEnabled: true,
        mainlineInlineEnabled: true,
        contacts: { 尼娅: { id: '尼娅', name: '尼娅' } },
        pendingAwakenings: [{
          id: 'XB2-BLADE-KOSMOS-001', name: 'KOS-MOS Re:', rarity: 'SSR·传说稀有',
          element: '光', weapon: '以太加农炮', sourceLabel: '核心水晶破茧',
          persona: '理性冷静的仿生战斗人形', voice: '精准敬语', greeting: '同调程序确认完毕。',
        }],
        deployedBladeProfiles: {
          'XB2-BLADE-ZENOBIA-001': { name: '婆娑罗', element: '风', weapon: '巨斧', persona: '寻战狂人', voice: '豪爽大笑' },
        },
        pendingStorySync: [
          { id: 's1', kindLabel: '私聊·尼娅', text: '约好今晚在托里格镇旅店汇合', consumed: false },
        ],
      },
    );
    phoneEjsActiveOk = activePhoneOut.includes('KOS-MOS Re:')
      && activePhoneOut.includes('婆娑罗')
      && activePhoneOut.includes('约好今晚在托里格镇旅店汇合')
      && activePhoneOut.includes('以太通讯终端与核心同调');
    phoneEjsInlineProtoOk = activePhoneOut.includes('<xbw_msg')
      && activePhoneOut.includes('<xbw_call')
      && activePhoneOut.includes('YYYY-MM-DD HH:mm');
  } catch (err) {
    phoneEjsError = String(err?.message || err);
  }
  const v0140Guards = {
    phoneScriptRegisteredWithButton: Boolean(
      phoneScriptMeta?.enabled === true
      && phoneScriptMeta?.button?.enabled === true
      && (phoneScriptMeta?.button?.buttons || []).some(b => b?.name === '以太终端' && b?.visible === true)
    ),
    entry1357Configured: Boolean(
      phoneSyncEntry?.enabled === true
      && phoneSyncEntry?.constant === true
      && phoneSyncEntry?.insertion_order === 1001
      && phoneSyncEntry?.extensions?.role === 1
      && phoneSyncEntry?.extensions?.prevent_recursion === true
      && phoneSyncEntry?.extensions?.exclude_recursion === true
    ),
    phoneZeroInnerHtmlAndNoDynamicExec: !/\.innerHTML\s*=|\.outerHTML\s*=|document\.write\s*\(|\beval\s*\(|new\s+Function\s*\(/.test(phoneText),
    phone22RareBladesAnd24Stickers: uniqueRareBladeIds.length >= 22 && stickerTagMatches.length >= 24,
    phoneGachaAndForumAndApiWired: phoneText.includes('function rollSingleResonance(')
      && phoneText.includes('async function deployPullToStoryAndStatusBar(')
      && phoneText.includes('async function callPhoneLlm(')
      && phoneText.includes('function requestPrivateReply(')
      && phoneText.includes('async function requestPrivateReplyForSession(')
      && phoneText.includes('function requestGroupReplies(')
      && phoneText.includes('async function requestGroupRepliesForSession(')
      && phoneText.includes('async function generateForumPosts(')
      && phoneText.includes('function canCharacterUseForum(')
      && phoneText.includes('function parseMessageSegments('),
    phone0140FeixunProtocolWired: phoneText.includes('function parseAiSmsItems(')
      && phoneText.includes('function formatXbwLog(')
      && phoneText.includes('function parseXbwLog(')
      && phoneText.includes('function reconcileMainlineMessages(')
      && phoneText.includes('function hydrateMessageElement(')
      && phoneText.includes('function hydrateMainlineCards(')
      && phoneText.includes('function shouldShowTimeDivider(')
      && phoneText.includes('function recallLastUserTurn(')
      && phoneText.includes('function batchDeleteThreadMessages(')
      && phoneText.includes('function sendOrQueueUserMessages(')
      && phoneText.includes('function triggerPoke(')
      && phoneText.includes('async function triggerPokeForSession(')
      && phoneText.includes('function updateFloatingBallUi(')
      && phoneText.includes('async function fetchCustomModelList(')
      && phoneText.includes('function saveCustomApiProfile(')
      && phoneText.includes('function getViewportMetrics(')
      && phoneText.includes('function syncOverlayViewport(')
      && phoneText.includes('function syncFloatingBallPosition(')
      && phoneText.includes('function inferWorkIdFromProfile(')
      && phoneText.includes('function compilePresetMessages(')
      && phoneText.includes('function stripThinkingAndMeta(')
      && phoneText.includes('function extractOpenAiResponseText(')
      && phoneText.includes('function importPromptPresetJson(')
      && phoneText.includes('async function syncGlobalConfigFromHost(')
      && phoneText.includes('async function pushGlobalConfigToHost(')
      && phoneText.includes('function readHostSillyTavernPreset(')
      && phoneText.includes('function looksLikeThirdPersonPlan(')
      && phoneText.includes('function buildAvatarImageCandidates('),
    phoneUsesXbwCalendarOnly: !phoneText.includes('鸣潮') && !phoneSyncText.includes('鸣潮') && !phoneSyncText.includes('瑝珑'),
    gachaBladeLocksSyncedAcrossAll5: ['XB2-BLADE-ELECTRA-001', 'XB2-BLADE-URSULA-001', 'XB2-BLADE-BOREAS-001'].every(id => (
      consoleText.includes(`'${id}'`)
      && zodText.includes(`'${id}'`)
      && monitorText.includes(`'${id}'`)
      && directorText.includes(`'${id}'`)
      && charEventText.includes(`'${id}'`)
    )),
    consoleBridgeMethodsExposed: consoleText.includes('getAllCharacterProfiles:')
      && consoleText.includes('getCharacterVisual:')
      && consoleText.includes('getActiveWorldbookEntries:'),
    phoneEjsIdleZero,
    phoneEjsActiveOk,
    phoneEjsInlineProtoOk,
    noPhoneEjsError: phoneEjsError === '',
  };
  record(
    'runtime.aetherPhoneAndCoreCrystalGacha',
    Object.values(v0140Guards).every(Boolean),
    phoneEjsError ? `renderError=${phoneEjsError}` : JSON.stringify(v0140Guards),
  );

  // 7p. v0.21.12 9-Guest Roster (1365-1388), 3 Dual-Form Groups, Minor Hard-Lock & Gacha Overhaul
  const bookMetaJson = JSON.parse(fs.readFileSync(path.join(absRoot, 'src', 'worldbook', 'book.meta.json'), 'utf8'));
  const all24GuestUids = Array.from({ length: 24 }, (_, idx) => 1365 + idx);
  const guestEntriesOk = all24GuestUids.every(id => {
    const e = byId.get(id);
    return Boolean(
      e
      && e.enabled === false
      && e.selective === true
      && e.constant === false
      && Array.isArray(e.keys) && e.keys.length > 0
      && Array.isArray(e.secondary_keys) && e.secondary_keys.length > 0
    );
  });
  const defaultStateSlice = phoneText.slice(
    phoneText.indexOf('function defaultApiSettings('),
    phoneText.indexOf('function loadApiSettings('),
  );
  const v0200Guards = {
    bookMetaHas646AndGuestCats: bookMetaJson.entryCount === 646
      && Array.isArray(bookMetaJson.categories)
      && bookMetaJson.categories.includes('guest/char-pro')
      && bookMetaJson.categories.includes('guest/char-lite'),
    guestEntries1365To1388Ready: guestEntriesOk,
    gachaDefaultEnabledTrue: /gachaEnabled:\s*true/.test(defaultStateSlice),
    gachaThreePureCharPools: phoneText.includes("'alrest_blade'")
      && phoneText.includes("'guest_limited'")
      && phoneText.includes("'origin_hero'")
      && phoneText.includes('async function setCompanionPresence(')
      && phoneText.includes('async function switchCharacterFormInPhone(')
      && phoneText.includes("'xbw:form-changed'"),
    openingGuestDebutWired: openingText.includes('GUEST-CHAR-CARTETHYIA-001')
      && openingText.includes('wbProId: 1365')
      && openingText.includes('wbProId: 1366')
      && openingText.includes('wbLiteId: 1367')
      && openingText.includes('wbLiteId: 1368'),
    consoleMultiFormAndChipCleanup: consoleText.includes('GUEST-CHAR-CARTETHYIA-001')
      && consoleText.includes('formSwitchSlot')
      && consoleText.includes('xbw:form-changed')
      && !consoleText.includes('equipCoreChipToCharacter')
      && !consoleText.includes('giftDessertToCharacter')
      && !consoleText.includes('function renderEquippedChipBadges('),
    zodV3MultiFormAndChipFields: zodText.includes('当前形态:')
      && zodText.includes('可用形态:')
      && zodText.includes('已装配晶片:'),
    phoneSync0008Slimmed: !phoneSyncText.includes('核心晶片')
      && !phoneSyncText.includes('equippedChip')
      && !phoneSyncText.includes('已装配晶片')
      && phoneSyncText.includes('核心水晶破茧')
      && phoneSyncText.includes('时空裂缝偶遇')
      && phoneSyncText.includes('私信初识')
      && phoneSyncText.includes('<xbw_msg')
      && phoneSyncText.includes('<xbw_call')
      && phoneSyncText.includes('/持有/_收支账本'),
    rulesMultiFormPreserveAffinity: updateRuleText.includes('双/多形态角色切换规则')
      && updateRuleText.includes('当前形态')
      && plotText.includes('可逆双/多形态'),
  };
  record(
    'v0200.guestDualFormAndGacha3',
    Object.values(v0200Guards).every(Boolean),
    JSON.stringify(v0200Guards),
  );

  // 7q. v0.21.12 All 9 Guests Registration, Self-Hosted cnUrl Policy, Mikoto Minor Lock & Version Sync
  const pkgV21 = JSON.parse(fs.readFileSync(path.join(absRoot, 'package.json'), 'utf8'));
  const cardMetaV21 = JSON.parse(fs.readFileSync(path.join(absRoot, 'src', 'card.meta.json'), 'utf8'));
  const initVar0004Text = fs.readFileSync(path.join(absRoot, 'src', 'worldbook', 'system', '0004_InitVar.md'), 'utf8');
  const mon0005Text = fs.readFileSync(path.join(absRoot, 'src', 'worldbook', 'system', '0005_在场角色动态监视器.md'), 'utf8');
  const dir0006Text = fs.readFileSync(path.join(absRoot, 'src', 'worldbook', 'system', '0006_待处理事件导演.md'), 'utf8');
  const dir0007Text = fs.readFileSync(path.join(absRoot, 'src', 'worldbook', 'system', '0007_角色专属事件导演.md'), 'utf8');
  const pub0009Text = fs.readFileSync(path.join(absRoot, 'src', 'worldbook', 'system', '0009_公共函数.md'), 'utf8');
  const ninePrimaryGuestIds = [
    'GUEST-CHAR-CARTETHYIA-001',
    'GUEST-CHAR-AEMEATH-001',
    'GUEST-CHAR-YESHUNGUANG-001',
    'GUEST-CHAR-YIXUAN-001',
    'GUEST-CHAR-MIYABI-001',
    'GUEST-CHAR-FRIEREN-001',
    'GUEST-CHAR-AMBER-001',
    'GUEST-CHAR-KANZAKI-001',
    'GUEST-CHAR-MIKOTO-001',
  ];
  const threeSecondaryGuestIds = [
    'GUEST-CHAR-FLEURDELYS-001',
    'GUEST-CHAR-AEMEATH-MECHA-001',
    'GUEST-CHAR-YESHUNGUANG-MINGXIN-001',
  ];
  const consoleGuestSlice = consoleText.slice(
    consoleText.indexOf('const GUEST_REGISTRY ='),
    consoleText.indexOf('try { HOST.__XBW_GUEST_REGISTRY__'),
  );
  const phoneGuestSlice = phoneText.slice(
    phoneText.indexOf('const GUEST_GACHA_ASSETS ='),
    phoneText.indexOf('const MULTI_FORM_CANON_FALLBACK ='),
  );
  const v0231Guards = {
    versionSynced0231: targetVer === '0.23.1'
      && manifest.packaging?.artifactBasename === 'XenobladeWorld-v0.23.1'
      && pkgV21.version === '0.23.1'
      && cardMetaV21.dataMeta?.character_version === '0.23.1'
      && openingText.includes("const BUILD = '0.23.1';")
      && consoleText.includes("卡版本: '0.23.1'")
      && zodText.includes("卡版本: z.string().prefault('0.23.1')")
      && phoneText.includes("const BUILD = '0.23.1';")
      && initVar0004Text.includes("卡版本: '0.23.1'")
      && pub0009Text.includes('v0.23.1'),
    allNinePrimaryAndThreeSecondaryInAllScripts: [...ninePrimaryGuestIds, ...threeSecondaryGuestIds].every(
      id => consoleText.includes(id) && openingText.includes(id) && phoneText.includes(id),
    ),
    mikotoMinorHardLockSynced: consoleText.slice(
      consoleText.indexOf('const HARD_DESIRE_LOCKED_CHARACTER_IDS'),
      consoleText.indexOf('const NON_HUMAN_DESIRE_CHARACTER_IDS'),
    ).includes('GUEST-CHAR-MIKOTO-001')
      && zodText.slice(
        zodText.indexOf('const HARD_DESIRE_LOCKED_CHARACTER_IDS'),
        zodText.indexOf('const NON_HUMAN_DESIRE_CHARACTER_IDS'),
      ).includes('GUEST-CHAR-MIKOTO-001')
      && mon0005Text.includes('GUEST-CHAR-MIKOTO-001')
      && dir0006Text.includes('GUEST-CHAR-MIKOTO-001')
      && dir0007Text.includes('GUEST-CHAR-MIKOTO-001')
      && pub0009Text.includes('GUEST-CHAR-MIKOTO-001'),
    zeroExternalImgHostInGuestRegistries: !/img\.ghuaoi\.cc\.cd/i.test(openingText)
      && !/img\.ghuaoi\.cc\.cd/i.test(consoleGuestSlice)
      && !/img\.ghuaoi\.cc\.cd/i.test(phoneGuestSlice),
    openingZeroRangeSlidersAndPhoneZeroCoinEmoji: !/type\s*=\s*['"]range['"]/i.test(openingText)
      && !phoneText.includes(String.fromCodePoint(0x1FA99)),
  };
  record(
    'v0231.nineGuestsMinorLockAndCnUrl',
    Object.values(v0231Guards).every(Boolean),
    JSON.stringify(v0231Guards),
  );

  // 8. Optional dist artifact parity check
  if (checkDist) {
    const distBase = path.join(absRoot, manifest.paths.distDir, manifest.packaging.artifactBasename);
    const distJsonPath = `${distBase}.json`;
    const distPngPath = `${distBase}.png`;
    if (!fs.existsSync(distJsonPath) || !fs.existsSync(distPngPath)) {
      record('dist.artifactsExist', false, `missing ${distJsonPath} or ${distPngPath}`);
    } else {
      const distJson = JSON.parse(fs.readFileSync(distJsonPath, 'utf8'));
      const decodedPng = decodeCardFromPngBuffer(fs.readFileSync(distPngPath));
      const srcVsJson = diffJson(card, distJson, '$', 10);
      const jsonVsPng = diffJson(distJson, decodedPng.card, '$', 10);
      record(
        'dist.sourceJsonPngParity',
        srcVsJson.length === 0 && jsonVsPng.length === 0,
        `srcVsJsonDiffs=${srcVsJson.length}, jsonVsPngDiffs=${jsonVsPng.length}, chunks=${decodedPng.payloadKeywords.join(',')}`,
      );
    }
  }

  const report = {
    passed: errors.length === 0,
    cardVersion: targetVer,
    schemaVersionTarget: targetSchema,
    passedChecks: checks.filter(c => c.ok).length,
    totalChecks: checks.length,
    errors,
    warnings,
    checks,
  };

  if (!report.passed) {
    process.exitCode = 1;
  }
  return report;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log('Usage: node tools/validate.mjs --root <workspace-dir> [--check-dist]');
    process.exit(0);
  }
  const report = validateWorkspace({
    rootDir: args.root,
    checkDist: Boolean(args.checkDist),
  });
  console.log(JSON.stringify(report, null, 2));
}
