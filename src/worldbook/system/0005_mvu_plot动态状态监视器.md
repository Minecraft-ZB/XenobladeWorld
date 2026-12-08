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
  const _world = (_stat.世界 && typeof _stat.世界 === 'object') ? _stat.世界 : {};
  const _ctrl = (_stat.控制 && typeof _stat.控制 === 'object') ? _stat.控制 : {};
  const _roles = (_stat.角色状态 && typeof _stat.角色状态 === 'object' && !Array.isArray(_stat.角色状态)) ? _stat.角色状态 : {};
  const _worldLoc = String(_world?.地点?.显示名 || (typeof _world?.地点 === 'string' ? _world.地点 : '') || '').trim();
  const _isPresent = rec => {
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return false;
    if (/死亡|已故|阵亡/.test(String(rec.生死状态 || ''))) return false;
    const raw = rec.当前在场;
    if (raw === true || /^(?:true|1|yes|是|在场)$/i.test(String(raw ?? '').trim())) return true;
    const imm = (rec.即时状态 && typeof rec.即时状态 === 'object' && !Array.isArray(rec.即时状态)) ? rec.即时状态 : {};
    if (Object.entries(imm).some(([k, v]) => v === true && /同行|随行|陪同|在场|现身|登场/.test(k))) return true;
    const infoText = `${rec.所在地点 || ''} ${rec.当前目标 || ''} ${rec.当前态度 || ''} ${Object.values(rec.已知信息 || {}).join(' ')}`;
    if (/已离队|已离场|离队|离场|缺席|失散|不在此处|沉睡|封印/.test(infoText)) return false;
    const recLoc = String(rec.所在地点 || '').trim();
    return Boolean(_worldLoc && recLoc && recLoc === _worldLoc);
  };

  const _hardMinorIds = new Set([
    'XB2-CHAR-REX-001', 'XB2-CHAR-TORA-001', 'XB2-CHAR-IONA-001',
    'XB2-CHAR-RHYS-001', 'XB2-CHAR-MILTON-001', 'XBX-CHAR-LIN-001',
    'TORNA-CHAR-MIKHAIL-001', 'FC-CHAR-KINO-001', 'FC-CHAR-NENE-001',
    'XB2-BLADE-ELECTRA-001', 'XB2-BLADE-URSULA-001',
  ]);
  const _nonHumanIds = new Set([
    'XB2-CHAR-BANA-001', 'XB2-CHAR-PUPUNIN-001', 'XB2-CHAR-UMON-001',
    'XB2-CHAR-MUIMUI-001', 'XB2-CHAR-TATAZO-001', 'XB2-CHAR-NIRANIRA-001',
    'XB1-CHAR-RIKI-001', 'XB3-CHAR-RIKU-001', 'XB3-CHAR-MANANA-001',
    'XBX-CHAR-TATSU-001', 'XB2-CHAR-AZURDA-001', 'TORNA-CHAR-AZURDA-001',
    'XB2-CHAR-DROMARCH-001', 'XB2-CHAR-POPPI-001', 'XB2-CHAR-DOLMES-001',
    'XB2-CHAR-SEVER-001', 'XB2-CHAR-PERDIDO-001', 'XB2-CHAR-CRESSIDUS-001',
    'XB2-BLADE-BOREAS-001',
  ]);
  const _allowNonHuman = _ctrl.兽形情欲启用 === true;
  const _worldMode = String(_world.模式 || '主线');

  const _isDesireLocked = (id, rec) => {
    const key = String(id || '').trim().toUpperCase();
    const tagText = `${rec?.身份标签 || ''} ${rec?.身体资料?.躯体特征 || ''}`;
    if (key === '__PLAYER__' || _hardMinorIds.has(key) || /胸围：不记录|未成年|儿童|孩童|幼体|幼崽/.test(tagText)) {
      return true;
    }
    if (_allowNonHuman) return false;
    return _nonHumanIds.has(key) || /诺彭|巨神兽|兽型|兽形|人造刃/.test(tagText);
  };

  const _lines = [];
  for (const [id, rec] of Object.entries(_roles)) {
    if (!id || id.startsWith('$') || id === '__player__' || !rec || typeof rec !== 'object' || Array.isArray(rec)) continue;
    if (!_isPresent(rec)) continue;

    const name = String(rec.显示名 || id).trim();
    const aff = Number.isFinite(Number(rec.好感度)) ? Math.round(Number(rec.好感度)) : 0;
    const trust = Number.isFinite(Number(rec.信任度)) ? Math.max(0, Math.min(100, Math.round(Number(rec.信任度)))) : 0;
    const locked = _isDesireLocked(id, rec);
    const desire = locked ? 0 : (Number.isFinite(Number(rec.情欲度)) ? Math.max(0, Math.min(100, Math.round(Number(rec.情欲度)))) : 0);
    const inSex = rec.即时状态?.性爱进行中 === true || _worldMode === '性爱场景';
    const inCombat = Boolean(rec.即时状态?.战斗中 || rec.即时状态?.交战中);
    const relTags = (rec.当前关系标签 && typeof rec.当前关系标签 === 'object') ? rec.当前关系标签 : {};
    const isLover = Boolean(relTags.恋人 || relTags.伴侣 || relTags.夫妻 || relTags.爱人);

    const cues = [];

    // 1. 信任度阶段约束
    if (trust >= 80) {
      cues.push(`信任 ${trust}（生死相托）：可无条件护短、托付性命与全部底牌`);
    } else if (trust >= 60) {
      cues.push(`信任 ${trust}（深度信赖）：愿意交底核心秘密、战时将后背交予玩家并主动替玩家辩护`);
    } else if (trust >= 40) {
      cues.push(`信任 ${trust}（可靠同伴）：愿意托付局部任务与线索，但最核心秘密仍保留观察`);
    }

    // 2. 高好感主动告白窗口（仅未锁定的成年/开放角色）
    if (!locked && aff > 80 && !isLover) {
      cues.push(`好感 ${aff}（心动告白窗口）：尚未确立正式恋人关系，可在合适契机主动告白或强烈暗示心意`);
    }

    // 3. 情欲度分档 × 场景 × 好感反差描写指引（< 20 不占上下文）
    if (!locked && desire >= 20) {
      const sceneTag = inSex ? '亲密/性互动中' : (inCombat ? '战斗交锋中' : '日常/独处环境');
      const toneTag = aff >= 50
        ? '顺从主动（高好感：坦然贴近、渴望回应、言语发软）'
        : (aff < 20
          ? '羞恼强撑（低好感：嘴硬抗拒或强压理智，但身体诚实发软、呼吸泄露动摇）'
          : '动摇克制（中好感：半推半就、神色局促、理智与感官拉扯）');

      let stageGuide = '';
      if (desire < 40) {
        stageGuide = '心绪微澜：感官初醒，呼吸微顿、耳尖或脸颊泛起不易察觉的薄红，对亲昵触碰不再完全无动于衷';
      } else if (desire < 60) {
        stageGuide = '暧昧升温：身体明显发热，声线变软、眼神游移或主动缩短距离，不再躲避温和肢体接触';
      } else if (desire < 80) {
        stageGuide = '情动难抑：已达实质亲密门槛（允许双方明确同意下推进亲密与性互动），呼吸急促凌乱、对敏感触碰反应强烈';
      } else if (desire < 95) {
        stageGuide = '炽烈沉溺：理智大幅涣散，难以压抑喘息与轻颤，高好感会主动索求/反客为主，低好感则防线摇摇欲坠';
      } else if (desire < 100) {
        stageGuide = '濒临失守：已紧贴高潮临界点，身体极度敏感发颤，任何进一步刺激都极易冲破防线';
      } else {
        stageGuide = '高潮爆发（100）：已触及强制高潮阈值，须配合下方高潮事件导演演出绝顶反应';
      }
      cues.push(`情欲 ${desire}【${sceneTag}｜${toneTag}】：${stageGuide}`);
    }

    if (cues.length > 0) {
      _lines.push(`- ${name}（${id}）：\n  - ${cues.join('\n  - ')}`);
    }
  }

  if (_lines.length > 0) {
_%>
[在场角色动态状态监视器]
以下为当前在场且已跨过行为/感官阈值的角色即时演绎约束（严格结合各自性格与当下环境自然融入正文，严禁直接念出数值）：
<%- _lines.join('\n') %>
<%_
  }
}
_%>