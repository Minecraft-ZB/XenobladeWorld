import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const CONSOLE_JS_PATH = path.join(ROOT, 'src/scripts/02-XBW_Console.js');
const OPENING_JS_PATH = path.join(ROOT, 'src/scripts/01-XBW_Opening.js');
const STATUS_HTML_PATH = path.join(ROOT, 'src/regex/01-status-ui.html');

// Minimal CSS selector matcher supporting tags, #id, .class, [attr], [attr="v"], :not(...) and descendant chains.
function splitTopLevelCommas(sel) {
  const parts = [];
  let depth = 0;
  let quote = '';
  let start = 0;
  for (let i = 0; i < sel.length; i += 1) {
    const ch = sel[i];
    if (quote) {
      if (ch === quote && sel[i - 1] !== '\\') quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '[' || ch === '(') depth += 1;
    else if (ch === ']' || ch === ')') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
      parts.push(sel.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(sel.slice(start).trim());
  return parts.filter(Boolean);
}

function splitSelectorChain(single) {
  const tokens = [];
  let depth = 0;
  let quote = '';
  let buf = '';
  for (let i = 0; i < single.length; i += 1) {
    const ch = single[i];
    if (quote) {
      buf += ch;
      if (ch === quote && single[i - 1] !== '\\') quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      buf += ch;
    } else if (ch === '[' || ch === '(') {
      depth += 1;
      buf += ch;
    } else if (ch === ']' || ch === ')') {
      depth = Math.max(0, depth - 1);
      buf += ch;
    } else if (ch === '>' && depth === 0) {
      if (buf.trim()) tokens.push({ type: 'sel', value: buf.trim() });
      tokens.push({ type: 'comb', value: '>' });
      buf = '';
    } else if (/\s/.test(ch) && depth === 0) {
      if (buf.trim()) {
        tokens.push({ type: 'sel', value: buf.trim() });
        tokens.push({ type: 'comb', value: ' ' });
      }
      buf = '';
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) tokens.push({ type: 'sel', value: buf.trim() });
  while (tokens.length && tokens[tokens.length - 1].type === 'comb') tokens.pop();
  return tokens;
}

function matchCompound(el, compound) {
  if (!el || el.nodeType !== 1) return false;
  let rest = compound.trim();
  if (!rest) return true;
  if (rest === '*') return true;

  // Extract :not(...) first
  let notInner = null;
  const notIdx = rest.indexOf(':not(');
  if (notIdx >= 0) {
    let depth = 0;
    let end = -1;
    for (let i = notIdx + 5; i < rest.length; i += 1) {
      if (rest[i] === '(') depth += 1;
      else if (rest[i] === ')') {
        if (depth === 0) {
          end = i;
          break;
        }
        depth -= 1;
      }
    }
    if (end > notIdx) {
      notInner = rest.slice(notIdx + 5, end);
      rest = `${rest.slice(0, notIdx)}${rest.slice(end + 1)}`.trim();
      if (matchSelector(el, notInner)) return false;
    }
  }

  // Extract [...] attribute predicates
  while (true) {
    const start = rest.indexOf('[');
    if (start < 0) break;
    const end = rest.indexOf(']', start);
    if (end < 0) break;
    const inner = rest.slice(start + 1, end).trim();
    rest = `${rest.slice(0, start)}${rest.slice(end + 1)}`.trim();
    const eqIdx = inner.indexOf('=');
    if (eqIdx < 0) {
      if (!el.hasAttribute(inner)) return false;
    } else {
      const attrName = inner.slice(0, eqIdx).trim();
      const rawVal = inner.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
      if (String(el.getAttribute(attrName) ?? '') !== rawVal) return false;
    }
  }

  // Remaining tag, #id, .classes
  const tagMatch = /^([a-zA-Z0-9_-]+)/.exec(rest);
  if (tagMatch && !rest.startsWith('.') && !rest.startsWith('#')) {
    if (el.tagName !== tagMatch[1].toUpperCase()) return false;
    rest = rest.slice(tagMatch[1].length);
  }
  const idMatches = [...rest.matchAll(/#([a-zA-Z0-9_-]+)/g)];
  for (const m of idMatches) {
    if (el.id !== m[1]) return false;
  }
  const clsMatches = [...rest.matchAll(/\.([a-zA-Z0-9_-]+)/g)];
  for (const m of clsMatches) {
    if (!el.classList.contains(m[1])) return false;
  }
  return true;
}

function matchSelector(el, selector) {
  if (!el || el.nodeType !== 1 || !selector) return false;
  const groups = splitTopLevelCommas(selector);
  for (const grp of groups) {
    const tokens = splitSelectorChain(grp);
    if (!tokens.length) continue;
    const last = tokens[tokens.length - 1];
    if (last.type !== 'sel' || !matchCompound(el, last.value)) continue;
    let ok = true;
    let cur = el;
    for (let i = tokens.length - 2; i >= 0; i -= 2) {
      const comb = tokens[i];
      const prevSel = tokens[i - 1];
      if (!prevSel || prevSel.type !== 'sel') {
        ok = false;
        break;
      }
      if (comb.value === '>') {
        cur = cur.parentElement;
        if (!cur || !matchCompound(cur, prevSel.value)) {
          ok = false;
          break;
        }
      } else {
        let anc = cur.parentElement;
        let matched = false;
        while (anc) {
          if (matchCompound(anc, prevSel.value)) {
            matched = true;
            cur = anc;
            break;
          }
          anc = anc.parentElement;
        }
        if (!matched) {
          ok = false;
          break;
        }
      }
    }
    if (ok) return true;
  }
  return false;
}

function createMockEnvironment() {
  class MockEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.bubbles = Boolean(init.bubbles);
      this.cancelable = Boolean(init.cancelable);
      this.detail = init.detail;
      this.defaultPrevented = false;
      this.propagationStopped = false;
      this.immediatePropagationStopped = false;
      this.target = null;
      this.currentTarget = null;
      this.touches = init.touches || null;
      this.changedTouches = init.changedTouches || null;
      this.pointerId = init.pointerId ?? 1;
      this.pointerType = init.pointerType || 'touch';
      this.clientX = init.clientX ?? 0;
      this.clientY = init.clientY ?? 0;
      this.key = init.key ?? '';
    }
    preventDefault() { this.defaultPrevented = true; }
    stopPropagation() { this.propagationStopped = true; }
    stopImmediatePropagation() {
      this.propagationStopped = true;
      this.immediatePropagationStopped = true;
    }
  }

  class MockNode {
    constructor(nodeType, nodeName) {
      this.nodeType = nodeType;
      this.nodeName = nodeName;
      this.childNodes = [];
      this.parentNode = null;
    }
    get parentElement() {
      return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null;
    }
    get firstChild() { return this.childNodes[0] || null; }
    get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
    get isConnected() {
      let cur = this;
      while (cur.parentNode) cur = cur.parentNode;
      return cur.nodeType === 9;
    }
    get nextSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.childNodes.indexOf(this);
      return idx >= 0 ? (this.parentNode.childNodes[idx + 1] || null) : null;
    }
    replaceWith(...nodes) {
      if (!this.parentNode) return;
      const parent = this.parentNode;
      const idx = parent.childNodes.indexOf(this);
      if (idx < 0) return;
      nodes.forEach(n => {
        const node = typeof n === 'string' ? new MockText(n) : n;
        if (node) parent.insertBefore(node, this);
      });
      parent.removeChild(this);
    }
    appendChild(node) {
      if (!node) return node;
      if (node.nodeType === 11) {
        for (const ch of [...node.childNodes]) this.appendChild(ch);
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
    prepend(...nodes) {
      const ref = this.firstChild;
      for (const n of nodes) {
        const node = typeof n === 'string' ? new MockText(n) : n;
        if (node) this.insertBefore(node, ref);
      }
    }
    insertBefore(newNode, refNode) {
      if (!refNode) return this.appendChild(newNode);
      if (newNode.nodeType === 11) {
        for (const ch of [...newNode.childNodes]) this.insertBefore(ch, refNode);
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
    querySelectorAll(sel) {
      const out = [];
      const walk = node => {
        for (const ch of node.childNodes) {
          if (ch.nodeType === 1) {
            if (matchSelector(ch, sel)) out.push(ch);
            walk(ch);
          }
        }
      };
      walk(this);
      return out;
    }
    querySelector(sel) {
      return this.querySelectorAll(sel)[0] || null;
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
      this._disabled = false;
      this.rect = { left: 10, top: 10, right: 320, bottom: 200, width: 310, height: 190 };
      const self = this;
      this.classList = {
        _list() {
          return String(self.attributes.class || '').split(/\s+/).filter(Boolean);
        },
        _save(list) {
          if (list.length) self.attributes.class = [...new Set(list)].join(' ');
          else delete self.attributes.class;
        },
        add(...tokens) {
          const cur = this._list();
          tokens.forEach(t => { if (t && !cur.includes(t)) cur.push(t); });
          this._save(cur);
        },
        remove(...tokens) {
          this._save(this._list().filter(c => !tokens.includes(c)));
        },
        contains(t) { return this._list().includes(t); },
        toggle(t, force) {
          const has = this.contains(t);
          const next = force === undefined ? !has : Boolean(force);
          if (next && !has) this.add(t);
          if (!next && has) this.remove(t);
          return next;
        },
        [Symbol.iterator]() { return this._list()[Symbol.iterator](); },
      };
      this.dataset = new Proxy({}, {
        get(_, prop) {
          const attr = `data-${String(prop).replace(/[A-Z]/g, m => `-${m.toLowerCase()}`)}`;
          return self.attributes[attr];
        },
        set(_, prop, val) {
          const attr = `data-${String(prop).replace(/[A-Z]/g, m => `-${m.toLowerCase()}`)}`;
          self.attributes[attr] = String(val);
          return true;
        },
        deleteProperty(_, prop) {
          const attr = `data-${String(prop).replace(/[A-Z]/g, m => `-${m.toLowerCase()}`)}`;
          delete self.attributes[attr];
          return true;
        },
      });
    }
    get id() { return this.attributes.id || ''; }
    set id(v) { this.attributes.id = String(v); }
    get name() { return this.attributes.name || ''; }
    set name(v) { this.attributes.name = String(v ?? ''); }
    get type() { return this.attributes.type || ''; }
    set type(v) { this.attributes.type = String(v ?? ''); }
    get className() { return this.attributes.class || ''; }
    set className(v) { this.attributes.class = String(v); }
    get hidden() { return this.hasAttribute('hidden'); }
    set hidden(v) {
      if (v) this.setAttribute('hidden', '');
      else this.removeAttribute('hidden');
    }
    get disabled() { return this._disabled || this.hasAttribute('disabled'); }
    set disabled(v) {
      this._disabled = Boolean(v);
      if (v) this.setAttribute('disabled', '');
      else this.removeAttribute('disabled');
    }
    get value() {
      if (this.tagName === 'SELECT' && !this._value) {
        const opts = this.querySelectorAll('option');
        const sel = opts.find(o => o.selected) || opts[0];
        return sel ? sel.value : '';
      }
      return this._value;
    }
    set value(v) { this._value = String(v ?? ''); }
    get title() { return this.attributes.title || ''; }
    set title(v) { this.attributes.title = String(v ?? ''); }
    get alt() { return this.attributes.alt || ''; }
    set alt(v) { this.attributes.alt = String(v ?? ''); }
    get src() { return this.attributes.src || ''; }
    set src(v) { this.attributes.src = String(v ?? ''); }
    get currentSrc() { return this.attributes.src || ''; }
    get children() { return this.childNodes.filter(c => c.nodeType === 1); }
    get scrollHeight() { return 360; }
    get clientHeight() { return 360; }
    get offsetWidth() { return this.rect.width; }
    get offsetHeight() { return this.rect.height; }
    get textContent() {
      return this.childNodes.map(c => c.textContent || '').join('');
    }
    set textContent(v) {
      this.childNodes = [];
      if (v !== '' && v !== null && v !== undefined) this.appendChild(new MockText(String(v)));
    }
    setAttribute(k, v) {
      this.attributes[String(k)] = String(v);
      if (k === 'id') this.attributes.id = String(v);
    }
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null; }
    hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attributes, k); }
    removeAttribute(k) { delete this.attributes[String(k)]; }
    matches(sel) { return matchSelector(this, sel); }
    closest(sel) {
      let cur = this;
      while (cur && cur.nodeType === 1) {
        if (matchSelector(cur, sel)) return cur;
        cur = cur.parentElement;
      }
      return null;
    }
    querySelectorAll(sel) {
      const out = [];
      const walk = node => {
        for (const ch of node.childNodes) {
          if (ch.nodeType === 1) {
            if (matchSelector(ch, sel)) out.push(ch);
            walk(ch);
          }
        }
      };
      walk(this);
      return out;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    getBoundingClientRect() { return { ...this.rect }; }
    addEventListener(type, fn, opts) {
      if (!this.listeners[type]) this.listeners[type] = [];
      this.listeners[type].push({ fn, once: Boolean(opts?.once), capture: Boolean(opts === true || opts?.capture) });
    }
    removeEventListener(type, fn) {
      if (!this.listeners[type]) return;
      this.listeners[type] = this.listeners[type].filter(l => l.fn !== fn);
    }
    dispatchEvent(event) {
      if (!event.target) event.target = this;
      const chain = [];
      let cur = this;
      while (cur) {
        chain.push(cur);
        cur = cur.parentNode;
      }
      // Capture phase
      for (let i = chain.length - 1; i >= 0; i -= 1) {
        const node = chain[i];
        const list = [...(node.listeners?.[event.type] || [])].filter(l => l.capture);
        for (const l of list) {
          event.currentTarget = node;
          if (l.once) node.removeEventListener(event.type, l.fn);
          l.fn.call(node, event);
          if (event.immediatePropagationStopped) return !event.defaultPrevented;
        }
        if (event.propagationStopped && event.bubbles !== false) return !event.defaultPrevented;
      }
      // Bubble phase
      for (let i = 0; i < chain.length; i += 1) {
        const node = chain[i];
        const list = [...(node.listeners?.[event.type] || [])].filter(l => !l.capture);
        for (const l of list) {
          event.currentTarget = node;
          if (l.once) node.removeEventListener(event.type, l.fn);
          l.fn.call(node, event);
          if (event.immediatePropagationStopped) return !event.defaultPrevented;
        }
        if (event.propagationStopped || (i === 0 && !event.bubbles)) break;
      }
      return !event.defaultPrevented;
    }
    click() {
      this.dispatchEvent(new MockEvent('click', { bubbles: true, cancelable: true }));
    }
    focus() {}
    select() {}
    scrollTo() {}
  }

  class MockImage extends MockElement {
    constructor() {
      super('img');
    }
    decode() {
      return Promise.resolve();
    }
  }

  class MockDocument extends MockNode {
    constructor() {
      super(9, '#document');
      this.documentElement = new MockElement('html');
      this.head = new MockElement('head');
      this.body = new MockElement('body');
      this.documentElement.append(this.head, this.body);
      this.appendChild(this.documentElement);
      this.listeners = {};
    }
    createElement(tag) {
      if (String(tag).toLowerCase() === 'img') return new MockImage();
      return new MockElement(tag);
    }
    createTextNode(text) { return new MockText(text); }
    createDocumentFragment() { return new MockFragment(); }
    createTreeWalker() { return { currentNode: null, nextNode: () => false }; }
    getElementById(id) { return this.body.querySelector(`#${id}`) || this.head.querySelector(`#${id}`); }
    querySelectorAll(sel) { return this.documentElement.querySelectorAll(sel); }
    querySelector(sel) { return this.documentElement.querySelector(sel); }
    addEventListener(type, fn, opts) { this.documentElement.addEventListener(type, fn, opts); }
    removeEventListener(type, fn) { this.documentElement.removeEventListener(type, fn); }
    dispatchEvent(ev) { return this.body.dispatchEvent(ev); }
  }

  class MockMutationObserver {
    constructor(cb) { this.cb = cb; }
    observe() {}
    disconnect() {}
  }

  const doc = new MockDocument();
  const chatWrap = doc.createElement('div');
  chatWrap.id = 'chat';
  const sendArea = doc.createElement('textarea');
  sendArea.id = 'send_textarea';
  const sendBtn = doc.createElement('button');
  sendBtn.id = 'send_but';
  let sendBtnClicks = 0;
  sendBtn.addEventListener('click', () => { sendBtnClicks += 1; });
  doc.body.append(chatWrap, sendArea, sendBtn);

  const storageMap = new Map();
  const localStorage = {
    getItem: k => (storageMap.has(String(k)) ? storageMap.get(String(k)) : null),
    setItem: (k, v) => storageMap.set(String(k), String(v)),
    removeItem: k => storageMap.delete(String(k)),
  };

  let statData = {
    元数据: { schema版本: 3, 卡版本: '0.18.0', 身份锁定: false, 最后更新: '' },
    世界: {
      作品ID: 'xb3',
      大版本: '异度之刃3',
      小版本: '异度之刃3 / 3.0',
      章节号: 2,
      章节名: '莫比乌斯',
      地点: { id: 'xb3-ch2', 显示名: '艾欧尼翁·亚艾提亚地方' },
      时间点: '0001-01-05 14:20',
      模式: '主线',
    },
    身份: { 姓名: '旅行者', 所在地点: '艾欧尼翁·亚艾提亚地方' },
    持有: {
      金钱: 1200,
      硬通货: { 诺彭金币: 5, 以太结晶: 12, 起源碎片: 10 },
      装备: {},
      背包: {},
      素材: {},
      资产: {},
    },
    能力: { 能力条目: {}, 当前限制: {} },
    剧情状态: {
      长期目标: '前往都市',
      当前事件: 'XB3-C2-E01',
      上一事件: 'XB3-C1-E03',
      当前节点: 'XB3-C2-N01',
      下一节点: 'XB3-C2-N02',
      上一节点: 'XB3-C1-N04',
      终止条件: '摆脱执政官追击',
      章节可推进: false,
      章节推进依据: '',
      剧情触发器: {},
      世界线变动: {},
      待处理事件: {},
      已完成角色事件: {},
    },
    控制: {
      详细角色上限: 2,
      自动切换世界书: true,
      跨作品启用: true,
      自由探索模式: false,
      后日谈模式: false,
      兽形情欲启用: false,
      世界书条目覆盖: {},
      手动固定详细角色: {},
    },
    角色状态: {
      'XB3-CHAR-MIO': {
        名称: '弥央',
        显示名: '弥央',
        身份: ['科维斯反抗者', '衔尾蛇'],
        当前在场: true,
        好感度: 45,
        _关系阶段: '友好信赖',
        信任度: 60,
        _信任阶段: '信任依托',
        情欲度: 12,
        _情欲阶段: '微动',
        性爱进行中: false,
        私密档案: { 性爱经验: '无', _总高潮次数: 3 },
        性爱日志: {
          'log-1': { 时间: '0001-01-03 22:00', 内容: '错误记录条目', 结果: '待清理', 高潮次数: 2 },
          'log-2': { 时间: '0001-01-04 23:10', 内容: '正常夜谈相拥', 结果: '温和安眠', 高潮次数: 1 },
        },
        身体资料: {},
        外观与衣着: {},
        视觉资源: {
          portraits: ['https://pic.91qubaobao.com/i/mio-p1.webp', 'https://pic.91qubaobao.com/i/mio-p2.webp'],
          avatars: ['https://pic.91qubaobao.com/i/mio-a1.webp'],
        },
      },
      'XB3-CHAR-SENA': {
        名称: '圣奈',
        显示名: '圣奈',
        当前在场: true,
        好感度: 30,
        信任度: 50,
        情欲度: 0,
        视觉资源: { portraits: ['https://static.wikia.nocookie.net/xenoblade/images/sena.png'] },
      },
      'XB3-CHAR-EUNIE': {
        名称: '优妮',
        显示名: '优妮',
        当前在场: false,
        好感度: 20,
        信任度: 35,
        情欲度: 0,
      },
      'XB3-CHAR-TAION': {
        名称: '泰恩',
        显示名: '泰恩',
        当前在场: false,
        好感度: 15,
        信任度: 40,
        情欲度: 0,
      },
    },
  };

  let worldbookEntries = [
    { uid: 101, comment: '[本体][XB3][角色·详]XB3-CHAR-MIO_弥央', keys: ['弥央', 'XB3-CHAR-MIO'], content: '弥央的详细档案内容 '.repeat(25), enabled: false, insertion_order: 10 },
    { uid: 102, comment: '[本体][XB3][角色·略]XB3-CHAR-MIO_弥央', keys: ['弥央', 'XB3-CHAR-MIO'], content: '弥央缩略档案', enabled: true, insertion_order: 11 },
    { uid: 201, comment: '[本体][XB3][角色·详]XB3-CHAR-SENA_圣奈', keys: ['圣奈', 'XB3-CHAR-SENA'], content: '圣奈详细档案 '.repeat(20), enabled: false, insertion_order: 12 },
    { uid: 202, comment: '[本体][XB3][角色·略]XB3-CHAR-SENA_圣奈', keys: ['圣奈', 'XB3-CHAR-SENA'], content: '圣奈缩略档案', enabled: true, insertion_order: 13 },
    { uid: 301, comment: '[本体][XB3][角色·详]XB3-CHAR-EUNIE_优妮', keys: ['优妮', 'XB3-CHAR-EUNIE'], content: '优妮详细档案 '.repeat(18), enabled: false, insertion_order: 14 },
    { uid: 302, comment: '[本体][XB3][角色·略]XB3-CHAR-EUNIE_优妮', keys: ['优妮', 'XB3-CHAR-EUNIE'], content: '优妮缩略档案', enabled: true, insertion_order: 15 },
    { uid: 401, comment: '[本体][XB3][角色·详]XB3-CHAR-TAION_泰恩', keys: ['泰恩', 'XB3-CHAR-TAION'], content: '泰恩详细档案 '.repeat(18), enabled: false, insertion_order: 16 },
    { uid: 402, comment: '[本体][XB3][角色·略]XB3-CHAR-TAION_泰恩', keys: ['泰恩', 'XB3-CHAR-TAION'], content: '泰恩缩略档案', enabled: true, insertion_order: 17 },
    { uid: 501, comment: '[本体][XB2][角色·详]XB2-CHAR-HOMURA_焰', keys: ['焰', 'XB2-CHAR-HOMURA'], content: '焰详细档案', enabled: false, insertion_order: 18 },
    { uid: 502, comment: '[本体][XB2][角色·略]XB2-CHAR-HOMURA_焰', keys: ['焰', 'XB2-CHAR-HOMURA'], content: '焰缩略档案', enabled: false, insertion_order: 19 },
    { uid: 5, comment: '[本体][XB2][角色·详]XB2-CHAR-PYRA-001_焰', keys: ['XB2-CHAR-PYRA-001', '焰'], content: '人物ID: XB2-CHAR-PYRA-001\n作品ID: xb2\n显示名: 焰', enabled: true, insertion_order: 401 },
    { uid: 104, comment: '[本体][XB2][角色·略]XB2-CHAR-PYRA-001_焰', keys: ['XB2-CHAR-PYRA-001', '焰'], content: '人物ID: XB2-CHAR-PYRA-001\n作品ID: xb2\n显示名: 焰', enabled: false, insertion_order: 401 },
    { uid: 21, comment: '[本体][XB2][角色·详]XB2-CHAR-MYTHRA-001_光', keys: ['XB2-CHAR-MYTHRA-001', '光'], content: '人物ID: XB2-CHAR-MYTHRA-001\n作品ID: xb2\n显示名: 光', enabled: false, insertion_order: 403 },
    { uid: 120, comment: '[本体][XB2][角色·略]XB2-CHAR-MYTHRA-001_光', keys: ['XB2-CHAR-MYTHRA-001', '光'], content: '人物ID: XB2-CHAR-MYTHRA-001\n作品ID: xb2\n显示名: 光', enabled: true, insertion_order: 403 },
    { uid: 51, comment: '[本体][XB2][角色·详]XB2-CHAR-PNEUMA-001_佩涅玛', keys: ['XB2-CHAR-PNEUMA-001', '佩涅玛'], content: '人物ID: XB2-CHAR-PNEUMA-001\n作品ID: xb2\n显示名: 佩涅玛', enabled: false, insertion_order: 407 },
    { uid: 150, comment: '[本体][XB2][角色·略]XB2-CHAR-PNEUMA-001_佩涅玛', keys: ['XB2-CHAR-PNEUMA-001', '佩涅玛'], content: '人物ID: XB2-CHAR-PNEUMA-001\n作品ID: xb2\n显示名: 佩涅玛', enabled: true, insertion_order: 407 },
    { uid: 1365, comment: '[异域][角色][详版]流浪骑士·卡提希娅', keys: ['卡提希娅', '流浪骑士'], content: '人物ID: GUEST-CHAR-CARTETHYIA-001\n作品ID: guest\n显示名: 卡提希娅', enabled: false, insertion_order: 420 },
    { uid: 1367, comment: '[异域][角色][略版]流浪骑士·卡提希娅', keys: ['卡提希娅', '流浪骑士'], content: '人物ID: GUEST-CHAR-CARTETHYIA-001\n作品ID: guest\n显示名: 卡提希娅', enabled: false, insertion_order: 421 },
    { uid: 1366, comment: '[异域][角色][详版]风潮之王·芙露德莉斯', keys: ['芙露德莉斯', '风潮之王'], content: '人物ID: GUEST-CHAR-FLEURDELYS-001\n作品ID: guest\n显示名: 芙露德莉斯', enabled: false, insertion_order: 422 },
    { uid: 1368, comment: '[异域][角色][略版]风潮之王·芙露德莉斯', keys: ['芙露德莉斯', '风潮之王'], content: '人物ID: GUEST-CHAR-FLEURDELYS-001\n作品ID: guest\n显示名: 芙露德莉斯', enabled: false, insertion_order: 423 },
    { uid: 1369, comment: '[异域][角色][详版]飞行雪绒·爱弥斯', keys: ['爱弥斯', '飞行雪绒'], content: '人物ID: GUEST-CHAR-AEMEATH-001\n作品ID: guest\n显示名: 爱弥斯', enabled: false, insertion_order: 424 },
    { uid: 1370, comment: '[异域][角色][略版]飞行雪绒·爱弥斯', keys: ['爱弥斯', '飞行雪绒'], content: '人物ID: GUEST-CHAR-AEMEATH-001\n作品ID: guest\n显示名: 爱弥斯', enabled: false, insertion_order: 425 },
    { uid: 1371, comment: '[异域][角色][详版]长航的星辉·爱弥斯·隧者兵装', keys: ['爱弥斯·隧者兵装', '隧者兵装'], content: '人物ID: GUEST-CHAR-AEMEATH-MECHA-001\n作品ID: guest\n显示名: 爱弥斯·隧者兵装', enabled: false, insertion_order: 426 },
    { uid: 1372, comment: '[异域][角色][略版]长航的星辉·爱弥斯·隧者兵装', keys: ['爱弥斯·隧者兵装', '隧者兵装'], content: '人物ID: GUEST-CHAR-AEMEATH-MECHA-001\n作品ID: guest\n显示名: 爱弥斯·隧者兵装', enabled: false, insertion_order: 427 },
    { uid: 1373, comment: '[异域][角色][详版]青溟剑主·叶瞬光', keys: ['叶瞬光', '青溟剑主'], content: '人物ID: GUEST-CHAR-YESHUNGUANG-001\n作品ID: guest\n显示名: 叶瞬光', enabled: false, insertion_order: 428 },
    { uid: 1374, comment: '[异域][角色][略版]青溟剑主·叶瞬光', keys: ['叶瞬光', '青溟剑主'], content: '人物ID: GUEST-CHAR-YESHUNGUANG-001\n作品ID: guest\n显示名: 叶瞬光', enabled: false, insertion_order: 429 },
    { uid: 1375, comment: '[异域][角色][详版]斩妄开天·叶瞬光·明心境', keys: ['叶瞬光·明心境', '明心境'], content: '人物ID: GUEST-CHAR-YESHUNGUANG-MINGXIN-001\n作品ID: guest\n显示名: 叶瞬光·明心境', enabled: false, insertion_order: 430 },
    { uid: 1376, comment: '[异域][角色][略版]斩妄开天·叶瞬光·明心境', keys: ['叶瞬光·明心境', '明心境'], content: '人物ID: GUEST-CHAR-YESHUNGUANG-MINGXIN-001\n作品ID: guest\n显示名: 叶瞬光·明心境', enabled: false, insertion_order: 431 },
    { uid: 1387, comment: '[异域][角色][详版]超电磁炮·御坂美琴', keys: ['御坂美琴', '超电磁炮'], content: '人物ID: GUEST-CHAR-MIKOTO-001\n作品ID: guest\n显示名: 御坂美琴\n年龄: 14岁（未成年）\n三维与罩杯: 胸围：不记录', enabled: false, insertion_order: 432 },
    { uid: 1388, comment: '[异域][角色][略版]超电磁炮·御坂美琴', keys: ['御坂美琴', '超电磁炮'], content: '人物ID: GUEST-CHAR-MIKOTO-001\n作品ID: guest\n显示名: 御坂美琴\n年龄: 14岁（未成年）', enabled: false, insertion_order: 433 },
    { uid: 1364, comment: '[本体][交互][mvu_plot]快捷行动选项', keys: [], content: 'quick options prompt', enabled: true, insertion_order: 1002 },
  ];

  const registeredScriptButtons = [];
  const registeredSlashCommands = {};

  const chat = [
    { is_user: true, mes: '准备出发吧。' },
    {
      is_user: false,
      swipe_id: 0,
      mes: '众人整装待发。<selection>\n1. 侦查前方谷地\n2. 和弥央确认补给\n3. <img src=x onerror=alert(1)>谨慎推进\n</selection>',
      variables: [{ stat_data: statData }],
    },
  ];
  const chatMetadata = { chat_id: 'test-chat-v019', variables: { stat_data: statData } };
  const eventHandlers = new Map();
  const injectedPromptsMap = new Map();
  const extPromptsMap = new Map();
  const hostListeners = new Map();
  let phoneUnread = 4;
  let phoneOpenedCount = 0;
  let blobSeq = 0;
  const revokedUrls = [];
  const fetchCalls = [];
  const toastrLog = [];

  const tavernEvents = {
    CHAT_CHANGED: 'CHAT_CHANGED',
    GENERATION_AFTER_COMMANDS: 'GENERATION_AFTER_COMMANDS',
    GENERATION_STARTED: 'GENERATION_STARTED',
    GENERATION_STOPPED: 'GENERATION_STOPPED',
    GENERATION_ENDED: 'GENERATION_ENDED',
    CHARACTER_MESSAGE_RENDERED: 'CHARACTER_MESSAGE_RENDERED',
    MESSAGE_UPDATED: 'MESSAGE_UPDATED',
    MESSAGE_SWIPED: 'MESSAGE_SWIPED',
    MESSAGE_EDITED: 'MESSAGE_EDITED',
    MESSAGE_DELETED: 'MESSAGE_DELETED',
    MESSAGE_SENT: 'MESSAGE_SENT',
    USER_MESSAGE_RENDERED: 'USER_MESSAGE_RENDERED',
  };

  function syncChatMvuVariables(nextStat) {
    chatMetadata.variables.stat_data = nextStat;
    for (const msg of chat) {
      if (msg && Array.isArray(msg.variables)) {
        msg.variables = [{ stat_data: nextStat }];
      }
    }
  }

  const mvuMock = {
    events: {
      VARIABLE_INITIALIZED: 'MVU_INIT',
      VARIABLE_UPDATE_ENDED: 'MVU_UPDATED',
    },
    getMvuData() {
      return { stat_data: statData };
    },
    async replaceMvuData(next) {
      statData = next.stat_data;
      syncChatMvuVariables(statData);
      return { stat_data: statData };
    },
    async updateMvuData(fn) {
      const box = { stat_data: structuredClone(statData) };
      await fn(box);
      statData = box.stat_data;
      syncChatMvuVariables(statData);
      return { stat_data: statData };
    },
  };

  class MockURL extends URL {}
  MockURL.createObjectURL = () => `blob:mock-${++blobSeq}`;
  MockURL.revokeObjectURL = url => { revokedUrls.push(url); };

  const host = {
    document: doc,
    innerWidth: 390,
    innerHeight: 844,
    HTMLImageElement: MockImage,
    HTMLElement: MockElement,
    Event: MockEvent,
    CustomEvent: MockEvent,
    Promise,
    MutationObserver: MockMutationObserver,
    localStorage,
    setTimeout,
    clearTimeout,
    confirm: () => true,
    tavern_events: tavernEvents,
    Mvu: mvuMock,
    URL: MockURL,
    URLSearchParams,
    fetch: async url => {
      fetchCalls.push(url);
      return {
        ok: true,
        status: 200,
        headers: { get: h => (String(h).toLowerCase() === 'content-type' ? 'image/webp' : '') },
        blob: async () => ({ size: 128, type: 'image/webp' }),
      };
    },
    toastr: {
      info: m => toastrLog.push(['info', m]),
      success: m => toastrLog.push(['success', m]),
      warning: m => toastrLog.push(['warning', m]),
      error: m => toastrLog.push(['error', m]),
    },
    __XBW_PHONE__: {
      getUnreadCount: () => phoneUnread,
      openPhone: () => { phoneOpenedCount += 1; },
    },
    addEventListener(type, fn) {
      if (!hostListeners.has(type)) hostListeners.set(type, new Set());
      hostListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      hostListeners.get(type)?.delete(fn);
    },
    dispatchEvent(ev) {
      for (const fn of [...(hostListeners.get(ev.type) || [])]) fn(ev);
    },
    SillyTavern: {
      getContext: () => ({
        chat,
        chatMetadata,
        characterId: 0,
        characters: [{ avatar: 'xbw.png', name: 'XenobladeWorld' }],
        saveMetadataDebounced() {},
        saveChatDebounced() {},
        saveChat: async () => {},
        saveWorldInfo: async () => {},
        updateWorldInfoList: async () => {},
        convertCharacterBook: b => b,
        createWorldBook: async () => {},
        setExtensionPrompt(id, text, pos, depth) {
          extPromptsMap.set(id, { text, pos, depth });
        },
        SlashCommandParser: { commands: registeredSlashCommands },
        registerSlashCommand(name, cb) {
          registeredSlashCommands[name] = cb;
        },
        extensionSettings: {},
      }),
    },
  };
  host.parent = host;
  host.window = host;

  function appendAiMessageDom(mesId, withStatusRoot = false) {
    const mes = doc.createElement('div');
    mes.className = 'mes';
    mes.setAttribute('is_user', 'false');
    mes.setAttribute('mesid', String(mesId));
    const textDiv = doc.createElement('div');
    textDiv.className = 'mes_text';
    if (withStatusRoot) {
      const root = doc.createElement('div');
      root.className = 'xbw-status-root';
      root.dataset.xbwLayout = 'v3';
      textDiv.append(root);
    }
    mes.append(textDiv);
    chatWrap.append(mes);
    return { mes, textDiv };
  }
  appendAiMessageDom(1, true);

  const ctx = vm.createContext({
    window: host,
    globalThis: undefined,
    document: doc,
    console,
    setTimeout,
    clearTimeout,
    URL: host.URL,
    fetch: host.fetch,
    Event: MockEvent,
    CustomEvent: MockEvent,
    MutationObserver: MockMutationObserver,
    HTMLImageElement: MockImage,
    HTMLElement: MockElement,
    localStorage,
    tavern_events: tavernEvents,
    Mvu: mvuMock,
    SillyTavern: host.SillyTavern,
    eventOn(name, fn) {
      if (!eventHandlers.has(name)) eventHandlers.set(name, []);
      eventHandlers.get(name).push(fn);
    },
    getCharData: () => ({
      avatar: 'xbw.png',
      name: 'XenobladeWorld',
      data: { character_book: { name: 'XenobladeWorld', entries: worldbookEntries } },
    }),
    getCharWorldbookNames: () => ({ primary: 'XenobladeWorld' }),
    getWorldbookNames: () => ['XenobladeWorld'],
    rebindCharWorldbooks: async () => {},
    createWorldbook: async () => {},
    createOrReplaceWorldbook: async () => {},
    waitGlobalInitialized: async () => {},
    Promise,
    getButtonEvent: name => `script_btn:${name}`,
    appendInexistentScriptButtons: specs => {
      for (const spec of specs || []) {
        if (!registeredScriptButtons.some(b => b.name === spec.name)) {
          registeredScriptButtons.push(spec);
        }
      }
    },
    getWorldbook: async () => structuredClone(worldbookEntries),
    updateWorldbookWith: async (_name, fn) => {
      worldbookEntries = fn(structuredClone(worldbookEntries));
      return worldbookEntries;
    },
    getVariables: () => ({ stat_data: statData }),
    replaceVariables: async () => {},
    injectPrompts(items) {
      for (const it of items) injectedPromptsMap.set(it.id, it);
    },
    uninjectPrompts(ids) {
      for (const id of ids) injectedPromptsMap.delete(id);
    },
    registerMacroLike: undefined,
  });
  ctx.globalThis = ctx;

  function emitEvent(name, ...args) {
    const list = eventHandlers.get(name) || [];
    for (const fn of list) fn(...args);
  }

  return {
    host,
    doc,
    ctx,
    chat,
    chatWrap,
    chatMetadata,
    sendArea,
    getSendBtnClicks: () => sendBtnClicks,
    getPhoneOpenedCount: () => phoneOpenedCount,
    setPhoneUnread: n => { phoneUnread = n; },
    // Read the active message, including direct host writes that never call the MVU mock.
    getStatData: () => chat.at(-1)?.variables?.[chat.at(-1)?.swipe_id ?? 0]?.stat_data ?? statData,
    setStatData: next => {
      statData = next;
      syncChatMvuVariables(next);
    },
    getWorldbookEntries: () => worldbookEntries,
    setWorldbookEntries: next => { worldbookEntries = next; },
    injectedPromptsMap,
    extPromptsMap,
    revokedUrls,
    fetchCalls,
    toastrLog,
    appendAiMessageDom,
    emitEvent,
    tavernEvents,
    mvuMock,
    registeredScriptButtons,
    registeredSlashCommands,
  };
}

const wait = ms => new Promise(r => setTimeout(r, ms));

function pendingSignal() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}

async function checkStateConsistency(code) {
  const env = createMockEnvironment();
  vm.runInContext(code, env.ctx);
  await wait(30);
  const api = env.host.__XBW_CONSOLE__;
  const id = 'XB2-CHAR-PYRA-001';
  const mythra = 'XB2-CHAR-MYTHRA-001';
  const state = env.getStatData();
  state.世界 = { 作品ID: 'xb2', 地点: { 显示名: '古拉港口' } };
  state.世界线 = {};
  state.身份 = { 年龄或外观年龄: 22 };
  state.控制 = { 兽形情欲启用: true };
  state.剧情状态 = { 待处理事件: { ['角色事件::' + id + '::aff_60']: '待触发', ['高潮事件::' + id]: '焰', 其他事件: '保留' } };
  state.角色状态 = {
    路人: { 显示名: '路人甲', 当前在场: true },
    [id]: { 当前在场: false, 所在地点: '旧城', 显示名: '焰', 当前形态: '焰', 好感度: 90.5, 情欲度: 100,
      外观与衣着: { 上装: '旅行雨衣', 外貌: '头发扎起' }, 身体资料: { 身高: '161cm' }, 战力基准: 'T1- 区域改写级' },
    [mythra]: { 当前在场: true, 显示名: '光', 好感度: 61 },
    a: { 当前在场: true, 即时状态: { 随行同伴: true } },
    b: { 当前在场: true, 当前关系标签: { 时空同伴: true } },
    c: { 当前在场: false, 好感度: -30.5 },
    d: { 当前在场: false, 生死状态: '阵亡' },
    e: { 当前在场: false, 即时状态: { 昏迷: true } },
  };
  env.setStatData(state);
  const get = () => env.getStatData();
  const role = () => get().角色状态[id];
  const save = () => api.commitMvuChanges(d => { d.stat_data.身份.姓名 = '普通保存'; });
  await save();
  await wait(50);
  assert.equal(role().外观与衣着.上装, '旅行雨衣');
  assert.equal(role().外观与衣着.外貌, '头发扎起');
  assert.equal(role().身体资料.身高, '161cm');
  assert.equal(role().战力基准, 'T1- 区域改写级');
  assert.equal(role()._关系阶段, '亲近');
  assert.equal(get().角色状态.c._关系阶段, '反感');
  const keys = Object.keys(get().剧情状态.待处理事件);
  assert.ok(keys.includes('其他事件'));
  assert.ok(!keys.some(k => k.includes(id)));
  assert.ok(keys.includes('角色事件::' + mythra + '::aff_60'));
  for (const dead of ['d','e']) assert.equal((await api.setCharacterPresence(dead, true)).ok, false);
  assert.equal((await api.setCharacterPresence(id, true)).ok, true);
  assert.equal(role().所在地点, '古拉港口');
  assert.equal(role().即时状态.随行同伴, true);
  assert.ok(get().剧情状态.待处理事件['高潮事件::' + id]);
  assert.equal((await api.setCharacterPresence('c', true)).limitReached, true);
  assert.equal((await api.setCharacterPresence(id, false)).ok, true);
  assert.equal(role().所在地点, '据点待命');
  assert.equal(role().即时状态.据点待命, true);
  assert.ok(!Object.keys(get().剧情状态.待处理事件).some(k => k.includes(id)));
  assert.equal((await api.setCharacterPresence('c', true)).ok, true);
  const hard = ['XB2-CHAR-NIA-001','XBX-CHAR-TATSU-001','FC-CHAR-TEELAN-001','GUEST-CHAR-MIKOTO-001','XB2-BLADE-ELECTRA-001','XB2-BLADE-URSULA-001'];
  await api.commitMvuChanges(d => {
    const st = d.stat_data;
    for (const key of [...hard,'XB3-CHAR-NIA-001']) st.角色状态[key] = { 当前在场: true, 情欲度: 100 };
    st.角色状态.c.好感度 = 91;
  });
  assert.equal(get().角色状态.c._关系阶段, '亲密');
  for (const key of hard) {
    assert.equal(get().角色状态[key].情欲度, 0, key);
    assert.ok(!get().剧情状态.待处理事件['高潮事件::' + key]);
  }
  assert.equal(get().角色状态['XB3-CHAR-NIA-001'].情欲度, 100);
  for (const [age,hero] of [[15,''],[22,'XB2-CHAR-REX-001']]) {
    await api.commitMvuChanges(d => {
      const st = d.stat_data;
      st.身份.年龄或外观年龄 = age;
      st.世界线.扮演原著主角ID = hero;
      st.角色状态[mythra].情欲度 = 100;
    });
    assert.equal(get().角色状态[mythra].情欲度, 0);
    assert.ok(api.getCharacterModels(get()).find(r => r.id === mythra).desireLocked);
    assert.ok(!Object.keys(get().剧情状态.待处理事件).some(k => k.startsWith('高潮事件::')));
  }
  api.destroy?.();
}

async function checkWriteGuards(code, openingFirst = false) {
  const env = createMockEnvironment();
  const start = pendingSignal();
  const finish = pendingSignal();
  const native = env.host.Mvu.replaceMvuData;
  let pause = false;
  env.host.Mvu.replaceMvuData = async (...args) => {
    if (!pause) return native(...args);
    start.resolve();
    await finish.promise;
    if (openingFirst) return true; // Also exercise late native success before the opening bridge mirrors to the host.
    throw new Error('模拟宿主切档时拒写');
  };
  if (openingFirst) {
    vm.runInContext(fs.readFileSync(OPENING_JS_PATH, 'utf8'), env.ctx);
    await wait(10);
    assert.equal(env.host.Mvu.__xbwHostBridgeInstalled, true);
  }
  vm.runInContext(code, env.ctx);
  await wait(30);
  const api = env.host.__XBW_CONSOLE__;
  const first = env.chat[1];
  const change = draft => { draft.stat_data.持有 = { 金钱: 887766 }; };
  pause = true;
  const pending = api.commitMvuChanges(change);
  await start.promise;
  let ran = false;
  const queued = api.commitMvuChanges(() => { ran = true; });
  const outcomes = Promise.allSettled([pending, queued]);
  env.chatMetadata.chat_id = 'second-chat';
  env.chat[1] = structuredClone(first);
  const untouched = JSON.stringify(env.chat[1]);
  finish.resolve();
  const results = await outcomes;
  assert.equal(JSON.stringify(env.chat[1]) === untouched, true, 'failed native write cannot fall back to a different chat');
  assert.equal(ran, false, 'pending queue must not follow the current chat');
  assert.ok(results.every(x => x.status === 'rejected' && /已切换/.test(x.reason.message)));
  pause = false;
  const msg = env.chat[1];
  msg.variables.push(structuredClone(msg.variables[0]));
  const original = JSON.stringify(msg.variables);
  await assert.rejects(api.commitMvuChanges(async draft => {
    change(draft);
    await Promise.resolve();
    msg.swipe_id = 1;
  }), /已切换/);
  assert.equal(JSON.stringify(msg.variables) === original, true);
  await assert.rejects(api.commitMvuChanges(() => { env.chat[1] = structuredClone(msg); }), /已切换/);
  const increment = draft => { draft.stat_data.持有.金钱 += 1; };
  await api.commitMvuChanges(change);
  await Promise.all([api.commitMvuChanges(increment), api.commitMvuChanges(increment)]);
  assert.equal(api.getMvuSnapshot().data.stat_data.持有.金钱, 887768, 'a stable queue re-reads the preceding commit');
}

async function checkWorldbookGuards(code) {
  const env = createMockEnvironment();
  const context = env.host.SillyTavern.getContext();
  env.host.SillyTavern.getContext = () => context;
  let binding = { primary: 'XenobladeWorld', additional: ['我的补充书'] };
  let names = [binding.primary, ...binding.additional];
  let writes = 0, creates = 0, binds = 0;
  let entries = [{ comment: '本地修改', content: '保留我的内容' }];
  env.ctx.getWorldbookNames = () => names.slice();
  env.ctx.getCharWorldbookNames = () => binding;
  env.ctx.getWorldbook = async () => structuredClone(entries);
  env.ctx.rebindCharWorldbooks = async (_, next) => { binds++; binding = next; };
  env.ctx.createOrReplaceWorldbook = async () => { throw new Error('不允许覆盖式创建'); };
  env.ctx.createWorldbook = async name => { creates++; names.push(name); entries = []; return true; };
  context.saveWorldInfo = async (_, data) => { writes++; entries = data.entries; };
  vm.runInContext(code, env.ctx);
  await wait(30);
  const api = env.host.__XBW_CONSOLE__;
  assert.equal(writes, 0, 'boot must preserve an edited worldbook');
  assert.equal(binds, 0);
  binding.primary = '';
  const read = env.ctx.getWorldbook;
  env.ctx.getWorldbook = async () => { throw new Error('稍后重试'); };
  assert.equal(await api.ensureBoundWorldbook(), '');
  assert.equal(writes + binds, 0);
  env.ctx.getWorldbook = read;
  assert.equal(await api.ensureBoundWorldbook(), '', 'an unrelated same-name book cannot be auto-bound');
  assert.equal(writes + binds, 0);
  entries = env.ctx.getCharData().data.character_book.entries;
  assert.equal(await api.ensureBoundWorldbook(), 'XenobladeWorld');
  assert.equal(writes, 0);
  assert.deepEqual([...binding.additional], ['我的补充书']);
  binding.primary = '';
  names = ['我的补充书', 'XenobladeWorld 备份'];
  await Promise.all([api.ensureBoundWorldbook(), api.ensureBoundWorldbook()]);
  assert.equal(creates, 1);
  assert.equal(writes, 1);
  assert.equal(binding.primary, 'XenobladeWorld');
  assert.deepEqual([...binding.additional], ['我的补充书']);
  const total = writes + binds;
  binding.primary = '';
  names = ['我的补充书'];
  env.ctx.createWorldbook = async name => { names.push(name); return false; };
  assert.equal(await api.ensureBoundWorldbook(), '');
  assert.equal(writes + binds, total, 'another writer won creation, never populate their book');
}

async function checkEquipmentGuards(code) {
  const env = createMockEnvironment();
  vm.runInContext(code, env.ctx);
  await wait(30);
  const api = env.host.__XBW_CONSOLE__;
  for (const owner of ['__player__', 'test-npc']) {
    const st = structuredClone(env.getStatData());
    st.角色状态 ??= {};
    const bag = owner === '__player__' ? (st.持有 ??= {}) : (st.角色状态[owner] = { 背包: {} }).背包;
    bag.装备 = { ring: { 显示名: '银环', 数量: 1, 已装备: true } };
    bag.背包 = { ring: { 显示名: '银环', 数量: 2 }, extra: { 显示名: '银环', 数量: 3 } };
    env.setStatData(st);
    const before = JSON.stringify(st);
    for (const src of ['装备', '背包', '']) assert.equal(await api.toggleInventoryItemEquipped(owner, 'ring', src), false);
    assert.equal(await api.toggleInventoryItemEquipped(owner, 'extra', '装备'), false);
    assert.equal(await api.toggleInventoryItemEquipped(owner, 'extra', '素材'), false);
    assert.equal(JSON.stringify(env.getStatData()) === before, true);
    const rows = owner === '__player__' ? api.buildPlayerInventoryBuckets(bag) : api.buildNpcInventoryBuckets(st.角色状态[owner]);
    assert.equal(rows.all.length, 3, 'distinct ids or source groups cannot hide each other');
    assert.equal(await api.toggleInventoryItemEquipped(owner, 'extra', '背包'), true);
    assert.equal(await api.toggleInventoryItemEquipped(owner, 'extra', '背包'), false);
    assert.equal(await api.toggleInventoryItemEquipped(owner, 'extra', '装备'), true);
    const after = env.getStatData();
    const now = owner === '__player__' ? after.持有 : after.角色状态[owner].背包;
    assert.equal(now.背包.extra.数量, 3);
    assert.equal(now.装备.ring.数量, 1);
    assert.equal(now.背包.ring.数量, 2);
  }
}

async function checkFormSaveLatency(code, openingFirst) {
  const env = createMockEnvironment();
  const id = 'GUEST-CHAR-AEMEATH-001', nia = 'XB2-CHAR-NIA-001';
  const original = env.getStatData();
  original.角色状态 = {
    [id]: { 显示名: '爱弥斯', 当前形态: '爱弥斯', 当前在场: true, 好感度: 75, 信任度: 90 },
    [nia]: { 显示名: '尼娅', 当前在场: true, 好感度: 59 },
  };
  env.setStatData(original);
  if (openingFirst) vm.runInContext(fs.readFileSync(OPENING_JS_PATH, 'utf8'), env.ctx);
  vm.runInContext(code, env.ctx);
  await wait(100);
  const api = env.host.__XBW_CONSOLE__, root = env.doc.querySelector('.xbw-status-root');
  const active = () => env.chat[1].variables[0].stat_data.角色状态[id];
  const oldContext = env.host.SillyTavern.getContext;
  const gate = pendingSignal();
  let saves = 0;
  const delayedSave = () => { saves++; return gate.promise; };
  env.host.SillyTavern.getContext = () => ({
    ...oldContext(), saveChatDebounced: openingFirst ? undefined : delayedSave, saveChat: delayedSave,
  });
  if (!openingFirst) {
    const get = env.host.Mvu.getMvuData;
    env.host.Mvu.getMvuData = option => structuredClone(get(option));
  }
  const before = structuredClone(env.chat[1].variables[0]);
  env.chat[1].variables.push(structuredClone(before));
  const click = async selector => {
    const b = root.querySelector(selector);
    assert.ok(b, selector);
    b.click();
    await wait(25);
  };
  const roundTrip = async (formId, name) => {
    await click('[data-form-id="' + formId + '"]');
    const check = () => {
      assert.equal(root.querySelector('[data-form-id="' + formId + '"]').getAttribute('aria-pressed'), 'true', 'Show the new form before the pending save returns');
      assert.equal(active().当前形态, name);
      assert.equal(api.getCharacterFormState(id).activeFormId, formId);
      assert.equal(root.querySelector('[data-field="portrait"]').dataset.xbwSource, api.getGuestRegistry()[id].forms[formId].portraitUrl);
    };
    check();
    await click('[data-character-id="' + nia + '"]');
    await click('[data-character-id="' + id + '"]');
    check();
  };
  try {
    root.dataset.characterId = id;
    api.refreshStatusBars(null, { forceRender: true });
    await roundTrip('aemeath_mecha', '爱弥斯·隧者兵装');
    await roundTrip('aemeath', '爱弥斯');
    assert.ok(saves >= 2);
    gate.resolve();
    await wait(50);
    assert.equal(active().当前形态, '爱弥斯');
    assert.equal(active().好感度, 75);
    assert.equal(active().信任度, 90);
    assert.deepEqual(env.chat[1].variables[1], before, 'Do not touch another swipe');
    assert.equal(env.getWorldbookEntries().find(e => e.uid === 1369).enabled, true);
    assert.equal(env.getWorldbookEntries().find(e => e.uid === 1371).enabled, false);
  } finally {
    gate.resolve();
    env.host.SillyTavern.getContext = oldContext;
    api.destroy?.();
  }
}

async function checkFormRoundTrips(code) {
  const env = createMockEnvironment();
  const id = 'GUEST-CHAR-CARTETHYIA-001';
  const state = env.getStatData();
  state.角色状态 = { [id]: { 当前形态: '卡提希娅', 显示名: '卡提希娅', 当前在场: true, 好感度: 33, 已知信息: { 约定: '码头见' } } };
  env.setStatData(state);
  const entries = env.getWorldbookEntries();
  for (const uid of [1365, 1366]) {
    const dir = path.join(ROOT, 'src/worldbook/guest/char-pro');
    const file = fs.readdirSync(dir).find(n => n.startsWith(uid + '_'));
    entries.find(e => e.uid === uid).content = fs.readFileSync(path.join(dir, file), 'utf8');
  }
  env.setWorldbookEntries(entries);
  vm.runInContext(code, env.ctx);
  await wait(70);
  const api = env.host.__XBW_CONSOLE__;
  const model = () => api.getCharacterModels(env.getStatData()).find(c => c.id === id);
  const actions = () => JSON.stringify(model().ability);
  const blocked = pendingSignal(), started = pendingSignal();
  try {
    await api.refreshCharacterProfiles(true);
    const base = actions();
    const originalWrite = env.ctx.updateWorldbookWith;
    let gate = true;
    env.ctx.updateWorldbookWith = async (...args) => {
      if (gate) { gate = false; started.resolve(); await blocked.promise; }
      return originalWrite(...args);
    };
    const first = api.switchCharacterForm(id, 'fleurdelys');
    await Promise.race([started.promise, wait(800).then(() => { if (gate) throw Error('no form book sync'); })]);
    assert.ok(actions().includes('看潮怒风哮之刃') && actions() !== base, 'Use the active form ability source');
    assert.ok(model().knownInformation.身份资料.includes('执掌风与潮汐'));
    assert.equal(model().knownInformation.约定, '码头见');
    const back = api.switchCharacterForm(id, 'cartethyia');
    await wait(25);
    assert.equal(api.getCharacterFormState(id).activeFormId, 'cartethyia', 'Return without waiting for the first book write');
    blocked.resolve();
    assert.equal((await first).superseded, true);
    assert.ok((await back).ok);
    assert.equal(actions(), base);
    assert.equal(model().affection, 33);
    assert.equal(env.getWorldbookEntries().find(e => e.uid === 1365).enabled, true);
    assert.equal(env.getWorldbookEntries().find(e => e.uid === 1366).enabled, false);
    const mech = 'GUEST-CHAR-AEMEATH-001';
    const old = env.getStatData();
    old.角色状态[mech] = { 当前形态: '隧者兵装', 身体资料: { 身高: '163cm（悬浮机甲足具时视觉约168cm）' },
      外观与衣着: { 饰品: '手写的蓝色标记' } };
    const m = api.getCharacterModels(old).find(c => c.id === mech);
    assert.equal(m.body.身高, '机体高度未标定');
    assert.equal(m.outfit.饰品, '手写的蓝色标记');
    assert.match(m.outfit.外貌, /青蓝面甲/);
    const storyId = '爱弥斯（隧者兵装）';
    old.角色状态 = { [storyId]: { 显示名: '爱弥斯·隧者兵装', 当前形态: '隧者兵装', 好感度: 75, 信任度: 90 } };
    env.setStatData(old);
    assert.equal(api.getCharacterFormState(storyId, old).activeFormId, 'aemeath_mecha');
    const revert = await api.switchCharacterForm(storyId, 'aemeath', { expectedRoleId: mech });
    assert.ok(revert.ok, revert.reason);
    assert.equal(env.getStatData().角色状态[storyId].当前形态, '爱弥斯');
    assert.equal(env.getStatData().角色状态[storyId].信任度, 90);
    assert.equal(env.getStatData().角色状态[mech], undefined);
    assert.equal((await api.switchCharacterForm(storyId, 'aemeath_mecha', { expectedRoleId: id })).ok, false);
    assert.ok((await api.switchCharacterForm(storyId, 'aemeath_mecha')).ok);
    assert.equal(env.getStatData().角色状态[storyId].好感度, 75);
    assert.equal(env.getStatData().角色状态[storyId].当前形态, '爱弥斯·隧者兵装');
    assert.match(code, /img\[data-xbw-half="true"\]\{object-fit:contain/);
    assert.doesNotMatch(code, /img\[data-xbw-half="true"\]\{object-fit:cover/);
  } finally {
    blocked.resolve();
    api.destroy?.();
  }
}

async function run() {
  const html = fs.readFileSync(STATUS_HTML_PATH, 'utf8');
  const code = fs.readFileSync(CONSOLE_JS_PATH, 'utf8');
  const scriptsIndex = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/scripts/index.json'), 'utf8'));
  const consoleScriptMeta = scriptsIndex.scripts.find(e => e.contentFile === '02-XBW_Console.js');

  // 1. Static HTML/CSS/Safety Assertions
  assert.ok(!/\.innerHTML\s*=|\.outerHTML\s*=|insertAdjacentHTML/.test(code), '02-XBW_Console.js must have zero innerHTML/outerHTML writes');
  assert.ok(!/\beval\s*\(|new\s+Function\s*\(/.test(code), '02-XBW_Console.js must not call eval/new Function');
  assert.ok(html.includes('data-swipe-ignore="true"'), '01-status-ui.html must include data-swipe-ignore="true"');
  assert.ok(html.includes('char-portrait-layer-prev') && html.includes('char-portrait-layer'), '01-status-ui.html must include dual-layer portrait nodes');
  assert.ok(html.includes('data-xbw-status-action="open-phone"') && html.includes('data-field="phoneUnreadBadge"'), '01-status-ui.html must include Dock phone button + unread badge');
  assert.ok(!html.includes('data-xbw-status-action="open-plot"') && !html.includes('data-xbw-status-action="open-worldbook"') && !html.includes('data-xbw-status-action="toggle-float"'), '01-status-ui.html topbar must NOT include cluttered plot/worldbook/float buttons');
  assert.ok(!html.includes('data-field="actionOptionsCard"'), '01-status-ui.html must NOT embed mid-statusbar inline actionOptionsCard');
  assert.ok(html.includes('data-xbw-status-action="open-options-drawer"'), '01-status-ui.html must include lightweight bottom options drawer pill');
  assert.ok(consoleScriptMeta?.entry?.button?.buttons?.some(b => b.name === '快捷选项' && b.visible === true), 'src/scripts/index.json must declare visible 快捷选项 script button');
  assert.ok(html.includes('data-xbw-micro-edit="location"') && html.includes('data-xbw-micro-edit="time"') && html.includes('data-xbw-micro-edit="affection"'), '01-status-ui.html must include micro-edit triggers');
  assert.ok(code.includes('.xbw-status-portrait-image[hidden]') && code.includes('display:none!important'), 'Portrait CSS must enforce display:none!important on [hidden]');
  assert.ok(code.includes('.char-portrait-layer-prev') && code.includes('.char-portrait-layer') && !code.includes('xbw-status-portrait-image.char-portrait-layer{position:relative'), 'Both portrait layers must use position:absolute');
  assert.ok(code.includes('@media (hover:hover)') && code.includes('@media (hover:none) and (pointer:coarse)') && code.includes('@media (max-width:560px)') && code.includes('@media (max-width:440px)') && code.includes('prefers-reduced-motion'), '02-XBW_Console.js must include full mobile & reduced-motion media queries');

  const env = createMockEnvironment();
  vm.runInContext(code, env.ctx, { filename: '02-XBW_Console.js' });
  await wait(30);

  const api = env.host.__XBW_CONSOLE__;
  assert.ok(api, 'HOST.__XBW_CONSOLE__ must be mounted');

  // 2. SwipeFirewall & Horizontal/Vertical Touch Propagation
  const statusRoot = env.doc.querySelector('.xbw-status-root');
  assert.ok(statusRoot, 'statusRoot should be hydrated in reply 1');
  assert.equal(statusRoot.getAttribute('data-swipe-ignore'), 'true', 'statusRoot has data-swipe-ignore=true');

  let parentTouchMoveCalls = 0;
  let parentSwipeCalls = 0;
  env.chatWrap.addEventListener('touchmove', () => { parentTouchMoveCalls += 1; });
  env.chatWrap.addEventListener('swiperight', () => { parentSwipeCalls += 1; });

  const ts = new env.host.Event('touchstart', { bubbles: true, cancelable: true, touches: [{ identifier: 1, clientX: 200, clientY: 120 }] });
  statusRoot.dispatchEvent(ts);
  const tmHoriz = new env.host.Event('touchmove', { bubbles: true, cancelable: true, touches: [{ identifier: 1, clientX: 140, clientY: 124 }] });
  statusRoot.dispatchEvent(tmHoriz);
  assert.equal(parentTouchMoveCalls, 0, 'horizontal touchmove inside statusRoot must NOT bubble to parent chat container');

  const ts2 = new env.host.Event('touchstart', { bubbles: true, cancelable: true, touches: [{ identifier: 2, clientX: 200, clientY: 120 }] });
  statusRoot.dispatchEvent(ts2);
  const tmVert = new env.host.Event('touchmove', { bubbles: true, cancelable: true, touches: [{ identifier: 2, clientX: 202, clientY: 190 }] });
  statusRoot.dispatchEvent(tmVert);
  assert.equal(parentTouchMoveCalls, 1, 'vertical touchmove should still bubble for page scrolling');

  statusRoot.dispatchEvent(new env.host.Event('swiperight', { bubbles: true, cancelable: true }));
  assert.equal(parentSwipeCalls, 0, 'swiperight event inside statusRoot must be intercepted by SwipeFirewall');

  // 3. Dock Unread Badge + Event Sync + Open Panel + GetActiveContext
  const badge = statusRoot.querySelector('[data-field="phoneUnreadBadge"]');
  assert.ok(badge && badge.textContent === '4' && !badge.hidden, 'Dock badge must display initial unread count 4');
  env.setPhoneUnread(9);
  env.host.dispatchEvent(new env.host.Event('xbw:phone-unread', { detail: { count: 9 } }));
  assert.equal(badge.textContent, '9', 'xbw:phone-unread updates Dock badge');

  const phoneDockBtn = statusRoot.querySelector('[data-xbw-status-action="open-phone"]');
  phoneDockBtn.click();
  assert.equal(env.getPhoneOpenedCount(), 1, 'Clicking Dock phone button invokes HOST.__XBW_PHONE__.openPhone()');

  const activeCtx = api.getActiveContext();
  assert.equal(activeCtx.workId, 'xb3');
  assert.equal(activeCtx.chapterId, 2);
  assert.ok(activeCtx.inSceneNames.includes('弥央'));

  assert.equal(api.openPanel('__proto__').ok, false, 'openPanel rejects prototype pollution keys');
  assert.equal(api.openPanel('settings').ok, true, 'openPanel("settings") opens settings overlay');
  await wait(30);
  assert.ok(env.doc.getElementById('xbw-portrait-cache-progress'), 'Settings tab renders #xbw-portrait-cache-progress');
  env.doc.querySelector('#xbw-console-overlay .xbw-console-close')?.click();

  // 4. Portrait Height Slider + Prewarm (Zero-CORS guard) + Dual-Layer Crossfade
  assert.equal(api.setPortraitHeight(520), 520);
  assert.equal(statusRoot.style['--xbw-portrait-height'], '520px');
  assert.equal(api.setPortraitHeight(9999), 760, 'Height clamped to max 760px');

  const portraitImg = statusRoot.querySelector('[data-field="portrait"]');
  const prevLayer = statusRoot.querySelector('.char-portrait-layer-prev');
  assert.ok(portraitImg && prevLayer, 'Dual-layer portrait elements exist');

  // Switch portrait image cleanly twice to verify eager loading, crossfade prev-layer + blob cache retention
  api.setStatusImage(portraitImg, 'https://pic.91qubaobao.com/i/mio-p1.webp', '弥央1');
  await wait(30);
  assert.equal(portraitImg.loading, 'eager', 'Portrait loading stays eager');
  api.setStatusImage(portraitImg, 'https://pic.91qubaobao.com/i/mio-p2.webp', '弥央2');
  await wait(30);
  assert.equal(portraitImg.loading, 'eager', 'Portrait loading stays eager after crossfade');
  assert.ok(portraitImg.classList.contains('is-crossfade-in') || prevLayer.classList.contains('is-fading-out'), 'Dual-layer crossfade classes activated on portrait switch');

  // Ensure prewarm sees portrait URLs by seeding character customVisualConfig via chatMetadata
  env.chatMetadata.xbw_custom_visuals_v1 = {
    version: 1,
    updatedAt: Date.now(),
    characters: {
      mio: {
        portraits: [{ id: 'p1', url: 'https://pic.91qubaobao.com/i/mio-p1.webp' }],
        avatars: [{ id: 'a1', url: 'https://pic.91qubaobao.com/i/mio-a1.webp' }],
      },
      sena: {
        portraits: [{ id: 'p2', url: 'https://static.wikia.nocookie.net/xenoblade/images/sena.png' }],
      },
    },
    background: { items: [], scrim: 48, fit: 'cover' },
  };
  await api.syncCustomVisualConfigFromHost({ mirrorIfNewer: true });

  const progressEvents = [];
  const prewarmRes = await api.prewarmPartyPortraits({
    onProgress: p => progressEvents.push(p),
  });
  assert.ok(prewarmRes.done === prewarmRes.total && prewarmRes.okCount >= 1, 'Party portraits prewarm completes cleanly');
  assert.ok(env.fetchCalls.every(u => !/^https?:\/\/static\.wikia\.nocookie\.net\//i.test(u)), 'Zero-CORS: bare static.wikia.nocookie.net must NOT be fetched');
  assert.ok(progressEvents.length >= 2, 'Prewarm emits progress callbacks');

  // 5. Floating Capsule HUD
  api.toggleFloatingStatusHud(true);
  const floatHud = env.doc.getElementById('xbw-statusbar-float');
  assert.ok(floatHud, 'Float HUD mounts when toggled ON');
  api.toggleFloatingStatusHud(false);
  assert.equal(env.doc.getElementById('xbw-statusbar-float'), null, 'Float HUD unmounts when toggled OFF');

  // 6. Quick Action Options Drawer (<xbw_options> + <selection>) + XSS Defense + Worldbook Sync
  const optsXbw = api.parseActionOptionsFromText('叙事正文\n<xbw_options>\n1. 调查古老石碑\n2. 和焰商讨路线\n3. <script>alert(1)</script>测试XSS\n</xbw_options>');
  assert.equal(optsXbw.length, 3, 'Extracts 3 options from <xbw_options>');
  assert.equal(optsXbw[0].text, '调查古老石碑');
  const optsSel = api.parseActionOptionsFromText('叙事正文\n<selection>\n1. 深入遗迹\n2. 联系同伴\n</selection>');
  assert.equal(optsSel.length, 2, 'Remains backward-compatible with <selection>');

  // Verify lightweight bottom pill is shown when enabled & options exist
  const optsPill = statusRoot.querySelector('[data-xbw-status-action="open-options-drawer"]');
  assert.ok(optsPill && !optsPill.hidden, 'Conditional options pill is visible when enabled and options exist');
  assert.equal(statusRoot.querySelector('[data-field="actionOptionsCard"]'), null, 'Legacy inline actionOptionsCard must not exist');

  // Trigger via TavernHelper script button '快捷选项'
  assert.ok(env.registeredScriptButtons.some(b => b.name === '快捷选项'), 'registerTavernHelperButtons registers 快捷选项');
  assert.equal(typeof env.registeredSlashCommands['xbw-options'], 'function', 'Slash command /xbw-options registered');
  env.emitEvent('script_btn:快捷选项');
  await wait(30);
  const drawerOverlay = env.doc.getElementById('xbw-console-overlay');
  assert.ok(drawerOverlay && drawerOverlay.classList.contains('is-options-drawer'), 'Clicking 快捷选项 opens bottom-sheet drawer');
  assert.equal(drawerOverlay.querySelectorAll('.xbw-opt-card').length, 3, 'Drawer renders 3 option cards');
  assert.equal(drawerOverlay.querySelector('.xbw-opt-drawer-list').querySelectorAll('img, script').length, 0, 'XSS payload must not create executable DOM elements');

  // Toggle OFF in drawer -> syncs worldbook uid 1364 enabled=false & hides bottom pill
  const drawerToggle = [...drawerOverlay.querySelectorAll('button')].find(b => b.dataset.action === 'toggle-action-options');
  assert.ok(drawerToggle, 'Drawer exposes real toggle switch');
  drawerToggle.click();
  await wait(30);
  assert.equal(env.getWorldbookEntries().find(e => e.uid === 1364).enabled, false, 'Disabling options disables [本体][交互][mvu_plot]快捷行动选项 in worldbook');
  assert.equal(optsPill.hidden, true, 'Disabling options hides lightweight bottom pill');
  assert.ok(drawerOverlay.querySelector('.xbw-opt-drawer-disabled'), 'Disabled drawer renders guidance + 1-click re-enable button');

  // Re-enable from disabled banner -> restores worldbook & shows pill
  const reenableBtn = [...drawerOverlay.querySelectorAll('button')].find(b => b.dataset.action === 'enable-action-options');
  reenableBtn.click();
  await wait(30);
  assert.equal(env.getWorldbookEntries().find(e => e.uid === 1364).enabled, true, 'Re-enabling options restores worldbook entry');
  assert.equal(optsPill.hidden, false, 'Re-enabling restores lightweight bottom pill');

  // Cumulative append-to-composer scenarios (empty, non-empty without \n, non-empty with \n, multi-click accumulation + drawer stays open + close preserves draft)
  let composerInputEvents = 0;
  let composerChangeEvents = 0;
  let lastSelectionRange = null;
  env.sendArea.addEventListener('input', () => { composerInputEvents += 1; });
  env.sendArea.addEventListener('change', () => { composerChangeEvents += 1; });
  Object.defineProperty(env.sendArea, 'scrollHeight', { value: 240, configurable: true });
  env.sendArea.scrollTop = 0;
  env.sendArea.setSelectionRange = (s, e) => { lastSelectionRange = [s, e]; };

  // (1) Empty or whitespace-only -> no leading newline
  env.sendArea.value = '   \n  ';
  const fillBtns = [...drawerOverlay.querySelectorAll('[data-xbw-option-action="fill"]')];
  assert.ok(fillBtns.length >= 2, 'Drawer renders fill buttons for cumulative selection');
  fillBtns[0].click();
  assert.equal(env.sendArea.value, '侦查前方谷地', 'Whitespace-only input gets replaced cleanly without leading newline');
  assert.ok(env.doc.getElementById('xbw-console-overlay'), 'Drawer remains open after clicking 填入输入框 for multi-select');
  assert.ok(fillBtns[0].textContent.includes('已追加'), 'Button displays lightweight appended feedback state');
  assert.equal(composerInputEvents, 1, 'input event dispatched');
  assert.equal(composerChangeEvents, 1, 'change event dispatched');
  assert.deepEqual(lastSelectionRange, ['侦查前方谷地'.length, '侦查前方谷地'.length], 'Cursor positioned at end of input');
  assert.equal(env.sendArea.scrollTop, 240, 'Textarea scrolled to bottom');
  const feedbackEl = drawerOverlay.querySelector('[data-field="drawerFeedback"]');
  assert.ok(feedbackEl && !feedbackEl.hidden && feedbackEl.textContent.includes('继续点选累计'), 'Drawer shows cumulative feedback banner');

  // (4) Multi-click second option accumulates with \n while preserving first line
  fillBtns[1].click();
  assert.equal(env.sendArea.value, '侦查前方谷地\n和弥央确认补给', 'Second click appends on new line without clearing previous text');

  // (2) Existing handwritten draft without trailing \n -> keeps exact draft + single \n + option
  env.sendArea.value = '我先观察四周环境';
  const r2 = api.appendToComposerInput('检查周围的以太醚柱');
  assert.equal(r2.ok, true);
  assert.equal(env.sendArea.value, '我先观察四周环境\n检查周围的以太醚柱', 'Preserves existing handwritten text and adds a single newline');

  // (3) Existing draft already ending with \n -> does NOT stack duplicate blank lines
  env.sendArea.value = '我先观察四周环境\n';
  const r3 = api.appendToComposerInput('顺便检查补给');
  assert.equal(r3.ok, true);
  assert.equal(env.sendArea.value, '我先观察四周环境\n顺便检查补给', 'Does not stack duplicate blank lines when input already ends with newline');

  // Closing drawer never clears or modifies accumulated input text
  drawerOverlay.querySelector('[data-action="close"]')?.click();
  assert.equal(env.doc.getElementById('xbw-console-overlay'), null, 'Closing drawer dismisses overlay');
  assert.equal(env.sendArea.value, '我先观察四周环境\n顺便检查补给', 'Closing drawer must preserve accumulated composer content');

  // Re-open and test direct send
  env.emitEvent('script_btn:快捷选项');
  await wait(30);
  const drawerOverlay2 = env.doc.getElementById('xbw-console-overlay');
  env.sendArea.value = '';
  const sendOptBtn = drawerOverlay2.querySelector('[data-xbw-option-action="send"]');
  sendOptBtn.click();
  assert.equal(env.sendArea.value, '侦查前方谷地', 'Direct send sets option in #send_textarea');
  assert.equal(env.getSendBtnClicks(), 1, 'Direct send clicks #send_but');
  assert.equal(env.doc.getElementById('xbw-console-overlay'), null, 'Drawer closes after direct send');

  // 7. isFloorDeferred Steady-State Lock & Timeout Failsafe
  const previewPrompt = () => {
    env.emitEvent(env.tavernEvents.GENERATION_STARTED, 'normal', {}, true);
    env.emitEvent(env.tavernEvents.GENERATION_AFTER_COMMANDS, 'normal', {}, true);
  };
  previewPrompt();
  assert.equal(api.getFloorDeferState().isFloorDeferred, false, 'A dry run has no matching end event and must not lock UI');
  env.emitEvent(env.tavernEvents.GENERATION_STARTED);
  assert.equal(api.getFloorDeferState().isFloorDeferred, true, 'GENERATION_STARTED engages isFloorDeferred');
  const floor2 = env.appendAiMessageDom(2, false);
  env.chat.push({ is_user: false, swipe_id: 0, mes: '新楼层回复\n1. 前进\n2. 驻守' });
  api.refreshStatusBars();
  assert.equal(floor2.textDiv.querySelector('.xbw-status-root'), null, 'While deferred, new floor must not inject status bar prematurely');
  assert.equal(api.getFloorDeferState().floorDeferPendingDom, true, 'Pending DOM refresh recorded');

  previewPrompt();
  assert.equal(api.getFloorDeferState().floorDeferPendingDom, true, 'A nested dry run cannot drop the real pending update');
  env.emitEvent(env.tavernEvents.GENERATION_ENDED);
  assert.equal(api.getFloorDeferState().isFloorDeferred, true, 'Waits briefly after GENERATION_ENDED for MVU VARIABLE_UPDATE_ENDED');
  env.emitEvent(env.mvuMock.events.VARIABLE_UPDATE_ENDED, { stat_data: env.getStatData() }, { stat_data: env.getStatData() });
  assert.equal(api.getFloorDeferState().isFloorDeferred, false, 'Unlocks immediately when both GEN_ENDED and MVU_UPDATED settle');
  assert.ok(floor2.textDiv.querySelector('.xbw-status-root'), 'Flushes single migration into latest floor once settled');

  // Hard timeout failsafe test
  api.beginFloorDefer({ hardTimeoutMs: 35, postGenGraceMs: 25 });
  assert.equal(api.getFloorDeferState().isFloorDeferred, true);
  await wait(70);
  assert.equal(api.getFloorDeferState().isFloorDeferred, false, 'Hard timeout automatically unlocks isFloorDeferred to prevent deadlock');

  // 8. Package D1/D2: Permanent Pro, Sticky Lazy Queue, Overflow Eviction, Token Monitor & Work-Scoped Pro/Lite
  assert.equal((await api.setPermanentPro('__proto__', true)).ok, false, 'setPermanentPro rejects prototype pollution keys');
  const permRes = await api.setPermanentPro('XB3-CHAR-TAION', true);
  assert.equal(permRes.ok, true);
  await api.autoSwitchWorldbook(true);
  let wb = env.getWorldbookEntries();
  // taion (perm Pro, off-scene) + mio & noah (2 auto slots, present) => 3 detailed entries active!
  assert.equal(wb.find(e => e.uid === 401).enabled, true, '⭐ Permanent Pro keeps taion detailed even off-scene');
  assert.equal(wb.find(e => e.uid === 101).enabled, true, 'mio uses auto slot 1');
  assert.equal(wb.find(e => e.uid === 201).enabled, true, 'noah uses auto slot 2 (Permanent Pro did NOT consume slot)');

  // Monitor renders active tokens & names
  api.toggleWorldbookMonitor(true);
  const mon = env.doc.getElementById('xbw-wb-float-monitor');
  assert.ok(mon && mon.textContent.includes('⭐'), 'Worldbook monitor displays active stats and Permanent Pro chip');
  api.toggleWorldbookMonitor(false);

  // Sticky lazy queue: sena leaves scene, eunie still off-scene -> sena keeps char-pro for 2 turns, then demotes!
  const s1 = structuredClone(env.getStatData());
  s1.角色状态['XB3-CHAR-SENA'].当前在场 = false;
  env.setStatData(s1);
  await api.autoSwitchWorldbook(true);
  assert.equal(env.getWorldbookEntries().find(e => e.uid === 201).enabled, true, 'Turn 1 off-scene: sena retained in sticky queue');
  api.tickWorldbookStickyQueue(); // 2 -> 1
  await api.autoSwitchWorldbook(true);
  assert.equal(env.getWorldbookEntries().find(e => e.uid === 201).enabled, true, 'Turn 2 off-scene (1 left): sena still retained in sticky queue');
  api.tickWorldbookStickyQueue(); // 1 -> 0 expired
  await api.autoSwitchWorldbook(true);
  assert.equal(env.getWorldbookEntries().find(e => e.uid === 201).enabled, false, 'Turn 3 expired: sena cleanly demoted to char-lite');

  // Overflow lazy eviction: sena back in-scene (gets sticky=2), then steps out while mio & eunie are in-scene (limit=2)
  const s2 = structuredClone(env.getStatData());
  s2.角色状态['XB3-CHAR-SENA'].当前在场 = true;
  env.setStatData(s2);
  await api.autoSwitchWorldbook(true);
  const s3 = structuredClone(env.getStatData());
  s3.角色状态['XB3-CHAR-SENA'].当前在场 = false;
  s3.角色状态['XB3-CHAR-EUNIE'].当前在场 = true;
  env.setStatData(s3);
  await api.autoSwitchWorldbook(true);
  assert.equal(env.getWorldbookEntries().find(e => e.uid === 301).enabled, true, 'In-scene newcomer eunie takes auto slot');
  assert.equal(env.getWorldbookEntries().find(e => e.uid === 201).enabled, false, 'Off-scene sena lazily evicted on slot overflow');

  // Work-scoped "本作全部 Lite" in openWorldbookConsole must affect xb3 without forcing xb2 entry into 强制关
  api.openPanel('worldbook');
  await wait(30);
  const allLiteBtn = [...env.doc.querySelectorAll('#xbw-console-overlay button')].find(b => b.textContent.includes('本作全部 Lite'));
  assert.ok(allLiteBtn, 'Worldbook Console renders work-scoped 本作全部 Lite button');
  allLiteBtn.click();
  await wait(30);
  assert.equal(env.getStatData().控制.世界书条目覆盖['XB3-CHAR-MIO'], '强制关', 'Current work (xb3) mio switched to 强制关');
  assert.equal(env.getStatData().控制.世界书条目覆盖['XB2-CHAR-HOMURA'], undefined, 'Other work (xb2) homura must NOT be touched by work-scoped batch button');
  env.doc.querySelector('#xbw-console-overlay .xbw-console-close')?.click();

  // 9. Package D3: _backupContext Jump Undo + 3-Turn _trans_prompt Auto Expiry
  const jumpRes = await api.performPlotJump({ targetWorkId: 'xb2', targetChapter: 4 });
  assert.equal(jumpRes.ok, true);
  assert.equal(env.getStatData().世界.作品ID, 'xb2');
  assert.equal(env.getStatData().世界.章节号, 4);
  assert.equal(api.getPlotSafetyState().hasBackup, true, '_backupContext snapshot saved before jump');
  assert.equal(api.getPlotSafetyState().transPrompt.remainingTurns, 3, '_trans_prompt starts with 3 turns');
  assert.ok(env.injectedPromptsMap.has('xbw_trans_prompt'), 'injectPrompts called with xbw_trans_prompt');

  const t1 = api.tickTransPromptTurn();
  const t2 = api.tickTransPromptTurn();
  const t3 = api.tickTransPromptTurn();
  assert.equal(t1.remainingTurns, 2);
  assert.equal(t2.remainingTurns, 1);
  assert.equal(t3.remainingTurns, 0);
  assert.equal(t3.expired, true, '_trans_prompt expires after 3 turns');
  assert.equal(env.injectedPromptsMap.has('xbw_trans_prompt'), false, 'uninjectPrompts clears xbw_trans_prompt on expiry');

  const undoRes = await api.undoLastPlotJump();
  assert.equal(undoRes.ok, true);
  assert.equal(env.getStatData().世界.作品ID, 'xb3', 'undoLastPlotJump restores original workId');
  assert.equal(env.getStatData().世界.章节号, 2, 'undoLastPlotJump restores original chapter');
  assert.equal(api.getPlotSafetyState().hasBackup, false, '_backupContext cleared after undo');

  // 10. Package D4 + Cross-Module Currency Bridge: Micro-Edit & adjustPlayerCurrency
  const curRes = await api.adjustPlayerCurrency(-5000, '悬赏委托');
  assert.equal(curRes.ok, true);
  assert.equal(curRes.before, 1200);
  assert.equal(curRes.after, 0, 'adjustPlayerCurrency clamps at >= 0');

  assert.equal((await api.microEditWorldField('location', '都市·中央广场')).ok, true);
  assert.equal(env.getStatData().世界.地点.显示名, '都市·中央广场');
  assert.equal((await api.microEditWorldField('time', 'invalid-time')).ok, false, 'Rejects invalid time format');
  assert.equal((await api.microEditWorldField('time', '0001-01-06 09:45')).ok, true);
  assert.equal((await api.microEditPlayerCurrency('信用点', 888)).after, 888);
  assert.equal((await api.microEditCharacterMetric('XB3-CHAR-MIO', 'affection', 150)).value, 100, 'Affection clamps at 100');
  assert.equal((await api.microEditCharacterMetric('XB3-CHAR-MIO', 'trust', -20)).value, 0, 'Trust clamps at 0');

  const delLog = await api.deleteCharacterSexLogEntry('XB3-CHAR-MIO', 'log-1');
  assert.equal(delLog.ok, true);
  assert.equal(Object.keys(env.getStatData().角色状态['XB3-CHAR-MIO'].性爱日志).length, 1);
  assert.equal(env.getStatData().角色状态['XB3-CHAR-MIO'].私密档案._总高潮次数, 1, 'Deleting log recalculates climax sum');

  // Interactive Micro-Edit & Inline Help popover buttons inside statusRoot
  const helpBtn = statusRoot.querySelector('[data-xbw-help="micro-edit"]');
  assert.ok(helpBtn, 'Help ? trigger exists on status bar');
  helpBtn.click();
  assert.ok(env.doc.getElementById('xbw-help-popover'), 'Clicking ? opens #xbw-help-popover');
  const locEditBtn = statusRoot.querySelector('[data-xbw-micro-edit="location"]');
  assert.ok(locEditBtn, 'Location micro-edit pencil trigger exists');
  locEditBtn.click();
  assert.ok(env.doc.getElementById('xbw-micro-edit-popover'), 'Clicking pencil opens #xbw-micro-edit-popover');

  // 11. #223 Fixes: Topbar Declutter (<=4 buttons), Custom-Prefix Pencil Dedupe & Location Alias Cleanup
  const topbarQuickBtns = [...floor2.textDiv.querySelectorAll('.xbw-status-quick-actions > button')];
  assert.ok(topbarQuickBtns.length <= 4, `Topbar quick actions must have <=4 buttons (got ${topbarQuickBtns.length})`);
  assert.equal(floor2.textDiv.querySelector('[data-xbw-status-action="open-plot"]'), null, 'Topbar removes 剧情台');
  assert.equal(floor2.textDiv.querySelector('[data-xbw-status-action="open-worldbook"]'), null, 'Topbar removes 世界书');
  assert.equal(floor2.textDiv.querySelector('[data-xbw-status-action="toggle-float"]'), null, 'Topbar removes 悬浮');

  // Simulate SillyTavern custom- prefixed status DOM with duplicate legacy time wrap / pencils
  const customFloor = env.appendAiMessageDom(3, false);
  const customRoot = env.doc.createElement('div');
  customRoot.className = 'custom-xbw-status-root';
  customRoot.dataset.xbwLayout = 'v3';
  const customTop = env.doc.createElement('div');
  customTop.className = 'custom-xbw-status-topbar';
  const customMeta = env.doc.createElement('div');
  customMeta.className = 'custom-xbw-status-world-meta';
  const customTimeWrap = env.doc.createElement('span');
  customTimeWrap.className = 'custom-xbw-status-time-wrap';
  const customTime = env.doc.createElement('span');
  customTime.className = 'custom-xbw-status-time';
  customTime.dataset.field = 'time';
  const customPencil = env.doc.createElement('button');
  customPencil.type = 'button';
  customPencil.className = 'custom-xbw-micro-edit-btn';
  customPencil.dataset.xbwMicroEdit = 'time';
  customPencil.textContent = '✎';
  customTimeWrap.append(customTime, customPencil);
  customMeta.append(customTimeWrap);
  customTop.append(customMeta);
  customRoot.append(customTop);
  customFloor.textDiv.append(customRoot);
  env.chat.push({ is_user: false, swipe_id: 0, mes: '切至托里格\n<xbw_options>\n1. 前往商业街\n</xbw_options>', variables: [{ stat_data: env.getStatData() }] });

  // Also test location redundant prefix cleanup before refreshing
  const locState = structuredClone(env.getStatData());
  locState.世界.作品ID = 'xb2';
  locState.世界.章节号 = 2;
  locState.世界.地点 = { 显示名: '古尔莫特-古拉领-托里戈斯-古拉-托里格镇-商业街', id: 'xb2-ch2-street' };
  env.setStatData(locState);
  api.refreshStatusBars(locState, { force: true });
  assert.equal(customRoot.querySelectorAll('[data-xbw-micro-edit="time"]').length, 1, 'Custom-prefixed chat floor must have EXACTLY 1 time pencil');
  assert.equal(customRoot.querySelectorAll('[data-xbw-micro-edit="location"]').length, 1, 'Custom-prefixed chat floor must have EXACTLY 1 location pencil');
  assert.equal(customRoot.querySelector('[data-field="location"]')?.textContent, '古拉领-托里格镇-商业街', 'Duplicate Gormott/Torigoth aliases are stripped cleanly');

  // 12. v0.20.0 Guest Registry, ◈ Currency Icon & Status UI Markup Check
  const statusHtmlText = fs.readFileSync(STATUS_HTML_PATH, 'utf8');
  assert.ok(statusHtmlText.includes('data-field="formSwitchSlot"'), '01-status-ui.html includes formSwitchSlot');
  assert.ok(statusHtmlText.includes('data-field="equippedChipBadge"'), '01-status-ui.html includes equippedChipBadge');
  assert.ok(statusHtmlText.includes('data-field="equippedChipActionBadge"'), '01-status-ui.html includes equippedChipActionBadge');
  assert.equal(api.CURRENCY_CATALOG.find(c => c.id === '信用点')?.icon, '◈', 'Currency icon replaced 🪙 with compatible ◈');

  const guestReg = env.host.__XBW_GUEST_REGISTRY__;
  assert.ok(guestReg && guestReg['GUEST-CHAR-CARTETHYIA-001'], 'HOST.__XBW_GUEST_REGISTRY__ exported with Cartethyia pilot');
  assert.deepEqual(api.getGuestRegistry(), guestReg, 'api.getGuestRegistry() matches HOST.__XBW_GUEST_REGISTRY__');
  const cartForms = guestReg['GUEST-CHAR-CARTETHYIA-001'].forms;
  assert.equal(cartForms.cartethyia.avatarUrl, 'https://pic.91qubaobao.com/i/uRLJdLRsSlwK.webp');
  assert.equal(cartForms.fleurdelys.avatarUrl, 'https://pic.91qubaobao.com/i/VCIBQut43ytH.webp');
  assert.equal(cartForms.fleurdelys.portraitUrl, 'https://pic.91qubaobao.com/i/gBmBxvdJT8yC.webp');
  assert.equal(cartForms.fleurdelys.combatPower, 'T1- 区域改写级');

  // 13. Dual-Form (卡提希娅 ⇄ 芙露德莉斯) & Tri-Form (焰 ⇄ 光 ⇄ 佩涅玛) Engine + Zero-Decay Lock + WB + xbw:form-changed
  const multiState = structuredClone(env.getStatData());
  multiState.世界.作品ID = 'xb2';
  multiState.世界.章节号 = 2;
  multiState.角色状态['GUEST-CHAR-CARTETHYIA-001'] = {
    显示名: '卡提希娅',
    当前形态: '卡提希娅',
    可用形态: ['卡提希娅', '芙露德莉斯'],
    身份标签: '流浪骑士',
    当前在场: true,
    好感度: 68,
    _关系阶段: '暧昧心动',
    信任度: 74,
    _信任阶段: '深度信赖',
    情欲度: 29,
    _情欲阶段: '暗生情愫',
    已知信息: { 风潮之约: '共同许下的风潮回忆' },
    当前关系标签: { 并肩旅伴: true },
    战力基准: 'T2 城市毁灭级·巅峰',
    身体资料: { 身高: '146cm', 体重: '36kg' },
    外观与衣着: {},
  };
  multiState.角色状态['XB2-CHAR-PYRA-001'] = {
    显示名: '焰',
    当前形态: '焰',
    可用形态: ['焰', '光', '佩涅玛'],
    身份标签: '天之圣杯·炎',
    当前在场: true,
    好感度: 82,
    _关系阶段: '深情依赖',
    信任度: 91,
    _信任阶段: '生死相托',
    情欲度: 44,
    _情欲阶段: '情动渴望',
    已知信息: { 乐园之约: '一起去乐园的约定' },
    当前关系标签: { 天之圣杯伴侣: true },
    战力基准: 'T2 城市毁灭级·巅峰',
    身体资料: { 身高: '163cm', 体重: '55kg' },
    外观与衣着: {},
  };
  // Legacy coexistence test: standalone Mythra record also present without 当前形态
  multiState.角色状态['XB2-CHAR-MYTHRA-001'] = {
    显示名: '光（旧存档独立）',
    当前在场: false,
    好感度: 55,
    信任度: 60,
    情欲度: 10,
  };
  env.setStatData(multiState);

  const formEvents = [];
  env.host.addEventListener('xbw:form-changed', ev => formEvents.push(ev.detail));

  // Switch Cartethyia -> Fleurdelys
  const fSwitchRes = await api.switchCharacterForm('GUEST-CHAR-CARTETHYIA-001', 'fleurdelys');
  assert.equal(fSwitchRes.ok, true, 'switchCharacterForm Cartethyia -> Fleurdelys succeeds');
  assert.equal(fSwitchRes.formId, 'fleurdelys');
  assert.equal(fSwitchRes.displayName, '芙露德莉斯');
  // Implicit reads follow the save. Explicit previews must never change it.
  function checkGuestVisuals(roleId, activeId) {
    const entry = env.host.__XBW_GUEST_REGISTRY__[roleId];
    const active = entry.forms[activeId];
    const cached = url => env.host.__XBW_MEDIA_CACHE__.getSyncUrl(url) || url;
    const checkForm = (query, expected, override = '') => {
      const visual = api.getCharacterVisuals(query, override);
      assert.equal(visual.avatarUrl, cached(expected.avatarUrl), query + ' avatar ' + expected.formId);
      assert.equal(visual.portraitUrl, cached(expected.portraitUrl), query + ' portrait ' + expected.formId);
      assert.equal(visual.accentColor, expected.accentColor, query + ' accent ' + expected.formId);
      assert.equal(visual.displayName, expected.displayName, query + ' name ' + expected.formId);
    };
    checkForm(roleId, active);
    checkForm(entry.name, active);
    checkForm(entry.name + '（' + roleId + '）', active);
    for (const f of Object.values(entry.forms)) {
      checkForm(roleId, f, f.formId);
      if (f.formId !== entry.defaultFormId) {
        checkForm(f.wbPairId, f);
        checkForm(f.displayName, f);
      }
    }
    checkForm(roleId, active);
    assert.equal(api.getCharacterFormState(roleId).activeFormId, activeId);
  }
  checkGuestVisuals('GUEST-CHAR-CARTETHYIA-001', 'fleurdelys');
  const afterFStat = env.getStatData().角色状态['GUEST-CHAR-CARTETHYIA-001'];
  assert.equal(afterFStat.当前形态, '芙露德莉斯');
  assert.equal(afterFStat.显示名, '芙露德莉斯');
  assert.equal(afterFStat.身份标签, '风潮之王');
  assert.equal(afterFStat.战力基准, 'T1- 区域改写级');
  assert.equal(afterFStat.身体资料.身高, '224cm（可调168~224cm）');
  // 100% Zero-decay check
  assert.equal(afterFStat.好感度, 68, 'Affection 100% locked across form switch');
  assert.equal(afterFStat.信任度, 74, 'Trust 100% locked across form switch');
  assert.equal(afterFStat.情欲度, 29, 'Desire 100% locked across form switch');
  assert.equal(afterFStat.已知信息.风潮之约, '共同许下的风潮回忆', 'Memories preserved across form switch');
  assert.equal(afterFStat.当前关系标签.并肩旅伴, true, 'Relationship tags preserved across form switch');
  // Worldbook check
  let wbAfter = env.getWorldbookEntries();
  assert.equal(wbAfter.find(e => e.uid === 1366).enabled, true, 'Fleurdelys pro WB (1366) enabled');
  assert.equal(wbAfter.find(e => e.uid === 1365).enabled, false, 'Cartethyia pro WB (1365) disabled to prevent token bloat');
  assert.equal(wbAfter.find(e => e.uid === 1367).enabled, false, 'Inactive Cartethyia lite WB (1367) disabled');
  // CustomEvent xbw:form-changed check
  assert.equal(formEvents.length >= 1, true, 'Dispatches xbw:form-changed event');
  assert.equal(formEvents.at(-1).roleId, 'GUEST-CHAR-CARTETHYIA-001');
  assert.equal(formEvents.at(-1).formId, 'fleurdelys');
  assert.equal(formEvents.at(-1).avatarUrl, 'https://pic.91qubaobao.com/i/VCIBQut43ytH.webp');
  assert.equal(formEvents.at(-1).portraitUrl, 'https://pic.91qubaobao.com/i/gBmBxvdJT8yC.webp');
  assert.equal(formEvents.at(-1).accentColor, '#E0C070');

  // Render on customRoot & test clickable 2-form capsule (no redundant ⇄ button)
  customRoot.dataset.characterId = 'GUEST-CHAR-CARTETHYIA-001';
  api.refreshStatusBars(env.getStatData(), { targetRoot: customRoot, forceRender: true });
  assert.equal(customRoot.querySelector('[data-field="portrait"]')?.dataset?.xbwSource, 'https://pic.91qubaobao.com/i/gBmBxvdJT8yC.webp', 'Status portrait updated to Fleurdelys');
  const cartPills = [...customRoot.querySelectorAll('[data-xbw-status-action="switch-form"]')];
  assert.equal(cartPills.length, 2, 'Dual-form character renders 2 form pills');
  assert.equal(customRoot.querySelector('[data-xbw-status-action="toggle-form"]'), null, 'Dual-form capsule omits redundant ⇄ swap button');
  api.refreshStatusBars(env.getStatData(), { targetRoot: customRoot, forceRender: true });
  assert.ok(cartPills[0] === customRoot.querySelector('[data-xbw-status-action="switch-form"]'), 'Refresh retains the target between press and release');
  cartPills[0].parentNode.addEventListener('click', event => event.stopPropagation(), { once: true });
  assert.equal(cartPills[0].dataset.formRoleId, 'GUEST-CHAR-CARTETHYIA-001');
  cartPills[0].click();
  await wait(40);
  assert.equal(env.getStatData().角色状态['GUEST-CHAR-CARTETHYIA-001'].当前形态, '卡提希娅', 'Form pill flips back to Cartethyia');
  wbAfter = env.getWorldbookEntries();
  assert.equal(wbAfter.find(e => e.uid === 1365).enabled, true, 'Cartethyia pro WB (1365) re-enabled on swap');
  assert.equal(wbAfter.find(e => e.uid === 1366).enabled, false, 'Fleurdelys pro WB (1366) disabled on swap');

  // Switch Pyra -> Mythra -> Pneuma (Tri-Form Verification + Legacy Save Coexistence)
  customRoot.dataset.characterId = 'XB2-CHAR-PYRA-001';
  api.refreshStatusBars(env.getStatData(), { targetRoot: customRoot, forceRender: true });
  const aegisPills = [...customRoot.querySelectorAll('[data-xbw-status-action="switch-form"]')];
  assert.equal(aegisPills.length, 3, 'Tri-form Aegis renders 3 compact form pills (焰/光/佩涅玛)');

  const pyraToMythra = await api.switchCharacterForm('XB2-CHAR-PYRA-001', 'mythra');
  assert.equal(pyraToMythra.ok, true);
  assert.equal(env.getStatData().角色状态['XB2-CHAR-PYRA-001'].显示名, '光');
  assert.equal(env.getWorldbookEntries().find(e => e.uid === 21).enabled, true, 'Mythra pro (21) enabled');
  assert.equal(env.getWorldbookEntries().find(e => e.uid === 5).enabled, false, 'Pyra pro (5) disabled');

  const mythraToPneuma = await api.switchCharacterForm('XB2-CHAR-PYRA-001', 'pneuma');
  assert.equal(mythraToPneuma.ok, true);
  const pneumaStat = env.getStatData().角色状态['XB2-CHAR-PYRA-001'];
  assert.equal(pneumaStat.当前形态, '佩涅玛');
  assert.equal(pneumaStat.显示名, '佩涅玛');
  assert.equal(pneumaStat.战力基准, 'T1 文明覆灭级·巅峰');
  assert.equal(pneumaStat.好感度, 82, 'Pyra/Mythra/Pneuma affection 100% locked');
  assert.equal(pneumaStat.信任度, 91, 'Pyra/Mythra/Pneuma trust 100% locked');
  assert.equal(pneumaStat.情欲度, 44, 'Pyra/Mythra/Pneuma desire 100% locked');
  assert.equal(pneumaStat.已知信息.乐园之约, '一起去乐园的约定', 'Memories preserved across tri-form switch');
  assert.equal(env.getWorldbookEntries().find(e => e.uid === 51).enabled, true, 'Pneuma pro (51) enabled');
  assert.equal(env.getWorldbookEntries().find(e => e.uid === 21).enabled, false, 'Mythra pro (21) disabled');
  assert.equal(env.getStatData().角色状态['XB2-CHAR-MYTHRA-001'].好感度, 55, 'Legacy standalone Mythra record preserved untouched');

  // 14. AI <UpdateVariable> Reverse Sync (当前形态 modified externally)
  const prevSnapshot = structuredClone(env.getStatData());
  const aiUpdated = structuredClone(prevSnapshot);
  aiUpdated.角色状态['GUEST-CHAR-CARTETHYIA-001'].当前形态 = '芙露德莉斯';
  env.setStatData(aiUpdated);
  const evCountBeforeAi = formEvents.length;
  env.emitEvent(env.mvuMock.events.VARIABLE_UPDATE_ENDED, { stat_data: aiUpdated }, { stat_data: prevSnapshot });
  await wait(60);
  assert.equal(env.getStatData().角色状态['GUEST-CHAR-CARTETHYIA-001'].显示名, '芙露德莉斯', 'AI reverse sync updates displayName');
  assert.equal(env.getStatData().角色状态['GUEST-CHAR-CARTETHYIA-001'].身体资料.身高, '224cm（可调168~224cm）', 'AI reverse sync updates height');
  assert.equal(env.getWorldbookEntries().find(e => e.uid === 1366).enabled, true, 'AI reverse sync activates Fleurdelys WB (1366)');
  assert.equal(env.getWorldbookEntries().find(e => e.uid === 1365).enabled, false, 'AI reverse sync deactivates Cartethyia WB (1365)');
  assert.ok(formEvents.length > evCountBeforeAi && formEvents.at(-1).formId === 'fleurdelys', 'AI reverse sync dispatches xbw:form-changed');

  // 15. Gacha Slimming Cleanup + Legacy Chip Field Tolerance + Presence Cap (3) + Prototype Pollution Bridges
  assert.equal(api.equipCoreChipToCharacter, undefined, 'Dead bridge equipCoreChipToCharacter is removed');
  assert.equal(api.giftDessertToCharacter, undefined, 'Dead bridge giftDessertToCharacter is removed');
  assert.equal((await api.switchCharacterForm('__proto__', 'fleurdelys')).ok, false, 'switchCharacterForm rejects __proto__');
  assert.equal((await api.setCharacterPresence('$evil', true, 3)).ok, false, 'setCharacterPresence rejects $-prefixed key');

  // Legacy save compatibility: existing 已装配晶片 in stat_data must NOT crash AND must NOT render 核心晶片 badges
  const legacyChipStat = structuredClone(env.getStatData());
  legacyChipStat.角色状态['GUEST-CHAR-CARTETHYIA-001'].已装配晶片 = '  星海合金晶片（攻击+18%）  ';
  env.setStatData(legacyChipStat);
  env.emitEvent(env.mvuMock.events.VARIABLE_UPDATE_ENDED, { stat_data: legacyChipStat }, { stat_data: legacyChipStat });
  await wait(40);
  const legacyModels = api.getCharacterModels(env.getStatData());
  assert.ok(legacyModels.some(m => m.id === 'GUEST-CHAR-CARTETHYIA-001'), 'getCharacterModels handles legacy 已装配晶片 without error');
  assert.equal(api.getCharacterFormState('GUEST-CHAR-CARTETHYIA-001').ok, true, 'getCharacterFormState handles legacy 已装配晶片 without error');

  customRoot.dataset.characterId = 'GUEST-CHAR-CARTETHYIA-001';
  api.refreshStatusBars(env.getStatData(), { targetRoot: customRoot, forceRender: true });
  const chipStatusBadge = customRoot.querySelector('[data-field="equippedChipBadge"]');
  const chipActionBadge = customRoot.querySelector('[data-field="equippedChipActionBadge"]');
  assert.equal(chipStatusBadge, null, 'JS-built status view omits equippedChipBadge');
  assert.equal(chipActionBadge, null, 'JS-built actions view omits equippedChipActionBadge');
  const statusPaneEl = customRoot.querySelector('[data-xbw-pane="status"]');
  assert.equal(statusPaneEl?.textContent.includes('核心晶片'), false, 'Status pane must NOT render 核心晶片 badge');
  assert.equal(statusPaneEl?.textContent.includes('星海合金晶片'), false, 'Status pane must NOT render legacy chip text');
  assert.equal(customRoot.textContent.includes('核心晶片'), false, 'Status bar must NOT render 核心晶片 badge');
  assert.equal(customRoot.textContent.includes('星海合金晶片'), false, 'Status bar must NOT render legacy chip text');

  // Also verify locked regex HTML template slots stay hidden and emptied even when legacy save has 已装配晶片
  const statusBadgesHost = customRoot.querySelector('[data-xbw-pane="status"] .xbw-status-badges');
  const legacyActionsView = customRoot.querySelector('[data-xbw-pane="status"] [data-xbw-role-view="actions"]');
  assert.ok(statusBadgesHost && legacyActionsView, 'customRoot has intact status pane hosts');
  const legacyChipDiv1 = env.doc.createElement('div');
  legacyChipDiv1.className = 'xbw-status-chip-badge';
  legacyChipDiv1.dataset.field = 'equippedChipBadge';
  legacyChipDiv1.hidden = false;
  legacyChipDiv1.textContent = '旧核心晶片残影';
  statusBadgesHost.parentNode.insertBefore(legacyChipDiv1, statusBadgesHost.nextSibling);
  const legacyChipDiv2 = env.doc.createElement('div');
  legacyChipDiv2.className = 'xbw-status-chip-badge';
  legacyChipDiv2.dataset.field = 'equippedChipActionBadge';
  legacyChipDiv2.hidden = false;
  legacyChipDiv2.textContent = '旧核心晶片残影';
  legacyActionsView.insertBefore(legacyChipDiv2, legacyActionsView.firstChild);
  api.refreshStatusBars(env.getStatData(), { targetRoot: customRoot, forceRender: true });
  assert.equal(legacyChipDiv1.hidden, true, 'Locked regex equippedChipBadge stays hidden');
  assert.equal(legacyChipDiv1.textContent, '', 'Locked regex equippedChipBadge is cleared');
  assert.equal(legacyChipDiv2.hidden, true, 'Locked regex equippedChipActionBadge stays hidden');
  assert.equal(legacyChipDiv2.textContent, '', 'Locked regex equippedChipActionBadge is cleared');
  assert.equal(customRoot.textContent.includes('核心晶片'), false, 'Status bar still renders ZERO 核心晶片 text');
  legacyChipDiv1.remove();
  legacyChipDiv2.remove();

  // Current in-scene count in statData: ensure exactly 3 active (MIO, CARTETHYIA, PYRA) & standby (SENA, EUNIE), then test 4th blocked
  await api.setCharacterPresence('XB3-CHAR-SENA', false);
  await api.setCharacterPresence('XB3-CHAR-EUNIE', false);
  await api.setCharacterPresence('XB3-CHAR-MIO', true);
  await api.setCharacterPresence('GUEST-CHAR-CARTETHYIA-001', true);
  await api.setCharacterPresence('XB2-CHAR-PYRA-001', true);
  const blockedPresence = await api.setCharacterPresence('XB3-CHAR-EUNIE', true, 3);
  assert.equal(blockedPresence.ok, false, 'setCharacterPresence enforces maxSummoned = 3 cap');
  await api.setCharacterPresence('XB2-CHAR-PYRA-001', false, 3);
  const allowedPresence = await api.setCharacterPresence('XB3-CHAR-EUNIE', true, 3);
  assert.equal(allowedPresence.ok, true, 'setCharacterPresence allows 3rd active member after moving one to standby');

  // 16. 01-XBW_Opening.js Guest Integration (Single-Character Cartethyia Dedupe + Pure Numeric/Text Inputs + Roundtrip)
  // Unlock mock state & initialize clean floor-0 greeting mount so opening UI renders visibly
  const openingRawStat = structuredClone(env.getStatData());
  openingRawStat.元数据.身份锁定 = false;
  delete openingRawStat.角色状态['GUEST-CHAR-CARTETHYIA-001'];
  env.chat.splice(0, env.chat.length, {
    is_user: false,
    swipe_id: 0,
    mes: '<span id="xbw-opening-mount" data-xbw-opening="1">正在加载角色创建界面…</span>',
    variables: [{ stat_data: openingRawStat }],
  });
  env.setStatData(openingRawStat);
  const openMountFloor = env.doc.createElement('div');
  openMountFloor.className = 'mes';
  openMountFloor.setAttribute('mesid', '0');
  const openMesText = env.doc.createElement('div');
  openMesText.className = 'mes_text';
  const mountSpan = env.doc.createElement('span');
  mountSpan.id = 'xbw-opening-mount';
  mountSpan.dataset.xbwOpening = '1';
  openMesText.append(mountSpan);
  openMountFloor.append(openMesText);
  env.chatWrap.prepend(openMountFloor);

  const openingSrc = fs.readFileSync(OPENING_JS_PATH, 'utf8');
  vm.runInContext(openingSrc, env.ctx, { filename: '01-XBW_Opening.js' });
  await wait(80);
  const openingApi = env.host.__XBW_OPENING__;
  assert.ok(openingApi, 'HOST.__XBW_OPENING__ mounted in VM');
  const guestCards = [...env.doc.querySelectorAll('.xbw-guest-card[data-guest-id]')];
  assert.equal(guestCards.length, 9, 'Opening guest list displays all 9 primary character cards (zero secondary leaks)');
  // Only the default forms of the eight refreshed guests use half-body art at opening.
  assert.equal(guestCards.filter(card => card.querySelector('.xbw-guest-portrait img')?.dataset.xbwHalf === 'true').length, 8);
  const testImage = env.doc.createElement('img');
  testImage.dataset.field = 'portrait';
  const forms = Object.values(openingApi.getGuestRegistry()).flatMap(g => Object.values(g.forms));
  assert.equal(forms.filter(f => f.halfPortrait).length, 11);
  for (const form of forms) {
    assert.equal(form.portraitUrl, form.portraits[0]);
    api.setStatusImage(testImage, form.portraitUrl, form.displayName);
    assert.equal(testImage.dataset.xbwHalf === 'true', !!form.halfPortrait, form.formId);
    api.setStatusImage(testImage, form.portraits[1], form.displayName);
    assert.equal(testImage.dataset.xbwHalf === 'true', !!form.halfPortraitAlt);
  }
  api.setStatusImage(testImage, forms[0].portraitUrl, 'half');
  api.setStatusImage(testImage, '', '');
  assert.equal(testImage.dataset.xbwHalf, undefined);
  const guestCard = guestCards[0];
  assert.equal(guestCard.dataset.guestId, 'GUEST-CHAR-CARTETHYIA-001');
  assert.equal(guestCard.querySelector('[data-guest-initial-form]'), null, 'Opening guest card removes dual initialForm select dropdown');
  for (const [formId, phrase] of [['fleurdelys','风眼'], ['aemeath_mecha','青蓝面甲'], ['yeshunguang_mingxin','以太帷幕']]) {
    const card = guestCards.find(n => n.querySelector('[data-guest-preview-form="' + formId + '"]'));
    const pills = card.querySelectorAll('[data-guest-preview-form]');
    const before = JSON.stringify(api.getOpeningGuestSelections());
    pills[1].click();
    assert.ok(card.textContent.includes(phrase), formId);
    assert.equal(pills[1].getAttribute('aria-pressed'), 'true');
    const form = forms.find(f => f.formId === formId);
    const cached = url => env.host.__XBW_MEDIA_CACHE__.getSyncUrl(url) || url;
    assert.equal(card.querySelector('.xbw-guest-portrait img').src, cached(form.portraitUrl));
    assert.equal(card.querySelector('.xbw-guest-avatar img').src, cached(form.avatarUrl));
    assert.equal(JSON.stringify(api.getOpeningGuestSelections()), before);
    pills[0].click();
    assert.equal(pills[0].getAttribute('aria-pressed'), 'true');
  }
  assert.equal(guestCard.querySelectorAll('input[type="range"]').length, 0, 'Opening guest card uses NO range sliders');

  // Test starter mode + pure number/text inputs + 4 preset chips
  const starterBtn = guestCard.querySelector('.xbw-guest-mode-btn[data-guest-mode="starter"]');
  starterBtn.click();
  const affIn = guestCard.querySelector('[data-guest-affection="GUEST-CHAR-CARTETHYIA-001"]');
  const trustIn = guestCard.querySelector('[data-guest-trust="GUEST-CHAR-CARTETHYIA-001"]');
  const relIn = guestCard.querySelector('[data-guest-relation="GUEST-CHAR-CARTETHYIA-001"]');
  const reasonIn = guestCard.querySelector('[data-guest-meet-reason="GUEST-CHAR-CARTETHYIA-001"]');
  const affStageEl = guestCard.querySelector('[data-guest-affection-stage="GUEST-CHAR-CARTETHYIA-001"]');
  const trustStageEl = guestCard.querySelector('[data-guest-trust-stage="GUEST-CHAR-CARTETHYIA-001"]');
  assert.equal(affIn?.type, 'number', 'Affection uses number input instead of slider');
  assert.equal(trustIn?.type, 'number', 'Trust uses number input instead of slider');
  assert.ok(relIn && reasonIn, 'Relation input & meetReason textarea present');
  assert.equal(guestCard.querySelectorAll('[data-guest-reason-preset]').length, 4, 'Renders 4 scenario quick-fill preset pills');

  affIn.value = '75';
  affIn.dispatchEvent(new env.ctx.Event('input', { bubbles: true }));
  assert.equal(affStageEl?.textContent, '亲近', 'Live affection stage badge updates to 亲近 at 75');
  trustIn.value = '84';
  trustIn.dispatchEvent(new env.ctx.Event('input', { bubbles: true }));
  assert.equal(trustStageEl?.textContent, '生死相托', 'Live trust stage badge updates to 生死相托 at 84');
  const originalRelation = relIn.value;
  guestCard.querySelector('[data-guest-reason-preset="old_friend"]').click();
  assert.equal(relIn.value, '久别重逢的旧友');
  guestCard.querySelector('[data-guest-reason-preset="tavern"]').click();
  assert.equal(relIn.value, originalRelation);
  relIn.value = '并肩脱险的战友';
  const rescueBtn = guestCard.querySelector('[data-guest-reason-preset="rescue"]');
  rescueBtn.click();
  assert.ok(reasonIn.value.includes('解围'), 'Clicking rescue preset fills meetReason textarea');
  const travel = { arrivalMode: '追查异常误入', arrivalTime: '三个月前', originTime: '离开拉古那后', arrivalStage: '熟悉', arrivalDetail: '来此寻找旧友' };
  for (const [key,value] of Object.entries(travel)) {
    const field = guestCard.querySelector('[data-arrival-field="' + key + '"]');
    assert.ok(field, key);
    field.value = value;
  }
  reasonIn.value = `${reasonIn.value}（在古拉营地分食苹果结下约定）`;

  const nameIn = env.doc.querySelector('#xbw-opening-root [name="identity.name"]');
  nameIn.value = '时空旅者';
  env.doc.querySelector('#xbw-opening-root #xbw-confirm')?.click();
  await wait(40);
  const openingPromptOut = env.doc.getElementById('send_textarea').value;
  assert.ok(openingPromptOut.includes('异域同行相遇引子'), 'Starter guest mode appends encounter hook');
  assert.ok(openingPromptOut.includes('并肩脱险的战友'), 'Opening prompt preserves custom relation');
  assert.ok(openingPromptOut.includes('在古拉营地分食苹果结下约定'), 'Opening prompt preserves custom meetReason');
  assert.equal(api.getOpeningGuestSelections()['GUEST-CHAR-CARTETHYIA-001'].mode, 'starter');
  assert.equal(api.getOpeningGuestSelections()['GUEST-CHAR-CARTETHYIA-001'].initialForm, 'cartethyia');
  assert.equal(api.getOpeningGuestSelections()['GUEST-CHAR-CARTETHYIA-001'].affection, 75);
  assert.equal(api.getOpeningGuestSelections()['GUEST-CHAR-CARTETHYIA-001'].trust, 84);
  assert.equal(api.getOpeningGuestSelections()['GUEST-CHAR-CARTETHYIA-001'].relation, '并肩脱险的战友');

  const parsedStarter = openingApi.parseOpeningMessage(openingPromptOut);
  for (const [key,value] of Object.entries(travel)) assert.equal(parsedStarter.guestSelections['GUEST-CHAR-CARTETHYIA-001'][key], value);
  assert.ok(!openingPromptOut.includes('一道异界时空裂缝'), 'pool-only characters must not leak arrival hooks');
  assert.equal(api.arrivalSource('XB1-CHAR-MELIA-001', { 作品ID:'fc' }), '');
  assert.equal(api.arrivalSource('XB3-CHAR-RIKU-001', { 作品ID:'fr' }), '');
  assert.equal(api.arrivalSource('FC-CHAR-TYREA-001', { 作品ID:'xb1' }), '');
  assert.equal(api.arrivalSource('XB3-CHAR-MIO-001', { 作品ID:'xb2' }), 'XB3');
  const roster = { 世界:{作品ID:'xb2'}, 世界线:{原著主角处理模式:'存在且不顶替'}, 控制:{跨作品启用:true} };
  assert.equal(api.canOfferWorldbookCharacter('XB3-CHAR-NIA-001', roster), false);
  assert.equal(api.canOfferWorldbookCharacter('XB3-CHAR-MIO-001', roster), true);
  assert.equal(api.canOfferWorldbookCharacter('XB1-CHAR-SHULK-001', roster), true);
  roster.世界线.原著主角处理模式 = '存在且顶替';
  assert.equal(api.canOfferWorldbookCharacter('XB1-CHAR-SHULK-001', roster), false);
  roster.控制.跨作品启用 = false;
  assert.equal(api.canOfferWorldbookCharacter('XB3-CHAR-MIO-001', roster), false);
  assert.equal(api.canOfferWorldbookCharacter('XB2-CHAR-NIA-001', roster), true);
  const across = openingApi.blankProfile();
  across.identity.name = '来访旅人';
  across.opening.workId = 'xb2';
  across.relationships = [{ character:'弥央（XB3-CHAR-MIO-001）', info:'故人重逢', relation:'旧友', ...travel }];
  const reread = openingApi.parseOpeningMessage(openingApi.buildOpeningText(across));
  assert.equal(reread.relationships[0].arrivalMode, travel.arrivalMode);
  assert.equal(reread.relationships[0].info, '故人重逢');
  assert.equal(reread.relationships[0].originTime, travel.originTime);
  const previous = { 当前在场:true, 已知信息:{ 适应阶段:'熟悉', 归返意愿:'正在寻找归途', 接触进展:'远端初联' } };
  assert.equal(api.syncArrivalHistory(previous, 'XB3-CHAR-MIO-001', { 作品ID:'xb2' }), true);
  assert.deepEqual(previous.已知信息, { 来源世界:'XB3', 适应阶段:'熟悉', 归返意愿:'正在寻找归途', 接触进展:'已会合' });
  assert.equal(api.syncArrivalHistory(previous, 'XB3-CHAR-MIO-001', { 作品ID:'xb2' }), false);
  assert.equal(parsedStarter.guestSelections['GUEST-CHAR-CARTETHYIA-001'].mode, 'starter');
  assert.equal(parsedStarter.guestSelections['GUEST-CHAR-CARTETHYIA-001'].initialForm, 'cartethyia');
  assert.equal(parsedStarter.guestSelections['GUEST-CHAR-CARTETHYIA-001'].affection, 75);
  assert.equal(parsedStarter.guestSelections['GUEST-CHAR-CARTETHYIA-001'].trust, 84);
  assert.equal(parsedStarter.guestSelections['GUEST-CHAR-CARTETHYIA-001'].relation, '并肩脱险的战友');
  assert.ok(parsedStarter.guestSelections['GUEST-CHAR-CARTETHYIA-001'].meetReason.includes('在古拉营地分食苹果结下约定'));

  // Backward compatibility check: legacy opening text with ONLY mode=starter parses cleanly
  const legacyParsed = openingApi.parseOpeningMessage(
    '[XBW_OPENING]\n作品ID：xb2\n姓名：旧档旅者\n异域来客：\n- GUEST-CHAR-CARTETHYIA-001 | mode=starter\n[/XBW_OPENING]',
  );
  assert.equal(legacyParsed.guestSelections['GUEST-CHAR-CARTETHYIA-001'].mode, 'starter');
  assert.equal(legacyParsed.guestSelections['GUEST-CHAR-CARTETHYIA-001'].initialForm, 'cartethyia');
  assert.equal(legacyParsed.guestSelections['GUEST-CHAR-CARTETHYIA-001'].affection, 20);
  assert.equal(legacyParsed.guestSelections['GUEST-CHAR-CARTETHYIA-001'].trust, 30);

  // Boundary clamp check
  const clampedNorm = openingApi.normalizeGuestSelections({
    'GUEST-CHAR-CARTETHYIA-001': { mode: 'starter', affection: 180, trust: -15 },
  });
  assert.equal(clampedNorm['GUEST-CHAR-CARTETHYIA-001'].affection, 100);
  assert.equal(clampedNorm['GUEST-CHAR-CARTETHYIA-001'].trust, 0);

  // v0.21.12 Opening uses the selected work before it becomes the live MVU world.
  {
    const native = 'XB3-CHAR-NIA-001', other = 'XB2-CHAR-NIA-001', guest = 'GUEST-CHAR-CARTETHYIA-001';
    const profile = id => ({
      id, name: id === guest ? '卡提希娅' : '尼娅',
      starterLoadout: {
        金钱: 333, 硬通货: { 诺彭金币: 3, 以太结晶: 4, 起源碎片: 5 },
        装备: { 护腕: { 数量: 1 } }, 背包: { 饭团: { 数量: 2 } }, 素材: { 矿石: { 数量: 1 } },
      },
    });
    const lookup = key => key === 'xb3::尼娅' ? profile(native)
      : key === '尼娅' ? profile(other) : [native, other, guest].includes(key) ? profile(key) : null;
    const target = structuredClone(openingRawStat);
    target.角色状态 = {};
    target.世界.作品ID = 'xb2';
    const opening = {
      ...parsedStarter, workId: 'xb3', work: '异度之刃3', relationships: [
        { character: '尼娅' }, { character: '尼娅（' + other + '）' },
        { character: 'XB1-CHAR-SHULK-001' },
      ],
    };
    assert.ok(openingApi.applyOpeningState(target, opening, lookup));
    for (const key of [native, other, guest]) {
      const rec = target.角色状态[key];
      assert.deepEqual([rec.金钱, rec.硬通货.诺彭金币, rec.硬通货.以太结晶, rec.硬通货.起源碎片],
        key === native ? [333, 3, 4, 5] : [0, 0, 0, 0], key);
      assert.ok(rec.初始装备已载入 && rec.背包.装备.护腕 && rec.背包.背包.饭团 && rec.背包.素材.矿石);
    }
    const late = target.角色状态['XB1-CHAR-SHULK-001'];
    assert.equal(late.金钱, 0);
    assert.ok(!late.初始装备已载入);
    assert.ok(api.applyStarterLoadoutToRecord(late, profile('XB1-CHAR-SHULK-001'), target.世界));
    assert.ok(late.背包.装备.护腕 && late.金钱 === 0);
    target.角色状态[other].金钱 = 71;
    assert.equal(openingApi.applyOpeningState(target, opening, lookup), false);
    assert.equal(target.角色状态[other].金钱, 71);
  }

  const initVarTarget = structuredClone(openingRawStat);
  initVarTarget.元数据.身份锁定 = false;
  openingApi.applyOpeningState(initVarTarget, parsedStarter, (...k) => api.getCharacterProfile(...k));
  const starterGuestRecord = initVarTarget.角色状态['GUEST-CHAR-CARTETHYIA-001'];
  assert.ok(starterGuestRecord, 'applyOpeningState seeds GUEST-CHAR-CARTETHYIA-001 in InitVar');
  assert.equal(starterGuestRecord.当前形态, '卡提希娅', 'Starter opens as Cartethyia uniformly');
  assert.deepEqual([...starterGuestRecord.可用形态], ['卡提希娅', '芙露德莉斯']);
  assert.equal(starterGuestRecord.好感度, 75, 'InitVar writes custom affection 75');
  assert.equal(starterGuestRecord._关系阶段, '亲近', 'InitVar updates _关系阶段 to 亲近');
  assert.equal(starterGuestRecord.信任度, 84, 'InitVar writes custom trust 84');
  assert.equal(starterGuestRecord._信任阶段, '生死相托', 'InitVar updates _信任阶段 to 生死相托');
  assert.equal(starterGuestRecord.当前关系标签['并肩脱险的战友'], true, 'InitVar writes custom relation tag');
  assert.ok(starterGuestRecord.已知信息.初遇缘由.includes('在古拉营地分食苹果结下约定'), 'InitVar writes custom meetReason');
  assert.equal(starterGuestRecord.当前在场, true);
  assert.equal(starterGuestRecord.已知信息.适应阶段, '熟悉');
  assert.equal(starterGuestRecord.已知信息.抵达时间, '三个月前');
  assert.equal(starterGuestRecord.已知信息.降临方式, '追查异常误入');
  assert.equal(starterGuestRecord.已知信息.降临补充, '来此寻找旧友');

  await openingApi.applyOpeningGuestWorldbook(parsedStarter.guestSelections);
  assert.equal(env.getWorldbookEntries().find(e => e.uid === 1365).enabled, true, 'Starter Cartethyia activates WB 1365');
  assert.equal(env.getWorldbookEntries().find(e => e.uid === 1366).enabled, false, 'Starter Cartethyia disables WB 1366');

  // v0.21.12 爱弥斯的归来时间随两种形态共用，开局手填和已有记录优先。
  const aemId = 'GUEST-CHAR-AEMEATH-001';
  const ending = '《春风祝颂你的旅途》结束后';
  for (const [form, time] of [['aemeath', ''], ['aemeath_mecha', ''], ['aemeath', '《远航星》开始前']]) {
    const cfg = openingApi.blankProfile();
    cfg.identity.name = '旅人';
    cfg.guestSelections[aemId] = {mode:'starter', initialForm:form, originTime:time};
    const text = openingApi.buildOpeningText(cfg);
    const parsed = openingApi.parseOpeningMessage(text);
    assert.equal(parsed.guestSelections[aemId].originTime, time || ending);
    if (time) assert.ok(!text.includes(ending) && !text.includes('驾驭躯壳'));
    const start = structuredClone(openingRawStat);
    start.元数据.身份锁定 = false;
    openingApi.applyOpeningState(start, parsed);
    assert.equal(start.角色状态[aemId].已知信息.来源时点, time || ending);
  }
  const newRole = {当前在场:true, 已知信息:{来源世界:'拉海洛'}};
  api.syncArrivalHistory(newRole, aemId, {作品ID:'xb2'});
  assert.equal(newRole.已知信息.来源时点, ending);
  const oldRole = {当前在场:true, 初始装备已载入:true, 已知信息:{来源世界:'拉海洛'}};
  api.syncArrivalHistory(oldRole, aemId, {作品ID:'xb2'});
  assert.equal(oldRole.已知信息.来源时点, undefined);
  newRole.已知信息.来源时点 = '原有自设';
  api.syncArrivalHistory(newRole, aemId, {作品ID:'xb2'});
  assert.equal(newRole.已知信息.来源时点, '原有自设');

  // Verify pool_only mode keeps InitVar clean
  const poolProfile = openingApi.blankProfile();
  poolProfile.identity.name = '阿尔特斯行者';
  poolProfile.guestSelections['GUEST-CHAR-CARTETHYIA-001'] = { mode: 'pool_only', initialForm: 'cartethyia' };
  const poolInitVar = structuredClone(openingRawStat);
  poolInitVar.元数据.身份锁定 = false;
  openingApi.applyOpeningState(poolInitVar, openingApi.parseOpeningMessage(openingApi.buildOpeningText(poolProfile)));
  assert.equal(poolInitVar.角色状态['GUEST-CHAR-CARTETHYIA-001'], undefined, 'pool_only does NOT pre-place Cartethyia into InitVar 角色状态');

  // Verify disabled mode sets metadata and blocks guest WB on autoSwitchWorldbook
  const disabledProfile = openingApi.blankProfile();
  disabledProfile.identity.name = '纯正原著旅人';
  disabledProfile.guestSelections['GUEST-CHAR-CARTETHYIA-001'] = { mode: 'disabled', initialForm: 'cartethyia' };
  const disabledInitVar = structuredClone(openingRawStat);
  disabledInitVar.元数据.身份锁定 = false;
  openingApi.applyOpeningState(disabledInitVar, openingApi.parseOpeningMessage(openingApi.buildOpeningText(disabledProfile)));
  assert.equal(api.getOpeningGuestSelections()['GUEST-CHAR-CARTETHYIA-001'].mode, 'disabled');
  env.setStatData(disabledInitVar);
  await api.autoSwitchWorldbook(true);
  assert.equal(env.getWorldbookEntries().find(e => e.uid === 1365).enabled, false);
  assert.equal(env.getWorldbookEntries().find(e => e.uid === 1366).enabled, false);

  // 17. v0.20.0-fix Secondary Form Dedupe Across Console, Profiles, Worldbook Console & Visuals Selector
  assert.equal(api.isSecondaryFormRoleId('GUEST-CHAR-FLEURDELYS-001'), true, 'isSecondaryFormRoleId identifies Fleurdelys');
  assert.equal(api.isSecondaryFormRoleId('GUEST-CHAR-CARTETHYIA-001'), false, 'Cartethyia primary ID is NOT secondary');
  assert.equal(api.isSecondaryFormRoleId('XB2-CHAR-MYTHRA-001'), false, 'Standalone XB2 Mythra is NOT filtered');
  assert.equal(api.isSecondaryFormRoleId('XB2-CHAR-PNEUMA-001'), false, 'Standalone XB2 Pneuma is NOT filtered');

  await api.refreshCharacterProfiles(true);
  const allProfiles = api.getAllCharacterProfiles();
  assert.ok(allProfiles.some(p => p.id === 'GUEST-CHAR-CARTETHYIA-001'), 'getAllCharacterProfiles keeps Cartethyia');
  assert.equal(allProfiles.some(p => p.id === 'GUEST-CHAR-FLEURDELYS-001'), false, 'getAllCharacterProfiles filters out GUEST-CHAR-FLEURDELYS-001');

  // Put starterGuestRecord into live stat_data, confirm Worldbook Console & Visuals Console dedupe + switchCharacterForm works
  const consoleCheckStat = structuredClone(initVarTarget);
  consoleCheckStat.元数据.身份锁定 = true;
  consoleCheckStat.角色状态['GUEST-CHAR-CARTETHYIA-001'] = structuredClone(starterGuestRecord);
  env.setStatData(consoleCheckStat);
  const wbConsoleSwitch = await api.switchCharacterForm('GUEST-CHAR-CARTETHYIA-001', 'fleurdelys');
  assert.equal(wbConsoleSwitch.ok, true, 'In-game dual-form switch to Fleurdelys remains fully operational');

  api.openWorldbookConsole();
  await wait(40);
  const wbRows = [...env.doc.querySelectorAll('#xbw-console-overlay .xbw-worldbook-row')];
  const wbPairBadges = [...env.doc.querySelectorAll('#xbw-console-overlay .xbw-worldbook-current')].map(el => el.dataset.pairId);
  assert.ok(wbPairBadges.includes('GUEST-CHAR-CARTETHYIA-001'), 'Worldbook console lists Cartethyia once');
  assert.equal(wbPairBadges.includes('GUEST-CHAR-FLEURDELYS-001'), false, 'Worldbook console hides duplicate GUEST-CHAR-FLEURDELYS-001 row');
  const cartWbRow = wbRows.find(r => r.querySelector('[data-pair-id="GUEST-CHAR-CARTETHYIA-001"]'));
  assert.ok(cartWbRow?.textContent.includes('双形态联动'), 'Worldbook console annotates linked dual-form row');
  assert.ok(cartWbRow?.textContent.includes('当前：芙露德莉斯'), 'Worldbook console reflects active Fleurdelys form live');
  const cartWbProBtn = [...(cartWbRow?.querySelectorAll('button') || [])].find(b => b.textContent === '详细');
  cartWbProBtn?.click();
  await wait(40);
  assert.equal(env.getWorldbookEntries().find(e => e.uid === 1366).enabled, true, 'Clicking Pro on linked Cartethyia row activates Fleurdelys WB 1366 while Fleurdelys is active');

  await api.openVisualsConsole();
  await wait(40);
  const visOptions = [...env.doc.querySelectorAll('#xbw-console-overlay select option')].map(o => o.value);
  assert.ok(visOptions.includes('GUEST-CHAR-CARTETHYIA-001'), 'Visuals dropdown includes Cartethyia');
  assert.equal(visOptions.includes('GUEST-CHAR-FLEURDELYS-001'), false, 'Visuals character dropdown excludes duplicate Fleurdelys option');

  // 18. v0.20.2 Unified Companion Hub + getCharacterVisuals Bridge + Native/Custom Companion Cards & Roundtrip
  // 18.1 Verify HOST.__XBW_CONSOLE__.getCharacterVisuals & prototype pollution safety
  assert.equal(typeof api.getCharacterVisuals, 'function', 'HOST.__XBW_CONSOLE__.getCharacterVisuals exported');
  const pyraVis = api.getCharacterVisuals('XB2-CHAR-PYRA-001');
  assert.ok(/^(https:\/\/images\.weserv\.nl\/|blob:)/.test(pyraVis.avatarUrl), 'getCharacterVisuals resolves proxied Pyra avatar URL or cached blob');
  assert.ok(/^(https:\/\/images\.weserv\.nl\/|blob:)/.test(pyraVis.portraitUrl), 'getCharacterVisuals resolves proxied Pyra portrait URL or cached blob');
  assert.equal(pyraVis.workId, 'xb2', 'getCharacterVisuals resolves xb2 workId for Pyra');
  assert.ok(pyraVis.accentColor, 'getCharacterVisuals resolves accentColor for Pyra');
  assert.equal(api.getCharacterVisuals('焰').avatarUrl, pyraVis.avatarUrl, 'getCharacterVisuals supports bare name lookup');
  const niaXb3Vis = api.getCharacterVisuals('XB3-CHAR-NIA-001');
  assert.ok(niaXb3Vis.avatarUrl.startsWith('https://pic.91qubaobao.com/'), 'getCharacterVisuals resolves XB3 Nia avatar WebP');
  const cartVisForm = api.getCharacterVisuals('GUEST-CHAR-CARTETHYIA-001', 'cartethyia');
  const fleurVisForm = api.getCharacterVisuals('GUEST-CHAR-CARTETHYIA-001', 'fleurdelys');
  assert.ok(/^(https:\/\/pic\.91qubaobao\.com\/|blob:)/.test(cartVisForm.avatarUrl), 'Cartethyia resolves WebP or cached blob avatar');
  assert.ok(/^(https:\/\/pic\.91qubaobao\.com\/|blob:)/.test(fleurVisForm.portraitUrl), 'Fleurdelys resolves WebP or cached blob portrait');
  assert.equal(cartVisForm.accentColor, '#8FC7E8', 'Cartethyia form resolves blue accent');
  assert.equal(fleurVisForm.accentColor, '#E0C070', 'Fleurdelys formOverride resolves gold accent');
  assert.notEqual(cartVisForm.portraitUrl, fleurVisForm.portraitUrl, 'formOverride switches portrait URL');
  for (const unsafeKey of ['__proto__', 'constructor', 'prototype', '$bad']) {
    const unsafeVis = api.getCharacterVisuals(unsafeKey);
    assert.deepEqual({ ...unsafeVis }, { avatarUrl: '', portraitUrl: '', accentColor: '', workId: '', displayName: '' }, `getCharacterVisuals blocks prototype key ${unsafeKey}`);
  }
  const toStringVis = api.getCharacterVisuals('toString');
  assert.equal(toStringVis.avatarUrl, '', 'Object.hasOwn blocks toString prototype leak on avatarUrl');
  assert.equal(toStringVis.portraitUrl, '', 'Object.hasOwn blocks toString prototype leak on portraitUrl');
  assert.ok(api.getCharacterVisual('焰'), 'Legacy getCharacterVisual helper preserved');

  // 18.2 Unified Dual-Tab Hub structure, zero range sliders & tab switching + live count badges
  const hubEl = env.doc.querySelector('#xbw-opening-root [data-xbw-companion-hub="1"]');
  assert.ok(hubEl, 'Opening UI renders unified [data-xbw-companion-hub="1"]');
  assert.equal(hubEl.querySelectorAll('input[type="range"]').length, 0, 'Companion hub renders ZERO range sliders');
  const nativeTabBtn = hubEl.querySelector('[data-companion-tab="native"]');
  const guestTabBtn = hubEl.querySelector('[data-companion-tab="guest"]');
  const nativePanel = hubEl.querySelector('[data-companion-panel="native"]');
  const guestPanel = hubEl.querySelector('[data-companion-panel="guest"]');
  const nativeCountEl = hubEl.querySelector('[data-companion-count="native"]');
  const guestCountEl = hubEl.querySelector('[data-companion-count="guest"]');
  assert.ok(nativeTabBtn && guestTabBtn && nativePanel && guestPanel, 'Dual tabs & panels exist');
  assert.equal(nativePanel.hidden, false, 'Native companion tab starts visible');
  assert.equal(guestPanel.hidden, true, 'Guest tab starts collapsed');
  assert.equal(guestCountEl?.textContent, '9', 'Guest tab badge reports 9 when all 9 guests enabled');

  guestTabBtn.click();
  assert.equal(guestPanel.hidden, false, 'Clicking guest tab reveals guest panel');
  assert.equal(nativePanel.hidden, true, 'Clicking guest tab hides native panel');
  const guestDisabledBtn = guestPanel.querySelector('.xbw-guest-mode-btn[data-guest-mode="disabled"]');
  const guestPoolBtn = guestPanel.querySelector('.xbw-guest-mode-btn[data-guest-mode="pool_only"]');
  guestDisabledBtn?.click();
  assert.equal(guestCountEl?.textContent, '8', 'Guest tab badge drops to 8 when 1 guest disabled');
  guestPoolBtn?.click();
  assert.equal(guestCountEl?.textContent, '9', 'Guest tab badge returns to 9 in pool_only mode');
  nativeTabBtn.click();
  assert.equal(nativePanel.hidden, false, 'Clicking native tab switches back cleanly');

  // 18.3 Selecting play_original Rex auto-syncs default native cards (including standby Corinne & active Azurda)
  const openWorkSel = env.doc.querySelector('#xbw-opening-root [name="opening.work"]');
  const openProtagModeSel = env.doc.querySelector('#xbw-protagonist-mode');
  const openPlayedSel = env.doc.querySelector('#xbw-played-protagonist');
  assert.ok(openWorkSel && openProtagModeSel && openPlayedSel, 'Work & protagonist mode selectors exist');
  openWorkSel.value = 'xb2';
  openWorkSel.dispatchEvent(new env.ctx.Event('change', { bubbles: true }));
  openProtagModeSel.value = 'play_original';
  openProtagModeSel.dispatchEvent(new env.ctx.Event('change', { bubbles: true }));
  openPlayedSel.value = 'XB2-CHAR-REX-001';
  openPlayedSel.dispatchEvent(new env.ctx.Event('change', { bubbles: true }));
  await wait(30);

  const rexNativeCards = [...nativePanel.querySelectorAll('.xbw-companion-card[data-companion-kind="native"]')];
  assert.equal(rexNativeCards.length, 2, 'Play-original Rex auto-syncs Azurda + Corinne native cards');
  assert.equal(nativeCountEl?.textContent, '2', 'Native tab badge tracks card count');
  const azurdaCard = rexNativeCards.find(c => c.dataset.companionId === 'XB2-CHAR-AZURDA-001');
  const corinneCard = rexNativeCards.find(c => c.dataset.companionId === 'XB2-CHAR-CORINNE-001');
  assert.ok(azurdaCard && corinneCard, 'Rex preset creates Azurda (in-scene) & Corinne (standby) cards');
  assert.equal(azurdaCard.querySelector('[data-companion-presence="true"]')?.getAttribute('aria-checked'), 'true', 'Azurda defaults to in-scene');
  assert.equal(corinneCard.querySelector('[data-companion-presence="false"]')?.getAttribute('aria-checked'), 'true', 'Corinne defaults to standby');

  // 18.4 Picker scope, guest/secondary dedupe, add native (Pyra w/ visuals & Nia), remove Nia & add custom card with negative affection
  const pickerToggleBtn = nativePanel.querySelector('[data-companion-picker-toggle="1"]');
  const pickerDrawer = nativePanel.querySelector('[data-companion-picker="1"]');
  assert.equal(pickerDrawer.hidden, true, 'Picker drawer starts collapsed');
  pickerToggleBtn.click();
  assert.equal(pickerDrawer.hidden, false, 'Clicking toggle expands picker drawer');

  const allScopeBtn = pickerDrawer.querySelector('[data-companion-scope="all"]');
  const currentScopeBtn = pickerDrawer.querySelector('[data-companion-scope="current"]');
  const pickerGrid = pickerDrawer.querySelector('[data-companion-picker-grid="1"]');
  const pickerSearch = pickerDrawer.querySelector('[data-companion-search="1"]');
  allScopeBtn.click();
  const allPickIds = [...pickerGrid.querySelectorAll('[data-companion-pick-id]')].map(el => el.dataset.companionPickId);
  assert.ok(allPickIds.length >= 30, 'All-7-works scope lists canon roster');
  assert.equal(allPickIds.includes('GUEST-CHAR-CARTETHYIA-001'), false, 'Native picker strictly excludes guest Cartethyia');
  assert.equal(allPickIds.includes('GUEST-CHAR-FLEURDELYS-001'), false, 'Native picker strictly excludes secondary form Fleurdelys');
  assert.equal(allPickIds.includes('GUEST-CHAR-AEMEATH-MECHA-001'), false, 'Native picker strictly excludes secondary form Aemeath Mecha');
  assert.equal(allPickIds.includes('GUEST-CHAR-YESHUNGUANG-MINGXIN-001'), false, 'Native picker strictly excludes secondary form Ye Shunguang Mingxin');
  assert.equal(allPickIds.includes('GUEST-CHAR-MIKOTO-001'), false, 'Native picker strictly excludes guest Mikoto');

  currentScopeBtn.click();
  pickerSearch.value = '焰';
  pickerSearch.dispatchEvent(new env.ctx.Event('input', { bubbles: true }));
  const pyraTile = pickerGrid.querySelector('[data-companion-pick-id="XB2-CHAR-PYRA-001"]');
  assert.ok(pyraTile, 'Search finds Pyra in xb2 scope');
  pyraTile.click();
  const pyraCard = [...nativePanel.querySelectorAll('.xbw-companion-card[data-companion-kind="native"]')]
    .find(c => c.dataset.companionId === 'XB2-CHAR-PYRA-001');
  assert.ok(pyraCard, 'Clicking Pyra tile creates Pyra native card');
  assert.equal(pyraCard.querySelector('.xbw-guest-avatar img')?.getAttribute('src'), pyraVis.avatarUrl, 'Pyra card renders hydrated avatar URL');
  assert.equal(pyraCard.querySelector('.xbw-guest-portrait img')?.getAttribute('src'), pyraVis.portraitUrl, 'Pyra card renders hydrated portrait URL');

  pickerSearch.value = '尼娅';
  pickerSearch.dispatchEvent(new env.ctx.Event('input', { bubbles: true }));
  const niaTile = pickerGrid.querySelector('[data-companion-pick-id="XB2-CHAR-NIA-001"]');
  assert.ok(niaTile, 'Search finds Nia in xb2 scope');
  niaTile.click();
  const afterAddCount = nativePanel.querySelectorAll('.xbw-companion-card[data-companion-kind="native"]').length;
  assert.equal(afterAddCount, rexNativeCards.length + 2, 'Clicking picker tiles appends Pyra + Nia cards');
  assert.equal(nativeCountEl?.textContent, String(afterAddCount), 'Badge updates after adding Pyra & Nia');

  const niaCard = [...nativePanel.querySelectorAll('.xbw-companion-card[data-companion-kind="native"]')]
    .find(c => c.dataset.companionId === 'XB2-CHAR-NIA-001' || c.textContent.includes('尼娅'));
  const arrivalBox = niaCard.querySelector('[data-arrival-editor]');
  assert.equal(arrivalBox.hidden, true);
  openWorkSel.value = 'xb1';
  openWorkSel.dispatchEvent(new env.ctx.Event('change', { bubbles:true }));
  assert.equal(arrivalBox.hidden, false);
  openWorkSel.value = 'xb2';
  openWorkSel.dispatchEvent(new env.ctx.Event('change', { bubbles:true }));
  assert.equal(arrivalBox.hidden, true);
  niaCard?.querySelector('[data-companion-remove="1"]')?.click();
  const afterRemoveCount = nativePanel.querySelectorAll('.xbw-companion-card[data-companion-kind="native"]').length;
  assert.equal(afterRemoveCount, rexNativeCards.length + 1, 'Removing Nia decrements native card count');

  // Add custom original character with negative affection, standby presence & quick preset
  nativePanel.querySelector('[data-companion-add-custom="1"]').click();
  const allNativeCardsNow = [...nativePanel.querySelectorAll('.xbw-companion-card[data-companion-kind="native"]')];
  const customCard = allNativeCardsNow[allNativeCardsNow.length - 1];
  const customNameIn = customCard.querySelector('[data-companion-field="character"]');
  const customAffIn = customCard.querySelector('[data-companion-field="affection"]');
  const customTrustIn = customCard.querySelector('[data-companion-field="trust"]');
  const customRelIn = customCard.querySelector('[data-companion-field="relation"]');
  const customInfoIn = customCard.querySelector('[data-companion-field="info"]');
  const customAffStage = customCard.querySelector('[data-companion-stage="affection"]');
  const customTrustStage = customCard.querySelector('[data-companion-stage="trust"]');
  const standbyBtn = customCard.querySelector('[data-companion-presence="false"]');
  const crisisBtn = customCard.querySelector('[data-companion-reason-preset="crisis_aid"]');
  assert.ok(customNameIn && customAffIn && customTrustIn && customRelIn && customInfoIn && standbyBtn && crisisBtn, 'Custom native card renders all inputs & presets');
  assert.equal(customAffIn.type, 'number', 'Native affection uses numeric input');
  assert.equal(customAffIn.min, '-100', 'Native affection supports negative canon range (-100)');
  assert.equal(customTrustIn.type, 'number', 'Native trust uses numeric input');

  customNameIn.value = '艾尔莎';
  customNameIn.dispatchEvent(new env.ctx.Event('input', { bubbles: true }));
  customNameIn.dispatchEvent(new env.ctx.Event('change', { bubbles: true }));
  customAffIn.value = '-35';
  customAffIn.dispatchEvent(new env.ctx.Event('input', { bubbles: true }));
  assert.equal(customAffStage?.textContent, '反感', 'Negative affection -35 displays stage 反感');
  customTrustIn.value = '62';
  customTrustIn.dispatchEvent(new env.ctx.Event('input', { bubbles: true }));
  assert.equal(customTrustStage?.textContent, '深度信赖', 'Trust 62 displays stage 深度信赖');
  customRelIn.value = '旧日线人';
  standbyBtn.click();
  crisisBtn.click();
  assert.ok(customInfoIn.value.includes('危机'), 'Clicking crisis_aid preset fills info textarea');

  // 18.5 Full round-trip: formToProfile -> buildOpeningText -> parseOpeningMessage -> InitVar & custom-mode auto-preset cleanup
  env.doc.querySelector('#xbw-opening-root #xbw-confirm')?.click();
  await wait(40);
  const v0202Prompt = env.doc.getElementById('send_textarea').value;
  assert.ok(v0202Prompt.includes('艾尔莎') && v0202Prompt.includes('好感度 -35') && v0202Prompt.includes('当前在场：否'), 'Opening prompt serializes negative affection and standby presence');
  const parsedV0202 = openingApi.parseOpeningMessage(v0202Prompt);
  const elsaRel = parsedV0202.relationships.find(r => r.character === '艾尔莎');
  assert.ok(elsaRel, 'parseOpeningMessage recovers custom relationship row');
  assert.equal(elsaRel.affection, -35);
  assert.equal(elsaRel.trust, 62);
  assert.equal(elsaRel.present, false);
  assert.equal(elsaRel.relation, '旧日线人');

  const roundTripInit = structuredClone(openingRawStat);
  roundTripInit.元数据.身份锁定 = false;
  openingApi.applyOpeningState(roundTripInit, parsedV0202, (...k) => api.getCharacterProfile(...k));
  assert.equal(roundTripInit.角色状态['XB2-CHAR-PYRA-001']?.当前在场, true, 'InitVar preserves Pyra present=true');
  assert.equal(roundTripInit.角色状态['XB2-CHAR-AZURDA-001']?.当前在场, true, 'InitVar preserves Azurda present=true');
  assert.equal(roundTripInit.角色状态['XB2-CHAR-CORINNE-001']?.当前在场, false, 'InitVar preserves Corinne preset standby 当前在场=false');
  const elsaRole = Object.values(roundTripInit.角色状态).find(r => r?.显示名 === '艾尔莎');
  assert.ok(elsaRole, 'InitVar seeds custom character 艾尔莎');
  assert.equal(elsaRole.好感度, -35);
  assert.equal(elsaRole.信任度, 62);
  assert.equal(elsaRole.当前在场, false, 'InitVar preserves standby 当前在场=false');
  assert.equal(elsaRole.当前关系标签?.['旧日线人'], true);

  // Switch protagonist mode back to custom: clears autoPreset cards while keeping manual native & custom cards
  openProtagModeSel.value = 'custom';
  openProtagModeSel.dispatchEvent(new env.ctx.Event('change', { bubbles: true }));
  await wait(20);
  const remainingCardsAfterReset = [...nativePanel.querySelectorAll('.xbw-companion-card[data-companion-kind="native"]')];
  assert.equal(remainingCardsAfterReset.some(c => Boolean(c.dataset.xbwAutoPreset)), false, 'Switching to custom clears auto-preset native cards');
  assert.equal(remainingCardsAfterReset.length, 2, 'Manually added native (Pyra) & custom (艾尔莎) cards survive custom-mode cleanup');

  // Free-mode shape, era isolation, travel defaults and reversible UI selection.
  {
    const open = env.doc.querySelector('#xbw-opening-root');
    const selector = open.querySelector('#xbw-opening-mode');
    const choose = value => {
      selector.value = value;
      selector.dispatchEvent(new env.ctx.Event('change', { bubbles: true }));
    };
    const ctrl = open._xbwCompanionCtrl;
    const original = ctrl.readRelationships().length;
    assert.equal(selector.value, 'main');
    choose('free');
    assert.equal(openProtagModeSel.value, 'coexist');
    open.querySelector('[data-free-pick="all"]').click();
    const all = ctrl.readRelationships().map(row => row.character);
    assert.equal(all.length, new Set(all).size);
    assert.ok(all.some(s => s.includes('XB2-CHAR-NIA-001')) && all.some(s => s.includes('XB3-CHAR-NIA-001')));
    assert.ok(Object.values(ctrl.readGuests()).every(g => ['disabled','starter'].includes(g.mode)));
    open.querySelector('[data-free-pick="none"]').click();
    assert.equal(ctrl.readRelationships().length, original);
    choose('main');
    assert.equal(ctrl.readRelationships().length, original);
    const from = cfg => {
      const out = {};
      assert.ok(openingApi.applyOpeningState(out, openingApi.parseOpeningMessage(openingApi.buildOpeningText(cfg))));
      return out;
    };
    const cfg = openingApi.blankProfile();
    cfg.identity.name = '旅者';
    assert.equal(from(cfg).世界.模式, '主线');
    cfg.opening.mode = 'free';
    cfg.generationSettings.detailedCharacterLimit = 5;
    const past = 'XB2-CHAR-NIA-001', later = 'XB3-CHAR-NIA-001';
    cfg.relationships = [
      { character: '尼娅（' + past + '）', present: true, affection: 63, info:'早就认识' },
      { character: '尼娅（' + later + '）', quick:true, present:true },
      { character: '弥央（XB3-CHAR-MIO-001）', arrivalMode:'主动跨越', arrivalTime:'两年前', arrivalStage:'熟悉' },
    ];
    cfg.guestSelections['GUEST-CHAR-AEMEATH-001'].mode = 'starter';
    cfg.guestSelections['GUEST-CHAR-CARTETHYIA-001'].mode = 'disabled';
    const data = from(cfg), people = data.角色状态;
    assert.equal(data.世界.模式, '自由模式');
    assert.equal(data.世界线.原著主角处理模式, '存在且不顶替');
    assert.equal(data.控制.详细角色上限, 5);
    assert.equal(data.剧情状态.章节可推进, false);
    assert.doesNotMatch(data.剧情状态.当前事件, /-C\d+-E/);
    assert.equal(people[past].好感度, 63);
    assert.equal(people[past].已知信息.降临方式, undefined);
    assert.equal(people[later].好感度, 0);
    assert.equal(people[later].已知信息.降临方式, '时空隧道');
    assert.equal(people[later].金钱, 0);
    assert.equal(people['GUEST-CHAR-AEMEATH-001'].已知信息.降临方式, '时空隧道');
    assert.equal(people['XB3-CHAR-MIO-001'].已知信息.降临方式, '主动跨越');
    assert.equal(people['XB3-CHAR-MIO-001'].已知信息.抵达时间, '两年前');
    assert.equal(data.控制.散落地点[later], undefined);
    assert.equal(data.控制.散落地点['GUEST-CHAR-CARTETHYIA-001'], undefined);
    assert.equal(Object.keys(people).length, 4);
    assert.ok(new Set(Object.values(data.控制.散落地点)).size >= 2);
    assert.ok(api.canOfferWorldbookCharacter(past, data) && api.canOfferWorldbookCharacter(later, data));
    cfg.identityFlow = { protagonistMode:'play_original', playedProtagonistId:'XB2-CHAR-REX-001' };
    cfg.identity.name = '莱克斯';
    cfg.relationships = ['XB2','FR'].map(work => ({ character:'莱克斯（' + work + '-CHAR-REX-001）', quick:true }));
    const playing = from(cfg);
    assert.equal(playing.角色状态['XB2-CHAR-REX-001'], undefined);
    assert.ok(playing.角色状态['FR-CHAR-REX-001']?.当前在场);
    assert.equal(api.canOfferWorldbookCharacter('XB2-CHAR-REX-001', playing), false);
    assert.equal(api.canOfferWorldbookCharacter('FR-CHAR-REX-001', playing), true);
    cfg.opening.workId = 'fc';
    cfg.identityFlow.playedProtagonistId = 'XB1-CHAR-SHULK-001';
    assert.equal(from(cfg).世界线.扮演原著主角ID, 'FC-CHAR-SHULK-001');
    cfg.opening.workId = 'torna';
    cfg.identityFlow.playedProtagonistId = 'XB2-CHAR-MYTHRA-001';
    assert.equal(from(cfg).世界线.扮演原著主角ID, 'TORNA-CHAR-MYTHRA-001');
    assert.notEqual(api.eraDisplayName('TORNA-CHAR-ADDAM-001','阿德尔',data), api.eraDisplayName('XB2-CHAR-ADDAM-001','阿德尔',data));
  }

  // 19. v0.21.12 Version Sync + 0008 Worldbook Prompt Slimming + All 9 Guests / 3 Dual-Form Switches / Mikoto Minor Lock
  const manifestJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
  const pkgJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const cardMetaJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/card.meta.json'), 'utf8'));
  const zodSrc = fs.readFileSync(path.join(ROOT, 'src/scripts/03-Zod.js'), 'utf8');
  const consoleSrcText = fs.readFileSync(CONSOLE_JS_PATH, 'utf8');
  assert.equal(manifestJson.cardVersion, '0.23.0', 'manifest.json cardVersion bumped to 0.23.0');
  assert.equal(manifestJson.packaging?.artifactBasename, 'XenobladeWorld-v0.23.0', 'manifest.json artifactBasename bumped to v0.23.0');
  assert.equal(pkgJson.version, '0.23.0', 'package.json version bumped to 0.23.0');
  assert.equal(cardMetaJson.dataMeta?.character_version, '0.23.0', 'card.meta.json character_version bumped to 0.23.0');
  assert.ok(openingSrc.includes("const BUILD = '0.23.0';"), '01-XBW_Opening.js BUILD bumped to 0.23.0');
  assert.equal(openingSrc.includes('3.0 抽卡'), false, '01-XBW_Opening.js removes stale 3.0 gacha copy');
  assert.ok(consoleSrcText.includes("卡版本: '0.23.0'"), '02-XBW_Console.js fallback 卡版本 bumped to 0.23.0');
  assert.equal(api.revision, 'v0.23.0-20261216', 'HOST.__XBW_CONSOLE__.revision bumped to v0.23.0-20261216');
  assert.ok(zodSrc.includes("卡版本: z.string().prefault('0.23.0')"), '03-Zod.js 卡版本 bumped to 0.23.0');

  // 20. v0.21.12 All 9 Guests, 3 Dual-Form Groups, 3 Secondary ID Blocks & Mikoto Minor Desire Lock
  const expectedPrimaryGuestIds = [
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
  const expectedSecondaryGuestIds = [
    'GUEST-CHAR-FLEURDELYS-001',
    'GUEST-CHAR-AEMEATH-MECHA-001',
    'GUEST-CHAR-YESHUNGUANG-MINGXIN-001',
  ];
  assert.deepEqual(Object.keys(guestReg), expectedPrimaryGuestIds, 'GUEST_REGISTRY registers all 9 primary guests in order');
  expectedSecondaryGuestIds.forEach(secId => {
    assert.equal(api.isSecondaryFormRoleId(secId), true, `isSecondaryFormRoleId blocks ${secId}`);
  });
  expectedPrimaryGuestIds.forEach(primId => {
    assert.equal(api.isSecondaryFormRoleId(primId), false, `isSecondaryFormRoleId allows primary ${primId}`);
    const vis = api.getCharacterVisuals(primId);
    assert.ok(/^(https:\/\/pic\.91qubaobao\.com\/i\/[A-Za-z0-9]+\.webp|blob:)/.test(vis.avatarUrl), `${primId} resolves pic.91qubaobao.com or cached blob avatar (got: ${vis.avatarUrl})`);
    assert.ok(/^(https:\/\/pic\.91qubaobao\.com\/i\/[A-Za-z0-9]+\.webp|blob:)/.test(vis.portraitUrl), `${primId} resolves pic.91qubaobao.com or cached blob portrait (got: ${vis.portraitUrl})`);
  });

  const openingGuestCards = [...env.doc.querySelectorAll('#xbw-opening-root .xbw-guest-card[data-guest-id]')];
  assert.equal(openingGuestCards.length, 9, 'Opening guest panel renders all 9 primary guest cards');
  assert.equal(env.doc.querySelectorAll('#xbw-opening-root input[type="range"]').length, 0, 'Opening UI has zero range sliders');
  assert.ok(env.doc.querySelector('#xbw-opening-root [data-guest-minor-lock="GUEST-CHAR-MIKOTO-001"]'), 'Mikoto card displays minor protection desire-lock pill');

  // Test Aemeath & Ye Shunguang dual-form switching + WB UID toggle (1369->1371, 1373->1375)
  const dualMultiStat = env.getStatData();
  dualMultiStat.角色状态['GUEST-CHAR-AEMEATH-001'] = {
    显示名: '爱弥斯',
    当前形态: '爱弥斯',
    好感度: 55,
    信任度: 62,
    情欲度: 14,
    已知信息: { 异域约定: '星海之约不可覆盖' },
  };
  dualMultiStat.角色状态['GUEST-CHAR-YESHUNGUANG-001'] = {
    显示名: '叶瞬光',
    当前形态: '叶瞬光',
    好感度: 70,
    信任度: 78,
    情欲度: 22,
    已知信息: { 日记备忘: '剑意留痕' },
  };
  dualMultiStat.角色状态['GUEST-CHAR-MIKOTO-001'] = {
    显示名: '御坂美琴',
    身份标签: '超电磁炮（14岁未成年）',
    好感度: 60,
    信任度: 65,
    情欲度: 0,
    _情欲阶段: '不适用',
  };
  env.setStatData(dualMultiStat);
  checkGuestVisuals('GUEST-CHAR-AEMEATH-001', 'aemeath');
  checkGuestVisuals('GUEST-CHAR-YESHUNGUANG-001', 'yeshunguang');
  const aemSw = await api.switchCharacterForm('GUEST-CHAR-AEMEATH-001', 'aemeath_mecha');
  assert.equal(aemSw.ok, true, 'Aemeath switches to Aemeath Mecha form');
  checkGuestVisuals('GUEST-CHAR-AEMEATH-001', 'aemeath_mecha');
  const afterAem = env.getStatData().角色状态['GUEST-CHAR-AEMEATH-001'];
  assert.equal(afterAem.显示名, '爱弥斯·隧者兵装');
  assert.equal(afterAem.好感度, 55, 'Aemeath dual-form switch preserves affection');
  assert.equal(afterAem.信任度, 62, 'Aemeath dual-form switch preserves trust');
  assert.equal(afterAem.情欲度, 14, 'Aemeath dual-form switch preserves desire');
  assert.equal(afterAem.已知信息.异域约定, '星海之约不可覆盖');
  assert.equal(env.getWorldbookEntries().find(e => e.uid === 1371).enabled, true, 'Aemeath Mecha enables WB 1371');
  assert.equal(env.getWorldbookEntries().find(e => e.uid === 1369).enabled, false, 'Aemeath Mecha disables WB 1369');

  const ysgSw = await api.switchCharacterForm('GUEST-CHAR-YESHUNGUANG-001', 'yeshunguang_mingxin');
  assert.equal(ysgSw.ok, true, 'Ye Shunguang switches to Mingxin form');
  checkGuestVisuals('GUEST-CHAR-YESHUNGUANG-001', 'yeshunguang_mingxin');
  const afterYsg = env.getStatData().角色状态['GUEST-CHAR-YESHUNGUANG-001'];
  assert.equal(afterYsg.显示名, '叶瞬光·明心境');
  assert.equal(afterYsg.好感度, 70, 'Ye Shunguang dual-form switch preserves affection');
  assert.equal(env.getWorldbookEntries().find(e => e.uid === 1375).enabled, true, 'Ye Shunguang Mingxin enables WB 1375');
  assert.equal(env.getWorldbookEntries().find(e => e.uid === 1373).enabled, false, 'Ye Shunguang Mingxin disables WB 1373');

  // Verify Mikoto hard desire lock
  assert.equal(guestReg['GUEST-CHAR-MIKOTO-001'].hardDesireLocked, true, 'GUEST_REGISTRY marks Mikoto hardDesireLocked: true');
  assert.equal(guestReg['GUEST-CHAR-MIKOTO-001'].safetyTier, 'minor', 'GUEST_REGISTRY marks Mikoto safetyTier: minor');
  const mikotoStat = env.getStatData();
  mikotoStat.控制 = { ...(mikotoStat.控制 || {}), 兽形情欲启用: true };
  mikotoStat.角色状态['GUEST-CHAR-MIKOTO-001'].情欲度 = 45;
  env.setStatData(mikotoStat);
  const mikotoModel = api.getCharacterModels(env.getStatData()).find(m => m.id === 'GUEST-CHAR-MIKOTO-001');
  assert.ok(mikotoModel, 'Mikoto appears in character models');
  assert.equal(mikotoModel.desireLocked, true, 'Mikoto desireLocked must be true even if non-human toggle enabled');
  assert.equal(mikotoModel.desire, 0, 'Mikoto desire forced back to 0');
  assert.equal(mikotoModel.desireStage, '不适用', 'Mikoto desireStage forced to 不适用');

  api.openWorldbookConsole();
  await wait(30);
  const wbBadgesV21 = [...env.doc.querySelectorAll('#xbw-console-overlay .xbw-worldbook-current')].map(el => el.dataset.pairId);
  expectedSecondaryGuestIds.forEach(secId => {
    assert.equal(wbBadgesV21.includes(secId), false, `Worldbook console excludes secondary ${secId}`);
  });
  await api.openVisualsConsole();
  await wait(30);
  const visOptsV21 = [...env.doc.querySelectorAll('#xbw-console-overlay select option')].map(o => o.value);
  expectedSecondaryGuestIds.forEach(secId => {
    assert.equal(visOptsV21.includes(secId), false, `Visuals dropdown excludes secondary ${secId}`);
  });
  assert.ok(zodSrc.includes('已装配晶片: 可选文本值.prefault('), '03-Zod.js keeps 已装配晶片 optional legacy field');

  // Verify 0008_小手机与抽卡同步.md slimming: zero 核心晶片/equippedChip/已装配晶片, preserves 3 intros + multiform + <xbw_msg>/<xbw_call> + transfer rule
  const wb0008Raw = fs.readFileSync(path.join(ROOT, 'src/worldbook/system/0008_小手机与抽卡同步.md'), 'utf8');
  assert.equal(wb0008Raw.includes('核心晶片'), false, '0008 removes 核心晶片 references');
  assert.equal(wb0008Raw.includes('equippedChip'), false, '0008 removes equippedChip references');
  assert.equal(wb0008Raw.includes('已装配晶片'), false, '0008 removes 已装配晶片 references');
  const compile0008 = template => {
    const tokens = [];
    const tagRe = /<%([_-]?)([\s\S]*?)([_-]?)%>/g;
    let last = 0;
    let m;
    while ((m = tagRe.exec(template)) !== null) {
      let lit = template.slice(last, m.index);
      if (m[1] === '_') lit = lit.replace(/[ \t]+$/, '');
      if (lit) tokens.push(`__out += ${JSON.stringify(lit)};`);
      if (m[1] === '-' || m[2].startsWith('=')) tokens.push(`__out += String((${m[2].replace(/^=/, '').trim()}) ?? "");`);
      else tokens.push(m[2]);
      last = m.index + m[0].length;
      if (m[3] === '_') {
        const ws = template.slice(last).match(/^[ \t]*\r?\n/);
        if (ws) last += ws[0].length;
      }
    }
    if (last < template.length) tokens.push(`__out += ${JSON.stringify(template.slice(last))};`);
    return new Function('SillyTavern', 'getvar', `let __out = "";\n${tokens.join('\n')}\nreturn __out;`);
  };
  const render0008Fn = compile0008(wb0008Raw);
  const mockStat0008 = {
    世界: { 时间点: '0001-01-03 10:00' },
    角色状态: {
      'XB2-BLADE-KOSMOS-001': { 显示名: 'KOS-MOS Re:', 当前形态: '标准武装', 当前在场: true, 生死状态: '存活', 已装配晶片: '星海合金晶片' },
    },
  };
  const mockPhone0008 = {
    syncToStoryEnabled: true,
    mainlineInlineEnabled: true,
    contacts: { 尼娅: { id: '尼娅', name: '尼娅' } },
    pendingAwakenings: [
      { id: 'XB2-BLADE-POPPI-QT', name: '花JD', element: '光', weapon: '钻头盾', sourceLabel: '核心水晶破茧', equippedChip: '旧晶片' },
      { id: 'GUEST-CHAR-CARTETHYIA-001', name: '卡提希娅', element: '风', weapon: '迅刀', currentForm: '卡提希娅', availableForms: ['卡提希娅', '芙露德莉斯'], sourceLabel: '时空裂缝偶遇' },
      { id: 'XB1-CHAR-MELIA-001', name: '梅里亚', element: '以太', weapon: '以太法杖', introType: '私信初识', sourceLabel: '私信初识' },
    ],
    deployedBladeProfiles: {
      'XB2-BLADE-KOSMOS-001': { name: 'KOS-MOS Re:', element: '光', weapon: '以太加农炮', currentForm: '标准武装', equippedChip: '旧晶片' },
    },
    pendingStorySync: [
      { id: 'tx1', kindLabel: '终端转账', text: '向尼娅转账 200 信用点' },
    ],
  };
  const prevGlobalSt0008 = globalThis.SillyTavern;
  let out0008 = '';
  try {
    globalThis.SillyTavern = {
      getContext: () => ({
        chat: [{ is_system: false, swipe_id: 0, variables: [{ stat_data: mockStat0008 }] }],
        chatMetadata: { xbw_phone_state: mockPhone0008 },
      }),
    };
    out0008 = render0008Fn(
      globalThis.SillyTavern,
      name => (name === 'xbw_phone_state' ? mockPhone0008 : mockStat0008),
    );
  } finally {
    if (prevGlobalSt0008 === undefined) delete globalThis.SillyTavern;
    else globalThis.SillyTavern = prevGlobalSt0008;
  }
  assert.ok(out0008.includes('[核心水晶破茧] 花JD'), '0008 renders 核心水晶破茧 intro');
  assert.ok(out0008.includes('[时空裂缝偶遇] 卡提希娅') && out0008.includes('可切形态：卡提希娅/芙露德莉斯'), '0008 renders 时空裂缝偶遇 & dual-form sync');
  assert.ok(out0008.includes('[私信初识] 梅里亚'), '0008 renders 私信初识 intro');
  assert.ok(out0008.includes('<xbw_msg') && out0008.includes('<xbw_call'), '0008 preserves <xbw_msg> & <xbw_call>');
  assert.ok(out0008.includes('/持有/_收支账本'), '0008 preserves terminal transfer anti-double-count rule');
  assert.equal(out0008.includes('旧晶片') || out0008.includes('星海合金晶片'), false, '0008 rendered prompt ignores legacy chip fields');

  await checkStateConsistency(code);
  {
    const env = createMockEnvironment();
    vm.runInContext(code, env.ctx);
    await wait(30);
    const api = env.host.__XBW_CONSOLE__;
    const state = env.getStatData();
    state.角色状态 = { 'XB2-CHAR-NIA-001': { 显示名: '尼娅', 金钱: 2 } };
    state.持有 = { 金钱: 1500 };
    env.setStatData(state);
    assert.equal((await api.adjustCharacterCurrency({ roleId: 'XB3-CHAR-NIA-001', roleName: '尼娅', delta: 100 })).ok, false);
    assert.equal((await api.transferCurrencyBetweenCharacters({ toId: 'XB3-CHAR-NIA-001', toName: '尼娅', amount: 100 })).ok, false);
    assert.equal((await api.transferCurrencyBetweenCharacters({ fromId: 'XB2-CHAR-NIA-001', toId: '__player__', amount: 7, allowFromClamp: true })).ok, false);
    assert.equal(env.getStatData().持有.金钱, 1500);
    assert.equal(env.getStatData().角色状态['XB2-CHAR-NIA-001'].金钱, 2);
    api.destroy?.();
  }
  await checkWriteGuards(code);
  await checkWriteGuards(code, true);
  await checkWorldbookGuards(code);
  await checkEquipmentGuards(code);
  await checkFormRoundTrips(code);
  await checkFormSaveLatency(code, false);
  await checkFormSaveLatency(code, true);
  console.log('[test-console-ui] All 28 test suites passed!');
}

run().catch(err => {
  console.error('[test-console-ui] FAILED:', err);
  process.exit(1);
});
