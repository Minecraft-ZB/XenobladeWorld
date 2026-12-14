(async () => {
  'use strict';

  const BUILD = '0.20.2';
  const FLOATING_BALL_ID = 'xbw-phone-ball';
  const TOOL_UNWRAP_STATE_KEY = '__XBW_PHONE_TOOLCALL_UNWRAP_STATE__';
  const PHONE_REQ_MARKER = '[XBW_PHONE_REQ]';
  const PHONE_NO_TOOLS_MARKER = '[XBW_PHONE_NO_TOOLS]';
  const HOST = (() => {
    try {
      if (window.top && window.top !== window && window.top.document) return window.top;
    } catch {}
    try {
      if (window.parent && window.parent !== window && window.parent.document) return window.parent;
    } catch {}
    return window;
  })();
  const DOC = (() => {
    try { return HOST.document || document; } catch { return document; }
  })();

  // Clean up prior instance on script hot-reload to avoid duplicated listeners/overlays
  if (HOST.__XBW_PHONE__?.destroy) {
    try { HOST.__XBW_PHONE__.destroy(); } catch {}
  }

  const OVERLAY_ID = 'xbw-phone-overlay';
  const STYLE_ID = 'xbw-phone-style';
  const CHAT_META_KEY = 'xbw_phone_state';
  const API_STORAGE_KEY = 'xenoblade-world:phone-api:v1';
  const STICKER_STORAGE_KEY = 'xenoblade-world:phone-stickers:v1';
  const PREFS_STORAGE_KEY = 'xenoblade-world:phone-prefs:v1';
  const WALLPAPER_STORAGE_KEY = 'xenoblade-world:phone-wallpapers:v1';
  const PROMPT_PRESETS_STORAGE_KEY = 'xenoblade-world:phone-prompt-presets:v1';
  const HOST_SYNC_EXT_KEY = 'xenoblade_world_phone_sync_v1';
  const HOST_SYNC_GLOBAL_VAR_KEY = 'xbw_phone_global_sync_v1';
  const CHAT_FALLBACK_STORAGE_PREFIX = 'xenoblade-world:phone-chat:v1:';
  const BUTTON_LABEL = '以太终端';

  const safeText = value => String(value ?? '');
  const clamp = (num, min, max) => Math.max(min, Math.min(max, Number.isFinite(Number(num)) ? Number(num) : min));

  // =========================================================================
  // 1. UNIVERSAL 1+3 CURRENCY CATALOG & ORIGIN SHARD RESONANCE CONFIG
  // =========================================================================
  const PHONE_CURRENCIES = Object.freeze([
    Object.freeze({ id: '信用点', icon: '🪙', short: '信用点', cls: 'is-cur-cash', presets: [50, 100, 500, 1000] }),
    Object.freeze({ id: '诺彭金币', icon: '🟡', short: '诺彭金币', cls: 'is-cur-nopon', presets: [1, 2, 5, 10] }),
    Object.freeze({ id: '以太结晶', icon: '⚡', short: '以太结晶', cls: 'is-cur-ether', presets: [1, 3, 5, 10] }),
    Object.freeze({ id: '起源碎片', icon: '💠', short: '起源碎片', cls: 'is-cur-origin', presets: [1, 3, 5, 10] }),
  ]);

  const PHONE_CURRENCY_MAP = Object.freeze(
    PHONE_CURRENCIES.reduce((acc, item) => {
      acc[item.id] = item;
      return acc;
    }, {}),
  );

  function normalizePhoneCurrency(raw) {
    const s = safeText(raw).trim();
    if (!s) return '信用点';
    if (/诺彭|nopon/i.test(s)) return '诺彭金币';
    if (/以太|ether/i.test(s)) return '以太结晶';
    if (/起源|origin|碎片/i.test(s)) return '起源碎片';
    return '信用点';
  }

  const GACHA_UI_ASSETS = Object.freeze({
    altarBg: 'https://pic.91qubaobao.com/i/QKEsAd4cnCFE.webp',
    crystals: Object.freeze({
      common: 'https://pic.91qubaobao.com/i/d1idWPPPesLn.webp',
      rare: 'https://pic.91qubaobao.com/i/0NDqSJ9Mnvsf.webp',
      legendary: 'https://pic.91qubaobao.com/i/5hQyjK94z43q.webp',
      origin: 'https://pic.91qubaobao.com/i/h56LMgSkhrJW.webp',
    }),
    rewards: Object.freeze({
      booster_bravery: 'https://pic.91qubaobao.com/i/4AoNdKHV8X7E.webp',
      booster_truth: 'https://pic.91qubaobao.com/i/XA807jd5kkFI.webp',
      booster_compassion: 'https://pic.91qubaobao.com/i/3fgp8yq5p5jT.webp',
      booster_justice: 'https://pic.91qubaobao.com/i/YwowGN2d6pES.webp',
      core_chip: 'https://pic.91qubaobao.com/i/Bbye5utzG8gM.webp',
      pouch_gift: 'https://pic.91qubaobao.com/i/5UYtZjX5M0dJ.webp',
      starlight: 'https://pic.91qubaobao.com/i/Zbv06PT1ZLBx.webp',
      common_crest: 'https://pic.91qubaobao.com/i/Pwv997RE3r6e.webp',
      ssr_crest: 'https://pic.91qubaobao.com/i/yG8RhkncvODx.webp',
    }),
  });

  const CRYSTAL_TYPES = Object.freeze({
    common: Object.freeze({
      id: 'common',
      itemName: '普通核心水晶',
      label: '标准同调（普通水晶 / 1 碎片）',
      shortLabel: '普通同调',
      shardCost: 1,
      starlightPerPull: 1,
      multiplier: 1.0,
      pityPoints: 5,
      baseRareChance: 0.06,
      color: '#60a5fa',
      iconUrl: GACHA_UI_ASSETS.crystals.common,
      desc: '优先消耗背包「普通核心水晶 ×1」，不足时消耗 1 枚起源碎片，赠 +1 星辉。',
    }),
    rare: Object.freeze({
      id: 'rare',
      itemName: '稀有核心水晶',
      label: '精粹同调（稀有水晶 / 3 碎片）',
      shortLabel: '稀有同调',
      shardCost: 3,
      starlightPerPull: 3,
      multiplier: 1.5,
      pityPoints: 25,
      baseRareChance: 0.18,
      color: '#38bdf8',
      iconUrl: GACHA_UI_ASSETS.crystals.rare,
      desc: '优先消耗背包「稀有核心水晶 ×1」，不足时消耗 3 枚起源碎片，赠 +3 星辉。',
    }),
    legendary: Object.freeze({
      id: 'legendary',
      itemName: '史诗核心水晶',
      label: '史诗同调（史诗水晶 / 5 碎片）',
      shortLabel: '史诗同调',
      shardCost: 5,
      starlightPerPull: 5,
      multiplier: 3.0,
      pityPoints: 50,
      baseRareChance: 0.36,
      color: '#fbbf24',
      iconUrl: GACHA_UI_ASSETS.crystals.legendary,
      desc: '优先消耗背包「史诗核心水晶 ×1」，不足时消耗 5 枚起源碎片，高阶出率大幅提升，赠 +5 星辉。',
    }),
  });

  const GUEST_GACHA_ASSETS = Object.freeze({
    cartethyia: Object.freeze({
      avatar: 'https://pic.91qubaobao.com/i/7pRhrxtWBM2c.webp',
      portraits: Object.freeze([
        'https://pic.91qubaobao.com/i/dcd2bHXcfA3x.webp',
        'https://pic.91qubaobao.com/i/4RrkV9jxQJR2.webp',
      ]),
      wbProId: 1365,
      wbLiteId: 1367,
    }),
    fleurdelys: Object.freeze({
      avatar: 'https://pic.91qubaobao.com/i/4VVAWjqe1e6w.webp',
      portraits: Object.freeze([
        'https://pic.91qubaobao.com/i/3uQKXjCmjeBY.webp',
        'https://pic.91qubaobao.com/i/i2xzxa0lwK0f.webp',
      ]),
      wbProId: 1366,
      wbLiteId: 1368,
    }),
  });

  const DEFAULT_GUEST_REGISTRY = Object.freeze([
    Object.freeze({
      id: 'GUEST-CHAR-CARTETHYIA-001',
      name: '卡提希娅',
      altName: '芙露德莉斯',
      rarity: 'SSR·异域双形态',
      element: '风',
      weapon: '三权剑 / 风潮巨剑',
      role: '双形态强袭',
      faction: '异域来客 · 时空旅人',
      defaultFormId: 'cartethyia',
      safetyTier: 'adult',
      accent: '#8FC7E8',
      forms: Object.freeze([
        Object.freeze({
          id: 'cartethyia',
          name: '卡提希娅',
          title: '流浪骑士',
          accentColor: '#8FC7E8',
          power: 'T2 城市毁灭级·巅峰',
          height: '146cm',
          avatarUrl: GUEST_GACHA_ASSETS.cartethyia.avatar,
          portraitUrls: GUEST_GACHA_ASSETS.cartethyia.portraits,
          wbPairId: 'GUEST-CHAR-CARTETHYIA-001',
          wbProId: 1365,
          wbLiteId: 1367,
          identity: '异域双形态旅人 · 流浪骑士（卡提希娅）',
          appearance: '146cm娇小轻盈，浅金过腰长发带两缕浅青挑染、湛蓝双眸，头悬微光荆棘冠环，着白青骑士服与过膝旧斗篷。',
          persona: '清醒坚韧、重诺守礼、略带漂泊骑士的拘谨与温和幽默感，与人亲近后会流露俏皮真实的一面。',
          voice: '清澈沉稳、礼貌克制、偶有自嘲与对未知世界风物的好奇。',
          greeting: '时空的风潮将我带到这里……我是流浪骑士卡提希娅。若你不介意，请允许我以这柄剑回应你的呼唤。',
        }),
        Object.freeze({
          id: 'fleurdelys',
          name: '芙露德莉斯',
          title: '风潮之王',
          accentColor: '#E0C070',
          power: 'T1- 区域改写级',
          height: '224cm（可调168~224cm）',
          avatarUrl: GUEST_GACHA_ASSETS.fleurdelys.avatar,
          portraitUrls: GUEST_GACHA_ASSETS.fleurdelys.portraits,
          wbPairId: 'GUEST-CHAR-FLEURDELYS-001',
          wbProId: 1366,
          wbLiteId: 1368,
          identity: '异域双形态旅人 · 风潮之王（芙露德莉斯）',
          appearance: '身高224cm极高挑圣女身姿（可收敛至168cm），浅金长发及踝半透明飘拂，鸢尾荆棘冠冕配三重光环，着白青金圣殿礼装与潮汐披风。',
          persona: '威严从容、气场压倒全场却绝非冷酷暴君，对认可之人极度护短而深情，与卡提希娅记忆和情感完全同源。',
          voice: '低沉华贵、字字笃定从容，带有俯瞰风潮与裁决强敌的女王韵味，面对信赖之人语气会悄然放柔。',
          greeting: '风潮听从吾之号令。不必畏惧这副姿态——无论称呼我为芙露德莉斯还是卡提希娅，站在你身侧的意志始终如一。',
        }),
      ]),
    }),
  ]);

  const MULTI_FORM_CANON_FALLBACK = Object.freeze({
    'XB2-CHAR-PYRA-001': Object.freeze({
      roleId: 'XB2-CHAR-PYRA-001',
      defaultFormId: 'pyra',
      forms: Object.freeze([
        Object.freeze({
          id: 'pyra',
          name: '焰',
          title: '天之圣杯·炎',
          accentColor: '#fb7185',
          avatarUrl: 'https://pic.91qubaobao.com/i/0yB4r7o9p3sQ.webp',
          voice: '温柔体贴、细腻照顾他人情绪，说话轻柔却有主见。',
          persona: '善良温柔的天之圣杯，擅长料理与照料同伴。',
        }),
        Object.freeze({
          id: 'mythra',
          name: '光',
          title: '天之圣杯·光',
          accentColor: '#fde047',
          avatarUrl: 'https://pic.91qubaobao.com/i/5P9A4b7kL2mD.webp',
          voice: '直率傲娇、嘴硬心软、雷厉风行，被关心时会别扭反驳。',
          persona: '骄傲强大却极度珍视同伴的天之圣杯另一姿态。',
        }),
        Object.freeze({
          id: 'pneuma',
          name: '佩涅玛',
          title: '天之圣杯·觉醒态',
          accentColor: '#34d399',
          avatarUrl: '',
          voice: '澄澈明净、兼备焰的温柔与光的果断，神性中带有对羁绊的温柔坚定。',
          persona: '焰与光心灵彻底共鸣后的真身完全形态。',
        }),
      ]),
    }),
  });

  const WORK_NATIVE_POOL_CONFIG = Object.freeze({
    xb2: Object.freeze({
      id: 'xb2',
      title: '核心水晶同调',
      sub: '22位XB2稀有异刃 + 核心晶片 + 甜点',
      useRareBlades: true,
      bannerHint: '阿尔斯特标准核心水晶同调：22 位稀有异刃与实战晶片甜点。',
    }),
    torna: Object.freeze({
      id: 'torna',
      title: '核心水晶同调（伊拉）',
      sub: '22位稀有异刃 + 古伊拉装备晶片',
      useRareBlades: true,
      bannerHint: '五百年前伊拉王国古法同调：可抽取 22 位阿尔斯特稀有异刃与战备武装。',
    }),
    xb1: Object.freeze({
      id: 'xb1',
      title: '以太结晶熔炼',
      sub: '巨神界稀有武装 + 晶片 + 秘境信物',
      useRareBlades: false,
      bannerHint: '巨神界以太熔炼工坊：产出适配本作的稀有装备、核心晶片、羁绊礼物与秘境奇遇信物。',
    }),
    fc: Object.freeze({
      id: 'fc',
      title: '皇都以太工坊',
      sub: '巨神肩海恩塔武装 + 晶片 + 秘境信物',
      useRareBlades: false,
      bannerHint: '格兰德尔皇都以太工坊：精炼海恩塔与诺彭测绘稀有武装、核心晶片及秘境手信。',
    }),
    xb3: Object.freeze({
      id: 'xb3',
      title: '起源残响共鸣',
      sub: '艾欧尼翁稀有武装 + 晶片 + 秘境信物',
      useRareBlades: false,
      bannerHint: '艾欧尼翁起源残响共鸣：解析衔尾蛇武装、铁巨神核心晶片、营地料理与秘境信物。',
    }),
    xbx: Object.freeze({
      id: 'xbx',
      title: '米拉遗物解析',
      sub: 'BLADE精密武装 + 晶片 + 秘境信物',
      useRareBlades: false,
      bannerHint: 'NLA 米拉遗物解析台：破译高能精密武器、核心强化晶片、地球风味补给与秘境探针密钥。',
    }),
    fr: Object.freeze({
      id: 'fr',
      title: '起源碎片调律',
      sub: '解放者史诗武装 + 晶片 + 秘境信物',
      useRareBlades: false,
      bannerHint: '中央地区解放者工坊调律：打造稀有解放者武装、高阶核心晶片与时空秘境信物。',
    }),
  });

  const EPIC_WORK_EQUIPMENT_CATALOG = Object.freeze({
    xb1: Object.freeze([
      Object.freeze({ id: 'eq_xb1_monado_gauntlet', name: '莫纳德共振护臂', quality: 'SSR', slot: '防具', type: '防具', value: 2600, epic: true, ssr: true, desc: '以9号殖民地以太研究技术复刻的莫纳德能量导流护臂，大幅提升预知闪避与输出。', effects: { 以太增幅: '+30%', 格挡减伤: '+14%' } }),
      Object.freeze({ id: 'eq_xb1_mechon_blade', name: '机神界超导光剑', quality: '史诗', slot: '主武器', type: '武器', value: 1950, epic: true, ssr: false, desc: '经纯净以太重铸的机神界精密合金剑刃，对装甲目标造成穿透伤害。', effects: { 攻击增幅: '+26%', 破甲率: '+12%' } }),
      Object.freeze({ id: 'eq_xb1_colony_scope', name: '9号殖民地精密瞄准镜', quality: '稀有', slot: '饰品', type: '饰品', value: 1120, epic: false, ssr: false, desc: '防卫队工坊出品的战术观测护目镜，稳定提升会心与命中。', effects: { 暴击率: '+10%', 命中率: '+15%' } }),
    ]),
    xb2: Object.freeze([
      Object.freeze({ id: 'eq_xb2_aegis_bracer', name: '天之圣杯共鸣护臂', quality: 'SSR', slot: '饰品', type: '饰品', value: 2800, epic: true, ssr: true, desc: '铭刻翡翠微光的古老以太导流腕甲，大幅缩短御刃者与异刃武技联动冷却。', effects: { 必杀增幅: '+32%', 武技充能: '+15%' } }),
      Object.freeze({ id: 'eq_xb2_ardain_saber', name: '斯佩比亚禁卫礼剑', quality: '史诗', slot: '主武器', type: '武器', value: 1900, epic: true, ssr: false, desc: '斯佩比亚皇室工坊锻造的高纯度以太导流佩剑，攻防兼备。', effects: { 攻击增幅: '+24%', 格挡率: '+10%' } }),
    ]),
    torna: Object.freeze([
      Object.freeze({ id: 'eq_torna_royal_blade', name: '伊拉古王室礼剑', quality: 'SSR', slot: '主武器', type: '武器', value: 2700, epic: true, ssr: true, desc: '五百年前伊拉盛世锻造的双人连携仪剑，完美契合御刃者与异刃轮换战术。', effects: { 连携伤害: '+30%', 切换冷却: '-18%' } }),
      Object.freeze({ id: 'eq_torna_crest', name: '苍星御刃者圣徽', quality: '史诗', slot: '饰品', type: '饰品', value: 1850, epic: true, ssr: false, desc: '伊拉佣兵与骑士团传承的守护纹章。', effects: { 全队韧性: '+18%', 以太输出: '+20%' } }),
    ]),
    xb3: Object.freeze([
      Object.freeze({ id: 'eq_xb3_ouroboros_band', name: '衔尾蛇共鸣腕轮', quality: 'SSR', slot: '饰品', type: '饰品', value: 2750, epic: true, ssr: true, desc: '泛着翠蓝交织微光的起源共鸣腕轮，令小队战技衔接如行云流水。', effects: { 战技倍率: '+30%', 连锁充能: '+16%' } }),
      Object.freeze({ id: 'eq_xb3_ferronis_edge', name: '铁巨神炉心重剑', quality: '史诗', slot: '主武器', type: '武器', value: 1980, epic: true, ssr: false, desc: '由都市工兵团以高纯度以太炉心零件重铸的破阵巨刃。', effects: { 攻击增幅: '+26%', 破防概率: '+14%' } }),
      Object.freeze({ id: 'eq_xb3_city_belt', name: '都市解放者战术腰带', quality: '稀有', slot: '防具', type: '防具', value: 1180, epic: false, ssr: false, desc: '兼顾机动与急救携行的都市制式武装配件。', effects: { 防御提升: '+14%', 行动速度: '+10%' } }),
    ]),
    xbx: Object.freeze([
      Object.freeze({ id: 'eq_xbx_blade_rifle', name: 'BLADE 试作高能步枪', quality: 'SSR', slot: '主武器', type: '武器', value: 2800, epic: true, ssr: true, desc: '搭载米拉未知矿物聚能芯的尖端远程武装，火力贯通重甲。', effects: { 远程火力: '+32%', 暴击伤害: '+22%' } }),
      Object.freeze({ id: 'eq_xbx_whale_core', name: '白鲸号纳米防御核心', quality: '史诗', slot: '防具', type: '防具', value: 1960, epic: true, ssr: false, desc: '从坠毁生命舱回收的军规级纳米护盾模块。', effects: { 护盾上限: '+28%', 全属性抗性: '+12%' } }),
      Object.freeze({ id: 'eq_xbx_fn_visor', name: 'FrontierNav 勘探目镜', quality: '稀有', slot: '饰品', type: '饰品', value: 1150, epic: false, ssr: false, desc: '实时标注米拉地形风险与矿脉反应的战术目镜。', effects: { 探测效率: '+25%', 闪避率: '+10%' } }),
    ]),
    fc: Object.freeze([
      Object.freeze({ id: 'eq_fc_high_entia_staff', name: '海恩塔皇室以太权杖', quality: 'SSR', slot: '主武器', type: '武器', value: 2650, epic: true, ssr: true, desc: '修复旧皇都以太通道时出土的古代海恩塔仪仗权杖，以太纯度极高。', effects: { 以太输出: '+30%', 治疗增幅: '+18%' } }),
      Object.freeze({ id: 'eq_fc_gran_charm', name: '格兰德尔复兴工匠护符', quality: '史诗', slot: '饰品', type: '饰品', value: 1780, epic: true, ssr: false, desc: '海恩塔与诺彭测绘团共同打造的守望护符。', effects: { 异常抗性: '+22%', 战技回复: '+12%' } }),
    ]),
    fr: Object.freeze([
      Object.freeze({ id: 'eq_fr_liberator_gauntlet', name: '解放者星海拳套', quality: 'SSR', slot: '主武器', type: '武器', value: 2720, epic: true, ssr: true, desc: '凝聚起源碎片微光的重击格斗甲，一击可粉碎高强度能量障壁。', effects: { 近战爆发: '+30%', 破盾效率: '+20%' } }),
      Object.freeze({ id: 'eq_fr_rift_cloak', name: '起源裂隙稳态披风', quality: '史诗', slot: '防具', type: '防具', value: 1860, epic: true, ssr: false, desc: '能抵御中央地区异常以太乱流的特殊织物战袍。', effects: { 以太抗性: '+20%', 敏捷度: '+14%' } }),
    ]),
  });

  const WORK_ADVENTURE_TOKENS = Object.freeze({
    xb1: Object.freeze({ name: '巨神脚秘境观测信物', desc: '标记着巨神界隐秘以太矿洞坐标的古老罗盘，可用于探索或赠予同伴触发奇遇。', quality: '稀有' }),
    xb2: Object.freeze({ name: '云海沉船遗宝信物', desc: '记载未知云海沉船航标的诺彭秘传海图，适合与打捞伙伴一同探寻秘境。', quality: '稀有' }),
    torna: Object.freeze({ name: '古伊拉隐修院秘钥', desc: '刻有伊拉古老纹章的铜钥，开启荒原秘境遗迹的凭证。', quality: '稀有' }),
    xb3: Object.freeze({ name: '艾欧尼翁秘境休止符信物', desc: '封印着旧时代记忆回响的蓝色以太结晶牌，能在休息点引出隐秘往事。', quality: '稀有' }),
    xbx: Object.freeze({ name: '米拉未知遗迹勘探密钥', desc: '白鲸号数据库解锁的高危秘境通行芯片，标明了珍稀矿物与秘境坐标。', quality: '稀有' }),
    fc: Object.freeze({ name: '旧皇都星穹秘境印章', desc: '海恩塔先祖留下的密室信物，指引前往巨神肩隐秘观星台的路径。', quality: '稀有' }),
    fr: Object.freeze({ name: '中央裂隙奇遇信标', desc: '稳定记录了高地时空裂隙频率的微型信标，可触发隐藏秘境探索。', quality: '稀有' }),
  });

  const CREDIT_CRYSTAL_SHOP = Object.freeze([
    Object.freeze({ id: 'credit_common_crystal', itemName: '普通核心水晶', title: '普通核心水晶 ×1', creditCost: 300, chapterLimit: 5, quality: '优良', iconUrl: GACHA_UI_ASSETS.crystals.common, desc: '阿伐利缇亚/地区商会特供基础核心水晶（每章限购 5 枚），消耗信用点直接入包。' }),
    Object.freeze({ id: 'credit_rare_crystal', itemName: '稀有核心水晶', title: '稀有核心水晶 ×1', creditCost: 900, chapterLimit: 3, quality: '稀有', iconUrl: GACHA_UI_ASSETS.crystals.rare, desc: '高纯度精粹核心水晶（每章限购 3 枚），大幅提升稀有同调与异域共鸣概率。' }),
    Object.freeze({ id: 'credit_legendary_crystal', itemName: '史诗核心水晶', title: '史诗核心水晶 ×1', creditCost: 2200, chapterLimit: 1, quality: '史诗', iconUrl: GACHA_UI_ASSETS.crystals.legendary, desc: '商会压箱底珍藏的辉金史诗水晶（每章限购 1 枚），花掉冒险积蓄的绝佳去处！' }),
  ]);

  const IDEA_BOOSTERS = Object.freeze({
    bravery: Object.freeze({
      id: 'bravery',
      itemName: '勇气增幅器',
      label: '勇气',
      elements: ['火', '水'],
      color: '#f97316',
      iconUrl: GACHA_UI_ASSETS.rewards.booster_bravery,
      desc: '倾向火 / 水属性异刃',
    }),
    truth: Object.freeze({
      id: 'truth',
      itemName: '诚实增幅器',
      label: '诚实',
      elements: ['风', '雷'],
      color: '#22c55e',
      iconUrl: GACHA_UI_ASSETS.rewards.booster_truth,
      desc: '倾向风 / 雷属性异刃',
    }),
    compassion: Object.freeze({
      id: 'compassion',
      itemName: '慈悲增幅器',
      label: '慈悲',
      elements: ['地', '冰'],
      color: '#38bdf8',
      iconUrl: GACHA_UI_ASSETS.rewards.booster_compassion,
      desc: '倾向地 / 冰属性异刃',
    }),
    justice: Object.freeze({
      id: 'justice',
      itemName: '正义增幅器',
      label: '正义',
      elements: ['光', '暗'],
      color: '#a855f7',
      iconUrl: GACHA_UI_ASSETS.rewards.booster_justice,
      desc: '倾向光 / 暗属性异刃（狙击 KOS-MOS / T-elos 推荐）',
    }),
  });

  const CORE_CHIP_REWARD_CATALOG = Object.freeze([
    Object.freeze({ id: 'chip_resonance', name: '以太共振晶片', quality: '史诗', type: '晶片', slot: '主武器', value: 1800, desc: '蕴含高纯度阿尔斯特以太波动的锻造晶片，可全面增强异刃武器输出。', effects: { 攻击增幅: '+28%', 暴击率: '+8%' }, epic: true }),
    Object.freeze({ id: 'chip_starlight', name: '星海合金晶片', quality: '史诗', type: '晶片', slot: '主武器', value: 1650, desc: '以云海深层稀有星辰矿铸就的高阶核心晶片，稳定提高防御与招架。', effects: { 攻击增幅: '+22%', 格挡率: '+12%' }, epic: true }),
    Object.freeze({ id: 'chip_moonlight', name: '月光结晶晶片', quality: '稀有', type: '晶片', slot: '主武器', value: 920, desc: '折射苍白月华的精良结晶晶片，提升以太武技流转速度。', effects: { 攻击增幅: '+15%', 武技充能: '+10%' }, epic: false }),
    Object.freeze({ id: 'chip_ancient', name: '太古核心晶片', quality: '稀有', type: '晶片', slot: '主武器', value: 980, desc: '自沉没巨神兽残骸回收的古老核心晶片，兼顾稳定与耐久。', effects: { 攻击增幅: '+16%', 以太抗性: '+10%' }, epic: false }),
  ]);

  const POUCH_GIFT_REWARD_CATALOG = Object.freeze([
    Object.freeze({ id: 'gift_cloud_puff', name: '蜜糖云海泡芙', quality: '史诗', type: '消耗品', slot: '随身', value: 780, desc: '诺彭名厨特制双层奶油泡芙，赠予队友或食用可大幅提升信赖度与心情。', effects: { 信赖回馈: '+18', 武技恢复: '+0.4/s' }, epic: true }),
    Object.freeze({ id: 'gift_lava_fish', name: '熔岩香料烤鱼', quality: '稀有', type: '消耗品', slot: '随身', value: 520, desc: '莫尔斯火岩慢烤的香酥云海鱼，咸香提神，全队斗志昂扬。', effects: { 信赖回馈: '+12', 攻击士气: '+10%' }, epic: false }),
    Object.freeze({ id: 'gift_star_tea', name: '星露花茶', quality: '稀有', type: '消耗品', slot: '随身', value: 560, desc: '以古拉高山晨露冲泡的清雅花茶，最适合与异刃和同伴共饮小憩。', effects: { 信赖回馈: '+14', 必杀充能: '+0.3/s' }, epic: false }),
  ]);

  const STARLIGHT_SHOP_CATALOG = Object.freeze([
    Object.freeze({ id: 'ssr_kosmos', kind: 'blade', bladeId: 'XB2-BLADE-KOSMOS-001', title: 'KOS-MOS Re:（SSR·传说）', cost: 120, desc: '自选直兑光属性传说仿生异刃，立即入图鉴并支持写入状态栏' }),
    Object.freeze({ id: 'ssr_telos', kind: 'blade', bladeId: 'XB2-BLADE-TELOS-001', title: 'T-elos Re:（SSR·传说）', cost: 120, desc: '自选直兑暗属性传说狂战御姐，立即入图鉴并支持写入状态栏' }),
    Object.freeze({ id: 'sr_select', kind: 'sr_select', title: '自选未拥有 SR 稀有异刃', cost: 60, desc: '从尚未唤醒的 20 位阿尔斯特稀有异刃中任选 1 位直接同调' }),
    Object.freeze({ id: 'booster_bundle', kind: 'booster_bundle', title: '四系增幅器全套礼包', cost: 12, desc: '勇气/诚实/慈悲/正义增幅器各 +2，同步写入 MVU 背包' }),
    Object.freeze({ id: 'epic_core_chip', kind: 'epic_chip', title: '史诗以太核心晶片', cost: 15, desc: '兑换 1 枚史诗品质以太共振/星海合金晶片，直入 MVU 背包' }),
    Object.freeze({ id: 'nopon_gift_box', kind: 'pouch_gift', title: '诺彭信赖甜点礼盒', cost: 10, desc: '兑换精选「蜜糖云海泡芙」甜点礼盒，直入 MVU 背包' }),
  ]);

  const ELEMENT_COLORS = Object.freeze({
    火: '#f97316',
    水: '#38bdf8',
    风: '#34d399',
    雷: '#facc15',
    地: '#d97706',
    冰: '#67e8f9',
    光: '#fde047',
    暗: '#a855f7',
  });

  // 5-group save seed table (mirrors XB2's 5 save groups with starter pity buckets & varied weights)
  const SAVE_SEED_GROUPS = Object.freeze([
    { code: 'A', label: 'A 组（风地倾向）', pityBucket: ['XB2-BLADE-AGATE-001', 'XB2-BLADE-GODFREY-001', 'XB2-BLADE-BOREAS-001'], bonusElements: ['风', '地'] },
    { code: 'B', label: 'B 组（冰暗倾向）', pityBucket: ['XB2-BLADE-PERUN-001', 'XB2-BLADE-PERCEVAL-001', 'XB2-BLADE-ADENINE-001'], bonusElements: ['冰', '暗'] },
    { code: 'C', label: 'C 组（火雷倾向）', pityBucket: ['XB2-BLADE-NEWT-001', 'XB2-BLADE-KORA-001', 'XB2-BLADE-GORG-001'], bonusElements: ['火', '雷'] },
    { code: 'D', label: 'D 组（水风倾向）', pityBucket: ['XB2-BLADE-ZENOBIA-001', 'XB2-BLADE-GORG-001', 'XB2-BLADE-NIM-001'], bonusElements: ['水', '风'] },
    { code: 'E', label: 'E 组（光暗倾向）', pityBucket: ['XB2-BLADE-VALE-001', 'XB2-BLADE-AZAMI-001', 'XB2-BLADE-KASANDRA-001'], bonusElements: ['光', '暗'] },
  ]);

  // Complete authentic XB2 Core Crystal random pool (22 Rare Blades with official Simplified Chinese names)
  const RARE_BLADE_POOL = Object.freeze([
    Object.freeze({
      id: 'XB2-BLADE-KOSMOS-001', name: 'KOS-MOS Re:', en: 'KOS-MOS', gender: '女',
      rarity: 'SSR·传说稀有', element: '光', weapon: '以太加农炮', role: '攻击',
      power: 'T2 城市毁灭级·中阶', weight: 12, accent: '#60a5fa',
      identity: '光属性传奇稀有异刃 · 仿生战斗人形', faction: '玩家同调异刃',
      coreCrystal: '胸口中央光属性蓝色菱形核心水晶',
      appearance: '冰蓝色长直发与红色双瞳，身着洁白配深蓝武装装甲服的仿生战斗少女',
      persona: '极度理性、冷静克制、以逻辑与战术最优化行动，但在御刃者遇险时会毫不犹豫启动最高火力护卫。',
      voice: '平直礼貌的敬语与精准数据化措辞，偶尔对人类情感流露微妙的认真思考。',
      greeting: '同调程序确认完毕。我是 KOS-MOS。今后将由我负责排除御刃者前方的一切威胁，请下达指令。',
      avatar: 'https://pic.91qubaobao.com/i/vbc3kxLo0pBd.webp',
      forumHandle: '观测终端_K', forumActive: true, safetyTier: 'adult',
    }),
    Object.freeze({
      id: 'XB2-BLADE-TELOS-001', name: 'T-elos Re:', en: 'T-elos', gender: '女',
      rarity: 'SSR·传说稀有', element: '暗', weapon: '巨斧', role: '攻击',
      power: 'T2 城市毁灭级·中阶', weight: 18, accent: '#c084fc',
      identity: '暗属性传奇稀有异刃 · 狂战仿生御姐', faction: '玩家同调异刃',
      coreCrystal: '胸口深紫暗属性菱形核心水晶',
      appearance: '银白长发、小麦色肌肤与红色护目镜，身着黑紫高机动装甲服的冷艳高挑御姐',
      persona: '自信张扬、好战毒舌、享受强者对决，对弱者毫不客气但极其认可敢直视自己的御刃者。',
      voice: '挑衅傲气、直爽利落，战斗兴奋时会轻笑，对 KOS-MOS 抱有强烈竞争意识。',
      greeting: '哼，唤醒我的人就是你？希望你别太快倒下——让我看看你配不配挥动我的力量吧。',
      avatar: 'https://pic.91qubaobao.com/i/RW25Q6YPQtua.webp',
      forumHandle: '赤红战刃_T', forumActive: true, safetyTier: 'adult',
    }),
    Object.freeze({
      id: 'XB2-BLADE-ZENOBIA-001', name: '婆娑罗', en: 'Zenobia', gender: '女',
      rarity: 'SR·稀有异刃', element: '风', weapon: '巨斧', role: '攻击',
      power: 'T3 战场王牌级·巅峰', weight: 45, accent: '#34d399',
      identity: '风属性稀有异刃 · 寻战狂人', faction: '玩家同调异刃',
      coreCrystal: '胸口翠绿风属性核心水晶',
      appearance: '碧绿野性长发与金色锐利眼眸，衣着轻便奔放、缠绕风纹饰带的豪爽御姐',
      persona: '满脑子寻找世界最强珍稀种单挑的战斗狂，最讨厌欺负弱小和无聊琐事，重情重义极其直率。',
      voice: '大笑爽朗、嗓门明亮，开口闭口都是“哪里有强敌让我打一场”。',
      greeting: '哈！终于能活动筋骨了！我叫婆娑罗——别带我去打杂鱼，咱们直奔最凶的大家伙去！',
      avatar: 'https://pic.91qubaobao.com/i/VFm2uqlPG3lM.webp',
      forumHandle: '珍稀种猎手婆娑罗', forumActive: true, safetyTier: 'adult',
    }),
    Object.freeze({
      id: 'XB2-BLADE-ADENINE-001', name: '式', en: 'Adenine', gender: '女',
      rarity: 'SR·稀有异刃', element: '风', weapon: '格斗爪', role: '回复',
      power: 'T3 战场王牌级·中阶', weight: 52, accent: '#6ee7b7',
      identity: '风属性稀有异刃 · 古文献学者', faction: '玩家同调异刃',
      coreCrystal: '胸口风属性绿光核心水晶',
      appearance: '由飘动古书页与风脉构筑披风的青发知性御姐，佩戴圆框眼镜与复古学者装',
      persona: '痴迷古代遗迹、失落文献与世界真相的温柔书虫，遇到知识盲区会兴奋得停不下来。',
      voice: '条理清晰、温文尔雅，一旦聊到古代书卷语速会明显加快。',
      greeting: '初次见面，我叫式。你的旅途一定藏着不少未载入典籍的秘密吧？请务必让我同行记录。',
      avatar: 'https://pic.91qubaobao.com/i/U8OLVeZNTSgD.webp',
      forumHandle: '失落文献考据', forumActive: true, safetyTier: 'adult',
    }),
    Object.freeze({
      id: 'XB2-BLADE-AGATE-001', name: '玛瑙', en: 'Agate', gender: '女',
      rarity: 'SR·稀有异刃', element: '地', weapon: '巨斧', role: '攻击',
      power: 'T3 战场王牌级·高阶', weight: 55, accent: '#f59e0b',
      identity: '地属性稀有异刃 · 宝石鉴定狂热者', faction: '玩家同调异刃',
      coreCrystal: '胸口琥珀色地属性核心水晶',
      appearance: '橙红双马尾、佩戴矿石晶簇护肩的飒爽少女，背负晶岩巨斧',
      persona: '酷爱各种矿石宝石、性格直率爱吐槽，极其害怕虫子，对朋友外冷内热非常护短。',
      voice: '干脆利落带点小暴躁，聊到稀有矿脉眼睛发光，见虫瞬间破功尖叫。',
      greeting: '我叫玛瑙！先说好，路上看到稀有矿石不准拦着我挖——至于虫子，离我十步远！',
      avatar: 'https://pic.91qubaobao.com/i/FJMnSWdOnzVb.webp',
      forumHandle: '矿脉鉴赏家玛瑙', forumActive: true, safetyTier: 'adult',
    }),
    Object.freeze({
      id: 'XB2-BLADE-AZAMI-001', name: '蓟', en: 'Azami', gender: '女',
      rarity: 'SR·稀有异刃', element: '暗', weapon: '以太加农炮', role: '攻击',
      power: 'T3 战场王牌级·高阶', weight: 46, accent: '#a855f7',
      identity: '暗属性稀有异刃 · 执着人偶少女', faction: '玩家同调异刃',
      coreCrystal: '胸口暗紫色球形核心水晶',
      appearance: '暗紫发色与陶瓷人偶关节感四肢，身着哥特风深色蕾丝礼裙，眼神幽深专注',
      persona: '对御刃者怀有极强独占欲与偏执爱意，连御刃者去哪里、见了谁都想全盘掌握，但本质是害怕被遗弃。',
      voice: '轻柔缓慢、语调甜腻却藏着令人脊背发凉的认真（“无论你去哪，我都会一直看着你哦”）。',
      greeting: '终于见到你了，我的御刃者……我是蓟。从今往后，你的视线只能留给我一个人，好吗？',
      avatar: 'https://pic.91qubaobao.com/i/97WU0Rykrj86.webp',
      forumHandle: '盯着你看的蓟', forumActive: true, safetyTier: 'adult',
    }),
    Object.freeze({
      id: 'XB2-BLADE-VALE-001', name: '鸣', en: 'Vale', gender: '女',
      rarity: 'SR·稀有异刃', element: '暗', weapon: '巨枪', role: '攻击',
      power: 'T3 战场王牌级·高阶', weight: 44, accent: '#9333ea',
      identity: '暗属性稀有异刃 · 魅惑织梦者', faction: '玩家同调异刃',
      coreCrystal: '胸口紫黑暗属性核心水晶',
      appearance: '紫黑长卷发配暗夜羽饰与精致蕾丝战裙的高挑御姐，气质神秘妩媚',
      persona: '表面高傲冷艳爱捉弄人，私下其实很擅长精细织布与照顾弱小，刀子嘴豆腐心。',
      voice: '慵懒优雅、带一点居高临下的戏谑，被夸赞手艺时会罕见别过脸。',
      greeting: '叫我鸣就好。敢唤醒暗夜之刃的胆量我认可了——不过，别指望我会乖乖听话哦。',
      avatar: 'https://pic.91qubaobao.com/i/AEta0fY5XGYq.webp',
      forumHandle: '夜织丝线', forumActive: true, safetyTier: 'adult',
    }),
    Object.freeze({
      id: 'XB2-BLADE-PERUN-001', name: '红莲', en: 'Perun', gender: '女',
      rarity: 'SR·稀有异刃', element: '冰', weapon: '巨枪', role: '攻击',
      power: 'T3 战场王牌级·高阶', weight: 54, accent: '#38bdf8',
      identity: '冰属性稀有异刃 · 义侠女骑士', faction: '玩家同调异刃',
      coreCrystal: '胸口冰蓝菱形核心水晶',
      appearance: '银白束发与冰晶蓝骑士礼甲，身姿挺拔凛然的成年女性骑士',
      persona: '极度看重侠义与正义感，热衷惩恶扬善、保护弱小，容不得卑鄙偷袭和贪婪行径。',
      voice: '堂堂正正、庄重干脆，遇到不义之事立刻拔枪相助。',
      greeting: '在下红莲，冰之长枪只为公义而挥。御刃者，愿与你同行扫除世间不平！',
      avatar: 'https://pic.91qubaobao.com/i/P5aP2oQeicMa.webp',
      forumHandle: '冰枪义侠红莲', forumActive: true, safetyTier: 'adult',
    }),
    Object.freeze({
      id: 'XB2-BLADE-DAHLIA-001', name: '月', en: 'Dahlia', gender: '女',
      rarity: 'SR·稀有异刃', element: '冰', weapon: '比特球', role: '回复',
      power: 'T3 战场王牌级·中阶', weight: 40, accent: '#67e8f9',
      identity: '冰属性稀有异刃 · 优雅雪兔御姐', faction: '玩家同调异刃',
      coreCrystal: '胸口浅蓝雪花状核心水晶',
      appearance: '拥有蓬松雪白兔耳与华美冰晶绒毛装束的丰满温和御姐',
      persona: '温柔大气、通透体贴，坚信真正的美源于内心善意而非外貌，擅长安抚同伴焦虑。',
      voice: '语调轻柔婉转带温暖笑意，像知心大姐姐一样慢条斯理开解他人。',
      greeting: '初次见面，我是月。路途漫长辛苦了，有烦恼的话随时可以跟我说说看哦。',
      avatar: 'https://pic.91qubaobao.com/i/B43BnujxmGYr.webp',
      forumHandle: '雪兔茶话会', forumActive: true, safetyTier: 'adult',
    }),
    Object.freeze({
      id: 'XB2-BLADE-NEWT-001', name: '纽兹', en: 'Newt', gender: '女',
      rarity: 'SR·稀有异刃', element: '火', weapon: '异刃刀', role: '防御',
      power: 'T3 战场王牌级·高阶', weight: 46, accent: '#ef4444',
      identity: '火属性稀有异刃 · 铁血重装军宅', faction: '玩家同调异刃',
      coreCrystal: '胸口炽红火属性核心水晶',
      appearance: '红色利落短发配单眼眼罩与两对悬浮巨型装甲机械臂的高挑飒爽御姐',
      persona: '狂热的军事与兵器爱好者，擅长前线防御与战术分析，一看到新型泰坦战舰就两眼放光。',
      voice: '军人式爽朗干练，谈起武器口径与装甲厚度滔滔不绝。',
      greeting: '纽兹报到！防御阵线交给我和这双装甲臂就好——顺便一提，你对军用战舰有研究吗？',
      avatar: 'https://pic.91qubaobao.com/i/NfLVwn1KlJtQ.webp',
      forumHandle: '重装兵工评论员', forumActive: true, safetyTier: 'adult',
    }),
    Object.freeze({
      id: 'XB2-BLADE-NIM-001', name: '宇迦', en: 'Nim', gender: '女',
      rarity: 'SR·稀有异刃', element: '地', weapon: '格斗爪', role: '回复',
      power: 'T3 战场王牌级·中阶', weight: 54, accent: '#fb923c',
      identity: '地属性稀有异刃 · 灵狐自然使者', faction: '玩家同调异刃',
      coreCrystal: '胸口赤金地属性核心水晶',
      appearance: '赤红双马尾、狐耳与蓬松尾饰，身边常跟着两只小狐灵的元气少女',
      persona: '亲近自然、能听懂部分魔物与小动物的语言，活泼热情、讨厌过度破坏生态的行为。',
      voice: '明快轻快、爱用拟声词，和同伴聊天时总关心路边小生物。',
      greeting: '嘿嘿，你就是新御刃者吗？我是宇迦！森林和云海里的声音我都能听懂一点点哦！',
      avatar: 'https://pic.91qubaobao.com/i/RDGKdBFZFqp8.webp',
      forumHandle: '狐灵语翻译官', forumActive: true, safetyTier: 'adult',
    }),
    Object.freeze({
      id: 'XB2-BLADE-KASANDRA-001', name: '重音', en: 'Kasandra', gender: '女',
      rarity: 'SR·稀有异刃', element: '暗', weapon: '盾锤', role: '防御',
      power: 'T3 战场王牌级·中阶', weight: 52, accent: '#818cf8',
      identity: '暗属性稀有异刃 · 自认倒霉的暖心少女', faction: '玩家同调异刃',
      coreCrystal: '胸口暗紫面具纹核心水晶',
      appearance: '黑紫双马尾、系着暗色蝴蝶结与传统面具盾锤的可爱少女，头顶偶尔冒出搞笑鬼火',
      persona: '总觉得自己会带来厄运却拼命努力帮大家干活，反而常触发阴差阳错的奇迹好运。',
      voice: '诚恳礼貌略带慌张，随后又元气满满给自己打气。',
      greeting: '那、那个，我是重音！我好像有点容易招来倒霉事，但我一定会拼尽全力保护你的！',
      avatar: 'https://pic.91qubaobao.com/i/E4mdh4P5Cxw5.webp',
      forumHandle: '今天也没摔跤的重音', forumActive: true, safetyTier: 'adult',
    }),
    Object.freeze({
      id: 'XB2-BLADE-KORA-001', name: '结', en: 'Kora', gender: '女',
      rarity: 'SR·稀有异刃', element: '雷', weapon: '格斗爪', role: '回复',
      power: 'T3 战场王牌级·初阶', weight: 58, accent: '#facc15',
      identity: '雷属性稀有异刃 · 爱八卦的元气美少女', faction: '玩家同调异刃',
      coreCrystal: '胸口明黄雷属性核心水晶',
      appearance: '金粉渐变双马尾与潮流亮黄饰品，活力四射的时尚少女',
      persona: '极度爱聊八卦、爱漂亮、自认女孩魅力第一名，话匣子一开就关不上，其实非常热心肠。',
      voice: '语速超快、表情丰富，最爱追问恋爱绯闻和流行穿搭。',
      greeting: '呀吼！我叫结！以后不光战斗，队伍里的恋爱八卦和时尚顾问也全包在我身上吧！',
      avatar: 'https://pic.91qubaobao.com/i/9DiyoRN2VCvi.webp',
      forumHandle: '阿尔斯特八卦女王', forumActive: true, safetyTier: 'adult',
    }),
    Object.freeze({
      id: 'XB2-BLADE-FINCH-001', name: '伊吹', en: 'Finch', gender: '女',
      rarity: 'SR·稀有异刃', element: '风', weapon: '盾锤', role: '防御',
      power: 'T3 战场王牌级·初阶', weight: 58, accent: '#4ade80',
      identity: '风属性稀有异刃 · 健忘羽翼鸟人少女', faction: '玩家同调异刃',
      coreCrystal: '胸口嫩绿风属性核心水晶',
      appearance: '身着多彩羽翼披风、头顶俏皮呆毛的灵巧鸟系少女',
      persona: '性格天真乐天但记性极差，经常刚说完上一句就忘记自己要干嘛，却总能在关键时刻挡在同伴身前。',
      voice: '轻快跳脱、常在句尾反问“诶，刚才说到哪儿来着？”。',
      greeting: '你好呀！我叫……呃，伊吹！对，伊吹！虽然记性不太好，但挨打抗伤我超厉害的！',
      avatar: 'https://pic.91qubaobao.com/i/QJ3WRM30exuQ.webp',
      forumHandle: '忘了叫啥的飞鸟', forumActive: true, safetyTier: 'adult',
    }),
    Object.freeze({
      id: 'XB2-BLADE-FLOREN-001', name: '萤', en: 'Floren', gender: '男',
      rarity: 'SR·稀有异刃', element: '地', weapon: '比特球', role: '回复',
      power: 'T3 战场王牌级·初阶', weight: 56, accent: '#86efac',
      identity: '地属性稀有异刃 · 爱花美少年', faction: '玩家同调异刃',
      coreCrystal: '胸口嫩绿花苞状核心水晶',
      appearance: '外表秀丽俏皮、戴着花瓣礼帽与柔和花饰的中性美少年',
      persona: '酷爱植物与花草，深谙用可爱外表撒娇向路人套取情报和补给的诀窍，性格机灵调皮。',
      voice: '软糯俏皮带点小机灵，偶尔会笑嘻嘻强调“我可是男孩子哦”。',
      greeting: '你好呀，御刃者！我是萤——一路上要是遇到漂亮的花草和好心人，交给我来打交道准没错！',
      avatar: 'https://pic.91qubaobao.com/i/7K3cKRCAbLkC.webp',
      forumHandle: '花语小信使', forumActive: true, safetyTier: 'adult',
    }),
    Object.freeze({
      id: 'XB2-BLADE-DAGAS-001', name: '时叶', en: 'Dagas', gender: '男',
      rarity: 'SR·稀有异刃', element: '火', weapon: '巨斧', role: '攻击',
      power: 'T3 战场王牌级·高阶', weight: 48, accent: '#f97316',
      identity: '火属性稀有异刃 · 自封王者', faction: '玩家同调异刃',
      coreCrystal: '胸口烈焰金红核心水晶',
      appearance: '赤红长发配华丽王袍披风与金色冠饰的傲岸男青年',
      persona: '坚信自己前世是一国之王，习惯使唤御刃者端茶倒水，虽然臭屁自大但在大是大非上极有担当。',
      voice: '威严浮夸的王者腔（“本王”“尔等”），被揭穿没领地时会立刻转移话题。',
      greeting: '抬起头吧，能够唤醒本王时叶，乃尔今生最大的荣幸。好了，先去替本王寻找像样的王座！',
      avatar: 'https://pic.91qubaobao.com/i/E0l21MZh2tJE.webp',
      forumHandle: '真王时叶驾到', forumActive: true, safetyTier: 'adult',
    }),
    Object.freeze({
      id: 'XB2-BLADE-PERCEVAL-001', name: '宫比罗', en: 'Perceval', gender: '男',
      rarity: 'SR·稀有异刃', element: '暗', weapon: '异刃刀', role: '防御',
      power: 'T3 战场王牌级·高阶', weight: 52, accent: '#6366f1',
      identity: '暗属性稀有异刃 · 暗影义士武士', faction: '玩家同调异刃',
      coreCrystal: '胸口暗靛色核心水晶',
      appearance: '面容冷峻、身着黑青武士甲胄与暗影羽织的高大沉稳剑客',
      persona: '沉默寡言、重信守诺，习惯在暗处斩除暴徒保护平民，对弱小和孩子有着出乎意料的柔和。',
      voice: '低沉克制、用词古雅简短，极少废话。',
      greeting: '吾名宫比罗。暗影之刃只为守护应护之人而出鞘。若你心怀正道，吾便为你斩开前路。',
      avatar: 'https://pic.91qubaobao.com/i/rDFDlw0X9KwI.webp',
      forumHandle: '无名夜行刀', forumActive: false, safetyTier: 'adult',
    }),
    Object.freeze({
      id: 'XB2-BLADE-GODFREY-001', name: '雄黄', en: 'Godfrey', gender: '男',
      rarity: 'SR·稀有异刃', element: '冰', weapon: '盾锤', role: '防御',
      power: 'T3 战场王牌级·中阶', weight: 60, accent: '#38bdf8',
      identity: '冰属性稀有异刃 · 热血正义豪杰', faction: '玩家同调异刃',
      coreCrystal: '胸口冰蓝核心水晶',
      appearance: '烈焰般冲天金发与厚重冰焰护甲的魁梧热血青年',
      persona: '正义感爆棚到近乎一根筋，把任何小事都当成拯救世界的使命，嗓门大但心地无比纯良。',
      voice: '慷慨激昂、满嘴“正义的烈火”，永远第一个冲在队伍最前面。',
      greeting: '正义的灵魂正在燃烧！我乃雄黄！御刃者，让我们用滚烫的信念击碎世间一切邪恶吧！',
      avatar: 'https://pic.91qubaobao.com/i/ieRD9eGiTc5y.webp',
      forumHandle: '正义之焰雄黄', forumActive: true, safetyTier: 'adult',
    }),
    Object.freeze({
      id: 'XB2-BLADE-GORG-001', name: '八重切', en: 'Gorg', gender: '男',
      rarity: 'SR·稀有异刃', element: '水', weapon: '巨斧', role: '攻击',
      power: 'T3 战场王牌级·中阶', weight: 58, accent: '#0ea5e9',
      identity: '水属性稀有异刃 · 甜点大师硬汉', faction: '玩家同调异刃',
      coreCrystal: '胸口海蓝水属性核心水晶',
      appearance: '身材魁梧健硕、外貌威严沉稳的成年水系巨斧武者',
      persona: '长着一张硬汉脸，最大梦想却是做出让所有人绽放笑容的顶级甜点，反差萌十足且极度体贴。',
      voice: '低沉温和、认真考究，谈起奶油打发和水果酸甜度比谈战斗还投入。',
      greeting: '我叫八重切。战斗和守卫交给我便是……对了，你平时喜欢偏甜还是微苦的点心？',
      avatar: 'https://pic.91qubaobao.com/i/VOw66vLalh19.webp',
      forumHandle: '巨斧甜点铺', forumActive: true, safetyTier: 'adult',
    }),
    Object.freeze({
      id: 'XB2-BLADE-BOREAS-001', name: '韦驮天', en: 'Boreas', gender: '男',
      rarity: 'SR·稀有异刃', element: '风', weapon: '比特球', role: '回复',
      power: 'T3 战场王牌级·中阶', weight: 60, accent: '#2dd4bf',
      identity: '风属性稀有异刃 · 圆滚滚大胃王（非人兽形）', faction: '玩家同调异刃',
      coreCrystal: '胸口浅绿风属性核心水晶',
      appearance: '圆润敦实、戴着草帽背包的巨型吉祥物般非人风系异刃，跑起来快如疾风',
      persona: '开朗豪爽的超级吃货，能一边风驰电掣一边塞满整仓零食，极有经商和搬运天赋。',
      voice: '洪亮欢快、三句话不离美食与仓库存粮。',
      greeting: '哈哈哈！我是韦驮天！走得快、吃得多、奶得稳——对了，咱们船上厨房在哪边？',
      avatar: 'https://pic.91qubaobao.com/i/OSeFWZ5qccpB.webp',
      forumHandle: '云海吃货速递', forumActive: true, safetyTier: 'nonhuman',
    }),
    Object.freeze({
      id: 'XB2-BLADE-ELECTRA-001', name: '雷鼓', en: 'Electra', gender: '女',
      rarity: 'SR·稀有异刃', element: '雷', weapon: '盾锤', role: '防御',
      power: 'T3 战场王牌级·初阶', weight: 56, accent: '#fde047',
      identity: '雷属性稀有异刃 · 雷电小鬼（未成年外观）', faction: '玩家同调异刃',
      coreCrystal: '胸口金黄雷属性核心水晶',
      appearance: '娇小可爱的幼童外观少女，头顶一对雷神小角、身背迷你雷鼓圈',
      persona: '天真努力的小孩子性格，苦恼于自己总控制不住静电电到大家，渴望早日学会稳稳帮上忙。',
      voice: '软萌元气、一紧张就结巴道歉（“哇啊又漏电了！对不起！”）。',
      greeting: '呜哇、终于出来啦！我叫雷鼓！我、我会努力控制好电流不电到大家的！',
      avatar: 'https://pic.91qubaobao.com/i/rwXU0IRZUghT.webp',
      forumHandle: '', forumActive: false, safetyTier: 'minor',
    }),
    Object.freeze({
      id: 'XB2-BLADE-URSULA-001', name: '七冰', en: 'Ursula', gender: '女',
      rarity: 'SR·稀有异刃', element: '冰', weapon: '格斗爪', role: '回复',
      power: 'T3 战场王牌级·初阶', weight: 54, accent: '#7dd3fc',
      identity: '冰属性稀有异刃 · 冰熊歌姬少女（未成年外观）', faction: '玩家同调异刃',
      coreCrystal: '胸口冰蓝核心水晶',
      appearance: '白蓝双辫的年幼害羞少女，总坐在温顺的巨大白熊伙伴“白熊先生”肩头',
      persona: '胆小怕生却心地温柔，为了克服害羞梦想用歌声带给大家笑容，非常依赖白熊伙伴与御刃者鼓励。',
      voice: '轻声细语、礼貌怯生生，唱起歌来格外清澈动人。',
      greeting: '你、你好……我是七冰，旁边这是白熊先生。虽然我还很怕生，但请让我为你唱歌加油……',
      avatar: 'https://pic.91qubaobao.com/i/q2MYitzjd9R2.webp',
      forumHandle: '', forumActive: false, safetyTier: 'minor',
    }),
  ]);

  const RARE_BLADE_BY_ID = Object.freeze(Object.fromEntries(RARE_BLADE_POOL.map(b => [b.id, b])));

  const COMMON_BLADE_PREFIXES = ['苍风', '赤岩', '碧流', '紫雷', '白霜', '曜光', '幽影', '银刃', '青穹', '赤岚'];
  const COMMON_BLADE_SUFFIXES = ['卫士', '斥候', '术师', '猎手', '轻骑', '守望', '行者', '游侠'];
  const COMMON_WEAPONS = ['巨斧', '巨枪', '以太加农炮', '格斗爪', '盾锤', '异刃刀', '比特球', '双环'];
  const COMMON_ELEMENTS = ['火', '水', '风', '雷', '地', '冰', '光', '暗'];

  // =========================================================================
  // 2. BUILT-IN 24 XENOBLADE Q-STYLE STICKERS (Transparent WebP + SVG Fallback)
  // =========================================================================
  const BUILTIN_STICKERS = Object.freeze([
    { tag: '开心', cat: '情绪', bg: '#064e3b', fg: '#34d399', face: 'happy', sub: '心情大好', url: 'https://pic.91qubaobao.com/i/toXl6GWTIbSV.webp' },
    { tag: '傲娇', cat: '情绪', bg: '#4c1d95', fg: '#f472b6', face: 'tsun', sub: '哼、才不是', url: 'https://pic.91qubaobao.com/i/3MHGHDJdliA2.webp' },
    { tag: '脸红', cat: '情绪', bg: '#701a3c', fg: '#fda4af', face: 'blush', sub: '别看这边', url: 'https://pic.91qubaobao.com/i/ykfiHt2klzCa.webp' },
    { tag: '震惊', cat: '情绪', bg: '#1e3a5f', fg: '#38bdf8', face: 'shock', sub: '什么情况?!', url: 'https://pic.91qubaobao.com/i/zd1ABgaWo2K0.webp' },
    { tag: '无语', cat: '情绪', bg: '#1f2937', fg: '#94a3b8', face: 'deadpan', sub: '……行吧', url: 'https://pic.91qubaobao.com/i/HpOYJfe6Z19z.webp' },
    { tag: '生气', cat: '情绪', bg: '#7f1d1d', fg: '#fb7185', face: 'angry', sub: '气鼓鼓', url: 'https://pic.91qubaobao.com/i/NmoARl7GADAw.webp' },
    { tag: '哭哭', cat: '情绪', bg: '#1e3a8a', fg: '#93c5fd', face: 'cry', sub: '委屈巴巴', url: 'https://pic.91qubaobao.com/i/Ov2YyELc6NYU.webp' },
    { tag: '点赞', cat: '情绪', bg: '#14532d', fg: '#4ade80', face: 'thumb', sub: '干得漂亮', url: 'https://pic.91qubaobao.com/i/G4Qa3j4gk8Hq.webp' },
    { tag: '贴贴', cat: '情绪', bg: '#831843', fg: '#f9a8d4', face: 'hug', sub: '蹭蹭贴贴', url: 'https://pic.91qubaobao.com/i/QR3OFr5bx3tQ.webp' },
    { tag: '吃饭', cat: '情绪', bg: '#7c2d12', fg: '#fdba74', face: 'eat', sub: '开饭啦', url: 'https://pic.91qubaobao.com/i/z30vt4moQ3ov.webp' },
    { tag: '困了', cat: '情绪', bg: '#1e1b4b', fg: '#a5b4fc', face: 'sleep', sub: '先睡一步', url: 'https://pic.91qubaobao.com/i/MgV6QVGNwyGL.webp' },
    { tag: '警觉', cat: '情绪', bg: '#713f12', fg: '#fde047', face: 'alert', sub: '有情况!', url: 'https://pic.91qubaobao.com/i/F8sLeKkxAbYY.webp' },
    { tag: '偷笑', cat: '情绪', bg: '#3b0764', fg: '#d8b4fe', face: 'smug', sub: '计划通', url: 'https://pic.91qubaobao.com/i/3b58EAr42If4.webp' },
    { tag: '加油', cat: '情绪', bg: '#0f766e', fg: '#5eead4', face: 'cheer', sub: '冲呀!', url: 'https://pic.91qubaobao.com/i/2GUwPr7U3cL3.webp' },
    { tag: '疑问', cat: '情绪', bg: '#164e63', fg: '#67e8f9', face: 'ask', sub: '啥意思?', url: 'https://pic.91qubaobao.com/i/oS0JA5WH96Ni.webp' },
    { tag: '溜了', cat: '情绪', bg: '#334155', fg: '#cbd5e1', face: 'run', sub: '先撤为敬', url: 'https://pic.91qubaobao.com/i/3FB6T4cBdH4n.webp' },
    { tag: '莫纳德预警', cat: '异度梗', bg: '#1d4ed8', fg: '#93c5fd', face: 'monado', sub: '未来视发动!', url: 'https://pic.91qubaobao.com/i/qB72Z3Xvlrsk.webp' },
    { tag: '核心闪光', cat: '异度梗', bg: '#065f46', fg: '#6ee7b7', face: 'core', sub: '以太满载', url: 'https://pic.91qubaobao.com/i/DIYVoeuOXB45.webp' },
    { tag: '诺彭欢呼', cat: '异度梗', bg: '#78350f', fg: '#fcd34d', face: 'nopon', sub: '莫~大成功!', url: 'https://pic.91qubaobao.com/i/lF8fw5UZaAYu.webp' },
    { tag: '焰的料理', cat: '异度梗', bg: '#9a3412', fg: '#fb923c', face: 'cook', sub: '趁热吃哦', url: 'https://pic.91qubaobao.com/i/HqVfBr0fhcPy.webp' },
    { tag: '猫耳炸毛', cat: '异度梗', bg: '#854d0e', fg: '#fde047', face: 'cat', sub: '别碰耳朵!', url: 'https://pic.91qubaobao.com/i/1c1A5tkguu1H.webp' },
    { tag: '抽卡出金', cat: '异度梗', bg: '#713f12', fg: '#fbbf24', face: 'gold', sub: '稀有同调!!', url: 'https://pic.91qubaobao.com/i/irrrE3dsagmp.webp' },
    { tag: '海风摸鱼', cat: '异度梗', bg: '#0c4a6e', fg: '#38bdf8', face: 'chill', sub: '云海吹风', url: 'https://pic.91qubaobao.com/i/E06IlhAib4Zd.webp' },
    { tag: '全员集结', cat: '异度梗', bg: '#312e81', fg: '#c4b5fd', face: 'party', sub: '连锁攻击!', url: 'https://pic.91qubaobao.com/i/wX3tyi17bB2k.webp' },
  ]);

  // =========================================================================
  // 3. FORUM CONFIGS BY WORK + BACKGROUND-GATED CHARACTER FORUM HANDLES
  // =========================================================================
  const FORUM_WORK_CONFIG = Object.freeze({
    xb2: {
      title: '云海情报网 · 阿尔斯特见闻坛',
      boards: ['全部', '各地见闻', '打捞与佣兵', '核心水晶传闻', '酒馆闲聊'],
      starterPosts: [
        {
          id: 'seed-xb2-1', board: '各地见闻', region: '古拉·托里格镇',
          author: '云海货船大副', title: '古拉上层最近暴躁的巨兽往大道挪了，新手打捞员别乱钻草丛',
          body: '今天一早从托里格镇东门出来差点撞上八十级大猩猩逛街，吓得商队整车蔬果翻沟里了。最近要去旧工厂或者去阿伐利缇亚换货的伙计，贴着山壁走最稳当。',
          time: '刚发布', likes: 18,
          comments: [
            { author: '普通诺彭商贩', roleId: '', text: '莫！那只大家伙前天还把本诺彭的烤鱼摊震塌了莫！' },
          ],
        },
        {
          id: 'seed-xb2-2', board: '核心水晶传闻', region: '阿伐利缇亚商会',
          author: '老牌打捞员阿杰', title: '【科普】听说同调核心水晶时配增幅器真的会影响属性？',
          body: '昨天在甲板酒馆听行家聊，用正义增幅器容易出光暗异刃，勇气偏向火水，普通水晶也能叠保底。不过真正罕见的传说级异刃，还得看史诗水晶和御刃者的运气。',
          time: '12分钟前', likes: 34,
          comments: [
            { author: '托里格铁匠铺学徒', roleId: '', text: '难怪我一口气开了五颗普通水晶全是大众脸斧头兵……早知道攒增幅器了！' },
          ],
        },
      ],
    },
    xb1: {
      title: '巨神界通讯版 · 殖民地见闻',
      boards: ['全部', '各地见闻', '殖民地生活', '探索情报', '诺彭商路'],
      starterPosts: [
        {
          id: 'seed-xb1-1', board: '殖民地生活', region: '9号殖民地',
          author: '商业区武器铺伙计', title: '最近9号殖民地以太灯柱检修，夜里去湖畔公园当心脚下',
          body: '研究区刚送来一批新以太结晶，今晚港湾边风大，巡逻防卫队加了一班岗。另外听说广场面包房新出炉了甜味酥饼，手慢无！',
          time: '刚发布', likes: 15,
          comments: [],
        },
      ],
    },
    xb3: {
      title: '都市暗网 · 艾欧尼翁见闻板',
      boards: ['全部', '各地见闻', '殖民地风声', '诺彭商队', '营地闲聊'],
      starterPosts: [
        {
          id: 'seed-xb3-1', board: '诺彭商队', region: '亚艾提亚地区',
          author: '行商诺彭波波', title: '科维斯和安格努斯交界处最近雾气反常，商队改走高地营地了莫',
          body: '有路过的自由小队记得来休息点换热汤和以太缸，听说附近还出现过奇怪的蓝光石块，不像是寻常铁巨神残骸莫。',
          time: '刚发布', likes: 21,
          comments: [],
        },
      ],
    },
    xbx: {
      title: 'BLADE 内部网 · 米拉星球见闻板',
      boards: ['全部', 'NLA生活区', '边境勘探', '机偶整备', '异星见闻'],
      starterPosts: [
        {
          id: 'seed-xbx-1', board: '边境勘探', region: '原初荒野·NLA外围',
          author: '开拓者分队_07', title: '原初荒野北侧数据探针已补设，电磁暴时段请慎用机偶低空巡航',
          body: '刚回商业区交完勘测报告，顺便提醒新入队的 BLADE 成员：荒野湖心那几头大家伙平时不主动惹人，别手欠开炮试枪！',
          time: '刚发布', likes: 27,
          comments: [],
        },
      ],
    },
    torna: {
      title: '伊拉行会公告板 · 五百年前云海见闻',
      boards: ['全部', '各地见闻', '佣兵与王都', '莫尔·阿尔丹军闻', '酒馆闲聊'],
      starterPosts: [
        {
          id: 'seed-torna-1', board: '各地见闻', region: '拉斯拉姆地区',
          author: '过路游吟诗人', title: '阿莱塔乡间近来风和日丽，王都奥雷斯正在筹备新一轮补给商队',
          body: '听说莫尔·阿尔丹的军舰也停靠在近海补给，佣兵公会最近悬赏清剿荒原凶兽，报酬相当厚道。',
          time: '刚发布', likes: 14,
          comments: [],
        },
      ],
    },
    fc: {
      title: '巨神肩重建日志 · 各地见闻',
      boards: ['全部', '各地见闻', '复兴建设', '测绘队员日常', '诺彭见闻'],
      starterPosts: [
        {
          id: 'seed-fc-1', board: '复兴建设', region: '格兰德尔聚落',
          author: '复兴队后勤员', title: '巨神肩西侧的奇异雾兽最近频频靠近遗迹，巡逻组请结伴行动',
          body: '测绘队的诺彭工匠刚修好了南边索桥，去旧皇都方向侦察比昨天顺畅多了。',
          time: '刚发布', likes: 12,
          comments: [],
        },
      ],
    },
    fr: {
      title: '自由营地电台 · 中央地区见闻',
      boards: ['全部', '各地见闻', '解放者前哨', '遗迹探索', '营火杂谈'],
      starterPosts: [
        {
          id: 'seed-fr-1', board: '解放者前哨', region: '9号殖民地营地',
          author: '前哨斥候', title: '9号殖民地营地今晚架起大锅炖肉，顺带征集高地以太裂隙目击情报',
          body: '最近各处碎裂地形附近总能捡到旧时代遗物和稀奇矿石，回营地可以找工坊换补给。',
          time: '刚发布', likes: 19,
          comments: [],
        },
      ],
    },
  });

  // Character forum handles & lore-accurate permission map (who realistically uses the forum!)
  const CHARACTER_FORUM_PERSONAS = Object.freeze({
    'XB2-CHAR-PYRA-001': { handle: '灶火厨娘焰', allowed: true, style: '温和礼貌、爱分享食谱和关心旅途安全' },
    'XB2-CHAR-MYTHRA-001': { handle: '才不看帖的某位', allowed: true, style: '嘴硬吐槽、偶尔点评战斗常识（C01-C03沉睡时自动禁止）' },
    'XB2-CHAR-NIA-001': { handle: '不吃苦瓜的古拉人', allowed: true, style: '直爽犀利吐槽、爱接话打趣' },
    'XB2-CHAR-REX-001': { handle: '打捞员守则第5条', allowed: true, style: '热血乐观、爱回打捞与旅行帖' },
    'XB2-CHAR-TORA-001': { handle: '天才诺彭技师', allowed: true, style: '诺彭口癖“莫”、沉迷人造异刃技术讨论' },
    'XB2-CHAR-ZEKE-001': { handle: '极光闪电大英雄', allowed: true, style: '中二豪爽吹牛、常在下一楼被潘多莉亚拆台' },
    'XB2-CHAR-PANDORIA-001': { handle: '专业吐槽善后员', allowed: true, style: '犀利接梗、专拆自家搭档台' },
    'XB2-CHAR-MORAG-001': { handle: '帝国监察官_M', allowed: true, style: '极简严谨、只评军情与秩序问题' },
    'XB2-CHAR-BRIGHID-001': { handle: '蓝焰茶室', allowed: true, style: '优雅从容、偶尔补一句犀利点评' },
    'XB2-CHAR-PNEUMA-001': { handle: '翠绿星光', allowed: true, style: '澄澈直率、温和简洁' },
    'XB1-CHAR-SHULK-001': { handle: '9号区机械研究员', allowed: true, style: '认真考据装备与生态细节' },
    'XB1-CHAR-FIORA-001': { handle: '热饭值班员菲奥伦', allowed: true, style: '明朗直率、叮嘱按时吃饭' },
    'XB1-CHAR-REYN-001': { handle: '莱茵时间到', allowed: true, style: '大嗓门热血捧场' },
    'XB1-CHAR-SHARLA-001': { handle: '6号战地医护', allowed: true, style: '干脆叮嘱别乱逞强带好药' },
    'XB1-CHAR-MELIA-001': { handle: '星夜观测者', allowed: true, style: '文雅端正、偶尔冒出冷幽默' },
    'XB1-CHAR-DUNBAN-001': { handle: '剑客丹邦', allowed: true, style: '沉稳点拨、几句切中要害' },
    'XB3-CHAR-MIO-001': { handle: '白笛日记', allowed: true, style: '温和实在、关注天气与营地同伴' },
    'XB3-CHAR-EUNIE-001': { handle: '四叶草医疗兵', allowed: true, style: '嘴快直球吐槽、反问句多' },
    'XB3-CHAR-SENA-001': { handle: '饭团与大锤', allowed: true, style: '元气热情、爱晒锻炼和饭团' },
    'XB3-CHAR-NOAH-001': { handle: '送行笛声', allowed: true, style: '诚恳温和、关心大家现状' },
    'XB3-CHAR-TAION-001': { handle: '红茶战术笔记', allowed: true, style: '严谨分析路线和补给策略' },
    'XB3-CHAR-LANZ-001': { handle: '前排硬汉兰兹', allowed: true, style: '豪爽嘴硬、爱和优妮互怼' },
    'XB3-CHAR-RIKU-001': { handle: '普通诺彭', allowed: true, style: '淡定老练的一句话吐槽莫' },
    'XB3-CHAR-NIA-001': { handle: '匿名古拉老前辈', allowed: true, style: '卸下架子的爽朗点评（未登场前屏蔽）' },
    'XBX-CHAR-ELMA-001': { handle: 'BLADE_01', allowed: true, style: '冷静简短的行动提示' },
    'XBX-CHAR-LIN-001': { handle: '机偶食谱日记', allowed: true, style: '热聊机偶改装和今天做什么菜' },
    'XBX-CHAR-IRINA-001': { handle: '探路者伊琳娜', allowed: true, style: '先给结论、偶尔冷幽默' },
    'TORNA-CHAR-LORA-001': { handle: '佣兵团劳拉', allowed: true, style: '温暖务实、交流旅途补给经验' },
    'TORNA-CHAR-HAZE-001': { handle: '净水小调', allowed: true, style: '温和礼貌劝架提醒安全' },
    'TORNA-CHAR-MYTHRA-001': { handle: '最强天之圣杯', allowed: true, style: '张扬傲气、顺手吹嘘自己厨艺' },
    'TORNA-CHAR-BRIGHID-001': { handle: '帝国之宝茶记', allowed: true, style: '贵族优雅点评、顺带损光两句' },
    'FC-CHAR-TYREA-001': { handle: '哨位短刃', allowed: true, style: '带刺提醒别乱闯危险区' },
    'FR-CHAR-A-001': { handle: '记录者_A', allowed: true, style: '冷静精准、一句冷幽默收尾' },
    'FR-CHAR-GLIMMER-001': { handle: '红发弦琴手', allowed: true, style: '呛人直爽、聊到音乐变柔和' },
    'FR-CHAR-NAEL-001': { handle: '琴键余音', allowed: true, style: '轻柔简洁（被阿尔法附身期严禁发评）' },
    'FR-CHAR-MATTHEW-001': { handle: '豆子拳头马修', allowed: true, style: '直爽冲动、三句不离打一架和吃饭' },
  });

  // Explicitly blocked from casual forum surfing based on canon lore (sealed/hostile-god/beast/non-literate)
  const FORUM_BLOCKED_CHARACTER_IDS = new Set([
    'XB2-CHAR-MALOS-001', 'XB2-CHAR-AMALTHUS-001', 'XB2-CHAR-AZURDA-001', 'TORNA-CHAR-AZURDA-001',
    'XB1-CHAR-ZANZA-001', 'XB1-CHAR-EGIL-001', 'XB3-CHAR-Z-001', 'FR-CHAR-ALPHA-001',
    'XB2-CHAR-DOLMES-001', 'XB2-CHAR-SEVER-001', 'XB2-CHAR-PERDIDO-001', 'XB2-CHAR-CRESSIDUS-001',
    'XB2-BLADE-ELECTRA-001', 'XB2-BLADE-URSULA-001',
  ]);

  const WORK_PALETTES = Object.freeze({
    xb1: ['#1d4ed8', '#ef4444'],
    xb2: ['#059669', '#f59e0b'],
    xb3: ['#dc2626', '#2563eb'],
    xbx: ['#0284c7', '#facc15'],
    torna: ['#b45309', '#fbbf24'],
    fc: ['#4f46e5', '#38bdf8'],
    fr: ['#ea580c', '#10b981'],
  });

  const PHONE_WALLPAPER_PRESETS = Object.freeze([
    Object.freeze({ id: 'default', label: '黑曜石以太（默认）', short: '默认曜石', url: '' }),
    Object.freeze({ id: 'hud_backdrop', label: '核心纹理 · 曜石暗纹', short: '曜石暗纹', url: 'https://pic.91qubaobao.com/i/LjNJzMRL9KCW.webp' }),
    Object.freeze({ id: 'xb2', label: 'XB2 · 云海与世界树', short: 'XB2 云海', url: 'https://pic.91qubaobao.com/i/W1YiTa4f0bUM.webp' }),
    Object.freeze({ id: 'xb1', label: 'XB1 · 巨神与机神', short: 'XB1 双神', url: 'https://pic.91qubaobao.com/i/8j9GFprn59mi.webp' }),
    Object.freeze({ id: 'xb3', label: 'XB3 · 艾欧尼翁战火', short: 'XB3 战火', url: 'https://pic.91qubaobao.com/i/V6f6L7Edx7i2.webp' }),
    Object.freeze({ id: 'xbx', label: 'XBX · 异星米拉秘境', short: 'XBX 米拉', url: 'https://pic.91qubaobao.com/i/yWyHottOdp2h.webp' }),
    Object.freeze({ id: 'torna', label: 'Torna · 黄金国余晖', short: '黄金国', url: 'https://pic.91qubaobao.com/i/rIxElBxxo8mi.webp' }),
    Object.freeze({ id: 'fc', label: 'FC · 巨神肩黎明', short: '相连未来', url: 'https://pic.91qubaobao.com/i/8zN8RDUJCAw2.webp' }),
    Object.freeze({ id: 'fr', label: 'FR · 崭新未来', short: '崭新未来', url: 'https://pic.91qubaobao.com/i/Uir9v61efgiA.webp' }),
  ]);

  const PHONE_WALLPAPER_PRESET_MAP = Object.freeze(
    PHONE_WALLPAPER_PRESETS.reduce((acc, item) => {
      acc[item.id] = item;
      return acc;
    }, {}),
  );

  const PHONE_HOME_APPS = Object.freeze([
    Object.freeze({ id: 'messages', label: '消息', sub: '私聊·群聊', accent: 'is-app-msg' }),
    Object.freeze({ id: 'contacts', label: '通讯录', sub: '熟人·档案', accent: 'is-app-contact' }),
    Object.freeze({ id: 'forum', label: '见闻坛', sub: '社区·动态', accent: 'is-app-forum' }),
    Object.freeze({ id: 'bounties', label: '委托', sub: '商会·悬赏', accent: 'is-app-bounty' }),
    Object.freeze({ id: 'gacha', label: '同调', sub: '核心共鸣', accent: 'is-app-gacha' }),
    Object.freeze({ id: 'wallpaper', label: '壁纸', sub: '个性装扮', accent: 'is-app-wall' }),
    Object.freeze({ id: 'settings', label: '连接', sub: '外观·同步', accent: 'is-app-set' }),
  ]);

  // =========================================================================
  // 3B. 7-WORK BOUNTY POOLS & STARTER COMPANION MOMENTS
  // =========================================================================
  const BOUNTY_WORK_CONFIG = Object.freeze({
    xb1: {
      boardTitle: '巨神界 · 9号殖民地复兴委托板',
      issuer: '9号殖民地防卫与复兴委员会',
      pools: [
        {
          id: 'bty_xb1_c9_defense',
          title: '9号殖民地防卫壁修补采购',
          issuer: '商业区后勤主任',
          location: '9号殖民地·商业区',
          rank: 'C级·日常',
          summary: '急需收集高纯度以太矿块与机神兵残片，巩固东侧防卫壁抵御夜间袭击。',
          stages: ['阶段一：前往9号殖民地郊外矿点采集或向防卫队确认缺口', '阶段二：清理游荡魔物并回收3块以太矿石', '阶段三：送回商业区后勤处验收结算'],
          rewardGold: 420,
          rewardItems: [{ name: '纯净以太结晶块', qty: 2, quality: '稀有', type: '素材', desc: '用于9号殖民地防卫与装备强化的高纯度以太矿晶。' }],
        },
        {
          id: 'bty_xb1_tephra_rescue',
          title: '灰烬洞窟失联斥候搜救',
          issuer: '防卫队巡逻班',
          location: '灰烬洞窟·西侧',
          rank: 'B级·救援',
          summary: '一名年轻防卫队员在侦察蜘蛛巢穴附近失联，请求迅速定位并安全带回。',
          stages: ['阶段一：向防卫队问清最后联络坐标并进入灰烬洞窟', '阶段二：避开或击退巢穴魔物找到受伤斥候', '阶段三：护送斥候返回殖民地医务室'],
          rewardGold: 680,
          rewardItems: [{ name: '防卫队应急治疗药', qty: 2, quality: '稀有', type: '消耗品', desc: '9号殖民地配发的战地恢复药剂。' }],
        },
        {
          id: 'bty_xb1_bionis_leg',
          title: '巨神脚难民商队护送',
          issuer: '拉格埃尔桥旅团',
          location: '巨神脚·拉格埃尔桥',
          rank: 'B级·护卫',
          summary: '从6号殖民地撤离的补给商队需穿越巨神脚平原，途中频遭狂暴牛兽袭扰。',
          stages: ['阶段一：在拉格埃尔桥营地与商队领队汇合', '阶段二：清扫沿途埋伏魔物并排查以太雷暴风险', '阶段三：护送物资抵达9号殖民地南门'],
          rewardGold: 850,
          rewardItems: [{ name: '诺彭特制活力干粮', qty: 3, quality: '优良', type: '消耗品', desc: '长途行军必备的高热量压缩干粮。' }],
        },
        {
          id: 'bty_xb1_ether_lamp',
          title: '港湾以太灯柱夜间巡检',
          issuer: '9号殖民地研究区',
          location: '9号殖民地·研究区',
          rank: 'C级·稳态',
          summary: '协助调试港湾与居住区的以太灯柱阵列，排查近期偶发的能量回流异常。',
          stages: ['阶段一：从研究区领取校准工具并检测3座以太灯柱', '阶段二：排除回路中的以太泥怪干扰', '阶段三：提交检修报告并领取技术津贴'],
          rewardGold: 360,
          rewardItems: [{ name: '精密以太调校器', qty: 1, quality: '稀有', type: '道具', desc: '武器开发室出品的便携电路校准具。' }],
        },
        {
          id: 'bty_xb1_colony6_seed',
          title: '6号殖民地复兴建材先遣运送',
          issuer: '复兴先锋团',
          location: '巨神脚·通往6号殖民地通道',
          rank: 'A级·复兴',
          summary: '为6号殖民地早期重建运送耐震合金架与农作种子，沿路或有强敌拦截。',
          stages: ['阶段一：点验复兴建材货箱并规划行进路线', '阶段二：突破路障清除沿途机械残兵或凶暴巨兽', '阶段三：交付复兴先锋团并回传签收凭证'],
          rewardGold: 1100,
          rewardItems: [{ name: '巨神界高强度合金片', qty: 2, quality: '史诗', type: '素材', desc: '可用于防具锻造与殖民地复兴的珍贵金属。' }],
        },
      ],
    },
    xb2: {
      boardTitle: '阿尔斯特 · 诺彭商会打捞与佣兵团委托',
      issuer: '阿伐利缇亚诺彭商会 / 加尔德佣兵团',
      pools: [
        {
          id: 'bty_xb2_cloud_salvage',
          title: '古拉云海沉船打捞急单',
          issuer: '阿伐利缇亚诺彭商会',
          location: '古拉·托里格镇云海打捞点',
          rank: 'B级·打捞',
          summary: '商船在云海低潮期坠落一件密封宝箱，需熟练打捞员下潜回收并防备浮出魔物。',
          stages: ['阶段一：在打捞点确认云海潮位并准备气瓶装备', '阶段二：潜入云海回收沉船宝箱并击退引来的海兽', '阶段三：带回商会柜台交验货单'],
          rewardGold: 760,
          rewardItems: [{ name: '黄金气瓶', qty: 2, quality: '稀有', type: '道具', desc: '诺彭商会高阶打捞装备，大幅提高宝箱打捞成色。' }],
        },
        {
          id: 'bty_xb2_torigoth_escort',
          title: '托里格镇诺彭药材商队护卫',
          issuer: '莫莫诺彭商行',
          location: '古拉·上层右半身大道',
          rank: 'C级·护送',
          summary: '最近八十级巨兽频频逼近主干道，小商队需雇佣可靠御刃者与异刃护送药材进镇。',
          stages: ['阶段一：与商队负责人碰头核对货车清单', '阶段二：沿途避开暴躁巨兽巡逻带并驱逐狼群', '阶段三：安全送达托里格镇东门药铺'],
          rewardGold: 520,
          rewardItems: [{ name: '蜜糖云海泡芙', qty: 1, quality: '史诗', type: '消耗品', desc: '诺彭商会犒劳护卫队长的特制点心。' }],
        },
        {
          id: 'bty_xb2_uraya_ore',
          title: '英维迪亚萤光矿脉应急采集',
          issuer: '弗雷斯贝鲁格佣兵团',
          location: '英维迪亚·腹部矿层',
          rank: 'B级·采集',
          summary: '佣兵团铁匠铺急需夜光矿晶修补防具，需深入幽暗洞穴采集并带回样本。',
          stages: ['阶段一：接领矿袋与采集坐标前往英维迪亚洞窟', '阶段二：突破守矿魔物封锁并采足高纯度矿晶', '阶段三：送回佣兵团后勤处核销结算'],
          rewardGold: 820,
          rewardItems: [{ name: '月光结晶晶片', qty: 1, quality: '稀有', type: '晶片', desc: '可装填在异刃武器上的精良核心晶片。' }],
        },
        {
          id: 'bty_xb2_smuggle_check',
          title: '斯佩比亚港口异常货柜稽查',
          issuer: '帝国港务巡查局',
          location: '斯佩比亚·阿尔巴·马格港口',
          rank: 'A级·调查',
          summary: '港口近期疑似混入来历不明的非法以太结晶箱，需协助调查幕后走私渠道。',
          stages: ['阶段一：潜入或持证排查港口可疑货栈记录', '阶段二：拦截走私接头人并查扣违禁晶箱', '阶段三：向港务委托人提交证据清单'],
          rewardGold: 1180,
          rewardItems: [{ name: '以太共振晶片', qty: 1, quality: '史诗', type: '晶片', desc: '高纯度以太锻造晶片，帝国工坊珍藏货品。' }],
        },
        {
          id: 'bty_xb2_nopon_cook',
          title: '巨神兽菜谱试吃与食材搜集',
          issuer: '波波诺彭美食协会',
          location: '古拉·旅店广场',
          rank: 'C级·日常',
          summary: '诺彭名厨准备研发新品Cloud Sea烤鱼拼盘，征集新鲜香料与鲜鱼食材。',
          stages: ['阶段一：与诺彭大厨确认今日试做菜单', '阶段二：搜集3份云海香草与新鲜海鱼', '阶段三：交回食材参与品鉴并领赏'],
          rewardGold: 390,
          rewardItems: [{ name: '熔岩香料烤鱼', qty: 2, quality: '稀有', type: '消耗品', desc: '咸香浓郁的招牌料理，很受同伴欢迎。' }],
        },
      ],
    },
    xb3: {
      boardTitle: '艾欧尼翁 · 殖民地物资支援悬赏',
      issuer: '都市互助联络处 / 诺彭行商队',
      pools: [
        {
          id: 'bty_xb3_col4_supply',
          title: '4号殖民地伤员医疗物资驰援',
          issuer: '医疗班补给组',
          location: '亚艾提亚·4号殖民地周边',
          rank: 'B级·支援',
          summary: '自由解放后的4号殖民地医药物资吃紧，急需护送一批急救绷带与净水剂前往营地。',
          stages: ['阶段一：从诺彭商队接收医疗补给箱', '阶段二：绕开执政官侦察眼线并驱退沿途野兽', '阶段三：将物资完好送至4号殖民地医务帐篷'],
          rewardGold: 780,
          rewardItems: [{ name: '殖民地紧急救生包', qty: 2, quality: '稀有', type: '消耗品', desc: '配备全套止血与以太恢复药剂的战地包。' }],
        },
        {
          id: 'bty_xb3_ferronis_core',
          title: '废弃铁巨神核心拆解回收',
          issuer: '都市工兵团',
          location: '艾尔格斯草原废墟',
          rank: 'A级·勘拆',
          summary: '一具停止运转的铁巨神尚留有完整以太炉组件，需排查敌军残党后拆解回收。',
          stages: ['阶段一：侦察废墟周边敌情与能量泄漏点', '阶段二：清除盘踞机械魔物并安全切断核心电路', '阶段三：把以太炉元件运回指定中继站'],
          rewardGold: 1150,
          rewardItems: [{ name: '高纯度浓缩以太缸', qty: 2, quality: '史诗', type: '素材', desc: '都市及解放殖民地最抢手的能源核心。' }],
        },
        {
          id: 'bty_xb3_scout_rescue',
          title: '迷途自由小队斥候搜救',
          issuer: '莫妮卡互助网络',
          location: '潘特拉斯峡谷雾区',
          rank: 'B级·救援',
          summary: '一支外出测绘的年轻小队在浓雾区发来断断续续求援信号，需前往接应。',
          stages: ['阶段一：锁定求援信标最后位置并入雾搜索', '阶段二：击退围堵斥候的魔物群并包扎伤员', '阶段三：护送全员回到安全休息点'],
          rewardGold: 740,
          rewardItems: [{ name: '星露花茶', qty: 2, quality: '稀有', type: '消耗品', desc: '休息点夜谈时最受欢迎的温热饮品。' }],
        },
        {
          id: 'bty_xb3_nopon_caravan',
          title: '诺彭商队食材与零件换货护卫',
          issuer: '行商诺彭波波',
          location: '弗尼斯地区高地营地',
          rank: 'C级·护卫',
          summary: '诺彭商队沿高地运送锅具与粮草，一路碎石陡峭且常有窃食魔物出没。',
          stages: ['阶段一：和高地营地的诺彭商队碰头出发', '阶段二：在休息点警戒并赶跑偷吃食材的魔物', '阶段三：顺利完成两座殖民地的物资交接'],
          rewardGold: 460,
          rewardItems: [{ name: '玛娜娜特制营养餐', qty: 2, quality: '稀有', type: '消耗品', desc: '能瞬间拉满小队士气的香喷喷野炊餐。' }],
        },
        {
          id: 'bty_xb3_husk_sendoff',
          title: '战区散落遗骸送行与名牌回收',
          issuer: '殖民地联合追悼会',
          location: '嘉登西亚·外海孤岛',
          rank: 'B级·纪念',
          summary: '请求护送送行者前往近期无主战场，为倒下士兵吹奏送行笛音并带回铭牌归档。',
          stages: ['阶段一：抵达标注战区确认周边环境安全', '阶段二：驱离亵渎战场的腐食兽群并完成送行仪式', '阶段三：将身份铭牌交还联合联络处'],
          rewardGold: 690,
          rewardItems: [{ name: '安魂以太香晶', qty: 1, quality: '稀有', type: '道具', desc: '寄托追思的柔和发光矿晶。' }],
        },
      ],
    },
    xbx: {
      boardTitle: '新洛杉矶 · BLADE 边境勘探委托',
      issuer: 'NLA BLADE 任务控制中心',
      pools: [
        {
          id: 'bty_xbx_probe_net',
          title: '原初荒野北侧数据探针架设',
          issuer: '开拓者分队（Pathfinder）',
          location: '原初荒野·FN点位',
          rank: 'B级·勘探',
          summary: '扩大 FrontierNav 探测覆盖，需清除点位附近原生巨兽并稳定启动数据探针。',
          stages: ['阶段一：前往原初荒野指定 FN 山脊点位', '阶段二：清理盘踞高台的原生凶兽并校准脉冲塔', '阶段三：回传探测网络绿灯信号给 NLA 总部'],
          rewardGold: 880,
          rewardItems: [{ name: 'G级研究型数据探针', qty: 1, quality: '稀有', type: '道具', desc: '可大幅提升荒野资源收益的 FrontierNav 模块。' }],
        },
        {
          id: 'bty_xbx_whale_pod',
          title: '白鲸号散落生命舱组件回收',
          issuer: '回收者分队（Reclaimer）',
          location: '夜光森·浅滩残骸带',
          rank: 'A级·关键',
          summary: '卫星捕捉到一枚白鲸号坠落货舱信号，疑有未受损的维护资料与补给箱。',
          stages: ['阶段一：沿夜光森荧光河道追踪求救黑匣子', '阶段二：警戒外星侦察体并成功打开应急货舱', '阶段三：护送核心存储组件返回 NLA 机库'],
          rewardGold: 1350,
          rewardItems: [{ name: '白鲸号紧急备件包', qty: 2, quality: '史诗', type: '素材', desc: '机偶与义体维修不可或缺的地球原装精密零件。' }],
        },
        {
          id: 'bty_xbx_skell_fuel',
          title: '忘却溪谷机偶燃料应急补给',
          issuer: '整备士机库班',
          location: '忘却溪谷·中继站',
          rank: 'B级·后勤',
          summary: '前线巡逻小队的机偶能量告急，需护送高能米拉镍矿与燃料罐赶赴中继站。',
          stages: ['阶段一：装载密封燃料罐并检查防电磁爆涂装', '阶段二：穿越忘却溪谷沙暴区躲避或击退袭扰者', '阶段三：交付前线整备士并确认机偶充能恢复'],
          rewardGold: 790,
          rewardItems: [{ name: '米拉高纯能源块', qty: 2, quality: '稀有', type: '消耗品', desc: '专供机偶或高耗能装备使用的便携电池。' }],
        },
        {
          id: 'bty_xbx_xeno_sample',
          title: '米拉原生植物与矿样联合采集',
          issuer: 'NLA 生态研究院',
          location: '原初荒野·东侧溪流',
          rank: 'C级·科考',
          summary: '研究异星毒素中和剂需要3份发光孢子样本，过程需尽量避免破坏当地生态。',
          stages: ['阶段一：携带恒温采集箱前往原初荒野湿地区', '阶段二：采足荧光植物与水源样本并避开巨兽领地', '阶段三：送回 NLA 商业区研究所签收'],
          rewardGold: 480,
          rewardItems: [{ name: 'BLADE 标准抗毒血清', qty: 2, quality: '优良', type: '消耗品', desc: '有效应对米拉未知生物毒素的实用药剂。' }],
        },
        {
          id: 'bty_xbx_nopon_trade',
          title: 'NLA 商街诺彭行脚商护卫',
          issuer: '玛·诺恩飞船商友会',
          location: 'NLA 外围·东门检查站',
          rank: 'C级·日常',
          summary: '几名诺彭商人把比萨货车开出了安全区外拍照兜风，急需 BLADE 队员把他们护送回来。',
          stages: ['阶段一：在 NLA 东门外找到抛锚的诺彭商车', '阶段二：赶走围观试探的原生小兽并修好拖车钩', '阶段三：把连车带诺彭安全带回 NLA 商业街'],
          rewardGold: 430,
          rewardItems: [{ name: 'NLA 豪华烤肉比萨', qty: 1, quality: '稀有', type: '消耗品', desc: '全队士气大涨的米拉风味热比萨。' }],
        },
      ],
    },
    torna: {
      boardTitle: '伊拉王国 · 王都救援与佣兵悬赏',
      issuer: '王都奥雷斯救援会 / 伊拉佣兵行会',
      pools: [
        {
          id: 'bty_torna_village_aid',
          title: '拉斯拉姆边境村落受灾救援',
          issuer: '王都奥雷斯民防厅',
          location: '拉斯拉姆地区·农庄废墟',
          rank: 'B级·救援',
          summary: '近期荒野凶兽受异常以太刺激频频袭村，急需佣兵前去疏散村民并抢救粮仓。',
          stages: ['阶段一：快马赶往拉斯拉姆边境农庄确认受困人数', '阶段二：击退闯入村口的凶兽并组织村民撤离', '阶段三：将受损清点表与伤员护送至安全据点'],
          rewardGold: 750,
          rewardItems: [{ name: '伊拉王都救急草药箱', qty: 2, quality: '稀有', type: '消耗品', desc: '五百年前伊拉王国医官配制的精良外伤药箱。' }],
        },
        {
          id: 'bty_torna_ardain_supply',
          title: '莫尔·阿尔丹驻军补给线护送',
          issuer: '帝国近卫军后勤官',
          location: '阿莱塔地区·沿海驿道',
          rank: 'B级·护送',
          summary: '帝国军与伊拉王国联合防线急需转运锻造材料与寒冬被服，途中严防劫匪伏击。',
          stages: ['阶段一：在阿莱塔港码头清点补给马车', '阶段二：识别并击破驿道峡口埋伏的佣兵叛党', '阶段三：顺利交付王都联合驻军营地'],
          rewardGold: 890,
          rewardItems: [{ name: '帝国制炼钢核心碎片', qty: 2, quality: '稀有', type: '素材', desc: '莫尔·阿尔丹兵工坊炼制的优良金属材料。' }],
        },
        {
          id: 'bty_torna_archive_save',
          title: '古伊拉修道院手抄文献抢救',
          issuer: '奥雷斯学者院',
          location: '伊拉巨神兽·上层山谷',
          rank: 'A级·抢救',
          summary: '山谷坍塌威胁着一座藏有古御刃者共鸣记录的修道院，需火速抢运典籍箱。',
          stages: ['阶段一：抵达山谷修道院外围评估塌方路径', '阶段二：清开瓦砾护送学者取出密封典籍箱', '阶段三：返回奥雷斯学者院交割验收'],
          rewardGold: 1080,
          rewardItems: [{ name: '古伊拉以太秘卷', qty: 1, quality: '史诗', type: '道具', desc: '记录御刃者与异刃协作秘诀的珍贵手卷。' }],
        },
        {
          id: 'bty_torna_camp_craft',
          title: '营地护符手工材料寻访',
          issuer: '伊拉佣兵旅伴',
          location: '阿莱塔地区·溪谷',
          rank: 'C级·日常',
          summary: '为了给大家编织能稳定情绪的随身护符，需要几株干燥芳香草与光洁河卵石。',
          stages: ['阶段一：沿阿莱塔溪畔搜寻指定香草与护符石', '阶段二：顺手驱离惊扰营地的夜间野兽', '阶段三：把材料交回营地伙伴手中'],
          rewardGold: 410,
          rewardItems: [{ name: '暖心编织护符', qty: 1, quality: '稀有', type: '道具', desc: '手感温润的手工护符，寄托着旅途平安的祝愿。' }],
        },
        {
          id: 'bty_torna_beast_hunt',
          title: '荒原暴走巨兽讨伐悬赏',
          issuer: '伊拉佣兵行会',
          location: '伊拉荒原·东侧断崖',
          rank: 'A级·讨伐',
          summary: '一头被黑雾激怒的巨型掠食兽盘踞商道已久，行会联合出资悬赏讨伐。',
          stages: ['阶段一：追踪巨兽脚印并摸清其攻击习性', '阶段二：正面迎战并与同伴打出连锁破防', '阶段三：带回战利品角片回行会领赏'],
          rewardGold: 1250,
          rewardItems: [{ name: '太古核心晶片', qty: 1, quality: '稀有', type: '晶片', desc: '古代名匠打磨的实战核心晶片。' }],
        },
      ],
    },
    fc: {
      boardTitle: '巨神肩 · 皇都复兴与测绘委托',
      issuer: '格兰德尔复兴指挥部 / 诺彭测绘团',
      pools: [
        {
          id: 'bty_fc_alcamoth_recon',
          title: '旧皇都阿卡莫托高空测绘',
          issuer: '海恩塔复兴先锋队',
          location: '巨神肩·旧皇都外围栈道',
          rank: 'B级·勘察',
          summary: '绘制旧皇都安全降落与物资通道图，需避开受雾气侵蚀狂暴化的守卫兽。',
          stages: ['阶段一：携带测绘仪登上巨神肩高台观景点', '阶段二：清除异常雾兽干扰完成三个坐标标定', '阶段三：送回格兰德尔指挥部更新地图'],
          rewardGold: 820,
          rewardItems: [{ name: '海恩塔精密星象仪', qty: 1, quality: '稀有', type: '道具', desc: '协助锁定旧皇都以太通道的古皇族仪器。' }],
        },
        {
          id: 'bty_fc_ponspector_help',
          title: '失散诺彭测绘员寻回与护送',
          issuer: '诺彭测绘队长',
          location: '巨神肩·遗迹森林',
          rank: 'C级·救援',
          summary: '一名贪吃浆果脱队的诺彭测绘员被困树冠平台，需护送其安全归队。',
          stages: ['阶段一：顺着森林里散落的甜果核寻找诺彭踪迹', '阶段二：帮被吓哭的小诺彭赶跑围堵的飞行魔物', '阶段三：将其带回格兰德尔营地签收'],
          rewardGold: 490,
          rewardItems: [{ name: '巨神肩特产蜂蜜饼', qty: 2, quality: '优良', type: '消耗品', desc: '诺彭测绘团人手一份的香甜点心。' }],
        },
        {
          id: 'bty_fc_water_fix',
          title: '格兰德尔聚落供水以太泵修复',
          issuer: '复兴工坊技师',
          location: '格兰德尔·蓄水池高台',
          rank: 'B级·基建',
          summary: '聚落老旧供水泵损坏，需从近旁遗迹拆取兼容阀门并清理水藻堵塞。',
          stages: ['阶段一：向工坊领取消融扳手与备用滤网', '阶段二：清扫水池边攻击性魔物并替换以太阀门', '阶段三：确认清水恢复供应后回营报喜'],
          rewardGold: 640,
          rewardItems: [{ name: '纯净以太结晶块', qty: 2, quality: '稀有', type: '素材', desc: '驱动皇都复兴设备的高稳态结晶。' }],
        },
        {
          id: 'bty_fc_fog_clear',
          title: '黑色雾气异常据点净化侦察',
          issuer: '海恩塔联合警戒组',
          location: '巨神肩·东侧裂谷',
          rank: 'A级·危机',
          summary: '裂谷深处监测到高浓度黑雾集聚，急需前去查明源头并驱散周边魔物。',
          stages: ['阶段一：装配防雾护符潜入东侧裂谷边缘', '阶段二：击溃雾兽首领并记录裂缝频谱读数', '阶段三：平安撤回格兰德尔交接检测结果'],
          rewardGold: 1120,
          rewardItems: [{ name: '以太抗性护符', qty: 1, quality: '史诗', type: '道具', desc: '可显著减缓异常以太侵蚀的精细护具。' }],
        },
        {
          id: 'bty_fc_relic_guard',
          title: '旧皇室纪念徽章礼盒护送',
          issuer: '皇室文化保存组',
          location: '巨神肩·北门遗迹',
          rank: 'C级·护送',
          summary: '寻回并护送象征皇都希望的海恩塔石刻残片，鼓舞聚落居民信心。',
          stages: ['阶段一：定位北门遗迹石龛中的封印箱', '阶段二：解除简易机关并防备偷袭魔物', '阶段三：带回聚落广场交予复兴代表'],
          rewardGold: 560,
          rewardItems: [{ name: '星夜安神花茶', qty: 2, quality: '稀有', type: '消耗品', desc: '皇族茶室同款配方，舒缓疲惫。' }],
        },
      ],
    },
    fr: {
      boardTitle: '中央地区 · 解放者前哨补给悬赏',
      issuer: '9号殖民地解放者指挥部',
      pools: [
        {
          id: 'bty_fr_camp_supply',
          title: '9号殖民地前哨战备粮草补给',
          issuer: '解放者后勤官',
          location: '中央地区·9号殖民地周边',
          rank: 'B级·补给',
          summary: '前哨收留了不少刚获救的民众与战士，急需补充肉类、净水与野炊燃料。',
          stages: ['阶段一：领取物资需求表前往富饶林地猎取食材', '阶段二：警惕巡逻机甲兵与区域魔物并凑齐配额', '阶段三：送回9号殖民地营地大锅厨房交账'],
          rewardGold: 740,
          rewardItems: [{ name: '营地炖肉大份餐盒', qty: 2, quality: '稀有', type: '消耗品', desc: '热气腾腾的解放者营地名菜，恢复体力极快。' }],
        },
        {
          id: 'bty_fr_rift_scan',
          title: '碎裂高地以太裂隙波动记录',
          issuer: '前哨工坊技术班',
          location: '奥罗拉高地·碎裂边缘',
          rank: 'A级·勘测',
          summary: '记录高地异常时空波动读数，并趁势回收一批稀有的旧时代遗物零件。',
          stages: ['阶段一：前往碎裂高地架设便携频谱仪', '阶段二：在波动高峰期挡住被吸引来的异化魔物', '阶段三：回收数据并送交前哨技术工坊'],
          rewardGold: 1160,
          rewardItems: [{ name: '星海合金晶片', qty: 1, quality: '史诗', type: '晶片', desc: '由遗迹精炼合金锻成的强力核心强化片。' }],
        },
        {
          id: 'bty_fr_survivor_save',
          title: '坠毁运输机幸存战士营救',
          issuer: '解放者游击小队',
          location: '黑山脉山麓峡谷',
          rank: 'B级·救援',
          summary: '侦测到一架迷失方向的运输载具发出紧急脉冲，需立刻前往山麓救出受困人员。',
          stages: ['阶段一：追踪山麓脉冲信标确定坠落点', '阶段二：清理守在残骸周围的敌人并开辟撤离路', '阶段三：把幸存战士带回9号殖民地营地'],
          rewardGold: 860,
          rewardItems: [{ name: '解放者战地急救包', qty: 2, quality: '稀有', type: '消耗品', desc: '针对重伤与体力透支配置的实用救护包。' }],
        },
        {
          id: 'bty_fr_forge_ore',
          title: '营地锻造工坊黑曜矿石采购',
          issuer: '前哨铁匠铺',
          location: '中央湖畔矿洞',
          rank: 'C级·采集',
          summary: '为了给全队制作更耐用的防具与义肢维护零件，急需优质矿石一批。',
          stages: ['阶段一：带好矿镐前往湖畔隐蔽矿脉', '阶段二：开采足额矿晶并避开水栖强敌', '阶段三：带回铁匠铺验货领赏'],
          rewardGold: 480,
          rewardItems: [{ name: '精炼黑曜锻钢', qty: 2, quality: '稀有', type: '素材', desc: '强化武器与防具的基础高级矿材。' }],
        },
        {
          id: 'bty_fr_nopon_cache',
          title: '埋藏的诺彭商会应急宝箱寻宝',
          issuer: '自由诺彭杂货铺',
          location: '中央地区·旧桥墩遗迹',
          rank: 'C级·探索',
          summary: '杂货铺老板提供了一张模糊的藏宝图，委托探索旧桥墩一带找回历史存货。',
          stages: ['阶段一：对照藏宝图标记抵达旧桥墩遗迹', '阶段二：解开石碑方位谜题并击退守宝魔物', '阶段三：开启宝箱后回营分红结算'],
          rewardGold: 620,
          rewardItems: [{ name: '诺彭金币纪念章', qty: 1, quality: '稀有', type: '道具', desc: '闪闪发亮的诺彭商会古董纪念币。' }],
        },
      ],
    },
  });

  const STARTER_AVATAR_FALLBACKS = Object.freeze({
    'XB1-CHAR-SHULK-001': 'https://pic.91qubaobao.com/i/ntmhAY7uZHL1.webp',
    'XB1-CHAR-FIORA-001': 'https://pic.91qubaobao.com/i/P80UmHZB993K.webp',
    'XB1-CHAR-DUNBAN-001': 'https://pic.91qubaobao.com/i/VcXkuOx3huUZ.webp',
    'XB2-CHAR-REX-001': 'https://pic.91qubaobao.com/i/s8YwgA84vXlS.webp',
    'XB2-CHAR-TORA-001': 'https://pic.91qubaobao.com/i/YdbxNbQbVAsF.webp',
    'XB2-CHAR-MORAG-001': 'https://pic.91qubaobao.com/i/jYP0rgcS8i5i.webp',
    'XB2-CHAR-ZEKE-001': 'https://pic.91qubaobao.com/i/lkOzKh0rSxyc.webp',
    'XB3-CHAR-NOAH-001': 'https://pic.91qubaobao.com/i/rH7tZzVGASoL.webp',
    'XB3-CHAR-TAION-001': 'https://pic.91qubaobao.com/i/U4uFgEWh7b8L.webp',
    'XB3-CHAR-RIKU-001': 'https://pic.91qubaobao.com/i/3R1e737WW0b2.webp',
    'XBX-CHAR-ELMA-001': 'https://pic.91qubaobao.com/i/shSpnyraJn6B.webp',
    'XBX-CHAR-LIN-001': 'https://pic.91qubaobao.com/i/Cn7Cf92E8QGx.webp',
    'TORNA-CHAR-LORA-001': 'https://pic.91qubaobao.com/i/XhG3vR9UkUZ7.webp',
    'TORNA-CHAR-ADDAM-001': 'https://pic.91qubaobao.com/i/DTxDInB1JSLV.webp',
    'FC-CHAR-KINO-001': 'https://pic.91qubaobao.com/i/TBx7vIG0oJg2.webp',
    'FC-CHAR-TYREA-001': 'https://pic.91qubaobao.com/i/u3us64XqfpOW.webp',
    'FR-CHAR-MATTHEW-001': 'https://pic.91qubaobao.com/i/6yNHrzrWjI34.webp',
    'FR-CHAR-NIKOL-001': 'https://pic.91qubaobao.com/i/nt9xmAXBVJri.webp',
  });

  const MOMENT_STARTER_BY_WORK = Object.freeze({
    xb2: [
      {
        id: 'mom-seed-xb2-1', roleId: 'XB2-CHAR-TORA-001', authorName: '托拉', workId: 'xb2',
        location: '托里格镇·托拉的工坊', time: '10分钟前',
        text: '刚给花调试完新一代以太出力回路莫！顺便把打捞工具袋也清点了一遍，随时可以出发干活莫！',
        photo: { place: '托拉的工坊', desc: '工作台上摆满发光零件与小诺彭扳手' },
        likers: ['花', '莱克斯'], likeCount: 6,
        comments: [{ id: 'mc-seed-xb2-1', author: '莱克斯', roleId: 'XB2-CHAR-REX-001', text: '不愧是托拉！回头也帮我看看钩爪的缆绳吧。' }],
      },
      {
        id: 'mom-seed-xb2-2', roleId: 'XB2-CHAR-MORAG-001', authorName: '梅勒芙', workId: 'xb2',
        location: '斯佩比亚帝都·巡防站', time: '1小时前',
        text: '今日港务巡查比预想顺利。难得在休息间隙喝到一盏好茶，晚些时候还要核对商会航线简报。',
        photo: null, likers: ['迦具土'], likeCount: 9, comments: [],
      },
    ],
    xb1: [
      {
        id: 'mom-seed-xb1-1', roleId: 'XB1-CHAR-SHULK-001', authorName: '修尔克', workId: 'xb1',
        location: '9号殖民地·武器开发室', time: '15分钟前',
        text: '今天又在研究区拆解了几块机神兵装甲的残片，金属导流结构比上次测得的还要精密一些。',
        photo: { place: '武器开发室', desc: '泛着蓝光的以太测绘仪与整齐的工具架' },
        likers: ['菲奥伦', '莱茵'], likeCount: 7,
        comments: [{ id: 'mc-seed-xb1-1', author: '丹邦', roleId: 'XB1-CHAR-DUNBAN-001', text: '别只顾着埋头看图纸，记得按时吃晚饭。' }],
      },
    ],
    xb3: [
      {
        id: 'mom-seed-xb3-1', roleId: 'XB3-CHAR-NOAH-001', authorName: '诺亚', workId: 'xb3',
        location: '亚艾提亚·野营地', time: '20分钟前',
        text: '趁着休整时间擦拭了一遍笛子。风向还算平静，希望今晚营地里的大家都能睡个好觉。',
        photo: { place: '高地野营地', desc: '篝火余烬旁静静放置的长笛与铁锅' },
        likers: ['弥央', '优妮'], likeCount: 8,
        comments: [{ id: 'mc-seed-xb3-1', author: '陆', roleId: 'XB3-CHAR-RIKU-001', text: '玛娜娜刚炖好一锅汤，趁热来盛莫。' }],
      },
    ],
    xbx: [
      {
        id: 'mom-seed-xbx-1', roleId: 'XBX-CHAR-ELMA-001', authorName: '艾尔玛', workId: 'xbx',
        location: 'NLA·BLADE指挥部', time: '18分钟前',
        text: '原初荒野北侧的探针数据刚传回，整体波动稳定。出外勤前记得核对自己的补给和机偶状态。',
        photo: null, likers: ['琳', '伊琳娜'], likeCount: 11,
        comments: [{ id: 'mc-seed-xbx-1', author: '琳', roleId: 'XBX-CHAR-LIN-001', text: '了解！我刚烤完新一批应急营养点心，待会儿带去汇报室！' }],
      },
    ],
    torna: [
      {
        id: 'mom-seed-torna-1', roleId: 'TORNA-CHAR-LORA-001', authorName: '劳拉', workId: 'torna',
        location: '拉斯拉姆·营火旁', time: '25分钟前',
        text: '趁天气晴好把大家的披风和手套缝补了一遍。只要大伙儿平安同行，再远的路也不觉得累。',
        photo: { place: '拉斯拉姆草原', desc: '阳光斜照在针线盒与温热药草茶上' },
        likers: ['阿德尔', '霞'], likeCount: 9, comments: [],
      },
    ],
    fc: [
      {
        id: 'mom-seed-fc-1', roleId: 'FC-CHAR-KINO-001', authorName: '奇诺', workId: 'fc',
        location: '巨神肩·格兰德尔', time: '12分钟前',
        text: '今天帮复兴队搬运了三大筐工具莫！宁宁说晚饭有加餐，本勇者干劲满满莫！',
        photo: null, likers: ['泰蕾娅'], likeCount: 6, comments: [],
      },
    ],
    fr: [
      {
        id: 'mom-seed-fr-1', roleId: 'FR-CHAR-MATTHEW-001', authorName: '马修', workId: 'fr',
        location: '9号殖民地营地', time: '8分钟前',
        text: '今天锻炼完拳法肚子饿得咕咕叫，幸好营地大锅的炖豆子正好出锅，香透了！',
        photo: { place: '解放者营地', desc: '冒着热气的铁锅炖菜与并排摆放的拳套' },
        likers: ['尼科尔', 'A'], likeCount: 10,
        comments: [{ id: 'mc-seed-fr-1', author: '尼科尔', roleId: 'FR-CHAR-NIKOL-001', text: '修好我的小背包零件后我也马上去吃！' }],
      },
    ],
  });

  // =========================================================================
  // 4. SCOPED TERMINAL CSS (Dark Obsidian + Feixun Crisp Light + Media Cards)
  // =========================================================================
  const PHONE_CSS = `
#${OVERLAY_ID}{position:fixed;top:0;left:0;right:0;bottom:0;width:100%;height:100%;margin:0;transform:none;z-index:2147482900;display:flex;align-items:center;justify-content:flex-end;padding:16px 18px;background:rgba(4,7,14,.56);font-family:system-ui,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;color:#e6eef8;box-sizing:border-box;overflow:hidden;--xp-bg:#1e2026;--xp-shell-bg:linear-gradient(180deg,#0f1624 0%,#0b101b 100%);--xp-head-bg:linear-gradient(90deg,rgba(16,185,129,.14),rgba(56,189,248,.1));--xp-head-solid:#16181d;--xp-card-bg:rgba(17,24,39,.78);--xp-card-border:rgba(148,163,184,.18);--xp-text:#f1f5f9;--xp-sub:#94a3b8;--xp-input-bg:#0a0f1c;--xp-input-border:rgba(148,163,184,.28);--xp-btn-bg:rgba(15,23,42,.82);--xp-btn-text:#e2e8f0;--xp-bubble-in:#2d3748;--xp-bubble-in-bd:rgba(74,85,104,.55);--xp-bubble-in-tx:#e2e8f0;--xp-bubble-out:#2c5282;--xp-bubble-out-bd:#2a4365;--xp-bubble-out-tx:#ebf8ff;--xp-divider-bg:rgba(128,138,152,.18);--xp-quote-tx:rgba(255,255,255,.55);--xp-quote-ln:rgba(255,255,255,.28);--xp-nav-bg:rgba(9,14,24,.96);--xp-composer-bg:rgba(11,16,28,.96)}
#${OVERLAY_ID}[data-theme="light"]{--xp-bg:#f5f6fa;--xp-shell-bg:#f5f6fa;--xp-head-bg:#ffffff;--xp-head-solid:#ffffff;--xp-card-bg:#ffffff;--xp-card-border:rgba(200,206,218,.8);--xp-text:#2d3748;--xp-sub:#64748b;--xp-input-bg:#f7f8fb;--xp-input-border:rgba(186,196,212,.85);--xp-btn-bg:#ffffff;--xp-btn-text:#2d3748;--xp-bubble-in:#ffffff;--xp-bubble-in-bd:rgba(220,224,232,.95);--xp-bubble-in-tx:#2d3748;--xp-bubble-out:#e6f2ff;--xp-bubble-out-bd:#bae3ff;--xp-bubble-out-tx:#2b6cb0;--xp-divider-bg:rgba(100,116,139,.13);--xp-quote-tx:rgba(30,41,59,.55);--xp-quote-ln:rgba(49,130,206,.45);--xp-nav-bg:#ffffff;--xp-composer-bg:#ffffff;color:#2d3748}
#${OVERLAY_ID}[hidden]{display:none!important}
#${OVERLAY_ID} *, #${OVERLAY_ID} *::before, #${OVERLAY_ID} *::after{box-sizing:border-box}
#${OVERLAY_ID} .xbw-p-shell{width:min(440px,calc(100% - 4px));max-width:100%;height:min(820px,calc(100% - 4px));max-height:100%;display:flex;flex-direction:column;background:var(--xp-shell-bg);border:1px solid rgba(52,211,153,.32);border-radius:24px;box-shadow:0 24px 64px rgba(0,0,0,.68),0 0 0 1px rgba(255,255,255,.06) inset;overflow:hidden;overflow-x:hidden;position:relative;color:var(--xp-text);margin:0}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-shell{border-color:rgba(186,196,212,.9);box-shadow:0 18px 48px rgba(15,23,42,.22)}
#${OVERLAY_ID} .xbw-p-shell.is-poke-shake{animation:xbwPokeShake .4s ease-in-out}
@keyframes xbwPokeShake{0%,100%{transform:translateX(0)}15%,45%,75%{transform:translateX(-5px)}30%,60%,90%{transform:translateX(5px)}}
#${OVERLAY_ID} .xbw-p-statusbar{flex:none;width:100%;min-width:0;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:calc(10px + env(safe-area-inset-top,0px)) 12px 8px;background:var(--xp-head-bg);border-bottom:1px solid var(--xp-card-border)}
#${OVERLAY_ID} .xbw-p-sb-left{flex:1;display:flex;align-items:center;gap:8px;min-width:0;overflow:hidden}
#${OVERLAY_ID} .xbw-p-core-dot{width:10px;height:10px;border-radius:3px;transform:rotate(45deg);background:linear-gradient(135deg,#34d399,#38bdf8);box-shadow:0 0 10px rgba(52,211,153,.8);flex:none}
#${OVERLAY_ID} .xbw-p-title-wrap{flex:1;min-width:0;overflow:hidden}
#${OVERLAY_ID} .xbw-p-title{font-size:13px;font-weight:700;color:var(--xp-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${OVERLAY_ID} .xbw-p-sub{font-size:11px;color:var(--xp-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${OVERLAY_ID} .xbw-p-sb-actions{display:flex;align-items:center;gap:5px;flex:none;flex-shrink:0}
#${OVERLAY_ID} .xbw-p-inline-row{display:flex;align-items:center;gap:6px;min-width:0}
#${OVERLAY_ID} .xbw-p-inline-row input,#${OVERLAY_ID} .xbw-p-inline-row select{flex:1;min-width:0}
#${OVERLAY_ID} .xbw-p-inline-row button{flex:none;white-space:nowrap}
#${OVERLAY_ID} .xbw-p-icon-btn{min-width:32px;min-height:32px;padding:0 9px;border-radius:10px;border:1px solid var(--xp-input-border);background:var(--xp-btn-bg);color:var(--xp-btn-text);font-size:12px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px;line-height:1;white-space:nowrap;flex-shrink:0}
#${OVERLAY_ID}.is-floating-compare{background:transparent!important;pointer-events:none;align-items:flex-end;justify-content:flex-end;padding:16px 18px}
#${OVERLAY_ID}.is-floating-compare .xbw-p-shell{pointer-events:auto;width:min(410px,calc(100vw - 24px));height:min(760px,calc(100vh - 32px));box-shadow:0 18px 50px rgba(0,0,0,.55),0 0 0 1px rgba(52,211,153,.38)}
#${OVERLAY_ID} .xbw-p-gen-lock-banner{flex:none;padding:6px 12px;background:rgba(245,158,11,.18);border-bottom:1px solid rgba(251,191,36,.42);color:#fde68a;font-size:11.5px;font-weight:700;display:flex;align-items:center;justify-content:space-between;gap:8px;line-height:1.35}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-gen-lock-banner{background:rgba(245,158,11,.16);color:#92400e;border-bottom-color:rgba(217,119,6,.35)}
#${OVERLAY_ID} .xbw-p-icon-btn.is-compact-act{min-width:0;min-height:30px;padding:0 10px;border-radius:9px;font-size:12px}
#${OVERLAY_ID} .xbw-p-icon-btn.is-accent{border-color:rgba(52,211,153,.5);background:rgba(16,185,129,.2);color:#a7f3d0}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-icon-btn.is-accent{background:#3182ce;border-color:#2b6cb0;color:#ffffff}
#${OVERLAY_ID} .xbw-p-icon-btn.is-gold{border-color:rgba(251,191,36,.5);background:rgba(245,158,11,.18);color:#fde68a}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-icon-btn.is-gold{color:#92400e;background:rgba(245,158,11,.18)}
#${OVERLAY_ID} .xbw-p-icon-btn.is-danger{border-color:rgba(248,113,113,.45);background:rgba(220,38,38,.18);color:#fecaca}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-icon-btn.is-danger{color:#b91c1c;background:rgba(239,68,68,.12)}
#${OVERLAY_ID} .xbw-p-icon-btn:disabled{opacity:.48;cursor:not-allowed}
#${OVERLAY_ID} .xbw-p-icon-btn.is-wrap{width:100%;max-width:100%;height:auto;min-height:36px;padding:8px 11px;justify-content:flex-start;text-align:left;white-space:normal;line-height:1.45;flex-shrink:1;box-sizing:border-box;overflow-wrap:anywhere}
#${OVERLAY_ID} .xbw-p-btn{min-height:34px;max-width:100%;padding:7px 12px;border-radius:10px;border:1px solid var(--xp-input-border);background:var(--xp-btn-bg);color:var(--xp-btn-text);font-size:12px;font-weight:600;font-family:inherit;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;line-height:1.4;white-space:normal;text-align:center;box-sizing:border-box;transition:border-color .15s ease,background .15s ease,color .15s ease}
#${OVERLAY_ID} .xbw-p-btn.is-secondary{border-color:var(--xp-input-border);background:var(--xp-btn-bg);color:var(--xp-btn-text)}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-btn.is-secondary{background:var(--xp-input-bg);border-color:var(--xp-input-border);color:var(--xp-text)}
#${OVERLAY_ID} .xbw-p-btn:disabled{opacity:.48;cursor:not-allowed}
#${OVERLAY_ID} .xbw-p-body{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden;position:relative}
#${OVERLAY_ID} .xbw-p-scroll{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;padding:12px;display:flex;flex-direction:column;gap:10px;scrollbar-width:thin;scrollbar-color:rgba(148,163,184,.35) transparent}
#${OVERLAY_ID} .xbw-p-scroll.is-flush{padding:0;gap:0}
#${OVERLAY_ID} .xbw-p-flush-bar{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 14px;background:var(--xp-head-solid);border-bottom:1px solid var(--xp-card-border)}
#${OVERLAY_ID} .xbw-p-flush-sec{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 14px;font-size:12px;font-weight:700;color:var(--xp-sub);background:rgba(148,163,184,.07);border-top:1px solid var(--xp-card-border);border-bottom:1px solid var(--xp-card-border)}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-flush-sec{background:rgba(15,23,42,.04)}
#${OVERLAY_ID} .xbw-p-flush-sec:first-child{border-top:none}
#${OVERLAY_ID} .xbw-p-flush-search{display:flex;align-items:center;gap:8px;padding:9px 14px;border-bottom:1px solid var(--xp-card-border);background:transparent}
#${OVERLAY_ID} .xbw-p-flush-pad{padding:12px 14px;display:flex;flex-direction:column;gap:10px}
#${OVERLAY_ID} .xbw-p-flush-empty{padding:14px 16px;font-size:12.5px;color:var(--xp-sub);line-height:1.5;border-bottom:1px solid var(--xp-card-border)}
#${OVERLAY_ID} .xbw-p-flush-group{display:flex;flex-direction:column;width:100%}
#${OVERLAY_ID} .xbw-p-nav{flex:none;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;padding:7px 8px calc(8px + env(safe-area-inset-bottom,0px));background:var(--xp-nav-bg);border-top:1px solid var(--xp-card-border)}
#${OVERLAY_ID} .xbw-p-tab{position:relative;min-height:46px;border:1px solid transparent;border-radius:12px;background:transparent;color:var(--xp-sub);font-size:11px;font-weight:600;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:4px 2px}
#${OVERLAY_ID} .xbw-p-tab.is-active{color:#6ee7b7;background:rgba(16,185,129,.14);border-color:rgba(52,211,153,.36)}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-tab.is-active{color:#2b6cb0;background:#e6f2ff;border-color:#90cdf4}
#${OVERLAY_ID} .xbw-p-tab-ico{font-size:15px;line-height:1}
#${OVERLAY_ID} .xbw-p-badge{position:absolute;top:4px;right:8px;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:#ef4444;color:#fff;font-size:10px;font-weight:700;display:inline-flex;align-items:center;justify-content:center}
#${OVERLAY_ID} .xbw-p-card{background:var(--xp-card-bg);border:1px solid var(--xp-card-border);border-radius:14px;padding:11px 12px;display:flex;flex-direction:column;gap:8px;min-width:0;max-width:100%;box-sizing:border-box}
#${OVERLAY_ID} .xbw-p-card.is-highlight{border-color:rgba(52,211,153,.42);background:linear-gradient(135deg,rgba(16,185,129,.12),var(--xp-card-bg))}
#${OVERLAY_ID} .xbw-p-card.is-gold{border-color:rgba(251,191,36,.46);background:linear-gradient(135deg,rgba(245,158,11,.13),var(--xp-card-bg))}
#${OVERLAY_ID} .xbw-p-row{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
#${OVERLAY_ID} .xbw-p-row-wrap{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
#${OVERLAY_ID} .xbw-p-sec-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;font-weight:700;color:var(--xp-text);padding:2px 2px 0}
#${OVERLAY_ID} .xbw-p-muted{font-size:12px;color:var(--xp-sub);line-height:1.45}
#${OVERLAY_ID} .xbw-p-pill{display:inline-flex;align-items:center;gap:4px;max-width:100%;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:600;border:1px solid var(--xp-input-border);background:var(--xp-btn-bg);color:var(--xp-btn-text);white-space:normal;word-break:keep-all;overflow-wrap:break-word;line-height:1.35}
#${OVERLAY_ID} .xbw-p-pill.is-ok{border-color:rgba(52,211,153,.45);background:rgba(16,185,129,.16);color:#6ee7b7}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-pill.is-ok{color:#047857}
#${OVERLAY_ID} .xbw-p-pill.is-warn{border-color:rgba(251,191,36,.45);background:rgba(245,158,11,.16);color:#fde68a}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-pill.is-warn{color:#b45309}
#${OVERLAY_ID} .xbw-p-pill.is-err{border-color:rgba(248,113,113,.45);background:rgba(220,38,38,.16);color:#fecaca}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-pill.is-err{color:#b91c1c}
#${OVERLAY_ID} input[type="text"],#${OVERLAY_ID} input[type="password"],#${OVERLAY_ID} input[type="number"],#${OVERLAY_ID} select,#${OVERLAY_ID} textarea{width:100%;min-height:36px;padding:7px 10px;border-radius:10px;border:1px solid var(--xp-input-border);background:var(--xp-input-bg);color:var(--xp-text);font-size:13px;font-family:inherit;outline:none;margin:0}
#${OVERLAY_ID} input:focus,#${OVERLAY_ID} select:focus,#${OVERLAY_ID} textarea:focus{border-color:#34d399;box-shadow:0 0 0 2px rgba(52,211,153,.2)}
#${OVERLAY_ID} textarea{min-height:66px;resize:vertical;line-height:1.45}
#${OVERLAY_ID} .xbw-p-avatar,.xbw-inline-sms-card .xbw-p-avatar,.xbw-log-shell .xbw-p-avatar{width:50px;height:50px;border-radius:50%;overflow:hidden;flex:none;background:linear-gradient(145deg,#1e293b,#0f172a);border:none;box-shadow:0 0 0 1px rgba(255,255,255,.10) inset;display:flex;align-items:center;justify-content:center}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-avatar,.xbw-inline-sms-card[data-theme="light"] .xbw-p-avatar,.xbw-log-shell[data-theme="light"] .xbw-p-avatar{background:linear-gradient(145deg,#eef2f7,#e2e8f0);box-shadow:0 0 0 1px rgba(15,23,42,.08) inset}
#${OVERLAY_ID} .xbw-p-avatar.is-sm,.xbw-inline-sms-card .xbw-p-avatar.is-sm,.xbw-log-shell .xbw-p-avatar.is-sm{width:44px;height:44px;border-radius:50%;cursor:pointer}
#${OVERLAY_ID} .xbw-p-avatar.is-head{width:40px;height:40px;border-radius:50%}
#${OVERLAY_ID} .xbw-p-avatar.is-lg{width:62px;height:62px;border-radius:50%}
#${OVERLAY_ID} .xbw-p-avatar img,.xbw-inline-sms-card .xbw-p-avatar img,.xbw-log-shell .xbw-p-avatar img{width:100%;height:100%;object-fit:cover;object-position:center top;display:block;image-rendering:auto;-webkit-backface-visibility:hidden;backface-visibility:hidden;transform:translateZ(0)}
#${OVERLAY_ID} .xbw-p-avatar svg,.xbw-inline-sms-card .xbw-p-avatar svg,.xbw-log-shell .xbw-p-avatar svg{width:100%;height:100%;display:block}
#${OVERLAY_ID} .xbw-p-avatar-wrap{position:relative;width:50px;height:50px;flex:none;flex-shrink:0}
#${OVERLAY_ID} .xbw-p-avatar-unread{position:absolute;top:-2px;right:-3px;min-width:19px;height:19px;padding:0 5px;border-radius:999px;background:#fa5151;color:#fff;font-size:10.5px;font-weight:700;line-height:19px;text-align:center;box-shadow:0 0 0 2px #0f1624;pointer-events:none;z-index:2}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-avatar-unread{box-shadow:0 0 0 2px #f5f6fa}
#${OVERLAY_ID} .xbw-p-list-item{position:relative;width:100%;text-align:left;border:none;border-radius:0;background:transparent;padding:11px 14px;min-height:72px;display:flex;align-items:center;gap:12px;cursor:pointer;color:inherit;margin:0;transition:background .15s ease}
#${OVERLAY_ID} .xbw-p-list-item::after{content:"";position:absolute;left:76px;right:0;bottom:0;height:1px;background:var(--xp-card-border);opacity:.65;pointer-events:none}
#${OVERLAY_ID} .xbw-p-list-item:last-child::after{display:none}
#${OVERLAY_ID} .xbw-p-list-item.is-selected{background:rgba(16,185,129,.12)}
#${OVERLAY_ID} .xbw-p-flat-row{position:relative;width:100%;padding:10px 14px;min-height:70px;display:flex;align-items:center;justify-content:space-between;gap:10px;background:transparent;border:none;border-radius:0;min-width:0;transition:background .15s ease}
#${OVERLAY_ID} .xbw-p-flat-row::after{content:"";position:absolute;left:76px;right:0;bottom:0;height:1px;background:var(--xp-card-border);opacity:.65;pointer-events:none}
#${OVERLAY_ID} .xbw-p-flat-row:last-child::after{display:none}
#${OVERLAY_ID} .xbw-p-flat-row.is-highlight{background:rgba(16,185,129,.07)}
#${OVERLAY_ID} .xbw-p-contact-left{flex:1;min-width:0;display:flex;align-items:center;gap:12px;overflow:hidden}
#${OVERLAY_ID} .xbw-p-row-actions{flex:none;flex-shrink:0;display:inline-flex;align-items:center;gap:6px;flex-wrap:nowrap}
#${OVERLAY_ID} .xbw-p-inline-drawer{padding:10px 14px 12px 76px;background:rgba(148,163,184,.05);border-bottom:1px solid var(--xp-card-border);display:flex;flex-direction:column;gap:8px}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-inline-drawer{background:rgba(15,23,42,.03)}
#${OVERLAY_ID} .xbw-p-item-main{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:4px;overflow:hidden}
#${OVERLAY_ID} .xbw-p-item-name{font-size:14.5px;font-weight:600;line-height:1.3;color:var(--xp-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${OVERLAY_ID} .xbw-p-item-preview{font-size:12.5px;line-height:1.35;color:var(--xp-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${OVERLAY_ID} .xbw-p-item-time{flex:none;flex-shrink:0;font-size:11px;color:var(--xp-sub);white-space:nowrap;font-variant-numeric:tabular-nums}
#${OVERLAY_ID} .xbw-p-chat-head{flex:none;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;row-gap:6px;column-gap:7px;padding:8px 10px;background:var(--xp-head-solid);border-bottom:1px solid var(--xp-card-border)}
#${OVERLAY_ID} .xbw-p-chat-head-main{display:flex;align-items:center;gap:7px;flex:1 1 160px;min-width:0}
#${OVERLAY_ID} .xbw-p-chat-head-acts{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-left:auto;max-width:100%}
#${OVERLAY_ID} .xbw-p-icon-btn.is-wall-active{border-color:rgba(244,114,182,.62);background:rgba(236,72,153,.18);color:#fbcfe8}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-icon-btn.is-wall-active{border-color:#db2777;background:rgba(236,72,153,.14);color:#9d174d}
#${OVERLAY_ID} .xbw-p-chat-stage{flex:1;min-height:0;position:relative;display:flex;flex-direction:column;overflow:hidden;background:var(--xp-bg)}
#${OVERLAY_ID} .xbw-p-chat-msgs{flex:1;min-height:0;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:11px;background:var(--xp-bg)}
#${OVERLAY_ID} .xbw-p-chat-stage.has-chat-wall .xbw-p-chat-msgs{background:transparent;position:relative;z-index:1}
#${OVERLAY_ID} .xbw-p-chat-stage.has-chat-wall .xbw-p-time-pill,#${OVERLAY_ID} .xbw-p-chat-stage.has-chat-wall .xbw-p-poke-pill span{background:rgba(15,23,42,.68);color:#e2e8f0;border:1px solid rgba(255,255,255,.12)}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-chat-stage.has-chat-wall .xbw-p-time-pill,#${OVERLAY_ID}[data-theme="light"] .xbw-p-chat-stage.has-chat-wall .xbw-p-poke-pill span{background:rgba(255,255,255,.86);color:#334155;border-color:rgba(15,23,42,.12)}
#${OVERLAY_ID} .xbw-p-chat-stage.has-chat-wall .xbw-p-chat-msgs>.xbw-p-muted{background:rgba(15,23,42,.64);color:#e2e8f0;padding:8px 10px;border-radius:10px}
#${OVERLAY_ID} .xbw-p-time-divider,.xbw-log-shell .xbw-p-time-divider{display:flex;justify-content:center;margin:2px 0;user-select:none}
#${OVERLAY_ID} .xbw-p-time-pill,.xbw-log-shell .xbw-p-time-pill{font-size:11px;color:var(--xp-sub);background:var(--xp-divider-bg);padding:2px 10px;border-radius:999px;cursor:pointer;border:none;font-family:inherit;line-height:1.4}
#${OVERLAY_ID} .xbw-p-poke-pill,.xbw-log-shell .xbw-p-poke-pill{display:flex;justify-content:center;margin:2px 0}
#${OVERLAY_ID} .xbw-p-poke-pill span,.xbw-log-shell .xbw-p-poke-pill span{font-size:11px;color:var(--xp-sub);background:var(--xp-divider-bg);padding:3px 11px;border-radius:999px;text-align:center}
#${OVERLAY_ID} .xbw-p-msg{display:flex;gap:8px;align-items:flex-start;max-width:100%;position:relative;padding:2px 4px;border-radius:10px}
#${OVERLAY_ID} .xbw-p-msg.is-user{flex-direction:row-reverse}
#${OVERLAY_ID} .xbw-p-msg.is-batch-mode{padding-left:28px}
#${OVERLAY_ID} .xbw-p-msg.is-batch-selected{outline:1.5px solid #4a9eff;background:rgba(74,158,255,.1)}
#${OVERLAY_ID} .xbw-p-msg.is-jump-highlight{animation:xbwJumpFlash 1.4s ease-out}
@keyframes xbwJumpFlash{0%{background:rgba(74,158,255,.32)}100%{background:transparent}}
#${OVERLAY_ID} .xbw-p-batch-check{position:absolute;left:4px;top:12px;width:18px;height:18px;border-radius:5px;border:1.5px solid var(--xp-input-border);background:var(--xp-btn-bg);color:#fff;font-size:11px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0}
#${OVERLAY_ID} .xbw-p-msg.is-batch-selected .xbw-p-batch-check{background:#4a9eff;border-color:#4a9eff}
#${OVERLAY_ID} .xbw-p-msg-col{max-width:79%;min-width:0;display:flex;flex-direction:column;gap:4px;align-items:flex-start}
#${OVERLAY_ID} .xbw-p-msg.is-user .xbw-p-msg-col{align-items:flex-end}
#${OVERLAY_ID} .xbw-p-msg-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;max-width:100%}
#${OVERLAY_ID} .xbw-p-msg.is-user .xbw-p-msg-head{flex-direction:row-reverse}
#${OVERLAY_ID} .xbw-p-msg-sender{font-size:11px;color:var(--xp-sub);padding:0 2px}
#${OVERLAY_ID} .xbw-p-msg-actions{display:inline-flex;align-items:center;gap:4px;opacity:.72;transition:opacity .15s}
#${OVERLAY_ID} .xbw-p-msg-act{border:none;background:transparent;color:var(--xp-sub);font-size:10.5px;padding:1px 4px;border-radius:5px;cursor:pointer;font-family:inherit}
#${OVERLAY_ID} .xbw-p-bubble{padding:9px 12px;border-radius:14px;background:var(--xp-bubble-in);border:1px solid var(--xp-bubble-in-bd);color:var(--xp-bubble-in-tx);font-size:13px;line-height:1.5;word-break:break-word;white-space:pre-wrap;display:flex;flex-wrap:wrap;align-items:center;gap:4px}
#${OVERLAY_ID} .xbw-p-msg.is-user .xbw-p-bubble{background:var(--xp-bubble-out);border-color:var(--xp-bubble-out-bd);color:var(--xp-bubble-out-tx);border-top-right-radius:3px}
#${OVERLAY_ID} .xbw-p-msg:not(.is-user) .xbw-p-bubble{border-top-left-radius:3px}
#${OVERLAY_ID} .xbw-p-bubble.is-emoji-only,.xbw-inline-sms-bubble.is-emoji-only,.xbw-log-bubble.is-emoji-only{background:transparent!important;border:none!important;box-shadow:none!important;padding:2px 0!important;display:flex;flex-wrap:wrap;gap:6px}
#${OVERLAY_ID} .xbw-p-bubble.is-media-card,.xbw-inline-sms-bubble.is-media-card,.xbw-log-bubble.is-media-card{background:transparent!important;border:none!important;box-shadow:none!important;padding:0!important;white-space:normal}
#${OVERLAY_ID} .xbw-p-quote,.xbw-log-shell .xbw-p-quote{margin-top:2px;max-width:100%;font-size:11px;line-height:1.4;color:var(--xp-quote-tx);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;background:transparent;border:none;font-family:inherit}
#${OVERLAY_ID} .xbw-p-msg.is-user .xbw-p-quote,.xbw-log-row.is-user .xbw-p-quote{padding:1px 8px 1px 2px;border-right:2px solid var(--xp-quote-ln);text-align:right}
#${OVERLAY_ID} .xbw-p-msg:not(.is-user) .xbw-p-quote,.xbw-log-row:not(.is-user) .xbw-p-quote{padding:1px 2px 1px 8px;border-left:2px solid var(--xp-quote-ln);text-align:left}
#${OVERLAY_ID} .xbw-p-sticker-card,.xbw-inline-sms-card .xbw-p-sticker-card,.xbw-log-shell .xbw-p-sticker-card{width:auto;max-width:100%;padding:2px;border:none;background:transparent;display:inline-flex;flex-direction:column;align-items:center;gap:4px}
#${OVERLAY_ID} .xbw-p-sticker-card.is-large,.xbw-inline-sms-card .xbw-p-sticker-card.is-large,.xbw-log-shell .xbw-p-sticker-card.is-large{padding:0}
#${OVERLAY_ID} .xbw-p-sticker-card svg,#${OVERLAY_ID} .xbw-p-sticker-card img,.xbw-inline-sms-card .xbw-p-sticker-card svg,.xbw-inline-sms-card .xbw-p-sticker-card img,.xbw-log-shell .xbw-p-sticker-card svg,.xbw-log-shell .xbw-p-sticker-card img{width:92px;height:92px;max-width:100%;object-fit:contain;display:block;filter:drop-shadow(0 4px 10px rgba(0,0,0,.36));transition:transform .16s cubic-bezier(.22,1,.36,1),filter .16s ease}
#${OVERLAY_ID} .xbw-p-sticker-card.is-large svg,#${OVERLAY_ID} .xbw-p-sticker-card.is-large img,.xbw-inline-sms-card .xbw-p-sticker-card.is-large svg,.xbw-inline-sms-card .xbw-p-sticker-card.is-large img,.xbw-log-shell .xbw-p-sticker-card.is-large svg,.xbw-log-shell .xbw-p-sticker-card.is-large img{width:108px;height:108px;max-width:100%}
#${OVERLAY_ID} .xbw-p-sticker-card svg,.xbw-inline-sms-card .xbw-p-sticker-card svg,.xbw-log-shell .xbw-p-sticker-card svg{border-radius:12px}
#${OVERLAY_ID} .xbw-p-sticker-inline,.xbw-inline-sms-card .xbw-p-sticker-inline,.xbw-log-shell .xbw-p-sticker-inline{display:inline-flex;align-items:center;gap:3px;vertical-align:middle}
#${OVERLAY_ID} .xbw-p-sticker-inline svg,#${OVERLAY_ID} .xbw-p-sticker-inline img,.xbw-inline-sms-card .xbw-p-sticker-inline svg,.xbw-inline-sms-card .xbw-p-sticker-inline img,.xbw-log-shell .xbw-p-sticker-inline svg,.xbw-log-shell .xbw-p-sticker-inline img{width:28px;height:28px;object-fit:contain;display:block;filter:drop-shadow(0 1px 3px rgba(0,0,0,.28))}
#${OVERLAY_ID} .xbw-p-sticker-inline svg,.xbw-inline-sms-card .xbw-p-sticker-inline svg,.xbw-log-shell .xbw-p-sticker-inline svg{border-radius:6px}
#${OVERLAY_ID} .xbw-p-sticker-label,.xbw-inline-sms-card .xbw-p-sticker-label,.xbw-log-shell .xbw-p-sticker-label{font-size:10.5px;line-height:1.25;color:var(--xp-sub,#8b95a5);font-weight:600;text-align:center}
#${OVERLAY_ID} .xbw-p-queued-tag{font-size:10px;padding:1px 6px;border-radius:999px;background:rgba(245,158,11,.18);color:#fbbf24;border:1px solid rgba(251,191,36,.38)}

/* FNV-1a Scene Photo Card & Vector Location Card (shared across terminal, inline SMS, and log card) */
.xbw-p-photo-card{position:relative;width:220px;max-width:100%;min-height:112px;border-radius:12px;overflow:hidden;display:flex;flex-direction:column;gap:8px;padding:10px 12px 12px;border:1px solid rgba(255,255,255,.16);box-shadow:0 4px 14px rgba(0,0,0,.22);background:var(--sc-base,#263147);text-align:left}
.xbw-p-photo-blur{position:absolute;inset:-16px;pointer-events:none;filter:blur(20px) saturate(1.18);transform:scale(1.12);background:radial-gradient(circle at var(--sc-x1,22%) var(--sc-y1,24%),var(--sc-c1,#5b8def) 0%,transparent 58%),radial-gradient(circle at var(--sc-x2,82%) var(--sc-y2,76%),var(--sc-c2,#c084fc) 0%,transparent 60%),radial-gradient(circle at var(--sc-x3,52%) var(--sc-y3,55%),var(--sc-c3,#38bdf8) 0%,transparent 55%)}
.xbw-p-photo-scrim{position:absolute;inset:0;pointer-events:none;background:linear-gradient(155deg,rgba(12,16,26,.28) 0%,rgba(12,16,26,.54) 100%)}
.xbw-p-photo-badge{position:relative;z-index:2;align-self:flex-start;display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;background:rgba(0,0,0,.4);color:rgba(255,255,255,.94);font-size:10px;font-weight:600}
.xbw-p-photo-text{position:relative;z-index:2;margin:auto 0;text-align:center;color:#f8fafc;font-size:12px;line-height:1.5;padding:7px 9px;border-radius:8px;background:rgba(10,14,24,.34);border:1px solid rgba(255,255,255,.14);white-space:pre-wrap;word-break:break-word}
.xbw-p-loc-card{width:224px;max-width:100%;border-radius:12px;overflow:hidden;background:#1f2533;border:1px solid rgba(255,255,255,.12);box-shadow:0 3px 12px rgba(0,0,0,.28);text-align:left}
.xbw-p-loc-head{padding:9px 11px 8px}
.xbw-p-loc-title{font-size:12.5px;font-weight:600;color:#f1f5f9;line-height:1.38;word-break:break-word}
.xbw-p-loc-map{position:relative;width:100%;height:86px;overflow:hidden;border-top:1px solid rgba(255,255,255,.06)}
.xbw-p-loc-map-svg{width:100%;height:100%;display:block}
.xbw-lm-land{fill:#252c3b}.xbw-lm-park{fill:#223934}.xbw-lm-water{fill:#1d3550}.xbw-lm-blocks rect{fill:#2d3648}.xbw-lm-road-sub{stroke:#384357;stroke-width:3;fill:none}.xbw-lm-road-main{stroke:#7a6534;stroke-width:5;fill:none;stroke-linecap:round}.xbw-lm-road-accent{stroke:#3d485e;stroke-width:4.5;fill:none}
[data-theme="light"] .xbw-p-loc-card{background:#ffffff;border-color:rgba(15,23,42,.1);box-shadow:0 2px 10px rgba(15,23,42,.08)}
[data-theme="light"] .xbw-p-loc-title{color:#18202c}
[data-theme="light"] .xbw-p-loc-map{border-top-color:rgba(15,23,42,.06)}
[data-theme="light"] .xbw-lm-land{fill:#f1f4f8}[data-theme="light"] .xbw-lm-park{fill:#d8edd9}[data-theme="light"] .xbw-lm-water{fill:#cfe5fc}[data-theme="light"] .xbw-lm-blocks rect{fill:#e3e8ef}[data-theme="light"] .xbw-lm-road-sub{stroke:#ffffff}[data-theme="light"] .xbw-lm-road-main{stroke:#fde08d}[data-theme="light"] .xbw-lm-road-accent{stroke:#ffffff}
.xbw-p-loc-pin-wrap{position:absolute;left:50%;top:50%;transform:translate(-50%,-62%);display:flex;align-items:center;justify-content:center;pointer-events:none}
.xbw-p-loc-pin-shadow{position:absolute;bottom:-2px;width:14px;height:5px;border-radius:50%;background:rgba(0,0,0,.25);filter:blur(1px)}
.xbw-p-loc-pin-pulse{position:absolute;bottom:-5px;width:24px;height:11px;border-radius:50%;background:rgba(7,193,96,.24)}
.xbw-p-loc-pin-svg{position:relative;z-index:2;filter:drop-shadow(0 2px 4px rgba(0,0,0,.25))}

/* Composer, Reply Bar, Batch Bar, + Drawer & Mini Media Sheets */
#${OVERLAY_ID} .xbw-p-reply-bar,#${OVERLAY_ID} .xbw-p-batch-bar{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 12px;background:var(--xp-head-solid);border-top:1px solid var(--xp-card-border);font-size:12px;color:var(--xp-sub)}
#${OVERLAY_ID} .xbw-p-reply-preview{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-left:7px;border-left:2.5px solid #4a9eff;color:var(--xp-text)}
#${OVERLAY_ID} .xbw-p-composer{flex:none;padding:8px 10px calc(8px + env(safe-area-inset-bottom,0px));background:var(--xp-composer-bg);border-top:1px solid var(--xp-card-border);display:flex;flex-direction:column;gap:7px}
#${OVERLAY_ID} .xbw-p-composer-row{display:flex;align-items:flex-end;gap:6px}
#${OVERLAY_ID} textarea.xbw-p-input{flex:1;min-width:0;min-height:36px;max-height:110px;padding:7px 12px;border-radius:18px;resize:none;line-height:20px;overflow-y:auto}
#${OVERLAY_ID} textarea.xbw-p-input::placeholder{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${OVERLAY_ID} .xbw-p-plus-drawer{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;padding:8px 5px;border-radius:12px;background:var(--xp-card-bg);border:1px solid var(--xp-card-border)}
#${OVERLAY_ID} .xbw-p-plus-tile{display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 4px;border:none;border-radius:10px;background:transparent;color:var(--xp-text);cursor:pointer;font-size:11px;font-family:inherit}
#${OVERLAY_ID} .xbw-p-plus-ico{width:38px;height:38px;border-radius:12px;background:var(--xp-input-bg);border:1px solid var(--xp-input-border);display:flex;align-items:center;justify-content:center;font-size:17px}
#${OVERLAY_ID} .xbw-p-mini-sheet{padding:9px;border-radius:12px;background:var(--xp-card-bg);border:1px solid var(--xp-card-border);display:flex;flex-direction:column;gap:7px}
#${OVERLAY_ID} .xbw-p-send-btn{position:relative}
#${OVERLAY_ID} .xbw-p-send-badge{position:absolute;top:-5px;right:-5px;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:#4a9eff;color:#fff;font-size:10px;font-weight:700;display:inline-flex;align-items:center;justify-content:center}
#${OVERLAY_ID} .xbw-p-sticker-tray{max-height:196px;overflow-y:auto;padding:8px;border-radius:12px;background:var(--xp-input-bg);border:1px solid var(--xp-card-border);display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
#${OVERLAY_ID} .xbw-p-sticker-pick{border:1px solid var(--xp-card-border);background:rgba(15,23,42,.36);border-radius:11px;padding:6px 4px 5px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;color:var(--xp-sub);font-size:10px;min-width:0;transition:transform .16s cubic-bezier(.22,1,.36,1),border-color .15s ease,background-color .15s ease,color .15s ease}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-sticker-pick{background:rgba(248,250,252,.85)}
#${OVERLAY_ID} .xbw-p-sticker-pick:active{transform:scale(.96)}
#${OVERLAY_ID} .xbw-p-sticker-pick svg,#${OVERLAY_ID} .xbw-p-sticker-pick img{width:50px;height:50px;object-fit:contain;display:block;filter:drop-shadow(0 2px 5px rgba(0,0,0,.3));transition:transform .16s cubic-bezier(.22,1,.36,1)}
#${OVERLAY_ID} .xbw-p-sticker-pick svg{border-radius:8px}
#${OVERLAY_ID} .xbw-p-sticker-pick span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#${OVERLAY_ID} .xbw-p-gacha-stage{border-radius:16px;padding:14px;border:1px solid rgba(56,189,248,.34);background:radial-gradient(circle at 50% 25%,rgba(56,189,248,.2),rgba(15,23,42,.95) 70%);display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;position:relative;overflow:hidden;color:#f1f5f9}
#${OVERLAY_ID} .xbw-p-crystal-orb{width:76px;height:76px;border-radius:18px;transform:rotate(45deg);display:flex;align-items:center;justify-content:center;border:2px solid rgba(255,255,255,.42);box-shadow:0 0 28px rgba(56,189,248,.55);transition:transform .28s ease}
#${OVERLAY_ID} .xbw-p-crystal-orb.is-pulsing{animation:xbwPhonePulse .7s ease-in-out infinite alternate}
#${OVERLAY_ID} .xbw-p-crystal-inner{transform:rotate(-45deg);font-size:20px;font-weight:800;color:#fff;text-shadow:0 2px 8px rgba(0,0,0,.5)}
@keyframes xbwPhonePulse{from{transform:rotate(45deg) scale(.94);filter:brightness(1)}to{transform:rotate(45deg) scale(1.08);filter:brightness(1.35)}}
#${OVERLAY_ID} .xbw-p-pity-bar{width:100%;height:8px;border-radius:999px;background:rgba(15,23,42,.9);border:1px solid rgba(148,163,184,.24);overflow:hidden}
#${OVERLAY_ID} .xbw-p-pity-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#38bdf8,#34d399,#fbbf24);transition:width .25s ease}
#${OVERLAY_ID} .xbw-p-grid-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
#${OVERLAY_ID} .xbw-p-grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
#${OVERLAY_ID} .xbw-p-choice{border:1px solid var(--xp-input-border);background:var(--xp-btn-bg);border-radius:12px;padding:8px 6px;color:var(--xp-text);cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:12px;font-weight:600}
#${OVERLAY_ID} .xbw-p-choice.is-selected{border-color:#34d399;background:rgba(16,185,129,.18);box-shadow:0 0 0 1px rgba(52,211,153,.35) inset}
#${OVERLAY_ID} .xbw-p-post-body{font-size:12.5px;color:var(--xp-text);line-height:1.55;white-space:pre-wrap;word-break:break-word}
#${OVERLAY_ID} .xbw-p-comment{padding:7px 9px;border-radius:10px;background:var(--xp-input-bg);border:1px solid var(--xp-card-border);display:flex;flex-direction:column;gap:3px;font-size:12px}
#${OVERLAY_ID} .xbw-p-toast{position:absolute;top:58px;left:12px;right:12px;z-index:10;padding:8px 11px;border-radius:11px;background:rgba(6,78,59,.95);border:1px solid rgba(52,211,153,.6);color:#ecfdf5;font-size:12px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,.45)}
#${OVERLAY_ID} .xbw-p-toast.is-err{background:rgba(127,29,29,.95);border-color:rgba(248,113,113,.65);color:#fee2e2}

/* Optional Draggable Floating Ball + Side Notification Bubble */
#${FLOATING_BALL_ID}{position:fixed;z-index:2147482800;width:52px;height:52px;margin:0;border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:none;background:rgba(15,23,42,.92);border:1.5px solid rgba(52,211,153,.62);box-shadow:0 6px 20px rgba(0,0,0,.42);color:#6ee7b7;transition:opacity .18s ease,transform .16s ease,box-shadow .2s ease;box-sizing:border-box}
#${FLOATING_BALL_ID}.is-compact{width:42px;height:42px;opacity:.62;background:rgba(15,23,42,.78);border-color:rgba(52,211,153,.48);box-shadow:0 4px 14px rgba(0,0,0,.32)}
#${FLOATING_BALL_ID}[hidden]{display:none!important}
#${FLOATING_BALL_ID}[data-theme="light"]{background:rgba(255,255,255,.94);border-color:rgba(74,158,255,.6);color:#2b6cb0;box-shadow:0 6px 20px rgba(15,23,42,.18)}
#${FLOATING_BALL_ID}.is-compact[data-theme="light"]{background:rgba(255,255,255,.82);border-color:rgba(74,158,255,.48);box-shadow:0 4px 14px rgba(15,23,42,.16)}
#${FLOATING_BALL_ID}.is-compact.is-active,#${FLOATING_BALL_ID}.is-compact:active,#${FLOATING_BALL_ID}.is-compact.is-busy,#${FLOATING_BALL_ID}.is-compact.has-unread,#${FLOATING_BALL_ID}.is-compact.has-notify{opacity:1;border-color:rgba(52,211,153,.88);box-shadow:0 8px 22px rgba(52,211,153,.36);transform:scale(1.04)}
#${FLOATING_BALL_ID}.is-compact[data-theme="light"].is-active,#${FLOATING_BALL_ID}.is-compact[data-theme="light"]:active,#${FLOATING_BALL_ID}.is-compact[data-theme="light"].has-unread,#${FLOATING_BALL_ID}.is-compact[data-theme="light"].has-notify{opacity:1;border-color:rgba(74,158,255,.85);box-shadow:0 8px 22px rgba(49,130,206,.28)}
#${FLOATING_BALL_ID}.is-busy .xbw-p-ball-core{animation:xbwBallPulse 1.1s ease-in-out infinite}
@keyframes xbwBallPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.45;transform:scale(.9)}}
#${FLOATING_BALL_ID} .xbw-p-ball-core{width:28px;height:28px;display:flex;align-items:center;justify-content:center;pointer-events:none}
#${FLOATING_BALL_ID}.is-compact .xbw-p-ball-core{width:21px;height:21px}
#${FLOATING_BALL_ID}.is-compact .xbw-p-ball-core svg{width:20px;height:20px}
#${FLOATING_BALL_ID} .xbw-p-ball-badge{position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:#ef4444;color:#fff;font-size:10px;font-weight:700;line-height:18px;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.3);pointer-events:none}
#${FLOATING_BALL_ID} .xbw-p-ball-notify{position:absolute;top:50%;transform:translateY(-50%);width:220px;max-width:min(244px,62vw);padding:8px 10px;border-radius:12px;background:rgba(20,25,35,.96);color:#f1f5f9;border:1px solid rgba(52,211,153,.35);box-shadow:0 10px 28px rgba(0,0,0,.45);display:flex;align-items:center;gap:8px;cursor:pointer;text-align:left;z-index:5}
#${FLOATING_BALL_ID}[data-theme="light"] .xbw-p-ball-notify{background:rgba(255,255,255,.97);color:#1e293b;border-color:rgba(148,163,184,.45);box-shadow:0 10px 26px rgba(15,23,42,.16)}
#${FLOATING_BALL_ID} .xbw-p-ball-notify.side-l{right:calc(100% + 10px);left:auto}
#${FLOATING_BALL_ID} .xbw-p-ball-notify.side-r{left:calc(100% + 10px);right:auto}
#${FLOATING_BALL_ID} .xbw-p-bn-main{flex:1;min-width:0}
#${FLOATING_BALL_ID} .xbw-p-bn-title{font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${FLOATING_BALL_ID} .xbw-p-bn-body{font-size:11px;opacity:.82;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
#${FLOATING_BALL_ID} .xbw-p-bn-close{border:none;background:transparent;color:inherit;opacity:.65;cursor:pointer;font-size:14px;padding:0 3px;line-height:1}

/* Mainline Inline <xbw_msg> Card (.xbw-inline-sms-card) */
.xbw-inline-sms-card{--xs-bg:#1e222b;--xs-head:#171a21;--xs-border:rgba(255,255,255,.12);--xs-text:#e2e8f0;--xs-sub:#94a3b8;--xs-in-bg:#2a313d;--xs-in-bd:rgba(255,255,255,.09);--xs-in-tx:#e2e8f0;--xs-out-bg:#284b77;--xs-out-bd:rgba(96,165,250,.32);--xs-out-tx:#eff6ff;margin:12px 0;max-width:440px;border-radius:14px;background:var(--xs-bg);border:1px solid var(--xs-border);box-shadow:0 6px 20px rgba(0,0,0,.32);overflow:hidden;font-family:"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;color:var(--xs-text);text-shadow:none!important}
.xbw-inline-sms-card[data-theme="light"]{--xs-bg:#f6f8fc;--xs-head:#ffffff;--xs-border:rgba(148,163,184,.36);--xs-text:#1e293b;--xs-sub:#64748b;--xs-in-bg:#ffffff;--xs-in-bd:rgba(203,213,225,.85);--xs-in-tx:#1e293b;--xs-out-bg:#e6f2ff;--xs-out-bd:#bae3ff;--xs-out-tx:#1d4ed8;box-shadow:0 4px 16px rgba(15,23,42,.08)}
.xbw-inline-sms-merged,.xbw-inline-sms-slot[hidden]{display:none!important}
.xbw-inline-sms-head{display:flex;align-items:center;gap:10px;padding:9px 12px;background:var(--xs-head);border-bottom:1px solid var(--xs-border)}
.xbw-inline-sms-meta{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.xbw-inline-sms-title{font-size:13.5px;font-weight:700;color:var(--xs-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.xbw-inline-sms-sub{font-size:11px;color:var(--xs-sub)}
.xbw-inline-sms-jump{flex-shrink:0;padding:4px 10px;border-radius:999px;border:1px solid rgba(74,158,255,.42);background:rgba(74,158,255,.12);color:#4a9eff;font-size:11.5px;font-weight:600;cursor:pointer;font-family:inherit}
.xbw-inline-sms-tag{flex-shrink:0;font-size:11px;color:var(--xs-sub);padding:2px 8px;border-radius:999px;border:1px solid var(--xs-border)}
.xbw-inline-sms-body{padding:10px 12px 12px;display:flex;flex-direction:column;gap:8px}
.xbw-inline-sms-stamp{align-self:center;font-size:10.5px;color:var(--xs-sub);background:rgba(128,138,152,.14);padding:1px 9px;border-radius:999px}
.xbw-inline-sms-row{display:flex;align-items:flex-end;gap:8px;width:100%}
.xbw-inline-sms-row.is-in{justify-content:flex-start}
.xbw-inline-sms-row.is-out{justify-content:flex-end}
.xbw-inline-sms-col{display:flex;flex-direction:column;max-width:84%;gap:2px}
.xbw-inline-sms-row.is-out .xbw-inline-sms-col{align-items:flex-end}
.xbw-inline-sms-row.is-in .xbw-inline-sms-col{align-items:flex-start}
.xbw-inline-sms-sender{font-size:11px;color:var(--xs-sub);margin:0 0 1px 2px}
.xbw-inline-sms-bubble{padding:7px 11px;border-radius:12px;font-size:13.5px;line-height:1.5;word-break:break-word;white-space:pre-wrap;display:flex;flex-wrap:wrap;align-items:center;gap:4px}
.xbw-inline-sms-row.is-in .xbw-inline-sms-bubble{background:var(--xs-in-bg);border:1px solid var(--xs-in-bd);color:var(--xs-in-tx);border-top-left-radius:3px}
.xbw-inline-sms-row.is-out .xbw-inline-sms-bubble{background:var(--xs-out-bg);border:1px solid var(--xs-out-bd);color:var(--xs-out-tx);border-top-right-radius:3px}

/* Mainline Folding <xbw_log> Terminal Card (.xbw-log-shell) */
.xbw-log-shell{--xp-bg:#1e2026;--xp-head-solid:#16181d;--xp-text:#e2e8f0;--xp-sub:#8b95a5;--xp-border:rgba(255,255,255,.14);--xp-bubble-in:#2d3748;--xp-bubble-in-bd:rgba(74,85,104,.55);--xp-bubble-in-tx:#e2e8f0;--xp-bubble-out:#2c5282;--xp-bubble-out-bd:#2a4365;--xp-bubble-out-tx:#ebf8ff;--xp-divider-bg:rgba(128,138,152,.16);--xp-quote-tx:rgba(255,255,255,.5);--xp-quote-ln:rgba(255,255,255,.26);width:100%;max-width:420px;margin:10px auto;border-radius:18px;background:var(--xp-bg);color:var(--xp-text);border:1px solid var(--xp-border);box-shadow:0 8px 26px rgba(0,0,0,.42);overflow:hidden;font-family:"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;text-shadow:none!important}
.xbw-log-shell[data-theme="light"]{--xp-bg:#f5f6fa;--xp-head-solid:#ffffff;--xp-text:#2d3748;--xp-sub:#718096;--xp-border:rgba(186,196,212,.85);--xp-bubble-in:#ffffff;--xp-bubble-in-bd:rgba(220,224,232,.9);--xp-bubble-in-tx:#2d3748;--xp-bubble-out:#e6f2ff;--xp-bubble-out-bd:#bae3ff;--xp-bubble-out-tx:#2b6cb0;--xp-divider-bg:rgba(100,116,139,.12);--xp-quote-tx:rgba(0,0,0,.48);--xp-quote-ln:rgba(0,0,0,.2);box-shadow:0 6px 20px rgba(15,23,42,.12)}
.xbw-log-header{background:var(--xp-head-solid);border-bottom:1px solid var(--xp-border);padding:8px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;user-select:none}
.xbw-log-shell.is-collapsed .xbw-log-header{border-bottom-color:transparent}
.xbw-log-title-left{display:flex;align-items:center;gap:8px;min-width:0;flex:1}
.xbw-log-badge{width:24px;height:24px;border-radius:7px;background:linear-gradient(135deg,#10b981,#3b82f6);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:12px;flex:none}
.xbw-log-title-meta{min-width:0;display:flex;flex-direction:column;gap:2px}
.xbw-log-title-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.xbw-log-title-text{font-size:13px;font-weight:700;color:var(--xp-text)}
.xbw-log-count-chip{font-size:10px;font-weight:600;color:#4a9eff;background:rgba(74,158,255,.15);padding:1px 7px;border-radius:999px}
.xbw-log-collapsed-preview{display:none;font-size:11px;color:var(--xp-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.xbw-log-shell.is-collapsed .xbw-log-collapsed-preview{display:block}
.xbw-log-actions{display:inline-flex;align-items:center;gap:5px;flex:none}
.xbw-log-act-btn{width:26px;height:26px;border-radius:8px;border:1px solid var(--xp-border);background:transparent;color:var(--xp-sub);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;font-size:12px;padding:0}
.xbw-log-shell.is-collapsed .xbw-log-body-wrap{display:none}
.xbw-log-tabs-bar{display:flex;align-items:center;gap:6px;padding:8px 10px;overflow-x:auto;background:var(--xp-head-solid);border-bottom:1px solid var(--xp-border);scrollbar-width:thin}
.xbw-log-tab{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;border:1px solid var(--xp-border);background:transparent;color:var(--xp-text);font-size:11.5px;font-weight:600;cursor:pointer;white-space:nowrap;font-family:inherit}
.xbw-log-tab.is-active{background:rgba(74,158,255,.16);border-color:#4a9eff;color:#4a9eff}
.xbw-log-chat{padding:12px;display:flex;flex-direction:column;gap:11px;max-height:380px;overflow-y:auto;background:var(--xp-bg)}
.xbw-log-row{display:flex;gap:8px;align-items:flex-start;width:100%}
.xbw-log-row.is-user{flex-direction:row-reverse}
.xbw-log-col{display:flex;flex-direction:column;max-width:78%;min-width:0;gap:3px;align-items:flex-start}
.xbw-log-row.is-user .xbw-log-col{align-items:flex-end}
.xbw-log-sender{font-size:10.5px;color:var(--xp-sub)}
.xbw-log-bubble{padding:8px 11px;border-radius:12px;background:var(--xp-bubble-in);border:1px solid var(--xp-bubble-in-bd);color:var(--xp-bubble-in-tx);font-size:13px;line-height:1.5;word-break:break-word;white-space:pre-wrap;display:flex;flex-wrap:wrap;align-items:center;gap:4px}
.xbw-log-row.is-user .xbw-log-bubble{background:var(--xp-bubble-out);border-color:var(--xp-bubble-out-bd);color:var(--xp-bubble-out-tx);border-top-right-radius:3px}
.xbw-log-row:not(.is-user) .xbw-log-bubble{border-top-left-radius:3px}

#${OVERLAY_ID}.is-compact{padding:0!important;align-items:stretch!important;justify-content:center!important;background:rgba(4,7,14,.92)}
#${OVERLAY_ID}.is-compact .xbw-p-shell{width:100%!important;max-width:100%!important;height:100%!important;max-height:100%!important;border-radius:0!important;border:none!important;box-shadow:none!important}
#${OVERLAY_ID}.is-compact .xbw-p-statusbar{padding:calc(8px + env(safe-area-inset-top,0px)) 10px 8px}
@media (max-width:768px){
  #${OVERLAY_ID}{padding:0;align-items:stretch;justify-content:center;background:rgba(4,7,14,.92)}
  #${OVERLAY_ID} .xbw-p-shell{width:100%;max-width:100%;height:100%;max-height:100%;border-radius:0;border:none;box-shadow:none}
}
/* Feixun / WeChat-Style Chat Transfer Card & Transfer Sheet */
.xbw-p-transfer-card{width:236px;max-width:100%;border-radius:12px;overflow:hidden;background:linear-gradient(135deg,#fa9d3b 0%,#ee8822 100%);color:#ffffff;box-shadow:0 4px 14px rgba(238,136,34,.28);border:1px solid rgba(255,255,255,.16);text-align:left;transition:opacity .15s ease,transform .12s ease}
.xbw-p-transfer-card.is-settled{background:linear-gradient(135deg,#e5b075 0%,#d79d5e 100%);box-shadow:0 2px 8px rgba(0,0,0,.14);opacity:.92}
.xbw-p-transfer-body{display:flex;align-items:center;gap:10px;padding:11px 12px 10px}
.xbw-p-transfer-ico{width:38px;height:38px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;border:1.5px solid rgba(255,255,255,.82);background:rgba(255,255,255,.16);color:#ffffff}
.xbw-p-transfer-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.xbw-p-transfer-amt{font-size:15.5px;font-weight:800;line-height:1.25;letter-spacing:.2px;font-variant-numeric:tabular-nums;color:#ffffff;overflow-wrap:anywhere}
.xbw-p-transfer-sub{font-size:11.5px;line-height:1.35;color:rgba(255,255,255,.92);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.xbw-p-transfer-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 12px;background:rgba(0,0,0,.14);font-size:10.5px;color:rgba(255,255,255,.9)}
[data-theme="light"] .xbw-p-transfer-foot{background:rgba(255,255,255,.92);color:#7c5a36}
.xbw-p-transfer-actions{display:flex;gap:6px;padding:7px 10px;background:rgba(15,23,42,.26);border-top:1px solid rgba(255,255,255,.16)}
[data-theme="light"] .xbw-p-transfer-actions{background:#fff8f0;border-top-color:rgba(238,136,34,.22)}
.xbw-p-transfer-btn{flex:1;min-height:28px;padding:4px 8px;border-radius:8px;border:1px solid rgba(255,255,255,.45);background:rgba(255,255,255,.18);color:#ffffff;font:700 11.5px/1.2 inherit;cursor:pointer;white-space:nowrap;transition:background .12s ease}
.xbw-p-transfer-btn.is-accept{background:#07c160;border-color:#07c160;color:#ffffff}
[data-theme="light"] .xbw-p-transfer-btn:not(.is-accept){background:#ffffff;border-color:#d6b089;color:#8a521b}
#${OVERLAY_ID} .xbw-p-tx-cur-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
#${OVERLAY_ID} .xbw-p-tx-cur-btn{min-height:32px;padding:5px 8px;border-radius:8px;border:1px solid var(--xp-input-border);background:var(--xp-btn-bg);color:var(--xp-text);font:700 11.5px/1.2 inherit;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:border-color .12s ease,background .12s ease}
#${OVERLAY_ID} .xbw-p-tx-cur-btn.is-active{border-color:#f59e0b;background:rgba(245,158,11,.2);color:#fbbf24}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-tx-cur-btn.is-active{color:#b45309;background:rgba(245,158,11,.16)}
#${OVERLAY_ID} .xbw-p-tx-bal-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:6px 9px;border-radius:9px;background:rgba(245,158,11,.12);border:1px solid rgba(245,158,11,.34);font-size:11.5px;color:var(--xp-text)}
#${OVERLAY_ID} .xbw-p-tx-bal-val{font-weight:800;color:#fbbf24;font-variant-numeric:tabular-nums}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-tx-bal-val{color:#b45309}
#${OVERLAY_ID} .xbw-p-tx-quick-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
#${OVERLAY_ID} .xbw-p-tx-quick-btn{min-height:32px;padding:5px 8px;border-radius:8px;border:1px solid var(--xp-input-border);background:var(--xp-btn-bg);color:var(--xp-text);font:700 11.5px/1.2 inherit;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
#${OVERLAY_ID} .xbw-p-gacha-shard-pill{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;background:rgba(56,189,248,.16);border:1px solid rgba(56,189,248,.42);color:#7dd3fc;font-size:12px;font-weight:800;font-variant-numeric:tabular-nums}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-gacha-shard-pill{background:rgba(14,165,233,.12);border-color:rgba(14,165,233,.36);color:#0369a1}
#${OVERLAY_ID} .xbw-p-icon-btn.is-transfer{background:linear-gradient(135deg,#fa9d3b,#ea7c16);border-color:#f59e0b;color:#ffffff}
/* Smartphone OS Home Screen, Light Home Gesture Nav & Custom Wallpapers */
#${OVERLAY_ID} .xbw-p-wall-layer{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0}
#${OVERLAY_ID} .xbw-p-wall-img{width:100%;height:100%;object-fit:cover;object-position:center;display:block}
#${OVERLAY_ID} .xbw-p-wall-scrim{position:absolute;inset:0;background:#070b14;opacity:0;pointer-events:none}
#${OVERLAY_ID} .xbw-p-wall-layer:not(.has-image) .xbw-p-wall-scrim{display:none}
#${OVERLAY_ID} .xbw-p-shell.is-home-screen .xbw-p-statusbar,#${OVERLAY_ID} .xbw-p-shell.is-home-screen .xbw-p-body{position:relative;z-index:1}
#${OVERLAY_ID} .xbw-p-shell.has-home-wall .xbw-p-statusbar{background:rgba(10,15,28,.62);backdrop-filter:blur(12px);border-bottom-color:rgba(255,255,255,.14)}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-shell.has-home-wall .xbw-p-statusbar{background:rgba(255,255,255,.76);border-bottom-color:rgba(15,23,42,.12)}
#${OVERLAY_ID} .xbw-p-icon-btn.is-home-btn{min-width:0;min-height:28px;padding:0 8px;border-radius:9px;font-size:11.5px}
#${OVERLAY_ID} .xbw-p-nav.is-home-bar{display:flex;align-items:center;justify-content:center;padding:5px 12px calc(7px + env(safe-area-inset-bottom,0px));background:var(--xp-nav-bg);border-top:1px solid var(--xp-card-border)}
#${OVERLAY_ID} .xbw-p-home-pill{display:inline-flex;flex-direction:column;align-items:center;gap:3px;padding:4px 24px;border:none;border-radius:999px;background:transparent;color:var(--xp-sub);cursor:pointer;font-family:inherit;transition:color .15s ease,background .15s ease}
#${OVERLAY_ID} .xbw-p-home-bar-line{width:68px;height:4px;border-radius:999px;background:currentColor;opacity:.58}
#${OVERLAY_ID} .xbw-p-home-pill-label{font-size:10.5px;font-weight:600;line-height:1.1}
#${OVERLAY_ID} .xbw-p-home-scroll{padding:14px 14px 16px;gap:16px}
#${OVERLAY_ID} .xbw-p-home-widget{padding:13px 14px;border-radius:18px;background:rgba(15,23,42,.72);border:1px solid rgba(148,163,184,.22);box-shadow:0 12px 30px rgba(0,0,0,.32),inset 0 1px 0 rgba(255,255,255,.12);backdrop-filter:blur(12px);display:flex;flex-direction:column;gap:10px}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-home-widget{background:rgba(255,255,255,.84);border-color:rgba(148,163,184,.34);box-shadow:0 8px 24px rgba(15,23,42,.12)}
#${OVERLAY_ID} .xbw-p-home-w-top{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;min-width:0}
#${OVERLAY_ID} .xbw-p-home-w-timecol{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
#${OVERLAY_ID} .xbw-p-home-clock{font-size:19px;font-weight:800;letter-spacing:.3px;color:var(--xp-text);line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${OVERLAY_ID} .xbw-p-home-loc{font-size:11.5px;color:var(--xp-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${OVERLAY_ID} .xbw-p-home-w-chips{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
#${OVERLAY_ID} .xbw-p-home-w-chips button.xbw-p-pill{cursor:pointer;font-family:inherit}
#${OVERLAY_ID} .xbw-p-app-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 10px;padding:6px 2px}
#${OVERLAY_ID} .xbw-p-app-grid.is-five-apps{grid-template-columns:repeat(6,minmax(0,1fr))}
#${OVERLAY_ID} .xbw-p-app-grid.is-five-apps .xbw-p-app-tile{grid-column:span 2}
#${OVERLAY_ID} .xbw-p-app-grid.is-five-apps .xbw-p-app-tile:nth-child(4){grid-column:2/span 2}
#${OVERLAY_ID} .xbw-p-app-grid.is-five-apps .xbw-p-app-tile:nth-child(5){grid-column:4/span 2}
#${OVERLAY_ID} .xbw-p-app-grid.is-seven-apps{grid-template-columns:repeat(8,minmax(0,1fr));gap:14px 6px}
#${OVERLAY_ID} .xbw-p-app-grid.is-seven-apps .xbw-p-app-tile{grid-column:span 2}
#${OVERLAY_ID} .xbw-p-app-grid.is-seven-apps .xbw-p-app-tile:nth-child(5){grid-column:2/span 2}
#${OVERLAY_ID} .xbw-p-app-grid.is-seven-apps .xbw-p-app-tile:nth-child(6){grid-column:4/span 2}
#${OVERLAY_ID} .xbw-p-app-grid.is-seven-apps .xbw-p-app-tile:nth-child(7){grid-column:6/span 2}
#${OVERLAY_ID} .xbw-p-toggle-meta{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
#${OVERLAY_ID} .xbw-p-toggle-title{font-size:12.5px;font-weight:700;color:var(--xp-text);line-height:1.35}
#${OVERLAY_ID} .xbw-p-app-tile{border:none;background:transparent;padding:4px 2px;border-radius:14px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:7px;min-width:0;font-family:inherit;transition:transform .16s cubic-bezier(.22,1,.36,1)}
#${OVERLAY_ID} .xbw-p-app-icon{position:relative;width:58px;height:58px;border-radius:17px;display:flex;align-items:center;justify-content:center;color:#f8fafc;border:1px solid rgba(255,255,255,.22);box-shadow:0 10px 22px rgba(0,0,0,.34),inset 0 1px 0 rgba(255,255,255,.28);backdrop-filter:blur(10px);transition:transform .16s cubic-bezier(.22,1,.36,1),border-color .16s ease}
#${OVERLAY_ID} .xbw-p-app-tile:active{transform:scale(.95)}
#${OVERLAY_ID} .xbw-p-app-tile.is-app-msg .xbw-p-app-icon{background:linear-gradient(145deg,rgba(16,185,129,.86),rgba(5,150,105,.92))}
#${OVERLAY_ID} .xbw-p-app-tile.is-app-contact .xbw-p-app-icon{background:linear-gradient(145deg,rgba(56,189,248,.84),rgba(37,99,235,.9))}
#${OVERLAY_ID} .xbw-p-app-tile.is-app-forum .xbw-p-app-icon{background:linear-gradient(145deg,rgba(139,92,246,.84),rgba(79,70,229,.92))}
#${OVERLAY_ID} .xbw-p-app-tile.is-app-bounty .xbw-p-app-icon{background:linear-gradient(145deg,rgba(249,115,22,.88),rgba(217,119,6,.94))}
#${OVERLAY_ID} .xbw-p-app-tile.is-app-gacha .xbw-p-app-icon{background:linear-gradient(145deg,rgba(245,158,11,.86),rgba(217,119,6,.92))}
#${OVERLAY_ID} .xbw-p-app-tile.is-app-wall .xbw-p-app-icon{background:linear-gradient(145deg,rgba(244,114,182,.84),rgba(219,39,119,.9))}
#${OVERLAY_ID} .xbw-p-app-tile.is-app-set .xbw-p-app-icon{background:linear-gradient(145deg,rgba(71,85,105,.88),rgba(30,41,59,.94))}
#${OVERLAY_ID} .xbw-p-app-badge{position:absolute;top:-5px;right:-5px;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:#ef4444;color:#ffffff;font-size:10.5px;font-weight:800;line-height:17px;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.45);border:1.5px solid rgba(15,23,42,.85)}
#${OVERLAY_ID} .xbw-p-app-label{font-size:12px;font-weight:600;color:var(--xp-text);white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
#${OVERLAY_ID} .xbw-p-shell.has-home-wall .xbw-p-app-label{padding:2px 8px;border-radius:999px;background:rgba(10,15,28,.64);color:#f8fafc;border:1px solid rgba(255,255,255,.12)}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-shell.has-home-wall .xbw-p-app-label{background:rgba(255,255,255,.88);color:#1e293b;border-color:rgba(15,23,42,.1)}
#${OVERLAY_ID} .xbw-p-home-footer{margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;border-radius:14px;background:rgba(15,23,42,.68);border:1px solid rgba(148,163,184,.2);backdrop-filter:blur(10px)}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-home-footer{background:rgba(255,255,255,.84);border-color:rgba(148,163,184,.34)}
#${OVERLAY_ID} .xbw-p-home-wall-tag{font-size:11.5px;color:var(--xp-sub);min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${OVERLAY_ID} .xbw-p-wall-preview{position:relative;height:84px;border-radius:12px;overflow:hidden;border:1px solid var(--xp-card-border);background:linear-gradient(135deg,#0f172a,#1e293b);display:flex;align-items:flex-end;padding:9px 11px}
#${OVERLAY_ID} .xbw-p-wall-preview-meta{position:relative;z-index:1;display:flex;flex-direction:column;gap:2px;min-width:0;max-width:100%}
#${OVERLAY_ID} .xbw-p-wall-preview-name{font-size:12.5px;font-weight:700;color:#f8fafc;text-shadow:0 1px 4px rgba(0,0,0,.78);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${OVERLAY_ID} .xbw-p-wall-preview-sub{font-size:10.5px;color:rgba(226,232,240,.92);text-shadow:0 1px 3px rgba(0,0,0,.78)}
#${OVERLAY_ID} .xbw-p-wall-presets{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
#${OVERLAY_ID} .xbw-p-wall-preset{border:1px solid var(--xp-card-border);background:var(--xp-btn-bg);border-radius:10px;padding:4px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0;color:var(--xp-sub);font-size:10.5px;font-family:inherit;transition:border-color .15s ease,background .15s ease}
#${OVERLAY_ID} .xbw-p-wall-preset.is-active{border-color:#34d399;background:rgba(16,185,129,.14);color:var(--xp-text)}
#${OVERLAY_ID} .xbw-p-wall-thumb{width:100%;height:42px;border-radius:7px;overflow:hidden;display:block;background:linear-gradient(135deg,#0f172a 0%,#1e293b 55%,#064e3b 100%)}
#${OVERLAY_ID} .xbw-p-wall-thumb img{width:100%;height:100%;object-fit:cover;display:block}
#${OVERLAY_ID} .xbw-p-wall-preset-name{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600}
#${OVERLAY_ID} .xbw-p-wall-slider-row{display:flex;align-items:center;gap:8px;min-width:0}
#${OVERLAY_ID} .xbw-p-wall-range{flex:1;min-width:0;accent-color:#34d399;cursor:pointer}
#${OVERLAY_ID} .xbw-p-wall-slider-val{width:40px;text-align:right;font-size:11px;font-weight:700;color:var(--xp-text);font-variant-numeric:tabular-nums;flex:none}
/* Core Resonance v2.0 Altar, Crystal Hover, Starlight Shop & Bounties */
#${OVERLAY_ID} .xbw-p-gacha-subtabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
#${OVERLAY_ID} .xbw-p-gacha-subtab{position:relative;min-height:34px;padding:4px 6px;border-radius:10px;border:1px solid var(--xp-input-border);background:var(--xp-btn-bg);color:var(--xp-sub);font-size:11.5px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px;white-space:nowrap;font-family:inherit}
#${OVERLAY_ID} .xbw-p-gacha-subtab.is-active{border-color:#34d399;background:rgba(16,185,129,.16);color:#a7f3d0}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-gacha-subtab.is-active{border-color:#2b6cb0;background:#e6f2ff;color:#1e40af}
#${OVERLAY_ID} .xbw-p-gacha-dot{min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:#ef4444;color:#fff;font-size:10px;font-weight:800;line-height:16px;text-align:center}
#${OVERLAY_ID} .xbw-p-gacha-stage{border-radius:16px;padding:14px 12px;border:1px solid rgba(56,189,248,.38);background:radial-gradient(circle at 50% 25%,rgba(56,189,248,.18),rgba(10,15,28,.96) 72%);display:flex;flex-direction:column;align-items:center;gap:9px;text-align:center;position:relative;overflow:hidden;color:#f1f5f9}
#${OVERLAY_ID} .xbw-p-gacha-altar-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.48;pointer-events:none;z-index:0}
#${OVERLAY_ID} .xbw-p-gacha-altar-scrim{position:absolute;inset:0;background:radial-gradient(circle at 50% 35%,rgba(8,14,28,.22),rgba(8,12,24,.84) 82%);pointer-events:none;z-index:0}
#${OVERLAY_ID} .xbw-p-gacha-stage > *:not(.xbw-p-gacha-altar-bg):not(.xbw-p-gacha-altar-scrim){position:relative;z-index:1}
#${OVERLAY_ID} .xbw-p-crystal-wrap{position:relative;width:108px;height:108px;display:flex;align-items:center;justify-content:center}
#${OVERLAY_ID} .xbw-p-crystal-img{width:96px;height:96px;object-fit:contain;display:block;filter:drop-shadow(0 0 18px rgba(56,189,248,.58));transition:transform .24s ease,filter .24s ease;animation:xbwCrystalFloat 3.6s ease-in-out infinite}
#${OVERLAY_ID} .xbw-p-crystal-wrap.is-pulsing .xbw-p-crystal-img{animation:xbwCrystalCharge .55s ease-in-out infinite alternate}
@keyframes xbwCrystalFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
@keyframes xbwCrystalCharge{from{transform:scale(.94);filter:drop-shadow(0 0 16px rgba(56,189,248,.6))}to{transform:scale(1.1);filter:drop-shadow(0 0 28px rgba(251,191,36,.92))}}
#${OVERLAY_ID} .xbw-p-gacha-currencies{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px;max-width:100%}
#${OVERLAY_ID} .xbw-p-gacha-star-pill{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;background:rgba(245,158,11,.18);border:1px solid rgba(251,191,36,.44);color:#fde68a;font-size:12px;font-weight:800;font-variant-numeric:tabular-nums}
#${OVERLAY_ID} .xbw-p-gacha-star-pill img,#${OVERLAY_ID} .xbw-p-inline-ico{width:16px;height:16px;object-fit:contain;display:inline-block;vertical-align:middle}
#${OVERLAY_ID} .xbw-p-crystal-mini{width:34px;height:34px;object-fit:contain;display:block;filter:drop-shadow(0 2px 5px rgba(0,0,0,.35))}
#${OVERLAY_ID} .xbw-p-booster-card{border:1px solid var(--xp-input-border);background:var(--xp-btn-bg);border-radius:12px;padding:7px 8px;display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;gap:6px;min-width:0}
#${OVERLAY_ID} .xbw-p-booster-card.is-selected{border-color:#34d399;background:rgba(16,185,129,.14)}
#${OVERLAY_ID} .xbw-p-booster-left,#${OVERLAY_ID} .xbw-p-booster-top{display:flex;align-items:center;gap:7px;min-width:0}
#${OVERLAY_ID} .xbw-p-booster-ico{width:32px;height:32px;object-fit:contain;flex:none}
#${OVERLAY_ID} .xbw-p-booster-name{flex:1;min-width:0;font-size:12.5px;font-weight:700;line-height:1.3;color:var(--xp-text);white-space:normal;overflow-wrap:anywhere;text-align:left}
#${OVERLAY_ID} .xbw-p-booster-bottom{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0}
#${OVERLAY_ID} .xbw-p-booster-stock{font-size:11px;color:var(--xp-sub);white-space:nowrap;font-variant-numeric:tabular-nums}
#${OVERLAY_ID} .xbw-p-scroll.is-gacha > *{flex-shrink:0}
#${OVERLAY_ID} .xbw-p-stepper{display:inline-flex;align-items:center;gap:4px;flex:none}
#${OVERLAY_ID} .xbw-p-step-btn{width:24px;height:24px;border-radius:7px;border:1px solid var(--xp-input-border);background:var(--xp-card-bg);color:var(--xp-text);font-weight:800;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0;line-height:1}
#${OVERLAY_ID} .xbw-p-step-btn:disabled{opacity:.4;cursor:not-allowed}
#${OVERLAY_ID} .xbw-p-step-num{min-width:16px;text-align:center;font-size:12px;font-weight:800;font-variant-numeric:tabular-nums}
#${OVERLAY_ID} .xbw-p-ssr-crest{width:22px;height:22px;object-fit:contain;flex:none;filter:drop-shadow(0 1px 4px rgba(251,191,36,.6))}
#${OVERLAY_ID} .xbw-p-reward-thumb{width:48px;height:48px;border-radius:12px;background:rgba(15,23,42,.55);border:1px solid rgba(148,163,184,.28);display:flex;align-items:center;justify-content:center;flex:none;overflow:hidden;padding:4px}
#${OVERLAY_ID} .xbw-p-reward-thumb img{width:100%;height:100%;object-fit:contain;display:block}
#${OVERLAY_ID} .xbw-p-gacha-pull-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
#${OVERLAY_ID} .xbw-p-pull-btn{min-height:48px;padding:6px 5px;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:11.5px;line-height:1.2;text-align:center;white-space:normal}
#${OVERLAY_ID} .xbw-p-pull-btn small{font-size:10px;opacity:.88;font-weight:600}
#${OVERLAY_ID} .xbw-p-app-badge.is-milestone{background:linear-gradient(135deg,#f59e0b,#ef4444)}
/* Core Resonance v3.0: 3-Pool Switcher, Guest Dual-Form Showcase, Crystal Stock, Wish Slots & Cultivation */
#${OVERLAY_ID} .xbw-p-pool-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
#${OVERLAY_ID} .xbw-p-pool-tab{min-height:42px;padding:6px 6px;border-radius:12px;border:1px solid var(--xp-input-border);background:var(--xp-btn-bg);color:var(--xp-text);font-size:11.5px;font-weight:700;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-align:center;min-width:0;font-family:inherit;white-space:normal;line-height:1.25}
#${OVERLAY_ID} .xbw-p-pool-tab small{font-size:10px;color:var(--xp-sub);font-weight:500}
#${OVERLAY_ID} .xbw-p-pool-tab.is-active{border-color:#34d399;background:rgba(16,185,129,.18);color:#a7f3d0;box-shadow:0 0 0 1px rgba(52,211,153,.3) inset}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-pool-tab.is-active{border-color:#2b6cb0;background:#e6f2ff;color:#1e40af}
#${OVERLAY_ID} .xbw-p-crystal-stocks{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:5px;max-width:100%}
#${OVERLAY_ID} .xbw-p-crystal-stock-pill{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:999px;background:rgba(15,23,42,.58);border:1px solid rgba(148,163,184,.34);color:#e2e8f0;font-size:11px;font-weight:700;font-variant-numeric:tabular-nums}
#${OVERLAY_ID} .xbw-p-guest-showcase{border-radius:14px;padding:10px 12px;border:1px solid rgba(143,199,232,.42);background:linear-gradient(135deg,rgba(15,23,42,.86),rgba(30,41,59,.78));display:flex;flex-direction:column;gap:8px;min-width:0}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-guest-showcase{background:linear-gradient(135deg,#f8fafc,#eff6ff);border-color:rgba(59,130,246,.34)}
#${OVERLAY_ID} .xbw-p-guest-hero{display:flex;align-items:center;gap:11px;min-width:0}
#${OVERLAY_ID} .xbw-p-guest-portrait{width:84px;height:112px;border-radius:12px;overflow:hidden;flex:none;border:1px solid rgba(255,255,255,.22);background:rgba(15,23,42,.6);display:flex;align-items:center;justify-content:center}
#${OVERLAY_ID} .xbw-p-guest-portrait img{width:100%;height:100%;object-fit:cover;object-position:center top;display:block}
#${OVERLAY_ID} .xbw-p-guest-meta{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
#${OVERLAY_ID} .xbw-p-form-toggle-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
#${OVERLAY_ID} .xbw-p-form-pill{min-height:30px;padding:4px 10px;border-radius:999px;border:1px solid var(--xp-input-border);background:var(--xp-btn-bg);color:var(--xp-text);font-size:11.5px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:4px;font-family:inherit;white-space:nowrap}
#${OVERLAY_ID} .xbw-p-form-pill.is-active{border-color:#34d399;background:rgba(16,185,129,.2);color:#a7f3d0}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-form-pill.is-active{border-color:#2b6cb0;background:#dbeafe;color:#1e40af}
#${OVERLAY_ID} .xbw-p-wish-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
#${OVERLAY_ID} .xbw-p-wish-slot{border:1px solid var(--xp-input-border);background:var(--xp-btn-bg);border-radius:12px;padding:7px 9px;display:flex;align-items:center;gap:8px;cursor:pointer;text-align:left;color:var(--xp-text);min-width:0;font-family:inherit}
#${OVERLAY_ID} .xbw-p-wish-slot.is-selected{border-color:#34d399;background:rgba(16,185,129,.16);box-shadow:0 0 0 1px rgba(52,211,153,.3) inset}
#${OVERLAY_ID} .xbw-p-cultivate-drawer{margin-top:6px;padding:9px 10px;border-radius:11px;background:var(--xp-input-bg);border:1px solid var(--xp-card-border);display:flex;flex-direction:column;gap:7px}
#${OVERLAY_ID} .xbw-p-presence-pill{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:700}
#${OVERLAY_ID} .xbw-p-presence-pill.is-active{background:rgba(16,185,129,.18);border:1px solid rgba(52,211,153,.45);color:#6ee7b7}
#${OVERLAY_ID} .xbw-p-presence-pill.is-standby{background:rgba(148,163,184,.14);border:1px solid rgba(148,163,184,.34);color:var(--xp-sub)}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-presence-pill.is-active{color:#047857}
/* v0.19.0 Bounties, Forum Bottom Drawer, Companion Moments, Transfer Pending Ask & Mobile Ergonomics */
#${OVERLAY_ID} .xbw-p-forum-mode-tabs,#${OVERLAY_ID} .xbw-p-bounty-subtabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
#${OVERLAY_ID} .xbw-p-bounty-subtabs{grid-template-columns:repeat(3,minmax(0,1fr))}
#${OVERLAY_ID} .xbw-p-forum-mode-btn,#${OVERLAY_ID} .xbw-p-bounty-tab{min-height:36px;padding:6px 8px;border-radius:10px;border:1px solid var(--xp-input-border);background:var(--xp-btn-bg);color:var(--xp-sub);font-size:12px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px;font-family:inherit;white-space:nowrap}
#${OVERLAY_ID} .xbw-p-forum-mode-btn.is-active,#${OVERLAY_ID} .xbw-p-bounty-tab.is-active{border-color:#34d399;background:rgba(16,185,129,.16);color:#a7f3d0}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-forum-mode-btn.is-active,#${OVERLAY_ID}[data-theme="light"] .xbw-p-bounty-tab.is-active{border-color:#2b6cb0;background:#e6f2ff;color:#1e40af}
#${OVERLAY_ID} .xbw-p-forum-drawer{flex:none;padding:9px 12px;background:var(--xp-head-solid);border-top:1px solid var(--xp-card-border);display:flex;flex-direction:column;gap:7px}
#${OVERLAY_ID} .xbw-p-forum-drawer-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;font-weight:700;color:var(--xp-text)}
#${OVERLAY_ID} .xbw-p-bounty-stage-list{display:flex;flex-direction:column;gap:5px;padding-left:2px}
#${OVERLAY_ID} .xbw-p-bounty-stage{font-size:12px;line-height:1.45;color:var(--xp-text);padding:5px 8px;border-radius:8px;background:var(--xp-input-bg);border-left:2.5px solid #f59e0b}
#${OVERLAY_ID} .xbw-p-bounty-receipt{font-size:11px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:#6ee7b7;background:rgba(16,185,129,.12);border:1px solid rgba(52,211,153,.35);padding:5px 8px;border-radius:8px;word-break:break-all}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-bounty-receipt{color:#047857;background:rgba(16,185,129,.1)}
#${OVERLAY_ID} .xbw-p-moment-card{background:var(--xp-card-bg);border:1px solid var(--xp-card-border);border-radius:14px;padding:11px 12px;display:flex;flex-direction:column;gap:8px;animation:xbwViewFadeIn .18s ease-out}
#${OVERLAY_ID} .xbw-p-moment-head{display:flex;align-items:center;gap:10px;min-width:0}
#${OVERLAY_ID} .xbw-p-moment-likes{padding:5px 8px;border-radius:8px;background:rgba(244,114,182,.09);border:1px solid rgba(244,114,182,.22);font-size:11.5px;color:var(--xp-text);line-height:1.4}
.xbw-p-transfer-btn.is-ask{background:rgba(56,189,248,.22);border-color:rgba(125,211,252,.5);color:#ffffff}
[data-theme="light"] .xbw-p-transfer-btn.is-ask{background:#eff6ff;border-color:#93c5fd;color:#1d4ed8}
@keyframes xbwViewFadeIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}
#${OVERLAY_ID} .xbw-p-body > .xbw-p-scroll{animation:xbwViewFadeIn .16s ease-out}
@media (hover:hover){
  #${OVERLAY_ID} .xbw-p-icon-btn:hover{border-color:rgba(52,211,153,.55);background:rgba(16,185,129,.16)}
  #${OVERLAY_ID} .xbw-p-btn:hover,#${OVERLAY_ID} .xbw-p-btn.is-secondary:hover{border-color:rgba(52,211,153,.55);background:rgba(16,185,129,.16);color:var(--xp-text)}
  #${OVERLAY_ID}[data-theme="light"] .xbw-p-btn.is-secondary:hover{border-color:#3182ce;background:#e6f2ff;color:#1e3a8a}
  #${OVERLAY_ID} .xbw-p-tab:hover{color:var(--xp-text);background:rgba(128,138,152,.08)}
  #${OVERLAY_ID} .xbw-p-list-item:hover{background:rgba(148,163,184,.10)}
  #${OVERLAY_ID}[data-theme="light"] .xbw-p-list-item:hover{background:rgba(15,23,42,.045)}
  #${OVERLAY_ID} .xbw-p-flat-row:hover{background:rgba(148,163,184,.08)}
  #${OVERLAY_ID}[data-theme="light"] .xbw-p-flat-row:hover{background:rgba(15,23,42,.038)}
  #${OVERLAY_ID} .xbw-p-time-pill:hover,.xbw-log-shell .xbw-p-time-pill:hover{background:rgba(74,158,255,.18);color:var(--xp-text)}
  #${OVERLAY_ID} .xbw-p-msg:hover .xbw-p-msg-actions{opacity:1}
  #${OVERLAY_ID} .xbw-p-msg-act:hover{color:#4a9eff;background:rgba(74,158,255,.14)}
  #${OVERLAY_ID} .xbw-p-msg-act.is-del:hover{color:#f87171;background:rgba(239,68,68,.14)}
  #${OVERLAY_ID} .xbw-p-quote:hover{color:var(--xp-text)}
  #${OVERLAY_ID} .xbw-p-plus-tile:hover{background:rgba(74,158,255,.12);color:#4a9eff}
  #${OVERLAY_ID} .xbw-p-app-tile:hover .xbw-p-app-icon{transform:translateY(-2px) scale(1.04);border-color:rgba(52,211,153,.58)}
  #${OVERLAY_ID} .xbw-p-home-pill:hover{color:var(--xp-text);background:rgba(148,163,184,.12)}
  #${OVERLAY_ID} .xbw-p-home-w-chips button.xbw-p-pill:hover{border-color:#34d399}
  #${OVERLAY_ID} .xbw-p-wall-preset:hover{border-color:rgba(52,211,153,.55)}
  #${OVERLAY_ID} .xbw-p-bounty-tab:hover,#${OVERLAY_ID} .xbw-p-forum-mode-btn:hover{border-color:rgba(52,211,153,.48);color:var(--xp-text)}
  #${OVERLAY_ID} .xbw-p-pool-tab:hover,#${OVERLAY_ID} .xbw-p-wish-slot:hover,#${OVERLAY_ID} .xbw-p-form-pill:hover{border-color:rgba(56,189,248,.62);color:var(--xp-text)}
  #${OVERLAY_ID} .xbw-p-sticker-pick:hover{border-color:#34d399;background:rgba(16,185,129,.14);color:var(--xp-text);transform:translateY(-1px)}
  #${OVERLAY_ID} .xbw-p-sticker-pick:hover svg,#${OVERLAY_ID} .xbw-p-sticker-pick:hover img{transform:scale(1.1) translateY(-1px)}
  #${OVERLAY_ID} .xbw-p-sticker-card:hover svg,#${OVERLAY_ID} .xbw-p-sticker-card:hover img,.xbw-inline-sms-card .xbw-p-sticker-card:hover svg,.xbw-inline-sms-card .xbw-p-sticker-card:hover img,.xbw-log-shell .xbw-p-sticker-card:hover svg,.xbw-log-shell .xbw-p-sticker-card:hover img{transform:translateY(-2px) scale(1.05)}
  #${FLOATING_BALL_ID}:hover{transform:scale(1.06);box-shadow:0 8px 24px rgba(52,211,153,.35)}
  .xbw-inline-sms-jump:hover{background:rgba(74,158,255,.22);border-color:rgba(74,158,255,.68)}
  .xbw-log-act-btn:hover{color:#4a9eff;border-color:#4a9eff}
  #${OVERLAY_ID} .xbw-p-tx-quick-btn:hover{border-color:#f59e0b;color:#f59e0b}
  #${OVERLAY_ID} .xbw-p-icon-btn.is-transfer:hover{filter:brightness(1.06)}
  .xbw-p-transfer-btn:hover{background:rgba(255,255,255,.32)}
  .xbw-p-transfer-btn.is-accept:hover{background:#06ad56}
  .xbw-p-transfer-btn.is-ask:hover{background:rgba(56,189,248,.34)}
  [data-theme="light"] .xbw-p-transfer-btn:not(.is-accept):not(.is-ask):hover{background:#fef3e6}
}
@media (hover:none) and (pointer:coarse){
  #${OVERLAY_ID} .xbw-p-shell.has-home-wall .xbw-p-statusbar{backdrop-filter:none;background:rgba(10,15,28,.90)}
  #${OVERLAY_ID}[data-theme="light"] .xbw-p-shell.has-home-wall .xbw-p-statusbar{background:rgba(255,255,255,.94)}
  #${OVERLAY_ID} .xbw-p-home-widget{backdrop-filter:none;background:rgba(15,23,42,.92)}
  #${OVERLAY_ID}[data-theme="light"] .xbw-p-home-widget{background:rgba(255,255,255,.95)}
  #${OVERLAY_ID} .xbw-p-home-footer{backdrop-filter:none;background:rgba(15,23,42,.90)}
  #${OVERLAY_ID}[data-theme="light"] .xbw-p-home-footer{background:rgba(255,255,255,.95)}
  #${OVERLAY_ID} .xbw-p-app-icon{backdrop-filter:none}
}
@media (max-width:768px){
  #${OVERLAY_ID} .xbw-p-compare-btn{display:none!important}
}
@media (max-width:560px){
  #${OVERLAY_ID} .xbw-p-modal-sheet{position:fixed!important;left:0!important;right:0!important;bottom:0!important;top:auto!important;margin:0!important;max-height:76vh;overflow-y:auto;border-radius:18px 18px 0 0!important;z-index:20;box-shadow:0 -10px 32px rgba(0,0,0,.6)!important;padding-bottom:calc(14px + env(safe-area-inset-bottom,0px))}
}
@media (max-width:440px){
  #${OVERLAY_ID} .xbw-p-statusbar{padding:calc(10px + env(safe-area-inset-top,0px)) 10px 9px;gap:6px}
  #${OVERLAY_ID} .xbw-p-sb-left{gap:6px}
  #${OVERLAY_ID} .xbw-p-title{font-size:13.5px}
  #${OVERLAY_ID} .xbw-p-sub{font-size:11px}
  #${OVERLAY_ID} .xbw-p-scroll{padding:11px 10px calc(16px + env(safe-area-inset-bottom,0px));gap:11px}
  #${OVERLAY_ID} .xbw-p-home-scroll{padding:14px 12px calc(18px + env(safe-area-inset-bottom,0px));gap:16px}
  #${OVERLAY_ID} .xbw-p-home-widget{padding:14px;border-radius:18px;gap:11px}
  #${OVERLAY_ID} .xbw-p-home-clock{font-size:20px}
  #${OVERLAY_ID} .xbw-p-app-grid{gap:18px 10px;padding:8px 2px}
  #${OVERLAY_ID} .xbw-p-app-icon{width:60px;height:60px;border-radius:18px}
  #${OVERLAY_ID} .xbw-p-app-label{font-size:12.5px}
  #${OVERLAY_ID} .xbw-p-home-footer{padding:10px 12px;margin-bottom:env(safe-area-inset-bottom,0px)}
  #${OVERLAY_ID} .xbw-p-card{padding:12px;gap:9px}
  #${OVERLAY_ID} .xbw-p-card .xbw-p-item-name{white-space:normal;overflow-wrap:break-word;line-height:1.38}
  #${OVERLAY_ID} .xbw-p-post-body{font-size:14px;line-height:1.6}
  #${OVERLAY_ID} .xbw-p-muted{font-size:12.5px;line-height:1.5}
  #${OVERLAY_ID} .xbw-p-row{flex-wrap:wrap;row-gap:7px}
  #${OVERLAY_ID} .xbw-p-row > span,#${OVERLAY_ID} .xbw-p-row > .xbw-p-muted,#${OVERLAY_ID} .xbw-p-row > .xbw-p-toggle-meta{flex:1 1 160px;min-width:0}
  #${OVERLAY_ID} .xbw-p-inline-row{flex-wrap:wrap;gap:7px}
  #${OVERLAY_ID} .xbw-p-inline-row input,#${OVERLAY_ID} .xbw-p-inline-row select{flex:1 1 170px;min-width:0}
  #${OVERLAY_ID} input[type="text"],#${OVERLAY_ID} input[type="password"],#${OVERLAY_ID} input[type="number"],#${OVERLAY_ID} select,#${OVERLAY_ID} textarea{min-height:44px;font-size:14px}
  #${OVERLAY_ID} .xbw-p-wall-slider-row{min-height:44px;gap:8px}
  #${OVERLAY_ID} .xbw-p-wall-range{height:36px}
  #${OVERLAY_ID} .xbw-p-flush-bar{flex-wrap:wrap;gap:7px;padding:9px 10px}
  #${OVERLAY_ID} .xbw-p-flush-search{padding:9px 10px;gap:6px}
  #${OVERLAY_ID} .xbw-p-flush-search select{width:96px!important}
  #${OVERLAY_ID} .xbw-p-inline-drawer{padding:10px 12px 12px 12px}
  #${OVERLAY_ID} .xbw-p-chat-head{flex-direction:column;align-items:stretch;gap:7px;padding:8px 10px}
  #${OVERLAY_ID} .xbw-p-chat-head-main{flex:none;width:100%;gap:8px}
  #${OVERLAY_ID} .xbw-p-chat-head-acts{width:100%;margin-left:0;gap:6px;flex-wrap:wrap}
  #${OVERLAY_ID} .xbw-p-chat-head-acts .xbw-p-icon-btn{flex:1 1 auto;min-width:48px;padding:0 8px}
  #${OVERLAY_ID} .xbw-p-chat-msgs{padding:12px 10px;gap:12px}
  #${OVERLAY_ID} .xbw-p-msg-col{max-width:84%}
  #${OVERLAY_ID} .xbw-p-msg-sender{font-size:11.5px}
  #${OVERLAY_ID} .xbw-p-bubble{font-size:14.5px;line-height:1.55;padding:10px 13px}
  #${OVERLAY_ID} .xbw-p-composer{padding:9px 10px calc(14px + env(safe-area-inset-bottom,0px));gap:8px}
  #${OVERLAY_ID} textarea.xbw-p-input{min-height:44px;font-size:15px;line-height:1.4;padding:10px 14px;border-radius:22px}
  #${OVERLAY_ID} .xbw-p-sticker-tray{max-height:220px;gap:7px}
  #${OVERLAY_ID} .xbw-p-forum-drawer{padding:10px 10px calc(14px + env(safe-area-inset-bottom,0px));gap:8px}
  #${OVERLAY_ID} .xbw-p-nav.is-home-bar{padding:7px 12px calc(12px + env(safe-area-inset-bottom,0px))}
  #${OVERLAY_ID} .xbw-p-icon-btn,#${OVERLAY_ID} .xbw-p-btn,#${OVERLAY_ID} .xbw-p-tab,#${OVERLAY_ID} .xbw-p-gacha-subtab,#${OVERLAY_ID} .xbw-p-bounty-tab,#${OVERLAY_ID} .xbw-p-forum-mode-btn,.xbw-p-transfer-btn{min-width:44px;min-height:44px}
  #${OVERLAY_ID} .xbw-p-home-pill,#${OVERLAY_ID} .xbw-p-plus-tile,#${OVERLAY_ID} .xbw-p-choice,#${OVERLAY_ID} .xbw-p-step-btn,#${OVERLAY_ID} .xbw-p-pool-tab,#${OVERLAY_ID} .xbw-p-wish-slot,#${OVERLAY_ID} .xbw-p-form-pill{min-width:44px;min-height:44px}
  #${OVERLAY_ID} .xbw-p-home-pill{min-width:96px;padding:6px 26px}
  #${OVERLAY_ID} .xbw-p-msg-act{min-height:36px;padding:4px 8px}
  #${OVERLAY_ID} .xbw-p-row-actions{flex-wrap:wrap}
}
@media (max-width:375px){
  #${OVERLAY_ID} .xbw-p-app-icon{width:54px;height:54px;border-radius:16px}
  #${OVERLAY_ID} .xbw-p-app-grid{gap:14px 8px}
  #${OVERLAY_ID} .xbw-p-app-grid.is-seven-apps{gap:12px 4px}
  #${OVERLAY_ID} .xbw-p-pool-tab{font-size:11px;padding:5px 4px}
  #${OVERLAY_ID} .xbw-p-guest-portrait{width:74px;height:100px}
  #${OVERLAY_ID} .xbw-p-home-clock{font-size:18px}
  #${OVERLAY_ID} .xbw-p-msg-col{max-width:86%}
  #${OVERLAY_ID} .xbw-p-bubble{font-size:14px;padding:9px 12px}
  #${OVERLAY_ID} .xbw-p-sticker-tray{grid-template-columns:repeat(3,minmax(0,1fr))}
  #${OVERLAY_ID} .xbw-p-bounty-subtabs{gap:4px}
  #${OVERLAY_ID} .xbw-p-bounty-tab{font-size:11.5px;padding:6px 4px}
  #${OVERLAY_ID} .xbw-p-grid-3{gap:5px}
  .xbw-p-transfer-card{width:224px;max-width:100%}
  .xbw-p-transfer-actions{flex-wrap:wrap;gap:5px}
  .xbw-p-transfer-btn{font-size:11.5px;padding:4px 6px}
}
@media (prefers-reduced-motion:reduce){
  #${OVERLAY_ID} .xbw-p-crystal-orb.is-pulsing,#${OVERLAY_ID} .xbw-p-crystal-img,#${OVERLAY_ID} .xbw-p-crystal-wrap.is-pulsing .xbw-p-crystal-img,#${OVERLAY_ID} .xbw-p-shell.is-poke-shake,#${OVERLAY_ID} .xbw-p-msg.is-jump-highlight,#${FLOATING_BALL_ID}.is-busy .xbw-p-ball-core,#${OVERLAY_ID} .xbw-p-moment-card,#${OVERLAY_ID} .xbw-p-body > .xbw-p-scroll{animation:none!important}
  #${OVERLAY_ID} .xbw-p-sticker-pick,#${OVERLAY_ID} .xbw-p-sticker-pick svg,#${OVERLAY_ID} .xbw-p-sticker-pick img,#${OVERLAY_ID} .xbw-p-sticker-card svg,#${OVERLAY_ID} .xbw-p-sticker-card img,.xbw-inline-sms-card .xbw-p-sticker-card svg,.xbw-inline-sms-card .xbw-p-sticker-card img,.xbw-log-shell .xbw-p-sticker-card svg,.xbw-log-shell .xbw-p-sticker-card img,#${OVERLAY_ID} .xbw-p-app-tile,#${OVERLAY_ID} .xbw-p-app-icon,#${FLOATING_BALL_ID}{transition:none!important;transform:none!important}
}
`;

  // =========================================================================
  // 5. SECURITY, PREFS, GAME TIME (YYYY-MM-DD HH:mm), FNV-1a PALETTES & STATE
  // =========================================================================
  function resolvePhoneMediaSrc(raw) {
    const clean = sanitizeAssetUrl(raw);
    if (!clean) return '';
    try {
      const cached = HOST.__XBW_MEDIA_CACHE__?.getSyncUrl?.(clean);
      if (typeof cached === 'string' && cached.startsWith('blob:')) return cached;
    } catch {}
    return clean;
  }

  function sanitizeAssetUrl(raw) {
    const text = safeText(raw).trim();
    if (!text || text.length > 2048 || /[\s\r\n\t<>]/.test(text)) return '';
    if (/^(?:javascript|vbscript|data|blob|file):/i.test(text)) return '';
    if (text.startsWith('/') && !text.startsWith('//')) return text;
    try {
      const parsed = new URL(text);
      return ['https:', 'http:'].includes(parsed.protocol) ? parsed.href : '';
    } catch {
      return '';
    }
  }

  function sanitizeApiBaseUrl(raw) {
    const text = safeText(raw).trim().replace(/\/+$/, '');
    if (!text || text.length > 1024 || /[\s\r\n\t<>]/.test(text)) return '';
    try {
      const parsed = new URL(text);
      return ['https:', 'http:'].includes(parsed.protocol) ? parsed.href.replace(/\/+$/, '') : '';
    } catch {
      return '';
    }
  }

  function normalizeSavedBallPos(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const left = Number(raw.left);
    const top = Number(raw.top);
    if (!Number.isFinite(left) || !Number.isFinite(top)) return null;
    return { left: Math.round(left), top: Math.round(top) };
  }

  function defaultPhonePrefs() {
    return {
      theme: 'dark', // 'dark' | 'light'
      floatingBallEnabled: true,
      floatingCompareMode: false,
      ballPos: null,
      ballPosDesktop: null,
      ballPosMobile: null,
      logDefaultCollapsed: true,
    };
  }

  function loadPhonePrefs() {
    const base = defaultPhonePrefs();
    try {
      const parsed = JSON.parse(HOST.localStorage.getItem(PREFS_STORAGE_KEY) || '{}');
      if (parsed && typeof parsed === 'object') {
        const legacyPos = normalizeSavedBallPos(parsed.ballPos);
        return {
          theme: parsed.theme === 'light' ? 'light' : 'dark',
          floatingBallEnabled: parsed.floatingBallEnabled !== false,
          floatingCompareMode: parsed.floatingCompareMode === true,
          ballPos: legacyPos,
          ballPosDesktop: normalizeSavedBallPos(parsed.ballPosDesktop) || legacyPos,
          ballPosMobile: normalizeSavedBallPos(parsed.ballPosMobile),
          logDefaultCollapsed: parsed.logDefaultCollapsed !== false,
        };
      }
    } catch {}
    return base;
  }

  function savePhonePrefs(next, { silentSync = false } = {}) {
    phonePrefs = { ...defaultPhonePrefs(), ...(next || {}) };
    phonePrefs.theme = phonePrefs.theme === 'light' ? 'light' : 'dark';
    phonePrefs.floatingBallEnabled = phonePrefs.floatingBallEnabled !== false;
    phonePrefs.floatingCompareMode = phonePrefs.floatingCompareMode === true;
    phonePrefs.logDefaultCollapsed = phonePrefs.logDefaultCollapsed !== false;
    phonePrefs.ballPos = normalizeSavedBallPos(phonePrefs.ballPos);
    phonePrefs.ballPosDesktop = normalizeSavedBallPos(phonePrefs.ballPosDesktop);
    phonePrefs.ballPosMobile = normalizeSavedBallPos(phonePrefs.ballPosMobile);
    try {
      HOST.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(phonePrefs));
    } catch {}
    if (!silentSync && typeof scheduleHostConfigSync === 'function') {
      scheduleHostConfigSync();
    }
    return phonePrefs;
  }

  function isFloatingCompareMode() {
    return Boolean(phonePrefs?.floatingCompareMode === true);
  }

  function setFloatingCompareMode(enabled) {
    savePhonePrefs({ ...phonePrefs, floatingCompareMode: Boolean(enabled) });
    if (uiState.open) {
      syncOverlayViewport();
      renderPhone();
    }
    return isFloatingCompareMode();
  }

  /** Validate Canvas-compressed raster image data URLs strictly (never SVG/HTML). */
  function sanitizeLocalDataImageUrl(raw) {
    const text = safeText(raw).trim();
    if (!text || text.length > 750000 || /[\s\r\n\t<>'"]/.test(text)) return '';
    return /^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/i.test(text) ? text : '';
  }

  function defaultWallpaperSpec(scope = 'desktop') {
    return {
      mode: 'default',
      presetId: 'default',
      url: '',
      dataUrl: '',
      dim: scope === 'chat' ? 56 : 42,
      blur: scope === 'chat' ? 2 : 0,
    };
  }

  function normalizeWallpaperSpec(raw, { scope = 'desktop' } = {}) {
    const base = defaultWallpaperSpec(scope);
    if (!raw || typeof raw !== 'object') return base;
    const dim = clamp(Math.round(Number.isFinite(Number(raw.dim)) ? Number(raw.dim) : base.dim), 0, 88);
    const blur = clamp(Math.round(Number.isFinite(Number(raw.blur)) ? Number(raw.blur) : base.blur), 0, 16);
    const rawMode = safeText(raw.mode).trim().toLowerCase();
    if (rawMode === 'avatar' && scope === 'chat') {
      return { mode: 'avatar', presetId: '', url: '', dataUrl: '', dim, blur };
    }
    if (rawMode === 'preset') {
      const presetId = safeText(raw.presetId).trim();
      const preset = PHONE_WALLPAPER_PRESET_MAP[presetId];
      if (preset && preset.url) {
        return { mode: 'preset', presetId, url: preset.url, dataUrl: '', dim, blur };
      }
      return { ...base, dim, blur };
    }
    if (rawMode === 'url') {
      const cleanUrl = sanitizeAssetUrl(raw.url);
      if (cleanUrl) {
        return { mode: 'url', presetId: '', url: cleanUrl, dataUrl: '', dim, blur };
      }
      return { ...base, dim, blur };
    }
    if (rawMode === 'upload') {
      const cleanData = sanitizeLocalDataImageUrl(raw.dataUrl);
      if (cleanData) {
        return { mode: 'upload', presetId: '', url: '', dataUrl: cleanData, dim, blur };
      }
      return { ...base, dim, blur };
    }
    return { ...base, dim, blur };
  }

  function loadWallpaperStore() {
    const fallback = { desktop: defaultWallpaperSpec('desktop'), chats: {} };
    try {
      const parsed = JSON.parse(HOST.localStorage.getItem(WALLPAPER_STORAGE_KEY) || '{}');
      if (!parsed || typeof parsed !== 'object') return fallback;
      const chats = {};
      if (parsed.chats && typeof parsed.chats === 'object') {
        Object.entries(parsed.chats).forEach(([rawKey, spec]) => {
          const key = safeText(rawKey).trim();
          if (!key) return;
          const norm = normalizeWallpaperSpec(spec, { scope: 'chat' });
          if (norm.mode !== 'default') chats[key] = norm;
        });
      }
      return {
        desktop: normalizeWallpaperSpec(parsed.desktop, { scope: 'desktop' }),
        chats,
      };
    } catch {
      return fallback;
    }
  }

  let wallpaperStore = loadWallpaperStore();

  function persistWallpaperStore(nextStore) {
    try {
      HOST.localStorage.setItem(WALLPAPER_STORAGE_KEY, JSON.stringify(nextStore));
      wallpaperStore = nextStore;
      return { ok: true };
    } catch (err) {
      const isQuota = Boolean(
        err?.name === 'QuotaExceededError'
        || err?.name === 'NS_ERROR_DOM_QUOTA_REACHED'
        || Number(err?.code) === 22
        || Number(err?.code) === 1014
        || /quota/i.test(safeText(err?.message)),
      );
      return {
        ok: false,
        quotaExceeded: isQuota,
        error: isQuota
          ? '本地存储空间已满，请先清理部分自定义壁纸或改用图片外链 URL。'
          : safeText(err?.message || '壁纸保存失败'),
      };
    }
  }

  function getDesktopWallpaper() {
    return { ...normalizeWallpaperSpec(wallpaperStore?.desktop, { scope: 'desktop' }) };
  }

  function saveDesktopWallpaper(nextSpec) {
    const normalized = normalizeWallpaperSpec(nextSpec, { scope: 'desktop' });
    const nextStore = {
      desktop: normalized,
      chats: { ...(wallpaperStore?.chats || {}) },
    };
    const res = persistWallpaperStore(nextStore);
    return { ...res, wallpaper: getDesktopWallpaper() };
  }

  function resetDesktopWallpaper() {
    return saveDesktopWallpaper(defaultWallpaperSpec('desktop'));
  }

  function getChatWallpaper(chatKey) {
    const key = safeText(chatKey).trim();
    const stored = key ? wallpaperStore?.chats?.[key] : null;
    return stored ? { ...normalizeWallpaperSpec(stored, { scope: 'chat' }) } : defaultWallpaperSpec('chat');
  }

  function saveChatWallpaper(chatKey, nextSpec) {
    const key = safeText(chatKey).trim();
    if (!key) return { ok: false, error: '无效会话标识', wallpaper: defaultWallpaperSpec('chat') };
    const normalized = normalizeWallpaperSpec(nextSpec, { scope: 'chat' });
    const nextChats = { ...(wallpaperStore?.chats || {}) };
    if (normalized.mode === 'default') delete nextChats[key];
    else nextChats[key] = normalized;
    const nextStore = {
      desktop: getDesktopWallpaper(),
      chats: nextChats,
    };
    const res = persistWallpaperStore(nextStore);
    return { ...res, wallpaper: getChatWallpaper(key) };
  }

  function clearChatWallpaper(chatKey) {
    return saveChatWallpaper(chatKey, defaultWallpaperSpec('chat'));
  }

  /** Compress a local image file on an offscreen Canvas (<= 720px max edge) into WebP/JPEG data URL. */
  function compressImageFileToDataUrl(file, maxEdge = 720) {
    return new Promise((resolve, reject) => {
      if (!file || (file.type && !/^image\//i.test(file.type))) {
        reject(new Error('请选择 PNG / JPG / WebP 等图片文件。'));
        return;
      }
      const Reader = HOST.FileReader || (typeof FileReader !== 'undefined' ? FileReader : null);
      const ImgCtor = HOST.Image || (typeof Image !== 'undefined' ? Image : null);
      if (!Reader || !ImgCtor) {
        reject(new Error('当前运行环境不支持本地图片读取。'));
        return;
      }
      const reader = new Reader();
      reader.onerror = () => reject(new Error('读取本地图片失败。'));
      reader.onload = () => {
        const rawSrc = safeText(reader.result);
        if (!rawSrc) {
          reject(new Error('读取图片内容为空。'));
          return;
        }
        const img = new ImgCtor();
        img.onerror = () => reject(new Error('图片解码失败，请更换文件后重试。'));
        img.onload = () => {
          try {
            const nw = Number(img.naturalWidth || img.width || 0);
            const nh = Number(img.naturalHeight || img.height || 0);
            if (!nw || !nh) {
              reject(new Error('图片尺寸无效。'));
              return;
            }
            const encodeAt = (edge, quality) => {
              const scale = Math.min(1, edge / Math.max(nw, nh));
              const tw = Math.max(1, Math.round(nw * scale));
              const th = Math.max(1, Math.round(nh * scale));
              const canvas = DOC.createElement('canvas');
              canvas.width = tw;
              canvas.height = th;
              const ctx = canvas.getContext?.('2d');
              if (!ctx) return '';
              ctx.drawImage(img, 0, 0, tw, th);
              let out = '';
              try { out = canvas.toDataURL('image/webp', quality); } catch {}
              if (!out || !out.startsWith('data:image/webp')) {
                try { out = canvas.toDataURL('image/jpeg', quality); } catch {}
              }
              return out;
            };
            let encoded = encodeAt(maxEdge, 0.82);
            if (encoded.length > 520000) encoded = encodeAt(Math.min(maxEdge, 540), 0.68);
            if (encoded.length > 680000) encoded = encodeAt(420, 0.56);
            const safeData = sanitizeLocalDataImageUrl(encoded);
            if (!safeData) {
              reject(new Error('图片压缩后仍超出体积上限，请换用更小的图片或外链 URL。'));
              return;
            }
            resolve(safeData);
          } catch (err) {
            reject(err);
          }
        };
        img.src = rawSrc;
      };
      reader.readAsDataURL(file);
    });
  }

  function fnv1aHash(str) {
    let h = 2166136261;
    const s = safeText(str);
    for (let i = 0; i < s.length; i += 1) {
      h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    }
    return h >>> 0;
  }

  const XBW_SCENE_PALETTES = Object.freeze([
    ['#1d2a44', '#5b8def', '#93c5fd', '#38bdf8'], // Cloud Sea Dawn
    ['#1b2e26', '#22c55e', '#34d399', '#67e8f9'], // Gormott Plains
    ['#26203c', '#8b5cf6', '#c084fc', '#60a5fa'], // Uraya Bioluminescence
    ['#332420', '#fb923c', '#f59e0b', '#fca5a5'], // Torna Sunset
    ['#192f34', '#14b8a6', '#38bdf8', '#22d3ee'], // Eryth Sea Aurora
    ['#2f2136', '#f59e0b', '#fb7185', '#f472b6'], // Temperantia Dusk
    ['#1e2738', '#6366f1', '#38bdf8', '#818cf8'], // Origin Sapphire
    ['#31212f', '#ec4899', '#a855f7', '#fb7185'], // Leftherian Mist
    ['#1d2c36', '#0ea5e9', '#2dd4bf', '#93c5fd'], // Mira Primordia
    ['#2d2822', '#d97706', '#fbbf24', '#f472b6'], // Elysium Gold
  ]);

  function computeSceneStyleProps(seedKey) {
    const seed = fnv1aHash(seedKey);
    const pal = XBW_SCENE_PALETTES[seed % XBW_SCENE_PALETTES.length];
    return {
      base: pal[0],
      c1: pal[1],
      c2: pal[2],
      c3: pal[3],
      x1: `${15 + (seed % 30)}%`,
      y1: `${16 + ((seed >>> 5) % 28)}%`,
      x2: `${62 + ((seed >>> 10) % 28)}%`,
      y2: `${58 + ((seed >>> 15) % 30)}%`,
      x3: `${34 + ((seed >>> 20) % 34)}%`,
      y3: `${38 + ((seed >>> 24) % 30)}%`,
    };
  }

  function isLeapYear(y) {
    return (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0);
  }

  function daysInMonth(y, m) {
    const tbl = [0, 31, isLeapYear(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return tbl[m] || 30;
  }

  function daysBeforeYear(y) {
    const prev = y - 1;
    return prev * 365 + Math.floor(prev / 4) - Math.floor(prev / 100) + Math.floor(prev / 400);
  }

  function parseXbwGameTime(timeStr, fallbackDateStr = '') {
    const s = safeText(timeStr).trim();
    if (!s) return null;
    const fullM = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?$/);
    if (fullM) {
      const year = parseInt(fullM[1], 10);
      const month = parseInt(fullM[2], 10);
      const day = parseInt(fullM[3], 10);
      const hasClock = fullM[4] !== undefined && fullM[5] !== undefined;
      const hour = hasClock ? parseInt(fullM[4], 10) : 0;
      const minute = hasClock ? parseInt(fullM[5], 10) : 0;
      if (year < 1 || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month) || hour > 23 || minute > 59) {
        return null;
      }
      let dayOfYear = day;
      for (let m = 1; m < month; m += 1) dayOfYear += daysInMonth(year, m);
      const totalDays = daysBeforeYear(year) + dayOfYear;
      const totalMinutes = totalDays * 1440 + hour * 60 + minute;
      const hhmm = hasClock ? `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}` : '';
      const dateStr = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return {
        year, month, day, hour, minute, hasDate: true, hasClock,
        hhmm, dateStr, fullStr: hhmm ? `${dateStr} ${hhmm}` : dateStr,
        totalDays, totalMinutes, raw: s,
      };
    }
    const clockM = s.match(/^(\d{1,2}):(\d{2})$/);
    if (clockM) {
      const hour = parseInt(clockM[1], 10);
      const minute = parseInt(clockM[2], 10);
      if (hour > 23 || minute > 59) return null;
      const base = fallbackDateStr ? parseXbwGameTime(fallbackDateStr) : null;
      const hhmm = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
      if (base && base.hasDate) {
        const totalMinutes = base.totalDays * 1440 + hour * 60 + minute;
        return {
          year: base.year, month: base.month, day: base.day, hour, minute,
          hasDate: true, hasClock: true, hhmm, dateStr: base.dateStr,
          fullStr: `${base.dateStr} ${hhmm}`, totalDays: base.totalDays, totalMinutes, raw: s,
        };
      }
      return {
        year: 0, month: 0, day: 0, hour, minute,
        hasDate: false, hasClock: true, hhmm, dateStr: '',
        fullStr: hhmm, totalDays: 0, totalMinutes: hour * 60 + minute, raw: s,
      };
    }
    return null;
  }

  function advanceXbwGameTime(baseStr, deltaMinutes = 1) {
    const p = parseXbwGameTime(baseStr);
    const delta = Math.trunc(Number(deltaMinutes) || 0);
    if (!p || !delta) return p ? p.fullStr : safeText(baseStr);
    if (!p.hasDate) {
      const tot = ((p.totalMinutes + delta) % 1440 + 1440) % 1440;
      return `${String(Math.floor(tot / 60)).padStart(2, '0')}:${String(tot % 60).padStart(2, '0')}`;
    }
    let y = p.year;
    let m = p.month;
    let d = p.day;
    let mins = p.hour * 60 + p.minute + delta;
    while (mins >= 1440) {
      mins -= 1440;
      d += 1;
      const dim = daysInMonth(y, m);
      if (d > dim) {
        d = 1;
        m += 1;
        if (m > 12) { m = 1; y += 1; }
      }
    }
    while (mins < 0) {
      mins += 1440;
      d -= 1;
      if (d < 1) {
        m -= 1;
        if (m < 1) { m = 12; y = Math.max(1, y - 1); }
        d = daysInMonth(y, m);
      }
    }
    const hh = String(Math.floor(mins / 60)).padStart(2, '0');
    const mm = String(mins % 60).padStart(2, '0');
    return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')} ${hh}:${mm}`;
  }

  function formatShortGameTime(parsed, nowParsed) {
    if (!parsed) return '';
    if (!parsed.hasDate) return parsed.hhmm || parsed.raw;
    const clockPart = parsed.hhmm ? ` ${parsed.hhmm}` : '';
    if (nowParsed && nowParsed.hasDate) {
      const diffDays = nowParsed.totalDays - parsed.totalDays;
      if (diffDays === 0) return parsed.hhmm || `${String(parsed.month).padStart(2, '0')}-${String(parsed.day).padStart(2, '0')}`;
      if (diffDays === 1) return `昨天${clockPart}`;
      if (diffDays >= 2 && diffDays <= 6) return `${diffDays}天前${clockPart}`;
      if (parsed.year === nowParsed.year && diffDays > 6) {
        return `${String(parsed.month).padStart(2, '0')}-${String(parsed.day).padStart(2, '0')}${clockPart}`;
      }
    }
    return parsed.fullStr;
  }

  function shouldShowTimeDivider(lastShownParsed, prevParsed, curParsed, msgsSinceDivider) {
    if (!curParsed) return false;
    if (!lastShownParsed || !prevParsed) return true;
    if (curParsed.hasDate && lastShownParsed.hasDate) {
      if (lastShownParsed.totalDays !== curParsed.totalDays || (prevParsed.hasDate && prevParsed.totalDays !== curParsed.totalDays)) {
        return true;
      }
    }
    if (!prevParsed.hasClock || !curParsed.hasClock || !lastShownParsed.hasClock) {
      return prevParsed.raw !== curParsed.raw;
    }
    const stepDiff = Math.abs(curParsed.totalMinutes - prevParsed.totalMinutes);
    if (stepDiff >= 3) return true;
    const anchorDiff = Math.abs(curParsed.totalMinutes - lastShownParsed.totalMinutes);
    if (anchorDiff >= 5 && msgsSinceDivider >= 3) return true;
    if (msgsSinceDivider >= 16) return true;
    return false;
  }

  function nowLabel() {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  function currentGameTimeLabel(stat = null) {
    const s = stat || getLiveStatData();
    const raw = safeText(s?.世界?.时间点 || '').trim();
    const parsed = parseXbwGameTime(raw);
    if (parsed && parsed.hasDate) return parsed.fullStr;
    const d = new Date();
    const yyyy = String(d.getFullYear()).padStart(4, '0');
    const mo = String(d.getMonth() + 1).padStart(2, '0');
    const da = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mo}-${da} ${nowLabel()}`;
  }

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function liveContext() {
    try {
      return HOST.SillyTavern?.getContext?.() || globalThis.SillyTavern?.getContext?.() || null;
    } catch {
      return null;
    }
  }

  function consoleBridge() {
    return HOST.__XBW_CONSOLE__ || globalThis.__XBW_CONSOLE__ || null;
  }

  function helperHost() {
    const candidates = [globalThis, window, HOST];
    for (const target of candidates) {
      if (target?.TavernHelper) return target.TavernHelper;
      if (typeof target?.generateRaw === 'function' || typeof target?.generate === 'function') return target;
    }
    return null;
  }

  function currentChatKey() {
    try {
      const fromConsole = consoleBridge()?.currentChatKey?.();
      if (fromConsole) return String(fromConsole);
    } catch {}
    const ctx = liveContext();
    return String(ctx?.chatId || ctx?.chat_id || ctx?.characterId || 'default-chat');
  }

  function getLiveStatData() {
    try {
      const snap = consoleBridge()?.getMvuSnapshot?.();
      if (snap?.data?.stat_data && typeof snap.data.stat_data === 'object') return snap.data.stat_data;
    } catch {}
    try {
      const cached = consoleBridge()?.getStatusStateForCurrentChat?.();
      if (cached && typeof cached === 'object' && Object.keys(cached).length) return cached;
    } catch {}
    try {
      const ctx = liveContext();
      const chat = Array.isArray(ctx?.chat) ? ctx.chat : [];
      for (let i = chat.length - 1; i >= 0; i -= 1) {
        const msg = chat[i];
        if (!msg || msg.is_system) continue;
        const sw = Number(msg.swipe_id ?? 0);
        const slot = Array.isArray(msg.variables) ? msg.variables[sw] : msg.variables;
        if (slot?.stat_data && typeof slot.stat_data === 'object') return slot.stat_data;
      }
      const metaStat = (ctx?.chatMetadata ?? ctx?.chat_metadata)?.variables?.stat_data;
      if (metaStat && typeof metaStat === 'object') return metaStat;
    } catch {}
    return {};
  }

  function activeWorkId(stat = null) {
    const s = stat || getLiveStatData();
    const raw = safeText(s?.世界?.作品ID || s?.世界?.大版本 || 'xb2').toLowerCase();
    try {
      const resolved = consoleBridge()?.resolveWorkId?.(raw);
      if (resolved) return resolved;
    } catch {}
    if (/xb1|异度之刃1|异度神剑1/.test(raw)) return 'xb1';
    if (/xb3|异度之刃3|异度神剑3/.test(raw)) return 'xb3';
    if (/xbx|异度之刃x|异度神剑x/.test(raw)) return 'xbx';
    if (/torna|黄金国|伊拉/.test(raw)) return 'torna';
    if (/fc|相连的未来/.test(raw)) return 'fc';
    if (/fr|崭新的未来/.test(raw)) return 'fr';
    return 'xb2';
  }

  function activeChapter(stat = null) {
    const s = stat || getLiveStatData();
    return Math.max(1, Math.trunc(Number(s?.世界?.章节号) || 1));
  }

  function normalizeModelList(raw) {
    const arr = Array.isArray(raw) ? raw : [];
    const seen = new Set();
    const out = [];
    for (const item of arr) {
      let id = '';
      if (typeof item === 'string') id = item.trim();
      else if (item && typeof item === 'object') {
        id = safeText(item.id || item.model || item.name).trim();
      }
      id = id.replace(/^models\//i, '').trim();
      if (!id || seen.has(id)) continue;
      seen.add(id);
      out.push(id);
      if (out.length >= 400) break;
    }
    return out;
  }

  function normalizeCustomApiProfile(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const name = safeText(raw.name).trim().slice(0, 48);
    if (!name) return null;
    const sourceRaw = safeText(raw.source || raw.customSource || 'openai').trim().toLowerCase();
    const source = ['openai', 'claude', 'openrouter', 'custom'].includes(sourceRaw) ? sourceRaw : 'openai';
    return {
      id: safeText(raw.id).trim() || `apip_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      source,
      apiUrl: sanitizeApiBaseUrl(raw.apiUrl ?? raw.customApiUrl ?? ''),
      apiKey: safeText(raw.apiKey ?? raw.customApiKey ?? '').trim(), // Stored ONLY in localStorage!
      model: safeText(raw.model ?? raw.customModel ?? '').trim(),
      modelList: normalizeModelList(raw.modelList),
      updatedAt: Number(raw.updatedAt) || Date.now(),
    };
  }

  function normalizeCustomApiProfiles(list) {
    const arr = Array.isArray(list) ? list : [];
    const seenIds = new Set();
    const out = [];
    for (const item of arr) {
      const p = normalizeCustomApiProfile(item);
      if (!p || seenIds.has(p.id)) continue;
      seenIds.add(p.id);
      out.push(p);
      if (out.length >= 30) break;
    }
    return out;
  }

  function defaultApiSettings() {
    return {
      mode: 'raw_main', // 'raw_main' | 'preset_main' | 'custom_api'
      presetName: 'in_use',
      customSource: 'openai',
      customApiUrl: '',
      customApiKey: '', // Stored ONLY in localStorage & optional user-owned SillyTavern host sync; NEVER in chatMetadata or worldbook!
      customModel: '',
      customModelList: [],
      customProfiles: [], // Stored ONLY in localStorage & optional user-owned SillyTavern host sync; NEVER in chatMetadata or worldbook!
      activeCustomProfileId: '',
      customStylePrompt: '用角色本人自然口语分条发短消息，贴合当下剧情进度与关系分寸，轻松时偶尔穿插表情包。',
      autoTriggerFromStory: true,
      autoSyncChatToStory: true,
      inlineStoryCards: true,
      gachaEnabled: true,
      gachaDefaultV20Applied: true,
      skipGachaAnimation: false,
      maxContextMessages: 4,
      syncEnabled: true,
      syncIncludeApiKeys: true,
      updatedAt: 0,
    };
  }

  function loadApiSettings() {
    const base = defaultApiSettings();
    try {
      const parsed = JSON.parse(HOST.localStorage.getItem(API_STORAGE_KEY) || '{}');
      if (parsed && typeof parsed === 'object') {
        const merged = { ...base, ...parsed };
        merged.customModelList = normalizeModelList(merged.customModelList);
        merged.customProfiles = normalizeCustomApiProfiles(merged.customProfiles);
        merged.activeCustomProfileId = merged.customProfiles.some(p => p.id === merged.activeCustomProfileId)
          ? merged.activeCustomProfileId
          : '';
        // One-time migration for pre-v0.20.0 configs that saved gachaEnabled:false as the old default
        const v20Migrated = parsed.gachaDefaultV20Applied === true;
        merged.gachaEnabled = v20Migrated ? (merged.gachaEnabled !== false) : true;
        merged.gachaDefaultV20Applied = true;
        merged.syncEnabled = merged.syncEnabled !== false;
        merged.syncIncludeApiKeys = merged.syncIncludeApiKeys !== false;
        merged.updatedAt = Number(merged.updatedAt) || 0;
        return merged;
      }
    } catch {}
    return base;
  }

  function saveApiSettings(next, { silentSync = false } = {}) {
    apiSettings = { ...defaultApiSettings(), ...(next || {}) };
    apiSettings.customModelList = normalizeModelList(apiSettings.customModelList);
    apiSettings.customProfiles = normalizeCustomApiProfiles(apiSettings.customProfiles);
    apiSettings.activeCustomProfileId = apiSettings.customProfiles.some(p => p.id === apiSettings.activeCustomProfileId)
      ? apiSettings.activeCustomProfileId
      : '';
    apiSettings.gachaEnabled = apiSettings.gachaEnabled !== false;
    apiSettings.gachaDefaultV20Applied = next?.gachaDefaultV20Applied !== false;
    apiSettings.syncEnabled = apiSettings.syncEnabled !== false;
    apiSettings.syncIncludeApiKeys = apiSettings.syncIncludeApiKeys !== false;
    if (!apiSettings.gachaEnabled && typeof uiState === 'object' && uiState && uiState.activeTab === 'gacha') {
      uiState.activeTab = 'home';
    }
    if (!silentSync) apiSettings.updatedAt = Date.now();
    try {
      HOST.localStorage.setItem(API_STORAGE_KEY, JSON.stringify(apiSettings));
    } catch {}
    if (phoneState) {
      const wantInline = apiSettings.inlineStoryCards !== false;
      if (phoneState.mainlineInlineEnabled !== wantInline) {
        phoneState.mainlineInlineEnabled = wantInline;
        savePhoneState();
      }
    }
    if (!silentSync && typeof scheduleHostConfigSync === 'function') {
      scheduleHostConfigSync();
    }
    return apiSettings;
  }

  function isGachaEnabled() {
    return apiSettings?.gachaEnabled === true;
  }

  function setGachaEnabled(enabled) {
    const nextEnabled = enabled === true;
    saveApiSettings({ ...apiSettings, gachaEnabled: nextEnabled, gachaDefaultV20Applied: true });
    if (nextEnabled) {
      scanGachaMilestones();
    } else if (uiState.activeTab === 'gacha') {
      uiState.activeTab = 'home';
    }
    updateFloatingBallUi();
    if (uiState.open) renderPhone();
    return nextEnabled;
  }

  function saveCustomApiProfile({ id = '', name, source, apiUrl, apiKey, model, modelList } = {}) {
    const cleanName = safeText(name).trim().slice(0, 48);
    if (!cleanName) throw new Error('请先输入预设方案名称。');
    const rawUrl = safeText(apiUrl).trim();
    const cleanUrl = sanitizeApiBaseUrl(rawUrl);
    if (rawUrl && !cleanUrl) throw new Error('API 地址必须是合法的 http:// 或 https:// 地址。');
    const cleanSource = ['openai', 'claude', 'openrouter', 'custom'].includes(safeText(source).trim().toLowerCase())
      ? safeText(source).trim().toLowerCase()
      : (apiSettings.customSource || 'openai');
    const cleanKey = safeText(apiKey).trim();
    const cleanModel = safeText(model).trim();
    const cleanModels = normalizeModelList(modelList ?? apiSettings.customModelList);
    const profiles = [...(apiSettings.customProfiles || [])];
    const targetIdx = id
      ? profiles.findIndex(p => p.id === id)
      : profiles.findIndex(p => p.name === cleanName);
    const profileObj = normalizeCustomApiProfile({
      id: targetIdx >= 0 ? profiles[targetIdx].id : '',
      name: cleanName,
      source: cleanSource,
      apiUrl: cleanUrl,
      apiKey: cleanKey,
      model: cleanModel,
      modelList: cleanModels,
      updatedAt: Date.now(),
    });
    if (targetIdx >= 0) profiles[targetIdx] = profileObj;
    else profiles.unshift(profileObj);
    saveApiSettings({
      ...apiSettings,
      customSource: profileObj.source,
      customApiUrl: profileObj.apiUrl,
      customApiKey: profileObj.apiKey,
      customModel: profileObj.model,
      customModelList: profileObj.modelList,
      customProfiles: profiles,
      activeCustomProfileId: profileObj.id,
    });
    return profileObj;
  }

  function applyCustomApiProfile(profileId) {
    const cleanId = safeText(profileId).trim();
    const found = (apiSettings.customProfiles || []).find(p => p.id === cleanId);
    if (!found) return null;
    saveApiSettings({
      ...apiSettings,
      customSource: found.source,
      customApiUrl: found.apiUrl,
      customApiKey: found.apiKey,
      customModel: found.model,
      customModelList: normalizeModelList(found.modelList),
      activeCustomProfileId: found.id,
    });
    return found;
  }

  function deleteCustomApiProfile(profileId) {
    const cleanId = safeText(profileId).trim();
    const before = apiSettings.customProfiles || [];
    const next = before.filter(p => p.id !== cleanId);
    if (next.length === before.length) return false;
    saveApiSettings({
      ...apiSettings,
      customProfiles: next,
      activeCustomProfileId: apiSettings.activeCustomProfileId === cleanId ? '' : apiSettings.activeCustomProfileId,
    });
    return true;
  }

  async function fetchCustomModelList({ apiUrl = '', apiKey = '', source = '' } = {}) {
    const rawUrl = safeText(apiUrl || apiSettings.customApiUrl).trim();
    const cleanUrl = sanitizeApiBaseUrl(rawUrl);
    if (!cleanUrl) {
      throw new Error('请先填写合法的 API Base URL（http:// 或 https://）。');
    }
    const cleanKey = safeText(apiKey !== '' ? apiKey : apiSettings.customApiKey).trim();
    const cleanSource = safeText(source || apiSettings.customSource || 'openai').trim().toLowerCase();

    // 1. Prefer TavernHelper.getModelList (proxies through SillyTavern backend to avoid browser CORS errors)
    const getModelListFn = globalThis.getModelList ?? HOST.TavernHelper?.getModelList ?? HOST.getModelList;
    let thError = null;
    if (typeof getModelListFn === 'function') {
      try {
        const res = await getModelListFn({ apiurl: cleanUrl, key: cleanKey || undefined, source: cleanSource });
        const list = normalizeModelList(res?.models || res?.data || res);
        if (list.length) {
          saveApiSettings({
            ...apiSettings,
            customSource: cleanSource,
            customApiUrl: cleanUrl,
            customApiKey: cleanKey,
            customModelList: list,
          });
          return { models: list, via: 'tavern_helper' };
        }
      } catch (err) {
        thError = err;
        try {
          const res2 = await getModelListFn({ apiurl: cleanUrl, key: cleanKey || undefined });
          const list2 = normalizeModelList(res2?.models || res2?.data || res2);
          if (list2.length) {
            saveApiSettings({
              ...apiSettings,
              customSource: cleanSource,
              customApiUrl: cleanUrl,
              customApiKey: cleanKey,
              customModelList: list2,
            });
            return { models: list2, via: 'tavern_helper' };
          }
        } catch (err2) {
          thError = err2;
        }
      }
    }

    // 2. Direct OpenAI/Claude/Gemini-compatible GET /models fallback
    const stripped = cleanUrl
      .replace(/\/chat\/completions$/i, '')
      .replace(/\/completions$/i, '')
      .replace(/\/messages$/i, '')
      .replace(/\/models$/i, '')
      .replace(/\/+$/, '');
    const endpoint = /\/v\d+(?:beta)?$/i.test(stripped) ? `${stripped}/models` : `${stripped}/v1/models`;
    const headers = { Accept: 'application/json' };
    if (cleanKey) {
      headers.Authorization = `Bearer ${cleanKey}`;
      if (cleanSource === 'claude') {
        headers['x-api-key'] = cleanKey;
        headers['anthropic-version'] = '2023-06-01';
      }
    }
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? HOST.setTimeout?.(() => controller.abort(), 15000) : null;
    try {
      const resp = await fetch(endpoint, {
        method: 'GET',
        headers,
        ...(controller ? { signal: controller.signal } : {}),
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      const list = normalizeModelList(data?.data || data?.models || data);
      if (!list.length) throw new Error('接口返回了空模型列表，请手动输入模型名。');
      saveApiSettings({
        ...apiSettings,
        customSource: cleanSource,
        customApiUrl: cleanUrl,
        customApiKey: cleanKey,
        customModelList: list,
      });
      return { models: list, via: 'fetch' };
    } catch (err) {
      const msg = err?.message || String(err || '拉取失败');
      const hint = thError ? `（酒馆接口: ${thError?.message || thError}；直连: ${msg}）` : `（${msg}）`;
      throw new Error(`拉取模型列表失败${hint}`);
    } finally {
      if (timer) { try { HOST.clearTimeout(timer); } catch {} }
    }
  }

  function loadCustomStickers() {
    try {
      const arr = JSON.parse(HOST.localStorage.getItem(STICKER_STORAGE_KEY) || '[]');
      if (!Array.isArray(arr)) return [];
      return arr
        .map(item => ({
          tag: safeText(item?.tag).trim().slice(0, 18),
          url: sanitizeAssetUrl(item?.url),
          custom: true,
        }))
        .filter(item => item.tag && item.url);
    } catch {
      return [];
    }
  }

  function saveCustomStickers(list, { silentSync = false } = {}) {
    customStickers = (Array.isArray(list) ? list : [])
      .map(item => ({
        tag: safeText(item?.tag).trim().slice(0, 18),
        url: sanitizeAssetUrl(item?.url),
        custom: true,
      }))
      .filter(item => item.tag && item.url)
      .slice(0, 60);
    try {
      HOST.localStorage.setItem(STICKER_STORAGE_KEY, JSON.stringify(customStickers));
    } catch {}
    if (!silentSync && typeof scheduleHostConfigSync === 'function') {
      scheduleHostConfigSync();
    }
    return customStickers;
  }

  // =========================================================================
  // 5B. DEEP MODULAR PHONE PROMPT PRESETS & CROSS-DEVICE HOST SYNC ENGINE
  // =========================================================================
  const PROMPT_BLOCK_ROLES = Object.freeze(['system', 'user', 'assistant']);
  const THINKING_PROTOCOL_LABELS = Object.freeze({
    direct: '直出短消息（推荐 · 最稳防 CoT 泄漏）',
    prefill_sms: '强制 <sms> 预填（从首字锁死第一人称口语）',
    cot_tagged: '构思 + ### 正文 分隔（仿飞讯结构化内心戏）',
    deepseek: 'DeepSeek / 推理模型专用适配',
  });
  const DEFAULT_PRESET_SCHEMA_REV = 5;

  function buildThinkingProtocolHint(protocol, charName = '{{char}}', playerName = '{{user}}', { isGroup = false } = {}) {
    const mode = safeText(protocol || 'direct').trim();
    const whoRule = isGroup
      ? '分别以各发言成员本人第一人称口语分条接话，每条气泡必须带 `from="成员名"` 属性（例如 `<sms from="成员名">短消息</sms>`），禁止替玩家发言'
      : `直接以「${charName}」本人第一人称在以太终端发即时短消息的口吻，分 1~3 条短句发给「${playerName}」，每条严格放在一对 <sms>...</sms> 里`;
    if (mode === 'cot_tagged') {
      return [
        '【输出结构（构思与正文严格分离）】',
        '1. 先在 <thinking>...</thinking> 内快速过一遍 5 步构思（状态判定 → 最近聊到哪 → 关系分寸 → 第一人称情绪反应 → 选定聊天模式与气泡条数），思考结束后务必闭合 </thinking>。',
        `2. 紧接着另起一行写 \`### 正文\`，在 \`### 正文\` 之后**只允许**${whoRule}（可附可选 <emoji>/<photo>/<location> 与末尾 <elapsed>N</elapsed>）。`,
        '3. 绝对禁止把思考分析文字写到 `### 正文` 之后，也禁止省略 `<sms>` 标签。',
      ].join('\n');
    }
    if (mode === 'deepseek') {
      return [
        '【推理模型输出锁】',
        '- 请把构思全部留在隐式思考通道（reasoning_content / <think>）中；最终正文禁止复述分析、性格总结或前导概述。',
        `- 最终正文${whoRule}。`,
      ].join('\n');
    }
    if (mode === 'prefill_sms') {
      return [
        '【强制预填直出锁】',
        isGroup
          ? '- 请立刻按 `<sms from="成员名">短消息</sms>` 格式输出 1~4 条群聊短气泡，严禁输出任何思考分析、旁白或第三人称描述。'
          : '- 末尾已预填 `<sms>`，请立刻顺着 `<sms>` 直接写出角色的第一句口语并闭合 `</sms>`，随后可再补 1~2 条 `<sms>...</sms>` 短气泡；严禁输出任何思考分析、旁白或第三人称描述。',
      ].join('\n');
    }
    return [
      '【直出短消息硬锁（最高优先）】',
      '- 严禁在 `<sms>` 之前、之后或工具参数外输出任何第三人称规划/概述（例如“刚……，XX给YY发终端消息……结合章节节点和信任度，语气……”）。',
      `- ${whoRule}（单条日常控制在 6~18 字，像真人连敲短消息，不用书面句号凑段）。`,
    ].join('\n');
  }

  function createDefaultPhonePromptPreset() {
    return {
      id: 'default_xbw_sms',
      name: '标准异度通讯预设（仿飞讯聊天重构）',
      builtIn: true,
      schemaRev: DEFAULT_PRESET_SCHEMA_REV,
      thinkingProtocol: 'direct', // 'direct' | 'prefill_sms' | 'cot_tagged' | 'deepseek'
      temperature: 0.9,
      top_p: 0.95,
      max_tokens: 2048,
      frequency_penalty: 0,
      presence_penalty: 0,
      should_stream: false,
      sendHistoryAsTurns: false,
      stripThinkingTags: true,
      unwrapToolCalls: true,
      toolsJson: '',
      toolChoiceJson: '',
      extraBodyJson: '',
      prompts: [
        {
          id: 'sys_perspective',
          name: '视角限制原则（反全知）',
          role: 'system',
          enabled: true,
          content: [
            '<perspective_limited>',
            '你扮演的是真正活在当前剧情瞬间的《异度之刃》角色「{{char}}」，而非上帝视角的叙述者。',
            '- 只知晓当前时间点之前发生的事与当下可获取的信息，不知道未来章节真相、隐藏设定或别人未说出口的内心想法。',
            '- 【空间与在场铁律】：先核对「当前空间现实」与最新主线正文结尾。若你「当前在场」且与「{{user}}」同处同一现场、近在咫尺，必须严格承接眼前已发生的动作、姿态与场景细节（终端发消息仅限面对面近距离吐槽、打趣、接话或传小纸条），严禁装作异地、严禁问玩家在哪或催对方“回来”、严禁编造独自等待桥段；若你「不在场（异地）」，则属于真正隔空通讯，看不到「{{user}}」现场未告诉你的动作与环境。',
            '- 严禁输出 <UpdateVariable>、<JSONPatch>、<xbw_msg> 或任何第三人称旁白描写与性格剖析。',
            '</perspective_limited>',
          ].join('\n'),
        },
        {
          id: 'sys_chat_logic',
          name: '以太终端真实聊天法则（仿飞讯交互指南）',
          role: 'system',
          enabled: true,
          content: [
            '<RULE_XBW_Chat_Logic>',
            '【以太通讯终端角色扮演指南（设备叫“以太通讯终端”，对话内严禁提手机/微信/QQ）】',
            '',
            '1. 【对话延续性（熟络及以上适用）】：',
            '   和熟人聊起来保持对话自然开放，除非真的要开战/集合/客观忙不过来，禁止动不动用“先忙了”“回头聊”“先这样吧”“快去办正事”强行收尾冷场；异地主动发消息时可带一个自己手边具体小事当话头，若双方本就在同一现场面对面，则必须紧扣眼前刚发生的互动或近距离小吐槽，绝不编造异地等待。',
            '2. 【分寸与节奏（严格匹配当前章节与好感/信任度）】：',
            '   初识或仍在戒备期时保持克制有礼或保留距离，不提前暧昧或越界；熟络后按角色本性放松吐槽、嘴硬心软或自然关切。',
            '3. 【线上语感与场景承接】：',
            '   终端私聊既可用于异地隔空联络，也可用于面对面时发悄悄话/打趣（同处现场时须严守当前空间现实，不装作不在场）。用真人即时打字节奏：短句拆成 1~3 条气泡、口语化、可省句号或用空格换气、靠标点与拆条传递情绪起伏，绝不写书面小作文。',
            '4. 【突发信息反应流】：',
            '   遇到真正冲击性的大事（严肃质问、重大秘密、突然认真告白）先短句缓冲试探（如 `？`、`……`、`你认真的？`）；日常玩笑、抽象玩梗或突然的亲昵称呼/撩拨不算大事，直接按当前关系与角色本性接招、炸毛反驳或顺势回怼！',
            '5. 【五档节奏结构（只学节奏与长度，严禁照抄例句）】：',
            '   - 初识/公事：1~2 条利落短气泡说明事项与时间地点。',
            '   - 日常闲聊：2~3 条 6~16 字短气泡，带角色口癖与眼前具体小事抛话题。',
            '   - 玩梗斗图：1 条极短反应气泡（如 `？` / `哈？`）+ 1 条顺势反吐槽 + 可选 1 枚表情包。',
            '   - 亲昵/嘴硬反差：1 条当下本能反应 + 1 条按好感分寸的口是心非或转移话题（禁止越过当前章节好感胡乱发糖）。',
            '   - 严肃/交心：收起表情包，字数略沉稳，语气落回角色底色真诚回应。',
            '6. 【表情包克制规范】：轻松打趣、吐槽、斗图时偶尔用 1 个点缀；严肃摊牌、难过或紧急时刻不乱发。',
            '</RULE_XBW_Chat_Logic>',
          ].join('\n'),
        },
        {
          id: 'ctx_profile',
          name: '角色档案与关系数值',
          role: 'system',
          enabled: true,
          content: '{{char_profile}}',
        },
        {
          id: 'ctx_world',
          name: '世界书与近期主线剧情',
          role: 'system',
          enabled: true,
          content: '{{world_context}}',
        },
        {
          id: 'fmt_contract',
          name: '表情包与多气泡 XML 格式锁',
          role: 'system',
          enabled: true,
          content: '{{sticker_hint}}\n{{format_rules}}\n{{thinking_protocol_hint}}\n文风补充：{{style_prompt}}',
        },
        {
          id: 'chat_task',
          name: '终端聊天记录与本轮直出任务',
          role: 'user',
          enabled: true,
          content: '{{chat_history}}\n{{task_prompt}}',
        },
      ],
    };
  }

  function normalizePromptBlock(raw, idx = 0) {
    if (!raw || typeof raw !== 'object') return null;
    const roleRaw = safeText(raw.role || 'system').trim().toLowerCase();
    const role = PROMPT_BLOCK_ROLES.includes(roleRaw) ? roleRaw : 'system';
    const id = safeText(raw.id || raw.identifier).trim() || `blk_${idx}_${Math.random().toString(36).slice(2, 6)}`;
    const name = safeText(raw.name || id).trim().slice(0, 60) || `提示词块 ${idx + 1}`;
    const content = safeText(raw.content ?? '');
    return {
      id,
      name,
      role,
      enabled: raw.enabled !== false,
      content,
    };
  }

  function normalizePhonePromptPreset(raw) {
    const def = createDefaultPhonePromptPreset();
    if (!raw || typeof raw !== 'object') return def;
    const id = safeText(raw.id).trim() || `pp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const isBuiltInDefault = Boolean(raw.builtIn && id === 'default_xbw_sms');
    // Auto-migrate legacy built-in v1 default preset to the v2 WuWa-inspired chat preset while keeping custom presets untouched
    if (isBuiltInDefault && Number(raw.schemaRev || 0) < DEFAULT_PRESET_SCHEMA_REV) {
      return {
        ...def,
        temperature: clamp(raw.temperature ?? def.temperature, 0, 2),
        top_p: clamp(raw.top_p ?? def.top_p, 0.01, 1),
        max_tokens: Math.round(clamp(raw.max_tokens ?? def.max_tokens, 128, 32768)),
        toolsJson: safeText(raw.toolsJson ?? '').trim(),
        toolChoiceJson: safeText(raw.toolChoiceJson ?? '').trim(),
        extraBodyJson: safeText(raw.extraBodyJson ?? '').trim(),
      };
    }
    const name = safeText(raw.name).trim().slice(0, 56) || '未命名小手机预设';
    const protoRaw = safeText(raw.thinkingProtocol || 'direct').trim();
    const thinkingProtocol = Object.prototype.hasOwnProperty.call(THINKING_PROTOCOL_LABELS, protoRaw) ? protoRaw : 'direct';
    const blocks = Array.isArray(raw.prompts)
      ? raw.prompts.map((b, i) => normalizePromptBlock(b, i)).filter(Boolean).slice(0, 64)
      : [];
    return {
      id,
      name,
      builtIn: isBuiltInDefault,
      schemaRev: Number(raw.schemaRev) || DEFAULT_PRESET_SCHEMA_REV,
      thinkingProtocol,
      temperature: clamp(raw.temperature ?? def.temperature, 0, 2),
      top_p: clamp(raw.top_p ?? def.top_p, 0.01, 1),
      max_tokens: Math.round(clamp(raw.max_tokens ?? def.max_tokens, 128, 32768)),
      frequency_penalty: clamp(raw.frequency_penalty ?? def.frequency_penalty, -2, 2),
      presence_penalty: clamp(raw.presence_penalty ?? def.presence_penalty, -2, 2),
      should_stream: Boolean(raw.should_stream),
      sendHistoryAsTurns: Boolean(raw.sendHistoryAsTurns),
      stripThinkingTags: raw.stripThinkingTags !== false,
      unwrapToolCalls: raw.unwrapToolCalls !== false,
      toolsJson: safeText(raw.toolsJson ?? '').trim(),
      toolChoiceJson: safeText(raw.toolChoiceJson ?? '').trim(),
      extraBodyJson: safeText(raw.extraBodyJson ?? '').trim(),
      prompts: blocks.length ? blocks : def.prompts.map(b => ({ ...b })),
    };
  }

  function normalizePromptPresetStore(raw) {
    const def = createDefaultPhonePromptPreset();
    const list = Array.isArray(raw?.presets)
      ? raw.presets.map(normalizePhonePromptPreset).filter(Boolean).slice(0, 24)
      : [];
    const seen = new Set();
    const presets = [];
    for (const p of list) {
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      presets.push(p);
    }
    if (!presets.length) presets.push(def);
    const activeId = presets.some(p => p.id === raw?.activeId) ? raw.activeId : presets[0].id;
    return {
      activeId,
      presets,
      updatedAt: Number(raw?.updatedAt) || 0,
    };
  }

  function loadPromptPresetStore() {
    try {
      const parsed = JSON.parse(HOST.localStorage.getItem(PROMPT_PRESETS_STORAGE_KEY) || '{}');
      return normalizePromptPresetStore(parsed);
    } catch {
      return normalizePromptPresetStore({});
    }
  }

  function savePromptPresetStore(next, { silentSync = false } = {}) {
    promptPresetStore = normalizePromptPresetStore(next);
    if (!silentSync) promptPresetStore.updatedAt = Date.now();
    try {
      HOST.localStorage.setItem(PROMPT_PRESETS_STORAGE_KEY, JSON.stringify(promptPresetStore));
    } catch {}
    if (!silentSync && typeof scheduleHostConfigSync === 'function') {
      scheduleHostConfigSync();
    }
    return promptPresetStore;
  }

  function getActivePromptPreset() {
    if (!promptPresetStore || !Array.isArray(promptPresetStore.presets) || !promptPresetStore.presets.length) {
      promptPresetStore = loadPromptPresetStore();
    }
    return promptPresetStore.presets.find(p => p.id === promptPresetStore.activeId) || promptPresetStore.presets[0];
  }

  function updateActivePromptPreset(mutator) {
    const cur = getActivePromptPreset();
    const cloned = JSON.parse(JSON.stringify(cur));
    const nextPreset = normalizePhonePromptPreset(mutator(cloned) || cloned);
    const nextList = promptPresetStore.presets.map(p => (p.id === cur.id ? nextPreset : p));
    savePromptPresetStore({ ...promptPresetStore, activeId: nextPreset.id, presets: nextList });
    return nextPreset;
  }

  function createOrDuplicatePromptPreset(name, sourcePreset = null) {
    const base = JSON.parse(JSON.stringify(sourcePreset || getActivePromptPreset()));
    const next = normalizePhonePromptPreset({
      ...base,
      id: `pp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name: safeText(name).trim() || `${base.name}（副本）`,
      builtIn: false,
    });
    const nextList = [next, ...promptPresetStore.presets].slice(0, 24);
    savePromptPresetStore({ ...promptPresetStore, activeId: next.id, presets: nextList });
    return next;
  }

  function deletePromptPresetById(id) {
    const list = promptPresetStore.presets || [];
    if (list.length <= 1) throw new Error('至少需要保留 1 套小手机提示词预设。');
    const next = list.filter(p => p.id !== id);
    if (next.length === list.length) return false;
    savePromptPresetStore({
      ...promptPresetStore,
      activeId: promptPresetStore.activeId === id ? next[0].id : promptPresetStore.activeId,
      presets: next,
    });
    return true;
  }

  function exportPromptPresetJson(presetId = '') {
    const target = (promptPresetStore.presets || []).find(p => p.id === presetId) || getActivePromptPreset();
    return JSON.stringify({
      format: 'xbw-phone-preset-v1',
      ...target,
      builtIn: false,
    }, null, 2);
  }

  function sanitizeImportedPresetContent(rawContent) {
    return safeText(rawContent)
      .replace(/\{\{\/\/[\s\S]*?\}\}/g, '')
      .replace(/\{\{\s*trim\s*\}\}/gi, '')
      .replace(/<run_tool_replacement>/gi, '')
      .replace(/<<<\|catgodml\|[\s\S]*?>>>/gi, '')
      .replace(/<\|(?:sep|merge|no-trans|narrative-end)\|>/gi, '')
      .trim();
  }

  function isSpresetFrameworkOnlyBlock(key, name, rawContent) {
    const k = safeText(key).trim().toLowerCase();
    const n = safeText(name).trim();
    const c = safeText(rawContent);
    if (/^(?:fw_marker_|fw_autotool_|fw_c_|fw_lastmessage_|spresetsettings)/i.test(k)) return true;
    if (/Responding budget exceeded\./i.test(c)) return true;
    if (/<run_tool_replacement>|<<<\|catgodml\|/i.test(c) && !sanitizeImportedPresetContent(c)) return true;
    if (/^(?:🈳防空回|🧷卡原生思维链|🍔防路由)/.test(n)) return true;
    const withoutMacros = c.replace(/\{\{(?:roll|random)::[^}]*\}\}/gi, '').replace(/[\s\r\n]+/g, '');
    if (/\{\{(?:roll|random)::/i.test(c) && withoutMacros.length < 40) return true;
    return false;
  }

  function importPromptPresetJson(rawJsonText, fallbackName = '') {
    const parsed = JSON.parse(safeText(rawJsonText).trim());
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('JSON 顶层必须是对象。');
    }
    const isSillyTavernPreset = Array.isArray(parsed.prompt_order) || Boolean(parsed.extensions?.SPreset);
    // Support BOTH native XBW Phone Preset JSON and SillyTavern OpenAI Chat Completion Preset JSON!
    let blocks = [];
    if (Array.isArray(parsed.prompts)) {
      const byId = new Map();
      parsed.prompts.forEach((p, idx) => {
        if (!p || typeof p !== 'object') return;
        const key = safeText(p.identifier || p.id || `p_${idx}`).trim();
        byId.set(key, p);
      });
      let orderedEntries = null;
      if (Array.isArray(parsed.prompt_order)) {
        const bestGroup = parsed.prompt_order.find(g => g?.character_id === 100001 && Array.isArray(g?.order) && g.order.length)
          || parsed.prompt_order.find(g => Array.isArray(g?.order) && g.order.length)
          || null;
        if (bestGroup) orderedEntries = bestGroup.order;
      }
      const mappedSlots = new Set();
      if (orderedEntries) {
        const used = new Set();
        orderedEntries.forEach((ord, idx) => {
          const key = safeText(ord?.identifier).trim();
          if (!key || !byId.has(key)) return;
          used.add(key);
          const rawP = byId.get(key);
          // Deduplicate paired ST markers (worldInfoBefore/After, charDescription/Personality) and fix chatHistory role
          let mappedContent = '';
          let mappedRole = rawP.role || 'system';
          if (rawP.marker && !safeText(rawP.content).trim()) {
            if (key === 'charDescription' || key === 'charPersonality') {
              if (!mappedSlots.has('char_profile')) { mappedSlots.add('char_profile'); mappedContent = '{{char_profile}}'; }
            } else if (key === 'worldInfoBefore' || key === 'worldInfoAfter') {
              if (!mappedSlots.has('world_context')) { mappedSlots.add('world_context'); mappedContent = '{{world_context}}'; }
            } else if (key === 'chatHistory') {
              mappedSlots.add('chat_history');
              mappedContent = '{{chat_history}}\n{{task_prompt}}';
              mappedRole = 'user';
            } else if (key === 'jailbreak') {
              mappedContent = '{{style_prompt}}';
            }
            if (!mappedContent) return;
          } else {
            mappedContent = isSillyTavernPreset ? sanitizeImportedPresetContent(rawP.content) : safeText(rawP.content ?? '');
            if (isSillyTavernPreset && !mappedContent && !rawP.marker) return;
          }
          const spresetOnly = isSillyTavernPreset && isSpresetFrameworkOnlyBlock(key, rawP.name, rawP.content);
          blocks.push(normalizePromptBlock({
            id: key,
            name: rawP.name || key,
            role: mappedRole,
            enabled: !spresetOnly && ord.enabled !== false && rawP.enabled !== false,
            content: mappedContent,
          }, idx));
        });
        // Append any non-marker prompts not listed in prompt_order
        parsed.prompts.forEach((rawP, idx) => {
          const key = safeText(rawP?.identifier || rawP?.id || `p_${idx}`).trim();
          if (!rawP || used.has(key) || rawP.marker) return;
          const cleaned = isSillyTavernPreset ? sanitizeImportedPresetContent(rawP.content) : safeText(rawP.content ?? '');
          if (isSillyTavernPreset && !cleaned) return;
          const spresetOnly = isSillyTavernPreset && isSpresetFrameworkOnlyBlock(key, rawP.name, rawP.content);
          blocks.push(normalizePromptBlock({
            id: key,
            name: rawP.name || key,
            role: rawP.role || 'system',
            enabled: !spresetOnly && rawP.enabled !== false,
            content: cleaned,
          }, blocks.length));
        });
      } else {
        blocks = parsed.prompts
          .filter(p => p && typeof p === 'object' && (!p.marker || safeText(p.content).trim()))
          .map((p, idx) => {
            const key = safeText(p.identifier || p.id || `p_${idx}`).trim();
            const cleaned = isSillyTavernPreset ? sanitizeImportedPresetContent(p.content) : safeText(p.content ?? '');
            if (isSillyTavernPreset && !cleaned) return null;
            const spresetOnly = isSillyTavernPreset && isSpresetFrameworkOnlyBlock(key, p.name, p.content);
            return normalizePromptBlock({
              ...p,
              id: key,
              enabled: !spresetOnly && p.enabled !== false,
              content: cleaned,
            }, idx);
          })
          .filter(Boolean);
      }
    }
    // Independently verify every essential phone macro is present on imported presets so <sms> rules & stickers are never silently dropped
    if (blocks.length) {
      const enabledJoined = blocks.filter(b => b.enabled !== false).map(b => b.content).join('\n');
      const missingSys = [];
      if (!enabledJoined.includes('<RULE_XBW_Chat_Logic>')) {
        missingSys.push(
          '<perspective_limited>你只是「{{char}}」本人，只知道你亲眼见过、听过或聊过的内容，绝不剧透未发生剧情，也绝不输出上帝视角总结。</perspective_limited>',
          '<RULE_XBW_Chat_Logic>这是即时聊天软件私聊/群聊，不是小说正文。直接用第一人称自然短句发 1~3 条消息（每条 6~22 字），严格放进 <sms>...</sms>；绝不写性格总结、场景分析、“第一条：”列表或第三人称旁白。</RULE_XBW_Chat_Logic>',
        );
      }
      if (!enabledJoined.includes('{{char_profile}}')) missingSys.push('{{char_profile}}');
      if (!enabledJoined.includes('{{world_context}}')) missingSys.push('{{world_context}}');
      if (!enabledJoined.includes('{{sticker_hint}}')) missingSys.push('{{sticker_hint}}');
      if (!enabledJoined.includes('{{format_rules}}')) missingSys.push('{{format_rules}}');
      if (!enabledJoined.includes('{{thinking_protocol_hint}}')) missingSys.push('{{thinking_protocol_hint}}');
      if (!enabledJoined.includes('{{style_prompt}}')) missingSys.push('{{style_prompt}}');
      const insertBeforeTrailingAssistant = blk => {
        let pos = blocks.length;
        while (pos > 0 && blocks[pos - 1]?.enabled !== false && blocks[pos - 1]?.role === 'assistant') {
          pos -= 1;
        }
        blocks.splice(pos, 0, blk);
      };
      if (missingSys.length) {
        const chatIdx = blocks.findIndex(b => b.enabled !== false && (b.content.includes('{{chat_history}}') || b.content.includes('{{task_prompt}}')));
        const injectBlk = normalizePromptBlock({
          id: 'imported_phone_contract',
          name: '以太终端角色/世界/气泡格式契约（自动补全）',
          role: 'system',
          enabled: true,
          content: missingSys.join('\n'),
        }, blocks.length);
        if (chatIdx >= 0) blocks.splice(chatIdx, 0, injectBlk);
        else insertBeforeTrailingAssistant(injectBlk);
      }
      const afterSysJoined = blocks.filter(b => b.enabled !== false).map(b => b.content).join('\n');
      if (!afterSysJoined.includes('{{chat_history}}') || !afterSysJoined.includes('{{task_prompt}}')) {
        insertBeforeTrailingAssistant(normalizePromptBlock({
          id: 'imported_chat_task',
          name: '终端聊天记录与本轮任务（自动补全）',
          role: 'user',
          enabled: true,
          content: [
            !afterSysJoined.includes('{{chat_history}}') ? '{{chat_history}}' : '',
            !afterSysJoined.includes('{{task_prompt}}') ? '{{task_prompt}}' : '',
          ].filter(Boolean).join('\n'),
        }, blocks.length));
      }
    }
    const next = normalizePhonePromptPreset({
      id: `pp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name: safeText(parsed.name || fallbackName).trim() || `导入预设 ${promptPresetStore.presets.length + 1}`,
      builtIn: false,
      temperature: parsed.temperature ?? 0.9,
      top_p: parsed.top_p ?? 0.95,
      max_tokens: parsed.max_tokens ?? parsed.openai_max_tokens ?? 2048,
      frequency_penalty: parsed.frequency_penalty ?? 0,
      presence_penalty: parsed.presence_penalty ?? 0,
      should_stream: Boolean(parsed.should_stream ?? parsed.stream_openai),
      sendHistoryAsTurns: Boolean(parsed.sendHistoryAsTurns),
      stripThinkingTags: parsed.stripThinkingTags !== false,
      unwrapToolCalls: parsed.unwrapToolCalls !== false,
      toolsJson: safeText(parsed.toolsJson ?? (Array.isArray(parsed.tools) ? JSON.stringify(parsed.tools, null, 2) : '')),
      toolChoiceJson: safeText(parsed.toolChoiceJson ?? (parsed.tool_choice !== undefined ? JSON.stringify(parsed.tool_choice) : '')),
      extraBodyJson: safeText(parsed.extraBodyJson ?? (parsed.extra_body && typeof parsed.extra_body === 'object' ? JSON.stringify(parsed.extra_body, null, 2) : '')),
      prompts: blocks.length ? blocks : undefined,
    });
    const nextList = [next, ...promptPresetStore.presets].slice(0, 24);
    savePromptPresetStore({ ...promptPresetStore, activeId: next.id, presets: nextList });
    return next;
  }

  // Cross-Device Host Sync (SillyTavern extensionSettings + TavernHelper global variables + localStorage)
  const hostSyncReport = {
    extensionSettings: false,
    globalVariables: false,
    localStorage: true,
    lastWinner: 'local',
    lastSyncedAt: 0,
  };
  let hostSyncTimer = null;

  function currentGlobalConfigTimestamp() {
    return Math.max(
      Number(apiSettings?.updatedAt) || 0,
      Number(promptPresetStore?.updatedAt) || 0,
    );
  }

  function buildHostSyncPayload(includeKeys = true) {
    const updatedAt = Math.max(Date.now(), currentGlobalConfigTimestamp());
    const apiCopy = {
      ...apiSettings,
      updatedAt,
      customApiKey: includeKeys ? safeText(apiSettings.customApiKey).trim() : '',
      customProfiles: (apiSettings.customProfiles || []).map(p => ({
        ...p,
        apiKey: includeKeys ? safeText(p.apiKey).trim() : '',
      })),
    };
    return {
      schema: 1,
      updatedAt,
      includeKeys: Boolean(includeKeys),
      apiSettings: apiCopy,
      promptPresets: {
        activeId: promptPresetStore.activeId,
        presets: promptPresetStore.presets,
        updatedAt,
      },
      phonePrefs: {
        theme: phonePrefs.theme === 'light' ? 'light' : 'dark',
        floatingBallEnabled: phonePrefs.floatingBallEnabled !== false,
        logDefaultCollapsed: phonePrefs.logDefaultCollapsed !== false,
      },
      customStickers: customStickers.slice(0, 60),
    };
  }

  function applyHostSyncPayload(payload) {
    if (!payload || typeof payload !== 'object' || Number(payload.schema) !== 1) return false;
    const remoteHasKeys = payload.includeKeys !== false;
    if (payload.apiSettings && typeof payload.apiSettings === 'object') {
      const prevApi = apiSettings;
      const mergedProfiles = normalizeCustomApiProfiles(payload.apiSettings.customProfiles).map(rp => {
        if (remoteHasKeys && rp.apiKey) return rp;
        const localMatch = (prevApi.customProfiles || []).find(lp => lp.id === rp.id || (lp.name === rp.name && lp.apiUrl === rp.apiUrl));
        return (!rp.apiKey && localMatch?.apiKey) ? { ...rp, apiKey: localMatch.apiKey } : rp;
      });
      const preservedMainKey = (!remoteHasKeys && !payload.apiSettings.customApiKey && prevApi.customApiKey)
        ? prevApi.customApiKey
        : safeText(payload.apiSettings.customApiKey || '').trim();
      const remoteV20Migrated = payload.apiSettings.gachaDefaultV20Applied === true;
      const resolvedGachaEnabled = remoteV20Migrated
        ? (payload.apiSettings.gachaEnabled !== false)
        : true;
      saveApiSettings({
        ...payload.apiSettings,
        gachaEnabled: resolvedGachaEnabled,
        gachaDefaultV20Applied: true,
        customApiKey: preservedMainKey,
        customProfiles: mergedProfiles,
        updatedAt: Number(payload.updatedAt) || Number(payload.apiSettings.updatedAt) || Date.now(),
      }, { silentSync: true });
    }
    if (payload.promptPresets && typeof payload.promptPresets === 'object') {
      savePromptPresetStore({
        ...payload.promptPresets,
        updatedAt: Number(payload.updatedAt) || Number(payload.promptPresets.updatedAt) || Date.now(),
      }, { silentSync: true });
    }
    if (payload.phonePrefs && typeof payload.phonePrefs === 'object') {
      // Preserve each device's own floating ball coordinates!
      savePhonePrefs({
        ...phonePrefs,
        theme: payload.phonePrefs.theme === 'light' ? 'light' : 'dark',
        floatingBallEnabled: payload.phonePrefs.floatingBallEnabled !== false,
        logDefaultCollapsed: payload.phonePrefs.logDefaultCollapsed !== false,
      }, { silentSync: true });
    }
    if (Array.isArray(payload.customStickers)) {
      saveCustomStickers(payload.customStickers, { silentSync: true });
    }
    return true;
  }

  function readHostSyncCandidates() {
    const candidates = [];
    const ctx = liveContext();
    hostSyncReport.extensionSettings = Boolean(ctx?.extensionSettings && typeof ctx.extensionSettings === 'object');
    try {
      const extData = ctx?.extensionSettings?.[HOST_SYNC_EXT_KEY];
      if (extData && typeof extData === 'object' && Number(extData.schema) === 1) {
        candidates.push({ source: 'extensionSettings', updatedAt: Number(extData.updatedAt) || 0, payload: extData });
      }
    } catch {}

    const getVarFn = typeof getVariables === 'function'
      ? getVariables
      : (helperHost()?.getVariables ?? HOST.getVariables);
    const setVarFn = typeof insertOrAssignVariables === 'function'
      ? insertOrAssignVariables
      : (helperHost()?.insertOrAssignVariables ?? HOST.insertOrAssignVariables);
    hostSyncReport.globalVariables = typeof getVarFn === 'function' && typeof setVarFn === 'function';
    if (typeof getVarFn === 'function') {
      try {
        const gVars = getVarFn({ type: 'global' });
        const gData = gVars?.[HOST_SYNC_GLOBAL_VAR_KEY];
        if (gData && typeof gData === 'object' && Number(gData.schema) === 1) {
          candidates.push({ source: 'globalVariables', updatedAt: Number(gData.updatedAt) || 0, payload: gData });
        }
      } catch {}
    }

    const localTs = currentGlobalConfigTimestamp();
    candidates.push({
      source: 'localStorage',
      updatedAt: localTs,
      payload: { ...buildHostSyncPayload(apiSettings.syncIncludeApiKeys !== false), updatedAt: localTs },
    });
    return candidates;
  }

  async function pushGlobalConfigToHost({ force = false } = {}) {
    if (!force && apiSettings.syncEnabled === false) return { ok: false, reason: 'disabled', channels: [] };
    const includeKeys = apiSettings.syncIncludeApiKeys !== false;
    const payload = buildHostSyncPayload(includeKeys);
    // Keep local timestamps aligned
    apiSettings.updatedAt = payload.updatedAt;
    promptPresetStore.updatedAt = payload.updatedAt;
    try {
      HOST.localStorage.setItem(API_STORAGE_KEY, JSON.stringify(apiSettings));
      HOST.localStorage.setItem(PROMPT_PRESETS_STORAGE_KEY, JSON.stringify(promptPresetStore));
    } catch {}

    const channels = [];
    const ctx = liveContext();
    if (ctx?.extensionSettings && typeof ctx.extensionSettings === 'object') {
      try {
        ctx.extensionSettings[HOST_SYNC_EXT_KEY] = JSON.parse(JSON.stringify(payload));
        ctx.saveSettingsDebounced?.();
        hostSyncReport.extensionSettings = true;
        channels.push('extensionSettings');
      } catch {}
    }
    const setVarFn = typeof insertOrAssignVariables === 'function'
      ? insertOrAssignVariables
      : (helperHost()?.insertOrAssignVariables ?? HOST.insertOrAssignVariables);
    if (typeof setVarFn === 'function') {
      try {
        await setVarFn({ [HOST_SYNC_GLOBAL_VAR_KEY]: JSON.parse(JSON.stringify(payload)) }, { type: 'global' });
        hostSyncReport.globalVariables = true;
        channels.push('globalVariables');
      } catch {}
    }
    hostSyncReport.lastSyncedAt = payload.updatedAt;
    hostSyncReport.lastWinner = 'localPush';
    return { ok: channels.length > 0, updatedAt: payload.updatedAt, channels };
  }

  async function syncGlobalConfigFromHost({ mirrorIfNewer = true } = {}) {
    if (apiSettings.syncEnabled === false) return { synced: false, winner: 'disabled', report: { ...hostSyncReport } };
    const candidates = readHostSyncCandidates();
    if (!candidates.length) return { synced: false, winner: 'none', report: { ...hostSyncReport } };
    candidates.sort((a, b) => b.updatedAt - a.updatedAt);
    const winner = candidates[0];
    const localTs = currentGlobalConfigTimestamp();
    if (winner.source !== 'localStorage' && winner.updatedAt > localTs) {
      const needsV20MigrationMirror = winner.payload?.apiSettings?.gachaDefaultV20Applied !== true;
      applyHostSyncPayload(winner.payload);
      hostSyncReport.lastWinner = winner.source;
      hostSyncReport.lastSyncedAt = winner.updatedAt;
      if (mirrorIfNewer) {
        if (needsV20MigrationMirror) {
          await pushGlobalConfigToHost({ force: false });
        } else {
          const ctx = liveContext();
          const extTs = Number(ctx?.extensionSettings?.[HOST_SYNC_EXT_KEY]?.updatedAt) || 0;
          if (ctx?.extensionSettings && extTs < winner.updatedAt) {
            try {
              ctx.extensionSettings[HOST_SYNC_EXT_KEY] = JSON.parse(JSON.stringify(winner.payload));
              ctx.saveSettingsDebounced?.();
            } catch {}
          }
        }
      }
      return { synced: true, winner: winner.source, appliedRemote: true, report: { ...hostSyncReport } };
    }
    // Local is newer than host channels -> push up if local has real edits
    const maxRemoteTs = Math.max(0, ...candidates.filter(c => c.source !== 'localStorage').map(c => c.updatedAt));
    if (mirrorIfNewer && localTs > maxRemoteTs) {
      await pushGlobalConfigToHost({ force: false });
      return { synced: true, winner: 'localStorage', pushedToHost: true, report: { ...hostSyncReport } };
    }
    hostSyncReport.lastWinner = winner.source;
    hostSyncReport.lastSyncedAt = winner.updatedAt || hostSyncReport.lastSyncedAt;
    return { synced: true, winner: winner.source, appliedRemote: false, report: { ...hostSyncReport } };
  }

  function scheduleHostConfigSync() {
    if (apiSettings?.syncEnabled === false) return;
    if (hostSyncTimer) {
      try { HOST.clearTimeout(hostSyncTimer); } catch {}
    }
    hostSyncTimer = HOST.setTimeout?.(() => {
      hostSyncTimer = null;
      pushGlobalConfigToHost({ force: false }).catch(() => {});
    }, 350) || null;
  }

  function getAllStickers() {
    const map = new Map();
    BUILTIN_STICKERS.forEach(s => map.set(s.tag, { ...s, custom: false }));
    customStickers.forEach(s => map.set(s.tag, { ...s, custom: true }));
    return [...map.values()];
  }

  function hashSeedGroup(chatKey) {
    let hash = 0;
    const str = String(chatKey || 'xbw');
    for (let i = 0; i < str.length; i += 1) {
      hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
    }
    return Math.abs(hash) % SAVE_SEED_GROUPS.length;
  }

  function cloneStarterBounties(workId = 'xb2') {
    const cleanWork = BOUNTY_WORK_CONFIG[workId] ? workId : 'xb2';
    const cfg = BOUNTY_WORK_CONFIG[cleanWork] || BOUNTY_WORK_CONFIG.xb2;
    const pools = Array.isArray(cfg?.pools) ? cfg.pools : [];
    return pools.map(item => ({
      ...item,
      workId: cleanWork,
      status: 'available',
      stages: Array.isArray(item.stages) ? [...item.stages] : [],
      rewardItems: Array.isArray(item.rewardItems) ? item.rewardItems.map(it => ({ ...it })) : [],
    }));
  }

  function createEmptyBountyState(workId = 'xb2') {
    const cleanWork = BOUNTY_WORK_CONFIG[workId] ? workId : 'xb2';
    return {
      workId: cleanWork,
      pool: cloneStarterBounties(cleanWork),
      active: [],
      completed: [],
      settledLocks: {},
      refreshSeed: 0,
    };
  }

  function cloneStarterMoments(workId = 'xb2') {
    const cleanWork = MOMENT_STARTER_BY_WORK[workId] ? workId : 'xb2';
    const list = MOMENT_STARTER_BY_WORK[cleanWork] || MOMENT_STARTER_BY_WORK.xb2 || [];
    return list.map(m => ({
      ...m,
      workId: cleanWork,
      likers: Array.isArray(m.likers) ? [...m.likers] : [],
      likeCount: Number.isFinite(Number(m.likeCount)) ? Math.max(0, Math.round(Number(m.likeCount))) : (Array.isArray(m.likers) ? m.likers.length : 0),
      comments: Array.isArray(m.comments) ? m.comments.map(c => ({ ...c })) : [],
      photo: m.photo ? { ...m.photo } : null,
      playerLiked: Boolean(m.playerLiked),
    }));
  }

  function createEmptyPhoneState(workId = 'xb2') {
    const cleanWork = FORUM_WORK_CONFIG[workId] ? workId : 'xb2';
    const cfg = FORUM_WORK_CONFIG[cleanWork] || FORUM_WORK_CONFIG.xb2;
    return {
      schemaVersion: 2,
      syncToStoryEnabled: true,
      mainlineInlineEnabled: apiSettings?.inlineStoryCards !== false,
      contacts: {},
      chats: {},
      groups: {},
      forum: {
        workId: cleanWork,
        posts: (cfg.starterPosts || []).map(p => ({ ...p, comments: [...(p.comments || [])] })),
        seenSeedHashes: [],
      },
      bounties: createEmptyBountyState(cleanWork),
      moments: {
        workId: cleanWork,
        items: cloneStarterMoments(cleanWork),
      },
      gacha: {
        seedGroupIndex: hashSeedGroup(currentChatKey()),
        pityPoints: 0,
        pity40: 0,
        pity80: 0,
        pityClaims: 0,
        totalPulls: 0,
        originShards: 10,
        starlightCores: 0,
        crystals: { common: 0, rare: 0, legendary: 0 },
        boosters: { bravery: 3, truth: 3, compassion: 3, justice: 3 },
        ownedRareIds: [],
        ownedGuestIds: [],
        guestBreakthroughs: {},
        ownedHeroIds: [],
        commonBlades: [],
        chapterShopPurchases: {},
        history: [],
        mvuSyncedStock: {},
        milestones: {
          maxFloorSeen: 0,
          floorClaimedUpTo: 0,
          unlockedKeys: {},
          claimedKeys: {},
          autoLog: [],
        },
      },
      pendingAwakenings: [],
      deployedBladeProfiles: {},
      pendingStorySync: [],
      firedCallHashes: [],
      dismissedMainHashes: [],
      lastStoryFloorTriggered: -1,
    };
  }

  function normalizePhoneState(raw, workId) {
    const base = createEmptyPhoneState(workId);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
    const rawBounty = raw.bounties && typeof raw.bounties === 'object' ? raw.bounties : null;
    const bountyWork = rawBounty?.workId && BOUNTY_WORK_CONFIG[rawBounty.workId] ? rawBounty.workId : base.bounties.workId;
    const rawMoments = raw.moments && typeof raw.moments === 'object' ? raw.moments : null;
    const momentWork = rawMoments?.workId && MOMENT_STARTER_BY_WORK[rawMoments.workId] ? rawMoments.workId : base.moments.workId;
    const out = {
      ...base,
      ...raw,
      mainlineInlineEnabled: raw.mainlineInlineEnabled === undefined
        ? (apiSettings?.inlineStoryCards !== false)
        : Boolean(raw.mainlineInlineEnabled),
      contacts: raw.contacts && typeof raw.contacts === 'object' ? { ...raw.contacts } : {},
      chats: raw.chats && typeof raw.chats === 'object' ? { ...raw.chats } : {},
      groups: raw.groups && typeof raw.groups === 'object' ? { ...raw.groups } : {},
      forum: raw.forum && typeof raw.forum === 'object'
        ? {
          workId: raw.forum.workId || workId,
          posts: Array.isArray(raw.forum.posts) && raw.forum.posts.length ? raw.forum.posts : base.forum.posts,
          seenSeedHashes: Array.isArray(raw.forum.seenSeedHashes) ? [...new Set(raw.forum.seenSeedHashes)].slice(-160) : [],
        }
        : base.forum,
      bounties: rawBounty
        ? {
          workId: bountyWork,
          pool: Array.isArray(rawBounty.pool) ? rawBounty.pool.map(b => ({ ...b })) : cloneStarterBounties(bountyWork),
          active: Array.isArray(rawBounty.active) ? rawBounty.active.map(b => ({ ...b })) : [],
          completed: Array.isArray(rawBounty.completed) ? rawBounty.completed.slice(0, 60).map(b => ({ ...b })) : [],
          settledLocks: rawBounty.settledLocks && typeof rawBounty.settledLocks === 'object' ? { ...rawBounty.settledLocks } : {},
          refreshSeed: Number.isFinite(Number(rawBounty.refreshSeed)) ? Math.max(0, Math.round(Number(rawBounty.refreshSeed))) : 0,
        }
        : base.bounties,
      moments: rawMoments
        ? {
          workId: momentWork,
          items: Array.isArray(rawMoments.items) && rawMoments.items.length
            ? rawMoments.items.map(m => ({ ...m }))
            : cloneStarterMoments(momentWork),
        }
        : base.moments,
      gacha: {
        ...base.gacha,
        ...(raw.gacha && typeof raw.gacha === 'object' ? raw.gacha : {}),
        pity40: Number.isFinite(Number(raw.gacha?.pity40)) ? clamp(Math.trunc(Number(raw.gacha.pity40)), 0, 39) : 0,
        pity80: Number.isFinite(Number(raw.gacha?.pity80)) ? clamp(Math.trunc(Number(raw.gacha.pity80)), 0, 79) : 0,
        originShards: Number.isFinite(Number(raw.gacha?.originShards)) ? Math.max(0, Math.trunc(Number(raw.gacha.originShards))) : base.gacha.originShards,
        starlightCores: Number.isFinite(Number(raw.gacha?.starlightCores)) ? Math.max(0, Math.trunc(Number(raw.gacha.starlightCores))) : 0,
        crystals: { ...base.gacha.crystals, ...(raw.gacha?.crystals || {}) },
        boosters: { ...base.gacha.boosters, ...(raw.gacha?.boosters || {}) },
        ownedRareIds: Array.isArray(raw.gacha?.ownedRareIds) ? [...new Set(raw.gacha.ownedRareIds)] : [],
        ownedGuestIds: Array.isArray(raw.gacha?.ownedGuestIds) ? [...new Set(raw.gacha.ownedGuestIds)] : [],
        guestBreakthroughs: raw.gacha?.guestBreakthroughs && typeof raw.gacha.guestBreakthroughs === 'object' ? { ...raw.gacha.guestBreakthroughs } : {},
        ownedHeroIds: Array.isArray(raw.gacha?.ownedHeroIds)
          ? [...new Set(raw.gacha.ownedHeroIds.filter(id => !isSecondaryGuestFormId(id)).map(id => canonicalizeRoleId(id)).filter(Boolean))]
          : [],
        commonBlades: Array.isArray(raw.gacha?.commonBlades) ? raw.gacha.commonBlades : [],
        chapterShopPurchases: raw.gacha?.chapterShopPurchases && typeof raw.gacha.chapterShopPurchases === 'object' ? { ...raw.gacha.chapterShopPurchases } : {},
        history: Array.isArray(raw.gacha?.history) ? raw.gacha.history.slice(0, 60) : [],
        mvuSyncedStock: raw.gacha?.mvuSyncedStock && typeof raw.gacha.mvuSyncedStock === 'object' ? { ...raw.gacha.mvuSyncedStock } : {},
        milestones: (() => {
          const rawMs = raw.gacha?.milestones && typeof raw.gacha.milestones === 'object' ? raw.gacha.milestones : {};
          const maxFloorSeen = Math.max(0, Math.trunc(Number(rawMs.maxFloorSeen) || 0));
          const floorClaimedUpTo = clamp(Math.trunc(Number(rawMs.floorClaimedUpTo) || 0), 0, maxFloorSeen);
          return {
            maxFloorSeen,
            floorClaimedUpTo,
            unlockedKeys: rawMs.unlockedKeys && typeof rawMs.unlockedKeys === 'object' ? { ...rawMs.unlockedKeys } : {},
            claimedKeys: rawMs.claimedKeys && typeof rawMs.claimedKeys === 'object' ? { ...rawMs.claimedKeys } : {},
            autoLog: Array.isArray(rawMs.autoLog) ? rawMs.autoLog.slice(0, 40) : [],
          };
        })(),
      },
      pendingAwakenings: Array.isArray(raw.pendingAwakenings) ? raw.pendingAwakenings : [],
      deployedBladeProfiles: raw.deployedBladeProfiles && typeof raw.deployedBladeProfiles === 'object' ? { ...raw.deployedBladeProfiles } : {},
      pendingStorySync: Array.isArray(raw.pendingStorySync) ? raw.pendingStorySync.slice(-24) : [],
      firedCallHashes: Array.isArray(raw.firedCallHashes) ? raw.firedCallHashes.slice(-80) : [],
      dismissedMainHashes: Array.isArray(raw.dismissedMainHashes) ? raw.dismissedMainHashes.slice(-120) : [],
    };
    Object.keys(out.contacts || {}).forEach(cid => {
      if (isSecondaryGuestFormId(cid)) {
        const canonicalId = canonicalizeRoleId(cid);
        if (canonicalId && canonicalId !== cid) {
          if (!out.contacts[canonicalId]) {
            const gf = getGuestRegistry().find(g => g.id === canonicalId);
            out.contacts[canonicalId] = { ...out.contacts[cid], id: canonicalId, name: gf?.name || out.contacts[cid].name };
          }
          if (out.chats[cid]?.messages?.length) {
            if (!out.chats[canonicalId]) out.chats[canonicalId] = { messages: [], unread: 0, lastActive: Date.now() };
            out.chats[canonicalId].messages.push(...out.chats[cid].messages);
            out.chats[canonicalId].unread = Number(out.chats[canonicalId].unread || 0) + Number(out.chats[cid].unread || 0);
          }
          delete out.chats[cid];
          delete out.contacts[cid];
        }
      }
    });
    return out;
  }

  let phonePrefs = loadPhonePrefs();
  let apiSettings = loadApiSettings();
  let customStickers = loadCustomStickers();
  let promptPresetStore = loadPromptPresetStore();
  let lastLlmDebug = null;
  let phoneState = null;
  let lastEmittedUnreadCount = -1;

  function emitUnreadCountIfChanged() {
    const count = totalUnreadCount();
    if (count === lastEmittedUnreadCount) return count;
    lastEmittedUnreadCount = count;
    try {
      const Ctor = HOST?.CustomEvent || globalThis?.CustomEvent || window?.CustomEvent;
      const evt = typeof Ctor === 'function'
        ? new Ctor('xbw:phone-unread', { detail: { count } })
        : { type: 'xbw:phone-unread', detail: { count } };
      HOST?.dispatchEvent?.(evt);
    } catch {}
    return count;
  }

  function getUnreadCount() {
    if (!phoneState) loadPhoneState();
    return totalUnreadCount();
  }

  function loadPhoneState() {
    const workId = activeWorkId();
    const ctx = liveContext();
    const meta = ctx?.chatMetadata ?? ctx?.chat_metadata;
    if (meta && meta[CHAT_META_KEY] && typeof meta[CHAT_META_KEY] === 'object') {
      phoneState = normalizePhoneState(meta[CHAT_META_KEY], workId);
      const wantInline = apiSettings?.inlineStoryCards !== false;
      if (phoneState.mainlineInlineEnabled !== wantInline) {
        phoneState.mainlineInlineEnabled = wantInline;
        savePhoneState();
      }
      emitUnreadCountIfChanged();
      return phoneState;
    }
    try {
      const localRaw = HOST.localStorage.getItem(`${CHAT_FALLBACK_STORAGE_PREFIX}${currentChatKey()}`);
      if (localRaw) {
        phoneState = normalizePhoneState(JSON.parse(localRaw), workId);
        phoneState.mainlineInlineEnabled = apiSettings?.inlineStoryCards !== false;
        emitUnreadCountIfChanged();
        return phoneState;
      }
    } catch {}
    phoneState = createEmptyPhoneState(workId);
    emitUnreadCountIfChanged();
    return phoneState;
  }

  function savePhoneState() {
    if (!phoneState) return;
    const payload = JSON.parse(JSON.stringify(phoneState));
    const ctx = liveContext();
    const meta = ctx?.chatMetadata ?? ctx?.chat_metadata;
    if (meta && typeof meta === 'object') {
      try {
        meta[CHAT_META_KEY] = payload;
        ctx?.saveMetadataDebounced?.();
      } catch {}
    }
    try {
      const th = helperHost();
      const insertFn = typeof insertOrAssignVariables === 'function'
        ? insertOrAssignVariables
        : th?.insertOrAssignVariables;
      if (typeof insertFn === 'function') {
        insertFn({ [CHAT_META_KEY]: payload }, { type: 'chat' });
      }
    } catch {}
    try {
      HOST.localStorage.setItem(`${CHAT_FALLBACK_STORAGE_PREFIX}${currentChatKey()}`, JSON.stringify(payload));
    } catch {}
    emitUnreadCountIfChanged();
  }

  // =========================================================================
  // 6. CHARACTER CATALOG, AVATAR RESOLUTION, MEDIA TAGS & FORUM AUTHORITY
  // =========================================================================
  const WORK_SHORT_LABELS = Object.freeze({
    xb1: '异度1',
    xb2: '异度2',
    xb3: '异度3',
    xbx: '异度X',
    torna: '黄金之国',
    fc: '相连未来',
    fr: '崭新未来',
  });

  function inferWorkIdFromProfile(profile) {
    const direct = safeText(profile?.work || profile?.workId).trim().toLowerCase();
    if (direct && WORK_SHORT_LABELS[direct]) return direct;
    const idPrefix = safeText(profile?.id).trim().toLowerCase().split('-')[0];
    if (idPrefix && WORK_SHORT_LABELS[idPrefix]) return idPrefix;
    try {
      const resolved = safeText(consoleBridge()?.resolveWorkId?.(profile?.work || profile?.workId || profile?.id || '')).trim().toLowerCase();
      if (resolved && WORK_SHORT_LABELS[resolved]) return resolved;
    } catch {}
    return '';
  }

  function getAllWorldbookCharacters() {
    try {
      const profiles = consoleBridge()?.getAllCharacterProfiles?.();
      if (Array.isArray(profiles) && profiles.length) {
        const seen = new Set();
        const out = [];
        for (const p of profiles) {
          if (!p || typeof p !== 'object') continue;
          const rawId = safeText(p.id).trim();
          if (!rawId || isSecondaryGuestFormId(rawId)) continue;
          const guestOwner = findGuestEntry(rawId);
          if (guestOwner && guestOwner.id.toLowerCase() !== rawId.toLowerCase()) continue;
          const canonId = canonicalizeRoleId(rawId) || rawId;
          if (seen.has(canonId)) continue;
          seen.add(canonId);
          const work = inferWorkIdFromProfile(p);
          const next = p.work === work ? p : { ...p, work };
          out.push(next);
        }
        return out;
      }
    } catch {}
    return [];
  }

  function normalizeGuestRecord(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const id = safeText(raw.id || raw.roleId).trim();
    if (!id) return null;
    const rawForms = Array.isArray(raw.forms)
      ? raw.forms
      : (raw.forms && typeof raw.forms === 'object' ? Object.values(raw.forms) : []);
    const forms = rawForms.map(f => {
      if (!f || typeof f !== 'object') return null;
      const fid = safeText(f.id || f.formId || f.name).trim();
      if (!fid) return null;
      const portraitList = Array.isArray(f.portraitUrls)
        ? f.portraitUrls
        : (Array.isArray(f.portraits) ? f.portraits : (f.portraitUrl ? [f.portraitUrl] : []));
      return {
        id: fid,
        name: safeText(f.name || f.displayName || fid).trim(),
        title: safeText(f.title || f.label || '').trim(),
        accentColor: safeText(f.accentColor || f.accent || '#8FC7E8').trim(),
        power: safeText(f.power || f.combatPower || raw.power || raw.combatPower || 'T2 城市毁灭级·巅峰').trim(),
        height: safeText(f.height || '').trim(),
        avatarUrl: sanitizeAssetUrl(f.avatarUrl || f.avatar || ''),
        portraitUrls: portraitList.map(u => sanitizeAssetUrl(u)).filter(Boolean),
        wbPairId: safeText(f.wbPairId || f.pairId || '').trim(),
        wbProId: Number.isFinite(Number(f.wbProId)) ? Math.trunc(Number(f.wbProId)) : null,
        wbLiteId: Number.isFinite(Number(f.wbLiteId)) ? Math.trunc(Number(f.wbLiteId)) : null,
        identity: safeText(f.identity || raw.identity || '').trim(),
        appearance: safeText(f.appearance || '').trim(),
        persona: safeText(f.persona || raw.persona || '').trim(),
        voice: safeText(f.voice || raw.voice || '').trim(),
        greeting: safeText(f.greeting || raw.greeting || '').trim(),
      };
    }).filter(Boolean);
    if (!forms.length) return null;
    return {
      id,
      name: safeText(raw.name || forms[0].name).trim(),
      altName: safeText(raw.altName || forms[1]?.name || '').trim(),
      rarity: safeText(raw.rarity || 'SSR·异域双形态').trim(),
      element: safeText(raw.element || '风').trim(),
      weapon: safeText(raw.weapon || '专属武装').trim(),
      role: safeText(raw.role || '异域同伴').trim(),
      faction: safeText(raw.faction || '异域来客').trim(),
      defaultFormId: safeText(raw.defaultFormId || forms[0].id).trim(),
      safetyTier: safeText(raw.safetyTier || 'adult').trim(),
      accent: safeText(raw.accent || forms[0].accentColor || '#8FC7E8').trim(),
      forms,
    };
  }

  function getGuestRegistry() {
    const byId = new Map();
    DEFAULT_GUEST_REGISTRY.forEach(item => {
      const norm = normalizeGuestRecord(item);
      if (norm) byId.set(norm.id, norm);
    });
    const mergeSource = rawSrc => {
      if (!rawSrc) return;
      const list = Array.isArray(rawSrc)
        ? rawSrc
        : (Array.isArray(rawSrc.guests) ? rawSrc.guests : (typeof rawSrc === 'object' ? Object.values(rawSrc) : []));
      list.forEach(item => {
        const norm = normalizeGuestRecord(item);
        if (!norm) return;
        const prev = byId.get(norm.id);
        if (!prev) {
          byId.set(norm.id, norm);
          return;
        }
        const mergedForms = norm.forms.map(nf => {
          const pf = prev.forms.find(x => x.id === nf.id || x.name === nf.name);
          if (!pf) return nf;
          return {
            ...pf,
            ...nf,
            wbPairId: nf.wbPairId || pf.wbPairId || '',
            avatarUrl: nf.avatarUrl || pf.avatarUrl,
            portraitUrls: nf.portraitUrls?.length ? nf.portraitUrls : pf.portraitUrls,
            persona: nf.persona || pf.persona,
            voice: nf.voice || pf.voice,
            greeting: nf.greeting || pf.greeting,
            appearance: nf.appearance || pf.appearance,
            identity: nf.identity || pf.identity,
          };
        });
        prev.forms.forEach(pf => {
          if (!mergedForms.some(mf => mf.id === pf.id)) mergedForms.push(pf);
        });
        byId.set(norm.id, { ...prev, ...norm, forms: mergedForms });
      });
    };
    try { mergeSource(consoleBridge()?.getGuestRegistry?.()); } catch {}
    try { mergeSource(HOST?.__XBW_GUEST_REGISTRY__); } catch {}
    return [...byId.values()];
  }

  function findGuestEntry(roleIdOrName) {
    const q = safeText(roleIdOrName).trim();
    if (!q) return null;
    const ql = q.toLowerCase();
    const list = getGuestRegistry();
    for (const g of list) {
      if (g.id === q || g.id.toLowerCase() === ql || g.name === q || g.altName === q) return g;
      if (g.forms.some(f => (
        f.id.toLowerCase() === ql
        || f.name === q
        || (f.wbPairId && f.wbPairId.toLowerCase() === ql)
      ))) {
        return g;
      }
    }
    if (/^GUEST-CHAR-FLEURDELYS-001$/i.test(q)) {
      return list.find(g => g.id === 'GUEST-CHAR-CARTETHYIA-001') || null;
    }
    return null;
  }

  function isSecondaryGuestFormId(roleId) {
    const clean = safeText(roleId).trim();
    if (!clean) return false;
    const lower = clean.toLowerCase();
    try {
      if (consoleBridge()?.isSecondaryFormRoleId?.(clean) === true) return true;
    } catch {}
    const guests = getGuestRegistry();
    if (guests.some(g => g.id.toLowerCase() === lower)) return false;
    for (const g of guests) {
      const gLower = g.id.toLowerCase();
      for (const f of (g.forms || [])) {
        const pair = safeText(f?.wbPairId).trim().toLowerCase();
        if (pair && pair === lower && pair !== gLower) return true;
      }
    }
    if (/^GUEST-CHAR-/i.test(clean)) {
      const owner = findGuestEntry(clean);
      if (owner && owner.id.toLowerCase() !== lower) return true;
    }
    return false;
  }

  function canonicalizeRoleId(roleId) {
    const clean = safeText(roleId).trim();
    if (!clean) return '';
    const guest = findGuestEntry(clean);
    if (guest && (
      clean === guest.id
      || /^GUEST-CHAR-/i.test(clean)
      || guest.forms.some(f => f.id === clean || f.name === clean || f.wbPairId === clean)
    )) {
      return guest.id;
    }
    return clean;
  }

  function resolveGuestFormEntry(guest, formHint = '') {
    if (!guest || !Array.isArray(guest.forms) || !guest.forms.length) return null;
    const h = safeText(formHint).trim();
    if (h) {
      const hl = h.toLowerCase();
      const matched = guest.forms.find(f => f.id.toLowerCase() === hl || f.name === h || f.title === h);
      if (matched) return matched;
    }
    return guest.forms.find(f => f.id === guest.defaultFormId) || guest.forms[0];
  }

  function getMultiFormDescriptor(roleId, statOverride = null) {
    const cleanId = canonicalizeRoleId(roleId);
    if (!cleanId) return null;
    const stat = statOverride || getLiveStatData();
    const statRec = stat?.角色状态?.[cleanId] || null;
    const contact = phoneState?.contacts?.[cleanId] || null;

    let bridged = null;
    try {
      const fn = consoleBridge()?.getCharacterFormState;
      if (typeof fn === 'function') bridged = fn(cleanId);
    } catch {}

    const guest = findGuestEntry(cleanId);
    const canonMulti = MULTI_FORM_CANON_FALLBACK[cleanId] || null;
    const baseForms = guest?.forms || (Array.isArray(bridged?.forms) && bridged.forms.length >= 2 ? bridged.forms : canonMulti?.forms);
    if (!Array.isArray(baseForms) || baseForms.length < 2) return null;

    const forms = baseForms.map(f => {
      const fid = safeText(f.id || f.formId || f.name).trim();
      const fname = safeText(f.name || f.displayName || fid).trim();
      return {
        id: fid,
        name: fname,
        title: safeText(f.title || '').trim(),
        accentColor: safeText(f.accentColor || '#8FC7E8').trim(),
        avatarUrl: sanitizeAssetUrl(f.avatarUrl || f.avatar || ''),
        portraitUrl: sanitizeAssetUrl((Array.isArray(f.portraitUrls) ? f.portraitUrls[0] : '') || f.portraitUrl || ''),
        persona: safeText(f.persona || '').trim(),
        voice: safeText(f.voice || '').trim(),
        power: safeText(f.power || f.combatPower || '').trim(),
      };
    });

    const statForm = safeText(statRec?.当前形态 || '').trim();
    const bridgedForm = safeText(bridged?.currentFormId || bridged?.formId || bridged?.currentForm || '').trim();
    const useSyncedContactForm = Boolean(
      contact?.activeFormId
      && contact.lastSyncedStatFormId !== undefined
      && statForm === contact.lastSyncedStatFormId,
    );
    const curHint = safeText(
      bridgedForm
      || (useSyncedContactForm ? contact.activeFormId : '')
      || statForm
      || contact?.activeFormId
      || statRec?.显示名
      || contact?.name
      || guest?.defaultFormId
      || canonMulti?.defaultFormId
      || forms[0].id,
    ).trim();
    const curLower = curHint.toLowerCase();
    const activeForm = forms.find(f => f.id.toLowerCase() === curLower || f.name === curHint) || forms[0];
    const curIdx = forms.indexOf(activeForm);
    const nextForm = forms[(curIdx + 1) % forms.length];

    return {
      roleId: cleanId,
      currentFormId: activeForm.id,
      currentFormName: activeForm.name,
      activeForm,
      nextForm,
      forms,
    };
  }

  function getOpeningGuestStatus(guestId = 'GUEST-CHAR-CARTETHYIA-001', statOverride = null) {
    const cleanId = canonicalizeRoleId(guestId) || 'GUEST-CHAR-CARTETHYIA-001';
    const stat = statOverride || getLiveStatData();
    const inStat = Boolean(stat?.角色状态?.[cleanId] && typeof stat.角色状态[cleanId] === 'object');
    let rawSel = null;
    try {
      rawSel = consoleBridge()?.getOpeningGuestSelections?.() || null;
    } catch {}
    if (!rawSel || typeof rawSel !== 'object' || !Object.keys(rawSel).length) {
      try {
        const meta = liveContext()?.chatMetadata ?? liveContext()?.chat_metadata;
        rawSel = meta?.xbw_opening_guest_v1 || meta?.xbw_opening_guests || meta?.openingGuestSelections || stat?.元数据?.异域来客配置 || null;
      } catch {}
    }
    let mode = '';
    let initialForm = '';
    let affection = null;
    let trust = null;
    let relation = '';
    let meetReason = '';
    if (rawSel && typeof rawSel === 'object') {
      const entry = rawSel[cleanId] ?? rawSel.guests?.[cleanId] ?? rawSel.selections?.[cleanId] ?? (rawSel.mode ? rawSel : null);
      if (typeof entry === 'string') {
        mode = entry.trim().toLowerCase();
      } else if (entry && typeof entry === 'object') {
        mode = safeText(entry.mode || entry.selection || entry.status || (entry.enabled === false ? 'disabled' : '')).trim().toLowerCase();
        initialForm = safeText(entry.initialForm || entry.formId || entry.form || '').trim();
        if (Number.isFinite(Number(entry.affection))) affection = clamp(Math.trunc(Number(entry.affection)), 0, 100);
        if (Number.isFinite(Number(entry.trust))) trust = clamp(Math.trunc(Number(entry.trust)), 0, 100);
        relation = safeText(entry.relation || '').trim();
        meetReason = safeText(entry.meetReason || '').trim();
      }
    }
    if (!['starter', 'pool_only', 'disabled'].includes(mode)) {
      mode = inStat ? 'starter' : 'pool_only';
    }
    const ownedInGacha = Boolean(phoneState?.gacha?.ownedGuestIds?.includes(cleanId));
    return {
      guestId: cleanId,
      mode,
      initialForm,
      affection,
      trust,
      relation,
      meetReason,
      inStat,
      isStarter: mode === 'starter' || inStat,
      isDisabled: mode === 'disabled' && !inStat && !ownedInGacha,
      isOwned: mode === 'starter' || inStat || ownedInGacha,
      breakthroughLevel: Math.max(0, Math.trunc(Number(phoneState?.gacha?.guestBreakthroughs?.[cleanId]) || 0)),
    };
  }

  function resolveCharacterProfile(roleId) {
    const cleanId = canonicalizeRoleId(roleId);
    if (!cleanId) return null;
    const guest = findGuestEntry(cleanId);
    if (guest) {
      const statRec = getLiveStatData()?.角色状态?.[cleanId] || null;
      const contact = phoneState?.contacts?.[cleanId] || null;
      const formDesc = getMultiFormDescriptor(cleanId);
      const activeForm = resolveGuestFormEntry(guest, formDesc?.currentFormId || statRec?.当前形态 || contact?.activeFormId || contact?.name);
      return {
        id: guest.id,
        name: safeText(statRec?.显示名 || activeForm?.name || contact?.name || guest.name).trim(),
        gender: '女',
        identity: safeText(activeForm?.identity || statRec?.身份标签 || `${guest.rarity} · ${activeForm?.title || ''}`).trim(),
        faction: safeText(statRec?.阵营 || guest.faction || '异域来客').trim(),
        workId: activeWorkId(),
        persona: safeText(activeForm?.persona || contact?.personaNote || '').trim(),
        voice: safeText(activeForm?.voice || '').trim(),
        appearance: safeText(activeForm?.appearance || '').trim(),
        power: safeText(activeForm?.power || 'T2 城市毁灭级·巅峰').trim(),
        element: guest.element,
        weapon: guest.weapon,
        greeting: safeText(activeForm?.greeting || '').trim(),
        currentFormId: activeForm?.id || guest.defaultFormId,
        currentFormName: activeForm?.name || guest.name,
        isGuest: true,
        isMultiForm: true,
        safetyTier: guest.safetyTier || 'adult',
        statRec,
      };
    }
    if (RARE_BLADE_BY_ID[cleanId]) {
      const b = RARE_BLADE_BY_ID[cleanId];
      return {
        id: b.id,
        name: b.name,
        gender: b.gender,
        identity: b.identity,
        faction: b.faction,
        workId: 'xb2',
        persona: b.persona,
        voice: b.voice,
        appearance: b.appearance,
        coreCrystal: b.coreCrystal,
        power: b.power,
        element: b.element,
        weapon: b.weapon,
        greeting: b.greeting,
        isRareBlade: true,
        safetyTier: b.safetyTier,
      };
    }
    const common = (phoneState?.gacha?.commonBlades || []).find(item => item.id === cleanId);
    if (common) {
      return {
        id: common.id,
        name: common.name,
        gender: common.gender || '女',
        identity: `${common.element}属性普通异刃 · ${common.weapon}`,
        faction: '玩家同调异刃',
        workId: 'xb2',
        persona: common.persona,
        voice: common.voice,
        power: common.power,
        element: common.element,
        weapon: common.weapon,
        isCommonBlade: true,
        safetyTier: 'adult',
      };
    }
    const contact = phoneState?.contacts?.[cleanId];
    let wb = null;
    try {
      wb = consoleBridge()?.getCharacterProfile?.(cleanId, contact?.name || '') || null;
    } catch {}
    const statRec = getLiveStatData()?.角色状态?.[cleanId] || null;
    if (wb || statRec || contact) {
      const forumPersona = CHARACTER_FORUM_PERSONAS[cleanId.toUpperCase()];
      const wbBehavior = safeText(wb?.knownInformation?.行为与气质 || wb?.knownInfo?.行为与气质 || '').trim();
      const noteText = safeText(contact?.personaNote).trim();
      const styleTag = forumPersona?.style ? `日常聊天口吻参考：${forumPersona.style}` : '';
      const personaParts = [];
      const pushUniquePart = part => {
        if (!part) return;
        if (personaParts.some(existing => existing.includes(part) || part.includes(existing))) return;
        personaParts.push(part);
      };
      pushUniquePart(noteText);
      pushUniquePart(wbBehavior);
      pushUniquePart(styleTag);
      return {
        id: cleanId,
        name: safeText(contact?.name || statRec?.显示名 || wb?.name || cleanId).trim(),
        gender: safeText(statRec?.性别 || wb?.gender || '').trim(),
        identity: safeText(contact?.identity || statRec?.身份标签 || wb?.identity || wb?.raceIdentity || '角色').trim(),
        faction: safeText(contact?.faction || statRec?.阵营 || wb?.faction || '').trim(),
        workId: safeText(contact?.workId || wb?.work || activeWorkId()).toLowerCase(),
        persona: personaParts.join('；') || safeText(wb?.identity || contact?.identity || '').trim(),
        voice: safeText(statRec?.当前态度 || forumPersona?.style || '').trim(),
        statRec,
        wb,
      };
    }
    return null;
  }

  function resolveCharacterAvatarUrl(roleId, name = '') {
    const canonId = canonicalizeRoleId(roleId);
    const contact = phoneState?.contacts?.[canonId] || phoneState?.contacts?.[roleId];
    const customUrl = sanitizeAssetUrl(contact?.customAvatarUrl);
    if (customUrl) return customUrl;
    const multiDesc = getMultiFormDescriptor(canonId);
    if (multiDesc?.activeForm?.avatarUrl) {
      return sanitizeAssetUrl(multiDesc.activeForm.avatarUrl);
    }
    const formAv = sanitizeAssetUrl(contact?.activeFormAvatarUrl);
    if (formAv) return formAv;
    try {
      const vis = consoleBridge()?.getCharacterVisual?.(canonId, name || contact?.name || '');
      if (vis?.avatars?.length) return vis.avatars[0];
      if (vis?.portraits?.length) return vis.portraits[0];
    } catch {}
    const cleanName = safeText(name || contact?.name || '').trim();
    const rare = RARE_BLADE_BY_ID[canonId]
      || (cleanName ? RARE_BLADE_POOL.find(b => b.name === cleanName || b.en === cleanName) : null);
    if (rare?.avatar) return sanitizeAssetUrl(rare.avatar);
    if (/^XB2-BLADE-COMMON-/i.test(safeText(canonId))) return sanitizeAssetUrl(GACHA_UI_ASSETS.rewards.common_crest);
    const starterAv = STARTER_AVATAR_FALLBACKS[safeText(canonId).trim().toUpperCase()] || STARTER_AVATAR_FALLBACKS[canonId];
    if (starterAv) return sanitizeAssetUrl(starterAv);
    return '';
  }

  /** Collect ordered character portrait/avatar URL candidates (prefer standing portrait for wallpapers). */
  function resolveCharacterPortraitCandidates(roleId, name = '') {
    const canonId = canonicalizeRoleId(roleId);
    const contact = phoneState?.contacts?.[canonId] || phoneState?.contacts?.[roleId];
    const rawList = [];
    const guest = findGuestEntry(canonId);
    if (guest) {
      const formDesc = getMultiFormDescriptor(canonId);
      const activeForm = resolveGuestFormEntry(guest, formDesc?.currentFormId || contact?.activeFormId);
      if (Array.isArray(activeForm?.portraitUrls)) rawList.push(...activeForm.portraitUrls);
      if (activeForm?.avatarUrl) rawList.push(activeForm.avatarUrl);
    }
    try {
      const vis = consoleBridge()?.getCharacterVisual?.(canonId, name || contact?.name || '');
      if (Array.isArray(vis?.portraits)) rawList.push(...vis.portraits);
      if (Array.isArray(vis?.avatars)) rawList.push(...vis.avatars);
    } catch {}
    if (contact?.customAvatarUrl) rawList.push(contact.customAvatarUrl);
    if (contact?.activeFormAvatarUrl) rawList.push(contact.activeFormAvatarUrl);
    const cleanName = safeText(name || contact?.name || '').trim();
    const rare = RARE_BLADE_BY_ID[canonId]
      || (cleanName ? RARE_BLADE_POOL.find(b => b.name === cleanName || b.en === cleanName) : null);
    if (rare?.avatar) rawList.push(rare.avatar);
    const starterAv = STARTER_AVATAR_FALLBACKS[safeText(canonId).trim().toUpperCase()] || STARTER_AVATAR_FALLBACKS[canonId];
    if (starterAv) rawList.push(starterAv);
    const out = [];
    const seen = new Set();
    rawList.forEach(u => {
      buildAvatarImageCandidates(u).forEach(cand => {
        if (cand && !seen.has(cand)) {
          seen.add(cand);
          out.push(cand);
        }
      });
    });
    return out;
  }

  function formatXbwPhotoTag(desc, place = '') {
    const d = safeText(desc).replace(/\s+/g, ' ').trim();
    const p = safeText(place).replace(/[\[\]·•：:\s]+/g, ' ').trim();
    return p ? `[照片·${p}: ${d || '随手拍下的留影'}]` : `[照片: ${d || '随手拍下的留影'}]`;
  }

  function parseXbwPhotoTag(rawText) {
    const clean = safeText(rawText).replace(/<\/?emoji>/gi, '').trim();
    const m = clean.match(/^\[(?:photo|照片|图片)(?:[·•]([^\]：:\r\n]{1,32}))?[：:]\s*([\s\S]+?)\]$/i);
    if (!m) return null;
    const place = safeText(m[1]).trim();
    const desc = safeText(m[2]).trim();
    if (!desc) return null;
    return { desc, place };
  }

  function formatXbwLocationTag(place) {
    const p = safeText(place).replace(/\s+/g, ' ').trim();
    return `[位置: ${p || '当前所在地'}]`;
  }

  function parseXbwLocationTag(rawText) {
    const clean = safeText(rawText).replace(/<\/?emoji>/gi, '').trim();
    const m = clean.match(/^\[(?:location|位置|定位)[：:]\s*([\s\S]+?)\]$/i);
    if (!m) return null;
    const place = safeText(m[1]).trim();
    if (!place) return null;
    return { place };
  }

  function getPhoneCurrencyUnit(stat = null) {
    const hasStat = stat && typeof stat === 'object' && Object.keys(stat).length > 0;
    try {
      const fromConsole = consoleBridge()?.getCurrencyUnit?.(hasStat ? stat : null);
      if (fromConsole) return normalizePhoneCurrency(fromConsole);
    } catch {}
    return '信用点';
  }

  function getLiveCharacterWallet(roleId = '__player__', stat = null) {
    const hasStat = stat && typeof stat === 'object' && Object.keys(stat).length > 0;
    try {
      const fn = consoleBridge()?.getCharacterWallet;
      if (typeof fn === 'function') {
        const w = fn(roleId, hasStat ? stat : null);
        if (w && typeof w === 'object') {
          return {
            信用点: Math.max(0, Math.round(Number(w.信用点 ?? 0) || 0)),
            诺彭金币: Math.max(0, Math.round(Number(w.诺彭金币 ?? 0) || 0)),
            以太结晶: Math.max(0, Math.round(Number(w.以太结晶 ?? 0) || 0)),
            起源碎片: Math.max(0, Math.round(Number(w.起源碎片 ?? 0) || 0)),
          };
        }
      }
    } catch {}
    const s = hasStat ? stat : getLiveStatData();
    const id = safeText(roleId).trim();
    const isPlayer = !id || id === '__player__' || id === 'user' || id === 'player';
    if (isPlayer) {
      const cashRaw = s?.持有?.金钱;
      const cash = Number.isFinite(Number(cashRaw)) ? Math.max(0, Math.round(Number(cashRaw))) : 1500;
      const hc = (s?.持有?.硬通货 && typeof s.持有.硬通货 === 'object') ? s.持有.硬通货 : {};
      return {
        信用点: cash,
        诺彭金币: Number.isFinite(Number(hc.诺彭金币)) ? Math.max(0, Math.round(Number(hc.诺彭金币))) : 0,
        以太结晶: Number.isFinite(Number(hc.以太结晶)) ? Math.max(0, Math.round(Number(hc.以太结晶))) : 0,
        起源碎片: Number.isFinite(Number(hc.起源碎片)) ? Math.max(0, Math.round(Number(hc.起源碎片))) : 10,
      };
    }
    const rec = s?.角色状态?.[id];
    const hc = rec?.硬通货 && typeof rec.硬通货 === 'object' ? rec.硬通货 : {};
    return {
      信用点: Number.isFinite(Number(rec?.金钱)) ? Math.max(0, Math.round(Number(rec.金钱))) : 0,
      诺彭金币: Number.isFinite(Number(hc.诺彭金币)) ? Math.max(0, Math.round(Number(hc.诺彭金币))) : 0,
      以太结晶: Number.isFinite(Number(hc.以太结晶)) ? Math.max(0, Math.round(Number(hc.以太结晶))) : 0,
      起源碎片: Number.isFinite(Number(hc.起源碎片)) ? Math.max(0, Math.round(Number(hc.起源碎片))) : 0,
    };
  }

  function formatWalletBriefForPrompt(wallet) {
    if (!wallet || typeof wallet !== 'object') return '0 信用点';
    const parts = [`${Math.max(0, Math.round(Number(wallet.信用点) || 0)).toLocaleString('en-US')} 信用点`];
    ['诺彭金币', '以太结晶', '起源碎片'].forEach(key => {
      const val = Math.max(0, Math.round(Number(wallet[key]) || 0));
      if (val > 0) parts.push(`${val.toLocaleString('en-US')} ${key}`);
    });
    return parts.join(' / ');
  }

  function getLiveCharacterBalance(roleId = '__player__', stat = null, currencyId = '信用点') {
    const curId = normalizePhoneCurrency(currencyId);
    const hasStat = stat && typeof stat === 'object' && Object.keys(stat).length > 0;
    try {
      const curFn = consoleBridge()?.getCharacterCurrency;
      if (typeof curFn === 'function') {
        return Math.max(0, Math.round(Number(curFn(roleId, curId, hasStat ? stat : null)) || 0));
      }
      if (curId === '信用点') {
        const moneyFn = consoleBridge()?.getCharacterMoney;
        if (typeof moneyFn === 'function') {
          return Math.max(0, Math.round(Number(moneyFn(roleId, hasStat ? stat : null)) || 0));
        }
      }
    } catch {}
    const wallet = getLiveCharacterWallet(roleId, hasStat ? stat : null);
    return Math.max(0, Math.round(Number(wallet[curId] ?? 0) || 0));
  }

  function formatXbwTransferTag(amount, note = '', unit = '信用点', status = 'pending') {
    const amt = Math.max(1, Math.round(Number(amount) || 0));
    const u = safeText(unit || '信用点').trim() || '信用点';
    const cleanNote = safeText(note).replace(/[\[\]\r\n｜|]+/g, ' ').trim();
    const statusMap = { pending: '待收款', accepted: '已收款', refunded: '已退还' };
    const statusLabel = statusMap[status] || '待收款';
    return cleanNote
      ? `[转账: ${amt} ${u}｜${cleanNote}｜${statusLabel}]`
      : `[转账: ${amt} ${u}｜${statusLabel}]`;
  }

  function parseXbwTransferTag(rawText) {
    const clean = safeText(rawText).replace(/<\/?emoji>/gi, '').trim();
    const m = clean.match(/^\[(?:transfer|转账|汇款)[：:]\s*([^\]]+)\]$/i);
    if (!m) return null;
    const parts = m[1].split(/[｜|]/).map(s => s.trim()).filter(Boolean);
    if (!parts.length) return null;
    const headMatch = parts[0].match(/^([\d,，]+)\s*(信用点|诺彭金币|以太结晶|起源碎片|G)?$/i);
    if (!headMatch) return null;
    const amount = Math.max(0, Math.round(Number(headMatch[1].replace(/[,，]/g, '')) || 0));
    if (amount <= 0) return null;
    const rawUnit = headMatch[2] || getPhoneCurrencyUnit();
    const currencyId = normalizePhoneCurrency(rawUnit);
    const unit = rawUnit === 'G' || rawUnit === 'g' ? 'G' : currencyId;
    let status = 'pending';
    let noteParts = parts.slice(1);
    const last = noteParts[noteParts.length - 1] || '';
    if (/^(?:已收款|accepted)$/i.test(last)) {
      status = 'accepted';
      noteParts = noteParts.slice(0, -1);
    } else if (/^(?:已退还|已退回|refunded)$/i.test(last)) {
      status = 'refunded';
      noteParts = noteParts.slice(0, -1);
    } else if (/^(?:待收款|pending)$/i.test(last)) {
      status = 'pending';
      noteParts = noteParts.slice(0, -1);
    }
    const note = noteParts.join(' · ').replace(/^备注[：:]\s*/, '').trim();
    return { amount, unit, currencyId, note, status };
  }

  function parseMessageSegments(rawText) {
    const text = safeText(rawText).replace(/<\/?emoji>/gi, '');
    const segments = [];
    const re = /\[(sticker|表情)[：:]\s*([^\]\r\n]{1,32})\]|\[(photo|照片|图片)(?:[·•]([^\]：:\r\n]{1,32}))?[：:]\s*([^\]]+?)\]|\[(location|位置|定位)[：:]\s*([^\]]+?)\]|\[(transfer|转账|汇款)[：:]\s*([^\]]+?)\]/gi;
    let last = 0;
    let match;
    while ((match = re.exec(text)) !== null) {
      const before = text.slice(last, match.index).trim();
      if (before) segments.push({ type: 'text', value: before });
      if (match[1] !== undefined) {
        const tag = safeText(match[2]).trim();
        if (tag) segments.push({ type: 'sticker', tag });
      } else if (match[3] !== undefined) {
        const place = safeText(match[4]).trim();
        const desc = safeText(match[5]).trim();
        if (desc) segments.push({ type: 'photo', place, desc });
      } else if (match[6] !== undefined) {
        const place = safeText(match[7]).trim();
        if (place) segments.push({ type: 'location', place });
      } else if (match[8] !== undefined) {
        const tx = parseXbwTransferTag(match[0]);
        if (tx) segments.push({ type: 'transfer', ...tx });
        else segments.push({ type: 'text', value: match[0] });
      }
      last = match.index + match[0].length;
    }
    const tail = text.slice(last).trim();
    if (tail) segments.push({ type: 'text', value: tail });
    if (!segments.length && text.trim()) segments.push({ type: 'text', value: text.trim() });
    return segments;
  }

  function isStickerOnlySegments(segments) {
    return Array.isArray(segments) && segments.length > 0 && segments.every(s => s.type === 'sticker');
  }

  function canCharacterUseForum(roleId, stat = null) {
    const id = safeText(roleId).trim().toUpperCase();
    if (!id || id === '__PLAYER__') return { allowed: false, reason: '玩家本人' };
    if (FORUM_BLOCKED_CHARACTER_IDS.has(id)) {
      return { allowed: false, reason: '受原作背景/立场/年龄限制，不参与日常论坛发评' };
    }
    const s = stat || getLiveStatData();
    const rec = s?.角色状态?.[roleId] || s?.角色状态?.[id] || null;
    if (rec && /死亡|已故|阵亡/.test(safeText(rec.生死状态))) {
      return { allowed: false, reason: '角色已阵亡/离线' };
    }
    const infoText = `${safeText(rec?.当前目标)} ${safeText(rec?.身份标签)} ${Object.values(rec?.已知信息 || {}).join(' ')}`;
    if (/沉睡|封印|囚禁|附身控制/.test(infoText)) {
      return { allowed: false, reason: '当前处于沉睡/封印/受控阶段，无法上网发言' };
    }
    const work = activeWorkId(s);
    const chap = activeChapter(s);
    if (id === 'XB2-CHAR-MYTHRA-001' && work === 'xb2' && chap <= 3 && rec?.当前在场 !== true) {
      return { allowed: false, reason: '第 1–3 章光仍在深层沉睡，未苏醒前不发帖' };
    }
    if (id === 'XB3-CHAR-MELIA-001' && work === 'xb3' && chap <= 6 && rec?.当前在场 !== true) {
      return { allowed: false, reason: '真女王梅里亚被困起源期间无法刷论坛' };
    }
    if (id === 'XB3-CHAR-NIA-001' && work === 'xb3' && chap <= 5 && rec?.当前在场 !== true) {
      return { allowed: false, reason: '真女王尼娅沉睡云端之堡期间无法刷论坛' };
    }
    if (id === 'FR-CHAR-NAEL-001' && work === 'fr' && chap >= 3 && chap <= 4 && /阿尔法/.test(safeText(rec?.阵营))) {
      return { allowed: false, reason: '娜艾尔受阿尔法控制期间不发日常评价' };
    }
    const guest = findGuestEntry(id);
    if (guest) {
      const formDesc = getMultiFormDescriptor(guest.id, s);
      const curName = formDesc?.currentFormName || guest.name;
      return {
        allowed: true,
        handle: curName === '芙露德莉斯' ? '风潮裁决_芙露德莉斯' : '流浪骑士_卡提希娅',
        style: formDesc?.activeForm?.voice || '清澈沉稳且带异域骑士/女王气质',
      };
    }
    const rare = RARE_BLADE_BY_ID[id];
    if (rare) {
      if (!rare.forumActive || rare.safetyTier === 'minor') {
        return { allowed: false, reason: '该异刃按性格/背景极少参与公开论坛' };
      }
      return { allowed: true, handle: rare.forumHandle || rare.name, style: rare.voice };
    }
    const preset = CHARACTER_FORUM_PERSONAS[id];
    if (preset) {
      return preset.allowed
        ? { allowed: true, handle: preset.handle, style: preset.style }
        : { allowed: false, reason: '该角色不常参与公开论坛' };
    }
    const prof = resolveCharacterProfile(roleId);
    if (/巨神兽|反派|神明|执政官|未成年/.test(safeText(prof?.identity))) {
      return { allowed: false, reason: '按角色背景不适合参与公开论坛评价' };
    }
    return { allowed: true, handle: prof?.name || roleId, style: prof?.persona || '贴合自身性格简短评价' };
  }

  // =========================================================================
  // 7. CORE CRYSTAL RESONANCE GACHA ENGINE (Authentic XB2 + MVU Integration)
  // =========================================================================
  function parseHoldingQuantity(entry) {
    if (typeof entry === 'number') return Number.isFinite(entry) && entry >= 0 ? Math.trunc(entry) : null;
    if (typeof entry === 'string') {
      const m = entry.match(/\d+/);
      return m ? Math.trunc(Number(m[0])) : null;
    }
    if (!entry || typeof entry !== 'object') return null;
    for (const raw of [entry.数量, entry.count]) {
      if (raw === undefined || raw === null || raw === '') continue;
      if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) return Math.trunc(raw);
      const m = String(raw).match(/\d+/);
      if (m) return Math.trunc(Number(m[0]));
    }
    return null;
  }

  let inFlightOriginShardOps = 0;

  function readRawMvuOriginShards(stat = null) {
    const hasStat = stat && typeof stat === 'object' && Object.keys(stat).length > 0;
    try {
      const fn = consoleBridge()?.getCharacterCurrency;
      if (typeof fn === 'function') {
        const val = Number(fn('__player__', '起源碎片', hasStat ? stat : null));
        if (Number.isFinite(val)) return Math.max(0, Math.trunc(val));
      }
    } catch {}
    const s = hasStat ? stat : getLiveStatData();
    const raw = s?.持有?.硬通货?.起源碎片;
    if (raw !== undefined && raw !== null && raw !== '' && Number.isFinite(Number(raw))) {
      return Math.max(0, Math.trunc(Number(raw)));
    }
    return null;
  }

  function getLiveOriginShards(stat = null) {
    if (!phoneState) loadPhoneState();
    const g = phoneState.gacha;
    const rawMvu = readRawMvuOriginShards(stat);
    if (rawMvu !== null && inFlightOriginShardOps === 0) {
      const lastSynced = g.mvuSyncedStock?.['起源碎片'];
      if (lastSynced === undefined || rawMvu !== lastSynced) {
        g.originShards = rawMvu;
        if (!g.mvuSyncedStock || typeof g.mvuSyncedStock !== 'object') g.mvuSyncedStock = {};
        g.mvuSyncedStock['起源碎片'] = rawMvu;
      }
    }
    const localVal = Number(g.originShards);
    return Number.isFinite(localVal) ? Math.max(0, Math.trunc(localVal)) : 0;
  }

  function findInventoryItemQuantity(stat, itemName) {
    if (!stat || typeof stat !== 'object' || !itemName) return null;
    for (const bucketName of ['背包', '素材']) {
      const bag = stat?.持有?.[bucketName];
      if (!bag || typeof bag !== 'object') continue;
      for (const [k, v] of Object.entries(bag)) {
        if (!k || k.startsWith('$')) continue;
        const label = typeof v === 'object' && v ? safeText(v.显示名 || v.名称 || k).trim() : k;
        if (label === itemName || k === itemName || label.includes(itemName) || k.includes(itemName)) {
          const n = parseHoldingQuantity(v);
          if (n !== null && n >= 0) return n;
        }
      }
    }
    return null;
  }

  function getLiveCrystalStocks(statOverride = null) {
    if (!phoneState) loadPhoneState();
    const stat = statOverride || getLiveStatData();
    const g = phoneState.gacha;
    const hasStatBag = Boolean(stat?.持有 && (typeof stat.持有.背包 === 'object' || typeof stat.持有.素材 === 'object'));
    const stocks = {};
    Object.values(CRYSTAL_TYPES).forEach(c => {
      const mvuQty = findInventoryItemQuantity(stat, c.itemName);
      if (mvuQty !== null) {
        stocks[c.id] = mvuQty;
        g.crystals[c.id] = mvuQty;
        if (!g.mvuSyncedStock || typeof g.mvuSyncedStock !== 'object') g.mvuSyncedStock = {};
        g.mvuSyncedStock[c.itemName] = mvuQty;
      } else if (hasStatBag) {
        stocks[c.id] = 0;
        g.crystals[c.id] = 0;
      } else {
        stocks[c.id] = Math.max(0, Math.trunc(Number(g.crystals?.[c.id] || 0)));
      }
    });
    return stocks;
  }

  function computeDynamicLuck(statOverride = null) {
    if (!phoneState) loadPhoneState();
    const stat = statOverride || getLiveStatData();
    const chap = activeChapter(stat);
    const roles = stat?.角色状态 && typeof stat.角色状态 === 'object' ? stat.角色状态 : {};
    const statCompanionIds = Object.entries(roles)
      .filter(([rid, rec]) => (
        rid && rid !== '__player__' && rid !== '主角' && rid !== 'user' && !rid.startsWith('$')
        && rec && typeof rec === 'object' && !/死亡|已故|阵亡/.test(safeText(rec.生死状态))
      ))
      .map(([rid]) => canonicalizeRoleId(rid));
    const g = phoneState?.gacha || {};
    const bondedSet = new Set([
      ...statCompanionIds,
      ...(Array.isArray(g.ownedRareIds) ? g.ownedRareIds : []),
      ...(Array.isArray(g.ownedGuestIds) ? g.ownedGuestIds : []),
      ...(Array.isArray(g.ownedHeroIds) ? g.ownedHeroIds : []),
    ].filter(Boolean));
    const chapterBonus = Math.min(180, Math.max(0, chap - 1) * 18);
    const companionBonus = Math.min(160, bondedSet.size * 14);
    return 100 + chapterBonus + companionBonus;
  }

  function syncInventoryFromMvu() {
    if (!phoneState) loadPhoneState();
    const stat = getLiveStatData();
    let changed = false;
    const g = phoneState.gacha;
    if (!g.mvuSyncedStock || typeof g.mvuSyncedStock !== 'object') g.mvuSyncedStock = {};
    const rawShards = readRawMvuOriginShards(stat);
    if (rawShards !== null && inFlightOriginShardOps === 0) {
      if (g.mvuSyncedStock['起源碎片'] !== rawShards || g.originShards !== rawShards) {
        g.originShards = rawShards;
        g.mvuSyncedStock['起源碎片'] = rawShards;
        changed = true;
      }
    }
    Object.values(CRYSTAL_TYPES).forEach(c => {
      const qty = findInventoryItemQuantity(stat, c.itemName);
      if (qty !== null && (g.crystals[c.id] !== qty || g.mvuSyncedStock[c.itemName] !== qty)) {
        g.crystals[c.id] = qty;
        g.mvuSyncedStock[c.itemName] = qty;
        changed = true;
      }
    });
    const items = stat?.持有?.背包;
    if (items && typeof items === 'object') {
      const syncOne = (bagObj, key, itemName) => {
        const foundQty = findInventoryItemQuantity(stat, itemName);
        if (foundQty !== null) {
          const prevSynced = Number(g.mvuSyncedStock[itemName] ?? -1);
          if (prevSynced < 0) {
            g.mvuSyncedStock[itemName] = foundQty;
            bagObj[key] = Math.max(Number(bagObj[key] || 0), foundQty);
            changed = true;
          } else if (foundQty > prevSynced) {
            const delta = foundQty - prevSynced;
            bagObj[key] = Math.max(0, Number(bagObj[key] || 0) + delta);
            g.mvuSyncedStock[itemName] = foundQty;
            changed = true;
          }
        }
      };
      Object.values(IDEA_BOOSTERS).forEach(b => syncOne(g.boosters, b.id, b.itemName));
    }
    if (changed) savePhoneState();
    return changed;
  }

  /**
   * Unwrap Console's `{ stat_data }` draft envelope vs direct `stat_data` test mocks
   * so Phone MVU writes never silently write onto the outer wrapper object in SillyTavern.
   */
  async function commitPhoneStatChanges(mutator, options = {}, bridgeOverride = null) {
    const bridge = bridgeOverride || consoleBridge();
    if (typeof bridge?.commitMvuChanges !== 'function') return { ok: false, noBridge: true };
    const res = await bridge.commitMvuChanges((draft, meta) => {
      const target = (draft && typeof draft === 'object' && draft.stat_data && typeof draft.stat_data === 'object')
        ? draft.stat_data
        : draft;
      if (!target || typeof target !== 'object') return false;
      return mutator(target, meta, draft);
    }, options);
    if (options?.refreshStatus && typeof bridge?.refreshStatusBars === 'function') {
      try { bridge.refreshStatusBars(); } catch {}
    }
    return { ok: true, result: res };
  }

  async function adjustPlayerInventoryInMvu(itemName, delta, meta = {}) {
    const cleanName = safeText(itemName).trim();
    const d = Math.trunc(Number(delta) || 0);
    if (!cleanName || d === 0) return false;
    const bridge = consoleBridge();
    if (typeof bridge?.adjustPlayerInventoryItem === 'function') {
      try {
        const res = await bridge.adjustPlayerInventoryItem(cleanName, d, {
          品质: meta.quality || '稀有',
          类型: meta.type || '道具',
          位置: meta.slot || '随身',
          描述: meta.desc || '',
          标签: Array.isArray(meta.tags) ? meta.tags : ['核心同调'],
          效果: meta.effects && typeof meta.effects === 'object' ? meta.effects : {},
          估值: Number.isFinite(Number(meta.value)) ? Math.max(0, Math.round(Number(meta.value))) : 0,
          来源: meta.source || '核心同调',
        });
        if (res && res.ok !== false) {
          if (phoneState?.gacha?.mvuSyncedStock && Number.isFinite(Number(res.quantity ?? res.count))) {
            phoneState.gacha.mvuSyncedStock[cleanName] = Math.max(0, Math.trunc(Number(res.quantity ?? res.count)));
          }
          return true;
        }
      } catch {}
    }
    if (typeof bridge?.commitMvuChanges !== 'function') return false;
    try {
      let nextQtyResult = null;
      await commitPhoneStatChanges(stat => {
        if (!stat.持有 || typeof stat.持有 !== 'object') {
          stat.持有 = { 金钱: 0, 硬通货: { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 10 }, 资产: {}, 装备: {}, 背包: {}, 素材: {}, _收支账本: [] };
        }
        if (!stat.持有.背包 || typeof stat.持有.背包 !== 'object') stat.持有.背包 = {};
        const bag = stat.持有.背包;
        const existingKey = Object.keys(bag).find(k => !k.startsWith('$') && (
          k === cleanName
          || safeText(bag[k]?.显示名).trim() === cleanName
          || safeText(bag[k]?.名称).trim() === cleanName
        ));
        if (existingKey && bag[existingKey] && typeof bag[existingKey] === 'object') {
          const curQty = Math.max(0, Math.trunc(Number(bag[existingKey].数量 ?? 1) || 0));
          const nextQty = Math.max(0, curQty + d);
          if (nextQty <= 0) delete bag[existingKey];
          else bag[existingKey].数量 = nextQty;
          nextQtyResult = nextQty;
          return true;
        }
        if (d < 0) return false;
        bag[cleanName] = {
          显示名: cleanName,
          数量: d,
          位置: meta.slot || '随身',
          描述: meta.desc || '',
          品质: meta.quality || '稀有',
          类型: meta.type || '道具',
          标签: Array.isArray(meta.tags) ? meta.tags : ['核心同调'],
          效果: meta.effects && typeof meta.effects === 'object' ? meta.effects : {},
          估值: Number.isFinite(Number(meta.value)) ? Math.max(0, Math.round(Number(meta.value))) : 0,
          已装备: false,
          标星: false,
          来源: meta.source || '核心同调',
          剧情关键: false,
        };
        nextQtyResult = d;
        return true;
      }, { source: 'phone-gacha-inventory', refreshStatus: true }, bridge);
      if (phoneState?.gacha?.mvuSyncedStock && nextQtyResult !== null) {
        phoneState.gacha.mvuSyncedStock[cleanName] = nextQtyResult;
      }
      return true;
    } catch {
      return false;
    }
  }

  function adjustOriginShardsInMvu(delta, summary = '') {
    const d = Math.trunc(Number(delta) || 0);
    if (!phoneState) loadPhoneState();
    const g = phoneState.gacha;
    const baseVal = getLiveOriginShards();
    g.originShards = Math.max(0, baseVal + d);
    if (!g.mvuSyncedStock || typeof g.mvuSyncedStock !== 'object') g.mvuSyncedStock = {};
    g.mvuSyncedStock['起源碎片'] = g.originShards;
    const bridge = consoleBridge();
    if (d !== 0 && typeof bridge?.adjustCharacterCurrency === 'function') {
      inFlightOriginShardOps += 1;
      Promise.resolve(bridge.adjustCharacterCurrency({
        roleId: '__player__',
        currencyId: '起源碎片',
        delta: d,
        summary: summary || `以太终端起源碎片 ${d > 0 ? `+${d}` : d}`,
        gameTime: currentGameTimeLabel(),
      })).then(res => {
        if (res?.ok && Number.isFinite(Number(res.balance))) {
          g.mvuSyncedStock['起源碎片'] = Math.max(0, Math.trunc(Number(res.balance)));
        }
      }).catch(() => {}).finally(() => {
        inFlightOriginShardOps = Math.max(0, inFlightOriginShardOps - 1);
      });
    }
    return g.originShards;
  }

  function resolveBoosterIdByElementOrRole(roleId, rec = null) {
    const rare = RARE_BLADE_BY_ID[roleId];
    const hintText = [
      rare?.element,
      rec?.身份标签,
      rec?.外观与衣着?.其他,
      rec?.已知信息 ? JSON.stringify(rec.已知信息) : '',
    ].map(x => safeText(x)).join(' ');
    for (const b of Object.values(IDEA_BOOSTERS)) {
      if (b.elements.some(elName => hintText.includes(elName))) return b.id;
    }
    const keys = Object.keys(IDEA_BOOSTERS);
    return keys[fnv1aHash(roleId) % keys.length] || 'bravery';
  }

  function scanGachaMilestones(statOverride = null, { silent = false } = {}) {
    if (!phoneState) loadPhoneState();
    if (!isGachaEnabled()) {
      return phoneState.gacha?.milestones || { maxFloorSeen: 0, floorClaimedUpTo: 0, unlockedKeys: {}, claimedKeys: {}, autoLog: [] };
    }
    const g = phoneState.gacha;
    if (!g.milestones || typeof g.milestones !== 'object') {
      g.milestones = { maxFloorSeen: 0, floorClaimedUpTo: 0, unlockedKeys: {}, claimedKeys: {}, autoLog: [] };
    }
    const ms = g.milestones;
    if (!ms.claimedKeys || typeof ms.claimedKeys !== 'object') ms.claimedKeys = {};
    if (!Array.isArray(ms.autoLog)) ms.autoLog = [];
    // Clear legacy manual floor_step / unlockedKeys red-dot clutter in v3.0
    if (ms.unlockedKeys && Object.keys(ms.unlockedKeys).length) {
      ms.unlockedKeys = {};
    }

    const newlyCredited = [];
    const autoCreditOnce = (key, payload) => {
      if (!key || ms.claimedKeys[key]) return;
      // Mark claimed idempotently BEFORE mutating currencies/inventory so Swipe/re-runs never double pay
      ms.claimedKeys[key] = Date.now();
      const shards = Math.max(0, Math.trunc(Number(payload.shards) || 0));
      const crystalItem = safeText(payload.crystalItem || '').trim();
      const crystalQty = Math.max(0, Math.trunc(Number(payload.crystalQty) || 0));
      if (shards > 0) {
        adjustOriginShardsInMvu(shards, payload.title || `游历里程碑自动入账 +${shards} 起源碎片`);
      }
      if (crystalItem && crystalQty > 0) {
        adjustPlayerInventoryInMvu(crystalItem, crystalQty, {
          quality: payload.crystalQuality || '稀有',
          type: '消耗品',
          slot: '随身',
          desc: payload.desc || `${payload.title} 自动发放核心水晶`,
          tags: ['核心同调', '核心水晶', '里程碑'],
          source: '游历里程碑自动入账',
        });
      }
      Object.entries(payload.boosters || {}).forEach(([bk, q]) => {
        const qty = Math.max(0, Math.trunc(Number(q) || 0));
        if (qty > 0 && IDEA_BOOSTERS[bk]) {
          g.boosters[bk] = Number(g.boosters[bk] || 0) + qty;
          adjustPlayerInventoryInMvu(IDEA_BOOSTERS[bk].itemName, qty, {
            quality: '稀有',
            type: '消耗品',
            slot: '随身',
            desc: `${IDEA_BOOSTERS[bk].desc}（游历里程碑入账）`,
            source: '游历里程碑自动入账',
          });
        }
      });
      const rec = {
        key,
        kind: payload.kind || 'milestone',
        title: payload.title || key,
        desc: payload.desc || '',
        shards,
        crystalItem,
        crystalQty,
        boosters: payload.boosters || {},
        creditedAt: Date.now(),
      };
      ms.autoLog.unshift(rec);
      ms.autoLog = ms.autoLog.slice(0, 40);
      newlyCredited.push(rec);
    };

    const stat = statOverride || getLiveStatData();
    const workId = activeWorkId(stat);
    const chap = activeChapter(stat);

    // 1. Chapter first-advance auto-credit (from Chapter 2+ per work)
    if (workId && chap >= 2) {
      autoCreditOnce(`chapter:${workId}:${chap}`, {
        kind: 'chapter',
        title: `章节推进 · ${workId.toUpperCase()} 第 ${chap} 章`,
        desc: `首次推进至 ${workId.toUpperCase()} 第 ${chap} 章，自动入账起源碎片 +10、稀有核心水晶 ×1`,
        shards: 10,
        crystalItem: '稀有核心水晶',
        crystalQty: 1,
        crystalQuality: '稀有',
        boosters: {},
      });
    }

    // 2. Character affection milestones 40 / 75 / 90 auto-credit (strictly idempotent per roleId:tier)
    const roles = stat?.角色状态 && typeof stat.角色状态 === 'object' ? stat.角色状态 : {};
    const AFF_TIERS = [
      { tier: 40, shards: 6, crystalItem: '普通核心水晶', crystalQty: 1, crystalQuality: '优良', boosterQty: 0 },
      { tier: 75, shards: 10, crystalItem: '稀有核心水晶', crystalQty: 1, crystalQuality: '稀有', boosterQty: 0 },
      { tier: 90, shards: 15, crystalItem: '史诗核心水晶', crystalQty: 1, crystalQuality: '史诗', boosterQty: 1 },
    ];
    Object.entries(roles).forEach(([roleId, rec]) => {
      if (!roleId || roleId === '__player__' || roleId === '主角' || roleId === 'user' || roleId.startsWith('$') || !rec || typeof rec !== 'object') return;
      const charName = safeText(rec.显示名 || rec.名称 || '').trim();
      if (!charName) return;
      const canonId = canonicalizeRoleId(roleId);
      const aff = Number(rec.好感度);
      if (Number.isFinite(aff)) {
        const boosterId = resolveBoosterIdByElementOrRole(canonId, rec);
        const boosterLabel = IDEA_BOOSTERS[boosterId]?.itemName || '增幅器';
        AFF_TIERS.forEach(cfg => {
          if (aff >= cfg.tier) {
            const boosters = cfg.boosterQty > 0 ? { [boosterId]: cfg.boosterQty } : {};
            autoCreditOnce(`aff:${canonId}:${cfg.tier}`, {
              kind: 'affection',
              roleId: canonId,
              tier: cfg.tier,
              title: `羁绊里程碑 ${cfg.tier} · ${charName}`,
              desc: `「${charName}」好感度首达 ${cfg.tier}，自动入账 +${cfg.shards} 碎片、${cfg.crystalItem} ×${cfg.crystalQty}${cfg.boosterQty ? `、${boosterLabel} ×${cfg.boosterQty}` : ''}`,
              shards: cfg.shards,
              crystalItem: cfg.crystalItem,
              crystalQty: cfg.crystalQty,
              crystalQuality: cfg.crystalQuality,
              boosters,
            });
          }
        });
      }
    });

    if (newlyCredited.length > 0) {
      savePhoneState();
      if (!silent) {
        const totalS = newlyCredited.reduce((a, b) => a + (b.shards || 0), 0);
        const cNames = newlyCredited.filter(x => x.crystalItem && x.crystalQty > 0).map(x => `${x.crystalItem}×${x.crystalQty}`);
        const parts = [
          cNames.length ? cNames.join('+') : '',
          totalS > 0 ? `起源碎片+${totalS}` : '',
        ].filter(Boolean).join('、');
        showToast(`✨ 游历里程碑自动入账（${newlyCredited[0].title}）：${parts}`);
      }
    }
    return {
      ...ms,
      autoCreditedCount: newlyCredited.length,
      autoCreditedItems: newlyCredited,
    };
  }

  function getUnclaimedMilestoneSummary(statOverride = null) {
    if (!phoneState) loadPhoneState();
    if (isGachaEnabled()) {
      scanGachaMilestones(statOverride);
    }
    const ms = phoneState?.gacha?.milestones || {};
    return {
      count: 0,
      items: [],
      totalShards: 0,
      totalBoosters: { bravery: 0, truth: 0, compassion: 0, justice: 0 },
      claimedCount: Object.keys(ms.claimedKeys || {}).length,
      autoLog: Array.isArray(ms.autoLog) ? ms.autoLog : [],
      maxFloorSeen: Number(ms.maxFloorSeen || 0),
      floorClaimedUpTo: Number(ms.floorClaimedUpTo || 0),
    };
  }

  function claimGachaMilestone() {
    return { ok: true, autoCredited: true, claimedCount: 0, totalShards: 0, totalBoosters: {} };
  }

  function claimAllGachaMilestones() {
    return { ok: true, autoCredited: true, claimedCount: 0, totalShards: 0, totalBoosters: {} };
  }

  async function exchangeCreditsForCrystal(shopItemId, statOverride = null) {
    if (!phoneState) loadPhoneState();
    const item = CREDIT_CRYSTAL_SHOP.find(x => x.id === shopItemId);
    if (!item) return { ok: false, error: '无效的商会水晶兑换项。' };
    const stat = statOverride || getLiveStatData();
    const workId = activeWorkId(stat);
    const chap = activeChapter(stat);
    const g = phoneState.gacha;
    if (!g.chapterShopPurchases || typeof g.chapterShopPurchases !== 'object') g.chapterShopPurchases = {};
    const chapKey = `${workId}:${chap}:${item.id}`;
    const bought = Math.max(0, Math.trunc(Number(g.chapterShopPurchases[chapKey]) || 0));
    if (bought >= item.chapterLimit) {
      return { ok: false, limitReached: true, error: `本章「${item.title}」已达限购上限（${bought}/${item.chapterLimit}），推进到下一章可刷新额度。` };
    }
    const creditBal = getLiveCharacterBalance('__player__', stat, '信用点');
    if (creditBal < item.creditCost) {
      return { ok: false, insufficientCredits: true, error: `信用点不足（需要 ${item.creditCost}，当前仅剩 ${creditBal} 信用点）。` };
    }

    const bridge = consoleBridge();
    const reason = `商会兑换「${item.title}」(${workId.toUpperCase()}·第${chap}章)`;
    let deducted = false;
    if (typeof bridge?.adjustPlayerCurrency === 'function') {
      const res = await bridge.adjustPlayerCurrency(-item.creditCost, reason);
      if (res && res.ok === false) {
        return { ok: false, error: res.reason || '信用点扣款失败。' };
      }
      deducted = true;
    } else if (typeof bridge?.adjustCharacterCurrency === 'function') {
      const res = await bridge.adjustCharacterCurrency({
        roleId: '__player__',
        currencyId: '信用点',
        delta: -item.creditCost,
        summary: reason,
        gameTime: currentGameTimeLabel(stat),
      });
      if (res && res.ok === false) {
        return { ok: false, error: res.reason || '信用点扣款失败。' };
      }
      deducted = true;
    } else if (typeof bridge?.commitMvuChanges === 'function') {
      await commitPhoneStatChanges(s => {
        if (!s.持有 || typeof s.持有 !== 'object') return false;
        const cur = Math.max(0, Math.round(Number(s.持有.金钱) || 0));
        if (cur < item.creditCost) return false;
        s.持有.金钱 = cur - item.creditCost;
        deducted = true;
        return true;
      }, { source: 'phone-credit-crystal-shop', refreshStatus: true }, bridge);
    }
    if (!deducted) {
      return { ok: false, error: '未检测到可用的 MVU 货币扣款桥接。' };
    }

    await adjustPlayerInventoryInMvu(item.itemName, 1, {
      quality: item.quality,
      type: '消耗品',
      slot: '随身',
      desc: item.desc,
      tags: ['核心同调', '核心水晶', '商会限购'],
      source: reason,
    });
    g.chapterShopPurchases[chapKey] = bought + 1;
    getLiveCrystalStocks(stat);
    savePhoneState();
    return {
      ok: true,
      item,
      remainingCredits: getLiveCharacterBalance('__player__', null, '信用点'),
      boughtCount: bought + 1,
      chapterLimit: item.chapterLimit,
      crystalStock: getLiveCrystalStocks()[Object.values(CRYSTAL_TYPES).find(c => c.itemName === item.itemName)?.id || 'common'] || 0,
    };
  }

  async function mirrorCrystalDeltaToMvu(itemName, nextCount) {
    if (!phoneState?.gacha?.mvuSyncedStock) return false;
    const prev = Number(phoneState.gacha.mvuSyncedStock[itemName] ?? 0);
    const delta = Math.trunc(Number(nextCount) || 0) - prev;
    if (delta === 0) return true;
    return adjustPlayerInventoryInMvu(itemName, delta, {
      quality: '稀有',
      type: '消耗品',
      slot: '随身',
      source: '核心同调',
    });
  }

  function generateCommonBlade(preferredElements = [], rng = Math.random) {
    const elemPool = preferredElements.length && rng() < 0.65 ? preferredElements : COMMON_ELEMENTS;
    const element = elemPool[Math.floor(rng() * elemPool.length)] || '风';
    const weapon = COMMON_WEAPONS[Math.floor(rng() * COMMON_WEAPONS.length)] || '异刃刀';
    const prefix = COMMON_BLADE_PREFIXES[Math.floor(rng() * COMMON_BLADE_PREFIXES.length)];
    const suffix = COMMON_BLADE_SUFFIXES[Math.floor(rng() * COMMON_BLADE_SUFFIXES.length)];
    const crowns = rng() < 0.18 ? 3 : (rng() < 0.55 ? 2 : 1);
    const gender = rng() < 0.5 ? '女' : '男';
    const name = `${prefix}${suffix}`;
    const id = `XB2-BLADE-COMMON-${Date.now().toString(36).toUpperCase()}-${Math.floor(rng() * 900 + 100)}`;
    const power = crowns === 3 ? 'T4 常规战斗级·巅峰' : (crowns === 2 ? 'T4 常规战斗级·中阶' : 'T4 常规战斗级·初阶');
    const boosterId = Object.values(IDEA_BOOSTERS).find(b => b.elements.includes(element))?.id || 'bravery';
    return {
      id,
      name,
      gender,
      rarity: `N·${'★'.repeat(crowns)}普通异刃`,
      crowns,
      element,
      weapon,
      role: ['攻击', '防御', '回复'][Math.floor(rng() * 3)],
      power,
      isRare: false,
      isCommonBlade: true,
      rewardKind: 'common_blade',
      iconUrl: GACHA_UI_ASSETS.rewards.common_crest,
      refundBooster: boosterId,
      accent: ELEMENT_COLORS[element] || '#60a5fa',
      identity: `${element}属性通用异刃 · ${weapon}`,
      faction: '玩家同调异刃',
      coreCrystal: `胸口${element}属性蓝色菱形核心水晶`,
      persona: `忠实听从御刃者指令的${element}属性泛用战斗异刃，擅长协助警戒、探索与战场支援。`,
      voice: '干脆利落、服从指挥、不抢主角戏份的可靠护卫口吻。',
      greeting: `同调完成。${element}属性${weapon}异刃「${name}」，听候御刃者差遣。`,
      safetyTier: 'adult',
    };
  }

  function buildCoreChipReward(crystal, rng = Math.random, { forceEpic = false } = {}) {
    const epicPool = CORE_CHIP_REWARD_CATALOG.filter(c => c.epic);
    const useEpic = forceEpic || (crystal?.id === 'legendary' && rng() < 0.55) || rng() < 0.25;
    const pool = useEpic ? epicPool : CORE_CHIP_REWARD_CATALOG;
    const picked = pool[Math.floor(rng() * pool.length)] || CORE_CHIP_REWARD_CATALOG[0];
    return {
      id: `REWARD-CHIP-${picked.id}-${Date.now().toString(36)}-${Math.floor(rng() * 900 + 100)}`,
      itemKey: picked.name,
      name: picked.name,
      rarity: `${picked.quality}·以太核心晶片`,
      quality: picked.quality,
      rewardKind: 'core_chip',
      element: '以太',
      weapon: picked.slot,
      power: picked.epic ? '高阶强化道具' : '常规强化道具',
      isRare: false,
      isItemReward: true,
      isHighGradeItem: Boolean(picked.epic),
      iconUrl: GACHA_UI_ASSETS.rewards.core_chip,
      greeting: picked.desc,
      itemMeta: {
        quality: picked.quality,
        type: picked.type,
        slot: picked.slot,
        desc: picked.desc,
        effects: picked.effects,
        value: picked.value,
        tags: ['核心同调', '核心晶片'],
        source: '核心同调奖池',
      },
    };
  }

  function buildPouchGiftReward(crystal, rng = Math.random, { forceEpic = false } = {}) {
    const epicPool = POUCH_GIFT_REWARD_CATALOG.filter(g => g.epic);
    const useEpic = forceEpic || (crystal?.id === 'legendary' && rng() < 0.45) || rng() < 0.25;
    const pool = useEpic ? epicPool : POUCH_GIFT_REWARD_CATALOG;
    const picked = pool[Math.floor(rng() * pool.length)] || POUCH_GIFT_REWARD_CATALOG[0];
    return {
      id: `REWARD-GIFT-${picked.id}-${Date.now().toString(36)}-${Math.floor(rng() * 900 + 100)}`,
      itemKey: picked.name,
      name: picked.name,
      rarity: `${picked.quality}·诺彭信赖甜点`,
      quality: picked.quality,
      rewardKind: 'pouch_gift',
      element: '信赖',
      weapon: '礼盒',
      power: picked.epic ? '精选信赖礼盒' : '常规信赖甜点',
      isRare: false,
      isItemReward: true,
      isHighGradeItem: Boolean(picked.epic),
      iconUrl: GACHA_UI_ASSETS.rewards.pouch_gift,
      greeting: picked.desc,
      itemMeta: {
        quality: picked.quality,
        type: picked.type,
        slot: picked.slot,
        desc: picked.desc,
        effects: picked.effects,
        value: picked.value,
        tags: ['核心同调', '信赖甜点'],
        source: '核心同调奖池',
      },
    };
  }

  function buildBoosterPackReward(crystal, preferredBoosterId = '', rng = Math.random) {
    const keys = Object.keys(IDEA_BOOSTERS);
    const bId = (preferredBoosterId && IDEA_BOOSTERS[preferredBoosterId] && rng() < 0.5)
      ? preferredBoosterId
      : (keys[Math.floor(rng() * keys.length)] || 'bravery');
    const booster = IDEA_BOOSTERS[bId] || IDEA_BOOSTERS.bravery;
    const qty = crystal?.id === 'legendary' ? 2 : 1;
    return {
      id: `REWARD-BOOSTER-${bId}-${Date.now().toString(36)}-${Math.floor(rng() * 900 + 100)}`,
      boosterId: bId,
      qty,
      itemKey: booster.itemName,
      name: `${booster.itemName} ×${qty}`,
      rarity: '优良·理念增幅补给',
      quality: '优良',
      rewardKind: 'booster_pack',
      element: booster.elements.join('/'),
      weapon: '增幅瓶',
      power: `定向提升 ${booster.elements.join('/')}`,
      isRare: false,
      isItemReward: true,
      isHighGradeItem: false,
      iconUrl: booster.iconUrl,
      greeting: `${booster.desc}，已自动补充至增幅器库存与 MVU 背包。`,
      itemMeta: {
        quality: '优良',
        type: '消耗品',
        slot: '随身',
        desc: booster.desc,
        tags: ['核心同调', '理念增幅器'],
        source: '核心同调奖池',
      },
    };
  }

  function buildWorkEpicEquipmentReward(workId = 'xb2', crystal = null, rng = Math.random, { forceEpic = false, forceSsr = false } = {}) {
    const cleanWork = WORK_NATIVE_POOL_CONFIG[workId] ? workId : 'xb2';
    const workCfg = WORK_NATIVE_POOL_CONFIG[cleanWork] || WORK_NATIVE_POOL_CONFIG.xb2;
    const catalog = EPIC_WORK_EQUIPMENT_CATALOG[cleanWork] || EPIC_WORK_EQUIPMENT_CATALOG.xb2;
    const ssrPool = catalog.filter(c => c.ssr);
    const epicPool = catalog.filter(c => c.epic);
    let pool = catalog;
    if (forceSsr && ssrPool.length) pool = ssrPool;
    else if ((forceEpic || (crystal?.id === 'legendary' && rng() < 0.65)) && epicPool.length) pool = epicPool;
    const picked = pool[Math.floor(rng() * pool.length)] || catalog[0];
    return {
      id: `REWARD-EQUIP-${picked.id}-${Date.now().toString(36)}-${Math.floor(rng() * 900 + 100)}`,
      itemKey: picked.name,
      name: picked.name,
      rarity: `${picked.quality}·${cleanWork.toUpperCase()}专属武装`,
      quality: picked.quality,
      rewardKind: 'work_equipment',
      workId: cleanWork,
      element: '以太',
      weapon: picked.slot,
      power: picked.ssr ? 'SSR 顶级史诗武装' : (picked.epic ? '史诗核心武装' : '精良战术武装'),
      isRare: false,
      isSsrEquipment: Boolean(picked.ssr),
      isItemReward: true,
      isHighGradeItem: Boolean(picked.epic || picked.ssr || forceEpic || forceSsr),
      iconUrl: picked.ssr ? GACHA_UI_ASSETS.rewards.ssr_crest : GACHA_UI_ASSETS.rewards.core_chip,
      greeting: picked.desc,
      itemMeta: {
        quality: picked.quality,
        type: picked.type,
        slot: picked.slot,
        desc: picked.desc,
        effects: picked.effects,
        value: picked.value,
        tags: ['核心同调', `${cleanWork.toUpperCase()}专属武装`],
        source: workCfg.title,
      },
    };
  }

  function buildAdventureTokenReward(workId = 'xb2', _crystal = null, rng = Math.random) {
    const cleanWork = WORK_ADVENTURE_TOKENS[workId] ? workId : 'xb2';
    const token = WORK_ADVENTURE_TOKENS[cleanWork] || WORK_ADVENTURE_TOKENS.xb2;
    return {
      id: `REWARD-TOKEN-${cleanWork}-${Date.now().toString(36)}-${Math.floor(rng() * 900 + 100)}`,
      itemKey: token.name,
      name: token.name,
      rarity: `${token.quality || '稀有'}·秘境奇遇信物`,
      quality: token.quality || '稀有',
      rewardKind: 'adventure_token',
      workId: cleanWork,
      element: '奇遇',
      weapon: '秘境信物',
      power: '触发秘境探索与支线偶遇',
      isRare: false,
      isItemReward: true,
      isHighGradeItem: false,
      iconUrl: GACHA_UI_ASSETS.crystals.origin,
      greeting: token.desc,
      itemMeta: {
        quality: token.quality || '稀有',
        type: '奇遇信物',
        slot: '随身',
        desc: token.desc,
        effects: { 探索奇遇: '秘境坐标解锁' },
        value: 880,
        tags: ['核心同调', '秘境奇遇信物'],
        source: (WORK_NATIVE_POOL_CONFIG[cleanWork] || WORK_NATIVE_POOL_CONFIG.xb2).title,
      },
    };
  }

  function resolveHeroProfileAttributes(picked, fallbackWork = 'xb2') {
    const k = picked?.knownInformation || picked?.knownInfo || {};
    const abilityText = safeText(picked?.ability || k.能力 || k.代表战技 || '').trim();
    const weaponRaw = safeText(k.武器 || k.代表武器 || k.武装 || '').trim();
    const elemRaw = safeText(k.属性 || k.元素 || '').trim();
    const combined = `${abilityText} ${weaponRaw} ${safeText(picked?.title)} ${safeText(picked?.identity)}`;

    let element = elemRaw;
    if (!element) {
      const m = combined.match(/(火|水|风|雷|地|冰|光|暗)/);
      if (m) element = m[1];
      else {
        const w = safeText(picked?.work || fallbackWork).toLowerCase();
        element = w === 'xb1' || w === 'fc' ? '以太' : (w === 'xbx' ? 'BLADE' : '起源');
      }
    }

    let weapon = weaponRaw;
    if (!weapon) {
      if (abilityText) weapon = abilityText.split(/[，。；、\n]/)[0].trim().slice(0, 18);
      if (!weapon) weapon = safeText(picked?.title || picked?.roles?.[0] || '本人随身武装').trim().slice(0, 18);
    }

    const power = safeText(picked?.combatPower || picked?.basePower || 'T3 战场王牌级').trim();
    const isSsr = /T0|T1|T2/i.test(power);
    return { element, weapon, power, isSsr };
  }

  function generateNonRareReward(crystal, preferredElements = [], boosterId = '', rng = Math.random, { forceHighGrade = false, workId = 'xb2', allowCommonBlade = true } = {}) {
    if (forceHighGrade) {
      // Ten-pull & 40-pity high-grade floor NEVER falls back to pouch_gift desserts!
      return (!allowCommonBlade || rng() < 0.65)
        ? buildWorkEpicEquipmentReward(workId, crystal, rng, { forceEpic: true })
        : buildCoreChipReward(crystal, rng, { forceEpic: true });
    }
    const r = rng();
    if (!allowCommonBlade) {
      if (r < 0.36) return buildWorkEpicEquipmentReward(workId, crystal, rng);
      if (r < 0.62) return buildCoreChipReward(crystal, rng);
      if (r < 0.80) return buildPouchGiftReward(crystal, rng);
      return rng() < 0.65
        ? buildAdventureTokenReward(workId, crystal, rng)
        : buildBoosterPackReward(crystal, boosterId, rng);
    }
    if (r < 0.30) return buildCoreChipReward(crystal, rng);
    if (r < 0.48) return buildPouchGiftReward(crystal, rng);
    if (r < 0.62) return buildWorkEpicEquipmentReward(workId, crystal, rng);
    if (r < 0.80) return buildBoosterPackReward(crystal, boosterId, rng);
    return generateCommonBlade(preferredElements, rng);
  }

  function buildDuplicateConversionResult(baseName, element, crystal, rng = Math.random) {
    const bId = resolveBoosterIdByElementOrRole('', { 已知信息: element });
    const booster = IDEA_BOOSTERS[bId] || IDEA_BOOSTERS.bravery;
    const g = phoneState.gacha;
    g.starlightCores = Number(g.starlightCores || 0) + 25;
    g.boosters[bId] = Number(g.boosters[bId] || 0) + 1;
    adjustPlayerInventoryInMvu(booster.itemName, 1, {
      quality: '稀有',
      type: '消耗品',
      slot: '随身',
      desc: booster.desc,
      source: '同调毕业回馈',
    });
    return {
      id: `REWARD-STARLIGHT-${Date.now().toString(36)}-${Math.floor(rng() * 900 + 100)}`,
      name: `${baseName} · 星辉回响`,
      rarity: 'SSR·毕业转化 (+25 星辉)',
      element: element || '星辉',
      weapon: '星辉晶核 ×25',
      power: `契合回馈 · ${booster.itemName} ×1`,
      isRare: false,
      isHighGradeItem: true,
      isDuplicateConversion: true,
      starlightConverted: 25,
      iconUrl: GACHA_UI_ASSETS.rewards.starlight,
      greeting: `已觉醒共鸣转化为「星辉晶核 ×25」与「${booster.itemName} ×1」（可在兑换所自选奖励）。`,
      crystalType: crystal.id,
      pulledAt: nowLabel(),
    };
  }

  function buildGuestBreakthroughResult(guest, crystal, rng = Math.random) {
    const g = phoneState.gacha;
    if (!g.guestBreakthroughs || typeof g.guestBreakthroughs !== 'object') g.guestBreakthroughs = {};
    const prevBt = Math.max(0, Math.trunc(Number(g.guestBreakthroughs[guest.id]) || 0));
    const nextBt = prevBt + 1;
    g.guestBreakthroughs[guest.id] = nextBt;
    g.starlightCores = Number(g.starlightCores || 0) + 35;
    const epicChip = CORE_CHIP_REWARD_CATALOG.find(c => c.epic) || CORE_CHIP_REWARD_CATALOG[0];
    if (epicChip) {
      adjustPlayerInventoryInMvu(epicChip.name, 1, {
        quality: epicChip.quality,
        type: epicChip.type,
        slot: epicChip.slot,
        desc: epicChip.desc,
        effects: epicChip.effects,
        value: epicChip.value,
        tags: ['核心同调', '共鸣突破赠礼'],
        source: `${guest.name} 共鸣突破回馈`,
      });
    }
    const form = resolveGuestFormEntry(guest, guest.defaultFormId) || guest.forms[0];
    return {
      id: `REWARD-GUEST-BT-${guest.id}-${nextBt}-${Date.now().toString(36)}`,
      guestId: guest.id,
      name: `${guest.name}${guest.altName ? `⇄${guest.altName}` : ''} · 共鸣突破 Lv.${nextBt}`,
      rarity: 'SSR·共鸣突破 (+1 突破阶 / +35 星辉 / +1 史诗晶片)',
      element: guest.element || '风',
      weapon: `突破阶 +1 · ${epicChip?.name || '史诗晶片'}`,
      power: `共鸣突破第 ${nextBt} 阶`,
      isRare: false,
      isHighGradeItem: true,
      isDuplicateConversion: true,
      isGuestBreakthrough: true,
      breakthroughLevel: nextBt,
      starlightConverted: 35,
      bonusChipName: epicChip?.name || '',
      rewardKind: 'guest_breakthrough',
      iconUrl: form?.avatarUrl || GACHA_UI_ASSETS.rewards.starlight,
      greeting: `检测到「${guest.name}」已在同伴队列中，自动转化为「共鸣突破 Lv.${nextBt}」：突破阶 +1、星辉晶核 +35、${epicChip?.name || '史诗核心晶片'} ×1 已直入背包，绝无重复角色冲突。`,
      crystalType: crystal.id,
      pulledAt: nowLabel(),
    };
  }

  function computeBatchShardCost(crystalType, count = 1) {
    const crystal = CRYSTAL_TYPES[crystalType] || CRYSTAL_TYPES.common;
    const perCost = Math.max(1, Math.trunc(Number(crystal.shardCost) || 1));
    const n = Math.max(1, Math.trunc(Number(count) || 1));
    return n >= 10 ? Math.max(1, Math.ceil(perCost * n * 0.9)) : perCost * n;
  }

  function computeBatchPullCost(crystalType, count = 1, statOverride = null) {
    if (!phoneState) loadPhoneState();
    const crystal = CRYSTAL_TYPES[crystalType] || CRYSTAL_TYPES.common;
    const n = Math.max(1, Math.trunc(Number(count) || 1));
    const perShardCost = Math.max(1, Math.trunc(Number(crystal.shardCost) || 1));
    const stat = statOverride || getLiveStatData();
    const stocks = getLiveCrystalStocks(stat);
    const liveCrystalStock = Math.max(0, Math.trunc(Number(stocks[crystal.id]) || 0));
    const crystalUsed = Math.min(n, liveCrystalStock);
    const remainingPulls = Math.max(0, n - crystalUsed);
    const shardCost = remainingPulls === 0
      ? 0
      : (n >= 10 ? Math.max(1, Math.ceil(perShardCost * remainingPulls * 0.9)) : perShardCost * remainingPulls);
    const liveShards = getLiveOriginShards(stat);
    return {
      crystal,
      count: n,
      perShardCost,
      liveCrystalStock,
      crystalUsed,
      remainingPulls,
      shardCost,
      liveShards,
      affordable: liveShards >= shardCost,
    };
  }

  function consumePullResources(costInfo, summaryLabel = '') {
    const g = phoneState.gacha;
    if (costInfo.crystalUsed > 0) {
      const nextCrystal = Math.max(0, costInfo.liveCrystalStock - costInfo.crystalUsed);
      g.crystals[costInfo.crystal.id] = nextCrystal;
      if (!g.mvuSyncedStock || typeof g.mvuSyncedStock !== 'object') g.mvuSyncedStock = {};
      g.mvuSyncedStock[costInfo.crystal.itemName] = nextCrystal;
      adjustPlayerInventoryInMvu(costInfo.crystal.itemName, -costInfo.crystalUsed, {
        quality: '稀有',
        type: '消耗品',
        slot: '随身',
        source: summaryLabel || `以太终端同调消耗 ${costInfo.crystal.itemName}`,
      });
    }
    if (costInfo.shardCost > 0) {
      adjustOriginShardsInMvu(-costInfo.shardCost, summaryLabel || `以太终端同调（${costInfo.crystal.shortLabel}）消耗 ${costInfo.shardCost} 起源碎片`);
    }
  }

  function rollSingleResonance({
    crystalType = 'common',
    boosterId = '',
    boosterCount = 0,
    poolMode = 'work_native',
    wishRoleId = '',
    guestId = '',
    rng = Math.random,
    luck = null,
    skipShardCharge = false,
    forceHighGrade = false,
  } = {}) {
    if (!phoneState) loadPhoneState();
    const g = phoneState.gacha;
    const stat = getLiveStatData();
    const workId = activeWorkId(stat);
    const workCfg = WORK_NATIVE_POOL_CONFIG[workId] || WORK_NATIVE_POOL_CONFIG.xb2;
    const crystal = CRYSTAL_TYPES[crystalType] || CRYSTAL_TYPES.common;
    const booster = boosterId && IDEA_BOOSTERS[boosterId] ? IDEA_BOOSTERS[boosterId] : null;
    const usedBoosters = booster ? clamp(Math.trunc(boosterCount), 0, 5) : 0;

    // Pre-check guest pool opening status before consuming any currency or crystal
    const normalizedPool = ['work_native', 'alrest_blade', 'guest_limited', 'origin_hero'].includes(poolMode)
      ? poolMode
      : 'work_native';
    let featuredGuest = null;
    let guestStatus = null;
    if (normalizedPool === 'guest_limited') {
      const registry = getGuestRegistry();
      featuredGuest = (guestId && findGuestEntry(guestId)) || registry[0] || null;
      guestStatus = featuredGuest ? getOpeningGuestStatus(featuredGuest.id, stat) : null;
      if (!featuredGuest || guestStatus?.isDisabled) {
        return {
          ok: false,
          disabled: true,
          error: '该异域来客在开场大厅已设为「本局不启用」，限定池处于安全休眠状态（未消耗任何水晶或碎片）。',
        };
      }
    }

    let costInfo = null;
    if (!skipShardCharge) {
      costInfo = computeBatchPullCost(crystal.id, 1, stat);
      if (!costInfo.affordable) {
        return {
          ok: false,
          error: `起源碎片不足（${crystal.shortLabel}优先消耗「${crystal.itemName}」×1，不足需 ${costInfo.shardCost} 枚起源碎片，当前仅剩 ${costInfo.liveShards} 枚），完成委托可自动获赠水晶与碎片。`,
        };
      }
    }
    if (usedBoosters > 0 && Number(g.boosters[booster.id] || 0) < usedBoosters) {
      return { ok: false, error: `${booster.itemName}数量不足。` };
    }

    if (!skipShardCharge && costInfo) {
      consumePullResources(costInfo, `以太终端同调（${crystal.shortLabel}）`);
    }
    if (usedBoosters > 0) {
      g.boosters[booster.id] = Math.max(0, Number(g.boosters[booster.id] || 0) - usedBoosters);
      adjustPlayerInventoryInMvu(booster.itemName, -usedBoosters, {
        quality: '稀有',
        type: '消耗品',
        slot: '随身',
        source: '核心同调心愿消耗',
      });
    }

    g.totalPulls = Number(g.totalPulls || 0) + 1;
    const starlightEarned = Math.max(1, Math.trunc(Number(crystal.starlightPerPull) || 1));
    g.starlightCores = Number(g.starlightCores || 0) + starlightEarned;

    const effectiveLuck = (Number.isFinite(Number(luck)) && Number(luck) > 0)
      ? Math.trunc(Number(luck))
      : computeDynamicLuck(stat);
    const luckFactor = Math.max(0.95, Math.sqrt(Math.max(1, effectiveLuck)) * 0.015 + 0.92);
    const preferredElements = booster ? booster.elements : [];
    const wishStrength = usedBoosters > 0 ? usedBoosters : (booster ? 0.5 : 0);
    const seedGroup = SAVE_SEED_GROUPS[g.seedGroupIndex % SAVE_SEED_GROUPS.length] || SAVE_SEED_GROUPS[0];

    const nextPity40 = Number(g.pity40 || 0) + 1;
    const nextPity80 = Number(g.pity80 || 0) + 1;
    const nextPityPoints = Number(g.pityPoints || 0) + crystal.pityPoints;
    const hitPity40 = nextPity40 >= 40;
    const hitPity80 = nextPity80 >= 80;

    const applyPityOutcome = tier => {
      if (tier === 'ssr') {
        g.pity80 = 0;
        g.pity40 = 0;
        g.pityPoints = 0;
      } else if (tier === 'sr') {
        g.pity40 = 0;
        g.pity80 = hitPity80 ? 0 : Math.min(79, nextPity80);
        g.pityPoints = 0;
      } else {
        g.pity40 = Math.min(39, nextPity40);
        g.pity80 = Math.min(79, nextPity80);
        g.pityPoints = Math.min(100, nextPityPoints);
      }
    };

    const recordHistory = item => {
      g.history.unshift({
        id: item.id,
        name: item.name,
        rarity: item.rarity,
        element: item.element,
        weapon: item.weapon,
        time: item.pulledAt,
        isRare: Boolean(item.isRare),
        rewardKind: item.rewardKind || (item.isRare ? 'rare_blade' : 'reward'),
        poolMode: normalizedPool,
      });
      g.history = g.history.slice(0, 60);
    };

    const persistNonRareDrop = item => {
      item.crystalType = crystal.id;
      item.pulledAt = nowLabel();
      item.starlightEarned = starlightEarned;
      item.poolMode = normalizedPool;
      item.luckUsed = effectiveLuck;
      item.realCrystalsUsed = costInfo ? costInfo.crystalUsed : 0;
      item.shardCost = costInfo ? costInfo.shardCost : 0;
      if (forceHighGrade) item.isTenPullGuarantee = true;
      if (item.rewardKind === 'common_blade') {
        g.commonBlades.unshift(item);
        g.commonBlades = g.commonBlades.slice(0, 40);
      } else if (item.rewardKind === 'booster_pack' && item.boosterId) {
        g.boosters[item.boosterId] = Number(g.boosters[item.boosterId] || 0) + Number(item.qty || 1);
        adjustPlayerInventoryInMvu(item.itemKey, Number(item.qty || 1), item.itemMeta);
      } else if (item.isItemReward && item.itemKey) {
        adjustPlayerInventoryInMvu(item.itemKey, 1, item.itemMeta);
      }
      recordHistory(item);
      savePhoneState();
      return item;
    };

    // Pool 2: 异域来客·双形态限定 UP 池 (GUEST-CHAR-CARTETHYIA-001)
    if (normalizedPool === 'guest_limited' && featuredGuest) {
      const upChance = Math.min(0.45, (crystal.id === 'legendary' ? 0.16 : (crystal.id === 'rare' ? 0.08 : 0.032)) * luckFactor * (1 + 0.06 * wishStrength));
      const hitUp = hitPity80 || rng() < upChance || (forceHighGrade && rng() < 0.22);
      if (hitUp) {
        applyPityOutcome('ssr');
        const alreadyOwned = Boolean(
          guestStatus?.isStarter
          || guestStatus?.inStat
          || g.ownedGuestIds.includes(featuredGuest.id)
          || stat?.角色状态?.[featuredGuest.id],
        );
        if (!alreadyOwned) {
          if (!Array.isArray(g.ownedGuestIds)) g.ownedGuestIds = [];
          g.ownedGuestIds.push(featuredGuest.id);
          const form = resolveGuestFormEntry(featuredGuest, featuredGuest.defaultFormId) || featuredGuest.forms[0];
          const result = {
            id: featuredGuest.id,
            name: form?.name || featuredGuest.name,
            altName: featuredGuest.altName || '',
            rarity: featuredGuest.rarity || 'SSR·异域双形态',
            element: featuredGuest.element || '风',
            weapon: featuredGuest.weapon || '三权剑 / 风潮巨剑',
            role: featuredGuest.role || '双形态强袭',
            power: form?.power || 'T2 城市毁灭级·巅峰',
            isRare: true,
            isSsr: true,
            isGuest: true,
            multiForm: true,
            poolMode: 'guest_limited',
            activeFormId: form?.id || featuredGuest.defaultFormId,
            forms: featuredGuest.forms,
            accent: form?.accentColor || featuredGuest.accent || '#8FC7E8',
            avatar: form?.avatarUrl || '',
            portraitUrls: form?.portraitUrls || [],
            wbProId: form?.wbProId || null,
            wbLiteId: form?.wbLiteId || null,
            identity: form?.identity || featuredGuest.name,
            faction: featuredGuest.faction || '异域来客',
            appearance: form?.appearance || '',
            persona: form?.persona || '',
            voice: form?.voice || '',
            greeting: form?.greeting || '',
            safetyTier: featuredGuest.safetyTier || 'adult',
            crystalType: crystal.id,
            pulledAt: nowLabel(),
            starlightEarned,
            luckUsed: effectiveLuck,
            pityTriggered: hitPity80,
            pity80Triggered: hitPity80,
            isTenPullGuarantee: Boolean(forceHighGrade),
          };
          recordHistory(result);
          savePhoneState();
          return {
            ok: true,
            result,
            pityTriggered: hitPity80,
            pity40Triggered: false,
            pity80Triggered: hitPity80,
            luckUsed: effectiveLuck,
            realCrystalsUsed: costInfo ? costInfo.crystalUsed : 0,
            shardCost: costInfo ? costInfo.shardCost : 0,
          };
        }
        const btRes = buildGuestBreakthroughResult(featuredGuest, crystal, rng);
        btRes.starlightEarned = starlightEarned;
        btRes.luckUsed = effectiveLuck;
        btRes.pity80Triggered = hitPity80;
        btRes.isTenPullGuarantee = Boolean(forceHighGrade);
        recordHistory(btRes);
        savePhoneState();
        return {
          ok: true,
          result: btRes,
          pityTriggered: hitPity80,
          pity40Triggered: false,
          pity80Triggered: hitPity80,
          luckUsed: effectiveLuck,
          realCrystalsUsed: costInfo ? costInfo.crystalUsed : 0,
          shardCost: costInfo ? costInfo.shardCost : 0,
        };
      }
      if (hitPity40 || forceHighGrade) {
        if (hitPity40) applyPityOutcome('sr');
        else applyPityOutcome('none');
        const eq = persistNonRareDrop(generateNonRareReward(crystal, preferredElements, booster?.id || '', rng, { forceHighGrade: true, workId, allowCommonBlade: false }));
        eq.pity40Triggered = hitPity40;
        return {
          ok: true,
          result: eq,
          pityTriggered: hitPity40,
          pity40Triggered: hitPity40,
          pity80Triggered: false,
          luckUsed: effectiveLuck,
          realCrystalsUsed: costInfo ? costInfo.crystalUsed : 0,
          shardCost: costInfo ? costInfo.shardCost : 0,
        };
      }
      applyPityOutcome('none');
      const reward = persistNonRareDrop(generateNonRareReward(crystal, preferredElements, booster?.id || '', rng, { forceHighGrade: false, workId, allowCommonBlade: false }));
      return {
        ok: true,
        result: reward,
        pityTriggered: false,
        pity40Triggered: false,
        pity80Triggered: false,
        luckUsed: effectiveLuck,
        realCrystalsUsed: costInfo ? costInfo.crystalUsed : 0,
        shardCost: costInfo ? costInfo.shardCost : 0,
      };
    }

    // Pool 3: 时空结缘池（结缘邂逅契机信物，按原著真实定位生成，不再随机硬塞8属性与模板武装）
    if (normalizedPool === 'origin_hero') {
      const allProfiles = getAllWorldbookCharacters().filter(p => p?.id && p?.name && !p.hardDesireLocked && !isSecondaryGuestFormId(p.id));
      const statRoles = stat?.角色状态 || {};
      const ownedHeroSet = new Set(g.ownedHeroIds || []);
      const ownedGuestSet = new Set(g.ownedGuestIds || []);
      const available = allProfiles.filter(p => {
        const canonId = canonicalizeRoleId(p.id) || p.id;
        if (statRoles[p.id] || statRoles[canonId]) return false;
        if (g.ownedRareIds.includes(p.id) || g.ownedRareIds.includes(canonId)) return false;
        if (ownedHeroSet.has(p.id) || ownedHeroSet.has(canonId) || ownedGuestSet.has(canonId)) return false;
        if (findGuestEntry(canonId) && getOpeningGuestStatus(canonId, stat).isDisabled) return false;
        return true;
      });
      const heroChance = Math.min(0.65, crystal.baseRareChance * 1.25 * luckFactor * (1 + 0.05 * wishStrength));
      const hitHero = hitPity80
        || (nextPityPoints >= 100 && available.length > 0)
        || (hitPity40 && available.length > 0)
        || (forceHighGrade && available.length > 0 && rng() < 0.45)
        || (rng() < heroChance);

      if (hitHero && allProfiles.length) {
        if (available.length) {
          let picked = available[Math.floor(rng() * available.length)];
          if (wishRoleId) {
            const wished = available.find(p => p.id === wishRoleId);
            if (wished && rng() < 0.55) picked = wished;
          }
          const attrs = resolveHeroProfileAttributes(picked, picked.work || workId);
          applyPityOutcome((attrs.isSsr || hitPity80) ? 'ssr' : 'sr');
          if (!Array.isArray(g.ownedHeroIds)) g.ownedHeroIds = [];
          g.ownedHeroIds.push(picked.id);
          const result = {
            id: picked.id,
            name: picked.name,
            gender: picked.gender || '',
            rarity: attrs.isSsr ? 'SSR·结缘邂逅契机' : 'SR·结缘邂逅契机',
            element: attrs.element,
            weapon: attrs.weapon,
            role: safeText(picked.roles?.[0] || '结缘同伴').trim(),
            power: attrs.power,
            work: picked.work || workId,
            isRare: true,
            isBondToken: true,
            isCrossWorkEcho: true,
            poolMode: 'origin_hero',
            rewardKind: 'bond_token',
            bondMethodOptions: ['story_foreshadow', 'ether_dm'],
            accent: '#38bdf8',
            identity: `${safeText(picked.title || picked.roles?.[0] || '原著人物').trim()}（结缘邂逅契机）`,
            faction: `${safeText(picked.work || 'origin').toUpperCase()} 时空结缘`,
            persona: picked.knownInformation?.行为与气质 || picked.knownInfo?.行为与气质 || picked.identity || '循着旅途契机而来的原著同伴，严格保持本传性格与实力定位。',
            voice: '严格保持该角色原著性格、背景与惯用称呼，不做无端数值魔改。',
            greeting: `结缘契机「${picked.name}」已入手：可选择「作为旅途自然偶遇伏笔注入」或「先发来一封以太私信结识」。`,
            safetyTier: picked.hardDesireLocked ? 'minor' : (picked.nonHumanDesire ? 'nonhuman' : 'adult'),
            crystalType: crystal.id,
            pulledAt: nowLabel(),
            starlightEarned,
            luckUsed: effectiveLuck,
            pityTriggered: hitPity40 || hitPity80 || nextPityPoints >= 100,
            pity40Triggered: hitPity40,
            pity80Triggered: hitPity80,
            isTenPullGuarantee: Boolean(forceHighGrade),
          };
          recordHistory(result);
          savePhoneState();
          return {
            ok: true,
            result,
            pityTriggered: Boolean(result.pityTriggered),
            pity40Triggered: hitPity40,
            pity80Triggered: hitPity80,
            luckUsed: effectiveLuck,
            realCrystalsUsed: costInfo ? costInfo.crystalUsed : 0,
            shardCost: costInfo ? costInfo.shardCost : 0,
          };
        }
        applyPityOutcome('ssr');
        const dupSrc = allProfiles[Math.floor(rng() * allProfiles.length)];
        const conv = buildDuplicateConversionResult(dupSrc.name, '时空', crystal, rng);
        conv.starlightEarned = starlightEarned;
        conv.luckUsed = effectiveLuck;
        recordHistory(conv);
        savePhoneState();
        return {
          ok: true,
          result: conv,
          pityTriggered: hitPity80,
          pity40Triggered: false,
          pity80Triggered: hitPity80,
          luckUsed: effectiveLuck,
          realCrystalsUsed: costInfo ? costInfo.crystalUsed : 0,
          shardCost: costInfo ? costInfo.shardCost : 0,
        };
      }
      if (hitPity40 || forceHighGrade) {
        if (hitPity40) applyPityOutcome('sr');
        else applyPityOutcome('none');
        const reward = persistNonRareDrop(generateNonRareReward(crystal, preferredElements, booster?.id || '', rng, { forceHighGrade: true, workId, allowCommonBlade: false }));
        reward.pity40Triggered = hitPity40;
        return {
          ok: true,
          result: reward,
          pityTriggered: hitPity40,
          pity40Triggered: hitPity40,
          pity80Triggered: false,
          luckUsed: effectiveLuck,
          realCrystalsUsed: costInfo ? costInfo.crystalUsed : 0,
          shardCost: costInfo ? costInfo.shardCost : 0,
        };
      }
      applyPityOutcome('none');
      const reward = persistNonRareDrop(generateNonRareReward(crystal, preferredElements, booster?.id || '', rng, { forceHighGrade: false, workId, allowCommonBlade: false }));
      return {
        ok: true,
        result: reward,
        pityTriggered: false,
        pity40Triggered: false,
        pity80Triggered: false,
        luckUsed: effectiveLuck,
        realCrystalsUsed: costInfo ? costInfo.crystalUsed : 0,
        shardCost: costInfo ? costInfo.shardCost : 0,
      };
    }

    // Pool 1 (Non-XB2 / Torna worlds when poolMode === 'work_native'): Work-adaptive equipment/chips/gifts/tokens
    if (normalizedPool === 'work_native' && !workCfg.useRareBlades) {
      if (hitPity80) {
        applyPityOutcome('ssr');
        const ssrEquip = persistNonRareDrop(buildWorkEpicEquipmentReward(workId, crystal, rng, { forceSsr: true }));
        ssrEquip.pityTriggered = true;
        ssrEquip.pity80Triggered = true;
        return {
          ok: true,
          result: ssrEquip,
          pityTriggered: true,
          pity40Triggered: false,
          pity80Triggered: true,
          luckUsed: effectiveLuck,
          realCrystalsUsed: costInfo ? costInfo.crystalUsed : 0,
          shardCost: costInfo ? costInfo.shardCost : 0,
        };
      }
      if (hitPity40 || forceHighGrade) {
        if (hitPity40) applyPityOutcome('sr');
        else applyPityOutcome('none');
        const eq = persistNonRareDrop(generateNonRareReward(crystal, preferredElements, booster?.id || '', rng, { forceHighGrade: true, workId, allowCommonBlade: false }));
        eq.pityTriggered = hitPity40;
        eq.pity40Triggered = hitPity40;
        return {
          ok: true,
          result: eq,
          pityTriggered: hitPity40,
          pity40Triggered: hitPity40,
          pity80Triggered: false,
          luckUsed: effectiveLuck,
          realCrystalsUsed: costInfo ? costInfo.crystalUsed : 0,
          shardCost: costInfo ? costInfo.shardCost : 0,
        };
      }
      const ssrChance = Math.min(0.32, crystal.baseRareChance * 0.65 * luckFactor);
      if (rng() < ssrChance) {
        const ssrEquip = persistNonRareDrop(buildWorkEpicEquipmentReward(workId, crystal, rng, { forceSsr: true }));
        applyPityOutcome('ssr');
        return {
          ok: true,
          result: ssrEquip,
          pityTriggered: false,
          pity40Triggered: false,
          pity80Triggered: false,
          luckUsed: effectiveLuck,
          realCrystalsUsed: costInfo ? costInfo.crystalUsed : 0,
          shardCost: costInfo ? costInfo.shardCost : 0,
        };
      }
      applyPityOutcome('none');
      const reward = persistNonRareDrop(generateNonRareReward(crystal, preferredElements, booster?.id || '', rng, { forceHighGrade: false, workId, allowCommonBlade: false }));
      return {
        ok: true,
        result: reward,
        pityTriggered: false,
        pity40Triggered: false,
        pity80Triggered: false,
        luckUsed: effectiveLuck,
        realCrystalsUsed: costInfo ? costInfo.crystalUsed : 0,
        shardCost: costInfo ? costInfo.shardCost : 0,
      };
    }

    // Pool 1 (XB2 / Torna native, OR voluntary 'alrest_blade' cross-work sub-pool): 22 Rare Blades + 40/80 Pity
    const unownedRares = RARE_BLADE_POOL.filter(b => !g.ownedRareIds.includes(b.id));
    const legacyPityHit = unownedRares.length > 0 && nextPityPoints >= 100;
    const pityTriggered = unownedRares.length > 0 && (hitPity80 || hitPity40 || legacyPityHit);

    const ideaFactor = 1 + 0.05 * (5 + wishStrength);
    const poolRatio = unownedRares.length / RARE_BLADE_POOL.length;
    const rareChance = unownedRares.length === 0
      ? 0
      : Math.min(0.88, crystal.baseRareChance * luckFactor * (0.75 + 0.25 * ideaFactor) * (0.45 + 0.55 * poolRatio));

    let chosenRare = null;
    let pity40Triggered = false;
    let pity80Triggered = false;

    if (pityTriggered) {
      if (hitPity80) {
        pity80Triggered = true;
        const ssrUnowned = unownedRares.filter(b => String(b.rarity || '').startsWith('SSR'));
        const ssrOrAll = ssrUnowned.length ? ssrUnowned : unownedRares;
        chosenRare = pickWeightedRareBlade(ssrOrAll, seedGroup, preferredElements, wishStrength, rng, wishRoleId);
        applyPityOutcome('ssr');
      } else {
        pity40Triggered = hitPity40;
        const bucketUnowned = g.pityClaims < 3
          ? seedGroup.pityBucket.map(id => RARE_BLADE_BY_ID[id]).filter(b => b && !g.ownedRareIds.includes(b.id))
          : [];
        const pityPool = bucketUnowned.length ? bucketUnowned : unownedRares;
        chosenRare = pickWeightedRareBlade(pityPool, seedGroup, preferredElements, wishStrength, rng, wishRoleId);
        g.pityClaims = Number(g.pityClaims || 0) + 1;
        applyPityOutcome(String(chosenRare?.rarity || '').startsWith('SSR') ? 'ssr' : 'sr');
      }
    } else if (unownedRares.length > 0 && (rng() < rareChance || (forceHighGrade && rng() < 0.45))) {
      chosenRare = pickWeightedRareBlade(unownedRares, seedGroup, preferredElements, wishStrength, rng, wishRoleId);
      applyPityOutcome(String(chosenRare?.rarity || '').startsWith('SSR') ? 'ssr' : 'sr');
    } else if (unownedRares.length === 0 && (hitPity80 || hitPity40 || nextPityPoints >= 100 || rng() < Math.min(0.42, crystal.baseRareChance * 1.15))) {
      applyPityOutcome('ssr');
      const echo = RARE_BLADE_POOL[Math.floor(rng() * RARE_BLADE_POOL.length)] || RARE_BLADE_POOL[0];
      const conv = buildDuplicateConversionResult(echo.name, echo.element, crystal, rng);
      conv.starlightEarned = starlightEarned;
      conv.luckUsed = effectiveLuck;
      recordHistory(conv);
      savePhoneState();
      return {
        ok: true,
        result: conv,
        pityTriggered: hitPity80 || hitPity40 || nextPityPoints >= 100,
        pity40Triggered: hitPity40,
        pity80Triggered: hitPity80,
        luckUsed: effectiveLuck,
        realCrystalsUsed: costInfo ? costInfo.crystalUsed : 0,
        shardCost: costInfo ? costInfo.shardCost : 0,
      };
    } else {
      applyPityOutcome('none');
    }

    if (chosenRare) {
      g.ownedRareIds.push(chosenRare.id);
      const result = {
        ...chosenRare,
        isRare: true,
        poolMode: normalizedPool,
        crystalType: crystal.id,
        pulledAt: nowLabel(),
        starlightEarned,
        luckUsed: effectiveLuck,
        pity40Triggered,
        pity80Triggered,
        isTenPullGuarantee: Boolean(forceHighGrade),
      };
      recordHistory(result);
      savePhoneState();
      return {
        ok: true,
        result,
        pityTriggered,
        pity40Triggered,
        pity80Triggered,
        luckUsed: effectiveLuck,
        realCrystalsUsed: costInfo ? costInfo.crystalUsed : 0,
        shardCost: costInfo ? costInfo.shardCost : 0,
      };
    }

    const reward = persistNonRareDrop(generateNonRareReward(crystal, preferredElements, booster?.id || '', rng, { forceHighGrade, workId, allowCommonBlade: true }));
    return {
      ok: true,
      result: reward,
      pityTriggered: false,
      pity40Triggered: false,
      pity80Triggered: false,
      luckUsed: effectiveLuck,
      realCrystalsUsed: costInfo ? costInfo.crystalUsed : 0,
      shardCost: costInfo ? costInfo.shardCost : 0,
    };
  }

  function rollResonanceBatch({
    count = 10,
    crystalType = 'rare',
    boosterId = '',
    boosterPerPull = 0,
    poolMode = 'work_native',
    wishRoleId = '',
    guestId = '',
    rng = Math.random,
    luck = null,
  } = {}) {
    if (!phoneState) loadPhoneState();
    const g = phoneState.gacha;
    const stat = getLiveStatData();
    const crystal = CRYSTAL_TYPES[crystalType] || CRYSTAL_TYPES.rare;
    const n = clamp(Math.trunc(Number(count) || 1), 1, 10);
    const normalizedPool = ['work_native', 'alrest_blade', 'guest_limited', 'origin_hero'].includes(poolMode)
      ? poolMode
      : 'work_native';

    if (normalizedPool === 'guest_limited') {
      const registry = getGuestRegistry();
      const fg = (guestId && findGuestEntry(guestId)) || registry[0] || null;
      const gStatus = fg ? getOpeningGuestStatus(fg.id, stat) : null;
      if (!fg || gStatus?.isDisabled) {
        return {
          ok: false,
          disabled: true,
          error: '该异域来客在开场大厅已设为「本局不启用」，限定池处于安全休眠状态（未消耗任何水晶或碎片）。',
        };
      }
    }

    const batchCost = computeBatchPullCost(crystal.id, n, stat);
    if (!batchCost.affordable) {
      return {
        ok: false,
        error: `起源碎片不足 ${batchCost.shardCost} 枚（优先消耗背包「${crystal.itemName}」×${batchCost.crystalUsed}，余缺需 ${batchCost.shardCost} 碎片，当前仅剩 ${batchCost.liveShards} 枚）。`,
      };
    }
    consumePullResources(batchCost, `以太终端 ${n} 连同调（${crystal.shortLabel}）`);

    const effectiveLuck = (Number.isFinite(Number(luck)) && Number(luck) > 0)
      ? Math.trunc(Number(luck))
      : computeDynamicLuck(stat);
    const items = [];
    let hasHighGrade = false;
    const usePer = boosterId && IDEA_BOOSTERS[boosterId] ? clamp(Math.trunc(boosterPerPull), 0, 5) : 0;
    for (let i = 0; i < n; i += 1) {
      const availB = usePer > 0 ? Math.min(usePer, Math.max(0, Number(g.boosters[boosterId] || 0))) : 0;
      const isLastOfTen = n === 10 && i === 9 && !hasHighGrade;
      const r = rollSingleResonance({
        crystalType: crystal.id,
        boosterId: availB > 0 ? boosterId : (boosterId || ''),
        boosterCount: availB,
        poolMode: normalizedPool,
        wishRoleId,
        guestId,
        rng,
        luck: effectiveLuck,
        skipShardCharge: true,
        forceHighGrade: isLastOfTen,
      });
      if (!r.ok) break;
      const res = r.result;
      if (res?.isRare || res?.isHighGradeItem || res?.isDuplicateConversion || res?.isGuest || res?.isBondToken) {
        hasHighGrade = true;
      }
      items.push(r);
    }
    const tenPullStarlightBonus = n === 10 ? 5 : 0;
    if (tenPullStarlightBonus > 0) {
      g.starlightCores = Number(g.starlightCores || 0) + tenPullStarlightBonus;
    }
    savePhoneState();
    return {
      ok: true,
      count: items.length,
      poolMode: normalizedPool,
      crystalType: crystal.id,
      realCrystalsUsed: batchCost.crystalUsed,
      shardCost: batchCost.shardCost,
      luckUsed: effectiveLuck,
      tenPullStarlightBonus,
      tenPullGuaranteed: n === 10,
      results: items,
    };
  }

  function pickWeightedRareBlade(pool, seedGroup, preferredElements, usedBoosters, rng, wishRoleId = '') {
    const weighted = pool.map(blade => {
      let w = Number(blade.weight || 40);
      if (seedGroup.bonusElements.includes(blade.element) && blade.id !== 'XB2-BLADE-KOSMOS-001') {
        w *= 1.35;
      }
      if (preferredElements.length && preferredElements.includes(blade.element)) {
        w *= (1 + 0.55 * usedBoosters);
      }
      if (wishRoleId && blade.id === wishRoleId) {
        w *= 2.5;
      }
      return { blade, w };
    });
    const total = weighted.reduce((acc, item) => acc + item.w, 0);
    let roll = rng() * total;
    for (const item of weighted) {
      roll -= item.w;
      if (roll <= 0) return item.blade;
    }
    return weighted[weighted.length - 1]?.blade || pool[0];
  }

  function releaseCommonBlade(commonId) {
    if (!phoneState) loadPhoneState();
    const list = phoneState.gacha.commonBlades || [];
    const idx = list.findIndex(item => item.id === commonId);
    if (idx < 0) return { ok: false, error: '未找到该普通异刃。' };
    const [removed] = list.splice(idx, 1);
    const boosterId = removed.refundBooster || 'bravery';
    phoneState.gacha.boosters[boosterId] = Number(phoneState.gacha.boosters[boosterId] || 0) + 1;
    phoneState.gacha.starlightCores = Number(phoneState.gacha.starlightCores || 0) + 4;
    phoneState.gacha.pityPoints = Math.min(99, Number(phoneState.gacha.pityPoints || 0) + 8);
    phoneState.gacha.pity40 = Math.min(39, Number(phoneState.gacha.pity40 || 0) + 1);
    phoneState.gacha.pity80 = Math.min(79, Number(phoneState.gacha.pity80 || 0) + 1);
    const booster = IDEA_BOOSTERS[boosterId] || IDEA_BOOSTERS.bravery;
    adjustPlayerInventoryInMvu(booster.itemName, 1, {
      quality: '稀有',
      type: '消耗品',
      slot: '随身',
      desc: booster.desc,
      source: '放生普通异刃返还',
    });
    savePhoneState();
    return { ok: true, removed, boosterName: booster.itemName, starlightGained: 4, pityAdded: 8 };
  }

  function releaseAllCommonBlades() {
    if (!phoneState) loadPhoneState();
    const list = phoneState.gacha.commonBlades || [];
    if (!list.length) return { ok: false, error: '当前仓库暂无可分解的普通异刃。' };
    const count = list.length;
    const boosterGains = { bravery: 0, truth: 0, compassion: 0, justice: 0 };
    list.forEach(item => {
      const bId = item?.refundBooster && IDEA_BOOSTERS[item.refundBooster] ? item.refundBooster : 'bravery';
      boosterGains[bId] = (boosterGains[bId] || 0) + 1;
      phoneState.gacha.boosters[bId] = Number(phoneState.gacha.boosters[bId] || 0) + 1;
    });
    phoneState.gacha.commonBlades = [];
    const starlightGained = count * 4;
    const pityAdded = count * 6;
    phoneState.gacha.starlightCores = Number(phoneState.gacha.starlightCores || 0) + starlightGained;
    phoneState.gacha.pityPoints = Math.min(99, Number(phoneState.gacha.pityPoints || 0) + pityAdded);
    phoneState.gacha.pity40 = Math.min(39, Number(phoneState.gacha.pity40 || 0) + count);
    phoneState.gacha.pity80 = Math.min(79, Number(phoneState.gacha.pity80 || 0) + count);
    Object.entries(boosterGains).forEach(([bId, qty]) => {
      if (qty > 0 && IDEA_BOOSTERS[bId]) {
        adjustPlayerInventoryInMvu(IDEA_BOOSTERS[bId].itemName, qty, {
          quality: '稀有',
          type: '消耗品',
          slot: '随身',
          desc: IDEA_BOOSTERS[bId].desc,
          source: '批量分解普通异刃',
        });
      }
    });
    savePhoneState();
    return { ok: true, releasedCount: count, boostersGained: boosterGains, starlightGained, pityAdded };
  }

  function isSrOnlyRareBlade(blade) {
    const rarity = safeText(blade?.rarity);
    return rarity.includes('SR') && !rarity.includes('SSR');
  }

  function redeemStarlightItem(shopId, targetBladeId = '') {
    if (!phoneState) loadPhoneState();
    const item = STARLIGHT_SHOP_CATALOG.find(x => x.id === shopId);
    if (!item) return { ok: false, error: '无效的星辉兑换项。' };
    const g = phoneState.gacha;
    const starBal = Number(g.starlightCores || 0);
    if (starBal < item.cost) {
      return { ok: false, error: `星辉晶核不足（需要 ${item.cost}，当前仅剩 ${starBal}）。` };
    }
    if (item.kind === 'blade' || item.kind === 'sr_select') {
      const wantId = item.kind === 'blade' ? item.bladeId : safeText(targetBladeId).trim();
      const blade = RARE_BLADE_BY_ID[wantId];
      if (!blade) return { ok: false, error: '请选择要兑换的稀有异刃。' };
      if (item.kind === 'sr_select' && !isSrOnlyRareBlade(blade)) {
        return { ok: false, error: '该兑换档位仅限 SR 稀有异刃。' };
      }
      if (g.ownedRareIds.includes(blade.id)) {
        return { ok: false, error: `「${blade.name}」已在图鉴中，无需重复兑换。` };
      }
      g.starlightCores = starBal - item.cost;
      g.ownedRareIds.push(blade.id);
      const pulled = { ...blade, isRare: true, poolMode: 'alrest_blade', crystalType: 'legendary', pulledAt: nowLabel(), fromStarlightShop: true };
      g.history.unshift({ id: pulled.id, name: pulled.name, rarity: pulled.rarity, element: pulled.element, weapon: pulled.weapon, time: pulled.pulledAt, isRare: true, rewardKind: 'starlight_shop' });
      g.history = g.history.slice(0, 60);
      savePhoneState();
      return { ok: true, kind: 'blade', blade: pulled, remainingStarlight: g.starlightCores };
    }
    if (item.kind === 'booster_bundle') {
      g.starlightCores = starBal - item.cost;
      Object.values(IDEA_BOOSTERS).forEach(b => {
        g.boosters[b.id] = Number(g.boosters[b.id] || 0) + 2;
        adjustPlayerInventoryInMvu(b.itemName, 2, { quality: '稀有', type: '消耗品', slot: '随身', desc: b.desc, source: '星辉兑换所' });
      });
      savePhoneState();
      return { ok: true, kind: 'booster_bundle', label: item.title, remainingStarlight: g.starlightCores };
    }
    if (item.kind === 'epic_chip') {
      g.starlightCores = starBal - item.cost;
      const chip = buildCoreChipReward(CRYSTAL_TYPES.legendary, Math.random, { forceEpic: true });
      adjustPlayerInventoryInMvu(chip.itemKey, 1, { ...chip.itemMeta, source: '星辉兑换所' });
      savePhoneState();
      return { ok: true, kind: 'item', item: chip, remainingStarlight: g.starlightCores };
    }
    if (item.kind === 'pouch_gift') {
      g.starlightCores = starBal - item.cost;
      const gift = buildPouchGiftReward(CRYSTAL_TYPES.legendary, Math.random, { forceEpic: true });
      adjustPlayerInventoryInMvu(gift.itemKey, 1, { ...gift.itemMeta, source: '星辉兑换所' });
      savePhoneState();
      return { ok: true, kind: 'item', item: gift, remainingStarlight: g.starlightCores };
    }
    return { ok: false, error: '暂不支持的兑换项。' };
  }

  async function deployPullToStoryAndStatusBar(pull, opts = {}) {
    if (!pull || !pull.id) return { ok: false, error: '无效的同调结果。' };
    if (pull.isDuplicateConversion) {
      return { ok: false, error: '该条目为星辉/突破回响转化，资源已直入背包。' };
    }
    if (!phoneState) loadPhoneState();
    const {
      addAsFriend = true,
      initialPresence = false,
      deployMethod = '',
    } = opts || {};

    const cleanId = canonicalizeRoleId(pull.id) || pull.id;
    const stat = getLiveStatData();
    const currentLoc = safeText(stat?.世界?.地点?.显示名 || '当前所在地').trim();
    const presenceFlag = Boolean(initialPresence);
    const isGuest = Boolean(pull.isGuest || findGuestEntry(cleanId));
    const guest = isGuest ? (findGuestEntry(cleanId) || pull) : null;
    const guestForm = isGuest ? (resolveGuestFormEntry(guest, pull.activeFormId || guest?.defaultFormId) || guest?.forms?.[0]) : null;
    const resolvedName = safeText(guestForm?.name || pull.name).trim();
    const resolvedAvatar = sanitizeAssetUrl(guestForm?.avatarUrl || pull.avatar || '');
    const resolvedPower = safeText(guestForm?.power || pull.power || 'T3 战场王牌级·中阶').trim();
    const resolvedPersona = safeText(guestForm?.persona || pull.persona || '').trim();
    const resolvedVoice = safeText(guestForm?.voice || pull.voice || '').trim();
    const resolvedIdentity = safeText(guestForm?.identity || pull.identity || `${pull.element || '以太'}属性同伴`).trim();
    const resolvedGreeting = safeText(guestForm?.greeting || pull.greeting || '').trim();
    const isBondToken = Boolean(pull.isBondToken || pull.poolMode === 'origin_hero');
    const method = deployMethod || (isBondToken ? 'story_foreshadow' : 'standard');

    const isMinor = pull.safetyTier === 'minor';
    const isNonHuman = pull.safetyTier === 'nonhuman';
    const safetyNote = isMinor
      ? '未成年外观同伴：第一梯队情欲永久硬锁（情欲度恒为 0，严禁性化）。'
      : (isNonHuman ? '非人兽形同伴：受 /控制/兽形情欲启用 开关控制。' : '');

    // 1. Commit canonical MVU record into /角色状态/<id>, defaulting to 据点待命 (当前在场: false)
    let mvuCommitted = false;
    const bridge = consoleBridge();
    if (bridge?.commitMvuChanges) {
      try {
        await commitPhoneStatChanges(s => {
          if (!s.角色状态 || typeof s.角色状态 !== 'object') s.角色状态 = {};
          const existing = s.角色状态[cleanId];
          const standbyOrActiveTag = presenceFlag ? '随行同伴' : '据点待命';
          if (!existing || typeof existing !== 'object') {
            const relTag = isGuest ? '异域来客' : (isBondToken ? '时空同伴' : '同调异刃');
            const immTags = isGuest
              ? { [standbyOrActiveTag]: true, 异域来客: true }
              : { 刚完成同调: !isBondToken, [standbyOrActiveTag]: true };
            const knownInfo = {
              同调来源: isGuest
                ? '异域来客·双形态限定同调'
                : (isBondToken ? (method === 'ether_dm' ? '时空结缘·以太私信初识' : '时空结缘·旅途自然偶遇伏笔') : `由玩家以${CRYSTAL_TYPES[pull.crystalType]?.label || '核心水晶'}同调唤醒`),
              核心性格: resolvedPersona,
            };
            if (isGuest && Array.isArray(guest?.forms) && guest.forms.length >= 2) {
              knownInfo.可切换形态 = guest.forms.map(f => `${f.name}（${f.title || f.id}）`).join(' ⇄ ');
              if (guestForm?.wbProId) knownInfo.wbProId = guestForm.wbProId;
              if (guestForm?.wbLiteId) knownInfo.wbLiteId = guestForm.wbLiteId;
            }
            const btLv = Math.max(0, Math.trunc(Number(phoneState?.gacha?.guestBreakthroughs?.[cleanId]) || 0));
            const baseRecord = {
              显示名: resolvedName,
              性别: pull.gender || '',
              身份标签: resolvedIdentity,
              阵营: pull.faction || '玩家同伴',
              战力基准: resolvedPower,
              战力折损: 0,
              _战斗力: resolvedPower,
              御刃者契合度: (isBondToken || isGuest) ? '不适用' : 'C 级（50）',
              心里话: resolvedGreeting || '刚刚与旅人缔结契约，正留意着接下来的风向。',
              当前目标: method === 'ether_dm'
                ? '刚通过以太终端发送私信问候，等待接下来的汇合时机'
                : (isBondToken ? '等待与旅人在途中自然邂逅或回应召唤随行' : '于据点整备待命，随时可切为随行同伴'),
              当前在场: presenceFlag,
              即时状态: immTags,
              好感度: 15,
              _关系阶段: '留意',
              信任度: 25,
              _信任阶段: '有限协作',
              情欲度: 0,
              _情欲阶段: (isMinor || isNonHuman) ? '不适用' : '平静克制',
              当前态度: method === 'ether_dm'
                ? `称呼：玩家；语气：贴合${resolvedName}原著性格；行为：先以以太私信问候，等待后续相约碰面；变化原因：刚刚由时空结缘私信建立联系。`
                : `称呼：御刃者/同伴；语气：贴合${resolvedName}原著性格；行为：默认于据点待命整备，若被设为随行则立即护卫身侧；变化原因：刚刚完成结缘入队。`,
              生死状态: '存活',
              所在地点: presenceFlag ? currentLoc : (method === 'ether_dm' ? '远端通讯中' : '据点待命'),
              身体资料: {
                身高: guestForm?.height || '',
                体重: '',
                躯体特征: isMinor ? '胸围：不记录；未成年外观' : (isNonHuman ? '非人兽形圆润体型' : (guestForm?.appearance || '')),
                核心水晶: pull.coreCrystal || '',
              },
              外观与衣着: {
                外貌: guestForm?.appearance || pull.appearance || '',
                上装: '',
                下装: '',
                饰品: '',
                其他: `武器：${pull.weapon || '随身武装'}（${pull.element || '以太'}属性）`,
              },
              金钱: 0,
              硬通货: { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 0 },
              资产: {},
              背包: { 装备: {}, 背包: {}, 素材: {} },
              初始装备已载入: false,
              私密档案: { 性爱经验: '', 持久痕迹: '', _总高潮次数: 0 },
              性爱日志: {},
              已知信息: knownInfo,
              当前关系标签: { [relTag]: true },
              已装配晶片: '',
              详细版优先: false,
            };
            if (isGuest) {
              baseRecord.当前形态 = guestForm?.id || 'cartethyia';
              baseRecord.多形态支持 = true;
              baseRecord.可用形态 = (guest?.forms || []).map(f => f.id);
              if (btLv > 0) baseRecord.突破阶 = btLv;
            }
            s.角色状态[cleanId] = baseRecord;
          } else {
            existing.当前在场 = presenceFlag;
            existing.所在地点 = presenceFlag ? currentLoc : (existing.所在地点 || '据点待命');
            if (!existing.即时状态 || typeof existing.即时状态 !== 'object') existing.即时状态 = {};
            if (presenceFlag) {
              delete existing.即时状态.据点待命;
              existing.即时状态.随行同伴 = true;
            } else {
              delete existing.即时状态.随行同伴;
              existing.即时状态.据点待命 = true;
            }
          }
          return true;
        }, { source: 'phone-gacha-deploy', refreshStatus: true }, bridge);
        mvuCommitted = true;
      } catch (err) {
        console.warn('[XBW Phone] MVU deploy error', err);
      }
    }

    // 2. Register awakening directive & persistent compact profile for 0008 EJS!
    phoneState.deployedBladeProfiles[cleanId] = {
      name: resolvedName,
      element: pull.element || '以太',
      weapon: pull.weapon || '随身武装',
      persona: resolvedPersona,
      voice: resolvedVoice,
      safetyNote,
    };
    if (!phoneState.pendingAwakenings.some(item => item.id === cleanId)) {
      const sourceLabel = isGuest
        ? '异域双形态同调'
        : (isBondToken
          ? (method === 'ether_dm' ? '时空结缘·以太私信初识' : '时空结缘·旅途自然偶遇伏笔')
          : `${CRYSTAL_TYPES[pull.crystalType]?.label || '核心水晶'}同调`);
      const directiveGreeting = isBondToken && method === 'story_foreshadow'
        ? `【偶遇伏笔模式】请将「${resolvedName}」自然安排为玩家接下来旅途中的偶遇/汇合伏笔，不要强行瞬移出场。`
        : (isBondToken && method === 'ether_dm'
          ? `【私信结识模式】「${resolvedName}」刚向玩家发送了一条以太终端私信问候（当前仍驻留远处据点，尚未同框）。`
          : resolvedGreeting);
      phoneState.pendingAwakenings.push({
        id: cleanId,
        name: resolvedName,
        rarity: pull.rarity,
        element: pull.element,
        weapon: pull.weapon,
        sourceLabel,
        deployMethod: method,
        inScene: presenceFlag,
        persona: resolvedPersona,
        voice: resolvedVoice,
        greeting: directiveGreeting,
        safetyNote,
      });
    }

    // 3. Optionally add to Phone Contacts (Guest uses ONE canonical contact/thread across forms)
    if (addAsFriend || method === 'ether_dm') {
      const firstMsg = isBondToken && method === 'ether_dm'
        ? `（以太频段收到一条跨区讯息）\n你好，我是${resolvedName}。听说你在附近的探险中活跃，方不方便认识一下？`
        : resolvedGreeting;
      addContactInternal(cleanId, {
        name: resolvedName,
        identity: resolvedIdentity,
        faction: pull.faction,
        workId: safeText(pull.work || activeWorkId(stat)).toLowerCase(),
        customAvatarUrl: resolvedAvatar,
        activeFormId: guestForm?.id || '',
        personaNote: `${resolvedPersona} ${resolvedVoice}`.trim(),
        source: isGuest ? 'guest_gacha' : 'gacha',
        initialMessage: firstMsg,
      });
    }

    savePhoneState();
    return {
      ok: true,
      roleId: cleanId,
      mvuCommitted,
      inScene: presenceFlag,
      deployMethod: method,
    };
  }

  function findRawBagKey(bag, itemName) {
    if (!bag || typeof bag !== 'object' || !itemName) return '';
    return Object.keys(bag).find(k => !k.startsWith('$') && (
      k === itemName
      || safeText(bag[k]?.显示名).trim() === itemName
      || safeText(bag[k]?.名称).trim() === itemName
    )) || '';
  }

  function getAvailableBagItemsForCultivation(statOverride = null) {
    const stat = statOverride || getLiveStatData();
    const bag = stat?.持有?.背包 && typeof stat.持有.背包 === 'object' ? stat.持有.背包 : {};
    const chipNames = new Set(CORE_CHIP_REWARD_CATALOG.map(c => c.name));
    const giftNames = new Set(POUCH_GIFT_REWARD_CATALOG.map(g => g.name));
    const chips = [];
    const desserts = [];
    Object.entries(bag).forEach(([k, v]) => {
      if (!k || k.startsWith('$')) return;
      const qty = parseHoldingQuantity(v);
      if (qty === null || qty <= 0) return;
      const name = safeText(typeof v === 'object' ? (v.显示名 || v.名称 || k) : k).trim();
      const type = safeText(typeof v === 'object' ? v.类型 : '').trim();
      const tags = Array.isArray(v?.标签) ? v.标签.map(t => safeText(t)) : [];
      const quality = safeText(typeof v === 'object' ? v.品质 : '').trim() || '稀有';
      const desc = safeText(typeof v === 'object' ? v.描述 : '').trim();
      const effects = typeof v === 'object' && v.效果 && typeof v.效果 === 'object' ? v.效果 : {};
      if (chipNames.has(name) || type === '晶片' || tags.some(t => /核心晶片|晶片/.test(t)) || /晶片/.test(name)) {
        const cat = CORE_CHIP_REWARD_CATALOG.find(c => c.name === name);
        chips.push({ itemKey: k, name, qty, quality: cat?.quality || quality, effects: cat?.effects || effects, desc: cat?.desc || desc });
      } else if (giftNames.has(name) || tags.some(t => /信赖甜点|甜点|料理/.test(t)) || /泡芙|烤鱼|花茶|甜点|礼盒/.test(name)) {
        const cat = POUCH_GIFT_REWARD_CATALOG.find(g => g.name === name);
        desserts.push({ itemKey: k, name, qty, quality: cat?.quality || quality, effects: cat?.effects || effects, desc: cat?.desc || desc });
      }
    });
    return { chips, desserts };
  }

  function getSummonedCompanions(statOverride = null) {
    const stat = statOverride || getLiveStatData();
    const roles = stat?.角色状态 && typeof stat.角色状态 === 'object' ? stat.角色状态 : {};
    const g = phoneState?.gacha || {};
    const ownedSet = new Set([
      ...(Array.isArray(g.ownedRareIds) ? g.ownedRareIds : []),
      ...(Array.isArray(g.ownedGuestIds) ? g.ownedGuestIds : []),
      ...(Array.isArray(g.ownedHeroIds) ? g.ownedHeroIds : []),
    ].map(id => canonicalizeRoleId(id)).filter(Boolean));
    return Object.entries(roles)
      .filter(([rid, rec]) => {
        if (!rid || rid === '__player__' || rid === '主角' || rid === 'user' || rid.startsWith('$')) return false;
        if (!rec || typeof rec !== 'object' || rec.当前在场 !== true) return false;
        if (/死亡|已故|阵亡/.test(safeText(rec.生死状态))) return false;
        const cleanId = canonicalizeRoleId(rid);
        return Boolean(
          rec.即时状态?.随行同伴
          || rec.当前关系标签?.同调异刃
          || rec.当前关系标签?.时空同伴
          || rec.当前关系标签?.异域来客
          || RARE_BLADE_BY_ID[cleanId]
          || findGuestEntry(cleanId)
          || ownedSet.has(cleanId),
        );
      })
      .map(([rid, rec]) => ({ id: rid, name: safeText(rec.显示名 || rid).trim(), rec }));
  }

  function getSummonedCompanionCount(statOverride = null) {
    return getSummonedCompanions(statOverride).length;
  }

  function formatRelationshipStage(affection) {
    const a = Number(affection || 0);
    if (a >= 90) return '生死与共';
    if (a >= 75) return '深厚羁绊';
    if (a >= 55) return '亲密信赖';
    if (a >= 35) return '友好亲近';
    if (a >= 15) return '留意';
    return '初识';
  }

  function formatTrustStage(trust) {
    const t = Number(trust || 0);
    if (t >= 85) return '绝对托付';
    if (t >= 60) return '高度信任';
    if (t >= 35) return '稳步协作';
    return '有限协作';
  }

  async function ensureGachaCharacterInStat(cleanId) {
    const stat = getLiveStatData();
    if (stat?.角色状态?.[cleanId]) return true;
    const g = phoneState?.gacha || {};
    const rare = RARE_BLADE_BY_ID[cleanId];
    if (rare && g.ownedRareIds?.includes(cleanId)) {
      await deployPullToStoryAndStatusBar(rare, { addAsFriend: true, initialPresence: false });
      return true;
    }
    const guest = findGuestEntry(cleanId);
    if (guest && (g.ownedGuestIds?.includes(cleanId) || getOpeningGuestStatus(cleanId, stat).isStarter)) {
      await deployPullToStoryAndStatusBar({ ...guest, isGuest: true, activeFormId: guest.defaultFormId }, { addAsFriend: true, initialPresence: false });
      return true;
    }
    const wbHero = getAllWorldbookCharacters().find(p => p.id === cleanId);
    if (wbHero && g.ownedHeroIds?.includes(cleanId)) {
      const attrs = resolveHeroProfileAttributes(wbHero, wbHero.work || activeWorkId(stat));
      await deployPullToStoryAndStatusBar({
        id: wbHero.id,
        name: wbHero.name,
        gender: wbHero.gender || '',
        element: attrs.element,
        weapon: attrs.weapon,
        power: attrs.power,
        isBondToken: true,
        poolMode: 'origin_hero',
        identity: safeText(wbHero.title || wbHero.identity || '结缘同伴').trim(),
      }, { addAsFriend: true, initialPresence: false });
      return true;
    }
    return Boolean(getLiveStatData()?.角色状态?.[cleanId]);
  }

  async function equipCoreChipForCharacter(roleId, chipName) {
    if (!phoneState) loadPhoneState();
    const cleanId = canonicalizeRoleId(roleId);
    const cleanChip = safeText(chipName).trim();
    if (!cleanId || !cleanChip) return { ok: false, error: '请指定目标同伴与核心晶片名称。' };
    const bagItems = getAvailableBagItemsForCultivation();
    const bagChip = bagItems.chips.find(c => c.name === cleanChip || c.itemKey === cleanChip);
    if (!bagChip) {
      return { ok: false, error: `背包中未找到「${cleanChip}」，可通过核心同调或兑换获取。` };
    }
    const ensured = await ensureGachaCharacterInStat(cleanId);
    if (!ensured) return { ok: false, error: '未在同伴档案中找到该角色。' };

    const cat = CORE_CHIP_REWARD_CATALOG.find(c => c.name === bagChip.name);
    const effPairs = Object.entries(cat?.effects || bagChip.effects || {});
    const bonusText = effPairs.length
      ? `${bagChip.name}（${effPairs.map(([k, v]) => `${k}${v}`).join('，')}）`
      : `${bagChip.name}（核心共鸣强化）`;

    const bridge = consoleBridge();
    if (typeof bridge?.equipCoreChipToCharacter === 'function') {
      try {
        const res = await bridge.equipCoreChipToCharacter(cleanId, bagChip.name, bonusText);
        if (res && res.ok !== false) {
          savePhoneState();
          return { ok: true, roleId: cleanId, chipName: bagChip.name, bonusText, ...res };
        }
        if (res && res.ok === false && res.error) return res;
      } catch {}
    }

    if (typeof bridge?.commitMvuChanges !== 'function') {
      return { ok: false, error: '未检测到 MVU 状态桥接，无法写入晶片装备效果。' };
    }
    let equippedOk = false;
    await commitPhoneStatChanges(s => {
      const rec = s?.角色状态?.[cleanId];
      if (!rec || typeof rec !== 'object') return false;
      const bag = s?.持有?.背包;
      const rawKey = findRawBagKey(bag, bagChip.name);
      if (!rawKey) return false;
      const entry = bag[rawKey];
      const curQty = parseHoldingQuantity(entry) ?? 0;
      if (curQty <= 0) return false;
      if (typeof entry === 'object' && entry) {
        if (curQty <= 1) delete bag[rawKey];
        else entry.数量 = curQty - 1;
      } else {
        delete bag[rawKey];
      }
      if (!rec.背包 || typeof rec.背包 !== 'object') rec.背包 = { 装备: {}, 背包: {}, 素材: {} };
      if (!rec.背包.装备 || typeof rec.背包.装备 !== 'object') rec.背包.装备 = {};
      rec.背包.装备[bagChip.name] = {
        名称: bagChip.name,
        品质: bagChip.quality || '史诗',
        加成: bonusText,
        装配时间: currentGameTimeLabel(s),
      };
      if (!rec.已知信息 || typeof rec.已知信息 !== 'object') rec.已知信息 = {};
      rec.已知信息.已装配核心晶片 = bonusText;
      rec.已装配晶片 = bonusText;
      if (!rec.即时状态 || typeof rec.即时状态 !== 'object') rec.即时状态 = {};
      rec.即时状态.核心晶片共鸣 = true;
      const basePow = safeText(rec.战力基准 || rec._战斗力 || 'T3 战场王牌级').replace(/\s*\[晶片:[^\]]*\]$/, '').trim();
      rec._战斗力 = `${basePow} [晶片:${bagChip.name}]`;
      equippedOk = true;
      return true;
    }, { source: 'phone-gacha-equip-chip', refreshStatus: true }, bridge);

    if (!equippedOk) return { ok: false, error: `背包「${bagChip.name}」扣除失败。` };
    savePhoneState();
    return { ok: true, roleId: cleanId, chipName: bagChip.name, bonusText };
  }

  async function giftDessertForCharacter(roleId, dessertName) {
    if (!phoneState) loadPhoneState();
    const cleanId = canonicalizeRoleId(roleId);
    const cleanDessert = safeText(dessertName).trim();
    if (!cleanId || !cleanDessert) return { ok: false, error: '请指定目标同伴与甜点礼盒。' };
    const bagItems = getAvailableBagItemsForCultivation();
    const bagGift = bagItems.desserts.find(d => d.name === cleanDessert || d.itemKey === cleanDessert);
    if (!bagGift) {
      return { ok: false, error: `背包中未找到「${cleanDessert}」，可通过同调或星辉兑换获取。` };
    }
    const ensured = await ensureGachaCharacterInStat(cleanId);
    if (!ensured) return { ok: false, error: '未在同伴档案中找到该角色。' };

    const cat = POUCH_GIFT_REWARD_CATALOG.find(g => g.name === bagGift.name);
    const rawAff = safeText(cat?.effects?.信赖回馈 || bagGift.effects?.信赖回馈 || '').match(/\d+/);
    const affinityDelta = rawAff ? clamp(Math.trunc(Number(rawAff[0])), 6, 30) : (bagGift.quality === '史诗' ? 18 : 12);
    const trustDelta = Math.max(5, Math.ceil(affinityDelta * 0.6));

    const bridge = consoleBridge();
    if (typeof bridge?.giftDessertToCharacter === 'function') {
      try {
        const res = await bridge.giftDessertToCharacter(cleanId, bagGift.name, affinityDelta, trustDelta);
        if (res && res.ok !== false) {
          scanGachaMilestones(getLiveStatData());
          savePhoneState();
          return { ok: true, roleId: cleanId, dessertName: bagGift.name, affinityDelta, trustDelta, ...res };
        }
        if (res && res.ok === false && res.error) return res;
      } catch {}
    }

    if (typeof bridge?.commitMvuChanges !== 'function') {
      return { ok: false, error: '未检测到 MVU 状态桥接，无法赠送信赖甜点。' };
    }
    let nextAff = 0;
    let nextTrust = 0;
    let giftedOk = false;
    await commitPhoneStatChanges(s => {
      const rec = s?.角色状态?.[cleanId];
      if (!rec || typeof rec !== 'object') return false;
      const bag = s?.持有?.背包;
      const rawKey = findRawBagKey(bag, bagGift.name);
      if (!rawKey) return false;
      const entry = bag[rawKey];
      const curQty = parseHoldingQuantity(entry) ?? 0;
      if (curQty <= 0) return false;
      if (typeof entry === 'object' && entry) {
        if (curQty <= 1) delete bag[rawKey];
        else entry.数量 = curQty - 1;
      } else {
        delete bag[rawKey];
      }
      nextAff = clamp(Math.round(Number(rec.好感度 || 0) + affinityDelta), 0, 100);
      nextTrust = clamp(Math.round(Number(rec.信任度 || 0) + trustDelta), 0, 100);
      rec.好感度 = nextAff;
      rec.信任度 = nextTrust;
      rec._关系阶段 = formatRelationshipStage(nextAff);
      rec._信任阶段 = formatTrustStage(nextTrust);
      rec.心里话 = `收下了旅人送来的「${bagGift.name}」，心头暖洋洋的（好感 +${affinityDelta}）。`;
      giftedOk = true;
      return true;
    }, { source: 'phone-gacha-gift-dessert', refreshStatus: true }, bridge);

    if (!giftedOk) return { ok: false, error: `背包「${bagGift.name}」扣除失败。` };
    scanGachaMilestones(getLiveStatData());
    savePhoneState();
    return { ok: true, roleId: cleanId, dessertName: bagGift.name, affinityDelta, trustDelta, nextAffection: nextAff, nextTrust };
  }

  async function setCompanionPresence(roleId, inScene = true, maxSummoned = 3) {
    if (!phoneState) loadPhoneState();
    const cleanId = canonicalizeRoleId(roleId);
    if (!cleanId) return { ok: false, error: '无效的角色 ID。' };
    const wantInScene = Boolean(inScene);
    const cap = clamp(Math.trunc(Number(maxSummoned) || 3), 1, 6);

    const ensured = await ensureGachaCharacterInStat(cleanId);
    if (!ensured) return { ok: false, error: '未在同伴档案中找到该角色。' };

    const stat = getLiveStatData();
    const currentSummoned = getSummonedCompanions(stat);
    if (wantInScene) {
      const alreadyActive = currentSummoned.some(c => canonicalizeRoleId(c.id) === cleanId);
      if (!alreadyActive && currentSummoned.length >= cap) {
        return {
          ok: false,
          limitReached: true,
          currentCount: currentSummoned.length,
          maxSummoned: cap,
          error: `当前已有 ${currentSummoned.length}/${cap} 位随行同伴在场，请先将一位调回「据点待命」再设为随行。`,
        };
      }
    }

    const bridge = consoleBridge();
    if (typeof bridge?.setCharacterPresence === 'function') {
      try {
        const res = await bridge.setCharacterPresence(cleanId, wantInScene, cap);
        if (res && res.ok !== false) {
          savePhoneState();
          return { ok: true, roleId: cleanId, inScene: wantInScene, ...res };
        }
        if (res && res.ok === false) return { ...res, error: res.error || res.reason || '调度失败' };
      } catch {}
    }

    if (typeof bridge?.commitMvuChanges !== 'function') {
      return { ok: false, error: '未检测到 MVU 状态桥接，无法更新在场状态。' };
    }
    const playerLoc = safeText(stat?.世界?.地点?.显示名 || stat?.身份?.所在地点 || '当前场景').trim();
    let updatedOk = false;
    await commitPhoneStatChanges(s => {
      const rec = s?.角色状态?.[cleanId];
      if (!rec || typeof rec !== 'object') return false;
      rec.当前在场 = wantInScene;
      rec.所在地点 = wantInScene ? playerLoc : '据点待命';
      if (!rec.即时状态 || typeof rec.即时状态 !== 'object') rec.即时状态 = {};
      if (wantInScene) {
        delete rec.即时状态.据点待命;
        rec.即时状态.随行同伴 = true;
      } else {
        delete rec.即时状态.随行同伴;
        rec.即时状态.据点待命 = true;
      }
      updatedOk = true;
      return true;
    }, { source: 'phone-gacha-presence', refreshStatus: true }, bridge);

    if (!updatedOk) return { ok: false, error: '更新同伴在场状态失败。' };
    savePhoneState();
    return {
      ok: true,
      roleId: cleanId,
      inScene: wantInScene,
      summonedCount: getSummonedCompanionCount(),
      maxSummoned: cap,
    };
  }

  // =========================================================================
  // 8. CONTACTS, CHATS, GROUPS, MESSAGE MANAGEMENT & STORY SYNC HELPERS
  // =========================================================================
  function getPlayerDisplayName(stat = null) {
    const s = stat || getLiveStatData();
    return safeText(s?.身份?.姓名 || s?.玩家?.姓名 || '').trim() || '玩家';
  }

  function nextSeqId(messages) {
    let maxSeq = 0;
    (Array.isArray(messages) ? messages : []).forEach((m, idx) => {
      const n = Number(m?.seqId);
      if (Number.isFinite(n) && n > maxSeq) maxSeq = Math.trunc(n);
      else if (idx + 1 > maxSeq) maxSeq = idx + 1;
    });
    return maxSeq + 1;
  }

  function ensureThreadSeqIds(thread) {
    if (!thread || !Array.isArray(thread.messages)) return;
    let next = 1;
    thread.messages.forEach(m => {
      if (!m || typeof m !== 'object') return;
      const n = Number(m.seqId);
      if (Number.isFinite(n) && n >= next) {
        next = Math.trunc(n) + 1;
      } else if (!Number.isFinite(n) || n <= 0) {
        m.seqId = next;
        next += 1;
      }
    });
  }

  function formatMessagePreview(msg) {
    if (!msg) return '';
    if (msg.type === 'transfer' && msg.transfer) {
      const tx = msg.transfer;
      const st = tx.status === 'accepted' ? '已收款' : (tx.status === 'refunded' ? '已退还' : '待收款');
      return `[转账] ${Number(tx.amount || 0).toLocaleString('en-US')} ${tx.unit || tx.currencyId || '信用点'}${tx.note ? ` · ${tx.note}` : ''}（${st}）`;
    }
    if (msg.type === 'photo' && msg.photo?.desc) return `[照片] ${msg.photo.desc.slice(0, 24)}`;
    if (msg.type === 'location' && msg.location?.place) return `[位置] ${msg.location.place}`;
    const tTag = parseXbwTransferTag(msg.text);
    if (tTag) {
      const st = tTag.status === 'accepted' ? '已收款' : (tTag.status === 'refunded' ? '已退还' : '待收款');
      return `[转账] ${tTag.amount.toLocaleString('en-US')} ${tTag.unit}${tTag.note ? ` · ${tTag.note}` : ''}（${st}）`;
    }
    const p = parseXbwPhotoTag(msg.text);
    if (p) return `[照片] ${p.desc.slice(0, 24)}`;
    const loc = parseXbwLocationTag(msg.text);
    if (loc) return `[位置] ${loc.place}`;
    return safeText(msg.text).replace(/<\/?emoji>/gi, '').replace(/\s+/g, ' ').trim();
  }

  function appendThreadMessage(thread, opts = {}, stat = null) {
    if (!thread) return null;
    if (!Array.isArray(thread.messages)) thread.messages = [];
    ensureThreadSeqIds(thread);
    const gTime = safeText(opts.gameTime || currentGameTimeLabel(stat)).trim();
    const parsedGt = parseXbwGameTime(gTime);
    const shortClock = opts.time || (parsedGt?.hhmm || nowLabel());
    const text = safeText(opts.text ?? '').trim();
    if (!text) return null;
    let type = opts.type || 'text';
    let photo = opts.photo ? { desc: safeText(opts.photo.desc), place: safeText(opts.photo.place) } : null;
    let location = opts.location ? { place: safeText(opts.location.place) } : null;
    let transfer = opts.transfer && typeof opts.transfer === 'object' ? { ...opts.transfer } : null;
    if (type === 'text') {
      const pTag = parseXbwPhotoTag(text);
      const lTag = parseXbwLocationTag(text);
      const txTag = parseXbwTransferTag(text);
      if (pTag) { type = 'photo'; photo = pTag; }
      else if (lTag) { type = 'location'; location = lTag; }
      else if (txTag) {
        type = 'transfer';
        transfer = {
          id: uid('tx'),
          ...txTag,
          fromId: opts.sender === 'user' ? '__player__' : safeText(opts.sender),
          fromName: safeText(opts.senderName || opts.sender),
          toId: opts.sender === 'user' ? '' : '__player__',
          toName: opts.sender === 'user' ? '' : getPlayerDisplayName(stat),
        };
      }
    }
    const entry = {
      id: opts.id || uid('msg'),
      seqId: opts.seqId || nextSeqId(thread.messages),
      sender: opts.sender,
      senderName: safeText(opts.senderName || opts.sender),
      text,
      time: shortClock,
      gameTime: gTime,
      type,
      source: opts.source || 'phone',
    };
    if (photo) entry.photo = photo;
    if (location) entry.location = location;
    if (transfer) entry.transfer = transfer;
    if (opts.replyTo && opts.replyTo.text) entry.replyTo = { ...opts.replyTo };
    if (typeof opts.sourceFloor === 'number') entry.sourceFloor = opts.sourceFloor;
    if (opts.sourceHash) entry.sourceHash = opts.sourceHash;
    if (opts.storySyncId) entry.storySyncId = opts.storySyncId;
    if (opts.queued) entry.queued = true;
    thread.messages.push(entry);
    return entry;
  }

  function addContactInternal(roleId, meta = {}) {
    if (!phoneState) loadPhoneState();
    const id = canonicalizeRoleId(roleId);
    if (!id) return null;
    const prof = resolveCharacterProfile(id);
    const mf = getMultiFormDescriptor(id);
    const activeForm = meta.activeFormId && mf?.forms?.find(f => f.id === meta.activeFormId || f.name === meta.activeFormId)
      ? mf.forms.find(f => f.id === meta.activeFormId || f.name === meta.activeFormId)
      : mf?.activeForm;
    const existing = phoneState.contacts[id];
    const contact = {
      id,
      name: safeText(meta.name || activeForm?.name || existing?.name || prof?.name || id).trim(),
      identity: safeText(meta.identity || (activeForm?.title ? `${activeForm.name}（${activeForm.title}）` : '') || existing?.identity || prof?.identity || '同伴').trim(),
      faction: safeText(meta.faction || existing?.faction || prof?.faction || '').trim(),
      workId: safeText(meta.workId || existing?.workId || prof?.workId || activeWorkId()).toLowerCase(),
      customAvatarUrl: sanitizeAssetUrl(meta.customAvatarUrl ?? (activeForm?.avatarUrl || existing?.customAvatarUrl || '')),
      activeFormId: safeText(meta.activeFormId || existing?.activeFormId || activeForm?.id || '').trim(),
      personaNote: safeText(meta.personaNote ?? existing?.personaNote ?? prof?.persona ?? '').trim(),
      source: meta.source || existing?.source || 'manual',
      addedAt: existing?.addedAt || Date.now(),
    };
    phoneState.contacts[id] = contact;
    if (!phoneState.chats[id]) {
      phoneState.chats[id] = { messages: [], unread: 0, lastActive: Date.now() };
      if (meta.initialMessage) {
        appendThreadMessage(phoneState.chats[id], {
          id: uid('msg'),
          sender: id,
          senderName: contact.name,
          text: meta.initialMessage,
          time: nowLabel(),
          gameTime: currentGameTimeLabel(),
        });
        phoneState.chats[id].unread = 1;
      }
    }
    savePhoneState();
    return contact;
  }

  function mergeDuplicateMultiFormContacts(canonicalId) {
    if (!phoneState || !canonicalId) return false;
    const guest = findGuestEntry(canonicalId);
    if (!guest) return false;
    const aliasKeys = new Set(
      (guest.forms || []).flatMap(f => [f.id, f.name, `GUEST-CHAR-${f.id.toUpperCase()}-001`]).filter(Boolean),
    );
    let merged = false;
    Object.keys(phoneState.contacts || {}).forEach(cid => {
      if (cid === canonicalId) return;
      if (aliasKeys.has(cid) || canonicalizeRoleId(cid) === canonicalId) {
        if (phoneState.chats[cid]?.messages?.length) {
          if (!phoneState.chats[canonicalId]) {
            phoneState.chats[canonicalId] = { messages: [], unread: 0, lastActive: Date.now() };
          }
          phoneState.chats[canonicalId].messages.push(...phoneState.chats[cid].messages);
          phoneState.chats[canonicalId].unread = Number(phoneState.chats[canonicalId].unread || 0) + Number(phoneState.chats[cid].unread || 0);
        }
        delete phoneState.chats[cid];
        delete phoneState.contacts[cid];
        merged = true;
      }
    });
    return merged;
  }

  function applyMultiFormSyncToPhoneState(detail = {}, { render = true } = {}) {
    if (!phoneState) loadPhoneState();
    const rawId = safeText(detail.roleId || detail.id || detail.characterId || '').trim();
    const canonicalId = canonicalizeRoleId(rawId);
    if (!canonicalId) return { ok: false };
    mergeDuplicateMultiFormContacts(canonicalId);

    const mf = getMultiFormDescriptor(canonicalId);
    const wantedHint = safeText(detail.formId || detail.targetFormId || detail.activeFormId || detail.currentFormId || detail.displayName || '').trim();
    const matchedForm = mf?.forms?.find(f => (
      f.id.toLowerCase() === wantedHint.toLowerCase()
      || f.name === wantedHint
      || f.title === wantedHint
    )) || mf?.activeForm || null;

    const nextFormId = safeText(matchedForm?.id || detail.formId || mf?.currentFormId || '').trim();
    const nextName = safeText(detail.displayName || detail.name || matchedForm?.name || '').trim();
    const nextTitle = safeText(detail.title || matchedForm?.title || '').trim();
    const nextAvatar = sanitizeAssetUrl(detail.avatarUrl || detail.avatar || matchedForm?.avatarUrl || '');
    const nextAccent = safeText(detail.accentColor || matchedForm?.accentColor || '').trim();

    let contact = phoneState.contacts[canonicalId];
    if (!contact && mf) {
      contact = addContactInternal(canonicalId, {
        name: nextName || matchedForm?.name || canonicalId,
        activeFormId: nextFormId,
        customAvatarUrl: nextAvatar,
        source: 'multiform_sync',
      });
    }
    if (contact) {
      const curStatForm = safeText(getLiveStatData()?.角色状态?.[canonicalId]?.当前形态 || '').trim();
      contact.lastSyncedStatFormId = curStatForm;
      if (nextFormId) contact.activeFormId = nextFormId;
      if (nextName) contact.name = nextName;
      if (nextTitle) contact.identity = nextName ? `${nextName}（${nextTitle}）` : nextTitle;
      if (nextAvatar) contact.customAvatarUrl = nextAvatar;
      if (nextAccent) contact.activeFormAccent = nextAccent;
      if (matchedForm?.persona || matchedForm?.voice) {
        contact.personaNote = [matchedForm.persona, matchedForm.voice].filter(Boolean).join(' ');
      }
    }
    if (phoneState.deployedBladeProfiles?.[canonicalId]) {
      const bp = phoneState.deployedBladeProfiles[canonicalId];
      if (nextName) bp.name = nextName;
      if (matchedForm?.persona) bp.persona = matchedForm.persona;
      if (matchedForm?.voice) bp.voice = matchedForm.voice;
    }
    savePhoneState();
    if (render && uiState.open) renderPhone();
    return {
      ok: true,
      roleId: canonicalId,
      formId: nextFormId,
      displayName: nextName || contact?.name || canonicalId,
      avatarUrl: nextAvatar || contact?.customAvatarUrl || '',
    };
  }

  async function switchCharacterFormInPhone(roleId, targetFormId = '') {
    if (!phoneState) loadPhoneState();
    const cleanId = canonicalizeRoleId(roleId);
    if (!cleanId) return { ok: false, error: '无效的角色 ID。' };
    const mf = getMultiFormDescriptor(cleanId);
    if (!mf || !Array.isArray(mf.forms) || mf.forms.length < 2) {
      return { ok: false, error: '当前角色暂无可切换的多形态设定。' };
    }
    const hint = safeText(targetFormId).trim();
    const nextForm = (hint && mf.forms.find(f => f.id.toLowerCase() === hint.toLowerCase() || f.name === hint))
      || mf.nextForm
      || mf.forms[0];

    const bridge = consoleBridge();
    if (typeof bridge?.switchCharacterForm === 'function') {
      try {
        const res = await bridge.switchCharacterForm(cleanId, nextForm.id, { source: 'xbw-phone' });
        if (res && res.ok === false) return { ...res, error: res.error || res.reason || '切换形态失败' };
        const synced = applyMultiFormSyncToPhoneState({
          roleId: cleanId,
          formId: res?.formId || nextForm.id,
          displayName: res?.displayName || nextForm.name,
          title: res?.title || nextForm.title,
          avatarUrl: res?.avatarUrl || nextForm.avatarUrl,
          portraitUrl: res?.portraitUrl || nextForm.portraitUrl,
          accentColor: res?.accentColor || nextForm.accentColor,
        });
        return { ok: true, ...synced, title: nextForm.title };
      } catch (err) {
        return { ok: false, error: safeText(err?.message || err) || '切换形态失败。' };
      }
    }

    // Standalone fallback when Console bridge does not expose switchCharacterForm yet
    if (typeof bridge?.commitMvuChanges === 'function') {
      try {
        await commitPhoneStatChanges(s => {
          if (!s.角色状态 || typeof s.角色状态 !== 'object') return false;
          const rec = s.角色状态[cleanId];
          if (!rec || typeof rec !== 'object') return false;
          rec.当前形态 = nextForm.id;
          rec.显示名 = nextForm.name;
          if (nextForm.title) rec.身份标签 = `${nextForm.name}（${nextForm.title}）`;
          if (nextForm.power) {
            rec.战力基准 = nextForm.power;
            rec._战斗力 = nextForm.power;
          }
          rec.当前态度 = `已切换至「${nextForm.name}${nextForm.title ? `·${nextForm.title}` : ''}」形态；与其他形态记忆及好感度完全共享。`;
          return true;
        }, { source: 'phone-multiform-switch', refreshStatus: true }, bridge);
      } catch {}
    }

    const detail = {
      roleId: cleanId,
      formId: nextForm.id,
      displayName: nextForm.name,
      title: nextForm.title,
      avatarUrl: nextForm.avatarUrl,
      portraitUrl: nextForm.portraitUrl,
      accentColor: nextForm.accentColor,
      source: 'xbw-phone',
    };
    const synced = applyMultiFormSyncToPhoneState(detail);
    try {
      const evtCtor = HOST?.CustomEvent || (typeof CustomEvent === 'function' ? CustomEvent : null);
      if (evtCtor && typeof HOST?.dispatchEvent === 'function') {
        HOST.dispatchEvent(new evtCtor('xbw:form-changed', { detail }));
      }
      if (evtCtor && typeof window !== 'undefined' && window !== HOST && typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new evtCtor('xbw:form-changed', { detail }));
      }
    } catch {}
    return { ok: true, ...synced, title: nextForm.title };
  }

  function queueStorySyncItem(kindLabel, text) {
    if (!phoneState) loadPhoneState();
    const clean = safeText(text).replace(/\s+/g, ' ').trim().slice(0, 220);
    if (!clean) return null;
    const entry = {
      id: uid('sync'),
      kindLabel: safeText(kindLabel || '通讯').trim(),
      text: clean,
      createdAt: nowLabel(),
      consumed: false,
    };
    phoneState.pendingStorySync.push(entry);
    phoneState.pendingStorySync = phoneState.pendingStorySync.slice(-24);
    savePhoneState();
    return entry;
  }

  function removeUnconsumedStorySyncByIds(syncIds) {
    if (!phoneState || !Array.isArray(phoneState.pendingStorySync)) return 0;
    const idSet = new Set((Array.isArray(syncIds) ? syncIds : [syncIds]).filter(Boolean));
    if (!idSet.size) return 0;
    const before = phoneState.pendingStorySync.length;
    phoneState.pendingStorySync = phoneState.pendingStorySync.filter(
      item => !(item && item.consumed !== true && idSet.has(item.id)),
    );
    return before - phoneState.pendingStorySync.length;
  }

  function collectMessageStorySyncIds(msgs) {
    return (Array.isArray(msgs) ? msgs : []).flatMap(m => [
      m?.storySyncId,
      ...(Array.isArray(m?.storySyncIds) ? m.storySyncIds : []),
    ]).filter(Boolean);
  }

  function attachStorySyncIdToMessages(msgs, syncId) {
    if (!syncId || !Array.isArray(msgs) || !msgs.length) return;
    msgs.forEach(m => {
      if (!m || typeof m !== 'object') return;
      m.storySyncIds = [...new Set([...(Array.isArray(m.storySyncIds) ? m.storySyncIds : []), syncId])];
    });
    const last = msgs[msgs.length - 1];
    if (last && !last.storySyncId) last.storySyncId = syncId;
  }

  function buildAutoTurnStorySummary({ isGroup = false, peerName = '', playerName = '玩家', userTailMsgs = [], replyMsgs = [] } = {}) {
    const meaningfulReplies = (Array.isArray(replyMsgs) ? replyMsgs : [])
      .filter(m => m && m.type !== 'poke' && m.type !== 'system' && m.type !== 'transfer');
    if (!meaningfulReplies.length) return '';
    const cleanPrev = m => safeText(formatMessagePreview(m)).replace(/\s+/g, ' ').trim();
    const userSnippets = (Array.isArray(userTailMsgs) ? userTailMsgs : []).map(cleanPrev).filter(Boolean);
    const replySnippets = meaningfulReplies
      .map(m => {
        const body = cleanPrev(m);
        if (!body) return '';
        return isGroup ? `${safeText(m.senderName || '同伴').trim()}「${body}」` : body;
      })
      .filter(Boolean);
    if (!replySnippets.length) return '';

    const userPart = userSnippets.join(' ').slice(0, 56).trim();
    const replyBudget = userPart ? 64 : 112;
    const replyPart = replySnippets.join(' / ').slice(0, replyBudget).trim();
    if (!replyPart) return '';

    const out = userPart
      ? (isGroup ? `${playerName}说「${userPart}」；${replyPart}` : `${playerName}说「${userPart}」；${peerName || '对方'}回「${replyPart}」`)
      : (isGroup ? replyPart : `${peerName || '对方'}发来「${replyPart}」`);
    return out.slice(0, 140).trim();
  }

  function queueTurnStorySummary({ kindLabel, summaryText, addedMsgs = [] } = {}) {
    if (!phoneState) loadPhoneState();
    const cleanKind = safeText(kindLabel || '通讯').trim();
    const text = safeText(summaryText).replace(/\s+/g, ' ').trim().slice(0, 220);
    if (!text) return null;
    const unconsumed = (phoneState.pendingStorySync || []).filter(item => item && item.consumed !== true);
    const latest = unconsumed[unconsumed.length - 1];
    if (latest && latest.kindLabel === cleanKind && latest.text === text) {
      attachStorySyncIdToMessages(addedMsgs, latest.id);
      return latest;
    }
    const entry = queueStorySyncItem(cleanKind, text);
    if (entry) attachStorySyncIdToMessages(addedMsgs, entry.id);
    return entry;
  }

  function buildManualSyncDigest(thread, playerName = '玩家') {
    const nonSys = (thread?.messages || []).filter(m => m && m.type !== 'poke' && m.type !== 'system');
    if (!nonSys.length) return '';
    let lastUserIdx = -1;
    for (let i = nonSys.length - 1; i >= 0; i -= 1) {
      if (nonSys[i]?.sender === 'user') { lastUserIdx = i; break; }
    }
    const tailStart = Math.max(0, nonSys.length - 8);
    let picked = (lastUserIdx >= 0 && lastUserIdx < tailStart)
      ? [nonSys[lastUserIdx], ...nonSys.slice(Math.max(lastUserIdx + 1, nonSys.length - 7))]
      : nonSys.slice(tailStart);
    const pickedUserPos = picked.lastIndexOf(nonSys[lastUserIdx]);
    const formatLine = (m, cap) => {
      const who = m.sender === 'user' ? playerName : safeText(m.senderName || m.sender || '同伴').trim();
      const body = safeText(formatMessagePreview(m)).replace(/\s+/g, ' ').trim();
      return `${who}说「${cap > 0 && body.length > cap ? `${body.slice(0, cap)}…` : body}」`;
    };
    let joined = picked.map(m => formatLine(m, 0)).join('；');
    if (joined.length <= 215) return joined;
    if (pickedUserPos >= 0) picked = picked.slice(pickedUserPos);
    joined = picked.map((m, idx) => formatLine(m, idx === 0 && m.sender === 'user' ? 76 : 42)).join('；');
    if (joined.length <= 215) return joined;
    const headLine = formatLine(picked[0], 76);
    const restLines = picked.slice(1).map(m => formatLine(m, 34));
    const keptTail = [];
    let budget = 215 - headLine.length;
    for (let i = restLines.length - 1; i >= 0; i -= 1) {
      const piece = `；${restLines[i]}`;
      if (piece.length <= budget) {
        keptTail.unshift(restLines[i]);
        budget -= piece.length;
      } else if (keptTail.length === 0 && budget > 10) {
        keptTail.unshift(`${restLines[i].slice(0, budget - 2)}…`);
        break;
      }
    }
    return [headLine, ...keptTail].join('；').slice(0, 220);
  }

  function currentLatestAiFloorIndex(chatList = null) {
    const chat = Array.isArray(chatList) ? chatList : (Array.isArray(liveContext()?.chat) ? liveContext().chat : []);
    for (let i = chat.length - 1; i >= 0; i -= 1) {
      const m = chat[i];
      if (m && !m.is_user && !m.is_system) return i;
    }
    return -1;
  }

  function commitInjectedPhoneSyncOnNextTurn({ currentFloor = null, forceAll = false } = {}) {
    if (!phoneState) return false;
    const chat = Array.isArray(liveContext()?.chat) ? liveContext().chat : [];
    const hasExplicitFloor = currentFloor !== null && currentFloor !== undefined && Number.isFinite(Number(currentFloor));
    const floor = hasExplicitFloor ? Math.trunc(Number(currentFloor)) : (chat.length - 1);
    let changed = false;
    if (Array.isArray(phoneState.pendingAwakenings) && phoneState.pendingAwakenings.length > 0) {
      const before = phoneState.pendingAwakenings.length;
      phoneState.pendingAwakenings = phoneState.pendingAwakenings.filter(item => {
        if (!item || typeof item !== 'object') return false;
        if (forceAll) return false;
        return !(typeof item.injectedAtFloor === 'number' && floor > item.injectedAtFloor);
      });
      if (phoneState.pendingAwakenings.length !== before) changed = true;
    }
    if (Array.isArray(phoneState.pendingStorySync)) {
      phoneState.pendingStorySync.forEach(item => {
        if (item && item.consumed !== true && (forceAll || (typeof item.injectedAtFloor === 'number' && floor > item.injectedAtFloor))) {
          item.consumed = true;
          changed = true;
        }
      });
    }
    if (changed) savePhoneState();
    return changed;
  }

  function reboundDeletedFloorSyncItems() {
    if (!phoneState) return false;
    const chat = Array.isArray(liveContext()?.chat) ? liveContext().chat : [];
    const chatLen = chat.length;
    let changed = false;
    if (Array.isArray(phoneState.pendingAwakenings)) {
      phoneState.pendingAwakenings.forEach(item => {
        if (item && typeof item.injectedAtFloor === 'number' && item.injectedAtFloor >= chatLen) {
          delete item.injectedAtFloor;
          changed = true;
        }
      });
    }
    if (Array.isArray(phoneState.pendingStorySync)) {
      phoneState.pendingStorySync.forEach(item => {
        if (item && item.consumed !== true && typeof item.injectedAtFloor === 'number' && item.injectedAtFloor >= chatLen) {
          delete item.injectedAtFloor;
          changed = true;
        }
      });
    }
    if (changed) savePhoneState();
    return changed;
  }

  const AWAKENING_BATCH_CAP = 4;
  const STORY_SYNC_BATCH_CAP = 8;

  function settleInjectedPhoneSyncOnStoryReply(opts = {}) {
    if (!phoneState) return false;
    const chat = Array.isArray(liveContext()?.chat) ? liveContext().chat : [];
    const hasExplicitFloor = opts?.floorIdx !== null && opts?.floorIdx !== undefined && Number.isFinite(Number(opts?.floorIdx));
    const floorIdx = hasExplicitFloor
      ? Math.trunc(Number(opts.floorIdx))
      : currentLatestAiFloorIndex(chat);
    if (floorIdx < 0) return false;

    let changed = commitInjectedPhoneSyncOnNextTurn({ currentFloor: floorIdx });
    if (Array.isArray(phoneState.pendingAwakenings)) {
      const explicitIds = Array.isArray(opts?.injectedIds)
        ? new Set(opts.injectedIds.map(x => safeText(x).trim()).filter(Boolean))
        : null;
      if (explicitIds) {
        phoneState.pendingAwakenings.forEach(item => {
          if (item && typeof item === 'object' && explicitIds.has(item.id) && typeof item.injectedAtFloor !== 'number') {
            item.injectedAtFloor = floorIdx;
            changed = true;
          }
        });
      } else {
        // Mirror 0008_小手机与抽卡同步.md (.slice(0, 4)): only mark the head 4 actually injected on this floor;
        // 5th+ queued awakenings stay unstamped so commitInjectedPhoneSyncOnNextTurn never drops them!
        const validAwakenings = phoneState.pendingAwakenings.filter(item => item && typeof item === 'object' && item.id && item.name);
        const targetBatch = validAwakenings.slice(0, AWAKENING_BATCH_CAP);
        targetBatch.forEach(item => {
          if (typeof item.injectedAtFloor !== 'number') {
            item.injectedAtFloor = floorIdx;
            changed = true;
          }
        });
      }
    }
    if (Array.isArray(phoneState.pendingStorySync)) {
      const explicitSyncIds = Array.isArray(opts?.injectedSyncIds)
        ? new Set(opts.injectedSyncIds.map(x => safeText(x).trim()).filter(Boolean))
        : null;
      if (explicitSyncIds) {
        phoneState.pendingStorySync.forEach(item => {
          if (item && item.consumed !== true && explicitSyncIds.has(item.id) && typeof item.injectedAtFloor !== 'number') {
            item.injectedAtFloor = floorIdx;
            changed = true;
          }
        });
      } else {
        // Mirror 0008_小手机与抽卡同步.md (.slice(-8)): only mark the latest 8 actually injected on this floor
        const validSyncs = phoneState.pendingStorySync.filter(item => item && item.consumed !== true && item.text);
        const targetSyncBatch = validSyncs.slice(-STORY_SYNC_BATCH_CAP);
        targetSyncBatch.forEach(item => {
          if (typeof item.injectedAtFloor !== 'number') {
            item.injectedAtFloor = floorIdx;
            changed = true;
          }
        });
      }
    }
    if (changed) savePhoneState();
    return changed;
  }

  function resolveThreadByChatKey(chatKey) {
    if (!phoneState) loadPhoneState();
    if (!chatKey) return { isGroup: false, targetId: '', thread: null, contact: null, group: null };
    const isGroup = chatKey.startsWith('group:');
    const targetId = chatKey.slice(chatKey.indexOf(':') + 1);
    const group = isGroup ? (phoneState.groups[targetId] || null) : null;
    const contact = !isGroup ? (phoneState.contacts[targetId] || null) : null;
    const thread = isGroup ? group : (phoneState.chats[targetId] || null);
    return { isGroup, targetId, thread, contact, group };
  }

  let phoneInternalGenDepth = 0;
  let storyGenerationTimer = null;
  const STORY_GENERATION_LOCK_TIMEOUT_MS = 90000;
  const storyGenerationLock = {
    active: false,
    startedAt: 0,
    genType: '',
    reason: '',
  };

  function isStoryGenerating() {
    if (
      storyGenerationLock.active
      && storyGenerationLock.startedAt > 0
      && (Date.now() - storyGenerationLock.startedAt) > (STORY_GENERATION_LOCK_TIMEOUT_MS + 1000)
    ) {
      setStoryGenerating(false, { reason: 'timeout_auto_clear', silent: true });
    }
    return Boolean(storyGenerationLock.active);
  }

  function getGenerationLockState() {
    isStoryGenerating();
    return { ...storyGenerationLock };
  }

  function setStoryGenerating(active, { genType = '', reason = '', silent = false } = {}) {
    const next = Boolean(active);
    const prev = Boolean(storyGenerationLock.active);
    if (storyGenerationTimer) {
      try { HOST.clearTimeout(storyGenerationTimer); } catch {}
      storyGenerationTimer = null;
    }
    if (next) {
      storyGenerationLock.active = true;
      storyGenerationLock.startedAt = Date.now();
      storyGenerationLock.genType = safeText(genType).trim();
      storyGenerationLock.reason = safeText(reason).trim() || '主线剧情正在生成中';
      try {
        storyGenerationTimer = HOST.setTimeout(() => {
          storyGenerationTimer = null;
          if (storyGenerationLock.active) {
            storyGenerationLock.active = false;
            storyGenerationLock.startedAt = 0;
            storyGenerationLock.genType = '';
            storyGenerationLock.reason = '';
            if (typeof refreshPhoneIfSafe === 'function') refreshPhoneIfSafe();
          }
        }, STORY_GENERATION_LOCK_TIMEOUT_MS);
      } catch {}
    } else {
      storyGenerationLock.active = false;
      storyGenerationLock.startedAt = 0;
      storyGenerationLock.genType = '';
      storyGenerationLock.reason = '';
    }
    if (!silent && prev !== next && typeof refreshPhoneIfSafe === 'function') {
      refreshPhoneIfSafe();
    }
    return next;
  }

  function hasActiveTextSelection() {
    try {
      const fn = HOST?.getSelection || globalThis?.getSelection;
      const sel = typeof fn === 'function' ? fn.call(HOST) : null;
      return Boolean(sel && safeText(sel.toString()).trim());
    } catch {}
    return false;
  }

  function recallLastUserTurn(chatKey, targetMsgId = '') {
    if (isStoryGenerating()) {
      return { ok: false, blocked: true, error: '主线生成期间已锁定撤回操作，请等待本轮生成结束。', removed: [], draftText: '' };
    }
    const { thread } = resolveThreadByChatKey(chatKey);
    if (!thread || !Array.isArray(thread.messages) || !thread.messages.length) {
      return { ok: false, removed: [], draftText: '' };
    }
    const msgs = thread.messages;
    let idx = targetMsgId ? msgs.findIndex(m => m && m.id === targetMsgId) : -1;
    if (idx < 0) {
      for (let i = msgs.length - 1; i >= 0; i -= 1) {
        if (msgs[i]?.sender === 'user' && msgs[i]?.type !== 'poke') {
          idx = i;
          break;
        }
      }
    }
    if (idx < 0) return { ok: false, removed: [], draftText: '' };
    let runStart = idx;
    while (runStart > 0) {
      const prev = msgs[runStart - 1];
      if (prev && prev.sender === 'user' && prev.type !== 'poke') runStart -= 1;
      else break;
    }
    const removed = msgs.splice(runStart);
    removed.forEach(m => {
      if (m?.type === 'transfer' && m.transfer?.status === 'pending' && m.transfer?.fromId === '__player__' && Number(m.transfer.amount) > 0) {
        m.transfer.status = 'refunded';
        const curId = normalizePhoneCurrency(m.transfer.currencyId || m.transfer.unit || '信用点');
        const br = consoleBridge();
        if (typeof br?.adjustCharacterCurrency === 'function') {
          Promise.resolve(br.adjustCharacterCurrency({
            roleId: '__player__',
            currencyId: curId,
            delta: Number(m.transfer.amount),
            summary: `撤回向 ${m.transfer.toName || m.transfer.toId} 的未收款转账自动退还（${m.transfer.amount} ${curId}）`,
            gameTime: currentGameTimeLabel(),
          })).catch(() => {});
        } else if (curId === '信用点') {
          Promise.resolve(br?.adjustCharacterMoney?.({
            roleId: '__player__',
            delta: Number(m.transfer.amount),
            summary: `撤回向 ${m.transfer.toName || m.transfer.toId} 的未收款转账自动退还`,
            gameTime: currentGameTimeLabel(),
          })).catch(() => {});
        }
      }
    });
    const syncIds = collectMessageStorySyncIds(removed);
    removeUnconsumedStorySyncByIds(syncIds);
    const dismissed = new Set(phoneState.dismissedMainHashes || []);
    removed.forEach(m => {
      if (m?.source === 'main' && m?.sourceHash) dismissed.add(m.sourceHash);
    });
    phoneState.dismissedMainHashes = [...dismissed].slice(-120);
    const draftParts = [];
    for (const m of removed) {
      if (m?.sender === 'user' && m?.type !== 'poke') draftParts.push(safeText(m.text));
      else break;
    }
    savePhoneState();
    updateFloatingBallUi();
    return { ok: true, removed, draftText: draftParts.join('\n') };
  }

  function batchDeleteThreadMessages(chatKey, msgIds) {
    if (isStoryGenerating()) {
      return { ok: false, blocked: true, error: '主线生成期间已锁定批量删除操作，请等待本轮生成结束。', removedCount: 0 };
    }
    const { thread } = resolveThreadByChatKey(chatKey);
    if (!thread || !Array.isArray(thread.messages)) return { ok: false, removedCount: 0 };
    const idSet = new Set(Array.isArray(msgIds) ? msgIds : []);
    if (!idSet.size) return { ok: false, removedCount: 0 };
    const removed = thread.messages.filter(m => m && idSet.has(m.id));
    if (!removed.length) return { ok: false, removedCount: 0 };
    removed.forEach(m => {
      if (m?.type === 'transfer' && m.transfer?.status === 'pending' && m.transfer?.fromId === '__player__' && Number(m.transfer.amount) > 0) {
        m.transfer.status = 'refunded';
        const curId = normalizePhoneCurrency(m.transfer.currencyId || m.transfer.unit || '信用点');
        const br = consoleBridge();
        if (typeof br?.adjustCharacterCurrency === 'function') {
          Promise.resolve(br.adjustCharacterCurrency({
            roleId: '__player__',
            currencyId: curId,
            delta: Number(m.transfer.amount),
            summary: `删除向 ${m.transfer.toName || m.transfer.toId} 的未收款转账自动退还（${m.transfer.amount} ${curId}）`,
            gameTime: currentGameTimeLabel(),
          })).catch(() => {});
        } else if (curId === '信用点') {
          Promise.resolve(br?.adjustCharacterMoney?.({
            roleId: '__player__',
            delta: Number(m.transfer.amount),
            summary: `删除向 ${m.transfer.toName || m.transfer.toId} 的未收款转账自动退还`,
            gameTime: currentGameTimeLabel(),
          })).catch(() => {});
        }
      }
    });
    thread.messages = thread.messages.filter(m => !m || !idSet.has(m.id));
    removeUnconsumedStorySyncByIds(collectMessageStorySyncIds(removed));
    const dismissed = new Set(phoneState.dismissedMainHashes || []);
    removed.forEach(m => {
      if (m?.source === 'main' && m?.sourceHash) dismissed.add(m.sourceHash);
    });
    phoneState.dismissedMainHashes = [...dismissed].slice(-120);
    savePhoneState();
    updateFloatingBallUi();
    return { ok: true, removedCount: removed.length };
  }

  function sendOrQueueUserMessages(chatKey, rawParts, { quiet = false, replyTo = null, storySyncId = '' } = {}) {
    const { thread } = resolveThreadByChatKey(chatKey);
    if (!thread) return { ok: false, added: [], queued: false };
    const stat = getLiveStatData();
    const playerName = getPlayerDisplayName(stat);
    const parts = Array.isArray(rawParts) ? rawParts : [rawParts];
    const added = [];
    parts.forEach((part, idx) => {
      const obj = (part && typeof part === 'object') ? part : { text: safeText(part) };
      const msg = appendThreadMessage(thread, {
        id: uid('u'),
        sender: 'user',
        senderName: playerName,
        text: obj.text,
        type: obj.type || 'text',
        photo: obj.photo || null,
        location: obj.location || null,
        replyTo: idx === 0 ? (obj.replyTo || replyTo) : obj.replyTo,
        storySyncId: obj.storySyncId || storySyncId || '',
        queued: Boolean(quiet),
      }, stat);
      if (msg) added.push(msg);
    });
    if (!quiet) {
      (thread.messages || []).forEach(m => {
        if (m && m.queued) delete m.queued;
      });
    }
    thread.lastActive = Date.now();
    savePhoneState();
    updateFloatingBallUi();
    return { ok: true, added, queued: Boolean(quiet) };
  }

  function flushQueuedMessages(chatKey) {
    const { thread } = resolveThreadByChatKey(chatKey);
    if (!thread || !Array.isArray(thread.messages)) return [];
    const flushed = [];
    thread.messages.forEach(m => {
      if (m && m.queued) {
        delete m.queued;
        flushed.push(m);
      }
    });
    if (flushed.length) savePhoneState();
    return flushed;
  }

  function totalUnreadCount() {
    if (!phoneState) return 0;
    let sum = 0;
    Object.values(phoneState.chats || {}).forEach(c => { sum += Number(c?.unread || 0); });
    Object.values(phoneState.groups || {}).forEach(g => { sum += Number(g?.unread || 0); });
    return sum;
  }

  async function sendChatTransfer(chatKey, {
    targetRoleId = '',
    currencyId = '信用点',
    amount = 0,
    note = '',
    triggerAi = true,
  } = {}) {
    if (isStoryGenerating()) {
      return { ok: false, blocked: true, error: '主线生成期间已锁定转账发起操作，请等待本轮生成结束。' };
    }
    if (!phoneState) loadPhoneState();
    const { isGroup, targetId, thread, contact, group } = resolveThreadByChatKey(chatKey);
    if (!thread) return { ok: false, error: '未找到目标会话' };
    const toId = !isGroup
      ? targetId
      : safeText(targetRoleId || group?.memberIds?.[0] || '').trim();
    if (!toId) return { ok: false, error: '请选择有效的收款角色' };
    const toContact = phoneState.contacts[toId] || contact || null;
    const toProf = resolveCharacterProfile(toId);
    const toName = safeText(toContact?.name || toProf?.name || toId).trim();
    const cleanAmt = Math.round(Number(amount) || 0);
    if (!Number.isFinite(cleanAmt) || cleanAmt <= 0) {
      return { ok: false, error: '转账金额必须为大于 0 的整数' };
    }
    if (cleanAmt > 999999999) {
      return { ok: false, error: '单笔转账金额超出上限' };
    }
    const cleanNote = safeText(note).replace(/[\[\]\r\n｜|]+/g, ' ').trim().slice(0, 48);
    const stat = getLiveStatData();
    const curId = normalizePhoneCurrency(currencyId || getPhoneCurrencyUnit(stat));
    const unit = curId;
    const playerName = getPlayerDisplayName(stat);
    const gTime = currentGameTimeLabel(stat);

    const bridge = consoleBridge();
    if (typeof bridge?.adjustCharacterCurrency === 'function') {
      const adj = await bridge.adjustCharacterCurrency({
        roleId: '__player__',
        currencyId: curId,
        delta: -cleanAmt,
        summary: `向 ${toName} 发起转账 ${cleanAmt} ${unit}${cleanNote ? `（${cleanNote}）` : ''}（待收款）`,
        gameTime: gTime,
      });
      if (!adj?.ok) {
        return { ok: false, error: adj?.reason || `${unit}余额不足（当前 ${getLiveCharacterBalance('__player__', stat, curId).toLocaleString('en-US')} ${unit}）` };
      }
    } else if (curId === '信用点' && typeof bridge?.adjustCharacterMoney === 'function') {
      const adj = await bridge.adjustCharacterMoney({
        roleId: '__player__',
        delta: -cleanAmt,
        summary: `向 ${toName} 发起转账${cleanNote ? `（${cleanNote}）` : ''}（待收款）`,
        gameTime: gTime,
      });
      if (!adj?.ok) {
        return { ok: false, error: adj?.reason || `余额不足（当前 ${getLiveCharacterBalance('__player__', stat, curId).toLocaleString('en-US')} ${unit}）` };
      }
    } else {
      const curBal = getLiveCharacterBalance('__player__', stat, curId);
      if (curBal < cleanAmt) {
        return { ok: false, error: `${unit}余额不足（当前仅剩 ${curBal.toLocaleString('en-US')} ${unit}）` };
      }
    }

    const txObj = {
      id: uid('tx'),
      amount: cleanAmt,
      currencyId: curId,
      unit,
      note: cleanNote,
      fromId: '__player__',
      fromName: playerName,
      toId,
      toName,
      status: 'pending',
      settledAt: '',
    };
    const msg = appendThreadMessage(thread, {
      id: uid('utx'),
      sender: 'user',
      senderName: playerName,
      type: 'transfer',
      text: formatXbwTransferTag(cleanAmt, cleanNote, unit, 'pending'),
      transfer: txObj,
      gameTime: gTime,
    }, stat);
    thread.lastActive = Date.now();
    uiState.mediaComposerMode = '';
    uiState.plusDrawerOpen = false;
    uiState.transferAmountDraft = '';
    uiState.transferNoteDraft = '';
    if (curId === '起源碎片') syncInventoryFromMvu();
    savePhoneState();
    updateFloatingBallUi();
    if (uiState.open) renderPhone();

    if (triggerAi && !uiState.busyLabel) {
      uiState.busyLabel = isGroup ? `${toName} 查看转账中…` : `${toName} 正在查看转账…`;
      if (uiState.open) renderPhone();
      try {
        const hint = `${playerName} 刚刚向「${toName}」转账了 ${cleanAmt} ${unit}${cleanNote ? `（备注：${cleanNote}）` : ''}。请输出 1~2 条 <sms>...</sms> 角色第一人称口语回复：若确定收下可在末尾附 {{accept_transfer}}，若确定退还可在末尾附 {{refund_transfer}}；若想先问清用途或让对方再想想，可不附结算标记或附 {{hold_transfer}}，使转账停留在「待确认」状态。`;
        if (isGroup) await requestGroupReplies(targetId, { targetMemberIds: [toId], promptHint: hint });
        else await requestPrivateReply(toId, { batchHint: hint });
      } catch (err) {
        showToast(`转账已发出，但对方回复失败：${err?.message || err}`, true);
      } finally {
        uiState.busyLabel = '';
        if (uiState.open) renderPhone();
      }
    }

    return {
      ok: true,
      message: msg,
      transfer: txObj,
      currencyId: curId,
      balance: getLiveCharacterBalance('__player__', null, curId),
    };
  }

  async function askTransferPurpose(chatKey, msgOrTxId, { triggerAi = true } = {}) {
    if (!phoneState) loadPhoneState();
    const { isGroup, targetId, thread } = resolveThreadByChatKey(chatKey);
    if (!thread || !Array.isArray(thread.messages)) {
      return { ok: false, error: '未找到会话记录' };
    }
    const msg = thread.messages.find(m => m && (m.id === msgOrTxId || m.transfer?.id === msgOrTxId));
    if (!msg || msg.type !== 'transfer' || !msg.transfer) {
      return { ok: false, error: '未找到该笔转账记录' };
    }
    const tx = msg.transfer;
    if (tx.status !== 'pending') {
      return { ok: false, error: '该笔转账已完成结算，无需再追问用途', alreadySettled: true };
    }
    const stat = getLiveStatData();
    const unit = tx.unit || normalizePhoneCurrency(tx.currencyId || getPhoneCurrencyUnit(stat));
    const isOutgoing = tx.fromId === '__player__';
    const peerId = isOutgoing ? tx.toId : tx.fromId;
    const peerName = isOutgoing ? (tx.toName || peerId) : (tx.fromName || peerId);
    const questionText = isOutgoing
      ? `刚转过去的 ${tx.amount} ${unit}${tx.note ? `（${tx.note}）` : ''} 你先看着安排，方便说说打算怎么用吗？`
      : `这笔 ${tx.amount} ${unit} 转账${tx.note ? `（${tx.note}）` : ''}具体是什么用途呀？我先问清楚再决定收下还是退回。`;

    sendOrQueueUserMessages(chatKey, [{ text: questionText }], { quiet: false });
    if (uiState.open) renderPhone();

    let aiReplyResult = null;
    if (triggerAi && !uiState.busyLabel && peerId && peerId !== '__player__') {
      uiState.busyLabel = `${peerName} 回复用途中…`;
      if (uiState.open) renderPhone();
      try {
        const purposeHint = `玩家正在追问这笔「待确认」转账（${tx.amount} ${unit}${tx.note ? `，备注：${tx.note}` : ''}）的来意与用途。请以「${peerName}」第一人称口语自然说明这笔钱的具体来意，不要强制催促或代为退还，并保持该笔转账继续处于「待确认」状态（可附 {{hold_transfer}}）。`;
        if (isGroup && targetId) {
          aiReplyResult = await requestGroupReplies(targetId, { targetMemberIds: [peerId], promptHint: purposeHint });
        } else {
          aiReplyResult = await requestPrivateReply(peerId, { batchHint: purposeHint });
        }
      } catch (err) {
        showToast(`已发出追问（当前处于待确认状态），对方回复暂不可用：${err?.message || err}`, true);
      } finally {
        uiState.busyLabel = '';
        if (uiState.open) renderPhone();
      }
    }
    return { ok: true, status: tx.status, transfer: { ...tx }, aiReply: aiReplyResult };
  }

  async function settleChatTransfer(chatKey, msgOrTxId, action = 'accept', { silentToast = false, triggerAiReply = false } = {}) {
    if (isStoryGenerating()) {
      if (!silentToast) showToast('主线生成期间已锁定转账确认与退还操作，请等待本轮生成结束。', true);
      return { ok: false, blocked: true, error: '主线生成期间已锁定转账确认操作' };
    }
    if (!phoneState) loadPhoneState();
    const { isGroup, targetId, thread } = resolveThreadByChatKey(chatKey);
    if (!thread || !Array.isArray(thread.messages)) {
      return { ok: false, error: '未找到会话记录' };
    }
    const msg = thread.messages.find(m => m && (m.id === msgOrTxId || m.transfer?.id === msgOrTxId));
    if (!msg || msg.type !== 'transfer' || !msg.transfer) {
      return { ok: false, error: '未找到该笔转账记录' };
    }
    const tx = msg.transfer;
    if (tx.status !== 'pending') {
      return { ok: false, error: '该笔转账已完成结算，无法重复操作', alreadySettled: true };
    }
    const nextStatus = action === 'refund' ? 'refunded' : 'accepted';
    // Optimistic atomic lock to block double-clicks during async MVU commit
    tx.status = nextStatus;

    const stat = getLiveStatData();
    const playerName = getPlayerDisplayName(stat);
    const gTime = currentGameTimeLabel(stat);
    const curId = normalizePhoneCurrency(tx.currencyId || tx.unit || getPhoneCurrencyUnit(stat));
    const unit = tx.unit || curId;
    const bridge = consoleBridge();
    const isOutgoing = tx.fromId === '__player__';
    let sysText = '';
    let txSyncEntry = null;

    try {
      if (isOutgoing) {
        if (nextStatus === 'accepted') {
          if (typeof bridge?.adjustCharacterCurrency === 'function') {
            await bridge.adjustCharacterCurrency({
              roleId: tx.toId,
              roleName: tx.toName,
              currencyId: curId,
              delta: tx.amount,
              summary: `${tx.toName} 已收下 ${tx.amount} ${unit} 转账${tx.note ? `（${tx.note}）` : ''}`,
              gameTime: gTime,
            });
          } else if (curId === '信用点' && typeof bridge?.adjustCharacterMoney === 'function') {
            await bridge.adjustCharacterMoney({
              roleId: tx.toId,
              roleName: tx.toName,
              delta: tx.amount,
              summary: `${tx.toName} 已收下 ${tx.amount} ${unit} 转账${tx.note ? `（${tx.note}）` : ''}`,
              gameTime: gTime,
            });
          }
          sysText = `${tx.toName} 已收款（${Number(tx.amount).toLocaleString('en-US')} ${unit}）`;
          if (apiSettings.autoSyncChatToStory !== false) {
            txSyncEntry = queueStorySyncItem('以太汇款', `${playerName} 通过以太终端向 ${tx.toName} 转账 ${tx.amount} ${unit}${tx.note ? `（备注：${tx.note}）` : ''}，对方已收款（终端已结算，主线请勿重复扣款）。`);
          }
        } else {
          if (typeof bridge?.adjustCharacterCurrency === 'function') {
            await bridge.adjustCharacterCurrency({
              roleId: '__player__',
              currencyId: curId,
              delta: tx.amount,
              summary: `向 ${tx.toName} 的转账已退还（+${tx.amount} ${unit}）${tx.note ? `（${tx.note}）` : ''}`,
              gameTime: gTime,
            });
          } else if (curId === '信用点' && typeof bridge?.adjustCharacterMoney === 'function') {
            await bridge.adjustCharacterMoney({
              roleId: '__player__',
              delta: tx.amount,
              summary: `向 ${tx.toName} 的转账已退还${tx.note ? `（${tx.note}）` : ''}`,
              gameTime: gTime,
            });
          }
          sysText = `转账已退还（${Number(tx.amount).toLocaleString('en-US')} ${unit} 已退回我的账户）`;
          if (apiSettings.autoSyncChatToStory !== false) {
            txSyncEntry = queueStorySyncItem('以太汇款', `${playerName} 通过以太终端向 ${tx.toName} 转账 ${tx.amount} ${unit}${tx.note ? `（备注：${tx.note}）` : ''}，对方已拒收退还，托管款已原路退回 ${playerName} 账户（终端已结算，主线请勿重复增减资金）。`);
          }
        }
      } else if (nextStatus === 'accepted') {
        if (typeof bridge?.transferCurrencyBetweenCharacters === 'function') {
          const res = await bridge.transferCurrencyBetweenCharacters({
            fromId: tx.fromId,
            fromName: tx.fromName,
            toId: '__player__',
            toName: playerName,
            currencyId: curId,
            amount: tx.amount,
            note: tx.note,
            gameTime: gTime,
            allowFromClamp: true,
          });
          if (!res?.ok) throw new Error(res?.reason || '收款结算失败');
        } else if (curId === '信用点' && typeof bridge?.transferMoneyBetweenCharacters === 'function') {
          const res = await bridge.transferMoneyBetweenCharacters({
            fromId: tx.fromId,
            fromName: tx.fromName,
            toId: '__player__',
            toName: playerName,
            amount: tx.amount,
            note: tx.note,
            gameTime: gTime,
            allowFromClamp: true,
          });
          if (!res?.ok) throw new Error(res?.reason || '收款结算失败');
        } else if (typeof bridge?.adjustCharacterCurrency === 'function') {
          await bridge.adjustCharacterCurrency({
            roleId: '__player__',
            currencyId: curId,
            delta: tx.amount,
            summary: `收到 ${tx.fromName} 转账 ${tx.amount} ${unit}${tx.note ? `（${tx.note}）` : ''}`,
            gameTime: gTime,
          });
        } else if (curId === '信用点' && typeof bridge?.adjustCharacterMoney === 'function') {
          await bridge.adjustCharacterMoney({
            roleId: '__player__',
            delta: tx.amount,
            summary: `收到 ${tx.fromName} 转账${tx.note ? `（${tx.note}）` : ''}`,
            gameTime: gTime,
          });
        }
        sysText = `已收下 ${tx.fromName} 的转账（+${Number(tx.amount).toLocaleString('en-US')} ${unit}）`;
        if (apiSettings.autoSyncChatToStory !== false) {
          txSyncEntry = queueStorySyncItem('以太汇款', `${tx.fromName} 通过以太终端向 ${playerName} 转账 ${tx.amount} ${unit}${tx.note ? `（备注：${tx.note}）` : ''}，玩家已收款（终端已结算，主线请勿重复加钱）。`);
        }
      } else {
        sysText = `已婉拒退还 ${tx.fromName} 的 ${Number(tx.amount).toLocaleString('en-US')} ${unit} 转账`;
        if (apiSettings.autoSyncChatToStory !== false) {
          txSyncEntry = queueStorySyncItem('以太汇款', `${tx.fromName} 通过以太终端向 ${playerName} 转账 ${tx.amount} ${unit}${tx.note ? `（备注：${tx.note}）` : ''}，玩家已婉拒退还，双方资金未变动（终端已结算，正文可自然体现反应，主线请勿改动资金）。`);
        }
      }
    } catch (err) {
      tx.status = 'pending';
      savePhoneState();
      if (!silentToast) showToast(`转账结算失败：${err?.message || err}`, true);
      if (uiState.open) renderPhone();
      return { ok: false, error: err?.message || String(err) };
    }

    tx.currencyId = curId;
    tx.unit = unit;
    tx.settledAt = gTime;
    msg.text = formatXbwTransferTag(tx.amount, tx.note, unit, tx.status);
    if (txSyncEntry?.id) {
      msg.storySyncIds = [...new Set([...(Array.isArray(msg.storySyncIds) ? msg.storySyncIds : []), txSyncEntry.id])];
    }
    if (sysText) {
      appendThreadMessage(thread, {
        id: uid('txsys'),
        sender: 'system',
        senderName: '系统',
        type: 'system',
        text: sysText,
        storySyncId: txSyncEntry?.id || '',
        gameTime: gTime,
      }, stat);
    }
    thread.lastActive = Date.now();
    if (curId === '起源碎片') syncInventoryFromMvu();
    savePhoneState();
    updateFloatingBallUi();
    if (!silentToast && uiState.open) showToast(sysText);
    if (uiState.open) renderPhone();

    let aiReplyResult = null;
    if (triggerAiReply && !uiState.busyLabel) {
      const peerId = isOutgoing ? tx.toId : tx.fromId;
      const peerName = isOutgoing ? (tx.toName || peerId) : (tx.fromName || peerId);
      if (peerId && peerId !== '__player__') {
        const noteText = tx.note ? `（备注：${tx.note}）` : '';
        const replyHint = isOutgoing
          ? (tx.status === 'accepted'
            ? `你刚刚确认收下了「${playerName}」通过以太终端转来的 ${tx.amount} ${unit}${noteText}。请立刻用「${peerName}」本人第一人称口语发 1~2 条 <sms> 短消息，自然表达收款后的感谢、吐槽或后续打算。`
            : `「${playerName}」刚刚转来的 ${tx.amount} ${unit}${noteText}已被拒收退还。请立刻用「${peerName}」本人第一人称口语发 1~2 条 <sms> 短消息，自然说明婉拒退还的理由或吐槽。`)
          : (tx.status === 'accepted'
            ? `「${playerName}」刚刚收下了你转过去的 ${tx.amount} ${unit}${noteText}。请用「${peerName}」本人第一人称口语自然回复 1~2 条 <sms> 短消息。`
            : `「${playerName}」刚刚婉拒并退还了你转过去的 ${tx.amount} ${unit}${noteText}。请用「${peerName}」本人第一人称口语自然回应 1~2 条 <sms> 短消息。`);
        uiState.busyLabel = `${peerName} 回复中…`;
        if (uiState.open) renderPhone();
        try {
          if (isGroup && targetId) {
            aiReplyResult = await requestGroupReplies(targetId, { targetMemberIds: [peerId], promptHint: replyHint });
          } else {
            aiReplyResult = await requestPrivateReply(peerId, { batchHint: replyHint });
          }
        } catch (err) {
          if (!silentToast) showToast(`转账已结算，但对方消息回复失败：${err?.message || err}`, true);
        } finally {
          uiState.busyLabel = '';
          if (uiState.open) renderPhone();
        }
      }
    }

    return { ok: true, status: tx.status, transfer: { ...tx }, systemNotice: sysText, aiReply: aiReplyResult };
  }

  // =========================================================================
  // 9. API / PRESET / WORLDBOOK / STORY CONTEXT PACKER & 3-MODE LLM ENGINE
  // =========================================================================
  function getAvailablePresets() {
    const th = helperHost();
    const ctx = liveContext();
    const nameSet = new Set();
    const addNames = raw => {
      if (Array.isArray(raw)) {
        raw.forEach(item => {
          const s = typeof item === 'string' ? item.trim() : safeText(item?.name || item?.title).trim();
          if (s) nameSet.add(s);
        });
      } else if (raw && typeof raw === 'object') {
        Object.keys(raw).forEach(k => {
          const s = safeText(k).trim();
          if (s) nameSet.add(s);
        });
      }
    };
    let loaded = '';

    // Source 1: Tavern Helper native preset APIs
    try {
      const getNames = typeof getPresetNames === 'function' ? getPresetNames : (th?.getPresetNames ?? HOST.getPresetNames);
      if (typeof getNames === 'function') addNames(getNames());
    } catch {}
    try {
      const getLoaded = typeof getLoadedPresetName === 'function' ? getLoadedPresetName : (th?.getLoadedPresetName ?? HOST.getLoadedPresetName);
      if (typeof getLoaded === 'function') loaded = safeText(getLoaded()).trim();
    } catch {}

    // Source 2: SillyTavern built-in PresetManager ('openai' + active mainApi)
    try {
      const pmOpenAi = ctx?.getPresetManager?.('openai');
      if (pmOpenAi) {
        addNames(pmOpenAi.getAllPresets?.());
        if (!loaded) loaded = safeText(pmOpenAi.getSelectedPresetName?.()).trim();
      }
    } catch {}
    try {
      const pmCur = ctx?.getPresetManager?.();
      if (pmCur) {
        addNames(pmCur.getAllPresets?.());
        if (!loaded) loaded = safeText(pmCur.getSelectedPresetName?.()).trim();
      }
    } catch {}

    // Source 3: SillyTavern chatCompletionSettings / oai_settings preset_names fallback
    try {
      addNames(ctx?.chatCompletionSettings?.preset_names);
      addNames(HOST.oai_settings?.preset_names);
      if (!loaded) {
        loaded = safeText(ctx?.chatCompletionSettings?.preset_settings_openai || HOST.oai_settings?.preset_settings_openai || '').trim();
      }
    } catch {}

    if (loaded) nameSet.add(loaded);
    return { names: [...nameSet], loaded };
  }

  function readHostSillyTavernPreset(presetName) {
    const cleanName = safeText(presetName).trim();
    if (!cleanName || cleanName === 'in_use') {
      const info = getAvailablePresets();
      if (!info.loaded) throw new Error('未探测到当前激活的酒馆预设名，请先在下拉框中选择一个具体预设。');
      return readHostSillyTavernPreset(info.loaded);
    }
    const th = helperHost();
    const ctx = liveContext();
    let rawObj = null;
    try {
      const getPresetFn = typeof getPreset === 'function' ? getPreset : (th?.getPreset ?? HOST.getPreset);
      if (typeof getPresetFn === 'function') {
        rawObj = getPresetFn(cleanName);
      }
    } catch {}
    if (!rawObj || typeof rawObj !== 'object') {
      try {
        const pmOpenAi = ctx?.getPresetManager?.('openai');
        rawObj = pmOpenAi?.getCompletionPresetByName?.(cleanName)
          || pmOpenAi?.getPresetSettings?.(cleanName)
          || null;
      } catch {}
    }
    if (!rawObj || typeof rawObj !== 'object') {
      try {
        const pmCur = ctx?.getPresetManager?.();
        rawObj = pmCur?.getCompletionPresetByName?.(cleanName)
          || pmCur?.getPresetSettings?.(cleanName)
          || null;
      } catch {}
    }
    if (!rawObj || typeof rawObj !== 'object') {
      throw new Error(`未能直接读取酒馆预设「${cleanName}」的内部内容（你可以改用「用于酒馆预设模式」直接调用它，或从酒馆导出 JSON 后点击导入）。`);
    }
    return importPromptPresetJson(JSON.stringify({ ...rawObj, name: rawObj.name || cleanName }), cleanName);
  }

  function decodeXmlEntities(str) {
    return safeText(str)
      .replace(/&#123;/g, '{')
      .replace(/&#125;/g, '}')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&');
  }

  function parseXmlAttrs(attrStr) {
    const attrs = Object.create(null);
    if (!attrStr) return attrs;
    const re = /([a-zA-Z_][\w-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|“([^”]*)”)/g;
    let m;
    while ((m = re.exec(attrStr)) !== null) {
      attrs[m[1].toLowerCase()] = decodeXmlEntities(m[2] ?? m[3] ?? m[4] ?? '').trim();
    }
    return attrs;
  }

  function extractNarrativeFromStoryMessage(rawMes) {
    const raw = safeText(rawMes ?? '');
    if (!raw.trim()) return '';
    if (/^\s*\[XBW_OPENING\][\s\S]*?\[\/XBW_OPENING\]\s*$/i.test(raw)) return '';
    let text = raw.replace(/\[XBW_OPENING\][\s\S]*?\[\/XBW_OPENING\]/gi, '');
    text = stripMainlineNonNarrativeBlocks(text);
    text = text
      .replace(/<(npc_log|affinity|ooc|action_options|next_options|status_panel|small_theater|memory_log|wlog|status|char_state|world_log|event_log|parallel_events)\b[^>]*>[\s\S]*?<\/\1>/gi, '\n')
      .replace(/<(?:npc_log|affinity|ooc|action_options|next_options|status_panel|small_theater|memory_log|wlog|status|char_state|world_log|event_log|parallel_events)\b[^>]*>[\s\S]*$/gi, '\n');
    const sceneMatches = [...text.matchAll(/<story_scene\b[^>]*>([\s\S]*?)<\/story_scene>/gi)]
      .map(m => safeText(m[1]).trim())
      .filter(Boolean);
    if (sceneMatches.length) {
      const outsideMsgs = [...text
        .replace(/<story_scene\b[^>]*>[\s\S]*?<\/story_scene>/gi, '\n')
        .matchAll(/<xbw_msg\b[^>]*>[\s\S]*?<\/xbw_msg>/gi)]
        .map(m => m[0]);
      text = [...sceneMatches, ...outsideMsgs].join('\n\n');
    }
    text = text
      .replace(/<xbw_call\b[^>]*(?:\/>|>[\s\S]*?<\/xbw_call>)/gi, '')
      .replace(/<xbw_log\b[^>]*>[\s\S]*?<\/xbw_log>/gi, '')
      .replace(/<xbw_msg\b([^>]*)>([\s\S]*?)<\/xbw_msg>/gi, (_all, rawAttrs, body) => {
        const attrs = parseXmlAttrs(rawAttrs);
        const msgBody = decodeXmlEntities(body).trim();
        if (!msgBody || isPlaceholderMainlineMsg(attrs.from, attrs.to, attrs.time, msgBody)) return '';
        return `\n[终端短消息 ${attrs.from || '?'}→${attrs.to || '?'}: ${msgBody}]\n`;
      })
      .replace(/<img\b[^>]*>/gi, '')
      .replace(/<\/?(?:br|p|div|li|blockquote|h[1-6])\b[^>]*>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/\r\n?/g, '\n')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/[ \t]{2,}/g, ' ')
      .trim();
    if (!text || /^\[(?:开局设置已锁定|终端聊天记录卡片)\]$/.test(text)) return '';
    return text;
  }

  function trimNarrativeTailFirst(text, budget = 1300, headKeep = 200) {
    const clean = safeText(text).trim();
    if (!clean || clean.length <= budget) return clean;
    if (headKeep > 0 && budget > headKeep + 60) {
      const tailLen = Math.min(1050, Math.max(200, budget - headKeep - 9));
      return `${clean.slice(0, headKeep).trimEnd()}\n…（中略）…\n${clean.slice(-tailLen).trimStart()}`;
    }
    return `…${clean.slice(-Math.max(1, budget - 1)).trimStart()}`;
  }

  function getRecentStoryTranscript(maxCount = 4) {
    const ctx = liveContext();
    const chat = Array.isArray(ctx?.chat) ? ctx.chat : [];
    const collected = [];
    for (let i = chat.length - 1; i >= 0 && collected.length < maxCount; i -= 1) {
      const m = chat[i];
      if (!m || m.is_system) continue;
      const narrative = extractNarrativeFromStoryMessage(m.mes || '');
      if (!narrative) continue;
      collected.unshift({
        isUser: Boolean(m.is_user),
        speaker: m.is_user ? '玩家' : (m.name || '剧情'),
        text: narrative,
      });
    }
    let latestAssistantIdx = -1;
    for (let i = collected.length - 1; i >= 0; i -= 1) {
      if (!collected[i].isUser) {
        latestAssistantIdx = i;
        break;
      }
    }
    if (latestAssistantIdx < 0 && collected.length) latestAssistantIdx = collected.length - 1;
    return collected.map((entry, idx) => {
      const isLatestMain = idx === latestAssistantIdx;
      const sliced = isLatestMain
        ? trimNarrativeTailFirst(entry.text, 1300, 200)
        : trimNarrativeTailFirst(entry.text, 350, 0);
      return `${entry.speaker}: ${sliced}`;
    }).join('\n');
  }

  async function getActiveWorldbookDigest() {
    try {
      const entries = await consoleBridge()?.getActiveWorldbookEntries?.();
      if (!Array.isArray(entries) || !entries.length) return '';
      const interesting = entries.filter(e => {
        const name = safeText(e?.comment || e?.name || '');
        if (/^\[本体\]\[(?:变量|剧情)\]|^\[(?:mvu_update|mvu_plot|InitVar)\]|变量列表|变量修改日志/.test(name)) return false;
        return /\[(?:章节|地点|规则)\]|章节|地点|世界观|规则|事件/.test(name);
      }).slice(0, 5);
      return interesting.map(e => {
        const title = safeText(e.comment || e.name || '世界书');
        const body = safeText(e.content || '')
          .replace(/<\/?(?:章节|地点|规则|资源|连线|角色档案_详|角色档案_略)[^>]*>/g, '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 180);
        return `【${title}】${body}`;
      }).join('\n');
    } catch {
      return '';
    }
  }

  async function buildWorldAndStoryContext() {
    const stat = getLiveStatData();
    const workId = activeWorkId(stat);
    const chapter = activeChapter(stat);
    const workTitle = safeText(stat?.世界?.大版本 || workId.toUpperCase());
    const chapName = safeText(stat?.世界?.章节名 || `第${chapter}章`);
    const loc = safeText(stat?.世界?.地点?.显示名 || '未记录地点');
    const time = safeText(stat?.世界?.时间点 || '当前时间');
    const worldMode = safeText(stat?.世界?.模式 || '').trim();
    const playerName = getPlayerDisplayName(stat);
    const playerLoc = safeText(stat?.身份?.所在地点 || '').trim();
    const playerGoal = safeText(stat?.身份?.当前目标 || '').trim();
    const plotEvent = safeText(stat?.剧情状态?.当前事件 || '').trim();
    const plotNode = safeText(stat?.剧情状态?.当前节点 || '').trim();
    const roles = stat?.角色状态 && typeof stat.角色状态 === 'object' ? stat.角色状态 : {};
    const presentNames = [];
    const absentNames = [];
    Object.entries(roles).forEach(([id, rec]) => {
      if (!id || id === '__player__' || id.startsWith('$') || !rec || typeof rec !== 'object') return;
      if (/死亡|已故|阵亡|消亡|消逝/.test(safeText(rec.生死状态))) return;
      const disp = safeText(rec.显示名 || phoneState?.contacts?.[id]?.name || id).trim();
      if (!disp) return;
      if (rec.当前在场 === true) presentNames.push(disp);
      else absentNames.push(disp);
    });
    const transcript = getRecentStoryTranscript(clamp(apiSettings.maxContextMessages || 4, 2, 8));
    const wbDigest = await getActiveWorldbookDigest();
    return [
      `当前作品与进度：${workTitle}（作品ID: ${workId}）｜第 ${chapter} 章（${chapName}）${worldMode ? `｜模式：${worldMode}` : ''}｜地点：${loc}｜剧情时间：${time}`,
      `玩家状态：${playerName}${playerLoc ? `｜玩家所在地点：${playerLoc}` : ''}${playerGoal ? `｜玩家目标：${playerGoal}` : ''}${plotEvent ? `｜当前事件：${plotEvent}` : ''}${plotNode ? `｜当前剧情节点：${plotNode}` : ''}`,
      `当前同处现场（在场）角色：${presentNames.length ? presentNames.join('、') : '暂无记录'}｜当前不在场（异地）角色：${absentNames.length ? absentNames.join('、') : '暂无'}`,
      '防剧透红线：严禁提前泄露或暗示尚未到达的未来章节真相（如XB2前6章不泄尼娅食人种、XB3前5章不泄M换体、XBX前12章不泄艾尔玛异星真身、黄金国不提焰与五百年后人物）。',
      wbDigest ? `当前激活世界书参考：\n${wbDigest}` : '',
      transcript ? `近期主线正文摘录（最新楼层尾部为当前现场瞬间）：\n${transcript}` : '',
    ].filter(Boolean).join('\n');
  }

  function extractJsonBlock(rawText) {
    const text = safeText(rawText).trim();
    if (!text) return null;
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidate = fenced ? fenced[1].trim() : text;
    try {
      return JSON.parse(candidate);
    } catch {}
    const objMatch = candidate.match(/\{[\s\S]*\}/);
    if (objMatch) {
      try { return JSON.parse(objMatch[0]); } catch {}
    }
    const arrMatch = candidate.match(/\[[\s\S]*\]/);
    if (arrMatch) {
      try { return JSON.parse(arrMatch[0]); } catch {}
    }
    return null;
  }

  function safeParseOptionalJson(raw, label) {
    const text = safeText(raw).trim();
    if (!text) return undefined;
    try {
      return JSON.parse(text);
    } catch (err) {
      throw new Error(`预设高级字段「${label}」不是合法 JSON：${err?.message || err}`);
    }
  }

  function expandPromptMacros(template, vars = {}) {
    let out = safeText(template)
      .replace(/\{\{\/\/[\s\S]*?\}\}/g, '')
      .replace(/\{\{\s*trim\s*\}\}/gi, '')
      .replace(/\{\{(?:roll|random)::[^}]*\}\}/gi, '');
    const map = {
      user: safeText(vars.user || '玩家'),
      char: safeText(vars.char || '同伴'),
      char_profile: safeText(vars.char_profile || ''),
      world_context: safeText(vars.world_context || ''),
      sticker_hint: safeText(vars.sticker_hint || ''),
      format_rules: safeText(vars.format_rules || ''),
      chat_history: safeText(vars.chat_history || ''),
      task_prompt: safeText(vars.task_prompt || ''),
      style_prompt: safeText(vars.style_prompt ?? apiSettings.customStylePrompt ?? ''),
      thinking_protocol_hint: safeText(vars.thinking_protocol_hint || ''),
      work_title: safeText(vars.work_title || ''),
      game_time: safeText(vars.game_time || ''),
      lastusermessage: safeText(vars.last_user_message || vars.task_prompt || ''),
    };
    out = out.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (whole, key) => {
      const k = String(key).toLowerCase();
      return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : whole;
    });
    return out;
  }

  function buildHistoryTurnsArray(visibleLogs = []) {
    const turns = [];
    const playerName = getPlayerDisplayName();
    (Array.isArray(visibleLogs) ? visibleLogs : []).slice(-14).forEach(m => {
      if (!m || !safeText(m.text).trim()) return;
      const seq = m.seqId ? `[#${m.seqId}] ` : '';
      if (m.type === 'poke' || m.type === 'system') {
        turns.push({ role: 'user', content: `${seq}[系统]: ${m.text}` });
      } else if (m.sender === 'user') {
        turns.push({ role: 'user', content: `${seq}${playerName}: ${m.text}` });
      } else {
        turns.push({ role: 'assistant', content: `${seq}${m.senderName || m.sender}: ${m.text}` });
      }
    });
    return turns;
  }

  function compilePresetMessages(presetInput, vars = {}, visibleLogs = [], { isGroup = false } = {}) {
    const preset = normalizePhonePromptPreset(presetInput || getActivePromptPreset());
    const lastUserObj = [...(Array.isArray(visibleLogs) ? visibleLogs : [])].reverse().find(m => m && m.sender === 'user' && m.type !== 'poke');
    const effectiveVars = {
      ...vars,
      last_user_message: safeText(vars.last_user_message || lastUserObj?.text || vars.task_prompt || ''),
      thinking_protocol_hint: safeText(vars.thinking_protocol_hint || buildThinkingProtocolHint(preset.thinkingProtocol, vars.char, vars.user, { isGroup })),
    };
    const ordered = [];
    let prefill = '';
    const blocks = Array.isArray(preset.prompts) ? preset.prompts : [];
    blocks.forEach(blk => {
      if (!blk || blk.enabled === false) return;
      const rawContent = safeText(blk.content);
      if (preset.sendHistoryAsTurns && /\{\{\s*chat_history\s*\}\}/i.test(rawContent)) {
        const parts = rawContent.split(/\{\{\s*chat_history\s*\}\}/i);
        const before = expandPromptMacros(parts[0] || '', { ...effectiveVars, chat_history: '' }).trim();
        if (before) ordered.push({ role: blk.role, content: before });
        const turns = buildHistoryTurnsArray(visibleLogs);
        turns.forEach(t => ordered.push(t));
        const after = expandPromptMacros(parts.slice(1).join('\n'), { ...effectiveVars, chat_history: '' }).trim();
        if (after) ordered.push({ role: blk.role, content: after });
        return;
      }
      const expanded = expandPromptMacros(rawContent, effectiveVars).trim();
      if (!expanded) return;
      ordered.push({ role: blk.role, content: expanded });
    });
    if (!isGroup && preset.thinkingProtocol === 'prefill_sms' && (!ordered.length || ordered[ordered.length - 1].role !== 'assistant')) {
      ordered.push({ role: 'assistant', content: '<sms>' });
    }
    if (ordered.length && ordered[ordered.length - 1].role === 'assistant') {
      prefill = ordered[ordered.length - 1].content;
    }
    return { orderedPrompts: ordered, prefill, preset };
  }

  function stripThinkingAndMeta(rawResponse, { prefill = '', stripThinking = true } = {}) {
    let text = safeText(rawResponse);
    // 0. If our scoped SPreset tool-call unwrap bridge wrapped the tool output, prioritize ONLY the unwrapped tool payload
    //    and drop any untagged pre-tool planning/preamble text emitted before reply_output!
    const toolOutMatches = [...text.matchAll(/<xbw_tool_out>([\s\S]*?)<\/xbw_tool_out>/gi)];
    if (toolOutMatches.length) {
      const unwrappedParts = toolOutMatches.map(m => safeText(m[1]).trim()).filter(Boolean);
      if (unwrappedParts.length) text = unwrappedParts.join('\n');
    }
    // Strip our internal marker and any residual SPreset/ST control tokens
    text = text
      .replaceAll(PHONE_REQ_MARKER, '')
      .replaceAll(PHONE_NO_TOOLS_MARKER, '')
      .replace(/<xbw_tool_context_only\s*\/?>/gi, '')
      .replace(/<\|(?:sep|merge|no-trans|narrative-end)\|>/gi, '')
      .replace(/<<<\|catgodml\|[\s\S]*?>>>/gi, '')
      .replace(/<run_tool_replacement>/gi, '')
      .replace(/<secure_log\b[^>]*>[\s\S]*?<\/secure_log>/gi, '')
      .replace(/Responding budget exceeded\./gi, '');

    // Re-attach short XML prefill (e.g. "<sms>") ONLY when the model genuinely continued from prefill (contains closing tag & isn't a 3rd-person plan)
    const cleanPrefill = safeText(prefill).trim();
    if (cleanPrefill && text.trim()) {
      const startsWithPrefill = text.trimStart().startsWith(cleanPrefill);
      const hasThinkClose = /<\/(?:[a-zA-Z0-9_:-]*(?:think|thought|reasoning|analysis|cot|scratchpad|reflection|monologue)[a-zA-Z0-9_:-]*)>/i.test(text);
      const hasBodyDivider = /(?:^|\n)\s*(?:#{1,4}\s*正文|【正文】)\s*(?:\n|$)/i.test(text);
      const tagMatch = cleanPrefill.match(/^<([a-zA-Z0-9_]+)(?:\s[^>]*)?>$/);
      const hasClosingForPrefill = tagMatch ? new RegExp(`</${tagMatch[1]}>`, 'i').test(text) : false;
      if (!startsWithPrefill && !hasThinkClose && !hasBodyDivider && tagMatch && hasClosingForPrefill && !looksLikeThirdPersonPlan(text)) {
        text = `${cleanPrefill}${text}`;
      }
    }
    if (stripThinking !== false) {
      // 1. Paired thinking / CoT / analysis / reflection / meta tags
      text = text
        .replace(/<([a-zA-Z0-9_:-]*(?:think|thought|reasoning|analysis|cot|scratchpad|reflection|inner_monologue|antthinking)[a-zA-Z0-9_:-]*)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
        .replace(/<(update(?:variable)?|jsonpatch)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
        .replace(/<StatusPlaceHolderImpl\s*\/?>/gi, '');
      // 2. Orphan closing thinking tag (e.g., prefill started <think> / <thought> so output only contains closing tag)
      text = text.replace(/^[\s\S]*?<\/(?:[a-zA-Z0-9_:-]*(?:think|thought|reasoning|analysis|cot|scratchpad|reflection|inner_monologue|antthinking)[a-zA-Z0-9_:-]*)>/gi, '');
      // 3. Explicit "### 正文" / "【正文】" divider used by WuWa-style CoT templates
      const dividerMatches = [...text.matchAll(/(?:^|\n)\s*(?:#{1,4}\s*(?:正文|回复正文|最终回复)|【正文】)\s*(?:\n|$)/gi)];
      if (dividerMatches.length) {
        const lastDiv = dividerMatches[dividerMatches.length - 1];
        const afterDiv = text.slice((lastDiv.index || 0) + lastDiv[0].length).trim();
        if (afterDiv) text = afterDiv;
      }
      // 4. Unclosed trailing thinking tag (e.g., truncated inside thinking)
      text = text.replace(/<(?:[a-zA-Z0-9_:-]*(?:think|thought|reasoning|analysis|cot|scratchpad|reflection|inner_monologue|antthinking)[a-zA-Z0-9_:-]*)\b[^>]*>[\s\S]*$/gi, '');
    } else {
      text = text.replace(/<(update(?:variable)?|jsonpatch)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
    }
    return text.trim();
  }

  function looksLikeThirdPersonPlan(text, charName = '', playerName = '') {
    const s = safeText(text).trim();
    if (!s) return false;
    const cn = safeText(charName).trim();
    const pn = safeText(playerName).trim();
    // Explicit meta / analysis prefix immediately triggers
    if (/^(?:【(?:思考|问题\d+|构思|分析|思路|回复思路|场景|设定)】|思考[：:]|分析[：:]|思路[：:]|构思[：:]|性格[：:]|人设[：:]|单条字数\d|第[一二三123]条[：:])/.test(s)) {
      return true;
    }
    // Unmistakable instruction/persona-meta directives that no character writes in an SMS
    if (/以.{0,28}的(?:口吻|语气|方式|视角|身份)(?:打招呼|回复|发(?:短信|消息|信)|开口|说话|吐槽|询问|回应)/.test(s)) {
      return true;
    }
    if (/(?:^|[，,。；;\s])第[一二三四五六七八九十百\d]+章(?:刚开始|初期|开头|节点|剧情|阶段|刚碰面|刚认识)/.test(s) && /(?:地点在|口吻|发短信|发(?:终端|私)?消息|刚接触|打招呼|态度不爽|吐槽委托|略微傲娇|毒舌)/.test(s)) {
      return true;
    }
    if (/好感(?:与信任|度)?均为\s*0|对.{1,10}(?:零好感|保持警惕)/.test(s)) {
      return true;
    }
    // Strong narrator / pre-tool planning phrases that should never appear in a first-person SMS bubble
    const planPatterns = [
      /(?:性格|人设)[：:]?(?:嘴硬心软|傲娇|嘴硬|冷静|直爽|直率|温和|活泼|高冷|沉稳|带点|偏|略)/,
      /(?:第一反应|顺便(?:问问|问|提|吐槽|关心)|准备(?:回复|催促|吐槽|发)|打算(?:回复|发))/,
      /(?:语气|口吻|态度)(?:自然|熟稔|放松|轻松|克制|带着|带点|略带|偏|略|温和|俏皮|傲娇|关切|吐槽|毒舌|嫌弃|关心|直率|不爽)/,
      /结合(?:第.{1,3}章|当前|剧情|节点|好感|信任度|关系|处境|人设)/,
      /(?:第[一二三四五六七八九十\d]+章(?:刚开始|初期|开头|节点|剧情|刚碰面|刚认识)|地点在.{1,30}[，,。])/,
      /(?:叫他|让他|催他|提醒他|告诉他|问他|逗他|反问他|叫她|让她|催她|提醒她|问她)/,
      /(?:应(?:该|当)用|需要表现出|符合当前处境|保持对话开放|带点傲娇|傲娇关切|略微傲娇|嘴硬心软|爱吐槽、|微傲娇|吐槽委托)/,
      /(?:表面|嘴上|心里其实|回复时|面对.{1,20}的(?:称呼|消息|话)|刚来或刚接触|备注[：:])/,
      /(?:打招呼发(?:短信|消息)|发(?:终端|私)?消息[，,。]|发短信[，,。]?$|回复[：:])/,
    ];
    let score = 0;
    for (const re of planPatterns) {
      if (re.test(s)) score += 1;
    }
    if (cn && new RegExp(`(?:^|[，,。\\s])${cn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:此时|此刻|当前|刚|正|与|和|对|给|向|性格|表面|嘴上|心里|作为|直率|傲娇|的(?:第一反应|性格|语气|口吻))`).test(s)) {
      score += 2;
    }
    if (cn && pn && s.includes(cn) && s.includes(pn) && /(?:发(?:终端|私)?消息|发短信|发信|催促|提醒|询问|回应|反驳|调侃|安抚|打招呼|刚接触|叫他|让他|催他|问他)/.test(s)) {
      score += 2;
    }
    if (pn && new RegExp(`[^\\s/]{1,8}/${pn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}|${pn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/[^\\s/]{1,8}`).test(s)) {
      score += 2;
    }
    return score >= 2;
  }

  // ReDoS-free partial JSON string extractor for truncated streaming tool arguments
  function parsePartialJsonStringArgs(raw) {
    const out = {};
    const str = safeText(raw);
    let i = 0;
    const n = str.length;
    const readQuoted = () => {
      if (str[i] !== '"') return null;
      i += 1;
      let val = '';
      while (i < n) {
        const ch = str[i];
        if (ch === '\\') {
          i += 1;
          if (i >= n) break;
          const esc = str[i];
          if (esc === 'n') val += '\n';
          else if (esc === 'r') val += '\r';
          else if (esc === 't') val += '\t';
          else if (esc === '"' || esc === '\\' || esc === '/') val += esc;
          else if (esc === 'u' && i + 4 < n) {
            const hex = str.slice(i + 1, i + 5);
            if (/^[0-9a-fA-F]{4}$/.test(hex)) {
              val += String.fromCharCode(parseInt(hex, 16));
              i += 4;
            }
          } else val += esc;
          i += 1;
        } else if (ch === '"') {
          i += 1;
          break;
        } else {
          val += ch;
          i += 1;
        }
      }
      return val;
    };
    while (i < n) {
      if (str[i] !== '"') { i += 1; continue; }
      const key = readQuoted();
      if (!key) continue;
      while (i < n && /\s/.test(str[i])) i += 1;
      if (str[i] !== ':') continue;
      i += 1;
      while (i < n && /\s/.test(str[i])) i += 1;
      if (str[i] === '"') {
        const val = readQuoted();
        if (val !== null) out[key] = val;
      }
    }
    return out;
  }

  const PREFERRED_REPLY_TOOLS = new Set(['reply_output', 'mie_reply']);
  const IGNORED_TOOL_NAMES = new Set(['context']);

  function isUnwrappableReplyTool(name) {
    const clean = safeText(name).trim();
    return Boolean(clean && !IGNORED_TOOL_NAMES.has(clean));
  }

  function pickPreferredReplyTools(items) {
    const valid = (Array.isArray(items) ? items : []).filter(it => isUnwrappableReplyTool(it?.name));
    if (!valid.length) return [];
    const preferred = valid.filter(it => PREFERRED_REPLY_TOOLS.has(safeText(it.name).trim()));
    return preferred.length ? preferred : valid;
  }

  function extractTextFromToolArguments(rawArgs) {
    if (rawArgs === undefined || rawArgs === null) return '';
    if (typeof rawArgs === 'string') {
      const trimmed = rawArgs.trim();
      if (!trimmed) return '';
      try {
        const parsed = JSON.parse(trimmed);
        return extractTextFromToolArguments(parsed);
      } catch {
        const partial = parsePartialJsonStringArgs(trimmed);
        if (Object.keys(partial).length) return extractTextFromToolArguments(partial);
        return trimmed;
      }
    }
    if (Array.isArray(rawArgs)) {
      return rawArgs.map(extractTextFromToolArguments).filter(Boolean).join('\n');
    }
    if (typeof rawArgs === 'object') {
      const keys = Object.keys(rawArgs);
      // Ignore SPreset context-sync probe payload {"query":"sync"}
      if (keys.length === 1 && keys[0] === 'query' && safeText(rawArgs.query).trim() === 'sync') {
        return '';
      }
      const preferredKeys = ['content', 'reply', 'response', 'text', 'message', 'sms', 'body', 'output', 'messages'];
      for (const key of preferredKeys) {
        if (rawArgs[key] !== undefined && rawArgs[key] !== null) {
          const val = extractTextFromToolArguments(rawArgs[key]);
          if (val) return val;
        }
      }
      const metaThinkKeys = new Set(['think', 'thought', 'thinking', 'reasoning', 'analysis', 'plan', 'cot', 'scratchpad']);
      const fallbackStrs = Object.entries(rawArgs)
        .filter(([k, v]) => !metaThinkKeys.has(String(k).toLowerCase()) && typeof v === 'string' && v.trim())
        .map(([, v]) => v.trim());
      if (fallbackStrs.length) return fallbackStrs.join('\n');
    }
    return '';
  }

  function extractOpenAiResponseText(data, { unwrapToolCalls = true, stripThinking = true } = {}) {
    if (!data || typeof data !== 'object') return '';
    const choice = Array.isArray(data.choices) ? data.choices[0] : null;
    const msg = choice?.message || null;

    // 1. Prioritize preferred reply tool_calls (reply_output / mie_reply / non-context output tool) BEFORE message.content!
    //    This prevents untagged 2-sentence pre-tool planning in message.content from swallowing the real reply_output payload.
    if (unwrapToolCalls !== false) {
      // OpenAI tool_calls / function_call
      if (msg) {
        const rawCalls = [];
        if (Array.isArray(msg.tool_calls)) {
          msg.tool_calls.forEach(tc => rawCalls.push({
            name: tc?.function?.name || tc?.name || 'tool_call',
            rawArgs: tc?.function?.arguments ?? tc?.arguments,
          }));
        }
        if (!rawCalls.length && msg.function_call?.arguments) {
          rawCalls.push({ name: msg.function_call.name || 'function_call', rawArgs: msg.function_call.arguments });
        }
        const picked = pickPreferredReplyTools(rawCalls);
        const extractedParts = picked.map(c => extractTextFromToolArguments(c.rawArgs)).filter(Boolean);
        if (extractedParts.length) return extractedParts.join('\n').trim();
      }
      // Google Gemini native candidates[].content.parts[].functionCall
      const gemParts = Array.isArray(data.candidates?.[0]?.content?.parts) ? data.candidates[0].content.parts : null;
      if (gemParts) {
        const picked = pickPreferredReplyTools(
          gemParts.filter(p => p?.functionCall).map(p => ({ name: p.functionCall.name, rawArgs: p.functionCall.args }))
        );
        const extractedParts = picked.map(c => extractTextFromToolArguments(c.rawArgs)).filter(Boolean);
        if (extractedParts.length) return extractedParts.join('\n').trim();
      }
      // Anthropic Claude native content[].type === 'tool_use'
      if (Array.isArray(data.content)) {
        const picked = pickPreferredReplyTools(
          data.content.filter(b => b?.type === 'tool_use').map(b => ({ name: b.name, rawArgs: b.input }))
        );
        const extractedParts = picked.map(c => extractTextFromToolArguments(c.rawArgs)).filter(Boolean);
        if (extractedParts.length) return extractedParts.join('\n').trim();
      }
    }

    // 2. Fallback to standard message text content (OpenAI / Gemini / Claude)
    let contentText = '';
    if (msg) {
      if (typeof msg.content === 'string') {
        contentText = msg.content;
      } else if (Array.isArray(msg.content)) {
        contentText = msg.content
          .filter(part => part && part.type !== 'thinking' && part.type !== 'reasoning' && typeof (part.text ?? part.content) === 'string')
          .map(part => part.text ?? part.content)
          .join('');
      }
    } else if (typeof choice?.text === 'string') {
      contentText = choice.text;
    } else if (Array.isArray(data.candidates?.[0]?.content?.parts)) {
      contentText = data.candidates[0].content.parts
        .filter(p => typeof p?.text === 'string' && !p.thought)
        .map(p => p.text)
        .join('');
    } else if (Array.isArray(data.content)) {
      contentText = data.content
        .filter(part => part && part.type === 'text' && typeof part.text === 'string')
        .map(part => part.text)
        .join('');
    }
    const cleanedContent = stripThinking ? stripThinkingAndMeta(contentText, { stripThinking: true }) : safeText(contentText).trim();
    if (cleanedContent) return contentText.trim();
    return safeText(contentText).trim();
  }

  // =========================================================================
  // 9A. SCOPED XBW PHONE SPRESET TOOL-CALL UNWRAP BRIDGE (100% Phone-Only)
  // =========================================================================
  // When SillyTavern uses an SPreset single-tool preset (e.g. reply_output / mie_reply),
  // TavernHelper.generate / generateRaw ignores message.tool_calls and returns only the
  // short pre-tool preamble in message.content. This bridge ONLY intercepts
  // /api/backends/chat-completions/generate requests tagged with PHONE_REQ_MARKER,
  // unwrapping tool_calls into <xbw_tool_out>...</xbw_tool_out> while leaving main chat
  // and all other plugins 100% untouched.
  const GENERATE_BACKEND_PATH = '/api/backends/chat-completions/generate';
  let toolUnwrapInstanceToken = null;

  function hasUnclosedThinkTag(text) {
    const s = safeText(text);
    if (!s) return false;
    const opens = (s.match(/<think(?:ing)?\b[^>]*>/gi) || []).length;
    const closes = (s.match(/<\/think(?:ing)?>/gi) || []).length;
    return opens > closes;
  }

  function wrapUnwrappedToolText(prefixText, toolText) {
    const pre = safeText(prefixText).trim();
    const wrapped = `<xbw_tool_out>\n${toolText}\n</xbw_tool_out>`;
    if (!pre) return wrapped;
    if (hasUnclosedThinkTag(pre)) return `${pre}\n</think>\n${wrapped}`;
    return `${pre}\n${wrapped}`;
  }

  function rewritePhoneToolCallJsonPayload(data, debugInfo = {}) {
    if (!data || typeof data !== 'object') return null;

    // 1. OpenAI compatible: choices[0].message.tool_calls / function_call
    const choice = Array.isArray(data.choices) ? data.choices[0] : null;
    const msg = choice?.message;
    if (msg && ((Array.isArray(msg.tool_calls) && msg.tool_calls.length > 0) || msg.function_call?.arguments)) {
      const rawCalls = Array.isArray(msg.tool_calls) && msg.tool_calls.length
        ? msg.tool_calls.map(tc => ({ name: tc?.function?.name || tc?.name, rawArgs: tc?.function?.arguments ?? tc?.arguments }))
        : [{ name: msg.function_call.name || 'reply_output', rawArgs: msg.function_call.arguments }];
      const candidates = pickPreferredReplyTools(rawCalls);
      if (candidates.length > 0) {
        const text = candidates.map(c => extractTextFromToolArguments(c.rawArgs)).filter(Boolean).join('\n\n');
        if (text) {
          const next = JSON.parse(JSON.stringify(data));
          const existing = typeof next.choices[0].message.content === 'string'
            ? next.choices[0].message.content
            : (Array.isArray(next.choices[0].message.content)
              ? next.choices[0].message.content.map(p => (typeof p === 'string' ? p : safeText(p?.text))).join('')
              : '');
          next.choices[0].message.content = wrapUnwrappedToolText(existing, text);
          delete next.choices[0].message.tool_calls;
          delete next.choices[0].message.function_call;
          if (next.choices[0].finish_reason === 'tool_calls' || next.choices[0].finish_reason === 'function_call') {
            next.choices[0].finish_reason = 'stop';
          }
          debugInfo.unwrapped = true;
          debugInfo.protocol = 'openai-json';
          debugInfo.tools = candidates.map(c => c.name);
          return next;
        }
      } else if (rawCalls.length > 0) {
        // Model called ONLY an ignored sync tool (e.g. SPreset `context`) instead of `reply_output`!
        const next = JSON.parse(JSON.stringify(data));
        const existing = typeof next.choices[0].message.content === 'string' ? next.choices[0].message.content : '';
        next.choices[0].message.content = `${existing}\n<xbw_tool_context_only/>`;
        delete next.choices[0].message.tool_calls;
        delete next.choices[0].message.function_call;
        next.choices[0].finish_reason = 'stop';
        debugInfo.unwrapped = false;
        debugInfo.protocol = 'openai-json-context-only';
        debugInfo.tools = rawCalls.map(c => c.name);
        return next;
      }
    }

    // 2. Google Gemini native: candidates[0].content.parts[].functionCall
    const gemParts = data.candidates?.[0]?.content?.parts;
    if (Array.isArray(gemParts)) {
      const candidates = pickPreferredReplyTools(
        gemParts.filter(p => p?.functionCall).map(p => ({ name: p.functionCall.name, rawArgs: p.functionCall.args }))
      );
      if (candidates.length > 0) {
        const text = candidates.map(c => extractTextFromToolArguments(c.rawArgs)).filter(Boolean).join('\n\n');
        if (text) {
          const matchedNames = new Set(candidates.map(c => c.name));
          const next = JSON.parse(JSON.stringify(data));
          const kept = next.candidates[0].content.parts.filter(p => !matchedNames.has(p?.functionCall?.name));
          kept.push({ text: `<xbw_tool_out>\n${text}\n</xbw_tool_out>` });
          next.candidates[0].content.parts = kept;
          debugInfo.unwrapped = true;
          debugInfo.protocol = 'gemini-json';
          debugInfo.tools = candidates.map(c => c.name);
          return next;
        }
      }
    }

    // 3. Anthropic Claude native: content[].type === 'tool_use'
    if (Array.isArray(data.content)) {
      const candidates = pickPreferredReplyTools(
        data.content.filter(b => b?.type === 'tool_use').map(b => ({ name: b.name, rawArgs: b.input }))
      );
      if (candidates.length > 0) {
        const text = candidates.map(c => extractTextFromToolArguments(c.rawArgs)).filter(Boolean).join('\n\n');
        if (text) {
          const matchedNames = new Set(candidates.map(c => c.name));
          const next = JSON.parse(JSON.stringify(data));
          next.content = next.content.filter(b => !(b?.type === 'tool_use' && matchedNames.has(b.name)));
          next.content.push({ type: 'text', text: `<xbw_tool_out>\n${text}\n</xbw_tool_out>` });
          if (next.stop_reason === 'tool_use') next.stop_reason = 'end_turn';
          debugInfo.unwrapped = true;
          debugInfo.protocol = 'claude-json';
          debugInfo.tools = candidates.map(c => c.name);
          return next;
        }
      }
    }
    return null;
  }

  const THINK_ONLY_TOOL_PROP_RE = /^(?:think|thought|thinking|reasoning|analysis|plan|cot|scratchpad|story_think|npc_think|combat_think)$/i;

  function isPoisonedThinkOnlyTool(tool) {
    const fn = tool?.function || tool;
    const name = safeText(fn?.name).trim();
    if (!name || (!PREFERRED_REPLY_TOOLS.has(name) && !IGNORED_TOOL_NAMES.has(name))) return false;
    const props = fn?.parameters?.properties;
    if (!props || typeof props !== 'object') return false;
    const keys = Object.keys(props);
    if (!keys.length) return false;
    // Catch SPreset global ToolManager placeholder (e.g. mie_reply with ONLY `think` and ZERO output/content keys)
    return keys.every(k => THINK_ONLY_TOOL_PROP_RE.test(k));
  }

  function stripInternalPhoneMarkersFromMessages(messages) {
    if (!Array.isArray(messages)) return;
    messages.forEach(msg => {
      if (!msg) return;
      if (typeof msg.content === 'string') {
        msg.content = msg.content.replaceAll(`${PHONE_NO_TOOLS_MARKER}\n`, '').replaceAll(PHONE_NO_TOOLS_MARKER, '');
      } else if (Array.isArray(msg.content)) {
        msg.content.forEach(part => {
          if (part && typeof part.text === 'string') {
            part.text = part.text.replaceAll(`${PHONE_NO_TOOLS_MARKER}\n`, '').replaceAll(PHONE_NO_TOOLS_MARKER, '');
          }
        });
      }
    });
  }

  function sanitizePhoneGenerateRequestBody(rawBodyText) {
    if (typeof rawBodyText !== 'string' || !rawBodyText.trim().startsWith('{')) {
      return { body: rawBodyText, mutated: false, strippedTools: [] };
    }
    let parsed;
    try { parsed = JSON.parse(rawBodyText); } catch {
      return { body: rawBodyText, mutated: false, strippedTools: [] };
    }
    if (!parsed || typeof parsed !== 'object') {
      return { body: rawBodyText, mutated: false, strippedTools: [] };
    }
    const noToolsRequested = rawBodyText.includes(PHONE_NO_TOOLS_MARKER);
    const strippedTools = [];
    let mutated = false;

    if (noToolsRequested) {
      stripInternalPhoneMarkersFromMessages(parsed.messages);
      if (Array.isArray(parsed.tools) && parsed.tools.length) {
        parsed.tools.forEach(t => {
          const nm = safeText(t?.function?.name || t?.name).trim();
          if (nm) strippedTools.push(nm);
        });
      }
      if ('tools' in parsed) { delete parsed.tools; mutated = true; }
      if ('tool_choice' in parsed) { delete parsed.tool_choice; mutated = true; }
      if ('toolConfig' in parsed) { delete parsed.toolConfig; mutated = true; }
      if ('functions' in parsed) { delete parsed.functions; mutated = true; }
      if ('function_call' in parsed) { delete parsed.function_call; mutated = true; }
      if ('function_calling' in parsed) { parsed.function_calling = false; mutated = true; }
      if (parsed.show_thoughts === true) { parsed.show_thoughts = false; mutated = true; }
      mutated = true;
    } else if (Array.isArray(parsed.tools) && parsed.tools.length) {
      const kept = [];
      parsed.tools.forEach(t => {
        if (isPoisonedThinkOnlyTool(t)) {
          const nm = safeText(t?.function?.name || t?.name).trim();
          if (nm) strippedTools.push(`${nm}(think-only)`);
          mutated = true;
        } else {
          kept.push(t);
        }
      });
      if (mutated) {
        if (kept.length) {
          parsed.tools = kept;
        } else {
          delete parsed.tools;
          delete parsed.tool_choice;
          delete parsed.toolConfig;
          if ('function_calling' in parsed) parsed.function_calling = false;
        }
      }
    }

    if (!mutated) return { body: rawBodyText, mutated: false, strippedTools };
    return { body: JSON.stringify(parsed), mutated: true, strippedTools };
  }

  function installPhoneToolCallUnwrapBridge() {
    if (typeof HOST?.fetch !== 'function') return false;
    const HostResponse = HOST.Response || globalThis.Response;
    const HostHeaders = HOST.Headers || globalThis.Headers;
    const HostReadableStream = HOST.ReadableStream || globalThis.ReadableStream;
    const HostSet = HOST.Set || Set;
    if (!HostResponse || !HostHeaders) return false;

    const getReqUrl = input => {
      if (typeof input === 'string') return input;
      if (input && typeof input === 'object') return safeText(input.href || input.url);
      return '';
    };
    const PHONE_REQ_SIGNATURES = [
      PHONE_REQ_MARKER,
      '【以太终端独立短消息模式',
      '<RULE_XBW_Chat_Logic>',
      '【最终输出硬锁】',
      '【多气泡回复格式',
    ];
    const isTaggedPhoneGenerate = (input, init) => {
      if (!getReqUrl(input).includes(GENERATE_BACKEND_PATH)) return false;
      const body = init?.body;
      return typeof body === 'string' && PHONE_REQ_SIGNATURES.some(sig => body.includes(sig));
    };
    const cleanRespHeaders = (origHeaders, contentType) => {
      const headers = new HostHeaders(origHeaders);
      headers.delete('content-length');
      headers.delete('content-encoding');
      headers.delete('transfer-encoding');
      if (contentType) headers.set('content-type', contentType);
      return headers;
    };

    const rewriteSseResponse = (resp, debugInfo) => {
      if (!HostReadableStream || !resp.body || typeof resp.body.getReader !== 'function') return resp;
      const decoder = new TextDecoder();
      const encoder = new TextEncoder();
      const stream = new HostReadableStream({
        async start(controller) {
          const reader = resp.body.getReader();
          let lineBuf = '';
          let currentEvent = '';
          let emittedText = '';
          const lastMeta = { id: 'chatcmpl-xbw-unwrap', created: Math.floor(Date.now() / 1000), model: '' };
          const oaiTools = new Map();
          let oaiSeq = 0;
          let oaiEmitted = false;
          const claudeTools = new Map();
          let claudeSwapped = false;
          const emit = s => controller.enqueue(encoder.encode(s));

          const flushOai = () => {
            if (oaiEmitted || oaiTools.size === 0) return false;
            const ordered = [...oaiTools.values()].sort((a, b) => a.order - b.order);
            const candidates = pickPreferredReplyTools(ordered.map(v => ({ name: v.name, rawArgs: v.args })));
            if (!candidates.length) return false;
            const text = candidates.map(c => extractTextFromToolArguments(c.rawArgs)).filter(Boolean).join('\n\n');
            if (!text) return false;
            oaiEmitted = true;
            const outText = `${hasUnclosedThinkTag(emittedText) ? '\n</think>' : ''}\n<xbw_tool_out>\n${text}\n</xbw_tool_out>`;
            emittedText += outText;
            emit(`data: ${JSON.stringify({ id: lastMeta.id, object: 'chat.completion.chunk', created: lastMeta.created, model: lastMeta.model, choices: [{ index: 0, delta: { role: 'assistant', content: outText }, finish_reason: null }] })}\n\n`);
            emit(`data: ${JSON.stringify({ id: lastMeta.id, object: 'chat.completion.chunk', created: lastMeta.created, model: lastMeta.model, choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] })}\n\n`);
            debugInfo.unwrapped = true;
            debugInfo.protocol = 'openai-sse';
            debugInfo.tools = candidates.map(c => c.name);
            return true;
          };

          const handlePayload = (payload, eventName) => {
            if (!payload) return;
            if (payload === '[DONE]') {
              flushOai();
              emit('data: [DONE]\n\n');
              return;
            }
            let parsed;
            try { parsed = JSON.parse(payload); } catch {
              emit(`${eventName ? `event: ${eventName}\n` : ''}data: ${payload}\n\n`);
              return;
            }
            // Claude SSE
            const evType = parsed?.type || eventName;
            if (evType === 'content_block_start' || evType === 'content_block_delta' || evType === 'content_block_stop' || evType === 'message_delta') {
              const idx = parsed?.index ?? 0;
              if (evType === 'content_block_start' && parsed?.content_block?.type === 'tool_use' && isUnwrappableReplyTool(parsed.content_block.name)) {
                claudeTools.set(idx, { name: parsed.content_block.name, partial: '' });
                return;
              }
              if (evType === 'content_block_delta' && claudeTools.has(idx) && parsed?.delta?.type === 'input_json_delta') {
                claudeTools.get(idx).partial += safeText(parsed.delta.partial_json);
                return;
              }
              if (evType === 'content_block_stop' && claudeTools.has(idx)) {
                const entry = claudeTools.get(idx);
                claudeTools.delete(idx);
                const text = extractTextFromToolArguments(entry.partial);
                if (text) {
                  claudeSwapped = true;
                  const outText = `${hasUnclosedThinkTag(emittedText) ? '\n</think>' : ''}\n<xbw_tool_out>\n${text}\n</xbw_tool_out>`;
                  emittedText += outText;
                  emit(`event: content_block_start\ndata: ${JSON.stringify({ type: 'content_block_start', index: idx, content_block: { type: 'text', text: '' } })}\n\n`);
                  emit(`event: content_block_delta\ndata: ${JSON.stringify({ type: 'content_block_delta', index: idx, delta: { type: 'text_delta', text: outText } })}\n\n`);
                  emit(`event: content_block_stop\ndata: ${JSON.stringify({ type: 'content_block_stop', index: idx })}\n\n`);
                  debugInfo.unwrapped = true;
                  debugInfo.protocol = 'claude-sse';
                  debugInfo.tools = [...(debugInfo.tools || []), entry.name];
                }
                return;
              }
              if (evType === 'content_block_delta' && parsed?.delta?.type === 'text_delta' && typeof parsed.delta.text === 'string') {
                emittedText += parsed.delta.text;
              }
              if (evType === 'message_delta' && parsed?.delta?.stop_reason === 'tool_use' && claudeSwapped) {
                emit(`${eventName ? `event: ${eventName}\n` : ''}data: ${JSON.stringify({ ...parsed, delta: { ...parsed.delta, stop_reason: 'end_turn' } })}\n\n`);
                return;
              }
            }
            // Gemini SSE
            if (Array.isArray(parsed?.candidates)) {
              const parts = parsed.candidates[0]?.content?.parts;
              if (Array.isArray(parts)) {
                parts.forEach(p => { if (typeof p?.text === 'string' && !p.thought) emittedText += p.text; });
                const candidates = pickPreferredReplyTools(parts.filter(p => p?.functionCall).map(p => ({ name: p.functionCall.name, rawArgs: p.functionCall.args })));
                if (candidates.length) {
                  const text = candidates.map(c => extractTextFromToolArguments(c.rawArgs)).filter(Boolean).join('\n\n');
                  if (text) {
                    const outText = `${hasUnclosedThinkTag(emittedText) ? '\n</think>' : ''}\n<xbw_tool_out>\n${text}\n</xbw_tool_out>`;
                    emittedText += outText;
                    const matched = new Set(candidates.map(c => c.name));
                    const next = JSON.parse(JSON.stringify(parsed));
                    next.candidates[0].content.parts = next.candidates[0].content.parts.filter(p => !matched.has(p?.functionCall?.name));
                    next.candidates[0].content.parts.push({ text: outText });
                    emit(`data: ${JSON.stringify(next)}\n\n`);
                    debugInfo.unwrapped = true;
                    debugInfo.protocol = 'gemini-sse';
                    debugInfo.tools = candidates.map(c => c.name);
                    return;
                  }
                }
              }
              emit(`data: ${payload}\n\n`);
              return;
            }
            // OpenAI SSE
            if (Array.isArray(parsed?.choices) && parsed.choices.length) {
              if (parsed.id) lastMeta.id = parsed.id;
              if (parsed.created) lastMeta.created = parsed.created;
              if (parsed.model) lastMeta.model = parsed.model;
              const ch = parsed.choices[0];
              const delta = ch?.delta ?? ch?.message;
              if (typeof delta?.content === 'string') emittedText += delta.content;
              if (Array.isArray(delta?.tool_calls) && delta.tool_calls.length) {
                let touched = false;
                delta.tool_calls.forEach(tc => {
                  const key = typeof tc?.index === 'number' ? `idx:${tc.index}` : (tc?.id ? `id:${tc.id}` : 'idx:0');
                  if (!oaiTools.has(key)) oaiTools.set(key, { order: oaiSeq++, name: '', args: '' });
                  const slot = oaiTools.get(key);
                  if (tc?.function?.name) slot.name = tc.function.name;
                  if (typeof tc?.function?.arguments === 'string') slot.args += tc.function.arguments;
                  if (!slot.name || isUnwrappableReplyTool(slot.name)) touched = true;
                });
                if (touched) {
                  const cleanedDelta = { ...delta };
                  delete cleanedDelta.tool_calls;
                  const hasOther = Object.keys(cleanedDelta).some(k => cleanedDelta[k] !== null && cleanedDelta[k] !== undefined && cleanedDelta[k] !== '');
                  if (hasOther) emit(`data: ${JSON.stringify({ ...parsed, choices: [{ ...ch, delta: cleanedDelta, finish_reason: null }] })}\n\n`);
                  if (ch.finish_reason && flushOai() && parsed.usage) {
                    emit(`data: ${JSON.stringify({ ...parsed, choices: [] })}\n\n`);
                  }
                  return;
                }
              }
              if (ch?.finish_reason && oaiTools.size > 0 && !oaiEmitted && flushOai()) {
                if (parsed.usage) emit(`data: ${JSON.stringify({ ...parsed, choices: [] })}\n\n`);
                return;
              }
            }
            emit(`${eventName ? `event: ${eventName}\n` : ''}data: ${payload}\n\n`);
          };

          const processLine = rawLine => {
            const line = rawLine.replace(/\r$/, '');
            if (!line.trim()) { currentEvent = ''; return; }
            if (line.startsWith(':')) { emit(`${line}\n`); return; }
            if (line.startsWith('event:')) { currentEvent = line.slice(6).trim(); return; }
            if (line.startsWith('data:')) { handlePayload(line.slice(5).trim(), currentEvent); currentEvent = ''; return; }
            emit(`${line}\n`);
          };

          try {
            for (;;) {
              const { done, value } = await reader.read();
              if (done) break;
              lineBuf += decoder.decode(value, { stream: true });
              const lines = lineBuf.split('\n');
              lineBuf = lines.pop() ?? '';
              lines.forEach(processLine);
            }
            lineBuf += decoder.decode();
            if (lineBuf) processLine(lineBuf);
            flushOai();
            controller.close();
          } catch (err) {
            controller.error(err);
          }
        },
      });
      return new HostResponse(stream, {
        status: resp.status,
        statusText: resp.statusText,
        headers: cleanRespHeaders(resp.headers, 'text/event-stream; charset=utf-8'),
      });
    };

    const processFetch = async (origFetch, input, init, stateRef) => {
      const matched = isTaggedPhoneGenerate(input, init);
      let nextInit = init;
      let strippedTools = [];
      if (matched && init && typeof init.body === 'string') {
        const sanitized = sanitizePhoneGenerateRequestBody(init.body);
        if (sanitized.mutated) {
          nextInit = { ...init, body: sanitized.body };
          strippedTools = sanitized.strippedTools;
        }
      }
      const resp = await origFetch.call(HOST, input, nextInit);
      if (!matched || !resp?.ok) return resp;

      const debugInfo = {
        time: new Date().toISOString(),
        status: resp.status,
        contentType: resp.headers?.get?.('content-type') || '',
        unwrapped: false,
        protocol: 'passthrough',
        tools: [],
        strippedTools,
      };
      stateRef.lastDebug = debugInfo;

      const ct = debugInfo.contentType.toLowerCase();
      if (ct.includes('text/event-stream')) {
        return rewriteSseResponse(resp, debugInfo);
      }
      const rawText = await resp.clone().text();
      const trimmed = rawText.trimStart();
      if (trimmed.startsWith('data:') || trimmed.startsWith('event:')) {
        return rewriteSseResponse(
          new HostResponse(rawText, { status: resp.status, statusText: resp.statusText, headers: resp.headers }),
          debugInfo
        );
      }
      if (!trimmed.startsWith('{')) return resp;
      try {
        const rewritten = rewritePhoneToolCallJsonPayload(JSON.parse(rawText), debugInfo);
        if (!rewritten) return resp;
        return new HostResponse(JSON.stringify(rewritten), {
          status: resp.status,
          statusText: resp.statusText,
          headers: cleanRespHeaders(resp.headers, 'application/json; charset=utf-8'),
        });
      } catch {
        return resp;
      }
    };

    let state = HOST[TOOL_UNWRAP_STATE_KEY];
    if (!state || state.version !== 1 || !state.instances || typeof state.instances.add !== 'function') {
      const origFetch = HOST.fetch;
      const instances = new HostSet();
      state = { version: 1, origFetch, instances, wrappedFetch: null, lastDebug: null };
      const wrappedFetch = function xbwPhoneToolCallUnwrapFetch(input, init) {
        let handler = null;
        for (const inst of state.instances) handler = inst.process;
        if (typeof handler !== 'function') return state.origFetch.call(HOST, input, init);
        return handler(state.origFetch, input, init, state);
      };
      state.wrappedFetch = wrappedFetch;
      HOST[TOOL_UNWRAP_STATE_KEY] = state;
      HOST.fetch = wrappedFetch;
    }
    toolUnwrapInstanceToken = { process: processFetch };
    state.instances.add(toolUnwrapInstanceToken);
    return true;
  }

  function uninstallPhoneToolCallUnwrapBridge() {
    try {
      const state = HOST?.[TOOL_UNWRAP_STATE_KEY];
      if (!state || !state.instances || !toolUnwrapInstanceToken) return;
      state.instances.delete(toolUnwrapInstanceToken);
      toolUnwrapInstanceToken = null;
      if (state.instances.size === 0 && HOST.fetch === state.wrappedFetch) {
        HOST.fetch = state.origFetch;
        delete HOST[TOOL_UNWRAP_STATE_KEY];
      }
    } catch {}
  }

  function getLastToolUnwrapDebug() {
    const d = HOST?.[TOOL_UNWRAP_STATE_KEY]?.lastDebug;
    return d ? { ...d } : null;
  }

  async function callPhoneLlm({
    systemPrompt = '',
    userPrompt = '',
    orderedPrompts = null,
    preset = null,
    prefill = '',
    temperature = null,
    taskKind = 'chat',
    isGroup = false,
    forceMode = '',
  } = {}) {
    const th = helperHost();
    const genRaw = typeof generateRaw === 'function' ? generateRaw : th?.generateRaw;
    const genMain = typeof generate === 'function' ? generate : th?.generate;
    const mode = forceMode || apiSettings.mode || 'raw_main';
    const activePreset = normalizePhonePromptPreset(preset || getActivePromptPreset());
    const basePrompts = Array.isArray(orderedPrompts) && orderedPrompts.length
      ? orderedPrompts.map(m => ({ ...m }))
      : [
        ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
        ...(userPrompt ? [{ role: 'user', content: userPrompt }] : []),
      ];
    // Tag generateRaw calls (custom_api / raw_main / retry) with PHONE_NO_TOOLS_MARKER so our scoped fetch bridge strips leaked main-preset ToolManager placeholders like mie_reply({ think })
    const finalPromptsNoTools = basePrompts.map((m, idx) => (
      idx === 0
        ? { ...m, content: `${PHONE_REQ_MARKER}\n${PHONE_NO_TOOLS_MARKER}\n${safeText(m.content).replaceAll(PHONE_REQ_MARKER, '').replaceAll(PHONE_NO_TOOLS_MARKER, '').trimStart()}` }
        : m
    ));
    const finalPrompts = basePrompts.map((m, idx) => (
      idx === 0 && !safeText(m.content).includes(PHONE_REQ_MARKER)
        ? { ...m, content: `${PHONE_REQ_MARKER}\n${safeText(m.content)}` }
        : m
    ));
    const effectivePrefill = mode === 'preset_main' ? '' : safeText(prefill);
    const finalTemp = temperature !== null && Number.isFinite(Number(temperature))
      ? clamp(temperature, 0, 2)
      : activePreset.temperature;
    const debugRec = {
      ts: Date.now(),
      taskKind,
      mode,
      model: mode === 'custom_api' ? safeText(apiSettings.customModel) : (apiSettings.presetName || 'main'),
      presetName: activePreset.name,
      promptCount: finalPrompts.length,
      prefill: effectivePrefill,
      rawText: '',
      strippedText: '',
      toolUnwrap: null,
      error: '',
    };
    const recordDebug = (rawOut, errMsg = '') => {
      debugRec.rawText = safeText(rawOut).slice(0, 6000);
      debugRec.strippedText = rawOut
        ? stripThinkingAndMeta(rawOut, { prefill: effectivePrefill, stripThinking: activePreset.stripThinkingTags !== false }).slice(0, 4000)
        : '';
      debugRec.toolUnwrap = getLastToolUnwrapDebug();
      debugRec.error = safeText(errMsg).slice(0, 400);
      lastLlmDebug = debugRec;
    };

    phoneInternalGenDepth += 1;
    try {
      // Mode 1: Custom secondary API (OpenAI-compatible fetch when advanced tools/extra_body set; otherwise TH custom_api -> fetch fallback)
      if (mode === 'custom_api') {
        const apiUrl = sanitizeApiBaseUrl(apiSettings.customApiUrl);
        const model = safeText(apiSettings.customModel).trim();
        const apiKey = safeText(apiSettings.customApiKey).trim();
        if (!apiUrl || !model) {
          throw new Error('自定义副 API 未填完整（需要 API 地址与模型名），请先在「连接」页配置。');
        }
        const toolsParsed = safeParseOptionalJson(activePreset.toolsJson, 'tools JSON');
        const toolChoiceParsed = safeParseOptionalJson(activePreset.toolChoiceJson, 'tool_choice JSON');
        const extraBodyParsed = safeParseOptionalJson(activePreset.extraBodyJson, 'extra_body JSON');
        const hasAdvancedBody = toolsParsed !== undefined || toolChoiceParsed !== undefined || extraBodyParsed !== undefined;
        // Strip internal bridge marker for direct custom API calls
        const cleanCustomPrompts = basePrompts;

        if (!hasAdvancedBody && typeof genRaw === 'function') {
          try {
            const out = await genRaw({
              ordered_prompts: finalPromptsNoTools,
              should_stream: Boolean(activePreset.should_stream),
              custom_api: {
                source: apiSettings.customSource || 'openai',
                apiurl: apiUrl,
                key: apiKey,
                model,
                temperature: finalTemp,
                max_tokens: activePreset.max_tokens,
              },
            });
            if (typeof out === 'string' && out.trim()) {
              recordDebug(out.trim());
              return out.trim();
            }
          } catch (err) {
            console.warn('[XBW Phone] generateRaw custom_api failed, trying OpenAI fetch fallback', err);
          }
        }
        const endpoint = /\/chat\/completions$/i.test(apiUrl)
          ? apiUrl
          : (/\/v\d+(?:beta)?$/i.test(apiUrl) ? `${apiUrl}/chat/completions` : `${apiUrl}/v1/chat/completions`);
        const reqBody = {
          model,
          temperature: finalTemp,
          top_p: activePreset.top_p,
          max_tokens: activePreset.max_tokens,
          messages: cleanCustomPrompts,
          stream: false,
        };
        if (activePreset.frequency_penalty) reqBody.frequency_penalty = activePreset.frequency_penalty;
        if (activePreset.presence_penalty) reqBody.presence_penalty = activePreset.presence_penalty;
        if (toolsParsed !== undefined) reqBody.tools = toolsParsed;
        if (toolChoiceParsed !== undefined) reqBody.tool_choice = toolChoiceParsed;
        if (extraBodyParsed && typeof extraBodyParsed === 'object' && !Array.isArray(extraBodyParsed)) {
          Object.assign(reqBody, extraBodyParsed);
        }
        const controller = typeof AbortController === 'function' ? new AbortController() : null;
        const timer = controller ? HOST.setTimeout(() => controller.abort(), 45000) : null;
        try {
          const resp = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
              ...(apiSettings.customSource === 'claude' && apiKey ? { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' } : {}),
            },
            body: JSON.stringify(reqBody),
            ...(controller ? { signal: controller.signal } : {}),
          });
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
          const data = await resp.json();
          const content = extractOpenAiResponseText(data, {
            unwrapToolCalls: activePreset.unwrapToolCalls !== false,
            stripThinking: activePreset.stripThinkingTags !== false,
          });
          if (typeof content === 'string' && content.trim()) {
            recordDebug(content.trim());
            return content.trim();
          }
          throw new Error('自定义 API 返回空内容');
        } finally {
          if (timer) HOST.clearTimeout(timer);
        }
      }

      // Mode 2: Main API with SillyTavern Preset fusion (TavernHelper.generate + SPreset reply_output unwrap + tail lock)
      if (mode === 'preset_main' && typeof genMain === 'function') {
        const sysBundle = basePrompts.filter(m => m.role === 'system').map(m => m.content).join('\n\n');
        const rawUsrBundle = basePrompts.filter(m => m.role === 'user').map(m => m.content).join('\n\n') || userPrompt;
        const smsFormatTail = isGroup
          ? '【最终输出硬锁】暂停所有主线正文、[本体][变量]变量更新规则（<UpdateVariable>/<Analysis>/<JSONPatch>/<StatusPlaceHolderImpl/>）和 <xbw_msg> 规则！直接以群成员本人第一人称口语输出 1~3 条 <sms from="成员名">短消息</sms>（如走 reply_output 工具请把 <sms> 直接放进 content 参数，严禁输出第三人称前导概述）。'
          : '【最终输出硬锁】暂停所有主线正文、[本体][变量]变量更新规则（<UpdateVariable>/<Analysis>/<JSONPatch>/<StatusPlaceHolderImpl/>）和 <xbw_msg> 规则！直接以角色本人第一人称口语输出 1~3 条 <sms>短消息</sms>（如走 reply_output 工具请把 <sms> 直接放进 content 参数，严禁输出第三人称前导概述）。';
        // Pin marker + task + <sms> format lock at the very tail of user_input so BOTH SPreset setLastMessage AND our fetch bridge always match!
        const usrBundle = `${PHONE_REQ_MARKER}\n${rawUsrBundle}\n\n${smsFormatTail}`;
        const formatOverrideLock = [
          PHONE_REQ_MARKER,
          '【以太终端独立短消息模式 - 最高优先覆盖】',
          '本次为以太终端单轮聊天生成：主线正文描写、[本体][变量]变量更新规则（<UpdateVariable>/<Analysis>/<JSONPatch>/<StatusPlaceHolderImpl/>）与 [本体][剧情]小手机与抽卡同步（<xbw_msg>/<xbw_call>）在此轮全部暂停。',
          '若当前酒馆预设启用了工具输出（如 reply_output），请把完整 <sms> 短气泡正文直接写入工具参数 content 中，且不要在工具调用前输出第三人称计划概述。',
          sysBundle,
        ].filter(Boolean).join('\n\n');
        const cfg = {
          user_input: usrBundle,
          should_stream: Boolean(activePreset.should_stream),
          injects: [{ role: 'system', content: formatOverrideLock, position: 'in_chat', depth: 0, should_scan: false }],
        };
        if (apiSettings.presetName && apiSettings.presetName !== 'in_use') {
          cfg.preset_name = apiSettings.presetName;
        }
        const out = await genMain(cfg);
        if (typeof out === 'string' && out.trim()) {
          recordDebug(out.trim());
          return out.trim();
        }
      }

      // Mode 3 (Default & Reliable Fallback): Main API with deep ordered_prompts stack (TavernHelper.generateRaw)
      if (typeof genRaw === 'function') {
        const out = await genRaw({
          ordered_prompts: finalPromptsNoTools,
          should_stream: Boolean(activePreset.should_stream),
        });
        if (typeof out === 'string' && out.trim()) {
          recordDebug(out.trim());
          return out.trim();
        }
      }

      if (typeof genMain === 'function') {
        const joined = finalPrompts.map(m => m.content).join('\n\n');
        const out = await genMain({
          user_input: joined,
          should_stream: false,
        });
        if (typeof out === 'string' && out.trim()) {
          recordDebug(out.trim());
          return out.trim();
        }
      }

      throw new Error('当前环境未检测到 TavernHelper.generateRaw / generate 接口，请确认已启用酒馆助手，或在「连接」页配置自定义副 API。');
    } catch (err) {
      recordDebug('', err?.message || String(err));
      throw err;
    } finally {
      phoneInternalGenDepth = Math.max(0, phoneInternalGenDepth - 1);
    }
  }

  function stickerPromptHint() {
    const tags = getAllStickers().map(s => s.tag).slice(0, 32);
    return `可用表情包标签（合适时可直接穿插在句子里或用 <emoji>[sticker:标签名]</emoji> 单独发图，不要编造列表外标签）：${tags.join('、')}`;
  }

  function parseAiQuotePrefix(rawText, visibleLogs = []) {
    const text = safeText(rawText).trim();
    const m = text.match(/^\[引用[：:]\s*#?([^\]\s]+)(?:[^\]]*)\]\s*/);
    if (!m) return { text, replyTo: null };
    const idClean = m[1].trim().replace(/^#/, '');
    const stripped = text.slice(m[0].length).trim() || text;
    const target = (Array.isArray(visibleLogs) ? visibleLogs : []).find(item => {
      if (!item || item.type === 'poke' || item.type === 'system') return false;
      const itemSeq = item.seqId !== undefined ? String(item.seqId) : '';
      return (itemSeq && itemSeq === idClean) || String(item.id || '') === idClean;
    });
    if (!target) return { text: stripped, replyTo: null };
    return {
      text: stripped,
      replyTo: {
        seqId: target.seqId || 1,
        senderName: target.sender === 'user' ? getPlayerDisplayName() : (target.senderName || target.sender),
        text: formatMessagePreview(target).slice(0, 60),
      },
    };
  }

  function normalizeInlineTagText(raw) {
    let s = safeText(raw ?? '');
    s = s.replace(/<photo\b([^>]*)>([\s\S]*?)<\/photo>/gi, (_all, rawA, inner) => {
      const attrs = parseXmlAttrs(rawA);
      return formatXbwPhotoTag(decodeXmlEntities(inner).trim(), decodeXmlEntities(attrs.place || attrs.location || '').trim());
    });
    s = s.replace(/<location\b[^>]*>([\s\S]*?)<\/location>/gi, (_all, inner) => (
      formatXbwLocationTag(decodeXmlEntities(inner).trim())
    ));
    s = s.replace(/<\/?emoji>/gi, '');
    return decodeXmlEntities(s).trim();
  }

  function normalizeParsedSmsPayload(rawText, visibleLogs = [], fromName = '') {
    const q = parseAiQuotePrefix(rawText, visibleLogs);
    const cleanText = normalizeInlineTagText(q.text);
    const photo = parseXbwPhotoTag(cleanText);
    if (photo) {
      return {
        from: fromName,
        type: 'photo',
        text: formatXbwPhotoTag(photo.desc, photo.place),
        photo,
        replyTo: q.replyTo,
      };
    }
    const loc = parseXbwLocationTag(cleanText);
    if (loc) {
      return {
        from: fromName,
        type: 'location',
        text: formatXbwLocationTag(loc.place),
        location: loc,
        replyTo: q.replyTo,
      };
    }
    return {
      from: fromName,
      type: 'text',
      text: cleanText,
      replyTo: q.replyTo,
    };
  }

  function parseAiSmsItems(rawResponse, visibleLogs = [], { prefill = '', stripThinking = true } = {}) {
    let cleaned = stripThinkingAndMeta(rawResponse, { prefill, stripThinking });

    let elapsedMinutes = 0;
    const elMatches = [...cleaned.matchAll(/<elapsed>\s*(\d+)\s*<\/elapsed>/gi)];
    if (elMatches.length) {
      elapsedMinutes = clamp(parseInt(elMatches[elMatches.length - 1][1], 10) || 0, 0, 5);
    }
    cleaned = cleaned.replace(/<elapsed>[\s\S]*?<\/elapsed>/gi, '').trim();

    let storySummary = '';
    const sumMatch = cleaned.match(/<(?:storySummary|summary)>([\s\S]*?)<\/(?:storySummary|summary)>/i);
    if (sumMatch) {
      storySummary = sumMatch[1].replace(/\s+/g, ' ').trim().slice(0, 220);
      cleaned = cleaned.replace(/<(?:storySummary|summary)>[\s\S]*?<\/(?:storySummary|summary)>/gi, '').trim();
    }

    const hasPoke = /\{\{poke\}\}/i.test(cleaned);
    cleaned = cleaned.replace(/\{\{poke\}\}/gi, '').trim();

    const acceptTransfer = /\{\{accept_transfer\}\}/i.test(cleaned);
    const refundTransfer = /\{\{refund_transfer\}\}/i.test(cleaned);
    const holdTransfer = /\{\{(?:hold_transfer|pending_transfer)\}\}/i.test(cleaned) && !acceptTransfer && !refundTransfer;
    cleaned = cleaned.replace(/\{\{(?:accept_transfer|refund_transfer|hold_transfer|pending_transfer)\}\}/gi, '').trim();

    const unit = getPhoneCurrencyUnit();
    const items = [];
    const xmlTagRe = /<(sms|emoji|photo|location|xbw_msg|transfer)\b([^>]*)(?:\/>|>([\s\S]*?)<\/\1>)/gi;
    let m;
    while ((m = xmlTagRe.exec(cleaned)) !== null) {
      const tag = m[1].toLowerCase();
      const attrs = parseXmlAttrs(m[2]);
      const fromName = attrs.from || attrs.sender || '';
      const inner = decodeXmlEntities(m[3] || '').trim();
      if (tag === 'transfer') {
        const rawCurHint = safeText(attrs.currency || attrs.unit || attrs.type || `${attrs.amount || ''} ${inner}`);
        const curId = normalizePhoneCurrency(
          /(?:诺彭金币|以太结晶|起源碎片|信用点|nopon|ether|origin)/i.exec(rawCurHint)?.[0]
          || attrs.currency || attrs.unit || unit,
        );
        const rawAmt = safeText(attrs.amount || attrs.money || attrs.value || inner)
          .replace(/(?:信用点|诺彭金币|以太结晶|起源碎片)/g, '')
          .replace(/[,，\sG]+/gi, '');
        const amt = Math.round(Number(rawAmt) || 0);
        if (amt > 0) {
          const note = safeText(attrs.note || attrs.remark || attrs.memo || (attrs.amount ? inner : '')).trim().slice(0, 48);
          items.push({
            from: fromName,
            type: 'transfer',
            transferAmount: amt,
            transferCurrency: curId,
            transferNote: note,
            text: formatXbwTransferTag(amt, note, curId, 'pending'),
            replyTo: null,
          });
        }
        continue;
      }
      if (!inner) continue;
      if (tag === 'sms' || tag === 'xbw_msg') {
        const item = normalizeParsedSmsPayload(inner, visibleLogs, fromName);
        if (item.text) items.push(item);
      } else if (tag === 'emoji') {
        const emClean = inner.replace(/\[表情[：:]\s*([^\]]+)\]/g, '[sticker:$1]');
        const normalized = /^\[sticker:/i.test(emClean) ? emClean : `[sticker:${emClean.replace(/^\[|\]$/g, '').trim()}]`;
        items.push({ from: fromName, type: 'text', text: normalized, replyTo: null });
      } else if (tag === 'photo') {
        const desc = inner.replace(/\s+/g, ' ').trim();
        const place = safeText(attrs.place || attrs.loc || attrs.location || '').trim();
        items.push({ from: fromName, type: 'photo', text: formatXbwPhotoTag(desc, place), photo: { desc, place }, replyTo: null });
      } else if (tag === 'location') {
        const place = inner.replace(/\s+/g, ' ').trim();
        items.push({ from: fromName, type: 'location', text: formatXbwLocationTag(place), location: { place }, replyTo: null });
      }
    }

    if (!items.length) {
      const parsed = extractJsonBlock(cleaned);
      if (parsed && typeof parsed === 'object') {
        if (!storySummary && parsed.storySummary) {
          storySummary = safeText(parsed.storySummary).replace(/\s+/g, ' ').trim().slice(0, 220);
        }
        if (Array.isArray(parsed.messages)) {
          parsed.messages.slice(0, 4).forEach(entry => {
            const rawStr = typeof entry === 'string' ? entry : safeText(entry?.text || entry?.message || '');
            if (rawStr.trim()) items.push(normalizeParsedSmsPayload(rawStr, visibleLogs, ''));
          });
        } else if (Array.isArray(parsed.replies) || Array.isArray(parsed)) {
          const arr = Array.isArray(parsed.replies) ? parsed.replies : parsed;
          arr.slice(0, 4).forEach(entry => {
            const rawStr = safeText(entry?.text || entry?.message || '').trim();
            if (!rawStr) return;
            const norm = normalizeParsedSmsPayload(rawStr, visibleLogs, safeText(entry?.senderName || entry?.senderId || ''));
            if (entry?.senderId) norm.senderId = safeText(entry.senderId);
            items.push(norm);
          });
        } else {
          const single = safeText(parsed.reply || parsed.text || '').trim();
          if (single) items.push(normalizeParsedSmsPayload(single, visibleLogs, ''));
        }
      }
    }

    let usedPlainFallback = false;
    if (!items.length && cleaned) {
      const plain = cleaned.replace(/<[^>]+>/g, '').replace(/^["']|["']$/g, '').trim();
      if (plain) {
        usedPlainFallback = true;
        const lines = plain.split(/\n+/).map(l => l.trim()).filter(Boolean).slice(0, 4);
        lines.forEach(line => {
          items.push(normalizeParsedSmsPayload(line, visibleLogs, ''));
        });
      }
    }

    return { items: items.slice(0, 4), hasPoke, acceptTransfer, refundTransfer, holdTransfer, elapsedMinutes, storySummary, usedPlainFallback };
  }

  function extractMentionedMembers(text, members) {
    const clean = safeText(text);
    if (!clean || !Array.isArray(members) || !members.length) return [];
    const sorted = [...members].sort((a, b) => safeText(b.name).length - safeText(a.name).length);
    const out = [];
    for (const mem of sorted) {
      const name = safeText(mem.name).trim();
      if (!name) continue;
      if (clean.includes(`@${name}`) && !out.includes(mem)) out.push(mem);
    }
    return out;
  }

  function formatPromptHistoryLines(messages, limit = 12) {
    const arr = (Array.isArray(messages) ? messages : []).slice(-limit);
    const playerName = getPlayerDisplayName();
    return arr.map(m => {
      const seqTag = m.seqId ? `[#${m.seqId}] ` : '';
      if (m.type === 'poke' || m.type === 'system') return `${seqTag}[系统]: ${m.text}`;
      const who = m.sender === 'user' ? playerName : (m.senderName || m.sender);
      const q = m.replyTo?.text ? ` (回复 #${m.replyTo.seqId || 1} ${m.replyTo.senderName}「${m.replyTo.text.slice(0, 30)}」)` : '';
      return `${seqTag}${who}${q}: ${m.text}`;
    }).join('\n');
  }

  function summarizeCharacterStateForPhone(statRec, playerLoc = '') {
    if (!statRec || typeof statRec !== 'object') {
      return {
        hasStatRec: false,
        isPresent: false,
        charLoc: '',
        charGoal: '',
        immTags: [],
        relTags: [],
        innerThought: '',
        relStage: '',
        trustStage: '',
        desireStage: '',
      };
    }
    const isPresent = statRec.当前在场 === true;
    const charLoc = safeText(statRec.所在地点 || '').trim();
    const charGoal = safeText(statRec.当前目标 || '').trim();
    const immTags = statRec.即时状态 && typeof statRec.即时状态 === 'object'
      ? Object.entries(statRec.即时状态).filter(([, v]) => v === true).map(([k]) => safeText(k).trim()).filter(Boolean)
      : [];
    const relTags = statRec.当前关系标签 && typeof statRec.当前关系标签 === 'object'
      ? Object.entries(statRec.当前关系标签).filter(([, v]) => Boolean(v)).map(([k]) => safeText(k).trim()).filter(Boolean)
      : [];
    const innerThought = safeText(statRec.心里话 || '').trim();
    const relStage = safeText(statRec._关系阶段 || '').trim();
    const trustStage = safeText(statRec._信任阶段 || '').trim();
    const desireStage = safeText(statRec._情欲阶段 || '').trim();
    return {
      hasStatRec: true,
      isPresent,
      charLoc: charLoc || (isPresent ? playerLoc : ''),
      charGoal,
      immTags,
      relTags,
      innerThought,
      relStage,
      trustStage,
      desireStage,
    };
  }

  async function requestPrivateReply(roleId, { proactive = false, storyTriggerReason = '', batchHint = '' } = {}) {
    if (!phoneState) loadPhoneState();
    const cleanRoleId = canonicalizeRoleId(roleId);
    const stat = getLiveStatData();
    const playerName = getPlayerDisplayName(stat);
    const playerLoc = safeText(stat?.身份?.所在地点 || stat?.世界?.地点?.显示名 || '当前场景').trim() || '当前场景';
    const contact = phoneState.contacts[cleanRoleId] || addContactInternal(cleanRoleId);
    const prof = resolveCharacterProfile(cleanRoleId);
    const mf = getMultiFormDescriptor(cleanRoleId, stat);
    const activeForm = mf?.activeForm || null;
    const activeDisplayName = safeText(activeForm?.name || contact?.name || prof?.name || cleanRoleId).trim();
    if (contact && activeDisplayName && activeForm) contact.name = activeDisplayName;
    const chat = phoneState.chats[cleanRoleId] || (phoneState.chats[cleanRoleId] = { messages: [], unread: 0, lastActive: Date.now() });
    ensureThreadSeqIds(chat);
    const worldCtx = await buildWorldAndStoryContext();
    const statRec = stat?.角色状态?.[cleanRoleId];
    const stInfo = summarizeCharacterStateForPhone(statRec, playerLoc);
    const relLine = statRec
      ? `当前关系数值：好感度 ${statRec.好感度 ?? 0}${stInfo.relStage ? `（${stInfo.relStage}）` : ''}，信任度 ${statRec.信任度 ?? 0}${stInfo.trustStage ? `（${stInfo.trustStage}）` : ''}，情欲度 ${statRec.情欲度 ?? 0}${stInfo.desireStage ? `（${stInfo.desireStage}）` : ''}，当前在场：${stInfo.isPresent ? '在场（与玩家同处现场）' : '不在场（异地）'}，态度：${safeText(statRec.当前态度 || '按原作性格')}${stInfo.relTags.length ? `，关系标签：${stInfo.relTags.join('、')}` : ''}`
      : '尚未在 MVU 建档，按原作前期初识关系互动。';
    const stateAnchorLines = statRec
      ? [
        `角色实时状态：所在地点=${stInfo.charLoc || '未记录'}${stInfo.charGoal ? `｜当前目标=${stInfo.charGoal}` : ''}${stInfo.immTags.length ? `｜即时状态=${stInfo.immTags.join('、')}` : ''}`,
        `此刻心里话（角色当下真实心境）：${stInfo.innerThought || '暂无'}`,
      ]
      : [];
    const spatialRealityBlock = stInfo.isPresent
      ? [
        '【当前空间现实（最高优先级铁律）】',
        `你此刻正与「${playerName}」同处同一现场（地点：${stInfo.charLoc || playerLoc}）、近在咫尺（以「近期主线正文摘录」最新结尾与你的「此刻心里话」为准）。严禁装作异地、严禁问玩家在哪/怎么还不回来、严禁编造与眼前正文矛盾的独自等待或烤火等桥段！此刻在终端发消息仅限面对面时的悄悄吐槽、打趣、传小纸条或紧接刚刚发生的眼前互动。`,
      ].join('\n')
      : (stInfo.hasStatRec
        ? [
          '【当前空间现实（最高优先级铁律）】',
          `你此刻与「${playerName}」不在同一现场（你在：${stInfo.charLoc || '另一处'}，玩家在：${playerLoc}），属于真正的隔空通讯，看不到玩家现场未告诉你的动作与环境。`,
        ].join('\n')
        : '【当前空间现实】你尚未在当前近景现场建档，请结合「近期主线正文摘录」与原作前期定位自然隔空互动。');
    const visibleLogs = (chat.messages || []).slice(-12);
    const userTailMsgs = [];
    for (let i = visibleLogs.length - 1; i >= 0; i -= 1) {
      if (visibleLogs[i]?.sender === 'user' && visibleLogs[i]?.type !== 'poke') userTailMsgs.unshift(visibleLogs[i]);
      else break;
    }
    const recentMsgs = formatPromptHistoryLines(visibleLogs, 12);
    const currencyUnit = getPhoneCurrencyUnit(stat);
    const playerWallet = getLiveCharacterWallet('__player__', stat);
    const npcWallet = getLiveCharacterWallet(cleanRoleId, stat);
    const pendingOutgoingTx = [...(chat.messages || [])].reverse().find(
      m => m?.type === 'transfer' && m.transfer?.status === 'pending' && m.transfer?.fromId === '__player__',
    );
    const pendingIncomingTx = [...(chat.messages || [])].reverse().find(
      m => m?.type === 'transfer' && m.transfer?.status === 'pending' && m.transfer?.fromId !== '__player__',
    );
    const pendingTxNote = pendingOutgoingTx
      ? `【待确认转账】玩家向你转账 ${pendingOutgoingTx.transfer.amount} ${pendingOutgoingTx.transfer.unit || currencyUnit}${pendingOutgoingTx.transfer.note ? `（备注：${pendingOutgoingTx.transfer.note}）` : ''}。请先输出 1~2 条 <sms>...</sms> 口语回复：若确定收下可在末尾附 {{accept_transfer}}，若确定退还可在末尾附 {{refund_transfer}}；若想先追问用途或暂不立即表态，可不附标记或附 {{hold_transfer}}，让转账停留在「待确认」状态。`
      : (pendingIncomingTx
        ? `【己方已发出·待确认转账】你之前转给玩家的 ${pendingIncomingTx.transfer.amount} ${pendingIncomingTx.transfer.unit || currencyUnit}${pendingIncomingTx.transfer.note ? `（备注：${pendingIncomingTx.transfer.note}）` : ''} 正处于「待确认」状态。请自然回答玩家关心的用途或去向，不要强制要求对方立刻收下或退回。`
        : '');
    const walletLine = `当前资金状态：玩家资产 ${formatWalletBriefForPrompt(playerWallet)}，「${activeDisplayName}」资产 ${formatWalletBriefForPrompt(npcWallet)}。${pendingTxNote}`;

    const formNote = activeForm
      ? `当前激活形态：「${activeForm.name}${activeForm.title ? `（${activeForm.title}）` : ''}」${activeForm.power ? `｜战力 ${activeForm.power}` : ''}。形态性格：${activeForm.persona || prof?.persona || ''}。说话口吻：${activeForm.voice || prof?.voice || ''}（注意：与其他形态共享同一段记忆、好感与聊天记录，此刻请以「${activeForm.name}」的姿态与语气回复）。`
      : '';
    const charProfileBlock = [
      `当前扮演角色：「${activeDisplayName}」（${prof?.identity || contact.identity}）`,
      `角色性格与口吻：${activeForm?.persona || prof?.persona || contact.personaNote || '严格还原原作人设与口癖'}。${(activeForm?.voice || prof?.voice) ? `说话方式：${activeForm?.voice || prof?.voice}` : ''}`,
      formNote,
      relLine,
      ...stateAnchorLines,
      spatialRealityBlock,
      walletLine,
    ].filter(Boolean).join('\n');
    const formatRulesBlock = [
      '【多气泡回复格式（必须严格使用 XML 标签，每条气泡一行，直接输出角色口语短消息）】：',
      '- 文字气泡：<sms>短消息内容（可带 [引用:#编号] 前缀回复特定消息）</sms>',
      '- 纯表情包大图（低频点缀）：<emoji>[sticker:标签名]</emoji>',
      '- 氛围照片卡（仅语境自然需要展示眼前景色/食物/物件时使用，最多1张）：<photo place="可选地点">12~35字具体画面描述</photo>',
      '- 位置卡（仅询问在哪或约定碰头时使用）：<location>具体地点名称</location>',
      '- 转账卡（仅角色主动发钱/分红/还钱/赠予硬通货时使用）：<transfer currency="信用点|诺彭金币|以太结晶|起源碎片" amount="整数金额" note="简短备注"/>（省略 currency 时默认为信用点）；回应待收转账时先写 <sms>口语回应</sms>，决定结算时末尾可附 {{accept_transfer}} 或 {{refund_transfer}}，若先追问用途可附 {{hold_transfer}} 或保持待确认。',
      '- 如需反戳玩家可在结尾附 {{poke}}；如需推进1~3分钟附 <elapsed>2</elapsed>；若含影响主线的约定/情报附 <summary>1句话概括</summary>（纯闲聊则不写）。',
      '- 严禁直接把第三人称心理分析、章节地点总结或“以xx口吻打招呼发短信”等旁白构思输出为正文。',
    ].join('\n');
    const taskPrompt = proactive
      ? (stInfo.isPresent
        ? `你现在就是「${activeDisplayName}」本人，且此刻正就在「${playerName}」身旁面对面。请严格承接最新主线正文结尾的当下现场与你的心里话${storyTriggerReason ? `（${storyTriggerReason}）` : ''}，直接用第一人称口语给近在身旁的「${playerName}」发 1~2 条简短终端悄悄话或打趣（每条严格放进 <sms>...</sms>，严禁假装异地、严禁催对方回来或编造独自等待，严禁第三人称说明）。`
        : `你现在就是「${activeDisplayName}」本人，此刻与「${playerName}」不在同一现场。请结合刚发生的最新主线近况${storyTriggerReason ? `（${storyTriggerReason}）` : ''}，直接用第一人称口语给「${playerName}」发 1~2 条简短终端消息（每条严格放进 <sms>...</sms>，顺手提一件你手边正在发生的具体小事当话头；严禁写章节背景概括或“以xx口吻发短信”等第三人称说明）。`)
      : (stInfo.isPresent
        ? `你现在就是「${activeDisplayName}」本人，且此刻正与「${playerName}」同处同一现场（${stInfo.charLoc || playerLoc}）。请严格结合「近期主线正文摘录」最新结尾与你的「此刻心里话」${batchHint ? `（${batchHint}）` : ''}，以面对面近距离传小纸条/吐槽/接话口吻分 1~3 条短句回复 <sms>...</sms>（严禁装作异地或问对方在哪/怎么还不回来，禁止任何第三人称分析）。`
        : `你现在就是「${activeDisplayName}」本人，此刻与「${playerName}」身处异地隔空通讯。请结合最新近况直接用第一人称口语回复「${playerName}」${batchHint ? `（${batchHint}）` : ''}，分 1~3 条短句放进 <sms>...</sms> 气泡里（看不到现场未告知的事，禁止任何第三人称分析）。`);

    const activePreset = getActivePromptPreset();
    const compiled = compilePresetMessages(activePreset, {
      user: playerName,
      char: activeDisplayName,
      char_profile: charProfileBlock,
      world_context: worldCtx,
      sticker_hint: stickerPromptHint(),
      format_rules: formatRulesBlock,
      chat_history: `最近终端私聊记录：\n${recentMsgs || '（暂无历史）'}`,
      task_prompt: taskPrompt,
      style_prompt: apiSettings.customStylePrompt || '',
      work_title: safeText(stat?.世界?.大版本 || ''),
      game_time: safeText(stat?.世界?.时间点 || ''),
    }, visibleLogs, { isGroup: false });

    const effectivePrefill = apiSettings.mode === 'preset_main' ? '' : compiled.prefill;
    const raw = await callPhoneLlm({
      orderedPrompts: compiled.orderedPrompts,
      preset: compiled.preset,
      prefill: effectivePrefill,
      taskKind: 'dm',
      isGroup: false,
    });
    let parsed = parseAiSmsItems(raw, visibleLogs, {
      prefill: effectivePrefill,
      stripThinking: compiled.preset.stripThinkingTags !== false,
    });
    // Auto-retry once on: context-only tool trap, empty text when transfer settled, plain-fallback third-person plan, or all bubbles looking like meta-plan
    const plainJoined = parsed.items.map(it => it.text).join('\n');
    const hitContextOnlyTool = /<xbw_tool_context_only\s*\/?>/i.test(safeText(raw));
    const allLookLikePlan = parsed.items.length > 0 && parsed.items.every(it => it.type === 'text' && looksLikeThirdPersonPlan(it.text, contact.name, playerName));
    const suspectSelfNamedPlain = parsed.usedPlainFallback && Boolean(contact.name) && plainJoined.includes(contact.name) && plainJoined.length >= 34;
    const silentTransferSettle = Boolean(pendingOutgoingTx && (parsed.acceptTransfer || parsed.refundTransfer) && parsed.items.length === 0);
    const needsRetry = hitContextOnlyTool
      || silentTransferSettle
      || ((parsed.usedPlainFallback || !parsed.items.length) && (looksLikeThirdPersonPlan(plainJoined, contact.name, playerName) || suspectSelfNamedPlain))
      || allLookLikePlan;
    if (needsRetry) {
      try {
        const settleCue = silentTransferSettle
          ? `\n【说明】你刚刚已经决定${parsed.refundTransfer && !parsed.acceptTransfer ? '拒收退还' : '收下'}了「${playerName}」转来的 ${pendingOutgoingTx.transfer.amount} ${pendingOutgoingTx.transfer.unit || currencyUnit}，现在必须补发 1~2 条第一人称 <sms>...</sms> 口语回复说明你的反应！`
          : '';
        const retryPrompts = [
          {
            role: 'system',
            content: [
              `你现在就是《异度之刃》里的「${contact.name}」（${prof?.identity || contact.identity}），性格与口吻：${prof?.persona || contact.personaNote || '贴合原作性格'}。`,
              `绝对禁止写第三人称分析、章节地点概述、性格点评或“以xx口吻发短信”等规划文字！直接以「${contact.name}」本人第一人称口语给「${playerName}」发 1~3 条短消息（单条 6~18 字），每条严格用 <sms>...</sms> 包裹。若含影响主线的约定或情报，可在末尾附 <summary>1句话概括</summary>。`,
            ].join('\n'),
          },
          {
            role: 'user',
            content: `${spatialRealityBlock}\n${stateAnchorLines.join('\n')}\n当前情境：\n${trimNarrativeTailFirst(worldCtx, 2400, 400)}\n最近聊天：\n${recentMsgs || '（暂无历史）'}${batchHint ? `\n本轮触发：${batchHint}` : ''}${settleCue}\n请立刻作为「${contact.name}」本人开口发短消息（不要任何分析，直接输出 <sms>台词</sms>）：`,
          },
        ];
        const retryRaw = await callPhoneLlm({
          orderedPrompts: retryPrompts,
          preset: compiled.preset,
          prefill: '',
          taskKind: 'dm_retry',
          isGroup: false,
          forceMode: apiSettings.mode === 'preset_main' ? 'raw_main' : '',
        });
        const retryParsed = parseAiSmsItems(retryRaw, visibleLogs, {
          prefill: '',
          stripThinking: true,
        });
        if (retryParsed.items.length && !looksLikeThirdPersonPlan(retryParsed.items.map(it => it.text).join('\n'), contact.name, playerName)) {
          parsed = {
            ...retryParsed,
            acceptTransfer: retryParsed.acceptTransfer || parsed.acceptTransfer,
            refundTransfer: retryParsed.refundTransfer || parsed.refundTransfer,
          };
        }
      } catch {}
    }

    // Hard final anti-leak filter: never push third-person planning paragraphs into real chat bubbles!
    const hadAnyBeforeFilter = parsed.items.length > 0;
    parsed.items = parsed.items.filter(it => !(it.type === 'text' && looksLikeThirdPersonPlan(it.text, contact.name, playerName)));
    const blockedPlanLeak = hadAnyBeforeFilter && parsed.items.length === 0;

    const added = [];
    let msgTime = currentGameTimeLabel(stat);
    if (parsed.elapsedMinutes > 0) msgTime = advanceXbwGameTime(msgTime, parsed.elapsedMinutes);

    if (parsed.hasPoke) {
      const pokeMsg = appendThreadMessage(chat, {
        id: uid('poke'),
        sender: 'system',
        senderName: '系统',
        type: 'poke',
        text: `${contact.name} 戳了戳 ${playerName}`,
        gameTime: msgTime,
      }, stat);
      if (pokeMsg) added.push(pokeMsg);
    }

    let settledTxDecision = '';
    if (pendingOutgoingTx && !parsed.holdTransfer && (parsed.acceptTransfer || parsed.refundTransfer)) {
      settledTxDecision = parsed.refundTransfer && !parsed.acceptTransfer ? 'refund' : 'accept';
      await settleChatTransfer(`dm:${cleanRoleId}`, pendingOutgoingTx.id, settledTxDecision, { silentToast: true, triggerAiReply: false });
    }
    // Guarantee the character never stays completely silent after accepting/rejecting a transfer
    if (settledTxDecision && parsed.items.length === 0) {
      const fallbackTxLine = settledTxDecision === 'refund'
        ? '这笔钱我不能收，退回给你啦，你自己留着用吧。'
        : '收到啦，谢了，我会妥善用好的。';
      parsed.items.push({ from: contact.name, type: 'text', text: fallbackTxLine, replyTo: null });
    }

    if (blockedPlanLeak && !settledTxDecision) {
      showToast('模型本次只返回了第三人称构思文本，已拦截未写入气泡；可在「连接 → 查看最近一次原始返回」排查。', true);
    }

    parsed.items.forEach((item, idx) => {
      const txCur = normalizePhoneCurrency(item.transferCurrency || currencyUnit);
      const txPayload = item.type === 'transfer' && item.transferAmount > 0
        ? {
          id: uid('tx'),
          amount: item.transferAmount,
          currencyId: txCur,
          unit: txCur,
          note: item.transferNote || '',
          fromId: cleanRoleId,
          fromName: contact.name,
          toId: '__player__',
          toName: playerName,
          status: 'pending',
          settledAt: '',
        }
        : null;
      const msg = appendThreadMessage(chat, {
        id: uid('msg'),
        sender: cleanRoleId,
        senderName: contact.name,
        text: txPayload ? formatXbwTransferTag(txPayload.amount, txPayload.note, txPayload.unit, 'pending') : item.text,
        type: txPayload ? 'transfer' : (item.type || 'text'),
        photo: item.photo || null,
        location: item.location || null,
        transfer: txPayload,
        replyTo: item.replyTo || null,
        gameTime: idx > 0 ? advanceXbwGameTime(msgTime, idx) : msgTime,
      }, stat);
      if (msg) added.push(msg);
    });

    chat.messages = chat.messages.slice(-100);
    chat.lastActive = Date.now();
    if (!uiState.open || uiState.activeTab !== 'messages' || uiState.openChatKey !== `dm:${cleanRoleId}`) {
      chat.unread = Number(chat.unread || 0) + added.filter(m => m.type !== 'poke').length;
    }

    const explicitSummary = safeText(parsed.storySummary || '').trim();
    const hasTransferInTurn = Boolean(settledTxDecision) || added.some(m => m?.type === 'transfer');
    const summary = explicitSummary || (hasTransferInTurn ? '' : buildAutoTurnStorySummary({
      isGroup: false,
      peerName: contact.name,
      playerName,
      userTailMsgs,
      replyMsgs: added,
    }));
    if (apiSettings.autoSyncChatToStory !== false && summary) {
      queueTurnStorySummary({
        kindLabel: `私聊·${contact.name}`,
        summaryText: summary,
        addedMsgs: added,
      });
    }
    savePhoneState();
    updateFloatingBallUi();
    return { added, summary, poked: parsed.hasPoke };
  }

  async function requestGroupReplies(groupId, { promptHint = '', isDice = false, targetMemberIds = null } = {}) {
    if (!phoneState) loadPhoneState();
    const stat = getLiveStatData();
    const playerName = getPlayerDisplayName(stat);
    const group = phoneState.groups[groupId];
    if (!group) throw new Error('群聊不存在');
    ensureThreadSeqIds(group);
    const members = (group.memberIds || []).map(id => {
      const c = phoneState.contacts[id];
      const p = resolveCharacterProfile(id);
      return { id, name: c?.name || p?.name || id, persona: p?.persona || c?.personaNote || p?.identity || '' };
    });
    if (!members.length) throw new Error('群聊暂无成员');

    const visibleLogs = (group.messages || []).slice(-14);
    const lastUserTail = [];
    const userTailMsgObjs = [];
    for (let i = visibleLogs.length - 1; i >= 0; i -= 1) {
      if (visibleLogs[i]?.sender === 'user' && visibleLogs[i]?.type !== 'poke') {
        lastUserTail.unshift(visibleLogs[i].text);
        userTailMsgObjs.unshift(visibleLogs[i]);
      } else {
        break;
      }
    }
    const mentioned = extractMentionedMembers(lastUserTail.join('\n'), members);
    let priorityMembers = [];
    if (Array.isArray(targetMemberIds) && targetMemberIds.length) {
      priorityMembers = members.filter(m => targetMemberIds.includes(m.id));
    } else if (mentioned.length) {
      priorityMembers = mentioned;
    } else if (isDice) {
      const shuffled = [...members].sort(() => Math.random() - 0.5);
      priorityMembers = shuffled.slice(0, Math.min(2, shuffled.length));
    }

    const worldCtx = await buildWorldAndStoryContext();
    const recentMsgs = formatPromptHistoryLines(visibleLogs, 14);
    const currencyUnit = getPhoneCurrencyUnit(stat);
    const pendingGroupTx = [...(group.messages || [])].reverse().find(
      m => m?.type === 'transfer' && m.transfer?.status === 'pending' && m.transfer?.fromId === '__player__',
    );
    const playerLoc = safeText(stat?.身份?.所在地点 || stat?.世界?.地点?.显示名 || '当前场景').trim() || '当前场景';
    const memberDesc = members.map(m => {
      const mRec = stat?.角色状态?.[m.id];
      const mInfo = summarizeCharacterStateForPhone(mRec, playerLoc);
      const stateParts = [
        mInfo.hasStatRec ? (mInfo.isPresent ? '在场' : '不在场（异地）') : '未建档',
        mInfo.charLoc ? `地点:${mInfo.charLoc}` : '',
        mInfo.immTags.length ? `状态:${mInfo.immTags.join('、')}` : '',
        mRec?.好感度 !== undefined ? `好感:${mRec.好感度}` : '',
        mInfo.innerThought ? `心里话:${mInfo.innerThought.slice(0, 80)}` : '',
      ].filter(Boolean).join('｜');
      return `- ${m.name}（id: ${m.id}，${stateParts}，资产 ${formatWalletBriefForPrompt(getLiveCharacterWallet(m.id, stat))}）：${m.persona.slice(0, 80)}`;
    }).join('\n');
    const priorityHint = priorityMembers.length
      ? `\n请优先让以下成员开口接话：${priorityMembers.map(m => m.name).join('、')}。`
      : '';
    const txHint = pendingGroupTx
      ? `\n【待确认转账】玩家在群里向「${pendingGroupTx.transfer.toName}」转账 ${pendingGroupTx.transfer.amount} ${pendingGroupTx.transfer.unit || currencyUnit}${pendingGroupTx.transfer.note ? `（备注：${pendingGroupTx.transfer.note}）` : ''}。收款角色先发 1~2 条 <sms from="${pendingGroupTx.transfer.toName}">口语回应</sms>；决定当场收下附 {{accept_transfer}}，决定退还附 {{refund_transfer}}，若先追问用途可附 {{hold_transfer}} 或保持待确认状态。`
      : '';

    const groupProfileBlock = [
      `当前群聊：「${group.name}」`,
      `群成员名单：\n${memberDesc}`,
      '【空间现实铁律】：标明「在场」的成员此刻正与玩家同处当前主线现场（须承接最新正文结尾与心里话，严禁装作异地或催玩家回来）；标明「不在场（异地）」的成员则属于隔空群聊。',
      `规则：挑选 1~3 位最适合接话的群成员接力发言（可以互相吐槽或 @ 对方，每条简短口语化，禁止第三人称性格分析、AI八股和旁白，严禁替「${playerName}」发言，严禁输出变量补丁）。${priorityHint}${txHint}`,
    ].join('\n');
    const groupFormatBlock = [
      '【群聊多气泡回复格式（必须严格使用 XML 标签，每条一行并显式标注 from="成员名"）】：',
      '- <sms from="成员名">简短口语消息（可选 [引用:#编号] 前缀）</sms>',
      '- <emoji from="成员名">[sticker:标签名]</emoji> / <photo from="成员名" place="可选">画面描述</photo> / <location from="成员名">地名</location> / <transfer from="成员名" currency="信用点|诺彭金币|以太结晶|起源碎片" amount="整数" note="备注"/>',
      '- 回应玩家待收转账时，确定收下/退还可在末尾附 {{accept_transfer}} 或 {{refund_transfer}}，想先追问用途可附 {{hold_transfer}}；如有会影响主线行动或约定的群内共识，末尾附 <summary>1句话总结</summary>',
      '- 严禁输出第三人称旁白、性格分析或替玩家发言。',
    ].join('\n');
    const groupTaskPrompt = isDice
      ? `请由 ${priorityMembers.map(m => m.name).join('、')} 自然挑起或接续话题聊几句。`
      : (promptHint
        ? `请触发群成员围绕「${promptHint}」自然接话聊天。`
        : '请让群成员自然接话回复。');

    const activePreset = getActivePromptPreset();
    const compiled = compilePresetMessages(activePreset, {
      user: playerName,
      char: members.map(m => m.name).join(' / '),
      char_profile: groupProfileBlock,
      world_context: worldCtx,
      sticker_hint: stickerPromptHint(),
      format_rules: groupFormatBlock,
      chat_history: `群内最近记录：\n${recentMsgs || '（刚建群）'}`,
      task_prompt: groupTaskPrompt,
      style_prompt: apiSettings.customStylePrompt || '',
      work_title: safeText(stat?.世界?.大版本 || ''),
      game_time: safeText(stat?.世界?.时间点 || ''),
    }, visibleLogs, { isGroup: true });

    const raw = await callPhoneLlm({
      orderedPrompts: compiled.orderedPrompts,
      preset: compiled.preset,
      prefill: '',
      taskKind: 'group',
      isGroup: true,
    });
    let parsed = parseAiSmsItems(raw, visibleLogs, {
      prefill: '',
      stripThinking: compiled.preset.stripThinkingTags !== false,
    });
    const grpJoined = parsed.items.map(it => it.text).join('\n');
    const firstMemberName = members[0]?.name || '';
    const grpContextOnly = /<xbw_tool_context_only\s*\/?>/i.test(safeText(raw));
    const grpSilentTx = Boolean(pendingGroupTx && (parsed.acceptTransfer || parsed.refundTransfer) && parsed.items.length === 0);
    const grpLooksPlan = grpContextOnly
      || grpSilentTx
      || ((parsed.usedPlainFallback || !parsed.items.length) && looksLikeThirdPersonPlan(grpJoined, firstMemberName, playerName))
      || (parsed.items.length > 0 && parsed.items.every(it => it.type === 'text' && looksLikeThirdPersonPlan(it.text, it.from || firstMemberName, playerName)));
    if (grpLooksPlan) {
      try {
        const retryRaw = await callPhoneLlm({
          orderedPrompts: [
            {
              role: 'system',
              content: `你是《异度之刃》群聊「${group.name}」的成员（${memberDesc}）。严禁输出第三人称分析、计划或旁白！直接用各成员第一人称口语接话 2~3 条，每条必须写 <sms from="成员名">短句</sms>。如有会影响主线行动或约定的群内共识，末尾附 <summary>1句话总结</summary>。`,
            },
            {
              role: 'user',
              content: `当前情境：\n${trimNarrativeTailFirst(worldCtx, 1800, 350)}\n群内最近记录：\n${recentMsgs || '（刚建群）'}\n${groupTaskPrompt}\n立刻直接输出 <sms from="成员名">台词</sms>：`,
            },
          ],
          preset: compiled.preset,
          prefill: '',
          taskKind: 'group_retry',
          isGroup: true,
          forceMode: apiSettings.mode === 'preset_main' ? 'raw_main' : '',
        });
        const retryParsed = parseAiSmsItems(retryRaw, visibleLogs, { prefill: '', stripThinking: true });
        if (retryParsed.items.length && !looksLikeThirdPersonPlan(retryParsed.items.map(it => it.text).join('\n'), firstMemberName, playerName)) {
          parsed = {
            ...retryParsed,
            acceptTransfer: retryParsed.acceptTransfer || parsed.acceptTransfer,
            refundTransfer: retryParsed.refundTransfer || parsed.refundTransfer,
          };
        }
      } catch {}
    }
    parsed.items = parsed.items.filter(it => !(it.type === 'text' && looksLikeThirdPersonPlan(it.text, it.from || firstMemberName, playerName)));
    const added = [];
    let msgTime = currentGameTimeLabel(stat);
    if (parsed.elapsedMinutes > 0) msgTime = advanceXbwGameTime(msgTime, parsed.elapsedMinutes);

    let grpSettledDecision = '';
    if (pendingGroupTx && !parsed.holdTransfer && (parsed.acceptTransfer || parsed.refundTransfer)) {
      grpSettledDecision = parsed.refundTransfer && !parsed.acceptTransfer ? 'refund' : 'accept';
      await settleChatTransfer(`group:${groupId}`, pendingGroupTx.id, grpSettledDecision, { silentToast: true, triggerAiReply: false });
    }
    if (grpSettledDecision && parsed.items.length === 0) {
      const recName = pendingGroupTx?.transfer?.toName || firstMemberName;
      parsed.items.push({
        from: recName,
        type: 'text',
        text: grpSettledDecision === 'refund' ? '这笔钱我先退回给你啦，不用这么客气。' : '转账收到啦，谢啦！',
        replyTo: null,
      });
    }

    parsed.items.slice(0, 4).forEach((item, idx) => {
      const matched = members.find(m => (item.senderId && m.id === item.senderId) || (item.from && (m.id === item.from || m.name === item.from)))
        || priorityMembers[idx % Math.max(1, priorityMembers.length)]
        || members[idx % members.length];
      const txCur = normalizePhoneCurrency(item.transferCurrency || currencyUnit);
      const txPayload = item.type === 'transfer' && item.transferAmount > 0
        ? {
          id: uid('tx'),
          amount: item.transferAmount,
          currencyId: txCur,
          unit: txCur,
          note: item.transferNote || '',
          fromId: matched.id,
          fromName: matched.name,
          toId: '__player__',
          toName: playerName,
          status: 'pending',
          settledAt: '',
        }
        : null;
      const msg = appendThreadMessage(group, {
        id: uid('gmsg'),
        sender: matched.id,
        senderName: matched.name,
        text: txPayload ? formatXbwTransferTag(txPayload.amount, txPayload.note, txPayload.unit, 'pending') : item.text,
        type: txPayload ? 'transfer' : (item.type || 'text'),
        photo: item.photo || null,
        location: item.location || null,
        transfer: txPayload,
        replyTo: item.replyTo || null,
        gameTime: idx > 0 ? advanceXbwGameTime(msgTime, idx) : msgTime,
      }, stat);
      if (msg) added.push(msg);
    });

    if (parsed.hasPoke && added.length) {
      const lastSender = added[added.length - 1];
      const pokeMsg = appendThreadMessage(group, {
        id: uid('gpoke'),
        sender: 'system',
        senderName: '系统',
        type: 'poke',
        text: `${lastSender.senderName} 戳了戳 ${playerName}`,
        gameTime: msgTime,
      }, stat);
      if (pokeMsg) added.push(pokeMsg);
    }

    group.messages = group.messages.slice(-120);
    group.lastActive = Date.now();
    if (!uiState.open || uiState.activeTab !== 'messages' || uiState.openChatKey !== `group:${groupId}`) {
      group.unread = Number(group.unread || 0) + added.filter(m => m.type !== 'poke').length;
    }

    const explicitSummary = safeText(parsed.storySummary || '').trim();
    const hasTransferInTurn = Boolean(grpSettledDecision) || added.some(m => m?.type === 'transfer');
    const summary = explicitSummary || (hasTransferInTurn ? '' : buildAutoTurnStorySummary({
      isGroup: true,
      peerName: group.name,
      playerName,
      userTailMsgs: userTailMsgObjs,
      replyMsgs: added,
    }));
    if (apiSettings.autoSyncChatToStory !== false && summary) {
      queueTurnStorySummary({
        kindLabel: `群聊·${group.name}`,
        summaryText: summary,
        addedMsgs: added,
      });
    }
    savePhoneState();
    updateFloatingBallUi();
    return { added, summary };
  }

  async function triggerPoke(chatKey, targetRoleId, targetName, { requestReply = true } = {}) {
    const { isGroup, targetId, thread } = resolveThreadByChatKey(chatKey);
    if (!thread) return { ok: false, added: [] };
    const stat = getLiveStatData();
    const playerName = getPlayerDisplayName(stat);
    const cleanTarget = safeText(targetName || phoneState.contacts[targetRoleId]?.name || targetRoleId).trim();
    const pokeMsg = appendThreadMessage(thread, {
      id: uid('poke'),
      sender: 'system',
      senderName: '系统',
      type: 'poke',
      text: `${playerName} 戳了戳 ${cleanTarget}`,
      gameTime: currentGameTimeLabel(stat),
    }, stat);
    thread.lastActive = Date.now();
    uiState.pokeShaking = true;
    savePhoneState();
    HOST.setTimeout(() => { uiState.pokeShaking = false; }, 450);
    if (uiState.open) renderPhone();

    if (!requestReply || uiState.busyLabel) return { ok: true, added: pokeMsg ? [pokeMsg] : [] };
    const roleId = targetRoleId || (!isGroup ? targetId : '');
    if (!roleId) return { ok: true, added: pokeMsg ? [pokeMsg] : [] };

    const prof = resolveCharacterProfile(roleId);
    const visibleLogs = (thread.messages || []).slice(-10);
    const recentMsgs = formatPromptHistoryLines(visibleLogs, 10);
    uiState.busyLabel = `${cleanTarget} 被戳了一下…`;
    if (uiState.open) renderPhone();
    try {
      const systemPrompt = [
        `你现在扮演《异度之刃》角色「${cleanTarget}」（${prof?.identity || '同伴'}）。`,
        `性格与口吻：${prof?.persona || '贴合原作人设'}。`,
        `刚才「${playerName}」在以太终端聊天里双击头像“戳了戳”你。请用 1 句简短自然的口语回应（用 <sms>...</sms> 包裹；如果想反戳对方可附 {{poke}}；禁止旁白描写）。`,
      ].join('\n');
      const userPrompt = `近期聊天上下文：\n${recentMsgs}\n请作为「${cleanTarget}」回应这一下戳一戳。`;
      const raw = await callPhoneLlm({ systemPrompt, userPrompt });
      const parsed = parseAiSmsItems(raw, visibleLogs);
      const replyMsgs = [];
      const gTime = currentGameTimeLabel(stat);
      if (parsed.hasPoke) {
        const backPoke = appendThreadMessage(thread, {
          id: uid('poke'),
          sender: 'system',
          senderName: '系统',
          type: 'poke',
          text: `${cleanTarget} 戳了戳 ${playerName}`,
          gameTime: gTime,
        }, stat);
        if (backPoke) replyMsgs.push(backPoke);
        uiState.pokeShaking = true;
        HOST.setTimeout(() => { uiState.pokeShaking = false; }, 450);
      }
      if (parsed.items.length) {
        const item = parsed.items[0];
        const m = appendThreadMessage(thread, {
          id: uid(isGroup ? 'gmsg' : 'msg'),
          sender: roleId,
          senderName: cleanTarget,
          text: item.text,
          type: item.type || 'text',
          photo: item.photo || null,
          location: item.location || null,
          replyTo: item.replyTo || null,
          gameTime: gTime,
        }, stat);
        if (m) replyMsgs.push(m);
      }
      savePhoneState();
      return { ok: true, added: [pokeMsg, ...replyMsgs].filter(Boolean) };
    } catch {
      return { ok: true, added: pokeMsg ? [pokeMsg] : [] };
    } finally {
      uiState.busyLabel = '';
      if (uiState.open) renderPhone();
      updateFloatingBallUi();
    }
  }

  function eligibleForumCommenters(stat = null) {
    const s = stat || getLiveStatData();
    const candidates = new Map();
    Object.keys(phoneState?.contacts || {}).forEach(id => {
      if (!id || isSecondaryGuestFormId(id)) return;
      const cid = canonicalizeRoleId(id) || id;
      candidates.set(cid, true);
    });
    Object.keys(s?.角色状态 || {}).forEach(id => {
      if (!id || id.startsWith('$') || id === '__player__' || isSecondaryGuestFormId(id)) return;
      const cid = canonicalizeRoleId(id) || id;
      candidates.set(cid, true);
    });
    const out = [];
    for (const id of candidates.keys()) {
      const check = canCharacterUseForum(id, s);
      if (check.allowed) {
        const prof = resolveCharacterProfile(id);
        out.push({ id, name: prof?.name || id, handle: check.handle, style: check.style });
      }
    }
    return out;
  }

  async function generateForumPosts({ query = '', board = '全部', count = null, wishKeywords = '' } = {}) {
    if (!phoneState) loadPhoneState();
    const stat = getLiveStatData();
    const workId = activeWorkId(stat);
    const cfg = FORUM_WORK_CONFIG[workId] || FORUM_WORK_CONFIG.xb2;
    const postCount = clamp(Math.round(Number(count ?? uiState.forumPostCount ?? 3) || 3), 1, 6);
    const wishText = safeText(wishKeywords || uiState.forumWishKeywords || '').trim();
    const worldCtx = await buildWorldAndStoryContext();
    const commenters = eligibleForumCommenters(stat).slice(0, 8);
    const commenterHint = commenters.length
      ? `以下已结识角色按背景拥有本论坛评论权限（可在部分帖子下自然客串 1 条评论，用其马甲名并填 roleId；禁止未列出或受限角色发评）：\n${commenters.map(c => `- ${c.name}（roleId:${c.id}｜网名:${c.handle}｜风格:${c.style}）`).join('\n')}`
      : '当前尚无已结识的有论坛权限角色，评论由当地居民/冒险者/诺彭路人发表即可。';

    const wishPromptPart = wishText
      ? `\n玩家想看的话题 / 许愿关键词：「${wishText}」（请优先围绕这些想看的题材、传闻或日常展开帖子内容与讨论）。`
      : '';
    const systemPrompt = [
      `你是《异度之刃》世界观下的本地情报论坛「${cfg.title}」内容生成器。`,
      worldCtx,
      commenterHint,
      `请生成 ${postCount} 条真实鲜活、符合当前作品与章节的地区见闻/生活/委托/传闻帖子（板块从：${cfg.boards.filter(b => b !== '全部').join('、')} 中选；严禁剧透未到达章节；杜绝AI套话）。${wishPromptPart}`,
      '严格返回 JSON 对象：{"posts":[{"board":"板块","region":"地区名","author":"发帖路人名","title":"帖子标题","body":"帖子正文(60-140字)","likes":12,"comments":[{"author":"网名","roleId":"如为熟人填稳定ID否则留空","text":"简短评论"}]}]}',
    ].join('\n');

    const userPrompt = query
      ? `玩家正在论坛查询关于「${query}」的各地见闻${board !== '全部' ? `（限定板块：${board}）` : ''}${wishText ? `，并许愿想看「${wishText}」` : ''}，请生成 ${postCount} 条强相关的最新帖子与评论。`
      : `请刷新「${board === '全部' ? '全站综合' : board}」的最新 ${postCount} 条各地见闻帖（尽量呼应近期主线经历的地区与风声${wishText ? `，并紧扣许愿关键词「${wishText}」` : ''}）。`;

    const raw = await callPhoneLlm({ systemPrompt, userPrompt, temperature: 0.85, taskKind: 'forum' });
    const parsed = extractJsonBlock(raw);
    const rawPosts = Array.isArray(parsed?.posts) ? parsed.posts : [];
    if (!rawPosts.length) throw new Error('论坛模型返回格式未能解析出帖子，请重试。');

    const newPosts = rawPosts.slice(0, postCount).map(p => ({
      id: uid('post'),
      board: safeText(p.board || (board !== '全部' ? board : cfg.boards[1])).trim(),
      region: safeText(p.region || '当地').trim(),
      author: safeText(p.author || '匿名旅人').trim(),
      title: safeText(p.title || '各地见闻').trim(),
      body: safeText(p.body || '').trim(),
      time: nowLabel(),
      likes: clamp(Number(p.likes) || Math.floor(Math.random() * 25 + 3), 0, 999),
      comments: (Array.isArray(p.comments) ? p.comments : []).slice(0, 4).map(c => {
        const rid = safeText(c?.roleId || '').trim();
        const verified = rid && canCharacterUseForum(rid, stat).allowed ? rid : '';
        return {
          author: safeText(c?.author || '路人').trim(),
          roleId: verified,
          text: safeText(c?.text || '').trim(),
        };
      }).filter(c => c.text),
    })).filter(p => p.title && p.body);

    phoneState.forum.workId = workId;
    phoneState.forum.posts = [...newPosts, ...(phoneState.forum.posts || [])].slice(0, 36);
    savePhoneState();
    return newPosts;
  }

  async function requestForumPostComments(postId, { userReplyText = '' } = {}) {
    if (!phoneState) loadPhoneState();
    const post = (phoneState.forum.posts || []).find(p => p.id === postId);
    if (!post) throw new Error('未找到该帖子');
    const stat = getLiveStatData();
    const commenters = eligibleForumCommenters(stat);
    const worldCtx = await buildWorldAndStoryContext();

    const systemPrompt = [
      '请为下方论坛帖子生成 1~3 条跟帖评价。',
      worldCtx,
      commenters.length
        ? `以下角色按背景拥有论坛发评资格，请优先从中选 1~2 位最合适点评该话题的角色用对应网名发评（填上 roleId），再补 0~1 条路人评论：\n${commenters.slice(0, 8).map(c => `- ${c.name}（roleId:${c.id}｜网名:${c.handle}｜风格:${c.style}）`).join('\n')}`
        : '暂无已结识的有论坛权限角色，请由符合当地风土的居民或旅人发表 2 条评论。',
      '严格返回 JSON 对象：{"comments":[{"author":"网名","roleId":"熟人稳定ID或空字符串","text":"评论内容(15-60字)"}]}',
    ].join('\n');

    const existingComments = (post.comments || []).slice(-6).map(c => `${c.author}: ${c.text}`).join('\n');
    const userPrompt = `帖子标题：${post.title}\n地区：${post.region}\n正文：${post.body}\n已有评论：\n${existingComments || '（暂无）'}${userReplyText ? `\n玩家刚刚回复：${userReplyText}` : ''}`;
    const raw = await callPhoneLlm({ systemPrompt, userPrompt });
    const parsed = extractJsonBlock(raw);
    const list = Array.isArray(parsed?.comments) ? parsed.comments : [];
    const added = [];
    for (const c of list.slice(0, 3)) {
      const text = safeText(c?.text || '').trim();
      if (!text) continue;
      const rid = safeText(c?.roleId || '').trim();
      const verified = rid && canCharacterUseForum(rid, stat).allowed ? rid : '';
      const entry = { author: safeText(c?.author || '路人').trim(), roleId: verified, text };
      post.comments.push(entry);
      added.push(entry);
    }
    savePhoneState();
    return added;
  }

  // =========================================================================
  // 9B. 7-WORK NOPON / COLONY BOUNTIES + TAVERNHELPER PROMPT + MVU SETTLEMENT
  // =========================================================================
  const injectedBountyPromptIds = new Set();
  const inFlightBountySettlements = new Set();

  function getPhoneActiveContext() {
    const stat = getLiveStatData();
    let bridged = null;
    try {
      const fn = consoleBridge()?.getActiveContext;
      if (typeof fn === 'function') bridged = fn();
    } catch {}
    const rawWork = safeText(bridged?.workId || activeWorkId(stat)).trim().toLowerCase() || 'xb2';
    const workId = BOUNTY_WORK_CONFIG[rawWork] ? rawWork : (WORK_SHORT_LABELS[rawWork] ? rawWork : 'xb2');
    const workName = safeText(bridged?.workName || stat?.世界?.大版本 || WORK_SHORT_LABELS[workId] || workId.toUpperCase()).trim();
    const chapterId = bridged?.chapterId ?? stat?.世界?.章节 ?? activeChapter(stat);
    const chapterTitle = safeText(bridged?.chapterTitle || stat?.世界?.章节名 || `第${activeChapter(stat)}章`).trim();
    const location = safeText(
      bridged?.location
      || stat?.世界?.地点?.显示名
      || stat?.世界?.当前区域
      || stat?.世界?.当前地点
      || stat?.世界?.位置
      || '',
    ).trim();
    const timeText = safeText(bridged?.timeText || stat?.世界?.时间点 || currentGameTimeLabel(stat)).trim();
    const inSceneNames = Array.isArray(bridged?.inSceneNames)
      ? bridged.inSceneNames.filter(Boolean).map(n => safeText(n).trim()).filter(Boolean)
      : Object.values(stat?.角色状态 || {})
        .filter(r => r && typeof r === 'object' && r.当前在场 === true && r.显示名)
        .map(r => safeText(r.显示名).trim())
        .filter(Boolean);
    return { workId, workName, chapterId, chapterTitle, location, timeText, inSceneNames };
  }

  function ensureBountiesForActiveWork() {
    if (!phoneState) loadPhoneState();
    const ctx = getPhoneActiveContext();
    const bState = phoneState.bounties && typeof phoneState.bounties === 'object'
      ? phoneState.bounties
      : createEmptyBountyState(ctx.workId);
    phoneState.bounties = bState;
    if (!bState.settledLocks || typeof bState.settledLocks !== 'object') bState.settledLocks = {};
    if (!Array.isArray(bState.active)) bState.active = [];
    if (!Array.isArray(bState.completed)) bState.completed = [];
    const activeOrDoneIds = new Set([
      ...bState.active.map(b => b?.id),
      ...bState.completed.map(b => b?.id),
      ...Object.keys(bState.settledLocks || {}),
    ].filter(Boolean));
    if (bState.workId !== ctx.workId || !Array.isArray(bState.pool) || !bState.pool.length) {
      bState.workId = ctx.workId;
      bState.pool = cloneStarterBounties(ctx.workId).filter(b => !activeOrDoneIds.has(b.id));
      savePhoneState();
    }
    return { ctx, bState, cfg: BOUNTY_WORK_CONFIG[ctx.workId] || BOUNTY_WORK_CONFIG.xb2 };
  }

  function buildBountyPromptId(bountyId) {
    return `xbw_bounty_outline_${safeText(bountyId).replace(/[^a-zA-Z0-9_-]/g, '_')}`;
  }

  function computeBountyGachaBonus(bounty) {
    if (bounty?.rewardCrystal || bounty?.rewardShards !== undefined) {
      return {
        crystalItem: safeText(bounty.rewardCrystal || '普通核心水晶').trim(),
        crystalQty: Math.max(0, Math.trunc(Number(bounty.rewardCrystalQty ?? 1))),
        shards: Math.max(0, Math.trunc(Number(bounty.rewardShards ?? 2))),
      };
    }
    const rank = safeText(bounty?.rank || '');
    const gold = Math.max(0, Math.round(Number(bounty?.rewardGold) || 0));
    if (/^[Ss]/.test(rank) || gold >= 1300) {
      return { crystalItem: '史诗核心水晶', crystalQty: 1, shards: 6 };
    }
    if (/^[Aa]/.test(rank) || gold >= 1000) {
      return { crystalItem: '稀有核心水晶', crystalQty: 1, shards: 5 };
    }
    if (/^[Bb]/.test(rank) || gold >= 650) {
      return { crystalItem: '稀有核心水晶', crystalQty: 1, shards: 3 };
    }
    return { crystalItem: '普通核心水晶', crystalQty: 1, shards: 2 };
  }

  function buildBountyOutlinePrompt(bounty) {
    const unit = getPhoneCurrencyUnit();
    const stages = Array.isArray(bounty?.stages) && bounty.stages.length
      ? bounty.stages
      : ['阶段一：勘察委托现场与收集情报', '阶段二：处理核心目标或排除障碍', '阶段三：回传验收并交付委托'];
    const stageLines = stages.map((s, idx) => `  ${idx + 1}. ${safeText(s).trim()}`).join('\n');
    const itemSummary = (Array.isArray(bounty?.rewardItems) ? bounty.rewardItems : [])
      .filter(it => it?.name && Number(it.qty) > 0)
      .map(it => `${it.name}×${Math.trunc(Number(it.qty))}`)
      .join('、');
    const rewardSummary = [
      Number(bounty?.rewardGold) > 0 ? `${Math.round(Number(bounty.rewardGold))} ${unit}` : '',
      itemSummary,
    ].filter(Boolean).join(' + ') || '商会荣誉记功';
    const cleanTitle = safeText(bounty?.title).replace(/"/g, '').trim();
    return [
      `【当前生效的商会/殖民地委托大纲 · id="${bounty.id}"】`,
      `委托：${cleanTitle}（发布方：${bounty.issuer || '诺彭商会'}｜地点：${bounty.location || '当前区域'}｜级别：${bounty.rank || '委托'}）`,
      `简述：${safeText(bounty.summary || cleanTitle).trim()}`,
      '多阶段幕后大纲（请在后续正文中顺其自然推进，勿生硬跳过或强迫当楼完成）：',
      stageLines,
      `约定报酬（将由终端原子结算入账，正文及变量指令切勿重复发钱发物品）：${rewardSummary}`,
      `【完成信号】仅当上述所有阶段在剧情里真正完成并交付验收时，在当楼末尾输出隐藏控制标签：<xbw_bounty_done id="${bounty.id}" title="${cleanTitle}"/>；未彻底完成前禁止输出。`,
    ].join('\n');
  }

  function resolvePromptInjectionFns() {
    const th = helperHost();
    const injectFn = typeof injectPrompts === 'function' ? injectPrompts : th?.injectPrompts;
    const uninjectFn = typeof uninjectPrompts === 'function' ? uninjectPrompts : th?.uninjectPrompts;
    const extFn = typeof setExtensionPrompt === 'function' ? setExtensionPrompt : th?.setExtensionPrompt;
    return { injectFn, uninjectFn, extFn };
  }

  function uninjectBountyOutlinePrompt(bountyOrId) {
    const rawId = typeof bountyOrId === 'string' ? bountyOrId : bountyOrId?.id;
    const cleanRaw = safeText(rawId).trim();
    if (!cleanRaw) return false;
    const promptId = cleanRaw.startsWith('xbw_bounty_outline_') ? cleanRaw : buildBountyPromptId(cleanRaw);
    const { uninjectFn, extFn } = resolvePromptInjectionFns();
    try {
      if (typeof uninjectFn === 'function') {
        Promise.resolve(uninjectFn([promptId])).catch(() => {});
      } else if (typeof extFn === 'function') {
        extFn(promptId, '', 1, 1);
      }
    } catch {}
    injectedBountyPromptIds.delete(promptId);
    return true;
  }

  function injectBountyOutlinePrompt(bounty) {
    if (!bounty || !bounty.id) return false;
    const promptId = buildBountyPromptId(bounty.id);
    const content = buildBountyOutlinePrompt(bounty);
    const { injectFn, uninjectFn, extFn } = resolvePromptInjectionFns();
    try {
      if (typeof uninjectFn === 'function') {
        Promise.resolve(uninjectFn([promptId])).catch(() => {});
      }
      if (typeof injectFn === 'function') {
        Promise.resolve(injectFn([
          {
            id: promptId,
            position: 'in_chat',
            depth: 1,
            role: 'system',
            content,
            should_scan: false,
          },
        ], { once: false })).catch(() => {});
      } else if (typeof extFn === 'function') {
        extFn(promptId, content, 1, 1);
      }
    } catch {}
    injectedBountyPromptIds.add(promptId);
    bounty.promptId = promptId;
    return true;
  }

  function uninjectAllTrackedBountyPrompts() {
    const ids = [...injectedBountyPromptIds];
    if (!ids.length) return 0;
    const { uninjectFn, extFn } = resolvePromptInjectionFns();
    try {
      if (typeof uninjectFn === 'function') {
        Promise.resolve(uninjectFn(ids)).catch(() => {});
      } else if (typeof extFn === 'function') {
        ids.forEach(pid => extFn(pid, '', 1, 1));
      }
    } catch {}
    injectedBountyPromptIds.clear();
    return ids.length;
  }

  function syncActiveBountyPrompts() {
    if (!phoneState) loadPhoneState();
    const active = Array.isArray(phoneState?.bounties?.active) ? phoneState.bounties.active : [];
    const activePromptSet = new Set(active.filter(b => b?.id).map(b => buildBountyPromptId(b.id)));
    for (const stalePid of [...injectedBountyPromptIds]) {
      if (!activePromptSet.has(stalePid)) uninjectBountyOutlinePrompt(stalePid);
    }
    active.forEach(b => {
      if (b?.id && !phoneState?.bounties?.settledLocks?.[b.id]) {
        injectBountyOutlinePrompt(b);
      }
    });
  }

  async function refreshBountyPool({ useAi = false } = {}) {
    const { ctx, bState, cfg } = ensureBountiesForActiveWork();
    const activeOrDoneIds = new Set([
      ...bState.active.map(b => b?.id),
      ...bState.completed.map(b => b?.id),
      ...Object.keys(bState.settledLocks || {}),
    ].filter(Boolean));
    const customSaved = (bState.pool || []).filter(b => b?.isCustom && !activeOrDoneIds.has(b.id));

    if (useAi) {
      const worldCtx = await buildWorldAndStoryContext();
      const systemPrompt = [
        `你是《异度之刃》当前作品「${ctx.workName}」的委托公告板「${cfg.boardTitle}」生成器。`,
        worldCtx,
        `当前区域：${ctx.location || '当前推进地点'}；在场人物：${ctx.inSceneNames.join('、') || '暂无记录'}。`,
        '请生成 3 条非常贴合当前作品风格、不剧透未到达章节的商会/殖民地委托或悬赏任务（包含清晰 3 阶段大纲与合理报酬）。',
        '严格返回 JSON 对象：{"bounties":[{"title":"委托标题","issuer":"发布人/机构","location":"目标地点","rank":"C级·采集|B级·救援|A级·讨伐","summary":"委托描述(40-90字)","stages":["阶段一：...","阶段二：...","阶段三：..."],"rewardGold":500,"rewardItems":[{"name":"道具名","qty":1,"quality":"稀有","type":"道具","desc":"简短说明"}]}]}',
      ].join('\n');
      const userPrompt = `请为「${ctx.workName} · ${ctx.chapterTitle}」刷新 3 条最新委托。`;
      const raw = await callPhoneLlm({ systemPrompt, userPrompt, temperature: 0.8, taskKind: 'bounties' });
      const parsed = extractJsonBlock(raw);
      const list = Array.isArray(parsed?.bounties) ? parsed.bounties : [];
      if (!list.length) throw new Error('委托板返回格式未能解析，请重试。');
      const generated = list.slice(0, 4).map(item => ({
        id: uid(`bty_${ctx.workId}`),
        workId: ctx.workId,
        status: 'available',
        title: safeText(item.title || '紧急委托').trim().slice(0, 48),
        issuer: safeText(item.issuer || cfg.issuer).trim().slice(0, 36),
        location: safeText(item.location || ctx.location || '边境').trim().slice(0, 48),
        rank: safeText(item.rank || 'C级·委托').trim().slice(0, 24),
        summary: safeText(item.summary || '').trim().slice(0, 180),
        stages: (Array.isArray(item.stages) && item.stages.length ? item.stages : ['查明事态并前往现场', '完成核心交涉或讨伐', '回传凭证结算'])
          .slice(0, 4)
          .map(s => safeText(s).trim())
          .filter(Boolean),
        rewardGold: clamp(Math.round(Number(item.rewardGold) || 400), 50, 99999),
        rewardItems: (Array.isArray(item.rewardItems) ? item.rewardItems : []).slice(0, 2).map(ri => ({
          name: safeText(ri?.name).trim().slice(0, 32),
          qty: clamp(Math.round(Number(ri?.qty) || 1), 1, 20),
          quality: safeText(ri?.quality || '稀有').trim(),
          type: safeText(ri?.type || '道具').trim(),
          desc: safeText(ri?.desc || '商会验收发放的委托报酬物品。').trim(),
        })).filter(ri => ri.name),
      })).filter(b => b.title);
      bState.pool = [...customSaved, ...generated];
      bState.refreshSeed = Number(bState.refreshSeed || 0) + 1;
      savePhoneState();
      return bState.pool;
    }

    const baseList = cloneStarterBounties(ctx.workId).filter(b => !activeOrDoneIds.has(b.id));
    bState.refreshSeed = Number(bState.refreshSeed || 0) + 1;
    const rot = baseList.length ? (bState.refreshSeed % baseList.length) : 0;
    const rotated = rot > 0 ? [...baseList.slice(rot), ...baseList.slice(0, rot)] : baseList;
    bState.pool = [...customSaved, ...rotated];
    savePhoneState();
    return bState.pool;
  }

  function createCustomBounty({
    title = '',
    issuer = '',
    location = '',
    rank = '自由·自主悬赏',
    summary = '',
    rewardGold = 350,
    rewardItemName = '',
    rewardItemQty = 1,
    stages = null,
    autoAccept = false,
  } = {}) {
    const cleanTitle = safeText(title).trim();
    if (!cleanTitle) return { ok: false, error: '请填写委托或悬赏标题。' };
    const { ctx, bState } = ensureBountiesForActiveWork();
    const cleanItem = safeText(rewardItemName).trim();
    const cleanStages = Array.isArray(stages) && stages.length
      ? stages.map(s => safeText(s).trim()).filter(Boolean)
      : [
        `阶段一：前往「${safeText(location || ctx.location || '目标地点').trim()}」确认悬赏线索`,
        `阶段二：完成「${cleanTitle}」核心行动目标`,
        '阶段三：核验成果并回传终端结算报酬',
      ];
    const bounty = {
      id: uid('bty_custom'),
      workId: ctx.workId,
      status: 'available',
      isCustom: true,
      title: cleanTitle.slice(0, 60),
      issuer: safeText(issuer || '玩家自主悬赏').trim().slice(0, 36),
      location: safeText(location || ctx.location || '当前推进区域').trim().slice(0, 48),
      rank: safeText(rank || '自由·自主悬赏').trim().slice(0, 24),
      summary: safeText(summary || `自主发布的地区悬赏：${cleanTitle}`).trim().slice(0, 220),
      stages: cleanStages,
      rewardGold: clamp(Math.round(Number(rewardGold) || 0), 0, 999999),
      rewardItems: cleanItem
        ? [{
          name: cleanItem.slice(0, 36),
          qty: clamp(Math.round(Number(rewardItemQty) || 1), 1, 99),
          quality: '稀有',
          type: '道具',
          desc: `完成悬赏「${cleanTitle}」的约定报酬物资。`,
        }]
        : [],
      createdAt: ctx.timeText || currentGameTimeLabel(),
    };
    bState.pool.unshift(bounty);
    savePhoneState();
    if (autoAccept) {
      return acceptBounty(bounty.id);
    }
    return { ok: true, bounty };
  }

  function acceptBounty(bountyId) {
    const cleanId = safeText(bountyId).trim();
    if (!cleanId) return { ok: false, error: '无效的委托 ID' };
    const { ctx, bState } = ensureBountiesForActiveWork();
    if (bState.settledLocks?.[cleanId]) {
      return { ok: false, error: '该委托已完成并结算过，不能重复接取。', alreadySettled: true };
    }
    if ((bState.active || []).some(b => b?.id === cleanId)) {
      return { ok: false, error: '该委托已在承接列表进行中。' };
    }
    const idx = (bState.pool || []).findIndex(b => b?.id === cleanId);
    const sourceBounty = idx >= 0
      ? bState.pool.splice(idx, 1)[0]
      : cloneStarterBounties(ctx.workId).find(b => b.id === cleanId);
    if (!sourceBounty) {
      return { ok: false, error: '委托池中未找到该委托。' };
    }
    const activeEntry = {
      ...sourceBounty,
      status: 'active',
      acceptedAt: ctx.timeText || currentGameTimeLabel(),
      promptId: buildBountyPromptId(sourceBounty.id),
    };
    bState.active.unshift(activeEntry);
    injectBountyOutlinePrompt(activeEntry);
    savePhoneState();
    return { ok: true, bounty: activeEntry, promptId: activeEntry.promptId };
  }

  function abandonBounty(bountyId) {
    if (isStoryGenerating()) {
      return { ok: false, blocked: true, error: '主线生成期间已锁定放弃委托操作，请等待本轮生成结束。' };
    }
    const cleanId = safeText(bountyId).trim();
    const { bState } = ensureBountiesForActiveWork();
    const idx = (bState.active || []).findIndex(b => b?.id === cleanId);
    if (idx < 0) return { ok: false, error: '未找到进行中的该委托。' };
    const [removed] = bState.active.splice(idx, 1);
    uninjectBountyOutlinePrompt(cleanId);
    const restored = { ...removed, status: 'available' };
    delete restored.promptId;
    if (!(bState.pool || []).some(b => b?.id === cleanId)) {
      bState.pool.unshift(restored);
    }
    savePhoneState();
    return { ok: true, bounty: restored };
  }

  async function adjustPlayerGoldForBounty(gold, reason) {
    const amount = Math.round(Number(gold) || 0);
    if (amount <= 0) return { ok: true, skipped: true, delta: 0 };
    const bridge = consoleBridge();
    const stat = getLiveStatData();
    const unit = getPhoneCurrencyUnit(stat);
    const gTime = currentGameTimeLabel(stat);
    if (typeof bridge?.adjustPlayerCurrency === 'function') {
      const res = await bridge.adjustPlayerCurrency(amount, reason);
      if (!res || res.ok !== false) return { ok: true, method: 'adjustPlayerCurrency', result: res };
    }
    if (typeof bridge?.adjustCharacterCurrency === 'function') {
      const res = await bridge.adjustCharacterCurrency({
        roleId: '__player__',
        currencyId: unit,
        delta: amount,
        summary: reason,
        gameTime: gTime,
      });
      if (!res || res.ok !== false) return { ok: true, method: 'adjustCharacterCurrency', result: res };
    }
    if (typeof bridge?.adjustCharacterMoney === 'function') {
      const res = await bridge.adjustCharacterMoney({
        roleId: '__player__',
        delta: amount,
        summary: reason,
        gameTime: gTime,
      });
      if (!res || res.ok !== false) return { ok: true, method: 'adjustCharacterMoney', result: res };
    }
    if (typeof bridge?.commitMvuChanges === 'function') {
      await commitPhoneStatChanges(s => {
        if (!s.持有 || typeof s.持有 !== 'object') {
          s.持有 = { 金钱: 0, 硬通货: { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 10 }, 资产: {}, 装备: {}, 背包: {}, 素材: {}, _收支账本: [] };
        }
        const cur = Number.isFinite(Number(s.持有.金钱)) ? Number(s.持有.金钱) : (Number(s.持有.货币) || 0);
        s.持有.金钱 = Math.max(0, Math.round(cur + amount));
        if (s.持有.货币 !== undefined) s.持有.货币 = s.持有.金钱;
        return true;
      }, { source: 'phone-bounty-reward', refreshStatus: true }, bridge);
      return { ok: true, method: 'commitMvuChanges' };
    }
    return { ok: false, error: '未找到可用的 MVU 货币写入桥接' };
  }

  async function completeBounty(bountyIdOrTitle, { source = 'manual', floorIdx = null, swipeId = null, note = '' } = {}) {
    if (source === 'manual' && isStoryGenerating()) {
      return { ok: false, blocked: true, error: '主线生成期间已锁定手动结算委托操作，请等待本轮生成结束。' };
    }
    const cleanKey = safeText(bountyIdOrTitle).trim();
    if (!cleanKey) return { ok: false, error: '缺少委托标识' };
    const { bState } = ensureBountiesForActiveWork();

    const activeIdx = (bState.active || []).findIndex(b => (
      b && (b.id === cleanKey || safeText(b.title).trim().toLowerCase() === cleanKey.toLowerCase())
    ));
    const matchedId = activeIdx >= 0 ? bState.active[activeIdx].id : cleanKey;

    if (bState.settledLocks?.[matchedId]) {
      return {
        ok: false,
        duplicate: true,
        alreadySettled: true,
        receiptId: bState.settledLocks[matchedId].receiptId || '',
      };
    }
    if (inFlightBountySettlements.has(matchedId)) {
      return { ok: false, duplicate: true, inFlight: true };
    }
    if (activeIdx < 0) {
      return { ok: false, error: '未找到进行中的该委托，或该委托已结算完毕。' };
    }

    const bounty = bState.active[activeIdx];
    const receiptId = uid('btyrcpt');
    const settledAt = currentGameTimeLabel();
    const lockRecord = {
      bountyId: bounty.id,
      receiptId,
      floorIdx: typeof floorIdx === 'number' ? floorIdx : null,
      swipeId: swipeId ?? null,
      source,
      settledAt,
      ts: Date.now(),
    };

    // Synchronous idempotent lock BEFORE any async MVU adjustment
    inFlightBountySettlements.add(bounty.id);
    bState.settledLocks[bounty.id] = lockRecord;

    const grantedItems = [];
    const gachaBonus = computeBountyGachaBonus(bounty);
    try {
      const goldAmt = Math.max(0, Math.round(Number(bounty.rewardGold) || 0));
      if (goldAmt > 0) {
        const goldReason = `委托结算「${bounty.title}」(${receiptId})`;
        await adjustPlayerGoldForBounty(goldAmt, goldReason);
      }
      const rItems = Array.isArray(bounty.rewardItems) ? bounty.rewardItems : [];
      for (const item of rItems) {
        const iName = safeText(item?.name).trim();
        const iQty = Math.max(0, Math.trunc(Number(item?.qty) || 0));
        if (!iName || iQty <= 0) continue;
        await adjustPlayerInventoryInMvu(iName, iQty, {
          quality: item.quality || '稀有',
          type: item.type || '道具',
          desc: item.desc || `完成委托「${bounty.title}」的验收物资。`,
          tags: ['委托报酬', WORK_SHORT_LABELS[bounty.workId] || '委托'],
          source: `委托结算·${bounty.title}(${receiptId})`,
        });
        grantedItems.push({ name: iName, qty: iQty });
      }
      if (gachaBonus.crystalItem && gachaBonus.crystalQty > 0) {
        await adjustPlayerInventoryInMvu(gachaBonus.crystalItem, gachaBonus.crystalQty, {
          quality: gachaBonus.crystalItem.includes('史诗') ? '史诗' : (gachaBonus.crystalItem.includes('稀有') ? '稀有' : '优良'),
          type: '消耗品',
          slot: '随身',
          desc: `完成商会/殖民地委托「${bounty.title}」附赠的核心水晶。`,
          tags: ['委托报酬', '核心同调', '核心水晶'],
          source: `委托结算·${bounty.title}(${receiptId})`,
        });
        grantedItems.push({ name: gachaBonus.crystalItem, qty: gachaBonus.crystalQty });
      }
      if (gachaBonus.shards > 0) {
        adjustOriginShardsInMvu(gachaBonus.shards, `委托结算「${bounty.title}」(${receiptId}) +${gachaBonus.shards} 起源碎片`);
      }
    } catch (err) {
      delete bState.settledLocks[bounty.id];
      inFlightBountySettlements.delete(bounty.id);
      savePhoneState();
      return { ok: false, error: `委托结算写入失败：${err?.message || err}` };
    }

    const [removed] = bState.active.splice(activeIdx, 1);
    const completedEntry = {
      ...removed,
      status: 'completed',
      receiptId,
      settledAt,
      source,
      note: safeText(note).trim(),
      floorIdx: typeof floorIdx === 'number' ? floorIdx : null,
      gachaBonus,
    };
    bState.completed.unshift(completedEntry);
    bState.completed = bState.completed.slice(0, 60);
    uninjectBountyOutlinePrompt(bounty.id);
    inFlightBountySettlements.delete(bounty.id);
    savePhoneState();
    return {
      ok: true,
      bounty: completedEntry,
      receiptId,
      gold: Math.max(0, Math.round(Number(bounty.rewardGold) || 0)),
      items: grantedItems,
      gachaBonus,
      crystalBonus: gachaBonus,
    };
  }

  function stripNonNarrativeTagZones(rawText) {
    return safeText(rawText)
      .replace(/<think\b[^>]*>[\s\S]*?<\/think>/gi, '')
      .replace(/<thinking\b[^>]*>[\s\S]*?<\/thinking>/gi, '')
      .replace(/```[\s\S]*?```/g, '');
  }

  function parseBountyDoneTags(rawText) {
    const clean = stripNonNarrativeTagZones(rawText);
    if (!/<xbw_bounty_done\b/i.test(clean)) return [];
    const results = [];
    const re = /<xbw_bounty_done\b([^>]*)(?:\/>|>([\s\S]*?)<\/xbw_bounty_done>)/gi;
    let m;
    while ((m = re.exec(clean)) !== null) {
      const attrs = parseXmlAttrs(m[1]);
      const id = safeText(attrs.id || attrs.bounty_id || attrs.bountyId || '').trim();
      const title = safeText(attrs.title || attrs.name || '').trim();
      const note = decodeXmlEntities(attrs.note || attrs.summary || m[2] || '').replace(/\s+/g, ' ').trim();
      if (id || title) results.push({ id, title, note });
    }
    return results;
  }

  function reconcileMainlineBounties({ windowSize = 10 } = {}) {
    if (!phoneState) loadPhoneState();
    const { bState } = ensureBountiesForActiveWork();
    if (!Array.isArray(bState.active) || !bState.active.length) return { matchedCount: 0, promises: [] };
    const ctx = liveContext();
    const chat = Array.isArray(ctx?.chat) ? ctx.chat : [];
    const startIdx = Math.max(0, chat.length - windowSize);
    const promises = [];
    let matchedCount = 0;

    for (let floorIdx = startIdx; floorIdx < chat.length; floorIdx += 1) {
      const m = chat[floorIdx];
      if (!m || m.is_system || m.is_user) continue;
      const tags = parseBountyDoneTags(m.mes || '');
      if (!tags.length) continue;
      const swipeId = m.swipe_id ?? 0;
      for (const tag of tags) {
        const match = (bState.active || []).find(b => (
          b && ((tag.id && b.id === tag.id) || (tag.title && safeText(b.title).trim().toLowerCase() === tag.title.toLowerCase()))
        ));
        if (!match || bState.settledLocks?.[match.id] || inFlightBountySettlements.has(match.id)) continue;
        matchedCount += 1;
        const p = completeBounty(match.id, { source: 'tag', floorIdx, swipeId, note: tag.note })
          .then(res => {
            if (res?.ok) {
              const bTxt = (isGachaEnabled() && res.crystalBonus)
                ? `（附赠 ${res.crystalBonus.crystalItem}×${res.crystalBonus.crystalQty} + 起源碎片×${res.crystalBonus.shards}）`
                : '';
              showToast(`委托已完成并自动验收：「${match.title}」报酬已入账${bTxt}！`);
              if (uiState.open) renderPhone();
            }
            return res;
          })
          .catch(() => null);
        promises.push(p);
      }
    }
    return { matchedCount, promises };
  }

  // =========================================================================
  // 9C. MAINLINE <xbw_forum_seed> & COMPANION MOMENTS (朋友圈)
  // =========================================================================
  function parseForumSeedTags(rawText) {
    const clean = stripNonNarrativeTagZones(rawText);
    if (!/<xbw_forum_seed\b/i.test(clean)) return [];
    const seeds = [];
    const re = /<xbw_forum_seed\b([^>]*)(?:\/>|>([\s\S]*?)<\/xbw_forum_seed>)/gi;
    let m;
    while ((m = re.exec(clean)) !== null) {
      const attrs = parseXmlAttrs(m[1]);
      const topic = decodeXmlEntities(attrs.topic || attrs.title || '').trim();
      const board = decodeXmlEntities(attrs.board || '').trim();
      const region = decodeXmlEntities(attrs.region || attrs.location || '').trim();
      const author = decodeXmlEntities(attrs.author || '').trim();
      const body = decodeXmlEntities(m[2] || attrs.summary || '').replace(/\s+/g, ' ').trim();
      if (topic || body) {
        seeds.push({
          id: safeText(attrs.id || '').trim(),
          title: topic || '主线大事件热议',
          board,
          region,
          author,
          body: body || topic,
        });
      }
    }
    return seeds;
  }

  function reconcileMainlineForumSeeds({ windowSize = 10 } = {}) {
    if (!phoneState) loadPhoneState();
    const stat = getLiveStatData();
    const { workId, location } = getPhoneActiveContext();
    const cfg = FORUM_WORK_CONFIG[workId] || FORUM_WORK_CONFIG.xb2;
    if (!phoneState.forum || phoneState.forum.workId !== workId) {
      phoneState.forum = {
        workId,
        posts: (cfg.starterPosts || []).map(p => ({ ...p, comments: [...(p.comments || [])] })),
        seenSeedHashes: Array.isArray(phoneState.forum?.seenSeedHashes) ? phoneState.forum.seenSeedHashes : [],
      };
    }
    if (!Array.isArray(phoneState.forum.seenSeedHashes)) phoneState.forum.seenSeedHashes = [];
    const seen = new Set(phoneState.forum.seenSeedHashes);

    const ctx = liveContext();
    const chat = Array.isArray(ctx?.chat) ? ctx.chat : [];
    const startIdx = Math.max(0, chat.length - windowSize);
    const added = [];

    for (let floorIdx = startIdx; floorIdx < chat.length; floorIdx += 1) {
      const m = chat[floorIdx];
      if (!m || m.is_system || m.is_user) continue;
      const seeds = parseForumSeedTags(m.mes || '');
      if (!seeds.length) continue;
      seeds.forEach(seed => {
        const contentHash = stableMainHash(`fseed|${workId}|${seed.title}|${seed.body.slice(0, 120)}`);
        const floorHash = stableMainHash(`fseedf|${floorIdx}|${seed.title}|${seed.body.slice(0, 80)}`);
        if (seen.has(contentHash) || seen.has(floorHash)) return;
        seen.add(contentHash);
        seen.add(floorHash);
        const post = {
          id: uid('fseed'),
          board: seed.board && cfg.boards.includes(seed.board) ? seed.board : (seed.board || cfg.boards[1] || '街头见闻'),
          region: seed.region || location || '当地',
          author: seed.author || '以太热帖速递',
          title: seed.title,
          body: seed.body,
          time: currentGameTimeLabel(stat),
          likes: Math.floor(Math.random() * 20 + 12),
          comments: [],
          fromStorySeed: true,
          sourceFloor: floorIdx,
          seedHash: contentHash,
        };
        phoneState.forum.posts.unshift(post);
        added.push(post);
      });
    }
    if (added.length) {
      phoneState.forum.seenSeedHashes = [...seen].slice(-160);
      phoneState.forum.posts = phoneState.forum.posts.slice(0, 36);
      savePhoneState();
    }
    return added;
  }

  function ensureMomentsForActiveWork() {
    if (!phoneState) loadPhoneState();
    const ctx = getPhoneActiveContext();
    const mState = phoneState.moments && typeof phoneState.moments === 'object'
      ? phoneState.moments
      : { workId: ctx.workId, items: cloneStarterMoments(ctx.workId) };
    phoneState.moments = mState;
    if (!Array.isArray(mState.items) || mState.workId !== ctx.workId) {
      const customKeep = Array.isArray(mState.items)
        ? mState.items.filter(it => it && (it.isPlayer || it.isGenerated) && it.workId === ctx.workId)
        : [];
      mState.workId = ctx.workId;
      mState.items = [...customKeep, ...cloneStarterMoments(ctx.workId)];
      savePhoneState();
    }
    return { ctx, mState };
  }

  function toggleMomentLike(momentId) {
    const { mState } = ensureMomentsForActiveWork();
    const item = (mState.items || []).find(m => m && m.id === momentId);
    if (!item) return { ok: false, error: '未找到该动态' };
    const playerName = getPlayerDisplayName();
    if (!Array.isArray(item.likers)) item.likers = [];
    const nextLiked = !item.playerLiked;
    item.playerLiked = nextLiked;
    if (nextLiked) {
      if (!item.likers.includes(playerName)) item.likers.push(playerName);
      item.likeCount = Math.max(1, Math.round(Number(item.likeCount) || 0) + 1);
    } else {
      item.likers = item.likers.filter(n => n !== playerName);
      item.likeCount = Math.max(0, Math.round(Number(item.likeCount) || 1) - 1);
    }
    savePhoneState();
    return { ok: true, liked: nextLiked, item };
  }

  function publishPlayerMoment({ text = '', location = '', photo = null } = {}) {
    const cleanText = safeText(text).trim();
    if (!cleanText) return { ok: false, error: '请填写动态内容。' };
    const { ctx, mState } = ensureMomentsForActiveWork();
    const stat = getLiveStatData();
    const playerName = getPlayerDisplayName(stat);
    const entry = {
      id: uid('mom_u'),
      roleId: '__player__',
      authorName: playerName,
      workId: ctx.workId,
      location: safeText(location || ctx.location || '旅途中').trim(),
      time: currentGameTimeLabel(stat),
      text: cleanText.slice(0, 400),
      photo: photo && photo.desc ? { place: safeText(photo.place).trim(), desc: safeText(photo.desc).trim() } : null,
      likers: [],
      likeCount: 0,
      playerLiked: false,
      comments: [],
      isPlayer: true,
    };
    mState.items.unshift(entry);
    mState.items = mState.items.slice(0, 36);
    savePhoneState();
    return { ok: true, item: entry };
  }

  async function requestMomentComments(momentId, { userReplyText = '' } = {}) {
    const { ctx, mState } = ensureMomentsForActiveWork();
    const item = (mState.items || []).find(m => m && m.id === momentId);
    if (!item) throw new Error('未找到该条动态');
    const stat = getLiveStatData();
    const roles = stat?.角色状态 || {};
    const eligible = [];
    const seenIds = new Set();
    const considerId = id => {
      if (!id || seenIds.has(id) || id === '__player__' || id.startsWith('$')) return;
      if (!canCharacterSendProactiveSms(id, stat)) return;
      seenIds.add(id);
      const prof = resolveCharacterProfile(id);
      const rec = roles[id];
      const info = summarizeCharacterStateForPhone(rec, ctx.location);
      eligible.push({
        id,
        name: prof?.name || phoneState.contacts?.[id]?.name || id,
        presence: info.hasStatRec ? (info.isPresent ? '此刻就在玩家身旁（在场）' : `身处异地（${info.charLoc || '他处'}）`) : '当前作品已活跃同伴',
      });
    };
    if (item.roleId && item.roleId !== '__player__') considerId(item.roleId);
    Object.keys(phoneState.contacts || {}).forEach(considerId);
    Object.keys(roles).forEach(considerId);

    const worldCtx = await buildWorldAndStoryContext();
    const systemPrompt = [
      '你是《异度之刃》同伴朋友圈互动评论生成器。',
      worldCtx,
      eligible.length
        ? `当前可自然评论的同伴（严格遵循各自在场/异地事实，不要让不在场角色说自己正看着玩家现场动作）：\n${eligible.slice(0, 8).map(c => `- ${c.name}（roleId:${c.id}｜${c.presence}）`).join('\n')}`
        : `若作者「${item.authorName}」是同伴，请以其口吻自然简短回复玩家留言。`,
      '严格返回 JSON 对象：{"comments":[{"author":"角色名","roleId":"角色ID","text":"简短评论(12-55字)"}]}',
    ].join('\n');
    const existing = (item.comments || []).slice(-5).map(c => `${c.author}: ${c.text}`).join('\n');
    const userPrompt = `动态作者：${item.authorName}\n动态内容：${item.text}\n已有评论：\n${existing || '（暂无）'}${userReplyText ? `\n玩家刚刚评论：${userReplyText}` : ''}`;
    const raw = await callPhoneLlm({ systemPrompt, userPrompt, temperature: 0.85, taskKind: 'moments_comment' });
    const parsed = extractJsonBlock(raw);
    const list = Array.isArray(parsed?.comments) ? parsed.comments : [];
    const added = [];
    for (const c of list.slice(0, 3)) {
      const text = safeText(c?.text || '').trim();
      if (!text) continue;
      const rid = safeText(c?.roleId || '').trim();
      const okRole = rid && canCharacterSendProactiveSms(rid, stat) ? rid : '';
      const entry = { id: uid('mc'), author: safeText(c?.author || item.authorName).trim(), roleId: okRole, text };
      item.comments.push(entry);
      added.push(entry);
    }
    savePhoneState();
    return added;
  }

  async function addMomentComment(momentId, text, { triggerAi = true } = {}) {
    const cleanText = safeText(text).trim();
    if (!cleanText) return { ok: false, error: '评论内容不能为空' };
    const { mState } = ensureMomentsForActiveWork();
    const item = (mState.items || []).find(m => m && m.id === momentId);
    if (!item) return { ok: false, error: '未找到该动态' };
    if (!Array.isArray(item.comments)) item.comments = [];
    const entry = {
      id: uid('mc'),
      author: getPlayerDisplayName(),
      roleId: '__player__',
      text: cleanText.slice(0, 200),
    };
    item.comments.push(entry);
    savePhoneState();
    let aiComments = [];
    if (triggerAi) {
      try {
        aiComments = await requestMomentComments(momentId, { userReplyText: cleanText });
      } catch {}
    }
    return { ok: true, comment: entry, aiComments };
  }

  async function generateCompanionMoments({ topic = '' } = {}) {
    const { ctx, mState } = ensureMomentsForActiveWork();
    const stat = getLiveStatData();
    const roles = stat?.角色状态 || {};
    const candidates = [];
    const seen = new Set();
    const collect = id => {
      if (!id || id === '__player__' || id.startsWith('$') || isSecondaryGuestFormId(id)) return;
      const cid = canonicalizeRoleId(id) || id;
      if (seen.has(cid)) return;
      if (!canCharacterSendProactiveSms(cid, stat)) return;
      seen.add(cid);
      const prof = resolveCharacterProfile(cid);
      const rec = roles[cid] || roles[id];
      const info = summarizeCharacterStateForPhone(rec, ctx.location);
      candidates.push({
        id: cid,
        name: prof?.name || phoneState.contacts?.[cid]?.name || cid,
        presence: info.hasStatRec
          ? (info.isPresent ? `在场（当前地点：${info.charLoc || ctx.location || '同现场'}）` : `不在场·异地（所在：${info.charLoc || '他处'}）`)
          : '已添加熟人（以当前章节定位为准）',
        persona: safeText(prof?.persona || '').slice(0, 80),
      });
    };
    Object.keys(phoneState.contacts || {}).forEach(collect);
    Object.keys(roles).forEach(collect);
    if (!candidates.length) {
      (MOMENT_STARTER_BY_WORK[ctx.workId] || []).forEach(seed => {
        if (seed.roleId && !seen.has(seed.roleId)) {
          seen.add(seed.roleId);
          candidates.push({ id: seed.roleId, name: seed.authorName, presence: '当前作品同伴', persona: '' });
        }
      });
    }

    const worldCtx = await buildWorldAndStoryContext();
    const wish = safeText(topic).trim();
    const systemPrompt = [
      `你是《异度之刃》同伴朋友圈动态生成器（当前作品：${ctx.workName} · ${ctx.chapterTitle}）。`,
      worldCtx,
      `可选发动态同伴名单（务必尊重每个人的「在场 / 不在场」空间事实！标明「不在场·异地」的角色只能发自己所在地的见闻或日常，严禁编造正在主角身边围观）：\n${candidates.slice(0, 8).map(c => `- ${c.name}（roleId:${c.id}｜${c.presence}）${c.persona ? `：${c.persona}` : ''}`).join('\n')}`,
      `请生成 2~3 条贴合当前剧情节点、有生活气息的朋友圈动态${wish ? `（尽量呼应话题「${wish}」）` : ''}，禁止剧透后续章节或让沉睡/失联角色发帖。`,
      '严格返回 JSON 对象：{"moments":[{"roleId":"角色ID","authorName":"角色名","location":"发帖地点","text":"动态正文(25-110字)","photo":{"place":"可选","desc":"可选10-30字配图描述"},"likers":["点赞角色名"],"comments":[{"author":"角色名","roleId":"角色ID","text":"简短评论"}]}]}',
    ].join('\n');
    const userPrompt = `请刷新当前「${ctx.workName}」同伴们的最新朋友圈动态。`;
    const raw = await callPhoneLlm({ systemPrompt, userPrompt, temperature: 0.85, taskKind: 'moments' });
    const parsed = extractJsonBlock(raw);
    const list = Array.isArray(parsed?.moments) ? parsed.moments : [];
    if (!list.length) throw new Error('朋友圈动态返回格式未能解析，请重试。');

    const added = list.slice(0, 4).map(item => {
      const rid = safeText(item?.roleId || '').trim();
      const safeRid = rid && canCharacterSendProactiveSms(rid, stat) ? rid : (candidates[0]?.id || '');
      const prof = safeRid ? resolveCharacterProfile(safeRid) : null;
      const authorName = safeText(item?.authorName || prof?.name || '同伴').trim();
      const photoDesc = safeText(item?.photo?.desc || '').trim();
      const likers = Array.isArray(item?.likers) ? item.likers.map(x => safeText(x).trim()).filter(Boolean).slice(0, 8) : [];
      const comments = (Array.isArray(item?.comments) ? item.comments : []).slice(0, 3).map(c => {
        const crid = safeText(c?.roleId || '').trim();
        return {
          id: uid('mc'),
          author: safeText(c?.author || '同伴').trim(),
          roleId: crid && canCharacterSendProactiveSms(crid, stat) ? crid : '',
          text: safeText(c?.text || '').trim(),
        };
      }).filter(c => c.text);
      return {
        id: uid('mom'),
        roleId: safeRid,
        authorName,
        workId: ctx.workId,
        location: safeText(item?.location || ctx.location || '旅途中').trim(),
        time: currentGameTimeLabel(stat),
        text: safeText(item?.text || '').trim(),
        photo: photoDesc ? { place: safeText(item?.photo?.place || item?.location || '').trim(), desc: photoDesc } : null,
        likers,
        likeCount: Math.max(likers.length, Number(item?.likeCount) || likers.length),
        playerLiked: false,
        comments,
        isGenerated: true,
      };
    }).filter(m => m.text);

    mState.workId = ctx.workId;
    mState.items = [...added, ...(mState.items || [])].slice(0, 36);
    savePhoneState();
    return added;
  }

  function canCharacterSendProactiveSms(roleId, stat = getLiveStatData()) {
    const id = safeText(roleId).trim();
    if (!id || id === '__player__' || id === 'user') return false;
    const rec = stat?.角色状态?.[id];
    if (rec && /死亡|已故|阵亡|消亡|消逝/.test(safeText(rec.生死状态))) return false;
    const immEntries = rec?.即时状态 && typeof rec.即时状态 === 'object'
      ? Object.entries(rec.即时状态).filter(([, v]) => v === true).map(([k]) => safeText(k))
      : [];
    if (immEntries.some(k => /沉睡|封印|昏迷|囚禁|附身控制/.test(k))) return false;
    if (rec && rec.当前在场 !== true) {
      const infoText = [
        safeText(rec.当前目标),
        safeText(rec.身份标签),
        ...Object.values(rec.已知信息 || {}).map(safeText),
      ].join(' ');
      if (/沉睡|深层意识|封印|囚禁|昏迷|失联|失踪|下落不明|附身控制/.test(infoText)) return false;
    }
    const work = activeWorkId(stat);
    const chap = activeChapter(stat);
    if (id === 'XB2-CHAR-MYTHRA-001' && work === 'xb2' && chap <= 3 && rec?.当前在场 !== true) return false;
    if (id === 'XB3-CHAR-MELIA-001' && work === 'xb3' && chap <= 6 && rec?.当前在场 !== true) return false;
    if (id === 'XB3-CHAR-NIA-001' && work === 'xb3' && chap <= 5 && rec?.当前在场 !== true) return false;
    if (id === 'FR-CHAR-NAEL-001' && work === 'fr' && chap >= 3 && chap <= 4 && /阿尔法/.test(safeText(rec?.阵营))) return false;
    return true;
  }

  let storyIncomingLock = false;
  async function triggerIncomingStoryMessage({ manual = false, targetRoleId = '', reason = '' } = {}) {
    if (storyIncomingLock) return null;
    if (!phoneState) loadPhoneState();
    const stat = getLiveStatData();
    const roles = stat?.角色状态 || {};
    const isSexScene = safeText(stat?.世界?.模式).trim() === '性爱场景';
    let targetId = safeText(targetRoleId).trim();
    if (!targetId) {
      if (!manual && isSexScene) return null;
      const contactIds = Object.keys(phoneState.contacts || {});
      if (!contactIds.length) return null;
      const offScene = contactIds.filter(id => (
        roles[id]?.当前在场 === false
        && canCharacterSendProactiveSms(id, stat)
      ));
      if (!offScene.length) {
        if (manual) {
          return {
            targetId: '',
            skippedReason: '当前已添加的熟人都在你身边（或暂无法联络），暂无远方来信；如需互动请直接点开私聊',
          };
        }
        return null;
      }
      targetId = offScene[Math.floor(Math.random() * offScene.length)];
    }

    storyIncomingLock = true;
    try {
      const res = await requestPrivateReply(targetId, {
        proactive: true,
        storyTriggerReason: reason || (manual ? '玩家主动查收最新动态来信' : '主线正文刚刚发生了新进展'),
      });
      if (res?.added?.length) {
        const name = phoneState.contacts[targetId]?.name || targetId;
        const preview = formatMessagePreview(res.added[res.added.length - 1]);
        HOST.toastr?.info?.(`以太终端新消息 · ${name} 发来了一条私信`, '以太终端', { timeOut: 3200 });
        if (!uiState.open) {
          showFloatingBallNotify({
            title: name,
            body: preview || '发来了一条新消息',
            chatKey: `dm:${targetId}`,
          });
        }
        if (uiState.open) renderPhone();
      }
      return { targetId, ...res };
    } catch (err) {
      if (manual) throw err;
      console.warn('[XBW Phone] Background incoming story message skipped', err);
      return null;
    } finally {
      storyIncomingLock = false;
    }
  }

  // =========================================================================
  // 10. SAFE ZERO-INNERHTML DOM & VECTOR SVG RENDERERS
  // =========================================================================
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function el(tag, className = '', text = '') {
    const node = DOC.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null && text !== '') node.textContent = String(text);
    return node;
  }

  function svgEl(tag, attrs = {}, children = []) {
    const node = DOC.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v !== undefined && v !== null) node.setAttribute(k, String(v));
    }
    for (const child of children || []) {
      if (child) node.appendChild(child);
    }
    return node;
  }

  function buildMonogramAvatarSvg(roleId, name, workId = '') {
    const rare = RARE_BLADE_BY_ID[roleId];
    const w = safeText(workId || (rare ? 'xb2' : activeWorkId())).toLowerCase();
    const pair = rare
      ? [rare.accent || '#34d399', '#0f172a']
      : (WORK_PALETTES[w] || ['#059669', '#0284c7']);
    const cleanName = safeText(name || roleId || '?').trim();
    const glyph = cleanName.slice(0, 1).toUpperCase();
    const gradId = `xbwAv_${fnv1aHash(`${roleId}_${cleanName}`) % 99999}`;
    const textNode = svgEl('text', {
      x: '32', y: '41', 'text-anchor': 'middle', fill: '#f8fafc',
      'font-size': '26', 'font-weight': '800', 'font-family': 'system-ui, sans-serif',
    });
    textNode.textContent = glyph;
    return svgEl('svg', { viewBox: '0 0 64 64', role: 'img', 'aria-label': cleanName }, [
      svgEl('defs', {}, [
        svgEl('linearGradient', { id: gradId, x1: '0', y1: '0', x2: '1', y2: '1' }, [
          svgEl('stop', { offset: '0%', 'stop-color': pair[0] }),
          svgEl('stop', { offset: '100%', 'stop-color': pair[1] }),
        ]),
      ]),
      svgEl('rect', { x: '0', y: '0', width: '64', height: '64', rx: '14', fill: `url(#${gradId})` }),
      svgEl('polygon', { points: '32,6 58,32 32,58 6,32', fill: 'none', stroke: 'rgba(255,255,255,0.22)', 'stroke-width': '2' }),
      textNode,
    ]);
  }

  function buildAvatarImageCandidates(rawUrl) {
    const clean = sanitizeAssetUrl(rawUrl);
    if (!clean) return [];
    const list = [];
    if (/^https:\/\/static\.wikia\.nocookie\.net\//.test(clean)) {
      const stripped = encodeURIComponent(clean.replace(/^https?:\/\//, ''));
      list.push(`https://images.weserv.nl/?url=${stripped}&w=256&h=256&fit=cover&a=top&we&output=webp&q=92`);
      list.push(`https://images.weserv.nl/?url=${stripped}`);
    }
    list.push(clean);
    return list;
  }

  function buildAvatarNode(roleId, name, sizeClass = '', workId = '') {
    const wrap = el('div', `xbw-p-avatar${sizeClass ? ` ${sizeClass}` : ''}`);
    const url = resolveCharacterAvatarUrl(roleId, name);
    const candidates = buildAvatarImageCandidates(url);
    if (candidates.length) {
      let idx = 0;
      const img = el('img');
      img.src = resolvePhoneMediaSrc(candidates[0]);
      img.alt = safeText(name || roleId);
      img.loading = 'lazy';
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', () => {
        if (img.getAttribute('src')?.startsWith('blob:') && candidates[idx]) {
          HOST.__XBW_MEDIA_CACHE__?.evict?.(candidates[idx]);
          img.src = candidates[idx];
          return;
        }
        idx += 1;
        if (idx < candidates.length) {
          img.src = resolvePhoneMediaSrc(candidates[idx]);
        } else {
          wrap.replaceChildren(buildMonogramAvatarSvg(roleId, name, workId));
        }
      });
      wrap.appendChild(img);
    } else {
      wrap.appendChild(buildMonogramAvatarSvg(roleId, name, workId));
    }
    return wrap;
  }

  function buildBuiltinStickerSvg(sticker) {
    const bg = sticker.bg || '#1e293b';
    const fg = sticker.fg || '#34d399';
    const parts = [
      svgEl('rect', { x: '2', y: '2', width: '92', height: '92', rx: '18', fill: bg, stroke: fg, 'stroke-width': '2.5', 'stroke-opacity': '0.7' }),
    ];
    const f = sticker.face;
    if (f === 'monado') {
      parts.push(
        svgEl('circle', { cx: '48', cy: '40', r: '22', fill: 'none', stroke: fg, 'stroke-width': '4' }),
        svgEl('circle', { cx: '48', cy: '40', r: '11', fill: fg, 'fill-opacity': '0.32' }),
        svgEl('path', { d: 'M48 14 L52 28 L44 28 Z', fill: '#ef4444' }),
      );
    } else if (f === 'core' || f === 'gold') {
      parts.push(
        svgEl('polygon', { points: '48,12 70,40 48,68 26,40', fill: fg, 'fill-opacity': '0.28', stroke: fg, 'stroke-width': '3' }),
        svgEl('polygon', { points: '48,24 60,40 48,56 36,40', fill: fg }),
      );
    } else if (f === 'cat') {
      parts.push(
        svgEl('polygon', { points: '24,34 32,14 42,28', fill: fg }),
        svgEl('polygon', { points: '72,34 64,14 54,28', fill: fg }),
        svgEl('circle', { cx: '48', cy: '44', r: '20', fill: 'rgba(255,255,255,0.12)', stroke: fg, 'stroke-width': '2.5' }),
        svgEl('path', { d: 'M36 42 L43 45 M60 42 L53 45 M41 53 Q48 48 55 53', fill: 'none', stroke: '#fff', 'stroke-width': '3', 'stroke-linecap': 'round' }),
      );
    } else if (f === 'nopon') {
      parts.push(
        svgEl('ellipse', { cx: '48', cy: '44', rx: '22', ry: '18', fill: fg, 'fill-opacity': '0.26', stroke: fg, 'stroke-width': '2.5' }),
        svgEl('ellipse', { cx: '26', cy: '32', rx: '8', ry: '12', fill: fg }),
        svgEl('ellipse', { cx: '70', cy: '32', rx: '8', ry: '12', fill: fg }),
        svgEl('circle', { cx: '41', cy: '42', r: '3', fill: '#fff' }),
        svgEl('circle', { cx: '55', cy: '42', r: '3', fill: '#fff' }),
        svgEl('path', { d: 'M42 50 Q48 56 54 50', fill: 'none', stroke: '#fff', 'stroke-width': '2.8', 'stroke-linecap': 'round' }),
      );
    } else {
      parts.push(svgEl('circle', { cx: '48', cy: '40', r: '22', fill: 'rgba(255,255,255,0.1)', stroke: fg, 'stroke-width': '2.5' }));
      if (f === 'happy' || f === 'cheer' || f === 'eat' || f === 'cook' || f === 'party') {
        parts.push(
          svgEl('path', { d: 'M37 36 Q40 31 43 36 M53 36 Q56 31 59 36', fill: 'none', stroke: '#fff', 'stroke-width': '2.8', 'stroke-linecap': 'round' }),
          svgEl('path', { d: 'M38 46 Q48 56 58 46', fill: 'none', stroke: fg, 'stroke-width': '3', 'stroke-linecap': 'round' }),
        );
      } else if (f === 'blush' || f === 'hug') {
        parts.push(
          svgEl('circle', { cx: '40', cy: '36', r: '2.8', fill: '#fff' }),
          svgEl('circle', { cx: '56', cy: '36', r: '2.8', fill: '#fff' }),
          svgEl('ellipse', { cx: '34', cy: '43', rx: '4.5', ry: '2.5', fill: '#fb7185' }),
          svgEl('ellipse', { cx: '62', cy: '43', rx: '4.5', ry: '2.5', fill: '#fb7185' }),
          svgEl('path', { d: 'M43 47 Q48 51 53 47', fill: 'none', stroke: '#fff', 'stroke-width': '2.5', 'stroke-linecap': 'round' }),
        );
      } else if (f === 'angry' || f === 'tsun') {
        parts.push(
          svgEl('path', { d: 'M35 33 L44 37 M61 33 L52 37', stroke: '#fff', 'stroke-width': '3', 'stroke-linecap': 'round' }),
          svgEl('path', { d: 'M40 50 Q48 45 56 50', fill: 'none', stroke: fg, 'stroke-width': '3', 'stroke-linecap': 'round' }),
        );
      } else if (f === 'shock' || f === 'alert') {
        parts.push(
          svgEl('circle', { cx: '40', cy: '35', r: '3.5', fill: '#fff' }),
          svgEl('circle', { cx: '56', cy: '35', r: '3.5', fill: '#fff' }),
          svgEl('circle', { cx: '48', cy: '49', r: '5', fill: 'none', stroke: fg, 'stroke-width': '3' }),
        );
      } else if (f === 'cry') {
        parts.push(
          svgEl('path', { d: 'M36 37 L44 37 M52 37 L60 37', stroke: '#fff', 'stroke-width': '2.8', 'stroke-linecap': 'round' }),
          svgEl('path', { d: 'M40 39 L40 50 M56 39 L56 50', stroke: '#60a5fa', 'stroke-width': '3', 'stroke-linecap': 'round' }),
          svgEl('path', { d: 'M42 52 Q48 47 54 52', fill: 'none', stroke: '#fff', 'stroke-width': '2.5' }),
        );
      } else if (f === 'sleep' || f === 'chill') {
        parts.push(
          svgEl('path', { d: 'M36 38 Q40 42 44 38 M52 38 Q56 42 60 38', fill: 'none', stroke: '#fff', 'stroke-width': '2.6', 'stroke-linecap': 'round' }),
          svgEl('path', { d: 'M44 49 L52 49', stroke: fg, 'stroke-width': '2.6', 'stroke-linecap': 'round' }),
        );
      } else {
        parts.push(
          svgEl('circle', { cx: '40', cy: '36', r: '2.8', fill: '#fff' }),
          svgEl('circle', { cx: '56', cy: '36', r: '2.8', fill: '#fff' }),
          svgEl('path', { d: 'M41 48 L55 48', stroke: fg, 'stroke-width': '3', 'stroke-linecap': 'round' }),
        );
      }
    }
    const subText = svgEl('text', {
      x: '48', y: '82', 'text-anchor': 'middle', fill: '#f8fafc',
      'font-size': '11.5', 'font-weight': '700', 'font-family': 'system-ui, sans-serif',
    });
    subText.textContent = sticker.sub || sticker.tag;
    parts.push(subText);
    return svgEl('svg', { viewBox: '0 0 96 96', role: 'img', 'aria-label': sticker.tag }, parts);
  }

  /** Render lazy transparent WebP sticker image with graceful built-in vector fallback. */
  function buildStickerMediaNode(sticker, fallbackTag = '') {
    const label = safeText(sticker?.tag || fallbackTag).trim();
    const fallbackSpec = sticker && sticker.face
      ? sticker
      : { tag: label, bg: '#1e293b', fg: sticker?.custom ? '#34d399' : '#38bdf8', face: 'happy', sub: label.slice(0, 6) };
    const safeUrl = sanitizeAssetUrl(sticker?.url);
    if (safeUrl) {
      const img = el('img');
      img.src = resolvePhoneMediaSrc(safeUrl);
      img.alt = label;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      let retriedDirect = false;
      img.addEventListener('error', () => {
        if (!retriedDirect && img.getAttribute('src')?.startsWith('blob:')) {
          retriedDirect = true;
          HOST.__XBW_MEDIA_CACHE__?.evict?.(safeUrl);
          img.src = safeUrl;
          return;
        }
        img.replaceWith(buildBuiltinStickerSvg(fallbackSpec));
      });
      return img;
    }
    return buildBuiltinStickerSvg(fallbackSpec);
  }

  function buildStickerCardNode(tag, { large = false, inline = false } = {}) {
    const cleanTag = safeText(tag).trim();
    const all = getAllStickers();
    const matched = all.find(s => s.tag === cleanTag) || all.find(s => cleanTag.includes(s.tag) || s.tag.includes(cleanTag));
    const cls = inline ? 'xbw-p-sticker-inline' : `xbw-p-sticker-card${large ? ' is-large' : ''}`;
    const card = el('span', cls);
    card.title = matched ? matched.tag : cleanTag;
    card.appendChild(buildStickerMediaNode(matched, cleanTag));
    if (!large && !inline) {
      card.appendChild(el('div', 'xbw-p-sticker-label', matched ? matched.tag : cleanTag));
    }
    return card;
  }

  function buildScenePhotoCardNode({ desc, place = '', seedKey = '' } = {}) {
    const cleanDesc = safeText(desc).trim();
    const cleanPlace = safeText(place).trim();
    const props = computeSceneStyleProps(`${seedKey}|${cleanPlace}|${cleanDesc}`);
    const card = el('div', 'xbw-p-photo-card');
    if (card.style?.setProperty) {
      card.style.setProperty('--sc-base', props.base);
      card.style.setProperty('--sc-c1', props.c1);
      card.style.setProperty('--sc-c2', props.c2);
      card.style.setProperty('--sc-c3', props.c3);
      card.style.setProperty('--sc-x1', props.x1);
      card.style.setProperty('--sc-y1', props.y1);
      card.style.setProperty('--sc-x2', props.x2);
      card.style.setProperty('--sc-y2', props.y2);
      card.style.setProperty('--sc-x3', props.x3);
      card.style.setProperty('--sc-y3', props.y3);
    }
    card.appendChild(el('div', 'xbw-p-photo-blur'));
    card.appendChild(el('div', 'xbw-p-photo-scrim'));
    const badge = el('span', 'xbw-p-photo-badge');
    const icon = svgEl('svg', { viewBox: '0 0 16 16', width: '11', height: '11', fill: 'currentColor', 'aria-hidden': 'true' }, [
      cleanPlace
        ? svgEl('path', { d: 'M8 1.5A4.5 4.5 0 0 0 3.5 6c0 3.2 4.5 8.5 4.5 8.5S12.5 9.2 12.5 6A4.5 4.5 0 0 0 8 1.5Zm0 6a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z' })
        : svgEl('path', { d: 'M5.5 2.5 4.3 4H2.5A1.5 1.5 0 0 0 1 5.5v6A1.5 1.5 0 0 0 2.5 13h11a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 13.5 4h-1.8l-1.2-1.5h-5ZM8 11a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z' }),
    ]);
    badge.append(icon, el('span', '', cleanPlace || '以太留影'));
    card.append(badge, el('div', 'xbw-p-photo-text', cleanDesc || '随手拍下的一幕'));
    return card;
  }

  function buildLocationCardNode({ place = '' } = {}) {
    const cleanPlace = safeText(place).trim() || '当前所在地';
    const card = el('div', 'xbw-p-loc-card');
    const head = el('div', 'xbw-p-loc-head');
    head.appendChild(el('div', 'xbw-p-loc-title', cleanPlace));
    const map = el('div', 'xbw-p-loc-map');
    map.setAttribute('aria-hidden', 'true');
    const mapSvg = svgEl('svg', { class: 'xbw-p-loc-map-svg', viewBox: '0 0 260 110', preserveAspectRatio: 'xMidYMid slice' }, [
      svgEl('rect', { class: 'xbw-lm-land', width: '260', height: '110' }),
      svgEl('path', { class: 'xbw-lm-park', d: 'M-4,72 Q34,54 66,76 T134,88 L134,114 L-4,114 Z' }),
      svgEl('path', { class: 'xbw-lm-park', d: 'M168,-4 L264,-4 L264,44 Q224,52 196,30 T168,-4 Z' }),
      svgEl('path', { class: 'xbw-lm-water', d: 'M-8,28 Q56,42 118,20 T268,36 L268,48 Q194,30 120,34 T-8,40 Z' }),
      svgEl('g', { class: 'xbw-lm-blocks' }, [
        svgEl('rect', { x: '18', y: '8', width: '28', height: '14', rx: '3' }),
        svgEl('rect', { x: '54', y: '6', width: '22', height: '16', rx: '3' }),
        svgEl('rect', { x: '148', y: '48', width: '32', height: '18', rx: '3' }),
        svgEl('rect', { x: '192', y: '58', width: '38', height: '16', rx: '3' }),
        svgEl('rect', { x: '86', y: '48', width: '24', height: '16', rx: '3' }),
        svgEl('rect', { x: '28', y: '46', width: '26', height: '14', rx: '3' }),
      ]),
      svgEl('path', { class: 'xbw-lm-road-sub', d: 'M80,-4 L68,114 M186,-4 L172,114 M-4,66 L264,54' }),
      svgEl('path', { class: 'xbw-lm-road-main', d: 'M-6,96 C62,76 116,58 144,34 C166,15 204,10 266,2' }),
      svgEl('path', { class: 'xbw-lm-road-accent', d: 'M126,-4 L138,114' }),
    ]);
    const pinWrap = el('div', 'xbw-p-loc-pin-wrap');
    pinWrap.append(
      el('span', 'xbw-p-loc-pin-shadow'),
      el('span', 'xbw-p-loc-pin-pulse'),
      svgEl('svg', { class: 'xbw-p-loc-pin-svg', viewBox: '0 0 28 36', width: '24', height: '31' }, [
        svgEl('path', {
          d: 'M14 1.5C7.1 1.5 1.5 7.05 1.5 13.9c0 9.05 11.2 19.65 11.68 20.1a1.2 1.2 0 0 0 1.64 0C15.3 33.55 26.5 22.95 26.5 13.9 26.5 7.05 20.9 1.5 14 1.5Z',
          fill: '#07c160', stroke: '#ffffff', 'stroke-width': '1.8',
        }),
        svgEl('circle', { cx: '14', cy: '13.5', r: '4.8', fill: '#ffffff' }),
      ]),
    );
    map.append(mapSvg, pinWrap);
    card.append(head, map);
    return card;
  }

  function buildTransferCardNode(msg, { chatKey = '', interactive = false } = {}) {
    const parsed = msg?.transfer && typeof msg.transfer === 'object'
      ? msg.transfer
      : (parseXbwTransferTag(msg?.text) || { amount: 0, unit: getPhoneCurrencyUnit(), note: '', status: 'pending' });
    const status = parsed.status || 'pending';
    const isSettled = status !== 'pending';
    const isOutgoing = parsed.fromId === '__player__' || msg?.sender === 'user';
    const unit = parsed.unit || parsed.currencyId || getPhoneCurrencyUnit();
    const curMeta = PHONE_CURRENCY_MAP[normalizePhoneCurrency(parsed.currencyId || unit)] || PHONE_CURRENCIES[0];
    const amtText = `${curMeta.icon} ${Math.max(0, Math.round(Number(parsed.amount) || 0)).toLocaleString('en-US')} ${unit}`;
    const statusLabel = status === 'accepted' ? '已收款' : (status === 'refunded' ? '已退还' : '待收款');
    const subFallback = status === 'accepted'
      ? (isOutgoing ? `${parsed.toName || '对方'} 已收款` : '已存入我的余额')
      : (status === 'refunded'
        ? (isOutgoing ? '金额已退回我的余额' : '已退还给对方')
        : (isOutgoing ? `转给 ${parsed.toName || '对方'} · 等待确认` : `${parsed.fromName || msg?.senderName || '对方'} 向你转账`));
    const subText = parsed.note ? `${parsed.note} · ${statusLabel}` : subFallback;

    const card = el('div', `xbw-p-transfer-card${isSettled ? ' is-settled' : ''}`);
    card.dataset.txStatus = status;
    if (parsed.id) card.dataset.txId = parsed.id;

    const body = el('div', 'xbw-p-transfer-body');
    const ico = el('div', 'xbw-p-transfer-ico');
    const iconSvg = status === 'accepted'
      ? svgEl('svg', { viewBox: '0 0 24 24', width: '20', height: '20', fill: 'none', stroke: 'currentColor', 'stroke-width': '2.4', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, [
        svgEl('path', { d: 'M5 13l4 4L19 7' }),
      ])
      : (status === 'refunded'
        ? svgEl('svg', { viewBox: '0 0 24 24', width: '20', height: '20', fill: 'none', stroke: 'currentColor', 'stroke-width': '2.2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, [
          svgEl('path', { d: 'M9 14L4 9l5-5' }),
          svgEl('path', { d: 'M20 20v-7a4 4 0 0 0-4-4H4' }),
        ])
        : svgEl('svg', { viewBox: '0 0 24 24', width: '20', height: '20', fill: 'none', stroke: 'currentColor', 'stroke-width': '2.2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, [
          svgEl('path', { d: 'M7 10h12l-3-3' }),
          svgEl('path', { d: 'M17 14H5l3 3' }),
        ]));
    ico.appendChild(iconSvg);
    const info = el('div', 'xbw-p-transfer-info');
    info.append(
      el('div', 'xbw-p-transfer-amt', amtText),
      el('div', 'xbw-p-transfer-sub', subText),
    );
    body.append(ico, info);
    card.appendChild(body);

    const foot = el('div', 'xbw-p-transfer-foot');
    foot.append(el('span', '', '以太汇款'), el('span', '', statusLabel));
    card.appendChild(foot);

    if (interactive && !isSettled && chatKey && msg?.id) {
      const genLocked = isStoryGenerating();
      const actions = el('div', 'xbw-p-transfer-actions');
      const acceptBtn = el('button', 'xbw-p-transfer-btn is-accept', isOutgoing ? '确认对方收款' : '✓ 确认收款');
      acceptBtn.type = 'button';
      acceptBtn.dataset.xbwTxAction = 'accept';
      acceptBtn.disabled = genLocked || Boolean(uiState.busyLabel);
      if (genLocked) acceptBtn.title = '主线生成期间暂不可确认转账';
      acceptBtn.addEventListener('click', ev => {
        ev.stopPropagation();
        settleChatTransfer(chatKey, msg.id, 'accept', { triggerAiReply: true });
      });
      const askBtn = el('button', 'xbw-p-transfer-btn is-ask', '追问用途');
      askBtn.type = 'button';
      askBtn.dataset.xbwTxAction = 'ask';
      askBtn.disabled = Boolean(uiState.busyLabel);
      askBtn.title = '保持转账待确认状态，先向对方追问用途与来意';
      askBtn.addEventListener('click', ev => {
        ev.stopPropagation();
        askTransferPurpose(chatKey, msg.id, { triggerAi: true });
      });
      const refundBtn = el('button', 'xbw-p-transfer-btn', isOutgoing ? '对方拒收/退还' : '退还');
      refundBtn.type = 'button';
      refundBtn.dataset.xbwTxAction = 'refund';
      refundBtn.disabled = genLocked || Boolean(uiState.busyLabel);
      if (genLocked) refundBtn.title = '主线生成期间暂不可退还转账';
      refundBtn.addEventListener('click', ev => {
        ev.stopPropagation();
        settleChatTransfer(chatKey, msg.id, 'refund', { triggerAiReply: true });
      });
      actions.append(acceptBtn, askBtn, refundBtn);
      card.appendChild(actions);
    }

    return card;
  }

  function buildMessageBubbleNode(msg, bubbleClass = 'xbw-p-bubble', options = null) {
    const text = safeText(msg?.text ?? '');
    if (msg?.type === 'transfer' && (msg?.transfer || parseXbwTransferTag(text))) {
      const box = el('div', `${bubbleClass} is-media-card`);
      box.appendChild(buildTransferCardNode(msg, options || {}));
      return box;
    }
    if (msg?.type === 'photo' && msg?.photo) {
      const box = el('div', `${bubbleClass} is-media-card`);
      box.appendChild(buildScenePhotoCardNode({ ...msg.photo, seedKey: msg.id || '' }));
      return box;
    }
    if (msg?.type === 'location' && msg?.location) {
      const box = el('div', `${bubbleClass} is-media-card`);
      box.appendChild(buildLocationCardNode(msg.location));
      return box;
    }
    const segments = parseMessageSegments(text);
    if (segments.length === 1 && segments[0].type === 'transfer') {
      const box = el('div', `${bubbleClass} is-media-card`);
      box.appendChild(buildTransferCardNode({ ...msg, transfer: segments[0] }, options || {}));
      return box;
    }
    if (segments.length === 1 && segments[0].type === 'photo') {
      const box = el('div', `${bubbleClass} is-media-card`);
      box.appendChild(buildScenePhotoCardNode({ ...segments[0], seedKey: msg?.id || '' }));
      return box;
    }
    if (segments.length === 1 && segments[0].type === 'location') {
      const box = el('div', `${bubbleClass} is-media-card`);
      box.appendChild(buildLocationCardNode(segments[0]));
      return box;
    }
    if (isStickerOnlySegments(segments)) {
      const box = el('div', `${bubbleClass} is-emoji-only`);
      segments.forEach(seg => box.appendChild(buildStickerCardNode(seg.tag, { large: true })));
      return box;
    }
    const box = el('div', bubbleClass);
    segments.forEach(seg => {
      if (seg.type === 'sticker') box.appendChild(buildStickerCardNode(seg.tag, { inline: true }));
      else if (seg.type === 'photo') box.appendChild(buildScenePhotoCardNode({ ...seg, seedKey: msg?.id || '' }));
      else if (seg.type === 'location') box.appendChild(buildLocationCardNode(seg));
      else if (seg.type === 'transfer') box.appendChild(buildTransferCardNode({ ...msg, transfer: seg }, options || {}));
      else {
        const span = el('span', '', seg.value);
        box.appendChild(span);
      }
    });
    return box;
  }

  function buildTimeDividerNode(curParsed, nowParsed, fallbackLabel = '') {
    const shortStr = curParsed ? formatShortGameTime(curParsed, nowParsed) : safeText(fallbackLabel);
    const fullStr = curParsed ? curParsed.fullStr : safeText(fallbackLabel);
    const wrap = el('div', 'xbw-p-time-divider');
    const pill = el('button', 'xbw-p-time-pill', shortStr);
    pill.type = 'button';
    pill.title = '点击切换简短 / 完整时间';
    pill.dataset.short = shortStr;
    pill.dataset.full = fullStr;
    pill.dataset.expanded = '0';
    pill.addEventListener('click', () => {
      const exp = pill.dataset.expanded === '1';
      pill.dataset.expanded = exp ? '0' : '1';
      pill.textContent = exp ? pill.dataset.short : pill.dataset.full;
    });
    wrap.appendChild(pill);
    return wrap;
  }

  // =========================================================================
  // 11. TERMINAL UI STATE, WALLPAPERS & RENDERERS
  // =========================================================================
  function resolveWallpaperMedia(scope = 'desktop', chatKey = '') {
    const spec = scope === 'chat' ? getChatWallpaper(chatKey) : getDesktopWallpaper();
    const dim = clamp(Number(spec.dim ?? (scope === 'chat' ? 56 : 42)), 0, 88);
    const blur = clamp(Number(spec.blur ?? (scope === 'chat' ? 2 : 0)), 0, 16);
    if (spec.mode === 'avatar' && scope === 'chat') {
      const { isGroup, targetId, contact } = resolveThreadByChatKey(chatKey);
      const candidates = (!isGroup && targetId) ? resolveCharacterPortraitCandidates(targetId, contact?.name || '') : [];
      return {
        mode: 'avatar',
        label: contact ? `${contact.name} · 角色立绘/头像` : '角色立绘/头像',
        candidates,
        dim,
        blur,
        isLocalData: false,
      };
    }
    if (spec.mode === 'preset') {
      const preset = PHONE_WALLPAPER_PRESET_MAP[spec.presetId];
      return {
        mode: preset?.url ? 'preset' : 'default',
        presetId: preset?.url ? preset.id : 'default',
        label: preset?.label || '黑曜石以太（默认）',
        candidates: preset?.url ? [preset.url] : [],
        dim,
        blur,
        isLocalData: false,
      };
    }
    if (spec.mode === 'url' && spec.url) {
      return {
        mode: 'url',
        label: '自定义图片外链',
        candidates: [spec.url],
        dim,
        blur,
        isLocalData: false,
      };
    }
    if (spec.mode === 'upload' && spec.dataUrl) {
      return {
        mode: 'upload',
        label: '本地上传图片',
        candidates: [spec.dataUrl],
        dim,
        blur,
        isLocalData: true,
      };
    }
    return {
      mode: 'default',
      presetId: 'default',
      label: '黑曜石以太（默认）',
      candidates: [],
      dim,
      blur,
      isLocalData: false,
    };
  }

  function applyWallpaperNodeVisuals(layer, dim, blur) {
    if (!layer) return;
    const img = layer.querySelector?.('.xbw-p-wall-img');
    const scrim = layer.querySelector?.('.xbw-p-wall-scrim');
    const cleanDim = clamp(Number(dim ?? 42), 0, 88);
    const cleanBlur = clamp(Number(blur ?? 0), 0, 16);
    if (img?.style) {
      img.style.filter = cleanBlur > 0 ? `blur(${cleanBlur}px)` : '';
      img.style.transform = cleanBlur > 0 ? 'scale(1.06)' : '';
    }
    if (scrim?.style && layer.classList?.contains?.('has-image')) {
      scrim.style.opacity = String(clamp(cleanDim / 100, 0, 0.9));
    }
  }

  function buildWallpaperBackdropNode(media, extraClass = '') {
    const hasImg = Boolean(media?.candidates?.length);
    const layer = el('div', `xbw-p-wall-layer${extraClass ? ` ${extraClass}` : ''}${hasImg ? ' has-image' : ''}`);
    if (hasImg) {
      let idx = 0;
      const img = el('img', 'xbw-p-wall-img');
      img.alt = '';
      img.setAttribute('aria-hidden', 'true');
      if (!media.isLocalData) {
        img.loading = 'lazy';
        img.decoding = 'async';
        img.referrerPolicy = 'no-referrer';
      }
      const pickWallSrc = cand => (media.isLocalData ? cand : resolvePhoneMediaSrc(cand));
      img.src = pickWallSrc(media.candidates[0]);
      img.addEventListener('error', () => {
        if (!media.isLocalData && img.getAttribute('src')?.startsWith('blob:') && media.candidates[idx]) {
          HOST.__XBW_MEDIA_CACHE__?.evict?.(media.candidates[idx]);
          img.src = media.candidates[idx];
          return;
        }
        idx += 1;
        if (idx < media.candidates.length) {
          img.src = pickWallSrc(media.candidates[idx]);
        } else {
          img.remove();
          layer.classList?.remove?.('has-image');
        }
      });
      layer.appendChild(img);
    }
    const scrim = el('div', 'xbw-p-wall-scrim');
    layer.appendChild(scrim);
    applyWallpaperNodeVisuals(layer, media?.dim, media?.blur);
    return layer;
  }

  function buildAppIconSvg(appId) {
    const strokeAttr = {
      fill: 'none', stroke: 'currentColor', 'stroke-width': '2',
      'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    };
    let parts = [];
    if (appId === 'messages') {
      parts = [
        svgEl('path', { ...strokeAttr, d: 'M5 7.5C5 5.8 6.4 4.5 8.2 4.5h11.6C21.6 4.5 23 5.8 23 7.5v8.2c0 1.7-1.4 3-3.2 3H11l-4.5 3.6V18.7C5.6 18.2 5 17 5 15.7z' }),
        svgEl('circle', { cx: '10.8', cy: '11.6', r: '1.2', fill: 'currentColor' }),
        svgEl('circle', { cx: '14.2', cy: '11.6', r: '1.2', fill: 'currentColor' }),
        svgEl('circle', { cx: '17.6', cy: '11.6', r: '1.2', fill: 'currentColor' }),
      ];
    } else if (appId === 'contacts') {
      parts = [
        svgEl('circle', { ...strokeAttr, cx: '14', cy: '9.5', r: '4' }),
        svgEl('path', { ...strokeAttr, d: 'M6.5 22.5c0-3.8 3.3-6.2 7.5-6.2s7.5 2.4 7.5 6.2' }),
      ];
    } else if (appId === 'forum') {
      parts = [
        svgEl('circle', { ...strokeAttr, cx: '14', cy: '14', r: '9.2' }),
        svgEl('ellipse', { ...strokeAttr, cx: '14', cy: '14', rx: '4.2', ry: '9.2' }),
        svgEl('path', { ...strokeAttr, d: 'M5 14h18' }),
      ];
    } else if (appId === 'bounties') {
      parts = [
        svgEl('rect', { ...strokeAttr, x: '6', y: '5.5', width: '16', height: '17.5', rx: '2.8' }),
        svgEl('path', { ...strokeAttr, d: 'M10.5 4.2h7v2.8h-7z' }),
        svgEl('path', { ...strokeAttr, d: 'M9.5 11.5h9M9.5 15.5h6' }),
      ];
    } else if (appId === 'gacha') {
      parts = [
        svgEl('polygon', { ...strokeAttr, points: '14,4 22.5,14 14,24 5.5,14' }),
        svgEl('polygon', { points: '14,9.2 18,14 14,18.8 10,14', fill: 'currentColor', 'fill-opacity': '0.35' }),
      ];
    } else if (appId === 'wallpaper') {
      parts = [
        svgEl('rect', { ...strokeAttr, x: '4.5', y: '5.5', width: '19', height: '17', rx: '3.2' }),
        svgEl('circle', { cx: '10', cy: '10.8', r: '1.7', fill: 'currentColor' }),
        svgEl('path', { ...strokeAttr, d: 'M6.5 19.5l4.8-5.2 3.3 3.2 2.9-2.8 4 4.8' }),
      ];
    } else {
      parts = [
        svgEl('path', { ...strokeAttr, d: 'M6 9.5h16M6 18.5h16' }),
        svgEl('circle', { ...strokeAttr, cx: '10.5', cy: '9.5', r: '2.3', fill: 'rgba(15,23,42,.85)' }),
        svgEl('circle', { ...strokeAttr, cx: '17.5', cy: '18.5', r: '2.3', fill: 'rgba(15,23,42,.85)' }),
      ];
    }
    return svgEl('svg', { viewBox: '0 0 28 28', width: '26', height: '26', 'aria-hidden': 'true' }, parts);
  }

  const uiState = {
    open: false,
    activeTab: 'home', // home | messages | contacts | forum | bounties | gacha | wallpaper | settings
    msgFilter: 'all', // all | dm | group
    openChatKey: '', // '' | 'dm:<id>' | 'group:<id>'
    chatWallpaperOpenKey: '',
    settingsWallpaperOpen: false,
    stickerTrayOpen: false,
    plusDrawerOpen: false,
    mediaComposerMode: '', // '' | 'photo' | 'location' | 'transfer'
    transferTargetRoleId: '',
    transferCurrencyId: '信用点',
    transferAmountDraft: '',
    transferNoteDraft: '',
    composerDraft: '',
    pendingReplyTo: null, // { seqId, senderName, text } | null
    batchMode: false,
    batchSelectedIds: new Set(),
    pokeShaking: false,
    creatingGroup: false,
    managingGroup: false,
    groupSelectedIds: new Set(),
    editingContactId: '',
    contactWorkFilter: 'all',
    contactSearch: '',
    forumMode: 'forum', // 'forum' | 'moments'
    forumBoard: '全部',
    forumQuery: '',
    forumComposing: false,
    forumPostCount: 3,
    forumWishKeywords: '',
    forumDrawerOpen: true,
    momentComposing: false,
    momentDraftText: '',
    bountySubtab: 'pool', // pool | active | completed
    selectedBountyId: '',
    creatingBounty: false,
    bountyDraftTitle: '',
    bountyDraftIssuer: '',
    bountyDraftLocation: '',
    bountyDraftSummary: '',
    bountyDraftGold: '400',
    bountyDraftItemName: '',
    bountyDraftItemQty: '1',
    gachaPoolMode: 'work_native',
    gachaCrystal: 'rare',
    gachaBooster: '',
    gachaBoosterCount: 0,
    gachaWishRoleId: '',
    gachaGuestFormPreviewId: 'cartethyia',
    gachaBondMethodMap: {},
    gachaCultivateRoleId: '',
    gachaAnimating: false,
    gachaSilhouetteStep: 0,
    gachaLatestResults: [],
    gachaViewSubtab: 'pull', // pull | bounties | codex | shop
    gachaCodexFilter: 'all', // all | owned | missing | common
    gachaShopSelectedSrId: '',
    devDebugOpen: false,
    exportLogModalText: '',
    apiKeyVisible: false,
    apiFetchingModels: false,
    apiProfileDraftName: '',
    presetEditorOpen: false,
    presetAdvancedOpen: false,
    presetModalMode: '', // '' | 'export' | 'import' | 'debug'
    presetModalText: '',
    presetDraftName: '',
    busyLabel: '',
    toastText: '',
    toastError: false,
  };
  let toastTimer = null;

  function syncToastDom() {
    if (!uiState.open) return;
    const shell = DOC.getElementById(OVERLAY_ID)?.querySelector?.('.xbw-p-shell');
    if (!shell) return;
    Array.from(shell.querySelectorAll('.xbw-p-toast')).forEach(n => n.remove());
    if (uiState.toastText) {
      shell.appendChild(el('div', `xbw-p-toast${uiState.toastError ? ' is-err' : ''}`, uiState.toastText));
    }
  }

  function showToast(text, isError = false) {
    uiState.toastText = safeText(text);
    uiState.toastError = Boolean(isError);
    if (toastTimer) HOST.clearTimeout(toastTimer);
    toastTimer = HOST.setTimeout(() => {
      toastTimer = null;
      uiState.toastText = '';
      syncToastDom();
    }, 3400);
    syncToastDom();
  }

  function ensurePhoneStyle() {
    let style = DOC.getElementById(STYLE_ID);
    if (!style) {
      style = DOC.createElement('style');
      style.id = STYLE_ID;
      (DOC.head || DOC.documentElement).appendChild(style);
    }
    if (style.textContent !== PHONE_CSS) style.textContent = PHONE_CSS;
  }

  function getViewportMetrics() {
    let rawW = 0;
    let rawH = 0;
    let offsetLeft = 0;
    let offsetTop = 0;
    try {
      const vv = HOST.visualViewport;
      if (vv && Number(vv.width) > 0 && Number(vv.height) > 0) {
        rawW = Number(vv.width);
        rawH = Number(vv.height);
        offsetLeft = Number.isFinite(Number(vv.offsetLeft)) ? Number(vv.offsetLeft) : 0;
        offsetTop = Number.isFinite(Number(vv.offsetTop)) ? Number(vv.offsetTop) : 0;
      }
    } catch {}
    if (!rawW || !rawH) {
      try {
        const docEl = DOC.documentElement;
        rawW = Number(docEl?.clientWidth) || Number(HOST.innerWidth) || 390;
        rawH = Number(docEl?.clientHeight) || Number(HOST.innerHeight) || 660;
      } catch {
        rawW = 390;
        rawH = 660;
      }
    }
    const w = Math.max(240, Math.round(rawW));
    const h = Math.max(320, Math.round(rawH));
    let coarse = false;
    try {
      coarse = Boolean(HOST.matchMedia?.('(pointer: coarse)')?.matches);
    } catch {}
    const isCompact = w <= 768 || (coarse && w <= 900);
    return { left: Math.round(offsetLeft), top: Math.round(offsetTop), w, h, isCompact };
  }

  function syncOverlayViewport(rootEl = null) {
    const root = rootEl || DOC.getElementById(OVERLAY_ID);
    if (!root) return null;
    const vp = getViewportMetrics();
    const floatingCompare = !vp.isCompact && isFloatingCompareMode();
    root.classList.toggle('is-compact', vp.isCompact);
    root.classList.toggle('is-floating-compare', floatingCompare);
    root.setAttribute('aria-modal', String(!floatingCompare));
    if (root.style) {
      root.style.top = `${vp.top}px`;
      root.style.left = `${vp.left}px`;
      root.style.width = `${vp.w}px`;
      root.style.height = `${vp.h}px`;
      root.style.right = 'auto';
      root.style.bottom = 'auto';
    }
    return vp;
  }

  function handlePhoneEscape({ allowCloseAtHome = true } = {}) {
    if (!uiState.open) return false;
    // Layer 1: Modals & Drawers
    if (uiState.exportLogModalText) {
      uiState.exportLogModalText = '';
      renderPhone();
      return 'modal:export';
    }
    if (uiState.presetModalMode) {
      uiState.presetModalMode = '';
      uiState.presetModalText = '';
      renderPhone();
      return 'modal:preset';
    }
    if (uiState.presetEditorOpen) {
      uiState.presetEditorOpen = false;
      uiState.presetAdvancedOpen = false;
      renderPhone();
      return 'modal:presetEditor';
    }
    if (uiState.batchMode) {
      uiState.batchMode = false;
      uiState.batchSelectedIds.clear();
      renderPhone();
      return 'drawer:batch';
    }
    if (uiState.mediaComposerMode) {
      uiState.mediaComposerMode = '';
      renderPhone();
      return 'drawer:mediaComposer';
    }
    if (uiState.plusDrawerOpen || uiState.stickerTrayOpen) {
      uiState.plusDrawerOpen = false;
      uiState.stickerTrayOpen = false;
      renderPhone();
      return 'drawer:composer';
    }
    if (uiState.chatWallpaperOpenKey) {
      uiState.chatWallpaperOpenKey = '';
      renderPhone();
      return 'drawer:chatWallpaper';
    }
    if (uiState.settingsWallpaperOpen) {
      uiState.settingsWallpaperOpen = false;
      renderPhone();
      return 'drawer:settingsWallpaper';
    }
    if (uiState.managingGroup) {
      uiState.managingGroup = false;
      renderPhone();
      return 'drawer:groupManage';
    }
    if (uiState.editingContactId) {
      uiState.editingContactId = '';
      renderPhone();
      return 'drawer:contactEdit';
    }
    if (uiState.activeTab === 'forum' && uiState.forumMode === 'forum' && uiState.forumDrawerOpen) {
      uiState.forumDrawerOpen = false;
      renderPhone();
      return 'drawer:forumDrawer';
    }
    if (uiState.forumComposing) {
      uiState.forumComposing = false;
      renderPhone();
      return 'drawer:forumCompose';
    }
    if (uiState.momentComposing) {
      uiState.momentComposing = false;
      renderPhone();
      return 'drawer:momentCompose';
    }
    if (uiState.devDebugOpen) {
      uiState.devDebugOpen = false;
      renderPhone();
      return 'drawer:devDebug';
    }
    // Layer 2: Detail / Chat / Creation Subviews
    if (uiState.activeTab === 'messages' && uiState.creatingGroup) {
      uiState.creatingGroup = false;
      uiState.groupSelectedIds.clear();
      renderPhone();
      return 'view:createGroup';
    }
    if (uiState.activeTab === 'messages' && uiState.openChatKey) {
      uiState.openChatKey = '';
      uiState.pendingReplyTo = null;
      renderPhone();
      return 'view:chat';
    }
    if (uiState.activeTab === 'bounties' && uiState.creatingBounty) {
      uiState.creatingBounty = false;
      renderPhone();
      return 'view:createBounty';
    }
    if (uiState.activeTab === 'bounties' && uiState.selectedBountyId) {
      uiState.selectedBountyId = '';
      renderPhone();
      return 'view:bountyDetail';
    }
    // Layer 3: App Home -> Desktop
    if (uiState.activeTab !== 'home') {
      goHome();
      return 'app:home';
    }
    // Layer 4: Desktop -> Close Phone
    if (allowCloseAtHome) {
      closePhone();
      return 'phone:close';
    }
    return false;
  }

  function handlePhoneSwipeBackGesture({ startX = 0, endX = 0, startY = 0, endY = 0 } = {}) {
    if (!uiState.open) return false;
    const dx = Number(endX) - Number(startX);
    const dy = Number(endY) - Number(startY);
    if (!Number.isFinite(dx) || dx < 56 || Math.abs(dx) <= Math.abs(dy) * 1.35) return false;
    if (hasActiveTextSelection()) return false;
    return handlePhoneEscape({ allowCloseAtHome: false });
  }

  function ensureOverlayRoot() {
    ensurePhoneStyle();
    let root = DOC.getElementById(OVERLAY_ID);
    if (!root) {
      root = DOC.createElement('div');
      root.id = OVERLAY_ID;
      root.hidden = true;
      root.dataset.swipeIgnore = 'true';
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-modal', String(!isFloatingCompareMode()));
      root.setAttribute('aria-label', '以太通讯终端');
      root.addEventListener('click', event => {
        if (event.target === root && !root.classList.contains('is-floating-compare') && !isFloatingCompareMode()) {
          closePhone();
        }
      });
      let swipeStart = null;
      const onSwipeStart = ev => {
        const pt = ev?.touches?.[0] || ev;
        if (!pt || !Number.isFinite(pt.clientX)) return;
        swipeStart = { x: pt.clientX, y: pt.clientY || 0, ts: Date.now() };
      };
      const onSwipeEnd = ev => {
        if (!swipeStart) return;
        const pt = ev?.changedTouches?.[0] || ev;
        const start = swipeStart;
        swipeStart = null;
        if (!pt || !Number.isFinite(pt.clientX)) return;
        if (Date.now() - start.ts > 900) return;
        handlePhoneSwipeBackGesture({ startX: start.x, endX: pt.clientX, startY: start.y, endY: pt.clientY || 0 });
      };
      root.addEventListener('touchstart', onSwipeStart, { passive: true });
      root.addEventListener('touchend', onSwipeEnd, { passive: true });
      root.addEventListener('pointerdown', onSwipeStart);
      root.addEventListener('pointerup', onSwipeEnd);
      if (DOC.body) DOC.body.appendChild(root);
      else if (DOC.documentElement) DOC.documentElement.appendChild(root);
    }
    return root;
  }

  function openPhone(initialTab = '') {
    loadPhoneState();
    syncInventoryFromMvu();
    let targetTab = initialTab;
    if (targetTab === 'moments') {
      targetTab = 'forum';
      uiState.forumMode = 'moments';
    } else if (targetTab === 'forum') {
      uiState.forumMode = 'forum';
    }
    if (targetTab === 'gacha' && !isGachaEnabled()) {
      targetTab = 'home';
    }
    if (targetTab && ['home', 'messages', 'contacts', 'forum', 'bounties', 'gacha', 'wallpaper', 'settings'].includes(targetTab)) {
      uiState.activeTab = targetTab;
      if (targetTab === 'home') {
        uiState.openChatKey = '';
        uiState.creatingGroup = false;
        uiState.chatWallpaperOpenKey = '';
        uiState.selectedBountyId = '';
        uiState.creatingBounty = false;
      } else if (targetTab === 'bounties') {
        ensureBountiesForActiveWork();
      }
    }
    if (uiState.activeTab === 'gacha' && !isGachaEnabled()) {
      uiState.activeTab = 'home';
    }
    uiState.open = true;
    renderPhone();
    syncOverlayViewport();
  }

  function goHome() {
    uiState.activeTab = 'home';
    uiState.openChatKey = '';
    uiState.creatingGroup = false;
    uiState.managingGroup = false;
    uiState.chatWallpaperOpenKey = '';
    uiState.stickerTrayOpen = false;
    uiState.plusDrawerOpen = false;
    uiState.mediaComposerMode = '';
    uiState.pendingReplyTo = null;
    uiState.batchMode = false;
    uiState.batchSelectedIds.clear();
    uiState.selectedBountyId = '';
    uiState.creatingBounty = false;
    uiState.forumDrawerOpen = false;
    uiState.forumComposing = false;
    uiState.momentComposing = false;
    renderPhone();
  }

  function closePhone() {
    uiState.open = false;
    const root = DOC.getElementById(OVERLAY_ID);
    if (root) root.hidden = true;
    updateFloatingBallUi();
  }

  function togglePhone(tab = '') {
    if (uiState.open && (!tab || uiState.activeTab === tab)) closePhone();
    else openPhone(tab);
  }

  function openPhoneToChat(chatKey) {
    loadPhoneState();
    syncInventoryFromMvu();
    uiState.activeTab = 'messages';
    uiState.creatingGroup = false;
    uiState.chatWallpaperOpenKey = '';
    uiState.openChatKey = chatKey || '';
    if (chatKey) {
      const { isGroup, targetId } = resolveThreadByChatKey(chatKey);
      if (!isGroup && phoneState.chats[targetId]) phoneState.chats[targetId].unread = 0;
      if (isGroup && phoneState.groups[targetId]) phoneState.groups[targetId].unread = 0;
      savePhoneState();
    }
    uiState.open = true;
    dismissFloatingBallNotify();
    emitUnreadCountIfChanged();
    updateFloatingBallUi();
    renderPhone();
    syncOverlayViewport();
  }

  function openPhoneTransferTo(roleId, roleName = '') {
    loadPhoneState();
    syncInventoryFromMvu();
    const id = safeText(roleId).trim();
    if (!id || id === '__player__') {
      openPhone('messages');
      return false;
    }
    addContactInternal(id, { name: safeText(roleName).trim() || undefined, source: 'mvu' });
    uiState.activeTab = 'messages';
    uiState.creatingGroup = false;
    uiState.openChatKey = `dm:${id}`;
    uiState.mediaComposerMode = 'transfer';
    uiState.transferTargetRoleId = id;
    uiState.plusDrawerOpen = false;
    uiState.stickerTrayOpen = false;
    if (phoneState.chats[id]) phoneState.chats[id].unread = 0;
    savePhoneState();
    uiState.open = true;
    dismissFloatingBallNotify();
    updateFloatingBallUi();
    renderPhone();
    syncOverlayViewport();
    return true;
  }

  const tabScrollTops = new Map();
  let lastRenderedViewKey = '';

  function currentPhoneViewKey() {
    if (uiState.activeTab === 'home') return 'home';
    if (uiState.activeTab === 'messages') {
      if (uiState.openChatKey) return `chat:${uiState.openChatKey}`;
      if (uiState.creatingGroup) return 'messages:create';
      return 'messages:list';
    }
    if (uiState.activeTab === 'gacha') return `gacha:${uiState.gachaViewSubtab || 'pull'}`;
    return safeText(uiState.activeTab || 'home');
  }

  function renderPhone() {
    if (!phoneState) loadPhoneState();
    if (uiState.activeTab === 'gacha' && !isGachaEnabled()) {
      uiState.activeTab = 'home';
    }
    const root = ensureOverlayRoot();
    root.setAttribute('data-theme', phonePrefs.theme || 'dark');
    if (!uiState.open) {
      root.hidden = true;
      updateFloatingBallUi();
      return;
    }
    const viewKey = currentPhoneViewKey();
    const prevScroll = root.querySelector('.xbw-p-scroll');
    if (prevScroll && lastRenderedViewKey) {
      tabScrollTops.set(lastRenderedViewKey, Number(prevScroll.scrollTop || 0));
    }
    syncOverlayViewport(root);
    const stat = getLiveStatData();
    const workId = activeWorkId(stat);
    const workName = safeText(stat?.世界?.大版本 || workId.toUpperCase());
    const chap = activeChapter(stat);
    const storyTime = safeText(stat?.世界?.时间点 || currentGameTimeLabel(stat));
    const isHome = uiState.activeTab === 'home';
    const desktopMedia = isHome ? resolveWallpaperMedia('desktop') : null;

    const shell = el('div', `xbw-p-shell${uiState.pokeShaking ? ' is-poke-shake' : ''}${isHome ? ' is-home-screen' : ''}${desktopMedia?.candidates?.length ? ' has-home-wall' : ''}`);
    if (isHome) {
      shell.appendChild(buildWallpaperBackdropNode(desktopMedia, 'is-desktop'));
    }

    // Top Status Bar (use div rather than header to isolate from host global header CSS)
    const sb = el('div', 'xbw-p-statusbar');
    const sbLeft = el('div', 'xbw-p-sb-left');
    if (!isHome) {
      const homeBtn = el('button', 'xbw-p-icon-btn is-home-btn', '⌂ 桌面');
      homeBtn.type = 'button';
      homeBtn.title = '返回小手机桌面';
      homeBtn.setAttribute('aria-label', '返回桌面');
      homeBtn.addEventListener('click', goHome);
      sbLeft.appendChild(homeBtn);
    }
    sbLeft.appendChild(el('span', 'xbw-p-core-dot'));
    const titleWrap = el('div', 'xbw-p-title-wrap');
    titleWrap.appendChild(el('div', 'xbw-p-title', `以太通讯终端 · ${workName}`));
    titleWrap.appendChild(el('div', 'xbw-p-sub', `第${chap}章 · ${storyTime}${uiState.busyLabel ? ` · ${uiState.busyLabel}` : ''}`));
    sbLeft.appendChild(titleWrap);

    const sbActions = el('div', 'xbw-p-sb-actions');
    const syncCount = (phoneState.pendingAwakenings || []).filter(a => a && typeof a.injectedAtFloor !== 'number').length
      + (phoneState.pendingStorySync || []).filter(s => s && s.consumed !== true && typeof s.injectedAtFloor !== 'number').length;
    if (syncCount > 0) {
      const syncPill = el('button', 'xbw-p-icon-btn is-accent', `待同步 ${syncCount}`);
      syncPill.type = 'button';
      syncPill.title = '查看即将注入主线正文的终端与抽卡同步项';
      syncPill.addEventListener('click', () => {
        uiState.activeTab = 'settings';
        uiState.openChatKey = '';
        uiState.creatingGroup = false;
        uiState.chatWallpaperOpenKey = '';
        renderPhone();
      });
      sbActions.appendChild(syncPill);
    }
    const compareOn = isFloatingCompareMode();
    const compareBtn = el('button', `xbw-p-icon-btn xbw-p-compare-btn${compareOn ? ' is-accent' : ''}`, '悬浮对照');
    compareBtn.type = 'button';
    compareBtn.dataset.xbwAction = 'compare-toggle';
    compareBtn.setAttribute('aria-pressed', String(compareOn));
    compareBtn.title = '桌面端开关非模态悬浮对照模式（关闭全屏暗遮罩，边看正文边用小手机）';
    compareBtn.addEventListener('click', () => {
      setFloatingCompareMode(!isFloatingCompareMode());
      showToast(isFloatingCompareMode() ? '已开启桌面悬浮对照模式，可同时点击和滚动酒馆正文。' : '已切换回标准焦点模式。');
    });
    const themeBtn = el('button', 'xbw-p-icon-btn', phonePrefs.theme === 'light' ? '☀️' : '🌙');
    themeBtn.type = 'button';
    themeBtn.title = '切换深色/浅色主题';
    themeBtn.setAttribute('aria-label', '切换深色或浅色主题');
    themeBtn.addEventListener('click', () => {
      savePhonePrefs({ ...phonePrefs, theme: phonePrefs.theme === 'light' ? 'dark' : 'light' });
      hydrateMainlineCards(true);
      updateFloatingBallUi();
      renderPhone();
    });
    const closeBtn = el('button', 'xbw-p-icon-btn', '关闭');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', '关闭以太终端');
    closeBtn.addEventListener('click', closePhone);
    sbActions.append(compareBtn, themeBtn, closeBtn);
    sb.append(sbLeft, sbActions);
    shell.appendChild(sb);

    if (isStoryGenerating()) {
      const lockBanner = el('div', 'xbw-p-gen-lock-banner');
      lockBanner.appendChild(el('span', '', '⏳ 主线生成中：已锁定删除、撤回、转账确认与委托结算操作'));
      lockBanner.appendChild(el('span', 'xbw-p-pill is-warn', '防误触保护'));
      shell.appendChild(lockBanner);
    }

    if (uiState.toastText) {
      shell.appendChild(el('div', `xbw-p-toast${uiState.toastError ? ' is-err' : ''}`, uiState.toastText));
    }

    // Export <xbw_log> inline modal
    if (uiState.exportLogModalText) {
      const expCard = el('div', 'xbw-p-card is-highlight xbw-p-modal-sheet');
      expCard.style.margin = '10px';
      expCard.appendChild(el('div', 'xbw-p-sec-head', '标准 <xbw_log> 通讯记录导出'));
      const ta = el('textarea');
      ta.value = uiState.exportLogModalText;
      ta.rows = 6;
      ta.readOnly = true;
      const expRow = el('div', 'xbw-p-row-wrap');
      const cpBtn = el('button', 'xbw-p-icon-btn is-accent', '复制记录');
      cpBtn.type = 'button';
      cpBtn.addEventListener('click', async () => {
        try {
          await HOST.navigator?.clipboard?.writeText?.(uiState.exportLogModalText);
          showToast('已复制 <xbw_log> 记录到剪贴板！');
        } catch {
          showToast('请长按或全选下方文本框手动复制。');
        }
      });
      const clBtn = el('button', 'xbw-p-icon-btn', '关闭导出');
      clBtn.type = 'button';
      clBtn.addEventListener('click', () => { uiState.exportLogModalText = ''; renderPhone(); });
      expRow.append(cpBtn, clBtn);
      expCard.append(ta, expRow);
      shell.appendChild(expCard);
    }

    // Prompt Preset JSON Import/Export & Last LLM Raw Response Debug Modal
    if (uiState.presetModalMode) {
      const mCard = el('div', 'xbw-p-card is-highlight xbw-p-modal-sheet');
      mCard.style.margin = '10px';
      const titleMap = {
        export: '导出小手机提示词预设 JSON',
        import: '导入预设 JSON（兼容本终端预设 & 酒馆 Chat Completion 预设）',
        debug: '最近一次终端 AI 原始返回诊断',
      };
      mCard.appendChild(el('div', 'xbw-p-sec-head', titleMap[uiState.presetModalMode] || '预设工具'));
      const mTa = el('textarea');
      mTa.rows = 7;
      mTa.value = uiState.presetModalText || '';
      mTa.readOnly = uiState.presetModalMode !== 'import';
      if (uiState.presetModalMode === 'import') {
        mTa.placeholder = '粘贴本终端导出的预设 JSON，或直接粘贴 SillyTavern 酒馆导出的预设 JSON…';
        mTa.addEventListener('input', () => { uiState.presetModalText = mTa.value; });
      }
      const mRow = el('div', 'xbw-p-row-wrap');
      if (uiState.presetModalMode === 'import') {
        const doImpBtn = el('button', 'xbw-p-icon-btn is-accent', '解析并导入为新预设');
        doImpBtn.type = 'button';
        doImpBtn.addEventListener('click', () => {
          try {
            const imported = importPromptPresetJson(mTa.value);
            uiState.presetModalMode = '';
            uiState.presetModalText = '';
            uiState.presetDraftName = imported.name;
            showToast(`已导入预设「${imported.name}」（共 ${imported.prompts.length} 个提示词块）！`);
            renderPhone();
          } catch (err) {
            showToast(`导入失败：${err?.message || err}`, true);
          }
        });
        mRow.appendChild(doImpBtn);
      } else {
        const cpBtn = el('button', 'xbw-p-icon-btn is-accent', '复制内容');
        cpBtn.type = 'button';
        cpBtn.addEventListener('click', async () => {
          try {
            await HOST.navigator?.clipboard?.writeText?.(mTa.value);
            showToast('已复制到剪贴板！');
          } catch {
            showToast('请长按或全选文本框手动复制。');
          }
        });
        mRow.appendChild(cpBtn);
      }
      const closeMBtn = el('button', 'xbw-p-icon-btn', '关闭');
      closeMBtn.type = 'button';
      closeMBtn.addEventListener('click', () => {
        uiState.presetModalMode = '';
        uiState.presetModalText = '';
        renderPhone();
      });
      mRow.appendChild(closeMBtn);
      mCard.append(mTa, mRow);
      shell.appendChild(mCard);
    }

    // Main Body
    const body = el('main', 'xbw-p-body');
    try {
      if (uiState.activeTab === 'home') renderHomeTab(body);
      else if (uiState.activeTab === 'messages') renderMessagesTab(body);
      else if (uiState.activeTab === 'contacts') renderContactsTab(body);
      else if (uiState.activeTab === 'forum') renderForumTab(body);
      else if (uiState.activeTab === 'bounties') renderBountiesTab(body);
      else if (uiState.activeTab === 'gacha') renderGachaTab(body);
      else if (uiState.activeTab === 'wallpaper') renderWallpaperTab(body);
      else renderSettingsTab(body);
    } catch (err) {
      const errCard = el('div', 'xbw-p-scroll');
      errCard.appendChild(el('div', 'xbw-p-card', `页面渲染异常：${safeText(err?.message || err)}`));
      body.appendChild(errCard);
    }
    shell.appendChild(body);

    // Lightweight Home Gesture / Back-to-Desktop Bar (omitted on Home Screen and DM/Group/Bounty subviews)
    const inSubView = (uiState.activeTab === 'messages' && Boolean(uiState.openChatKey || uiState.creatingGroup))
      || (uiState.activeTab === 'bounties' && Boolean(uiState.selectedBountyId || uiState.creatingBounty));
    if (!isHome && !inSubView) {
      const nav = el('nav', 'xbw-p-nav is-home-bar');
      nav.setAttribute('aria-label', '返回桌面导航');
      const homePill = el('button', 'xbw-p-home-pill');
      homePill.type = 'button';
      homePill.setAttribute('aria-label', '返回桌面');
      homePill.append(
        el('span', 'xbw-p-home-bar-line'),
        el('span', 'xbw-p-home-pill-label', '⌂ 返回桌面'),
      );
      homePill.addEventListener('click', goHome);
      nav.appendChild(homePill);
      shell.appendChild(nav);
    }

    root.replaceChildren(shell);
    root.hidden = false;
    const nextScroll = root.querySelector('.xbw-p-scroll');
    if (nextScroll) {
      nextScroll.addEventListener('scroll', () => {
        tabScrollTops.set(viewKey, Number(nextScroll.scrollTop || 0));
      }, { passive: true });
      if (viewKey === lastRenderedViewKey && !viewKey.startsWith('chat:')) {
        const savedTop = Number(tabScrollTops.get(viewKey) || 0);
        if (savedTop > 0) {
          nextScroll.scrollTop = savedTop;
          const restore = () => {
            if (nextScroll.parentNode) nextScroll.scrollTop = savedTop;
          };
          if (typeof HOST.requestAnimationFrame === 'function') HOST.requestAnimationFrame(restore);
          else HOST.setTimeout(restore, 0);
        }
      }
    }
    lastRenderedViewKey = viewKey;
    updateFloatingBallUi();
  }

  function formatShortContactSubtitle(rawText, fallback = '以太通讯联系人') {
    const s = safeText(rawText).replace(/\s+/g, ' ').trim();
    if (!s) return fallback;
    const firstSentence = s.split(/[。！？!?\n]/)[0].trim();
    if (!firstSentence) return fallback;
    return firstSentence.length > 28 ? `${firstSentence.slice(0, 28)}…` : firstSentence;
  }

  /** Shared Wallpaper Editor for Home Desktop, Settings Shortcut, and Per-Chat Streams. */
  function buildWallpaperEditorCard({ scope = 'desktop', chatKey = '', contact = null, group = null, onClose = null } = {}) {
    const isChat = scope === 'chat';
    const cur = isChat ? getChatWallpaper(chatKey) : getDesktopWallpaper();
    const media = resolveWallpaperMedia(scope, chatKey);
    const card = el('div', 'xbw-p-card xbw-p-wall-editor');

    const head = el('div', 'xbw-p-row');
    const titleText = isChat
      ? `会话专属壁纸 · ${group ? group.name : (contact?.name || chatKey)}`
      : '桌面壁纸自定义';
    head.appendChild(el('div', 'xbw-p-sec-head', titleText));
    const headBtns = el('div', 'xbw-p-row-actions');
    const resetBtn = el('button', 'xbw-p-icon-btn is-compact-act', isChat ? '清除/恢复默认' : '恢复默认');
    resetBtn.type = 'button';
    resetBtn.addEventListener('click', () => {
      const res = isChat ? clearChatWallpaper(chatKey) : resetDesktopWallpaper();
      if (!res.ok) {
        showToast(res.error || '恢复默认壁纸失败', true);
        return;
      }
      showToast(isChat ? '已恢复默认聊天背景。' : '已恢复默认黑曜石桌面壁纸。');
      renderPhone();
    });
    headBtns.appendChild(resetBtn);
    if (typeof onClose === 'function') {
      const closeEditorBtn = el('button', 'xbw-p-icon-btn is-compact-act', '收起');
      closeEditorBtn.type = 'button';
      closeEditorBtn.addEventListener('click', onClose);
      headBtns.appendChild(closeEditorBtn);
    }
    head.appendChild(headBtns);
    card.appendChild(head);

    const preview = el('div', 'xbw-p-wall-preview');
    const previewBackdrop = buildWallpaperBackdropNode(media, 'is-preview');
    const previewMeta = el('div', 'xbw-p-wall-preview-meta');
    previewMeta.append(
      el('div', 'xbw-p-wall-preview-name', `当前：${media.label}`),
      el('div', 'xbw-p-wall-preview-sub', `暗度 ${cur.dim}% · 模糊 ${cur.blur}px`),
    );
    preview.append(previewBackdrop, previewMeta);
    card.appendChild(preview);

    const applySpec = (nextSpec, okMsg = '') => {
      const res = isChat ? saveChatWallpaper(chatKey, nextSpec) : saveDesktopWallpaper(nextSpec);
      if (!res.ok) {
        showToast(res.error || '壁纸保存失败', true);
        return res;
      }
      if (okMsg) showToast(okMsg);
      renderPhone();
      return res;
    };

    if (isChat && !group && contact) {
      const portraitCandidates = resolveCharacterPortraitCandidates(contact.id, contact.name);
      const charRow = el('div', 'xbw-p-row-wrap');
      const useCharBtn = el(
        'button',
        `xbw-p-icon-btn${cur.mode === 'avatar' ? ' is-accent' : ''}`,
        '🖼️ 使用该角色立绘/头像',
      );
      useCharBtn.type = 'button';
      useCharBtn.disabled = portraitCandidates.length === 0;
      useCharBtn.title = portraitCandidates.length
        ? `将 ${contact.name} 的立绘或头像设为本会话专属背景`
        : '当前联系人暂无可用的立绘或头像资源';
      useCharBtn.addEventListener('click', () => {
        applySpec({ ...cur, mode: 'avatar', presetId: '', url: '', dataUrl: '' }, `已设置「${contact.name}」立绘/头像为本会话背景！`);
      });
      charRow.appendChild(useCharBtn);
      card.appendChild(charRow);
    }

    card.appendChild(el('div', 'xbw-p-muted', '内置精选预设（点击即生效）：'));
    const presetGrid = el('div', 'xbw-p-wall-presets');
    PHONE_WALLPAPER_PRESETS.forEach(p => {
      const isSelected = (p.id === 'default' && cur.mode === 'default')
        || (cur.mode === 'preset' && cur.presetId === p.id);
      const tile = el('button', `xbw-p-wall-preset${isSelected ? ' is-active' : ''}`);
      tile.type = 'button';
      tile.title = p.label;
      const thumb = el('span', `xbw-p-wall-thumb${p.url ? '' : ' is-obsidian'}`);
      if (p.url) {
        const img = el('img');
        img.src = resolvePhoneMediaSrc(p.url);
        img.alt = p.short;
        img.loading = 'lazy';
        img.decoding = 'async';
        img.referrerPolicy = 'no-referrer';
        img.addEventListener('error', () => {
          img.remove();
          thumb.classList?.add?.('is-obsidian');
        }, { once: true });
        thumb.appendChild(img);
      }
      tile.append(thumb, el('span', 'xbw-p-wall-preset-name', p.short));
      tile.addEventListener('click', () => {
        if (p.id === 'default') {
          applySpec({ ...cur, mode: 'default', presetId: 'default', url: '', dataUrl: '' }, '已切回默认黑曜石以太背景。');
        } else {
          applySpec({ ...cur, mode: 'preset', presetId: p.id, url: p.url, dataUrl: '' }, `已切换壁纸：${p.short}`);
        }
      });
      presetGrid.appendChild(tile);
    });
    card.appendChild(presetGrid);

    const urlRow = el('div', 'xbw-p-inline-row');
    const urlIn = el('input');
    urlIn.type = 'text';
    urlIn.placeholder = isChat ? '自定义聊天背景外链 URL（https://...）' : '自定义桌面壁纸外链 URL（https://...）';
    urlIn.value = cur.mode === 'url' ? cur.url : '';
    const applyUrlBtn = el('button', 'xbw-p-icon-btn is-accent', '应用外链');
    applyUrlBtn.type = 'button';
    applyUrlBtn.addEventListener('click', () => {
      const cleanUrl = sanitizeAssetUrl(urlIn.value);
      if (!cleanUrl) {
        showToast('请输入合法的 http(s):// 或站内 / 图片链接。', true);
        return;
      }
      applySpec({ ...cur, mode: 'url', presetId: '', url: cleanUrl, dataUrl: '' }, '已应用自定义外链壁纸！');
    });
    urlRow.append(urlIn, applyUrlBtn);
    card.appendChild(urlRow);

    const upRow = el('div', 'xbw-p-row-wrap');
    const fileIn = el('input');
    fileIn.type = 'file';
    fileIn.accept = 'image/*';
    fileIn.hidden = true;
    const uploadBtn = el('button', 'xbw-p-icon-btn', '📁 上传本地图片（压缩 ≤720px）');
    uploadBtn.type = 'button';
    uploadBtn.addEventListener('click', () => fileIn.click());
    fileIn.addEventListener('change', async () => {
      const file = fileIn.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await compressImageFileToDataUrl(file, 720);
        applySpec({ ...cur, mode: 'upload', presetId: '', url: '', dataUrl }, '本地图片已压缩并保存！');
      } catch (err) {
        showToast(err?.message || '本地图片读取失败', true);
      } finally {
        fileIn.value = '';
      }
    });
    upRow.append(fileIn, uploadBtn);
    card.appendChild(upRow);

    const makeSliderRow = (label, min, max, step, value, unit, onSlide) => {
      const wrap = el('div', 'xbw-p-wall-slider-row');
      const lbl = el('span', 'xbw-p-muted', `${label}：`);
      const valSpan = el('span', 'xbw-p-wall-slider-val', `${value}${unit}`);
      const range = el('input', 'xbw-p-wall-range');
      range.type = 'range';
      range.min = String(min);
      range.max = String(max);
      range.step = String(step);
      range.value = String(value);
      range.setAttribute('aria-label', label);
      const handle = () => {
        const num = clamp(Math.round(Number(range.value)), min, max);
        valSpan.textContent = `${num}${unit}`;
        onSlide(num);
      };
      range.addEventListener('input', handle);
      range.addEventListener('change', handle);
      wrap.append(lbl, range, valSpan);
      return wrap;
    };

    const syncLiveLayerAdjust = (nextDim, nextBlur) => {
      const latest = isChat ? getChatWallpaper(chatKey) : getDesktopWallpaper();
      const updated = { ...latest, dim: nextDim, blur: nextBlur };
      const res = isChat ? saveChatWallpaper(chatKey, updated) : saveDesktopWallpaper(updated);
      if (!res.ok) {
        showToast(res.error || '壁纸参数保存失败', true);
        return;
      }
      applyWallpaperNodeVisuals(previewBackdrop, nextDim, nextBlur);
      const subEl = previewMeta.querySelector?.('.xbw-p-wall-preview-sub');
      if (subEl) subEl.textContent = `暗度 ${nextDim}% · 模糊 ${nextBlur}px`;
      const root = DOC.getElementById(OVERLAY_ID);
      const liveLayer = isChat
        ? root?.querySelector?.('.xbw-p-chat-stage .xbw-p-wall-layer.is-chat')
        : root?.querySelector?.('.xbw-p-shell .xbw-p-wall-layer.is-desktop');
      applyWallpaperNodeVisuals(liveLayer, nextDim, nextBlur);
    };

    card.append(
      makeSliderRow('遮罩暗度', 0, 88, 4, cur.dim, '%', d => {
        const latest = isChat ? getChatWallpaper(chatKey) : getDesktopWallpaper();
        syncLiveLayerAdjust(d, latest.blur);
      }),
      makeSliderRow('背景模糊', 0, 16, 1, cur.blur, 'px', b => {
        const latest = isChat ? getChatWallpaper(chatKey) : getDesktopWallpaper();
        syncLiveLayerAdjust(latest.dim, b);
      }),
    );

    return card;
  }

  // ---- HOME SCREEN (Real Smartphone OS Desktop + Widget + 6 App Icons) ----
  function renderHomeTab(container) {
    const scroll = el('div', 'xbw-p-scroll xbw-p-home-scroll');
    const stat = getLiveStatData();
    const workId = activeWorkId(stat);
    const workName = safeText(stat?.世界?.大版本 || workId.toUpperCase());
    const chap = activeChapter(stat);
    const storyTime = safeText(stat?.世界?.时间点 || currentGameTimeLabel(stat));
    const place = safeText(stat?.世界?.当前区域 || stat?.世界?.当前地点 || stat?.世界?.位置 || '').trim();
    const gachaOn = isGachaEnabled();
    const unread = totalUnreadCount();
    const contactCount = Object.keys(phoneState.contacts || {}).length;
    const shards = gachaOn ? getLiveOriginShards(stat) : 0;
    const bountySummary = gachaOn ? getUnclaimedMilestoneSummary(stat) : { count: 0 };
    const { bState } = ensureBountiesForActiveWork();
    const activeBountyCount = (bState.active || []).length;
    const poolBountyCount = (bState.pool || []).length;
    const syncCount = (phoneState.pendingAwakenings || []).filter(a => a && typeof a.injectedAtFloor !== 'number').length
      + (phoneState.pendingStorySync || []).filter(s => s && s.consumed !== true && typeof s.injectedAtFloor !== 'number').length;

    const widget = el('section', 'xbw-p-home-widget');
    widget.setAttribute('aria-label', '世界状态概览');
    const wTop = el('div', 'xbw-p-home-w-top');
    const timeCol = el('div', 'xbw-p-home-w-timecol');
    timeCol.appendChild(el('div', 'xbw-p-home-clock', storyTime));
    if (place) timeCol.appendChild(el('div', 'xbw-p-home-loc', `📍 ${place}`));
    const workChip = el('span', 'xbw-p-pill is-ok', `${workName} · 第${chap}章`);
    wTop.append(timeCol, workChip);

    const wChips = el('div', 'xbw-p-home-w-chips');
    const mkChip = (txt, cls, tabId, subtab = '') => {
      const b = el('button', `xbw-p-pill${cls ? ` ${cls}` : ''}`, txt);
      b.type = 'button';
      b.addEventListener('click', () => {
        uiState.activeTab = tabId;
        if (tabId === 'gacha' && subtab) uiState.gachaViewSubtab = subtab;
        if (tabId !== 'messages') {
          uiState.openChatKey = '';
          uiState.creatingGroup = false;
        }
        renderPhone();
      });
      return b;
    };
    wChips.appendChild(mkChip(`熟人 ${contactCount} 人`, '', 'contacts'));
    if (unread > 0) wChips.appendChild(mkChip(`未读消息 ${unread}`, 'is-warn', 'messages'));
    if (activeBountyCount > 0) wChips.appendChild(mkChip(`进行中委托 ${activeBountyCount}`, 'is-warn', 'bounties'));
    else wChips.appendChild(mkChip(`可接委托 ${poolBountyCount}`, '', 'bounties'));
    if (gachaOn) {
      const crystalSum = Object.values(getLiveCrystalStocks(stat)).reduce((a, b) => a + b, 0);
      wChips.appendChild(mkChip(crystalSum > 0 ? `水晶 ${crystalSum} · 碎片 ${shards}` : `起源碎片 ${shards}`, '', 'gacha', 'pull'));
      if (bountySummary.claimedCount > 0) wChips.appendChild(mkChip(`里程碑 ${bountySummary.claimedCount}`, 'is-ok', 'gacha', 'bounties'));
    }
    if (syncCount > 0) wChips.appendChild(mkChip(`待同步 ${syncCount} 项`, 'is-ok', 'settings'));
    else wChips.appendChild(el('span', 'xbw-p-pill', '0008 同步就绪'));

    widget.append(wTop, wChips);
    scroll.appendChild(widget);

    const homeApps = gachaOn ? PHONE_HOME_APPS : PHONE_HOME_APPS.filter(a => a.id !== 'gacha');
    const gridClass = homeApps.length === 5
      ? ' is-five-apps'
      : (homeApps.length === 7 ? ' is-seven-apps' : '');
    const grid = el('nav', `xbw-p-app-grid${gridClass}`);
    grid.setAttribute('aria-label', '终端应用桌面');
    homeApps.forEach(app => {
      const tile = el('button', `xbw-p-app-tile ${app.accent}`);
      tile.type = 'button';
      tile.dataset.appId = app.id;
      tile.title = `${app.label} · ${app.sub}`;
      const icoBox = el('span', 'xbw-p-app-icon');
      icoBox.appendChild(buildAppIconSvg(app.id));
      if (app.id === 'messages' && unread > 0) {
        icoBox.appendChild(el('span', 'xbw-p-app-badge', unread > 99 ? '99+' : String(unread)));
      } else if (app.id === 'bounties' && activeBountyCount > 0) {
        icoBox.appendChild(el('span', 'xbw-p-app-badge', activeBountyCount > 99 ? '99+' : String(activeBountyCount)));
      } else if (gachaOn && app.id === 'gacha' && bountySummary.count > 0) {
        icoBox.appendChild(el('span', 'xbw-p-app-badge is-milestone', bountySummary.count > 99 ? '99+' : String(bountySummary.count)));
      }
      tile.append(icoBox, el('span', 'xbw-p-app-label', app.label));
      tile.addEventListener('click', () => {
        uiState.activeTab = app.id;
        if (app.id !== 'messages') {
          uiState.openChatKey = '';
          uiState.creatingGroup = false;
        }
        renderPhone();
      });
      grid.appendChild(tile);
    });
    scroll.appendChild(grid);

    const desktopMedia = resolveWallpaperMedia('desktop');
    const wallBar = el('div', 'xbw-p-home-footer');
    wallBar.appendChild(el('span', 'xbw-p-home-wall-tag', `🖼️ ${desktopMedia.label}`));
    const wallGo = el('button', 'xbw-p-icon-btn is-compact-act', '换壁纸');
    wallGo.type = 'button';
    wallGo.addEventListener('click', () => {
      uiState.activeTab = 'wallpaper';
      renderPhone();
    });
    wallBar.appendChild(wallGo);
    scroll.appendChild(wallBar);
    container.appendChild(scroll);
  }

  // ---- TAB WALLPAPER: DESKTOP WALLPAPER STUDIO ----
  function renderWallpaperTab(container) {
    const scroll = el('div', 'xbw-p-scroll');
    scroll.appendChild(buildWallpaperEditorCard({ scope: 'desktop' }));
    container.appendChild(scroll);
  }

  // ---- TAB 1: MESSAGES (QQ/Feixun Flat Inbox, Create Group, 1-on-1 DM & Group Chat) ----
  function renderMessagesTab(container) {
    if (uiState.creatingGroup) {
      renderCreateGroupView(container);
      return;
    }
    if (uiState.openChatKey) {
      renderConversationView(container, uiState.openChatKey);
      return;
    }
    const scroll = el('div', 'xbw-p-scroll is-flush');
    const toolbar = el('div', 'xbw-p-flush-bar');
    const filters = el('div', 'xbw-p-row-actions');
    [['all', '全部'], ['dm', '私聊'], ['group', '群聊']].forEach(([f, label]) => {
      const b = el('button', `xbw-p-icon-btn is-compact-act${uiState.msgFilter === f ? ' is-accent' : ''}`, label);
      b.type = 'button';
      b.addEventListener('click', () => { uiState.msgFilter = f; renderPhone(); });
      filters.appendChild(b);
    });
    const acts = el('div', 'xbw-p-row-actions');
    const incomingBtn = el('button', 'xbw-p-icon-btn is-compact-act', '查收来信');
    incomingBtn.type = 'button';
    incomingBtn.disabled = Boolean(uiState.busyLabel);
    incomingBtn.title = '根据最新主线正文让已添加的熟人发来一条动态私信';
    incomingBtn.addEventListener('click', async () => {
      if (!Object.keys(phoneState.contacts || {}).length) {
        showToast('请先在「通讯录」添加至少 1 位联系人。', true);
        return;
      }
      uiState.busyLabel = '接收来信中…';
      renderPhone();
      try {
        const res = await triggerIncomingStoryMessage({ manual: true });
        if (res?.targetId) {
          showToast('已收到最新剧情来信。');
        } else {
          showToast(
            res?.skippedReason || '当前已添加的熟人都在你身边（或暂无法联络），暂无远方来信；如需互动请直接点开私聊',
            true,
          );
        }
      } catch (err) {
        showToast(`来信生成失败：${err.message}`, true);
      } finally {
        uiState.busyLabel = '';
        renderPhone();
      }
    });
    const newGrpBtn = el('button', 'xbw-p-icon-btn is-compact-act is-accent', '+ 建群');
    newGrpBtn.type = 'button';
    newGrpBtn.addEventListener('click', () => {
      uiState.creatingGroup = true;
      uiState.groupSelectedIds = new Set();
      renderPhone();
    });
    acts.append(incomingBtn, newGrpBtn);
    toolbar.append(filters, acts);
    scroll.appendChild(toolbar);

    const rows = [];
    if (uiState.msgFilter !== 'group') {
      Object.values(phoneState.contacts || {}).filter(c => c?.id && !isSecondaryGuestFormId(c.id)).forEach(c => {
        const chat = phoneState.chats[c.id] || { messages: [], unread: 0, lastActive: c.addedAt || 0 };
        const last = chat.messages?.[chat.messages.length - 1];
        const preview = last ? formatMessagePreview(last) : '';
        rows.push({
          key: `dm:${c.id}`,
          kind: 'dm',
          id: c.id,
          name: c.name,
          sub: last ? `${last.sender === 'user' ? '我: ' : ''}${preview}` : formatShortContactSubtitle(c.identity, '点击开始发消息'),
          time: last?.time || '',
          unread: Number(chat.unread || 0),
          lastActive: Number(chat.lastActive || c.addedAt || 0),
          workId: c.workId,
        });
      });
    }
    if (uiState.msgFilter !== 'dm') {
      Object.values(phoneState.groups || {}).forEach(g => {
        const last = g.messages?.[g.messages.length - 1];
        const preview = last ? formatMessagePreview(last) : '';
        rows.push({
          key: `group:${g.id}`,
          kind: 'group',
          id: g.id,
          name: `${g.name} (${g.memberIds?.length || 0}人)`,
          sub: last ? `${last.sender === 'user' ? '我' : last.senderName}: ${preview}` : '群聊已建立，发句话开场吧',
          time: last?.time || '',
          unread: Number(g.unread || 0),
          lastActive: Number(g.lastActive || 0),
          workId: activeWorkId(),
        });
      });
    }
    rows.sort((a, b) => (b.unread - a.unread) || (b.lastActive - a.lastActive));

    if (!rows.length) {
      const pad = el('div', 'xbw-p-flush-pad');
      const empty = el('div', 'xbw-p-card is-highlight');
      empty.appendChild(el('div', 'xbw-p-item-name', '还没有聊天会话'));
      const gachaOn = isGachaEnabled();
      empty.appendChild(el(
        'div',
        'xbw-p-muted',
        gachaOn
          ? '去「通讯录」一键添加当前剧情中已经认识的同伴，或去「同调」抽一位稀有异刃，就能发消息、斗表情包和建群聊啦！'
          : '去「通讯录」一键添加当前剧情中已经认识的同伴，就能发消息、斗表情包和建群聊啦！',
      ));
      const goRow = el('div', 'xbw-p-row-wrap');
      const goContacts = el('button', 'xbw-p-icon-btn is-accent', '前往通讯录添加联系人');
      goContacts.type = 'button';
      goContacts.addEventListener('click', () => { uiState.activeTab = 'contacts'; renderPhone(); });
      goRow.appendChild(goContacts);
      if (gachaOn) {
        const goGacha = el('button', 'xbw-p-icon-btn is-gold', '前往核心同调抽卡');
        goGacha.type = 'button';
        goGacha.addEventListener('click', () => { uiState.activeTab = 'gacha'; renderPhone(); });
        goRow.appendChild(goGacha);
      }
      empty.appendChild(goRow);
      pad.appendChild(empty);
      scroll.appendChild(pad);
    } else {
      const listWrap = el('div', 'xbw-p-flush-group');
      rows.forEach(item => {
        const btn = el('button', 'xbw-p-list-item');
        btn.type = 'button';
        const avWrap = el('div', 'xbw-p-avatar-wrap');
        avWrap.appendChild(buildAvatarNode(item.kind === 'dm' ? item.id : `GRP_${item.id}`, item.kind === 'dm' ? item.name : '群', '', item.workId));
        if (item.unread > 0) {
          avWrap.appendChild(el('span', 'xbw-p-avatar-unread', item.unread > 99 ? '99+' : String(item.unread)));
        }
        btn.appendChild(avWrap);
        const main = el('div', 'xbw-p-item-main');
        const head = el('div', 'xbw-p-row');
        head.appendChild(el('div', 'xbw-p-item-name', item.name));
        if (item.time) head.appendChild(el('span', 'xbw-p-item-time', item.time));
        main.append(head, el('div', 'xbw-p-item-preview', item.sub));
        btn.appendChild(main);
        btn.addEventListener('click', () => {
          uiState.openChatKey = item.key;
          uiState.stickerTrayOpen = false;
          uiState.plusDrawerOpen = false;
          uiState.mediaComposerMode = '';
          uiState.pendingReplyTo = null;
          uiState.batchMode = false;
          uiState.batchSelectedIds.clear();
          if (item.kind === 'dm' && phoneState.chats[item.id]) phoneState.chats[item.id].unread = 0;
          if (item.kind === 'group' && phoneState.groups[item.id]) phoneState.groups[item.id].unread = 0;
          savePhoneState();
          renderPhone();
        });
        listWrap.appendChild(btn);
      });
      scroll.appendChild(listWrap);
    }
    container.appendChild(scroll);
  }

  function renderCreateGroupView(container) {
    const scroll = el('div', 'xbw-p-scroll');
    const head = el('div', 'xbw-p-row');
    const back = el('button', 'xbw-p-icon-btn', '← 返回');
    back.type = 'button';
    back.addEventListener('click', () => { uiState.creatingGroup = false; renderPhone(); });
    head.append(back, el('strong', '', '创建新群聊'));
    scroll.appendChild(head);

    const card = el('div', 'xbw-p-card');
    const work = activeWorkId();
    const defaultNames = {
      xb2: '阿尔斯特打捞与冒险小队', xb1: '巨神界远征互助群', xb3: '衔尾蛇秘密频道',
      xbx: 'NLA 布莱德摸鱼群', torna: '伊拉佣兵与护卫队', fc: '巨神肩复兴小组', fr: '9号营地自由频道',
    };
    const nameInput = el('input');
    nameInput.type = 'text';
    nameInput.placeholder = '输入群聊名称…';
    nameInput.value = defaultNames[work] || '以太通讯群聊';
    card.append(el('div', 'xbw-p-sec-head', '群聊名称'), nameInput);

    const contacts = Object.values(phoneState.contacts || {}).filter(c => c?.id && !isSecondaryGuestFormId(c.id));
    card.appendChild(el('div', 'xbw-p-sec-head', `选择群成员（已选 ${uiState.groupSelectedIds.size} 人，至少选 2 人）`));
    if (contacts.length < 2) {
      card.appendChild(el('div', 'xbw-p-muted', '当前已添加联系人不足 2 人，请先在「通讯录」添加更多角色。'));
    } else {
      contacts.forEach(c => {
        const selected = uiState.groupSelectedIds.has(c.id);
        const row = el('button', 'xbw-p-list-item');
        row.type = 'button';
        row.style.borderColor = selected ? '#34d399' : '';
        row.appendChild(buildAvatarNode(c.id, c.name, 'is-sm', c.workId));
        const info = el('div', 'xbw-p-item-main');
        info.append(el('div', 'xbw-p-item-name', c.name), el('div', 'xbw-p-muted', c.identity));
        row.append(info, el('span', `xbw-p-pill${selected ? ' is-ok' : ''}`, selected ? '已选' : '选择'));
        row.addEventListener('click', () => {
          if (uiState.groupSelectedIds.has(c.id)) uiState.groupSelectedIds.delete(c.id);
          else uiState.groupSelectedIds.add(c.id);
          renderPhone();
        });
        card.appendChild(row);
      });
    }

    const createBtn = el('button', 'xbw-p-icon-btn is-accent', '立即创建群聊');
    createBtn.type = 'button';
    createBtn.disabled = uiState.groupSelectedIds.size < 2;
    createBtn.addEventListener('click', () => {
      const gid = uid('grp');
      const gname = safeText(nameInput.value).trim() || defaultNames[work] || '以太通讯群聊';
      const memberIds = [...uiState.groupSelectedIds];
      const grp = {
        id: gid,
        name: gname,
        memberIds,
        messages: [],
        unread: 0,
        lastActive: Date.now(),
      };
      appendThreadMessage(grp, {
        id: uid('sys'),
        sender: memberIds[0],
        senderName: phoneState.contacts[memberIds[0]]?.name || '成员',
        text: `群聊「${gname}」建好啦！大家有事随时在群里喊一声。[sticker:全员集结]`,
      });
      phoneState.groups[gid] = grp;
      savePhoneState();
      uiState.creatingGroup = false;
      uiState.openChatKey = `group:${gid}`;
      showToast(`群聊「${gname}」已创建。`);
      renderPhone();
    });
    card.appendChild(createBtn);
    scroll.appendChild(card);
    container.appendChild(scroll);
  }

  function renderConversationView(container, chatKey) {
    const { isGroup, targetId, thread, contact, group } = resolveThreadByChatKey(chatKey);
    if (!thread || (!isGroup && !contact)) {
      uiState.openChatKey = '';
      renderPhone();
      return;
    }
    ensureThreadSeqIds(thread);
    const stat = getLiveStatData();
    const playerName = getPlayerDisplayName(stat);

    // Header
    const head = el('div', 'xbw-p-chat-head');
    const headMain = el('div', 'xbw-p-chat-head-main');
    const backBtn = el('button', 'xbw-p-icon-btn', '←');
    backBtn.type = 'button';
    backBtn.setAttribute('aria-label', '返回消息列表');
    backBtn.addEventListener('click', () => {
      uiState.openChatKey = '';
      uiState.chatWallpaperOpenKey = '';
      uiState.stickerTrayOpen = false;
      uiState.plusDrawerOpen = false;
      uiState.mediaComposerMode = '';
      uiState.pendingReplyTo = null;
      uiState.batchMode = false;
      uiState.batchSelectedIds.clear();
      renderPhone();
    });
    headMain.appendChild(backBtn);
    const mf = !isGroup ? getMultiFormDescriptor(targetId, stat) : null;
    const displayName = !isGroup && mf?.activeForm?.name ? mf.activeForm.name : (contact?.name || targetId);
    if (!isGroup && contact && displayName && mf?.activeForm) {
      contact.name = displayName;
    }
    const headAvatar = buildAvatarNode(isGroup ? `GRP_${targetId}` : targetId, isGroup ? '群' : displayName, 'is-head', contact?.workId);
    if (!isGroup) {
      headAvatar.title = `双击头像戳一戳 ${displayName}`;
      headAvatar.addEventListener('dblclick', () => triggerPoke(chatKey, targetId, displayName));
    }
    headMain.appendChild(headAvatar);
    const titleBox = el('div', 'xbw-p-item-main');
    titleBox.appendChild(el('div', 'xbw-p-item-name', isGroup ? `${group.name} (${group.memberIds.length}人)` : displayName));
    const subLine = isGroup
      ? group.memberIds.map(id => phoneState.contacts[id]?.name || id).join('、')
      : (mf?.activeForm?.title
        ? `${mf.activeForm.title} · 形态互通`
        : formatShortContactSubtitle(contact.identity, '以太通讯在线'));
    titleBox.appendChild(el('div', 'xbw-p-sub', subLine));
    headMain.appendChild(titleBox);
    head.appendChild(headMain);

    const headActs = el('div', 'xbw-p-chat-head-acts');
    const exportBtn = el('button', 'xbw-p-icon-btn', '导出');
    exportBtn.type = 'button';
    exportBtn.title = '导出当前会话为标准 <xbw_log> 格式';
    exportBtn.addEventListener('click', () => {
      uiState.exportLogModalText = formatXbwLog({ playerName, chatKeys: [chatKey] });
      renderPhone();
    });
    const batchBtn = el('button', `xbw-p-icon-btn${uiState.batchMode ? ' is-accent' : ''}`, '多选');
    batchBtn.type = 'button';
    batchBtn.title = '批量勾选删除消息';
    batchBtn.addEventListener('click', () => {
      uiState.batchMode = !uiState.batchMode;
      uiState.batchSelectedIds.clear();
      renderPhone();
    });
    const syncBtn = el('button', 'xbw-p-icon-btn is-accent', '同步');
    syncBtn.type = 'button';
    syncBtn.title = '把最近几条聊天内容手动写入待同步队列，下轮主剧情 AI 会自然衔接';
    syncBtn.addEventListener('click', () => {
      const recent = buildManualSyncDigest(thread, playerName);
      if (!recent) { showToast('当前还没有可同步的聊天内容。', true); return; }
      const entry = queueStorySyncItem(isGroup ? `群聊·${group.name}` : `私聊·${displayName}`, recent);
      const nonSys = (thread.messages || []).filter(m => m && m.type !== 'poke' && m.type !== 'system');
      if (entry && nonSys.length) attachStorySyncIdToMessages([nonSys[nonSys.length - 1]], entry.id);
      showToast('已加入正文联动队列，下一轮发送主线即可生效！');
    });
    const nudgeBtn = el('button', 'xbw-p-icon-btn', isGroup ? '接话' : '催一句');
    nudgeBtn.type = 'button';
    nudgeBtn.disabled = Boolean(uiState.busyLabel);
    nudgeBtn.addEventListener('click', async () => {
      uiState.busyLabel = isGroup ? '群员打字中…' : `${displayName} 正在输入…`;
      renderPhone();
      try {
        if (isGroup) await requestGroupReplies(targetId, { promptHint: '围绕当前主线近况随便聊几句' });
        else await requestPrivateReply(targetId, { proactive: true });
      } catch (err) {
        showToast(`生成回复失败：${err.message}`, true);
      } finally {
        uiState.busyLabel = '';
        renderPhone();
      }
    });
    const hasChatWall = getChatWallpaper(chatKey).mode !== 'default';
    const isWallOpen = uiState.chatWallpaperOpenKey === chatKey;
    const wallBtn = el('button', `xbw-p-icon-btn${(isWallOpen || hasChatWall) ? ' is-wall-active' : ''}`, '背景');
    wallBtn.type = 'button';
    wallBtn.title = '设置当前会话专属聊天背景';
    wallBtn.setAttribute('aria-label', '设置聊天背景');
    wallBtn.addEventListener('click', () => {
      uiState.chatWallpaperOpenKey = isWallOpen ? '' : chatKey;
      renderPhone();
    });
    headActs.append(exportBtn, batchBtn, syncBtn, nudgeBtn, wallBtn);
    if (!isGroup && mf && mf.forms.length >= 2) {
      const formBtn = el('button', 'xbw-p-icon-btn is-gold', '切换形态');
      formBtn.type = 'button';
      formBtn.dataset.action = 'switch-form';
      formBtn.title = `当前：${mf.activeForm.name} → 点击切换为「${mf.nextForm.name}」（好感与消息互通）`;
      formBtn.addEventListener('click', async () => {
        const res = await switchCharacterFormInPhone(targetId, mf.nextForm.id);
        if (!res.ok) { showToast(res.error || '切换形态失败', true); return; }
        showToast(`已切换为「${res.displayName}${res.title ? ` · ${res.title}` : ''}」（对话与好感完整同步）`);
        renderPhone();
      });
      headActs.appendChild(formBtn);
    }
    if (isGroup) {
      const mgrBtn = el('button', `xbw-p-icon-btn${uiState.managingGroup ? ' is-accent' : ''}`, '管理');
      mgrBtn.type = 'button';
      mgrBtn.addEventListener('click', () => { uiState.managingGroup = !uiState.managingGroup; renderPhone(); });
      headActs.appendChild(mgrBtn);
    }
    head.appendChild(headActs);
    container.appendChild(head);

    if (isWallOpen) {
      const chatWallCard = buildWallpaperEditorCard({
        scope: 'chat',
        chatKey,
        contact: isGroup ? null : contact,
        group: isGroup ? group : null,
        onClose: () => { uiState.chatWallpaperOpenKey = ''; renderPhone(); },
      });
      chatWallCard.style.margin = '8px 10px 0';
      container.appendChild(chatWallCard);
    }

    if (isGroup && uiState.managingGroup) {
      const mgr = el('div', 'xbw-p-card');
      mgr.style.margin = '8px 10px 0';
      mgr.appendChild(el('div', 'xbw-p-sec-head', '管理群聊名称与成员'));
      const rnRow = el('div', 'xbw-p-row');
      const rnIn = el('input');
      rnIn.type = 'text';
      rnIn.value = group.name;
      const rnBtn = el('button', 'xbw-p-icon-btn is-accent', '改名');
      rnBtn.type = 'button';
      rnBtn.addEventListener('click', () => {
        const nextName = safeText(rnIn.value).trim();
        if (!nextName) return;
        group.name = nextName;
        savePhoneState();
        showToast(`群名已改为「${nextName}」`);
        renderPhone();
      });
      rnRow.append(rnIn, rnBtn);
      mgr.appendChild(rnRow);
      const memWrap = el('div', 'xbw-p-row-wrap');
      Object.values(phoneState.contacts || {}).filter(c => c?.id && !isSecondaryGuestFormId(c.id)).forEach(c => {
        const inGrp = group.memberIds.includes(c.id);
        const pill = el('button', `xbw-p-pill${inGrp ? ' is-ok' : ''}`, `${inGrp ? '✓ ' : '+ '}${c.name}`);
        pill.type = 'button';
        pill.addEventListener('click', () => {
          if (inGrp) {
            if (group.memberIds.length <= 2) { showToast('群聊至少需要保留 2 名成员。', true); return; }
            group.memberIds = group.memberIds.filter(x => x !== c.id);
          } else {
            group.memberIds.push(c.id);
          }
          savePhoneState();
          renderPhone();
        });
        memWrap.appendChild(pill);
      });
      const delGrp = el('button', 'xbw-p-icon-btn is-danger', '解散并删除该群聊');
      delGrp.type = 'button';
      delGrp.disabled = isStoryGenerating();
      delGrp.addEventListener('click', () => {
        if (isStoryGenerating()) { showToast('主线生成期间已锁定解散群聊操作。', true); return; }
        delete phoneState.groups[targetId];
        savePhoneState();
        uiState.managingGroup = false;
        uiState.openChatKey = '';
        showToast('群聊已删除。');
        renderPhone();
      });
      mgr.append(memWrap, delGrp);
      container.appendChild(mgr);
    }

    // Message list with dynamic time dividers, quote jump, poke pills, batch select & rich cards
    const chatWallMedia = resolveWallpaperMedia('chat', chatKey);
    const chatStage = el('div', `xbw-p-chat-stage${chatWallMedia.candidates.length ? ' has-chat-wall' : ''}`);
    if (chatWallMedia.candidates.length) {
      chatStage.appendChild(buildWallpaperBackdropNode(chatWallMedia, 'is-chat'));
    }
    const msgList = el('div', 'xbw-p-chat-msgs');
    const msgs = thread.messages || [];
    const nowParsed = parseXbwGameTime(currentGameTimeLabel(stat));
    let lastShownDividerParsed = null;
    let lastValidTimeParsed = null;
    let msgsSinceDivider = 0;

    // Identify trailing user run for recall button visibility
    let trailingUserStart = msgs.length;
    for (let i = msgs.length - 1; i >= 0; i -= 1) {
      if (msgs[i]?.sender === 'user' && msgs[i]?.type !== 'poke') trailingUserStart = i;
      else break;
    }

    if (!msgs.length) {
      msgList.appendChild(el('div', 'xbw-p-muted', '发出第一条消息或点 + 发送照片/位置/转账/表情包吧！双击对方头像可戳一戳。'));
    }
    msgs.forEach((m, idx) => {
      const rawTimeStr = safeText(m.gameTime || m.time || '').trim();
      const curParsed = parseXbwGameTime(rawTimeStr, nowParsed?.dateStr || '');
      if (curParsed && shouldShowTimeDivider(lastShownDividerParsed, lastValidTimeParsed, curParsed, msgsSinceDivider)) {
        msgList.appendChild(buildTimeDividerNode(curParsed, nowParsed, rawTimeStr));
        lastShownDividerParsed = curParsed;
        msgsSinceDivider = 0;
      } else if (!curParsed && rawTimeStr && !lastShownDividerParsed) {
        msgList.appendChild(buildTimeDividerNode(null, nowParsed, rawTimeStr));
        msgsSinceDivider = 0;
      }
      if (curParsed) lastValidTimeParsed = curParsed;
      msgsSinceDivider += 1;

      if (m.type === 'poke' || m.type === 'system' || m.sender === 'system') {
        const pokeRow = el('div', `xbw-p-poke-pill${uiState.batchMode ? ' is-batch-mode' : ''}`);
        pokeRow.dataset.msgId = m.id;
        if (uiState.batchMode) {
          const chk = el('button', 'xbw-p-batch-check', uiState.batchSelectedIds.has(m.id) ? '✓' : '');
          chk.type = 'button';
          chk.addEventListener('click', () => {
            if (uiState.batchSelectedIds.has(m.id)) uiState.batchSelectedIds.delete(m.id);
            else uiState.batchSelectedIds.add(m.id);
            renderPhone();
          });
          pokeRow.appendChild(chk);
        }
        pokeRow.appendChild(el('span', '', m.text));
        msgList.appendChild(pokeRow);
        return;
      }

      const isUser = m.sender === 'user';
      const selected = uiState.batchSelectedIds.has(m.id);
      const row = el('div', `xbw-p-msg${isUser ? ' is-user' : ''}${uiState.batchMode ? ' is-batch-mode' : ''}${selected ? ' is-batch-selected' : ''}`);
      row.dataset.msgId = m.id;
      row.dataset.seqId = String(m.seqId || '');

      if (uiState.batchMode) {
        const chk = el('button', 'xbw-p-batch-check', selected ? '✓' : '');
        chk.type = 'button';
        chk.setAttribute('aria-label', '选中该消息');
        chk.addEventListener('click', () => {
          if (uiState.batchSelectedIds.has(m.id)) uiState.batchSelectedIds.delete(m.id);
          else uiState.batchSelectedIds.add(m.id);
          renderPhone();
        });
        row.appendChild(chk);
      }

      if (!isUser) {
        const senderContact = phoneState.contacts[m.sender];
        const avNode = buildAvatarNode(m.sender, m.senderName, 'is-sm', senderContact?.workId);
        avNode.title = `双击头像戳一戳 ${m.senderName || m.sender}`;
        avNode.addEventListener('dblclick', () => triggerPoke(chatKey, m.sender, m.senderName || m.sender));
        row.appendChild(avNode);
      }

      const col = el('div', 'xbw-p-msg-col');
      const mHead = el('div', 'xbw-p-msg-head');
      const dispTime = curParsed ? formatShortGameTime(curParsed, nowParsed) : (m.time || '');
      const senderLabel = isUser
        ? `#${m.seqId || idx + 1} 我 · ${dispTime}`
        : `#${m.seqId || idx + 1} ${m.senderName || m.sender} · ${dispTime}`;
      mHead.appendChild(el('div', 'xbw-p-msg-sender', senderLabel));
      if (m.queued) mHead.appendChild(el('span', 'xbw-p-queued-tag', '攒发'));

      if (!uiState.batchMode) {
        const acts = el('div', 'xbw-p-msg-actions');
        const qBtn = el('button', 'xbw-p-msg-act', '引用');
        qBtn.type = 'button';
        qBtn.addEventListener('click', () => {
          uiState.pendingReplyTo = {
            seqId: m.seqId || idx + 1,
            senderName: isUser ? playerName : (m.senderName || m.sender),
            text: formatMessagePreview(m).slice(0, 60),
          };
          renderPhone();
        });
        acts.appendChild(qBtn);
        if (isUser && idx >= trailingUserStart) {
          const recBtn = el('button', 'xbw-p-msg-act is-del', '撤回');
          recBtn.type = 'button';
          recBtn.disabled = isStoryGenerating();
          recBtn.title = isStoryGenerating() ? '主线生成期间已锁定撤回' : '撤回此条起末尾连续用户消息并放回输入框重编辑';
          recBtn.addEventListener('click', () => {
            const res = recallLastUserTurn(chatKey, m.id);
            if (!res.ok) {
              if (res.error) showToast(res.error, true);
              return;
            }
            uiState.composerDraft = res.draftText || uiState.composerDraft;
            showToast(`已撤回 ${res.removed.length} 条消息并回填输入框。`);
            renderPhone();
          });
          acts.appendChild(recBtn);
        }
        mHead.appendChild(acts);
      }

      col.appendChild(mHead);
      col.appendChild(buildMessageBubbleNode(m, 'xbw-p-bubble', { chatKey, interactive: true }));

      if (m.replyTo && m.replyTo.text) {
        const qBar = el('button', 'xbw-p-quote', `${m.replyTo.senderName || ''}: ${m.replyTo.text}`);
        qBar.type = 'button';
        qBar.title = `点击定位原消息 #${m.replyTo.seqId || ''}`;
        qBar.addEventListener('click', () => {
          const targetRow = [...(msgList.children || [])].find(n => n?.dataset?.seqId === String(m.replyTo.seqId));
          if (targetRow) {
            targetRow.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
            if (targetRow.classList?.add) {
              targetRow.classList.add('is-jump-highlight');
              HOST.setTimeout(() => targetRow.classList?.remove?.('is-jump-highlight'), 1400);
            } else {
              targetRow.className = `${targetRow.className} is-jump-highlight`;
            }
          }
        });
        col.appendChild(qBar);
      }

      row.appendChild(col);
      msgList.appendChild(row);
    });
    chatStage.appendChild(msgList);
    container.appendChild(chatStage);
    HOST.setTimeout(() => { msgList.scrollTop = msgList.scrollHeight; }, 0);

    // Batch Delete Bar
    if (uiState.batchMode) {
      const bBar = el('div', 'xbw-p-batch-bar');
      bBar.appendChild(el('span', '', `已选 ${uiState.batchSelectedIds.size} 条`));
      const bActs = el('div', 'xbw-p-row-wrap');
      const allBtn = el('button', 'xbw-p-icon-btn', '全选');
      allBtn.type = 'button';
      allBtn.addEventListener('click', () => {
        if (uiState.batchSelectedIds.size === msgs.length) uiState.batchSelectedIds.clear();
        else msgs.forEach(m => { if (m?.id) uiState.batchSelectedIds.add(m.id); });
        renderPhone();
      });
      const delSelBtn = el('button', 'xbw-p-icon-btn is-danger', '删除选中');
      delSelBtn.type = 'button';
      delSelBtn.disabled = uiState.batchSelectedIds.size === 0 || isStoryGenerating();
      delSelBtn.addEventListener('click', () => {
        const res = batchDeleteThreadMessages(chatKey, [...uiState.batchSelectedIds]);
        if (!res.ok) {
          if (res.error) showToast(res.error, true);
          return;
        }
        uiState.batchSelectedIds.clear();
        uiState.batchMode = false;
        showToast(`已删除 ${res.removedCount} 条消息。`);
        renderPhone();
      });
      const cancelB = el('button', 'xbw-p-icon-btn', '取消');
      cancelB.type = 'button';
      cancelB.addEventListener('click', () => {
        uiState.batchMode = false;
        uiState.batchSelectedIds.clear();
        renderPhone();
      });
      bActs.append(allBtn, delSelBtn, cancelB);
      bBar.appendChild(bActs);
      container.appendChild(bBar);
    }

    // Pending Reply Quote Bar
    if (uiState.pendingReplyTo) {
      const rBar = el('div', 'xbw-p-reply-bar');
      rBar.appendChild(el('span', 'xbw-p-reply-preview', `回复 #${uiState.pendingReplyTo.seqId} ${uiState.pendingReplyTo.senderName}：${uiState.pendingReplyTo.text}`));
      const rClose = el('button', 'xbw-p-icon-btn', '×');
      rClose.type = 'button';
      rClose.addEventListener('click', () => { uiState.pendingReplyTo = null; renderPhone(); });
      rBar.appendChild(rClose);
      container.appendChild(rBar);
    }

    // Composer + Plus Drawer + Sticker Tray + Media Mini-Sheets
    const composer = el('div', 'xbw-p-composer');
    const queuedCount = msgs.filter(m => m && m.queued).length;

    const triggerAiTurn = async (isDice = false) => {
      if (uiState.busyLabel) return;
      uiState.busyLabel = isGroup ? '群员回复中…' : `${contact.name} 正在输入…`;
      renderPhone();
      try {
        if (isGroup) await requestGroupReplies(targetId, { isDice });
        else await requestPrivateReply(targetId);
      } catch (err) {
        showToast(`AI 回复失败：${err.message}`, true);
      } finally {
        uiState.busyLabel = '';
        renderPhone();
      }
    };

    const doSendParts = async (partsOrText, { quiet = false } = {}) => {
      if (uiState.busyLabel) return;
      const list = Array.isArray(partsOrText) ? partsOrText : [{ text: safeText(partsOrText).trim() }];
      const valid = list.filter(item => safeText(item?.text ?? item).trim());
      if (!valid.length) {
        if (!quiet && queuedCount > 0) {
          flushQueuedMessages(chatKey);
          uiState.stickerTrayOpen = false;
          uiState.plusDrawerOpen = false;
          uiState.mediaComposerMode = '';
          await triggerAiTurn(false);
        } else if (!quiet && isGroup) {
          await triggerAiTurn(true);
        }
        return;
      }
      const replyTo = uiState.pendingReplyTo;
      sendOrQueueUserMessages(chatKey, valid, { quiet, replyTo });
      uiState.composerDraft = '';
      uiState.pendingReplyTo = null;
      uiState.stickerTrayOpen = false;
      uiState.plusDrawerOpen = false;
      uiState.mediaComposerMode = '';
      if (quiet) {
        showToast('已攒发上屏（暂未触发回复，点发送即可合并回复）。');
        renderPhone();
        return;
      }
      await triggerAiTurn(false);
    };

    if (uiState.mediaComposerMode === 'photo') {
      const sheet = el('div', 'xbw-p-mini-sheet');
      const sHead = el('div', 'xbw-p-row');
      sHead.appendChild(el('strong', '', '发送氛围照片卡'));
      const curWorldPlace = safeText(stat?.世界?.地点?.显示名 || '').split('-').slice(-2).join('·');
      if (curWorldPlace) {
        const fillBtn = el('button', 'xbw-p-icon-btn', `📍 ${curWorldPlace}`);
        fillBtn.type = 'button';
        fillBtn.addEventListener('click', () => { placeIn.value = curWorldPlace; });
        sHead.appendChild(fillBtn);
      }
      const placeIn = el('input');
      placeIn.type = 'text';
      placeIn.placeholder = '拍摄地点（可选，如：托里格镇东门）';
      const descIn = el('textarea');
      descIn.placeholder = '画面描述（例如：云海夕阳映在旅店窗台上的热茶旁）';
      const btnRow = el('div', 'xbw-p-row-wrap');
      const qSend = el('button', 'xbw-p-icon-btn', '攒发');
      qSend.type = 'button';
      qSend.addEventListener('click', () => {
        const desc = safeText(descIn.value).trim();
        if (!desc) { showToast('请填写照片画面描述。', true); return; }
        const place = safeText(placeIn.value).trim();
        doSendParts([{ type: 'photo', text: formatXbwPhotoTag(desc, place), photo: { desc, place } }], { quiet: true });
      });
      const nSend = el('button', 'xbw-p-icon-btn is-accent', '发送照片');
      nSend.type = 'button';
      nSend.addEventListener('click', () => {
        const desc = safeText(descIn.value).trim();
        if (!desc) { showToast('请填写照片画面描述。', true); return; }
        const place = safeText(placeIn.value).trim();
        doSendParts([{ type: 'photo', text: formatXbwPhotoTag(desc, place), photo: { desc, place } }], { quiet: false });
      });
      const cBtn = el('button', 'xbw-p-icon-btn', '取消');
      cBtn.type = 'button';
      cBtn.addEventListener('click', () => { uiState.mediaComposerMode = ''; renderPhone(); });
      btnRow.append(qSend, nSend, cBtn);
      sheet.append(sHead, placeIn, descIn, btnRow);
      composer.appendChild(sheet);
    } else if (uiState.mediaComposerMode === 'location') {
      const sheet = el('div', 'xbw-p-mini-sheet');
      const sHead = el('div', 'xbw-p-row');
      sHead.appendChild(el('strong', '', '发送当前位置卡'));
      const curWorldPlace = safeText(stat?.世界?.地点?.显示名 || '').split('-').slice(-2).join('·');
      if (curWorldPlace) {
        const fillBtn = el('button', 'xbw-p-icon-btn', `📍 用当前地点`);
        fillBtn.type = 'button';
        fillBtn.addEventListener('click', () => { locIn.value = curWorldPlace; });
        sHead.appendChild(fillBtn);
      }
      const locIn = el('input');
      locIn.type = 'text';
      locIn.value = curWorldPlace || '';
      locIn.placeholder = '输入位置名称（如：古拉·托里格镇商业街）';
      const btnRow = el('div', 'xbw-p-row-wrap');
      const qSend = el('button', 'xbw-p-icon-btn', '攒发');
      qSend.type = 'button';
      qSend.addEventListener('click', () => {
        const place = safeText(locIn.value).trim();
        if (!place) { showToast('请填写位置名称。', true); return; }
        doSendParts([{ type: 'location', text: formatXbwLocationTag(place), location: { place } }], { quiet: true });
      });
      const nSend = el('button', 'xbw-p-icon-btn is-accent', '发送位置');
      nSend.type = 'button';
      nSend.addEventListener('click', () => {
        const place = safeText(locIn.value).trim();
        if (!place) { showToast('请填写位置名称。', true); return; }
        doSendParts([{ type: 'location', text: formatXbwLocationTag(place), location: { place } }], { quiet: false });
      });
      const cBtn = el('button', 'xbw-p-icon-btn', '取消');
      cBtn.type = 'button';
      cBtn.addEventListener('click', () => { uiState.mediaComposerMode = ''; renderPhone(); });
      btnRow.append(qSend, nSend, cBtn);
      sheet.append(sHead, locIn, btnRow);
      composer.appendChild(sheet);
    } else if (uiState.mediaComposerMode === 'transfer') {
      const sheet = el('div', 'xbw-p-mini-sheet');
      const curId = normalizePhoneCurrency(uiState.transferCurrencyId || '信用点');
      const curMeta = PHONE_CURRENCY_MAP[curId] || PHONE_CURRENCIES[0];
      const unit = curMeta.id;
      const myBal = getLiveCharacterBalance('__player__', stat, curId);
      const sHead = el('div', 'xbw-p-row');
      sHead.appendChild(el('strong', '', '💸 发起以太汇款'));
      const closeTxBtn = el('button', 'xbw-p-icon-btn', '×');
      closeTxBtn.type = 'button';
      closeTxBtn.addEventListener('click', () => { uiState.mediaComposerMode = ''; renderPhone(); });
      sHead.appendChild(closeTxBtn);
      sheet.appendChild(sHead);

      const curRow = el('div', 'xbw-p-tx-cur-row');
      PHONE_CURRENCIES.forEach(item => {
        const cb = el('button', `xbw-p-tx-cur-btn${item.id === curId ? ' is-active' : ''}`, `${item.icon} ${item.short}`);
        cb.type = 'button';
        cb.dataset.xbwTxCurrency = item.id;
        cb.addEventListener('click', () => {
          uiState.transferCurrencyId = item.id;
          uiState.transferAmountDraft = '';
          renderPhone();
        });
        curRow.appendChild(cb);
      });
      sheet.appendChild(curRow);

      let recipientId = isGroup
        ? (group.memberIds.includes(uiState.transferTargetRoleId) ? uiState.transferTargetRoleId : (group.memberIds?.[0] || ''))
        : targetId;
      let recipientName = isGroup
        ? (phoneState.contacts[recipientId]?.name || resolveCharacterProfile(recipientId)?.name || recipientId)
        : contact.name;
      const recipientBal = recipientId ? getLiveCharacterBalance(recipientId, stat, curId) : 0;

      const balBar = el('div', 'xbw-p-tx-bal-bar');
      const mySpan = el('span', '');
      mySpan.append(el('span', '', '我的可用：'), el('span', 'xbw-p-tx-bal-val', `${curMeta.icon} ${myBal.toLocaleString('en-US')} ${unit}`));
      const toSpan = el('span', '');
      toSpan.append(el('span', '', `${recipientName || '对方'}当前：`), el('span', 'xbw-p-tx-bal-val', `${recipientBal.toLocaleString('en-US')} ${unit}`));
      balBar.append(mySpan, toSpan);
      sheet.appendChild(balBar);

      if (isGroup && Array.isArray(group.memberIds) && group.memberIds.length) {
        const recSel = el('select');
        group.memberIds.forEach(mid => {
          const mName = phoneState.contacts[mid]?.name || resolveCharacterProfile(mid)?.name || mid;
          const mBal = getLiveCharacterBalance(mid, stat, curId);
          const opt = el('option', '', `收款人：${mName}（当前 ${mBal.toLocaleString('en-US')} ${unit}）`);
          opt.value = mid;
          if (mid === recipientId) opt.selected = true;
          recSel.appendChild(opt);
        });
        recSel.addEventListener('change', () => {
          uiState.transferTargetRoleId = recSel.value;
          renderPhone();
        });
        sheet.appendChild(recSel);
      }

      const amtIn = el('input');
      amtIn.type = 'number';
      amtIn.min = '1';
      amtIn.step = '1';
      amtIn.value = uiState.transferAmountDraft || '';
      amtIn.placeholder = `输入转账数量（币种：${unit}）`;
      amtIn.addEventListener('input', () => { uiState.transferAmountDraft = amtIn.value; });

      const quickRow = el('div', 'xbw-p-tx-quick-row');
      curMeta.presets.forEach(presetAmt => {
        const qb = el('button', 'xbw-p-tx-quick-btn', `${presetAmt} ${unit}`);
        qb.type = 'button';
        qb.addEventListener('click', () => {
          amtIn.value = String(presetAmt);
          uiState.transferAmountDraft = String(presetAmt);
        });
        quickRow.appendChild(qb);
      });

      const noteIn = el('input');
      noteIn.type = 'text';
      noteIn.value = uiState.transferNoteDraft || '';
      noteIn.placeholder = '转账备注（可选，如：买补给 / 打捞分红 / 锻造材料）';
      noteIn.addEventListener('input', () => { uiState.transferNoteDraft = noteIn.value; });

      const btnRow = el('div', 'xbw-p-row-wrap');
      const doTxBtn = el('button', 'xbw-p-icon-btn is-transfer', `确认转出 ${unit} 给 ${recipientName || '对方'}`);
      doTxBtn.type = 'button';
      doTxBtn.disabled = Boolean(uiState.busyLabel) || myBal <= 0 || isStoryGenerating();
      if (isStoryGenerating()) doTxBtn.title = '主线生成期间已锁定转账操作';
      doTxBtn.addEventListener('click', async () => {
        if (isStoryGenerating()) { showToast('主线生成期间已锁定转账发起操作，请等待本轮生成结束。', true); return; }
        const amt = Math.round(Number(amtIn.value) || 0);
        if (amt <= 0) { showToast('请输入大于 0 的转账数量。', true); return; }
        const res = await sendChatTransfer(chatKey, {
          targetRoleId: recipientId,
          currencyId: curId,
          amount: amt,
          note: noteIn.value,
          triggerAi: true,
        });
        if (!res?.ok) showToast(res?.error || '转账失败', true);
      });
      const cBtn = el('button', 'xbw-p-icon-btn', '取消');
      cBtn.type = 'button';
      cBtn.addEventListener('click', () => { uiState.mediaComposerMode = ''; renderPhone(); });
      btnRow.append(doTxBtn, cBtn);
      sheet.append(amtIn, quickRow, noteIn, btnRow);
      composer.appendChild(sheet);
    }

    if (uiState.plusDrawerOpen) {
      const drawer = el('div', 'xbw-p-plus-drawer');
      const tiles = [
        ['📷', '照片卡', () => { uiState.mediaComposerMode = 'photo'; uiState.plusDrawerOpen = false; uiState.stickerTrayOpen = false; renderPhone(); }],
        ['📍', '发位置', () => { uiState.mediaComposerMode = 'location'; uiState.plusDrawerOpen = false; uiState.stickerTrayOpen = false; renderPhone(); }],
        ['💸', '转账', () => {
          uiState.mediaComposerMode = 'transfer';
          uiState.transferTargetRoleId = isGroup ? (group.memberIds?.[0] || '') : targetId;
          uiState.plusDrawerOpen = false;
          uiState.stickerTrayOpen = false;
          renderPhone();
        }],
        ['😊', '表情包', () => { uiState.stickerTrayOpen = !uiState.stickerTrayOpen; uiState.plusDrawerOpen = false; renderPhone(); }],
        ['👋', '戳一戳', () => {
          uiState.plusDrawerOpen = false;
          const pokeTargetId = isGroup ? (group.memberIds?.[0] || '') : targetId;
          const pokeTargetName = isGroup ? (phoneState.contacts[pokeTargetId]?.name || pokeTargetId) : contact.name;
          triggerPoke(chatKey, pokeTargetId, pokeTargetName);
        }],
      ];
      tiles.forEach(([ico, lbl, onClick]) => {
        const tile = el('button', 'xbw-p-plus-tile');
        tile.type = 'button';
        tile.append(el('span', 'xbw-p-plus-ico', ico), el('span', '', lbl));
        tile.addEventListener('click', onClick);
        drawer.appendChild(tile);
      });
      composer.appendChild(drawer);
    }

    if (uiState.stickerTrayOpen) {
      const tray = el('div', 'xbw-p-sticker-tray');
      getAllStickers().forEach(st => {
        const pick = el('button', 'xbw-p-sticker-pick');
        pick.type = 'button';
        pick.title = st.tag;
        pick.appendChild(buildStickerMediaNode(st, st.tag));
        pick.appendChild(el('span', '', st.tag));
        pick.addEventListener('click', () => {
          doSendParts(`[sticker:${st.tag}]`, { quiet: false });
        });
        tray.appendChild(pick);
      });
      composer.appendChild(tray);
    }

    const row = el('div', 'xbw-p-composer-row');
    const plusBtn = el('button', `xbw-p-icon-btn${uiState.plusDrawerOpen ? ' is-accent' : ''}`, '+');
    plusBtn.type = 'button';
    plusBtn.setAttribute('aria-label', '展开媒体功能');
    plusBtn.addEventListener('click', () => {
      uiState.plusDrawerOpen = !uiState.plusDrawerOpen;
      if (uiState.plusDrawerOpen) uiState.stickerTrayOpen = false;
      renderPhone();
    });

    const input = el('textarea', 'xbw-p-input');
    input.rows = 1;
    input.value = uiState.composerDraft || '';
    input.placeholder = isGroup
      ? '发消息（可 @成员）…'
      : `发消息给 ${contact.name}…`;
    input.title = isGroup
      ? `在「${group.name}」发消息（支持 @成员名 / Enter 发送 / Shift+Enter 换行）`
      : `发消息给 ${contact.name}（Enter 发送 / Shift+Enter 换行）`;

    const quietBtn = el('button', 'xbw-p-icon-btn xbw-p-quiet-btn', '攒发');
    quietBtn.type = 'button';
    quietBtn.title = '只将消息上屏，暂不调用 AI 回复';
    quietBtn.disabled = Boolean(uiState.busyLabel);
    quietBtn.addEventListener('click', () => doSendParts(input.value, { quiet: true }));

    const isDiceMode = isGroup && !safeText(input.value).trim() && queuedCount === 0;
    const sendBtn = el('button', 'xbw-p-icon-btn is-accent xbw-p-send-btn', isDiceMode ? '随机接话 🎲' : '发送');
    sendBtn.type = 'button';
    sendBtn.disabled = Boolean(uiState.busyLabel);
    if (queuedCount > 0) {
      sendBtn.appendChild(el('span', 'xbw-p-send-badge', String(queuedCount)));
    }

    const syncComposerButtons = () => {
      uiState.composerDraft = input.value;
      if (input.style && input.scrollHeight) {
        input.style.height = 'auto';
        input.style.height = `${Math.min(110, Math.max(36, input.scrollHeight))}px`;
      }
      if (isGroup) {
        const nextDice = !safeText(input.value).trim() && queuedCount === 0;
        if (sendBtn.firstChild?.nodeType === 3) {
          sendBtn.firstChild.nodeValue = nextDice ? '随机接话 🎲' : '发送';
        } else if (!queuedCount) {
          sendBtn.textContent = nextDice ? '随机接话 🎲' : '发送';
        }
      }
    };

    let composing = false;
    input.addEventListener('compositionstart', () => { composing = true; });
    input.addEventListener('compositionend', () => { composing = false; });
    input.addEventListener('blur', () => {
      if (!composing && uiState.pendingRefresh && uiState.open) {
        uiState.pendingRefresh = false;
        renderPhone();
      }
    });
    input.addEventListener('input', syncComposerButtons);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !composing && e.keyCode !== 229) {
        e.preventDefault();
        doSendParts(input.value, { quiet: false });
      }
    });
    sendBtn.addEventListener('click', () => doSendParts(input.value, { quiet: false }));
    row.append(plusBtn, input, quietBtn, sendBtn);
    composer.appendChild(row);
    container.appendChild(composer);
  }

  // ---- TAB 2: CONTACTS (QQ/Feixun Flat Directory: Discover MVU Met, Added List, Search Worldbook, Custom NPC & Stickers) ----
  function renderContactsTab(container) {
    const scroll = el('div', 'xbw-p-scroll is-flush');
    const stat = getLiveStatData();
    const statRoles = stat?.角色状态 || {};

    // 1. Discover already-met characters from current MVU state (flush flat rows, zero box-in-box)
    const discovered = [];
    const seenDiscovered = new Set();
    for (const [id, rec] of Object.entries(statRoles)) {
      if (!id || id.startsWith('$') || id === '__player__' || !rec || typeof rec !== 'object' || isSecondaryGuestFormId(id)) continue;
      const cid = canonicalizeRoleId(id) || id;
      if (phoneState.contacts[cid] || seenDiscovered.has(cid)) continue;
      seenDiscovered.add(cid);
      const mf = getMultiFormDescriptor(cid, stat);
      discovered.push({
        id: cid,
        name: safeText(mf?.activeForm?.name || rec.显示名 || cid),
        identity: safeText(mf?.activeForm?.title || rec.身份标签 || '当前剧情已结识'),
        aff: rec.好感度 ?? 0,
      });
    }
    if (discovered.length) {
      const discHead = el('div', 'xbw-p-flush-sec');
      discHead.appendChild(el('span', '', `发现已结识角色（${discovered.length} 人可直接加好友）`));
      const addAllBtn = el('button', 'xbw-p-icon-btn is-compact-act is-accent', '一键全部添加');
      addAllBtn.type = 'button';
      addAllBtn.addEventListener('click', () => {
        discovered.forEach(item => addContactInternal(item.id, { name: item.name, identity: item.identity, source: 'mvu' }));
        showToast(`已一键添加 ${discovered.length} 位已结识同伴！`);
        renderPhone();
      });
      discHead.appendChild(addAllBtn);
      scroll.appendChild(discHead);

      const discList = el('div', 'xbw-p-flush-group');
      discovered.forEach(item => {
        const row = el('div', 'xbw-p-flat-row is-highlight');
        const left = el('div', 'xbw-p-contact-left');
        left.appendChild(buildAvatarNode(item.id, item.name, ''));
        const info = el('div', 'xbw-p-item-main');
        info.append(
          el('div', 'xbw-p-item-name', item.name),
          el('div', 'xbw-p-item-preview', `${formatShortContactSubtitle(item.identity, '当前剧情已结识')} · 好感 ${item.aff}`),
        );
        left.appendChild(info);
        const acts = el('div', 'xbw-p-row-actions');
        const addBtn = el('button', 'xbw-p-icon-btn is-compact-act is-accent', '+ 添加');
        addBtn.type = 'button';
        addBtn.addEventListener('click', () => {
          addContactInternal(item.id, { name: item.name, identity: item.identity, source: 'mvu' });
          showToast(`已添加「${item.name}」为联系人！`);
          renderPhone();
        });
        acts.appendChild(addBtn);
        row.append(left, acts);
        discList.appendChild(row);
      });
      scroll.appendChild(discList);
    }

    // 2. Added Contacts List (flush flat rows, 50px circular avatars, strict 1-line truncated subtitle & non-wrapping horizontal buttons)
    const addedList = Object.values(phoneState.contacts || {}).filter(c => c?.id && !isSecondaryGuestFormId(c.id));
    scroll.appendChild(el('div', 'xbw-p-flush-sec', `已添加联系人（${addedList.length}）`));
    if (!addedList.length) {
      scroll.appendChild(el('div', 'xbw-p-flush-empty', '暂未添加联系人。可在上方添加剧情已结识同伴，或在下方搜索全系列角色。'));
    } else {
      const addedGroup = el('div', 'xbw-p-flush-group');
      addedList.forEach(c => {
        const forumCheck = canCharacterUseForum(c.id, stat);
        const mf = getMultiFormDescriptor(c.id, stat);
        const showName = mf?.activeForm?.name || c.name;
        const row = el('div', 'xbw-p-flat-row');
        const left = el('div', 'xbw-p-contact-left');
        left.appendChild(buildAvatarNode(c.id, showName, '', c.workId));
        const info = el('div', 'xbw-p-item-main');
        info.appendChild(el('div', 'xbw-p-item-name', mf?.activeForm?.title ? `${showName} · ${mf.activeForm.title}` : showName));
        const shortSub = forumCheck.allowed
          ? `@${forumCheck.handle} · ${formatShortContactSubtitle(c.personaNote || c.identity, '同伴')}`
          : formatShortContactSubtitle(c.personaNote || c.identity, '同伴');
        info.appendChild(el('div', 'xbw-p-item-preview', shortSub));
        left.appendChild(info);

        const acts = el('div', 'xbw-p-row-actions');
        if (mf && mf.forms.length >= 2) {
          const swBtn = el('button', 'xbw-p-icon-btn is-compact-act is-gold', '切形态');
          swBtn.type = 'button';
          swBtn.dataset.action = 'switch-form';
          swBtn.title = `切换为「${mf.nextForm.name}」`;
          swBtn.addEventListener('click', async () => {
            const res = await switchCharacterFormInPhone(c.id, mf.nextForm.id);
            if (!res.ok) { showToast(res.error || '切换形态失败', true); return; }
            showToast(`「${res.displayName}」形态已同步切换！`);
            renderPhone();
          });
          acts.appendChild(swBtn);
        }
        const chatBtn = el('button', 'xbw-p-icon-btn is-compact-act is-accent', '发消息');
        chatBtn.type = 'button';
        chatBtn.addEventListener('click', () => {
          uiState.activeTab = 'messages';
          uiState.openChatKey = `dm:${c.id}`;
          renderPhone();
        });
        const editBtn = el('button', `xbw-p-icon-btn is-compact-act${uiState.editingContactId === c.id ? ' is-gold' : ''}`, '编辑');
        editBtn.type = 'button';
        editBtn.title = '编辑头像与备注';
        editBtn.addEventListener('click', () => {
          uiState.editingContactId = uiState.editingContactId === c.id ? '' : c.id;
          renderPhone();
        });
        acts.append(chatBtn, editBtn);
        row.append(left, acts);
        addedGroup.appendChild(row);

        if (uiState.editingContactId === c.id) {
          const drawer = el('div', 'xbw-p-inline-drawer');
          if (c.identity) drawer.appendChild(el('div', 'xbw-p-muted', `档案简介：${c.identity}`));
          const avIn = el('input');
          avIn.type = 'text';
          avIn.placeholder = '自定义头像图床链接 (https://...)，留空自动复用高清头像';
          avIn.value = c.customAvatarUrl || '';
          const noteIn = el('input');
          noteIn.type = 'text';
          noteIn.placeholder = '性格/关系补充备注（会注入发消息提示词）';
          noteIn.value = c.personaNote || '';
          const btnRow = el('div', 'xbw-p-row-actions');
          const saveBtn = el('button', 'xbw-p-icon-btn is-compact-act is-accent', '保存修改');
          saveBtn.type = 'button';
          saveBtn.addEventListener('click', () => {
            const rawUrl = safeText(avIn.value).trim();
            if (rawUrl && !sanitizeAssetUrl(rawUrl)) {
              showToast('头像链接格式不安全或无效，仅支持 https:// 或 http://', true);
              return;
            }
            c.customAvatarUrl = sanitizeAssetUrl(rawUrl);
            c.personaNote = safeText(noteIn.value).trim();
            savePhoneState();
            uiState.editingContactId = '';
            showToast('联系人资料已更新。');
            renderPhone();
          });
          const delBtn = el('button', 'xbw-p-icon-btn is-compact-act is-danger', '删除联系人');
          delBtn.type = 'button';
          delBtn.disabled = isStoryGenerating();
          delBtn.addEventListener('click', () => {
            if (isStoryGenerating()) { showToast('主线生成期间已锁定删除联系人操作。', true); return; }
            delete phoneState.contacts[c.id];
            savePhoneState();
            uiState.editingContactId = '';
            showToast(`已移除联系人「${c.name}」。`);
            renderPhone();
          });
          btnRow.append(saveBtn, delBtn);
          drawer.append(avIn, noteIn, btnRow);
          addedGroup.appendChild(drawer);
        }
      });
      scroll.appendChild(addedGroup);
    }

    // 3. Search Full Worldbook Characters (flush flat QQ directory, 50px circular avatars — local container update preserves IME focus!)
    scroll.appendChild(el('div', 'xbw-p-flush-sec', '按世界书添加联系人（全 7 部作品）'));
    const searchBar = el('div', 'xbw-p-flush-search');
    const workSel = el('select');
    workSel.style.width = '106px';
    workSel.style.flex = 'none';
    [['all', '全部作品'], ['xb2', '异度2'], ['xb1', '异度1'], ['xb3', '异度3'], ['xbx', '异度X'], ['torna', '黄金国'], ['fc', '相连'], ['fr', '崭新']].forEach(([v, l]) => {
      const opt = el('option', '', l);
      opt.value = v;
      if (uiState.contactWorkFilter === v) opt.selected = true;
      workSel.appendChild(opt);
    });
    const kwIn = el('input');
    kwIn.type = 'text';
    kwIn.placeholder = '搜角色名（如 尼娅 / 梅里亚 / 弥央 / 艾尔玛）…';
    kwIn.value = uiState.contactSearch;
    const wbResultsWrap = el('div', 'xbw-p-flush-group');

    const paintWbResults = () => {
      const kw = safeText(uiState.contactSearch).trim().toLowerCase();
      const wbChars = getAllWorldbookCharacters().filter(p => {
        if (!p?.id || !p?.name || isSecondaryGuestFormId(p.id)) return false;
        if (uiState.contactWorkFilter !== 'all' && safeText(p.work).toLowerCase() !== uiState.contactWorkFilter) return false;
        if (kw && !safeText(p.name).toLowerCase().includes(kw) && !safeText(p.id).toLowerCase().includes(kw)) return false;
        return true;
      }).slice(0, 12);
      const nodes = [];
      if (!wbChars.length) {
        nodes.push(el('div', 'xbw-p-flush-empty', '未匹配到世界书角色，可换关键词或在下方添加自定义联系人。'));
      } else {
        wbChars.forEach(p => {
          const cid = canonicalizeRoleId(p.id) || p.id;
          const already = Boolean(phoneState.contacts[cid]);
          const metInStory = Boolean(statRoles[cid]);
          const wId = inferWorkIdFromProfile(p);
          const wBadge = WORK_SHORT_LABELS[wId] || (wId ? wId.toUpperCase() : '');
          const r = el('div', 'xbw-p-flat-row');
          const left = el('div', 'xbw-p-contact-left');
          left.appendChild(buildAvatarNode(cid, p.name, '', wId || 'xb2'));
          const box = el('div', 'xbw-p-item-main');
          box.appendChild(el('div', 'xbw-p-item-name', wBadge ? `${p.name} · ${wBadge}` : p.name));
          box.appendChild(el('div', 'xbw-p-item-preview', metInStory ? '已在当前正文结识' : '尚未在正文登场（提前建联）'));
          left.appendChild(box);
          const acts = el('div', 'xbw-p-row-actions');
          const b = el('button', `xbw-p-icon-btn is-compact-act${already ? '' : ' is-accent'}`, already ? '已添加' : '+ 添加');
          b.type = 'button';
          b.disabled = already;
          b.addEventListener('click', () => {
            addContactInternal(cid, { name: p.name, identity: p.identity || p.raceIdentity || '角色', faction: p.faction || '', workId: wId || 'xb2', source: 'worldbook' });
            showToast(`已添加「${p.name}」为联系人！`);
            renderPhone();
          });
          acts.appendChild(b);
          r.append(left, acts);
          nodes.push(r);
        });
      }
      wbResultsWrap.replaceChildren(...nodes);
    };
    workSel.addEventListener('change', () => { uiState.contactWorkFilter = workSel.value; paintWbResults(); });
    kwIn.addEventListener('input', () => { uiState.contactSearch = kwIn.value; paintWbResults(); });
    searchBar.append(workSel, kwIn);
    paintWbResults();
    scroll.append(searchBar, wbResultsWrap);

    // 4. Add Custom NPC + Custom Sticker Manager (padded utility section below the flush directory)
    const formsPad = el('div', 'xbw-p-flush-pad');
    const customCard = el('div', 'xbw-p-card');
    customCard.appendChild(el('div', 'xbw-p-sec-head', '手动添加原创/自定义联系人'));
    const cName = el('input'); cName.type = 'text'; cName.placeholder = '角色名字（必填）';
    const cRole = el('input'); cRole.type = 'text'; cRole.placeholder = '身份与性格简述（例如：古拉热心旅店老板娘）';
    const cAv = el('input'); cAv.type = 'text'; cAv.placeholder = '头像图片链接（可选，https://...）';
    const addCustomBtn = el('button', 'xbw-p-icon-btn is-accent', '+ 添加自定义联系人');
    addCustomBtn.type = 'button';
    addCustomBtn.addEventListener('click', () => {
      const name = safeText(cName.value).trim();
      if (!name) { showToast('请先填写联系人名字。', true); return; }
      const avRaw = safeText(cAv.value).trim();
      if (avRaw && !sanitizeAssetUrl(avRaw)) { showToast('头像链接无效，仅支持 https:// 或 http://', true); return; }
      addContactInternal(uid('CUSTOM-NPC'), {
        name,
        identity: safeText(cRole.value).trim() || '原创联系人',
        personaNote: safeText(cRole.value).trim(),
        customAvatarUrl: sanitizeAssetUrl(avRaw),
        source: 'custom',
      });
      showToast(`已添加自定义联系人「${name}」！`);
      renderPhone();
    });
    customCard.append(cName, cRole, cAv, addCustomBtn);
    formsPad.appendChild(customCard);

    const stickerCard = el('div', 'xbw-p-card');
    stickerCard.appendChild(el('div', 'xbw-p-sec-head', `表情包库（内置 ${BUILTIN_STICKERS.length} 枚 + 自定义 ${customStickers.length} 枚，AI 可自动调用）`));
    const sTag = el('input'); sTag.type = 'text'; sTag.placeholder = '表情包标签名（如：尼娅翻白眼）';
    const sUrl = el('input'); sUrl.type = 'text'; sUrl.placeholder = '表情包图片直链（https://...）';
    const addStBtn = el('button', 'xbw-p-icon-btn is-accent', '+ 新增自定义表情包');
    addStBtn.type = 'button';
    addStBtn.addEventListener('click', () => {
      const tag = safeText(sTag.value).trim();
      const url = sanitizeAssetUrl(sUrl.value);
      if (!tag || !url) { showToast('请填写标签名与合法的 https:// 图片链接。', true); return; }
      saveCustomStickers([...customStickers.filter(x => x.tag !== tag), { tag, url }]);
      showToast(`表情包「${tag}」已入库，你和 AI 都可以调用啦！`);
      renderPhone();
    });
    stickerCard.append(sTag, sUrl, addStBtn);
    if (customStickers.length) {
      const listWrap = el('div', 'xbw-p-row-wrap');
      customStickers.forEach(cs => {
        const pill = el('button', 'xbw-p-pill', `${cs.tag} ×`);
        pill.type = 'button';
        pill.title = '点击移除该自定义表情包';
        pill.addEventListener('click', () => {
          saveCustomStickers(customStickers.filter(x => x.tag !== cs.tag));
          showToast(`已删除表情包「${cs.tag}」`);
          renderPhone();
        });
        listWrap.appendChild(pill);
      });
      stickerCard.appendChild(listWrap);
    }
    formsPad.appendChild(stickerCard);
    scroll.appendChild(formsPad);
    container.appendChild(scroll);
  }

  // ---- TAB 3: WORLD LORE FORUM (Regional Search + Background-Gated Character Comments) ----
  function renderMomentsSubView(scroll, ctx, stat) {
    const { mState } = ensureMomentsForActiveWork();

    const headCard = el('div', 'xbw-p-card is-highlight');
    const headRow = el('div', 'xbw-p-row');
    headRow.appendChild(el('div', 'xbw-p-item-name', `同伴朋友圈 · ${ctx.workName}`));
    headRow.appendChild(el('span', 'xbw-p-pill is-ok', `${mState.items.length} 条动态`));
    headCard.appendChild(headRow);
    headCard.appendChild(el('div', 'xbw-p-muted', '自动遵循主线在场/异地事实与头像缓存；可点赞、评论或让 AI 刷新近期同伴生活动态。'));

    const actRow = el('div', 'xbw-p-row-wrap');
    const wishIn = el('input');
    wishIn.type = 'text';
    wishIn.placeholder = '想刷的动态关键词（可选，如：露营 / 商会 / 修机械）…';
    wishIn.value = uiState.forumWishKeywords || '';
    wishIn.addEventListener('input', () => { uiState.forumWishKeywords = wishIn.value; });

    const refreshBtn = el('button', 'xbw-p-icon-btn is-accent', '刷同伴动态');
    refreshBtn.type = 'button';
    refreshBtn.dataset.xbwAction = 'refresh-moments';
    refreshBtn.disabled = Boolean(uiState.busyLabel);
    refreshBtn.addEventListener('click', async () => {
      uiState.busyLabel = '刷新同伴朋友圈中…';
      renderPhone();
      try {
        const added = await generateCompanionMoments({ topic: uiState.forumWishKeywords });
        showToast(`已刷新 ${added.length} 条同伴动态！`);
      } catch (err) {
        showToast(`刷新动态失败：${err.message}`, true);
      } finally {
        uiState.busyLabel = '';
        renderPhone();
      }
    });
    const postBtn = el('button', 'xbw-p-icon-btn', '+ 发动态');
    postBtn.type = 'button';
    postBtn.addEventListener('click', () => { uiState.momentComposing = !uiState.momentComposing; renderPhone(); });
    actRow.append(wishIn, refreshBtn, postBtn);
    headCard.appendChild(actRow);
    scroll.appendChild(headCard);

    if (uiState.momentComposing) {
      const form = el('div', 'xbw-p-card');
      form.appendChild(el('div', 'xbw-p-sec-head', '发布我的朋友圈动态'));
      const mText = el('textarea');
      mText.placeholder = '记录此刻风景、心情或冒险随拍…';
      mText.value = uiState.momentDraftText || '';
      mText.addEventListener('input', () => { uiState.momentDraftText = mText.value; });
      const mLoc = el('input');
      mLoc.type = 'text';
      mLoc.placeholder = `所在位置（默认：${ctx.location || '当前地点'}）`;
      const mPhoto = el('input');
      mPhoto.type = 'text';
      mPhoto.placeholder = '配图画面描述（可选，例如：篝火边热腾腾的咖喱锅）';
      const pubBtn = el('button', 'xbw-p-icon-btn is-accent', '发布动态');
      pubBtn.type = 'button';
      pubBtn.addEventListener('click', () => {
        const res = publishPlayerMoment({
          text: mText.value,
          location: mLoc.value,
          photo: mPhoto.value.trim() ? { place: mLoc.value.trim(), desc: mPhoto.value.trim() } : null,
        });
        if (!res.ok) { showToast(res.error || '发布失败', true); return; }
        uiState.momentDraftText = '';
        uiState.momentComposing = false;
        showToast('朋友圈动态已发布！');
        renderPhone();
      });
      form.append(mText, mLoc, mPhoto, pubBtn);
      scroll.appendChild(form);
    }

    (mState.items || []).forEach(item => {
      const card = el('div', 'xbw-p-moment-card');
      card.dataset.momentId = item.id;
      const mHead = el('div', 'xbw-p-moment-head');
      mHead.appendChild(buildAvatarNode(item.roleId || item.authorName, item.authorName, 'is-sm', item.workId || ctx.workId));
      const meta = el('div', 'xbw-p-item-main');
      meta.appendChild(el('div', 'xbw-p-item-name', item.authorName));
      meta.appendChild(el('div', 'xbw-p-muted', `${item.location ? `📍 ${item.location} · ` : ''}${item.time || '刚刚'}`));
      mHead.appendChild(meta);
      card.appendChild(mHead);

      card.appendChild(el('div', 'xbw-p-post-body', item.text));
      if (item.photo && item.photo.desc) {
        card.appendChild(buildScenePhotoCardNode({ ...item.photo, seedKey: item.id }));
      }

      if ((item.likers && item.likers.length) || Number(item.likeCount) > 0) {
        const namesText = Array.isArray(item.likers) && item.likers.length
          ? `${item.likers.join('、')}${(Number(item.likeCount) || 0) > item.likers.length ? ` 等 ${item.likeCount} 人` : ''} 觉得很赞`
          : `${item.likeCount} 位同伴觉得很赞`;
        card.appendChild(el('div', 'xbw-p-moment-likes', `♥ ${namesText}`));
      }

      const actBar = el('div', 'xbw-p-row-wrap');
      const likeBtn = el('button', `xbw-p-icon-btn${item.playerLiked ? ' is-accent' : ''}`, `${item.playerLiked ? '❤️' : '🤍'} 赞 (${item.likeCount || 0})`);
      likeBtn.type = 'button';
      likeBtn.dataset.momentLike = item.id;
      likeBtn.addEventListener('click', () => {
        toggleMomentLike(item.id);
        renderPhone();
      });
      const aiCmtBtn = el('button', 'xbw-p-icon-btn', '刷同伴留言');
      aiCmtBtn.type = 'button';
      aiCmtBtn.disabled = Boolean(uiState.busyLabel);
      aiCmtBtn.addEventListener('click', async () => {
        uiState.busyLabel = '加载同伴评论中…';
        renderPhone();
        try {
          const added = await requestMomentComments(item.id);
          showToast(`新增 ${added.length} 条同伴留言！`);
        } catch (err) {
          showToast(`刷新留言失败：${err.message}`, true);
        } finally {
          uiState.busyLabel = '';
          renderPhone();
        }
      });
      actBar.append(likeBtn, aiCmtBtn);
      card.appendChild(actBar);

      (item.comments || []).forEach(c => {
        const cm = el('div', 'xbw-p-comment');
        const cHead = el('div', 'xbw-p-row-wrap');
        cHead.appendChild(el('strong', '', c.author || '同伴'));
        if (c.roleId && c.roleId !== '__player__') {
          cHead.appendChild(el('span', 'xbw-p-pill is-ok', '同伴'));
        }
        cm.append(cHead, el('div', 'xbw-p-muted', c.text));
        card.appendChild(cm);
      });

      const cRow = el('div', 'xbw-p-composer-row');
      const cIn = el('input');
      cIn.type = 'text';
      cIn.placeholder = '给这条动态留个言…';
      const cBtn = el('button', 'xbw-p-icon-btn is-accent', '评论');
      cBtn.type = 'button';
      cBtn.disabled = Boolean(uiState.busyLabel);
      cBtn.addEventListener('click', async () => {
        const txt = safeText(cIn.value).trim();
        if (!txt) return;
        uiState.busyLabel = '发送评论中…';
        renderPhone();
        try {
          await addMomentComment(item.id, txt, { triggerAi: true });
        } finally {
          uiState.busyLabel = '';
          renderPhone();
        }
      });
      cRow.append(cIn, cBtn);
      card.appendChild(cRow);
      scroll.appendChild(card);
    });
  }

  function renderForumTab(container) {
    const stat = getLiveStatData();
    const ctx = getPhoneActiveContext();
    const workId = ctx.workId;
    const cfg = FORUM_WORK_CONFIG[workId] || FORUM_WORK_CONFIG.xb2;
    if (!phoneState.forum || phoneState.forum.workId !== workId) {
      phoneState.forum = {
        workId,
        posts: (cfg.starterPosts || []).map(p => ({ ...p, comments: [...(p.comments || [])] })),
        seenSeedHashes: Array.isArray(phoneState.forum?.seenSeedHashes) ? phoneState.forum.seenSeedHashes : [],
      };
      savePhoneState();
    }

    // Top switcher: 见闻坛 | 朋友圈
    const modeBar = el('div', 'xbw-p-flush-bar');
    const modeTabs = el('div', 'xbw-p-forum-mode-tabs');
    modeTabs.style.width = '100%';
    [
      ['forum', '🌍 见闻坛'],
      ['moments', '📷 朋友圈'],
    ].forEach(([modeKey, label]) => {
      const mb = el('button', `xbw-p-forum-mode-btn${uiState.forumMode === modeKey ? ' is-active' : ''}`, label);
      mb.type = 'button';
      mb.dataset.forumMode = modeKey;
      mb.addEventListener('click', () => {
        uiState.forumMode = modeKey;
        renderPhone();
      });
      modeTabs.appendChild(mb);
    });
    modeBar.appendChild(modeTabs);
    container.appendChild(modeBar);

    const scroll = el('div', 'xbw-p-scroll');
    if (uiState.forumMode === 'moments') {
      renderMomentsSubView(scroll, ctx, stat);
      container.appendChild(scroll);
      return;
    }

    const headCard = el('div', 'xbw-p-card is-highlight');
    const headRow = el('div', 'xbw-p-row');
    headRow.appendChild(el('div', 'xbw-p-item-name', cfg.title));
    const commenters = eligibleForumCommenters(stat);
    headRow.appendChild(el('span', 'xbw-p-pill is-ok', `熟人在线 ${commenters.length} 人`));
    headCard.appendChild(headRow);
    headCard.appendChild(el('div', 'xbw-p-muted', commenters.length
      ? `具备论坛评价资格的已结识角色：${commenters.slice(0, 6).map(c => `${c.name}(${c.handle})`).join('、')}`
      : '提示：按原作背景，只有适合上网的已结识角色才会用马甲评价帖子（沉睡/反派/神明/幼童角色自动屏蔽）。'));

    const searchRow = el('div', 'xbw-p-row');
    const qIn = el('input');
    qIn.type = 'text';
    qIn.placeholder = '查世界各地见闻（如：古拉 / 英维迪亚 / 殖民地9 / NLA）…';
    qIn.value = uiState.forumQuery;
    const doForumRefresh = async () => {
      uiState.busyLabel = `采集中（${uiState.forumPostCount}条）…`;
      renderPhone();
      try {
        const posts = await generateForumPosts({
          query: uiState.forumQuery.trim(),
          board: uiState.forumBoard,
          count: uiState.forumPostCount,
          wishKeywords: uiState.forumWishKeywords,
        });
        showToast(`已刷新 ${posts.length} 条最新见闻帖！`);
      } catch (err) {
        showToast(`刷新论坛失败：${err.message}`, true);
      } finally {
        uiState.busyLabel = '';
        renderPhone();
      }
    };
    const genBtn = el('button', 'xbw-p-icon-btn is-accent', '刷见闻');
    genBtn.type = 'button';
    genBtn.disabled = Boolean(uiState.busyLabel);
    genBtn.addEventListener('click', doForumRefresh);
    const postToggle = el('button', 'xbw-p-icon-btn', '+ 发帖');
    postToggle.type = 'button';
    postToggle.addEventListener('click', () => { uiState.forumComposing = !uiState.forumComposing; renderPhone(); });
    searchRow.append(qIn, genBtn, postToggle);
    headCard.appendChild(searchRow);

    const boardRow = el('div', 'xbw-p-row-wrap');
    cfg.boards.forEach(b => {
      const btn = el('button', `xbw-p-icon-btn${uiState.forumBoard === b ? ' is-accent' : ''}`, b);
      btn.type = 'button';
      btn.addEventListener('click', () => { uiState.forumBoard = b; renderPhone(); });
      boardRow.appendChild(btn);
    });
    headCard.appendChild(boardRow);
    scroll.appendChild(headCard);

    if (uiState.forumComposing) {
      const form = el('div', 'xbw-p-card');
      form.appendChild(el('div', 'xbw-p-sec-head', '发表新帖子（打听消息或分享经历）'));
      const pTitle = el('input'); pTitle.type = 'text'; pTitle.placeholder = '帖子标题…';
      const pBody = el('textarea'); pBody.placeholder = '写下想打听的地区见闻或想聊的话题…';
      const pubBtn = el('button', 'xbw-p-icon-btn is-accent', '发帖并看大家回复');
      pubBtn.type = 'button';
      pubBtn.disabled = Boolean(uiState.busyLabel);
      pubBtn.addEventListener('click', async () => {
        const title = safeText(pTitle.value).trim();
        const body = safeText(pBody.value).trim();
        if (!title || !body) { showToast('请填写标题和正文。', true); return; }
        const newPost = {
          id: uid('post'),
          board: uiState.forumBoard !== '全部' ? uiState.forumBoard : cfg.boards[1],
          region: safeText(stat?.世界?.地点?.显示名 || '当前地区').split('-').slice(-2).join('·'),
          author: safeText(stat?.身份?.姓名 || '玩家'),
          title,
          body,
          time: nowLabel(),
          likes: 1,
          comments: [],
        };
        phoneState.forum.posts.unshift(newPost);
        uiState.forumComposing = false;
        savePhoneState();
        uiState.busyLabel = '等待坛友回复…';
        renderPhone();
        try {
          await requestForumPostComments(newPost.id);
          showToast('发帖成功，已收到最新评价！');
        } catch (err) {
          showToast(`帖子已发布（自动回复暂不可用：${err.message}）`, true);
        } finally {
          uiState.busyLabel = '';
          renderPhone();
        }
      });
      form.append(pTitle, pBody, pubBtn);
      scroll.appendChild(form);
    }

    const postsWrap = el('div', '');
    postsWrap.style.display = 'flex';
    postsWrap.style.flexDirection = 'column';
    postsWrap.style.gap = '10px';

    const paintPosts = () => {
      const fq = safeText(uiState.forumQuery).trim().toLowerCase();
      const posts = (phoneState.forum.posts || []).filter(p => {
        if (uiState.forumBoard !== '全部' && p.board !== uiState.forumBoard) return false;
        if (fq) {
          const hay = `${p.title || ''} ${p.body || ''} ${p.region || ''} ${p.author || ''}`.toLowerCase();
          if (!hay.includes(fq)) return false;
        }
        return true;
      });
      const cards = [];
      if (!posts.length) {
        cards.push(el('div', 'xbw-p-card', fq ? `当前缓存里暂无“${uiState.forumQuery}”相关旧帖，点上方「刷见闻」让 AI 实时采集该地最新见闻！` : '该板块暂无帖子，点上方「刷见闻」生成最新动态。'));
      }
      posts.forEach(p => {
        const card = el('div', 'xbw-p-card');
        const top = el('div', 'xbw-p-row-wrap');
        top.append(el('span', 'xbw-p-pill is-ok', p.board || '见闻'), el('span', 'xbw-p-pill', p.region || '各地'));
        if (p.fromStorySeed) top.appendChild(el('span', 'xbw-p-pill is-warn', '剧情热议'));
        top.appendChild(el('span', 'xbw-p-muted', `${p.author} · ${p.time || ''}`));
        card.append(top, el('div', 'xbw-p-item-name', p.title), el('div', 'xbw-p-post-body', p.body));

        const actRow = el('div', 'xbw-p-row-wrap');
        const likeBtn = el('button', 'xbw-p-icon-btn', `👍 ${p.likes || 0}`);
        likeBtn.type = 'button';
        likeBtn.addEventListener('click', () => { p.likes = Number(p.likes || 0) + 1; savePhoneState(); paintPosts(); });
        const evalBtn = el('button', 'xbw-p-icon-btn is-accent', '刷熟人评价');
        evalBtn.type = 'button';
        evalBtn.disabled = Boolean(uiState.busyLabel);
        evalBtn.addEventListener('click', async () => {
          uiState.busyLabel = '刷新帖子评价中…';
          renderPhone();
          try {
            const added = await requestForumPostComments(p.id);
            showToast(`新增 ${added.length} 条评论！`);
          } catch (err) {
            showToast(`评价生成失败：${err.message}`, true);
          } finally {
            uiState.busyLabel = '';
            renderPhone();
          }
        });
        const syncPostBtn = el('button', 'xbw-p-icon-btn', '记入正文线索');
        syncPostBtn.type = 'button';
        syncPostBtn.addEventListener('click', () => {
          queueStorySyncItem('各地见闻坛', `玩家在论坛看到「${p.title}」（${p.region}）：${p.body.slice(0, 90)}`);
          showToast('已记入主线线索队列！');
        });
        actRow.append(likeBtn, evalBtn, syncPostBtn);
        card.appendChild(actRow);

        (p.comments || []).forEach(c => {
          const cm = el('div', 'xbw-p-comment');
          const cHead = el('div', 'xbw-p-row-wrap');
          cHead.appendChild(el('strong', '', c.author || '路人'));
          if (c.roleId) {
            const prof = resolveCharacterProfile(c.roleId);
            cHead.appendChild(el('span', 'xbw-p-pill is-ok', `熟人 · ${prof?.name || c.roleId}`));
          }
          cm.append(cHead, el('div', 'xbw-p-muted', c.text));
          card.appendChild(cm);
        });

        const replyRow = el('div', 'xbw-p-composer-row');
        const rIn = el('input');
        rIn.type = 'text';
        rIn.placeholder = '跟帖回复一句…';
        const rBtn = el('button', 'xbw-p-icon-btn', '回复');
        rBtn.type = 'button';
        rBtn.disabled = Boolean(uiState.busyLabel);
        rBtn.addEventListener('click', async () => {
          const txt = safeText(rIn.value).trim();
          if (!txt) return;
          p.comments.push({ author: safeText(stat?.身份?.姓名 || '玩家'), roleId: '', text: txt });
          savePhoneState();
          uiState.busyLabel = '等待坛友回应…';
          renderPhone();
          try {
            await requestForumPostComments(p.id, { userReplyText: txt });
          } catch {}
          uiState.busyLabel = '';
          renderPhone();
        });
        replyRow.append(rIn, rBtn);
        card.appendChild(replyRow);
        cards.push(card);
      });
      postsWrap.replaceChildren(...cards);
    };
    qIn.addEventListener('input', () => { uiState.forumQuery = qIn.value; paintPosts(); });
    paintPosts();
    scroll.appendChild(postsWrap);
    container.appendChild(scroll);

    // Bottom Drawer: Post Count Slider (1-6) + Wish Keywords
    const drawer = el('div', 'xbw-p-forum-drawer');
    const dHead = el('div', 'xbw-p-forum-drawer-head');
    dHead.appendChild(el('span', '', `刷帖设置（${uiState.forumPostCount} 条/次${uiState.forumWishKeywords ? ` · 许愿「${uiState.forumWishKeywords}」` : ''}）`));
    const toggleDrawerBtn = el('button', 'xbw-p-icon-btn is-compact-act', uiState.forumDrawerOpen ? '收起' : '展开许愿');
    toggleDrawerBtn.type = 'button';
    toggleDrawerBtn.addEventListener('click', () => {
      uiState.forumDrawerOpen = !uiState.forumDrawerOpen;
      renderPhone();
    });
    dHead.appendChild(toggleDrawerBtn);
    drawer.appendChild(dHead);

    if (uiState.forumDrawerOpen) {
      const sliderRow = el('div', 'xbw-p-wall-slider-row');
      const sliderLabel = el('span', 'xbw-p-muted', '刷帖条数：');
      const countSlider = el('input', 'xbw-p-wall-range');
      countSlider.type = 'range';
      countSlider.min = '1';
      countSlider.max = '6';
      countSlider.step = '1';
      countSlider.value = String(clamp(Math.round(Number(uiState.forumPostCount) || 3), 1, 6));
      countSlider.dataset.xbwForumSlider = 'count';
      countSlider.setAttribute('aria-label', '每次刷帖条数');
      const countVal = el('span', 'xbw-p-wall-slider-val', `${countSlider.value}条`);
      const onSliderChange = () => {
        const val = clamp(Math.round(Number(countSlider.value) || 3), 1, 6);
        uiState.forumPostCount = val;
        countVal.textContent = `${val}条`;
      };
      countSlider.addEventListener('input', onSliderChange);
      countSlider.addEventListener('change', onSliderChange);
      sliderRow.append(sliderLabel, countSlider, countVal);

      const wishRow = el('div', 'xbw-p-inline-row');
      const wishIn = el('input');
      wishIn.type = 'text';
      wishIn.placeholder = '想看的话题 / 许愿关键词（如：机神界秘闻 / 诺彭美食）…';
      wishIn.value = uiState.forumWishKeywords || '';
      wishIn.dataset.xbwForumWish = 'keywords';
      wishIn.addEventListener('input', () => { uiState.forumWishKeywords = wishIn.value; });
      const applyGenBtn = el('button', 'xbw-p-icon-btn is-accent', '按许愿刷帖');
      applyGenBtn.type = 'button';
      applyGenBtn.disabled = Boolean(uiState.busyLabel);
      applyGenBtn.addEventListener('click', doForumRefresh);
      wishRow.append(wishIn, applyGenBtn);

      drawer.append(sliderRow, wishRow);
    }
    container.appendChild(drawer);
  }

  // ---- TAB BOUNTIES: 7-WORK NOPON GUILD / COLONY COMMISSIONS & SETTLEMENT ----
  function renderBountiesTab(container) {
    const { ctx, bState, cfg } = ensureBountiesForActiveWork();
    const stat = getLiveStatData();
    const unit = getPhoneCurrencyUnit(stat);
    const genLocked = isStoryGenerating();
    const scroll = el('div', 'xbw-p-scroll');

    const formatRewardLine = bounty => {
      const parts = [];
      if (Number(bounty?.rewardGold) > 0) parts.push(`${Math.round(Number(bounty.rewardGold)).toLocaleString('en-US')} ${unit}`);
      (Array.isArray(bounty?.rewardItems) ? bounty.rewardItems : []).forEach(ri => {
        if (ri?.name && Number(ri.qty) > 0) parts.push(`${ri.name}×${Math.trunc(Number(ri.qty))}`);
      });
      if (isGachaEnabled()) {
        const gb = bounty?.gachaBonus || computeBountyGachaBonus(bounty);
        if (gb.crystalItem && gb.crystalQty > 0) parts.push(`${gb.crystalItem}×${gb.crystalQty}`);
        if (gb.shards > 0) parts.push(`起源碎片×${gb.shards}`);
      }
      return parts.join(' + ') || '荣誉记功';
    };

    if (uiState.creatingBounty) {
      const form = el('div', 'xbw-p-card');
      const fHead = el('div', 'xbw-p-row');
      fHead.appendChild(el('div', 'xbw-p-sec-head', '发布自主悬赏 / 自定义委托'));
      const backBtn = el('button', 'xbw-p-icon-btn', '← 返回委托板');
      backBtn.type = 'button';
      backBtn.addEventListener('click', () => { uiState.creatingBounty = false; renderPhone(); });
      fHead.appendChild(backBtn);
      form.appendChild(fHead);

      const tIn = el('input'); tIn.type = 'text'; tIn.placeholder = '委托标题（如：护送诺彭商队穿越雷雨原野）';
      tIn.value = uiState.bountyDraftTitle || '';
      tIn.addEventListener('input', () => { uiState.bountyDraftTitle = tIn.value; });
      const issIn = el('input'); issIn.type = 'text'; issIn.placeholder = '发布方（可选，默认：玩家自主悬赏）';
      issIn.value = uiState.bountyDraftIssuer || '';
      issIn.addEventListener('input', () => { uiState.bountyDraftIssuer = issIn.value; });
      const locIn = el('input'); locIn.type = 'text'; locIn.placeholder = `目标地点（默认：${ctx.location || '当前区域'}）`;
      locIn.value = uiState.bountyDraftLocation || '';
      locIn.addEventListener('input', () => { uiState.bountyDraftLocation = locIn.value; });
      const sumIn = el('textarea'); sumIn.placeholder = '委托背景与目标简述（接单后会生成多阶段幕后大纲）…';
      sumIn.value = uiState.bountyDraftSummary || '';
      sumIn.addEventListener('input', () => { uiState.bountyDraftSummary = sumIn.value; });

      const rewardRow = el('div', 'xbw-p-grid-2');
      const gIn = el('input'); gIn.type = 'number'; gIn.placeholder = `报酬${unit}`;
      gIn.value = uiState.bountyDraftGold || '400';
      gIn.addEventListener('input', () => { uiState.bountyDraftGold = gIn.value; });
      const itIn = el('input'); itIn.type = 'text'; itIn.placeholder = '附加道具报酬名称（可选）';
      itIn.value = uiState.bountyDraftItemName || '';
      itIn.addEventListener('input', () => { uiState.bountyDraftItemName = itIn.value; });
      rewardRow.append(gIn, itIn);

      const actRow = el('div', 'xbw-p-row-wrap');
      const addPoolBtn = el('button', 'xbw-p-icon-btn', '放入委托池');
      addPoolBtn.type = 'button';
      addPoolBtn.addEventListener('click', () => {
        const res = createCustomBounty({
          title: tIn.value,
          issuer: issIn.value,
          location: locIn.value,
          summary: sumIn.value,
          rewardGold: gIn.value,
          rewardItemName: itIn.value,
          autoAccept: false,
        });
        if (!res.ok) { showToast(res.error, true); return; }
        uiState.creatingBounty = false;
        uiState.bountyDraftTitle = '';
        uiState.bountyDraftSummary = '';
        uiState.bountySubtab = 'pool';
        showToast('已创建自主委托！');
        renderPhone();
      });
      const addAcceptBtn = el('button', 'xbw-p-icon-btn is-accent', '发布并立即接单');
      addAcceptBtn.type = 'button';
      addAcceptBtn.addEventListener('click', () => {
        const res = createCustomBounty({
          title: tIn.value,
          issuer: issIn.value,
          location: locIn.value,
          summary: sumIn.value,
          rewardGold: gIn.value,
          rewardItemName: itIn.value,
          autoAccept: true,
        });
        if (!res.ok) { showToast(res.error, true); return; }
        uiState.creatingBounty = false;
        uiState.bountyDraftTitle = '';
        uiState.bountyDraftSummary = '';
        uiState.bountySubtab = 'active';
        uiState.selectedBountyId = res.bounty.id;
        showToast('已发布并写入后台任务大纲！');
        renderPhone();
      });
      actRow.append(addPoolBtn, addAcceptBtn);
      form.append(tIn, issIn, locIn, sumIn, rewardRow, actRow);
      scroll.appendChild(form);
      container.appendChild(scroll);
      return;
    }

    if (uiState.selectedBountyId) {
      const target = (bState.active || []).find(b => b.id === uiState.selectedBountyId)
        || (bState.pool || []).find(b => b.id === uiState.selectedBountyId)
        || (bState.completed || []).find(b => b.id === uiState.selectedBountyId);
      if (!target) {
        uiState.selectedBountyId = '';
      } else {
        const card = el('div', 'xbw-p-card is-highlight');
        const topRow = el('div', 'xbw-p-row');
        const backBtn = el('button', 'xbw-p-icon-btn', '← 返回委托板');
        backBtn.type = 'button';
        backBtn.addEventListener('click', () => { uiState.selectedBountyId = ''; renderPhone(); });
        const statusText = target.status === 'active' ? '进行中' : (target.status === 'completed' ? '已验收结算' : '可接取');
        const statusCls = target.status === 'active' ? 'is-warn' : (target.status === 'completed' ? 'is-ok' : '');
        topRow.append(backBtn, el('span', `xbw-p-pill ${statusCls}`, statusText));
        card.appendChild(topRow);

        card.append(
          el('div', 'xbw-p-item-name', target.title),
          el('div', 'xbw-p-muted', `${target.rank || '委托'} · 发布方：${target.issuer} · 地点：${target.location}`),
          el('div', 'xbw-p-post-body', target.summary),
          el('div', 'xbw-p-pill is-ok', `约定报酬：${formatRewardLine(target)}`),
        );

        const stList = el('div', 'xbw-p-bounty-stage-list');
        stList.appendChild(el('div', 'xbw-p-sec-head', '多阶段推进大纲'));
        (target.stages || []).forEach(st => {
          stList.appendChild(el('div', 'xbw-p-bounty-stage', st));
        });
        card.appendChild(stList);

        if (target.status === 'active') {
          card.appendChild(el('div', 'xbw-p-muted', `已通过酒馆助手注入幕后任务大纲（Prompt ID: ${target.promptId || buildBountyPromptId(target.id)}）；剧情推进至验收完成并输出 <xbw_bounty_done id="${target.id}"/> 时自动入账，亦可在此手动验收。`));
          const acts = el('div', 'xbw-p-row-wrap');
          const confirmBtn = el('button', 'xbw-p-icon-btn is-accent', '✓ 确认完成并验收发奖');
          confirmBtn.type = 'button';
          confirmBtn.disabled = genLocked;
          confirmBtn.dataset.xbwBountyAction = 'complete';
          confirmBtn.addEventListener('click', async () => {
            const res = await completeBounty(target.id, { source: 'manual' });
            if (!res?.ok) { showToast(res?.error || '结算失败', true); return; }
            showToast(`委托「${target.title}」已验收结算（单号 ${res.receiptId}）！`);
            renderPhone();
          });
          const abandonBtn = el('button', 'xbw-p-icon-btn is-danger', '放弃委托');
          abandonBtn.type = 'button';
          abandonBtn.disabled = genLocked;
          abandonBtn.dataset.xbwBountyAction = 'abandon';
          abandonBtn.addEventListener('click', () => {
            const res = abandonBounty(target.id);
            if (!res?.ok) { showToast(res?.error || '放弃失败', true); return; }
            uiState.selectedBountyId = '';
            uiState.bountySubtab = 'pool';
            showToast('已放弃委托并清理后台注入大纲。');
            renderPhone();
          });
          acts.append(confirmBtn, abandonBtn);
          card.appendChild(acts);
        } else if (target.status === 'completed') {
          card.appendChild(el('div', 'xbw-p-bounty-receipt', `结算单号：${target.receiptId || 'LOCKED'} · 验收时间：${target.settledAt || '已入账'}${target.note ? ` · ${target.note}` : ''}`));
        } else {
          const accBtn = el('button', 'xbw-p-icon-btn is-accent', '接取委托并注入后台大纲');
          accBtn.type = 'button';
          accBtn.dataset.xbwBountyAction = 'accept';
          accBtn.addEventListener('click', () => {
            const res = acceptBounty(target.id);
            if (!res?.ok) { showToast(res?.error || '接取失败', true); return; }
            uiState.bountySubtab = 'active';
            showToast(`已接取「${target.title}」并注入多阶段大纲！`);
            renderPhone();
          });
          card.appendChild(accBtn);
        }
        scroll.appendChild(card);
        container.appendChild(scroll);
        return;
      }
    }

    // Main Bounties Board
    const headCard = el('div', 'xbw-p-card is-highlight');
    const headRow = el('div', 'xbw-p-row');
    headRow.appendChild(el('div', 'xbw-p-item-name', cfg.boardTitle));
    headRow.appendChild(el('span', 'xbw-p-pill is-ok', `${ctx.workName} · ${ctx.chapterTitle}`));
    headCard.appendChild(headRow);
    headCard.appendChild(el('div', 'xbw-p-muted', `发榜方：${cfg.issuer}。接单后自动把任务大纲注入后台上下文；剧情完成或手动验收后，原子结算货币与背包道具。`));

    const headActs = el('div', 'xbw-p-row-wrap');
    const refreshPoolBtn = el('button', 'xbw-p-icon-btn', '换一批委托');
    refreshPoolBtn.type = 'button';
    refreshPoolBtn.addEventListener('click', () => {
      refreshBountyPool({ useAi: false });
      showToast('已刷新当前作品委托池！');
      renderPhone();
    });
    const aiPoolBtn = el('button', 'xbw-p-icon-btn is-accent', 'AI 刷定制委托');
    aiPoolBtn.type = 'button';
    aiPoolBtn.disabled = Boolean(uiState.busyLabel);
    aiPoolBtn.addEventListener('click', async () => {
      uiState.busyLabel = '生成当期委托中…';
      renderPhone();
      try {
        await refreshBountyPool({ useAi: true });
        showToast('已按当前剧情生成新委托！');
      } catch (err) {
        showToast(`AI 刷委托失败：${err.message}`, true);
      } finally {
        uiState.busyLabel = '';
        renderPhone();
      }
    });
    const createBtn = el('button', 'xbw-p-icon-btn is-gold', '+ 发布悬赏');
    createBtn.type = 'button';
    createBtn.addEventListener('click', () => { uiState.creatingBounty = true; renderPhone(); });
    headActs.append(refreshPoolBtn, aiPoolBtn, createBtn);
    headCard.appendChild(headActs);
    scroll.appendChild(headCard);

    const subTabs = el('div', 'xbw-p-bounty-subtabs');
    [
      ['pool', `可接取 (${bState.pool.length})`],
      ['active', `进行中 (${bState.active.length})`],
      ['completed', `已完成 (${bState.completed.length})`],
    ].forEach(([k, lbl]) => {
      const tb = el('button', `xbw-p-bounty-tab${uiState.bountySubtab === k ? ' is-active' : ''}`, lbl);
      tb.type = 'button';
      tb.dataset.bountySubtab = k;
      tb.addEventListener('click', () => { uiState.bountySubtab = k; renderPhone(); });
      subTabs.appendChild(tb);
    });
    scroll.appendChild(subTabs);

    const list = uiState.bountySubtab === 'active'
      ? (bState.active || [])
      : (uiState.bountySubtab === 'completed' ? (bState.completed || []) : (bState.pool || []));

    if (!list.length) {
      const emptyMsg = uiState.bountySubtab === 'active'
        ? '当前暂无进行中的委托，可去「可接取」挑一张或点击「+ 发布悬赏」。'
        : (uiState.bountySubtab === 'completed' ? '暂未完成任何委托，完成后会在这里保留验收结算单号。' : '当前委托池已全部接完，点「换一批委托」或「AI 刷定制委托」获取新任务。');
      scroll.appendChild(el('div', 'xbw-p-card', emptyMsg));
    } else {
      list.forEach(item => {
        const card = el('div', `xbw-p-card${item.status === 'active' ? ' is-gold' : ''}`);
        card.dataset.bountyId = item.id;
        const rTop = el('div', 'xbw-p-row-wrap');
        rTop.append(
          el('span', 'xbw-p-pill is-ok', item.rank || '委托'),
          el('span', 'xbw-p-pill', item.location || '各地'),
          el('span', 'xbw-p-muted', item.issuer || cfg.issuer),
        );
        card.append(
          rTop,
          el('div', 'xbw-p-item-name', item.title),
          el('div', 'xbw-p-muted', item.summary),
          el('div', 'xbw-p-pill', `报酬：${formatRewardLine(item)}`),
        );
        if (item.status === 'completed' && item.receiptId) {
          card.appendChild(el('div', 'xbw-p-bounty-receipt', `✓ 结算单号 ${item.receiptId} · ${item.settledAt || '已入账'}`));
        }
        const acts = el('div', 'xbw-p-row-wrap');
        const detailBtn = el('button', 'xbw-p-icon-btn', '详情与大纲');
        detailBtn.type = 'button';
        detailBtn.addEventListener('click', () => {
          uiState.selectedBountyId = item.id;
          renderPhone();
        });
        acts.appendChild(detailBtn);
        if (item.status === 'available' || !item.status) {
          const accBtn = el('button', 'xbw-p-icon-btn is-accent', '接取委托');
          accBtn.type = 'button';
          accBtn.dataset.xbwBountyAction = 'accept';
          accBtn.addEventListener('click', () => {
            const res = acceptBounty(item.id);
            if (!res?.ok) { showToast(res?.error || '接取失败', true); return; }
            uiState.bountySubtab = 'active';
            showToast(`已接取「${item.title}」并注入幕后大纲！`);
            renderPhone();
          });
          acts.appendChild(accBtn);
        } else if (item.status === 'active') {
          const doneBtn = el('button', 'xbw-p-icon-btn is-accent', '确认完成发奖');
          doneBtn.type = 'button';
          doneBtn.disabled = genLocked;
          doneBtn.dataset.xbwBountyAction = 'complete';
          doneBtn.addEventListener('click', async () => {
            const res = await completeBounty(item.id, { source: 'manual' });
            if (!res?.ok) { showToast(res?.error || '结算失败', true); return; }
            showToast(`已结算「${item.title}」报酬！`);
            renderPhone();
          });
          const abBtn = el('button', 'xbw-p-icon-btn is-danger', '放弃');
          abBtn.type = 'button';
          abBtn.disabled = genLocked;
          abBtn.dataset.xbwBountyAction = 'abandon';
          abBtn.addEventListener('click', () => {
            const res = abandonBounty(item.id);
            if (!res?.ok) { showToast(res?.error || '放弃失败', true); return; }
            showToast('已放弃该委托并清理后台注入大纲。');
            renderPhone();
          });
          acts.append(doneBtn, abBtn);
        }
        card.appendChild(acts);
        scroll.appendChild(card);
      });
    }
    container.appendChild(scroll);
  }

  // ---- TAB 4: ORIGIN SHARD RESONANCE ALTAR v2.0 (4 Subtabs, Bounties, Dual-Track Rewards, 10-Pull & Starlight Shop) ----
  function makeGachaWebpIcon(url, alt, cls = '', fallbackGlyph = '◈') {
    const clean = sanitizeAssetUrl(url);
    if (clean) {
      const img = el('img', cls);
      img.src = resolvePhoneMediaSrc(clean);
      img.alt = safeText(alt);
      img.loading = 'lazy';
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      let retriedDirect = false;
      img.addEventListener('error', () => {
        if (!retriedDirect && img.getAttribute('src')?.startsWith('blob:')) {
          retriedDirect = true;
          HOST.__XBW_MEDIA_CACHE__?.evict?.(clean);
          img.src = clean;
          return;
        }
        img.replaceWith(el('span', cls ? `${cls} is-fallback` : '', fallbackGlyph));
      });
      return img;
    }
    return el('span', cls, fallbackGlyph);
  }

  function renderGachaTab(container) {
    if (!isGachaEnabled()) {
      uiState.activeTab = 'home';
      renderHomeTab(container);
      return;
    }
    const scroll = el('div', 'xbw-p-scroll is-gacha');
    const g = phoneState.gacha;
    const stat = getLiveStatData();
    const workId = activeWorkId(stat);
    const workCfg = WORK_NATIVE_POOL_CONFIG[workId] || WORK_NATIVE_POOL_CONFIG.xb2;
    const liveShards = getLiveOriginShards(stat);
    const crystalStocks = getLiveCrystalStocks(stat);
    const dynamicLuck = computeDynamicLuck(stat);
    const bountySummary = getUnclaimedMilestoneSummary(stat);

    const ownedTotalCount = new Set([
      ...(g.ownedRareIds || []),
      ...(g.ownedGuestIds || []),
      ...(g.ownedHeroIds || []),
    ]).size;

    // 4 Subtabs: 祭坛 | 里程碑 (zero red-dots) | 图鉴·养成 | 兑换·记录
    const subNav = el('div', 'xbw-p-gacha-subtabs');
    const subTabs = [
      ['pull', '祭坛'],
      ['bounties', '里程碑'],
      ['codex', `图鉴 ${ownedTotalCount}`],
      ['shop', '兑换·记录'],
    ];
    subTabs.forEach(([id, label]) => {
      const b = el('button', `xbw-p-gacha-subtab${uiState.gachaViewSubtab === id ? ' is-active' : ''}`);
      b.type = 'button';
      b.dataset.subtab = id;
      b.appendChild(el('span', '', label));
      b.addEventListener('click', () => { uiState.gachaViewSubtab = id; renderPhone(); });
      subNav.appendChild(b);
    });
    scroll.appendChild(subNav);

    if (uiState.gachaViewSubtab === 'bounties') {
      renderGachaBountiesView(scroll, bountySummary);
      container.appendChild(scroll);
      return;
    }
    if (uiState.gachaViewSubtab === 'codex') {
      renderGachaCodexView(scroll);
      container.appendChild(scroll);
      return;
    }
    if (uiState.gachaViewSubtab === 'shop') {
      renderGachaShopAndHistoryView(scroll);
      container.appendChild(scroll);
      return;
    }

    // 3 Clear Pool Tabs (Pool 1 Work-Native | Pool 2 Guest Dual-Form Limited | Pool 3 Origin Bond)
    const activePool = ['work_native', 'alrest_blade', 'guest_limited', 'origin_hero'].includes(uiState.gachaPoolMode)
      ? uiState.gachaPoolMode
      : 'work_native';
    const isPool1 = activePool === 'work_native' || activePool === 'alrest_blade';
    const poolTabs = el('div', 'xbw-p-pool-tabs');
    [
      ['work_native', workCfg.title, isPool1, `${workCfg.sub}`],
      ['guest_limited', '异域双形态UP', activePool === 'guest_limited', '卡提希娅（可切芙露德莉斯双形态）'],
      ['origin_hero', '时空结缘池', activePool === 'origin_hero', '原著人物结缘邂逅契机'],
    ].forEach(([mode, title, selected, sub]) => {
      const btn = el('button', `xbw-p-pool-tab${selected ? ' is-active' : ''}`);
      btn.type = 'button';
      btn.dataset.poolMode = mode;
      btn.title = sub;
      btn.append(el('span', '', title), el('small', '', sub));
      btn.addEventListener('click', () => {
        uiState.gachaPoolMode = mode;
        renderPhone();
      });
      poolTabs.appendChild(btn);
    });
    scroll.appendChild(poolTabs);

    // Pool Context / Guest Showcase Banner
    const guestRegistry = getGuestRegistry();
    const featuredGuest = guestRegistry[0] || null;
    const guestStatus = featuredGuest ? getOpeningGuestStatus(featuredGuest.id, stat) : null;

    if (activePool === 'guest_limited' && featuredGuest) {
      if (guestStatus?.isDisabled) {
        const sleepCard = el('div', 'xbw-p-card xbw-p-guest-disabled-note');
        sleepCard.append(
          el('div', 'xbw-p-sec-head', `异域来客限定池休眠中（${featuredGuest.name}）`),
          el('div', 'xbw-p-muted', '检测到当前存档在开场大厅勾选了「本局不启用该异域来客」，限定 UP 池已安全折叠保护，切换本作专属池或时空结缘池即可照常抽卡。'),
        );
        scroll.appendChild(sleepCard);
      } else {
        const showcase = el('div', 'xbw-p-guest-showcase');
        const forms = featuredGuest.forms || [];
        const previewForm = forms.find(f => f.id === uiState.gachaGuestFormPreviewId)
          || resolveGuestFormEntry(featuredGuest, featuredGuest.defaultFormId)
          || forms[0];
        if (previewForm?.accentColor) {
          showcase.style.borderColor = previewForm.accentColor;
        }
        const topBar = el('div', 'xbw-p-row');
        const statusTxt = guestStatus?.isOwned
          ? `已同行 · 再抽转化共鸣突破 Lv.${Number(guestStatus.breakthroughLevel || 0) + 1} (+35星辉/+1史诗晶片)`
          : `限定 SSR UP · 首抽即解锁「${featuredGuest.name}」（可切芙露德莉斯双形态）`;
        topBar.append(
          el('span', 'xbw-p-pill is-gold', `${featuredGuest.rarity}`),
          el('span', `xbw-p-pill${guestStatus?.isOwned ? ' is-ok' : ''}`, statusTxt),
        );
        showcase.appendChild(topBar);

        const body = el('div', 'xbw-p-guest-showcase-body');
        const artWrap = el('div', 'xbw-p-guest-portrait-wrap');
        const artUrl = sanitizeAssetUrl(previewForm?.portraitUrls?.[0] || previewForm?.avatarUrl || '');
        if (artUrl) {
          const img = el('img', 'xbw-p-guest-portrait');
          img.src = resolvePhoneMediaSrc(artUrl);
          img.alt = previewForm?.name || featuredGuest.name;
          img.loading = 'lazy';
          img.decoding = 'async';
          img.referrerPolicy = 'no-referrer';
          img.addEventListener('error', () => img.remove(), { once: true });
          artWrap.appendChild(img);
        }
        const infoCol = el('div', 'xbw-p-guest-info');
        infoCol.append(
          el('div', 'xbw-p-item-name', `${previewForm?.name || featuredGuest.name}${previewForm?.title ? ` · ${previewForm.title}` : ''}`),
          el('div', 'xbw-p-muted', `${featuredGuest.element}属性 · ${featuredGuest.weapon} · ${previewForm?.power || 'SSR'}${previewForm?.height ? ` · ${previewForm.height}` : ''}`),
          el('div', 'xbw-p-post-body', previewForm?.persona || previewForm?.identity || ''),
        );
        const switcherRow = el('div', 'xbw-p-guest-form-switch');
        forms.forEach(f => {
          const fp = el('button', `xbw-p-form-pill${previewForm?.id === f.id ? ' is-active' : ''}`, `${f.name} · ${f.title || f.id}`);
          fp.type = 'button';
          fp.dataset.formPreview = f.id;
          fp.addEventListener('click', () => {
            uiState.gachaGuestFormPreviewId = f.id;
            renderPhone();
          });
          switcherRow.appendChild(fp);
        });
        infoCol.appendChild(switcherRow);
        body.append(artWrap, infoCol);
        showcase.appendChild(body);
        scroll.appendChild(showcase);
      }
    } else if (isPool1) {
      const p1Banner = el('div', 'xbw-p-card');
      const p1Row = el('div', 'xbw-p-row');
      const p1Meta = el('div', 'xbw-p-item-main');
      p1Meta.append(
        el('div', 'xbw-p-sec-head', activePool === 'alrest_blade' ? '跨界自选 · 阿尔斯特 22 稀有异刃池' : workCfg.title),
        el('div', 'xbw-p-muted', activePool === 'alrest_blade'
          ? '已主动切至阿尔斯特 22 稀有异刃卡池，全部复用 22 张高清立绘头像。'
          : workCfg.bannerHint),
      );
      p1Row.appendChild(p1Meta);
      if (!workCfg.useRareBlades) {
        const subSwitch = el(
          'button',
          `xbw-p-icon-btn is-compact-act${activePool === 'alrest_blade' ? ' is-gold' : ''}`,
          activePool === 'alrest_blade' ? `返回${workId.toUpperCase()}专属` : '跨界·22异刃池',
        );
        subSwitch.type = 'button';
        subSwitch.dataset.action = 'toggle-alrest-cross';
        subSwitch.addEventListener('click', () => {
          uiState.gachaPoolMode = activePool === 'alrest_blade' ? 'work_native' : 'alrest_blade';
          renderPhone();
        });
        p1Row.appendChild(subSwitch);
      }
      p1Banner.appendChild(p1Row);
      scroll.appendChild(p1Banner);
    } else if (activePool === 'origin_hero') {
      const p3Banner = el('div', 'xbw-p-card');
      p3Banner.append(
        el('div', 'xbw-p-sec-head', '时空结缘池 · 邂逅契机信物'),
        el('div', 'xbw-p-muted', '抽出贴合原著定位与真实战力的「结缘邂逅契机（信物）」，入队可选「作为旅途自然偶遇伏笔注入」或「先发一封以太私信结识」。'),
      );
      scroll.appendChild(p3Banner);
    }

    // Core Resonance Altar Stage
    const crystal = CRYSTAL_TYPES[uiState.gachaCrystal] || CRYSTAL_TYPES.rare;
    const stage = el('div', 'xbw-p-gacha-stage');
    const altarUrl = sanitizeAssetUrl(GACHA_UI_ASSETS.altarBg);
    if (altarUrl) {
      const bgImg = el('img', 'xbw-p-gacha-altar-bg');
      bgImg.src = resolvePhoneMediaSrc(altarUrl);
      bgImg.alt = '';
      bgImg.setAttribute('aria-hidden', 'true');
      bgImg.loading = 'lazy';
      bgImg.decoding = 'async';
      bgImg.referrerPolicy = 'no-referrer';
      bgImg.addEventListener('error', () => bgImg.remove(), { once: true });
      stage.appendChild(bgImg);
    }
    stage.appendChild(el('div', 'xbw-p-gacha-altar-scrim'));

    const activeCrystalUrl = activePool === 'origin_hero'
      ? GACHA_UI_ASSETS.crystals.origin
      : crystal.iconUrl;
    const crystalWrap = el('div', `xbw-p-crystal-wrap${uiState.gachaAnimating ? ' is-pulsing' : ''}`);
    crystalWrap.appendChild(makeGachaWebpIcon(activeCrystalUrl, crystal.itemName, 'xbw-p-crystal-img', '◈'));
    stage.appendChild(crystalWrap);

    const curRow = el('div', 'xbw-p-gacha-currencies');
    curRow.appendChild(el('div', 'xbw-p-gacha-shard-pill', `💠 持有起源碎片：${liveShards} 枚（优先耗背包水晶）`));
    const starPill = el('div', 'xbw-p-gacha-star-pill');
    starPill.append(
      makeGachaWebpIcon(GACHA_UI_ASSETS.rewards.starlight, '星辉晶核', 'xbw-p-inline-ico', '✨'),
      el('span', '', `星辉晶核：${Number(g.starlightCores || 0)}`),
    );
    curRow.appendChild(starPill);
    stage.appendChild(curRow);

    const stockRow = el('div', 'xbw-p-row-wrap');
    stockRow.append(
      el('span', 'xbw-p-pill', `普通水晶 ×${crystalStocks.common}`),
      el('span', 'xbw-p-pill', `稀有水晶 ×${crystalStocks.rare}`),
      el('span', 'xbw-p-pill is-gold', `史诗水晶 ×${crystalStocks.legendary}`),
      el('span', 'xbw-p-pill is-ok', `动态幸运 ${dynamicLuck}`),
    );
    stage.appendChild(stockRow);

    if (uiState.gachaAnimating) {
      const hints = ['正在校准核心同调回路…', '第一道星环共鸣中…', '以太光柱汇集完毕…', '同调显现——揭晓共鸣成果！'];
      stage.appendChild(el('div', 'xbw-p-item-name', hints[uiState.gachaSilhouetteStep] || '同调共鸣中…'));
    } else {
      stage.appendChild(el('div', 'xbw-p-item-name', `${crystal.label} · 40小保底 ${Number(g.pity40 || 0)}/40`));
      stage.appendChild(el('div', 'xbw-p-muted', `已抽 ${g.totalPulls} 次 · 80硬保底 ${Number(g.pity80 || 0)}/80 · 十连保底高价值绝不歪甜点`));
    }
    const pityBar = el('div', 'xbw-p-pity-bar');
    const pityFill = el('div', 'xbw-p-pity-fill');
    pityFill.style.width = `${clamp(Math.round(((Number(g.pity80 || 0)) / 80) * 100), 0, 100)}%`;
    pityBar.appendChild(pityFill);
    stage.appendChild(pityBar);
    scroll.appendChild(stage);

    // Crystal Selector (showing real MVU bag crystal stock!)
    const cGrid = el('div', 'xbw-p-grid-3');
    Object.values(CRYSTAL_TYPES).forEach(c => {
      const stk = crystalStocks[c.id] || 0;
      const btn = el('button', `xbw-p-choice${uiState.gachaCrystal === c.id ? ' is-selected' : ''}`);
      btn.type = 'button';
      btn.append(
        makeGachaWebpIcon(c.iconUrl, c.shortLabel, 'xbw-p-crystal-mini', '💎'),
        el('span', '', `${c.shortLabel} (${stk})`),
        el('small', 'xbw-p-muted', stk > 0 ? `优先耗水晶 · 缺耗${c.shardCost}碎` : `缺水晶耗 ${c.shardCost} 碎片`),
      );
      btn.addEventListener('click', () => { uiState.gachaCrystal = c.id; renderPhone(); });
      cGrid.appendChild(btn);
    });
    scroll.appendChild(cGrid);

    // Intuitive Heart Wish Slot (replaces legacy raw booster grid copy)
    const bCard = el('div', 'xbw-p-card');
    const bHead = el('div', 'xbw-p-row');
    bHead.appendChild(el('div', 'xbw-p-sec-head', '心愿定向槽（点选属性倾向；有增幅器可加码加成）'));
    if (uiState.gachaBooster) {
      const clearB = el('button', 'xbw-p-icon-btn is-compact-act', '清空心愿');
      clearB.type = 'button';
      clearB.addEventListener('click', () => { uiState.gachaBooster = ''; uiState.gachaBoosterCount = 0; renderPhone(); });
      bHead.appendChild(clearB);
    }
    bCard.appendChild(bHead);
    const wishRow = el('div', 'xbw-p-wish-row');
    Object.values(IDEA_BOOSTERS).forEach(b => {
      const stock = Math.max(0, Math.trunc(Number(g.boosters[b.id] || 0)));
      const active = uiState.gachaBooster === b.id;
      const pill = el('button', `xbw-p-wish-slot${active ? ' is-active' : ''}`);
      pill.type = 'button';
      pill.append(
        makeGachaWebpIcon(b.iconUrl, b.itemName, 'xbw-p-inline-ico', '⚗️'),
        el('span', '', `${b.elements.join('/')}心愿 (瓶×${stock})`),
      );
      pill.addEventListener('click', () => {
        if (active) {
          uiState.gachaBooster = '';
          uiState.gachaBoosterCount = 0;
        } else {
          uiState.gachaBooster = b.id;
          uiState.gachaBoosterCount = stock > 0 ? Math.min(1, stock) : 0;
        }
        renderPhone();
      });
      wishRow.appendChild(pill);
    });
    bCard.appendChild(wishRow);
    if (uiState.gachaBooster && IDEA_BOOSTERS[uiState.gachaBooster]) {
      const b = IDEA_BOOSTERS[uiState.gachaBooster];
      const stock = Math.max(0, Math.trunc(Number(g.boosters[b.id] || 0)));
      const curUse = clamp(uiState.gachaBoosterCount, 0, Math.min(5, stock));
      const ampRow = el('div', 'xbw-p-row');
      ampRow.appendChild(el('span', 'xbw-p-muted', `已定向「${b.elements.join('/')}」；附加${b.itemName}加强出率（库存 ${stock}）：`));
      const stepper = el('div', 'xbw-p-stepper');
      const minusBtn = el('button', 'xbw-p-step-btn', '-');
      minusBtn.type = 'button';
      minusBtn.disabled = curUse <= 0;
      minusBtn.addEventListener('click', () => {
        uiState.gachaBoosterCount = Math.max(0, curUse - 1);
        renderPhone();
      });
      const numEl = el('span', 'xbw-p-step-num', String(curUse));
      const plusBtn = el('button', 'xbw-p-step-btn', '+');
      plusBtn.type = 'button';
      plusBtn.disabled = curUse >= Math.min(5, stock);
      plusBtn.addEventListener('click', () => {
        uiState.gachaBoosterCount = Math.min(Math.min(5, stock), curUse + 1);
        renderPhone();
      });
      stepper.append(minusBtn, numEl, plusBtn);
      ampRow.appendChild(stepper);
      bCard.appendChild(ampRow);
    }
    scroll.appendChild(bCard);

    // Pull Execution (×1 / ×5 / ×10 with Real Crystal Priority & High-Grade No-Dessert Guarantee)
    const runPulls = async count => {
      if (uiState.gachaAnimating) return;
      if (activePool === 'guest_limited' && guestStatus?.isDisabled) {
        showToast('该异域来客在开场大厅已设为本局不启用，限定池处于休眠状态。', true);
        return;
      }
      const preCost = computeBatchPullCost(crystal.id, count, stat);
      if (!preCost.affordable) {
        showToast(`起源碎片不足 ${preCost.shardCost} 枚（已计入背包水晶 ×${preCost.crystalUsed}，当前仅剩 ${preCost.liveShards} 枚），完成委托可自动获赠水晶与碎片！`, true);
        return;
      }
      const reducedMotion = Boolean(apiSettings.skipGachaAnimation)
        || Boolean(HOST.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
      if (!reducedMotion) {
        uiState.gachaAnimating = true;
        for (const step of [1, 2, 3]) {
          uiState.gachaSilhouetteStep = step;
          renderPhone();
          await new Promise(r => HOST.setTimeout(r, 220));
        }
        uiState.gachaAnimating = false;
      }
      const batch = rollResonanceBatch({
        count,
        crystalType: uiState.gachaCrystal,
        boosterId: uiState.gachaBooster,
        boosterPerPull: uiState.gachaBoosterCount,
        poolMode: activePool,
        wishRoleId: uiState.gachaWishRoleId,
      });
      if (!batch.ok) {
        showToast(batch.error, true);
        renderPhone();
        return;
      }
      uiState.gachaLatestResults = batch.results;
      if (uiState.gachaBooster) {
        uiState.gachaBoosterCount = Math.min(uiState.gachaBoosterCount, Number(g.boosters[uiState.gachaBooster] || 0));
      }
      const rareHits = batch.results.filter(x => x.result.isRare || x.result.isGuestBreakthrough);
      const msg = rareHits.length
        ? `✨ 共鸣成功！收获 ${rareHits.map(x => `「${x.result.name}」`).join('、')}！`
        : (count === 10
          ? '十连共鸣完成（优先扣除背包水晶、保底高阶装备/晶片且绝不歪甜点，额外赠 星辉晶核 ×5）！'
          : `同调完成，收获 ${batch.results.length} 项战利品与星辉晶核！`);
      showToast(msg);
      renderPhone();
    };

    const pullRow = el('div', 'xbw-p-gacha-pull-grid');
    const c1 = computeBatchPullCost(crystal.id, 1, stat);
    const c5 = computeBatchPullCost(crystal.id, 5, stat);
    const c10 = computeBatchPullCost(crystal.id, 10, stat);
    const fmtCost = info => {
      if (info.crystalUsed > 0 && info.shardCost > 0) return `耗${info.crystalUsed}水+${info.shardCost}碎`;
      if (info.crystalUsed > 0) return `耗 ${info.crystalUsed} 枚实体水晶`;
      return `耗 ${info.shardCost} 碎片`;
    };
    const isGuestBlocked = activePool === 'guest_limited' && Boolean(guestStatus?.isDisabled);
    const mkPullBtn = (cls, title, sub, n) => {
      const btn = el('button', `xbw-p-icon-btn xbw-p-pull-btn ${cls}`);
      btn.type = 'button';
      btn.disabled = uiState.gachaAnimating || isGuestBlocked;
      btn.append(el('span', '', title), el('small', '', sub));
      btn.addEventListener('click', () => runPulls(n));
      return btn;
    };
    pullRow.append(
      mkPullBtn('is-accent', '同调 ×1', fmtCost(c1), 1),
      mkPullBtn('is-accent', '五连 ×5', fmtCost(c5), 5),
      mkPullBtn('is-gold', '十连 ×10', `${fmtCost(c10)}·保底高价值`, 10),
    );
    scroll.appendChild(pullRow);

    // Latest Pull Results (Guest Dual-Form + Bond Tokens + Rare Blades + Substantive Gear/Chips)
    if (uiState.gachaLatestResults.length) {
      scroll.appendChild(el('div', 'xbw-p-sec-head', `本次同调成果（共 ${uiState.gachaLatestResults.length} 项）`));
      uiState.gachaLatestResults.forEach(({ result, pityTriggered, pity40Triggered, pity80Triggered }) => {
        const isGold = Boolean(result.isRare || result.isHighGradeItem || result.isDuplicateConversion);
        const card = el('div', `xbw-p-card${isGold ? ' is-gold' : ''}`);
        const top = el('div', 'xbw-p-row');
        const left = el('div', 'xbw-p-row');
        if (result.isItemReward || result.isDuplicateConversion) {
          const thumb = el('div', 'xbw-p-reward-thumb');
          thumb.appendChild(makeGachaWebpIcon(result.iconUrl, result.name, '', '✨'));
          left.appendChild(thumb);
        } else {
          left.appendChild(buildAvatarNode(result.id, result.name, '', result.work || workId));
        }
        const info = el('div', 'xbw-p-item-main');
        const badges = [
          pity80Triggered ? '【80硬保底】' : (pity40Triggered ? '【40小保底】' : (pityTriggered ? '【保底触发】' : '')),
          result.isTenPullGuarantee ? '【十连高阶保底】' : '',
          result.isGuest ? '【双形态已全解锁】' : '',
        ].filter(Boolean).join('');
        info.appendChild(el('div', 'xbw-p-item-name', `${result.name} · ${result.rarity}`));
        info.appendChild(el('div', 'xbw-p-muted', `${result.element} · ${result.weapon} · ${result.power}${badges ? ` ${badges}` : ''}`));
        left.appendChild(info);
        top.appendChild(left);
        if ((result.isRare || result.isSsrEquipment) && safeText(result.rarity).includes('SSR')) {
          top.appendChild(makeGachaWebpIcon(GACHA_UI_ASSETS.rewards.ssr_crest, 'SSR', 'xbw-p-ssr-crest', '👑'));
        }
        card.appendChild(top);
        card.appendChild(el('div', 'xbw-p-post-body', result.isItemReward || result.isDuplicateConversion ? result.greeting : `「${result.greeting}」`));

        const acts = el('div', 'xbw-p-row-wrap');
        if (result.isItemReward || result.isDuplicateConversion) {
          acts.appendChild(el('span', 'xbw-p-pill is-ok', result.isGuestBreakthrough
            ? '✓ 突破阶 +1、星辉 +35、史诗晶片入包'
            : (result.isDuplicateConversion ? '✓ 已入账星辉与增幅器' : '✓ 已自动写入 MVU 背包')));
        } else if (result.isBondToken) {
          const bStory = el('button', 'xbw-p-icon-btn is-accent', '作为旅途自然偶遇伏笔注入');
          bStory.type = 'button';
          bStory.addEventListener('click', async () => {
            await deployPullToStoryAndStatusBar(result, { addAsFriend: false, initialPresence: false, deployMethod: 'story_foreshadow' });
            showToast(`已将「${result.name}」列为旅途自然偶遇伏笔，不突兀瞬移！`);
            renderPhone();
          });
          const bDm = el('button', 'xbw-p-icon-btn is-gold', '先发来一封以太私信结识');
          bDm.type = 'button';
          bDm.addEventListener('click', async () => {
            await deployPullToStoryAndStatusBar(result, { addAsFriend: true, initialPresence: false, deployMethod: 'ether_dm' });
            showToast(`已触发「${result.name}」以太私信初识（据点待命中）！`);
            renderPhone();
          });
          acts.append(bStory, bDm);
        } else {
          const deployBtn = el('button', 'xbw-p-icon-btn is-accent', result.isGuest ? '结缘入队（解锁双形态·据点待命）' : '结缘入队（据点待命）');
          deployBtn.type = 'button';
          deployBtn.addEventListener('click', async () => {
            const res = await deployPullToStoryAndStatusBar(result, { addAsFriend: true, initialPresence: false });
            showToast(res.mvuCommitted
              ? `已将「${result.name}」设为据点待命写入状态栏并加好友；随时可在图鉴点「设为随行（上限3人）」！`
              : `已将「${result.name}」加入觉醒队列与小手机好友！`);
            renderPhone();
          });
          acts.appendChild(deployBtn);
          if (result.isCommonBlade) {
            const relBtn = el('button', 'xbw-p-icon-btn', '放生换增幅器 +4星辉 +8保底');
            relBtn.type = 'button';
            relBtn.addEventListener('click', () => {
              const res = releaseCommonBlade(result.id);
              if (res.ok) {
                uiState.gachaLatestResults = uiState.gachaLatestResults.filter(x => x.result.id !== result.id);
                showToast(`已返还云海，获得 ${res.boosterName} ×1、星辉 +${res.starlightGained}、保底 +${res.pityAdded}！`);
                renderPhone();
              }
            });
            acts.appendChild(relBtn);
          }
        }
        card.appendChild(acts);
        scroll.appendChild(card);
      });
    }
    container.appendChild(scroll);
  }

  function renderGachaBountiesView(scroll, summary) {
    const headCard = el('div', 'xbw-p-card is-highlight');
    const row = el('div', 'xbw-p-row');
    row.appendChild(el('div', 'xbw-p-sec-head', '委托产水与自动里程碑总览（无手动红点打卡）'));
    const goBountyBtn = el('button', 'xbw-p-icon-btn is-accent is-compact-act', '前往委托应用');
    goBountyBtn.type = 'button';
    goBountyBtn.addEventListener('click', () => {
      uiState.activeTab = 'bounties';
      renderPhone();
    });
    row.appendChild(goBountyBtn);
    headCard.appendChild(row);
    headCard.appendChild(el('div', 'xbw-p-muted', `3.0 版已取消繁琐的每层手动清红点打卡。完成「委托」应用中的商会/殖民地悬赏将自动附赠核心水晶与起源碎片；章节首次推进与同伴好感里程碑亦会自动入账（已自动结算 ${summary.claimedCount} 项）。`));
    scroll.appendChild(headCard);

    const rulesCard = el('div', 'xbw-p-card');
    rulesCard.appendChild(el('div', 'xbw-p-sec-head', '3.0 核心产水循环（自动入账 · Swipe 严格防重）'));
    [
      '• 商会委托自动产水：完成每项悬赏结算时按赏金自动附赠「普通/稀有核心水晶」与 2~8 枚起源碎片，实现接委托 → 跑剧情 → 拿钱+水晶 → 抽卡养成的闭环！',
      '• 章节首次推进：每次正式进入第 2 章及后续新章节时，自动入账 +1 稀有核心水晶 + 10 起源碎片（并弹轻提示）。',
      '• 同伴羁绊里程碑：任意同伴好感度首次达到 40 / 75 / 90 时，自动入账 6 / 10 / 15 起源碎片 + 对应普通/稀有/史诗核心水晶（90 好感再赠 1 枚理念增幅器）。',
      '• 商会信用点直购：前往「兑换·记录」页签，可使用冒险赚取的信用点限量兑换普通/稀有/史诗核心水晶！',
    ].forEach(txt => rulesCard.appendChild(el('div', 'xbw-p-muted', txt)));
    scroll.appendChild(rulesCard);

    const logList = Array.isArray(summary.autoLog) ? summary.autoLog : [];
    const logCard = el('div', 'xbw-p-card');
    logCard.appendChild(el('div', 'xbw-p-sec-head', `自动入账记录（最近 ${logList.length} 笔）`));
    if (!logList.length) {
      logCard.appendChild(el('div', 'xbw-p-muted', '推进到新章节、提升同伴好感至 40/75/90 或完成一次委托后，系统将自动记账并在此留痕。'));
    } else {
      logList.slice(0, 16).forEach(entry => {
        const lr = el('div', 'xbw-p-row');
        lr.append(
          el('span', 'xbw-p-item-name', entry.title || '自动里程碑'),
          el('span', 'xbw-p-muted', `+${entry.shards || 0} 碎片${entry.crystalName ? ` +${entry.crystalName}` : ''} · ${entry.at || ''}`),
        );
        logCard.appendChild(lr);
      });
    }
    scroll.appendChild(logCard);
  }

  function renderGachaCodexView(scroll) {
    const g = phoneState.gacha;
    const stat = getLiveStatData();
    const summonedList = getSummonedCompanions(stat);
    const summonedIds = new Set(summonedList.map(x => canonicalizeRoleId(x.id)));
    const allInSceneRoles = Object.entries(stat?.角色状态 || {}).filter(([rid, rec]) => (
      rid && rid !== '__player__' && rid !== '主角' && rid !== 'user' && !rid.startsWith('$')
      && rec && typeof rec === 'object' && rec.当前在场 === true
      && !/死亡|已故|阵亡/.test(safeText(rec.生死状态))
    ));
    const bagItems = getAvailableBagItemsForCultivation(stat);

    const dispatchBar = el('div', 'xbw-p-card is-highlight');
    dispatchBar.append(
      el('div', 'xbw-p-sec-head', `随行编队调度与实战养成（在场随行 ${allInSceneRoles.length}/3 人）`),
      el('div', 'xbw-p-muted', `背包可用强化资源：核心晶片 ${bagItems.chips.reduce((a, b) => a + b.qty, 0)} 枚 · 信赖甜点 ${bagItems.desserts.reduce((a, b) => a + b.qty, 0)} 份。默认抽卡入队先驻「据点待命」，在此点选「设为随行」才进入状态栏战斗编队。`),
    );
    scroll.appendChild(dispatchBar);

    const filterBar = el('div', 'xbw-p-row-wrap');
    [
      ['all', `全部 (${RARE_BLADE_POOL.length})`],
      ['owned', `已唤醒 (${g.ownedRareIds.length})`],
      ['missing', `未唤醒 (${Math.max(0, RARE_BLADE_POOL.length - g.ownedRareIds.length)})`],
      ['common', `普通仓库 (${(g.commonBlades || []).length})`],
    ].forEach(([fId, label]) => {
      const b = el('button', `xbw-p-icon-btn is-compact-act${uiState.gachaCodexFilter === fId ? ' is-accent' : ''}`, label);
      b.type = 'button';
      b.addEventListener('click', () => { uiState.gachaCodexFilter = fId; renderPhone(); });
      filterBar.appendChild(b);
    });
    scroll.appendChild(filterBar);

    const appendCultivationControls = (card, roleId, displayName, isInStat) => {
      const cleanControlId = canonicalizeRoleId(roleId);
      const liveRec = stat?.角色状态?.[cleanControlId] || stat?.角色状态?.[roleId];
      const isInScene = liveRec ? liveRec.当前在场 === true : summonedIds.has(cleanControlId);
      const acts = el('div', 'xbw-p-row-wrap');

      if (isInStat || g.ownedRareIds.includes(roleId) || g.ownedGuestIds.includes(roleId) || g.ownedHeroIds.includes(roleId)) {
        const presBtn = el(
          'button',
          `xbw-p-icon-btn is-compact-act${isInScene ? ' is-gold' : ' is-accent'}`,
          isInScene ? '已随行 · 调回待命' : '设为随行 (上限3人)',
        );
        presBtn.type = 'button';
        presBtn.dataset.action = 'toggle-presence';
        presBtn.dataset.roleId = roleId;
        presBtn.addEventListener('click', async () => {
          const res = await setCompanionPresence(roleId, !isInScene, 3);
          if (!res.ok) { showToast(res.error || '调度失败', true); return; }
          showToast(res.inScene ? `「${displayName}」已设为随行在场（当前 ${res.summonedCount || getSummonedCompanionCount()}/3）！` : `「${displayName}」已调回据点待命！`);
          renderPhone();
        });
        acts.appendChild(presBtn);

        const cultOpen = uiState.gachaCultivateRoleId === roleId;
        const cultBtn = el('button', `xbw-p-icon-btn is-compact-act${cultOpen ? ' is-gold' : ''}`, cultOpen ? '收起养成' : '晶片/甜点养成');
        cultBtn.type = 'button';
        cultBtn.dataset.action = 'open-cultivate';
        cultBtn.addEventListener('click', () => {
          uiState.gachaCultivateRoleId = cultOpen ? '' : roleId;
          renderPhone();
        });
        acts.appendChild(cultBtn);
      }

      const mf = getMultiFormDescriptor(roleId, stat);
      if (mf && mf.forms.length >= 2) {
        const formBtn = el('button', 'xbw-p-icon-btn is-compact-act is-gold', `切形态 → ${mf.nextForm.name}`);
        formBtn.type = 'button';
        formBtn.dataset.action = 'switch-form';
        formBtn.addEventListener('click', async () => {
          const res = await switchCharacterFormInPhone(roleId, mf.nextForm.id);
          if (!res.ok) { showToast(res.error || '切换失败', true); return; }
          showToast(`「${res.displayName}」已同步切换形态！`);
          renderPhone();
        });
        acts.appendChild(formBtn);
      }

      card.appendChild(acts);

      if (uiState.gachaCultivateRoleId === roleId) {
        const drawer = el('div', 'xbw-p-cultivate-drawer');
        const chipRow = el('div', 'xbw-p-row-wrap');
        if (!bagItems.chips.length) {
          chipRow.appendChild(el('span', 'xbw-p-muted', '背包暂无可装配的核心晶片（可通过同调或星辉兑换获取）。'));
        } else {
          const chipSel = el('select');
          bagItems.chips.forEach(c => {
            const opt = el('option', '', `${c.name} ×${c.qty} (${c.quality})`);
            opt.value = c.name;
            chipSel.appendChild(opt);
          });
          const equipBtn = el('button', 'xbw-p-icon-btn is-accent is-compact-act', '装配核心晶片');
          equipBtn.type = 'button';
          equipBtn.addEventListener('click', async () => {
            const res = await equipCoreChipForCharacter(roleId, chipSel.value);
            if (!res.ok) { showToast(res.error || '装配失败', true); return; }
            showToast(`已为「${displayName}」装配「${res.chipName}」，战力词条已强化！`);
            renderPhone();
          });
          chipRow.append(chipSel, equipBtn);
        }

        const giftRow = el('div', 'xbw-p-row-wrap');
        if (!bagItems.desserts.length) {
          giftRow.appendChild(el('span', 'xbw-p-muted', '背包暂无信赖甜点（可通过同调或星辉兑换获取）。'));
        } else {
          const giftSel = el('select');
          bagItems.desserts.forEach(d => {
            const opt = el('option', '', `${d.name} ×${d.qty} (${d.quality})`);
            opt.value = d.name;
            giftSel.appendChild(opt);
          });
          const giftBtn = el('button', 'xbw-p-icon-btn is-gold is-compact-act', '赠送信赖甜点');
          giftBtn.type = 'button';
          giftBtn.addEventListener('click', async () => {
            const res = await giftDessertForCharacter(roleId, giftSel.value);
            if (!res.ok) { showToast(res.error || '赠送失败', true); return; }
            showToast(`已赠予「${displayName}」甜点「${res.dessertName}」，好感 +${res.affinityDelta}（当前 ${res.nextAffection}）！`);
            renderPhone();
          });
          giftRow.append(giftSel, giftBtn);
        }

        drawer.append(chipRow, giftRow);
        card.appendChild(drawer);
      }
    };

    // Guest Multi-Form & Origin Hero Owned Cards (when not filtering strictly for common blades)
    if (uiState.gachaCodexFilter !== 'common') {
      getGuestRegistry().forEach(guest => {
        const gSt = getOpeningGuestStatus(guest.id, stat);
        if (uiState.gachaCodexFilter === 'owned' && !gSt.isOwned) return;
        if (uiState.gachaCodexFilter === 'missing' && gSt.isOwned) return;
        const mf = getMultiFormDescriptor(guest.id, stat);
        const curForm = mf?.activeForm || guest.forms[0];
        const card = el('div', `xbw-p-card${gSt.isOwned ? ' is-gold' : ''}`);
        const row = el('div', 'xbw-p-row');
        const left = el('div', 'xbw-p-row');
        left.appendChild(buildAvatarNode(guest.id, curForm.name, 'is-sm', activeWorkId(stat)));
        const info = el('div', 'xbw-p-item-main');
        const pairFormsTitle = mf?.forms?.length >= 2
          ? `${guest.name || curForm.name}（双形态：${mf.forms.map(f => f.name).join(' ⇄ ')}）`
          : `${guest.name || curForm.name}（双形态）`;
        info.append(
          el('div', 'xbw-p-item-name', `${pairFormsTitle} · ${guest.rarity}${gSt.breakthroughLevel > 0 ? ` · 突破Lv.${gSt.breakthroughLevel}` : ''}`),
          el('div', 'xbw-p-muted', gSt.isOwned ? `当前激活形态：${curForm.name}（${curForm.title}）· ${curForm.power}` : `异域双形态限定 UP · 在限定池抽取「${guest.name}」即可解锁全部形态`),
        );
        left.appendChild(info);
        row.appendChild(left);
        if (gSt.isOwned) {
          const depBtn = el('button', 'xbw-p-icon-btn is-compact-act', stat?.角色状态?.[guest.id] ? '发私信' : '结缘入队');
          depBtn.type = 'button';
          depBtn.addEventListener('click', async () => {
            if (stat?.角色状态?.[guest.id]) {
              addContactInternal(guest.id, { name: curForm.name, activeFormId: curForm.id, customAvatarUrl: curForm.avatarUrl });
              uiState.activeTab = 'messages';
              uiState.openChatKey = `dm:${guest.id}`;
            } else {
              await deployPullToStoryAndStatusBar({ ...guest, isGuest: true, activeFormId: curForm.id }, { addAsFriend: true, initialPresence: false });
              showToast(`已将「${curForm.name}」设为据点待命写入状态栏！`);
            }
            renderPhone();
          });
          row.appendChild(depBtn);
        }
        card.appendChild(row);
        if (gSt.isOwned) appendCultivationControls(card, guest.id, curForm.name, Boolean(stat?.角色状态?.[guest.id]));
        scroll.appendChild(card);
      });

      // Owned Origin Heroes + Active MVU Companions cultivation shortcuts
      const statCompanions = Object.entries(stat?.角色状态 || {}).filter(([rid, rec]) => (
        rid && rid !== '__player__' && rid !== '主角' && rid !== 'user' && !rid.startsWith('$')
        && rec && typeof rec === 'object'
        && !RARE_BLADE_BY_ID[rid] && !findGuestEntry(rid) && !isSecondaryGuestFormId(rid)
      ));
      const ownedEchoProfiles = getAllWorldbookCharacters().filter(p => (g.ownedHeroIds || []).includes(p.id) && !stat?.角色状态?.[p.id] && !isSecondaryGuestFormId(p.id));
      if (statCompanions.length || ownedEchoProfiles.length) {
        scroll.appendChild(el('div', 'xbw-p-sec-head', `同行与时空结缘同伴养成（${statCompanions.length + ownedEchoProfiles.length}）`));
        statCompanions.forEach(([rid, rec]) => {
          const disp = safeText(rec.显示名 || rid).trim();
          const card = el('div', 'xbw-p-card');
          const rTop = el('div', 'xbw-p-row');
          const left = el('div', 'xbw-p-row');
          left.appendChild(buildAvatarNode(rid, disp, 'is-sm', activeWorkId(stat)));
          const info = el('div', 'xbw-p-item-main');
          info.append(
            el('div', 'xbw-p-item-name', `${disp}${rec.当前在场 ? ' · 随行中' : ' · 据点待命'}`),
            el('div', 'xbw-p-muted', `好感 ${rec.好感度 ?? 0} · ${safeText(rec.已装配晶片 || rec.已知信息?.已装配核心晶片 || rec._战斗力 || '未装配核心晶片')}`),
          );
          left.appendChild(info);
          rTop.appendChild(left);
          card.appendChild(rTop);
          appendCultivationControls(card, rid, disp, true);
          scroll.appendChild(card);
        });
        ownedEchoProfiles.forEach(p => {
          const card = el('div', 'xbw-p-card is-gold');
          const rTop = el('div', 'xbw-p-row');
          const left = el('div', 'xbw-p-row');
          left.appendChild(buildAvatarNode(p.id, p.name, 'is-sm', p.work || activeWorkId(stat)));
          const info = el('div', 'xbw-p-item-main');
          info.append(
            el('div', 'xbw-p-item-name', `${p.name} · 结缘契机已获`),
            el('div', 'xbw-p-muted', `${safeText(p.title || '时空同伴')} · 尚未正式入队`),
          );
          left.appendChild(info);
          rTop.appendChild(left);
          card.appendChild(rTop);
          appendCultivationControls(card, p.id, p.name, false);
          scroll.appendChild(card);
        });
      }
    }

    if ((g.commonBlades || []).length > 0 || uiState.gachaCodexFilter === 'common') {
      const commonCard = el('div', 'xbw-p-card is-highlight');
      const cHead = el('div', 'xbw-p-row');
      cHead.appendChild(el('div', 'xbw-p-sec-head', `普通异刃仓库（${g.commonBlades.length}/40）`));
      const batchRelBtn = el('button', 'xbw-p-icon-btn is-gold is-compact-act', '一键批量分解全部');
      batchRelBtn.type = 'button';
      batchRelBtn.disabled = g.commonBlades.length === 0;
      batchRelBtn.addEventListener('click', () => {
        const res = releaseAllCommonBlades();
        if (!res.ok) { showToast(res.error || '分解失败', true); return; }
        showToast(`已批量分解 ${res.releasedCount} 名普通异刃：增幅器 +${res.releasedCount}、星辉 +${res.starlightGained}、保底 +${res.pityAdded}！`);
        renderPhone();
      });
      cHead.appendChild(batchRelBtn);
      commonCard.appendChild(cHead);
      commonCard.appendChild(el('div', 'xbw-p-muted', '批量分解每名普通异刃返还：+1 对应增幅器（写回 MVU 背包）+ 4 星辉晶核 + 6 保底进度。'));
      if (uiState.gachaCodexFilter === 'common') {
        if (!g.commonBlades.length) {
          commonCard.appendChild(el('div', 'xbw-p-muted', '当前暂无待处理的普通异刃。'));
        } else {
          g.commonBlades.forEach(cb => {
            const cr = el('div', 'xbw-p-row');
            cr.appendChild(el('span', 'xbw-p-muted', `${cb.name} · ${cb.rarity} · ${cb.element}${cb.weapon}`));
            const dep = el('button', 'xbw-p-icon-btn is-compact-act', '入队待命');
            dep.type = 'button';
            dep.addEventListener('click', async () => {
              await deployPullToStoryAndStatusBar(cb, { addAsFriend: true, initialPresence: false });
              showToast(`已将「${cb.name}」设为据点待命写入状态栏！`);
              renderPhone();
            });
            cr.appendChild(dep);
            commonCard.appendChild(cr);
          });
        }
      }
      scroll.appendChild(commonCard);
      if (uiState.gachaCodexFilter === 'common') return;
    }

    scroll.appendChild(el('div', 'xbw-p-sec-head', `原版阿尔斯特稀有异刃图鉴（已唤醒 ${g.ownedRareIds.length} / ${RARE_BLADE_POOL.length}）`));
    RARE_BLADE_POOL.forEach(b => {
      const owned = g.ownedRareIds.includes(b.id);
      if (uiState.gachaCodexFilter === 'owned' && !owned) return;
      if (uiState.gachaCodexFilter === 'missing' && owned) return;
      const card = el('div', `xbw-p-card${owned ? ' is-gold' : ''}`);
      const row = el('div', 'xbw-p-row');
      const left = el('div', 'xbw-p-row');
      left.appendChild(buildAvatarNode(b.id, b.name, 'is-sm', 'xb2'));
      const info = el('div', 'xbw-p-item-main');
      info.appendChild(el('div', 'xbw-p-item-name', owned ? `${b.name} (${b.rarity})` : `${b.name} · 未唤醒 (${b.rarity})`));
      info.appendChild(el('div', 'xbw-p-muted', owned ? `${b.element}·${b.weapon}·${b.persona.slice(0, 38)}…` : `${b.element}·${b.weapon} · 在心愿定向槽选「${b.element}」可提升权重`));
      left.appendChild(info);
      row.appendChild(left);
      if (owned) {
        const depBtn = el('button', 'xbw-p-icon-btn is-accent is-compact-act', stat?.角色状态?.[b.id] ? '发私信' : '入队/发信');
        depBtn.type = 'button';
        depBtn.addEventListener('click', async () => {
          if (stat?.角色状态?.[b.id]) {
            addContactInternal(b.id, { name: b.name, customAvatarUrl: b.avatar });
            uiState.activeTab = 'messages';
            uiState.openChatKey = `dm:${b.id}`;
          } else {
            await deployPullToStoryAndStatusBar({ ...b, isRare: true, crystalType: 'rare' }, { addAsFriend: true, initialPresence: false });
            showToast(`已将「${b.name}」设为据点待命写入状态栏并加为联系人！`);
          }
          renderPhone();
        });
        row.appendChild(depBtn);
      } else if (safeText(b.rarity).includes('SSR')) {
        row.appendChild(makeGachaWebpIcon(GACHA_UI_ASSETS.rewards.ssr_crest, 'SSR', 'xbw-p-ssr-crest', '👑'));
      }
      card.appendChild(row);
      if (owned) appendCultivationControls(card, b.id, b.name, Boolean(stat?.角色状态?.[b.id]));
      scroll.appendChild(card);
    });
  }

  function renderGachaShopAndHistoryView(scroll) {
    const g = phoneState.gacha;
    const stat = getLiveStatData();
    const workId = activeWorkId(stat);
    const chap = activeChapter(stat);
    const creditBal = getLiveCharacterBalance('__player__', stat, '信用点');
    const crystalStocks = getLiveCrystalStocks(stat);
    const starBal = Number(g.starlightCores || 0);

    // 1. Nopon Chamber of Commerce Credit-to-Crystal Limited Exchange
    const creditCard = el('div', 'xbw-p-card is-highlight');
    creditCard.append(
      el('div', 'xbw-p-sec-head', `商会信用点限量兑换水晶（当前 ${creditBal.toLocaleString('en-US')} 信用点 · ${workId.toUpperCase()} 第${chap}章）`),
      el('div', 'xbw-p-muted', '跑图与完成委托赚取的信用点可直接购入实体核心水晶；每推进到下一章自动刷新限购次数！'),
    );
    CREDIT_CRYSTAL_SHOP.forEach(item => {
      const chapKey = `${workId}:${chap}:${item.id}`;
      const bought = Math.max(0, Math.trunc(Number(g.chapterShopPurchases?.[chapKey]) || 0));
      const soldOut = bought >= item.chapterLimit;
      const cId = Object.values(CRYSTAL_TYPES).find(c => c.itemName === item.itemName)?.id || 'common';
      const row = el('div', 'xbw-p-row');
      const left = el('div', 'xbw-p-row');
      const thumb = el('div', 'xbw-p-reward-thumb');
      thumb.appendChild(makeGachaWebpIcon(item.iconUrl, item.itemName, '', '💎'));
      const meta = el('div', 'xbw-p-item-main');
      meta.append(
        el('div', 'xbw-p-item-name', `${item.title}（库存 ${crystalStocks[cId] || 0}）`),
        el('div', 'xbw-p-muted', `本章已购 ${bought}/${item.chapterLimit} · ${item.desc.slice(0, 34)}`),
      );
      left.append(thumb, meta);
      const buyBtn = el('button', `xbw-p-icon-btn ${soldOut ? '' : 'is-gold'} is-compact-act`, soldOut ? '本章已满额' : `${item.creditCost} 信用点兑换`);
      buyBtn.type = 'button';
      buyBtn.dataset.creditShopId = item.id;
      buyBtn.disabled = soldOut || creditBal < item.creditCost;
      buyBtn.addEventListener('click', async () => {
        const res = await exchangeCreditsForCrystal(item.id);
        if (!res.ok) { showToast(res.error || '兑换失败', true); return; }
        showToast(`已消费 ${item.creditCost} 信用点购入「${item.itemName} ×1」，已写入 MVU 背包！`);
        renderPhone();
      });
      row.append(left, buyBtn);
      creditCard.appendChild(row);
    });
    scroll.appendChild(creditCard);

    // 2. Starlight Core Exchange Shop
    const balCard = el('div', 'xbw-p-card is-gold');
    const balRow = el('div', 'xbw-p-row');
    const balLeft = el('div', 'xbw-p-row');
    const stThumb = el('div', 'xbw-p-reward-thumb');
    stThumb.appendChild(makeGachaWebpIcon(GACHA_UI_ASSETS.rewards.starlight, '星辉晶核', '', '✨'));
    const balMeta = el('div', 'xbw-p-item-main');
    balMeta.append(
      el('div', 'xbw-p-item-name', `星辉兑换所 · 当前余额 ${starBal} 星辉晶核`),
      el('div', 'xbw-p-muted', '每次同调赠 1/3/5 星辉；十连额外 +5；重复毕业 +25 星辉（限定 UP 突破 +35 星辉）'),
    );
    balLeft.append(stThumb, balMeta);
    balRow.appendChild(balLeft);
    balCard.appendChild(balRow);
    scroll.appendChild(balCard);

    scroll.appendChild(el('div', 'xbw-p-sec-head', '自选异刃与强化物资兑换'));
    STARLIGHT_SHOP_CATALOG.forEach(item => {
      const card = el('div', 'xbw-p-card');
      const row = el('div', 'xbw-p-row');
      const left = el('div', 'xbw-p-row');
      if (item.kind === 'blade') {
        const b = RARE_BLADE_BY_ID[item.bladeId];
        left.appendChild(buildAvatarNode(item.bladeId, b?.name || item.title, 'is-sm', 'xb2'));
      } else {
        const thumb = el('div', 'xbw-p-reward-thumb');
        const ico = item.kind === 'booster_bundle'
          ? GACHA_UI_ASSETS.rewards.booster_justice
          : (item.kind === 'epic_chip'
            ? GACHA_UI_ASSETS.rewards.core_chip
            : (item.kind === 'pouch_gift' ? GACHA_UI_ASSETS.rewards.pouch_gift : GACHA_UI_ASSETS.rewards.ssr_crest));
        thumb.appendChild(makeGachaWebpIcon(ico, item.title, '', '🎁'));
        left.appendChild(thumb);
      }
      const meta = el('div', 'xbw-p-item-main');
      meta.append(el('div', 'xbw-p-item-name', item.title), el('div', 'xbw-p-muted', item.desc));
      left.appendChild(meta);

      const alreadyOwned = item.kind === 'blade' && g.ownedRareIds.includes(item.bladeId);
      const actBtn = el('button', `xbw-p-icon-btn ${alreadyOwned ? '' : 'is-accent'} is-compact-act`, alreadyOwned ? '已拥有' : `${item.cost} 星辉兑换`);
      actBtn.type = 'button';
      actBtn.disabled = alreadyOwned || (item.kind !== 'sr_select' && starBal < item.cost);
      if (item.kind !== 'sr_select') {
        actBtn.addEventListener('click', () => {
          const res = redeemStarlightItem(item.id);
          if (!res.ok) { showToast(res.error || '兑换失败', true); return; }
          showToast(res.kind === 'blade'
            ? `✨ 星辉兑换成功：「${res.blade.name}」已入图鉴！`
            : `✨ 兑换成功：${res.item?.name || res.label} 已自动写入 MVU 背包！`);
          renderPhone();
        });
      }
      row.append(left, actBtn);
      card.appendChild(row);

      if (item.kind === 'sr_select') {
        const unownedSrs = RARE_BLADE_POOL.filter(b => isSrOnlyRareBlade(b) && !g.ownedRareIds.includes(b.id));
        if (!unownedSrs.length) {
          actBtn.textContent = '20 SR 已全齐';
          actBtn.disabled = true;
        } else {
          const sel = el('select');
          unownedSrs.forEach(b => {
            const opt = el('option', '', `${b.name}（${b.element} · ${b.weapon}）`);
            opt.value = b.id;
            sel.appendChild(opt);
          });
          if (uiState.gachaShopSelectedSrId && unownedSrs.some(x => x.id === uiState.gachaShopSelectedSrId)) {
            sel.value = uiState.gachaShopSelectedSrId;
          } else {
            uiState.gachaShopSelectedSrId = unownedSrs[0].id;
          }
          sel.addEventListener('change', () => { uiState.gachaShopSelectedSrId = sel.value; });
          actBtn.disabled = starBal < item.cost;
          actBtn.addEventListener('click', () => {
            const res = redeemStarlightItem('sr_select', sel.value || uiState.gachaShopSelectedSrId);
            if (!res.ok) { showToast(res.error || '兑换失败', true); return; }
            showToast(`✨ 星辉兑换成功：「${res.blade.name}」已加入图鉴！`);
            renderPhone();
          });
          card.appendChild(sel);
        }
      }
      scroll.appendChild(card);
    });

    const ratesCard = el('div', 'xbw-p-card');
    ratesCard.appendChild(el('div', 'xbw-p-sec-head', '3.0 概率、实体水晶与 40/80 保底透明公示'));
    [
      '• 实体水晶优先扣减：优先消耗 MVU 背包内的「普通/稀有/史诗核心水晶」，不足时才用起源碎片补差（1/3/5 枚，十连享 9 折）。',
      '• 动态幸运 + 40/80 保底：幸运随当前章节数与已结缘同伴数动态成长；40 抽小保底必出未拥有 SR+ 或史诗级本作武装；80 抽硬保底必出 SSR / 限定双形态 UP。',
      '• 十连高价值铁律：十连未提前出高阶时，第 10 发保底 100% 锁定稀有同伴 / 顶级史诗武装 / 史诗核心晶片，绝不歪信赖甜点！',
    ].forEach(line => ratesCard.appendChild(el('div', 'xbw-p-muted', line)));
    scroll.appendChild(ratesCard);

    scroll.appendChild(el('div', 'xbw-p-sec-head', `近期同调记录（最近 ${(g.history || []).length} 条）`));
    if (!(g.history || []).length) {
      const emp = el('div', 'xbw-p-card');
      emp.appendChild(el('div', 'xbw-p-muted', '暂无同调历史记录，前往「祭坛」完成首次共鸣吧！'));
      scroll.appendChild(emp);
    } else {
      const hCard = el('div', 'xbw-p-card');
      g.history.slice(0, 30).forEach(h => {
        const line = el('div', 'xbw-p-row');
        line.append(
          el('span', `xbw-p-item-name`, `${h.isRare ? '★ ' : ''}${h.name}`),
          el('span', 'xbw-p-muted', `${h.rarity} · ${h.time || ''}`),
        );
        hCard.appendChild(line);
      });
      scroll.appendChild(hCard);
    }
  }

  // ---- TAB 5: CONNECTION & SETTINGS (API, Preset, Worldbook, Bidirectional Story Sync) ----
  function renderSettingsTab(container) {
    const scroll = el('div', 'xbw-p-scroll');
    const th = helperHost();
    const hasGenRaw = typeof generateRaw === 'function' || typeof th?.generateRaw === 'function';
    const hasGen = typeof generate === 'function' || typeof th?.generate === 'function';
    const presets = getAvailablePresets();

    // Runtime Capability Status
    const diagCard = el('div', 'xbw-p-card is-highlight');
    diagCard.appendChild(el('div', 'xbw-p-sec-head', '宿主对接状态检测'));
    const pills = el('div', 'xbw-p-row-wrap');
    const hasToolUnwrap = Boolean(HOST?.[TOOL_UNWRAP_STATE_KEY]?.instances?.size);
    pills.append(
      el('span', `xbw-p-pill${hasGenRaw ? ' is-ok' : ' is-warn'}`, hasGenRaw ? 'generateRaw 就绪' : 'generateRaw 未探测'),
      el('span', `xbw-p-pill${hasGen ? ' is-ok' : ' is-warn'}`, hasGen ? 'generate 就绪' : 'generate 未探测'),
      el('span', `xbw-p-pill${hasToolUnwrap ? ' is-ok' : ' is-warn'}`, hasToolUnwrap ? 'SPreset工具解包桥就绪' : '工具解包桥未挂'),
      el('span', `xbw-p-pill${consoleBridge() ? ' is-ok' : ' is-err'}`, consoleBridge() ? 'XBW 控制台桥已连' : '控制台桥未连'),
      el('span', 'xbw-p-pill is-ok', `预设：${presets.loaded || '当前默认'} (${presets.names.length})`),
    );
    diagCard.appendChild(pills);
    scroll.appendChild(diagCard);

    // Cross-Device Host Sync Controls (SillyTavern extensionSettings + TavernHelper global variables)
    const cloudCard = el('div', 'xbw-p-card');
    cloudCard.appendChild(el('div', 'xbw-p-sec-head', '多端云同步（电脑 / 手机跟随酒馆服务端同步）'));
    const syncPills = el('div', 'xbw-p-row-wrap');
    syncPills.append(
      el('span', `xbw-p-pill${hostSyncReport.extensionSettings ? ' is-ok' : ' is-warn'}`, hostSyncReport.extensionSettings ? '酒馆服务端设置已连' : '服务端设置未探测'),
      el('span', `xbw-p-pill${hostSyncReport.globalVariables ? ' is-ok' : ' is-warn'}`, hostSyncReport.globalVariables ? '酒馆助手全局变量已连' : '全局变量未探测'),
      el('span', 'xbw-p-pill is-ok', hostSyncReport.lastSyncedAt ? `最近同步：${new Date(hostSyncReport.lastSyncedAt).toTimeString().slice(0, 8)}` : '尚未同步'),
    );
    const makeSimpleToggle = (label, checked, onChange) => {
      const r = el('div', 'xbw-p-row');
      r.appendChild(el('span', 'xbw-p-muted', label));
      const b = el('button', `xbw-p-icon-btn${checked ? ' is-accent' : ''}`, checked ? '已开启' : '已关闭');
      b.type = 'button';
      b.addEventListener('click', () => { onChange(!checked); renderPhone(); });
      r.appendChild(b);
      return r;
    };
    const syncActRow = el('div', 'xbw-p-row-wrap');
    const syncNowBtn = el('button', 'xbw-p-icon-btn is-accent', '立即双端同步');
    syncNowBtn.type = 'button';
    syncNowBtn.addEventListener('click', async () => {
      try {
        const res = await syncGlobalConfigFromHost({ mirrorIfNewer: true });
        if (!res.appliedRemote) {
          const pushed = await pushGlobalConfigToHost({ force: true });
          showToast(pushed.ok
            ? `已推送到酒馆服务端（${pushed.channels.join(' + ')}），另一台设备刷新即可生效！`
            : '当前仅保存于本机缓存（未探测到酒馆服务端存储通道）。', !pushed.ok);
        } else {
          hydrateMainlineCards(true);
          updateFloatingBallUi();
          showToast(`已从酒馆服务端拉取最新配置（来源：${res.winner}）！`);
        }
        renderPhone();
      } catch (err) {
        showToast(`同步失败：${err?.message || err}`, true);
      }
    });
    syncActRow.appendChild(syncNowBtn);
    cloudCard.append(
      syncPills,
      el('div', 'xbw-p-muted', '自动同步：API 模式与多套副 API 方案、小手机深度提示词预设、主题开关与自定义表情包（聊天记录/通讯录/抽卡本就随酒馆存档多端同步；PC 与手机悬浮球坐标各自独立互不打架）。'),
      makeSimpleToggle('开启多端云同步（随酒馆服务端自动收发）', apiSettings.syncEnabled !== false, v => {
        saveApiSettings({ ...apiSettings, syncEnabled: v });
        if (v) syncGlobalConfigFromHost({ mirrorIfNewer: true }).catch(() => {});
      }),
      makeSimpleToggle('同步时包含 API Key（仅存自家酒馆服务端，绝不写进卡或存档）', apiSettings.syncIncludeApiKeys !== false, v => {
        saveApiSettings({ ...apiSettings, syncIncludeApiKeys: v });
      }),
      syncActRow,
    );
    scroll.appendChild(cloudCard);

    // API & Preset Mode Config
    const apiCard = el('div', 'xbw-p-card');
    apiCard.appendChild(el('div', 'xbw-p-sec-head', 'API 与预设对接模式'));
    const modeSel = el('select');
    [
      ['raw_main', '主 API · 独立精简提示词（推荐：走酒馆当前 API，不被主预设长文干扰）'],
      ['preset_main', '主 API · 融合酒馆预设（调用所选酒馆预设 + 当前 API）'],
      ['custom_api', '自定义副 API（独立小模型/代理，不抢主聊天）'],
    ].forEach(([val, text]) => {
      const opt = el('option', '', text);
      opt.value = val;
      if (apiSettings.mode === val) opt.selected = true;
      modeSel.appendChild(opt);
    });
    modeSel.addEventListener('change', () => { saveApiSettings({ ...apiSettings, mode: modeSel.value }); renderPhone(); });
    apiCard.appendChild(modeSel);

    if (apiSettings.mode === 'preset_main') {
      const pSel = el('select');
      const defOpt = el('option', '', `使用当前激活预设 (${presets.loaded || 'in_use'})`);
      defOpt.value = 'in_use';
      if (apiSettings.presetName === 'in_use') defOpt.selected = true;
      pSel.appendChild(defOpt);
      presets.names.forEach(name => {
        const opt = el('option', '', name);
        opt.value = name;
        if (apiSettings.presetName === name) opt.selected = true;
        pSel.appendChild(opt);
      });
      pSel.addEventListener('change', () => { saveApiSettings({ ...apiSettings, presetName: pSel.value }); });
      apiCard.append(el('div', 'xbw-p-muted', '选择酒馆预设：'), pSel);
    }

    if (apiSettings.mode === 'custom_api') {
      const profiles = Array.isArray(apiSettings.customProfiles) ? apiSettings.customProfiles : [];
      const activeProf = profiles.find(p => p.id === apiSettings.activeCustomProfileId) || null;

      // Saved multi-profile selector & manager
      const profSel = el('select');
      const noneOpt = el('option', '', profiles.length ? `— 选择已保存预设方案（共 ${profiles.length} 套）—` : '— 暂无已保存预设方案 —');
      noneOpt.value = '';
      if (!activeProf) noneOpt.selected = true;
      profSel.appendChild(noneOpt);
      profiles.forEach(prof => {
        const label = prof.model ? `${prof.name}（${prof.model}）` : prof.name;
        const opt = el('option', '', label);
        opt.value = prof.id;
        if (activeProf && activeProf.id === prof.id) opt.selected = true;
        profSel.appendChild(opt);
      });
      profSel.addEventListener('change', () => {
        if (!profSel.value) {
          saveApiSettings({ ...apiSettings, activeCustomProfileId: '' });
          uiState.apiProfileDraftName = '';
          renderPhone();
          return;
        }
        const applied = applyCustomApiProfile(profSel.value);
        if (applied) {
          uiState.apiProfileDraftName = applied.name;
          showToast(`已切换到预设方案「${applied.name}」`);
          renderPhone();
        }
      });

      const profNameIn = el('input');
      profNameIn.type = 'text';
      profNameIn.placeholder = '方案名称（如：DeepSeek 日常 / Gemini 极速）';
      profNameIn.value = uiState.apiProfileDraftName || activeProf?.name || '';
      profNameIn.addEventListener('input', () => { uiState.apiProfileDraftName = profNameIn.value; });

      const srcSel = el('select');
      [['openai', 'OpenAI 兼容'], ['claude', 'Claude'], ['openrouter', 'OpenRouter'], ['custom', 'Custom']].forEach(([v, l]) => {
        const o = el('option', '', l); o.value = v; if (apiSettings.customSource === v) o.selected = true; srcSel.appendChild(o);
      });

      // Order: Base URL -> API Key (with toggle) -> Model Name + Fetch Models + Model Dropdown
      const urlIn = el('input');
      urlIn.type = 'text';
      urlIn.placeholder = 'API Base URL（如 https://api.openai.com/v1）';
      urlIn.value = apiSettings.customApiUrl || '';

      const keyRow = el('div', 'xbw-p-inline-row');
      const keyIn = el('input');
      keyIn.type = uiState.apiKeyVisible ? 'text' : 'password';
      keyIn.placeholder = 'API Key（仅存本机浏览器 localStorage，绝不写入存档或世界书）';
      keyIn.value = apiSettings.customApiKey || '';
      const toggleKeyBtn = el('button', 'xbw-p-icon-btn', uiState.apiKeyVisible ? '隐藏' : '显示');
      toggleKeyBtn.type = 'button';
      toggleKeyBtn.addEventListener('click', () => {
        uiState.apiKeyVisible = !uiState.apiKeyVisible;
        keyIn.type = uiState.apiKeyVisible ? 'text' : 'password';
        toggleKeyBtn.textContent = uiState.apiKeyVisible ? '隐藏' : '显示';
      });
      keyRow.append(keyIn, toggleKeyBtn);

      const modRow = el('div', 'xbw-p-inline-row');
      const modIn = el('input');
      modIn.type = 'text';
      modIn.placeholder = '模型名（可手填，或点右侧拉取列表）';
      modIn.value = apiSettings.customModel || '';

      const fetchModBtn = el('button', 'xbw-p-icon-btn is-accent', uiState.apiFetchingModels ? '拉取中…' : '拉取模型列表');
      fetchModBtn.type = 'button';
      fetchModBtn.disabled = Boolean(uiState.apiFetchingModels);
      fetchModBtn.addEventListener('click', async () => {
        const cleanUrl = sanitizeApiBaseUrl(urlIn.value);
        if (!cleanUrl) {
          showToast('请先填写合法的 API Base URL（http:// 或 https://）。', true);
          return;
        }
        saveApiSettings({
          ...apiSettings,
          customSource: srcSel.value,
          customApiUrl: cleanUrl,
          customApiKey: safeText(keyIn.value).trim(),
          customModel: safeText(modIn.value).trim(),
        });
        uiState.apiFetchingModels = true;
        renderPhone();
        try {
          const { models } = await fetchCustomModelList({
            apiUrl: cleanUrl,
            apiKey: safeText(keyIn.value).trim(),
            source: srcSel.value,
          });
          if (!safeText(apiSettings.customModel).trim() && models.length) {
            saveApiSettings({ ...apiSettings, customModel: models[0] });
          }
          showToast(`成功拉取到 ${models.length} 个可用模型！`);
        } catch (err) {
          showToast(err?.message || '拉取模型列表失败。', true);
        } finally {
          uiState.apiFetchingModels = false;
          renderPhone();
        }
      });
      modRow.append(modIn, fetchModBtn);

      const cachedModels = Array.isArray(apiSettings.customModelList) ? apiSettings.customModelList : [];
      const modSel = el('select');
      const modPlaceholder = el('option', '', cachedModels.length ? `— 从已拉取的 ${cachedModels.length} 个模型中选择 —` : '— 尚未拉取模型列表（点上方按钮获取）—');
      modPlaceholder.value = '';
      modSel.appendChild(modPlaceholder);
      cachedModels.forEach(m => {
        const opt = el('option', '', m);
        opt.value = m;
        if (apiSettings.customModel === m) opt.selected = true;
        modSel.appendChild(opt);
      });
      modSel.addEventListener('change', () => {
        if (!modSel.value) return;
        modIn.value = modSel.value;
        const cleanUrl = sanitizeApiBaseUrl(urlIn.value);
        saveApiSettings({
          ...apiSettings,
          customSource: srcSel.value,
          customApiUrl: cleanUrl || apiSettings.customApiUrl,
          customApiKey: safeText(keyIn.value).trim(),
          customModel: modSel.value,
        });
        showToast(`已选中模型：${modSel.value}`);
      });

      const actionRow = el('div', 'xbw-p-row-wrap');
      const saveApiBtn = el('button', 'xbw-p-icon-btn is-accent', '保存并应用');
      saveApiBtn.type = 'button';
      saveApiBtn.addEventListener('click', () => {
        const cleanUrl = sanitizeApiBaseUrl(urlIn.value);
        if (urlIn.value.trim() && !cleanUrl) { showToast('API 地址必须是合法的 http:// 或 https:// 地址。', true); return; }
        saveApiSettings({
          ...apiSettings,
          customSource: srcSel.value,
          customApiUrl: cleanUrl,
          customApiKey: safeText(keyIn.value).trim(),
          customModel: safeText(modIn.value).trim(),
        });
        showToast('自定义副 API 配置已保存到本机。');
      });

      const saveNewProfBtn = el('button', 'xbw-p-icon-btn is-gold', '保存为新方案');
      saveNewProfBtn.type = 'button';
      saveNewProfBtn.addEventListener('click', () => {
        const draftName = safeText(profNameIn.value).trim() || safeText(modIn.value).trim() || `方案 ${profiles.length + 1}`;
        try {
          const saved = saveCustomApiProfile({
            id: '',
            name: draftName,
            source: srcSel.value,
            apiUrl: urlIn.value,
            apiKey: keyIn.value,
            model: modIn.value,
            modelList: apiSettings.customModelList,
          });
          uiState.apiProfileDraftName = saved.name;
          showToast(`已保存预设方案「${saved.name}」！`);
          renderPhone();
        } catch (err) {
          showToast(err?.message || '保存方案失败。', true);
        }
      });

      const updateProfBtn = el('button', 'xbw-p-icon-btn', '更新当前方案');
      updateProfBtn.type = 'button';
      updateProfBtn.disabled = !activeProf;
      updateProfBtn.addEventListener('click', () => {
        if (!activeProf) return;
        const draftName = safeText(profNameIn.value).trim() || activeProf.name;
        try {
          const saved = saveCustomApiProfile({
            id: activeProf.id,
            name: draftName,
            source: srcSel.value,
            apiUrl: urlIn.value,
            apiKey: keyIn.value,
            model: modIn.value,
            modelList: apiSettings.customModelList,
          });
          uiState.apiProfileDraftName = saved.name;
          showToast(`已更新预设方案「${saved.name}」！`);
          renderPhone();
        } catch (err) {
          showToast(err?.message || '更新方案失败。', true);
        }
      });

      const delProfBtn = el('button', 'xbw-p-icon-btn is-danger', '删除方案');
      delProfBtn.type = 'button';
      delProfBtn.disabled = !activeProf;
      delProfBtn.addEventListener('click', () => {
        if (!activeProf) return;
        const delName = activeProf.name;
        deleteCustomApiProfile(activeProf.id);
        uiState.apiProfileDraftName = '';
        showToast(`已删除预设方案「${delName}」`);
        renderPhone();
      });

      actionRow.append(saveApiBtn, saveNewProfBtn, updateProfBtn, delProfBtn);
      apiCard.append(
        el('div', 'xbw-p-muted', '多预设方案切换与管理（仅存本机浏览器 localStorage）：'),
        profSel,
        profNameIn,
        srcSel,
        urlIn,
        keyRow,
        modRow,
        modSel,
        actionRow,
      );
    }

    const styleIn = el('textarea');
    styleIn.value = apiSettings.customStylePrompt || '';
    styleIn.placeholder = '自定义小手机聊天文风与字数要求…';
    styleIn.addEventListener('change', () => { saveApiSettings({ ...apiSettings, customStylePrompt: styleIn.value }); });

    const testRow = el('div', 'xbw-p-row-wrap');
    const testBtn = el('button', 'xbw-p-icon-btn is-accent', '测试终端 AI 连接');
    testBtn.type = 'button';
    testBtn.disabled = Boolean(uiState.busyLabel);
    testBtn.addEventListener('click', async () => {
      uiState.busyLabel = '测试连接中…';
      renderPhone();
      try {
        const res = await callPhoneLlm({ systemPrompt: '只回复一句简短中文确认收到。', userPrompt: '以太终端信号测试' });
        showToast(`连接正常！回复：${res.slice(0, 48)}`);
      } catch (err) {
        showToast(`连接失败：${err.message}`, true);
      } finally {
        uiState.busyLabel = '';
        renderPhone();
      }
    });
    const debugBtn = el('button', 'xbw-p-icon-btn', '查看最近一次原始返回');
    debugBtn.type = 'button';
    debugBtn.addEventListener('click', () => {
      if (!lastLlmDebug) {
        showToast('本次会话尚未发出过终端 AI 请求。');
        return;
      }
      uiState.presetModalMode = 'debug';
      uiState.presetModalText = [
        `时间: ${new Date(lastLlmDebug.ts).toLocaleTimeString()}`,
        `任务: ${lastLlmDebug.taskKind} | 模式: ${lastLlmDebug.mode} | 模型: ${lastLlmDebug.model}`,
        `预设: ${lastLlmDebug.presetName} (${lastLlmDebug.promptCount} 段消息)`,
        lastLlmDebug.toolUnwrap
          ? `SPreset解包桥: ${lastLlmDebug.toolUnwrap.unwrapped ? `已解包 (${lastLlmDebug.toolUnwrap.protocol} · ${(lastLlmDebug.toolUnwrap.tools || []).join(',')})` : `直通 (${lastLlmDebug.toolUnwrap.protocol})`}${lastLlmDebug.toolUnwrap.strippedTools?.length ? `｜已隔离残留工具: ${lastLlmDebug.toolUnwrap.strippedTools.join(',')}` : ''}`
          : '',
        lastLlmDebug.error ? `错误: ${lastLlmDebug.error}` : '',
        '--- 原始返回 (Raw) ---',
        lastLlmDebug.rawText || '（空）',
        '--- 剥离思考链与解包后 (Stripped) ---',
        lastLlmDebug.strippedText || '（空）',
      ].filter(Boolean).join('\n');
      renderPhone();
    });
    testRow.append(testBtn, debugBtn);
    apiCard.append(el('div', 'xbw-p-muted', '聊天文风指令（嵌入 {{style_prompt}} 宏）：'), styleIn, testRow);
    scroll.appendChild(apiCard);

    // Deep Modular Phone Prompt Preset Studio (SillyTavern-grade ordered_prompts + direct ST preset reader + WuWa chat logic)
    const presetCard = el('div', 'xbw-p-card');
    const curPreset = getActivePromptPreset();
    presetCard.appendChild(el('div', 'xbw-p-sec-head', `小手机预设与酒馆预设直连（${curPreset.prompts.filter(b => b.enabled).length}/${curPreset.prompts.length} 块启用）`));

    // Direct SillyTavern Host Preset Picker (ALWAYS visible regardless of API mode!)
    const stPresetBox = el('div', 'xbw-p-comment');
    stPresetBox.appendChild(el('div', 'xbw-p-muted', `直接读取酒馆预设列表（当前已检测到 ${presets.names.length} 个${presets.loaded ? ` · 当前激活：${presets.loaded}` : ''}）：`));
    const stPickRow = el('div', 'xbw-p-inline-row');
    const stHostSel = el('select');
    const stDefOpt = el('option', '', presets.names.length
      ? `— 选择酒馆预设（当前激活：${presets.loaded || '默认'}）—`
      : '— 暂未读取到酒馆预设（点右侧刷新）—');
    stDefOpt.value = presets.loaded || 'in_use';
    stHostSel.appendChild(stDefOpt);
    presets.names.forEach(name => {
      const o = el('option', '', name === presets.loaded ? `${name}（当前激活）` : name);
      o.value = name;
      if (apiSettings.presetName === name) o.selected = true;
      stHostSel.appendChild(o);
    });
    const stRefreshBtn = el('button', 'xbw-p-icon-btn', '刷新');
    stRefreshBtn.type = 'button';
    stRefreshBtn.addEventListener('click', () => {
      const fresh = getAvailablePresets();
      showToast(fresh.names.length ? `已刷新酒馆预设列表（共 ${fresh.names.length} 个）。` : '未探测到酒馆预设，请确认已启用酒馆助手或打开聊天补全预设页。', !fresh.names.length);
      renderPhone();
    });
    stPickRow.append(stHostSel, stRefreshBtn);

    const stHostActRow = el('div', 'xbw-p-row-wrap');
    const stUseModeBtn = el('button', 'xbw-p-icon-btn is-accent', '直接用此酒馆预设回复');
    stUseModeBtn.type = 'button';
    stUseModeBtn.addEventListener('click', () => {
      const chosen = safeText(stHostSel.value || presets.loaded || 'in_use').trim();
      saveApiSettings({ ...apiSettings, mode: 'preset_main', presetName: chosen });
      showToast(`已切到「融合酒馆预设」模式并锁定：${chosen === 'in_use' ? (presets.loaded || '当前激活预设') : chosen}`);
      renderPhone();
    });
    const stLoadIntoEditorBtn = el('button', 'xbw-p-icon-btn is-gold', '载入到小手机编辑器');
    stLoadIntoEditorBtn.type = 'button';
    stLoadIntoEditorBtn.addEventListener('click', () => {
      try {
        const chosen = safeText(stHostSel.value || presets.loaded).trim();
        const loadedPreset = readHostSillyTavernPreset(chosen);
        uiState.presetDraftName = loadedPreset.name;
        uiState.presetEditorOpen = true;
        showToast(`已将酒馆预设「${loadedPreset.name}」读入小手机编辑器（共 ${loadedPreset.prompts.length} 块）！`);
        renderPhone();
      } catch (err) {
        showToast(err?.message || '读取酒馆预设失败', true);
      }
    });
    stHostActRow.append(stUseModeBtn, stLoadIntoEditorBtn);
    stPresetBox.append(stPickRow, stHostActRow);
    presetCard.appendChild(stPresetBox);

    const ppSel = el('select');
    (promptPresetStore.presets || []).forEach(p => {
      const opt = el('option', '', `${p.name}（${p.prompts.length} 块 · T=${p.temperature}）`);
      opt.value = p.id;
      if (p.id === curPreset.id) opt.selected = true;
      ppSel.appendChild(opt);
    });
    ppSel.addEventListener('change', () => {
      savePromptPresetStore({ ...promptPresetStore, activeId: ppSel.value });
      uiState.presetDraftName = getActivePromptPreset().name;
      showToast(`已切换小手机提示词预设「${getActivePromptPreset().name}」`);
      renderPhone();
    });

    const protoSel = el('select');
    Object.entries(THINKING_PROTOCOL_LABELS).forEach(([val, label]) => {
      const o = el('option', '', `思考输出协议：${label}`);
      o.value = val;
      if ((curPreset.thinkingProtocol || 'direct') === val) o.selected = true;
      protoSel.appendChild(o);
    });
    protoSel.addEventListener('change', () => {
      updateActivePromptPreset(p => ({ ...p, thinkingProtocol: protoSel.value }));
      showToast(`已切换思考输出协议：${THINKING_PROTOCOL_LABELS[protoSel.value] || protoSel.value}`);
      renderPhone();
    });

    const ppNameRow = el('div', 'xbw-p-inline-row');
    const ppNameIn = el('input');
    ppNameIn.type = 'text';
    ppNameIn.placeholder = '当前预设名称…';
    ppNameIn.value = uiState.presetDraftName || curPreset.name;
    ppNameIn.addEventListener('input', () => { uiState.presetDraftName = ppNameIn.value; });
    const ppRenameBtn = el('button', 'xbw-p-icon-btn', '改名');
    ppRenameBtn.type = 'button';
    ppRenameBtn.addEventListener('click', () => {
      const nextName = safeText(ppNameIn.value).trim();
      if (!nextName) return;
      updateActivePromptPreset(p => ({ ...p, name: nextName }));
      showToast(`预设已改名为「${nextName}」`);
      renderPhone();
    });
    ppNameRow.append(ppNameIn, ppRenameBtn);

    const ppActRow = el('div', 'xbw-p-row-wrap');
    const ppDupBtn = el('button', 'xbw-p-icon-btn is-gold', '复制为新预设');
    ppDupBtn.type = 'button';
    ppDupBtn.addEventListener('click', () => {
      const created = createOrDuplicatePromptPreset(`${curPreset.name} 副本`);
      uiState.presetDraftName = created.name;
      showToast(`已创建新预设「${created.name}」`);
      renderPhone();
    });
    const ppImpBtn = el('button', 'xbw-p-icon-btn is-accent', '导入 JSON');
    ppImpBtn.type = 'button';
    ppImpBtn.addEventListener('click', () => {
      uiState.presetModalMode = 'import';
      uiState.presetModalText = '';
      renderPhone();
    });
    const ppExpBtn = el('button', 'xbw-p-icon-btn', '导出 JSON');
    ppExpBtn.type = 'button';
    ppExpBtn.addEventListener('click', () => {
      uiState.presetModalMode = 'export';
      uiState.presetModalText = exportPromptPresetJson(curPreset.id);
      renderPhone();
    });
    const ppDelBtn = el('button', 'xbw-p-icon-btn is-danger', '删除');
    ppDelBtn.type = 'button';
    ppDelBtn.disabled = (promptPresetStore.presets || []).length <= 1;
    ppDelBtn.addEventListener('click', () => {
      try {
        const oldName = curPreset.name;
        deletePromptPresetById(curPreset.id);
        uiState.presetDraftName = getActivePromptPreset().name;
        showToast(`已删除预设「${oldName}」`);
        renderPhone();
      } catch (err) {
        showToast(err?.message || '删除失败', true);
      }
    });
    ppActRow.append(ppDupBtn, ppImpBtn, ppExpBtn, ppDelBtn);

    // Sampling parameter grid
    const paramGrid = el('div', 'xbw-p-grid-3');
    const makeNumParam = (label, value, min, max, step, field) => {
      const box = el('div', 'xbw-p-item-main');
      box.appendChild(el('span', 'xbw-p-muted', label));
      const inp = el('input');
      inp.type = 'number';
      inp.min = String(min);
      inp.max = String(max);
      inp.step = String(step);
      inp.value = String(value);
      inp.addEventListener('change', () => {
        const num = Number(inp.value);
        if (!Number.isFinite(num)) return;
        updateActivePromptPreset(p => ({ ...p, [field]: num }));
      });
      box.appendChild(inp);
      return box;
    };
    paramGrid.append(
      makeNumParam('Temperature', curPreset.temperature, 0, 2, 0.05, 'temperature'),
      makeNumParam('Top-P', curPreset.top_p, 0.05, 1, 0.05, 'top_p'),
      makeNumParam('Max Tokens', curPreset.max_tokens, 128, 32768, 128, 'max_tokens'),
    );

    const makePresetToggle = (label, checked, field) => {
      const r = el('div', 'xbw-p-row');
      r.appendChild(el('span', 'xbw-p-muted', label));
      const b = el('button', `xbw-p-icon-btn${checked ? ' is-accent' : ''}`, checked ? '已开启' : '已关闭');
      b.type = 'button';
      b.addEventListener('click', () => {
        updateActivePromptPreset(p => ({ ...p, [field]: !checked }));
        renderPhone();
      });
      r.appendChild(b);
      return r;
    };

    presetCard.append(
      ppSel,
      protoSel,
      ppNameRow,
      ppActRow,
      paramGrid,
      makePresetToggle('自动剥离思考链（<think>/<thought>/<reasoning> 防 CoT 泄漏）', curPreset.stripThinkingTags !== false, 'stripThinkingTags'),
      makePresetToggle('自动解包标准 OpenAI tool_calls / function_call 响应文本', curPreset.unwrapToolCalls !== false, 'unwrapToolCalls'),
      makePresetToggle('聊天记录按真实 user/assistant 多轮消息数组发送', curPreset.sendHistoryAsTurns === true, 'sendHistoryAsTurns'),
      makePresetToggle('开启流式传输（should_stream）', curPreset.should_stream === true, 'should_stream'),
    );

    // Collapsible Ordered Prompt Stack Editor
    const toggleBlocksBtn = el('button', 'xbw-p-icon-btn is-accent is-wrap', uiState.presetEditorOpen
      ? `收起有序提示词块编辑器（${curPreset.prompts.length} 块）`
      : `展开编辑有序提示词块（${curPreset.prompts.length} 块 · 支持 system/user/assistant 与 Prefill）`);
    toggleBlocksBtn.type = 'button';
    toggleBlocksBtn.addEventListener('click', () => {
      uiState.presetEditorOpen = !uiState.presetEditorOpen;
      renderPhone();
    });
    presetCard.appendChild(toggleBlocksBtn);

    if (uiState.presetEditorOpen) {
      presetCard.appendChild(el('div', 'xbw-p-muted', '可用动态宏：{{user}} {{char}} {{char_profile}} {{world_context}} {{sticker_hint}} {{format_rules}} {{chat_history}} {{task_prompt}} {{style_prompt}}'));
      curPreset.prompts.forEach((blk, idx) => {
        const bCard = el('div', 'xbw-p-comment');
        const head = el('div', 'xbw-p-row-wrap');
        const enBtn = el('button', `xbw-p-icon-btn${blk.enabled ? ' is-accent' : ''}`, blk.enabled ? '启' : '关');
        enBtn.type = 'button';
        enBtn.addEventListener('click', () => {
          updateActivePromptPreset(p => {
            p.prompts[idx].enabled = !p.prompts[idx].enabled;
            return p;
          });
          renderPhone();
        });
        const rSel = el('select');
        rSel.style.width = '106px';
        PROMPT_BLOCK_ROLES.forEach(r => {
          const o = el('option', '', r);
          o.value = r;
          if (blk.role === r) o.selected = true;
          rSel.appendChild(o);
        });
        rSel.addEventListener('change', () => {
          updateActivePromptPreset(p => { p.prompts[idx].role = rSel.value; return p; });
        });
        const upBtn = el('button', 'xbw-p-icon-btn', '▲');
        upBtn.type = 'button';
        upBtn.disabled = idx === 0;
        upBtn.addEventListener('click', () => {
          updateActivePromptPreset(p => {
            const arr = p.prompts;
            [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
            return p;
          });
          renderPhone();
        });
        const dnBtn = el('button', 'xbw-p-icon-btn', '▼');
        dnBtn.type = 'button';
        dnBtn.disabled = idx === curPreset.prompts.length - 1;
        dnBtn.addEventListener('click', () => {
          updateActivePromptPreset(p => {
            const arr = p.prompts;
            [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
            return p;
          });
          renderPhone();
        });
        const rmBtn = el('button', 'xbw-p-icon-btn is-danger', '×');
        rmBtn.type = 'button';
        rmBtn.disabled = curPreset.prompts.length <= 1;
        rmBtn.addEventListener('click', () => {
          updateActivePromptPreset(p => {
            p.prompts.splice(idx, 1);
            return p;
          });
          renderPhone();
        });
        head.append(enBtn, rSel, upBtn, dnBtn, rmBtn);

        const bTitle = el('input');
        bTitle.type = 'text';
        bTitle.value = blk.name;
        bTitle.placeholder = '提示词块名称';
        bTitle.addEventListener('change', () => {
          updateActivePromptPreset(p => { p.prompts[idx].name = safeText(bTitle.value).trim() || `提示词块 ${idx + 1}`; return p; });
        });

        const bContent = el('textarea');
        bContent.rows = 3;
        bContent.value = blk.content;
        bContent.placeholder = '输入提示词内容，可自由插入上方动态宏…';
        bContent.addEventListener('change', () => {
          updateActivePromptPreset(p => { p.prompts[idx].content = bContent.value; return p; });
        });

        bCard.append(head, bTitle, bContent);
        presetCard.appendChild(bCard);
      });

      const addBlkRow = el('div', 'xbw-p-row-wrap');
      const addBlkBtn = el('button', 'xbw-p-icon-btn is-accent', '+ 新增提示词块');
      addBlkBtn.type = 'button';
      addBlkBtn.addEventListener('click', () => {
        updateActivePromptPreset(p => {
          p.prompts.push({
            id: `blk_${Date.now().toString(36)}`,
            name: `自定义提示词块 ${p.prompts.length + 1}`,
            role: 'system',
            enabled: true,
            content: '',
          });
          return p;
        });
        renderPhone();
      });
      const resetDefBtn = el('button', 'xbw-p-icon-btn', '重置为默认提示词块');
      resetDefBtn.type = 'button';
      resetDefBtn.addEventListener('click', () => {
        const def = createDefaultPhonePromptPreset();
        updateActivePromptPreset(p => ({ ...p, prompts: def.prompts.map(b => ({ ...b })) }));
        showToast('已恢复默认提示词块顺序与内容。');
        renderPhone();
      });
      addBlkRow.append(addBlkBtn, resetDefBtn);
      presetCard.appendChild(addBlkRow);
    }

    // Collapsible Advanced OpenAI API JSON Extensions (tools / tool_choice / extra_body)
    const toggleAdvBtn = el('button', 'xbw-p-icon-btn is-wrap', uiState.presetAdvancedOpen
      ? '收起高级请求扩展（tools / tool_choice / extra_body）'
      : '展开高级请求扩展（自定义副 API 透传 tools / tool_choice / extra_body JSON）');
    toggleAdvBtn.type = 'button';
    toggleAdvBtn.addEventListener('click', () => {
      uiState.presetAdvancedOpen = !uiState.presetAdvancedOpen;
      renderPhone();
    });
    presetCard.appendChild(toggleAdvBtn);

    if (uiState.presetAdvancedOpen) {
      const toolsTa = el('textarea');
      toolsTa.rows = 3;
      toolsTa.value = curPreset.toolsJson || '';
      toolsTa.placeholder = '可选 OpenAI tools 数组 JSON（留空则不传）';

      const tcTa = el('input');
      tcTa.type = 'text';
      tcTa.value = curPreset.toolChoiceJson || '';
      tcTa.placeholder = '可选 tool_choice JSON（如 "auto" 或 {"type":"function",...}）';

      const extraTa = el('textarea');
      extraTa.rows = 3;
      extraTa.value = curPreset.extraBodyJson || '';
      extraTa.placeholder = '可选 extra_body JSON 对象（如 {"reasoning_effort":"low"}）';

      const saveAdvBtn = el('button', 'xbw-p-icon-btn is-accent', '校验并保存高级扩展 JSON');
      saveAdvBtn.type = 'button';
      saveAdvBtn.addEventListener('click', () => {
        try {
          safeParseOptionalJson(toolsTa.value, 'tools JSON');
          safeParseOptionalJson(tcTa.value, 'tool_choice JSON');
          const eb = safeParseOptionalJson(extraTa.value, 'extra_body JSON');
          if (eb !== undefined && (typeof eb !== 'object' || Array.isArray(eb) || eb === null)) {
            throw new Error('extra_body 必须是 JSON 对象（{ ... }）。');
          }
          updateActivePromptPreset(p => ({
            ...p,
            toolsJson: safeText(toolsTa.value).trim(),
            toolChoiceJson: safeText(tcTa.value).trim(),
            extraBodyJson: safeText(extraTa.value).trim(),
          }));
          showToast('高级请求扩展 JSON 已校验并保存！');
        } catch (err) {
          showToast(err?.message || 'JSON 格式错误', true);
        }
      });
      presetCard.append(
        el('div', 'xbw-p-muted', '仅在「自定义副 API」模式下原样透传给兼容接口；严格经 JSON.parse 校验，不执行任何代码。'),
        el('div', 'xbw-p-muted', 'tools JSON：'), toolsTa,
        el('div', 'xbw-p-muted', 'tool_choice JSON：'), tcTa,
        el('div', 'xbw-p-muted', 'extra_body JSON：'), extraTa,
        saveAdvBtn,
      );
    }
    scroll.appendChild(presetCard);

    // Appearance, Floating Ball & Bidirectional Sync Controls
    const uiCard = el('div', 'xbw-p-card');
    uiCard.appendChild(el('div', 'xbw-p-sec-head', '终端外观、悬浮球与读卡偏好'));
    const makeToggle = (label, checked, onChange, settingKey = '') => {
      const r = el('div', 'xbw-p-row');
      r.appendChild(el('span', 'xbw-p-muted', label));
      const b = el('button', `xbw-p-icon-btn${checked ? ' is-accent' : ''}`, checked ? '已开启' : '已关闭');
      b.type = 'button';
      if (settingKey) b.dataset.settingKey = settingKey;
      b.setAttribute('aria-pressed', String(Boolean(checked)));
      b.addEventListener('click', () => { onChange(!checked); renderPhone(); });
      r.appendChild(b);
      return r;
    };
    const themeRow = el('div', 'xbw-p-row');
    themeRow.appendChild(el('span', 'xbw-p-muted', '终端与正文内联卡片配色主题'));
    const themeToggleBtn = el('button', 'xbw-p-icon-btn is-accent', phonePrefs.theme === 'light' ? '☀️ 浅色（飞讯白）' : '🌙 深色（以太黑曜石）');
    themeToggleBtn.type = 'button';
    themeToggleBtn.addEventListener('click', () => {
      savePhonePrefs({ ...phonePrefs, theme: phonePrefs.theme === 'light' ? 'dark' : 'light' });
      hydrateMainlineCards(true);
      updateFloatingBallUi();
      renderPhone();
    });
    themeRow.appendChild(themeToggleBtn);
    uiCard.append(
      themeRow,
      makeToggle('显示可拖拽悬浮球（桌面/手机端通用）', phonePrefs.floatingBallEnabled !== false, v => {
        savePhonePrefs({ ...phonePrefs, floatingBallEnabled: v });
        updateFloatingBallUi();
      }),
      makeToggle('悬浮对照模式（桌面端关闭暗遮罩，边看正文边用小手机）', isFloatingCompareMode(), v => {
        setFloatingCompareMode(v);
      }, 'floatingCompareMode'),
      (() => {
        const r = el('div', 'xbw-p-row');
        r.appendChild(el('span', 'xbw-p-muted', '悬浮球跑偏或找不到时可一键归位'));
        const resetBallBtn = el('button', 'xbw-p-icon-btn', '重置悬浮球位置');
        resetBallBtn.type = 'button';
        resetBallBtn.addEventListener('click', () => {
          savePhonePrefs({ ...phonePrefs, floatingBallEnabled: true, ballPos: null, ballPosDesktop: null, ballPosMobile: null });
          updateFloatingBallUi();
          showToast('悬浮球已归位到当前屏幕安全可见区。');
          renderPhone();
        });
        r.appendChild(resetBallBtn);
        return r;
      })(),
      makeToggle('正文内联 <xbw_msg> 消息卡渲染', apiSettings.inlineStoryCards !== false, v => {
        saveApiSettings({ ...apiSettings, inlineStoryCards: v });
        if (!phoneState) loadPhoneState();
        phoneState.mainlineInlineEnabled = Boolean(v);
        savePhoneState();
        hydrateMainlineCards(true);
      }),
      makeToggle('正文 <xbw_log> 通讯记录卡默认折叠', phonePrefs.logDefaultCollapsed !== false, v => {
        savePhonePrefs({ ...phonePrefs, logDefaultCollapsed: v });
        hydrateMainlineCards(true);
      }),
      (() => {
        const gachaOn = isGachaEnabled();
        const r = el('div', 'xbw-p-row');
        const meta = el('div', 'xbw-p-toggle-meta');
        meta.append(
          el('div', 'xbw-p-toggle-title', '核心同调（抽卡功能）'),
          el('div', 'xbw-p-muted', '默认开启（关闭时隐藏桌面「同调」呈 6 格对称，保留全部抽卡与培养数据不删）；开启后呈 7 格双排布局'),
        );
        const toggleBtn = el('button', `xbw-p-icon-btn${gachaOn ? ' is-accent' : ''}`, gachaOn ? '已开启' : '已关闭');
        toggleBtn.type = 'button';
        toggleBtn.dataset.settingKey = 'gachaEnabled';
        toggleBtn.setAttribute('aria-pressed', String(gachaOn));
        toggleBtn.addEventListener('click', () => {
          const next = !isGachaEnabled();
          setGachaEnabled(next);
          showToast(next ? '已开启核心同调（抽卡功能），桌面已显示「同调」应用。' : '已关闭核心同调（抽卡功能），已保存的抽卡数据仍安全保留。');
        });
        r.append(meta, toggleBtn);
        return r;
      })(),
    );
    const exportAllRow = el('div', 'xbw-p-row');
    const exportAllBtn = el('button', 'xbw-p-btn is-secondary', '导出全部对话为标准 <xbw_log>');
    exportAllBtn.type = 'button';
    exportAllBtn.addEventListener('click', () => {
      const statNow = getLiveStatData();
      const playerName = getPlayerDisplayName(statNow);
      const txt = formatXbwLog({ playerName });
      if (!txt) {
        showToast('当前暂无非空私聊或群聊记录可导出。', true);
        return;
      }
      uiState.exportLogModalText = txt;
      renderPhone();
    });
    exportAllRow.appendChild(exportAllBtn);

    const wallSummary = resolveWallpaperMedia('desktop');
    const wallRow = el('div', 'xbw-p-row');
    wallRow.appendChild(el('span', 'xbw-p-muted', `桌面壁纸：${wallSummary.label}`));
    const wallActs = el('div', 'xbw-p-row-actions');
    const wallToggleBtn = el('button', `xbw-p-icon-btn is-compact-act${uiState.settingsWallpaperOpen ? ' is-accent' : ''}`, uiState.settingsWallpaperOpen ? '收起' : '快捷设置');
    wallToggleBtn.type = 'button';
    wallToggleBtn.addEventListener('click', () => {
      uiState.settingsWallpaperOpen = !uiState.settingsWallpaperOpen;
      renderPhone();
    });
    const wallOpenBtn = el('button', 'xbw-p-icon-btn is-compact-act', '打开壁纸应用');
    wallOpenBtn.type = 'button';
    wallOpenBtn.addEventListener('click', () => {
      uiState.activeTab = 'wallpaper';
      renderPhone();
    });
    wallActs.append(wallToggleBtn, wallOpenBtn);
    wallRow.appendChild(wallActs);

    uiCard.append(exportAllRow, wallRow);
    scroll.appendChild(uiCard);
    if (uiState.settingsWallpaperOpen) {
      scroll.appendChild(buildWallpaperEditorCard({
        scope: 'desktop',
        onClose: () => { uiState.settingsWallpaperOpen = false; renderPhone(); },
      }));
    }

    // Bidirectional Sync Controls & Pending Queue Viewer
    const syncCard = el('div', 'xbw-p-card');
    syncCard.appendChild(el('div', 'xbw-p-sec-head', '世界书与正文双向联动'));
    syncCard.append(
      makeToggle('允许手机与抽卡动态同步给主线正文（0008 EJS）', phoneState.syncToStoryEnabled !== false, v => { phoneState.syncToStoryEnabled = v; savePhoneState(); }),
      makeToggle('私聊/群聊关键约定自动记入正文联动队列', apiSettings.autoSyncChatToStory !== false, v => { saveApiSettings({ ...apiSettings, autoSyncChatToStory: v }); }),
      makeToggle('主线新楼层后自动引动熟人发来一条私信', apiSettings.autoTriggerFromStory !== false, v => { saveApiSettings({ ...apiSettings, autoTriggerFromStory: v }); }),
    );
    if (isGachaEnabled()) {
      syncCard.appendChild(
        makeToggle('跳过核心水晶同调三段剪影演出', apiSettings.skipGachaAnimation === true, v => { saveApiSettings({ ...apiSettings, skipGachaAnimation: v }); }),
      );
    }

    const activeSyncItems = (phoneState.pendingStorySync || []).filter(x => x && !x.consumed && typeof x.injectedAtFloor !== 'number');
    const injectedSyncItems = (phoneState.pendingStorySync || []).filter(x => x && !x.consumed && typeof x.injectedAtFloor === 'number');
    const activeAwakenings = (phoneState.pendingAwakenings || []).filter(a => a && typeof a.injectedAtFloor !== 'number');
    const injectedAwakenings = (phoneState.pendingAwakenings || []).filter(a => a && typeof a.injectedAtFloor === 'number');
    const totalQueueCount = activeAwakenings.length + activeSyncItems.length + injectedAwakenings.length + injectedSyncItems.length;
    syncCard.appendChild(el('div', 'xbw-p-sec-head', `下一轮主线将自动注入的同步项（${activeAwakenings.length + activeSyncItems.length}）`));
    if (!totalQueueCount) {
      syncCard.appendChild(el('div', 'xbw-p-muted', '当前队列为空 —— 平时 0008 条目渲染为严格 0 字符，不占额外上下文。'));
    } else {
      activeAwakenings.forEach(a => syncCard.appendChild(el('div', 'xbw-p-comment', `【新同调觉醒】${a.name}（${a.element}·${a.weapon}）`)));
      activeSyncItems.forEach(s => syncCard.appendChild(el('div', 'xbw-p-comment', `【${s.kindLabel}】${s.text}`)));
      injectedAwakenings.forEach(a => syncCard.appendChild(el('div', 'xbw-p-comment', `【已注入·重roll保留】${a.name}（${a.element}·${a.weapon}）`)));
      injectedSyncItems.forEach(s => syncCard.appendChild(el('div', 'xbw-p-comment', `【已注入·重roll保留｜${s.kindLabel}】${s.text}`)));
      const clearQueueBtn = el('button', 'xbw-p-icon-btn is-danger', '清空待同步队列');
      clearQueueBtn.type = 'button';
      clearQueueBtn.addEventListener('click', () => {
        phoneState.pendingAwakenings = [];
        phoneState.pendingStorySync = [];
        savePhoneState();
        showToast('已清空待同步队列。');
        renderPhone();
      });
      syncCard.appendChild(clearQueueBtn);
    }
    scroll.appendChild(syncCard);

    // Collapsible Developer Debug Tools (+ 测试补给 relocated cleanly from Gacha Altar)
    const devCard = el('div', 'xbw-p-card');
    const devRow = el('div', 'xbw-p-row');
    devRow.appendChild(el('div', 'xbw-p-sec-head', '开发者调试'));
    const devToggle = el('button', `xbw-p-icon-btn is-compact-act${uiState.devDebugOpen ? ' is-accent' : ''}`, uiState.devDebugOpen ? '收起调试' : '展开调试');
    devToggle.type = 'button';
    devToggle.addEventListener('click', () => {
      uiState.devDebugOpen = !uiState.devDebugOpen;
      renderPhone();
    });
    devRow.appendChild(devToggle);
    devCard.appendChild(devRow);
    if (uiState.devDebugOpen) {
      devCard.appendChild(el('div', 'xbw-p-muted', '仅供调测同调奖池与背包同步使用；正常游玩请在「同调 → 赏金」领取正式探索奖励。'));
      const supplyBtn = el('button', 'xbw-p-icon-btn is-gold', '+ 测试补给（+15 起源碎片 & 增幅器×3）');
      supplyBtn.type = 'button';
      supplyBtn.addEventListener('click', () => {
        const addShards = 15;
        adjustOriginShardsInMvu(addShards, `以太终端测试补给 +${addShards} 起源碎片`);
        Object.values(IDEA_BOOSTERS).forEach(b => {
          phoneState.gacha.boosters[b.id] = Number(phoneState.gacha.boosters[b.id] || 0) + 3;
          adjustPlayerInventoryInMvu(b.itemName, 3, {
            quality: '稀有',
            type: '消耗品',
            slot: '随身',
            desc: b.desc,
            source: '开发者测试补给',
          });
        });
        savePhoneState();
        showToast(`已发放测试补给：起源碎片 +${addShards}、四系增幅器各×3！`);
        renderPhone();
      });
      devCard.appendChild(supplyBtn);
    }
    scroll.appendChild(devCard);
    container.appendChild(scroll);
  }

  // =========================================================================
  // 12A. STANDARD <xbw_log> FORMATTER & PARSER
  // =========================================================================
  function formatLogMessageContent(msg) {
    if (!msg) return '';
    if (msg.type === 'poke' || msg.type === 'system') {
      return `[系统: ${safeText(msg.text).replace(/\s+/g, ' ').trim()}]`;
    }
    if (msg.type === 'photo' || msg.photo) {
      const desc = safeText(msg.photo?.desc || msg.text || '').replace(/\s+/g, ' ').trim();
      const place = safeText(msg.photo?.place || '').trim();
      return place ? `[照片·${place}: ${desc}]` : `[照片: ${desc}]`;
    }
    if (msg.type === 'location' || msg.location) {
      const place = safeText(msg.location?.place || msg.text || '').trim();
      return `[位置: ${place}]`;
    }
    let raw = safeText(msg.text ?? '');
    raw = raw.replace(/<\/?emoji>/gi, '');
    raw = raw.replace(/\[(?:sticker|表情)\s*:\s*([^\]]+)\]/gi, (_m, tag) => `[表情: ${safeText(tag).trim()}]`);
    raw = raw.replace(/\[(?:photo|照片|图片)(?:[·/]([^:\]]+))?\s*:\s*([^\]]+)\]/gi, (_m, p, d) => (
      safeText(p).trim() ? `[照片·${safeText(p).trim()}: ${safeText(d).trim()}]` : `[照片: ${safeText(d).trim()}]`
    ));
    raw = raw.replace(/\[(?:location|位置|定位)\s*:\s*([^\]]+)\]/gi, (_m, p) => `[位置: ${safeText(p).trim()}]`);
    return raw.trim();
  }

  function buildExportChannelsFromState(chatKeys = []) {
    if (!phoneState) loadPhoneState();
    const keys = Array.isArray(chatKeys) && chatKeys.length
      ? chatKeys
      : [
        ...Object.keys(phoneState.chats || {}).map(id => `dm:${id}`),
        ...Object.keys(phoneState.groups || {}).map(id => `group:${id}`),
      ];
    const channels = [];
    keys.forEach(chatKey => {
      const { isGroup, targetId, thread, contact, group } = resolveThreadByChatKey(chatKey);
      if (!thread || !Array.isArray(thread.messages) || !thread.messages.length) return;
      ensureThreadSeqIds(thread);
      if (isGroup) {
        const memberNames = (group?.memberIds || []).map(id => phoneState.contacts[id]?.name || id).filter(Boolean);
        channels.push({
          type: 'group',
          id: targetId,
          name: group?.name || targetId,
          members: memberNames,
          messages: thread.messages,
        });
      } else {
        channels.push({
          type: 'dm',
          id: targetId,
          name: contact?.name || targetId,
          members: [],
          messages: thread.messages,
        });
      }
    });
    return channels;
  }

  function formatXbwLog(input = {}, extraOpts = {}) {
    const isArrayInput = Array.isArray(input);
    const opts = isArrayInput ? (extraOpts || {}) : (input || {});
    const playerName = safeText(opts.playerName || '').trim() || getPlayerDisplayName();
    const channels = isArrayInput
      ? input
      : (Array.isArray(opts.channels) ? opts.channels : buildExportChannelsFromState(opts.chatKeys));
    if (!channels || !channels.length) return '';

    const blocks = [];
    channels.forEach(ch => {
      const msgs = Array.isArray(ch?.messages) ? ch.messages : [];
      if (!msgs.length) return;
      const isGroup = ch.type === 'group';
      const header = isGroup
        ? `[群聊|${safeText(ch.name || ch.id || '群聊')}${Array.isArray(ch.members) && ch.members.length ? `|成员:${ch.members.join(',')}` : ''}]`
        : `[私聊|${safeText(ch.name || ch.id || '对话')}]`;
      const lines = [header];
      msgs.forEach(msg => {
        const ts = safeText(msg.gameTime || msg.time || '0001-01-01 00:00').trim();
        if (msg.type === 'poke' || msg.type === 'system') {
          lines.push(`[${ts}] [系统: ${safeText(msg.text).replace(/\s+/g, ' ').trim()}]`);
          return;
        }
        const sender = msg.sender === 'user'
          ? playerName
          : safeText(msg.senderName || ch.name || msg.sender || '同伴').trim();
        let replyClause = '';
        if (msg.replyTo && msg.replyTo.text) {
          const qRef = msg.replyTo.seqId ? `#${msg.replyTo.seqId} ` : '';
          const qTarget = safeText(msg.replyTo.senderName || '对方').trim();
          const qText = safeText(msg.replyTo.text).replace(/\s+/g, ' ').trim().slice(0, 36);
          replyClause = ` (回复 ${qRef}${qTarget}「${qText}」)`;
        }
        const body = formatLogMessageContent(msg);
        lines.push(`[${ts}] ${sender}${replyClause}: ${body}`);
      });
      blocks.push(lines.join('\n'));
    });

    if (!blocks.length) return '';
    const joined = blocks.join('\n\n');
    return opts.includeWrap === false ? joined : `<xbw_log>\n${joined}\n</xbw_log>`;
  }

  function parseXbwLog(rawInput, opts = {}) {
    let raw = safeText(rawInput || '').trim();
    const wrapMatch = raw.match(/<xbw_log\b[^>]*>([\s\S]*?)<\/xbw_log>/i);
    if (wrapMatch) raw = wrapMatch[1].trim();
    if (!raw) return { channels: [], messages: [] };

    const stat = getLiveStatData();
    const livePlayer = safeText(opts.playerName || stat?.身份?.姓名 || stat?.玩家?.姓名 || '').trim();
    const userAliases = new Set(['玩家', '你', '我', 'user', livePlayer].filter(Boolean));
    const channels = [];
    const flatMessages = [];
    let currentChannel = null;
    let lastMsg = null;

    const ensureChannel = (type = 'dm', name = '对话', members = []) => {
      const ch = { type, name, members, messages: [] };
      channels.push(ch);
      currentChannel = ch;
      lastMsg = null;
      return ch;
    };

    const normalizeParsedMsgContent = (contentStr, isUser, senderName, tsRaw, replyTo = null, isSystem = false) => {
      const parsedGt = parseXbwGameTime(tsRaw);
      const timeClock = parsedGt ? parsedGt.hhmm : (tsRaw.match(/(\d{1,2}:\d{2})/)?.[1] || tsRaw);
      const seqId = (currentChannel.messages.length) + 1;
      let type = isSystem ? 'system' : 'text';
      let text = safeText(contentStr).trim();
      let photo = null;
      let location = null;
      if (!isSystem) {
        const pTag = parseXbwPhotoTag(text);
        const lTag = parseXbwLocationTag(text);
        if (pTag) { type = 'photo'; photo = pTag; }
        else if (lTag) { type = 'location'; location = lTag; }
      }
      const entry = {
        id: uid('logmsg'),
        seqId,
        sender: isSystem ? 'system' : (isUser ? 'user' : senderName),
        senderName: isSystem ? '系统' : senderName,
        text,
        time: timeClock,
        gameTime: parsedGt ? parsedGt.fullStr : tsRaw,
        type,
      };
      if (photo) entry.photo = photo;
      if (location) entry.location = location;
      if (replyTo) entry.replyTo = replyTo;
      currentChannel.messages.push(entry);
      flatMessages.push(entry);
      lastMsg = entry;
      return entry;
    };

    raw.split(/\r?\n/).forEach(lineRaw => {
      const line = lineRaw.trimEnd();
      const trimmed = line.trim();
      if (!trimmed) return;

      const chMatch = trimmed.match(/^\[(私聊|群聊)\|([^|\]]+)(?:\|成员:([^\]]*))?\]$/);
      if (chMatch) {
        const type = chMatch[1] === '群聊' ? 'group' : 'dm';
        const name = safeText(chMatch[2]).trim();
        const members = chMatch[3]
          ? chMatch[3].split(/[,，、]/).map(s => s.trim()).filter(Boolean)
          : [];
        ensureChannel(type, name, members);
        return;
      }

      const sysTimed = trimmed.match(/^\[([^\]]+)\]\s*\[系统:\s*(.+?)\]$/);
      if (sysTimed) {
        if (!currentChannel) ensureChannel('dm', '对话');
        normalizeParsedMsgContent(sysTimed[2], false, '系统', sysTimed[1].trim(), null, true);
        return;
      }

      const sysPlain = trimmed.match(/^\[系统:\s*(.+?)\]$/);
      if (sysPlain) {
        if (!currentChannel) ensureChannel('dm', '对话');
        const tsFallback = currentChannel.messages[currentChannel.messages.length - 1]?.gameTime || currentGameTimeLabel();
        normalizeParsedMsgContent(sysPlain[1], false, '系统', tsFallback, null, true);
        return;
      }

      const replyLineMatch = trimmed.match(/^\[([^\]]+)\]\s+(.+?)\s+\(回复\s+(?:#(\d+)\s+)?(.+?)「([\s\S]*?)」\):\s(.*)$/);
      if (replyLineMatch || /^\[([^\]]+)\]\s+(.+?):\s(.*)$/.test(trimmed)) {
        if (!currentChannel) ensureChannel('dm', '对话');
        let tsRaw = '';
        let senderPart = '';
        let body = '';
        let replyTo = null;
        if (replyLineMatch) {
          tsRaw = replyLineMatch[1].trim();
          senderPart = replyLineMatch[2].trim();
          replyTo = {
            seqId: replyLineMatch[3] ? Number(replyLineMatch[3]) : undefined,
            senderName: replyLineMatch[4].trim(),
            text: replyLineMatch[5],
          };
          body = replyLineMatch[6];
        } else {
          const msgMatch = trimmed.match(/^\[([^\]]+)\]\s+(.+?):\s(.*)$/);
          tsRaw = msgMatch[1].trim();
          senderPart = msgMatch[2].trim();
          body = msgMatch[3];
        }
        const isSysSender = senderPart === '系统';
        const isUser = !isSysSender && userAliases.has(senderPart);
        normalizeParsedMsgContent(body, isUser, senderPart, tsRaw, replyTo, isSysSender);
        return;
      }

      // Multiline continuation of the previous message
      if (lastMsg && !trimmed.startsWith('[')) {
        lastMsg.text = lastMsg.text ? `${lastMsg.text}\n${trimmed}` : trimmed;
      }
    });

    return { channels, messages: flatMessages };
  }

  // =========================================================================
  // 12B. MAINLINE <xbw_msg> / <xbw_call> PARSER & GHOST RECONCILIATION
  // =========================================================================
  function stableMainHash(str) {
    return fnv1aHash(safeText(str)).toString(36);
  }

  function isPlayerAliasName(name, stat = null) {
    const clean = safeText(name).trim();
    if (!clean) return false;
    const s = stat || getLiveStatData();
    const livePlayer = safeText(s?.身份?.姓名 || s?.玩家?.姓名 || '').trim();
    return clean === '玩家' || clean === '你' || clean === '我' || clean === 'user' || (Boolean(livePlayer) && clean === livePlayer);
  }

  function resolveMainlineTarget(fromRaw, toRaw, stat = null) {
    if (!phoneState) loadPhoneState();
    const from = safeText(fromRaw).trim();
    const to = safeText(toRaw).trim();
    const fromIsUser = isPlayerAliasName(from, stat);

    // Check if `to` (or `from`) names a group
    const groupName = to || '';
    if (groupName) {
      for (const [gid, g] of Object.entries(phoneState.groups || {})) {
        if (g && (g.name === groupName || gid === groupName)) {
          return {
            isGroup: true,
            targetId: gid,
            chatKey: `group:${gid}`,
            title: g.name || gid,
            senderIsUser: fromIsUser,
            senderName: fromIsUser ? getPlayerDisplayName(stat) : (from || g.name || '群成员'),
          };
        }
      }
    }

    const peerRaw = fromIsUser ? to : from;
    if (!peerRaw) return null;

    // Resolve against existing contacts, multi-form guest registry, worldbook profiles, or Rare Blade catalog
    const peerClean = peerRaw.replace(/[（(][^）)]*[）)]\s*$/, '').trim();
    let matchedId = '';
    const guestMatch = findGuestEntry(peerRaw) || (peerClean ? findGuestEntry(peerClean) : null);
    if (guestMatch) {
      matchedId = guestMatch.id;
    }
    if (!matchedId) {
      for (const [cid, c] of Object.entries(phoneState.contacts || {})) {
        if (cid === peerRaw || c?.name === peerRaw || (peerClean && c?.name === peerClean)) {
          matchedId = canonicalizeRoleId(cid);
          break;
        }
      }
    }
    if (!matchedId) {
      const wb = getAllWorldbookCharacters();
      const wbHit = wb.find(c => c.id === peerRaw || c.name === peerRaw);
      if (wbHit) matchedId = wbHit.id;
    }
    if (!matchedId) {
      const rareHit = RARE_BLADE_POOL.find(b => b.id === peerRaw || b.name === peerRaw);
      if (rareHit) matchedId = rareHit.id;
    }
    if (!matchedId) {
      const roles = (stat || getLiveStatData())?.角色状态 || {};
      for (const [rid, rec] of Object.entries(roles)) {
        if (rid === peerRaw || rec?.显示名 === peerRaw || rec?.姓名 === peerRaw || (peerClean && (rec?.显示名 === peerClean || rec?.姓名 === peerClean))) {
          matchedId = canonicalizeRoleId(rid);
          break;
        }
      }
    }
    const roleId = canonicalizeRoleId(matchedId || peerRaw) || peerRaw;
    const contact = phoneState.contacts[roleId] || null;
    const mf = getMultiFormDescriptor(roleId, stat);
    const activeFormName = mf?.forms?.some(f => f.name === peerClean || f.name === peerRaw)
      ? (peerClean || peerRaw)
      : (mf?.activeForm?.name || contact?.name || resolveCharacterProfile(roleId)?.name || peerRaw);
    return {
      isGroup: false,
      targetId: roleId,
      chatKey: `dm:${roleId}`,
      title: activeFormName,
      senderIsUser: fromIsUser,
      senderName: fromIsUser ? getPlayerDisplayName(stat) : activeFormName,
    };
  }

  function stripMainlineNonNarrativeBlocks(rawText) {
    let out = safeText(rawText ?? '');
    out = out.replace(/<!--[\s\S]*?-->/g, '\n');
    const pairedExactRe = /<(think|thinking|thought|reasoning|analysis|cot|scratchpad|reflection|lore_search|story_driver|update|updatevariable|details|summary|options|choices|style|script|disclaimer)\b[^>]*>[\s\S]*?<\/\1>/gi;
    let prev = '';
    while (out !== prev) {
      prev = out;
      out = out.replace(pairedExactRe, '\n');
    }
    out = out.replace(/^(?:(?!<xbw_msg\b)[\s\S])*?<\/(?:think|thinking|thought|reasoning|analysis|cot|scratchpad|reflection|lore_search|story_driver)\b[^>]*>/gi, '\n');
    out = out.replace(/<(think|thinking|thought|reasoning|analysis|cot|scratchpad|reflection|lore_search|story_driver|update|updatevariable|details|summary|options|choices|style|script|disclaimer)\b[^>]*>[\s\S]*$/gi, '\n');
    out = out.replace(/<StatusPlaceHolderImpl\s*\/?>/gi, '');
    out = out.replace(/```[\s\S]*?```/g, '\n');
    out = out.replace(/```[\s\S]*$/g, '\n');
    out = out.replace(/`[^`\r\n]+`/g, ' ');
    return out;
  }

  function isPlaceholderMainlineMsg(from, to, time, body) {
    if (!body) return true;
    const f = safeText(from).trim();
    const t = safeText(to).trim();
    const b = safeText(body).trim();
    if (b === '短消息内容') return true;
    if (/^(?:发送者|\.{3}|…)$/.test(f)) return true;
    if (t === '接收者或群名' || (t === '接收者' && f === '发送者')) return true;
    if (/^[.…]+$/.test(b) && (!f || f === '发送者' || t === '接收者或群名' || safeText(time).trim() === 'YYYY-MM-DD HH:mm')) return true;
    return false;
  }

  function parseMainlinePhoneTags(rawText) {
    const src = stripMainlineNonNarrativeBlocks(rawText);
    const msgs = [];
    const calls = [];
    const logs = [];
    let match;

    const msgRe = /<xbw_msg\b([^>]*)>([\s\S]*?)<\/xbw_msg>/gi;
    while ((match = msgRe.exec(src)) !== null) {
      const attrs = parseXmlAttrs(match[1]);
      const body = normalizeInlineTagText(match[2]);
      const from = decodeXmlEntities(attrs.from || attrs.sender || '').trim();
      const to = decodeXmlEntities(attrs.to || attrs.target || '玩家').trim();
      const time = decodeXmlEntities(attrs.time || '').trim();
      if (isPlaceholderMainlineMsg(from, to, time, body)) continue;
      msgs.push({
        from,
        to,
        time,
        text: body,
        index: match.index,
      });
    }

    const callRe = /<xbw_call\b([^>]*)(?:\/>|>[\s\S]*?<\/xbw_call>)/gi;
    while ((match = callRe.exec(src)) !== null) {
      const attrs = parseXmlAttrs(match[1]);
      const charName = decodeXmlEntities(attrs.char || attrs.name || attrs.from || '').trim();
      const intent = decodeXmlEntities(attrs.intent || attrs.reason || '').trim();
      if (!charName || /^(?:角色名|发送者|\.{3}|…)$/.test(charName) || intent === '来信事由') continue;
      calls.push({ char: charName, intent, index: match.index });
    }

    const logRe = /<xbw_log\b[^>]*>([\s\S]*?)<\/xbw_log>/gi;
    while ((match = logRe.exec(src)) !== null) {
      const content = match[1].trim();
      if (content) logs.push({ raw: match[0], parsed: parseXbwLog(match[0]), index: match.index });
    }

    return { msgs, calls, logs };
  }

  function reconcileMainlineMessages({ windowSize = 14 } = {}) {
    if (!phoneState) loadPhoneState();
    const ctx = liveContext();
    const chat = Array.isArray(ctx?.chat) ? ctx.chat : [];
    const stat = getLiveStatData();
    const startIdx = Math.max(0, chat.length - windowSize);

    // Collect valid <xbw_msg> occurrences in trailing floors
    const floorValidHashes = new Map();
    const pendingImports = [];
    for (let floorIdx = startIdx; floorIdx < chat.length; floorIdx += 1) {
      const m = chat[floorIdx];
      if (!m || m.is_system) continue;
      const { msgs } = parseMainlinePhoneTags(m.mes || '');
      const validSet = new Set();
      msgs.forEach((item, occIdx) => {
        const hash = stableMainHash(`${floorIdx}|${occIdx}|${item.from}|${item.to}|${item.time}|${item.text}`);
        validSet.add(hash);
        pendingImports.push({ floorIdx, hash, item });
      });
      floorValidHashes.set(floorIdx, validSet);
    }

    let changed = false;
    // Prune ghost messages caused by swipes, edits, or deleted floors
    const pruneThread = thread => {
      if (!thread || !Array.isArray(thread.messages)) return;
      const before = thread.messages.length;
      thread.messages = thread.messages.filter(msg => {
        if (!msg || msg.source !== 'main') return true;
        const fl = msg.sourceFloor;
        if (typeof fl !== 'number') return true;
        if (fl >= chat.length) return false;
        if (fl >= startIdx) {
          const validSet = floorValidHashes.get(fl);
          if (!validSet || !msg.sourceHash || !validSet.has(msg.sourceHash)) return false;
        }
        return true;
      });
      if (thread.messages.length !== before) changed = true;
    };
    Object.values(phoneState.chats || {}).forEach(pruneThread);
    Object.values(phoneState.groups || {}).forEach(pruneThread);

    // Index existing hashes + user-dismissed hashes
    const existingHashes = new Set(phoneState.dismissedMainHashes || []);
    const collectHashes = thread => {
      (thread?.messages || []).forEach(msg => {
        if (msg?.sourceHash) existingHashes.add(msg.sourceHash);
      });
    };
    Object.values(phoneState.chats || {}).forEach(collectHashes);
    Object.values(phoneState.groups || {}).forEach(collectHashes);

    const newIncomingAlerts = [];
    pendingImports.forEach(({ floorIdx, hash, item }) => {
      if (existingHashes.has(hash)) return;
      const target = resolveMainlineTarget(item.from, item.to, stat);
      if (!target) return;
      let thread = null;
      if (target.isGroup) {
        thread = phoneState.groups[target.targetId];
      } else {
        if (!phoneState.contacts[target.targetId]) {
          addContactInternal(target.targetId, { name: target.title });
        }
        if (!phoneState.chats[target.targetId]) {
          phoneState.chats[target.targetId] = { unread: 0, messages: [] };
        }
        thread = phoneState.chats[target.targetId];
      }
      if (!thread) return;

      const lastGt = thread.messages?.[thread.messages.length - 1]?.gameTime || currentGameTimeLabel(stat);
      const parsedTime = parseXbwGameTime(item.time, lastGt);
      const gameTimeStr = parsedTime ? parsedTime.fullStr : (item.time || lastGt);
      const added = appendThreadMessage(thread, {
        sender: target.senderIsUser ? 'user' : target.targetId,
        senderName: target.senderName,
        text: item.text,
        time: parsedTime ? parsedTime.hhmm : (item.time || nowLabel()),
        gameTime: gameTimeStr,
        source: 'main',
        sourceFloor: floorIdx,
        sourceHash: hash,
      }, stat);
      if (added) {
        existingHashes.add(hash);
        if (!target.senderIsUser && (!uiState.open || uiState.openChatKey !== target.chatKey)) {
          thread.unread = Number(thread.unread || 0) + 1;
          newIncomingAlerts.push({ title: target.title, body: formatMessagePreview(added), chatKey: target.chatKey });
        }
        changed = true;
      }
    });

    // Trigger pending <xbw_call> from latest non-user floor once
    for (let i = chat.length - 1; i >= 0; i -= 1) {
      const m = chat[i];
      if (!m || m.is_system) continue;
      if (!m.is_user) {
        const { calls } = parseMainlinePhoneTags(m.mes || '');
        if (calls.length > 0) {
          if (chat.length > Number(phoneState.lastStoryFloorTriggered ?? -1)) {
            phoneState.lastStoryFloorTriggered = chat.length;
            changed = true;
          }
          if (storyAutoTimer) {
            try { HOST.clearTimeout(storyAutoTimer); } catch {}
            storyAutoTimer = null;
          }
        }
        const fired = new Set(phoneState.firedCallHashes || []);
        calls.forEach(c => {
          const cHash = stableMainHash(`${i}|${c.char}|${c.intent}`);
          if (fired.has(cHash)) return;
          fired.add(cHash);
          phoneState.firedCallHashes = [...fired].slice(-80);
          changed = true;
          const target = resolveMainlineTarget(c.char, '玩家', stat);
          if (target && !target.isGroup) {
            if (!phoneState.contacts[target.targetId]) addContactInternal(target.targetId, { name: target.title });
            HOST.setTimeout?.(() => {
              triggerIncomingStoryMessage({
                manual: false,
                targetRoleId: target.targetId,
                reason: c.intent || '主线剧情触发主动来电',
              });
            }, 350);
          }
        });
      }
      break;
    }

    if (changed) {
      savePhoneState();
      updateFloatingBallUi();
      if (newIncomingAlerts.length && !uiState.open) {
        showFloatingBallNotify(newIncomingAlerts[newIncomingAlerts.length - 1]);
      }
    }
    return { changed, importedCount: newIncomingAlerts.length };
  }

  // =========================================================================
  // 12C. ZERO-INNERHTML MAINLINE CARD & <xbw_log> DOM HYDRATOR
  // =========================================================================
  function serializeInlineElementText(node) {
    if (!node) return '';
    if (node.nodeType === 3) return safeText(node.nodeValue);
    if (node.nodeType !== 1) return '';
    const tag = safeText(node.tagName).toUpperCase();
    if (tag === 'BR') return '\n';
    if (tag === 'PHOTO') {
      const place = safeText(node.getAttribute('place') || node.getAttribute('location') || '').trim();
      const desc = Array.from(node.childNodes).map(serializeInlineElementText).join('').trim();
      return formatXbwPhotoTag(desc, place);
    }
    if (tag === 'LOCATION') {
      const place = Array.from(node.childNodes).map(serializeInlineElementText).join('').trim();
      return formatXbwLocationTag(place);
    }
    return Array.from(node.childNodes).map(serializeInlineElementText).join('');
  }

  function areElementsAdjacentInMes(prevEl, nextEl) {
    if (!prevEl || !nextEl) return false;
    if (prevEl === nextEl) return true;
    if (prevEl.parentNode && prevEl.parentNode === nextEl.parentNode) {
      let cur = prevEl.nextSibling;
      while (cur && cur !== nextEl) {
        if (cur.nodeType === 3) {
          if (safeText(cur.nodeValue).trim()) return false;
        } else if (cur.nodeType === 1) {
          const tag = safeText(cur.tagName).toUpperCase();
          if (tag !== 'BR' && !cur.classList?.contains('xbw-inline-sms-slot')) return false;
        }
        cur = cur.nextSibling;
      }
      if (cur === nextEl) return true;
    }
    try {
      if (typeof DOC.createRange === 'function') {
        const range = DOC.createRange();
        range.setStartAfter(prevEl);
        range.setEndBefore(nextEl);
        return range.toString().trim() === '';
      }
    } catch {}
    return prevEl.parentNode === nextEl.parentNode && prevEl.nextElementSibling === nextEl;
  }

  function buildInlineSmsCardNode(items, stat = null) {
    const first = items[0];
    const target = resolveMainlineTarget(first.from, first.to, stat);
    const title = target?.title || first.to || first.from || '以太通讯';
    const chatKey = target?.chatKey || '';
    const theme = phonePrefs.theme === 'light' ? 'light' : 'dark';

    const card = el('div', 'xbw-inline-sms-card');
    card.setAttribute('data-theme', theme);
    if (chatKey) card.dataset.chatKey = chatKey;

    const head = el('div', 'xbw-inline-sms-head');
    const avatar = target && !target.isGroup
      ? buildAvatarNode(target.targetId, title, 'is-sm')
      : buildAvatarNode('group', title, 'is-sm');
    head.appendChild(avatar);

    const meta = el('div', 'xbw-inline-sms-meta');
    meta.appendChild(el('div', 'xbw-inline-sms-title', target?.isGroup ? `群聊 · ${title}` : title));
    meta.appendChild(el('div', 'xbw-inline-sms-sub', '以太终端 · 正文同步短信'));
    head.appendChild(meta);

    if (chatKey) {
      const jump = el('button', 'xbw-inline-sms-jump', '回信 ▸');
      jump.type = 'button';
      jump.addEventListener('click', ev => {
        ev.stopPropagation();
        openPhoneToChat(chatKey);
      });
      head.appendChild(jump);
    } else {
      head.appendChild(el('span', 'xbw-inline-sms-tag', '讯息'));
    }
    card.appendChild(head);

    const body = el('div', 'xbw-inline-sms-body');
    let lastStamp = '';
    items.forEach(item => {
      const itemTarget = resolveMainlineTarget(item.from, item.to, stat);
      const isOut = itemTarget ? itemTarget.senderIsUser : isPlayerAliasName(item.from, stat);
      if (item.time && item.time !== lastStamp) {
        body.appendChild(el('div', 'xbw-inline-sms-stamp', item.time));
        lastStamp = item.time;
      }
      const row = el('div', `xbw-inline-sms-row ${isOut ? 'is-out' : 'is-in'}`);
      const col = el('div', 'xbw-inline-sms-col');
      if (target?.isGroup && !isOut) {
        col.appendChild(el('div', 'xbw-inline-sms-sender', item.from || itemTarget?.senderName || '成员'));
      }
      const bubble = buildMessageBubbleNode({ id: uid('inlsms'), text: item.text }, 'xbw-inline-sms-bubble');
      col.appendChild(bubble);
      row.appendChild(col);
      body.appendChild(row);
    });
    card.appendChild(body);
    return card;
  }

  function buildFoldableLogShellNode(rawLog, playerName = '') {
    const parsed = parseXbwLog(rawLog, playerName ? { playerName } : {});
    const channels = parsed.channels || [];
    if (!channels.length) return null;

    let localTheme = phonePrefs.theme === 'light' ? 'light' : 'dark';
    let activeIdx = 0;
    const totalCount = parsed.messages.length;
    const lastFlat = parsed.messages[parsed.messages.length - 1];
    const previewStr = lastFlat ? `${lastFlat.senderName}: ${formatMessagePreview(lastFlat)}` : '暂无消息';

    const shell = el('div', `xbw-log-shell${phonePrefs.logDefaultCollapsed !== false ? ' is-collapsed' : ''}`);
    shell.setAttribute('data-theme', localTheme);

    const header = el('div', 'xbw-log-header');
    const titleLeft = el('div', 'xbw-log-title-left');
    titleLeft.appendChild(el('span', 'xbw-log-badge', '⚡'));
    const meta = el('div', 'xbw-log-title-meta');
    const titleRow = el('div', 'xbw-log-title-row');
    titleRow.appendChild(el('span', 'xbw-log-title-text', '以太终端通讯记录'));
    titleRow.appendChild(el('span', 'xbw-log-count-chip', `${channels.length}会话 · ${totalCount}条`));
    meta.appendChild(titleRow);
    meta.appendChild(el('div', 'xbw-log-collapsed-preview', previewStr));
    titleLeft.appendChild(meta);

    const actions = el('div', 'xbw-log-actions');
    const themeToggle = el('button', 'xbw-log-act-btn', localTheme === 'light' ? '☀️' : '🌙');
    themeToggle.type = 'button';
    themeToggle.title = '切换卡片深浅主题';
    themeToggle.addEventListener('click', ev => {
      ev.stopPropagation();
      localTheme = localTheme === 'light' ? 'dark' : 'light';
      shell.setAttribute('data-theme', localTheme);
      themeToggle.textContent = localTheme === 'light' ? '☀️' : '🌙';
    });
    const foldBtn = el('button', 'xbw-log-act-btn', shell.classList.contains('is-collapsed') ? '▸' : '▾');
    foldBtn.type = 'button';
    foldBtn.title = '展开或折叠通讯记录';
    actions.append(themeToggle, foldBtn);
    header.append(titleLeft, actions);

    const bodyWrap = el('div', 'xbw-log-body-wrap');
    const tabsBar = channels.length > 1 ? el('div', 'xbw-log-tabs-bar') : null;
    const chatPane = el('div', 'xbw-log-chat');

    const renderLogChannel = idx => {
      activeIdx = idx;
      const ch = channels[idx] || channels[0];
      if (tabsBar) {
        tabsBar.replaceChildren();
        channels.forEach((c, cIdx) => {
          const tabBtn = el('button', `xbw-log-tab${cIdx === activeIdx ? ' is-active' : ''}`, `${c.type === 'group' ? '群·' : ''}${c.name}`);
          tabBtn.type = 'button';
          tabBtn.addEventListener('click', ev => {
            ev.stopPropagation();
            renderLogChannel(cIdx);
          });
          tabsBar.appendChild(tabBtn);
        });
      }
      chatPane.replaceChildren();
      const nowParsed = parseXbwGameTime(currentGameTimeLabel());
      let lastShownParsed = null;
      let prevParsed = null;
      let msgsSinceDivider = 0;

      (ch.messages || []).forEach(msg => {
        const curParsed = parseXbwGameTime(msg.gameTime || msg.time);
        if (shouldShowTimeDivider(lastShownParsed, prevParsed, curParsed, msgsSinceDivider)) {
          chatPane.appendChild(buildTimeDividerNode(curParsed, nowParsed, msg.time || msg.gameTime));
          lastShownParsed = curParsed;
          msgsSinceDivider = 0;
        }
        if (curParsed) prevParsed = curParsed;
        msgsSinceDivider += 1;

        if (msg.type === 'system' || msg.type === 'poke') {
          const pill = el('div', 'xbw-p-poke-pill');
          pill.appendChild(el('span', '', safeText(msg.text)));
          chatPane.appendChild(pill);
          return;
        }

        const isUser = msg.sender === 'user';
        const row = el('div', `xbw-log-row${isUser ? ' is-user' : ''}`);
        if (!isUser) {
          const target = resolveMainlineTarget(msg.senderName, '玩家');
          row.appendChild(buildAvatarNode(target?.targetId || msg.senderName, msg.senderName, 'is-sm'));
        }
        const col = el('div', 'xbw-log-col');
        if (ch.type === 'group' && !isUser) {
          col.appendChild(el('div', 'xbw-log-sender', msg.senderName));
        }
        col.appendChild(buildMessageBubbleNode(msg, 'xbw-log-bubble'));
        if (msg.replyTo && msg.replyTo.text) {
          const refLabel = `${msg.replyTo.seqId ? `#${msg.replyTo.seqId} ` : ''}${msg.replyTo.senderName || '对方'}: ${safeText(msg.replyTo.text).slice(0, 32)}`;
          col.appendChild(el('div', 'xbw-p-quote', refLabel));
        }
        row.appendChild(col);
        chatPane.appendChild(row);
      });
    };

    if (tabsBar) bodyWrap.appendChild(tabsBar);
    bodyWrap.appendChild(chatPane);
    renderLogChannel(0);

    header.addEventListener('click', () => {
      const collapsed = shell.classList.toggle('is-collapsed');
      foldBtn.textContent = collapsed ? '▸' : '▾';
    });

    shell.append(header, bodyWrap);
    return shell;
  }

  function hoistAndRemoveCallElements(mesText) {
    const calls = Array.from(mesText.querySelectorAll('xbw_call'));
    calls.forEach(callEl => {
      const parent = callEl.parentNode;
      if (parent) {
        while (callEl.firstChild) parent.insertBefore(callEl.firstChild, callEl);
      }
      callEl.remove();
    });
  }

  function unwrapEscapedMainlineTagsInTextNodes(mesText) {
    const showTextFilter = typeof NodeFilter !== 'undefined' ? NodeFilter.SHOW_TEXT : 4;
    if (typeof DOC.createTreeWalker !== 'function') return;
    const walker = DOC.createTreeWalker(mesText, showTextFilter);
    const skipSelector = 'xbw_msg, xbw_log, .xbw-inline-sms-card, .xbw-log-shell, code, pre, textarea, [contenteditable="true"]';
    const targets = [];
    let cur;
    while ((cur = walker.nextNode())) {
      if (cur.parentElement?.closest?.(skipSelector)) continue;
      const val = safeText(cur.nodeValue);
      if (/<(?:xbw_call|xbw_msg|xbw_log)\b/i.test(val)) {
        targets.push(cur);
      }
    }
    targets.forEach(textNode => {
      const parent = textNode.parentNode;
      if (!parent) return;
      let val = safeText(textNode.nodeValue);
      val = val.replace(/<xbw_call\b[^>]*(?:\/>|>[\s\S]*?<\/xbw_call>)/gi, '');
      const tagRe = /(<xbw_msg\b([^>]*)>([\s\S]*?)<\/xbw_msg>|<xbw_log\b([^>]*)>([\s\S]*?)<\/xbw_log>)/gi;
      const frag = DOC.createDocumentFragment();
      let lastIdx = 0;
      let m;
      while ((m = tagRe.exec(val)) !== null) {
        if (m.index > lastIdx) {
          frag.appendChild(DOC.createTextNode(val.slice(lastIdx, m.index)));
        }
        const whole = m[0];
        if (/^<xbw_log\b/i.test(whole)) {
          const logAttrs = parseXmlAttrs(m[4] || '');
          const logEl = el('xbw_log', '', safeText(m[5] ?? '').trim());
          if (logAttrs.player) logEl.setAttribute('player', logAttrs.player);
          frag.appendChild(logEl);
        } else {
          const attrs = parseXmlAttrs(m[2] || '');
          const msgEl = el('xbw_msg', '', normalizeInlineTagText(m[3] || ''));
          if (attrs.from) msgEl.setAttribute('from', attrs.from);
          if (attrs.to) msgEl.setAttribute('to', attrs.to);
          if (attrs.time) msgEl.setAttribute('time', attrs.time);
          frag.appendChild(msgEl);
        }
        lastIdx = m.index + whole.length;
      }
      if (lastIdx < val.length) {
        frag.appendChild(DOC.createTextNode(val.slice(lastIdx)));
      }
      parent.replaceChild(frag, textNode);
    });
  }

  function restoreDomPurifySlots(mesText) {
    if (!mesText) return;
    Array.from(mesText.querySelectorAll('.xbw-purify-span')).forEach(span => {
      const p = span.parentNode;
      if (!p) return;
      p.replaceChild(DOC.createTextNode(span.textContent || ''), span);
      if (typeof p.normalize === 'function') p.normalize();
    });
    Array.from(mesText.querySelectorAll('.xbw-purify-slot')).forEach(slotEl => {
      slotEl.classList.remove('xbw-inline-sms-slot', 'xbw-purify-slot');
      slotEl.hidden = false;
    });
    delete mesText.dataset.xbwPurifySig;
  }

  function hasVisibleNonSlotContent(elNode) {
    if (!elNode) return false;
    for (const ch of Array.from(elNode.childNodes || [])) {
      if (ch.nodeType === 3) {
        if (safeText(ch.nodeValue).trim()) return true;
      } else if (ch.nodeType === 1) {
        if (ch.classList?.contains('xbw-purify-span') || ch.classList?.contains('xbw-inline-sms-slot') || ch.hidden) continue;
        if (safeText(ch.tagName).toUpperCase() === 'BR') continue;
        if (hasVisibleNonSlotContent(ch)) return true;
      }
    }
    return false;
  }

  function buildPurifyNeedles(item) {
    const out = [];
    const pushNeedle = s => {
      const clean = safeText(s).trim();
      if (clean && !out.includes(clean)) out.push(clean);
    };
    pushNeedle(item?.text);
    const p = parseXbwPhotoTag(item?.text);
    if (p?.desc) pushNeedle(p.desc);
    const loc = parseXbwLocationTag(item?.text);
    if (loc?.place) pushNeedle(loc.place);
    return out;
  }

  function findSubstringSpan(haystack, needle) {
    const raw = safeText(haystack);
    const target = safeText(needle).trim();
    if (!raw || !target) return null;
    const directIdx = raw.indexOf(target);
    if (directIdx >= 0) return { start: directIdx, end: directIdx + target.length };

    let normRaw = '';
    const mapIdx = [];
    let inWs = true;
    for (let i = 0; i < raw.length; i += 1) {
      const ch = raw[i];
      if (/\s/.test(ch)) {
        if (!inWs && normRaw.length) {
          normRaw += ' ';
          mapIdx.push(i);
        }
        inWs = true;
      } else {
        normRaw += ch;
        mapIdx.push(i);
        inWs = false;
      }
    }
    if (normRaw.endsWith(' ')) {
      normRaw = normRaw.slice(0, -1);
      mapIdx.pop();
    }
    const normTarget = target.replace(/\s+/g, ' ').trim();
    if (!normTarget) return null;
    const hitIdx = normRaw.indexOf(normTarget);
    if (hitIdx < 0) return null;
    const start = mapIdx[hitIdx];
    const lastNormPos = hitIdx + normTarget.length - 1;
    const end = (mapIdx[lastNormPos] ?? start) + 1;
    return { start, end };
  }

  function collectWalkableTextNodes(mesText) {
    const list = [];
    const skipSelector = 'xbw_msg, xbw_log, .xbw-inline-sms-card, .xbw-log-shell, .xbw-inline-sms-slot, .xbw-purify-span, code, pre, textarea, [contenteditable="true"]';
    if (typeof DOC.createTreeWalker === 'function') {
      const showTextFilter = typeof NodeFilter !== 'undefined' ? NodeFilter.SHOW_TEXT : 4;
      const walker = DOC.createTreeWalker(mesText, showTextFilter);
      let cur;
      while ((cur = walker.nextNode())) {
        if (cur.parentElement?.closest?.(skipSelector)) continue;
        if (safeText(cur.nodeValue).trim()) list.push(cur);
      }
    } else {
      const walk = node => {
        for (const ch of Array.from(node.childNodes || [])) {
          if (ch.nodeType === 3) {
            if (safeText(ch.nodeValue).trim()) list.push(ch);
          } else if (ch.nodeType === 1 && !ch.matches?.(skipSelector) && !ch.hidden) {
            walk(ch);
          }
        }
      };
      walk(mesText);
    }
    return list;
  }

  function isAfterCursorInDoc(node, cursorNode, rootNode) {
    if (!cursorNode || !node) return true;
    if (node === cursorNode) return false;
    if (typeof cursorNode.compareDocumentPosition === 'function') {
      return Boolean(cursorNode.compareDocumentPosition(node) & 4);
    }
    let seenCursor = false;
    let foundAfter = false;
    const visit = cur => {
      if (foundAfter || !cur) return;
      if (cur === node) {
        if (seenCursor) foundAfter = true;
        return;
      }
      if (cur === cursorNode) seenCursor = true;
      for (const ch of Array.from(cur.childNodes || [])) {
        visit(ch);
        if (foundAfter) return;
      }
    };
    visit(rootNode);
    return foundAfter;
  }

  function hasVisibleTextAroundInBlock(targetNode, blockEl) {
    if (!targetNode || !blockEl || targetNode === blockEl) return { before: false, after: false };
    let before = false;
    let after = false;
    let seenTarget = false;
    const visit = cur => {
      if (!cur) return;
      if (cur === targetNode) {
        seenTarget = true;
        return;
      }
      if (cur.nodeType === 3) {
        if (safeText(cur.nodeValue).trim()) {
          if (seenTarget) after = true;
          else before = true;
        }
        return;
      }
      if (cur.nodeType === 1) {
        if (cur.classList?.contains('xbw-purify-span') || cur.classList?.contains('xbw-inline-sms-slot') || cur.hidden) return;
        for (const ch of Array.from(cur.childNodes || [])) {
          visit(ch);
          if (before && after) return;
        }
      }
    };
    visit(blockEl);
    return { before, after };
  }

  function hydratePurifiedMessagesInMes(mesText, msgs, stat) {
    if (!mesText || !Array.isArray(msgs) || !msgs.length) return false;
    const entries = [];
    let cursorNode = null;

    msgs.forEach(item => {
      const needles = buildPurifyNeedles(item);
      const target = resolveMainlineTarget(item.from, item.to, stat);
      const counterpartKey = target?.chatKey || (isPlayerAliasName(item.from, stat) ? item.to : item.from);
      let anchorEl = null;
      let matchNode = null;
      let hasLeadingProse = false;
      let hasTrailingProse = false;

      const textNodes = collectWalkableTextNodes(mesText);
      for (const tn of textNodes) {
        if (cursorNode && !isAfterCursorInDoc(tn, cursorNode, mesText)) continue;
        const val = safeText(tn.nodeValue);
        let spanHit = null;
        for (const needle of needles) {
          spanHit = findSubstringSpan(val, needle);
          if (spanHit) break;
        }
        if (!spanHit) continue;
        const parent = tn.parentNode;
        if (!parent) continue;
        const beforeStr = val.slice(0, spanHit.start);
        const matchedStr = val.slice(spanHit.start, spanHit.end);
        const afterStr = val.slice(spanHit.end);
        const spanEl = el('span', 'xbw-inline-sms-slot xbw-purify-span', matchedStr);
        spanEl.hidden = true;
        const frag = DOC.createDocumentFragment();
        if (beforeStr) frag.appendChild(DOC.createTextNode(beforeStr));
        frag.appendChild(spanEl);
        if (afterStr) frag.appendChild(DOC.createTextNode(afterStr));
        parent.replaceChild(frag, tn);
        cursorNode = spanEl;
        matchNode = spanEl;

        const blockParent = spanEl.closest?.('p, li, blockquote, div');
        if (blockParent && blockParent !== mesText && mesText.contains(blockParent)) {
          if (!hasVisibleNonSlotContent(blockParent)) {
            blockParent.classList.add('xbw-inline-sms-slot', 'xbw-purify-slot');
            blockParent.hidden = true;
          } else {
            const around = hasVisibleTextAroundInBlock(spanEl, blockParent);
            hasLeadingProse = around.before;
            hasTrailingProse = around.after;
          }
          anchorEl = blockParent;
        } else {
          anchorEl = spanEl;
        }
        break;
      }

      if (!anchorEl) {
        const blocks = Array.from(mesText.querySelectorAll('p, li, blockquote, div')).filter(b => (
          b !== mesText
          && !b.hidden
          && !b.closest?.('.xbw-inline-sms-card, .xbw-log-shell, .xbw-inline-sms-slot, code, pre')
          && (!cursorNode || isAfterCursorInDoc(b, cursorNode, mesText))
        ));
        for (const blk of blocks) {
          const blkText = serializeInlineElementText(blk);
          let hit = null;
          let matchedNeedle = '';
          for (const needle of needles) {
            hit = findSubstringSpan(blkText, needle);
            if (hit) {
              matchedNeedle = needle;
              break;
            }
          }
          if (!hit) continue;
          if (blkText.replace(/\s+/g, ' ').trim() === matchedNeedle.replace(/\s+/g, ' ').trim()) {
            blk.classList.add('xbw-inline-sms-slot', 'xbw-purify-slot');
            blk.hidden = true;
          } else {
            hasLeadingProse = hit.start > 0 && Boolean(blkText.slice(0, hit.start).trim());
            hasTrailingProse = hit.end < blkText.length && Boolean(blkText.slice(hit.end).trim());
          }
          anchorEl = blk;
          matchNode = blk;
          cursorNode = blk;
          break;
        }
      }

      if (anchorEl) {
        entries.push({ ...item, anchorEl, matchNode, hasLeadingProse, hasTrailingProse, counterpartKey });
      }
    });

    if (!entries.length) return false;
    const groups = [];
    entries.forEach(entry => {
      const prevGroup = groups[groups.length - 1];
      const prevEntry = prevGroup?.[prevGroup.length - 1];
      const canMerge = Boolean(
        prevEntry
        && prevEntry.counterpartKey === entry.counterpartKey
        && (
          prevEntry.anchorEl === entry.anchorEl
            ? areElementsAdjacentInMes(prevEntry.matchNode, entry.matchNode)
            : (!prevEntry.hasTrailingProse && !entry.hasLeadingProse && areElementsAdjacentInMes(prevEntry.anchorEl, entry.anchorEl))
        )
      );
      if (canMerge) {
        prevGroup.push(entry);
      } else {
        groups.push([entry]);
      }
    });

    let mutated = false;
    let lastAnchor = null;
    let lastCard = null;
    groups.forEach(group => {
      const card = buildInlineSmsCardNode(group, stat);
      const anchor = group[group.length - 1].anchorEl;
      if (card && anchor?.parentNode) {
        const refNode = (anchor === lastAnchor && lastCard?.parentNode === anchor.parentNode) ? lastCard : anchor;
        anchor.parentNode.insertBefore(card, refNode.nextSibling);
        lastAnchor = anchor;
        lastCard = card;
        mutated = true;
      }
    });
    return mutated;
  }

  function hydrateMessageElement(mesEl, force = false) {
    if (!mesEl || typeof mesEl.querySelector !== 'function') return false;
    const mesText = mesEl.classList?.contains('mes_text') ? mesEl : mesEl.querySelector('.mes_text');
    if (!mesText) return false;
    if (
      mesText.isContentEditable
      || mesText.getAttribute?.('contenteditable') === 'true'
      || mesText.closest?.('.mes')?.querySelector?.('.edit_textarea')
    ) {
      return false;
    }

    if (force) {
      Array.from(mesText.querySelectorAll('.xbw-inline-sms-card, .xbw-log-shell')).forEach(n => n.remove());
      Array.from(mesText.querySelectorAll('xbw_msg, xbw_log')).forEach(n => {
        delete n.dataset.xbwHydrated;
        n.classList.remove('xbw-inline-sms-slot', 'xbw-inline-sms-merged');
        n.hidden = false;
      });
      restoreDomPurifySlots(mesText);
    }

    hoistAndRemoveCallElements(mesText);
    unwrapEscapedMainlineTagsInTextNodes(mesText);

    const stat = getLiveStatData();
    let mutated = false;

    // 1. Hydrate <xbw_log> blocks into collapsible cards
    const logNodes = Array.from(mesText.querySelectorAll('xbw_log')).filter(n => n.dataset.xbwHydrated !== '1');
    logNodes.forEach(logEl => {
      const rawText = serializeInlineElementText(logEl);
      const logPlayer = safeText(logEl.getAttribute('player') || '').trim();
      const card = buildFoldableLogShellNode(`<xbw_log>\n${rawText}\n</xbw_log>`, logPlayer);
      logEl.dataset.xbwHydrated = '1';
      logEl.hidden = true;
      logEl.classList.add('xbw-inline-sms-slot');
      if (card && logEl.parentNode) {
        logEl.parentNode.insertBefore(card, logEl.nextSibling);
        mutated = true;
      }
    });

    // 2. Hydrate <xbw_msg> tags with adjacent same-counterpart merging (never hide text when inlineStoryCards is OFF)
    const msgNodes = Array.from(mesText.querySelectorAll('xbw_msg')).filter(n => n.dataset.xbwHydrated !== '1');
    if (msgNodes.length && apiSettings.inlineStoryCards !== false) {
      const parsedNodes = msgNodes.map(node => {
        const from = safeText(node.getAttribute('from') || node.getAttribute('sender') || '').trim();
        const to = safeText(node.getAttribute('to') || node.getAttribute('target') || '玩家').trim();
        const time = safeText(node.getAttribute('time') || '').trim();
        const text = serializeInlineElementText(node).trim();
        const target = resolveMainlineTarget(from, to, stat);
        const counterpartKey = target?.chatKey || (isPlayerAliasName(from, stat) ? to : from);
        return { node, from, to, time, text, counterpartKey };
      }).filter(entry => {
        entry.node.dataset.xbwHydrated = '1';
        entry.node.hidden = true;
        entry.node.classList.add('xbw-inline-sms-slot');
        return Boolean(entry.text);
      });

      const groups = [];
      parsedNodes.forEach(entry => {
        const prevGroup = groups[groups.length - 1];
        const prevEntry = prevGroup?.[prevGroup.length - 1];
        if (
          prevEntry
          && prevEntry.counterpartKey === entry.counterpartKey
          && areElementsAdjacentInMes(prevEntry.node, entry.node)
        ) {
          prevGroup.push(entry);
        } else {
          groups.push([entry]);
        }
      });

      groups.forEach(group => {
        for (let i = 1; i < group.length; i += 1) {
          group[i].node.classList.add('xbw-inline-sms-merged');
        }
        const card = buildInlineSmsCardNode(group, stat);
        const anchor = group[0].node;
        if (card && anchor.parentNode) {
          anchor.parentNode.insertBefore(card, anchor.nextSibling);
          mutated = true;
        }
      });
    } else if (apiSettings.inlineStoryCards !== false && mesText.querySelectorAll('xbw_msg').length === 0) {
      // 3. ST 1.19.1 DOMPurify backfill: recover stripped <xbw_msg> cards from ctx.chat[mesid].mes
      const mesContainer = mesText.closest?.('.mes') || (mesEl.classList?.contains('mes') ? mesEl : null);
      const mesIdAttr = mesContainer?.getAttribute?.('mesid');
      if (mesIdAttr !== null && mesIdAttr !== undefined && mesIdAttr !== '') {
        const floorIdx = Number(mesIdAttr);
        const chatEntry = Number.isInteger(floorIdx) && floorIdx >= 0 ? liveContext()?.chat?.[floorIdx] : null;
        if (chatEntry && !chatEntry.is_system) {
          const { msgs } = parseMainlinePhoneTags(chatEntry.mes || '');
          if (msgs.length) {
            const purifySig = stableMainHash(JSON.stringify(msgs.map(m => [m.from, m.to, m.time, m.text])));
            if (!(mesText.dataset.xbwPurifySig === purifySig && mesText.querySelector('.xbw-inline-sms-card'))) {
              Array.from(mesText.querySelectorAll('.xbw-inline-sms-card')).forEach(n => n.remove());
              restoreDomPurifySlots(mesText);
              if (hydratePurifiedMessagesInMes(mesText, msgs, stat)) {
                mesText.dataset.xbwPurifySig = purifySig;
                mutated = true;
              }
            }
          } else if (mesText.dataset.xbwPurifySig) {
            Array.from(mesText.querySelectorAll('.xbw-inline-sms-card')).forEach(n => n.remove());
            restoreDomPurifySlots(mesText);
          }
        }
      }
    }

    return mutated;
  }

  let isHydratingMainline = false;
  let activeMainlineObserver = null;

  function hydrateMainlineCards(force = false) {
    if (isHydratingMainline) return;
    isHydratingMainline = true;
    try {
      const list = Array.from(DOC.querySelectorAll('.mes .mes_text, .mes_text'));
      list.forEach(node => { hydrateMessageElement(node, force); });
    } catch {} finally {
      isHydratingMainline = false;
      try { activeMainlineObserver?.takeRecords?.(); } catch {}
    }
  }

  // =========================================================================
  // 12D. OPTIONAL DRAGGABLE FLOATING BALL & SIDE NOTIFICATION BUBBLE
  // =========================================================================
  let floatingNotifyState = null;
  let floatingNotifyTimer = null;

  function dismissFloatingBallNotify() {
    floatingNotifyState = null;
    if (floatingNotifyTimer) {
      try { HOST.clearTimeout(floatingNotifyTimer); } catch {}
      floatingNotifyTimer = null;
    }
    const existing = DOC.getElementById(FLOATING_BALL_ID)?.querySelector('.xbw-p-ball-notify');
    if (existing) existing.remove();
  }

  function showFloatingBallNotify({ title, body, chatKey } = {}) {
    if (uiState.open || phonePrefs.floatingBallEnabled === false) return;
    floatingNotifyState = {
      title: safeText(title || '以太终端'),
      body: safeText(body || '收到一条新消息'),
      chatKey: safeText(chatKey || ''),
    };
    updateFloatingBallUi();
    if (floatingNotifyTimer) {
      try { HOST.clearTimeout(floatingNotifyTimer); } catch {}
    }
    floatingNotifyTimer = HOST.setTimeout?.(() => {
      dismissFloatingBallNotify();
    }, 6000) || null;
  }

  function syncFloatingBallPosition(ballEl = null) {
    const ball = ballEl || DOC.getElementById(FLOATING_BALL_ID);
    if (!ball || phonePrefs.floatingBallEnabled === false) return null;
    const vp = getViewportMetrics();
    ball.classList.toggle('is-compact', vp.isCompact);
    const size = vp.isCompact ? 42 : 52;
    const minLeft = vp.left + 8;
    const maxLeft = Math.max(minLeft, vp.left + vp.w - size - 8);
    const minTop = vp.top + 8;
    const maxTop = Math.max(minTop, vp.top + vp.h - size - 8);
    const saved = vp.isCompact ? phonePrefs.ballPosMobile : (phonePrefs.ballPosDesktop || phonePrefs.ballPos);
    let left;
    let top;
    if (saved && Number.isFinite(Number(saved.left)) && Number.isFinite(Number(saved.top))) {
      left = clamp(saved.left, minLeft, maxLeft);
      top = clamp(saved.top, minTop, maxTop);
    } else if (vp.isCompact) {
      // Bottom-right safe corner: anchor in empty right pocket above #send_textarea when ST composer is visible so statusbar tabs & script buttons stay 100% unobstructed
      const taEl = DOC.getElementById('send_textarea');
      const taRect = taEl?.getBoundingClientRect?.();
      const hasComposerBelowChat = Boolean(taRect && taRect.height > 0 && taRect.top > vp.top + 220 && taRect.top <= vp.top + vp.h);
      if (hasComposerBelowChat) {
        left = clamp(vp.left + vp.w - size - 8, minLeft, maxLeft);
        top = clamp(Math.floor(taRect.top) - size - 3, minTop, maxTop);
      } else {
        const reserveBottom = vp.h >= 640 ? Math.round(clamp(vp.h * 0.19, 142, 164)) : 96;
        const safeMinTop = Math.min(maxTop, vp.top + (vp.h >= 640 ? 220 : 56));
        left = clamp(vp.left + vp.w - size - 12, minLeft, maxLeft);
        top = clamp(vp.top + vp.h - size - reserveBottom, safeMinTop, maxTop);
      }
    } else {
      left = clamp(vp.left + vp.w - size - 20, minLeft, maxLeft);
      top = clamp(vp.top + vp.h - size - 112, minTop, maxTop);
    }
    ball.style.left = `${Math.round(left)}px`;
    ball.style.top = `${Math.round(top)}px`;
    ball.style.right = 'auto';
    ball.style.bottom = 'auto';
    return { left: Math.round(left), top: Math.round(top), size, vp };
  }

  function ensureFloatingBall() {
    ensurePhoneStyle();
    let ball = DOC.getElementById(FLOATING_BALL_ID);
    if (phonePrefs.floatingBallEnabled === false) {
      if (ball) ball.hidden = true;
      return null;
    }
    const mountParent = DOC.body || DOC.documentElement;
    if (!ball && mountParent) {
      ball = DOC.createElement('div');
      ball.id = FLOATING_BALL_ID;
      ball.dataset.swipeIgnore = 'true';
      ball.title = '打开以太通讯终端（支持拖拽移动）';
      const core = el('div', 'xbw-p-ball-core');
      core.appendChild(svgEl('svg', { viewBox: '0 0 28 28', width: '24', height: '24' }, [
        svgEl('polygon', { points: '14,2 25,14 14,26 3,14', fill: 'currentColor', 'fill-opacity': '0.2', stroke: 'currentColor', 'stroke-width': '2' }),
        svgEl('polygon', { points: '14,7 20,14 14,21 8,14', fill: 'currentColor' }),
      ]));
      const badge = el('span', 'xbw-p-ball-badge', '');
      badge.hidden = true;
      ball.append(core, badge);

      let dragging = false;
      let moved = false;
      let startX = 0;
      let startY = 0;
      let origLeft = 0;
      let origTop = 0;
      let lastTouchTs = 0;

      const onDown = ev => {
        if (ev.target?.closest?.('.xbw-p-ball-notify')) return;
        if (ev.type === 'mousedown' && Date.now() - lastTouchTs < 650) return;
        if (ev.type === 'touchstart') lastTouchTs = Date.now();
        const p = ev.touches ? ev.touches[0] : ev;
        if (!p) return;
        const rect = ball.getBoundingClientRect ? ball.getBoundingClientRect() : { left: 20, top: 64 };
        ball.classList.add('is-active');
        dragging = true;
        moved = false;
        startX = p.clientX;
        startY = p.clientY;
        origLeft = Number.isFinite(parseFloat(ball.style.left)) ? parseFloat(ball.style.left) : rect.left;
        origTop = Number.isFinite(parseFloat(ball.style.top)) ? parseFloat(ball.style.top) : rect.top;
      };
      const onMove = ev => {
        if (!dragging) return;
        const p = ev.touches ? ev.touches[0] : ev;
        if (!p) return;
        const dx = p.clientX - startX;
        const dy = p.clientY - startY;
        if (Math.abs(dx) > 5 || Math.abs(dy) > 5) moved = true;
        if (!moved) return;
        if (ev.touches && ev.cancelable) {
          try { ev.preventDefault(); } catch {}
        }
        const vp = getViewportMetrics();
        const size = vp.isCompact ? 42 : 52;
        const minLeft = vp.left + 8;
        const maxLeft = Math.max(minLeft, vp.left + vp.w - size - 8);
        const minTop = vp.top + 8;
        const maxTop = Math.max(minTop, vp.top + vp.h - size - 8);
        const left = clamp(origLeft + dx, minLeft, maxLeft);
        const top = clamp(origTop + dy, minTop, maxTop);
        ball.style.left = `${Math.round(left)}px`;
        ball.style.top = `${Math.round(top)}px`;
        ball.style.right = 'auto';
        ball.style.bottom = 'auto';
      };
      const onUp = ev => {
        if (ev?.type === 'mouseup' && Date.now() - lastTouchTs < 650) return;
        if (ev?.type === 'touchend') lastTouchTs = Date.now();
        ball.classList.remove('is-active');
        if (!dragging) return;
        dragging = false;
        if (moved) {
          const left = parseFloat(ball.style.left);
          const top = parseFloat(ball.style.top);
          if (Number.isFinite(left) && Number.isFinite(top)) {
            const vp = getViewportMetrics();
            const size = vp.isCompact ? 42 : 52;
            const minLeft = vp.left + 8;
            const maxLeft = Math.max(minLeft, vp.left + vp.w - size - 8);
            const minTop = vp.top + 8;
            const maxTop = Math.max(minTop, vp.top + vp.h - size - 8);
            const edgeMargin = vp.isCompact ? 12 : 16;
            const snapLeft = (left - vp.left + size * 0.5) < (vp.w * 0.5)
              ? Math.min(maxLeft, vp.left + edgeMargin)
              : Math.max(minLeft, vp.left + vp.w - size - edgeMargin);
            const pos = { left: Math.round(snapLeft), top: Math.round(clamp(top, minTop, maxTop)) };
            savePhonePrefs(vp.isCompact
              ? { ...phonePrefs, ballPosMobile: pos }
              : { ...phonePrefs, ballPos: pos, ballPosDesktop: pos });
          }
          updateFloatingBallUi();
        } else {
          togglePhone();
        }
      };

      ball.addEventListener('mousedown', onDown);
      ball.addEventListener('touchstart', onDown, { passive: true });
      DOC.addEventListener('mousemove', onMove);
      DOC.addEventListener('touchmove', onMove, { passive: false });
      DOC.addEventListener('mouseup', onUp);
      DOC.addEventListener('touchend', onUp);
      DOC.addEventListener('touchcancel', onUp);
      disposers.push(() => {
        DOC.removeEventListener('mousemove', onMove);
        DOC.removeEventListener('touchmove', onMove);
        DOC.removeEventListener('mouseup', onUp);
        DOC.removeEventListener('touchend', onUp);
        DOC.removeEventListener('touchcancel', onUp);
      });

      mountParent.appendChild(ball);
    } else if (ball && mountParent && !ball.parentNode) {
      mountParent.appendChild(ball);
    }
    if (ball) {
      ball.hidden = false;
      syncFloatingBallPosition(ball);
    }
    return ball;
  }

  function updateFloatingBallUi() {
    emitUnreadCountIfChanged();
    const ball = ensureFloatingBall();
    if (!ball) return;
    ball.setAttribute('data-theme', phonePrefs.theme === 'light' ? 'light' : 'dark');
    ball.classList.toggle('is-busy', Boolean(uiState.busyLabel));
    const badge = ball.querySelector('.xbw-p-ball-badge');
    const unread = totalUnreadCount();
    ball.classList.toggle('has-unread', unread > 0);
    ball.classList.toggle('has-notify', Boolean(floatingNotifyState && !uiState.open));
    if (badge) {
      if (unread > 0) {
        badge.textContent = unread > 99 ? '99+' : String(unread);
        badge.hidden = false;
      } else {
        badge.hidden = true;
      }
    }

    const oldNotify = ball.querySelector('.xbw-p-ball-notify');
    if (oldNotify) oldNotify.remove();
    if (floatingNotifyState && !uiState.open) {
      const vp = getViewportMetrics();
      const leftPx = Number.isFinite(parseFloat(ball.style.left))
        ? parseFloat(ball.style.left)
        : (ball.getBoundingClientRect ? ball.getBoundingClientRect().left : vp.left + vp.w - 64);
      const onRightHalf = (leftPx - vp.left) > vp.w * 0.45;
      const notifyEl = el('div', `xbw-p-ball-notify ${onRightHalf ? 'side-l' : 'side-r'}`);
      const main = el('div', 'xbw-p-bn-main');
      main.appendChild(el('div', 'xbw-p-bn-title', floatingNotifyState.title));
      main.appendChild(el('div', 'xbw-p-bn-body', floatingNotifyState.body));
      const closeX = el('button', 'xbw-p-bn-close', '×');
      closeX.type = 'button';
      closeX.addEventListener('click', ev => {
        ev.stopPropagation();
        dismissFloatingBallNotify();
      });
      notifyEl.append(main, closeX);
      notifyEl.addEventListener('click', ev => {
        ev.stopPropagation();
        const ck = floatingNotifyState?.chatKey || '';
        dismissFloatingBallNotify();
        openPhoneToChat(ck);
      });
      ball.appendChild(notifyEl);
    }
  }

  // =========================================================================
  // 13. LIFECYCLE, NATIVE TAVERN HELPER BUTTON, COMMANDS & PUBLIC EXPORT
  // =========================================================================
  const disposers = [];
  let storyAutoTimer = null;
  let hydrateTimer = null;
  const delayedHydrateTimers = new Set();
  const bootTimers = [];

  function clearPostGenHydrateTimers() {
    for (const id of delayedHydrateTimers) {
      try { HOST.clearTimeout(id); } catch {}
    }
    delayedHydrateTimers.clear();
  }

  function clearDelayedHydrateTimers() {
    if (hydrateTimer) {
      try { HOST.clearTimeout(hydrateTimer); } catch {}
      hydrateTimer = null;
    }
    clearPostGenHydrateTimers();
  }

  function scheduleMainlineHydrate(delayMs = 60) {
    if (hydrateTimer) {
      try { HOST.clearTimeout(hydrateTimer); } catch {}
      hydrateTimer = null;
    }
    const run = () => {
      hydrateTimer = null;
      hydrateMainlineCards(false);
    };
    if (delayMs <= 0 || typeof HOST.setTimeout !== 'function') {
      run();
      return;
    }
    hydrateTimer = HOST.setTimeout(run, delayMs) || null;
  }

  function scheduleHydrationAndReconcile(force = false) {
    reconcileMainlineMessages();
    reconcileMainlineBounties();
    reconcileMainlineForumSeeds();
    hydrateMainlineCards(force);
    updateFloatingBallUi();
  }

  function schedulePostGenHydrateFallbacks() {
    clearPostGenHydrateTimers();
    if (typeof HOST.setTimeout !== 'function') return;
    [180, 700].forEach(ms => {
      let tid = null;
      tid = HOST.setTimeout(() => {
        if (tid !== null) delayedHydrateTimers.delete(tid);
        scheduleHydrationAndReconcile(false);
      }, ms);
      if (tid !== null && tid !== undefined) delayedHydrateTimers.add(tid);
    });
  }

  function installMainlineObserver() {
    const ObserverCtor = typeof MutationObserver === 'function' ? MutationObserver : HOST?.MutationObserver;
    if (typeof ObserverCtor !== 'function') return;
    const root = DOC.getElementById('chat') || DOC.body;
    if (!root) return;

    const isOwnUiTarget = node => {
      if (!node) return false;
      const elNode = node.nodeType === 1 ? node : (node.parentElement || node.parentNode);
      if (!elNode || elNode.nodeType !== 1) return false;
      if (
        elNode.id === OVERLAY_ID
        || elNode.id === FLOATING_BALL_ID
        || elNode.classList?.contains('xbw-inline-sms-card')
        || elNode.classList?.contains('xbw-log-shell')
        || elNode.classList?.contains('xbw-purify-slot')
        || elNode.classList?.contains('xbw-purify-span')
      ) {
        return true;
      }
      return Boolean(elNode.closest?.(`.xbw-inline-sms-card, .xbw-log-shell, .xbw-purify-slot, .xbw-purify-span, #${OVERLAY_ID}, #${FLOATING_BALL_ID}`));
    };

    const isOwnMutationNode = node => {
      if (!node) return true;
      if (node.nodeType === 3) {
        return !safeText(node.nodeValue).trim() || isOwnUiTarget(node);
      }
      if (node.nodeType === 1) {
        return isOwnUiTarget(node);
      }
      return true;
    };

    const getMesTextFromTarget = node => {
      const elNode = node?.nodeType === 1 ? node : (node?.parentElement || node?.parentNode);
      if (!elNode || elNode.nodeType !== 1) return null;
      return elNode.classList?.contains('mes_text') ? elNode : (elNode.closest?.('.mes_text') || null);
    };

    const obs = new ObserverCtor(mutations => {
      if (isHydratingMainline) return;
      let relevant = false;
      const dirtyMesTexts = new Set();

      for (const m of mutations || []) {
        if (!m || isOwnUiTarget(m.target)) continue;

        if (m.type === 'characterData') {
          const mt = getMesTextFromTarget(m.target);
          if (mt) {
            dirtyMesTexts.add(mt);
            relevant = true;
          }
          continue;
        }

        if (m.type === 'childList') {
          const added = Array.from(m.addedNodes || []);
          const removed = Array.from(m.removedNodes || []);

          // Skip our own inline-span text splitting (replaceChild(frag, tn) with .xbw-purify-span)
          if (
            added.some(n => n?.nodeType === 1 && n.classList?.contains('xbw-purify-span'))
            || removed.some(n => n?.nodeType === 1 && n.classList?.contains('xbw-purify-span'))
          ) {
            continue;
          }

          const mt = getMesTextFromTarget(m.target);
          if (mt) {
            const hasExternalChild = added.some(n => !isOwnMutationNode(n)) || removed.some(n => !isOwnMutationNode(n));
            if (hasExternalChild) {
              dirtyMesTexts.add(mt);
              relevant = true;
            }
            continue;
          }

          for (const node of added) {
            if (node && node.nodeType === 1 && !isOwnUiTarget(node) && (
              node.classList?.contains('mes')
              || node.classList?.contains('mes_text')
              || node.querySelector?.('.mes_text, xbw_msg, xbw_call, xbw_log')
            )) {
              relevant = true;
              break;
            }
          }
        }
      }

      if (!relevant) return;
      dirtyMesTexts.forEach(mt => {
        try { delete mt.dataset.xbwPurifySig; } catch {}
      });
      scheduleMainlineHydrate(60);
    });
    activeMainlineObserver = obs;
    obs.observe(root, { childList: true, subtree: true, characterData: true });
    disposers.push(() => {
      if (activeMainlineObserver === obs) activeMainlineObserver = null;
      obs.disconnect();
    });
  }

  function registerPhoneButton() {
    try {
      if (typeof appendInexistentScriptButtons === 'function') {
        appendInexistentScriptButtons([{ name: BUTTON_LABEL, visible: true }]);
      }
    } catch {}
    if (typeof eventOn === 'function' && typeof getButtonEvent === 'function') {
      try {
        const d = eventOn(getButtonEvent(BUTTON_LABEL), () => togglePhone());
        if (d?.stop) disposers.push(() => d.stop());
      } catch {}
    } else if (typeof eventOnButton === 'function') {
      try {
        const d = eventOnButton(BUTTON_LABEL, () => togglePhone());
        if (d?.stop) disposers.push(() => d.stop());
      } catch {}
    }
  }

  function registerPhoneSlashCommand() {
    try {
      const ctx = liveContext();
      if (ctx?.SlashCommandParser?.addCommandObject && ctx?.SlashCommand) {
        ctx.SlashCommandParser.addCommandObject(ctx.SlashCommand.fromProps({
          name: 'xbw-phone',
          aliases: ['xbw-gacha'],
          callback: (_args, value) => {
            const tab = /gacha|抽卡|同调/i.test(safeText(value)) ? 'gacha'
              : (/forum|论坛|见闻/i.test(safeText(value)) ? 'forum' : '');
            openPhone(tab);
            return '';
          },
          helpString: '打开或切换 XenobladeWorld 以太通讯终端（小手机 / 核心水晶抽卡）',
        }));
      }
    } catch {}
  }

  function isPhoneInputFocused() {
    try {
      const ae = DOC.activeElement;
      if (!ae || (ae.tagName !== 'TEXTAREA' && ae.tagName !== 'INPUT')) return false;
      return Boolean(ae.closest?.(`#${OVERLAY_ID}`));
    } catch {
      return false;
    }
  }

  function refreshPhoneIfSafe() {
    if (!uiState.open) return;
    if (isPhoneInputFocused()) {
      uiState.pendingRefresh = true;
      updateFloatingBallUi();
      return;
    }
    uiState.pendingRefresh = false;
    renderPhone();
  }

  function bindRuntimeEvents() {
    const events = globalThis.tavern_events ?? HOST.tavern_events ?? null;
    if (typeof eventOn === 'function' && events) {
      const bind = (evt, fn) => {
        if (!evt) return;
        try {
          const d = eventOn(evt, fn);
          if (d?.stop) disposers.push(() => d.stop());
        } catch {}
      };
      bind(events.CHAT_CHANGED, () => {
        clearDelayedHydrateTimers();
        setStoryGenerating(false, { silent: true });
        uninjectAllTrackedBountyPrompts();
        loadPhoneState();
        syncGlobalConfigFromHost({ mirrorIfNewer: true }).then(res => {
          if (res?.appliedRemote) {
            hydrateMainlineCards(true);
            updateFloatingBallUi();
            refreshPhoneIfSafe();
          }
        }).catch(() => {});
        syncInventoryFromMvu();
        uiState.openChatKey = '';
        uiState.creatingGroup = false;
        uiState.chatWallpaperOpenKey = '';
        uiState.selectedBountyId = '';
        uiState.creatingBounty = false;
        uiState.forumDrawerOpen = false;
        uiState.forumComposing = false;
        uiState.momentComposing = false;
        uiState.replyTarget = null;
        uiState.batchMode = false;
        uiState.batchSelectedIds.clear();
        uiState.gachaLatestResults = [];
        syncActiveBountyPrompts();
        scanGachaMilestones();
        scheduleHydrationAndReconcile(true);
        emitUnreadCountIfChanged();
        refreshPhoneIfSafe();
      });
      bind(events.MESSAGE_RECEIVED, () => {
        setStoryGenerating(false, { silent: true });
        settleInjectedPhoneSyncOnStoryReply();
        syncInventoryFromMvu();
        scanGachaMilestones();
        scheduleHydrationAndReconcile(false);
        schedulePostGenHydrateFallbacks();
        if (apiSettings.autoTriggerFromStory && Object.keys(phoneState?.contacts || {}).length > 0) {
          const ctx = liveContext();
          const floorCount = Array.isArray(ctx?.chat) ? ctx.chat.length : 0;
          if (floorCount > Number(phoneState.lastStoryFloorTriggered ?? -1)) {
            phoneState.lastStoryFloorTriggered = floorCount;
            savePhoneState();
            if (storyAutoTimer) HOST.clearTimeout(storyAutoTimer);
            storyAutoTimer = HOST.setTimeout(() => {
              storyAutoTimer = null;
              triggerIncomingStoryMessage({ manual: false });
            }, 1800);
          }
        }
        refreshPhoneIfSafe();
      });
      bind(events.GENERATION_ENDED, () => {
        setStoryGenerating(false, { silent: true });
        syncInventoryFromMvu();
        scanGachaMilestones();
        scheduleHydrationAndReconcile(false);
        schedulePostGenHydrateFallbacks();
        refreshPhoneIfSafe();
      });
      bind(events.GENERATION_STOPPED || 'generation_stopped', () => {
        setStoryGenerating(false, { silent: true });
        refreshPhoneIfSafe();
      });
      bind(events.MESSAGE_SWIPED, () => {
        scheduleHydrationAndReconcile(true);
        refreshPhoneIfSafe();
      });
      bind(events.MESSAGE_UPDATED, () => {
        scheduleHydrationAndReconcile(true);
        refreshPhoneIfSafe();
      });
      bind(events.MESSAGE_EDITED, () => {
        scheduleHydrationAndReconcile(true);
        refreshPhoneIfSafe();
      });
      bind(events.MESSAGE_DELETED, () => {
        reboundDeletedFloorSyncItems();
        scheduleHydrationAndReconcile(true);
        refreshPhoneIfSafe();
      });
      const onNextTurnSend = () => {
        commitInjectedPhoneSyncOnNextTurn();
        refreshPhoneIfSafe();
      };
      bind(events.MESSAGE_SENT || 'message_sent', onNextTurnSend);
      bind(events.USER_MESSAGE_RENDERED || 'user_message_rendered', onNextTurnSend);
      bind(events.GENERATION_STARTED || 'generation_started', (genType, opts, dryRun) => {
        if (dryRun) return;
        if (phoneInternalGenDepth > 0) return;
        if (opts && (opts.quiet_prompt || opts.quietPrompt)) return;
        const gt = safeText(genType).trim();
        if (/^quiet$/i.test(gt)) return;
        setStoryGenerating(true, { genType: gt, reason: '主线生成期间已锁定高风险状态操作' });
        if (!/^(?:swipe|regenerate|continue|impersonate)$/i.test(gt)) {
          commitInjectedPhoneSyncOnNextTurn();
        }
        refreshPhoneIfSafe();
      });
    }

    const onKeyDown = event => {
      if (event.key === 'Escape' && uiState.open) {
        try { event.preventDefault?.(); } catch {}
        handlePhoneEscape({ allowCloseAtHome: true });
      }
    };
    try {
      DOC.addEventListener('keydown', onKeyDown);
      disposers.push(() => DOC.removeEventListener('keydown', onKeyDown));
    } catch {}
    const onViewportChange = () => {
      if (uiState.open) syncOverlayViewport();
      updateFloatingBallUi();
    };
    try {
      if (typeof HOST?.addEventListener === 'function') {
        HOST.addEventListener('resize', onViewportChange);
        HOST.addEventListener('orientationchange', onViewportChange);
        disposers.push(() => {
          try {
            HOST.removeEventListener('resize', onViewportChange);
            HOST.removeEventListener('orientationchange', onViewportChange);
          } catch {}
        });
      }
      const vv = HOST?.visualViewport;
      if (vv && typeof vv.addEventListener === 'function') {
        vv.addEventListener('resize', onViewportChange);
        vv.addEventListener('scroll', onViewportChange);
        disposers.push(() => {
          try {
            vv.removeEventListener('resize', onViewportChange);
            vv.removeEventListener('scroll', onViewportChange);
          } catch {}
        });
      }
    } catch {}
    if (typeof window?.addEventListener === 'function') {
      window.addEventListener('pagehide', destroy);
      window.addEventListener('unload', destroy);
      disposers.push(() => {
        try {
          window.removeEventListener('pagehide', destroy);
          window.removeEventListener('unload', destroy);
        } catch {}
      });
    }
    const onFormChanged = event => {
      try {
        applyMultiFormSyncToPhoneState(event?.detail || {});
      } catch {}
    };
    const bindFormTarget = tgt => {
      if (!tgt || typeof tgt.addEventListener !== 'function') return;
      try {
        tgt.addEventListener('xbw:form-changed', onFormChanged);
        disposers.push(() => {
          try { tgt.removeEventListener('xbw:form-changed', onFormChanged); } catch {}
        });
      } catch {}
    };
    bindFormTarget(HOST);
    if (typeof window !== 'undefined' && window !== HOST) {
      bindFormTarget(window);
    }
  }

  function destroy() {
    if (toastTimer) { try { HOST.clearTimeout(toastTimer); } catch {} toastTimer = null; }
    if (storyAutoTimer) { try { HOST.clearTimeout(storyAutoTimer); } catch {} storyAutoTimer = null; }
    if (storyGenerationTimer) { try { HOST.clearTimeout(storyGenerationTimer); } catch {} storyGenerationTimer = null; }
    setStoryGenerating(false, { silent: true });
    uninjectAllTrackedBountyPrompts();
    clearDelayedHydrateTimers();
    if (floatingNotifyTimer) { try { HOST.clearTimeout(floatingNotifyTimer); } catch {} floatingNotifyTimer = null; }
    if (hostSyncTimer) { try { HOST.clearTimeout(hostSyncTimer); } catch {} hostSyncTimer = null; }
    while (bootTimers.length) {
      const id = bootTimers.pop();
      try { HOST.clearTimeout(id); } catch {}
    }
    while (disposers.length) {
      try { disposers.pop()?.(); } catch {}
    }
    try {
      Array.from(DOC.querySelectorAll('.xbw-inline-sms-card, .xbw-log-shell')).forEach(n => n.remove());
      Array.from(DOC.querySelectorAll('xbw_msg, xbw_log')).forEach(n => {
        delete n.dataset.xbwHydrated;
        n.classList.remove('xbw-inline-sms-slot', 'xbw-inline-sms-merged');
        n.hidden = false;
      });
      Array.from(DOC.querySelectorAll('.mes_text')).forEach(mt => restoreDomPurifySlots(mt));
    } catch {}
    uninstallPhoneToolCallUnwrapBridge();
    try { DOC.getElementById(OVERLAY_ID)?.remove(); } catch {}
    try { DOC.getElementById(FLOATING_BALL_ID)?.remove(); } catch {}
  }

  installPhoneToolCallUnwrapBridge();
  loadPhoneState();
  syncGlobalConfigFromHost({ mirrorIfNewer: true }).catch(() => {});
  syncInventoryFromMvu();
  registerPhoneButton();
  registerPhoneSlashCommand();
  bindRuntimeEvents();
  installMainlineObserver();
  syncActiveBountyPrompts();
  reconcileMainlineMessages();
  reconcileMainlineBounties();
  reconcileMainlineForumSeeds();
  hydrateMainlineCards(false);
  updateFloatingBallUi();
  emitUnreadCountIfChanged();
  [300, 1200].forEach(ms => {
    try {
      const id = HOST.setTimeout?.(() => {
        syncGlobalConfigFromHost({ mirrorIfNewer: true }).then(res => {
          if (res?.appliedRemote) {
            hydrateMainlineCards(true);
            refreshPhoneIfSafe();
          }
          updateFloatingBallUi();
        }).catch(() => {});
        updateFloatingBallUi();
        if (uiState.open) syncOverlayViewport();
      }, ms);
      if (id) bootTimers.push(id);
    } catch {}
  });

  HOST.__XBW_PHONE__ = {
    build: BUILD,
    openPhone,
    openPhoneToChat,
    openPhoneTransferTo,
    goHome,
    closePhone,
    togglePhone,
    destroy,
    getPhoneCurrencyUnit,
    getLiveCharacterWallet,
    getLiveCharacterBalance,
    getLiveOriginShards,
    normalizePhoneCurrency,
    PHONE_CURRENCIES,
    formatXbwTransferTag,
    parseXbwTransferTag,
    sendChatTransfer,
    settleChatTransfer,
    getState: () => JSON.parse(JSON.stringify(phoneState || createEmptyPhoneState())),
    getPrefs: () => ({ ...phonePrefs }),
    savePhonePrefs,
    PHONE_WALLPAPER_PRESETS,
    getDesktopWallpaper,
    saveDesktopWallpaper,
    resetDesktopWallpaper,
    getChatWallpaper,
    saveChatWallpaper,
    clearChatWallpaper,
    resolveWallpaperMedia,
    getApiSettings: () => ({
      ...apiSettings,
      customApiKey: apiSettings.customApiKey ? '[REDACTED]' : '',
      customProfiles: (apiSettings.customProfiles || []).map(p => ({
        ...p,
        apiKey: p.apiKey ? '[REDACTED]' : '',
      })),
    }),
    saveApiSettings,
    isGachaEnabled,
    setGachaEnabled,
    saveCustomApiProfile,
    applyCustomApiProfile,
    deleteCustomApiProfile,
    fetchCustomModelList,
    getPromptPresetStore: () => JSON.parse(JSON.stringify(promptPresetStore)),
    getActivePromptPreset: () => JSON.parse(JSON.stringify(getActivePromptPreset())),
    savePromptPresetStore,
    updateActivePromptPreset,
    createOrDuplicatePromptPreset,
    deletePromptPresetById,
    exportPromptPresetJson,
    importPromptPresetJson,
    normalizePhonePromptPreset,
    compilePresetMessages,
    stripThinkingAndMeta,
    extractOpenAiResponseText,
    sanitizePhoneGenerateRequestBody,
    rewritePhoneToolCallJsonPayload,
    getLastToolUnwrapDebug,
    formatShortContactSubtitle,
    looksLikeThirdPersonPlan,
    getAvailablePresets,
    readHostSillyTavernPreset,
    buildAvatarImageCandidates,
    syncGlobalConfigFromHost,
    pushGlobalConfigToHost,
    getHostSyncReport: () => ({ ...hostSyncReport }),
    getLastLlmDebug: () => (lastLlmDebug ? { ...lastLlmDebug } : null),
    inferWorkIdFromProfile,
    getAllWorldbookCharacters,
    getActiveWorldbookDigest,
    extractNarrativeFromStoryMessage,
    getRecentStoryTranscript,
    buildWorldAndStoryContext,
    canCharacterSendProactiveSms,
    triggerIncomingStoryMessage,
    getViewportMetrics,
    syncOverlayViewport,
    syncFloatingBallPosition,
    getRareBladePool: () => RARE_BLADE_POOL,
    GACHA_UI_ASSETS,
    GUEST_GACHA_ASSETS,
    DEFAULT_GUEST_REGISTRY,
    WORK_NATIVE_POOL_CONFIG,
    CREDIT_CRYSTAL_SHOP,
    STARLIGHT_SHOP_CATALOG,
    getBuiltinStickers: () => BUILTIN_STICKERS,
    getGuestRegistry,
    findGuestEntry,
    isSecondaryGuestFormId,
    canonicalizeRoleId,
    getMultiFormDescriptor,
    getOpeningGuestStatus,
    switchCharacterForm: switchCharacterFormInPhone,
    applyMultiFormSyncToPhoneState,
    getLiveCrystalStocks,
    computeDynamicLuck,
    computeBatchPullCost,
    exchangeCreditsForCrystal,
    computeBountyGachaBonus,
    getAvailableBagItemsForCultivation,
    equipCoreChipForCharacter,
    giftDessertForCharacter,
    getSummonedCompanions,
    getSummonedCompanionCount,
    setCompanionPresence,
    syncInventoryFromMvu,
    scanGachaMilestones,
    getUnclaimedMilestoneSummary,
    claimGachaMilestone,
    claimAllGachaMilestones,
    rollSingleResonance,
    rollResonanceBatch,
    computeBatchShardCost,
    releaseCommonBlade,
    releaseAllCommonBlades,
    redeemStarlightItem,
    adjustPlayerInventoryInMvu,
    deployPullToStoryAndStatusBar,
    addContact: addContactInternal,
    canCharacterUseForum,
    parseMessageSegments,
    isStickerOnlySegments,
    formatXbwPhotoTag,
    parseXbwPhotoTag,
    formatXbwLocationTag,
    parseXbwLocationTag,
    parseXbwGameTime,
    advanceXbwGameTime,
    formatShortGameTime,
    shouldShowTimeDivider,
    parseAiSmsItems,
    triggerPoke,
    recallLastUserTurn,
    batchDeleteThreadMessages,
    sendOrQueueUserMessages,
    flushQueuedMessages,
    formatXbwLog,
    parseXbwLog,
    parseMainlinePhoneTags,
    reconcileMainlineMessages,
    hydrateMessageElement,
    hydrateMainlineCards,
    updateFloatingBallUi,
    showFloatingBallNotify,
    dismissFloatingBallNotify,
    sanitizeAssetUrl,
    sanitizeApiBaseUrl,
    queueStorySyncItem,
    settleInjectedPhoneSyncOnStoryReply,
    commitInjectedPhoneSyncOnNextTurn,
    reboundDeletedFloorSyncItems,
    callPhoneLlm,
    requestPrivateReply,
    requestGroupReplies,
    generateForumPosts,
    requestForumPostComments,
    getUnreadCount,
    emitUnreadCountIfChanged,
    isFloatingCompareMode,
    setFloatingCompareMode,
    isStoryGenerating,
    setStoryGenerating,
    getGenerationLockState,
    hasActiveTextSelection,
    handlePhoneEscape,
    handlePhoneSwipeBackGesture,
    askTransferPurpose,
    getPhoneActiveContext,
    ensureBountiesForActiveWork,
    refreshBountyPool,
    createCustomBounty,
    acceptBounty,
    abandonBounty,
    completeBounty,
    buildBountyPromptId,
    buildBountyOutlinePrompt,
    injectBountyOutlinePrompt,
    uninjectBountyOutlinePrompt,
    syncActiveBountyPrompts,
    parseBountyDoneTags,
    reconcileMainlineBounties,
    parseForumSeedTags,
    reconcileMainlineForumSeeds,
    ensureMomentsForActiveWork,
    toggleMomentLike,
    publishPlayerMoment,
    addMomentComment,
    requestMomentComments,
    generateCompanionMoments,
    BOUNTY_WORK_CONFIG,
    MOMENT_STARTER_BY_WORK,
  };
})().catch(error => {
  console.error('[Xenoblade world] Aether Phone bootstrap failed', error);
});
