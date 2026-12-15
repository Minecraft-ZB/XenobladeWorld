import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const CARD_VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8')).cardVersion;

let cachedEjsDefines = null;
const ejsRuntimeBox = {
  ctx: { chat: [], chatMetadata: {} },
  getvar: () => undefined,
  getMessageVar: () => undefined,
};
const ejsStShim = {
  getContext: () => ejsRuntimeBox.ctx,
};

function compileEjsBody(template) {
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
  return code;
}

function renderLocalEjs(template, statData = {}, contextObj = null) {
  const hasStat = Boolean(statData && typeof statData === 'object' && Object.keys(statData).length > 0);
  ejsRuntimeBox.ctx = contextObj || { chat: [], chatMetadata: {} };
  ejsRuntimeBox.getvar = name => (name === 'stat_data' && hasStat ? statData : undefined);
  ejsRuntimeBox.getMessageVar = (name, opt = {}) => {
    if (name !== 'stat_data') return undefined;
    const id = opt?.withMsg?.id;
    const chat = ejsRuntimeBox.ctx?.chat;
    if (typeof id === 'number' && Array.isArray(chat) && chat[id]) {
      const msg = chat[id];
      const sw = Number(msg.swipe_id ?? 0);
      const slot = Array.isArray(msg.variables) ? msg.variables[sw] : msg.variables;
      if (slot?.stat_data) return slot.stat_data;
    }
    return hasStat ? statData : (opt?.defaults ?? undefined);
  };
  if (!cachedEjsDefines) {
    const defines = {};
    const commonPath = path.join(ROOT, 'src', 'worldbook', 'system', '0009_公共函数.md');
    if (fs.existsSync(commonPath)) {
      const commonSrc = fs.readFileSync(commonPath, 'utf8');
      const commonCode = compileEjsBody(commonSrc);
      const defineFn = (name, fn) => { defines[name] = fn; };
      const initFn = new Function('stat_data', 'getvar', 'getMessageVar', 'SillyTavern', 'define', commonCode);
      const prevST = globalThis.SillyTavern;
      try {
        globalThis.SillyTavern = ejsStShim;
        initFn(
          {},
          (...a) => ejsRuntimeBox.getvar(...a),
          (...a) => ejsRuntimeBox.getMessageVar(...a),
          ejsStShim,
          defineFn,
        );
      } finally {
        if (prevST === undefined) delete globalThis.SillyTavern;
        else globalThis.SillyTavern = prevST;
      }
    }
    cachedEjsDefines = defines;
  }
  const helperEntries = Object.entries(cachedEjsDefines);
  const argNames = ['stat_data', 'getvar', 'getMessageVar', 'SillyTavern', 'define', ...helperEntries.map(([k]) => k)];
  const argVals = [
    statData,
    (...a) => ejsRuntimeBox.getvar(...a),
    (...a) => ejsRuntimeBox.getMessageVar(...a),
    ejsStShim,
    (name, fn) => { cachedEjsDefines[name] = fn; },
    ...helperEntries.map(([, v]) => v),
  ];
  const code = compileEjsBody(template);
  const fn = new Function(...argNames, code);
  const prevST = globalThis.SillyTavern;
  try {
    globalThis.SillyTavern = ejsStShim;
    return fn(...argVals);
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
    contains(target) {
      let cur = target;
      while (cur) {
        if (cur === this) return true;
        cur = cur.parentNode;
      }
      return false;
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
      this.style = {
        setProperty(k, v) { this[k] = String(v); },
        removeProperty(k) { delete this[k]; },
      };
      this.listeners = {};
      this._value = '';
      this.placeholder = '';
    this._checked = false;
      this._hidden = false;
      this.scrollTop = 0;
      this.scrollHeight = 1000;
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
        [Symbol.iterator]() { return this._list()[Symbol.iterator](); },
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
    get src() { return this.attributes.src || ''; }
    set src(v) {
      if (v === '' || v === null || v === undefined) delete this.attributes.src;
      else this.attributes.src = String(v);
    }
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
      let stopped = false;
      const origStop = eventObj.stopPropagation;
      eventObj.stopPropagation = () => {
        stopped = true;
        if (typeof origStop === 'function') origStop.call(eventObj);
      };
      eventObj.preventDefault = eventObj.preventDefault || (() => {});
      let cur = this;
      while (cur && !stopped) {
        if (cur.listeners && cur.listeners[eventObj.type]) {
          [...cur.listeners[eventObj.type]].forEach(fn => fn(eventObj));
        }
        cur = ['click', 'input', 'keydown'].includes(eventObj.type) ? cur.parentNode : null;
      }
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

function createPhoneSandbox({
  initialChat = [],
  initialStatData = {},
  initialPhoneMeta = undefined,
  viewport = null,
  profiles = null,
  getModelList = null,
  customFetch = null,
  initialStorage = null,
  sharedExtensionSettings = null,
  sharedGlobalVars = null,
  hostPresetManager = null,
  mutationObserverCtor = null,
  setupDom = null,
  enableMediaCache = false,
} = {}) {
  const { doc, MockElement, MockText } = createMockDom();
  if (typeof setupDom === 'function') setupDom(doc);
  const storageMap = new Map(initialStorage ? Object.entries(initialStorage) : []);
  const extSettings = sharedExtensionSettings || {};
  const globalVars = sharedGlobalVars || {};
  let saveSettingsCalls = 0;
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
    持有: {
      金钱: 1500,
      硬通货: { 诺彭金币: 5, 以太结晶: 12, 起源碎片: 10 },
      装备: {},
      背包: {},
      素材: {},
      资产: {},
      _收支账本: [],
      ...(initialStatData.持有 || {}),
    },
    角色状态: {
      主角: {
        当前在场: true,
        持有物: {},
        ...(initialStatData.角色状态?.主角 || {}),
      },
      尼娅: { 显示名: '尼娅', 所属作品: 'XB2', 身份: '同盟剑士', 当前在场: false, 生死状态: '存活', _关系阶段: '友好', 金钱: 420, 硬通货: { 诺彭金币: 3, 以太结晶: 4, 起源碎片: 2 } },
      梅勒芙: { 显示名: '梅勒芙', 所属作品: 'XB2', 身份: '斯佩比亚特别执政官', 当前在场: true, 生死状态: '存活', 金钱: 880, 硬通货: { 诺彭金币: 6, 以太结晶: 2, 起源碎片: 1 } },
      修尔克: { 显示名: '修尔克', 所属作品: 'XB1', 身份: '蒙纳多持有者', 当前在场: true, 生死状态: '存活', 金钱: 600, 硬通货: { 诺彭金币: 1, 以太结晶: 8, 起源碎片: 0 } },
      诺亚: { 显示名: '诺亚', 所属作品: 'XB3', 身份: '送行者', 当前在场: true, 生死状态: '存活', 金钱: 350, 硬通货: { 诺彭金币: 2, 以太结晶: 5, 起源碎片: 1 } },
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
    extensionSettings: extSettings,
    saveSettingsDebounced: () => { saveSettingsCalls += 1; },
    saveMetadataDebounced: () => {},
    ...(hostPresetManager ? { getPresetManager: () => hostPresetManager } : {}),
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
    GENERATION_STARTED: 'generation_started',
    GENERATION_ENDED: 'generation_ended',
    GENERATION_STOPPED: 'generation_stopped',
    MESSAGE_SWIPED: 'message_swiped',
    MESSAGE_UPDATED: 'message_updated',
    MESSAGE_EDITED: 'message_edited',
    MESSAGE_DELETED: 'message_deleted',
  };

  const injectedPromptsMap = new Map();
  const injectHistory = [];
  const uninjectHistory = [];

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
    injectPrompts: async (prompts = [], opts = {}) => {
      const list = Array.isArray(prompts) ? prompts : [];
      injectHistory.push({ prompts: list, opts });
      list.forEach(p => {
        if (p?.id) injectedPromptsMap.set(p.id, p);
      });
    },
    uninjectPrompts: async (ids = []) => {
      const list = Array.isArray(ids) ? ids : [];
      uninjectHistory.push(list);
      list.forEach(id => injectedPromptsMap.delete(id));
    },
    ...(typeof getModelList === 'function' ? { getModelList } : {}),
  };

  const vpListeners = new Map();
  const winListeners = new Map();
  const dispatchedWinEvents = [];
  let activeSelectionText = '';
  let activeContextOverride = null;
  const trackedTimeouts = [];
  const wrappedSetTimeout = (fn, ms = 0, ...args) => {
    const rec = { fn, ms: Number(ms) || 0, args, cleared: false, fired: false, realId: null };
    const id = setTimeout(() => {
      rec.fired = true;
      if (!rec.cleared && typeof fn === 'function') fn(...args);
    }, ms);
    id?.unref?.();
    rec.realId = id;
    trackedTimeouts.push(rec);
    return rec;
  };
  const wrappedClearTimeout = rec => {
    if (rec && typeof rec === 'object' && 'realId' in rec) {
      rec.cleared = true;
      clearTimeout(rec.realId);
    } else {
      clearTimeout(rec);
    }
  };
  const mediaCacheLog = [];
  const mediaCacheObj = {
    getSyncUrl: raw => {
      const s = String(raw || '').trim();
      if (!s) return '';
      mediaCacheLog.push(s);
      if (s.includes('pic.91qubaobao.com')) return `blob:https://xbw.cache/${encodeURIComponent(s.split('/').pop() || 'av')}`;
      return '';
    },
    evict: () => {},
  };
  const visualViewportObj = viewport?.visualViewport ? {
    width: viewport.visualViewport.width,
    height: viewport.visualViewport.height,
    offsetLeft: viewport.visualViewport.offsetLeft ?? 0,
    offsetTop: viewport.visualViewport.offsetTop ?? 0,
    addEventListener: (t, fn) => {
      if (!vpListeners.has(t)) vpListeners.set(t, []);
      vpListeners.get(t).push(fn);
    },
    removeEventListener: (t, fn) => {
      const arr = vpListeners.get(t);
      if (arr) vpListeners.set(t, arr.filter(x => x !== fn));
    },
    _emit: t => (vpListeners.get(t) || []).forEach(fn => fn()),
  } : null;

  const windowObj = {
    document: doc,
    innerWidth: viewport?.innerWidth ?? 1280,
    innerHeight: viewport?.innerHeight ?? 800,
    visualViewport: visualViewportObj,
    matchMedia: q => ({ matches: Boolean(viewport?.coarse && q.includes('coarse')) }),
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
      getCurrencyUnit: () => '信用点',
      getCharacterWallet: (roleId, st = statData) => {
        const s = st || statData;
        if (!roleId || roleId === '__player__' || roleId === 'user') {
          const hc = s?.持有?.硬通货 || {};
          return {
            信用点: Math.max(0, Math.round(Number(s?.持有?.金钱 ?? 1500))),
            诺彭金币: Math.max(0, Math.round(Number(hc.诺彭金币 ?? 0))),
            以太结晶: Math.max(0, Math.round(Number(hc.以太结晶 ?? 0))),
            起源碎片: Math.max(0, Math.round(Number(hc.起源碎片 ?? 10))),
          };
        }
        const rec = s?.角色状态?.[roleId];
        const hc = rec?.硬通货 || {};
        return {
          信用点: Math.max(0, Math.round(Number(rec?.金钱 ?? 0))),
          诺彭金币: Math.max(0, Math.round(Number(hc.诺彭金币 ?? 0))),
          以太结晶: Math.max(0, Math.round(Number(hc.以太结晶 ?? 0))),
          起源碎片: Math.max(0, Math.round(Number(hc.起源碎片 ?? 0))),
        };
      },
      getCharacterCurrency: (roleId, currencyId = '信用点', st = statData) => {
        const cur = /诺彭/.test(String(currencyId)) ? '诺彭金币' : (/以太/.test(String(currencyId)) ? '以太结晶' : (/起源|碎片/.test(String(currencyId)) ? '起源碎片' : '信用点'));
        return windowObj.__XBW_CONSOLE__.getCharacterWallet(roleId, st)[cur] ?? 0;
      },
      getCharacterMoney: (roleId, st = statData) => windowObj.__XBW_CONSOLE__.getCharacterCurrency(roleId, '信用点', st),
      adjustCharacterCurrency: async ({ roleId = '__player__', currencyId = '信用点', delta = 0, summary = '', gameTime = '', allowClamp = false } = {}) => {
        const curId = /诺彭/.test(String(currencyId)) ? '诺彭金币' : (/以太/.test(String(currencyId)) ? '以太结晶' : (/起源|碎片/.test(String(currencyId)) ? '起源碎片' : '信用点'));
        const amt = Math.round(Number(delta) || 0);
        statData.持有 ??= { 金钱: 1500, 硬通货: { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 10 }, 装备: {}, 背包: {}, 素材: {}, 资产: {}, _收支账本: [] };
        statData.持有.硬通货 ??= { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 10 };
        if (roleId === '__player__') {
          const cur = windowObj.__XBW_CONSOLE__.getCharacterCurrency('__player__', curId, statData);
          if (cur + amt < 0 && !allowClamp) return { ok: false, reason: `${curId}余额不足（当前仅剩 ${cur} ${curId}）`, balance: cur, unit: curId, currencyId: curId };
          const next = Math.max(0, cur + amt);
          if (curId === '信用点') statData.持有.金钱 = next;
          else statData.持有.硬通货[curId] = next;
          if (summary) {
            statData.持有._收支账本 = [...(statData.持有._收支账本 || []), `[${gameTime || '近期'}] ${summary} (${amt > 0 ? `+${amt}` : amt} ${curId})｜终端已结算`].slice(-10);
          }
          return { ok: true, balance: next, unit: curId, currencyId: curId };
        }
        const rec = statData.角色状态?.[roleId];
        if (!rec) return { ok: true, balance: Math.max(0, amt), unit: curId, currencyId: curId, unrecordedNpc: true };
        rec.硬通货 ??= { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 0 };
        const cur = windowObj.__XBW_CONSOLE__.getCharacterCurrency(roleId, curId, statData);
        if (cur + amt < 0 && !allowClamp) return { ok: false, reason: `对方${curId}余额不足（当前 ${cur} ${curId}）`, balance: cur, unit: curId, currencyId: curId };
        const next = Math.max(0, cur + amt);
        if (curId === '信用点') rec.金钱 = next;
        else rec.硬通货[curId] = next;
        if (summary) {
          statData.持有._收支账本 = [...(statData.持有._收支账本 || []), `[${gameTime || '近期'}] ${summary}｜终端已结算`].slice(-10);
        }
        return { ok: true, balance: next, unit: curId, currencyId: curId };
      },
      adjustCharacterMoney: async opts => windowObj.__XBW_CONSOLE__.adjustCharacterCurrency({ ...(opts || {}), currencyId: '信用点' }),
      transferCurrencyBetweenCharacters: async ({ fromId = '__player__', toId = '', currencyId = '信用点', amount = 0, note = '', gameTime = '', fromName = '', toName = '', allowFromClamp = false } = {}) => {
        const curId = /诺彭/.test(String(currencyId)) ? '诺彭金币' : (/以太/.test(String(currencyId)) ? '以太结晶' : (/起源|碎片/.test(String(currencyId)) ? '起源碎片' : '信用点'));
        const cleanAmt = Math.round(Number(amount) || 0);
        if (cleanAmt <= 0) return { ok: false, reason: '转账金额必须大于 0' };
        statData.持有 ??= { 金钱: 1500, 硬通货: { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 10 }, 装备: {}, 背包: {}, 素材: {}, 资产: {}, _收支账本: [] };
        statData.持有.硬通货 ??= { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 10 };
        const srcCur = windowObj.__XBW_CONSOLE__.getCharacterCurrency(fromId, curId, statData);
        if (srcCur < cleanAmt && !allowFromClamp) return { ok: false, reason: `${curId}余额不足（当前 ${srcCur} ${curId}）` };
        const nextSrc = Math.max(0, srcCur - cleanAmt);
        const setBal = (id, val) => {
          if (id === '__player__') {
            if (curId === '信用点') statData.持有.金钱 = val;
            else statData.持有.硬通货[curId] = val;
          } else if (statData.角色状态?.[id]) {
            statData.角色状态[id].硬通货 ??= { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 0 };
            if (curId === '信用点') statData.角色状态[id].金钱 = val;
            else statData.角色状态[id].硬通货[curId] = val;
          }
        };
        setBal(fromId, nextSrc);
        const dstCur = windowObj.__XBW_CONSOLE__.getCharacterCurrency(toId, curId, statData);
        const nextDst = dstCur + cleanAmt;
        setBal(toId, nextDst);
        const line = `[${gameTime || '近期'}] ${fromId === '__player__' ? `向 ${toName || toId} 转账 -${cleanAmt}` : `收到 ${fromName || fromId} 转账 +${cleanAmt}`} ${curId}${note ? `（备注：${note}）` : ''}｜终端已结算`;
        statData.持有._收支账本 = [...(statData.持有._收支账本 || []), line].slice(-10);
        return { ok: true, amount: cleanAmt, unit: curId, currencyId: curId, fromBalance: nextSrc, toBalance: nextDst, ledgerLine: line };
      },
      transferMoneyBetweenCharacters: async opts => windowObj.__XBW_CONSOLE__.transferCurrencyBetweenCharacters({ ...(opts || {}), currencyId: '信用点' }),
      patchStatData: mutator => mutator(statData),
      commitMvuChanges: async mutator => { const ok = mutator({ stat_data: statData }); return { changed: Boolean(ok) }; },
      getActiveContext: () => activeContextOverride || {
        workId: String(statData?.世界?.大版本 || 'XB2').toLowerCase(),
        workName: String(statData?.世界?.大版本 || '异度神剑2'),
        chapterId: Number(statData?.世界?.当前章节 || 2),
        chapterTitle: `第${Number(statData?.世界?.当前章节 || 2)}章`,
        location: String(statData?.世界?.地点 || '古拉·托里格镇'),
        timeText: String(statData?.世界?.时间点 || '0001-01-02 18:30'),
        inSceneNames: Object.values(statData?.角色状态 || {}).filter(r => r?.当前在场 === true && r?.显示名).map(r => r.显示名),
      },
      adjustPlayerCurrency: async (delta, reason = '') => (
        windowObj.__XBW_CONSOLE__.adjustCharacterCurrency({ roleId: '__player__', currencyId: '信用点', delta, summary: reason })
      ),
      adjustPlayerInventoryItem: async (itemName, delta, meta = {}) => {
        const cleanName = String(itemName || '').trim();
        const d = Math.trunc(Number(delta) || 0);
        statData.持有 ??= { 金钱: 1500, 硬通货: { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 10 }, 装备: {}, 背包: {}, 素材: {}, 资产: {}, _收支账本: [] };
        statData.持有.背包 ??= {};
        const cur = Number(statData.持有.背包[cleanName]?.数量 || 0);
        const next = Math.max(0, cur + d);
        if (next <= 0) delete statData.持有.背包[cleanName];
        else {
          statData.持有.背包[cleanName] = {
            显示名: cleanName,
            数量: next,
            品质: meta.品质 || '稀有',
            类型: meta.类型 || '道具',
            描述: meta.描述 || '',
            来源: meta.来源 || '',
          };
        }
        return { ok: true, name: cleanName, quantity: next, delta: d };
      },
      getAllCharacterProfiles: () => profiles || [
        { id: '尼娅', name: '尼娅', identity: '古拉少女剑士', faction: '主角一行', workId: 'xb2', avatarUrl: 'https://example.com/nia.png' },
        { id: '梅勒芙', name: '梅勒芙', identity: '斯佩比亚执政官', faction: '斯佩比亚帝国', workId: 'xb2' },
        { id: '修尔克', name: '修尔克', identity: '9号殖民地机械师', faction: '巨神界同盟', workId: 'xb1' },
        { id: '诺亚', name: '诺亚', identity: '科维斯送行者', faction: '衔尾蛇', workId: 'xb3' },
      ],
      getCharacterVisual: () => null,
      getActiveWorldbookEntries: async () => [{ comment: '古拉世界观', content: '托里格镇位于巨神兽古拉背上。' }],
    },
    ...(enableMediaCache ? { __XBW_MEDIA_CACHE__: mediaCacheObj } : {}),
    CustomEvent: class MockCustomEvent {
      constructor(type, init = {}) {
        this.type = type;
        this.detail = init?.detail;
      }
    },
    getSelection: () => ({ toString: () => activeSelectionText }),
    dispatchEvent: ev => {
      dispatchedWinEvents.push(ev);
      const arr = winListeners.get(ev?.type) || [];
      arr.forEach(fn => fn(ev));
      return true;
    },
    setTimeout: wrappedSetTimeout,
    clearTimeout: wrappedClearTimeout,
    addEventListener: (t, fn) => {
      if (!winListeners.has(t)) winListeners.set(t, []);
      winListeners.get(t).push(fn);
    },
    removeEventListener: (t, fn) => {
      const arr = winListeners.get(t);
      if (arr) winListeners.set(t, arr.filter(x => x !== fn));
    },
    _emitWin: t => (winListeners.get(t) || []).forEach(fn => fn()),
  };
  windowObj.window = windowObj;
  windowObj.parent = windowObj;
  windowObj.top = windowObj;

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
    CustomEvent: windowObj.CustomEvent,
    setTimeout: wrappedSetTimeout,
    clearTimeout: wrappedClearTimeout,
    TavernHelper: tavernHelperObj,
    injectPrompts: tavernHelperObj.injectPrompts,
    uninjectPrompts: tavernHelperObj.uninjectPrompts,
    tavern_events,
    appendInexistentScriptButtons: btns => registeredButtons.push(...btns),
    eventOn: (evt, fn) => {
      if (!eventsMap.has(evt)) eventsMap.set(evt, []);
      eventsMap.get(evt).push(fn);
      return { stop: () => {} };
    },
    getButtonEvent: name => `btn:${name}`,
    getVariables: opts => (opts?.type === 'global' ? globalVars : { stat_data: statData }),
    insertOrAssignVariables: async (patch, opts) => {
      if (opts?.type === 'global' && patch && typeof patch === 'object') {
        Object.assign(globalVars, patch);
      }
      return true;
    },
    replaceVariables: () => {},
    fetch: customFetch || (async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: '<sms>Custom API ok</sms>' } }] }) })),
  };
  sandbox.window.tavern_events = tavern_events;
  if (typeof getModelList === 'function') sandbox.getModelList = getModelList;
  if (typeof mutationObserverCtor === 'function') {
    sandbox.MutationObserver = mutationObserverCtor;
    sandbox.window.MutationObserver = mutationObserverCtor;
  }

  const phoneCode = fs.readFileSync(path.join(ROOT, 'src', 'scripts', '04-XBW_Phone.js'), 'utf8');
  vm.runInNewContext(phoneCode, sandbox, { filename: '04-XBW_Phone.js' });

  return {
    phone: windowObj.__XBW_PHONE__,
    win: windowObj,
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
    injectedPromptsMap,
    injectHistory,
    uninjectHistory,
    dispatchedWinEvents,
    mediaCacheLog,
    trackedTimeouts,
    setSelectionText: txt => { activeSelectionText = String(txt || ''); },
    setActiveContext: c => { activeContextOverride = c; },
    triggerTimeoutByMinMs: minMs => {
      trackedTimeouts.forEach(rec => {
        if (!rec.cleared && !rec.fired && rec.ms >= minMs) {
          rec.fired = true;
          clearTimeout(rec.realId);
          rec.fn?.(...rec.args);
        }
      });
    },
    setLlmResponder: fn => { llmResponder = fn; },
    emitEvent: (evt, ...args) => (eventsMap.get(evt) || []).forEach(fn => fn(...args)),
  };
}

// Model the stable chat, metadata and message identities returned by SillyTavern.
function mockTavernWithMessage(chatId, mvuBox) {
  const context = { chatId, chat: [{ is_user: false, mes: '', swipe_id: 0, variables: [{}] }], chatMetadata: {} };
  if (mvuBox) {
    const slots = context.chat[0].variables;
    slots[0] = { stat_data: mvuBox.stat_data };
    Object.defineProperty(mvuBox, 'stat_data', {
      get: () => slots[0].stat_data,
      set: next => { slots[0].stat_data = next; },
    });
  }
  return { getContext: () => context };
}

function pendingSignal() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}

async function runTests() {
  const results = [];
  const check = async (name, fn) => {
    await fn();
    results.push(name);
    console.log(`PASS: ${name}`);
  };

  const phoneSrc = fs.readFileSync(path.join(ROOT, 'src', 'scripts', '04-XBW_Phone.js'), 'utf8');
  const sync0008Src = fs.readFileSync(path.join(ROOT, 'src', 'worldbook', 'system', '0008_小手机与抽卡同步.md'), 'utf8');

  // 1. Security & build guardrails + v0.20.3 Centralized GACHA_CONFIG / Zero Legacy Gacha Residue
  await check('security.zeroInnerHtmlAndBuild0231GachaConfig', () => {
    assert.equal(/\.innerHTML\s*=|\.outerHTML\s*=|document\.write\s*\(|\beval\s*\(|new\s+Function\s*\(/.test(phoneSrc), false);
    const sb = createPhoneSandbox();
    assert.equal(sb.phone.build, '0.23.1');
    const cfg = sb.phone.GACHA_CONFIG;
    assert.ok(cfg && Object.isFrozen(cfg), 'GACHA_CONFIG must be exported and Object.freeze()');
    assert.deepEqual({ ...cfg }, {
      currency: '起源碎片',
      singleShardCost: 1,
      tenShardCost: 10,
      baseCharRate: 0.12,
      hardPity: 20,
      failCreditReward: 200,
      dupSrCreditReward: 1200,
      dupSsrCreditReward: 2000,
      wishHitChance: 0.55,
    });
    // Zero legacy crystal/booster/starlight/chip/dessert/commonBlade/shop symbols exported or present in active code
    for (const removedApi of [
      'WORK_NATIVE_POOL_CONFIG', 'CREDIT_CRYSTAL_SHOP', 'STARLIGHT_SHOP_CATALOG',
      'getLiveCrystalStocks', 'computeDynamicLuck', 'computeBatchPullCost', 'computeBatchShardCost',
      'exchangeCreditsForCrystal', 'getAvailableBagItemsForCultivation', 'equipCoreChipForCharacter',
      'giftDessertForCharacter', 'claimGachaMilestone', 'claimAllGachaMilestones',
      'releaseCommonBlade', 'releaseAllCommonBlades', 'redeemStarlightItem',
    ]) {
      assert.equal(sb.phone[removedApi], undefined, `Legacy API ${removedApi} must be removed in v0.20.3`);
    }
    assert.equal(
      /CRYSTAL_TYPES|IDEA_BOOSTERS|STARLIGHT_SHOP_CATALOG|CREDIT_CRYSTAL_SHOP|WORK_NATIVE_POOL_CONFIG|EPIC_WORK_EQUIPMENT_CATALOG|WORK_ADVENTURE_TOKENS|CORE_CHIP_REWARD_CATALOG|POUCH_GIFT_REWARD_CATALOG|COMMON_BLADE_|equipCoreChipForCharacter|giftDessertForCharacter|releaseCommonBlade|redeemStarlightItem|exchangeCreditsForCrystal/.test(phoneSrc),
      false,
      '04-XBW_Phone.js must contain zero legacy gacha constants/functions',
    );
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

  // 2. Core Gacha (Binary Shards -> Character or Credits) & Forum Partition
  await check('core.gachaResonanceAndForumPartition', async () => {
    const sb = createPhoneSandbox();
    sb.phone.setGachaEnabled(true);
    assert.equal(sb.phone.getRareBladePool().length, 22);
    assert.ok(sb.phone.getBuiltinStickers().length >= 24);
    const creditsStart = sb.statData.持有.金钱;
    const pull = sb.phone.rollSingleResonance({ poolMode: 'alrest_blade', rng: () => 0.01 });
    assert.equal(pull.ok, true);
    assert.equal(pull.result?.isRare, true);
    assert.ok(pull.result?.name);

    const missPull = sb.phone.rollSingleResonance({ poolMode: 'alrest_blade', rng: () => 0.99 });
    assert.equal(missPull.ok, true);
    assert.equal(missPull.result?.isCreditReward, true);
    assert.equal(missPull.creditReward, 200);
    await Promise.all([pull.mvuPromise, missPull.mvuPromise]);
    // 10 starter 起源碎片 - (1 + 1) = 8 left in both phone & MVU; miss awards +200 credits and 0 bag items!
    assert.equal(sb.phone.getLiveOriginShards(), 8);
    assert.equal(sb.statData.持有.硬通货.起源碎片, 8);
    assert.equal(sb.statData.持有.金钱, creditsStart + 200);
    assert.deepEqual(sb.statData.持有.背包, {}, 'Failed gacha pull must NEVER write any items to 持有.背包');
    assert.equal(sb.phone.getState().gacha.pityCount, 1);
    const singleLedgerLines = (sb.statData.持有._收支账本 || []).filter(line => line.includes('单抽同调'));
    assert.ok(singleLedgerLines.length >= 2);
    assert.equal(singleLedgerLines.every(line => line.includes('阿尔斯特22异刃') && !line.includes('alrest_blade')), true, 'Single-pull ledger summary must record Chinese pool title instead of English pool ID');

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

    const recalled = await sb.phone.recallLastUserTurn('dm:尼娅');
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
    const delRes = await sb.phone.batchDeleteThreadMessages('dm:尼娅', [aiReply.added[0].id, added[0].id]);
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

  // 13. Regression v0.14.1: Contacts Work Tag (no empty `[]`) & Work Filtering
  await check('regression.contactsWorkLabelNoEmptyBrackets', () => {
    const sb = createPhoneSandbox({
      profiles: [
        { id: 'XB2-CHAR-PYRA-001', name: '焰', identity: '天之圣杯' }, // intentionally missing .work & .workId like real Console v0.14.0
        { id: 'XB1-CHAR-SHULK-001', name: '修尔克', identity: '9号殖民地机械师' },
        { id: 'TORNA-CHAR-LORA-001', name: '劳拉', identity: '佣兵御刃者' },
        { id: 'CUSTOM-001', name: '神秘旅人', identity: '过客' },
      ],
    });
    sb.phone.openPhone('contacts');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    const names = overlay.querySelectorAll('.xbw-p-item-name').map(n => n.textContent);
    assert.ok(names.includes('焰 · 异度2'), `expected '焰 · 异度2', got: ${names.join(', ')}`);
    assert.ok(names.includes('修尔克 · 异度1'));
    assert.ok(names.includes('劳拉 · 黄金之国'));
    assert.ok(names.includes('神秘旅人'));
    assert.equal(names.some(n => n.includes('[]')), false);

    // Filter by xb1
    const workSel = overlay.querySelector('select');
    assert.ok(workSel);
    workSel.value = 'xb1';
    workSel.dispatchEvent({ type: 'change' });
    const filtered = overlay.querySelectorAll('.xbw-p-item-name').map(n => n.textContent);
    assert.deepEqual(filtered, ['修尔克 · 异度1']);
    sb.phone.destroy();
  });

  // 14. Regression v0.14.1: Custom API Field Order (Key before Model), Model List Fetch & Multi-Profile CRUD
  await check('regression.customApiFieldOrderFetchAndProfiles', async () => {
    let fetchCalledUrl = '';
    const sb = createPhoneSandbox({
      customFetch: async url => {
        fetchCalledUrl = String(url);
        return {
          ok: true,
          json: async () => ({ data: [{ id: 'deepseek-chat' }, { id: 'gemini-2.5-flash' }, { id: 'gpt-4o-mini' }] }),
        };
      },
    });
    sb.phone.saveApiSettings({ mode: 'custom_api', customApiUrl: 'https://api.example.com/v1', customApiKey: 'sk-secret-123' });
    sb.phone.openPhone('settings');

    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    const inputs = overlay.querySelectorAll('input');
    const keyIdx = inputs.findIndex(i => i.placeholder.includes('API Key'));
    const modIdx = inputs.findIndex(i => i.placeholder.includes('模型名'));
    assert.ok(keyIdx >= 0 && modIdx >= 0, 'both API Key and Model Name inputs must render');
    assert.ok(keyIdx < modIdx, `API Key input (${keyIdx}) must appear BEFORE Model Name input (${modIdx})`);

    // Direct fetch /models fallback
    const fetched = await sb.phone.fetchCustomModelList({ apiUrl: 'https://api.example.com/v1', apiKey: 'sk-secret-123' });
    assert.equal(fetchCalledUrl, 'https://api.example.com/v1/models');
    assert.deepEqual([...fetched.models], ['deepseek-chat', 'gemini-2.5-flash', 'gpt-4o-mini']);

    // Multi-profile save / switch / update / delete + API key redaction
    const p1 = sb.phone.saveCustomApiProfile({
      name: 'DeepSeek 日常',
      source: 'openai',
      apiUrl: 'https://api.deepseek.com/v1',
      apiKey: 'sk-ds-secret',
      model: 'deepseek-chat',
      modelList: ['deepseek-chat', 'deepseek-reasoner'],
    });
    const p2 = sb.phone.saveCustomApiProfile({
      name: 'Gemini 极速',
      source: 'openrouter',
      apiUrl: 'https://openrouter.ai/api/v1',
      apiKey: 'sk-or-secret',
      model: 'gemini-2.5-flash',
    });
    assert.equal(p1.apiKey, '[REDACTED]');
    assert.equal(p2.apiKey, '[REDACTED]');
    let redacted = sb.phone.getApiSettings();
    assert.equal(redacted.customProfiles.length, 2);
    assert.equal(redacted.customApiKey, '[REDACTED]');
    assert.ok(redacted.customProfiles.every(p => p.apiKey === '[REDACTED]'));

    // Switch back to p1 and verify settings restored
    sb.phone.applyCustomApiProfile(p1.id);
    redacted = sb.phone.getApiSettings();
    assert.equal(redacted.activeCustomProfileId, p1.id);
    assert.equal(redacted.customModel, 'deepseek-chat');
    assert.equal(redacted.customApiUrl, 'https://api.deepseek.com/v1');

    // Delete p2
    assert.equal(sb.phone.deleteCustomApiProfile(p2.id), true);
    assert.equal(sb.phone.getApiSettings().customProfiles.length, 1);

    // Also test TavernHelper.getModelList priority path
    let thCalled = false;
    const sb2 = createPhoneSandbox({
      getModelList: async () => { thCalled = true; return ['claude-sonnet-4', 'gpt-4.1-mini']; },
    });
    const resTh = await sb2.phone.fetchCustomModelList({ apiUrl: 'https://proxy.example.com', apiKey: 'sk-th' });
    assert.equal(thCalled, true);
    assert.equal(resTh.via, 'tavern_helper');
    assert.deepEqual([...resTh.models], ['claude-sonnet-4', 'gpt-4.1-mini']);
    sb.phone.destroy();
    sb2.phone.destroy();
  });

  // 15. Regression v0.14.1: Mobile VisualViewport Overlay Fit & Floating Ball Visibility/Clamping
  await check('regression.mobileViewportOverlayAndFloatingBall', () => {
    // Simulate phone viewport (390x720 with non-zero visualViewport offsetTop=44) + legacy desktop ballPos (left: 1380)
    const sb = createPhoneSandbox({
      viewport: {
        innerWidth: 390,
        innerHeight: 844,
        coarse: true,
        visualViewport: { width: 390, height: 720, offsetLeft: 0, offsetTop: 44 },
      },
      initialStorage: {
        'xenoblade-world:phone-prefs:v1': JSON.stringify({
          theme: 'dark',
          floatingBallEnabled: true,
          ballPos: { left: 1380, top: 700 },
        }),
      },
    });
    const ball = sb.doc.getElementById('xbw-phone-ball');
    assert.ok(ball, 'floating ball must be mounted on mobile');
    assert.equal(ball.hidden, false);
    assert.equal(ball.classList.contains('is-compact'), true);
    const ballLeft = parseFloat(ball.style.left);
    const ballTop = parseFloat(ball.style.top);
    assert.ok(Number.isFinite(ballLeft) && ballLeft >= 8 && ballLeft <= 390 - 46 - 8, `mobile ball left out of bounds: ${ballLeft}`);
    assert.ok(Number.isFinite(ballTop) && ballTop >= 44 + 8 && ballTop <= 44 + 720 - 46 - 8, `mobile ball top out of bounds: ${ballTop}`);
    assert.equal(ball.style.right, 'auto');
    assert.equal(ball.style.bottom, 'auto');

    // Open terminal -> must lock exact visualViewport rect (top=44, width=390, height=720) with .is-compact
    sb.phone.openPhone('contacts');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    assert.equal(overlay.hidden, false);
    assert.equal(overlay.classList.contains('is-compact'), true);
    assert.equal(overlay.style.top, '44px');
    assert.equal(overlay.style.left, '0px');
    assert.equal(overlay.style.width, '390px');
    assert.equal(overlay.style.height, '720px');

    // Simulate soft keyboard shrinking visualViewport to 390x420 -> overlay & ball must re-sync immediately
    sb.win.visualViewport.height = 420;
    sb.win.visualViewport.offsetTop = 0;
    sb.win.visualViewport._emit('resize');
    assert.equal(overlay.style.top, '0px');
    assert.equal(overlay.style.height, '420px');
    const resizedTop = parseFloat(ball.style.top);
    assert.ok(resizedTop >= 8 && resizedTop <= 420 - 46 - 8, `ball top after keyboard resize out of bounds: ${resizedTop}`);
    sb.phone.destroy();
  });

  await check('sync.localConsentAndEndpointIsolation', async () => {
    const storageKey = 'xenoblade-world:phone-api:v1';
    const extKey = 'xenoblade_world_phone_sync_v1';
    const sharedExtensionSettings = {}, sharedGlobalVars = {};
    const token = 'test-only-' + Date.now();
    const url = 'https://example.invalid/one';
    const legacy = { customApiKey: token, customApiUrl: url, syncIncludeApiKeys: true,
      customProfiles: [{ id: 'demo', name: '测试', apiKey: token, apiUrl: url }] };
    const calls = [];
    const sb = createPhoneSandbox({
      initialStorage: { [storageKey]: JSON.stringify(legacy) }, sharedExtensionSettings, sharedGlobalVars,
      getModelList: async opts => { calls.push(opts); return ['model']; },
    });
    const { phone } = sb;
    const stored = () => JSON.parse(sb.storageMap.get(storageKey));
    assert.equal(phone.getApiSettings().syncIncludeApiKeys, false, 'legacy default true cannot stand in for consent');
    await phone.pushGlobalConfigToHost({ force: true });
    assert.equal(JSON.stringify([sharedExtensionSettings, sharedGlobalVars]).includes(token), false);
    const publicCopy = phone.saveApiSettings({ ...phone.getApiSettings(), skipGachaAnimation: true });
    assert.equal(JSON.stringify(publicCopy).includes(token), false);
    assert.ok(stored().customApiKey === token && stored().customProfiles[0].apiKey === token);
    const remote = sharedExtensionSettings[extKey];
    const send = async (apiUrl, source) => {
      remote.updatedAt = Math.max(remote.updatedAt, Date.now()) + 10000;
      remote.apiSettings.customApiUrl = apiUrl;
      remote.apiSettings.customSource = source;
      remote.apiSettings.syncIncludeApiKeys = true;
      Object.assign(remote.apiSettings.customProfiles[0], { apiUrl, source });
      assert.equal((await phone.syncGlobalConfigFromHost({ mirrorIfNewer: false })).appliedRemote, true);
      assert.equal(phone.getApiSettings().syncIncludeApiKeys, false);
    };
    await send(url + '/', 'openai');
    assert.ok(stored().customApiKey === token && stored().customProfiles[0].apiKey === token);
    await phone.fetchCustomModelList({ apiUrl: url + '/two' });
    assert.ok(!calls.at(-1).key, 'model lookup on a different path must not reuse the key');
    await send(url + '/two', 'openai');
    assert.ok(!stored().customApiKey && !stored().customProfiles[0].apiKey);
    phone.saveApiSettings({ ...phone.getApiSettings(), customApiKey: token });
    await send(url + '/two', 'claude');
    assert.ok(!stored().customApiKey);
    sb.phone.destroy();
  });

  await check('sync.latePhoneResponsesStayOutOfTheNewChat', async () => {
    for (const kind of ['dm', 'forum']) {
      const sb = createPhoneSandbox();
      const started = pendingSignal();
      const reply = pendingSignal();
      sb.setLlmResponder(async () => { started.resolve(); return reply.promise; });
      sb.phone.addContact('尼娅', { name: '尼娅' });
      const pending = kind === 'dm' ? sb.phone.requestPrivateReply('尼娅') : sb.phone.generateForumPosts({});
      await started.promise;
      sb.ctx.chatId = 'other-chat';
      sb.ctx.chatMetadata = {};
      sb.ctx.chat = [];
      sb.emitEvent('chat_changed');
      reply.resolve(kind === 'dm' ? '<sms>仅在旧档显示</sms><summary>跨档摘要</summary>' : '[{"title":"仅在旧档显示","content":"测试"}]');
      await assert.rejects(pending, err => err.code === 'XBW_STALE_TARGET');
      assert.equal(JSON.stringify([sb.phone.getState(), sb.ctx.chatMetadata]).includes('仅在旧档显示'), false);
      assert.equal(JSON.stringify([sb.phone.getState(), sb.ctx.chatMetadata]).includes('跨档摘要'), false);
      sb.phone.destroy();
    }
  });

  await check('v0212.reopenWhileWaitingKeepsOneBubbleAndSummary', async () => {
    const sb = createPhoneSandbox();
    const started = pendingSignal();
    const reply = pendingSignal();
    sb.setLlmResponder(async () => { started.resolve(); return reply.promise; });
    sb.phone.addContact('尼娅', { name: '尼娅' });
    const pending = sb.phone.requestPrivateReply('尼娅');
    await started.promise;
    sb.phone.closePhone();
    sb.phone.openPhoneToChat('dm:尼娅');
    reply.resolve('<sms>我在港口等你。</sms><summary>约在港口集合</summary>');
    await pending;
    sb.phone.closePhone();
    sb.phone.openPhoneToChat('dm:尼娅');
    for (const state of [sb.phone.getState(),sb.ctx.chatMetadata.xbw_phone_state]) {
      assert.equal(state.chats.尼娅.messages.filter(m => m.text === '我在港口等你。').length, 1);
      assert.equal(state.pendingStorySync.filter(m => m.text.includes('港口集合')).length, 1);
    }
    sb.phone.destroy();
  });

  await check('v0212.sameNameUsesWorkUnlessExplicitId', () => {
    const xb2 = 'XB2-CHAR-NIA-001', xb3 = 'XB3-CHAR-NIA-001';
    const sb = createPhoneSandbox({ initialStatData: {
      世界: { 作品ID: 'xb3', 章节号: 7 },
      角色状态: { [xb2]: { 显示名: '尼娅', 当前在场: true }, [xb3]: { 显示名: '尼娅', 当前在场: false } },
    } });
    sb.win.__XBW_CONSOLE__.getMvuSnapshot = () => ({ data: { stat_data: sb.statData } });
    delete sb.statData.角色状态.尼娅;
    for (const id of [xb2,xb3]) sb.phone.addContact(id, { name: '尼娅' });
    sb.ctx.chat.push({ is_user: false, mes: '<xbw_msg from="尼娅" to="玩家">王城见。</xbw_msg><xbw_msg from="XB2-CHAR-NIA-001" to="玩家">古拉见。</xbw_msg>' });
    sb.phone.reconcileMainlineMessages();
    const chats = sb.phone.getState().chats;
    assert.deepEqual([...chats[xb3].messages.map(m => m.text)], ['王城见。']);
    assert.deepEqual([...chats[xb2].messages.map(m => m.text)], ['古拉见。']);
    sb.phone.destroy();
  });

  await check('v0212.unavailablePeersNoRequestsOrDeployment', async () => {
    const sb = createPhoneSandbox();
    sb.win.__XBW_CONSOLE__.getMvuSnapshot = () => ({ data: { stat_data: sb.statData } });
    const id = 'GUEST-CHAR-FRIEREN-001';
    sb.ctx.chatMetadata.xbw_opening_guest_v1 = { [id]: { mode: 'disabled' } };
    sb.statData.角色状态[id] = { 显示名: '芙莉莲', 当前在场: true, 即时状态: { 随行同伴: true } };
    assert.equal(sb.phone.addContact(id), null);
    assert.equal(sb.phone.addContact('芙莉莲'), null);
    assert.equal(sb.phone.getSummonedCompanions().some(m => m.id === id), false);
    sb.phone.addContact('尼娅', { name: '尼娅' });
    sb.statData.角色状态.尼娅.生死状态 = '已阵亡';
    let calls = 0;
    sb.setLlmResponder(async () => { calls++; return '<sms>不能发出</sms>'; });
    for (const peer of ['尼娅', id]) {
      assert.equal(sb.phone.canCharacterSendProactiveSms(peer), false);
      assert.equal((await sb.phone.setCompanionPresence(peer, true)).ok, false);
      assert.equal((await sb.phone.deployPullToStoryAndStatusBar({ id: peer, name: peer }, { initialPresence: true })).ok, false);
      await assert.rejects(sb.phone.requestPrivateReply(peer), /无法联络/);
      await sb.phone.triggerIncomingStoryMessage({ manual: true, targetRoleId: peer });
    }
    assert.equal(calls, 0);
    sb.phone.destroy();
  });

  await check('v0212.disabledSyncFreezesStoryAndAwakeningQueues', () => {
    const sb = createPhoneSandbox({ initialPhoneMeta: {
      syncToStoryEnabled: false,
      pendingStorySync: [{ id: 's', text: '未同步' }, { id: 's2', text: '已注入', injectedAtFloor: 3 }],
      pendingAwakenings: [{ id: 'a', name: '同伴一' }, { id: 'a2', name: '同伴二', injectedAtFloor: 3 }],
    } });
    const before = sb.phone.getState();
    assert.equal(before.pendingAwakenings.length, 2);
    assert.equal(before.pendingStorySync.length, 2);
    sb.phone.reboundDeletedFloorSyncItems();
    sb.phone.settleInjectedPhoneSyncOnStoryReply({ floorIdx: 6 });
    sb.phone.commitInjectedPhoneSyncOnNextTurn({ currentFloor: 7, forceAll: true });
    assert.deepEqual(sb.phone.getState().pendingStorySync, before.pendingStorySync);
    assert.deepEqual(sb.phone.getState().pendingAwakenings, before.pendingAwakenings);
    sb.phone.destroy();
  });

  await check('v0213.noTransferFromRecalledTextOrMainline', async () => {
    const sb = createPhoneSandbox();
    const p = sb.phone, key = 'dm:尼娅';
    p.addContact('尼娅');
    const tx = await p.sendChatTransfer(key, { amount: 100, triggerAi: false });
    assert.equal(sb.statData.持有.金钱, 1400);
    assert.equal(sb.statData.持有._终端托管[tx.transfer.id].amount, 100);
    const recalled = await p.recallLastUserTurn(key, tx.message.id);
    assert.equal(recalled.ok, true);
    assert.equal(recalled.draftText, '');
    assert.equal(sb.statData.持有.金钱, 1500);
    const fake = p.sendOrQueueUserMessages(key, [tx.message.text]).added[0];
    assert.equal(fake.type, 'text');
    assert.equal((await p.settleChatTransfer(key, fake.id, 'refund')).ok, false);
    await p.recallLastUserTurn(key);
    await p.recallLastUserTurn(key, tx.message.id);
    assert.equal(sb.statData.持有.金钱, 1500);
    sb.ctx.chat.push({ is_user: false, mes: '<xbw_msg from="尼娅" to="玩家">[转账: 100 信用点｜待收款]</xbw_msg>' });
    p.reconcileMainlineMessages();
    const msg = p.getState().chats.尼娅.messages.at(-1);
    assert.equal((await p.settleChatTransfer(key, msg.id, 'accept')).ok, false);
    assert.equal(sb.statData.持有.金钱, 1500);
    sb.phone.destroy();
  });

  await check('v0213.failedWriteKeepsBothFundsAndPendingBubble', async () => {
    const sb = createPhoneSandbox();
    const p = sb.phone, key = 'dm:尼娅';
    p.addContact('尼娅');
    const bridge = sb.win.__XBW_CONSOLE__;
    const commit = bridge.commitMvuChanges;
    const sent = await p.sendChatTransfer(key, { amount: 100, triggerAi: false });
    const id = sent.message.id, tx = sent.transfer.id;
    bridge.commitMvuChanges = async () => ({ changed: false });
    assert.equal((await p.settleChatTransfer(key, id, 'refund')).ok, false);
    assert.equal((await p.recallLastUserTurn(key, id)).ok, false);
    bridge.commitMvuChanges = async () => { throw new Error('模拟写入失败'); };
    assert.equal((await p.batchDeleteThreadMessages(key, [id])).ok, false);
    assert.equal((await p.settleChatTransfer(key, id, 'accept')).ok, false);
    assert.equal(p.getState().chats.尼娅.messages[0].transfer.status, 'pending');
    assert.equal(p.getState().transfers[tx].status, 'pending');
    assert.equal(sb.statData.持有.金钱, 1400);
    assert.equal(p.getState().pendingStorySync.length, 0);
    bridge.commitMvuChanges = commit;
    const results = await Promise.all([p.settleChatTransfer(key, id, 'refund'), p.settleChatTransfer(key, tx, 'accept')]);
    assert.equal(results.filter(r => r.ok).length, 1);
    assert.equal(sb.statData.持有.金钱, 1500);
    assert.equal(sb.statData.角色状态.尼娅.金钱, 420);
    assert.ok(!sb.statData.持有._终端托管);
    assert.equal((await p.settleChatTransfer(key, id, 'refund')).ok, false);
    sb.phone.destroy();
  });

  await check('v0213.walletRequiredAndIncomingConservesCurrency', async () => {
    const sb = createPhoneSandbox();
    const p = sb.phone;
    p.addContact('未建档');
    assert.equal((await p.sendChatTransfer('dm:未建档', { amount: 90, triggerAi: false })).ok, false);
    assert.equal(sb.statData.持有.金钱, 1500);
    p.addContact('尼娅');
    assert.equal((await p.sendChatTransfer('dm:尼娅', { amount: 1.1, triggerAi: false })).ok, false);
    sb.setLlmResponder(async () => '<transfer amount="7" currency="起源碎片" note="余额不足测试"/>');
    const { added } = await p.requestPrivateReply('尼娅');
    const id = added.find(m => m.transfer).id;
    const npc = sb.statData.角色状态.尼娅.硬通货;
    assert.equal(npc.起源碎片, 2);
    assert.equal((await p.settleChatTransfer('dm:尼娅', id, 'accept')).ok, false);
    assert.equal(npc.起源碎片, 2);
    assert.equal(sb.statData.持有.硬通货.起源碎片, 10);
    npc.起源碎片 = 8;
    assert.equal((await p.settleChatTransfer('dm:尼娅', id, 'accept')).ok, true);
    assert.equal(npc.起源碎片, 1);
    assert.equal(sb.statData.持有.硬通货.起源碎片, 17);
    sb.phone.destroy();
  });

  await check('v0213.groupConsentAndAtomicDissolution', async () => {
    const sb = createPhoneSandbox({ initialPhoneMeta: { groups: { team: { id: 'team', name: '队伍', memberIds: ['尼娅','梅勒芙'], messages: [] } } } });
    const p = sb.phone, key = 'group:team';
    p.addContact('尼娅');
    p.addContact('梅勒芙');
    const send = (to, amount) => p.sendChatTransfer(key, { targetRoleId: to, amount, triggerAi: false });
    assert.equal((await send('修尔克', 80)).ok, false);
    const { transfer } = await send('尼娅', 80);
    sb.setLlmResponder(async () => '<sms from="梅勒芙">我来收。{{accept_transfer}}</sms>');
    await p.requestGroupReplies('team');
    assert.equal(p.getState().transfers[transfer.id].status, 'pending');
    assert.equal(sb.statData.角色状态.尼娅.金钱, 420);
    sb.setLlmResponder(async () => '<sms from="尼娅">收到。{{accept_transfer}}</sms>');
    await p.requestGroupReplies('team');
    assert.equal(p.getState().transfers[transfer.id].status, 'accepted');
    assert.equal(sb.statData.角色状态.尼娅.金钱, 500);
    await send('尼娅', 90);
    await send('梅勒芙', 100);
    const g = p.getState().groups.team;
    for (let i=0; i<125; i++) g.messages.push({ id:'history'+i, sender:'user', text:'在吗' });
    sb.ctx.chatMetadata.xbw_phone_state.groups.team = g;
    p.openPhoneToChat(key);
    sb.setLlmResponder(async () => '<sms from="尼娅">我再想想。</sms>');
    await p.requestGroupReplies('team');
    assert.equal(p.getState().groups.team.messages.length, 120);
    const bridge = sb.win.__XBW_CONSOLE__, commit = bridge.commitMvuChanges;
    bridge.commitMvuChanges = async () => ({ changed: false });
    assert.equal((await p.dissolveGroup('team')).ok, false);
    assert.ok(p.getState().groups.team);
    assert.equal(sb.statData.持有.金钱, 1230);
    bridge.commitMvuChanges = commit;
    assert.equal((await p.dissolveGroup('team')).ok, true);
    assert.equal(p.getState().groups.team, undefined);
    assert.equal(sb.statData.持有.金钱, 1420);
    assert.ok(!sb.statData.持有._终端托管);
    sb.phone.destroy();
  });

  await check('v0213.trimmedPaymentsSurviveReopenAndMissingChatMetadata', async () => {
    const sb = createPhoneSandbox();
    const p = sb.phone, key = 'dm:尼娅';
    sb.win.__XBW_CONSOLE__.getMvuSnapshot = () => ({ data: { stat_data: sb.statData } });
    p.addContact('尼娅');
    const { transfer } = await p.sendChatTransfer(key, { amount: 100, triggerAi: false });
    p.sendOrQueueUserMessages(key, Array.from({ length: 104 }, () => '在吗'));
    sb.setLlmResponder(async () => '<sms>在。</sms>');
    await p.requestPrivateReply('尼娅');
    assert.equal(p.getState().chats.尼娅.messages.length, 100);
    assert.ok(!p.getState().chats.尼娅.messages.some(m => m.transfer));
    sb.ctx.chatMetadata.xbw_phone_state.transfers = {};
    p.openPhone('messages');
    const list = sb.doc.getElementById('xbw-phone-overlay');
    const btn = list.querySelector('[data-xbw-pending-transfers]');
    assert.ok(btn);
    btn.click();
    assert.ok(list.querySelector('[data-xbw-tx-action="refund"]'));
    assert.equal((await p.settleChatTransfer(key, transfer.id, 'refund')).ok, true);
    assert.equal(sb.statData.持有.金钱, 1500);
    sb.phone.destroy();
  });

  await check('v0213.unreadTracksActualSurvivingMessages', async () => {
    const sb = createPhoneSandbox(), p = sb.phone;
    p.addContact('尼娅');
    const first = '<xbw_msg from="尼娅" to="玩家">第一条</xbw_msg>';
    sb.ctx.chat.push({ is_user: false, mes: first + '<xbw_msg from="尼娅" to="玩家">第二条</xbw_msg>' });
    p.reconcileMainlineMessages();
    assert.equal(p.getUnreadCount(), 2);
    sb.ctx.chat[0].mes = first;
    p.reconcileMainlineMessages();
    assert.equal(p.getUnreadCount(), 1);
    sb.ctx.chat.length = 0;
    p.reconcileMainlineMessages();
    assert.equal(p.getUnreadCount(), 0);
    sb.setLlmResponder(async () => '<sms>回来了吗</sms><sms>在码头等你</sms>');
    const { added } = await p.requestPrivateReply('尼娅');
    assert.equal(p.getUnreadCount(), 2);
    await p.batchDeleteThreadMessages('dm:尼娅', [added[0].id]);
    assert.equal(p.getUnreadCount(), 1);
    p.openPhoneToChat('dm:尼娅');
    assert.equal(p.getUnreadCount(), 0);
    p.closePhone(); p.openPhone('home');
    assert.equal(p.getUnreadCount(), 0);
    p.destroy();
  });

  await check('v0213.draftQuoteAndTransferFieldsStayInTheirOwnThread', async () => {
    const sb = createPhoneSandbox({ initialPhoneMeta: { groups: { team: { id: 'team', name: '队伍', memberIds: ['尼娅','梅勒芙'], messages: [] } } } });
    const p = sb.phone;
    p.addContact('尼娅',{ initialMessage: '码头等你' });
    p.addContact('梅勒芙');
    p.openPhone('messages');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    const input = () => overlay.querySelector('textarea.xbw-p-input');
    const fill = (el, text) => { el.value = text; el.dispatchEvent({ type:'input' }); };
    const click = text => overlay.querySelectorAll('button').find(b => b.textContent === text).click();
    p.openPhoneToChat('dm:尼娅');
    fill(input(), '只发给尼娅');
    click('引用');
    p.openPhoneToChat('group:team');
    assert.equal(input().value, '');
    assert.ok(!overlay.querySelector('.xbw-p-reply-preview'));
    fill(input(), '发到群里的话');
    p.openPhoneToChat('dm:梅勒芙');
    assert.equal(input().value, '');
    fill(input(), '只发给梅勒芙');
    p.openPhoneTransferTo('尼娅');
    const amount = () => overlay.querySelector('input.xbw-p-tx-amount');
    const note = () => overlay.querySelectorAll('input').find(e => e.placeholder?.includes('备注'));
    fill(amount(), '57');
    fill(note(), '专属备注');
    p.openPhoneTransferTo('梅勒芙');
    assert.equal(amount().value, '');
    assert.equal(note().value, '');
    p.openPhoneTransferTo('尼娅');
    assert.equal(amount().value, '57');
    assert.equal(note().value, '专属备注');
    p.closePhone();
    p.openPhoneToChat('dm:尼娅');
    assert.equal(input().value, '只发给尼娅');
    assert.ok(overlay.querySelector('.xbw-p-reply-preview').textContent.includes('码头等你'));
    click('攒发');
    p.openPhoneToChat('group:team');
    assert.equal(input().value, '发到群里的话');
    p.openPhoneToChat('dm:尼娅');
    assert.equal(input().value, '');
    p.openPhoneToChat('dm:梅勒芙');
    assert.equal(input().value, '只发给梅勒芙');
    sb.ctx.chatId = 'other';
    sb.ctx.chatMetadata = {};
    sb.ctx.chat = [];
    sb.emitEvent('chat_changed');
    p.addContact('梅勒芙');
    p.openPhoneToChat('dm:梅勒芙');
    assert.equal(input().value, '');
    p.destroy();
  });

  await check('v0213.guestFilterAndUserEditsSurviveFormAndRefresh', async () => {
    const id = 'GUEST-CHAR-CARTETHYIA-001';
    const sb = createPhoneSandbox({ profiles: [{ id, name:'卡提希娅', workId:'xb2' }] });
    const p = sb.phone;
    p.openPhone('contacts');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    const filter = overlay.querySelector('select');
    filter.value = 'guest'; filter.dispatchEvent({ type:'change' });
    assert.ok(overlay.textContent.includes('卡提希娅 · 异域来客'));
    p.addContact(id,{ name:'卡提希娅' });
    p.openPhone('contacts');
    const click = text => overlay.querySelectorAll('button').find(b => b.textContent === text).click();
    click('编辑');
    const fields = overlay.querySelectorAll('input');
    const avatar = 'https://pic.91qubaobao.com/i/m2Dk4wOfNg51.webp';
    fields.find(e=>e.placeholder?.includes('性格/关系')).value = '我手写的关系备注';
    fields.find(e=>e.placeholder?.includes('自定义头像')).value = avatar;
    click('保存修改');
    sb.win.dispatchEvent(new sb.win.CustomEvent('xbw:form-changed', { detail: {
      roleId: id, formId: 'fleurdelys', displayName:'芙露德莉斯', avatarUrl: 'https://pic.91qubaobao.com/i/VCIBQut43ytH.webp'
    } }));
    p.addContact(id,{ source:'mvu', personaNote:'不应覆盖' });
    p.closePhone(); p.openPhone('contacts');
    const c = p.getState().contacts[id];
    assert.equal(c.workId, 'guest');
    assert.equal(c.personaNote, '我手写的关系备注');
    assert.equal(c.customAvatarUrl, avatar);
    assert.equal(Object.keys(p.getState().contacts).length, 1);
    p.destroy();
  });

  await check('v0213.waitingIsPerConversationAndSuppressesDuplicateRequests', async () => {
    const sb = createPhoneSandbox(), p = sb.phone;
    p.addContact('尼娅'); p.addContact('梅勒芙');
    const started = pendingSignal(), reply = pendingSignal();
    sb.setLlmResponder(async () => { started.resolve(); return reply.promise; });
    p.openPhoneToChat('dm:尼娅');
    const req = p.requestPrivateReply('尼娅');
    await started.promise;
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    assert.ok(overlay.textContent.includes('正在输入'));
    await assert.rejects(p.requestPrivateReply('尼娅'), /等待回复/);
    p.openPhoneToChat('dm:梅勒芙');
    assert.ok(!overlay.querySelector('.xbw-p-chat-head').textContent.includes('正在输入'));
    const input = overlay.querySelector('textarea.xbw-p-input');
    input.value = '正在给另一人写的信'; input.dispatchEvent({type:'input'});
    reply.resolve('<sms>等到了。</sms>');
    await req;
    assert.equal(p.getState().chats.尼娅.unread, 1);
    assert.equal(p.getState().chats.梅勒芙.draft.composerDraft, '正在给另一人写的信');
    assert.equal(p.getState().chats.梅勒芙.messages.length, 0);
    p.destroy();
  });

  await check('v0213.legacyBubbleWithoutDebitIsReadOnly', async () => {
    const state = { contacts: { 尼娅: { id:'尼娅', name:'尼娅' } }, chats: { 尼娅: { unread: 2, messages: [
      { id:'m', type:'transfer', sender:'user', text:'[转账: 50 信用点｜待收款]', transfer:{ id:'tx_old', status:'pending', fromId:'__player__', toId:'尼娅', amount:50, unit:'信用点' } }
    ] } } };
    const sb = createPhoneSandbox({ initialPhoneMeta:state });
    const p = sb.phone;
    assert.equal(p.getUnreadCount(), 0);
    p.openPhoneToChat('dm:尼娅');
    assert.equal(p.getState().chats.尼娅.messages[0].transfer.status, 'unverified');
    assert.equal((await p.settleChatTransfer('dm:尼娅', 'm', 'refund')).ok, false);
    assert.equal((await p.recallLastUserTurn('dm:尼娅','m')).draftText, '');
    assert.equal(sb.statData.持有.金钱, 1500);
    p.destroy();
  });

  await check('v0213.paymentGuardsAndSessionWhileWriting', async () => {
    const sb = createPhoneSandbox(), p = sb.phone, key = 'dm:尼娅';
    const bridge = sb.win.__XBW_CONSOLE__, commit = bridge.commitMvuChanges;
    p.addContact('尼娅');
    const send = () => p.sendChatTransfer(key,{amount:75,triggerAi:false});
    const start = pendingSignal(), resume = pendingSignal();
    bridge.commitMvuChanges = async fn => { start.resolve(); await resume.promise; return commit(fn); };
    const a = send();
    await start.promise;
    p.openPhoneToChat(key);
    assert.equal((await send()).ok, false);
    resume.resolve();
    const tx = await a;
    assert.equal(tx.ok, true);
    assert.equal(p.getState().chats.尼娅.messages.length, 1);
    assert.equal(sb.statData.持有.金钱, 1425);
    const hold = sb.statData.持有._终端托管[tx.transfer.id];
    hold.amount = 10;
    assert.equal((await p.settleChatTransfer(key, tx.message.id, 'refund')).ok, false);
    assert.equal(sb.statData.持有.金钱, 1425);
    hold.amount = 75;
    assert.equal((await p.batchDeleteThreadMessages(key,[tx.message.id])).ok, true);
    assert.equal(sb.statData.持有.金钱, 1500);
    const ready = pendingSignal(), done = pendingSignal();
    bridge.commitMvuChanges = async fn => { ready.resolve(); await done.promise; return commit(fn); };
    const stale = send();
    await ready.promise;
    sb.ctx.chatId = 'new-test';
    sb.ctx.chatMetadata = {};
    sb.ctx.chat = [];
    sb.emitEvent('chat_changed');
    done.resolve();
    assert.equal((await stale).ok, false);
    assert.equal(sb.statData.持有.金钱, 1500);
    assert.equal(Object.keys(p.getState().transfers).length, 0);
    p.destroy();
  });

  // 16. Cross-Device Host Sync (PC -> SillyTavern Server extensionSettings & globalVars -> Fresh Mobile Device)
  await check('sync.crossDeviceServerConfigPresetsAndKeyGuard', async () => {
    const sharedExt = {};
    const sharedGlobal = {};

    // Device A (Desktop): configure API profile, custom prompt preset, light theme, desktop ball pos & push
    const devA = createPhoneSandbox({
      sharedExtensionSettings: sharedExt,
      sharedGlobalVars: sharedGlobal,
    });
    devA.phone.saveCustomApiProfile({
      name: 'PC 主力代理',
      source: 'openai',
      apiUrl: 'https://proxy.pc.example/v1',
      apiKey: 'sk-pc-synced-key',
      model: 'gemini-2.5-pro',
      modelList: ['gemini-2.5-pro', 'deepseek-chat'],
    });
    devA.phone.saveApiSettings({ ...devA.phone.getApiSettings(), mode: 'custom_api', customApiKey: 'sk-pc-synced-key', syncEnabled: true, syncIncludeApiKeys: true });
    devA.phone.createOrDuplicatePromptPreset('自定义深度预设');
    devA.phone.updateActivePromptPreset(p => ({ ...p, temperature: 1.15, max_tokens: 4096 }));
    devA.phone.savePhonePrefs({ theme: 'light', floatingBallEnabled: true, ballPosDesktop: { left: 1180, top: 650 } });
    const pushed = await devA.phone.pushGlobalConfigToHost({ force: true });
    assert.equal(pushed.ok, true);
    assert.ok(pushed.channels.includes('extensionSettings'));
    assert.ok(pushed.channels.includes('globalVariables'));
    // Must NEVER write API key into chatMetadata
    assert.equal(JSON.stringify(devA.ctx.chatMetadata).includes('sk-pc-synced-key'), false);

    // A global-only snapshot is mirrored through this device's consent filter.
    const mirrorExt = {};
    const mirror = createPhoneSandbox({ sharedExtensionSettings: mirrorExt, sharedGlobalVars: structuredClone(sharedGlobal) });
    await mirror.phone.syncGlobalConfigFromHost();
    assert.equal(mirrorExt.xenoblade_world_phone_sync_v1.includeKeys, false);
    assert.equal(mirrorExt.xenoblade_world_phone_sync_v1.apiSettings.customProfiles[0].apiKey, '');
    assert.equal(mirrorExt.xenoblade_world_phone_sync_v1.apiSettings.customApiKey, '');
    mirror.phone.destroy();

    // Device B (Fresh Mobile with empty localStorage, connecting to same SillyTavern server)
    const devB = createPhoneSandbox({
      viewport: { innerWidth: 390, innerHeight: 844, coarse: true, visualViewport: { width: 390, height: 740, offsetLeft: 0, offsetTop: 0 } },
      sharedExtensionSettings: sharedExt,
      sharedGlobalVars: sharedGlobal,
    });
    const synced = await devB.phone.syncGlobalConfigFromHost({ mirrorIfNewer: true });
    assert.equal(synced.synced, true);
    assert.equal(devB.phone.getPrefs().theme, 'light');
    assert.equal(devB.phone.getApiSettings().customProfiles.length, 1);
    assert.equal(devB.phone.getApiSettings().customProfiles[0].name, 'PC 主力代理');
    assert.equal(devB.phone.getApiSettings().customProfiles[0].apiKey, '');
    assert.equal(devB.phone.getApiSettings().customApiKey, '');
    assert.equal(devB.phone.getApiSettings().syncIncludeApiKeys, false);
    const devC = createPhoneSandbox({
      initialStorage: { 'xenoblade-world:phone-api:v1': JSON.stringify({ syncIncludeApiKeys: true, keySyncConsentVersion: 1 }) },
      sharedExtensionSettings: sharedExt, sharedGlobalVars: sharedGlobal,
    });
    await devC.phone.syncGlobalConfigFromHost();
    assert.equal(devC.phone.getApiSettings().customProfiles[0].apiKey, '[REDACTED]');
    assert.equal(devC.phone.getApiSettings().customApiKey, '[REDACTED]');
    devC.phone.destroy();
    assert.equal(devB.phone.getActivePromptPreset().name, '自定义深度预设');
    assert.equal(devB.phone.getActivePromptPreset().temperature, 1.15);
    assert.equal(devB.phone.getActivePromptPreset().max_tokens, 4096);
    // Mobile floating ball stays inside mobile viewport (NOT overwritten by desktop left:1180)
    const mobBall = devB.doc.getElementById('xbw-phone-ball');
    assert.ok(parseFloat(mobBall.style.left) <= 390 - 46 - 8);

    // Disable API key sync on Device A -> remote snapshot strips key while Device B preserves its local key
    devA.phone.saveApiSettings({ ...devA.phone.getApiSettings(), customApiKey: 'sk-pc-synced-key', syncIncludeApiKeys: false });
    await devA.phone.pushGlobalConfigToHost({ force: true });
    assert.equal(sharedExt.xenoblade_world_phone_sync_v1.apiSettings.customApiKey, '');
    assert.equal(sharedExt.xenoblade_world_phone_sync_v1.apiSettings.customProfiles[0].apiKey, '');
    devA.phone.destroy();
    devB.phone.destroy();
  });

  // 17. Deep Modular Prompt Preset Engine: Ordered Blocks, Prefill, ST JSON Import & Custom Tools/ExtraBody
  await check('preset.modularOrderedStackStImportAndAdvancedPassthrough', async () => {
    let capturedBody = null;
    const sb = createPhoneSandbox({
      customFetch: async (_url, opts) => {
        capturedBody = JSON.parse(opts.body);
        return {
          ok: true,
          json: async () => ({
            choices: [{
              message: {
                content: '干嘛突然这么叫我啦！多罗马克还在旁边看着呢！</sms><sms>再乱喊我可真揍你了！</sms>',
              },
            }],
          }),
        };
      },
    });
    // Import a standard SillyTavern Chat Completion Preset JSON shape
    const stPresetJson = JSON.stringify({
      name: '酒馆导入测试预设',
      temperature: 1.05,
      top_p: 0.92,
      openai_max_tokens: 3072,
      prompts: [
        { identifier: 'main', name: '主设定', role: 'system', content: '你是{{char}}，与{{user}}聊天。', enabled: true },
        { identifier: 'worldInfoBefore', name: '世界书', role: 'system', marker: true, enabled: true },
        { identifier: 'chatHistory', name: '历史', role: 'user', marker: true, enabled: true },
        { identifier: 'prefill_sms', name: '预填', role: 'assistant', content: '<sms>', enabled: true },
      ],
      prompt_order: [{
        character_id: 100001,
        order: [
          { identifier: 'main', enabled: true },
          { identifier: 'worldInfoBefore', enabled: true },
          { identifier: 'chatHistory', enabled: true },
          { identifier: 'prefill_sms', enabled: true },
        ],
      }],
    });
    const imported = sb.phone.importPromptPresetJson(stPresetJson);
    assert.equal(imported.name, '酒馆导入测试预设');
    assert.equal(imported.max_tokens, 3072);
    assert.equal(imported.prompts[imported.prompts.length - 1].role, 'assistant');

    // Add advanced tools + extra_body JSON and execute custom_api DM call
    sb.phone.updateActivePromptPreset(p => ({
      ...p,
      toolsJson: JSON.stringify([{ type: 'function', function: { name: 'send_sms', parameters: { type: 'object' } } }]),
      toolChoiceJson: '"auto"',
      extraBodyJson: JSON.stringify({ reasoning_effort: 'low' }),
    }));
    sb.phone.saveApiSettings({
      mode: 'custom_api',
      customApiUrl: 'https://api.example.com/v1',
      customApiKey: 'sk-test-adv',
      customModel: 'gemini-2.5-pro',
    });
    sb.phone.addContact('尼娅', { name: '尼娅' });
    sb.phone.sendOrQueueUserMessages('dm:尼娅', ['宝宝'], { quiet: true });
    const res = await sb.phone.requestPrivateReply('尼娅');
    assert.ok(capturedBody, 'advanced tools/extra_body must route through custom_api fetch');
    assert.equal(capturedBody.max_tokens, 3072);
    assert.equal(capturedBody.reasoning_effort, 'low');
    assert.equal(capturedBody.tool_choice, 'auto');
    assert.equal(capturedBody.tools[0].function.name, 'send_sms');
    assert.equal(capturedBody.messages[capturedBody.messages.length - 1].role, 'assistant');
    assert.equal(capturedBody.messages[capturedBody.messages.length - 1].content, '<sms>');
    // Prefill "<sms>" reconstructed cleanly into 2 bubbles!
    assert.equal(res.added.length, 2);
    assert.ok(res.added[0].text.includes('多罗马克还在旁边看着呢'));
    assert.ok(res.added[1].text.includes('再乱喊我可真揍你了'));

    // Roundtrip export JSON
    const exportedJson = sb.phone.exportPromptPresetJson(imported.id);
    assert.ok(exportedJson.includes('xbw-phone-preset-v1'));
    assert.ok(exportedJson.includes('酒馆导入测试预设'));
    sb.phone.destroy();
  });

  // 18. Regression: Nia CoT Thinking Leak Fix (paired/orphan/unclosed tags) & OpenAI tool_calls Unwrap
  await check('regression.cotThinkingLeakFixAndToolCallsUnwrap', async () => {
    const sb = createPhoneSandbox({
      customFetch: async () => ({
        ok: true,
        json: async () => ({
          choices: [{
            message: {
              content: '<thought>徐空突然发“宝宝”，尼娅性格傲娇嘴硬，第一反应绝对是猫耳炸毛加恼羞成怒。</thought>',
              tool_calls: [{
                id: 'call_1',
                type: 'function',
                function: {
                  name: 'emit_sms',
                  arguments: JSON.stringify({
                    reply: '<sms>哈？！你刚才叫谁宝宝呢！</sms><sms>多罗马克就在旁边看着，别胡说八道！</sms>',
                  }),
                },
              }],
            },
          }],
        }),
      }),
    });

    // 1. Orphan closing </thought> (prefill omitted opening tag)
    const orphanOut = sb.phone.stripThinkingAndMeta(
      '徐空突然发“宝宝”，尼娅性格傲娇嘴硬，第一反应是猫耳炸毛。</thought>\n<sms>喂！别乱喊！</sms>',
    );
    assert.equal(orphanOut, '<sms>喂！别乱喊！</sms>');

    // 2. Unclosed trailing <thinking> block
    const unclosedOut = sb.phone.stripThinkingAndMeta('<sms>才没有害羞！</sms>\n<thinking>接下来准备发个表情包');
    assert.equal(unclosedOut, '<sms>才没有害羞！</sms>');

    // 3. Array content parts with thinking part filtered out
    const arrayText = sb.phone.extractOpenAiResponseText({
      choices: [{
        message: {
          content: [
            { type: 'thinking', thinking: '徐空突然发宝宝，分析尼娅人设...' },
            { type: 'text', text: '<sms>闭嘴啦笨蛋！</sms>' },
          ],
        },
      }],
    });
    assert.equal(arrayText, '<sms>闭嘴啦笨蛋！</sms>');

    // 4. End-to-end tool_calls unwrapping when content only contained <thought> CoT!
    sb.phone.updateActivePromptPreset(p => ({ ...p, extraBodyJson: '{}' })); // force fetch path
    sb.phone.saveApiSettings({
      mode: 'custom_api',
      customApiUrl: 'https://api.example.com/v1',
      customApiKey: 'sk-tool',
      customModel: 'test-tool-model',
    });
    sb.phone.addContact('尼娅', { name: '尼娅' });
    sb.phone.sendOrQueueUserMessages('dm:尼娅', ['宝宝'], { quiet: true });
    const reply = await sb.phone.requestPrivateReply('尼娅');
    assert.equal(reply.added.length, 2);
    assert.equal(reply.added[0].text, '哈？！你刚才叫谁宝宝呢！');
    assert.equal(reply.added[1].text, '多罗马克就在旁边看着，别胡说八道！');
    assert.equal(reply.added.some(m => m.text.includes('尼娅性格傲娇嘴硬')), false);

    // Raw debug snapshot recorded cleanly
    const dbg = sb.phone.getLastLlmDebug();
    assert.ok(dbg && dbg.taskKind === 'dm' && dbg.rawText.includes('哈？！你刚才叫谁宝宝呢！'));
    sb.phone.destroy();
  });

  // 19. Regression v0.15.1/v0.15.2: QQ/WeChat Circular 50px Avatar Proportions & Lanczos3 Anti-Aliasing Proxy
  await check('regression.wechatAvatarSizeAndLanczosAntialias', () => {
    const sb = createPhoneSandbox();
    const consoleSrc = fs.readFileSync(path.join(ROOT, 'src', 'scripts', '02-XBW_Console.js'), 'utf8');
    // Phone CSS upgraded to QQ/Feixun circular sizing (50px list / 44px chat bubble / 40px header)
    assert.ok(phoneSrc.includes('.xbw-p-avatar,.xbw-inline-sms-card .xbw-p-avatar,.xbw-log-shell .xbw-p-avatar{width:50px;height:50px;border-radius:50%;'));
    assert.ok(phoneSrc.includes('.xbw-p-avatar.is-sm,.xbw-inline-sms-card .xbw-p-avatar.is-sm,.xbw-log-shell .xbw-p-avatar.is-sm{width:44px;height:44px;border-radius:50%;'));
    assert.ok(phoneSrc.includes('object-position:center top'));
    // Console status bar uses Lanczos3 256x256 WebP for avatars & high-quality canvas smoothing
    assert.ok(consoleSrc.includes('&w=256&h=256&fit=cover&a=top&we&output=webp&q=92'));
    assert.ok(consoleSrc.includes("context2d.imageSmoothingQuality = 'high'"));

    const wikiaUrl = 'https://static.wikia.nocookie.net/xenoblade/images/7/7a/Nia-portrait.png/revision/latest?cb=20171222174412';
    const cands = [...sb.phone.buildAvatarImageCandidates(wikiaUrl)];
    assert.equal(cands.length, 3);
    assert.ok(cands[0].includes('images.weserv.nl/?url=') && cands[0].includes('&w=256&h=256&fit=cover&a=top&we&output=webp&q=92'));
    assert.equal(cands[2], wikiaUrl);
    sb.phone.destroy();
  });

  // 20. Regression v0.15.1: Direct SillyTavern Host Preset List Discovery & 1-Click Load into Editor
  await check('regression.sillyTavernHostPresetDiscoveryAndLoad', () => {
    const fakePm = {
      getAllPresets: () => ['默认预设', '我的酒馆聊天预设', 'Gemini 3.0 专用'],
      getSelectedPresetName: () => '我的酒馆聊天预设',
      getCompletionPresetByName: name => (name === '我的酒馆聊天预设'
        ? {
          name,
          temperature: 1.0,
          top_p: 0.94,
          openai_max_tokens: 4096,
          prompts: [
            { identifier: 'main', name: '酒馆主提示', role: 'system', content: '你正在扮演{{char}}。', enabled: true },
            { identifier: 'chatHistory', name: '聊天记录', role: 'user', marker: true, enabled: true },
          ],
          prompt_order: [{ character_id: 100001, order: [{ identifier: 'main', enabled: true }, { identifier: 'chatHistory', enabled: true }] }],
        }
        : null),
    };
    const sb = createPhoneSandbox({ hostPresetManager: fakePm });
    const avail = sb.phone.getAvailablePresets();
    assert.equal(avail.loaded, '我的酒馆聊天预设');
    assert.equal(avail.names.length, 3);
    assert.ok(avail.names.includes('Gemini 3.0 专用'));

    // Settings tab displays the SillyTavern preset picker even in raw_main mode
    sb.phone.openPhone('settings');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    const allOpts = overlay.querySelectorAll('option').map(o => o.textContent);
    assert.ok(allOpts.some(t => t.includes('我的酒馆聊天预设')));
    assert.ok(allOpts.some(t => t.includes('Gemini 3.0 专用')));

    // 1-click load SillyTavern preset directly into Phone Preset Studio
    const loaded = sb.phone.readHostSillyTavernPreset('我的酒馆聊天预设');
    assert.equal(loaded.name, '我的酒馆聊天预设');
    assert.equal(loaded.max_tokens, 4096);
    assert.ok(loaded.prompts.some(b => b.content.includes('你正在扮演{{char}}')));
    sb.phone.destroy();
  });

  // 21. Regression v0.15.1/v0.15.2: WuWa-Style Chat Preset v3, ### 正文 Slicer & Third-Person CoT Auto-Retry
  await check('regression.wuwaChatPresetAndThirdPersonPlanAutoRetry', async () => {
    const sb = createPhoneSandbox();
    const defPreset = sb.phone.getActivePromptPreset();
    assert.equal(defPreset.schemaRev, 5);
    const joinedBlocks = defPreset.prompts.map(b => b.content).join('\n');
    assert.ok(joinedBlocks.includes('<RULE_XBW_Chat_Logic>'));
    assert.ok(joinedBlocks.includes('<perspective_limited>'));
    assert.ok(joinedBlocks.includes('空间与在场铁律'));
    assert.ok(joinedBlocks.includes('五档节奏结构'));
    // Must NOT include old parroted Ch1 spoiler/few-shot phrases
    assert.equal(joinedBlocks.includes('……不过晚上倒是有空'), false);

    // ### 正文 divider strips preamble CoT cleanly
    const sliced = sb.phone.stripThinkingAndMeta('一顿思考分析...\n### 正文\n<sms>喂 还在甲板磨蹭啊</sms><sms>快过来啦</sms>');
    assert.equal(sliced, '<sms>喂 还在甲板磨蹭啊</sms><sms>快过来啦</sms>');

    // Exact screenshot leak reproduction -> detected & automatically retried into real first-person Nia bubbles!
    let callCount = 0;
    sb.setLlmResponder(async () => {
      callCount += 1;
      if (callCount === 1) {
        return '尼娅与徐空已熟识，正值阿尔根特姆打捞前夕或刚整备完。尼娅性格嘴硬心软，语气放松带点傲娇，催促徐空别在打捞甲板磨蹭，顺便问问状态。';
      }
      return '<sms>喂 徐空！</sms><sms>还在打捞甲板磨蹭什么呢</sms><sms>船都要开了 没事吧你</sms>';
    });
    sb.phone.addContact('尼娅', { name: '尼娅' });
    const res = await sb.phone.requestPrivateReply('尼娅', { proactive: true });
    assert.equal(callCount, 2, 'must auto-retry once on detected third-person plan leak');
    assert.equal(res.added.length, 3);
    assert.equal(res.added[0].text, '喂 徐空！');
    assert.equal(res.added[1].text, '还在打捞甲板磨蹭什么呢');
    assert.equal(res.added.some(m => m.text.includes('尼娅性格嘴硬心软')), false);
    sb.phone.destroy();
  });

  // 22. Regression v0.15.2: SPreset reply_output Tool-Call Unwrap (OpenAI/Gemini/Claude) & Priority over Pre-Tool Preamble
  await check('regression.spresetReplyOutputUnwrapAndPriority', () => {
    const sb = createPhoneSandbox();
    const screenshot4Preamble = '刚打捞分拣完，尼娅给徐空发终端消息，叫他别在甲板上傻站着吹风，或者催他看战利品。结合第一章节点和两人的信任度，语气自然熟稔带点傲娇关切。';
    const openaiResp = {
      choices: [{
        index: 0,
        finish_reason: 'tool_calls',
        message: {
          role: 'assistant',
          content: screenshot4Preamble,
          tool_calls: [
            { id: 'c0', type: 'function', function: { name: 'context', arguments: '{"query":"sync"}' } },
            { id: 'c1', type: 'function', function: { name: 'reply_output', arguments: JSON.stringify({ content: '<sms>喂 货箱都分完了</sms>\n<sms>还在甲板上吹什么风呢</sms>\n<elapsed>1</elapsed>' }) } },
          ],
        },
      }],
    };
    // 1. Direct OpenAI custom_api extraction prioritizes reply_output over untagged pre-tool preamble!
    const directOut = sb.phone.extractOpenAiResponseText(openaiResp);
    assert.ok(directOut.includes('<sms>喂 货箱都分完了</sms>'));
    assert.equal(directOut.includes('结合第一章节点'), false);

    // 2. Scoped SPreset JSON unwrap rewrites choices[0].message.content with <xbw_tool_out>, clears tool_calls, and strips preamble!
    const dbg = {};
    const rewritten = sb.phone.rewritePhoneToolCallJsonPayload(openaiResp, dbg);
    assert.equal(dbg.unwrapped, true);
    assert.equal(dbg.protocol, 'openai-json');
    assert.equal(rewritten.choices[0].finish_reason, 'stop');
    assert.equal(rewritten.choices[0].message.tool_calls, undefined);
    const parsed = sb.phone.parseAiSmsItems(rewritten.choices[0].message.content, [], { prefill: '<sms>', stripThinking: true });
    assert.equal(parsed.usedPlainFallback, false);
    assert.equal(parsed.items.length, 2);
    assert.equal(parsed.items[0].text, '喂 货箱都分完了');
    assert.equal(parsed.items[1].text, '还在甲板上吹什么风呢');
    assert.equal(parsed.elapsedMinutes, 1);

    // 3. Gemini native functionCall & Claude native tool_use unwrapping
    const gemDbg = {};
    const gemRewritten = sb.phone.rewritePhoneToolCallJsonPayload({
      candidates: [{ content: { parts: [{ text: screenshot4Preamble }, { functionCall: { name: 'reply_output', args: { content: '<sms>快过来搭把手</sms>' } } }] } }],
    }, gemDbg);
    assert.equal(gemDbg.protocol, 'gemini-json');
    assert.ok(gemRewritten.candidates[0].content.parts.some(p => String(p.text || '').includes('<xbw_tool_out>')));

    const claudeDbg = {};
    const claudeRewritten = sb.phone.rewritePhoneToolCallJsonPayload({
      stop_reason: 'tool_use',
      content: [{ type: 'text', text: screenshot4Preamble }, { type: 'tool_use', name: 'mie_reply', input: { content: '<sms>别发呆啦</sms>' } }],
    }, claudeDbg);
    assert.equal(claudeDbg.protocol, 'claude-json');
    assert.equal(claudeRewritten.stop_reason, 'end_turn');
    sb.phone.destroy();
  });

  // 23. Regression v0.15.2: Enhanced looksLikeThirdPersonPlan, Prefill Guard & SPreset Preset Import Sanitization
  await check('regression.thirdPersonDetectionAndSpresetPresetImport', () => {
    const sb = createPhoneSandbox();
    const s4 = '刚打捞分拣完，尼娅给徐空发终端消息，叫他别在甲板上傻站着吹风，或者催他看战利品。结合第一章节点和两人的信任度，语气自然熟稔带点傲娇关切。';
    const sVar = '面对徐空突如其来的亲昵称呼，尼娅表面炸毛吐槽但心里其实并不排斥，回复时带点害羞和傲娇。';
    const sMeta = '【构思】先吐槽徐空乱叫，再提醒他去清点货物。';
    assert.equal(sb.phone.looksLikeThirdPersonPlan(s4, '尼娅', '徐空'), true);
    assert.equal(sb.phone.looksLikeThirdPersonPlan(sVar, '尼娅', '徐空'), true);
    assert.equal(sb.phone.looksLikeThirdPersonPlan(sMeta, '尼娅', '徐空'), true);
    // Genuine 1st-person messages must NEVER be falsely flagged
    assert.equal(sb.phone.looksLikeThirdPersonPlan('刚分拣完货，大家都在甲板上吹风休息，你们快进来', '尼娅', '徐空'), false);
    assert.equal(sb.phone.looksLikeThirdPersonPlan('喂 忙完了就赶紧过来', '尼娅', '徐空'), false);

    // Prefill guard: NEVER slap <sms> onto a leaked 3rd-person plan without </sms>
    const notWrapped = sb.phone.stripThinkingAndMeta(s4, { prefill: '<sms>', stripThinking: true });
    assert.equal(notWrapped.startsWith('<sms>'), false);

    // Import an SPreset-style SillyTavern preset JSON -> cleans control tags, deduplicates markers, fixes chatHistory role & auto-injects <sms> macros
    const spresetSample = {
      name: 'SPreset测试预设',
      temperature: 1.0,
      top_p: 0.88,
      openai_max_tokens: 8192,
      extensions: { SPreset: { ToolBindings: { fw_lastmessage_0002: { enabled: true } } } },
      prompts: [
        { identifier: 'fw_marker_0001', name: '工具初始化', role: 'system', content: '{{trim}}<|sep|><|merge|>必须调用 reply_output <run_tool_replacement>', enabled: true },
        { identifier: 'route_noise', name: '🍔防路由', role: 'system', content: '{{roll::1d999999}} {{random::↑::↓}}', enabled: true },
        { identifier: 'worldInfoBefore', name: 'WI Before', marker: true },
        { identifier: 'charDescription', name: 'Char Desc', marker: true },
        { identifier: 'charPersonality', name: 'Char Pers', marker: true },
        { identifier: 'worldInfoAfter', name: 'WI After', marker: true },
        { identifier: 'chatHistory', name: 'Chat History', marker: true },
        { identifier: 'a9291291', name: '🧷卡原生思维链-非预填充-用户', role: 'user', content: '<think>\nResponding budget exceeded.\n</think>', enabled: true },
        { identifier: 'fw_lastmessage_0002', name: '末尾工具绑定', role: 'system', content: '<<<|catgodml|setLastMessage:{{lastUserMessage}}>>>', enabled: true },
      ],
      prompt_order: [{
        character_id: 100001,
        order: [
          { identifier: 'fw_marker_0001', enabled: true },
          { identifier: 'route_noise', enabled: true },
          { identifier: 'worldInfoBefore', enabled: true },
          { identifier: 'charDescription', enabled: true },
          { identifier: 'charPersonality', enabled: true },
          { identifier: 'worldInfoAfter', enabled: true },
          { identifier: 'chatHistory', enabled: true },
          { identifier: 'a9291291', enabled: true },
          { identifier: 'fw_lastmessage_0002', enabled: true },
        ],
      }],
    };
    const imported = sb.phone.importPromptPresetJson(JSON.stringify(spresetSample));
    const enabledBlocks = imported.prompts.filter(b => b.enabled !== false);
    const enabledText = enabledBlocks.map(b => b.content).join('\n');
    // Deduped world_context & char_profile (1 each)
    assert.equal((enabledText.match(/\{\{world_context\}\}/g) || []).length, 1);
    assert.equal((enabledText.match(/\{\{char_profile\}\}/g) || []).length, 1);
    // chatHistory fixed to role 'user'
    const chatBlk = enabledBlocks.find(b => b.id === 'chatHistory');
    assert.ok(chatBlk && chatBlk.role === 'user');
    // Missing essential phone macros auto-injected
    assert.ok(enabledText.includes('{{format_rules}}'));
    assert.ok(enabledText.includes('{{sticker_hint}}'));
    assert.ok(enabledText.includes('{{thinking_protocol_hint}}'));
    // Zero SPreset control-token residue in enabled blocks
    assert.equal(/<run_tool_replacement>|catgodml|<\|sep\|>|<\|merge\|>|Responding budget exceeded/.test(enabledText), false);
    sb.phone.destroy();
  });

  // 24. Regression v0.15.2: QQ/Feixun Flat Layout (No Box-in-Box), Non-Wrapping Buttons & 1-Line Contact Subtitles
  await check('regression.qqFlatListNoBoxInBoxAndButtons', () => {
    const sb = createPhoneSandbox();
    // CSS enforces non-wrapping buttons & flush borderless list rows
    assert.ok(phoneSrc.includes('.xbw-p-icon-btn{') && phoneSrc.includes('white-space:nowrap;flex-shrink:0'));
    assert.ok(phoneSrc.includes('.xbw-p-scroll.is-flush{padding:0;gap:0}'));
    assert.ok(phoneSrc.includes('.xbw-p-list-item{position:relative;width:100%;text-align:left;border:none;border-radius:0;background:transparent;'));
    assert.ok(phoneSrc.includes('.xbw-p-flat-row{position:relative;width:100%;'));
    assert.ok(phoneSrc.includes('.xbw-p-row-actions{flex:none;flex-shrink:0;display:inline-flex;align-items:center;gap:6px;flex-wrap:nowrap}'));

    // Long lore bio is cleanly clamped to a short single-line subtitle in list rows
    const longBio = '尼娅是出身古尔莫特的刃使与伊拉打捞队成员，表面刻薄，实际重视同伴。她把多罗马克视为家人，对自己的出身和过去有强烈防御。原是古尔莫蒂剑主。';
    const shortSub = sb.phone.formatShortContactSubtitle(longBio);
    assert.ok(shortSub.length <= 29, `short subtitle should be compact, got ${shortSub.length}`);
    assert.equal(shortSub.includes('原是古尔莫蒂剑主'), false);

    sb.phone.addContact('XB2-CHAR-NIA-001', { name: '尼娅', identity: longBio, workId: 'xb2' });
    sb.phone.openPhone('contacts');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    const flushScroll = overlay.querySelector('.xbw-p-scroll.is-flush');
    assert.ok(flushScroll, 'contacts tab must use flush flat container');
    const flatRows = overlay.querySelectorAll('.xbw-p-flat-row');
    assert.ok(flatRows.length >= 1, 'contacts must render in flush .xbw-p-flat-row without card-in-card');
    const rowBtns = overlay.querySelectorAll('.xbw-p-flat-row .xbw-p-row-actions button').map(b => b.textContent);
    assert.ok(rowBtns.includes('发消息') && rowBtns.includes('编辑'), 'added contact row must render compact 发消息 + 编辑 horizontal actions');
    sb.phone.destroy();
  });

  // 25. v0.18.0: Streamlined 1+3 Economy (信用点 + 诺彭金币/以太结晶/起源碎片) & Real-Estate-Only Assets Schema
  await check('v0180.streamlined1Plus3EconomyAndRealEstateAssetsSchema', () => {
    const zodSrc = fs.readFileSync(path.join(ROOT, 'src', 'scripts', '03-Zod.js'), 'utf8');
    const initVarSrc = fs.readFileSync(path.join(ROOT, 'src', 'worldbook', 'system', '0004_InitVar.md'), 'utf8');
    const openingSrc = fs.readFileSync(path.join(ROOT, 'src', 'scripts', '01-XBW_Opening.js'), 'utf8');
    const consoleSrc = fs.readFileSync(path.join(ROOT, 'src', 'scripts', '02-XBW_Console.js'), 'utf8');

    // Schema & InitVar & Opening alignment for v0.18.0 1+3 currencies, Babel loadouts & real-estate-only 资产
    assert.ok(zodSrc.includes('资金值') && zodSrc.includes('硬通货Schema') && zodSrc.includes('不动产资产条目') && zodSrc.includes('起源碎片') && zodSrc.includes('初始装备已载入'));
    assert.ok(initVarSrc.includes(`卡版本: '${CARD_VERSION}'`) && initVarSrc.includes('诺彭金币: 0') && initVarSrc.includes('以太结晶: 0') && initVarSrc.includes('起源碎片: 10') && initVarSrc.includes('资产: {}'));
    assert.ok(openingSrc.includes(`const BUILD = '${CARD_VERSION}'`) && openingSrc.includes('起源碎片: 10') && openingSrc.includes('资产: {}'));
    assert.ok(consoleSrc.includes("['inventory', '🎒', '背包']") && consoleSrc.includes('CURRENCY_CATALOG') && consoleSrc.includes('buildRealEstateAssets'));
    assert.ok(consoleSrc.includes('transferCurrencyBetweenCharacters') && consoleSrc.includes('toggleInventoryItemEquipped'));

    // Unified 信用点 across ALL 7 works (XB2 and XBX both return 信用点!) + 3 hard currencies readable
    const sbXb2 = createPhoneSandbox({ initialStatData: { 世界: { 大版本: 'XB2', 作品ID: 'xb2' } } });
    assert.equal(sbXb2.phone.getPhoneCurrencyUnit(), '信用点');
    assert.equal(sbXb2.phone.getLiveCharacterBalance('__player__', null, '信用点'), 1500);
    assert.equal(sbXb2.phone.getLiveCharacterBalance('__player__', null, '诺彭金币'), 5);
    assert.equal(sbXb2.phone.getLiveCharacterBalance('__player__', null, '以太结晶'), 12);
    assert.equal(sbXb2.phone.getLiveCharacterBalance('__player__', null, '起源碎片'), 10);
    assert.equal(sbXb2.phone.getLiveCharacterBalance('尼娅', null, '信用点'), 420);
    assert.equal(sbXb2.phone.getLiveCharacterBalance('尼娅', null, '诺彭金币'), 3);
    sbXb2.phone.destroy();

    const sbXbx = createPhoneSandbox({ initialStatData: { 世界: { 大版本: '异度之刃X', 作品ID: 'xbx' } } });
    assert.equal(sbXbx.phone.getPhoneCurrencyUnit(), '信用点');
    sbXbx.phone.destroy();
  });

  // 26. v0.18.0: Status Bar Master-Detail Split Inventory UI, Compact 1+3 Coins, Search, Inspector & Real-Estate-Only Assets
  await check('v0180.statusBarMasterDetailInventoryAndRealEstateUi', async () => {
    const { doc } = createMockDom();
    const consoleCode = fs.readFileSync(path.join(ROOT, 'src', 'scripts', '02-XBW_Console.js'), 'utf8');
    const statState = {
      元数据: { schema版本: 3, 卡版本: '0.18.0', 身份锁定: true, 最后更新: '0001-01-02 18:30' },
      身份: {
        姓名: '雷克斯',
        性别与代词: '男',
        年龄或外观年龄: 15,
        种族或出身: '云海打捞员',
        身份来历: '原著主角',
        阵营: '阿伐利缇亚',
        生死状态: '存活',
        所在地点: '阿尔斯特·阿伐利缇亚商会',
        当前目标: '前往乐园',
        外观与衣着: { 外貌: '', 上装: '', 下装: '', 饰品: '', 其他: '' },
        已知信息: {},
        当前关系标签: {},
      },
      世界: { 作品ID: 'xb2', 大版本: '异度之刃2', 小版本: 'v0.18.0', 章节号: 1, 章节名: '第一章', 地点: { id: 'loc-1', 显示名: '阿尔斯特·阿伐利缇亚商会' }, 时间点: '0001-01-02 18:30', 模式: '主线' },
      剧情状态: { 当前事件: 'EVT-1', 当前节点: 'N1', 下一节点: 'N2', 上一事件: '', 长期目标: '前往乐园', 剧情触发器: {} },
      持有: {
        金钱: 2400,
        硬通货: { 诺彭金币: 4, 以太结晶: 18, 起源碎片: 12 },
        装备: {
          打捞员护目镜: { 显示名: '打捞员护目镜', 品质: '精良', 类型: '饰品', 位置: '头部', 数量: 1, 描述: '云海潜航护目', 估值: 450, 标签: ['打捞装备', '护目'], 已装备: true },
          天之圣杯大剑: { 显示名: '天之圣杯大剑', 品质: '神话', 类型: '大剑', 位置: '主武器', 数量: 1, 描述: '焰之圣杯共鸣巨剑', 估值: 0, 标签: ['天之圣杯', '火属性'], 效果: { 火焰斩击: '附带高热以太爆裂伤害' }, 已装备: true },
        },
        背包: {
          恢复药瓶: { 显示名: '恢复药瓶', 品质: '普通', 类型: '消耗品', 位置: '', 数量: 3, 描述: '回复体力', 标签: ['回复'], 已装备: false },
        },
        素材: {
          黄金齿轮: { 显示名: '黄金齿轮', 品质: '稀有', 类型: '材料', 位置: '', 数量: 5, 描述: '打捞换钱', 标签: ['古物'], 已装备: false },
        },
        资产: {
          托里格镇木屋: { 显示名: '托里格镇二层木屋', 类型: '住房', 位置: '古拉·托里格镇', 状态: '自住/完好', 描述: '附带小厨房与工作台的长租屋', 估值: 12000, 标签: ['安全屋'] },
          云海打捞小艇: { 显示名: '轻型云海打捞艇', 类型: '载具', 位置: '阿伐利缇亚港3号泊位', 状态: '可出航', 描述: '装备简易卷扬机与声呐', 估值: 28000, 标签: ['载具', '打捞'] },
        },
        _收支账本: ['[0001-01-02 18:10] 打捞分红 (+900 信用点)｜终端已结算'],
      },
      角色状态: {
        'XB2-CHAR-NIA-001': {
          显示名: '尼娅',
          性别: '女',
          身份标签: '古拉御刃者',
          阵营: '伊拉打捞队',
          好感度: 62,
          _关系阶段: '友善',
          信任度: 70,
          _信任阶段: '深度信赖',
          情欲度: 12,
          _情欲阶段: '平静克制',
          当前在场: true,
          生死状态: '存活',
          金钱: 680,
          硬通货: { 诺彭金币: 2, 以太结晶: 6, 起源碎片: 1 },
          背包: {
            装备: { 双环刃: { 显示名: '双环刃', 品质: '稀有', 类型: '武器', 位置: '主武器', 数量: 1, 描述: '水属性环刃武器', 已装备: true } },
            背包: { 古拉烤鱼便当: { 显示名: '古拉烤鱼便当', 品质: '精良', 类型: '消耗品', 位置: '', 数量: 1, 描述: '回复体力', 已装备: false } },
            素材: { 以太矿石: '用于调合恢复药' },
          },
          资产: {
            托里格药草铺股份: { 显示名: '托里格药草小铺', 类型: '店铺', 位置: '托里格镇市集', 状态: '营业中', 描述: '与镇民合营的草药摊位', 估值: 6500 },
          },
        },
      },
    };
    const transferClicks = [];
    const mvuBox = { stat_data: statState };
    const winObj = {
      document: doc,
      innerWidth: 1280,
      innerHeight: 800,
      localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
      SillyTavern: mockTavernWithMessage('test-console-inv', mvuBox),
      Mvu: {
        getMvuData: () => mvuBox,
        replaceMvuData: async next => { mvuBox.stat_data = next.stat_data; return true; },
      },
      __XBW_PHONE__: {
        openPhoneTransferTo: (id, name) => { transferClicks.push({ id, name }); return true; },
      },
      toastr: { info: () => {}, warning: () => {}, error: () => {} },
      setTimeout: fn => { fn(); return 1; },
      clearTimeout: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      HTMLImageElement: class {},
    };
    winObj.window = winObj;
    winObj.parent = winObj;
    winObj.top = winObj;

    // Minimal DOM shell representing hydrated v3 status bar root
    const statusRoot = doc._createEl('div');
    statusRoot.className = 'xbw-status-root';
    statusRoot.dataset.xbwLayout = 'v3';
    const scrollWrap = doc._createEl('div');
    scrollWrap.className = 'xbw-status-scroll';
    const mkStub = (tag, cls, attrs = {}) => {
      const n = doc._createEl(tag);
      if (cls) n.className = cls;
      Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
      return n;
    };
    scrollWrap.append(
      mkStub('div', 'xbw-status-relation-rail', { 'data-field': 'relationRail' }),
      mkStub('div', '', { 'data-field': 'presentThoughts' }),
      mkStub('img', 'xbw-status-portrait-image', { 'data-field': 'portrait' }),
      mkStub('img', 'xbw-status-avatar-image', { 'data-field': 'avatar' }),
      mkStub('button', 'xbw-status-ui-toggle', { 'data-xbw-status-action': 'toggle-ui' }),
      mkStub('button', 'xbw-status-ui-restore', { 'data-xbw-status-action': 'toggle-ui' }),
      mkStub('button', '', { 'data-xbw-status-action': 'cycle-avatar' }),
      mkStub('button', '', { 'data-xbw-status-action': 'cycle-portrait' }),
      mkStub('button', '', { 'data-xbw-status-action': 'toggle-collapse' }),
    );
    const panes = doc._createEl('div');
    panes.className = 'xbw-status-panes';
    const playerPane = doc._createEl('section');
    playerPane.className = 'xbw-status-pane';
    playerPane.dataset.xbwPane = 'player';
    const playerSec = doc._createEl('section');
    playerSec.className = 'xbw-status-section';
    const playerH4 = doc._createEl('h4');
    playerH4.textContent = '财产';
    const playerHoldings = doc._createEl('div');
    playerHoldings.dataset.field = 'playerHoldings';
    playerSec.append(playerH4, playerHoldings);
    playerPane.append(playerSec);

    const statusPane = doc._createEl('section');
    statusPane.className = 'xbw-status-pane';
    statusPane.dataset.xbwPane = 'status';
    const carriedSec = doc._createEl('section');
    carriedSec.className = 'xbw-status-section';
    const carriedH4 = doc._createEl('h4');
    carriedH4.textContent = '携带物品';
    const carriedEl = doc._createEl('div');
    carriedEl.dataset.field = 'carriedItems';
    carriedSec.append(carriedH4, carriedEl);
    statusPane.append(carriedSec);
    panes.append(playerPane, statusPane);
    scrollWrap.append(panes);

    const footer = doc._createEl('div');
    footer.className = 'xbw-status-footer';
    ['player', 'status', 'story', 'bonds', 'actions'].forEach(tabId => {
      const btn = doc._createEl('button');
      btn.className = 'xbw-status-tab';
      btn.dataset.xbwTab = tabId;
      footer.append(btn);
    });
    statusRoot.append(scrollWrap, footer);
    doc.body.appendChild(statusRoot);

    const cSandbox = {
      window: winObj,
      document: doc,
      globalThis: winObj,
      console,
      Math, Date, Set, Map, JSON, Number, String, Array, Object, RegExp, Error, Promise, URL, WeakSet,
      setTimeout: winObj.setTimeout,
      clearTimeout: () => {},
      Mvu: winObj.Mvu,
      SillyTavern: winObj.SillyTavern,
      getCharData: () => ({ name: 'XenobladeWorld', data: { character_book: { entries: [] } } }),
      getWorldbookNames: () => ['XenobladeWorld'],
      getCharWorldbookNames: () => ({ primary: 'XenobladeWorld', additional: [] }),
      getWorldbook: async () => [],
      getLastMessageId: () => 0,
      eventOn: () => {},
      appendInexistentScriptButtons: () => {},
      getButtonEvent: n => n,
    };
    vm.runInNewContext(consoleCode, cSandbox, { filename: '02-XBW_Console.js' });
    await new Promise(r => setTimeout(r, 30));

    const con = winObj.__XBW_CONSOLE__;
    assert.ok(con, 'XBW_CONSOLE should boot cleanly');
    assert.equal(con.getCurrencyUnit(statState), '信用点');
    assert.equal(con.getCharacterCurrency('__player__', '信用点', statState), 2400);
    assert.equal(con.getCharacterCurrency('__player__', '诺彭金币', statState), 4);
    assert.equal(con.getCharacterCurrency('__player__', '以太结晶', statState), 18);
    assert.equal(con.getCharacterCurrency('__player__', '起源碎片', statState), 12);
    assert.equal(con.getCharacterCurrency('XB2-CHAR-NIA-001', '信用点', statState), 680);

    // Models & real-estate-only assets check
    const models = con.getCharacterModels(statState);
    const playerMod = models.find(m => m.isPlayer);
    const niaMod = models.find(m => m.id === 'XB2-CHAR-NIA-001');
    assert.equal(playerMod.money, 2400);
    assert.equal(playerMod.wallet.起源碎片, 12);
    assert.equal(playerMod.inventory.装备.length, 2);
    assert.equal(playerMod.inventory.背包.length, 1);
    assert.equal(playerMod.inventory.素材.length, 1);
    assert.equal(playerMod.assets.length, 2, 'player should have 2 real-estate assets (住房 + 载具)');
    assert.ok(playerMod.assets.every(a => ['住房', '店铺', '载具'].includes(a.subType)));
    assert.equal(niaMod.assets.length, 1, 'Nia should have 1 real-estate asset (店铺)');
    assert.equal(niaMod.inventory.装备.length, 1, 'Nia 装备 should include 双环刃');

    // Render onto statusRoot and verify compact 1+3 coins & Master-Detail inventory pane
    con.refreshStatusBars(statState, { forceRender: true, targetRoot: statusRoot });
    assert.ok(statusRoot.querySelector('[data-xbw-tab="inventory"]'), 'inventory tab must be dynamically injected');
    assert.equal(footer.querySelectorAll('[data-xbw-tab]').length, 6);
    assert.equal(playerH4.textContent, '资金与背包');
    assert.equal(carriedH4.textContent, '资金与背包');
    // Compact coins in player widget (no bloated gold banner)
    assert.ok(playerHoldings.textContent.includes('2,400 信用点'));
    assert.ok(playerHoldings.textContent.includes('诺彭金'));
    assert.ok(playerHoldings.textContent.includes('起源片'));
    assert.equal(playerHoldings.querySelector('[data-xbw-status-action="open-phone-transfer"]'), null);
    const npcTxBtn = carriedEl.querySelector('[data-xbw-status-action="open-phone-transfer"]');
    assert.ok(npcTxBtn, 'NPC status wallet strip must render compact 转账 button');
    npcTxBtn.click();
    assert.equal(transferClicks.length, 1);
    assert.equal(transferClicks[0].id, 'XB2-CHAR-NIA-001');

    // Inspect Master-Detail Inventory Pane: subtabs [🎒 背包], [🛡️ 装备], [🏛️ 资产] + search + right inspector
    const invPane = statusRoot.querySelector('[data-xbw-pane="inventory"]');
    assert.ok(invPane.querySelector('.xbw-inv-shell'), 'must render Master-Detail .xbw-inv-shell');
    assert.ok(invPane.querySelector('[data-xbw-inv-subtab="bag"]'));
    assert.ok(invPane.querySelector('[data-xbw-inv-subtab="equip"]'));
    assert.ok(invPane.querySelector('[data-xbw-inv-subtab="assets"]'));
    assert.ok(invPane.querySelector('.xbw-inv-wallet-inline').textContent.includes('2,400 信用点'));
    assert.ok(invPane.querySelector('.xbw-inv-detail'), 'right-hand sticky detail inspector must render');

    // Search filter by keyword '圣杯' -> narrows left list & updates right inspector
    const searchIn = invPane.querySelector('[data-xbw-inv-search]');
    assert.ok(searchIn, 'search bar must render');
    searchIn.value = '圣杯';
    searchIn.dispatchEvent({ type: 'input', target: searchIn });
    const rowsAfterSearch = invPane.querySelectorAll('.xbw-inv-row');
    assert.equal(rowsAfterSearch.length, 1);
    assert.ok(rowsAfterSearch[0].textContent.includes('天之圣杯大剑'));
    const detailText = invPane.querySelector('.xbw-inv-detail').textContent;
    assert.ok(detailText.includes('神话') && detailText.includes('火焰斩击'));

    // Toggle Star ★ and Equip/Unequip directly from detail inspector!
    const starBtn = invPane.querySelector('[data-xbw-inv-star]');
    assert.ok(starBtn);
    starBtn.click();
    assert.equal(invPane.querySelector('[data-xbw-inv-star]').classList.contains('is-on'), true);
    const equipBtn = invPane.querySelector('[data-xbw-inv-equip-toggle]');
    assert.ok(equipBtn);
    assert.equal(equipBtn.textContent, '卸下');
    equipBtn.click();
    await new Promise(r => setTimeout(r, 15));
    assert.equal(mvuBox.stat_data.持有.装备.天之圣杯大剑, undefined, 'unequipped weapon should move out of 装备');
    assert.equal(mvuBox.stat_data.持有.背包.天之圣杯大剑?.已装备, false, 'unequipped weapon should land in 背包 with 已装备:false');

    // Clear search and switch to 🏛️ 资产 subtab -> ONLY real estate (住房/载具) + Player ledger!
    const searchIn2 = invPane.querySelector('[data-xbw-inv-search]');
    searchIn2.value = '';
    searchIn2.dispatchEvent({ type: 'input', target: searchIn2 });
    invPane.querySelector('[data-xbw-inv-subtab="assets"]').click();
    assert.ok(invPane.textContent.includes('托里格镇二层木屋'));
    assert.ok(invPane.textContent.includes('轻型云海打捞艇'));
    assert.ok(invPane.textContent.includes('打捞分红 (+900 信用点)'), 'player 资产 subtab should display ledger');
    assert.equal(invPane.textContent.includes('恢复药瓶'), false, 'consumables must NOT appear in 资产');

    // Switch owner to Nia -> verify Nia's 店铺 real estate & 装备 tab
    invPane.querySelector('[data-xbw-inv-owner="XB2-CHAR-NIA-001"]').click();
    assert.ok(invPane.textContent.includes('托里格药草小铺'));
    invPane.querySelector('[data-xbw-inv-subtab="equip"]').click();
    assert.ok(invPane.textContent.includes('双环刃'));
    assert.equal(invPane.textContent.includes('古拉烤鱼便当'), false);
  });

  // 27. v0.16.0/v0.17.0: Phone Bidirectional Chat Transfers (Escrow, Accept, Refund, NPC->Player Card & Status Bar Bridge)
  await check('v0160.phoneBidirectionalChatTransfersAndEscrow', async () => {
    const sb = createPhoneSandbox();
    sb.setLlmResponder(async opts => {
      const u = String(opts.user_input || '');
      if (u.includes('最新主线近况') || u.includes('主动发') || u.includes('主动给')) {
        return '<sms>刚分完打捞报酬 这是你的那份</sms>\n<transfer amount="250" note="打捞分红"/>';
      }
      if (u.includes('强塞零花钱')) {
        return '<sms>谁要你的钱啊 自己留着用！</sms>\n{{refund_transfer}}';
      }
      return '<sms>行吧 这笔钱我先收着 回头多买几瓶药</sms>\n{{accept_transfer}}';
    });
    sb.phone.addContact('尼娅', { name: '尼娅' });

    // 1. Insufficient funds cleanly rejected
    const broke = await sb.phone.sendChatTransfer('dm:尼娅', { amount: 99999, note: '太多了', triggerAi: false });
    assert.equal(broke.ok, false);
    assert.ok(broke.error.includes('余额不足'));
    assert.equal(sb.phone.getLiveCharacterBalance('__player__'), 1500);
    assert.equal(sb.phone.getState().chats['尼娅'].messages.length, 0);

    // 2. Player -> NPC escrow send + AI {{accept_transfer}} settlement
    const sentOk = await sb.phone.sendChatTransfer('dm:尼娅', { amount: 200, note: '买恢复药', triggerAi: true });
    assert.equal(sentOk.ok, true);
    assert.equal(sb.phone.getLiveCharacterBalance('__player__'), 1300, 'player should drop 1500 -> 1300');
    assert.equal(sb.phone.getLiveCharacterBalance('尼娅'), 620, 'Nia should rise 420 -> 620 after {{accept_transfer}}');
    const st1 = sb.phone.getState();
    const txMsg1 = st1.chats['尼娅'].messages.find(m => m.id === sentOk.message.id);
    assert.equal(txMsg1.transfer.status, 'accepted');
    assert.equal(txMsg1.transfer.currencyId, '信用点');
    assert.ok(txMsg1.text.includes('信用点') && txMsg1.text.includes('已收款'));
    assert.ok(sb.statData.持有._收支账本.some(l => l.includes('终端已结算')));
    // Double-settle guard must reject cleanly
    const dupSettle = await sb.phone.settleChatTransfer('dm:尼娅', txMsg1.id, 'refund');
    assert.equal(dupSettle.ok, false);
    assert.equal(dupSettle.alreadySettled, true);
    assert.equal(sb.phone.getLiveCharacterBalance('__player__'), 1300);

    // 3. Player -> NPC send + AI {{refund_transfer}} restores full escrow to Player
    const sentRef = await sb.phone.sendChatTransfer('dm:尼娅', { amount: 300, note: '强塞零花钱', triggerAi: true });
    assert.equal(sentRef.ok, true);
    assert.equal(sb.phone.getLiveCharacterBalance('__player__'), 1300, 'refunded transfer must restore player to 1300');
    assert.equal(sb.phone.getLiveCharacterBalance('尼娅'), 620, 'Nia balance must remain 620 on refund');
    const txMsg2 = sb.phone.getState().chats['尼娅'].messages.find(m => m.id === sentRef.message.id);
    assert.equal(txMsg2.transfer.status, 'refunded');

    // 4. NPC -> Player <transfer amount="250" note="打捞分红"/> renders interactive card & settles on click
    const incomingRes = await sb.phone.requestPrivateReply('尼娅', { proactive: true });
    const incomingTx = incomingRes.added.find(m => m.type === 'transfer');
    assert.ok(incomingTx, 'AI <transfer/> tag should create incoming transfer message');
    assert.equal(incomingTx.transfer.amount, 250);
    assert.equal(incomingTx.transfer.currencyId, '信用点');
    assert.equal(incomingTx.transfer.status, 'pending');

    // Open chat & verify orange transfer card + accept button in DOM
    sb.phone.openPhoneToChat('dm:尼娅');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    const pendingCard = overlay.querySelector(`.xbw-p-transfer-card[data-tx-status="pending"]`);
    assert.ok(pendingCard, 'pending incoming transfer card must render');
    const acceptBtn = pendingCard.querySelector('[data-xbw-tx-action="accept"]');
    assert.ok(acceptBtn, 'pending incoming transfer card must show 确认收款 button');
    acceptBtn.click();
    await new Promise(r => setTimeout(r, 20));
    assert.equal(sb.phone.getLiveCharacterBalance('__player__'), 1550, 'player should rise 1300 -> 1550');
    assert.equal(sb.phone.getLiveCharacterBalance('尼娅'), 370, 'Nia should drop 620 -> 370');
    const settledIncoming = sb.phone.getState().chats['尼娅'].messages.find(m => m.id === incomingTx.id);
    assert.equal(settledIncoming.transfer.status, 'accepted');

    // 5. openPhoneTransferTo() bridge opens transfer composer sheet directly with live balances
    assert.equal(sb.phone.openPhoneTransferTo('尼娅', '尼娅'), true);
    assert.ok(overlay.textContent.includes('发起以太汇款'));
    assert.ok(overlay.textContent.includes('1,550 信用点'));
    assert.ok(overlay.textContent.includes('370 信用点'));

    // Returning from the dedicated transfer page restores the original chat and the + drawer.
    overlay.querySelector('.xbw-p-tx-head button[aria-label="返回"]').click();
    const plusBtn = overlay.querySelector('.xbw-p-composer-row button[aria-label="展开媒体功能"]');
    assert.ok(plusBtn);
    plusBtn.click();
    assert.ok(overlay.querySelector('.xbw-p-plus-drawer').textContent.includes('转账'));
    sb.phone.destroy();
  });

  // 28. v0.17.0: 4-Currency Phone Transfers (诺彭金币/以太结晶/起源碎片) & Origin Shard Gacha MVU Sync
  await check('v0170.phoneFourCurrencyTransferAndOriginShardGacha', async () => {
    const sb = createPhoneSandbox();
    sb.phone.setGachaEnabled(true);
    sb.setLlmResponder(async opts => {
      const u = String(opts.user_input || '');
      if (u.includes('TRIGGER_NPC_ETHER_GIFT')) {
        return '<sms>刚整理完仓库，先分你几块高纯度以太结晶</sms>\n<transfer currency="以太结晶" amount="3" note="锻造支援"/>';
      }
      return '<sms>这么贵重的东西可真舍得给啊，我先收好</sms>\n{{accept_transfer}}';
    });
    sb.phone.addContact('尼娅', { name: '尼娅' });

    // 1. Transfer 诺彭金币 (Player 5 -> 3, Nia 3 -> 5)
    const noponTx = await sb.phone.sendChatTransfer('dm:尼娅', { currencyId: '诺彭金币', amount: 2, note: '买图纸', triggerAi: true });
    assert.equal(noponTx.ok, true);
    assert.equal(noponTx.currencyId, '诺彭金币');
    assert.equal(sb.phone.getLiveCharacterBalance('__player__', null, '诺彭金币'), 3);
    assert.equal(sb.phone.getLiveCharacterBalance('尼娅', null, '诺彭金币'), 5);
    assert.ok(noponTx.message.text.includes('2 诺彭金币'));

    // 2. NPC sends <transfer currency="以太结晶" amount="3" note="锻造支援"/> -> Player clicks accept (Player 12 -> 15, Nia 4 -> 1)
    const etherIncoming = await sb.phone.requestPrivateReply('尼娅', { batchHint: 'TRIGGER_NPC_ETHER_GIFT' });
    const etherMsg = etherIncoming.added.find(m => m.type === 'transfer');
    assert.ok(etherMsg && etherMsg.transfer.currencyId === '以太结晶' && etherMsg.transfer.amount === 3);
    const settled = await sb.phone.settleChatTransfer('dm:尼娅', etherMsg.id, 'accept');
    assert.equal(settled.ok, true);
    assert.equal(sb.phone.getLiveCharacterBalance('__player__', null, '以太结晶'), 15);
    assert.equal(sb.phone.getLiveCharacterBalance('尼娅', null, '以太结晶'), 1);

    // 3. Transfer 起源碎片 (Player 10 -> 7, Nia 2 -> 5) -> Gacha live shard counter immediately reflects 7!
    const shardTx = await sb.phone.sendChatTransfer('dm:尼娅', { currencyId: '起源碎片', amount: 3, note: '分你几片碎片', triggerAi: true });
    assert.equal(shardTx.ok, true);
    assert.equal(sb.phone.getLiveOriginShards(), 7);
    assert.equal(sb.phone.getLiveCharacterBalance('尼娅', null, '起源碎片'), 5);

    // 4. Transfer Composer UI renders 4 currency pills & switches presets dynamically
    sb.phone.openPhoneTransferTo('尼娅', '尼娅');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    assert.equal(overlay.querySelectorAll('[data-xbw-tx-currency]').length, 4);
    assert.ok(overlay.textContent.includes('500 信用点'));
    overlay.querySelector('[data-xbw-tx-currency="诺彭金币"]').click();
    assert.ok(overlay.textContent.includes('3 诺彭金币'));
    assert.ok(overlay.textContent.includes('5 诺彭金币'));
    assert.ok(overlay.textContent.includes('2 诺彭金币'));

    // 5. Gacha Tab shows live 起源碎片 (7), rejects 10-pull (needs 10), allows 1-pull (7 -> 6), and +测试补给 adds +15 (6 -> 21) with zero bag items!
    sb.phone.openPhone('gacha');
    assert.ok(overlay.textContent.includes('起源碎片：7'));
    const failTen = sb.phone.rollResonanceBatch({ count: 10, poolMode: 'alrest_blade' });
    assert.equal(failTen.ok, false);
    assert.ok(failTen.error.includes('起源碎片不足'));
    const pull1 = sb.phone.rollSingleResonance({ poolMode: 'alrest_blade', rng: () => 0.99 });
    assert.equal(pull1.ok, true);
    await pull1.mvuPromise;
    assert.equal(sb.phone.getLiveOriginShards(), 6);
    assert.equal(sb.statData.持有.硬通货.起源碎片, 6);
    // Drain remaining 6 shards -> next single pull must reject cleanly
    sb.statData.持有.硬通货.起源碎片 = 0;
    sb.phone.syncInventoryFromMvu();
    const failSingle = sb.phone.rollSingleResonance({ poolMode: 'alrest_blade' });
    assert.equal(failSingle.ok, false);
    assert.ok(failSingle.error.includes('起源碎片不足'));
    // Click + 测试补给 in Settings -> 开发者调试 -> +15 shards synced into MVU (0 -> 15) without adding boosters!
    sb.phone.openPhone('settings');
    const devToggleBtn = overlay.querySelectorAll('button').find(b => b.textContent.includes('展开调试'));
    assert.ok(devToggleBtn, 'Settings must contain collapsible 开发者调试 toggle');
    devToggleBtn.click();
    const supplyBtn = overlay.querySelectorAll('button').find(b => b.textContent.includes('测试补给'));
    assert.ok(supplyBtn && !supplyBtn.textContent.includes('增幅器'));
    supplyBtn.click();
    await new Promise(r => setTimeout(r, 15));
    assert.equal(sb.phone.getLiveOriginShards(), 15);
    assert.equal(sb.statData.持有.硬通货.起源碎片, 15);
    assert.deepEqual(sb.statData.持有.背包, {}, '+ 测试补给 must NOT write boosters into 持有.背包');
    sb.phone.destroy();
  });

  // 29. v0.18.0: All 110 Canon Characters Babel-Tower Starter Loadouts (<XML>+YAML) & One-Time Auto-Hydration (No Empty Opening Nia / No Respawn)
  async function createStarterEnvironment() {
    const { doc } = createMockDom();
    const consoleCode = fs.readFileSync(path.join(ROOT, 'src', 'scripts', '02-XBW_Console.js'), 'utf8');
    const niaWorldbookPath = path.join(ROOT, 'src', 'worldbook', 'xb2', 'char-pro', '0006_XB2-CHAR-NIA-001_尼娅.md');
    const niaWorldbookContent = fs.readFileSync(niaWorldbookPath, 'utf8');
    const niaLitePath = path.join(ROOT, 'src', 'worldbook', 'xb2', 'char-lite', '0105_XB2-CHAR-NIA-001_尼娅.md');
    const niaLiteContent = fs.existsSync(niaLitePath) ? fs.readFileSync(niaLitePath, 'utf8') : '人物ID: XB2-CHAR-NIA-001\n显示名: 尼娅\n';

    const statState = {
      元数据: { schema版本: 3, 卡版本: '0.18.0', 身份锁定: true, 最后更新: '0001-01-01 08:20' },
      身份: {
        姓名: '徐空',
        性别与代词: '男',
        年龄或外观年龄: 17,
        种族或出身: '云海打捞员',
        身份来历: '原创旅人',
        阵营: '',
        生死状态: '存活',
        所在地点: '阿伐利缇亚商会',
        当前目标: '探索云海',
        外观与衣着: { 外貌: '', 上装: '', 下装: '', 饰品: '', 其他: '' },
        已知信息: {},
        当前关系标签: {},
      },
      世界: { 作品ID: 'xb2', 大版本: '异度之刃2', 小版本: 'v0.18.0', 章节号: 1, 章节名: '第一章', 地点: { id: 'loc-1', 显示名: '阿伐利缇亚商会' }, 时间点: '0001-01-01 08:20', 模式: '主线' },
      剧情状态: { 当前事件: 'EVT-1', 当前节点: 'N1', 下一节点: 'N2', 上一事件: '', 长期目标: '探索云海', 剧情触发器: {} },
      持有: { 金钱: 1500, 硬通货: { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 10 }, 装备: {}, 背包: {}, 素材: {}, 资产: {}, _收支账本: [] },
      角色状态: {
        'XB2-CHAR-NIA-001': {
          显示名: '尼娅',
          性别: '女',
          身份标签: '古拉御刃者',
          阵营: '伊拉打捞队',
          好感度: 55,
          _关系阶段: '友善',
          信任度: 60,
          _信任阶段: '深度信赖',
          情欲度: 5,
          _情欲阶段: '平静克制',
          当前在场: true,
          生死状态: '存活',
          金钱: 0,
          硬通货: { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 0 },
          背包: { 装备: {}, 背包: {}, 素材: {} },
          资产: {},
          初始装备已载入: false,
        },
      },
    };
    const mvuBox = { stat_data: statState };
    const wbEntries = [
      { id: 6, uid: 6, name: '[本体][XB2][角色·详]XB2-CHAR-NIA-001_尼娅', comment: '[本体][XB2][角色·详]XB2-CHAR-NIA-001_尼娅', keys: ['XB2-CHAR-NIA-001', '尼娅'], content: niaWorldbookContent, enabled: true },
      { id: 105, uid: 105, name: '[本体][XB2][角色·略]XB2-CHAR-NIA-001_尼娅', comment: '[本体][XB2][角色·略]XB2-CHAR-NIA-001_尼娅', keys: ['XB2-CHAR-NIA-001', '尼娅'], content: niaLiteContent, enabled: true },
    ];
    const winObj = {
      document: doc,
      innerWidth: 1280,
      innerHeight: 800,
      localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
      SillyTavern: mockTavernWithMessage('test-starter-loadouts', mvuBox),
      Mvu: {
        getMvuData: () => mvuBox,
        replaceMvuData: async next => { mvuBox.stat_data = next.stat_data; return true; },
      },
      toastr: { info: () => {}, warning: () => {}, error: () => {} },
      setTimeout: fn => { fn(); return 1; },
      clearTimeout: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      HTMLImageElement: class {},
    };
    winObj.window = winObj;
    winObj.parent = winObj;
    winObj.top = winObj;

    // Status bar shell to verify detail inspector displays Babel-format 穿戴位置 / 描述 / 效果
    const statusRoot = doc._createEl('div');
    statusRoot.className = 'xbw-status-root';
    statusRoot.dataset.xbwLayout = 'v3';
    const scrollWrap = doc._createEl('div');
    scrollWrap.className = 'xbw-status-scroll';
    const panes = doc._createEl('div');
    panes.className = 'xbw-status-panes';
    const footer = doc._createEl('div');
    footer.className = 'xbw-status-footer';
    ['player', 'status', 'story', 'bonds', 'actions'].forEach(tabId => {
      const btn = doc._createEl('button');
      btn.className = 'xbw-status-tab';
      btn.dataset.xbwTab = tabId;
      footer.append(btn);
    });
    scrollWrap.append(panes);
    statusRoot.append(scrollWrap, footer);
    doc.body.appendChild(statusRoot);

    const cSandbox = {
      window: winObj,
      document: doc,
      globalThis: winObj,
      console,
      Math, Date, Set, Map, JSON, Number, String, Array, Object, RegExp, Error, Promise, URL, WeakSet,
      setTimeout: winObj.setTimeout,
      clearTimeout: () => {},
      Mvu: winObj.Mvu,
      SillyTavern: winObj.SillyTavern,
      getCharData: () => ({ name: 'XenobladeWorld', data: { character_book: { entries: wbEntries } } }),
      getWorldbookNames: () => ['XenobladeWorld'],
      getCharWorldbookNames: () => ({ primary: 'XenobladeWorld', additional: [] }),
      getWorldbook: async () => wbEntries,
      getLastMessageId: () => 0,
      eventOn: () => {},
      appendInexistentScriptButtons: () => {},
      getButtonEvent: n => n,
    };
    vm.runInNewContext(consoleCode, cSandbox, { filename: '02-XBW_Console.js' });
    await new Promise(r => setTimeout(r, 30));

    const con = winObj.__XBW_CONSOLE__;
    assert.ok(con && typeof con.parseWorldbookStarterLoadout === 'function');

    return { con, mvuBox, statusRoot };
  }

  await check('v0180.all110CanonStarterLoadoutsAndAutoHydration', async () => {
    const { con, mvuBox, statusRoot } = await createStarterEnvironment();
    // 1. Verify ALL 110 canon char-pro worldbook entries across all 7 works parse cleanly!
    const works = ['xb1', 'xb2', 'xb3', 'xbx', 'torna', 'fc', 'fr'];
    let totalProFiles = 0;
    for (const w of works) {
      const dir = path.join(ROOT, 'src', 'worldbook', w, 'char-pro');
      const files = fs.readdirSync(dir).filter(f => f.endsWith('.md'));
      for (const f of files) {
        totalProFiles += 1;
        const txt = fs.readFileSync(path.join(dir, f), 'utf8');
        assert.ok(txt.includes('<角色档案_详') && txt.includes('初始装备与背包:'), `${w}/${f} missing <角色档案_详> 初始装备与背包`);
        const parsed = con.parseWorldbookStarterLoadout(txt);
        assert.ok(parsed, `${w}/${f} starter loadout failed to parse`);
        const equipCount = Object.keys(parsed.装备).length;
        const bagCount = Object.keys(parsed.背包).length;
        const matCount = Object.keys(parsed.素材).length;
        assert.ok(equipCount >= 1 && (bagCount + matCount) >= 1, `${w}/${f} must have >=1 equip and >=1 bag/mat item`);
        for (const [k, item] of Object.entries(parsed.装备)) {
          assert.ok(item.品质 && item.类型 && item.位置, `${w}/${f} equip "${k}" missing Babel fields`);
        }
      }
    }
    assert.equal(totalProFiles, 110, `expected 110 canon char-pro files, found ${totalProFiles}`);

    // 2. Opening empty-bag Nia is IMMEDIATELY auto-hydrated into MVU & UI from worldbook!
    await con.refreshCharacterProfiles(true);
    const persistedNia = mvuBox.stat_data.角色状态['XB2-CHAR-NIA-001'];
    assert.equal(persistedNia.初始装备已载入, true, 'one-time starter loadout flag must be persisted');
    assert.equal(persistedNia.金钱, 680, 'Nia starter 信用点 must hydrate from worldbook');
    assert.equal(persistedNia.硬通货.诺彭金币, 2);
    assert.equal(persistedNia.硬通货.以太结晶, 6);
    assert.equal(persistedNia.硬通货.起源碎片, 1);
    assert.ok(persistedNia.背包.装备.白虎双环刃, 'Nia must have 白虎双环刃');
    assert.equal(persistedNia.背包.装备.白虎双环刃.位置, '主武器');
    assert.ok(persistedNia.背包.背包.古拉烤鱼便当 && persistedNia.背包.背包.古拉烤鱼便当.数量 === 2);

    // Render status bar & inspect Nia's Babel fields (穿戴位置: 主武器) in detail inspector
    con.refreshStatusBars(mvuBox.stat_data, { forceRender: true, targetRoot: statusRoot });
    const invPane = statusRoot.querySelector('[data-xbw-pane="inventory"]');
    invPane.querySelector('[data-xbw-inv-owner="XB2-CHAR-NIA-001"]').click();
    invPane.querySelector('[data-xbw-inv-subtab="equip"]').click();
    assert.ok(invPane.textContent.includes('白虎双环刃'));
    assert.ok(invPane.textContent.includes('穿戴位置') && invPane.textContent.includes('主武器'));

    // 3. Anti-respawn guard: once 初始装备已载入 === true, emptying Nia's bag MUST NOT respawn starter items!
    mvuBox.stat_data.角色状态['XB2-CHAR-NIA-001'].金钱 = 0;
    mvuBox.stat_data.角色状态['XB2-CHAR-NIA-001'].硬通货 = { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 0 };
    mvuBox.stat_data.角色状态['XB2-CHAR-NIA-001'].背包 = { 装备: {}, 背包: {}, 素材: {} };
    await con.refreshCharacterProfiles(true);
    const emptiedNiaModel = con.getCharacterModels(mvuBox.stat_data).find(m => m.id === 'XB2-CHAR-NIA-001');
    assert.equal(emptiedNiaModel.money, 0);
    assert.equal(emptiedNiaModel.inventory.装备.length, 0, 'starter gear must NEVER respawn once traded/emptied');
    assert.equal(emptiedNiaModel.inventory.背包.length, 0);

    // 4. Live-host bug regression: LLM creates canon NPC with non-zero 金钱 (1200) & 硬通货, empty 背包, 初始装备已载入: false
    //    MUST still hydrate all Babel-Tower starter gear/bag while preserving existing 1200 信用点!
    mvuBox.stat_data.角色状态['XB2-CHAR-NIA-001'].金钱 = 1200;
    mvuBox.stat_data.角色状态['XB2-CHAR-NIA-001'].硬通货 = { 诺彭金币: 1, 以太结晶: 4, 起源碎片: 1 };
    mvuBox.stat_data.角色状态['XB2-CHAR-NIA-001'].背包 = { 装备: {}, 背包: {}, 素材: {} };
    mvuBox.stat_data.角色状态['XB2-CHAR-NIA-001'].初始装备已载入 = false;
    await con.refreshCharacterProfiles(true);
    const hydratedWithMoney = mvuBox.stat_data.角色状态['XB2-CHAR-NIA-001'];
    assert.equal(hydratedWithMoney.初始装备已载入, true);
    assert.equal(hydratedWithMoney.金钱, 1200, 'existing non-zero money must be preserved');
    assert.equal(hydratedWithMoney.硬通货.诺彭金币, 1);
    assert.ok(hydratedWithMoney.背包.装备.白虎双环刃, 'starter equipment must hydrate even when LLM set non-zero 金钱');
    assert.ok(hydratedWithMoney.背包.背包.古拉烤鱼便当, 'starter consumables must hydrate even when LLM set non-zero 金钱');
  });

  await check('v0215.nativeFundsAcrossSevenWorksAndGuestForms', async () => {
    const { con } = await createStarterEnvironment();
    const works = ['xb1', 'xb2', 'xb3', 'xbx', 'torna', 'fc', 'fr'];
    const shared = {
      fc: ['XB1-CHAR-SHULK-001', 'XB1-CHAR-MELIA-001'],
      fr: ['XB3-CHAR-RIKU-001', 'XB3-CHAR-N-001', 'XB3-CHAR-Z-001'],
      xb1: ['FC-CHAR-TYREA-001'],
    };
    let count = 0;
    for (const work of [...works, 'guest']) {
      const dir = path.join(ROOT, 'src', 'worldbook', work, 'char-pro');
      for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.md'))) {
        const starterLoadout = con.parseWorldbookStarterLoadout(fs.readFileSync(path.join(dir, file), 'utf8'));
        const id = file.split('_')[1];
        const original = structuredClone(starterLoadout);
        if (work === 'guest') assert.deepEqual(walletOf(original), [0, 0, 0, 0]);
        for (const active of works) {
          const record = {};
          assert.ok(con.applyStarterLoadoutToRecord(record, { id, work, starterLoadout }, { 作品ID: active }));
          const local = work === active || shared[active]?.includes(id);
          assert.deepEqual(walletOf(record), local ? walletOf(original) : [0, 0, 0, 0], active + '/' + id);
          assert.deepEqual(structuredClone(record.背包), { 装备: original.装备, 背包: original.背包, 素材: original.素材 });
          assert.deepEqual(structuredClone(record.资产), original.资产);
          assert.equal(record.初始装备已载入, true);
          count++;
        }
        assert.deepEqual(structuredClone(starterLoadout), original, 'never mutate a shared source profile');
      }
    }
    assert.equal(count, 122 * 7);
  });

  function walletOf(record) {
    return [record.金钱, record.硬通货.诺彭金币, record.硬通货.以太结晶, record.硬通货.起源碎片];
  }

  await check('v0215.previewStoryAndGachaNeverRefillForeignWallets', async () => {
    const { con, mvuBox } = await createStarterEnvironment();
    const id = 'XB2-CHAR-NIA-001';
    const guestId = 'GUEST-CHAR-FRIEREN-001';
    const empty = [0, 0, 0, 0];
    await con.refreshCharacterProfiles(true);
    const nia = con.getCharacterProfile(id);
    const s = mvuBox.stat_data;
    s.世界.作品ID = 'xb3';
    s.角色状态 = { [id]: { 显示名: '尼娅', 当前在场: true } };
    const preview = con.getCharacterModels(s).find(m => m.id === id);
    assert.deepEqual(Object.values(preview.wallet), empty);
    assert.ok(preview.inventory.装备.length > 0);
    assert.equal(s.角色状态[id].初始装备已载入, undefined);
    await con.refreshCharacterProfiles(false);
    const read = () => mvuBox.stat_data.角色状态[id];
    assert.deepEqual(walletOf(read()), empty);
    assert.ok(read().背包.装备.白虎双环刃 && read().背包.背包.古拉烤鱼便当);
    mvuBox.stat_data.世界.作品ID = 'xb2';
    read().背包 = {};
    await con.refreshCharacterProfiles(true);
    assert.deepEqual(walletOf(read()), empty);
    assert.deepEqual(Object.keys(read().背包), []);
    mvuBox.stat_data.世界.作品ID = 'xb3';
    mvuBox.stat_data.角色状态[id] = { 金钱: 28, 硬通货: { 以太结晶: 3 } };
    await con.refreshCharacterProfiles(true);
    assert.deepEqual(walletOf(read()), [28, 0, 3, 0], 'keep actual receipts on first appearance');
    assert.ok(read().背包.装备.白虎双环刃);

    for (const work of ['xb3', 'xb2']) {
      const sb = createPhoneSandbox({ initialStatData: { 世界: { 作品ID: work } } });
      const bridge = sb.win.__XBW_CONSOLE__;
      bridge.applyStarterLoadoutToRecord = con.applyStarterLoadoutToRecord;
      // Simulate a stale guest template with positive amounts, including a misleading work label.
      bridge.getCharacterProfile = key => key === guestId ? { ...nia, id: guestId, workId: work } : con.getCharacterProfile(key);
      const pull = { id, name: '尼娅', isBondToken: true, work: 'xb2' };
      const deploy = (p, method) => sb.phone.deployPullToStoryAndStatusBar(p, { deployMethod: method });
      assert.ok((await deploy(pull, 'ether_dm')).ok);
      assert.ok((await deploy({ id: guestId, name: '芙莉莲', isGuest: true }, 'standard')).ok);
      const roles = sb.statData.角色状态;
      assert.deepEqual(walletOf(roles[id]), work === 'xb2' ? [680, 2, 6, 1] : empty);
      assert.deepEqual(walletOf(roles[guestId]), empty);
      for (const key of [id, guestId]) assert.ok(roles[key].初始装备已载入 && roles[key].背包.装备.白虎双环刃);
      roles[id].金钱 = 43;
      roles[id].硬通货 = { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 7 };
      roles[id].背包 = {};
      assert.ok((await deploy(pull, 'story_foreshadow')).ok);
      assert.deepEqual(walletOf(roles[id]), [43, 0, 0, 7]);
      assert.deepEqual(Object.keys(roles[id].背包), []);
    }
  });

  // 30. v0.17.1: Exact Screenshot Leak Root-Fix, SPreset Context-Only Bridge, Settings Scroll Preservation & Transfer Replies
  await check('v0171.phoneScreenshotLeakFixSettingsScrollAndTransferReplies', async () => {
    const sb = createPhoneSandbox();
    sb.phone.addContact('尼娅', { name: '尼娅' });

    // A. Default preset v4 must end with role:'user' (no dangling trailing system block)
    const defPreset = sb.phone.getActivePromptPreset();
    const enabledBlocks = defPreset.prompts.filter(b => b.enabled !== false);
    assert.equal(enabledBlocks[enabledBlocks.length - 1].role, 'user', 'last enabled preset block must be user role');

    // B. Exact v0.17.0 real-host screenshot leak sentence MUST be caught by looksLikeThirdPersonPlan
    const exactLeak = '第一章刚开始，地点在阿伐利缇亚/阿尔特斯云海打捞船附近，尼娅此时与真、灭等人刚来或刚接触莱克斯/徐空。以尼娅直率、爱吐槽、微傲娇的口吻打招呼发短信。';
    assert.equal(sb.phone.looksLikeThirdPersonPlan(exactLeak, '尼娅'), true, 'exact screenshot leak must be detected');
    assert.equal(sb.phone.looksLikeThirdPersonPlan('喂，别在甲板上发呆了，快过来帮忙搬东西！', '尼娅'), false, 'normal Nia chat must NOT false-positive');

    // C. SPreset tool-call unwrapping: context-only -> <xbw_tool_context_only/>; reply_output ignores think field
    const ctxOnlyPayload = {
      choices: [{
        message: {
          content: '',
          tool_calls: [{ id: 'tc1', type: 'function', function: { name: 'context', arguments: JSON.stringify({ thought: '第一章刚开始，尼娅此时刚来' }) } }],
        },
      }],
    };
    const ctxUnwrapped = sb.phone.rewritePhoneToolCallJsonPayload(ctxOnlyPayload);
    assert.ok(ctxUnwrapped && ctxUnwrapped.choices[0].message.content.includes('<xbw_tool_context_only/>'));

    const replyWithThinkPayload = {
      choices: [{
        message: {
          content: exactLeak,
          tool_calls: [{
            id: 'tc2',
            type: 'function',
            function: {
              name: 'reply_output',
              arguments: JSON.stringify({ think: '内部思考不应输出', content: '<sms>喂 还没起床啊？</sms><sms>赶紧来甲板集合</sms>' }),
            },
          }],
        },
      }],
    };
    const unwrappedReply = sb.phone.rewritePhoneToolCallJsonPayload(replyWithThinkPayload);
    const strippedReply = sb.phone.stripThinkingAndMeta(unwrappedReply.choices[0].message.content);
    assert.equal(strippedReply.includes('内部思考不应输出'), false);
    assert.equal(strippedReply.includes('第一章刚开始'), false);
    assert.ok(strippedReply.includes('<sms>喂 还没起床啊？</sms>'));

    // C2. Live-host bug regression: sanitizePhoneGenerateRequestBody strips leaked main-preset ToolManager mie_reply({ think }) on custom_api/raw_main & poisoned placeholder tools!
    const poisonedCustomBody = JSON.stringify({
      model: 'gemini-3.8-flash-low',
      show_thoughts: true,
      function_calling: true,
      messages: [
        { role: 'system', content: '[XBW_PHONE_REQ]\n[XBW_PHONE_NO_TOOLS]\n你现在就是尼娅' },
        { role: 'user', content: '发条短消息' },
      ],
      tools: [{
        type: 'function',
        function: {
          name: 'mie_reply',
          description: '咩咩用这个工具输出本回合的全部内容。',
          parameters: { type: 'object', properties: { think: { type: 'string' } }, required: ['think'] },
        },
      }],
      tool_choice: 'auto',
    });
    const cleanCustom = sb.phone.sanitizePhoneGenerateRequestBody(poisonedCustomBody);
    assert.equal(cleanCustom.mutated, true);
    assert.deepEqual([...cleanCustom.strippedTools], ['mie_reply']);
    const cleanCustomObj = JSON.parse(cleanCustom.body);
    assert.equal(cleanCustomObj.tools, undefined);
    assert.equal(cleanCustomObj.tool_choice, undefined);
    assert.equal(cleanCustomObj.show_thoughts, false);
    assert.equal(cleanCustomObj.messages[0].content.includes('[XBW_PHONE_NO_TOOLS]'), false);

    // Preset_main with real expanded mie_reply({ content }) MUST NOT be stripped, whereas think-only placeholder IS stripped!
    const realExpandedBody = JSON.stringify({
      messages: [{ role: 'user', content: '[XBW_PHONE_REQ]\n发短信' }],
      tools: [{ type: 'function', function: { name: 'mie_reply', parameters: { type: 'object', properties: { content: { type: 'string' } } } } }],
      tool_choice: 'required',
    });
    assert.equal(sb.phone.sanitizePhoneGenerateRequestBody(realExpandedBody).mutated, false);
    const placeholderPresetBody = JSON.stringify({
      messages: [{ role: 'user', content: '[XBW_PHONE_REQ]\n发短信' }],
      tools: [{ type: 'function', function: { name: 'mie_reply', parameters: { type: 'object', properties: { think: { type: 'string' } } } } }],
      tool_choice: 'auto',
    });
    const cleanedPlaceholder = sb.phone.sanitizePhoneGenerateRequestBody(placeholderPresetBody);
    assert.equal(cleanedPlaceholder.mutated, true);
    assert.equal(JSON.parse(cleanedPlaceholder.body).tools, undefined);

    // Imported SillyTavern SPreset preset MUST NOT end with trailing system block & MUST auto-include <RULE_XBW_Chat_Logic>
    const impSp = sb.phone.importPromptPresetJson(JSON.stringify({
      name: '破限测试',
      prompts: [
        { identifier: 'fw_marker_0001', name: '框架', role: 'system', content: '<run_tool_replacement>', enabled: true },
        { identifier: 'chatHistory', name: 'Chat History', marker: true },
      ],
      prompt_order: [{ character_id: 100001, order: [{ identifier: 'fw_marker_0001', enabled: true }, { identifier: 'chatHistory', enabled: true }] }],
    }));
    const impEnabled = impSp.prompts.filter(b => b.enabled !== false);
    assert.equal(impEnabled[impEnabled.length - 1].role, 'user', 'imported SPreset must end with role:user');
    assert.ok(impEnabled.map(b => b.content).join('\n').includes('<RULE_XBW_Chat_Logic>'));

    // D. Auto-retry on exact leak -> real Nia bubbles; hard anti-leak gate blocks persistent double leak!
    let leakStep = 0;
    sb.setLlmResponder(async () => {
      leakStep += 1;
      if (leakStep === 1) return exactLeak;
      return '<sms>喂，你还在甲板吹风呢？</sms><sms>赶紧过来清点打捞货啊</sms>';
    });
    const recovered = await sb.phone.requestPrivateReply('尼娅', { proactive: true });
    assert.equal(leakStep, 2, 'must auto-retry when 1st call returns exact screenshot leak');
    assert.ok(recovered.added.length >= 2 && recovered.added.every(m => !m.text.includes('第一章刚开始')));

    // Persistent double-leak -> NEVER pollute chat thread with 3rd-person plan!
    const beforeDoubleLeak = sb.phone.getState().chats['尼娅'].messages.length;
    sb.setLlmResponder(async () => exactLeak);
    const blocked = await sb.phone.requestPrivateReply('尼娅', { proactive: true });
    assert.equal(blocked.added.length, 0, 'hard anti-leak gate must block 3rd-person plan from entering chat');
    assert.equal(sb.phone.getState().chats['尼娅'].messages.length, beforeDoubleLeak);

    // E. Settings tab scroll position preservation across toggle button re-renders
    sb.phone.openPhone('settings');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    const scrollBefore = overlay.querySelector('.xbw-p-scroll');
    assert.ok(scrollBefore, 'settings scroll container must exist');
    scrollBefore.scrollTop = 420;
    scrollBefore.dispatchEvent({ type: 'scroll', target: scrollBefore });
    const toggleBtn = overlay.querySelectorAll('button').find(b => b.textContent === '已开启' || b.textContent === '已关闭');
    assert.ok(toggleBtn, 'settings tab must have 已开启/已关闭 toggle buttons');
    const labelBefore = toggleBtn.textContent;
    toggleBtn.click();
    const scrollAfter = overlay.querySelector('.xbw-p-scroll');
    assert.equal(scrollAfter.scrollTop, 420, 'toggling a settings option must preserve scrollTop instead of jumping to top');
    assert.ok(overlay.querySelectorAll('button').some(b => b.textContent !== labelBefore));

    // F. Transfer confirmation & rejection MUST produce character <sms> replies!
    // F1. Silent AI {{accept_transfer}} (0 <sms> bubbles) -> auto-retries/appends real reply!
    let silentStep = 0;
    sb.setLlmResponder(async () => {
      silentStep += 1;
      if (silentStep === 1) return '{{accept_transfer}}';
      return '<sms>行吧 这 100 信用点我先收着了，算你识相</sms>';
    });
    const silentTx = await sb.phone.sendChatTransfer('dm:尼娅', { amount: 100, note: '午饭钱', triggerAi: true });
    assert.equal(silentTx.ok, true);
    const msgsAfterSilent = sb.phone.getState().chats['尼娅'].messages;
    const settledSilent = msgsAfterSilent.find(m => m.id === silentTx.message.id);
    assert.equal(settledSilent.transfer.status, 'accepted');
    assert.ok(msgsAfterSilent.some(m => m.sender === '尼娅' && m.text.includes('先收着了')), 'silent {{accept_transfer}} must trigger follow-up character reply');

    // F2. Manual click on pending transfer card 「确认对方收款」 & 「对方拒收/退还」 triggers character <sms> replies!
    sb.setLlmResponder(async opts => {
      const u = String(opts.user_input || '');
      if (u.includes('退还') || u.includes('拒收')) {
        return '<sms>哼，无功不受禄，钱给你退回去了！</sms>';
      }
      return '<sms>收到啦，多谢老板，买完药回头找你</sms>';
    });
    const manualAcceptTx = await sb.phone.sendChatTransfer('dm:尼娅', { amount: 80, note: '买补给', triggerAi: false });
    assert.equal(manualAcceptTx.ok, true);
    sb.phone.openPhoneToChat('dm:尼娅');
    const acceptCardBtn = overlay.querySelector('.xbw-p-transfer-card[data-tx-status="pending"] [data-xbw-tx-action="accept"]');
    assert.ok(acceptCardBtn, 'pending outgoing card must show 确认对方收款');
    acceptCardBtn.click();
    await new Promise(r => setTimeout(r, 30));
    const msgsAfterManualAccept = sb.phone.getState().chats['尼娅'].messages;
    assert.ok(msgsAfterManualAccept.some(m => m.sender === '尼娅' && m.text.includes('收到啦，多谢老板')), 'manual confirm_accept must trigger NPC <sms> reply');

    const manualRefundTx = await sb.phone.sendChatTransfer('dm:尼娅', { amount: 60, note: '塞零花钱', triggerAi: false });
    assert.equal(manualRefundTx.ok, true);
    sb.phone.openPhoneToChat('dm:尼娅');
    const refundCardBtn = overlay.querySelector('.xbw-p-transfer-card[data-tx-status="pending"] [data-xbw-tx-action="refund"]');
    assert.ok(refundCardBtn, 'pending outgoing card must show 对方拒收/退还');
    refundCardBtn.click();
    await new Promise(r => setTimeout(r, 30));
    const msgsAfterManualRefund = sb.phone.getState().chats['尼娅'].messages;
    assert.ok(msgsAfterManualRefund.some(m => m.sender === '尼娅' && m.text.includes('钱给你退回去了')), 'manual refund must trigger NPC <sms> reply');

    sb.phone.destroy();
  });

  // 31. v0.17.1-r3: Transfer Refund PendingStorySync & Mobile Narrow-Viewport Layout Fixes
  await check('v0171.transferRefundPendingStorySyncAndMobileLayoutFixes', async () => {
    const sb = createPhoneSandbox();
    sb.phone.addContact('尼娅', { name: '尼娅' });
    sb.setLlmResponder(async opts => {
      const u = String(opts.user_input || '');
      if (u.includes('TRIGGER_NPC_REFUNDABLE_TX')) {
        return '<sms>拿去买杯茶喝吧</sms>\n<transfer currency="信用点" amount="180" note="茶水费"/>';
      }
      return '<sms>退回去就退回去吧！</sms>';
    });

    // 1. Outgoing transfer rejected/refunded MUST write pendingStorySync & restore player escrow
    const outTx = await sb.phone.sendChatTransfer('dm:尼娅', { amount: 200, note: '恢复药定金', triggerAi: false });
    assert.equal(outTx.ok, true);
    assert.equal(sb.phone.getLiveCharacterBalance('__player__'), 1300);
    const outRefund = await sb.phone.settleChatTransfer('dm:尼娅', outTx.message.id, 'refund', { triggerAiReply: false });
    assert.equal(outRefund.ok, true);
    assert.equal(sb.phone.getLiveCharacterBalance('__player__'), 1500);
    assert.equal(sb.phone.getLiveCharacterBalance('尼娅'), 420);
    let syncQueue = sb.phone.getState().pendingStorySync.filter(x => x && !x.consumed);
    assert.equal(syncQueue.length, 1, 'outgoing transfer refund must enqueue 1 pendingStorySync item');
    assert.equal(syncQueue[0].kindLabel, '以太汇款');
    assert.ok(syncQueue[0].text.includes('200 信用点') && syncQueue[0].text.includes('恢复药定金'));
    assert.ok(syncQueue[0].text.includes('拒收退还') && syncQueue[0].text.includes('退回') && syncQueue[0].text.includes('终端已结算'));

    // 2. Incoming NPC <transfer/> declined/refunded MUST write pendingStorySync & keep both balances untouched
    const incRes = await sb.phone.requestPrivateReply('尼娅', { batchHint: 'TRIGGER_NPC_REFUNDABLE_TX' });
    const incTxMsg = incRes.added.find(m => m.type === 'transfer');
    assert.ok(incTxMsg);
    const incRefund = await sb.phone.settleChatTransfer('dm:尼娅', incTxMsg.id, 'refund', { triggerAiReply: false });
    assert.equal(incRefund.ok, true);
    assert.equal(sb.phone.getLiveCharacterBalance('__player__'), 1500);
    assert.equal(sb.phone.getLiveCharacterBalance('尼娅'), 420);
    syncQueue = sb.phone.getState().pendingStorySync.filter(x => x && !x.consumed);
    assert.equal(syncQueue.length, 2, 'incoming transfer refund must enqueue 2nd pendingStorySync item');
    assert.equal(syncQueue[1].kindLabel, '以太汇款');
    assert.ok(syncQueue[1].text.includes('180 信用点') && syncQueue[1].text.includes('茶水费'));
    assert.ok(syncQueue[1].text.includes('婉拒退还') && syncQueue[1].text.includes('双方资金未变动') && syncQueue[1].text.includes('主线请勿改动资金'));

    // 3. Recalling/deleting an unsettled pending outgoing transfer refunds escrow WITHOUT polluting pendingStorySync
    const pendingBeforeRecall = sb.phone.getState().pendingStorySync.length;
    const unacceptedTx = await sb.phone.sendChatTransfer('dm:尼娅', { amount: 50, note: '误发待撤回', triggerAi: false });
    assert.equal(unacceptedTx.ok, true);
    assert.equal(sb.phone.getLiveCharacterBalance('__player__'), 1450);
    const recalledTx = await sb.phone.recallLastUserTurn('dm:尼娅', unacceptedTx.message.id);
    assert.equal(recalledTx.ok, true);
    await new Promise(r => setTimeout(r, 15));
    assert.equal(sb.phone.getLiveCharacterBalance('__player__'), 1500);
    assert.equal(sb.phone.getState().pendingStorySync.length, pendingBeforeRecall, 'recalling pending transfer must not create story sync item');

    // Batch-deleting settled incoming transfer cleans up its unconsumed sync item cleanly
    const delSettled = await sb.phone.batchDeleteThreadMessages('dm:尼娅', [incTxMsg.id]);
    assert.equal(delSettled.ok, true);
    assert.equal(sb.phone.getState().pendingStorySync.filter(x => x && !x.consumed).length, 1);

    // 4. Settings CSS/buttons & transfer 2x2 grid & composer placeholder regressions
    assert.ok(phoneSrc.includes('.xbw-p-card{') && phoneSrc.includes('min-width:0;max-width:100%;box-sizing:border-box'));
    assert.ok(phoneSrc.includes('.xbw-p-icon-btn.is-wrap{') && phoneSrc.includes('white-space:normal'));
    assert.ok(phoneSrc.includes('.xbw-p-btn.is-secondary{') && phoneSrc.includes('[data-theme="light"] .xbw-p-btn.is-secondary{'));
    assert.ok(phoneSrc.includes('.xbw-p-tx-cur-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))'));
    assert.ok(phoneSrc.includes('.xbw-p-tx-quick-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))'));
    assert.ok(phoneSrc.includes('.xbw-p-tx-quick-btn{') && phoneSrc.includes('white-space:nowrap'));
    assert.ok(phoneSrc.includes('textarea.xbw-p-input::placeholder{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'));

    sb.phone.openPhone('settings');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    const allBtns = overlay.querySelectorAll('button');
    const blocksBtn = allBtns.find(b => b.textContent.includes('展开编辑有序提示词块'));
    const advBtn = allBtns.find(b => b.textContent.includes('展开高级请求扩展'));
    const exportBtn = allBtns.find(b => b.textContent.includes('导出全部对话为标准'));
    assert.ok(blocksBtn && blocksBtn.classList.contains('is-wrap'));
    assert.ok(advBtn && advBtn.classList.contains('is-wrap'));
    assert.ok(exportBtn && exportBtn.classList.contains('xbw-p-btn') && exportBtn.classList.contains('is-secondary'));

    sb.phone.openPhoneToChat('dm:尼娅');
    const chatTa = overlay.querySelector('textarea.xbw-p-input');
    assert.ok(chatTa && chatTa.placeholder.length <= 16, `narrow placeholder must stay concise, got: ${chatTa?.placeholder}`);

    sb.phone.destroy();
  });

  // 32. v0.17.1-r4: Bidirectional Sync Auto-Fallback, Swipe-Safe Settlement, 身份.姓名 Alias, Strip Planning/Code & DOMPurify Backfill
  await check('v0171.bidirectionalSyncDomPurifyAndSwipeSafety', async () => {
    const sb = createPhoneSandbox();
    // Use real MVU stat.身份.姓名 = '徐空' & stat.角色状态[id].显示名 = '尼娅' (remove legacy 玩家.姓名)
    delete sb.statData.玩家;
    sb.statData.身份 = { 姓名: '徐空' };
    sb.statData.角色状态['XB2-CHAR-NIA-001'] = {
      显示名: '尼娅', 所属作品: 'XB2', 身份: '古拉少女剑士', 当前在场: false, 生死状态: '存活', 金钱: 680,
      硬通货: { 诺彭金币: 2, 以太结晶: 6, 起源碎片: 1 },
    };
    sb.ctx.chatMetadata.variables = { stat_data: sb.statData };
    sb.phone.addContact('XB2-CHAR-NIA-001', { name: '尼娅' });

    // 1A. DM without <summary> MUST auto-enqueue concise pendingStorySync with codeword + reply & link storySyncIds!
    sb.setLlmResponder(async () => '<sms>收到啦，翡翠星尘对吧</sms><sms>晚上三号船坞见！</sms><emoji>[sticker:光-微笑]</emoji>');
    sb.phone.sendOrQueueUserMessages('dm:XB2-CHAR-NIA-001', ['暗号「翡翠星尘」，三号船坞集合'], { quiet: false });
    const dmRes = await sb.phone.requestPrivateReply('XB2-CHAR-NIA-001');
    assert.equal(dmRes.added.length, 3);
    let syncItems = sb.phone.getState().pendingStorySync.filter(x => x && !x.consumed);
    assert.equal(syncItems.length, 1, 'DM without <summary> must auto-enqueue fallback summary');
    assert.ok(syncItems[0].text.includes('翡翠星尘') && syncItems[0].text.includes('三号船坞'));
    assert.ok(syncItems[0].text.length <= 140);
    assert.ok(Array.isArray(dmRes.added[0].storySyncIds) && dmRes.added[0].storySyncIds.includes(syncItems[0].id));

    // Recalling the turn MUST clean up auto-generated fallback sync item via storySyncIds
    const recalledAuto = await sb.phone.recallLastUserTurn('dm:XB2-CHAR-NIA-001');
    assert.equal(recalledAuto.ok, true);
    assert.equal(sb.phone.getState().pendingStorySync.filter(x => x && !x.consumed).length, 0);

    // 1B. Manual topbar 「同步」 preserves player's codeword even when NPC replied 4+ bubbles!
    sb.phone.sendOrQueueUserMessages('dm:XB2-CHAR-NIA-001', ['暗号「翡翠星尘」别忘了'], { quiet: false });
    sb.setLlmResponder(async () => [
      '<sms>气泡一</sms>',
      '<sms>气泡二</sms>',
      '<sms>气泡三</sms>',
      '<sms>气泡四</sms>',
      '<summary>确认暗号翡翠星尘</summary>',
    ].join('\n'));
    await sb.phone.requestPrivateReply('XB2-CHAR-NIA-001');
    // Clear auto-summary so we inspect manual sync button alone
    sb.ctx.chatMetadata.xbw_phone_state.pendingStorySync = [];
    sb.emitEvent('chat_changed');
    sb.phone.openPhoneToChat('dm:XB2-CHAR-NIA-001');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    const manualSyncBtn = overlay.querySelector('.xbw-p-chat-head .is-accent');
    assert.ok(manualSyncBtn && manualSyncBtn.textContent === '同步');
    manualSyncBtn.click();
    syncItems = sb.phone.getState().pendingStorySync.filter(x => x && !x.consumed);
    assert.equal(syncItems.length, 1);
    assert.ok(syncItems[0].text.includes('翡翠星尘') && syncItems[0].text.includes('气泡四'), `manual sync must keep player codeword + NPC replies, got: ${syncItems[0].text}`);

    // 1C. Group chat without <summary> also auto-enqueues fallback summary
    sb.ctx.chatMetadata.xbw_phone_state.groups.g_sync = { id: 'g_sync', name: '探险队', memberIds: ['XB2-CHAR-NIA-001'], unread: 0, messages: [] };
    sb.emitEvent('chat_changed');
    sb.phone.sendOrQueueUserMessages('group:g_sync', ['明天一早出发去古拉'], { quiet: false });
    sb.setLlmResponder(async () => '<sms from="尼娅">好，我带够干粮。</sms>');
    await sb.phone.requestGroupReplies('g_sync');
    assert.ok(sb.phone.getState().pendingStorySync.some(x => x.kindLabel === '群聊·探险队' && x.text.includes('古拉')));

    // 2. Two-phase swipe-safe settlement + MESSAGE_DELETED rebound + next-turn consumption
    const pull = sb.phone.rollSingleResonance({ poolMode: 'alrest_blade', rng: () => 0.01 });
    assert.equal(pull.ok, true);
    assert.equal(pull.result.isRare, true);
    await sb.phone.deployPullToStoryAndStatusBar(pull.result);
    assert.ok(sb.phone.getState().pendingAwakenings.length >= 1);

    sb.ctx.chat.push(
      { is_user: true, is_system: false, name: '徐空', mes: '开始行动。' },
      { is_user: false, is_system: false, name: '叙述者', mes: '众人走上甲板。' },
    );
    sb.emitEvent('message_received');
    let stAfterRecv = sb.phone.getState();
    assert.ok(stAfterRecv.pendingStorySync.every(s => s.consumed === false && s.injectedAtFloor === 1), 'MESSAGE_RECEIVED must mark injectedAtFloor=1 without consuming');
    assert.ok(stAfterRecv.pendingAwakenings.every(a => a.injectedAtFloor === 1));

    // Swipe on floor 1: 0008 EJS MUST still inject both pendingStorySync and pendingAwakenings!
    sb.emitEvent('generation_started', 'swipe', {}, false);
    sb.emitEvent('message_swiped');
    const ejsOnSwipe = renderLocalEjs(sync0008Src, sb.statData, sb.ctx);
    assert.ok(ejsOnSwipe.includes('翡翠星尘') && ejsOnSwipe.includes(pull.result.name), 'swipe must still inject sync items & awakenings into 0008');

    // Deleting floor 1 rebounds injectedAtFloor back to pending
    sb.ctx.chat.pop();
    sb.emitEvent('message_deleted');
    assert.ok(sb.phone.getState().pendingStorySync.every(s => s.injectedAtFloor === undefined));

    // Re-land floor 1, then user sends next turn -> MESSAGE_SENT commits consumption immediately!
    sb.ctx.chat.push({ is_user: false, is_system: false, name: '叙述者', mes: '重新生成的甲板描写。' });
    sb.emitEvent('message_received');
    sb.ctx.chat.push({ is_user: true, is_system: false, name: '徐空', mes: '下一回合行动。' });
    sb.emitEvent('message_sent');
    const stAfterNextTurn = sb.phone.getState();
    assert.ok(stAfterNextTurn.pendingStorySync.every(s => s.consumed === true), 'next turn send must consume injected items');
    assert.equal(stAfterNextTurn.pendingAwakenings.length, 0, 'next turn send must clear injected awakenings');
    const ejsTurn2 = renderLocalEjs(sync0008Src, sb.statData, sb.ctx);
    assert.equal(ejsTurn2.includes('翡翠星尘'), false, 'consumed sync items must not repeat in turn 2 0008');

    // 3 & 4. Strip <lore_search>/<story_driver>/<think>/<UpdateVariable>/code/placeholders & recognize 身份.姓名='徐空'
    const dirtyMainline = [
      '<lore_search><xbw_msg from="尼娅" to="徐空">...</xbw_msg></lore_search>',
      '<story_driver>使用 `<xbw_msg>` 格式来发送</story_driver>',
      '<think><xbw_msg from="尼娅" to="徐空">思考占位</xbw_msg></think>',
      '<UpdateVariable><xbw_msg from="尼娅" to="徐空">补丁里不算</xbw_msg></UpdateVariable>',
      '```xml\n<xbw_msg from="尼娅" to="徐空">代码块示例</xbw_msg>\n```',
      '<xbw_msg from="发送者" to="接收者或群名" time="YYYY-MM-DD HH:mm">短消息内容</xbw_msg>',
      '她抬头望向云海。',
      '<xbw_call char="尼娅" intent="催带气瓶"/>',
      '<xbw_msg from="尼娅" to="徐空" time="0001-01-01 10:25">甲板风好大，暗号记好了！</xbw_msg>',
      '<xbw_msg from="徐空" to="尼娅" time="0001-01-01 10:26">放心，五分钟后准时到三号船坞。</xbw_msg>',
      '叙事前半。<xbw_msg from="尼娅" to="徐空" time="0001-01-01 10:27">今天见闻不错！</xbw_msg>叙事后半。',
      '<thought><xbw_msg from="尼娅" to="徐空">未闭合思考块</xbw_msg>',
    ].join('\n');
    const parsedDirty = sb.phone.parseMainlinePhoneTags(dirtyMainline);
    assert.equal(parsedDirty.msgs.length, 3, `expected 3 clean msgs, got ${parsedDirty.msgs.length}`);
    assert.equal(parsedDirty.calls.length, 1);

    // 5. No fake '徐空' contact + ST 1.19.1 DOMPurify backfill hydration
    sb.ctx.chat = [
      { is_user: true, is_system: false, name: '徐空', mes: '去三号船坞。' },
      { is_user: false, is_system: false, name: '叙述者', mes: dirtyMainline },
    ];
    // Set responder for <xbw_call> triggered reply
    sb.setLlmResponder(async () => '<sms>气瓶别落旅店了！</sms>');
    sb.phone.reconcileMainlineMessages();
    const contactKeys = Object.keys(sb.phone.getState().contacts);
    assert.equal(contactKeys.includes('徐空'), false, 'must NEVER create fake Xu Kong contact');
    assert.ok(contactKeys.includes('XB2-CHAR-NIA-001'));
    const niaMsgs = sb.phone.getState().chats['XB2-CHAR-NIA-001'].messages;
    assert.ok(niaMsgs.some(m => m.sender === 'user' && m.senderName === '徐空' && m.text.includes('三号船坞')), 'player mainline msg must record under user/徐空');

    // Simulate ST 1.19.1 DOMPurify stripping <xbw_msg> & <xbw_call/> leaving bare <p> text
    const mes = sb.doc._createEl('div');
    mes.className = 'mes';
    mes.setAttribute('mesid', '1');
    const mesText = sb.doc._createEl('div');
    mesText.className = 'mes_text';
    const pProse = sb.doc._createEl('p');
    pProse.appendChild(sb.doc._createText('她抬头望向云海。'));
    const pNia = sb.doc._createEl('p');
    pNia.appendChild(sb.doc._createText('甲板风好大，暗号记好了！'));
    const pUser = sb.doc._createEl('p');
    pUser.appendChild(sb.doc._createText('放心，五分钟后准时到三号船坞。'));
    const pMixed = sb.doc._createEl('p');
    pMixed.appendChild(sb.doc._createText('叙事前半。今天见闻不错！叙事后半。'));
    mesText.append(pProse, pNia, pUser, pMixed);
    mes.appendChild(mesText);
    sb.doc.body.appendChild(mes);

    assert.equal(sb.phone.hydrateMessageElement(mes, false), true, 'DOMPurify backfill must hydrate stripped <xbw_msg>');
    const cards = mesText.querySelectorAll('.xbw-inline-sms-card');
    assert.equal(cards.length, 2, 'adjacent Nia+XuKong should merge into 1 card, mixed paragraph into 2nd card');
    assert.equal(cards[0].querySelectorAll('.xbw-inline-sms-row.is-in').length, 1);
    assert.equal(cards[0].querySelectorAll('.xbw-inline-sms-row.is-out').length, 1);
    assert.equal(pNia.hidden, true);
    assert.equal(pUser.hidden, true);
    assert.equal(pProse.hidden, false);
    assert.equal(pMixed.hidden, false);
    assert.ok(pMixed.textContent.includes('叙事前半。') && pMixed.textContent.includes('叙事后半。'), 'narrative prose in mixed <p> must stay intact');
    // Idempotent second call
    assert.equal(sb.phone.hydrateMessageElement(mes, false), false);
    assert.equal(mesText.querySelectorAll('.xbw-inline-sms-card').length, 2);

    // 6A. <xbw_call> mutex advances lastStoryFloorTriggered so autoTriggerFromStory skips same floor
    assert.equal(sb.phone.getState().lastStoryFloorTriggered, 2);

    // 6B. Toggle inlineStoryCards OFF syncs mainlineInlineEnabled & never hides text
    sb.phone.openPhone('settings');
    const getInlineBtn = () => overlay.querySelectorAll('.xbw-p-row').find(r => r.textContent.includes('正文内联 <xbw_msg>'))?.querySelector('button');
    assert.ok(getInlineBtn());
    getInlineBtn().click();
    assert.equal(sb.phone.getApiSettings().inlineStoryCards, false);
    assert.equal(sb.phone.getState().mainlineInlineEnabled, false);
    assert.equal(mesText.querySelectorAll('.xbw-inline-sms-card').length, 0);
    assert.equal(pNia.hidden, false, 'disabling inline cards must restore DOMPurify bare text visibility');

    // Also unstripped <xbw_msg> must NOT be hidden when inlineStoryCards is OFF
    const rawMes = sb.doc._createEl('div');
    rawMes.className = 'mes';
    const rawMesText = sb.doc._createEl('div');
    rawMesText.className = 'mes_text';
    const rawTag = sb.doc._createEl('xbw_msg');
    rawTag.setAttribute('from', '尼娅');
    rawTag.setAttribute('to', '徐空');
    rawTag.textContent = '关闭内联卡时可见原文';
    rawMesText.appendChild(rawTag);
    rawMes.appendChild(rawMesText);
    sb.doc.body.appendChild(rawMes);
    sb.phone.hydrateMessageElement(rawMes, false);
    assert.equal(rawTag.hidden, false, 'inlineStoryCards=false must NEVER hide <xbw_msg> text');

    // Toggle back ON restores DOMPurify backfill cards cleanly
    getInlineBtn().click();
    assert.equal(sb.phone.getState().mainlineInlineEnabled, true);
    assert.equal(mesText.querySelectorAll('.xbw-inline-sms-card').length, 2);

    sb.phone.destroy();
  });

  await check('v0171.liveStreamingObserverAndDelayedFallbacks', async () => {
    const waitMs = ms => new Promise(resolve => setTimeout(resolve, ms));
    const observedInstances = [];
    class FakeMutationObserver {
      constructor(cb) {
        this.cb = cb;
        this.target = null;
        this.options = null;
        this.disconnected = false;
        this.records = [];
        observedInstances.push(this);
      }
      observe(target, options) {
        this.target = target;
        this.options = options;
      }
      disconnect() {
        this.disconnected = true;
      }
      takeRecords() {
        const out = this.records.slice();
        this.records.length = 0;
        return out;
      }
      emit(mutations) {
        if (!this.disconnected) this.cb(mutations, this);
      }
    }

    const sb = createPhoneSandbox({
      initialChat: [
        {
          is_user: false,
          name: 'Narrator',
          mes: '<xbw_msg from="尼娅" to="雷克斯" time="0001-01-02 18:40">港口风好大，快来甲板！</xbw_msg>',
        },
      ],
      mutationObserverCtor: FakeMutationObserver,
      setupDom: doc => {
        const chatEl = doc._createEl('div');
        chatEl.id = 'chat';
        const mesEl = doc._createEl('div');
        mesEl.className = 'mes';
        mesEl.setAttribute('mesid', '0');
        const mesTextEl = doc._createEl('div');
        mesTextEl.className = 'mes_text';
        const pInit = doc._createEl('p');
        pInit.appendChild(doc._createText('正在生成正文…'));
        mesTextEl.appendChild(pInit);
        mesEl.appendChild(mesTextEl);
        chatEl.appendChild(mesEl);
        doc.body.appendChild(chatEl);
      },
    });

    assert.equal(observedInstances.length, 1);
    const obs = observedInstances[0];
    assert.equal(obs.target.id, 'chat');
    assert.equal(obs.options.characterData, true);

    const mesText = sb.doc.querySelector('#chat .mes_text');
    const oldP = mesText.querySelector('p');
    // Before SPreset updates .mes_text DOM, MESSAGE_RECEIVED yields 0 inline cards
    sb.emitEvent('message_received');
    assert.equal(mesText.querySelectorAll('.xbw-inline-sms-card').length, 0);

    // Simulate SPreset overwriting <p> children inside existing .mes_text in-place (DOMPurify stripped tags)
    const renderedP = sb.doc._createEl('p');
    renderedP.appendChild(sb.doc._createText('港口风好大，快来甲板！'));
    mesText.replaceChildren(renderedP);
    obs.emit([{ type: 'childList', target: mesText, addedNodes: [renderedP], removedNodes: [oldP] }]);

    // After 60ms debounce, inline SMS card hydrates automatically without chat reload
    await waitMs(90);
    const hydratedCards = mesText.querySelectorAll('.xbw-inline-sms-card');
    assert.equal(hydratedCards.length, 1);
    const firstCardRef = hydratedCards[0];
    assert.equal(renderedP.hidden, true);

    // Anti-loop: self-inserted phone nodes & child mutations inside cards/slots MUST NOT trigger re-hydration
    const fakeSlot = sb.doc._createEl('div');
    fakeSlot.className = 'xbw-purify-slot';
    const fakeSpan = sb.doc._createEl('span');
    fakeSpan.className = 'xbw-purify-span';
    const fakeLog = sb.doc._createEl('div');
    fakeLog.className = 'xbw-log-shell';
    const cardText = firstCardRef.querySelector('.xbw-inline-sms-body') || firstCardRef;
    const tnInsideCard = sb.doc._createText('card-text');
    cardText.appendChild(tnInsideCard);
    obs.emit([
      { type: 'childList', target: mesText, addedNodes: [firstCardRef], removedNodes: [] },
      { type: 'childList', target: mesText, addedNodes: [fakeLog], removedNodes: [] },
      { type: 'childList', target: mesText, addedNodes: [fakeSlot], removedNodes: [] },
      { type: 'childList', target: renderedP, addedNodes: [fakeSpan], removedNodes: [] },
      { type: 'characterData', target: tnInsideCard, addedNodes: [], removedNodes: [] },
    ]);
    await waitMs(90);
    // Original card instance stays untouched (not torn down / rebuilt in a loop)
    assert.equal(mesText.querySelectorAll('.xbw-inline-sms-card')[0], firstCardRef);

    // Simulate second in-place text edit (characterData inside plain <p> inside .mes_text)
    const proseP = sb.doc._createEl('p');
    const proseTn = sb.doc._createText('半成品…');
    proseP.appendChild(proseTn);
    mesText.replaceChildren(proseP);
    obs.emit([{ type: 'childList', target: mesText, addedNodes: [proseP], removedNodes: [renderedP, firstCardRef] }]);
    await waitMs(90);
    assert.equal(mesText.querySelectorAll('.xbw-inline-sms-card').length, 0);

    proseTn.nodeValue = '港口风好大，快来甲板！';
    obs.emit([{ type: 'characterData', target: proseTn, addedNodes: [], removedNodes: [] }]);
    await waitMs(90);
    assert.equal(mesText.querySelectorAll('.xbw-inline-sms-card').length, 1);

    sb.phone.destroy();
    assert.equal(obs.disconnected, true);

    // Delayed post-generation fallback timers (180ms / 700ms) recover even without MutationObserver
    const sbFallback = createPhoneSandbox({
      initialChat: [
        {
          is_user: false,
          name: 'Narrator',
          mes: '<xbw_msg from="焰" to="雷克斯" time="0001-01-02 18:45">晚饭已经做好了哦。</xbw_msg>',
        },
      ],
      setupDom: doc => {
        const chatEl = doc._createEl('div');
        chatEl.id = 'chat';
        const mesEl = doc._createEl('div');
        mesEl.className = 'mes';
        mesEl.setAttribute('mesid', '0');
        const mesTextEl = doc._createEl('div');
        mesTextEl.className = 'mes_text';
        const pInit = doc._createEl('p');
        pInit.appendChild(doc._createText('生成中…'));
        mesTextEl.appendChild(pInit);
        mesEl.appendChild(mesTextEl);
        chatEl.appendChild(mesEl);
        doc.body.appendChild(chatEl);
      },
    });
    const fallbackMesText = sbFallback.doc.querySelector('#chat .mes_text');
    sbFallback.emitEvent('generation_ended');
    assert.equal(fallbackMesText.querySelectorAll('.xbw-inline-sms-card').length, 0);

    await waitMs(60);
    const lateP = sbFallback.doc._createEl('p');
    lateP.appendChild(sbFallback.doc._createText('晚饭已经做好了哦。'));
    fallbackMesText.replaceChildren(lateP);
    await waitMs(170);
    assert.equal(fallbackMesText.querySelectorAll('.xbw-inline-sms-card').length, 1, '180ms post-gen fallback must hydrate late SPreset DOM rewrite');

    sbFallback.phone.destroy();
  });

  // 33. v0.18.0 Breaking Overhaul Guardrails: Clean Schema v3 Opening/Console/Phone, System Filter & XML/YAML Parsing
  await check('v0180.schemaV3SystemFilterAndCleanSettlement', async () => {
    const openingCode = fs.readFileSync(path.join(ROOT, 'src', 'scripts', '01-XBW_Opening.js'), 'utf8');
    const consoleCode = fs.readFileSync(path.join(ROOT, 'src', 'scripts', '02-XBW_Console.js'), 'utf8');
    const zodCode = fs.readFileSync(path.join(ROOT, 'src', 'scripts', '03-Zod.js'), 'utf8');

    // Opening must emit clean schema v3 without __player__, 武器/道具, 战斗力结算版本, 原著主角是否存在, 顶替所有原著主角
    assert.ok(openingCode.includes(`const BUILD = '${CARD_VERSION}';`));
    assert.ok(openingCode.includes('schema版本: 3'));
    assert.equal(openingCode.includes('statData.角色状态 = {\n      ...(statData.角色状态 ?? {}),\n      __player__:'), false);
    assert.equal(openingCode.includes('原著主角是否存在: true'), false);
    assert.equal(openingCode.includes('战斗力结算版本:'), false);

    // Console uses _战斗力/_关系阶段/_信任阶段/_情欲阶段/_总高潮次数/_收支账本 and 核心水晶 cleanly
    assert.ok(consoleCode.includes(`revision: 'v${CARD_VERSION}-`));
    assert.ok(consoleCode.includes('record.私密档案._总高潮次数'));
    assert.ok(consoleCode.includes('record._战斗力'));
    assert.ok(consoleCode.includes('body.核心水晶'));
    assert.equal(consoleCode.includes('function combatPowerRuleVersion('), false);

    // Zod schema uses clean v0.18.0 derived fields & strips __player__
    assert.ok(zodCode.includes('schema版本: z.coerce.number().prefault(3)'));
    assert.ok(zodCode.includes('delete roles.__player__;'));
    assert.ok(zodCode.includes('_总高潮次数:'));

    // Phone getActiveWorldbookDigest MUST ignore all [本体][变量]/[本体][剧情] system entries while keeping 7-work chapters/locations/rules
    const sbFilter = createPhoneSandbox();
    sbFilter.win.__XBW_CONSOLE__.getActiveWorldbookEntries = async () => [
      { comment: '[本体][变量]公共函数', content: '<%_ define("xbwReadStatData", () => {}); _%>', enabled: true },
      { comment: '[本体][剧情][mvu_plot]核心主持规则', content: '核心主持规则内部说明', enabled: true },
      { comment: '[本体][变量]变量输出格式', content: '<UpdateVariable>内部规则</UpdateVariable>', enabled: true },
      { comment: '[本体][XB2][章节]XB2-C01_第 1 章 相遇', content: '<章节 id="XB2-C01" work="xb2" chapter="1">\n章节核心目标:\n  - 与焰相遇\n</章节>', enabled: true },
      { comment: '[本体][XB2][地点]XB2-LOC-GORMOTT-001_托里格镇', content: '<地点 id="XB2-LOC-GORMOTT-001" work="xb2" name="托里格镇">\n地理与风貌: 古拉中心城镇\n</地点>', enabled: true },
    ];
    const digest = await sbFilter.phone.getActiveWorldbookDigest();
    assert.equal(digest.includes('公共函数'), false, '[本体][变量] must be excluded from phone digest');
    assert.equal(digest.includes('核心主持规则'), false, '[本体][剧情] must be excluded from phone digest');
    assert.equal(digest.includes('变量输出格式'), false, 'system format rule must be excluded from phone digest');
    assert.ok(digest.includes('XB2-C01'), 'active 7-work chapter should appear in phone digest');
    assert.ok(digest.includes('托里格镇'), 'active 7-work location should appear in phone digest');
    sbFilter.phone.destroy();

    // Console normalizeCommittedMvuState derives _-prefixed stages & deletes hallucinated __player__
    const { doc } = createMockDom();
    const statRef = {
      元数据: { schema版本: 3, 卡版本: '0.18.0', 身份锁定: true, 最后更新: '' },
      身份: { 姓名: '莱克斯', 性别与代词: '男', 年龄或外观年龄: 15, 阵营: '', 生死状态: '存活', 所在地点: '古拉', 当前目标: '', 外观与衣着: { 外貌: '', 上装: '', 下装: '', 饰品: '', 其他: '' }, 已知信息: {}, 当前关系标签: {} },
      世界: { 作品ID: 'xb2', 大版本: '异度之刃2', 小版本: '异度之刃2 / 1.0', 章节号: 2, 章节名: '第二章', 地点: { id: 'xb2:c02', 显示名: '古拉' }, 时间点: '0001-01-02 10:00', 模式: '主线' },
      剧情状态: { 待处理事件: {}, 已完成角色事件: {}, 剧情触发器: {} },
      持有: { 金钱: 1500, 硬通货: { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 10 }, 资产: {}, 装备: {}, 背包: {}, 素材: {}, _收支账本: [] },
      角色状态: {
        __player__: { 显示名: '莱克斯' },
        'XB2-CHAR-PYRA-001': {
          显示名: '焰',
          好感度: 55,
          信任度: 65,
          情欲度: 100,
          战力基准: 'T1 灭世天灾级·中阶',
          战力折损: 0,
          御刃者契合度: 'A 级（75）',
          当前在场: true,
          所在地点: '古拉',
        },
        'XB2-CHAR-MYTHRA-001': {
          显示名: '光',
          好感度: 60,
          信任度: 65,
          情欲度: 0,
          战力基准: 'T1 灭世天灾级·高阶',
          战力折损: 0,
          御刃者契合度: 'A 级（75）',
          当前在场: false,
          所在地点: '古拉',
          即时状态: { 同行中: true },
        },
      },
      能力: { 能力条目: {}, 当前限制: {} },
      世界线: { 原著主角处理模式: '扮演原著主角', 是否是原著主角: true, 扮演原著主角ID: 'XB2-CHAR-REX-001', 关键事件承担者: '玩家', 已发生世界线变化: {} },
      控制: { 详细角色上限: 3, 自由探索模式: false, 后日谈模式: false, 世界书条目覆盖: {}, 手动固定详细角色: {}, 跨作品启用: true, 兽形情欲启用: false },
    };
    const mvuBox = { stat_data: statRef };
    const winObj = {
      document: doc,
      innerWidth: 1280,
      innerHeight: 800,
      localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
      SillyTavern: mockTavernWithMessage('test-v0180-console', mvuBox),
      Mvu: { getMvuData: () => mvuBox, replaceMvuData: async next => { mvuBox.stat_data = next.stat_data; return true; } },
      toastr: { info: () => {}, warning: () => {}, error: () => {} },
      setTimeout: fn => { fn(); return 1; },
      clearTimeout: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      HTMLImageElement: class {},
    };
    winObj.window = winObj; winObj.parent = winObj; winObj.top = winObj;
    const cSandbox = {
      window: winObj, document: doc, globalThis: winObj, console,
      Math, Date, Set, Map, JSON, Number, String, Array, Object, RegExp, Error, Promise, URL, WeakSet,
      setTimeout: winObj.setTimeout, clearTimeout: () => {},
      Mvu: winObj.Mvu, SillyTavern: winObj.SillyTavern,
      getCharData: () => ({ name: 'XenobladeWorld', data: { character_book: { entries: [] } } }),
      getWorldbookNames: () => ['XenobladeWorld'],
      getCharWorldbookNames: () => ({ primary: 'XenobladeWorld', additional: [] }),
      getWorldbook: async () => [],
      getLastMessageId: () => 0,
      eventOn: () => {},
      appendInexistentScriptButtons: () => {},
      getButtonEvent: n => n,
    };
    vm.runInNewContext(consoleCode, cSandbox, { filename: '02-XBW_Console.js' });
    await new Promise(r => setTimeout(r, 30));
    const consoleModels = winObj.__XBW_CONSOLE__.getCharacterModels(mvuBox.stat_data);
    const pyraModel = consoleModels.find(m => m.id === 'XB2-CHAR-PYRA-001');
    const mythraModel = consoleModels.find(m => m.id === 'XB2-CHAR-MYTHRA-001');
    assert.equal(pyraModel.presence, true);
    assert.equal(mythraModel.presence, false, 'explicit 当前在场: false must not be overridden by same 所在地点 or 即时状态');
    assert.equal(pyraModel.relationshipStage, '友善');
    assert.equal(pyraModel.trustStage, '深度信赖');
    assert.ok(pyraModel.combatPower && pyraModel.combatPower.startsWith('T'));
    const ledgerCheck = await winObj.__XBW_CONSOLE__.adjustCharacterCurrency({ roleId: '__player__', currencyId: '信用点', delta: 100, summary: 'v0.18.0入账校验' });
    assert.equal(ledgerCheck.ok, true);
    assert.ok(Array.isArray(mvuBox.stat_data.持有._收支账本) && mvuBox.stat_data.持有._收支账本.some(l => l.includes('v0.18.0入账校验')));

    // Opening runtime roundtrip emits explicit 当前在场 booleans for awake vs sleeping/absent characters
    const oDoc = createMockDom().doc;
    const sendTextarea = oDoc.createElement('textarea');
    sendTextarea.id = 'send_textarea';
    oDoc.body.append(sendTextarea);
    const oTimers = new Set();
    const oSetTimeout = (fn, ms) => {
      const id = setTimeout(() => {
        oTimers.delete(id);
        fn();
      }, ms);
      oTimers.add(id);
      return id;
    };
    const oClearTimeout = id => {
      oTimers.delete(id);
      clearTimeout(id);
    };
    const oWin = {
      document: oDoc,
      innerWidth: 1280,
      innerHeight: 800,
      localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
      SillyTavern: mockTavernWithMessage('test-v0180-opening'),
      Mvu: { getMvuData: () => ({ stat_data: {} }), replaceMvuData: async () => true },
      toastr: { info: () => {}, warning: () => {}, error: () => {} },
      Event: class { constructor(t) { this.type = t; } },
      Promise,
      setTimeout: oSetTimeout,
      clearTimeout: oClearTimeout,
      addEventListener: () => {},
      removeEventListener: () => {},
      __XBW_CONSOLE__: {
        ensureBoundWorldbook: async () => 'XenobladeWorld',
        ensureCardRegexAllowed: async () => true,
      },
    };
    oWin.window = oWin; oWin.parent = oWin; oWin.top = oWin;
    try {
      vm.runInNewContext(openingCode, {
        window: oWin,
        document: oDoc,
        globalThis: oWin,
        console,
        Math, Date, Set, Map, JSON, Number, String, Array, Object, RegExp, Error, Promise, URL, WeakSet,
        setTimeout: oSetTimeout, clearTimeout: oClearTimeout,
        Mvu: oWin.Mvu,
        SillyTavern: oWin.SillyTavern,
        getChatMessages: () => [],
        eventOn: () => {},
        getButtonEvent: n => n,
      }, { filename: '01-XBW_Opening.js' });
      await new Promise(r => setTimeout(r, 40));
      const openingApi = oWin.__XBW_OPENING__;
      assert.ok(openingApi?.buildOpeningText && openingApi?.parseOpeningMessage && openingApi?.applyOpeningState);
      const pyraDefaults = openingApi.protagonistOpeningDefaults(openingApi.playableProtagonistById('XB2-CHAR-PYRA-001'), 'xb2');
      assert.ok(pyraDefaults && pyraDefaults.relationships.find(r => r.character.includes('XB2-CHAR-MYTHRA-001'))?.present === false);
      const rexDefaults = openingApi.protagonistOpeningDefaults(openingApi.playableProtagonistById('XB2-CHAR-REX-001'), 'xb2');
      assert.ok(rexDefaults && rexDefaults.relationships.find(r => r.character.includes('XB2-CHAR-AZURDA-001'))?.present === true);
      assert.ok(rexDefaults && rexDefaults.relationships.find(r => r.character.includes('XB2-CHAR-CORINNE-001'))?.present === false);
      const testProfile = openingApi.blankProfile();
      testProfile.identity.name = '焰';
      testProfile.identityFlow = { protagonistMode: 'play_original', playedProtagonistId: 'XB2-CHAR-PYRA-001' };
      testProfile.opening = { workId: 'xb2', work: '异度之刃2', version: '异度之刃2 / 1.0', chapter: 1, location: '阿尔特斯·云海-古代船-封印舱' };
      testProfile.relationships = [
        { character: '莱克斯（XB2-CHAR-REX-001）', affection: 68, trust: 75, present: true, relation: '御刃者', info: '正在身旁同行' },
        { character: '光（XB2-CHAR-MYTHRA-001）', affection: 88, trust: 95, present: false, relation: '半身', info: '目前仍沉睡在深层意识中' },
      ];
      const generatedOpening = openingApi.buildOpeningText(testProfile);
      assert.ok(generatedOpening.includes('当前在场：是') && generatedOpening.includes('当前在场：否'));
      const parsedOpening = openingApi.parseOpeningMessage(generatedOpening);
      assert.equal(parsedOpening.relationships.length, 2);
      assert.equal(parsedOpening.relationships[0].present, true);
      assert.equal(parsedOpening.relationships[1].present, false);
      const openingStat = { 元数据: {}, 角色状态: {} };
      openingApi.applyOpeningState(openingStat, parsedOpening);
      assert.equal(openingStat.角色状态['XB2-CHAR-REX-001'].当前在场, true);
      assert.equal(openingStat.角色状态['XB2-CHAR-MYTHRA-001'].当前在场, false);
      assert.equal(openingStat.角色状态['XB2-CHAR-MYTHRA-001'].所在地点, '');
    } finally {
      for (const id of [...oTimers]) oClearTimeout(id);
    }
  });

  // 34. v0.18.0 Hotfix: Spatial Reality vs Story Tail Context, Proactive Off-Scene Gating & Preset v5 Migration
  await check('v0180.phoneSpatialRealityTailContextAndPresenceGating', async () => {
    const capturedCalls = [];
    const sb = createPhoneSandbox({
      initialStatData: {
        身份: { 姓名: '徐空', 所在地点: '古拉-营地篝火旁', 当前目标: '烤火休整' },
        世界: { 作品ID: 'xb2', 大版本: '异度之刃2', 章节号: 2, 章节名: '第二章', 地点: { id: 'xb2:c02', 显示名: '古拉-营地篝火旁' }, 时间点: '0001-01-01 08:30', 模式: '主线' },
        剧情状态: { 当前事件: 'XB2-C02-CAMP', 当前节点: '夜间烤火谈心' },
        角色状态: {
          'XB2-CHAR-NIA-001': {
            显示名: '尼娅',
            当前在场: true,
            生死状态: '存活',
            所在地点: '古拉-营地篝火旁',
            当前目标: '靠在徐空怀里取暖',
            好感度: 76,
            _关系阶段: '亲密',
            信任度: 72,
            _信任阶段: '深度信赖',
            情欲度: 25,
            _情欲阶段: '微动情潮',
            当前态度: '依恋放松',
            当前关系标签: { 恋人同行: true },
            即时状态: { 依偎烤火: true, 疲惫: false },
            心里话: '赖在徐空怀里喝热茶好暖和，才不想松开',
          },
          'XB2-CHAR-MYTHRA-001': {
            显示名: '光',
            当前在场: false,
            生死状态: '存活',
            所在地点: '',
            已知信息: { 开局档案: '仍在深层意识中沉睡' },
          },
        },
      },
    });
    sb.ctx.chatMetadata.variables = { stat_data: sb.statData };
    sb.setLlmResponder(async opts => {
      capturedCalls.push(opts);
      return '<sms>喂 小声点 茶都要晃洒了</sms>';
    });

    // 1. Auto-trigger MUST silently skip when all added contacts are on-scene (当前在场 === true) or sleeping/sealed
    sb.phone.addContact('XB2-CHAR-NIA-001', { name: '尼娅' });
    sb.phone.addContact('XB2-CHAR-MYTHRA-001', { name: '光' });
    assert.equal(sb.phone.canCharacterSendProactiveSms('XB2-CHAR-NIA-001'), true);
    assert.equal(sb.phone.canCharacterSendProactiveSms('XB2-CHAR-MYTHRA-001'), false, 'sleeping/locked Mythra in ch2 must be excluded');
    const autoAllPresent = await sb.phone.triggerIncomingStoryMessage({ manual: false });
    assert.equal(autoAllPresent, null, 'must NOT fall back to present Nia when no off-scene contact exists');
    assert.equal(capturedCalls.length, 0, 'zero LLM calls when skipped');
    const manualAllPresent = await sb.phone.triggerIncomingStoryMessage({ manual: true });
    assert.equal(manualAllPresent.targetId, '');
    assert.ok(manualAllPresent.skippedReason.includes('都在你身边'), 'manual check shows friendly hint');
    assert.equal(capturedCalls.length, 0);

    // 2. Sex-scene mode suppresses auto-trigger even when an eligible off-scene contact exists; main mode picks ONLY off-scene
    sb.phone.addContact('XB2-CHAR-CORINNE-001', { name: '科琳' });
    sb.statData.世界.模式 = '性爱场景';
    sb.statData.角色状态['XB2-CHAR-CORINNE-001'] = {
      显示名: '科琳',
      当前在场: false,
      生死状态: '存活',
      所在地点: '凡塞特村',
      好感度: 84,
      _关系阶段: '至亲信赖',
      信任度: 90,
      _信任阶段: '生死相托',
      情欲度: 0,
      _情欲阶段: '不适用',
      心里话: '不知道莱克斯和大家在外面吃得暖不暖和',
    };
    const sexSkipped = await sb.phone.triggerIncomingStoryMessage({ manual: false });
    assert.equal(sexSkipped, null, 'sex-scene mode must suppress auto incoming SMS');
    sb.statData.世界.模式 = '主线';

    // 3. Purify dirty long floors (<think>/<lore_search>/<details>/<options>/<style>/<img>/<UpdateVariable>/[XBW_OPENING]) + tail-first truncation
    const padEarly = '早期铺垫动作描写。'.repeat(60);
    const padMid = '中段环境与对话推进段落。'.repeat(160);
    sb.ctx.chat = [
      { is_user: false, is_system: false, name: '旁白', mes: '[XBW_OPENING]\n姓名：徐空\n[/XBW_OPENING]' },
      { is_user: false, is_system: false, name: '叙述者', mes: `${padEarly}更早楼层结尾标记_EARLIER_TAIL` },
      { is_user: true, is_system: false, name: '徐空', mes: '把热茶递给她，顺手拢了拢她肩上的毯子。' },
      {
        is_user: false,
        is_system: false,
        name: '叙述者',
        variables: [{ stat_data: sb.statData }],
        mes: [
          '<think>大段推理草稿不应该出现在小手机摘录开头_THINK_LEAK</think>',
          '<lore_search>世界书检索结果_LORE_LEAK</lore_search>',
          '<story_driver>剧情导演内部指令_DRIVER_LEAK</story_driver>',
          '<details><summary>状态详情</summary>折叠样式杂项_DETAILS_LEAK</details>',
          '<options>1. 继续烤火\n2. 回帐篷</options>',
          '<style>.xbw-status{color:red}</style>',
          '<!-- HTML_COMMENT_LEAK -->',
          '<img src="https://pic.91qubaobao.com/i/test.png" alt="立绘"/>',
          '<UpdateVariable><JSONPatch>[{"op":"replace","path":"/a","value":1}]</JSONPatch></UpdateVariable>',
          '<StatusPlaceHolderImpl/>',
          `正文开篇第一句_HEAD_ANCHOR。${padMid}此刻夜风轻拂，尼娅正靠在徐空怀里、双手捧着热茶杯贴在徐空腿边取暖并轻声笑话他别乱动。`,
          '<npc_log>【幕后小剧场】角色不可知的幕后吐槽_NPCLOG_LEAK</npc_log>',
          '<affinity>尼娅好感数值波动_AFFINITY_LEAK</affinity>',
          '<ooc>作者说明_OOC_LEAK</ooc>',
          '<action_options>1. 顺着毛摸</action_options>',
          '<next_options>2. 添柴火</next_options>',
          '<status_panel>内置面板杂项_PANEL_LEAK</status_panel>',
          '<small_theater>幕后小剧场_THEATER_LEAK</small_theater>',
        ].join('\n'),
      },
    ];
    const transcript = sb.phone.getRecentStoryTranscript(4);
    assert.equal(transcript.includes('THINK_LEAK'), false);
    assert.equal(transcript.includes('LORE_LEAK'), false);
    assert.equal(transcript.includes('DRIVER_LEAK'), false);
    assert.equal(transcript.includes('DETAILS_LEAK'), false);
    assert.equal(transcript.includes('继续烤火'), false);
    assert.equal(transcript.includes('xbw-status'), false);
    assert.equal(transcript.includes('HTML_COMMENT_LEAK'), false);
    assert.equal(transcript.includes('[XBW_OPENING]'), false);
    assert.equal(transcript.includes('NPCLOG_LEAK'), false, 'must strip trailing <npc_log>');
    assert.equal(transcript.includes('AFFINITY_LEAK'), false, 'must strip trailing <affinity>');
    assert.equal(transcript.includes('OOC_LEAK'), false, 'must strip <ooc>');
    assert.equal(transcript.includes('顺着毛摸'), false, 'must strip <action_options>');
    assert.equal(transcript.includes('添柴火'), false, 'must strip <next_options>');
    assert.equal(transcript.includes('PANEL_LEAK'), false, 'must strip <status_panel>');
    assert.equal(transcript.includes('THEATER_LEAK'), false, 'must strip <small_theater>');
    assert.ok(transcript.includes('EARLIER_TAIL'), 'earlier floor must keep tail');
    assert.ok(transcript.includes('HEAD_ANCHOR'), 'latest floor preserves head anchor');
    assert.ok(transcript.includes('…（中略）…'), 'overlong latest floor uses middle elision');
    assert.ok(transcript.includes('尼娅正靠在徐空怀里'), 'latest floor tail scene must reach prompt');

    // Off-scene auto-trigger picks ONLY off-scene Corinne, NEVER on-scene Nia
    const autoOff = await sb.phone.triggerIncomingStoryMessage({ manual: false });
    assert.equal(autoOff?.targetId, 'XB2-CHAR-CORINNE-001');

    // 4. Both manual DM (proactive=false) and proactive DM for in-scene Nia MUST inject full schema v3 anchors + anti-remote spatial rule
    for (const isProactive of [false, true]) {
      capturedCalls.length = 0;
      await sb.phone.requestPrivateReply('XB2-CHAR-NIA-001', { proactive: isProactive });
      assert.equal(capturedCalls.length, 1);
      const fullPrompt = `${capturedCalls[0].system_prompt}\n${capturedCalls[0].user_input}`;
      assert.ok(fullPrompt.includes('亲密'), 'must include _关系阶段');
      assert.ok(fullPrompt.includes('依偎烤火'), 'must include active 即时状态');
      assert.ok(fullPrompt.includes('赖在徐空怀里喝热茶好暖和'), 'must include 心里话');
      assert.ok(fullPrompt.includes('当前空间现实（最高优先级铁律）'), 'must inject spatial reality block');
      assert.ok(fullPrompt.includes('严禁装作异地'), `proactive=${isProactive} must forbid pretending remote`);
      assert.ok(fullPrompt.includes('尼娅正靠在徐空怀里'), 'must include latest tail narrative');
    }

    // Off-scene Corinne gets remote communication reality
    capturedCalls.length = 0;
    await sb.phone.requestPrivateReply('XB2-CHAR-CORINNE-001', { proactive: false });
    const corinnePrompt = `${capturedCalls[0].system_prompt}\n${capturedCalls[0].user_input}`;
    assert.ok(corinnePrompt.includes('不在同一现场') && corinnePrompt.includes('隔空通讯'));

    // 5. DM retry & Group retry preserve spatial reality + tail worldCtx (no 320-char cutoff / no missing worldCtx)
    let dmRetryTurn = 0;
    sb.setLlmResponder(async opts => {
      capturedCalls.push(opts);
      dmRetryTurn += 1;
      if (dmRetryTurn === 1) return '尼娅性格嘴硬心软，决定用终端发消息吐槽徐空烤火的事情。';
      return '<sms>干嘛又看我 喝茶</sms>';
    });
    capturedCalls.length = 0;
    await sb.phone.requestPrivateReply('XB2-CHAR-NIA-001', { proactive: false });
    assert.equal(capturedCalls.length, 2);
    const dmRetryPrompt = `${capturedCalls[1].system_prompt}\n${capturedCalls[1].user_input}`;
    assert.ok(dmRetryPrompt.includes('严禁装作异地') && dmRetryPrompt.includes('尼娅正靠在徐空怀里'), 'DM retry must retain spatial reality & tail narrative');

    const grpId = 'g_camp_trio';
    sb.ctx.chatMetadata.xbw_phone_state.groups[grpId] = {
      id: grpId,
      name: '营火三人组',
      memberIds: ['XB2-CHAR-NIA-001', 'XB2-CHAR-CORINNE-001'],
      unread: 0,
      messages: [],
    };
    sb.emitEvent('chat_changed');
    let grpRetryTurn = 0;
    sb.setLlmResponder(async opts => {
      capturedCalls.push(opts);
      grpRetryTurn += 1;
      if (grpRetryTurn === 1) return '尼娅和科琳正在群里互相询问近况，性格各异。';
      return '<sms from="尼娅">火快熄了 递根柴</sms>';
    });
    capturedCalls.length = 0;
    await sb.phone.requestGroupReplies(grpId, { promptHint: '聊聊现状' });
    assert.equal(capturedCalls.length, 2);
    const grpInitialPrompt = `${capturedCalls[0].system_prompt}\n${capturedCalls[0].user_input}`;
    const grpRetryPrompt = `${capturedCalls[1].system_prompt}\n${capturedCalls[1].user_input}`;
    assert.ok(grpInitialPrompt.includes('依偎烤火') && grpInitialPrompt.includes('赖在徐空怀里喝热茶好暖和'));
    assert.ok(grpRetryPrompt.includes('当前情境：') && grpRetryPrompt.includes('尼娅正靠在徐空怀里'), 'group retry must include worldCtx');

    // 6. Preset schemaRev 4 -> 5 auto-migration keeps user params while custom presets stay untouched
    const migratedBuiltIn = sb.phone.normalizePhonePromptPreset({
      id: 'default_xbw_sms',
      builtIn: true,
      schemaRev: 4,
      temperature: 0.77,
      prompts: [{ id: 'old', role: 'system', content: 'old text' }],
    });
    assert.equal(migratedBuiltIn.schemaRev, 5);
    assert.equal(migratedBuiltIn.temperature, 0.77);
    assert.ok(migratedBuiltIn.prompts.some(b => b.content.includes('空间与在场铁律')));
    const customUntouched = sb.phone.normalizePhonePromptPreset({
      id: 'user_custom_1',
      name: '我的自定义',
      builtIn: false,
      schemaRev: 3,
      prompts: [{ id: 'c1', role: 'system', content: '绝对保留用户内容' }],
    });
    assert.equal(customUntouched.schemaRev, 3);
    assert.equal(customUntouched.prompts[0].content, '绝对保留用户内容');

    // 7. Realistic Mie-preset floor with <story_scene>...</story_scene> + 1200+ chars trailing <memory_log>/<wlog>/<status>/<char_state>
    const scenePad = '码头海风轻吹，货栈灯火通明。'.repeat(55);
    const trailingLogPad = '【平行线事件】阿伐利缇亚商人正在清点货物与潜在事件概率85%记录。'.repeat(28);
    sb.ctx.chat = [
      { is_user: true, is_system: false, name: '徐空', mes: '走吧，焰。' },
      {
        is_user: false,
        is_system: false,
        name: '叙述者',
        variables: [{ stat_data: sb.statData }],
        mes: [
          '<think>内部思考不应该进入正文</think>',
          `<story_scene>${scenePad}焰落后半步站在徐空身侧，随时准备跟着徐空的脚步行动_STORY_SCENE_TAIL。<xbw_msg from="焰" to="徐空">别走太快呀</xbw_msg></story_scene>`,
          `<memory_log>${trailingLogPad}MEMORY_LOG_LEAK</memory_log>`,
          `<wlog>【下回合NPC潜在行动】WLOG_LEAK${'补充日志。'.repeat(50)}</wlog>`,
          `<status>【当前状态】正常 STATUS_TAG_LEAK</status>`,
          '<char_state>CHAR_STATE_LEAK</char_state>',
          '<world_log>WORLD_LOG_LEAK</world_log>',
          '<event_log>EVENT_LOG_LEAK</event_log>',
          '<parallel_events>PARALLEL_EVENTS_LEAK</parallel_events>',
        ].join('\n'),
      },
    ];
    const mieWorldCtx = await sb.phone.buildWorldAndStoryContext();
    assert.ok(mieWorldCtx.includes('STORY_SCENE_TAIL'), 'buildWorldAndStoryContext must preserve <story_scene> tail');
    assert.ok(mieWorldCtx.includes('别走太快呀'), 'must keep <xbw_msg> transcription inside <story_scene>');
    for (const leaked of ['MEMORY_LOG_LEAK', 'WLOG_LEAK', 'STATUS_TAG_LEAK', 'CHAR_STATE_LEAK', 'WORLD_LOG_LEAK', 'EVENT_LOG_LEAK', 'PARALLEL_EVENTS_LEAK', '平行线事件', '下回合NPC潜在行动']) {
      assert.equal(mieWorldCtx.includes(leaked), false, `must NOT leak ${leaked} into worldCtx`);
    }
    sb.phone.destroy();
  });

  // 36. Smartphone OS Home Screen, 6 App Icons, Desktop & Per-Chat Custom Wallpapers
  await check('ui.homeScreenDesktopAndPerChatWallpapers', () => {
    const sb = createPhoneSandbox();
    sb.phone.addContact('尼娅', { name: '尼娅', customAvatarUrl: 'https://pic.91qubaobao.com/i/m2Dk4wOfNg51.webp' });
    sb.phone.addContact('梅勒芙', { name: '梅勒芙' });
    const rawSt = sb.ctx.chatMetadata.xbw_phone_state;
    rawSt.chats['尼娅'] = { unread: 2, lastActive: Date.now(), messages: [{ id: 'm1', sender: '尼娅', senderName: '尼娅', text: '在吗', time: '09:00', seqId: 1 }, { id: 'm1b', sender: '尼娅', senderName: '尼娅', text: '等你回复', time: '09:01', seqId: 2 }] };

    // 1. Default openPhone() lands on Desktop with the original 3 + 4 apps, or 2 + 4 with gacha offce enabled
    sb.phone.openPhone();
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    assert.ok(overlay.querySelector('.xbw-p-shell.is-home-screen'), 'openPhone() must start on Desktop Home Screen');
    assert.ok(overlay.querySelector('.xbw-p-home-widget'), 'Home Screen must show world status widget');
    assert.equal(overlay.querySelector('.xbw-p-nav'), null, 'Home Screen must not render bottom nav');
    const defaultTiles = overlay.querySelectorAll('.xbw-p-app-tile');
    assert.equal(defaultTiles.length, 7, 'v3.0 Default Home Screen must show 7 original app icons while gacha defaults to ON');
    assert.deepEqual(defaultTiles.map(t => t.querySelector('.xbw-p-app-label')?.textContent), ['见闻坛', '委托', '同调', '消息', '通讯录', '壁纸', '设置']);
    assert.ok(overlay.querySelector('.xbw-p-app-grid.is-seven-apps'), '7-icon Home Screen must apply .is-seven-apps three apps plus four dock icons');
    assert.equal(overlay.querySelector('.is-app-msg .xbw-p-app-badge')?.textContent, '2', 'Messages app icon must show unread badge');

    sb.phone.setGachaEnabled(false);
    const tilesOff = overlay.querySelectorAll('.xbw-p-app-tile');
    assert.equal(tilesOff.length, 6, 'Disabling gacha must hide 同调 and collapse cleanly to 6 core icons');
    assert.deepEqual(tilesOff.map(t => t.querySelector('.xbw-p-app-label')?.textContent), ['见闻坛', '委托', '消息', '通讯录', '壁纸', '设置']);
    assert.equal(overlay.querySelector('.xbw-p-app-grid.is-seven-apps'), null, '6-icon Home Screen must use centered pair and four fixed dock icons');

    sb.phone.setGachaEnabled(true);
    const tiles = overlay.querySelectorAll('.xbw-p-app-tile');
    assert.equal(tiles.length, 7, 'Re-enabling gacha must restore 7 original icons');

    // 2. Launch 壁纸 app -> lightweight Home gesture bar (.xbw-p-nav.is-home-bar) & top Home button -> click returns Home
    tiles.find(t => t.dataset.appId === 'wallpaper').click();
    assert.ok(overlay.querySelector('.xbw-p-wall-editor'), 'clicking 壁纸 tile must open wallpaper editor');
    assert.ok(overlay.querySelector('.xbw-p-nav.is-home-bar'), 'inside app must show lightweight Home gesture bar');
    assert.ok(overlay.querySelector('.xbw-p-icon-btn.is-home-btn'), 'inside app statusbar must show Home button');
    overlay.querySelector('.xbw-p-home-pill').click();
    assert.ok(overlay.querySelector('.xbw-p-shell.is-home-screen'), 'Home gesture pill must return to Home Screen');

    // 3. Desktop Wallpaper presets, unsafe URL rejection, dim/blur sliders & localStorage persistence
    const badRes = sb.phone.saveDesktopWallpaper({ mode: 'url', url: 'javascript:alert(1)' });
    assert.equal(badRes.wallpaper.mode, 'default', 'unsafe javascript: wallpaper URL must be rejected');
    const htmlDataRes = sb.phone.saveDesktopWallpaper({ mode: 'upload', dataUrl: 'data:text/html,<script>1</script>' });
    assert.equal(htmlDataRes.wallpaper.mode, 'default', 'non-raster data:text/html upload must be rejected');

    sb.phone.openPhone('wallpaper');
    const xb2Preset = overlay.querySelectorAll('.xbw-p-wall-preset').find(b => b.textContent.includes('XB2'));
    assert.ok(xb2Preset, 'must show XB2 preset tile');
    xb2Preset.click();
    assert.equal(sb.phone.getDesktopWallpaper().mode, 'preset');
    assert.equal(sb.phone.getDesktopWallpaper().presetId, 'xb2');
    const rangeInputs = overlay.querySelectorAll('input.xbw-p-wall-range');
    assert.equal(rangeInputs.length, 2, 'must render dim and blur range sliders');
    rangeInputs[0].value = '60';
    rangeInputs[0].dispatchEvent({ type: 'change', target: rangeInputs[0] });
    rangeInputs[1].value = '6';
    rangeInputs[1].dispatchEvent({ type: 'change', target: rangeInputs[1] });
    assert.equal(sb.phone.getDesktopWallpaper().dim, 60);
    assert.equal(sb.phone.getDesktopWallpaper().blur, 6);

    sb.phone.goHome();
    const homeWallImg = overlay.querySelector('.xbw-p-shell.has-home-wall .xbw-p-wall-layer.is-desktop img.xbw-p-wall-img');
    assert.ok(homeWallImg, 'Home Screen must render desktop wallpaper image');
    assert.equal(homeWallImg.src, 'https://pic.91qubaobao.com/i/W1YiTa4f0bUM.webp');
    assert.equal(homeWallImg.referrerPolicy, 'no-referrer');
    assert.equal(homeWallImg.loading, 'lazy');
    assert.ok(sb.win.localStorage.getItem('xenoblade-world:phone-wallpapers:v1')?.includes('W1YiTa4f0bUM.webp'), 'desktop wallpaper must persist in localStorage');

    // Settings shortcut must also expose desktop wallpaper customization
    sb.phone.openPhone('settings');
    assert.ok(overlay.textContent.includes('桌面壁纸：XB2'), 'Settings must display current desktop wallpaper label');
    const toggleWallInSet = overlay.querySelectorAll('button').find(b => b.textContent === '快捷设置');
    assert.ok(toggleWallInSet);
    toggleWallInSet.click();
    assert.ok(overlay.querySelector('.xbw-p-wall-editor'), 'Settings quick toggle must open shared wallpaper editor');

    // 4. QuotaExceededError protection must keep previous saved wallpaper intact
    const origSetItem = sb.win.localStorage.setItem;
    sb.win.localStorage.setItem = (k, v) => {
      if (k === 'xenoblade-world:phone-wallpapers:v1') {
        const err = new Error('QuotaExceededError');
        err.name = 'QuotaExceededError';
        throw err;
      }
      return origSetItem.call(sb.win.localStorage, k, v);
    };
    const qRes = sb.phone.saveDesktopWallpaper({ mode: 'url', url: 'https://example.com/big.webp' });
    assert.equal(qRes.ok, false);
    assert.equal(qRes.quotaExceeded, true);
    assert.equal(sb.phone.getDesktopWallpaper().presetId, 'xb2', 'failed quota write must keep prior wallpaper intact');
    sb.win.localStorage.setItem = origSetItem;

    // 5. Per-Contact Chat Wallpaper isolation, portrait/avatar one-tap, error fallback & cross-reload persistence
    sb.phone.openPhoneToChat('dm:尼娅');
    const wallBtn = overlay.querySelectorAll('.xbw-p-chat-head button').find(b => b.textContent === '背景');
    assert.ok(wallBtn, 'conversation header must include 背景 button');
    wallBtn.click();
    const useAvatarBtn = overlay.querySelectorAll('button').find(b => b.textContent.includes('使用该角色立绘/头像'));
    assert.ok(useAvatarBtn && !useAvatarBtn.disabled, '尼娅 with customAvatarUrl must enable one-tap portrait/avatar chat wallpaper');
    useAvatarBtn.click();
    assert.equal(sb.phone.getChatWallpaper('dm:尼娅').mode, 'avatar');
    const chatWallImg = overlay.querySelector('.xbw-p-chat-stage.has-chat-wall .xbw-p-wall-layer.is-chat img.xbw-p-wall-img');
    assert.ok(chatWallImg, '尼娅 chat stage must render per-contact background image');
    assert.equal(chatWallImg.src, 'https://pic.91qubaobao.com/i/m2Dk4wOfNg51.webp');
    assert.equal(overlay.querySelector('.xbw-p-chat-head .is-accent')?.textContent, '同步', 'first .is-accent in chat head must remain 同步 button');

    // Switching to 梅勒芙 must stay isolated on default until set independently
    sb.phone.openPhoneToChat('dm:梅勒芙');
    assert.equal(sb.phone.getChatWallpaper('dm:梅勒芙').mode, 'default');
    assert.equal(overlay.querySelector('.xbw-p-chat-stage.has-chat-wall'), null, '梅勒芙 must NOT inherit 尼娅 wallpaper');
    sb.phone.saveChatWallpaper('dm:梅勒芙', { mode: 'preset', presetId: 'torna', dim: 50, blur: 4 });
    sb.phone.openPhoneToChat('dm:尼娅');
    assert.equal(sb.phone.getChatWallpaper('dm:尼娅').mode, 'avatar', '尼娅 wallpaper must stay intact');

    // Broken image fallback cleans up cleanly
    const liveChatImg = overlay.querySelector('.xbw-p-chat-stage.has-chat-wall img.xbw-p-wall-img');
    liveChatImg.dispatchEvent({ type: 'error', target: liveChatImg });
    assert.equal(overlay.querySelector('.xbw-p-wall-layer.is-chat img.xbw-p-wall-img'), null, 'failed wallpaper image must remove broken img cleanly');

    // Reload persistence check across fresh sandbox
    const savedEntries = Object.fromEntries(sb.storageMap);
    sb.phone.destroy();
    const sb2 = createPhoneSandbox({ initialStorage: savedEntries });
    assert.equal(sb2.phone.getDesktopWallpaper().presetId, 'xb2');
    assert.equal(sb2.phone.getDesktopWallpaper().dim, 60);
    assert.equal(sb2.phone.getChatWallpaper('dm:尼娅').mode, 'avatar');
    assert.equal(sb2.phone.getChatWallpaper('dm:梅勒芙').presetId, 'torna');
    sb2.phone.clearChatWallpaper('dm:尼娅');
    sb2.phone.resetDesktopWallpaper();
    assert.equal(sb2.phone.getChatWallpaper('dm:尼娅').mode, 'default');
    assert.equal(sb2.phone.getDesktopWallpaper().mode, 'default');
    sb2.phone.destroy();
  });

  // 37. v0.20.3 Slim Gacha: Pure Character Assets, Idempotent Shard Milestones, Binary Single/Ten-Pull & All-22 Credit Graduation
  await check('gacha.v0203SlimBinaryShardsCreditsAndAssets', async () => {
    const sb = createPhoneSandbox();

    // 1. Verify kept character/altar WebP assets (altarBg + crystals.origin + 2 crests + 22 Rare Blade avatars = 26 unique verified WebPs)
    const assets = sb.phone.GACHA_UI_ASSETS;
    const bladeAvatars = sb.phone.getRareBladePool().map(b => b.avatar);
    assert.equal(bladeAvatars.length, 22);
    assert.deepEqual([...Object.keys(assets.crystals)], ['origin']);
    assert.deepEqual([...Object.keys(assets.rewards)], ['common_crest', 'ssr_crest']);
    const all26 = [
      assets.altarBg,
      assets.crystals.origin,
      assets.rewards.common_crest,
      assets.rewards.ssr_crest,
      ...bladeAvatars,
    ];
    assert.equal(all26.length, 26);
    assert.equal(all26.every(u => /^https:\/\/pic\.91qubaobao\.com\/i\/[A-Za-z0-9]+\.webp$/.test(u)), true);
    assert.equal(new Set(all26).size, 26);

    // 2. Verify slim Gacha UI: 3 subtabs, 3 pool tabs, 2 pull buttons, status pills, zero +测试补给/shop/crystal/booster DOM
    sb.ctx.chatMetadata.variables = { stat_data: sb.statData };
    sb.statData.世界.章节号 = 2;
    sb.statData.角色状态['XB2-CHAR-NIA-001'] = { 显示名: '尼娅', 好感度: 55, 已知信息: { 属性: '水' } };
    sb.phone.openPhone('gacha');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    assert.equal(overlay.querySelectorAll('button').some(b => b.textContent.includes('测试补给')), false, '+测试补给 must NOT appear on Gacha screen');
    assert.equal(overlay.querySelectorAll('.xbw-p-gacha-subtab').length, 3, 'Slim Gacha must expose exactly 3 subtabs');
    const poolTabEls = overlay.querySelectorAll('.xbw-p-pool-tab');
    assert.equal(poolTabEls.length, 3, 'Slim Gacha must expose 3 pure-character pool tabs');
    assert.deepEqual(
      poolTabEls.map(b => b.querySelector('span')?.textContent),
      ['异域来客UP', '时空结缘池', '阿尔斯特22异刃'],
      'Pool tab <span> labels must render non-empty Chinese pool titles',
    );
    assert.equal(
      poolTabEls.every(b => Boolean(b.title) && !b.title.includes('undefined')),
      true,
      'Pool tab title tooltips must never contain undefined',
    );
    const pullBtns = overlay.querySelectorAll('.xbw-p-pull-btn');
    assert.equal(pullBtns.length, 2, 'Slim Gacha must expose exactly 2 pull buttons (单抽/十连)');
    assert.ok(pullBtns[0].textContent.includes('单抽（1 碎片）'));
    assert.ok(pullBtns[1].textContent.includes('十连（10 碎片）'));
    assert.ok(overlay.querySelector('.xbw-p-gacha-shard-pill')?.textContent.includes('起源碎片'));
    assert.ok(overlay.querySelector('.xbw-p-gacha-credit-pill')?.textContent.includes('信用点'));
    assert.ok(overlay.querySelector('.xbw-p-gacha-pity-pill')?.textContent.includes('保底'));
    const altarBg = overlay.querySelector('img.xbw-p-gacha-altar-bg');
    assert.ok(altarBg && altarBg.src === assets.altarBg && altarBg.referrerPolicy === 'no-referrer');
    const orbImg = overlay.querySelector('img.xbw-p-crystal-img');
    assert.ok(orbImg && orbImg.src === assets.crystals.origin);

    // 3. Automatic Idempotent Chapter & Affection 40/75/90 Milestones award ONLY 起源碎片 (zero bag items)
    sb.emitEvent('message_received');
    await new Promise(r => setTimeout(r, 15));
    // 10 starter + chapter xb2:2 (+10) + Nia aff 40 (+6) = 26 shards; 持有.背包 stays empty!
    assert.equal(sb.phone.getLiveOriginShards(), 26);
    assert.equal(sb.statData.持有.硬通货.起源碎片, 26);
    assert.deepEqual(sb.statData.持有.背包, {}, 'Milestones must ONLY grant 起源碎片 with zero bag crystals/boosters');
    sb.emitEvent('message_swiped');
    sb.statData.角色状态['XB2-CHAR-NIA-001'].好感度 = 25;
    sb.emitEvent('message_received');
    sb.statData.角色状态['XB2-CHAR-NIA-001'].好感度 = 60;
    sb.emitEvent('message_received');
    await new Promise(r => setTimeout(r, 15));
    assert.equal(sb.phone.getLiveOriginShards(), 26, 'Swipe & affection re-cross must never double pay milestones');

    // 4. Ten-Pull costs 10 shards, aggregates all miss credits (+200 each) into ONE atomic MVU credit + 1 ledger line
    const moneyBefore10 = sb.statData.持有.金钱;
    const ledgerBefore10 = (sb.statData.持有._收支账本 || []).length;
    const batch10 = sb.phone.rollResonanceBatch({
      count: 10,
      poolMode: 'alrest_blade',
      rng: () => 0.99,
    });
    assert.equal(batch10.ok, true);
    assert.equal(batch10.count, 10);
    assert.equal(batch10.shardCost, 10);
    assert.equal(batch10.totalCreditReward, 2000);
    await batch10.mvuPromise;
    assert.equal(sb.phone.getLiveOriginShards(), 16);
    assert.equal(sb.statData.持有.金钱, moneyBefore10 + 2000, '10 misses must credit +2000 into /持有/金钱');
    const added10Ledger = (sb.statData.持有._收支账本 || []).slice(ledgerBefore10);
    assert.equal(added10Ledger.length, 2, '10-pull must emit 1 shard deduction + 1 summarized credit settlement (no 10-line spam)');
    assert.equal(added10Ledger.filter(x => x.includes('信用点')).length, 1);
    const tenShardLine = added10Ledger.find(x => x.includes('起源碎片')) || '';
    assert.ok(tenShardLine.includes('阿尔斯特22异刃') && !tenShardLine.includes('alrest_blade'), 'Ten-pull ledger summary must record Chinese pool title instead of English pool ID');
    assert.deepEqual(sb.statData.持有.背包, {}, '10 misses must NEVER insert items into 持有.背包');
    assert.equal(sb.phone.getState().gacha.pityCount, 10);

    // 5. All-22 Rare Blades owned -> SSR hit gives +2000 credits, SR hit gives +1200 credits directly into MVU money
    const st = sb.ctx.chatMetadata.xbw_phone_state;
    st.gacha.ownedRareIds = sb.phone.getRareBladePool().map(b => b.id);
    sb.statData.持有.硬通货.起源碎片 = 20;
    sb.phone.openPhone('gacha');
    const ssrPoolIdx = sb.phone.getRareBladePool().findIndex(b => String(b.rarity).startsWith('SSR'));
    assert.ok(ssrPoolIdx >= 0);
    const ssrPickRng = () => {
      // roll=0.01 hits character, then echo index selects an SSR blade
      const vals = [0.01, (ssrPoolIdx + 0.01) / 22];
      let k = 0;
      return () => vals[k++ % vals.length];
    };
    const moneyBeforeDup = sb.statData.持有.金钱;
    const dupSsr = sb.phone.rollSingleResonance({ poolMode: 'alrest_blade', rng: ssrPickRng() });
    assert.equal(dupSsr.ok, true);
    assert.equal(dupSsr.result.isDuplicateConversion, true);
    assert.equal(dupSsr.creditReward, 2000);
    await dupSsr.mvuPromise;
    assert.equal(sb.statData.持有.金钱, moneyBeforeDup + 2000);

    const srPoolIdx = sb.phone.getRareBladePool().findIndex(b => String(b.rarity).startsWith('SR'));
    const srPickRng = (() => {
      const vals = [0.01, (srPoolIdx + 0.01) / 22];
      let k = 0;
      return () => vals[k++ % vals.length];
    })();
    const dupSr = sb.phone.rollSingleResonance({ poolMode: 'alrest_blade', rng: srPickRng });
    assert.equal(dupSr.ok, true);
    assert.equal(dupSr.result.isDuplicateConversion, true);
    assert.equal(dupSr.creditReward, 1200);
    await dupSr.mvuPromise;
    assert.equal(sb.statData.持有.金钱, moneyBeforeDup + 3200);
    assert.deepEqual(sb.statData.持有.背包, {}, 'Duplicate credit conversions must NOT write items into 持有.背包');

    // Verify Codex view renders KOS-MOS WebP avatar cleanly
    sb.phone.openPhone('gacha');
    overlay.querySelector('[data-subtab="codex"]').click();
    const kosmosImg = overlay.querySelectorAll('img').find(img => img.src === 'https://pic.91qubaobao.com/i/vbc3kxLo0pBd.webp');
    assert.ok(kosmosImg, 'Codex must render KOS-MOS WebP avatar');

    // Verify UI click on 单抽（1 碎片） executes end-to-end and History subtab renders GACHA_CONFIG rules + pull log
    sb.phone.saveApiSettings({ skipGachaAnimation: true });
    overlay.querySelector('[data-subtab="pull"]').click();
    const shardsPreClick = sb.phone.getLiveOriginShards();
    overlay.querySelector('[data-pull-count="1"]').click();
    await new Promise(r => setTimeout(r, 15));
    assert.equal(sb.phone.getLiveOriginShards(), shardsPreClick - 1, 'Clicking UI 单抽（1 碎片） must deduct 1 shard');
    overlay.querySelector('[data-subtab="history"]').click();
    const histText = overlay.textContent || '';
    assert.ok(histText.includes('抽卡数值与保底规则一览') && histText.includes('12%') && histText.includes('20 抽硬保底'));

    sb.phone.destroy();
  });

  // 38. v0.18.0: pic.91qubaobao.com migration, 90 WebP character assets, 0ms zero-ghost switch, L1 LRU + fallback + 60s failure TTL
  await check('media.domainMigrationZeroGhostSwitchAndCache', async () => {
    const openingSrc = fs.readFileSync(path.join(ROOT, 'src', 'scripts', '01-XBW_Opening.js'), 'utf8');
    const consoleSrc = fs.readFileSync(path.join(ROOT, 'src', 'scripts', '02-XBW_Console.js'), 'utf8');
    const phoneSrc = fs.readFileSync(path.join(ROOT, 'src', 'scripts', '04-XBW_Phone.js'), 'utf8');

    const oldAssetUrlRe = /https?:\/\/img\.ghuaoi\.cc\.cd\b/;
    assert.equal(oldAssetUrlRe.test(openingSrc), false, '01-XBW_Opening.js must have zero primary URLs on old domain');
    assert.equal(oldAssetUrlRe.test(consoleSrc), false, '02-XBW_Console.js must have zero primary URLs on old domain');
    assert.equal(oldAssetUrlRe.test(phoneSrc), false, '04-XBW_Phone.js must have zero primary URLs on old domain');
    assert.ok((openingSrc.match(/https:\/\/pic\.91qubaobao\.com\/i\/[A-Za-z0-9]+\.webp/g) || []).length >= 16);
    assert.ok((phoneSrc.match(/https:\/\/pic\.91qubaobao\.com\/i\/[A-Za-z0-9]+\.webp/g) || []).length >= 68);
    assert.equal(/https:\/\/pic\.91qubaobao\.com\/i\/[A-Za-z0-9]+\.png\b/.test(consoleSrc), false, 'All 90 console character PNGs must be migrated to .webp');
    assert.ok((consoleSrc.match(/https:\/\/pic\.91qubaobao\.com\/i\/[A-Za-z0-9]+\.webp/g) || []).length >= 120);
    assert.ok(consoleSrc.includes('static.wikia.nocookie.net'), 'Legacy Wikia compatibility preserved');
    assert.ok(consoleSrc.includes('.xbw-img-pending{opacity:0!important;transition:none!important}'));

    // Build real 02-XBW_Console sandbox under simulated LAN HTTP (caches === undefined)
    const { doc } = createMockDom();
    let fakeNow = 100000;
    class MockDate extends Date { static now() { return fakeNow; } }
    let blobSeq = 0;
    const createdBlobs = [];
    const revokedBlobs = [];
    const mockUrlApi = {
      createObjectURL: () => {
        const u = `blob:http://192.168.1.10:8123/${++blobSeq}`;
        createdBlobs.push(u);
        return u;
      },
      revokeObjectURL: u => { revokedBlobs.push(u); },
    };

    const fetchDeferreds = new Map();
    const fetchCounts = new Map();
    let failAllHosts = new Set();
    let failPrimaryOnly = new Set();
    let immediateFetch = false;

    const mockFetch = async url => {
      const clean = String(url);
      fetchCounts.set(clean, (fetchCounts.get(clean) || 0) + 1);
      if (clean.startsWith('https://pic.91qubaobao.com/') && failPrimaryOnly.has(clean)) {
        return { ok: false, status: 502, type: 'cors', headers: { get: () => '' } };
      }
      if (failAllHosts.has(clean) || (clean.startsWith('https://img.ghuaoi.cc.cd/') && failAllHosts.has(clean.replace('https://img.ghuaoi.cc.cd/', 'https://pic.91qubaobao.com/')))) {
        return { ok: false, status: 404, type: 'cors', headers: { get: () => '' } };
      }
      if (immediateFetch) {
        return {
          ok: true,
          status: 200,
          type: 'cors',
          headers: { get: () => 'image/webp' },
          clone() { return this; },
          blob: async () => ({ size: 1234, type: 'image/webp' }),
        };
      }
      return new Promise(resolve => {
        if (!fetchDeferreds.has(clean)) fetchDeferreds.set(clean, []);
        fetchDeferreds.get(clean).push(() => resolve({
          ok: true,
          status: 200,
          type: 'cors',
          headers: { get: () => 'image/webp' },
          clone() { return this; },
          blob: async () => ({ size: 2048, type: 'image/webp' }),
        }));
      });
    };

    const resolveUrl = u => {
      const list = fetchDeferreds.get(u) || [];
      while (list.length) list.shift()();
    };

    const statState = {
      元数据: { schema版本: 3, 卡版本: '0.18.0', 身份锁定: true, 最后更新: '0001-01-02 18:30' },
      身份: { 姓名: '雷克斯', 性别与代词: '男', 年龄或外观年龄: 15, 种族或出身: '打捞员', 身份来历: '原著主角', 阵营: '阿伐利缇亚', 生死状态: '存活', 所在地点: '古拉', 当前目标: '前往乐园', 外观与衣着: {}, 已知信息: {}, 当前关系标签: {} },
      世界: { 作品ID: 'xb2', 大版本: '异度之刃2', 小版本: 'v0.18.0', 章节号: 1, 章节名: '第一章', 地点: { id: 'loc-1', 显示名: '古拉·托里格镇' }, 时间点: '0001-01-02 18:30', 模式: '主线' },
      剧情状态: { 当前事件: 'E1', 当前节点: 'N1', 下一节点: 'N2', 上一事件: '', 长期目标: '前往乐园', 剧情触发器: {} },
      持有: { 金钱: 1000, 硬通货: { 诺彭金币: 2, 以太结晶: 5, 起源碎片: 10 }, 装备: {}, 背包: {}, 素材: {}, 资产: {}, _收支账本: [] },
      角色状态: {
        'XB2-CHAR-TORA-001': { 显示名: '托拉', 性别: '男', 好感度: 55, 信任度: 60, 当前在场: true, 生死状态: '存活' },
        'XB2-CHAR-POPPI-001': { 显示名: '花', 性别: '女', 好感度: 60, 信任度: 70, 当前在场: true, 生死状态: '存活' },
        'XB2-CHAR-ZEKE-001': { 显示名: '齐格', 性别: '男', 好感度: 50, 信任度: 55, 当前在场: true, 生死状态: '存活' },
        'XB2-CHAR-MORAG-001': { 显示名: '梅勒芙', 性别: '女', 好感度: 52, 信任度: 58, 当前在场: true, 生死状态: '存活' },
      },
    };
    const mvuBox = { stat_data: statState };
    const idleQueue = [];
    const winObj = {
      document: doc,
      innerWidth: 390,
      innerHeight: 844,
      URL: mockUrlApi,
      fetch: mockFetch,
      caches: undefined, // Simulate non-secure LAN HTTP where Cache API is absent
      Date: MockDate,
      navigator: {},
      localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
      SillyTavern: mockTavernWithMessage('test-media-38', mvuBox),
      Mvu: { getMvuData: () => mvuBox, replaceMvuData: async next => { mvuBox.stat_data = next.stat_data; return true; } },
      toastr: { info: () => {}, warning: () => {}, error: () => {} },
      setTimeout,
      clearTimeout,
      requestIdleCallback: fn => { idleQueue.push(fn); return idleQueue.length; },
      addEventListener: () => {},
      removeEventListener: () => {},
      HTMLImageElement: doc._createEl('img').constructor,
    };
    winObj.window = winObj;
    winObj.parent = winObj;
    winObj.top = winObj;

    const statusRoot = doc._createEl('div');
    statusRoot.className = 'xbw-status-root';
    statusRoot.dataset.xbwLayout = 'v3';
    const scrollWrap = doc._createEl('div');
    scrollWrap.className = 'xbw-status-scroll';
    const mk = (tag, cls, attrs = {}) => {
      const n = doc._createEl(tag);
      if (cls) n.className = cls;
      Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
      return n;
    };
    const avatarEl = mk('img', 'xbw-status-avatar-image', { 'data-field': 'avatar' });
    const portraitEl = mk('img', 'xbw-status-portrait-image', { 'data-field': 'portrait' });
    let decodeRejectNext = false;
    avatarEl.decode = () => (decodeRejectNext ? Promise.reject(new Error('decode err')) : Promise.resolve());
    portraitEl.decode = () => (decodeRejectNext ? Promise.reject(new Error('decode err')) : Promise.resolve());

    const statusPane = mk('section', 'xbw-status-pane', { 'data-xbw-pane': 'status' });
    const avatarFrame = mk('div', 'xbw-status-avatar-frame', { 'data-field': 'avatarFrame' });
    avatarFrame.append(avatarEl);
    statusPane.append(mk('div', 'xbw-status-relation-rail', { 'data-field': 'relationRail' }), avatarFrame);
    const panes = mk('div', 'xbw-status-panes');
    panes.append(mk('section', 'xbw-status-pane', { 'data-xbw-pane': 'player' }), statusPane);
    scrollWrap.append(portraitEl, panes);
    const footer = mk('div', 'xbw-status-footer');
    statusRoot.append(scrollWrap, footer);
    doc.body.appendChild(statusRoot);

    const cSandbox = {
      window: winObj,
      document: doc,
      globalThis: winObj,
      console,
      Math, Date: MockDate, Set, Map, JSON, Number, String, Array, Object, RegExp, Error, Promise, URL, WeakMap, WeakSet,
      fetch: mockFetch,
      setTimeout, clearTimeout,
      Mvu: winObj.Mvu,
      SillyTavern: winObj.SillyTavern,
      getCharData: () => ({ name: 'XenobladeWorld', data: { character_book: { entries: [] } } }),
      getWorldbookNames: () => ['XenobladeWorld'],
      getCharWorldbookNames: () => ({ primary: 'XenobladeWorld', additional: [] }),
      getWorldbook: async () => [],
      getLastMessageId: () => 0,
      eventOn: () => {},
      appendInexistentScriptButtons: () => {},
      getButtonEvent: n => n,
    };
    vm.runInNewContext(consoleSrc, cSandbox, { filename: '02-XBW_Console.js' });
    await new Promise(r => setTimeout(r, 30));

    const con = winObj.__XBW_CONSOLE__;
    const cache = winObj.__XBW_MEDIA_CACHE__;
    assert.ok(cache && typeof cache.getSyncUrl === 'function' && typeof cache.resolve === 'function');
    assert.equal(cache.maxEntries, 96);
    assert.equal(cache.stats().l2Available, false, 'LAN HTTP gracefully reports l2Available=false');

    const visTora = con.getCharacterVisual('XB2-CHAR-TORA-001', '托拉');
    const visA = con.getCharacterVisual('XB2-CHAR-POPPI-001', '花');
    const visB = con.getCharacterVisual('XB2-CHAR-MORAG-001', '梅勒芙');
    const visC = con.getCharacterVisual('XB2-CHAR-ZEKE-001', '齐格');
    const urlTora = visTora.avatars[0];
    const urlA = visA.avatars[0];
    const urlB = visB.avatars[0];
    const urlC = visC.avatars[0];
    assert.ok([urlTora, urlA, urlB, urlC].every(u => u.startsWith('https://pic.91qubaobao.com/i/') && u.endsWith('.webp')));

    const liveAvatar = () => statusRoot.querySelector('[data-xbw-pane="status"] [data-field="avatar"]');
    assert.ok(liveAvatar(), 'Hydrated status pane must contain live avatar img');

    // Rapid switch A (花) -> B (梅勒芙) -> C (齐格) while A & B remain stalled
    const clickChip = id => {
      const chip = statusRoot.querySelector(`[data-character-id="${id}"]`);
      assert.ok(chip, `Missing chip for ${id}`);
      chip.click();
    };
    clickChip('XB2-CHAR-POPPI-001');
    assert.equal(liveAvatar().classList.contains('xbw-img-pending'), true, 'Cold switch to A immediately hides old bitmap');
    assert.equal(liveAvatar().getAttribute('src'), null, 'Cold switch clears src immediately');

    clickChip('XB2-CHAR-MORAG-001');
    assert.equal(liveAvatar().classList.contains('xbw-img-pending'), true);
    assert.equal(liveAvatar().getAttribute('src'), null);

    clickChip('XB2-CHAR-ZEKE-001');
    assert.equal(liveAvatar().classList.contains('xbw-img-pending'), true);
    assert.equal(liveAvatar().getAttribute('src'), null);

    // Resolve C first (including portrait) -> C renders cleanly
    await Promise.resolve();
    resolveUrl(urlC);
    resolveUrl(visC.portraits[0]);
    await new Promise(r => setTimeout(r, 15));
    const zekeBlobUrl = liveAvatar().src;
    assert.ok(zekeBlobUrl.startsWith('blob:http://192.168.1.10:8123/'), `Expected C blob URL, got ${zekeBlobUrl}`);
    assert.equal(liveAvatar().classList.contains('xbw-img-pending'), false, 'Pending cleared once C decoded');
    assert.equal(cache.getSyncUrl(urlC), zekeBlobUrl);

    // Now resolve stale slow Tora, A & B -> C MUST NOT be overwritten!
    resolveUrl(urlTora);
    resolveUrl(visTora.portraits[0]);
    resolveUrl(urlA);
    resolveUrl(visA.portraits[0]);
    resolveUrl(urlB);
    resolveUrl(visB.portraits[0]);
    await new Promise(r => setTimeout(r, 15));
    assert.equal(liveAvatar().src, zekeBlobUrl, 'Stale slow A/B fetches must never overwrite C');
    assert.equal(liveAvatar().dataset.xbwSource, urlC);
    assert.equal(liveAvatar().classList.contains('xbw-img-pending'), false);

    // Switch to B (now warm in L1) then immediately back to hot C -> 0ms sync swap without extra fetch or pending class
    clickChip('XB2-CHAR-MORAG-001');
    assert.equal(liveAvatar().classList.contains('xbw-img-pending'), false, 'Hot cache hit on B skips pending state');
    const fetchCountBeforeHotSwitch = fetchCounts.get(urlC) || 0;
    clickChip('XB2-CHAR-ZEKE-001');
    assert.equal(liveAvatar().classList.contains('xbw-img-pending'), false, 'Hot cache hit skips pending state (0ms)');
    assert.equal(liveAvatar().src, zekeBlobUrl, 'Hot cache hit synchronously restores blob URL');
    assert.equal(fetchCounts.get(urlC) || 0, fetchCountBeforeHotSwitch, 'Hot hit makes zero network calls');

    // Verify 04-XBW_Phone.js reuses HOST.__XBW_MEDIA_CACHE__.getSyncUrl
    const sbPhone = createPhoneSandbox({ initialStatData: statState });
    sbPhone.win.__XBW_MEDIA_CACHE__ = cache;
    sbPhone.win.__XBW_CONSOLE__.getCharacterVisual = (id, nm) => con.getCharacterVisual(id, nm);
    sbPhone.phone.addContact('XB2-CHAR-ZEKE-001', { name: '齐格' });
    sbPhone.phone.openPhone('contacts');
    const phoneOverlay = sbPhone.doc.querySelector('#xbw-phone-overlay');
    const zekePhoneImg = phoneOverlay.querySelectorAll('img').find(im => im.alt === '齐格');
    assert.ok(zekePhoneImg && zekePhoneImg.src === zekeBlobUrl, '04-XBW_Phone must reuse shared blob cache URL synchronously');
    sbPhone.phone.destroy();

    // Verify 1-hop overseas fallback (pic.91qubaobao.com 502 -> img.ghuaoi.cc.cd 200)
    immediateFetch = true;
    const mirrorTarget = 'https://pic.91qubaobao.com/i/MIRROROK99.webp';
    failPrimaryOnly.add(mirrorTarget);
    const mirroredBlob = await cache.resolve(mirrorTarget);
    assert.ok(mirroredBlob.startsWith('blob:'));
    assert.equal(fetchCounts.get(mirrorTarget), 1);
    assert.equal(fetchCounts.get('https://img.ghuaoi.cc.cd/i/MIRROROK99.webp'), 1);

    // Verify 60s failure cooldown + automatic retry after 60s
    const retryTarget = 'https://pic.91qubaobao.com/i/RETRY60SEC.webp';
    const retryImg = doc._createEl('img');
    retryImg.decode = () => Promise.resolve();
    failAllHosts.add(retryTarget);
    con.setStatusImage(retryImg, retryTarget, '重试测试');
    await new Promise(r => setTimeout(r, 15));
    assert.equal(retryImg.hidden, true, 'Failed image hides after failure');
    assert.ok(retryImg.dataset.xbwFailedUrls?.includes(retryTarget));
    // Within 60s (< 60000ms) -> remains blocked even if network recovers
    failAllHosts.delete(retryTarget);
    fakeNow += 30000;
    const callsBeforeCooldown = fetchCounts.get(retryTarget) || 0;
    const shownDuringCooldown = con.setStatusImage(retryImg, retryTarget, '重试测试');
    assert.equal(shownDuringCooldown, false, 'Within 60s TTL cooldown stays blocked');
    assert.equal(fetchCounts.get(retryTarget) || 0, callsBeforeCooldown);
    // Past 60s -> cooldown expires & retries cleanly
    fakeNow += 31000;
    const shownAfterCooldown = con.setStatusImage(retryImg, retryTarget, '重试测试');
    assert.equal(shownAfterCooldown, true, 'After 60s TTL cooldown resets for retry');
    await new Promise(r => setTimeout(r, 15));
    assert.ok(retryImg.src.startsWith('blob:'));

    // Verify idle prewarm scheduled + never fires bare static.wikia.nocookie.net CORS fetch
    assert.ok(idleQueue.length >= 1, 'Idle prewarm callback scheduled on status bar render');
    immediateFetch = true;
    const wikiaAvatar = 'https://static.wikia.nocookie.net/xenoblade/images/e/ee/Pyra_pic.png/revision/latest?cb=20240607232908';
    const wikiaPortrait = 'https://static.wikia.nocookie.net/xenoblade/images/6/64/XC2_Pyra_artwork.png/revision/latest?cb=20231007073154';
    statState.角色状态['XB2-CHAR-PYRA-001'] = { 显示名: '焰', 性别: '女', 好感度: 75, 信任度: 75, 当前在场: true, 生死状态: '存活' };
    con.refreshStatusBars?.(statState, { forceRender: true });
    while (idleQueue.length) {
      await idleQueue.shift()();
    }
    await new Promise(r => setTimeout(r, 20));
    assert.equal(
      [...fetchCounts.keys()].some(u => u.startsWith('https://static.wikia.nocookie.net/')),
      false,
      'Prewarm must proxy Wikia via images.weserv.nl and never fire bare Wikia CORS fetch',
    );
    assert.equal(fetchCounts.has(wikiaAvatar) || fetchCounts.has(wikiaPortrait), false);

    // Verify loading="eager" is enforced & offscreen decode() rejection does NOT revoke shared blob URL in DOM
    const emblemUrl = 'https://pic.91qubaobao.com/i/EMBLEM999.webp';
    const emblemFg = doc._createEl('img');
    emblemFg.setAttribute('loading', 'lazy');
    emblemFg.decode = () => Promise.resolve();
    const emblemBg = doc._createEl('img');
    emblemBg.setAttribute('loading', 'lazy');
    emblemBg.decode = () => Promise.reject(new Error('offscreen decode aborted'));
    doc.body.append(emblemFg, emblemBg);
    con.setStatusImage(emblemFg, emblemUrl, '前景徽章');
    con.setStatusImage(emblemBg, emblemUrl, '离屏徽章');
    await new Promise(r => setTimeout(r, 25));
    assert.equal(emblemFg.loading, 'eager');
    assert.equal(emblemBg.loading, 'eager');
    const sharedEmblemBlob = emblemFg.src;
    assert.ok(sharedEmblemBlob.startsWith('blob:'));
    assert.equal(revokedBlobs.includes(sharedEmblemBlob), false, 'Offscreen decode rejection must not revoke shared DOM blob URL');
    assert.equal(emblemFg.src, sharedEmblemBlob, 'Foreground emblem keeps valid blob URL');
    assert.ok(cache.getSyncUrl(emblemUrl) === sharedEmblemBlob, 'Shared cache entry survives offscreen decode rejection');
    emblemFg.remove();
    emblemBg.remove();

    // Verify L1 LRU cap (96) + URL.revokeObjectURL on eviction
    const revokedBeforeLru = revokedBlobs.length;
    for (let i = 0; i < 98; i += 1) {
      await cache.resolve(`https://pic.91qubaobao.com/i/LRU${String(i).padStart(4, '0')}.webp`);
    }
    assert.equal(cache.stats().memSize, 96, 'L1 LRU caps at 96 entries');
    assert.ok(revokedBlobs.length >= revokedBeforeLru + 2, 'Evicted entries revoke blob URLs');
    cache.dispose();
  });

  // 39. Default-ON Gacha toggle (gachaEnabled = true), non-destructive opt-out/on, UI hiding & legacy save migration
  await check('ui.gachaFeatureToggleDefaultOnAndNonDestructiveOff', () => {
    // Legacy save lacking gachaEnabled field + old v0.20.2 gacha fields must migrate smoothly in v0.20.3
    const legacyStorage = {
      'xenoblade-world:phone-api:v1': JSON.stringify({ mode: 'preset_main', inlineStoryCards: true }),
    };
    const legacyMeta = {
      contacts: {},
      chats: {},
      groups: {},
      gacha: {
        ownedRareIds: ['XB2-BLADE-KOSMOS-001'],
        pity40: 14,
        pity80: 14,
        starlightCores: 35,
        commonBlades: [{ id: 'LEGACY-COMMON-1', name: '旧杂兵' }],
        history: [{ id: 'hist-keep-1', name: 'KOS-MOS', isRare: true }],
        boosters: { bravery: 2, truth: 1, compassion: 0, justice: 1 },
        milestones: { maxFloorSeen: 0, floorClaimedUpTo: 0, unlockedKeys: {}, claimedKeys: {} },
      },
    };
    const sb = createPhoneSandbox({
      initialStorage: legacyStorage,
      initialPhoneMeta: legacyMeta,
      initialChat: [
        { is_user: false, is_system: false, name: '叙述者', mes: '开场白' },
        { is_user: true, is_system: false, name: '雷克斯', mes: '出发！' },
        { is_user: false, is_system: false, name: '叙述者', mes: '抵达托里格镇' },
      ],
    });
    assert.equal(sb.phone.isGachaEnabled(), true, 'gachaEnabled must default to true including legacy configs');
    assert.equal(sb.phone.getApiSettings().gachaEnabled, true);
    assert.equal(sb.phone.getState().gacha.pityCount, 14, 'Legacy pity40/pity80 must migrate cleanly into pityCount (< hardPity)');
    assert.equal(sb.phone.getState().gacha.commonBlades, undefined, 'Legacy commonBlades must be pruned cleanly during normalization');
    assert.equal(sb.phone.getState().gacha.starlightCores, undefined, 'Legacy starlightCores must be pruned cleanly');

    // Home screen shows 7 original tiles (.is-seven-apps) and opens Gacha Altar directly
    sb.phone.openPhone('home');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    const tilesOn = overlay.querySelectorAll('.xbw-p-app-tile');
    assert.equal(tilesOn.length, 7);
    assert.deepEqual(tilesOn.map(t => t.querySelector('.xbw-p-app-label')?.textContent), ['见闻坛', '委托', '同调', '消息', '通讯录', '壁纸', '设置']);
    assert.ok(overlay.querySelector('.xbw-p-app-grid.is-seven-apps'));
    assert.ok(overlay.querySelector('.xbw-p-home-widget')?.textContent.includes('起源碎片'));

    sb.phone.openPhone('gacha');
    assert.ok(overlay.querySelector('.xbw-p-gacha-stage'), 'Gacha altar opens immediately by default');
    assert.equal(overlay.querySelectorAll('.xbw-p-gacha-subtab').length, 3);

    // Toggle OFF in 连接 settings -> immediately hides 同调 (collapsing to 6 original icons) & preserves gacha save intact
    sb.phone.openPhone('settings');
    const setText = overlay.textContent;
    assert.ok(setText.includes('核心同调（抽卡功能）'));
    const toggleBtn = overlay.querySelector('[data-setting-key="gachaEnabled"]');
    assert.ok(toggleBtn && toggleBtn.textContent === '已开启');
    toggleBtn.click();
    assert.equal(sb.phone.isGachaEnabled(), false);
    assert.equal(overlay.querySelector('[data-setting-key="gachaEnabled"]')?.textContent, '已关闭');

    sb.phone.openPhone('home');
    const homeTilesOff = overlay.querySelectorAll('.xbw-p-app-tile');
    assert.equal(homeTilesOff.length, 6);
    assert.deepEqual(homeTilesOff.map(t => t.querySelector('.xbw-p-app-label')?.textContent), ['见闻坛', '委托', '消息', '通讯录', '壁纸', '设置']);
    assert.equal(overlay.querySelector('.xbw-p-app-tile.is-app-gacha'), null);
    assert.equal(overlay.querySelector('.xbw-p-app-grid.is-seven-apps'), null);
    const homeWidgetText = overlay.querySelector('.xbw-p-home-widget')?.textContent || '';
    assert.equal(homeWidgetText.includes('起源碎片'), false, 'Home widget must hide 起源碎片 when gacha is off');

    // Empty Messages view hides 前往核心同调抽卡 button while keeping 前往通讯录添加联系人
    sb.phone.openPhone('messages');
    const msgBtns = overlay.querySelectorAll('button').map(b => b.textContent);
    assert.equal(msgBtns.includes('前往通讯录添加联系人'), true);
    assert.equal(msgBtns.includes('前往核心同调抽卡'), false, 'Empty messages must hide 前往核心同调抽卡 when gacha is off');

    // Floating ball badge counts unread chats only while gacha is off
    sb.phone.closePhone();
    const ball = sb.doc.getElementById('xbw-phone-ball');
    const ballBadge = ball.querySelector('.xbw-p-ball-badge');
    assert.equal(ballBadge.hidden, true);
    sb.ctx.chatMetadata.xbw_phone_state.chats['尼娅'] = {
      unread: 2,
      lastActive: Date.now(),
      messages: [{ id: 'u1', sender: '尼娅', senderName: '尼娅', text: '嗨', time: '09:00', seqId: 1 }, { id: 'u1b', sender: '尼娅', senderName: '尼娅', text: '等你回复', time: '09:01', seqId: 2 }],
    };
    sb.phone.openPhone('home');
    sb.phone.closePhone();
    assert.equal(ballBadge.hidden, false);
    assert.equal(ballBadge.textContent, '2', 'Floating ball badge counts unread chats only while gacha is off');

    // Forcing openPhone('gacha') or slash command /xbw-phone gacha safely falls back to Home and preserves gacha save
    sb.phone.openPhone('gacha');
    assert.ok(overlay.querySelector('.xbw-p-shell.is-home-screen'), 'openPhone("gacha") must safely fall back to Home when disabled');
    assert.equal(overlay.querySelector('.xbw-p-gacha-stage'), null);
    const cmd = sb.registeredCommands.find(c => c.name === 'xbw-phone');
    assert.ok(cmd);
    cmd.callback({}, 'gacha');
    assert.ok(overlay.querySelector('.xbw-p-shell.is-home-screen'), '/xbw-phone gacha must also fall back to Home when disabled');
    assert.deepEqual(sb.phone.getState().gacha.ownedRareIds, ['XB2-BLADE-KOSMOS-001']);
    assert.equal(sb.phone.getState().gacha.pityCount, 14);
    assert.equal(sb.phone.getState().gacha.history.length, 1);

    // Persist gachaEnabled=false across reload, then turn back ON confirming full recovery with zero data loss
    const savedStorage = Object.fromEntries(sb.storageMap);
    const savedMeta = JSON.parse(JSON.stringify(sb.ctx.chatMetadata.xbw_phone_state));
    sb.phone.destroy();

    const sb2 = createPhoneSandbox({ initialStorage: savedStorage, initialPhoneMeta: savedMeta });
    assert.equal(sb2.phone.isGachaEnabled(), false, 'gachaEnabled=false must persist across reload');
    sb2.phone.openPhone('settings');
    sb2.doc.getElementById('xbw-phone-overlay').querySelector('[data-setting-key="gachaEnabled"]').click();
    assert.equal(sb2.phone.isGachaEnabled(), true);
    sb2.phone.openPhone('gacha');
    assert.ok(sb2.doc.getElementById('xbw-phone-overlay').querySelector('.xbw-p-gacha-stage'));
    assert.deepEqual(sb2.phone.getState().gacha.ownedRareIds, ['XB2-BLADE-KOSMOS-001']);
    assert.equal(sb2.phone.getState().gacha.pityCount, 14);
    assert.equal(sb2.phone.getState().gacha.history.length, 1);
    sb2.phone.destroy();

    // Legacy v0.19.x storage with pre-v0.20.0 default gachaEnabled=false (no gachaDefaultV20Applied flag) must upgrade to ON
    const sbPreV20 = createPhoneSandbox({
      initialStorage: {
        'xenoblade-world:phone-api:v1': JSON.stringify({ mode: 'custom_api', gachaEnabled: false, updatedAt: Date.now() }),
      },
    });
    assert.equal(sbPreV20.phone.isGachaEnabled(), true, 'Pre-v0.20.0 default gachaEnabled=false must migrate to ON');
    assert.equal(sbPreV20.phone.getApiSettings().gachaDefaultV20Applied, true);
    sbPreV20.phone.destroy();
  });

  // 40. v0.19.0 Package A: ESC Step-by-Step Stack & Desktop Floating Compare Mode
  await check('v0190.escStackStepByStepAndFloatingCompareMode', () => {
    const sb = createPhoneSandbox({ viewport: { innerWidth: 1280, innerHeight: 800, coarse: false } });
    sb.phone.addContact('尼娅', { name: '尼娅' });
    sb.phone.openPhoneToChat('dm:尼娅');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');

    // Open chat wallpaper drawer + export modal to create deep stack
    overlay.querySelector('[aria-label="设置聊天背景"]').click();
    assert.ok(overlay.querySelector('.xbw-p-wall-editor'), 'chat wallpaper drawer must open');
    const expBtn = overlay.querySelectorAll('button').find(b => b.textContent === '导出');
    sb.phone.sendOrQueueUserMessages('dm:尼娅', '先看下导出的记录');
    expBtn.click();
    assert.ok(overlay.textContent.includes('标准 <xbw_log> 通讯记录导出'), 'export modal must open');

    // Step 1: ESC -> closes modal, keeps drawer & chat
    sb.doc.dispatchEvent({ type: 'keydown', key: 'Escape', preventDefault() {} });
    assert.equal(overlay.textContent.includes('标准 <xbw_log> 通讯记录导出'), false, '1st ESC must close export modal');
    assert.ok(overlay.querySelector('.xbw-p-wall-editor'), 'chat wallpaper drawer must still be open');

    // Step 2: ESC -> closes chat wallpaper drawer, keeps chat
    sb.doc.dispatchEvent({ type: 'keydown', key: 'Escape', preventDefault() {} });
    assert.equal(overlay.querySelector('.xbw-p-wall-editor'), null, '2nd ESC must close chat wallpaper drawer');
    assert.ok(overlay.querySelector('.xbw-p-chat-stage'), 'chat view must remain open');

    // Step 3: ESC -> leaves conversation back to Messages inbox
    sb.doc.dispatchEvent({ type: 'keydown', key: 'Escape', preventDefault() {} });
    assert.equal(overlay.querySelector('.xbw-p-chat-stage'), null, '3rd ESC must return to Messages list');
    assert.equal(overlay.querySelector('.xbw-p-shell.is-home-screen'), null, '3rd ESC stays in Messages app');

    // Step 4: ESC -> returns from Messages app to Home Screen
    sb.doc.dispatchEvent({ type: 'keydown', key: 'Escape', preventDefault() {} });
    assert.ok(overlay.querySelector('.xbw-p-shell.is-home-screen'), '4th ESC must return to Desktop Home Screen');
    assert.equal(overlay.hidden, false, '4th ESC keeps phone open on Home Screen');

    // Step 5: ESC -> closes phone completely
    sb.doc.dispatchEvent({ type: 'keydown', key: 'Escape', preventDefault() {} });
    assert.equal(overlay.hidden, true, '5th ESC on Home Screen must close phone');

    // Floating Compare Mode toggle in topbar & settings + non-modal backdrop guard
    sb.phone.openPhone('settings');
    assert.equal(sb.phone.isFloatingCompareMode(), false);
    assert.equal(overlay.classList.contains('is-floating-compare'), false);
    const cmpSettingBtn = overlay.querySelector('[data-setting-key="floatingCompareMode"]');
    assert.ok(cmpSettingBtn && cmpSettingBtn.textContent === '已关闭');
    cmpSettingBtn.click();
    assert.equal(sb.phone.isFloatingCompareMode(), true);
    assert.ok(overlay.classList.contains('is-floating-compare'), 'Desktop compare mode must apply .is-floating-compare');
    assert.equal(overlay.getAttribute('aria-modal'), 'false', 'Floating compare mode must switch aria-modal="false"');

    // Clicking overlay backdrop must NOT close phone while compare mode is active
    overlay.dispatchEvent({ type: 'click', target: overlay, stopPropagation() {}, preventDefault() {} });
    assert.equal(overlay.hidden, false, 'Clicking backdrop must NOT close phone in Floating Compare Mode');

    // Topbar button toggles it back OFF cleanly, then clicking backdrop DOES close
    const topCompareBtn = overlay.querySelector('[data-xbw-action="compare-toggle"]');
    assert.ok(topCompareBtn);
    topCompareBtn.click();
    assert.equal(sb.phone.isFloatingCompareMode(), false);
    assert.equal(overlay.classList.contains('is-floating-compare'), false);
    overlay.dispatchEvent({ type: 'click', target: overlay, stopPropagation() {}, preventDefault() {} });
    assert.equal(overlay.hidden, true, 'Standard modal mode closes on backdrop click');
    sb.phone.destroy();

    // Compact/mobile viewport keeps non-modal off even if setting was left true
    const sbMob = createPhoneSandbox({ viewport: { innerWidth: 390, innerHeight: 844, coarse: true } });
    sbMob.phone.setFloatingCompareMode(true);
    sbMob.phone.openPhone('home');
    const mobOverlay = sbMob.doc.getElementById('xbw-phone-overlay');
    assert.equal(mobOverlay.classList.contains('is-floating-compare'), false, 'Compact mobile viewport must not use desktop floating compare overlay');
    sbMob.phone.destroy();
  });

  // 41. v0.19.0 Package A: Text-Selection Swipe-Back Guard & Unread Event Bridge
  await check('v0190.textSelectionBlocksSwipeBackAndUnreadBridge', () => {
    const sb = createPhoneSandbox();
    const unreadEvents = [];
    sb.win.addEventListener('xbw:phone-unread', ev => unreadEvents.push(ev?.detail?.count));

    sb.phone.addContact('尼娅', { name: '尼娅' });
    sb.phone.openPhone('messages');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    const ball = sb.doc.getElementById('xbw-phone-ball');
    assert.equal(overlay.dataset.swipeIgnore, 'true', 'Overlay must set data-swipe-ignore="true"');
    assert.equal(ball.dataset.swipeIgnore, 'true', 'Floating ball must set data-swipe-ignore="true"');

    // Open DM, select text -> swipe-back must be blocked!
    sb.phone.openPhoneToChat('dm:尼娅');
    sb.setSelectionText('这段文字正在被长按复制');
    assert.equal(sb.phone.hasActiveTextSelection(), true);
    const blocked = sb.phone.handlePhoneSwipeBackGesture({ startX: 20, endX: 160, startY: 200, endY: 205 });
    assert.equal(blocked, false, 'Swipe-back must be blocked while text is selected');
    assert.ok(overlay.querySelector('.xbw-p-chat-stage'), 'Chat view must stay open when swipe-back is blocked by text selection');

    // Clear selection -> real touch swipe-back steps back cleanly, and does NOT close at desktop home
    sb.setSelectionText('');
    overlay.dispatchEvent({ type: 'touchstart', touches: [{ clientX: 20, clientY: 200 }], stopPropagation() {}, preventDefault() {} });
    overlay.dispatchEvent({ type: 'touchend', changedTouches: [{ clientX: 165, clientY: 210 }], stopPropagation() {}, preventDefault() {} });
    assert.equal(overlay.querySelector('.xbw-p-chat-stage'), null, 'Touch swipe-back with empty selection must exit chat');
    const toHome = sb.phone.handlePhoneSwipeBackGesture({ startX: 20, endX: 165, startY: 200, endY: 205 });
    assert.equal(toHome, 'app:home');
    const atHome = sb.phone.handlePhoneSwipeBackGesture({ startX: 20, endX: 165, startY: 200, endY: 205 });
    assert.equal(atHome, false, 'Swipe-back on Desktop Home must not abruptly close phone');
    assert.equal(overlay.hidden, false);

    // Unread count & xbw:phone-unread event bridge via mainline incoming <xbw_msg>
    sb.phone.closePhone();
    sb.ctx.chat.push({
      is_user: false,
      is_system: false,
      mes: '<xbw_msg from="尼娅" to="玩家" time="10:00">在吗，快来港湾看看！</xbw_msg>',
    });
    sb.phone.reconcileMainlineMessages();
    assert.equal(sb.phone.getUnreadCount(), 1);
    assert.equal(unreadEvents[unreadEvents.length - 1], 1, 'Must dispatch xbw:phone-unread with count=1');

    sb.phone.openPhoneToChat('dm:尼娅');
    assert.equal(sb.phone.getUnreadCount(), 0);
    assert.equal(unreadEvents[unreadEvents.length - 1], 0, 'Must dispatch xbw:phone-unread with count=0 after reading chat');
    sb.phone.destroy();
  });

  // 42. v0.19.0 Package A: AI Story Generation Operation Lock + Internal/DryRun Bypass + 90s Timeout
  await check('v0190.aiGenerationLockAndSafeTimeoutFallback', async () => {
    const sb = createPhoneSandbox();
    sb.phone.addContact('尼娅', { name: '尼娅' });
    sb.phone.sendOrQueueUserMessages('dm:尼娅', ['测试第一条', '测试第二条']);
    sb.phone.openPhoneToChat('dm:尼娅');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');

    // Internal phone LLM generation MUST NOT trigger story generation lock!
    sb.setLlmResponder(async () => {
      // Simulate TavernHelper firing generation_started internally while callPhoneLlm runs
      sb.emitEvent('generation_started', 'normal', {}, false);
      return '<sms>手机私聊回复</sms>';
    });
    await sb.phone.requestPrivateReply('尼娅', {});
    assert.equal(sb.phone.isStoryGenerating(), false, 'Internal phone callPhoneLlm must NOT trigger story generation lock');

    // dryRun or quiet generation_started must NOT trigger lock
    sb.emitEvent('generation_started', 'normal', {}, true);
    assert.equal(sb.phone.isStoryGenerating(), false, 'dryRun generation_started must not lock');
    sb.emitEvent('generation_started', 'quiet', { quiet_prompt: true }, false);
    assert.equal(sb.phone.isStoryGenerating(), false, 'quiet generation_started must not lock');

    // Real story generation_started locks high-risk operations & displays banner
    sb.emitEvent('generation_started', 'normal', {}, false);
    assert.equal(sb.phone.isStoryGenerating(), true);
    assert.ok(overlay.querySelector('.xbw-p-gen-lock-banner'), 'Must render generation lock banner');

    const recallBlocked = await sb.phone.recallLastUserTurn('dm:尼娅');
    assert.equal(recallBlocked.ok, false);
    assert.equal(recallBlocked.blocked, true, 'Recall must be blocked during story generation');

    const delBlocked = await sb.phone.batchDeleteThreadMessages('dm:尼娅', [sb.phone.getState().chats['尼娅'].messages[0].id]);
    assert.equal(delBlocked.ok, false);
    assert.equal(delBlocked.blocked, true, 'Batch delete must be blocked during story generation');

    const txSendBlocked = await sb.phone.sendChatTransfer('dm:尼娅', { amount: 50, triggerAi: false });
    assert.equal(txSendBlocked.ok, false);
    assert.equal(txSendBlocked.blocked, true, 'Send transfer must be blocked during story generation');

    // Accept bounty first after unlock, or test settle/abandon block during lock:
    const settleBlocked = await sb.phone.settleChatTransfer('dm:尼娅', 'tx_any', 'accept');
    assert.equal(settleBlocked.ok, false);
    assert.equal(settleBlocked.blocked, true, 'Settle transfer must be blocked during story generation');

    const abBlocked = sb.phone.abandonBounty('bty_xb2_cloud_salvage');
    assert.equal(abBlocked.ok, false);
    assert.equal(abBlocked.blocked, true, 'Abandon bounty must be blocked during story generation');

    const compBlocked = await sb.phone.completeBounty('bty_xb2_cloud_salvage', { source: 'manual' });
    assert.equal(compBlocked.ok, false);
    assert.equal(compBlocked.blocked, true, 'Manual complete bounty must be blocked during story generation');

    // generation_ended clears lock immediately
    sb.emitEvent('generation_ended');
    assert.equal(sb.phone.isStoryGenerating(), false);
    assert.equal(overlay.querySelector('.xbw-p-gen-lock-banner'), null);

    // generation_stopped clears lock & 90s safety timeout clears stuck lock
    sb.emitEvent('generation_started', 'swipe', {}, false);
    assert.equal(sb.phone.isStoryGenerating(), true);
    sb.emitEvent('generation_stopped');
    assert.equal(sb.phone.isStoryGenerating(), false);

    sb.emitEvent('generation_started', 'normal', {}, false);
    assert.equal(sb.phone.isStoryGenerating(), true);
    sb.triggerTimeoutByMinMs(90000);
    assert.equal(sb.phone.isStoryGenerating(), false, '90s safety timer must auto-release stuck generation lock');
    sb.phone.destroy();
  });

  // 43. v0.19.0 Package A: Transfer Pending State, Ask Purpose & No Forced Refund
  await check('v0190.transferPendingStateAskPurposeNoForceRefund', async () => {
    const sb = createPhoneSandbox();
    sb.phone.addContact('尼娅', { name: '尼娅' });
    // AI sends a transfer to player without auto-settling, plus AI replies to outgoing transfer without {{accept_transfer}}/{{refund_transfer}}
    sb.setLlmResponder(async () => '<sms>这笔钱是我刚领到的赏金分红，你先收下吧。</sms><transfer amount="180" note="巡逻分红"/>');
    sb.phone.sendOrQueueUserMessages('dm:尼娅', '怎么突然转来资源呀？');
    await sb.phone.requestPrivateReply('尼娅', {});

    sb.phone.openPhoneToChat('dm:尼娅');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    const askBtn = overlay.querySelector('[data-xbw-tx-action="ask"]');
    const acceptBtn = overlay.querySelector('[data-xbw-tx-action="accept"]');
    const refundBtn = overlay.querySelector('[data-xbw-tx-action="refund"]');
    assert.ok(askBtn && acceptBtn && refundBtn, 'Pending transfer card must show accept, ask-purpose (追问用途), and refund buttons');

    // Clicking 追问用途 when AI omits settlement markers (or outputs {{hold_transfer}}) keeps status='pending'!
    sb.setLlmResponder(async () => '<sms>上次买药水和修补装备都是你垫付的嘛，这笔你先留着，不用客气！</sms>{{hold_transfer}}');
    const txId = sb.phone.getState().chats['尼娅'].messages.find(m => m.type === 'transfer').id;
    const askRes = await sb.phone.askTransferPurpose('dm:尼娅', txId, { triggerAi: true });
    assert.equal(askRes.ok, true);
    assert.equal(askRes.status, 'pending', 'Transfer MUST stay in pending state after asking purpose');
    assert.equal(sb.statData.持有.金钱, 1500, 'Player balance must remain unchanged while transfer stays pending');

    // Even outgoing transfer when AI replies WITHOUT markers stays pending (not forced to refund!)
    sb.setLlmResponder(async () => '<sms>咦，突然给我转这么多干嘛，我先问清楚用途再收！</sms>');
    const outRes = await sb.phone.sendChatTransfer('dm:尼娅', { amount: 120, note: '采买费用', triggerAi: true });
    assert.equal(outRes.ok, true);
    assert.equal(outRes.transfer.status, 'pending');
    const refreshedOutMsg = sb.phone.getState().chats['尼娅'].messages.find(m => m.id === outRes.message.id);
    assert.equal(refreshedOutMsg.transfer.status, 'pending', 'Outgoing transfer must NOT be forced to accept or refund if AI holds');

    // Now player decides to accept the incoming 180 transfer after asking purpose
    const finalAccept = await sb.phone.settleChatTransfer('dm:尼娅', txId, 'accept', { triggerAiReply: false });
    assert.equal(finalAccept.ok, true);
    assert.equal(finalAccept.status, 'accepted');
    assert.equal(sb.statData.持有.金钱, 1560, '1500 - 120 outgoing + 180 accepted = 1560');
    sb.phone.destroy();
  });

  function mailTest(rules = {}) {
    const sb = createPhoneSandbox({ initialChat: [], initialPhoneMeta: { incomingRules: rules } });
    const p = sb.phone;
    p.openPhone('home');
    sb.ctx.chat = [];
    sb.statData.世界 = { ...sb.statData.世界, 模式: '主线', 时间点: '0001-01-01 14:00' };
    sb.statData.角色状态 = {};
    for (const name of ['尼娅', '梅勒芙']) {
      sb.statData.角色状态[name] = { 显示名: name, 当前在场: false, 生死状态: '存活', 好感度: 80 };
      p.addContact(name, { name });
    }
    sb.ctx.chatMetadata.variables = { stat_data: sb.statData };
    const post = mes => {
      sb.ctx.chat.push({ mes, name: '旁白', is_user: false, is_system: false, variables: [{ stat_data: sb.statData }] });
      sb.emitEvent('message_received');
    };
    const flush = async (delay = 1800) => {
      for (const rec of sb.trackedTimeouts.slice()) {
        if (rec.ms !== delay || rec.cleared || rec.fired) continue;
        rec.fired = true;
        clearTimeout(rec.realId);
        rec.fn(...rec.args);
      }
      await new Promise(resolve => setTimeout(resolve, 8));
    };
    sb.setLlmResponder(async () => '<sms>明早记得在古拉等我。</sms><summary>古拉码头碰面</summary>');
    return { sb, p, post, flush, done: () => p.destroy() };
  }

  await check('v0223.automaticMailIsIdempotentAndFollowsEdits', async () => {
    const { sb, p, post, flush, done } = mailTest({ onlySelected: true, allow: ['尼娅'] });
    post('古拉的码头亮起了灯。');
    sb.emitEvent('message_received');
    await flush();
    assert.equal(sb.llmCalls.length, 1);
    assert.equal(p.getState().chats['尼娅'].messages.length, 1);
    assert.equal(p.getState().chats['尼娅'].memory.entries[0].text, '古拉码头碰面');
    assert.equal(p.getUnreadCount(), 1);
    assert.equal(p.getState().pendingStorySync.length, 1);
    sb.emitEvent('message_received');
    await flush();
    assert.equal(sb.llmCalls.length, 1);
    sb.ctx.chat[0].mes = '你决定在旅馆过夜。';
    sb.emitEvent('message_edited');
    const after = p.getState();
    assert.equal(after.chats['尼娅'].messages.length, 0);
    assert.equal(after.chats['尼娅'].memory.entries.length, 0);
    assert.equal(after.pendingStorySync.length, 0);
    assert.equal(p.getUnreadCount(), 0);
    sb.ctx.chat.pop();
    sb.emitEvent('message_deleted');
    post('古拉的码头亮起了灯。');
    await flush();
    assert.equal(sb.llmCalls.length, 2);
    assert.equal(p.getUnreadCount(), 1);
    done();
  });

  await check('v0223.quietHoursChanceFiltersAndCooldown', async () => {
    const { sb, p, post, flush, done } = mailTest({ quiet: true, start: 22, end: 7, interval: 2, cooldown: 2, block: ['梅勒芙'] });
    sb.statData.世界.时间点 = '0001-01-01 23:45';
    post('熄灯。'); await flush();
    sb.statData.世界.时间点 = '0001-01-02 06:59';
    post('窗外还没有天亮。'); await flush();
    assert.equal(sb.llmCalls.length, 0);
    assert.match(p.getState().incomingHistory.at(-1).label, /免打扰/);
    sb.statData.世界.时间点 = '0001-01-02 07:00';
    sb.ctx.chat.push({ is_user: true, mes: '我起床。' }, { is_system: true, mes: '帮手提示' });
    post('清晨。'); await flush();
    assert.equal(sb.llmCalls.length, 0);
    post('下了楼。'); await flush();
    assert.equal(sb.llmCalls.length, 1);
    assert.equal(p.getState().incomingHistory.at(-1).targetId, '尼娅');
    for (const mes of ['沿栈道走。', '夕阳下山。']) { post(mes); await flush(); }
    assert.equal(sb.llmCalls.length, 1);
    assert.match(p.getState().incomingHistory.at(-1).label, /冷却/);
    for (const mes of ['遇见旅人。', '旅人告别。']) { post(mes); await flush(); }
    assert.equal(sb.llmCalls.length, 2);
    done();
    const zero = mailTest({ chance: 0 });
    zero.post('雨停了。'); await zero.flush();
    assert.equal(zero.sb.llmCalls.length, 0);
    assert.ok((await zero.p.triggerIncomingStoryMessage({ manual: true })).added.length);
    zero.done();
  });

  await check('v0223.directedMailSerializesAndInlineSuppressesRandom', async () => {
    const { sb, p, post, flush, done } = mailTest();
    post('<xbw_call char="尼娅" intent="问药草"/><xbw_call char="梅勒芙" intent="谈巡逻"/><xbw_call char="尼娅" intent="问药草"/>篝火熄灭。');
    p.reconcileMainlineMessages();
    await flush(350); await flush();
    assert.equal(sb.llmCalls.length, 2);
    assert.equal(p.getState().chats['尼娅'].messages.length, 1);
    assert.equal(p.getState().chats['梅勒芙'].messages.length, 1);
    p.reconcileMainlineMessages(); await flush(350);
    post('<xbw_msg from="尼娅" to="玩家">现在就来。</xbw_msg>晨钟响了。'); await flush();
    assert.equal(sb.llmCalls.length, 2);
    assert.equal(p.getUnreadCount(), 3);
    done();
  });

  await check('v0223.oldTimerAndInFlightReplyCannotResurface', async () => {
    const { sb, p, post, flush, done } = mailTest();
    post('云海起雾。');
    sb.ctx.chat[0].mes = '云海放晴。';
    sb.emitEvent('message_swiped');
    await flush();
    assert.equal(sb.llmCalls.length, 0);
    const reply = pendingSignal();
    sb.setLlmResponder(async () => reply.promise);
    post('山路通了。'); await flush();
    assert.equal(sb.llmCalls.length, 1);
    sb.ctx.chat.pop(); sb.emitEvent('message_deleted');
    reply.resolve('<sms>过时的消息</sms><summary>过时的摘要</summary>');
    await flush();
    assert.equal(JSON.stringify(p.getState()).includes('过时的'), false);
    assert.equal(p.getUnreadCount(), 0);
    post('港口传来哨声。');
    sb.ctx.chatId = 'another';
    sb.ctx.chatMetadata = {};
    sb.emitEvent('chat_changed');
    await flush();
    assert.equal(sb.llmCalls.length, 1);
    done();
  });

  await check('v0223.onlyCurrentFailedMailCanBeRetried', async () => {
    const { sb, p, post, flush, done } = mailTest({ onlySelected: true, allow: ['尼娅'] });
    sb.setLlmResponder(async () => { throw new Error('network offline'); });
    post('傍晚的钟声。'); await flush();
    assert.equal(p.getState().incomingHistory.at(-1).status, 'failed');
    assert.equal(p.getUnreadCount(), 0);
    sb.setLlmResponder(async () => '<sms>我这里刚接上信号。</sms>');
    p.openPhone('settings');
    const retry = sb.doc.querySelector('button[aria-label="重试尼娅的来信"]');
    assert.ok(retry);
    retry.click(); retry.click();
    await flush(0);
    assert.equal(sb.llmCalls.length, 2);
    assert.equal(p.getState().incomingHistory.length, 1);
    assert.equal(p.getState().incomingHistory.at(-1).status, 'sent');
    assert.equal(p.getUnreadCount(), 1);
    done();
  });

  await check('v0223.threadMemoryIsolationSplitHistoryPauseAndEdit', async () => {
    const { p, sb, first, press, write, key } = openChatTest();
    const prompts = [];
    sb.setLlmResponder(async ({ user_input, system_prompt }) => {
      prompts.push(system_prompt + '\n' + user_input);
      return '<sms from="尼娅">我带上了。</sms>';
    });
    press('更多聊天操作'); press('聊天记忆'); press('添加记忆');
    write(first('.xbw-p-memo-text'), '秘密码头星标');
    press('保存记忆');
    assert.equal(p.getState().chats['尼娅'].memory.entries.length, 1);
    p.updateActivePromptPreset(draft => { draft.sendHistoryAsTurns = true; });
    await p.requestPrivateReply('尼娅');
    await p.requestPrivateReply('焰');
    await p.requestGroupReplies('crew');
    assert.ok(prompts[0].includes('秘密码头星标'));
    assert.ok(!prompts[1].includes('秘密码头星标') && !prompts[2].includes('秘密码头星标'));
    p.openPhoneToChat(key);
    press('更多聊天操作'); press('聊天记忆'); press('编辑');
    write(first('.xbw-p-memo-text'), '新的会合点');
    press('保存记忆'); press('暂停记忆');
    await p.requestPrivateReply('尼娅');
    assert.ok(!prompts.at(-1).includes('新的会合点'));
    p.openPhoneToChat(key);
    press('更多聊天操作'); press('聊天记忆'); press('启用记忆');
    p.updateActivePromptPreset(draft => { draft.sendHistoryAsTurns = false; });
    await p.requestPrivateReply('尼娅');
    assert.ok(prompts.at(-1).includes('新的会合点'));
    assert.ok(!prompts.at(-1).includes('秘密码头星标'));
    p.destroy();
  });

  await check('v0223.oldGroupExcerptsAreLocalBoundedAndRemovable', async () => {
    const { p, sb, press } = openChatTest();
    p.openPhoneToChat('group:crew');
    const lines = Array.from({ length: 36 }, (_, i) => '古拉小队独有' + i + '号');
    for (const line of lines) p.sendOrQueueUserMessages('group:crew', [line]);
    press('更多聊天操作'); press('聊天记忆'); press('重整旧聊'); press('确认重整');
    const group = p.getState().groups.crew;
    assert.equal(group.memory.entries.length, 6);
    assert.equal(sb.llmCalls.length, 0);
    const prompts = [];
    sb.setLlmResponder(async ({ user_input, system_prompt }) => {
      prompts.push(system_prompt + '\n' + user_input);
      return '<sms from="尼娅">早点回来。</sms><summary>今晚值班</summary>';
    });
    await p.requestGroupReplies('crew');
    assert.ok(prompts[0].includes('古拉小队独有0号'));
    assert.ok(p.getState().groups.crew.memory.entries.some(e => e.text === '今晚值班'));
    await p.requestPrivateReply('尼娅');
    assert.ok(!prompts[1].includes('古拉小队独有0号'));
    assert.ok((await p.batchDeleteThreadMessages('group:crew', [group.messages[0].id])).ok);
    assert.equal(JSON.stringify(p.getState().groups.crew.memory).includes('古拉小队独有0号'), false);
    p.openPhoneToChat('group:crew');
    press('更多聊天操作'); press('聊天记忆'); press('清空并暂停'); press('确认清空');
    assert.equal(p.getState().groups.crew.memory.entries.length, 0);
    assert.equal(p.getState().groups.crew.memory.enabled, false);
    assert.equal(p.getState().groups.crew.messages.length, 36);
    p.destroy();
  });

  function feedTest(initialPhoneMeta) {
    const sb = createPhoneSandbox({ initialPhoneMeta });
    const p = sb.phone;
    p.openPhone('forum');
    const root = sb.doc.getElementById('xbw-phone-overlay');
    const one = selector => root.querySelector(selector);
    function press(label) {
      const b = root.querySelectorAll('button').find(n => n.getAttribute('aria-label') === label || n.textContent === label);
      assert.ok(b, 'missing feed control ' + label);
      b.click();
    }
    function write(selector, text) {
      const n = one(selector);
      assert.ok(n, selector);
      n.value = text;
      n.dispatchEvent({ type: 'input', target: n });
    }
    return { sb, p, root, one, press, write };
  }

  await check('v0224.feedBrowseLikeAndSyncOnce', () => {
    const { p, one, root, press, write } = feedTest();
    const post = p.getState().forum.posts[0];
    press('点赞');
    assert.equal(p.getState().forum.posts[0].likes, post.likes + 1);
    press('点赞');
    assert.equal(p.getState().forum.posts[0].likes, post.likes);
    press('记入正文线索'); press('记入正文线索');
    assert.equal(p.getState().pendingStorySync.length, 1);
    press('热门');
    assert.equal(one('.xbw-p-feed-card').dataset.feedId, 'seed-xb2-2');
    write('.xbw-p-feed-search input', '烤鱼摊');
    assert.equal(root.querySelectorAll('.xbw-p-feed-card').length, 1);
    assert.equal(one('.xbw-p-feed-card').dataset.feedId, post.id);
    one('.xbw-p-feed-scroll').scrollTop = 136;
    press('查看评论');
    press('返回列表');
    assert.equal(one('.xbw-p-feed-scroll').scrollTop, 136);
    assert.equal(one('.xbw-p-feed-search input').value, '烤鱼摊');
    p.destroy();
  });

  await check('v0224.savedPostMomentAndCommissionDraftsAreSeparate', () => {
    const { p, sb, press, write } = feedTest();
    press('发帖');
    write('.xbw-p-feed-form input', '想找一张旧航线图');
    write('.xbw-p-feed-form textarea', '有人从码头过来吗？');
    press('酒馆闲聊'); press('返回列表'); press('朋友圈'); press('发动态');
    write('.xbw-p-feed-form textarea', '今天吃了新烤的面包。');
    write('input[aria-label="地点（默认当前位置）"]', '旅店');
    write('input[aria-label="文字配图（可选）"]', '窗前放着刚出炉的面包。');
    p.openPhone('bounties');
    press('+ 发布悬赏');
    write('input[aria-label="委托标题"]', '找回装货清单');
    write('textarea[aria-label="委托背景与目标"]', '在仓库里找找。');
    const snapshot = JSON.parse(JSON.stringify(sb.ctx.chatMetadata.xbw_phone_state));
    p.destroy();
    const fresh = feedTest(snapshot);
    fresh.press('发帖');
    assert.equal(fresh.one('.xbw-p-feed-form input').value, '想找一张旧航线图');
    assert.equal(fresh.one('.xbw-p-feed-form textarea').value, '有人从码头过来吗？');
    fresh.press('返回列表'); fresh.press('朋友圈'); fresh.press('发动态');
    assert.equal(fresh.one('.xbw-p-feed-form textarea').value, '今天吃了新烤的面包。');
    fresh.press('发布动态');
    const item = fresh.p.getState().moments.items[0];
    assert.equal(item.location, '旅店');
    assert.equal(item.photo.desc, '窗前放着刚出炉的面包。');
    assert.equal(fresh.sb.llmCalls.length, 0);
    fresh.p.openPhone('bounties');
    fresh.press('继续草稿');
    assert.equal(fresh.one('input[aria-label="委托标题"]').value, '找回装货清单');
    fresh.press('放入委托池');
    assert.equal(fresh.p.getState().bounties.pool[0].title, '找回装货清单');
    fresh.write('.xbw-p-commission-list input', '装货清单');
    assert.equal(fresh.root.querySelectorAll('[data-bounty-id]').filter(n => !n.hidden).length, 1);
    fresh.p.destroy();
  });

  await check('v0224.targetedRepliesStayWithTheirOriginalPost', () => {
    const { p, press, write, one } = feedTest();
    press('刷新设置'); press('评论后自动等回复'); press('发布后自动等回复'); press('刷新设置');
    press('查看评论'); press('回复普通诺彭商贩');
    write('.xbw-p-feed-composer textarea', '烤鱼摊后来修好了吗？');
    press('返回列表'); press('热门'); press('查看评论');
    assert.equal(one('.xbw-p-feed-composer textarea').value, '');
    press('返回列表'); press('最新'); press('查看评论');
    assert.equal(one('.xbw-p-feed-composer textarea').value, '烤鱼摊后来修好了吗？');
    press('发送评论');
    const comment = p.getState().forum.posts[0].comments.at(-1);
    assert.equal(comment.replyTo.author, '普通诺彭商贩');
    assert.equal(comment.roleId, '__player__');
    assert.equal(one('.xbw-p-feed-composer textarea').value, '');
    press('返回列表'); press('参与'); press('发帖');
    write('.xbw-p-feed-form input', '寻找驳船');
    write('.xbw-p-feed-form textarea', '有没有人见过？');
    press('发布帖子');
    assert.equal(p.getState().forum.posts[0].title, '寻找驳船');
    assert.equal(p.getState().forum.posts[0].isPlayer, true);
    p.destroy();
  });

  await check('v0224.removedStoryDiscussionDropsUnsentHintAndLateResponse', async () => {
    const { sb, p, press } = feedTest();
    const seed = '<xbw_forum_seed topic="下雨了">东门的路没法走。</xbw_forum_seed>';
    sb.ctx.chat.push({ is_user: false, mes: seed });
    sb.emitEvent('message_received');
    const post = p.getState().forum.posts[0];
    assert.ok(post.fromStorySeed);
    press('记入正文线索');
    const started = pendingSignal(), reply = pendingSignal();
    sb.setLlmResponder(async () => { started.resolve(); return reply.promise; });
    const pending = p.requestForumPostComments(post.id);
    await started.promise;
    await assert.rejects(p.requestForumPostComments(post.id), /正在刷新/);
    sb.ctx.chat[0].mes = '东门晴天。';
    sb.emitEvent('message_edited');
    reply.resolve('{"comments":[{"author":"冒险者","text":"过时的留言"}]}');
    await assert.rejects(pending, e => e.code === 'XBW_STALE_TARGET');
    assert.equal(p.getState().pendingStorySync.length, 0);
    assert.ok(!JSON.stringify(p.getState()).includes('过时的留言'));
    sb.ctx.chat[0].mes = seed;
    sb.emitEvent('message_swiped');
    assert.equal(p.getState().forum.posts.filter(it => it.fromStorySeed).length, 1);
    p.destroy();
  });

  await check('v0224.workAndSaveIsolation', async () => {
    const { sb, p, press, write } = feedTest();
    press('点赞'); press('发帖'); write('.xbw-p-feed-form input', '古拉私有草稿');
    press('返回列表');
    const started = pendingSignal(), reply = pendingSignal();
    sb.setLlmResponder(async () => { started.resolve(); return reply.promise; });
    const refresh = p.generateForumPosts();
    await started.promise;
    sb.statData.世界.大版本 = 'XB1';
    p.openPhone('forum');
    reply.resolve('{"posts":[{"title":"旧作品帖子","body":"不应出现"}]}');
    await assert.rejects(refresh, err => err.code === 'XBW_STALE_TARGET');
    assert.equal(p.getState().forum.workId, 'xb1');
    assert.ok(!JSON.stringify(p.getState()).includes('旧作品帖子'));
    sb.statData.世界.大版本 = 'XB2';
    p.openPhone('forum');
    assert.equal(p.getState().forum.posts[0].playerLiked, true);
    sb.ctx.chatId = 'other-chat';
    sb.ctx.chatMetadata = {};
    sb.emitEvent('chat_changed');
    assert.ok(!JSON.stringify(p.getState()).includes('古拉私有草稿'));
    p.destroy();
  });

  await check('v0224.invalidCompanionCannotBorrowAnotherAvatar', async () => {
    const { p, sb } = feedTest();
    p.addContact('尼娅', { name: '尼娅' });
    sb.setLlmResponder(async () => JSON.stringify({ moments: [
      { roleId: 'XB2-CHAR-MYTHRA-001', authorName: '光', text: '不应由别人代发' },
      { roleId: '不存在的同伴', text: '不在候选名单' },
      { roleId: '尼娅', authorName: '其他人', text: '到了吗？', comments: [
        { roleId: '陌生人', author: '陌生人', text: '非法留言' },
      ] },
    ] }));
    const added = await p.generateCompanionMoments();
    assert.equal(added.length, 1);
    assert.equal(added[0].authorName, '尼娅');
    assert.equal(added[0].comments.length, 0);
    p.destroy();
  });

  await check('v0225.transferInputReviewAndExplicitGroupRecipient', () => {
    const { sb, p, root, first, press, write } = openChatTest();
    p.openPhoneToChat('group:crew');
    press('展开媒体功能');
    root.querySelectorAll('button').find(b => b.textContent.includes('转账')).click();
    const select = first('select[aria-label="选择收款人"]');
    const next = () => first('.xbw-p-tx-next');
    const amount = () => first('input.xbw-p-tx-amount');
    assert.ok(select);
    write(amount(), '100');
    assert.equal(next().disabled, true);
    select.value = '尼娅';
    select.dispatchEvent({ type: 'change' });
    assert.equal(next().disabled, false);
    for (const bad of ['0', '-1', '1.2', '1e3', '1,2', '1501', '1000000000']) {
      write(amount(), bad);
      assert.equal(next().disabled, true, bad);
    }
    write(amount(), '1500');
    assert.ok(root.textContent.includes('转后剩余 0 信用点'));
    press('诺彭金币');
    assert.equal(amount().value, '');
    press('2 诺彭金币');
    write(first('input[aria-label="转账备注"]'), '古拉|船票');
    press('核对转账');
    assert.ok(root.textContent.includes('转给 尼娅') && root.textContent.includes('古拉 船票'));
    const hold = first('.is-hold');
    hold.dispatchEvent({ type: 'pointerdown', button: 0, pointerId: 1 });
    hold.dispatchEvent({ type: 'pointerup' });
    hold.dispatchEvent({ type: 'click', detail: 1 });
    press('返回修改');
    assert.equal(amount().value, '2');
    assert.equal(sb.statData.持有.硬通货.诺彭金币, 5);
    assert.equal(Object.keys(p.getState().transfers).length, 0);
    p.destroy();
  });

  await check('v0225.reviewRechecksWalletAndHoldsOnlyOnce', async () => {
    const { sb, p, root, first, press, write } = openChatTest();
    sb.setLlmResponder(async () => '<sms>我看看。{{hold_transfer}}</sms>');
    p.openPhoneTransferTo('尼娅');
    write(first('input.xbw-p-tx-amount'), '100');
    press('核对转账');
    sb.statData.持有.金钱 = 1200;
    first('.is-hold').dispatchEvent({ type: 'click', detail: 0 });
    assert.equal(sb.statData.持有.金钱, 1200);
    assert.equal(first('input.xbw-p-tx-amount').value, '100');
    press('核对转账');
    const hold = first('.is-hold');
    for (let i = 0; i < 2; i++) hold.dispatchEvent({ type: 'click', detail: 0 });
    await new Promise(r => setTimeout(r, 25));
    assert.equal(sb.statData.持有.金钱, 1100);
    assert.equal(Object.keys(p.getState().transfers).length, 1);
    p.openPhoneTransferTo('尼娅');
    assert.equal(first('input.xbw-p-tx-amount').value, '');
    press('往来记录');
    assert.ok(root.textContent.includes('100 信用点'));
    assert.equal(root.querySelectorAll('[data-xbw-tx-action]').length, 0);
    p.destroy();
  });

  function openPullTest() {
    const t = openChatTest();
    t.p.setGachaEnabled(true);
    t.p.saveApiSettings({ skipGachaAnimation: true });
    t.p.openPhone('gacha');
    t.first('[data-pool-mode="alrest_blade"]').click();
    t.start = n => t.first('[data-pull-count="' + n + '"]').click();
    t.tick = () => new Promise(r => setTimeout(r, 25));
    return t;
  }

  await check('v0225.tenPullReviewDeductsOnceAndIndexesResults', async () => {
    const { p, sb, first, root, press, start, tick, write } = openPullTest();
    const wallet = sb.statData.持有;
    const bridge = sb.win.__XBW_CONSOLE__;
    const commit = bridge.commitMvuChanges;
    const gate = pendingSignal();
    let calls = 0;
    bridge.commitMvuChanges = async fn => { calls++; await gate.promise; return commit(fn); };
    start(10);
    press('取消十连');
    assert.equal(calls, 0);
    assert.equal(wallet.硬通货.起源碎片, 10);
    start(10);
    press('确认十连');
    assert.equal(first('[data-pull-count="1"]').disabled, true);
    start(1);
    assert.equal(p.getState().gacha.history.length, 0);
    assert.equal(calls, 1);
    gate.resolve();
    await tick();
    assert.equal(wallet.硬通货.起源碎片, 0);
    const g = p.getState().gacha;
    assert.equal(g.totalPulls, 10);
    assert.equal(g.history.length, 10);
    assert.equal(wallet.金钱, 1500 + g.history.reduce((a, h) => a + h.creditAmount, 0));
    assert.equal(new Set(g.ownedRareIds).size, g.ownedRareIds.length);
    assert.equal(root.querySelectorAll('[data-result-index]').length, 10);
    first('[data-result-index="9"]').click();
    assert.ok(first('.xbw-p-res-detail').textContent.includes('第 10 抽'));
    press('返回卡池');
    assert.ok(first('[data-pull-count="1"]').disabled);
    first('[data-subtab="history"]').click();
    assert.equal(root.querySelectorAll('.xbw-p-res-log').length, 10);
    const sel = first('select[aria-label="按卡池查看记录"]');
    sel.value = 'origin_hero';
    sel.dispatchEvent({ type: 'change' });
    assert.equal(root.querySelectorAll('.xbw-p-res-log').length, 0);
    press('上次同调');
    assert.ok(first('.xbw-p-res-detail'));
    first('[data-subtab="codex"]').click();
    write(first('input[aria-label="搜索图鉴"]'), '无此角色');
    assert.ok(root.textContent.includes('没有符合条件的角色'));
    p.destroy();
  });

  await check('v0225.failedHostWriteLeavesCollectionPityAndHistoryAlone', async () => {
    const { sb, p, start, tick, first } = openPullTest();
    const original = JSON.stringify(p.getState().gacha);
    let planned = false;
    sb.win.__XBW_CONSOLE__.commitMvuChanges = async fn => {
      const draft = { stat_data: JSON.parse(JSON.stringify(sb.statData)) };
      planned = fn(draft) && draft.stat_data.持有.硬通货.起源碎片 === 9;
      return { changed: false, reason: '模拟拒绝保存' };
    };
    start(1);
    await tick();
    assert.ok(planned);
    assert.equal(JSON.stringify(p.getState().gacha), original);
    assert.equal(sb.statData.持有.硬通货.起源碎片, 10);
    assert.ok(!first('.xbw-p-res-summary') && !first('[data-pull-count="1"]').disabled);
    p.destroy();
  });

  await check('v0225.switchDuringQueuedPullCancelsOldWalletAndResult', async () => {
    const { sb, p, first, start, tick } = openPullTest();
    const gate = pendingSignal();
    const commit = sb.win.__XBW_CONSOLE__.commitMvuChanges;
    sb.win.__XBW_CONSOLE__.commitMvuChanges = async fn => { await gate.promise; return commit(fn); };
    start(1);
    sb.ctx.chatId = 'new-save';
    sb.ctx.chatMetadata = {};
    sb.ctx.chat = [];
    sb.emitEvent('chat_changed');
    gate.resolve();
    await tick();
    p.openPhone('gacha');
    assert.equal(sb.statData.持有.硬通货.起源碎片, 10);
    assert.equal(p.getState().gacha.totalPulls, 0);
    assert.ok(!first('.xbw-p-res-summary') && !first('[data-pull-count="1"]').disabled);
    p.destroy();
  });

  await check('v0225.wishShortcutsAndStaleTenPullReview', async () => {
    const { sb, p, first, start, tick, press, write } = openPullTest();
    first('[data-pool-mode="origin_hero"]').click();
    const query = first('input[aria-label="搜索定轨角色"]');
    const grid = first('.xbw-p-res-blades');
    assert.ok(grid.querySelectorAll('button').length);
    write(query, '没有这个角色');
    assert.ok(grid.hidden);
    write(query, '');
    grid.querySelector('button').click();
    assert.ok(first('button[aria-label="取消定轨"]'));
    press('取消定轨');
    first('[data-pool-mode="guest_limited"]').click();
    start(10);
    assert.ok(first('.xbw-p-res-bill button[aria-label="确认十连"]'));
    assert.ok(!first('.xbw-p-res-actions button[aria-label="确认十连"]'));
    sb.statData.持有.硬通货.起源碎片 = 11;
    press('确认十连');
    await tick();
    assert.equal(sb.statData.持有.硬通货.起源碎片, 11);
    assert.equal(p.getState().gacha.history.length, 0);
    p.destroy();
  });

  function changePhoneSave(sb, id = 'other-0226') {
    sb.ctx.chatId = id;
    sb.ctx.chatMetadata = {};
    sb.ctx.chat = [];
    sb.emitEvent('chat_changed');
  }

  await check('v0226.switchReplacesFocusedEditorAndIsolatesOldDraft', () => {
    const { sb, p, input, write, key, root } = openChatTest();
    const old = sb.ctx.chatMetadata;
    const chatId = sb.ctx.chatId;
    const ta = input();
    ta.focus();
    write(ta, '仅留在原存档');
    sb.emitEvent('message_received');
    assert.equal(input(), ta, 'normal same-save updates still respect focus');
    changePhoneSave(sb);
    assert.equal(input(), null);
    assert.ok(!root.textContent.includes('在码头等你'));
    assert.equal(old.xbw_phone_state.chats['尼娅'].draft.composerDraft, '仅留在原存档');
    p.addContact('尼娅');
    p.openPhoneToChat(key);
    assert.equal(input().value, '');
    ta.dispatchEvent({ type: 'keydown', key: 'Enter', ctrlKey: true });
    assert.ok(!JSON.stringify(p.getState()).includes('仅留在原存档'));
    sb.ctx.chatId = chatId;
    sb.ctx.chatMetadata = old;
    sb.emitEvent('chat_changed');
    p.openPhoneToChat(key);
    assert.equal(input().value, '仅留在原存档');
    p.destroy();
  });

  await check('v0226.hiddenPhoneDropsStaleNotificationOnSaveChange', () => {
    const { sb, p, key, root } = openChatTest();
    p.closePhone();
    p.showFloatingBallNotify({ title: '旧档消息', body: '别忘了船票', chatKey: key });
    assert.ok(sb.doc.querySelector('.xbw-p-ball-notify'));
    changePhoneSave(sb);
    assert.equal(sb.doc.querySelector('.xbw-p-ball-notify'), null);
    assert.equal(root.hidden, true);
    assert.equal(root.querySelector('textarea.xbw-p-input'), null);
    p.destroy();
  });

  await check('v0226.groupSelectionPreservesNameAndCommitsOnlyOnce', () => {
    const { sb, p, first, root, write, press } = openChatTest();
    p.openPhone('home');
    p.openPhone('messages');
    const click = text => root.querySelectorAll('button').find(b => b.textContent === text).click();
    click('+ 建群');
    const name = () => first('input[aria-label="群聊名称"]');
    const field = name();
    write(field, '古拉港口调查团');
    first('[data-group-candidate="尼娅"]').click();
    assert.equal(name(), field);
    assert.equal(first('[data-group-candidate="尼娅"]').getAttribute('aria-pressed'), 'true');
    press('切换深色或浅色主题');
    assert.equal(name().value, '古拉港口调查团');
    first('[data-group-candidate="焰"]').click();
    const submit = root.querySelectorAll('button').find(b => b.textContent === '立即创建群聊');
    assert.equal(submit.disabled, false);
    submit.click();
    submit.click();
    const created = Object.values(p.getState().groups).filter(g => g.name === '古拉港口调查团');
    assert.equal(created.length, 1);
    assert.deepEqual([...created[0].memberIds], ['尼娅', '焰']);
    assert.ok(sb.ctx.chatMetadata.xbw_phone_state.groups[created[0].id]);
    p.destroy();
  });

  await check('v0226.contactDraftsSurviveRepaintButDoNotAutoSaveOrLeak', () => {
    const { sb, p, root, first, write, press } = openChatTest();
    p.openPhone('contacts');
    const custom = () => root.querySelectorAll('input').find(e => e.placeholder?.includes('角色名字'));
    const note = () => first('input[aria-label="联系人备注"]');
    const click = text => root.querySelectorAll('button').find(b => b.textContent === text).click();
    write(custom(), '港口船工');
    click('编辑');
    write(note(), '正在装船');
    press('切换深色或浅色主题');
    assert.equal(note().value, '正在装船');
    assert.equal(custom().value, '港口船工');
    assert.ok(!JSON.stringify(p.getState()).includes('正在装船'));
    click('保存修改');
    assert.ok(JSON.stringify(p.getState()).includes('正在装船'));
    assert.equal(custom().value, '港口船工');
    click('+ 添加自定义联系人');
    assert.equal(custom().value, '');
    write(custom(), '临时草稿');
    changePhoneSave(sb);
    assert.equal(custom().value, '');
    assert.ok(!root.textContent.includes('港口船工'));
    p.destroy();
  });

  await check('v0226.horizontalListsAndCancelledTouchesNeverNavigateBack', () => {
    const { p, root, first, press } = openChatTest();
    const swipe = (target, cancel = false) => {
      root.dispatchEvent({ type: 'touchstart', target, touches: [{ clientX: 40, clientY: 230 }] });
      if (cancel) root.dispatchEvent({ type: 'touchcancel', target });
      root.dispatchEvent({ type: 'touchend', target, changedTouches: [{ clientX: 202, clientY: 230 }] });
    };
    press('表情包');
    swipe(first('.xbw-p-sticker-tabs button'));
    assert.ok(first('.xbw-p-sticker-tabs'));
    p.setGachaEnabled(true);
    p.openPhone('gacha');
    first('[data-pool-mode="guest_limited"]').click();
    swipe(first('.xbw-p-guest-chip'));
    assert.ok(first('.xbw-p-guest-strip'));
    swipe(first('.xbw-p-gacha-stage'), true);
    assert.ok(first('.xbw-p-guest-strip'));
    swipe(first('.xbw-p-gacha-stage'));
    assert.ok(first('.xbw-p-home-scroll'));
    p.destroy();
  });

  await check('v0226.keyboardViewportUsesVisibleBoundsAndKeepsInput', () => {
    const sb = createPhoneSandbox({ viewport: {
      innerWidth: 375, innerHeight: 812, coarse: true,
      visualViewport: { width: 375, height: 812, offsetLeft: 0, offsetTop: 0 },
    } });
    const p = sb.phone;
    p.addContact('尼娅');
    p.openPhoneToChat('dm:尼娅');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    const shell = overlay.querySelector('.xbw-p-shell');
    const ta = overlay.querySelector('textarea.xbw-p-input');
    ta.focus();
    const vv = sb.win.visualViewport;
    vv.height = 278.8;
    vv.offsetTop = 73;
    vv._emit('resize');
    assert.equal(overlay.style.height, '278px');
    assert.equal(overlay.style.top, '73px');
    assert.ok(shell.classList.contains('is-low'));
    assert.equal(overlay.querySelector('textarea.xbw-p-input'), ta);
    vv.height = 812;
    vv._emit('resize');
    assert.ok(!shell.classList.contains('is-short'));
    p.destroy();
  });

  await check('v0226.detachedWallpaperReaderCannotNotifyTheNextSave', async () => {
    const { sb, p, root } = openChatTest();
    let reader;
    sb.win.FileReader = class { readAsDataURL() { reader = this; } };
    sb.win.Image = class {};
    p.openPhone('wallpaper');
    const file = root.querySelectorAll('input').find(e => e.type === 'file');
    file.files = [{ type: 'image/png' }];
    file.dispatchEvent({ type: 'change' });
    assert.ok(reader);
    changePhoneSave(sb);
    reader.onerror();
    await new Promise(r => setTimeout(r, 10));
    assert.ok(!root.textContent.includes('读取本地图片失败'));
    assert.equal(p.getDesktopWallpaper().mode, 'default');
    p.destroy();
  });

  function openChatTest(initialStorage = {}) {
    const sb = createPhoneSandbox({ initialStorage, initialPhoneMeta: {
      groups: { crew: { id: 'crew', name: '古拉小队', memberIds: ['尼娅', '焰'], messages: [] } },
    } });
    const p = sb.phone;
    p.openPhone('home');
    p.addContact('尼娅', { name: '尼娅', initialMessage: '在码头等你。' });
    p.addContact('焰', { name: '焰' });
    const key = 'dm:尼娅';
    p.openPhoneToChat(key);
    const root = sb.doc.getElementById('xbw-phone-overlay');
    const first = s => root.querySelector(s);
    const press = label => {
      const match = root.querySelectorAll('button').find(b => b.getAttribute('aria-label') === label);
      assert.ok(match, 'missing command ' + label);
      match.click();
    };
    const write = (field, value) => { field.value = value; field.dispatchEvent({ type: 'input' }); };
    const input = () => first('textarea.xbw-p-input');
    const spec = () => JSON.parse(sb.storageMap.get('xenoblade-world:phone-layout:v1') || '{}');
    return { sb, p, root, first, press, write, input, spec, key };
  }

  await check('v0222.bubbleSelectionAndMediaExclusion', () => {
    const { sb, p, root, first, press, key, spec } = openChatTest();
    p.sendOrQueueUserMessages(key, ['明天见', '[sticker:开心]', { text: '[位置:码头]', type: 'location', location: { place: '码头' } }]);
    p.openPhoneToChat(key);
    const original = JSON.stringify(p.getState());
    press('气泡');
    assert.equal(root.querySelectorAll('.xbw-p-skin-picks button').length, 5);
    for (const id of ['80810002','80810003','80810004','80810005']) {
      first('[data-bubble="' + id + '"]').click();
      assert.equal(first('.xbw-p-thread-pane').dataset.skin, id);
      assert.equal(spec().bubble, id);
    }
    press('文字加粗');
    assert.ok(first('.xbw-p-thread-pane').classList.contains('is-bold'));
    assert.equal(root.querySelectorAll('.xbw-p-chat-msgs .is-user .xbw-p-bubble.is-chat-text').length, 1);
    assert.ok(first('.xbw-p-chat-msgs .xbw-p-bubble.is-emoji-only'));
    assert.ok(first('.xbw-p-chat-msgs .xbw-p-bubble.is-media-card'));
    assert.equal(JSON.stringify(p.getState()), original);
    assert.equal(p.handlePhoneEscape(), 'drawer:chatTools');
    const next = openChatTest(Object.fromEntries(sb.storageMap));
    assert.equal(next.first('.xbw-p-thread-pane').dataset.skin, '80810005');
    assert.ok(next.first('.xbw-p-thread-pane').classList.contains('is-bold'));
    next.p.destroy();
    p.destroy();
  });

  await check('v0222.stickerFavoriteInsertPreviewAndQueue', () => {
    const { sb, p, root, first, press, write, input, spec } = openChatTest();
    write(input(), '先写好的话');
    first('.xbw-p-emoji-btn').click();
    press('异度梗');
    assert.equal(root.querySelectorAll('.xbw-p-sticker-pick').length, 8);
    write(first('.xbw-p-sticker-top input'), '心情大好');
    assert.equal(root.querySelectorAll('.xbw-p-sticker-pick').length, 1);
    press('收藏「开心」');
    assert.deepEqual(spec().stickerFav, ['开心']);
    press('收藏');
    input().selectionStart = 1;
    input().selectionEnd = 3;
    first('.xbw-p-sticker-pick').click();
    assert.equal(input().value, '先[sticker:开心]的话');
    assert.deepEqual(spec().stickerRecent, []);
    press('移除表情「开心」');
    assert.equal(input().value, '先的话');
    const mode = first('.xbw-p-sticker-top select');
    mode.value = 'preview';
    mode.dispatchEvent({ type: 'change' });
    first('.xbw-p-sticker-pick').click();
    assert.ok(first('.xbw-p-sticker-zoom'));
    press('攒发');
    assert.equal(input().value, '先的话');
    assert.deepEqual(spec().stickerRecent, ['开心']);
    const last = p.getState().chats['尼娅'].messages.at(-1);
    assert.equal(last.text, '[sticker:开心]');
    assert.equal(last.queued, true);
    assert.equal(sb.llmCalls.length, 0);
    first('.xbw-p-emoji-btn').click();
    press('最近');
    assert.equal(root.querySelectorAll('.xbw-p-sticker-pick').length, 1);
    press('取消收藏「开心」');
    assert.deepEqual(spec().stickerFav, []);
    p.destroy();
  });

  await check('v0222.customStickerGuardAndBackspace', () => {
    const { p, first, press, write, input } = openChatTest();
    first('.xbw-p-emoji-btn').click();
    press('添加自定义表情');
    const fields = first('.xbw-p-chat-sheet').querySelectorAll('input');
    fields[0].value = '坏]格式';
    fields[1].value = 'https://example.com/test.webp';
    press('加入自定义表情');
    assert.ok(first('.xbw-p-chat-sheet'));
    fields[0].value = '港口';
    fields[1].value = 'javascript:bad()';
    press('加入自定义表情');
    assert.ok(first('.xbw-p-chat-sheet'));
    fields[1].value = 'https://example.com/test.webp';
    press('加入自定义表情');
    assert.equal(first('.xbw-p-sticker-pick').dataset.tag, '港口');
    write(input(), '好[sticker:港口]呀');
    input().selectionStart = input().selectionEnd = input().value.length - 1;
    input().dispatchEvent({ type: 'keydown', key: 'Backspace', isComposing: true });
    assert.equal(input().value, '好[sticker:港口]呀');
    input().dispatchEvent({ type: 'keydown', key: 'Backspace' });
    assert.equal(input().value, '好呀');
    p.destroy();
  });

  await check('v0222.chatSearchContextQuoteAndBatch', () => {
    const { p, first, press, write, key } = openChatTest();
    p.sendOrQueueUserMessages(key, ['你在码头吗？','明早再去。']);
    p.openPhoneToChat(key);
    press('查找聊天记录');
    write(first('.xbw-p-chat-find input'), '码头');
    const hit = first('.is-found').dataset.msgId;
    press('上一条');
    assert.notEqual(first('.is-found').dataset.msgId, hit);
    assert.equal(p.handlePhoneEscape(), 'drawer:chatTools');
    assert.equal(first('.is-found'), null);
    first('.xbw-p-bubble').dispatchEvent({ type: 'contextmenu' });
    first('.xbw-p-chat-sheet [aria-label="引用"]').click();
    assert.ok(first('.xbw-p-reply-preview').textContent.includes('码头'));
    press('消息操作');
    first('.xbw-p-chat-sheet [aria-label="多选"]').click();
    assert.ok(first('.xbw-p-batch-bar').textContent.includes('已选 1 条'));
    p.destroy();
  });

  await check('v0222.groupMentionsImeAndShortcut', () => {
    const { p, sb, first, write, input } = openChatTest();
    let leaked = false;
    sb.doc.body.addEventListener('keydown', ev => { if (ev.ctrlKey && ev.key === 'Enter') leaked = true; });
    p.openPhoneToChat('group:crew');
    write(input(), '走吧 @尼');
    assert.equal(first('.xbw-p-mentions button').textContent, '@尼娅');
    input().dispatchEvent({ type: 'keydown', key: 'Enter', isComposing: true });
    assert.equal(input().value, '走吧 @尼');
    input().dispatchEvent({ type: 'keydown', key: 'Enter' });
    assert.equal(input().value, '走吧 @尼娅 ');
    assert.equal(p.getState().groups.crew.messages.length, 0);
    input().dispatchEvent({ type: 'keydown', key: 'Enter', ctrlKey: true });
    const m = p.getState().groups.crew.messages.at(-1);
    assert.equal(leaked, false, 'Ctrl+Enter must not reach the host regenerate shortcut');
    assert.equal(m.text, '走吧 @尼娅');
    assert.ok(m.queued);
    assert.equal(sb.llmCalls.length, 0);
    p.destroy();
  });

  await check('v0221.pointerCancelIsNotCloseOrClick', () => {
    const sb = createPhoneSandbox(), p = sb.phone;
    p.openPhone('home');
    sb.win.requestAnimationFrame = () => 99;
    sb.win.cancelAnimationFrame = () => {};
    const root = sb.doc.getElementById('xbw-phone-overlay');
    const slots = root.querySelectorAll('.xbw-p-app-slot');
    slots.forEach((slot, n) => {
      slot.getBoundingClientRect = () => ({ left: 50 * n, top: 0, right: 50 * (n + 1), bottom: 50, width: 50, height: 50 });
    });
    const first = slots[0].querySelector('button');
    first.getBoundingClientRect = slots[0].getBoundingClientRect;
    first.setPointerCapture = first.releasePointerCapture = () => {};
    const fire = (type, clientX) => first.dispatchEvent({ type, button: 0, pointerId: 2, clientY: 25, clientX });
    const drag = () => { fire('pointerdown', 20); fire('pointermove', 175); };
    drag();
    assert.ok(slots[3].classList.contains('is-drop'));
    assert.equal(p.handlePhoneEscape(), 'gesture:cancel');
    fire('pointerup', 175);
    first.dispatchEvent({ type: 'click', detail: 1 });
    assert.ok(!root.hidden && root.querySelector('.xbw-p-home-scroll'));
    assert.ok(!slots[3].classList.contains('is-drop'));
    drag();
    fire('pointercancel', 175);
    assert.equal(sb.storageMap.has('xenoblade-world:phone-layout:v1'), false);
    drag();
    fire('pointerup', 175);
    const after = root.querySelectorAll('.xbw-p-app-slot');
    assert.equal(after[3].querySelector('button').dataset.appId, 'forum');
    assert.equal(after[0].querySelector('button'), null);
    p.destroy();
  });

  await check('v0221.deviceLayoutSwapReloadDisableAndRestore', () => {
    const sb = createPhoneSandbox(), p = sb.phone;
    const key = 'xenoblade-world:phone-layout:v1';
    p.openPhone('home');
    const root = sb.doc.getElementById('xbw-phone-overlay');
    const ids = () => root.querySelectorAll('.xbw-p-app-slot').map(s => s.querySelector('button')?.dataset.appId || '');
    const initial = ids();
    assert.equal(initial.length, 16);
    const shift = (name, key) => root.querySelectorAll('.xbw-p-app-tile').find(t => t.dataset.appId === name)
      .dispatchEvent({ type: 'keydown', shiftKey: true, key, preventDefault() {} });
    shift('messages', 'ArrowUp');
    assert.equal(ids()[9], 'messages');
    assert.equal(ids()[12], '');
    shift('forum', 'ArrowRight');
    assert.deepEqual(ids().slice(0, 3), ['bounties', 'forum', 'gacha']);
    const saved = ids();
    p.setGachaEnabled(false);
    p.openPhone('home');
    assert.equal(ids()[2], '');
    assert.equal(ids()[9], 'messages');
    p.setGachaEnabled(true);
    p.openPhone('home');
    assert.deepEqual(ids(), saved);
    const other = createPhoneSandbox({ initialStorage: { [key]: sb.storageMap.get(key) } });
    other.phone.openPhone('home');
    assert.deepEqual(other.doc.querySelectorAll('.xbw-p-app-slot').map(s => s.querySelector('button')?.dataset.appId || ''), saved);
    other.phone.destroy();
    const action = name => root.querySelectorAll('[data-device-action]').find(b => b.dataset.deviceAction === name).click();
    p.openPhone('settings');
    action('home-wind');
    action('icons-tactical');
    p.openPhone('home');
    assert.equal(root.querySelector('.xbw-p-home-scroll.is-wind').dataset.icons, 'tactical');
    assert.equal(root.querySelectorAll('.xbw-p-app-tile').length, 7);
    p.openPhone('settings');
    action('home-apps');
    p.openPhone('home');
    assert.deepEqual(ids(), saved);
    p.openPhone('settings');
    action('reset-layout');
    p.openPhone('home');
    assert.deepEqual(ids(), initial);
    p.destroy();
  });

  await check('v0221.localOnlySettingsBoundsAndBall', () => {
    const key = 'xenoblade-world:phone-layout:v1';
    const sb = createPhoneSandbox({ initialStorage: { [key]: JSON.stringify({
      layout: Array(16).fill('messages'), font: 'url(bad)', opacity: -4, height: 999, ballSize: 900,
    }) } });
    const p = sb.phone;
    p.openPhone('home');
    assert.equal(new Set(sb.doc.querySelectorAll('.xbw-p-app-tile').map(t => t.dataset.appId)).size, 7);
    const shell = () => sb.doc.querySelector('.xbw-p-shell');
    assert.equal(shell().style.opacity, '0.5');
    assert.equal(shell().style.height, '800px');
    assert.ok(!shell().style.fontFamily.includes('url'));
    p.openPhone('settings');
    const read = () => JSON.parse(sb.storageMap.get(key));
    const action = name => sb.doc.querySelectorAll('[data-device-action]').find(b => b.dataset.deviceAction === name).click();
    const input = sb.doc.querySelectorAll('.xbw-p-device-range').find(b => b.dataset.deviceKey === 'size');
    input.value = '16';
    input.dispatchEvent({ type: 'input', target: input });
    assert.equal(read().size, 16);
    action('ball-orbit');
    action('noDisc-true');
    assert.equal(read().ballSize, 88);
    assert.equal(read().ball, 'orbit');
    assert.ok(read().noDisc);
    assert.ok(!JSON.stringify(p.getState()).includes('noDisc'));
    assert.ok(!('layout' in p.getPrefs()));
    action('reset-ball');
    action('reset-display');
    assert.equal(read().ballSize, 0);
    assert.equal(read().opacity, 100);
    assert.equal(read().size, 13);
    p.destroy();
  });

  await check('v0221.inboxSearchDividerAndDraft', () => {
    const sb = createPhoneSandbox(), p = sb.phone;
    p.openPhone('home');
    p.addContact('nia', { name: '尼娅' });
    p.addContact('pyra', { name: '焰' });
    p.openPhoneToChat('dm:nia');
    const root = sb.doc.getElementById('xbw-phone-overlay');
    const shell = () => root.querySelector('.xbw-p-shell');
    assert.ok(shell().classList.contains('has-threads'));
    const input = root.querySelector('textarea.xbw-p-input');
    input.value = '给尼娅的草稿';
    input.dispatchEvent({ type: 'input', target: input });
    const divider = root.querySelector('.xbw-p-divider');
    divider.dispatchEvent({ type: 'dblclick' });
    assert.ok(shell().classList.contains('is-folded'));
    divider.dispatchEvent({ type: 'keydown', key: 'Enter', preventDefault() {} });
    assert.ok(!shell().classList.contains('is-folded'));
    assert.equal(root.querySelector('textarea.xbw-p-input'), input);
    const search = root.querySelector('.xbw-p-thread-search input');
    search.value = '焰';
    search.dispatchEvent({ type: 'input', target: search });
    const matches = root.querySelectorAll('[data-thread-key]').filter(b => !b.hidden);
    assert.deepEqual(matches.map(b => b.dataset.threadKey), ['dm:pyra']);
    matches[0].click();
    assert.equal(root.querySelector('textarea.xbw-p-input').value, '');
    p.openPhoneToChat('dm:nia');
    assert.equal(root.querySelector('textarea.xbw-p-input').value, '给尼娅的草稿');
    p.destroy();
  });

  await check('v0220.launcherOnlyExistingAppsAndStableDock', () => {
    const sb = createPhoneSandbox();
    const p = sb.phone;
    p.openPhone('home');
    const root = sb.doc.getElementById('xbw-phone-overlay');
    const apps = area => root.querySelectorAll(area + ' .xbw-p-app-tile').map(b => b.dataset.appId);
    const dock = ['messages', 'contacts', 'wallpaper', 'settings'];
    const top = ['forum', 'bounties', 'gacha'];
    assert.deepEqual(apps('.xbw-p-app-dock'), dock);
    assert.deepEqual(apps('.xbw-p-app-grid'), top);
    assert.equal(root.querySelectorAll('.xbw-p-app-icon svg').length, 7);
    assert.ok(root.querySelector('.xbw-p-sky svg'));
    sb.win.__XBW_CONSOLE__.getMvuSnapshot = () => ({ data: { stat_data: sb.statData } });
    sb.statData.世界.地点 = { 显示名: '云海-巨神兽船腹-打捞平台-港口作业区' };
    p.openPhone('home');
    assert.equal(root.querySelector('.xbw-p-home-place').textContent, '打捞平台 · 港口作业区');
    assert.equal(root.querySelector('.xbw-p-home-place').title, sb.statData.世界.地点.显示名);
    sb.statData.世界.地点 = '古拉·托里格镇';
    p.openPhone('home');
    assert.equal(root.querySelector('.xbw-p-home-place').textContent, '古拉·托里格镇');
    for (const id of [...top, ...dock]) {
      root.querySelectorAll('.xbw-p-app-tile').find(b => b.dataset.appId === id).click();
      assert.ok(root.querySelector('.xbw-p-body.is-launching'), id);
      assert.ok(!root.textContent.includes('页面渲染异常'), id);
      root.querySelector('.is-home-btn').click();
      assert.ok(root.querySelector('.xbw-p-body.is-returning'));
    }
    p.setGachaEnabled(false);
    p.openPhone('home');
    assert.deepEqual(apps('.xbw-p-app-grid'), top.slice(0, 2));
    assert.deepEqual(apps('.xbw-p-app-dock'), dock);
    assert.equal(root.textContent.includes('起源碎片'), false);
    p.destroy();
  });

  await check('v0220.nativeContactUsesCurrentConsoleAvatarWithoutChangingSavedChoice', () => {
    const id = 'XB2-CHAR-PYRA-001';
    const sb = createPhoneSandbox();
    const p = sb.phone;
    p.openPhone('home');
    const original = p.getMultiFormDescriptor(id).activeForm;
    const pyra = 'https://example.com/pyra.webp', mythra = 'https://example.com/mythra.webp';
    let active = 'pyra';
    sb.win.__XBW_CONSOLE__.getCharacterFormState = key => key === id ? {
      exists: true, activeFormId: active,
      availableForms: [{ formId: 'mythra', avatarUrl: mythra }, { formId: 'pyra', avatarUrl: pyra }],
    } : null;
    assert.equal(p.getMultiFormDescriptor(id).activeForm.avatarUrl, pyra);
    assert.equal(p.getMultiFormDescriptor(id).activeForm.voice, original.voice);
    active = 'mythra';
    assert.equal(p.getMultiFormDescriptor(id).activeForm.avatarUrl, mythra);
    p.addContact(id, { name: '焰', customAvatarUrl: original.avatarUrl });
    const avatar = () => {
      p.openPhoneToChat('dm:' + id);
      return sb.doc.getElementById('xbw-phone-overlay').querySelectorAll('img').map(n => n.src);
    };
    assert.ok(avatar().includes(mythra));
    assert.equal(p.getState().contacts[id].customAvatarUrl, original.avatarUrl);
    sb.ctx.chatMetadata.xbw_phone_state.contacts[id].customAvatarUrl = 'https://example.com/mine.webp';
    sb.ctx.chatMetadata.xbw_phone_state.contacts[id].avatarEdited = true;
    assert.ok(avatar().includes('https://example.com/mine.webp'));
    p.destroy();
  });

  await check('v0220.settingsGroupsPreserveInputAndOpenSync', () => {
    const sb = createPhoneSandbox();
    const p = sb.phone;
    p.openPhone('settings');
    const root = sb.doc.getElementById('xbw-phone-overlay');
    const tabs = root.querySelectorAll('.xbw-p-settings-tab');
    assert.deepEqual(tabs.map(t => t.dataset.section), ['appearance', 'api', 'preset', 'sync', 'odds', 'status']);
    const active = () => root.querySelectorAll('.xbw-p-settings-panel').filter(t => !t.hidden).map(t => t.dataset.section);
    assert.deepEqual(active(), ['appearance']);
    tabs[1].click();
    const field = root.querySelector('.xbw-p-settings-panel[data-section="api"] textarea');
    field.value = '本地测试，不提交';
    for (const t of tabs) {
      t.click();
      assert.deepEqual(active(), [t.dataset.section]);
      assert.equal(t.getAttribute('aria-pressed'), 'true');
    }
    tabs[1].click();
    assert.equal(root.querySelector('.xbw-p-settings-panel[data-section="api"] textarea').value, '本地测试，不提交');
    root.querySelector('.is-home-btn').click();
    sb.ctx.chatMetadata.xbw_phone_state.pendingStorySync = [{ id:'queue-test', text:'同步样例', kindLabel:'消息', consumed:false }];
    p.openPhone('home');
    const pending = root.querySelectorAll('.xbw-p-statusbar button').find(b => b.textContent.includes('待同步'));
    assert.ok(pending);
    pending.click();
    assert.deepEqual(active(), ['sync']);
    assert.ok(root.textContent.includes('同步样例'));
    p.destroy();
  });

  await check('v0220.localSkyAndWallpaperAdjustmentsSurviveSourceChanges', () => {
    const sb = createPhoneSandbox();
    const p = sb.phone;
    p.openPhone('wallpaper');
    const root = sb.doc.getElementById('xbw-phone-overlay');
    const choose = short => root.querySelectorAll('.xbw-p-wall-preset').find(b => b.textContent.includes(short)).click();
    const sliders = root.querySelectorAll('.xbw-p-wall-range');
    assert.equal(sliders.length, 2);
    for (const [i, value] of ['33','7'].entries()) {
      sliders[i].value = value;
      sliders[i].dispatchEvent({ type:'input', target:sliders[i] });
    }
    for (const short of ['XB2 云海','黑曜石','星轨暮色']) {
      choose(short);
      assert.equal(p.getDesktopWallpaper().dim, 33);
      assert.equal(p.getDesktopWallpaper().blur, 7);
    }
    assert.equal(p.getDesktopWallpaper().mode, 'default');
    assert.equal(root.querySelectorAll('.xbw-p-sky svg').length, 2);
    root.querySelector('.xbw-p-home-pill').click();
    assert.equal(root.querySelector('.is-desktop .xbw-p-wall-img').style.filter, 'blur(7px)');
    assert.equal(root.querySelector('.is-desktop .xbw-p-wall-scrim').style.opacity, '0.33');
    p.destroy();
  });

  // 44. v0.19.0 Package A: Mobile Ergonomics, Blur Downgrade, Hover Isolation & Reduced Motion CSS
  await check('v0190.mobileErgonomicsBlurAndReducedMotionCss', () => {
    const sb = createPhoneSandbox({ viewport: { innerWidth: 390, innerHeight: 844, coarse: true } });
    sb.phone.openPhone('home');
    const cssText = sb.doc.getElementById('xbw-phone-style')?.textContent || '';
    assert.ok(cssText.includes('@media (hover:hover)'), 'CSS must wrap hover transitions inside @media (hover:hover)');
    assert.ok(cssText.includes('@media (hover:none) and (pointer:coarse)'), 'CSS must include coarse-pointer rule');
    assert.ok(cssText.includes('backdrop-filter:none'), 'Coarse pointer rule must downgrade backdrop-filter');
    assert.ok(cssText.includes('@media (max-width:440px)') && cssText.includes('min-width:44px;min-height:44px'), 'Small screens must guarantee >=44x44px hit targets');
    assert.ok(cssText.includes('@media (max-width:560px)') && cssText.includes('.xbw-p-modal-sheet'), '<=560px must support bottom sheet modal class');
    assert.ok(cssText.includes('@media (prefers-reduced-motion:reduce)'), 'CSS must respect prefers-reduced-motion');

    // Verify no bare :hover rules remain outside @media (hover:hover)
    const cssWithoutHoverMedia = cssText.replace(/@media \(hover:hover\)\{[\s\S]*?\n\}/, '');
    assert.equal(/:hover\b/.test(cssWithoutHoverMedia), false, 'All :hover rules must live strictly inside @media (hover:hover)');
    sb.phone.destroy();
  });

  // 45. v0.19.0 Package C: 7-Work Bounties, Prompt Injection, <xbw_bounty_done/> MVU Idempotency & Custom Bounty
  await check('v0190.all7WorkBountiesOutlineInjectionAndMvuIdempotency', async () => {
    const sb = createPhoneSandbox();
    const expectedWorks = [
      ['xb1', '9号殖民地'],
      ['xb2', '诺彭商会'],
      ['xb3', '殖民地'],
      ['xbx', 'BLADE'],
      ['torna', '伊拉'],
      ['fc', '巨神肩'],
      ['fr', '解放者'],
    ];
    for (const [wId, marker] of expectedWorks) {
      sb.setActiveContext({ workId: wId, workName: wId.toUpperCase(), chapterId: 2, chapterTitle: '第2章', location: '测试区域', timeText: '10:00', inSceneNames: [] });
      const { bState, cfg } = sb.phone.ensureBountiesForActiveWork();
      assert.ok(cfg.boardTitle.includes(marker) || bState.pool.some(b => JSON.stringify(b).includes(marker)), `Work ${wId} must load authentic bounties containing ${marker}`);
      assert.ok(bState.pool.length >= 4, `Work ${wId} must provide rich bounty pool`);
    }

    // Switch to xb2, open Bounties UI, accept bty_xb2_cloud_salvage -> verify TavernHelper.injectPrompts
    sb.setActiveContext({ workId: 'xb2', workName: 'XB2', chapterId: 2, chapterTitle: '第2章', location: '古拉·托里格镇', timeText: '12:00', inSceneNames: ['雷克斯'] });
    sb.phone.openPhone('bounties');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    const firstAcceptBtn = overlay.querySelector('[data-bounty-id="bty_xb2_cloud_salvage"] [data-xbw-bounty-action="accept"]');
    assert.ok(firstAcceptBtn, 'Bounty card bty_xb2_cloud_salvage must show accept button');
    firstAcceptBtn.click();

    const activeBounty = sb.phone.getState().bounties.active[0];
    assert.ok(activeBounty, 'Accepted bounty must move into active list');
    const promptId = sb.phone.buildBountyPromptId(activeBounty.id);
    assert.ok(sb.injectedPromptsMap.has(promptId), 'Accepting bounty must inject TavernHelper prompt');
    const injectedContent = sb.injectedPromptsMap.get(promptId).content;
    assert.ok(injectedContent.includes(`<xbw_bounty_done id="${activeBounty.id}"`), 'Injected prompt must specify completion tag');

    // Abandon cleans up injected prompt and restores to pool
    const abRes = sb.phone.abandonBounty(activeBounty.id);
    assert.equal(abRes.ok, true);
    assert.equal(sb.injectedPromptsMap.has(promptId), false, 'Abandoning bounty must uninject TavernHelper prompt');
    assert.equal(sb.phone.getState().bounties.active.length, 0);

    // Re-accept, then verify <think> decoy is ignored while real <xbw_bounty_done/> settles atomically
    sb.phone.acceptBounty(activeBounty.id);
    assert.ok(sb.injectedPromptsMap.has(promptId));

    sb.ctx.chat.push({
      is_user: false,
      is_system: false,
      swipe_id: 0,
      mes: `<think>思考时提到例子 <xbw_bounty_done id="nonexistent_fake"/> 不应该触发</think>\n商会长清点了整箱古拉沉船零件，笑眯眯地把赏金袋推到桌上。<xbw_bounty_done id="${activeBounty.id}" title="${activeBounty.title}"/>`,
    });
    const goldBefore = sb.statData.持有.金钱;
    const rec = sb.phone.reconcileMainlineBounties();
    await Promise.all(rec.promises);

    assert.equal(sb.statData.持有.金钱, goldBefore + activeBounty.rewardGold, 'MVU currency must increase by exact bounty rewardGold');
    for (const ri of activeBounty.rewardItems) {
      assert.equal(sb.statData.持有.背包[ri.name]?.数量, ri.qty, `MVU bag must receive ${ri.name} x${ri.qty}`);
    }
    assert.equal(sb.injectedPromptsMap.has(promptId), false, 'Completing bounty must uninject prompt');
    const lockRec = sb.phone.getState().bounties.settledLocks[activeBounty.id];
    assert.ok(lockRec && lockRec.receiptId, 'Settled lock must store unique receiptId');

    // Swipe / re-reconcile MUST NOT double pay!
    sb.ctx.chat[sb.ctx.chat.length - 1].swipe_id = 1;
    sb.emitEvent('message_swiped');
    const dupRec = sb.phone.reconcileMainlineBounties();
    await Promise.all(dupRec.promises);
    const dupDirect = await sb.phone.completeBounty(activeBounty.id, { source: 'tag', floorIdx: 0, swipeId: 1 });
    assert.equal(dupDirect.duplicate, true, 'Duplicate completion on swipe must return duplicate=true');
    assert.equal(sb.statData.持有.金钱, goldBefore + activeBounty.rewardGold, 'Swipe/re-reconcile MUST NEVER double pay gold');

    // Custom bounty create + manual completion settlement
    const customRes = sb.phone.createCustomBounty({
      title: '替商会采购稀缺盐矿',
      rewardGold: 260,
      rewardItemName: '白银盐晶',
      rewardItemQty: 3,
      autoAccept: true,
    });
    assert.equal(customRes.ok, true);
    const manualDone = await sb.phone.completeBounty(customRes.bounty.id, { source: 'manual' });
    assert.equal(manualDone.ok, true);
    assert.equal(sb.statData.持有.金钱, goldBefore + activeBounty.rewardGold + 260);
    assert.equal(sb.statData.持有.背包['白银盐晶']?.数量, 3);
    sb.phone.destroy();
  });

  // 46. v0.19.0 Package C: Forum 1-6 Slider, Wish Keywords & <xbw_forum_seed> Deduplication
  await check('v0190.forumSlider1To6WishKeywordsAndForumSeedDedupe', async () => {
    const sb = createPhoneSandbox();
    let capturedPrompt = '';
    sb.setLlmResponder(async opts => {
      capturedPrompt = `${opts.system_prompt}\n${opts.user_input}`;
      return JSON.stringify({
        posts: [1, 2, 3, 4, 5, 6].map(n => ({
          board: '接头暗号',
          region: '古拉',
          author: `路人${n}`,
          title: `许愿热帖#${n}`,
          body: `围绕古拉云海秘宝展开的第${n}条讨论。`,
          likes: 5 + n,
          comments: [],
        })),
      });
    });

    sb.phone.openPhone('forum');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    const slider = overlay.querySelector('[data-xbw-forum-slider="count"]');
    const wishIn = overlay.querySelector('[data-xbw-forum-wish="keywords"]');
    assert.ok(slider && wishIn, 'Forum bottom drawer must render 1-6 slider and wish keyword input');

    slider.value = '6';
    slider.dispatchEvent({ type: 'input', target: slider });
    wishIn.value = '古拉云海秘宝';
    wishIn.dispatchEvent({ type: 'input', target: wishIn });

    const refreshBtn = overlay.querySelectorAll('button').find(b => b.textContent === '按许愿刷帖');
    refreshBtn.click();
    await new Promise(r => setTimeout(r, 20));
    assert.ok(capturedPrompt.includes('6 条'), 'LLM prompt must request exact 6 posts from slider');
    assert.ok(capturedPrompt.includes('古拉云海秘宝'), 'LLM prompt must pass wish keywords');
    const genTitles = sb.phone.getState().forum.posts.filter(p => p.title.startsWith('许愿热帖#'));
    assert.equal(genTitles.length, 6, 'Must save all 6 generated forum posts');

    // Reconcile <xbw_forum_seed> from mainline chat with deduplication
    sb.ctx.chat.push({
      is_user: false,
      is_system: false,
      mes: '<think><xbw_forum_seed topic="思维假帖">不应该收录</xbw_forum_seed></think>\n<xbw_forum_seed topic="幽界打捞船队失窃案" board="商队情报" region="阿伐利缇亚" author="情报屋">昨夜甲板仓库遭遇不明势力洗劫，商会悬赏缉凶。</xbw_forum_seed>',
    });
    const added1 = sb.phone.reconcileMainlineForumSeeds();
    assert.equal(added1.length, 1, 'Must archive mainline <xbw_forum_seed> as forum post');
    assert.equal(added1[0].fromStorySeed, true);
    assert.equal(added1[0].title, '幽界打捞船队失窃案');

    // Re-running reconcile (or duplicate seed on reload) MUST deduplicate via seenSeedHashes
    const added2 = sb.phone.reconcileMainlineForumSeeds();
    assert.equal(added2.length, 0, 'Duplicate reconcile must ignore already seen <xbw_forum_seed>');
    assert.equal(sb.phone.getState().forum.posts.filter(p => p.title === '幽界打捞船队失窃案').length, 1);
    sb.phone.destroy();
  });

  // 47. v0.19.0 Package C: Companion Moments (朋友圈) Likes, Comments, Presence & MediaCache Avatars
  await check('v0190.companionMomentsFeedLikesCommentsPresenceAndMediaCache', async () => {
    const sb = createPhoneSandbox({ enableMediaCache: true });
    sb.phone.addContact('尼娅', { name: '尼娅' });
    sb.phone.addContact('梅勒芙', { name: '梅勒芙' });

    // Switch to moments via openPhone('moments')
    sb.phone.openPhone('moments');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    assert.ok(overlay.querySelector('[data-forum-mode="moments"].is-active'), 'Moments tab must be active');
    const imgs = overlay.querySelectorAll('.xbw-p-moment-card .xbw-p-avatar img');
    assert.ok(imgs.length >= 1, 'Moments cards must render starter companion avatars');
    assert.ok(imgs.some(img => String(img.src).startsWith('blob:https://xbw.cache/')), 'Moments avatars must reuse HOST.__XBW_MEDIA_CACHE__');
    assert.ok(sb.mediaCacheLog.some(u => u.includes('pic.91qubaobao.com')), 'Starter moment avatars must resolve pic.91qubaobao.com URLs');

    // Like toggle
    const firstMomentId = sb.phone.getState().moments.items[0].id;
    const beforeLikes = sb.phone.getState().moments.items[0].likeCount;
    overlay.querySelector(`[data-moment-like="${firstMomentId}"]`).click();
    assert.equal(sb.phone.getState().moments.items[0].likeCount, beforeLikes + 1);
    assert.equal(sb.phone.getState().moments.items[0].playerLiked, true);

    // Publish player moment + add comment with AI reply
    const pub = sb.phone.publishPlayerMoment({ text: '托里格镇夕阳下的云海真美！', location: '古拉' });
    assert.equal(pub.ok, true);
    sb.setLlmResponder(async () => JSON.stringify({ comments: [{ author: '梅勒芙', roleId: '梅勒芙', text: '难得有这么安稳的傍晚。' }] }));
    const cmtRes = await sb.phone.addMomentComment(pub.item.id, '大家晚饭想吃什么？', { triggerAi: true });
    assert.equal(cmtRes.ok, true);
    assert.equal(cmtRes.aiComments.length, 1);

    // Presence-aware generateCompanionMoments prompt verification
    let momentPrompt = '';
    sb.setLlmResponder(async opts => {
      momentPrompt = `${opts.system_prompt}\n${opts.user_input}`;
      return JSON.stringify({
        moments: [{
          roleId: '梅勒芙',
          authorName: '梅勒芙',
          location: '古拉·托里格镇',
          text: '刚清点完城门口的物资清单，稍后准备回旅店。',
          likers: ['尼娅'],
          comments: [],
        }],
      });
    });
    const genMoms = await sb.phone.generateCompanionMoments({ topic: '晚间休整' });
    assert.equal(genMoms.length, 1);
    assert.ok(momentPrompt.includes('在场') && momentPrompt.includes('不在场'), 'Moments generator must pass factual in-scene / off-scene presence to LLM');
    sb.phone.destroy();
  });

  // 48. v0.20.3 Guardrail: Slim Pure-Character Gacha Assets, Default ON & 6/7 Symmetrical Toggle
  await check('v0200.gachaIntactDefaultOnAndSymmetricalToggleCheck', () => {
    const sb = createPhoneSandbox();
    assert.equal(sb.phone.isGachaEnabled(), true, 'gachaEnabled MUST default to true');
    assert.ok(sb.phone.GACHA_UI_ASSETS.altarBg);
    assert.deepEqual([...Object.keys(sb.phone.GACHA_UI_ASSETS.crystals)], ['origin']);
    assert.deepEqual([...Object.keys(sb.phone.GACHA_UI_ASSETS.rewards)], ['common_crest', 'ssr_crest']);
    assert.equal(sb.phone.getRareBladePool().length, 22, 'All 22 Rare Blade WebP assets must remain intact');

    sb.phone.openPhone('home');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    assert.equal(overlay.querySelectorAll('.xbw-p-app-tile').length, 7);
    assert.ok(overlay.querySelector('.xbw-p-app-grid.is-seven-apps'));
    sb.phone.openPhone('gacha');
    assert.ok(overlay.querySelector('.xbw-p-gacha-stage'));
    sb.phone.setGachaEnabled(false);
    assert.equal(sb.phone.isGachaEnabled(), false);
    assert.equal(overlay.querySelectorAll('.xbw-p-app-tile').length, 6);
    assert.equal(overlay.querySelector('.xbw-p-app-grid.is-seven-apps'), null);
    sb.phone.setGachaEnabled(true);
    assert.equal(overlay.querySelectorAll('.xbw-p-app-tile').length, 7);
    assert.ok(overlay.querySelector('.xbw-p-app-grid.is-seven-apps'));
    sb.phone.destroy();
  });

  // 49. v0.19.0-fix -> v0.20.0: Mobile 390x844 & 360x800 Bottom-Right 42px Floating Ball, Edge Snap & Narrow Ergonomics
  await check('v0190fix.mobileSafeBottomRightBallAndNarrowErgonomics', () => {
    for (const vpCase of [
      { innerWidth: 390, innerHeight: 844, coarse: true },
      { innerWidth: 360, innerHeight: 800, coarse: true },
    ]) {
      const sb = createPhoneSandbox({ viewport: vpCase });
      const ball = sb.doc.getElementById('xbw-phone-ball');
      assert.ok(ball && ball.classList.contains('is-compact'), `Mobile ${vpCase.innerWidth}x${vpCase.innerHeight} ball must have .is-compact`);
      const pos = sb.phone.syncFloatingBallPosition(ball);
      assert.equal(pos.size, 42, 'Compact mobile ball size must be 42px');
      assert.equal(pos.left, vpCase.innerWidth - 42 - 12, 'Default mobile ball must hug right safe edge');
      assert.ok(pos.top >= 220, `Mobile default ball top (${pos.top}) must stay far below top statusbar buttons`);
      assert.ok(pos.top + pos.size <= vpCase.innerHeight - 140, `Mobile default ball bottom (${pos.top + pos.size}) must stay clear above bottom composer/script bar`);

      // Drag left half -> highlight while dragging, snap cleanly to left safe edge on release
      ball.dispatchEvent({ type: 'touchstart', touches: [{ clientX: pos.left + 10, clientY: pos.top + 10 }], stopPropagation() {}, preventDefault() {} });
      assert.equal(ball.classList.contains('is-active'), true, 'Ball must highlight (.is-active) during touch/drag');
      sb.doc.dispatchEvent({ type: 'touchmove', touches: [{ clientX: 60, clientY: 360 }], cancelable: true, stopPropagation() {}, preventDefault() {} });
      sb.doc.dispatchEvent({ type: 'touchend', changedTouches: [{ clientX: 60, clientY: 360 }], stopPropagation() {}, preventDefault() {} });
      assert.equal(ball.classList.contains('is-active'), false, 'Ball must clear .is-active after drag end');
      assert.equal(parseFloat(ball.style.left), 12, 'Ball dragged to left half must auto-snap cleanly to left safe margin');
      assert.ok(parseFloat(ball.style.top) >= 8 && parseFloat(ball.style.top) <= vpCase.innerHeight - 42 - 8, 'Snapped top must remain inside viewport bounds');

      // Unread count highlights ball immediately
      sb.phone.closePhone();
      sb.ctx.chat.push({ is_user: false, is_system: false, mes: '<xbw_msg from="尼娅" to="玩家" time="11:00">港湾风好大！</xbw_msg>' });
      sb.phone.reconcileMainlineMessages();
      sb.phone.updateFloatingBallUi();
      assert.equal(ball.classList.contains('has-unread'), true, 'Ball must brighten (.has-unread) when unread count > 0');

      // Verify CSS rules for 42px ball, 14px+ mobile chat text, 2-row chat header, safe-area padding & 360px layout
      sb.phone.openPhone('home');
      const css = sb.doc.getElementById('xbw-phone-style')?.textContent || '';
      assert.ok(css.includes('.is-compact{width:42px;height:42px;opacity:.62'), 'CSS must style compact ball at 42x42 with gentle idle opacity');
      assert.ok(css.includes('.xbw-p-chat-head{flex-direction:column'), 'Mobile <=440px must stack chat head into readable non-crushed rows');
      assert.ok(css.includes('.xbw-p-bubble{font-size:14.5px'), 'Mobile <=440px chat bubble font-size must be >=14px');
      assert.ok(css.includes('textarea.xbw-p-input{min-height:44px;font-size:15px'), 'Mobile <=440px input must be >=44px tall and >=15px font');
      assert.ok(css.includes('@media (max-width:375px)') && css.includes('.xbw-p-sticker-tray{grid-template-columns:repeat(3'), 'Narrow <=375px CSS must refine 360x800 ergonomics');
      assert.ok(css.includes('overflow-x:hidden'), 'Shell & scroll containers must prevent horizontal overflow');
      assert.equal(sb.phone.isGachaEnabled(), true, 'gachaEnabled guardrail defaults to true in v0.20.0');
      sb.phone.destroy();
    }
  });

  // 50. v0.21.12 Three Pure-Character Pools: 9-Guest Limited Pool + Wish UP (55%) + 3 Dual-Form Showcases + All-Disabled Dormancy
  await check('v0213.threePurePoolsNineGuestsWishUpAndOriginWish', async () => {
    const sb = createPhoneSandbox();
    sb.ctx.chat.push({ is_user: false, is_system: false, name: '系统', mes: '世界展开', variables: [{ stat_data: sb.statData }] });
    // 1. Validate all 12 guest forms (37 pic.91qubaobao.com WebP URLs: 12 avatars, 24 portraits and one extra Frieren visual)
    const guestAssets = sb.phone.GUEST_GACHA_ASSETS;
    const expectedFormKeys = [
      'cartethyia', 'fleurdelys',
      'aemeath', 'aemeath_mecha',
      'yeshunguang', 'yeshunguang_mingxin',
      'yixuan', 'miyabi', 'frieren', 'amber', 'kanzaki', 'mikoto',
    ];
    assert.deepEqual(Object.keys(guestAssets), expectedFormKeys, 'GUEST_GACHA_ASSETS must contain all 12 forms');
    const guestImages = expectedFormKeys.flatMap(k => [guestAssets[k].avatar, ...guestAssets[k].portraits]);
    assert.equal(guestImages.length, 37);
    assert.ok(guestImages.every(u => /^https:\/\/pic\.91qubaobao\.com\/i\/[A-Za-z0-9]+\.webp$/.test(u)), 'all 37 guest WebP URLs must match pic.91qubaobao.com');
    assert.equal(new Set(guestImages).size, 37, 'all 37 guest WebP URLs must be unique');
    assert.equal(guestAssets.frieren.portraits.length, 3);
    assert.deepEqual(expectedFormKeys.filter(k => !guestAssets[k].halfPortrait), ['kanzaki']);
    assert.equal(guestAssets.cartethyia.wbProId, 1365);
    assert.equal(guestAssets.fleurdelys.wbLiteId, 1368);
    assert.equal(guestAssets.aemeath.wbProId, 1369);
    assert.equal(guestAssets.aemeath_mecha.wbLiteId, 1372);
    assert.equal(guestAssets.yeshunguang.wbProId, 1373);
    assert.equal(guestAssets.yeshunguang_mingxin.wbLiteId, 1376);
    assert.equal(guestAssets.mikoto.wbProId, 1387);
    assert.equal(guestAssets.mikoto.wbLiteId, 1388);

    // 2. Default pool resolution across all 7 works + universal switching to alrest_blade
    sb.statData.持有.硬通货.起源碎片 = 100;
    for (const workVer of ['XB2', 'Torna']) {
      sb.statData.世界.大版本 = workVer;
      assert.equal(sb.phone.resolveDefaultPoolMode(), 'alrest_blade', `${workVer} must default to alrest_blade`);
    }
    for (const workVer of ['XB1', 'FC', 'XB3', 'XBX', 'FR']) {
      sb.statData.世界.大版本 = workVer;
      assert.equal(sb.phone.resolveDefaultPoolMode(), 'guest_limited', `${workVer} with guest enabled must default to guest_limited`);
      const cross = sb.phone.rollSingleResonance({ poolMode: 'alrest_blade', rng: () => 0.01 });
      assert.equal(cross.ok, true);
      assert.ok(cross.result.isRare && /^XB2-BLADE-/.test(cross.result.id), `${workVer} must allow switching directly to alrest_blade`);
    }
    // Legacy 'work_native' smoothly migrates via normalizePoolMode to active work's default pool
    sb.statData.世界.大版本 = 'XB2';
    assert.equal(sb.phone.normalizePoolMode('work_native'), 'alrest_blade');
    sb.statData.世界.大版本 = 'XB3';
    assert.equal(sb.phone.normalizePoolMode('work_native'), 'guest_limited');

    // 3. Pool 1: 异域来客 UP — 9-guest avatar switcher strip + dual-form showcase + 1-click wish UP
    sb.statData.世界.大版本 = 'XB2';
    sb.statData.持有.硬通货.起源碎片 = 120;
    sb.phone.syncInventoryFromMvu();
    sb.phone.openPhone('gacha');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    const guestTabBtn = overlay.querySelector('[data-pool-mode="guest_limited"]');
    assert.ok(guestTabBtn, 'Gacha UI must render 3 pool tabs including guest_limited');
    guestTabBtn.click();
    assert.ok(overlay.querySelector('.xbw-p-guest-showcase'), 'guest_limited pool must render showcase banner');
    const chips = overlay.querySelectorAll('[data-guest-preview-id]');
    const previewChip = id => overlay.querySelector('[data-guest-preview-id="' + id + '"]');
    const chipAvatar = id => previewChip(id).querySelector('img')?.src;
    const rolesBeforePreview = JSON.stringify(sb.statData.角色状态);
    for (const [id, base, alt] of [
      ['GUEST-CHAR-CARTETHYIA-001', 'cartethyia', 'fleurdelys'],
      ['GUEST-CHAR-AEMEATH-001', 'aemeath', 'aemeath_mecha'],
      ['GUEST-CHAR-YESHUNGUANG-001', 'yeshunguang', 'yeshunguang_mingxin'],
    ]) {
      previewChip(id).click();
      for (const form of [base, alt, base, alt]) {
        overlay.querySelector('[data-form-preview="' + form + '"]').click();
        assert.equal(chipAvatar(id), guestAssets[form].avatar, form + ' preview chip matches selected form');
        assert.equal(overlay.querySelector('.xbw-p-guest-portrait img').src, guestAssets[form].portraits[0]);
      }
      previewChip('GUEST-CHAR-FRIEREN-001').click();
      assert.equal(chipAvatar(id), guestAssets[base].avatar, 'leaving a guest resets its chip');
      assert.equal(chipAvatar('GUEST-CHAR-FRIEREN-001'), guestAssets.frieren.avatar);
    }
    assert.equal(JSON.stringify(sb.statData.角色状态), rolesBeforePreview, 'preview never changes deployed forms');
    assert.equal(chips.length, 9, 'guest avatar strip must render all 9 guests');
    assert.equal(overlay.textContent.includes(String.fromCodePoint(0x1FA99)), false, 'Pool UI must not contain unsupported coin emoji');
    assert.ok(overlay.textContent.includes('◆ 信用点'), 'Credit pill uses clear ◆ glyph');

    // Switch preview to Aemeath & toggle mecha form, verify native element/weapon & label preserved even after Console merge
    sb.win.__XBW_GUEST_REGISTRY__ = {
      'GUEST-CHAR-AEMEATH-001': { id: 'GUEST-CHAR-AEMEATH-001', name: '爱弥斯', forms: { aemeath: { formId: 'aemeath', displayName: '爱弥斯' } } },
      'GUEST-CHAR-YESHUNGUANG-001': { id: 'GUEST-CHAR-YESHUNGUANG-001', name: '叶瞬光', forms: { yeshunguang: { formId: 'yeshunguang', displayName: '叶瞬光' } } },
      'GUEST-CHAR-YIXUAN-001': { id: 'GUEST-CHAR-YIXUAN-001', name: '仪玄', forms: { yixuan: { formId: 'yixuan', displayName: '仪玄' } } },
      'GUEST-CHAR-MIYABI-001': { id: 'GUEST-CHAR-MIYABI-001', name: '星见雅', forms: { miyabi: { formId: 'miyabi', displayName: '星见雅' } } },
      'GUEST-CHAR-MIKOTO-001': { id: 'GUEST-CHAR-MIKOTO-001', name: '御坂美琴', forms: { mikoto: { formId: 'mikoto', displayName: '御坂美琴' } } },
    };
    const mergedReg = sb.phone.getGuestRegistry();
    const byGId = Object.fromEntries(mergedReg.map(x => [x.id, x]));
    assert.equal(byGId['GUEST-CHAR-AEMEATH-001']?.element, '热熔', 'Console merge preserves Aemeath element 热熔');
    assert.equal(byGId['GUEST-CHAR-AEMEATH-001']?.weapon, '迅刀 / 隧者兵装', 'Console merge preserves Aemeath weapon');
    assert.equal(byGId['GUEST-CHAR-MIYABI-001']?.element, '烈霜', 'Console merge preserves Miyabi element 烈霜');
    assert.equal(byGId['GUEST-CHAR-YESHUNGUANG-001']?.element, '凛刃', 'Console merge preserves Ye Shunguang element 凛刃');
    assert.equal(byGId['GUEST-CHAR-YIXUAN-001']?.element, '玄墨', 'Console merge preserves Yixuan element 玄墨');
    assert.equal(byGId['GUEST-CHAR-MIKOTO-001']?.element, '电击', 'Console merge preserves Mikoto element 电击');

    const aemeathChip = overlay.querySelector('[data-guest-preview-id="GUEST-CHAR-AEMEATH-001"]');
    aemeathChip.click();
    assert.ok(overlay.querySelector('.xbw-p-guest-showcase').textContent.includes('热熔 · 迅刀 · T2'), 'Aemeath showcase renders clean 热熔 · weapon label without 属性');
    assert.equal(overlay.querySelector('.xbw-p-guest-showcase').textContent.includes('热熔属性'), false);
    const mechaPill = overlay.querySelector('[data-form-preview="aemeath_mecha"]');
    assert.ok(mechaPill, 'Aemeath showcase must render dual-form switcher pill');
    const normalImg = overlay.querySelector('.xbw-p-guest-portrait img');
    assert.equal(normalImg.src, guestAssets.aemeath.portraits[0]);
    assert.equal(normalImg.dataset.xbwHalf, 'true');
    normalImg.dispatchEvent({ type: 'error', target: normalImg });
    assert.equal(normalImg.src, guestAssets.aemeath.portraits[1]);
    assert.equal(normalImg.dataset.xbwHalf, undefined, 'fallback must clear the half-body framing');
    mechaPill.click();
    assert.equal(overlay.querySelector('.xbw-p-guest-portrait img')?.src, guestAssets.aemeath_mecha.portraits[0]);
    const suitImage = overlay.querySelector('.xbw-p-guest-portrait img');
    assert.equal(suitImage.dataset.xbwHalf, 'true');
    assert.ok(overlay.querySelector('.xbw-p-guest-showcase').textContent.includes('热熔 · 隧者兵装 · T2'));
    assert.ok(overlay.querySelector('.xbw-p-guest-showcase').textContent.includes('青蓝面甲'));
    suitImage.dispatchEvent({ type: 'error', target: suitImage });
    assert.equal(suitImage.src, guestAssets.aemeath_mecha.portraits[1]);
    assert.equal(suitImage.dataset.xbwHalf, 'true');

    const miyabiChip = overlay.querySelector('[data-guest-preview-id="GUEST-CHAR-MIYABI-001"]');
    miyabiChip.click();
    assert.ok(overlay.querySelector('.xbw-p-guest-showcase').textContent.includes('烈霜 · 妖刀「无尾」'), 'Miyabi showcase renders clean 烈霜 · 妖刀「无尾」 label');

    const mikotoChip = overlay.querySelector('[data-guest-preview-id="GUEST-CHAR-MIKOTO-001"]');
    mikotoChip.click();
    assert.ok(overlay.querySelector('.xbw-p-guest-showcase').textContent.includes('未成年保护'), 'Mikoto showcase displays minor protection tag');
    assert.ok(overlay.querySelector('.xbw-p-guest-showcase').textContent.includes('电击 · 硬币 / 超电磁炮'), 'Mikoto showcase renders clean 电击 · weapon label');
    assert.equal(overlay.querySelectorAll('[data-form-preview]').length, 0, 'Single-form guest omits dual-form pills');
    const wishBtn = overlay.querySelector('[data-action="toggle-guest-wish"]');
    assert.ok(wishBtn, 'Must render 1-click wish UP toggle button');
    wishBtn.click();
    assert.ok(overlay.querySelector('[data-action="toggle-guest-wish"].is-active'), 'Wish UP toggle must activate');

    // Roll Pool 1 with wish UP set to Mikoto (deterministic rng hits char + wish 55%)
    const wishSeq = (() => { const a = [0.01, 0.99, 0.1]; let i = 0; return () => a[i++ % a.length]; })();
    const mikotoHit = sb.phone.rollSingleResonance({ poolMode: 'guest_limited', rng: wishSeq });
    assert.equal(mikotoHit.ok, true);
    assert.equal(mikotoHit.result.id, 'GUEST-CHAR-MIKOTO-001', 'Wish UP (55%) pulls GUEST-CHAR-MIKOTO-001');
    assert.equal(mikotoHit.result.safetyTier, 'minor');
    assert.equal(mikotoHit.result.multiForm, false);
    const depMikoto = await sb.phone.deployPullToStoryAndStatusBar(mikotoHit.result, { addAsFriend: true, initialPresence: true });
    assert.equal(sb.statData.角色状态['GUEST-CHAR-MIKOTO-001']?._情欲阶段, '不适用', 'Deployed Mikoto keeps desire stage locked');
    assert.equal(sb.statData.角色状态['GUEST-CHAR-MIKOTO-001']?.情欲度, 0);

    // Next roll cannot pull already-owned Mikoto or disabled guests -> filters disabled cleanly, converts +2000 credits once all enabled owned!
    const sbPartial = createPhoneSandbox();
    sbPartial.statData.持有.硬通货.起源碎片 = 50;
    sbPartial.statData.持有.金钱 = 1000;
    sbPartial.phone.syncInventoryFromMvu();
    sbPartial.ctx.chatMetadata.xbw_opening_guest_v1 = {
      'GUEST-CHAR-AEMEATH-001': { mode: 'starter' },
      'GUEST-CHAR-CARTETHYIA-001': { mode: 'disabled' },
      'GUEST-CHAR-YESHUNGUANG-001': { mode: 'disabled' },
      'GUEST-CHAR-YIXUAN-001': { mode: 'disabled' },
      'GUEST-CHAR-MIYABI-001': { mode: 'disabled' },
      'GUEST-CHAR-FRIEREN-001': { mode: 'disabled' },
      'GUEST-CHAR-AMBER-001': { mode: 'disabled' },
      'GUEST-CHAR-KANZAKI-001': { mode: 'disabled' },
      'GUEST-CHAR-MIKOTO-001': { mode: 'disabled' },
    };
    const guestDup = sbPartial.phone.rollSingleResonance({ poolMode: 'guest_limited', rng: () => 0.01 });
    assert.equal(guestDup.ok, true);
    assert.equal(guestDup.result.isDuplicateConversion, true);
    assert.equal(guestDup.creditReward, 2000);
    await guestDup.mvuPromise;
    assert.equal(sbPartial.statData.持有.金钱, 3000);
    assert.deepEqual(sbPartial.statData.持有.背包, {}, 'Duplicate guest conversion must NOT add items to 持有.背包');
    sbPartial.phone.destroy();

    // 4. All 9 guests 'disabled' -> safe dormancy without shard loss + XB1/XB3 defaults to origin_hero
    const sbDisabled = createPhoneSandbox();
    sbDisabled.ctx.chatMetadata.variables = { stat_data: sbDisabled.statData };
    sbDisabled.ctx.chatMetadata.xbw_opening_guest_v1 = {
      'GUEST-CHAR-CARTETHYIA-001': { mode: 'disabled' },
      'GUEST-CHAR-AEMEATH-001': { mode: 'disabled' },
      'GUEST-CHAR-YESHUNGUANG-001': { mode: 'disabled' },
      'GUEST-CHAR-YIXUAN-001': { mode: 'disabled' },
      'GUEST-CHAR-MIYABI-001': { mode: 'disabled' },
      'GUEST-CHAR-FRIEREN-001': { mode: 'disabled' },
      'GUEST-CHAR-AMBER-001': { mode: 'disabled' },
      'GUEST-CHAR-KANZAKI-001': { mode: 'disabled' },
      'GUEST-CHAR-MIKOTO-001': { mode: 'disabled' },
    };
    sbDisabled.statData.世界.大版本 = 'XB3';
    assert.equal(sbDisabled.phone.resolveDefaultPoolMode(), 'origin_hero', 'When guest is disabled on non-XB2 work, default pool must fall back to origin_hero');
    const shardsBeforeBlocked = sbDisabled.phone.getLiveOriginShards();
    const blockedRes = sbDisabled.phone.rollSingleResonance({ poolMode: 'guest_limited', rng: () => 0.01 });
    assert.equal(blockedRes.ok, false);
    assert.equal(blockedRes.disabled, true);
    assert.equal(sbDisabled.phone.getLiveOriginShards(), shardsBeforeBlocked, 'disabled guest pool must NOT deduct shards');
    sbDisabled.phone.openPhone('gacha');
    sbDisabled.doc.getElementById('xbw-phone-overlay').querySelector('[data-pool-mode="guest_limited"]').click();
    assert.ok(sbDisabled.doc.getElementById('xbw-phone-overlay').querySelector('.xbw-p-guest-disabled-note'), 'disabled guest must render safe dormancy banner');
    sbDisabled.phone.destroy();

    // 5. Pool 3: 时空结缘池 (oriented wish selector + wishHitChance 0.55 + story_foreshadow / ether_dm)
    const sbOrigin = createPhoneSandbox({
      profiles: [
        { id: 'XB1-CHAR-SHULK-001', name: '修尔克', work: 'xb1', roles: ['主角'], combatPower: 'T1 改写因果级' },
        { id: 'XB3-CHAR-NOAH-001', name: '诺亚', work: 'xb3', roles: ['送行者'], combatPower: 'T2 城市毁灭级' },
        { id: 'XB2-CHAR-MINOR-001', name: '锁定位幼年', work: 'xb2', hardDesireLocked: true },
        { id: 'GUEST-CHAR-FLEURDELYS-001', name: '芙露德莉斯', work: 'guest' },
      ],
    });
    sbOrigin.statData.持有.硬通货.起源碎片 = 50;
    sbOrigin.phone.syncInventoryFromMvu();
    const origCands = sbOrigin.phone.getOriginHeroPoolCandidates();
    assert.equal(origCands.allEligible.some(p => p.id === 'XB2-CHAR-MINOR-001' || p.id === 'GUEST-CHAR-FLEURDELYS-001'), false, 'origin_hero must exclude hardDesireLocked & secondary guest form');
    sbOrigin.phone.openPhone('gacha');
    const origOv = sbOrigin.doc.getElementById('xbw-phone-overlay');
    origOv.querySelector('[data-pool-mode="origin_hero"]').click();
    const wishSelect = origOv.querySelector('[data-action="origin-wish-select"]');
    assert.ok(wishSelect, 'origin_hero UI must render <select data-action="origin-wish-select">');

    // rng sequence: 0.05 (<0.12 char hit), 0.90 (random non-wished fallback), 0.40 (<0.55 wishHitChance hits wished Shulk!)
    const seqRng = (() => { const a = [0.05, 0.9, 0.4]; let i = 0; return () => a[i++ % a.length]; })();
    const heroHit = sbOrigin.phone.rollSingleResonance({ poolMode: 'origin_hero', wishRoleId: 'XB1-CHAR-SHULK-001', rng: seqRng });
    assert.equal(heroHit.ok, true);
    assert.equal(heroHit.result.id, 'XB1-CHAR-SHULK-001', 'wishHitChance 0.55 must resolve wished character on rng < 0.55');
    assert.equal(heroHit.result.isBondToken, true);
    const depDm = await sbOrigin.phone.deployPullToStoryAndStatusBar(heroHit.result, { addAsFriend: true, deployMethod: 'ether_dm' });
    assert.equal(depDm.ok, true);
    assert.equal(depDm.deployMethod, 'ether_dm');
    assert.equal(sbOrigin.statData.角色状态[heroHit.result.id].当前在场, false);
    assert.ok(sbOrigin.phone.getState().chats[heroHit.result.id]?.messages?.length >= 1, 'ether_dm mode must initialize greeting DM');
    sbOrigin.phone.destroy();
    sb.phone.destroy();
  });

  // 51. v0.20.3 Clean Origin-Shard Economy: Bounty & Milestones Grant ONLY 起源碎片 (Zero Crystals/Boosters/Chips/Desserts)
  await check('v0203.bountyAndMilestoneOriginShardOnlyEconomy', async () => {
    const sb = createPhoneSandbox();
    sb.ctx.chatMetadata.variables = { stat_data: sb.statData };
    sb.statData.持有.金钱 = 2000;
    sb.statData.持有.硬通货.起源碎片 = 15;

    // 1. Bounty completion awards ONLY gold, quest rewardItems, and 起源碎片 (zero core crystals in bag)
    sb.phone.ensureBountiesForActiveWork();
    const pool = sb.phone.getState().bounties.pool;
    const bTarget = pool.find(b => b.id === 'bty_xb2_cloud_salvage') || pool[0];
    await sb.phone.acceptBounty(bTarget.id);
    const shardsBeforeBounty = sb.phone.getLiveOriginShards();
    const expectedBonus = sb.phone.computeBountyGachaBonus(bTarget);
    assert.equal(expectedBonus.crystalItem, undefined, 'computeBountyGachaBonus must NOT include crystalItem');
    assert.ok(expectedBonus.shards >= 2);
    const comp = await sb.phone.completeBounty(bTarget.id);
    assert.equal(comp.ok, true);
    assert.equal(comp.gachaBonus.shards, expectedBonus.shards);
    await new Promise(r => setTimeout(r, 15));
    assert.equal(sb.phone.getLiveOriginShards(), shardsBeforeBounty + comp.gachaBonus.shards);
    for (const bagName of Object.keys(sb.statData.持有.背包 || {})) {
      assert.equal(/水晶|增幅器|晶片|泡芙/.test(bagName), false, `Bounty bag must NOT receive gacha material: ${bagName}`);
    }

    // 2. Chapter advance & affection 40/75/90 auto-credit ONLY 起源碎片 idempotently
    sb.statData.世界.章节号 = 2;
    sb.statData.角色状态['XB2-CHAR-NIA-001'] = { 显示名: '尼娅', 好感度: 92, 已知信息: { 属性: '水' } };
    const beforeMsShards = sb.phone.getLiveOriginShards();
    const bagKeysBeforeMs = Object.keys(sb.statData.持有.背包 || {}).length;
    sb.emitEvent('message_received');
    await new Promise(r => setTimeout(r, 15));
    const afterMsShards = sb.phone.getLiveOriginShards();
    // Chapter 2 (+10) + aff 40 (+6) + aff 75 (+10) + aff 90 (+15) = +41 shards
    assert.equal(afterMsShards, beforeMsShards + 41, 'chapter 2 & aff 40/75/90 must auto-credit exact shard milestones');
    assert.equal(Object.keys(sb.statData.持有.背包 || {}).length, bagKeysBeforeMs, 'Milestones must NEVER write crystals/boosters into 持有.背包');
    sb.emitEvent('message_swiped');
    sb.emitEvent('message_received');
    assert.equal(sb.phone.getLiveOriginShards(), afterMsShards, 're-scanning after swipe must NEVER double pay milestones');
    sb.phone.destroy();
  });

  // 52. v0.20.3 Binary Pity & Math: 20-Pull Hard Pity Guarantee, Reset & Atomic 10-Pull Ledger Settlement
  await check('v0231.oddsSettingsAtomicSaveResetAndPerChatPersistence', () => {
    const sb = createPhoneSandbox({ initialPhoneMeta: { gacha: { pityCount: 28, totalPulls: 74 } } });
    const p = sb.phone;
    p.openPhone('settings');
    const root = sb.doc.getElementById('xbw-phone-overlay');
    root.querySelector('.xbw-p-settings-tab[data-section="odds"]').click();
    const field = key => root.querySelector('[data-odds="' + key + '"]');
    const save = () => root.querySelector('[aria-label="保存概率"]').click();
    assert.equal(root.querySelectorAll('[data-odds]').length, 29);
    assert.equal(field('guest_limited_wish').value, '55');
    field('guest_limited').value = '42.37';
    for (const bad of ['', '-1', '1.001', '101', 'NaN']) {
      field('alrest_blade').value = bad;
      save();
      assert.equal(field('alrest_blade').getAttribute('aria-invalid'), 'true');
      assert.equal(p.getGachaOdds().guest_limited, 12, 'bad input must not partially save');
    }
    field('alrest_blade').value = '0';
    field('hardPity').value = '12';
    field('XB2-BLADE-KOSMOS-001').value = '0';
    save();
    assert.equal(root.querySelector('.xbw-p-odds details').open, true);
    field('XB2-BLADE-KOSMOS-001').value = '600';
    save();
    const odds = p.getGachaOdds();
    assert.equal(odds.guest_limited, 42.37);
    assert.equal(odds.alrest_blade, 0);
    assert.equal(odds['XB2-BLADE-KOSMOS-001'], 600);
    assert.equal(odds.hardPity, 12);
    const copy = createPhoneSandbox({ initialPhoneMeta: sb.ctx.chatMetadata.xbw_phone_state });
    assert.equal(copy.phone.getGachaOdds().guest_limited, 42.37);
    assert.equal(copy.phone.getState().gacha.pityCount, 28);
    assert.equal(copy.phone.setGachaOdds({ hardPity: 40 }).ok, true);
    copy.phone.openPhone('gacha');
    assert.equal(copy.phone.getState().gacha.pityCount, 28);
    const fresh = createPhoneSandbox();
    assert.equal(fresh.phone.getGachaOdds().guest_limited, 12);
    root.querySelector('[aria-label="恢复默认"]').click();
    assert.equal(p.getGachaOdds().guest_limited, 42.37);
    save();
    assert.equal(JSON.stringify(p.getGachaOdds()), JSON.stringify(fresh.phone.getGachaOdds()));
    assert.equal(p.getState().gacha.totalPulls, 74);
    assert.equal(p.getState().gacha.pityCount, 28);
    for (const s of [sb, copy, fresh]) s.phone.destroy();
  });

  await check('v0231.oddsApiGuardAndDamagedSaveRecovery', () => {
    const p = createPhoneSandbox({ initialPhoneMeta: { gacha: { odds: {
      guest_limited: -2, origin_hero: 0, alrest_blade: '100', hardPity: 1.1, bogus: 9,
    } } } }).phone;
    const odds = p.getGachaOdds();
    assert.equal(odds.guest_limited, 12);
    assert.equal(odds.origin_hero, 0);
    assert.equal(odds.alrest_blade, 12);
    assert.equal(odds.hardPity, 20);
    assert.equal(odds.bogus, undefined);
    odds.origin_hero = 33;
    for (const change of [{ hardPity: 0 }, { hardPity: 1000 }, { hardPity: 1.1 }, { guest_limited_wish: Infinity },
      { origin_hero_wish: -2 }, { bladeBonusPct: -1 }, { totalPulls: 0 }, { constructor: 2 }, { guest_limited: null }]) {
      assert.equal(p.setGachaOdds({ origin_hero: 55, ...change }).ok, false);
      assert.equal(p.getGachaOdds().origin_hero, 0);
    }
    const result = p.setGachaOdds({ hardPity: 999, guest_limited: 0.01 });
    result.odds.hardPity = 1;
    assert.equal(p.getGachaOdds().hardPity, 999);
    assert.equal(p.resetGachaOdds().odds.hardPity, 20);
    p.destroy();
  });

  await check('v0231.independentPoolsDirectWishAndWeightedBlade', () => {
    const sb = createPhoneSandbox({ profiles: [
      { id: 'XB1-CHAR-SHULK-001', name: '修尔克', work: 'xb1' },
      { id: 'XB3-CHAR-NOAH-001', name: '诺亚', work: 'xb3' },
    ] });
    const p = sb.phone;
    const top = 'XB2-BLADE-KOSMOS-001';
    const pull = (poolMode, wishRoleId, roll) => p.rollSingleResonance({
      poolMode, wishRoleId, rng: () => roll, skipShardCharge: true, skipCreditReward: true,
    }).result;
    assert.equal(p.setGachaOdds({ guest_limited: 100, origin_hero: 0, alrest_blade: 100,
      guest_limited_wish: 100, origin_hero_wish: 0, [top]: 9999, bladeBonusPct: 0 }).ok, true);
    assert.equal(pull('origin_hero', '', 0).isCreditReward, true);
    assert.equal(pull('guest_limited', 'GUEST-CHAR-MIKOTO-001', 0.9999).id, 'GUEST-CHAR-MIKOTO-001');
    assert.equal(pull('alrest_blade', '', 0.75).id, top);
    assert.notEqual(pull('alrest_blade', '', 0).id, top);
    const candidates = p.getOriginHeroPoolCandidates().available;
    assert.ok(candidates.length >= 2);
    p.setGachaOdds({ origin_hero: 100 });
    assert.equal(pull('origin_hero', candidates[0].id, 0.999).id, candidates.at(-1).id);
    p.setGachaOdds({ origin_hero_wish: 100 });
    assert.equal(pull('origin_hero', candidates[0].id, 0.999).id, candidates[0].id);
    p.destroy();
  });

  await check('v0231.customPityCrossPoolBatchAndWallet', async () => {
    const sb = createPhoneSandbox({ initialPhoneMeta: { gacha: { pityCount: 14 } } });
    const p = sb.phone;
    sb.ctx.chatMetadata.variables = { stat_data: sb.statData };
    sb.statData.持有.硬通货.起源碎片 = 50;
    p.syncInventoryFromMvu();
    p.setGachaOdds({ guest_limited: 0, alrest_blade: 0, hardPity: 3 });
    const hit = p.rollSingleResonance({ poolMode: 'guest_limited', rng: () => 0.99 });
    await hit.mvuPromise;
    assert.equal(hit.pityTriggered, true);
    const money = sb.statData.持有.金钱;
    const batch = p.rollResonanceBatch({ count: 10, poolMode: 'alrest_blade', rng: () => 0 });
    await batch.mvuPromise;
    assert.equal(batch.hardPity, 3);
    assert.equal(batch.newCharCount, 3);
    assert.equal(batch.pityCount, 1);
    assert.equal(sb.statData.持有.硬通货.起源碎片, 39);
    assert.equal(sb.statData.持有.金钱, money + 7 * 200);
    p.openPhone('gacha');
    const root = sb.doc.getElementById('xbw-phone-overlay');
    root.querySelector('[data-subtab="history"]').click();
    assert.ok(root.textContent.includes('3 抽硬保底'));
    root.querySelector('[aria-label="调整抽卡概率"]').click();
    assert.equal(root.querySelector('.xbw-p-settings-tab[data-section="odds"]').getAttribute('aria-pressed'), 'true');
    p.destroy();
  });

  await check('v0203.hardPity20GuaranteeResetAndAtomicTenPullLedger', async () => {
    const sb = createPhoneSandbox();
    sb.ctx.chatMetadata.variables = { stat_data: sb.statData };
    sb.statData.持有.硬通货.起源碎片 = 100;
    sb.phone.syncInventoryFromMvu();

    // 1. 19 sequential misses raise pityCount to 19 and accumulate 19*200 = +3800 credits
    const money0 = sb.statData.持有.金钱;
    for (let i = 0; i < 19; i += 1) {
      const r = sb.phone.rollSingleResonance({ poolMode: 'alrest_blade', rng: () => 0.99 });
      assert.equal(r.ok, true);
      assert.equal(r.result.isCreditReward, true);
      assert.equal(r.creditReward, 200);
      assert.equal(r.pityCount, i + 1);
      await r.mvuPromise;
    }
    assert.equal(sb.phone.getState().gacha.pityCount, 19);
    assert.equal(sb.statData.持有.金钱, money0 + 3800);
    assert.deepEqual(sb.statData.持有.背包, {}, '19 misses must NEVER write any items into 持有.背包');

    // 2. Pull #20 MUST hit an unowned character even with worst-case rng=0.99, reset pityCount to 0, and give 0 fail credits
    const pity20Hit = sb.phone.rollSingleResonance({ poolMode: 'alrest_blade', rng: () => 0.99 });
    assert.equal(pity20Hit.ok, true);
    assert.equal(pity20Hit.pityTriggered, true, '20th pull must trigger hardPity=20 guarantee');
    assert.equal(pity20Hit.result.isRare, true);
    assert.equal(pity20Hit.creditReward, 0);
    assert.equal(sb.phone.getState().gacha.pityCount, 0, 'Character hit on #20 must reset pityCount to 0');

    // 3. 10-pull starting at pityCount=15 with rng=0.99: pulls 1..4 miss (+4 pity -> 19), pull 5 hits #20 hard pity (resets to 0), pulls 6..10 miss (5 pity)
    // Total 9 misses -> 9 * 200 = 1800 credits in ONE single atomic ledger line!
    sb.ctx.chatMetadata.xbw_phone_state.gacha.pityCount = 15;
    sb.phone.openPhone('gacha');
    sb.statData.持有._收支账本 = [];
    const moneyBeforeBatch = sb.statData.持有.金钱;
    const ledgerBeforeBatch = 0;
    const batch = sb.phone.rollResonanceBatch({ count: 10, poolMode: 'alrest_blade', rng: () => 0.99 });
    assert.equal(batch.ok, true);
    assert.equal(batch.shardCost, 10);
    assert.equal(batch.newCharCount, 1);
    assert.equal(batch.missCount, 9);
    assert.equal(batch.totalCreditReward, 1800);
    assert.equal(batch.results[4].pityTriggered, true);
    assert.equal(batch.results[4].result.isRare, true);
    assert.equal(batch.pityCount, 5);
    await batch.mvuPromise;
    assert.equal(sb.statData.持有.金钱, moneyBeforeBatch + 1800);
    const addedBatchLedger = (sb.statData.持有._收支账本 || []).slice(ledgerBeforeBatch);
    assert.equal(addedBatchLedger.length, 2, 'Batch 10-pull must emit 1 shard deduction + 1 summarized credit line');
    assert.equal(addedBatchLedger.filter(x => x.includes('信用点')).length, 1);
    sb.phone.destroy();
  });

  // 53. v0.20.3 Standby-First / Max-3 Presence Dispatch & 0008 5th-Person Awakening Queue Zero-Loss
  await check('v0200.cultivationMax3PresenceAnd0008FifthPersonQueue', async () => {
    const sync0008Src = fs.readFileSync(path.join(ROOT, 'src', 'worldbook', 'system', '0008_小手机与抽卡同步.md'), 'utf8');
    const sb = createPhoneSandbox();
    sb.ctx.chatMetadata.variables = { stat_data: sb.statData };
    const blades = sb.phone.getRareBladePool();

    // 1. Deploy 6 characters -> all default to 据点待命 (当前在场: false), leaving 0 status-bar bloat!
    for (let i = 0; i < 6; i += 1) {
      const b = blades[i];
      sb.phone.getState().gacha.ownedRareIds.push(b.id);
      const dep = await sb.phone.deployPullToStoryAndStatusBar({ ...b, isRare: true });
      assert.equal(dep.ok, true);
      assert.equal(sb.statData.角色状态[b.id].当前在场, false, 'deployed pull must default to 据点待命 (当前在场: false)');
    }
    assert.equal(sb.phone.getSummonedCompanionCount(), 0);

    // 2. Summoned presence dispatch allows max 3 in-scene companions, rejects 4th until one returns to 据点待命
    for (let i = 0; i < 3; i += 1) {
      const pRes = await sb.phone.setCompanionPresence(blades[i].id, true, 3);
      assert.equal(pRes.ok, true);
      assert.equal(sb.statData.角色状态[blades[i].id].当前在场, true);
    }
    assert.equal(sb.phone.getSummonedCompanionCount(), 3);
    const p4Blocked = await sb.phone.setCompanionPresence(blades[3].id, true, 3);
    assert.equal(p4Blocked.ok, false);
    assert.equal(p4Blocked.limitReached, true, 'must reject 4th summoned companion when 3 are already in scene');
    const prevMode = sb.statData.世界.模式;
    sb.statData.世界.模式 = '自由模式';
    assert.ok((await sb.phone.setCompanionPresence(blades[3].id, true, 3)).ok);
    assert.equal(sb.phone.getSummonedCompanionCount(), 4);
    assert.ok((await sb.phone.setCompanionPresence(blades[3].id, false, 3)).ok);
    sb.statData.世界.模式 = prevMode;
    const stand1 = await sb.phone.setCompanionPresence(blades[0].id, false, 3);
    assert.equal(stand1.ok, true);
    const p4Allowed = await sb.phone.setCompanionPresence(blades[3].id, true, 3);
    assert.equal(p4Allowed.ok, true);
    assert.equal(sb.phone.getSummonedCompanionCount(), 3);

    // 3. 0008 5th-person awakening queue zero-loss across 2 turns (6 queued: turn 1 consumes 1..4, keeps 5..6!)
    assert.equal(sb.phone.getState().pendingAwakenings.length, 6);
    sb.ctx.chat.push(
      { is_user: true, is_system: false, name: '雷克斯', mes: '大家准备好了吗？' },
      { is_user: false, is_system: false, name: '叙述者', mes: '光芒亮起。' },
    );
    sb.emitEvent('message_received'); // Floor 1
    const afterFloor1 = sb.phone.getState().pendingAwakenings;
    assert.equal(afterFloor1.filter(a => typeof a.injectedAtFloor === 'number').length, 4, 'only the first 4 (0008 slice(0,4)) may be stamped');
    assert.equal(afterFloor1.slice(4).every(a => a.injectedAtFloor === undefined), true, '5th & 6th awakenings MUST stay unstamped');
    const ejsTurn1 = renderLocalEjs(sync0008Src, sb.statData, sb.ctx);
    assert.ok(ejsTurn1.includes(blades[0].id) && ejsTurn1.includes(blades[3].id));
    assert.equal(ejsTurn1.includes(blades[4].id), false, 'Turn 1 0008 only injects 1..4');
    assert.equal(ejsTurn1.includes(blades[4].name), false, 'Turn 1 0008 must not leak 5th character name');
    assert.equal(ejsTurn1.includes(blades[5].id), false, 'Turn 1 0008 must not leak 6th character id');
    assert.equal(ejsTurn1.includes(blades[5].name), false, 'Turn 1 0008 must not leak 6th character name');

    // Advance to Turn 2 send -> commits 1..4, preserves 5 & 6!
    sb.ctx.chat.push({ is_user: true, is_system: false, name: '雷克斯', mes: '继续唤醒剩下的伙伴！' });
    sb.emitEvent('message_sent');
    const remainingTurn2 = sb.phone.getState().pendingAwakenings;
    assert.equal(remainingTurn2.length, 2, '5th & 6th awakenings MUST survive turn 1 settlement');
    assert.deepEqual(remainingTurn2.map(a => a.id), [blades[4].id, blades[5].id]);
    const ejsTurn2 = renderLocalEjs(sync0008Src, sb.statData, sb.ctx);
    assert.ok(ejsTurn2.includes(blades[4].id) && ejsTurn2.includes(blades[5].id), 'Turn 2 0008 must now inject 5th & 6th');

    // Turn 2 AI reply stamps 5..6, Turn 3 send retires cleanly -> 0 left
    sb.ctx.chat.push({ is_user: false, is_system: false, name: '叙述者', mes: '剩下的两位也苏醒了。' });
    sb.emitEvent('message_received');
    sb.ctx.chat.push({ is_user: true, is_system: false, name: '雷克斯', mes: '太好了！' });
    sb.emitEvent('message_sent');
    assert.equal(sb.phone.getState().pendingAwakenings.length, 0, 'all 6 awakenings settled across 2 turns with ZERO loss');
    sb.phone.destroy();
  });

  await check('v02111.crossingProfilesShareFactsAndHaveDistinctVoices', () => {
    const phrases = new Set();
    for (const work of ['xb1', 'xb2', 'xb3', 'xbx', 'fc', 'fr', 'torna', 'guest']) {
      const dir = path.join(ROOT, 'src/worldbook', work);
      const pros = fs.readdirSync(path.join(dir, 'char-pro'));
      for (const lite of fs.readdirSync(path.join(dir, 'char-lite')).filter(x => x.endsWith('.md'))) {
        const pro = pros.find(x => x.slice(5) === lite.slice(5));
        const a = fs.readFileSync(path.join(dir, 'char-pro', pro), 'utf8');
        const b = fs.readFileSync(path.join(dir, 'char-lite', lite), 'utf8');
        for (const key of ['异乡反应', '初联短讯']) {
          const read = s => s.split(/\r?\n/).map(line => line.trim()).filter(line => line.startsWith(key + ': '));
          const [phrase] = read(b);
          assert.ok(phrase && !phrases.has(phrase), lite);
          phrases.add(phrase);
          assert.deepEqual(read(a), [phrase], pro);
        }
      }
    }
    assert.equal(phrases.size, 244);
    const world = fs.readFileSync(path.join(ROOT, 'src/worldbook/system/0011_世界观与角色行为规则.md'), 'utf8');
    for (const [id, at] of Object.entries({xb1:'巨神',xb2:'云海',xb3:'命火',fc:'巨神肩',torna:'伊拉',fr:'旧都市',xbx:'米拉'})) {
      assert.ok(renderLocalEjs(world, { 世界:{作品ID:id} }).split('本地视角可取一处。')[1].split('\n')[0].includes(at), id);
    }
  });

  await check('v0230.freeModeWorldbookAndCrowd', async () => {
    const read = file => fs.readFileSync(path.join(ROOT,'src/worldbook/system',file),'utf8');
    const state = {
      世界:{作品ID:'xb2', 模式:'自由模式', 地点:{显示名:'古尔莫特-古拉领-托里戈斯-旅店'}},
      控制:{自由模式:true, 散落地点:{'FR-CHAR-SHULK-001':'古尔莫特-古拉领-托里戈斯'}, 详细角色上限:2},
      角色状态:Object.fromEntries(Array.from({length:40},(_,i)=>['旁观者'+i, {显示名:'甲'+i,当前在场:true,心里话:'不重复的想法'+i,好感度:i}])),
    };
    const rules = read('0011_世界观与角色行为规则.md');
    assert.match(renderLocalEjs(rules,state), /FR-CHAR-SHULK-001/);
    assert.doesNotMatch(renderLocalEjs(rules,{ 世界:{作品ID:'xb2'} }), /时空隧道/);
    assert.match(renderLocalEjs(read('0003_核心主持规则.md'),state), /不重演章节任务/);
    assert.match(renderLocalEjs(read('0002_变量更新规则.md'),state), /禁止补写章节锚点/);
    state.角色状态.旁观者39.已知信息 = { 约定:'港口的约定' };
    const projected = renderLocalEjs(read('0001_当前变量列表.md'),state);
    assert.match(projected,/港口的约定/);
    assert.match(projected,/旁观者39/);
    assert.doesNotMatch(projected,/不重复的想法39/);
    assert.ok(state.角色状态.旁观者39.心里话);
  });

  await check('v02112.aemeathReturnsWithHerShell', async () => {
    const id = 'GUEST-CHAR-AEMEATH-001', time = '《春风祝颂你的旅途》结束后';
    const dir = path.join(ROOT, 'src/worldbook/guest');
    const load = n => {
      const d = path.join(dir, n % 2 ? 'char-pro' : 'char-lite');
      return fs.readFileSync(path.join(d, fs.readdirSync(d).find(f => f.startsWith(n + '_'))), 'utf8');
    };
    for (const n of [1369,1370,1371,1372]) {
      const body = load(n);
      assert.ok(body.includes(time) && body.includes('原来的肉身没有复活') && body.includes('躯壳随她一同抵达'));
      assert.ok(body.includes('漂泊者是她的家人') && body.includes('毕业后再去索拉里斯'));
      assert.doesNotMatch(body, /以太重新凝出|能碰到东西后|找回稳定的数据共鸣支点/);
    }
    for (const [form,n] of [['aemeath',1370],['aemeath_mecha',1372]]) {
      const sb = createPhoneSandbox({ initialStatData:{ 世界:{作品ID:'xb2'} } });
      const result = await sb.phone.deployPullToStoryAndStatusBar(
        {id,name:'爱弥斯',isGuest:true,activeFormId:form}, {deployMethod:'ether_dm'});
      assert.equal(result.ok,true);
      const role = sb.statData.角色状态[id];
      assert.equal(role.已知信息.来源时点,time);
      assert.equal(role.当前在场,false);
      assert.equal(role.已知信息.接触进展,'远端初联');
      assert.equal(role.已知信息.降临方式,undefined);
      const line = load(n).match(/^初联短讯: (.+)$/m)[1].trim();
      assert.equal(sb.phone.getState().chats[id].messages[0].text,line);
      sb.phone.destroy();
    }
  });

  await check('v02111.routeBeforeSourceAndPhysicalPresence', async () => {
    const guest = 'GUEST-CHAR-FRIEREN-001', hero = 'XB1-CHAR-SHULK-001';
    for (const [id, method, label] of [
      [guest,'standard','据点待命'], [guest,'ether_dm','私信初识'], [guest,'story_foreshadow','旅途伏笔'],
      [hero,'story_foreshadow','旅途伏笔'], [hero,'ether_dm','私信初识'],
    ]) {
      const sb = createPhoneSandbox({ initialStatData:{ 世界:{作品ID:'xb2'} } });
      const name = id === guest ? '芙莉莲' : '修尔克';
      const pull = { id, name, isGuest:id === guest, isBondToken:id === hero };
      if (id === hero && method === 'ether_dm') sb.phone.addContact(id, {name});
      const deploy = () => sb.phone.deployPullToStoryAndStatusBar(pull, {deployMethod:method, initialPresence:method !== 'standard'});
      assert.ok((await deploy()).ok);
      const record = sb.statData.角色状态[id];
      assert.equal(record.当前在场, false);
      assert.equal(!!record.即时状态.据点待命, method === 'standard');
      assert.doesNotMatch(record.当前目标 + record.当前态度, /等对方回信|沿自己的路线继续行程|等候下一步消息/);
      const lines = () => renderLocalEjs(sync0008Src, sb.statData, sb.ctx);
      assert.ok(lines().includes('[' + label + '] ' + name));
      assert.doesNotMatch(lines(), /\[(时空裂缝偶遇|核心水晶破茧)\]/);
      const contact = () => sb.phone.getState().chats[id]?.messages || [];
      assert.equal(contact().length, method === 'ether_dm' ? 1 : 0);
      if (id === guest && method === 'ether_dm') assert.match(lines(), /紫头发/);
      record.已知信息.故乡牵挂 = '找回同行者';
      record.已知信息.适应阶段 = '摸索';
      record.已知信息.机密示例 = '不该显示';
      record.已知信息.降临补充 = '封印解除后，和同伴失联';
      assert.equal(sb.phone.canCharacterSendProactiveSms(id, sb.statData), method !== 'story_foreshadow');
      if (method === 'story_foreshadow') assert.equal(sb.phone.canCharacterUseForum(id, sb.statData).allowed, false);
      record.即时状态.失联 = true;
      assert.equal(sb.phone.canCharacterSendProactiveSms(id, sb.statData), false);
      delete record.即时状态.失联;
      const vars = renderLocalEjs(fs.readFileSync(path.join(ROOT,'src/worldbook/system/0001_当前变量列表.md'),'utf8'),sb.statData,sb.ctx);
      assert.ok(vars.includes('找回同行者') && !vars.includes('不该显示'));
      record.当前在场 = true;
      delete record.即时状态.据点待命;
      assert.match(lines(), /\[现场会合\]/);
      await deploy();
      assert.equal(sb.statData.角色状态[id].当前在场, true);
      assert.equal(sb.statData.角色状态[id].已知信息.适应阶段, '摸索');
      assert.equal(sb.phone.getState().pendingAwakenings.length, 1);
      assert.equal(contact().length, method === 'ether_dm' ? 1 : 0);
      sb.phone.destroy();
    }
  });

  await check('v02111.retryAndChooseFromCodex', async () => {
    const id = 'GUEST-CHAR-FRIEREN-001';
    const sb = createPhoneSandbox({ initialPhoneMeta:{ gacha:{ ownedGuestIds:[id] } } });
    const bridge = sb.win.__XBW_CONSOLE__;
    bridge.getMvuSnapshot = () => ({ data: { stat_data: sb.statData } });
    const commit = bridge.commitMvuChanges;
    bridge.commitMvuChanges = async () => { throw Error('暂不可写'); };
    const result = await sb.phone.deployPullToStoryAndStatusBar({ id, isGuest:true }, { deployMethod:'ether_dm' });
    assert.equal(result.ok, false);
    assert.equal(sb.phone.getState().pendingAwakenings.length, 0);
    assert.ok(!sb.phone.getState().contacts[id]);
    assert.ok(!sb.phone.getState().deployedBladeProfiles[id]);
    bridge.commitMvuChanges = commit;
    sb.phone.openPhone('gacha');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    overlay.querySelector('[data-subtab="codex"]').click();
    const button = text => overlay.querySelectorAll('button').find(b => b.textContent === text);
    assert.ok(button('先发以太私信') && button('加入据点待命') && button('留下旅途伏笔'));
    button('留下旅途伏笔').click();
    await new Promise(resolve => setTimeout(resolve, 20));
    assert.equal(sb.statData.角色状态[id].已知信息.接触进展, '旅途伏笔');
    assert.match(overlay.textContent, /旅途伏笔 · 尚未见面/);
    assert.ok(!sb.phone.getState().contacts[id]);
    sb.statData.角色状态[id].当前目标 = '和同行者重聚';
    assert.equal((await sb.phone.setCompanionPresence(id,true)).ok,true);
    assert.equal(sb.statData.角色状态[id].已知信息.接触进展,'已会合');
    assert.equal(sb.statData.角色状态[id].当前目标,'和同行者重聚');
    assert.equal((await sb.phone.setCompanionPresence(id,false)).ok,true);
    assert.doesNotMatch(renderLocalEjs(sync0008Src,sb.statData,sb.ctx), /\[旅途伏笔\] 芙莉莲/);
    sb.phone.destroy();
  });

  await check('v02111.legacyGuestAndNativeIntroFallback', () => {
    const render = opts => renderLocalEjs(sync0008Src, {}, { chat:[],chatMetadata:{xbw_phone_state:{ pendingAwakenings:[
      {id:'GUEST-CHAR-AMBER-001',name:'安柏',sourceLabel:'异域双形态同调',inScene:false,...opts}
    ]}} });
    assert.match(render({deployMethod:'ether_dm'}), /\[私信初识\] 安柏/);
    assert.match(render({deployMethod:'story_foreshadow'}), /\[旅途伏笔\] 安柏/);
    assert.match(render({}), /\[据点待命\] 安柏/);
    assert.match(render({id:'XB1-CHAR-REYN-001',name:'莱茵',sourceLabel:'时空结缘·旅途自然偶遇伏笔'}), /\[旅途伏笔\] 莱茵/);
  });

  await check('v02110.fleurdelysRefreshKeepsBaseAndManualAvatars', () => {
    const id = 'GUEST-CHAR-CARTETHYIA-001';
    const previous = 'https://pic.91qubaobao.com/i/1JeF5UgOW4zU.webp';
    const base = 'https://pic.91qubaobao.com/i/uRLJdLRsSlwK.webp';
    for (const [form, url, edited] of [
      ['fleurdelys', previous, false],
      ['fleurdelys', previous, true],
      ['cartethyia', base, false],
    ]) {
      const contact = { id, activeFormId: form, customAvatarUrl: url, avatarEdited: edited };
      const sb = createPhoneSandbox({ initialPhoneMeta: { contacts: { [id]: contact } } });
      const { cartethyia, fleurdelys } = sb.phone.GUEST_GACHA_ASSETS;
      assert.equal(cartethyia.avatar, base);
      assert.equal(cartethyia.portraits[0], 'https://pic.91qubaobao.com/i/A5fk19L1RL8U.webp');
      assert.equal(fleurdelys.halfPortrait, true);
      assert.equal(fleurdelys.portraits[1], 'https://pic.91qubaobao.com/i/i2xzxa0lwK0f.webp');
      assert.notEqual(fleurdelys.avatar, previous);
      const saved = sb.phone.getState().contacts[id];
      assert.equal(saved.activeFormId, form);
      assert.equal(saved.customAvatarUrl, edited || form === 'cartethyia' ? url : fleurdelys.avatar);
      sb.phone.destroy();
    }
  });

  await check('v0219.aemeathOutfitKeepsMechaAndManualAvatars', () => {
    const id = 'GUEST-CHAR-AEMEATH-001';
    const oldNormal = 'https://pic.91qubaobao.com/i/0H4FG84CQ1Ug.webp';
    const mecha = 'https://pic.91qubaobao.com/i/Z7GeYObyMQLR.webp';
    for (const [url, edited, form] of [
      [oldNormal, false, 'aemeath'],
      [oldNormal, true, 'aemeath'],
      [mecha, false, 'aemeath_mecha'],
      ['https://pic.91qubaobao.com/i/KxRt9B7Va1S9.webp', false, 'aemeath_mecha'],
      ['https://pic.91qubaobao.com/i/KxRt9B7Va1S9.webp', true, 'aemeath_mecha'],
    ]) {
      const contact = { id, activeFormId: form, customAvatarUrl: url, avatarEdited: edited };
      const sb = createPhoneSandbox({ initialPhoneMeta: { contacts: { [id]: contact } } });
      const assets = sb.phone.GUEST_GACHA_ASSETS;
      assert.notEqual(assets.aemeath.avatar, oldNormal);
      assert.notEqual(assets.aemeath.portraits[0], 'https://pic.91qubaobao.com/i/BiSSphkYv9GE.webp');
      assert.equal(assets.aemeath_mecha.avatar, mecha);
      assert.equal(assets.aemeath_mecha.portraits[0], 'https://pic.91qubaobao.com/i/6e740lvjuJ76.webp');
      const saved = sb.phone.getState().contacts[id];
      assert.equal(saved.activeFormId, form);
      assert.equal(saved.customAvatarUrl, edited ? url : assets[form].avatar);
      sb.phone.destroy();
    }
  });

  await check('v0218.onlyRefreshPreviouslyAssignedGuestAvatars', () => {
    const cart = 'GUEST-CHAR-CARTETHYIA-001';
    const prev = {
      "cartethyia": "https://pic.91qubaobao.com/i/7pRhrxtWBM2c.webp",
      "fleurdelys": "https://pic.91qubaobao.com/i/4VVAWjqe1e6w.webp",
      "aemeath": "https://pic.91qubaobao.com/i/UuqWqJ9YdxGr.webp",
      "miyabi": "https://pic.91qubaobao.com/i/ithNmURr5D2D.webp",
      "frieren": "https://pic.91qubaobao.com/i/hZngB2lSOMg1.webp",
      "amber": "https://pic.91qubaobao.com/i/0apGwoArczIa.webp"
    };
    for (const form of ['cartethyia', 'fleurdelys']) {
      const contacts = {
        [cart]: { id: cart, activeFormId: form, customAvatarUrl: prev[form] },
        'GUEST-CHAR-AEMEATH-001': { customAvatarUrl: prev.aemeath },
        'GUEST-CHAR-MIYABI-001': { customAvatarUrl: prev.miyabi },
        'GUEST-CHAR-FRIEREN-001': { customAvatarUrl: prev.frieren },
        'GUEST-CHAR-AMBER-001': { customAvatarUrl: prev.amber },
        'GUEST-CHAR-YIXUAN-001': { customAvatarUrl: prev.amber },
      };
      const sb = createPhoneSandbox({ initialPhoneMeta: { contacts } });
      const actual = sb.phone.getState().contacts;
      assert.equal(actual[cart].customAvatarUrl, sb.phone.GUEST_GACHA_ASSETS[form].avatar);
      for (const key of ['aemeath', 'miyabi', 'frieren', 'amber']) {
        const id = 'GUEST-CHAR-' + key.toUpperCase() + '-001';
        assert.equal(actual[id].customAvatarUrl, sb.phone.GUEST_GACHA_ASSETS[key].avatar);
      }
      assert.equal(actual['GUEST-CHAR-YIXUAN-001'].customAvatarUrl, prev.amber, 'unrelated guest keeps its URL');
      sb.phone.destroy();
    }
    const manual = createPhoneSandbox({ initialPhoneMeta: { contacts: {
      [cart]: { avatarEdited: true, customAvatarUrl: prev.fleurdelys },
      'GUEST-CHAR-AMBER-001': { customAvatarUrl: 'https://example.org/private-choice.webp' },
    } } });
    assert.equal(manual.phone.getState().contacts[cart].customAvatarUrl, prev.fleurdelys);
    assert.equal(manual.phone.getState().contacts['GUEST-CHAR-AMBER-001'].customAvatarUrl, 'https://example.org/private-choice.webp');
    manual.phone.destroy();
  });

  // 54. v0.20.0 Multi-Form Phone Sync (xbw:form-changed) & Single-Session Continuity + Gacha 3.0 CSS/Mobile Check
  await check('v0200.multiFormSingleSessionSyncAndMobileGacha3Ergonomics', async () => {
    const sb = createPhoneSandbox({ viewport: { innerWidth: 360, innerHeight: 800, coarse: true } });
    sb.ctx.chatMetadata.variables = { stat_data: sb.statData };
    sb.statData.角色状态['GUEST-CHAR-CARTETHYIA-001'] = {
      显示名: '卡提希娅',
      当前形态: 'cartethyia',
      当前在场: true,
      好感度: 45,
      身份标签: '流浪骑士',
      已知信息: { 来源: '异域双形态' },
    };
    sb.phone.addContact('GUEST-CHAR-CARTETHYIA-001', {
      name: '卡提希娅',
      initialMessage: '风潮正在低语，随时可以出发。',
    });
    sb.phone.openPhoneToChat('dm:GUEST-CHAR-CARTETHYIA-001');
    const overlay = sb.doc.getElementById('xbw-phone-overlay');
    assert.ok(overlay.querySelector('.xbw-p-chat-head')?.textContent.includes('卡提希娅'));
    const switchBtn = overlay.querySelector('.xbw-p-chat-head [data-action="switch-form"]');
    assert.ok(switchBtn, '1-on-1 DM header must expose 切换形态 button for multi-form contacts');

    // Emit external xbw:form-changed event (as 02-XBW_Console does) -> phone switches to Fleurdelys inside SAME single thread
    const EvtCtor = sb.win.CustomEvent || CustomEvent;
    sb.win.dispatchEvent(new EvtCtor('xbw:form-changed', {
      detail: {
        roleId: 'GUEST-CHAR-CARTETHYIA-001',
        formId: 'fleurdelys',
        displayName: '芙露德莉斯',
        title: '风潮之王',
        avatarUrl: 'https://pic.91qubaobao.com/i/VCIBQut43ytH.webp',
        accentColor: '#E0C070',
      },
    }));
    const contactsAfter = Object.keys(sb.phone.getState().contacts);
    assert.deepEqual(contactsAfter, ['GUEST-CHAR-CARTETHYIA-001'], 'form switch must NOT split into two contacts');
    assert.equal(sb.phone.getState().contacts['GUEST-CHAR-CARTETHYIA-001'].name, '芙露德莉斯');
    assert.equal(sb.phone.getState().contacts['GUEST-CHAR-CARTETHYIA-001'].customAvatarUrl, 'https://pic.91qubaobao.com/i/VCIBQut43ytH.webp');
    assert.equal(sb.phone.getState().chats['GUEST-CHAR-CARTETHYIA-001'].messages.length, 1, 'original chat messages must persist seamlessly');
    assert.ok(overlay.querySelector('.xbw-p-chat-head')?.textContent.includes('芙露德莉斯'), 'chat header must update to 芙露德莉斯 immediately');

    // Mainline <xbw_msg from="芙露德莉斯" to="玩家"> routes into the exact same single thread!
    sb.ctx.chat.push({ is_user: false, is_system: false, mes: '<xbw_msg from="芙露德莉斯" to="玩家" time="12:30">不必多礼，站到我身侧即可。</xbw_msg>' });
    sb.phone.reconcileMainlineMessages();
    assert.equal(sb.phone.getState().chats['GUEST-CHAR-CARTETHYIA-001'].messages.length, 2, 'Fleurdelys mainline SMS must append to the unified single thread');
    assert.equal(Object.keys(sb.phone.getState().contacts).length, 1);

    // Clicking UI switch button switches back to Cartethyia
    await sb.phone.switchCharacterForm('GUEST-CHAR-CARTETHYIA-001', 'cartethyia');
    assert.equal(sb.phone.getState().contacts['GUEST-CHAR-CARTETHYIA-001'].name, '卡提希娅');

    // Verify active form combatPower fallback when __XBW_GUEST_REGISTRY__ omits `power` and sets only `combatPower`
    sb.win.__XBW_GUEST_REGISTRY__ = {
      'GUEST-CHAR-CARTETHYIA-001': {
        id: 'GUEST-CHAR-CARTETHYIA-001',
        name: '卡提希娅',
        workId: 'guest',
        defaultFormId: 'cartethyia',
        forms: {
          cartethyia: { formId: 'cartethyia', displayName: '卡提希娅', title: '流浪骑士', combatPower: 'T2 城市毁灭级·巅峰', height: '146cm', accentColor: '#8FC7E8' },
          fleurdelys: { formId: 'fleurdelys', displayName: '芙露德莉斯', title: '风潮之王', combatPower: 'T1- 区域改写级', height: '224cm（可调168~224cm）', accentColor: '#E0C070' },
        },
      },
    };
    sb.phone.syncInventoryFromMvu();
    const rolledGuest = sb.phone.rollSingleResonance({ poolMode: 'guest_limited', rng: () => 0.01 });
    assert.equal(rolledGuest.ok, true);
    await sb.phone.switchCharacterForm('GUEST-CHAR-CARTETHYIA-001', 'fleurdelys');
    sb.phone.openPhone('gacha');
    const gachaOv = sb.doc.getElementById('xbw-phone-overlay');
    gachaOv.querySelector('[data-subtab="codex"]').click();
    const guestCodexText = gachaOv.textContent || '';
    assert.ok(guestCodexText.includes('T1- 区域改写级'), 'Codex must display Fleurdelys T1- combat power when active');
    assert.ok(!/芙露德莉斯[\s\S]{0,80}T2 城市毁灭级·巅峰/.test(guestCodexText), 'Fleurdelys active card must NOT leak Cartethyia T2 combat power');

    // Verify slim Gacha narrow-screen CSS ergonomics (390x844 & 360x800, 44px min hit area, hover guard)
    const css = sb.doc.getElementById('xbw-phone-style')?.textContent || '';
    const hoverStart = css.indexOf('@media (hover:hover){');
    const hoverEnd = css.indexOf('\n}', hoverStart);
    const stripped = css.slice(0, hoverStart) + css.slice(hoverEnd + 2);
    assert.equal(/:hover\b/.test(stripped), false, 'All :hover rules must live inside @media (hover:hover)');
    assert.ok(css.includes('.xbw-p-pool-tab,#xbw-phone-overlay .xbw-p-form-pill,#xbw-phone-overlay .xbw-p-pull-btn{min-width:44px;min-height:44px}'));
    sb.phone.destroy();

    const sb390 = createPhoneSandbox({ viewport: { innerWidth: 390, innerHeight: 844, coarse: true } });
    sb390.phone.openPhone('gacha');
    const ov390 = sb390.doc.getElementById('xbw-phone-overlay');
    assert.equal(ov390.querySelectorAll('.xbw-p-pull-btn').length, 2);
    assert.equal(ov390.querySelectorAll('.xbw-p-pool-tab').length, 3);
    sb390.phone.destroy();
  });

  // 55. v0.20.0-fix: Filter secondary guest form IDs everywhere (only 卡提希娅 selectable), opening rich metadata compat & preserved in-game dual-form switch
  await check('v0200fix.secondaryGuestFormFilteredAndOpeningRichCompat', async () => {
    const pollutedProfiles = [
      { id: 'GUEST-CHAR-CARTETHYIA-001', name: '卡提希娅', identity: '异域来客·流浪骑士', faction: '异域来客', workId: 'guest' },
      { id: 'GUEST-CHAR-FLEURDELYS-001', name: '芙露德莉斯', identity: '异域来客·风潮之王', faction: '异域来客', workId: 'guest' },
      { id: 'XB2-CHAR-MYTHRA-001', name: '光', identity: '天之圣杯·光', faction: '主角一行', workId: 'xb2' },
      { id: 'XB2-CHAR-PNEUMA-001', name: '佩涅玛', identity: '天之圣杯·觉醒态', faction: '主角一行', workId: 'xb2' },
    ];
    const sb = createPhoneSandbox({
      profiles: pollutedProfiles,
      initialPhoneMeta: {
        contacts: {
          'GUEST-CHAR-FLEURDELYS-001': { id: 'GUEST-CHAR-FLEURDELYS-001', name: '芙露德莉斯', identity: '旧误加条目', workId: 'xb2' },
        },
        chats: {
          'GUEST-CHAR-FLEURDELYS-001': { messages: [{ id: 'old1', sender: 'GUEST-CHAR-FLEURDELYS-001', senderName: '芙露德莉斯', text: '旧消息延续', seqId: 1 }], unread: 1, lastActive: 10 },
        },
        groups: {},
      },
    });
    sb.ctx.chatMetadata.variables = { stat_data: sb.statData };
    // Simulate Console __XBW_GUEST_REGISTRY__ exporting wbPairId on both forms
    sb.win.__XBW_GUEST_REGISTRY__ = {
      'GUEST-CHAR-CARTETHYIA-001': {
        id: 'GUEST-CHAR-CARTETHYIA-001',
        name: '卡提希娅',
        defaultFormId: 'cartethyia',
        forms: {
          cartethyia: { formId: 'cartethyia', displayName: '卡提希娅', title: '流浪骑士', wbPairId: 'GUEST-CHAR-CARTETHYIA-001', combatPower: 'T2 城市毁灭级·巅峰', avatarUrl: 'https://pic.91qubaobao.com/i/uRLJdLRsSlwK.webp' },
          fleurdelys: { formId: 'fleurdelys', displayName: '芙露德莉斯', title: '风潮之王', wbPairId: 'GUEST-CHAR-FLEURDELYS-001', combatPower: 'T1- 区域改写级', avatarUrl: 'https://pic.91qubaobao.com/i/VCIBQut43ytH.webp' },
        },
      },
    };
    sb.phone.openPhone('contacts');

    // 1. Secondary form check & canonical migration across all 3 dual-form guests (no Mythra/Pneuma collateral impact)
    assert.equal(sb.phone.isSecondaryGuestFormId('GUEST-CHAR-FLEURDELYS-001'), true);
    assert.equal(sb.phone.isSecondaryGuestFormId('GUEST-CHAR-AEMEATH-MECHA-001'), true);
    assert.equal(sb.phone.isSecondaryGuestFormId('GUEST-CHAR-YESHUNGUANG-MINGXIN-001'), true);
    assert.equal(sb.phone.isSecondaryGuestFormId('GUEST-CHAR-CARTETHYIA-001'), false);
    assert.equal(sb.phone.isSecondaryGuestFormId('GUEST-CHAR-AEMEATH-001'), false);
    assert.equal(sb.phone.isSecondaryGuestFormId('GUEST-CHAR-MIKOTO-001'), false);
    assert.equal(sb.phone.isSecondaryGuestFormId('XB2-CHAR-MYTHRA-001'), false);
    assert.equal(sb.phone.isSecondaryGuestFormId('XB2-CHAR-PNEUMA-001'), false);
    assert.deepEqual(Object.keys(sb.phone.getState().contacts), ['GUEST-CHAR-CARTETHYIA-001'], 'legacy secondary guest contact must auto-merge into primary ID');
    assert.equal(sb.phone.getState().chats['GUEST-CHAR-CARTETHYIA-001'].messages.length, 1);

    // 2. getAllWorldbookCharacters & Contacts search omit GUEST-CHAR-FLEURDELYS-001, keep only 卡提希娅
    const wbAll = sb.phone.getAllWorldbookCharacters();
    assert.equal(wbAll.some(p => p.id === 'GUEST-CHAR-FLEURDELYS-001'), false, 'getAllWorldbookCharacters must strictly filter out GUEST-CHAR-FLEURDELYS-001');
    assert.equal(wbAll.some(p => p.id === 'GUEST-CHAR-CARTETHYIA-001' && p.name === '卡提希娅'), true);
    assert.equal(wbAll.some(p => p.id === 'XB2-CHAR-MYTHRA-001'), true);

    // 3. Contacts discovery & search UI never render 芙露德莉斯 as a separate addable contact
    sb.statData.角色状态['GUEST-CHAR-FLEURDELYS-001'] = { 显示名: '芙露德莉斯', 好感度: 50 };
    sb.phone.openPhone('contacts');
    const ov = sb.doc.getElementById('xbw-phone-overlay');
    const searchInputs = ov.querySelectorAll('.xbw-p-flush-search input');
    assert.ok(searchInputs.length >= 1);
    searchInputs[0].value = '芙露德莉斯';
    searchInputs[0].dispatchEvent({ type: 'input', target: searchInputs[0] });
    assert.equal(ov.querySelectorAll('.xbw-p-flat-row .xbw-p-item-name').some(n => n.textContent.includes('芙露德莉斯 ·')), false, 'worldbook contact search must NOT expose 芙露德莉斯 as second role');

    // 4. Pool 3 origin_hero never pulls GUEST-CHAR-FLEURDELYS-001 (even with 100 shards & deterministic rng)
    sb.statData.持有.硬通货.起源碎片 = 120;
    sb.phone.syncInventoryFromMvu();
    for (let i = 0; i < 6; i += 1) {
      const r = sb.phone.rollSingleResonance({ poolMode: 'origin_hero', rng: () => 0.01 });
      if (r.ok && r.result) {
        assert.notEqual(r.result.id, 'GUEST-CHAR-FLEURDELYS-001', 'Pool 3 must never summon secondary form GUEST-CHAR-FLEURDELYS-001');
      }
    }

    // 5. Opening guest metadata with rich affection/trust/relation/meetReason fields triggers starter dedup & +2000 credit conversion
    delete sb.statData.角色状态['GUEST-CHAR-FLEURDELYS-001'];
    sb.win.__XBW_CONSOLE__.getOpeningGuestSelections = () => ({}); // empty wrapper must fall back to chatMetadata!
    sb.ctx.chatMetadata.xbw_opening_guest_v1 = {
      'GUEST-CHAR-CARTETHYIA-001': {
        mode: 'starter',
        initialForm: 'cartethyia',
        affection: 68,
        trust: 75,
        relation: '并肩脱险的战友',
        meetReason: '在古拉草原时空裂缝处携手击退强敌',
      },
      'GUEST-CHAR-AEMEATH-001': { mode: 'disabled' },
      'GUEST-CHAR-YESHUNGUANG-001': { mode: 'disabled' },
      'GUEST-CHAR-YIXUAN-001': { mode: 'disabled' },
      'GUEST-CHAR-MIYABI-001': { mode: 'disabled' },
      'GUEST-CHAR-FRIEREN-001': { mode: 'disabled' },
      'GUEST-CHAR-AMBER-001': { mode: 'disabled' },
      'GUEST-CHAR-KANZAKI-001': { mode: 'disabled' },
      'GUEST-CHAR-MIKOTO-001': { mode: 'disabled' },
    };
    const openingSt = sb.phone.getOpeningGuestStatus('GUEST-CHAR-CARTETHYIA-001');
    assert.equal(openingSt.isStarter, true);
    assert.equal(openingSt.isOwned, true);
    assert.equal(openingSt.affection, 68);
    assert.equal(openingSt.trust, 75);
    assert.equal(openingSt.relation, '并肩脱险的战友');
    assert.ok(openingSt.meetReason.includes('古拉草原'));
    const moneyBeforeDup = sb.statData.持有.金钱;
    const dupOnStarter = sb.phone.rollSingleResonance({ poolMode: 'guest_limited', rng: () => 0.01 });
    assert.equal(dupOnStarter.ok, true);
    assert.equal(dupOnStarter.result.isDuplicateConversion, true, 'starter with rich fields must convert duplicate Pool 2 hit to credit conversion');
    assert.equal(dupOnStarter.creditReward, 2000);
    await dupOnStarter.mvuPromise;
    assert.equal(sb.statData.持有.金钱, moneyBeforeDup + 2000);

    // 6. Preserved in-game dual-form switch + single-session continuity (Cartethyia + Aemeath + Ye Shunguang)
    sb.statData.角色状态['GUEST-CHAR-CARTETHYIA-001'] = { 显示名: '卡提希娅', 当前形态: 'cartethyia', 当前在场: true, 好感度: 68 };
    sb.phone.openPhoneToChat('dm:GUEST-CHAR-CARTETHYIA-001');
    const swRes = await sb.phone.switchCharacterForm('GUEST-CHAR-CARTETHYIA-001', 'fleurdelys');
    assert.equal(swRes.ok, true);
    assert.equal(swRes.displayName, '芙露德莉斯');
    assert.deepEqual(Object.keys(sb.phone.getState().contacts), ['GUEST-CHAR-CARTETHYIA-001']);
    assert.equal(sb.phone.getState().chats['GUEST-CHAR-CARTETHYIA-001'].messages.length, 1);

    sb.statData.角色状态['GUEST-CHAR-AEMEATH-001'] = { 显示名: '爱弥斯', 当前形态: 'aemeath', 当前在场: true, 好感度: 50 };
    for (const id of ['GUEST-CHAR-AEMEATH-001', 'GUEST-CHAR-YESHUNGUANG-001']) {
      assert.equal(sb.phone.addContact(id), null, 'disabled guest must not become a contact');
      sb.ctx.chatMetadata.xbw_opening_guest_v1[id].mode = 'starter';
    }
    sb.phone.addContact('GUEST-CHAR-AEMEATH-001', { name: '爱弥斯', activeFormId: 'aemeath' });
    sb.phone.openPhoneToChat('dm:GUEST-CHAR-AEMEATH-001');
    const aemSw = await sb.phone.switchCharacterForm('GUEST-CHAR-AEMEATH-001', 'aemeath_mecha');
    assert.equal(aemSw.ok, true);
    assert.equal(sb.phone.getState().contacts['GUEST-CHAR-AEMEATH-001']?.name, '爱弥斯·隧者兵装');
    assert.equal(Boolean(sb.phone.getState().contacts['GUEST-CHAR-AEMEATH-MECHA-001']), false);

    sb.statData.角色状态['GUEST-CHAR-YESHUNGUANG-001'] = { 显示名: '叶瞬光', 当前形态: 'yeshunguang', 当前在场: true, 好感度: 52 };
    sb.phone.addContact('GUEST-CHAR-YESHUNGUANG-001', { name: '叶瞬光', activeFormId: 'yeshunguang' });
    sb.phone.openPhoneToChat('dm:GUEST-CHAR-YESHUNGUANG-001');
    const ysgSw = await sb.phone.switchCharacterForm('GUEST-CHAR-YESHUNGUANG-001', 'yeshunguang_mingxin');
    assert.equal(ysgSw.ok, true);
    assert.equal(sb.phone.getState().contacts['GUEST-CHAR-YESHUNGUANG-001']?.name, '叶瞬光·明心境');
    assert.equal(Boolean(sb.phone.getState().contacts['GUEST-CHAR-YESHUNGUANG-MINGXIN-001']), false);
    sb.phone.destroy();
  });

  console.log(`\nALL ${results.length} PHONE & GACHA V0.23.1 TESTS PASSED.`);
}

runTests().catch(err => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
