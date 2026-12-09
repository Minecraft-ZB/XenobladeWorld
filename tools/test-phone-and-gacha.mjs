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
        cur = (eventObj.type === 'click' || eventObj.type === 'input') ? cur.parentNode : null;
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
      道具: {},
      武器: {},
      素材: {},
      资产: {},
      收支账本: [],
      ...(initialStatData.持有 || {}),
    },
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
      尼娅: { 显示名: '尼娅', 所属作品: 'XB2', 身份: '同盟剑士', 当前在场: false, 生死状态: '存活', 关系阶段: '战友', 金钱: 420, 硬通货: { 诺彭金币: 3, 以太结晶: 4, 起源碎片: 2 } },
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
    ...(typeof getModelList === 'function' ? { getModelList } : {}),
  };

  const vpListeners = new Map();
  const winListeners = new Map();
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
        statData.持有 ??= { 金钱: 1500, 硬通货: { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 10 }, 装备: {}, 道具: {}, 武器: {}, 素材: {}, 资产: {}, 收支账本: [] };
        statData.持有.硬通货 ??= { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 10 };
        if (roleId === '__player__') {
          const cur = windowObj.__XBW_CONSOLE__.getCharacterCurrency('__player__', curId, statData);
          if (cur + amt < 0 && !allowClamp) return { ok: false, reason: `${curId}余额不足（当前仅剩 ${cur} ${curId}）`, balance: cur, unit: curId, currencyId: curId };
          const next = Math.max(0, cur + amt);
          if (curId === '信用点') statData.持有.金钱 = next;
          else statData.持有.硬通货[curId] = next;
          if (summary) {
            statData.持有.收支账本 = [...(statData.持有.收支账本 || []), `[${gameTime || '近期'}] ${summary} (${amt > 0 ? `+${amt}` : amt} ${curId})｜终端已结算`].slice(-10);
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
          statData.持有.收支账本 = [...(statData.持有.收支账本 || []), `[${gameTime || '近期'}] ${summary}｜终端已结算`].slice(-10);
        }
        return { ok: true, balance: next, unit: curId, currencyId: curId };
      },
      adjustCharacterMoney: async opts => windowObj.__XBW_CONSOLE__.adjustCharacterCurrency({ ...(opts || {}), currencyId: '信用点' }),
      transferCurrencyBetweenCharacters: async ({ fromId = '__player__', toId = '', currencyId = '信用点', amount = 0, note = '', gameTime = '', fromName = '', toName = '', allowFromClamp = false } = {}) => {
        const curId = /诺彭/.test(String(currencyId)) ? '诺彭金币' : (/以太/.test(String(currencyId)) ? '以太结晶' : (/起源|碎片/.test(String(currencyId)) ? '起源碎片' : '信用点'));
        const cleanAmt = Math.round(Number(amount) || 0);
        if (cleanAmt <= 0) return { ok: false, reason: '转账金额必须大于 0' };
        statData.持有 ??= { 金钱: 1500, 硬通货: { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 10 }, 装备: {}, 道具: {}, 武器: {}, 素材: {}, 资产: {}, 收支账本: [] };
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
        statData.持有.收支账本 = [...(statData.持有.收支账本 || []), line].slice(-10);
        return { ok: true, amount: cleanAmt, unit: curId, currencyId: curId, fromBalance: nextSrc, toBalance: nextDst, ledgerLine: line };
      },
      transferMoneyBetweenCharacters: async opts => windowObj.__XBW_CONSOLE__.transferCurrencyBetweenCharacters({ ...(opts || {}), currencyId: '信用点' }),
      patchStatData: mutator => mutator(statData),
      commitMvuChanges: async mutator => { mutator(statData); return true; },
      getAllCharacterProfiles: () => profiles || [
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
    setLlmResponder: fn => { llmResponder = fn; },
    emitEvent: (evt, ...args) => (eventsMap.get(evt) || []).forEach(fn => fn(...args)),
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
  await check('security.zeroInnerHtmlAndBuild0171', () => {
    assert.equal(/\.innerHTML\s*=|\.outerHTML\s*=|document\.write\s*\(|\beval\s*\(|new\s+Function\s*\(/.test(phoneSrc), false);
    const sb = createPhoneSandbox();
    assert.equal(sb.phone.build, '0.17.1');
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
    await new Promise(r => setTimeout(r, 10));
    // 10 starter 起源碎片 - (5 legendary + 3 rare + 1 common) = 1 left in both phone & MVU!
    assert.equal(sb.phone.getLiveOriginShards(), 1);
    assert.equal(sb.statData.持有.硬通货.起源碎片, 1);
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
    assert.equal(devB.phone.getApiSettings().customProfiles[0].apiKey, '[REDACTED]');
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
    assert.equal(defPreset.schemaRev, 4);
    const joinedBlocks = defPreset.prompts.map(b => b.content).join('\n');
    assert.ok(joinedBlocks.includes('<RULE_XBW_Chat_Logic>'));
    assert.ok(joinedBlocks.includes('<perspective_limited>'));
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

  // 25. v0.17.0: Streamlined 1+3 Economy (信用点 + 诺彭金币/以太结晶/起源碎片) & Real-Estate-Only Assets Schema
  await check('v0170.streamlined1Plus3EconomyAndRealEstateAssetsSchema', () => {
    const zodSrc = fs.readFileSync(path.join(ROOT, 'src', 'scripts', '03-Zod.js'), 'utf8');
    const initVarSrc = fs.readFileSync(path.join(ROOT, 'src', 'worldbook', 'system', '0004_InitVar请勿打开.md'), 'utf8');
    const openingSrc = fs.readFileSync(path.join(ROOT, 'src', 'scripts', '01-XBW_Opening.js'), 'utf8');
    const consoleSrc = fs.readFileSync(path.join(ROOT, 'src', 'scripts', '02-XBW_Console.js'), 'utf8');

    // Schema & InitVar & Opening alignment for v0.17.1 1+3 currencies, Babel loadouts & real-estate-only 资产
    assert.ok(zodSrc.includes('资金值') && zodSrc.includes('硬通货Schema') && zodSrc.includes('不动产资产条目') && zodSrc.includes('起源碎片') && zodSrc.includes('初始装备已载入'));
    assert.ok(initVarSrc.includes('卡版本: 0.17.1') && initVarSrc.includes('诺彭金币: 0') && initVarSrc.includes('以太结晶: 0') && initVarSrc.includes('起源碎片: 10') && initVarSrc.includes('资产: {}'));
    assert.ok(openingSrc.includes("const BUILD = '0.17.1'") && openingSrc.includes('起源碎片: 10') && openingSrc.includes('资产: {}'));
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

  // 26. v0.17.0: Status Bar Master-Detail Split Inventory UI, Compact 1+3 Coins, Search, Inspector & Real-Estate-Only Assets
  await check('v0170.statusBarMasterDetailInventoryAndRealEstateUi', async () => {
    const { doc } = createMockDom();
    const consoleCode = fs.readFileSync(path.join(ROOT, 'src', 'scripts', '02-XBW_Console.js'), 'utf8');
    const statState = {
      元数据: { schema版本: 2, 卡版本: '0.17.0', 身份锁定: true, 最后更新: '0001-01-02 18:30' },
      身份: { 姓名: '雷克斯', 性别与代词: '男', 年龄或外观年龄: 15, 种族或出身: '云海打捞员', 身份来历: '原著主角' },
      世界: { 作品ID: 'xb2', 大版本: '异度之刃2', 小版本: 'v0.17.0', 章节号: 1, 章节名: '第一章', 地点: { id: 'loc-1', 显示名: '阿尔斯特·阿伐利缇亚商会' }, 时间点: '0001-01-02 18:30', 模式: '主线' },
      剧情状态: { 当前事件: 'EVT-1', 当前节点: 'N1', 下一节点: 'N2', 上一事件: '', 长期目标: '前往乐园', 剧情触发器: {} },
      持有: {
        金钱: 2400,
        硬通货: { 诺彭金币: 4, 以太结晶: 18, 起源碎片: 12 },
        装备: {
          打捞员护目镜: { 显示名: '打捞员护目镜', 品质: '精良', 类型: '饰品', 数量或完整程度: '1件', 现实用途: '云海潜航护目', 估值: '450 信用点', 标签: ['打捞装备', '护目'] },
        },
        武器: {
          天之圣杯大剑: { 显示名: '天之圣杯大剑', 品质: '神话', 类型: '大剑', 数量或完整程度: '1把', 现实用途: '焰之圣杯共鸣巨剑', 估值: '无价', 标签: ['天之圣杯', '火属性'], 效果: { 火焰斩击: '附带高热以太爆裂伤害' }, 已装备: true },
        },
        道具: {
          恢复药瓶: { 显示名: '恢复药瓶', 品质: '普通', 类型: '消耗品', 数量或完整程度: '3瓶', 现实用途: '回复体力', 标签: ['回复'] },
        },
        素材: {
          黄金齿轮: { 显示名: '黄金齿轮', 品质: '稀有', 类型: '材料', 数量或完整程度: '5个', 现实用途: '打捞换钱', 标签: ['古物'] },
        },
        资产: {
          托里格镇木屋: { 显示名: '托里格镇二层木屋', 类型: '住房', 位置或归属: '古拉·托里格镇', 状态: '自住/完好', 说明: '附带小厨房与工作台的长租屋', 估值: '12,000 信用点', 标签: ['安全屋'] },
          云海打捞小艇: { 显示名: '轻型云海打捞艇', 类型: '载具', 位置或归属: '阿伐利缇亚港3号泊位', 状态: '可出航', 说明: '装备简易卷扬机与声呐', 估值: '28,000 信用点', 标签: ['载具', '打捞'] },
        },
        收支账本: ['[0001-01-02 18:10] 打捞分红 (+900 信用点)｜终端已结算'],
      },
      角色状态: {
        __player__: { 显示名: '雷克斯', 金钱: 2400, 硬通货: { 诺彭金币: 4, 以太结晶: 18, 起源碎片: 12 }, 生死状态: '存活', 当前在场: true },
        'XB2-CHAR-NIA-001': {
          显示名: '尼娅',
          性别: '女',
          身份标签: '古拉御刃者',
          阵营: '伊拉打捞队',
          好感度: 62,
          信任度: 70,
          情欲度: 12,
          当前在场: true,
          生死状态: '存活',
          金钱: 680,
          硬通货: { 诺彭金币: 2, 以太结晶: 6, 起源碎片: 1 },
          背包: {
            装备: { 双环刃: { 显示名: '双环刃', 品质: '稀有', 类型: '武器', 数量或完整程度: '1对', 现实用途: '水属性环刃武器', 已装备: true } },
            背包: { 古拉烤鱼便当: { 显示名: '古拉烤鱼便当', 品质: '精良', 类型: '消耗品', 数量或完整程度: '1份', 现实用途: '回复体力' } },
            素材: { 以太矿石: '用于调合恢复药' },
          },
          资产: {
            托里格药草铺股份: { 显示名: '托里格药草小铺', 类型: '店铺', 位置或归属: '托里格镇市集', 状态: '营业中', 说明: '与镇民合营的草药摊位', 估值: '6,500 信用点' },
          },
          携带物品: {
            双环刃: '重复的旧字段应被去重',
            毛皮斗篷: '防风保暖斗篷',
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
      SillyTavern: { getContext: () => ({ chatId: 'test-console-inv', chat: [], chatMetadata: {} }) },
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
    assert.equal(niaMod.inventory.装备.length, 2, 'Nia 装备 should include 双环刃 + legacy 毛皮斗篷 (deduped)');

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
    assert.ok(detailText.includes('神话') && detailText.includes('火焰斩击') && detailText.includes('无价'));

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
    assert.equal(mvuBox.stat_data.持有.武器.天之圣杯大剑, undefined, 'unequipped weapon should move out of 武器');
    assert.equal(mvuBox.stat_data.持有.道具.天之圣杯大剑?.已装备, false, 'unequipped weapon should land in 道具 with 已装备:false');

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
    assert.ok(sb.statData.持有.收支账本.some(l => l.includes('终端已结算')));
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

    // Also verify + drawer contains 转账 tile
    const plusBtn = overlay.querySelector('.xbw-p-composer-row button[aria-label="展开媒体功能"]');
    assert.ok(plusBtn);
    plusBtn.click();
    assert.ok(overlay.querySelector('.xbw-p-plus-drawer').textContent.includes('转账'));
    sb.phone.destroy();
  });

  // 28. v0.17.0: 4-Currency Phone Transfers (诺彭金币/以太结晶/起源碎片) & Origin Shard Gacha MVU Sync
  await check('v0170.phoneFourCurrencyTransferAndOriginShardGacha', async () => {
    const sb = createPhoneSandbox();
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

    // 5. Gacha Tab shows live 起源碎片 (7), rejects 史诗×5 (needs 25), allows 史诗×1 (7 -> 2), and +测试补给 adds +15 (2 -> 17)!
    sb.phone.openPhone('gacha');
    assert.ok(overlay.textContent.includes('持有起源碎片：7 枚'));
    const pull5 = sb.phone.rollSingleResonance({ crystalType: 'legendary' });
    assert.equal(pull5.ok, true);
    await new Promise(r => setTimeout(r, 15));
    assert.equal(sb.phone.getLiveOriginShards(), 2);
    assert.equal(sb.statData.持有.硬通货.起源碎片, 2);
    // Only 2 shards left -> legendary (needs 5) must fail cleanly!
    const failPull = sb.phone.rollSingleResonance({ crystalType: 'legendary' });
    assert.equal(failPull.ok, false);
    assert.ok(failPull.error.includes('起源碎片不足'));
    // Click + 测试补给 -> +15 shards synced into MVU (2 -> 17)
    const supplyBtn = overlay.querySelectorAll('button').find(b => b.textContent.includes('测试补给'));
    assert.ok(supplyBtn);
    supplyBtn.click();
    await new Promise(r => setTimeout(r, 15));
    assert.equal(sb.phone.getLiveOriginShards(), 17);
    assert.equal(sb.statData.持有.硬通货.起源碎片, 17);
    sb.phone.destroy();
  });

  // 29. v0.17.1: All 110 Canon Characters Babel-Tower Starter Loadouts & One-Time Auto-Hydration (No Empty Opening Nia / No Respawn)
  await check('v0171.all110CanonStarterLoadoutsAndAutoHydration', async () => {
    const { doc } = createMockDom();
    const consoleCode = fs.readFileSync(path.join(ROOT, 'src', 'scripts', '02-XBW_Console.js'), 'utf8');
    const niaWorldbookPath = path.join(ROOT, 'src', 'worldbook', 'xb2', 'char-pro', '0006_XB2-CHAR-NIA-001_尼娅.md');
    const niaWorldbookContent = fs.readFileSync(niaWorldbookPath, 'utf8');
    const niaLitePath = path.join(ROOT, 'src', 'worldbook', 'xb2', 'char-lite', '0105_XB2-CHAR-NIA-001_尼娅.md');
    const niaLiteContent = fs.existsSync(niaLitePath) ? fs.readFileSync(niaLitePath, 'utf8') : '人物ID：XB2-CHAR-NIA-001\n显示名：尼娅\n';

    const statState = {
      元数据: { schema版本: 2, 卡版本: '0.17.1', 身份锁定: true, 最后更新: '0001-01-01 08:20' },
      身份: { 姓名: '徐空', 性别与代词: '男', 年龄或外观年龄: 17, 种族或出身: '云海打捞员', 身份来历: '原创旅人' },
      世界: { 作品ID: 'xb2', 大版本: '异度之刃2', 小版本: 'v0.17.1', 章节号: 1, 章节名: '第一章', 地点: { id: 'loc-1', 显示名: '阿伐利缇亚商会' }, 时间点: '0001-01-01 08:20', 模式: '主线' },
      剧情状态: { 当前事件: 'EVT-1', 当前节点: 'N1', 下一节点: 'N2', 上一事件: '', 长期目标: '探索云海', 剧情触发器: {} },
      持有: { 金钱: 1500, 硬通货: { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 10 }, 装备: {}, 武器: {}, 道具: {}, 素材: {}, 资产: {}, 收支账本: [] },
      角色状态: {
        __player__: { 显示名: '徐空', 金钱: 1500, 硬通货: { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 10 }, 生死状态: '存活', 当前在场: true },
        'XB2-CHAR-NIA-001': {
          显示名: '尼娅',
          性别: '女',
          身份标签: '古拉御刃者',
          阵营: '伊拉打捞队',
          好感度: 55,
          信任度: 60,
          情欲度: 5,
          当前在场: true,
          生死状态: '存活',
          金钱: 0,
          硬通货: { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 0 },
          背包: { 装备: {}, 背包: {}, 素材: {} },
          资产: {},
          携带物品: {},
          初始装备已载入: false,
        },
      },
    };
    const mvuBox = { stat_data: statState };
    const wbEntries = [
      { id: 6, uid: 6, name: '尼娅 [Pro]', comment: '尼娅 [Pro]', keys: ['XB2-CHAR-NIA-001', '尼娅'], content: niaWorldbookContent, enabled: true },
      { id: 105, uid: 105, name: '尼娅 [Lite] [C01·P95]', comment: '尼娅 [Lite] [C01·P95]', keys: ['XB2-CHAR-NIA-001', '尼娅'], content: niaLiteContent, enabled: true },
    ];
    const winObj = {
      document: doc,
      innerWidth: 1280,
      innerHeight: 800,
      localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
      SillyTavern: { getContext: () => ({ chatId: 'test-starter-loadouts', chat: [], chatMetadata: {} }) },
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

    // 1. Verify ALL 110 canon char-pro worldbook entries across all 7 works parse cleanly!
    const works = ['xb1', 'xb2', 'xb3', 'xbx', 'torna', 'fc', 'fr'];
    let totalProFiles = 0;
    for (const w of works) {
      const dir = path.join(ROOT, 'src', 'worldbook', w, 'char-pro');
      const files = fs.readdirSync(dir).filter(f => f.endsWith('.md'));
      for (const f of files) {
        totalProFiles += 1;
        const txt = fs.readFileSync(path.join(dir, f), 'utf8');
        assert.ok(txt.includes('### 初始装备与背包'), `${w}/${f} missing ### 初始装备与背包`);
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
    const recalledTx = sb.phone.recallLastUserTurn('dm:尼娅', unacceptedTx.message.id);
    assert.equal(recalledTx.ok, true);
    await new Promise(r => setTimeout(r, 15));
    assert.equal(sb.phone.getLiveCharacterBalance('__player__'), 1500);
    assert.equal(sb.phone.getState().pendingStorySync.length, pendingBeforeRecall, 'recalling pending transfer must not create story sync item');

    // Batch-deleting settled incoming transfer cleans up its unconsumed sync item cleanly
    const delSettled = sb.phone.batchDeleteThreadMessages('dm:尼娅', [incTxMsg.id]);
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
    const recalledAuto = sb.phone.recallLastUserTurn('dm:XB2-CHAR-NIA-001');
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
    const pull = sb.phone.rollSingleResonance({ crystalType: 'legendary' });
    assert.equal(pull.ok, true);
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

  console.log(`\nALL ${results.length} PHONE & GACHA V0.17.1 TESTS PASSED.`);
}

runTests().catch(err => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
