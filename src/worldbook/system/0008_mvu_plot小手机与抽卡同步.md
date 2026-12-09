<%_
{
  const _hasKeys = v => Boolean(v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).some(k => !k.startsWith('$')));
  const _readStatData = () => {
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
    for (const _opt of [{ scope: 'message', noCache: true }, { noCache: true }, { scope: 'message' }, null, { scope: 'local', noCache: true }]) {
      try {
        const _v = _opt ? getvar('stat_data', _opt) : getvar('stat_data');
        if (_hasKeys(_v)) return _v;
      } catch {}
    }
    return {};
  };
  const _readPhoneState = () => {
    try {
      const _ctx = typeof globalThis !== 'undefined' ? globalThis.SillyTavern?.getContext?.() : null;
      const _meta = _ctx?.chatMetadata ?? _ctx?.chat_metadata;
      if (_meta && _meta.xbw_phone_state && typeof _meta.xbw_phone_state === 'object') {
        return _meta.xbw_phone_state;
      }
    } catch {}
    if (typeof getvar === 'function') {
      for (const _opt of [{ scope: 'chat', noCache: true }, { noCache: true }, null]) {
        try {
          const _v = _opt ? getvar('xbw_phone_state', _opt) : getvar('xbw_phone_state');
          if (_v && typeof _v === 'object') return _v;
        } catch {}
      }
    }
    return null;
  };

  const _phone = _readPhoneState();
  if (_phone && _phone.syncToStoryEnabled !== false) {
    const _stat = _readStatData();
    const _roles = (_stat.角色状态 && typeof _stat.角色状态 === 'object' && !Array.isArray(_stat.角色状态)) ? _stat.角色状态 : {};
    const _pendingAwakenings = Array.isArray(_phone.pendingAwakenings)
      ? _phone.pendingAwakenings.filter(item => item && typeof item === 'object' && item.id && item.name).slice(0, 4)
      : [];
    const _deployedProfiles = (_phone.deployedBladeProfiles && typeof _phone.deployedBladeProfiles === 'object')
      ? _phone.deployedBladeProfiles
      : {};
    const _presentDeployed = [];
    const _awakeningIds = new Set(_pendingAwakenings.map(item => String(item.id)));
    for (const [_bid, _prof] of Object.entries(_deployedProfiles)) {
      if (!_bid || !_prof || typeof _prof !== 'object' || _awakeningIds.has(_bid)) continue;
      const _rec = _roles[_bid];
      if (!_rec || typeof _rec !== 'object') continue;
      if (_rec.当前在场 === false || /死亡|已故|阵亡/.test(String(_rec.生死状态 || ''))) continue;
      _presentDeployed.push({ id: _bid, ..._prof });
      if (_presentDeployed.length >= 6) break;
    }
    const _pendingSync = Array.isArray(_phone.pendingStorySync)
      ? _phone.pendingStorySync.filter(item => item && typeof item === 'object' && item.text && item.consumed !== true).slice(-8)
      : [];
    const _contactEntries = (_phone.contacts && typeof _phone.contacts === 'object' && !Array.isArray(_phone.contacts))
      ? Object.values(_phone.contacts).filter(c => c && typeof c === 'object' && (c.name || c.id)).slice(0, 14)
      : [];
    const _groupEntries = (_phone.groups && typeof _phone.groups === 'object' && !Array.isArray(_phone.groups))
      ? Object.values(_phone.groups).filter(g => g && typeof g === 'object' && (g.name || g.id)).slice(0, 6)
      : [];
    const _hasContactsOrGroups = _phone.mainlineInlineEnabled !== false && (_contactEntries.length > 0 || _groupEntries.length > 0);
    const _curTime = String(_stat?.世界?.时间点 || '').trim();

    if (_pendingAwakenings.length > 0 || _presentDeployed.length > 0 || _pendingSync.length > 0 || _hasContactsOrGroups) {
_%>
[以太通讯终端与核心同调 · 剧情联动摘要]
<%_ if (_pendingAwakenings.length > 0) { _%>
核心水晶同调·刚觉醒待演出（本轮正文请自然承接以下新同调/召唤角色的破茧现身与在场同伴反应，不要提抽卡界面或系统按钮）：
<%_ for (const _a of _pendingAwakenings) { _%>
- <%- _a.name %>（<%- _a.id %>｜<%- _a.rarity || '稀有异刃' %>｜<%- _a.element || '无属性' %>·<%- _a.weapon || '异刃武器' %>｜来源：<%- _a.sourceLabel || '核心水晶同调' %>）：<%- _a.persona || '' %>；口吻特征：<%- _a.voice || '' %><%_ if (_a.greeting) { _%>；初遇台词参考：「<%- _a.greeting %>」<%_ } _%><%_ if (_a.safetyNote) { _%>；边界：<%- _a.safetyNote %><%_ } _%>
<%_ } _%>
<%_ } _%><%_ if (_presentDeployed.length > 0) { _%>
当前在场的同调异刃/召唤同伴速览（严格按其性格与武器属性演绎，不写系统术语）：
<%_ for (const _b of _presentDeployed) { _%>
- <%- _b.name %>（<%- _b.id %>｜<%- _b.element || '' %>·<%- _b.weapon || '' %>）：<%- _b.persona || '' %>；口吻：<%- _b.voice || '' %><%_ if (_b.safetyNote) { _%>；边界：<%- _b.safetyNote %><%_ } _%>
<%_ } _%>
<%_ } _%><%_ if (_pendingSync.length > 0) { _%>
近期以太通讯终端动态（玩家通过私信/群聊/各地见闻坛与外部世界产生的最新互动，请自然融入后续剧情发展与相关角色的态度记忆中，切勿在正文提及“小手机插件”或“UI 界面”，按世界观自然称作以太通讯器/终端留言/当地传闻即可）：
<%_ for (const _s of _pendingSync) { _%>
- [<%- _s.kindLabel || '通讯' %>] <%- _s.text %>
<%_ } _%>
<%_ } _%><%_ if (_hasContactsOrGroups) { _%>
正文以太终端内联消息协议（仅当剧情中确实发生远距传讯/终端收信时自然穿插，不可生硬刷屏；时间沿用《异度之刃》当前历法<%_ if (_curTime) { _%>（当前 <%- _curTime %>）<%_ } _%> `YYYY-MM-DD HH:mm`）：
- 内联短信卡（将自动渲染为正文内气泡卡并双向写入终端聊天记录）：`<xbw_msg from="发送者" to="接收者或群名" time="YYYY-MM-DD HH:mm">短消息内容</xbw_msg>`（支持内嵌 `[表情: 标签]`、`[照片·地点: 描述]`、`[位置: 地名]`、`[转账: 金额 币种｜备注]`，币种限 `信用点`/`诺彭金币`/`以太结晶`/`起源碎片`）
- 剧情触发来信（不占正文卡片位，仅唤醒对方稍后主动发一条终端私信）：`<xbw_call char="角色名" intent="来信事由"/>`
- 若近期动态含「终端转账（已由系统原子结算双方资金/硬通货）」，正文请自然体现对方收款/退还后的反应，严禁在 `<JSONPatch>` 中对同一笔终端转账重复加减 `/持有/金钱`、`/持有/硬通货` 或 `/角色状态/<稳定ID>` 对应币种。
<%_ if (_contactEntries.length > 0) { _%>- 已连通联系人：<%- _contactEntries.map(c => c.name || c.id).join('、') %><%_ } _%>
<%_ if (_groupEntries.length > 0) { _%><%- _contactEntries.length > 0 ? '；' : '- ' %>群聊频道：<%- _groupEntries.map(g => g.name || g.id).join('、') %><%_ } _%>
<%_ } _%>
<%_
    }
  }
}
_%>
