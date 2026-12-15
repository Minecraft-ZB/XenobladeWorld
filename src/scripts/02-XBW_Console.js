(async () => {
  'use strict';

  const HOST = window.parent && window.parent !== window ? window.parent : window;
  const DOC = HOST.document;
  const ctx = HOST.SillyTavern?.getContext?.();
  const OVERLAY_ID = 'xbw-console-overlay';
  const SETTINGS_KEY = 'xenoblade-world:console:v1';
  const STATUS_ROOT_SELECTOR = '.xbw-status-root, .custom-xbw-status-root';
  const WIKIA_IMAGE_PROXY_BASE = 'https://images.weserv.nl/?url=';
  const MEDIA_CACHE_NAME = 'xbw-media-v1';
  const MEDIA_MEMORY_MAX = 96;
  const MEDIA_PRIMARY_ORIGIN = 'https://pic.91qubaobao.com/';
  const MEDIA_FALLBACK_HOST = 'img.' + 'ghuaoi.cc.cd';
  const STATUS_FAILED_TTL_MS = 60000;
  const XBW_UI_ASSETS = Object.freeze({
    backdrop: 'https://pic.91qubaobao.com/i/LjNJzMRL9KCW.webp',
    emblems: Object.freeze({
      xb1: 'https://pic.91qubaobao.com/i/sm1bYWyLzZDv.webp',
      xb2: 'https://pic.91qubaobao.com/i/m2Dk4wOfNg51.webp',
      xb3: 'https://pic.91qubaobao.com/i/hLZmCOyzYTkd.webp',
      xbx: 'https://pic.91qubaobao.com/i/dV41LVzhztfk.webp',
      torna: 'https://pic.91qubaobao.com/i/TmDmrgt2EXx4.webp',
      fc: 'https://pic.91qubaobao.com/i/DMWa4DLNSlQG.webp',
      fr: 'https://pic.91qubaobao.com/i/SgH6e5mhzV2n.webp',
      hub: 'https://pic.91qubaobao.com/i/bl2wLcSu4CT8.webp',
    }),
  });
  const WORK_THEME_TOKENS = Object.freeze({
    xb1: Object.freeze({ accent: '#f5b544', accent2: '#ef4444', glow: 'rgba(239, 92, 68, .42)' }),
    xb2: Object.freeze({ accent: '#3ee0b5', accent2: '#22d3ee', glow: 'rgba(45, 212, 191, .40)' }),
    xb3: Object.freeze({ accent: '#fbbf24', accent2: '#22d3ee', glow: 'rgba(251, 191, 36, .36)' }),
    xbx: Object.freeze({ accent: '#7cb8ff', accent2: '#a78bfa', glow: 'rgba(96, 165, 250, .42)' }),
    torna: Object.freeze({ accent: '#f2b75b', accent2: '#fb923c', glow: 'rgba(245, 158, 11, .40)' }),
    fc: Object.freeze({ accent: '#c99bff', accent2: '#34d399', glow: 'rgba(192, 132, 252, .42)' }),
    fr: Object.freeze({ accent: '#a5b4fc', accent2: '#f472b6', glow: 'rgba(129, 140, 248, .44)' }),
    hub: Object.freeze({ accent: '#e8cf97', accent2: '#7fe3e0', glow: 'rgba(232, 207, 151, .34)' }),
  });
  const PYRA_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://static.wikia.nocookie.net/xenoblade/images/6/64/XC2_Pyra_artwork.png/revision/latest?cb=20231007073154',
      'https://static.wikia.nocookie.net/xenoblade/images/6/6c/XC2_NS2_Pyra_Mythra_Outfit_Artwork.png/revision/latest?cb=20260724013947',
    ]),
    avatars: Object.freeze([
      'https://static.wikia.nocookie.net/xenoblade/images/e/ee/Pyra_pic.png/revision/latest?cb=20240607232908',
      'https://static.wikia.nocookie.net/xenoblade/images/5/53/Pyra_New_Style_portrait.png/revision/latest?cb=20260807131230',
    ]),
  });
  const MYTHRA_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://static.wikia.nocookie.net/xenoblade/images/c/c5/XC2_Mythra_Artwork.png/revision/latest?cb=20231007071457',
      'https://static.wikia.nocookie.net/xenoblade/images/6/6c/XC2_NS2_Pyra_Mythra_Outfit_Artwork.png/revision/latest?cb=20260724013947',
    ]),
    avatars: Object.freeze([
      'https://static.wikia.nocookie.net/xenoblade/images/5/56/Mythra-portrait.png/revision/latest?cb=20171222071213',
      'https://static.wikia.nocookie.net/xenoblade/images/1/1d/Mythra_New_Style_portrait.png/revision/latest?cb=20260807131248',
    ]),
  });
  const PNEUMA_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://static.wikia.nocookie.net/xenoblade/images/b/b8/Pneuma_Fullbody_Upscaled.png/revision/latest?cb=20230801024346',
    ]),
    avatars: Object.freeze([
      'https://static.wikia.nocookie.net/xenoblade/images/1/15/NSO_Pneuma_Character_Icon.png/revision/latest?cb=20250130031344',
    ]),
  });
  const CARTETHYIA_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/A5fk19L1RL8U.webp',
      'https://pic.91qubaobao.com/i/4RrkV9jxQJR2.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/uRLJdLRsSlwK.webp',
    ]),
  });
  const FLEURDELYS_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/gBmBxvdJT8yC.webp',
      'https://pic.91qubaobao.com/i/i2xzxa0lwK0f.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/VCIBQut43ytH.webp',
    ]),
  });
  const AEMEATH_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/KfmcqLpmQZk8.webp',
      'https://pic.91qubaobao.com/i/4Pujssq1oNc5.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/u2Gst43HStth.webp',
    ]),
  });
  const AEMEATH_MECHA_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/6e740lvjuJ76.webp',
      'https://pic.91qubaobao.com/i/YNhMpytueb8f.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/Z7GeYObyMQLR.webp',
    ]),
  });
  const YESHUNGUANG_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/FxKprBjsFd2o.webp',
      'https://pic.91qubaobao.com/i/arYuI5reUrNs.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/k0nUw6V2Zh45.webp',
    ]),
  });
  const YESHUNGUANG_MINGXIN_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/b21GDzVfW1AA.webp',
      'https://pic.91qubaobao.com/i/FCKgRfAhHewi.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/f3AR4wM0omUx.webp',
    ]),
  });
  const YIXUAN_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/22U4JT3jMlqV.webp',
      'https://pic.91qubaobao.com/i/WTyePUWWbF5J.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/AINDjLv3pwjq.webp',
    ]),
  });
  const MIYABI_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/xE6Jfl7Eyhwf.webp',
      'https://pic.91qubaobao.com/i/SyTZBtnMnRxz.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/OZsKQ1KRXZve.webp',
    ]),
  });
  const FRIEREN_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/GRJsAwfytNir.webp',
      'https://pic.91qubaobao.com/i/h6bM5gofrw7A.webp',
      'https://pic.91qubaobao.com/i/HN0Nh9tnm1HY.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/lQUpp83q0Gvs.webp',
    ]),
  });
  const AMBER_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/67UF06JUUWdo.webp',
      'https://pic.91qubaobao.com/i/9eYDuhmiyX7r.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/xFG1lsDeLJxs.webp',
    ]),
  });
  const KANZAKI_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/yXCA7hjdz5LQ.webp',
      'https://pic.91qubaobao.com/i/0hQl3BJS2yJ3.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/bHo4WE5n0rtF.webp',
    ]),
  });
  const MIKOTO_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/iu1voHYaEkA1.webp',
      'https://pic.91qubaobao.com/i/snuJVMK0VWIU.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/5TTw24mzW5IN.webp',
    ]),
  });
  const GUEST_REGISTRY = Object.freeze({
    'GUEST-CHAR-CARTETHYIA-001': Object.freeze({
      id: 'GUEST-CHAR-CARTETHYIA-001',
      roleId: 'GUEST-CHAR-CARTETHYIA-001',
      name: '卡提希娅',
      fullName: '卡提希娅 / 芙露德莉斯',
      originWork: '异域来客 · 风潮双形态',
      rarity: 'SSR',
      safetyTier: 'adult',
      hardDesireLocked: false,
      tags: Object.freeze(['异域来客', '双形态', 'SSR']),
      defaultFormId: 'cartethyia',
      goal: '在异度世界中寻找归途与风潮平衡之道',
      summary: '来自黎那汐塔的流浪骑士。她愿意为陌生人停下脚步，走哪条路由她自己选。',
      starterDefaults: Object.freeze({
        affection: 20,
        trust: 30,
        desire: 0,
        presence: true,
      }),
      forms: Object.freeze({
        cartethyia: Object.freeze({
          formId: 'cartethyia',
          label: '卡提希娅',
          displayName: '卡提希娅',
          shortLabel: '卡提希娅',
          title: '流浪骑士',
          roles: Object.freeze(['异域来客', '流浪骑士']),
          gender: '女',
          accentColor: '#8FC7E8',
          wbProId: 1365,
          wbLiteId: 1367,
          wbPairId: 'GUEST-CHAR-CARTETHYIA-001',
          avatarUrl: 'https://pic.91qubaobao.com/i/uRLJdLRsSlwK.webp',
          avatars: CARTETHYIA_VISUAL_ASSETS.avatars,
          portraitUrl: 'https://pic.91qubaobao.com/i/A5fk19L1RL8U.webp',
          halfPortrait: true,
          portraits: CARTETHYIA_VISUAL_ASSETS.portraits,
          power: 'T2 城市毁灭级·巅峰',
          combatPower: 'T2 城市毁灭级·巅峰',
          height: '146cm',
          weight: '36kg',
          bodyMetrics: '146cm娇小轻盈却练出利落肩背线的成年剑士体态，腰肢窄细，浅金长发带两缕浅青挑染',
          coreCrystal: '无天然核心水晶（异域共鸣者，共鸣源为风潮与三权印记）',
          appearance: '146cm娇小轻盈，浅金长发直垂过腰并带两缕浅青挑染，湛蓝澄澈双眸，头顶悬微光荆棘冠环',
          outfitTop: '白青灰紧身骑士短上衣，外覆洗白却整洁的过膝旧斗篷',
          outfitBottom: '同套白青骑士短裙与贴身衬裤，足踏深色长途防滑旅人长靴',
          outfitAccessory: '头顶微光荆棘冠环、胸前鸢尾银扣、腰悬神权/人权/异权三柄迅刀',
          outfitOther: '斗篷内侧携褪色旧木剑与刻名旧铜币，左掌心留有剑形旧疤',
          intro: '流浪骑士卡提希娅总说自己只是路过。遇到有人求救，三柄剑倒比她的自我介绍先到。',
          phoneToneHint: '语气礼貌认真，被戳中娇小身高或甜点喜好时会微红着脸急着辩解。',
        }),
        fleurdelys: Object.freeze({
          formId: 'fleurdelys',
          label: '芙露德莉斯',
          displayName: '芙露德莉斯',
          shortLabel: '芙露德莉斯',
          title: '风潮之王',
          roles: Object.freeze(['异域来客', '风潮之王']),
          gender: '女',
          accentColor: '#E0C070',
          wbProId: 1366,
          wbLiteId: 1368,
          wbPairId: 'GUEST-CHAR-FLEURDELYS-001',
          avatarUrl: 'https://pic.91qubaobao.com/i/VCIBQut43ytH.webp',
          avatars: FLEURDELYS_VISUAL_ASSETS.avatars,
          portraitUrl: 'https://pic.91qubaobao.com/i/gBmBxvdJT8yC.webp',
          halfPortrait: true,
          portraits: FLEURDELYS_VISUAL_ASSETS.portraits,
          power: 'T1- 区域改写级',
          combatPower: 'T1- 区域改写级',
          height: '224cm（可调168~224cm）',
          weight: '130kg',
          bodyMetrics: '224cm高挑圣女剑姬体型（可随风潮微调至168~224cm），比例修长匀称，130kg',
          coreCrystal: '无天然核心水晶（异域共鸣者，双神性容器与风潮纹路代核）',
          appearance: '224cm极高挑圣女身姿，浅金长发及踝半透明飘拂，湛蓝双瞳泛潮汐弧光，头顶鸢尾荆棘冠冕配三重光环',
          outfitTop: '白与青金交织的圣殿礼装上衣，修长肩线随风潮自行舒展',
          outfitBottom: '开衩圣殿长裙下摆配白青长筒战靴，外披自带低沉潮声的垂地潮汐披风',
          outfitAccessory: '不可夺取的鸢尾荆棘冠冕、圣女金青臂环、悬停身侧缓慢旋转的三芒剑阵（三权剑·鸢尾）',
          outfitOther: '身周流转细青风潮纹路，随时凝聚看潮怒风哮之刃，左掌心留有同源剑疤',
          intro: '芙露德莉斯立在风眼里，三剑合一。她先让狂风绕开人群，等最后一个人上岸，才把潮水推回海里。',
          phoneToneHint: '从容威仪而略带古风叹息的圣女口吻，话语背后藏着对同行的默然守护。',
        }),
      }),
    }),
    'GUEST-CHAR-AEMEATH-001': Object.freeze({
      id: 'GUEST-CHAR-AEMEATH-001',
      roleId: 'GUEST-CHAR-AEMEATH-001',
      name: '爱弥斯',
      fullName: '爱弥斯 / 爱弥斯·隧者兵装',
      originWork: '异域来客 · 星辉兵装双形态',
      rarity: 'SSR',
      safetyTier: 'adult',
      hardDesireLocked: false,
      tags: Object.freeze(['异域来客', '双形态', 'SSR']),
      defaultFormId: 'aemeath',
      defaultOriginTime: '《春风祝颂你的旅途》结束后',
      goal: '给家里报平安，回星炬学院完成学业，再去索拉里斯各地旅行',
      summary: '星炬学院的「飞行雪绒」。已从隧门彼端归来，能驾驭躯壳与人接触。她想先拿到毕业证，再去旅行。两种形态共享记忆和关系。',
      starterDefaults: Object.freeze({
        affection: 20,
        trust: 30,
        desire: 0,
        presence: true,
      }),
      forms: Object.freeze({
        aemeath: Object.freeze({
          formId: 'aemeath',
          label: '爱弥斯',
          displayName: '爱弥斯',
          shortLabel: '爱弥斯',
          title: '飞行雪绒',
          roles: Object.freeze(['异域来客', '飞行雪绒']),
          gender: '女',
          accentColor: '#F48FB1',
          wbProId: 1369,
          wbLiteId: 1370,
          wbPairId: 'GUEST-CHAR-AEMEATH-001',
          avatarUrl: 'https://pic.91qubaobao.com/i/u2Gst43HStth.webp',
          avatars: AEMEATH_VISUAL_ASSETS.avatars,
          portraitUrl: 'https://pic.91qubaobao.com/i/KfmcqLpmQZk8.webp',
          halfPortrait: true,
          portraits: AEMEATH_VISUAL_ASSETS.portraits,
          power: 'T2 城市毁灭级·中阶',
          combatPower: 'T2 城市毁灭级·中阶',
          height: '163cm',
          weight: '47kg',
          bodyMetrics: '胸围：83.5cm；腰围：58.0cm；臀围：86.5cm；罩杯：C（163cm修长匀称少女体态）',
          coreCrystal: '无天然核心水晶（异域共鸣者，共鸣源为胸口声痕与隧者炉芯数据）',
          appearance: '163cm修长少女体态，樱粉色高马尾配呆毛与进气口刘海，星辉金瞳，周身环绕微光星环',
          outfitTop: '白、黑、浅粉三色拼接的未来科幻风紧身战斗服，胸口依声痕位置留出菱形视窗，肩背点缀流线护片',
          outfitBottom: '高叉连体战衣下摆配右侧战术腿环与半透科幻长筒袜，足踩白银高机动机能短靴',
          outfitAccessory: '过肘白色科幻长手套、左耳星环型通讯耳饰、雪绒海豹全息挂坠',
          outfitOther: '数据与星辉在袖口微微流动，指尖常顺手在空中哼唱旋律调音',
          intro: '爱弥斯走到哪儿都爱录一段声音。听见渡船的汽笛，她已经在哼下一首歌的开头了。',
          phoneToneHint: '轻快狡黠带点歌姬式拖音，提到冰激凌、雪绒海豹或偷闲时会立刻精神起来。',
        }),
        aemeath_mecha: Object.freeze({
          formId: 'aemeath_mecha',
          label: '隧者兵装',
          displayName: '爱弥斯·隧者兵装',
          shortLabel: '隧者兵装',
          title: '长航的星辉',
          roles: Object.freeze(['异域来客', '隧者兵装']),
          gender: '女',
          accentColor: '#6DDEFF',
          wbProId: 1371,
          wbLiteId: 1372,
          wbPairId: 'GUEST-CHAR-AEMEATH-MECHA-001',
          avatarUrl: 'https://pic.91qubaobao.com/i/Z7GeYObyMQLR.webp',
          avatars: AEMEATH_MECHA_VISUAL_ASSETS.avatars,
          portraitUrl: 'https://pic.91qubaobao.com/i/6e740lvjuJ76.webp',
          halfPortrait: true,
          halfPortraitAlt: true,
          portraits: AEMEATH_MECHA_VISUAL_ASSETS.portraits,
          power: 'T2 城市毁灭级·巅峰',
          combatPower: 'T2 城市毁灭级·巅峰',
          height: '机体高度未标定',
          weight: '机体重量未标定',
          bodyMetrics: '封闭式人形机体，躯干修长，肩后展开分节机械翼',
          coreCrystal: '无天然核心水晶，额部与胸前的青蓝光窗属于机体',
          appearance: '白金机首两侧伸出羽状翼片，青蓝面甲完全封闭，额心和胸前透出冷光',
          outfitTop: '白色肩甲扣在深蓝色关节上，胸甲中央的菱形光窗随共鸣明灭',
          outfitBottom: '深色腿部骨架外覆分段白甲，足端收尖，悬停时双腿自然垂下',
          outfitAccessory: '金色额棱向两侧挑起，机首侧面的白色翼片向后舒展',
          outfitOther: '肩后机械翼可分片收拢，转向时翼尖划出青蓝色光迹',
          intro: '白色机翼逐片展开，青蓝面甲映出下方的灯火。爱弥斯在空中悬停，通讯里传来她的声音。“听得见吗？抬头，我来接你了。”',
          phoneToneHint: '简练果断中仍透着熟悉的小调皮，护短时会一边报航线参数一边把危险揽到身前。',
        }),
      }),
    }),
    'GUEST-CHAR-YESHUNGUANG-001': Object.freeze({
      id: 'GUEST-CHAR-YESHUNGUANG-001',
      roleId: 'GUEST-CHAR-YESHUNGUANG-001',
      name: '叶瞬光',
      fullName: '叶瞬光 / 叶瞬光·明心境',
      originWork: '异域来客 · 青溟双形态',
      rarity: 'SSR',
      safetyTier: 'adult',
      hardDesireLocked: false,
      tags: Object.freeze(['异域来客', '双形态', 'SSR']),
      defaultFormId: 'yeshunguang',
      goal: '守住手心记忆的温度，护持身边同行之人',
      summary: '云岿山的师姐，青溟剑的传人。她知道每次拔剑可能失去一段记忆。',
      starterDefaults: Object.freeze({
        affection: 20,
        trust: 30,
        desire: 0,
        presence: true,
      }),
      forms: Object.freeze({
        yeshunguang: Object.freeze({
          formId: 'yeshunguang',
          label: '叶瞬光',
          displayName: '叶瞬光',
          shortLabel: '叶瞬光',
          title: '青溟剑主',
          roles: Object.freeze(['异域来客', '青溟剑主']),
          gender: '女',
          accentColor: '#C89B6E',
          wbProId: 1373,
          wbLiteId: 1374,
          wbPairId: 'GUEST-CHAR-YESHUNGUANG-001',
          avatarUrl: 'https://pic.91qubaobao.com/i/k0nUw6V2Zh45.webp',
          avatars: YESHUNGUANG_VISUAL_ASSETS.avatars,
          portraitUrl: 'https://pic.91qubaobao.com/i/FxKprBjsFd2o.webp',
          halfPortrait: true,
          portraits: YESHUNGUANG_VISUAL_ASSETS.portraits,
          power: 'T2 城市毁灭级·初阶',
          combatPower: 'T2 城市毁灭级·初阶',
          height: '162cm',
          weight: '48kg',
          bodyMetrics: '胸围：85.0cm；腰围：58.5cm；臀围：88.0cm；罩杯：C（162cm匀称秀丽少女身形）',
          coreCrystal: '无天然核心水晶（异域虚狩级武者，力源青溟剑与云岿山武道）',
          appearance: '162cm秀丽少女身形，棕色绒耳与蓬松长尾，棕发长垂配呆毛与进气口刘海，浅琥珀金眸',
          outfitTop: '米白为底、墨青镶边绣云纹金饰的新中式旗袍风改良短上衣，利落肩臂线便于运剑',
          outfitBottom: '改良旗袍开衩短裙配贴身黑色安全打底、青金绑带护腕与轻便黑棕短靴',
          outfitAccessory: '腰间云岿山玉佩与绳结流苏，颈侧及袖口系有青碧丝带',
          outfitOther: '身旁总带一本怕遗忘的日记本，激动时尾巴会在身后悄悄扫动',
          intro: '叶瞬光把约定记在随身的本子里。要教人练剑，她会放慢动作，陪对方从第一式重新走一遍。',
          phoneToneHint: '温声细语又带着一丝认真的小执拗，常会叮嘱吃饭、休息并把小事记进笔记。',
        }),
        yeshunguang_mingxin: Object.freeze({
          formId: 'yeshunguang_mingxin',
          label: '明心境',
          displayName: '叶瞬光·明心境',
          shortLabel: '明心境',
          title: '斩妄开天',
          roles: Object.freeze(['异域来客', '明心境']),
          gender: '女',
          accentColor: '#EF4444',
          wbProId: 1375,
          wbLiteId: 1376,
          wbPairId: 'GUEST-CHAR-YESHUNGUANG-MINGXIN-001',
          avatarUrl: 'https://pic.91qubaobao.com/i/f3AR4wM0omUx.webp',
          avatars: YESHUNGUANG_MINGXIN_VISUAL_ASSETS.avatars,
          portraitUrl: 'https://pic.91qubaobao.com/i/b21GDzVfW1AA.webp',
          halfPortrait: true,
          portraits: YESHUNGUANG_MINGXIN_VISUAL_ASSETS.portraits,
          power: 'T2 城市毁灭级·巅峰',
          combatPower: 'T2 城市毁灭级·巅峰',
          height: '162cm（常悬空一尺御剑而立）',
          weight: '48kg',
          bodyMetrics: '胸围：85.0cm；腰围：58.5cm；臀围：88.0cm；罩杯：C（162cm清冷剑仙体态）',
          coreCrystal: '无天然核心水晶（异域觉醒剑仙态，力源青溟剑与以太帷幕共鸣）',
          appearance: '162cm剑仙身段，耀眼白发带深黑发尾渐变，额生莹白独角，锐利赤瞳，耳尾染淡淡霜辉',
          outfitTop: '随剑气轻举的改良旗袍风仙侠战装，墨青云纹在以太微光中愈发幽深雅致',
          outfitBottom: '开衩裙摆随腾空剑阵翻飞，黑棕短靴踏剑而行、足尖不染尘埃',
          outfitAccessory: '云岿玉佩、青碧丝带以及周身悬列如林的灵剑阵光影',
          outfitOther: '万剑成林随指尖落定，清冷剑意下独独会为熟悉呼唤收锋',
          intro: '青溟出鞘，叶瞬光白发赤瞳，踏剑升空。剑阵在以太帷幕中铺开。收剑后，她会翻开笔记，核对方才有没有漏掉谁的名字。',
          phoneToneHint: '清冷澄澈如寒泉鸣剑，只对你时尾音才会悄然放软半寸。',
        }),
      }),
    }),
    'GUEST-CHAR-YIXUAN-001': Object.freeze({
      id: 'GUEST-CHAR-YIXUAN-001',
      roleId: 'GUEST-CHAR-YIXUAN-001',
      name: '仪玄',
      fullName: '仪玄',
      originWork: '异域来客 · 云岿山门主',
      rarity: 'SSR',
      safetyTier: 'adult',
      hardDesireLocked: false,
      tags: Object.freeze(['异域来客', 'SSR']),
      defaultFormId: 'yixuan',
      goal: '以玄墨卦理观照异界因果，顺心安住随便观',
      summary: '云岿山当代门主、随便观观主。银发金绿竖瞳，表面嗜睡爱开无伤大雅的卦象玩笑，实则为术法与玄墨皆臻巅峰的宗师级靠山。',
      starterDefaults: Object.freeze({
        affection: 20,
        trust: 30,
        desire: 0,
        presence: true,
      }),
      forms: Object.freeze({
        yixuan: Object.freeze({
          formId: 'yixuan',
          label: '仪玄',
          displayName: '仪玄',
          shortLabel: '仪玄',
          title: '云岿山门主',
          roles: Object.freeze(['异域来客', '云岿山门主']),
          gender: '女',
          accentColor: '#EAB308',
          wbProId: 1377,
          wbLiteId: 1378,
          wbPairId: 'GUEST-CHAR-YIXUAN-001',
          avatarUrl: 'https://pic.91qubaobao.com/i/AINDjLv3pwjq.webp',
          avatars: YIXUAN_VISUAL_ASSETS.avatars,
          portraitUrl: 'https://pic.91qubaobao.com/i/22U4JT3jMlqV.webp',
          halfPortrait: true,
          portraits: YIXUAN_VISUAL_ASSETS.portraits,
          power: 'T2 城市毁灭级·巅峰',
          combatPower: 'T2 城市毁灭级·巅峰',
          height: '172cm',
          weight: '56kg',
          bodyMetrics: '胸围：94.5cm；腰围：60.0cm；臀围：93.5cm；罩杯：E（172cm高挑修长御姐体态）',
          coreCrystal: '无天然核心水晶（异域术法宗师，以太与玄墨贯穿力自修成脉）',
          appearance: '172cm高挑御姐身姿，长直银白长发配微翘呆毛，橙眸带翠绿内圈竖瞳，偶绕玄墨羽毛与朱砂道符',
          outfitTop: '黑金与黑白阴阳太极风高领修身短上衣，肩袖做不对称露肩剪裁并配单侧飘逸长袖套',
          outfitBottom: '高叉黑金道袍短摆配不对称单腿黑丝过膝长袜与露指战靴',
          outfitAccessory: '露指黑手套、太极八卦金纹腰佩、玄墨铃铛与悬浮身侧的金纹道符',
          outfitOther: '袖间常藏麻将牌与青溟鸟栖息的余温，步履悠然似游园观茶',
          intro: '举手投足满是松弛感的宗师门主，无论天塌还是裂隙异变，一句“无妨，算一卦”便把人心稳住。',
          phoneToneHint: '慵懒从容又喜欢半真半假地逗弄几句，总能在关键时刻给出稳如山岳的托底。',
        }),
      }),
    }),
    'GUEST-CHAR-MIYABI-001': Object.freeze({
      id: 'GUEST-CHAR-MIYABI-001',
      roleId: 'GUEST-CHAR-MIYABI-001',
      name: '星见雅',
      fullName: '星见雅',
      originWork: '异域来客 · 对空六课课长',
      rarity: 'SSR',
      safetyTier: 'adult',
      hardDesireLocked: false,
      tags: Object.freeze(['异域来客', 'SSR']),
      defaultFormId: 'miyabi',
      goal: '持守“除恶务尽”之誓，以无尾之刃护佑秩序',
      summary: '史上最年轻的虚狩、对空六课课长。黑发狐耳冷面剑豪，将日常小事皆视作严苛修行，独独在蜜瓜与身侧人面前显露一本正经的呆萌反差。',
      starterDefaults: Object.freeze({
        affection: 20,
        trust: 30,
        desire: 0,
        presence: true,
      }),
      forms: Object.freeze({
        miyabi: Object.freeze({
          formId: 'miyabi',
          label: '星见雅',
          displayName: '星见雅',
          shortLabel: '星见雅',
          title: '虚狩 · 对空六课课长',
          roles: Object.freeze(['异域来客', '虚狩']),
          gender: '女',
          accentColor: '#60A5FA',
          wbProId: 1379,
          wbLiteId: 1380,
          wbPairId: 'GUEST-CHAR-MIYABI-001',
          avatarUrl: 'https://pic.91qubaobao.com/i/OZsKQ1KRXZve.webp',
          avatars: MIYABI_VISUAL_ASSETS.avatars,
          portraitUrl: 'https://pic.91qubaobao.com/i/xE6Jfl7Eyhwf.webp',
          halfPortrait: true,
          portraits: MIYABI_VISUAL_ASSETS.portraits,
          power: 'T2 城市毁灭级·巅峰',
          combatPower: 'T2 城市毁灭级·巅峰',
          height: '170cm（含狐耳）',
          weight: '48kg',
          bodyMetrics: '胸围：82.5cm；腰围：57.0cm；臀围：85.0cm；罩杯：B（170cm含狐耳；裸足净身高155.5cm，勿当面调侃）',
          coreCrystal: '无天然核心水晶（异域狐希人虚狩，力源妖刀无尾与星见流剑术）',
          appearance: '高耸黑毛狐耳无尾，黑色齐刘海过肩直发，沉静锐利赤瞳，左臂戴银黑甲胄感护臂，腰佩妖刀「无尾」',
          outfitTop: '深蓝、白、红、黑四色拼接的对空六课修身制服外套，内搭立领衬衫与红色细领带',
          outfitBottom: '及膝深蓝百褶长裙配黑色修身丝袜与硬朗作战短靴',
          outfitAccessory: '左臂银黑护臂手甲、左腰指纹锁刀鞘挂扣、右侧随行「小眼」刀灵',
          outfitOther: '双耳随时警觉微动，听见「净身高」会一秒绷紧脊背',
          intro: '极度克己、斩妖除恶毫不动摇的狐耳剑豪，会认真把“吃一颗蜜瓜”也写进今日剑道修行里。',
          phoneToneHint: '言简意赅却无比诚恳，发来消息常带着严肃的「今日修行汇报」口吻。',
        }),
      }),
    }),
    'GUEST-CHAR-FRIEREN-001': Object.freeze({
      id: 'GUEST-CHAR-FRIEREN-001',
      roleId: 'GUEST-CHAR-FRIEREN-001',
      name: '芙莉莲',
      fullName: '芙莉莲',
      originWork: '异域来客 · 千年大魔法使',
      rarity: 'SSR',
      safetyTier: 'adult',
      hardDesireLocked: false,
      tags: Object.freeze(['异域来客', 'SSR']),
      defaultFormId: 'frieren',
      goal: '去了解人们的心意，并收集异界古怪而温柔的魔法',
      summary: '曾讨伐魔王的千年精灵大魔法使。嗜睡赖床且对宝箱怪毫无抵抗力，却在漫长时光中把与旅伴并肩的瞬间细细收藏。',
      starterDefaults: Object.freeze({
        affection: 20,
        trust: 30,
        desire: 0,
        presence: true,
      }),
      forms: Object.freeze({
        frieren: Object.freeze({
          formId: 'frieren',
          label: '芙莉莲',
          displayName: '芙莉莲',
          shortLabel: '芙莉莲',
          title: '千年大魔法使',
          roles: Object.freeze(['异域来客', '大魔法使']),
          gender: '女',
          accentColor: '#CBD5E1',
          wbProId: 1381,
          wbLiteId: 1382,
          wbPairId: 'GUEST-CHAR-FRIEREN-001',
          avatarUrl: 'https://pic.91qubaobao.com/i/lQUpp83q0Gvs.webp',
          avatars: FRIEREN_VISUAL_ASSETS.avatars,
          portraitUrl: 'https://pic.91qubaobao.com/i/GRJsAwfytNir.webp',
          halfPortrait: true,
          portraits: FRIEREN_VISUAL_ASSETS.portraits,
          power: 'T2 城市毁灭级·中阶',
          combatPower: 'T2 城市毁灭级·中阶',
          height: '152cm',
          weight: '40kg',
          bodyMetrics: '胸围：72cm；腰围：53cm；臀围：77cm；罩杯：AA（152cm娇小修长精灵体态）',
          coreCrystal: '无天然核心水晶（异域魔法使，魔力源为千年修炼之庞大魔力池）',
          appearance: '152cm银白双马尾精灵少女外观，修长尖耳配翠绿清澈双眸，手持月牙红宝石法杖',
          outfitTop: '立领镶金边白色短斗篷式魔法长袍配黑金袖口腰带，颈间绕长款白灰条纹针织围巾',
          outfitBottom: '法袍下摆至膝上，配黑色贴身裤袜与棕色系带低跟旅人短靴',
          outfitAccessory: '红色水滴形耳饰、左手无名指镜莲华银戒、「圣杖之证」胸饰',
          outfitOther: '常背沉甸甸满是生活杂魔导书的大皮箱，看见宝箱就挪不开步',
          intro: '睡到日上三竿却能在转瞬以一般攻击魔法撕裂战场的精灵大魔法使，漫步于人类瞬息般的温柔时光中。',
          phoneToneHint: '淡淡然略带半拍迟钝，提到罕见民间小魔法或需要叫起床时才肯打长句。',
        }),
      }),
    }),
    'GUEST-CHAR-AMBER-001': Object.freeze({
      id: 'GUEST-CHAR-AMBER-001',
      roleId: 'GUEST-CHAR-AMBER-001',
      name: '安柏',
      fullName: '安柏',
      originWork: '异域来客 · 西风侦察骑士',
      rarity: 'SSR',
      safetyTier: 'adult',
      hardDesireLocked: false,
      tags: Object.freeze(['异域来客', 'SSR']),
      defaultFormId: 'amber',
      goal: '乘着风与火焰为远方旅人照亮安全前路',
      summary: '蒙德城西风骑士团唯一现役侦察骑士兼飞行冠军。红兔耳蝴蝶结永远昂扬，带着「兔兔伯爵」和满腔热忱陪你翻过每道险坡。',
      starterDefaults: Object.freeze({
        affection: 20,
        trust: 30,
        desire: 0,
        presence: true,
      }),
      forms: Object.freeze({
        amber: Object.freeze({
          formId: 'amber',
          label: '安柏',
          displayName: '安柏',
          shortLabel: '安柏',
          title: '西风侦察骑士',
          roles: Object.freeze(['异域来客', '侦察骑士']),
          gender: '女',
          accentColor: '#F97316',
          wbProId: 1383,
          wbLiteId: 1384,
          wbPairId: 'GUEST-CHAR-AMBER-001',
          avatarUrl: 'https://pic.91qubaobao.com/i/xFG1lsDeLJxs.webp',
          avatars: AMBER_VISUAL_ASSETS.avatars,
          portraitUrl: 'https://pic.91qubaobao.com/i/67UF06JUUWdo.webp',
          halfPortrait: true,
          portraits: AMBER_VISUAL_ASSETS.portraits,
          power: 'T4 常规战斗级·巅峰',
          combatPower: 'T4 常规战斗级·巅峰',
          height: '162cm',
          weight: '48kg',
          bodyMetrics: '胸围：83cm；腰围：59cm；臀围：86cm；罩杯：B（162cm矫健元气少女体态）',
          coreCrystal: '无天然核心水晶（异域旅人，腰后佩戴蒙德火元素神之眼）',
          appearance: '162cm活力满满，深棕及肩长发戴鲜红兔耳蝴蝶结与复古护目镜，琥珀金眸，怀里或腰际常备兔兔伯爵',
          outfitTop: '红白黑拼接无袖侦察骑士短上衣，外披深棕镶白金短斗篷与白色露指骑行手套',
          outfitBottom: '黑色短裤配白底金边过膝长袜与亮红色中跟长筒皮靴',
          outfitAccessory: '鲜红兔耳蝴蝶结发带、侦察护目镜、骑士团银羽胸针与火神之眼挂环',
          outfitOther: '随时可以展开风之翼助跑滑翔，遇事总冲在队伍最前面探路',
          intro: '热情开朗从不扫兴的小太阳侦察骑士，就算来到陌生异世界也第一时间帮大家绘制安全的侦察路线。',
          phoneToneHint: '明朗直爽充满活力，句尾常带感叹号与对滑翔、蜜酱胡萝卜煎肉的热情邀约。',
        }),
      }),
    }),
    'GUEST-CHAR-KANZAKI-001': Object.freeze({
      id: 'GUEST-CHAR-KANZAKI-001',
      roleId: 'GUEST-CHAR-KANZAKI-001',
      name: '神裂火织',
      fullName: '神裂火织',
      originWork: '异域来客 · 必要之恶圣人',
      rarity: 'SSR',
      safetyTier: 'adult',
      hardDesireLocked: false,
      tags: Object.freeze(['异域来客', 'SSR']),
      defaultFormId: 'kanzaki',
      goal: '贯彻“救赎世人”之祈愿，斩断降临身边的不公厄运',
      summary: '英国清教「必要之恶教会」顶尖「圣人」、天草式十字凄教前女教皇。高马尾长腿背负超长令刀「七天七刀」，极度强大却因不会摆弄电子设备而屡屡手忙脚乱。',
      starterDefaults: Object.freeze({
        affection: 20,
        trust: 30,
        desire: 0,
        presence: true,
      }),
      forms: Object.freeze({
        kanzaki: Object.freeze({
          formId: 'kanzaki',
          label: '神裂火织',
          displayName: '神裂火织',
          shortLabel: '神裂火织',
          title: '必要之恶圣人',
          roles: Object.freeze(['异域来客', '圣人']),
          gender: '女',
          accentColor: '#A78BFA',
          wbProId: 1385,
          wbLiteId: 1386,
          wbPairId: 'GUEST-CHAR-KANZAKI-001',
          avatarUrl: 'https://pic.91qubaobao.com/i/bHo4WE5n0rtF.webp',
          avatars: KANZAKI_VISUAL_ASSETS.avatars,
          portraitUrl: 'https://pic.91qubaobao.com/i/yXCA7hjdz5LQ.webp',
          portraits: KANZAKI_VISUAL_ASSETS.portraits,
          power: 'T2 城市毁灭级·高阶',
          combatPower: 'T2 城市毁灭级·高阶',
          height: '175cm',
          weight: '56kg',
          bodyMetrics: '胸围：94cm；腰围：61cm；臀围：91cm；罩杯：E（175cm高挑矫健女武神体型）',
          coreCrystal: '无天然核心水晶（异域「圣人」，体内流淌圣痕之力并修习天草式魔术）',
          appearance: '175cm极修长体型，垂腰乌黑高马尾配锐利丹凤眼，身后斜背超长日本刀「七天七刀」',
          outfitTop: '衣摆在腰侧打结收紧的修身白色短袖T恤，露出一截紧实纤细腰线',
          outfitBottom: '右长左短的不对称洗旧蓝牛仔裤，左腿齐大腿根露出完整修长长腿，配黑色长筒军靴',
          outfitAccessory: '颈间贴身藏小型十字护符，随身携数缕天草式七闪钢丝',
          outfitOther: '一握七天七刀即可凭神裂「唯闪」撕裂音障，对着终端输入法却常常误触删光半天打好的字',
          intro: '将全副责任扛在自己肩头的孤高圣人，唯独对着现代电子通讯机械束手无策时格外坦率反差。',
          phoneToneHint: '礼貌克制到有些笨拙的长句，打错字还会很认真地另发一条诚恳致歉。',
        }),
      }),
    }),
    'GUEST-CHAR-MIKOTO-001': Object.freeze({
      id: 'GUEST-CHAR-MIKOTO-001',
      roleId: 'GUEST-CHAR-MIKOTO-001',
      name: '御坂美琴',
      fullName: '御坂美琴',
      originWork: '异域来客 · 学园都市超电磁炮',
      rarity: 'SSR',
      safetyTier: 'minor',
      hardDesireLocked: true,
      tags: Object.freeze(['异域来客', 'SSR', '未成年保护']),
      defaultFormId: 'mikoto',
      goal: '在未知异世界凭超电磁炮护住同伴，查明时空异动',
      summary: '学园都市仅七位 Level 5 中位列第三的「超电磁炮」。常盘台制服配安全裤与花朵发卡，直率要强又喜欢呱太周边，绝不向任何不合理低头（14岁未成年·状态栏情欲锁 0）。',
      starterDefaults: Object.freeze({
        affection: 20,
        trust: 30,
        desire: 0,
        presence: true,
      }),
      forms: Object.freeze({
        mikoto: Object.freeze({
          formId: 'mikoto',
          label: '御坂美琴',
          displayName: '御坂美琴',
          shortLabel: '御坂美琴',
          title: '超电磁炮 · 常盘台王牌',
          roles: Object.freeze(['异域来客', '超电磁炮']),
          gender: '女',
          accentColor: '#38BDF8',
          wbProId: 1387,
          wbLiteId: 1388,
          wbPairId: 'GUEST-CHAR-MIKOTO-001',
          avatarUrl: 'https://pic.91qubaobao.com/i/5TTw24mzW5IN.webp',
          avatars: MIKOTO_VISUAL_ASSETS.avatars,
          portraitUrl: 'https://pic.91qubaobao.com/i/iu1voHYaEkA1.webp',
          halfPortrait: true,
          portraits: MIKOTO_VISUAL_ASSETS.portraits,
          power: 'T3 战场王牌级·巅峰',
          combatPower: 'T3 战场王牌级·巅峰',
          height: '161cm',
          weight: '45kg',
          bodyMetrics: '胸围：不记录；腰围：不记录；臀围：不记录；罩杯：不适用（14岁未成年成长期少女身形）',
          coreCrystal: '无天然核心水晶（异域超能力者，能力源为 Level 5 电磁演算力场）',
          appearance: '161cm标准中学少女修长身材，茶色齐肩短发别小巧花朵发卡，明亮棕瞳，指尖常跃起苍蓝电弧',
          outfitTop: '常盘台中学制式白色短袖衬衫配左胸绣校徽的米色无袖针织背心',
          outfitBottom: '深灰色百褶短裙（裙内严实穿着白色运动安全裤）配白色泡泡袜套及棕色皮质乐福鞋',
          outfitAccessory: '右侧刘海花朵金属发卡、贴身游戏厅硬币与绿色「呱太」挂件',
          outfitOther: '生气时刘海会微微劈出蓝白色静电火花，绝不向人低头服软',
          intro: '骄傲又讲义气的学园都市王牌电击使，一弹游戏币就能轰出超音速电磁流，对呱太则毫无抵抗力。',
          phoneToneHint: '别扭直率、吐槽精准带点急性子，遇到在意的人却总会嘴硬心软地先把硬币和雷击兜好底。',
        }),
      }),
    }),
  });
  try { HOST.__XBW_GUEST_REGISTRY__ = GUEST_REGISTRY; } catch {}

  // 以入缓存前的地址识别半身原画。旧图、自定义立绘和其他形态沿用原取景。
  const GUEST_HALF_PORTRAITS = new Set(Object.values(GUEST_REGISTRY)
    .flatMap(guest => Object.values(guest.forms))
    .filter(form => form.halfPortrait)
    .flatMap(form => form.halfPortraitAlt ? form.portraits : [form.portraitUrl]));

  function applyPortraitFraming(node, source) {
    if (GUEST_HALF_PORTRAITS.has(source)) node.dataset.xbwHalf = 'true';
    else delete node.dataset.xbwHalf;
    if (node.dataset.field === 'portrait') node.parentElement?.style.removeProperty('--xbw-portrait-edge');
  }

  const GUEST_CARTETHYIA = GUEST_REGISTRY['GUEST-CHAR-CARTETHYIA-001'];
  const GUEST_AEMEATH = GUEST_REGISTRY['GUEST-CHAR-AEMEATH-001'];
  const GUEST_YESHUNGUANG = GUEST_REGISTRY['GUEST-CHAR-YESHUNGUANG-001'];
  const MULTI_FORM_GROUPS = Object.freeze([
    Object.freeze({
      roleId: 'GUEST-CHAR-CARTETHYIA-001',
      isGuest: true,
      defaultFormId: 'cartethyia',
      unifyStorageToPrimary: true,
      aliases: Object.freeze(['GUEST-CHAR-CARTETHYIA-001', 'GUEST-CHAR-FLEURDELYS-001', '卡提希娅', '芙露德莉斯', 'cartethyia', 'fleurdelys']),
      forms: Object.freeze([
        GUEST_CARTETHYIA.forms.cartethyia,
        GUEST_CARTETHYIA.forms.fleurdelys,
      ]),
    }),
    Object.freeze({
      roleId: 'GUEST-CHAR-AEMEATH-001',
      isGuest: true,
      defaultFormId: 'aemeath',
      unifyStorageToPrimary: true,
      aliases: Object.freeze(['GUEST-CHAR-AEMEATH-001', 'GUEST-CHAR-AEMEATH-MECHA-001', '爱弥斯', '飞行雪绒', '爱弥斯·隧者兵装', '隧者兵装', 'aemeath', 'aemeath_mecha']),
      forms: Object.freeze([
        GUEST_AEMEATH.forms.aemeath,
        GUEST_AEMEATH.forms.aemeath_mecha,
      ]),
    }),
    Object.freeze({
      roleId: 'GUEST-CHAR-YESHUNGUANG-001',
      isGuest: true,
      defaultFormId: 'yeshunguang',
      unifyStorageToPrimary: true,
      aliases: Object.freeze(['GUEST-CHAR-YESHUNGUANG-001', 'GUEST-CHAR-YESHUNGUANG-MINGXIN-001', '叶瞬光', '青溟剑主', '叶瞬光·明心境', '明心境', 'yeshunguang', 'yeshunguang_mingxin']),
      forms: Object.freeze([
        GUEST_YESHUNGUANG.forms.yeshunguang,
        GUEST_YESHUNGUANG.forms.yeshunguang_mingxin,
      ]),
    }),
    Object.freeze({
      roleId: 'XB2-CHAR-PYRA-001',
      isGuest: false,
      defaultFormId: 'pyra',
      unifyStorageToPrimary: false,
      aliases: Object.freeze(['XB2-CHAR-PYRA-001', '焰', '光', '佩涅玛', 'pyra', 'mythra', 'pneuma']),
      forms: Object.freeze([
        Object.freeze({
          formId: 'pyra',
          label: '焰',
          displayName: '焰',
          shortLabel: '焰',
          title: '天之圣杯·炎',
          roles: Object.freeze(['异刃', '天之圣杯']),
          gender: '女',
          accentColor: '#FF5A5F',
          wbProId: 5,
          wbLiteId: 104,
          wbPairId: 'XB2-CHAR-PYRA-001',
          avatarUrl: PYRA_VISUAL_ASSETS.avatars[0],
          avatars: PYRA_VISUAL_ASSETS.avatars,
          portraitUrl: PYRA_VISUAL_ASSETS.portraits[0],
          portraits: PYRA_VISUAL_ASSETS.portraits,
          combatPower: 'T2 城市毁灭级·巅峰',
          height: '163cm',
          weight: '55kg',
          bodyMetrics: '胸部丰满、腰身纤细的成熟少女体态（163cm / 55kg）',
          coreCrystal: '完整翡翠绿十字形核心水晶',
          appearance: '绯红短发双侧长鬓，红宝石般温柔赤瞳，头戴黑色发卡，胸口镶嵌完整翠绿十字核心水晶',
          outfitTop: '黑红白配色紧身露肩战斗短上衣配红色短披肩',
          outfitBottom: '红色超短裙配黑色系带热裤与白色过膝长靴',
          outfitAccessory: '完整翡翠绿十字核心水晶、黑色发卡',
          outfitOther: '体表泛着温暖火属性以太光泽，日常气质端庄居家',
        }),
        Object.freeze({
          formId: 'mythra',
          label: '光',
          displayName: '光',
          shortLabel: '光',
          title: '天之圣杯·光',
          roles: Object.freeze(['异刃', '天之圣杯']),
          gender: '女',
          accentColor: '#F4C95D',
          wbProId: 21,
          wbLiteId: 120,
          wbPairId: 'XB2-CHAR-MYTHRA-001',
          avatarUrl: MYTHRA_VISUAL_ASSETS.avatars[0],
          avatars: MYTHRA_VISUAL_ASSETS.avatars,
          portraitUrl: MYTHRA_VISUAL_ASSETS.portraits[0],
          portraits: MYTHRA_VISUAL_ASSETS.portraits,
          combatPower: 'T2 城市毁灭级·巅峰',
          height: '163cm',
          weight: '55kg',
          bodyMetrics: '高挑匀称、双腿修长的金发少女体态（163cm / 55kg）',
          coreCrystal: '完整翡翠绿十字形核心水晶',
          appearance: '耀眼金色及腰长发，锐利澄澈翠绿双眸，金色发箍束发，胸口镶嵌完整翠绿十字核心水晶',
          outfitTop: '纯白金边高叉紧身战斗服，胸口菱形镂空，双肩缀金边轻甲',
          outfitBottom: '白金百褶战斗短裙配白色过膝袜与金边战靴',
          outfitAccessory: '完整翡翠绿十字核心水晶、金色发饰',
          outfitOther: '周身流转光属性以太微粒，可调用短暂因果律预判与因果光束',
        }),
        Object.freeze({
          formId: 'pneuma',
          label: '佩涅玛',
          displayName: '佩涅玛',
          shortLabel: '佩涅玛',
          title: '天之圣杯·真身',
          roles: Object.freeze(['异刃', '天之圣杯·觉醒态']),
          gender: '女',
          accentColor: '#3EE0B5',
          wbProId: 51,
          wbLiteId: 150,
          wbPairId: 'XB2-CHAR-PNEUMA-001',
          avatarUrl: PNEUMA_VISUAL_ASSETS.avatars[0],
          avatars: PNEUMA_VISUAL_ASSETS.avatars,
          portraitUrl: PNEUMA_VISUAL_ASSETS.portraits[0],
          portraits: PNEUMA_VISUAL_ASSETS.portraits,
          combatPower: 'T1 文明覆灭级·巅峰',
          height: '163cm',
          weight: '55kg',
          bodyMetrics: '圣洁平衡的完全态体态，灵魂与记忆彻底统合（163cm / 55kg）',
          coreCrystal: '完整翡翠绿十字形核心水晶（全功率共振）',
          appearance: '翡翠绿色高马尾长发，青碧澄澈双瞳，面容兼具焰的温柔与光的清冷，胸前完整翠绿十字核心水晶绽放强光',
          outfitTop: '纯白与祖母绿相间的半装甲光翼战斗服',
          outfitBottom: '白色神圣战斗裙甲配翡翠能量光带与银白长靴',
          outfitAccessory: '翡翠光翼冠饰、完整十字核心水晶',
          outfitOther: '背后展开半透明翠绿光翼，周身空间流淌着可重写物理定律的神圣以太光辉',
        }),
      ]),
    }),
  ]);
  const NIA_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://static.wikia.nocookie.net/xenoblade/images/0/09/Nia_artwork.png/revision/latest?cb=20231007081006',
      'https://static.wikia.nocookie.net/xenoblade/images/a/a8/XC2_Nia_Blade_Artwork.png/revision/latest?cb=20190203040042',
    ]),
    avatars: Object.freeze([
      'https://static.wikia.nocookie.net/xenoblade/images/7/7a/Nia-portrait.png/revision/latest?cb=20171222174412',
      'https://static.wikia.nocookie.net/xenoblade/images/4/4b/Nia_Blade_Portrait.png/revision/latest?cb=20200727205545',
    ]),
  });
  const NIA_XB3_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/QTBynCfadDD4.webp',
      'https://static.wikia.nocookie.net/xenoblade/images/5/59/Nia_Queen_of_Agnus_Artwork.png/revision/latest?cb=20240901180455',
      'https://static.wikia.nocookie.net/xenoblade/images/d/df/XC3_Nia_Artwork.png/revision/latest?cb=20230720042723',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/p158zcUi9HTR.webp',
      'https://static.wikia.nocookie.net/xenoblade/images/b/b2/Hero_Nia.png/revision/latest?cb=20240901175903',
    ]),
  });
  const MIO_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://static.wikia.nocookie.net/xenoblade/images/d/dc/XC3_Mio_Artwork.png/revision/latest/scale-to-width-down/1000?cb=20241106061034',
      'https://static.wikia.nocookie.net/xenoblade/images/2/28/MioOuroboros.webp/revision/latest?cb=20250101004446',
    ]),
    avatars: Object.freeze([
      'https://static.wikia.nocookie.net/xenoblade/images/2/28/Mio_portrait.png/revision/latest?cb=20231121202430',
      'https://static.wikia.nocookie.net/xenoblade/images/2/2a/XC3_Mio_Launch_Celebration_Artwork.jpg/revision/latest?cb=20230921050411',
    ]),
  });
  const SENA_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://static.wikia.nocookie.net/xenoblade/images/0/0b/XC3_Sena_Artwork.png/revision/latest?cb=20241106061548',
      'https://static.wikia.nocookie.net/xenoblade/images/c/cc/SenaOuroboros.webp/revision/latest?cb=20241107074044',
    ]),
    avatars: Object.freeze([
      'https://static.wikia.nocookie.net/xenoblade/images/2/25/Sena_portrait.png/revision/latest?cb=20231121204917',
    ]),
  });
  const MELIA_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://static.wikia.nocookie.net/xenoblade/images/f/ff/XCDE_Melia.png/revision/latest?cb=20241026191307',
      'https://static.wikia.nocookie.net/xenoblade/images/8/8b/XCDE_Melia_Future_Connected.png/revision/latest?cb=20241026191258',
    ]),
    avatars: Object.freeze([
      'https://static.wikia.nocookie.net/xenoblade/images/5/50/XCDE-Melia_Portrait.png/revision/latest?cb=20210328152714',
    ]),
  });
  const MELIA_XB3_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/5JPU13ovrxOK.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/svAIVMS1XzV8.webp',
      'https://static.wikia.nocookie.net/xenoblade/images/b/bd/Hero_Melia.png/revision/latest?cb=20220804153008',
    ]),
  });
  const GLIMMER_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://static.wikia.nocookie.net/xenoblade/images/7/77/XC3FR_Glimmer.png/revision/latest?cb=20230425003352',
    ]),
    avatars: Object.freeze([
      'https://static.wikia.nocookie.net/xenoblade/images/c/c2/XC3FR_Glimmer_cropped.png/revision/latest?cb=20250714180412',
    ]),
  });
  const A_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://static.wikia.nocookie.net/xenoblade/images/e/ed/XC3FR_A.png/revision/latest?cb=20230425003249',
    ]),
    avatars: Object.freeze([
      'https://static.wikia.nocookie.net/xenoblade/images/6/61/XC3FR_A_cropped.png/revision/latest?cb=20250714180705',
    ]),
  });
  const EUNIE_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://static.wikia.nocookie.net/xenoblade/images/3/3f/XC3_Eunie_Artwork.png/revision/latest?cb=20241106060518',
      'https://static.wikia.nocookie.net/xenoblade/images/6/6b/Taion_Eunie_Interlink.webp/revision/latest?cb=20231007054056',
    ]),
    avatars: Object.freeze([
      'https://static.wikia.nocookie.net/xenoblade/images/3/39/Eunie_portrait.png/revision/latest?cb=20231121204154',
    ]),
  });
  const SHULK_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/zk6VYI357ueC.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/ntmhAY7uZHL1.webp',
    ]),
  });
  const SHULK_FR_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/68zVrcmgmsBm.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/LoUDJvNqSYpg.webp',
    ]),
  });
  const FIORA_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/SmS0LLDDwUVa.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/P80UmHZB993K.webp',
    ]),
  });
  const REYN_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/ZA4RpsRsvokm.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/o55XqVGatdXX.webp',
    ]),
  });
  const DUNBAN_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/7p0TgXjt4fWb.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/VcXkuOx3huUZ.webp',
    ]),
  });
  const SHARLA_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/wvayPPBp2sr5.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/4dn87T5tQoH1.webp',
    ]),
  });
  const RIKI_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/ZcJjYMWbUnX5.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/RwT5yrxrOHT5.webp',
    ]),
  });
  const ALVIS_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/XPvBZVvxxZca.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/OhG6VGx11tYG.webp',
    ]),
  });
  const REX_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/fLaEAE3p9IIj.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/s8YwgA84vXlS.webp',
    ]),
  });
  const REX_FR_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/52F4mcQXWn30.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/9LiDjKPiL1gX.webp',
    ]),
  });
  const TORA_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/yBoEnu5ODvTz.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/YdbxNbQbVAsF.webp',
    ]),
  });
  const POPPI_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/AzcFZ2Cd61uq.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/rrbCYMq3YQkR.webp',
    ]),
  });
  const DROMARCH_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/DJuG7WqP2d2R.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/nrpfgJMZNsFY.webp',
    ]),
  });
  const MORAG_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/i0HGi9Fn1SlE.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/jYP0rgcS8i5i.webp',
    ]),
  });
  const BRIGHID_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/JRC1dxhwoti1.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/mIK1EVHQAO44.webp',
    ]),
  });
  const ZEKE_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/1stLPbAGbTxC.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/lkOzKh0rSxyc.webp',
    ]),
  });
  const PANDORIA_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/wC0SY3zLbB9c.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/tcP2sDyNHLKD.webp',
    ]),
  });
  const JIN_XB2_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/f01WhEwQ1ZIl.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/QYFIVFA3U3Dg.webp',
    ]),
  });
  const JIN_TORNA_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/YZCkgLnIaK5D.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/oYecYalv0Bjp.webp',
    ]),
  });
  const MALOS_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/Bwi7aN2rtiPt.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/z97NPv2O2YD8.webp',
    ]),
  });
  const AZURDA_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/MH47kasU1SMx.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/syia6Y0BeM9b.webp',
    ]),
  });
  const AEGAEON_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/TbbEfe04JO42.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/L58triMRiz25.webp',
    ]),
  });
  const NOAH_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/guDsI6nPnNVb.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/rH7tZzVGASoL.webp',
    ]),
  });
  const TAION_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/ahqq1O9xmyZG.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/U4uFgEWh7b8L.webp',
    ]),
  });
  const LANZ_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/PLbC7kh1OHDJ.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/jVXL3onGFmoc.webp',
    ]),
  });
  const RIKU_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/2cpPj4MGUN7u.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/3R1e737WW0b2.webp',
    ]),
  });
  const MANANA_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/d9xBwvA3Qd8j.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/aHZN7u2kxBnj.webp',
    ]),
  });
  const ELMA_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/tmh8LRIL3o92.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/shSpnyraJn6B.webp',
    ]),
  });
  const LIN_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/gzt9v25xxH7H.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/Cn7Cf92E8QGx.webp',
    ]),
  });
  const IRINA_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/Z10KCi7ytLFp.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/5bc7pHYCQU0h.webp',
    ]),
  });
  const DOUG_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/KCm9Uw7QyKr1.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/0IFELWvkVTx4.webp',
    ]),
  });
  const CROSS_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/0u0AV5YZ7Z19.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/MT0d72Ia7cPY.webp',
    ]),
  });
  const LORA_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/Nby4MaBj56dS.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/XhG3vR9UkUZ7.webp',
    ]),
  });
  const ADDAM_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/IEzd0RFxmA41.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/DTxDInB1JSLV.webp',
    ]),
  });
  const HAZE_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/3H4cutESeqS2.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/c4CaDj0wGs1c.webp',
    ]),
  });
  const HUGO_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/dBhw1Es4PUZq.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/p0DwuapAwaEr.webp',
    ]),
  });
  const MIKHAIL_TORNA_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/noJHGM6ht1RB.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/yFIYiXg1rY5b.webp',
    ]),
  });
  const KINO_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/MHWfKaajN1RS.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/TBx7vIG0oJg2.webp',
    ]),
  });
  const NENE_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/sKPlM1Mfn4Ut.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/50n3CIdZYhqh.webp',
    ]),
  });
  const TYREA_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/ZzTa6p870yYU.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/u3us64XqfpOW.webp',
    ]),
  });
  const MATTHEW_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/vYP5Ty7NJUK2.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/6yNHrzrWjI34.webp',
    ]),
  });
  const NIKOL_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/g0v4aVwbK3zT.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/nt9xmAXBVJri.webp',
    ]),
  });
  const NAEL_VISUAL_ASSETS = Object.freeze({
    portraits: Object.freeze([
      'https://pic.91qubaobao.com/i/pUw9mnFwsHTc.webp',
    ]),
    avatars: Object.freeze([
      'https://pic.91qubaobao.com/i/WFiXqUM6vL23.webp',
    ]),
  });
  const RARE_BLADE_VISUAL_ENTRIES = [
    ['XB2-BLADE-KOSMOS-001', ['KOS-MOS Re:', 'KOS-MOS'], 'https://pic.91qubaobao.com/i/vbc3kxLo0pBd.webp'],
    ['XB2-BLADE-TELOS-001', ['T-elos Re:', 'T-elos'], 'https://pic.91qubaobao.com/i/RW25Q6YPQtua.webp'],
    ['XB2-BLADE-ZENOBIA-001', ['婆娑罗', 'Zenobia'], 'https://pic.91qubaobao.com/i/VFm2uqlPG3lM.webp'],
    ['XB2-BLADE-ADENINE-001', ['式', 'Adenine'], 'https://pic.91qubaobao.com/i/U8OLVeZNTSgD.webp'],
    ['XB2-BLADE-AGATE-001', ['玛瑙', 'Agate'], 'https://pic.91qubaobao.com/i/FJMnSWdOnzVb.webp'],
    ['XB2-BLADE-AZAMI-001', ['蓟', 'Azami'], 'https://pic.91qubaobao.com/i/97WU0Rykrj86.webp'],
    ['XB2-BLADE-VALE-001', ['鸣', 'Vale'], 'https://pic.91qubaobao.com/i/AEta0fY5XGYq.webp'],
    ['XB2-BLADE-PERUN-001', ['红莲', 'Perun'], 'https://pic.91qubaobao.com/i/P5aP2oQeicMa.webp'],
    ['XB2-BLADE-DAHLIA-001', ['月', 'Dahlia'], 'https://pic.91qubaobao.com/i/B43BnujxmGYr.webp'],
    ['XB2-BLADE-NEWT-001', ['纽兹', 'Newt'], 'https://pic.91qubaobao.com/i/NfLVwn1KlJtQ.webp'],
    ['XB2-BLADE-NIM-001', ['宇迦', 'Nim'], 'https://pic.91qubaobao.com/i/RDGKdBFZFqp8.webp'],
    ['XB2-BLADE-KASANDRA-001', ['重音', 'Kasandra'], 'https://pic.91qubaobao.com/i/E4mdh4P5Cxw5.webp'],
    ['XB2-BLADE-KORA-001', ['结', 'Kora'], 'https://pic.91qubaobao.com/i/9DiyoRN2VCvi.webp'],
    ['XB2-BLADE-FINCH-001', ['伊吹', 'Finch'], 'https://pic.91qubaobao.com/i/QJ3WRM30exuQ.webp'],
    ['XB2-BLADE-FLOREN-001', ['萤', 'Floren'], 'https://pic.91qubaobao.com/i/7K3cKRCAbLkC.webp'],
    ['XB2-BLADE-DAGAS-001', ['时叶', 'Dagas'], 'https://pic.91qubaobao.com/i/E0l21MZh2tJE.webp'],
    ['XB2-BLADE-PERCEVAL-001', ['宫比罗', 'Perceval'], 'https://pic.91qubaobao.com/i/rDFDlw0X9KwI.webp'],
    ['XB2-BLADE-GODFREY-001', ['雄黄', 'Godfrey'], 'https://pic.91qubaobao.com/i/ieRD9eGiTc5y.webp'],
    ['XB2-BLADE-GORG-001', ['八重切', 'Gorg'], 'https://pic.91qubaobao.com/i/VOw66vLalh19.webp'],
    ['XB2-BLADE-BOREAS-001', ['韦驮天', 'Boreas'], 'https://pic.91qubaobao.com/i/OSeFWZ5qccpB.webp'],
    ['XB2-BLADE-ELECTRA-001', ['雷鼓', 'Electra'], 'https://pic.91qubaobao.com/i/rwXU0IRZUghT.webp'],
    ['XB2-BLADE-URSULA-001', ['七冰', 'Ursula'], 'https://pic.91qubaobao.com/i/q2MYitzjd9R2.webp'],
  ].reduce((acc, [id, aliases, url]) => {
    const asset = Object.freeze({ portraits: Object.freeze([]), avatars: Object.freeze([url]) });
    acc[id] = asset;
    aliases.forEach(alias => { acc[alias] = asset; });
    return acc;
  }, {});
  const CHARACTER_VISUAL_ASSETS = Object.freeze({
    // Exact canonical & shared IDs
    'XB1-CHAR-SHULK-001': SHULK_VISUAL_ASSETS,
    'FC-CHAR-SHULK-001': SHULK_VISUAL_ASSETS,
    'FR-CHAR-SHULK-001': SHULK_FR_VISUAL_ASSETS,
    'XB1-CHAR-FIORA-001': FIORA_VISUAL_ASSETS,
    'XB1-CHAR-REYN-001': REYN_VISUAL_ASSETS,
    'XB1-CHAR-DUNBAN-001': DUNBAN_VISUAL_ASSETS,
    'XB1-CHAR-SHARLA-001': SHARLA_VISUAL_ASSETS,
    'XB1-CHAR-MELIA-001': MELIA_VISUAL_ASSETS,
    'FC-CHAR-MELIA-001': MELIA_VISUAL_ASSETS,
    'XB3-CHAR-MELIA-001': MELIA_XB3_VISUAL_ASSETS,
    'XB1-CHAR-RIKI-001': RIKI_VISUAL_ASSETS,
    'XB1-CHAR-ALVIS-001': ALVIS_VISUAL_ASSETS,
    'XB2-CHAR-REX-001': REX_VISUAL_ASSETS,
    'FR-CHAR-REX-001': REX_FR_VISUAL_ASSETS,
    'XB2-CHAR-PYRA-001': PYRA_VISUAL_ASSETS,
    'XB2-CHAR-MYTHRA-001': MYTHRA_VISUAL_ASSETS,
    'TORNA-CHAR-MYTHRA-001': MYTHRA_VISUAL_ASSETS,
    'XB2-CHAR-PNEUMA-001': PNEUMA_VISUAL_ASSETS,
    'GUEST-CHAR-CARTETHYIA-001': CARTETHYIA_VISUAL_ASSETS,
    'GUEST-CHAR-FLEURDELYS-001': FLEURDELYS_VISUAL_ASSETS,
    'GUEST-CHAR-AEMEATH-001': AEMEATH_VISUAL_ASSETS,
    'GUEST-CHAR-AEMEATH-MECHA-001': AEMEATH_MECHA_VISUAL_ASSETS,
    'GUEST-CHAR-YESHUNGUANG-001': YESHUNGUANG_VISUAL_ASSETS,
    'GUEST-CHAR-YESHUNGUANG-MINGXIN-001': YESHUNGUANG_MINGXIN_VISUAL_ASSETS,
    'GUEST-CHAR-YIXUAN-001': YIXUAN_VISUAL_ASSETS,
    'GUEST-CHAR-MIYABI-001': MIYABI_VISUAL_ASSETS,
    'GUEST-CHAR-FRIEREN-001': FRIEREN_VISUAL_ASSETS,
    'GUEST-CHAR-AMBER-001': AMBER_VISUAL_ASSETS,
    'GUEST-CHAR-KANZAKI-001': KANZAKI_VISUAL_ASSETS,
    'GUEST-CHAR-MIKOTO-001': MIKOTO_VISUAL_ASSETS,
    'XB2-CHAR-NIA-001': NIA_VISUAL_ASSETS,
    'XB3-CHAR-NIA-001': NIA_XB3_VISUAL_ASSETS,
    'XB2-CHAR-TORA-001': TORA_VISUAL_ASSETS,
    'XB2-CHAR-POPPI-001': POPPI_VISUAL_ASSETS,
    'XB2-CHAR-DROMARCH-001': DROMARCH_VISUAL_ASSETS,
    'XB2-CHAR-MORAG-001': MORAG_VISUAL_ASSETS,
    'XB2-CHAR-BRIGHID-001': BRIGHID_VISUAL_ASSETS,
    'TORNA-CHAR-BRIGHID-001': BRIGHID_VISUAL_ASSETS,
    'XB2-CHAR-ZEKE-001': ZEKE_VISUAL_ASSETS,
    'XB2-CHAR-PANDORIA-001': PANDORIA_VISUAL_ASSETS,
    'XB2-CHAR-JIN-001': JIN_XB2_VISUAL_ASSETS,
    'TORNA-CHAR-JIN-001': JIN_TORNA_VISUAL_ASSETS,
    'XB2-CHAR-MALOS-001': MALOS_VISUAL_ASSETS,
    'TORNA-CHAR-MALOS-001': MALOS_VISUAL_ASSETS,
    'XB2-CHAR-AZURDA-001': AZURDA_VISUAL_ASSETS,
    'XB2-CHAR-AEGAEON-001': AEGAEON_VISUAL_ASSETS,
    'TORNA-CHAR-AEGAEON-001': AEGAEON_VISUAL_ASSETS,
    'XB3-CHAR-NOAH-001': NOAH_VISUAL_ASSETS,
    'XB3-CHAR-MIO-001': MIO_VISUAL_ASSETS,
    'XB3-CHAR-EUNIE-001': EUNIE_VISUAL_ASSETS,
    'XB3-CHAR-TAION-001': TAION_VISUAL_ASSETS,
    'XB3-CHAR-LANZ-001': LANZ_VISUAL_ASSETS,
    'XB3-CHAR-SENA-001': SENA_VISUAL_ASSETS,
    'XB3-CHAR-RIKU-001': RIKU_VISUAL_ASSETS,
    'XB3-CHAR-MANANA-001': MANANA_VISUAL_ASSETS,
    'XBX-CHAR-ELMA-001': ELMA_VISUAL_ASSETS,
    'XBX-CHAR-LIN-001': LIN_VISUAL_ASSETS,
    'XBX-CHAR-DOUG-001': DOUG_VISUAL_ASSETS,
    'XBX-CHAR-IRINA-001': IRINA_VISUAL_ASSETS,
    'XBX-CHAR-CROSS-001': CROSS_VISUAL_ASSETS,
    'TORNA-CHAR-LORA-001': LORA_VISUAL_ASSETS,
    'XB2-CHAR-LORA-001': LORA_VISUAL_ASSETS,
    'TORNA-CHAR-ADDAM-001': ADDAM_VISUAL_ASSETS,
    'XB2-CHAR-ADDAM-001': ADDAM_VISUAL_ASSETS,
    'TORNA-CHAR-HAZE-001': HAZE_VISUAL_ASSETS,
    'TORNA-CHAR-HUGO-001': HUGO_VISUAL_ASSETS,
    'XB2-CHAR-HUGO-001': HUGO_VISUAL_ASSETS,
    'TORNA-CHAR-MIKHAIL-001': MIKHAIL_TORNA_VISUAL_ASSETS,
    'FC-CHAR-KINO-001': KINO_VISUAL_ASSETS,
    'FC-CHAR-NENE-001': NENE_VISUAL_ASSETS,
    'FC-CHAR-TYREA-001': TYREA_VISUAL_ASSETS,
    'FR-CHAR-MATTHEW-001': MATTHEW_VISUAL_ASSETS,
    'FR-CHAR-NIKOL-001': NIKOL_VISUAL_ASSETS,
    'FR-CHAR-GLIMMER-001': GLIMMER_VISUAL_ASSETS,
    'FR-CHAR-A-001': A_VISUAL_ASSETS,
    'FR-CHAR-NAEL-001': NAEL_VISUAL_ASSETS,
    // Bare display-name & alias fallbacks (cross-era names stay pinned to primary/earlier era)
    修尔克: SHULK_VISUAL_ASSETS,
    舒尔克: SHULK_VISUAL_ASSETS,
    菲奥伦: FIORA_VISUAL_ASSETS,
    莱茵: REYN_VISUAL_ASSETS,
    丹邦: DUNBAN_VISUAL_ASSETS,
    丹巴: DUNBAN_VISUAL_ASSETS,
    卡尔娜: SHARLA_VISUAL_ASSETS,
    夏尔拉: SHARLA_VISUAL_ASSETS,
    梅里亚: MELIA_VISUAL_ASSETS,
    梅莉亚: MELIA_VISUAL_ASSETS,
    科维斯女王: MELIA_XB3_VISUAL_ASSETS,
    科维斯真女王: MELIA_XB3_VISUAL_ASSETS,
    力奇: RIKI_VISUAL_ASSETS,
    里奇: RIKI_VISUAL_ASSETS,
    阿尔维斯: ALVIS_VISUAL_ASSETS,
    艾尔维斯: ALVIS_VISUAL_ASSETS,
    莱克斯: REX_VISUAL_ASSETS,
    雷克斯: REX_VISUAL_ASSETS,
    Rex: REX_VISUAL_ASSETS,
    焰: PYRA_VISUAL_ASSETS,
    光: MYTHRA_VISUAL_ASSETS,
    佩涅玛: PNEUMA_VISUAL_ASSETS,
    卡提希娅: CARTETHYIA_VISUAL_ASSETS,
    芙露德莉斯: FLEURDELYS_VISUAL_ASSETS,
    流浪骑士: CARTETHYIA_VISUAL_ASSETS,
    风潮之王: FLEURDELYS_VISUAL_ASSETS,
    爱弥斯: AEMEATH_VISUAL_ASSETS,
    飞行雪绒: AEMEATH_VISUAL_ASSETS,
    '爱弥斯·隧者兵装': AEMEATH_MECHA_VISUAL_ASSETS,
    隧者兵装: AEMEATH_MECHA_VISUAL_ASSETS,
    叶瞬光: YESHUNGUANG_VISUAL_ASSETS,
    青溟剑主: YESHUNGUANG_VISUAL_ASSETS,
    '叶瞬光·明心境': YESHUNGUANG_MINGXIN_VISUAL_ASSETS,
    明心境: YESHUNGUANG_MINGXIN_VISUAL_ASSETS,
    仪玄: YIXUAN_VISUAL_ASSETS,
    云岿山门主: YIXUAN_VISUAL_ASSETS,
    星见雅: MIYABI_VISUAL_ASSETS,
    虚狩: MIYABI_VISUAL_ASSETS,
    芙莉莲: FRIEREN_VISUAL_ASSETS,
    千年大魔法使: FRIEREN_VISUAL_ASSETS,
    安柏: AMBER_VISUAL_ASSETS,
    西风侦察骑士: AMBER_VISUAL_ASSETS,
    神裂火织: KANZAKI_VISUAL_ASSETS,
    必要之恶圣人: KANZAKI_VISUAL_ASSETS,
    御坂美琴: MIKOTO_VISUAL_ASSETS,
    超电磁炮: MIKOTO_VISUAL_ASSETS,
    炮姐: MIKOTO_VISUAL_ASSETS,
    尼娅: NIA_VISUAL_ASSETS,
    尼亚: NIA_VISUAL_ASSETS,
    安格努斯女王: NIA_XB3_VISUAL_ASSETS,
    安格努斯真女王: NIA_XB3_VISUAL_ASSETS,
    托拉: TORA_VISUAL_ASSETS,
    珀比: POPPI_VISUAL_ASSETS,
    波比: POPPI_VISUAL_ASSETS,
    多罗马克: DROMARCH_VISUAL_ASSETS,
    白虎: DROMARCH_VISUAL_ASSETS,
    莫拉格: MORAG_VISUAL_ASSETS,
    梅勒芙: MORAG_VISUAL_ASSETS,
    邦蒂: BRIGHID_VISUAL_ASSETS,
    布利希德: BRIGHID_VISUAL_ASSETS,
    布里吉德: BRIGHID_VISUAL_ASSETS,
    齐格: ZEKE_VISUAL_ASSETS,
    齐克: ZEKE_VISUAL_ASSETS,
    泽克: ZEKE_VISUAL_ASSETS,
    潘多莉亚: PANDORIA_VISUAL_ASSETS,
    真: JIN_XB2_VISUAL_ASSETS,
    伊拉之刃真: JIN_TORNA_VISUAL_ASSETS,
    灭: MALOS_VISUAL_ASSETS,
    阿祖尔达: AZURDA_VISUAL_ASSETS,
    爷爷: AZURDA_VISUAL_ASSETS,
    艾盖翁: AEGAEON_VISUAL_ASSETS,
    诺亚: NOAH_VISUAL_ASSETS,
    弥央: MIO_VISUAL_ASSETS,
    优妮: EUNIE_VISUAL_ASSETS,
    尤妮: EUNIE_VISUAL_ASSETS,
    泰恩: TAION_VISUAL_ASSETS,
    兰兹: LANZ_VISUAL_ASSETS,
    圣奈: SENA_VISUAL_ASSETS,
    塞娜: SENA_VISUAL_ASSETS,
    里克: RIKU_VISUAL_ASSETS,
    里库: RIKU_VISUAL_ASSETS,
    玛娜娜: MANANA_VISUAL_ASSETS,
    艾尔玛: ELMA_VISUAL_ASSETS,
    Elma: ELMA_VISUAL_ASSETS,
    林: LIN_VISUAL_ASSETS,
    '林·李·库': LIN_VISUAL_ASSETS,
    道格: DOUG_VISUAL_ASSETS,
    伊琳娜: IRINA_VISUAL_ASSETS,
    伊莉娜: IRINA_VISUAL_ASSETS,
    克罗斯: CROSS_VISUAL_ASSETS,
    Cross: CROSS_VISUAL_ASSETS,
    劳拉: LORA_VISUAL_ASSETS,
    罗拉: LORA_VISUAL_ASSETS,
    阿德尔: ADDAM_VISUAL_ASSETS,
    雨果: HUGO_VISUAL_ASSETS,
    胡戈: HUGO_VISUAL_ASSETS,
    霞: HAZE_VISUAL_ASSETS,
    海兹: HAZE_VISUAL_ASSETS,
    奇诺: KINO_VISUAL_ASSETS,
    基诺: KINO_VISUAL_ASSETS,
    妮妮: NENE_VISUAL_ASSETS,
    泰蕾娅: TYREA_VISUAL_ASSETS,
    马修: MATTHEW_VISUAL_ASSETS,
    尼科尔: NIKOL_VISUAL_ASSETS,
    尼克尔: NIKOL_VISUAL_ASSETS,
    火光: GLIMMER_VISUAL_ASSETS,
    格琳玛: GLIMMER_VISUAL_ASSETS,
    A: A_VISUAL_ASSETS,
    娜艾尔: NAEL_VISUAL_ASSETS,
    奈尔: NAEL_VISUAL_ASSETS,
    ...RARE_BLADE_VISUAL_ENTRIES,
  });
  const AFFECTION_STAGES = Object.freeze([
    { min: -100, max: -91, name: '仇恨憎恶', attitude: '称呼：只以“敌人”指代；语气：压低声量、短句打断，句尾带明确拒绝；行为：当面阻止玩家同行，并在玩家靠近时举起武器；边界：玩家解释、示好或靠近时立即攻击或驱逐；变化原因：正文已经发生该角色认定玩家不可共存的敌对事件。' },
    { min: -90, max: -71, name: '深恶痛绝', attitude: '称呼：只称“你”或以身份职务称呼；语气：语速放缓，回答前停顿后明确拒绝；行为：当面结束话题并离开，拒绝并排行动；边界：玩家单独接近或替该角色解释时立即制止；变化原因：正文已经发生该角色持续排斥玩家并拒绝和解的事件。' },
    { min: -70, max: -51, name: '厌恶', attitude: '称呼：以身份或职务称呼玩家；语气：用短句回应，被打断时明显加重语气；行为：只处理必要事务，完成后立刻离开；边界：玩家谈私人话题或靠近时转身避开；变化原因：正文已经发生该角色对玩家形成稳定负面印象的事件。' },
    { min: -50, max: -31, name: '反感', attitude: '称呼：以职位、种族或“你”称呼；语气：音量克制，先反问再作答，带明显怀疑；行为：只在任务需要时合作，并保持一臂以上距离；边界：玩家开亲密玩笑或越界提问时直接拒绝；变化原因：正文已经发生让该角色对玩家产生明确戒心的事件。' },
    { min: -30, max: -11, name: '冷淡', attitude: '称呼：直呼玩家姓名；语气：平稳短句，回应后不主动续话；行为：只回答必要问题，不主动分享自己的计划；边界：玩家追问私人经历或依赖关系时结束话题；变化原因：正文尚未发生足以让该角色主动拉近距离的事件。' },
    { min: -10, max: 10, name: '陌生', attitude: '称呼：只称“你”；语气：音量正常，问题简短，回答留有停顿；行为：只在当前场合需要时交流，不透露私人安排；边界：玩家询问私密信息或提出同行时先确认理由；变化原因：正文已经发生该角色与玩家首次正式接触的事件。' },
    { min: 11, max: 30, name: '留意', attitude: '称呼：直呼玩家姓名；语气：平稳交流，关键处主动追问一句；行为：愿意完成一次有限合作，并在事后观察玩家反应；边界：玩家索取重要秘密或要求站队时保留答复；变化原因：正文已经发生该角色确认玩家值得继续观察的具体事件。' },
    { min: 31, max: 50, name: '熟知', attitude: '称呼：直呼玩家姓名；语气：自然对话，遇到分歧时直接指出；行为：主动分享一项与当前任务有关的计划，并邀请玩家合作；边界：玩家替该角色做决定时当面拒绝；变化原因：正文已经发生双方多次可靠合作并建立基本信任的事件。' },
    { min: 51, max: 70, name: '友善', attitude: '称呼：直呼玩家姓名；语气：语速放松，开心时加重尾音，不满时直接说明；行为：主动询问玩家状况，并在任务中先照顾玩家；边界：玩家越权替该角色承诺或索取时明确拒绝；变化原因：正文已经发生玩家稳定支持并成为可信伙伴的事件。' },
    { min: 71, max: 90, name: '亲近', attitude: '称呼：直呼玩家姓名；语气：在普通对话中直接说出高兴、担心或不满，不再用客套话遮掩；行为：主动要求同行，遇险时先确认玩家安全；边界：玩家刻意疏远或试探感情时当场追问；变化原因：正文已经发生双方形成稳定特殊羁绊的事件。' },
    { min: 91, max: 100, name: '亲密', attitude: '称呼：直呼玩家姓名；语气：用贴近的低声或放松笑声表达关心，也能直接说出害怕失去对方；行为：主动提出共同计划，遇到危险时优先拉回玩家；边界：玩家伤害或背叛时停止亲近，当面质问并拉开距离；变化原因：正文已经发生双方长期互相扶持并确认特殊关系的事件。' },
  ]);

  const ATTITUDE_FORMAT_RE = /^称呼：.+；语气：.+；行为：.+；边界：.+；变化原因：.+$/;
  const VAGUE_ATTITUDE_RE = /(?:普通称呼|熟悉而不过分亲昵的称呼|亲近但符合性格的称呼|带有私人情感的称呼|独特昵称|只属于双方的称呼|最自然的亲密称呼|更自然的称呼|符合身份与场合的称呼|生疏称呼|疏离或贬低的称呼|拒绝用正常称呼|愿意表达真实情绪)/;
  const INDETERMINATE_ATTITUDE_RE = /(?:(?:若|如(?:果)?)(?:正文|设定|档案|资料|剧情)?(?:中|里)?(?:已经|已)?(?:出现|存在|有)(?:过)?(?:专属昵称|昵称|亲近称谓|称呼)|(?:正文|设定|档案|资料|剧情)(?:中|里)?(?:已经|已)出现[^；。]{0,24}(?:昵称|称谓|称呼)[^；。]{0,24}(?:则|就|再|才)?(?:使用|改用|采用)|(?:有|出现)(?:专属)?昵称(?:时|后)[^；。]{0,16}(?:使用|改用|采用|称呼)|必要时|视情况|视情形|按需|酌情)/;
  const REDUNDANT_ATTITUDE_NOTE_RE = /[，,](?:不使用|不加|不用|不叫|避免|避开|不以)[^；。]*/g;

  function normalizeAffection(value) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(-100, Math.min(100, number)) : 0;
  }

  function affectionStageFor(value) {
    const score = normalizeAffection(value);
    return AFFECTION_STAGES.findLast(stage => score >= stage.min) || AFFECTION_STAGES[5];
  }

  const TRUST_STAGES = Object.freeze([
    Object.freeze({ min: 0, max: 19, name: '戒备观望' }),
    Object.freeze({ min: 20, max: 39, name: '有限协作' }),
    Object.freeze({ min: 40, max: 59, name: '可靠同伴' }),
    Object.freeze({ min: 60, max: 79, name: '深度信赖' }),
    Object.freeze({ min: 80, max: 94, name: '生死相托' }),
    Object.freeze({ min: 95, max: 100, name: '绝对托付' }),
  ]);

  const DESIRE_STAGES = Object.freeze([
    Object.freeze({ min: 0, max: 19, name: '平静克制' }),
    Object.freeze({ min: 20, max: 39, name: '心绪微澜' }),
    Object.freeze({ min: 40, max: 59, name: '暧昧升温' }),
    Object.freeze({ min: 60, max: 79, name: '情动难抑' }),
    Object.freeze({ min: 80, max: 94, name: '炽烈沉溺' }),
    Object.freeze({ min: 95, max: 99, name: '濒临失守' }),
    Object.freeze({ min: 100, max: 100, name: '高潮爆发' }),
  ]);

  const PENDING_CLIMAX_PREFIX = '高潮事件::';
  const PENDING_CHAR_EVENT_PREFIX = '角色事件::';

  const CHARACTER_EVENT_REGISTRY = Object.freeze({
    'XB2-CHAR-PYRA-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '灶火旁停下的手', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '不是因为圣杯', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '发烫的掌心与领口', metric: '情欲度', min: 50 }),
    ]),
    'XB2-CHAR-MYTHRA-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '被戳破的逞强', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '收起尖刺的真心', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '藏不住的耳根发烫', metric: '情欲度', min: 50 }),
    ]),
    'XB2-CHAR-NIA-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '营火边放松的猫耳', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '不再躲闪的直球', metric: '好感度', min: 85 }),
    ]),
    'XB2-CHAR-MORAG-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '摘下军帽与面罩之后', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '职责之外的私约', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '军装领口松开的缝隙', metric: '情欲度', min: 50 }),
    ]),
    'XB2-CHAR-BRIGHID-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '日记本里的新一页', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '睁开的紫色双瞳', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '失态前的自言自语', metric: '情欲度', min: 50 }),
    ]),
    'XB2-CHAR-PANDORIA-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '起雾的圆框眼镜', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '收起吐槽的认真回答', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '闪个不停的肩头灯泡', metric: '情欲度', min: 50 }),
    ]),
    'XB2-CHAR-PNEUMA-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '不再分裂的视线', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '两个人的共同回答', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '过载的翠绿核心共振', metric: '情欲度', min: 50 }),
    ]),
    'XB1-CHAR-FIORA-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '多备的那一份热饭', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '不再只留在后方', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '衣领与肩侧的温差', metric: '情欲度', min: 50 }),
    ]),
    'XB1-CHAR-SHARLA-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '合上药包后的停顿', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '带着过去继续向前', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '诊治时反被扣住的手腕', metric: '情欲度', min: 50 }),
    ]),
    'XB1-CHAR-MELIA-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '卸下礼仪的片刻', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '以梅里亚本人之名', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '羽翼根部的轻颤', metric: '情欲度', min: 50 }),
    ]),
    'XB3-CHAR-MIO-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '合上日记本的夜风', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '把剩下的时间交给你', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '颈侧命火印记与猫耳', metric: '情欲度', min: 50 }),
    ]),
    'XB3-CHAR-EUNIE-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '拆不掉的嘴硬', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '不再自己硬扛', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '头顶小翼与黑色颈圈', metric: '情欲度', min: 50 }),
    ]),
    'XB3-CHAR-SENA-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '大锤放下来之后', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '不是因为力气才选我', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '发烫的蓝光发梢与腰腹', metric: '情欲度', min: 50 }),
    ]),
    'XB3-CHAR-MELIA-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '寝宫里的旧剑微光', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '百年孤寂之后的并肩', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '皇冠与长袍下的破绽', metric: '情欲度', min: 50 }),
    ]),
    'XB3-CHAR-NIA-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '咳掉的女王腔', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '卸下冠冕的真心话', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '狐耳与宽袖下的破防', metric: '情欲度', min: 50 }),
    ]),
    'XBX-CHAR-ELMA-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '下班后的那杯新茶', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '不只因为白鲸的使命', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '战斗服高领下的松懈', metric: '情欲度', min: 50 }),
    ]),
    'XBX-CHAR-IRINA-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '保养双枪后的实话', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '我自己的判断', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '夹克拉链松开之后', metric: '情欲度', min: 50 }),
    ]),
    'TORNA-CHAR-LORA-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '缝补衣角时的安稳', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '不只当雇佣兵与姐姐', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '长鞭收起后的温度', metric: '情欲度', min: 50 }),
    ]),
    'TORNA-CHAR-HAZE-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '净水与轻哼的调子', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '不是顺从，是我的选择', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '浅蓝核心旁的微颤', metric: '情欲度', min: 50 }),
    ]),
    'TORNA-CHAR-MYTHRA-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '差点又端出的烤焦料理', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '别像防着兵器一样看我', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '骄傲圣杯的脸红破绽', metric: '情欲度', min: 50 }),
    ]),
    'TORNA-CHAR-BRIGHID-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '写给未来自己的那一行', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '帝国之宝睁眼之时', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '蓝焰摇晃时的失礼警告', metric: '情欲度', min: 50 }),
    ]),
    'FC-CHAR-TYREA-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '磨刃时的那句嫌弃', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '这次由我自己决定', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '摘下面具后的紧绷防线', metric: '情欲度', min: 50 }),
    ]),
    'FR-CHAR-A-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '观测记录之外的停笔', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '不只负责记录你', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '赤红耳环侧的失衡', metric: '情欲度', min: 50 }),
    ]),
    'FR-CHAR-GLIMMER-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '调音时松开的眉梢', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '属于我自己的火与琴声', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '高马尾颈后与弦琴余温', metric: '情欲度', min: 50 }),
    ]),
    'FR-CHAR-NAEL-001': Object.freeze([
      Object.freeze({ key: 'aff_60', title: '琴键停下的片刻', metric: '好感度', min: 60 }),
      Object.freeze({ key: 'aff_85', title: '带着伤痕守住当下', metric: '好感度', min: 85 }),
      Object.freeze({ key: 'des_50', title: '耳廓与米色衣领间的颤动', metric: '情欲度', min: 50 }),
    ]),
  });

  const HARD_DESIRE_LOCKED_CHARACTER_IDS = new Set([
    'XB2-CHAR-REX-001',
    'XB2-CHAR-TORA-001',
    'XB2-CHAR-IONA-001',
    'XB2-CHAR-RHYS-001',
    'XB2-CHAR-MILTON-001',
    'XBX-CHAR-LIN-001',
    'TORNA-CHAR-MIKHAIL-001',
    'FC-CHAR-KINO-001',
    'FC-CHAR-NENE-001',
    'XB2-BLADE-ELECTRA-001',
    'XB2-BLADE-URSULA-001',
    'GUEST-CHAR-MIKOTO-001',
    'XB2-CHAR-NIA-001',
    'XBX-CHAR-TATSU-001',
    'FC-CHAR-TEELAN-001',
  ]);

  function isProtectedAge(entry) {
    const age = entry?.年龄或外观年龄 ?? entry?.年龄;
    if (age == null || String(age).trim() === '') return false;
    const match = String(age).trim().match(/^(?:外观)?(\d+(?:\.\d+)?)\s*(?:岁|$)/);
    return Boolean(match && Number(match[1]) < 18) || /未成年|儿童|孩童|幼体|幼崽/.test(String(age));
  }

  function isProtectedPlayer(state) {
    const id = String(state?.世界线?.扮演原著主角ID || '').trim().toUpperCase();
    return isProtectedAge(state?.身份) || HARD_DESIRE_LOCKED_CHARACTER_IDS.has(id);
  }

  function isUnavailableRole(record) {
    if (!record || typeof record !== 'object' || Array.isArray(record)) return true;
    const unavailable = /死亡|已死|已故|阵亡|消亡|消逝|沉睡|昏迷|封印|囚禁|附身控制|失联|失踪|下落不明/;
    return unavailable.test(String(record.生死状态 || ''))
      || Object.entries(record.即时状态 || {}).some(([key, value]) => value === true && unavailable.test(key));
  }

  const NON_HUMAN_DESIRE_CHARACTER_IDS = new Set([
    'XB2-CHAR-BANA-001',
    'XB2-CHAR-PUPUNIN-001',
    'XB2-CHAR-UMON-001',
    'XB2-CHAR-MUIMUI-001',
    'XB2-CHAR-TATAZO-001',
    'XB2-CHAR-NIRANIRA-001',
    'XB1-CHAR-RIKI-001',
    'XB3-CHAR-RIKU-001',
    'XB3-CHAR-MANANA-001',
    'XBX-CHAR-TATSU-001',
    'XB2-CHAR-AZURDA-001',
    'TORNA-CHAR-AZURDA-001',
    'XB2-CHAR-DROMARCH-001',
    'XB2-CHAR-POPPI-001',
    'XB2-CHAR-DOLMES-001',
    'XB2-CHAR-SEVER-001',
    'XB2-CHAR-PERDIDO-001',
    'XB2-CHAR-CRESSIDUS-001',
    'XB2-BLADE-BOREAS-001',
  ]);

  function normalizeTrust(value) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(0, Math.min(100, Math.round(number))) : 0;
  }

  function trustStageFor(value) {
    const score = normalizeTrust(value);
    return TRUST_STAGES.find(stage => score >= stage.min && score <= stage.max) || TRUST_STAGES[0];
  }

  function normalizeDesire(value) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(0, Math.min(100, Math.round(number))) : 0;
  }

  function desireStageFor(value) {
    const score = normalizeDesire(value);
    return DESIRE_STAGES.find(stage => score >= stage.min && score <= stage.max) || DESIRE_STAGES[0];
  }

  function isNonHumanDesireEnabled(state) {
    return state?.控制?.兽形情欲启用 === true;
  }

  function isHardDesireLockedCharacter(id, record = null, profile = null) {
    const key = safeText(id || profile?.id).trim().toUpperCase();
    if (key === PLAYER_CHARACTER_ID.toUpperCase() || HARD_DESIRE_LOCKED_CHARACTER_IDS.has(key)) return true;
    if (profile?.hardDesireLocked === true || isProtectedAge(record) || isProtectedAge(profile)) return true;
    if (/^(塔茨|蒂兰|御坂美琴|雷鼓|七冰)$/.test(key)) return true;
    const tagText = `${record?.身份标签 ?? ''} ${record?.身体资料?.躯体特征 ?? ''} ${profile?.body?.躯体特征 ?? ''}`;
    return /胸围：不记录|未成年|儿童|孩童|幼体|幼崽/.test(tagText);
  }

  function isNonHumanDesireCharacter(id, record = null, profile = null) {
    if (isHardDesireLockedCharacter(id, record, profile)) return false;
    const key = safeText(id || profile?.id).trim().toUpperCase();
    if (NON_HUMAN_DESIRE_CHARACTER_IDS.has(key)) return true;
    if (profile?.nonHumanDesire === true) return true;
    const tagText = `${record?.身份标签 ?? ''} ${record?.身体资料?.躯体特征 ?? ''} ${profile?.raceIdentity ?? ''}`;
    return /诺彭|巨神兽|兽型|兽形|人造刃/.test(tagText);
  }

  function isDesireLockedForCharacter(id, record = null, profile = null, allowNonHuman = false, state = null) {
    return isProtectedPlayer(state) || isHardDesireLockedCharacter(id, record, profile)
      || (!allowNonHuman && isNonHumanDesireCharacter(id, record, profile));
  }

  function normalizePlayerAttitude(value, fallback = '') {
    const text = statusText(value, '').trim().replace(/\s+/g, ' ').replace(
      /^(称呼：)([^；]+)(；)/,
      (_, label, appellation, tail) => `${label}${appellation.replace(REDUNDANT_ATTITUDE_NOTE_RE, '')}${tail}`,
    );
    return ATTITUDE_FORMAT_RE.test(text) && !VAGUE_ATTITUDE_RE.test(text) && !INDETERMINATE_ATTITUDE_RE.test(text)
      ? text
      : statusText(fallback, '').trim();
  }

  let mvu = null;
  let autoEnabled = true;
  let worldbookApiError = '';
  let heartbeatActive = false;
  let mvuCommitChain = Promise.resolve();
  const mvuCommitStats = {
    attempts: 0,
    writes: 0,
    skipped: 0,
    failures: 0,
    bySource: {},
  };
  const worldbookSwitchStats = {
    attempts: 0,
    writes: 0,
    skipped: 0,
    failures: 0,
  };
  let lastStatusState = null;
  let lastStatusChatKey = '';
  let fallbackChatKey = '';
  let statusChatEpoch = 0;
  let chatIdentitySequence = 0;
  let statusRefreshTimer = null;
  let statusDomObserver = null;
  const statusStateByChat = new Map();
  const chatIdentityKeys = new WeakMap();
  let characterProfileCache = new Map();
  let characterProfileFingerprint = '';
  let characterProfileRefreshPromise = null;
  let characterProfileHydrationFingerprint = '';
  let profileRefreshTimer = null;
  const profileAutoHealAttempts = new Map();
  const CUSTOM_VISUAL_EXT_KEY = 'xbw_custom_visuals_v1';
  const CUSTOM_VISUAL_CARD_KEY = 'XenobladeWorld';
  const CUSTOM_VISUAL_URL_STORAGE_KEY = 'xenoblade-world:custom-visuals-urls:v1';
  const CUSTOM_VISUAL_LOCAL_INDEX_KEY = 'xenoblade-world:custom-visuals-local-index:v1';
  const CUSTOM_VISUAL_IDB_NAME = 'xbw_custom_visuals_db_v1';
  const CUSTOM_VISUAL_IDB_STORE = 'images';
  const CUSTOM_VISUAL_LOCAL_PREFIX = 'local:';
  let customVisualConfig = {
    schemaVersion: 1,
    updatedAt: 0,
    background: { items: [], scrim: 38, fit: 'cover' },
    characters: {},
  };
  let customVisualLocalIndex = {
    schemaVersion: 1,
    background: [],
    pinnedBackgroundLocalId: '',
    characters: {},
  };
  const customVisualBlobUrls = new Map();
  let customVisualIdbPromise = null;
  let customVisualSyncReport = {
    settings: false,
    characterVar: false,
    chatMetadata: false,
    localDb: false,
    lastSyncedAt: 0,
  };
  let plotEntryCache = new Map();
  let plotEntryFingerprint = '';
  let worksWithStandaloneNodes = new Set();
  const ROUTE_A_SANDBOX_WORKS = new Set(['xb1', 'xb2', 'xb3', 'xbx', 'torna', 'fc', 'fr']);
  const isSandboxChapterWork = workId => {
    const resolved = resolveWorkId(workId);
    return ROUTE_A_SANDBOX_WORKS.has(resolved)
      || (plotEntryCache.size > 0 && !worksWithStandaloneNodes.has(resolved));
  };
  let chapterExitConditionSyncPromise = null;
  let statusUiVisible = true;
  let statusBarCollapsed = true;
  let statusActiveTab = 'status';
  let statusRoleSubtab = 'status';
  let statusSelectedCharacterId = '';
  const statusViewByChat = new Map();
  const statusVisualIndex = new Map();
  const STATUS_BOUND_ROOTS = new WeakSet();
  const SWIPE_FIREWALL_BOUND = new WeakSet();
  const UNSAFE_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const isSafeObjectKey = key => {
    const text = String(key ?? '').trim();
    return Boolean(text && !text.startsWith('$') && !UNSAFE_OBJECT_KEYS.has(text));
  };

  const lastSyncedFormByRole = new Map();
  let pendingFormWrites = 0;
  let formBookQueue = Promise.resolve();
  // MVU commits already have an ordered queue. Keep the separate book writes
  // in that same order without holding up the visible form or its buttons.
  function enqueueFormBook(group, targetForm, chatKey) {
    const write = () => chatKey === currentChatKey()
      ? syncWorldbookEntriesForForm(group, targetForm, chatKey)
      : { updated: false, reason: 'stale-chat' };
    const task = formBookQueue.then(write, write);
    formBookQueue = task.catch(() => undefined);
    return task;
  }

  function findMultiFormGroup(roleIdOrName, state = null) {
    const clean = safeText(roleIdOrName).trim();
    if (!clean) return null;
    const lower = clean.toLowerCase();
    const roles = state?.角色状态 && typeof state.角色状态 === 'object' ? state.角色状态 : null;
    for (const group of MULTI_FORM_GROUPS) {
      if (group.roleId.toLowerCase() === lower) return group;
      if (group.aliases.some(alias => alias.toLowerCase() === lower)) {
        if (!group.unifyStorageToPrimary && roles && roles['XB2-CHAR-PYRA-001']) {
          const isStandaloneAlias = lower === 'xb2-char-mythra-001' || lower === 'xb2-char-pneuma-001';
          if (isStandaloneAlias && roles[clean] && !roles[clean].当前形态) {
            return null;
          }
        }
        return group;
      }
      if (group.forms.some(f => f.wbPairId?.toLowerCase() === lower || f.formId.toLowerCase() === lower || f.displayName.toLowerCase() === lower)) {
        if (!group.unifyStorageToPrimary && roles && roles['XB2-CHAR-PYRA-001']) {
          const matchedStandalone = group.forms.find(f => f.wbPairId?.toLowerCase() === lower && f.wbPairId !== group.roleId);
          if (matchedStandalone && roles[matchedStandalone.wbPairId] && !roles[matchedStandalone.wbPairId].当前形态) {
            return null;
          }
        }
        return group;
      }
    }
    return null;
  }

  // 旧档可能以剧情自定键存储角色。渲染、查询和写入必须按同一个身份识别她。
  function recordFormGroup(id, state, record = state?.角色状态?.[id]) {
    const direct = findMultiFormGroup(id, state);
    if (direct || !record || id === PLAYER_CHARACTER_ID || ERA_VARIANT_BY_ID.has(id)) return direct;
    // 旧档里与焰并存的独立光、佩涅玛不能经由显示名被重新合并。
    if (findMultiFormGroup(id)) return null;
    return findMultiFormGroup(record.显示名, state);
  }

  function findSecondaryFormGroup(id) {
    const clean = safeText(id).trim();
    if (!clean) return null;
    const lower = clean.toLowerCase();
    for (const group of MULTI_FORM_GROUPS) {
      if (!group.isGuest && !group.unifyStorageToPrimary) continue;
      if (group.roleId.toLowerCase() === lower) continue;
      if (group.forms.some(f => f.wbPairId && f.wbPairId.toLowerCase() === lower)) {
        return group;
      }
    }
    return null;
  }

  function isSecondaryFormRoleId(id) {
    return Boolean(findSecondaryFormGroup(id));
  }

  function canonicalWorldbookControlId(pairId) {
    const clean = safeText(pairId).trim();
    const sec = findSecondaryFormGroup(clean);
    return sec ? sec.roleId : clean;
  }

  function findFormInGroup(group, formIdOrLabel) {
    if (!group || !Array.isArray(group.forms)) return null;
    const clean = safeText(formIdOrLabel).trim();
    if (!clean) return null;
    const lower = clean.toLowerCase();
    return group.forms.find(f => (
      f.formId.toLowerCase() === lower
      || f.displayName.toLowerCase() === lower
      || f.label.toLowerCase() === lower
      || f.shortLabel.toLowerCase() === lower
      || safeText(f.wbPairId).toLowerCase() === lower
    )) || null;
  }

  function resolveActiveFormForRecord(group, record = null, roleIdHint = '') {
    if (!group || !Array.isArray(group.forms) || !group.forms.length) return null;
    const explicit = findFormInGroup(group, record?.当前形态)
      || findFormInGroup(group, record?.显示名)
      || findFormInGroup(group, roleIdHint);
    if (explicit) return explicit;
    return findFormInGroup(group, group.defaultFormId) || group.forms[0];
  }

  function resolveMultiFormRoleKey(statData, roleId, fallbackName = '') {
    const cleanId = safeText(roleId).trim();
    const roles = statData?.角色状态 && typeof statData.角色状态 === 'object' ? statData.角色状态 : null;
    if (!roles) return '';
    if (roles[cleanId] && typeof roles[cleanId] === 'object') return cleanId;
    const direct = resolveStatRoleKey(statData, cleanId, fallbackName);
    if (direct && roles[direct] && typeof roles[direct] === 'object') return direct;
    const group = findMultiFormGroup(cleanId, statData) || (!ERA_VARIANT_BY_ID.has(cleanId) && findMultiFormGroup(fallbackName, statData));
    if (group) {
      if (roles[group.roleId] && typeof roles[group.roleId] === 'object') return group.roleId;
      for (const form of group.forms) {
        if (form.wbPairId && roles[form.wbPairId] && typeof roles[form.wbPairId] === 'object') {
          return form.wbPairId;
        }
      }
      for (const alias of group.aliases) {
        const hit = Object.keys(roles).find(k => (
          k !== PLAYER_CHARACTER_ID
          && roles[k]
          && typeof roles[k] === 'object'
          && (!ERA_VARIANT_BY_ID.has(k) || findMultiFormGroup(k, statData) === group)
          && (k.toLowerCase() === alias.toLowerCase() || safeText(roles[k].显示名).trim().toLowerCase() === alias.toLowerCase())
        ));
        if (hit) return hit;
      }
    }
    return '';
  }

  // Only upgrade unchanged built-in values. Notes and story-specific overrides stay intact.
  const oldMechDefaults = Object.freeze({
    身高: '163cm（悬浮机甲足具时视觉约168cm）', 体重: '47kg',
    躯体特征: '胸围：83.5cm；腰围：58.0cm；臀围：86.5cm；罩杯：C（163cm披覆光翼机兵外装甲）',
    核心水晶: '无天然核心水晶（异域机兵融合体，胸口声痕与隧者炉芯共振）',
    外貌: '163cm配展开近3米的多重推进光翼，樱粉高马尾与星辉金瞳不变，披挂白金红流线型机兵外装甲',
    上装: '贴合战斗服外覆的流线型白金红星穹装甲胸甲与肩翼单元，胸口声痕核心绽放暖亮光流',
    下装: '高机动机兵腿甲与悬浮推进脚部模块，凌空悬浮姿态干脆利落',
    饰品: '悬浮背脊与耳际的星环校准仪、由炉芯投影构筑的双侧光翼矩阵',
    其他: '周身环绕星屑推进环与数据轨迹，随时释放热能星芒与轨道突袭',
  });

  function applyFormFieldsToRoleRecord(group, record, targetForm, switching = false) {
    if (!group || !record || typeof record !== 'object' || !targetForm) return false;
    let changed = false;
    const isOldDefault = (key, value) => targetForm.formId === 'aemeath_mecha' && oldMechDefaults[key] === value;
    const available = group.forms.map(f => f.displayName);
    if (!Array.isArray(record.可用形态) || record.可用形态.join('|') !== available.join('|')) {
      record.可用形态 = available;
      changed = true;
    }
    if (record.当前形态 !== targetForm.displayName) {
      record.当前形态 = targetForm.displayName;
      changed = true;
    }
    if ((switching || !record.显示名) && record.显示名 !== targetForm.displayName) {
      record.显示名 = targetForm.displayName;
      changed = true;
    }
    if (targetForm.title && (switching || !record.身份标签) && record.身份标签 !== targetForm.title) {
      record.身份标签 = targetForm.title;
      changed = true;
    }
    if (targetForm.gender && !hasUsefulGenderValue(record.性别)) {
      record.性别 = targetForm.gender;
      changed = true;
    }
    if (targetForm.combatPower && (switching || !hasUsefulStatusValue(record.战力基准))) {
      const nextBase = normalizeCombatTier(targetForm.combatPower);
      if (record.战力基准 !== nextBase) {
        record.战力基准 = nextBase;
        changed = true;
      }
      const nextFinal = currentCombatPowerForAffinity(
        nextBase,
        record.御刃者契合度 || '不适用',
        record.战力折损 || 0,
        nextBase,
      );
      if (record._战斗力 !== nextFinal) {
        record._战斗力 = nextFinal;
        changed = true;
      }
    }
    const prevBody = record.身体资料 && typeof record.身体资料 === 'object' ? { ...record.身体资料 } : {};
    const bodyUpdates = {
      ...(targetForm.height ? { 身高: targetForm.height } : {}),
      ...(targetForm.weight ? { 体重: targetForm.weight } : {}),
      ...(targetForm.bodyMetrics ? { 躯体特征: targetForm.bodyMetrics } : {}),
      ...(targetForm.coreCrystal ? { 核心水晶: targetForm.coreCrystal } : {}),
    };
    Object.entries(bodyUpdates).forEach(([k, v]) => {
      if (v && (switching || !prevBody[k] || isOldDefault(k, prevBody[k])) && prevBody[k] !== v) {
        prevBody[k] = v;
        changed = true;
      }
    });
    record.身体资料 = prevBody;

    const prevOutfit = record.外观与衣着 && typeof record.外观与衣着 === 'object' ? { ...record.外观与衣着 } : {};
    const outfitUpdates = {
      ...(targetForm.appearance ? { 外貌: targetForm.appearance } : {}),
      ...(targetForm.outfitTop ? { 上装: targetForm.outfitTop } : {}),
      ...(targetForm.outfitBottom ? { 下装: targetForm.outfitBottom } : {}),
      ...(targetForm.outfitAccessory ? { 饰品: targetForm.outfitAccessory } : {}),
      ...(targetForm.outfitOther ? { 其他: targetForm.outfitOther } : {}),
    };
    Object.entries(outfitUpdates).forEach(([k, v]) => {
      if (v && (switching || !prevOutfit[k] || isOldDefault(k, prevOutfit[k])) && prevOutfit[k] !== v) {
        prevOutfit[k] = v;
        changed = true;
      }
    });
    record.外观与衣着 = prevOutfit;
    return changed;
  }

  function getOpeningGuestSelectionsRaw(state = null) {
    const context = liveContext();
    const metadata = context?.chatMetadata ?? context?.chat_metadata;
    const fromMeta = metadata?.xbw_opening_guest_v1;
    if (fromMeta && typeof fromMeta === 'object' && !Array.isArray(fromMeta)) {
      return cloneStatusState(fromMeta);
    }
    const st = state || lastKnownStatusState() || currentState();
    const fromStat = st?.元数据?.异域来客配置;
    if (fromStat && typeof fromStat === 'object' && !Array.isArray(fromStat)) {
      return cloneStatusState(fromStat);
    }
    return {};
  }

  function isGuestDisabledInOpening(guestId, state = null) {
    const selections = getOpeningGuestSelectionsRaw(state);
    const group = findMultiFormGroup(guestId, state);
    const key = group?.roleId || safeText(guestId).trim();
    const sel = selections[key];
    return sel?.mode === 'disabled';
  }

  function getGuestFallbackProfile(idOrKey) {
    const clean = safeText(idOrKey).trim();
    if (!clean) return null;
    const lower = clean.toLowerCase();
    const group = findMultiFormGroup(clean);
    let guestEntry = group?.isGuest ? GUEST_REGISTRY[group.roleId] : null;
    let form = null;
    if (guestEntry) {
      form = findFormInGroup(group, clean) || findFormInGroup(group, group.defaultFormId) || group.forms[0];
    } else {
      for (const candidate of Object.values(GUEST_REGISTRY)) {
        const forms = Object.values(candidate?.forms || {});
        const matchedForm = forms.find(f => (
          safeText(f.wbPairId).toLowerCase() === lower
          || safeText(f.formId).toLowerCase() === lower
          || safeText(f.displayName).toLowerCase() === lower
          || safeText(f.shortLabel).toLowerCase() === lower
          || safeText(f.title).toLowerCase() === lower
        ));
        if (
          safeText(candidate.id).toLowerCase() === lower
          || safeText(candidate.roleId).toLowerCase() === lower
          || safeText(candidate.name).toLowerCase() === lower
          || safeText(candidate.fullName).toLowerCase() === lower
          || matchedForm
        ) {
          guestEntry = candidate;
          form = matchedForm || candidate.forms?.[candidate.defaultFormId] || forms[0];
          break;
        }
      }
    }
    if (!guestEntry || !form) return null;
    const upperId = safeText(guestEntry.id).trim().toUpperCase();
    const hardDesireLocked = Boolean(
      guestEntry.hardDesireLocked
      || guestEntry.safetyTier === 'minor'
      || HARD_DESIRE_LOCKED_CHARACTER_IDS.has(upperId),
    );
    const aliasSet = new Set([
      guestEntry.id,
      guestEntry.roleId,
      guestEntry.name,
      guestEntry.fullName,
      ...(group?.aliases || []),
      ...Object.values(guestEntry.forms || {}).flatMap(f => [f.wbPairId, f.formId, f.displayName, f.shortLabel, f.title]),
    ].filter(Boolean));
    return {
      id: guestEntry.roleId || guestEntry.id,
      name: form.displayName || guestEntry.name,
      work: 'guest',
      workId: 'guest',
      isGuest: true,
      aliases: [...aliasSet],
      gender: form.gender || '女',
      hardDesireLocked,
      nonHumanDesire: false,
      title: form.title || '异域来客',
      roles: [...(form.roles || ['异域来客'])],
      raceIdentity: form.title || '异域来客',
      identity: form.intro || guestEntry.summary || '',
      goal: guestEntry.goal || form.intro || '在异度世界中寻找归途与同行契机',
      combatPower: form.combatPower,
      driver: '不适用',
      affinity: '不适用',
      affinityLinkable: false,
      body: {
        身高: form.height,
        体重: form.weight,
        躯体特征: form.bodyMetrics,
        核心水晶: form.coreCrystal,
      },
      outfit: {
        外貌: form.appearance,
        上装: form.outfitTop,
        下装: form.outfitBottom,
        饰品: form.outfitAccessory,
        其他: form.outfitOther,
      },
      knownInformation: { 异域背景: form.intro || guestEntry.summary },
      privateProfile: { 性爱经验: '未记录', 持久痕迹: '', _总高潮次数: 0 },
      ability: { 能力条目: {} },
    };
  }

  function dispatchFormChangedEvent(detail) {
    if (!detail || typeof detail !== 'object') return;
    const EvCtor = HOST.CustomEvent || globalThis.CustomEvent || HOST.Event || globalThis.Event;
    if (typeof EvCtor !== 'function') return;
    const emitOn = target => {
      if (typeof target?.dispatchEvent !== 'function') return;
      try {
        const ev = EvCtor === HOST.Event || EvCtor === globalThis.Event
          ? Object.assign(new EvCtor('xbw:form-changed', { bubbles: false }), { detail })
          : new EvCtor('xbw:form-changed', { detail, bubbles: false });
        target.dispatchEvent(ev);
      } catch {}
    };
    emitOn(HOST);
    if (DOC && DOC !== HOST) emitOn(DOC);
  }

  async function syncWorldbookEntriesForForm(group, targetForm, chatKey) {
    if (!group || !targetForm) return { updated: false, reason: 'missing-form' };
    if (autoSwitchDebounceTimer) {
      try { HOST.clearTimeout(autoSwitchDebounceTimer); } catch {}
      autoSwitchDebounceTimer = null;
    }
    try {
      const wbName = await resolveWorldbookName();
      if (chatKey !== currentChatKey()) return { updated: false, reason: 'stale-chat' };
      if (!wbName || typeof updateWorldbookWith !== 'function') {
        return { updated: false, reason: 'no-worldbook-api' };
      }
      const proToEnable = new Set(targetForm.wbProId ? [Number(targetForm.wbProId)] : []);
      const idsToDisable = new Set();
      group.forms.forEach(form => {
        if (form.formId === targetForm.formId) {
          if (form.wbLiteId) idsToDisable.add(Number(form.wbLiteId));
        } else {
          if (form.wbProId) idsToDisable.add(Number(form.wbProId));
          if (group.isGuest && form.wbLiteId) idsToDisable.add(Number(form.wbLiteId));
        }
      });
      const targetPairEnable = safeText(targetForm.wbPairId).trim();
      const inactivePairsDisable = new Set(
        group.forms
          .filter(f => f.formId !== targetForm.formId && f.wbPairId)
          .map(f => f.wbPairId),
      );

      let touched = false;
      const isEntryMatchId = (entry, idSet) => idSet.has(Number(entry?.uid ?? entry?.id));
      const knownFormUids = new Set(group.forms.flatMap(f => [f.wbProId, f.wbLiteId].filter(Boolean).map(Number)));
      await updateWorldbookWith(wbName, current => current.map(entry => {
        const meta = entryMeta(entry);
        const variant = pairVariant(entry);
        const pairId = safeText(meta.pairId).trim();
        const entryUid = Number(entry?.uid ?? entry?.id);
        let nextEnabled = entry.enabled;
        if (isEntryMatchId(entry, proToEnable)) {
          nextEnabled = true;
        } else if (isEntryMatchId(entry, idsToDisable)) {
          nextEnabled = false;
        } else if (!knownFormUids.has(entryUid) && targetPairEnable && pairId === targetPairEnable && variant === 'detailed') {
          nextEnabled = true;
        } else if (
          (pairId && inactivePairsDisable.has(pairId) && (variant === 'detailed' || group.isGuest))
          || (targetPairEnable && pairId === targetPairEnable && variant === 'brief')
        ) {
          nextEnabled = false;
        } else {
          return entry;
        }
        if (Boolean(entry.enabled) === Boolean(nextEnabled)) return entry;
        touched = true;
        return { ...entry, enabled: Boolean(nextEnabled) };
      }));
      invalidateWorldbookCache();
      return { updated: touched, wbName };
    } catch (error) {
      console.warn('[Xenoblade world] syncWorldbookEntriesForForm failed', error);
      return { updated: false, reason: safeText(error?.message || error) };
    }
  }

  let consolePortraitHeight = 0; // 0 = auto, or 190..760 px
  let floatHudEnabled = false;
  let floatHudCollapsed = false;
  let floatHudPos = null;
  let wbMonitorEnabled = false;
  let wbMonitorPos = null;
  let wbStickyTurns = 2;

  let isFloorDeferred = false;
  let floorDeferGenEnded = false;
  let floorDeferMvuUpdated = false;
  let floorDeferStartedAt = 0;
  let floorDeferPendingDom = false;
  let floorDeferPendingStat = null;
  let floorDeferTurnArmed = false;
  let floorDeferHardTimer = null;
  let floorDeferGraceTimer = null;
  let floorDeferHardTimeoutMs = 90000;
  let floorDeferPostGenGraceMs = 2500;

  const FLOAT_HUD_ID = 'xbw-statusbar-float';
  const WB_MONITOR_ID = 'xbw-wb-float-monitor';
  const MICRO_EDIT_POPOVER_ID = 'xbw-micro-edit-popover';
  const HELP_POPOVER_ID = 'xbw-help-popover';
  const WB_CTRL_META_KEY = 'xbw_worldbook_ctrl';
  const WB_CTRL_STORAGE_PREFIX = 'xenoblade-world:wb-ctrl:';
  const PLOT_BACKUP_META_KEY = 'xbw_plot_backup';
  const PLOT_BACKUP_STORAGE_PREFIX = 'xenoblade-world:plot-backup:';
  const TRANS_PROMPT_META_KEY = 'xbw_trans_prompt';
  const TRANS_PROMPT_STORAGE_PREFIX = 'xenoblade-world:trans-prompt:';
  const TRANS_PROMPT_INJECT_ID = 'xbw_trans_prompt';
  const ACTION_OPTIONS_WB_UID = 1364;
  const ACTION_OPTIONS_WB_COMMENT = '[本体][交互][mvu_plot]快捷行动选项';
  let actionOptionsEnabled = true;
  let phoneUnreadListenerBound = false;
  let cachedPhoneUnreadCount = 0;
  let activeMicroEditCleanup = null;
  let activeHelpCleanup = null;

  const WORKS = Object.freeze({
    xb1: {
      id: 'xb1', code: 'XB1', name: '异度之刃1', version: '异度之刃1 决定版 / 1.0',
      chapters: [
        ['序章 改变命运的机会', '巨神界·上部-巨神-剑谷-加拉哈德前线-战场遗迹-中央断崖'],
        ['第1章 真正特别之物', '巨神界·上部-巨神-殖民地9-居住区-中央广场-居民服务区'],
        ['第2章 让他们付出代价', '巨神界·上部-巨神-殖民地9-居住区-中央街道-居民生活区'],
        ['第3章 与你一同成长', '巨神界·膝部-巨神-泰普拉洞窟-巨神之膝-洞窟主道-地下湖泊区'],
        ['第4章 我们自己走一趟', '巨神界·腿部-巨神-巨神之腿-难民营地-营地主区-补给帐篷区'],
        ['第5章 约定', '巨神界·上部-巨神-殖民地6-以太矿场-矿区主层-采掘平台'],
        ['第6章 他会付出代价', '巨神界·腰部-巨神-萨托尔沼泽-湿地腹地-北部浅滩-毒沼水域'],
        ['第7章 传说中的英雄诺彭', '巨神界·背部-巨神-玛克纳森林-边境村落-林冠平台-诺彭聚落'],
        ['第8章 梅里亚·安提卡', '巨神界·头部-巨神-艾尔特海-阿尔卡莫斯-皇都主区-海皇宫殿'],
        ['第9章 赞扎', '巨神界·头部-巨神-监狱岛-囚禁区-中央塔-封印回廊'],
        ['第10章 美纳斯的使者', '巨神界·背部-巨神-瓦拉克山-雪线山道-山腹洞窟-梅纳斯祭坛'],
        ['第11章 把他们全杀光', '巨神界·边界-剑谷-加拉哈德要塞-外围桥头-要塞中庭-核心指挥区'],
        ['第12章 欢迎回来', '巨神界·下部-坠落的机神之臂-海岸坠落带-残骸平原-内部通路'],
        ['第13章 混乱', '机神界·腿部-机神-机神之腿-中央工厂区-生产层-控制中枢'],
        ['第14章 大家都爱着你', '机神界·胸部-机神-阿格尼拉萨都-皇都中枢-中央塔-机神宫殿'],
        ['第15章 你不该那么做', '机神界·胸部-机神-机神核心-核心回廊-动力中枢-主反应层'],
        ['第16章 命运之路', '巨神界·胸腔内部-巨神-巨神心脏-监狱岛内部-心脏回廊-封印核心'],
        ['第17章 宣告终结', '巨神界·头部-巨神-监狱岛-神之居所-中枢大厅-最终祭坛'],
        ['尾声 新的世界', '巨神界·上部-巨神-殖民地9-海岸区-港湾平台-复兴聚落'],
      ],
    },
    xb2: {
      id: 'xb2', code: 'XB2', name: '异度之刃2', version: '异度之刃2 / 1.0',
      chapters: [
        ['第一章 相遇', '阿尔特斯·云海-阿祖尔达-巨神兽船腹-打捞平台-港口作业区'],
        ['第二章 适性', '古拉领-托里格镇-城镇中心-旅店街-莫拉格追捕区'],
        ['第三章 我们自己的战争', '英维迪亚烈-尤拉雅腹中-加丰特-佣兵村落-村中心-凡萨·米玛港区'],
        ['第四章 天之圣杯', '莫尔·阿尔丹-阿尔巴·卡瓦尼奇-旧工业区-市中心-工业设施区'],
        ['第五章 主与仆', '雷斯弗利亚群岛-凡塞特村-临海聚居区-村中心-港湾栈道'],
        ['第六章 伤痕', '洛修利亚-提奥索伊尔-王都中心-王宫区-冰雪街道'],
        ['第七章 她背负的恐惧', '雷斯弗利亚群岛-灵核熔炉-埃尔皮斯-深层试炼区-核心封印区'],
        ['第八章 世界树', '莫尔萨之地-世界树-树根层-旧世界都市遗址-下层通路'],
        ['第九章 雨', '世界树-境界层-中枢平台-空间观测区-境界回廊'],
        ['第十章 于是，少年遇见了少女', '世界树-乐园核心-核心祭坛-记忆空间-最终门扉'],
      ],
    },
    xb3: {
      id: 'xb3', code: 'XB3', name: '异度之刃3', version: '异度之刃3 / 1.0',
      chapters: [
        ['第一章 衔尾蛇', '艾欧尼翁·森特欧姆尼亚-梅尔纳斯之肩-战场遗迹-第九殖民地前线-衔尾蛇觉醒区'],
        ['第二章 摩比斯', '艾欧尼翁·佛尼斯地区-米利克草原-草原营地-科维斯战线-摩比斯观测区'],
        ['第三章 莎弗罗尼亚', '艾欧尼翁·彭特拉斯地区-里比平原-莎弗罗尼亚殖民地-殖民地主区-中央庭院'],
        ['第四章 生命', '艾欧尼翁·佛尼斯地区-玛克萨密林-密林深处-古战场遗迹-生命调查区'],
        ['第五章 日蚀', '艾欧尼翁·剑行域-中央大剑-剑锋营地-日蚀观测区-都市联络线'],
        ['第六章 抉择', '艾欧尼翁·云之藏所-悬浮岛群-中枢平台-记忆回廊-抉择祭坛'],
        ['第七章 时间重新流动', '起源-内部核心-时间回廊-世界融合中枢-最终决战区'],
      ],
    },
    xbx: {
      id: 'xbx', code: 'XBX', name: '异度之刃X', version: '异度之刃X / 1.0',
      chapters: [
        ['序章 觉醒', '米拉·原始大陆-星落盆地-坠毁区-白鲸残骸-求生营地'],
        ['第一章 新洛杉矶', '米拉·原始大陆-新洛杉矶-行政中枢-中央城区-居住区'],
        ['第二章 新边疆', '米拉·原始大陆-普里莫迪亚-中央平原-新边疆营地-探索前哨'],
        ['第三章 传承缔造者', '米拉·原始大陆-普里莫迪亚-海风基地-港区-指挥中心'],
        ['第四章 加恩格隆的威胁', '米拉·诺克蒂卢姆-荧光森林-深层林地-加恩格隆前线-侦察路线'],
        ['第五章 马农行动', '米拉·奥布拉-桑迪·巴姆峡谷-峡谷驿道-马农行动区-补给据点'],
        ['第六章 暗物质', '米拉·奥布拉-死人峡谷-荒原裂谷-暗物质调查区-地下通路'],
        ['第七章 背叛', '米拉·原始大陆-生命保存舱遗迹-地下设施-核心调查区-数据中枢'],
        ['第八章 风雨欲来', '米拉·原始大陆-新洛杉矶-行政区-政府中枢-议政大厅'],
        ['第九章 罗斯的战士', '米拉·西尔瓦卢姆-白雾荒原-深部盆地-罗斯前哨-战士营地'],
        ['第十章 祖法格的威胁', '米拉·西尔瓦卢姆-北西尔瓦卢姆-寒雾高地-祖法格据点-要塞外围'],
        ['第十一章 后果', '米拉·考尔德罗斯-火山荒原-熔岩峡谷-后果调查区-临时营地'],
        ['第十二章 深入核心', '米拉·考尔德罗斯-加恩格隆据点-要塞核心-主控塔-最终调查区'],
        ['尾声 未竟的米拉', '米拉·高空轨道-漂浮大陆群-未竟航线-观测坐标-远航终点'],
      ],
    },
    torna: {
      id: 'torna', code: 'TORNA', name: '黄金之国伊拉', version: 'Torna: The Golden Country / 1.0',
      chapters: [
        ['第一章 灭灾后的阿拉斯', '阿拉斯·伊拉王国-伊拉王国森林-边境林道-灭灾后营地-救援集结点'],
        ['第二章 劳拉与真', '阿拉斯·伊拉王国-费尔特利村-村中心-居民区-劳拉与真居所'],
        ['第三章 阿德尔与光', '阿拉斯·伊拉王国-阿莱塔-王都近郊-训练场-阿德尔与光会合地'],
        ['第四章 托里戈斯追查', '古拉领-托里格镇-城镇中心-追查路线'],
        ['第五章 伊拉保卫战', '阿拉斯·伊拉王国-伊拉首都-奥雷斯科-王宫区-防卫中枢'],
        ['第六章 巨神兽觉醒', '伊拉巨神兽-体内子宫-核心通道-巨神兽觉醒区-共振中枢'],
        ['第七章 奥雷斯科毁灭', '阿拉斯·伊拉王国-翱翔之台-高台遗迹-奥雷斯科观测区-毁灭避难所'],
        ['第八章 真成为食人种', '阿拉斯·伊拉王国-海伯村-村落边缘-真隐居处-食人种觉醒地'],
      ],
    },
    fc: {
      id: 'fc', code: 'FC', name: '相连的未来', version: 'Future Connected / 1.0',
      chapters: [
        ['第一章 巨神之肩', '巨神界·肩部-巨神之肩-坠落地-雾兽调查前线-幸存者营地'],
        ['第二章 格兰戴尔与雾兽', '巨神界·肩部-格兰戴尔-雾兽森林-林地腹地-腹地祭坛'],
        ['第三章 雾之王的真相', '巨神界·头部-阿尔卡莫斯-皇家庭园-庭园深处-雾之王真相区'],
        ['第四章 梅里亚的加冕', '巨神界·头部-阿尔卡莫斯-皇都中枢-王宫区-加冕仪式厅'],
      ],
    },
    fr: {
      id: 'fr', code: 'FR', name: '崭新的未来', version: 'Future Redeemed / 1.0',
      chapters: [
        ['第一章 解放者', '艾欧尼翁·森特欧姆尼亚-殖民地9-解放者营地-都市难民前线-马修与A会合区'],
        ['第二章 火光与尼科尔', '艾欧尼翁·森特欧姆尼亚-戈特洛克神谕遗迹-遗迹广场-火光与尼科尔会合区-调查路径'],
        ['第三章 娜艾尔与阿尔法', '艾欧尼翁·森特欧姆尼亚-拉古埃尔湖-湖畔路线-娜艾尔与阿尔法调查区-湖岸营地'],
        ['第四章 记忆空间', '起源-记忆空间-方舟-意识回廊-核心记忆区'],
        ['第五章 崭新的未来', '起源-起源核心-中央核心区-世界融合枢纽-崭新的未来决战区'],
      ],
    },
  });
  const DEFAULT_WORK_ID = 'xb2';

  function workConfig(workId) {
    return WORKS[workId] ?? WORKS[DEFAULT_WORK_ID];
  }

  function resolveWorkId(value) {
    const text = safeText(value).trim().toLowerCase();
    if (WORKS[text]) return text;
    return inferWorkId(text);
  }

  function workCode(workId) {
    return workConfig(resolveWorkId(workId)).code;
  }

  function workIdFromCode(value) {
    const code = safeText(value).trim().toUpperCase().replace(/^\[|\]$/g, '');
    return Object.values(WORKS).find(config => config.code === code)?.id || '';
  }

  function chapterCount(workId) {
    return workConfig(workId).chapters.length;
  }

  function chapterName(workId, chapter) {
    const config = workConfig(workId);
    const index = Math.max(0, Math.min(config.chapters.length - 1, (Number(chapter) || 1) - 1));
    return config.chapters[index]?.[0] || config.chapters[0]?.[0] || '第一章';
  }

  function chapterDefaultLocation(workId, chapter) {
    const config = workConfig(workId);
    const index = Math.max(0, Math.min(config.chapters.length - 1, (Number(chapter) || 1) - 1));
    return config.chapters[index]?.[1] || config.chapters[0]?.[1] || '初始地点';
  }

  function chapterStoryId(workId, chapter) {
    const resolvedWorkId = resolveWorkId(workId);
    const resolvedChapter = Math.max(1, Math.min(chapterCount(resolvedWorkId), Number(chapter) || 1));
    return `${workCode(resolvedWorkId)}-C${String(resolvedChapter).padStart(2, '0')}`;
  }

  const XB2_MINIMUM_EVENT_BY_NODE = Object.freeze({
    1: Object.freeze({ 1: 1, 2: 2, 3: 3, 4: 4, 5: 4, 6: 5, 7: 6 }),
    2: Object.freeze({ 1: 2, 2: 3, 3: 4, 4: 5, 5: 6, 6: 6, 7: 6 }),
    3: Object.freeze({ 1: 1, 2: 2, 3: 3, 4: 5, 5: 6 }),
    4: Object.freeze({ 1: 1, 2: 2, 3: 3, 4: 4, 5: 4, 6: 5, 7: 5 }),
    5: Object.freeze({ 1: 2, 2: 4, 3: 6, 4: 7 }),
    6: Object.freeze({ 1: 2, 2: 3, 3: 4, 4: 5, 5: 6, 6: 6 }),
    7: Object.freeze({ 1: 1, 2: 2, 3: 3, 4: 4, 5: 6 }),
    8: Object.freeze({ 1: 1, 2: 2, 3: 3, 4: 4, 5: 5 }),
    9: Object.freeze({ 1: 1, 2: 2, 3: 4, 4: 6, 5: 7 }),
    10: Object.freeze({ 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6 }),
  });

  function inferWorkId(value) {
    const text = safeText(value).trim().toLowerCase();
    if (!text) return DEFAULT_WORK_ID;
    if (WORKS[text]) return text;
    if (/异度之刃3|异度神剑3|xenoblade chronicles 3/.test(text)) return 'xb3';
    if (/异度之刃x|异度神剑x|xenoblade chronicles x/.test(text)) return 'xbx';
    if (/黄金国|伊拉|torna/.test(text)) return 'torna';
    if (/相连的未来|future connected/.test(text)) return 'fc';
    if (/崭新的未来|future redeemed/.test(text)) return 'fr';
    if (/异度之刃1|异度神剑1|xenoblade chronicles(?: 1)?/.test(text)) return 'xb1';
    return DEFAULT_WORK_ID;
  }
  const CONSOLE_CSS = `
.xbw-console-overlay{position:fixed;inset:0;height:100vh;height:100dvh;min-height:100vh;min-height:100dvh;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(5,6,12,.76);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
#xbw-console-overlay .xbw-console-modal{position:relative;width:min(840px,96vw);max-height:min(90vh,920px);display:flex;flex-direction:column;overflow:hidden;border:1px solid rgba(154,136,196,.28);border-radius:14px;background:linear-gradient(180deg,#121420 0%,#0d0f18 100%);color:#edf0f8;box-shadow:0 28px 90px rgba(0,0,0,.68),0 0 0 1px rgba(255,255,255,.04) inset;font:13.5px/1.55 "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;letter-spacing:0;text-align:left}
#xbw-console-overlay .xbw-console-modal::before{content:'';position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,rgba(61,220,151,.75) 0%,rgba(192,132,252,.85) 55%,rgba(251,113,133,.6) 100%);pointer-events:none;z-index:2}
#xbw-console-overlay .xbw-console-modal *{box-sizing:border-box;text-shadow:none!important}
#xbw-console-overlay .xbw-console-header{display:flex;gap:16px;justify-content:space-between;align-items:flex-start;padding:18px 20px 15px;border-bottom:1px solid rgba(139,130,170,.2);background:linear-gradient(180deg,rgba(28,24,42,.86) 0%,rgba(16,18,28,.92) 100%)}
#xbw-console-overlay .xbw-console-header h3,#xbw-console-overlay .xbw-console-header p{margin:0}
#xbw-console-overlay .xbw-console-header h3{font-size:19px;font-weight:700;line-height:1.25;color:#f8f5ff;letter-spacing:.2px}
#xbw-console-overlay .xbw-console-header p{margin-top:5px;color:#9da5bc;font-size:12px;line-height:1.45}
#xbw-console-overlay .xbw-console-kicker{font-size:10px;letter-spacing:2px;color:#3ddc97;font-weight:800;margin-bottom:3px}
#xbw-console-overlay .xbw-console-close,#xbw-wb-float-monitor .xbw-console-close,#xbw-micro-edit-popover .xbw-console-close,#xbw-help-popover .xbw-console-close{appearance:none;width:34px;height:34px;flex:0 0 auto;display:grid;place-items:center;border:1px solid rgba(148,136,184,.32);border-radius:9px;background:rgba(28,26,40,.85);color:#dcd6ee;font-size:20px;line-height:1;cursor:pointer;margin:0;padding:0;transition:border-color .16s ease,background .16s ease,color .16s ease}
#xbw-console-overlay .xbw-console-close:hover,#xbw-wb-float-monitor .xbw-console-close:hover,#xbw-micro-edit-popover .xbw-console-close:hover,#xbw-help-popover .xbw-console-close:hover{border-color:#c084fc;background:rgba(58,38,82,.85);color:#fff}
#xbw-console-overlay .xbw-console-close:focus-visible,#xbw-wb-float-monitor .xbw-console-close:focus-visible,#xbw-micro-edit-popover .xbw-console-close:focus-visible,#xbw-help-popover .xbw-console-close:focus-visible{outline:2px solid #c084fc;outline-offset:2px}
#xbw-console-overlay .xbw-console-body{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;padding:16px 20px 20px;overflow-y:auto;overflow-x:hidden;min-height:0;scrollbar-width:thin;scrollbar-color:#4c4363 transparent}
#xbw-console-overlay .xbw-console-body::-webkit-scrollbar{width:7px}
#xbw-console-overlay .xbw-console-body::-webkit-scrollbar-thumb{border-radius:999px;background:#4c4363}
#xbw-console-overlay .xbw-stat-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
#xbw-console-overlay .xbw-stat{padding:11px 12px;border:1px solid rgba(139,130,170,.2);border-radius:10px;background:rgba(24,25,38,.78);min-width:0}
#xbw-console-overlay .xbw-stat-wide{grid-column:span 2}
#xbw-console-overlay .xbw-stat span{display:block;color:#98a0b8;font-size:11px}
#xbw-console-overlay .xbw-stat strong{display:block;margin-top:3px;overflow-wrap:anywhere;color:#f4f2fc;font-size:13.5px}
#xbw-console-overlay .xbw-console-panel{display:grid;gap:0;border:1px solid rgba(139,130,170,.2);border-radius:10px;background:rgba(21,22,34,.82);overflow:hidden}
#xbw-console-overlay .xbw-console-line{display:grid;grid-template-columns:92px minmax(0,1fr);gap:10px;padding:9px 12px;border-bottom:1px solid rgba(139,130,170,.12)}
#xbw-console-overlay .xbw-console-line:last-child{border-bottom:0}
#xbw-console-overlay .xbw-console-line span{color:#98a0b8;font-size:12px}
#xbw-console-overlay .xbw-console-line strong{font-size:12.5px;color:#edf0f8;overflow-wrap:anywhere}
#xbw-console-overlay .xbw-console-controls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding-top:2px}
#xbw-console-overlay .xbw-console-modal input[type="text"],#xbw-console-overlay .xbw-console-modal input[type="url"],#xbw-console-overlay .xbw-console-modal input[type="search"],#xbw-console-overlay .xbw-console-modal select,#xbw-console-overlay .xbw-console-modal textarea{appearance:none;-webkit-appearance:none;width:100%;min-width:0;min-height:36px;margin:0;border:1px solid rgba(139,130,170,.28);border-radius:8px;background:#0b0d15!important;color:#f1effa!important;padding:8px 11px;font:13px/1.4 "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;outline:none;transition:border-color .16s ease,box-shadow .16s ease,background .16s ease}
#xbw-console-overlay .xbw-console-modal input::placeholder,#xbw-console-overlay .xbw-console-modal textarea::placeholder{color:#6f7791!important;opacity:1}
#xbw-console-overlay .xbw-console-modal select{background-image:linear-gradient(45deg,transparent 50%,#a89ec4 50%),linear-gradient(135deg,#a89ec4 50%,transparent 50%);background-position:calc(100% - 16px) 50%,calc(100% - 11px) 50%;background-size:5px 5px,5px 5px;background-repeat:no-repeat;padding-right:30px;cursor:pointer}
#xbw-console-overlay .xbw-console-modal select option,#xbw-console-overlay .xbw-console-modal select optgroup{background:#121420;color:#eef0f8}
#xbw-console-overlay .xbw-console-modal input:focus,#xbw-console-overlay .xbw-console-modal select:focus,#xbw-console-overlay .xbw-console-modal textarea:focus{border-color:#c084fc!important;box-shadow:0 0 0 3px rgba(192,132,252,.18)!important;background:#0e101b!important}
#xbw-console-overlay .xbw-console-button,#xbw-micro-edit-popover .xbw-console-button,#xbw-help-popover .xbw-console-button,#xbw-wb-float-monitor .xbw-console-button,#xbw-statusbar-float .xbw-console-button{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:36px;margin:0;border:1px solid rgba(148,136,184,.3);border-radius:8px;background:#1b1d2c;color:#e7e2f5;padding:7px 13px;font:700 12.5px/1.2 "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;cursor:pointer;white-space:nowrap;transition:border-color .16s ease,background .16s ease,color .16s ease,transform .12s ease}
#xbw-console-overlay .xbw-console-button:hover,#xbw-micro-edit-popover .xbw-console-button:hover,#xbw-help-popover .xbw-console-button:hover,#xbw-wb-float-monitor .xbw-console-button:hover,#xbw-statusbar-float .xbw-console-button:hover{border-color:#a887d8;background:#26233a;color:#ffffff}
#xbw-console-overlay .xbw-console-button:focus-visible,#xbw-micro-edit-popover .xbw-console-button:focus-visible,#xbw-help-popover .xbw-console-button:focus-visible,#xbw-wb-float-monitor .xbw-console-button:focus-visible,#xbw-statusbar-float .xbw-console-button:focus-visible{outline:2px solid #c084fc;outline-offset:2px}
#xbw-console-overlay .xbw-console-button:disabled,#xbw-micro-edit-popover .xbw-console-button:disabled,#xbw-help-popover .xbw-console-button:disabled,#xbw-wb-float-monitor .xbw-console-button:disabled,#xbw-statusbar-float .xbw-console-button:disabled{opacity:.45;cursor:not-allowed}
#xbw-console-overlay .xbw-console-button.xbw-primary,#xbw-micro-edit-popover .xbw-console-button.xbw-primary,#xbw-help-popover .xbw-console-button.xbw-primary,#xbw-wb-float-monitor .xbw-console-button.xbw-primary,#xbw-statusbar-float .xbw-console-button.xbw-primary{border-color:rgba(61,220,151,.55);background:linear-gradient(135deg,#115e4b 0%,#0f766e 100%);color:#ecfdf5;box-shadow:0 4px 14px rgba(16,185,129,.18)}
#xbw-console-overlay .xbw-console-button.xbw-primary:hover,#xbw-micro-edit-popover .xbw-console-button.xbw-primary:hover,#xbw-help-popover .xbw-console-button.xbw-primary:hover,#xbw-wb-float-monitor .xbw-console-button.xbw-primary:hover,#xbw-statusbar-float .xbw-console-button.xbw-primary:hover{border-color:#3ddc97;background:linear-gradient(135deg,#157a60 0%,#148f85 100%);color:#fff}
#xbw-console-overlay .xbw-console-button.xbw-secondary,#xbw-micro-edit-popover .xbw-console-button.xbw-secondary,#xbw-help-popover .xbw-console-button.xbw-secondary,#xbw-wb-float-monitor .xbw-console-button.xbw-secondary,#xbw-statusbar-float .xbw-console-button.xbw-secondary{border-color:rgba(139,130,170,.28);background:#161826;color:#d6d2ea}
#xbw-console-overlay .xbw-console-button.xbw-secondary:hover,#xbw-micro-edit-popover .xbw-console-button.xbw-secondary:hover,#xbw-help-popover .xbw-console-button.xbw-secondary:hover,#xbw-wb-float-monitor .xbw-console-button.xbw-secondary:hover,#xbw-statusbar-float .xbw-console-button.xbw-secondary:hover{border-color:#c084fc;background:#241d36;color:#fff}
#xbw-console-overlay .xbw-console-button.xbw-danger,#xbw-micro-edit-popover .xbw-console-button.xbw-danger,#xbw-help-popover .xbw-console-button.xbw-danger,#xbw-wb-float-monitor .xbw-console-button.xbw-danger,#xbw-statusbar-float .xbw-console-button.xbw-danger{border-color:rgba(251,113,133,.45);background:rgba(136,19,55,.55);color:#ffe4e6}
#xbw-console-overlay .xbw-console-button.xbw-danger:hover,#xbw-micro-edit-popover .xbw-console-button.xbw-danger:hover,#xbw-help-popover .xbw-console-button.xbw-danger:hover,#xbw-wb-float-monitor .xbw-console-button.xbw-danger:hover,#xbw-statusbar-float .xbw-console-button.xbw-danger:hover{border-color:#fb7185;background:rgba(159,18,57,.78);color:#fff}
#xbw-console-overlay .xbw-console-toolbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
#xbw-console-overlay .xbw-worldbook-name{flex:1 1 220px;color:#9ea6be;font-size:12px;overflow-wrap:anywhere}
#xbw-console-overlay .xbw-mode-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;padding:4px;border:1px solid rgba(139,130,170,.24);border-radius:10px;background:#090b12}
#xbw-console-overlay .xbw-mode-row .xbw-console-button{min-height:36px;border:1px solid transparent;border-radius:7px;background:transparent;color:#9da4bc;box-shadow:none}
#xbw-console-overlay .xbw-mode-row .xbw-console-button:hover{background:rgba(192,132,252,.1);color:#f3ebff;border-color:rgba(192,132,252,.22)}
#xbw-console-overlay .xbw-mode-row .xbw-console-button.is-tab-active,#xbw-console-overlay .xbw-mode-row .xbw-console-button.xbw-primary{border-color:rgba(192,132,252,.58);background:linear-gradient(135deg,rgba(147,51,234,.28) 0%,rgba(61,220,151,.16) 100%);color:#fcfaff;box-shadow:0 2px 12px rgba(147,51,234,.22)}
#xbw-console-overlay .xbw-mode-row .xbw-pro{color:#86efac}#xbw-console-overlay .xbw-mode-row .xbw-pro:hover{background:rgba(22,163,74,.18)}
#xbw-console-overlay .xbw-mode-row .xbw-lite{color:#bae6fd}#xbw-console-overlay .xbw-mode-row .xbw-lite:hover{background:rgba(14,165,233,.18)}
#xbw-console-overlay .xbw-limit-row{display:flex;gap:11px;align-items:center;padding:10px 12px;border:1px solid rgba(139,130,170,.2);border-radius:10px;background:rgba(21,22,34,.82)}
#xbw-console-overlay .xbw-limit-row span{flex:0 0 auto;font-size:12px;color:#c2c7dc}
#xbw-console-overlay .xbw-limit-row input{flex:1;min-width:120px}
#xbw-console-overlay .xbw-worldbook-filters{display:grid;grid-template-columns:minmax(0,1fr) minmax(150px,220px);gap:8px}
#xbw-console-overlay .xbw-worldbook-summary{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:2px 0;color:#9da5bc;font-size:11.5px}
#xbw-console-overlay .xbw-worldbook-metric{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border:1px solid rgba(139,130,170,.22);border-radius:999px;background:#0b0d15;color:#cbd5e1}
#xbw-console-overlay .xbw-worldbook-metric strong{color:#f5f3ff}
#xbw-console-overlay .xbw-worldbook-summary-note{flex:1 1 100%;color:#868fa8}
#xbw-console-overlay .xbw-worldbook-list{display:grid;gap:8px}
#xbw-console-overlay .xbw-worldbook-row{display:grid;grid-template-columns:30px minmax(140px,1fr) auto auto;gap:10px;align-items:center;min-width:0;padding:10px 12px;border:1px solid rgba(139,130,170,.2);border-radius:10px;background:rgba(20,21,33,.86);transition:border-color .15s ease,background .15s ease}
#xbw-console-overlay .xbw-worldbook-row:hover{border-color:rgba(192,132,252,.38);background:rgba(28,25,44,.9)}
#xbw-console-overlay .xbw-worldbook-icon{display:grid;place-items:center;width:28px;height:28px;border:1px solid rgba(61,220,151,.3);border-radius:8px;background:rgba(16,42,36,.75);color:#3ddc97;font-size:13px}
#xbw-console-overlay .xbw-worldbook-label{display:grid;gap:2px;min-width:0}
#xbw-console-overlay .xbw-worldbook-label strong{font-size:14px;color:#f5f3ff;overflow-wrap:anywhere}
#xbw-console-overlay .xbw-worldbook-label small{color:#8f97b0;font-size:11px;overflow-wrap:anywhere}
#xbw-console-overlay .xbw-worldbook-current{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:84px;padding:5px 9px;border:1px solid rgba(139,130,170,.28);border-radius:999px;background:#0e101a;color:#cbd5e1;font-size:11px;font-weight:700;white-space:nowrap}
#xbw-console-overlay .xbw-worldbook-current::before{content:'';width:6px;height:6px;border-radius:50%;background:#64748b;box-shadow:0 0 0 3px rgba(100,116,139,.12)}
#xbw-console-overlay .xbw-worldbook-current.xbw-state-detailed{border-color:rgba(61,220,151,.4);background:rgba(15,44,36,.85);color:#a7f3d0}#xbw-console-overlay .xbw-worldbook-current.xbw-state-detailed::before{background:#3ddc97;box-shadow:0 0 0 3px rgba(61,220,151,.15)}
#xbw-console-overlay .xbw-worldbook-current.xbw-state-brief{border-color:rgba(56,189,248,.4);background:rgba(12,37,56,.85);color:#bae6fd}#xbw-console-overlay .xbw-worldbook-current.xbw-state-brief::before{background:#38bdf8;box-shadow:0 0 0 3px rgba(56,189,248,.15)}
#xbw-console-overlay .xbw-worldbook-current.xbw-state-disabled{border-color:#3e4257;background:#141624;color:#8e96ad}
#xbw-console-overlay .xbw-worldbook-current.xbw-state-blocked{border-color:rgba(251,191,36,.42);background:rgba(44,33,15,.85);color:#fde68a}#xbw-console-overlay .xbw-worldbook-current.xbw-state-blocked::before{background:#fbbf24;box-shadow:0 0 0 3px rgba(251,191,36,.15)}
#xbw-console-overlay .xbw-pair-actions{display:inline-flex;align-items:center;gap:2px;padding:2px;border:1px solid rgba(139,130,170,.24);border-radius:8px;background:#0b0d15}
#xbw-console-overlay .xbw-pair-actions .xbw-console-button{min-height:30px;padding:5px 9px;border:0;border-radius:6px;background:transparent;color:#9da5bc;box-shadow:none}
#xbw-console-overlay .xbw-pair-actions .xbw-console-button:hover{background:#211d34;color:#f5f0ff}
#xbw-console-overlay .xbw-pair-actions .xbw-console-button.is-active{box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
#xbw-console-overlay .xbw-pair-actions .is-active[data-action="auto"]{background:#2d2942;color:#f8f5ff}
#xbw-console-overlay .xbw-pair-actions .is-active[data-action="pro"]{background:#12553f;color:#d1fae5}
#xbw-console-overlay .xbw-pair-actions .is-active[data-action="lite"]{background:#0c4a6e;color:#e0f2fe}
    .xbw-status-root,.custom-xbw-status-root{--xbw-line:#343746;--xbw-surface:#11131a;--xbw-surface2:#171923;--xbw-surface3:#20232f;--xbw-text:#f2f4f8;--xbw-muted:#a7adba;--xbw-accent:#e9d5ff;--xbw-accent2:#c084fc;--xbw-good:#3ddc97;--xbw-hot:#fb7185;position:relative;width:100%;max-width:1120px;margin:10px auto;border:1px solid var(--xbw-line);border-radius:8px;background:var(--xbw-surface);color:var(--xbw-text);font:13px/1.5 "Segoe UI","Microsoft YaHei",sans-serif;letter-spacing:0;text-align:left;overflow:hidden;box-shadow:0 14px 36px rgba(0,0,0,.28);user-select:text!important;-webkit-user-select:text!important}
    .xbw-status-root *,.custom-xbw-status-root *{box-sizing:border-box;text-shadow:none!important}
    .xbw-status-root button,.xbw-status-root [role="button"],.custom-xbw-status-root button,.custom-xbw-status-root [role="button"]{user-select:none!important;-webkit-user-select:none!important}
    .xbw-status-scroll,.custom-xbw-status-scroll{position:relative;z-index:2;min-width:0;min-height:0;flex:1 1 auto}
    .xbw-status-portrait-stage,.custom-xbw-status-portrait-stage{position:absolute;inset:0;z-index:1;display:none;overflow:hidden;pointer-events:none;background:transparent}
    .xbw-status-root.has-portrait>.xbw-status-portrait-stage,.xbw-status-root.has-portrait>.custom-xbw-status-portrait-stage,.custom-xbw-status-root.has-portrait>.xbw-status-portrait-stage,.custom-xbw-status-root.has-portrait>.custom-xbw-status-portrait-stage,.custom-xbw-status-root.custom-has-portrait>.xbw-status-portrait-stage,.custom-xbw-status-root.custom-has-portrait>.custom-xbw-status-portrait-stage{display:block}
    .xbw-status-portrait-image[hidden],.custom-xbw-status-portrait-image[hidden]{display:none!important}
    .xbw-status-portrait-image,.custom-xbw-status-portrait-image{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 4%;opacity:1;filter:saturate(1.03) contrast(1.03)}
    .xbw-status-portrait-scrim,.custom-xbw-status-portrait-scrim{position:absolute;inset:0;z-index:3;pointer-events:none;background:linear-gradient(90deg,rgba(7,7,11,.38) 0%,rgba(7,7,11,.14) 36%,rgba(7,7,11,.08) 64%,rgba(7,7,11,.36) 100%),linear-gradient(180deg,rgba(7,7,11,.04) 0%,rgba(7,7,11,.12) 56%,rgba(7,7,11,.42) 100%)}
    .xbw-status-ui-toggle,.custom-xbw-status-ui-toggle{position:relative;top:auto;right:auto;z-index:3;display:inline-flex;align-items:center;gap:6px;min-height:30px;padding:4px 8px;border:1px solid rgba(137,126,154,.72);border-radius:5px;background:rgba(15,13,20,.72);color:#f4ecfa;font:800 10px/1.1 inherit;cursor:pointer;backdrop-filter:blur(7px);box-shadow:0 4px 14px rgba(0,0,0,.22)}
    .xbw-status-ui-toggle:hover,.custom-xbw-status-ui-toggle:hover{border-color:#d5a8e8;background:rgba(40,29,49,.84)}
    .xbw-status-ui-toggle:focus-visible,.custom-xbw-status-ui-toggle:focus-visible{outline:2px solid #e9c6ff;outline-offset:2px}
    .xbw-status-ui-toggle[aria-pressed="true"],.custom-xbw-status-ui-toggle[aria-pressed="true"]{background:rgba(63,37,73,.82)}
    .xbw-status-ui-toggle[hidden],.custom-xbw-status-ui-toggle[hidden]{display:none!important}
    .xbw-status-root>.xbw-status-ui-restore,.custom-xbw-status-root>.custom-xbw-status-ui-restore{position:absolute;top:10px;right:10px;z-index:7;display:none}
    .xbw-status-root.has-portrait[data-ui-visible="false"]>.xbw-status-ui-restore,.xbw-status-root.has-portrait[data-ui-visible="false"]>.custom-xbw-status-ui-restore,.custom-xbw-status-root.has-portrait[data-ui-visible="false"]>.xbw-status-ui-restore,.custom-xbw-status-root.has-portrait[data-ui-visible="false"]>.custom-xbw-status-ui-restore,.custom-xbw-status-root.custom-has-portrait[data-ui-visible="false"]>.xbw-status-ui-restore,.custom-xbw-status-root.custom-has-portrait[data-ui-visible="false"]>.custom-xbw-status-ui-restore{display:inline-flex}
    .xbw-status-avatar-frame,.custom-xbw-status-avatar-frame{position:relative;overflow:hidden;isolation:isolate;background:linear-gradient(145deg,rgba(30,41,59,.92),rgba(15,23,42,.95))}
    .xbw-status-avatar-image,.custom-xbw-status-avatar-image{position:absolute;inset:0;z-index:2;display:block;width:100%;height:100%;object-fit:cover;object-position:center top;image-rendering:auto;-webkit-backface-visibility:hidden;backface-visibility:hidden;transform:translateZ(0)}
    .xbw-status-avatar-frame:not(.has-image)>.xbw-status-avatar-image,.custom-xbw-status-avatar-frame:not(.custom-has-image):not(.has-image)>.custom-xbw-status-avatar-image{display:none}
    .xbw-status-avatar-frame>.xbw-status-monogram,.custom-xbw-status-avatar-frame>.custom-xbw-status-monogram{position:relative;z-index:1}
    .xbw-status-root img.xbw-img-pending,.xbw-status-root img.custom-xbw-img-pending,.custom-xbw-status-root img.xbw-img-pending,.custom-xbw-status-root img.custom-xbw-img-pending,.custom-xbw-img-pending{opacity:0!important;transition:none!important}
    .xbw-img-pending{opacity:0!important;transition:none!important}
    .xbw-status-root.has-portrait .xbw-status-scroll>.xbw-status-topbar,.custom-xbw-status-root.has-portrait .custom-xbw-status-scroll>.custom-xbw-status-topbar,.xbw-status-root.has-portrait .xbw-status-scroll>.xbw-status-player-rail,.custom-xbw-status-root.has-portrait .custom-xbw-status-scroll>.custom-xbw-status-player-rail,.xbw-status-root.has-portrait .xbw-status-scroll>.xbw-status-relation-rail,.custom-xbw-status-root.has-portrait .custom-xbw-status-scroll>.custom-xbw-status-relation-rail,.xbw-status-root.has-portrait .xbw-status-scroll>.xbw-status-footer,.custom-xbw-status-root.has-portrait .custom-xbw-status-scroll>.custom-xbw-status-footer{background:rgba(10,9,14,.54);backdrop-filter:blur(8px)}
    .xbw-status-root.has-portrait .xbw-status-scroll>.xbw-status-panes,.custom-xbw-status-root.has-portrait .custom-xbw-status-scroll>.custom-xbw-status-panes{background:rgba(7,7,11,.12)}
    .xbw-status-root.has-portrait .xbw-status-pane,.custom-xbw-status-root.has-portrait .custom-xbw-status-pane{background:rgba(7,7,11,.18)}
    .xbw-status-root.has-portrait .xbw-status-status-content,.custom-xbw-status-root.has-portrait .custom-xbw-status-status-content{display:grid;gap:10px;min-width:0}
    .xbw-status-root.has-portrait .xbw-status-status-content>* ,.custom-xbw-status-root.has-portrait .custom-xbw-status-status-content>*{background:rgba(15,13,20,.38);backdrop-filter:blur(4px);box-shadow:0 10px 26px rgba(0,0,0,.14)}
    .xbw-status-root.has-portrait .xbw-status-section,.custom-xbw-status-root.has-portrait .custom-xbw-status-section{background:rgba(17,15,23,.42)}
    .xbw-status-root.has-portrait .xbw-status-metric,.custom-xbw-status-root.has-portrait .custom-xbw-status-metric{background:rgba(18,16,24,.4)}
    .xbw-status-root.has-portrait .xbw-status-badge,.custom-xbw-status-root.has-portrait .custom-xbw-status-badge{background:rgba(20,18,27,.42)}
    .xbw-status-root.has-portrait .xbw-status-list-row,.custom-xbw-status-root.has-portrait .custom-xbw-status-list-row{background:rgba(13,12,18,.4)}
    .xbw-status-root.has-portrait[data-ui-visible="false"]>.xbw-status-portrait-stage,.xbw-status-root.has-portrait[data-ui-visible="false"]>.custom-xbw-status-portrait-stage,.custom-xbw-status-root.has-portrait[data-ui-visible="false"]>.xbw-status-portrait-stage,.custom-xbw-status-root.has-portrait[data-ui-visible="false"]>.custom-xbw-status-portrait-stage,.custom-xbw-status-root.custom-has-portrait[data-ui-visible="false"]>.xbw-status-portrait-stage,.custom-xbw-status-root.custom-has-portrait[data-ui-visible="false"]>.custom-xbw-status-portrait-stage{background:#08070b}
    .xbw-status-root.has-portrait[data-ui-visible="false"] .xbw-status-portrait-scrim,.xbw-status-root.has-portrait[data-ui-visible="false"] .custom-xbw-status-portrait-scrim,.custom-xbw-status-root.has-portrait[data-ui-visible="false"] .xbw-status-portrait-scrim,.custom-xbw-status-root.has-portrait[data-ui-visible="false"] .custom-xbw-status-portrait-scrim,.custom-xbw-status-root.custom-has-portrait[data-ui-visible="false"] .xbw-status-portrait-scrim,.custom-xbw-status-root.custom-has-portrait[data-ui-visible="false"] .custom-xbw-status-portrait-scrim{opacity:0}
    .xbw-status-root[data-ui-visible="false"]>.xbw-status-topbar,.xbw-status-root[data-ui-visible="false"]>.custom-xbw-status-topbar,.xbw-status-root[data-ui-visible="false"]>.xbw-status-scroll,.xbw-status-root[data-ui-visible="false"]>.custom-xbw-status-scroll,.xbw-status-root[data-ui-visible="false"]>.xbw-status-footer,.xbw-status-root[data-ui-visible="false"]>.custom-xbw-status-footer,.custom-xbw-status-root[data-ui-visible="false"]>.xbw-status-topbar,.custom-xbw-status-root[data-ui-visible="false"]>.custom-xbw-status-topbar,.custom-xbw-status-root[data-ui-visible="false"]>.xbw-status-scroll,.custom-xbw-status-root[data-ui-visible="false"]>.custom-xbw-status-scroll,.custom-xbw-status-root[data-ui-visible="false"]>.xbw-status-footer,.custom-xbw-status-root[data-ui-visible="false"]>.custom-xbw-status-footer{display:none!important}
    .xbw-status-root.has-portrait[data-ui-visible="false"],.custom-xbw-status-root.has-portrait[data-ui-visible="false"],.custom-xbw-status-root.custom-has-portrait[data-ui-visible="false"]{min-height:min(84vh,860px);background:#08070b}
    .xbw-status-topbar,.custom-xbw-status-topbar{display:flex;justify-content:space-between;gap:12px;align-items:center;min-height:52px;padding:9px 12px;border-bottom:1px solid var(--xbw-line);background:#0c0e14}
    .xbw-status-location-wrap,.custom-xbw-status-location-wrap{display:flex;align-items:flex-start;gap:7px;min-width:0;flex:1 1 auto;max-width:100%}
    .xbw-status-pin,.custom-xbw-status-pin{color:var(--xbw-hot);font-size:11px}
    .xbw-status-location,.custom-xbw-status-location{display:block;flex:1 1 auto;min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere;word-break:break-word;line-height:1.4;font-size:13px;color:#e9d5ff}
    .xbw-status-world-meta,.custom-xbw-status-world-meta{display:flex;align-items:center;gap:7px;flex:0 0 auto}
    .xbw-status-quick-actions,.custom-xbw-status-quick-actions{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
    .xbw-status-quick-button,.custom-xbw-status-quick-button{appearance:none;min-height:30px;padding:4px 8px;border:1px solid #555064;border-radius:5px;background:#191721;color:#e9dff1;font:700 10px/1.1 inherit;cursor:pointer}
    .xbw-status-quick-button:hover,.custom-xbw-status-quick-button:hover{border-color:#a875bd;background:#2b2033;color:#fff4ff}
    .xbw-status-quick-button:focus-visible,.custom-xbw-status-quick-button:focus-visible{outline:2px solid #c084fc;outline-offset:2px}
    .xbw-status-root[data-xbw-collapsed="true"]>.xbw-status-portrait-stage,.custom-xbw-status-root[data-xbw-collapsed="true"]>.custom-xbw-status-portrait-stage,.xbw-status-root[data-xbw-collapsed="true"] .xbw-status-scroll>.xbw-status-player-rail,.custom-xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-scroll>.custom-xbw-status-player-rail,.xbw-status-root[data-xbw-collapsed="true"] .xbw-status-scroll>.xbw-status-relation-rail,.custom-xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-scroll>.custom-xbw-status-relation-rail,.xbw-status-root[data-xbw-collapsed="true"] .xbw-status-scroll>.xbw-status-panes,.custom-xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-scroll>.custom-xbw-status-panes{display:none}
    .xbw-status-root[data-xbw-collapsed="true"] .xbw-status-portrait-stage,.xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-portrait-stage,.custom-xbw-status-root[data-xbw-collapsed="true"] .xbw-status-portrait-stage,.custom-xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-portrait-stage,.xbw-status-root[data-xbw-collapsed="true"] .xbw-status-player-rail,.xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-player-rail,.custom-xbw-status-root[data-xbw-collapsed="true"] .xbw-status-player-rail,.custom-xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-player-rail,.xbw-status-root[data-xbw-collapsed="true"] .xbw-status-relation-rail,.xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-relation-rail,.custom-xbw-status-root[data-xbw-collapsed="true"] .xbw-status-relation-rail,.custom-xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-relation-rail,.xbw-status-root[data-xbw-collapsed="true"] .xbw-status-panes,.xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-panes,.custom-xbw-status-root[data-xbw-collapsed="true"] .xbw-status-panes,.custom-xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-panes{display:none!important}
    .xbw-status-root[data-xbw-collapsed="true"]>.xbw-status-scroll,.custom-xbw-status-root[data-xbw-collapsed="true"]>.custom-xbw-status-scroll{max-height:0;opacity:0;visibility:hidden;pointer-events:none}
    .xbw-status-root[data-xbw-layout="v3"][data-xbw-collapsed="true"],.custom-xbw-status-root[data-xbw-layout="v3"][data-xbw-collapsed="true"]{height:var(--xbw-status-collapsed-h,110px);margin-top:calc(var(--xbw-status-expanded-h,min(86dvh,860px)) - var(--xbw-status-collapsed-h,110px));min-height:0}
    .xbw-status-root[data-xbw-collapsed="true"]>.xbw-status-topbar,.custom-xbw-status-root[data-xbw-collapsed="true"]>.custom-xbw-status-topbar{background:#0b0a10}
    .xbw-status-root[data-xbw-collapsed="true"]>.xbw-status-footer,.custom-xbw-status-root[data-xbw-collapsed="true"]>.custom-xbw-status-footer{background:#0b0a10;box-shadow:none}
    .xbw-status-root[data-xbw-collapsed="true"] .xbw-status-location-wrap,.xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-location-wrap,.custom-xbw-status-root[data-xbw-collapsed="true"] .xbw-status-location-wrap,.custom-xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-location-wrap{display:none}
    .xbw-status-root[data-xbw-collapsed="true"] .xbw-status-world-meta,.xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-world-meta,.custom-xbw-status-root[data-xbw-collapsed="true"] .xbw-status-world-meta,.custom-xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-world-meta{width:100%;justify-content:space-between}
    .xbw-status-root[data-xbw-collapsed="true"] .xbw-status-mode,.xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-mode,.custom-xbw-status-root[data-xbw-collapsed="true"] .xbw-status-mode,.custom-xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-mode{display:none}
    .xbw-status-root[data-xbw-collapsed="true"] .xbw-status-quick-actions .xbw-status-quick-button:not([data-xbw-status-action="toggle-collapse"]),.xbw-status-root[data-xbw-collapsed="true"] .xbw-status-quick-actions .custom-xbw-status-quick-button:not([data-xbw-status-action="toggle-collapse"]),.xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-quick-actions .xbw-status-quick-button:not([data-xbw-status-action="toggle-collapse"]),.xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-quick-actions .custom-xbw-status-quick-button:not([data-xbw-status-action="toggle-collapse"]),.custom-xbw-status-root[data-xbw-collapsed="true"] .xbw-status-quick-actions .xbw-status-quick-button:not([data-xbw-status-action="toggle-collapse"]),.custom-xbw-status-root[data-xbw-collapsed="true"] .xbw-status-quick-actions .custom-xbw-status-quick-button:not([data-xbw-status-action="toggle-collapse"]),.custom-xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-quick-actions .xbw-status-quick-button:not([data-xbw-status-action="toggle-collapse"]),.custom-xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-quick-actions .custom-xbw-status-quick-button:not([data-xbw-status-action="toggle-collapse"]){display:none}
    .xbw-status-root[data-xbw-collapsed="true"] [data-xbw-status-action="toggle-ui"],.custom-xbw-status-root[data-xbw-collapsed="true"] [data-xbw-status-action="toggle-ui"]{display:none!important}
    .xbw-status-visual-switches,.custom-xbw-status-visual-switches{display:inline-flex;align-items:center;gap:4px;margin-left:auto;flex-wrap:wrap}
    .xbw-status-visual-button,.custom-xbw-status-visual-button{appearance:none;min-height:26px;padding:3px 7px;border:1px solid #5d5267;border-radius:5px;background:#1b1721;color:#eadcf3;font:700 10px/1.1 inherit;cursor:pointer;white-space:nowrap}
    .xbw-status-visual-button:hover,.custom-xbw-status-visual-button:hover{border-color:#c084fc;background:#2c2034;color:#fff5ff}
    .xbw-status-visual-button:focus-visible,.custom-xbw-status-visual-button:focus-visible{outline:2px solid #d8b4fe;outline-offset:2px}
    .xbw-status-time,.custom-xbw-status-time,.xbw-status-mode,.custom-xbw-status-mode{padding:5px 8px;border:1px solid #3b3e4d;border-radius:6px;background:#161923;color:#e6e9ef;font-size:11px;white-space:nowrap}
    .xbw-status-mode,.custom-xbw-status-mode{border-color:#6d4b83;background:#261a32;color:#e9d5ff}
    .xbw-status-player-rail,.custom-xbw-status-player-rail,.xbw-status-relation-rail,.custom-xbw-status-relation-rail{display:flex;gap:10px;align-items:center;min-width:0;min-height:48px;padding:7px 10px;border-bottom:1px solid var(--xbw-line);background:#12141c}
    .xbw-status-player-rail,.custom-xbw-status-player-rail{background:#15121c}
    .xbw-status-rail-label,.custom-xbw-status-rail-label{flex:0 0 auto;color:#c7b8d2;font-size:10px;font-weight:800;letter-spacing:.4px;white-space:nowrap}
    .xbw-status-rail-items,.custom-xbw-status-rail-items{display:flex;gap:7px;align-items:center;flex:1 1 auto;min-width:0;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin;scrollbar-color:#5b5267 #12141c}
    .xbw-status-rail-items::-webkit-scrollbar,.custom-xbw-status-rail-items::-webkit-scrollbar{height:6px}
    .xbw-status-rail-items::-webkit-scrollbar-thumb,.custom-xbw-status-rail-items::-webkit-scrollbar-thumb{border-radius:999px;background:#5b5267}
    .xbw-status-chip,.custom-xbw-status-chip{appearance:none;display:inline-flex;align-items:center;gap:6px;flex:0 0 auto;min-height:34px;padding:5px 10px;border:1px solid #3c3f4d;border-radius:7px;background:#1a1c25;color:#d8dbe3;font:700 12px/1.2 inherit;cursor:pointer;white-space:nowrap}
    .xbw-status-chip:hover,.custom-xbw-status-chip:hover{border-color:#696d7d;background:#222530}
    .xbw-status-chip:focus-visible,.custom-xbw-status-chip:focus-visible{outline:2px solid #c084fc;outline-offset:2px}
    .xbw-status-chip.is-active,.custom-xbw-status-chip.is-active{border-color:#c084fc;background:#2a1e36;color:#fff;box-shadow:inset 0 -2px 0 #d8b4fe}
    .xbw-status-chip-affection,.custom-xbw-status-chip-affection{color:#ff9aac;font-weight:800}
    .xbw-status-chip.is-present::before,.custom-xbw-status-chip.is-present::before{content:'';width:7px;height:7px;flex:0 0 auto;border-radius:50%;background:var(--xbw-good);box-shadow:0 0 0 3px rgba(61,220,151,.12)}
    .xbw-status-pane,.custom-xbw-status-pane{display:grid;grid-template-columns:minmax(0,1fr);min-width:0;max-width:100%;box-sizing:border-box;gap:10px;padding:12px;background:linear-gradient(180deg,#11131a,#141720)}
    .xbw-status-panes,.custom-xbw-status-panes{touch-action:pan-y;min-width:0;max-width:100%}
    .xbw-status-pane[hidden],.custom-xbw-status-pane[hidden]{display:none}
    .xbw-status-current,.custom-xbw-status-current{display:grid;grid-template-columns:54px minmax(0,1fr) auto;gap:11px;align-items:center;padding:10px;border-bottom:1px solid var(--xbw-line)}
    .xbw-status-monogram,.custom-xbw-status-monogram{display:grid;place-items:center;width:54px;height:64px;border:1px solid #4b3c5e;border-radius:8px;background:linear-gradient(145deg,#30213b,#191b26);color:#f3e8ff;font:800 22px/1 inherit}
    .xbw-status-name-row,.custom-xbw-status-name-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    [data-field="name"].xbw-status-name,[data-field="name"].custom-xbw-status-name,[data-field="name"] .xbw-status-name,[data-field="name"] .custom-xbw-status-name{font-size:24px;line-height:1.15;color:#f5e8ff;overflow-wrap:anywhere}
    .xbw-status-role,.custom-xbw-status-role{padding:3px 7px;border:1px solid #4a4d5c;border-radius:999px;background:#1b1e28;color:#cbd0da;font-size:10px;font-weight:700}
    .xbw-status-subtitle,.custom-xbw-status-subtitle{margin-top:4px;color:var(--xbw-muted);font-size:11px;overflow-wrap:anywhere}
    .xbw-status-affection,.custom-xbw-status-affection{display:grid;justify-items:end;gap:1px;color:#ff9aac}
    .xbw-status-affection span,.custom-xbw-status-affection span{font-size:12px;line-height:1;color:#d5aeb8;font-weight:700}
    .xbw-status-affection strong,.custom-xbw-status-affection strong{font-size:18px}
    .xbw-status-affection-stage,.custom-xbw-status-affection-stage{font-size:12px!important;line-height:1.15!important;color:#ffd0d8!important}
    .xbw-status-quote,.custom-xbw-status-quote{margin:0;padding:10px;border:1px solid #3b3e4d;border-radius:7px;background:#0f1117;color:#e9edf3;font-style:normal;overflow-wrap:anywhere}
    .xbw-status-thought-section .xbw-status-quote,.custom-xbw-status-thought-section .custom-xbw-status-quote{border-color:#574454;background:#17131c;color:#f1dff7}
    .xbw-status-badges,.custom-xbw-status-badges{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
    .xbw-status-badge,.custom-xbw-status-badge{display:flex;align-items:center;justify-content:center;gap:7px;min-height:34px;border:1px solid #3b3e4d;border-radius:7px;background:#171923;color:#8d929e;font-weight:700}
    .xbw-status-badge::before,.custom-xbw-status-badge::before{content:'';width:8px;height:8px;border-radius:50%;background:#5b606d}
    .xbw-status-badge.is-on,.custom-xbw-status-badge.is-on{border-color:#4b9e77;background:#12251e;color:#baf7d8}
    .xbw-status-badge.is-on::before,.custom-xbw-status-badge.is-on::before{background:var(--xbw-good);box-shadow:0 0 0 3px rgba(61,220,151,.12)}
    .xbw-status-badge.is-hot,.custom-xbw-status-badge.is-hot{border-color:#9f4155;background:#2a161d;color:#ffd0d8}
    .xbw-status-badge.is-hot::before,.custom-xbw-status-badge.is-hot::before{background:var(--xbw-hot);box-shadow:0 0 0 3px rgba(251,113,133,.12)}
    .xbw-status-body-grid,.custom-xbw-status-body-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
    .xbw-status-metric,.custom-xbw-status-metric{min-width:0;padding:9px 10px;border:1px solid #353846;border-radius:7px;background:#171923}
    .xbw-status-metric span,.custom-xbw-status-metric span{display:block;color:var(--xbw-muted);font-size:10px}
    .xbw-status-metric strong,.custom-xbw-status-metric strong{display:block;margin-top:2px;color:#f1f3f7;font-size:12px;overflow-wrap:anywhere}
    .xbw-status-section,.custom-xbw-status-section{border:1px solid #343746;border-radius:7px;background:#14161e;overflow:hidden}
    .xbw-status-section h4,.custom-xbw-status-section h4{margin:0;padding:8px 10px;border-bottom:1px solid #343746;color:#e9c6ff;font-size:13px}
    .xbw-status-detail-grid,.custom-xbw-status-detail-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0}
    .xbw-status-detail,.custom-xbw-status-detail{display:grid;grid-template-columns:74px minmax(0,1fr);gap:8px;padding:8px 10px;border-bottom:1px solid #282b36;min-width:0}
    .xbw-status-detail:nth-child(odd),.custom-xbw-status-detail:nth-child(odd){border-right:1px solid #282b36}
    .xbw-status-combat-detail,.custom-xbw-status-combat-detail{grid-column:1/-1;border-right:0}
    .xbw-status-detail span,.custom-xbw-status-detail span{color:var(--xbw-muted);font-size:11px}
    .xbw-status-detail strong,.custom-xbw-status-detail strong{font-size:12px;font-weight:600;overflow-wrap:anywhere}
    .xbw-status-list,.custom-xbw-status-list{display:grid;grid-template-columns:minmax(0,1fr);min-width:0;max-width:100%;box-sizing:border-box;gap:7px;padding:9px 10px}
    .xbw-status-list-row,.custom-xbw-status-list-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:start;padding:7px 8px;border:1px solid #2d303b;border-radius:6px;background:#101219}
    .xbw-status-list-row strong,.custom-xbw-status-list-row strong{font-size:12px;overflow-wrap:anywhere}
    .xbw-status-list-row small,.custom-xbw-status-list-row small{color:var(--xbw-muted);font-size:10px}
    .xbw-status-log-summary,.custom-xbw-status-log-summary{padding:8px 10px;border-bottom:1px solid #282b36;color:#e9c6ff;font-size:11px}
    .xbw-status-log,.custom-xbw-status-log{display:grid;gap:7px;max-height:420px;overflow-y:auto;padding:9px 10px}
    .xbw-status-log-item,.custom-xbw-status-log-item{padding:8px;border-left:2px solid #c084fc;background:#101219}
    .xbw-status-log-item strong,.custom-xbw-status-log-item strong{display:block;color:#e9c6ff;font-size:11px}
    .xbw-status-log-item p,.custom-xbw-status-log-item p{margin:3px 0 0;color:#d6dae2;font-size:12px;overflow-wrap:anywhere}
    .xbw-status-empty,.custom-xbw-status-empty{color:#7f8592;font-size:11px}
    .xbw-status-kv,.custom-xbw-status-kv{display:grid;grid-template-columns:112px minmax(0,1fr);gap:8px;padding:8px 10px;border-bottom:1px solid #282b36}
    .xbw-status-kv:last-child,.custom-xbw-status-kv:last-child{border-bottom:0}
    .xbw-status-kv span,.custom-xbw-status-kv span{color:var(--xbw-muted);font-size:11px}
    .xbw-status-kv strong,.custom-xbw-status-kv strong{font-size:12px;font-weight:600;overflow-wrap:anywhere}
    .xbw-status-plot-value,.custom-xbw-status-plot-value{display:grid;gap:4px;min-width:0}
    .xbw-status-plot-value small,.custom-xbw-status-plot-value small{color:#c9c0d2;font-size:11px;line-height:1.55;overflow-wrap:anywhere}
    .xbw-status-plot-value small:empty,.custom-xbw-status-plot-value small:empty{display:none}
    .xbw-status-footer,.custom-xbw-status-footer{display:grid;grid-template-columns:repeat(var(--xbw-status-tab-count,4),minmax(0,1fr));border-top:1px solid var(--xbw-line);background:#0c0e14}
    .xbw-status-tab,.custom-xbw-status-tab{appearance:none;display:grid;place-items:center;gap:2px;min-height:57px;border:0;border-top:2px solid transparent;border-right:1px solid #252833;background:transparent;color:#9298a6;font:700 11px/1.1 inherit;cursor:pointer}
    .xbw-status-tab:last-child,.custom-xbw-status-tab:last-child{border-right:0}
    .xbw-status-tab:hover,.custom-xbw-status-tab:hover{background:#171923;color:#e6e9ef}
    .xbw-status-tab.is-active,.custom-xbw-status-tab.is-active{border-top-color:#d8b4fe;background:linear-gradient(180deg,#2b1e36,#171923);color:#f5e8ff}
    .xbw-status-tab-icon,.custom-xbw-status-tab-icon{font-size:15px;line-height:1}
    .xbw-status-root[data-xbw-layout="v3"],.custom-xbw-status-root[data-xbw-layout="v3"]{--xbw-line:#4a4558;--xbw-surface:#0e0d14;--xbw-surface2:#15131d;--xbw-surface3:#1d1a27;--xbw-text:#f5f1f8;--xbw-muted:#ada5b7;--xbw-accent:#f0c8ff;--xbw-accent2:#cf8cff;--xbw-status-expanded-h:min(86vh,860px);--xbw-status-expanded-h:min(86dvh,860px);--xbw-status-collapsed-h:110px;display:flex;flex-direction:column;height:var(--xbw-status-expanded-h);margin-top:0;max-width:1240px;border-color:#595065;background:#0e0d14;box-shadow:0 18px 54px rgba(0,0,0,.46);transition:height .24s ease,margin-top .24s ease;will-change:height,margin-top}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-topbar,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-topbar{min-height:46px;padding:8px 13px;background:#0b0a10}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-location,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-location{color:#f4eaff;font-size:14px;font-weight:800}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-time,.xbw-status-root[data-xbw-layout="v3"] .xbw-status-mode,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-time,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-mode{border-color:#555064;border-radius:5px;background:#17151e;color:#eee9f3}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-mode,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-mode{border-color:#7c568d;background:#2a1b34;color:#f0d8ff}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-player-rail,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-player-rail,.xbw-status-root[data-xbw-layout="v3"] .xbw-status-relation-rail,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-relation-rail{min-height:46px;padding:7px 12px;background:#111017}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-player-rail,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-player-rail{background:#15121c}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-chip,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-chip{min-height:31px;padding:4px 9px;border-color:#4a4656;border-radius:5px;background:#17151e}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-chip.is-active,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-chip.is-active{border-color:#f0c8ff;background:#2d2037;box-shadow:inset 0 -2px 0 #f0c8ff}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-pane,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-pane{gap:10px;padding:12px;background:#111017}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-current,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-current{position:relative;min-height:118px;grid-template-columns:78px minmax(0,1fr) auto;gap:14px;padding:14px;border:1px solid #393443;border-radius:6px;background:linear-gradient(135deg,#211926 0%,#15131c 46%,#100f15 100%);overflow:hidden}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-current::after,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-current::after{content:'';position:absolute;top:0;right:0;width:36%;height:100%;background:linear-gradient(90deg,transparent,rgba(207,140,255,.055));pointer-events:none}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-monogram,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-monogram{width:78px;height:88px;border-color:#745787;border-radius:6px;background:linear-gradient(150deg,#392343,#16131c);color:#fff2ff;font-size:27px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.035)}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-name-row,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-name-row{gap:9px}
    .xbw-status-root[data-xbw-layout="v3"] [data-field="name"].xbw-status-name,.custom-xbw-status-root[data-xbw-layout="v3"] [data-field="name"].custom-xbw-status-name,.xbw-status-root[data-xbw-layout="v3"] [data-field="name"] .xbw-status-name,.custom-xbw-status-root[data-xbw-layout="v3"] [data-field="name"] .custom-xbw-status-name{font-size:30px;color:#fff4ff;text-shadow:0 0 18px rgba(207,140,255,.18)!important}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-role,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-role{border-color:#5b5565;background:#1b1920;color:#d8d1de}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-subtitle,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-subtitle{margin-top:7px;color:#bcb4c5;font-size:12px}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-affection,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-affection{align-self:center;padding:8px 10px;border:1px solid #574454;border-radius:6px;background:rgba(24,17,26,.72)}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-quote,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-quote{padding:9px 0 9px 14px;border:0;border-left:4px solid #e7a9bd;border-radius:0;background:transparent;color:#f1edf4;font-size:14px;line-height:1.7}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-badges,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-badges{gap:0}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-badge,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-badge{min-height:35px;border-radius:5px;background:#17151e}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-badge:first-child,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-badge:first-child{margin-right:-1px;border-radius:5px 0 0 5px}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-badge:last-child,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-badge:last-child{margin-left:-1px;border-radius:0 5px 5px 0}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-body-grid,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-body-grid{gap:0}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-metric,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-metric{padding:11px 12px;border-radius:0;background:#15131c}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-metric+ .xbw-status-metric,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-metric+ .custom-xbw-status-metric{margin-left:-1px}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-metric:first-child,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-metric:first-child{border-radius:5px 0 0 5px}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-metric:last-child,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-metric:last-child{border-radius:0 5px 5px 0}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-section,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-section{border-color:#3b3744;border-radius:5px;background:#15131c}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-section h4,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-section h4{padding:8px 11px;border-color:#3b3744;color:#efc7ff;font-size:14px}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-detail,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-detail{grid-template-columns:82px minmax(0,1fr);padding:9px 11px;border-color:#2d2935}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-list-row,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-list-row{border-color:#37323f;border-radius:4px;background:#100f15}
    .xbw-status-root[data-xbw-layout="v3"]>.xbw-status-topbar,.custom-xbw-status-root[data-xbw-layout="v3"]>.custom-xbw-status-topbar,.xbw-status-root[data-xbw-layout="v3"]>.xbw-status-footer,.custom-xbw-status-root[data-xbw-layout="v3"]>.custom-xbw-status-footer{position:relative;z-index:4;flex:0 0 auto}
    .xbw-status-root[data-xbw-layout="v3"]>.xbw-status-footer,.custom-xbw-status-root[data-xbw-layout="v3"]>.custom-xbw-status-footer{overflow:hidden;background:#0b0a10;box-shadow:0 -8px 22px rgba(0,0,0,.22)}
    .xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"]),.custom-xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"]){height:var(--xbw-status-expanded-h);margin-top:0;max-height:min(86vh,860px);max-height:min(86dvh,860px);overflow:hidden}
    .xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"])>.xbw-status-scroll,.custom-xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"])>.custom-xbw-status-scroll{flex:1 1 auto;min-height:0;max-height:none;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;overscroll-behavior-x:none;touch-action:pan-y;scrollbar-gutter:stable;scrollbar-width:thin;scrollbar-color:#cf8cff #17131f;-webkit-overflow-scrolling:touch;transition:max-height .24s ease,opacity .18s ease,visibility .18s ease}
    .xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"])>.xbw-status-scroll::-webkit-scrollbar,.custom-xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"])>.custom-xbw-status-scroll::-webkit-scrollbar{width:10px}
    .xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"])>.xbw-status-scroll::-webkit-scrollbar-track,.custom-xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"])>.custom-xbw-status-scroll::-webkit-scrollbar-track{background:#17131f}
    .xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"])>.xbw-status-scroll::-webkit-scrollbar-thumb,.custom-xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"])>.custom-xbw-status-scroll::-webkit-scrollbar-thumb{border:2px solid #17131f;border-radius:999px;background:#cf8cff}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-tab,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-tab{min-height:62px;border-color:#25222c;color:#a59dad}
    .xbw-status-root[data-xbw-layout="v3"] .xbw-status-tab.is-active,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-tab.is-active{border-top-color:#f1a8c2;background:linear-gradient(180deg,#2b1d32,#15131c);color:#fff1f7}
    .xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-topbar,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-topbar{background:rgba(11,10,16,.62)}
    .xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-player-rail,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-player-rail,.xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-relation-rail,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-relation-rail{background:rgba(17,16,23,.56)}
    .xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-chip,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-chip{background:rgba(23,21,30,.54)}
    .xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-pane,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-pane{background:rgba(7,7,11,.16)}
    .xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-current,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-current{background:linear-gradient(135deg,rgba(33,25,38,.52) 0%,rgba(21,19,28,.34) 46%,rgba(16,15,21,.28) 100%)}
    .xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-metric,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-metric{background:rgba(21,19,28,.34)}
    .xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-section,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-section{background:rgba(21,19,28,.38)}
    .xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-list-row,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-list-row{background:rgba(16,15,21,.34)}
    .xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-badge,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-badge{background:rgba(23,21,30,.42)}
    .xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-footer,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-footer{background:rgba(11,10,16,.6)}
    @media(max-width:720px){.xbw-status-root,.custom-xbw-status-root{margin:8px 0;border-radius:0}.xbw-status-topbar,.custom-xbw-status-topbar{align-items:flex-start;flex-direction:column;gap:8px;padding:8px 10px}.xbw-status-world-meta,.custom-xbw-status-world-meta{width:100%}.xbw-status-time,.custom-xbw-status-time{flex:1;overflow:hidden;text-overflow:ellipsis}.xbw-status-body-grid,.custom-xbw-status-body-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.xbw-status-detail-grid,.custom-xbw-status-detail-grid{grid-template-columns:1fr}.xbw-status-detail:nth-child(odd),.custom-xbw-status-detail:nth-child(odd){border-right:0}.xbw-status-current,.custom-xbw-status-current{grid-template-columns:54px minmax(0,1fr);}.xbw-status-monogram,.custom-xbw-status-monogram{width:54px;height:66px;font-size:19px}.xbw-status-affection,.custom-xbw-status-affection{grid-column:2;justify-items:start}.xbw-status-kv,.custom-xbw-status-kv{grid-template-columns:88px minmax(0,1fr)}}
    @media(max-width:720px){.xbw-status-root[data-xbw-layout="v3"] .xbw-status-current,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-current{grid-template-columns:58px minmax(0,1fr);min-height:86px;padding:10px 11px;gap:10px}.xbw-status-root[data-xbw-layout="v3"] .xbw-status-monogram,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-monogram{width:58px;height:68px;font-size:21px}.xbw-status-root[data-xbw-layout="v3"] [data-field="name"].xbw-status-name,.custom-xbw-status-root[data-xbw-layout="v3"] [data-field="name"].custom-xbw-status-name{font-size:21px}.xbw-status-root[data-xbw-layout="v3"] .xbw-status-affection,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-affection{grid-column:2;justify-items:start;padding:4px 8px}.xbw-status-root[data-xbw-layout="v3"] .xbw-status-body-grid,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-body-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.xbw-status-root[data-xbw-layout="v3"] .xbw-status-metric,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-metric{border-radius:4px}.xbw-status-root[data-xbw-layout="v3"] .xbw-status-metric+ .xbw-status-metric,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-metric+ .custom-xbw-status-metric{margin-left:0}}
@media(max-width:720px){.xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"]),.custom-xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"]){max-height:min(68vh,560px);max-height:min(68dvh,560px)}.xbw-status-root[data-xbw-layout="v3"][data-xbw-custom-height="true"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"]),.custom-xbw-status-root[data-xbw-layout="v3"][data-xbw-custom-height="true"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"]){height:min(var(--xbw-portrait-height,560px),68dvh);max-height:min(68dvh,560px)}.xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"])>.xbw-status-scroll,.custom-xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"])>.custom-xbw-status-scroll{max-height:none}.xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"])>.xbw-status-scroll::-webkit-scrollbar,.custom-xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"])>.custom-xbw-status-scroll::-webkit-scrollbar{width:6px}}
@media(max-width:720px){.xbw-status-root[data-xbw-layout="v3"],.custom-xbw-status-root[data-xbw-layout="v3"]{--xbw-status-expanded-h:min(68vh,560px);--xbw-status-expanded-h:min(68dvh,560px)}.xbw-status-root[data-xbw-layout="v3"][data-xbw-collapsed="true"]>.xbw-status-topbar,.custom-xbw-status-root[data-xbw-layout="v3"][data-xbw-collapsed="true"]>.custom-xbw-status-topbar{flex-direction:row;align-items:center;gap:8px;padding:8px 10px}.xbw-status-root[data-xbw-layout="v3"][data-xbw-collapsed="true"]>.xbw-status-topbar .xbw-status-world-meta,.custom-xbw-status-root[data-xbw-layout="v3"][data-xbw-collapsed="true"]>.custom-xbw-status-topbar .custom-xbw-status-world-meta{width:auto;min-width:0;flex:1 1 auto}.xbw-status-root[data-xbw-layout="v3"][data-xbw-collapsed="true"]>.xbw-status-topbar .xbw-status-quick-actions,.custom-xbw-status-root[data-xbw-layout="v3"][data-xbw-collapsed="true"]>.custom-xbw-status-topbar .custom-xbw-status-quick-actions{flex:0 0 auto;flex-wrap:nowrap}}
@media(prefers-reduced-motion:reduce){.xbw-status-root[data-xbw-layout="v3"],.custom-xbw-status-root[data-xbw-layout="v3"],.xbw-status-root[data-xbw-layout="v3"]>.xbw-status-scroll,.custom-xbw-status-root[data-xbw-layout="v3"]>.custom-xbw-status-scroll{transition:none!important}}
.xbw-status-shell{--xbw-status-expanded-h:min(86vh,860px);--xbw-status-expanded-h:min(86dvh,860px);--xbw-status-collapsed-h:110px;position:relative;width:100%;max-width:1240px;height:var(--xbw-status-collapsed-h);margin:10px auto;overflow:visible;transition:height .24s ease}
.xbw-status-shell[data-xbw-collapsed="false"]{height:var(--xbw-status-expanded-h)}
.xbw-status-shell>.xbw-status-root[data-xbw-layout="v3"],.xbw-status-shell>.custom-xbw-status-root[data-xbw-layout="v3"]{position:absolute;left:0;right:0;top:0;bottom:auto;width:100%;max-width:1240px;height:var(--xbw-status-expanded-h);margin:0;overflow:hidden;transition:height .24s ease;will-change:height}
.xbw-status-shell>.xbw-status-root[data-xbw-layout="v3"][data-xbw-collapsed="true"],.xbw-status-shell>.custom-xbw-status-root[data-xbw-layout="v3"][data-xbw-collapsed="true"]{height:var(--xbw-status-collapsed-h,110px);min-height:0;margin:0}
.xbw-status-shell>.xbw-status-root[data-xbw-layout="v3"]>.xbw-status-portrait-stage,.xbw-status-shell>.xbw-status-root[data-xbw-layout="v3"]>.custom-xbw-status-portrait-stage,.xbw-status-shell>.custom-xbw-status-root[data-xbw-layout="v3"]>.xbw-status-portrait-stage,.xbw-status-shell>.custom-xbw-status-root[data-xbw-layout="v3"]>.custom-xbw-status-portrait-stage{top:var(--xbw-status-topbar-height,46px);right:0;bottom:0;left:0;height:auto}
.xbw-status-shell>.xbw-status-root[data-xbw-layout="v3"][data-ui-visible="false"]>.xbw-status-portrait-stage,.xbw-status-shell>.xbw-status-root[data-xbw-layout="v3"][data-ui-visible="false"]>.custom-xbw-status-portrait-stage,.xbw-status-shell>.custom-xbw-status-root[data-xbw-layout="v3"][data-ui-visible="false"]>.xbw-status-portrait-stage,.xbw-status-shell>.custom-xbw-status-root[data-xbw-layout="v3"][data-ui-visible="false"]>.custom-xbw-status-portrait-stage{top:0}
@media(max-width:720px){.xbw-status-shell{--xbw-status-expanded-h:min(68vh,560px);--xbw-status-expanded-h:min(68dvh,560px);margin:8px 0}.xbw-status-shell[data-xbw-custom-height="true"]{--xbw-status-expanded-h:min(var(--xbw-portrait-height,560px),68dvh)}}
@media(max-width:720px){.xbw-console-modal{width:96vw;max-height:92vh}.xbw-stat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.xbw-stat-wide{grid-column:span 2}.xbw-console-controls{grid-template-columns:1fr}.xbw-worldbook-filters{grid-template-columns:1fr}.xbw-worldbook-row{grid-template-columns:30px minmax(0,1fr)}.xbw-worldbook-current{grid-column:2;justify-self:start}.xbw-pair-actions{grid-column:2;justify-self:start;flex-wrap:wrap;max-width:100%}.xbw-pair-actions .xbw-console-button{min-height:38px}.xbw-console-button{min-height:42px}}
.xbw-status-bg-stage,.custom-xbw-status-bg-stage{position:absolute;inset:0;z-index:0;display:none;overflow:hidden;pointer-events:none;background:#09090f}
.xbw-status-root.has-custom-bg>.xbw-status-bg-stage,.xbw-status-root.has-custom-bg>.custom-xbw-status-bg-stage,.custom-xbw-status-root.has-custom-bg>.xbw-status-bg-stage,.custom-xbw-status-root.has-custom-bg>.custom-xbw-status-bg-stage,.custom-xbw-status-root.custom-has-custom-bg>.xbw-status-bg-stage,.custom-xbw-status-root.custom-has-custom-bg>.custom-xbw-status-bg-stage{display:block}
.xbw-status-bg-image,.custom-xbw-status-bg-image{display:block;width:100%;height:100%;object-fit:var(--xbw-status-bg-fit,cover);object-position:center;opacity:1}
.xbw-status-bg-scrim,.custom-xbw-status-bg-scrim{position:absolute;inset:0;background:rgba(7,7,11,var(--xbw-status-bg-scrim,.48));transition:opacity .2s ease}
.xbw-status-root.has-custom-bg.has-portrait>.xbw-status-portrait-stage,.custom-xbw-status-root.has-custom-bg.has-portrait>.custom-xbw-status-portrait-stage,.custom-xbw-status-root.custom-has-custom-bg.custom-has-portrait>.custom-xbw-status-portrait-stage{background:transparent}
.xbw-status-root.has-custom-bg.has-portrait .xbw-status-portrait-scrim,.custom-xbw-status-root.has-custom-bg.has-portrait .custom-xbw-status-portrait-scrim,.custom-xbw-status-root.custom-has-custom-bg.custom-has-portrait .custom-xbw-status-portrait-scrim{opacity:.32}
.xbw-status-root.has-custom-bg[data-ui-visible="false"]>.xbw-status-ui-restore,.custom-xbw-status-root.has-custom-bg[data-ui-visible="false"]>.custom-xbw-status-ui-restore,.custom-xbw-status-root.custom-has-custom-bg[data-ui-visible="false"]>.custom-xbw-status-ui-restore{display:inline-flex}
.xbw-status-root.has-custom-bg[data-ui-visible="false"] .xbw-status-bg-scrim,.custom-xbw-status-root.has-custom-bg[data-ui-visible="false"] .custom-xbw-status-bg-scrim,.custom-xbw-status-root.custom-has-custom-bg[data-ui-visible="false"] .custom-xbw-status-bg-scrim{opacity:0}
.xbw-status-root.has-custom-bg[data-ui-visible="false"],.custom-xbw-status-root.has-custom-bg[data-ui-visible="false"],.custom-xbw-status-root.custom-has-custom-bg[data-ui-visible="false"]{min-height:min(84vh,860px);background:#08070b}
.xbw-status-root[data-xbw-collapsed="true"]>.xbw-status-bg-stage,.custom-xbw-status-root[data-xbw-collapsed="true"]>.custom-xbw-status-bg-stage,.xbw-status-root[data-xbw-collapsed="true"] .xbw-status-bg-stage,.custom-xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-bg-stage{display:none!important}
.xbw-status-shell>.xbw-status-root[data-xbw-layout="v3"]>.xbw-status-bg-stage,.xbw-status-shell>.custom-xbw-status-root[data-xbw-layout="v3"]>.custom-xbw-status-bg-stage{top:var(--xbw-status-topbar-height,46px);right:0;bottom:0;left:0;height:auto}
.xbw-status-shell>.xbw-status-root[data-xbw-layout="v3"][data-ui-visible="false"]>.xbw-status-bg-stage,.xbw-status-shell>.custom-xbw-status-root[data-xbw-layout="v3"][data-ui-visible="false"]>.custom-xbw-status-bg-stage{top:0}
.xbw-status-root.has-custom-bg .xbw-status-topbar,.custom-xbw-status-root.has-custom-bg .custom-xbw-status-topbar,.custom-xbw-status-root.custom-has-custom-bg .custom-xbw-status-topbar{background:rgba(11,10,16,.62);backdrop-filter:blur(8px)}
.xbw-status-root.has-custom-bg .xbw-status-player-rail,.custom-xbw-status-root.has-custom-bg .custom-xbw-status-player-rail,.xbw-status-root.has-custom-bg .xbw-status-relation-rail,.custom-xbw-status-root.has-custom-bg .custom-xbw-status-relation-rail,.custom-xbw-status-root.custom-has-custom-bg .custom-xbw-status-relation-rail{background:rgba(17,16,23,.56);backdrop-filter:blur(8px)}
.xbw-status-root.has-custom-bg .xbw-status-chip,.custom-xbw-status-root.has-custom-bg .custom-xbw-status-chip,.custom-xbw-status-root.custom-has-custom-bg .custom-xbw-status-chip{background:rgba(23,21,30,.54)}
.xbw-status-root.has-custom-bg .xbw-status-pane,.custom-xbw-status-root.has-custom-bg .custom-xbw-status-pane,.custom-xbw-status-root.custom-has-custom-bg .custom-xbw-status-pane{background:rgba(7,7,11,.16)}
.xbw-status-root.has-custom-bg .xbw-status-current,.custom-xbw-status-root.has-custom-bg .custom-xbw-status-current,.custom-xbw-status-root.custom-has-custom-bg .custom-xbw-status-current{background:linear-gradient(135deg,rgba(33,25,38,.52) 0%,rgba(21,19,28,.34) 46%,rgba(16,15,21,.28) 100%);backdrop-filter:blur(8px)}
.xbw-status-root.has-custom-bg .xbw-status-metric,.custom-xbw-status-root.has-custom-bg .custom-xbw-status-metric,.custom-xbw-status-root.custom-has-custom-bg .custom-xbw-status-metric{background:rgba(21,19,28,.38);backdrop-filter:blur(6px)}
.xbw-status-root.has-custom-bg .xbw-status-section,.custom-xbw-status-root.has-custom-bg .custom-xbw-status-section,.custom-xbw-status-root.custom-has-custom-bg .custom-xbw-status-section{background:rgba(21,19,28,.42);backdrop-filter:blur(6px)}
.xbw-status-root.has-custom-bg .xbw-status-list-row,.custom-xbw-status-root.has-custom-bg .custom-xbw-status-list-row,.custom-xbw-status-root.custom-has-custom-bg .custom-xbw-status-list-row{background:rgba(16,15,21,.38)}
.xbw-status-root.has-custom-bg .xbw-status-badge,.custom-xbw-status-root.has-custom-bg .custom-xbw-status-badge,.custom-xbw-status-root.custom-has-custom-bg .custom-xbw-status-badge{background:rgba(23,21,30,.46)}
.xbw-status-root.has-custom-bg .xbw-status-footer,.custom-xbw-status-root.has-custom-bg .custom-xbw-status-footer,.custom-xbw-status-root.custom-has-custom-bg .custom-xbw-status-footer{background:rgba(11,10,16,.62);backdrop-filter:blur(8px)}
.xbw-status-visual-entry,.custom-xbw-status-visual-entry{border-color:#74548d;background:#23192d;color:#f4e5ff}
.xbw-status-visual-entry:hover,.custom-xbw-status-visual-entry:hover{border-color:#d8b4fe;background:#352245;color:#fff}
#xbw-console-overlay .xbw-vis-banner{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;padding:8px 12px;border:1px solid rgba(139,130,170,.2);border-radius:10px;background:rgba(12,14,22,.82)}
#xbw-console-overlay .xbw-vis-pill-group{display:flex;flex-wrap:wrap;gap:7px;align-items:center;min-width:0;max-width:100%}
#xbw-console-overlay .xbw-vis-pill{display:inline-flex;align-items:center;gap:6px;max-width:100%;padding:4px 10px;border-radius:12px;font-size:11.5px;font-weight:700;line-height:1.35;border:1px solid rgba(139,130,170,.26);background:#151828;color:#d2d6e8;white-space:normal;overflow-wrap:anywhere}
#xbw-console-overlay .xbw-vis-pill::before{content:'';width:6px;height:6px;border-radius:50%;background:#94a3b8;flex:0 0 auto}
#xbw-console-overlay .xbw-vis-pill.is-sync{border-color:rgba(61,220,151,.36);background:rgba(14,44,35,.82);color:#9ef5cf}#xbw-console-overlay .xbw-vis-pill.is-sync::before{background:#3ddc97;box-shadow:0 0 0 3px rgba(61,220,151,.16)}
#xbw-console-overlay .xbw-vis-pill.is-local{border-color:rgba(251,191,36,.36);background:rgba(46,32,14,.82);color:#fde08d}#xbw-console-overlay .xbw-vis-pill.is-local::before{background:#fbbf24;box-shadow:0 0 0 3px rgba(251,191,36,.16)}
#xbw-console-overlay .xbw-vis-pill.is-warn{border-color:rgba(251,113,133,.4);background:rgba(50,17,29,.84);color:#fda4af}#xbw-console-overlay .xbw-vis-pill.is-warn::before{background:#fb7185}
#xbw-console-overlay .xbw-vis-hero{display:grid;grid-template-columns:auto minmax(0,1fr);gap:14px;align-items:center;padding:13px 14px;border:1px solid rgba(192,132,252,.26);border-radius:12px;background:linear-gradient(135deg,rgba(35,26,52,.72) 0%,rgba(19,21,34,.88) 100%)}
#xbw-console-overlay .xbw-vis-hero-thumbs{display:flex;gap:8px;align-items:center}
#xbw-console-overlay .xbw-vis-hero-avatar,#xbw-console-overlay .xbw-vis-hero-portrait{position:relative;border-radius:9px;overflow:hidden;border:1px solid rgba(192,132,252,.34);background:#0c0e17;display:grid;place-items:center;color:#d8ccf2;font-weight:800}
#xbw-console-overlay .xbw-vis-hero-avatar{width:54px;height:66px;font-size:19px}
#xbw-console-overlay .xbw-vis-hero-portrait{width:46px;height:66px;font-size:10px;color:#8e96b0}
#xbw-console-overlay .xbw-vis-hero-avatar img{width:100%;height:100%;object-fit:cover;object-position:center top;display:block}
#xbw-console-overlay .xbw-vis-hero-portrait img{width:100%;height:100%;object-fit:contain;object-position:center top;display:block}
#xbw-console-overlay .xbw-vis-hero-controls{display:grid;gap:8px;min-width:0}
#xbw-console-overlay .xbw-vis-hero-title{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
#xbw-console-overlay .xbw-vis-hero-title strong{font-size:15px;color:#fbf8ff}
#xbw-console-overlay .xbw-vis-hero-id{font-size:11px;padding:2px 8px;border-radius:999px;border:1px solid rgba(192,132,252,.3);background:rgba(192,132,252,.12);color:#e9d5ff;font-family:ui-monospace,Consolas,monospace}
#xbw-console-overlay .xbw-vis-hero-filters{display:grid;grid-template-columns:minmax(0,1fr) minmax(170px,1.25fr) auto;gap:8px;align-items:center}
#xbw-console-overlay .xbw-vis-form-strip{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:11.5px;color:#b8add8}
#xbw-console-overlay .xbw-vis-form-btn{appearance:none;margin:0;padding:4px 10px;border:1px solid rgba(148,136,184,.3);border-radius:999px;background:rgba(16,18,28,.72);color:#cbd5e1;font:700 11.5px/1.2 inherit;cursor:pointer;white-space:nowrap}
#xbw-console-overlay .xbw-vis-form-btn.is-active{border-color:#c084fc;background:rgba(68,40,104,.75);color:#fff}
#xbw-console-overlay .xbw-vis-link-btn{appearance:none;margin:0;padding:6px 10px;border:1px dashed rgba(148,136,184,.36);border-radius:8px;background:rgba(16,18,28,.65);color:#c7b8e6;font:700 12px/1.2 inherit;cursor:pointer;white-space:nowrap;transition:border-color .15s ease,color .15s ease,background .15s ease}
#xbw-console-overlay .xbw-vis-link-btn:hover{border-color:#c084fc;color:#fff;background:rgba(48,32,74,.55)}
#xbw-console-overlay .xbw-vis-columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start}
#xbw-console-overlay .xbw-vis-section{display:grid;gap:11px;padding:14px;border:1px solid rgba(139,130,170,.22);border-radius:12px;background:rgba(19,21,33,.86);min-width:0}
#xbw-console-overlay .xbw-vis-section-head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
#xbw-console-overlay .xbw-vis-section-head h4{margin:0;font-size:14.5px;font-weight:700;color:#f7f4ff;display:inline-flex;align-items:center;gap:7px}
#xbw-console-overlay .xbw-vis-section-head h4::before{content:'';width:3px;height:14px;border-radius:99px;background:linear-gradient(180deg,#3ddc97,#c084fc)}
#xbw-console-overlay .xbw-vis-count{font-size:11px;padding:2px 8px;border-radius:999px;background:rgba(11,13,21,.9);border:1px solid rgba(139,130,170,.22);color:#a7afc8}
#xbw-console-overlay .xbw-vis-input-row{display:flex;gap:7px;align-items:center;flex-wrap:nowrap}
#xbw-console-overlay .xbw-vis-input-row>input{flex:1 1 auto}
#xbw-console-overlay .xbw-vis-input-row>.xbw-console-button{flex:0 0 auto}
#xbw-console-overlay .xbw-vis-upload-btn{appearance:none;width:100%;min-height:36px;margin:0;padding:8px 12px;display:inline-flex;align-items:center;justify-content:center;gap:7px;border:1px dashed rgba(192,132,252,.4);border-radius:8px;background:rgba(28,22,42,.48);color:#e2d5fb;font:700 12px/1.2 inherit;cursor:pointer;transition:border-color .16s ease,background .16s ease,color .16s ease}
#xbw-console-overlay .xbw-vis-upload-btn:hover{border-color:#d8b4fe;background:rgba(50,34,76,.62);color:#fff}
#xbw-console-overlay .xbw-vis-upload-btn:disabled{opacity:.5;cursor:not-allowed}
#xbw-console-overlay .xbw-vis-switch{display:inline-flex;align-items:center;gap:9px;margin:0;padding:6px 10px;border-radius:8px;background:rgba(11,13,21,.68);border:1px solid rgba(139,130,170,.16);font-size:12px;color:#c9cde0;cursor:pointer;user-select:none;width:fit-content}
#xbw-console-overlay .xbw-vis-switch input{appearance:none;-webkit-appearance:none;position:relative;width:32px;height:18px;flex:0 0 auto;margin:0;padding:0;min-height:0;border-radius:999px;border:1px solid rgba(148,136,184,.4);background:#232638!important;cursor:pointer;transition:background .16s ease,border-color .16s ease}
#xbw-console-overlay .xbw-vis-switch input::after{content:'';position:absolute;top:2px;left:2px;width:12px;height:12px;border-radius:50%;background:#cfd5e8;transition:transform .16s ease,background .16s ease}
#xbw-console-overlay .xbw-vis-switch input:checked{background:linear-gradient(135deg,#10b981,#7c3aed)!important;border-color:#c084fc!important}
#xbw-console-overlay .xbw-vis-switch input:checked::after{transform:translateX(14px);background:#fff}
#xbw-console-overlay .xbw-vis-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(138px,1fr));gap:9px}
#xbw-console-overlay .xbw-vis-grid.is-wide{grid-template-columns:repeat(auto-fill,minmax(210px,1fr))}
#xbw-console-overlay .xbw-vis-card{display:grid;gap:7px;padding:7px;border:1px solid rgba(139,130,170,.22);border-radius:10px;background:#0c0e17;min-width:0;transition:border-color .15s ease,transform .15s ease}
#xbw-console-overlay .xbw-vis-card:hover{border-color:rgba(192,132,252,.45)}
#xbw-console-overlay .xbw-vis-card.is-primary{border-color:rgba(61,220,151,.62);box-shadow:0 0 0 1px rgba(61,220,151,.22),0 6px 20px rgba(0,0,0,.28)}
#xbw-console-overlay .xbw-vis-thumb-wrap{position:relative;width:100%;aspect-ratio:1/1;border-radius:7px;overflow:hidden;border:1px solid rgba(139,130,170,.16);background:#070910;display:grid;place-items:center}
#xbw-console-overlay .xbw-vis-thumb-wrap.is-portrait{aspect-ratio:3/4}
#xbw-console-overlay .xbw-vis-thumb-wrap.is-bg{aspect-ratio:16/9}
#xbw-console-overlay .xbw-vis-thumb{width:100%;height:100%;object-fit:cover;object-position:center top;display:block}
#xbw-console-overlay .xbw-vis-thumb-wrap.is-portrait .xbw-vis-thumb{object-fit:contain}
#xbw-console-overlay .xbw-vis-thumb-wrap.is-bg .xbw-vis-thumb{object-fit:cover;object-position:center}
#xbw-console-overlay .xbw-vis-corner{position:absolute;top:5px;left:5px;right:5px;display:flex;justify-content:space-between;gap:4px;pointer-events:none}
#xbw-console-overlay .xbw-vis-tag{padding:2px 6px;border-radius:5px;font-size:10px;font-weight:800;backdrop-filter:blur(6px);line-height:1.2}
#xbw-console-overlay .xbw-vis-tag.is-primary{background:rgba(16,185,129,.88);color:#042419}
#xbw-console-overlay .xbw-vis-tag.is-sync{background:rgba(15,23,42,.82);border:1px solid rgba(61,220,151,.5);color:#9ef5cf}
#xbw-console-overlay .xbw-vis-tag.is-local{background:rgba(28,18,8,.84);border:1px solid rgba(251,191,36,.5);color:#fde08d}
#xbw-console-overlay .xbw-vis-thumb-fallback{padding:8px;text-align:center;font-size:11px;color:#fda4af;line-height:1.4}
#xbw-console-overlay .xbw-vis-caption{font-size:11px;color:#939bb4;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
#xbw-console-overlay .xbw-vis-actions{display:flex;gap:5px}
#xbw-console-overlay .xbw-vis-actions .xbw-console-button{flex:1 1 auto;min-height:28px;padding:4px 6px;font-size:11px;border-radius:6px}
#xbw-console-overlay .xbw-vis-empty{padding:14px 12px;border-radius:9px;border:1px dashed rgba(139,130,170,.24);background:rgba(11,13,21,.55);color:#8f97b0;font-size:12px;text-align:center;line-height:1.5}
#xbw-console-overlay .xbw-vis-bg-preview{position:relative;width:100%;height:132px;border-radius:10px;overflow:hidden;border:1px solid rgba(192,132,252,.28);background:#090b12;display:flex;align-items:flex-end;padding:12px}
#xbw-console-overlay .xbw-vis-bg-preview img{position:absolute;inset:0;width:100%;height:100%;object-fit:var(--xbw-preview-fit,cover);object-position:center;display:block}
#xbw-console-overlay .xbw-vis-bg-preview-scrim{position:absolute;inset:0;background:rgba(7,7,11,var(--xbw-preview-scrim,.48));transition:background .12s ease}
#xbw-console-overlay .xbw-vis-bg-preview-hud{position:relative;z-index:2;display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;padding:8px 11px;border-radius:8px;border:1px solid rgba(255,255,255,.12);background:rgba(15,13,22,.48);backdrop-filter:blur(8px);font-size:12px;color:#f3ebff}
#xbw-console-overlay .xbw-vis-bg-preview-hud small{color:#c9bfd8;font-size:11px}
#xbw-console-overlay .xbw-vis-slider-row{display:grid;grid-template-columns:auto minmax(120px,1fr) auto;gap:10px;align-items:center;padding:10px 12px;border:1px solid rgba(139,130,170,.2);border-radius:10px;background:#0c0e17;font-size:12px;color:#d1d5e8}
#xbw-console-overlay .xbw-vis-slider-row input[type="range"]{width:100%;margin:0;accent-color:#c084fc;cursor:pointer}
#xbw-console-overlay .xbw-vis-fit-group{display:inline-flex;gap:3px;padding:3px;border-radius:8px;border:1px solid rgba(139,130,170,.24);background:#080a10}
#xbw-console-overlay .xbw-vis-fit-group .xbw-console-button{min-height:28px;padding:4px 9px;font-size:11px;border-color:transparent;background:transparent;color:#9da5bc}
#xbw-console-overlay .xbw-vis-fit-group .xbw-console-button.is-active{border-color:rgba(192,132,252,.5);background:rgba(147,51,234,.28);color:#fff}
#xbw-console-overlay .xbw-vis-feedback{padding:9px 12px;border-radius:9px;font-size:12.5px;border:1px solid rgba(139,130,170,.26);background:rgba(16,18,29,.9);color:#dbe0f2;line-height:1.45}
#xbw-console-overlay .xbw-vis-feedback.is-ok{border-color:rgba(61,220,151,.42);background:rgba(13,42,32,.88);color:#bbf7d0}
#xbw-console-overlay .xbw-vis-feedback.is-error{border-color:rgba(251,113,133,.46);background:rgba(50,15,28,.9);color:#fecdd3}
#xbw-console-overlay .xbw-vis-textarea{min-height:128px;resize:vertical;font-family:ui-monospace,Consolas,monospace!important;font-size:12px!important}
@media(max-width:720px){#xbw-console-overlay .xbw-console-modal{width:96vw;max-height:92vh;border-radius:11px}#xbw-console-overlay .xbw-console-header{padding:14px 15px 12px}#xbw-console-overlay .xbw-console-body{padding:12px 14px 16px}#xbw-console-overlay .xbw-vis-hero{grid-template-columns:1fr}#xbw-console-overlay .xbw-vis-hero-filters{grid-template-columns:1fr}#xbw-console-overlay .xbw-vis-columns{grid-template-columns:1fr}#xbw-console-overlay .xbw-vis-grid,#xbw-console-overlay .xbw-vis-grid.is-wide{grid-template-columns:repeat(2,minmax(0,1fr))}#xbw-console-overlay .xbw-vis-slider-row{grid-template-columns:1fr}#xbw-console-overlay .xbw-vis-input-row{flex-wrap:wrap}#xbw-console-overlay .xbw-vis-input-row>.xbw-console-button{width:100%}}
.xbw-status-shell[data-xbw-collapsed="false"][data-ui-visible="false"]{height:var(--xbw-status-hidden-ui-h,var(--xbw-status-expanded-h))}
.xbw-status-shell>.xbw-status-root[data-xbw-layout="v3"][data-xbw-collapsed="false"][data-ui-visible="false"],.xbw-status-shell>.custom-xbw-status-root[data-xbw-layout="v3"][data-xbw-collapsed="false"][data-ui-visible="false"]{height:var(--xbw-status-hidden-ui-h,var(--xbw-status-expanded-h));min-height:0!important}
.xbw-status-root[data-ui-visible="false"] .xbw-status-portrait-image,.custom-xbw-status-root[data-ui-visible="false"] .custom-xbw-status-portrait-image{object-fit:contain;object-position:center center}
.xbw-status-root[data-ui-visible="false"]>.xbw-status-portrait-stage,.xbw-status-root[data-ui-visible="false"]>.custom-xbw-status-portrait-stage,.custom-xbw-status-root[data-ui-visible="false"]>.xbw-status-portrait-stage,.custom-xbw-status-root[data-ui-visible="false"]>.custom-xbw-status-portrait-stage,.xbw-status-root[data-ui-visible="false"]>.xbw-status-bg-stage,.xbw-status-root[data-ui-visible="false"]>.custom-xbw-status-bg-stage,.custom-xbw-status-root[data-ui-visible="false"]>.xbw-status-bg-stage,.custom-xbw-status-root[data-ui-visible="false"]>.custom-xbw-status-bg-stage{pointer-events:auto;cursor:zoom-in}
.xbw-status-avatar-frame.has-image,.custom-xbw-status-avatar-frame.has-image,.custom-xbw-status-avatar-frame.custom-has-image{cursor:zoom-in;transition:border-color .16s ease,box-shadow .16s ease,transform .14s ease}
.xbw-status-avatar-frame.has-image:hover,.custom-xbw-status-avatar-frame.has-image:hover,.custom-xbw-status-avatar-frame.custom-has-image:hover{border-color:#d8b4fe;box-shadow:0 0 0 2px rgba(192,132,252,.28)}
#xbw-image-lightbox{position:fixed;inset:0;height:100vh;height:100dvh;z-index:2147483050;display:flex;flex-direction:column;background:rgba(4,5,10,.9);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#f4f2fc;font:13px/1.4 "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;user-select:none}
#xbw-image-lightbox *{box-sizing:border-box;text-shadow:none!important}
#xbw-image-lightbox .xbw-lb-bar{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 18px;border-bottom:1px solid rgba(148,136,184,.22);background:rgba(12,14,22,.82)}
#xbw-image-lightbox .xbw-lb-title{display:flex;align-items:center;gap:8px;min-width:0;font-weight:700;font-size:14px;color:#f8f5ff}
#xbw-image-lightbox .xbw-lb-title span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#xbw-image-lightbox .xbw-lb-counter{padding:2px 8px;border-radius:999px;border:1px solid rgba(192,132,252,.36);background:rgba(192,132,252,.14);color:#e9d5ff;font-size:11.5px;font-weight:700;flex:0 0 auto}
#xbw-image-lightbox .xbw-lb-tools{display:flex;align-items:center;gap:8px;flex:0 0 auto}
#xbw-image-lightbox .xbw-lb-btn{appearance:none;min-height:34px;margin:0;padding:6px 12px;border:1px solid rgba(148,136,184,.34);border-radius:8px;background:rgba(24,25,38,.9);color:#ece7fa;font:700 12px/1.2 inherit;cursor:pointer;transition:border-color .15s ease,background .15s ease,color .15s ease}
#xbw-image-lightbox .xbw-lb-btn:hover{border-color:#c084fc;background:rgba(52,36,76,.92);color:#fff}
#xbw-image-lightbox .xbw-lb-btn:focus-visible{outline:2px solid #c084fc;outline-offset:2px}
#xbw-image-lightbox .xbw-lb-stage{position:relative;flex:1 1 auto;min-height:0;display:flex;align-items:center;justify-content:center;overflow:auto;padding:20px}
#xbw-image-lightbox.is-zoomed .xbw-lb-stage{align-items:flex-start;justify-content:flex-start}
#xbw-image-lightbox .xbw-lb-img{display:block;max-width:92vw;max-height:82vh;max-height:82dvh;width:auto;height:auto;object-fit:contain;border-radius:8px;box-shadow:0 20px 60px rgba(0,0,0,.62);cursor:zoom-in;margin:auto}
#xbw-image-lightbox.is-zoomed .xbw-lb-img{max-width:none;max-height:none;cursor:zoom-out}
#xbw-image-lightbox .xbw-lb-nav{position:fixed;top:50%;transform:translateY(-50%);z-index:3;appearance:none;width:44px;height:56px;display:grid;place-items:center;border:1px solid rgba(148,136,184,.36);border-radius:10px;background:rgba(14,16,26,.78);color:#f3ebff;font-size:24px;line-height:1;cursor:pointer;backdrop-filter:blur(6px);transition:border-color .15s ease,background .15s ease}
#xbw-image-lightbox .xbw-lb-nav:hover{border-color:#c084fc;background:rgba(52,36,76,.92);color:#fff}
#xbw-image-lightbox .xbw-lb-nav.is-prev{left:14px}
#xbw-image-lightbox .xbw-lb-nav.is-next{right:14px}
@media(max-width:720px){#xbw-image-lightbox .xbw-lb-bar{padding:10px 12px}#xbw-image-lightbox .xbw-lb-stage{padding:12px}#xbw-image-lightbox .xbw-lb-nav{width:38px;height:48px;font-size:20px}#xbw-image-lightbox .xbw-lb-nav.is-prev{left:8px}#xbw-image-lightbox .xbw-lb-nav.is-next{right:8px}}
@media(max-width:720px){.xbw-status-root:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"])>.xbw-status-topbar,.custom-xbw-status-root:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"])>.custom-xbw-status-topbar{display:flex;flex-direction:column;align-items:stretch;gap:8px;min-height:0;padding:9px 10px 8px}.xbw-status-root:not([data-xbw-collapsed="true"]) .xbw-status-location-wrap,.custom-xbw-status-root:not([data-xbw-collapsed="true"]) .custom-xbw-status-location-wrap{width:100%;align-items:flex-start;gap:6px}.xbw-status-root:not([data-xbw-collapsed="true"]) .xbw-status-pin,.custom-xbw-status-root:not([data-xbw-collapsed="true"]) .custom-xbw-status-pin{margin-top:3px;flex:0 0 auto}.xbw-status-root:not([data-xbw-collapsed="true"]) .xbw-status-location,.custom-xbw-status-root:not([data-xbw-collapsed="true"]) .custom-xbw-status-location{font-size:13px;line-height:1.42}.xbw-status-root:not([data-xbw-collapsed="true"]) .xbw-status-world-meta,.custom-xbw-status-root:not([data-xbw-collapsed="true"]) .custom-xbw-status-world-meta{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:7px 8px;width:100%;padding-top:7px;border-top:1px solid rgba(139,130,170,.18)}.xbw-status-root:not([data-xbw-collapsed="true"]) .xbw-status-time,.custom-xbw-status-root:not([data-xbw-collapsed="true"]) .custom-xbw-status-time{grid-column:1;justify-self:start;flex:none;max-width:100%;padding:4px 9px;border-radius:6px;border-color:rgba(139,130,170,.3);background:rgba(20,18,28,.78);color:#e9e3f5;font-size:11.5px;line-height:1.2;font-variant-numeric:tabular-nums;letter-spacing:.2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.xbw-status-root:not([data-xbw-collapsed="true"]) .xbw-status-mode,.custom-xbw-status-root:not([data-xbw-collapsed="true"]) .custom-xbw-status-mode{grid-column:2;justify-self:end;padding:4px 9px;border-radius:6px;font-size:11px;font-weight:700;line-height:1.2;white-space:nowrap}.xbw-status-root:not([data-xbw-collapsed="true"]) .xbw-status-quick-actions,.custom-xbw-status-root:not([data-xbw-collapsed="true"]) .custom-xbw-status-quick-actions{grid-column:1/-1;display:flex;align-items:stretch;flex-wrap:nowrap;gap:6px;width:100%}.xbw-status-root:not([data-xbw-collapsed="true"]) .xbw-status-quick-actions .xbw-status-quick-button,.custom-xbw-status-root:not([data-xbw-collapsed="true"]) .custom-xbw-status-quick-actions .custom-xbw-status-quick-button{flex:1 1 0;min-width:0;align-self:stretch;margin:0!important;display:inline-flex;align-items:center;justify-content:center;gap:4px;min-height:34px;padding:6px 8px;border-radius:7px;font-size:11.5px;font-weight:700;line-height:1.15;white-space:nowrap;box-shadow:none}.xbw-status-root[data-xbw-collapsed="true"]>.xbw-status-topbar .xbw-status-world-meta,.custom-xbw-status-root[data-xbw-collapsed="true"]>.custom-xbw-status-topbar .custom-xbw-status-world-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:0;border-top:0}.xbw-status-root[data-xbw-collapsed="true"]>.xbw-status-topbar .xbw-status-time,.custom-xbw-status-root[data-xbw-collapsed="true"]>.custom-xbw-status-topbar .custom-xbw-status-time{flex:0 1 auto;max-width:100%;font-variant-numeric:tabular-nums;font-size:11.5px;padding:4px 9px;border-radius:6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.xbw-status-root[data-xbw-collapsed="true"]>.xbw-status-topbar .xbw-status-quick-button,.custom-xbw-status-root[data-xbw-collapsed="true"]>.custom-xbw-status-topbar .custom-xbw-status-quick-button{flex:0 0 auto;margin:0!important;min-height:30px;padding:5px 12px;border-radius:6px;font-size:11.5px}}
@media(max-width:360px){.xbw-status-root:not([data-xbw-collapsed="true"]) .xbw-status-quick-actions,.custom-xbw-status-root:not([data-xbw-collapsed="true"]) .custom-xbw-status-quick-actions{gap:5px}.xbw-status-root:not([data-xbw-collapsed="true"]) .xbw-status-quick-actions .xbw-status-quick-button,.custom-xbw-status-root:not([data-xbw-collapsed="true"]) .custom-xbw-status-quick-actions .custom-xbw-status-quick-button{flex:1 1 auto;min-height:32px;padding:5px 6px;font-size:11px}}
.xbw-status-subtitle[hidden],.custom-xbw-status-subtitle[hidden]{display:none!important}
@media(max-width:720px){.xbw-status-root[data-xbw-layout="v3"] .xbw-status-pane,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-pane{gap:8px;padding:9px 10px}.xbw-status-root[data-xbw-layout="v3"] .xbw-status-current,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-current{grid-template-columns:56px minmax(0,1fr);gap:6px 10px;min-height:0;padding:10px;align-items:start}.xbw-status-root[data-xbw-layout="v3"] .xbw-status-monogram,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-monogram{width:56px;height:64px;font-size:20px}.xbw-status-root[data-xbw-layout="v3"] .xbw-status-name-row,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-name-row{gap:5px 6px}.xbw-status-root[data-xbw-layout="v3"] [data-field="name"].xbw-status-name,.custom-xbw-status-root[data-xbw-layout="v3"] [data-field="name"].custom-xbw-status-name,.xbw-status-root[data-xbw-layout="v3"] [data-field="name"] .xbw-status-name,.custom-xbw-status-root[data-xbw-layout="v3"] [data-field="name"] .custom-xbw-status-name{font-size:21px;line-height:1.15}.xbw-status-root[data-xbw-layout="v3"] .xbw-status-visual-switches,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-visual-switches{margin-left:0;gap:4px}.xbw-status-root[data-xbw-layout="v3"] .xbw-status-subtitle,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-subtitle{margin-top:4px;font-size:11.5px;line-height:1.38;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.xbw-status-root[data-xbw-layout="v3"] .xbw-status-affection,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-affection{grid-column:1/-1;display:flex;align-items:center;justify-content:flex-start;gap:7px;margin-top:2px;padding:5px 10px;border-radius:6px}.xbw-status-root[data-xbw-layout="v3"] .xbw-status-affection span:first-child,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-affection span:first-child{font-size:11.5px}.xbw-status-root[data-xbw-layout="v3"] .xbw-status-affection strong,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-affection strong{font-size:15.5px;line-height:1.1;font-variant-numeric:tabular-nums}.xbw-status-root[data-xbw-layout="v3"] .xbw-status-affection-stage,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-affection-stage{margin-left:auto;padding:2px 8px;border:1px solid rgba(251,113,133,.3);border-radius:999px;background:rgba(251,113,133,.14);font-size:11px!important;line-height:1.2!important}.xbw-status-root[data-xbw-layout="v3"] .xbw-status-quote,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-quote{padding:7px 0 7px 11px;font-size:13px;line-height:1.58}}
.xbw-status-list-row>div,.custom-xbw-status-list-row>div,.xbw-status-list-main,.custom-xbw-status-list-main{min-width:0;display:grid;gap:3px}
.xbw-status-list-row .xbw-status-empty,.custom-xbw-status-list-row .custom-xbw-status-empty{overflow-wrap:anywhere;word-break:break-word;line-height:1.48}
.xbw-status-list-row small,.custom-xbw-status-list-row small{max-width:46%;justify-self:end;text-align:right;overflow-wrap:anywhere;word-break:break-word;line-height:1.38}
.xbw-status-list-row small:empty,.custom-xbw-status-list-row small:empty{display:none}
@media(max-width:720px){.xbw-status-list-row,.custom-xbw-status-list-row{grid-template-columns:minmax(0,1fr);gap:5px;padding:8px 9px}.xbw-status-list-row small,.custom-xbw-status-list-row small{max-width:100%;justify-self:start;text-align:left;padding:2px 7px;border:1px solid rgba(139,130,170,.24);border-radius:5px;background:rgba(24,22,34,.82);color:#d3cae8;font-size:10.5px;line-height:1.35}}
.xbw-status-tab.is-chapter-ready,.custom-xbw-status-tab.is-chapter-ready{position:relative;color:#a7f3d0}
.xbw-status-tab.is-chapter-ready::after,.custom-xbw-status-tab.is-chapter-ready::after{content:'';position:absolute;top:7px;right:calc(50% - 17px);width:7px;height:7px;border-radius:50%;background:#3ddc97;box-shadow:0 0 0 3px rgba(61,220,151,.22)}
.xbw-status-chapter-banner,.custom-xbw-status-chapter-banner{display:grid;gap:7px;padding:10px 12px;border:1px solid rgba(61,220,151,.48);border-radius:7px;background:linear-gradient(135deg,rgba(14,52,40,.78),rgba(20,24,38,.86));color:#d1fae5}
.xbw-status-chapter-banner[hidden],.custom-xbw-status-chapter-banner[hidden]{display:none!important}
.xbw-status-chapter-banner strong,.custom-xbw-status-chapter-banner strong{font-size:12.5px;color:#a7f3d0;line-height:1.35}
.xbw-status-chapter-banner small,.custom-xbw-status-chapter-banner small{font-size:11.5px;color:#d6f5e6;line-height:1.45;overflow-wrap:anywhere}
.xbw-status-chapter-cta,.custom-xbw-status-chapter-cta{appearance:none;justify-self:start;min-height:32px;padding:5px 12px;border:1px solid rgba(61,220,151,.62);border-radius:6px;background:linear-gradient(135deg,#116650,#0f766e);color:#ecfdf5;font:700 11.5px/1.2 inherit;cursor:pointer}
.xbw-status-chapter-cta:hover,.custom-xbw-status-chapter-cta:hover{border-color:#3ddc97;background:linear-gradient(135deg,#168266,#149186);color:#fff}
#xbw-console-overlay .xbw-chapter-ready-banner{display:grid;gap:4px;padding:11px 13px;border:1px solid rgba(61,220,151,.5);border-radius:10px;background:linear-gradient(135deg,rgba(14,54,42,.82),rgba(20,26,42,.88));color:#d1fae5}
#xbw-console-overlay .xbw-chapter-ready-banner strong{font-size:13px;color:#a7f3d0}
#xbw-console-overlay .xbw-chapter-ready-banner small{font-size:12px;color:#d8f5e8;line-height:1.45}
.xbw-status-root[data-xbw-layout="v3"],.custom-xbw-status-root[data-xbw-layout="v3"]{contain:layout style}
.xbw-status-form-bar,.custom-xbw-status-form-bar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:6px;min-width:0;max-width:100%}
.xbw-status-form-bar[hidden],.custom-xbw-status-form-bar[hidden]{display:none!important}
.xbw-form-capsule,.custom-xbw-form-capsule{display:inline-flex;align-items:center;flex-wrap:wrap;gap:4px;max-width:100%;padding:3px 5px;border:1px solid rgba(192,132,252,.34);border-radius:14px;background:rgba(16,15,24,.84)}
.xbw-form-tag,.custom-xbw-form-tag{padding:0 4px 0 5px;font-size:10.5px;font-weight:700;color:#b9b2c8;white-space:nowrap}
.xbw-form-pill,.custom-xbw-form-pill{appearance:none;position:relative;display:inline-flex;align-items:center;gap:5px;min-height:26px;padding:3px 10px;border:1px solid rgba(139,130,170,.24);border-radius:999px;background:rgba(24,22,34,.84);color:#d8d5e8;font:700 11.5px/1.2 inherit;cursor:pointer;white-space:nowrap;transition:border-color .16s ease,background .16s ease,color .16s ease,box-shadow .16s ease}
.xbw-form-pill::before,.custom-xbw-form-pill::before{content:'';width:6px;height:6px;border-radius:50%;background:var(--xbw-form-accent,#c084fc);opacity:.55;flex:0 0 auto}
.xbw-form-pill:disabled,.custom-xbw-form-pill:disabled{cursor:not-allowed;opacity:.78}
[data-xbw-status-action="switch-form"]:not(:disabled):active,[data-xbw-status-action="switch-form"][aria-busy="true"]:not(.is-active){outline:2px solid var(--xbw-form-accent,#d8b4fe);outline-offset:1px}
.xbw-form-pill:hover,.custom-xbw-form-pill:hover{border-color:var(--xbw-form-accent,#d8b4fe);color:#fff}
.xbw-form-pill.is-active,.custom-xbw-form-pill.is-active{border-color:var(--xbw-form-accent,#d8b4fe);background:linear-gradient(135deg,rgba(44,32,62,.94),rgba(24,22,38,.94));color:#fff;box-shadow:0 0 10px rgba(192,132,252,.22)}
.xbw-form-pill.is-active::before,.custom-xbw-form-pill.is-active::before{opacity:1;box-shadow:0 0 0 2px rgba(255,255,255,.18)}
.xbw-form-swap-btn,.custom-xbw-form-swap-btn{appearance:none;position:relative;display:inline-flex;align-items:center;justify-content:center;gap:3px;min-width:26px;min-height:26px;padding:2px 8px;border:1px dashed rgba(224,192,112,.45);border-radius:999px;background:rgba(36,28,20,.72);color:#fde68a;font:700 11px/1 inherit;cursor:pointer;white-space:nowrap}
.xbw-form-swap-btn:hover,.custom-xbw-form-swap-btn:hover{border-color:#fde68a;background:rgba(66,46,20,.88);color:#fff}
.xbw-status-chip-badge,.custom-xbw-status-chip-badge{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:7px 11px;border:1px solid rgba(56,189,248,.42);border-radius:6px;background:linear-gradient(135deg,rgba(12,38,58,.72),rgba(22,20,34,.86));color:#bae6fd;font-size:12px;font-weight:700;line-height:1.4;overflow-wrap:anywhere}
.xbw-status-role-view > .xbw-status-chip-badge,.custom-xbw-status-role-view > .custom-xbw-status-chip-badge{order:-1}
.xbw-status-chip-badge[hidden],.custom-xbw-status-chip-badge[hidden]{display:none!important}
.xbw-status-chip-tag,.custom-xbw-status-chip-tag{padding:1px 7px;border:1px solid rgba(56,189,248,.48);border-radius:999px;background:rgba(14,116,144,.32);color:#e0f2fe;font-size:10.5px;font-weight:800;white-space:nowrap}
@media(max-width:720px){.xbw-form-capsule,.custom-xbw-form-capsule{gap:4px;padding:3px 4px;border-radius:14px}.xbw-form-pill,.custom-xbw-form-pill,.xbw-form-swap-btn,.custom-xbw-form-swap-btn{min-height:28px;padding:4px 9px;font-size:11px}.xbw-form-pill::after,.custom-xbw-form-pill::after,.xbw-form-swap-btn::after,.custom-xbw-form-swap-btn::after{content:'';position:absolute;inset:-6px -2px}.xbw-status-chip-badge,.custom-xbw-status-chip-badge{padding:6px 9px;font-size:11.5px}}
.xbw-status-td-strip,.custom-xbw-status-td-strip{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;min-width:0}
.xbw-status-td-strip.is-trust-only,.custom-xbw-status-td-strip.is-trust-only{grid-template-columns:minmax(0,1fr)}
.xbw-status-td-strip[hidden],.custom-xbw-status-td-strip[hidden]{display:none!important}
.xbw-status-td-item,.custom-xbw-status-td-item{display:grid;gap:5px;min-width:0;padding:8px 10px;border:1px solid #2f3142;border-radius:6px;background:rgba(18,17,26,.78)}
.xbw-status-td-item[hidden],.custom-xbw-status-td-item[hidden]{display:none!important}
.xbw-status-td-item.is-trust,.custom-xbw-status-td-item.is-trust{border-color:rgba(61,220,151,.34)}
.xbw-status-td-item.is-desire,.custom-xbw-status-td-item.is-desire{border-color:rgba(251,113,133,.34)}
.xbw-status-td-head,.custom-xbw-status-td-head{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0}
.xbw-status-td-label-group,.custom-xbw-status-td-label-group{display:inline-flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap}
.xbw-status-td-label,.custom-xbw-status-td-label{font-size:11px;font-weight:700;color:#cbd1e1;white-space:nowrap}
.xbw-status-td-stage,.custom-xbw-status-td-stage{padding:1px 7px;border-radius:999px;font-size:10.5px;font-weight:700;line-height:1.3;white-space:nowrap}
.xbw-status-td-item.is-trust .xbw-status-td-stage,.custom-xbw-status-td-item.is-trust .custom-xbw-status-td-stage{border:1px solid rgba(61,220,151,.34);background:rgba(16,84,64,.36);color:#a7f3d0}
.xbw-status-td-item.is-desire .xbw-status-td-stage,.custom-xbw-status-td-item.is-desire .custom-xbw-status-td-stage{border:1px solid rgba(251,113,133,.34);background:rgba(136,19,55,.36);color:#fecdd3}
.xbw-status-td-value,.custom-xbw-status-td-value{font-size:14px;font-weight:800;line-height:1.1;font-variant-numeric:tabular-nums;flex:0 0 auto}
.xbw-status-td-item.is-trust .xbw-status-td-value,.custom-xbw-status-td-item.is-trust .custom-xbw-status-td-value{color:#6ee7b7}
.xbw-status-td-item.is-desire .xbw-status-td-value,.custom-xbw-status-td-item.is-desire .custom-xbw-status-td-value{color:#fda4af}
.xbw-status-td-track,.custom-xbw-status-td-track{height:4px;border-radius:999px;background:rgba(139,130,170,.2);overflow:hidden}
.xbw-status-td-fill,.custom-xbw-status-td-fill{height:100%;border-radius:999px;transition:width .2s ease}
.xbw-status-td-item.is-trust .xbw-status-td-fill,.custom-xbw-status-td-item.is-trust .custom-xbw-status-td-fill{background:linear-gradient(90deg,#059669,#3ddc97)}
.xbw-status-td-item.is-desire .xbw-status-td-fill,.custom-xbw-status-td-item.is-desire .custom-xbw-status-td-fill{background:linear-gradient(90deg,#e11d48,#f472b6)}
.xbw-status-td-item.is-desire.is-desire-climax,.custom-xbw-status-td-item.is-desire.is-desire-climax{border-color:rgba(244,63,94,.82);box-shadow:0 0 0 1px rgba(251,113,133,.32),0 0 12px rgba(225,29,72,.32);background:rgba(48,12,28,.84)}
.xbw-status-td-item.is-desire.is-desire-climax .xbw-status-td-stage,.custom-xbw-status-td-item.is-desire.is-desire-climax .custom-xbw-status-td-stage{border-color:rgba(253,164,175,.72);background:rgba(190,18,60,.66);color:#fff1f2}
.xbw-status-td-item.is-desire-off,.custom-xbw-status-td-item.is-desire-off{border-color:rgba(139,130,170,.28);background:rgba(16,16,24,.72)}
.xbw-status-td-item.is-desire-off .xbw-status-td-stage,.custom-xbw-status-td-item.is-desire-off .custom-xbw-status-td-stage{border:1px solid rgba(139,130,170,.3);background:rgba(30,31,44,.75);color:#b5bccf}
.xbw-status-td-toggle-btn,.custom-xbw-status-td-toggle-btn{appearance:none;margin:0;padding:2px 8px;min-height:22px;border:1px solid rgba(192,132,252,.42);border-radius:999px;background:rgba(46,28,66,.78);color:#f3e8ff;font:700 10.5px/1.2 inherit;cursor:pointer;white-space:nowrap;flex:0 0 auto}
.xbw-status-td-toggle-btn:hover,.custom-xbw-status-td-toggle-btn:hover{border-color:#d8b4fe;background:rgba(76,38,112,.92);color:#fff}
.xbw-status-td-toggle-btn[aria-pressed="true"],.custom-xbw-status-td-toggle-btn[aria-pressed="true"]{border-color:rgba(251,113,133,.46);background:rgba(136,19,55,.46);color:#fecdd3}
.xbw-status-td-toggle-btn[hidden],.custom-xbw-status-td-toggle-btn[hidden]{display:none!important}
.xbw-status-td-hint,.custom-xbw-status-td-hint{font-size:10.5px;color:#9ea5ba;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.xbw-status-td-hint[hidden],.custom-xbw-status-td-hint[hidden]{display:none!important}
.xbw-status-td-track[hidden],.custom-xbw-status-td-track[hidden]{display:none!important}
.xbw-status-td-value[hidden],.custom-xbw-status-td-value[hidden]{display:none!important}
@media(max-width:720px){.xbw-status-td-strip,.custom-xbw-status-td-strip{gap:6px}.xbw-status-td-item,.custom-xbw-status-td-item{padding:6px 8px;gap:4px}.xbw-status-td-value,.custom-xbw-status-td-value{font-size:13px}.xbw-status-td-stage,.custom-xbw-status-td-stage{padding:1px 6px;font-size:10px}.xbw-status-td-toggle-btn,.custom-xbw-status-td-toggle-btn{padding:2px 7px;font-size:10px}}
@media(max-width:720px){.xbw-status-root.has-portrait .xbw-status-status-content>*,.custom-xbw-status-root.has-portrait .custom-xbw-status-status-content>*,.xbw-status-root.has-custom-bg .xbw-status-current,.custom-xbw-status-root.has-custom-bg .custom-xbw-status-current,.custom-xbw-status-root.custom-has-custom-bg .custom-xbw-status-current,.xbw-status-root.has-custom-bg .xbw-status-metric,.custom-xbw-status-root.has-custom-bg .custom-xbw-status-metric,.custom-xbw-status-root.custom-has-custom-bg .custom-xbw-status-metric,.xbw-status-root.has-custom-bg .xbw-status-section,.custom-xbw-status-root.has-custom-bg .custom-xbw-status-section,.custom-xbw-status-root.custom-has-custom-bg .custom-xbw-status-section,.xbw-status-root.has-portrait .xbw-status-scroll>.xbw-status-topbar,.custom-xbw-status-root.has-portrait .custom-xbw-status-scroll>.custom-xbw-status-topbar,.xbw-status-root.has-portrait .xbw-status-scroll>.xbw-status-relation-rail,.custom-xbw-status-root.has-portrait .custom-xbw-status-scroll>.custom-xbw-status-relation-rail,.xbw-status-root.has-custom-bg .xbw-status-topbar,.custom-xbw-status-root.has-custom-bg .custom-xbw-status-topbar,.custom-xbw-status-root.custom-has-custom-bg .custom-xbw-status-topbar,.xbw-status-root.has-custom-bg .xbw-status-relation-rail,.custom-xbw-status-root.has-custom-bg .custom-xbw-status-relation-rail,.custom-xbw-status-root.custom-has-custom-bg .custom-xbw-status-relation-rail,.xbw-status-root.has-custom-bg .xbw-status-footer,.custom-xbw-status-root.has-custom-bg .custom-xbw-status-footer,.custom-xbw-status-root.custom-has-custom-bg .custom-xbw-status-footer{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}.xbw-status-root.has-portrait .xbw-status-status-content>*,.custom-xbw-status-root.has-portrait .custom-xbw-status-status-content>*,.xbw-status-root.has-custom-bg .xbw-status-section,.custom-xbw-status-root.has-custom-bg .custom-xbw-status-section,.custom-xbw-status-root.custom-has-custom-bg .custom-xbw-status-section{background:rgba(16,14,23,.76)}.xbw-status-root.has-portrait .xbw-status-topbar,.custom-xbw-status-root.has-portrait .custom-xbw-status-topbar,.xbw-status-root.has-custom-bg .xbw-status-topbar,.custom-xbw-status-root.has-custom-bg .custom-xbw-status-topbar,.custom-xbw-status-root.custom-has-custom-bg .custom-xbw-status-topbar,.xbw-status-root.has-portrait .xbw-status-footer,.custom-xbw-status-root.has-portrait .custom-xbw-status-footer,.xbw-status-root.has-custom-bg .xbw-status-footer,.custom-xbw-status-root.has-custom-bg .custom-xbw-status-footer,.custom-xbw-status-root.custom-has-custom-bg .custom-xbw-status-footer{background:rgba(11,10,16,.84)}}
.xbw-status-bag-wrap,.custom-xbw-status-bag-wrap{display:grid;grid-template-columns:minmax(0,1fr);gap:7px;min-width:0;max-width:100%;box-sizing:border-box}
.xbw-status-wallet-bar,.custom-xbw-status-wallet-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;min-width:0;max-width:100%;box-sizing:border-box;padding:5px 2px 2px}
.xbw-status-wallet-main,.custom-xbw-status-wallet-main{display:flex;align-items:center;gap:6px;min-width:0;max-width:100%;flex-wrap:wrap}
.xbw-inv-coin,.custom-xbw-inv-coin{display:inline-flex;align-items:center;gap:4px;max-width:100%;padding:2px 8px;border-radius:999px;border:1px solid rgba(139,130,170,.26);background:rgba(18,16,26,.82);font-size:11.5px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#e7e5f2}
.xbw-inv-coin.is-cash,.custom-xbw-inv-coin.is-cash{border-color:rgba(251,191,36,.42);background:rgba(46,33,14,.62);color:#fde68a}
.xbw-inv-coin.is-nopon,.custom-xbw-inv-coin.is-nopon{border-color:rgba(245,158,11,.36);background:rgba(48,30,10,.55);color:#fcd34d}
.xbw-inv-coin.is-ether,.custom-xbw-inv-coin.is-ether{border-color:rgba(56,189,248,.36);background:rgba(12,38,58,.58);color:#bae6fd}
.xbw-inv-coin.is-origin,.custom-xbw-inv-coin.is-origin{border-color:rgba(192,132,252,.42);background:rgba(42,20,62,.58);color:#e9d5ff}
.xbw-status-wallet-actions,.custom-xbw-status-wallet-actions{display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap;max-width:100%;flex:0 0 auto}
.xbw-status-wallet-transfer-btn,.custom-xbw-status-wallet-transfer-btn{appearance:none;display:inline-flex;align-items:center;gap:4px;max-width:100%;min-height:24px;padding:2px 9px;border:1px solid rgba(251,146,60,.52);border-radius:999px;background:rgba(234,88,12,.22);color:#ffedd5;font:700 11px/1.2 inherit;cursor:pointer;white-space:nowrap}
.xbw-status-wallet-transfer-btn:hover,.custom-xbw-status-wallet-transfer-btn:hover{border-color:#fdba74;background:rgba(234,88,12,.42);color:#fff}
.xbw-status-wallet-more-btn,.custom-xbw-status-wallet-more-btn{appearance:none;display:inline-flex;align-items:center;gap:3px;max-width:100%;min-height:24px;padding:2px 8px;border:1px solid rgba(192,132,252,.38);border-radius:999px;background:rgba(36,24,52,.72);color:#e9d5ff;font:700 11px/1.2 inherit;cursor:pointer;white-space:nowrap}
.xbw-status-wallet-more-btn:hover,.custom-xbw-status-wallet-more-btn:hover{border-color:#d8b4fe;background:rgba(66,38,98,.85);color:#fff}
.xbw-status-bag-tabs,.custom-xbw-status-bag-tabs{display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0;max-width:100%;box-sizing:border-box}
.xbw-status-bag-tab,.custom-xbw-status-bag-tab{appearance:none;display:inline-flex;align-items:center;gap:4px;max-width:100%;min-height:26px;padding:3px 9px;border:1px solid rgba(139,130,170,.26);border-radius:999px;background:rgba(17,16,24,.78);color:#c2c7dc;font:700 11px/1.2 inherit;cursor:pointer;white-space:nowrap}
.xbw-status-bag-tab:hover,.custom-xbw-status-bag-tab:hover{border-color:rgba(216,180,254,.55);color:#f8f5ff}
.xbw-status-bag-tab.is-active,.custom-xbw-status-bag-tab.is-active{border-color:#d8b4fe;background:linear-gradient(135deg,rgba(147,51,234,.36),rgba(61,220,151,.16));color:#fff}
.xbw-status-bag-count,.custom-xbw-status-bag-count{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:rgba(255,255,255,.1);font-size:10px;font-weight:800;font-variant-numeric:tabular-nums}
.xbw-status-bag-list,.custom-xbw-status-bag-list{display:grid;grid-template-columns:minmax(0,1fr);gap:5px;min-width:0;max-width:100%;box-sizing:border-box}
.xbw-status-bag-name-line,.custom-xbw-status-bag-name-line{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;max-width:100%}
.xbw-status-bag-tag,.custom-xbw-status-bag-tag{display:inline-flex;align-items:center;padding:1px 6px;border-radius:4px;font-size:10px;font-weight:800;white-space:nowrap;flex:0 0 auto;border:1px solid rgba(148,163,184,.34);background:rgba(30,41,59,.68);color:#e2e8f0}
.xbw-status-bag-tag.is-equip,.custom-xbw-status-bag-tag.is-equip{border-color:rgba(251,191,36,.42);background:rgba(66,38,14,.74);color:#fde68a}
.xbw-status-bag-tag.is-bag,.custom-xbw-status-bag-tag.is-bag{border-color:rgba(61,220,151,.42);background:rgba(14,52,38,.74);color:#a7f3d0}
.xbw-status-bag-tag.is-mat,.custom-xbw-status-bag-tag.is-mat{border-color:rgba(56,189,248,.42);background:rgba(14,44,68,.74);color:#bae6fd}
.xbw-status-inv-owners,.custom-xbw-status-inv-owners{display:flex;gap:6px;flex-wrap:wrap;min-width:0;max-width:100%;box-sizing:border-box;padding:7px 10px;border:1px solid #3b3744;border-radius:6px;background:rgba(18,16,26,.82)}
.xbw-status-inv-owner-chip,.custom-xbw-status-inv-owner-chip{appearance:none;display:inline-flex;align-items:center;gap:6px;min-width:0;max-width:100%;box-sizing:border-box;min-height:29px;padding:3px 9px;border:1px solid #4a4656;border-radius:6px;background:#17151e;color:#e7e5f2;font:700 11.5px/1.2 inherit;cursor:pointer;white-space:nowrap}
.xbw-status-inv-owner-chip:hover,.custom-xbw-status-inv-owner-chip:hover{border-color:#d8b4fe;background:#241c31}
.xbw-status-inv-owner-chip.is-active,.custom-xbw-status-inv-owner-chip.is-active{border-color:#f0c8ff;background:#2d2037;box-shadow:inset 0 -2px 0 #f0c8ff;color:#fff}
.xbw-status-inv-owner-money,.custom-xbw-status-inv-owner-money{font-size:10.5px;font-weight:800;color:#fcd34d;font-variant-numeric:tabular-nums}
.xbw-status-inv-owner-cnt,.custom-xbw-status-inv-owner-cnt{font-size:10px;color:#a5b4fc;padding:1px 5px;border-radius:999px;background:rgba(99,102,241,.18)}
.xbw-inv-shell,.custom-xbw-inv-shell{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;min-width:0;max-width:100%;box-sizing:border-box;padding:10px;border:1px solid #3b3744;border-radius:6px;background:rgba(19,17,27,.86)}
.xbw-inv-topbar,.custom-xbw-inv-topbar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;min-width:0;max-width:100%;box-sizing:border-box}
.xbw-inv-subtabs,.custom-xbw-inv-subtabs{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;max-width:100%;box-sizing:border-box}
.xbw-inv-subtab,.custom-xbw-inv-subtab{appearance:none;display:inline-flex;align-items:center;gap:5px;max-width:100%;min-height:30px;padding:4px 11px;border:1px solid rgba(139,130,170,.26);border-radius:6px;background:rgba(14,13,20,.74);color:#b7b2c8;font:700 12px/1.2 inherit;cursor:pointer;white-space:nowrap}
.xbw-inv-subtab:hover,.custom-xbw-inv-subtab:hover{border-color:rgba(216,180,254,.5);color:#f8f5ff}
.xbw-inv-subtab.is-active,.custom-xbw-inv-subtab.is-active{border-color:#d8b4fe;background:rgba(56,36,78,.72);color:#fff}
.xbw-inv-wallet-inline,.custom-xbw-inv-wallet-inline{display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap;justify-content:flex-end;min-width:0;max-width:100%;box-sizing:border-box}
.xbw-inv-search-wrap,.custom-xbw-inv-search-wrap{position:relative;display:flex;align-items:center;width:100%;min-width:0;max-width:100%;box-sizing:border-box}
.xbw-inv-search,.custom-xbw-inv-search{width:100%;max-width:100%;min-width:0;box-sizing:border-box;margin:0;min-height:32px;padding:5px 12px;border:1px solid rgba(139,130,170,.3);border-radius:999px;background:rgba(11,10,16,.84);color:#f5f1f8;font:12px/1.3 inherit;outline:none}
.xbw-inv-search:focus,.custom-xbw-inv-search:focus{border-color:#d8b4fe;box-shadow:0 0 0 2px rgba(192,132,252,.18)}
.xbw-inv-body-host,.custom-xbw-inv-body-host{display:grid;grid-template-columns:minmax(0,1fr);width:100%;min-width:0;max-width:100%;box-sizing:border-box}
.xbw-inv-subfilters,.custom-xbw-inv-subfilters{display:flex;align-items:center;gap:12px;width:100%;min-width:0;max-width:100%;box-sizing:border-box;overflow-x:auto;padding:2px 2px 5px;border-bottom:1px solid rgba(139,130,170,.18);scrollbar-width:thin}
.xbw-inv-subfilter,.custom-xbw-inv-subfilter{appearance:none;display:inline-flex;align-items:center;gap:4px;max-width:100%;padding:3px 2px 5px;border:0;border-bottom:2px solid transparent;background:transparent;color:#9ea3b8;font:700 11.5px/1.2 inherit;cursor:pointer;white-space:nowrap;flex:0 0 auto}
.xbw-inv-subfilter:hover,.custom-xbw-inv-subfilter:hover{color:#f5f1f8}
.xbw-inv-subfilter.is-active,.custom-xbw-inv-subfilter.is-active{border-bottom-color:#f0c8ff;color:#fff}
.xbw-inv-subfilter small,.custom-xbw-inv-subfilter small{font-size:10.5px;opacity:.75;font-variant-numeric:tabular-nums}
.xbw-inv-split,.custom-xbw-inv-split{display:grid;grid-template-columns:minmax(0,44%) minmax(0,56%);width:100%;min-width:0;max-width:100%;box-sizing:border-box;min-height:260px;max-height:420px;border:1px solid rgba(139,130,170,.22);border-radius:6px;background:rgba(12,11,18,.78);overflow:hidden}
.xbw-inv-list,.custom-xbw-inv-list{min-width:0;max-width:100%;box-sizing:border-box;overflow-y:auto;overflow-x:hidden;border-right:1px solid rgba(139,130,170,.2);scrollbar-width:thin;scrollbar-color:#7c568d transparent}
.xbw-inv-row,.custom-xbw-inv-row{appearance:none;width:100%;min-width:0;max-width:100%;box-sizing:border-box;display:grid;grid-template-columns:10px minmax(0,1fr) auto;gap:8px;align-items:start;padding:9px 10px;border:0;border-left:3px solid transparent;border-bottom:1px solid rgba(139,130,170,.12);background:transparent;color:#f5f1f8;text-align:left;cursor:pointer;font-family:inherit}
.xbw-inv-row:hover,.custom-xbw-inv-row:hover{background:rgba(192,132,252,.08)}
.xbw-inv-row.is-active,.custom-xbw-inv-row.is-active{border-left-color:#f0c8ff;background:rgba(147,51,234,.18)}
.xbw-inv-dot,.custom-xbw-inv-dot{width:8px;height:8px;border-radius:50%;margin-top:5px;flex:0 0 auto;background:#94a3b8}
.xbw-inv-dot.q-common,.custom-xbw-inv-dot.q-common{background:#94a3b8}
.xbw-inv-dot.q-fine,.custom-xbw-inv-dot.q-fine{background:#34d399}
.xbw-inv-dot.q-rare,.custom-xbw-inv-dot.q-rare{background:#38bdf8}
.xbw-inv-dot.q-epic,.custom-xbw-inv-dot.q-epic{background:#c084fc}
.xbw-inv-dot.q-legend,.custom-xbw-inv-dot.q-legend{background:#fbbf24}
.xbw-inv-dot.q-mythic,.custom-xbw-inv-dot.q-mythic{background:#fb7185;box-shadow:0 0 6px rgba(251,113,133,.7)}
.xbw-inv-row-main,.custom-xbw-inv-row-main{display:grid;grid-template-columns:minmax(0,1fr);gap:4px;min-width:0;max-width:100%}
.xbw-inv-row-head,.custom-xbw-inv-row-head{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;min-width:0;max-width:100%}
.xbw-inv-row-name,.custom-xbw-inv-row-name{font-size:12.5px;font-weight:800;line-height:1.3;overflow-wrap:anywhere}
.xbw-inv-row-name.q-common,.custom-xbw-inv-row-name.q-common{color:#e2e8f0}
.xbw-inv-row-name.q-fine,.custom-xbw-inv-row-name.q-fine{color:#6ee7b7}
.xbw-inv-row-name.q-rare,.custom-xbw-inv-row-name.q-rare{color:#7dd3fc}
.xbw-inv-row-name.q-epic,.custom-xbw-inv-row-name.q-epic{color:#d8b4fe}
.xbw-inv-row-name.q-legend,.custom-xbw-inv-row-name.q-legend{color:#fde047}
.xbw-inv-row-name.q-mythic,.custom-xbw-inv-row-name.q-mythic{color:#fda4af}
.xbw-inv-row-type,.custom-xbw-inv-row-type{font-size:10.5px;color:#9893aa;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.xbw-inv-row-qty,.custom-xbw-inv-row-qty{font-size:11.5px;font-weight:700;color:#b8b3c9;font-variant-numeric:tabular-nums;white-space:nowrap;padding-top:2px}
.xbw-inv-tags,.custom-xbw-inv-tags{display:flex;gap:4px;flex-wrap:wrap;min-width:0;max-width:100%}
.xbw-inv-tag-chip,.custom-xbw-inv-tag-chip{display:inline-flex;align-items:center;max-width:100%;padding:1px 6px;border-radius:4px;border:1px solid rgba(139,130,170,.26);background:rgba(28,25,40,.8);color:#c7c2d6;font-size:10px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.xbw-inv-tag-chip.is-equipped,.custom-xbw-inv-tag-chip.is-equipped{border-color:rgba(61,220,151,.44);background:rgba(14,52,38,.72);color:#a7f3d0}
.xbw-inv-detail,.custom-xbw-inv-detail{overflow-y:auto;overflow-x:hidden;padding:12px 14px;display:grid;grid-template-columns:minmax(0,1fr);align-content:start;gap:10px;min-width:0;max-width:100%;box-sizing:border-box;scrollbar-width:thin}
.xbw-inv-detail-head,.custom-xbw-inv-detail-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;flex-wrap:wrap;min-width:0;max-width:100%;padding-bottom:8px;border-bottom:1px solid rgba(139,130,170,.2)}
.xbw-inv-detail-title,.custom-xbw-inv-detail-title{flex:1 1 auto;min-width:0;font-size:15px;font-weight:900;line-height:1.3;overflow-wrap:anywhere}
.xbw-inv-detail-acts,.custom-xbw-inv-detail-acts{display:inline-flex;align-items:center;gap:5px;flex:0 0 auto;flex-wrap:wrap;max-width:100%;margin-left:auto}
.xbw-inv-act-btn,.custom-xbw-inv-act-btn{appearance:none;min-height:26px;padding:3px 8px;border:1px solid rgba(139,130,170,.34);border-radius:5px;background:rgba(24,22,35,.85);color:#e2dff0;font:700 11px/1.2 inherit;cursor:pointer;white-space:nowrap}
.xbw-inv-act-btn:hover,.custom-xbw-inv-act-btn:hover{border-color:#d8b4fe;color:#fff}
.xbw-inv-act-btn.is-on,.custom-xbw-inv-act-btn.is-on{border-color:#fbbf24;background:rgba(66,42,12,.72);color:#fde68a}
.xbw-inv-act-btn.is-readonly,.custom-xbw-inv-act-btn.is-readonly,.xbw-status-td-toggle-btn.is-readonly,.custom-xbw-status-td-toggle-btn.is-readonly,.xbw-status-chapter-cta.is-readonly,.custom-xbw-status-chapter-cta.is-readonly{opacity:.52;cursor:not-allowed}
.xbw-inv-kv-grid,.custom-xbw-inv-kv-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:5px;min-width:0;max-width:100%;font-size:12px}
.xbw-inv-kv,.custom-xbw-inv-kv{display:grid;grid-template-columns:64px minmax(0,1fr);gap:8px;align-items:baseline;min-width:0;max-width:100%}
.xbw-inv-kv span,.custom-xbw-inv-kv span{color:#9a94ac;font-size:11.5px;overflow-wrap:anywhere}
.xbw-inv-kv strong,.custom-xbw-inv-kv strong{color:#f5f1f8;font-weight:700;overflow-wrap:anywhere}
.xbw-inv-sec,.custom-xbw-inv-sec{display:grid;grid-template-columns:minmax(0,1fr);gap:5px;min-width:0;max-width:100%;padding-top:8px;border-top:1px solid rgba(139,130,170,.16)}
.xbw-inv-sec-title,.custom-xbw-inv-sec-title{font-size:11.5px;font-weight:800;color:#efc7ff}
.xbw-inv-desc,.custom-xbw-inv-desc{font-size:12px;line-height:1.6;color:#dedae8;overflow-wrap:anywhere}
.xbw-inv-fx-row,.custom-xbw-inv-fx-row{display:grid;grid-template-columns:86px minmax(0,1fr);gap:8px;font-size:12px;line-height:1.5;align-items:baseline;min-width:0;max-width:100%}
.xbw-inv-fx-row span,.custom-xbw-inv-fx-row span{color:#b5aec8;font-weight:700;overflow-wrap:anywhere}
.xbw-inv-fx-row div,.custom-xbw-inv-fx-row div{color:#eef2ff;overflow-wrap:anywhere}
.xbw-status-ledger-box,.custom-xbw-status-ledger-box{display:grid;grid-template-columns:minmax(0,1fr);gap:5px;min-width:0;max-width:100%;margin-top:2px;padding-top:8px;border-top:1px dashed rgba(139,130,170,.24)}
.xbw-status-ledger-title,.custom-xbw-status-ledger-title{font-size:11.5px;font-weight:800;color:#d8b4fe}
.xbw-status-ledger-item,.custom-xbw-status-ledger-item{padding:5px 8px;border-radius:4px;border:1px solid rgba(139,130,170,.16);background:rgba(13,13,20,.64);color:#cbd5e1;font-size:11.5px;line-height:1.45;overflow-wrap:anywhere}
@media(max-width:720px){.xbw-inv-wallet-inline,.custom-xbw-inv-wallet-inline{justify-content:flex-start}.xbw-inv-subfilters,.custom-xbw-inv-subfilters{flex-wrap:wrap;gap:4px 10px;overflow-x:hidden}.xbw-inv-subfilter,.custom-xbw-inv-subfilter{max-width:100%;white-space:normal;text-align:left}.xbw-inv-split,.custom-xbw-inv-split{grid-template-columns:minmax(0,1fr);max-height:none}.xbw-inv-list,.custom-xbw-inv-list{max-height:210px;border-right:0;border-bottom:1px solid rgba(139,130,170,.2)}.xbw-inv-detail,.custom-xbw-inv-detail{padding:10px}.xbw-status-inv-owners,.custom-xbw-status-inv-owners{padding:6px 8px;gap:5px}.xbw-status-inv-owner-chip,.custom-xbw-status-inv-owner-chip{padding:3px 7px;font-size:11px;flex-wrap:wrap}}
.xbw-status-root[data-xbw-layout="v3"],.custom-xbw-status-root[data-xbw-layout="v3"]{--xbw-work-accent:#e8cf97;--xbw-work-accent-2:#7fe3e0;--xbw-work-glow:rgba(232, 207, 151, .34);--xbw-gold:#e8cf97;--xbw-gold-line:rgba(232, 207, 151, .18);--xbw-ether:#7fe3e0;--xbw-hud-edge:rgba(255, 240, 214, .12);--xbw-hud-recess:inset 0 1px 2px rgba(0, 0, 0, .62), inset 0 -1px 0 rgba(255, 240, 214, .04);isolation:isolate;border-color:rgba(232, 207, 151, .22);background-color:#0b0a10;background-image:linear-gradient(180deg, rgba(15, 13, 21, .9) 0%, rgba(9, 8, 13, .95) 100%), url("https://pic.91qubaobao.com/i/LjNJzMRL9KCW.webp");background-size:cover;background-position:center top;background-repeat:no-repeat;box-shadow:inset 0 1px 0 var(--xbw-hud-edge), 0 0 0 1px rgba(0, 0, 0, .55), 0 22px 60px rgba(0, 0, 0, .55), 0 0 46px -20px var(--xbw-work-glow)}
.xbw-status-root[data-xbw-layout="v3"]::before,.custom-xbw-status-root[data-xbw-layout="v3"]::before{content:'';position:absolute;top:0;left:7%;right:7%;height:1px;z-index:8;pointer-events:none;background:linear-gradient(90deg, transparent, var(--xbw-work-accent) 30%, var(--xbw-gold) 50%, var(--xbw-work-accent-2) 70%, transparent);opacity:.72}
.xbw-status-root .xbw-status-ui-restore,.custom-xbw-status-root .custom-xbw-status-ui-restore{position:absolute;top:10px;right:10px;z-index:7;display:none}
.xbw-status-root.has-portrait[data-ui-visible="false"] .xbw-status-ui-restore,.custom-xbw-status-root.has-portrait[data-ui-visible="false"] .custom-xbw-status-ui-restore,.xbw-status-root.has-custom-bg[data-ui-visible="false"] .xbw-status-ui-restore,.custom-xbw-status-root.has-custom-bg[data-ui-visible="false"] .custom-xbw-status-ui-restore{display:inline-flex}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-topbar,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-topbar{position:relative;flex-wrap:wrap;row-gap:8px;column-gap:12px;align-items:center;border-bottom-color:var(--xbw-gold-line);background:linear-gradient(180deg, rgba(27, 24, 35, .95) 0%, rgba(11, 10, 16, .97) 100%);box-shadow:inset 0 1px 0 rgba(255, 240, 214, .07), 0 10px 20px -14px rgba(0, 0, 0, .85)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-topbar::after,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-topbar::after{content:'';position:absolute;left:0;right:0;bottom:-1px;height:1px;pointer-events:none;background:linear-gradient(90deg, transparent 0%, var(--xbw-work-accent) 20%, var(--xbw-gold) 50%, var(--xbw-work-accent-2) 80%, transparent 100%);opacity:.52}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-location-wrap,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-location-wrap{flex:1 1 260px;min-width:0;max-width:100%;align-items:center}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-location,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-location{color:#fbf3e2}
.xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]) .xbw-status-world-meta,.custom-xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]) .custom-xbw-status-world-meta{display:flex;flex:0 1 auto;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:6px;margin-left:auto;max-width:100%}
.xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]) .xbw-status-quick-actions,.custom-xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]) .custom-xbw-status-quick-actions{flex-wrap:wrap;gap:6px;max-width:100%}
.xbw-status-emblem,.custom-xbw-status-emblem{position:relative;flex:0 0 auto;display:inline-grid;place-items:center;width:30px;height:30px;margin:-3px 1px -3px -3px;border-radius:50%;background:radial-gradient(circle at 50% 46%, var(--xbw-work-glow, rgba(232, 207, 151, .34)) 0%, transparent 70%);pointer-events:none}
.xbw-status-emblem:not(.has-image):not(.custom-has-image),.custom-xbw-status-emblem:not(.has-image):not(.custom-has-image){display:none}
.xbw-status-emblem-image,.custom-xbw-status-emblem-image{display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 2px 3px rgba(0, 0, 0, .75)) drop-shadow(0 0 6px var(--xbw-work-glow, rgba(232, 207, 151, .34)))}
.xbw-status-emblem.has-image + .xbw-status-pin,.custom-xbw-status-emblem.has-image + .custom-xbw-status-pin,.xbw-status-emblem.custom-has-image + .xbw-status-pin,.custom-xbw-status-emblem.custom-has-image + .custom-xbw-status-pin{display:none}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-time,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-time,.xbw-status-root[data-xbw-layout="v3"] .xbw-status-mode,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-mode{border-color:rgba(0, 0, 0, .55);background:linear-gradient(180deg, #0f0e15 0%, #16141d 100%);color:#efe6d4;box-shadow:var(--xbw-hud-recess);font-variant-numeric:tabular-nums}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-mode,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-mode{color:var(--xbw-work-accent);border-color:rgba(232, 207, 151, .2);background:linear-gradient(180deg, #100e16 0%, #191621 100%)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-quick-button,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-quick-button{border-color:rgba(232, 207, 151, .26);background:linear-gradient(180deg, #25212f 0%, #15131c 100%);color:#f2e7d0;box-shadow:inset 0 1px 0 rgba(255, 240, 214, .1), 0 2px 6px rgba(0, 0, 0, .45);transition:border-color .16s ease, box-shadow .16s ease, transform .16s ease, color .16s ease}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-quick-button:hover,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-quick-button:hover{border-color:var(--xbw-work-accent);color:#fffaf0;box-shadow:inset 0 1px 0 rgba(255, 240, 214, .14), 0 4px 12px rgba(0, 0, 0, .5), 0 0 12px -3px var(--xbw-work-glow)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-topbar .xbw-status-quick-button:hover,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-topbar .custom-xbw-status-quick-button:hover{transform:translateY(-1px)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-quick-button:active,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-quick-button:active{transform:translateY(0);box-shadow:inset 0 2px 5px rgba(0, 0, 0, .65)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-quick-button:focus-visible,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-quick-button:focus-visible{outline:2px solid var(--xbw-work-accent);outline-offset:2px}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-quick-button[data-xbw-status-action="toggle-collapse"],.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-quick-button[data-xbw-status-action="toggle-collapse"]{display:inline-flex;align-items:center;justify-content:center;gap:4px}
.xbw-status-collapse-chevron,.custom-xbw-status-collapse-chevron{display:inline-block;font-size:11px;line-height:1;color:var(--xbw-work-accent, #e8cf97);transition:transform .18s ease, color .18s ease}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-player-rail,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-player-rail,.xbw-status-root[data-xbw-layout="v3"] .xbw-status-relation-rail,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-relation-rail{border-bottom-color:rgba(232, 207, 151, .14);background:linear-gradient(180deg, rgba(19, 17, 26, .92) 0%, rgba(13, 12, 19, .96) 100%)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-pane[data-xbw-pane="status"] > .xbw-status-relation-rail,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-pane[data-xbw-pane="status"] > .custom-xbw-status-relation-rail{min-height:0;padding:6px 8px;border:1px solid rgba(232, 207, 151, .16);border-radius:8px;background:linear-gradient(180deg, rgba(24, 21, 33, .88) 0%, rgba(14, 13, 21, .94) 100%);box-shadow:inset 0 1px 0 rgba(255, 240, 214, .05), 0 6px 16px -12px rgba(0, 0, 0, .7)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-rail-label,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-rail-label{color:#d8c7a3}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-chip,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-chip{border-color:rgba(232, 207, 151, .16);background:linear-gradient(180deg, #1f1b28 0%, #14121a 100%);box-shadow:inset 0 1px 0 rgba(255, 240, 214, .06), 0 2px 5px rgba(0, 0, 0, .4);transition:border-color .16s ease, box-shadow .16s ease, background .16s ease}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-chip:hover,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-chip:hover{border-color:rgba(232, 207, 151, .4)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-chip.is-active,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-chip.is-active{border-color:var(--xbw-work-accent);background:linear-gradient(180deg, #2c2534 0%, #1a1621 100%);color:#fffaf0;box-shadow:inset 0 1px 0 rgba(255, 240, 214, .12), inset 0 -2px 0 var(--xbw-work-accent), 0 0 14px -4px var(--xbw-work-glow)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-chip:focus-visible,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-chip:focus-visible{outline-color:var(--xbw-work-accent)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-pane,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-pane{background:linear-gradient(180deg, rgba(16, 14, 23, .92) 0%, rgba(11, 10, 16, .96) 100%)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-status-content,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-status-content{display:grid;grid-template-columns:minmax(0, 1fr);gap:10px;min-width:0}
.xbw-status-subtabs,.custom-xbw-status-subtabs{display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));gap:5px;padding:4px;border:1px solid rgba(232, 207, 151, .18);border-radius:9px;background:linear-gradient(180deg, #0b0a10 0%, #121019 100%);box-shadow:var(--xbw-hud-recess)}
.xbw-status-subtab,.custom-xbw-status-subtab{appearance:none;position:relative;display:inline-flex;align-items:center;justify-content:center;gap:5px;min-width:0;min-height:34px;margin:0;padding:6px 10px;border:1px solid transparent;border-radius:6px;background:transparent;color:#a9a1b6;font:700 12.5px/1.2 inherit;cursor:pointer;white-space:nowrap;transition:color .16s ease, background .16s ease, border-color .16s ease, box-shadow .16s ease}
.xbw-status-subtab:hover,.custom-xbw-status-subtab:hover{color:#f6ecd6;background:rgba(232, 207, 151, .06)}
.xbw-status-subtab.is-active,.custom-xbw-status-subtab.is-active{border-color:var(--xbw-work-accent, #e8cf97);background:linear-gradient(180deg, rgba(44, 37, 55, .94) 0%, rgba(22, 19, 30, .96) 100%);color:#fff9ec;box-shadow:inset 0 1px 0 rgba(255, 240, 214, .12), 0 0 14px -5px var(--xbw-work-glow, rgba(232, 207, 151, .34))}
.xbw-status-subtab:focus-visible,.custom-xbw-status-subtab:focus-visible{outline:2px solid var(--xbw-work-accent, #e8cf97);outline-offset:2px}
.xbw-status-role-view,.custom-xbw-status-role-view{display:grid;grid-template-columns:minmax(0, 1fr);gap:10px;min-width:0}
.xbw-status-role-view[hidden],.custom-xbw-status-role-view[hidden]{display:none !important}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-current,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-current{border-color:rgba(232, 207, 151, .2);background:linear-gradient(135deg, rgba(35, 29, 44, .92) 0%, rgba(21, 18, 28, .94) 52%, rgba(14, 13, 20, .96) 100%);box-shadow:inset 0 1px 0 rgba(255, 240, 214, .08), 0 0 0 1px rgba(0, 0, 0, .35), 0 16px 32px -20px rgba(0, 0, 0, .9)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-current::after,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-current::after{width:54%;background:radial-gradient(ellipse at 100% 0%, var(--xbw-work-glow) 0%, transparent 64%);opacity:.55}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-monogram,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-monogram{border-color:rgba(232, 207, 151, .38);box-shadow:inset 0 0 0 1px rgba(255, 255, 255, .04), 0 0 0 3px rgba(0, 0, 0, .45), 0 0 18px -3px var(--xbw-work-glow)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-avatar-frame.has-image:hover,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-avatar-frame.has-image:hover,.xbw-status-root[data-xbw-layout="v3"] .xbw-status-avatar-frame.custom-has-image:hover,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-avatar-frame.custom-has-image:hover{border-color:var(--xbw-work-accent);box-shadow:0 0 0 2px var(--xbw-work-glow)}
.xbw-status-root[data-xbw-layout="v3"] [data-field="name"].xbw-status-name,.custom-xbw-status-root[data-xbw-layout="v3"] [data-field="name"].custom-xbw-status-name,.xbw-status-root[data-xbw-layout="v3"] [data-field="name"] .xbw-status-name,.custom-xbw-status-root[data-xbw-layout="v3"] [data-field="name"] .custom-xbw-status-name{color:#fbf4e6}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-role,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-role{border-color:rgba(232, 207, 151, .22);background:linear-gradient(180deg, rgba(24, 21, 32, .94) 0%, rgba(16, 14, 22, .96) 100%);color:#e6dac3}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-affection,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-affection{border-color:rgba(232, 207, 151, .26);background:linear-gradient(180deg, rgba(14, 12, 19, .86) 0%, rgba(24, 20, 30, .8) 100%);box-shadow:var(--xbw-hud-recess), 0 0 16px -8px var(--xbw-work-glow)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-section,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-section{border-color:rgba(232, 207, 151, .14);background:linear-gradient(180deg, rgba(34, 30, 42, .52) 0%, rgba(20, 18, 26, 0) 46%), #14121a;box-shadow:inset 0 1px 0 rgba(255, 240, 214, .055), 0 12px 24px -16px rgba(0, 0, 0, .8)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-section h4,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-section h4{position:relative;padding-left:22px;border-color:rgba(232, 207, 151, .12);background:linear-gradient(90deg, rgba(232, 207, 151, .08) 0%, transparent 62%);color:#f6e7c8;letter-spacing:.4px}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-section h4::before,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-section h4::before{content:'';position:absolute;left:11px;top:50%;width:3px;height:14px;margin-top:-7px;border-radius:99px;background:linear-gradient(180deg, var(--xbw-gold), var(--xbw-work-accent));box-shadow:0 0 8px var(--xbw-work-glow)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-badge,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-badge,.xbw-status-root[data-xbw-layout="v3"] .xbw-status-metric,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-metric{border-color:rgba(0, 0, 0, .5);box-shadow:var(--xbw-hud-recess)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-detail,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-detail{border-color:rgba(232, 207, 151, .08)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-detail strong,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-detail strong,.xbw-status-root[data-xbw-layout="v3"] .xbw-status-kv strong,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-kv strong{color:#fbf4e6}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-combat-detail strong,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-combat-detail strong{color:var(--xbw-work-accent)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-quote,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-quote{border-left-color:var(--xbw-work-accent);box-shadow:var(--xbw-hud-recess)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-list-row,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-list-row{border-color:rgba(232, 207, 151, .11);background:linear-gradient(180deg, rgba(19, 17, 26, .92) 0%, rgba(13, 12, 18, .96) 100%);box-shadow:inset 0 1px 0 rgba(255, 240, 214, .03)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-td-item,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-td-item{border-color:rgba(232, 207, 151, .15);background:linear-gradient(180deg, rgba(22, 20, 31, .88) 0%, rgba(14, 13, 21, .92) 100%);box-shadow:var(--xbw-hud-recess)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-inv-owners,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-inv-owners,.xbw-status-root[data-xbw-layout="v3"] .xbw-inv-shell,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-inv-shell{border-color:rgba(232, 207, 151, .16);background:linear-gradient(180deg, rgba(25, 22, 34, .88) 0%, rgba(14, 13, 20, .94) 100%);box-shadow:inset 0 1px 0 rgba(255, 240, 214, .05), 0 8px 20px -14px rgba(0, 0, 0, .75)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-inv-owner-chip.is-active,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-inv-owner-chip.is-active,.xbw-status-root[data-xbw-layout="v3"] .xbw-inv-subtab.is-active,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-inv-subtab.is-active{border-color:var(--xbw-work-accent);background:linear-gradient(180deg, rgba(44, 37, 56, .95) 0%, rgba(25, 21, 34, .95) 100%);box-shadow:inset 0 1px 0 rgba(255, 240, 214, .12), inset 0 -2px 0 var(--xbw-work-accent);color:#fffaf0}
.xbw-status-root[data-xbw-layout="v3"] .xbw-inv-split,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-inv-split{border-color:rgba(232, 207, 151, .15);background:rgba(10, 9, 15, .86);box-shadow:var(--xbw-hud-recess)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-inv-row.is-active,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-inv-row.is-active{border-left-color:var(--xbw-work-accent);background:linear-gradient(90deg, rgba(232, 207, 151, .14) 0%, rgba(127, 227, 224, .06) 100%)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-inv-subfilter.is-active,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-inv-subfilter.is-active{border-bottom-color:var(--xbw-work-accent)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-inv-sec-title,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-inv-sec-title{color:var(--xbw-gold)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-portrait-scrim,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-portrait-scrim{box-shadow:inset 0 0 64px 8px rgba(5, 4, 8, .2), inset 0 -64px 80px -48px var(--xbw-work-glow)}
.xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-topbar,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-topbar,.xbw-status-root[data-xbw-layout="v3"].has-custom-bg .xbw-status-topbar,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg .custom-xbw-status-topbar{background:linear-gradient(180deg, rgba(22, 19, 30, .72) 0%, rgba(10, 9, 15, .6) 100%)}
.xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-player-rail,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-player-rail,.xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-relation-rail,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-relation-rail,.xbw-status-root[data-xbw-layout="v3"].has-custom-bg .xbw-status-player-rail,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg .custom-xbw-status-player-rail,.xbw-status-root[data-xbw-layout="v3"].has-custom-bg .xbw-status-relation-rail,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg .custom-xbw-status-relation-rail,.xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-pane[data-xbw-pane="status"] > .xbw-status-relation-rail,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-pane[data-xbw-pane="status"] > .custom-xbw-status-relation-rail,.xbw-status-root[data-xbw-layout="v3"].has-custom-bg .xbw-status-pane[data-xbw-pane="status"] > .xbw-status-relation-rail,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg .custom-xbw-status-pane[data-xbw-pane="status"] > .custom-xbw-status-relation-rail{background:rgba(17, 16, 23, .54)}
.xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-subtabs,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-subtabs,.xbw-status-root[data-xbw-layout="v3"].has-custom-bg .xbw-status-subtabs,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg .custom-xbw-status-subtabs{background:rgba(11, 10, 16, .6)}
.xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-status-content > .xbw-status-role-view,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-status-content > .custom-xbw-status-role-view,.xbw-status-root[data-xbw-layout="v3"].has-custom-bg .xbw-status-status-content > .xbw-status-role-view,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg .custom-xbw-status-status-content > .custom-xbw-status-role-view,.xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-status-content > .xbw-status-subtabs,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-status-content > .custom-xbw-status-subtabs,.xbw-status-root[data-xbw-layout="v3"].has-custom-bg .xbw-status-status-content > .xbw-status-subtabs,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg .custom-xbw-status-status-content > .custom-xbw-status-subtabs{backdrop-filter:none;-webkit-backdrop-filter:none}
.xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-status-content > .xbw-status-role-view,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-status-content > .custom-xbw-status-role-view,.xbw-status-root[data-xbw-layout="v3"].has-custom-bg .xbw-status-status-content > .xbw-status-role-view,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg .custom-xbw-status-status-content > .custom-xbw-status-role-view{background:transparent!important;box-shadow:none}
.xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-chip,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-chip,.xbw-status-root[data-xbw-layout="v3"].has-custom-bg .xbw-status-chip,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg .custom-xbw-status-chip{background:rgba(23, 21, 30, .54)}
.xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-pane,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-pane,.xbw-status-root[data-xbw-layout="v3"].has-custom-bg .xbw-status-pane,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg .custom-xbw-status-pane{background:rgba(7, 7, 11, .14)}
.xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-current,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-current,.xbw-status-root[data-xbw-layout="v3"].has-custom-bg .xbw-status-current,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg .custom-xbw-status-current{background:linear-gradient(135deg, rgba(31, 24, 38, .54) 0%, rgba(19, 17, 26, .42) 52%, rgba(13, 12, 19, .36) 100%)}
.xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-metric,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-metric,.xbw-status-root[data-xbw-layout="v3"].has-custom-bg .xbw-status-metric,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg .custom-xbw-status-metric{background:rgba(20, 18, 28, .44)}
.xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-section,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-section,.xbw-status-root[data-xbw-layout="v3"].has-custom-bg .xbw-status-section,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg .custom-xbw-status-section{background:linear-gradient(180deg, rgba(28, 24, 38, .48) 0%, rgba(18, 16, 24, .38) 100%)}
.xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-list-row,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-list-row,.xbw-status-root[data-xbw-layout="v3"].has-custom-bg .xbw-status-list-row,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg .custom-xbw-status-list-row{background:rgba(16, 15, 21, .44)}
.xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-badge,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-badge,.xbw-status-root[data-xbw-layout="v3"].has-custom-bg .xbw-status-badge,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg .custom-xbw-status-badge{background:rgba(23, 21, 30, .48)}
.xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-footer,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-footer,.xbw-status-root[data-xbw-layout="v3"].has-custom-bg .xbw-status-footer,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg .custom-xbw-status-footer{background:linear-gradient(180deg, rgba(14, 12, 20, .7) 0%, rgba(8, 7, 12, .78) 100%)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-footer,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-footer{border-top-color:var(--xbw-gold-line);background:linear-gradient(180deg, #0c0b11 0%, #08070c 100%);box-shadow:inset 0 2px 7px rgba(0, 0, 0, .6), inset 0 1px 0 rgba(255, 240, 214, .05)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-tab,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-tab{position:relative;border-top-color:transparent;background:linear-gradient(180deg, rgba(255, 255, 255, .018) 0%, rgba(0, 0, 0, .1) 100%);transition:color .18s ease, background .18s ease, box-shadow .18s ease, transform .18s ease}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-tab:hover,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-tab:hover{color:#f1e5c9;background:linear-gradient(180deg, rgba(232, 207, 151, .065) 0%, rgba(0, 0, 0, .08) 100%)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-tab::before,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-tab::before{content:'';position:absolute;left:20%;right:20%;top:0;height:2px;border-radius:0 0 3px 3px;background:linear-gradient(90deg, transparent, var(--xbw-work-accent), transparent);opacity:0;transform:scaleX(.35);transition:opacity .22s ease, transform .22s ease;pointer-events:none}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-tab.is-active,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-tab.is-active{border-top-color:transparent;color:#fff8ea;background:linear-gradient(180deg, rgba(42, 36, 50, .97) 0%, rgba(20, 18, 26, .98) 100%);box-shadow:inset 0 1px 0 rgba(255, 240, 214, .1), 0 -8px 18px -10px var(--xbw-work-glow);transform:translateY(-1px)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-tab.is-active::before,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-tab.is-active::before{opacity:1;transform:scaleX(1);box-shadow:0 0 10px var(--xbw-work-glow)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-tab.is-active .xbw-status-tab-icon,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-tab.is-active .custom-xbw-status-tab-icon{color:var(--xbw-work-accent);filter:drop-shadow(0 0 6px var(--xbw-work-glow))}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-tab:focus-visible,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-tab:focus-visible{outline:2px solid var(--xbw-work-accent);outline-offset:-3px}
#xbw-console-overlay{--xbw-work-accent:#e8cf97;--xbw-work-accent-2:#7fe3e0;--xbw-work-glow:rgba(232, 207, 151, .34);--xbw-gold:#e8cf97}
#xbw-console-overlay .xbw-console-modal{border-color:rgba(232, 207, 151, .22);background-color:#0c0b12;background-image:linear-gradient(180deg, rgba(19, 17, 26, .96) 0%, rgba(10, 9, 15, .98) 100%), url("https://pic.91qubaobao.com/i/LjNJzMRL9KCW.webp");background-size:cover;background-position:center;background-repeat:no-repeat;box-shadow:inset 0 1px 0 rgba(255, 240, 214, .12), 0 0 0 1px rgba(0, 0, 0, .6), 0 32px 90px rgba(0, 0, 0, .72), 0 0 64px -26px var(--xbw-work-glow)}
#xbw-console-overlay .xbw-console-modal::before{height:1px;background:linear-gradient(90deg, transparent, var(--xbw-work-accent) 26%, var(--xbw-gold) 50%, var(--xbw-work-accent-2) 74%, transparent);box-shadow:0 0 12px var(--xbw-work-glow)}
#xbw-console-overlay .xbw-console-header{border-bottom-color:rgba(232, 207, 151, .16);background:radial-gradient(ellipse at 0% 0%, var(--xbw-work-glow) 0%, transparent 56%), linear-gradient(180deg, rgba(30, 26, 40, .9) 0%, rgba(14, 13, 20, .94) 100%);box-shadow:inset 0 1px 0 rgba(255, 240, 214, .06), 0 10px 22px -16px rgba(0, 0, 0, .85)}
#xbw-console-overlay .xbw-console-brand{display:flex;align-items:center;gap:14px;min-width:0;flex:1 1 auto}
#xbw-console-overlay .xbw-console-brand-text{min-width:0}
#xbw-console-overlay .xbw-console-emblem{flex:0 0 auto;display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:radial-gradient(circle at 50% 46%, var(--xbw-work-glow) 0%, transparent 70%);pointer-events:none}
#xbw-console-overlay .xbw-console-emblem.is-emblem-missing{display:none}
#xbw-console-overlay .xbw-console-emblem img{display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 4px 8px rgba(0, 0, 0, .7)) drop-shadow(0 0 10px var(--xbw-work-glow))}
#xbw-console-overlay .xbw-console-kicker{color:var(--xbw-gold);letter-spacing:3px}
#xbw-console-overlay .xbw-console-header h3{color:#fcf5e6;overflow-wrap:anywhere}
#xbw-console-overlay .xbw-console-header p{overflow-wrap:anywhere}
#xbw-console-overlay .xbw-console-close{border-color:rgba(232, 207, 151, .26);background:linear-gradient(180deg, #26212f 0%, #15131c 100%);box-shadow:inset 0 1px 0 rgba(255, 240, 214, .1), 0 2px 6px rgba(0, 0, 0, .45)}
#xbw-console-overlay .xbw-console-close:hover{border-color:var(--xbw-work-accent);box-shadow:inset 0 1px 0 rgba(255, 240, 214, .14), 0 0 12px -3px var(--xbw-work-glow)}
#xbw-console-overlay .xbw-console-close:focus-visible{outline:2px solid var(--xbw-work-accent);outline-offset:2px}
#xbw-console-overlay .xbw-console-panel,#xbw-console-overlay .xbw-vis-section,#xbw-console-overlay .xbw-vis-hero,#xbw-console-overlay .xbw-worldbook-row{border-color:rgba(232, 207, 151, .16);background-image:linear-gradient(180deg, rgba(36, 32, 46, .48) 0%, rgba(16, 14, 22, .12) 100%);box-shadow:inset 0 1px 0 rgba(255, 240, 214, .055), 0 12px 24px -18px rgba(0, 0, 0, .85)}
#xbw-console-overlay .xbw-worldbook-row:hover,#xbw-console-overlay .xbw-vis-card:hover{border-color:rgba(232, 207, 151, .38)}
#xbw-console-overlay .xbw-vis-card{border-color:rgba(232, 207, 151, .15);background:linear-gradient(180deg, #15131e 0%, #0c0b12 100%);box-shadow:inset 0 1px 0 rgba(255, 240, 214, .04), 0 6px 16px -12px rgba(0, 0, 0, .75)}
#xbw-console-overlay .xbw-stat{border-color:rgba(0, 0, 0, .5);background:linear-gradient(180deg, rgba(12, 11, 18, .92) 0%, rgba(22, 20, 30, .88) 100%);box-shadow:inset 0 1px 2px rgba(0, 0, 0, .6), inset 0 -1px 0 rgba(255, 240, 214, .04)}
#xbw-console-overlay .xbw-console-modal input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="file"]):not([type="button"]):not([type="submit"]),#xbw-console-overlay .xbw-console-modal textarea{appearance:none;-webkit-appearance:none;width:100%;min-width:0;min-height:36px;margin:0;background-color:rgba(10, 15, 26, .88) !important;background-image:none !important;color:#eef4ff !important;-webkit-text-fill-color:#eef4ff;border:1px solid rgba(138, 174, 224, .28) !important;border-radius:10px;padding:8px 11px;box-shadow:inset 0 1px 2px rgba(0, 0, 0, .62), inset 0 -1px 0 rgba(255, 240, 214, .04);outline:none}
#xbw-console-overlay .xbw-console-modal select{background-color:rgba(10, 15, 26, .88) !important;color:#eef4ff !important;border:1px solid rgba(138, 174, 224, .28) !important;border-radius:10px;box-shadow:inset 0 1px 2px rgba(0, 0, 0, .62), inset 0 -1px 0 rgba(255, 240, 214, .04)}
#xbw-console-overlay .xbw-console-modal input::placeholder,#xbw-console-overlay .xbw-console-modal textarea::placeholder{color:rgba(186, 204, 232, .52) !important;-webkit-text-fill-color:rgba(186, 204, 232, .52);opacity:1}
#xbw-console-overlay .xbw-console-modal input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="file"]):not([type="button"]):not([type="submit"]):focus,#xbw-console-overlay .xbw-console-modal textarea:focus,#xbw-console-overlay .xbw-console-modal select:focus{border-color:var(--xbw-work-accent) !important;background-color:rgba(14, 20, 34, .94) !important;box-shadow:inset 0 1px 2px rgba(0, 0, 0, .6), 0 0 0 3px var(--xbw-work-glow) !important}
#xbw-console-overlay .xbw-console-button{box-shadow:inset 0 1px 0 rgba(255, 240, 214, .08), 0 2px 6px rgba(0, 0, 0, .4)}
#xbw-console-overlay .xbw-console-button:hover{box-shadow:inset 0 1px 0 rgba(255, 240, 214, .12), 0 4px 12px rgba(0, 0, 0, .45), 0 0 12px -4px var(--xbw-work-glow)}
#xbw-console-overlay .xbw-console-button:active{box-shadow:inset 0 2px 5px rgba(0, 0, 0, .6)}
#xbw-console-overlay .xbw-console-button:focus-visible{outline-color:var(--xbw-work-accent)}
#xbw-console-overlay .xbw-mode-row .xbw-console-button{box-shadow:none}
@media (max-width:720px){.xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]) .xbw-status-location-wrap,.custom-xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]) .custom-xbw-status-location-wrap{flex:1 1 auto;width:100%}
.xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]) .xbw-status-world-meta,.custom-xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]) .custom-xbw-status-world-meta{display:grid;grid-template-columns:minmax(0, 1fr) auto;width:100%;margin-left:0;justify-content:stretch}
.xbw-status-emblem,.custom-xbw-status-emblem{width:26px;height:26px;margin:-2px 0 -2px -2px}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-status-content,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-status-content,.xbw-status-role-view,.custom-xbw-status-role-view{gap:8px}
.xbw-status-subtab,.custom-xbw-status-subtab{min-height:32px;padding:5px 8px;font-size:12px}
.xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-status-content > .xbw-status-role-view,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-status-content > .custom-xbw-status-role-view,.xbw-status-root[data-xbw-layout="v3"].has-custom-bg .xbw-status-status-content > .xbw-status-role-view,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg .custom-xbw-status-status-content > .custom-xbw-status-role-view{background:transparent;backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:none}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-section h4,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-section h4{padding-left:20px}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-section h4::before,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-section h4::before{left:9px}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-tab.is-active,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-tab.is-active{transform:none}
.xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-topbar,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-topbar,.xbw-status-root[data-xbw-layout="v3"].has-custom-bg .xbw-status-topbar,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg .custom-xbw-status-topbar,.xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-footer,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-footer,.xbw-status-root[data-xbw-layout="v3"].has-custom-bg .xbw-status-footer,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg .custom-xbw-status-footer{background:rgba(11, 10, 16, .68);backdrop-filter:none;-webkit-backdrop-filter:none}
.xbw-status-root[data-xbw-layout="v3"].has-portrait .xbw-status-section,.custom-xbw-status-root[data-xbw-layout="v3"].has-portrait .custom-xbw-status-section{background:rgba(15, 13, 22, .48);backdrop-filter:none;-webkit-backdrop-filter:none}
.xbw-status-portrait-image,.custom-xbw-status-portrait-image{object-position:50% 10%}
.xbw-status-root[data-xbw-layout="v3"].has-custom-bg:not(.has-portrait) .xbw-status-section,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg:not(.has-portrait) .custom-xbw-status-section{background:rgba(16, 14, 23, .62);backdrop-filter:none;-webkit-backdrop-filter:none}
.xbw-status-root[data-xbw-layout="v3"].has-custom-bg .xbw-status-current,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg .custom-xbw-status-current,.xbw-status-root[data-xbw-layout="v3"].has-custom-bg .xbw-status-metric,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg .custom-xbw-status-metric,.xbw-status-root[data-xbw-layout="v3"].has-custom-bg .xbw-status-relation-rail,.custom-xbw-status-root[data-xbw-layout="v3"].has-custom-bg .custom-xbw-status-relation-rail{backdrop-filter:none;-webkit-backdrop-filter:none}
#xbw-console-overlay .xbw-console-brand{gap:10px}
#xbw-console-overlay .xbw-console-emblem{width:40px;height:40px}
}
@media (prefers-reduced-motion:reduce){.xbw-status-root[data-xbw-layout="v3"] .xbw-status-quick-button,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-quick-button,.xbw-status-root[data-xbw-layout="v3"] .xbw-status-chip,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-chip,.xbw-status-root[data-xbw-layout="v3"] .xbw-status-tab,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-tab,.xbw-status-root[data-xbw-layout="v3"] .xbw-status-tab::before,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-tab::before,.xbw-status-collapse-chevron,.custom-xbw-status-collapse-chevron,.xbw-status-subtab,.custom-xbw-status-subtab{transition:none}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-topbar .xbw-status-quick-button:hover,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-topbar .custom-xbw-status-quick-button:hover,.xbw-status-root[data-xbw-layout="v3"] .xbw-status-tab.is-active,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-tab.is-active{transform:none}
}
/* v0.19.0 Package A / B / D */
@keyframes xbwPortraitFadeIn{from{opacity:0;transform:scale(1.015)}to{opacity:1;transform:scale(1)}}
@keyframes xbwPortraitFadeOut{from{opacity:1}to{opacity:0}}
@keyframes xbwSheetSlideUp{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:translateY(0)}}
@keyframes xbwPopoverPop{from{opacity:0;transform:translateY(6px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}
@keyframes xbwBadgePulse{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}
.xbw-status-portrait-image,.custom-xbw-status-portrait-image{transition:opacity .26s ease;will-change:opacity}
[data-ui-visible]>[data-field="portraitStage"]>img[data-xbw-half="true"]{object-fit:contain;object-position:center;filter:none}
[data-ui-visible="true"]>[data-field="portraitStage"]>img[data-xbw-half="true"]{width:auto;height:auto;max-width:100%;bottom:var(--xbw-status-footer-height,0px);max-height:calc(100% - var(--xbw-status-footer-height,0px));margin:auto;mask-image:linear-gradient(90deg,transparent,#000 8% 92%,transparent),linear-gradient(0deg,transparent,#000 5% 95%,transparent);mask-composite:intersect}
[data-ui-visible]:not(.has-custom-bg,.custom-has-custom-bg)>[data-field="portraitStage"]:has(>img[data-field="portrait"][data-xbw-half="true"])::before{content:"";position:absolute;inset:-24px;background:var(--xbw-portrait-edge,none) center/cover no-repeat;filter:blur(20px) brightness(.64);pointer-events:none}
.xbw-status-portrait-image.char-portrait-layer-prev,.xbw-status-portrait-image.custom-char-portrait-layer-prev,.custom-xbw-status-portrait-image.char-portrait-layer-prev,.custom-xbw-status-portrait-image.custom-char-portrait-layer-prev{position:absolute;inset:0;z-index:1;pointer-events:none;opacity:1}
.xbw-status-portrait-image.char-portrait-layer-prev.is-fading-out,.xbw-status-portrait-image.custom-char-portrait-layer-prev.is-fading-out,.custom-xbw-status-portrait-image.char-portrait-layer-prev.is-fading-out,.custom-xbw-status-portrait-image.custom-char-portrait-layer-prev.is-fading-out{opacity:0;animation:xbwPortraitFadeOut .26s ease forwards}
.xbw-status-portrait-image.char-portrait-layer,.xbw-status-portrait-image.custom-char-portrait-layer,.custom-xbw-status-portrait-image.char-portrait-layer,.custom-xbw-status-portrait-image.custom-char-portrait-layer{position:absolute;inset:0;z-index:2}
.xbw-status-portrait-image.char-portrait-layer.is-crossfade-in,.xbw-status-portrait-image.custom-char-portrait-layer.is-crossfade-in,.custom-xbw-status-portrait-image.char-portrait-layer.is-crossfade-in,.custom-xbw-status-portrait-image.custom-char-portrait-layer.is-crossfade-in{animation:xbwPortraitFadeIn .24s ease}
.xbw-status-shell[data-xbw-custom-height="true"],.xbw-status-root[data-xbw-custom-height="true"],.custom-xbw-status-root[data-xbw-custom-height="true"]{--xbw-status-expanded-h:var(--xbw-portrait-height,min(86dvh,860px))}
.xbw-status-root[data-xbw-layout="v3"][data-xbw-custom-height="true"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"]),.custom-xbw-status-root[data-xbw-layout="v3"][data-xbw-custom-height="true"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"]){height:var(--xbw-portrait-height);max-height:none}
.xbw-status-time-wrap,.custom-xbw-status-time-wrap{display:inline-flex;align-items:center;gap:4px;min-width:0;max-width:100%}
.xbw-status-dock-btn,.custom-xbw-status-dock-btn{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:4px}
.xbw-status-dock-btn.is-active,.custom-xbw-status-dock-btn.is-active{border-color:var(--xbw-work-accent,#e8cf97);background:linear-gradient(180deg,#342840 0%,#1f1828 100%);color:#fffaf0}
.xbw-status-dock-badge,.custom-xbw-status-dock-badge{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:#e11d48;color:#fff;font-size:10px;font-weight:800;line-height:1;font-variant-numeric:tabular-nums;animation:xbwBadgePulse 2.2s ease infinite}
.xbw-status-dock-badge[hidden],.custom-xbw-status-dock-badge[hidden]{display:none!important}
.xbw-status-affection-head,.custom-xbw-status-affection-head{display:inline-flex;align-items:center;gap:4px}
.xbw-micro-edit-btn,.custom-xbw-micro-edit-btn,.xbw-help-btn,.custom-xbw-help-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;min-width:20px;min-height:20px;padding:0;margin:0;border:1px solid rgba(232,207,151,.28);border-radius:999px;background:rgba(24,21,34,.82);color:#e9d5ff;font:700 10.5px/1 inherit;cursor:pointer;flex:0 0 auto;transition:border-color .15s ease,background .15s ease,color .15s ease}
.xbw-help-btn,.custom-xbw-help-btn{border-color:rgba(125,211,252,.36);color:#bae6fd}
.xbw-status-root[data-xbw-historical="true"] .xbw-micro-edit-btn,.custom-xbw-status-root[data-xbw-historical="true"] .xbw-micro-edit-btn,.xbw-status-root[data-xbw-historical="true"] .xbw-log-del-btn{display:none!important}
.xbw-log-item-head,.custom-xbw-log-item-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.xbw-log-del-btn,.custom-xbw-log-del-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;min-width:22px;min-height:22px;padding:2px 6px;border:1px solid rgba(251,113,133,.36);border-radius:5px;background:rgba(88,18,38,.45);color:#fecdd3;font:700 10.5px/1 inherit;cursor:pointer}
.xbw-status-footer-aux,.custom-xbw-status-footer-aux{position:relative;z-index:4;flex:0 0 auto;display:flex;align-items:center;justify-content:flex-end;gap:6px;padding:5px 10px;border-top:1px solid rgba(232,207,151,.14);background:rgba(11,10,16,.62)}
.xbw-status-footer-aux[hidden],.custom-xbw-status-footer-aux[hidden]{display:none!important}
.xbw-status-root[data-xbw-collapsed="true"] .xbw-status-footer-aux,.xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-footer-aux,.custom-xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-footer-aux,.xbw-status-root[data-ui-visible="false"] .xbw-status-footer-aux,.custom-xbw-status-root[data-ui-visible="false"] .custom-xbw-status-footer-aux{display:none!important}
.xbw-status-options-pill,.custom-xbw-status-options-pill{position:relative;appearance:none;display:inline-flex;align-items:center;gap:6px;min-height:30px;padding:4px 11px;border:1px solid rgba(232,207,151,.34);border-radius:999px;background:linear-gradient(135deg,rgba(44,29,58,.92) 0%,rgba(22,19,32,.92) 100%);color:#fbf3e2;font:700 11.5px/1.1 inherit;cursor:pointer;white-space:nowrap}
.xbw-status-options-pill[hidden],.custom-xbw-status-options-pill[hidden]{display:none!important}
.xbw-status-options-pill .xbw-status-options-count,.custom-xbw-status-options-pill .custom-xbw-status-options-count{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:rgba(192,132,252,.28);color:#f3e8ff;font-size:10.5px;font-weight:800;font-variant-numeric:tabular-nums}
.xbw-opt-drawer-list{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;min-width:0;max-width:100%}
.xbw-opt-card{display:flex;align-items:center;justify-content:space-between;gap:10px;min-width:0;max-width:100%;min-height:48px;padding:10px 12px;border:1px solid rgba(232,207,151,.18);border-radius:10px;background:rgba(15,14,22,.88)}
.xbw-opt-card-main{display:flex;align-items:flex-start;gap:9px;min-width:0;flex:1 1 auto}
.xbw-opt-num{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;min-width:24px;border-radius:999px;border:1px solid rgba(192,132,252,.42);background:rgba(52,32,74,.78);color:#f3e8ff;font-size:11.5px;font-weight:800;font-variant-numeric:tabular-nums;margin-top:1px}
.xbw-opt-text,.custom-xbw-opt-text{flex:1 1 auto;min-width:0;font-size:13px;line-height:1.45;color:#f5f2fb;overflow-wrap:anywhere}
.xbw-opt-actions,.custom-xbw-opt-actions{display:inline-flex;align-items:center;gap:6px;flex:0 0 auto}
.xbw-opt-btn,.custom-xbw-opt-btn{appearance:none;min-height:36px;padding:6px 12px;border:1px solid rgba(192,132,252,.4);border-radius:8px;background:rgba(36,24,52,.84);color:#f3e8ff;font:700 12px/1.2 inherit;cursor:pointer;white-space:nowrap;transition:border-color .15s ease,background .15s ease,color .15s ease}
.xbw-opt-btn.is-appended,.custom-xbw-opt-btn.is-appended{border-color:rgba(125,211,252,.65);background:rgba(14,58,84,.88);color:#e0f2fe}
.xbw-opt-btn.is-send,.custom-xbw-opt-btn.is-send{border-color:rgba(61,220,151,.55);background:linear-gradient(135deg,#115e4b 0%,#0f766e 100%);color:#ecfdf5}
#xbw-console-overlay.is-options-drawer .xbw-console-modal{width:min(620px,95vw)}
#xbw-console-overlay .xbw-opt-drawer-status{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;min-width:0;max-width:100%;padding:9px 12px;border:1px solid rgba(139,130,170,.24);border-radius:10px;background:rgba(14,15,24,.88)}
#xbw-console-overlay .xbw-opt-drawer-feedback{padding:8px 12px;border-radius:9px;border:1px solid rgba(61,220,151,.42);background:rgba(13,42,32,.84);color:#bbf7d0;font-size:12px;line-height:1.4}
#xbw-console-overlay .xbw-opt-drawer-feedback[hidden]{display:none}
#xbw-console-overlay .xbw-opt-drawer-disabled{display:grid;gap:10px;justify-items:start;padding:14px;border:1px dashed rgba(251,191,36,.42);border-radius:10px;background:rgba(36,26,12,.45);color:#fde68a;font-size:13px;line-height:1.55}
#xbw-statusbar-float{position:fixed;left:16px;bottom:18px;z-index:2147482950;width:min(340px,calc(100vw - 16px));border:1px solid rgba(232,207,151,.36);border-radius:12px;background:rgba(14,13,20,.92);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#f5f1f8;box-shadow:0 16px 40px rgba(0,0,0,.58);font:12.5px/1.4 "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;overflow:hidden;touch-action:none}
#xbw-statusbar-float *{box-sizing:border-box;text-shadow:none!important}
#xbw-statusbar-float.is-collapsed{width:auto;max-width:calc(100vw - 16px);border-radius:999px}
#xbw-statusbar-float .xbw-float-drag-handle{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;background:linear-gradient(180deg,rgba(35,30,46,.95),rgba(18,16,26,.95));border-bottom:1px solid rgba(232,207,151,.18);cursor:grab;user-select:none}
#xbw-statusbar-float.is-collapsed .xbw-float-drag-handle{border-bottom:0;padding:6px 12px}
#xbw-statusbar-float .xbw-float-title{display:inline-flex;align-items:center;gap:6px;min-width:0;font-weight:700;color:#fbf3e2}
#xbw-statusbar-float .xbw-float-title span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#xbw-statusbar-float .xbw-float-dot{width:8px;height:8px;border-radius:50%;background:var(--xbw-work-accent,#3ddc97);box-shadow:0 0 8px var(--xbw-work-glow,rgba(61,220,151,.4));flex:0 0 auto}
#xbw-statusbar-float .xbw-float-body{display:grid;gap:6px;padding:8px 10px}
#xbw-statusbar-float.is-collapsed .xbw-float-body{display:none}
#xbw-statusbar-float .xbw-float-meta{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11.5px;color:#cbd5e1}
#xbw-statusbar-float .xbw-float-party{font-size:11.5px;color:#e9d5ff;overflow-wrap:anywhere}
#xbw-statusbar-float .xbw-float-actions{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
#xbw-statusbar-float .xbw-float-btn,#xbw-wb-float-monitor .xbw-float-btn{appearance:none;min-height:26px;padding:3px 8px;border:1px solid rgba(232,207,151,.28);border-radius:6px;background:rgba(28,24,38,.88);color:#f3e8ff;font:700 11px/1.2 inherit;cursor:pointer;white-space:nowrap}
#xbw-wb-float-monitor .xbw-float-head-btns{display:flex;align-items:center;gap:5px;flex:0 0 auto}
#xbw-wb-float-monitor{position:fixed;right:16px;bottom:18px;z-index:2147482960;width:min(350px,calc(100vw - 16px));border:1px solid rgba(61,220,151,.36);border-radius:12px;background:rgba(12,14,22,.94);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#eef2ff;box-shadow:0 18px 46px rgba(0,0,0,.62);font:12.5px/1.4 "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;overflow:hidden}
#xbw-wb-float-monitor *{box-sizing:border-box;text-shadow:none!important}
#xbw-wb-float-monitor .xbw-wb-mon-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-bottom:1px solid rgba(61,220,151,.2);background:linear-gradient(180deg,rgba(16,38,34,.92),rgba(12,14,22,.95));cursor:grab;user-select:none}
#xbw-wb-float-monitor .xbw-wb-mon-body{display:grid;gap:7px;padding:9px 10px}
#xbw-wb-float-monitor .xbw-wb-mon-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
#xbw-wb-float-monitor .xbw-wb-mon-stat{padding:6px 8px;border:1px solid rgba(139,130,170,.22);border-radius:7px;background:rgba(20,22,34,.84)}
#xbw-wb-float-monitor .xbw-wb-mon-stat span{display:block;font-size:10.5px;color:#9da5bc}
#xbw-wb-float-monitor .xbw-wb-mon-stat strong{display:block;font-size:13px;color:#a7f3d0;font-variant-numeric:tabular-nums}
#xbw-wb-float-monitor .xbw-wb-mon-chips{display:flex;flex-wrap:wrap;gap:5px;max-height:120px;overflow-y:auto}
#xbw-wb-float-monitor .xbw-wb-mon-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:999px;border:1px solid rgba(61,220,151,.34);background:rgba(14,48,38,.72);color:#d1fae5;font-size:11px}
#xbw-wb-float-monitor .xbw-wb-mon-chip.is-perm{border-color:rgba(251,191,36,.5);background:rgba(56,36,12,.8);color:#fde68a}
#xbw-wb-float-monitor .xbw-wb-mon-chip.is-sticky{border-color:rgba(192,132,252,.45);background:rgba(46,24,68,.75);color:#e9d5ff}
#xbw-console-overlay .xbw-wb-star-btn{appearance:none;min-height:30px;padding:4px 8px;border:1px solid rgba(251,191,36,.32);border-radius:6px;background:rgba(24,20,14,.78);color:#cbd5e1;font:700 12px/1 inherit;cursor:pointer}
#xbw-console-overlay .xbw-wb-star-btn.is-starred{border-color:#fbbf24;background:rgba(120,53,15,.72);color:#fde047}
#xbw-console-overlay .xbw-plot-undo-banner,#xbw-console-overlay .xbw-plot-trans-banner{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 12px;border-radius:10px;border:1px solid rgba(251,191,36,.48);background:linear-gradient(135deg,rgba(54,36,14,.84),rgba(24,20,34,.9));color:#fef3c7}
#xbw-console-overlay .xbw-plot-trans-banner{border-color:rgba(56,189,248,.46);background:linear-gradient(135deg,rgba(12,42,64,.84),rgba(18,22,36,.9));color:#e0f2fe}
#xbw-console-overlay .xbw-vis-progress-wrap{display:grid;gap:6px;padding:10px 12px;border:1px solid rgba(139,130,170,.24);border-radius:10px;background:#0c0e17}
#xbw-console-overlay #xbw-portrait-cache-progress{width:100%;height:10px;border-radius:999px;accent-color:#3ddc97;background:#1b1e2e}
.xbw-status-log-head,.custom-xbw-status-log-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
#xbw-wb-float-monitor .xbw-wb-mon-list{font-size:11.5px;color:#cbd5e1;line-height:1.4}
#xbw-wb-float-monitor .xbw-console-button{min-height:26px;padding:3px 9px;font-size:11px;border-radius:6px}
#xbw-wb-float-monitor .xbw-console-close{width:26px;height:26px;font-size:16px;border-radius:7px}
#xbw-micro-edit-popover,#xbw-help-popover{position:fixed;z-index:2147483060;width:min(320px,calc(100vw - 20px));padding:12px;border:1px solid rgba(232,207,151,.36);border-radius:11px;background:rgba(15,14,22,.96);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#f5f1f8;box-shadow:0 18px 48px rgba(0,0,0,.68);font:12.5px/1.45 "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;animation:xbwPopoverPop .16s ease}
#xbw-micro-edit-popover *,#xbw-help-popover *{box-sizing:border-box;text-shadow:none!important}
#xbw-micro-edit-popover .xbw-me-title,#xbw-help-popover .xbw-me-title{font-weight:800;color:#f6e7c8;margin-bottom:6px;display:flex;align-items:center;justify-content:space-between;gap:8px}
#xbw-micro-edit-popover input{width:100%;min-height:36px;padding:7px 10px;border:1px solid rgba(138,174,224,.34);border-radius:8px;background:#0b0d15;color:#f5f1f8;font:13px/1.3 inherit;margin-bottom:8px}
#xbw-micro-edit-popover .xbw-me-actions{display:flex;justify-content:flex-end;gap:6px}
#xbw-micro-edit-popover .xbw-console-button,#xbw-help-popover .xbw-console-button{min-height:32px;padding:5px 12px;font-size:12px}
@media (hover:hover){
.xbw-micro-edit-btn:hover,.custom-xbw-micro-edit-btn:hover{border-color:var(--xbw-work-accent,#e8cf97);background:rgba(52,38,72,.9);color:#fff}
.xbw-help-btn:hover,.custom-xbw-help-btn:hover{border-color:#7dd3fc;background:rgba(16,52,78,.9);color:#fff}
.xbw-status-options-pill:hover,.custom-xbw-status-options-pill:hover{border-color:var(--xbw-work-accent,#e8cf97);color:#fff}
.xbw-opt-btn:hover,.custom-xbw-opt-btn:hover{border-color:#d8b4fe;background:rgba(66,38,98,.92);color:#fff}
.xbw-opt-btn.is-send:hover,.custom-xbw-opt-btn.is-send:hover{border-color:#3ddc97;background:linear-gradient(135deg,#157a60 0%,#148f85 100%);color:#fff}
#xbw-statusbar-float .xbw-float-btn:hover,#xbw-wb-float-monitor .xbw-float-btn:hover{border-color:var(--xbw-work-accent,#e8cf97);color:#fff}
#xbw-console-overlay .xbw-wb-star-btn:hover{border-color:#fbbf24;color:#fde68a}
}
@media (hover:none) and (pointer:coarse){
.xbw-console-overlay,.xbw-status-ui-toggle,.custom-xbw-status-ui-toggle,.xbw-status-root.has-portrait .xbw-status-scroll>*,.xbw-status-root.has-portrait .xbw-status-status-content>*,.xbw-status-root.has-custom-bg .xbw-status-topbar,.xbw-status-root.has-custom-bg .xbw-status-relation-rail,.xbw-status-root.has-custom-bg .xbw-status-current,.xbw-status-root.has-custom-bg .xbw-status-metric,.xbw-status-root.has-custom-bg .xbw-status-section,.xbw-status-root.has-custom-bg .xbw-status-footer,#xbw-image-lightbox,#xbw-image-lightbox .xbw-lb-nav,#xbw-statusbar-float,#xbw-wb-float-monitor,#xbw-micro-edit-popover,#xbw-help-popover,#xbw-console-overlay .xbw-vis-tag,#xbw-console-overlay .xbw-vis-bg-preview-hud{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
.xbw-console-overlay{background:rgba(5,6,12,.9)}
#xbw-statusbar-float,#xbw-wb-float-monitor,#xbw-micro-edit-popover,#xbw-help-popover{background:rgba(13,12,20,.97)}
.xbw-status-root.has-portrait .xbw-status-status-content > .xbw-status-role-view,.custom-xbw-status-root.has-portrait .custom-xbw-status-status-content > .custom-xbw-status-role-view{background:transparent!important}
.xbw-status-root.has-portrait .xbw-status-current,.xbw-status-root.has-portrait .xbw-status-section,.xbw-status-root.has-portrait .xbw-status-metric,.custom-xbw-status-root.has-portrait .custom-xbw-status-current,.custom-xbw-status-root.has-portrait .custom-xbw-status-section,.custom-xbw-status-root.has-portrait .custom-xbw-status-metric{background:rgba(16,14,24,.5)}
.xbw-status-root.has-custom-bg:not(.has-portrait) .xbw-status-section,.custom-xbw-status-root.has-custom-bg:not(.has-portrait) .custom-xbw-status-section{background:rgba(15,14,22,.64)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-topbar .xbw-status-quick-button:hover,.xbw-status-root[data-xbw-layout="v3"] .xbw-status-tab:hover{transform:none}
}
@media (max-width:560px){
#xbw-console-overlay{align-items:flex-end;padding:0}
#xbw-console-overlay .xbw-console-modal,#xbw-console-overlay.is-options-drawer .xbw-console-modal{width:100vw;max-width:100vw;max-height:84dvh;padding-bottom:max(8px,env(safe-area-inset-bottom,0px));border-radius:16px 16px 0 0;border-bottom:0;animation:xbwSheetSlideUp .22s cubic-bezier(.22,1,.36,1)}
}
@media (max-width:440px){
.xbw-status-root[data-xbw-layout="v3"],.custom-xbw-status-root[data-xbw-layout="v3"],.xbw-status-shell{--xbw-status-expanded-h:min(65vh,520px);--xbw-status-expanded-h:min(65dvh,520px)}
.xbw-status-root[data-xbw-layout="v3"][data-xbw-custom-height="true"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"]),.custom-xbw-status-root[data-xbw-layout="v3"][data-xbw-custom-height="true"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"]){height:min(var(--xbw-portrait-height,520px),65dvh);max-height:min(65dvh,520px)}
.xbw-status-shell[data-xbw-custom-height="true"]{--xbw-status-expanded-h:min(var(--xbw-portrait-height,520px),65dvh)}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-topbar,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-topbar{padding:7px 9px;gap:6px}
.xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"])>.xbw-status-topbar,.custom-xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]):not([data-ui-visible="false"])>.custom-xbw-status-topbar{padding:7px 9px 6px;gap:5px}
.xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]) .xbw-status-world-meta,.custom-xbw-status-root[data-xbw-layout="v3"]:not([data-xbw-collapsed="true"]) .custom-xbw-status-world-meta{padding-top:5px;gap:5px 7px}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-location,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-location{font-size:13px;line-height:1.38}
.xbw-status-root:not([data-xbw-collapsed="true"]) .xbw-status-quick-actions,.custom-xbw-status-root:not([data-xbw-collapsed="true"]) .custom-xbw-status-quick-actions{display:flex;align-items:stretch;gap:5px;width:100%}
.xbw-status-root:not([data-xbw-collapsed="true"]) .xbw-status-quick-actions .xbw-status-quick-button,.custom-xbw-status-root:not([data-xbw-collapsed="true"]) .custom-xbw-status-quick-actions .custom-xbw-status-quick-button{flex:1 1 0;min-width:0;min-height:44px;padding:4px 3px;font-size:10.5px;white-space:nowrap;justify-content:center}
.xbw-status-root:not([data-xbw-collapsed="true"]) .xbw-status-quick-actions [data-xbw-status-action="open-phone"],.custom-xbw-status-root:not([data-xbw-collapsed="true"]) .custom-xbw-status-quick-actions [data-xbw-status-action="open-phone"],.xbw-status-root:not([data-xbw-collapsed="true"]) .xbw-status-quick-actions [data-xbw-status-action="toggle-collapse"],.custom-xbw-status-root:not([data-xbw-collapsed="true"]) .custom-xbw-status-quick-actions [data-xbw-status-action="toggle-collapse"]{flex:.82 1 0}
.xbw-status-root:not([data-xbw-collapsed="true"]) .xbw-status-quick-actions [data-xbw-status-action="open-visuals"],.custom-xbw-status-root:not([data-xbw-collapsed="true"]) .custom-xbw-status-quick-actions [data-xbw-status-action="open-visuals"]{flex:1.06 1 0}
.xbw-status-root:not([data-xbw-collapsed="true"]) .xbw-status-quick-actions [data-xbw-status-action="toggle-ui"],.custom-xbw-status-root:not([data-xbw-collapsed="true"]) .custom-xbw-status-quick-actions [data-xbw-status-action="toggle-ui"]{flex:1.38 1 0;padding:4px 4px;font-size:10px}
.xbw-status-root[data-xbw-collapsed="true"] .xbw-status-quick-actions .xbw-status-quick-button,.custom-xbw-status-root[data-xbw-collapsed="true"] .custom-xbw-status-quick-actions .custom-xbw-status-quick-button{min-width:44px;min-height:44px}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-footer,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-footer{padding-bottom:max(0px,env(safe-area-inset-bottom,0px))}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-tab,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-tab{min-height:54px;padding:5px 4px;font-size:11.5px}
.xbw-status-role,.custom-xbw-status-role,.xbw-status-metric span,.custom-xbw-status-metric span,.xbw-status-detail span,.custom-xbw-status-detail span,.xbw-status-kv span,.custom-xbw-status-kv span{font-size:11px}
.xbw-status-detail strong,.custom-xbw-status-detail strong,.xbw-status-kv strong,.custom-xbw-status-kv strong,.xbw-status-quote,.custom-xbw-status-quote{font-size:13px}
.xbw-status-chip,.custom-xbw-status-chip,.xbw-status-subtab,.custom-xbw-status-subtab,.xbw-opt-btn,.custom-xbw-opt-btn,#xbw-console-overlay .xbw-console-button,#xbw-console-overlay .xbw-console-close,#xbw-statusbar-float .xbw-float-btn,#xbw-console-overlay .xbw-wb-star-btn{min-width:44px;min-height:44px}
.xbw-status-options-pill::after,.custom-xbw-status-options-pill::after{content:'';position:absolute;inset:-7px 0}
.xbw-micro-edit-btn,.custom-xbw-micro-edit-btn,.xbw-help-btn,.custom-xbw-help-btn{position:relative;min-width:24px;min-height:24px;width:24px;height:24px;padding:0}
.xbw-micro-edit-btn::after,.custom-xbw-micro-edit-btn::after,.xbw-help-btn::after,.custom-xbw-help-btn::after{content:'';position:absolute;inset:-10px}
.xbw-log-del-btn,.custom-xbw-log-del-btn{min-width:44px;min-height:44px;width:auto;height:auto;padding:4px 8px}
.xbw-opt-card{flex-direction:column;align-items:stretch}
.xbw-opt-actions,.custom-xbw-opt-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-pane,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-pane,.xbw-status-root[data-xbw-layout="v3"] .xbw-status-status-content,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-status-content,.xbw-status-role-view,.custom-xbw-status-role-view{gap:5px}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-pane,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-pane{padding:5px 8px}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-relation-rail,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-relation-rail{padding:3px 6px}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-chip,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-chip{position:relative;min-height:28px;padding:3px 8px;font-size:11px}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-chip::after,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-chip::after{content:'';position:absolute;inset:-6px 0}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-current,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-current{grid-template-columns:46px minmax(0,1fr);gap:3px 7px;min-height:0;padding:5px 8px;align-items:center}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-monogram,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-monogram{width:46px;height:50px;font-size:16px}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-current>div:not([class]),.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-current>div:not([class]){display:contents}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-name-row,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-name-row{grid-column:2;grid-row:1;align-self:center;gap:2px 4px}
.xbw-status-root[data-xbw-layout="v3"] [data-field="name"].xbw-status-name,.custom-xbw-status-root[data-xbw-layout="v3"] [data-field="name"].custom-xbw-status-name,.xbw-status-root[data-xbw-layout="v3"] [data-field="name"] .xbw-status-name,.custom-xbw-status-root[data-xbw-layout="v3"] [data-field="name"] .custom-xbw-status-name{font-size:16px;line-height:1.15}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-role,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-role{padding:1px 5px;font-size:9.5px;line-height:1.25}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-visual-button,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-visual-button{min-height:20px;padding:1px 6px;font-size:9.5px}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-subtitle,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-subtitle{grid-column:1/-1;margin-top:0;font-size:11px;line-height:1.25;-webkit-line-clamp:1}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-form-bar,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-form-bar{grid-column:1/-1;margin-top:0}
.xbw-status-root[data-xbw-layout="v3"] .xbw-form-capsule,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-form-capsule{flex-wrap:nowrap;max-width:100%;overflow-x:auto;scrollbar-width:none;gap:3px;padding:2px 4px;border-radius:14px}
.xbw-status-root[data-xbw-layout="v3"] .xbw-form-tag,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-form-tag{padding:0 2px;font-size:10px}
.xbw-status-root[data-xbw-layout="v3"] .xbw-form-pill,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-form-pill{flex:0 0 auto;min-height:24px;padding:3px 7px;gap:4px;font-size:10.5px}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-affection,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-affection{grid-column:1/-1;margin-top:0;padding:2px 8px}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-subtabs,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-subtabs{padding:2px}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-subtab,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-subtab{position:relative;min-height:24px;padding:2px 6px;font-size:11px}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-subtab::after,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-subtab::after{content:'';position:absolute;inset:-8px 0}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-chip-badge,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-chip-badge{flex-wrap:nowrap;align-items:flex-start;gap:6px;padding:4px 8px;font-size:10.5px;line-height:1.25}
.xbw-status-root[data-xbw-layout="v3"] .xbw-status-chip-tag,.custom-xbw-status-root[data-xbw-layout="v3"] .custom-xbw-status-chip-tag{flex:0 0 auto;margin-top:1px;font-size:10px;padding:1px 6px}
}
@media (prefers-reduced-motion:reduce){
.xbw-status-portrait-image,.custom-xbw-status-portrait-image,.xbw-status-portrait-image.char-portrait-layer-prev.is-fading-out,.xbw-status-portrait-image.custom-char-portrait-layer-prev.is-fading-out,.custom-xbw-status-portrait-image.char-portrait-layer-prev.is-fading-out,.custom-xbw-status-portrait-image.custom-char-portrait-layer-prev.is-fading-out,.xbw-status-portrait-image.char-portrait-layer.is-crossfade-in,.xbw-status-portrait-image.custom-char-portrait-layer.is-crossfade-in,.custom-xbw-status-portrait-image.char-portrait-layer.is-crossfade-in,.custom-xbw-status-portrait-image.custom-char-portrait-layer.is-crossfade-in,.xbw-status-dock-badge,#xbw-console-overlay .xbw-console-modal,#xbw-micro-edit-popover,#xbw-help-popover{animation:none!important;transition:none!important}
}
`;

  const safeText = value => String(value ?? '');
  const $ = (root, selector) => root.querySelector(selector);
  const $$ = (root, selector) => [...root.querySelectorAll(selector)];
  let mvuHostBridgeInstalled = false;
  let mvuLifecycleListenersBound = false;

  function createFallbackStatData() {
    const data = {
      元数据: { schema版本: 3, 卡版本: '0.23.0', 身份锁定: false, 最后更新: '' },
      身份: {
        姓名: '',
        性别与代词: '男',
        年龄或外观年龄: 18,
        性格: '',
        种族或出身: '',
        语言口音与称呼偏好: '',
        身份来历: '原作世界本地人',
        阵营: '',
        生死状态: '存活',
        所在地点: chapterDefaultLocation('xb2', 1),
        当前目标: '',
        开局设定摘要: '',
        外观与衣着: { 外貌: '', 上装: '', 下装: '', 饰品: '', 其他: '' },
        已知信息: {},
        当前关系标签: {},
      },
      世界: {
        作品ID: 'xb2',
        大版本: '异度之刃2',
        小版本: '异度之刃2 / 1.0',
        章节号: 1,
        章节名: '第一章 相遇',
        地点: { id: '', 显示名: chapterDefaultLocation('xb2', 1) },
        时间点: '0001-01-01 08:00',
        模式: '主线',
      },
      剧情状态: {
        长期目标: '',
        当前事件: '',
        当前节点: '',
        下一节点: '',
        上一事件: '',
        上一节点: '',
        终止条件: '',
        章节可推进: false,
        章节推进依据: '',
        待处理事件: {},
        已完成角色事件: {},
        剧情触发器: {},
      },
      角色状态: {},
      持有: { 金钱: 1500, 硬通货: { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 10 }, 资产: {}, 装备: {}, 背包: {}, 素材: {}, _收支账本: [] },
      能力: { 能力条目: {}, 当前限制: {} },
      世界线: {
        原著主角处理模式: '存在且顶替',
        是否是原著主角: false,
        扮演原著主角ID: '',
        关键事件承担者: '玩家',
        已发生世界线变化: {},
      },
      控制: {
        详细角色上限: 3,
        自由模式: false,
        散落地点: {},
        自由探索模式: false,
        后日谈模式: false,
        世界书条目覆盖: {},
        手动固定详细角色: {},
        跨作品启用: true,
        兽形情欲启用: false,
      },
    };
    Object.defineProperty(data, '__xbwFallback', {
      value: true,
      enumerable: false,
      configurable: false,
      writable: false,
    });
    return data;
  }

  function cloneMvuData(value) {
    try {
      return JSON.parse(JSON.stringify(value));
    } catch {
      return value;
    }
  }

  function mvuComparableValue(value) {
    if (Array.isArray(value)) return value.map(item => mvuComparableValue(item));
    if (!value || typeof value !== 'object') return value;
    return Object.keys(value)
      .filter(key => key !== '__xbwFallback')
      .sort()
      .reduce((result, key) => {
        result[key] = mvuComparableValue(value[key]);
        return result;
      }, {});
  }

  function comparableMvuStatData(state) {
    const snapshot = cloneMvuData(state);
    if (!snapshot || typeof snapshot !== 'object') return snapshot;
    if (snapshot.元数据 && typeof snapshot.元数据 === 'object') {
      delete snapshot.元数据.最后更新;
    }
    return mvuComparableValue(snapshot);
  }

  function mvuStatDataEqual(left, right) {
    return JSON.stringify(comparableMvuStatData(left)) === JSON.stringify(comparableMvuStatData(right));
  }

  function reconcilePendingClimaxEvents(state, prevState = null, options = {}) {
    if (!state || typeof state !== 'object') return false;
    let changed = false;
    const settleReceipts = options?.settleReceipts === true;
    const plot = state.剧情状态 && typeof state.剧情状态 === 'object' && !Array.isArray(state.剧情状态)
      ? state.剧情状态
      : (state.剧情状态 = {});
    if (!plot.待处理事件 || typeof plot.待处理事件 !== 'object' || Array.isArray(plot.待处理事件)) {
      plot.待处理事件 = {};
      changed = true;
    }
    if (!plot.已完成角色事件 || typeof plot.已完成角色事件 !== 'object' || Array.isArray(plot.已完成角色事件)) {
      plot.已完成角色事件 = {};
      changed = true;
    }
    const pending = plot.待处理事件;
    const completedCharEvents = plot.已完成角色事件;
    const roles = state.角色状态 && typeof state.角色状态 === 'object' && !Array.isArray(state.角色状态)
      ? state.角色状态
      : {};
    const allowNonHuman = isNonHumanDesireEnabled(state);
    const settledRoleIds = new Set();
    const settledCharEventIds = new Set();
    const isMilestonePresent = record => !isUnavailableRole(record)
      && normalizePresenceValue(record.当前在场) === true && !record.即时状态?.据点待命;
    const eventAllowed = (id, record, eventKey) => isMilestonePresent(record)
      && (!eventKey.startsWith('des_') || !isDesireLockedForCharacter(id, record, characterProfileFor(id), allowNonHuman, state));

    // 1. Strip invalid, orphaned, completed, manually-lowered, or desire-locked queue entries
    Object.keys(pending).forEach(key => {
      if (key.startsWith(PENDING_CLIMAX_PREFIX)) {
        const roleId = key.slice(PENDING_CLIMAX_PREFIX.length);
        const record = roles[roleId];
        if (!roleId || roleId === PLAYER_CHARACTER_ID || !record || typeof record !== 'object' || Array.isArray(record)) {
          delete pending[key];
          changed = true;
          return;
        }
        const profile = characterProfileFor(roleId, record.显示名, record.名称);
        if (!isMilestonePresent(record) || isDesireLockedForCharacter(roleId, record, profile, allowNonHuman, state)) {
          delete pending[key];
          changed = true;
          return;
        }
        if (!settleReceipts && normalizeDesire(record.情欲度) < 100) {
          delete pending[key];
          changed = true;
        }
        return;
      }
      if (key.startsWith(PENDING_CHAR_EVENT_PREFIX)) {
        const rest = key.slice(PENDING_CHAR_EVENT_PREFIX.length);
        const sep = rest.indexOf('::');
        const roleId = sep > 0 ? rest.slice(0, sep) : '';
        const eventKey = sep > 0 ? rest.slice(sep + 2) : '';
        const record = roles[roleId];
        const doneKey = `${roleId}::${eventKey}`;
        if (
          !roleId
          || !eventKey
          || roleId === PLAYER_CHARACTER_ID
          || !record
          || typeof record !== 'object'
          || Array.isArray(record)
          || completedCharEvents[doneKey] === true
          || !isMilestonePresent(record)
        ) {
          delete pending[key];
          changed = true;
          return;
        }
        if (eventKey.startsWith('des_')) {
          const profile = characterProfileFor(roleId, record.显示名, record.名称);
          if (isDesireLockedForCharacter(roleId, record, profile, allowNonHuman, state)) {
            delete pending[key];
            changed = true;
            return;
          }
        }
        if (!settleReceipts) {
          const defs = CHARACTER_EVENT_REGISTRY[roleId];
          const def = Array.isArray(defs) ? defs.find(item => item.key === eventKey) : null;
          if (def) {
            const score = def.metric === '情欲度'
              ? normalizeDesire(record.情欲度)
              : normalizeAffection(record.好感度);
            if (score < def.min) {
              delete pending[key];
              changed = true;
            }
          }
        }
      }
    });

    // 2. Settle climax receipts & enforce increase-only Desire when triggered right after VARIABLE_UPDATE_ENDED
    if (settleReceipts && prevState && typeof prevState === 'object') {
      const sumSexLogClimaxes = rec => {
        const logs = rec?.性爱日志;
        if (!logs || typeof logs !== 'object' || Array.isArray(logs)) return 0;
        return Object.entries(logs).reduce((acc, [logKey, item]) => {
          if (!logKey || logKey.startsWith('$') || !item || typeof item !== 'object') return acc;
          const n = Math.trunc(Number(item.高潮次数) || 0);
          return acc + (n > 0 ? n : 0);
        }, 0);
      };
      const prevPending = prevState.剧情状态?.待处理事件;
      if (prevPending && typeof prevPending === 'object' && !Array.isArray(prevPending)) {
        Object.keys(prevPending).forEach(key => {
          if (key.startsWith(PENDING_CHAR_EVENT_PREFIX)) {
            if (!Object.prototype.hasOwnProperty.call(pending, key)) {
              const rest = key.slice(PENDING_CHAR_EVENT_PREFIX.length);
              const sep = rest.indexOf('::');
              if (sep > 0) {
                const roleId = rest.slice(0, sep);
                if (!eventAllowed(roleId, roles[roleId], rest.slice(sep + 2))) return;
                const doneKey = rest;
                if (completedCharEvents[doneKey] !== true) {
                  completedCharEvents[doneKey] = true;
                  changed = true;
                }
                settledCharEventIds.add(doneKey);
              }
            }
            return;
          }
          if (!key.startsWith(PENDING_CLIMAX_PREFIX)) return;
          const roleId = key.slice(PENDING_CLIMAX_PREFIX.length);
          const record = roles[roleId];
          if (!roleId || roleId === PLAYER_CHARACTER_ID || !record || typeof record !== 'object' || Array.isArray(record)) return;
          const profile = characterProfileFor(roleId, record.显示名, record.名称);
          if (!isMilestonePresent(record) || isDesireLockedForCharacter(roleId, record, profile, allowNonHuman, state)) return;
          const receiptRemoved = !Object.prototype.hasOwnProperty.call(pending, key);
          const currentDesire = normalizeDesire(record.情欲度);
          const cooledByModel = !receiptRemoved && currentDesire <= 50;
          if (!receiptRemoved && !cooledByModel) return;
          if (cooledByModel) {
            delete pending[key];
            changed = true;
          }
          if (!record.私密档案 || typeof record.私密档案 !== 'object' || Array.isArray(record.私密档案)) {
            record.私密档案 = { 性爱经验: '', 持久痕迹: '', _总高潮次数: 0 };
          }
          const prevCount = Math.max(0, Math.trunc(Number(record.私密档案._总高潮次数) || 0));
          record.私密档案._总高潮次数 = Math.min(9999, prevCount + 1);
          const targetAfterglow = record.即时状态?.性爱进行中 === true ? 25 : 10;
          if (currentDesire > targetAfterglow) {
            record.情欲度 = targetAfterglow;
            record._情欲阶段 = desireStageFor(targetAfterglow).name;
          }
          settledRoleIds.add(roleId);
          changed = true;
        });
      }

      // 2b. Monotonic increase-only Desire enforcement (block non-climax drops)
      const prevRoles = prevState.角色状态 && typeof prevState.角色状态 === 'object' && !Array.isArray(prevState.角色状态)
        ? prevState.角色状态
        : {};
      Object.entries(roles).forEach(([roleId, record]) => {
        if (roleId === PLAYER_CHARACTER_ID || roleId.startsWith('$') || settledRoleIds.has(roleId)) return;
        if (!record || typeof record !== 'object' || Array.isArray(record)) return;
        const prevRecord = prevRoles[roleId];
        if (!prevRecord || typeof prevRecord !== 'object' || Array.isArray(prevRecord)) return;
        const profile = characterProfileFor(roleId, record.显示名, record.名称);
        if (!isMilestonePresent(record) || isDesireLockedForCharacter(roleId, record, profile, allowNonHuman, state)) return;
        const prevDesire = normalizeDesire(prevRecord.情欲度);
        const currDesire = normalizeDesire(record.情欲度);
        if (currDesire >= prevDesire) return;
        const logDelta = sumSexLogClimaxes(record) - sumSexLogClimaxes(prevRecord);
        const climaxTriggeredFromFull = prevDesire >= 100 && currDesire <= 50;
        if (logDelta > 0 || climaxTriggeredFromFull) {
          if (!record.私密档案 || typeof record.私密档案 !== 'object' || Array.isArray(record.私密档案)) {
            record.私密档案 = { 性爱经验: '', 持久痕迹: '', _总高潮次数: 0 };
          }
          const prevCount = Math.max(0, Math.trunc(Number(record.私密档案._总高潮次数) || 0));
          record.私密档案._总高潮次数 = Math.min(9999, prevCount + (logDelta > 0 ? logDelta : 1));
          const targetAfterglow = record.即时状态?.性爱进行中 === true ? 25 : 10;
          if (currDesire > targetAfterglow) {
            record.情欲度 = targetAfterglow;
            record._情欲阶段 = desireStageFor(targetAfterglow).name;
          }
          settledRoleIds.add(roleId);
          changed = true;
          return;
        }
        record.情欲度 = prevDesire;
        record._情欲阶段 = desireStageFor(prevDesire).name;
        changed = true;
      });
    }

    // 3. Detect newly reached 100 Desire on eligible characters and queue climax event
    Object.entries(roles).forEach(([roleId, record]) => {
      if (roleId === PLAYER_CHARACTER_ID || roleId.startsWith('$') || settledRoleIds.has(roleId)) return;
      if (!record || typeof record !== 'object' || Array.isArray(record)) return;
      const profile = characterProfileFor(roleId, record.显示名, record.名称);
      if (!isMilestonePresent(record) || isDesireLockedForCharacter(roleId, record, profile, allowNonHuman, state)) return;
      if (normalizeDesire(record.情欲度) >= 100) {
        const key = `${PENDING_CLIMAX_PREFIX}${roleId}`;
        const label = safeText(record.显示名 || record.名称 || roleId).trim() || roleId;
        if (pending[key] !== label) {
          pending[key] = label;
          changed = true;
        }
        if (record._情欲阶段 !== '高潮爆发') {
          record._情欲阶段 = '高潮爆发';
          changed = true;
        }
      }
    });

    // 4. Queue at most 1 uncompleted exclusive character milestone event per turn when no climax or char event is already queued
    const hasActiveClimaxOrCharEvent = Object.keys(pending).some(key => (
      key.startsWith(PENDING_CLIMAX_PREFIX) || key.startsWith(PENDING_CHAR_EVENT_PREFIX)
    ));
    if (!hasActiveClimaxOrCharEvent) {
      let queuedOne = false;
      Object.entries(roles).forEach(([roleId, record]) => {
        if (queuedOne || roleId === PLAYER_CHARACTER_ID || roleId.startsWith('$')) return;
        if (!isMilestonePresent(record)) return;
        const defs = CHARACTER_EVENT_REGISTRY[roleId];
        if (!Array.isArray(defs) || !defs.length) return;
        const profile = characterProfileFor(roleId, record.显示名, record.名称);
        const desireLocked = isDesireLockedForCharacter(roleId, record, profile, allowNonHuman, state);
        const label = safeText(record.显示名 || record.名称 || roleId).trim() || roleId;
        for (const def of defs) {
          const doneKey = `${roleId}::${def.key}`;
          if (completedCharEvents[doneKey] === true || settledCharEventIds.has(doneKey)) continue;
          if (def.metric === '情欲度' && desireLocked) continue;
          const score = def.metric === '情欲度'
            ? normalizeDesire(record.情欲度)
            : normalizeAffection(record.好感度);
          if (score >= def.min) {
            pending[`${PENDING_CHAR_EVENT_PREFIX}${doneKey}`] = `${label}·${def.title}`;
            changed = true;
            queuedOne = true;
            break;
          }
        }
      });
    }

    return changed;
  }

  function isFreeWorld(state) {
    return state?.控制?.自由模式 === true || state?.世界?.模式 === '自由模式';
  }

  function eraDisplayName(id, name, state) {
    // 阿德尔、雨果的两份资料没有主线互斥限制，显示时也要标注出处。
    if (!isFreeWorld(state) || !(ERA_VARIANT_BY_ID.has(id) || Object.hasOwn(FC_CAST, id)
      || /^(?:XB2|TORNA)-CHAR-(?:ADDAM|HUGO)-001$/.test(id))) return name;
    const tag = '（' + id.split('-')[0] + '）';
    return name.endsWith(tag) ? name : name + tag;
  }

  function syncFreeWorld(state) {
    if (!isFreeWorld(state)) return false;
    let changed = false;
    const control = state.控制 ??= {};
    const plot = state.剧情状态 ??= {};
    const world = state.世界 ??= {};
    const ensure = (obj, key, value) => {
      if (obj[key] !== value) { obj[key] = value; changed = true; }
    };
    ensure(world, '模式', '自由模式');
    ensure(control, '自由模式', true);
    ensure(control, '跨作品启用', true);
    ensure(control, '后日谈模式', false);
    ensure(control, '自由探索模式', false);
    ensure(plot, '章节可推进', false);
    ensure(plot, '章节推进依据', '');
    ensure(plot, '终止条件', '');
    for (const [id, rec] of Object.entries(state.角色状态 || {})) {
      if (!rec || typeof rec !== 'object') continue;
      if (syncArrivalHistory(rec, id, world)) changed = true;
      if (control.散落地点?.[id]) {
        if (!rec.所在地点 && !rec.当前在场) rec.所在地点 = control.散落地点[id];
        delete control.散落地点[id];
        changed = true;
      }
    }
    return changed;
  }

  function normalizeCommittedMvuState(state) {
    if (!state || typeof state !== 'object') return false;
    let changed = syncFreeWorld(state);
    const roles = state.角色状态;
    if (roles && typeof roles === 'object' && !Array.isArray(roles)) {
      if (Object.prototype.hasOwnProperty.call(roles, PLAYER_CHARACTER_ID)) {
        delete roles[PLAYER_CHARACTER_ID];
        changed = true;
      }
      Object.entries(roles).forEach(([id, record]) => {
        if (id === PLAYER_CHARACTER_ID || !record || typeof record !== 'object' || Array.isArray(record)) return;
        if (Object.prototype.hasOwnProperty.call(record, '好感度')) {
          const affection = normalizeAffection(record.好感度);
          if (record.好感度 !== affection) {
            record.好感度 = affection;
            changed = true;
          }
          const stage = affectionStageFor(affection).name;
          if (record._关系阶段 !== stage) {
            record._关系阶段 = stage;
            changed = true;
          }
        }
        const trust = normalizeTrust(record.信任度);
        if (!Object.prototype.hasOwnProperty.call(record, '信任度') || record.信任度 !== trust) {
          record.信任度 = trust;
          changed = true;
        }
        const tStage = trustStageFor(trust).name;
        if (record._信任阶段 !== tStage) {
          record._信任阶段 = tStage;
          changed = true;
        }
        const desireProfile = characterProfileFor(id, record.显示名, record.名称);
        const desireLocked = isDesireLockedForCharacter(id, record, desireProfile, isNonHumanDesireEnabled(state), state);
        if (desireLocked) {
          if (!Object.prototype.hasOwnProperty.call(record, '情欲度') || record.情欲度 !== 0) {
            record.情欲度 = 0;
            changed = true;
          }
          if (record._情欲阶段 !== '不适用') {
            record._情欲阶段 = '不适用';
            changed = true;
          }
          if (record.即时状态 && typeof record.即时状态 === 'object' && record.即时状态.性爱进行中 === true) {
            record.即时状态.性爱进行中 = false;
            changed = true;
          }
        } else {
          const desire = normalizeDesire(record.情欲度);
          if (!Object.prototype.hasOwnProperty.call(record, '情欲度') || record.情欲度 !== desire) {
            record.情欲度 = desire;
            changed = true;
          }
          const dStage = desireStageFor(desire).name;
          if (record._情欲阶段 !== dStage) {
            record._情欲阶段 = dStage;
            changed = true;
          }
        }
        if (hasUsefulStatusValue(record.战力基准)) {
          const baseTier = normalizeCombatTier(record.战力基准);
          if (record.战力基准 !== baseTier) {
            record.战力基准 = baseTier;
            changed = true;
          }
          const affinity = normalizeAffinityStatus(record.御刃者契合度, baseTier);
          if (record.御刃者契合度 !== affinity) {
            record.御刃者契合度 = affinity;
            changed = true;
          }
          const damage = Math.max(0, Math.min(31, Math.trunc(Number(record.战力折损) || 0)));
          if (record.战力折损 !== damage) {
            record.战力折损 = damage;
            changed = true;
          }
          const finalTier = currentCombatPowerForAffinity(
            baseTier,
            affinity,
            damage,
            baseTier,
          );
          if (record._战斗力 !== finalTier) {
            record._战斗力 = finalTier;
            changed = true;
          }
        }
        if (record.当前形态 !== undefined) {
          const rawForm = safeText(record.当前形态).trim();
          const fGroup = recordFormGroup(id, state, record);
          if (fGroup) {
            const matchedForm = findFormInGroup(fGroup, rawForm);
            if (matchedForm && applyFormFieldsToRoleRecord(fGroup, record, matchedForm)) {
              changed = true;
            }
          } else if (record.当前形态 !== rawForm) {
            record.当前形态 = rawForm;
            changed = true;
          }
        }
        if (Array.isArray(record.可用形态)) {
          const cleanForms = [...new Set(record.可用形态.map(v => safeText(v).trim()).filter(Boolean))];
          if (cleanForms.length !== record.可用形态.length) {
            record.可用形态 = cleanForms;
            changed = true;
          }
        }
        if (record.已装配晶片 !== undefined) {
          const cleanChip = safeText(record.已装配晶片).trim();
          if (record.已装配晶片 !== cleanChip) {
            record.已装配晶片 = cleanChip;
            changed = true;
          }
        }
      });
      const mirrorIds = playerMirrorRoleIds(roles, state);
      mirrorIds.forEach(id => {
        delete roles[id];
        changed = true;
      });
    }
    if (reconcilePendingClimaxEvents(state, null, { settleReceipts: false })) changed = true;
    if (syncEventToNode(state)) changed = true;
    return changed;
  }

  function commitMvuChanges(mutator, options = {}) {
    // Pin the destination on submission, but re-read its data when the queue reaches it.
    const request = options.option ?? findMvuData()?.option;
    const target = request && captureMvuTarget(request);
    const run = async () => {
      const source = safeText(options.source, 'console-update') || 'console-update';
      const sourceStats = mvuCommitStats.bySource[source] ??= {
        attempts: 0,
        writes: 0,
        skipped: 0,
        failures: 0,
      };
      mvuCommitStats.attempts += 1;
      sourceStats.attempts += 1;
      let current = null;
      if (target) {
        try {
          target.assertCurrent();
          // 手动切形态优先读取当前回复的实际 MVU 数据，避免跨窗口助手返回旧副本。
          const context = liveContext();
          const direct = options.formSwitch && target.option.type === 'message'
            && (typeof context?.saveChatDebounced === 'function' || typeof context?.saveChat === 'function')
            ? getStoredHostMvuData(target.option) : null;
          const formSlot = isMeaningfulHostMvuSlot(direct);
          const data = formSlot ? direct : ensureMvuInstance()?.getMvuData?.(target.option);
          if (data?.stat_data && typeof data.stat_data === 'object') {
            current = { data, option: target.option, formSlot };
          }
        } catch (error) {
          if (error?.code === 'XBW_STALE_TARGET') {
            mvuCommitStats.failures += 1;
            sourceStats.failures += 1;
            throw error;
          }
          // The requested message may still be initializing.
        }
      }
      if (!current?.data?.stat_data) {
        if (options.deferWhenUnavailable === true) {
          mvuCommitStats.skipped += 1;
          sourceStats.skipped += 1;
          return {
            changed: false,
            deferred: true,
            data: null,
            option: options.option ?? null,
          };
        }
        throw new Error('尚未找到可写入的 MVU 状态。请先发送一条正常消息。');
      }
      const before = cloneMvuData(current.data);
      const draft = cloneMvuData(current.data);
      const details = {};
      try {
        const mutatorResult = typeof mutator === 'function'
          ? await mutator(draft, {
            before: before?.stat_data,
            details,
            option: current.option,
            source: safeText(options.source, ''),
          })
          : undefined;
        target.assertCurrent();
        if (options.cancelOnFalse && mutatorResult === false) {
          mvuCommitStats.skipped += 1;
          sourceStats.skipped += 1;
          return { changed: false, data: before, option: current.option, details, mutatorResult };
        }
        normalizeCommittedMvuState(draft.stat_data);
        const contentChanged = !mvuStatDataEqual(before?.stat_data, draft.stat_data);
        const timestampChanged = safeText(draft.stat_data?.元数据?.最后更新, '').trim() !== formatLastUpdate();
        if (!contentChanged && !(options.forceTimestamp === true && timestampChanged)) {
          mvuCommitStats.skipped += 1;
          sourceStats.skipped += 1;
          return {
            changed: false,
            data: draft,
            option: current.option,
            details,
            mutatorResult,
          };
        }
        draft.stat_data.元数据 ??= {};
        draft.stat_data.元数据.最后更新 = formatLastUpdate();
        heartbeatActive = true;
        try {
          // 保留提交队列与切档检查，不让磁盘保存占住下一次切换。
          if (current.formSlot) {
            if (getStoredHostMvuData(current.option) !== current.data) {
              throw new Error('本条回复的变量刚刚更新，请再点一次形态。');
            }
            await writeHostMvuData(draft, current.option, { backgroundSave: true });
          } else {
            await mvu.replaceMvuData(draft, current.option);
          }
          target.assertCurrent();
        } finally {
          heartbeatActive = false;
        }
        mvuCommitStats.writes += 1;
        sourceStats.writes += 1;
        return {
          changed: true,
          data: draft,
          option: current.option,
          details,
          mutatorResult,
        };
      } catch (error) {
        mvuCommitStats.failures += 1;
        sourceStats.failures += 1;
        throw error;
      }
    };
    const task = mvuCommitChain.then(run, run);
    mvuCommitChain = task.catch(() => undefined);
    return task;
  }

  function liveContext() {
    try {
      return HOST.SillyTavern?.getContext?.() ?? ctx;
    } catch {
      return ctx;
    }
  }

  function hostMessageIndex(option = {}) {
    const messages = Array.isArray(liveContext()?.chat) ? liveContext().chat : [];
    const requested = option.message_id;
    if (requested === undefined || requested === null || requested === 'latest') {
      for (let index = messages.length - 1; index >= 0; index--) {
        if (!messages[index]?.is_system) return index;
      }
      return messages.length - 1;
    }
    const numeric = Number(requested);
    return Number.isInteger(numeric) && numeric >= 0 && numeric < messages.length ? numeric : -1;
  }

  // Opening and Console can install the shared MVU bridge in either order.
  function captureMvuTarget(request = {}) {
    const context = liveContext();
    const chat = context?.chat;
    const metadata = context?.chatMetadata ?? context?.chat_metadata;
    const scope = request.type === 'chat' ? 'chat' : 'message';
    const index = scope === 'message' ? hostMessageIndex(request) : -1;
    const message = chat?.[index];
    const latest = chat?.[hostMessageIndex()];
    const option = Object.freeze(scope === 'chat'
      ? { ...request }
      : { ...request, type: scope, message_id: index });
    const chatId = () => {
      const live = liveContext();
      const meta = live?.chatMetadata ?? live?.chat_metadata;
      return meta?.chat_id || meta?.chatId || meta?.file_name || meta?.fileName
        || live?.chatId || live?.chat_id || live?.getCurrentChatId?.() || '';
    };
    const id = chatId();
    const epoch = statusChatEpoch;
    const swipe = Number(message?.swipe_id ?? 0);
    const latestSwipe = Number(latest?.swipe_id ?? 0);
    function assertCurrent() {
      const live = liveContext();
      const tail = live?.chat?.[hostMessageIndex()];
      if (epoch !== statusChatEpoch || chatId() !== id || live?.characterId !== context?.characterId
        || live?.chat !== chat || metadata !== (live?.chatMetadata ?? live?.chat_metadata)
        || tail !== latest || Number(tail?.swipe_id ?? 0) !== latestSwipe
        || (scope === 'message' && (!message || chat[index] !== message || Number(message.swipe_id ?? 0) !== swipe))
        || (scope === 'chat' && !metadata)) {
        const error = new Error('聊天、楼层或回复分支已切换，已停止旧操作。');
        error.code = 'XBW_STALE_TARGET';
        throw error;
      }
    }
    return { option, assertCurrent };
  }

  function readHostMessageMvu(message) {
    const swipe = Number(message?.swipe_id ?? 0);
    const slot = Array.isArray(message?.variables)
      ? message.variables[swipe]
      : message?.variables;
    return slot && typeof slot === 'object' && slot.stat_data && typeof slot.stat_data === 'object'
      ? slot
      : null;
  }

  function getStoredHostMvuData(option = {}) {
    const context = liveContext();
    if (option.type === 'chat') {
      const metadata = context?.chatMetadata ?? context?.chat_metadata;
      const stored = metadata?.variables;
      if (stored?.stat_data && typeof stored.stat_data === 'object') return stored;
      return null;
    }
    const messages = Array.isArray(context?.chat) ? context.chat : [];
    const message = messages[hostMessageIndex(option)];
    return readHostMessageMvu(message);
  }

  function getHostMvuData(option = {}) {
    return getStoredHostMvuData(option)
      ?? { stat_data: createFallbackStatData(), display_data: {}, delta_data: {} };
  }

  async function writeHostMvuData(data, option = {}, { backgroundSave = false } = {}) {
    const stored = cloneMvuData(data);
    const context = liveContext();
    if (option.type === 'chat') {
      const metadata = context?.chatMetadata ?? context?.chat_metadata;
      if (metadata && typeof metadata === 'object') metadata.variables = stored;
      context?.saveMetadataDebounced?.();
      await context?.saveChat?.();
      return;
    }
    const messages = Array.isArray(context?.chat) ? context.chat : [];
    const index = hostMessageIndex(option);
    const message = messages[index];
    if (!message) return;
    const swipe = Number(message.swipe_id ?? 0);
    if (!Array.isArray(message.variables)) message.variables = [];
    const swipeCount = Math.max(1, Array.isArray(message.swipes) ? message.swipes.length : 1);
    for (let slot = 0; slot < swipeCount; slot++) {
      if (!message.variables[slot] || typeof message.variables[slot] !== 'object') {
        message.variables[slot] = {};
      }
    }
    message.variables[swipe] = stored;
    if (backgroundSave) {
      // 保存回调只能报告失败，绝不把旧快照写回已经切过形态的消息。
      const warn = () => HOST.toastr?.warning?.('形态已在当前聊天切换，但酒馆保存失败。请先保存聊天再离开。');
      try {
        const save = typeof context.saveChatDebounced === 'function' ? context.saveChatDebounced : context.saveChat;
        Promise.resolve(save.call(context)).then(ok => { if (ok === false) warn(); }, warn);
      } catch { warn(); }
    } else if (typeof context?.saveChatDebounced === 'function') {
      context.saveChatDebounced();
    } else {
      await context?.saveChat?.();
    }
  }

  function installMvuHostBridge() {
    if (!mvu || mvuHostBridgeInstalled || mvu.__xbwHostBridgeInstalled === true) return;
    const nativeGet = typeof mvu.getMvuData === 'function' ? mvu.getMvuData.bind(mvu) : null;
    const nativeReplace = typeof mvu.replaceMvuData === 'function' ? mvu.replaceMvuData.bind(mvu) : null;
    try {
      mvu.getMvuData = option => {
        if (option?.type && !['message', 'chat'].includes(option.type)) return nativeGet?.(option);
        const stored = getStoredHostMvuData(option);
        if (stored?.stat_data && typeof stored.stat_data === 'object') return stored;
        try {
          const native = nativeGet?.(option);
          if (native?.stat_data && typeof native.stat_data === 'object') return native;
        } catch {
          // Luker's iframe helper can temporarily expose an empty chat array.
        }
        return getHostMvuData(option);
      };
      mvu.replaceMvuData = async (data, request) => {
        if (request?.type && !['message', 'chat'].includes(request.type)) return nativeReplace?.(data, request) ?? false;
        const { option, assertCurrent } = captureMvuTarget(request);
        assertCurrent();
        let nativeOk = false;
        try {
          if (nativeReplace) {
            await nativeReplace(data, option);
            nativeOk = true;
          }
        } catch {
          // A failed native write can only fall back to the original host slot.
        }
        assertCurrent();
        if (!nativeOk || !getStoredHostMvuData(option)?.stat_data) {
          await writeHostMvuData(data, option);
        } else {
          const context = liveContext();
          if (option?.type === 'chat') {
            const metadata = context?.chatMetadata ?? context?.chat_metadata;
            if (metadata && typeof metadata === 'object') metadata.variables = cloneMvuData(data);
          } else {
            const messages = Array.isArray(context?.chat) ? context.chat : [];
            const message = messages[hostMessageIndex(option)];
            if (message) {
              const swipe = Number(message.swipe_id ?? 0);
              if (!Array.isArray(message.variables)) message.variables = [];
              message.variables[swipe] = cloneMvuData(data);
            }
          }
          context?.saveChatDebounced?.();
        }
        assertCurrent();
        return true;
      };
      mvuHostBridgeInstalled = true;
      try {
        Object.defineProperty(mvu, '__xbwHostBridgeInstalled', {
          value: true,
          enumerable: false,
          configurable: false,
          writable: false,
        });
      } catch {
        try {
          mvu.__xbwHostBridgeInstalled = true;
        } catch {
          // The bridge is already installed on this instance for the current script lifetime.
        }
      }
    } catch (error) {
      console.warn('[Xenoblade world] MVU host fallback unavailable', error);
    }
  }

  function ensureMvuInstance() {
    const candidate = HOST.Mvu?.getMvuData
      ? HOST.Mvu
      : (mvu?.getMvuData ? mvu : globalThis.Mvu);
    if (!candidate?.getMvuData) return null;
    if (candidate !== mvu) {
      mvu = candidate;
      mvuHostBridgeInstalled = false;
    }
    installMvuHostBridge();
    installMvuLifecycleListeners(mvu);
    return mvu;
  }

  function ensureStyles() {
    let style = DOC.getElementById('xbw-console-style');
    if (!style) {
      style = DOC.createElement('style');
      style.id = 'xbw-console-style';
      DOC.head.append(style);
    }
    if (style.textContent !== CONSOLE_CSS) {
      style.textContent = CONSOLE_CSS;
    }
  }

  function clampPortraitHeightValue(val) {
    const num = Number(val);
    if (!Number.isFinite(num) || num <= 0) return 0;
    return Math.max(190, Math.min(760, Math.round(num)));
  }

  function applyPortraitHeightToRoots() {
    const h = clampPortraitHeightValue(consolePortraitHeight);
    $$(DOC, `${STATUS_ROOT_SELECTOR}, .xbw-status-shell`).forEach(el => {
      if (h > 0) {
        el.dataset.xbwCustomHeight = 'true';
        el.style?.setProperty?.('--xbw-portrait-height', `${h}px`);
      } else {
        delete el.dataset.xbwCustomHeight;
        el.style?.removeProperty?.('--xbw-portrait-height');
      }
    });
  }

  function loadConsoleSettings() {
    try {
      const parsed = JSON.parse(HOST.localStorage.getItem(SETTINGS_KEY) || '{}');
      autoEnabled = parsed.autoEnabled !== false;
      consolePortraitHeight = clampPortraitHeightValue(parsed.portraitHeight);
      floatHudEnabled = parsed.floatHudEnabled === true;
      floatHudCollapsed = parsed.floatHudCollapsed === true;
      floatHudPos = parsed.floatHudPos && Number.isFinite(Number(parsed.floatHudPos.x)) && Number.isFinite(Number(parsed.floatHudPos.y))
        ? { x: Math.round(Number(parsed.floatHudPos.x)), y: Math.round(Number(parsed.floatHudPos.y)) }
        : null;
      wbMonitorEnabled = parsed.wbMonitorEnabled === true;
      wbMonitorPos = parsed.wbMonitorPos && Number.isFinite(Number(parsed.wbMonitorPos.x)) && Number.isFinite(Number(parsed.wbMonitorPos.y))
        ? { x: Math.round(Number(parsed.wbMonitorPos.x)), y: Math.round(Number(parsed.wbMonitorPos.y)) }
        : null;
      const rawSticky = Number(parsed.wbStickyTurns);
      wbStickyTurns = Number.isFinite(rawSticky) ? Math.max(0, Math.min(5, Math.round(rawSticky))) : 2;
      actionOptionsEnabled = parsed.actionOptionsEnabled !== false;
    } catch {
      autoEnabled = true;
      consolePortraitHeight = 0;
      floatHudEnabled = false;
      floatHudCollapsed = false;
      floatHudPos = null;
      wbMonitorEnabled = false;
      wbMonitorPos = null;
      wbStickyTurns = 2;
      actionOptionsEnabled = true;
    }
  }

  function saveConsoleSettings() {
    try {
      HOST.localStorage.setItem(SETTINGS_KEY, JSON.stringify({
        autoEnabled,
        portraitHeight: consolePortraitHeight,
        floatHudEnabled,
        floatHudCollapsed,
        floatHudPos,
        wbMonitorEnabled,
        wbMonitorPos,
        wbStickyTurns,
        actionOptionsEnabled,
      }));
    } catch {}
  }

  function ensureCardRegexAllowed() {
    let avatar = '';
    try {
      avatar = safeText(getCharData('current')?.avatar).trim();
    } catch {
      return false;
    }
    const allowed = ctx?.extensionSettings?.character_allowed_regex;
    if (!avatar || !Array.isArray(allowed) || allowed.includes(avatar)) return Boolean(avatar);
    allowed.push(avatar);
    ctx.saveSettingsDebounced?.();
    return true;
  }

  function formatLastUpdate() {
    const parts = new Intl.DateTimeFormat('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date()).reduce((result, part) => {
      if (part.type !== 'literal') result[part.type] = part.value;
      return result;
    }, {});
    return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`;
  }

  async function confirmAction(title, text) {
    if (!ctx?.Popup?.show?.confirm) return HOST.confirm(text);
    const result = await ctx.Popup.show.confirm(title, text);
    return result === (ctx.POPUP_RESULT?.AFFIRMATIVE ?? 1);
  }

  function findMvuData() {
    if (!ensureMvuInstance()) return null;
    const context = liveContext();
    const messages = Array.isArray(context?.chat) ? context.chat : [];
    for (let index = messages.length - 1; index >= 0; index--) {
      if (messages[index]?.is_system) continue;
      const direct = readHostMessageMvu(messages[index]);
      if (
        direct?.stat_data
        && typeof direct.stat_data === 'object'
        && direct.__xbwFallback !== true
        && hasMeaningfulStatusState(direct.stat_data)
      ) {
        return { data: direct, option: { type: 'message', message_id: index } };
      }
    }
    const fallbackOptions = [{ type: 'message', message_id: 'latest' }];
    const tailLimit = Math.max(0, messages.length - 6);
    for (let index = messages.length - 1; index >= tailLimit; index--) {
      if (!messages[index]?.is_system) fallbackOptions.push({ type: 'message', message_id: index });
    }
    fallbackOptions.push({ type: 'chat' });
    const seen = new Set();
    for (const option of fallbackOptions) {
      const key = option.type === 'message' ? `message:${option.message_id}` : `type:${option.type}`;
      if (seen.has(key)) continue;
      seen.add(key);
      try {
        const data = mvu.getMvuData(option);
        if (
          data?.stat_data
          && typeof data.stat_data === 'object'
          && data.__xbwFallback !== true
          && hasMeaningfulStatusState(data.stat_data)
        ) return { data, option };
      } catch {
        // Try the next supported scope.
      }
    }
    return null;
  }

  function findPreviousFloorMvuStatData(currentOption = null) {
    const context = liveContext();
    const messages = Array.isArray(context?.chat) ? context.chat : [];
    if (!messages.length) return null;
    let startIdx = messages.length - 1;
    if (currentOption?.type === 'message' && Number.isInteger(currentOption.message_id)) {
      startIdx = currentOption.message_id - 1;
    } else {
      for (let i = messages.length - 1; i >= 0; i--) {
        if (messages[i]?.is_system) continue;
        const direct = readHostMessageMvu(messages[i]);
        if (
          direct?.stat_data
          && typeof direct.stat_data === 'object'
          && direct.__xbwFallback !== true
          && hasMeaningfulStatusState(direct.stat_data)
        ) {
          startIdx = i - 1;
          break;
        }
      }
    }
    for (let index = startIdx; index >= 0; index--) {
      if (messages[index]?.is_system) continue;
      const direct = readHostMessageMvu(messages[index]);
      if (
        direct?.stat_data
        && typeof direct.stat_data === 'object'
        && direct.__xbwFallback !== true
        && hasMeaningfulStatusState(direct.stat_data)
      ) {
        return direct.stat_data;
      }
    }
    return null;
  }

  async function updateMvu(mutator) {
    return commitMvuChanges(mutator, { source: 'console-update' });
  }

  async function stampLastUpdate() {
    if (heartbeatActive) return;
    if (!findMvuData()?.data?.stat_data) return false;
    return commitMvuChanges(() => false, {
      source: 'last-update',
      forceTimestamp: true,
    });
  }

  function syncWorldMode(control = {}, preferredMode = '') {
    if (preferredMode) return preferredMode;
    return control.后日谈模式 ? '后日谈' : control.自由探索模式 ? '自由探索' : '主线';
  }

  let overlayKeydownHandler = null;

  function applySwipeFirewall(target, { alwaysStopTouchMove = false } = {}) {
    if (!target) return target;
    target.setAttribute?.('data-swipe-ignore', 'true');
    target.setAttribute?.('data-swipe-threshold', '999999');
    if (SWIPE_FIREWALL_BOUND.has(target) || typeof target.addEventListener !== 'function') return target;
    SWIPE_FIREWALL_BOUND.add(target);
    let startX = 0;
    let startY = 0;
    let tracking = false;
    let sawHorizontal = false;
    const readPoint = ev => {
      const t = ev?.touches?.[0] || ev?.changedTouches?.[0] || ev;
      return { x: Number(t?.clientX) || 0, y: Number(t?.clientY) || 0 };
    };
    const isProtectedSubtarget = el => Boolean(
      alwaysStopTouchMove
      || el?.closest?.('.xbw-status-rail-items, .custom-xbw-status-rail-items, input[type="range"], .xbw-console-modal, #xbw-statusbar-float, #xbw-wb-float-monitor, .xbw-status-options-card, #xbw-micro-edit-popover, #xbw-help-popover'),
    );
    const onStart = ev => {
      const pt = readPoint(ev);
      startX = pt.x;
      startY = pt.y;
      tracking = true;
      sawHorizontal = false;
      if (isProtectedSubtarget(ev?.target)) {
        ev?.stopPropagation?.();
      }
    };
    const onMove = ev => {
      if (!tracking && !isProtectedSubtarget(ev?.target)) return;
      const pt = readPoint(ev);
      const dx = Math.abs(pt.x - startX);
      const dy = Math.abs(pt.y - startY);
      const horizontal = dx > 4 && dx >= dy;
      if (horizontal) sawHorizontal = true;
      if (isProtectedSubtarget(ev?.target) || horizontal) {
        ev?.stopPropagation?.();
      }
    };
    const onEnd = ev => {
      if (tracking && (sawHorizontal || isProtectedSubtarget(ev?.target))) {
        ev?.stopPropagation?.();
      }
      tracking = false;
      sawHorizontal = false;
    };
    const stopSwipeEvent = ev => {
      ev?.stopPropagation?.();
    };
    target.addEventListener('touchstart', onStart, { passive: true });
    target.addEventListener('touchmove', onMove, { passive: true });
    target.addEventListener('touchend', onEnd, { passive: true });
    target.addEventListener('pointerdown', onStart, { passive: true });
    target.addEventListener('pointermove', onMove, { passive: true });
    target.addEventListener('pointerup', onEnd, { passive: true });
    ['swipeleft', 'swiperight', 'swiped-left', 'swiped-right'].forEach(evName => {
      target.addEventListener(evName, stopSwipeEvent);
    });
    return target;
  }

  function closeMicroEditPopover() {
    if (typeof activeMicroEditCleanup === 'function') {
      try { activeMicroEditCleanup(); } catch {}
      activeMicroEditCleanup = null;
    }
    DOC.getElementById(MICRO_EDIT_POPOVER_ID)?.remove();
  }

  function closeHelpPopover() {
    if (typeof activeHelpCleanup === 'function') {
      try { activeHelpCleanup(); } catch {}
      activeHelpCleanup = null;
    }
    DOC.getElementById(HELP_POPOVER_ID)?.remove();
  }

  function closeOverlay() {
    closeMicroEditPopover();
    closeHelpPopover();
    if (overlayKeydownHandler) {
      DOC.removeEventListener('keydown', overlayKeydownHandler);
      overlayKeydownHandler = null;
    }
    DOC.getElementById(OVERLAY_ID)?.remove();
  }

  function openOverlay(title, subtitle, builder) {
    ensureStyles();
    closeOverlay();
    const overlay = DOC.createElement('div');
    overlay.id = OVERLAY_ID;
    overlay.className = 'xbw-console-overlay';
    applySwipeFirewall(overlay, { alwaysStopTouchMove: true });
    const activeState = lastKnownStatusState() || currentState();
    const workId = applyWorkThemeTokens(overlay, resolveUiWorkId(activeState?.世界));

    const modal = DOC.createElement('div');
    modal.className = 'xbw-console-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', safeText(title));
    applySwipeFirewall(modal, { alwaysStopTouchMove: true });

    const header = DOC.createElement('header');
    header.className = 'xbw-console-header';

    const brand = DOC.createElement('div');
    brand.className = 'xbw-console-brand';

    const emblemWrap = DOC.createElement('div');
    emblemWrap.className = 'xbw-console-emblem';
    emblemWrap.setAttribute('aria-hidden', 'true');
    const emblemUrl = safeStatusAssetUrl(workEmblemUrl(workId));
    const hubEmblemUrl = safeStatusAssetUrl(XBW_UI_ASSETS.emblems.hub);
    if (emblemUrl) {
      const emblemImg = DOC.createElement('img');
      emblemImg.alt = '';
      emblemImg.loading = 'lazy';
      emblemImg.decoding = 'async';
      emblemImg.referrerPolicy = 'no-referrer';
      emblemImg.src = emblemUrl;
      emblemImg.addEventListener('error', () => {
        if (hubEmblemUrl && emblemImg.dataset.xbwEmblemStage !== 'hub' && emblemImg.getAttribute('src') !== hubEmblemUrl) {
          emblemImg.dataset.xbwEmblemStage = 'hub';
          emblemImg.src = hubEmblemUrl;
          return;
        }
        emblemWrap.classList.add('is-emblem-missing');
      });
      emblemWrap.append(emblemImg);
    } else {
      emblemWrap.classList.add('is-emblem-missing');
    }

    const brandText = DOC.createElement('div');
    brandText.className = 'xbw-console-brand-text';
    const kicker = DOC.createElement('div');
    kicker.className = 'xbw-console-kicker';
    kicker.textContent = 'XENOBLADE WORLD';
    const heading = DOC.createElement('h3');
    heading.textContent = safeText(title);
    const sub = DOC.createElement('p');
    sub.textContent = safeText(subtitle);
    brandText.append(kicker, heading, sub);
    brand.append(emblemWrap, brandText);

    const closeBtn = DOC.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'xbw-console-close';
    closeBtn.dataset.action = 'close';
    closeBtn.setAttribute('aria-label', '关闭');
    closeBtn.textContent = '×';

    header.append(brand, closeBtn);
    const body = DOC.createElement('div');
    body.className = 'xbw-console-body';
    modal.append(header, body);
    overlay.append(modal);

    overlay.addEventListener('click', event => {
      if (event.target === overlay || event.target.closest('[data-action="close"]')) closeOverlay();
    });
    overlayKeydownHandler = event => {
      if (event.key === 'Escape') closeOverlay();
    };
    DOC.addEventListener('keydown', overlayKeydownHandler);
    DOC.body.append(overlay);
    builder(body, overlay);
    return overlay;
  }

  function makeButton(label, action, className = '') {
    const button = DOC.createElement('button');
    button.type = 'button';
    button.className = `xbw-console-button ${className}`.trim();
    button.dataset.action = action;
    button.textContent = label;
    return button;
  }

  function statCard(label, value, wide = false) {
    const card = DOC.createElement('div');
    card.className = `xbw-stat${wide ? ' xbw-stat-wide' : ''}`;
    const key = DOC.createElement('span');
    key.textContent = label;
    const val = DOC.createElement('strong');
    val.textContent = value;
    card.append(key, val);
    return card;
  }

  function currentState() {
    const found = findMvuData();
    return found?.data?.stat_data ?? {
      世界: {
        作品ID: 'xb2',
        大版本: '异度之刃2',
        小版本: WORKS.xb2.version,
        章节号: 1,
        章节名: chapterName('xb2', 1),
        地点: { id: '', 显示名: chapterDefaultLocation('xb2', 1) },
        模式: '主线',
      },
      剧情状态: { 长期目标: '', 当前事件: '', 当前节点: '', 下一节点: '', 上一事件: '', 上一节点: '', 终止条件: '', 章节可推进: false, 章节推进依据: '', 剧情触发器: {} },
      控制: { 自由模式: false, 散落地点: {}, 自由探索模式: false, 后日谈模式: false, 详细角色上限: 3, 兽形情欲启用: false, 跨作品启用: true },
      世界线: {},
    };
  }

  const PLAYER_CHARACTER_ID = '__player__';
  const STATUS_TABS = Object.freeze([
    ['player', '◈', '主角'],
    ['status', '◉', '角色'],
    ['inventory', '🎒', '背包'],
    ['story', '▤', '剧情'],
  ]);
  const STATUS_ROLE_SUBTABS = Object.freeze([
    ['status', '状态'],
    ['bonds', '牵绊'],
    ['actions', '资料'],
  ]);

  function normalizePrimaryStatusTab(value) {
    if (value === 'bonds' || value === 'actions') return 'status';
    return STATUS_TABS.some(([id]) => id === value) ? value : 'status';
  }

  function normalizeRoleSubtab(value) {
    return STATUS_ROLE_SUBTABS.some(([id]) => id === value) ? value : 'status';
  }
  const INVENTORY_CATEGORIES = Object.freeze(['all', '装备', '背包', '素材']);
  const CURRENCY_CATALOG = Object.freeze([
    Object.freeze({ id: '信用点', label: '信用点', short: '信用点', icon: '◈', tone: 'is-cash', isCash: true }),
    Object.freeze({ id: '诺彭金币', label: '诺彭金币', short: '诺彭金', icon: '🟡', tone: 'is-nopon', isCash: false }),
    Object.freeze({ id: '以太结晶', label: '以太结晶', short: '以太晶', icon: '⚡', tone: 'is-ether', isCash: false }),
    Object.freeze({ id: '起源碎片', label: '起源碎片', short: '起源片', icon: '💠', tone: 'is-origin', isCash: false }),
  ]);
  const HARD_CURRENCY_KEYS = Object.freeze(['诺彭金币', '以太结晶', '起源碎片']);
  const ASSET_CATEGORIES = Object.freeze(['住房', '店铺', '载具']);
  const QUALITY_META = Object.freeze({
    普通: Object.freeze({ cls: 'q-common', rank: 1 }),
    精良: Object.freeze({ cls: 'q-fine', rank: 2 }),
    优良: Object.freeze({ cls: 'q-fine', rank: 2 }),
    稀有: Object.freeze({ cls: 'q-rare', rank: 3 }),
    史诗: Object.freeze({ cls: 'q-epic', rank: 4 }),
    传说: Object.freeze({ cls: 'q-legend', rank: 5 }),
    神话: Object.freeze({ cls: 'q-mythic', rank: 6 }),
    唯一: Object.freeze({ cls: 'q-mythic', rank: 6 }),
  });
  let statusBagFilter = 'all';
  let statusInventoryOwnerId = PLAYER_CHARACTER_ID;
  let statusInvSubtab = 'bag'; // 'bag' | 'equip' | 'assets'
  let statusInvTypeFilter = 'all';
  let statusInvSearch = '';
  let statusInvSelectedKey = '';
  const statusStarredItems = new Set();
  let historicalRootUiState = new WeakMap();

  const latestRootUiStateAdapter = {
    get activeTab() { return statusActiveTab; },
    set activeTab(value) { statusActiveTab = value; },
    get roleSubtab() { return statusRoleSubtab; },
    set roleSubtab(value) { statusRoleSubtab = value; },
    get characterId() { return statusSelectedCharacterId; },
    set characterId(value) { statusSelectedCharacterId = value; },
    get bagFilter() { return statusBagFilter; },
    set bagFilter(value) { statusBagFilter = value; },
    get inventoryOwnerId() { return statusInventoryOwnerId; },
    set inventoryOwnerId(value) { statusInventoryOwnerId = value; },
    get invSubtab() { return statusInvSubtab; },
    set invSubtab(value) { statusInvSubtab = value; },
    get invTypeFilter() { return statusInvTypeFilter; },
    set invTypeFilter(value) { statusInvTypeFilter = value; },
    get invSearch() { return statusInvSearch; },
    set invSearch(value) { statusInvSearch = value; },
    get invSelectedKey() { return statusInvSelectedKey; },
    set invSelectedKey(value) { statusInvSelectedKey = value; },
    get starredItems() { return statusStarredItems; },
    get uiVisible() { return statusUiVisible; },
    set uiVisible(value) { statusUiVisible = Boolean(value); },
    get collapsed() { return statusBarCollapsed; },
    set collapsed(value) { statusBarCollapsed = Boolean(value); },
    get visualIndexMap() { return statusVisualIndex; },
    get visualRevision() { return statusVisualRevision; },
    set visualRevision(value) { statusVisualRevision = Number(value) || 0; },
  };

  function isHistoricalStatusRoot(root) {
    return root?.dataset?.xbwHistorical === 'true';
  }

  function notifyHistoricalStatusReadonly() {
    HOST.toastr?.info?.('历史楼层状态栏为只读快照，请在最新楼层操作', '只读快照');
  }

  function getRootViewState(root, isHistorical = isHistoricalStatusRoot(root)) {
    if (!isHistorical || !root) return latestRootUiStateAdapter;
    let entry = historicalRootUiState.get(root);
    if (!entry) {
      const rawDomTab = root.dataset?.activeTab;
      const domTab = normalizePrimaryStatusTab(rawDomTab);
      const rawSubtab = root.dataset?.roleSubtab
        || ((rawDomTab === 'bonds' || rawDomTab === 'actions') ? rawDomTab : 'status');
      entry = {
        activeTab: domTab,
        roleSubtab: normalizeRoleSubtab(rawSubtab),
        characterId: statusText(root.dataset?.characterId, ''),
        bagFilter: 'all',
        inventoryOwnerId: PLAYER_CHARACTER_ID,
        invSubtab: 'bag',
        invTypeFilter: 'all',
        invSearch: '',
        invSelectedKey: '',
        starredItems: new Set(),
        uiVisible: root.dataset?.uiVisible !== 'false',
        collapsed: root.dataset?.xbwCollapsed === 'true',
        visualIndexMap: new Map(),
        visualRevision: 0,
      };
      historicalRootUiState.set(root, entry);
    }
    return entry;
  }

  function displayStatusValue(value, fallback = '未记录') {
    if (value === undefined || value === null || value === '') return fallback;
    if (Array.isArray(value)) return value.length ? value.join('、') : fallback;
    if (typeof value === 'object') return Object.values(value).filter(Boolean).join('；') || fallback;
    return String(value);
  }

  function statusText(value, fallback = '未记录') {
    const text = String(value ?? '').trim();
    return text || fallback;
  }

  const COMBAT_TIERS = Object.freeze({
    T0: 'T0 星球灭绝级·巅峰',
    T1: 'T1 文明覆灭级·巅峰',
    T2: 'T2 城市毁灭级·巅峰',
    T3: 'T3 战场王牌级·巅峰',
    T4: 'T4 常规战斗级·巅峰',
    T5: 'T5 准战斗级·巅峰',
    T6: 'T6 无战力级·巅峰',
    T7: 'T7 微弱战力级·巅峰',
  });
  const COMBAT_TIER_RANKS = Object.freeze(['初阶', '中阶', '高阶', '巅峰']);
  const LEGACY_COMBAT_TIER_PATTERNS = Object.freeze([
    [/星球灭绝|星球生态|全球生命/, 'T0'],
    [/文明覆灭|大陆|国家文明|神话级/, 'T1'],
    [/城市毁灭|整支军队|大规模战局|灾难级/, 'T2'],
    [/战场王牌|精锐|精英|顶尖|顶级强敌|御刃者级/, 'T3'],
    [/常规战斗|受训|熟练|普通军官|普通士兵|打捞员|学徒/, 'T4'],
    [/准战斗|治安|商船护卫|民间猎人|自卫能力/, 'T5'],
    [/无战力|非战斗|平民|文职人员|无战斗专长|回避战斗/, 'T6'],
    [/微弱战力|微型|幼崽|核心残缺/, 'T7'],
  ]);

  function withCombatTierRank(tier, rank = '巅峰') {
    return `${String(tier).replace(/·(?:初阶|中阶|高阶|巅峰)$/, '')}·${rank}`;
  }

  function normalizeCombatTier(value, fallback = 'T6 无战力级·巅峰') {
    const text = statusText(value, '');
    if (/^T1-\s*区域改写级(?:·(?:初阶|中阶|高阶|巅峰))?$/i.test(text)) {
      return text.replace(/\s+/g, ' ').trim();
    }
    const explicit = text.match(/^T([0-7])([+-])?(?=\s|·|$)/i);
    if (explicit) {
      const rank = text.match(/·(初阶|中阶|高阶|巅峰)/)?.[1] ?? (explicit[2] === '-' ? '高阶' : '巅峰');
      return withCombatTierRank(COMBAT_TIERS[`T${explicit[1]}`], rank);
    }
    const legacy = LEGACY_COMBAT_TIER_PATTERNS.find(([pattern]) => pattern.test(text))?.[1];
    if (legacy) return withCombatTierRank(COMBAT_TIERS[legacy]);
    const fallbackTier = statusText(fallback, 'T6').match(/T[0-7]/)?.[0] ?? 'T6';
    return withCombatTierRank(COMBAT_TIERS[fallbackTier] ?? COMBAT_TIERS.T6);
  }

  function normalizeCombatPower(value, fallback = 'T6 无战力级·巅峰') {
    return normalizeCombatTier(value, fallback);
  }

  const NON_APPLICABLE_AFFINITY = '不适用';
  const NO_AFFINITY_STATUS = '无链接';
  const AFFINITY_GRADE_BOUNDS = Object.freeze({
    S: Object.freeze({ min: 90, max: 100 }),
    A: Object.freeze({ min: 75, max: 89 }),
    B: Object.freeze({ min: 60, max: 74 }),
    C: Object.freeze({ min: 40, max: 59 }),
    D: Object.freeze({ min: 20, max: 39 }),
    E: Object.freeze({ min: 0, max: 19 }),
  });

  function affinityGradeFromScore(score) {
    const value = Number(score);
    if (!Number.isFinite(value)) return '';
    return Object.entries(AFFINITY_GRADE_BOUNDS)
      .find(([, range]) => value >= range.min && value <= range.max)?.[0] ?? '';
  }

  function affinityOutputTier(baseTier, grade) {
    const base = combatTierScore(normalizeCombatTier(baseTier));
    const offsets = { S: 0, A: 1, B: 2, C: 3, D: 4, E: 5, NO_AFFINITY: 6 };
    return combatTierFromScore(base - offsets[grade]);
  }

  function parseAffinityStatus(value, baseTier = '', options = {}) {
    const text = statusText(value, '');
    const affinityLinkable = options?.affinityLinkable === true;
    if (!text) return { kind: affinityLinkable ? 'unlinked' : 'not-applicable', grade: '', score: null };
    if (/^不适用$/.test(text)) {
      return { kind: affinityLinkable ? 'unlinked' : 'not-applicable', grade: '', score: null };
    }
    if (/^(?:无链接|无契合度|无御刃者链接|断连|断开共鸣)$/.test(text)) {
      return { kind: 'unlinked', grade: '', score: null };
    }
    const compactMatch = text.match(/([SABCDE])\s*级\s*[（(]\s*(?:当前\s*)?(\d{1,3})\s*[)）]/i);
    const scoreMatch = compactMatch || text.match(/(?:当前|契合度|共鸣度|信赖度)\s*[：:]?\s*(\d{1,3})/);
    const claimedGrade = compactMatch?.[1]?.toUpperCase()
      || text.match(/(?:^|[；;\s])([SABCDE])\s*级(?=\s|（|\()/i)?.[1]?.toUpperCase()
      || '';
    const score = scoreMatch
      ? Math.max(0, Math.min(100, Math.trunc(Number(scoreMatch[compactMatch ? 2 : 1]))))
      : (AFFINITY_GRADE_BOUNDS[claimedGrade]?.min ?? null);
    if (score === null) {
      return { kind: affinityLinkable ? 'unlinked' : 'not-applicable', grade: '', score: null };
    }
    const grade = affinityGradeFromScore(score) || claimedGrade;
    if (!grade) {
      return { kind: affinityLinkable ? 'unlinked' : 'not-applicable', grade: '', score: null };
    }
    return { kind: 'linked', grade, score };
  }

  function normalizeAffinityStatus(value, baseTier = '', options = {}) {
    const parsed = parseAffinityStatus(value, baseTier, options);
    if (parsed.kind === 'unlinked') return NO_AFFINITY_STATUS;
    if (parsed.kind !== 'linked') return NON_APPLICABLE_AFFINITY;
    return `${parsed.grade} 级（${parsed.score}）`;
  }

  function currentCombatPowerForAffinity(baseValue, affinityValue, damage = 0, fallback = 'T6 无战力级·巅峰') {
    const baseTier = normalizeCombatTier(baseValue, fallback);
    const parsed = parseAffinityStatus(affinityValue);
    const grade = parsed.kind === 'unlinked' ? 'NO_AFFINITY' : parsed.grade;
    const damageSteps = Math.max(0, Math.min(31, Math.trunc(Number(damage) || 0)));
    if (!grade && damageSteps === 0 && /^T1-\s*区域改写级/i.test(baseTier)) {
      return baseTier;
    }
    const output = grade ? affinityOutputTier(baseTier, grade) : baseTier;
    return combatTierFromScore(combatTierScore(output) - damageSteps);
  }

  function explicitCombatTier(value) {
    const text = statusText(value, '');
    if (!text) return '';
    if (/^T[0-7][+-]?(?=\s|·|$)/i.test(text) || LEGACY_COMBAT_TIER_PATTERNS.some(([pattern]) => pattern.test(text))) {
      return normalizeCombatTier(text);
    }
    return '';
  }

  function combatTierScore(value, fallback = 'T6 无战力级·巅峰') {
    const tier = normalizeCombatTier(value, fallback);
    const base = Number(tier.match(/^T([0-7])/)?.[1] ?? 6);
    const rankMatch = tier.match(/·(初阶|中阶|高阶|巅峰)$/)?.[1];
    const rank = COMBAT_TIER_RANKS.indexOf(rankMatch || (/^T\d+-/i.test(tier) ? '高阶' : '巅峰'));
    return (7 - base) * COMBAT_TIER_RANKS.length + Math.max(0, rank);
  }

  function combatTierFromScore(score) {
    const normalized = Math.max(0, Math.min(31, Math.trunc(Number(score) || 0)));
    const base = 7 - Math.floor(normalized / COMBAT_TIER_RANKS.length);
    const rank = COMBAT_TIER_RANKS[normalized % COMBAT_TIER_RANKS.length];
    return withCombatTierRank(COMBAT_TIERS[`T${base}`], rank);
  }

  function runtimeAffinityLinkable(record, profile) {
    if (profile?.affinityLinkable !== true) return false;
    const statusTags = record?.即时状态 && typeof record.即时状态 === 'object'
      ? record.即时状态
      : {};
    if (statusTags.失去刃身份 === true || statusTags.不再是刃 === true) return false;
    const identityText = [
      record?.身份标签,
      ...Object.entries(statusTags)
        .filter(([, enabled]) => enabled === true)
        .map(([tag]) => tag),
    ].map(value => statusText(value, '').trim()).filter(Boolean).join(' / ');
    return !/(?:失去|脱离)(?:了)?(?:异刃|刃)身份|不再(?:属于|是)(?:异刃|刃)|已不是(?:异刃|刃)|前(?:异刃|刃)(?:身份)?/.test(identityText);
  }

  function resolveCurrentCombatPower(
    baseValue,
    affinityValue,
    damage = 0,
    finalValue = '',
    fallback = 'T6 无战力级·巅峰',
  ) {
    const baseTier = normalizeCombatTier(baseValue, fallback);
    if (
      /^T1-\s*区域改写级/i.test(baseTier)
      && Math.max(0, Math.trunc(Number(damage) || 0)) === 0
      && !parseAffinityStatus(affinityValue).grade
      && parseAffinityStatus(affinityValue).kind !== 'unlinked'
    ) {
      return baseTier;
    }
    const affinityTier = currentCombatPowerForAffinity(baseTier, affinityValue, 0, fallback);
    const finalTier = explicitCombatTier(finalValue);
    const finalHasSmallTier = /·(?:初阶|中阶|高阶|巅峰)/.test(statusText(finalValue, ''));
    if (!finalTier || !finalHasSmallTier) {
      return currentCombatPowerForAffinity(baseTier, affinityValue, damage, fallback);
    }
    const finalScore = combatTierScore(finalTier, fallback);
    const affinityScore = combatTierScore(affinityTier, fallback);
    return combatTierFromScore(Math.min(finalScore, affinityScore));
  }

  function resolveBaseCombatPower(recordValue, profileValue) {
    return normalizeCombatTier(recordValue || profileValue);
  }

  function normalizePersistentMarks(value) {
    const text = statusText(value, '');
    if (!text) return '';
    if (
      /^(?:无|暂无|没有|未记录|尚未记录|当前无)(?:持久痕迹|吻痕|咬痕|抓痕|勒痕|痕迹|记录|任何痕迹)?[。；\s]*$/.test(text)
      || /^当前无(?:任何)?(?:吻痕|咬痕|抓痕|勒痕|持久痕迹|痕迹)[^有]*$/.test(text)
    ) {
      return '';
    }
    return text;
  }

  function validInnerThought(value) {
    return String(value ?? '').trim();
  }

  function statusNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
  }

  function normalizeStoryTime(value, fallback = '未记录') {
    const source = String(value ?? '').trim();
    if (!source) return fallback;
    const strict = source.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::\d{2})?$/);
    const legacy = source.match(/(?:第\s*)?(\d+)\s*年.*?(\d{1,2})\s*月.*?(\d{1,2})\s*日.*?(\d{1,2})\s*[:：]\s*(\d{1,2})/);
    const match = strict || legacy;
    if (!match) return fallback;
    const values = strict
      ? match.slice(1, 6).map(Number)
      : [
        Number(match[1]),
        Number(match[2]),
        Number(match[3]),
        Number(match[4]),
        Number(match[5]),
      ];
    const [year, month, day, hour, minute] = values;
    if (
      year < 0 || year > 9999
      || month < 1 || month > 12
      || day < 1 || day > 31
      || hour < 0 || hour > 23
      || minute < 0 || minute > 59
    ) {
      return fallback;
    }
    return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  }

  function trueKeys(value) {
    return value && typeof value === 'object'
      ? Object.entries(value).filter(([, enabled]) => enabled === true).map(([key]) => key)
      : [];
  }

  function normalizePresenceValue(value) {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return Number.isFinite(value) ? value > 0 : null;
    const text = statusText(value, '').trim().toLowerCase();
    if (!text) return null;
    if (/未同行|不同行|未随行|不随行|未在场|不在场|离场|离队|未到场|未出现|未登场|未陪同|不在队伍中|据点待命|缺席/.test(text)) return false;
    if (
      /^(?:true|1|yes|y|on|是|在场|当前在场|已到场|已出现|已登场|同行|随行|陪同|队伍中|在队伍中)$/i.test(text)
      || /(?:当前在场|已到场|已出现|已登场|同行|随行|陪同|队伍中)/i.test(text)
    ) {
      return true;
    }
    if (
      /^(?:false|0|no|n|off|否|不在|不在场|未在场|离场|已离场|离队|缺席|未出现|未登场)$/i.test(text)
      || /(?:不在场|未在场|已离场|离队|缺席|未出现|未登场)/i.test(text)
    ) {
      return false;
    }
    return null;
  }

  function normalizeLocationKey(value) {
    const text = statusText(value, '').trim().toLowerCase();
    if (!text || text === '使用章节默认地点' || text === '章节默认地点') return '';
    return text.replace(/[\s,，、;；:：·|/\\()（）\-—_]+/g, '');
  }

  function isChapterDefaultLocation(value) {
    const text = statusText(value, '').trim();
    return !text
      || text === '使用章节默认地点'
      || text === '章节默认地点'
      || text === '初始地点'
      || text === '当前地点'
      || text === '当前场景'
      || text === '未知地点'
      || text === '未记录地点';
  }

  function resolveChapterDefaultLocation(chapter, fallback = '未记录地点', workId = DEFAULT_WORK_ID) {
    const resolvedWorkId = resolveWorkId(workId);
    const chapterNo = Math.max(1, Math.min(chapterCount(resolvedWorkId), Number(chapter) || 1));
    return chapterDefaultLocation(resolvedWorkId, chapterNo) || fallback;
  }

  function splitLocationPath(value) {
    return statusText(value, '')
      .trim()
      .replace(/^地点\s*[:：]\s*/, '')
      .replace(/[>＞→/／|｜;；、,，]+/g, '-')
      .replace(/[－—–]+/g, '-')
      .split(/\s*-\s*/)
      .map(part => part.trim())
      .filter(Boolean)
      .filter((part, index, list) => part !== list[index - 1]);
  }

  function dedupeLocationLayers(layers) {
    const cleaned = [];
    const textAll = layers.join('|');
    const hasGormottCn = /古拉领|古拉/.test(textAll);
    const hasTorigothCn = /托里格/.test(textAll);
    const seen = new Set();
    for (const rawPart of layers) {
      let part = statusText(rawPart, '').trim();
      if (!part) continue;
      if (/^古尔?莫特$/.test(part)) {
        if (hasGormottCn) continue;
        part = '古拉领';
      } else if (/^托里戈斯$/.test(part)) {
        if (hasTorigothCn) continue;
        part = '托里格镇';
      }
      if (part === '古拉' && cleaned.some(item => item === '古拉领')) continue;
      if (part === '古拉领') {
        const idx = cleaned.indexOf('古拉');
        if (idx >= 0) cleaned.splice(idx, 1);
      }
      if (part === '托里格' && cleaned.some(item => item === '托里格镇')) continue;
      if (part === '托里格镇') {
        const idx = cleaned.indexOf('托里格');
        if (idx >= 0) cleaned.splice(idx, 1);
      }
      if (seen.has(part)) continue;
      seen.add(part);
      cleaned.push(part);
    }
    return cleaned;
  }

  function normalizeLocationPath(value, reference = '', fallback = '未记录地点') {
    const referenceLayers = dedupeLocationLayers(splitLocationPath(reference));
    let layers = dedupeLocationLayers(splitLocationPath(value));
    if (!layers.length || layers.every(layer => /^(?:当前地点|当前场景|附近|室内|室外|未知地点|未记录地点|初始地点)$/.test(layer))) {
      layers = [...referenceLayers];
    }
    if (layers.length < 2 && referenceLayers.length) {
      let matchedIndex = -1;
      for (let index = referenceLayers.length - 1; index >= 0; index -= 1) {
        const referenceLayer = referenceLayers[index];
        if (
          referenceLayer === layers[0]
          || referenceLayer.startsWith(layers[0])
          || layers[0].startsWith(referenceLayer)
        ) {
          matchedIndex = index;
          break;
        }
      }
      const prefix = matchedIndex >= 0
        ? referenceLayers.slice(0, matchedIndex)
        : referenceLayers.slice(0, Math.max(0, Math.min(2, referenceLayers.length - layers.length)));
      layers = dedupeLocationLayers([...prefix, ...layers]);
    } else if (layers.length >= 2 && layers.length < 4 && referenceLayers.length) {
      const firstLayer = layers[0];
      const matchedIndex = referenceLayers.findIndex(ref =>
        ref === firstLayer || ref.startsWith(firstLayer) || firstLayer.startsWith(ref)
      );
      if (matchedIndex > 0) {
        layers = dedupeLocationLayers([...referenceLayers.slice(0, matchedIndex), ...layers]);
      }
    }
    if (layers.length > 6) layers = [...layers.slice(0, 3), ...layers.slice(-3)];
    return layers.join('-') || fallback;
  }

  function resolveWorldLocation(world, fallback = '未记录地点') {
    const displayName = statusText(world?.地点?.显示名, '').trim();
    const id = statusText(world?.地点?.id, '');
    const chapterFromId = id.match(/chapter-(\d+)/i)?.[1];
    const workId = resolveWorkId(world?.作品ID || world?.大版本);
    const chapterFallback = resolveChapterDefaultLocation(world?.章节号 || chapterFromId || 1, fallback, workId);
    return normalizeLocationPath(
      isChapterDefaultLocation(displayName) ? chapterFallback : displayName,
      chapterFallback,
      fallback,
    );
  }

  function recordHasExplicitDeparture(record) {
    if (/死亡|已死|消亡|消逝/.test(statusText(record?.生死状态, ''))) return true;
    const activeTags = trueKeys(record?.即时状态).join(' ');
    const goal = statusText(record?.当前目标, '');
    return /离队|离场|不在场|未在场|缺席|离开队伍|独自离开|失散|走散/.test(`${activeTags} ${goal}`);
  }

  function inferPresenceFromRecords(records, { currentLocation = '' } = {}) {
    if (!records.length || isUnavailableRole(records[0])) return false;
    const known = records.map(record => normalizePresenceValue(record?.当前在场));
    if (known.includes(true)) return true;
    if (known.includes(false)) return false;
    const activeTags = records.flatMap(record => trueKeys(record?.即时状态));
    if (activeTags.some(tag => /同行|随行|陪同|在场|现身|登场/.test(tag))) return true;
    const locationKey = normalizeLocationKey(currentLocation);
    if (
      locationKey
      && records.some(record => (
        normalizeLocationKey(record?.所在地点) === locationKey
        && !recordHasExplicitDeparture(record)
      ))
    ) {
      return true;
    }
    return false;
  }

  function objectTextValues(value) {
    return value && typeof value === 'object'
      ? Object.values(value).map(item => String(item ?? '').trim()).filter(Boolean)
      : [];
  }

  function getCurrencyUnit() {
    return '信用点';
  }

  function normalizeCurrencyId(raw) {
    const text = safeText(raw).trim().toLowerCase();
    if (!text || text === '信用点' || text === 'g' || text === 'gold' || text === '金币' || text === '金钱' || text === 'credits' || text === 'cr') {
      return '信用点';
    }
    if (/诺彭|nopon/.test(text)) return '诺彭金币';
    if (/以太|ether|米拉铀|miranium/.test(text)) return '以太结晶';
    if (/起源|origin|核心水晶|同调/.test(text)) return '起源碎片';
    return '信用点';
  }

  function normalizeMoneyAmount(value, fallback = 0) {
    if (value === undefined || value === null || value === '') return Math.max(0, Math.round(Number(fallback) || 0));
    const parsed = typeof value === 'string'
      ? Number(value.replace(/[,，\sG信用点诺彭金币以太结晶起源碎片颗枚个]+/gi, ''))
      : Number(value);
    if (!Number.isFinite(parsed)) return Math.max(0, Math.round(Number(fallback) || 0));
    return Math.max(0, Math.min(999999999, Math.round(parsed)));
  }

  function formatCompactNumber(amount) {
    const val = normalizeMoneyAmount(amount, 0);
    if (val >= 100000) return `${(val / 10000).toFixed(val >= 1000000 ? 1 : 2).replace(/\.0+$/, '')}万`;
    return val.toLocaleString('en-US');
  }

  function formatCurrencyAmount(amount, currencyOrState = '信用点') {
    const val = normalizeMoneyAmount(amount, 0);
    const unit = typeof currencyOrState === 'string' && currencyOrState.trim()
      ? normalizeCurrencyId(currencyOrState)
      : '信用点';
    return `${val.toLocaleString('en-US')} ${unit}`;
  }

  function getCharacterWallet(roleId, state = null) {
    const s = state || findMvuData()?.data?.stat_data || lastKnownStatusState() || {};
    const resolved = resolveStatRoleKey(s, roleId);
    if (resolved === PLAYER_CHARACTER_ID) {
      const h = s?.持有 && typeof s.持有 === 'object' ? s.持有 : {};
      const hc = h.硬通货 && typeof h.硬通货 === 'object' ? h.硬通货 : {};
      return {
        信用点: h.金钱 !== undefined && h.金钱 !== null
          ? normalizeMoneyAmount(h.金钱, 1500)
          : 1500,
        诺彭金币: normalizeMoneyAmount(hc.诺彭金币, 0),
        以太结晶: normalizeMoneyAmount(hc.以太结晶, 0),
        起源碎片: hc.起源碎片 !== undefined && hc.起源碎片 !== null ? normalizeMoneyAmount(hc.起源碎片, 10) : 10,
      };
    }
    const rec = s?.角色状态?.[resolved];
    const hc = rec?.硬通货 && typeof rec.硬通货 === 'object' ? rec.硬通货 : {};
    return {
      信用点: normalizeMoneyAmount(rec?.金钱, 0),
      诺彭金币: normalizeMoneyAmount(hc.诺彭金币, 0),
      以太结晶: normalizeMoneyAmount(hc.以太结晶, 0),
      起源碎片: normalizeMoneyAmount(hc.起源碎片, 0),
    };
  }

  function getCharacterCurrency(roleId, currencyId = '信用点', state = null) {
    const curId = normalizeCurrencyId(currencyId);
    const wallet = getCharacterWallet(roleId, state);
    return normalizeMoneyAmount(wallet[curId], 0);
  }

  function inferItemQuality(rawQuality = '', name = '', detail = '') {
    const q = safeText(rawQuality).trim();
    if (QUALITY_META[q]) return q;
    const text = `${safeText(name)} ${safeText(detail)}`;
    if (/蒙纳多|天之圣杯|终末之剑|原型阿瑞斯|神话|唯一武装/.test(text)) return '神话';
    if (/传说|起源(?:之|碎片|金属)|圣杯|太古|月物质晶片/.test(text)) return '传说';
    if (/史诗|黄金|高阶|帝国秘宝|Ⅴ|V级|VI级/.test(text)) return '史诗';
    if (/稀有|白银|核心晶片|辅助核心|精锐|宝珠/.test(text)) return '稀有';
    if (/精良|军用|改良|制式/.test(text)) return '精良';
    return '普通';
  }

  function inferItemSubType(rawType = '', bucket = '背包', name = '', detail = '') {
    const t = safeText(rawType).trim();
    if (t) return t;
    const text = `${safeText(name)} ${safeText(detail)}`;
    if (/晶片|宝珠|宝石|辅助核心|插件|装置/.test(text)) return '晶片/宝珠';
    if (/耳环|项链|戒指|手镯|挂饰|护符|饰品|纹章|徽记/.test(text)) return '饰品';
    if (/甲|盔|头盔|护腕|护臂|护腿|靴|鞋|打捞服|披风|斗篷|防具|护具|战斗服/.test(text)) return '防具';
    if (/剑|刃|枪|杖|盾|环刃|锤|弓|斧|矛|拳套|锚钩|长鞭|大剑|武器|短刃/.test(text)) return '武器';
    if (/药|便当|烤鱼|茶|点心|气瓶|增幅器|食物|补给|绷带|饮料/.test(text)) return '消耗品';
    if (/图纸|设计图|蓝图|通行令|通行证|钥匙|信物|契约|执照|关键/.test(text)) return '关键品';
    if (bucket === '素材' || /素材|矿|零件|齿轮|残骸|皮|羽|骨|花|草|果|木材|布料|碎片|结晶/.test(text)) return '素材';
    if (bucket === '装备') return '装备';
    return '道具';
  }

  function parseQuantityBadge(rawQty = '') {
    const text = safeText(rawQty).trim();
    if (!text) return '×1';
    const m = text.match(/(\d+)/);
    return m ? `×${Math.max(1, Number(m[1]))}` : '×1';
  }

  function classifyInventoryCategory(rawCat = '', name = '', detail = '') {
    const cat = safeText(rawCat).trim();
    if (cat === '装备' || cat === '武器') return '装备';
    if (cat === '素材') return '素材';
    if (cat === '背包' || cat === '道具') return '背包';
    const text = `${safeText(name)} ${safeText(detail)}`;
    if (/剑|刃|枪|杖|盾|甲|护腕|护臂|护腿|头盔|鞋|靴|袍|披风|斗篷|饰品|耳环|项链|戒指|芯片|晶片|宝珠|辅助核心|环刃|锤|弓|斧|矛|拳套|锚钩|打捞服|盔甲|装备|武器|手套|腰带|长鞭|护符/.test(text)) {
      return '装备';
    }
    if (/素材|矿|矿石|水晶碎片|零件|齿轮|残骸|皮|羽|骨|花|草|果|肉|鱼|木材|布料|核心碎片|结晶/.test(text)) {
      return '素材';
    }
    return '背包';
  }

  function normalizeInventoryEntryRow(id, item, bucket, subLabel = '', sourceGroup = '') {
    let isObj = false;
    if (item && typeof item === 'object' && !Array.isArray(item)) {
      isObj = true;
    }
    const name = isObj ? statusText(item.显示名 || id, '未命名物品') : statusText(id, '未命名物品');
    const numQty = isObj && item.数量 !== undefined && item.数量 !== null && Number.isFinite(Number(item.数量))
      ? Math.max(0, Math.trunc(Number(item.数量)))
      : null;
    const qtyRaw = numQty !== null ? String(numQty) : '1';
    const slot = isObj ? statusText(item.位置, '') : '';
    const source = isObj ? statusText(item.来源, '') : '';
    const usage = isObj ? statusText(item.描述, '') : statusText(item, '');
    const limits = '';
    const quality = inferItemQuality(isObj ? item.品质 : '', name, usage);
    const subType = inferItemSubType(isObj ? item.类型 : subLabel, bucket, name, usage);
    const equipped = bucket === '装备' || (isObj && item.已装备 === true);
    const valuation = isObj ? normalizeMoneyAmount(item.估值, 0) : 0;
    const valuationText = isObj && valuation <= 0 && typeof item.估值 === 'string' && item.估值.trim() ? item.估值.trim() : '';
    const rawTags = isObj && Array.isArray(item.标签) ? item.标签.map(t => safeText(t).trim()).filter(Boolean) : [];
    const tags = [...new Set([
      ...(equipped ? ['已装备'] : []),
      ...(isObj && item.剧情关键 ? ['剧情关键'] : []),
      ...rawTags,
      ...(source && source !== qtyRaw && source.length <= 16 ? [source] : []),
    ])].slice(0, 4);
    const effects = {};
    if (isObj && item.效果 && typeof item.效果 === 'object' && !Array.isArray(item.效果)) {
      Object.entries(item.效果).forEach(([k, v]) => {
        const cleanV = safeText(v).trim();
        if (k && cleanV) effects[k] = cleanV;
      });
    }
    if (!Object.keys(effects).length && usage) effects['用途说明'] = usage;
    const detailParts = [usage].filter(Boolean);
    return {
      id,
      itemKey: `${bucket}:${id}`,
      sourceGroup: sourceGroup || bucket,
      category: bucket,
      subType,
      slot,
      quality,
      qualityCls: QUALITY_META[quality]?.cls || 'q-common',
      name,
      qtyRaw,
      qtyBadge: parseQuantityBadge(qtyRaw),
      source,
      usage,
      limits,
      valuation,
      valuationText,
      tags,
      effects,
      equipped,
      starred: Boolean((isObj && item.标星) || statusStarredItems.has(`${bucket}:${id}`)),
      meta: [subType, slot, qtyRaw && qtyRaw !== '1' ? qtyRaw : ''].filter(Boolean).join(' · '),
      detail: detailParts.join('；'),
    };
  }

  function unquoteYamlScalar(raw) {
    const s = safeText(raw).trim();
    if (!s) return '';
    if ((s.startsWith("'") && s.endsWith("'")) || (s.startsWith('"') && s.endsWith('"'))) {
      return s.slice(1, -1).replace(/''/g, "'").replace(/\\"/g, '"').trim();
    }
    return s;
  }

  function parseWorldbookStarterLoadout(source) {
    const text = safeText(source).replace(/\r\n?/g, '\n');
    let yaml = '';
    const fenced = text.match(/###\s*初始装备与背包[\s\S]*?```(?:ya?ml)?\s*\n([\s\S]*?)```/i);
    if (fenced) {
      yaml = fenced[1];
    } else {
      const cleaned = text
        .replace(/<\/?[A-Za-z0-9_\u4e00-\u9fa5][^>\n]*>\s*\n?/g, '')
        .replace(/(?:^|\n)[ \t]*阶段差异(?:表)?[：:]\s*(?:\n(?:[ \t]+.*|[ \t]*))*/g, '\n');
      const allLines = cleaned.split('\n');
      const startIdx = allLines.findIndex(line => /^[ \t]*初始装备与背包[：:]\s*(.*)$/.test(line));
      if (startIdx < 0) return null;
      const startMatch = allLines[startIdx].match(/^([ \t]*)初始装备与背包[：:]\s*(.*)$/);
      const headerIndent = (startMatch?.[1] || '').length;
      if ((startMatch?.[2] || '').trim() === '{}') return null;
      const blockLines = [];
      for (let i = startIdx + 1; i < allLines.length; i += 1) {
        const line = allLines[i];
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) {
          blockLines.push(line);
          continue;
        }
        const indent = (line.match(/^(\s*)/)?.[1] || '').length;
        if (indent <= headerIndent) break;
        blockLines.push(line);
      }
      const nonEmptyIndents = blockLines
        .filter(line => line.trim() && !line.trim().startsWith('#'))
        .map(line => (line.match(/^(\s*)/)?.[1] || '').length);
      const baseIndent = nonEmptyIndents.length ? Math.min(...nonEmptyIndents) : 0;
      yaml = blockLines.map(line => (line.length >= baseIndent ? line.slice(baseIndent) : line)).join('\n');
    }
    if (!yaml.trim()) return null;
    const out = {
      金钱: 0,
      硬通货: { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 0 },
      装备: {},
      背包: {},
      素材: {},
      资产: {},
    };
    let topSection = '';
    let currentItem = null;
    let inEffects = false;
    const lines = yaml.split('\n');
    for (const rawLine of lines) {
      if (!rawLine.trim() || rawLine.trim().startsWith('#')) continue;
      const indent = (rawLine.match(/^(\s*)/)?.[1] || '').length;
      const trimmed = rawLine.trim();
      const colonIdx = trimmed.search(/[:：]/);
      if (colonIdx <= 0) continue;
      const key = unquoteYamlScalar(trimmed.slice(0, colonIdx));
      const valRaw = trimmed.slice(colonIdx + 1).trim();
      if (indent === 0) {
        inEffects = false;
        currentItem = null;
        if (key === '金钱') {
          out.金钱 = normalizeMoneyAmount(unquoteYamlScalar(valRaw), 0);
          topSection = '';
        } else if (key === '硬通货' || key === '装备' || key === '背包' || key === '素材' || key === '资产') {
          topSection = valRaw === '{}' ? '' : key;
        } else {
          topSection = '';
        }
        continue;
      }
      if (indent === 2 && topSection === '硬通货') {
        if (key === '诺彭金币' || key === '以太结晶' || key === '起源碎片') {
          out.硬通货[key] = normalizeMoneyAmount(unquoteYamlScalar(valRaw), 0);
        }
        continue;
      }
      if (indent === 2 && (topSection === '装备' || topSection === '背包' || topSection === '素材' || topSection === '资产')) {
        inEffects = false;
        if (topSection === '资产') {
          currentItem = { 显示名: key, 品质: '稀有', 类型: '住房', 位置: '', 估值: 0, 标签: [], 描述: '', 状态: '正常' };
        } else {
          currentItem = {
            显示名: key,
            品质: '普通',
            类型: topSection === '装备' ? '装备' : topSection === '素材' ? '素材' : '道具',
            位置: '',
            数量: 1,
            标签: [],
            效果: {},
            描述: '',
            估值: 0,
            已装备: topSection === '装备',
            标星: false,
            来源: '初始携带',
            剧情关键: false,
          };
        }
        out[topSection][key] = currentItem;
        continue;
      }
      if (indent === 4 && currentItem) {
        if (key === '效果') {
          inEffects = valRaw !== '{}' && valRaw !== '';
          if (valRaw !== '{}') inEffects = true;
          continue;
        }
        inEffects = false;
        if (key === '标签') {
          const inner = valRaw.replace(/^\[/, '').replace(/\]$/, '').trim();
          currentItem.标签 = inner
            ? inner.split(/[,，]/).map(s => unquoteYamlScalar(s)).filter(Boolean)
            : [];
        } else if (key === '数量') {
          const qty = Math.max(1, Math.trunc(Number(unquoteYamlScalar(valRaw)) || 1));
          currentItem.数量 = qty;
        } else if (key === '估值') {
          currentItem.估值 = normalizeMoneyAmount(unquoteYamlScalar(valRaw), 0);
        } else if (key === '描述') {
          currentItem.描述 = unquoteYamlScalar(valRaw);
        } else if (key === '位置') {
          currentItem.位置 = unquoteYamlScalar(valRaw);
        } else if (key === '已装备' || key === '标星' || key === '剧情关键') {
          const rawBool = unquoteYamlScalar(valRaw).toLowerCase();
          currentItem[key] = rawBool === 'true' || rawBool === '1' || rawBool === '是';
        } else {
          currentItem[key] = unquoteYamlScalar(valRaw);
        }
        continue;
      }
      if (indent >= 6 && currentItem && inEffects && currentItem.效果) {
        currentItem.效果[key] = unquoteYamlScalar(valRaw);
      }
    }
    const hasData = out.金钱 > 0
      || out.硬通货.诺彭金币 > 0 || out.硬通货.以太结晶 > 0 || out.硬通货.起源碎片 > 0
      || Object.keys(out.装备).length > 0
      || Object.keys(out.背包).length > 0
      || Object.keys(out.素材).length > 0
      || Object.keys(out.资产).length > 0;
    return hasData ? out : null;
  }

  function hasAnyItemContent(record) {
    if (!record || typeof record !== 'object') return false;
    const hasKeys = obj => Boolean(obj && typeof obj === 'object' && Object.keys(obj).some(k => k && !k.startsWith('$')));
    const bag = record.背包;
    if (bag && typeof bag === 'object' && (hasKeys(bag.装备) || hasKeys(bag.背包) || hasKeys(bag.素材))) return true;
    return false;
  }

  function hasAnyInventoryContent(record) {
    if (!record || typeof record !== 'object') return false;
    if (hasAnyItemContent(record)) return true;
    if (normalizeMoneyAmount(record.金钱, 0) > 0) return true;
    const hc = record.硬通货;
    if (hc && typeof hc === 'object' && (
      normalizeMoneyAmount(hc.诺彭金币, 0) > 0
      || normalizeMoneyAmount(hc.以太结晶, 0) > 0
      || normalizeMoneyAmount(hc.起源碎片, 0) > 0
    )) return true;
    const hasKeys = obj => Boolean(obj && typeof obj === 'object' && Object.keys(obj).some(k => k && !k.startsWith('$')));
    if (hasKeys(record.资产)) return true;
    return false;
  }

  function shouldHydrateStarterLoadout(record, profile) {
    if (!profile?.starterLoadout || !record || typeof record !== 'object') return false;
    if (record.初始装备已载入 === true) return false;
    return !hasAnyItemContent(record);
  }

  // 档案会被不同作品复用。只在首次装载时决定是否发放本地资金，不能改缓存或重算存档余额。
  function isNativeStarterProfile(profile, world) {
    const id = safeText(profile?.id).trim().toUpperCase();
    const work = safeText(profile?.workId || profile?.work).trim().toLowerCase();
    if (profile?.isGuest || work === 'guest' || id.startsWith('GUEST-')) return false;
    const active = resolveUiWorkId(world);
    const origin = workIdFromCode(id.split('-')[0]) || work;
    if (world?.模式 === '自由模式' && active === 'fc' && WORK_NATIVE_SHARED_CHARACTERS.fc.has(id)) return false;
    return Boolean(WORKS[active] && (origin === active || WORK_NATIVE_SHARED_CHARACTERS[active]?.has(id)));
  }

  const GUEST_HOMES = Object.freeze({
    CARTETHYIA: '索拉里斯·黎那汐塔', AEMEATH: '索拉里斯·拉海洛',
    YESHUNGUANG: '新艾利都·云岿山', YIXUAN: '新艾利都·云岿山', MIYABI: '新艾利都',
    FRIEREN: '芙莉莲原世界', AMBER: '提瓦特·蒙德', KANZAKI: '神裂火织原世界', MIKOTO: '学园都市',
  });

  // 共用本作名单和时代版本判断。身份取稳定 ID，不能按同名角色套用另一段人生。
  function arrivalSource(id, world) {
    const key = safeText(id).trim().toUpperCase();
    if (key.startsWith('GUEST-CHAR-')) return GUEST_HOMES[key.split('-')[2]] || '异域';
    if (!/^(XB[123X]|TORNA|FC|FR)-CHAR-/.test(key)) return '';
    return isNativeStarterProfile({ id: key }, world) ? '' : key.split('-')[0];
  }

  function syncArrivalHistory(record, id, world) {
    const origin = arrivalSource(id, world);
    if (!record || isUnavailableRole(record) || (!origin && !record.已知信息?.接触进展)) return false;
    const info = record.已知信息 ??= {};
    let changed = false;
    if (origin && !info.来源世界) { info.来源世界 = origin; changed = true; }
    if (origin && world?.模式 === '自由模式' && !info.降临方式 && !info.降临补充) {
      info.降临方式 = '时空隧道';
      info.降临补充 = '被来历不明的时空隧道卷入，出口分散在各地。';
      info.抵达时间 ||= '开局时';
      if (info.抵达时间 === '开局时') info.适应阶段 ||= '初临';
      changed = true;
    }
    // 仅首次建档补默认时间。保留玩家指定的过去及已装载的旧存档。
    const originTime = Object.hasOwn(FC_CAST, id) ? '巨神界决战一年后' : GUEST_REGISTRY[id]?.defaultOriginTime;
    if (originTime && !info.来源时点 && (!record.初始装备已载入 || world?.模式 === '自由模式')) {
      info.来源时点 = originTime;
      changed = true;
    }
    // 旧档和已在当地生活的角色不推定刚穿越。只把实际会合推进一次。
    if (record.当前在场 === true && !record.即时状态?.据点待命
      && ['旅途伏笔', '远端初联', '据点待命'].includes(info.接触进展)) {
      info.接触进展 = '已会合';
      changed = true;
    }
    return changed;
  }

  function applyStarterLoadoutToRecord(record, profile, world) {
    if (!shouldHydrateStarterLoadout(record, profile)) return false;
    const cloned = JSON.parse(JSON.stringify(profile.starterLoadout));
    const funds = isNativeStarterProfile(profile, world) ? cloned : null;
    // 登场当轮的真实交易和旧档已有余额优先。跨界时只跳过赠款，装备与随身物照常载入。
    const existingMoney = normalizeMoneyAmount(record.金钱, 0);
    record.金钱 = existingMoney > 0 ? existingMoney : normalizeMoneyAmount(funds?.金钱, 0);
    const curHc = record.硬通货 && typeof record.硬通货 === 'object' ? record.硬通货 : {};
    const curNopon = normalizeMoneyAmount(curHc.诺彭金币, 0);
    const curEther = normalizeMoneyAmount(curHc.以太结晶, 0);
    const curShard = normalizeMoneyAmount(curHc.起源碎片, 0);
    const hasExistingHc = curNopon > 0 || curEther > 0 || curShard > 0;
    record.硬通货 = hasExistingHc
      ? { 诺彭金币: curNopon, 以太结晶: curEther, 起源碎片: curShard }
      : {
        诺彭金币: normalizeMoneyAmount(funds?.硬通货?.诺彭金币, 0),
        以太结晶: normalizeMoneyAmount(funds?.硬通货?.以太结晶, 0),
        起源碎片: normalizeMoneyAmount(funds?.硬通货?.起源碎片, 0),
      };
    record.背包 = {
      装备: cloned.装备 && typeof cloned.装备 === 'object' ? cloned.装备 : {},
      背包: cloned.背包 && typeof cloned.背包 === 'object' ? cloned.背包 : {},
      素材: cloned.素材 && typeof cloned.素材 === 'object' ? cloned.素材 : {},
    };
    const hasExistingAssets = Boolean(
      record.资产 && typeof record.资产 === 'object' && Object.keys(record.资产).some(k => k && !k.startsWith('$')),
    );
    if (!hasExistingAssets) {
      record.资产 = cloned.资产 && typeof cloned.资产 === 'object' ? cloned.资产 : {};
    }
    record.初始装备已载入 = true;
    return true;
  }

  function classifyAssetType(rawType = '', name = '', detail = '') {
    const t = safeText(rawType).trim();
    if (ASSET_CATEGORIES.includes(t)) return t;
    const text = `${t} ${safeText(name)} ${safeText(detail)}`;
    if (/船|艇|飞空艇|机偶|车|载具|战舰|潜艇|doll|skell/i.test(text)) return '载具';
    if (/店|铺|商行|工坊|权利书|旅店|酒馆|茶室|商铺|摊位/.test(text)) return '店铺';
    return '住房';
  }

  function buildRealEstateAssets(rawAssets) {
    if (!rawAssets || typeof rawAssets !== 'object' || Array.isArray(rawAssets)) return [];
    const list = [];
    Object.entries(rawAssets).forEach(([id, item]) => {
      if (!id || id.startsWith('$')) return;
      const isObj = Boolean(item && typeof item === 'object' && !Array.isArray(item));
      const name = isObj ? statusText(item.显示名 || id, '未命名资产') : statusText(id, '未命名资产');
      const detail = isObj ? statusText(item.描述, '') : statusText(item, '');
      const assetType = classifyAssetType(isObj ? item.类型 : '', name, detail);
      const location = isObj ? statusText(item.位置, '') : '';
      const status = isObj ? statusText(item.状态, '正常') : '正常';
      const valuation = isObj ? normalizeMoneyAmount(item.估值, 0) : 0;
      const rawTags = isObj && Array.isArray(item.标签) ? item.标签.map(t => safeText(t).trim()).filter(Boolean) : [];
      const tags = [...new Set([assetType, status !== '正常' ? status : '', ...rawTags].filter(Boolean))].slice(0, 4);
      const effects = {};
      if (location) effects['所在地'] = location;
      if (status) effects['当前状态'] = status;
      if (detail) effects['产权与说明'] = detail;
      const explicitQuality = isObj && QUALITY_META[safeText(item.品质).trim()] ? safeText(item.品质).trim() : '';
      const quality = explicitQuality || (valuation >= 50000 ? '传说' : (valuation >= 12000 ? '史诗' : '稀有'));
      list.push({
        id,
        itemKey: `asset:${id}`,
        isAsset: true,
        category: '资产',
        subType: assetType,
        quality,
        qualityCls: QUALITY_META[quality]?.cls || 'q-rare',
        name,
        qtyRaw: '1处',
        qtyBadge: '×1',
        source: location,
        usage: detail,
        limits: '',
        valuation,
        tags,
        effects,
        equipped: false,
        starred: statusStarredItems.has(`asset:${id}`),
        meta: [assetType, location].filter(Boolean).join(' · '),
        detail,
      });
    });
    return list;
  }

  function buildPlayerInventoryBuckets(holdings) {
    const buckets = { 装备: [], 背包: [], 素材: [] };
    const pushFrom = (obj, bucket, subLabel, sourceGroup) => {
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return;
      Object.entries(obj).forEach(([id, item]) => {
        if (!id || id.startsWith('$')) return;
        const row = normalizeInventoryEntryRow(id, item, bucket, subLabel, sourceGroup);
        buckets[bucket].push(row);
      });
    };
    pushFrom(holdings?.装备, '装备', '装备', '装备');
    pushFrom(holdings?.背包, '背包', '背包', '背包');
    pushFrom(holdings?.素材, '素材', '素材', '素材');
    const assets = buildRealEstateAssets(holdings?.资产);
    return {
      ...buckets,
      assets,
      all: [...buckets.装备, ...buckets.背包, ...buckets.素材],
    };
  }

  function buildNpcInventoryBuckets(source) {
    const buckets = { 装备: [], 背包: [], 素材: [] };
    const pushStructured = (obj, bucket) => {
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return;
      Object.entries(obj).forEach(([id, item]) => {
        if (!id || id.startsWith('$')) return;
        const row = normalizeInventoryEntryRow(id, item, bucket, bucket, bucket);
        buckets[bucket].push(row);
      });
    };
    const bag = source?.背包 && typeof source.背包 === 'object' ? source.背包 : null;
    if (bag) {
      pushStructured(bag.装备, '装备');
      pushStructured(bag.背包, '背包');
      pushStructured(bag.素材, '素材');
    }
    const assets = buildRealEstateAssets(source?.资产);
    return {
      ...buckets,
      assets,
      all: [...buckets.装备, ...buckets.背包, ...buckets.素材],
    };
  }

  function resolveStatRoleKey(statData, roleId, fallbackName = '') {
    const rawId = safeText(roleId).trim();
    if (!rawId || rawId === PLAYER_CHARACTER_ID || rawId === 'user' || rawId === 'player') return PLAYER_CHARACTER_ID;
    const roles = statData?.角色状态;
    if (roles && typeof roles === 'object' && !Array.isArray(roles)) {
      if (Object.hasOwn(roles, rawId) && roles[rawId] && typeof roles[rawId] === 'object') return rawId;
      // Never charge a different era's namesake when a stable ID has no wallet.
      if (/-(?:CHAR|BLADE)-/i.test(rawId)) return rawId;
      const cleanName = safeText(fallbackName).trim();
      const targetKey = normalizeCharacterProfileKey(rawId);
      const nameKey = normalizeCharacterProfileKey(cleanName);
      for (const [k, rec] of Object.entries(roles)) {
        if (k === PLAYER_CHARACTER_ID || !rec || typeof rec !== 'object') continue;
        const kNorm = normalizeCharacterProfileKey(k);
        const dNorm = normalizeCharacterProfileKey(rec.显示名 || rec.名称);
        if ((targetKey && (kNorm === targetKey || dNorm === targetKey)) || (nameKey && (kNorm === nameKey || dNorm === nameKey))) {
          return k;
        }
      }
    }
    return rawId;
  }

  function getCharacterMoney(roleId, state = null) {
    return getCharacterCurrency(roleId, '信用点', state);
  }

  function ensurePlayerHoldingsObj(st) {
    st.持有 ??= {};
    if (st.持有.金钱 === undefined || st.持有.金钱 === null) {
      st.持有.金钱 = typeof st.持有.货币 === 'number' && Number.isFinite(st.持有.货币)
        ? Math.max(0, Math.round(st.持有.货币))
        : 1500;
    }
    st.持有.硬通货 ??= {};
    if (st.持有.硬通货.诺彭金币 === undefined) st.持有.硬通货.诺彭金币 = 0;
    if (st.持有.硬通货.以太结晶 === undefined) st.持有.硬通货.以太结晶 = 0;
    if (st.持有.硬通货.起源碎片 === undefined) st.持有.硬通货.起源碎片 = 10;
    st.持有.资产 ??= {};
    st.持有.装备 ??= {};
    st.持有.背包 ??= {};
    st.持有.素材 ??= {};
    if (!Array.isArray(st.持有._收支账本)) st.持有._收支账本 = [];
    delete st.持有.道具;
    delete st.持有.武器;
    delete st.持有.收支账本;
    return st.持有;
  }

  async function adjustCharacterCurrency({
    roleId = PLAYER_CHARACTER_ID,
    currencyId = '信用点',
    delta = 0,
    summary = '',
    gameTime = '',
    allowClamp = false,
    roleName = '',
  } = {}) {
    const curId = normalizeCurrencyId(currencyId);
    const amt = Math.round(Number(delta) || 0);
    if (!amt) return { ok: false, reason: '数量无效', currencyId: curId, balance: getCharacterCurrency(roleId, curId) };
    let outcome = { ok: false, reason: '未读取到 MVU 存档状态', currencyId: curId, balance: 0, prevBalance: 0, unit: curId };
    const result = await commitMvuChanges(data => {
      if (!data?.stat_data || typeof data.stat_data !== 'object') return false;
      const st = data.stat_data;
      const holdings = ensurePlayerHoldingsObj(st);
      const resolved = resolveStatRoleKey(st, roleId, roleName);
      if (resolved === PLAYER_CHARACTER_ID) {
        const cur = getCharacterCurrency(PLAYER_CHARACTER_ID, curId, st);
        let next = cur + amt;
        let applied = amt;
        if (next < 0) {
          if (!allowClamp) {
            outcome = { ok: false, reason: `${curId}不足（当前仅剩 ${cur.toLocaleString('en-US')} ${curId}）`, currencyId: curId, balance: cur, prevBalance: cur, unit: curId };
            return false;
          }
          applied = -cur;
          next = 0;
        }
        const safeNext = normalizeMoneyAmount(next, 0);
        if (curId === '信用点') {
          holdings.金钱 = safeNext;
        } else {
          holdings.硬通货[curId] = safeNext;
        }
        if (summary) {
          const tLabel = safeText(gameTime || st.世界?.时间点 || '近期').trim();
          const sign = applied > 0 ? `+${applied}` : `${applied}`;
          const prev = Array.isArray(holdings._收支账本) ? holdings._收支账本.slice() : [];
          prev.push(`[${tLabel}] ${safeText(summary).trim()} (${sign} ${curId})｜终端已结算`);
          holdings._收支账本 = prev.slice(-10);
        }
        outcome = { ok: true, currencyId: curId, balance: safeNext, prevBalance: cur, applied, unit: curId };
        return true;
      }
      st.角色状态 ??= {};
      const rec = Object.hasOwn(st.角色状态, resolved) ? st.角色状态[resolved] : null;
      if (!rec || typeof rec !== 'object') {
        outcome = { ok: false, reason: '角色钱包未建档', currencyId: curId, applied: 0, unrecordedNpc: true };
        return false;
      }
      const cur = getCharacterCurrency(resolved, curId, st);
      let next = cur + amt;
      let applied = amt;
      if (next < 0) {
        if (!allowClamp) {
          outcome = { ok: false, reason: `对方${curId}不足（当前 ${cur.toLocaleString('en-US')} ${curId}）`, currencyId: curId, balance: cur, prevBalance: cur, unit: curId };
          return false;
        }
        applied = -cur;
        next = 0;
      }
      const safeNext = normalizeMoneyAmount(next, 0);
      if (curId === '信用点') {
        rec.金钱 = safeNext;
      } else {
        rec.硬通货 ??= { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 0 };
        rec.硬通货[curId] = safeNext;
      }
      if (summary) {
        const tLabel = safeText(gameTime || st.世界?.时间点 || '近期').trim();
        const prev = Array.isArray(holdings._收支账本) ? holdings._收支账本.slice() : [];
        prev.push(`[${tLabel}] ${safeText(summary).trim()}｜终端已结算`);
        holdings._收支账本 = prev.slice(-10);
      }
      outcome = { ok: true, currencyId: curId, balance: safeNext, prevBalance: cur, applied, unit: curId };
      return true;
    }, { source: 'phone-currency-adjust', cancelOnFalse: true });

    if (outcome.ok && result?.data?.stat_data) {
      lastStatusState = null;
      statusStateByChat.delete(currentChatKey());
      clearCharacterModelsCache();
      renderStatusBars(result.data.stat_data, { replaceCache: true, forceRender: true });
    }
    return outcome;
  }

  async function adjustCharacterMoney(opts = {}) {
    return adjustCharacterCurrency({ ...opts, currencyId: opts.currencyId || '信用点' });
  }

  /** Atomically adjust player MVU currency (信用点/金钱 or 硬通货), clamped >= 0. */
  async function adjustPlayerCurrency(deltaOrOpts, reasonArg = '', extraOpts = null) {
    const opts = deltaOrOpts && typeof deltaOrOpts === 'object' && !Array.isArray(deltaOrOpts)
      ? deltaOrOpts
      : { delta: deltaOrOpts, reason: reasonArg, ...(extraOpts && typeof extraOpts === 'object' ? extraOpts : {}) };
    const rawDelta = Number(opts.delta);
    const amt = Number.isFinite(rawDelta) ? Math.trunc(rawDelta) : 0;
    const currencyId = normalizeCurrencyId(opts.currencyId || opts.currency || '信用点');
    const reason = safeText(opts.reason ?? opts.summary ?? '').trim().slice(0, 120);
    if (!isSafeObjectKey(currencyId)) {
      return { ok: false, before: 0, after: 0, delta: 0, reason: '币种无效' };
    }
    if (!amt) {
      const cur = getCharacterCurrency(PLAYER_CHARACTER_ID, currencyId);
      return { ok: false, before: cur, after: cur, delta: 0, currencyId, balance: cur, reason: '数量无效' };
    }
    const res = await adjustCharacterCurrency({
      roleId: PLAYER_CHARACTER_ID,
      currencyId,
      delta: amt,
      summary: reason,
      gameTime: safeText(opts.gameTime).trim(),
      allowClamp: true,
    });
    if (!res?.ok) {
      const cur = Number.isFinite(Number(res?.balance)) ? Number(res.balance) : 0;
      return {
        ok: false,
        before: Number.isFinite(Number(res?.prevBalance)) ? Number(res.prevBalance) : cur,
        after: cur,
        delta: 0,
        currencyId,
        balance: cur,
        reason: safeText(res?.reason || '调整货币失败'),
      };
    }
    const before = Number(res.prevBalance) || 0;
    const after = Number(res.balance) || 0;
    return {
      ok: true,
      before,
      after,
      delta: after - before,
      currencyId,
      balance: after,
    };
  }

  async function transferCurrencyBetweenCharacters({
    fromId = PLAYER_CHARACTER_ID,
    toId = '',
    currencyId = '信用点',
    amount = 0,
    note = '',
    gameTime = '',
    fromName = '',
    toName = '',
  } = {}) {
    const curId = normalizeCurrencyId(currencyId);
    const cleanAmt = Number(amount);
    if (!Number.isSafeInteger(cleanAmt) || cleanAmt <= 0 || cleanAmt > 999999999) return { ok: false, reason: '转账数量必须大于 0' };
    let outcome = { ok: false, reason: '未读取到 MVU 存档状态', currencyId: curId };
    const result = await commitMvuChanges(data => {
      if (!data?.stat_data || typeof data.stat_data !== 'object') return false;
      const st = data.stat_data;
      const holdings = ensurePlayerHoldingsObj(st);
      st.角色状态 ??= {};
      const srcKey = resolveStatRoleKey(st, fromId, fromName);
      const dstKey = resolveStatRoleKey(st, toId, toName);
      if (!dstKey || srcKey === dstKey) {
        outcome = { ok: false, reason: '收款方无效', currencyId: curId };
        return false;
      }
      const srcIsPlayer = srcKey === PLAYER_CHARACTER_ID;
      const dstIsPlayer = dstKey === PLAYER_CHARACTER_ID;
      const validWallet = key => key === PLAYER_CHARACTER_ID || (Object.hasOwn(st.角色状态, key) && st.角色状态[key] && typeof st.角色状态[key] === 'object');
      if (!validWallet(srcKey) || !validWallet(dstKey)) {
        outcome = { ok: false, reason: '角色钱包未建档', currencyId: curId };
        return false;
      }
      const dstCur = getCharacterCurrency(dstKey, curId, st);
      if (dstCur + cleanAmt > 999999999) {
        outcome = { ok: false, reason: '收款方余额超过上限', currencyId: curId };
        return false;
      }
      const srcCur = getCharacterCurrency(srcKey, curId, st);
      if (srcCur < cleanAmt) {
        outcome = { ok: false, reason: `${curId}不足（当前可用 ${srcCur.toLocaleString('en-US')} ${curId}）`, currencyId: curId, fromBalance: srcCur, unit: curId };
        return false;
      }
      const nextSrc = Math.max(0, srcCur - cleanAmt);
      const writeVal = (key, isP, val) => {
        if (isP) {
          if (curId === '信用点') {
            holdings.金钱 = val;
          } else {
            holdings.硬通货[curId] = val;
          }
        } else if (st.角色状态[key] && typeof st.角色状态[key] === 'object') {
          if (curId === '信用点') st.角色状态[key].金钱 = val;
          else {
            st.角色状态[key].硬通货 ??= { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 0 };
            st.角色状态[key].硬通货[curId] = val;
          }
        }
      };
      writeVal(srcKey, srcIsPlayer, nextSrc);
      const nextDst = normalizeMoneyAmount(dstCur + cleanAmt, cleanAmt);
      writeVal(dstKey, dstIsPlayer, nextDst);

      const tLabel = safeText(gameTime || st.世界?.时间点 || '近期').trim();
      const notePart = safeText(note).trim() ? `（备注：${safeText(note).trim()}）` : '';
      const line = srcIsPlayer
        ? `[${tLabel}] 向 ${toName || dstKey} 转账 -${cleanAmt} ${curId}${notePart}｜终端已结算`
        : `[${tLabel}] 收到 ${fromName || srcKey} 转账 +${cleanAmt} ${curId}${notePart}｜终端已结算`;
      const prev = Array.isArray(holdings._收支账本) ? holdings._收支账本.slice() : [];
      prev.push(line);
      holdings._收支账本 = prev.slice(-10);

      outcome = {
        ok: true,
        currencyId: curId,
        amount: cleanAmt,
        unit: curId,
        fromBalance: nextSrc,
        toBalance: nextDst,
        ledgerLine: line,
      };
      return true;
    }, { source: 'phone-transfer', cancelOnFalse: true });

    if (outcome.ok && result?.data?.stat_data) {
      lastStatusState = null;
      statusStateByChat.delete(currentChatKey());
      clearCharacterModelsCache();
      renderStatusBars(result.data.stat_data, { replaceCache: true, forceRender: true });
    }
    return outcome;
  }

  async function transferMoneyBetweenCharacters(opts = {}) {
    return transferCurrencyBetweenCharacters({ ...opts, currencyId: opts.currencyId || '信用点' });
  }

  async function toggleInventoryItemEquipped(ownerId, itemId, sourceGroup = '') {
    const result = await commitMvuChanges(data => {
      const st = data.stat_data;
      if (!isSafeObjectKey(itemId) || (ownerId && !isSafeObjectKey(ownerId))) return false;
      const resolved = resolveStatRoleKey(st, ownerId);
      const bag = resolved === PLAYER_CHARACTER_ID ? st.持有 : st.角色状态?.[resolved]?.背包;
      if (!bag || typeof bag !== 'object' || Array.isArray(bag)) return false;
      const groups = ['装备', '背包'];
      const sources = groups.filter(key => Object.hasOwn(bag[key] ?? {}, itemId));
      if (sources.length > 1) {
        HOST.toastr?.warning?.('装备栏和背包里都有这个编号的物品，已保留两件。请先修改其中一件的编号。');
        return false;
      }
      const from = sourceGroup || sources[0];
      if (!from || from !== sources[0]) return false;
      const to = from === '装备' ? '背包' : '装备';
      if (groups.some(key => bag[key] != null && (typeof bag[key] !== 'object' || Array.isArray(bag[key])))) return false;
      const item = bag[from][itemId];
      if (item == null) return false;
      bag[to] ??= {};
      bag[to][itemId] = typeof item === 'object' ? { ...item, 已装备: to === '装备' } : item;
      delete bag[from][itemId];
      return true;
    }, { source: 'status-equip-toggle', cancelOnFalse: true });
    if (result?.changed && result.mutatorResult === true) {
      lastStatusState = null;
      statusStateByChat.delete(currentChatKey());
      clearCharacterModelsCache();
      renderStatusBars(result.data.stat_data, { replaceCache: true, forceRender: true });
      return true;
    }
    return false;
  }

  /** Atomically adjust an item in MVU stat_data.持有 (背包/素材/装备) for phone/console sync. */
  async function adjustPlayerInventoryItem(nameOrOpts, delta = 1, meta = null) {
    const opts = nameOrOpts && typeof nameOrOpts === 'object' && !Array.isArray(nameOrOpts)
      ? nameOrOpts
      : { name: nameOrOpts, delta, ...(meta && typeof meta === 'object' ? meta : {}) };
    const itemName = safeText(opts.name ?? opts.显示名 ?? opts.id).trim();
    if (!itemName || itemName.length > 80 || itemName.startsWith('$')
      || itemName === '__proto__' || itemName === 'constructor' || itemName === 'prototype') {
      return { ok: false, reason: '道具名称无效' };
    }
    const rawDelta = Number(opts.delta);
    const amt = Number.isFinite(rawDelta) ? Math.trunc(rawDelta) : 0;
    if (!amt) {
      return { ok: false, reason: '数量变化必须为非零整数', name: itemName };
    }
    const rawBucket = safeText(opts.bucket ?? opts.group ?? opts.分组).trim();
    const explicitBucket = ['装备', '背包', '素材'].includes(rawBucket) ? rawBucket : '';
    const allowClamp = opts.allowClamp === true;
    const summary = safeText(opts.summary).trim();
    const gameTime = safeText(opts.gameTime).trim();

    let outcome = { ok: false, reason: '未读取到 MVU 存档状态', name: itemName, bucket: explicitBucket || '背包', quantity: 0, prevQuantity: 0 };
    const result = await commitMvuChanges(data => {
      if (!data?.stat_data || typeof data.stat_data !== 'object') return false;
      const st = data.stat_data;
      const holdings = ensurePlayerHoldingsObj(st);
      const findExistingKey = map => {
        if (!map || typeof map !== 'object' || Array.isArray(map)) return '';
        if (Object.prototype.hasOwnProperty.call(map, itemName)) return itemName;
        const targetLower = itemName.toLowerCase();
        return Object.keys(map).find(k => {
          if (!k || k.startsWith('$')) return false;
          const entry = map[k];
          const disp = entry && typeof entry === 'object' ? safeText(entry.显示名).trim() : '';
          return k.toLowerCase() === targetLower || (disp && disp.toLowerCase() === targetLower);
        }) || '';
      };

      let targetBucket = explicitBucket;
      let existingKey = targetBucket ? findExistingKey(holdings[targetBucket]) : '';
      if (!targetBucket) {
        for (const candidateBucket of ['背包', '素材', '装备']) {
          const hit = findExistingKey(holdings[candidateBucket]);
          if (hit) {
            targetBucket = candidateBucket;
            existingKey = hit;
            break;
          }
        }
        if (!targetBucket) targetBucket = '背包';
      }

      const targetMap = holdings[targetBucket] ?? (holdings[targetBucket] = {});
      const itemKey = existingKey || itemName;
      const rawExisting = existingKey ? targetMap[existingKey] : undefined;
      const existingObj = rawExisting && typeof rawExisting === 'object' && !Array.isArray(rawExisting) ? rawExisting : null;
      const prevQty = rawExisting === undefined
        ? 0
        : (existingObj && existingObj.数量 !== undefined && Number.isFinite(Number(existingObj.数量))
          ? Math.max(0, Math.trunc(Number(existingObj.数量)))
          : 1);

      let nextQty = prevQty + amt;
      if (nextQty < 0) {
        if (!allowClamp) {
          outcome = { ok: false, reason: `${itemName}数量不足（当前 ${prevQty}）`, name: itemName, bucket: targetBucket, quantity: prevQty, prevQuantity: prevQty };
          return false;
        }
        nextQty = 0;
      }

      if (nextQty === 0) {
        if (rawExisting === undefined) {
          outcome = { ok: true, name: itemName, bucket: targetBucket, quantity: 0, prevQuantity: 0, applied: 0, removed: true };
          return false;
        }
        delete targetMap[itemKey];
      } else {
        const defaultType = targetBucket === '素材' ? '素材' : (targetBucket === '装备' ? '武器' : '消耗品');
        const nextEntry = {
          ...(existingObj || {}),
          显示名: statusText(existingObj?.显示名 || opts.显示名 || opts.displayName, itemName),
          品质: statusText(opts.品质 ?? opts.quality ?? existingObj?.品质, '稀有'),
          类型: statusText(opts.类型 ?? opts.type ?? existingObj?.类型, defaultType),
          位置: statusText(opts.位置 ?? opts.slot ?? existingObj?.位置, ''),
          数量: nextQty,
          描述: statusText(
            opts.描述 ?? opts.desc ?? opts.description ?? existingObj?.描述,
            typeof rawExisting === 'string' ? rawExisting : '随身携带道具',
          ),
          已装备: targetBucket === '装备' ? true : Boolean(opts.已装备 ?? existingObj?.已装备 ?? false),
        };
        const source = statusText(opts.来源 ?? opts.source ?? existingObj?.来源, '');
        if (source) nextEntry.来源 = source;
        if (opts.效果 && typeof opts.效果 === 'object' && !Array.isArray(opts.效果)) {
          nextEntry.效果 = { ...(existingObj?.效果 || {}), ...opts.效果 };
        }
        targetMap[itemKey] = nextEntry;
      }

      if (summary) {
        const applied = nextQty - prevQty;
        const tLabel = safeText(gameTime || st.世界?.时间点 || '近期').trim();
        const sign = applied > 0 ? `+${applied}` : `${applied}`;
        const prev = Array.isArray(holdings._收支账本) ? holdings._收支账本.slice() : [];
        prev.push(`[${tLabel}] ${summary} (${itemName} ${sign})｜终端已同步`);
        holdings._收支账本 = prev.slice(-10);
      }

      outcome = {
        ok: true,
        name: itemName,
        key: itemKey,
        bucket: targetBucket,
        prevQuantity: prevQty,
        quantity: nextQty,
        applied: nextQty - prevQty,
        removed: nextQty === 0,
      };
      return true;
    }, { source: 'phone-inventory-adjust' });

    if (outcome.ok && result?.data?.stat_data) {
      lastStatusState = null;
      statusStateByChat.delete(currentChatKey());
      clearCharacterModelsCache();
      renderStatusBars(result.data.stat_data, { replaceCache: true, forceRender: true });
    }
    return outcome;
  }

  function getGuestRegistry() {
    return GUEST_REGISTRY;
  }

  function getOpeningGuestSelections() {
    return getOpeningGuestSelectionsRaw();
  }

  function getCharacterFormState(roleId, state = null) {
    const cleanId = safeText(roleId).trim();
    if (!isSafeObjectKey(cleanId)) {
      return { ok: false, reason: '角色标识无效' };
    }
    const st = state || findMvuData()?.data?.stat_data || lastKnownStatusState() || {};
    const group = recordFormGroup(cleanId, st);
    const resolvedKey = resolveMultiFormRoleKey(st, cleanId);
    const rec = resolvedKey ? st?.角色状态?.[resolvedKey] : null;
    const activeForm = group ? resolveActiveFormForRecord(group, rec, cleanId) : null;
    return {
      ok: true,
      roleId: group?.roleId || resolvedKey || cleanId,
      storageKey: resolvedKey || '',
      exists: Boolean(rec && typeof rec === 'object'),
      isMultiForm: Boolean(group),
      activeFormId: activeForm?.formId || '',
      activeFormName: activeForm?.displayName || statusText(rec?.当前形态 || rec?.显示名, ''),
      displayName: activeForm?.displayName || statusText(rec?.显示名, cleanId),
      title: activeForm?.title || statusText(rec?.身份标签, ''),
      accentColor: activeForm?.accentColor || '',
      avatarUrl: activeForm?.avatars?.[0] || '',
      portraitUrl: activeForm?.portraits?.[0] || '',
      equippedChip: statusText(rec?.已装配晶片, ''),
      inScene: Boolean(rec && normalizePresenceValue(rec.当前在场) === true),
      affection: rec ? normalizeAffection(rec.好感度) : 0,
      trust: rec ? normalizeTrust(rec.信任度) : 0,
      desire: rec ? normalizeDesire(rec.情欲度) : 0,
      availableForms: group
        ? group.forms.map(f => ({
          formId: f.formId,
          displayName: f.displayName,
          title: f.title,
          accentColor: f.accentColor,
          avatarUrl: f.avatars?.[0] || '',
          portraitUrl: f.portraits?.[0] || '',
          wbProId: f.wbProId,
          wbLiteId: f.wbLiteId,
        }))
        : [],
    };
  }

  async function switchCharacterForm(roleId, formId, opts = {}) {
    const cleanRoleId = safeText(roleId).trim();
    const cleanFormId = safeText(formId).trim();
    if (!isSafeObjectKey(cleanRoleId) || !isSafeObjectKey(cleanFormId)) {
      return { ok: false, reason: '角色或形态标识无效' };
    }
    const currentSnap = findMvuData()?.data?.stat_data || lastKnownStatusState() || {};
    const group = recordFormGroup(cleanRoleId, currentSnap)
      || (!currentSnap.角色状态?.[cleanRoleId] && findMultiFormGroup(opts.expectedRoleId, currentSnap));
    if (!group || (opts.expectedRoleId && opts.expectedRoleId !== group.roleId)) {
      return { ok: false, reason: '该角色不支持多形态切换' };
    }
    const targetForm = findFormInGroup(group, cleanFormId);
    if (!targetForm) {
      return { ok: false, reason: `未找到形态：${cleanFormId}` };
    }

    let outcome = { ok: false, reason: '未读取到 MVU 存档状态', roleId: group.roleId, formId: targetForm.formId };
    const chatKey = currentChatKey();
    pendingFormWrites += 1;
    let result;
    try {
      result = await commitMvuChanges(data => {
        if (!data?.stat_data || typeof data.stat_data !== 'object') return false;
        const st = data.stat_data;
        const targetKey = resolveMultiFormRoleKey(st, cleanRoleId, group.roleId);
        const rec = targetKey ? st.角色状态?.[targetKey] : null;
        if (!rec || typeof rec !== 'object') {
          outcome = { ok: false, reason: '目标角色尚未入队或不在存档中', roleId: group.roleId, formId: targetForm.formId };
          return false;
        }
        if (recordFormGroup(targetKey, st, rec) !== group) {
          outcome = { ok: false, reason: '角色资料已更新，请重新选择形态' };
          return false;
        }
        const switching = resolveActiveFormForRecord(group, rec, targetKey)?.formId !== targetForm.formId;
        const changed = applyFormFieldsToRoleRecord(group, rec, targetForm, switching);
        outcome = {
          ok: true,
          changed,
          roleId: group.roleId,
          storageKey: targetKey,
          formId: targetForm.formId,
          formName: targetForm.displayName,
          displayName: targetForm.displayName,
          title: targetForm.title,
          avatarUrl: targetForm.avatars?.[0] || '',
          portraitUrl: targetForm.portraits?.[0] || '',
          accentColor: targetForm.accentColor,
          affection: normalizeAffection(rec.好感度),
          trust: normalizeTrust(rec.信任度),
          desire: normalizeDesire(rec.情欲度),
        };
        return changed;
      }, { source: opts.source ? `form-switch:${opts.source}` : 'form-switch', formSwitch: true, forceTimestamp: true, cancelOnFalse: true });
    } finally {
      pendingFormWrites -= 1;
    }
    if (!outcome.ok) return outcome;
    if (chatKey !== currentChatKey()) return { ok: false, reason: '聊天已切换' };
    lastSyncedFormByRole.set(chatKey + '::' + outcome.storageKey, targetForm.formId);
    lastSyncedFormByRole.set(chatKey + '::' + group.roleId, targetForm.formId);

    const clearVisualKey = key => {
      if (!key) return;
      statusVisualIndex.delete(`${key}:avatar`);
      statusVisualIndex.delete(`${key}:portrait`);
      latestRootUiStateAdapter?.visualIndexMap?.delete?.(`${key}:avatar`);
      latestRootUiStateAdapter?.visualIndexMap?.delete?.(`${key}:portrait`);
    };
    clearVisualKey(outcome.storageKey);
    clearVisualKey(outcome.roleId);
    statusVisualRevision += 1;

    const liveStat = result?.data?.stat_data || findMvuData()?.data?.stat_data || null;
    if (liveStat) {
      lastStatusState = null;
      statusStateByChat.delete(currentChatKey());
      clearCharacterModelsCache();
      // 和切换队友共用当前楼层的刷新路径。整楼被替换时再重新查找状态栏。
      const targetRoot = opts.root?.isConnected ? opts.root : null;
      renderStatusBars(liveStat, { targetRoot, replaceCache: true, forceRender: true });
    }
    dispatchFormChangedEvent({
      roleId: outcome.roleId,
      storageKey: outcome.storageKey,
      formId: outcome.formId,
      formName: outcome.formName,
      displayName: outcome.displayName,
      title: outcome.title,
      avatarUrl: outcome.avatarUrl,
      portraitUrl: outcome.portraitUrl,
      accentColor: outcome.accentColor,
      source: safeText(opts.source || 'switchCharacterForm'),
    });
    const wbRes = await enqueueFormBook(group, targetForm, chatKey);
    if (chatKey !== currentChatKey()) return { ok: false, reason: '聊天已切换' };
    outcome.worldbookUpdated = Boolean(wbRes?.updated);
    outcome.superseded = lastSyncedFormByRole.get(chatKey + '::' + outcome.storageKey) !== targetForm.formId;
    return outcome;
  }

  function syncAiDrivenFormChanges(liveStat, prevStat = null, options = {}) {
    if (pendingFormWrites || !liveStat?.角色状态 || typeof liveStat.角色状态 !== 'object') return false;
    const chatKey = currentChatKey();
    const pendingAsync = [];
    let anyFieldChanged = false;

    Object.entries(liveStat.角色状态).forEach(([id, rec]) => {
      if (id === PLAYER_CHARACTER_ID || !rec || typeof rec !== 'object' || Array.isArray(rec)) return;
      const group = recordFormGroup(id, liveStat, rec);
      if (!group) return;
      const rawCurrent = safeText(rec.当前形态).trim();
      if (!rawCurrent) return;
      const targetForm = findFormInGroup(group, rawCurrent);
      if (!targetForm) return;

      const chatRoleKey = `${chatKey}::${id}`;
      const prevKnownFormId = lastSyncedFormByRole.get(chatRoleKey) || '';
      const prevRaw = safeText(prevStat?.角色状态?.[id]?.当前形态).trim();
      const prevStatForm = prevRaw ? findFormInGroup(group, prevRaw) : null;
      // A mismatched outfit or combat tier can be intentional. Only an actual transition replaces it.
      const switched = prevStatForm
        ? prevStatForm.formId !== targetForm.formId
        : Boolean(prevKnownFormId && prevKnownFormId !== targetForm.formId && options.source === 'mvu-update-ended');
      const fieldsChanged = applyFormFieldsToRoleRecord(group, rec, targetForm, switched);
      if (fieldsChanged) anyFieldChanged = true;
      if (!switched && !fieldsChanged && (!prevKnownFormId || prevKnownFormId === targetForm.formId)) {
        lastSyncedFormByRole.set(chatRoleKey, targetForm.formId);
        return;
      }
      lastSyncedFormByRole.set(chatRoleKey, targetForm.formId);
      lastSyncedFormByRole.set(`${chatKey}::${group.roleId}`, targetForm.formId);
      statusVisualIndex.delete(`${id}:avatar`);
      statusVisualIndex.delete(`${id}:portrait`);
      latestRootUiStateAdapter?.visualIndexMap?.delete?.(`${id}:avatar`);
      latestRootUiStateAdapter?.visualIndexMap?.delete?.(`${id}:portrait`);
      statusVisualRevision += 1;
      clearCharacterModelsCache();

      pendingAsync.push({ group, id, targetForm });
    });

    if (pendingAsync.length) {
      pendingFormWrites += 1;
      Promise.resolve().then(async () => {
        try {
          for (const item of pendingAsync) {
            if (chatKey !== currentChatKey()) return;
            await enqueueFormBook(item.group, item.targetForm, chatKey);
            if (chatKey !== currentChatKey()) return;
            if (lastSyncedFormByRole.get(chatKey + '::' + item.id) !== item.targetForm.formId) continue;
            dispatchFormChangedEvent({
              roleId: item.group.roleId,
              storageKey: item.id,
              formId: item.targetForm.formId,
              formName: item.targetForm.displayName,
              displayName: item.targetForm.displayName,
              title: item.targetForm.title,
              avatarUrl: item.targetForm.avatars?.[0] || '',
              portraitUrl: item.targetForm.portraits?.[0] || '',
              accentColor: item.targetForm.accentColor,
              source: safeText(options.source || 'ai-reverse-sync'),
            });
          }
          if (options.commitIfNeeded && anyFieldChanged && !options.insideCommit) {
            await commitMvuChanges(data => {
              const st = data?.stat_data;
              if (!st?.角色状态) return false;
              let touched = false;
              pendingAsync.forEach(({ group, id, targetForm }) => {
                const targetRec = st.角色状态[id];
                if (targetRec && findFormInGroup(group, targetRec.当前形态)?.formId === targetForm.formId
                  && applyFormFieldsToRoleRecord(group, targetRec, targetForm)) touched = true;
              });
              return touched;
            }, { source: 'ai-form-reverse-sync' });
          }
        } finally {
          pendingFormWrites -= 1;
        }
      }).catch(error => console.warn('[XBW] 形态联动更新失败', error));
    }
    return anyFieldChanged;
  }

  async function setCharacterPresence(roleId, inScene, maxSummoned = 3) {
    const cleanRoleId = safeText(roleId).trim();
    if (!isSafeObjectKey(cleanRoleId)) return { ok: false, reason: '角色标识无效' };
    const wantInScene = normalizePresenceValue(inScene);
    if (wantInScene === null) return { ok: false, reason: '无法识别在场状态' };
    const limit = Math.max(1, Math.min(3, Math.trunc(Number(maxSummoned) || 3)));

    let outcome = { ok: false, reason: '未读取到 MVU 存档状态', roleId: cleanRoleId, inScene: wantInScene };
    const result = await commitMvuChanges(data => {
      if (!data?.stat_data || typeof data.stat_data !== 'object') return false;
      const st = data.stat_data;
      const roles = st.角色状态 && typeof st.角色状态 === 'object' ? st.角色状态 : null;
      const targetKey = resolveMultiFormRoleKey(st, cleanRoleId);
      const rec = targetKey ? roles?.[targetKey] : null;
      if (!rec || typeof rec !== 'object') {
        outcome = { ok: false, reason: '角色尚未入队或未记录在当前存档中', roleId: cleanRoleId, inScene: wantInScene };
        return false;
      }
      if (wantInScene && (isUnavailableRole(rec) || isGuestDisabledInOpening(targetKey, st))) {
        outcome = { ...outcome, reason: '该角色当前不可随行，请检查生死状态、行动限制和开局设置。' };
        return false;
      }
      // Count the same roster the phone displays, including owned heroes without a guest ID.
      const roster = HOST.__XBW_PHONE__?.getSummonedCompanions?.(st) ?? Object.entries(roles)
        .filter(([id, role]) => id !== PLAYER_CHARACTER_ID && !isUnavailableRole(role)
          && normalizePresenceValue(role.当前在场) === true && !role.即时状态?.据点待命
          && (role.即时状态?.随行同伴 === true || role.当前关系标签?.同调异刃 || role.当前关系标签?.时空同伴
            || role.当前关系标签?.异域来客 || /^(?:GUEST-CHAR-|XB2-BLADE-)/.test(id)))
        .map(([id]) => ({ id }));
      const wasInScene = roster.some(item => item.id === targetKey);
      const presentOthers = roster.filter(item => item.id !== targetKey).length;

      if (!isFreeWorld(st) && wantInScene && !wasInScene && presentOthers >= limit) {
        const limitMsg = `当前在场随行同伴已达上限（${limit} 位），请先将其他同伴设为据点待命。`;
        outcome = {
          ok: false,
          limitReached: true,
          reason: limitMsg,
          error: limitMsg,
          roleId: targetKey,
          inScene: false,
          currentCount: presentOthers,
          currentInSceneCount: presentOthers,
          maxSummoned: limit,
        };
        return false;
      }

      const rawLocation = typeof st.世界?.地点 === 'string' ? st.世界.地点 : st.世界?.地点?.显示名;
      const location = wantInScene
        ? (safeText(rawLocation).trim() || safeText(st.身份?.所在地点).trim() || resolveWorldLocation(st.世界, '当前场景'))
        : '据点待命';
      const flags = rec.即时状态 ??= {};
      const setFlag = wantInScene ? '随行同伴' : '据点待命';
      const clearFlag = wantInScene ? '据点待命' : '随行同伴';
      let changed = rec.当前在场 !== wantInScene || rec.所在地点 !== location || flags[setFlag] !== true || Object.hasOwn(flags, clearFlag);
      rec.当前在场 = wantInScene;
      rec.所在地点 = location;
      flags[setFlag] = true;
      delete flags[clearFlag];
      if (syncArrivalHistory(rec, targetKey, st.世界)) changed = true;
      outcome = {
        ok: true,
        changed,
        roleId: targetKey,
        inScene: wantInScene,
        currentInSceneCount: wantInScene ? presentOthers + 1 : presentOthers,
        maxSummoned: limit,
      };
      return changed;
    }, { source: 'set-character-presence', cancelOnFalse: true });

    if (outcome.ok && result?.data?.stat_data) {
      lastStatusState = null;
      statusStateByChat.delete(currentChatKey());
      clearCharacterModelsCache();
      renderStatusBars(result.data.stat_data, { replaceCache: true, forceRender: true });
      scheduleAutoSwitchWorldbook(false, 80);
    }
    return outcome;
  }

  function holdingRows(holdings) {
    return buildPlayerInventoryBuckets(holdings).all;
  }

  function playerStatusPaneMarkup() {
    return `
      <div class="xbw-status-status-content" data-field="playerContent">
        <div class="xbw-status-current">
          <div class="xbw-status-monogram xbw-status-avatar-frame" data-field="avatarFrame">
            <img class="xbw-status-avatar-image" data-field="avatar" alt="" decoding="async" referrerpolicy="no-referrer">
            <span data-field="monogram">?</span>
          </div>
          <div>
            <div class="xbw-status-name-row">
              <strong class="xbw-status-name" data-field="name">尚未创建身份</strong>
              <span class="xbw-status-role" data-field="characterRoles">玩家</span>
              <span class="xbw-status-role" data-field="characterGender" hidden>性别：--</span>
              <span class="xbw-status-visual-switches" data-field="visualSwitches">
                <button type="button" class="xbw-status-visual-button" data-xbw-status-action="cycle-avatar" hidden>头像 1/1</button>
                <button type="button" class="xbw-status-visual-button" data-xbw-status-action="cycle-portrait" hidden>立绘 1/1</button>
              </span>
            </div>
            <div class="xbw-status-subtitle" data-field="characterSubtitle">身份、阵营与所在地点</div>
            <div class="xbw-status-form-bar" data-field="formSwitchSlot" hidden></div>
          </div>
        </div>
        <section class="xbw-status-section">
          <h4>身份</h4>
          <div class="xbw-status-detail-grid">
            <div class="xbw-status-detail"><span>性别与代词</span><strong data-field="playerGender">未记录</strong></div>
            <div class="xbw-status-detail"><span>年龄或外观年龄</span><strong data-field="playerAge">未记录</strong></div>
            <div class="xbw-status-detail"><span>种族或出身</span><strong data-field="playerRaceOrigin">未记录</strong></div>
            <div class="xbw-status-detail"><span>身份来历</span><strong data-field="playerIdentityOrigin">未记录</strong></div>
            <div class="xbw-status-detail"><span>是否为原著主角</span><strong data-field="playerOriginalProtagonist">否</strong></div>
            <div class="xbw-status-detail"><span>当前目标</span><strong data-field="playerGoal">未设置</strong></div>
            <div class="xbw-status-detail"><span>生死状态</span><strong data-field="playerAlive">未知</strong></div>
            <div class="xbw-status-detail"><span>所在地点</span><strong data-field="playerLocation">未记录</strong></div>
            <div class="xbw-status-detail"><span>身份档案</span><strong data-field="playerSummary">未记录</strong></div>
          </div>
        </section>
        <section class="xbw-status-section">
          <h4>技能</h4>
          <div class="xbw-status-list" data-field="playerAbilityList"></div>
        </section>
        <section class="xbw-status-section">
          <h4>财产</h4>
          <div class="xbw-status-list" data-field="playerHoldings"></div>
        </section>
        <section class="xbw-status-section">
          <h4>外貌与衣着</h4>
          <div class="xbw-status-detail-grid">
            <div class="xbw-status-detail"><span>外貌</span><strong data-field="outfitAppearance">未记录</strong></div>
            <div class="xbw-status-detail"><span>上装</span><strong data-field="outfitTop">未记录</strong></div>
            <div class="xbw-status-detail"><span>下装</span><strong data-field="outfitBottom">未记录</strong></div>
            <div class="xbw-status-detail"><span>饰品</span><strong data-field="outfitAccessory">未记录</strong></div>
            <div class="xbw-status-detail"><span>其他</span><strong data-field="outfitOther">未记录</strong></div>
          </div>
        </section>
      </div>
    `;
  }

  function characterStatusPaneMarkup() {
    return `
      <div class="xbw-status-status-content" data-field="statusContent">
        <div class="xbw-status-current">
          <div class="xbw-status-monogram xbw-status-avatar-frame" data-field="avatarFrame">
            <img class="xbw-status-avatar-image" data-field="avatar" alt="" decoding="async" referrerpolicy="no-referrer">
            <span data-field="monogram">?</span>
          </div>
          <div>
            <div class="xbw-status-name-row">
              <strong class="xbw-status-name" data-field="name">尚未创建身份</strong>
              <span class="xbw-status-role" data-field="characterRoles">角色</span>
              <span class="xbw-status-role" data-field="characterGender" hidden>性别：--</span>
              <span class="xbw-status-visual-switches" data-field="visualSwitches">
                <button type="button" class="xbw-status-visual-button" data-xbw-status-action="cycle-avatar" hidden>头像 1/1</button>
                <button type="button" class="xbw-status-visual-button" data-xbw-status-action="cycle-portrait" hidden>立绘 1/1</button>
              </span>
            </div>
            <div class="xbw-status-subtitle" data-field="characterSubtitle">身份、阵营与所在地点</div>
            <div class="xbw-status-form-bar" data-field="formSwitchSlot" hidden></div>
          </div>
          <div class="xbw-status-affection">
            <div class="xbw-status-affection-head">
              <span>好感度</span>
              <button type="button" class="xbw-micro-edit-btn" data-xbw-micro-edit="affection" title="调整好感度" aria-label="调整好感度">✎</button>
              <button type="button" class="xbw-help-btn" data-xbw-help="micro-edit" title="什么是原地轻编辑？" aria-label="原地轻编辑说明">?</button>
            </div>
            <strong data-field="characterAffection">--</strong>
            <span class="xbw-status-affection-stage" data-field="characterRelationshipStage">阶段未记录</span>
          </div>
        </div>
        <div class="xbw-status-subtabs" data-xbw-role-subtabs role="tablist" aria-label="角色详情分区">
          <button type="button" class="xbw-status-subtab is-active" data-xbw-role-subtab="status" role="tab" aria-selected="true">状态</button>
          <button type="button" class="xbw-status-subtab" data-xbw-role-subtab="bonds" role="tab" aria-selected="false">牵绊</button>
          <button type="button" class="xbw-status-subtab" data-xbw-role-subtab="actions" role="tab" aria-selected="false">资料</button>
        </div>
        <div class="xbw-status-role-view" data-xbw-role-view="status">
          <section class="xbw-status-section xbw-status-thought-section" data-field="thoughtSection" hidden>
            <h4>心里话</h4>
            <blockquote class="xbw-status-quote" data-field="innerThought">本轮心里话尚未更新</blockquote>
          </section>
          <div class="xbw-status-badges">
            <div class="xbw-status-badge" data-field="presence">当前在场</div>
            <div class="xbw-status-badge" data-field="intimacy">性爱进行中</div>
          </div>
          <div class="xbw-status-chip-badge" data-field="equippedChipBadge" hidden></div>
          <section class="xbw-status-section" data-field="combatSection" hidden>
            <h4>战斗力</h4>
            <div class="xbw-status-detail-grid">
              <div class="xbw-status-detail xbw-status-combat-detail"><span>当前战斗力</span><strong data-field="combatPower">T6 无战力级·巅峰</strong></div>
              <div class="xbw-status-detail xbw-status-combat-detail"><span>御刃者契合度</span><strong data-field="affinity">不适用</strong></div>
            </div>
          </section>
          <div class="xbw-status-body-grid" data-field="bodyStats"></div>
          <section class="xbw-status-section">
            <h4>外貌与衣着</h4>
            <div class="xbw-status-detail-grid">
              <div class="xbw-status-detail"><span>外貌</span><strong data-field="outfitAppearance">未记录</strong></div>
              <div class="xbw-status-detail"><span>上装</span><strong data-field="outfitTop">未记录</strong></div>
              <div class="xbw-status-detail"><span>下装</span><strong data-field="outfitBottom">未记录</strong></div>
              <div class="xbw-status-detail"><span>饰品</span><strong data-field="outfitAccessory">未记录</strong></div>
              <div class="xbw-status-detail"><span>其他</span><strong data-field="outfitOther">未记录</strong></div>
            </div>
          </section>
          <section class="xbw-status-section">
            <h4>携带物品</h4>
            <div class="xbw-status-list" data-field="carriedItems"></div>
          </section>
          <section class="xbw-status-section">
            <h4>私密档案</h4>
            <div class="xbw-status-detail-grid">
              <div class="xbw-status-detail"><span>性爱经验</span><strong data-field="sexExperience">未记录</strong></div>
              <div class="xbw-status-detail"><span>持久痕迹</span><strong data-field="persistentMarks"></strong></div>
            </div>
          </section>
          <section class="xbw-status-section">
            <h4>性爱日志</h4>
            <div class="xbw-status-log-summary" data-field="sexLogSummary">共 0 场 · 累计高潮 0 次</div>
            <div class="xbw-status-log" data-field="sexLogs"></div>
          </section>
        </div>
        <div class="xbw-status-role-view" data-xbw-role-view="bonds" hidden>
          <section class="xbw-status-section">
            <h4>已记录关系</h4>
            <div class="xbw-status-list" data-field="relationshipList"></div>
          </section>
          <section class="xbw-status-section">
            <h4>在场角色心里话</h4>
            <div class="xbw-status-list" data-field="presentThoughts"></div>
          </section>
          <section class="xbw-status-section">
            <h4>当前角色已知信息</h4>
            <div class="xbw-status-list" data-field="knownInformation"></div>
          </section>
        </div>
        <div class="xbw-status-role-view" data-xbw-role-view="actions" hidden>
          <div class="xbw-status-chip-badge" data-field="equippedChipActionBadge" hidden></div>
          <section class="xbw-status-section">
            <h4>能力与限制</h4>
            <div class="xbw-status-list" data-field="abilityList"></div>
          </section>
          <section class="xbw-status-section">
            <h4>可用工具与条件</h4>
            <div class="xbw-status-list" data-field="actionItems"></div>
          </section>
        </div>
      </div>
    `;
  }

  function statusBarMarkup() {
    return `
      <div class="xbw-status-portrait-stage" data-field="portraitStage" aria-hidden="true">
        <img class="xbw-status-portrait-image char-portrait-layer-prev" data-field="portraitPrev" alt="" decoding="async" referrerpolicy="no-referrer" hidden>
        <img class="xbw-status-portrait-image char-portrait-layer" data-field="portrait" alt="" decoding="async" referrerpolicy="no-referrer">
        <span class="xbw-status-portrait-scrim"></span>
      </div>
      <button type="button" class="xbw-status-quick-button xbw-status-ui-toggle xbw-status-ui-restore" data-xbw-status-action="toggle-ui" aria-pressed="false" aria-label="显示状态栏界面">
        <span>UI</span>
        <span data-field="uiToggleLabel">显示界面</span>
      </button>
      <div class="xbw-status-topbar">
        <div class="xbw-status-location-wrap">
          <span class="xbw-status-emblem" data-field="workEmblem" aria-hidden="true"><img class="xbw-status-emblem-image" data-field="workEmblemImg" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" hidden></span>
          <span class="xbw-status-pin">●</span>
          <strong class="xbw-status-location" data-field="location">未记录地点</strong>
          <button type="button" class="xbw-micro-edit-btn" data-xbw-micro-edit="location" title="编辑当前地点" aria-label="编辑当前地点">✎</button>
        </div>
        <div class="xbw-status-world-meta">
          <span class="xbw-status-time-wrap">
            <span class="xbw-status-time" data-field="time">时间未知</span>
            <button type="button" class="xbw-micro-edit-btn" data-xbw-micro-edit="time" title="编辑当前时间" aria-label="编辑当前时间">✎</button>
          </span>
          <span class="xbw-status-mode" data-field="mode">主线</span>
          <div class="xbw-status-quick-actions" aria-label="快捷修改">
            <button type="button" class="xbw-status-quick-button xbw-status-dock-btn" data-xbw-status-action="open-phone" aria-label="打开以太终端（小手机）" title="打开以太终端（小手机）">
              <span>终端</span>
              <span class="xbw-status-dock-badge" data-field="phoneUnreadBadge" hidden>0</span>
            </button>
            <button type="button" class="xbw-status-quick-button xbw-status-visual-entry" data-xbw-status-action="open-visuals" aria-label="自定义头像、立绘与状态栏背景" title="自定义头像、角色立绘与状态栏背景（图床链接跨设备同步）">自定义图</button>
            <button type="button" class="xbw-status-quick-button xbw-status-ui-toggle" data-xbw-status-action="toggle-ui" aria-pressed="false" aria-label="隐藏状态栏界面，仅查看角色立绘">
              <span>UI</span>
              <span data-field="uiToggleLabel">隐藏界面</span>
            </button>
            <button type="button" class="xbw-status-quick-button xbw-status-collapse-btn" data-xbw-status-action="toggle-collapse" aria-expanded="true" aria-label="折叠状态栏">
              <span class="xbw-status-collapse-label">折叠</span>
              <span class="xbw-status-collapse-chevron" aria-hidden="true">▴</span>
            </button>
          </div>
        </div>
      </div>
      <div class="xbw-status-scroll">
      <div class="xbw-status-panes">
        <section class="xbw-status-pane" data-xbw-pane="player" hidden>
          ${playerStatusPaneMarkup()}
        </section>
        <section class="xbw-status-pane" data-xbw-pane="status">
          <div class="xbw-status-relation-rail">
            <div class="xbw-status-rail-items" data-field="relationRail" data-swipe-ignore="true"></div>
          </div>
          ${characterStatusPaneMarkup()}
        </section>
        <section class="xbw-status-pane" data-xbw-pane="inventory" hidden></section>
        <section class="xbw-status-pane" data-xbw-pane="story" hidden>
          <section class="xbw-status-section">
            <h4>当前章节</h4>
            <div>
              <div class="xbw-status-kv"><span>作品版本</span><strong data-field="version">未记录</strong></div>
              <div class="xbw-status-kv"><span>章节</span><strong data-field="chapter">未记录</strong></div>
              <div class="xbw-status-kv"><span>地点</span><strong data-field="storyLocation">未记录</strong></div>
              <div class="xbw-status-kv"><span>时间</span><strong data-field="storyTime">未记录</strong></div>
              <div class="xbw-status-kv"><span>模式</span><strong data-field="storyMode">主线</strong></div>
            </div>
          </section>
          <section class="xbw-status-section">
            <h4>剧情推进</h4>
            <div>
              <div class="xbw-status-kv"><span>长期目标</span><strong data-field="goal">未设置</strong></div>
              <div class="xbw-status-kv"><span>当前事件</span><div class="xbw-status-plot-value"><strong data-field="event">未设置</strong><small data-field="eventSummary"></small></div></div>
              <div class="xbw-status-kv"><span>当前节点</span><div class="xbw-status-plot-value"><strong data-field="node">未设置</strong><small data-field="nodeSummary"></small></div></div>
              <div class="xbw-status-kv"><span>下一节点</span><div class="xbw-status-plot-value"><strong data-field="nextNode">未设置</strong><small data-field="nextNodeSummary"></small></div></div>
              <div class="xbw-status-kv"><span>上一事件</span><div class="xbw-status-plot-value"><strong data-field="lastEvent">未设置</strong><small data-field="lastEventSummary"></small></div></div>
              <div class="xbw-status-kv"><span>终止条件</span><strong data-field="exitCondition">未设置</strong></div>
            </div>
          </section>
          <section class="xbw-status-section">
            <h4>剧情触发器</h4>
            <div class="xbw-status-list" data-field="storyTriggers"></div>
          </section>
          <section class="xbw-status-section">
            <h4>世界线变化</h4>
            <div class="xbw-status-list" data-field="worldlineChanges"></div>
          </section>
        </section>
      </div>
      </div>
      <div class="xbw-status-footer-aux" data-field="optionsPillWrap" hidden>
        <button type="button" class="xbw-status-options-pill" data-xbw-status-action="open-options-drawer" hidden>
          <span>⚡ 选项</span>
          <span class="xbw-status-options-count" data-field="actionOptionsCount">0</span>
        </button>
      </div>
      <nav class="xbw-status-footer" style="--xbw-status-tab-count:${STATUS_TABS.length}" aria-label="状态栏分区">
        ${STATUS_TABS.map(([id, icon, label]) => `
          <button type="button" class="xbw-status-tab${id === 'status' ? ' is-active' : ''}" data-xbw-tab="${id}" aria-selected="${id === 'status' ? 'true' : 'false'}">
            <span class="xbw-status-tab-icon">${icon}</span>
            <span>${label}</span>
          </button>
        `).join('')}
      </nav>
    `;
  }

  function safeStatusAssetUrl(value) {
    const text = String(value ?? '').trim();
    if (!text) return '';
    if (text.startsWith(CUSTOM_VISUAL_LOCAL_PREFIX)) {
      const localId = text.slice(CUSTOM_VISUAL_LOCAL_PREFIX.length);
      return customVisualBlobUrls.get(localId) || '';
    }
    try {
      const url = new URL(text, HOST.location?.href || 'https://example.invalid/');
      if (url.protocol === 'data:') {
        return /^data:image\/(?:png|jpeg|jpg|webp|gif|avif|bmp);base64,/i.test(text) ? text : '';
      }
      return ['https:', 'http:', 'blob:'].includes(url.protocol) ? url.href : '';
    } catch {
      return '';
    }
  }

  function resolveUiWorkId(worldOrValue) {
    if (worldOrValue && typeof worldOrValue === 'object') {
      const raw = safeText(worldOrValue.作品ID || worldOrValue.大版本).trim();
      if (!raw || raw.toLowerCase() === 'hub') return 'hub';
      return resolveWorkId(raw);
    }
    const raw = safeText(worldOrValue).trim();
    if (!raw || raw.toLowerCase() === 'hub') return 'hub';
    return resolveWorkId(raw);
  }

  function workThemeTokens(workId) {
    const key = workId === 'hub' ? 'hub' : resolveUiWorkId(workId);
    return WORK_THEME_TOKENS[key] || WORK_THEME_TOKENS.hub;
  }

  function workEmblemUrl(workId) {
    const key = workId === 'hub' ? 'hub' : resolveUiWorkId(workId);
    return XBW_UI_ASSETS.emblems[key] || XBW_UI_ASSETS.emblems.hub;
  }

  function applyWorkThemeTokens(target, workId) {
    if (!target || !target.style?.setProperty) return 'hub';
    const resolved = workId === 'hub' ? 'hub' : resolveUiWorkId(workId);
    const tokens = workThemeTokens(resolved);
    target.dataset.xbwWork = resolved;
    target.style.setProperty('--xbw-work-accent', tokens.accent);
    target.style.setProperty('--xbw-work-accent-2', tokens.accent2);
    target.style.setProperty('--xbw-work-glow', tokens.glow);
    return resolved;
  }

  function ensureWorkEmblemNode(root) {
    if (!root) return null;
    const locWrap = root.querySelector('.xbw-status-location-wrap, .custom-xbw-status-location-wrap');
    if (!locWrap) return null;
    let emblem = locWrap.querySelector('[data-field="workEmblem"]');
    let img = emblem?.querySelector('[data-field="workEmblemImg"]') || null;
    if (!emblem || !img) {
      if (!emblem) {
        emblem = DOC.createElement('span');
        emblem.className = 'xbw-status-emblem';
        emblem.dataset.field = 'workEmblem';
        emblem.setAttribute('aria-hidden', 'true');
        const pin = locWrap.querySelector('.xbw-status-pin, .custom-xbw-status-pin');
        locWrap.insertBefore(emblem, pin || locWrap.firstChild);
      } else {
        emblem.replaceChildren();
      }
      img = DOC.createElement('img');
      img.className = 'xbw-status-emblem-image';
      img.dataset.field = 'workEmblemImg';
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.setAttribute('loading', 'lazy');
      img.setAttribute('decoding', 'async');
      img.setAttribute('referrerpolicy', 'no-referrer');
      img.hidden = true;
      emblem.append(img);
    }
    return { emblem, img };
  }

  function applyStatusWorkTheme(root, worldOrWorkId) {
    if (!root) return;
    const resolved = applyWorkThemeTokens(root, worldOrWorkId);
    const slot = ensureWorkEmblemNode(root);
    if (!slot) return;
    const targetUrl = safeStatusAssetUrl(workEmblemUrl(resolved));
    const { emblem, img } = slot;
    if (!targetUrl) {
      emblem.classList.remove('has-image', 'custom-has-image');
      img.hidden = true;
      return;
    }
    if (img.dataset.xbwWorkEmblem !== resolved) {
      delete img.dataset.xbwEmblemStage;
      delete img.dataset.xbwFailedUrl;
      img.dataset.xbwWorkEmblem = resolved;
    }
    const shown = setStatusImage(img, targetUrl, '');
    if (shown) {
      emblem.classList.add('has-image');
      if (root.classList?.contains('custom-xbw-status-root')) {
        emblem.classList.add('custom-has-image');
      }
    } else if (targetUrl !== XBW_UI_ASSETS.emblems.hub && setStatusImage(img, XBW_UI_ASSETS.emblems.hub, '')) {
      img.dataset.xbwEmblemStage = 'hub';
      emblem.classList.add('has-image');
    } else {
      emblem.classList.remove('has-image', 'custom-has-image');
    }
  }

  function createStatusEl(tag, className = '', attrs = null, children = []) {
    const el = DOC.createElement(tag);
    if (className) el.className = className;
    if (attrs) {
      for (const [key, val] of Object.entries(attrs)) {
        if (key === 'text') el.textContent = val;
        else if (key === 'hidden') el.hidden = Boolean(val);
        else if (val !== undefined && val !== null) el.setAttribute(key, String(val));
      }
    }
    if (children.length) el.append(...children);
    return el;
  }

  function createStatusSection(title, body, attrs = null) {
    return createStatusEl('section', 'xbw-status-section', attrs, [
      createStatusEl('h4', '', { text: title }),
      body,
    ]);
  }

  function createDetailGrid(items, extraClass = '') {
    const grid = createStatusEl('div', 'xbw-status-detail-grid');
    const rowClass = extraClass ? `xbw-status-detail ${extraClass}` : 'xbw-status-detail';
    for (const [label, field, fallback] of items) {
      grid.append(createStatusEl('div', rowClass, null, [
        createStatusEl('span', '', { text: label }),
        createStatusEl('strong', '', { 'data-field': field, text: fallback }),
      ]));
    }
    return grid;
  }

  function createCharacterHero(roleLabel, withAffection) {
    const avatar = createStatusEl('img', 'xbw-status-avatar-image', {
      'data-field': 'avatar',
      alt: '',
      decoding: 'async',
      referrerpolicy: 'no-referrer',
    });
    const frame = createStatusEl('div', 'xbw-status-monogram xbw-status-avatar-frame', { 'data-field': 'avatarFrame' }, [
      avatar,
      createStatusEl('span', '', { 'data-field': 'monogram', text: '?' }),
    ]);
    const switches = createStatusEl('span', 'xbw-status-visual-switches', { 'data-field': 'visualSwitches' }, [
      createStatusEl('button', 'xbw-status-visual-button', { type: 'button', 'data-xbw-status-action': 'cycle-avatar', hidden: true, text: '头像 1/1' }),
      createStatusEl('button', 'xbw-status-visual-button', { type: 'button', 'data-xbw-status-action': 'cycle-portrait', hidden: true, text: '立绘 1/1' }),
    ]);
    const nameRow = createStatusEl('div', 'xbw-status-name-row', null, [
      createStatusEl('strong', 'xbw-status-name', { 'data-field': 'name', text: '尚未创建身份' }),
      createStatusEl('span', 'xbw-status-role', { 'data-field': 'characterRoles', text: roleLabel }),
      createStatusEl('span', 'xbw-status-role', { 'data-field': 'characterGender', hidden: true, text: '性别：--' }),
      switches,
    ]);
    const infoCol = createStatusEl('div', '', null, [
      nameRow,
      createStatusEl('div', 'xbw-status-subtitle', { 'data-field': 'characterSubtitle', text: '身份、阵营与所在地点' }),
      ...(withAffection ? [createStatusEl('div', 'xbw-status-form-bar', { 'data-field': 'formSwitchSlot', hidden: true })] : []),
    ]);
    const nodes = [frame, infoCol];
    if (withAffection) {
      nodes.push(createStatusEl('div', 'xbw-status-affection', null, [
        createStatusEl('div', 'xbw-status-affection-head', null, [
          createStatusEl('span', '', { text: '好感度' }),
          createStatusEl('button', 'xbw-micro-edit-btn', { type: 'button', 'data-xbw-micro-edit': 'affection', title: '调整好感度', 'aria-label': '调整好感度', text: '✎' }),
          createStatusEl('button', 'xbw-help-btn', { type: 'button', 'data-xbw-help': 'micro-edit', title: '什么是原地轻编辑？', 'aria-label': '原地轻编辑说明', text: '?' }),
        ]),
        createStatusEl('strong', '', { 'data-field': 'characterAffection', text: '--' }),
        createStatusEl('span', 'xbw-status-affection-stage', { 'data-field': 'characterRelationshipStage', text: '阶段未记录' }),
      ]));
    }
    return createStatusEl('div', 'xbw-status-current', null, nodes);
  }

  function buildStatusBarFragment() {
    const frag = DOC.createDocumentFragment();
    const outfitItems = [
      ['外貌', 'outfitAppearance', '未记录'],
      ['上装', 'outfitTop', '未记录'],
      ['下装', 'outfitBottom', '未记录'],
      ['饰品', 'outfitAccessory', '未记录'],
      ['其他', 'outfitOther', '未记录'],
    ];

    const portraitStage = createStatusEl('div', 'xbw-status-portrait-stage', { 'data-field': 'portraitStage', 'aria-hidden': 'true' }, [
      createStatusEl('img', 'xbw-status-portrait-image char-portrait-layer-prev', { 'data-field': 'portraitPrev', alt: '', decoding: 'async', referrerpolicy: 'no-referrer', hidden: true }),
      createStatusEl('img', 'xbw-status-portrait-image char-portrait-layer', { 'data-field': 'portrait', alt: '', decoding: 'async', referrerpolicy: 'no-referrer' }),
      createStatusEl('span', 'xbw-status-portrait-scrim'),
    ]);

    const uiRestoreBtn = createStatusEl('button', 'xbw-status-quick-button xbw-status-ui-toggle xbw-status-ui-restore', {
      type: 'button',
      'data-xbw-status-action': 'toggle-ui',
      'aria-pressed': 'false',
      'aria-label': '显示状态栏界面',
    }, [
      createStatusEl('span', '', { text: 'UI' }),
      createStatusEl('span', '', { 'data-field': 'uiToggleLabel', text: '显示界面' }),
    ]);

    const topbar = createStatusEl('div', 'xbw-status-topbar', null, [
      createStatusEl('div', 'xbw-status-location-wrap', null, [
        createStatusEl('span', 'xbw-status-emblem', { 'data-field': 'workEmblem', 'aria-hidden': 'true' }, [
          createStatusEl('img', 'xbw-status-emblem-image', {
            'data-field': 'workEmblemImg',
            alt: '',
            loading: 'lazy',
            decoding: 'async',
            referrerpolicy: 'no-referrer',
            hidden: true,
          }),
        ]),
        createStatusEl('span', 'xbw-status-pin', { text: '●' }),
        createStatusEl('strong', 'xbw-status-location', { 'data-field': 'location', text: '未记录地点' }),
        createStatusEl('button', 'xbw-micro-edit-btn', { type: 'button', 'data-xbw-micro-edit': 'location', title: '编辑当前地点', 'aria-label': '编辑当前地点', text: '✎' }),
      ]),
      createStatusEl('div', 'xbw-status-world-meta', null, [
        createStatusEl('span', 'xbw-status-time-wrap', null, [
          createStatusEl('span', 'xbw-status-time', { 'data-field': 'time', text: '时间未知' }),
          createStatusEl('button', 'xbw-micro-edit-btn', { type: 'button', 'data-xbw-micro-edit': 'time', title: '编辑当前时间', 'aria-label': '编辑当前时间', text: '✎' }),
        ]),
        createStatusEl('span', 'xbw-status-mode', { 'data-field': 'mode', text: '主线' }),
        createStatusEl('div', 'xbw-status-quick-actions', { 'aria-label': '快捷修改' }, [
          createStatusEl('button', 'xbw-status-quick-button xbw-status-dock-btn', {
            type: 'button',
            'data-xbw-status-action': 'open-phone',
            'aria-label': '打开以太终端（小手机）',
            title: '打开以太终端（小手机）',
          }, [
            createStatusEl('span', '', { text: '终端' }),
            createStatusEl('span', 'xbw-status-dock-badge', { 'data-field': 'phoneUnreadBadge', hidden: true, text: '0' }),
          ]),
          createStatusEl('button', 'xbw-status-quick-button xbw-status-visual-entry', {
            type: 'button',
            'data-xbw-status-action': 'open-visuals',
            'aria-label': '自定义头像、立绘与状态栏背景',
            title: '自定义头像、角色立绘与状态栏背景（图床链接跨设备同步）',
            text: '自定义图',
          }),
          createStatusEl('button', 'xbw-status-quick-button xbw-status-ui-toggle', {
            type: 'button',
            'data-xbw-status-action': 'toggle-ui',
            'aria-pressed': 'false',
            'aria-label': '隐藏状态栏界面，仅查看角色立绘',
          }, [
            createStatusEl('span', '', { text: 'UI' }),
            createStatusEl('span', '', { 'data-field': 'uiToggleLabel', text: '隐藏界面' }),
          ]),
          createStatusEl('button', 'xbw-status-quick-button xbw-status-collapse-btn', {
            type: 'button',
            'data-xbw-status-action': 'toggle-collapse',
            'aria-expanded': 'true',
            'aria-label': '折叠状态栏',
          }, [
            createStatusEl('span', 'xbw-status-collapse-label', { text: '折叠' }),
            createStatusEl('span', 'xbw-status-collapse-chevron', { 'aria-hidden': 'true', text: '▴' }),
          ]),
        ]),
      ]),
    ]);

    const playerContent = createStatusEl('div', 'xbw-status-status-content', { 'data-field': 'playerContent' }, [
      createCharacterHero('玩家', false),
      createStatusSection('身份', createDetailGrid([
        ['性别与代词', 'playerGender', '未记录'],
        ['年龄或外观年龄', 'playerAge', '未记录'],
        ['种族或出身', 'playerRaceOrigin', '未记录'],
        ['身份来历', 'playerIdentityOrigin', '未记录'],
        ['是否为原著主角', 'playerOriginalProtagonist', '否'],
        ['当前目标', 'playerGoal', '未设置'],
        ['生死状态', 'playerAlive', '未知'],
        ['所在地点', 'playerLocation', '未记录'],
        ['身份档案', 'playerSummary', '未记录'],
      ])),
      createStatusSection('技能', createStatusEl('div', 'xbw-status-list', { 'data-field': 'playerAbilityList' })),
      createStatusSection('财产', createStatusEl('div', 'xbw-status-list', { 'data-field': 'playerHoldings' })),
      createStatusSection('外貌与衣着', createDetailGrid(outfitItems)),
    ]);

    const sexLogSec = createStatusEl('section', 'xbw-status-section', null, [
      createStatusEl('h4', '', { text: '性爱日志' }),
      createStatusEl('div', 'xbw-status-log-summary', { 'data-field': 'sexLogSummary', text: '共 0 场 · 累计高潮 0 次' }),
      createStatusEl('div', 'xbw-status-log', { 'data-field': 'sexLogs' }),
    ]);

    const roleSubtabs = createStatusEl('div', 'xbw-status-subtabs', {
      'data-xbw-role-subtabs': '',
      role: 'tablist',
      'aria-label': '角色详情分区',
    }, STATUS_ROLE_SUBTABS.map(([id, label]) => createStatusEl('button', `xbw-status-subtab${id === 'status' ? ' is-active' : ''}`, {
      type: 'button',
      'data-xbw-role-subtab': id,
      role: 'tab',
      'aria-selected': id === 'status' ? 'true' : 'false',
      text: label,
    })));

    const roleStatusView = createStatusEl('div', 'xbw-status-role-view', { 'data-xbw-role-view': 'status' }, [
      createStatusEl('section', 'xbw-status-section xbw-status-thought-section', { 'data-field': 'thoughtSection', hidden: true }, [
        createStatusEl('h4', '', { text: '心里话' }),
        createStatusEl('blockquote', 'xbw-status-quote', { 'data-field': 'innerThought', text: '本轮心里话尚未更新' }),
      ]),
      createStatusEl('div', 'xbw-status-badges', null, [
        createStatusEl('div', 'xbw-status-badge', { 'data-field': 'presence', text: '当前在场' }),
        createStatusEl('div', 'xbw-status-badge', { 'data-field': 'intimacy', text: '性爱进行中' }),
      ]),
      createStatusSection('战斗力', createDetailGrid([
        ['当前战斗力', 'combatPower', 'T6 无战力级·巅峰'],
        ['御刃者契合度', 'affinity', '不适用'],
      ], 'xbw-status-combat-detail'), { 'data-field': 'combatSection', hidden: true }),
      createStatusEl('div', 'xbw-status-body-grid', { 'data-field': 'bodyStats' }),
      createStatusSection('外貌与衣着', createDetailGrid(outfitItems)),
      createStatusSection('携带物品', createStatusEl('div', 'xbw-status-list', { 'data-field': 'carriedItems' })),
      createStatusSection('私密档案', createDetailGrid([
        ['性爱经验', 'sexExperience', '未记录'],
        ['持久痕迹', 'persistentMarks', ''],
      ])),
      sexLogSec,
    ]);

    const roleBondsView = createStatusEl('div', 'xbw-status-role-view', { 'data-xbw-role-view': 'bonds', hidden: true }, [
      createStatusSection('已记录关系', createStatusEl('div', 'xbw-status-list', { 'data-field': 'relationshipList' })),
      createStatusSection('在场角色心里话', createStatusEl('div', 'xbw-status-list', { 'data-field': 'presentThoughts' })),
      createStatusSection('当前角色已知信息', createStatusEl('div', 'xbw-status-list', { 'data-field': 'knownInformation' })),
    ]);

    const roleActionsView = createStatusEl('div', 'xbw-status-role-view', { 'data-xbw-role-view': 'actions', hidden: true }, [
      createStatusSection('能力与限制', createStatusEl('div', 'xbw-status-list', { 'data-field': 'abilityList' })),
      createStatusSection('可用工具与条件', createStatusEl('div', 'xbw-status-list', { 'data-field': 'actionItems' })),
    ]);

    const statusContent = createStatusEl('div', 'xbw-status-status-content', { 'data-field': 'statusContent' }, [
      createCharacterHero('角色', true),
      roleSubtabs,
      roleStatusView,
      roleBondsView,
      roleActionsView,
    ]);

    const chapterList = createStatusEl('div', '', null, [
      ['作品版本', 'version', '未记录'],
      ['章节', 'chapter', '未记录'],
      ['地点', 'storyLocation', '未记录'],
      ['时间', 'storyTime', '未记录'],
      ['模式', 'storyMode', '主线'],
    ].map(([label, field, fallback]) => createStatusEl('div', 'xbw-status-kv', null, [
      createStatusEl('span', '', { text: label }),
      createStatusEl('strong', '', { 'data-field': field, text: fallback }),
    ])));

    const plotRows = [
      ['长期目标', createStatusEl('strong', '', { 'data-field': 'goal', text: '未设置' })],
      ['当前事件', createStatusEl('div', 'xbw-status-plot-value', null, [createStatusEl('strong', '', { 'data-field': 'event', text: '未设置' }), createStatusEl('small', '', { 'data-field': 'eventSummary' })])],
      ['当前节点', createStatusEl('div', 'xbw-status-plot-value', null, [createStatusEl('strong', '', { 'data-field': 'node', text: '未设置' }), createStatusEl('small', '', { 'data-field': 'nodeSummary' })])],
      ['下一节点', createStatusEl('div', 'xbw-status-plot-value', null, [createStatusEl('strong', '', { 'data-field': 'nextNode', text: '未设置' }), createStatusEl('small', '', { 'data-field': 'nextNodeSummary' })])],
      ['上一事件', createStatusEl('div', 'xbw-status-plot-value', null, [createStatusEl('strong', '', { 'data-field': 'lastEvent', text: '未设置' }), createStatusEl('small', '', { 'data-field': 'lastEventSummary' })])],
      ['终止条件', createStatusEl('strong', '', { 'data-field': 'exitCondition', text: '未设置' })],
    ].map(([label, valNode]) => createStatusEl('div', 'xbw-status-kv', null, [
      createStatusEl('span', '', { text: label }),
      valNode,
    ]));

    const storyPane = createStatusEl('section', 'xbw-status-pane', { 'data-xbw-pane': 'story', hidden: true }, [
      createStatusSection('当前章节', chapterList),
      createStatusSection('剧情推进', createStatusEl('div', '', null, plotRows)),
      createStatusSection('剧情触发器', createStatusEl('div', 'xbw-status-list', { 'data-field': 'storyTriggers' })),
      createStatusSection('世界线变化', createStatusEl('div', 'xbw-status-list', { 'data-field': 'worldlineChanges' })),
    ]);

    const scroll = createStatusEl('div', 'xbw-status-scroll', null, [
      createStatusEl('div', 'xbw-status-panes', null, [
        createStatusEl('section', 'xbw-status-pane', { 'data-xbw-pane': 'player', hidden: true }, [playerContent]),
        createStatusEl('section', 'xbw-status-pane', { 'data-xbw-pane': 'status' }, [
          createStatusEl('div', 'xbw-status-relation-rail', null, [
            createStatusEl('div', 'xbw-status-rail-items', { 'data-field': 'relationRail', 'data-swipe-ignore': 'true' }),
          ]),
          statusContent,
        ]),
        createStatusEl('section', 'xbw-status-pane', { 'data-xbw-pane': 'inventory', hidden: true }),
        storyPane,
      ]),
    ]);

    const optionsPillWrap = createStatusEl('div', 'xbw-status-footer-aux', { 'data-field': 'optionsPillWrap', hidden: true }, [
      createStatusEl('button', 'xbw-status-options-pill', { type: 'button', 'data-xbw-status-action': 'open-options-drawer', hidden: true }, [
        createStatusEl('span', '', { text: '⚡ 选项' }),
        createStatusEl('span', 'xbw-status-options-count', { 'data-field': 'actionOptionsCount', text: '0' }),
      ]),
    ]);

    const footer = createStatusEl('nav', 'xbw-status-footer', { 'aria-label': '状态栏分区' }, STATUS_TABS.map(([id, icon, label]) => createStatusEl('button', `xbw-status-tab${id === 'status' ? ' is-active' : ''}`, {
      type: 'button',
      'data-xbw-tab': id,
      'aria-selected': id === 'status' ? 'true' : 'false',
    }, [
      createStatusEl('span', 'xbw-status-tab-icon', { text: icon }),
      createStatusEl('span', '', { text: label }),
    ])));
    footer.style?.setProperty?.('--xbw-status-tab-count', String(STATUS_TABS.length));

    frag.append(portraitStage, uiRestoreBtn, topbar, scroll, optionsPillWrap, footer);
    return frag;
  }

  function normalizeCustomImageUrl(raw) {
    const text = String(raw ?? '').trim();
    if (!text) return { ok: false, error: '请输入图片链接。' };
    if (text.length > 2048) return { ok: false, error: '链接过长（超过 2048 字符），请改用短图床直链。' };
    if (/[\s\r\n\t<>]/.test(text)) return { ok: false, error: '链接中不能包含空格或换行，请检查是否多复制了文字。' };
    if (/^(?:javascript|vbscript|data|blob|file):/i.test(text)) {
      return { ok: false, error: '图床链接仅支持 http://、https:// 或站内相对路径（/开头）。如需本地图片请点“本地选图”。' };
    }
    if (text.startsWith('/')) {
      if (text.startsWith('//')) {
        try {
          const parsed = new URL(`https:${text}`);
          return { ok: true, url: parsed.href };
        } catch {
          return { ok: false, error: '链接格式无效，请粘贴完整的图片直链（以 https:// 开头）。' };
        }
      }
      return { ok: true, url: text };
    }
    try {
      const parsed = new URL(text);
      if (!['https:', 'http:'].includes(parsed.protocol)) {
        return { ok: false, error: '仅支持 https:// 或 http:// 图床链接。' };
      }
      return { ok: true, url: parsed.href };
    } catch {
      return { ok: false, error: '链接格式无效，请粘贴完整的图片直链（例如 https://example.com/pic.png）。' };
    }
  }

  function createEmptyCustomVisualConfig() {
    return {
      schemaVersion: 1,
      updatedAt: 0,
      background: { items: [], scrim: 38, fit: 'cover' },
      characters: {},
    };
  }

  function createEmptyCustomVisualLocalIndex() {
    return {
      schemaVersion: 1,
      background: [],
      pinnedBackgroundLocalId: '',
      characters: {},
    };
  }

  function sanitizeVisualUrlList(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    list.forEach((entry, index) => {
      const rawUrl = typeof entry === 'string' ? entry : entry?.url;
      const checked = normalizeCustomImageUrl(rawUrl);
      if (!checked.ok || seen.has(checked.url)) return;
      seen.add(checked.url);
      const id = safeText(typeof entry === 'object' ? entry?.id : '').trim()
        || `url_${index}_${Math.random().toString(36).slice(2, 8)}`;
      const label = safeText(typeof entry === 'object' ? entry?.label : '').trim().slice(0, 60);
      out.push({ id, url: checked.url, ...(label ? { label } : {}) });
    });
    return out;
  }

  function sanitizeCustomVisualConfig(raw) {
    const base = createEmptyCustomVisualConfig();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
    base.updatedAt = Number.isFinite(Number(raw.updatedAt)) ? Math.max(0, Math.trunc(Number(raw.updatedAt))) : 0;
    const rawBg = raw.background && typeof raw.background === 'object' ? raw.background : {};
    base.background = {
      items: sanitizeVisualUrlList(rawBg.items),
      scrim: Number.isFinite(Number(rawBg.scrim)) ? Math.max(0, Math.min(85, Math.round(Number(rawBg.scrim)))) : 48,
      fit: rawBg.fit === 'contain' ? 'contain' : 'cover',
    };
    const rawChars = raw.characters && typeof raw.characters === 'object' && !Array.isArray(raw.characters)
      ? raw.characters
      : {};
    Object.entries(rawChars).forEach(([key, entry]) => {
      const cleanKey = safeText(key).trim();
      if (!cleanKey || !entry || typeof entry !== 'object') return;
      const avatars = sanitizeVisualUrlList(entry.avatars);
      const portraits = sanitizeVisualUrlList(entry.portraits);
      const hideBuiltinAvatars = entry.hideBuiltinAvatars === true;
      const hideBuiltinPortraits = entry.hideBuiltinPortraits === true;
      if (avatars.length || portraits.length || hideBuiltinAvatars || hideBuiltinPortraits) {
        base.characters[cleanKey] = {
          avatars,
          portraits,
          hideBuiltinAvatars,
          hideBuiltinPortraits,
        };
      }
    });
    return base;
  }

  function customVisualConfigHasData(config) {
    if (!config || typeof config !== 'object') return false;
    return Boolean(
      (config.background?.items?.length || 0) > 0
      || Object.keys(config.characters || {}).length > 0
      || config.background?.scrim !== 48
      || config.background?.fit === 'contain',
    );
  }

  function sanitizeLocalVisualEntryList(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    return list
      .filter(item => item && typeof item === 'object' && safeText(item.id).trim())
      .map(item => ({
        id: safeText(item.id).trim(),
        label: safeText(item.label).trim().slice(0, 60),
        mime: safeText(item.mime).trim(),
        bytes: Number(item.bytes) || 0,
        createdAt: Number(item.createdAt) || 0,
      }))
      .filter(item => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      });
  }

  function sanitizeCustomVisualLocalIndex(raw) {
    const base = createEmptyCustomVisualLocalIndex();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
    base.background = sanitizeLocalVisualEntryList(raw.background);
    base.pinnedBackgroundLocalId = safeText(raw.pinnedBackgroundLocalId).trim();
    const rawChars = raw.characters && typeof raw.characters === 'object' && !Array.isArray(raw.characters)
      ? raw.characters
      : {};
    Object.entries(rawChars).forEach(([key, entry]) => {
      const cleanKey = safeText(key).trim();
      if (!cleanKey || !entry || typeof entry !== 'object') return;
      const avatars = sanitizeLocalVisualEntryList(entry.avatars);
      const portraits = sanitizeLocalVisualEntryList(entry.portraits);
      const pinnedAvatarLocalId = safeText(entry.pinnedAvatarLocalId).trim();
      const pinnedPortraitLocalId = safeText(entry.pinnedPortraitLocalId).trim();
      if (avatars.length || portraits.length) {
        base.characters[cleanKey] = {
          avatars,
          portraits,
          pinnedAvatarLocalId,
          pinnedPortraitLocalId,
        };
      }
    });
    return base;
  }

  function loadCustomVisualLocalIndex() {
    try {
      const raw = JSON.parse(HOST.localStorage.getItem(CUSTOM_VISUAL_LOCAL_INDEX_KEY) || 'null');
      customVisualLocalIndex = sanitizeCustomVisualLocalIndex(raw);
    } catch {
      customVisualLocalIndex = createEmptyCustomVisualLocalIndex();
    }
    return customVisualLocalIndex;
  }

  function saveCustomVisualLocalIndex() {
    statusVisualRevision += 1;
    try {
      HOST.localStorage.setItem(CUSTOM_VISUAL_LOCAL_INDEX_KEY, JSON.stringify(customVisualLocalIndex));
      return true;
    } catch (error) {
      console.warn('[Xenoblade world] Failed to save local visual index', error);
      return false;
    }
  }

  function openCustomVisualIdb() {
    if (customVisualIdbPromise) return customVisualIdbPromise;
    const idb = HOST.indexedDB ?? globalThis.indexedDB;
    if (!idb) return Promise.resolve(null);
    customVisualIdbPromise = new Promise(resolve => {
      try {
        const request = idb.open(CUSTOM_VISUAL_IDB_NAME, 1);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains(CUSTOM_VISUAL_IDB_STORE)) {
            db.createObjectStore(CUSTOM_VISUAL_IDB_STORE, { keyPath: 'id' });
          }
        };
        request.onsuccess = () => {
          customVisualSyncReport.localDb = true;
          resolve(request.result);
        };
        request.onerror = () => {
          customVisualSyncReport.localDb = false;
          resolve(null);
        };
      } catch {
        customVisualSyncReport.localDb = false;
        resolve(null);
      }
    });
    return customVisualIdbPromise;
  }

  async function putCustomVisualBlob(id, blob) {
    const db = await openCustomVisualIdb();
    if (!db) throw new Error('当前浏览器环境不允许 IndexedDB 本地存储，请改用图床链接。');
    await new Promise((resolve, reject) => {
      const tx = db.transaction(CUSTOM_VISUAL_IDB_STORE, 'readwrite');
      tx.objectStore(CUSTOM_VISUAL_IDB_STORE).put({ id, blob, updatedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('写入本地图片缓存失败'));
    });
    const oldUrl = customVisualBlobUrls.get(id);
    if (oldUrl) {
      try { (HOST.URL ?? URL).revokeObjectURL(oldUrl); } catch {}
    }
    const nextUrl = (HOST.URL ?? URL).createObjectURL(blob);
    customVisualBlobUrls.set(id, nextUrl);
    return nextUrl;
  }

  async function deleteCustomVisualBlob(id) {
    const oldUrl = customVisualBlobUrls.get(id);
    if (oldUrl) {
      try { (HOST.URL ?? URL).revokeObjectURL(oldUrl); } catch {}
      customVisualBlobUrls.delete(id);
    }
    const db = await openCustomVisualIdb();
    if (!db) return;
    await new Promise(resolve => {
      try {
        const tx = db.transaction(CUSTOM_VISUAL_IDB_STORE, 'readwrite');
        tx.objectStore(CUSTOM_VISUAL_IDB_STORE).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  async function preloadCustomVisualLocalBlobs() {
    loadCustomVisualLocalIndex();
    const db = await openCustomVisualIdb();
    if (!db) return 0;
    const ids = new Set();
    customVisualLocalIndex.background.forEach(item => ids.add(item.id));
    Object.values(customVisualLocalIndex.characters).forEach(entry => {
      entry.avatars.forEach(item => ids.add(item.id));
      entry.portraits.forEach(item => ids.add(item.id));
    });
    if (!ids.size) return 0;
    let loaded = 0;
    await new Promise(resolve => {
      try {
        const tx = db.transaction(CUSTOM_VISUAL_IDB_STORE, 'readonly');
        const store = tx.objectStore(CUSTOM_VISUAL_IDB_STORE);
        const req = store.getAll();
        req.onsuccess = () => {
          const rows = Array.isArray(req.result) ? req.result : [];
          rows.forEach(row => {
            if (!row?.id || !ids.has(row.id) || !(row.blob instanceof HOST.Blob || row.blob instanceof Blob)) return;
            if (!customVisualBlobUrls.has(row.id)) {
              try {
                customVisualBlobUrls.set(row.id, (HOST.URL ?? URL).createObjectURL(row.blob));
                loaded += 1;
              } catch {}
            }
          });
          resolve();
        };
        req.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
    return loaded;
  }

  async function compressLocalImageFile(file, kind = 'portrait') {
    if (!file || !String(file.type || '').startsWith('image/')) {
      throw new Error('请选择有效的图片文件（PNG / JPG / WebP / GIF）。');
    }
    const maxInputBytes = 15 * 1024 * 1024;
    if (file.size > maxInputBytes) {
      throw new Error('图片超过 15MB 上限，请先缩小或使用图床链接。');
    }
    if (file.type === 'image/gif' && file.size <= 5 * 1024 * 1024) {
      return { blob: file, mime: 'image/gif', bytes: file.size };
    }
    const maxEdge = kind === 'avatar' ? 512 : 1920;
    const objectUrl = (HOST.URL ?? URL).createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const image = new HOST.Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('图片解码失败，可能文件已损坏。'));
        image.src = objectUrl;
      });
      const srcW = img.naturalWidth || img.width || 1;
      const srcH = img.naturalHeight || img.height || 1;
      const scale = Math.min(1, maxEdge / Math.max(srcW, srcH));
      const dstW = Math.max(1, Math.round(srcW * scale));
      const dstH = Math.max(1, Math.round(srcH * scale));
      if (scale === 1 && file.size <= 450 * 1024) {
        return { blob: file, mime: file.type, bytes: file.size };
      }
      const canvas = DOC.createElement('canvas');
      canvas.width = dstW;
      canvas.height = dstH;
      const context2d = canvas.getContext('2d');
      if (!context2d) return { blob: file, mime: file.type, bytes: file.size };
      context2d.imageSmoothingEnabled = true;
      context2d.imageSmoothingQuality = 'high';
      context2d.drawImage(img, 0, 0, dstW, dstH);
      const preferredMime = 'image/webp';
      const encoded = await new Promise(resolve => {
        try {
          canvas.toBlob(blob => resolve(blob), preferredMime, 0.86);
        } catch {
          resolve(null);
        }
      });
      if (encoded && encoded.size > 0 && encoded.type === 'image/webp') {
        return { blob: encoded, mime: encoded.type, bytes: encoded.size };
      }
      const fallbackMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const fallbackBlob = await new Promise(resolve => {
        try {
          canvas.toBlob(blob => resolve(blob), fallbackMime, 0.86);
        } catch {
          resolve(null);
        }
      });
      if (fallbackBlob && fallbackBlob.size > 0) {
        return { blob: fallbackBlob, mime: fallbackBlob.type || fallbackMime, bytes: fallbackBlob.size };
      }
      return { blob: file, mime: file.type, bytes: file.size };
    } finally {
      try { (HOST.URL ?? URL).revokeObjectURL(objectUrl); } catch {}
    }
  }

  function readCustomVisualCandidates() {
    const context = liveContext();
    const candidates = [];
    const extStore = context?.extensionSettings?.[CUSTOM_VISUAL_EXT_KEY]?.[CUSTOM_VISUAL_CARD_KEY];
    if (extStore && typeof extStore === 'object') {
      candidates.push({ source: 'settings', config: sanitizeCustomVisualConfig(extStore) });
    }
    if (typeof getVariables === 'function') {
      try {
        const charVars = getVariables({ type: 'character' });
        if (charVars?.[CUSTOM_VISUAL_EXT_KEY] && typeof charVars[CUSTOM_VISUAL_EXT_KEY] === 'object') {
          candidates.push({ source: 'characterVar', config: sanitizeCustomVisualConfig(charVars[CUSTOM_VISUAL_EXT_KEY]) });
        }
      } catch {}
    }
    const metadata = context?.chatMetadata ?? context?.chat_metadata;
    if (metadata?.[CUSTOM_VISUAL_EXT_KEY] && typeof metadata[CUSTOM_VISUAL_EXT_KEY] === 'object') {
      candidates.push({ source: 'chatMetadata', config: sanitizeCustomVisualConfig(metadata[CUSTOM_VISUAL_EXT_KEY]) });
    }
    try {
      const localRaw = JSON.parse(HOST.localStorage.getItem(CUSTOM_VISUAL_URL_STORAGE_KEY) || 'null');
      if (localRaw && typeof localRaw === 'object') {
        candidates.push({ source: 'localStorage', config: sanitizeCustomVisualConfig(localRaw) });
      }
    } catch {}
    return candidates;
  }

  async function syncCustomVisualConfigFromHost({ mirrorIfNewer = true } = {}) {
    const context = liveContext();
    customVisualSyncReport.settings = Boolean(context?.extensionSettings && typeof context?.saveSettingsDebounced === 'function');
    customVisualSyncReport.characterVar = typeof insertOrAssignVariables === 'function' && typeof getVariables === 'function';
    customVisualSyncReport.chatMetadata = Boolean(context?.chatMetadata ?? context?.chat_metadata);

    const candidates = readCustomVisualCandidates();
    if (!candidates.length) {
      customVisualConfig = createEmptyCustomVisualConfig();
      return customVisualConfig;
    }
    candidates.sort((left, right) => (
      (right.config.updatedAt - left.config.updatedAt)
      || (Number(customVisualConfigHasData(right.config)) - Number(customVisualConfigHasData(left.config)))
    ));
    const winner = candidates[0];
    const prevUpdatedAt = customVisualConfig?.updatedAt || 0;
    customVisualConfig = winner.config;
    if ((winner.config?.updatedAt || 0) !== prevUpdatedAt) {
      statusVisualRevision += 1;
    }
    customVisualSyncReport.lastSyncedAt = winner.config.updatedAt || Date.now();

    if (mirrorIfNewer && winner.config.updatedAt > 0) {
      const extCurrent = sanitizeCustomVisualConfig(
        context?.extensionSettings?.[CUSTOM_VISUAL_EXT_KEY]?.[CUSTOM_VISUAL_CARD_KEY],
      );
      if (context?.extensionSettings && extCurrent.updatedAt < winner.config.updatedAt) {
        try {
          context.extensionSettings[CUSTOM_VISUAL_EXT_KEY] ??= {};
          context.extensionSettings[CUSTOM_VISUAL_EXT_KEY][CUSTOM_VISUAL_CARD_KEY] = cloneStatusState(winner.config);
          context.saveSettingsDebounced?.();
        } catch {}
      }
      const metadata = context?.chatMetadata ?? context?.chat_metadata;
      if (metadata && typeof metadata === 'object') {
        const chatCurrent = sanitizeCustomVisualConfig(metadata[CUSTOM_VISUAL_EXT_KEY]);
        if (chatCurrent.updatedAt < winner.config.updatedAt) {
          try {
            metadata[CUSTOM_VISUAL_EXT_KEY] = cloneStatusState(winner.config);
            context?.saveMetadataDebounced?.();
          } catch {}
        }
      }
      try {
        HOST.localStorage.setItem(CUSTOM_VISUAL_URL_STORAGE_KEY, JSON.stringify(winner.config));
      } catch {}
    }
    return customVisualConfig;
  }

  function clearStatusImageFailureCaches() {
    $$(DOC, `${STATUS_ROOT_SELECTOR} img`).forEach(img => {
      delete img.dataset.xbwFailedUrls;
      delete img.dataset.xbwFailedUrl;
    });
  }

  async function saveCustomVisualConfig(nextConfig) {
    const clean = sanitizeCustomVisualConfig(nextConfig);
    clean.updatedAt = Date.now();
    customVisualConfig = clean;
    const receipt = { settings: false, characterVar: false, chatMetadata: false, localStorage: false };
    const context = liveContext();

    if (context?.extensionSettings && typeof context.extensionSettings === 'object') {
      try {
        context.extensionSettings[CUSTOM_VISUAL_EXT_KEY] ??= {};
        context.extensionSettings[CUSTOM_VISUAL_EXT_KEY][CUSTOM_VISUAL_CARD_KEY] = cloneStatusState(clean);
        context.saveSettingsDebounced?.();
        receipt.settings = true;
      } catch (error) {
        console.warn('[Xenoblade world] Failed to save custom visuals to extensionSettings', error);
      }
    }

    if (typeof insertOrAssignVariables === 'function') {
      try {
        await insertOrAssignVariables(
          { [CUSTOM_VISUAL_EXT_KEY]: cloneStatusState(clean) },
          { type: 'character' },
        );
        receipt.characterVar = true;
      } catch (error) {
        console.warn('[Xenoblade world] Character-scoped variable sync unavailable', error);
      }
    }

    const metadata = context?.chatMetadata ?? context?.chat_metadata;
    if (metadata && typeof metadata === 'object') {
      try {
        metadata[CUSTOM_VISUAL_EXT_KEY] = cloneStatusState(clean);
        context?.saveMetadataDebounced?.();
        if (typeof context?.saveChat === 'function') await context.saveChat();
        receipt.chatMetadata = true;
      } catch (error) {
        console.warn('[Xenoblade world] Failed to save custom visuals to chatMetadata', error);
      }
    }

    try {
      HOST.localStorage.setItem(CUSTOM_VISUAL_URL_STORAGE_KEY, JSON.stringify(clean));
      receipt.localStorage = true;
    } catch {}

    customVisualSyncReport = {
      ...customVisualSyncReport,
      settings: receipt.settings || customVisualSyncReport.settings,
      characterVar: receipt.characterVar || customVisualSyncReport.characterVar,
      chatMetadata: receipt.chatMetadata || customVisualSyncReport.chatMetadata,
      lastSyncedAt: clean.updatedAt,
    };
    clearStatusImageFailureCaches();
    statusVisualRevision += 1;
    renderStatusBars(null, { forceRender: true });
    return receipt;
  }

  function canonicalVisualCharKey(id, name = '') {
    const rawId = safeText(id).trim();
    if (rawId === PLAYER_CHARACTER_ID) return PLAYER_CHARACTER_ID;
    const sepIdx = rawId.indexOf('::');
    const basePart = sepIdx >= 0 ? rawId.slice(0, sepIdx).trim() : rawId;
    const formSuffix = sepIdx >= 0 ? rawId.slice(sepIdx).trim() : '';
    const secGroup = findSecondaryFormGroup(basePart);
    if (secGroup) {
      const matchedForm = findFormInGroup(secGroup, basePart);
      if (formSuffix) return `${secGroup.roleId}${formSuffix}`;
      if (matchedForm && matchedForm.formId !== secGroup.defaultFormId) {
        return `${secGroup.roleId}::${matchedForm.formId}`;
      }
      return secGroup.roleId;
    }
    if (/^(?:XB1|XB2|XB3|XBX|TORNA|FC|FR|GUEST)-(?:CHAR|BLADE)-[A-Z0-9-]+$/i.test(basePart)) {
      return `${basePart.toUpperCase()}${formSuffix}`;
    }
    const profile = characterProfileFor(basePart, name);
    if (profile?.id) return `${safeText(profile.id).trim()}${formSuffix}`;
    return rawId || safeText(name).trim() || PLAYER_CHARACTER_ID;
  }

  function resolveCustomCharacterVisualEntry(...rawKeys) {
    const expanded = [];
    const pushKey = value => {
      const clean = safeText(value).trim();
      if (clean && !expanded.includes(clean)) expanded.push(clean);
    };
    rawKeys.forEach(raw => {
      const clean = safeText(raw).trim();
      if (!clean) return;
      if (clean.includes('::')) {
        pushKey(canonicalVisualCharKey(clean));
        pushKey(clean);
      }
    });
    const baseId = safeText(rawKeys[0]).trim();
    const baseName = safeText(rawKeys[rawKeys.length - 1]).trim();
    if (baseId) {
      pushKey(canonicalVisualCharKey(baseId.split('::')[0], baseName));
      pushKey(baseId.split('::')[0]);
    }
    rawKeys.forEach(pushKey);
    let urlEntry = null;
    let localEntry = null;
    for (const key of expanded) {
      if (!urlEntry && customVisualConfig.characters?.[key]) urlEntry = customVisualConfig.characters[key];
      if (!localEntry && customVisualLocalIndex.characters?.[key]) localEntry = customVisualLocalIndex.characters[key];
    }
    return { urlEntry, localEntry };
  }

  function mergeCharacterAssetList(urlItems, localItems, pinnedLocalId, builtinUrls, hideBuiltins) {
    const resolved = [];
    const pushUnique = raw => {
      const url = safeStatusAssetUrl(raw);
      if (url && !resolved.includes(url)) resolved.push(url);
    };
    const pinned = pinnedLocalId
      ? (localItems || []).find(item => item.id === pinnedLocalId)
      : null;
    if (pinned) pushUnique(`${CUSTOM_VISUAL_LOCAL_PREFIX}${pinned.id}`);
    (urlItems || []).forEach(item => pushUnique(item.url));
    (localItems || []).forEach(item => {
      if (pinned && item.id === pinned.id) return;
      pushUnique(`${CUSTOM_VISUAL_LOCAL_PREFIX}${item.id}`);
    });
    if (!hideBuiltins) {
      (builtinUrls || []).forEach(pushUnique);
    }
    return resolved;
  }

  function characterVisualFor(id, name = '', formOverride = '', st = lastKnownStatusState() || currentState()) {
    const cleanId = safeText(id).trim();
    const cleanName = safeText(name).trim();
    let asset = (isSafeObjectKey(cleanId) && Object.hasOwn(CHARACTER_VISUAL_ASSETS, cleanId) ? CHARACTER_VISUAL_ASSETS[cleanId] : null)
      || (isSafeObjectKey(cleanName) && Object.hasOwn(CHARACTER_VISUAL_ASSETS, cleanName) ? CHARACTER_VISUAL_ASSETS[cleanName] : null)
      || {};
    let resolvedFormId = safeText(formOverride).trim();
    const group = recordFormGroup(id, st, { 显示名: name });
    if (group) {
      const storageKey = resolveMultiFormRoleKey(st, id, name);
      const rec = storageKey ? st?.角色状态?.[storageKey] : null;
      const targetForm = resolvedFormId
        ? findFormInGroup(group, resolvedFormId)
        : (rec?.当前形态 ? findFormInGroup(group, rec.当前形态) : (group.isGuest ? resolveActiveFormForRecord(group, rec, id) : null));
      if (targetForm) {
        resolvedFormId = targetForm.formId;
        asset = { portraits: targetForm.portraits, avatars: targetForm.avatars };
      }
    }
    const lookupKeys = resolvedFormId
      ? [`${id}::${resolvedFormId}`, id, resolvedFormId, name]
      : [id, name];
    const { urlEntry, localEntry } = resolveCustomCharacterVisualEntry(...lookupKeys);
    return {
      portraits: mergeCharacterAssetList(
        urlEntry?.portraits,
        localEntry?.portraits,
        localEntry?.pinnedPortraitLocalId,
        Array.isArray(asset.portraits) ? asset.portraits : [],
        urlEntry?.hideBuiltinPortraits === true,
      ),
      avatars: mergeCharacterAssetList(
        urlEntry?.avatars,
        localEntry?.avatars,
        localEntry?.pinnedAvatarLocalId,
        Array.isArray(asset.avatars) ? asset.avatars : [],
        urlEntry?.hideBuiltinAvatars === true,
      ),
    };
  }

  function getCharacterVisuals(idOrName, formOverride = '') {
    const cleanKey = safeText(idOrName).trim();
    if (!cleanKey || !isSafeObjectKey(cleanKey)) {
      return { avatarUrl: '', portraitUrl: '', accentColor: '', workId: '', displayName: '' };
    }
    const idMatch = cleanKey.match(/[（(]((?:XB1|XB2|XB3|XBX|TORNA|FC|FR|GUEST)-(?:CHAR|BLADE)-[A-Z0-9-]+)[)）]/i);
    const extractedId = idMatch?.[1]
      || (/^(?:XB1|XB2|XB3|XBX|TORNA|FC|FR|GUEST)-(?:CHAR|BLADE)-[A-Z0-9-]+$/i.test(cleanKey) ? cleanKey : '');
    const strippedName = idMatch ? cleanKey.replace(idMatch[0], '').trim() : (extractedId ? '' : cleanKey);
    const profile = characterProfileFor(extractedId || strippedName || cleanKey, strippedName || cleanKey);
    const resolvedId = profile?.id || extractedId || cleanKey;
    const st = lastKnownStatusState() || currentState();
    const formGroup = recordFormGroup(resolvedId, st, { 显示名: strippedName || cleanKey })
      || (!extractedId && findMultiFormGroup(strippedName || cleanKey, st));
    const guestEntry = (formGroup?.isGuest && Object.hasOwn(GUEST_REGISTRY, formGroup.roleId))
      ? GUEST_REGISTRY[formGroup.roleId]
      : (Object.hasOwn(GUEST_REGISTRY, resolvedId) ? GUEST_REGISTRY[resolvedId] : null);
    let activeForm = guestEntry?.forms?.[guestEntry.defaultFormId] || null;
    if (formGroup) {
      // 主 ID 和常用名跟随存档，明确指定形态或直接查询副形态时优先使用指定值。
      const namedForm = findFormInGroup(formGroup, extractedId || cleanKey);
      const requested = findFormInGroup(formGroup, formOverride)
        || (namedForm?.formId !== formGroup.defaultFormId ? namedForm : null);
      const key = resolveMultiFormRoleKey(st, resolvedId, strippedName);
      activeForm = requested || resolveActiveFormForRecord(formGroup, st?.角色状态?.[key], resolvedId);
    }
    const displayName = safeText(
      activeForm?.displayName
      || profile?.name
      || guestEntry?.name
      || strippedName
      || (!/^(?:XB1|XB2|XB3|XBX|TORNA|FC|FR|GUEST)-(?:CHAR|BLADE)-/i.test(resolvedId) ? resolvedId : ''),
    ).trim();
    const idPrefix = safeText(resolvedId).split('-')[0].toUpperCase();
    const workId = safeText(
      profile?.workId
      || (guestEntry || formGroup?.isGuest || idPrefix === 'GUEST' ? 'guest' : '')
      || (idPrefix ? workIdFromCode(idPrefix) : ''),
    ).trim();
    const visual = characterVisualFor(
      resolvedId,
      displayName || strippedName || cleanKey,
      activeForm?.formId || safeText(formOverride).trim(),
      st,
    );
    const cachedUrl = (raw, isAvatar = false) => {
      const sanitized = safeStatusAssetUrl(raw || '');
      if (!sanitized) return '';
      const proxied = buildStatusImageCandidates(sanitized, isAvatar).candidates[0] || sanitized;
      const fromCache = mediaCache?.getSyncUrl?.(proxied) || mediaCache?.getSyncUrl?.(sanitized);
      return fromCache ? safeStatusAssetUrl(fromCache) || proxied : proxied;
    };
    const avatarUrl = cachedUrl(visual?.avatars?.[0], true);
    const portraitUrl = cachedUrl(visual?.portraits?.[0], false);
    const accentColor = safeText(
      activeForm?.accentColor
      || guestEntry?.forms?.[guestEntry.defaultFormId]?.accentColor
      || (workId === 'guest' ? '#8FC7E8' : (WORK_THEME_TOKENS[workId]?.accent || WORK_THEME_TOKENS.hub.accent)),
    ).trim();
    return {
      avatarUrl,
      portraitUrl,
      halfPortrait: GUEST_HALF_PORTRAITS.has(visual?.portraits?.[0]),
      accentColor,
      workId,
      displayName,
    };
  }

  function resolveActiveBackgroundAsset() {
    const pinnedId = customVisualLocalIndex.pinnedBackgroundLocalId;
    if (pinnedId) {
      const pinned = customVisualLocalIndex.background.find(item => item.id === pinnedId);
      const url = pinned ? safeStatusAssetUrl(`${CUSTOM_VISUAL_LOCAL_PREFIX}${pinned.id}`) : '';
      if (url) return { src: url, source: 'local', id: pinned.id };
    }
    for (const item of (customVisualConfig.background?.items || [])) {
      const url = safeStatusAssetUrl(item.url);
      if (url) return { src: url, source: 'url', id: item.id };
    }
    for (const item of (customVisualLocalIndex.background || [])) {
      const url = safeStatusAssetUrl(`${CUSTOM_VISUAL_LOCAL_PREFIX}${item.id}`);
      if (url) return { src: url, source: 'local', id: item.id };
    }
    return null;
  }

  function renderStatusBackground(root) {
    const bgImage = root.querySelector('[data-field="bgImage"]');
    const activeBg = resolveActiveBackgroundAsset();
    const scrimPercent = Number.isFinite(Number(customVisualConfig.background?.scrim))
      ? Math.max(0, Math.min(85, Number(customVisualConfig.background.scrim)))
      : 48;
    const fit = customVisualConfig.background?.fit === 'contain' ? 'contain' : 'cover';
    root.style.setProperty('--xbw-status-bg-scrim', (scrimPercent / 100).toFixed(2));
    root.style.setProperty('--xbw-status-bg-fit', fit);
    const visible = Boolean(activeBg && setStatusImage(bgImage, activeBg.src, '状态栏自定义背景'));
    root.classList.toggle('has-custom-bg', visible);
    root.classList.toggle('custom-has-custom-bg', visible);
    return visible;
  }

  function visualIndexFor(characterId, kind, length, indexMap = statusVisualIndex) {
    if (length <= 1) return 0;
    const key = `${characterId}:${kind}`;
    const map = indexMap instanceof Map ? indexMap : statusVisualIndex;
    const current = Number(map.get(key)) || 0;
    return ((current % length) + length) % length;
  }

  let statusVisualRevision = 0;

  function cycleStatusVisual(characterId, kind, viewState = latestRootUiStateAdapter) {
    if (!['avatar', 'portrait'].includes(kind)) return;
    const visual = characterVisualFor(characterId);
    const assets = kind === 'avatar' ? visual?.avatars : visual?.portraits;
    if (!Array.isArray(assets) || assets.length <= 1) return;
    const key = `${characterId}:${kind}`;
    const map = viewState?.visualIndexMap instanceof Map ? viewState.visualIndexMap : statusVisualIndex;
    map.set(key, (visualIndexFor(characterId, kind, assets.length, map) + 1) % assets.length);
    if (viewState && viewState !== latestRootUiStateAdapter) {
      viewState.visualRevision = (Number(viewState.visualRevision) || 0) + 1;
    } else {
      statusVisualRevision += 1;
    }
  }

  function renderStatusVisualControls(root, character, avatarIndex, portraitIndex) {
    const avatarCount = character.visual?.avatars?.length ?? 0;
    const portraitCount = character.visual?.portraits?.length ?? 0;
    const avatarButton = root.querySelector('[data-xbw-status-action="cycle-avatar"]');
    const portraitButton = root.querySelector('[data-xbw-status-action="cycle-portrait"]');
    if (avatarButton) {
      avatarButton.hidden = avatarCount <= 1;
      avatarButton.textContent = `头像 ${avatarIndex + 1}/${avatarCount || 1}`;
      avatarButton.setAttribute('aria-label', `切换头像，当前第 ${avatarIndex + 1} 套，共 ${avatarCount} 套`);
    }
    if (portraitButton) {
      portraitButton.hidden = portraitCount <= 1;
      portraitButton.textContent = `立绘 ${portraitIndex + 1}/${portraitCount || 1}`;
      portraitButton.setAttribute('aria-label', `切换背景立绘，当前第 ${portraitIndex + 1} 套，共 ${portraitCount} 套`);
    }
  }

  function syncStatusUiHiddenHeight(root) {
    if (!root) return;
    const shell = root.parentElement?.classList.contains('xbw-status-shell') ? root.parentElement : null;
    const uiVisible = root.dataset.uiVisible !== 'false';
    const collapsed = root.dataset.xbwCollapsed === 'true';
    if (shell) shell.dataset.uiVisible = uiVisible ? 'true' : 'false';
    // 只为内置半身图铺同图虚化背景，正常界面与隐藏界面共用缓存。
    const portrait = root.querySelector('[data-field="portrait"]');
    if (!collapsed && portrait?.dataset.xbwHalf === 'true' && !portrait.hidden) {
      const src = portrait.getAttribute('src') || '';
      const edge = src.startsWith('blob:') ? src : portrait.dataset.xbwSource;
      if (edge) portrait.parentElement?.style.setProperty('--xbw-portrait-edge', 'url("' + edge + '")');
    }
    if (uiVisible || collapsed) {
      root.style.removeProperty('--xbw-status-hidden-ui-h');
      shell?.style.removeProperty('--xbw-status-hidden-ui-h');
      return;
    }
    const bgImage = root.querySelector('[data-field="bgImage"]');
    const primaryImg = (root.classList.contains('has-portrait') && portrait?.naturalWidth > 0 && portrait?.naturalHeight > 0)
      ? portrait
      : ((root.classList.contains('has-custom-bg') && bgImage?.naturalWidth > 0 && bgImage?.naturalHeight > 0) ? bgImage : null);
    if (!primaryImg) return;
    const width = Math.max(
      240,
      Math.round(root.getBoundingClientRect().width || shell?.getBoundingClientRect().width || 0),
    );
    const fitByWidth = (width * primaryImg.naturalHeight) / primaryImg.naturalWidth;
    const viewportH = Number(HOST.innerHeight || globalThis.innerHeight || 920);
    const maxHiddenH = Math.max(540, Math.min(1200, Math.round(viewportH * 0.92)));
    // 酒馆的输入框和顶栏会占用窗口高度，展开整张来客立绘时只使用可见聊天区。
    const half = primaryImg === portrait && portrait.dataset.xbwHalf === 'true';
    const fitGuest = half || (primaryImg === portrait && portrait.dataset.xbwSource === FRIEREN_VISUAL_ASSETS.portraits[1]);
    const chatHeight = fitGuest ? root.closest?.('#chat')?.clientHeight : 0;
    const availableH = chatHeight > 0 ? Math.min(maxHiddenH, chatHeight - 16) : maxHiddenH;
    const targetH = Math.max(220, Math.round(Math.min(primaryImg.naturalHeight, fitByWidth, availableH)));
    root.style.setProperty('--xbw-status-hidden-ui-h', `${targetH}px`);
    shell?.style.setProperty('--xbw-status-hidden-ui-h', `${targetH}px`);
  }

  function resolveAllBackgroundUrls() {
    const out = [];
    const pushUnique = raw => {
      const url = safeStatusAssetUrl(raw);
      if (url && !out.includes(url)) out.push(url);
    };
    const pinnedId = customVisualLocalIndex.pinnedBackgroundLocalId;
    if (pinnedId) {
      const pinned = customVisualLocalIndex.background.find(item => item.id === pinnedId);
      if (pinned) pushUnique(`${CUSTOM_VISUAL_LOCAL_PREFIX}${pinned.id}`);
    }
    (customVisualConfig.background?.items || []).forEach(item => pushUnique(item.url));
    (customVisualLocalIndex.background || []).forEach(item => {
      if (item.id === pinnedId) return;
      pushUnique(`${CUSTOM_VISUAL_LOCAL_PREFIX}${item.id}`);
    });
    return out;
  }

  const LIGHTBOX_ID = 'xbw-image-lightbox';
  let lightboxKeydownHandler = null;

  function closeImageLightbox() {
    if (lightboxKeydownHandler) {
      DOC.removeEventListener('keydown', lightboxKeydownHandler);
      lightboxKeydownHandler = null;
    }
    DOC.getElementById(LIGHTBOX_ID)?.remove();
  }

  function openImageLightbox({ title = '查看图片', items = [], index = 0 } = {}) {
    ensureStyles();
    const list = (Array.isArray(items) ? items : []).map(safeStatusAssetUrl).filter(Boolean);
    if (!list.length) return;
    closeImageLightbox();
    let currentIndex = ((Number(index) || 0) % list.length + list.length) % list.length;
    let zoomed = false;

    const lb = DOC.createElement('div');
    lb.id = LIGHTBOX_ID;
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', title);
    applySwipeFirewall(lb, { alwaysStopTouchMove: true });

    const bar = DOC.createElement('div');
    bar.className = 'xbw-lb-bar';
    const titleWrap = DOC.createElement('div');
    titleWrap.className = 'xbw-lb-title';
    const titleText = DOC.createElement('span');
    titleText.textContent = title;
    const counter = DOC.createElement('span');
    counter.className = 'xbw-lb-counter';
    titleWrap.append(titleText);
    if (list.length > 1) titleWrap.append(counter);

    const tools = DOC.createElement('div');
    tools.className = 'xbw-lb-tools';
    const zoomBtn = DOC.createElement('button');
    zoomBtn.type = 'button';
    zoomBtn.className = 'xbw-lb-btn';
    const closeBtn = DOC.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'xbw-lb-btn';
    closeBtn.textContent = '× 关闭';
    closeBtn.setAttribute('aria-label', '关闭大图预览');
    tools.append(zoomBtn, closeBtn);
    bar.append(titleWrap, tools);

    const stage = DOC.createElement('div');
    stage.className = 'xbw-lb-stage';
    const img = DOC.createElement('img');
    img.className = 'xbw-lb-img';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    stage.append(img);

    const prevBtn = DOC.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'xbw-lb-nav is-prev';
    prevBtn.textContent = '‹';
    prevBtn.setAttribute('aria-label', '上一张');
    const nextBtn = DOC.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'xbw-lb-nav is-next';
    nextBtn.textContent = '›';
    nextBtn.setAttribute('aria-label', '下一张');

    const applyZoom = nextZoomed => {
      zoomed = Boolean(nextZoomed);
      lb.classList.toggle('is-zoomed', zoomed);
      zoomBtn.textContent = zoomed ? '适应屏幕' : '放大原图';
    };

    const showIndex = nextIdx => {
      currentIndex = ((nextIdx % list.length) + list.length) % list.length;
      clearNodeFailedUrls(img);
      setStatusImage(img, list[currentIndex], `${title} ${currentIndex + 1}/${list.length}`);
      counter.textContent = `${currentIndex + 1} / ${list.length}`;
      applyZoom(false);
    };

    zoomBtn.addEventListener('click', event => {
      event.stopPropagation();
      applyZoom(!zoomed);
    });
    img.addEventListener('click', event => {
      event.stopPropagation();
      applyZoom(!zoomed);
    });
    img.addEventListener('error', () => {
      const failedUrl = img.currentSrc || img.getAttribute('src') || '';
      if (failedUrl) recordStatusFailedUrl(img, failedUrl);
      if (img.dataset.xbwActiveCand) {
        mediaCache.evict(img.dataset.xbwActiveCand);
        recordStatusFailedUrl(img, img.dataset.xbwActiveCand);
      }
      setStatusImage(img, img.dataset.xbwSource, img.alt);
    });
    closeBtn.addEventListener('click', closeImageLightbox);
    stage.addEventListener('click', event => {
      if (event.target === stage) closeImageLightbox();
    });
    prevBtn.addEventListener('click', event => {
      event.stopPropagation();
      showIndex(currentIndex - 1);
    });
    nextBtn.addEventListener('click', event => {
      event.stopPropagation();
      showIndex(currentIndex + 1);
    });

    lightboxKeydownHandler = event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeImageLightbox();
      } else if (event.key === 'ArrowLeft' && list.length > 1) {
        event.preventDefault();
        showIndex(currentIndex - 1);
      } else if (event.key === 'ArrowRight' && list.length > 1) {
        event.preventDefault();
        showIndex(currentIndex + 1);
      }
    };
    DOC.addEventListener('keydown', lightboxKeydownHandler);

    lb.append(bar, stage);
    if (list.length > 1) lb.append(prevBtn, nextBtn);
    DOC.body.append(lb);
    showIndex(currentIndex);
  }

  function syncStatusPortraitOffset(root) {
    const topbar = root.querySelector('.xbw-status-topbar, .custom-xbw-status-topbar');
    const visible = root.dataset.uiVisible !== 'false'
      && topbar
      && (typeof topbar.getClientRects === 'function' ? topbar.getClientRects().length : true);
    const height = visible && typeof topbar.getBoundingClientRect === 'function'
      ? Math.ceil(Number(topbar.getBoundingClientRect()?.height) || 0)
      : 0;
    root.style.setProperty('--xbw-status-topbar-height', `${height}px`);
    const footer = root.querySelector('.xbw-status-footer, .custom-xbw-status-footer');
    root.style.setProperty('--xbw-status-footer-height', `${visible ? footer?.offsetHeight || 0 : 0}px`);
    syncStatusUiHiddenHeight(root);
  }

  function syncStatusPortraitOffsets() {
    $$(DOC, STATUS_ROOT_SELECTOR).forEach(syncStatusPortraitOffset);
  }

  let statusLayoutResizeHandler = null;
  const STATUS_LAYOUT_RESIZE_KEY = Symbol.for('xenoblade-world:status-layout-resize:v1');

  function installStatusLayoutResizeSync() {
    if (typeof HOST.addEventListener !== 'function') return;
    if (HOST[STATUS_LAYOUT_RESIZE_KEY] && typeof HOST.removeEventListener === 'function') {
      try { HOST.removeEventListener('resize', HOST[STATUS_LAYOUT_RESIZE_KEY]); } catch {}
    }
    const handler = () => {
      if (typeof HOST.requestAnimationFrame === 'function') {
        HOST.requestAnimationFrame(syncStatusPortraitOffsets);
      } else {
        HOST.setTimeout(syncStatusPortraitOffsets, 0);
      }
    };
    statusLayoutResizeHandler = handler;
    HOST[STATUS_LAYOUT_RESIZE_KEY] = handler;
    HOST.addEventListener('resize', handler);
  }

  function setStatusUiVisible(root, visible) {
    const nextVisible = Boolean(visible);
    root.dataset.uiVisible = nextVisible ? 'true' : 'false';
    root.querySelectorAll('[data-field="uiToggleLabel"]').forEach(label => {
      label.textContent = nextVisible ? '隐藏界面' : '显示界面';
    });
    root.querySelectorAll('[data-xbw-status-action="toggle-ui"]').forEach(toggle => {
      toggle.setAttribute('aria-pressed', nextVisible ? 'false' : 'true');
      toggle.setAttribute('aria-label', nextVisible
        ? '隐藏状态栏界面，仅查看角色立绘'
        : '显示状态栏界面');
    });
    const portraitStage = root.querySelector('[data-field="portraitStage"]');
    const bgStage = root.querySelector('[data-field="bgStage"]');
    if (portraitStage) {
      if (nextVisible) portraitStage.removeAttribute('title');
      else portraitStage.title = '点击放大查看立绘';
    }
    if (bgStage) {
      if (nextVisible) bgStage.removeAttribute('title');
      else bgStage.title = '点击放大查看图片';
    }
    syncStatusPortraitOffset(root);
  }

  function setStatusUiToggleVisibility(root, visible) {
    root.querySelectorAll('[data-xbw-status-action="toggle-ui"]:not(.xbw-status-ui-restore):not(.custom-xbw-status-ui-restore)')
      .forEach(toggle => {
        toggle.hidden = !visible;
      });
  }

  function setStatusCollapsed(root, collapsed) {
    const nextCollapsed = Boolean(collapsed);
    root.dataset.xbwCollapsed = nextCollapsed ? 'true' : 'false';
    const shell = root.parentElement?.classList.contains('xbw-status-shell') ? root.parentElement : null;
    if (shell) shell.dataset.xbwCollapsed = nextCollapsed ? 'true' : 'false';
    const toggle = root.querySelector('[data-xbw-status-action="toggle-collapse"]');
    if (!toggle) return;
    toggle.classList.add('xbw-status-collapse-btn', 'custom-xbw-status-collapse-btn');
    let labelEl = toggle.querySelector('.xbw-status-collapse-label, .custom-xbw-status-collapse-label');
    let chevronEl = toggle.querySelector('.xbw-status-collapse-chevron, .custom-xbw-status-collapse-chevron');
    if (!labelEl || !chevronEl) {
      toggle.replaceChildren();
      labelEl = DOC.createElement('span');
      labelEl.className = 'xbw-status-collapse-label custom-xbw-status-collapse-label';
      chevronEl = DOC.createElement('span');
      chevronEl.className = 'xbw-status-collapse-chevron custom-xbw-status-collapse-chevron';
      chevronEl.setAttribute('aria-hidden', 'true');
      toggle.append(labelEl, chevronEl);
    }
    labelEl.textContent = nextCollapsed ? '展开' : '折叠';
    chevronEl.textContent = nextCollapsed ? '▾' : '▴';
    toggle.setAttribute('aria-expanded', nextCollapsed ? 'false' : 'true');
    toggle.setAttribute('aria-label', nextCollapsed ? '展开状态栏' : '折叠状态栏');
    syncStatusPortraitOffset(root);
  }

  function applyRoleSubtabVisibility(root, subtabId) {
    if (!root) return 'status';
    const next = normalizeRoleSubtab(subtabId);
    root.dataset.roleSubtab = next;
    $$(root, '[data-xbw-role-subtab]').forEach(button => {
      const active = button.dataset.xbwRoleSubtab === next;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    $$(root, '[data-xbw-role-view]').forEach(view => {
      view.hidden = view.dataset.xbwRoleView !== next;
    });
    return next;
  }

  function activateRoleSubtab(root, subtabId) {
    if (!root) return;
    const next = normalizeRoleSubtab(subtabId);
    const isHistorical = isHistoricalStatusRoot(root);
    const viewState = getRootViewState(root, isHistorical);
    viewState.roleSubtab = next;
    if (!isHistorical) rememberStatusView({ roleSubtab: next });
    applyRoleSubtabVisibility(root, next);
    renderStatusBars(null, { targetRoot: root });
  }

  function activateStatusTab(root, tabId) {
    let nextTab = tabId;
    const isHistorical = isHistoricalStatusRoot(root);
    const viewState = getRootViewState(root, isHistorical);
    if (tabId === 'bonds' || tabId === 'actions') {
      viewState.roleSubtab = tabId;
      if (!isHistorical) rememberStatusView({ roleSubtab: tabId });
      applyRoleSubtabVisibility(root, tabId);
      nextTab = 'status';
    }
    if (!STATUS_TABS.some(([id]) => id === nextTab)) return;
    viewState.activeTab = nextTab;
    if (!isHistorical) rememberStatusView({ activeTab: nextTab });
    root.dataset.activeTab = nextTab;
    renderStatusBars(null, { targetRoot: root });
  }

  function createSharedMediaCache({ maxEntries = MEDIA_MEMORY_MAX } = {}) {
    const mem = new Map();
    const warmUrls = new Set();
    const inflight = new Map();
    let cacheOpenPromise = null;

    const urlApi = () => HOST.URL || globalThis.URL;
    const safeCreateObjectUrl = blob => {
      try {
        const fn = urlApi()?.createObjectURL;
        return typeof fn === 'function' ? fn.call(urlApi(), blob) : '';
      } catch {
        return '';
      }
    };
    const safeRevokeObjectUrl = objUrl => {
      if (!objUrl || typeof objUrl !== 'string' || !objUrl.startsWith('blob:')) return;
      try {
        const fn = urlApi()?.revokeObjectURL;
        if (typeof fn === 'function') fn.call(urlApi(), objUrl);
      } catch {}
    };

    const openL2Cache = () => {
      if (cacheOpenPromise) return cacheOpenPromise;
      const cacheStorage = HOST.caches ?? globalThis.caches;
      if (!cacheStorage || typeof cacheStorage.open !== 'function') {
        cacheOpenPromise = Promise.resolve(null);
        return cacheOpenPromise;
      }
      cacheOpenPromise = Promise.resolve(cacheStorage.open(MEDIA_CACHE_NAME)).catch(() => null);
      return cacheOpenPromise;
    };

    const isBlobUrlInDom = objUrl => {
      if (!objUrl || typeof objUrl !== 'string' || !objUrl.startsWith('blob:')) return false;
      try {
        const imgs = DOC?.querySelectorAll?.('img');
        if (!imgs) return false;
        for (const im of imgs) {
          if (im.getAttribute?.('src') === objUrl || im.src === objUrl) return true;
        }
      } catch {}
      return false;
    };

    const lruSet = (url, entry) => {
      if (mem.has(url)) {
        const prev = mem.get(url);
        if (prev?.isObjectUrl && prev.blobUrl && prev.blobUrl !== entry.blobUrl && !isBlobUrlInDom(prev.blobUrl)) {
          safeRevokeObjectUrl(prev.blobUrl);
        }
        mem.delete(url);
      }
      mem.set(url, { ...entry, usedAt: Date.now() });
      while (mem.size > maxEntries) {
        const oldestKey = mem.keys().next().value;
        const evicted = mem.get(oldestKey);
        mem.delete(oldestKey);
        if (evicted?.isObjectUrl && evicted.blobUrl && !isBlobUrlInDom(evicted.blobUrl)) {
          safeRevokeObjectUrl(evicted.blobUrl);
        }
      }
    };

    const getSyncUrl = rawUrl => {
      const url = safeStatusAssetUrl(rawUrl);
      if (!url) return '';
      const entry = mem.get(url);
      if (!entry) return '';
      mem.delete(url);
      entry.usedAt = Date.now();
      mem.set(url, entry);
      return entry.blobUrl || '';
    };

    const isWarm = rawUrl => {
      const url = safeStatusAssetUrl(rawUrl);
      if (!url) return false;
      const entry = mem.get(url);
      return Boolean(entry?.decoded || warmUrls.has(url));
    };

    const markWarm = rawUrl => {
      const url = safeStatusAssetUrl(rawUrl);
      if (!url) return;
      warmUrls.add(url);
      const entry = mem.get(url);
      if (entry) entry.decoded = true;
    };

    const evict = rawUrl => {
      const url = safeStatusAssetUrl(rawUrl);
      if (!url) return;
      warmUrls.delete(url);
      const prev = mem.get(url);
      if (prev) {
        mem.delete(url);
        if (prev.isObjectUrl && prev.blobUrl && !isBlobUrlInDom(prev.blobUrl)) {
          safeRevokeObjectUrl(prev.blobUrl);
        }
      }
      openL2Cache().then(cache => cache?.delete?.(url)).catch(() => {});
    };

    const fallbackMirrorUrl = url => {
      if (!url.startsWith(MEDIA_PRIMARY_ORIGIN)) return '';
      return `https://${MEDIA_FALLBACK_HOST}/${url.slice(MEDIA_PRIMARY_ORIGIN.length)}`;
    };

    const probeDirectImage = candUrl => new Promise((resolve, reject) => {
      const ImgCtor = HOST.Image ?? globalThis.Image;
      if (typeof ImgCtor !== 'function') {
        resolve(candUrl);
        return;
      }
      const probe = new ImgCtor();
      probe.referrerPolicy = 'no-referrer';
      probe.decoding = 'async';
      probe.onload = () => {
        if (typeof probe.decode === 'function') {
          probe.decode().then(() => resolve(candUrl), () => resolve(candUrl));
        } else {
          resolve(candUrl);
        }
      };
      probe.onerror = () => reject(new Error('Direct image load failed'));
      probe.src = candUrl;
    });

    const resolve = (rawUrl, { allowFallback = true } = {}) => {
      const url = safeStatusAssetUrl(rawUrl);
      if (!url) return Promise.reject(new Error('Invalid media URL'));
      if (url.startsWith('blob:') || url.startsWith('data:')) return Promise.resolve(url);

      const hit = getSyncUrl(url);
      if (hit) return Promise.resolve(hit);
      if (inflight.has(url)) return inflight.get(url);

      const job = (async () => {
        const cacheStorage = HOST.caches ?? globalThis.caches;
        const cache = cacheStorage && typeof cacheStorage.open === 'function' ? await openL2Cache() : null;
        if (cache && typeof cache.match === 'function') {
          try {
            const cachedResp = await cache.match(url);
            if (cachedResp && cachedResp.ok && typeof cachedResp.blob === 'function') {
              const cachedBlob = await cachedResp.blob();
              if (cachedBlob && cachedBlob.size > 0) {
                const objUrl = safeCreateObjectUrl(cachedBlob);
                if (objUrl) {
                  lruSet(url, { blobUrl: objUrl, isObjectUrl: true, decoded: true, sourceUrl: url });
                  warmUrls.add(url);
                  return objUrl;
                }
              }
            }
          } catch {}
        }

        const fetchFn = HOST.fetch ?? globalThis.fetch;
        const mirror = allowFallback ? fallbackMirrorUrl(url) : '';
        const fetchCandidates = mirror ? [url, mirror] : [url];
        let sawHttpFailure = false;
        let sawNetworkOrCorsError = false;

        // Never issue CORS fetch() against bare static.wikia.nocookie.net (no ACAO header -> noisy browser CORS error)
        const corsAllowed = !/^https:\/\/static\.wikia\.nocookie\.net\//i.test(url);
        if (corsAllowed && typeof fetchFn === 'function') {
          for (const cand of fetchCandidates) {
            try {
              const res = await fetchFn(cand, { mode: 'cors', cache: 'force-cache' });
              if (!res || !res.ok || res.type === 'opaque') {
                if (res && res.status >= 400) sawHttpFailure = true;
                continue;
              }
              const cloneForCache = typeof res.clone === 'function' ? res.clone() : null;
              const blob = typeof res.blob === 'function' ? await res.blob() : null;
              if (!blob || blob.size === 0) continue;
              if (cache && cloneForCache && typeof cache.put === 'function') {
                cache.put(url, cloneForCache).catch(() => {});
              }
              const objUrl = safeCreateObjectUrl(blob);
              if (objUrl) {
                lruSet(url, { blobUrl: objUrl, isObjectUrl: true, decoded: false, sourceUrl: url });
                return objUrl;
              }
              warmUrls.add(url);
              return cand;
            } catch {
              sawNetworkOrCorsError = true;
            }
          }
        }

        if (sawHttpFailure && !sawNetworkOrCorsError) {
          throw new Error(`HTTP failure fetching media: ${url}`);
        }

        for (const cand of fetchCandidates) {
          try {
            const loaded = await probeDirectImage(cand);
            warmUrls.add(url);
            return loaded;
          } catch {
            // Try fallback host if direct load failed
          }
        }
        if (typeof fetchFn !== 'function' && typeof (HOST.Image ?? globalThis.Image) !== 'function') {
          return url;
        }
        throw new Error(`Unable to load media: ${url}`);
      })().finally(() => {
        inflight.delete(url);
      });

      inflight.set(url, job);
      return job;
    };

    const prewarm = async (urls = [], { concurrency = 2 } = {}) => {
      const conn = HOST.navigator?.connection ?? globalThis.navigator?.connection;
      if (conn?.saveData) return 0;
      const queue = [...new Set((urls || [])
        .map(u => safeStatusAssetUrl(u))
        .filter(u => u && (u.startsWith('https://') || u.startsWith('http://')) && !/^https:\/\/static\.wikia\.nocookie\.net\//i.test(u)))]
        .filter(u => !isWarm(u) && !mem.has(u));
      if (!queue.length) return 0;
      let cursor = 0;
      let warmed = 0;
      const limit = Math.max(1, Math.min(4, Number(concurrency) || 2));
      const worker = async () => {
        while (cursor < queue.length) {
          const target = queue[cursor];
          cursor += 1;
          try {
            const resolved = await resolve(target, { allowFallback: true });
            await probeDirectImage(resolved);
            markWarm(target);
            warmed += 1;
          } catch {}
        }
      };
      await Promise.all(Array.from({ length: Math.min(limit, queue.length) }, worker));
      return warmed;
    };

    return {
      maxEntries,
      getSyncUrl,
      isWarm,
      markWarm,
      evict,
      resolve,
      prewarm,
      stats: () => ({
        memSize: mem.size,
        warmCount: warmUrls.size,
        inflightCount: inflight.size,
        l2Available: typeof (HOST.caches ?? globalThis.caches)?.open === 'function',
      }),
      dispose: () => {
        for (const entry of mem.values()) {
          if (entry?.isObjectUrl && entry.blobUrl) safeRevokeObjectUrl(entry.blobUrl);
        }
        mem.clear();
        warmUrls.clear();
        inflight.clear();
      },
    };
  }

  try { HOST.__XBW_MEDIA_CACHE__?.dispose?.(); } catch {}
  const mediaCache = createSharedMediaCache({ maxEntries: MEDIA_MEMORY_MAX });
  HOST.__XBW_MEDIA_CACHE__ = mediaCache;

  const statusFailedMap = new WeakMap();
  let statusImgSeq = 0;

  function clearNodeFailedUrls(node) {
    if (!node) return;
    statusFailedMap.delete(node);
    delete node.dataset.xbwFailedUrls;
    delete node.dataset.xbwFailedUrl;
  }

  function getActiveStatusFailedSet(node) {
    if (!node) return new Set();
    if (!node.dataset.xbwFailedUrls) {
      statusFailedMap.delete(node);
      return new Set();
    }
    const now = Date.now();
    let map = statusFailedMap.get(node);
    if (!map) {
      map = new Map();
      statusFailedMap.set(node, map);
    }
    const rawList = String(node.dataset.xbwFailedUrls || '').split('|').filter(Boolean);
    rawList.forEach(item => {
      if (!map.has(item)) map.set(item, now);
    });
    let changed = false;
    for (const [u, ts] of map.entries()) {
      if (now - ts >= STATUS_FAILED_TTL_MS) {
        map.delete(u);
        changed = true;
      }
    }
    if (changed) {
      if (map.size) node.dataset.xbwFailedUrls = [...map.keys()].join('|');
      else delete node.dataset.xbwFailedUrls;
    }
    return new Set(map.keys());
  }

  function recordStatusFailedUrl(node, failedUrl) {
    const clean = String(failedUrl || '').trim();
    if (!node || !clean) return;
    const now = Date.now();
    let map = statusFailedMap.get(node);
    if (!map) {
      map = new Map();
      statusFailedMap.set(node, map);
    }
    map.set(clean, now);
    node.dataset.xbwFailedUrls = [...map.keys()].join('|');
  }

  function buildStatusImageCandidates(rawSource, isAvatar = false) {
    const url = safeStatusAssetUrl(rawSource);
    const candidates = [];
    if (!url) return { url: '', candidates };
    if (/^https:\/\/static\.wikia\.nocookie\.net\//.test(url)) {
      const stripped = encodeURIComponent(url.replace(/^https?:\/\//, ''));
      if (isAvatar) {
        // Server-side Lanczos3 downsampling to 256x256 Retina WebP eliminates thin-line aliasing on small avatar frames
        candidates.push(`${WIKIA_IMAGE_PROXY_BASE}${stripped}&w=256&h=256&fit=cover&a=top&we&output=webp&q=92`);
      }
      candidates.push(`${WIKIA_IMAGE_PROXY_BASE}${stripped}`);
    }
    candidates.push(url);
    return { url, candidates };
  }

  function clearPortraitPrevLayer(node) {
    const stage = node?.dataset?.field === 'portrait'
      ? node.closest?.('[data-field="portraitStage"]')
      : null;
    const prevLayer = stage?.querySelector?.('.char-portrait-layer-prev, [data-field="portraitPrev"]');
    if (!prevLayer) return;
    delete prevLayer.dataset.xbwPrevToken;
    prevLayer.classList?.remove?.('is-fading-out');
    prevLayer.hidden = true;
    prevLayer.removeAttribute('src');
  }

  function triggerPortraitCrossfade(node, token) {
    if (node?.dataset?.field !== 'portrait') return false;
    const stage = node.closest?.('[data-field="portraitStage"]');
    const prevLayer = stage?.querySelector?.('.char-portrait-layer-prev, [data-field="portraitPrev"]');
    if (!prevLayer) return false;
    const prevSrc = node.currentSrc || node.getAttribute?.('src') || '';
    if (!prevSrc || node.hidden || node.classList?.contains?.('xbw-img-pending') || node.classList?.contains?.('custom-xbw-img-pending')) {
      clearPortraitPrevLayer(node);
      return false;
    }
    applyPortraitFraming(prevLayer, node.dataset.xbwSource);
    prevLayer.dataset.xbwPrevToken = token;
    prevLayer.classList?.remove?.('is-fading-out');
    if (prevLayer.getAttribute('src') !== prevSrc) prevLayer.src = prevSrc;
    prevLayer.hidden = false;
    prevLayer.classList?.add?.('is-fading-out');
    const clearFn = () => {
      if (prevLayer.dataset.xbwPrevToken !== token) return;
      prevLayer.classList?.remove?.('is-fading-out');
      prevLayer.hidden = true;
      prevLayer.removeAttribute('src');
    };
    if (typeof HOST.setTimeout === 'function') {
      HOST.setTimeout(clearFn, 280);
    } else {
      clearFn();
    }
    return true;
  }

  function setStatusImage(node, source, alt) {
    if (!node) return false;
    const isAvatar = node.dataset?.field === 'avatar'
      || node.classList?.contains('xbw-status-avatar-image')
      || Boolean(node.closest?.('.xbw-vis-hero-avatar'));
    const { url, candidates } = buildStatusImageCandidates(source, isAvatar);
    const failed = getActiveStatusFailedSet(node);
    const next = candidates.find(candidate => !failed.has(candidate)) || '';
    if (!next) {
      applyPortraitFraming(node, '');
      clearPortraitPrevLayer(node);
      statusImgSeq += 1;
      node.dataset.xbwImgToken = String(statusImgSeq);
      node.classList?.remove?.('xbw-img-pending', 'custom-xbw-img-pending', 'is-crossfade-in');
      delete node.dataset.xbwActiveCand;
      node.hidden = true;
      node.alt = '';
      node.removeAttribute('data-xbw-source');
      node.removeAttribute('src');
      return false;
    }

    // Status images are actively loaded & decoded by JS; prevent off-screen loading="lazy" decode rejections
    try {
      if (node.loading !== 'eager') node.loading = 'eager';
    } catch {}

    const isLocal = next.startsWith('blob:') || next.startsWith('data:');
    const syncCached = isLocal ? next : mediaCache.getSyncUrl(next);
    const targetSrc = syncCached || next;
    const isHot = Boolean(isLocal ? mediaCache.isWarm(next) : (syncCached || mediaCache.isWarm(next)));

    if (
      node.dataset.xbwSource === url
      && node.getAttribute('src') === targetSrc
      && !node.classList?.contains?.('xbw-img-pending')
      && !node.classList?.contains?.('custom-xbw-img-pending')
      && !node.hidden
    ) {
      node.alt = alt;
      return true;
    }

    statusImgSeq += 1;
    const token = String(statusImgSeq);
    const didCrossfade = node.dataset.xbwSource !== url && triggerPortraitCrossfade(node, token);
    if (!isAvatar) applyPortraitFraming(node, url);
    node.dataset.xbwImgToken = token;
    node.dataset.xbwSource = url;
    node.dataset.xbwActiveCand = next;
    node.alt = alt;
    node.hidden = false;

    const pulseCrossfadeIn = () => {
      if (!didCrossfade || node.dataset?.field !== 'portrait') return;
      node.classList?.remove?.('is-crossfade-in');
      node.classList?.add?.('is-crossfade-in');
      if (typeof HOST.setTimeout === 'function') {
        HOST.setTimeout(() => {
          if (node.dataset.xbwImgToken === token) node.classList?.remove?.('is-crossfade-in');
        }, 280);
      }
    };

    if (isHot) {
      node.classList?.remove?.('xbw-img-pending', 'custom-xbw-img-pending');
      if (node.getAttribute('src') !== targetSrc) node.src = targetSrc;
      pulseCrossfadeIn();
      return true;
    }

    // Hide old bitmap immediately so slow cold loads never ghost the previous character
    node.classList?.add?.('xbw-img-pending');
    node.removeAttribute('src');

    const loadPromise = isLocal ? Promise.resolve(next) : mediaCache.resolve(next, { allowFallback: true });
    loadPromise.then(resolvedSrc => {
      if (!resolvedSrc) throw new Error('Empty resolved media src');
      if (node.dataset.xbwImgToken !== token || node.dataset.xbwSource !== url) return;
      node.hidden = false;
      node.alt = alt;
      if (node.getAttribute('src') !== resolvedSrc) node.src = resolvedSrc;
      const finish = () => {
        if (node.dataset.xbwImgToken !== token || node.dataset.xbwSource !== url) return;
        mediaCache.markWarm(next);
        node.classList?.remove?.('xbw-img-pending', 'custom-xbw-img-pending');
        pulseCrossfadeIn();
        const ownerRoot = node.closest?.(STATUS_ROOT_SELECTOR);
        if (ownerRoot && (node.dataset.field === 'portrait' || node.dataset.field === 'bgImage')) {
          syncStatusUiHiddenHeight(ownerRoot);
        }
      };
      if (typeof node.decode === 'function') {
        node.decode().then(finish, () => {
          if (node.dataset.xbwImgToken !== token || node.dataset.xbwSource !== url) return;
          if (node.complete && node.naturalWidth > 0) {
            finish();
            return;
          }
          // Do not evict/revoke shared blob URLs on off-screen decode rejection; wait for native load/error
          if (typeof node.addEventListener === 'function') {
            node.addEventListener('load', () => finish(), { once: true });
          } else {
            finish();
          }
        });
        return;
      }
      finish();
    }).catch(() => {
      if (node.dataset.xbwImgToken !== token || node.dataset.xbwSource !== url) return;
      clearPortraitPrevLayer(node);
      mediaCache.evict(next);
      recordStatusFailedUrl(node, next);
      setStatusImage(node, source, alt);
    });
    return true;
  }

  let statusPrewarmSignature = '';
  let statusPrewarmTimer = null;

  function scheduleStatusMediaPrewarm(characters = []) {
    if (!Array.isArray(characters) || !characters.length) return;
    const prioritized = [
      ...characters.filter(c => !c.isPlayer && c.present === true),
      ...characters.filter(c => !c.isPlayer && c.present !== true),
      ...characters.filter(c => c.isPlayer),
    ].slice(0, 8);
    const urls = [];
    const seen = new Set();
    for (const ch of prioritized) {
      const avCand = buildStatusImageCandidates(ch?.visual?.avatars?.[0], true).candidates[0] || '';
      const ptCand = buildStatusImageCandidates(ch?.visual?.portraits?.[0], false).candidates[0] || '';
      for (const u of [avCand, ptCand]) {
        if (u && (u.startsWith('https://') || u.startsWith('http://')) && !/^https:\/\/static\.wikia\.nocookie\.net\//i.test(u) && !seen.has(u)) {
          seen.add(u);
          urls.push(u);
        }
      }
    }
    if (!urls.length) return;
    const sig = urls.join('|');
    if (sig === statusPrewarmSignature) return;
    statusPrewarmSignature = sig;
    if (statusPrewarmTimer !== null) {
      try { HOST.clearTimeout?.(statusPrewarmTimer); } catch {}
      statusPrewarmTimer = null;
    }
    const run = () => {
      statusPrewarmTimer = null;
      mediaCache.prewarm(urls, { concurrency: 2 }).catch(() => {});
    };
    if (typeof HOST.requestIdleCallback === 'function') {
      HOST.requestIdleCallback(run, { timeout: 1200 });
    } else if (typeof HOST.setTimeout === 'function') {
      statusPrewarmTimer = HOST.setTimeout(run, 350);
    }
  }

  function mirrorStatusClassVariants(root) {
    if (!root) return;
    for (const node of [root, ...root.querySelectorAll('[class]')]) {
      for (const className of [...node.classList]) {
        if (className.startsWith('custom-')) {
          node.classList.add(className.slice('custom-'.length));
        } else if (className.startsWith('xbw-') || className.startsWith('char-')) {
          node.classList.add(`custom-${className}`);
        }
      }
    }
  }

  function ensureCustomVisualStatusNodes(root) {
    if (!root) return;
    mirrorStatusClassVariants(root);
    applySwipeFirewall(root);
    const portraitStage = root.querySelector('[data-field="portraitStage"]');
    if (portraitStage) {
      const portraitImg = portraitStage.querySelector('[data-field="portrait"]');
      if (portraitImg) {
        portraitImg.classList.add('char-portrait-layer');
        let prevImg = portraitStage.querySelector('.char-portrait-layer-prev, [data-field="portraitPrev"]');
        if (!prevImg) {
          prevImg = DOC.createElement('img');
          prevImg.className = 'xbw-status-portrait-image char-portrait-layer-prev';
          prevImg.dataset.field = 'portraitPrev';
          prevImg.alt = '';
          prevImg.decoding = 'async';
          prevImg.referrerPolicy = 'no-referrer';
          prevImg.hidden = true;
          portraitStage.insertBefore(prevImg, portraitImg);
        } else {
          prevImg.classList.add('xbw-status-portrait-image', 'char-portrait-layer-prev');
        }
      }
    }
    const rail = root.querySelector('[data-field="relationRail"]');
    if (rail) applySwipeFirewall(rail, { alwaysStopTouchMove: true });

    let bgStage = root.querySelector('[data-field="bgStage"]');
    if (!bgStage || !bgStage.querySelector('[data-field="bgImage"]') || !bgStage.querySelector('[data-field="bgScrim"]')) {
      if (!bgStage) {
        bgStage = DOC.createElement('div');
        bgStage.className = 'xbw-status-bg-stage';
        bgStage.dataset.field = 'bgStage';
        bgStage.setAttribute('aria-hidden', 'true');
        root.insertBefore(bgStage, root.firstChild);
      } else {
        bgStage.replaceChildren();
      }
      const bgImg = DOC.createElement('img');
      bgImg.className = 'xbw-status-bg-image';
      bgImg.dataset.field = 'bgImage';
      bgImg.alt = '';
      bgImg.decoding = 'async';
      bgImg.referrerPolicy = 'no-referrer';
      const bgScrim = DOC.createElement('span');
      bgScrim.className = 'xbw-status-bg-scrim';
      bgScrim.dataset.field = 'bgScrim';
      bgStage.append(bgImg, bgScrim);
    }
    ensureWorkEmblemNode(root);

    const dedupeExtraButtons = (container, selector) => {
      if (!container) return;
      const matches = [...container.querySelectorAll(selector)];
      matches.slice(1).forEach(extra => extra.remove());
    };

    const locWrap = root.querySelector('.xbw-status-location-wrap, .custom-xbw-status-location-wrap');
    if (locWrap) {
      if (!locWrap.querySelector('[data-xbw-micro-edit="location"]')) {
        const locEditBtn = DOC.createElement('button');
        locEditBtn.type = 'button';
        locEditBtn.className = 'xbw-micro-edit-btn';
        locEditBtn.dataset.xbwMicroEdit = 'location';
        locEditBtn.title = '编辑当前地点';
        locEditBtn.setAttribute('aria-label', '编辑当前地点');
        locEditBtn.textContent = '✎';
        locWrap.append(locEditBtn);
      }
      dedupeExtraButtons(locWrap, '[data-xbw-micro-edit="location"]');
    }
    const worldMeta = root.querySelector('.xbw-status-world-meta, .custom-xbw-status-world-meta');
    if (worldMeta) {
      const timeEl = worldMeta.querySelector('[data-field="time"]');
      if (timeEl && !timeEl.closest('.xbw-status-time-wrap, .custom-xbw-status-time-wrap')) {
        const timeWrap = DOC.createElement('span');
        timeWrap.className = 'xbw-status-time-wrap';
        timeEl.parentNode?.insertBefore(timeWrap, timeEl);
        timeWrap.append(timeEl);
      }
      const timeWrap = worldMeta.querySelector('.xbw-status-time-wrap, .custom-xbw-status-time-wrap');
      if (timeWrap && timeEl) {
        const nestedWraps = [...worldMeta.querySelectorAll('.xbw-status-time-wrap, .custom-xbw-status-time-wrap')];
        nestedWraps.slice(1).forEach(extraWrap => {
          if (extraWrap.contains(timeEl)) {
            timeWrap.append(timeEl);
          }
          extraWrap.remove();
        });
        if (!timeWrap.querySelector('[data-xbw-micro-edit="time"]')) {
          const timeEditBtn = DOC.createElement('button');
          timeEditBtn.type = 'button';
          timeEditBtn.className = 'xbw-micro-edit-btn';
          timeEditBtn.dataset.xbwMicroEdit = 'time';
          timeEditBtn.title = '编辑当前时间';
          timeEditBtn.setAttribute('aria-label', '编辑当前时间');
          timeEditBtn.textContent = '✎';
          timeWrap.append(timeEditBtn);
        }
        dedupeExtraButtons(worldMeta, '[data-xbw-micro-edit="time"]');
      }
    }

    const affectionBox = root.querySelector('[data-xbw-pane="status"] .xbw-status-affection, [data-xbw-pane="status"] .custom-xbw-status-affection');
    if (affectionBox) {
      if (!affectionBox.querySelector('[data-xbw-micro-edit="affection"]')) {
        const labelSpan = affectionBox.querySelector('span:first-child');
        const head = DOC.createElement('div');
        head.className = 'xbw-status-affection-head';
        if (labelSpan && !labelSpan.classList.contains('xbw-status-affection-stage') && !labelSpan.classList.contains('custom-xbw-status-affection-stage')) {
          head.append(labelSpan);
        } else {
          const s = DOC.createElement('span');
          s.textContent = '好感度';
          head.append(s);
        }
        const affEditBtn = DOC.createElement('button');
        affEditBtn.type = 'button';
        affEditBtn.className = 'xbw-micro-edit-btn';
        affEditBtn.dataset.xbwMicroEdit = 'affection';
        affEditBtn.title = '调整好感度';
        affEditBtn.setAttribute('aria-label', '调整好感度');
        affEditBtn.textContent = '✎';
        const helpBtn = DOC.createElement('button');
        helpBtn.type = 'button';
        helpBtn.className = 'xbw-help-btn';
        helpBtn.dataset.xbwHelp = 'micro-edit';
        helpBtn.title = '什么是原地轻编辑？';
        helpBtn.setAttribute('aria-label', '原地轻编辑说明');
        helpBtn.textContent = '?';
        head.append(affEditBtn, helpBtn);
        affectionBox.insertBefore(head, affectionBox.firstChild);
      }
      dedupeExtraButtons(affectionBox, '[data-xbw-micro-edit="affection"]');
      dedupeExtraButtons(affectionBox, '[data-xbw-help="micro-edit"]');
    }

    const quickActions = root.querySelector('.xbw-status-quick-actions, .custom-xbw-status-quick-actions');
    if (quickActions) {
      applySwipeFirewall(quickActions, { alwaysStopTouchMove: true });
      // Remove legacy crowded topbar buttons (plot/worldbook/float moved into console & script menu)
      quickActions.querySelectorAll('[data-xbw-status-action="open-plot"], [data-xbw-status-action="open-worldbook"], [data-xbw-status-action="toggle-float"]').forEach(el => el.remove());

      let phoneBtn = quickActions.querySelector('[data-xbw-status-action="open-phone"]');
      if (!phoneBtn) {
        phoneBtn = DOC.createElement('button');
        phoneBtn.type = 'button';
        phoneBtn.className = 'xbw-status-quick-button xbw-status-dock-btn';
        phoneBtn.dataset.xbwStatusAction = 'open-phone';
        phoneBtn.setAttribute('aria-label', '打开以太终端（小手机）');
        phoneBtn.title = '打开以太终端（小手机）';
        const labelSpan = DOC.createElement('span');
        labelSpan.textContent = '终端';
        const badge = DOC.createElement('span');
        badge.className = 'xbw-status-dock-badge';
        badge.dataset.field = 'phoneUnreadBadge';
        badge.hidden = true;
        badge.textContent = '0';
        phoneBtn.append(labelSpan, badge);
      }

      let visualBtn = quickActions.querySelector('[data-xbw-status-action="open-visuals"]');
      if (!visualBtn) {
        visualBtn = DOC.createElement('button');
        visualBtn.type = 'button';
        visualBtn.className = 'xbw-status-quick-button xbw-status-visual-entry';
        visualBtn.dataset.xbwStatusAction = 'open-visuals';
        visualBtn.setAttribute('aria-label', '自定义头像、立绘与状态栏背景');
        visualBtn.title = '自定义头像、角色立绘与状态栏背景（图床链接跨设备同步）';
        visualBtn.textContent = '自定义图';
      }

      const uiToggleBtn = quickActions.querySelector('[data-xbw-status-action="toggle-ui"]');
      const collapseBtn = quickActions.querySelector('[data-xbw-status-action="toggle-collapse"]');
      const ordered = [phoneBtn, visualBtn, uiToggleBtn, collapseBtn].filter(Boolean);
      ordered.forEach(node => quickActions.append(node));
    }

    // Remove legacy mid-statusbar inline options card & replace with lightweight bottom-right pill
    root.querySelectorAll('[data-field="actionOptionsCard"]').forEach(el => el.remove());

    const panes = root.querySelector('.xbw-status-panes, .custom-xbw-status-panes');
    if (panes && !panes.querySelector('[data-xbw-pane="inventory"]')) {
      const invPane = DOC.createElement('section');
      invPane.className = 'xbw-status-pane custom-xbw-status-pane';
      invPane.dataset.xbwPane = 'inventory';
      invPane.hidden = true;
      const statusPane = panes.querySelector('[data-xbw-pane="status"]');
      if (statusPane && statusPane.nextSibling) panes.insertBefore(invPane, statusPane.nextSibling);
      else panes.append(invPane);
    }
    const footer = root.querySelector('.xbw-status-footer, .custom-xbw-status-footer');
    if (footer) {
      if (!root.querySelector('[data-field="optionsPillWrap"]')) {
        const pillWrap = createStatusEl('div', 'xbw-status-footer-aux', { 'data-field': 'optionsPillWrap', hidden: true }, [
          createStatusEl('button', 'xbw-status-options-pill', { type: 'button', 'data-xbw-status-action': 'open-options-drawer', hidden: true }, [
            createStatusEl('span', '', { text: '⚡ 选项' }),
            createStatusEl('span', 'xbw-status-options-count', { 'data-field': 'actionOptionsCount', text: '0' }),
          ]),
        ]);
        footer.parentNode?.insertBefore(pillWrap, footer);
      }
      applySwipeFirewall(footer, { alwaysStopTouchMove: true });
      if (!footer.querySelector('[data-xbw-tab="inventory"]')) {
        const invTab = DOC.createElement('button');
        invTab.type = 'button';
        invTab.className = 'xbw-status-tab custom-xbw-status-tab';
        invTab.dataset.xbwTab = 'inventory';
        invTab.setAttribute('aria-selected', 'false');
        const iconSpan = DOC.createElement('span');
        iconSpan.className = 'xbw-status-tab-icon custom-xbw-status-tab-icon';
        iconSpan.textContent = '🎒';
        const labelSpan = DOC.createElement('span');
        labelSpan.textContent = '背包';
        invTab.append(iconSpan, labelSpan);
        const statusTab = footer.querySelector('[data-xbw-tab="status"]');
        if (statusTab && statusTab.nextSibling) footer.insertBefore(invTab, statusTab.nextSibling);
        else footer.append(invTab);
      }
      const tabCount = footer.querySelectorAll('[data-xbw-tab]').length;
      if (tabCount > 0) footer.style?.setProperty?.('--xbw-status-tab-count', String(tabCount));
    }
    syncPhoneUnreadBadges();
    applyPortraitHeightToRoots();

    const statusPaneNode = root.querySelector('[data-xbw-pane="status"]');
    if (statusPaneNode) {
      const sub = statusPaneNode.querySelector('[data-field="characterSubtitle"]');
      if (sub && sub.parentNode && !statusPaneNode.querySelector('[data-field="formSwitchSlot"]')) {
        const slot = DOC.createElement('div');
        slot.className = 'xbw-status-form-bar custom-xbw-status-form-bar';
        slot.dataset.field = 'formSwitchSlot';
        slot.hidden = true;
        sub.parentNode.insertBefore(slot, sub.nextSibling);
      }
      clearEquippedChipBadges(statusPaneNode);
    }
  }

  function readPhoneUnreadCount() {
    try {
      const fn = HOST.__XBW_PHONE__?.getUnreadCount;
      if (typeof fn === 'function') {
        const count = Number(fn());
        if (Number.isFinite(count) && count >= 0) {
          cachedPhoneUnreadCount = Math.trunc(count);
          return cachedPhoneUnreadCount;
        }
      }
    } catch {}
    return Math.max(0, Math.trunc(Number(cachedPhoneUnreadCount) || 0));
  }

  function syncPhoneUnreadBadges(explicitCount = null) {
    if (explicitCount !== null && explicitCount !== undefined && Number.isFinite(Number(explicitCount))) {
      cachedPhoneUnreadCount = Math.max(0, Math.trunc(Number(explicitCount)));
    }
    const count = explicitCount !== null && explicitCount !== undefined
      ? cachedPhoneUnreadCount
      : readPhoneUnreadCount();
    const label = count > 99 ? '99+' : String(count);
    $$(DOC, '[data-field="phoneUnreadBadge"]').forEach(badge => {
      badge.textContent = label;
      badge.hidden = count <= 0;
    });
    const floatBadge = DOC.querySelector(`#${FLOAT_HUD_ID} [data-field="floatPhoneUnread"]`);
    if (floatBadge) {
      floatBadge.textContent = label;
      floatBadge.hidden = count <= 0;
    }
    return count;
  }

  function installPhoneUnreadListener() {
    if (phoneUnreadListenerBound) return;
    phoneUnreadListenerBound = true;
    const handler = ev => {
      const nextCount = Number(ev?.detail?.count);
      if (Number.isFinite(nextCount) && nextCount >= 0) {
        syncPhoneUnreadBadges(nextCount);
      } else {
        syncPhoneUnreadBadges();
      }
    };
    try { HOST.addEventListener?.('xbw:phone-unread', handler); } catch {}
    try {
      if (DOC !== HOST.document) DOC.addEventListener?.('xbw:phone-unread', handler);
    } catch {}
  }

  function clampPositionToViewport(el, rawX, rawY) {
    const vw = Math.max(320, Number(HOST.innerWidth || globalThis.innerWidth || 1280));
    const vh = Math.max(320, Number(HOST.innerHeight || globalThis.innerHeight || 800));
    const rect = typeof el?.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null;
    const w = Math.max(120, Math.min(vw - 16, Math.round(rect?.width || 320)));
    const h = Math.max(44, Math.min(vh - 16, Math.round(rect?.height || 140)));
    const x = Math.max(8, Math.min(vw - w - 8, Math.round(Number(rawX) || 16)));
    const y = Math.max(8, Math.min(vh - h - 8, Math.round(Number(rawY) || 18)));
    return { x, y };
  }

  function makeDraggableWithinViewport(container, handle, onCommitPos) {
    if (!container || !handle) return;
    applySwipeFirewall(container, { alwaysStopTouchMove: true });
    let dragging = false;
    let moved = false;
    let startClientX = 0;
    let startClientY = 0;
    let startLeft = 0;
    let startTop = 0;

    const readXY = ev => {
      const t = ev?.touches?.[0] || ev?.changedTouches?.[0] || ev;
      return { x: Number(t?.clientX) || 0, y: Number(t?.clientY) || 0 };
    };

    const onMove = ev => {
      if (!dragging) return;
      const pt = readXY(ev);
      const dx = pt.x - startClientX;
      const dy = pt.y - startClientY;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return;
      moved = true;
      ev?.preventDefault?.();
      ev?.stopPropagation?.();
      const clamped = clampPositionToViewport(container, startLeft + dx, startTop + dy);
      container.style.left = `${clamped.x}px`;
      container.style.top = `${clamped.y}px`;
      container.style.right = 'auto';
      container.style.bottom = 'auto';
    };

    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      try {
        DOC.removeEventListener('mousemove', onMove);
        DOC.removeEventListener('mouseup', onUp);
        DOC.removeEventListener('touchmove', onMove);
        DOC.removeEventListener('touchend', onUp);
        DOC.removeEventListener('pointermove', onMove);
        DOC.removeEventListener('pointerup', onUp);
      } catch {}
      if (moved) {
        const left = parseInt(container.style.left, 10);
        const top = parseInt(container.style.top, 10);
        if (Number.isFinite(left) && Number.isFinite(top)) {
          onCommitPos?.(clampPositionToViewport(container, left, top));
        }
      }
    };

    const onDown = ev => {
      if (ev?.target?.closest?.('button, input, select, a')) return;
      const pt = readXY(ev);
      const rect = typeof container.getBoundingClientRect === 'function' ? container.getBoundingClientRect() : null;
      startLeft = Number.isFinite(parseInt(container.style.left, 10))
        ? parseInt(container.style.left, 10)
        : Math.round(rect?.left || 16);
      startTop = Number.isFinite(parseInt(container.style.top, 10))
        ? parseInt(container.style.top, 10)
        : Math.round(rect?.top || 16);
      startClientX = pt.x;
      startClientY = pt.y;
      dragging = true;
      moved = false;
      ev?.stopPropagation?.();
      DOC.addEventListener('mousemove', onMove);
      DOC.addEventListener('mouseup', onUp);
      DOC.addEventListener('touchmove', onMove, { passive: false });
      DOC.addEventListener('touchend', onUp);
      DOC.addEventListener('pointermove', onMove);
      DOC.addEventListener('pointerup', onUp);
    };

    handle.addEventListener('mousedown', onDown);
    handle.addEventListener('touchstart', onDown, { passive: true });
    handle.addEventListener('pointerdown', onDown);
  }

  function renderFloatingStatusHud(overrideState = null) {
    if (!floatHudEnabled) {
      DOC.getElementById(FLOAT_HUD_ID)?.remove();
      $$(DOC, '[data-xbw-status-action="toggle-float"]').forEach(btn => {
        btn.classList.remove('is-active');
        btn.setAttribute('aria-pressed', 'false');
      });
      return null;
    }
    ensureStyles();
    const state = overrideState || lastKnownStatusState() || currentState();
    const world = state?.世界 ?? {};
    const workId = resolveUiWorkId(world);
    const locText = resolveWorldLocation(world, '未记录地点');
    const timeText = normalizeStoryTime(world.时间点, '时间未知');
    const models = buildCharacterModels(state).filter(c => !c.isPlayer);
    const presentNames = models.filter(c => c.presence).map(c => c.name);
    const unread = readPhoneUnreadCount();

    let hud = DOC.getElementById(FLOAT_HUD_ID);
    if (!hud) {
      hud = DOC.createElement('aside');
      hud.id = FLOAT_HUD_ID;
      hud.className = 'xbw-float-hud';
      hud.setAttribute('aria-label', '极简悬浮状态胶囊');
      DOC.body.append(hud);
    }
    applyWorkThemeTokens(hud, workId);
    hud.classList.toggle('is-collapsed', floatHudCollapsed);
    hud.replaceChildren();

    const handle = DOC.createElement('div');
    handle.className = 'xbw-float-drag-handle';
    const titleWrap = DOC.createElement('div');
    titleWrap.className = 'xbw-float-title';
    const dot = DOC.createElement('span');
    dot.className = 'xbw-float-dot';
    const locSpan = DOC.createElement('span');
    locSpan.textContent = locText;
    titleWrap.append(dot, locSpan);

    const headBtns = DOC.createElement('div');
    headBtns.className = 'xbw-float-actions';
    const collapseBtn = DOC.createElement('button');
    collapseBtn.type = 'button';
    collapseBtn.className = 'xbw-float-btn';
    collapseBtn.textContent = floatHudCollapsed ? '展开' : '收折';
    collapseBtn.addEventListener('click', () => {
      floatHudCollapsed = !floatHudCollapsed;
      saveConsoleSettings();
      renderFloatingStatusHud(state);
    });
    const closeBtn = DOC.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'xbw-float-btn';
    closeBtn.setAttribute('aria-label', '关闭悬浮胶囊');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', () => toggleFloatingStatusHud(false));
    headBtns.append(collapseBtn, closeBtn);
    handle.append(titleWrap, headBtns);

    const body = DOC.createElement('div');
    body.className = 'xbw-float-body';
    const meta = DOC.createElement('div');
    meta.className = 'xbw-float-meta';
    const tEl = DOC.createElement('span');
    tEl.textContent = timeText;
    const mEl = DOC.createElement('span');
    mEl.textContent = `${workConfig(workId).name} · ${statusText(world.模式, '主线')}`;
    meta.append(tEl, mEl);

    const party = DOC.createElement('div');
    party.className = 'xbw-float-party';
    party.textContent = presentNames.length ? `在场：${presentNames.join(' · ')}` : '当前无在场同伴';

    const actions = DOC.createElement('div');
    actions.className = 'xbw-float-actions';
    const phoneBtn = DOC.createElement('button');
    phoneBtn.type = 'button';
    phoneBtn.className = 'xbw-float-btn';
    const phoneLabel = DOC.createElement('span');
    phoneLabel.textContent = '终端';
    const phoneBadge = DOC.createElement('span');
    phoneBadge.className = 'xbw-status-dock-badge';
    phoneBadge.dataset.field = 'floatPhoneUnread';
    phoneBadge.textContent = unread > 99 ? '99+' : String(unread);
    phoneBadge.hidden = unread <= 0;
    phoneBtn.append(phoneLabel, phoneBadge);
    phoneBtn.addEventListener('click', () => openPhonePanelSafely());

    const plotBtn = DOC.createElement('button');
    plotBtn.type = 'button';
    plotBtn.className = 'xbw-float-btn';
    plotBtn.textContent = '剧情台';
    plotBtn.addEventListener('click', () => openPlotConsole());

    const wbBtn = DOC.createElement('button');
    wbBtn.type = 'button';
    wbBtn.className = 'xbw-float-btn';
    wbBtn.textContent = '世界书';
    wbBtn.addEventListener('click', () => openWorldbookConsole());

    actions.append(phoneBtn, plotBtn, wbBtn);
    body.append(meta, party, actions);
    hud.append(handle, body);

    if (floatHudPos) {
      const clamped = clampPositionToViewport(hud, floatHudPos.x, floatHudPos.y);
      hud.style.left = `${clamped.x}px`;
      hud.style.top = `${clamped.y}px`;
      hud.style.right = 'auto';
      hud.style.bottom = 'auto';
    }
    makeDraggableWithinViewport(hud, handle, pos => {
      floatHudPos = pos;
      saveConsoleSettings();
    });
    $$(DOC, '[data-xbw-status-action="toggle-float"]').forEach(btn => {
      btn.classList.add('is-active');
      btn.setAttribute('aria-pressed', 'true');
    });
    return hud;
  }

  function toggleFloatingStatusHud(nextEnabled = !floatHudEnabled) {
    floatHudEnabled = Boolean(nextEnabled);
    saveConsoleSettings();
    renderFloatingStatusHud();
    return floatHudEnabled;
  }

  function openPhonePanelSafely() {
    if (typeof HOST.__XBW_PHONE__?.openPhone === 'function') {
      HOST.__XBW_PHONE__.openPhone();
      return true;
    }
    HOST.toastr?.info?.('以太通讯终端（小手机）尚未加载完成，请稍候片刻重试。');
    return false;
  }

  // Package B: Inline Action Options Parser & Renderer
  function parseActionOptionsFromText(rawText) {
    const cleaned = safeText(rawText)
      .replace(/```[\s\S]*?```/g, '\n')
      .replace(/<(UpdateVariable|update|thinking|think|aegis_whisper|monado_vision|xbw_msg|xbw_cg|xbw_forum_seed)[^>]*>[\s\S]*?<\/\1>/gi, '\n')
      .replace(/<(?:xbw_bounty_done|xbw_call|StatusPlaceHolderImpl)[^>]*\/?>/gi, '\n');

    const normalizeOptLine = line => safeText(line)
      .replace(/^\s*(?:\[\d+\]|（\d+）|\(\d+\)|\d+[.、)）:：\]]|[①②③④⑤⑥⑦⑧⑨⑩]|[-*•]|选项\s*\d+[：:.\s]*)\s*/u, '')
      .replace(/\*\*/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 180);

    const results = [];
    const seen = new Set();
    const pushOpt = raw => {
      const text = normalizeOptLine(raw);
      if (!text || text.length < 2 || seen.has(text)) return;
      seen.add(text);
      results.push({ id: `opt_${results.length + 1}`, index: results.length + 1, text });
    };

    const xbwOptMatches = [...cleaned.matchAll(/<xbw_options\b[^>]*>([\s\S]*?)<\/xbw_options>/gi)];
    if (xbwOptMatches.length) {
      const inner = xbwOptMatches.at(-1)[1];
      const tagMatches = [...inner.matchAll(/<(?:option|item|choice)\b[^>]*>([\s\S]*?)<\/(?:option|item|choice)>/gi)];
      if (tagMatches.length) {
        tagMatches.forEach(m => pushOpt(m[1]));
      } else {
        inner.split(/\r?\n/).forEach(line => {
          if (line.trim()) pushOpt(line);
        });
      }
      return results.slice(0, 8);
    }

    const selMatches = [...cleaned.matchAll(/<(selection|options)\b[^>]*>([\s\S]*?)<\/\1>/gi)];
    if (selMatches.length) {
      const inner = selMatches.at(-1)[2];
      const tagMatches = [...inner.matchAll(/<(?:option|item|choice)\b[^>]*>([\s\S]*?)<\/(?:option|item|choice)>/gi)];
      if (tagMatches.length) {
        tagMatches.forEach(m => pushOpt(m[1]));
      } else {
        inner.split(/\r?\n/).forEach(line => {
          if (line.trim()) pushOpt(line);
        });
      }
      return results.slice(0, 8);
    }

    const lines = cleaned.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const tail = lines.slice(-18);
    const numberedRe = /^(?:\[\d+\]|（\d+）|\(\d+\)|\d+[.、)）]|①|②|③|④|⑤|⑥|⑦|⑧|选项\s*\d+[：:])\s*\S+/u;
    let bestRun = [];
    let currentRun = [];
    for (const line of tail) {
      if (numberedRe.test(line)) {
        currentRun.push(line);
      } else if (currentRun.length > 0) {
        if (currentRun.length >= 2) bestRun = currentRun;
        currentRun = [];
      }
    }
    if (currentRun.length >= 2) bestRun = currentRun;
    bestRun.forEach(line => pushOpt(line));
    return results.slice(0, 8);
  }

  function appendToComposerInput(optionText, inputSelector = '#send_textarea') {
    const clean = safeText(optionText).trim();
    if (!clean) return { ok: false, reason: '选项内容为空' };
    const inputEl = DOC.querySelector(inputSelector) || DOC.querySelector('#send_textarea');
    if (!inputEl) {
      HOST.toastr?.warning?.('未找到酒馆输入栏（#send_textarea）。');
      return { ok: false, reason: '未找到输入栏' };
    }
    const existing = safeText(inputEl.value);
    const hasContent = existing.trim().length > 0;
    const endsWithNewline = existing.endsWith('\n') || existing.endsWith('\r');
    const nextValue = !hasContent
      ? clean
      : (endsWithNewline ? `${existing}${clean}` : `${existing}\n${clean}`);
    inputEl.value = nextValue;
    try {
      inputEl.dispatchEvent(new HOST.Event('input', { bubbles: true }));
      inputEl.dispatchEvent(new HOST.Event('change', { bubbles: true }));
    } catch {}
    try {
      inputEl.focus?.();
      if (typeof inputEl.setSelectionRange === 'function') {
        inputEl.setSelectionRange(nextValue.length, nextValue.length);
      }
      if (typeof inputEl.scrollHeight === 'number') {
        inputEl.scrollTop = inputEl.scrollHeight;
      }
    } catch {}
    return {
      ok: true,
      value: nextValue,
      appended: hasContent,
      lineCount: nextValue.split(/\r?\n/).filter(line => line.trim()).length,
    };
  }

  function injectOptionToChatInput(optionText, { autoSend = false } = {}) {
    const clean = safeText(optionText).trim();
    if (!clean) return { ok: false, reason: '选项内容为空' };
    if (!autoSend) {
      const res = appendToComposerInput(clean);
      return res.ok ? { ...res, sent: false } : res;
    }
    const inputEl = DOC.querySelector('#send_textarea');
    if (!inputEl) {
      HOST.toastr?.warning?.('未找到酒馆输入栏（#send_textarea）。');
      return { ok: false, reason: '未找到输入栏' };
    }
    inputEl.value = clean;
    try {
      inputEl.dispatchEvent(new HOST.Event('input', { bubbles: true }));
      inputEl.dispatchEvent(new HOST.Event('change', { bubbles: true }));
    } catch {}
    inputEl.focus?.();
    const sendBtn = DOC.querySelector('#send_but');
    if (sendBtn && !sendBtn.disabled) {
      sendBtn.click();
    } else if (typeof liveContext()?.generate === 'function') {
      liveContext().generate();
    } else if (typeof triggerSlash === 'function') {
      triggerSlash('/send ' + clean);
    }
    return { ok: true, sent: true };
  }

  function resolveLatestAssistantReplyText(latestCtx = null) {
    const messages = Array.isArray(latestCtx?.messages)
      ? latestCtx.messages
      : (Array.isArray(liveContext()?.chat) ? liveContext().chat : []);
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const msg = messages[i];
      if (!msg || msg.is_system || msg.is_user) continue;
      if (typeof msg.mes === 'string' && msg.mes.trim()) return msg.mes;
      if (typeof msg.message === 'string' && msg.message.trim()) return msg.message;
    }
    const domReplies = $$(DOC, '.mes[is_user="false"] .mes_text');
    const lastDom = domReplies.at(-1);
    return safeText(lastDom?.textContent || '');
  }

  function matchesQuickOptionsWorldbookEntry(entry) {
    if (!entry || typeof entry !== 'object') return false;
    const uid = Number(entry.uid ?? entry.id);
    if (Number.isFinite(uid) && uid === ACTION_OPTIONS_WB_UID) return true;
    const title = entryName(entry);
    if (title === ACTION_OPTIONS_WB_COMMENT) return true;
    return safeText(entry.comment || entry.name).includes('快捷行动选项');
  }

  function findQuickOptionsWorldbookEntry(entries = null) {
    const list = Array.isArray(entries) ? entries : readEmbeddedWorldbookEntries();
    return list.find(entry => matchesQuickOptionsWorldbookEntry(entry)) || null;
  }

  function refreshActionOptionsPills(latestCtx = null) {
    $$(DOC, STATUS_ROOT_SELECTOR).forEach(root => {
      const isHistorical = root.dataset.xbwHistorical === 'true';
      renderActionOptionsPill(root, latestCtx, { isHistorical });
    });
  }

  async function syncActionOptionsStateFromWorldbook(entries = null) {
    try {
      let sourceEntries = Array.isArray(entries) ? entries : null;
      if (!sourceEntries) {
        const wbName = await resolveWorldbookName();
        if (wbName && typeof getWorldbook === 'function') {
          sourceEntries = await readWorldbookCached(wbName, false);
        }
      }
      const match = findQuickOptionsWorldbookEntry(sourceEntries);
      if (match && typeof match.enabled === 'boolean' && match.enabled !== actionOptionsEnabled) {
        actionOptionsEnabled = match.enabled;
        saveConsoleSettings();
        refreshActionOptionsPills();
      }
      return actionOptionsEnabled;
    } catch {
      return actionOptionsEnabled;
    }
  }

  async function setActionOptionsEnabled(nextEnabled = !actionOptionsEnabled, { syncWorldbook = true } = {}) {
    const target = Boolean(nextEnabled);
    actionOptionsEnabled = target;
    saveConsoleSettings();
    refreshActionOptionsPills();
    let syncedWorldbook = false;
    if (syncWorldbook) {
      try {
        const wbName = await resolveWorldbookName();
        if (wbName && typeof updateWorldbookWith === 'function') {
          await updateWorldbookWith(wbName, current => {
            if (!Array.isArray(current)) return current;
            let touched = false;
            const mapped = current.map(entry => {
              if (!matchesQuickOptionsWorldbookEntry(entry)) return entry;
              touched = true;
              return entry.enabled === target ? entry : { ...entry, enabled: target };
            });
            return touched ? mapped : current;
          });
          invalidateWorldbookCache();
          syncedWorldbook = true;
        }
      } catch (error) {
        console.warn('[Xenoblade world] Failed to sync quick action options worldbook state', error);
      }
    }
    return { ok: true, enabled: actionOptionsEnabled, syncedWorldbook };
  }

  function renderActionOptionsPill(root, latestCtx = null, { isHistorical = false } = {}) {
    const wrap = root?.querySelector?.('[data-field="optionsPillWrap"]');
    const pillBtn = root?.querySelector?.('[data-xbw-status-action="open-options-drawer"]');
    const countEl = root?.querySelector?.('[data-field="actionOptionsCount"]');
    if (!wrap || !pillBtn) return;
    if (isHistorical || !actionOptionsEnabled) {
      wrap.hidden = true;
      pillBtn.hidden = true;
      if (countEl) countEl.textContent = '0';
      return;
    }
    const rawText = resolveLatestAssistantReplyText(latestCtx);
    const options = parseActionOptionsFromText(rawText);
    if (countEl) countEl.textContent = String(options.length);
    const show = options.length > 0;
    wrap.hidden = !show;
    pillBtn.hidden = !show;
    pillBtn.setAttribute('aria-label', show ? `打开快捷行动选项（${options.length} 项）` : '打开快捷行动选项');
  }

  function openActionOptionsDrawer({ latestCtx = null } = {}) {
    const overlay = openOverlay(
      '⚡ 快捷行动选项',
      '点击「填入输入框」保留原内容并换行追加，支持多条累计；点击「直接发送」立即提交本条。',
      body => {
        const renderDrawerBody = () => {
          body.replaceChildren();
          const statusRow = DOC.createElement('div');
          statusRow.className = 'xbw-opt-drawer-status';
          const statusLeft = DOC.createElement('div');
          statusLeft.className = 'xbw-vis-pill-group';
          const badge = DOC.createElement('span');
          badge.className = `xbw-vis-pill ${actionOptionsEnabled ? 'is-sync' : 'is-local'}`;
          badge.textContent = actionOptionsEnabled
            ? `世界书联动：${ACTION_OPTIONS_WB_COMMENT}（已开启）`
            : `世界书联动：${ACTION_OPTIONS_WB_COMMENT}（已关闭）`;
          statusLeft.append(badge);

          const toggleBtn = makeButton(
            actionOptionsEnabled ? '快捷行动选项：ON' : '快捷行动选项：OFF',
            'toggle-action-options',
            actionOptionsEnabled ? 'xbw-primary' : 'xbw-secondary',
          );
          toggleBtn.setAttribute('aria-pressed', actionOptionsEnabled ? 'true' : 'false');
          toggleBtn.addEventListener('click', async () => {
            toggleBtn.disabled = true;
            await setActionOptionsEnabled(!actionOptionsEnabled);
            renderDrawerBody();
          });
          statusRow.append(statusLeft, toggleBtn);
          body.append(statusRow);

          const feedbackBanner = DOC.createElement('div');
          feedbackBanner.className = 'xbw-opt-drawer-feedback';
          feedbackBanner.dataset.field = 'drawerFeedback';
          feedbackBanner.hidden = true;
          body.append(feedbackBanner);

          if (!actionOptionsEnabled) {
            const notice = DOC.createElement('div');
            notice.className = 'xbw-opt-drawer-disabled';
            const msg = DOC.createElement('div');
            msg.textContent = `当前已关闭「快捷行动选项」，并同步停用了世界书条目 ${ACTION_OPTIONS_WB_COMMENT}，AI 下轮将不再附带选项标签以节省 Token。`;
            const enableBtn = makeButton('⚡ 重新开启快捷行动选项', 'enable-action-options', 'xbw-primary');
            enableBtn.addEventListener('click', async () => {
              enableBtn.disabled = true;
              await setActionOptionsEnabled(true);
              renderDrawerBody();
            });
            notice.append(msg, enableBtn);
            body.append(notice);
            return;
          }

          const rawText = resolveLatestAssistantReplyText(latestCtx);
          const options = parseActionOptionsFromText(rawText);
          if (!options.length) {
            const empty = DOC.createElement('div');
            empty.className = 'xbw-vis-empty';
            empty.textContent = '最新 AI 回复中暂未检测到 <xbw_options> 或编号行动选项；生成新剧情后点击酒馆底部「快捷选项」按钮即可随时呼出。';
            body.append(empty);
            return;
          }

          const list = DOC.createElement('div');
          list.className = 'xbw-opt-drawer-list';
          options.forEach(opt => {
            const card = DOC.createElement('div');
            card.className = 'xbw-opt-card';
            const main = DOC.createElement('div');
            main.className = 'xbw-opt-card-main';
            const num = DOC.createElement('span');
            num.className = 'xbw-opt-num';
            num.textContent = String(opt.index);
            const textEl = DOC.createElement('span');
            textEl.className = 'xbw-opt-text';
            textEl.textContent = opt.text;
            main.append(num, textEl);

            const acts = DOC.createElement('div');
            acts.className = 'xbw-opt-actions';
            const fillBtn = DOC.createElement('button');
            fillBtn.type = 'button';
            fillBtn.className = 'xbw-opt-btn';
            fillBtn.dataset.xbwOptionAction = 'fill';
            fillBtn.textContent = '填入输入框';
            let resetLabelTimer = null;
            fillBtn.addEventListener('click', () => {
              const res = appendToComposerInput(opt.text);
              if (res?.ok) {
                const msg = res.appended
                  ? `已换行追加到输入框（当前共 ${res.lineCount} 条，可继续点选累计）`
                  : `已填入输入框（当前共 ${res.lineCount} 条，可继续点选累计）`;
                HOST.toastr?.success?.(msg);
                feedbackBanner.textContent = msg;
                feedbackBanner.hidden = false;
                fillBtn.classList.add('is-appended');
                fillBtn.textContent = '✓ 已追加';
                if (resetLabelTimer) {
                  try { HOST.clearTimeout?.(resetLabelTimer); } catch {}
                }
                if (typeof HOST.setTimeout === 'function') {
                  resetLabelTimer = HOST.setTimeout(() => {
                    if (fillBtn.isConnected !== false) {
                      fillBtn.classList.remove('is-appended');
                      fillBtn.textContent = '填入输入框';
                    }
                  }, 1100);
                }
              }
            });

            const sendBtn = DOC.createElement('button');
            sendBtn.type = 'button';
            sendBtn.className = 'xbw-opt-btn is-send';
            sendBtn.dataset.xbwOptionAction = 'send';
            sendBtn.textContent = '直接发送';
            sendBtn.addEventListener('click', () => {
              const res = injectOptionToChatInput(opt.text, { autoSend: true });
              if (res?.ok) closeOverlay();
            });

            acts.append(fillBtn, sendBtn);
            card.append(main, acts);
            list.append(card);
          });
          body.append(list);
        };

        renderDrawerBody();
        syncActionOptionsStateFromWorldbook().then(() => {
          if (DOC.getElementById(OVERLAY_ID)?.classList.contains('is-options-drawer')) {
            renderDrawerBody();
          }
        }).catch(() => {});
      },
    );
    overlay?.classList?.add?.('is-options-drawer');
    return overlay;
  }

  // Package D4: Micro-Edit & Inline Help Popovers (MVU Schema v3 Atomic Writeback)
  const HELP_TOPIC_COPY = Object.freeze({
    'micro-edit': {
      title: '原地轻编辑说明',
      text: '点击字段旁的 ✎ 可直接修正当前最新楼层的 MVU 存档数值（地点、时间、货币、好感度、信任度或删除错漏日志）。所有改动均经过 Schema v3 范围校验与原子回写，不会额外消耗 AI 回复或生成新楼层。历史楼层状态栏为只读快照。',
    },
    'trans-prompt': {
      title: '跨章平滑过渡窗（_trans_prompt）',
      text: '执行推进或跨章/跨作跳转后，系统会自动向提示词注入 2–3 轮过渡上下文提示，让 AI 自然承接前文余韵并切入新舞台；倒计时归零后自动熄灭，不占长期 Token。',
    },
    'wb-sticky': {
      title: '⭐ 永久 Pro 与离场粘性队列',
      text: '⭐ 永久 Pro 角色始终保留详细版档案且不占「自动详细上限」名额；未加星的角色短暂离场时，会在粘性队列缓冲若干回合后再降级为缩略版，防止角色瞬间丢失人设细节。',
    },
  });

  function positionPopoverNearAnchor(popover, anchorEl) {
    const vw = Math.max(320, Number(HOST.innerWidth || globalThis.innerWidth || 1280));
    const vh = Math.max(320, Number(HOST.innerHeight || globalThis.innerHeight || 800));
    const rect = typeof anchorEl?.getBoundingClientRect === 'function' ? anchorEl.getBoundingClientRect() : null;
    const rawX = rect ? rect.left : Math.round((vw - 300) / 2);
    const rawY = rect ? rect.bottom + 6 : Math.round(vh * 0.35);
    const x = Math.max(10, Math.min(vw - 330, Math.round(rawX)));
    const y = Math.max(10, Math.min(vh - 190, Math.round(rawY)));
    popover.style.left = `${x}px`;
    popover.style.top = `${y}px`;
  }

  function openHelpPopover(topicKey, anchorEl = null) {
    ensureStyles();
    closeHelpPopover();
    if (!anchorEl?.closest?.('#' + MICRO_EDIT_POPOVER_ID)) closeMicroEditPopover();
    const info = HELP_TOPIC_COPY[topicKey] || HELP_TOPIC_COPY['micro-edit'];
    const pop = DOC.createElement('div');
    pop.id = HELP_POPOVER_ID;
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', info.title);
    applySwipeFirewall(pop, { alwaysStopTouchMove: true });

    const title = DOC.createElement('div');
    title.className = 'xbw-me-title';
    const tSpan = DOC.createElement('span');
    tSpan.textContent = info.title;
    const closeBtn = DOC.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'xbw-micro-edit-btn';
    closeBtn.setAttribute('aria-label', '关闭说明');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', closeHelpPopover);
    title.append(tSpan, closeBtn);

    const body = DOC.createElement('div');
    body.textContent = info.text;
    pop.append(title, body);
    DOC.body.append(pop);
    positionPopoverNearAnchor(pop, anchorEl);

    const onDocDown = ev => {
      if (!pop.contains(ev.target) && ev.target !== anchorEl) closeHelpPopover();
    };
    const onKey = ev => {
      if (ev.key === 'Escape') closeHelpPopover();
    };
    DOC.addEventListener('pointerdown', onDocDown);
    DOC.addEventListener('keydown', onKey);
    activeHelpCleanup = () => {
      DOC.removeEventListener('pointerdown', onDocDown);
      DOC.removeEventListener('keydown', onKey);
    };
    return pop;
  }

  async function microEditWorldField(field, nextValue) {
    const clean = safeText(nextValue).trim();
    if (field === 'location') {
      if (!clean || clean.length > 140) return { ok: false, reason: '地点名称不能为空且需在 140 字以内' };
      const res = await commitMvuChanges(data => {
        if (!data?.stat_data) return false;
        data.stat_data.世界 ??= {};
        data.stat_data.世界.地点 ??= { id: '', 显示名: '' };
        data.stat_data.世界.地点.显示名 = clean;
        if (data.stat_data.身份 && typeof data.stat_data.身份 === 'object') {
          data.stat_data.身份.所在地点 = clean;
        }
        return true;
      }, { source: 'micro-edit-location' });
      if (res?.data?.stat_data) {
        lastStatusState = null;
        statusStateByChat.delete(currentChatKey());
        clearCharacterModelsCache();
        renderStatusBars(res.data.stat_data, { replaceCache: true, forceRender: true });
      }
      return { ok: true, field, value: clean };
    }
    if (field === 'time') {
      if (!clean || clean.length > 64) return { ok: false, reason: '时间文本无效' };
      const normalized = normalizeStoryTime(clean, '');
      if (!normalized) return { ok: false, reason: '请按 YYYY-MM-DD HH:mm 格式输入有效时间（如 0001-01-06 09:45）' };
      const res = await commitMvuChanges(data => {
        if (!data?.stat_data) return false;
        data.stat_data.世界 ??= {};
        data.stat_data.世界.时间点 = normalized;
        return true;
      }, { source: 'micro-edit-time' });
      if (res?.data?.stat_data) {
        lastStatusState = null;
        statusStateByChat.delete(currentChatKey());
        clearCharacterModelsCache();
        renderStatusBars(res.data.stat_data, { replaceCache: true, forceRender: true });
      }
      return { ok: true, field, value: normalized };
    }
    return { ok: false, reason: '不支持的字段' };
  }

  async function microEditPlayerCurrency(currencyId = '信用点', nextAmount = 0) {
    const curId = normalizeCurrencyId(currencyId);
    const num = Number(nextAmount);
    if (!Number.isFinite(num)) return { ok: false, reason: '金额必须为有效数字' };
    const safeTarget = Math.max(0, Math.min(999999999, Math.round(num)));
    let before = 0;
    const res = await commitMvuChanges(data => {
      if (!data?.stat_data) return false;
      const holdings = ensurePlayerHoldingsObj(data.stat_data);
      before = getCharacterCurrency(PLAYER_CHARACTER_ID, curId, data.stat_data);
      if (curId === '信用点') holdings.金钱 = safeTarget;
      else holdings.硬通货[curId] = safeTarget;
      return true;
    }, { source: 'micro-edit-currency' });
    if (res?.data?.stat_data) {
      lastStatusState = null;
      statusStateByChat.delete(currentChatKey());
      clearCharacterModelsCache();
      renderStatusBars(res.data.stat_data, { replaceCache: true, forceRender: true });
    }
    return { ok: true, currencyId: curId, before, after: safeTarget };
  }

  async function microEditCharacterMetric(roleId, metric, nextValue) {
    if (!isSafeObjectKey(roleId)) return { ok: false, reason: '角色键名无效' };
    const num = Number(nextValue);
    if (!Number.isFinite(num)) return { ok: false, reason: '数值无效' };
    if (metric !== 'affection' && metric !== 'trust') return { ok: false, reason: '不支持的指标' };
    let appliedValue = 0;
    let stageName = '';
    const res = await commitMvuChanges(data => {
      if (!data?.stat_data) return false;
      const key = resolveStatRoleKey(data.stat_data, roleId);
      const rec = data.stat_data.角色状态?.[key];
      if (!rec || typeof rec !== 'object') return false;
      if (metric === 'affection') {
        appliedValue = normalizeAffection(num);
        const stage = affectionStageFor(appliedValue);
        stageName = stage.name;
        rec.好感度 = appliedValue;
        rec._关系阶段 = stageName;
        rec.当前态度 = normalizePlayerAttitude(rec.当前态度, stage.attitude);
      } else {
        appliedValue = normalizeTrust(num);
        stageName = trustStageFor(appliedValue).name;
        rec.信任度 = appliedValue;
        rec._信任阶段 = stageName;
      }
      return true;
    }, { source: `micro-edit-${metric}` });
    if (!res?.data?.stat_data) return { ok: false, reason: '未找到角色记录' };
    lastStatusState = null;
    statusStateByChat.delete(currentChatKey());
    clearCharacterModelsCache();
    renderStatusBars(res.data.stat_data, { replaceCache: true, forceRender: true });
    return { ok: true, roleId, metric, value: appliedValue, stage: stageName };
  }

  async function deleteCharacterSexLogEntry(roleId, logId) {
    if (!isSafeObjectKey(roleId) || !isSafeObjectKey(logId)) return { ok: false, reason: '日志标识无效' };
    let deleted = false;
    const res = await commitMvuChanges(data => {
      if (!data?.stat_data) return false;
      const key = resolveStatRoleKey(data.stat_data, roleId);
      const rec = data.stat_data.角色状态?.[key];
      if (!rec || typeof rec !== 'object' || !rec.性爱日志 || typeof rec.性爱日志 !== 'object') return false;
      if (!Object.prototype.hasOwnProperty.call(rec.性爱日志, logId)) return false;
      delete rec.性爱日志[logId];
      deleted = true;
      if (rec.私密档案 && typeof rec.私密档案 === 'object') {
        const sum = Object.values(rec.性爱日志).reduce((acc, item) => acc + normalizedClimaxCount(item?.高潮次数), 0);
        rec.私密档案._总高潮次数 = sum;
      }
      return true;
    }, { source: 'micro-edit-delete-log' });
    if (!deleted) return { ok: false, reason: '未找到该条日志' };
    if (res?.data?.stat_data) {
      lastStatusState = null;
      statusStateByChat.delete(currentChatKey());
      clearCharacterModelsCache();
      renderStatusBars(res.data.stat_data, { replaceCache: true, forceRender: true });
    }
    return { ok: true, roleId, logId };
  }

  function openMicroEditPopover(kind, anchorEl, contextInfo = {}) {
    ensureStyles();
    closeMicroEditPopover();
    closeHelpPopover();
    const liveNow = currentState();
    const state = hasMeaningfulStatusState(liveNow) ? liveNow : (lastKnownStatusState() || liveNow);
    const pop = DOC.createElement('div');
    pop.id = MICRO_EDIT_POPOVER_ID;
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', '原地轻编辑');
    applySwipeFirewall(pop, { alwaysStopTouchMove: true });

    const title = DOC.createElement('div');
    title.className = 'xbw-me-title';
    const titleSpan = DOC.createElement('span');
    const helpBtn = DOC.createElement('button');
    helpBtn.type = 'button';
    helpBtn.className = 'xbw-help-btn';
    helpBtn.textContent = '?';
    helpBtn.setAttribute('aria-label', '查看轻编辑说明');
    helpBtn.addEventListener('click', ev => {
      ev.stopPropagation();
      openHelpPopover('micro-edit', helpBtn);
    });
    title.append(titleSpan, helpBtn);

    const input = DOC.createElement('input');
    input.type = 'text';
    let onSubmit = null;

    if (kind === 'location') {
      titleSpan.textContent = '修正当前地点';
      input.value = resolveWorldLocation(state?.世界, '');
      input.placeholder = '输入当前所在地点';
      onSubmit = () => microEditWorldField('location', input.value);
    } else if (kind === 'time') {
      titleSpan.textContent = '修正当前时间（YYYY-MM-DD HH:mm）';
      input.value = normalizeStoryTime(state?.世界?.时间点, '');
      input.placeholder = '例如 0001-01-02 18:30';
      onSubmit = () => microEditWorldField('time', input.value);
    } else if (kind === 'currency') {
      const currencyId = normalizeCurrencyId(contextInfo.currencyId || '信用点');
      titleSpan.textContent = `调整玩家 ${currencyId}`;
      input.type = 'number';
      input.min = '0';
      input.value = String(getCharacterCurrency(PLAYER_CHARACTER_ID, currencyId, state));
      onSubmit = () => microEditPlayerCurrency(currencyId, input.value);
    } else if (kind === 'affection' || kind === 'trust') {
      const roleId = safeText(contextInfo.roleId).trim();
      const models = buildCharacterModels(state);
      const targetChar = models.find(c => !c.isPlayer && c.id === roleId);
      if (!targetChar) return null;
      titleSpan.textContent = kind === 'affection'
        ? `调整 ${targetChar.name} 好感度 (-100~100)`
        : `调整 ${targetChar.name} 信任度 (0~100)`;
      input.type = 'number';
      input.min = kind === 'affection' ? '-100' : '0';
      input.max = '100';
      input.value = String(kind === 'affection' ? targetChar.affection : targetChar.trust);
      onSubmit = () => microEditCharacterMetric(targetChar.id, kind, input.value);
    } else {
      return null;
    }

    const acts = DOC.createElement('div');
    acts.className = 'xbw-me-actions';
    const cancelBtn = makeButton('取消', 'me-cancel', 'xbw-secondary');
    const saveBtn = makeButton('保存', 'me-save', 'xbw-primary');
    cancelBtn.addEventListener('click', closeMicroEditPopover);
    const submit = async () => {
      saveBtn.disabled = true;
      try {
        const res = await onSubmit();
        if (res?.ok) {
          closeMicroEditPopover();
          HOST.toastr?.success?.('已原子回写 MVU 存档。');
        } else {
          HOST.toastr?.warning?.(res?.reason || '修改未生效');
        }
      } catch (err) {
        HOST.toastr?.error?.(`回写失败：${safeText(err?.message || err)}`);
      } finally {
        saveBtn.disabled = false;
      }
    };
    saveBtn.addEventListener('click', submit);
    input.addEventListener('keydown', ev => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        submit();
      } else if (ev.key === 'Escape') {
        ev.preventDefault();
        closeMicroEditPopover();
      }
    });
    acts.append(cancelBtn, saveBtn);
    pop.append(title, input, acts);
    DOC.body.append(pop);
    positionPopoverNearAnchor(pop, anchorEl);
    input.focus?.();
    input.select?.();

    const onDocDown = ev => {
      const helpEl = DOC.getElementById(HELP_POPOVER_ID);
      if (!pop.contains(ev.target) && !helpEl?.contains(ev.target) && ev.target !== anchorEl) {
        closeMicroEditPopover();
      }
    };
    DOC.addEventListener('pointerdown', onDocDown);
    activeMicroEditCleanup = () => {
      DOC.removeEventListener('pointerdown', onDocDown);
    };
    return pop;
  }

  const FORM_ACTION = '[data-xbw-status-action="switch-form"], [data-xbw-status-action="toggle-form"]';

  function activateStatusForm(root, button) {
    const floor = statusRootFloorIndex(root);
    if (isHistoricalStatusRoot(root) || button.disabled
      || (Number.isInteger(floor) && floor < findLatestMvuFloorIndex(liveContext()?.chat))) {
      notifyHistoricalStatusReadonly();
      return;
    }
    const roleId = button.dataset.roleId || root.dataset.characterId;
    const formId = button.dataset.formId;
    const expectedRoleId = button.dataset.formRoleId;
    if (!roleId || !formId) return;
    button.setAttribute('aria-busy', 'true');
    void switchCharacterForm(roleId, formId, { source: 'statusbar', expectedRoleId, root })
      .then(res => { if (!res.ok) HOST.toastr?.warning?.(res.reason || '形态未切换'); })
      .catch(error => HOST.toastr?.warning?.(error?.message || '形态未切换，请重试'))
      .finally(() => button.removeAttribute('aria-busy'));
  }

  function bindFormSwitch(root) {
    // 在胶囊内层可能拦截冒泡前处理 click。键盘激活也只走这一次。
    root.addEventListener('click', event => {
      const button = event.target.closest?.(FORM_ACTION);
      if (!button || !root.contains(button)) return;
      event.preventDefault();
      event.stopPropagation();
      activateStatusForm(root, button);
    }, true);

    // 酒馆重画整条回复时，旧按钮会在按下与松开之间离开 DOM，浏览器不再发 click。
    root.addEventListener('pointerdown', start => {
      const button = start.target.closest?.(FORM_ACTION);
      if (!button || start.button !== 0 || !start.isPrimary || button.disabled || isHistoricalStatusRoot(root)) return;
      const target = captureMvuTarget(findMvuData()?.option);
      const floor = statusRootFloorIndex(root);
      const cancel = () => {
        DOC.removeEventListener('pointerup', release, true);
        DOC.removeEventListener('pointercancel', cancel, true);
        DOC.removeEventListener('pointerdown', cancel, true);
        HOST.removeEventListener('blur', cancel);
      };
      const release = end => {
        cancel();
        if (button.isConnected || end.pointerId !== start.pointerId || end.button !== 0
          || Math.hypot(end.clientX - start.clientX, end.clientY - start.clientY) > 8) return;
        try { target.assertCurrent(); } catch { return; }
        const hit = DOC.elementFromPoint(end.clientX, end.clientY);
        const next = hit?.closest?.(FORM_ACTION);
        const owner = hit?.closest?.(STATUS_ROOT_SELECTOR);
        if (next) {
          if (next.dataset.roleId !== button.dataset.roleId || next.dataset.formId !== button.dataset.formId
            || !owner || statusRootFloorIndex(owner) !== floor) return;
          activateStatusForm(owner, next);
        } else if (!root.isConnected && Number.isInteger(floor)
          && hit?.closest?.('.mes[mesid]')?.getAttribute('mesid') === String(floor)
          && (!owner || !owner.dataset.characterId || owner.dataset.characterId === root.dataset.characterId)) {
          // 整楼替换后可能尚未生成胶囊。只允许原楼层、原回复分支和原角色。
          activateStatusForm(root, button);
        }
      };
      DOC.addEventListener('pointerup', release, true);
      DOC.addEventListener('pointercancel', cancel, true);
      DOC.addEventListener('pointerdown', cancel, true);
      HOST.addEventListener('blur', cancel);
    }, true);
  }

  function bindStatusInteractions(root) {
    if (STATUS_BOUND_ROOTS.has(root)) return;
    STATUS_BOUND_ROOTS.add(root);
    bindFormSwitch(root);
    applySwipeFirewall(root);
    root.addEventListener('click', event => {
      const isHistorical = isHistoricalStatusRoot(root);
      const viewState = getRootViewState(root, isHistorical);
      const helpTrigger = event.target.closest?.('[data-xbw-help]');
      if (helpTrigger && root.contains(helpTrigger)) {
        event.preventDefault();
        event.stopPropagation();
        openHelpPopover(helpTrigger.dataset.xbwHelp || 'micro-edit', helpTrigger);
        return;
      }
      const microEditTrigger = event.target.closest?.('[data-xbw-micro-edit]');
      if (microEditTrigger && root.contains(microEditTrigger)) {
        event.preventDefault();
        event.stopPropagation();
        if (isHistorical) {
          notifyHistoricalStatusReadonly();
          return;
        }
        const kind = microEditTrigger.dataset.xbwMicroEdit || '';
        if (kind === 'delete-log') {
          const roleId = microEditTrigger.dataset.roleId || root.dataset.characterId || '';
          const logId = microEditTrigger.dataset.logId || '';
          if (roleId && logId) {
            deleteCharacterSexLogEntry(roleId, logId).then(res => {
              if (res?.ok) HOST.toastr?.success?.('已删除该条日志并重算统计。');
            }).catch(() => {});
          }
          return;
        }
        openMicroEditPopover(kind, microEditTrigger, {
          roleId: microEditTrigger.dataset.roleId || root.dataset.characterId || '',
          currencyId: microEditTrigger.dataset.currencyId || '信用点',
        });
        return;
      }
      const optDrawerBtn = event.target.closest?.('[data-xbw-status-action="open-options-drawer"]');
      if (optDrawerBtn && root.contains(optDrawerBtn)) {
        event.preventDefault();
        event.stopPropagation();
        openActionOptionsDrawer();
        return;
      }
      const dockPhoneBtn = event.target.closest?.('[data-xbw-status-action="open-phone"]');
      if (dockPhoneBtn && root.contains(dockPhoneBtn)) {
        event.preventDefault();
        event.stopPropagation();
        openPhonePanelSafely();
        return;
      }
      const bagFilterBtn = event.target.closest?.('[data-xbw-bag-filter]');
      if (bagFilterBtn && root.contains(bagFilterBtn)) {
        event.preventDefault();
        event.stopPropagation();
        const nextCat = bagFilterBtn.dataset.xbwBagFilter || 'all';
        viewState.bagFilter = INVENTORY_CATEGORIES.includes(nextCat) ? nextCat : 'all';
        renderStatusBars(null, { targetRoot: root });
        return;
      }
      const invOwnerBtn = event.target.closest?.('[data-xbw-inv-owner]');
      if (invOwnerBtn && root.contains(invOwnerBtn)) {
        event.preventDefault();
        event.stopPropagation();
        viewState.inventoryOwnerId = invOwnerBtn.dataset.xbwInvOwner || PLAYER_CHARACTER_ID;
        viewState.invTypeFilter = 'all';
        viewState.invSelectedKey = '';
        renderStatusBars(null, { targetRoot: root });
        return;
      }
      const invSubtabBtn = event.target.closest?.('[data-xbw-inv-subtab]');
      if (invSubtabBtn && root.contains(invSubtabBtn)) {
        event.preventDefault();
        event.stopPropagation();
        const nextSub = invSubtabBtn.dataset.xbwInvSubtab || 'bag';
        viewState.invSubtab = ['bag', 'equip', 'assets'].includes(nextSub) ? nextSub : 'bag';
        viewState.invTypeFilter = 'all';
        viewState.invSelectedKey = '';
        renderStatusBars(null, { targetRoot: root });
        return;
      }
      const invTypeBtn = event.target.closest?.('[data-xbw-inv-type]');
      if (invTypeBtn && root.contains(invTypeBtn)) {
        event.preventDefault();
        event.stopPropagation();
        viewState.invTypeFilter = invTypeBtn.dataset.xbwInvType || 'all';
        viewState.invSelectedKey = '';
        renderStatusBars(null, { targetRoot: root });
        return;
      }
      const invSelectBtn = event.target.closest?.('[data-xbw-inv-select]');
      if (invSelectBtn && root.contains(invSelectBtn)) {
        event.preventDefault();
        event.stopPropagation();
        viewState.invSelectedKey = invSelectBtn.dataset.xbwInvSelect || '';
        renderStatusBars(null, { targetRoot: root });
        return;
      }
      const invStarBtn = event.target.closest?.('[data-xbw-inv-star]');
      if (invStarBtn && root.contains(invStarBtn)) {
        event.preventDefault();
        event.stopPropagation();
        if (isHistorical) {
          notifyHistoricalStatusReadonly();
          return;
        }
        const key = invStarBtn.dataset.xbwInvStar || '';
        if (key) {
          if (viewState.starredItems.has(key)) viewState.starredItems.delete(key);
          else viewState.starredItems.add(key);
          renderStatusBars(null, { targetRoot: root, forceRender: true });
        }
        return;
      }
      const invEquipBtn = event.target.closest?.('[data-xbw-inv-equip-toggle]');
      if (invEquipBtn && root.contains(invEquipBtn)) {
        event.preventDefault();
        event.stopPropagation();
        if (isHistorical) {
          notifyHistoricalStatusReadonly();
          return;
        }
        const ownerId = invEquipBtn.dataset.ownerId || viewState.inventoryOwnerId;
        const itemId = invEquipBtn.dataset.itemId || '';
        const srcGrp = invEquipBtn.dataset.sourceGroup || '';
        if (itemId) toggleInventoryItemEquipped(ownerId, itemId, srcGrp)
          .catch(error => HOST.toastr?.warning?.(error.message));
        return;
      }
      const openInvForBtn = event.target.closest?.('[data-xbw-status-action="open-inventory-for"]');
      if (openInvForBtn && root.contains(openInvForBtn)) {
        event.preventDefault();
        event.stopPropagation();
        const targetOwner = openInvForBtn.dataset.roleId || PLAYER_CHARACTER_ID;
        viewState.inventoryOwnerId = targetOwner;
        viewState.invSubtab = 'bag';
        viewState.invTypeFilter = 'all';
        viewState.invSelectedKey = '';
        activateStatusTab(root, 'inventory');
        return;
      }
      const phoneTransferBtn = event.target.closest?.('[data-xbw-status-action="open-phone-transfer"]');
      if (phoneTransferBtn && root.contains(phoneTransferBtn)) {
        event.preventDefault();
        event.stopPropagation();
        const roleId = phoneTransferBtn.dataset.roleId || '';
        const roleName = phoneTransferBtn.dataset.roleName || '';
        if (typeof HOST.__XBW_PHONE__?.openPhoneTransferTo === 'function') {
          HOST.__XBW_PHONE__.openPhoneTransferTo(roleId, roleName);
        } else {
          HOST.toastr?.info?.('请先打开以太通讯终端（小手机），在对话栏点击「+ → 转账」进行转账。');
        }
        return;
      }
      const plotAdvanceTrigger = event.target.closest?.('[data-xbw-status-action="open-plot-advance"]');
      if (plotAdvanceTrigger && root.contains(plotAdvanceTrigger)) {
        event.preventDefault();
        event.stopPropagation();
        if (isHistorical) {
          notifyHistoricalStatusReadonly();
          return;
        }
        openPlotConsole();
        return;
      }
      const nonHumanDesireToggle = event.target.closest?.('[data-xbw-status-action="toggle-nonhuman-desire"]');
      if (nonHumanDesireToggle && root.contains(nonHumanDesireToggle)) {
        event.preventDefault();
        event.stopPropagation();
        if (isHistorical) {
          notifyHistoricalStatusReadonly();
          return;
        }
        toggleNonHumanDesireSetting();
        return;
      }
      const visualsTrigger = event.target.closest?.('[data-xbw-status-action="open-visuals"]');
      if (visualsTrigger && root.contains(visualsTrigger)) {
        event.preventDefault();
        event.stopPropagation();
        const activeTab = root.dataset.activeTab || viewState.activeTab || 'status';
        const targetId = activeTab === 'player'
          ? PLAYER_CHARACTER_ID
          : (root.dataset.characterId || PLAYER_CHARACTER_ID);
        openVisualsConsole({ initialTargetId: targetId });
        return;
      }
      const uiToggle = event.target.closest?.('[data-xbw-status-action="toggle-ui"]');
      if (uiToggle && root.contains(uiToggle)) {
        event.preventDefault();
        event.stopPropagation();
        const nextUiVisible = root.dataset.uiVisible === 'false';
        viewState.uiVisible = nextUiVisible;
        setStatusUiVisible(root, nextUiVisible);
        return;
      }
      const collapseToggle = event.target.closest?.('[data-xbw-status-action="toggle-collapse"]');
      if (collapseToggle && root.contains(collapseToggle)) {
        event.preventDefault();
        event.stopPropagation();
        const nextCollapsed = root.dataset.xbwCollapsed !== 'true';
        viewState.collapsed = nextCollapsed;
        setStatusCollapsed(root, nextCollapsed);
        return;
      }
      const visualSwitch = event.target.closest?.('[data-xbw-status-action="cycle-avatar"], [data-xbw-status-action="cycle-portrait"]');
      if (visualSwitch && root.contains(visualSwitch)) {
        event.preventDefault();
        event.stopPropagation();
        const action = visualSwitch.dataset.xbwStatusAction || '';
        const pane = visualSwitch.closest('[data-xbw-pane]');
        const visualCharacterId = pane?.dataset.xbwPane === 'player'
          ? PLAYER_CHARACTER_ID
          : (root.dataset.characterId || PLAYER_CHARACTER_ID);
        cycleStatusVisual(visualCharacterId, action.replace('cycle-', ''), viewState);
        renderStatusBars(null, { targetRoot: root });
        return;
      }
      const avatarFrameClick = event.target.closest?.('[data-field="avatarFrame"]');
      if (avatarFrameClick && root.contains(avatarFrameClick) && avatarFrameClick.classList.contains('has-image')) {
        event.preventDefault();
        event.stopPropagation();
        const { state } = resolveStatusStateForRoot(root);
        const pane = avatarFrameClick.closest('[data-xbw-pane]');
        const targetId = pane?.dataset.xbwPane === 'player'
          ? PLAYER_CHARACTER_ID
          : (root.dataset.characterId || PLAYER_CHARACTER_ID);
        const character = state ? buildCharacterModels(state).find(item => item.id === targetId) : null;
        const avatars = character?.visual?.avatars?.length
          ? character.visual.avatars
          : [avatarFrameClick.querySelector('[data-field="avatar"]')?.dataset.xbwSource].filter(Boolean);
        if (avatars.length) {
          const idx = visualIndexFor(targetId, 'avatar', avatars.length, viewState.visualIndexMap);
          openImageLightbox({
            title: `${character?.name || '角色'} · 头像`,
            items: avatars,
            index: idx,
          });
        }
        return;
      }
      const stageClick = event.target.closest?.('[data-field="portraitStage"], [data-field="bgStage"]');
      if (stageClick && root.contains(stageClick) && root.dataset.uiVisible === 'false') {
        event.preventDefault();
        event.stopPropagation();
        if (root.classList.contains('has-portrait')) {
          const { state } = resolveStatusStateForRoot(root);
          const activeTab = root.dataset.activeTab || viewState.activeTab || 'status';
          const models = state ? buildCharacterModels(state) : [];
          const playerChar = models.find(item => item.isPlayer) ?? models[0] ?? null;
          const teamChars = models.filter(item => !item.isPlayer);
          const selectedChar = teamChars.find(item => item.id === root.dataset.characterId) ?? teamChars[0] ?? null;
          const activeChar = activeTab === 'player' || !selectedChar ? playerChar : selectedChar;
          const portraits = activeChar?.visual?.portraits?.length
            ? activeChar.visual.portraits
            : [root.querySelector('[data-field="portrait"]')?.dataset.xbwSource].filter(Boolean);
          if (portraits.length) {
            const idx = visualIndexFor(activeChar?.id || PLAYER_CHARACTER_ID, 'portrait', portraits.length, viewState.visualIndexMap);
            openImageLightbox({
              title: `${activeChar?.name || '角色'} · 立绘`,
              items: portraits,
              index: idx,
            });
          }
          return;
        }
        if (root.classList.contains('has-custom-bg')) {
          const bgs = resolveAllBackgroundUrls();
          if (bgs.length) {
            openImageLightbox({ title: '状态栏背景', items: bgs, index: 0 });
          }
        }
        return;
      }
      const roleSubtabBtn = event.target.closest?.('[data-xbw-role-subtab]');
      if (roleSubtabBtn && root.contains(roleSubtabBtn)) {
        event.preventDefault();
        event.stopPropagation();
        activateRoleSubtab(root, roleSubtabBtn.dataset.xbwRoleSubtab || 'status');
        return;
      }
      const tab = event.target.closest?.('[data-xbw-tab]');
      if (tab && root.contains(tab)) {
        event.preventDefault();
        event.stopPropagation();
        activateStatusTab(root, tab.dataset.xbwTab || 'status');
        return;
      }
      const chip = event.target.closest?.('[data-character-id]');
      if (chip && root.contains(chip)) {
        event.preventDefault();
        event.stopPropagation();
        const characterId = chip.dataset.characterId || '';
        viewState.characterId = characterId;
        if (!isHistorical) rememberStatusView({ characterId });
        root.dataset.characterId = characterId;
        if (root.dataset.activeTab === 'inventory' && characterId) {
          viewState.inventoryOwnerId = characterId;
        }
        renderStatusBars(null, { targetRoot: root });
      }
    });
    root.addEventListener('input', event => {
      const searchIn = event.target.closest?.('[data-xbw-inv-search]');
      if (searchIn && root.contains(searchIn)) {
        const isHistorical = isHistoricalStatusRoot(root);
        const viewState = getRootViewState(root, isHistorical);
        viewState.invSearch = safeText(searchIn.value);
        viewState.invSelectedKey = '';
        const { state } = resolveStatusStateForRoot(root);
        if (state) {
          const chars = buildCharacterModels(state);
          renderStatusInventoryPane(root, state, chars, {
            preserveSearchFocus: true,
            viewState,
            isHistorical,
          });
        }
      }
    });
    root.addEventListener('load', event => {
      const image = event.target;
      if (!(image instanceof HOST.HTMLImageElement)) return;
      if (typeof image.decode !== 'function') {
        image.classList?.remove?.('xbw-img-pending');
        if (image.dataset.xbwActiveCand) mediaCache.markWarm(image.dataset.xbwActiveCand);
      }
      if (image.dataset.field === 'portrait' || image.dataset.field === 'bgImage') {
        syncStatusUiHiddenHeight(root);
      }
    }, true);
    root.addEventListener('error', event => {
      const image = event.target;
      if (!(image instanceof HOST.HTMLImageElement)) return;
      const failedUrl = image.currentSrc || image.getAttribute('src') || '';
      if (failedUrl) recordStatusFailedUrl(image, failedUrl);
      if (image.dataset.xbwActiveCand) {
        mediaCache.evict(image.dataset.xbwActiveCand);
        recordStatusFailedUrl(image, image.dataset.xbwActiveCand);
      }
      const retried = setStatusImage(image, image.dataset.xbwSource, image.alt);
      if (retried) return;
      if (image.currentSrc || image.getAttribute('src')) {
        image.dataset.xbwFailedUrl = image.currentSrc || image.getAttribute('src');
      }
      image.hidden = true;
      if (image.dataset.field === 'avatar') {
        image.closest('[data-field="avatarFrame"]')?.classList.remove('has-image');
      }
      if (image.dataset.field === 'workEmblemImg') {
        const failed = new Set(String(image.dataset.xbwFailedUrls || '').split('|').filter(Boolean));
        const hubUrl = safeStatusAssetUrl(XBW_UI_ASSETS.emblems.hub);
        if (hubUrl && !failed.has(hubUrl) && setStatusImage(image, hubUrl, '')) {
          image.dataset.xbwEmblemStage = 'hub';
          return;
        }
        image.closest('[data-field="workEmblem"]')?.classList.remove('has-image', 'custom-has-image');
      }
      if (image.dataset.field === 'bgImage') {
        root.classList.remove('has-custom-bg', 'custom-has-custom-bg');
        const hasBackdrop = root.classList.contains('has-portrait');
        setStatusUiToggleVisibility(root, hasBackdrop);
        if (!hasBackdrop) setStatusUiVisible(root, true);
      }
      if (image.dataset.field === 'portrait') {
        clearPortraitPrevLayer(image.closest('[data-field="portraitStage"]'));
        root.classList.remove('has-portrait', 'custom-has-portrait');
        const hasBackdrop = root.classList.contains('has-custom-bg');
        setStatusUiToggleVisibility(root, hasBackdrop);
        if (!hasBackdrop) setStatusUiVisible(root, true);
      }
    }, true);
  }

  const STATUS_STRUCTURAL_CONTAINER_FIELDS = new Set([
    'portraitStage',
    'bgStage',
    'bgScrim',
    'workEmblem',
    'avatarFrame',
    'playerContent',
    'statusContent',
    'visualSwitches',
    'thoughtSection',
    'combatSection',
    'optionsPillWrap',
  ]);

  const STATUS_DYNAMIC_CONTAINER_FIELDS = new Set([
    'relationRail',
    'formSwitchSlot',
    'equippedChipBadge',
    'equippedChipActionBadge',
    'playerAbilityList',
    'playerHoldings',
    'bodyStats',
    'carriedItems',
    'sexLogs',
    'storyTriggers',
    'worldlineChanges',
    'relationshipList',
    'presentThoughts',
    'knownInformation',
    'abilityList',
    'actionItems',
    'inventoryMasterDetailBody',
  ]);

  function clearStatusFieldCollection(scope, { leafDefaults = {}, skipFields = null } = {}) {
    if (!scope) return;
    $$(scope, '[data-field]').forEach(field => {
      const name = field.dataset.field || '';
      if (skipFields?.has(name)) return;
      if (field.tagName === 'IMG') {
        field.hidden = true;
        field.removeAttribute('src');
        field.removeAttribute('data-xbw-source');
        field.alt = '';
        return;
      }
      if (STATUS_DYNAMIC_CONTAINER_FIELDS.has(name)) {
        field.replaceChildren();
        if (name === 'equippedChipBadge' || name === 'equippedChipActionBadge') field.hidden = true;
        delete field.dataset.xbwRailItemsSig;
        delete field.dataset.xbwListSig;
        return;
      }
      const hasNestedStructure = STATUS_STRUCTURAL_CONTAINER_FIELDS.has(name)
        || (field.children && field.children.length > 0)
        || Boolean(field.querySelector?.('[data-field], img, button, section, h4, blockquote'));
      if (hasNestedStructure) {
        if (name === 'avatarFrame' || name === 'workEmblem') {
          field.classList.remove('has-image', 'custom-has-image');
          field.removeAttribute('title');
        } else if (name === 'thoughtSection' || name === 'combatSection') {
          field.hidden = true;
        }
        return;
      }
      field.textContent = Object.prototype.hasOwnProperty.call(leafDefaults, name)
        ? leafDefaults[name]
        : '';
      if (name === 'characterGender') field.hidden = true;
    });
    $$(scope, '[data-xbw-status-action="cycle-avatar"], [data-xbw-status-action="cycle-portrait"]').forEach(btn => {
      btn.hidden = true;
    });
    $$(scope, '.xbw-status-td-strip, .custom-xbw-status-td-strip').forEach(strip => {
      strip.hidden = true;
    });
  }

  function hasCorruptedStatusStructure(root) {
    if (!root) return true;
    return (
      root.dataset.xbwLayout !== 'v3'
      || !root.querySelector('[data-xbw-pane="player"]')
      || !root.querySelector('[data-xbw-pane="status"]')
      || !root.querySelector('[data-field="playerContent"]')
      || !root.querySelector('[data-field="statusContent"]')
      || !root.querySelector('[data-field="portraitStage"] [data-field="portrait"]')
      || !root.querySelector('[data-xbw-pane="player"] [data-field="avatarFrame"] [data-field="avatar"]')
      || !root.querySelector('[data-xbw-pane="status"] [data-field="avatarFrame"] [data-field="avatar"]')
      || !root.querySelector('[data-xbw-pane="player"] [data-field="name"]')
      || !root.querySelector('[data-xbw-pane="status"] [data-field="name"]')
      || !root.querySelector('[data-field="thoughtSection"] [data-field="innerThought"]')
      || !root.querySelector('[data-field="combatSection"] [data-field="combatPower"]')
      || !root.querySelector('[data-field="relationRail"]')
      || !root.querySelector('[data-field="presentThoughts"]')
      || Boolean(root.querySelector('[data-xbw-console-action="plot"], [data-xbw-console-action="worldbook"]'))
      || !root.querySelector('[data-xbw-status-action="toggle-ui"]')
      || !root.querySelector('.xbw-status-ui-restore, .custom-xbw-status-ui-restore')
      || !root.querySelector('[data-xbw-pane="player"] [data-field="visualSwitches"] [data-xbw-status-action="cycle-avatar"]')
      || !root.querySelector('[data-xbw-pane="status"] [data-field="visualSwitches"] [data-xbw-status-action="cycle-avatar"]')
      || !root.querySelector('[data-xbw-pane="status"] [data-field="visualSwitches"] [data-xbw-status-action="cycle-portrait"]')
      || !root.querySelector('[data-xbw-pane="status"] [data-xbw-role-subtabs]')
      || !root.querySelector('[data-xbw-pane="status"] [data-xbw-role-view="status"]')
      || !root.querySelector('[data-xbw-pane="status"] [data-xbw-role-view="bonds"]')
      || !root.querySelector('[data-xbw-pane="status"] [data-xbw-role-view="actions"]')
      || Boolean(root.querySelector('[data-xbw-tab="bonds"], [data-xbw-tab="actions"], [data-xbw-pane="bonds"], [data-xbw-pane="actions"]'))
      || !root.querySelector('[data-xbw-status-action="toggle-collapse"]')
      || !root.querySelector('.xbw-status-scroll, .custom-xbw-status-scroll')
    );
  }

  function ensureStatusLayout(root, viewState = null) {
    const parent = root.parentElement;
    if (parent && !parent.classList.contains('xbw-status-shell')) {
      const shell = DOC.createElement('div');
      shell.className = 'xbw-status-shell';
      parent.insertBefore(shell, root);
      shell.append(root);
    }
    const desiredUiVisible = viewState ? viewState.uiVisible : statusUiVisible;
    const desiredCollapsed = viewState ? viewState.collapsed : statusBarCollapsed;
    const alreadyHydrated = root.dataset.xbwHydrated === 'v3'
      && root.dataset.xbwLayout === 'v3'
      && STATUS_BOUND_ROOTS.has(root);
    const needsRebuild = hasCorruptedStatusStructure(root);
    const isSyntheticMinimalV3Stub = needsRebuild
      && typeof root.innerHTML !== 'string'
      && root.dataset.xbwLayout === 'v3'
      && Boolean(root.querySelector('[data-xbw-pane="player"]'))
      && Boolean(root.querySelector('[data-xbw-pane="status"]'))
      && Boolean(root.querySelector('.xbw-status-footer, .custom-xbw-status-footer'));
    if (!alreadyHydrated || needsRebuild) {
      if (needsRebuild && !isSyntheticMinimalV3Stub) {
        root.replaceChildren(buildStatusBarFragment());
        root.dataset.xbwLayout = 'v3';
        delete root.dataset.xbwRenderSig;
      }
      ensureCustomVisualStatusNodes(root);
      mirrorStatusClassVariants(root);
      applySwipeFirewall(root);
      applyPortraitHeightToRoots(root);
      installPhoneUnreadListener();
      syncPhoneUnreadBadges(root);
      bindStatusInteractions(root);
      root.dataset.xbwHydrated = 'v3';
      setStatusUiVisible(root, desiredUiVisible);
      setStatusCollapsed(root, desiredCollapsed);
      return;
    }
    const wantUi = desiredUiVisible ? 'true' : 'false';
    const wantCollapsed = desiredCollapsed ? 'true' : 'false';
    if (
      !root.querySelector('[data-field="bgStage"] [data-field="bgImage"]')
      || !root.querySelector('[data-field="workEmblem"] [data-field="workEmblemImg"]')
      || !root.querySelector('[data-xbw-pane="inventory"]')
      || !root.querySelector('[data-xbw-tab="inventory"]')
      || !root.querySelector('.char-portrait-layer-prev')
      || !root.querySelector('[data-xbw-status-action="open-phone"]')
      || !root.querySelector('[data-field="optionsPillWrap"]')
      || Boolean(root.querySelector('[data-field="actionOptionsCard"], .xbw-status-quick-actions [data-xbw-status-action="open-plot"], .xbw-status-quick-actions [data-xbw-status-action="open-worldbook"], .xbw-status-quick-actions [data-xbw-status-action="toggle-float"]'))
    ) {
      ensureCustomVisualStatusNodes(root);
      mirrorStatusClassVariants(root);
      delete root.dataset.xbwRenderSig;
    }
    applySwipeFirewall(root);
    applyPortraitHeightToRoots(root);
    installPhoneUnreadListener();
    syncPhoneUnreadBadges(root);
    if (root.dataset.uiVisible !== wantUi) setStatusUiVisible(root, desiredUiVisible);
    if (root.dataset.xbwCollapsed !== wantCollapsed) setStatusCollapsed(root, desiredCollapsed);
  }

  function createStatusBar() {
    const shell = DOC.createElement('div');
    shell.className = 'xbw-status-shell';
    const root = DOC.createElement('div');
    root.className = 'xbw-status-root';
    root.dataset.xbwLayout = 'v3';
    const view = currentStatusView();
    root.dataset.activeTab = view.activeTab;
    root.dataset.characterId = view.characterId;
    root.replaceChildren(buildStatusBarFragment());
    ensureCustomVisualStatusNodes(root);
    mirrorStatusClassVariants(root);
    bindStatusInteractions(root);
    setStatusUiVisible(root, statusUiVisible);
    shell.append(root);
    setStatusCollapsed(root, statusBarCollapsed);
    syncStatusPortraitOffset(root);
    return shell;
  }

  function playerRoleIdentityKeys(state) {
    const identity = state?.身份 ?? {};
    return new Set([
      PLAYER_CHARACTER_ID,
      '我',
      '玩家',
      '主角',
      '主角队',
      identity.姓名,
    ].map(normalizeCharacterProfileKey).filter(Boolean));
  }

  function resolvePlayerRoleRecord(roles, state) {
    const identityKeys = playerRoleIdentityKeys(state);
    return Object.entries(roles ?? {}).find(([id, record]) => (
      id !== PLAYER_CHARACTER_ID
      && record
      && typeof record === 'object'
      && isPlayerMirrorRoleRecord(id, record, identityKeys)
    ))?.[1] ?? {};
  }

  function isPlayerMirrorRoleRecord(id, record, identityKeys) {
    const candidates = [
      id,
      record?.显示名,
      record?.名称,
      ...(Array.isArray(record?.别名) ? record.别名 : []),
    ].map(normalizeCharacterProfileKey).filter(Boolean);
    if (!candidates.some(candidate => identityKeys.has(candidate))) return false;
    const marker = [
      record?.身份标签,
      record?.阵营,
      ...trueKeys(record?.当前关系标签),
      ...trueKeys(record?.即时状态),
    ].join(' ');
    if (/玩家|主角|主角队/.test(marker)) return true;
    return !characterProfileFor(id, record?.显示名, record?.名称);
  }

  function playerMirrorRoleIds(roles, state) {
    if (!roles || typeof roles !== 'object') return [];
    const identityKeys = playerRoleIdentityKeys(state);
    return Object.entries(roles)
      .filter(([id, record]) => (
        id !== PLAYER_CHARACTER_ID
        && record
        && typeof record === 'object'
        && isPlayerMirrorRoleRecord(id, record, identityKeys)
      ))
      .map(([id]) => id);
  }

  function sanitizePlayerMirrorRoleRecords(state) {
    const next = cloneStatusState(state);
    if (!next || typeof next !== 'object') return next;
    const roles = next.角色状态;
    playerMirrorRoleIds(roles, next).forEach(id => {
      delete roles[id];
    });
    return next;
  }

  function compactSubtitleTag(value, maxLen = 28) {
    let text = statusText(value, '').replace(/\s+/g, ' ').trim();
    if (!text) return '';
    if (text.length > maxLen) {
      const sentenceEnd = text.search(/[。！？!?;；]/);
      if (sentenceEnd > 0 && sentenceEnd <= maxLen) {
        text = text.slice(0, sentenceEnd).trim();
      } else {
        const clauseEnd = text.search(/[，,]/);
        if (clauseEnd >= 4 && clauseEnd <= maxLen) {
          text = text.slice(0, clauseEnd).trim();
        } else {
          text = `${text.slice(0, Math.max(8, maxLen - 1)).trim()}…`;
        }
      }
    }
    return text;
  }

  function buildConciseCharacterSubtitle({
    title = '',
    raceIdentity = '',
    faction = '',
    location = '',
    worldLocation = '',
    presence = true,
    roleTags = [],
  } = {}) {
    const cleanTitle = compactSubtitleTag(title, 28);
    const cleanRace = compactSubtitleTag(raceIdentity, 28);
    const cleanFaction = compactSubtitleTag(faction, 24);
    const cleanLocation = statusText(location, '');
    const cleanWorldLocation = statusText(worldLocation, '');
    const primaryRole = cleanTitle
      && roleTags.includes(cleanTitle)
      && cleanRace
      && cleanRace !== cleanTitle
      ? cleanRace
      : (cleanTitle || cleanRace);
    const parts = [];
    const pushUnique = part => {
      const normalized = safeText(part).trim();
      if (!normalized) return;
      if (parts.some(existing => existing === normalized || existing.includes(normalized))) return;
      parts.push(normalized);
    };
    pushUnique(primaryRole);
    pushUnique(cleanFaction);
    const sameAsCurrentScene = Boolean(
      presence
      && (!cleanLocation || cleanLocation === '未记录' || (cleanWorldLocation && cleanLocation === cleanWorldLocation)),
    );
    if (!sameAsCurrentScene && cleanLocation && cleanLocation !== '未记录') {
      pushUnique(cleanLocation);
    }
    if (!parts.length && cleanTitle) pushUnique(cleanTitle);
    return parts.join(' · ');
  }

  function buildCharacterModels(state) {
    const identity = state.身份 ?? {};
    const world = state.世界 ?? {};
    const plot = state.剧情状态 ?? {};
    const ability = state.能力 ?? {};
    const roles = state.角色状态 ?? {};
    const currentWorldLocation = resolveWorldLocation(world, '');
    const playerIdentityKeys = playerRoleIdentityKeys(state);
    const playerName = statusText(identity.姓名, '尚未创建身份');
    const currencyUnit = getCurrencyUnit(state);
    const playerInventory = buildPlayerInventoryBuckets(state.持有);
    const playerItems = playerInventory.all;
    const playerWallet = getCharacterWallet(PLAYER_CHARACTER_ID, state);
    const playerMoney = playerWallet.信用点;
    const playerLedger = Array.isArray(state.持有?._收支账本) ? state.持有._收支账本.slice(-10) : [];
    const playerLocation = isChapterDefaultLocation(identity.所在地点)
      ? resolveWorldLocation(world, '未记录')
      : normalizeLocationPath(identity.所在地点, currentWorldLocation, '未记录');
    const playerRoles = trueKeys(identity.当前关系标签).slice(0, 3);
    const playerTitle = statusText(identity.身份来历, '玩家');
    const playerFaction = statusText(identity.阵营, '');
    const playerModel = {
      id: PLAYER_CHARACTER_ID,
      aliases: [PLAYER_CHARACTER_ID],
      isPlayer: true,
      visual: characterVisualFor(PLAYER_CHARACTER_ID, playerName),
      name: playerName,
      roles: playerRoles,
      gender: statusText(identity.性别与代词, ''),
      title: playerTitle,
      faction: playerFaction,
      isOriginalProtagonist: state.世界线?.是否是原著主角 === true,
      subtitle: buildConciseCharacterSubtitle({
        title: identity.身份来历,
        raceIdentity: identity.种族或出身,
        faction: playerFaction,
        location: playerLocation,
        worldLocation: currentWorldLocation,
        presence: true,
        roleTags: playerRoles,
      }),
      innerThought: '',
      outfit: {
        外貌: identity.外观与衣着?.外貌 || '',
        上装: identity.外观与衣着?.上装 || '',
        下装: identity.外观与衣着?.下装 || '',
        饰品: identity.外观与衣着?.饰品 || '',
        其他: identity.外观与衣着?.其他 || '',
      },
      carriedItems: playerItems,
      inventory: playerInventory,
      assets: playerInventory.assets,
      wallet: playerWallet,
      money: playerMoney,
      currencyUnit,
      ledger: playerLedger,
      knownInformation: identity.已知信息 && typeof identity.已知信息 === 'object' ? identity.已知信息 : {},
      relationshipTags: trueKeys(identity.当前关系标签),
      alive: statusText(identity.生死状态, '存活'),
      location: playerLocation,
      goal: statusText(identity.当前目标 || plot.长期目标, '未设置'),
      ability,
      holdings: state.持有 ?? {},
    };

    const npcGroups = new Map();
    Object.entries(roles)
      .filter(([id, record]) => (
        id !== PLAYER_CHARACTER_ID
        && !isPlayerMirrorRoleRecord(id, record, playerIdentityKeys)
      ))
      .forEach(([id, record], order) => {
        const source = record && typeof record === 'object' ? record : {};
        const profile = characterProfileFor(id, source.显示名, source.名称);
        const displayName = characterDisplayNameFor(id, source, profile);
        const identityKey = profile
          ? `profile:${normalizeCharacterProfileKey(profile.id || profile.name || id)}`
          : `record:${normalizeCharacterProfileKey(id)}`;
        const group = npcGroups.get(identityKey) ?? { profile, entries: [] };
        if (!group.profile && profile) group.profile = profile;
        group.entries.push({ id, source, order });
        npcGroups.set(identityKey, group);
      });

    const npcModels = [...npcGroups.values()]
      .map(group => {
        const profile = group.profile;
        const canonicalId = normalizeCharacterProfileKey(profile?.id);
        const entries = [...group.entries].sort((left, right) => {
          const recordPriority = id => {
            const normalized = normalizeCharacterProfileKey(id);
            if (canonicalId && normalized === canonicalId) return 0;
            if (/^xb2-char-[a-z0-9-]+$/.test(normalized)) return 1;
            return 2;
          };
          const leftCanonical = recordPriority(left.id);
          const rightCanonical = recordPriority(right.id);
          return leftCanonical - rightCanonical
            || Number(normalizePresenceValue(right.source.当前在场) === true)
              - Number(normalizePresenceValue(left.source.当前在场) === true)
            || Number(Boolean(right.source.详细版优先)) - Number(Boolean(left.source.详细版优先))
            || left.order - right.order;
        });
        const preferred = entries[0];
        const source = entries
          .slice(1)
          .reduce((merged, entry) => mergeCharacterRecordFallback(merged, entry.source), { ...preferred.source });
        const id = preferred.id;
        const formGroup = recordFormGroup(id, state, source);
        const activeForm = formGroup ? resolveActiveFormForRecord(formGroup, source, id) : null;
        const formMatchedInRecord = Boolean(formGroup && activeForm && (findFormInGroup(formGroup, source.当前形态) || formGroup.isGuest));
        if (activeForm?.formId === 'aemeath_mecha') applyFormFieldsToRoleRecord(formGroup, source, activeForm);
        const details = formMatchedInRecord && (
          characterProfileFor(formGroup.roleId)?.formProfiles?.[activeForm.formId]
          || (formGroup.isGuest ? getGuestFallbackProfile(activeForm.wbPairId) : characterProfileFor(activeForm.wbPairId))
        );
        const effectiveProfile = formGroup && activeForm && formMatchedInRecord
          ? {
            ...(profile || {}),
            ...(details && {
              identity: details.identity,
              raceIdentity: details.raceIdentity,
              goal: details.goal,
              ability: details.ability,
              knownInformation: details.knownInformation,
            }),
            name: activeForm.displayName,
            title: activeForm.title || profile?.title,
            roles: activeForm.roles || profile?.roles,
            combatPower: activeForm.combatPower || profile?.combatPower,
            gender: activeForm.gender || profile?.gender,
            body: {
              ...(profile?.body || {}),
              ...(activeForm.height ? { 身高: activeForm.height } : {}),
              ...(activeForm.weight ? { 体重: activeForm.weight } : {}),
              ...(activeForm.bodyMetrics ? { 躯体特征: activeForm.bodyMetrics } : {}),
              ...(activeForm.coreCrystal ? { 核心水晶: activeForm.coreCrystal } : {}),
            },
            outfit: {
              ...(profile?.outfit || {}),
              ...(activeForm.appearance ? { 外貌: activeForm.appearance } : {}),
              ...(activeForm.outfitTop ? { 上装: activeForm.outfitTop } : {}),
              ...(activeForm.outfitBottom ? { 下装: activeForm.outfitBottom } : {}),
              ...(activeForm.outfitAccessory ? { 饰品: activeForm.outfitAccessory } : {}),
              ...(activeForm.outfitOther ? { 其他: activeForm.outfitOther } : {}),
            },
          }
          : profile;
        const displayName = formMatchedInRecord && activeForm
          ? activeForm.displayName
          : characterDisplayNameFor(id, source, effectiveProfile);
        const aliases = [...new Set([
          id,
          profile?.id,
          profile?.name,
          ...(formGroup ? formGroup.aliases : []),
          ...entries.map(entry => entry.id),
        ].map(value => statusText(value, '').trim()).filter(Boolean))];
        const affection = normalizeAffection(source.好感度);
        const relationshipStage = affectionStageFor(affection);
        const trust = normalizeTrust(source.信任度);
        const trustStage = trustStageFor(trust);
        const allowNonHumanDesire = isNonHumanDesireEnabled(state);
        const isNonHumanDesireTarget = !isProtectedPlayer(state) && isNonHumanDesireCharacter(id, source, effectiveProfile);
        const desireLocked = isDesireLockedForCharacter(id, source, effectiveProfile, allowNonHumanDesire, state);
        const desire = desireLocked ? 0 : normalizeDesire(source.情欲度);
        const desireStage = desireLocked ? '不适用' : desireStageFor(desire).name;
        const currentAttitude = normalizePlayerAttitude(source.当前态度, relationshipStage.attitude);
        const rawBody = completeBodyProfile(source.身体资料, effectiveProfile?.body, false);
        const mergedOutfit = mergeDetailedStatusValues(source.外观与衣着, effectiveProfile?.outfit, {
          preserveOutfitSupplements: true,
        });
        const migratedDisplay = migrateCoreCrystalProfile(rawBody, mergedOutfit);
        const body = { ...migratedDisplay.body };
        const profileCore = safeText(effectiveProfile?.body?.核心水晶).trim();
        const displayCore = safeText(body.核心水晶).trim();
        if (
          profileCore
          && profileCore.length <= 36
          && (!hasUsefulStatusValue(displayCore) || (displayCore.length > 40 && displayCore !== profileCore))
        ) {
          body.核心水晶 = profileCore;
        }
        const migratedOutfit = { ...migratedDisplay.outfit };
        if (!hasUsefulStatusValue(migratedOutfit.外貌) && hasUsefulStatusValue(effectiveProfile?.outfit?.外貌)) {
          migratedOutfit.外貌 = effectiveProfile.outfit.外貌;
        }
        const outfit = formMatchedInRecord
          ? { ...migratedOutfit, ...source.外观与衣着 }
          : migrateLegacyDefaultHairstyle(effectiveProfile, migratedOutfit).outfit;
        if (formMatchedInRecord) Object.assign(body, source.身体资料);
        const statusTags = trueKeys(source.即时状态);
        const profileTags = Array.isArray(effectiveProfile?.roles) ? effectiveProfile.roles : [];
        const roleTags = [...profileTags, ...statusTags].filter((value, index, list) => value && list.indexOf(value) === index);
        const title = statusText(source.身份标签 || effectiveProfile?.title, '');
        const faction = statusText(source.阵营, '');
        const rawLocation = statusText(source.所在地点, '');
        const location = isChapterDefaultLocation(rawLocation)
          ? resolveWorldLocation(world, '未记录')
          : normalizeLocationPath(rawLocation, resolveWorldLocation(world, ''), '未记录');
        const rawInnerThought = String(source.心里话 ?? '').trim();
        const innerThought = validInnerThought(rawInnerThought);
        const baseCombatPower = hasUsefulStatusValue(source.战力基准)
          ? resolveBaseCombatPower(source.战力基准, effectiveProfile?.combatPower)
          : normalizeCombatTier(effectiveProfile?.combatPower || source._战斗力, 'T6 无战力级·巅峰');
        const baseCombatTier = normalizeCombatTier(baseCombatPower, 'T6 无战力级·巅峰');
        const combatDamage = Math.max(0, Math.min(31, Math.trunc(Number(source.战力折损) || 0)));
        const affinityLinkable = runtimeAffinityLinkable(source, effectiveProfile);
        const affinity = normalizeAffinityStatus(
          source.御刃者契合度 || effectiveProfile?.affinity,
          baseCombatTier,
          { affinityLinkable },
        );
        const combatPower = resolveCurrentCombatPower(
          baseCombatPower,
          affinity,
          combatDamage,
          source._战斗力,
          baseCombatTier,
        );
        const presence = inferPresenceFromRecords([source], {
          currentLocation: resolveWorldLocation(world, '未记录'),
        });
        const gender = hasUsefulGenderValue(source.性别)
          ? safeText(source.性别).trim()
          : (hasUsefulGenderValue(effectiveProfile?.gender) ? safeText(effectiveProfile.gender).trim() : '未记录');
        const effectiveSource = shouldHydrateStarterLoadout(source, profile)
          ? (() => {
            const copy = { ...source };
            applyStarterLoadoutToRecord(copy, profile, world);
            return copy;
          })()
          : source;
        const npcInventory = buildNpcInventoryBuckets(effectiveSource);
        const npcWallet = {
          信用点: normalizeMoneyAmount(effectiveSource.金钱, 0),
          诺彭金币: normalizeMoneyAmount(effectiveSource.硬通货?.诺彭金币, 0),
          以太结晶: normalizeMoneyAmount(effectiveSource.硬通货?.以太结晶, 0),
          起源碎片: normalizeMoneyAmount(effectiveSource.硬通货?.起源碎片, 0),
        };
        const npcMoney = npcWallet.信用点;
        const equippedChip = statusText(source.已装配晶片, '');
        const multiForm = formGroup && formGroup.forms.length >= 2
          ? {
            roleId: formGroup.roleId,
            storageKey: id,
            activeFormId: activeForm?.formId || formGroup.defaultFormId,
            activeFormName: activeForm?.displayName || displayName,
            forms: formGroup.forms.map(f => ({
              formId: f.formId,
              displayName: f.displayName,
              label: f.label,
              title: f.title,
              accentColor: f.accentColor,
            })),
          }
          : null;
        return {
          id,
          aliases,
          isPlayer: false,
          visual: characterVisualFor(id, displayName, formMatchedInRecord && activeForm ? activeForm.formId : ''),
          name: eraDisplayName(id, statusText(displayName, '未命名角色'), state),
          roles: roleTags.slice(0, 3),
          gender,
          title,
          faction,
          affection,
          relationshipStage: relationshipStage.name,
          trust,
          trustStage: trustStage.name,
          desire,
          desireStage,
          desireLocked,
          isNonHumanDesireTarget,
          currentAttitude,
          subtitle: buildConciseCharacterSubtitle({
            title: source.身份标签 || effectiveProfile?.raceIdentity || effectiveProfile?.title,
            raceIdentity: effectiveProfile?.raceIdentity,
            faction,
            location,
            worldLocation: currentWorldLocation,
            presence,
            roleTags: roleTags.slice(0, 3),
          }),
          combatPower,
          affinity,
          innerThought,
          presence,
          intimacy: !desireLocked && source.即时状态?.['性爱进行中'] === true,
          equippedChip,
          multiForm,
          body,
          outfit,
          carriedItems: npcInventory.all,
          inventory: npcInventory,
          assets: npcInventory.assets,
          wallet: npcWallet,
          money: npcMoney,
          currencyUnit,
          privateProfile: desireLocked ? {} : completePrivateProfile(source.私密档案, profile?.privateProfile),
          sexLogs: desireLocked ? [] : readSexLogs(source),
          knownInformation: mergeStatusValues(source.已知信息, effectiveProfile?.knownInformation),
          relationshipTags: trueKeys(source.当前关系标签),
          alive: statusText(source.生死状态, '未知'),
          location: statusText(location, '未记录'),
          goal: statusText(source.当前目标 || effectiveProfile?.goal, '未设置'),
          ability: effectiveProfile?.ability ?? {},
          holdings: {},
        };
      })
      .sort((left, right) => (
        Number(right.presence) - Number(left.presence)
        || right.affection - left.affection
        || left.name.localeCompare(right.name, 'zh-Hans-CN')
      ));

    return [playerModel, ...npcModels];
  }

  function statusMonogram(name) {
    const text = statusText(name, '?').trim();
    return Array.from(text.replace(/\s+/g, '')).slice(0, 2).join('') || '?';
  }

  function renderStatusRail(root, characters, selectedId) {
    const relationRail = root.querySelector('[data-field="relationRail"]');
    if (!relationRail) return;
    const render = (rail, items, emptyText) => {
      const listSig = items.length
        ? items.map(c => `${c.id}\u001f${c.name}\u001f${c.affection}\u001f${c.presence ? 1 : 0}`).join('\u001e')
        : `\u0000${emptyText}`;
      if (rail.dataset.xbwRailItemsSig === listSig) {
        if (rail.dataset.xbwRailSelected !== selectedId) {
          rail.dataset.xbwRailSelected = selectedId;
          rail.querySelectorAll('[data-character-id]').forEach(btn => {
            const active = btn.dataset.characterId === selectedId;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
          });
        }
        return;
      }
      rail.dataset.xbwRailItemsSig = listSig;
      rail.dataset.xbwRailSelected = selectedId;
      rail.replaceChildren();
      if (!items.length) {
        const empty = DOC.createElement('span');
        empty.className = 'xbw-status-empty custom-xbw-status-empty';
        empty.textContent = emptyText;
        rail.append(empty);
        return;
      }
      const fragment = DOC.createDocumentFragment();
      items.forEach(character => {
        const button = DOC.createElement('button');
        button.type = 'button';
        button.className = 'xbw-status-chip custom-xbw-status-chip';
        button.dataset.characterId = character.id;
        button.title = character.presence ? '当前在场' : '当前不在场';
        if (character.id === selectedId) button.classList.add('is-active');
        if (character.presence) button.classList.add('is-present');
        button.setAttribute('aria-pressed', character.id === selectedId ? 'true' : 'false');
        button.setAttribute('aria-label', character.isPlayer
          ? `查看玩家角色 ${character.name}`
          : `查看 ${character.name}，好感度 ${character.affection}，${character.presence ? '当前在场' : '当前不在场'}`);
        const name = DOC.createElement('span');
        name.textContent = character.isPlayer ? `我 · ${character.name}` : character.name;
        button.append(name);
        if (!character.isPlayer) {
          const affection = DOC.createElement('span');
          affection.className = 'xbw-status-chip-affection custom-xbw-status-chip-affection';
          affection.textContent = `❤${character.affection}`;
          button.append(affection);
        }
        fragment.append(button);
      });
      rail.append(fragment);
    };
    render(relationRail, characters.filter(character => !character.isPlayer), '尚无其他角色档案');
  }

  function renderStatusList(root, field, rows, emptyText) {
    const container = root.querySelector(`[data-field="${field}"]`);
    if (!container) return;
    const signature = rows.length
      ? rows.map(row => `${row.name || ''}\u001f${row.detail || ''}\u001f${row.meta || ''}`).join('\u001e')
      : `\u0000${emptyText}`;
    if (container.dataset.xbwListSig === signature) return;
    container.dataset.xbwListSig = signature;
    container.replaceChildren();
    if (!rows.length) {
      const empty = DOC.createElement('div');
      empty.className = 'xbw-status-empty custom-xbw-status-empty';
      empty.textContent = emptyText;
      container.append(empty);
      return;
    }
    const fragment = DOC.createDocumentFragment();
    rows.forEach(row => {
      const item = DOC.createElement('div');
      item.className = 'xbw-status-list-row custom-xbw-status-list-row';
      const content = DOC.createElement('div');
      content.className = 'xbw-status-list-main custom-xbw-status-list-main';
      const name = DOC.createElement('strong');
      name.textContent = row.name;
      content.append(name);
      if (row.detail) {
        const detail = DOC.createElement('div');
        detail.className = 'xbw-status-empty custom-xbw-status-empty';
        detail.textContent = row.detail;
        content.append(detail);
      }
      item.append(content);
      const metaText = safeText(row.meta).trim();
      if (metaText) {
        const meta = DOC.createElement('small');
        meta.textContent = metaText;
        item.append(meta);
      }
      fragment.append(item);
    });
    container.append(fragment);
  }

  function normalizedClimaxCount(value) {
    const count = Number(value);
    return Number.isFinite(count) ? Math.max(0, Math.trunc(count)) : 0;
  }

  function renderStatusLogs(root, logs, storedClimaxTotal = 0, options = null) {
    const summary = root.querySelector('[data-field="sexLogSummary"]');
    const container = root.querySelector('[data-field="sexLogs"]');
    if (!container && !summary) return;
    const characterId = safeText(options?.characterId || '').trim();
    const isHistorical = options?.isHistorical === true;
    container?.replaceChildren();
    const entries = Object.entries(logs ?? {})
      .map(([id, entry]) => ({ id, ...(entry ?? {}) }))
      .sort((left, right) => String(right.时间 || '').localeCompare(String(left.时间 || '')));
    const logClimaxes = entries.reduce((total, entry) => total + normalizedClimaxCount(entry.高潮次数), 0);
    const totalClimaxes = Math.max(logClimaxes, normalizedClimaxCount(storedClimaxTotal));
    if (summary) summary.textContent = `共 ${entries.length} 场 · 累计高潮 ${totalClimaxes} 次`;
    if (!container) return;
    if (!entries.length) {
      const empty = DOC.createElement('div');
      empty.className = 'xbw-status-empty';
      empty.textContent = '暂无性爱日志';
      container.append(empty);
      return;
    }
    entries.forEach(entry => {
      const item = DOC.createElement('div');
      item.className = 'xbw-status-log-item';
      const head = DOC.createElement('div');
      head.className = 'xbw-status-log-head';
      const title = DOC.createElement('strong');
      const climaxCount = normalizedClimaxCount(entry.高潮次数);
      title.textContent = `${statusText(entry.时间, '未记录时间')} · 高潮 ${climaxCount} 次`;
      head.append(title);
      if (!isHistorical && characterId && entry.id) {
        const delBtn = DOC.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'xbw-log-del-btn custom-xbw-log-del-btn';
        delBtn.dataset.xbwMicroEdit = 'delete-log';
        delBtn.dataset.roleId = characterId;
        delBtn.dataset.logId = String(entry.id);
        delBtn.title = '删除此条错漏日志';
        delBtn.setAttribute('aria-label', '删除此条性爱日志');
        delBtn.textContent = '✕';
        head.append(delBtn);
      }
      const content = DOC.createElement('p');
      content.textContent = `内容：${statusText(entry.内容, '未记录内容')}`;
      const result = DOC.createElement('p');
      result.textContent = `结果：${statusText(entry.结果, '未记录结果')}`;
      item.append(head, content, result);
      container.append(item);
    });
  }

  function renderStatusMetrics(root, character) {
    const container = root.querySelector('[data-field="bodyStats"]');
    if (!container) return;
    container.replaceChildren();
    [
      ['身高', character.body?.身高],
       ['体重', character.body?.体重],
       ['三维与罩杯', character.body?.躯体特征],
       ['核心水晶', character.body?.核心水晶],
    ].forEach(([label, value]) => {
      const metric = DOC.createElement('div');
      metric.className = 'xbw-status-metric';
      const key = DOC.createElement('span');
      key.textContent = label;
      const val = DOC.createElement('strong');
      val.textContent = statusText(value, '未记录');
      metric.append(key, val);
      container.append(metric);
    });
  }

  function renderStatusPlayer(root, state, character, modelOptions = {}) {
    const pane = root.querySelector('[data-xbw-pane="player"]');
    if (!pane) return;
    if (!character) {
      clearStatusFieldCollection(pane, {
        leafDefaults: {
          name: '尚未创建身份',
          monogram: '?',
          characterRoles: '玩家',
        },
      });
      return;
    }
    const identity = state.身份 ?? {};
    const ability = state.能力 ?? {};
    const set = (field, value, fallback = '未记录') => {
      const node = pane.querySelector(`[data-field="${field}"]`);
      if (node) node.textContent = statusText(value, fallback);
    };
    const renderGlobalVisual = modelOptions.globalVisual !== false;
    const isHistorical = modelOptions.isHistorical === true;
    const visualIndexMap = modelOptions.visualIndexMap instanceof Map ? modelOptions.visualIndexMap : statusVisualIndex;
    set('name', character.name);
    const portraitIndex = visualIndexFor(character.id, 'portrait', character.visual?.portraits?.length ?? 0, visualIndexMap);
    const avatarIndex = visualIndexFor(character.id, 'avatar', character.visual?.avatars?.length ?? 0, visualIndexMap);
    const avatar = pane.querySelector('[data-field="avatar"]');
    const avatarFrame = pane.querySelector('[data-field="avatarFrame"]');
    const avatarVisible = setStatusImage(avatar, character.visual?.avatars?.[avatarIndex], `${character.name}头像`);
    avatarFrame?.classList.toggle('has-image', avatarVisible);
    if (avatarFrame) {
      if (avatarVisible) avatarFrame.title = '点击放大查看头像';
      else avatarFrame.removeAttribute('title');
    }
    renderStatusVisualControls(pane, character, avatarIndex, portraitIndex);
    if (renderGlobalVisual) {
      const portraitVisible = setStatusImage(
        root.querySelector('[data-field="portrait"]'),
        character.visual?.portraits?.[portraitIndex],
        `${character.name}立绘`,
      );
      root.classList.toggle('has-portrait', portraitVisible);
      root.classList.toggle('custom-has-portrait', portraitVisible);
      const hasBackdrop = portraitVisible || root.classList.contains('has-custom-bg');
      setStatusUiToggleVisibility(root, hasBackdrop);
      if (!hasBackdrop && root.dataset.uiVisible === 'false') setStatusUiVisible(root, true);
    }
    set('monogram', statusMonogram(character.name));
    set('characterRoles', character.roles.length ? character.roles.join(' / ') : '玩家');
    const genderBadge = pane.querySelector('[data-field="characterGender"]');
    if (genderBadge) {
      const gender = statusText(identity.性别与代词, '');
      genderBadge.hidden = !gender;
      genderBadge.textContent = gender ? `性别：${gender}` : '';
    }
    const playerSubtitleNode = pane.querySelector('[data-field="characterSubtitle"]');
    if (playerSubtitleNode) {
      const playerSubText = statusText(character.subtitle || character.title, '');
      playerSubtitleNode.textContent = playerSubText;
      playerSubtitleNode.hidden = !playerSubText;
    }
    set('playerGender', identity.性别与代词);
    set('playerAge', identity.年龄或外观年龄);
    set('playerRaceOrigin', identity.种族或出身);
    set('playerIdentityOrigin', identity.身份来历);
    set(
      'playerOriginalProtagonist',
      character.isOriginalProtagonist ? '是' : '否',
      '否',
    );
    set('playerGoal', character.goal);
    set('playerAlive', identity.生死状态 || character.alive);
    set('playerLocation', character.location);
    set('playerSummary', identity.开局设定摘要);
    set('outfitAppearance', character.outfit?.外貌);
    set('outfitTop', character.outfit?.上装);
    set('outfitBottom', character.outfit?.下装);
    set('outfitAccessory', character.outfit?.饰品);
    set('outfitOther', character.outfit?.其他);

    const abilityRows = Object.entries(ability.能力条目 ?? {}).map(([id, item]) => ({
      name: id,
      detail: [item?.说明, item?.现实作用, item?.使用条件, item?.当前损耗].map(value => statusText(value, '')).filter(Boolean).join(' · '),
      meta: '',
    }));
    const activeLimits = trueKeys(ability.当前限制);
    if (activeLimits.length) {
      abilityRows.push({ name: '当前限制', detail: activeLimits.join('、'), meta: '' });
    }
    renderStatusList(pane, 'playerAbilityList', abilityRows, '暂无技能记录');
    const playerHoldingsEl = pane.querySelector('[data-field="playerHoldings"]');
    if (playerHoldingsEl) {
      const holdingsHeading = playerHoldingsEl.closest('.xbw-status-section, .custom-xbw-status-section')?.querySelector('h4');
      if (holdingsHeading && holdingsHeading.textContent !== '资金与背包') holdingsHeading.textContent = '资金与背包';
      renderWalletAndBackpackWidget(playerHoldingsEl, character, state, {
        showLedger: false,
        bagFilter: modelOptions.bagFilter,
        isHistorical: modelOptions.isHistorical === true,
      });
    }
  }

  function buildCompactWalletStrip(character, { showTransfer = true, showOpenFull = false, isHistorical = false } = {}) {
    const wallet = character?.wallet || { 信用点: normalizeMoneyAmount(character?.money, 0), 诺彭金币: 0, 以太结晶: 0, 起源碎片: character?.isPlayer ? 10 : 0 };
    const strip = DOC.createElement('div');
    strip.className = 'xbw-inv-wallet-inline custom-xbw-inv-wallet-inline';
    CURRENCY_CATALOG.forEach(cur => {
      const val = normalizeMoneyAmount(wallet[cur.id], 0);
      if (!cur.isCash && !character?.isPlayer && val <= 0) return;
      const chip = DOC.createElement('span');
      chip.className = `xbw-inv-coin custom-xbw-inv-coin ${cur.tone}`;
      chip.dataset.xbwWalletCurrency = cur.id;
      if (cur.isCash) chip.dataset.xbwWalletAmount = character.id;
      chip.title = `${cur.label}：${val.toLocaleString('en-US')}`;
      chip.textContent = cur.isCash
        ? `${cur.icon} ${formatCompactNumber(val)} ${cur.label}`
        : `${cur.icon} ${cur.short} ${formatCompactNumber(val)}`;
      strip.append(chip);
    });
    if (character?.isPlayer && !isHistorical) {
      const editCashBtn = DOC.createElement('button');
      editCashBtn.type = 'button';
      editCashBtn.className = 'xbw-micro-edit-btn custom-xbw-micro-edit-btn';
      editCashBtn.dataset.xbwMicroEdit = 'currency';
      editCashBtn.dataset.currencyId = '信用点';
      editCashBtn.dataset.roleId = character.id;
      editCashBtn.title = '原地轻编辑玩家信用点';
      editCashBtn.setAttribute('aria-label', '修正玩家信用点');
      editCashBtn.textContent = '✎';
      strip.append(editCashBtn);
    }
    if (showTransfer && !character?.isPlayer) {
      const txBtn = DOC.createElement('button');
      txBtn.type = 'button';
      txBtn.className = 'xbw-status-wallet-transfer-btn custom-xbw-status-wallet-transfer-btn';
      txBtn.dataset.xbwStatusAction = 'open-phone-transfer';
      txBtn.dataset.roleId = character.id;
      txBtn.dataset.roleName = character.name;
      txBtn.textContent = '💸 转账';
      strip.append(txBtn);
    }
    if (showOpenFull) {
      const moreBtn = DOC.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'xbw-status-wallet-more-btn custom-xbw-status-wallet-more-btn';
      moreBtn.dataset.xbwStatusAction = 'open-inventory-for';
      moreBtn.dataset.roleId = character.id;
      moreBtn.textContent = '详细背包 ▸';
      strip.append(moreBtn);
    }
    return strip;
  }

  function renderWalletAndBackpackWidget(container, character, state, options = null) {
    if (!container) return;
    if (!character) {
      container.replaceChildren();
      const empty = DOC.createElement('div');
      empty.className = 'xbw-status-empty custom-xbw-status-empty';
      empty.textContent = '暂无角色背包数据';
      container.append(empty);
      return;
    }
    const inv = character.inventory || { 装备: [], 背包: [], 素材: [], assets: [], all: character.carriedItems || [] };
    const wallet = character.wallet || getCharacterWallet(character.id, state);
    const rawFilter = options?.bagFilter ?? statusBagFilter;
    const filter = INVENTORY_CATEGORIES.includes(rawFilter) ? rawFilter : 'all';
    const isHistorical = options?.isHistorical === true;
    const sig = `${character.id}|hist:${isHistorical ? 1 : 0}|w:${wallet.信用点},${wallet.诺彭金币},${wallet.以太结晶},${wallet.起源碎片}|f:${filter}|a:${(inv.assets || []).length}|${inv.all.map(r => `${r.category}:${r.name}:${r.quality}:${r.qtyBadge}:${r.detail}`).join('\u001e')}`;
    if (container.dataset.xbwBagSig === sig) return;
    container.dataset.xbwBagSig = sig;
    delete container.dataset.xbwListSig;
    container.replaceChildren();

    const wrap = DOC.createElement('div');
    wrap.className = 'xbw-status-bag-wrap custom-xbw-status-bag-wrap';

    // Single compact top bar: category filters on left, compact 1+3 currencies + actions on right!
    const topBar = DOC.createElement('div');
    topBar.className = 'xbw-status-wallet-bar custom-xbw-status-wallet-bar';

    const tabsRow = DOC.createElement('div');
    tabsRow.className = 'xbw-status-bag-tabs custom-xbw-status-bag-tabs';
    [
      ['all', '全部', inv.all.length],
      ['装备', '装备', inv.装备.length],
      ['背包', '背包', inv.背包.length],
      ['素材', '素材', inv.素材.length],
    ].forEach(([key, label, count]) => {
      const btn = DOC.createElement('button');
      btn.type = 'button';
      btn.className = 'xbw-status-bag-tab custom-xbw-status-bag-tab';
      if (filter === key) btn.classList.add('is-active');
      btn.dataset.xbwBagFilter = key;
      btn.setAttribute('aria-pressed', filter === key ? 'true' : 'false');
      const txt = DOC.createElement('span');
      txt.textContent = label;
      const cnt = DOC.createElement('span');
      cnt.className = 'xbw-status-bag-count custom-xbw-status-bag-count';
      cnt.textContent = String(count);
      btn.append(txt, cnt);
      tabsRow.append(btn);
    });
    topBar.append(tabsRow, buildCompactWalletStrip(character, { showTransfer: true, showOpenFull: true, isHistorical }));
    wrap.append(topBar);

    const visibleRows = filter === 'all' ? inv.all : (inv[filter] || []);
    const list = DOC.createElement('div');
    list.className = 'xbw-status-bag-list custom-xbw-status-bag-list';
    if (!visibleRows.length) {
      const empty = DOC.createElement('div');
      empty.className = 'xbw-status-empty custom-xbw-status-empty';
      empty.textContent = filter === 'all' ? '暂无装备或背包物品记录' : `「${filter}」分类暂无物品`;
      list.append(empty);
    } else {
      visibleRows.forEach(row => {
        const item = DOC.createElement('div');
        item.className = 'xbw-status-list-row custom-xbw-status-list-row';
        const content = DOC.createElement('div');
        content.className = 'xbw-status-list-main custom-xbw-status-list-main';
        const nameLine = DOC.createElement('div');
        nameLine.className = 'xbw-status-bag-name-line custom-xbw-status-bag-name-line';
        const dot = DOC.createElement('span');
        dot.className = `xbw-inv-dot custom-xbw-inv-dot ${row.qualityCls || 'q-common'}`;
        dot.style.marginTop = '0';
        const name = DOC.createElement('strong');
        name.className = `xbw-inv-row-name custom-xbw-inv-row-name ${row.qualityCls || 'q-common'}`;
        name.textContent = row.name;
        const typeEl = DOC.createElement('span');
        typeEl.className = 'xbw-inv-row-type custom-xbw-inv-row-type';
        typeEl.textContent = row.subType || row.category;
        nameLine.append(dot, name, typeEl);
        content.append(nameLine);
        if (row.detail) {
          const detail = DOC.createElement('div');
          detail.className = 'xbw-status-empty custom-xbw-status-empty';
          detail.textContent = row.detail;
          content.append(detail);
        }
        item.append(content);
        const qtyEl = DOC.createElement('small');
        qtyEl.textContent = row.qtyBadge || '×1';
        item.append(qtyEl);
        list.append(item);
      });
    }
    wrap.append(list);
    container.append(wrap);
  }

  function renderInventoryMasterDetailBody(bodyHost, owner, options = null) {
    if (!bodyHost || !owner) return;
    const view = options?.viewState || latestRootUiStateAdapter;
    const isHistorical = options?.isHistorical === true;
    const starredSet = view.starredItems instanceof Set ? view.starredItems : statusStarredItems;
    const inv = owner.inventory || { 装备: [], 背包: [], 素材: [], assets: [], all: [] };
    const subtab = ['bag', 'equip', 'assets'].includes(view.invSubtab) ? view.invSubtab : 'bag';
    const rawPool = subtab === 'equip'
      ? (inv.装备 || [])
      : (subtab === 'assets' ? (inv.assets || []) : (inv.all || []));

    // Search filter
    const q = safeText(view.invSearch).trim().toLowerCase();
    const searched = q
      ? rawPool.filter(item => {
        const hay = `${item.name} ${item.subType} ${item.category} ${item.quality} ${(item.tags || []).join(' ')} ${item.detail || ''} ${item.source || ''}`.toLowerCase();
        return hay.includes(q);
      })
      : rawPool;

    // Fine-grained sub-type counts (reference screenshot style)
    const typeCounts = new Map();
    searched.forEach(item => {
      const t = item.subType || item.category || '其他';
      typeCounts.set(t, (typeCounts.get(t) || 0) + 1);
    });
    const typeList = subtab === 'assets'
      ? ASSET_CATEGORIES.filter(t => (typeCounts.get(t) || 0) > 0)
      : [...typeCounts.keys()];
    if (view.invTypeFilter !== 'all' && !typeCounts.has(view.invTypeFilter)) {
      view.invTypeFilter = 'all';
    }

    const filtered = (view.invTypeFilter === 'all'
      ? searched
      : searched.filter(item => (item.subType || item.category || '其他') === view.invTypeFilter)
    ).slice().sort((a, b) => {
      const sa = Number(starredSet.has(a.itemKey) || a.starred);
      const sb = Number(starredSet.has(b.itemKey) || b.starred);
      if (sb !== sa) return sb - sa;
      return (QUALITY_META[b.quality]?.rank || 1) - (QUALITY_META[a.quality]?.rank || 1);
    });

    const selected = filtered.find(item => item.itemKey === view.invSelectedKey) || filtered[0] || null;
    if (selected) view.invSelectedKey = selected.itemKey;

    bodyHost.replaceChildren();

    // Fine-grained horizontal underline filter bar
    const subFilterBar = DOC.createElement('div');
    subFilterBar.className = 'xbw-inv-subfilters custom-xbw-inv-subfilters';
    const addFilterBtn = (key, label, count) => {
      const btn = DOC.createElement('button');
      btn.type = 'button';
      btn.className = 'xbw-inv-subfilter custom-xbw-inv-subfilter';
      if (view.invTypeFilter === key) btn.classList.add('is-active');
      btn.dataset.xbwInvType = key;
      const lbl = DOC.createElement('span');
      lbl.textContent = label;
      const cnt = DOC.createElement('small');
      cnt.textContent = String(count);
      btn.append(lbl, cnt);
      subFilterBar.append(btn);
    };
    addFilterBtn('all', '全部', searched.length);
    typeList.forEach(t => addFilterBtn(t, t, typeCounts.get(t) || 0));
    bodyHost.append(subFilterBar);

    // Master-Detail two-column split pane
    const split = DOC.createElement('div');
    split.className = 'xbw-inv-split custom-xbw-inv-split';

    const listPane = DOC.createElement('div');
    listPane.className = 'xbw-inv-list custom-xbw-inv-list';
    if (!filtered.length) {
      const empty = DOC.createElement('div');
      empty.className = 'xbw-status-empty custom-xbw-status-empty';
      empty.style.padding = '16px 12px';
      empty.textContent = subtab === 'assets'
        ? '暂无长期不动产资产（住房 / 店铺 / 载具）'
        : (q ? `未搜到与「${q}」匹配的物品` : '该分类下暂无物品记录');
      listPane.append(empty);
    } else {
      filtered.forEach(item => {
        const isSel = selected && item.itemKey === selected.itemKey;
        const isStarred = starredSet.has(item.itemKey) || item.starred;
        const rowBtn = DOC.createElement('button');
        rowBtn.type = 'button';
        rowBtn.className = 'xbw-inv-row custom-xbw-inv-row';
        if (isSel) rowBtn.classList.add('is-active');
        rowBtn.dataset.xbwInvSelect = item.itemKey;
        rowBtn.setAttribute('aria-selected', isSel ? 'true' : 'false');

        const dot = DOC.createElement('span');
        dot.className = `xbw-inv-dot custom-xbw-inv-dot ${item.qualityCls || 'q-common'}`;

        const main = DOC.createElement('div');
        main.className = 'xbw-inv-row-main custom-xbw-inv-row-main';
        const head = DOC.createElement('div');
        head.className = 'xbw-inv-row-head custom-xbw-inv-row-head';
        const nameEl = DOC.createElement('span');
        nameEl.className = `xbw-inv-row-name custom-xbw-inv-row-name ${item.qualityCls || 'q-common'}`;
        nameEl.textContent = `${isStarred ? '★ ' : ''}${item.name}`;
        const typeEl = DOC.createElement('span');
        typeEl.className = 'xbw-inv-row-type custom-xbw-inv-row-type';
        typeEl.textContent = item.subType || item.category;
        head.append(nameEl, typeEl);
        main.append(head);

        if (item.tags?.length) {
          const tagsRow = DOC.createElement('div');
          tagsRow.className = 'xbw-inv-tags custom-xbw-inv-tags';
          item.tags.slice(0, 3).forEach(tg => {
            const chip = DOC.createElement('span');
            chip.className = `xbw-inv-tag-chip custom-xbw-inv-tag-chip${tg === '已装备' ? ' is-equipped' : ''}`;
            chip.textContent = tg;
            tagsRow.append(chip);
          });
          main.append(tagsRow);
        }

        const qty = DOC.createElement('span');
        qty.className = 'xbw-inv-row-qty custom-xbw-inv-row-qty';
        qty.textContent = item.qtyBadge || '×1';

        rowBtn.append(dot, main, qty);
        listPane.append(rowBtn);
      });
    }

    const detailPane = DOC.createElement('div');
    detailPane.className = 'xbw-inv-detail custom-xbw-inv-detail';
    if (!selected) {
      const empty = DOC.createElement('div');
      empty.className = 'xbw-status-empty custom-xbw-status-empty';
      empty.textContent = subtab === 'assets'
        ? '仅存放长期不动产：住房、店铺（权利书）与载具（船只 / 飞空艇 / 机偶）。'
        : '点击左侧任意物品查看完整品质、来源、描述与效果词条。';
      detailPane.append(empty);
    } else {
      const isStarred = starredSet.has(selected.itemKey) || selected.starred;
      const dHead = DOC.createElement('div');
      dHead.className = 'xbw-inv-detail-head custom-xbw-inv-detail-head';
      const titleEl = DOC.createElement('div');
      titleEl.className = `xbw-inv-detail-title custom-xbw-inv-detail-title ${selected.qualityCls || 'q-common'}`;
      titleEl.textContent = selected.name;
      const acts = DOC.createElement('div');
      acts.className = 'xbw-inv-detail-acts custom-xbw-inv-detail-acts';
      const starBtn = DOC.createElement('button');
      starBtn.type = 'button';
      starBtn.className = `xbw-inv-act-btn custom-xbw-inv-act-btn${isStarred ? ' is-on' : ''}${isHistorical ? ' is-readonly' : ''}`;
      starBtn.dataset.xbwInvStar = selected.itemKey;
      starBtn.title = isHistorical
        ? '历史楼层状态栏为只读快照，请在最新楼层操作'
        : (isStarred ? '取消标星置顶' : '标星置顶该条目');
      if (isHistorical) starBtn.setAttribute('aria-disabled', 'true');
      starBtn.textContent = isStarred ? '★ 已标星' : '☆ 标星';
      acts.append(starBtn);
      if (!selected.isAsset && selected.category !== '素材') {
        const eqBtn = DOC.createElement('button');
        eqBtn.type = 'button';
        eqBtn.className = `xbw-inv-act-btn custom-xbw-inv-act-btn${selected.equipped ? ' is-on' : ''}${isHistorical ? ' is-readonly' : ''}`;
        eqBtn.dataset.xbwInvEquipToggle = '1';
        eqBtn.dataset.ownerId = owner.id;
        eqBtn.dataset.itemId = selected.id;
        eqBtn.dataset.sourceGroup = selected.sourceGroup || selected.category;
        if (isHistorical) {
          eqBtn.setAttribute('aria-disabled', 'true');
          eqBtn.title = '历史楼层状态栏为只读快照，请在最新楼层操作';
        }
        eqBtn.textContent = selected.equipped ? '卸下' : '穿戴';
        acts.append(eqBtn);
      }
      dHead.append(titleEl, acts);
      detailPane.append(dHead);

      const kvGrid = DOC.createElement('div');
      kvGrid.className = 'xbw-inv-kv-grid custom-xbw-inv-kv-grid';
      const addKv = (label, value, cls = '') => {
        if (!value) return;
        const row = DOC.createElement('div');
        row.className = 'xbw-inv-kv custom-xbw-inv-kv';
        const k = DOC.createElement('span');
        k.textContent = label;
        const v = DOC.createElement('strong');
        if (cls) v.className = cls;
        v.textContent = value;
        row.append(k, v);
        kvGrid.append(row);
      };
      addKv('品质', selected.quality, `xbw-inv-row-name ${selected.qualityCls || 'q-common'}`);
      addKv('类型', selected.subType || selected.category);
      if (selected.slot) addKv('穿戴位置', selected.slot);
      addKv('数量', selected.qtyRaw || '1');
      if (selected.valuation > 0) addKv('参考估值', `${selected.valuation.toLocaleString('en-US')} 信用点`);
      else if (selected.valuationText) addKv('参考估值', selected.valuationText);
      if (selected.source) addKv(selected.isAsset ? '所在地' : '来源', selected.source);
      detailPane.append(kvGrid);

      if (selected.tags?.length) {
        const tagsRow = DOC.createElement('div');
        tagsRow.className = 'xbw-inv-tags custom-xbw-inv-tags';
        selected.tags.forEach(tg => {
          const chip = DOC.createElement('span');
          chip.className = `xbw-inv-tag-chip custom-xbw-inv-tag-chip${tg === '已装备' ? ' is-equipped' : ''}`;
          chip.textContent = tg;
          tagsRow.append(chip);
        });
        detailPane.append(tagsRow);
      }

      if (selected.usage || selected.detail) {
        const descSec = DOC.createElement('div');
        descSec.className = 'xbw-inv-sec custom-xbw-inv-sec';
        const secT = DOC.createElement('div');
        secT.className = 'xbw-inv-sec-title custom-xbw-inv-sec-title';
        secT.textContent = '描述';
        const descP = DOC.createElement('div');
        descP.className = 'xbw-inv-desc custom-xbw-inv-desc';
        descP.textContent = selected.usage || selected.detail;
        descSec.append(secT, descP);
        detailPane.append(descSec);
      }

      const fxEntries = Object.entries(selected.effects || {});
      if (fxEntries.length) {
        const fxSec = DOC.createElement('div');
        fxSec.className = 'xbw-inv-sec custom-xbw-inv-sec';
        const secT = DOC.createElement('div');
        secT.className = 'xbw-inv-sec-title custom-xbw-inv-sec-title';
        secT.textContent = '效果与说明';
        fxSec.append(secT);
        fxEntries.forEach(([k, v]) => {
          const r = DOC.createElement('div');
          r.className = 'xbw-inv-fx-row custom-xbw-inv-fx-row';
          const rk = DOC.createElement('span');
          rk.textContent = k;
          const rv = DOC.createElement('div');
          rv.textContent = v;
          r.append(rk, rv);
          fxSec.append(r);
        });
        detailPane.append(fxSec);
      }
    }

    split.append(listPane, detailPane);
    bodyHost.append(split);

    // Recent ledger shown cleanly at bottom of Player's 资产 view
    if (subtab === 'assets' && owner.isPlayer && Array.isArray(owner.ledger) && owner.ledger.length) {
      const ledgerBox = DOC.createElement('div');
      ledgerBox.className = 'xbw-status-ledger-box custom-xbw-status-ledger-box';
      const title = DOC.createElement('div');
      title.className = 'xbw-status-ledger-title custom-xbw-status-ledger-title';
      title.textContent = `最近收支账本（共 ${owner.ledger.length} 条）`;
      ledgerBox.append(title);
      owner.ledger.slice().reverse().forEach(entry => {
        const row = DOC.createElement('div');
        row.className = 'xbw-status-ledger-item custom-xbw-status-ledger-item';
        row.textContent = safeText(entry);
        ledgerBox.append(row);
      });
      bodyHost.append(ledgerBox);
    }
  }

  function renderStatusInventoryPane(root, state, characters, { preserveSearchFocus = false, viewState = null, isHistorical = false } = {}) {
    const pane = root.querySelector('[data-xbw-pane="inventory"]');
    if (!pane) return;
    const view = viewState || getRootViewState(root, isHistorical);
    const list = Array.isArray(characters) ? characters : [];
    if (!list.length) {
      pane.replaceChildren();
      const empty = DOC.createElement('div');
      empty.className = 'xbw-status-empty custom-xbw-status-empty';
      empty.textContent = '暂无角色背包记录';
      pane.append(empty);
      return;
    }
    const owner = list.find(c => c.id === view.inventoryOwnerId)
      || list.find(c => c.aliases?.includes(view.inventoryOwnerId))
      || list[0];
    view.inventoryOwnerId = owner.id;
    const inv = owner.inventory || { 装备: [], 背包: [], 素材: [], assets: [], all: [] };
    const wallet = owner.wallet || getCharacterWallet(owner.id, state);

    if (preserveSearchFocus) {
      const existingHost = pane.querySelector('[data-field="inventoryMasterDetailBody"]');
      if (existingHost) {
        renderInventoryMasterDetailBody(existingHost, owner, { viewState: view, isHistorical });
        return;
      }
    }

    const shellSig = `${owner.id}|hist:${isHistorical ? 1 : 0}|sub:${view.invSubtab}|w:${wallet.信用点},${wallet.诺彭金币},${wallet.以太结晶},${wallet.起源碎片}|cnt:${inv.all.length},${inv.装备.length},${(inv.assets || []).length}|o:${list.map(c => `${c.id}:${c.name}:${c.money}:${c.inventory?.all?.length || 0}`).join('\u001e')}`;
    if (pane.dataset.xbwInvShellSig !== shellSig) {
      pane.dataset.xbwInvShellSig = shellSig;
      pane.replaceChildren();

      // 1. Compact Owner Switcher Strip
      const ownersBar = DOC.createElement('div');
      ownersBar.className = 'xbw-status-inv-owners custom-xbw-status-inv-owners';
      list.forEach(c => {
        const chip = DOC.createElement('button');
        chip.type = 'button';
        chip.className = 'xbw-status-inv-owner-chip custom-xbw-status-inv-owner-chip';
        if (c.id === owner.id) chip.classList.add('is-active');
        chip.dataset.xbwInvOwner = c.id;
        chip.setAttribute('aria-pressed', c.id === owner.id ? 'true' : 'false');
        const nameEl = DOC.createElement('span');
        nameEl.textContent = c.isPlayer ? `我 · ${c.name}` : c.name;
        const moneyEl = DOC.createElement('span');
        moneyEl.className = 'xbw-status-inv-owner-money custom-xbw-status-inv-owner-money';
        moneyEl.textContent = `${formatCompactNumber(c.money)} 信用点`;
        const cntEl = DOC.createElement('span');
        cntEl.className = 'xbw-status-inv-owner-cnt custom-xbw-status-inv-owner-cnt';
        cntEl.textContent = `${c.inventory?.all?.length || 0}`;
        chip.append(nameEl, moneyEl, cntEl);
        ownersBar.append(chip);
      });

      // 2. Reference-Screenshot Shell: Single-line Sub-Tabs + Right Compact 1+3 Currencies + Search Bar + Split Host
      const shell = DOC.createElement('div');
      shell.className = 'xbw-inv-shell custom-xbw-inv-shell';

      const topBar = DOC.createElement('div');
      topBar.className = 'xbw-inv-topbar custom-xbw-inv-topbar';
      const subTabs = DOC.createElement('div');
      subTabs.className = 'xbw-inv-subtabs custom-xbw-inv-subtabs';
      [
        ['bag', '🎒', '背包', inv.all.length],
        ['equip', '🛡️', '装备', inv.装备.length],
        ['assets', '🏛️', '资产', (inv.assets || []).length],
      ].forEach(([key, ico, lbl, cnt]) => {
        const btn = DOC.createElement('button');
        btn.type = 'button';
        btn.className = 'xbw-inv-subtab custom-xbw-inv-subtab';
        if (view.invSubtab === key) btn.classList.add('is-active');
        btn.dataset.xbwInvSubtab = key;
        btn.setAttribute('aria-pressed', view.invSubtab === key ? 'true' : 'false');
        btn.textContent = `${ico} ${lbl} ${cnt}`;
        subTabs.append(btn);
      });
      topBar.append(subTabs, buildCompactWalletStrip(owner, { showTransfer: true, showOpenFull: false, isHistorical }));

      const searchWrap = DOC.createElement('div');
      searchWrap.className = 'xbw-inv-search-wrap custom-xbw-inv-search-wrap';
      const searchIn = DOC.createElement('input');
      searchIn.type = 'search';
      searchIn.className = 'xbw-inv-search custom-xbw-inv-search';
      searchIn.dataset.xbwInvSearch = '1';
      searchIn.value = view.invSearch;
      searchIn.placeholder = view.invSubtab === 'assets'
        ? '🔍 搜索住房 / 店铺 / 载具名称或所在地…'
        : '🔍 搜索物品名称 / 类型 / 标签…';
      searchWrap.append(searchIn);

      const bodyHost = DOC.createElement('div');
      bodyHost.className = 'xbw-inv-body-host custom-xbw-inv-body-host';
      bodyHost.dataset.field = 'inventoryMasterDetailBody';

      shell.append(topBar, searchWrap, bodyHost);
      pane.append(ownersBar, shell);
    }

    const bodyHost = pane.querySelector('[data-field="inventoryMasterDetailBody"]');
    if (bodyHost) {
      renderInventoryMasterDetailBody(bodyHost, owner, { viewState: view, isHistorical });
    }
  }

  async function toggleNonHumanDesireSetting() {
    try {
      const result = await updateMvu(data => {
        data.stat_data.控制 ??= {};
        data.stat_data.控制.兽形情欲启用 = !(data.stat_data.控制.兽形情欲启用 === true);
      });
      const enabled = result?.data?.stat_data?.控制?.兽形情欲启用 === true;
      lastStatusState = null;
      statusStateByChat.delete(currentChatKey());
      clearCharacterModelsCache();
      renderStatusBars(result?.data?.stat_data ?? null, { replaceCache: true, forceRender: true });
      HOST.toastr?.info?.(
        enabled
          ? '已开启兽形/非人角色情欲度（未成年硬锁始终保留）。'
          : '已关闭兽形/非人角色情欲度，相关角色情欲度已归零隐藏。',
        '兽形/非人情欲开关',
      );
      return enabled;
    } catch (error) {
      HOST.toastr?.error?.(`切换兽形/非人情欲开关失败：${safeText(error?.message || error)}`);
      return false;
    }
  }

  function renderCharacterTrustDesireBar(pane, character, state = null, options = null) {
    if (!pane) return;
    const isHistorical = options?.isHistorical === true;
    let strip = pane.querySelector('.xbw-status-td-strip, .custom-xbw-status-td-strip');
    if (!character || character.isPlayer) {
      if (strip) strip.hidden = true;
      return;
    }
    if (!strip) {
      const anchor = pane.querySelector('.xbw-status-badges, .custom-xbw-status-badges')
        || pane.querySelector('[data-field="thoughtSection"]');
      if (!anchor) return;
      strip = DOC.createElement('div');
      strip.className = 'xbw-status-td-strip custom-xbw-status-td-strip';
      const buildCard = (kind, labelText) => {
        const card = DOC.createElement('div');
        card.className = `xbw-status-td-item custom-xbw-status-td-item is-${kind}`;
        card.dataset.xbwMetric = kind;
        const head = DOC.createElement('div');
        head.className = 'xbw-status-td-head custom-xbw-status-td-head';
        const labelGroup = DOC.createElement('div');
        labelGroup.className = 'xbw-status-td-label-group custom-xbw-status-td-label-group';
        const label = DOC.createElement('span');
        label.className = 'xbw-status-td-label custom-xbw-status-td-label';
        label.textContent = labelText;
        const stage = DOC.createElement('span');
        stage.className = 'xbw-status-td-stage custom-xbw-status-td-stage';
        stage.dataset.xbwMetricStage = kind;
        labelGroup.append(label, stage);
        const val = DOC.createElement('strong');
        val.className = 'xbw-status-td-value custom-xbw-status-td-value';
        val.dataset.xbwMetricValue = kind;
        head.append(labelGroup, val);
        if (kind === 'trust') {
          const editTrustBtn = DOC.createElement('button');
          editTrustBtn.type = 'button';
          editTrustBtn.className = 'xbw-micro-edit-btn custom-xbw-micro-edit-btn';
          editTrustBtn.dataset.xbwMicroEdit = 'trust';
          editTrustBtn.dataset.xbwTrustEdit = '1';
          editTrustBtn.title = '原地轻编辑信任度';
          editTrustBtn.setAttribute('aria-label', '轻编辑信任度');
          editTrustBtn.textContent = '✎';
          head.append(editTrustBtn);
        }
        if (kind === 'desire') {
          const toggleBtn = DOC.createElement('button');
          toggleBtn.type = 'button';
          toggleBtn.className = 'xbw-status-td-toggle-btn custom-xbw-status-td-toggle-btn';
          toggleBtn.dataset.xbwStatusAction = 'toggle-nonhuman-desire';
          toggleBtn.dataset.xbwMetricToggle = 'nonhuman-desire';
          toggleBtn.hidden = true;
          head.append(toggleBtn);
        }
        const track = DOC.createElement('div');
        track.className = 'xbw-status-td-track custom-xbw-status-td-track';
        track.dataset.xbwMetricTrack = kind;
        const fill = DOC.createElement('div');
        fill.className = 'xbw-status-td-fill custom-xbw-status-td-fill';
        fill.dataset.xbwMetricFill = kind;
        track.append(fill);
        card.append(head, track);
        if (kind === 'desire') {
          const hint = DOC.createElement('div');
          hint.className = 'xbw-status-td-hint custom-xbw-status-td-hint';
          hint.dataset.xbwMetricHint = 'nonhuman-desire';
          hint.hidden = true;
          card.append(hint);
        }
        return card;
      };
      strip.append(buildCard('trust', '信任度'), buildCard('desire', '情欲度'));
      if (anchor.parentNode) anchor.parentNode.insertBefore(strip, anchor.nextSibling);
    }
    strip.hidden = false;
    const trust = normalizeTrust(character.trust);
    const trustStage = character.trustStage || trustStageFor(trust).name;
    const isNonHumanTarget = character.isNonHumanDesireTarget === true;
    const nonHumanEnabled = isNonHumanDesireEnabled(state);
    const desireLocked = character.desireLocked === true;
    const hideDesireCardCompletely = desireLocked && !isNonHumanTarget;
    const showNonHumanOffState = isNonHumanTarget && !nonHumanEnabled;
    const desire = desireLocked ? 0 : normalizeDesire(character.desire);
    const desireStage = desireLocked ? '不适用' : (character.desireStage || desireStageFor(desire).name);

    strip.classList.toggle('is-trust-only', hideDesireCardCompletely);
    const trustVal = strip.querySelector('[data-xbw-metric-value="trust"]');
    const trustStageEl = strip.querySelector('[data-xbw-metric-stage="trust"]');
    const trustFill = strip.querySelector('[data-xbw-metric-fill="trust"]');
    const trustEditBtn = strip.querySelector('[data-xbw-trust-edit]');
    if (trustVal) trustVal.textContent = String(trust);
    if (trustStageEl) trustStageEl.textContent = trustStage;
    if (trustFill) trustFill.style.width = `${trust}%`;
    if (trustEditBtn) {
      trustEditBtn.dataset.roleId = character.id;
      trustEditBtn.hidden = isHistorical || character.isPlayer;
    }

    const desireCard = strip.querySelector('[data-xbw-metric="desire"]');
    if (!desireCard) return;
    desireCard.hidden = hideDesireCardCompletely;
    if (hideDesireCardCompletely) return;

    const pendingClimax = Boolean(
      character.presence && !desireLocked
      && !showNonHumanOffState
      && (desire >= 100 || state?.剧情状态?.待处理事件?.[`${PENDING_CLIMAX_PREFIX}${character.id}`]),
    );
    desireCard.classList.toggle('is-desire-off', showNonHumanOffState);
    desireCard.classList.toggle('is-desire-climax', pendingClimax);
    const desireVal = desireCard.querySelector('[data-xbw-metric-value="desire"]');
    const desireStageEl = desireCard.querySelector('[data-xbw-metric-stage="desire"]');
    const desireTrack = desireCard.querySelector('[data-xbw-metric-track="desire"]');
    const desireFill = desireCard.querySelector('[data-xbw-metric-fill="desire"]');
    const toggleBtn = desireCard.querySelector('[data-xbw-metric-toggle="nonhuman-desire"]');
    const hint = desireCard.querySelector('[data-xbw-metric-hint="nonhuman-desire"]');

    if (showNonHumanOffState) {
      if (desireStageEl) desireStageEl.textContent = '已关闭';
      if (desireVal) desireVal.hidden = true;
      if (desireTrack) desireTrack.hidden = true;
      if (hint) {
        hint.hidden = false;
        hint.textContent = '兽形/非人角色默认关闭，点击右侧开关可启用';
      }
      if (toggleBtn) {
        toggleBtn.hidden = false;
        toggleBtn.textContent = '开启';
        toggleBtn.setAttribute('aria-pressed', 'false');
        toggleBtn.classList.toggle('is-readonly', isHistorical);
        if (isHistorical) {
          toggleBtn.setAttribute('aria-disabled', 'true');
          toggleBtn.title = '历史楼层状态栏为只读快照，请在最新楼层操作';
        } else {
          toggleBtn.removeAttribute('aria-disabled');
          toggleBtn.title = '开启兽形/非人角色情欲度（可随时关闭）';
        }
      }
      return;
    }

    if (desireVal) {
      desireVal.hidden = false;
      desireVal.textContent = String(desire);
    }
    if (desireStageEl) desireStageEl.textContent = desireStage;
    if (desireTrack) desireTrack.hidden = false;
    if (desireFill) desireFill.style.width = `${desire}%`;
    if (hint) hint.hidden = true;
    if (toggleBtn) {
      toggleBtn.hidden = !isNonHumanTarget;
      if (isNonHumanTarget) {
        toggleBtn.textContent = '关闭';
        toggleBtn.setAttribute('aria-pressed', 'true');
        toggleBtn.classList.toggle('is-readonly', isHistorical);
        if (isHistorical) {
          toggleBtn.setAttribute('aria-disabled', 'true');
          toggleBtn.title = '历史楼层状态栏为只读快照，请在最新楼层操作';
        } else {
          toggleBtn.removeAttribute('aria-disabled');
          toggleBtn.title = '关闭兽形/非人角色情欲度并归零';
        }
      }
    }
  }

  function renderCharacterFormSwitcher(pane, character, isHistorical = false) {
    const slot = pane?.querySelector?.('[data-field="formSwitchSlot"]');
    if (!slot) return;
    const mf = !character?.isPlayer ? character?.multiForm : null;
    if (!mf || !Array.isArray(mf.forms) || mf.forms.length < 2) {
      slot.hidden = true;
      slot.replaceChildren();
      return;
    }
    slot.hidden = false;
    const label = isHistorical ? '只读' : '形态';
    slot.title = isHistorical ? '历史楼层只读，请在最新楼层切换形态' : '';
    // A background refresh can run between pointerdown and click. Keep the
    // actual button nodes (and keyboard focus) while the same role is visible.
    const pills = Array.from(slot.querySelectorAll('[data-xbw-status-action="switch-form"]'));
    if (pills.length === mf.forms.length && pills.every((pill, i) =>
      pill.dataset.roleId === (mf.storageKey || character.id) && pill.dataset.formId === mf.forms[i].formId)) {
      const tag = slot.querySelector('.xbw-form-tag, .custom-xbw-form-tag');
      if (tag && tag.textContent !== label) tag.textContent = label;
      pills.forEach(pill => {
        pill.dataset.formRoleId = mf.roleId;
        const active = pill.dataset.formId === mf.activeFormId;
        pill.classList.toggle('is-active', active);
        pill.setAttribute('aria-pressed', String(active));
        pill.disabled = isHistorical;
      });
      return;
    }
    const isDual = mf.forms.length === 2;
    const capsule = DOC.createElement('div');
    capsule.className = `xbw-form-capsule custom-xbw-form-capsule ${isDual ? 'is-dual' : 'is-multi'}`;
    capsule.setAttribute('role', 'group');
    capsule.setAttribute('aria-label', '形态切换');
    const tag = DOC.createElement('span');
    tag.className = 'xbw-form-tag custom-xbw-form-tag';
    tag.textContent = label;
    capsule.append(tag);
    mf.forms.forEach(form => {
      const isActive = form.formId === mf.activeFormId;
      const pill = DOC.createElement('button');
      pill.type = 'button';
      pill.className = `xbw-form-pill custom-xbw-form-pill${isActive ? ' is-active' : ''}`;
      pill.dataset.xbwStatusAction = 'switch-form';
      pill.dataset.roleId = mf.storageKey || character.id;
      pill.dataset.formRoleId = mf.roleId;
      pill.dataset.formId = form.formId;
      pill.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      if (form.title) pill.title = `${form.displayName}（${form.title}）`;
      if (form.accentColor) pill.style.setProperty('--xbw-form-accent', form.accentColor);
      if (isHistorical) pill.disabled = true;
      pill.textContent = form.displayName;
      capsule.append(pill);
    });
    slot.replaceChildren(capsule);
  }

  function clearEquippedChipBadges(pane) {
    ['equippedChipBadge', 'equippedChipActionBadge'].forEach(field => {
      const el = pane?.querySelector?.(`[data-field="${field}"]`);
      if (!el) return;
      el.hidden = true;
      el.replaceChildren();
    });
  }

  function renderStatusCharacter(root, state, character, paneId = 'status', modelOptions = {}) {
    const pane = root.querySelector(`[data-xbw-pane="${paneId}"]`);
    if (!pane) return;
    if (!character) {
      const emptyName = paneId === 'player' ? '尚未创建身份' : '暂无其他角色';
      clearStatusFieldCollection(pane, {
        leafDefaults: {
          name: emptyName,
          monogram: '?',
        },
      });
      renderCharacterTrustDesireBar(pane, null);
      return;
    }
    const world = state.世界 ?? {};
    const plot = state.剧情状态 ?? {};
    const ability = character.isPlayer ? (state.能力 ?? {}) : (character.ability ?? {});
    const renderGlobalVisual = modelOptions.globalVisual !== false;
    const isHistorical = modelOptions.isHistorical === true;
    const set = (field, value, fallback = '未记录') => {
      const node = pane.querySelector(`[data-field="${field}"]`);
      if (node) node.textContent = statusText(value, fallback);
    };
    const setRoot = (field, value, fallback = '未记录') => {
      const node = root.querySelector(`[data-field="${field}"]`);
      if (node) node.textContent = statusText(value, fallback);
    };
    const visualIndexMap = modelOptions.visualIndexMap instanceof Map ? modelOptions.visualIndexMap : statusVisualIndex;
    set('name', character.name);
    const portraitIndex = visualIndexFor(character.id, 'portrait', character.visual?.portraits?.length ?? 0, visualIndexMap);
    const avatarIndex = visualIndexFor(character.id, 'avatar', character.visual?.avatars?.length ?? 0, visualIndexMap);
    const avatar = pane.querySelector('[data-field="avatar"]');
    const avatarFrame = pane.querySelector('[data-field="avatarFrame"]');
    const avatarVisible = setStatusImage(avatar, character.visual?.avatars?.[avatarIndex], `${character.name}头像`);
    avatarFrame?.classList.toggle('has-image', avatarVisible);
    if (avatarFrame) {
      if (avatarVisible) avatarFrame.title = '点击放大查看头像';
      else avatarFrame.removeAttribute('title');
    }
    renderStatusVisualControls(pane, character, avatarIndex, portraitIndex);
    if (renderGlobalVisual) {
      const portraitVisible = setStatusImage(
        root.querySelector('[data-field="portrait"]'),
        character.visual?.portraits?.[portraitIndex],
        `${character.name}立绘`,
      );
      root.classList.toggle('has-portrait', portraitVisible);
      root.classList.toggle('custom-has-portrait', portraitVisible);
      const hasBackdrop = portraitVisible || root.classList.contains('has-custom-bg');
      setStatusUiToggleVisibility(root, hasBackdrop);
      if (!hasBackdrop && root.dataset.uiVisible === 'false') setStatusUiVisible(root, true);
    }
    set('monogram', statusMonogram(character.name));
    set('characterRoles', character.roles.length ? character.roles.join(' / ') : (character.isPlayer ? '玩家' : '角色'));
    const genderBadge = pane.querySelector('[data-field="characterGender"]');
    if (genderBadge) {
      genderBadge.hidden = character.isPlayer || !character.gender;
      genderBadge.textContent = character.gender ? `性别：${character.gender}` : '';
    }
    const charSubtitleNode = pane.querySelector('[data-field="characterSubtitle"]');
    if (charSubtitleNode) {
      const charSubText = statusText(character.subtitle || character.title, '');
      charSubtitleNode.textContent = charSubText;
      charSubtitleNode.hidden = !charSubText;
    }
    renderCharacterFormSwitcher(pane, character, isHistorical);
    clearEquippedChipBadges(pane);
    const affection = pane.querySelector('[data-field="characterAffection"]');
    if (affection) affection.textContent = character.isPlayer ? '--' : String(character.affection);
    const affectionEditBtn = pane.querySelector('[data-xbw-micro-edit="affection"]');
    if (affectionEditBtn) {
      affectionEditBtn.dataset.roleId = character.id;
      affectionEditBtn.hidden = isHistorical || character.isPlayer;
    }
    const relationshipStage = pane.querySelector('[data-field="characterRelationshipStage"]');
    if (relationshipStage) {
      relationshipStage.textContent = character.isPlayer
        ? '玩家不记录关系阶段'
        : (character.relationshipStage || affectionStageFor(character.affection).name);
    }
    const combatSection = pane.querySelector('[data-field="combatSection"]');
    if (combatSection) combatSection.hidden = character.isPlayer;
    if (character.isPlayer) {
      set('combatPower', '', '');
      set('affinity', '', '');
    } else {
      set('combatPower', character.combatPower);
      set('affinity', normalizeAffinityStatus(character.affinity));
    }
    const thoughtSection = pane.querySelector('[data-field="thoughtSection"]');
    const innerThought = pane.querySelector('[data-field="innerThought"]');
    if (thoughtSection) thoughtSection.hidden = character.isPlayer;
    if (innerThought) {
      const thoughtText = character.isPlayer
        ? '玩家角色不记录心里话'
        : character.innerThought || '本轮心里话尚未更新';
      innerThought.textContent = thoughtText;
    }
    const presence = pane.querySelector('[data-field="presence"]');
    if (presence) {
      presence.textContent = character.presence ? '当前在场' : '当前不在场';
      presence.classList.toggle('is-on', character.presence);
    }
    const intimacy = pane.querySelector('[data-field="intimacy"]');
    if (intimacy) {
      intimacy.textContent = character.intimacy ? '性爱进行中' : '非性爱状态';
      intimacy.classList.toggle('is-hot', character.intimacy);
    }
    renderCharacterTrustDesireBar(pane, character, state, { isHistorical });
    renderStatusMetrics(pane, character);
    set('outfitAppearance', character.outfit?.外貌);
    set('outfitTop', character.outfit?.上装);
    set('outfitBottom', character.outfit?.下装);
    set('outfitAccessory', character.outfit?.饰品);
    set('outfitOther', character.outfit?.其他);
    const carriedEl = pane.querySelector('[data-field="carriedItems"]');
    if (carriedEl) {
      const carriedHeading = carriedEl.closest('.xbw-status-section, .custom-xbw-status-section')?.querySelector('h4');
      if (carriedHeading && carriedHeading.textContent !== '资金与背包') carriedHeading.textContent = '资金与背包';
      renderWalletAndBackpackWidget(carriedEl, character, state, {
        showLedger: false,
        bagFilter: modelOptions.bagFilter,
        isHistorical,
      });
    }
    set('sexExperience', character.privateProfile?.性爱经验);
    set('persistentMarks', normalizePersistentMarks(character.privateProfile?.持久痕迹), '');
    renderStatusLogs(pane, character.sexLogs, character.privateProfile?._总高潮次数, {
      characterId: character.id,
      isHistorical,
    });
    if (!isHistorical) {
      $$(root, '[data-xbw-micro-edit="location"], [data-xbw-micro-edit="time"]').forEach(btn => { btn.hidden = false; });
    } else {
      $$(root, '[data-xbw-micro-edit="location"], [data-xbw-micro-edit="time"]').forEach(btn => { btn.hidden = true; });
    }

    setRoot('version', world.小版本);
    setRoot('chapter', `${world.章节号 || '--'} · ${world.章节名 || '--'}`);
    setRoot('storyLocation', resolveWorldLocation(world, '未记录'));
    setRoot('storyTime', normalizeStoryTime(world.时间点));
    setRoot('storyMode', world.模式 || '主线');
    setRoot('goal', plot.长期目标 || character.goal);
    const setPlot = (field, summaryField, id) => {
      const value = statusText(id, '');
      if (!value) {
        setRoot(field, '未设置');
        setRoot(summaryField, '', '');
        return;
      }
      const entry = plotEntryCache.get(value);
      if (entry?.title) {
        setRoot(field, `${value} · ${entry.title}`);
        setRoot(summaryField, entry.summary || '', '');
        return;
      }
      setRoot(field, value);
      setRoot(summaryField, '', '');
    };
    setPlot('event', 'eventSummary', plot.当前事件);
    setPlot('node', 'nodeSummary', plot.当前节点);
    setPlot('nextNode', 'nextNodeSummary', plot.下一节点);
    setPlot('lastEvent', 'lastEventSummary', plot.上一事件);
    const chapterReady = isChapterReadyToAdvance(state);
    const baseExitCondition = resolvePlotExitCondition(state);
    const readyReason = statusText(plot.章节推进依据, '');
    const currentWorkId = resolveWorkId(world.作品ID || world.大版本);
    const currentChapNo = Math.max(1, Math.min(chapterCount(currentWorkId), Number(world.章节号) || 1));
    setRoot(
      'exitCondition',
      chapterReady
        ? `【已达标 · 可推进至第 ${currentChapNo + 1} 章】${readyReason ? `${readyReason}｜` : ''}${baseExitCondition}`
        : baseExitCondition,
    );
    renderChapterReadyBanner(root, state, { isHistorical });
    const triggerRows = Object.entries(plot.剧情触发器 ?? {})
      .map(([id, rawEntry]) => ({ id, ...(rawEntry ?? {}) }))
      .sort((left, right) => {
        const rank = entry => {
          const status = statusText(entry.状态, '');
          if (status === '倒计时中') return 0;
          if (status === '已挂起') return 1;
          if (status === '怀孕中') return 2;
          if (status === '已触发' || status === '已分娩') return 3;
          return 4;
        };
        const rankDelta = rank(left) - rank(right);
        if (rankDelta) return rankDelta;
        return statusText(left.目标时间, left.id).localeCompare(statusText(right.目标时间, right.id));
      })
      .map(entry => {
        const type = statusText(entry.类型, '倒计时');
        const status = statusText(entry.状态, type === '怀孕' ? '怀孕中' : '倒计时中');
        const detailParts = [
          entry.内容 ? `内容：${statusText(entry.内容, '')}` : '',
          entry.倒计时 ? `倒计时：${statusText(entry.倒计时, '')}` : '',
          entry.目标时间 ? `目标时间：${statusText(entry.目标时间, '')}` : '',
          entry.相关角色 ? `相关角色：${statusText(entry.相关角色, '')}` : '',
          entry.挂起原因 ? `挂起原因：${statusText(entry.挂起原因, '')}` : '',
          entry.恢复条件 ? `恢复条件：${statusText(entry.恢复条件, '')}` : '',
          entry.怀孕阶段 ? `怀孕阶段：${statusText(entry.怀孕阶段, '')}` : '',
          entry.预计分娩 ? `预计分娩：${statusText(entry.预计分娩, '')}` : '',
          entry.孩子父亲 ? `孩子父亲：${statusText(entry.孩子父亲, '')}` : '',
          entry.备注 ? `备注：${statusText(entry.备注, '')}` : '',
        ].filter(Boolean);
        return {
          name: statusText(entry.标题, entry.id),
          detail: detailParts.join('；') || '尚未记录触发器详情',
          meta: `${type} · ${status}`,
        };
      });
    renderStatusList(root, 'storyTriggers', triggerRows, '当前没有剧情触发器');
    renderStatusList(
      root,
      'worldlineChanges',
      Object.entries(state.世界线?.已发生世界线变化 ?? {}).map(([id, detail]) => ({ name: id, detail: statusText(detail, ''), meta: '' })),
      '当前没有世界线变化记录',
    );

    const allCharacters = buildCharacterModels(state);
    renderStatusList(
      root,
      'relationshipList',
      allCharacters.filter(item => !item.isPlayer).map(item => ({
        name: item.name,
        detail: [...item.relationshipTags, ...item.roles].filter(Boolean).join(' · ') || item.subtitle,
        meta: item.desireLocked
          ? `好感 ${item.affection}(${item.relationshipStage}) · 信任 ${item.trust}(${item.trustStage})`
          : `好感 ${item.affection}(${item.relationshipStage}) · 信任 ${item.trust} · 情欲 ${item.desire}`,
      })),
      '尚无已记录关系',
    );
    renderStatusList(
      root,
      'presentThoughts',
      allCharacters
        .filter(item => !item.isPlayer && item.presence)
        .map(item => ({
          name: item.name,
          detail: item.innerThought || '本轮心里话尚未更新',
          meta: `${item.relationshipStage} · ${item.roles.slice(0, 1).join('') || '在场'}`,
        })),
      '当前没有在场非玩家角色',
    );
    const knownInformationRows = character.isPlayer
      ? []
      : [{
        name: '对玩家态度',
        detail: character.currentAttitude || '尚未记录对玩家态度',
        meta: '',
      }];
    knownInformationRows.push(
      ...Object.entries(character.knownInformation ?? {})
        .map(([id, detail]) => ({ name: id, detail: statusText(detail, ''), meta: '' })),
    );
    renderStatusList(root, 'knownInformation', knownInformationRows, '当前角色没有已知信息记录');

    const abilityRows = Object.entries(ability.能力条目 ?? {}).map(([id, item]) => ({
      name: id,
      detail: [item?.说明, item?.现实作用, item?.使用条件, item?.当前损耗].map(value => statusText(value, '')).filter(Boolean).join(' · '),
      meta: '',
    }));
    const activeLimits = trueKeys(ability.当前限制);
    if (activeLimits.length) {
      abilityRows.push({ name: '当前限制', detail: activeLimits.join('、'), meta: '' });
    }
    renderStatusList(root, 'abilityList', abilityRows, '暂无能力记录');
    renderStatusList(
      root,
      'actionItems',
      character.isPlayer ? character.carriedItems.map(item => ({ name: item.name, detail: item.detail, meta: item.meta })) : character.carriedItems,
      '暂无可用于现实行动的工具或条件',
    );
  }

  function clearFloorDeferTimers() {
    if (floorDeferHardTimer) {
      try { HOST.clearTimeout(floorDeferHardTimer); } catch {}
      floorDeferHardTimer = null;
    }
    if (floorDeferGraceTimer) {
      try { HOST.clearTimeout(floorDeferGraceTimer); } catch {}
      floorDeferGraceTimer = null;
    }
  }

  function advanceTurnDecayHooks() {
    if (typeof tickTransPromptTurn === 'function') {
      try { tickTransPromptTurn(); } catch {}
    }
    if (typeof tickWorldbookStickyQueue === 'function') {
      try { tickWorldbookStickyQueue(); } catch {}
    }
  }

  function releaseFloorDefer({ reason = 'manual', flush = true } = {}) {
    clearFloorDeferTimers();
    const hadDeferred = isFloorDeferred || floorDeferPendingDom || Boolean(floorDeferPendingStat);
    const pendingStat = floorDeferPendingStat;
    const shouldTickTurn = floorDeferTurnArmed && reason !== 'chat-changed' && reason !== 'unload' && reason !== 'generation-stopped';
    isFloorDeferred = false;
    floorDeferGenEnded = false;
    floorDeferMvuUpdated = false;
    floorDeferPendingDom = false;
    floorDeferPendingStat = null;
    floorDeferTurnArmed = false;
    floorDeferStartedAt = 0;
    if (shouldTickTurn) advanceTurnDecayHooks();
    if (flush && hadDeferred) {
      renderStatusBars(pendingStat || null, { replaceCache: true, bypassDefer: true });
      scheduleStatusRefresh([120], null, { replaceCache: Boolean(pendingStat), bypassDefer: true });
    }
    return { released: hadDeferred, reason };
  }

  function beginFloorDefer(options = null) {
    if (options && Number.isFinite(Number(options.hardTimeoutMs)) && Number(options.hardTimeoutMs) >= 10) {
      floorDeferHardTimeoutMs = Math.trunc(Number(options.hardTimeoutMs));
    }
    if (options && Number.isFinite(Number(options.postGenGraceMs)) && Number(options.postGenGraceMs) >= 5) {
      floorDeferPostGenGraceMs = Math.trunc(Number(options.postGenGraceMs));
    }
    clearFloorDeferTimers();
    isFloorDeferred = true;
    floorDeferGenEnded = false;
    floorDeferMvuUpdated = false;
    floorDeferStartedAt = Date.now();
    floorDeferPendingDom = false;
    floorDeferPendingStat = null;
    floorDeferTurnArmed = true;
    floorDeferHardTimer = HOST.setTimeout(() => {
      releaseFloorDefer({ reason: 'hard-timeout', flush: true });
    }, floorDeferHardTimeoutMs);
    return getFloorDeferState();
  }

  function markFloorDeferGenEnded() {
    if (!isFloorDeferred) {
      if (floorDeferTurnArmed) {
        floorDeferTurnArmed = false;
        advanceTurnDecayHooks();
      }
      return getFloorDeferState();
    }
    floorDeferGenEnded = true;
    if (floorDeferMvuUpdated) {
      releaseFloorDefer({ reason: 'gen-and-mvu-settled', flush: true });
      return getFloorDeferState();
    }
    if (floorDeferGraceTimer) {
      try { HOST.clearTimeout(floorDeferGraceTimer); } catch {}
    }
    floorDeferGraceTimer = HOST.setTimeout(() => {
      releaseFloorDefer({ reason: 'post-gen-grace', flush: true });
    }, floorDeferPostGenGraceMs);
    return getFloorDeferState();
  }

  function markFloorDeferMvuUpdated(liveStat = null) {
    if (liveStat && typeof liveStat === 'object') floorDeferPendingStat = liveStat;
    if (!isFloorDeferred) return false;
    floorDeferMvuUpdated = true;
    if (floorDeferGenEnded) {
      releaseFloorDefer({ reason: 'mvu-after-gen', flush: true });
      return true;
    }
    return false;
  }

  function getFloorDeferState() {
    return {
      isFloorDeferred,
      floorDeferGenEnded,
      floorDeferMvuUpdated,
      floorDeferPendingDom,
      floorDeferStartedAt,
      hardTimeoutMs: floorDeferHardTimeoutMs,
      postGenGraceMs: floorDeferPostGenGraceMs,
    };
  }

  function ensureStatusBarInLatestReply() {
    if (isFloorDeferred) {
      floorDeferPendingDom = true;
      return;
    }
    const replies = $$(DOC, '.mes[is_user="false"] .mes_text');
    const latest = replies.at(-1);
    if (!latest) return;
    if (latest.querySelector(STATUS_ROOT_SELECTOR)) return;
    const walker = DOC.createTreeWalker(latest, 4);
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    textNodes.forEach(node => {
      if (node.nodeValue?.includes('StatusPlaceHolderImpl')) {
        node.nodeValue = node.nodeValue.replace(/<StatusPlaceHolderImpl\/>/g, '').trim();
      }
    });
    latest.append(createStatusBar());
  }

  function hasMeaningfulStatusState(state) {
    if (!state || typeof state !== 'object') return false;
    return Boolean(
      String(state.身份?.姓名 ?? '').trim()
      || Object.keys(state.角色状态 ?? {}).length,
    );
  }

  function mergeStatusState(base, incoming) {
    if (!base || typeof base !== 'object') return cloneStatusState(incoming);
    if (!incoming || typeof incoming !== 'object') return cloneStatusState(base);
    const merged = cloneStatusState(base) ?? {};
    Object.entries(incoming).forEach(([key, value]) => {
      if (value === undefined) return;
      if (
        value
        && typeof value === 'object'
        && !Array.isArray(value)
        && merged[key]
        && typeof merged[key] === 'object'
        && !Array.isArray(merged[key])
      ) {
        merged[key] = mergeStatusState(merged[key], value);
        return;
      }
      merged[key] = cloneStatusState(value);
    });
    return merged;
  }

  function currentChatKey() {
    const context = liveContext();
    const metadata = context?.chatMetadata ?? context?.chat_metadata;
    const character = getCharData('current')
      ?? context?.characters?.[Number(context?.characterId)]
      ?? {};
    const avatar = statusText(character.avatar, '');
    const chatId = statusText(
      metadata?.chat_id
        || metadata?.chatId
        || metadata?.file_name
        || metadata?.fileName
        || context?.chatId
        || context?.chat_id
        || context?.getCurrentChatId?.(),
      '',
    );
    if (chatId) return `chat:${avatar}:${chatId}`;

    const identity = metadata && typeof metadata === 'object' && Object.keys(metadata).length
      ? metadata
      : context?.chat;
    if (identity && typeof identity === 'object') {
      const existing = chatIdentityKeys.get(identity);
      if (existing) return existing;
      const generated = `session:${avatar || 'unknown'}:${++chatIdentitySequence}`;
      chatIdentityKeys.set(identity, generated);
      return generated;
    }

    if (!fallbackChatKey) fallbackChatKey = `fallback:${avatar || 'unknown'}:${++chatIdentitySequence}`;
    return fallbackChatKey;
  }

  function currentStatusView() {
    const chatKey = currentChatKey();
    const stored = statusViewByChat.get(chatKey);
    const rawTab = stored?.activeTab ?? statusActiveTab;
    const activeTab = normalizePrimaryStatusTab(rawTab);
    const rawSubtab = stored?.roleSubtab
      ?? ((rawTab === 'bonds' || rawTab === 'actions') ? rawTab : statusRoleSubtab);
    return {
      activeTab,
      roleSubtab: normalizeRoleSubtab(rawSubtab),
      characterId: statusText(stored?.characterId ?? statusSelectedCharacterId, ''),
    };
  }

  function rememberStatusView(patch = {}) {
    const current = currentStatusView();
    const rawPatchTab = patch.activeTab;
    let nextTab = rawPatchTab !== undefined
      ? normalizePrimaryStatusTab(rawPatchTab)
      : current.activeTab;
    let nextSubtab = patch.roleSubtab !== undefined
      ? normalizeRoleSubtab(patch.roleSubtab)
      : current.roleSubtab;
    if (rawPatchTab === 'bonds' || rawPatchTab === 'actions') {
      nextTab = 'status';
      nextSubtab = rawPatchTab;
    }
    const next = {
      activeTab: nextTab,
      roleSubtab: nextSubtab,
      characterId: patch.characterId !== undefined
        ? statusText(patch.characterId, '')
        : current.characterId,
    };
    statusActiveTab = next.activeTab;
    statusRoleSubtab = next.roleSubtab;
    statusSelectedCharacterId = next.characterId;
    statusViewByChat.set(currentChatKey(), next);
    return next;
  }

  function lastKnownStatusState() {
    const chatKey = currentChatKey();
    const cached = statusStateByChat.get(chatKey)
      ?? (lastStatusChatKey === chatKey ? lastStatusState : null);
    return cached ? cloneStatusState(cached) : null;
  }

  function cloneStatusState(state) {
    if (!state || typeof state !== 'object') return state;
    try {
      const clone = HOST.structuredClone ?? globalThis.structuredClone;
      return clone ? clone(state) : JSON.parse(JSON.stringify(state));
    } catch {
      try {
        return JSON.parse(JSON.stringify(state));
      } catch {
        return state;
      }
    }
  }

  function rememberStatusState(state) {
    const snapshot = sanitizePlayerMirrorRoleRecords(state);
    const chatKey = currentChatKey();
    lastStatusState = snapshot;
    lastStatusChatKey = chatKey;
    statusStateByChat.set(chatKey, snapshot);
  }

  function resetStatusRoot(root, options = null) {
    const isHistorical = options?.isHistorical === true || isHistoricalStatusRoot(root);
    const view = isHistorical ? getRootViewState(root, true) : currentStatusView();
    root.dataset.xbwHistorical = isHistorical ? 'true' : 'false';
    root.dataset.characterId = view.characterId;
    root.dataset.activeTab = view.activeTab;
    applyRoleSubtabVisibility(root, view.roleSubtab);
    delete root.dataset.xbwFloorSwipe;
    clearStatusFieldCollection(root, {
      leafDefaults: {
        name: '状态尚未初始化',
        location: '未记录地点',
        time: '时间未知',
        monogram: '?',
      },
      skipFields: new Set(['uiToggleLabel', 'phoneUnreadBadge', 'actionOptionsCount']),
    });
    clearPortraitPrevLayer(root.querySelector('[data-field="portraitStage"]'));
    const optionsWrap = root.querySelector('[data-field="optionsPillWrap"]');
    if (optionsWrap) optionsWrap.hidden = true;
    const optionsPill = root.querySelector('[data-xbw-status-action="open-options-drawer"]');
    if (optionsPill) optionsPill.hidden = true;
    const invPane = root.querySelector('[data-xbw-pane="inventory"]');
    if (invPane) {
      invPane.replaceChildren();
      delete invPane.dataset.xbwInvShellSig;
    }
    syncPhoneUnreadBadges(root);
    root.classList.remove('has-portrait', 'custom-has-portrait', 'has-custom-bg', 'custom-has-custom-bg');
    applyStatusWorkTheme(root, 'hub');
    setStatusUiToggleVisibility(root, false);
    if (root.dataset.uiVisible === 'false') {
      if (isHistorical) view.uiVisible = true;
      setStatusUiVisible(root, true);
    }
  }

  function needsCharacterProfileHealing(state) {
    const roles = state?.角色状态;
    if (!roles || typeof roles !== 'object' || Array.isArray(roles)) return false;
    return Object.entries(roles).some(([id, record]) => {
      if (id === PLAYER_CHARACTER_ID || !record || typeof record !== 'object' || Array.isArray(record)) return false;
      const body = record.身体资料 && typeof record.身体资料 === 'object' ? record.身体资料 : {};
      const outfit = record.外观与衣着 && typeof record.外观与衣着 === 'object' ? record.外观与衣着 : {};
      if (migrateCoreCrystalProfile(body, outfit).changed) return true;
      const currentCore = safeText(body.核心水晶).trim();
      if (currentCore.length > 40) {
        const profile = characterProfileFor(id, record.显示名, record.名称);
        const nextCore = safeText(profile?.body?.核心水晶).trim();
        if (!profile || (nextCore && nextCore.length <= 36 && currentCore !== nextCore)) return true;
      }
      if (!hasUsefulGenderValue(record.性别)) {
        const profile = characterProfileFor(id, record.显示名, record.名称);
        if (hasUsefulGenderValue(profile?.gender)) return true;
      }
      if (!record.已知信息?.来源世界 && !isUnavailableRole(record) && arrivalSource(id, state.世界)) return true;
      if (record.初始装备已载入 !== true && !hasAnyItemContent(record)) {
        const profile = characterProfileFor(id, record.显示名, record.名称);
        if (profile?.starterLoadout) return true;
      }
      return false;
    });
  }

  function maybeScheduleProfileAutoHeal(state) {
    if (!hasMeaningfulStatusState(state) || !needsCharacterProfileHealing(state)) return;
    const key = `${currentChatKey()}#${statusChatEpoch}`;
    const attempts = profileAutoHealAttempts.get(key) || 0;
    if (attempts >= 2) return;
    profileAutoHealAttempts.set(key, attempts + 1);
    refreshCharacterProfiles(characterProfileCache.size === 0).catch(() => {});
  }

  function scheduleProfileRefresh(delays = [0, 350, 1200], forceFirst = true) {
    if (profileRefreshTimer) HOST.clearTimeout(profileRefreshTimer);
    const queue = [...new Set(delays.map(delay => Math.max(0, Number(delay) || 0)))];
    const epoch = statusChatEpoch;
    const run = index => {
      if (epoch !== statusChatEpoch) {
        profileRefreshTimer = null;
        return;
      }
      syncCustomVisualConfigFromHost({ mirrorIfNewer: true })
        .catch(() => {})
        .finally(() => refreshCharacterProfiles(forceFirst && index === 0).finally(() => {
          if (epoch !== statusChatEpoch) return;
          refreshStatusBars();
          if (index + 1 < queue.length) {
            profileRefreshTimer = HOST.setTimeout(() => run(index + 1), queue[index + 1]);
          } else {
            profileRefreshTimer = null;
          }
        }));
    };
    run(0);
  }

  let isRenderingStatusBars = false;
  let statusLazyObserver = null;
  let statusRafId = null;
  let domObserverDebounceTimer = null;
  let autoSwitchDebounceTimer = null;
  const characterModelsCache = new Map();

  function clearCharacterModelsCache() {
    characterModelsCache.clear();
  }

  function cachedModelsForState(state, stateSig, forceRender = false) {
    if (!state) return null;
    if (!forceRender && characterModelsCache.has(stateSig)) {
      return characterModelsCache.get(stateSig);
    }
    const models = buildCharacterModels(state);
    if (characterModelsCache.size >= 24) {
      const oldestKey = characterModelsCache.keys().next().value;
      if (oldestKey !== undefined) characterModelsCache.delete(oldestKey);
    }
    characterModelsCache.set(stateSig, models);
    return models;
  }

  function computeStatusStateSignature(state, visualRev = statusVisualRevision) {
    if (!state || typeof state !== 'object') return 'empty';
    try {
      return `${JSON.stringify(state)}|v:${visualRev}|p:${characterProfileFingerprint}`;
    } catch {
      return `fallback:${Date.now()}:${visualRev}`;
    }
  }

  function statusRootFloorIndex(root) {
    const mesEl = root?.closest?.('.mes[mesid]') || root?.closest?.('.mes');
    const raw = mesEl?.getAttribute?.('mesid') ?? mesEl?.dataset?.mesid ?? '';
    if (raw === null || raw === undefined || String(raw).trim() === '') return null;
    const num = Number(raw);
    return Number.isInteger(num) && num >= 0 ? num : null;
  }

  function isMeaningfulHostMvuSlot(slot) {
    return Boolean(
      slot?.stat_data
      && typeof slot.stat_data === 'object'
      && slot.__xbwFallback !== true
      && hasMeaningfulStatusState(slot.stat_data),
    );
  }

  function findLatestMvuFloorIndex(messages) {
    if (!Array.isArray(messages)) return -1;
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (!messages[i] || messages[i].is_system) continue;
      const direct = readHostMessageMvu(messages[i]);
      if (isMeaningfulHostMvuSlot(direct)) return i;
    }
    return -1;
  }

  function resolveStatusFloorSnapshot(messages, floorIdx) {
    if (!Array.isArray(messages) || !Number.isInteger(floorIdx) || floorIdx < 0) {
      return { state: null, sourceFloorIdx: null, swipeId: null };
    }
    const maxIdx = Math.min(floorIdx, messages.length - 1);
    for (let i = maxIdx; i >= 0; i -= 1) {
      const msg = messages[i];
      if (!msg || msg.is_system) continue;
      const direct = readHostMessageMvu(msg);
      if (isMeaningfulHostMvuSlot(direct)) {
        return {
          state: sanitizePlayerMirrorRoleRecords(cloneStatusState(direct.stat_data)),
          sourceFloorIdx: i,
          swipeId: Number(msg.swipe_id ?? 0),
        };
      }
    }
    return { state: null, sourceFloorIdx: null, swipeId: null };
  }

  function buildLatestStatusContext(overrideState = null, { replaceCache = false } = {}) {
    const context = liveContext();
    const messages = Array.isArray(context?.chat) ? context.chat : [];
    const foundMvu = findMvuData();
    let latestMvuFloorIdx = findLatestMvuFloorIndex(messages);
    if (latestMvuFloorIdx < 0 && foundMvu?.option?.type === 'message' && Number.isInteger(foundMvu.option.message_id)) {
      latestMvuFloorIdx = foundMvu.option.message_id;
    }
    const liveState = sanitizePlayerMirrorRoleRecords(overrideState || foundMvu?.data?.stat_data);
    const cachedState = replaceCache && hasMeaningfulStatusState(liveState)
      ? null
      : sanitizePlayerMirrorRoleRecords(lastKnownStatusState());
    const mergedState = hasMeaningfulStatusState(liveState)
      ? (cachedState ? mergeStatusState(cachedState, liveState) : liveState)
      : cachedState;
    const latestState = sanitizePlayerMirrorRoleRecords(mergedState);
    return {
      messages,
      latestMvuFloorIdx,
      liveState,
      latestState,
    };
  }

  function resolveStatusStateForRoot(root, latestCtx = null) {
    const ctxInfo = latestCtx || buildLatestStatusContext();
    const floorIdx = statusRootFloorIndex(root);
    const isHistorical = Boolean(
      Number.isInteger(floorIdx)
      && ctxInfo.latestMvuFloorIdx >= 0
      && floorIdx < ctxInfo.latestMvuFloorIdx,
    );
    if (isHistorical) {
      const snap = resolveStatusFloorSnapshot(ctxInfo.messages, floorIdx);
      const msg = ctxInfo.messages[floorIdx];
      const swipeId = msg ? Number(msg.swipe_id ?? 0) : snap.swipeId;
      return {
        isHistorical: true,
        floorIdx,
        sourceFloorIdx: snap.sourceFloorIdx,
        swipeId,
        state: snap.state,
        liveState: null,
      };
    }
    const msg = Number.isInteger(floorIdx) ? ctxInfo.messages[floorIdx] : null;
    return {
      isHistorical: false,
      floorIdx,
      sourceFloorIdx: ctxInfo.latestMvuFloorIdx >= 0 ? ctxInfo.latestMvuFloorIdx : null,
      swipeId: msg ? Number(msg.swipe_id ?? 0) : null,
      state: ctxInfo.latestState,
      liveState: ctxInfo.liveState,
    };
  }

  function ensureStatusLazyObserver() {
    if (statusLazyObserver || typeof HOST.IntersectionObserver !== 'function') return statusLazyObserver;
    statusLazyObserver = new HOST.IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const root = entry.target;
        if (root?.dataset?.xbwStale === '1') {
          delete root.dataset.xbwStale;
          renderStatusBars(null, { targetRoot: root });
        }
      });
    }, { rootMargin: '160px 0px' });
    return statusLazyObserver;
  }

  function renderStatusBars(overrideState = null, options = null) {
    const targetRoot = options?.targetRoot ?? null;
    const forceRender = options?.forceRender === true;
    const replaceCache = options?.replaceCache === true;
    const bypassDefer = options?.bypassDefer === true || forceRender || Boolean(targetRoot);
    if (isFloorDeferred && !bypassDefer) {
      floorDeferPendingDom = true;
      return;
    }
    isRenderingStatusBars = true;
    try {
      if (!targetRoot) ensureStatusBarInLatestReply();
      const allRoots = targetRoot ? [targetRoot] : $$(DOC, STATUS_ROOT_SELECTOR);
      if (!allRoots.length) return;
      const latestCtx = buildLatestStatusContext(overrideState, { replaceCache });
      const storedLatestView = currentStatusView();
      const lazyObserver = !targetRoot && allRoots.length > 2 ? ensureStatusLazyObserver() : null;
      let latestSideEffectsDone = false;
      let prewarmChars = null;

      allRoots.forEach((root, index) => {
        const resolution = resolveStatusStateForRoot(root, latestCtx);
        const isHistorical = resolution.isHistorical;
        const expectedHistoricalAttr = isHistorical ? 'true' : 'false';
        const floorSwipeKey = `${resolution.floorIdx ?? ''}:${resolution.swipeId ?? ''}:${resolution.sourceFloorIdx ?? ''}`;
        const isLazySkipped = !targetRoot
          && index < allRoots.length - 2
          && !forceRender
          && Boolean(root.dataset.xbwRenderSig)
          && root.dataset.xbwHistorical === expectedHistoricalAttr
          && root.dataset.xbwFloorSwipe === floorSwipeKey;
        if (isLazySkipped) {
          root.dataset.xbwStale = '1';
          lazyObserver?.observe(root);
          return;
        }
        root.dataset.xbwHistorical = expectedHistoricalAttr;
        root.dataset.xbwFloorSwipe = floorSwipeKey;
        const viewState = getRootViewState(root, isHistorical);
        ensureStatusLayout(root, viewState);

        if (!isHistorical && !latestSideEffectsDone) {
          latestSideEffectsDone = true;
          if (!overrideState && !targetRoot && hasMeaningfulStatusState(latestCtx.liveState)) {
            maybeScheduleProfileAutoHeal(latestCtx.liveState);
          }
          if (hasMeaningfulStatusState(resolution.state)) {
            syncAiDrivenFormChanges(resolution.state, null, { source: 'status-render', commitIfNeeded: true });
            rememberStatusState(resolution.state);
            maybeNotifyChapterExitReady(resolution.state);
          }
        }

        const state = resolution.state;
        if (!state) {
          delete root.dataset.xbwRenderSig;
          resetStatusRoot(root, { isHistorical });
          return;
        }

        const stateSig = computeStatusStateSignature(state, viewState.visualRevision);
        const characters = cachedModelsForState(state, stateSig, forceRender);
        if (!isHistorical || !prewarmChars) prewarmChars = characters;
        const playerCharacter = characters ? (characters.find(c => c.isPlayer) ?? characters[0]) : null;
        const teamCharacters = characters ? characters.filter(c => !c.isPlayer) : [];
        const requestedCharacterId = root.dataset.characterId
          || (isHistorical ? viewState.characterId : storedLatestView.characterId);
        const selected = teamCharacters.find(character => character.id === requestedCharacterId)
          ?? teamCharacters.find(character => character.aliases?.includes(requestedCharacterId))
          ?? teamCharacters[0]
          ?? null;
        const selectedId = selected?.id || '';
        root.dataset.characterId = selectedId;
        viewState.characterId = selectedId;
        const rawRequestedTab = root.dataset.activeTab || (isHistorical ? viewState.activeTab : storedLatestView.activeTab);
        const activeTab = normalizePrimaryStatusTab(rawRequestedTab);
        const rawRequestedSubtab = root.dataset.roleSubtab
          || ((rawRequestedTab === 'bonds' || rawRequestedTab === 'actions') ? rawRequestedTab : '')
          || (isHistorical ? viewState.roleSubtab : storedLatestView.roleSubtab);
        const activeRoleSubtab = normalizeRoleSubtab(rawRequestedSubtab);
        root.dataset.activeTab = activeTab;
        root.dataset.roleSubtab = activeRoleSubtab;
        viewState.activeTab = activeTab;
        viewState.roleSubtab = activeRoleSubtab;
        if (!isHistorical) {
          rememberStatusView({ activeTab, roleSubtab: activeRoleSubtab, characterId: selectedId });
        }

        const renderSig = `h:${expectedHistoricalAttr}|f:${floorSwipeKey}|${stateSig}|t:${activeTab}|rs:${activeRoleSubtab}|c:${selectedId}|b:${viewState.bagFilter}|o:${viewState.inventoryOwnerId}|st:${viewState.invSubtab}|tf:${viewState.invTypeFilter}|sk:${viewState.invSelectedKey}|sq:${viewState.invSearch}|sr:${viewState.starredItems.size}|u:${viewState.uiVisible ? 1 : 0}|k:${viewState.collapsed ? 1 : 0}`;
        if (!forceRender && root.dataset.xbwRenderSig === renderSig) {
          delete root.dataset.xbwStale;
          if (!isHistorical) renderActionOptionsPill(root, latestCtx, { isHistorical: false });
          syncPhoneUnreadBadges(root);
          applyPortraitHeightToRoots(root);
          return;
        }
        root.dataset.xbwRenderSig = renderSig;
        delete root.dataset.xbwStale;

        const world = state.世界 ?? {};
        const locationText = resolveWorldLocation(world, '未记录地点');
        const timeText = normalizeStoryTime(world.时间点, '时间未知');
        const modeText = statusText(world.模式, '主线');

        renderStatusRail(root, teamCharacters, selectedId);
        const location = root.querySelector('[data-field="location"]');
        if (location && location.textContent !== locationText) {
          location.textContent = locationText;
          location.setAttribute('title', locationText);
        }
        const time = root.querySelector('[data-field="time"]');
        if (time && time.textContent !== timeText) time.textContent = timeText;
        const mode = root.querySelector('[data-field="mode"]');
        if (mode && mode.textContent !== modeText) mode.textContent = modeText;
        $$(root, '[data-xbw-tab]').forEach(button => {
          const active = button.dataset.xbwTab === activeTab;
          button.classList.toggle('is-active', active);
          button.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        $$(root, '[data-xbw-pane]').forEach(pane => {
          pane.hidden = pane.dataset.xbwPane !== activeTab;
        });
        applyRoleSubtabVisibility(root, activeRoleSubtab);
        applyStatusWorkTheme(root, world);
        renderStatusBackground(root);
        const globalCharacter = activeTab === 'player' || !selected ? playerCharacter : selected;
        renderStatusPlayer(root, state, playerCharacter, {
          globalVisual: globalCharacter === playerCharacter,
          bagFilter: viewState.bagFilter,
          isHistorical,
          visualIndexMap: viewState.visualIndexMap,
        });
        renderStatusCharacter(root, state, selected, 'status', {
          globalVisual: globalCharacter === selected,
          bagFilter: viewState.bagFilter,
          isHistorical,
          visualIndexMap: viewState.visualIndexMap,
        });
        renderStatusInventoryPane(root, state, characters, {
          viewState,
          isHistorical,
        });
        renderActionOptionsPill(root, latestCtx, { isHistorical });
        applyPortraitHeightToRoots(root);
        syncStatusUiHiddenHeight(root);
      });
      syncPhoneUnreadBadges();
      if (floatHudEnabled) renderFloatingStatusHud(latestCtx.latestState);
      if (wbMonitorEnabled && typeof renderWorldbookFloatMonitor === 'function') {
        renderWorldbookFloatMonitor(latestCtx.latestState);
      }
      if (prewarmChars) scheduleStatusMediaPrewarm(prewarmChars);
    } finally {
      isRenderingStatusBars = false;
    }
  }

  function refreshStatusBars(overrideState = null, options = null) {
    return renderStatusBars(overrideState, options);
  }

  function scheduleStatusRefresh(delays = [80, 600], overrideState = null, options = null) {
    if (statusRefreshTimer) HOST.clearTimeout(statusRefreshTimer);
    if (statusRafId && typeof HOST.cancelAnimationFrame === 'function') {
      HOST.cancelAnimationFrame(statusRafId);
      statusRafId = null;
    }
    const queue = [...new Set(delays.map(delay => Math.max(0, Number(delay) || 0)))];
    const epoch = statusChatEpoch;
    const run = index => {
      if (epoch !== statusChatEpoch) {
        statusRefreshTimer = null;
        return;
      }
      const invoke = () => {
        statusRafId = null;
        if (epoch !== statusChatEpoch) return;
        if (isFloorDeferred && !options?.targetRoot && !options?.forceRender && !options?.bypassDefer) {
          floorDeferPendingDom = true;
          statusRefreshTimer = null;
          return;
        }
        refreshStatusBars(overrideState, options);
        if (index + 1 < queue.length) {
          statusRefreshTimer = HOST.setTimeout(() => run(index + 1), queue[index + 1]);
        } else {
          statusRefreshTimer = null;
        }
      };
      if (queue[index] === 0 && typeof HOST.requestAnimationFrame === 'function') {
        statusRafId = HOST.requestAnimationFrame(invoke);
      } else {
        invoke();
      }
    };
    if (queue[0] > 0) {
      statusRefreshTimer = HOST.setTimeout(() => run(0), queue[0]);
    } else {
      run(0);
    }
  }

  function installStatusDomObserver() {
    if (
      statusDomObserver
      || typeof HOST.MutationObserver !== 'function'
      || !DOC.body
    ) {
      return;
    }
    const targetNode = DOC.getElementById('chat') || DOC.body;
    statusDomObserver = new HOST.MutationObserver(records => {
      if (isRenderingStatusBars) return;
      if (isFloorDeferred) {
        floorDeferPendingDom = true;
        return;
      }
      let needsRefresh = false;
      for (let i = 0; i < records.length && !needsRefresh; i += 1) {
        const record = records[i];
        if (record.type !== 'childList') continue;
        const added = record.addedNodes;
        for (let j = 0; j < added.length; j += 1) {
          const node = added[j];
          if (node?.nodeType !== 1) continue;
          if (
            node.matches?.(STATUS_ROOT_SELECTOR)
            || node.matches?.('.mes_text, .mes[is_user="false"]')
            || node.querySelector?.(STATUS_ROOT_SELECTOR)
          ) {
            needsRefresh = true;
            break;
          }
        }
      }
      if (!needsRefresh) return;
      if (domObserverDebounceTimer) HOST.clearTimeout(domObserverDebounceTimer);
      domObserverDebounceTimer = HOST.setTimeout(() => {
        domObserverDebounceTimer = null;
        scheduleStatusRefresh([0]);
      }, 140);
    });
    statusDomObserver.observe(targetNode, { childList: true, subtree: true });
  }

  let regexChangeRecoveryHandler = null;

  function installRegexChangeRecovery() {
    if (typeof HOST.addEventListener !== 'function') return;
    if (regexChangeRecoveryHandler && typeof HOST.removeEventListener === 'function') {
      try { HOST.removeEventListener('luker:regex-runtime-scripts-changed', regexChangeRecoveryHandler); } catch {}
    }
    regexChangeRecoveryHandler = () => {
      [0, 180, 650, 1500].forEach(delay => {
        HOST.setTimeout(() => {
          ensureStatusBarInLatestReply();
          refreshStatusBars();
        }, delay);
      });
    };
    HOST.addEventListener('luker:regex-runtime-scripts-changed', regexChangeRecoveryHandler);
  }

  function plotBackupStorageKey() {
    return `${PLOT_BACKUP_STORAGE_PREFIX}${currentChatKey()}`;
  }

  function transPromptStorageKey() {
    return `${TRANS_PROMPT_STORAGE_PREFIX}${currentChatKey()}`;
  }

  function loadPlotBackupContext() {
    const ctx = liveContext();
    const meta = ctx?.chatMetadata ?? ctx?.chat_metadata;
    let raw = null;
    if (meta && meta[PLOT_BACKUP_META_KEY] && typeof meta[PLOT_BACKUP_META_KEY] === 'object') {
      raw = meta[PLOT_BACKUP_META_KEY];
    } else {
      try {
        const text = HOST.localStorage?.getItem?.(plotBackupStorageKey());
        if (text) raw = JSON.parse(text);
      } catch {}
    }
    if (!raw || typeof raw !== 'object' || !raw.world || !raw.plot) return null;
    return raw;
  }

  function savePlotBackupContext(snapshot) {
    const ctx = liveContext();
    const meta = ctx?.chatMetadata ?? ctx?.chat_metadata;
    if (snapshot) {
      if (meta && typeof meta === 'object') {
        meta[PLOT_BACKUP_META_KEY] = snapshot;
        try { ctx?.saveMetadataDebounced?.(); } catch {}
      }
      try { HOST.localStorage?.setItem?.(plotBackupStorageKey(), JSON.stringify(snapshot)); } catch {}
    } else {
      if (meta && typeof meta === 'object') {
        delete meta[PLOT_BACKUP_META_KEY];
        try { ctx?.saveMetadataDebounced?.(); } catch {}
      }
      try { HOST.localStorage?.removeItem?.(plotBackupStorageKey()); } catch {}
    }
    return snapshot;
  }

  function clearPlotBackupContext() {
    savePlotBackupContext(null);
  }

  function createPlotBackupSnapshot(state) {
    const world = state?.世界 ?? {};
    const plot = state?.剧情状态 ?? {};
    const control = state?.控制 ?? {};
    const workId = resolveWorkId(world.作品ID || world.大版本);
    const chapter = Math.max(1, Math.min(chapterCount(workId), Number(world.章节号) || 1));
    const snapshot = {
      savedAt: Date.now(),
      workId,
      workName: workConfig(workId).name,
      chapter,
      chapterTitle: statusText(world.章节名, chapterName(workId, chapter)),
      world: cloneStatusState(world),
      plot: cloneStatusState(plot),
      control: {
        跨作品启用: control.跨作品启用 !== false,
        自由探索模式: control.自由探索模式 === true,
        后日谈模式: control.后日谈模式 === true,
      },
      wbCtrl: loadWorldbookCtrlState(),
    };
    return savePlotBackupContext(snapshot);
  }

  function loadTransPromptState() {
    const ctx = liveContext();
    const meta = ctx?.chatMetadata ?? ctx?.chat_metadata;
    let raw = null;
    if (meta && meta[TRANS_PROMPT_META_KEY] && typeof meta[TRANS_PROMPT_META_KEY] === 'object') {
      raw = meta[TRANS_PROMPT_META_KEY];
    } else {
      try {
        const text = HOST.localStorage?.getItem?.(transPromptStorageKey());
        if (text) raw = JSON.parse(text);
      } catch {}
    }
    if (!raw || typeof raw !== 'object' || Number(raw.remainingTurns) <= 0 || !safeText(raw.content).trim()) {
      return null;
    }
    return raw;
  }

  function saveTransPromptState(nextState) {
    const ctx = liveContext();
    const meta = ctx?.chatMetadata ?? ctx?.chat_metadata;
    if (nextState && Number(nextState.remainingTurns) > 0) {
      if (meta && typeof meta === 'object') {
        meta[TRANS_PROMPT_META_KEY] = nextState;
        try { ctx?.saveMetadataDebounced?.(); } catch {}
      }
      try { HOST.localStorage?.setItem?.(transPromptStorageKey(), JSON.stringify(nextState)); } catch {}
    } else {
      if (meta && typeof meta === 'object') {
        delete meta[TRANS_PROMPT_META_KEY];
        try { ctx?.saveMetadataDebounced?.(); } catch {}
      }
      try { HOST.localStorage?.removeItem?.(transPromptStorageKey()); } catch {}
    }
    return nextState;
  }

  function resolvePromptInjectApi() {
    const inj = typeof injectPrompts === 'function' ? injectPrompts : HOST.TavernHelper?.injectPrompts;
    const uninj = typeof uninjectPrompts === 'function' ? uninjectPrompts : HOST.TavernHelper?.uninjectPrompts;
    const ctx = liveContext();
    return {
      inject: typeof inj === 'function' ? inj : null,
      uninject: typeof uninj === 'function' ? uninj : null,
      setExtensionPrompt: typeof ctx?.setExtensionPrompt === 'function' ? ctx.setExtensionPrompt.bind(ctx) : null,
    };
  }

  function syncTransPromptInjection(overrideState = undefined) {
    const tp = overrideState === undefined ? loadTransPromptState() : overrideState;
    const api = resolvePromptInjectApi();
    if (tp && Number(tp.remainingTurns) > 0 && safeText(tp.content).trim()) {
      const text = `${safeText(tp.content).trim()}（过渡倒计时：剩余 ${tp.remainingTurns} 轮）`;
      if (api.inject) {
        try {
          api.inject([{
            id: TRANS_PROMPT_INJECT_ID,
            position: 'in_chat',
            depth: 1,
            role: 'system',
            content: text,
            should_scan: false,
          }]);
        } catch {}
      }
      if (api.setExtensionPrompt) {
        try { api.setExtensionPrompt(TRANS_PROMPT_INJECT_ID, text, 1, 1); } catch {}
      }
      return { active: true, remainingTurns: Number(tp.remainingTurns), content: text };
    }
    if (api.uninject) {
      try { api.uninject([TRANS_PROMPT_INJECT_ID]); } catch {}
    }
    if (api.setExtensionPrompt) {
      try { api.setExtensionPrompt(TRANS_PROMPT_INJECT_ID, '', 1, 0); } catch {}
    }
    return { active: false, remainingTurns: 0, content: '' };
  }

  function activateTransPrompt({ fromWorkName, fromChapter, fromChapterTitle, toWorkName, toChapter, toChapterTitle, turns = 3 }) {
    const safeTurns = Math.max(2, Math.min(3, Math.trunc(Number(turns) || 3)));
    const fromLabel = `${fromWorkName}·第${fromChapter}章（${fromChapterTitle}）`;
    const toLabel = `${toWorkName}·第${toChapter}章（${toChapterTitle}）`;
    const nextState = {
      fromLabel,
      toLabel,
      remainingTurns: safeTurns,
      content: `[系统过渡提示 · _trans_prompt] 剧情刚从「${fromLabel}」切换/推进至「${toLabel}」。请在接下来 2–3 轮内自然承接前情余韵，平滑交代地点转换、随行同伴立场与时间流逝，避免生硬断点；倒计时结束后恢复正常叙事。`,
      createdAt: Date.now(),
    };
    saveTransPromptState(nextState);
    return syncTransPromptInjection(nextState);
  }

  function tickTransPromptTurn() {
    const tp = loadTransPromptState();
    if (!tp) {
      syncTransPromptInjection(null);
      return { active: false, remainingTurns: 0, expired: false };
    }
    const nextTurns = Math.max(0, Math.trunc(Number(tp.remainingTurns) || 0) - 1);
    if (nextTurns <= 0) {
      saveTransPromptState(null);
      syncTransPromptInjection(null);
      return { active: false, remainingTurns: 0, expired: true };
    }
    const updated = { ...tp, remainingTurns: nextTurns };
    saveTransPromptState(updated);
    syncTransPromptInjection(updated);
    return { active: true, remainingTurns: nextTurns, expired: false };
  }

  function getPlotSafetyState() {
    const backup = loadPlotBackupContext();
    const trans = loadTransPromptState();
    return {
      hasBackup: Boolean(backup),
      backup: backup ? {
        savedAt: backup.savedAt,
        workId: backup.workId,
        workName: backup.workName,
        chapter: backup.chapter,
        chapterTitle: backup.chapterTitle,
      } : null,
      transPrompt: trans ? {
        active: true,
        remainingTurns: Number(trans.remainingTurns) || 0,
        fromLabel: trans.fromLabel || '',
        toLabel: trans.toLabel || '',
        content: trans.content || '',
      } : { active: false, remainingTurns: 0 },
    };
  }

  async function undoLastPlotJump() {
    if (isFreeWorld(currentState())) return { ok: false, reason: '自由模式没有主线章节，不能跳章或回退。' };
    const backup = loadPlotBackupContext();
    if (!backup) return { ok: false, reason: '当前没有可撤销的跳转安全备份。' };
    await updateMvu(data => {
      if (backup.world && typeof backup.world === 'object') {
        data.stat_data.世界 = cloneStatusState(backup.world);
      }
      if (backup.plot && typeof backup.plot === 'object') {
        data.stat_data.剧情状态 = cloneStatusState(backup.plot);
      }
      data.stat_data.控制 ??= {};
      if (backup.control && typeof backup.control === 'object') {
        if (backup.control.跨作品启用 !== undefined) data.stat_data.控制.跨作品启用 = backup.control.跨作品启用;
        if (backup.control.自由探索模式 !== undefined) data.stat_data.控制.自由探索模式 = backup.control.自由探索模式;
        if (backup.control.后日谈模式 !== undefined) data.stat_data.控制.后日谈模式 = backup.control.后日谈模式;
      }
    }, { source: 'undo-plot-jump' });
    if (backup.wbCtrl) saveWorldbookCtrlState(backup.wbCtrl);
    saveTransPromptState(null);
    syncTransPromptInjection(null);
    clearPlotBackupContext();
    try { await autoSwitchWorldbook(true); } catch {}
    lastStatusState = null;
    statusStateByChat.delete(currentChatKey());
    clearCharacterModelsCache();
    refreshStatusBars(null, { replaceCache: true, forceRender: true });
    return {
      ok: true,
      restoredWorkId: backup.workId,
      restoredChapter: backup.chapter,
      restoredTitle: backup.chapterTitle,
    };
  }

  async function performPlotJump({ targetWorkId, targetChapter, eventText = '', nodeText = '', nextText = '' } = {}) {
    if (isFreeWorld(currentState())) return { ok: false, reason: '自由模式没有主线章节，不能跳章或回退。' };
    const state = currentState();
    const world = state.世界 ?? {};
    const currentWorkId = resolveWorkId(world.作品ID || world.大版本);
    const currentChapter = Math.max(1, Math.min(chapterCount(currentWorkId), Number(world.章节号) || 1));
    const resolvedWork = resolveWorkId(targetWorkId || currentWorkId);
    const resolvedChapter = Math.max(1, Math.min(chapterCount(resolvedWork), Math.trunc(Number(targetChapter) || 1)));
    const sameWork = resolvedWork === currentWorkId;
    if (sameWork && resolvedChapter < currentChapter) {
      return { ok: false, reason: '同一作品内只允许向前修正，不能跳回较早章节。' };
    }
    const targetConfig = workConfig(resolvedWork);
    const targetChapterName = chapterName(resolvedWork, resolvedChapter);
    const prefix = targetConfig.code;
    const defaultEvent = storyId(prefix, resolvedChapter, 'E01');
    const defaultNode = isSandboxChapterWork(resolvedWork)
      ? `第 ${resolvedChapter} 章开局阶段`
      : storyId(prefix, resolvedChapter, 'N01');

    const backup = createPlotBackupSnapshot(state);
    await updateMvu(data => {
      const nextWorld = data.stat_data.世界;
      const nextPlot = data.stat_data.剧情状态;
      const previousEvent = safeText(nextPlot.当前事件);
      const previousNode = safeText(nextPlot.当前节点);
      nextWorld.作品ID = resolvedWork;
      nextWorld.大版本 = targetConfig.name;
      nextWorld.小版本 = targetConfig.version;
      nextWorld.章节号 = resolvedChapter;
      nextWorld.章节名 = targetChapterName;
      nextWorld.地点 = {
        id: `${prefix.toLowerCase()}-chapter-${String(resolvedChapter).padStart(2, '0')}`,
        显示名: chapterDefaultLocation(resolvedWork, resolvedChapter),
      };
      data.stat_data.控制 ??= {};
      data.stat_data.控制.跨作品启用 = true;
      if (sameWork) {
        nextPlot.上一事件 = previousEvent || nextPlot.上一事件 || '';
        nextPlot.上一节点 = previousNode || nextPlot.上一节点 || '';
      } else {
        nextPlot.上一事件 = '';
        nextPlot.上一节点 = '';
      }
      nextPlot.当前事件 = safeText(eventText).trim() || defaultEvent;
      nextPlot.当前节点 = safeText(nodeText).trim() || defaultNode;
      nextPlot.下一节点 = safeText(nextText).trim();
      nextPlot.长期目标 = `推进第 ${resolvedChapter} 章：${targetChapterName}`;
      nextPlot.章节可推进 = false;
      nextPlot.章节推进依据 = '';
      const nextExit = resolveChapterExitCondition(data.stat_data);
      if (nextExit) nextPlot.终止条件 = nextExit;
    }, { source: 'plot-jump' });
    activateTransPrompt({
      fromWorkName: backup.workName,
      fromChapter: backup.chapter,
      fromChapterTitle: backup.chapterTitle,
      toWorkName: targetConfig.name,
      toChapter: resolvedChapter,
      toChapterTitle: targetChapterName,
      turns: 3,
    });
    try { await autoSwitchWorldbook(true); } catch {}
    lastStatusState = null;
    statusStateByChat.delete(currentChatKey());
    clearCharacterModelsCache();
    refreshStatusBars(null, { replaceCache: true, forceRender: true });
    return { ok: true, sameWork, workId: resolvedWork, chapter: resolvedChapter, chapterTitle: targetChapterName };
  }

  async function advancePlotChapter() {
    if (isFreeWorld(currentState())) return { ok: false, reason: '自由模式没有主线章节，不能跳章或回退。' };
    const state = currentState();
    const world = state.世界 ?? {};
    const currentWorkId = resolveWorkId(world.作品ID || world.大版本);
    const currentChapter = Math.max(1, Math.min(chapterCount(currentWorkId), Number(world.章节号) || 1));
    const totalChapters = chapterCount(currentWorkId);
    const chapterNo = Math.min(totalChapters, currentChapter + 1);
    if (chapterNo === currentChapter) {
      return { ok: false, reason: '当前作品已经到达最后一章。' };
    }
    const title = chapterName(currentWorkId, chapterNo);
    const prefix = workConfig(currentWorkId).code;
    const backup = createPlotBackupSnapshot(state);
    await updateMvu(data => {
      data.stat_data.世界.章节号 = chapterNo;
      data.stat_data.世界.章节名 = title;
      data.stat_data.世界.地点 = {
        id: `${prefix.toLowerCase()}-chapter-${String(chapterNo).padStart(2, '0')}`,
        显示名: chapterDefaultLocation(currentWorkId, chapterNo),
      };
      data.stat_data.剧情状态.长期目标 = `推进第 ${chapterNo} 章：${title}`;
      data.stat_data.剧情状态.上一节点 = data.stat_data.剧情状态.当前节点 || '';
      data.stat_data.剧情状态.当前节点 = isSandboxChapterWork(currentWorkId)
        ? `第 ${chapterNo} 章开局阶段`
        : storyId(prefix, chapterNo, 'N01');
      data.stat_data.剧情状态.下一节点 = isSandboxChapterWork(currentWorkId)
        ? storyId(prefix, chapterNo, 'E02')
        : '';
      data.stat_data.剧情状态.上一事件 = data.stat_data.剧情状态.当前事件 || '';
      data.stat_data.剧情状态.当前事件 = storyId(prefix, chapterNo, 'E01');
      data.stat_data.剧情状态.章节可推进 = false;
      data.stat_data.剧情状态.章节推进依据 = '';
      const nextExit = resolveChapterExitCondition(data.stat_data);
      if (nextExit) data.stat_data.剧情状态.终止条件 = nextExit;
    }, { source: 'plot-advance' });
    activateTransPrompt({
      fromWorkName: backup.workName,
      fromChapter: backup.chapter,
      fromChapterTitle: backup.chapterTitle,
      toWorkName: workConfig(currentWorkId).name,
      toChapter: chapterNo,
      toChapterTitle: title,
      turns: 3,
    });
    try { await autoSwitchWorldbook(true); } catch {}
    lastStatusState = null;
    statusStateByChat.delete(currentChatKey());
    clearCharacterModelsCache();
    refreshStatusBars(null, { replaceCache: true, forceRender: true });
    return { ok: true, workId: currentWorkId, chapter: chapterNo, chapterTitle: title };
  }

  function openPlotConsole() {
    if (isFreeWorld(currentState())) {
      openOverlay('自由模式 · 时空隧道', '这里记录还未登场的人。接触或发现线索后，可在角色状态里继续查看。', body => {
        const state = currentState();
        const roles = Object.values(state.角色状态 || {});
        const spots = Object.entries(state.控制?.散落地点 || {}).filter(([id]) => !state.角色状态?.[id]);
        const summary = DOC.createElement('div');
        summary.className = 'xbw-stat-grid';
        summary.append(statCard('落脚世界', workConfig(resolveWorkId(state.世界?.作品ID)).name),
          statCard('当前在场', String(roles.filter(r => r?.当前在场).length)),
          statCard('散落各地', String(spots.length)));
        body.append(summary);
        const hint = DOC.createElement('p');
        hint.textContent = '世界会沿你做出的选择发展。这里没有规定的推章路线。各地的落点是开局线索，角色本人并不知晓这份名单。';
        body.append(hint);
        const groups = new Map();
        for (const [id, site] of spots) {
          if (!groups.has(site)) groups.set(site, []);
          groups.get(site).push(eraDisplayName(id, characterProfileFor(id)?.name || id, state));
        }
        for (const [site, names] of groups) {
          const entry = DOC.createElement('details');
          const label = DOC.createElement('summary');
          label.textContent = site.split('-').join(' · ') + '（' + names.length + '）';
          const list = DOC.createElement('p');
          list.textContent = names.join('、');
          entry.append(label, list);
          body.append(entry);
        }
      });
      return;
    }

    openOverlay('剧情控制台', '跳转前自动保存 _backupContext 安全备份（可一键撤销），并注入 3 轮平滑过渡提示窗。', body => {
      const state = currentState();
      const world = state.世界 ?? {};
      const plot = state.剧情状态 ?? {};
      const control = state.控制 ?? {};
      const currentWorkId = resolveWorkId(world.作品ID || world.大版本);
      const currentChapter = Math.max(1, Math.min(chapterCount(currentWorkId), Number(world.章节号) || 1));
      const safety = getPlotSafetyState();
      const summary = DOC.createElement('div');
      summary.className = 'xbw-stat-grid';
      summary.append(
        statCard('当前作品', workConfig(currentWorkId).name, true),
        statCard('版本', workConfig(currentWorkId).version, true),
        statCard('章节', `${currentChapter} · ${chapterName(currentWorkId, currentChapter)}`, true),
        statCard('模式', world.模式 || '主线'),
        statCard('自由探索', control.自由探索模式 ? '开启' : '关闭'),
        statCard('后日谈', control.后日谈模式 ? '开启' : '关闭'),
        statCard('世界线', worldlineModeLabel(state)),
        statCard('跨作品', state.控制?.跨作品启用 === false ? '关闭' : '开启'),
      );

      if (safety.hasBackup) {
        const undoBanner = DOC.createElement('div');
        undoBanner.className = 'xbw-plot-undo-banner';
        const info = DOC.createElement('div');
        const infoStrong = DOC.createElement('strong');
        infoStrong.textContent = `安全备份可撤销：${safety.backup.workName} · 第 ${safety.backup.chapter} 章`;
        const infoSub = DOC.createElement('small');
        infoSub.textContent = `${safety.backup.chapterTitle}（恢复跳转前世界线、章节与世界书控制快照）`;
        info.append(infoStrong, ' · ', infoSub);
        const btnWrap = DOC.createElement('div');
        btnWrap.style.display = 'flex';
        btnWrap.style.gap = '6px';
        btnWrap.style.alignItems = 'center';
        const helpBtn = DOC.createElement('button');
        helpBtn.type = 'button';
        helpBtn.className = 'xbw-help-btn';
        helpBtn.textContent = '?';
        helpBtn.setAttribute('aria-label', '说明：安全备份与过渡窗');
        helpBtn.addEventListener('click', ev => {
          ev.stopPropagation();
          openHelpPopover('trans-prompt', helpBtn);
        });
        const undoBtn = makeButton('一键撤销上次跳转', 'undo-jump', 'xbw-primary');
        undoBtn.addEventListener('click', async () => {
          if (!await confirmAction('撤销上次跳转', `确认将状态回退至「${safety.backup.workName} · 第 ${safety.backup.chapter} 章」并撤回过渡提示窗？`)) return;
          const res = await undoLastPlotJump();
          if (res?.ok) {
            HOST.toastr?.success?.(`已回退至 ${res.restoredTitle}`);
            openPlotConsole();
          } else {
            HOST.toastr?.warning?.(res?.reason || '撤销失败');
          }
        });
        btnWrap.append(helpBtn, undoBtn);
        undoBanner.append(info, btnWrap);
        body.append(undoBanner);
      }

      if (safety.transPrompt.active) {
        const transBanner = DOC.createElement('div');
        transBanner.className = 'xbw-plot-trans-banner';
        const tInfo = DOC.createElement('div');
        const tStrong = DOC.createElement('strong');
        tStrong.textContent = `✨ 平滑过渡提示窗（_trans_prompt）激活中 · 剩余 ${safety.transPrompt.remainingTurns} 轮`;
        const tSub = DOC.createElement('small');
        tSub.textContent = `${safety.transPrompt.fromLabel} → ${safety.transPrompt.toLabel}`;
        tInfo.append(tStrong, ' · ', tSub);
        const clearTransBtn = makeButton('立即结束过渡', 'clear-trans', 'xbw-secondary');
        clearTransBtn.addEventListener('click', () => {
          saveTransPromptState(null);
          syncTransPromptInjection(null);
          openPlotConsole();
        });
        transBanner.append(tInfo, clearTransBtn);
        body.append(transBanner);
      }

      const detail = DOC.createElement('div');
      detail.className = 'xbw-console-panel';
      [
        ['长期目标', plot.长期目标],
        ['当前事件', plot.当前事件],
        ['上一事件', plot.上一事件],
        ['当前节点', plot.当前节点],
        ['下一节点', plot.下一节点],
        ['上一节点', plot.上一节点],
        ['终止条件', resolvePlotExitCondition(state)],
      ].forEach(([label, value]) => {
        const row = DOC.createElement('div');
        row.className = 'xbw-console-line';
        const key = DOC.createElement('span');
        key.textContent = label;
        const val = DOC.createElement('strong');
        val.textContent = value || '未设置';
        row.append(key, val);
        detail.append(row);
      });

      const controls = DOC.createElement('div');
      controls.className = 'xbw-console-controls';
      const work = DOC.createElement('select');
      Object.values(WORKS).forEach(config => {
        const option = DOC.createElement('option');
        option.value = config.id;
        option.textContent = config.name;
        option.selected = config.id === currentWorkId;
        work.append(option);
      });
      const chapter = DOC.createElement('select');
      const populateChapters = selectedWorkId => {
        chapter.replaceChildren();
        workConfig(selectedWorkId).chapters.forEach(([name], index) => {
          const option = DOC.createElement('option');
          option.value = String(index + 1);
          option.textContent = `${index + 1}. ${name}`;
          option.selected = selectedWorkId === currentWorkId && index + 1 === currentChapter;
          chapter.append(option);
        });
      };
      populateChapters(currentWorkId);
      work.addEventListener('change', () => populateChapters(resolveWorkId(work.value)));

      const eventInput = DOC.createElement('input');
      eventInput.value = plot.当前事件 || '';
      eventInput.placeholder = '当前事件锚点 ID 或原创事件摘要';
      const nodeInput = DOC.createElement('input');
      nodeInput.value = plot.当前节点 || '';
      nodeInput.placeholder = '当前阶段描述或节点 ID';
      const nextInput = DOC.createElement('input');
      nextInput.value = plot.下一节点 || '';
      nextInput.placeholder = '下一步动向或节点 ID';

      const jump = makeButton('确认跳转', 'jump', 'xbw-danger');
      jump.addEventListener('click', async () => {
        const targetWorkId = resolveWorkId(work.value);
        const targetChapter = Number(chapter.value);
        const sameWork = targetWorkId === currentWorkId;
        if (sameWork && targetChapter < currentChapter) {
          HOST.toastr?.warning?.('同一作品内只允许向前修正，不能跳回较早章节。');
          return;
        }
        const targetConfig = workConfig(targetWorkId);
        const targetChapterName = chapterName(targetWorkId, targetChapter);
        const confirmation = sameWork
          ? `将章节从 ${currentChapter} 修正到 ${targetChapter}：${targetChapterName}？跳转前会自动保存可撤销快照并注入 3 轮平滑过渡提示。`
          : `从“${workConfig(currentWorkId).name}”切换到“${targetConfig.name}”第 ${targetChapter} 章：${targetChapterName}？跳转前会自动保存可撤销快照并注入 3 轮平滑过渡提示。`;
        if (!await confirmAction(sameWork ? '确认强制跳转' : '确认跨作品跳转', confirmation)) return;
        const res = await performPlotJump({
          targetWorkId,
          targetChapter,
          eventText: eventInput.value,
          nodeText: nodeInput.value,
          nextText: nextInput.value,
        });
        if (!res?.ok) {
          HOST.toastr?.warning?.(res?.reason || '跳转失败');
          return;
        }
        closeOverlay();
        HOST.toastr?.success?.(sameWork ? '剧情已修正（已保存撤销快照并激活 3 轮过渡窗）。' : '已切换作品（已保存撤销快照并激活 3 轮过渡窗）。');
      });

      const advance = makeButton('推进至下一章', 'advance', isChapterReadyToAdvance(state) ? 'xbw-primary' : '');
      advance.addEventListener('click', async () => {
        const totalChapters = chapterCount(currentWorkId);
        const chapterNo = Math.min(totalChapters, currentChapter + 1);
        if (chapterNo === currentChapter) {
          HOST.toastr?.warning?.('当前作品已经到达最后一章。');
          return;
        }
        const title = chapterName(currentWorkId, chapterNo);
        if (!await confirmAction('确认推进章节', `推进至第 ${chapterNo} 章：${title}？（将生成撤销快照并开启 3 轮平滑过渡窗）`)) return;
        const res = await advancePlotChapter();
        if (!res?.ok) {
          HOST.toastr?.warning?.(res?.reason || '推进失败');
          return;
        }
        closeOverlay();
        HOST.toastr?.success?.(`已推进至第 ${chapterNo} 章（已开启 3 轮平滑过渡窗）。`);
      });

      const free = makeButton(control.自由探索模式 ? '关闭自由探索' : '开启自由探索', 'free');
      free.addEventListener('click', async () => {
        await updateMvu(data => {
          data.stat_data.控制.自由探索模式 = !data.stat_data.控制.自由探索模式;
          data.stat_data.世界.模式 = syncWorldMode(data.stat_data.控制, data.stat_data.控制.自由探索模式 ? '自由探索' : '');
        });
        await autoSwitchWorldbook(true);
        closeOverlay();
      });

      const postgame = makeButton(control.后日谈模式 ? '关闭后日谈' : '开启后日谈', 'postgame', control.后日谈模式 ? '' : 'xbw-secondary');
      postgame.addEventListener('click', async () => {
        if (!control.后日谈模式 && currentChapter < 2) {
          HOST.toastr?.warning?.('至少完成一个章节后才解锁后日谈。');
          return;
        }
        await updateMvu(data => {
          data.stat_data.控制.后日谈模式 = !data.stat_data.控制.后日谈模式;
          data.stat_data.世界.模式 = syncWorldMode(data.stat_data.控制, data.stat_data.控制.后日谈模式 ? '后日谈' : '');
        });
        await autoSwitchWorldbook(true);
        closeOverlay();
      });

      const nonHumanDesireBtn = makeButton(
        control.兽形情欲启用 ? '兽形/非人情欲：已开启' : '兽形/非人情欲：已关闭',
        'nonhuman-desire',
        control.兽形情欲启用 ? '' : 'xbw-secondary',
      );
      nonHumanDesireBtn.addEventListener('click', async () => {
        await toggleNonHumanDesireSetting();
        openPlotConsole();
      });

      controls.append(work, chapter, eventInput, nodeInput, nextInput, advance, jump, free, postgame, nonHumanDesireBtn);
      if (isChapterReadyToAdvance(state)) {
        const readyBanner = DOC.createElement('div');
        readyBanner.className = 'xbw-chapter-ready-banner';
        const titleEl = DOC.createElement('strong');
        titleEl.textContent = `✓ 第 ${currentChapter} 章终止条件已达成，可推进至第 ${currentChapter + 1} 章（${chapterName(currentWorkId, currentChapter + 1)}）`;
        const reasonEl = DOC.createElement('small');
        reasonEl.textContent = statusText(plot.章节推进依据, '当前章节核心目标与收束均已成立，确认后点下方「推进至下一章」即可切换下一章世界书。');
        readyBanner.append(titleEl, reasonEl);
        body.append(readyBanner);
      }
      body.append(summary, detail, controls);
    });
  }

  function getBoundWorldbookName() {
    try {
      return safeText(getCharWorldbookNames('current')?.primary).trim();
    } catch {
      return '';
    }
  }

  function worldbookEntryList(value) {
    if (Array.isArray(value)) return value;
    if (Array.isArray(value?.entries)) return value.entries;
    if (value?.entries && typeof value.entries === 'object') return Object.values(value.entries);
    if (value && typeof value === 'object') return Object.values(value);
    return [];
  }

  function worldbookStringList(value) {
    return worldbookEntryList(value).map(item => safeText(item).trim()).filter(Boolean);
  }

  function worldbookFingerprint(value) {
    const entries = worldbookEntryList(value).map(entry => ({
      comment: safeText(entry?.comment ?? entry?.name).trim(),
      content: safeText(entry?.content),
      keys: worldbookStringList(entry?.keys ?? entry?.key ?? entry?.strategy?.keys),
      secondaryKeys: worldbookStringList(entry?.secondary_keys ?? entry?.keysecondary ?? entry?.strategy?.keys_secondary?.keys),
      constant: Boolean(entry?.constant ?? entry?.strategy?.type === 'constant'),
      selective: Boolean(entry?.selective ?? entry?.strategy?.type === 'selective'),
      insertionOrder: Number(entry?.insertion_order ?? entry?.order ?? entry?.position?.order) || 0,
    })).sort((left, right) => (
      left.insertionOrder - right.insertionOrder
      || left.comment.localeCompare(right.comment, 'zh-CN')
    ));
    return JSON.stringify(entries);
  }

  let pendingWorldbook = null;

  function ensureBoundWorldbook() {
    if (!pendingWorldbook) {
      pendingWorldbook = prepareBoundWorldbook().finally(() => { pendingWorldbook = null; });
    }
    return pendingWorldbook;
  }

  async function prepareBoundWorldbook() {
    worldbookApiError = '';
    const context = liveContext();
    try {
      const character = getCharData('current');
      const book = character?.data?.character_book;
      if (!book?.entries?.length) return '';
      const name = safeText(book.name || character.name || 'XenobladeWorld').trim() || 'XenobladeWorld';
      const binding = getCharWorldbookNames('current');
      const bound = safeText(binding.primary).trim();
      const names = getWorldbookNames();
      if (!Array.isArray(names) || typeof getWorldbook !== 'function') throw new Error('世界书列表或读取接口不可用。');
      if (bound && !names.includes(bound) && bound !== name) throw new Error('当前绑定的世界书暂时不可用，已保留绑定。');
      const stillHere = () => {
        const next = getCharWorldbookNames('current');
        if (liveContext()?.characterId !== context?.characterId || getCharData('current')?.avatar !== character.avatar
          || safeText(next.primary).trim() !== bound) throw new Error('角色或世界书绑定已切换，已取消操作。');
        return next;
      };
      if (names.includes(bound || name)) {
        const existing = await getWorldbook(bound || name);
        if (!existing || typeof existing !== 'object') throw new Error('无法读取现有世界书。');
        stillHere();
        if (bound) return bound;
        if (worldbookFingerprint(existing) !== worldbookFingerprint(book.entries)) {
          throw new Error('发现内容不同的同名世界书，已保留原书。请确认后手动绑定。');
        }
      } else {
        if (typeof context?.convertCharacterBook !== 'function' || typeof context?.saveWorldInfo !== 'function') {
          throw new Error('缺少内嵌世界书转换或保存接口。');
        }
        if (!bound && typeof rebindCharWorldbooks !== 'function') throw new Error('绑定角色世界书接口不可用。');
        const data = context.convertCharacterBook(book);
        if (!worldbookEntryList(data?.entries).length) throw new Error('内嵌世界书转换失败。');
        // Only a confirmed fresh, still empty book may receive the embedded data.
        const created = typeof createWorldbook === 'function'
          ? await createWorldbook(name)
          : await context.createWorldBook?.(name, { interactive: false });
        if (created !== true) throw new Error('未确认新建成功，已停止写入。');
        await context.updateWorldInfoList?.();
        if (!getWorldbookNames().includes(name)) throw new Error('新建的世界书尚未出现在列表中。');
        const empty = await getWorldbook(name);
        if (!Array.isArray(empty) || empty.length) throw new Error('新建世界书无法确认是空书，已停止写入。');
        stillHere();
        await context.saveWorldInfo(name, data, true, { refreshEditor: true });
        invalidateWorldbookCache();
        await context.updateWorldInfoList?.();
      }
      const latest = stillHere();
      if (!bound) {
        await rebindCharWorldbooks('current', { primary: name, additional: [...(latest.additional ?? [])] });
      }
      if (getBoundWorldbookName() !== name) throw new Error('未确认新世界书绑定成功。');
      if (typeof updateWorldbookWith === 'function') await autoSwitchWorldbook(true);
      return name;
    } catch (error) {
      worldbookApiError = '世界书初始化已停止。' + safeText(error?.message || error);
      console.warn('[Xenoblade world]', worldbookApiError);
      return '';
    }
  }

  async function resolveWorldbookName() {
    return getBoundWorldbookName();
  }

  let worldbookReadCache = { name: '', entries: null, at: 0 };
  const WORLDBOOK_READ_CACHE_TTL_MS = 2500;

  function invalidateWorldbookCache() {
    worldbookReadCache = { name: '', entries: null, at: 0 };
  }

  async function readWorldbookCached(name, force = false) {
    if (!name || typeof getWorldbook !== 'function') return [];
    const now = Date.now();
    if (
      !force
      && worldbookReadCache.name === name
      && Array.isArray(worldbookReadCache.entries)
      && (now - worldbookReadCache.at) < WORLDBOOK_READ_CACHE_TTL_MS
    ) {
      return worldbookReadCache.entries;
    }
    const entries = worldbookEntryList(await getWorldbook(name));
    worldbookReadCache = { name, entries, at: Date.now() };
    return entries;
  }

  function entryName(entry) {
    return safeText(
      entry?.comment
      || entry?.name
      || entry?.key?.[0]
      || entry?.keys?.[0]
      || entry?.strategy?.keys?.[0],
    ).trim();
  }

  function stripWorldbookXmlWrapper(content) {
    const text = safeText(content).replace(/\r\n?/g, '\n');
    const lines = text.split('\n');
    while (lines.length && !lines[0].trim()) lines.shift();
    if (lines.length && /^<[A-Za-z0-9_\u4e00-\u9fa5][^>\n]*>$/.test(lines[0].trim())) {
      lines.shift();
    }
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    if (lines.length && /^<\/[A-Za-z0-9_\u4e00-\u9fa5][^>\n]*>$/.test(lines[lines.length - 1].trim())) {
      lines.pop();
    }
    return lines.join('\n');
  }

  function stripWorldbookStageTable(content) {
    const text = stripWorldbookXmlWrapper(content);
    const lines = text.split('\n');
    const kept = [];
    let skipping = false;
    let stageIndent = 0;
    for (const line of lines) {
      const trimmed = line.trim();
      const indent = (line.match(/^(\s*)/)?.[1] || '').length;
      if (!skipping) {
        const stageStart = line.match(/^([ \t]*)阶段差异(?:表)?[：:]\s*(.*)$/);
        if (stageStart) {
          skipping = true;
          stageIndent = stageStart[1].length;
          continue;
        }
        kept.push(line);
      } else {
        if (!trimmed || trimmed.startsWith('#') || indent > stageIndent) {
          continue;
        }
        skipping = false;
        kept.push(line);
      }
    }
    return kept.join('\n');
  }

  function nameMeta(name) {
    const cleanName = safeText(name).trim();
    if (/^\[本体\]\[(?:变量|剧情)\]/.test(cleanName)) {
      return { kind: 'system', category: '系统' };
    }

    const guestChar = cleanName.match(/^\[异域\]\[角色\]\[(详版|详|略版|略)\](.+)$/);
    if (guestChar) {
      const rawChar = guestChar[2].trim();
      const shortChar = rawChar.includes('·') ? rawChar.split('·').pop().trim() : rawChar;
      const isDetailed = /详/.test(guestChar[1]);
      return {
        kind: isDetailed ? 'character-detailed' : 'character-brief',
        category: '人物',
        character: shortChar,
        variant: isDetailed ? 'detailed' : 'brief',
        work: 'guest',
        isGuest: true,
      };
    }

    const charDetailed = cleanName.match(/^\[本体\]\[(XB1|XB2|XB3|XBX|TORNA|FC|FR|GUEST)\]\[角色·详\]((?:XB1|XB2|XB3|XBX|TORNA|FC|FR|GUEST)-CHAR-[A-Z0-9-]+)_(.+)$/);
    if (charDetailed) {
      const isGuestCode = charDetailed[1] === 'GUEST';
      return {
        kind: 'character-detailed',
        category: '人物',
        pairId: charDetailed[2],
        character: charDetailed[3].trim(),
        variant: 'detailed',
        work: isGuestCode ? 'guest' : workIdFromCode(charDetailed[1]),
        ...(isGuestCode ? { isGuest: true } : {}),
      };
    }

    const charBrief = cleanName.match(/^\[本体\]\[(XB1|XB2|XB3|XBX|TORNA|FC|FR|GUEST)\]\[角色·略\]((?:XB1|XB2|XB3|XBX|TORNA|FC|FR|GUEST)-CHAR-[A-Z0-9-]+)_(.+)$/);
    if (charBrief) {
      const isGuestCode = charBrief[1] === 'GUEST';
      return {
        kind: 'character-brief',
        category: '人物',
        pairId: charBrief[2],
        character: charBrief[3].trim(),
        variant: 'brief',
        work: isGuestCode ? 'guest' : workIdFromCode(charBrief[1]),
        ...(isGuestCode ? { isGuest: true } : {}),
      };
    }

    const chapter = cleanName.match(/^\[本体\]\[(XB1|XB2|XB3|XBX|TORNA|FC|FR)\]\[章节\]((?:XB1|XB2|XB3|XBX|TORNA|FC|FR)-C(\d{2}))_(.+)$/);
    if (chapter) {
      return {
        kind: 'story-chapter',
        category: '剧情章节',
        work: workIdFromCode(chapter[1]),
        id: chapter[2],
        chapter: Number(chapter[3]),
        character: chapter[4].trim(),
      };
    }

    const location = cleanName.match(/^\[本体\]\[(XB1|XB2|XB3|XBX|TORNA|FC|FR)\]\[地点\]((?:XB1|XB2|XB3|XBX|TORNA|FC|FR)-LOC-[A-Z0-9-]+)(?:·C(\d{2}))?_(.+)$/);
    if (location) {
      return {
        kind: 'location',
        category: '地点',
        work: workIdFromCode(location[1]),
        id: location[2],
        ...(location[3] ? { chapter: Number(location[3]) } : {}),
        character: location[4].trim(),
      };
    }

    const resource = cleanName.match(/^\[本体\]\[(XB1|XB2|XB3|XBX|TORNA|FC|FR)\]\[资源\]((?:XB1|XB2|XB3|XBX|TORNA|FC|FR)-RES-[A-Z0-9-]+)(?:·C(\d{2}))?_(.+)$/);
    if (resource) {
      return {
        kind: 'resource',
        category: '资源',
        work: workIdFromCode(resource[1]),
        id: resource[2],
        ...(resource[3] ? { chapter: Number(resource[3]) } : {}),
        character: resource[4].trim(),
      };
    }

    const mapEdge = cleanName.match(/^\[本体\]\[(XB1|XB2|XB3|XBX|TORNA|FC|FR)\]\[连线\]((?:XB1|XB2|XB3|XBX|TORNA|FC|FR)-EDGE-[A-Z0-9-]+)(?:·C(\d{2}))?_(.+)$/);
    if (mapEdge) {
      return {
        kind: 'map-edge',
        category: '地图',
        work: workIdFromCode(mapEdge[1]),
        id: mapEdge[2],
        ...(mapEdge[3] ? { chapter: Number(mapEdge[3]) } : {}),
        character: mapEdge[4].trim(),
      };
    }

    const rule = cleanName.match(/^\[本体\]\[(XB1|XB2|XB3|XBX|TORNA|FC|FR)\]\[规则\]((?:XB1|XB2|XB3|XBX|TORNA|FC|FR)-RULE-\d{3})(?:·C(\d{2}))?_(.+)$/);
    if (rule) {
      return {
        kind: 'world-rule',
        category: '世界规则',
        work: workIdFromCode(rule[1]),
        id: rule[2],
        ...(rule[3] ? { chapter: Number(rule[3]) } : {}),
        character: rule[4].trim(),
      };
    }

    return {};
  }

  function entryMeta(entry) {
    const explicitCandidates = [
      entry?.extra?.xbw,
      entry?.extensions?.xbw,
      entry?.xbw,
    ];
    const explicit = explicitCandidates.find(value => value && typeof value === 'object') ?? {};
    const name = nameMeta(entryName(entry));
    if (name.kind === 'system') {
      return { ...name, ...explicit };
    }
    const content = stripWorldbookStageTable(safeText(entry?.content));
    const keys = [
      ...(Array.isArray(entry?.key) ? entry.key : []),
      ...(Array.isArray(entry?.keys) ? entry.keys : []),
      ...(Array.isArray(entry?.strategy?.keys) ? entry.strategy.keys : []),
      ...(Array.isArray(entry?.keysecondary) ? entry.keysecondary : []),
      ...(Array.isArray(entry?.secondary_keys) ? entry.secondary_keys : []),
      ...(Array.isArray(entry?.strategy?.keys_secondary?.keys) ? entry.strategy.keys_secondary.keys : []),
    ].map(value => safeText(value).trim());
    const visibilityMatch = content.match(/^[ \t]*[-*]?[ \t]*首次可见[：:]\s*['"]?(C(\d{2})|全程)['"]?\s*$/m);
    const chapterNoField = content.match(/^[ \t]*[-*]?[ \t]*章节号[：:]\s*['"]?(\d{1,3})['"]?\s*$/m);
    const parsedChapter = visibilityMatch
      ? (visibilityMatch[2] ? Number(visibilityMatch[2]) : 1)
      : (chapterNoField ? Number(chapterNoField[1]) : 0);
    const priority = content.match(/^[ \t]*[-*]?[ \t]*详细优先[：:]\s*['"]?(\d{1,3})['"]?\s*$/m);
    const rawPairId = worldbookField(content, '人物ID')
      || keys.find(value => /^(?:XB1|XB2|XB3|XBX|TORNA|FC|FR|GUEST)-CHAR-[A-Z0-9-]+$/i.test(value))
      || '';
    const guestGroupFromName = name.isGuest ? findMultiFormGroup(name.character || rawPairId) : null;
    const guestFormFromName = guestGroupFromName ? findFormInGroup(guestGroupFromName, name.character) : null;
    const pairId = (guestFormFromName?.wbPairId && (!rawPairId || rawPairId === guestGroupFromName.roleId))
      ? guestFormFromName.wbPairId
      : (rawPairId || guestFormFromName?.wbPairId || guestGroupFromName?.roleId || '');
    const rawWork = worldbookField(content, '作品ID')
      || (pairId ? workIdFromCode(pairId.split('-')[0]) : '')
      || (name.work || '');
    const isGuestEntry = Boolean(name.isGuest || /^guest$/i.test(rawWork) || /^GUEST-CHAR-/i.test(pairId));
    return {
      ...name,
      ...(isGuestEntry ? { isGuest: true, work: 'guest' } : (rawWork ? { work: resolveWorkId(rawWork) } : {})),
      ...(parsedChapter ? { chapter: parsedChapter } : {}),
      ...(priority ? { priority: Number(priority[1]) } : {}),
      ...(pairId ? { pairId } : {}),
      ...explicit,
    };
  }

  function recentChatMessages() {
    if (typeof getChatMessages !== 'function') return [];
    try {
      return getChatMessages('-6--1').map(message => ({
        message: String(message?.message ?? ''),
        isUser: message?.is_user === true,
        isSystem: message?.is_system === true,
      }));
    } catch {
      return [];
    }
  }

  function recentChatText(messages = recentChatMessages()) {
    return messages.map(message => message.message).join('\n');
  }

  function buildWorldbookGroups(entries) {
    const groups = new Map();
    worldbookEntryList(entries).forEach(entry => {
      const meta = entryMeta(entry);
      if (meta.kind === 'system') return;
      const source = safeText(entry?.content);
      const pairId = safeText(meta.pairId)
        || worldbookField(source, '人物ID')
        || safeText(
          [
            ...(Array.isArray(entry?.key) ? entry.key : []),
            ...(Array.isArray(entry?.keys) ? entry.keys : []),
            ...(Array.isArray(entry?.strategy?.keys) ? entry.strategy.keys : []),
          ].find(value => /^(?:XB1|XB2|XB3|XBX|TORNA|FC|FR|GUEST)-CHAR-[A-Z0-9-]+$/i.test(safeText(value))),
        );
      const variant = pairVariant(entry);
      if (!pairId || !variant) return;
      if (!groups.has(pairId)) groups.set(pairId, {
        pairId,
        name: safeText(meta.character || entryName(entry)),
        category: safeText(meta.category || meta.kind).trim() || '人物',
        entries: [],
        meta,
        detail: null,
        brief: null,
      });
      const group = groups.get(pairId);
      group.entries.push(entry);
      if (variant === 'detailed') group.detail = entry;
      if (variant === 'brief') group.brief = entry;
    });
    return [...groups.values()]
      .filter(group => group.detail && group.brief)
      .map(group => ({ ...group, meta: entryMeta(group.detail || group.brief || group.entries[0]) }));
  }

  function worldbookSection(content, heading) {
    const cleanHeading = safeText(heading).trim();
    const keepStage = cleanHeading.startsWith('阶段差异');
    const text = keepStage ? stripWorldbookXmlWrapper(content) : stripWorldbookStageTable(content);
    const escaped = cleanHeading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const legacy = text.match(new RegExp(`(?:^|\\n)\\[${escaped}\\]\\s*\\n([\\s\\S]*?)(?=\\n\\[[^\\n]+\\]\\s*(?:\\n|$)|$)`));
    if (legacy) return legacy[1].trim();
    const markdown = text.match(
      new RegExp(`(?:^|\\n)#{1,6}\\s*${escaped}(?:\\s*\\([^\\n]*\\))?\\s*\\n([\\s\\S]*?)(?=\\n#{1,6}\\s+|$)`),
    );
    if (markdown) return markdown[1].trim();
    const lines = text.split('\n');
    const keyRe = new RegExp(`^([ \\t]*)${escaped}[：:][ \\t]*(.*)$`);
    for (let i = 0; i < lines.length; i += 1) {
      const m = lines[i].match(keyRe);
      if (!m) continue;
      const baseIndent = m[1].length;
      const inlineVal = m[2].trim();
      if (inlineVal === '{}' || inlineVal === '[]') continue;
      if (inlineVal && inlineVal !== '|' && inlineVal !== '>') {
        return unquoteYamlScalar(inlineVal);
      }
      const childLines = [];
      for (let j = i + 1; j < lines.length; j += 1) {
        const cur = lines[j];
        const trimmed = cur.trim();
        if (!trimmed || trimmed.startsWith('#')) {
          childLines.push(cur);
          continue;
        }
        const curIndent = (cur.match(/^(\s*)/)?.[1] || '').length;
        if (curIndent <= baseIndent) break;
        childLines.push(cur);
      }
      while (childLines.length && !childLines[childLines.length - 1].trim()) childLines.pop();
      const nonEmptyIndents = childLines
        .filter(line => line.trim() && !line.trim().startsWith('#'))
        .map(line => (line.match(/^(\s*)/)?.[1] || '').length);
      const minIndent = nonEmptyIndents.length ? Math.min(...nonEmptyIndents) : 0;
      const out = childLines.map(line => (line.length >= minIndent ? line.slice(minIndent) : line)).join('\n').trim();
      if (out) return out;
    }
    return '';
  }

  function worldbookField(content, label) {
    const cleanLabel = safeText(label).trim();
    const text = cleanLabel.startsWith('阶段差异')
      ? stripWorldbookXmlWrapper(content)
      : stripWorldbookStageTable(content);
    const escaped = cleanLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const lines = text.split('\n');
    const fieldRe = new RegExp(`^([ \\t]*)(?:[-*]\\s+)?${escaped}[：:][ \\t]*(.*)$`);
    for (let i = 0; i < lines.length; i += 1) {
      const m = lines[i].match(fieldRe);
      if (!m) continue;
      const baseIndent = m[1].length;
      const inlineVal = m[2].trim();
      if (!inlineVal || inlineVal === '{}' || inlineVal === '[]') continue;
      if (inlineVal === '|' || inlineVal === '>') {
        const childLines = [];
        for (let j = i + 1; j < lines.length; j += 1) {
          const cur = lines[j];
          const trimmed = cur.trim();
          if (!trimmed) {
            childLines.push('');
            continue;
          }
          const curIndent = (cur.match(/^(\s*)/)?.[1] || '').length;
          if (curIndent <= baseIndent) break;
          childLines.push(trimmed);
        }
        const block = childLines.join(' ').trim();
        if (block) return block;
        continue;
      }
      const unquoted = unquoteYamlScalar(inlineVal);
      if (unquoted) return unquoted;
    }
    return '';
  }

  function worldbookParagraphs(content) {
    return safeText(content).replace(/\r\n?/g, '\n').split(/\n\s*\n/).map(value => value.trim()).filter(Boolean);
  }

  function worldbookLines(content) {
    return safeText(content)
      .replace(/\r\n?/g, '\n')
      .split(/\n+/)
      .map(value => unquoteYamlScalar(value.trim().replace(/^[-*]\s+/, '')))
      .filter(value => value && !/^#{1,6}\s+/.test(value));
  }

  function worldbookSentences(content) {
    return worldbookLines(content).flatMap(line => line.match(/[^。！？]+[。！？]?/g) || [line]).map(value => value.trim()).filter(Boolean);
  }

  function compactPlotSummary(value, limit = 220) {
    const text = safeText(value)
      .replace(/\r\n?/g, '\n')
      .replace(/^[-*]\s+/gm, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (text.length <= limit) return text;
    return `${text.slice(0, Math.max(0, limit - 1)).trim()}…`;
  }

  function plotSummaryFromEntry(kind, content) {
    if (kind === 'story-event') {
      const trigger = compactPlotSummary(worldbookSection(content, '触发背景'), 105);
      const condition = compactPlotSummary(worldbookSection(content, '完成条件'), 105);
      return compactPlotSummary([
        trigger ? `触发背景：${trigger}` : '',
        condition ? `完成条件：${condition}` : '',
      ].filter(Boolean).join('；'));
    }
    if (kind === 'story-node') {
      const trigger = compactPlotSummary(worldbookSection(content, '硬触发'), 105);
      const condition = compactPlotSummary(worldbookSection(content, '终止条件'), 105);
      return compactPlotSummary([
        trigger ? `硬触发：${trigger}` : '',
        condition ? `结束条件：${condition}` : '',
      ].filter(Boolean).join('；'));
    }
    if (kind === 'story-chapter') {
      const goals = worldbookLines(worldbookSection(content, '章节核心目标')).slice(0, 2);
      return compactPlotSummary(goals.length ? `章节目标：${goals.join('；')}` : '');
    }
    return '';
  }

  function plotExitConditionFromEntry(kind, content) {
    if (kind === 'story-chapter') {
      const condition = worldbookSection(content, '章节终止条件')
        || worldbookSection(content, '章节终止');
      return condition ? compactPlotSummary(worldbookLines(condition).join('；'), 320) : '';
    }
    if (kind === 'story-node') {
      const condition = worldbookSection(content, '终止条件');
      return condition ? compactPlotSummary(worldbookLines(condition).join('；'), 220) : '';
    }
    return '';
  }

  function buildPlotEntryCache(entries) {
    const cache = new Map();
    const latestNodeConditions = new Map();
    const standaloneNodeWorks = new Set();
    worldbookEntryList(entries).forEach(entry => {
      const meta = entryMeta(entry);
      if (!meta.id || !['story-chapter', 'story-event', 'story-node'].includes(meta.kind)) return;
      const content = safeText(entry?.content);
      const title = worldbookField(content, '标题') || safeText(meta.character);
      const exitCondition = plotExitConditionFromEntry(meta.kind, content);
      cache.set(meta.id, {
        id: meta.id,
        kind: meta.kind,
        title: title || meta.id,
        summary: plotSummaryFromEntry(meta.kind, content),
        exitCondition,
      });
      if (meta.kind === 'story-chapter') {
        const poolSection = worldbookSection(content, '本章事件锚点池');
        if (poolSection) {
          worldbookLines(poolSection).forEach(line => {
            const match = line.match(/^((?:XB1|XB2|XB3|XBX|TORNA|FC|FR)-C\d{2}-E\d{2})\s*[｜|]\s*([^｜|\n]+?)(?:\s*[｜|]\s*(.+))?$/);
            if (!match) return;
            const anchorId = match[1].trim();
            const anchorTitle = match[2].trim();
            const anchorDetail = safeText(match[3]).trim();
            if (!cache.has(anchorId)) {
              cache.set(anchorId, {
                id: anchorId,
                kind: 'story-event',
                title: anchorTitle || anchorId,
                summary: compactPlotSummary(anchorDetail, 140),
                exitCondition: '',
              });
            }
          });
        }
      }
      if (meta.kind === 'story-node') {
        if (meta.work) standaloneNodeWorks.add(resolveWorkId(meta.work));
        if (exitCondition) {
          const chapterId = safeText(meta.id).replace(/-N\d+$/, '');
          const previous = latestNodeConditions.get(chapterId);
          if (!previous || Number(meta.nodeNumber) >= previous.nodeNumber) {
            latestNodeConditions.set(chapterId, {
              nodeNumber: Number(meta.nodeNumber) || 0,
              exitCondition,
            });
          }
        }
      }
    });
    cache.forEach((entry, id) => {
      if (entry.kind !== 'story-chapter' || entry.exitCondition) return;
      entry.exitCondition = latestNodeConditions.get(id)?.exitCondition || '';
    });
    worksWithStandaloneNodes = standaloneNodeWorks;
    return cache;
  }

  function resolveChapterExitCondition(state) {
    if (isFreeWorld(state)) return '';
    const world = state?.世界 ?? {};
    const workId = resolveWorkId(world.作品ID || world.大版本);
    const chapterId = chapterStoryId(workId, world.章节号);
    return safeText(plotEntryCache.get(chapterId)?.exitCondition).trim();
  }

  const notifiedChapterExitKeys = new Set();

  function isChapterReadyToAdvance(state) {
    const plot = state?.剧情状态;
    const world = state?.世界;
    const control = state?.控制;
    if (!plot) return false;
    const rawFlag = plot.章节可推进;
    const ready = rawFlag === true || /^(?:true|1|yes|是)$/i.test(safeText(rawFlag).trim());
    if (!ready) return false;
    if (isFreeWorld(state) || control?.自由探索模式 || control?.后日谈模式) return false;
    const mode = safeText(world?.模式).trim();
    if (mode && mode !== '主线') return false;
    const workId = resolveWorkId(world?.作品ID || world?.大版本);
    const currentChapter = Math.max(1, Math.min(chapterCount(workId), Number(world?.章节号) || 1));
    return currentChapter < chapterCount(workId);
  }

  function maybeNotifyChapterExitReady(state) {
    if (!isChapterReadyToAdvance(state)) return false;
    const world = state?.世界 ?? {};
    const plot = state?.剧情状态 ?? {};
    const workId = resolveWorkId(world.作品ID || world.大版本);
    const chapterNo = Math.max(1, Math.min(chapterCount(workId), Number(world.章节号) || 1));
    const notifyKey = `${currentChatKey()}:${workId}:${chapterNo}`;
    if (notifiedChapterExitKeys.has(notifyKey)) return false;
    notifiedChapterExitKeys.add(notifyKey);
    const reason = statusText(plot.章节推进依据, '');
    const nextTitle = chapterName(workId, chapterNo + 1);
    HOST.toastr?.info?.(
      `第 ${chapterNo} 章终止条件已达成${reason ? `（${reason}）` : ''}，请随时点击「剧情控制台 → 推进至下一章」进入第 ${chapterNo + 1} 章：${nextTitle}。`,
      '章节可推进提示',
      { timeOut: 7000 },
    );
    return true;
  }

  function renderChapterReadyBanner(root, state, options = null) {
    const isHistorical = options?.isHistorical === true;
    const ready = isChapterReadyToAdvance(state);
    const storyTab = root.querySelector('[data-xbw-tab="story"]');
    if (storyTab) storyTab.classList.toggle('is-chapter-ready', ready);
    const storyPane = root.querySelector('[data-xbw-pane="story"]');
    if (!storyPane) return;
    let banner = storyPane.querySelector('.xbw-status-chapter-banner, .custom-xbw-status-chapter-banner');
    if (!ready) {
      if (banner) banner.hidden = true;
      return;
    }
    const world = state?.世界 ?? {};
    const plot = state?.剧情状态 ?? {};
    const workId = resolveWorkId(world.作品ID || world.大版本);
    const chapterNo = Math.max(1, Math.min(chapterCount(workId), Number(world.章节号) || 1));
    const nextTitle = chapterName(workId, chapterNo + 1);
    const reason = statusText(plot.章节推进依据, '当前章节核心冲突与收束已完成，可进入下一章。');
    if (!banner) {
      banner = DOC.createElement('div');
      banner.className = 'xbw-status-chapter-banner custom-xbw-status-chapter-banner';
      const titleEl = DOC.createElement('strong');
      const descEl = DOC.createElement('small');
      const btn = DOC.createElement('button');
      btn.type = 'button';
      btn.className = 'xbw-status-chapter-cta custom-xbw-status-chapter-cta';
      btn.dataset.xbwStatusAction = 'open-plot-advance';
      btn.textContent = '打开剧情控制台推进下一章';
      banner.append(titleEl, descEl, btn);
      storyPane.insertBefore(banner, storyPane.firstChild);
    }
    banner.hidden = false;
    const btn = banner.querySelector('[data-xbw-status-action="open-plot-advance"]');
    if (btn) {
      btn.classList.toggle('is-readonly', isHistorical);
      if (isHistorical) {
        btn.setAttribute('aria-disabled', 'true');
        btn.title = '历史楼层状态栏为只读快照，请在最新楼层操作';
      } else {
        btn.removeAttribute('aria-disabled');
        btn.removeAttribute('title');
      }
    }
    const titleEl = banner.querySelector('strong');
    const descEl = banner.querySelector('small');
    if (titleEl) titleEl.textContent = `✓ 第 ${chapterNo} 章终止条件已达成 · 可进入第 ${chapterNo + 1} 章（${nextTitle}）`;
    if (descEl) descEl.textContent = reason;
  }

  function resolvePlotExitCondition(state) {
    const frozenCondition = resolveChapterExitCondition(state);
    if (frozenCondition) return frozenCondition;
    const storedCondition = safeText(state?.剧情状态?.终止条件).trim();
    const invalidPlaceholder = /满足当前节点终止条件后|独立变量模型.*推进|^(?:未设置|未记录|无)$/.test(storedCondition);
    return storedCondition && !invalidPlaceholder
      ? storedCondition
      : '当前章节终止条件尚未载入';
  }

  async function syncChapterExitConditionFromCache() {
    if (chapterExitConditionSyncPromise) return chapterExitConditionSyncPromise;
    if (!findMvuData()?.data?.stat_data) return false;
    chapterExitConditionSyncPromise = (async () => {
      try {
        const result = await commitMvuChanges(data => {
          const state = data.stat_data;
          const expected = resolveChapterExitCondition(state);
          if (!expected) return false;
          state.剧情状态 ??= {};
          if (safeText(state.剧情状态.终止条件).trim() === expected) return false;
          state.剧情状态.终止条件 = expected;
          return true;
        }, { source: 'chapter-exit-condition' });
        return result.changed;
      } catch (error) {
        console.warn('[Xenoblade world] Failed to sync chapter exit condition', error);
        return false;
      }
    })();
    try {
      return await chapterExitConditionSyncPromise;
    } finally {
      chapterExitConditionSyncPromise = null;
    }
  }

  function uniqueStatusText(values) {
    return [...new Set(values.map(value => safeText(value).trim()).filter(Boolean))];
  }

  function compactStatusText(values) {
    const unique = uniqueStatusText(values);
    return unique.filter(value => !unique.some(other => other !== value && other.includes(value)));
  }

  function normalizeBodyMetricsText(value) {
    const text = safeText(value).trim();
    if (!text) return '';
    const exact = text.match(/^胸围：([^；;]+)[；;]\s*腰围：([^；;]+)[；;]\s*臀围：([^；;]+)[；;]\s*罩杯：([^；;]+)$/);
    if (exact) {
      return `胸围：${exact[1].trim()}；腰围：${exact[2].trim()}；臀围：${exact[3].trim()}；罩杯：${exact[4].trim()}`;
    }
    const child = /未成年|儿童|孩童|幼体/.test(text);
    const nonHuman = /诺彭|机械|人造刃|巨神兽|白虎|兽形|非人类|按种族|按兽形|按机械结构|身体数据按/.test(text);
    const chest = text.match(/胸围(?:约|为|[:：])?\s*(\d+(?:\.\d+)?)\s*(?:cm|厘米)?/i)?.[1] ?? '';
    const waist = text.match(/腰围(?:约|为|[:：])?\s*(\d+(?:\.\d+)?)\s*(?:cm|厘米)?/i)?.[1] ?? '';
    const hip = text.match(/臀围(?:约|为|[:：])?\s*(\d+(?:\.\d+)?)\s*(?:cm|厘米)?/i)?.[1] ?? '';
    const cupMatch = text.match(/(?:罩杯\s*(AA|[A-K])|(AA|[A-K])(?:[-~～－](?:AA|[A-K]))?\s*杯)/i);
    const noCupIndex = text.indexOf('无罩杯');
    const letterCupIndex = text.search(/罩杯\s*(?:AA|[A-K])|(?:AA|[A-K])(?:[-~～－](?:AA|[A-K]))?\s*杯/i);
    const cup = noCupIndex >= 0 && (letterCupIndex < 0 || noCupIndex < letterCupIndex)
      ? '无罩杯'
      : (cupMatch?.[1] ?? cupMatch?.[2] ?? '').toUpperCase();
    if (chest && waist && hip && cup) {
      return `胸围：${chest}cm；腰围：${waist}cm；臀围：${hip}cm；罩杯：${cup}`;
    }
    if (child) return '胸围：不记录；腰围：不记录；臀围：不记录；罩杯：不适用';
    if (nonHuman) return '胸围：不适用；腰围：不适用；臀围：不适用；罩杯：不适用';
    const estimatedHip = hip || (waist ? String(Number(waist) + 12) : '');
    return [
      `胸围：${chest ? `${chest}cm` : '按设定'}`,
      `腰围：${waist ? `${waist}cm` : '按设定'}`,
      `臀围：${estimatedHip ? `${estimatedHip}cm` : '按设定'}`,
      `罩杯：${cup || '按设定'}`,
    ].join('；');
  }

  function worldbookOutfitProfile(content) {
    const conditionalOutfitPattern = /战损|受损(?:时|后|状态)|受伤(?:时|后)|被卷入危险|灾难发生时|日常时|平时|通常|正式场合|必要时|只在实际|可能|可随|可增加|衣料常|衣物常|可带|进入[^。；]{0,20}(?:时|后)|在[^。；]{0,20}时/;
    const stripConditionalOutfit = value => splitStatusSegments(value)
      .filter(segment => !conditionalOutfitPattern.test(segment))
      .join('；');
    const explicit = {
      外貌: stripConditionalOutfit(worldbookField(content, '外貌')),
      上装: stripConditionalOutfit(worldbookField(content, '上装')),
      下装: stripConditionalOutfit(worldbookField(content, '下装')),
      饰品: stripConditionalOutfit(worldbookField(content, '饰品')),
      其他: stripConditionalOutfit(worldbookField(content, '其他') || worldbookField(content, '随身物')),
    };
    const coreSource = worldbookSection(content, '核心水晶')
      || worldbookSection(content, '外貌描写')
      || worldbookSection(content, '外貌与核心水晶')
      || worldbookSection(content, '外貌核心特征')
      || worldbookSection(content, '核心特征与身体标记');
    const behaviorPattern = /语气|性格|态度|说话|不会|不愿|愿意|害怕|厌恶|反感|尊重|礼貌|安抚|安慰|照顾|陪伴|隐瞒|撒谎|紧张|信任|逃避|主动|习惯|喜欢|讨厌|容易|善于|很少|回应|转移话题|对待|保持|拒绝|接受|思考|判断|承担|牺牲|抱怨|确认|责怪|翻脸|回报|命令|划清|救人|保护|威胁|笑料|愤怒|担忧|情绪|表情|眼神|目光/;
    const behaviorLines = [
      ...worldbookLines(worldbookSection(content, '声音举止与姿态')),
      ...worldbookLines(worldbookSection(content, '声音、举止与姿态')),
      ...worldbookLines(worldbookSection(content, '发型与面容')).filter(line => behaviorPattern.test(line)),
      ...worldbookLines(worldbookSection(content, '行为模式')),
    ];
    if (!behaviorLines.length) {
      const voiceStyle = worldbookField(content, '语言风格');
      if (voiceStyle) behaviorLines.push(voiceStyle);
    }
    const explicitCore = worldbookField(content, '核心水晶');
    const fallbackCoreLine = worldbookLines(coreSource)[0] || '';
    const fallbackCore = fallbackCoreLine
      ? (splitStatusSegments(fallbackCoreLine)[0] || '').slice(0, 36)
      : '';
    return {
      ...explicit,
      行为: compactStatusText(behaviorLines).join('；'),
      核心水晶: explicitCore || fallbackCore,
    };
  }

  function worldbookAbilityEntries(content) {
    const entries = {};
    let idx = 0;
    worldbookLines(content).forEach(paragraph => {
      if (/^[^：:\n]+[：:]\s*$/.test(paragraph)) return;
      idx += 1;
      const match = paragraph.match(/^\s*[-*]?\s*([^：:\n]{1,24})[：:]\s*([\s\S]+)$/);
      const parenMatch = !match
        ? paragraph.match(/^\s*[-*]?\s*([^（()）\n]{1,28})\s*[（(]([\s\S]+)[）)]\s*$/)
        : null;
      const name = match
        ? unquoteYamlScalar(match[1].trim())
        : (parenMatch ? unquoteYamlScalar(parenMatch[1].trim()) : `资料${idx}`);
      const description = match
        ? unquoteYamlScalar(match[2].trim())
        : (parenMatch ? unquoteYamlScalar(parenMatch[2].trim()) : paragraph);
      if (name && description) entries[name] = { 说明: description };
    });
    return entries;
  }

  function normalizeCharacterProfileKey(value) {
    return safeText(value).trim().replace(/\s+/g, '').toLowerCase();
  }

  const CHARACTER_STABLE_ID_PATTERN = /^(?:XB1|XB2|XB3|XBX|TORNA|FC|FR|GUEST)-CHAR-[A-Z0-9-]+$/i;

  function characterDisplayNameFor(id, record, profile) {
    const currentName = statusText(record?.显示名, '').trim();
    const profileName = statusText(profile?.name, '').trim();
    const recordId = statusText(id, '').trim();
    if (
      currentName
      && currentName !== recordId
      && !CHARACTER_STABLE_ID_PATTERN.test(currentName)
    ) {
      return currentName;
    }
    return profileName || currentName || recordId;
  }

  function canonicalizeCharacterRoleRecords(roles, profiles) {
    if (!roles || typeof roles !== 'object' || Array.isArray(roles) || !profiles) return false;
    const groups = new Map();
    Object.entries(roles).forEach(([id, record]) => {
      if (
        id === PLAYER_CHARACTER_ID
        || !record
        || typeof record !== 'object'
        || Array.isArray(record)
      ) {
        return;
      }
      const unifiedGroup = recordFormGroup(id, { 角色状态: roles }, record);
      const profile = characterProfileFor(id, record.显示名, record.名称);
      const canonicalId = unifiedGroup?.unifyStorageToPrimary
        ? unifiedGroup.roleId
        : statusText(profile?.id, '').trim();
      if (!canonicalId) return;
      const group = groups.get(canonicalId) ?? { profile, unifiedGroup, entries: [] };
      if (!group.profile && profile) group.profile = profile;
      if (unifiedGroup?.unifyStorageToPrimary && !record.当前形态) {
        const hintForm = findFormInGroup(unifiedGroup, id) || findFormInGroup(unifiedGroup, record.显示名);
        if (hintForm) record.当前形态 = hintForm.displayName;
      }
      group.entries.push({ id, record });
      groups.set(canonicalId, group);
    });
    if (!groups.size) return false;

    const next = { ...roles };
    let changed = false;
    groups.forEach((group, canonicalId) => {
      const canonicalKey = normalizeCharacterProfileKey(canonicalId);
      const entries = [...group.entries].sort((left, right) => {
        const priority = entry => (
          normalizeCharacterProfileKey(entry.id) === canonicalKey ? 0 : 1
        );
        return priority(left) - priority(right);
      });
      let merged = entries[0].record;
      entries.slice(1).forEach(entry => {
        merged = mergeCharacterRecordFallback(merged, entry.record);
      });

      const displayName = characterDisplayNameFor(canonicalId, merged, group.profile);
      if (displayName && merged.显示名 !== displayName) {
        merged = { ...merged, 显示名: displayName };
        changed = true;
      }
      if (!roles[canonicalId] || roles[canonicalId] !== merged) {
        next[canonicalId] = merged;
        changed = true;
      }
      entries.forEach(entry => {
        if (entry.id === canonicalId) return;
        if (Object.prototype.hasOwnProperty.call(next, entry.id)) {
          delete next[entry.id];
          changed = true;
        }
      });
    });

    if (!changed) return false;
    Object.keys(roles).forEach(id => {
      delete roles[id];
    });
    Object.assign(roles, next);
    return true;
  }

  function buildCharacterProfileCache(entries) {
    const profiles = new Map();
    const formProfiles = new Map();
    const arrivals = new Map();
    const register = (key, profile) => {
      const normalized = normalizeCharacterProfileKey(key);
      if (normalized && !profiles.has(normalized)) profiles.set(normalized, profile);
    };
    buildWorldbookGroups(entries).forEach(group => {
      const detailed = safeText(group.detail?.content).trim();
      const brief = safeText(group.brief?.content).trim();
      const source = detailed || brief;
      if (!source) return;
      const meta = entryMeta(group.detail || group.brief);
      const name = worldbookField(source, '显示名') || safeText(group.name || meta.character || group.pairId).trim();
      const id = worldbookField(source, '人物ID') || safeText(meta.pairId || group.pairId).trim();
      arrivals.set(id, {
        // 只在默认时间线补充分支背景，开局自定时点不带入后来的经历。
        context: source.includes('默认来源时点:') ? [worldbookField(source, '归来后的身体'), worldbookField(source, '故乡与打算')].join('') : '',
        cue: worldbookField(source, '异乡反应'),
        message: worldbookField(source, '初联短讯'),
      });
      // Parse all forms, but register only the owner as an independent role.
      const briefPoints = worldbookSection(source, '当前要点');
      const identity = worldbookField(source, '当前身份')
        || worldbookParagraphs(worldbookSection(source, '当前身份'))[0]
        || worldbookField(source, '角色定位')
        || worldbookField(source, '种族与身份')
        || worldbookField(briefPoints, '身份');
      const outfitProfile = worldbookOutfitProfile(source);
      const relationship = worldbookParagraphs(worldbookSection(source, '关系与互动抓手'))[0]
        || worldbookLines(worldbookSection(source, '人际牵绊'))[0]
        || worldbookField(source, '与<user>的动态关系')
        || worldbookLines(worldbookSection(source, '原作羁绊'))[0]
        || worldbookField(briefPoints, '关系抓手');
      const goal = worldbookField(source, '喜欢与日常倾向')
        || worldbookParagraphs(worldbookSection(source, '目标、恐惧与人物代价'))[0]
        || worldbookField(source, '短期目标')
        || worldbookField(source, '长期目标')
        || worldbookLines(worldbookSection(source, '目标动机'))[0]
        || worldbookLines(worldbookSection(source, '个人喜好'))[0]
        || worldbookLines(worldbookSection(source, '性格特点'))[0]
        || worldbookField(briefPoints, '眼前动机');
      const abilityEntries = worldbookAbilityEntries(
        worldbookSection(source, '能力与现实限制')
          || worldbookSection(source, '能力与武器')
          || worldbookSection(source, '战斗能力')
          || (isSecondaryFormRoleId(id) ? worldbookField(source, '战斗与立场') : ''),
      );
      const groupName = worldbookField(source, '人物分组') || safeText(meta.group || meta.category).trim();
      const affinityRaw = worldbookField(source, '御刃者契合度');
      const majorDriver = worldbookField(source, '主要御刃者');
      const raceIdentity = worldbookField(source, '种族与身份');
      const role = worldbookField(source, '角色定位');
      const coreCrystal = worldbookField(source, '核心水晶')
        || worldbookLines(worldbookSection(source, '核心水晶'))[0]
        || '';
      const identityText = [raceIdentity, identity, groupName, role]
        .map(value => statusText(value, '').trim())
        .filter(Boolean)
        .join(' / ');
      const isGuestProfile = Boolean(meta.isGuest || /^guest$/i.test(safeText(meta.work)) || /^GUEST-CHAR-/i.test(id));
      const profileWork = isGuestProfile ? 'guest' : resolveWorkId(meta.work || workIdFromCode(safeText(id).split('-')[0]));
      const isAlrestWork = profileWork === 'xb2' || profileWork === 'torna';
      const explicitlyNoLongerBlade = /(?:失去|脱离)(?:了)?(?:异刃|刃)身份|不再(?:属于|是)(?:异刃|刃)|已不是(?:异刃|刃)|前(?:异刃|刃)(?:身份)?/.test(identityText);
      const hasCoreCrystal = /核心水晶|核心碎片|核心缺口|核心裂痕|核心裂纹|以太熔炉/.test(coreCrystal)
        && !/(?:无|没有|未记录|不适用)(?:天然|体内|自身)?核心水晶|无核心水晶|核心已(?:消失|失去)/.test(coreCrystal);
      const hasNamedDriver = Boolean(
        majorDriver && !/^不适用(?:\s*[；;]|$)/.test(majorDriver),
      );
      const hasAffinitySignal = /^(?:[SABCDE]\s*级|无链接|无契合度|无御刃者链接|断连|断开共鸣)(?:\s|[；;(（]|$)/i.test(affinityRaw);
      const hasHumanPoliticalIdentity = /(?:人类|印多林人|教宗|教皇|统治者)/.test(identityText);
      const hasBladeIdentity = /异刃|食人种|食刃种|天之圣杯|人工异刃/.test(identityText)
        || /(?:^|[/、，,\s])刃(?:$|[/、，,\s])/.test(raceIdentity)
        || /(?:^|[/、，,\s])刃(?:$|[/、，,\s])/.test(identity)
        || (hasCoreCrystal && !hasHumanPoliticalIdentity);
      const affinityLinkable = !explicitlyNoLongerBlade && Boolean(
        hasNamedDriver
        || hasAffinitySignal
        || (isAlrestWork && hasBladeIdentity),
      );
      const ageField = worldbookField(source, '年龄');
      const bodyRawField = worldbookField(source, '三维与罩杯') || worldbookField(source, '躯体特征');
      const upperId = safeText(id).trim().toUpperCase();
      const hardDesireLocked = HARD_DESIRE_LOCKED_CHARACTER_IDS.has(upperId) || isProtectedAge({ 年龄: ageField })
        || /未成年|儿童|孩童|幼体|幼崽/.test(`${ageField} ${bodyRawField}`)
        || /胸围：不记录/.test(normalizeBodyMetricsText(bodyRawField));
      const nonHumanDesire = !hardDesireLocked && (
        NON_HUMAN_DESIRE_CHARACTER_IDS.has(upperId)
        || /诺彭|巨神兽|兽型|兽形|人造刃/.test(`${raceIdentity} ${bodyRawField}`)
      );
      const aliases = [
        worldbookField(source, '检索别名'),
        worldbookField(source, '别名'),
      ].flatMap(value => safeText(value).split(/[、,，/|]/)).map(value => value.trim()).filter(Boolean);
      const profile = {
        id,
        name,
        work: profileWork,
        workId: profileWork,
        isGuest: isGuestProfile,
        aliases: [...new Set([id, name, ...aliases].map(value => safeText(value).trim()).filter(Boolean))],
        gender: worldbookField(source, '性别'),
        hardDesireLocked,
        nonHumanDesire,
        title: groupName || '人物',
        roles: groupName ? [groupName] : [],
        raceIdentity,
        identity,
        goal,
        combatPower: normalizeCombatTier(
          worldbookField(source, '战力等级')
            || worldbookField(source, '战力层级')
            || worldbookField(source, '战斗力'),
        ),
        driver: majorDriver,
        affinity: normalizeAffinityStatus(affinityRaw),
        affinityLinkable,
        body: {
          身高: worldbookField(source, '身高') || '原作未公开具体数值',
          体重: worldbookField(source, '体重') || '原作未公开具体数值',
          躯体特征: normalizeBodyMetricsText(worldbookField(source, '三维与罩杯') || worldbookField(source, '躯体特征')),
          核心水晶: worldbookField(source, '核心水晶') || outfitProfile.核心水晶,
        },
        outfit: {
          外貌: outfitProfile.外貌,
          上装: outfitProfile.上装,
          下装: outfitProfile.下装,
          饰品: outfitProfile.饰品,
          其他: outfitProfile.其他,
        },
        knownInformation: {
          ...(identity ? { 身份资料: identity } : {}),
          ...(relationship ? { 关系线索: relationship } : {}),
          ...(outfitProfile.行为 ? { 行为与气质: outfitProfile.行为 } : {}),
          ...(isSecondaryFormRoleId(id) && !outfitProfile.行为 && worldbookField(source, '性格速写')
            ? { 行为与气质: worldbookField(source, '性格速写') } : {}),
        },
        privateProfile: completePrivateProfile(null, null),
        ability: {
          能力条目: abilityEntries,
        },
        starterLoadout: parseWorldbookStarterLoadout(source),
      };
      formProfiles.set(id, profile);
      if (isSecondaryFormRoleId(id) || isSecondaryFormRoleId(group.pairId)) return;
      register(id, profile);
      register(group.pairId, profile);
      profile.arrival = arrivals.get(id);
      const mfPrimary = MULTI_FORM_GROUPS.find(g => (g.isGuest || g.unifyStorageToPrimary) && g.roleId === id);
      if (mfPrimary) {
        mfPrimary.forms.forEach(f => {
          if (f.wbPairId && f.wbPairId !== id) register(f.wbPairId, profile);
          if (f.displayName) register(f.displayName, profile);
        });
      }
      if (profileWork) {
        if (name) register(`${profileWork}::${name}`, profile);
        aliases.forEach(alias => register(`${profileWork}::${alias}`, profile));
      }
      register(name, profile);
      aliases.forEach(alias => register(alias, profile));
    });
    for (const group of MULTI_FORM_GROUPS) {
      const owner = profiles.get(normalizeCharacterProfileKey(group.roleId));
      if (!owner) continue;
      // Store presentation fields only. Inventory, arrival and social state
      // always belong to the original role. Avoid circular profile references.
      owner.formProfiles = {};
      for (const f of group.forms) {
        const p = formProfiles.get(f.wbPairId);
        if (!p) continue;
        const { identity, raceIdentity, goal, knownInformation, ability } = p;
        owner.formProfiles[f.formId] = { identity, raceIdentity, goal, knownInformation, ability };
      }
      owner.arrivalForms = Object.fromEntries(group.forms
        .filter(f => arrivals.has(f.wbPairId))
        .map(f => [f.formId, arrivals.get(f.wbPairId)]));
    }
    return profiles;
  }

  function readEmbeddedWorldbookEntries() {
    try {
      const charFromHelper = typeof getCharData === 'function' ? getCharData('current') : null;
      const helperEntries = worldbookEntryList(charFromHelper?.data?.character_book?.entries);
      if (helperEntries.length) return helperEntries;
    } catch {}
    try {
      const context = liveContext();
      const currentChar = context?.characters?.[Number(context?.characterId)];
      const ctxEntries = worldbookEntryList(currentChar?.data?.character_book?.entries);
      if (ctxEntries.length) return ctxEntries;
    } catch {}
    return [];
  }

  function mergeEntriesWithEmbeddedFallback(primaryEntries) {
    const primary = worldbookEntryList(primaryEntries);
    const embedded = readEmbeddedWorldbookEntries();
    if (!embedded.length) return primary;
    if (!primary.length) return embedded;
    const seen = new Set();
    primary.forEach(entry => {
      const meta = entryMeta(entry);
      const variant = pairVariant(entry);
      if (meta.pairId && variant) seen.add(`${meta.pairId}::${variant}`);
      const name = entryName(entry);
      if (name) seen.add(`name::${name}`);
    });
    const merged = [...primary];
    embedded.forEach(entry => {
      const meta = entryMeta(entry);
      const variant = pairVariant(entry);
      const pairKey = meta.pairId && variant ? `${meta.pairId}::${variant}` : '';
      const nameKey = entryName(entry) ? `name::${entryName(entry)}` : '';
      if ((pairKey && seen.has(pairKey)) || (!pairKey && nameKey && seen.has(nameKey))) return;
      merged.push(entry);
    });
    return merged;
  }

  function prewarmEmbeddedCharacterProfiles() {
    const embedded = readEmbeddedWorldbookEntries();
    if (!embedded.length) return false;
    const built = buildCharacterProfileCache(embedded);
    if (!built.size) return false;
    characterProfileCache = built;
    if (!plotEntryCache.size) {
      plotEntryCache = buildPlotEntryCache(embedded);
    }
    return true;
  }

  // 本篇与《相连的未来》原先共用资料。自由模式使用独立编号与开局页已有的后日谈设定。
  const FC_CAST = Object.freeze({
    'FC-CHAR-SHULK-001': ['重返皇都的以太工程师', '决战一年后，与梅里亚寻找返回皇都的路。已失去神授未来视。'],
    'FC-CHAR-MELIA-001': ['重返皇都的王位继承人', '决战一年后，与修尔克前往皇都。挂心幸存的同胞和迷雾中的家园。'],
  });

  function futureConnectedProfile(id) {
    const [title, identity] = FC_CAST[id];
    const original = id.replace(/^FC-/, 'XB1-');
    const base = characterProfileCache.get(normalizeCharacterProfileKey(original));
    if (!base) return null;
    const api = HOST.__XBW_OPENING__;
    const kit = api?.protagonistOpeningDefaults?.(api.playableProtagonistById?.(original), 'fc');
    const starterLoadout = { ...base.starterLoadout, 装备: {}, 背包: {}, 素材: {}, 资产: {} };
    for (const item of kit?.items || []) {
      const equip = item.type === '武器' || item.type === '装备';
      starterLoadout[equip ? '装备' : '背包'][item.name] = {
        显示名: item.name, 数量: 1, 描述: item.usage, 类型: item.type, 已装备: equip,
        位置: equip ? '主武器' : '', 来源: '重返皇都时携带',
      };
    }
    const skills = Object.fromEntries((kit?.abilities || []).map(item => [item.name, {
      说明: item.summary, 使用条件: item.limits,
    }]));
    return { ...base, id, work: 'fc', workId: 'fc', title, roles: [title], identity, goal: identity,
      aliases: [id, base.name], knownInformation: { 来源时点: '巨神界决战一年后', 当下: identity },
      ability: { 能力条目: skills }, starterLoadout };
  }

  function characterProfileFor(...keys) {
    if (!characterProfileCache.size) prewarmEmbeddedCharacterProfiles();
    const eraId = safeText(keys[0]).trim().toUpperCase();
    if (Object.hasOwn(FC_CAST, eraId)) return futureConnectedProfile(eraId);
    const normalizedKeys = keys.map(normalizeCharacterProfileKey).filter(Boolean);
    for (const normalized of normalizedKeys) {
      if (/^(?:xb1|xb2|xb3|xbx|torna|fc|fr|guest)-char-/.test(normalized) && characterProfileCache.has(normalized)) {
        return characterProfileCache.get(normalized);
      }
    }
    let activeWorkId = '';
    try {
      const state = currentState();
      activeWorkId = resolveWorkId(state?.世界?.作品ID || state?.世界?.大版本);
    } catch {}
    if (activeWorkId) {
      for (const normalized of normalizedKeys) {
        const scoped = `${activeWorkId}::${normalized}`;
        if (characterProfileCache.has(scoped)) return characterProfileCache.get(scoped);
      }
    }
    for (const normalized of normalizedKeys) {
      if (characterProfileCache.has(normalized)) return characterProfileCache.get(normalized);
    }
    for (const rawKey of keys) {
      const guestFallback = getGuestFallbackProfile(rawKey);
      if (guestFallback) return guestFallback;
    }
    return null;
  }

  function mergeCharacterRecordFallback(primary, fallback) {
    if (!fallback || typeof fallback !== 'object' || Array.isArray(fallback)) {
      return hasUsefulStatusValue(primary) ? primary : fallback;
    }
    const result = primary && typeof primary === 'object' && !Array.isArray(primary)
      ? { ...primary }
      : {};
    Object.entries(fallback).forEach(([key, value]) => {
      if (key === '当前在场' || key === '详细版优先') {
        const normalize = key === '当前在场' ? normalizePresenceValue : Boolean;
        result[key] = normalize(result[key]) === true || normalize(value) === true;
        return;
      }
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        result[key] = mergeCharacterRecordFallback(result[key], value);
        return;
      }
      if (!hasUsefulStatusValue(result[key])) result[key] = value;
    });
    return result;
  }

  function hasUsefulStatusValue(value) {
    if (value === undefined || value === null) return false;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === 'object') return Object.keys(value).length > 0;
    const text = safeText(value).trim();
    return Boolean(text && !['未记录', '未设置', '未知'].includes(text));
  }

  function hasUsefulGenderValue(value) {
    const text = safeText(value).trim();
    return Boolean(text && !['未记录', '未设置', '未知', '未填写', '暂无', '无记录', '--', '—'].includes(text));
  }

  function mergeStatusValues(primary, fallback) {
    const result = fallback && typeof fallback === 'object' ? { ...fallback } : {};
    if (primary && typeof primary === 'object') {
      Object.entries(primary).forEach(([key, value]) => {
        if (hasUsefulStatusValue(value)) result[key] = value;
      });
    }
    return result;
  }

  const outfitSupplementPattern = /战损|凌乱|打湿|湿透|盘起|束起|散落|沾有|沾着|沾染|染上|撕裂|裂口|裂开|烧焦|烧痕|划痕|刮痕|残缺|缺口|尘土|灰尘|血迹|污痕|擦伤|淤伤|瘀伤|破损|磨损|松动|翻起|卷起/;

  function mergeSupplementalOutfitValue(primary, fallback) {
    const currentText = safeText(fallback).trim();
    const nextText = safeText(primary).trim();
    if (!currentText || !nextText) return '';
    if (currentText === nextText || currentText.includes(nextText) || nextText.includes(currentText)) {
      return currentText.length >= nextText.length ? currentText : nextText;
    }
    if (!outfitSupplementPattern.test(nextText)) return '';
    const existing = new Set(
      splitStatusSegments(currentText).map(value => value.replace(/[，,；;。！？、\s]/g, '')),
    );
    const additions = splitStatusSegments(nextText)
      .filter(value => !existing.has(value.replace(/[，,；;。！？、\s]/g, '')));
    return additions.length ? [currentText, ...additions].join('；') : currentText;
  }

  function mergeDetailedStatusValues(primary, fallback, options = {}) {
    const result = fallback && typeof fallback === 'object' ? { ...fallback } : {};
    if (primary && typeof primary === 'object') {
      Object.entries(primary).forEach(([key, value]) => {
        if (!hasUsefulStatusValue(value)) return;
        const current = result[key];
        const currentText = safeText(current).trim();
        const nextText = safeText(value).trim();
        if (options.preserveOutfitSupplements && currentText && nextText) {
          const mergedSupplement = mergeSupplementalOutfitValue(nextText, currentText);
          if (mergedSupplement) {
            result[key] = mergedSupplement;
            return;
          }
        }
        if (
          currentText
          && nextText
          && currentText !== nextText
          && currentText.includes(nextText)
          && currentText.length >= nextText.length + 6
        ) return;
        result[key] = value;
      });
    }
    return result;
  }

  function completeBodyProfile(primary, fallback, isPlayer = false) {
    const merged = mergeDetailedStatusValues(primary, fallback);
    return {
      身高: statusText(merged.身高, isPlayer ? '角色档案未填写具体数值' : '原作未公开具体数值'),
      体重: statusText(merged.体重, isPlayer ? '角色档案未填写具体数值' : '原作未公开具体数值'),
      躯体特征: statusText(
        normalizeBodyMetricsText(merged.躯体特征),
        isPlayer
          ? '胸围：未填写；腰围：未填写；臀围：未填写；罩杯：未填写'
          : '胸围：按设定；腰围：按设定；臀围：按设定；罩杯：按设定',
      ),
      核心水晶: statusText(merged.核心水晶, isPlayer ? '角色档案未填写核心水晶' : '未记录核心水晶'),
    };
  }

  function splitStatusSegments(value) {
    return safeText(value)
      .split(/[；;。\n]+/)
      .map(segment => segment.trim())
      .filter(Boolean);
  }

  function dedupeStatusSegments(value) {
    return compactStatusText(splitStatusSegments(value)).join('；');
  }

  function isCoreCrystalStatusText(value) {
    return /核心水晶|核心晶体|核心碎片|核心缺口|核心裂痕|核心裂纹|核心板|晶核|(?:菱形|倒三角(?:形)?|爪齿状|扭曲六角形|血红色|古老|圣杯形|红蓝|蓝色楔形|食人种)核心|(?:潘多莉亚|洛戈斯|普内玛)核心|以太熔炉|无(?:天然|体内|自身)?核心|不适用/.test(safeText(value));
  }

  function isLeakedCoreLoreSegment(segment) {
    const text = safeText(segment).trim();
    if (!text) return false;
    return /源自旧世界食人种|独立执掌起源半壁|冷枪击中胸口|已不受旧时代御刃者连结制约|机械族体征的科维斯士兵|命火刻印位于下巴，衔尾蛇连接|食人种核心，保留刃的力量|米诺斯是食人种，核心保留刃|旧刃身份和因多拉经历互相影响|阿玛尔萨斯不能凭旧御刃者关系命令他|当前生命结构、能量来源和受伤后果必须分开记录|核心或力量来源不是装饰品|失去、损伤或被强行夺取该来源时|远古异刃经巨神兽|亲眼见证过前世真与奥妮莉亚的岁月|没有核心水晶|没有异刃核心|与机神界生命维持系统相关|命火之钟和衔尾蛇之石|三位一体处理器中的本质单元|巨神比奥尼斯的灵魂/.test(text);
  }

  function isStandaloneCoreCrystalAccessorySegment(segment) {
    const text = safeText(segment).trim();
    if (!text) return false;
    if (/核心(?:金属)?固定(?:框|件)|核心(?:遮板|护板|胸甲|开口)/.test(text)) return false;
    if (isPureAccessoryStatusText(text)) return false;
    return isCoreCrystalStatusText(text);
  }

  function extractCoreCrystalStatus(value) {
    return splitStatusSegments(value).filter(isStandaloneCoreCrystalAccessorySegment).join('；');
  }

  function stripCoreCrystalStatus(value) {
    return splitStatusSegments(value).filter(segment => !isStandaloneCoreCrystalAccessorySegment(segment)).join('；');
  }

  function isPureAccessoryStatusText(value) {
    return /冠|头饰|发饰|耳环|耳饰|项链|戒指|手镯|臂环|手套|腰带|护符|饰品|挂饰|面具|眼罩|纹章|徽记|丝带|蝴蝶结|护臂|腕甲|颈饰|鞍具/.test(safeText(value));
  }

  function isConditionalOutfitStatusText(value) {
    return /战损|受损(?:时|后|状态)|受伤(?:时|后)|被卷入危险|灾难发生时|日常时|平时|通常|正式场合|必要时|只在实际|可能|可随|可增加|衣料常|衣物常|可带|进入[^。；]{0,20}(?:时|后)|在[^。；]{0,20}时/.test(safeText(value));
  }

  function stripConditionalOutfitStatus(value) {
    return splitStatusSegments(value).filter(segment => !isConditionalOutfitStatusText(segment)).join('；');
  }

  const legacyDefaultHairstyleFixes = new Map([
    ['xb2-char-pyra-001', {
      pattern: /深红长发自然垂落(?:，部分编束与额前发饰保持整洁|，额前发饰整齐|，前额两侧编入细辫，银金发饰压住额前碎发|，前额两侧有细编发，银金色发饰压住额前碎发)?/,
      replacement: '深红色短发，发尾贴合颈侧，保留额前和鬓侧细编发及银金发饰',
    }],
    ['xb2-char-mythra-001', {
      pattern: /浅金(?:色)?长发(?:，部分束成|束成)高马尾(?:，额前留出整齐碎发)?/,
      replacement: '浅金色长发自然散发垂落，额前保留整齐碎发',
    }],
  ]);

  function migrateLegacyDefaultHairstyle(profile, outfit) {
    const nextOutfit = outfit && typeof outfit === 'object' ? { ...outfit } : {};
    const profileId = normalizeCharacterProfileKey(profile?.id || profile?.name || '');
    const fix = legacyDefaultHairstyleFixes.get(profileId);
    const appearance = safeText(nextOutfit.外貌).trim();
    if (!fix || !appearance || appearance.includes(fix.replacement)) {
      return { outfit: nextOutfit, changed: false };
    }
    const migratedAppearance = appearance.replace(fix.pattern, fix.replacement);
    if (migratedAppearance === appearance) {
      return { outfit: nextOutfit, changed: false };
    }
    nextOutfit.外貌 = migratedAppearance;
    return { outfit: nextOutfit, changed: true };
  }

  function migrateCoreCrystalProfile(body, outfit) {
    const changedFields = {
      body: false,
      outfit: false,
    };
    const nextBody = body && typeof body === 'object' ? { ...body } : {};
    const nextOutfit = outfit && typeof outfit === 'object' ? { ...outfit } : {};
    let coreText = safeText(nextBody.核心水晶).trim();
    const append = (key, value) => {
      const text = safeText(value).trim();
      if (!text) return;
      const merged = dedupeStatusSegments(`${safeText(nextOutfit[key]).trim()}；${text}`);
      if (merged !== safeText(nextOutfit[key]).trim()) {
        nextOutfit[key] = merged;
        changedFields.outfit = true;
      }
    };

    if (coreText && !isCoreCrystalStatusText(coreText) && !/核心|晶核|共鸣印记/.test(coreText)) {
      append('外貌', coreText);
      coreText = '';
      changedFields.body = true;
    }

    const legacyBodyMark = safeText(nextBody.身体标记 || nextBody.特殊标记).trim();
    if (legacyBodyMark) {
      splitStatusSegments(legacyBodyMark).forEach(segment => {
        if (isCoreCrystalStatusText(segment)) {
          coreText = dedupeStatusSegments(`${coreText}；${segment}`);
          changedFields.body = true;
        } else if (isPureAccessoryStatusText(segment)) {
          append('饰品', segment);
        } else {
          append('外貌', segment);
        }
      });
    }

    const accessoryCore = extractCoreCrystalStatus(nextOutfit.饰品);
    if (accessoryCore) {
      coreText = dedupeStatusSegments(`${coreText}；${accessoryCore}`);
      nextOutfit.饰品 = stripCoreCrystalStatus(nextOutfit.饰品);
      changedFields.body = true;
      changedFields.outfit = true;
    }

    ['外貌', '上装', '下装', '饰品', '其他'].forEach(key => {
      const current = safeText(nextOutfit[key]).trim();
      let cleaned = stripConditionalOutfitStatus(current);
      if (key === '外貌') {
        cleaned = splitStatusSegments(cleaned)
          .filter(segment => !isLeakedCoreLoreSegment(segment))
          .join('；');
      }
      cleaned = dedupeStatusSegments(cleaned);
      if (cleaned !== current) {
        nextOutfit[key] = cleaned;
        changedFields.outfit = true;
      }
    });

    if (safeText(nextBody.核心水晶).trim() !== coreText) {
      nextBody.核心水晶 = coreText;
      changedFields.body = true;
    }
    if ('核心特征' in nextBody) {
      delete nextBody.核心特征;
      changedFields.body = true;
    }
    if ('身体标记' in nextBody || '特殊标记' in nextBody) {
      delete nextBody.身体标记;
      delete nextBody.特殊标记;
      changedFields.body = true;
    }
    return {
      body: nextBody,
      outfit: nextOutfit,
      changed: changedFields.body || changedFields.outfit,
    };
  }

  function completePrivateProfile(primary, fallback) {
    const merged = mergeStatusValues(primary, fallback);
    return {
      性爱经验: statusText(merged.性爱经验, '尚无性爱经验记录'),
      持久痕迹: normalizePersistentMarks(merged.持久痕迹),
      _总高潮次数: normalizedClimaxCount(merged._总高潮次数),
    };
  }

  function readSexLogs(...sources) {
    for (const source of sources) {
      if (!source || typeof source !== 'object') continue;
      const logs = source.性爱日志;
      if (logs && typeof logs === 'object' && !Array.isArray(logs)) return logs;
    }
    return {};
  }

  async function runPostUpdateHousekeeping(profiles, fingerprint, options = {}) {
    if (!findMvuData()?.data?.stat_data) return false;
    const forceTimestamp = options?.forceTimestamp === true;
    const settleClimaxReceipts = options?.settleClimaxReceipts === true;
    try {
      const result = await commitMvuChanges((data, meta) => {
        const state = data.stat_data;
        let changed = false;

        // 0. Reconcile universal pending climax events (receipt settlement & 100-threshold queueing)
        const prevFloorState = settleClimaxReceipts ? findPreviousFloorMvuStatData(meta?.option) : null;
        if (reconcilePendingClimaxEvents(state, prevFloorState, { settleReceipts: settleClimaxReceipts })) {
          changed = true;
        }

        // 1. Purge player mirror role records & legacy __player__ entry
        const roles = state?.角色状态;
        if (roles && typeof roles === 'object') {
          if (Object.prototype.hasOwnProperty.call(roles, PLAYER_CHARACTER_ID)) {
            delete roles[PLAYER_CHARACTER_ID];
            changed = true;
          }
          const mirrorIds = playerMirrorRoleIds(roles, state);
          if (mirrorIds.length) {
            mirrorIds.forEach(id => {
              delete roles[id];
            });
            changed = true;
          }
        }

        // 2. Purge legacy player-exclusive variables
        const ability = state?.能力;
        const identity = state?.身份;
        const hadAbilityTier = Boolean(ability && Object.prototype.hasOwnProperty.call(ability, '战斗力层级'));
        const identityFields = ['身体资料', '私密档案', '性爱日志'];
        if (hadAbilityTier) {
          delete ability.战斗力层级;
          changed = true;
        }
        if (identity && typeof identity === 'object') {
          identityFields.forEach(field => {
            if (Object.prototype.hasOwnProperty.call(identity, field)) {
              delete identity[field];
              changed = true;
            }
          });
        }

        // 3. Sync event <-> node progression
        if (syncEventToNode(state)) changed = true;

        // 4. Hydrate character profile records from worldbook cache
        if (fingerprint && profiles && roles && typeof roles === 'object') {
          if (canonicalizeCharacterRoleRecords(roles, profiles)) changed = true;
          Object.entries(roles).forEach(([id, record]) => {
            if (!record || typeof record !== 'object') return;
            if (id === PLAYER_CHARACTER_ID) return;
            let body = record.身体资料 && typeof record.身体资料 === 'object' ? record.身体资料 : {};
            let outfit = record.外观与衣着 && typeof record.外观与衣着 === 'object' ? record.外观与衣着 : {};
            const migrated = migrateCoreCrystalProfile(body, outfit);
            body = migrated.body;
            outfit = migrated.outfit;
            if (migrated.changed) {
              record.身体资料 = body;
              record.外观与衣着 = outfit;
              changed = true;
            }
            const profile = characterProfileFor(id, record.显示名, record.名称);
            if (!profile) return;
            if (!hasUsefulGenderValue(record.性别) && hasUsefulGenderValue(profile.gender)) {
              record.性别 = safeText(profile.gender).trim();
              changed = true;
            }
            if (syncArrivalHistory(record, id, state.世界)) changed = true;
            if (applyStarterLoadoutToRecord(record, profile, state.世界)) changed = true;
            const profileCombatPower = safeText(profile.combatPower).trim();
            const baseCombatPower = hasUsefulStatusValue(record.战力基准)
              ? normalizeCombatTier(record.战力基准)
              : normalizeCombatTier(profileCombatPower || record._战斗力);
            if (record.战力基准 !== baseCombatPower) {
              record.战力基准 = baseCombatPower;
              changed = true;
            }
            const recordAffinity = normalizeAffinityStatus(
              record.御刃者契合度 || profile.affinity,
              baseCombatPower,
              { affinityLinkable: runtimeAffinityLinkable(record, profile) },
            );
            if (record.御刃者契合度 !== recordAffinity) {
              record.御刃者契合度 = recordAffinity;
              changed = true;
            }
            const combatDamage = Math.max(0, Math.min(31, Math.trunc(Number(record.战力折损) || 0)));
            if (record.战力折损 !== combatDamage) {
              record.战力折损 = combatDamage;
              changed = true;
            }
            const nextRecordCombatPower = resolveCurrentCombatPower(
              baseCombatPower,
              recordAffinity,
              combatDamage,
              record._战斗力,
              baseCombatPower,
            );
            if (record._战斗力 !== nextRecordCombatPower) {
              record._战斗力 = nextRecordCombatPower;
              changed = true;
            }
            const hasForm = Boolean(record.当前形态 && recordFormGroup(id, state, record));
            const migratedHair = hasForm ? { outfit } : migrateLegacyDefaultHairstyle(profile, outfit);
            outfit = migratedHair.outfit;
            if (migratedHair.changed) changed = true;
            Object.entries(profile.body ?? {}).forEach(([key, value]) => {
              if (hasForm && body[key]) return;
              const currentText = safeText(body[key]).trim();
              const nextText = safeText(value).trim();
              const shouldShrinkVerboseCore = key === '核心水晶'
                && currentText.length > 40
                && nextText.length > 0
                && nextText.length <= 36
                && currentText !== nextText;
              if (
                hasUsefulStatusValue(value)
                && (
                  !hasUsefulStatusValue(body[key])
                  || shouldShrinkVerboseCore
                  || (currentText && nextText && nextText !== currentText && nextText.includes(currentText) && nextText.length >= currentText.length + 6)
                )
              ) {
                body[key] = value;
                changed = true;
              }
            });
            Object.entries(profile.outfit ?? {}).forEach(([key, value]) => {
              if (hasForm && outfit[key]) return;
              const currentText = safeText(outfit[key]).trim();
              const nextText = safeText(value).trim();
              const mergedSupplement = mergeSupplementalOutfitValue(currentText, nextText);
              if (mergedSupplement && mergedSupplement !== currentText) {
                outfit[key] = mergedSupplement;
                changed = true;
                return;
              }
              if (
                hasUsefulStatusValue(value)
                && (
                  !hasUsefulStatusValue(outfit[key])
                  || (currentText && nextText && nextText !== currentText && nextText.includes(currentText) && nextText.length >= currentText.length + 6)
                )
              ) {
                outfit[key] = value;
                changed = true;
              }
            });
            record.身体资料 = body;
            record.外观与衣着 = outfit;
          });
        }

        // 5. Sync frozen chapter exit condition from worldbook cache
        const expectedExit = resolveChapterExitCondition(state);
        if (expectedExit) {
          state.剧情状态 ??= {};
          if (safeText(state.剧情状态.终止条件).trim() !== expectedExit) {
            state.剧情状态.终止条件 = expectedExit;
            changed = true;
          }
        }

        return changed;
      }, { source: 'post-update-housekeeping', forceTimestamp });
      if (result.changed) {
        if (fingerprint) characterProfileHydrationFingerprint = fingerprint;
        lastStatusState = null;
        statusStateByChat.delete(currentChatKey());
        refreshStatusBars(result.data?.stat_data ?? null);
      }
      return result.changed;
    } catch (error) {
      characterProfileHydrationFingerprint = '';
      console.warn('[Xenoblade world] Failed to run batched post-update housekeeping', error);
      return false;
    }
  }

  async function refreshCharacterProfiles(force = false, options = {}) {
    if (characterProfileRefreshPromise) {
      if (options?.settleClimaxReceipts === true) {
        await characterProfileRefreshPromise.catch(() => undefined);
        await runPostUpdateHousekeeping(characterProfileCache, characterProfileFingerprint, options);
        return characterProfileCache;
      }
      return characterProfileRefreshPromise;
    }
    characterProfileRefreshPromise = (async () => {
      const name = await resolveWorldbookName();
      let liveEntries = [];
      if (name && typeof getWorldbook === 'function') {
        try {
          liveEntries = await readWorldbookCached(name, force);
        } catch (error) {
          console.warn('[Xenoblade world] Failed to read bound worldbook, falling back to embedded entries', error);
        }
      }
      const entries = mergeEntriesWithEmbeddedFallback(liveEntries);
      if (!entries.length) {
        if (force) {
          characterProfileCache = new Map();
          characterProfileFingerprint = '';
          plotEntryCache = new Map();
          plotEntryFingerprint = '';
        }
        await runPostUpdateHousekeeping(null, '', options);
        return characterProfileCache;
      }
      try {
        const fingerprint = worldbookFingerprint(entries);
        if (!force && fingerprint && fingerprint === characterProfileFingerprint) {
          if (plotEntryFingerprint !== fingerprint || !plotEntryCache.size) {
            plotEntryCache = buildPlotEntryCache(entries);
            plotEntryFingerprint = fingerprint;
          }
          await runPostUpdateHousekeeping(characterProfileCache, fingerprint, options);
          return characterProfileCache;
        }
        characterProfileCache = buildCharacterProfileCache(entries);
        characterProfileFingerprint = fingerprint;
        plotEntryCache = buildPlotEntryCache(entries);
        plotEntryFingerprint = fingerprint;
        await runPostUpdateHousekeeping(characterProfileCache, fingerprint, options);
      } catch (error) {
        console.warn('[Xenoblade world] Failed to refresh character profiles from worldbook', error);
      }
      return characterProfileCache;
    })().finally(() => {
      characterProfileRefreshPromise = null;
    });
    return characterProfileRefreshPromise;
  }

  async function purgePlayerMirrorRoleRecords() {
    if (!findMvuData()?.data?.stat_data) return [];
    try {
      const result = await commitMvuChanges(data => {
        const state = data.stat_data;
        const roles = state?.角色状态;
        if (!roles || typeof roles !== 'object') return [];
        const mirrorIds = playerMirrorRoleIds(roles, state);
        if (!mirrorIds.length) return [];
        mirrorIds.forEach(id => {
          delete roles[id];
        });
        return mirrorIds;
      }, { source: 'player-mirror-purge' });
      return Array.isArray(result.mutatorResult) ? result.mutatorResult : [];
    } catch (error) {
      console.warn('[Xenoblade world] Failed to remove player mirror role records', error);
      return [];
    }
  }

  async function purgePlayerExclusiveVariables() {
    if (!findMvuData()?.data?.stat_data) return;
    try {
      await commitMvuChanges(data => {
        const state = data.stat_data;
        const ability = state?.能力;
        const identity = state?.身份;
        const had__player__ = Boolean(state?.角色状态 && Object.prototype.hasOwnProperty.call(state.角色状态, PLAYER_CHARACTER_ID));
        const hadAbilityTier = Boolean(ability && Object.prototype.hasOwnProperty.call(ability, '战斗力层级'));
        const identityFields = ['身体资料', '私密档案', '性爱日志'];
        const removedIdentityFields = identity && typeof identity === 'object'
          ? identityFields.filter(field => Object.prototype.hasOwnProperty.call(identity, field))
          : [];
        if (!had__player__ && !hadAbilityTier && !removedIdentityFields.length) return false;
        if (had__player__) delete state.角色状态[PLAYER_CHARACTER_ID];
        if (hadAbilityTier) delete ability.战斗力层级;
        removedIdentityFields.forEach(field => {
          delete identity[field];
        });
        return true;
      }, { source: 'legacy-player-field-purge' });
    } catch (error) {
      console.warn('[Xenoblade world] Failed to remove legacy player-exclusive variables', error);
    }
  }

  async function hydrateCharacterProfileRecords(profiles, fingerprint) {
    if (!fingerprint) return;
    if (!findMvuData()?.data?.stat_data) return;
    try {
      const result = await commitMvuChanges(data => {
        const state = data.stat_data;
        const roles = state?.角色状态;
        if (!roles || typeof roles !== 'object') return false;
        let changed = canonicalizeCharacterRoleRecords(roles, profiles);
        Object.entries(roles).forEach(([id, record]) => {
          if (!record || typeof record !== 'object') return;
          if (id === PLAYER_CHARACTER_ID) return;
          let body = record.身体资料 && typeof record.身体资料 === 'object' ? record.身体资料 : {};
          let outfit = record.外观与衣着 && typeof record.外观与衣着 === 'object' ? record.外观与衣着 : {};
          const migrated = migrateCoreCrystalProfile(body, outfit);
          body = migrated.body;
          outfit = migrated.outfit;
          if (migrated.changed) {
            record.身体资料 = body;
            record.外观与衣着 = outfit;
            changed = true;
          }
          const baseProfile = characterProfileFor(id, record.显示名, record.名称);
          if (!baseProfile) return;
          const mGroup = recordFormGroup(id, state, record);
          const mActiveForm = mGroup && record.当前形态 ? findFormInGroup(mGroup, record.当前形态) : null;
          const profile = mActiveForm
            ? {
              ...baseProfile,
              name: mActiveForm.displayName,
              combatPower: mActiveForm.combatPower || baseProfile.combatPower,
              gender: mActiveForm.gender || baseProfile.gender,
              body: {
                ...(baseProfile.body || {}),
                ...(mActiveForm.height ? { 身高: mActiveForm.height } : {}),
                ...(mActiveForm.weight ? { 体重: mActiveForm.weight } : {}),
                ...(mActiveForm.bodyMetrics ? { 躯体特征: mActiveForm.bodyMetrics } : {}),
                ...(mActiveForm.coreCrystal ? { 核心水晶: mActiveForm.coreCrystal } : {}),
              },
              outfit: {
                ...(baseProfile.outfit || {}),
                ...(mActiveForm.appearance ? { 外貌: mActiveForm.appearance } : {}),
                ...(mActiveForm.outfitTop ? { 上装: mActiveForm.outfitTop } : {}),
                ...(mActiveForm.outfitBottom ? { 下装: mActiveForm.outfitBottom } : {}),
                ...(mActiveForm.outfitAccessory ? { 饰品: mActiveForm.outfitAccessory } : {}),
                ...(mActiveForm.outfitOther ? { 其他: mActiveForm.outfitOther } : {}),
              },
            }
            : baseProfile;
          if (!hasUsefulGenderValue(record.性别) && hasUsefulGenderValue(profile.gender)) {
            record.性别 = safeText(profile.gender).trim();
            changed = true;
          }
          if (syncArrivalHistory(record, id, state.世界)) changed = true;
          if (applyStarterLoadoutToRecord(record, profile, state.世界)) changed = true;
          const profileCombatPower = safeText(profile.combatPower).trim();
          const baseCombatPower = hasUsefulStatusValue(record.战力基准)
            ? normalizeCombatTier(record.战力基准)
            : normalizeCombatTier(profileCombatPower || record._战斗力);
          if (record.战力基准 !== baseCombatPower) {
            record.战力基准 = baseCombatPower;
            changed = true;
          }
          const recordAffinity = normalizeAffinityStatus(
            record.御刃者契合度 || profile.affinity,
            baseCombatPower,
            { affinityLinkable: runtimeAffinityLinkable(record, profile) },
          );
          if (record.御刃者契合度 !== recordAffinity) {
            record.御刃者契合度 = recordAffinity;
            changed = true;
          }
          const combatDamage = Math.max(0, Math.min(31, Math.trunc(Number(record.战力折损) || 0)));
          if (record.战力折损 !== combatDamage) {
            record.战力折损 = combatDamage;
            changed = true;
          }
          const nextRecordCombatPower = resolveCurrentCombatPower(
            baseCombatPower,
            recordAffinity,
            combatDamage,
            record._战斗力,
            baseCombatPower,
          );
          if (record._战斗力 !== nextRecordCombatPower) {
            record._战斗力 = nextRecordCombatPower;
            changed = true;
          }
          const migratedHair = migrateLegacyDefaultHairstyle(profile, outfit);
          outfit = migratedHair.outfit;
          if (migratedHair.changed) changed = true;
          Object.entries(profile.body ?? {}).forEach(([key, value]) => {
            const currentText = safeText(body[key]).trim();
            const nextText = safeText(value).trim();
            const shouldShrinkVerboseCore = key === '核心水晶'
              && currentText.length > 40
              && nextText.length > 0
              && nextText.length <= 36
              && currentText !== nextText;
            if (
              hasUsefulStatusValue(value)
              && (
                !hasUsefulStatusValue(body[key])
                || shouldShrinkVerboseCore
                || (currentText && nextText && nextText !== currentText && nextText.includes(currentText) && nextText.length >= currentText.length + 6)
              )
            ) {
              body[key] = value;
              changed = true;
            }
          });
          Object.entries(profile.outfit ?? {}).forEach(([key, value]) => {
            const currentText = safeText(outfit[key]).trim();
            const nextText = safeText(value).trim();
            const mergedSupplement = mergeSupplementalOutfitValue(currentText, nextText);
            if (mergedSupplement && mergedSupplement !== currentText) {
              outfit[key] = mergedSupplement;
              changed = true;
              return;
            }
            if (
              hasUsefulStatusValue(value)
              && (
                !hasUsefulStatusValue(outfit[key])
                || (currentText && nextText && nextText !== currentText && nextText.includes(currentText) && nextText.length >= currentText.length + 6)
              )
            ) {
              outfit[key] = value;
              changed = true;
            }
          });
          record.身体资料 = body;
          record.外观与衣着 = outfit;
        });
        return changed;
      }, { source: 'character-profile-hydration' });
      if (result.changed) {
        characterProfileHydrationFingerprint = fingerprint;
        lastStatusState = null;
        statusStateByChat.delete(currentChatKey());
        refreshStatusBars(result.data?.stat_data ?? null);
      }
    } catch (error) {
      characterProfileHydrationFingerprint = '';
      console.warn('[Xenoblade world] Failed to hydrate character MVU profiles from worldbook', error);
    }
  }

  function pairVariant(entry) {
    const meta = entryMeta(entry);
    if (!meta.pairId) return '';
    const variant = safeText(meta.variant || meta.form).toLowerCase();
    if (['detailed', 'detail', 'pro', '详细'].includes(variant)) return 'detailed';
    if (['brief', 'lite', '缩略', 'short'].includes(variant)) return 'brief';
    const kind = safeText(meta.kind).toLowerCase();
    if (['character-detailed', 'character-detail'].includes(kind)) return 'detailed';
    if (['character-brief', 'character-lite', 'character-short'].includes(kind)) return 'brief';
    return '';
  }

  function stableNumber(value, pattern) {
    const match = safeText(value).match(pattern);
    return match ? Number(match[1]) : 0;
  }

  function storyId(prefix, chapter, stage) {
    return `${prefix}-C${String(chapter).padStart(2, '0')}-${stage}`;
  }

  function shouldEnforceEventNodeSync(state) {
    const control = state?.控制 ?? {};
    const mode = safeText(state?.世界?.模式).trim();
    return !isFreeWorld(state) && !control.自由探索模式
      && !control.后日谈模式
      && !['自由探索', '后日谈', '性爱场景'].includes(mode);
  }

  const PROTAGONIST_BY_WORK = Object.freeze({
    xb1: 'XB1-CHAR-SHULK-001',
    xb2: 'XB2-CHAR-REX-001',
    xb3: 'XB3-CHAR-NOAH-001',
    xbx: 'XBX-CHAR-CROSS-001',
    torna: 'TORNA-CHAR-ADDAM-001',
    fc: 'XB1-CHAR-SHULK-001',
    fr: 'FR-CHAR-MATTHEW-001',
  });

  const ALL_MALE_PROTAGONIST_IDS = new Set([
    'XB1-CHAR-SHULK-001',
    'FR-CHAR-SHULK-001',
    'XB2-CHAR-REX-001',
    'FR-CHAR-REX-001',
    'XB3-CHAR-NOAH-001',
    'XBX-CHAR-CROSS-001',
    'TORNA-CHAR-ADDAM-001',
    'FR-CHAR-MATTHEW-001',
  ]);

  const PLAYED_PROTAGONIST_ALIAS_MAP = Object.freeze([
    ['XB1-CHAR-SHULK-001', ['修尔克', '舒尔克', 'shulk']],
    ['XB1-CHAR-FIORA-001', ['菲奥伦', 'fiora']],
    ['XB1-CHAR-MELIA-001', ['梅里亚', '梅莉亚', 'melia']],
    ['XB2-CHAR-REX-001', ['莱克斯', '雷克斯', 'rex']],
    ['XB2-CHAR-PYRA-001', ['焰', 'pyra']],
    ['XB2-CHAR-MYTHRA-001', ['光', 'mythra']],
    ['XB2-CHAR-NIA-001', ['尼娅', '尼亚', 'nia']],
    ['XB3-CHAR-NOAH-001', ['诺亚', 'noah']],
    ['XB3-CHAR-MIO-001', ['弥央', 'mio']],
    ['XBX-CHAR-CROSS-001', ['克罗斯', 'cross']],
    ['XBX-CHAR-ELMA-001', ['艾尔玛', 'elma']],
    ['TORNA-CHAR-LORA-001', ['劳拉', '罗拉', 'lora']],
    ['TORNA-CHAR-ADDAM-001', ['阿德尔', 'addam']],
    ['FR-CHAR-MATTHEW-001', ['马修', 'matthew']],
    ['FR-CHAR-A-001', ['a', '艾']],
  ]);

  const ERA_VARIANT_GROUPS = Object.freeze([
    { works: { xb1: 'XB1-CHAR-SHULK-001', fc: 'XB1-CHAR-SHULK-001', fr: 'FR-CHAR-SHULK-001' }, defaultId: 'XB1-CHAR-SHULK-001' },
    { works: { xb1: 'XB1-CHAR-MELIA-001', fc: 'XB1-CHAR-MELIA-001', xb3: 'XB3-CHAR-MELIA-001' }, defaultId: 'XB1-CHAR-MELIA-001' },
    { works: { xb2: 'XB2-CHAR-REX-001', fr: 'FR-CHAR-REX-001' }, defaultId: 'XB2-CHAR-REX-001' },
    { works: { xb2: 'XB2-CHAR-NIA-001', xb3: 'XB3-CHAR-NIA-001' }, defaultId: 'XB2-CHAR-NIA-001' },
    { works: { xb2: 'XB2-CHAR-JIN-001', torna: 'TORNA-CHAR-JIN-001' }, defaultId: 'XB2-CHAR-JIN-001' },
    { works: { xb2: 'XB2-CHAR-MYTHRA-001', torna: 'TORNA-CHAR-MYTHRA-001' }, defaultId: 'XB2-CHAR-MYTHRA-001' },
    { works: { xb2: 'XB2-CHAR-MALOS-001', torna: 'TORNA-CHAR-MALOS-001' }, defaultId: 'XB2-CHAR-MALOS-001' },
    { works: { xb2: 'XB2-CHAR-AMALTHUS-001', torna: 'TORNA-CHAR-AMALTHUS-001' }, defaultId: 'XB2-CHAR-AMALTHUS-001' },
    { works: { xb2: 'XB2-CHAR-AZURDA-001', torna: 'TORNA-CHAR-AZURDA-001' }, defaultId: 'XB2-CHAR-AZURDA-001' },
    { works: { xb2: 'XB2-CHAR-BRIGHID-001', torna: 'TORNA-CHAR-BRIGHID-001' }, defaultId: 'XB2-CHAR-BRIGHID-001' },
    { works: { xb2: 'XB2-CHAR-AEGAEON-001', torna: 'TORNA-CHAR-AEGAEON-001' }, defaultId: 'XB2-CHAR-AEGAEON-001' },
    { works: { xb2: 'XB2-CHAR-LORA-001', torna: 'TORNA-CHAR-LORA-001' }, defaultId: 'XB2-CHAR-LORA-001' },
    { works: { xb2: 'XB2-CHAR-MIKHAIL-001', torna: 'TORNA-CHAR-MIKHAIL-001' }, defaultId: 'XB2-CHAR-MIKHAIL-001' },
    { works: { xb2: 'XB2-CHAR-FAN-001', torna: 'TORNA-CHAR-HAZE-001' }, defaultId: 'XB2-CHAR-FAN-001' },
    { works: { xb2: 'XB2-CHAR-COLE-001', torna: 'TORNA-CHAR-MINOTH-001' }, defaultId: 'XB2-CHAR-COLE-001' },
  ]);

  const ERA_VARIANT_BY_ID = new Map(
    ERA_VARIANT_GROUPS.flatMap(group => (
      [...new Set([group.defaultId, ...Object.values(group.works)])].map(id => [id, group])
    )),
  );

  const WORK_NATIVE_SHARED_CHARACTERS = Object.freeze({
    fc: new Set(['XB1-CHAR-SHULK-001', 'XB1-CHAR-MELIA-001']),
    fr: new Set(['XB3-CHAR-RIKU-001', 'XB3-CHAR-N-001', 'XB3-CHAR-Z-001']),
    xb1: new Set(['FC-CHAR-TYREA-001']),
  });

  function eraVariantBlocked(pairId, currentWorkId) {
    const group = ERA_VARIANT_BY_ID.get(safeText(pairId).trim());
    if (!group) return false;
    const activeId = group.works[currentWorkId] ?? group.defaultId;
    return safeText(pairId).trim() !== activeId;
  }

  function minimumEventForNode(workId, chapter, node) {
    const resolvedWorkId = resolveWorkId(workId);
    if (resolvedWorkId === 'xb2') {
      return XB2_MINIMUM_EVENT_BY_NODE[chapter]?.[node] ?? 0;
    }
    return Number(node) > 0 ? Math.max(1, Number(node)) : 0;
  }

  function syncEventToNode(state) {
    if (!shouldEnforceEventNodeSync(state)) return false;
    const plot = state?.剧情状态;
    if (!plot || typeof plot !== 'object') return false;
    const workId = resolveWorkId(state.世界?.作品ID || state.世界?.大版本);
    if (isSandboxChapterWork(workId)) return false;
    const prefix = workCode(workId);
    const chapter = Math.max(1, Math.min(chapterCount(workId), Number(state.世界?.章节号) || 1));
    const currentNode = stableNumber(plot.当前节点, /-N(\d{2})$/);
    const currentEvent = stableNumber(plot.当前事件, /-E(\d{2})$/);
    const minimumEvent = minimumEventForNode(workId, chapter, currentNode);
    if (!currentNode || !minimumEvent || currentEvent >= minimumEvent) return false;
    plot.上一事件 = plot.当前事件 || plot.上一事件 || '';
    plot.当前事件 = storyId(prefix, chapter, `E${String(minimumEvent).padStart(2, '0')}`);
    return true;
  }

  async function enforceEventNodeSync() {
    if (!findMvuData()?.data?.stat_data) return false;
    const result = await commitMvuChanges(
      data => syncEventToNode(data.stat_data),
      { source: 'event-node-sync' },
    );
    return result.changed;
  }

  function storyEntryVisible(meta, state) {
    const currentWorkId = resolveWorkId(state.世界?.作品ID || state.世界?.大版本);
    if (meta.work && resolveWorkId(meta.work) !== currentWorkId) return false;
    const currentChapter = Math.max(1, Math.min(chapterCount(currentWorkId), Number(state.世界?.章节号) || 1));
    if (isFreeWorld(state)) return ['location', 'map-edge', 'resource', 'world-rule'].includes(meta.kind);
    if (meta.kind === 'location' || meta.kind === 'map-edge' || meta.kind === 'resource') {
      return !meta.chapter || meta.chapter <= currentChapter;
    }
    if (meta.kind === 'world-rule') return !meta.chapter || meta.chapter <= currentChapter;
    if (!meta.chapter || meta.chapter > currentChapter) return false;
    if (meta.kind === 'story-chapter') return meta.chapter === currentChapter;

    if (meta.kind === 'story-event') {
      const currentEvent = stableNumber(state.剧情状态?.当前事件, /-E(\d{2})/);
      return meta.chapter === currentChapter
        && meta.eventNumber === (currentEvent || 1);
    }
    if (meta.kind === 'story-node') {
      const currentNode = stableNumber(state.剧情状态?.当前节点, /-N(\d{2})/);
      return meta.chapter === currentChapter
        && meta.nodeNumber === (currentNode || 1);
    }
    return false;
  }

  function isSameCharacterIdentity(leftId, rightId) {
    const a = safeText(leftId).trim();
    const b = safeText(rightId).trim();
    if (!a || !b) return false;
    if (a === b) return true;
    const leftGroup = ERA_VARIANT_BY_ID.get(a);
    const rightGroup = ERA_VARIANT_BY_ID.get(b);
    return Boolean(leftGroup && rightGroup && leftGroup === rightGroup);
  }

  function resolvePlayedProtagonistId(state) {
    const worldline = state?.世界线 ?? {};
    const explicit = safeText(worldline.扮演原著主角ID).trim();
    if (explicit) return explicit;
    const mode = safeText(worldline.原著主角处理模式).trim();
    if (mode !== '扮演原著主角' && worldline.是否是原著主角 !== true) return '';
    const rawName = safeText(state?.身份?.姓名).trim();
    const lowerName = rawName.toLowerCase();
    if (!lowerName) return '';
    const profile = characterProfileFor(rawName);
    if (profile?.id) return profile.id;
    const found = PLAYED_PROTAGONIST_ALIAS_MAP.find(([, aliases]) => aliases.includes(lowerName));
    return found ? found[0] : '';
  }

  function isPlayOriginalMode(state) {
    const worldline = state?.世界线 ?? {};
    return safeText(worldline.原著主角处理模式).trim() === '扮演原著主角'
      || worldline.是否是原著主角 === true;
  }

  function worldlineModeLabel(state) {
    const worldline = state?.世界线 ?? {};
    const mode = safeText(worldline.原著主角处理模式).trim();
    if (isPlayOriginalMode(state)) {
      const name = safeText(state?.身份?.姓名).trim();
      return name ? `扮演本人·${name}` : '扮演原著主角';
    }
    if (mode === '不存在') return '原著男主不存在';
    if (mode === '存在且不顶替') return '原著主角共存';
    return '顶替原著男主';
  }

  function resolveMultiFormWorldbookBlocker(pairId, state) {
    const cleanPair = safeText(pairId).trim();
    if (!cleanPair) return '';
    const roles = state?.角色状态 && typeof state.角色状态 === 'object' ? state.角色状态 : {};
    for (const group of MULTI_FORM_GROUPS) {
      const formEntry = group.forms.find(f => f.wbPairId === cleanPair)
        || (group.roleId === cleanPair ? group.forms[0] : null);
      if (!formEntry) continue;
      const roleKey = resolveMultiFormRoleKey(state, group.roleId);
      const rec = roleKey ? roles[roleKey] : null;
      if (rec && rec.当前形态) {
        const activeForm = resolveActiveFormForRecord(group, rec, roleKey);
        if (activeForm && activeForm.wbPairId && activeForm.wbPairId !== cleanPair) {
          if (!group.unifyStorageToPrimary && roles[cleanPair] && typeof roles[cleanPair] === 'object' && !roles[cleanPair].当前形态) {
            continue;
          }
          return '非当前激活形态';
        }
      } else if (group.isGuest) {
        const guestSel = getOpeningGuestSelectionsRaw(state)[group.roleId];
        const prefForm = (guestSel?.initialForm && findFormInGroup(group, guestSel.initialForm))
          || findFormInGroup(group, group.defaultFormId)
          || group.forms[0];
        if (prefForm && prefForm.wbPairId && prefForm.wbPairId !== cleanPair) {
          return '非当前激活形态';
        }
      }
    }
    return '';
  }

  function characterVisible(meta, state) {
    if (meta.isGuest || meta.work === 'guest' || /^GUEST-CHAR-/i.test(safeText(meta.pairId))) {
      return !isGuestDisabledInOpening(meta.pairId, state);
    }
    const currentWorkId = resolveWorkId(state.世界?.作品ID || state.世界?.大版本);
    if (isFreeWorld(state)) return meta.pairId !== resolvePlayedProtagonistId(state);
    if (eraVariantBlocked(meta.pairId, currentWorkId)) return false;
    const crossWorkEnabled = state.控制?.跨作品启用 !== false;
    const isNativeToWork = !meta.work
      || resolveWorkId(meta.work) === currentWorkId
      || Boolean(WORK_NATIVE_SHARED_CHARACTERS[currentWorkId]?.has(meta.pairId));
    if (!isNativeToWork && !crossWorkEnabled) return false;
    if (isPlayOriginalMode(state)) {
      const playedId = resolvePlayedProtagonistId(state);
      if (playedId && isSameCharacterIdentity(meta.pairId, playedId)) return false;
      return true;
    }
    const worldline = state.世界线 ?? {};
    const mode = safeText(worldline.原著主角处理模式).trim();
    const isCoexist = mode === '存在且不顶替';
    if (isCoexist) return true;
    if (ALL_MALE_PROTAGONIST_IDS.has(meta.pairId)) return false;
    return true;
  }

  function characterGroupBlocker(group, state) {
    if (group.meta?.isGuest || group.meta?.work === 'guest' || /^GUEST-CHAR-/i.test(safeText(group.pairId))) {
      if (isGuestDisabledInOpening(group.pairId, state)) return '开局未启用';
    }
    const currentWorkId = resolveWorkId(state.世界?.作品ID || state.世界?.大版本);
    if (!isFreeWorld(state) && eraVariantBlocked(group.pairId, currentWorkId)) return '跨时代互斥';
    const multiFormBlocker = resolveMultiFormWorldbookBlocker(group.pairId, state);
    if (multiFormBlocker) return multiFormBlocker;
    if (!characterVisible(group.meta, state)) {
      if (isPlayOriginalMode(state)) {
        const playedId = resolvePlayedProtagonistId(state);
        if (playedId && isSameCharacterIdentity(group.pairId, playedId)) return '玩家扮演本人';
      }
      return '世界线排除';
    }
    return '';
  }

  function characterPresenceForGroup(group, state) {
    const roles = state.角色状态;
    if (!roles || typeof roles !== 'object') return false;
    const profile = characterProfileFor(group.pairId, group.name);
    const mfGroup = recordFormGroup(group.pairId, state, { 显示名: group.name });
    if (isFreeWorld(state)) {
      const record = roles[group.pairId] || (mfGroup && roles[mfGroup.roleId]);
      return Boolean(record && inferPresenceFromRecords([record], { currentLocation: resolveWorldLocation(state.世界, '未记录地点') }));
    }
    const aliases = new Set([
      group.pairId,
      group.name,
      profile?.id,
      profile?.name,
      ...(mfGroup?.isGuest ? [mfGroup.roleId, ...mfGroup.aliases] : []),
      ...(Array.isArray(profile?.aliases) ? profile.aliases : []),
    ].map(normalizeCharacterProfileKey).filter(Boolean));
    const records = Object.entries(roles)
      .filter(([id, record]) => (
        record
        && typeof record === 'object'
        && (
          aliases.has(normalizeCharacterProfileKey(id))
          || aliases.has(normalizeCharacterProfileKey(record.显示名))
          || aliases.has(normalizeCharacterProfileKey(record.名称))
          || (
            Array.isArray(record.别名)
            && record.别名.some(alias => aliases.has(normalizeCharacterProfileKey(alias)))
          )
        )
      ))
      .map(([, record]) => record);
    return inferPresenceFromRecords(records, {
      currentLocation: resolveWorldLocation(state.世界, '未记录地点'),
    });
  }

  function characterRecentActivityForGroup(group, messages) {
    const profile = characterProfileFor(group.pairId, group.name);
    const names = [...new Set([
      group.name,
      group.meta?.character,
      profile?.name,
      ...(Array.isArray(profile?.aliases) ? profile.aliases : []),
    ].map(value => safeText(value).trim()).filter(value => value && !/^(?:XB1|XB2|XB3|XBX|TORNA|FC|FR|GUEST)-CHAR-/i.test(value)))];
    const recent = recentChatText(messages);
    let mentioned = false;
    let recentIndex = -1;
    names.forEach(name => {
      const index = recent.lastIndexOf(name);
      if (index < 0) return;
      mentioned = true;
      recentIndex = Math.max(recentIndex, index);
    });

    const latestAssistant = [...messages]
      .reverse()
      .find(message => !message.isUser && !message.isSystem)?.message ?? '';
    const actionPattern = /(?:出现|现身|登场|走来|靠近|站在|停下|转身|看向|望向|抬起|伸手|点头|摇头|皱眉|微笑|开口|说话|问道|回答|回应|沉默|握紧|拔出|挥动|走向)/;
    let latestMentionIndex = -1;
    let latestActive = false;
    names.forEach(name => {
      const index = latestAssistant.lastIndexOf(name);
      if (index < 0) return;
      latestMentionIndex = Math.max(latestMentionIndex, index);
      const context = latestAssistant.slice(
        Math.max(0, index - 56),
        Math.min(latestAssistant.length, index + name.length + 80),
      );
      const afterName = latestAssistant.slice(index + name.length, index + name.length + 8);
      const beforeName = latestAssistant.slice(Math.max(0, index - 8), index);
      if (
        actionPattern.test(context)
        || /^\s*[：:]?\s*[「“『]/.test(afterName)
        || /[”」』]\s*[，,]?\s*$/.test(beforeName)
      ) {
        latestActive = true;
      }
    });

    return {
      mentioned,
      recentIndex,
      latestMentioned: latestMentionIndex >= 0,
      latestMentionIndex,
      latestActive,
    };
  }

  let cachedWorldbookGroups = [];
  let lastWorldbookTokenReport = {
    totalEntries: 0,
    activeEntries: 0,
    estimatedTokens: 0,
    totalTokens: 0,
    permanentProIds: [],
    permanentProNames: [],
    activeProNames: [],
    stickyNames: [],
    stickyQueue: {},
  };

  function defaultWorldbookCtrlState() {
    return { permanentProIds: [], stickyQueue: Object.create(null) };
  }

  function sanitizeWorldbookCtrlState(raw) {
    const perm = [];
    const permSeen = new Set();
    if (Array.isArray(raw?.permanentProIds)) {
      raw.permanentProIds.forEach(id => {
        const clean = safeText(id).trim();
        if (isSafeObjectKey(clean) && !permSeen.has(clean)) {
          permSeen.add(clean);
          perm.push(clean);
        }
      });
    }
    const queue = Object.create(null);
    if (raw?.stickyQueue && typeof raw.stickyQueue === 'object' && !Array.isArray(raw.stickyQueue)) {
      Object.entries(raw.stickyQueue).forEach(([pairId, info]) => {
        if (!isSafeObjectKey(pairId) || !info || typeof info !== 'object') return;
        const left = Math.max(0, Math.min(20, Math.trunc(Number(info.remainingTurns) || 0)));
        if (left <= 0) return;
        queue[pairId] = {
          remainingTurns: left,
          score: Number.isFinite(Number(info.score)) ? Number(info.score) : 0,
          workId: safeText(info.workId).trim(),
          updatedAt: Number.isFinite(Number(info.updatedAt)) ? Number(info.updatedAt) : Date.now(),
        };
      });
    }
    return { permanentProIds: perm, stickyQueue: queue };
  }

  function worldbookCtrlStorageKey() {
    return `${WB_CTRL_STORAGE_PREFIX}${currentChatKey()}`;
  }

  function loadWorldbookCtrlState() {
    const ctx = liveContext();
    const meta = ctx?.chatMetadata ?? ctx?.chat_metadata;
    if (meta && meta[WB_CTRL_META_KEY] && typeof meta[WB_CTRL_META_KEY] === 'object') {
      return sanitizeWorldbookCtrlState(meta[WB_CTRL_META_KEY]);
    }
    try {
      const raw = HOST.localStorage?.getItem?.(worldbookCtrlStorageKey());
      if (raw) return sanitizeWorldbookCtrlState(JSON.parse(raw));
    } catch {}
    return defaultWorldbookCtrlState();
  }

  function saveWorldbookCtrlState(nextState) {
    const clean = sanitizeWorldbookCtrlState(nextState);
    const plainQueue = {};
    Object.entries(clean.stickyQueue).forEach(([k, v]) => {
      if (isSafeObjectKey(k)) plainQueue[k] = v;
    });
    const payload = { permanentProIds: clean.permanentProIds, stickyQueue: plainQueue };
    const ctx = liveContext();
    const meta = ctx?.chatMetadata ?? ctx?.chat_metadata;
    if (meta && typeof meta === 'object') {
      meta[WB_CTRL_META_KEY] = payload;
      try { ctx?.saveMetadataDebounced?.(); } catch {}
    }
    try {
      HOST.localStorage?.setItem?.(worldbookCtrlStorageKey(), JSON.stringify(payload));
    } catch {}
    return clean;
  }

  async function setPermanentPro(pairId, enabled = true) {
    const rawId = safeText(pairId).trim();
    const cleanId = canonicalWorldbookControlId(rawId);
    if (!isSafeObjectKey(cleanId)) return { ok: false, reason: '无效角色标识' };
    const mfGroup = MULTI_FORM_GROUPS.find(g => (g.isGuest || g.unifyStorageToPrimary) && g.roleId === cleanId);
    const secondaryIds = new Set(
      (mfGroup?.forms || []).map(f => f.wbPairId).filter(id => id && id !== cleanId),
    );
    const ctrl = loadWorldbookCtrlState();
    const set = new Set((ctrl.permanentProIds || []).filter(id => !secondaryIds.has(id)));
    if (enabled) {
      set.add(cleanId);
    } else {
      set.delete(cleanId);
    }
    const nextQueue = Object.create(null);
    Object.entries(ctrl.stickyQueue).forEach(([k, v]) => {
      if ((k !== cleanId && !secondaryIds.has(k)) || !enabled) nextQueue[k] = v;
    });
    const saved = saveWorldbookCtrlState({ permanentProIds: [...set], stickyQueue: nextQueue });
    if (enabled) {
      try {
        await updateMvu(data => {
          const ov = data?.stat_data?.控制?.世界书条目覆盖;
          if (ov) {
            if (ov[cleanId] === '强制关') delete ov[cleanId];
            secondaryIds.forEach(secId => { delete ov[secId]; });
          }
        });
      } catch {}
    }
    try {
      await autoSwitchWorldbook(true);
    } catch {}
    if (wbMonitorEnabled) renderWorldbookFloatMonitor();
    return { ok: true, permanentProIds: saved.permanentProIds };
  }

  function estimateEntryTokens(entry) {
    const keysStr = Array.isArray(entry?.keys) ? entry.keys.join(' ') : safeText(entry?.keys);
    const text = `${safeText(entry?.comment)} ${keysStr} ${safeText(entry?.content)}`;
    let cjk = 0;
    let nonCjk = 0;
    for (let i = 0; i < text.length; i += 1) {
      const code = text.charCodeAt(i);
      if (
        (code >= 0x4E00 && code <= 0x9FFF)
        || (code >= 0x3400 && code <= 0x4DBF)
        || (code >= 0x3000 && code <= 0x30FF)
      ) {
        cjk += 1;
      } else if (code > 32) {
        nonCjk += 1;
      }
    }
    return Math.max(0, Math.ceil(cjk * 1.5 + nonCjk * 0.35));
  }

  function computeWorldbookTokenReport(entries = [], ctrlOverride = null, groupsOverride = null) {
    const list = Array.isArray(entries) ? entries : [];
    const ctrl = ctrlOverride || loadWorldbookCtrlState();
    const groups = Array.isArray(groupsOverride) ? groupsOverride : (list.length ? buildWorldbookGroups(list) : cachedWorldbookGroups);
    const permSet = new Set(ctrl.permanentProIds || []);
    let activeEntries = 0;
    let estimatedTokens = 0;
    let totalTokens = 0;
    list.forEach(entry => {
      const tokens = estimateEntryTokens(entry);
      totalTokens += tokens;
      if (entry?.enabled) {
        activeEntries += 1;
        estimatedTokens += tokens;
      }
    });
    const permanentProNames = [];
    const activeProNames = [];
    const stickyNames = [];
    const groupsByCanonical = new Map();
    groups.forEach(group => {
      const cid = canonicalWorldbookControlId(group.pairId);
      if (!groupsByCanonical.has(cid)) groupsByCanonical.set(cid, []);
      groupsByCanonical.get(cid).push(group);
    });
    groups.forEach(group => {
      if (isSecondaryFormRoleId(group.pairId)) return;
      const cid = canonicalWorldbookControlId(group.pairId);
      const linked = groupsByCanonical.get(cid) || [group];
      const isPerm = linked.some(g => permSet.has(g.pairId)) || permSet.has(cid);
      const isProActive = linked.some(g => Boolean(g.detail?.enabled)) || isPerm;
      if (isPerm) permanentProNames.push(group.name || group.pairId);
      if (isProActive) activeProNames.push(group.name || group.pairId);
      const sticky = ctrl.stickyQueue?.[cid] || linked.map(g => ctrl.stickyQueue?.[g.pairId]).find(Boolean);
      if (!isPerm && sticky && Number(sticky.remainingTurns) > 0) {
        stickyNames.push(`${group.name || group.pairId}(${sticky.remainingTurns}轮)`);
      }
    });
    const report = {
      totalEntries: list.length,
      activeEntries,
      estimatedTokens,
      totalTokens,
      permanentProIds: [...permSet],
      permanentProNames,
      activeProNames,
      stickyNames,
      stickyQueue: ctrl.stickyQueue || {},
    };
    lastWorldbookTokenReport = report;
    return report;
  }

  function groupMatchesWork(group, workId) {
    if (!workId) return true;
    const rawWork = safeText(group?.meta?.work || entryMeta(group?.detail || group?.entries?.[0]).work).trim();
    if (!rawWork) return true;
    return resolveWorkId(rawWork) === workId || Boolean(WORK_NATIVE_SHARED_CHARACTERS[workId]?.has(group.pairId));
  }

  function tickWorldbookStickyQueue() {
    const ctrl = loadWorldbookCtrlState();
    const queue = ctrl.stickyQueue && typeof ctrl.stickyQueue === 'object' ? ctrl.stickyQueue : {};
    const entries = Object.entries(queue);
    if (!entries.length) return { changed: false, remaining: {} };
    const liveNow = currentState();
    const state = hasMeaningfulStatusState(liveNow) ? liveNow : (lastKnownStatusState() || liveNow);
    const roles = state?.角色状态 ?? {};
    const groupById = new Map(cachedWorldbookGroups.map(g => [g.pairId, g]));
    const nextQueue = Object.create(null);
    let changed = false;
    entries.forEach(([pairId, item]) => {
      if (!isSafeObjectKey(pairId) || !item || typeof item !== 'object') {
        changed = true;
        return;
      }
      const group = groupById.get(pairId);
      const presentNow = group
        ? characterPresenceForGroup(group, state)
        : Object.entries(roles).some(([id, rec]) => (
          rec && typeof rec === 'object' && rec.当前在场 === true && (
            normalizeCharacterProfileKey(id) === normalizeCharacterProfileKey(pairId)
            || normalizeCharacterProfileKey(rec.显示名) === normalizeCharacterProfileKey(pairId)
            || normalizeCharacterProfileKey(rec.名称) === normalizeCharacterProfileKey(pairId)
          )
        ));
      if (presentNow) {
        const refreshed = Math.max(0, Math.trunc(Number(wbStickyTurns) || 0));
        if (refreshed > 0) {
          nextQueue[pairId] = { ...item, remainingTurns: refreshed, updatedAt: Date.now() };
          if (item.remainingTurns !== refreshed) changed = true;
        } else {
          changed = true;
        }
      } else {
        const nextLeft = Math.max(0, Math.trunc(Number(item.remainingTurns) || 0) - 1);
        changed = true;
        if (nextLeft > 0) {
          nextQueue[pairId] = { ...item, remainingTurns: nextLeft };
        }
      }
    });
    if (changed) {
      saveWorldbookCtrlState({ permanentProIds: ctrl.permanentProIds, stickyQueue: nextQueue });
      if (wbMonitorEnabled) renderWorldbookFloatMonitor(state);
    }
    return { changed, remaining: nextQueue };
  }

  function renderWorldbookFloatMonitor(overrideState = null) {
    const existing = DOC.getElementById(WB_MONITOR_ID);
    if (!wbMonitorEnabled) {
      existing?.remove();
      $$(DOC, '[data-xbw-wb-monitor-toggle]').forEach(btn => {
        btn.setAttribute('aria-pressed', 'false');
      });
      return null;
    }
    ensureStyles();
    const state = overrideState || lastKnownStatusState() || currentState();
    const report = lastWorldbookTokenReport;
    const monitor = existing || DOC.createElement('section');
    monitor.id = WB_MONITOR_ID;
    monitor.setAttribute('role', 'region');
    monitor.setAttribute('aria-label', '世界书 Token 实时监控');
    applySwipeFirewall(monitor, { alwaysStopTouchMove: true });
    if (!existing) DOC.body.append(monitor);
    monitor.replaceChildren();

    const handle = DOC.createElement('div');
    handle.className = 'xbw-wb-mon-head';
    const title = DOC.createElement('strong');
    title.textContent = '📚 世界书监控';
    const headBtns = DOC.createElement('div');
    headBtns.className = 'xbw-float-head-btns';
    const openWbBtn = DOC.createElement('button');
    openWbBtn.type = 'button';
    openWbBtn.className = 'xbw-float-btn';
    openWbBtn.textContent = '控制台';
    openWbBtn.addEventListener('click', () => openWorldbookConsole());
    const closeBtn = DOC.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'xbw-float-btn';
    closeBtn.setAttribute('aria-label', '关闭世界书监控');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', () => toggleWorldbookMonitor(false));
    headBtns.append(openWbBtn, closeBtn);
    handle.append(title, headBtns);

    const bodyWrap = DOC.createElement('div');
    bodyWrap.className = 'xbw-wb-mon-body';
    const grid = DOC.createElement('div');
    grid.className = 'xbw-wb-mon-stats';
    [
      ['激活条目', `${report.activeEntries}/${report.totalEntries}`],
      ['估算 Token', `${report.estimatedTokens.toLocaleString('en-US')}`],
      ['全书估算', `${report.totalTokens.toLocaleString('en-US')}`],
      ['粘性保留', `${wbStickyTurns} 轮`],
    ].forEach(([k, v]) => {
      const card = DOC.createElement('div');
      card.className = 'xbw-wb-mon-stat';
      const lbl = DOC.createElement('span');
      lbl.textContent = k;
      const val = DOC.createElement('strong');
      val.textContent = v;
      card.append(lbl, val);
      grid.append(card);
    });

    const proList = DOC.createElement('div');
    proList.className = 'xbw-wb-mon-chips';
    if (report.activeProNames.length) {
      const permNameSet = new Set(report.permanentProNames || []);
      report.activeProNames.forEach(name => {
        const chip = DOC.createElement('span');
        chip.className = `xbw-wb-mon-chip${permNameSet.has(name) ? ' is-perm' : ''}`;
        chip.textContent = permNameSet.has(name) ? `⭐ ${name}` : name;
        proList.append(chip);
      });
    } else {
      const empty = DOC.createElement('span');
      empty.className = 'xbw-wb-mon-list';
      empty.textContent = 'char-pro: 暂无展开详细角色';
      proList.append(empty);
    }
    bodyWrap.append(grid, proList);

    if (report.stickyNames.length) {
      const stickyChips = DOC.createElement('div');
      stickyChips.className = 'xbw-wb-mon-chips';
      report.stickyNames.forEach(label => {
        const chip = DOC.createElement('span');
        chip.className = 'xbw-wb-mon-chip is-sticky';
        chip.textContent = `⏳ ${label}`;
        stickyChips.append(chip);
      });
      bodyWrap.append(stickyChips);
    }
    monitor.append(handle, bodyWrap);

    if (wbMonitorPos) {
      const clamped = clampPositionToViewport(monitor, wbMonitorPos.x, wbMonitorPos.y);
      monitor.style.left = `${clamped.x}px`;
      monitor.style.top = `${clamped.y}px`;
      monitor.style.right = 'auto';
      monitor.style.bottom = 'auto';
    }
    makeDraggableWithinViewport(monitor, handle, pos => {
      wbMonitorPos = pos;
      saveConsoleSettings();
    });
    $$(DOC, '[data-xbw-wb-monitor-toggle]').forEach(btn => {
      btn.setAttribute('aria-pressed', 'true');
    });

    // Asynchronously refresh live token metrics from bound worldbook if stale/zero
    if (report.totalEntries === 0) {
      resolveWorldbookName().then(wbName => {
        if (!wbName || !wbMonitorEnabled) return;
        return readWorldbookCached(wbName, false).then(wbEntries => {
          if (!wbMonitorEnabled || !Array.isArray(wbEntries)) return;
          computeWorldbookTokenReport(wbEntries, loadWorldbookCtrlState(), buildWorldbookGroups(wbEntries));
          if (DOC.getElementById(WB_MONITOR_ID)) renderWorldbookFloatMonitor(state);
        });
      }).catch(() => {});
    }
    return monitor;
  }

  function toggleWorldbookMonitor(nextEnabled = !wbMonitorEnabled) {
    wbMonitorEnabled = Boolean(nextEnabled);
    saveConsoleSettings();
    renderWorldbookFloatMonitor();
    return wbMonitorEnabled;
  }

  function worldbookManualMode(group, overrides = {}, fixed = {}, ctrlState = null) {
    const ctrl = ctrlState || loadWorldbookCtrlState();
    const canonicalId = canonicalWorldbookControlId(group.pairId);
    const override = overrides?.[canonicalId] ?? overrides?.[group.pairId];
    if (override === '强制关') return '强制关';
    if (ctrl?.permanentProIds?.includes(canonicalId) || ctrl?.permanentProIds?.includes(group.pairId)) return '永久Pro';
    if (override === '强制开') return '强制开';
    const legacyFixed = Boolean(fixed?.[canonicalId])
      || Boolean(fixed?.[group.pairId])
      || (group.entries ?? []).some(entry => Boolean(fixed?.[entry.uid]));
    return legacyFixed ? '强制开' : '自动';
  }

  function selectWorldbookAutoDetailedPairs(candidates, manualModes, limit, ctrlState = null, permanentProSet = null) {
    const permSet = permanentProSet instanceof Set
      ? permanentProSet
      : new Set(ctrlState?.permanentProIds || []);
    const stickyQueue = ctrlState?.stickyQueue && typeof ctrlState.stickyQueue === 'object'
      ? ctrlState.stickyQueue
      : {};
    const eligible = candidates.filter(item => (
      manualModes.get(item.group.pairId) === '自动'
      && !permSet.has(item.group.pairId)
      && !permSet.has(canonicalWorldbookControlId(item.group.pairId))
    ));
    const inScene = eligible.filter(item => item.present === true);
    const chosen = inScene.slice(0, limit);
    if (chosen.length < limit) {
      const chosenIds = new Set(chosen.map(item => item.group.pairId));
      const stickyOffScene = eligible
        .filter(item => !chosenIds.has(item.group.pairId) && Number(stickyQueue[item.group.pairId]?.remainingTurns || 0) > 0)
        .sort((left, right) => (
          Number(right.sameWork) - Number(left.sameWork)
          || Number(stickyQueue[right.group.pairId]?.remainingTurns || 0) - Number(stickyQueue[left.group.pairId]?.remainingTurns || 0)
          || compareWorldbookCandidates(left, right)
        ));
      chosen.push(...stickyOffScene.slice(0, limit - chosen.length));
    }
    return new Set(chosen.map(item => item.group.pairId));
  }

  function compareWorldbookCandidates(left, right) {
    return Number(right.present) - Number(left.present)
      || Number(right.sameWork) - Number(left.sameWork)
      || Number(right.group.meta?.priority || 0) - Number(left.group.meta?.priority || 0)
      || Number(right.latestActive) - Number(left.latestActive)
      || Number(right.latestMentioned) - Number(left.latestMentioned)
      || right.latestMentionIndex - left.latestMentionIndex
      || Number(right.mentioned) - Number(left.mentioned)
      || right.recentIndex - left.recentIndex;
  }

  function worldbookGroupDisplayRank(group, state, overrides = {}, fixed = {}, ctrlState = null) {
    const mode = worldbookManualMode(group, overrides, fixed, ctrlState);
    if (mode === '永久Pro') return -2;
    if (mode === '强制开') return -1;
    if (characterGroupBlocker(group, state)) return 3;
    if (group.detail?.enabled) return 0;
    if (group.brief?.enabled) return 1;
    return 2;
  }

  function sortWorldbookGroupsForDisplay(groups, state, overrides = {}, fixed = {}, ctrlState = null) {
    return [...groups].sort((left, right) => (
      worldbookGroupDisplayRank(left, state, overrides, fixed, ctrlState) - worldbookGroupDisplayRank(right, state, overrides, fixed, ctrlState)
      || Number(right.meta?.priority || 0) - Number(left.meta?.priority || 0)
      || left.name.localeCompare(right.name, 'zh-CN')
      || left.pairId.localeCompare(right.pairId, 'en')
    ));
  }

  async function autoSwitchWorldbook(force = false) {
    if (!autoEnabled && !force) return;
    worldbookSwitchStats.attempts += 1;
    const state = currentState();
    const control = state.控制 ?? {};
    const limit = Math.max(1, Math.min(8, Number(control.详细角色上限) || 3));
    const overrides = control.世界书条目覆盖 ?? {};
    const fixed = control.手动固定详细角色 ?? {};
    const ctrlState = loadWorldbookCtrlState();
    const permSet = new Set(ctrlState.permanentProIds || []);
    const name = await resolveWorldbookName();
    if (!name) {
      worldbookSwitchStats.skipped += 1;
      return false;
    }
    const entries = await readWorldbookCached(name, force);
    const groups = buildWorldbookGroups(entries);
    cachedWorldbookGroups = groups;
    const recentMessages = recentChatMessages();
    const currentWorkId = resolveWorkId(state.世界?.作品ID || state.世界?.大版本);
    const groupVisible = group => !characterGroupBlocker(group, state);
    const manualModes = new Map(groups.map(group => [
      group.pairId,
      worldbookManualMode(group, overrides, fixed, ctrlState),
    ]));
    const candidates = groups
      .filter(group => groupVisible(group) && manualModes.get(group.pairId) === '自动')
      .map(group => {
        const recentActivity = characterRecentActivityForGroup(group, recentMessages);
        return {
          group,
          present: characterPresenceForGroup(group, state),
          sameWork: Boolean(
            group.meta?.isGuest
            || group.meta?.work === 'guest'
            || resolveWorkId(group.meta.work) === currentWorkId
            || WORK_NATIVE_SHARED_CHARACTERS[currentWorkId]?.has(group.pairId),
          ),
          ...recentActivity,
        };
      })
      .sort(compareWorldbookCandidates);
    const selected = selectWorldbookAutoDetailedPairs(candidates, manualModes, limit, ctrlState, permSet);
    const candidateById = new Map(candidates.map(c => [c.group.pairId, c]));
    const nextStickyQueue = Object.create(null);
    let stickyChanged = false;
    const stickyLimit = Math.max(0, Math.min(5, Math.trunc(Number(wbStickyTurns) || 0)));
    if (stickyLimit > 0) {
      selected.forEach(pairId => {
        if (permSet.has(pairId)) return;
        const cand = candidateById.get(pairId);
        if (!cand) return;
        if (cand.present) {
          nextStickyQueue[pairId] = {
            remainingTurns: stickyLimit,
            score: Number(cand.group.meta?.priority || 0),
            workId: currentWorkId,
            updatedAt: Date.now(),
          };
          if (ctrlState.stickyQueue?.[pairId]?.remainingTurns !== stickyLimit) stickyChanged = true;
        } else if (ctrlState.stickyQueue?.[pairId]) {
          nextStickyQueue[pairId] = ctrlState.stickyQueue[pairId];
        }
      });
    }
    if (Object.keys(ctrlState.stickyQueue || {}).length !== Object.keys(nextStickyQueue).length) {
      stickyChanged = true;
    }
    const latestCtrlState = stickyChanged
      ? saveWorldbookCtrlState({ permanentProIds: ctrlState.permanentProIds, stickyQueue: nextStickyQueue })
      : ctrlState;

    const managedUids = new Set(groups.flatMap(group => group.entries.map(entry => entry.uid)));
    const desired = new Map();
    groups.forEach(group => {
      const manualMode = manualModes.get(group.pairId);
      const visible = groupVisible(group);
      const detail = manualMode === '强制开' || manualMode === '永久Pro'
        ? true
        : manualMode === '强制关'
        ? false
        : visible && selected.has(group.pairId);
      group.entries.forEach(entry => {
        const detailed = pairVariant(entry) === 'detailed';
        const enabled = (manualMode === '强制开' || manualMode === '永久Pro')
          ? detailed
          : manualMode === '强制关'
          ? visible && !detailed
          : visible && detailed === detail;
        desired.set(entry.uid, enabled);
      });
    });
    entries.forEach(entry => {
      const meta = entryMeta(entry);
      if (!['story-chapter', 'story-event', 'story-node', 'world-rule', 'location', 'map-edge', 'resource'].includes(meta.kind)) return;
      managedUids.add(entry.uid);
      desired.set(entry.uid, storyEntryVisible(meta, state));
    });
    const projectedEntries = entries.map(entry => (
      managedUids.has(entry.uid) && desired.has(entry.uid)
        ? { ...entry, enabled: desired.get(entry.uid) }
        : entry
    ));
    computeWorldbookTokenReport(projectedEntries, latestCtrlState, buildWorldbookGroups(projectedEntries));
    if (wbMonitorEnabled) renderWorldbookFloatMonitor(state);

    const needsUpdate = entries.some(entry => (
      managedUids.has(entry.uid)
      && desired.has(entry.uid)
      && Boolean(entry.enabled) !== Boolean(desired.get(entry.uid))
    ));
    if (!needsUpdate) {
      worldbookSwitchStats.skipped += 1;
      return false;
    }
    try {
      await updateWorldbookWith(name, current => current.map(entry => {
        if (!managedUids.has(entry.uid)) return entry;
        if (desired.has(entry.uid)) return { ...entry, enabled: desired.get(entry.uid) };
        return entry;
      }));
      invalidateWorldbookCache();
      worldbookSwitchStats.writes += 1;
      return true;
    } catch (error) {
      worldbookSwitchStats.failures += 1;
      throw error;
    }
  }

  function scheduleAutoSwitchWorldbook(force = false, delayMs = 450) {
    if (autoSwitchDebounceTimer) HOST.clearTimeout(autoSwitchDebounceTimer);
    autoSwitchDebounceTimer = HOST.setTimeout(() => {
      autoSwitchDebounceTimer = null;
      autoSwitchWorldbook(force).catch(error => {
        console.warn('[Xenoblade world] Scheduled autoSwitchWorldbook failed', error);
      });
    }, Math.max(0, Number(delayMs) || 0));
  }

  function setWorldbookManualState(data, group, value) {
    const control = data.stat_data.控制 ??= {};
    const overrides = control.世界书条目覆盖 ??= {};
    const fixed = control.手动固定详细角色 ??= {};
    const canonicalId = canonicalWorldbookControlId(group.pairId);
    const mfGroup = MULTI_FORM_GROUPS.find(g => (g.isGuest || g.unifyStorageToPrimary) && g.roleId === canonicalId);
    const linkedIds = new Set([group.pairId, canonicalId]);
    if (mfGroup) {
      mfGroup.forms.forEach(f => {
        if (f.wbPairId) linkedIds.add(f.wbPairId);
      });
    }
    linkedIds.forEach(id => {
      delete overrides[id];
      delete fixed[id];
    });
    (group.entries ?? []).forEach(entry => {
      delete fixed[entry.uid];
    });
    if (value === '强制开') {
      overrides[canonicalId] = '强制开';
      fixed[canonicalId] = true;
    } else if (value === '强制关') {
      overrides[canonicalId] = '强制关';
    }
  }

  async function setPairOverride(group, value) {
    await updateMvu(data => {
      setWorldbookManualState(data, group, value);
    });
    await autoSwitchWorldbook(true);
  }

  function openWorldbookConsole() {
    openOverlay('世界书控制', '全部角色默认读取缩略版；自动模式再择要展开详细版，也可逐角色强制详细。', async body => {
      const loading = DOC.createElement('div');
      loading.className = 'xbw-console-note';
      loading.textContent = '正在读取绑定世界书…';
      body.append(loading);

      const state = currentState();
      const name = await resolveWorldbookName();
      if (!name) {
        loading.textContent = '当前角色没有可读取的绑定世界书。';
        return;
      }
      const entries = await readWorldbookCached(name, true);
      const groups = buildWorldbookGroups(entries);
      cachedWorldbookGroups = groups;
      const control = state.控制 ?? {};
      const overrides = control.世界书条目覆盖 ?? {};
      const fixed = control.手动固定详细角色 ?? {};
      const ctrlState = loadWorldbookCtrlState();
      const permSet = new Set(ctrlState.permanentProIds || []);
      const orderedGroups = sortWorldbookGroupsForDisplay(groups, state, overrides, fixed, ctrlState);
      const groupsByCanonical = new Map();
      groups.forEach(group => {
        const cid = canonicalWorldbookControlId(group.pairId);
        if (!groupsByCanonical.has(cid)) groupsByCanonical.set(cid, []);
        groupsByCanonical.get(cid).push(group);
      });
      const visibleGroups = orderedGroups.filter(group => !isSecondaryFormRoleId(group.pairId));
      const currentWorkId = resolveWorkId(state.世界?.作品ID || state.世界?.大版本);
      const currentWorkTitle = workConfig(currentWorkId)?.name || currentWorkId || '当前作品';
      const rawScopedGroups = visibleGroups.filter(group => groupMatchesWork(group, currentWorkId));
      const scopedGroups = rawScopedGroups.length ? rawScopedGroups : visibleGroups;
      const limit = Math.max(1, Math.min(8, Number(control.详细角色上限) || 3));
      const manualDetailCount = visibleGroups.filter(group => {
        const m = worldbookManualMode(group, overrides, fixed, ctrlState);
        return m === '强制开' || m === '永久Pro';
      }).length;
      const tokenReport = computeWorldbookTokenReport(entries, ctrlState, groups);
      let query = '';

      body.replaceChildren();
      const toolbar = DOC.createElement('div');
      toolbar.className = 'xbw-console-toolbar';
      const autoButton = makeButton(autoEnabled ? '自动：ON' : '自动：OFF', 'auto', autoEnabled ? 'xbw-primary' : 'xbw-secondary');
      autoButton.addEventListener('click', async () => {
        autoEnabled = !autoEnabled;
        saveConsoleSettings();
        await autoSwitchWorldbook(true);
        openWorldbookConsole();
      });
      const monitorBtn = makeButton(
        wbMonitorEnabled ? 'Token监控：ON' : 'Token监控：OFF',
        'wb-monitor',
        wbMonitorEnabled ? 'xbw-primary' : 'xbw-secondary',
      );
      monitorBtn.dataset.xbwWbMonitorToggle = '1';
      monitorBtn.setAttribute('aria-pressed', wbMonitorEnabled ? 'true' : 'false');
      monitorBtn.addEventListener('click', () => {
        toggleWorldbookMonitor();
        openWorldbookConsole();
      });
      const refresh = makeButton('刷新', 'refresh');
      refresh.addEventListener('click', () => openWorldbookConsole());
      const worldName = DOC.createElement('div');
      worldName.className = 'xbw-worldbook-name';
      worldName.textContent = `当前绑定世界书：${name}`;
      toolbar.append(autoButton, monitorBtn, refresh, worldName);

      const search = DOC.createElement('input');
      search.className = 'xbw-search';
      search.placeholder = '搜索角色、条目或类别…';
      search.value = query;
      const category = DOC.createElement('select');
      category.className = 'xbw-search';
      category.setAttribute('aria-label', '世界书分类筛选');
      [...new Set(visibleGroups.map(group => group.category).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, 'zh-CN'))
        .forEach(value => {
          const item = DOC.createElement('option');
          item.value = value;
          item.textContent = value;
          category.append(item);
        });
      const allCategory = DOC.createElement('option');
      allCategory.value = '全部';
      allCategory.textContent = '全部分类';
      category.prepend(allCategory);

      const modeRow = DOC.createElement('div');
      modeRow.className = 'xbw-mode-row';
      const allAuto = makeButton(`本作全部自动 (${scopedGroups.length})`, 'all-auto');
      const allPro = makeButton(`本作全部 Pro`, 'all-pro', 'xbw-pro');
      const allLite = makeButton(`本作全部 Lite`, 'all-lite', 'xbw-lite');
      const setScopedPairOverrides = async value => {
        await updateMvu(data => {
          scopedGroups.forEach(group => {
            const cid = canonicalWorldbookControlId(group.pairId);
            if (value !== '强制关' && (permSet.has(group.pairId) || permSet.has(cid))) return;
            const linked = groupsByCanonical.get(cid) || [group];
            setWorldbookManualState(data, { ...group, entries: linked.flatMap(g => g.entries) }, value ?? '自动');
          });
        });
        await autoSwitchWorldbook(true);
      };
      allAuto.addEventListener('click', async () => {
        await setScopedPairOverrides(null);
        openWorldbookConsole();
      });
      allPro.addEventListener('click', async () => {
        if (!await confirmAction('本作全部 Pro', `仅切换「${currentWorkTitle}」共 ${scopedGroups.length} 名角色为详细版，可能增加上下文长度。确认？`)) return;
        await setScopedPairOverrides('强制开');
        openWorldbookConsole();
      });
      allLite.addEventListener('click', async () => {
        await setScopedPairOverrides('强制关');
        openWorldbookConsole();
      });
      modeRow.append(allAuto, allPro, allLite);

      const limitWrap = DOC.createElement('div');
      limitWrap.className = 'xbw-limit-row';
      const limitLabel = DOC.createElement('span');
      limitLabel.textContent = `自动详细上限：${limit}`;
      const limitInput = DOC.createElement('input');
      limitInput.type = 'range';
      limitInput.min = '1';
      limitInput.max = '8';
      limitInput.value = String(limit);
      limitInput.addEventListener('input', () => {
        limitLabel.textContent = `自动详细上限：${limitInput.value}`;
      });
      limitInput.addEventListener('change', async () => {
        await updateMvu(data => {
          data.stat_data.控制.详细角色上限 = Number(limitInput.value);
        });
        await autoSwitchWorldbook(true);
        openWorldbookConsole();
      });
      const stickyLabel = DOC.createElement('span');
      stickyLabel.textContent = `离场粘性缓冲：${wbStickyTurns} 轮`;
      const stickyInput = DOC.createElement('input');
      stickyInput.type = 'range';
      stickyInput.min = '0';
      stickyInput.max = '5';
      stickyInput.value = String(wbStickyTurns);
      stickyInput.addEventListener('input', () => {
        stickyLabel.textContent = `离场粘性缓冲：${stickyInput.value} 轮`;
      });
      stickyInput.addEventListener('change', async () => {
        wbStickyTurns = Math.max(0, Math.min(5, Math.trunc(Number(stickyInput.value) || 0)));
        saveConsoleSettings();
        await autoSwitchWorldbook(true);
        openWorldbookConsole();
      });
      const stickyHelpBtn = DOC.createElement('button');
      stickyHelpBtn.type = 'button';
      stickyHelpBtn.className = 'xbw-help-btn';
      stickyHelpBtn.textContent = '?';
      stickyHelpBtn.setAttribute('aria-label', '说明：永久 Pro 与离场粘性队列');
      stickyHelpBtn.addEventListener('click', ev => {
        ev.stopPropagation();
        openHelpPopover('wb-sticky', stickyHelpBtn);
      });
      limitWrap.append(limitLabel, limitInput, stickyLabel, stickyInput, stickyHelpBtn);

      const list = DOC.createElement('div');
      list.className = 'xbw-worldbook-list';
      const renderList = () => {
        list.replaceChildren();
        const needle = search.value.trim().toLowerCase();
        visibleGroups
          .filter(group => {
            const linkedGroups = groupsByCanonical.get(group.pairId) || [group];
            const meta = entryMeta(group.detail || group.entries[0]);
            const searchText = [
              group.name,
              group.pairId,
              ...linkedGroups.flatMap(g => [g.name, g.pairId]),
              group.category,
              meta.work,
              meta.chapter,
              meta.event,
              meta.node,
            ].map(safeText).join('\n').toLowerCase();
            return (category.value === '全部' || group.category === category.value) && (!needle || searchText.includes(needle));
          })
          .forEach(group => {
            const linkedGroups = groupsByCanonical.get(group.pairId) || [group];
            const mfGroup = MULTI_FORM_GROUPS.find(g => (g.isGuest || g.unifyStorageToPrimary) && g.roleId === group.pairId);
            let activeForm = null;
            let effectiveGroup = group;
            if (mfGroup) {
              const roleRec = state?.角色状态?.[mfGroup.roleId] || null;
              if (roleRec) {
                activeForm = resolveActiveFormForRecord(mfGroup, roleRec, mfGroup.roleId);
              } else if (mfGroup.isGuest) {
                const guestSel = getOpeningGuestSelectionsRaw(state)[mfGroup.roleId];
                activeForm = (guestSel?.initialForm && findFormInGroup(mfGroup, guestSel.initialForm))
                  || findFormInGroup(mfGroup, mfGroup.defaultFormId)
                  || mfGroup.forms[0];
              } else {
                activeForm = findFormInGroup(mfGroup, mfGroup.defaultFormId) || mfGroup.forms[0];
              }
              effectiveGroup = linkedGroups.find(g => g.pairId === activeForm?.wbPairId) || group;
            }
            const linkedEntriesCount = linkedGroups.reduce((sum, g) => sum + (g.entries?.length || 0), 0);
            const actionGroup = linkedGroups.length > 1
              ? { ...group, entries: linkedGroups.flatMap(g => g.entries || []) }
              : group;
            const detail = effectiveGroup.detail;
            const brief = effectiveGroup.brief;
            const row = DOC.createElement('div');
            row.className = 'xbw-worldbook-row';
            const isPermanent = permSet.has(group.pairId) || linkedGroups.some(g => permSet.has(g.pairId));
            const icon = DOC.createElement('span');
            icon.className = 'xbw-worldbook-icon';
            icon.textContent = isPermanent ? '⭐' : '◇';
            const label = DOC.createElement('div');
            label.className = 'xbw-worldbook-label';
            const title = DOC.createElement('strong');
            title.textContent = mfGroup ? `${group.name}（双形态联动）` : group.name;
            const stickyInfo = ctrlState.stickyQueue?.[group.pairId] || linkedGroups.map(g => ctrlState.stickyQueue?.[g.pairId]).find(Boolean);
            const meta = DOC.createElement('small');
            const formHint = mfGroup && activeForm ? ` · 当前：${activeForm.displayName}` : '';
            meta.textContent = stickyInfo && Number(stickyInfo.remainingTurns) > 0 && !isPermanent
              ? `${group.category} · ${linkedEntriesCount} 条${formHint} · 粘性保留 ${stickyInfo.remainingTurns} 轮`
              : `${group.category} · ${linkedEntriesCount} 条${formHint}`;
            label.append(title, meta);
            const actions = DOC.createElement('div');
            actions.className = 'xbw-pair-actions';
            const stateValue = worldbookManualMode(group, overrides, fixed, ctrlState);
            const blocker = characterGroupBlocker(effectiveGroup, state);
            const detailEnabled = stateValue === '强制开' || stateValue === '永久Pro' || (!blocker && Boolean(detail?.enabled));
            const briefEnabled = !blocker && Boolean(brief?.enabled);
            const effectiveVariant = detailEnabled
              ? 'detailed'
              : stateValue === '自动' && blocker
              ? 'blocked'
              : briefEnabled
              ? 'brief'
              : 'disabled';
            const effectiveLabel = detailEnabled
              ? '详细'
              : stateValue === '自动' && blocker
              ? blocker
              : briefEnabled
              ? '缩略'
              : '未启用';
            const modeLabel = stateValue === '永久Pro' ? '⭐永久Pro' : (stateValue === '自动' ? '自动' : '固定');
            const current = DOC.createElement('span');
            current.className = `xbw-worldbook-current xbw-state-${effectiveVariant}`;
            current.dataset.pairId = group.pairId;
            current.textContent = `${modeLabel}｜${effectiveLabel}`;
            current.title = stateValue === '永久Pro'
              ? '⭐ 永久 Pro：始终展开详细版，不占自动详细上限，不受批量全部自动覆盖。'
              : stateValue === '强制开'
              ? '手动固定为详细版：不占自动详细上限，自动脚本不会关闭该条目。'
              : stateValue === '强制关'
              ? '手动固定为缩略版：不参与自动详细名额竞争，自动脚本不会改写为详细版。'
              : blocker
              ? `${blocker}：该角色当前不会进入上下文；手动设置会在角色可进入时生效。`
              : stateValue === '自动'
              ? '当前由自动模式决定实际使用详细版或缩略版。'
              : `当前保留了手动固定设置，实际生效：${effectiveLabel}。`;
            const starBtn = makeButton(isPermanent ? '⭐永久Pro' : '☆设永久Pro', 'perm-pro', isPermanent ? 'xbw-wb-star-btn is-starred' : 'xbw-wb-star-btn');
            starBtn.setAttribute('aria-pressed', String(isPermanent));
            starBtn.title = '切换 ⭐ 永久 Pro（不占自动详细上限）';
            starBtn.addEventListener('click', async () => {
              await setPermanentPro(group.pairId, !isPermanent);
              openWorldbookConsole();
            });
            const auto = makeButton('自动', 'auto', stateValue === '自动' ? 'is-active' : '');
            const pro = makeButton('详细', 'pro', stateValue === '强制开' ? 'is-active' : '');
            const lite = makeButton('缩略', 'lite', stateValue === '强制关' ? 'is-active' : '');
            [
              [auto, stateValue === '自动'],
              [pro, stateValue === '强制开'],
              [lite, stateValue === '强制关'],
            ].forEach(([button, active]) => button.setAttribute('aria-pressed', String(active)));
            auto.addEventListener('click', async () => {
              await setPairOverride(actionGroup, '自动');
              openWorldbookConsole();
            });
            pro.addEventListener('click', async () => {
              await setPairOverride(actionGroup, '强制开');
              openWorldbookConsole();
            });
            lite.addEventListener('click', async () => {
              await setPairOverride(actionGroup, '强制关');
              openWorldbookConsole();
            });
            actions.append(starBtn, auto, pro, lite);
            row.append(icon, label, current, actions);
            list.append(row);
          });
        if (!list.children.length) {
          const empty = DOC.createElement('div');
          empty.className = 'xbw-console-note';
          empty.textContent = '没有匹配项。阶段 C 写入角色详细/缩略条目后，这里会自动成对显示。';
          list.append(empty);
        }
      };
      search.addEventListener('input', renderList);
      category.addEventListener('change', renderList);
      renderList();
      const summary = DOC.createElement('div');
      summary.className = 'xbw-worldbook-summary';
      [
        ['激活/总条目', `${tokenReport.activeEntries}/${tokenReport.totalEntries}`],
        ['估算 Token', tokenReport.estimatedTokens.toLocaleString('en-US')],
        ['自动上限', limit],
        ['⭐永久Pro / 手动', `${permSet.size} / ${manualDetailCount}`],
      ].forEach(([label, value]) => {
        const metric = DOC.createElement('span');
        metric.className = 'xbw-worldbook-metric';
        const key = DOC.createElement('span');
        key.textContent = label;
        const strong = DOC.createElement('strong');
        strong.textContent = String(value);
        metric.append(key, strong);
        summary.append(metric);
      });
      const summaryNote = DOC.createElement('span');
      summaryNote.className = 'xbw-worldbook-summary-note';
      summaryNote.textContent = '全部已登记角色默认使用缩略版；自动模式先按 MVU 当前在场和同作品状态选择详细版，再以最近聊天文本作同分排序。手动固定的角色不占自动详细上限，固定详细始终置顶且不会被自动脚本关闭；固定缩略只参与显示，不竞争自动详细名额。';
      summary.append(summaryNote);
      const filters = DOC.createElement('div');
      filters.className = 'xbw-worldbook-filters';
      filters.append(search, category);
      body.append(toolbar, filters, modeRow, limitWrap, summary, list);
    });
  }

  function consoleEntryDefinitions() {
    return [
      ['plot', '剧情控制台', openPlotConsole],
      ['worldbook', '世界书控制', openWorldbookConsole],
      ['options', '快捷选项', () => openActionOptionsDrawer()],
    ];
  }

  let tavernHelperButtonsBound = false;

  function removeLegacyManualConsoleButtons() {
    DOC.getElementById('xbw-console-entry-bar')?.remove();
    $$(DOC, '[data-xbw-native-console]').forEach(node => node.remove());
  }

  function registerTavernHelperButtons() {
    removeLegacyManualConsoleButtons();
    const definitions = consoleEntryDefinitions();
    const buttonSpecs = definitions.map(([, label]) => ({ name: label, visible: true }));
    try {
      if (typeof appendInexistentScriptButtons === 'function') {
        appendInexistentScriptButtons(buttonSpecs);
      } else if (typeof replaceScriptButtons === 'function' && typeof getScriptButtons === 'function') {
        const existing = Array.isArray(getScriptButtons()) ? getScriptButtons() : [];
        const names = new Set(existing.map(item => safeText(item?.name).trim()));
        const missing = buttonSpecs.filter(spec => !names.has(spec.name));
        if (missing.length) replaceScriptButtons([...existing, ...missing]);
      }
    } catch (error) {
      console.warn('[Xenoblade world] Failed to sync Tavern Helper script buttons', error);
    }
    if (tavernHelperButtonsBound) return true;
    if (typeof eventOn === 'function' && typeof getButtonEvent === 'function') {
      definitions.forEach(([, label, handler]) => {
        try {
          eventOn(getButtonEvent(label), () => {
            handler();
          });
        } catch (error) {
          console.warn(`[Xenoblade world] Failed to bind Tavern Helper button "${label}"`, error);
        }
      });
      tavernHelperButtonsBound = true;
      return true;
    }
    if (typeof eventOnButton === 'function') {
      definitions.forEach(([, label, handler]) => {
        try {
          eventOnButton(label, () => {
            handler();
          });
        } catch (error) {
          console.warn(`[Xenoblade world] Failed to bind legacy Tavern Helper button "${label}"`, error);
        }
      });
      tavernHelperButtonsBound = true;
      return true;
    }
    return false;
  }

  function installQrConsoleButtons() {
    return registerTavernHelperButtons();
  }

  function installConsoleUnloadCleanup() {
    const cleanup = () => {
      if (statusDomObserver) {
        try { statusDomObserver.disconnect(); } catch {}
        statusDomObserver = null;
      }
      if (statusLazyObserver) {
        try { statusLazyObserver.disconnect(); } catch {}
        statusLazyObserver = null;
      }
      if (statusRefreshTimer) {
        try { HOST.clearTimeout(statusRefreshTimer); } catch {}
        statusRefreshTimer = null;
      }
      if (statusRafId && typeof HOST.cancelAnimationFrame === 'function') {
        try { HOST.cancelAnimationFrame(statusRafId); } catch {}
        statusRafId = null;
      }
      if (domObserverDebounceTimer) {
        try { HOST.clearTimeout(domObserverDebounceTimer); } catch {}
        domObserverDebounceTimer = null;
      }
      if (autoSwitchDebounceTimer) {
        try { HOST.clearTimeout(autoSwitchDebounceTimer); } catch {}
        autoSwitchDebounceTimer = null;
      }
      if (profileRefreshTimer) {
        try { HOST.clearTimeout(profileRefreshTimer); } catch {}
        profileRefreshTimer = null;
      }
      clearFloorDeferTimers();
      releaseFloorDefer({ reason: 'unload', flush: false });
      closeMicroEditPopover();
      closeHelpPopover();
      DOC.getElementById(FLOAT_HUD_ID)?.remove?.();
      DOC.getElementById(WB_MONITOR_ID)?.remove?.();
      if (statusLayoutResizeHandler && typeof HOST.removeEventListener === 'function') {
        try { HOST.removeEventListener('resize', statusLayoutResizeHandler); } catch {}
        if (HOST[STATUS_LAYOUT_RESIZE_KEY] === statusLayoutResizeHandler) {
          try { delete HOST[STATUS_LAYOUT_RESIZE_KEY]; } catch {}
        }
        statusLayoutResizeHandler = null;
      }
      if (regexChangeRecoveryHandler && typeof HOST.removeEventListener === 'function') {
        try { HOST.removeEventListener('luker:regex-runtime-scripts-changed', regexChangeRecoveryHandler); } catch {}
        regexChangeRecoveryHandler = null;
      }
      removeLegacyManualConsoleButtons();
      closeOverlay();
      closeImageLightbox();
    };
    if (typeof window?.addEventListener === 'function') {
      window.addEventListener('pagehide', cleanup);
      window.addEventListener('unload', cleanup);
    }
  }

  function collectVisualTargetOptions(state) {
    const options = [];
    const seen = new Set();
    const pushOption = (key, label, group) => {
      const rawKey = safeText(key).trim();
      const baseKey = rawKey.split('::')[0].trim();
      if (!baseKey || isSecondaryFormRoleId(baseKey) || rawKey.includes('::')) return;
      if (seen.has(baseKey)) return;
      seen.add(baseKey);
      options.push({ key: baseKey, label, group });
    };
    const visualLabelName = (key, fallbackName) => {
      const mfGroup = MULTI_FORM_GROUPS.find(g => (g.isGuest || g.unifyStorageToPrimary) && g.roleId === key);
      if (mfGroup) {
        const primaryName = GUEST_REGISTRY[mfGroup.roleId]?.name || mfGroup.forms[0]?.displayName || fallbackName;
        const secondaryNames = mfGroup.forms.filter(f => f.formId !== mfGroup.defaultFormId).map(f => f.displayName);
        return secondaryNames.length ? `${primaryName}（含${secondaryNames.join('/')}形态）` : primaryName;
      }
      return fallbackName;
    };
    const identityName = statusText(state?.身份?.姓名, '').trim();
    pushOption(
      PLAYER_CHARACTER_ID,
      identityName ? `主角 · ${identityName}` : '主角（玩家本人）',
      '主角',
    );
    const models = state ? buildCharacterModels(state).filter(item => !item.isPlayer) : [];
    models.forEach(model => {
      const key = canonicalVisualCharKey(model.id, model.name).split('::')[0];
      pushOption(key, `${visualLabelName(key, model.name)}（${key}）`, '本对话已登场角色');
    });
    const uniqueProfiles = new Map();
    characterProfileCache.forEach(profile => {
      if (profile?.id && !isSecondaryFormRoleId(profile.id) && !uniqueProfiles.has(profile.id)) {
        uniqueProfiles.set(profile.id, profile);
      }
    });
    [...uniqueProfiles.values()]
      .sort((a, b) => safeText(a.id).localeCompare(safeText(b.id), 'en'))
      .forEach(profile => {
        const workCode = safeText(profile.id).split('-')[0] || '';
        pushOption(profile.id, `[${workCode}] ${visualLabelName(profile.id, profile.name)}（${profile.id}）`, '全部世界书角色');
      });
    const customKeys = new Set([
      ...Object.keys(customVisualConfig.characters || {}),
      ...Object.keys(customVisualLocalIndex.characters || {}),
    ]);
    customKeys.forEach(key => {
      const base = canonicalVisualCharKey(key).split('::')[0];
      pushOption(base, `${visualLabelName(base, base)}（自定义角色）`, '已配置自定义图');
    });
    return options;
  }

  function formatVisualBytes(bytes) {
    const num = Number(bytes) || 0;
    if (num >= 1024 * 1024) return `${(num / (1024 * 1024)).toFixed(2)} MB`;
    if (num >= 1024) return `${Math.round(num / 1024)} KB`;
    return `${num} B`;
  }

  function mutateCustomCharacterUrlEntry(charKey, updater) {
    const next = cloneStatusState(customVisualConfig) || createEmptyCustomVisualConfig();
    next.characters ??= {};
    const entry = next.characters[charKey]
      ? {
        avatars: [...(next.characters[charKey].avatars || [])],
        portraits: [...(next.characters[charKey].portraits || [])],
        hideBuiltinAvatars: next.characters[charKey].hideBuiltinAvatars === true,
        hideBuiltinPortraits: next.characters[charKey].hideBuiltinPortraits === true,
      }
      : { avatars: [], portraits: [], hideBuiltinAvatars: false, hideBuiltinPortraits: false };
    updater(entry);
    if (entry.avatars.length || entry.portraits.length || entry.hideBuiltinAvatars || entry.hideBuiltinPortraits) {
      next.characters[charKey] = entry;
    } else {
      delete next.characters[charKey];
    }
    return next;
  }

  function ensureLocalCharEntry(charKey) {
    customVisualLocalIndex.characters ??= {};
    if (!customVisualLocalIndex.characters[charKey]) {
      customVisualLocalIndex.characters[charKey] = {
        avatars: [],
        portraits: [],
        pinnedAvatarLocalId: '',
        pinnedPortraitLocalId: '',
      };
    }
    return customVisualLocalIndex.characters[charKey];
  }

  function pruneEmptyLocalCharEntry(charKey) {
    const entry = customVisualLocalIndex.characters?.[charKey];
    if (entry && !entry.avatars.length && !entry.portraits.length) {
      delete customVisualLocalIndex.characters[charKey];
    }
  }

  async function prewarmPartyPortraits({ onProgress = null, state = null } = {}) {
    const activeState = state || lastKnownStatusState() || currentState();
    const characters = activeState ? buildCharacterModels(activeState) : [];
    const urls = [];
    const seen = new Set();
    for (const ch of characters) {
      const pools = [
        ...(ch?.visual?.portraits || []).map(src => ({ src, isAvatar: false })),
        ...(ch?.visual?.avatars || []).map(src => ({ src, isAvatar: true })),
      ];
      for (const item of pools) {
        const cand = buildStatusImageCandidates(item.src, item.isAvatar).candidates[0] || '';
        if (
          cand
          && (cand.startsWith('https://') || cand.startsWith('http://'))
          && !/^https:\/\/static\.wikia\.nocookie\.net\//i.test(cand)
          && !seen.has(cand)
        ) {
          seen.add(cand);
          urls.push(cand);
        }
      }
    }
    const total = urls.length;
    if (typeof onProgress === 'function') onProgress({ done: 0, total, failed: 0, completed: total === 0 });
    if (!total) return { total: 0, done: 0, okCount: 0, failed: 0 };
    let done = 0;
    let okCount = 0;
    let failed = 0;
    let cursor = 0;
    const worker = async () => {
      while (cursor < urls.length) {
        const url = urls[cursor];
        cursor += 1;
        try {
          const resolved = await mediaCache.resolve(url, { allowFallback: true });
          if (resolved) {
            mediaCache.markWarm(url);
            okCount += 1;
          } else {
            failed += 1;
          }
        } catch {
          failed += 1;
        }
        done += 1;
        if (typeof onProgress === 'function') {
          onProgress({ done, total, failed, okCount, completed: done >= total });
        }
      }
    };
    const concurrency = Math.min(3, urls.length);
    await Promise.all(Array.from({ length: concurrency }, () => worker()));
    return { total, done, okCount, failed };
  }

  async function openVisualsConsole(options = {}) {
    await syncCustomVisualConfigFromHost({ mirrorIfNewer: false });
    await preloadCustomVisualLocalBlobs();
    const liveNow = currentState();
    const state = hasMeaningfulStatusState(liveNow) ? liveNow : (lastKnownStatusState() || liveNow);
    let activeTab = ['character', 'background', 'backup', 'settings'].includes(options.initialTab)
      ? options.initialTab
      : 'character';
    let selectedTargetKey = canonicalVisualCharKey(
      options.initialTargetId || currentStatusView().characterId || PLAYER_CHARACTER_ID,
    );
    let targetSearch = '';
    let showCustomNpcInput = false;
    let feedback = null;

    openOverlay(
      '自定义视觉与图床管理',
      '应用于本角色卡全部对话 · 图床链接跨设备同步 · 本地图片存本机缓存',
      body => {
        const setFeedback = (text, tone = 'info') => {
          feedback = text ? { text, tone } : null;
        };

        const renderBody = () => {
          body.replaceChildren();

          // 1. Compact Sync Status Strip
          const banner = DOC.createElement('div');
          banner.className = 'xbw-vis-banner';
          const pillGroup = DOC.createElement('div');
          pillGroup.className = 'xbw-vis-pill-group';

          const syncTargets = [];
          if (customVisualSyncReport.settings) syncTargets.push('角色卡全局设置');
          if (customVisualSyncReport.characterVar) syncTargets.push('酒馆助手角色变量');
          if (customVisualSyncReport.chatMetadata) syncTargets.push('当前对话元数据');

          const syncPill = DOC.createElement('span');
          syncPill.className = `xbw-vis-pill ${syncTargets.length ? 'is-sync' : 'is-warn'}`;
          syncPill.textContent = syncTargets.length ? '图床跨设备同步 · 已就绪' : '服务端同步不可用（仅本机）';
          syncPill.title = syncTargets.length ? `当前同步通道：${syncTargets.join(' + ')}` : '未检测到酒馆服务端设置/对话元数据写入接口';

          const localPill = DOC.createElement('span');
          localPill.className = `xbw-vis-pill ${customVisualSyncReport.localDb ? 'is-local' : 'is-warn'}`;
          localPill.textContent = customVisualSyncReport.localDb ? '本地图片 · 本机缓存' : '本地图片 · 浏览器禁用缓存';
          localPill.title = '本地选图自动压缩保存在当前浏览器 IndexedDB，仅当前设备可见；多设备同步请使用图床链接。';

          pillGroup.append(syncPill, localPill);
          banner.append(pillGroup);
          body.append(banner);

          if (feedback?.text) {
            const fb = DOC.createElement('div');
            fb.className = `xbw-vis-feedback ${feedback.tone === 'ok' ? 'is-ok' : feedback.tone === 'error' ? 'is-error' : ''}`.trim();
            fb.setAttribute('role', 'status');
            fb.setAttribute('aria-live', 'polite');
            fb.textContent = feedback.text;
            body.append(fb);
          }

          // 2. Segmented Top Tabs
          const tabBar = DOC.createElement('div');
          tabBar.className = 'xbw-mode-row';
          [
            ['character', '角色头像与立绘'],
            ['background', '状态栏背景'],
            ['settings', '显示与缓存'],
            ['backup', '备份与重置'],
          ].forEach(([tabId, label]) => {
            const isActive = activeTab === tabId;
            const btn = makeButton(label, `vis-tab-${tabId}`, isActive ? 'is-tab-active' : '');
            btn.setAttribute('aria-pressed', String(isActive));
            btn.addEventListener('click', () => {
              activeTab = tabId;
              renderBody();
            });
            tabBar.append(btn);
          });
          body.append(tabBar);

          // Shared gallery card builder
          const buildAssetCards = ({ kind, urlItems, localItems, pinnedLocalId, onPinUrl, onPinLocal, onDeleteUrl, onDeleteLocal }) => {
            const combined = [];
            const pinnedLocal = pinnedLocalId ? localItems.find(item => item.id === pinnedLocalId) : null;
            if (pinnedLocal) combined.push({ source: 'local', item: pinnedLocal });
            urlItems.forEach(item => combined.push({ source: 'url', item }));
            localItems.forEach(item => {
              if (pinnedLocal && item.id === pinnedLocal.id) return;
              combined.push({ source: 'local', item });
            });

            if (!combined.length) {
              const empty = DOC.createElement('div');
              empty.className = 'xbw-vis-empty';
              empty.textContent = kind === 'background'
                ? '暂未添加自定义背景，粘贴图床直链或从本机选图即可实时生效'
                : `暂未添加自定义${kind === 'avatar' ? '头像' : '立绘'}，当前沿用内置默认图`;
              return empty;
            }

            const grid = DOC.createElement('div');
            grid.className = `xbw-vis-grid${kind === 'background' ? ' is-wide' : ''}`;

            combined.forEach((entry, index) => {
              const isPrimary = index === 0;
              const card = DOC.createElement('div');
              card.className = `xbw-vis-card${isPrimary ? ' is-primary' : ''}`;

              const thumbWrap = DOC.createElement('div');
              thumbWrap.className = `xbw-vis-thumb-wrap ${kind === 'portrait' ? 'is-portrait' : kind === 'background' ? 'is-bg' : ''}`.trim();

              const src = entry.source === 'url'
                ? safeStatusAssetUrl(entry.item.url)
                : safeStatusAssetUrl(`${CUSTOM_VISUAL_LOCAL_PREFIX}${entry.item.id}`);
              if (src) {
                const img = DOC.createElement('img');
                img.className = 'xbw-vis-thumb';
                img.src = src;
                img.alt = entry.item.label || '自定义图片预览';
                img.loading = 'lazy';
                img.decoding = 'async';
                img.referrerPolicy = 'no-referrer';
                img.addEventListener('error', () => {
                  img.remove();
                  const err = DOC.createElement('div');
                  err.className = 'xbw-vis-thumb-fallback';
                  err.textContent = '加载失败（可能链接失效或防盗链）';
                  thumbWrap.append(err);
                }, { once: true });
                thumbWrap.append(img);
              } else {
                const missing = DOC.createElement('div');
                missing.className = 'xbw-vis-thumb-fallback';
                missing.textContent = entry.source === 'local' ? '本机缓存缺失' : '无效链接';
                thumbWrap.append(missing);
              }

              // Floating corner tags
              const corner = DOC.createElement('div');
              corner.className = 'xbw-vis-corner';
              const leftTag = DOC.createElement('span');
              if (isPrimary) {
                leftTag.className = 'xbw-vis-tag is-primary';
                leftTag.textContent = kind === 'background' ? '当前' : '首选';
              }
              const rightTag = DOC.createElement('span');
              rightTag.className = `xbw-vis-tag ${entry.source === 'url' ? 'is-sync' : 'is-local'}`;
              rightTag.textContent = entry.source === 'url' ? '图床' : '本机';
              if (isPrimary) corner.append(leftTag);
              else corner.append(DOC.createElement('span'));
              corner.append(rightTag);
              thumbWrap.append(corner);

              const caption = DOC.createElement('div');
              caption.className = 'xbw-vis-caption';
              caption.textContent = entry.source === 'url'
                ? (entry.item.label || entry.item.url.replace(/^https?:\/\//, ''))
                : `${entry.item.label || '本地图片'}${entry.item.bytes ? ` · ${formatVisualBytes(entry.item.bytes)}` : ''}`;
              caption.title = entry.source === 'url' ? entry.item.url : caption.textContent;

              const actions = DOC.createElement('div');
              actions.className = 'xbw-vis-actions';
              if (!isPrimary) {
                const pinBtn = makeButton(kind === 'background' ? '设为当前' : '设为首选', 'pin', 'xbw-secondary');
                pinBtn.addEventListener('click', () => {
                  if (entry.source === 'url') onPinUrl(entry.item.id);
                  else onPinLocal(entry.item.id);
                });
                actions.append(pinBtn);
              }
              const delBtn = makeButton('删除', 'delete', 'xbw-danger');
              delBtn.addEventListener('click', () => {
                if (entry.source === 'url') onDeleteUrl(entry.item.id);
                else onDeleteLocal(entry.item.id);
              });
              actions.append(delBtn);

              card.append(thumbWrap, caption, actions);
              grid.append(card);
            });
            return grid;
          };

          if (activeTab === 'character') {
            const targetOptions = collectVisualTargetOptions(state);
            const baseRoleKey = selectedTargetKey.split('::')[0].trim();
            const activeFormSuffix = selectedTargetKey.includes('::') ? selectedTargetKey.split('::')[1].trim() : '';
            const mfVisualGroup = MULTI_FORM_GROUPS.find(g => (g.isGuest || g.unifyStorageToPrimary) && g.roleId === baseRoleKey);
            if (!targetOptions.some(opt => opt.key === baseRoleKey)) {
              targetOptions.unshift({ key: baseRoleKey, label: `${baseRoleKey}（自定义目标）`, group: '已配置自定义图' });
            }
            const currentOpt = targetOptions.find(opt => opt.key === baseRoleKey);
            const formObj = mfVisualGroup && activeFormSuffix ? findFormInGroup(mfVisualGroup, activeFormSuffix) : null;
            const baseDisplayName = baseRoleKey === PLAYER_CHARACTER_ID
              ? (statusText(state?.身份?.姓名, '').trim() || '主角（玩家本人）')
              : (GUEST_REGISTRY[baseRoleKey]?.name || characterProfileFor(baseRoleKey)?.name || currentOpt?.label?.replace(/（.*$/, '').replace(/^\[[^\]]+\]\s*/, '') || baseRoleKey);
            const targetDisplayName = formObj ? `${baseDisplayName}（${formObj.displayName}形态）` : baseDisplayName;
            const liveVisual = characterVisualFor(baseRoleKey, baseDisplayName, activeFormSuffix);

            // Character Hero Preview + Picker
            const hero = DOC.createElement('div');
            hero.className = 'xbw-vis-hero';

            const thumbs = DOC.createElement('div');
            thumbs.className = 'xbw-vis-hero-thumbs';
            const avBox = DOC.createElement('div');
            avBox.className = 'xbw-vis-hero-avatar';
            if (liveVisual.avatars[0]) {
              const avImg = DOC.createElement('img');
              avImg.alt = `${targetDisplayName}头像预览`;
              avImg.referrerPolicy = 'no-referrer';
              setStatusImage(avImg, liveVisual.avatars[0], avImg.alt);
              avImg.addEventListener('error', () => {
                avBox.replaceChildren();
                avBox.textContent = statusMonogram(targetDisplayName);
              }, { once: true });
              avBox.append(avImg);
            } else {
              avBox.textContent = statusMonogram(targetDisplayName);
            }

            const ptBox = DOC.createElement('div');
            ptBox.className = 'xbw-vis-hero-portrait';
            if (liveVisual.portraits[0]) {
              const ptImg = DOC.createElement('img');
              ptImg.alt = `${targetDisplayName}立绘预览`;
              ptImg.referrerPolicy = 'no-referrer';
              setStatusImage(ptImg, liveVisual.portraits[0], ptImg.alt);
              ptImg.addEventListener('error', () => {
                ptBox.replaceChildren();
                ptBox.textContent = '无立绘';
              }, { once: true });
              ptBox.append(ptImg);
            } else {
              ptBox.textContent = '无立绘';
            }
            thumbs.append(avBox, ptBox);

            const controls = DOC.createElement('div');
            controls.className = 'xbw-vis-hero-controls';
            const titleRow = DOC.createElement('div');
            titleRow.className = 'xbw-vis-hero-title';
            const nameStrong = DOC.createElement('strong');
            nameStrong.textContent = targetDisplayName;
            const idChip = DOC.createElement('span');
            idChip.className = 'xbw-vis-hero-id';
            idChip.textContent = selectedTargetKey === PLAYER_CHARACTER_ID ? 'PLAYER' : selectedTargetKey;
            titleRow.append(nameStrong, idChip);

            const filterRow = DOC.createElement('div');
            filterRow.className = 'xbw-vis-hero-filters';
            const searchInput = DOC.createElement('input');
            searchInput.type = 'search';
            searchInput.placeholder = '搜索角色名或 ID…';
            searchInput.value = targetSearch;

            const select = DOC.createElement('select');
            select.setAttribute('aria-label', '选择角色');
            const populateSelect = () => {
              select.replaceChildren();
              const needle = targetSearch.trim().toLowerCase();
              const groups = new Map();
              targetOptions
                .filter(opt => opt.key === baseRoleKey || !needle || opt.label.toLowerCase().includes(needle) || opt.key.toLowerCase().includes(needle))
                .forEach(opt => {
                  if (!groups.has(opt.group)) groups.set(opt.group, []);
                  groups.get(opt.group).push(opt);
                });
              groups.forEach((items, groupName) => {
                const og = DOC.createElement('optgroup');
                og.label = groupName;
                items.forEach(opt => {
                  const option = DOC.createElement('option');
                  option.value = opt.key;
                  option.textContent = opt.label;
                  option.selected = opt.key === baseRoleKey;
                  og.append(option);
                });
                select.append(og);
              });
            };
            populateSelect();
            searchInput.addEventListener('input', () => {
              targetSearch = searchInput.value;
              populateSelect();
            });
            select.addEventListener('change', () => {
              selectedTargetKey = select.value;
              setFeedback(null);
              renderBody();
            });

            const toggleCustomBtn = DOC.createElement('button');
            toggleCustomBtn.type = 'button';
            toggleCustomBtn.className = 'xbw-vis-link-btn';
            toggleCustomBtn.textContent = showCustomNpcInput ? '收起' : '+ 原创 NPC';
            toggleCustomBtn.addEventListener('click', () => {
              showCustomNpcInput = !showCustomNpcInput;
              renderBody();
            });

            filterRow.append(searchInput, select, toggleCustomBtn);
            controls.append(titleRow, filterRow);

            if (mfVisualGroup) {
              const formStrip = DOC.createElement('div');
              formStrip.className = 'xbw-vis-form-strip';
              const stripLabel = DOC.createElement('span');
              stripLabel.textContent = '形态视觉槽位：';
              formStrip.append(stripLabel);
              mfVisualGroup.forms.forEach(f => {
                const slotKey = f.formId === mfVisualGroup.defaultFormId ? mfVisualGroup.roleId : `${mfVisualGroup.roleId}::${f.formId}`;
                const btn = DOC.createElement('button');
                btn.type = 'button';
                btn.className = `xbw-vis-form-btn${selectedTargetKey === slotKey ? ' is-active' : ''}`;
                btn.textContent = f.displayName;
                btn.addEventListener('click', () => {
                  selectedTargetKey = slotKey;
                  setFeedback(null);
                  renderBody();
                });
                formStrip.append(btn);
              });
              controls.append(formStrip);
            }

            if (showCustomNpcInput) {
              const customNpcRow = DOC.createElement('div');
              customNpcRow.className = 'xbw-vis-input-row';
              const customNpcInput = DOC.createElement('input');
              customNpcInput.type = 'text';
              customNpcInput.placeholder = '输入原创 NPC 名称或稳定 ID';
              const customNpcBtn = makeButton('切换', 'switch-custom-npc', 'xbw-secondary');
              customNpcInput.addEventListener('keydown', event => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  customNpcBtn.click();
                }
              });
              customNpcBtn.addEventListener('click', () => {
                const raw = customNpcInput.value.trim();
                if (!raw) {
                  setFeedback('请先输入原创 NPC 的名称或 ID。', 'error');
                  renderBody();
                  return;
                }
                selectedTargetKey = canonicalVisualCharKey(raw, raw);
                showCustomNpcInput = false;
                setFeedback(`已切换到目标：${selectedTargetKey}`, 'ok');
                renderBody();
              });
              customNpcRow.append(customNpcInput, customNpcBtn);
              controls.append(customNpcRow);
            }

            hero.append(thumbs, controls);
            body.append(hero);

            const urlEntry = customVisualConfig.characters?.[selectedTargetKey] || {
              avatars: [],
              portraits: [],
              hideBuiltinAvatars: false,
              hideBuiltinPortraits: false,
            };
            const localEntry = customVisualLocalIndex.characters?.[selectedTargetKey] || {
              avatars: [],
              portraits: [],
              pinnedAvatarLocalId: '',
              pinnedPortraitLocalId: '',
            };
            const builtinAsset = CHARACTER_VISUAL_ASSETS[selectedTargetKey] || {};

            const columns = DOC.createElement('div');
            columns.className = 'xbw-vis-columns';

            [
              {
                kind: 'avatar',
                title: '角色头像',
                listKey: 'avatars',
                pinnedKey: 'pinnedAvatarLocalId',
                hideKey: 'hideBuiltinAvatars',
                builtinCount: Array.isArray(builtinAsset.avatars) ? builtinAsset.avatars.length : 0,
              },
              {
                kind: 'portrait',
                title: '角色立绘',
                listKey: 'portraits',
                pinnedKey: 'pinnedPortraitLocalId',
                hideKey: 'hideBuiltinPortraits',
                builtinCount: Array.isArray(builtinAsset.portraits) ? builtinAsset.portraits.length : 0,
              },
            ].forEach(spec => {
              const sec = DOC.createElement('div');
              sec.className = 'xbw-vis-section';
              const head = DOC.createElement('div');
              head.className = 'xbw-vis-section-head';
              const h4 = DOC.createElement('h4');
              h4.textContent = spec.title;
              const customCount = urlEntry[spec.listKey].length + localEntry[spec.listKey].length;
              const countPill = DOC.createElement('span');
              countPill.className = 'xbw-vis-count';
              countPill.textContent = `自定义 ${customCount}${spec.builtinCount ? ` · 内置 ${spec.builtinCount}` : ''}`;
              head.append(h4, countPill);

              const inputRow = DOC.createElement('div');
              inputRow.className = 'xbw-vis-input-row';
              const urlInput = DOC.createElement('input');
              urlInput.type = 'url';
              urlInput.placeholder = '粘贴图床直链 https://…（跨设备同步）';
              const addUrlBtn = makeButton('添加', `add-url-${spec.kind}`, 'xbw-primary');
              urlInput.addEventListener('keydown', event => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  addUrlBtn.click();
                }
              });
              addUrlBtn.addEventListener('click', async () => {
                const checked = normalizeCustomImageUrl(urlInput.value);
                if (!checked.ok) {
                  setFeedback(checked.error, 'error');
                  renderBody();
                  return;
                }
                const next = mutateCustomCharacterUrlEntry(selectedTargetKey, entry => {
                  entry[spec.listKey] = entry[spec.listKey].filter(item => item.url !== checked.url);
                  entry[spec.listKey].unshift({
                    id: `url_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
                    url: checked.url,
                  });
                });
                if (customVisualLocalIndex.characters?.[selectedTargetKey]) {
                  customVisualLocalIndex.characters[selectedTargetKey][spec.pinnedKey] = '';
                  saveCustomVisualLocalIndex();
                }
                statusVisualIndex.set(`${selectedTargetKey}:${spec.kind}`, 0);
                const receipt = await saveCustomVisualConfig(next);
                const synced = receipt.settings || receipt.characterVar || receipt.chatMetadata;
                setFeedback(
                  synced
                    ? `已添加${spec.title}图床链接并设为首选，已同步至服务端。`
                    : `已添加${spec.title}图床链接（已暂存本机）。`,
                  'ok',
                );
                renderBody();
              });
              inputRow.append(urlInput, addUrlBtn);

              const fileInput = DOC.createElement('input');
              fileInput.type = 'file';
              fileInput.accept = 'image/*';
              fileInput.hidden = true;
              const addLocalBtn = DOC.createElement('button');
              addLocalBtn.type = 'button';
              addLocalBtn.className = 'xbw-vis-upload-btn';
              addLocalBtn.textContent = '+ 从本机选择图片（自动压缩 · 仅当前设备可见）';
              addLocalBtn.addEventListener('click', () => fileInput.click());
              fileInput.addEventListener('change', async () => {
                const file = fileInput.files?.[0];
                fileInput.value = '';
                if (!file) return;
                addLocalBtn.disabled = true;
                addLocalBtn.textContent = '压缩保存中…';
                try {
                  const compressed = await compressLocalImageFile(file, spec.kind);
                  const localId = `loc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
                  await putCustomVisualBlob(localId, compressed.blob);
                  const entry = ensureLocalCharEntry(selectedTargetKey);
                  entry[spec.listKey].unshift({
                    id: localId,
                    label: file.name || '本地图片',
                    mime: compressed.mime,
                    bytes: compressed.bytes,
                    createdAt: Date.now(),
                  });
                  entry[spec.pinnedKey] = localId;
                  saveCustomVisualLocalIndex();
                  statusVisualIndex.set(`${selectedTargetKey}:${spec.kind}`, 0);
                  clearStatusImageFailureCaches();
                  renderStatusBars();
                  setFeedback(`已保存本地${spec.title}（${formatVisualBytes(compressed.bytes)}）并设为本机首选。`, 'ok');
                } catch (error) {
                  setFeedback(safeText(error?.message || error || '本地图片处理失败'), 'error');
                }
                renderBody();
              });

              sec.append(head, inputRow, addLocalBtn, fileInput);

              if (spec.builtinCount > 0) {
                const hideLabel = DOC.createElement('label');
                hideLabel.className = 'xbw-vis-switch';
                const hideBox = DOC.createElement('input');
                hideBox.type = 'checkbox';
                hideBox.checked = urlEntry[spec.hideKey] === true;
                hideBox.addEventListener('change', async () => {
                  const next = mutateCustomCharacterUrlEntry(selectedTargetKey, entry => {
                    entry[spec.hideKey] = hideBox.checked;
                  });
                  statusVisualIndex.set(`${selectedTargetKey}:${spec.kind}`, 0);
                  await saveCustomVisualConfig(next);
                  setFeedback(hideBox.checked ? `已隐藏 ${spec.builtinCount} 张内置${spec.title}。` : `已恢复显示内置${spec.title}。`, 'ok');
                  renderBody();
                });
                const switchText = DOC.createElement('span');
                switchText.textContent = `仅显示自定义图（隐藏内置 ${spec.builtinCount} 张）`;
                hideLabel.append(hideBox, switchText);
                sec.append(hideLabel);
              }

              const cards = buildAssetCards({
                kind: spec.kind,
                urlItems: urlEntry[spec.listKey],
                localItems: localEntry[spec.listKey],
                pinnedLocalId: localEntry[spec.pinnedKey],
                onPinUrl: async itemId => {
                  const next = mutateCustomCharacterUrlEntry(selectedTargetKey, entry => {
                    const target = entry[spec.listKey].find(item => item.id === itemId);
                    if (!target) return;
                    entry[spec.listKey] = [target, ...entry[spec.listKey].filter(item => item.id !== itemId)];
                  });
                  if (customVisualLocalIndex.characters?.[selectedTargetKey]) {
                    customVisualLocalIndex.characters[selectedTargetKey][spec.pinnedKey] = '';
                    saveCustomVisualLocalIndex();
                  }
                  statusVisualIndex.set(`${selectedTargetKey}:${spec.kind}`, 0);
                  await saveCustomVisualConfig(next);
                  setFeedback(`已设为首选${spec.title}并同步。`, 'ok');
                  renderBody();
                },
                onPinLocal: itemId => {
                  const entry = ensureLocalCharEntry(selectedTargetKey);
                  const target = entry[spec.listKey].find(item => item.id === itemId);
                  if (!target) return;
                  entry[spec.listKey] = [target, ...entry[spec.listKey].filter(item => item.id !== itemId)];
                  entry[spec.pinnedKey] = itemId;
                  saveCustomVisualLocalIndex();
                  statusVisualIndex.set(`${selectedTargetKey}:${spec.kind}`, 0);
                  renderStatusBars();
                  setFeedback(`已设为本机首选${spec.title}。`, 'ok');
                  renderBody();
                },
                onDeleteUrl: async itemId => {
                  const next = mutateCustomCharacterUrlEntry(selectedTargetKey, entry => {
                    entry[spec.listKey] = entry[spec.listKey].filter(item => item.id !== itemId);
                  });
                  statusVisualIndex.set(`${selectedTargetKey}:${spec.kind}`, 0);
                  await saveCustomVisualConfig(next);
                  setFeedback('已删除图床链接并同步。', 'ok');
                  renderBody();
                },
                onDeleteLocal: async itemId => {
                  const entry = customVisualLocalIndex.characters?.[selectedTargetKey];
                  if (entry) {
                    entry[spec.listKey] = entry[spec.listKey].filter(item => item.id !== itemId);
                    if (entry[spec.pinnedKey] === itemId) entry[spec.pinnedKey] = '';
                    pruneEmptyLocalCharEntry(selectedTargetKey);
                    saveCustomVisualLocalIndex();
                  }
                  await deleteCustomVisualBlob(itemId);
                  statusVisualIndex.set(`${selectedTargetKey}:${spec.kind}`, 0);
                  renderStatusBars();
                  setFeedback('已删除本地图片。', 'ok');
                  renderBody();
                },
              });
              sec.append(cards);
              columns.append(sec);
            });

            body.append(columns);
            return;
          }

          if (activeTab === 'background') {
            const bgSec = DOC.createElement('div');
            bgSec.className = 'xbw-vis-section';
            const head = DOC.createElement('div');
            head.className = 'xbw-vis-section-head';
            const h4 = DOC.createElement('h4');
            h4.textContent = '状态栏全局自定义背景';
            const bgCount = (customVisualConfig.background?.items?.length || 0) + (customVisualLocalIndex.background?.length || 0);
            const countPill = DOC.createElement('span');
            countPill.className = 'xbw-vis-count';
            countPill.textContent = `共 ${bgCount} 张`;
            head.append(h4, countPill);

            // Live Background + Scrim Preview Stage
            const activeBg = resolveActiveBackgroundAsset();
            const currentScrim = Number.isFinite(Number(customVisualConfig.background?.scrim))
              ? customVisualConfig.background.scrim
              : 48;
            const currentFit = customVisualConfig.background?.fit === 'contain' ? 'contain' : 'cover';

            const preview = DOC.createElement('div');
            preview.className = 'xbw-vis-bg-preview';
            preview.style.setProperty('--xbw-preview-scrim', (currentScrim / 100).toFixed(2));
            preview.style.setProperty('--xbw-preview-fit', currentFit);
            if (activeBg?.src) {
              const pImg = DOC.createElement('img');
              pImg.src = activeBg.src;
              pImg.alt = '状态栏背景预览';
              pImg.referrerPolicy = 'no-referrer';
              preview.append(pImg);
            }
            const pScrim = DOC.createElement('span');
            pScrim.className = 'xbw-vis-bg-preview-scrim';
            const pHud = DOC.createElement('div');
            pHud.className = 'xbw-vis-bg-preview-hud';
            const pTitle = DOC.createElement('strong');
            pTitle.textContent = activeBg ? '实时效果预览 · 状态栏文字清晰度' : '尚未设置背景（默认纯黑底）';
            const pMeta = DOC.createElement('small');
            pMeta.textContent = activeBg ? `暗度 ${currentScrim}% · ${currentFit === 'contain' ? '完整显示' : '铺满裁剪'}` : '透明立绘可直接叠加在背景上';
            pHud.append(pTitle, pMeta);
            preview.append(pScrim, pHud);

            const inputRow = DOC.createElement('div');
            inputRow.className = 'xbw-vis-input-row';
            const urlInput = DOC.createElement('input');
            urlInput.type = 'url';
            urlInput.placeholder = '粘贴状态栏背景图床直链 https://…（跨设备同步）';
            const addUrlBtn = makeButton('添加图床背景', 'add-bg-url', 'xbw-primary');
            urlInput.addEventListener('keydown', event => {
              if (event.key === 'Enter') {
                event.preventDefault();
                addUrlBtn.click();
              }
            });
            addUrlBtn.addEventListener('click', async () => {
              const checked = normalizeCustomImageUrl(urlInput.value);
              if (!checked.ok) {
                setFeedback(checked.error, 'error');
                renderBody();
                return;
              }
              const next = cloneStatusState(customVisualConfig) || createEmptyCustomVisualConfig();
              next.background.items = (next.background.items || []).filter(item => item.url !== checked.url);
              next.background.items.unshift({
                id: `url_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
                url: checked.url,
              });
              customVisualLocalIndex.pinnedBackgroundLocalId = '';
              saveCustomVisualLocalIndex();
              await saveCustomVisualConfig(next);
              setFeedback('已添加图床背景并设为当前，已同步至服务端。', 'ok');
              renderBody();
            });
            inputRow.append(urlInput, addUrlBtn);

            const fileInput = DOC.createElement('input');
            fileInput.type = 'file';
            fileInput.accept = 'image/*';
            fileInput.hidden = true;
            const addLocalBtn = DOC.createElement('button');
            addLocalBtn.type = 'button';
            addLocalBtn.className = 'xbw-vis-upload-btn';
            addLocalBtn.textContent = '+ 从本机选择背景图（自动压缩 · 仅当前设备可见）';
            addLocalBtn.addEventListener('click', () => fileInput.click());
            fileInput.addEventListener('change', async () => {
              const file = fileInput.files?.[0];
              fileInput.value = '';
              if (!file) return;
              addLocalBtn.disabled = true;
              addLocalBtn.textContent = '压缩保存中…';
              try {
                const compressed = await compressLocalImageFile(file, 'background');
                const localId = `loc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
                await putCustomVisualBlob(localId, compressed.blob);
                customVisualLocalIndex.background.unshift({
                  id: localId,
                  label: file.name || '本地背景',
                  mime: compressed.mime,
                  bytes: compressed.bytes,
                  createdAt: Date.now(),
                });
                customVisualLocalIndex.pinnedBackgroundLocalId = localId;
                saveCustomVisualLocalIndex();
                clearStatusImageFailureCaches();
                renderStatusBars();
                setFeedback(`已保存本地背景（${formatVisualBytes(compressed.bytes)}）并设为当前。`, 'ok');
              } catch (error) {
                setFeedback(safeText(error?.message || error || '本地背景处理失败'), 'error');
              }
              renderBody();
            });

            // Scrim slider + fit segmented control
            const sliderRow = DOC.createElement('div');
            sliderRow.className = 'xbw-vis-slider-row';
            const scrimLabel = DOC.createElement('span');
            scrimLabel.textContent = `遮罩暗度 ${currentScrim}%`;
            const scrimInput = DOC.createElement('input');
            scrimInput.type = 'range';
            scrimInput.min = '0';
            scrimInput.max = '85';
            scrimInput.step = '1';
            scrimInput.value = String(currentScrim);
            scrimInput.addEventListener('input', () => {
              const val = Math.max(0, Math.min(85, Number(scrimInput.value) || 0));
              scrimLabel.textContent = `遮罩暗度 ${val}%`;
              preview.style.setProperty('--xbw-preview-scrim', (val / 100).toFixed(2));
              if (activeBg) pMeta.textContent = `暗度 ${val}% · ${currentFit === 'contain' ? '完整显示' : '铺满裁剪'}`;
              customVisualConfig.background.scrim = val;
              $$(DOC, STATUS_ROOT_SELECTOR).forEach(root => {
                root.style.setProperty('--xbw-status-bg-scrim', (val / 100).toFixed(2));
              });
            });
            scrimInput.addEventListener('change', async () => {
              const next = cloneStatusState(customVisualConfig) || createEmptyCustomVisualConfig();
              next.background.scrim = Math.max(0, Math.min(85, Number(scrimInput.value) || 0));
              await saveCustomVisualConfig(next);
            });

            const fitGroup = DOC.createElement('div');
            fitGroup.className = 'xbw-vis-fit-group';
            [
              ['cover', '铺满裁剪'],
              ['contain', '完整显示'],
            ].forEach(([val, text]) => {
              const btn = makeButton(text, `bg-fit-${val}`, currentFit === val ? 'is-active' : '');
              btn.addEventListener('click', async () => {
                if (currentFit === val) return;
                const next = cloneStatusState(customVisualConfig) || createEmptyCustomVisualConfig();
                next.background.fit = val;
                await saveCustomVisualConfig(next);
                setFeedback(`背景显示方式已切为「${text}」并同步。`, 'ok');
                renderBody();
              });
              fitGroup.append(btn);
            });
            sliderRow.append(scrimLabel, scrimInput, fitGroup);

            const cards = buildAssetCards({
              kind: 'background',
              urlItems: customVisualConfig.background?.items || [],
              localItems: customVisualLocalIndex.background || [],
              pinnedLocalId: customVisualLocalIndex.pinnedBackgroundLocalId,
              onPinUrl: async itemId => {
                const next = cloneStatusState(customVisualConfig) || createEmptyCustomVisualConfig();
                const target = next.background.items.find(item => item.id === itemId);
                if (!target) return;
                next.background.items = [target, ...next.background.items.filter(item => item.id !== itemId)];
                customVisualLocalIndex.pinnedBackgroundLocalId = '';
                saveCustomVisualLocalIndex();
                await saveCustomVisualConfig(next);
                setFeedback('已切换为当前状态栏背景并同步。', 'ok');
                renderBody();
              },
              onPinLocal: itemId => {
                const target = customVisualLocalIndex.background.find(item => item.id === itemId);
                if (!target) return;
                customVisualLocalIndex.background = [target, ...customVisualLocalIndex.background.filter(item => item.id !== itemId)];
                customVisualLocalIndex.pinnedBackgroundLocalId = itemId;
                saveCustomVisualLocalIndex();
                renderStatusBars();
                setFeedback('已切换为本机状态栏背景。', 'ok');
                renderBody();
              },
              onDeleteUrl: async itemId => {
                const next = cloneStatusState(customVisualConfig) || createEmptyCustomVisualConfig();
                next.background.items = next.background.items.filter(item => item.id !== itemId);
                await saveCustomVisualConfig(next);
                setFeedback('已删除图床背景并同步。', 'ok');
                renderBody();
              },
              onDeleteLocal: async itemId => {
                customVisualLocalIndex.background = customVisualLocalIndex.background.filter(item => item.id !== itemId);
                if (customVisualLocalIndex.pinnedBackgroundLocalId === itemId) customVisualLocalIndex.pinnedBackgroundLocalId = '';
                saveCustomVisualLocalIndex();
                await deleteCustomVisualBlob(itemId);
                renderStatusBars();
                setFeedback('已删除本地缓存背景。', 'ok');
                renderBody();
              },
            });

            bgSec.append(head, preview, inputRow, addLocalBtn, fileInput, sliderRow, cards);
            body.append(bgSec);
            return;
          }

          if (activeTab === 'settings') {
            const visualSettingsSec = DOC.createElement('div');
            visualSettingsSec.className = 'xbw-vis-section';
            const vsHead = DOC.createElement('div');
            vsHead.className = 'xbw-vis-section-head';
            const vsH4 = DOC.createElement('h4');
            vsH4.textContent = '状态栏立绘高度与背景暗度';
            const vsCount = DOC.createElement('span');
            vsCount.className = 'xbw-vis-count';
            vsCount.textContent = '实时生效';
            vsHead.append(vsH4, vsCount);

            // Portrait height slider (190..760px)
            const heightRow = DOC.createElement('div');
            heightRow.className = 'xbw-vis-slider-row';
            const heightLabel = DOC.createElement('span');
            const effectiveHeight = consolePortraitHeight > 0 ? consolePortraitHeight : 380;
            heightLabel.textContent = consolePortraitHeight > 0
              ? `立绘高度 ${consolePortraitHeight}px`
              : '立绘高度 自适应';
            const heightInput = DOC.createElement('input');
            heightInput.type = 'range';
            heightInput.min = '190';
            heightInput.max = '760';
            heightInput.step = '10';
            heightInput.value = String(effectiveHeight);
            heightInput.setAttribute('aria-label', '状态栏立绘高度');
            applySwipeFirewall(heightInput);
            heightInput.addEventListener('input', () => {
              const clamped = clampPortraitHeightValue(heightInput.value);
              consolePortraitHeight = clamped;
              heightLabel.textContent = `立绘高度 ${clamped}px`;
              applyPortraitHeightToRoots();
            });
            heightInput.addEventListener('change', () => {
              saveConsoleSettings();
              setFeedback(`状态栏立绘高度已设定为 ${consolePortraitHeight}px。`, 'ok');
            });
            const autoHeightBtn = makeButton('自适应', 'reset-portrait-height', 'xbw-secondary');
            autoHeightBtn.addEventListener('click', () => {
              consolePortraitHeight = 0;
              applyPortraitHeightToRoots();
              saveConsoleSettings();
              heightLabel.textContent = '立绘高度 自适应';
              setFeedback('已恢复立绘自适应高度。', 'ok');
            });
            heightRow.append(heightLabel, heightInput, autoHeightBtn);

            // Background scrim slider (0..85%)
            const currentScrim = Number.isFinite(Number(customVisualConfig.background?.scrim))
              ? Math.max(0, Math.min(85, Math.trunc(Number(customVisualConfig.background.scrim))))
              : 48;
            const scrimRow = DOC.createElement('div');
            scrimRow.className = 'xbw-vis-slider-row';
            const scrimLabel = DOC.createElement('span');
            scrimLabel.textContent = `背景遮罩暗度 ${currentScrim}%`;
            const scrimInput = DOC.createElement('input');
            scrimInput.type = 'range';
            scrimInput.min = '0';
            scrimInput.max = '85';
            scrimInput.step = '1';
            scrimInput.value = String(currentScrim);
            scrimInput.setAttribute('aria-label', '背景遮罩暗度');
            applySwipeFirewall(scrimInput);
            scrimInput.addEventListener('input', () => {
              const val = Math.max(0, Math.min(85, Number(scrimInput.value) || 0));
              scrimLabel.textContent = `背景遮罩暗度 ${val}%`;
              customVisualConfig.background.scrim = val;
              $$(DOC, STATUS_ROOT_SELECTOR).forEach(root => {
                root.style.setProperty('--xbw-status-bg-scrim', (val / 100).toFixed(2));
              });
            });
            scrimInput.addEventListener('change', async () => {
              const next = cloneStatusState(customVisualConfig) || createEmptyCustomVisualConfig();
              next.background.scrim = Math.max(0, Math.min(85, Number(scrimInput.value) || 0));
              await saveCustomVisualConfig(next);
            });
            scrimRow.append(scrimLabel, scrimInput);
            visualSettingsSec.append(vsHead, heightRow, scrimRow);

            // Floating HUD & Monitor Quick Toggles + Prewarm Progress Bar
            const cacheSec = DOC.createElement('div');
            cacheSec.className = 'xbw-vis-section';
            const cHead = DOC.createElement('div');
            cHead.className = 'xbw-vis-section-head';
            const cH4 = DOC.createElement('h4');
            cH4.textContent = '悬浮 HUD 与全队立绘预缓存';
            cHead.append(cH4);

            const toggleRow = DOC.createElement('div');
            toggleRow.className = 'xbw-vis-input-row';
            const floatBtn = makeButton(
              floatHudEnabled ? '悬浮胶囊 HUD：ON' : '悬浮胶囊 HUD：OFF',
              'settings-float-hud',
              floatHudEnabled ? 'xbw-primary' : 'xbw-secondary',
            );
            floatBtn.addEventListener('click', () => {
              toggleFloatingStatusHud(!floatHudEnabled);
              renderBody();
            });
            const wbMonBtn = makeButton(
              wbMonitorEnabled ? '世界书 Token 监控：ON' : '世界书 Token 监控：OFF',
              'settings-wb-monitor',
              wbMonitorEnabled ? 'xbw-primary' : 'xbw-secondary',
            );
            wbMonBtn.dataset.xbwWbMonitorToggle = '1';
            wbMonBtn.addEventListener('click', () => {
              toggleWorldbookMonitor(!wbMonitorEnabled);
              renderBody();
            });
            const actionsOptBtn = makeButton(
              actionOptionsEnabled ? '快捷行动选项：ON' : '快捷行动选项：OFF',
              'settings-action-options',
              actionOptionsEnabled ? 'xbw-primary' : 'xbw-secondary',
            );
            actionsOptBtn.dataset.xbwActionOptionsToggle = '1';
            actionsOptBtn.setAttribute('aria-pressed', actionOptionsEnabled ? 'true' : 'false');
            actionsOptBtn.addEventListener('click', async () => {
              actionsOptBtn.disabled = true;
              await setActionOptionsEnabled(!actionOptionsEnabled);
              renderBody();
            });
            toggleRow.append(floatBtn, wbMonBtn, actionsOptBtn);

            const progressWrap = DOC.createElement('div');
            progressWrap.className = 'xbw-vis-progress-wrap';
            const prewarmRow = DOC.createElement('div');
            prewarmRow.className = 'xbw-vis-input-row';
            const prewarmBtn = makeButton('⚡ 一键预缓全队立绘', 'prewarm-portraits', 'xbw-primary');
            const progressText = DOC.createElement('span');
            progressText.className = 'xbw-vis-count';
            progressText.textContent = '就绪（跳过无 CORS 图源以防报错）';
            prewarmRow.append(prewarmBtn, progressText);

            const progressBar = DOC.createElement('progress');
            progressBar.id = 'xbw-portrait-cache-progress';
            progressBar.max = 100;
            progressBar.value = 0;

            prewarmBtn.addEventListener('click', async () => {
              prewarmBtn.disabled = true;
              progressBar.value = 0;
              const result = await prewarmPartyPortraits({
                state,
                onProgress: ({ done, total, failed }) => {
                  progressBar.max = Math.max(1, total);
                  progressBar.value = done;
                  progressText.textContent = total
                    ? `预热中 ${done} / ${total}${failed ? `（跳过/失败 ${failed}）` : ''}`
                    : '暂无可预热的图源';
                },
              });
              prewarmBtn.disabled = false;
              if (!result.total) {
                setFeedback('当前角色没有需要预热的外链图像。', 'info');
              } else {
                progressText.textContent = `预热完成 ${result.okCount} / ${result.total}${result.failed ? `（跳过 ${result.failed}）` : ''}`;
                HOST.toastr?.success?.(`全队立绘/头像预缓存完成：${result.okCount}/${result.total}`);
              }
            });

            progressWrap.append(prewarmRow, progressBar);
            cacheSec.append(cHead, toggleRow, progressWrap);
            body.append(visualSettingsSec, cacheSec);
            return;
          }

          // Tab 3: Backup & Reset
          const backupSec = DOC.createElement('div');
          backupSec.className = 'xbw-vis-section';
          const bHead = DOC.createElement('div');
          bHead.className = 'xbw-vis-section-head';
          const bh4 = DOC.createElement('h4');
          bh4.textContent = '图床链接 JSON 备份与迁移';
          const bSub = DOC.createElement('span');
          bSub.className = 'xbw-vis-count';
          bSub.textContent = '仅含图床链接';
          bHead.append(bh4, bSub);

          const jsonArea = DOC.createElement('textarea');
          jsonArea.className = 'xbw-vis-textarea';
          jsonArea.value = JSON.stringify(customVisualConfig, null, 2);

          const bActions = DOC.createElement('div');
          bActions.className = 'xbw-vis-input-row';
          const copyBtn = makeButton('复制 JSON', 'copy-vis-json', 'xbw-secondary');
          copyBtn.addEventListener('click', async () => {
            try {
              await (HOST.navigator?.clipboard ?? navigator.clipboard).writeText(jsonArea.value);
              setFeedback('已复制到剪贴板。', 'ok');
            } catch {
              jsonArea.select();
              setFeedback('已全选 JSON，请按 Ctrl+C 复制。', 'info');
            }
            renderBody();
          });
          const importBtn = makeButton('导入并同步覆盖', 'import-vis-json', 'xbw-primary');
          importBtn.addEventListener('click', async () => {
            try {
              const parsed = JSON.parse(jsonArea.value);
              const sanitized = sanitizeCustomVisualConfig(parsed);
              await saveCustomVisualConfig(sanitized);
              setFeedback('已导入图床配置并同步至服务端。', 'ok');
            } catch {
              setFeedback('JSON 格式无效，请检查内容是否完整。', 'error');
            }
            renderBody();
          });
          const forceSyncBtn = makeButton('从服务端重新拉取', 'resync-vis', 'xbw-secondary');
          forceSyncBtn.addEventListener('click', async () => {
            await syncCustomVisualConfigFromHost({ mirrorIfNewer: true });
            clearStatusImageFailureCaches();
            statusVisualRevision += 1;
            renderStatusBars(null, { forceRender: true });
            setFeedback('已重新拉取服务端图床配置。', 'ok');
            renderBody();
          });
          bActions.append(copyBtn, importBtn, forceSyncBtn);
          backupSec.append(bHead, jsonArea, bActions);

          const dangerSec = DOC.createElement('div');
          dangerSec.className = 'xbw-vis-section';
          const dHead = DOC.createElement('div');
          dHead.className = 'xbw-vis-section-head';
          const dh4 = DOC.createElement('h4');
          dh4.textContent = '清理与重置';
          dHead.append(dh4);
          const dRow = DOC.createElement('div');
          dRow.className = 'xbw-vis-input-row';
          const clearLocalBtn = makeButton('清空本机图片缓存', 'clear-local-vis', 'xbw-danger');
          clearLocalBtn.addEventListener('click', async () => {
            if (!await confirmAction('清空本机图片缓存', '仅删除本设备浏览器中上传的本地图片，不影响图床链接。确认清空？')) return;
            const ids = [
              ...customVisualLocalIndex.background.map(item => item.id),
              ...Object.values(customVisualLocalIndex.characters).flatMap(entry => [
                ...entry.avatars.map(item => item.id),
                ...entry.portraits.map(item => item.id),
              ]),
            ];
            customVisualLocalIndex = createEmptyCustomVisualLocalIndex();
            saveCustomVisualLocalIndex();
            for (const id of ids) await deleteCustomVisualBlob(id);
            renderStatusBars();
            setFeedback('已清空本机图片缓存。', 'ok');
            renderBody();
          });
          const clearUrlBtn = makeButton('清空所有图床链接（同步）', 'clear-url-vis', 'xbw-danger');
          clearUrlBtn.addEventListener('click', async () => {
            if (!await confirmAction('清空所有图床链接', '将清除本角色卡所有自定义图床头像、立绘和状态栏背景并同步到服务端（内置默认图不受影响）。确认清空？')) return;
            await saveCustomVisualConfig(createEmptyCustomVisualConfig());
            setFeedback('已清空全部自定义图床链接并同步。', 'ok');
            renderBody();
          });
          dRow.append(clearLocalBtn, clearUrlBtn);
          dangerSec.append(dHead, dRow);

          body.append(backupSec, dangerSec);
        };

        renderBody();
      },
    );
  }
  function registerCommands() {
    const context = liveContext();
    if (!context?.registerSlashCommand) return;
    const parser = context.SlashCommandParser;
    if (!parser?.commands?.['xbw-plot-console']) {
      context.registerSlashCommand('xbw-plot-console', async () => {
        openPlotConsole();
        return '';
      }, [], '打开 Xenoblade world 剧情控制台');
    }
    if (!parser?.commands?.['xbw-worldbook-console']) {
      context.registerSlashCommand('xbw-worldbook-console', async () => {
        openWorldbookConsole();
        return '';
      }, [], '打开 Xenoblade world 世界书控制');
    }
    if (!parser?.commands?.['xbw-visuals']) {
      context.registerSlashCommand('xbw-visuals', async () => {
        openVisualsConsole();
        return '';
      }, [], '打开 Xenoblade world 自定义头像、立绘与状态栏背景管理');
    }
    if (!parser?.commands?.['xbw-options']) {
      context.registerSlashCommand('xbw-options', async () => {
        openActionOptionsDrawer();
        return '';
      }, [], '打开 Xenoblade world 快捷行动选项抽屉');
    }
  }

  async function waitForMvu() {
    const readMvu = () => HOST.Mvu ?? globalThis.Mvu ?? null;
    if (typeof waitGlobalInitialized !== 'function') return readMvu();
    try {
      await Promise.race([
        waitGlobalInitialized('Mvu'),
        new HOST.Promise((_, reject) => HOST.setTimeout(() => reject(new Error('timeout')), 8000)),
      ]);
    } catch {
      return readMvu();
    }
    return readMvu();
  }

  function reconcileLiveHostStatDataInPlace() {
    const context = liveContext();
    const messages = Array.isArray(context?.chat) ? context.chat : [];
    let latestStat = null;
    let anyChanged = false;
    for (let index = messages.length - 1; index >= 0; index--) {
      const message = messages[index];
      if (!message || message.is_system) continue;
      const swipe = Number(message.swipe_id ?? 0);
      const slot = Array.isArray(message.variables) ? message.variables[swipe] : message.variables;
      if (slot?.stat_data && typeof slot.stat_data === 'object' && hasMeaningfulStatusState(slot.stat_data)) {
        latestStat = slot.stat_data;
        const c1 = normalizeCommittedMvuState(latestStat);
        const c2 = reconcilePendingClimaxEvents(latestStat, null, { settleReceipts: false });
        const c3 = syncAiDrivenFormChanges(latestStat, null, { source: 'reconcile-live-stat' });
        if (c1 || c2 || c3) {
          anyChanged = true;
          context?.saveChatDebounced?.();
        }
        break;
      }
    }
    const metadata = context?.chatMetadata ?? context?.chat_metadata;
    const chatStat = metadata?.variables?.stat_data;
    if (chatStat && typeof chatStat === 'object' && chatStat !== latestStat && hasMeaningfulStatusState(chatStat)) {
      const c1 = normalizeCommittedMvuState(chatStat);
      const c2 = reconcilePendingClimaxEvents(chatStat, null, { settleReceipts: false });
      const c3 = syncAiDrivenFormChanges(chatStat, null, { source: 'reconcile-chat-stat' });
      if (c1 || c2 || c3) {
        anyChanged = true;
        context?.saveMetadataDebounced?.();
        context?.saveChatDebounced?.();
      }
      if (!latestStat) latestStat = chatStat;
    }
    if (anyChanged && latestStat) {
      lastStatusState = null;
      statusStateByChat.delete(currentChatKey());
      refreshStatusBars(latestStat, { replaceCache: true });
    }
    return anyChanged;
  }

  function installMvuLifecycleListeners(candidate = null) {
    if (mvuLifecycleListenersBound || typeof eventOn !== 'function') return false;
    const activeMvu = candidate || mvu || HOST.Mvu || globalThis.Mvu || null;
    if (!activeMvu?.events) return false;
    mvuLifecycleListenersBound = true;
    eventOn(activeMvu.events.VARIABLE_INITIALIZED, variables => {
      const liveStat = variables?.stat_data && typeof variables.stat_data === 'object' ? variables.stat_data : null;
      if (liveStat) reconcilePendingClimaxEvents(liveStat, null, { settleReceipts: false });
      refreshStatusBars(liveStat, { replaceCache: true });
      refreshCharacterProfiles(false).finally(() => scheduleStatusRefresh([0, 300], null, { replaceCache: true }));
    });
    eventOn(activeMvu.events.VARIABLE_UPDATE_ENDED, (variables, variablesBeforeUpdate) => {
      const liveStat = variables?.stat_data && typeof variables.stat_data === 'object' ? variables.stat_data : null;
      const prevStat = variablesBeforeUpdate?.stat_data && typeof variablesBeforeUpdate.stat_data === 'object'
        ? variablesBeforeUpdate.stat_data
        : findPreviousFloorMvuStatData();
      let settledSync = false;
      if (liveStat) {
        reconcilePendingClimaxEvents(liveStat, prevStat, { settleReceipts: true });
        syncAiDrivenFormChanges(liveStat, prevStat, { source: 'mvu-update-ended', commitIfNeeded: true });
        settledSync = true;
      }
      if (isFloorDeferred) {
        markFloorDeferMvuUpdated(liveStat);
      } else {
        refreshStatusBars(liveStat, { replaceCache: true });
      }
      HOST.setTimeout(() => {
        refreshCharacterProfiles(false, {
          forceTimestamp: true,
          settleClimaxReceipts: !settledSync,
        }).finally(() => {
          scheduleStatusRefresh([0, 350], null, { replaceCache: true });
          scheduleAutoSwitchWorldbook(false, 400);
        });
      }, 120);
    });
    return true;
  }

  function getActiveContext() {
    const state = lastKnownStatusState() || currentState() || {};
    const world = state.世界 ?? {};
    const workId = resolveWorkId(world.作品ID || world.大版本);
    const workName = workConfig(workId)?.name || statusText(world.大版本, '');
    const chapterId = Math.max(1, Math.min(chapterCount(workId), Number(world.章节号) || 1));
    const chapterTitle = statusText(world.章节名, chapterName(workId, chapterId));
    const location = resolveWorldLocation(world, '未记录地点');
    const timeText = normalizeStoryTime(world.时间点, '时间未知');
    const models = hasMeaningfulStatusState(state) ? (buildCharacterModels(state) || []) : [];
    const inSceneNames = models
      .filter(c => !c.isPlayer && c.presence === true)
      .map(c => safeText(c.name).trim())
      .filter(Boolean);
    return {
      workId,
      workName,
      chapterId,
      chapterTitle,
      location,
      timeText,
      inSceneNames,
    };
  }

  function openPanel(tab = 'plot') {
    const clean = safeText(tab).trim().toLowerCase();
    if (!isSafeObjectKey(clean)) return { ok: false, reason: '无效面板标识' };
    if (clean === 'plot') {
      openPlotConsole();
      return { ok: true, tab: 'plot' };
    }
    if (clean === 'worldbook') {
      openWorldbookConsole();
      return { ok: true, tab: 'worldbook' };
    }
    if (clean === 'options') {
      openActionOptionsDrawer();
      return { ok: true, tab: 'options' };
    }
    if (clean === 'settings' || clean === 'visuals' || clean === 'character' || clean === 'background' || clean === 'backup') {
      const initialTab = clean === 'visuals' ? 'character' : clean;
      openVisualsConsole({ initialTab });
      return { ok: true, tab: initialTab };
    }
    return { ok: false, reason: `未知面板：${clean}` };
  }

  async function boot() {
    // Start the non-destructive book check before MVU tries to read InitVar.
    const worldbookReady = ensureBoundWorldbook();
    ensureStyles();
    prewarmEmbeddedCharacterProfiles();
    installConsoleUnloadCleanup();
    installStatusLayoutResizeSync();
    installStatusDomObserver();
    installRegexChangeRecovery();
    loadConsoleSettings();
    loadCustomVisualLocalIndex();
    await syncCustomVisualConfigFromHost({ mirrorIfNewer: true });
    await preloadCustomVisualLocalBlobs();
    ensureCardRegexAllowed();
    registerCommands();
    registerTavernHelperButtons();
    mvu = HOST.Mvu ?? globalThis.Mvu ?? await waitForMvu();
    installMvuHostBridge();
    installMvuLifecycleListeners();
    await worldbookReady;
    await syncActionOptionsStateFromWorldbook();
    await refreshCharacterProfiles(true);
    refreshStatusBars();
    applyPortraitHeightToRoots();
    installPhoneUnreadListener();
    syncPhoneUnreadBadges();
    syncTransPromptInjection();
    if (floatHudEnabled) renderFloatingStatusHud();
    if (wbMonitorEnabled) renderWorldbookFloatMonitor();
    scheduleProfileRefresh([600], false);
    const tavernEvents = globalThis.tavern_events ?? HOST.tavern_events ?? null;
    if (typeof eventOn === 'function' && tavernEvents) {
      eventOn(tavernEvents.CHAT_CHANGED, async () => {
        installMvuLifecycleListeners();
        const nextChatKey = currentChatKey();
        const chatIdentityChanged = Boolean(lastStatusChatKey && nextChatKey !== lastStatusChatKey);
        if (!statusViewByChat.has(nextChatKey)) {
          statusViewByChat.set(nextChatKey, { activeTab: 'status', roleSubtab: 'status', characterId: '' });
        }
        const nextView = statusViewByChat.get(nextChatKey);
        statusActiveTab = normalizePrimaryStatusTab(nextView.activeTab || 'status');
        statusRoleSubtab = normalizeRoleSubtab(nextView.roleSubtab || 'status');
        statusSelectedCharacterId = nextView.characterId || '';
        statusChatEpoch += 1;
        if (statusRefreshTimer) HOST.clearTimeout(statusRefreshTimer);
        statusRefreshTimer = null;
        if (statusRafId && typeof HOST.cancelAnimationFrame === 'function') {
          try { HOST.cancelAnimationFrame(statusRafId); } catch {}
          statusRafId = null;
        }
        if (domObserverDebounceTimer) HOST.clearTimeout(domObserverDebounceTimer);
        domObserverDebounceTimer = null;
        if (autoSwitchDebounceTimer) HOST.clearTimeout(autoSwitchDebounceTimer);
        autoSwitchDebounceTimer = null;
        if (profileRefreshTimer) HOST.clearTimeout(profileRefreshTimer);
        profileRefreshTimer = null;
        releaseFloorDefer({ reason: 'chat-changed', flush: false });
        closeMicroEditPopover();
        closeHelpPopover();
        lastStatusState = null;
        clearCharacterModelsCache();
        historicalRootUiState = new WeakMap();
        invalidateWorldbookCache();
        statusStateByChat.delete(nextChatKey);
        if (chatIdentityChanged) {
          fallbackChatKey = '';
          statusVisualIndex.clear();
          $$(DOC, STATUS_ROOT_SELECTOR).forEach(root => resetStatusRoot(root, { isHistorical: false }));
        }
        syncCustomVisualConfigFromHost({ mirrorIfNewer: true }).finally(() => refreshStatusBars());
        syncTransPromptInjection();
        syncPhoneUnreadBadges();
        if (floatHudEnabled) renderFloatingStatusHud();
        if (wbMonitorEnabled) renderWorldbookFloatMonitor();
        scheduleProfileRefresh([0, 400], true);
        scheduleStatusRefresh([0, 350, 1200]);
        registerTavernHelperButtons();
        scheduleAutoSwitchWorldbook(false, 500);
      });
      const onPreGenReconcile = () => {
        try {
          reconcileLiveHostStatDataInPlace();
        } catch (error) {
          console.warn('[Xenoblade world] Pre-generation reconcile skipped', error);
        }
      };
      const refreshFloorOrLatest = (mesId, { forceRender = false, reconcile = false } = {}) => {
        const mesNum = (mesId !== undefined && mesId !== null && mesId !== '') ? Number(mesId) : null;
        const hasValidMesNum = mesNum !== null && Number.isInteger(mesNum) && mesNum >= 0;
        const ctxInfo = buildLatestStatusContext();
        const isHistFloor = hasValidMesNum
          && ctxInfo.latestMvuFloorIdx >= 0
          && mesNum < ctxInfo.latestMvuFloorIdx;
        if (isHistFloor) {
          const floorRoot = DOC.querySelector(`.mes[mesid="${mesNum}"]`)?.querySelector?.(STATUS_ROOT_SELECTOR) ?? null;
          if (floorRoot) {
            renderStatusBars(null, { targetRoot: floorRoot, forceRender });
            HOST.setTimeout(() => renderStatusBars(null, { targetRoot: floorRoot }), 120);
          } else {
            scheduleStatusRefresh([0, 120], null, { forceRender });
          }
          return;
        }
        if (reconcile) onPreGenReconcile();
        if (forceRender) {
          lastStatusState = null;
          statusStateByChat.delete(currentChatKey());
          clearCharacterModelsCache();
        }
        scheduleStatusRefresh([0, 150], null, { replaceCache: true, forceRender });
      };
      // 提示词预演也会发 STARTED，却不会发对应的 ENDED。不能让它挂起新楼层，
      // 也不能用预演重置正在等待 MVU 落盘的真实回合。
      if (tavernEvents.GENERATION_AFTER_COMMANDS) {
        eventOn(tavernEvents.GENERATION_AFTER_COMMANDS, (_type, _options, dryRun) => {
          if (!dryRun) onPreGenReconcile();
        });
      }
      if (tavernEvents.GENERATION_STARTED) {
        eventOn(tavernEvents.GENERATION_STARTED, (_type, _options, dryRun) => {
          if (dryRun) return;
          onPreGenReconcile();
          beginFloorDefer();
        });
      }
      if (tavernEvents.GENERATION_STOPPED) {
        eventOn(tavernEvents.GENERATION_STOPPED, () => {
          releaseFloorDefer({ reason: 'generation-stopped', flush: true });
        });
      }
      eventOn(tavernEvents.CHARACTER_MESSAGE_RENDERED, () => scheduleStatusRefresh([0, 150]));
      eventOn(tavernEvents.MESSAGE_UPDATED, mesId => refreshFloorOrLatest(mesId, { reconcile: true }));
      if (tavernEvents.MESSAGE_SWIPED) {
        eventOn(tavernEvents.MESSAGE_SWIPED, mesId => refreshFloorOrLatest(mesId, { forceRender: true }));
      }
      if (tavernEvents.MESSAGE_EDITED) {
        eventOn(tavernEvents.MESSAGE_EDITED, mesId => refreshFloorOrLatest(mesId, { reconcile: true }));
      }
      if (tavernEvents.MESSAGE_DELETED) {
        eventOn(tavernEvents.MESSAGE_DELETED, () => {
          lastStatusState = null;
          statusStateByChat.delete(currentChatKey());
          clearCharacterModelsCache();
          scheduleStatusRefresh([0, 120], null, { replaceCache: true, forceRender: true });
        });
      }
      eventOn(tavernEvents.MESSAGE_SENT, () => {
        onPreGenReconcile();
        scheduleStatusRefresh([120]);
      });
      eventOn(tavernEvents.USER_MESSAGE_RENDERED, () => scheduleStatusRefresh([120]));
      eventOn(tavernEvents.GENERATION_ENDED, () => {
        markFloorDeferGenEnded();
        scheduleAutoSwitchWorldbook(false, 500);
      });
    }
    HOST.__XBW_CONSOLE__ = {
      revision: 'v0.23.0-20261216',
      openPlotConsole,
      openWorldbookConsole,
      openVisualsConsole,
      openPanel,
      getActiveContext,
      adjustPlayerCurrency,
      CURRENCY_CATALOG,
      parseWorldbookStarterLoadout,
      getCurrencyUnit,
      normalizeCurrencyId,
      formatCurrencyAmount,
      getCharacterWallet,
      getCharacterCurrency,
      getCharacterMoney,
      adjustCharacterCurrency,
      adjustCharacterMoney,
      transferCurrencyBetweenCharacters,
      transferMoneyBetweenCharacters,
      toggleInventoryItemEquipped,
      adjustPlayerInventoryItem,
      buildPlayerInventoryBuckets,
      buildNpcInventoryBuckets,
      buildRealEstateAssets,
      applySwipeFirewall,
      getFloorDeferState,
      beginFloorDefer,
      markFloorDeferGenEnded,
      markFloorDeferMvuUpdated,
      releaseFloorDefer,
      toggleFloatingStatusHud,
      renderFloatingStatusHud,
      syncPhoneUnreadBadges,
      parseActionOptionsFromText,
      appendToComposerInput,
      injectOptionToChatInput,
      openActionOptionsDrawer,
      setActionOptionsEnabled,
      getActionOptionsEnabled: () => actionOptionsEnabled,
      findQuickOptionsWorldbookEntry,
      syncActionOptionsStateFromWorldbook,
      setPermanentPro,
      loadWorldbookCtrlState,
      getWorldbookControllerState: () => loadWorldbookCtrlState(),
      tickWorldbookStickyQueue,
      selectWorldbookAutoDetailedPairs,
      computeWorldbookTokenReport,
      estimateEntryTokens,
      toggleWorldbookMonitor,
      renderWorldbookFloatMonitor,
      performPlotJump,
      advancePlotChapter,
      undoLastPlotJump,
      getPlotSafetyState,
      tickTransPromptTurn,
      syncTransPromptInjection,
      microEditWorldField,
      microEditPlayerCurrency,
      microEditCharacterMetric,
      deleteCharacterSexLogEntry,
      prewarmPartyPortraits,
      applyPortraitHeightToRoots,
      setPortraitHeight: height => {
        const numeric = Number(height);
        consolePortraitHeight = Number.isFinite(numeric) && numeric > 0 ? clampPortraitHeightValue(numeric) : 0;
        applyPortraitHeightToRoots();
        saveConsoleSettings();
        return consolePortraitHeight;
      },
      getCustomVisualConfig: () => cloneStatusState(customVisualConfig),
      syncCustomVisualConfigFromHost,
      autoSwitchWorldbook,
      ensureBoundWorldbook,
      getWorldbookApiError: () => worldbookApiError,
      ensureCardRegexAllowed,
      refreshCharacterProfiles,
      getCharacterProfile: (...keys) => characterProfileFor(...keys),
    arrivalSource,
    eraDisplayName,
    canOfferWorldbookCharacter: (id, state) => characterVisible({
      pairId: id, work: workIdFromCode(safeText(id).split('-')[0]), isGuest: /^GUEST-CHAR-/i.test(id),
    }, state || {}),
    syncArrivalHistory,
    applyStarterLoadoutToRecord,
      getAllCharacterProfiles: (free = false) => {
        if (!characterProfileCache.size) prewarmEmbeddedCharacterProfiles();
        const unique = new Map();
        for (const profile of characterProfileCache.values()) {
          if (profile?.id && !isSecondaryFormRoleId(profile.id) && !unique.has(profile.id)) {
            unique.set(profile.id, profile);
          }
        }
        if (free) for (const id of Object.keys(FC_CAST)) {
          const profile = futureConnectedProfile(id);
          if (profile) unique.set(id, profile);
        }
        return [...unique.values()];
      },
      isSecondaryFormRoleId,
      getCharacterVisual: (id, name, formId = '') => characterVisualFor(id, name, formId),
      getCharacterVisuals,
      setStatusImage,
      switchCharacterForm,
      getCharacterFormState,
      getGuestRegistry,
      getOpeningGuestSelections,
      setCharacterPresence,
      getActiveWorldbookEntries: async () => {
        try {
          const entries = await readWorldbookCached(false);
          return Array.isArray(entries) ? entries.filter(e => e?.enabled === true) : [];
        } catch {
          return readEmbeddedWorldbookEntries().filter(e => e?.enabled === true);
        }
      },
      isDesireLockedForCharacter: (id, record = null, profile = null, allowNonHuman = false) =>
        isDesireLockedForCharacter(id, record, profile, allowNonHuman, currentState()),
      resolveWorkId: value => resolveWorkId(value),
      workConfig: id => workConfig(id),
      currentChatKey: () => currentChatKey(),
      registerTavernHelperButtons,
      installQrConsoleButtons,
      getStatusStateForCurrentChat: () => lastKnownStatusState(),
      getCharacterModels: state => buildCharacterModels(state),
      validateInnerThought: value => validInnerThought(value),
      getMvuSnapshot: () => {
        const found = findMvuData();
        return found
          ? { data: cloneStatusState(found.data), option: cloneStatusState(found.option) }
          : null;
      },
      refreshStatusBars,
      commitMvuChanges,
      getMvuCommitStats: () => ({
        ...mvuCommitStats,
        bySource: Object.fromEntries(
          Object.entries(mvuCommitStats.bySource).map(([source, stats]) => [source, { ...stats }]),
        ),
      }),
      resetMvuCommitStats: () => {
        mvuCommitStats.attempts = 0;
        mvuCommitStats.writes = 0;
        mvuCommitStats.skipped = 0;
        mvuCommitStats.failures = 0;
        mvuCommitStats.bySource = {};
      },
      getWorldbookSwitchStats: () => ({ ...worldbookSwitchStats }),
      resetWorldbookSwitchStats: () => {
        worldbookSwitchStats.attempts = 0;
        worldbookSwitchStats.writes = 0;
        worldbookSwitchStats.skipped = 0;
        worldbookSwitchStats.failures = 0;
      },
      stampLastUpdate,
      enforceEventNodeSync,
      getMvuData: option => ensureMvuInstance()?.getMvuData?.(option),
      replaceMvuData: (data, option) => ensureMvuInstance()?.replaceMvuData?.(data, option),
    };
  }

  await boot();
})().catch(error => {
  console.error('[Xenoblade world] Console bootstrap failed', error);
  const host = window.parent && window.parent !== window ? window.parent : window;
  host.toastr?.error?.(`Xenoblade world 控制台启动失败：${error.message}`);
});
