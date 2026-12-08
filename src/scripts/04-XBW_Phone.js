(async () => {
  'use strict';

  const BUILD = '0.14.0';
  const FLOATING_BALL_ID = 'xbw-phone-ball';
  const HOST = (() => {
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
  const CHAT_FALLBACK_STORAGE_PREFIX = 'xenoblade-world:phone-chat:v1:';
  const BUTTON_LABEL = '以太终端';

  const safeText = value => String(value ?? '');
  const clamp = (num, min, max) => Math.max(min, Math.min(max, Number.isFinite(Number(num)) ? Number(num) : min));

  // =========================================================================
  // 1. AUTHENTIC XENOBLADE CHRONICLES 2 CORE CRYSTAL RESONANCE CATALOG
  // =========================================================================
  const CRYSTAL_TYPES = Object.freeze({
    common: Object.freeze({
      id: 'common',
      itemName: '普通核心水晶',
      label: '普通核心水晶',
      shortLabel: '普通',
      multiplier: 1.0,
      pityPoints: 5,
      baseRareChance: 0.06,
      color: '#60a5fa',
      desc: '云海打捞与魔物最常掉落的蓝灰水晶，保底 +5 点。',
    }),
    rare: Object.freeze({
      id: 'rare',
      itemName: '稀有核心水晶',
      label: '稀有核心水晶',
      shortLabel: '稀有',
      multiplier: 1.5,
      pityPoints: 25,
      baseRareChance: 0.18,
      color: '#38bdf8',
      desc: '色泽澄澈的高纯度核心水晶，保底 +25 点。',
    }),
    legendary: Object.freeze({
      id: 'legendary',
      itemName: '史诗核心水晶',
      label: '史诗核心水晶',
      shortLabel: '史诗',
      multiplier: 3.0,
      pityPoints: 50,
      baseRareChance: 0.36,
      color: '#fbbf24',
      desc: '强敌与珍稀种掉落的辉金核心水晶，稀有出率最高，保底 +50 点。',
    }),
  });

  const IDEA_BOOSTERS = Object.freeze({
    bravery: Object.freeze({
      id: 'bravery',
      itemName: '勇气增幅器',
      label: '勇气',
      elements: ['火', '水'],
      color: '#f97316',
      desc: '倾向火 / 水属性异刃',
    }),
    truth: Object.freeze({
      id: 'truth',
      itemName: '诚实增幅器',
      label: '诚实',
      elements: ['风', '雷'],
      color: '#22c55e',
      desc: '倾向风 / 雷属性异刃',
    }),
    compassion: Object.freeze({
      id: 'compassion',
      itemName: '慈悲增幅器',
      label: '慈悲',
      elements: ['地', '冰'],
      color: '#38bdf8',
      desc: '倾向地 / 冰属性异刃',
    }),
    justice: Object.freeze({
      id: 'justice',
      itemName: '正义增幅器',
      label: '正义',
      elements: ['光', '暗'],
      color: '#a855f7',
      desc: '倾向光 / 暗属性异刃（狙击 KOS-MOS / T-elos 推荐）',
    }),
  });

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
      forumHandle: '', forumActive: false, safetyTier: 'minor',
    }),
  ]);

  const RARE_BLADE_BY_ID = Object.freeze(Object.fromEntries(RARE_BLADE_POOL.map(b => [b.id, b])));

  const COMMON_BLADE_PREFIXES = ['苍风', '赤岩', '碧流', '紫雷', '白霜', '曜光', '幽影', '银刃', '青穹', '赤岚'];
  const COMMON_BLADE_SUFFIXES = ['卫士', '斥候', '术师', '猎手', '轻骑', '守望', '行者', '游侠'];
  const COMMON_WEAPONS = ['巨斧', '巨枪', '以太加农炮', '格斗爪', '盾锤', '异刃刀', '比特球', '双环'];
  const COMMON_ELEMENTS = ['火', '水', '风', '雷', '地', '冰', '光', '暗'];

  // =========================================================================
  // 2. BUILT-IN 24 XENOBLADE VECTOR STICKERS (Rendered via safe SVG DOM — ZERO innerHTML!)
  // =========================================================================
  const BUILTIN_STICKERS = Object.freeze([
    { tag: '开心', cat: '情绪', bg: '#064e3b', fg: '#34d399', face: 'happy', sub: '心情大好' },
    { tag: '傲娇', cat: '情绪', bg: '#4c1d95', fg: '#f472b6', face: 'tsun', sub: '哼、才不是' },
    { tag: '脸红', cat: '情绪', bg: '#701a3c', fg: '#fda4af', face: 'blush', sub: '别看这边' },
    { tag: '震惊', cat: '情绪', bg: '#1e3a5f', fg: '#38bdf8', face: 'shock', sub: '什么情况?!' },
    { tag: '无语', cat: '情绪', bg: '#1f2937', fg: '#94a3b8', face: 'deadpan', sub: '……行吧' },
    { tag: '生气', cat: '情绪', bg: '#7f1d1d', fg: '#fb7185', face: 'angry', sub: '气鼓鼓' },
    { tag: '哭哭', cat: '情绪', bg: '#1e3a8a', fg: '#93c5fd', face: 'cry', sub: '委屈巴巴' },
    { tag: '点赞', cat: '情绪', bg: '#14532d', fg: '#4ade80', face: 'thumb', sub: '干得漂亮' },
    { tag: '贴贴', cat: '情绪', bg: '#831843', fg: '#f9a8d4', face: 'hug', sub: '蹭蹭贴贴' },
    { tag: '吃饭', cat: '情绪', bg: '#7c2d12', fg: '#fdba74', face: 'eat', sub: '开饭啦' },
    { tag: '困了', cat: '情绪', bg: '#1e1b4b', fg: '#a5b4fc', face: 'sleep', sub: '先睡一步' },
    { tag: '警觉', cat: '情绪', bg: '#713f12', fg: '#fde047', face: 'alert', sub: '有情况!' },
    { tag: '偷笑', cat: '情绪', bg: '#3b0764', fg: '#d8b4fe', face: 'smug', sub: '计划通' },
    { tag: '加油', cat: '情绪', bg: '#0f766e', fg: '#5eead4', face: 'cheer', sub: '冲呀!' },
    { tag: '疑问', cat: '情绪', bg: '#164e63', fg: '#67e8f9', face: 'ask', sub: '啥意思?' },
    { tag: '溜了', cat: '情绪', bg: '#334155', fg: '#cbd5e1', face: 'run', sub: '先撤为敬' },
    { tag: '莫纳德预警', cat: '异度梗', bg: '#1d4ed8', fg: '#93c5fd', face: 'monado', sub: '未来视发动!' },
    { tag: '核心闪光', cat: '异度梗', bg: '#065f46', fg: '#6ee7b7', face: 'core', sub: '以太满载' },
    { tag: '诺彭欢呼', cat: '异度梗', bg: '#78350f', fg: '#fcd34d', face: 'nopon', sub: '莫~大成功!' },
    { tag: '焰的料理', cat: '异度梗', bg: '#9a3412', fg: '#fb923c', face: 'cook', sub: '趁热吃哦' },
    { tag: '猫耳炸毛', cat: '异度梗', bg: '#854d0e', fg: '#fde047', face: 'cat', sub: '别碰耳朵!' },
    { tag: '抽卡出金', cat: '异度梗', bg: '#713f12', fg: '#fbbf24', face: 'gold', sub: '稀有同调!!' },
    { tag: '海风摸鱼', cat: '异度梗', bg: '#0c4a6e', fg: '#38bdf8', face: 'chill', sub: '云海吹风' },
    { tag: '全员集结', cat: '异度梗', bg: '#312e81', fg: '#c4b5fd', face: 'party', sub: '连锁攻击!' },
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

  // =========================================================================
  // 4. SCOPED TERMINAL CSS (Dark Obsidian + Feixun Crisp Light + Media Cards)
  // =========================================================================
  const PHONE_CSS = `
#${OVERLAY_ID}{position:fixed;inset:0;z-index:2147482900;display:flex;align-items:center;justify-content:flex-end;padding:18px 20px;background:rgba(4,7,14,.56);font-family:system-ui,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;color:#e6eef8;box-sizing:border-box;--xp-bg:#1e2026;--xp-shell-bg:linear-gradient(180deg,#0f1624 0%,#0b101b 100%);--xp-head-bg:linear-gradient(90deg,rgba(16,185,129,.14),rgba(56,189,248,.1));--xp-head-solid:#16181d;--xp-card-bg:rgba(17,24,39,.78);--xp-card-border:rgba(148,163,184,.18);--xp-text:#f1f5f9;--xp-sub:#94a3b8;--xp-input-bg:#0a0f1c;--xp-input-border:rgba(148,163,184,.28);--xp-btn-bg:rgba(15,23,42,.82);--xp-btn-text:#e2e8f0;--xp-bubble-in:#2d3748;--xp-bubble-in-bd:rgba(74,85,104,.55);--xp-bubble-in-tx:#e2e8f0;--xp-bubble-out:#2c5282;--xp-bubble-out-bd:#2a4365;--xp-bubble-out-tx:#ebf8ff;--xp-divider-bg:rgba(128,138,152,.18);--xp-quote-tx:rgba(255,255,255,.55);--xp-quote-ln:rgba(255,255,255,.28);--xp-nav-bg:rgba(9,14,24,.96);--xp-composer-bg:rgba(11,16,28,.96)}
#${OVERLAY_ID}[data-theme="light"]{--xp-bg:#f5f6fa;--xp-shell-bg:#f5f6fa;--xp-head-bg:#ffffff;--xp-head-solid:#ffffff;--xp-card-bg:#ffffff;--xp-card-border:rgba(200,206,218,.8);--xp-text:#2d3748;--xp-sub:#64748b;--xp-input-bg:#f7f8fb;--xp-input-border:rgba(186,196,212,.85);--xp-btn-bg:#ffffff;--xp-btn-text:#2d3748;--xp-bubble-in:#ffffff;--xp-bubble-in-bd:rgba(220,224,232,.95);--xp-bubble-in-tx:#2d3748;--xp-bubble-out:#e6f2ff;--xp-bubble-out-bd:#bae3ff;--xp-bubble-out-tx:#2b6cb0;--xp-divider-bg:rgba(100,116,139,.13);--xp-quote-tx:rgba(30,41,59,.55);--xp-quote-ln:rgba(49,130,206,.45);--xp-nav-bg:#ffffff;--xp-composer-bg:#ffffff;color:#2d3748}
#${OVERLAY_ID}[hidden]{display:none!important}
#${OVERLAY_ID} *, #${OVERLAY_ID} *::before, #${OVERLAY_ID} *::after{box-sizing:border-box}
#${OVERLAY_ID} .xbw-p-shell{width:min(440px,96vw);height:min(820px,90vh);max-height:92dvh;display:flex;flex-direction:column;background:var(--xp-shell-bg);border:1px solid rgba(52,211,153,.32);border-radius:26px;box-shadow:0 24px 64px rgba(0,0,0,.68),0 0 0 1px rgba(255,255,255,.06) inset;overflow:hidden;position:relative;color:var(--xp-text)}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-shell{border-color:rgba(186,196,212,.9);box-shadow:0 18px 48px rgba(15,23,42,.22)}
#${OVERLAY_ID} .xbw-p-shell.is-poke-shake{animation:xbwPokeShake .4s ease-in-out}
@keyframes xbwPokeShake{0%,100%{transform:translateX(0)}15%,45%,75%{transform:translateX(-5px)}30%,60%,90%{transform:translateX(5px)}}
#${OVERLAY_ID} .xbw-p-statusbar{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px 8px;background:var(--xp-head-bg);border-bottom:1px solid var(--xp-card-border)}
#${OVERLAY_ID} .xbw-p-sb-left{display:flex;align-items:center;gap:8px;min-width:0}
#${OVERLAY_ID} .xbw-p-core-dot{width:10px;height:10px;border-radius:3px;transform:rotate(45deg);background:linear-gradient(135deg,#34d399,#38bdf8);box-shadow:0 0 10px rgba(52,211,153,.8);flex:none}
#${OVERLAY_ID} .xbw-p-title-wrap{min-width:0}
#${OVERLAY_ID} .xbw-p-title{font-size:13px;font-weight:700;color:var(--xp-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${OVERLAY_ID} .xbw-p-sub{font-size:11px;color:var(--xp-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${OVERLAY_ID} .xbw-p-sb-actions{display:flex;align-items:center;gap:5px;flex:none}
#${OVERLAY_ID} .xbw-p-icon-btn{min-width:32px;min-height:32px;padding:0 9px;border-radius:10px;border:1px solid var(--xp-input-border);background:var(--xp-btn-bg);color:var(--xp-btn-text);font-size:12px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px;line-height:1}
#${OVERLAY_ID} .xbw-p-icon-btn:hover{border-color:rgba(52,211,153,.55);background:rgba(16,185,129,.16)}
#${OVERLAY_ID} .xbw-p-icon-btn.is-accent{border-color:rgba(52,211,153,.5);background:rgba(16,185,129,.2);color:#a7f3d0}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-icon-btn.is-accent{background:#3182ce;border-color:#2b6cb0;color:#ffffff}
#${OVERLAY_ID} .xbw-p-icon-btn.is-gold{border-color:rgba(251,191,36,.5);background:rgba(245,158,11,.18);color:#fde68a}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-icon-btn.is-gold{color:#92400e;background:rgba(245,158,11,.18)}
#${OVERLAY_ID} .xbw-p-icon-btn.is-danger{border-color:rgba(248,113,113,.45);background:rgba(220,38,38,.18);color:#fecaca}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-icon-btn.is-danger{color:#b91c1c;background:rgba(239,68,68,.12)}
#${OVERLAY_ID} .xbw-p-icon-btn:disabled{opacity:.48;cursor:not-allowed}
#${OVERLAY_ID} .xbw-p-body{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden;position:relative}
#${OVERLAY_ID} .xbw-p-scroll{flex:1;min-height:0;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:10px;scrollbar-width:thin;scrollbar-color:rgba(148,163,184,.35) transparent}
#${OVERLAY_ID} .xbw-p-nav{flex:none;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;padding:7px 8px calc(8px + env(safe-area-inset-bottom,0px));background:var(--xp-nav-bg);border-top:1px solid var(--xp-card-border)}
#${OVERLAY_ID} .xbw-p-tab{position:relative;min-height:46px;border:1px solid transparent;border-radius:12px;background:transparent;color:var(--xp-sub);font-size:11px;font-weight:600;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:4px 2px}
#${OVERLAY_ID} .xbw-p-tab:hover{color:var(--xp-text);background:rgba(128,138,152,.08)}
#${OVERLAY_ID} .xbw-p-tab.is-active{color:#6ee7b7;background:rgba(16,185,129,.14);border-color:rgba(52,211,153,.36)}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-tab.is-active{color:#2b6cb0;background:#e6f2ff;border-color:#90cdf4}
#${OVERLAY_ID} .xbw-p-tab-ico{font-size:15px;line-height:1}
#${OVERLAY_ID} .xbw-p-badge{position:absolute;top:4px;right:8px;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:#ef4444;color:#fff;font-size:10px;font-weight:700;display:inline-flex;align-items:center;justify-content:center}
#${OVERLAY_ID} .xbw-p-card{background:var(--xp-card-bg);border:1px solid var(--xp-card-border);border-radius:14px;padding:11px 12px;display:flex;flex-direction:column;gap:8px}
#${OVERLAY_ID} .xbw-p-card.is-highlight{border-color:rgba(52,211,153,.42);background:linear-gradient(135deg,rgba(16,185,129,.12),var(--xp-card-bg))}
#${OVERLAY_ID} .xbw-p-card.is-gold{border-color:rgba(251,191,36,.46);background:linear-gradient(135deg,rgba(245,158,11,.13),var(--xp-card-bg))}
#${OVERLAY_ID} .xbw-p-row{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
#${OVERLAY_ID} .xbw-p-row-wrap{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
#${OVERLAY_ID} .xbw-p-sec-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;font-weight:700;color:var(--xp-text);padding:2px 2px 0}
#${OVERLAY_ID} .xbw-p-muted{font-size:12px;color:var(--xp-sub);line-height:1.45}
#${OVERLAY_ID} .xbw-p-pill{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;border:1px solid var(--xp-input-border);background:var(--xp-btn-bg);color:var(--xp-btn-text);white-space:nowrap}
#${OVERLAY_ID} .xbw-p-pill.is-ok{border-color:rgba(52,211,153,.45);background:rgba(16,185,129,.16);color:#6ee7b7}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-pill.is-ok{color:#047857}
#${OVERLAY_ID} .xbw-p-pill.is-warn{border-color:rgba(251,191,36,.45);background:rgba(245,158,11,.16);color:#fde68a}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-pill.is-warn{color:#b45309}
#${OVERLAY_ID} .xbw-p-pill.is-err{border-color:rgba(248,113,113,.45);background:rgba(220,38,38,.16);color:#fecaca}
#${OVERLAY_ID}[data-theme="light"] .xbw-p-pill.is-err{color:#b91c1c}
#${OVERLAY_ID} input[type="text"],#${OVERLAY_ID} input[type="password"],#${OVERLAY_ID} input[type="number"],#${OVERLAY_ID} select,#${OVERLAY_ID} textarea{width:100%;min-height:36px;padding:7px 10px;border-radius:10px;border:1px solid var(--xp-input-border);background:var(--xp-input-bg);color:var(--xp-text);font-size:13px;font-family:inherit;outline:none;margin:0}
#${OVERLAY_ID} input:focus,#${OVERLAY_ID} select:focus,#${OVERLAY_ID} textarea:focus{border-color:#34d399;box-shadow:0 0 0 2px rgba(52,211,153,.2)}
#${OVERLAY_ID} textarea{min-height:66px;resize:vertical;line-height:1.45}
#${OVERLAY_ID} .xbw-p-avatar,.xbw-inline-sms-card .xbw-p-avatar,.xbw-log-shell .xbw-p-avatar{width:40px;height:40px;border-radius:12px;overflow:hidden;flex:none;background:#1e293b;border:1px solid rgba(255,255,255,.14);display:flex;align-items:center;justify-content:center}
#${OVERLAY_ID} .xbw-p-avatar.is-sm,.xbw-inline-sms-card .xbw-p-avatar.is-sm,.xbw-log-shell .xbw-p-avatar.is-sm{width:32px;height:32px;border-radius:50%;cursor:pointer}
#${OVERLAY_ID} .xbw-p-avatar.is-lg{width:54px;height:54px;border-radius:15px}
#${OVERLAY_ID} .xbw-p-avatar img,.xbw-inline-sms-card .xbw-p-avatar img,.xbw-log-shell .xbw-p-avatar img{width:100%;height:100%;object-fit:cover;display:block}
#${OVERLAY_ID} .xbw-p-avatar svg,.xbw-inline-sms-card .xbw-p-avatar svg,.xbw-log-shell .xbw-p-avatar svg{width:100%;height:100%;display:block}
#${OVERLAY_ID} .xbw-p-list-item{width:100%;text-align:left;border:1px solid var(--xp-card-border);background:var(--xp-card-bg);border-radius:14px;padding:10px 11px;display:flex;align-items:center;gap:10px;cursor:pointer;color:inherit}
#${OVERLAY_ID} .xbw-p-list-item:hover{border-color:rgba(52,211,153,.42);background:rgba(52,211,153,.08)}
#${OVERLAY_ID} .xbw-p-item-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
#${OVERLAY_ID} .xbw-p-item-name{font-size:13px;font-weight:700;color:var(--xp-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${OVERLAY_ID} .xbw-p-item-preview{font-size:12px;color:var(--xp-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${OVERLAY_ID} .xbw-p-chat-head{flex:none;display:flex;align-items:center;gap:7px;padding:8px 10px;background:var(--xp-head-solid);border-bottom:1px solid var(--xp-card-border)}
#${OVERLAY_ID} .xbw-p-chat-msgs{flex:1;min-height:0;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:11px;background:var(--xp-bg)}
#${OVERLAY_ID} .xbw-p-time-divider,.xbw-log-shell .xbw-p-time-divider{display:flex;justify-content:center;margin:2px 0;user-select:none}
#${OVERLAY_ID} .xbw-p-time-pill,.xbw-log-shell .xbw-p-time-pill{font-size:11px;color:var(--xp-sub);background:var(--xp-divider-bg);padding:2px 10px;border-radius:999px;cursor:pointer;border:none;font-family:inherit;line-height:1.4}
#${OVERLAY_ID} .xbw-p-time-pill:hover,.xbw-log-shell .xbw-p-time-pill:hover{background:rgba(74,158,255,.18);color:var(--xp-text)}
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
#${OVERLAY_ID} .xbw-p-msg:hover .xbw-p-msg-actions{opacity:1}
#${OVERLAY_ID} .xbw-p-msg-act{border:none;background:transparent;color:var(--xp-sub);font-size:10.5px;padding:1px 4px;border-radius:5px;cursor:pointer;font-family:inherit}
#${OVERLAY_ID} .xbw-p-msg-act:hover{color:#4a9eff;background:rgba(74,158,255,.14)}
#${OVERLAY_ID} .xbw-p-msg-act.is-del:hover{color:#f87171;background:rgba(239,68,68,.14)}
#${OVERLAY_ID} .xbw-p-bubble{padding:9px 12px;border-radius:14px;background:var(--xp-bubble-in);border:1px solid var(--xp-bubble-in-bd);color:var(--xp-bubble-in-tx);font-size:13px;line-height:1.5;word-break:break-word;white-space:pre-wrap;display:flex;flex-wrap:wrap;align-items:center;gap:4px}
#${OVERLAY_ID} .xbw-p-msg.is-user .xbw-p-bubble{background:var(--xp-bubble-out);border-color:var(--xp-bubble-out-bd);color:var(--xp-bubble-out-tx);border-top-right-radius:3px}
#${OVERLAY_ID} .xbw-p-msg:not(.is-user) .xbw-p-bubble{border-top-left-radius:3px}
#${OVERLAY_ID} .xbw-p-bubble.is-emoji-only,.xbw-inline-sms-bubble.is-emoji-only,.xbw-log-bubble.is-emoji-only{background:transparent!important;border:none!important;box-shadow:none!important;padding:2px 0!important;display:flex;flex-wrap:wrap;gap:6px}
#${OVERLAY_ID} .xbw-p-bubble.is-media-card,.xbw-inline-sms-bubble.is-media-card,.xbw-log-bubble.is-media-card{background:transparent!important;border:none!important;box-shadow:none!important;padding:0!important;white-space:normal}
#${OVERLAY_ID} .xbw-p-quote,.xbw-log-shell .xbw-p-quote{margin-top:2px;max-width:100%;font-size:11px;line-height:1.4;color:var(--xp-quote-tx);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;background:transparent;border:none;font-family:inherit}
#${OVERLAY_ID} .xbw-p-msg.is-user .xbw-p-quote,.xbw-log-row.is-user .xbw-p-quote{padding:1px 8px 1px 2px;border-right:2px solid var(--xp-quote-ln);text-align:right}
#${OVERLAY_ID} .xbw-p-msg:not(.is-user) .xbw-p-quote,.xbw-log-row:not(.is-user) .xbw-p-quote{padding:1px 2px 1px 8px;border-left:2px solid var(--xp-quote-ln);text-align:left}
#${OVERLAY_ID} .xbw-p-quote:hover{color:var(--xp-text)}
#${OVERLAY_ID} .xbw-p-sticker-card{width:116px;padding:6px;border-radius:14px;border:1px solid rgba(148,163,184,.24);background:rgba(15,23,42,.92);display:flex;flex-direction:column;align-items:center;gap:4px}
#${OVERLAY_ID} .xbw-p-sticker-card.is-large,.xbw-inline-sms-card .xbw-p-sticker-card.is-large,.xbw-log-shell .xbw-p-sticker-card.is-large{width:auto;padding:0;border:none;background:transparent}
#${OVERLAY_ID} .xbw-p-sticker-card.is-large svg,#${OVERLAY_ID} .xbw-p-sticker-card.is-large img,.xbw-inline-sms-card .xbw-p-sticker-card.is-large svg,.xbw-inline-sms-card .xbw-p-sticker-card.is-large img,.xbw-log-shell .xbw-p-sticker-card.is-large svg,.xbw-log-shell .xbw-p-sticker-card.is-large img{width:104px;height:104px;border-radius:12px;object-fit:contain;display:block}
#${OVERLAY_ID} .xbw-p-sticker-card svg,#${OVERLAY_ID} .xbw-p-sticker-card img{width:92px;height:92px;border-radius:10px;object-fit:cover;display:block}
#${OVERLAY_ID} .xbw-p-sticker-inline{display:inline-flex;align-items:center;gap:3px;vertical-align:middle}
#${OVERLAY_ID} .xbw-p-sticker-inline svg,#${OVERLAY_ID} .xbw-p-sticker-inline img{width:28px;height:28px;border-radius:6px;object-fit:contain;display:block}
#${OVERLAY_ID} .xbw-p-sticker-label{font-size:11px;color:var(--xp-sub);font-weight:600;text-align:center}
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
#${OVERLAY_ID} .xbw-p-plus-drawer{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:8px 6px;border-radius:12px;background:var(--xp-card-bg);border:1px solid var(--xp-card-border)}
#${OVERLAY_ID} .xbw-p-plus-tile{display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 4px;border:none;border-radius:10px;background:transparent;color:var(--xp-text);cursor:pointer;font-size:11px;font-family:inherit}
#${OVERLAY_ID} .xbw-p-plus-tile:hover{background:rgba(74,158,255,.12);color:#4a9eff}
#${OVERLAY_ID} .xbw-p-plus-ico{width:38px;height:38px;border-radius:12px;background:var(--xp-input-bg);border:1px solid var(--xp-input-border);display:flex;align-items:center;justify-content:center;font-size:17px}
#${OVERLAY_ID} .xbw-p-mini-sheet{padding:9px;border-radius:12px;background:var(--xp-card-bg);border:1px solid var(--xp-card-border);display:flex;flex-direction:column;gap:7px}
#${OVERLAY_ID} .xbw-p-send-btn{position:relative}
#${OVERLAY_ID} .xbw-p-send-badge{position:absolute;top:-5px;right:-5px;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:#4a9eff;color:#fff;font-size:10px;font-weight:700;display:inline-flex;align-items:center;justify-content:center}
#${OVERLAY_ID} .xbw-p-sticker-tray{max-height:178px;overflow-y:auto;padding:8px;border-radius:12px;background:var(--xp-input-bg);border:1px solid var(--xp-card-border);display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
#${OVERLAY_ID} .xbw-p-sticker-pick{border:1px solid var(--xp-card-border);background:var(--xp-card-bg);border-radius:10px;padding:4px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:3px;color:var(--xp-sub);font-size:10px}
#${OVERLAY_ID} .xbw-p-sticker-pick:hover{border-color:#34d399;background:rgba(16,185,129,.16)}
#${OVERLAY_ID} .xbw-p-sticker-pick svg,#${OVERLAY_ID} .xbw-p-sticker-pick img{width:46px;height:46px;border-radius:7px;object-fit:cover;display:block}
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
#${FLOATING_BALL_ID}{position:fixed;z-index:2147482800;width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;user-select:none;touch-action:none;background:rgba(15,23,42,.9);border:1.5px solid rgba(52,211,153,.55);box-shadow:0 6px 20px rgba(0,0,0,.38);color:#6ee7b7;transition:transform .16s ease,box-shadow .2s ease}
#${FLOATING_BALL_ID}[hidden]{display:none!important}
#${FLOATING_BALL_ID}[data-theme="light"]{background:rgba(255,255,255,.94);border-color:rgba(74,158,255,.6);color:#2b6cb0;box-shadow:0 6px 20px rgba(15,23,42,.18)}
#${FLOATING_BALL_ID}:hover{transform:scale(1.06);box-shadow:0 8px 24px rgba(52,211,153,.35)}
#${FLOATING_BALL_ID}.is-busy .xbw-p-ball-core{animation:xbwBallPulse 1.1s ease-in-out infinite}
@keyframes xbwBallPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.45;transform:scale(.9)}}
#${FLOATING_BALL_ID} .xbw-p-ball-core{width:28px;height:28px;display:flex;align-items:center;justify-content:center;pointer-events:none}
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
.xbw-inline-sms-jump:hover{background:rgba(74,158,255,.22);border-color:rgba(74,158,255,.68)}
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
.xbw-log-act-btn:hover{color:#4a9eff;border-color:#4a9eff}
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

@media (max-width:640px){
  #${OVERLAY_ID}{padding:0;background:rgba(4,7,14,.84)}
  #${OVERLAY_ID} .xbw-p-shell{width:100vw;height:100dvh;max-height:100dvh;border-radius:0;border:none;box-shadow:none}
}
@media (prefers-reduced-motion:reduce){
  #${OVERLAY_ID} .xbw-p-crystal-orb.is-pulsing,#${OVERLAY_ID} .xbw-p-shell.is-poke-shake,#${OVERLAY_ID} .xbw-p-msg.is-jump-highlight,#${FLOATING_BALL_ID}.is-busy .xbw-p-ball-core{animation:none!important}
}
`;

  // =========================================================================
  // 5. SECURITY, PREFS, GAME TIME (YYYY-MM-DD HH:mm), FNV-1a PALETTES & STATE
  // =========================================================================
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

  function defaultPhonePrefs() {
    return {
      theme: 'dark', // 'dark' | 'light'
      floatingBallEnabled: true,
      ballPos: null,
      logDefaultCollapsed: true,
    };
  }

  function loadPhonePrefs() {
    const base = defaultPhonePrefs();
    try {
      const parsed = JSON.parse(HOST.localStorage.getItem(PREFS_STORAGE_KEY) || '{}');
      if (parsed && typeof parsed === 'object') {
        return {
          theme: parsed.theme === 'light' ? 'light' : 'dark',
          floatingBallEnabled: parsed.floatingBallEnabled !== false,
          ballPos: parsed.ballPos && Number.isFinite(Number(parsed.ballPos.left)) && Number.isFinite(Number(parsed.ballPos.top))
            ? { left: Math.round(Number(parsed.ballPos.left)), top: Math.round(Number(parsed.ballPos.top)) }
            : null,
          logDefaultCollapsed: parsed.logDefaultCollapsed !== false,
        };
      }
    } catch {}
    return base;
  }

  function savePhonePrefs(next) {
    phonePrefs = { ...defaultPhonePrefs(), ...(next || {}) };
    phonePrefs.theme = phonePrefs.theme === 'light' ? 'light' : 'dark';
    phonePrefs.floatingBallEnabled = phonePrefs.floatingBallEnabled !== false;
    phonePrefs.logDefaultCollapsed = phonePrefs.logDefaultCollapsed !== false;
    try {
      HOST.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(phonePrefs));
    } catch {}
    return phonePrefs;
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

  function defaultApiSettings() {
    return {
      mode: 'raw_main', // 'raw_main' | 'preset_main' | 'custom_api'
      presetName: 'in_use',
      customSource: 'openai',
      customApiUrl: '',
      customApiKey: '', // Stored ONLY in localStorage, NEVER in chatMetadata or worldbook!
      customModel: '',
      customStylePrompt: '用贴合原作角色的口语发短消息，杜绝AI八股文和长篇大论，自然使用表情包标签。',
      autoTriggerFromStory: true,
      autoSyncChatToStory: true,
      inlineStoryCards: true,
      skipGachaAnimation: false,
      maxContextMessages: 4,
    };
  }

  function loadApiSettings() {
    const base = defaultApiSettings();
    try {
      const parsed = JSON.parse(HOST.localStorage.getItem(API_STORAGE_KEY) || '{}');
      if (parsed && typeof parsed === 'object') {
        return { ...base, ...parsed };
      }
    } catch {}
    return base;
  }

  function saveApiSettings(next) {
    apiSettings = { ...defaultApiSettings(), ...(next || {}) };
    try {
      HOST.localStorage.setItem(API_STORAGE_KEY, JSON.stringify(apiSettings));
    } catch {}
    return apiSettings;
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

  function saveCustomStickers(list) {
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
    return customStickers;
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

  function createEmptyPhoneState(workId = 'xb2') {
    const cfg = FORUM_WORK_CONFIG[workId] || FORUM_WORK_CONFIG.xb2;
    return {
      schemaVersion: 2,
      syncToStoryEnabled: true,
      mainlineInlineEnabled: true,
      contacts: {},
      chats: {},
      groups: {},
      forum: {
        workId,
        posts: (cfg.starterPosts || []).map(p => ({ ...p, comments: [...(p.comments || [])] })),
      },
      gacha: {
        seedGroupIndex: hashSeedGroup(currentChatKey()),
        pityPoints: 0,
        pityClaims: 0,
        totalPulls: 0,
        crystals: { common: 5, rare: 2, legendary: 1 },
        boosters: { bravery: 3, truth: 3, compassion: 3, justice: 3 },
        ownedRareIds: [],
        commonBlades: [],
        history: [],
        mvuSyncedStock: {},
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
    const out = {
      ...base,
      ...raw,
      contacts: raw.contacts && typeof raw.contacts === 'object' ? { ...raw.contacts } : {},
      chats: raw.chats && typeof raw.chats === 'object' ? { ...raw.chats } : {},
      groups: raw.groups && typeof raw.groups === 'object' ? { ...raw.groups } : {},
      forum: raw.forum && typeof raw.forum === 'object'
        ? {
          workId: raw.forum.workId || workId,
          posts: Array.isArray(raw.forum.posts) && raw.forum.posts.length ? raw.forum.posts : base.forum.posts,
        }
        : base.forum,
      gacha: {
        ...base.gacha,
        ...(raw.gacha && typeof raw.gacha === 'object' ? raw.gacha : {}),
        crystals: { ...base.gacha.crystals, ...(raw.gacha?.crystals || {}) },
        boosters: { ...base.gacha.boosters, ...(raw.gacha?.boosters || {}) },
        ownedRareIds: Array.isArray(raw.gacha?.ownedRareIds) ? [...new Set(raw.gacha.ownedRareIds)] : [],
        commonBlades: Array.isArray(raw.gacha?.commonBlades) ? raw.gacha.commonBlades : [],
        history: Array.isArray(raw.gacha?.history) ? raw.gacha.history.slice(0, 60) : [],
        mvuSyncedStock: raw.gacha?.mvuSyncedStock && typeof raw.gacha.mvuSyncedStock === 'object' ? { ...raw.gacha.mvuSyncedStock } : {},
      },
      pendingAwakenings: Array.isArray(raw.pendingAwakenings) ? raw.pendingAwakenings : [],
      deployedBladeProfiles: raw.deployedBladeProfiles && typeof raw.deployedBladeProfiles === 'object' ? { ...raw.deployedBladeProfiles } : {},
      pendingStorySync: Array.isArray(raw.pendingStorySync) ? raw.pendingStorySync.slice(-24) : [],
      firedCallHashes: Array.isArray(raw.firedCallHashes) ? raw.firedCallHashes.slice(-80) : [],
      dismissedMainHashes: Array.isArray(raw.dismissedMainHashes) ? raw.dismissedMainHashes.slice(-120) : [],
    };
    return out;
  }

  let phonePrefs = loadPhonePrefs();
  let apiSettings = loadApiSettings();
  let customStickers = loadCustomStickers();
  let phoneState = null;

  function loadPhoneState() {
    const workId = activeWorkId();
    const ctx = liveContext();
    const meta = ctx?.chatMetadata ?? ctx?.chat_metadata;
    if (meta && meta[CHAT_META_KEY] && typeof meta[CHAT_META_KEY] === 'object') {
      phoneState = normalizePhoneState(meta[CHAT_META_KEY], workId);
      return phoneState;
    }
    try {
      const localRaw = HOST.localStorage.getItem(`${CHAT_FALLBACK_STORAGE_PREFIX}${currentChatKey()}`);
      if (localRaw) {
        phoneState = normalizePhoneState(JSON.parse(localRaw), workId);
        return phoneState;
      }
    } catch {}
    phoneState = createEmptyPhoneState(workId);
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
  }

  // =========================================================================
  // 6. CHARACTER CATALOG, AVATAR RESOLUTION, MEDIA TAGS & FORUM AUTHORITY
  // =========================================================================
  function getAllWorldbookCharacters() {
    try {
      const profiles = consoleBridge()?.getAllCharacterProfiles?.();
      if (Array.isArray(profiles) && profiles.length) return profiles;
    } catch {}
    return [];
  }

  function resolveCharacterProfile(roleId) {
    const cleanId = safeText(roleId).trim();
    if (!cleanId) return null;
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
      return {
        id: cleanId,
        name: safeText(contact?.name || statRec?.显示名 || wb?.name || cleanId).trim(),
        gender: safeText(statRec?.性别 || wb?.gender || '').trim(),
        identity: safeText(contact?.identity || statRec?.身份标签 || wb?.identity || wb?.raceIdentity || '角色').trim(),
        faction: safeText(contact?.faction || statRec?.阵营 || wb?.faction || '').trim(),
        workId: safeText(contact?.workId || wb?.work || activeWorkId()).toLowerCase(),
        persona: safeText(contact?.personaNote || wb?.knownInfo?.行为与气质 || wb?.identity || '').trim(),
        voice: safeText(statRec?.当前态度 || '').trim(),
        statRec,
        wb,
      };
    }
    return null;
  }

  function resolveCharacterAvatarUrl(roleId, name = '') {
    const contact = phoneState?.contacts?.[roleId];
    const customUrl = sanitizeAssetUrl(contact?.customAvatarUrl);
    if (customUrl) return customUrl;
    try {
      const vis = consoleBridge()?.getCharacterVisual?.(roleId, name || contact?.name || '');
      if (vis?.avatars?.length) return vis.avatars[0];
      if (vis?.portraits?.length) return vis.portraits[0];
    } catch {}
    return '';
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

  function parseMessageSegments(rawText) {
    const text = safeText(rawText).replace(/<\/?emoji>/gi, '');
    const segments = [];
    const re = /\[(sticker|表情)[：:]\s*([^\]\r\n]{1,32})\]|\[(photo|照片|图片)(?:[·•]([^\]：:\r\n]{1,32}))?[：:]\s*([^\]]+?)\]|\[(location|位置|定位)[：:]\s*([^\]]+?)\]/gi;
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
    for (const raw of [entry.数量, entry.count, entry.数量或完整程度]) {
      if (raw === undefined || raw === null || raw === '') continue;
      if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) return Math.trunc(raw);
      const m = String(raw).match(/\d+/);
      if (m) return Math.trunc(Number(m[0]));
    }
    return null;
  }

  function syncInventoryFromMvu() {
    if (!phoneState) loadPhoneState();
    const stat = getLiveStatData();
    const items = stat?.持有?.道具;
    if (!items || typeof items !== 'object') return false;
    let changed = false;
    const g = phoneState.gacha;
    const syncOne = (bagObj, key, itemName) => {
      let foundQty = null;
      for (const [k, v] of Object.entries(items)) {
        if (!k || k.startsWith('$')) continue;
        const label = typeof v === 'object' && v ? safeText(v.显示名 || v.名称 || k) : k;
        if (label.includes(itemName) || k.includes(itemName)) {
          const n = parseHoldingQuantity(v);
          if (n !== null && n >= 0) {
            foundQty = n;
            break;
          }
        }
      }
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
    Object.values(CRYSTAL_TYPES).forEach(c => syncOne(g.crystals, c.id, c.itemName));
    Object.values(IDEA_BOOSTERS).forEach(b => syncOne(g.boosters, b.id, b.itemName));
    if (changed) savePhoneState();
    return changed;
  }

  async function mirrorCrystalDeltaToMvu(itemName, nextCount) {
    const bridge = consoleBridge();
    if (!bridge?.commitMvuChanges) return false;
    try {
      await bridge.commitMvuChanges(stat => {
        if (!stat.持有 || typeof stat.持有 !== 'object') stat.持有 = { 道具: {}, 武器: {}, 素材: {} };
        if (!stat.持有.道具 || typeof stat.持有.道具 !== 'object') stat.持有.道具 = {};
        const bag = stat.持有.道具;
        const existingKey = Object.keys(bag).find(k => !k.startsWith('$') && (
          k === itemName
          || safeText(bag[k]?.显示名).includes(itemName)
          || safeText(bag[k]?.名称).includes(itemName)
        ));
        if (existingKey && bag[existingKey] && typeof bag[existingKey] === 'object') {
          const next = Math.max(0, Math.trunc(nextCount));
          if ('数量或完整程度' in bag[existingKey]) {
            bag[existingKey].数量或完整程度 = `${next}${itemName.includes('水晶') ? '颗' : '个'}`;
          }
          if ('数量' in bag[existingKey] || !('数量或完整程度' in bag[existingKey])) {
            bag[existingKey].数量 = next;
          }
          phoneState.gacha.mvuSyncedStock[itemName] = next;
          return true;
        }
        return false;
      }, { source: 'phone-gacha-stock', refreshStatus: false });
      return true;
    } catch {
      return false;
    }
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

  function rollSingleResonance({
    crystalType = 'common',
    boosterId = '',
    boosterCount = 0,
    poolMode = 'alrest_blade',
    rng = Math.random,
    luck = 260,
  } = {}) {
    if (!phoneState) loadPhoneState();
    const g = phoneState.gacha;
    const crystal = CRYSTAL_TYPES[crystalType] || CRYSTAL_TYPES.common;
    const booster = boosterId && IDEA_BOOSTERS[boosterId] ? IDEA_BOOSTERS[boosterId] : null;
    const usedBoosters = booster ? clamp(Math.trunc(boosterCount), 0, 5) : 0;

    if (Number(g.crystals[crystal.id] || 0) < 1) {
      return { ok: false, error: `${crystal.label}不足，可在主线获取或点击下方“测试补给”。` };
    }
    if (usedBoosters > 0 && Number(g.boosters[booster.id] || 0) < usedBoosters) {
      return { ok: false, error: `${booster.itemName}数量不足。` };
    }

    // Consume stock
    g.crystals[crystal.id] = Math.max(0, Number(g.crystals[crystal.id] || 0) - 1);
    if (usedBoosters > 0) {
      g.boosters[booster.id] = Math.max(0, Number(g.boosters[booster.id] || 0) - usedBoosters);
    }
    g.totalPulls = Number(g.totalPulls || 0) + 1;

    const preferredElements = booster && usedBoosters > 0 ? booster.elements : [];
    const seedGroup = SAVE_SEED_GROUPS[g.seedGroupIndex % SAVE_SEED_GROUPS.length] || SAVE_SEED_GROUPS[0];

    // Cross-work Origin Hero Resonance Pool (summon canon characters from worldbook as cross-work echoes)
    if (poolMode === 'origin_hero') {
      const allProfiles = getAllWorldbookCharacters().filter(p => p?.id && p?.name && !p.hardDesireLocked);
      const statRoles = getLiveStatData()?.角色状态 || {};
      const available = allProfiles.filter(p => !statRoles[p.id] && !g.ownedRareIds.includes(p.id));
      const pool = available.length ? available : allProfiles;
      const hitHero = (g.pityPoints + crystal.pityPoints >= 100) || (rng() < Math.min(0.85, crystal.baseRareChance * 1.45));
      if (hitHero && pool.length) {
        const picked = pool[Math.floor(rng() * pool.length)];
        g.pityPoints = 0;
        const result = {
          id: picked.id,
          name: picked.name,
          gender: picked.gender || '',
          rarity: 'SSR·时空共鸣体',
          element: COMMON_ELEMENTS[Math.floor(rng() * COMMON_ELEMENTS.length)],
          weapon: '原著专属武装',
          role: '时空同伴',
          power: picked.basePower || 'T3 战场王牌级·高阶',
          isRare: true,
          isCrossWorkEcho: true,
          poolMode: 'origin_hero',
          accent: '#38bdf8',
          identity: `起源时空共鸣体 · ${picked.identity || picked.raceIdentity || '异界旅人'}`,
          faction: '时空共鸣同伴',
          persona: picked.knownInfo?.行为与气质 || picked.identity || '跨越世界线响应共鸣而来的异界同伴。',
          voice: '严格保持该角色原著性格与口吻，知晓自己是通过起源时空共鸣前来支援。',
          greeting: `时空共鸣稳定了……我是${picked.name}。既然回应了你的呼唤，接下来就一起走吧。`,
          safetyTier: picked.hardDesireLocked ? 'minor' : (picked.nonHumanDesire ? 'nonhuman' : 'adult'),
          crystalType: crystal.id,
          pulledAt: nowLabel(),
        };
        g.history.unshift({ id: result.id, name: result.name, rarity: result.rarity, element: result.element, weapon: result.weapon, time: result.pulledAt, isRare: true });
        g.history = g.history.slice(0, 60);
        savePhoneState();
        return { ok: true, result, pityTriggered: false };
      }
      g.pityPoints = Math.min(100, Number(g.pityPoints || 0) + crystal.pityPoints);
      const common = generateCommonBlade(preferredElements, rng);
      common.crystalType = crystal.id;
      common.pulledAt = nowLabel();
      g.commonBlades.unshift(common);
      g.commonBlades = g.commonBlades.slice(0, 40);
      g.history.unshift({ id: common.id, name: common.name, rarity: common.rarity, element: common.element, weapon: common.weapon, time: common.pulledAt, isRare: false });
      g.history = g.history.slice(0, 60);
      savePhoneState();
      return { ok: true, result: common, pityTriggered: false };
    }

    // Standard Authentic Alrest Core Crystal Resonance Pool (22 Rare Blades, 0 duplicates!)
    const unownedRares = RARE_BLADE_POOL.filter(b => !g.ownedRareIds.includes(b.id));
    const nextPity = Number(g.pityPoints || 0) + crystal.pityPoints;
    const pityTriggered = unownedRares.length > 0 && nextPity >= 100;

    // Authentic XB2-inspired formula: Luck * Crystal Multiplier * Idea Booster Factor * Pool Remaining Factor
    const luckFactor = Math.max(1, Math.sqrt(Math.max(1, luck)) * 0.013 + 0.95);
    const ideaFactor = 1 + 0.05 * (5 + usedBoosters);
    const poolRatio = unownedRares.length / RARE_BLADE_POOL.length;
    const rareChance = unownedRares.length === 0
      ? 0
      : Math.min(0.88, crystal.baseRareChance * luckFactor * (0.75 + 0.25 * ideaFactor) * (0.45 + 0.55 * poolRatio));

    let chosenRare = null;
    if (pityTriggered) {
      // First 3 pity claims draw from this save's starter pity bucket (just like real XB2!)
      const bucketUnowned = g.pityClaims < 3
        ? seedGroup.pityBucket.map(id => RARE_BLADE_BY_ID[id]).filter(b => b && !g.ownedRareIds.includes(b.id))
        : [];
      const pityPool = bucketUnowned.length ? bucketUnowned : unownedRares;
      chosenRare = pickWeightedRareBlade(pityPool, seedGroup, preferredElements, usedBoosters, rng);
      g.pityClaims = Number(g.pityClaims || 0) + 1;
      g.pityPoints = 0;
    } else if (unownedRares.length > 0 && rng() < rareChance) {
      chosenRare = pickWeightedRareBlade(unownedRares, seedGroup, preferredElements, usedBoosters, rng);
      g.pityPoints = 0;
    } else {
      g.pityPoints = Math.min(100, nextPity);
    }

    if (chosenRare) {
      g.ownedRareIds.push(chosenRare.id);
      const result = {
        ...chosenRare,
        isRare: true,
        poolMode: 'alrest_blade',
        crystalType: crystal.id,
        pulledAt: nowLabel(),
      };
      g.history.unshift({ id: result.id, name: result.name, rarity: result.rarity, element: result.element, weapon: result.weapon, time: result.pulledAt, isRare: true });
      g.history = g.history.slice(0, 60);
      savePhoneState();
      return { ok: true, result, pityTriggered };
    }

    const common = generateCommonBlade(preferredElements, rng);
    common.crystalType = crystal.id;
    common.pulledAt = nowLabel();
    g.commonBlades.unshift(common);
    g.commonBlades = g.commonBlades.slice(0, 40);
    g.history.unshift({ id: common.id, name: common.name, rarity: common.rarity, element: common.element, weapon: common.weapon, time: common.pulledAt, isRare: false });
    g.history = g.history.slice(0, 60);
    savePhoneState();
    return { ok: true, result: common, pityTriggered: false };
  }

  function pickWeightedRareBlade(pool, seedGroup, preferredElements, usedBoosters, rng) {
    const weighted = pool.map(blade => {
      let w = Number(blade.weight || 40);
      if (seedGroup.bonusElements.includes(blade.element) && blade.id !== 'XB2-BLADE-KOSMOS-001') {
        w *= 1.35;
      }
      if (preferredElements.length && preferredElements.includes(blade.element)) {
        w *= (1 + 0.55 * usedBoosters);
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
    phoneState.gacha.pityPoints = Math.min(99, Number(phoneState.gacha.pityPoints || 0) + 8);
    savePhoneState();
    const booster = IDEA_BOOSTERS[boosterId] || IDEA_BOOSTERS.bravery;
    return { ok: true, removed, boosterName: booster.itemName, pityAdded: 8 };
  }

  async function deployPullToStoryAndStatusBar(pull, { addAsFriend = true } = {}) {
    if (!pull || !pull.id) return { ok: false, error: '无效的同调结果。' };
    if (!phoneState) loadPhoneState();
    const stat = getLiveStatData();
    const currentLoc = safeText(stat?.世界?.地点?.显示名 || '当前所在地').trim();
    const isMinor = pull.safetyTier === 'minor';
    const isNonHuman = pull.safetyTier === 'nonhuman';
    const safetyNote = isMinor
      ? '未成年外观异刃：第一梯队情欲永久硬锁（情欲度恒为 0，严禁性化）。'
      : (isNonHuman ? '非人兽形异刃：受 /控制/兽形情欲启用 开关控制。' : '');

    // 1. Commit canonical MVU record into /角色状态/<id> so Status Bar updates immediately!
    let mvuCommitted = false;
    const bridge = consoleBridge();
    if (bridge?.commitMvuChanges) {
      try {
        await bridge.commitMvuChanges(s => {
          if (!s.角色状态 || typeof s.角色状态 !== 'object') s.角色状态 = {};
          const existing = s.角色状态[pull.id];
          if (!existing || typeof existing !== 'object') {
            s.角色状态[pull.id] = {
              显示名: pull.name,
              性别: pull.gender || '',
              身份标签: pull.identity || `${pull.element}属性异刃`,
              阵营: pull.faction || '玩家同调异刃',
              战力基准: pull.power || 'T3 战场王牌级·中阶',
              战力折损: 0,
              御刃者契合度: pull.isCrossWorkEcho ? '不适用' : 'C 级（50）',
              心里话: pull.greeting || '刚刚响应核心水晶同调苏醒，正在观察身旁的御刃者。',
              当前目标: '适应刚完成的同调并协助御刃者接下来的行动',
              当前在场: true,
              即时状态: { 刚完成同调: true, 随行同伴: true },
              好感度: 15,
              信任度: 25,
              情欲度: 0,
              当前态度: `称呼：御刃者；语气：贴合${pull.name}原著性格；行为：主动站到玩家身旁报到并展示武器；边界：初遇尊重彼此节奏；变化原因：刚刚由玩家亲手完成核心水晶同调唤醒。`,
              生死状态: '存活',
              所在地点: currentLoc,
              身体资料: {
                身高: '',
                体重: '',
                躯体特征: isMinor ? '胸围：不记录；未成年外观' : (isNonHuman ? '非人兽形圆润体型' : ''),
                核心特征: pull.coreCrystal || '',
              },
              外观与衣着: {
                外貌: pull.appearance || '',
                上装: '',
                下装: '',
                饰品: '',
                其他: `武器：${pull.weapon || '异刃武器'}（${pull.element || '无'}属性）`,
              },
              已知信息: {
                同调来源: pull.isCrossWorkEcho ? '通过起源时空共鸣响应召唤而来' : `由玩家以${CRYSTAL_TYPES[pull.crystalType]?.label || '核心水晶'}同调唤醒`,
                核心性格: pull.persona || '',
              },
              当前关系标签: { [pull.isCrossWorkEcho ? '时空同伴' : '同调异刃']: true },
              详细版优先: false,
            };
          } else {
            existing.当前在场 = true;
            existing.所在地点 = currentLoc;
          }
          return true;
        }, { source: 'phone-gacha-deploy', refreshStatus: true });
        mvuCommitted = true;
      } catch (err) {
        console.warn('[XBW Phone] MVU deploy error', err);
      }
    }

    // 2. Register awakening directive & persistent compact profile for 0008 EJS!
    phoneState.deployedBladeProfiles[pull.id] = {
      name: pull.name,
      element: pull.element,
      weapon: pull.weapon,
      persona: pull.persona,
      voice: pull.voice,
      safetyNote,
    };
    if (!phoneState.pendingAwakenings.some(item => item.id === pull.id)) {
      phoneState.pendingAwakenings.push({
        id: pull.id,
        name: pull.name,
        rarity: pull.rarity,
        element: pull.element,
        weapon: pull.weapon,
        sourceLabel: pull.isCrossWorkEcho ? '起源时空共鸣' : `${CRYSTAL_TYPES[pull.crystalType]?.label || '核心水晶'}同调`,
        persona: pull.persona,
        voice: pull.voice,
        greeting: pull.greeting,
        safetyNote,
      });
    }

    // 3. Optionally add to Phone Contacts with authentic opening message
    if (addAsFriend) {
      addContactInternal(pull.id, {
        name: pull.name,
        identity: pull.identity,
        faction: pull.faction,
        workId: 'xb2',
        personaNote: `${pull.persona} ${pull.voice}`,
        source: 'gacha',
        initialMessage: pull.greeting,
      });
    }

    savePhoneState();
    return { ok: true, mvuCommitted };
  }

  // =========================================================================
  // 8. CONTACTS, CHATS, GROUPS, MESSAGE MANAGEMENT & STORY SYNC HELPERS
  // =========================================================================
  function getPlayerDisplayName(stat = null) {
    const s = stat || getLiveStatData();
    return safeText(s?.身份?.姓名 || '').trim() || '玩家';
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
    if (msg.type === 'photo' && msg.photo?.desc) return `[照片] ${msg.photo.desc.slice(0, 24)}`;
    if (msg.type === 'location' && msg.location?.place) return `[位置] ${msg.location.place}`;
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
    if (type === 'text') {
      const pTag = parseXbwPhotoTag(text);
      const lTag = parseXbwLocationTag(text);
      if (pTag) { type = 'photo'; photo = pTag; }
      else if (lTag) { type = 'location'; location = lTag; }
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
    const id = safeText(roleId).trim();
    if (!id) return null;
    const prof = resolveCharacterProfile(id);
    const existing = phoneState.contacts[id];
    const contact = {
      id,
      name: safeText(meta.name || existing?.name || prof?.name || id).trim(),
      identity: safeText(meta.identity || existing?.identity || prof?.identity || '同伴').trim(),
      faction: safeText(meta.faction || existing?.faction || prof?.faction || '').trim(),
      workId: safeText(meta.workId || existing?.workId || prof?.workId || activeWorkId()).toLowerCase(),
      customAvatarUrl: sanitizeAssetUrl(meta.customAvatarUrl ?? existing?.customAvatarUrl ?? ''),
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

  function settleInjectedPhoneSyncOnStoryReply() {
    if (!phoneState) return false;
    let changed = false;
    if (Array.isArray(phoneState.pendingAwakenings) && phoneState.pendingAwakenings.length > 0) {
      phoneState.pendingAwakenings = [];
      changed = true;
    }
    if (Array.isArray(phoneState.pendingStorySync)) {
      phoneState.pendingStorySync.forEach(item => {
        if (item && item.consumed !== true) {
          item.consumed = true;
          changed = true;
        }
      });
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

  function recallLastUserTurn(chatKey, targetMsgId = '') {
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
    const syncIds = removed.map(m => m?.storySyncId).filter(Boolean);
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
    const { thread } = resolveThreadByChatKey(chatKey);
    if (!thread || !Array.isArray(thread.messages)) return { ok: false, removedCount: 0 };
    const idSet = new Set(Array.isArray(msgIds) ? msgIds : []);
    if (!idSet.size) return { ok: false, removedCount: 0 };
    const removed = thread.messages.filter(m => m && idSet.has(m.id));
    if (!removed.length) return { ok: false, removedCount: 0 };
    thread.messages = thread.messages.filter(m => !m || !idSet.has(m.id));
    removeUnconsumedStorySyncByIds(removed.map(m => m?.storySyncId).filter(Boolean));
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

  // =========================================================================
  // 9. API / PRESET / WORLDBOOK / STORY CONTEXT PACKER & 3-MODE LLM ENGINE
  // =========================================================================
  function getAvailablePresets() {
    const th = helperHost();
    let names = [];
    let loaded = '';
    try {
      const getNames = typeof getPresetNames === 'function' ? getPresetNames : th?.getPresetNames;
      if (typeof getNames === 'function') {
        const res = getNames();
        if (Array.isArray(res)) names = res.map(String);
      }
    } catch {}
    try {
      const getLoaded = typeof getLoadedPresetName === 'function' ? getLoadedPresetName : th?.getLoadedPresetName;
      if (typeof getLoaded === 'function') loaded = safeText(getLoaded());
    } catch {}
    return { names, loaded };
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

  function getRecentStoryTranscript(maxCount = 4) {
    const ctx = liveContext();
    const chat = Array.isArray(ctx?.chat) ? ctx.chat : [];
    const lines = [];
    for (let i = chat.length - 1; i >= 0 && lines.length < maxCount; i -= 1) {
      const m = chat[i];
      if (!m || m.is_system) continue;
      let text = safeText(m.mes || '')
        .replace(/<UpdateVariable>[\s\S]*?<\/UpdateVariable>/gi, '')
        .replace(/<StatusPlaceHolderImpl\s*\/>/gi, '')
        .replace(/\[XBW_OPENING\][\s\S]*?\[\/XBW_OPENING\]/gi, '[开局设置已锁定]')
        .replace(/<xbw_call\b[^>]*(?:\/>|>[\s\S]*?<\/xbw_call>)/gi, '')
        .replace(/<xbw_log\b[^>]*>[\s\S]*?<\/xbw_log>/gi, '[终端聊天记录卡片]')
        .replace(/<xbw_msg\b([^>]*)>([\s\S]*?)<\/xbw_msg>/gi, (_all, rawAttrs, body) => {
          const attrs = parseXmlAttrs(rawAttrs);
          return `[终端短消息 ${attrs.from || '?'}→${attrs.to || '?'}: ${decodeXmlEntities(body).trim()}]`;
        })
        .replace(/<[^>]+>/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!text) continue;
      if (text.length > 260) text = `${text.slice(0, 260)}…`;
      lines.unshift(`${m.is_user ? '玩家' : (m.name || '剧情')}: ${text}`);
    }
    return lines.join('\n');
  }

  async function getActiveWorldbookDigest() {
    try {
      const entries = await consoleBridge()?.getActiveWorldbookEntries?.();
      if (!Array.isArray(entries) || !entries.length) return '';
      const interesting = entries.filter(e => {
        const name = safeText(e?.comment || e?.name || '');
        if (/^\[(?:mvu_update|mvu_plot|InitVar)\]|变量列表/.test(name)) return false;
        return /章节|地点|世界观|规则|事件/.test(name);
      }).slice(0, 5);
      return interesting.map(e => {
        const title = safeText(e.comment || e.name || '世界书');
        const body = safeText(e.content || '').replace(/\s+/g, ' ').trim().slice(0, 180);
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
    const playerName = getPlayerDisplayName(stat);
    const plotNode = safeText(stat?.剧情状态?.当前节点 || '');
    const transcript = getRecentStoryTranscript(clamp(apiSettings.maxContextMessages || 4, 2, 8));
    const wbDigest = await getActiveWorldbookDigest();
    return [
      `当前作品与进度：${workTitle}（作品ID: ${workId}）｜第 ${chapter} 章（${chapName}）｜地点：${loc}｜剧情时间：${time}`,
      `玩家姓名：${playerName}${plotNode ? `｜当前剧情节点：${plotNode}` : ''}`,
      '防剧透红线：严禁提前泄露或暗示尚未到达的未来章节真相（如XB2前6章不泄尼娅食人种、XB3前5章不泄M换体、XBX前12章不泄艾尔玛异星真身、黄金国不提焰与五百年后人物）。',
      wbDigest ? `当前激活世界书参考：\n${wbDigest}` : '',
      transcript ? `近期主线正文摘录：\n${transcript}` : '',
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

  async function callPhoneLlm({ systemPrompt, userPrompt, temperature = 0.78 }) {
    const th = helperHost();
    const genRaw = typeof generateRaw === 'function' ? generateRaw : th?.generateRaw;
    const genMain = typeof generate === 'function' ? generate : th?.generate;
    const mode = apiSettings.mode || 'raw_main';
    const orderedPrompts = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ];

    // Mode 1: Custom secondary API (TavernHelper.generateRaw custom_api -> OpenAI-compatible fetch fallback)
    if (mode === 'custom_api') {
      const apiUrl = sanitizeApiBaseUrl(apiSettings.customApiUrl);
      const model = safeText(apiSettings.customModel).trim();
      const apiKey = safeText(apiSettings.customApiKey).trim();
      if (!apiUrl || !model) {
        throw new Error('自定义副 API 未填完整（需要 API 地址与模型名），请先在「连接」页配置。');
      }
      if (typeof genRaw === 'function') {
        try {
          const out = await genRaw({
            ordered_prompts: orderedPrompts,
            should_stream: false,
            custom_api: {
              source: apiSettings.customSource || 'openai',
              apiurl: apiUrl,
              key: apiKey,
              model,
            },
          });
          if (typeof out === 'string' && out.trim()) return out.trim();
        } catch (err) {
          console.warn('[XBW Phone] generateRaw custom_api failed, trying OpenAI fetch fallback', err);
        }
      }
      const endpoint = /\/chat\/completions$/i.test(apiUrl)
        ? apiUrl
        : (/\/v\d+$/i.test(apiUrl) ? `${apiUrl}/chat/completions` : `${apiUrl}/v1/chat/completions`);
      const controller = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = controller ? HOST.setTimeout(() => controller.abort(), 45000) : null;
      try {
        const resp = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
          },
          body: JSON.stringify({
            model,
            temperature,
            messages: orderedPrompts,
            stream: false,
          }),
          ...(controller ? { signal: controller.signal } : {}),
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        const content = data?.choices?.[0]?.message?.content;
        if (typeof content === 'string' && content.trim()) return content.trim();
        throw new Error('自定义 API 返回空内容');
      } finally {
        if (timer) HOST.clearTimeout(timer);
      }
    }

    // Mode 2: Main API with SillyTavern Preset fusion (TavernHelper.generate)
    if (mode === 'preset_main' && typeof genMain === 'function') {
      const cfg = {
        user_input: userPrompt,
        should_stream: false,
        injects: [{ role: 'system', content: systemPrompt, position: 'in_chat', depth: 0, should_scan: false }],
      };
      if (apiSettings.presetName && apiSettings.presetName !== 'in_use') {
        cfg.preset_name = apiSettings.presetName;
      }
      const out = await genMain(cfg);
      if (typeof out === 'string' && out.trim()) return out.trim();
    }

    // Mode 3 (Default & Reliable Fallback): Main API with clean raw prompts (TavernHelper.generateRaw)
    if (typeof genRaw === 'function') {
      const out = await genRaw({
        ordered_prompts: orderedPrompts,
        should_stream: false,
      });
      if (typeof out === 'string' && out.trim()) return out.trim();
    }

    if (typeof genMain === 'function') {
      const out = await genMain({
        user_input: `${systemPrompt}\n\n${userPrompt}`,
        should_stream: false,
      });
      if (typeof out === 'string' && out.trim()) return out.trim();
    }

    throw new Error('当前环境未检测到 TavernHelper.generateRaw / generate 接口，请确认已启用酒馆助手，或在「连接」页配置自定义副 API。');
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

  function parseAiSmsItems(rawResponse, visibleLogs = []) {
    let cleaned = safeText(rawResponse)
      .replace(/<[a-zA-Z]*think[a-zA-Z]*>[\s\S]*?<\/[a-zA-Z]*think[a-zA-Z]*>/gi, '')
      .replace(/<CoT>[\s\S]*?<\/CoT>/gi, '')
      .replace(/<(update(?:variable)?)>[\s\S]*?<\/\1>/gi, '')
      .trim();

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

    const items = [];
    const xmlTagRe = /<(sms|emoji|photo|location)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
    let m;
    while ((m = xmlTagRe.exec(cleaned)) !== null) {
      const tag = m[1].toLowerCase();
      const attrs = parseXmlAttrs(m[2]);
      const fromName = attrs.from || attrs.sender || '';
      const inner = decodeXmlEntities(m[3] || '').trim();
      if (!inner) continue;
      if (tag === 'sms') {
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

    if (!items.length && cleaned) {
      const plain = cleaned.replace(/<[^>]+>/g, '').replace(/^["']|["']$/g, '').trim();
      if (plain) {
        const lines = plain.split(/\n+/).map(l => l.trim()).filter(Boolean).slice(0, 4);
        lines.forEach(line => {
          items.push(normalizeParsedSmsPayload(line, visibleLogs, ''));
        });
      }
    }

    return { items: items.slice(0, 4), hasPoke, elapsedMinutes, storySummary };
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

  async function requestPrivateReply(roleId, { proactive = false, storyTriggerReason = '', batchHint = '' } = {}) {
    if (!phoneState) loadPhoneState();
    const stat = getLiveStatData();
    const playerName = getPlayerDisplayName(stat);
    const contact = phoneState.contacts[roleId] || addContactInternal(roleId);
    const prof = resolveCharacterProfile(roleId);
    const chat = phoneState.chats[roleId] || (phoneState.chats[roleId] = { messages: [], unread: 0, lastActive: Date.now() });
    ensureThreadSeqIds(chat);
    const worldCtx = await buildWorldAndStoryContext();
    const statRec = stat?.角色状态?.[roleId];
    const relLine = statRec
      ? `当前关系数值：好感度 ${statRec.好感度 ?? 0}，信任度 ${statRec.信任度 ?? 0}，情欲度 ${statRec.情欲度 ?? 0}，当前在场：${statRec.当前在场 ? '在场' : '不在场'}，态度：${safeText(statRec.当前态度 || '按原作性格')}`
      : '尚未在 MVU 建档，按原作前期初识关系互动。';
    const visibleLogs = (chat.messages || []).slice(-12);
    const recentMsgs = formatPromptHistoryLines(visibleLogs, 12);

    const systemPrompt = [
      `你现在扮演《异度之刃》世界观中的角色「${contact.name}」（${prof?.identity || contact.identity}），正在通过以太通讯终端给「${playerName}」发短消息。`,
      `角色性格与口吻：${prof?.persona || contact.personaNote || '严格还原原作人设与口癖'}。${prof?.voice ? `说话方式：${prof.voice}` : ''}`,
      relLine,
      worldCtx,
      stickerPromptHint(),
      `文风硬要求：${apiSettings.customStylePrompt || ''} 严禁输出 <UpdateVariable>、<JSONPatch> 或旁白长段描写；像真实发微信/短信一样分 1~4 条简短自然回复。`,
      '【多气泡回复格式（优先使用 XML 标签，每条气泡一行）】：',
      '- 文字气泡：<sms>短消息内容（可带 [引用:#编号] 前缀回复特定消息）</sms>',
      '- 纯表情包大图（低频点缀）：<emoji>[sticker:标签名]</emoji>',
      '- 氛围照片卡（仅语境自然需要展示眼前景色/食物/物件时使用，最多1张）：<photo place="可选地点">12~35字具体画面描述</photo>',
      '- 位置卡（仅询问在哪或约定碰头时使用）：<location>具体地点名称</location>',
      '- 如需反戳玩家可在结尾附 {{poke}}；如需推进1~3分钟附 <elapsed>2</elapsed>；若含影响主线的约定/情报附 <summary>1句话概括</summary>（纯闲聊则不写）。',
    ].join('\n');

    const userPrompt = proactive
      ? `请结合刚发生的最新主线正文${storyTriggerReason ? `（${storyTriggerReason}）` : ''}，由「${contact.name}」主动给「${playerName}」发 1~2 条自然贴合当下情境的私信。最近终端聊天：\n${recentMsgs || '（暂无历史）'}`
      : `以下是最近终端私聊记录${batchHint ? `（${batchHint}）` : ''}，请作为「${contact.name}」自然回复：\n${recentMsgs}`;

    const raw = await callPhoneLlm({ systemPrompt, userPrompt });
    const parsed = parseAiSmsItems(raw, visibleLogs);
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

    parsed.items.forEach((item, idx) => {
      const msg = appendThreadMessage(chat, {
        id: uid('msg'),
        sender: roleId,
        senderName: contact.name,
        text: item.text,
        type: item.type || 'text',
        photo: item.photo || null,
        location: item.location || null,
        replyTo: item.replyTo || null,
        gameTime: idx > 0 ? advanceXbwGameTime(msgTime, idx) : msgTime,
      }, stat);
      if (msg) added.push(msg);
    });

    chat.messages = chat.messages.slice(-100);
    chat.lastActive = Date.now();
    if (!uiState.open || uiState.activeTab !== 'messages' || uiState.openChatKey !== `dm:${roleId}`) {
      chat.unread = Number(chat.unread || 0) + added.filter(m => m.type !== 'poke').length;
    }

    const summary = safeText(parsed.storySummary || '').trim();
    if (apiSettings.autoSyncChatToStory && summary) {
      const syncEntry = queueStorySyncItem(`私聊·${contact.name}`, summary);
      if (syncEntry && added.length) added[added.length - 1].storySyncId = syncEntry.id;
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
    for (let i = visibleLogs.length - 1; i >= 0; i -= 1) {
      if (visibleLogs[i]?.sender === 'user') lastUserTail.unshift(visibleLogs[i].text);
      else break;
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
    const memberDesc = members.map(m => `- ${m.name}（id: ${m.id}）：${m.persona.slice(0, 90)}`).join('\n');
    const priorityHint = priorityMembers.length
      ? `\n请优先让以下成员开口接话：${priorityMembers.map(m => m.name).join('、')}。`
      : '';

    const systemPrompt = [
      `你正在主持《异度之刃》以太通讯终端的群聊「${group.name}」。`,
      `群成员名单：\n${memberDesc}`,
      worldCtx,
      stickerPromptHint(),
      `规则：挑选 1~3 位最适合接话的群成员接力发言（可以互相吐槽或 @ 对方，每条简短口语化，禁止AI八股和旁白，严禁替「${playerName}」发言，严禁输出变量补丁）。${priorityHint}`,
      '回复格式（推荐 XML 标签每条一行，也兼容 JSON）：',
      '- <sms from="成员名">消息内容（可选 [引用:#编号] 前缀）</sms>',
      '- <emoji from="成员名">[sticker:标签名]</emoji> / <photo from="成员名" place="可选">画面描述</photo> / <location from="成员名">地名</location>',
      '- 如有会影响主线行动或约定的群内共识，末尾附 <summary>1句话总结</summary>',
    ].join('\n');

    const userPrompt = isDice
      ? `群内最近记录：\n${recentMsgs || '（刚建群）'}\n请由 ${priorityMembers.map(m => m.name).join('、')} 自然挑起或接续话题聊几句。`
      : (promptHint
        ? `群内最近记录：\n${recentMsgs || '（刚建群）'}\n请触发群成员围绕「${promptHint}」自然接话聊天。`
        : `群内最近记录：\n${recentMsgs}\n请让群成员自然接话回复。`);

    const raw = await callPhoneLlm({ systemPrompt, userPrompt });
    const parsed = parseAiSmsItems(raw, visibleLogs);
    const added = [];
    let msgTime = currentGameTimeLabel(stat);
    if (parsed.elapsedMinutes > 0) msgTime = advanceXbwGameTime(msgTime, parsed.elapsedMinutes);

    parsed.items.slice(0, 4).forEach((item, idx) => {
      const matched = members.find(m => (item.senderId && m.id === item.senderId) || (item.from && (m.id === item.from || m.name === item.from)))
        || priorityMembers[idx % Math.max(1, priorityMembers.length)]
        || members[idx % members.length];
      const msg = appendThreadMessage(group, {
        id: uid('gmsg'),
        sender: matched.id,
        senderName: matched.name,
        text: item.text,
        type: item.type || 'text',
        photo: item.photo || null,
        location: item.location || null,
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

    const summary = safeText(parsed.storySummary || '').trim();
    if (apiSettings.autoSyncChatToStory && summary) {
      const syncEntry = queueStorySyncItem(`群聊·${group.name}`, summary);
      if (syncEntry && added.length) added[added.length - 1].storySyncId = syncEntry.id;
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
    Object.keys(phoneState?.contacts || {}).forEach(id => candidates.set(id, true));
    Object.keys(s?.角色状态 || {}).forEach(id => {
      if (id && !id.startsWith('$') && id !== '__player__') candidates.set(id, true);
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

  async function generateForumPosts({ query = '', board = '全部' } = {}) {
    if (!phoneState) loadPhoneState();
    const stat = getLiveStatData();
    const workId = activeWorkId(stat);
    const cfg = FORUM_WORK_CONFIG[workId] || FORUM_WORK_CONFIG.xb2;
    const worldCtx = await buildWorldAndStoryContext();
    const commenters = eligibleForumCommenters(stat).slice(0, 8);
    const commenterHint = commenters.length
      ? `以下已结识角色按背景拥有本论坛评论权限（可在部分帖子下自然客串 1 条评论，用其马甲名并填 roleId；禁止未列出或受限角色发评）：\n${commenters.map(c => `- ${c.name}（roleId:${c.id}｜网名:${c.handle}｜风格:${c.style}）`).join('\n')}`
      : '当前尚无已结识的有论坛权限角色，评论由当地居民/冒险者/诺彭路人发表即可。';

    const systemPrompt = [
      `你是《异度之刃》世界观下的本地情报论坛「${cfg.title}」内容生成器。`,
      worldCtx,
      commenterHint,
      `请生成 3 条真实鲜活、符合当前作品与章节的地区见闻/生活/委托/传闻帖子（板块从：${cfg.boards.filter(b => b !== '全部').join('、')} 中选；严禁剧透未到达章节；杜绝AI套话）。`,
      '严格返回 JSON 对象：{"posts":[{"board":"板块","region":"地区名","author":"发帖路人名","title":"帖子标题","body":"帖子正文(60-140字)","likes":12,"comments":[{"author":"网名","roleId":"如为熟人填稳定ID否则留空","text":"简短评论"}]}]}',
    ].join('\n');

    const userPrompt = query
      ? `玩家正在论坛查询关于「${query}」的各地见闻${board !== '全部' ? `（限定板块：${board}）` : ''}，请生成 3 条强相关的最新帖子与评论。`
      : `请刷新「${board === '全部' ? '全站综合' : board}」的最新 3 条各地见闻帖（尽量呼应近期主线经历的地区与风声）。`;

    const raw = await callPhoneLlm({ systemPrompt, userPrompt, temperature: 0.85 });
    const parsed = extractJsonBlock(raw);
    const rawPosts = Array.isArray(parsed?.posts) ? parsed.posts : [];
    if (!rawPosts.length) throw new Error('论坛模型返回格式未能解析出帖子，请重试。');

    const newPosts = rawPosts.slice(0, 4).map(p => ({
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
    phoneState.forum.posts = [...newPosts, ...(phoneState.forum.posts || [])].slice(0, 30);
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

  let storyIncomingLock = false;
  async function triggerIncomingStoryMessage({ manual = false, targetRoleId = '', reason = '' } = {}) {
    if (storyIncomingLock) return null;
    if (!phoneState) loadPhoneState();
    const stat = getLiveStatData();
    const roles = stat?.角色状态 || {};
    let targetId = safeText(targetRoleId).trim();
    if (!targetId) {
      const contactIds = Object.keys(phoneState.contacts || {});
      if (!contactIds.length) return null;
      const aliveIds = contactIds.filter(id => !/死亡|已故|阵亡/.test(safeText(roles[id]?.生死状态)));
      if (!aliveIds.length) return null;
      const offScene = aliveIds.filter(id => roles[id]?.当前在场 === false);
      const pool = offScene.length ? offScene : aliveIds;
      targetId = pool[Math.floor(Math.random() * pool.length)];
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

  function buildAvatarNode(roleId, name, sizeClass = '', workId = '') {
    const wrap = el('div', `xbw-p-avatar${sizeClass ? ` ${sizeClass}` : ''}`);
    const url = resolveCharacterAvatarUrl(roleId, name);
    if (url) {
      const img = el('img');
      img.src = url;
      img.alt = safeText(name || roleId);
      img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', () => {
        wrap.replaceChildren(buildMonogramAvatarSvg(roleId, name, workId));
      }, { once: true });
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

  function buildStickerCardNode(tag, { large = false, inline = false } = {}) {
    const cleanTag = safeText(tag).trim();
    const all = getAllStickers();
    const matched = all.find(s => s.tag === cleanTag) || all.find(s => cleanTag.includes(s.tag) || s.tag.includes(cleanTag));
    const cls = inline ? 'xbw-p-sticker-inline' : `xbw-p-sticker-card${large ? ' is-large' : ''}`;
    const card = el('span', cls);
    card.title = matched ? matched.tag : cleanTag;
    if (matched?.custom && matched.url) {
      const img = el('img');
      img.src = matched.url;
      img.alt = matched.tag;
      img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', () => {
        img.replaceWith(buildBuiltinStickerSvg({ tag: matched.tag, bg: '#1e293b', fg: '#34d399', face: 'happy', sub: matched.tag }));
      }, { once: true });
      card.appendChild(img);
    } else {
      card.appendChild(buildBuiltinStickerSvg(matched || { tag: cleanTag, bg: '#1e293b', fg: '#38bdf8', face: 'happy', sub: cleanTag.slice(0, 6) }));
    }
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

  function buildMessageBubbleNode(msg, bubbleClass = 'xbw-p-bubble') {
    const text = safeText(msg?.text ?? '');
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
  // 11. TERMINAL UI STATE & RENDERERS
  // =========================================================================
  const uiState = {
    open: false,
    activeTab: 'messages', // messages | contacts | forum | gacha | settings
    msgFilter: 'all', // all | dm | group
    openChatKey: '', // '' | 'dm:<id>' | 'group:<id>'
    stickerTrayOpen: false,
    plusDrawerOpen: false,
    mediaComposerMode: '', // '' | 'photo' | 'location'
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
    forumBoard: '全部',
    forumQuery: '',
    forumComposing: false,
    gachaPoolMode: 'alrest_blade',
    gachaCrystal: 'rare',
    gachaBooster: '',
    gachaBoosterCount: 0,
    gachaAnimating: false,
    gachaSilhouetteStep: 0,
    gachaLatestResults: [],
    gachaViewSubtab: 'pull', // pull | codex
    exportLogModalText: '',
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

  function ensureOverlayRoot() {
    ensurePhoneStyle();
    let root = DOC.getElementById(OVERLAY_ID);
    if (!root) {
      root = DOC.createElement('div');
      root.id = OVERLAY_ID;
      root.hidden = true;
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-modal', 'true');
      root.setAttribute('aria-label', '以太通讯终端');
      root.addEventListener('click', event => {
        if (event.target === root) closePhone();
      });
      DOC.body.appendChild(root);
    }
    return root;
  }

  function openPhone(initialTab = '') {
    loadPhoneState();
    syncInventoryFromMvu();
    if (initialTab && ['messages', 'contacts', 'forum', 'gacha', 'settings'].includes(initialTab)) {
      uiState.activeTab = initialTab;
    }
    uiState.open = true;
    renderPhone();
  }

  function closePhone() {
    uiState.open = false;
    const root = DOC.getElementById(OVERLAY_ID);
    if (root) root.hidden = true;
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
    uiState.openChatKey = chatKey || '';
    if (chatKey) {
      const { isGroup, targetId } = resolveThreadByChatKey(chatKey);
      if (!isGroup && phoneState.chats[targetId]) phoneState.chats[targetId].unread = 0;
      if (isGroup && phoneState.groups[targetId]) phoneState.groups[targetId].unread = 0;
      savePhoneState();
    }
    uiState.open = true;
    dismissFloatingBallNotify();
    updateFloatingBallUi();
    renderPhone();
  }

  function renderPhone() {
    if (!phoneState) loadPhoneState();
    const root = ensureOverlayRoot();
    root.setAttribute('data-theme', phonePrefs.theme || 'dark');
    if (!uiState.open) {
      root.hidden = true;
      updateFloatingBallUi();
      return;
    }
    const stat = getLiveStatData();
    const workId = activeWorkId(stat);
    const workName = safeText(stat?.世界?.大版本 || workId.toUpperCase());
    const chap = activeChapter(stat);
    const storyTime = safeText(stat?.世界?.时间点 || currentGameTimeLabel(stat));

    const shell = el('div', `xbw-p-shell${uiState.pokeShaking ? ' is-poke-shake' : ''}`);

    // Top Status Bar
    const sb = el('header', 'xbw-p-statusbar');
    const sbLeft = el('div', 'xbw-p-sb-left');
    sbLeft.appendChild(el('span', 'xbw-p-core-dot'));
    const titleWrap = el('div', 'xbw-p-title-wrap');
    titleWrap.appendChild(el('div', 'xbw-p-title', `以太通讯终端 · ${workName}`));
    titleWrap.appendChild(el('div', 'xbw-p-sub', `第${chap}章 · ${storyTime}${uiState.busyLabel ? ` · ${uiState.busyLabel}` : ''}`));
    sbLeft.appendChild(titleWrap);

    const sbActions = el('div', 'xbw-p-sb-actions');
    const syncCount = (phoneState.pendingAwakenings?.length || 0) + (phoneState.pendingStorySync || []).filter(s => !s.consumed).length;
    if (syncCount > 0) {
      const syncPill = el('button', 'xbw-p-icon-btn is-accent', `待同步 ${syncCount}`);
      syncPill.type = 'button';
      syncPill.title = '查看即将注入主线正文的终端与抽卡同步项';
      syncPill.addEventListener('click', () => {
        uiState.activeTab = 'settings';
        uiState.openChatKey = '';
        renderPhone();
      });
      sbActions.appendChild(syncPill);
    }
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
    sbActions.append(themeBtn, closeBtn);
    sb.append(sbLeft, sbActions);
    shell.appendChild(sb);

    if (uiState.toastText) {
      shell.appendChild(el('div', `xbw-p-toast${uiState.toastError ? ' is-err' : ''}`, uiState.toastText));
    }

    // Export <xbw_log> inline modal
    if (uiState.exportLogModalText) {
      const expCard = el('div', 'xbw-p-card is-highlight');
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

    // Main Body
    const body = el('main', 'xbw-p-body');
    try {
      if (uiState.activeTab === 'messages') renderMessagesTab(body);
      else if (uiState.activeTab === 'contacts') renderContactsTab(body);
      else if (uiState.activeTab === 'forum') renderForumTab(body);
      else if (uiState.activeTab === 'gacha') renderGachaTab(body);
      else renderSettingsTab(body);
    } catch (err) {
      const errCard = el('div', 'xbw-p-scroll');
      errCard.appendChild(el('div', 'xbw-p-card', `页面渲染异常：${safeText(err?.message || err)}`));
      body.appendChild(errCard);
    }
    shell.appendChild(body);

    // Bottom 5-Tab Navigation (auto-hidden when inside a DM / Group conversation or Group creation view!)
    const inSubView = uiState.activeTab === 'messages' && Boolean(uiState.openChatKey || uiState.creatingGroup);
    if (!inSubView) {
      const nav = el('nav', 'xbw-p-nav');
      nav.setAttribute('aria-label', '终端应用导航');
      const unread = totalUnreadCount();
      const tabs = [
        ['messages', '💬', '消息', unread],
        ['contacts', '👤', '通讯录', 0],
        ['forum', '🌐', '见闻坛', 0],
        ['gacha', '💎', '同调', 0],
        ['settings', '⚙️', '连接', 0],
      ];
      tabs.forEach(([id, ico, label, badge]) => {
        const btn = el('button', `xbw-p-tab${uiState.activeTab === id ? ' is-active' : ''}`);
        btn.type = 'button';
        btn.setAttribute('aria-selected', uiState.activeTab === id ? 'true' : 'false');
        btn.appendChild(el('span', 'xbw-p-tab-ico', ico));
        btn.appendChild(el('span', '', label));
        if (badge > 0) btn.appendChild(el('span', 'xbw-p-badge', badge > 99 ? '99+' : String(badge)));
        btn.addEventListener('click', () => {
          uiState.activeTab = id;
          if (id !== 'messages') {
            uiState.openChatKey = '';
            uiState.creatingGroup = false;
          }
          renderPhone();
        });
        nav.appendChild(btn);
      });
      shell.appendChild(nav);
    }

    root.replaceChildren(shell);
    root.hidden = false;
    updateFloatingBallUi();
  }

  // ---- TAB 1: MESSAGES (Inbox, Create Group, 1-on-1 DM & Group Chat) ----
  function renderMessagesTab(container) {
    if (uiState.creatingGroup) {
      renderCreateGroupView(container);
      return;
    }
    if (uiState.openChatKey) {
      renderConversationView(container, uiState.openChatKey);
      return;
    }
    const scroll = el('div', 'xbw-p-scroll');
    const toolbar = el('div', 'xbw-p-row');
    const filters = el('div', 'xbw-p-row-wrap');
    [['all', '全部'], ['dm', '私聊'], ['group', '群聊']].forEach(([f, label]) => {
      const b = el('button', `xbw-p-icon-btn${uiState.msgFilter === f ? ' is-accent' : ''}`, label);
      b.type = 'button';
      b.addEventListener('click', () => { uiState.msgFilter = f; renderPhone(); });
      filters.appendChild(b);
    });
    const acts = el('div', 'xbw-p-row-wrap');
    const incomingBtn = el('button', 'xbw-p-icon-btn', '查收来信');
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
        showToast(res ? '已收到最新剧情来信。' : '当前没有可发来信的联系人。', !res);
      } catch (err) {
        showToast(`来信生成失败：${err.message}`, true);
      } finally {
        uiState.busyLabel = '';
        renderPhone();
      }
    });
    const newGrpBtn = el('button', 'xbw-p-icon-btn is-accent', '+ 建群');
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
      Object.values(phoneState.contacts || {}).forEach(c => {
        const chat = phoneState.chats[c.id] || { messages: [], unread: 0, lastActive: c.addedAt || 0 };
        const last = chat.messages?.[chat.messages.length - 1];
        const preview = last ? formatMessagePreview(last) : '';
        rows.push({
          key: `dm:${c.id}`,
          kind: 'dm',
          id: c.id,
          name: c.name,
          sub: last ? `${last.sender === 'user' ? '我: ' : ''}${preview}` : (c.identity || '点击开始发消息'),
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
      const empty = el('div', 'xbw-p-card is-highlight');
      empty.appendChild(el('div', 'xbw-p-item-name', '还没有聊天会话'));
      empty.appendChild(el('div', 'xbw-p-muted', '去「通讯录」一键添加当前剧情中已经认识的同伴，或去「同调」抽一位稀有异刃，就能发消息、斗表情包和建群聊啦！'));
      const goRow = el('div', 'xbw-p-row-wrap');
      const goContacts = el('button', 'xbw-p-icon-btn is-accent', '前往通讯录添加联系人');
      goContacts.type = 'button';
      goContacts.addEventListener('click', () => { uiState.activeTab = 'contacts'; renderPhone(); });
      const goGacha = el('button', 'xbw-p-icon-btn is-gold', '前往核心同调抽卡');
      goGacha.type = 'button';
      goGacha.addEventListener('click', () => { uiState.activeTab = 'gacha'; renderPhone(); });
      goRow.append(goContacts, goGacha);
      empty.appendChild(goRow);
      scroll.appendChild(empty);
    } else {
      rows.forEach(item => {
        const btn = el('button', 'xbw-p-list-item');
        btn.type = 'button';
        btn.appendChild(buildAvatarNode(item.kind === 'dm' ? item.id : `GRP_${item.id}`, item.kind === 'dm' ? item.name : '群', '', item.workId));
        const main = el('div', 'xbw-p-item-main');
        const head = el('div', 'xbw-p-row');
        head.appendChild(el('div', 'xbw-p-item-name', item.name));
        head.appendChild(el('span', 'xbw-p-muted', item.time));
        main.append(head, el('div', 'xbw-p-item-preview', item.sub));
        btn.appendChild(main);
        if (item.unread > 0) {
          btn.appendChild(el('span', 'xbw-p-pill is-err', String(item.unread)));
        }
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
        scroll.appendChild(btn);
      });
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

    const contacts = Object.values(phoneState.contacts || {});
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
    const backBtn = el('button', 'xbw-p-icon-btn', '←');
    backBtn.type = 'button';
    backBtn.setAttribute('aria-label', '返回消息列表');
    backBtn.addEventListener('click', () => {
      uiState.openChatKey = '';
      uiState.stickerTrayOpen = false;
      uiState.plusDrawerOpen = false;
      uiState.mediaComposerMode = '';
      uiState.pendingReplyTo = null;
      uiState.batchMode = false;
      uiState.batchSelectedIds.clear();
      renderPhone();
    });
    head.appendChild(backBtn);
    const headAvatar = buildAvatarNode(isGroup ? `GRP_${targetId}` : targetId, isGroup ? '群' : contact.name, 'is-sm', contact?.workId);
    if (!isGroup) {
      headAvatar.title = `双击头像戳一戳 ${contact.name}`;
      headAvatar.addEventListener('dblclick', () => triggerPoke(chatKey, targetId, contact.name));
    }
    head.appendChild(headAvatar);
    const titleBox = el('div', 'xbw-p-item-main');
    titleBox.appendChild(el('div', 'xbw-p-item-name', isGroup ? `${group.name} (${group.memberIds.length}人)` : contact.name));
    titleBox.appendChild(el('div', 'xbw-p-sub', isGroup
      ? group.memberIds.map(id => phoneState.contacts[id]?.name || id).join('、')
      : (contact.identity || '以太通讯在线')));
    head.appendChild(titleBox);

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
      const recent = (thread.messages || []).slice(-4).map(m => `${m.sender === 'user' ? playerName : m.senderName}说「${formatMessagePreview(m)}」`).join('；');
      if (!recent) { showToast('当前还没有可同步的聊天内容。', true); return; }
      queueStorySyncItem(isGroup ? `群聊·${group.name}` : `私聊·${contact.name}`, recent);
      showToast('已加入正文联动队列，下一轮发送主线即可生效！');
    });
    const nudgeBtn = el('button', 'xbw-p-icon-btn', isGroup ? '接话' : '催一句');
    nudgeBtn.type = 'button';
    nudgeBtn.disabled = Boolean(uiState.busyLabel);
    nudgeBtn.addEventListener('click', async () => {
      uiState.busyLabel = isGroup ? '群员打字中…' : `${contact.name} 正在输入…`;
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
    head.append(exportBtn, batchBtn, syncBtn, nudgeBtn);
    if (isGroup) {
      const mgrBtn = el('button', `xbw-p-icon-btn${uiState.managingGroup ? ' is-accent' : ''}`, '管理');
      mgrBtn.type = 'button';
      mgrBtn.addEventListener('click', () => { uiState.managingGroup = !uiState.managingGroup; renderPhone(); });
      head.appendChild(mgrBtn);
    }
    container.appendChild(head);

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
      Object.values(phoneState.contacts || {}).forEach(c => {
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
      delGrp.addEventListener('click', () => {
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
      msgList.appendChild(el('div', 'xbw-p-muted', '发出第一条消息或点 + 发送照片/位置/表情包吧！双击对方头像可戳一戳。'));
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
          recBtn.title = '撤回此条起末尾连续用户消息并放回输入框重编辑';
          recBtn.addEventListener('click', () => {
            const res = recallLastUserTurn(chatKey, m.id);
            if (res.ok) {
              uiState.composerDraft = res.draftText || uiState.composerDraft;
              showToast(`已撤回 ${res.removed.length} 条消息并回填输入框。`);
              renderPhone();
            }
          });
          acts.appendChild(recBtn);
        }
        mHead.appendChild(acts);
      }

      col.appendChild(mHead);
      col.appendChild(buildMessageBubbleNode(m, 'xbw-p-bubble'));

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
    container.appendChild(msgList);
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
      delSelBtn.disabled = uiState.batchSelectedIds.size === 0;
      delSelBtn.addEventListener('click', () => {
        const res = batchDeleteThreadMessages(chatKey, [...uiState.batchSelectedIds]);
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
    }

    if (uiState.plusDrawerOpen) {
      const drawer = el('div', 'xbw-p-plus-drawer');
      const tiles = [
        ['📷', '照片卡', () => { uiState.mediaComposerMode = 'photo'; uiState.plusDrawerOpen = false; uiState.stickerTrayOpen = false; renderPhone(); }],
        ['📍', '发位置', () => { uiState.mediaComposerMode = 'location'; uiState.plusDrawerOpen = false; uiState.stickerTrayOpen = false; renderPhone(); }],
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
        if (st.custom && st.url) {
          const img = el('img');
          img.src = st.url;
          img.alt = st.tag;
          img.referrerPolicy = 'no-referrer';
          pick.appendChild(img);
        } else {
          pick.appendChild(buildBuiltinStickerSvg(st));
        }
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
      ? `在「${group.name}」发消息（支持 @成员名 / Shift+Enter 换行）…`
      : `发消息给 ${contact.name}（Shift+Enter 换行）…`;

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

  // ---- TAB 2: CONTACTS (Discover MVU Met, Added List, Search Worldbook, Custom NPC & Stickers) ----
  function renderContactsTab(container) {
    const scroll = el('div', 'xbw-p-scroll');
    const stat = getLiveStatData();
    const statRoles = stat?.角色状态 || {};

    // 1. Discover already-met characters from current MVU state
    const discovered = [];
    for (const [id, rec] of Object.entries(statRoles)) {
      if (!id || id.startsWith('$') || id === '__player__' || !rec || typeof rec !== 'object') continue;
      if (phoneState.contacts[id]) continue;
      discovered.push({ id, name: safeText(rec.显示名 || id), identity: safeText(rec.身份标签 || '当前剧情已结识'), aff: rec.好感度 ?? 0 });
    }
    if (discovered.length) {
      const discHead = el('div', 'xbw-p-sec-head');
      discHead.appendChild(el('span', '', `发现已结识角色（${discovered.length} 人可直接加好友）`));
      const addAllBtn = el('button', 'xbw-p-icon-btn is-accent', '一键全部添加');
      addAllBtn.type = 'button';
      addAllBtn.addEventListener('click', () => {
        discovered.forEach(item => addContactInternal(item.id, { name: item.name, identity: item.identity, source: 'mvu' }));
        showToast(`已一键添加 ${discovered.length} 位已结识同伴！`);
        renderPhone();
      });
      discHead.appendChild(addAllBtn);
      scroll.appendChild(discHead);
      discovered.forEach(item => {
        const card = el('div', 'xbw-p-card is-highlight');
        const row = el('div', 'xbw-p-row');
        const left = el('div', 'xbw-p-row');
        left.appendChild(buildAvatarNode(item.id, item.name, 'is-sm'));
        const info = el('div', 'xbw-p-item-main');
        info.append(el('div', 'xbw-p-item-name', item.name), el('div', 'xbw-p-muted', `${item.identity} · 好感 ${item.aff}`));
        left.appendChild(info);
        const addBtn = el('button', 'xbw-p-icon-btn is-accent', '+ 添加');
        addBtn.type = 'button';
        addBtn.addEventListener('click', () => {
          addContactInternal(item.id, { name: item.name, identity: item.identity, source: 'mvu' });
          showToast(`已添加「${item.name}」为联系人！`);
          renderPhone();
        });
        row.append(left, addBtn);
        card.appendChild(row);
        scroll.appendChild(card);
      });
    }

    // 2. Added Contacts List
    const addedList = Object.values(phoneState.contacts || {});
    scroll.appendChild(el('div', 'xbw-p-sec-head', `已添加联系人（${addedList.length}）`));
    if (!addedList.length) {
      scroll.appendChild(el('div', 'xbw-p-card', '暂未添加联系人。可在上方添加剧情已结识同伴，或在下方搜索全系列角色。'));
    } else {
      addedList.forEach(c => {
        const forumCheck = canCharacterUseForum(c.id, stat);
        const card = el('div', 'xbw-p-card');
        const row = el('div', 'xbw-p-row');
        const left = el('div', 'xbw-p-row');
        left.appendChild(buildAvatarNode(c.id, c.name, '', c.workId));
        const info = el('div', 'xbw-p-item-main');
        info.appendChild(el('div', 'xbw-p-item-name', c.name));
        info.appendChild(el('div', 'xbw-p-muted', `${c.identity || '同伴'} · ${forumCheck.allowed ? `论坛马甲：${forumCheck.handle}` : '不参与论坛评价'}`));
        left.appendChild(info);
        const acts = el('div', 'xbw-p-row-wrap');
        const chatBtn = el('button', 'xbw-p-icon-btn is-accent', '发消息');
        chatBtn.type = 'button';
        chatBtn.addEventListener('click', () => {
          uiState.activeTab = 'messages';
          uiState.openChatKey = `dm:${c.id}`;
          renderPhone();
        });
        const editBtn = el('button', 'xbw-p-icon-btn', '头像/备注');
        editBtn.type = 'button';
        editBtn.addEventListener('click', () => {
          uiState.editingContactId = uiState.editingContactId === c.id ? '' : c.id;
          renderPhone();
        });
        acts.append(chatBtn, editBtn);
        row.append(left, acts);
        card.appendChild(row);

        if (uiState.editingContactId === c.id) {
          const avIn = el('input');
          avIn.type = 'text';
          avIn.placeholder = '自定义头像图床链接 (https://...)，留空则自动复用状态栏自定义图/徽章';
          avIn.value = c.customAvatarUrl || '';
          const noteIn = el('input');
          noteIn.type = 'text';
          noteIn.placeholder = '性格/关系补充备注（会注入发消息提示词）';
          noteIn.value = c.personaNote || '';
          const btnRow = el('div', 'xbw-p-row-wrap');
          const saveBtn = el('button', 'xbw-p-icon-btn is-accent', '保存修改');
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
          const delBtn = el('button', 'xbw-p-icon-btn is-danger', '删除联系人');
          delBtn.type = 'button';
          delBtn.addEventListener('click', () => {
            delete phoneState.contacts[c.id];
            savePhoneState();
            uiState.editingContactId = '';
            showToast(`已移除联系人「${c.name}」。`);
            renderPhone();
          });
          btnRow.append(saveBtn, delBtn);
          card.append(avIn, noteIn, btnRow);
        }
        scroll.appendChild(card);
      });
    }

    // 3. Search Full Worldbook Characters (110+ across 7 works — local container update preserves IME focus!)
    const searchCard = el('div', 'xbw-p-card');
    searchCard.appendChild(el('div', 'xbw-p-sec-head', '按世界书添加联系人（全 7 部作品）'));
    const searchBar = el('div', 'xbw-p-row');
    const workSel = el('select');
    workSel.style.width = '112px';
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
    const wbResultsWrap = el('div', '');
    wbResultsWrap.style.display = 'flex';
    wbResultsWrap.style.flexDirection = 'column';
    wbResultsWrap.style.gap = '7px';

    const paintWbResults = () => {
      const kw = safeText(uiState.contactSearch).trim().toLowerCase();
      const wbChars = getAllWorldbookCharacters().filter(p => {
        if (!p?.id || !p?.name) return false;
        if (uiState.contactWorkFilter !== 'all' && safeText(p.work).toLowerCase() !== uiState.contactWorkFilter) return false;
        if (kw && !safeText(p.name).toLowerCase().includes(kw) && !safeText(p.id).toLowerCase().includes(kw)) return false;
        return true;
      }).slice(0, 12);
      const nodes = [];
      if (!wbChars.length) {
        nodes.push(el('div', 'xbw-p-muted', '未匹配到世界书角色，可换关键词或在下方添加自定义联系人。'));
      } else {
        wbChars.forEach(p => {
          const already = Boolean(phoneState.contacts[p.id]);
          const metInStory = Boolean(statRoles[p.id]);
          const r = el('div', 'xbw-p-row');
          const left = el('div', 'xbw-p-row');
          left.appendChild(buildAvatarNode(p.id, p.name, 'is-sm', p.work));
          const box = el('div', 'xbw-p-item-main');
          box.appendChild(el('div', 'xbw-p-item-name', `${p.name} [${safeText(p.work).toUpperCase()}]`));
          box.appendChild(el('div', 'xbw-p-muted', metInStory ? '已在当前正文结识' : '尚未在正文登场（提前建联）'));
          left.appendChild(box);
          const b = el('button', `xbw-p-icon-btn${already ? '' : ' is-accent'}`, already ? '已添加' : '+ 添加');
          b.type = 'button';
          b.disabled = already;
          b.addEventListener('click', () => {
            addContactInternal(p.id, { name: p.name, identity: p.identity || p.raceIdentity || '角色', faction: p.faction || '', workId: p.work || 'xb2', source: 'worldbook' });
            showToast(`已添加「${p.name}」为联系人！`);
            renderPhone();
          });
          r.append(left, b);
          nodes.push(r);
        });
      }
      wbResultsWrap.replaceChildren(...nodes);
    };
    workSel.addEventListener('change', () => { uiState.contactWorkFilter = workSel.value; paintWbResults(); });
    kwIn.addEventListener('input', () => { uiState.contactSearch = kwIn.value; paintWbResults(); });
    searchBar.append(workSel, kwIn);
    searchCard.append(searchBar, wbResultsWrap);
    paintWbResults();
    scroll.appendChild(searchCard);

    // 4. Add Custom NPC + Custom Sticker Manager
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
    scroll.appendChild(customCard);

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
    scroll.appendChild(stickerCard);
    container.appendChild(scroll);
  }

  // ---- TAB 3: WORLD LORE FORUM (Regional Search + Background-Gated Character Comments) ----
  function renderForumTab(container) {
    const scroll = el('div', 'xbw-p-scroll');
    const stat = getLiveStatData();
    const workId = activeWorkId(stat);
    const cfg = FORUM_WORK_CONFIG[workId] || FORUM_WORK_CONFIG.xb2;
    if (phoneState.forum.workId !== workId) {
      phoneState.forum = { workId, posts: (cfg.starterPosts || []).map(p => ({ ...p, comments: [...(p.comments || [])] })) };
      savePhoneState();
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
    const genBtn = el('button', 'xbw-p-icon-btn is-accent', '刷见闻');
    genBtn.type = 'button';
    genBtn.disabled = Boolean(uiState.busyLabel);
    genBtn.addEventListener('click', async () => {
      uiState.busyLabel = '采集各地见闻中…';
      renderPhone();
      try {
        const posts = await generateForumPosts({ query: uiState.forumQuery.trim(), board: uiState.forumBoard });
        showToast(`已刷新 ${posts.length} 条最新见闻帖！`);
      } catch (err) {
        showToast(`刷新论坛失败：${err.message}`, true);
      } finally {
        uiState.busyLabel = '';
        renderPhone();
      }
    });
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
        top.append(el('span', 'xbw-p-pill is-ok', p.board || '见闻'), el('span', 'xbw-p-pill', p.region || '各地'), el('span', 'xbw-p-muted', `${p.author} · ${p.time || ''}`));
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
  }

  // ---- TAB 4: CORE CRYSTAL RESONANCE GACHA (Authentic XB2 + Cross-Work Origin Pool) ----
  function renderGachaTab(container) {
    const scroll = el('div', 'xbw-p-scroll');
    const g = phoneState.gacha;
    const seedGroup = SAVE_SEED_GROUPS[g.seedGroupIndex % SAVE_SEED_GROUPS.length] || SAVE_SEED_GROUPS[0];

    // Subtab switcher + Pool Switcher
    const topBar = el('div', 'xbw-p-row');
    const subWrap = el('div', 'xbw-p-row-wrap');
    [['pull', '核心同调'], ['codex', `异刃图鉴 (${g.ownedRareIds.length}/${RARE_BLADE_POOL.length})`]].forEach(([id, label]) => {
      const b = el('button', `xbw-p-icon-btn${uiState.gachaViewSubtab === id ? ' is-accent' : ''}`, label);
      b.type = 'button';
      b.addEventListener('click', () => { uiState.gachaViewSubtab = id; renderPhone(); });
      subWrap.appendChild(b);
    });
    const supplyBtn = el('button', 'xbw-p-icon-btn is-gold', '+ 测试补给');
    supplyBtn.type = 'button';
    supplyBtn.title = '补充测试用核心水晶与增幅器，方便立刻实测抽卡';
    supplyBtn.addEventListener('click', () => {
      g.crystals.common += 5;
      g.crystals.rare += 3;
      g.crystals.legendary += 2;
      Object.keys(IDEA_BOOSTERS).forEach(k => { g.boosters[k] = Number(g.boosters[k] || 0) + 3; });
      savePhoneState();
      showToast('已发放测试补给：普通×5、稀有×3、史诗×2、四系增幅器各×3！');
      renderPhone();
    });
    topBar.append(subWrap, supplyBtn);
    scroll.appendChild(topBar);

    if (uiState.gachaViewSubtab === 'codex') {
      renderGachaCodexView(scroll);
      container.appendChild(scroll);
      return;
    }

    // Pool Switcher Card
    const poolRow = el('div', 'xbw-p-grid-2');
    [
      ['alrest_blade', '阿尔斯特·核心水晶池', '原版22位稀有异刃（不重复）'],
      ['origin_hero', '起源·时空英雄共鸣', '跨7作世界书角色召唤体'],
    ].forEach(([mode, title, sub]) => {
      const btn = el('button', `xbw-p-choice${uiState.gachaPoolMode === mode ? ' is-selected' : ''}`);
      btn.type = 'button';
      btn.append(el('span', '', title), el('small', 'xbw-p-muted', sub));
      btn.addEventListener('click', () => { uiState.gachaPoolMode = mode; renderPhone(); });
      poolRow.appendChild(btn);
    });
    scroll.appendChild(poolRow);

    // Resonance Stage + Pity Bar
    const crystal = CRYSTAL_TYPES[uiState.gachaCrystal] || CRYSTAL_TYPES.rare;
    const stage = el('div', 'xbw-p-gacha-stage');
    const orb = el('div', `xbw-p-crystal-orb${uiState.gachaAnimating ? ' is-pulsing' : ''}`);
    orb.style.background = `linear-gradient(135deg, ${crystal.color}, #0f172a)`;
    const inner = el('span', 'xbw-p-crystal-inner', uiState.gachaAnimating ? `${uiState.gachaSilhouetteStep}/3` : '◈');
    orb.appendChild(inner);
    stage.appendChild(orb);

    if (uiState.gachaAnimating) {
      const hints = ['正在注入以太共鸣…', '第一道剪影闪过…', '第二道剪影逼近…', '核心绽放——揭晓真身！'];
      stage.appendChild(el('div', 'xbw-p-item-name', hints[uiState.gachaSilhouetteStep] || '同调共鸣中…'));
    } else {
      stage.appendChild(el('div', 'xbw-p-item-name', `${crystal.label} · ${seedGroup.label}`));
      stage.appendChild(el('div', 'xbw-p-muted', `已抽 ${g.totalPulls} 次 · 稀有图鉴 ${g.ownedRareIds.length}/${RARE_BLADE_POOL.length} · 保底进度 ${g.pityPoints}/100（满100必出未拥有稀有）`));
    }
    const pityBar = el('div', 'xbw-p-pity-bar');
    const pityFill = el('div', 'xbw-p-pity-fill');
    pityFill.style.width = `${clamp(g.pityPoints, 0, 100)}%`;
    pityBar.appendChild(pityFill);
    stage.appendChild(pityBar);
    scroll.appendChild(stage);

    // Crystal Type Selector
    const cGrid = el('div', 'xbw-p-grid-3');
    Object.values(CRYSTAL_TYPES).forEach(c => {
      const btn = el('button', `xbw-p-choice${uiState.gachaCrystal === c.id ? ' is-selected' : ''}`);
      btn.type = 'button';
      btn.append(
        el('span', '', c.shortLabel + '水晶'),
        el('small', 'xbw-p-muted', `余 ${g.crystals[c.id] || 0} · +${c.pityPoints}保底`),
      );
      btn.addEventListener('click', () => { uiState.gachaCrystal = c.id; renderPhone(); });
      cGrid.appendChild(btn);
    });
    scroll.appendChild(cGrid);

    // 4 Idea Boosters Selector
    const bCard = el('div', 'xbw-p-card');
    const bHead = el('div', 'xbw-p-row');
    bHead.appendChild(el('div', 'xbw-p-sec-head', '心相增幅器（定向属性，单次最多投 5 个）'));
    if (uiState.gachaBooster) {
      const clearB = el('button', 'xbw-p-icon-btn', '不投增幅器');
      clearB.type = 'button';
      clearB.addEventListener('click', () => { uiState.gachaBooster = ''; uiState.gachaBoosterCount = 0; renderPhone(); });
      bHead.appendChild(clearB);
    }
    bCard.appendChild(bHead);
    const bGrid = el('div', 'xbw-p-grid-2');
    Object.values(IDEA_BOOSTERS).forEach(b => {
      const active = uiState.gachaBooster === b.id;
      const btn = el('button', `xbw-p-choice${active ? ' is-selected' : ''}`);
      btn.type = 'button';
      btn.append(
        el('span', '', `${b.label}（${b.elements.join('/')}）`),
        el('small', 'xbw-p-muted', `库存 ${g.boosters[b.id] || 0}${active ? ` · 投入 ${uiState.gachaBoosterCount}` : ''}`),
      );
      btn.addEventListener('click', () => {
        if (uiState.gachaBooster === b.id) {
          const maxUse = Math.min(5, Number(g.boosters[b.id] || 0));
          uiState.gachaBoosterCount = maxUse > 0 ? ((uiState.gachaBoosterCount % maxUse) + 1) : 0;
        } else {
          uiState.gachaBooster = b.id;
          uiState.gachaBoosterCount = Math.min(1, Number(g.boosters[b.id] || 0));
        }
        renderPhone();
      });
      bGrid.appendChild(btn);
    });
    bCard.appendChild(bGrid);
    scroll.appendChild(bCard);

    // Pull Action Buttons
    const runPulls = async count => {
      if (uiState.gachaAnimating) return;
      const available = Number(g.crystals[uiState.gachaCrystal] || 0);
      if (available < count) {
        showToast(`${crystal.label}不足 ${count} 颗（当前仅剩 ${available} 颗），可点右上角“+ 测试补给”。`, true);
        return;
      }
      const reducedMotion = Boolean(apiSettings.skipGachaAnimation)
        || Boolean(HOST.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
      if (!reducedMotion) {
        uiState.gachaAnimating = true;
        for (const step of [1, 2, 3]) {
          uiState.gachaSilhouetteStep = step;
          renderPhone();
          await new Promise(r => HOST.setTimeout(r, 260));
        }
        uiState.gachaAnimating = false;
      }
      const results = [];
      for (let i = 0; i < count; i += 1) {
        const useB = i === 0 ? uiState.gachaBoosterCount : 0;
        const r = rollSingleResonance({
          crystalType: uiState.gachaCrystal,
          boosterId: uiState.gachaBooster,
          boosterCount: useB,
          poolMode: uiState.gachaPoolMode,
        });
        if (!r.ok) { showToast(r.error, true); break; }
        results.push(r);
      }
      if (results.length) {
        uiState.gachaLatestResults = results;
        if (uiState.gachaBooster) {
          uiState.gachaBoosterCount = Math.min(uiState.gachaBoosterCount, Number(g.boosters[uiState.gachaBooster] || 0));
        }
        mirrorCrystalDeltaToMvu(crystal.itemName, g.crystals[crystal.id]);
        const rareHit = results.find(x => x.result.isRare);
        showToast(rareHit
          ? `✨ 核心共鸣成功！唤醒了 ${rareHit.result.rarity}「${rareHit.result.name}」！`
          : `同调完成，获得 ${results.length} 名通用异刃（可留作护卫或放生换增幅器）。`);
      }
      renderPhone();
    };

    const pullRow = el('div', 'xbw-p-grid-2');
    const pull1 = el('button', 'xbw-p-icon-btn is-accent', `开始同调 ×1`);
    pull1.type = 'button';
    pull1.style.minHeight = '44px';
    pull1.disabled = uiState.gachaAnimating;
    pull1.addEventListener('click', () => runPulls(1));
    const pull5 = el('button', 'xbw-p-icon-btn is-gold', `连续同调 ×5`);
    pull5.type = 'button';
    pull5.style.minHeight = '44px';
    pull5.disabled = uiState.gachaAnimating;
    pull5.addEventListener('click', () => runPulls(5));
    pullRow.append(pull1, pull5);
    scroll.appendChild(pullRow);

    // Latest Pull Results with 1-Click Deploy to Status Bar & Story + Add Friend + Release
    if (uiState.gachaLatestResults.length) {
      scroll.appendChild(el('div', 'xbw-p-sec-head', '本次同调结果'));
      uiState.gachaLatestResults.forEach(({ result, pityTriggered }) => {
        const card = el('div', `xbw-p-card${result.isRare ? ' is-gold' : ''}`);
        const top = el('div', 'xbw-p-row');
        const left = el('div', 'xbw-p-row');
        left.appendChild(buildAvatarNode(result.id, result.name, '', 'xb2'));
        const info = el('div', 'xbw-p-item-main');
        info.appendChild(el('div', 'xbw-p-item-name', `${result.name} · ${result.rarity}`));
        info.appendChild(el('div', 'xbw-p-muted', `${result.element}属性 · ${result.weapon} · ${result.power}${pityTriggered ? ' · 【保底触发】' : ''}`));
        left.appendChild(info);
        top.appendChild(left);
        card.appendChild(top);
        card.appendChild(el('div', 'xbw-p-post-body', `「${result.greeting}」`));

        const acts = el('div', 'xbw-p-row-wrap');
        const deployBtn = el('button', 'xbw-p-icon-btn is-accent', '写入状态栏并融入剧情');
        deployBtn.type = 'button';
        deployBtn.addEventListener('click', async () => {
          const res = await deployPullToStoryAndStatusBar(result, { addAsFriend: true });
          showToast(res.mvuCommitted
            ? `已将「${result.name}」写入状态栏、加为小手机好友，下轮主剧情将自然演出觉醒登场！`
            : `已将「${result.name}」加入剧情觉醒同步队列与小手机好友！`);
          renderPhone();
        });
        acts.appendChild(deployBtn);
        if (result.isCommonBlade) {
          const relBtn = el('button', 'xbw-p-icon-btn', '放生换增幅器 +8保底');
          relBtn.type = 'button';
          relBtn.addEventListener('click', () => {
            const res = releaseCommonBlade(result.id);
            if (res.ok) {
              uiState.gachaLatestResults = uiState.gachaLatestResults.filter(x => x.result.id !== result.id);
              showToast(`已返还云海，获得 ${res.boosterName} ×1 与保底 +${res.pityAdded} 点！`);
              renderPhone();
            }
          });
          acts.appendChild(relBtn);
        }
        card.appendChild(acts);
        scroll.appendChild(card);
      });
    }
    container.appendChild(scroll);
  }

  function renderGachaCodexView(scroll) {
    const g = phoneState.gacha;
    scroll.appendChild(el('div', 'xbw-p-sec-head', `原版阿尔斯特稀有异刃图鉴（已唤醒 ${g.ownedRareIds.length} / ${RARE_BLADE_POOL.length}）`));
    RARE_BLADE_POOL.forEach(b => {
      const owned = g.ownedRareIds.includes(b.id);
      const card = el('div', `xbw-p-card${owned ? ' is-gold' : ''}`);
      const row = el('div', 'xbw-p-row');
      const left = el('div', 'xbw-p-row');
      left.appendChild(buildAvatarNode(b.id, owned ? b.name : '？', 'is-sm', 'xb2'));
      const info = el('div', 'xbw-p-item-main');
      info.appendChild(el('div', 'xbw-p-item-name', owned ? `${b.name} (${b.rarity})` : `未同调 · ${b.element}属性 ${b.weapon}`));
      info.appendChild(el('div', 'xbw-p-muted', owned ? `${b.element}·${b.weapon}·${b.persona.slice(0, 42)}…` : `提示：配合对应属性增幅器更易唤醒`));
      left.appendChild(info);
      row.appendChild(left);
      if (owned) {
        const depBtn = el('button', 'xbw-p-icon-btn is-accent', '入队/发信');
        depBtn.type = 'button';
        depBtn.addEventListener('click', async () => {
          await deployPullToStoryAndStatusBar({ ...b, isRare: true, crystalType: 'rare' }, { addAsFriend: true });
          showToast(`已将「${b.name}」同步到状态栏并加为联系人！`);
          renderPhone();
        });
        row.appendChild(depBtn);
      }
      card.appendChild(row);
      scroll.appendChild(card);
    });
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
    pills.append(
      el('span', `xbw-p-pill${hasGenRaw ? ' is-ok' : ' is-warn'}`, hasGenRaw ? 'generateRaw 就绪' : 'generateRaw 未探测'),
      el('span', `xbw-p-pill${hasGen ? ' is-ok' : ' is-warn'}`, hasGen ? 'generate 就绪' : 'generate 未探测'),
      el('span', `xbw-p-pill${consoleBridge() ? ' is-ok' : ' is-err'}`, consoleBridge() ? 'XBW 控制台桥已连' : '控制台桥未连'),
      el('span', 'xbw-p-pill is-ok', `预设：${presets.loaded || '当前默认'} (${presets.names.length})`),
    );
    diagCard.appendChild(pills);
    scroll.appendChild(diagCard);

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
      const srcSel = el('select');
      [['openai', 'OpenAI 兼容'], ['claude', 'Claude'], ['openrouter', 'OpenRouter'], ['custom', 'Custom']].forEach(([v, l]) => {
        const o = el('option', '', l); o.value = v; if (apiSettings.customSource === v) o.selected = true; srcSel.appendChild(o);
      });
      const urlIn = el('input'); urlIn.type = 'text'; urlIn.placeholder = 'API Base URL（如 https://api.openai.com/v1）'; urlIn.value = apiSettings.customApiUrl || '';
      const modIn = el('input'); modIn.type = 'text'; modIn.placeholder = '模型名（如 gpt-4o-mini / gemini-2.5-flash）'; modIn.value = apiSettings.customModel || '';
      const keyIn = el('input'); keyIn.type = 'password'; keyIn.placeholder = 'API Key（仅存本机浏览器 localStorage，绝不写入存档或世界书）'; keyIn.value = apiSettings.customApiKey || '';
      const saveApiBtn = el('button', 'xbw-p-icon-btn is-accent', '保存副 API 配置');
      saveApiBtn.type = 'button';
      saveApiBtn.addEventListener('click', () => {
        const cleanUrl = sanitizeApiBaseUrl(urlIn.value);
        if (urlIn.value.trim() && !cleanUrl) { showToast('API 地址必须是合法的 http:// 或 https:// 地址。', true); return; }
        saveApiSettings({ ...apiSettings, customSource: srcSel.value, customApiUrl: cleanUrl, customModel: safeText(modIn.value).trim(), customApiKey: safeText(keyIn.value).trim() });
        showToast('自定义副 API 配置已保存到本机。');
      });
      apiCard.append(srcSel, urlIn, modIn, keyIn, saveApiBtn);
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
    testRow.appendChild(testBtn);
    apiCard.append(el('div', 'xbw-p-muted', '聊天文风指令（去八股约束）：'), styleIn, testRow);
    scroll.appendChild(apiCard);

    // Appearance, Floating Ball & Bidirectional Sync Controls
    const uiCard = el('div', 'xbw-p-card');
    uiCard.appendChild(el('div', 'xbw-p-sec-head', '终端外观、悬浮球与读卡偏好'));
    const makeToggle = (label, checked, onChange) => {
      const r = el('div', 'xbw-p-row');
      r.appendChild(el('span', 'xbw-p-muted', label));
      const b = el('button', `xbw-p-icon-btn${checked ? ' is-accent' : ''}`, checked ? '已开启' : '已关闭');
      b.type = 'button';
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
      makeToggle('显示桌面可拖拽悬浮球（未读角标与侧边来信提示）', phonePrefs.floatingBallEnabled !== false, v => {
        savePhonePrefs({ ...phonePrefs, floatingBallEnabled: v });
        updateFloatingBallUi();
      }),
      makeToggle('正文内联 <xbw_msg> 消息卡渲染', apiSettings.inlineStoryCards !== false, v => {
        saveApiSettings({ ...apiSettings, inlineStoryCards: v });
        hydrateMainlineCards(true);
      }),
      makeToggle('正文 <xbw_log> 通讯记录卡默认折叠', phonePrefs.logDefaultCollapsed !== false, v => {
        savePhonePrefs({ ...phonePrefs, logDefaultCollapsed: v });
        hydrateMainlineCards(true);
      }),
    );
    const exportAllRow = el('div', 'xbw-p-row');
    const exportAllBtn = el('button', 'xbw-p-btn is-secondary', '导出全部对话为标准 <xbw_log>');
    exportAllBtn.type = 'button';
    exportAllBtn.addEventListener('click', () => {
      const statNow = getLiveStatData();
      const playerName = safeText(statNow?.玩家?.姓名 || '玩家');
      const txt = formatXbwLog({ playerName });
      if (!txt) {
        showToast('当前暂无非空私聊或群聊记录可导出。', true);
        return;
      }
      uiState.exportLogModalText = txt;
      renderPhone();
    });
    exportAllRow.appendChild(exportAllBtn);
    uiCard.appendChild(exportAllRow);
    scroll.appendChild(uiCard);

    // Bidirectional Sync Controls & Pending Queue Viewer
    const syncCard = el('div', 'xbw-p-card');
    syncCard.appendChild(el('div', 'xbw-p-sec-head', '世界书与正文双向联动'));
    syncCard.append(
      makeToggle('允许手机与抽卡动态同步给主线正文（0008 EJS）', phoneState.syncToStoryEnabled !== false, v => { phoneState.syncToStoryEnabled = v; savePhoneState(); }),
      makeToggle('私聊/群聊关键约定自动记入正文联动队列', apiSettings.autoSyncChatToStory !== false, v => { saveApiSettings({ ...apiSettings, autoSyncChatToStory: v }); }),
      makeToggle('主线新楼层后自动引动熟人发来一条私信', apiSettings.autoTriggerFromStory !== false, v => { saveApiSettings({ ...apiSettings, autoTriggerFromStory: v }); }),
      makeToggle('跳过核心水晶同调三段剪影演出', apiSettings.skipGachaAnimation === true, v => { saveApiSettings({ ...apiSettings, skipGachaAnimation: v }); }),
    );

    const activeSyncItems = (phoneState.pendingStorySync || []).filter(x => !x.consumed);
    const activeAwakenings = phoneState.pendingAwakenings || [];
    syncCard.appendChild(el('div', 'xbw-p-sec-head', `下一轮主线将自动注入的同步项（${activeAwakenings.length + activeSyncItems.length}）`));
    if (!activeAwakenings.length && !activeSyncItems.length) {
      syncCard.appendChild(el('div', 'xbw-p-muted', '当前队列为空 —— 平时 0008 条目渲染为严格 0 字符，不占额外上下文。'));
    } else {
      activeAwakenings.forEach(a => syncCard.appendChild(el('div', 'xbw-p-comment', `【新同调觉醒】${a.name}（${a.element}·${a.weapon}）`)));
      activeSyncItems.forEach(s => syncCard.appendChild(el('div', 'xbw-p-comment', `【${s.kindLabel}】${s.text}`)));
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
    const playerName = safeText(opts.playerName || getLiveStatData()?.玩家?.姓名 || '玩家').trim() || '玩家';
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
    const livePlayer = safeText(opts.playerName || stat?.玩家?.姓名 || '').trim();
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
    const livePlayer = safeText((stat || getLiveStatData())?.玩家?.姓名 || '').trim();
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
            senderName: fromIsUser ? safeText((stat || getLiveStatData())?.玩家?.姓名 || '玩家') : (from || g.name || '群成员'),
          };
        }
      }
    }

    const peerRaw = fromIsUser ? to : from;
    if (!peerRaw) return null;

    // Resolve against existing contacts, worldbook profiles, or Rare Blade catalog
    const peerClean = peerRaw.replace(/[（(][^）)]*[）)]\s*$/, '').trim();
    let matchedId = '';
    for (const [cid, c] of Object.entries(phoneState.contacts || {})) {
      if (cid === peerRaw || c?.name === peerRaw || (peerClean && c?.name === peerClean)) {
        matchedId = cid;
        break;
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
        if (rid === peerRaw || rec?.姓名 === peerRaw) {
          matchedId = rid;
          break;
        }
      }
    }
    const roleId = matchedId || peerRaw;
    const contact = phoneState.contacts[roleId] || null;
    return {
      isGroup: false,
      targetId: roleId,
      chatKey: `dm:${roleId}`,
      title: contact?.name || resolveCharacterProfile(roleId)?.name || peerRaw,
      senderIsUser: fromIsUser,
      senderName: fromIsUser ? safeText((stat || getLiveStatData())?.玩家?.姓名 || '玩家') : (contact?.name || peerRaw),
    };
  }

  function parseMainlinePhoneTags(rawText) {
    const src = safeText(rawText ?? '');
    const msgs = [];
    const calls = [];
    const logs = [];
    let match;

    const msgRe = /<xbw_msg\b([^>]*)>([\s\S]*?)<\/xbw_msg>/gi;
    while ((match = msgRe.exec(src)) !== null) {
      const attrs = parseXmlAttrs(match[1]);
      const body = normalizeInlineTagText(match[2]);
      if (!body) continue;
      msgs.push({
        from: decodeXmlEntities(attrs.from || attrs.sender || '').trim(),
        to: decodeXmlEntities(attrs.to || attrs.target || '玩家').trim(),
        time: decodeXmlEntities(attrs.time || '').trim(),
        text: body,
        index: match.index,
      });
    }

    const callRe = /<xbw_call\b([^>]*)(?:\/>|>[\s\S]*?<\/xbw_call>)/gi;
    while ((match = callRe.exec(src)) !== null) {
      const attrs = parseXmlAttrs(match[1]);
      const charName = decodeXmlEntities(attrs.char || attrs.name || attrs.from || '').trim();
      const intent = decodeXmlEntities(attrs.intent || attrs.reason || '').trim();
      if (charName) calls.push({ char: charName, intent, index: match.index });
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

    // 2. Hydrate <xbw_msg> tags with adjacent same-counterpart merging
    const msgNodes = Array.from(mesText.querySelectorAll('xbw_msg')).filter(n => n.dataset.xbwHydrated !== '1');
    if (msgNodes.length) {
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

      if (apiSettings.inlineStoryCards !== false) {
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
      }
    }

    return mutated;
  }

  function hydrateMainlineCards(force = false) {
    try {
      const list = Array.from(DOC.querySelectorAll('.mes .mes_text, .mes_text'));
      list.forEach(node => { hydrateMessageElement(node, force); });
    } catch {}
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

  function ensureFloatingBall() {
    ensurePhoneStyle();
    let ball = DOC.getElementById(FLOATING_BALL_ID);
    if (phonePrefs.floatingBallEnabled === false) {
      if (ball) ball.hidden = true;
      return null;
    }
    if (!ball && DOC.body) {
      ball = DOC.createElement('div');
      ball.id = FLOATING_BALL_ID;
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
        const rect = ball.getBoundingClientRect ? ball.getBoundingClientRect() : { left: 20, top: 20 };
        dragging = true;
        moved = false;
        startX = p.clientX;
        startY = p.clientY;
        origLeft = rect.left;
        origTop = rect.top;
      };
      const onMove = ev => {
        if (!dragging) return;
        const p = ev.touches ? ev.touches[0] : ev;
        const dx = p.clientX - startX;
        const dy = p.clientY - startY;
        if (Math.abs(dx) > 5 || Math.abs(dy) > 5) moved = true;
        if (!moved) return;
        const vw = HOST.innerWidth || 1024;
        const vh = HOST.innerHeight || 768;
        const left = clamp(origLeft + dx, 8, Math.max(8, vw - 60));
        const top = clamp(origTop + dy, 8, Math.max(8, vh - 60));
        ball.style.left = `${left}px`;
        ball.style.top = `${top}px`;
        ball.style.right = 'auto';
        ball.style.bottom = 'auto';
      };
      const onUp = ev => {
        if (ev?.type === 'mouseup' && Date.now() - lastTouchTs < 650) return;
        if (ev?.type === 'touchend') lastTouchTs = Date.now();
        if (!dragging) return;
        dragging = false;
        if (moved) {
          const left = parseFloat(ball.style.left);
          const top = parseFloat(ball.style.top);
          if (Number.isFinite(left) && Number.isFinite(top)) {
            savePhonePrefs({ ...phonePrefs, ballPos: { left: Math.round(left), top: Math.round(top) } });
          }
          updateFloatingBallUi();
        } else {
          togglePhone();
        }
      };

      ball.addEventListener('mousedown', onDown);
      ball.addEventListener('touchstart', onDown, { passive: true });
      DOC.addEventListener('mousemove', onMove);
      DOC.addEventListener('touchmove', onMove, { passive: true });
      DOC.addEventListener('mouseup', onUp);
      DOC.addEventListener('touchend', onUp);
      disposers.push(() => {
        DOC.removeEventListener('mousemove', onMove);
        DOC.removeEventListener('touchmove', onMove);
        DOC.removeEventListener('mouseup', onUp);
        DOC.removeEventListener('touchend', onUp);
      });

      DOC.body.appendChild(ball);
    }
    if (ball) {
      ball.hidden = false;
      if (phonePrefs.ballPos) {
        const vw = HOST.innerWidth || 1024;
        const vh = HOST.innerHeight || 768;
        ball.style.left = `${clamp(phonePrefs.ballPos.left, 8, Math.max(8, vw - 60))}px`;
        ball.style.top = `${clamp(phonePrefs.ballPos.top, 8, Math.max(8, vh - 60))}px`;
        ball.style.right = 'auto';
        ball.style.bottom = 'auto';
      } else {
        ball.style.right = '18px';
        ball.style.bottom = '112px';
        ball.style.left = 'auto';
        ball.style.top = 'auto';
      }
    }
    return ball;
  }

  function updateFloatingBallUi() {
    const ball = ensureFloatingBall();
    if (!ball) return;
    ball.setAttribute('data-theme', phonePrefs.theme === 'light' ? 'light' : 'dark');
    ball.classList.toggle('is-busy', Boolean(uiState.busyLabel));
    const badge = ball.querySelector('.xbw-p-ball-badge');
    const unread = totalUnreadCount();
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
      const vw = HOST.innerWidth || 1024;
      const rect = ball.getBoundingClientRect ? ball.getBoundingClientRect() : { left: vw - 70 };
      const onRightHalf = (rect.left || (vw - 70)) > vw * 0.45;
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

  function scheduleHydrationAndReconcile(force = false) {
    reconcileMainlineMessages();
    hydrateMainlineCards(force);
    updateFloatingBallUi();
  }

  function installMainlineObserver() {
    if (typeof MutationObserver !== 'function') return;
    const root = DOC.getElementById('chat') || DOC.body;
    if (!root) return;
    const obs = new MutationObserver(mutations => {
      let relevant = false;
      for (const m of mutations) {
        if (m.type === 'childList') {
          for (const node of m.addedNodes) {
            if (node && node.nodeType === 1 && (
              node.classList?.contains('mes')
              || node.classList?.contains('mes_text')
              || node.querySelector?.('.mes_text, xbw_msg, xbw_call, xbw_log')
            )) {
              relevant = true;
              break;
            }
          }
        }
        if (relevant) break;
      }
      if (!relevant) return;
      if (hydrateTimer) {
        try { HOST.clearTimeout(hydrateTimer); } catch {}
      }
      hydrateTimer = HOST.setTimeout?.(() => {
        hydrateTimer = null;
        hydrateMainlineCards(false);
      }, 60) || null;
    });
    obs.observe(root, { childList: true, subtree: true });
    disposers.push(() => obs.disconnect());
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
        loadPhoneState();
        syncInventoryFromMvu();
        uiState.openChatKey = '';
        uiState.creatingGroup = false;
        uiState.replyTarget = null;
        uiState.batchMode = false;
        uiState.batchSelectedIds.clear();
        uiState.gachaLatestResults = [];
        scheduleHydrationAndReconcile(true);
        refreshPhoneIfSafe();
      });
      bind(events.MESSAGE_RECEIVED, () => {
        settleInjectedPhoneSyncOnStoryReply();
        syncInventoryFromMvu();
        scheduleHydrationAndReconcile(false);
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
        syncInventoryFromMvu();
        scheduleHydrationAndReconcile(false);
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
        scheduleHydrationAndReconcile(true);
        refreshPhoneIfSafe();
      });
    }

    const onKeyDown = event => {
      if (event.key === 'Escape' && uiState.open) closePhone();
    };
    try {
      DOC.addEventListener('keydown', onKeyDown);
      disposers.push(() => DOC.removeEventListener('keydown', onKeyDown));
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
  }

  function destroy() {
    if (toastTimer) { try { HOST.clearTimeout(toastTimer); } catch {} toastTimer = null; }
    if (storyAutoTimer) { try { HOST.clearTimeout(storyAutoTimer); } catch {} storyAutoTimer = null; }
    if (hydrateTimer) { try { HOST.clearTimeout(hydrateTimer); } catch {} hydrateTimer = null; }
    if (floatingNotifyTimer) { try { HOST.clearTimeout(floatingNotifyTimer); } catch {} floatingNotifyTimer = null; }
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
    } catch {}
    try { DOC.getElementById(OVERLAY_ID)?.remove(); } catch {}
    try { DOC.getElementById(FLOATING_BALL_ID)?.remove(); } catch {}
  }

  loadPhoneState();
  syncInventoryFromMvu();
  registerPhoneButton();
  registerPhoneSlashCommand();
  bindRuntimeEvents();
  installMainlineObserver();
  reconcileMainlineMessages();
  hydrateMainlineCards(false);
  updateFloatingBallUi();

  HOST.__XBW_PHONE__ = {
    build: BUILD,
    openPhone,
    openPhoneToChat,
    closePhone,
    togglePhone,
    destroy,
    getState: () => JSON.parse(JSON.stringify(phoneState || createEmptyPhoneState())),
    getPrefs: () => ({ ...phonePrefs }),
    savePhonePrefs,
    getApiSettings: () => ({ ...apiSettings, customApiKey: apiSettings.customApiKey ? '[REDACTED]' : '' }),
    saveApiSettings,
    getRareBladePool: () => RARE_BLADE_POOL,
    getBuiltinStickers: () => BUILTIN_STICKERS,
    syncInventoryFromMvu,
    rollSingleResonance,
    releaseCommonBlade,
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
    callPhoneLlm,
    requestPrivateReply,
    requestGroupReplies,
    generateForumPosts,
    requestForumPostComments,
  };
})().catch(error => {
  console.error('[Xenoblade world] Aether Phone bootstrap failed', error);
});
