<%_
{
  const _readStatData = () => {
    const _hasKeys = v => Boolean(v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).some(k => !k.startsWith('$')));
    try {
      const _ctx = typeof globalThis !== 'undefined' ? globalThis.SillyTavern?.getContext?.() : null;
      const _chat = Array.isArray(_ctx?.chat) ? _ctx.chat : [];
      for (let _i = _chat.length - 1; _i >= 0; _i--) {
        const _msg = _chat[_i];
        if (!_msg || _msg.is_system) continue;
        const _sw = Number(_msg.swipe_id ?? 0);
        const _slot = Array.isArray(_msg.variables) ? _msg.variables[_sw] : _msg.variables;
        if (_hasKeys(_slot?.stat_data)) return _slot.stat_data;
      }
      const _metaStat = (_ctx?.chatMetadata ?? _ctx?.chat_metadata)?.variables?.stat_data;
      if (_hasKeys(_metaStat)) return _metaStat;
    } catch {}
    if (typeof getvar !== 'function') return {};
    for (const _opt of [{ scope: 'message', noCache: true }, { noCache: true }, { scope: 'message' }, null, { scope: 'local', noCache: true }, { scope: 'local' }]) {
      try {
        const _v = _opt ? getvar('stat_data', _opt) : getvar('stat_data');
        if (_hasKeys(_v)) return _v;
      } catch {}
    }
    return {};
  };
  const _stat = _readStatData();
  const _mode = String(_stat?.世界?.模式 || '主线');
  const _workId = String(_stat?.世界?.作品ID || 'xb2').toLowerCase();
  const _chapter = Math.max(1, Math.trunc(Number(_stat?.世界?.章节号) || 1));
  const _maxChapters = { xb1: 19, xb2: 10, xb3: 7, xbx: 14, torna: 8, fc: 4, fr: 5 };
  const _isMainlineExitActive = _mode === '主线' && _chapter < (_maxChapters[_workId] || 10);
  const _rawPending = _stat?.剧情状态?.待处理事件;
  const _pendingKeys = (_rawPending && typeof _rawPending === 'object' && !Array.isArray(_rawPending))
    ? Object.keys(_rawPending).filter(k => k && !k.startsWith('$') && _rawPending[k] !== false && _rawPending[k] !== null)
    : [];
_%>
---
<update_variable_rules>
rule:
  - output exactly one `<UpdateVariable>` block at the end of the reply, with `<Analysis>` first and `<JSONPatch>` after it, followed by `<StatusPlaceHolderImpl/>`
  - `<JSONPatch>` must be a valid JSON array using only `add`, `replace`, and `remove`; never `replace` a path that does not exist (for a new character, first `add` the complete semantic object at `/角色状态/<stable ID>`)
  - every `<Analysis>` line naming a change must have a matching JSONPatch op, and no op may contradict `<Analysis>`
  - write only model-owned semantic fields per `变量更新规则`; never output gateway/script-owned derived or control fields, and never output migration or cleanup patches
  - update `/世界/时间点` whenever story time advances, even when no other field changes<%_ if (_pendingKeys.length > 0) { _%>
  - MANDATORY PENDING-EVENT RECEIPTS: for every key currently queued in `/剧情状态/待处理事件` that was enacted in this reply's story, emit `{ "op": "remove", "path": "/剧情状态/待处理事件/<key>" }` at the very beginning of `<JSONPatch>`<%_ } _%>
format: |-
  <UpdateVariable>
  <Analysis>$(IN ENGLISH, no more than 100 words)
  - ${story time: old -> new /世界/时间点 if moved, else unchanged}
  - ${plot & worldbook: confirm work/chapter/event/node align with active worldbook without future leaks; for sandbox chapters, check whether opening action, scene/location change, or key turn occurred and update 当前节点 & 下一节点 (plus 当前事件 when the major beat shifts)}<%_ if (_isMainlineExitActive) { _%>
  - ${chapter exit: in 主线 mode, check /剧情状态/终止条件 against visible story (respect 已发生世界线变化; do NOT block on unseen off-screen enemy POV clauses); if the chapter's core climax or departure is complete, set /剧情状态/章节可推进=true and write a short /剧情状态/章节推进依据; NEVER auto-change /世界/章节号 or /世界/章节名}<%_ } _%><%_ if (_pendingKeys.length > 0) { _%>
  - ${pending events: verify enacted pending events (<%- _pendingKeys.join(', ') %>) and remove their keys from /剧情状态/待处理事件}<%_ } _%>
  - ${triggers: countdown/status updates for existing triggers, or none}
  - ${characters: for each present NPC, list stable ID and changed semantic fields (including 当前在场 and 心里话 when required); note 好感度/信任度/情欲度 numeric changes (NEVER emit 关系阶段/信任阶段/情欲阶段) and power-source/affinity/damage changes (no 战斗力)}
  - ${intimacy & desire: per-character 即时状态.性爱进行中 and 情欲度 changes (情欲度 is FULLY INDEPENDENT of 好感度 and 信任度 with NO affection/trust prerequisite, and is INCREASE-ONLY: rise on any tender or sensual contact with eligible adult NPCs including headpats, touching hair/cat ears/tail/ears/neck/waist, holding hands, hugging, close whispers, flirting, caressing, or sexual interaction; NEVER decrease 情欲度 during normal turns, combat, rejection, interruption, rest, or time skip — it ONLY resets to a low level after an enacted orgasm/climax event settles; reaching 100 without enacted climax queues a forced climax event for next turn; once a queued climax is enacted, remove its /剧情状态/待处理事件 key and let the script settle to low level & increment climax count; ALWAYS keep 0 for minors; for beast/Titan/Nopon/non-humanoid characters keep 0 unless /控制/兽形情欲启用 is true; use "add" op if the key may be absent on an older save); do not infer from /世界/模式}
  - ${gateway boundary: no derived, control, or migration patches emitted}
  </Analysis>
  <JSONPatch>
  [<%_ for (const _pk of _pendingKeys) { _%>
    { "op": "remove", "path": "/剧情状态/待处理事件/<%- _pk %>" },<%_ } _%>
    { "op": "replace", "path": "/世界/时间点", "value": "YYYY-MM-DD HH:mm" },
    { "op": "add", "path": "/角色状态/<stable ID>", "value": { "显示名": "...", "性别": "...", "身份标签": "...", "阵营": "...", "战力基准": "...", "御刃者契合度": "...", "当前在场": true, "好感度": 0, "信任度": 0, "情欲度": 0, "当前态度": "称呼：...；语气：...；行为：...；边界：...；变化原因：..." } },
    { "op": "replace", "path": "/角色状态/<stable ID>/心里话", "value": "..." },
    { "op": "replace", "path": "/角色状态/<stable ID>/好感度", "value": 0 },
    { "op": "add", "path": "/角色状态/<stable ID>/信任度", "value": 0 },
    { "op": "add", "path": "/角色状态/<stable ID>/情欲度", "value": 0 },
    { "op": "replace", "path": "/角色状态/<stable ID>/当前态度", "value": "称呼：...；语气：...；行为：...；边界：...；变化原因：..." }
  ]
  </JSONPatch>
  </UpdateVariable>
  <StatusPlaceHolderImpl/>
</update_variable_rules>
<%_ } _%>