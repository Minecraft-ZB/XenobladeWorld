import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function renderLocalEjs(template, statData = {}, contextObj = null) {
  const tokens = template.split(/(<%_[\s\S]*?%>|<%[\s\S]*?%>)/g);
  let code = 'let __out = "";\nconst __append = v => { if (v !== undefined && v !== null) __out += String(v); };\n';
  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (!tok) continue;
    if (tok.startsWith('<%')) {
      const inner = tok.slice(2, -2);
      const isTrim = inner.startsWith('_');
      let body = isTrim ? inner.slice(1) : inner;
      if (body.endsWith('_')) body = body.slice(0, -1);
      if (body.startsWith('=')) {
        code += `__append(${body.slice(1).trim()});\n`;
      } else if (body.startsWith('-')) {
        code += `__append(${body.slice(1).trim()});\n`;
      } else {
        code += `${body}\n`;
      }
      continue;
    }
    let text = tok;
    if (i > 0 && tokens[i - 1]?.endsWith('_%>')) {
      text = text.replace(/^\r?\n/, '');
    }
    if (i + 1 < tokens.length && tokens[i + 1]?.startsWith('<%_')) {
      text = text.replace(/[ \t]+$/, '');
    }
    code += `__append(${JSON.stringify(text)});\n`;
  }
  code += 'return __out;\n';
  const getvar = name => (name === 'stat_data' ? statData : undefined);
  const fn = new Function('stat_data', 'getvar', 'SillyTavern', code);
  const stShim = { getContext: () => contextObj || { chat: [], chatMetadata: {} } };
  const prevST = globalThis.SillyTavern;
  try {
    globalThis.SillyTavern = stShim;
    return fn(statData, getvar, stShim);
  } finally {
    if (prevST === undefined) delete globalThis.SillyTavern;
    else globalThis.SillyTavern = prevST;
  }
}

