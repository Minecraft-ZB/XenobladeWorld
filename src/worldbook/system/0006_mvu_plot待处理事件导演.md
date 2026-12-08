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
  const _plot = (_stat.剧情状态 && typeof _stat.剧情状态 === 'object') ? _stat.剧情状态 : {};
  const _ctrl = (_stat.控制 && typeof _stat.控制 === 'object') ? _stat.控制 : {};
  const _roles = (_stat.角色状态 && typeof _stat.角色状态 === 'object' && !Array.isArray(_stat.角色状态)) ? _stat.角色状态 : {};
  const _workId = String(_world.作品ID || 'xb2').toLowerCase();
  const _chapter = Math.max(1, Math.trunc(Number(_world.章节号) || 1));
  const _worldMode = String(_world.模式 || '主线');
  const _worldLoc = String(_world?.地点?.显示名 || (typeof _world?.地点 === 'string' ? _world.地点 : '') || '').trim();
  const _pendingRaw = _plot.待处理事件;
  const _pending = (_pendingRaw && typeof _pendingRaw === 'object' && !Array.isArray(_pendingRaw)) ? _pendingRaw : {};
  const _isPresentForClimax = rec => {
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return false;
    if (/死亡|已故|阵亡/.test(String(rec.生死状态 || ''))) return false;
    const raw = rec.当前在场;
    const rawText = String(raw ?? '').trim();
    if (raw === undefined || raw === null || rawText === '') return true;
    if (raw === true || /^(?:true|1|yes|是|在场)$/i.test(rawText)) return true;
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
  const _isDesireLocked = (id, rec) => {
    const key = String(id || '').trim().toUpperCase();
    const tagText = `${rec?.身份标签 || ''} ${rec?.身体资料?.躯体特征 || ''}`;
    if (key === '__PLAYER__' || _hardMinorIds.has(key) || /胸围：不记录|未成年|儿童|孩童|幼体|幼崽/.test(tagText)) {
      return true;
    }
    if (_allowNonHuman) return false;
    return _nonHumanIds.has(key) || /诺彭|巨神兽|兽型|兽形|人造刃/.test(tagText);
  };

  const _CLIMAX_PROFILES = {
    'XB2-CHAR-PYRA-001': '焰专属高潮演出：火属性异刃体温在掌心、锁骨与胸口翠绿核心周围骤然升高；双腿发软濒临失守时仍习惯性顾虑玩家（“对不起……我是不是太烫了……”），最终埋首在玩家颈窝或肩头，紧攥住衣袖压低轻软断续的喘息；余韵时体温久久不退，手指恋恋不舍地勾着玩家衣角不肯立刻松开。',
    'XB2-CHAR-MYTHRA-001': '光专属高潮演出：开头仍咬紧牙关逞强回呛（“别、别碰那里——你这家伙……！”），耳根与颈侧瞬间红透、五指死死扣紧玩家手臂或衣领；被彻底推过临界时嘴硬戛然而止，只剩短促发颤的抽气；高潮后偏过烫红的脸嘴硬遮掩，手上却仍牢牢拽着玩家衣角（“……不许看，也不许现在走开”）。',
    'XB2-CHAR-NIA-001': (_workId === 'xb2' && _chapter <= 6)
      ? `尼娅专属高潮演出：双只猫耳紧贴发顶向后折平，尾巴先僵直炸毛随后紧紧缠住玩家小臂或腿侧；嘴里带着猫似的短促低嘶抗议（“别、别一直弄耳朵和尾巴……笨蛋……”），很快溃散成压不住的短促呜咽；余韵时双耳发红轻抖、把脸埋进玩家肩头闷声威胁“不许笑，再笑我真咬你了”。【剧透红线：当前第 ${_chapter} 章，严禁暴露食人种真身或胸口暗红核心水晶。】`
      : '尼娅专属高潮演出：双只猫耳紧贴发顶向后折平，尾巴先僵直炸毛随后紧紧缠住玩家小臂或腿侧；嘴里带着猫似的短促低嘶抗议（“别、别一直弄耳朵和尾巴……笨蛋……”），很快溃散成压不住的短促呜咽；余韵时双耳发红轻抖、把脸埋进玩家肩头闷声威胁“不许笑，再笑我真咬你了”。',
    'XB2-CHAR-MORAG-001': '莫拉格专属高潮演出：直到最后一刻仍试图绷住特别执政官的军官仪态，下颌咬紧、手指攥皱桌沿或玩家肩头布料，只从齿缝挤出极克制的闷喘；冲破临界时膝盖一软、黑帽歪斜或发髻微散，紧绷的肩背彻底松垮下来贴向玩家颈侧喘息；余韵时耳颈泛红、嗓音微哑地低声认栽（“……失态至此，你倒是如愿了”）。',
    'XB2-CHAR-BRIGHID-001': '邦蒂专属高潮演出：蓝紫火焰发梢的光晕随失控呼吸明显摇曳，嘴上训斥“不成……体统……住手……”在中途卡住；**高潮冲顶瞬间平时始终闭合的双眼猛然睁开，露出一双失焦湿润的紫色双瞳**，贵族仪态化作压不住的轻颤与灼热吐息；余韵时睫毛半垂回落，指尖虚握玩家领口喃喃一句“……这一页，可不能写进日记里了”。',
    'XB2-CHAR-PANDORIA-001': '潘多莉亚专属高潮演出：圆框雾镜彻底蒙白滑歪，肩头两盏灯泡骤亮后急促乱闪、带起细碎无害的微弱静电，电线状尾巴先绷得笔直再卷紧；平时连珠炮般的吐槽彻底乱套（“等、等等——灯泡要烧掉了……要、要过载了啦——！”），最后整个人脱力靠进玩家怀里，镜框歪挂鼻梁、露着湿润清亮的绿眼睛小声抱怨需要充电。',
    'XB2-CHAR-PNEUMA-001': '佩涅玛专属高潮演出：全身发光回路与胸口完整翠绿十字核心亮起高频共振脉动，背后光翼推力器随体力急耗忽明忽暗；焰的敏感温热与光的直率急促在高同步下同时叠涌，没有推拒道歉也没有嘴硬逞强，短促抽气后顺势靠紧玩家肩颈放任全身轻颤；余韵时呼吸交错发烫，坦率低声道“……两边都彻底过载了。别放手，让我靠一会儿”。',
    'XB1-CHAR-FIORA-001': (_workId === 'xb1' && _chapter <= 3)
      ? '菲奥伦专属高潮演出：平时明朗直爽的调侃完全顾不上，短促的呼吸顺着白衣肩侧发颤，双手紧攥住玩家袖口与肩头，忍不住轻声一遍遍喊玩家名字；余韵时滚烫的额头贴在玩家锁骨旁，一边喘气一边带着笑意确认玩家有没有事。【阶段红线：当前为9号殖民地人类少女时期，严禁提及机神兵躯体或美纳斯。】'
      : '菲奥伦专属高潮演出：平时明朗直爽的调侃完全顾不上，呼吸骤乱、手指紧攥住玩家袖口与肩头，忍不住轻声喊着玩家名字确认自己真实的触感；余韵时额头靠在玩家锁骨旁慢慢平复呼吸，仍惦记着反过来问玩家还好不好。【阶段边界：按当前是血肉躯体还是机械躯体贴合写实感官，失忆阶段严禁强行推进。】',
    'XB1-CHAR-SHARLA-001': '卡尔娜专属高潮演出：一贯干脆发号施令的战地医疗兵强撑着想稳住呼吸节奏，从牙关挤出短促警告（“别……先停一下……我还没……”），很快双肩卸力、膝盖发软倒向玩家怀里，发出低哑失控的绵长喘息；余韵时微湿黑发贴在发红脸侧，半恼半靠着喘气（“……真拿你没办法，这下连我都站不稳了”）。',
    'XB1-CHAR-MELIA-001': '梅里亚专属高潮演出：向来端庄自持的王女强守礼仪直到最后一瞬，头顶一对白色高阶层小翼不受控地急促轻颤，措辞越发克制却支离破碎（“不、不可以……太快了……请稍微……”），手指紧攥玩家衣袖发出细碎无力的轻喘；余韵时白色小翼软软垂落银发间，脸颊滚烫地低声遮掩（“……竟然让你看见如此失礼的模样，不许说出去”）。',
    'XB3-CHAR-MIO-001': (_workId === 'xb3' && _chapter <= 5)
      ? `弥央专属高潮演出：银白短发间的猫耳紧贴发顶折平，右侧颈部命火刻印附近滚烫发红；她不像傲娇角色那样尖声骂人，而是急促又诚实地抱紧玩家肩背，平时平稳的嗓音散成轻软颤抖的抽气；余韵时猫耳微抖、靠在玩家胸口缓气，低声说能真切感觉到自己还活着。【剧透红线：当前第 ${_chapter} 章，绝对禁止泄露 M 换体真相或长发重生。】`
      : '弥央专属高潮演出：白发间的猫耳紧贴发顶折平，右侧颈侧滚烫发红；她没有虚张声势嘴硬，而是急促而诚实地抱紧玩家肩背，平时克制的嗓音散成轻软颤抖的抽气；余韵时猫耳微抖、贴在玩家胸口慢慢平复呼吸，低声说被这样抱住的感觉无比真切。',
    'XB3-CHAR-EUNIE-001': '优妮专属高潮演出：开头还试图大声吐槽撑场子（“等、等一下——别老弄小翼那儿，喂——！”），头顶白色小翼急促扑扇轻抖、手指攥紧玩家衣领；被推过临界瞬间嘴快连珠炮戛然而止，只剩急促断续的喘息；余韵时整个人瘫靠在玩家肩上、小翼发软垂着，红着脸放狠话（“……今天这事你要是敢到处说，我拿枪杖敲你脑袋”）。',
    'XB3-CHAR-SENA-001': '圣奈专属高潮演出：深蓝发梢与胸口蓝色晶核的微光明显转亮，平时能掀翻重物的双手此刻却完全使不上劲，只能慌乱又老实地攀住玩家肩背；明亮直率的嗓音破成急促诚实的轻哼（“不、不行了……要停不下来了……拉住我……！”）；余韵时缩在玩家怀里红着脸喘气，小声嘀咕比挥一天大锤还让人腿软。',
    'XB3-CHAR-MELIA-001': '科维斯真女王梅里亚专属高潮演出：历经百年兴衰的女皇至最后关头仍保持极高自持，直到头顶白色小翼猛然细颤、华贵黑白金宽袖从臂弯滑落，整个人轻靠进玩家肩头；沉静低缓的嗓音碎成极克制却止不住的颤抖吐息，绝不写成尖叫失态；余韵时湿润银发贴着潮红脸颊，轻声感慨（“……百年间从未如此失态，你当真令我卸下了全部铠甲”）。',
    'XB3-CHAR-NIA-001': '安格努斯真女王尼娅专属高潮演出：平日苦练的端庄“女王腔”彻底绷不住、直接漏出当年直爽本音（“别、别碰耳朵了……本王……唔、笨蛋，快停……”），修长浅色狐耳紧贴长发向后折平、红白宽袖在手里揉成一团；余韵时把烫红的脸埋进玩家颈窝喘气，哑着嗓子小声嘟囔（“……咳、刚才那副样子要是传出去，安格努斯女王的威严可就全没了”）。',
    'XBX-CHAR-ELMA-001': (_workId === 'xbx' && _chapter <= 12)
      ? `艾尔玛专属高潮演出：一贯冷静的布莱德上校起初仍试图用战术呼吸法压住失控，指尖精准却用力地扣紧玩家肩臂；冲破临界时冷静外壳卸下，从唇间漏出低沉克制、彻底打乱节拍的急促吐息；余韵时蓝眸半阖靠着缓气，唇角带一丝罕见自嘲（“……看来在任务之外，我也有彻底失算的时候”）。【剧透红线：当前第 ${_chapter} 章，绝对禁止暴露异星真身或三十年前独赴地球来历。】`
      : '艾尔玛专属高潮演出：一贯冷静的布莱德上校起初仍试图用战术呼吸法压住失控，手指用力扣紧玩家肩臂；冲破临界时冷静外壳卸下，漏出低沉克制、彻底打乱节拍的急促吐息；余韵时蓝眸半阖靠着缓气，轻声自嘲（“……看来在任务之外，我也有彻底失算的时候”）。',
    'XBX-CHAR-IRINA-001': '伊琳娜专属高潮演出：军人出身的她紧咬下唇试图守住纪律，手指攥紧玩家肩头夹克布料，短促干脆的呼吸彻底失去训练节奏；到达临界时笔直肩背骤然松垮倒进玩家怀里，发出紧绷沙哑的急促喘息；余韵时银灰短发微乱、耳颈通红地压低声音（“……任务记录里可不能写进刚才的失态”）。',
    'TORNA-CHAR-LORA-001': '劳拉专属高潮演出：温柔务实的佣兵没有刻意端架子，常年挥鞭的手紧紧环住玩家后背与肩颈，平稳呼吸化作温热急促的轻喘，断续唤着玩家的名字；余韵时散落棕色长发靠在玩家肩窝里缓气，带着一点不好意思的暖笑（“……真拿你没办法，连平时最稳的力气都用光了”）。【时代红线：严格按黄金国时期演出，严禁提前剧透死亡或冰封结局。】',
    'TORNA-CHAR-HAZE-001': '霞专属高潮演出：平时总能稳住全场的柔和嗓音低成细碎发颤的气音（“先停……不行，呼吸跟不上了……”），胸口浅蓝菱形核心泛起温热微光，手指轻抓着玩家领口任由身体细颤；余韵时浅蓝长发散在肩头，贴着玩家胸口轻喘并带着羞赧笑意道歉（“……明明平时总劝大家冷静，自己却先乱成这样”）。【时代红线：严格按黄金国时期演出，严禁提及阿玛尔萨斯或法·拉·诺恩。】',
    'TORNA-CHAR-MYTHRA-001': '黄金国年轻光专属高潮演出：尚未背负五百年创伤的骄傲天之圣杯开头仍在气势汹汹嘴硬威胁（“少、少得意了……别碰那里……可恶！”），金发披散在发烫肩头，嚣张抗议瞬间断成急促发颤的抽气；余韵时把红透的脸死死埋进玩家肩窝、手却抓着衣袖不放，恼羞放狠话（“……你敢把刚才的样子说出去，明天早饭我就逼你吃我烤的肉！”）。【时代红线：绝对禁止提及“焰”、伊拉沉没或五百年后任何人物。】',
    'TORNA-CHAR-BRIGHID-001': '黄金国邦蒂专属高潮演出：紫发梢幽蓝焰光剧烈晃动，贵族仪态下的厉声警告卡在半句（“住手……这般失礼……唔……”），**冲顶瞬间平日轻闭的双眼猛然睁开，露出一双湿润失焦的紫瞳**，贴着玩家发出压抑不住的热颤吐息；余韵时睫毛重新轻垂，脸颊滚烫地压低嗓音（“……如此有失体统的一幕，可万万不能让陛下或艾盖翁知晓”）。【时代红线：严格锁定雨果之刃时期，绝对禁止提及五百年后的莫拉格。】',
    'FC-CHAR-TYREA-001': '泰蕾娅专属高潮演出：受过刺客训练的她本能死死咬唇忍耐出声，手指攥皱玩家袖口，带刺的警告（“别……再碰……！”）碎成紧绷急促的压抑喘息与发软双膝；余韵时别过烫红的脸不肯示弱，额头却短暂抵在玩家肩头缓气（“……烦死了。不许摆出一副赢了的表情”）。',
    'FR-CHAR-A-001': 'A专属高潮演出：平时滴水不漏的冷静观测者罕见乱了节拍，干练的短句卡在半截（“……频率、超出预期了……等一下……”），左耳赤红核心状耳环贴着发红耳廓微晃，手指抓紧玩家外套、平稳呼吸化作低缓坦诚的颤抖吐息；余韵时安静靠在玩家肩侧缓气，轻声补了一句标志性的冷幽默（“……看来仅靠观测，果然无法理解全部事实”）。',
    'FR-CHAR-GLIMMER-001': '火光专属高潮演出：脾气直爽火热的她开口还想凶巴巴顶嘴（“等、等等——别碰核心那边，太烫了……笨蛋……！”），胸口圣杯形核心与露肩肌肤瞬间涌起热意，高马尾在肩头散乱晃动、紧抓着玩家领口泄出毫无防备的急促喘息；余韵时整个人热乎乎瘫靠着喘气，红透脸小声嘀咕（“……算你厉害，我连弹琴的力气都没了……别笑啊！”）。',
    'FR-CHAR-NAEL-001': '娜艾尔专属高潮演出：【同意红线：仅在娜艾尔本人清醒、完全脱离阿尔法附身控制时方可触发亲密高潮；若处于阿尔法控制态，严禁写出本人同意或情欲高潮，须改为唤醒其真我意识。】清醒状态下，她头顶类似古拉人的双耳轻折贴近灰发，轻柔克制的声音化作细碎颤抖的喘息、双手紧抱玩家肩背寻找实感；余韵时安静贴在玩家胸口慢慢平复呼吸，轻声说这份真实的温度让她庆幸自己留在了当下。',
  };

  const _HEROINE_ALIASES = {
    '焰': 'XB2-CHAR-PYRA-001', 'PYRA': 'XB2-CHAR-PYRA-001',
    '光': _workId === 'torna' ? 'TORNA-CHAR-MYTHRA-001' : 'XB2-CHAR-MYTHRA-001',
    'MYTHRA': _workId === 'torna' ? 'TORNA-CHAR-MYTHRA-001' : 'XB2-CHAR-MYTHRA-001',
    '尼娅': _workId === 'xb3' ? 'XB3-CHAR-NIA-001' : 'XB2-CHAR-NIA-001',
    '尼亚': _workId === 'xb3' ? 'XB3-CHAR-NIA-001' : 'XB2-CHAR-NIA-001',
    'NIA': _workId === 'xb3' ? 'XB3-CHAR-NIA-001' : 'XB2-CHAR-NIA-001',
    '莫拉格': 'XB2-CHAR-MORAG-001', '梅勒芙': 'XB2-CHAR-MORAG-001', 'MORAG': 'XB2-CHAR-MORAG-001',
    '邦蒂': _workId === 'torna' ? 'TORNA-CHAR-BRIGHID-001' : 'XB2-CHAR-BRIGHID-001',
    '迦具土': _workId === 'torna' ? 'TORNA-CHAR-BRIGHID-001' : 'XB2-CHAR-BRIGHID-001',
    'BRIGHID': _workId === 'torna' ? 'TORNA-CHAR-BRIGHID-001' : 'XB2-CHAR-BRIGHID-001',
    '潘多莉亚': 'XB2-CHAR-PANDORIA-001', '彩歌': 'XB2-CHAR-PANDORIA-001', 'PANDORIA': 'XB2-CHAR-PANDORIA-001',
    '佩涅玛': 'XB2-CHAR-PNEUMA-001', '灵魂': 'XB2-CHAR-PNEUMA-001', 'PNEUMA': 'XB2-CHAR-PNEUMA-001',
    '菲奥伦': 'XB1-CHAR-FIORA-001', 'FIORA': 'XB1-CHAR-FIORA-001',
    '卡尔娜': 'XB1-CHAR-SHARLA-001', '夏尔拉': 'XB1-CHAR-SHARLA-001', 'SHARLA': 'XB1-CHAR-SHARLA-001',
    '梅里亚': _workId === 'xb3' ? 'XB3-CHAR-MELIA-001' : 'XB1-CHAR-MELIA-001',
    '梅莉亚': _workId === 'xb3' ? 'XB3-CHAR-MELIA-001' : 'XB1-CHAR-MELIA-001',
    'MELIA': _workId === 'xb3' ? 'XB3-CHAR-MELIA-001' : 'XB1-CHAR-MELIA-001',
    '弥央': 'XB3-CHAR-MIO-001', 'MIO': 'XB3-CHAR-MIO-001',
    '优妮': 'XB3-CHAR-EUNIE-001', '尤妮': 'XB3-CHAR-EUNIE-001', 'EUNIE': 'XB3-CHAR-EUNIE-001',
    '圣奈': 'XB3-CHAR-SENA-001', '塞娜': 'XB3-CHAR-SENA-001', 'SENA': 'XB3-CHAR-SENA-001',
    '艾尔玛': 'XBX-CHAR-ELMA-001', 'ELMA': 'XBX-CHAR-ELMA-001',
    '伊琳娜': 'XBX-CHAR-IRINA-001', '伊莉娜': 'XBX-CHAR-IRINA-001', 'IRINA': 'XBX-CHAR-IRINA-001',
    '劳拉': 'TORNA-CHAR-LORA-001', 'LORA': 'TORNA-CHAR-LORA-001',
    '霞': 'TORNA-CHAR-HAZE-001', '海兹': 'TORNA-CHAR-HAZE-001', 'HAZE': 'TORNA-CHAR-HAZE-001',
    '泰蕾娅': 'FC-CHAR-TYREA-001', 'TYREA': 'FC-CHAR-TYREA-001',
    'A': 'FR-CHAR-A-001', '艾': 'FR-CHAR-A-001',
    '火光': 'FR-CHAR-GLIMMER-001', '格琳玛': 'FR-CHAR-GLIMMER-001', 'GLIMMER': 'FR-CHAR-GLIMMER-001',
    '娜艾尔': 'FR-CHAR-NAEL-001', '奈尔': 'FR-CHAR-NAEL-001', 'NAEL': 'FR-CHAR-NAEL-001',
  };
  const _resolveClimaxProfile = (roleId, rec) => {
    const up = String(roleId || '').trim().toUpperCase();
    if (_CLIMAX_PROFILES[up]) return _CLIMAX_PROFILES[up];
    const mapped = _HEROINE_ALIASES[up] || _HEROINE_ALIASES[String(rec?.显示名 || '').trim().toUpperCase()];
    return mapped ? (_CLIMAX_PROFILES[mapped] || '') : '';
  };

  const _CLIMAX_PREFIX = '高潮事件::';
  const _CHAR_EVENT_PREFIX = '角色事件::';
  const _climaxByRole = new Map();
  const _otherEvents = [];

  // 1. Primary source: pending event queue (/剧情状态/待处理事件)
  for (const [key, val] of Object.entries(_pending)) {
    if (!key || key.startsWith('$') || val === false || val === null || val === undefined) continue;
    if (key.startsWith(_CLIMAX_PREFIX)) {
      const roleId = key.slice(_CLIMAX_PREFIX.length);
      const rec = (_roles[roleId] && typeof _roles[roleId] === 'object') ? _roles[roleId] : null;
      if (rec && _isDesireLocked(roleId, rec)) continue;
      const name = String(rec?.显示名 || (typeof val === 'string' && val.trim() ? val : roleId)).trim();
      const aff = Number.isFinite(Number(rec?.好感度)) ? Math.round(Number(rec.好感度)) : 0;
      const inSex = rec?.即时状态?.性爱进行中 === true || _worldMode === '性爱场景';
      _climaxByRole.set(roleId, {
        key,
        roleId,
        name,
        aff,
        inSex,
        fromPending: true,
        profile: _resolveClimaxProfile(roleId, rec),
      });
    } else if (key.startsWith(_CHAR_EVENT_PREFIX)) {
      // Owned by dedicated entry 0007 ([mvu_plot]角色专属事件导演) — never duplicate here
      continue;
    } else {
      _otherEvents.push({ key, val: String(val) });
    }
  }

  // 2. Failsafe direct scan: any eligible alive NPC whose 情欲度 >= 100 (even if queue missed or manually edited)
  for (const [roleId, rec] of Object.entries(_roles)) {
    if (!roleId || roleId.startsWith('$') || roleId === '__player__' || _climaxByRole.has(roleId)) continue;
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) continue;
    if (_isDesireLocked(roleId, rec)) continue;
    const desire = Number.isFinite(Number(rec.情欲度)) ? Math.round(Number(rec.情欲度)) : 0;
    if (desire >= 100 && _isPresentForClimax(rec)) {
      const name = String(rec.显示名 || roleId).trim();
      const aff = Number.isFinite(Number(rec.好感度)) ? Math.round(Number(rec.好感度)) : 0;
      const inSex = rec.即时状态?.性爱进行中 === true || _worldMode === '性爱场景';
      _climaxByRole.set(roleId, {
        key: `${_CLIMAX_PREFIX}${roleId}`,
        roleId,
        name,
        aff,
        inSex,
        fromPending: false,
        profile: _resolveClimaxProfile(roleId, rec),
      });
    }
  }

  const _climaxTargets = [..._climaxByRole.values()];

  if (_climaxTargets.length > 0 || _otherEvents.length > 0) {
_%>
[高优先级待处理事件导演 · SYSTEM OVERRIDE]
event_handler:
  priority: "ABSOLUTE_HIGHEST"
  enforcement: "本指令优先级高于常规日常对话节奏。本轮正文必须正面完整演出以下强制事件，严禁以角色性格傲娇害羞、正在推进主线、处于对话中或环境半公开为由跳过、淡化或推迟到下一轮。"
<%_ if (_climaxTargets.length > 0) { _%>

  event_name: "强制性高潮爆发（情欲度抵达 100 临界阈值）"
  targets:
<%_ for (const _t of _climaxTargets) { _%>
    - character: "<%- _t.name %>"
      stable_id: "<%- _t.roleId %>"
      scene_mode: "<%- _t.inSex ? '亲密/性互动进行中（直接承接当下刺激迎来剧烈绝顶高潮）' : '日常/着装敏感过载（即便尚未脱衣或处于挑逗/交谈中，累积到顶点的感官负荷也已冲破防线，必须在当下触发不受控的敏感绝顶高潮；若旁人在场或处于半公开场所，角色须按自身性格拼命咬唇忍耐、压低失控喘息、腿软扶住掩体或仓皇拉住玩家躲进死角，绝不无视环境穿帮）' %>"
      emotional_tone: "<%- _t.aff >= 50 ? '高好感顺从沉溺、依恋贴近' : (_t.aff < 20 ? '低好感羞耻失控、硬撑到最后一刻才失守' : '大脑短暂空白、半推半就彻底失守') %>"<%_ if (_t.profile) { _%>
      character_climax_profile: "<%- _t.profile %>"<%_ } _%>
<%_ } _%>
  narrative_directives:
    - "必须就在本轮正文内直接、细腻地描绘上述角色从濒临失守到彻底高潮爆发的完整过程（身体轻颤或痉挛、呼吸骤乱、眼神失焦、压抑不住的声音反应，以及高潮后的短暂脱力、潮红与余韵）。"
    - "高潮的表现方式须严格贴合该角色性格、专属高潮特征与当下情感基调；若多人在场，未触发角色只做自然观察或反应，严禁误写给未触发角色或未成年/锁定角色。"
    - "文风约束（严禁八股）：用具体动作、体温、呼吸停顿、原著细节与贴合性格的口语推进；禁用“空气仿佛凝固”“眼底闪过一丝不易察觉”“理智的弦”“防线彻底崩塌”“化作一滩春水”等模板套话，演完余韵自然收住。"
  mandatory_variable_settlement:
    instruction: "本轮正文完成高潮演出后，必须在末尾 <JSONPatch> 最开头执行清理回执以防止下轮重复触发："
<%_ for (const _t of _climaxTargets) { _%><%_ if (_t.fromPending) { _%>
    - '{ "op": "remove", "path": "/剧情状态/待处理事件/<%- _t.key %>" } （移除后脚本自动将 <%- _t.name %> 的总高潮次数 +1 并将情欲度回落至低位：性爱中 25 / 非性爱 10）'
<%_ } else { _%>
    - '在 /角色状态/<%- _t.roleId %>/性爱日志 新增或递增高潮次数（高潮次数 +1），并将 /角色状态/<%- _t.roleId %>/情欲度 设为低位（<%- _t.inSex ? 25 : 10 %>）'
<%_ } _%><%_ } _%>
<%_ } _%><%_ if (_otherEvents.length > 0) { _%>

  other_pending_events:
<%_ for (const _ev of _otherEvents) { _%>
    - key: "<%- _ev.key %>"
      detail: "<%- _ev.val %>"
      mandatory_remove: '{ "op": "remove", "path": "/剧情状态/待处理事件/<%- _ev.key %>" }'
<%_ } _%>
<%_ } _%>
<%_
  }
}
_%>