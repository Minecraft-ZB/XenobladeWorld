import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const CONSOLE_JS_PATH = path.join(ROOT, 'src/scripts/02-XBW_Console.js');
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
    get nextSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.childNodes.indexOf(this);
      return idx >= 0 ? (this.parentNode.childNodes[idx + 1] || null) : null;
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
    get value() { return this._value; }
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
      chatMetadata.variables.stat_data = statData;
      if (chat[1]) chat[1].variables = [{ stat_data: statData }];
      return { stat_data: statData };
    },
    async updateMvuData(fn) {
      const box = { stat_data: structuredClone(statData) };
      await fn(box);
      statData = box.stat_data;
      chatMetadata.variables.stat_data = statData;
      if (chat[1]) chat[1].variables = [{ stat_data: statData }];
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
    MutationObserver: MockMutationObserver,
    localStorage,
    setTimeout,
    clearTimeout,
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
    getCharData: () => ({ avatar: 'xbw.png', name: 'XenobladeWorld' }),
    getCharWorldbookNames: () => ({ primary: 'XenobladeWorld' }),
    getWorldbookNames: () => ['XenobladeWorld'],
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
    getStatData: () => statData,
    setStatData: next => {
      statData = next;
      chatMetadata.variables.stat_data = next;
      if (chat[1]) chat[1].variables = [{ stat_data: next }];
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
  env.emitEvent(env.tavernEvents.GENERATION_STARTED);
  assert.equal(api.getFloorDeferState().isFloorDeferred, true, 'GENERATION_STARTED engages isFloorDeferred');
  const floor2 = env.appendAiMessageDom(2, false);
  env.chat.push({ is_user: false, swipe_id: 0, mes: '新楼层回复\n1. 前进\n2. 驻守' });
  api.refreshStatusBars();
  assert.equal(floor2.textDiv.querySelector('.xbw-status-root'), null, 'While deferred, new floor must not inject status bar prematurely');
  assert.equal(api.getFloorDeferState().floorDeferPendingDom, true, 'Pending DOM refresh recorded');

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

  console.log('[test-console-ui] All 11 test suites passed!');
}

run().catch(err => {
  console.error('[test-console-ui] FAILED:', err);
  process.exit(1);
});