function createMockDom() {
  const kebabToCamel = str => str.replace(/-([a-z])/g, (_m, c) => c.toUpperCase());
  const camelToKebab = str => str.replace(/[A-Z]/g, m => `-${m.toLowerCase()}`);

  class MockNode {
    constructor(nodeType, nodeName = '') {
      this.nodeType = nodeType;
      this.nodeName = nodeName;
      this.parentNode = null;
      this.childNodes = [];
    }
    get parentElement() {
      return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null;
    }
    get firstChild() { return this.childNodes[0] || null; }
    get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
    get nextSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.childNodes.indexOf(this);
      return idx >= 0 ? (this.parentNode.childNodes[idx + 1] || null) : null;
    }
    get nextElementSibling() {
      let cur = this.nextSibling;
      while (cur && cur.nodeType !== 1) cur = cur.nextSibling;
      return cur || null;
    }
    get previousSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.childNodes.indexOf(this);
      return idx > 0 ? (this.parentNode.childNodes[idx - 1] || null) : null;
    }
    get children() { return this.childNodes.filter(c => c.nodeType === 1); }
    appendChild(node) {
      if (!node) return node;
      if (node.nodeType === 11) {
        const list = [...node.childNodes];
        list.forEach(ch => this.appendChild(ch));
        return node;
      }
      if (node.parentNode) node.parentNode.removeChild(node);
      node.parentNode = this;
      this.childNodes.push(node);
      return node;
    }
    append(...nodes) {
      nodes.forEach(n => {
        if (typeof n === 'string') this.appendChild(new MockText(n));
        else if (n) this.appendChild(n);
      });
    }
    insertBefore(newNode, refNode) {
      if (!refNode) return this.appendChild(newNode);
      if (newNode.nodeType === 11) {
        const list = [...newNode.childNodes];
        list.forEach(ch => this.insertBefore(ch, refNode));
        return newNode;
      }
      if (newNode.parentNode) newNode.parentNode.removeChild(newNode);
      const idx = this.childNodes.indexOf(refNode);
      if (idx < 0) return this.appendChild(newNode);
      newNode.parentNode = this;
      this.childNodes.splice(idx, 0, newNode);
      return newNode;
    }
    removeChild(node) {
      const idx = this.childNodes.indexOf(node);
      if (idx >= 0) {
        this.childNodes.splice(idx, 1);
        node.parentNode = null;
      }
      return node;
    }
    replaceChild(newNode, oldNode) {
      const idx = this.childNodes.indexOf(oldNode);
      if (idx < 0) return oldNode;
      this.insertBefore(newNode, oldNode);
      this.removeChild(oldNode);
      return oldNode;
    }
    replaceChildren(...nodes) {
      [...this.childNodes].forEach(c => this.removeChild(c));
      this.append(...nodes);
    }
    remove() {
      if (this.parentNode) this.parentNode.removeChild(this);
    }
  }

  class MockText extends MockNode {
    constructor(val = '') {
      super(3, '#text');
      this.nodeValue = String(val);
    }
    get textContent() { return this.nodeValue; }
    set textContent(v) { this.nodeValue = String(v ?? ''); }
  }

  class MockFragment extends MockNode {
    constructor() {
      super(11, '#document-fragment');
    }
    get textContent() {
      return this.childNodes.map(c => c.textContent || '').join('');
    }
  }

  class MockElement extends MockNode {
    constructor(tagName) {
      super(1, String(tagName).toUpperCase());
      this.tagName = String(tagName).toUpperCase();
      this.attributes = {};
      this.style = {};
      this.listeners = {};
      this._value = '';
      this._checked = false;
      this._hidden = false;
      const self = this;
      this.classList = {
        _list() {
          return String(self.attributes.class || '').split(/\s+/).filter(Boolean);
        },
        _save(arr) {
          self.attributes.class = [...new Set(arr)].join(' ');
        },
        add(...cls) { this._save([...this._list(), ...cls]); },
        remove(...cls) { const rm = new Set(cls); this._save(this._list().filter(c => !rm.has(c))); },
        contains(c) { return this._list().includes(c); },
        toggle(c, force) {
          const has = this.contains(c);
          const next = force === undefined ? !has : Boolean(force);
          if (next && !has) this.add(c);
          if (!next && has) this.remove(c);
          return next;
        },
      };
      this.dataset = new Proxy({}, {
        get(_t, prop) { return self.attributes[`data-${camelToKebab(String(prop))}`]; },
        set(_t, prop, val) { self.attributes[`data-${camelToKebab(String(prop))}`] = String(val); return true; },
        deleteProperty(_t, prop) { delete self.attributes[`data-${camelToKebab(String(prop))}`]; return true; },
      });
    }
    get id() { return this.attributes.id || ''; }
    set id(v) { this.attributes.id = String(v); }
    get className() { return this.attributes.class || ''; }
    set className(v) { this.attributes.class = String(v ?? ''); }
    get hidden() { return this._hidden; }
    set hidden(v) {
      this._hidden = Boolean(v);
      if (this._hidden) this.attributes.hidden = '';
      else delete this.attributes.hidden;
    }
    get value() { return this._value; }
    set value(v) { this._value = String(v ?? ''); }
    get checked() { return this._checked; }
    set checked(v) { this._checked = Boolean(v); }
    get textContent() {
      return this.childNodes.map(c => c.textContent ?? c.nodeValue ?? '').join('');
    }
    set textContent(v) {
      [...this.childNodes].forEach(c => this.removeChild(c));
      if (v !== '' && v !== undefined && v !== null) {
        this.appendChild(new MockText(String(v)));
      }
    }
    setAttribute(name, val) {
      this.attributes[String(name).toLowerCase()] = String(val ?? '');
      if (name === 'hidden') this._hidden = true;
    }
    getAttribute(name) {
      const k = String(name).toLowerCase();
      return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null;
    }
    removeAttribute(name) {
      const k = String(name).toLowerCase();
      delete this.attributes[k];
      if (k === 'hidden') this._hidden = false;
    }
    hasAttribute(name) {
      return Object.prototype.hasOwnProperty.call(this.attributes, String(name).toLowerCase());
    }
    addEventListener(type, fn) {
      if (!this.listeners[type]) this.listeners[type] = [];
      this.listeners[type].push(fn);
    }
    removeEventListener(type, fn) {
      if (!this.listeners[type]) return;
      this.listeners[type] = this.listeners[type].filter(f => f !== fn);
    }
    dispatchEvent(ev) {
      const eventObj = ev || { type: 'event' };
      eventObj.target = eventObj.target || this;
      eventObj.stopPropagation = eventObj.stopPropagation || (() => {});
      eventObj.preventDefault = eventObj.preventDefault || (() => {});
      (this.listeners[eventObj.type] || []).forEach(fn => fn(eventObj));
      return true;
    }
    click() {
      this.dispatchEvent({ type: 'click', target: this, stopPropagation() {}, preventDefault() {} });
    }
    focus() {
      if (docRef) docRef.activeElement = this;
    }
    blur() {
      if (docRef && docRef.activeElement === this) docRef.activeElement = docRef.body;
      this.dispatchEvent({ type: 'blur', target: this, stopPropagation() {}, preventDefault() {} });
    }
    scrollIntoView() {}
    getBoundingClientRect() { return { left: 920, top: 600, width: 52, height: 52 }; }
    matches(selector) {
      const parts = String(selector).trim().split(/(?=[.#\[])/);
      for (const p of parts) {
        if (!p) continue;
        if (p.startsWith('#')) {
          if (this.id !== p.slice(1)) return false;
        } else if (p.startsWith('.')) {
          if (!this.classList.contains(p.slice(1))) return false;
        } else if (p.startsWith('[')) {
          const m = p.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
          if (!m) return false;
          const attrVal = this.getAttribute(m[1]);
          if (attrVal === null) return false;
          if (m[2] !== undefined && attrVal !== m[2]) return false;
        } else {
          if (this.tagName !== p.toUpperCase()) return false;
        }
      }
      return true;
    }
    closest(selector) {
      let cur = this;
      while (cur && cur.nodeType === 1) {
        if (matchesSelectorGroup(cur, selector)) return cur;
        cur = cur.parentElement;
      }
      return null;
    }
    querySelectorAll(selector) {
      const out = [];
      const walk = node => {
        for (const ch of node.children) {
          if (matchesSelectorGroup(ch, selector)) out.push(ch);
          walk(ch);
        }
      };
      walk(this);
      return out;
    }
    querySelector(selector) {
      return this.querySelectorAll(selector)[0] || null;
    }
  }

  function matchesComplexSelector(el, complexSel) {
    const chain = complexSel.trim().split(/\s+/).filter(Boolean);
    if (!chain.length) return false;
    if (!el.matches(chain[chain.length - 1])) return false;
    let cur = el.parentElement;
    for (let i = chain.length - 2; i >= 0; i -= 1) {
      while (cur && !cur.matches(chain[i])) cur = cur.parentElement;
      if (!cur) return false;
      cur = cur.parentElement;
    }
    return true;
  }

  function matchesSelectorGroup(el, selectorGroup) {
    return String(selectorGroup)
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)
      .some(sel => matchesComplexSelector(el, sel));
  }

  let docRef = null;
  const docEl = new MockElement('html');
  const head = new MockElement('head');
  const body = new MockElement('body');
  docEl.appendChild(head);
  docEl.appendChild(body);
  const docListeners = {};

  const doc = {
    head,
    body,
    activeElement: body,
    documentElement: docEl,
    createElement: tag => new MockElement(tag),
    createElementNS: (_ns, tag) => new MockElement(tag),
    createTextNode: text => new MockText(text),
    createDocumentFragment: () => new MockFragment(),
    createTreeWalker(root, whatToShow) {
      const list = [];
      const visit = node => {
        for (const ch of node.childNodes) {
          if ((whatToShow & 4) && ch.nodeType === 3) list.push(ch);
          visit(ch);
        }
      };
      visit(root);
      let idx = -1;
      return {
        nextNode() {
          idx += 1;
          return idx < list.length ? list[idx] : null;
        },
      };
    },
    getElementById: id => docEl.querySelector(`#${id}`),
    querySelector: sel => docEl.querySelector(sel),
    querySelectorAll: sel => docEl.querySelectorAll(sel),
    addEventListener(type, fn) {
      if (!docListeners[type]) docListeners[type] = [];
      docListeners[type].push(fn);
    },
    removeEventListener(type, fn) {
      if (!docListeners[type]) return;
      docListeners[type] = docListeners[type].filter(f => f !== fn);
    },
    dispatchEvent(ev) {
      const eventObj = ev || { type: 'event' };
      (docListeners[eventObj.type] || []).forEach(fn => fn(eventObj));
      return true;
    },
    _createEl: tag => new MockElement(tag),
    _createText: txt => new MockText(txt),
  };
  docRef = doc;

  return { doc, MockElement, MockText };
}

function createPhoneSandbox({ initialChat = [], initialStatData = {}, initialPhoneMeta = undefined } = {}) {
  const { doc, MockElement, MockText } = createMockDom();
  const storageMap = new Map();
  const eventsMap = new Map();
  const registeredButtons = [];
  const registeredCommands = [];
  const toastrLog = [];
  const llmCalls = [];
  let llmResponder = async ({ user_input, system_prompt }) => {
    if (String(system_prompt).includes('论坛')) {
      return JSON.stringify([
        { author: '莱克斯', title: '托里格镇今天的云海很平静', body: '刚帮商人卸完货，准备去旅店休息啦。' },
        { author: '尼娅', title: '别乱买古拉街边的可疑药水', body: '刚才看到有人拿普通矿石当结晶卖，真是够了。' },
        { author: '寅', title: '诺彭商会折扣情报！', body: '今天糖果打八折哦，欢迎光临寅的工坊！' },
      ]);
    }
    return '<sms>收到啦！刚才在看海面，差点没看终端。[sticker:光-微笑]</sms><sms>晚上七点在旅店门口集合怎么样？</sms>';
  };

  const statData = JSON.parse(JSON.stringify({
    世界: { 大版本: 'XB2', 当前章节: 2, 地点: '古拉·托里格镇', 时间点: '0001-01-02 18:30', ...(initialStatData.世界 || {}) },
    玩家: { 姓名: '雷克斯', ...(initialStatData.玩家 || {}) },
    角色状态: {
      主角: {
        当前在场: true,
        持有物: {
          普通核心水晶: 5,
          稀有核心水晶: 2,
          史诗核心水晶: 1,
          勇气增幅器: 3,
          真意增幅器: 3,
          慈悲增幅器: 3,
          正义增幅器: 3,
        },
        ...(initialStatData.角色状态?.主角 || {}),
      },
      尼娅: { 显示名: '尼娅', 所属作品: 'XB2', 身份: '同盟剑士', 当前在场: false, 生死状态: '存活', 关系阶段: '战友' },
      梅勒芙: { 显示名: '梅勒芙', 所属作品: 'XB2', 身份: '斯佩比亚特别执政官', 当前在场: true, 生死状态: '存活' },
      修尔克: { 显示名: '修尔克', 所属作品: 'XB1', 身份: '蒙纳多持有者', 当前在场: true, 生死状态: '存活' },
      诺亚: { 显示名: '诺亚', 所属作品: 'XB3', 身份: '送行者', 当前在场: true, 生死状态: '存活' },
      ...(initialStatData.角色状态 || {}),
    },
  }));

  const chatMetadata = {};
  if (initialPhoneMeta !== undefined) chatMetadata.xbw_phone_state = initialPhoneMeta;

  const ctx = {
    chatId: 'test-chat-v0140',
    characterId: 0,
    chat: initialChat,
    chatMetadata,
    saveMetadataDebounced: () => {},
    saveMetadata: async () => {},
    generateQuietPrompt: async opts => {
      llmCalls.push({ kind: 'generateQuietPrompt', opts });
      return llmResponder(opts);
    },
    generateRaw: async opts => {
      llmCalls.push({ kind: 'generateRaw', opts });
      return llmResponder(opts);
    },
    SlashCommand: { fromProps: p => p },
    SlashCommandParser: { addCommandObject: cmd => registeredCommands.push(cmd) },
  };

  const tavern_events = {
    CHAT_CHANGED: 'chat_changed',
    MESSAGE_RECEIVED: 'message_received',
    GENERATION_ENDED: 'generation_ended',
    MESSAGE_SWIPED: 'message_swiped',
    MESSAGE_UPDATED: 'message_updated',
    MESSAGE_EDITED: 'message_edited',
    MESSAGE_DELETED: 'message_deleted',
  };

  const tavernHelperObj = {
    generateRaw: async opts => {
      const msgs = Array.isArray(opts?.ordered_prompts) ? opts.ordered_prompts : [];
      const sys = msgs.filter(m => m.role === 'system').map(m => m.content).join('\n');
      const usr = msgs.filter(m => m.role !== 'system').map(m => m.content).join('\n');
      const normalized = { ...opts, system_prompt: sys, user_input: usr };
      llmCalls.push({ kind: 'generateRaw', opts: normalized });
      return llmResponder(normalized);
    },
    generate: async opts => {
      const sys = (opts?.injects || []).map(i => i.content).join('\n');
      const normalized = { ...opts, system_prompt: sys, user_input: String(opts?.user_input || '') };
      llmCalls.push({ kind: 'generate', opts: normalized });
      return llmResponder(normalized);
    },
  };

  const windowObj = {
    document: doc,
    innerWidth: 1280,
    innerHeight: 800,
    localStorage: {
      getItem: k => (storageMap.has(k) ? storageMap.get(k) : null),
      setItem: (k, v) => storageMap.set(k, String(v)),
      removeItem: k => storageMap.delete(k),
    },
    SillyTavern: { getContext: () => ctx },
    TavernHelper: tavernHelperObj,
    tavern_events,
    toastr: {
      info: (msg, title) => toastrLog.push({ level: 'info', msg, title }),
      warning: (msg, title) => toastrLog.push({ level: 'warn', msg, title }),
      error: (msg, title) => toastrLog.push({ level: 'error', msg, title }),
    },
    __XBW_CONSOLE__: {
      getLiveStatData: () => statData,
      patchStatData: mutator => mutator(statData),
      commitMvuChanges: async mutator => { mutator(statData); return true; },
      getAllCharacterProfiles: () => [
        { id: '尼娅', name: '尼娅', identity: '古拉少女剑士', faction: '主角一行', workId: 'xb2', avatarUrl: 'https://example.com/nia.png' },
        { id: '梅勒芙', name: '梅勒芙', identity: '斯佩比亚执政官', faction: '斯佩比亚帝国', workId: 'xb2' },
        { id: '修尔克', name: '修尔克', identity: '9号殖民地机械师', faction: '巨神界同盟', workId: 'xb1' },
        { id: '诺亚', name: '诺亚', identity: '科维斯送行者', faction: '衔尾蛇', workId: 'xb3' },
      ],
      getCharacterVisual: () => null,
      getActiveWorldbookEntries: async () => [{ comment: '古拉世界观', content: '托里格镇位于巨神兽古拉背上。' }],
    },
    setTimeout,
    clearTimeout,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  windowObj.window = windowObj;
  windowObj.parent = windowObj;

  const sandbox = {
    window: windowObj,
    document: doc,
    globalThis: windowObj,
    NodeFilter: { SHOW_TEXT: 4 },
    console,
    Math,
    Date,
    Set,
    Map,
    JSON,
    Number,
    String,
    Array,
    Object,
    RegExp,
    Error,
    Promise,
    URL,
    URLSearchParams,
    encodeURIComponent,
    decodeURIComponent,
    setTimeout,
    clearTimeout,
    TavernHelper: tavernHelperObj,
    tavern_events,
    appendInexistentScriptButtons: btns => registeredButtons.push(...btns),
    eventOn: (evt, fn) => {
      if (!eventsMap.has(evt)) eventsMap.set(evt, []);
      eventsMap.get(evt).push(fn);
      return { stop: () => {} };
    },
    getButtonEvent: name => `btn:${name}`,
    getVariables: () => ({ stat_data: statData }),
    replaceVariables: () => {},
    fetch: async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: '<sms>Custom API ok</sms>' } }] }) }),
  };
  sandbox.window.tavern_events = tavern_events;

  const phoneCode = fs.readFileSync(path.join(ROOT, 'src', 'scripts', '04-XBW_Phone.js'), 'utf8');
  vm.runInNewContext(phoneCode, sandbox, { filename: '04-XBW_Phone.js' });

  return {
    phone: windowObj.__XBW_PHONE__,
    doc,
    MockElement,
    MockText,
    ctx,
    statData,
    storageMap,
    registeredButtons,
    registeredCommands,
    eventsMap,
    llmCalls,
    toastrLog,
    setLlmResponder: fn => { llmResponder = fn; },
    emitEvent: evt => (eventsMap.get(evt) || []).forEach(fn => fn()),
  };
}

