import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assembleCardFromSource } from './build.mjs';
import { restoreEol, sha256Text } from './lib/png-card.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function compileRegex(patternText) {
  const m = String(patternText || '').match(/^\/([\s\S]*)\/([a-z]*)$/);
  if (m) return new RegExp(m[1], m[2]);
  return new RegExp(String(patternText || ''), 'g');
}

function runRegexPipeline(scripts, inputText, { stage, depth = 0, placement = 2, enableIds = new Set() }) {
  let out = String(inputText ?? '');
  for (const item of scripts) {
    const entry = item.entry || item;
    const isDisabled = entry.disabled === true && !enableIds.has(item.slug || entry.id);
    if (isDisabled) continue;
    if (stage === 'display' && entry.markdownOnly !== true) continue;
    if (stage === 'prompt' && entry.promptOnly !== true) continue;
    if (!Array.isArray(entry.placement) || !entry.placement.includes(placement)) continue;
    if (entry.minDepth !== null && entry.minDepth !== undefined && depth < entry.minDepth) continue;
    if (entry.maxDepth !== null && entry.maxDepth !== undefined && depth > entry.maxDepth) continue;

    const re = compileRegex(entry.findRegex);
    let rep = entry.replaceString ?? '';
    if (item.replaceStringFile) {
      const raw = fs.readFileSync(path.join(ROOT, 'src', 'regex', item.replaceStringFile), 'utf8');
      rep = restoreEol(raw, item.replaceStringEol);
    }
    out = out.replace(re, rep);
  }
  return out;
}

function compileLocalEjs(template) {
  const cleaned = String(template || '').replace(/^(?:@@[^\r\n]*\r?\n)+/, '');
  const tokens = cleaned.split(/(<%_[\s\S]*?%>|<%[\s\S]*?%>)/g);
  let code = 'let __out = "";\nconst __append = v => { if (v !== undefined && v !== null) __out += String(v); };\n';
  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (!tok) continue;
    if (tok.startsWith('<%')) {
      const inner = tok.slice(2, -2);
      const isTrim = inner.startsWith('_');
      let body = isTrim ? inner.slice(1) : inner;
      if (body.endsWith('_')) body = body.slice(0, -1);
      if (body.startsWith('=') || body.startsWith('-')) {
        code += `__append(${body.slice(1).trim()});\n`;
      } else {
        code += `${body}\n`;
      }
      continue;
    }
    let text = tok;
    if (i > 0 && tokens[i - 1]?.endsWith('_%>')) text = text.replace(/^\r?\n/, '');
    if (i + 1 < tokens.length && tokens[i + 1]?.startsWith('<%_')) text = text.replace(/[ \t]+$/, '');
    code += `__append(${JSON.stringify(text)});\n`;
  }
  code += 'return __out;\n';
  return code;
}

function renderLocalEjs(template, statData = {}, contextObj = null) {
  const hasStat = Boolean(statData && typeof statData === 'object' && Object.keys(statData).length > 0);
  const ctx = contextObj || { chat: [], chatMetadata: {} };
  const stShim = { getContext: () => ctx };
  const getvar = name => (name === 'stat_data' && hasStat ? statData : undefined);
  const getMessageVar = (name, opt = {}) => {
    if (name !== 'stat_data') return undefined;
    const id = opt?.withMsg?.id;
    if (typeof id === 'number' && Array.isArray(ctx.chat) && ctx.chat[id]) {
      const msg = ctx.chat[id];
      const sw = Number(msg.swipe_id ?? 0);
      const slot = Array.isArray(msg.variables) ? msg.variables[sw] : msg.variables;
      if (slot?.stat_data) return slot.stat_data;
    }
    return hasStat ? statData : (opt?.defaults ?? undefined);
  };
  const defines = {};
  const commonPath = path.join(ROOT, 'src', 'worldbook', 'system', '0009_公共函数.md');
  if (fs.existsSync(commonPath)) {
    const commonCode = compileLocalEjs(fs.readFileSync(commonPath, 'utf8'));
    const initFn = new Function('stat_data', 'getvar', 'getMessageVar', 'SillyTavern', 'define', commonCode);
    const prevST = globalThis.SillyTavern;
    try {
      globalThis.SillyTavern = stShim;
      initFn({}, getvar, getMessageVar, stShim, (name, fn) => { defines[name] = fn; });
    } finally {
      if (prevST === undefined) delete globalThis.SillyTavern;
      else globalThis.SillyTavern = prevST;
    }
  }
  const helperEntries = Object.entries(defines);
  const fn = new Function(
    'stat_data',
    'getvar',
    'getMessageVar',
    'SillyTavern',
    'define',
    ...helperEntries.map(([k]) => k),
    compileLocalEjs(template),
  );
  const prevST = globalThis.SillyTavern;
  try {
    globalThis.SillyTavern = stShim;
    return fn(statData, getvar, getMessageVar, stShim, (name, fnDef) => { defines[name] = fnDef; }, ...helperEntries.map(([, v]) => v));
  } finally {
    if (prevST === undefined) delete globalThis.SillyTavern;
    else globalThis.SillyTavern = prevST;
  }
}