async function runTests() {
  const results = [];
  const check = async (name, fn) => {
    await fn();
    results.push(name);
    console.log(`PASS: ${name}`);
  };

  const phoneSrc = fs.readFileSync(path.join(ROOT, 'src', 'scripts', '04-XBW_Phone.js'), 'utf8');
  const sync0008Src = fs.readFileSync(path.join(ROOT, 'src', 'worldbook', 'system', '0008_mvu_plot小手机与抽卡同步.md'), 'utf8');

  // 1. Security & build guardrails
  await check('security.zeroInnerHtmlAndBuild0140', () => {
    assert.equal(/\.innerHTML\s*=|\.outerHTML\s*=|document\.write\s*\(|\beval\s*\(|new\s+Function\s*\(/.test(phoneSrc), false);
    const sb = createPhoneSandbox();
    assert.equal(sb.phone.build, '0.14.0');
    assert.equal(sb.registeredButtons.some(b => b.name === '以太终端'), true);
    assert.equal(sb.registeredCommands.some(c => c.name === 'xbw-phone' && c.aliases.includes('xbw-gacha')), true);
    assert.equal(sb.phone.sanitizeAssetUrl('javascript:alert(1)'), '');
    assert.equal(sb.phone.sanitizeAssetUrl('https://cdn.example.com/a.png'), 'https://cdn.example.com/a.png');
    assert.equal(sb.phone.sanitizeApiBaseUrl('javascript:alert(1)'), '');
    assert.equal(sb.phone.sanitizeApiBaseUrl('https://api.openai.com/v1/'), 'https://api.openai.com/v1');
    sb.phone.saveApiSettings({ customApiKey: 'sk-secret-999' });
    assert.equal(sb.phone.getApiSettings().customApiKey, '[REDACTED]');
    assert.equal(JSON.stringify(sb.ctx.chatMetadata).includes('sk-secret-999'), false);
    sb.phone.destroy();
  });

  // 2. Core Gacha & Forum Partition (v0.13.0 compatibility)
  await check('core.gachaResonanceAndForumPartition', async () => {
    const sb = createPhoneSandbox();
    assert.ok(sb.phone.getRareBladePool().length >= 22);
    assert.ok(sb.phone.getBuiltinStickers().length >= 24);
    const pull = sb.phone.rollSingleResonance({ crystalType: 'legendary' });
    assert.equal(pull.ok, true);
    assert.ok(pull.result?.name);
    const rarePull = sb.phone.rollSingleResonance({ crystalType: 'rare' });
    assert.equal(rarePull.ok, true);
    const commonPull = sb.phone.rollSingleResonance({ crystalType: 'common', rng: () => 0.99 });
    assert.equal(commonPull.ok, true);
    if (!commonPull.result.isRare) {
      const rel = sb.phone.releaseCommonBlade(commonPull.result.id);
      assert.equal(rel.ok, true);
    }
    const dep = await sb.phone.deployPullToStoryAndStatusBar(pull.result);
    assert.equal(dep.ok, true);
    assert.ok(sb.statData.角色状态[pull.result.id]);
    assert.ok(sb.phone.getState().pendingAwakenings.some(a => a.id === pull.result.id));

    assert.equal(sb.phone.canCharacterUseForum('尼娅').allowed, true);
    assert.equal(sb.phone.canCharacterUseForum('XB2-CHAR-MYTHRA-001').allowed, false);
    assert.equal(sb.phone.canCharacterUseForum('XB2-BLADE-ELECTRA-001').allowed, false);
    assert.equal(sb.phone.canCharacterUseForum('XB2-BLADE-ZENOBIA-001').allowed, true);
    assert.equal(sb.phone.canCharacterUseForum('XB3-CHAR-MELIA-001', { 世界: { 大版本: 'XB3', 当前章节: 2 }, 角色状态: {} }).allowed, false);
    sb.setLlmResponder(async () => JSON.stringify({
      posts: [
        { board: '地区见闻', region: '古拉·托里格镇', author: '诺彭商贩', title: '今日云海平潮', body: '商船准时停靠港口，新鲜水果上架啦！', likes: 8, comments: [] },
        { board: '佣兵团委托', region: '托里格镇', author: '范达姆', title: '清理南门狼兽', body: '需要熟练御刃者协助护卫商队。', likes: 12, comments: [] },
        { board: '异刃茶话', region: '冯斯·麦姆', author: '梅勒芙', title: '帝国巡逻近况', body: '近期各地以太流量平稳。', likes: 15, comments: [] },
      ],
    }));
    const forumRes = await sb.phone.generateForumPosts({ board: '全部' });
    assert.ok(Array.isArray(forumRes) && forumRes.length === 3);
    sb.phone.destroy();
  });

  // 3. Message Segments, Sticker-Only Mode, Photo Cards, Location Cards
  await check('media.segmentsAndRichMediaBuilders', () => {
    const sb = createPhoneSandbox();
    const plain = v => JSON.parse(JSON.stringify(v));
    const s1 = sb.phone.parseMessageSegments('<emoji>[sticker:光-微笑]</emoji>');
    assert.deepEqual(plain(s1), [{ type: 'sticker', tag: '光-微笑' }]);
    assert.equal(sb.phone.isStickerOnlySegments(s1), true);

    const s2 = sb.phone.parseMessageSegments('[表情: 尼娅-翻白眼] 喂喂');
    assert.equal(s2.length, 2);
    assert.equal(s2[0].type, 'sticker');
    assert.equal(sb.phone.isStickerOnlySegments(s2), false);

    const s3 = sb.phone.parseMessageSegments('[照片·托里格镇: 月色下摇曳的港口灯笼]');
    assert.deepEqual(plain(s3), [{ type: 'photo', place: '托里格镇', desc: '月色下摇曳的港口灯笼' }]);

    const s4 = sb.phone.parseMessageSegments('[位置: 首都冯斯·麦姆]');
    assert.deepEqual(plain(s4), [{ type: 'location', place: '首都冯斯·麦姆' }]);
    sb.phone.destroy();
  });

  // 4. Calendar & Time Divider Rules (YYYY-MM-DD HH:mm)
  await check('time.xbwCalendarAndDividerRules', () => {
    const sb = createPhoneSandbox();
    const p1 = sb.phone.parseXbwGameTime('0001-01-31 23:55');
    assert.equal(p1.year, 1);
    assert.equal(p1.month, 1);
    assert.equal(p1.day, 31);
    assert.equal(sb.phone.advanceXbwGameTime('0001-01-31 23:55', 10), '0001-02-01 00:05');

    const p2 = sb.phone.parseXbwGameTime('0001-02-01 00:05');
    const p3 = sb.phone.parseXbwGameTime('0001-02-01 00:06');
    const p4 = sb.phone.parseXbwGameTime('0001-02-01 00:10');
    assert.equal(sb.phone.shouldShowTimeDivider(null, null, p1, 0), true);
    assert.equal(sb.phone.shouldShowTimeDivider(p1, p1, p2, 1), true); // cross-day & >= 3m
    assert.equal(sb.phone.shouldShowTimeDivider(p2, p2, p3, 1), false); // 1 min gap
    assert.equal(sb.phone.shouldShowTimeDivider(p2, p3, p4, 3), true); // >= 5m & >= 3 msgs
    assert.equal(sb.phone.shouldShowTimeDivider(p2, p3, p3, 16), true); // >= 16 msgs
    assert.equal(sb.phone.formatShortGameTime(p1, p2), '昨天 23:55');
    sb.phone.destroy();
  });

  // 5. Multi-bubble <sms> AI Protocol, Quote Lookup, Poke, Group Dice & @mentions
  await check('chat.multiBubbleQuotePokeAndGroupRouting', async () => {
    const sb = createPhoneSandbox();
    sb.phone.addContact('尼娅', { name: '尼娅' });
    sb.phone.addContact('梅勒芙', { name: '梅勒芙' });
    const qRes = sb.phone.sendOrQueueUserMessages('dm:尼娅', ['先到托里格拱门等我', '[表情: 雷克斯-竖拇指]'], { quiet: true });
    assert.equal(qRes.ok, true);
    assert.equal(qRes.queued, true);
    let st = sb.phone.getState();
    assert.equal(st.chats['尼娅'].messages.length, 2);
    assert.equal(st.chats['尼娅'].messages[0].queued, true);
    assert.equal(st.chats['尼娅'].messages[1].seqId, 2);

    sb.setLlmResponder(async () => [
      '<sms>[引用:#1] 知道了，我马上过去。</sms>',
      '<sms><photo place="托里格镇拱门">阳光照在红白相间的旅店屋顶上</photo></sms>',
      '<sms><location>托里格镇拱门</location></sms>',
      '<sms><emoji>[sticker:尼娅-翻白眼]</emoji></sms>',
      '<sms>{{poke}}</sms>',
      '<summary>约定在托里格镇拱门碰头</summary>',
    ].join('\n'));

    const flushed = sb.phone.flushQueuedMessages('dm:尼娅');
    assert.equal(flushed.length, 2);
    const res = await sb.phone.requestPrivateReply('尼娅', { batchHint: '刚才连发了 2 条消息' });
    assert.equal(res.added.length, 5); // 1 poke pill + 4 message bubbles
    assert.equal(res.poked, true);
    st = sb.phone.getState();
    const msgs = st.chats['尼娅'].messages;
    assert.equal(msgs.length, 7);
    assert.equal(msgs[0].queued, undefined);
    assert.equal(msgs[2].type, 'poke');
    assert.equal(msgs[3].replyTo.seqId, 1);
    assert.equal(msgs[4].type, 'photo');
    assert.equal(msgs[4].photo.place, '托里格镇拱门');
    assert.equal(msgs[5].type, 'location');
    assert.equal(msgs[5].location.place, '托里格镇拱门');
    assert.equal(msgs[6].text, '[sticker:尼娅-翻白眼]');

    // Weak-model plain text fallback
    const fallbackParsed = sb.phone.parseAiSmsItems('普通模型不带标签的纯文本回复 [sticker:光-微笑]', msgs);
    assert.equal(fallbackParsed.items.length, 1);
    assert.ok(fallbackParsed.items[0].text.includes('[sticker:光-微笑]'));

    // Double-click Poke
    sb.setLlmResponder(async () => '<sms>{{poke}} 干嘛突然戳我啦！</sms>');
    await sb.phone.triggerPoke('dm:尼娅', '尼娅', '尼娅');
    st = sb.phone.getState();
    assert.ok(st.chats['尼娅'].messages.some(m => m.type === 'poke' && m.text.includes('戳了戳')));

    // Group creation + @mention routing + <sms from> + empty dice nudge
    const stateRef = sb.ctx.chatMetadata.xbw_phone_state;
    stateRef.groups.g1 = { id: 'g1', name: '古拉冒险小队', memberIds: ['尼娅', '梅勒芙'], unread: 0, messages: [] };
    sb.phone.openPhoneToChat('group:g1');
    sb.phone.sendOrQueueUserMessages('group:g1', ['@梅勒芙 帝国军队现在动向如何？'], { quiet: false });
    sb.setLlmResponder(async ({ user_input, system_prompt }) => {
      assert.ok(user_input.includes('梅勒芙'));
      assert.ok(system_prompt.includes('优先让以下成员开口接话：梅勒芙'));
      return '<sms from="梅勒芙">驻防部队目前仍在巡逻，暂无异动。</sms><sms from="尼娅">别忘了买补给品。</sms>';
    });
    const gRes = await sb.phone.requestGroupReplies('g1');
    assert.equal(gRes.added.length, 2);

    // Group empty-input random dice nudge
    sb.setLlmResponder(async ({ user_input, system_prompt }) => {
      assert.ok(user_input.includes('自然挑起或接续话题聊几句'));
      assert.ok(system_prompt.includes('优先让以下成员开口接话'));
      return '<sms from="尼娅">今天风真大呀。</sms>';
    });
    const diceRes = await sb.phone.requestGroupReplies('g1', { isDice: true });
    assert.equal(diceRes.added.length, 1);
    sb.phone.destroy();
  });

  // 6. Recall Re-Edit, Batch Delete & PendingStorySync Cancellation
  await check('chat.recallBatchDeleteAndSyncCleanup', async () => {
    const sb = createPhoneSandbox();
    sb.phone.addContact('尼娅', { name: '尼娅' });
    const syncEntry = sb.phone.queueStorySyncItem('私聊·尼娅', '玩家留言：带核心水晶');
    sb.phone.sendOrQueueUserMessages('dm:尼娅', ['第一句约定今晚见', '第二句记得带核心水晶'], { quiet: true, storySyncId: syncEntry.id });
    let st = sb.phone.getState();
    assert.equal(st.pendingStorySync.length, 1);

    const recalled = sb.phone.recallLastUserTurn('dm:尼娅');
    assert.equal(recalled.ok, true);
    assert.equal(recalled.removed.length, 2);
    assert.equal(recalled.draftText, '第一句约定今晚见\n第二句记得带核心水晶');
    st = sb.phone.getState();
    assert.equal(st.chats['尼娅'].messages.length, 0);
    assert.equal(st.pendingStorySync.length, 0);

    // Batch delete AI message with storySyncId
    sb.setLlmResponder(async () => '<sms>好呀，晚上旅店见！</sms><summary>晚上在托里格旅店碰面</summary>');
    const aiReply = await sb.phone.requestPrivateReply('尼娅');
    assert.equal(aiReply.added.length, 1);
    assert.equal(sb.phone.getState().pendingStorySync.length, 1);
    const { added } = sb.phone.sendOrQueueUserMessages('dm:尼娅', ['补充一句', '好的'], { quiet: true });
    const delRes = sb.phone.batchDeleteThreadMessages('dm:尼娅', [aiReply.added[0].id, added[0].id]);
    assert.equal(delRes.ok, true);
    assert.equal(delRes.removedCount, 2);
    st = sb.phone.getState();
    assert.equal(st.chats['尼娅'].messages.length, 1);
    assert.equal(st.pendingStorySync.length, 0);
    sb.phone.destroy();
  });

  // 7. Theme Toggle, Subview Nav Hiding & Floating Ball UI
  await check('ui.dualThemeSubviewNavAndFloatingBall', () => {
    const sb = createPhoneSandbox();
    sb.phone.addContact('尼娅', { name: '尼娅' });
    sb.phone.savePhonePrefs({ theme: 'light', floatingBallEnabled: true });
    sb.phone.openPhone('messages');

    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    assert.equal(overlay.getAttribute('data-theme'), 'light');
    assert.ok(overlay.querySelector('.xbw-p-nav'));

    // Enter DM subview -> bottom 5-tab bar hidden & rich DOM cards rendered zero-innerHTML
    sb.phone.sendOrQueueUserMessages('dm:尼娅', [
      '<emoji>[sticker:光-微笑]</emoji>',
      '[照片·托里格镇: 海港日落余晖]',
      '[位置: 古拉·托里格拱门]',
    ], { quiet: true });
    sb.phone.openPhoneToChat('dm:尼娅');
    const navInChat = overlay.querySelector('.xbw-p-nav');
    assert.equal(navInChat, null);
    assert.ok(overlay.querySelector('.xbw-p-sticker-card.is-large'));
    assert.ok(overlay.querySelector('.xbw-p-photo-card'));
    assert.ok(overlay.querySelector('.xbw-p-loc-card'));
    assert.ok(overlay.querySelector('.xbw-p-time-pill'));

    // Close phone & show floating ball notification
    sb.phone.closePhone();
    sb.phone.showFloatingBallNotify({ title: '尼娅', body: '今晚来吃烤鱼', chatKey: 'dm:尼娅' });
    const ball = sb.doc.getElementById('xbw-phone-ball');
    assert.ok(ball);
    assert.equal(ball.getAttribute('data-theme'), 'light');
    const notify = ball.querySelector('.xbw-p-ball-notify');
    assert.ok(notify);
    assert.ok(notify.textContent.includes('今晚来吃烤鱼'));
    sb.phone.destroy();
  });

  // 8. Standard <xbw_log> Export & Parse Roundtrip (including KOS-MOS Re: colon edge case)
  await check('log.formatAndParseRoundtripWithKosmosColon', () => {
    const sb = createPhoneSandbox();
    const rawChannels = [
      {
        type: 'dm',
        name: 'KOS-MOS Re:',
        members: [],
        messages: [
          {
            id: 'm1',
            seqId: 1,
            sender: 'user',
            senderName: '雷克斯',
            text: '能量核心数值正常吗？',
            gameTime: '0001-01-02 18:36',
            type: 'text',
          },
          {
            id: 'm2',
            seqId: 2,
            sender: 'XB2-BLADE-KOSMOS-001',
            senderName: 'KOS-MOS Re:',
            text: '以太转换率 99.4%。[表情: 光-抱胸]',
            gameTime: '0001-01-02 18:37',
            type: 'text',
            replyTo: { seqId: 1, senderName: '雷克斯', text: '能量核心数值正常吗？' },
          },
          {
            id: 'm3',
            seqId: 3,
            sender: 'XB2-BLADE-KOSMOS-001',
            senderName: 'KOS-MOS Re:',
            text: '[照片·英维迪亚: 夜间磷光晶簇扫描图]',
            gameTime: '0001-01-02 18:39',
            type: 'photo',
            photo: { place: '英维迪亚', desc: '夜间磷光晶簇扫描图' },
          },
          {
            id: 'm4',
            seqId: 4,
            sender: 'system',
            senderName: '系统',
            text: '雷克斯 戳了戳 KOS-MOS Re:',
            gameTime: '0001-01-02 18:40',
            type: 'poke',
          },
        ],
      },
      {
        type: 'group',
        name: '幽界行动组',
        members: ['雷克斯', '尼娅', '梅勒芙'],
        messages: [
          {
            id: 'g1',
            seqId: 1,
            sender: '尼娅',
            senderName: '尼娅',
            text: '[位置: 首都冯斯·麦姆]',
            gameTime: '0001-01-03 09:15',
            type: 'location',
            location: { place: '首都冯斯·麦姆' },
          },
        ],
      },
    ];

    const exported = sb.phone.formatXbwLog(rawChannels, { playerName: '雷克斯' });
    assert.ok(exported.startsWith('<xbw_log>'));
    assert.ok(exported.includes('[私聊|KOS-MOS Re:]'));
    assert.ok(exported.includes('[群聊|幽界行动组|成员:雷克斯,尼娅,梅勒芙]'));
    assert.ok(exported.includes('KOS-MOS Re: (回复 #1 雷克斯「能量核心数值正常吗？」): 以太转换率 99.4%。[表情: 光-抱胸]'));

    const parsed = sb.phone.parseXbwLog(exported, { playerName: '雷克斯' });
    assert.equal(parsed.channels.length, 2);
    assert.equal(parsed.channels[0].name, 'KOS-MOS Re:');
    assert.equal(parsed.channels[0].messages[1].senderName, 'KOS-MOS Re:');
    assert.equal(parsed.channels[0].messages[1].replyTo.seqId, 1);
    assert.equal(parsed.channels[0].messages[2].type, 'photo');
    assert.equal(parsed.channels[0].messages[2].photo.place, '英维迪亚');
    assert.equal(parsed.channels[0].messages[3].type, 'system');
    assert.equal(parsed.channels[1].type, 'group');
    assert.deepEqual([...parsed.channels[1].members], ['雷克斯', '尼娅', '梅勒芙']);
    assert.equal(parsed.channels[1].messages[0].type, 'location');
    sb.phone.destroy();
  });

  // 9. Mainline Hydration (<xbw_msg>, <xbw_call>, <xbw_log>), Adjacent Merge & Ghost Swipe Reconciliation
  await check('mainline.hydrationAndGhostReconcile', () => {
    const floorMes = [
      '夜色降临托里格镇。',
      '<xbw_call char="梅勒芙" intent="确认城防状况"/>',
      '<xbw_msg from="尼娅" to="玩家" time="0001-01-02 20:10">喂，你在旅店吗？</xbw_msg>',
      '<xbw_msg from="尼娅" to="玩家" time="0001-01-02 20:11">[照片·古拉港: 今晚渔船全都返航啦]</xbw_msg>',
      '<xbw_log>\n[私聊|尼娅]\n[0001-01-02 20:05] 尼娅: 早点睡。\n</xbw_log>',
    ].join('\n');

    const sb = createPhoneSandbox({
      initialChat: [
        { is_user: true, is_system: false, name: '雷克斯', mes: '回到托里格镇休息。' },
        { is_user: false, is_system: false, name: '叙述者', mes: floorMes },
      ],
    });
    sb.phone.addContact('尼娅', { name: '尼娅' });

    // Simulate SillyTavern DOM message element
    const mes = sb.doc._createEl('div');
    mes.className = 'mes';
    mes.setAttribute('mesid', '1');
    const mesText = sb.doc._createEl('div');
    mesText.className = 'mes_text';
    const callEl = sb.doc._createEl('xbw_call');
    callEl.setAttribute('char', '梅勒芙');
    callEl.setAttribute('intent', '确认城防状况');
    const swallowedProse = sb.doc._createText('夜风拂过石阶。');
    callEl.appendChild(swallowedProse); // simulate HTML parser swallowing prose inside unclosed <xbw_call/>

    const m1 = sb.doc._createEl('xbw_msg');
    m1.setAttribute('from', '尼娅');
    m1.setAttribute('to', '玩家');
    m1.setAttribute('time', '0001-01-02 20:10');
    m1.textContent = '喂，你在旅店吗？';
    const m2 = sb.doc._createEl('xbw_msg');
    m2.setAttribute('from', '尼娅');
    m2.setAttribute('to', '玩家');
    m2.setAttribute('time', '0001-01-02 20:11');
    m2.textContent = '[照片·古拉港: 今晚渔船全都返航啦]';
    const logEl = sb.doc._createEl('xbw_log');
    logEl.textContent = '[私聊|尼娅]\n[0001-01-02 20:05] 尼娅: 早点睡。';

    mesText.append(callEl, m1, sb.doc._createText(' '), m2, logEl);
    mes.appendChild(mesText);
    sb.doc.body.appendChild(mes);

    sb.phone.reconcileMainlineMessages();
    sb.phone.hydrateMessageElement(mes, true);

    // <xbw_call> removed AND swallowed prose rescued
    assert.equal(mesText.querySelectorAll('xbw_call').length, 0);
    assert.ok(mesText.textContent.includes('夜风拂过石阶。'));

    // Adjacent <xbw_msg> merged into 1 card + Reply button jumps to phone
    const smsCards = mesText.querySelectorAll('.xbw-inline-sms-card');
    assert.equal(smsCards.length, 1);
    assert.equal(smsCards[0].querySelectorAll('.xbw-inline-sms-bubble').length, 2);
    const jumpBtn = smsCards[0].querySelector('.xbw-inline-sms-jump');
    assert.ok(jumpBtn);
    jumpBtn.click();
    assert.equal(sb.doc.getElementById('xbw-phone-overlay').hidden, false);

    // <xbw_log> collapsed card toggles cleanly
    const logShell = mesText.querySelector('.xbw-log-shell');
    assert.ok(logShell);
    assert.equal(logShell.classList.contains('is-collapsed'), true);
    logShell.querySelector('.xbw-log-header').click();
    assert.equal(logShell.classList.contains('is-collapsed'), false);

    // Phone state received mainline messages
    let st = sb.phone.getState();
    assert.equal(st.chats['尼娅'].messages.filter(m => m.source === 'main').length, 2);

    // Swipe floor 1 -> ghost message purged & replaced
    sb.ctx.chat[1].mes = '<xbw_msg from="尼娅" to="玩家" time="0001-01-02 20:12">改主意了，明早见。</xbw_msg>';
    sb.emitEvent('message_swiped');
    st = sb.phone.getState();
    const mainAfterSwipe = st.chats['尼娅'].messages.filter(m => m.source === 'main');
    assert.equal(mainAfterSwipe.length, 1);
    assert.equal(mainAfterSwipe[0].text, '改主意了，明早见。');

    // Delete floor 1 -> remaining mainline message removed
    sb.ctx.chat.pop();
    sb.emitEvent('message_deleted');
    st = sb.phone.getState();
    assert.equal(st.chats['尼娅'].messages.filter(m => m.source === 'main').length, 0);
    sb.phone.destroy();
  });

  // 10. 0008 Worldbook EJS Idle Zero-Char & Active <xbw_msg> Protocol
  await check('worldbook.0008IdleZeroAndActiveLinkage', () => {
    const emptyOut = renderLocalEjs(sync0008Src, {}, { chat: [], chatMetadata: {} });
    assert.equal(emptyOut.trim(), '');

    const emptyContactsOut = renderLocalEjs(sync0008Src, {}, {
      chat: [],
      chatMetadata: { xbw_phone_state: { syncToStoryEnabled: true, contacts: {}, groups: {}, pendingAwakenings: [], deployedBladeProfiles: {}, pendingStorySync: [] } },
    });
    assert.equal(emptyContactsOut.trim(), '');

    const activeOut = renderLocalEjs(
      sync0008Src,
      { 世界: { 时间点: '0001-01-03 10:00' }, 角色状态: {} },
      {
        chat: [],
        chatMetadata: {
          xbw_phone_state: {
            syncToStoryEnabled: true,
            mainlineInlineEnabled: true,
            contacts: { 尼娅: { id: '尼娅', name: '尼娅' } },
            groups: { g1: { id: 'g1', name: '旅团群' } },
            pendingAwakenings: [],
            deployedBladeProfiles: {},
            pendingStorySync: [],
          },
        },
      },
    );
    assert.ok(activeOut.includes('<xbw_msg'));
    assert.ok(activeOut.includes('<xbw_call'));
    assert.ok(activeOut.includes('0001-01-03 10:00'));
    assert.ok(activeOut.includes('尼娅'));
    assert.ok(activeOut.includes('旅团群'));
    assert.equal(activeOut.includes('鸣潮'), false);

    // Group-only without contacts should NOT start line with leading semicolon
    const groupOnlyOut = renderLocalEjs(
      sync0008Src,
      { 世界: { 时间点: '0001-01-03 10:00' }, 角色状态: {} },
      {
        chat: [],
        chatMetadata: {
          xbw_phone_state: {
            syncToStoryEnabled: true,
            mainlineInlineEnabled: true,
            contacts: {},
            groups: { g1: { id: 'g1', name: '旅团群' } },
          },
        },
      },
    );
    assert.ok(groupOnlyOut.includes('- 群聊频道：旅团群'));
    assert.equal(groupOnlyOut.includes('；群聊频道'), false);
  });

  // 11. Regression: Escaped <xbw_log> Repeated Hydration Idempotency & Edit-Mode Guard
  await check('regression.escapedXbwLogAndEditGuard', () => {
    const sb = createPhoneSandbox();
    const mes = sb.doc._createEl('div');
    mes.className = 'mes';
    mes.setAttribute('mesid', '2');
    const mesText = sb.doc._createEl('div');
    mesText.className = 'mes_text';
    const pEl = sb.doc._createEl('p');
    pEl.appendChild(sb.doc._createText('<xbw_log player="雷克斯">\n[私聊|尼娅]\n[0001-01-03 11:00] 雷克斯: 准备出发了\n[0001-01-03 11:01] 尼娅: 来了！\n</xbw_log>'));
    mesText.appendChild(pEl);
    mes.appendChild(mesText);
    sb.doc.body.appendChild(mes);

    // 3 incremental hydrations + 1 forced re-hydration must keep strictly 1 <xbw_log> and 1 .xbw-log-shell
    sb.phone.hydrateMainlineCards(false);
    sb.phone.hydrateMainlineCards(false);
    sb.phone.hydrateMainlineCards(false);
    sb.phone.hydrateMainlineCards(true);

    assert.equal(mesText.querySelectorAll('xbw_log').length, 1);
    assert.equal(mesText.querySelectorAll('.xbw-log-shell').length, 1);
    assert.ok(mesText.querySelector('.xbw-log-row.is-user'));

    // Edit-mode protection (.edit_textarea or contenteditable="true" must skip hydration)
    const editMes = sb.doc._createEl('div');
    editMes.className = 'mes';
    const editMesText = sb.doc._createEl('div');
    editMesText.className = 'mes_text';
    editMesText.appendChild(sb.doc._createText('<xbw_msg from="尼娅" to="玩家">编辑中内容</xbw_msg>'));
    const editTa = sb.doc._createEl('textarea');
    editTa.className = 'edit_textarea';
    editMes.append(editMesText, editTa);
    sb.doc.body.appendChild(editMes);
    assert.equal(sb.phone.hydrateMessageElement(editMes, false), false);
    assert.equal(editMesText.querySelectorAll('.xbw-inline-sms-card').length, 0);
    sb.phone.destroy();
  });

  // 12. Regression: IME Composing Enter Guard, Toast DOM Focus Preservation & Touch Ball Debounce
  await check('regression.imeComposingToastFocusAndTouchBall', async () => {
    const sb = createPhoneSandbox();
    sb.phone.addContact('尼娅', { name: '尼娅' });
    sb.phone.openPhoneToChat('dm:尼娅');

    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    const ta = overlay.querySelector('textarea.xbw-p-input');
    assert.ok(ta);
    ta.value = 'nihao';

    let imePrevented = false;
    ta.dispatchEvent({
      type: 'keydown',
      key: 'Enter',
      shiftKey: false,
      isComposing: true,
      keyCode: 229,
      preventDefault: () => { imePrevented = true; },
      stopPropagation: () => {},
    });
    assert.equal(imePrevented, false);
    assert.equal(sb.phone.getState().chats['尼娅'].messages.length, 0);

    // Toast AND background MESSAGE_RECEIVED while textarea focused must NOT rebuild/destroy textarea DOM instance
    const activeTa = overlay.querySelector('textarea.xbw-p-input');
    assert.ok(activeTa);
    activeTa.focus();
    activeTa.value = '正在输入的拼音';
    overlay.querySelector('.xbw-p-chat-head .is-accent').click();
    assert.ok(overlay.querySelector('.xbw-p-toast'));
    assert.equal(overlay.querySelector('textarea.xbw-p-input'), activeTa);
    assert.equal(activeTa.value, '正在输入的拼音');

    sb.emitEvent('message_received');
    assert.equal(overlay.querySelector('textarea.xbw-p-input'), activeTa);
    assert.equal(activeTa.value, '正在输入的拼音');

    // Floating ball touchstart + touchend + immediate synthetic mousedown + mouseup only toggles once
    activeTa.blur();
    sb.phone.closePhone();
    assert.equal(overlay.hidden, true);
    const ball = sb.doc.getElementById('xbw-phone-ball');
    assert.ok(ball);
    ball.dispatchEvent({ type: 'touchstart', touches: [{ clientX: 930, clientY: 610 }], stopPropagation() {}, preventDefault() {} });
    sb.doc.dispatchEvent({ type: 'touchend', touches: [], stopPropagation() {}, preventDefault() {} });
    ball.dispatchEvent({ type: 'mousedown', clientX: 930, clientY: 610, stopPropagation() {}, preventDefault() {} });
    sb.doc.dispatchEvent({ type: 'mouseup', clientX: 930, clientY: 610, stopPropagation() {}, preventDefault() {} });
    assert.equal(overlay.hidden, false);
    sb.phone.destroy();
  });

  console.log(`\nALL ${results.length} PHONE & GACHA V0.14.0 TESTS PASSED.`);
}

runTests().catch(err => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