const results = [];
function check(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
  } catch (err) {
    results.push({ name, ok: false, error: err?.stack || String(err) });
  }
}

const indexPath = path.join(ROOT, 'src', 'regex', 'index.json');
const regexIndex = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
const scripts = regexIndex.scripts || [];
const bySlug = new Map(scripts.map(s => [s.slug, s]));

// 1. index.json format, count, UUIDs, SHA-256 parity & legacy immutability
check('index.schemaCountAndLegacyImmutability', () => {
  assert.equal(regexIndex.schemaVersion, 1);
  assert.equal(regexIndex.count, scripts.length);
  assert.equal(scripts.length, 14);

  const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const seenSlugs = new Set();
  const seenIds = new Set();
  const expectedKeyOrder = [
    'id', 'scriptName', 'findRegex', 'replaceString', 'trimStrings',
    'placement', 'disabled', 'markdownOnly', 'promptOnly', 'runOnEdit',
    'substituteRegex', 'minDepth', 'maxDepth',
  ];

  for (const item of scripts) {
    assert.ok(item.slug && !seenSlugs.has(item.slug), `duplicate/empty slug: ${item.slug}`);
    seenSlugs.add(item.slug);
    assert.deepEqual(item.keyOrder, expectedKeyOrder, `keyOrder mismatch for ${item.slug}`);
    const entry = item.entry;
    assert.ok(uuidRe.test(entry.id), `invalid UUID for ${item.slug}: ${entry.id}`);
    assert.ok(!seenIds.has(entry.id), `duplicate UUID: ${entry.id}`);
    seenIds.add(entry.id);
    assert.ok(Array.isArray(entry.placement) && entry.placement.length > 0, `invalid placement for ${item.slug}`);
    compileRegex(entry.findRegex);

    if (item.replaceStringFile) {
      const htmlPath = path.join(ROOT, 'src', 'regex', item.replaceStringFile);
      assert.ok(fs.existsSync(htmlPath), `missing template file: ${item.replaceStringFile}`);
      assert.equal(item.replaceStringEol, 'lf');
      const raw = fs.readFileSync(htmlPath, 'utf8');
      const restored = restoreEol(raw, item.replaceStringEol);
      assert.equal(sha256Text(restored), item.replaceStringSha256, `SHA-256 mismatch for ${item.replaceStringFile}`);
      assert.equal('replaceString' in entry, false, `entry.replaceString must be omitted when file is used: ${item.slug}`);
    } else {
      assert.equal(item.replaceStringEol, null);
      assert.equal(typeof entry.replaceString, 'string');
      assert.equal(sha256Text(entry.replaceString), item.replaceStringSha256, `inline SHA-256 mismatch for ${item.slug}`);
    }
  }

  // Legacy 00-05 exact hashes & IDs untouched
  const legacySpec = [
    ['00-hide-status', 'b5f2606f-69cc-4a6a-8ebb-bd8a3b7f671f', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
    ['01-status-ui', 'ce6da13c-4e35-4057-8964-3192b7903acc', '44f2bfd5280dfd6c19aab9e34965934f2f978a3bf31d50cd49345f96197f6932'],
    ['02-hide-update', 'aa12731a-97c4-4450-ac2f-0bfe1d6a4f64', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
    ['03-update-loading', 'b9d5f25b-a9d0-41bf-8a69-602d64bbde22', 'db1df4415e499e0b105517d75d3613ec80b13d0b5d93740bf5d7d8f44acbcea2'],
    ['04-update-done', '92d49340-fe5e-4929-871f-43d110e5ec76', 'dcf1c2e28d670f7ce299b585b675ea4abf3fca08f14544996b33f96c26eb670e'],
    ['05-hide-opening', '6c19dca4-9d83-4a03-bf7d-24a350c71001', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
  ];
  legacySpec.forEach(([slug, id, sha], i) => {
    assert.equal(scripts[i].slug, slug);
    assert.equal(scripts[i].entry.id, id);
    assert.equal(scripts[i].replaceStringSha256, sha);
  });
});

// 2. Zero-JS & CSS hygiene audit for 06-12
check('security.zeroJsPureCssAndMobileAudit', () => {
  const newItems = scripts.slice(6);
  const inlineEventRe = /\bon[a-z]{2,}\s*=/i;
  for (const item of newItems) {
    let payload = item.entry.replaceString ?? '';
    if (item.replaceStringFile) {
      const raw = fs.readFileSync(path.join(ROOT, 'src', 'regex', item.replaceStringFile), 'utf8');
      payload = restoreEol(raw, item.replaceStringEol);
      assert.equal(sha256Text(payload), item.replaceStringSha256, `LF SHA-256 mismatch in security audit: ${item.replaceStringFile}`);
      assert.ok(payload.includes('prefers-reduced-motion'), `missing prefers-reduced-motion in ${item.replaceStringFile}`);
      assert.ok(payload.includes('max-width:440px'), `missing 440px mobile breakpoint in ${item.replaceStringFile}`);
      assert.equal(/\n\s*\n/.test(payload), false, `no blank lines inside HTML/CSS template: ${item.replaceStringFile}`);
    }
    assert.equal(/<script\b/i.test(payload), false, `forbidden <script> in ${item.slug}`);
    assert.equal(inlineEventRe.test(payload), false, `forbidden inline on* event in ${item.slug}`);
    assert.equal(/javascript:/i.test(payload), false, `forbidden javascript: URI in ${item.slug}`);
    assert.equal(/\.innerHTML\s*=|\beval\s*\(|new\s+Function\s*\(/i.test(payload), false, `forbidden dynamic exec in ${item.slug}`);
  }

  // Verify 06 & 10 use hidden checkbox + CSS sibling selectors (no static id/for collisions)
  const html06 = fs.readFileSync(path.join(ROOT, 'src', 'regex', '06-aegis-whisper-render.html'), 'utf8');
  assert.ok(html06.includes('type="checkbox"'));
  assert.ok(html06.includes('width:22px;height:22px'));
  assert.ok(html06.includes(':checked + .xbw-whisper-badge'));
  assert.ok(html06.includes(':checked ~ .xbw-whisper-bubble'));
  assert.equal(/\bid=|\bfor=/i.test(html06), false, '06 must not hardcode id/for attributes');

  const html10 = fs.readFileSync(path.join(ROOT, 'src', 'regex', '10-cg-fold-card.html'), 'utf8');
  assert.ok(html10.includes('type="checkbox"'));
  assert.ok(html10.includes(':checked + .xbw-cg-head'));
  assert.ok(html10.includes(':checked ~ .xbw-cg-body'));
  assert.equal(/\bid=|\bfor=/i.test(html10), false, '10 must not hardcode id/for attributes');

  const html13 = fs.readFileSync(path.join(ROOT, 'src', 'regex', '13-quick-options-render.html'), 'utf8');
  assert.ok(html13.includes('type="checkbox"'));
  assert.ok(html13.includes(':checked + .xbw-qopt-pill'));
  assert.ok(html13.includes(':checked ~ .xbw-qopt-body'));
  assert.equal(/\bid=|\bfor=/i.test(html13), false, '13 must not hardcode id/for attributes');
});

// 3. Card assembly verification
check('build.assembleCardIncludesAll14RegexScriptsAnd646WorldbookEntries', () => {
  const card = assembleCardFromSource(path.join(ROOT, 'src'));
  const assembledRegexes = card.data?.extensions?.regex_scripts || [];
  assert.equal(assembledRegexes.length, 14);
  assert.equal(assembledRegexes[6].id, bySlug.get('06-aegis-whisper-render').entry.id);
  assert.ok(assembledRegexes[6].replaceString.includes('xbw-whisper-wrap'));
  assert.equal(assembledRegexes[11].disabled, true);
  assert.equal(assembledRegexes[13].id, bySlug.get('13-quick-options-render').entry.id);
  assert.ok(assembledRegexes[13].replaceString.includes('xbw-qopt-wrap'));

  const entries = card.data?.character_book?.entries || [];
  assert.equal(entries.length, 646);
  const uniqueIds = new Set(entries.map(e => e.id));
  assert.equal(uniqueIds.size, 646, 'worldbook entry IDs must stay globally unique');
  for (const guestId of Array.from({ length: 24 }, (_, i) => 1365 + i)) {
    assert.ok(uniqueIds.has(guestId), `guest entry id=${guestId} must be assembled into card`);
  }
  const qoptEntry = entries.find(e => e.id === 1364);
  assert.ok(qoptEntry, 'entry id=1364 must be assembled into card');
  assert.equal(qoptEntry.comment, '[本体][交互][mvu_plot]快捷行动选项');
  assert.equal(qoptEntry.constant, true);
  assert.equal(qoptEntry.enabled, true);
  assert.equal(qoptEntry.position, 'after_char');
  assert.equal(qoptEntry.extensions?.position, 4);
  assert.equal(qoptEntry.extensions?.depth, 1);
  assert.equal(qoptEntry.insertion_order, 1002);
});

// 4. 06-aegis-whisper-render & alias <monado_vision>
check('pipeline.06AegisWhisperAndMonadoVision', () => {
  const msg = [
    '两人并肩站在古拉山坡上。',
    '<aegis_whisper speaker="焰" mood="温柔">只要你还在这里，火光就不会熄灭。</aegis_whisper>',
    '<monado_vision mood="警觉" speaker=\'修尔克\'>机神兵的袭击将在十秒后到来！</monado_vision>',
    '<aegis_whisper>无属性匿名私语</aegis_whisper>',
  ].join('\n');

  const displayOut = runRegexPipeline(scripts, msg, { stage: 'display', depth: 0 });
  assert.ok(displayOut.includes('data-xbw-whisper="aegis_whisper"'));
  assert.ok(displayOut.includes('data-xbw-whisper="monado_vision"'));
  assert.ok(displayOut.includes('<span class="xbw-whisper-speaker">焰</span>'));
  assert.ok(displayOut.includes('<span class="xbw-whisper-mood">温柔</span>'));
  assert.ok(displayOut.includes('只要你还在这里，火光就不会熄灭。'));
  assert.ok(displayOut.includes('<span class="xbw-whisper-speaker">修尔克</span>'));
  assert.ok(displayOut.includes('<span class="xbw-whisper-mood">警觉</span>'));
  assert.ok(displayOut.includes('机神兵的袭击将在十秒后到来！'));
  assert.ok(displayOut.includes('无属性匿名私语'));
  assert.equal(/<\/?(?:aegis_whisper|monado_vision)\b/i.test(displayOut), false);

  // Prompt stage at depth 0 keeps tags untouched
  const promptDepth0 = runRegexPipeline(scripts, msg, { stage: 'prompt', depth: 0 });
  assert.ok(promptDepth0.includes('<aegis_whisper speaker="焰" mood="温柔">'));
  assert.ok(promptDepth0.includes('<monado_vision'));
});

// 5. 07-hide-past-control-tags (depth=0 kept vs depth>=1 hidden from AI, preserved in display)
check('pipeline.07HidePastControlTagsByDepth', () => {
  const sample = [
    '正文中段叙事内容保留。',
    '<aegis_whisper speaker="尼娅" mood="傲娇">才不是担心你呢。</aegis_whisper>',
    '<monado_vision speaker="修尔克" mood="急迫">快躲开左侧！</monado_vision>',
    '<xbw_bounty_done id="XB2-B03" title="古拉打捞物资护送"/>',
    '<xbw_forum_seed topic="商业街传闻">托里格镇出现稀有核心水晶商人。</xbw_forum_seed>',
    '<xbw_options>\n1. 检查古拉打捞品\n2. 询问尼娅意见\n</xbw_options>',
    '<selection>\n1. 前往商业街查看\n2. 原地扎营\n</selection>',
  ].join('\n');

  const promptD0 = runRegexPipeline(scripts, sample, { stage: 'prompt', depth: 0 });
  assert.ok(promptD0.includes('<xbw_options>'));
  assert.ok(promptD0.includes('<selection>'));
  assert.ok(promptD0.includes('<aegis_whisper'));
  assert.ok(promptD0.includes('<monado_vision'));
  assert.ok(promptD0.includes('<xbw_bounty_done'));
  assert.ok(promptD0.includes('<xbw_forum_seed'));

  for (const d of [1, 2, 7]) {
    const promptPast = runRegexPipeline(scripts, sample, { stage: 'prompt', depth: d });
    assert.ok(promptPast.includes('正文中段叙事内容保留。'));
    assert.equal(promptPast.includes('<xbw_options'), false, `xbw_options leaked at depth=${d}`);
    assert.equal(promptPast.includes('检查古拉打捞品'), false, `xbw_options body leaked at depth=${d}`);
    assert.equal(promptPast.includes('<selection'), false, `selection leaked at depth=${d}`);
    assert.equal(promptPast.includes('前往商业街查看'), false, `selection body leaked at depth=${d}`);
    assert.equal(promptPast.includes('<aegis_whisper'), false, `whisper leaked at depth=${d}`);
    assert.equal(promptPast.includes('<monado_vision'), false, `monado leaked at depth=${d}`);
    assert.equal(promptPast.includes('<xbw_bounty_done'), false, `bounty_done leaked at depth=${d}`);
    assert.equal(promptPast.includes('<xbw_forum_seed'), false, `forum_seed leaked at depth=${d}`);
    assert.equal(promptPast.includes('稀有核心水晶商人'), false, `forum_seed body leaked at depth=${d}`);
  }

  // Player display at depth=1 still renders whisper, bounty ribbon & quick-options capsule
  const displayD1 = runRegexPipeline(scripts, sample, { stage: 'display', depth: 1 });
  assert.ok(displayD1.includes('xbw-whisper-wrap'));
  assert.ok(displayD1.includes('xbw-bounty-ribbon'));
  assert.ok(displayD1.includes('古拉打捞物资护送'));
  assert.ok(displayD1.includes('xbw-qopt-wrap'));
  assert.ok(displayD1.includes('检查古拉打捞品'));
  assert.ok(displayD1.includes('前往商业街查看'));
});

// 6. 08-render-control-tags & 12-hide-forum-seed
check('pipeline.08RenderBountyAnd12HideForumSeed', () => {
  const sample = [
    '委托交付完成。',
    '<xbw_bounty_done id="NOPON-09" title="托里格镇云海物资运送"/>',
    '<xbw_bounty_done title="无编号悬赏" id=\'XB1-B02\'></xbw_bounty_done>',
    '<xbw_forum_seed topic="云海异变">今夜古拉领云海潮汐异常上涨。</xbw_forum_seed>',
  ].join('\n');

  const out = runRegexPipeline(scripts, sample, { stage: 'display', depth: 0 });
  assert.ok(out.includes('诺彭商会 · 委托达成'));
  assert.ok(out.includes('托里格镇云海物资运送'));
  assert.ok(out.includes('NOPON-09'));
  assert.ok(out.includes('无编号悬赏'));
  assert.ok(out.includes('XB1-B02'));
  assert.equal(out.includes('xbw_bounty_done'), false);
  assert.equal(out.includes('xbw_forum_seed'), false);
  assert.equal(out.includes('今夜古拉领云海潮汐异常上涨'), false);
});

// 7. 09-far-floor-opening-cleanup (minDepth: 2)
check('pipeline.09FarFloorOpeningCleanup', () => {
  const firstMes = fs.readFileSync(path.join(ROOT, 'src', 'fields', 'first_mes.html'), 'utf8');

  for (const d of [0, 1]) {
    const out = runRegexPipeline(scripts, firstMes, { stage: 'display', depth: d });
    assert.ok(out.includes('id="xbw-opening-shell"'), `depth=${d} must keep opening shell`);
    assert.ok(out.includes('id="xbw-opening-mount"'), `depth=${d} must keep opening mount`);
    assert.ok(out.includes('class="xbw-status-root"'), `depth=${d} must still render status bar`);
  }

  for (const d of [2, 7]) {
    const out = runRegexPipeline(scripts, firstMes, { stage: 'display', depth: d });
    assert.equal(out.includes('xbw-opening-shell'), false, `depth=${d} must remove opening shell`);
    assert.equal(out.includes('正在加载角色创建界面'), false, `depth=${d} must remove opening mount text`);
    assert.ok(out.includes('class="xbw-status-root"'), `depth=${d} must preserve rendered status bar`);
  }

  const promptOut = runRegexPipeline(scripts, firstMes, { stage: 'prompt', depth: 0 });
  assert.equal(promptOut.includes('xbw-opening-shell'), false);
  assert.equal(promptOut.includes('<StatusPlaceHolderImpl/>'), false);
});

// 8. 10-cg-fold-card
check('pipeline.10CgFoldCard', () => {
  const sample = [
    '<xbw_cg title="星夜营火"><img src="https://pic.91qubaobao.com/i/example.webp" alt="营火"></xbw_cg>',
    '<xbw_cg>无标题场景CG说明文字。</xbw_cg>',
  ].join('\n');

  const out = runRegexPipeline(scripts, sample, { stage: 'display', depth: 0 });
  assert.ok(out.includes('class="xbw-cg-card"'));
  assert.ok(out.includes('星夜营火'));
  assert.ok(out.includes('https://pic.91qubaobao.com/i/example.webp'));
  assert.ok(out.includes('无标题场景CG说明文字。'));
  assert.equal(/<\/?xbw_cg\b/i.test(out), false);
});

// 9. 11-anti-cliche-prose (disabled by default; when enabled maxDepth=6 and zero damage to protected blocks)
check('pipeline.11AntiClicheProseDefaultOffAndSafeWhenEnabled', () => {
  const cleaner = bySlug.get('11-anti-cliche-prose');
  assert.equal(cleaner.entry.disabled, true);
  assert.equal(cleaner.entry.maxDepth, 6);
  assert.equal(cleaner.entry.markdownOnly, true);
  assert.equal(cleaner.entry.promptOnly, true);

  const rawText = [
    '她微不可察地点了点头。话音刚落，空气仿佛凝固，他不由自主地退后半步，指节发白。',
    '空气仿佛凝固，他推了推不存在的眼镜。机械界与巨神界的神明传闻在以太流中回荡。',
    '<aegis_whisper speaker="焰" mood="微不可察">别担心，我会守在这里。</aegis_whisper>',
    '<xbw_bounty_done id="B-01" title="微不可察的线索"/>',
    '<xbw_forum_seed topic="空气仿佛凝固">不易察觉的传闻</xbw_forum_seed>',
    '<selection>1. 不由自主地走向栈桥</selection>',
    '```js',
    'const cliché = "空气仿佛凝固，微不可察地";',
    '```',
    '行内代码 `不由自主地` 必须保留。',
    'mvu变量修改日志：她不由自主地空气仿佛凝固',
    '<mvu变量修改日志>空气仿佛凝固，微不可察地记录</mvu变量修改日志>',
    '<mvu变量上一轮次修改日志>时间仿佛静止，好感度+1</mvu变量上一轮次修改日志>',
    '<update>微不可察地空气仿佛凝固</update>',
    '<UpdateVariable>',
    '<Analysis>unchanged</Analysis>',
    '<JSONPatch>[{"op":"replace","path":"/角色状态/XB2-CHAR-PYRA-001/心里话","value":"空气仿佛凝固，她微不可察地笑了"}]</JSONPatch>',
    '</UpdateVariable>',
    '<StatusPlaceHolderImpl/>',
  ].join('\n');

  // Default disabled: zero modification to prose
  const defaultDisplay = runRegexPipeline(scripts, rawText, { stage: 'display', depth: 0 });
  assert.ok(defaultDisplay.includes('空气仿佛凝固'));
  assert.ok(defaultDisplay.includes('微不可察地'));

  // Enabled at depth 0, 2, 6 (prompt & display): cleans prose, protects everything sensitive
  const enableIds = new Set(['11-anti-cliche-prose']);
  for (const d of [0, 2, 6]) {
    const promptCleaned = runRegexPipeline(scripts, rawText, { stage: 'prompt', depth: d, enableIds });
    assert.ok(promptCleaned.includes('她点了点头。话音刚落，他退后半步。'), `prompt prose not cleaned at d=${d}`);
    assert.ok(promptCleaned.includes('机械界与巨神界的神明传闻在以太流中回荡。'), `Xenoblade lore damaged at d=${d}`);
    assert.equal(promptCleaned.includes('她微不可察地'), false);
    assert.equal(promptCleaned.includes('他推了推不存在的眼镜'), false);
    // Protected blocks preserved verbatim:
    assert.ok(promptCleaned.includes('const cliché = "空气仿佛凝固，微不可察地";'), `code block damaged at d=${d}`);
    assert.ok(promptCleaned.includes('行内代码 `不由自主地` 必须保留。'), `inline code damaged at d=${d}`);
    assert.ok(promptCleaned.includes('mvu变量修改日志：她不由自主地空气仿佛凝固'), `mvu log line damaged at d=${d}`);
    assert.ok(promptCleaned.includes('<mvu变量修改日志>空气仿佛凝固，微不可察地记录</mvu变量修改日志>'), `mvu xml log damaged at d=${d}`);
    assert.ok(promptCleaned.includes('<mvu变量上一轮次修改日志>时间仿佛静止，好感度+1</mvu变量上一轮次修改日志>'), `mvu prev log damaged at d=${d}`);

    // Test 11 directly in isolation on raw text with <UpdateVariable>, <update>, <StatusPlaceHolderImpl/>, XML tags
    const directOut = runRegexPipeline([cleaner], rawText, { stage: 'prompt', depth: d, enableIds });
    assert.ok(directOut.includes('<UpdateVariable>\n<Analysis>unchanged</Analysis>\n<JSONPatch>[{"op":"replace","path":"/角色状态/XB2-CHAR-PYRA-001/心里话","value":"空气仿佛凝固，她微不可察地笑了"}]</JSONPatch>\n</UpdateVariable>'));
    assert.ok(directOut.includes('<update>微不可察地空气仿佛凝固</update>'));
    assert.ok(directOut.includes('<StatusPlaceHolderImpl/>'));
    assert.ok(directOut.includes('<xbw_bounty_done id="B-01" title="微不可察的线索"/>'));
    assert.ok(directOut.includes('<xbw_forum_seed topic="空气仿佛凝固">不易察觉的传闻</xbw_forum_seed>'));
    assert.ok(directOut.includes('<selection>1. 不由自主地走向栈桥</selection>'));
    assert.ok(directOut.includes('<aegis_whisper speaker="焰" mood="微不可察">'));

    // Display mode with 11 enabled: rendered <details class="thinking-description"> from 04-update-done stays 100% intact
    const displayCleaned = runRegexPipeline(scripts, rawText, { stage: 'display', depth: d, enableIds });
    assert.ok(displayCleaned.includes('她点了点头。话音刚落，他退后半步。'));
    assert.ok(displayCleaned.includes('"value":"空气仿佛凝固，她微不可察地笑了"'));
    assert.ok(displayCleaned.includes('class="xbw-status-root"'));
    assert.ok(displayCleaned.includes('title="微不可察的线索"') || displayCleaned.includes('微不可察的线索'));
  }

  // Depth 7 (> maxDepth 6): 11 must NOT run
  const promptD7 = runRegexPipeline(scripts, rawText, { stage: 'prompt', depth: 7, enableIds });
  assert.ok(promptD7.includes('她微不可察地点了点头。'));

  // ReDoS regression guard: unclosed tags with many quoted attributes must complete in linear time (<50ms)
  const unclosedQuotes100 = `<div ${'"a"'.repeat(100)} no_close 空气仿佛凝固。`;
  const streaming18Attrs = `<div ${Array.from({ length: 18 }, (_, i) => `data-p${i}="${i}"`).join(' ')} data-tail="18" 空气仿佛凝固。`;
  const redosStart = Date.now();
  const outUnclosed = runRegexPipeline([cleaner], unclosedQuotes100, { stage: 'display', depth: 0, enableIds });
  const outStreaming = runRegexPipeline([cleaner], streaming18Attrs, { stage: 'display', depth: 0, enableIds });
  const redosElapsedMs = Date.now() - redosStart;
  assert.ok(redosElapsedMs < 50, `11-anti-cliche-prose ReDoS regression: took ${redosElapsedMs}ms`);
  assert.ok(outUnclosed.includes('<div "a"'));
  assert.ok(outStreaming.includes('data-p0="0"'));
});

// 10. System worldbook protocol checks (0003 & 0008)
check('worldbook.0003And0008OptionalTagContracts', () => {
  const wb0003 = fs.readFileSync(path.join(ROOT, 'src', 'worldbook', 'system', '0003_核心主持规则.md'), 'utf8');
  const wb0008 = fs.readFileSync(path.join(ROOT, 'src', 'worldbook', 'system', '0008_小手机与抽卡同步.md'), 'utf8');

  const out0003 = renderLocalEjs(wb0003, { 世界: { 作品ID: 'xb2', 章节号: 1, 模式: '主线' }, 剧情状态: { 待处理事件: {} } });
  assert.ok(out0003.includes('<Optional_Story_Tags>'));
  assert.ok(out0003.includes('<aegis_whisper'));
  assert.ok(out0003.includes('<monado_vision'));
  assert.ok(out0003.includes('阶段差异表'));
  assert.ok(out0003.includes('<UpdateVariable>'));
  assert.equal(/在同一轮\s*JSONPatch\s*更新/.test(out0003), false);

  // 0008 must stay strictly 0 output when idle or empty contacts/groups
  assert.equal(renderLocalEjs(wb0008, {}, { chat: [], chatMetadata: {} }).trim(), '');
  assert.equal(
    renderLocalEjs(wb0008, {}, {
      chat: [],
      chatMetadata: { xbw_phone_state: { syncToStoryEnabled: true, contacts: {}, groups: {}, pendingAwakenings: [], deployedBladeProfiles: {}, pendingStorySync: [] } },
    }).trim(),
    '',
  );

  // Active phone renders both existing protocol and new bounty/forum tag contracts
  const active0008 = renderLocalEjs(
    wb0008,
    { 世界: { 时间点: '0001-01-03 10:00' }, 角色状态: {} },
    {
      chat: [],
      chatMetadata: {
        xbw_phone_state: {
          syncToStoryEnabled: true,
          mainlineInlineEnabled: true,
          contacts: { 尼娅: { id: '尼娅', name: '尼娅' } },
          groups: {},
          pendingAwakenings: [],
          deployedBladeProfiles: {},
          pendingStorySync: [],
        },
      },
    },
  );
  assert.ok(active0008.includes('<Terminal_Linkage_Tags>'));
  assert.ok(active0008.includes('<xbw_bounty_done'));
  assert.ok(active0008.includes('<xbw_forum_seed'));
  assert.ok(active0008.includes('<xbw_msg'));
  assert.ok(active0008.includes('<xbw_call'));
  assert.equal(/鸣潮|瑝珑/.test(wb0008), false);
});

// 11. 13-quick-options-render, 0015_快捷行动选项.md & all-14-regex ReDoS <50ms stress benchmark
check('pipeline.13QuickOptions0015AndAllRegexRedos', () => {
  const sysIdx = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'worldbook', 'system', '_index.json'), 'utf8'));
  assert.equal(sysIdx.count, 16);
  assert.equal(sysIdx.entries.length, 16);
  const item0015 = sysIdx.entries.find(e => e.id === 1364);
  assert.ok(item0015, '0015 missing from system/_index.json');
  const md0015Raw = fs.readFileSync(path.join(ROOT, 'src', 'worldbook', 'system', '0015_快捷行动选项.md'), 'utf8');
  const md0015 = restoreEol(md0015Raw, item0015.contentEol);
  assert.equal(sha256Text(md0015), item0015.contentSha256);
  assert.ok(md0015.includes('<xbw_options>'));
  assert.ok(md0015.includes('</xbw_options>'));

  const sample = [
    '篝火噼啪作响，焰把热汤递了过来。',
    '<xbw_options>',
    '1. 接过热汤道谢，顺势坐在焰身旁',
    '2. 先检查周边警戒结界再休息',
    '3. 询问尼娅今天打捞收获的零件',
    '</xbw_options>',
    '<selection>',
    '1. 兼容旧标签选项一',
    '2. 兼容旧标签选项二',
    '</selection>',
  ].join('\n');

  const displayOut = runRegexPipeline(scripts, sample, { stage: 'display', depth: 0 });
  assert.ok(displayOut.includes('data-xbw-qopt="xbw_options"'));
  assert.ok(displayOut.includes('data-xbw-qopt="selection"'));
  assert.ok(displayOut.includes('快捷行动选项已就绪'));
  assert.ok(displayOut.includes('接过热汤道谢，顺势坐在焰身旁'));
  assert.ok(displayOut.includes('兼容旧标签选项一'));
  assert.equal(/<\/?(?:xbw_options|selection)\b/i.test(displayOut), false);

  // Full ReDoS stress benchmark across all 14 regexes (<50ms each, <50ms total)
  const stressCases = [
    `<div ${'"a"'.repeat(250)} no_close 空气仿佛凝固。`,
    `<xbw_options ${'"a"'.repeat(250)} no_close`,
    `<selection ${"'b'".repeat(250)} no_close`,
    `${'<xbw_options>1. 行动 '.repeat(100)}`,
    `<xbw_options ${Array.from({ length: 100 }, (_, i) => `data-k${i}="${i}"`).join(' ')}>`,
    `<aegis_whisper ${'"x"'.repeat(250)} speaker="焰"`,
  ];
  for (const item of scripts) {
    const re = compileRegex(item.entry.findRegex);
    const t0 = performance.now();
    for (const s of stressCases) {
      s.replace(re, item.entry.replaceString || '$1');
    }
    const elapsedMs = performance.now() - t0;
    assert.ok(elapsedMs < 50, `ReDoS stress limit exceeded on ${item.slug}: ${elapsedMs.toFixed(2)}ms`);
  }
});

const failed = results.filter(r => !r.ok);
console.log(JSON.stringify({
  passed: failed.length === 0,
  total: results.length,
  passedCount: results.length - failed.length,
  failedCount: failed.length,
  results,
}, null, 2));

if (failed.length > 0) {
  process.exitCode = 1;
}
