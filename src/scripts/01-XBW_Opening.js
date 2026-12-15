(async () => {
  'use strict';

  const BUILD = '0.23.0';
  const MOUNT_ID = 'xbw-opening-mount';
  const MOUNT_SELECTOR = `#${MOUNT_ID}`;
  const OPENING_START = '[XBW_OPENING]';
  const OPENING_END = '[/XBW_OPENING]';
  const PROFILE_KEY = 'xenoblade-world:profiles:v1';
  const SETTINGS_KEY = 'xenoblade-world:settings:v1';
  const DRAFT_PREFIX = 'xenoblade-world:draft:v1:';
  const PREPARED_PREFIX = 'xenoblade-world:prepared:';
  const HOST = window.parent && window.parent !== window ? window.parent : window;
  const DOC = HOST.document;
  const ctx = HOST.SillyTavern?.getContext?.();

  // Self-hosted, compressed WebP UI assets (PictureManager lib_0d4883fb2a00, permanent shares).
  // Every slot has a local SVG/gradient fallback, so a missing or blocked image never breaks the hall.
  const XBW_UI_ASSETS = Object.freeze({
    hudBackdrop: 'https://pic.91qubaobao.com/i/LjNJzMRL9KCW.webp',
    banners: Object.freeze({
      xb1: 'https://pic.91qubaobao.com/i/8j9GFprn59mi.webp',
      xb2: 'https://pic.91qubaobao.com/i/W1YiTa4f0bUM.webp',
      xb3: 'https://pic.91qubaobao.com/i/V6f6L7Edx7i2.webp',
      xbx: 'https://pic.91qubaobao.com/i/yWyHottOdp2h.webp',
      torna: 'https://pic.91qubaobao.com/i/rIxElBxxo8mi.webp',
      fc: 'https://pic.91qubaobao.com/i/8zN8RDUJCAw2.webp',
      fr: 'https://pic.91qubaobao.com/i/Uir9v61efgiA.webp',
    }),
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

  const DEFAULT_GUEST_REGISTRY = Object.freeze({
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
          avatars: Object.freeze(['https://pic.91qubaobao.com/i/uRLJdLRsSlwK.webp']),
          portraitUrl: 'https://pic.91qubaobao.com/i/A5fk19L1RL8U.webp',
          halfPortrait: true,
          portraits: Object.freeze([
            'https://pic.91qubaobao.com/i/A5fk19L1RL8U.webp',
            'https://pic.91qubaobao.com/i/4RrkV9jxQJR2.webp',
          ]),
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
          avatars: Object.freeze(['https://pic.91qubaobao.com/i/VCIBQut43ytH.webp']),
          portraitUrl: 'https://pic.91qubaobao.com/i/gBmBxvdJT8yC.webp',
          halfPortrait: true,
          portraits: Object.freeze([
            'https://pic.91qubaobao.com/i/gBmBxvdJT8yC.webp',
            'https://pic.91qubaobao.com/i/i2xzxa0lwK0f.webp',
          ]),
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
          avatars: Object.freeze(['https://pic.91qubaobao.com/i/u2Gst43HStth.webp']),
          portraitUrl: 'https://pic.91qubaobao.com/i/KfmcqLpmQZk8.webp',
          halfPortrait: true,
          portraits: Object.freeze([
            'https://pic.91qubaobao.com/i/KfmcqLpmQZk8.webp',
            'https://pic.91qubaobao.com/i/4Pujssq1oNc5.webp',
          ]),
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
          avatars: Object.freeze(['https://pic.91qubaobao.com/i/Z7GeYObyMQLR.webp']),
          portraitUrl: 'https://pic.91qubaobao.com/i/6e740lvjuJ76.webp',
          halfPortraitAlt: true,
          halfPortrait: true,
          portraits: Object.freeze([
            'https://pic.91qubaobao.com/i/6e740lvjuJ76.webp',
            'https://pic.91qubaobao.com/i/YNhMpytueb8f.webp',
          ]),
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
          avatars: Object.freeze(['https://pic.91qubaobao.com/i/k0nUw6V2Zh45.webp']),
          portraitUrl: 'https://pic.91qubaobao.com/i/FxKprBjsFd2o.webp',
          halfPortrait: true,
          portraits: Object.freeze([
            'https://pic.91qubaobao.com/i/FxKprBjsFd2o.webp',
            'https://pic.91qubaobao.com/i/arYuI5reUrNs.webp',
          ]),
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
          avatars: Object.freeze(['https://pic.91qubaobao.com/i/f3AR4wM0omUx.webp']),
          portraitUrl: 'https://pic.91qubaobao.com/i/b21GDzVfW1AA.webp',
          halfPortrait: true,
          portraits: Object.freeze([
            'https://pic.91qubaobao.com/i/b21GDzVfW1AA.webp',
            'https://pic.91qubaobao.com/i/FCKgRfAhHewi.webp',
          ]),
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
          avatars: Object.freeze(['https://pic.91qubaobao.com/i/AINDjLv3pwjq.webp']),
          portraitUrl: 'https://pic.91qubaobao.com/i/22U4JT3jMlqV.webp',
          halfPortrait: true,
          portraits: Object.freeze([
            'https://pic.91qubaobao.com/i/22U4JT3jMlqV.webp',
            'https://pic.91qubaobao.com/i/WTyePUWWbF5J.webp',
          ]),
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
          intro: '172cm｜T2 巅峰。慵懒又护短的玄墨宗师，一句“算一卦，无妨”便稳住全队人心。',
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
      summary: '史上最年轻的虚狩、对空六课课长。黑发狐耳冷面剑豪，将日常小事皆视作严苛修行，独独在蜜瓜与身侧人面前显露一本正经的反差萌。',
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
          avatars: Object.freeze(['https://pic.91qubaobao.com/i/OZsKQ1KRXZve.webp']),
          portraitUrl: 'https://pic.91qubaobao.com/i/xE6Jfl7Eyhwf.webp',
          halfPortrait: true,
          portraits: Object.freeze([
            'https://pic.91qubaobao.com/i/xE6Jfl7Eyhwf.webp',
            'https://pic.91qubaobao.com/i/SyTZBtnMnRxz.webp',
          ]),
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
          intro: '170cm（含耳）｜T2 巅峰。把吃蜜瓜也当剑道修行的冷面狐耳虚狩剑豪。',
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
          avatars: Object.freeze(['https://pic.91qubaobao.com/i/lQUpp83q0Gvs.webp']),
          portraitUrl: 'https://pic.91qubaobao.com/i/GRJsAwfytNir.webp',
          halfPortrait: true,
          portraits: Object.freeze([
            'https://pic.91qubaobao.com/i/GRJsAwfytNir.webp',
            'https://pic.91qubaobao.com/i/h6bM5gofrw7A.webp',
            'https://pic.91qubaobao.com/i/HN0Nh9tnm1HY.webp',
          ]),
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
          intro: '152cm｜T2 中阶。爱赖床和买古怪小魔法的千年精灵大魔法使，安静可靠。',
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
          avatars: Object.freeze(['https://pic.91qubaobao.com/i/xFG1lsDeLJxs.webp']),
          portraitUrl: 'https://pic.91qubaobao.com/i/67UF06JUUWdo.webp',
          halfPortrait: true,
          portraits: Object.freeze([
            'https://pic.91qubaobao.com/i/67UF06JUUWdo.webp',
            'https://pic.91qubaobao.com/i/9eYDuhmiyX7r.webp',
          ]),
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
          intro: '162cm｜T4 巅峰。永远元气满格、乐于带头踩点护航的红兔耳侦察骑士。',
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
          avatars: Object.freeze(['https://pic.91qubaobao.com/i/bHo4WE5n0rtF.webp']),
          portraitUrl: 'https://pic.91qubaobao.com/i/yXCA7hjdz5LQ.webp',
          portraits: Object.freeze([
            'https://pic.91qubaobao.com/i/yXCA7hjdz5LQ.webp',
            'https://pic.91qubaobao.com/i/0hQl3BJS2yJ3.webp',
          ]),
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
          intro: '175cm｜T2 高阶。持七天七刀斩断厄运的孤高圣人，唯独对着电子终端笨拙又认真的反差女豪杰。',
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
      summary: '学园都市仅七位 Level 5 中位列第三的「超电磁炮」。常盘台制服配安全裤与花朵发卡，直率要强又喜欢呱太周边（14岁未成年·状态栏情欲锁 0）。',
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
          avatars: Object.freeze(['https://pic.91qubaobao.com/i/5TTw24mzW5IN.webp']),
          portraitUrl: 'https://pic.91qubaobao.com/i/iu1voHYaEkA1.webp',
          halfPortrait: true,
          portraits: Object.freeze([
            'https://pic.91qubaobao.com/i/iu1voHYaEkA1.webp',
            'https://pic.91qubaobao.com/i/snuJVMK0VWIU.webp',
          ]),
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
          intro: '161cm｜T3 巅峰（14岁未成年·情欲恒锁0）。硬币一弹即出超电磁炮的常盘台电击使王牌。',
        }),
      }),
    }),
  });

  function getGuestRegistryMap() {
    const hostReg = HOST.__XBW_GUEST_REGISTRY__;
    if (hostReg && typeof hostReg === 'object' && Object.keys(hostReg).length) {
      return hostReg;
    }
    try { HOST.__XBW_GUEST_REGISTRY__ = DEFAULT_GUEST_REGISTRY; } catch {}
    return DEFAULT_GUEST_REGISTRY;
  }

  const GUEST_MODES = Object.freeze(['starter', 'pool_only', 'disabled']);
  const GUEST_CHAT_META_KEY = 'xbw_opening_guest_v1';

  // 来到这片土地，与认识玩家，可能相隔数年。只采集玩家实际选填的事实。
  const ARRIVAL_FIELDS = Object.freeze([
    ['arrivalMode', '降临方式', ['意外卷入裂隙', '时空隧道', '主动跨越', '战斗中转移', '追查异常误入', '回应召唤', '自定义来历']],
    ['arrivalStage', '适应阶段', ['初临', '摸索', '熟悉', '融入']],
    ['originTime', '来源时点', '如离开伊拉前夕，尚不知后世'],
    ['arrivalTime', '抵达时间', '如刚到、三个月前、已定居两年'],
    ['arrivalDetail', '降临补充', '可写来意、失散经过或自定义来历。与玩家怎样相识请另填。'],
  ]);

  function arrivalValues(raw, labels = false) {
    const facts = {};
    for (const [key, label, options] of ARRIVAL_FIELDS) {
      const value = safeText(raw?.[key]).replace(/[\r\n|]+/g, ' ').trim().slice(0, key === 'arrivalDetail' ? 240 : 64);
      if (value && (!Array.isArray(options) || options.includes(value))) facts[labels ? label : key] = value;
    }
    return facts;
  }

  function companionSource(id, workId, free = false) {
    const origin = HOST.__XBW_CONSOLE__?.arrivalSource?.(id, { 作品ID: workId, 模式: free ? '自由模式' : '主线' });
    if (origin !== undefined) return origin;
    const code = safeText(id).split('-')[0].toLowerCase();
    return code === 'guest' ? '异域' : WORKS[code] && code !== workId ? code.toUpperCase() : '';
  }

  function arrivalDescription(raw) {
    return Object.entries(arrivalValues(raw, true)).map(([k,v]) => k + '＝' + v).join('，');
  }

  function arrivalEditor(raw, onChange) {
    const box = uiEl('div', 'xbw-guest-starter-grid');
    box.dataset.arrivalEditor = '1';
    const controls = {};
    for (const [key, label, options] of ARRIVAL_FIELDS) {
      const control = Array.isArray(options)
        ? createSelect(key, [['', '随剧情交代'], ...options.map(s => [s,s])])
        : key === 'arrivalDetail' ? textarea(key, '', 2) : input(key);
      control.dataset.arrivalField = key;
      if (typeof options === 'string') {
        setControlGuide(control, options);
        control.maxLength = key === 'arrivalDetail' ? 240 : 64;
      }
      control.addEventListener('change', () => onChange?.());
      controls[key] = control;
      box.append(makeField(label, control));
    }
    const write = value => {
      const facts = arrivalValues(value);
      for (const [k, ctrl] of Object.entries(controls)) ctrl.value = facts[k] || '';
    };
    write(raw);
    const read = () => arrivalValues(Object.fromEntries(Object.entries(controls).map(([k,c]) => [k,c.value])));
    return { box, read, write };
  }

  const DEFAULT_GUEST_MEETING = '两人在此地碰面，决定先同行一段路。';

  const GUEST_RIFT_HOOKS = Object.freeze({
    xb1: '近旁巨神界的以太气流突然泛起异样涡旋，一道跨界时空裂缝短暂敞开——来自异世界的旅者正自涟漪中稳住身形，目光落向你所在之地。',
    xb2: '高空云海边缘忽地涌起异界时空涟漪，微小的裂隙在近处一闪而逝，一位迷途至此的异域来客落足阿尔特斯并步入视野。',
    xb3: '艾欧尼翁黑白交织的微雾之间裂开一道静谧的时空缝隙，未刻有命火印记的异域来客随之降临在附近。',
    xbx: '终端雷达短暂掠过未知频段，白鲸之外的米拉空域打开了一道异界时空裂缝，异域来客随之落地并与你产生初遇交汇。',
    torna: '古王国伊拉天际掠过一丝不属于阿鲁斯的异界波动，转瞬即逝的时空裂缝在近旁合拢，一位异域来客随之现身。',
    fc: '巨神之肩漂浮的以太薄雾忽地向两侧排开，一道细微的异界时空裂缝悄然浮现，刚越过裂隙的异域来客恰好落在视野之内。',
    fr: '起源融合的频谱边缘荡开一圈清澈涟漪，一道异界时空裂缝在近前凝实又散去，来自远方世界的同行者就此步入此地。',
  });

  // 旧版预填的裂隙初遇只在没有新经历与之冲突时保留，不改用户手填的相识经过。
  function guestMeeting(value, trip) {
    const text = safeText(value).trim();
    const changed = (trip.arrivalMode && trip.arrivalMode !== '意外卷入裂隙')
      || (trip.arrivalStage && trip.arrivalStage !== '初临') || trip.arrivalTime || trip.arrivalDetail;
    return changed && Object.values(GUEST_RIFT_HOOKS).includes(text) ? DEFAULT_GUEST_MEETING : text;
  }

  const GUEST_REASON_PRESETS = Object.freeze([
    Object.freeze({
      id: 'rift',
      label: '降临时碰面',
      buildText: () => '抵达这里时恰好遇见你，还没来得及弄清四周的状况。',
    }),
    Object.freeze({
      id: 'rescue',
      label: '绝境出手相救',
      buildText: () => '你遇险时，对方赶来解围。脱险后两人商量了一下，决定先走一段同路。',
    }),
    Object.freeze({
      id: 'tavern',
      label: '旅店共餐结伴',
      buildText: () => '旅店里只剩一张空桌。两人拼桌吃了顿饭，聊起明天的去处，才发现正好顺路。',
    }),
    Object.freeze({
      id: 'old_friend',
      label: '早已相识的旧友',
      buildText: () => '你们从前就认识。分别已久，如今在这里重逢，彼此都还不知道对方是怎么来的。',
    }),
  ]);

  function clampGuestPercent(value, fallback = 0) {
    if (value === '' || value === null || value === undefined) return fallback;
    const num = Number(value);
    return Number.isFinite(num) ? Math.max(0, Math.min(100, Math.round(num))) : fallback;
  }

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
        ['第二章 适性', '古尔莫特-古拉领-托里戈斯-城镇中心-旅店街-莫拉格追捕区'],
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
        ['第四章 托里戈斯追查', '古尔莫特-古拉领-托里戈斯-城镇中心-追查路线'],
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
  const WORK_OPTIONS = Object.entries(WORKS).map(([id, config]) => [id, config.name]);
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
    return Math.max(-100, Math.min(100, Number(value) || 0));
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

  function normalizeTrust(value) {
    const num = Number(value);
    return Number.isFinite(num) ? Math.max(0, Math.min(100, Math.round(num))) : 0;
  }

  function trustStageFor(value) {
    const score = normalizeTrust(value);
    return TRUST_STAGES.find(stage => score >= stage.min && score <= stage.max) || TRUST_STAGES[0];
  }

  function normalizePlayerAttitude(value, fallback = '') {
    const text = safeText(value).trim().replace(/\s+/g, ' ').replace(
      /^(称呼：)([^；]+)(；)/,
      (_, label, appellation, tail) => `${label}${appellation.replace(REDUNDANT_ATTITUDE_NOTE_RE, '')}${tail}`,
    );
    return ATTITUDE_FORMAT_RE.test(text) && !VAGUE_ATTITUDE_RE.test(text) && !INDETERMINATE_ATTITUDE_RE.test(text)
      ? text
      : safeText(fallback).trim();
  }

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

  function workConfig(workId) {
    return WORKS[workId] ?? WORKS[DEFAULT_WORK_ID];
  }

  function workChapters(workId) {
    return workConfig(workId).chapters;
  }

  function chapterLabel(workId, chapter) {
    const chapters = workChapters(workId);
    const index = Math.max(0, Math.min(chapters.length - 1, (Number(chapter) || 1) - 1));
    return chapters[index]?.[0] || chapters[0]?.[0] || '第一章';
  }

  function chapterDefaultLocation(workId, chapter) {
    const chapters = workChapters(workId);
    const index = Math.max(0, Math.min(chapters.length - 1, (Number(chapter) || 1) - 1));
    return chapters[index]?.[1] || chapters[0]?.[1] || '初始地点';
  }

  function splitLocationPath(value) {
    return safeText(value)
      .trim()
      .replace(/^地点\s*[:：]\s*/, '')
      .replace(/[>＞→/／|｜;；、,，]+/g, '-')
      .replace(/[－—–]+/g, '-')
      .split(/\s*-\s*/)
      .map(part => part.trim())
      .filter(Boolean)
      .filter((part, index, list) => part !== list[index - 1]);
  }

  function normalizeLocationPath(value, reference = '', fallback = '初始地点') {
    const referenceLayers = splitLocationPath(reference);
    let layers = splitLocationPath(value);
    if (!layers.length || layers.every(layer => /^(?:当前地点|当前场景|附近|室内|室外|未知地点|未记录地点|初始地点)$/.test(layer))) {
      layers = referenceLayers;
    }
    if (layers.length < 4 && referenceLayers.length) {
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
        : referenceLayers.slice(0, Math.max(0, Math.min(referenceLayers.length, 4 - layers.length)));
      const suffixLength = matchedIndex >= 0
        ? Math.max(0, 4 - prefix.length - layers.length)
        : 0;
      const suffix = matchedIndex >= 0
        ? referenceLayers.slice(matchedIndex + 1, matchedIndex + 1 + suffixLength)
        : [];
      layers = [...prefix, ...layers, ...suffix]
        .filter((layer, index, list) => layer && layer !== list[index - 1]);
    }
    if (layers.length > 8) layers = [...layers.slice(0, 4), ...layers.slice(-4)];
    return layers.join('-') || fallback;
  }

  const OPENING_CSS = `
#xbw-opening-root{--xbw-bg:#0d0f18;--xbw-panel:#131624;--xbw-panel2:#1a1e30;--xbw-line:rgba(139,130,170,.24);--xbw-line-strong:rgba(192,132,252,.42);--xbw-text:#f1effa;--xbw-sub:#9ca3bc;--xbw-accent:#3ee0b5;--xbw-accent-2:#22d3ee;--xbw-accent-glow:rgba(45,212,191,.4);--xbw-violet:#c084fc;--xbw-warn:#fb7185;color:var(--xbw-text);font:14px/1.55 "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;letter-spacing:0;text-align:left}
#xbw-opening-root *{box-sizing:border-box;text-shadow:none!important}
#xbw-opening-root [hidden]{display:none!important}
#xbw-opening-root[data-xbw-work="xb1"],#xbw-opening-root .xbw-work-card[data-work="xb1"]{--xbw-accent:#f5b544;--xbw-accent-2:#ef4444;--xbw-accent-glow:rgba(239,92,68,.42)}
#xbw-opening-root[data-xbw-work="xb2"],#xbw-opening-root .xbw-work-card[data-work="xb2"]{--xbw-accent:#3ee0b5;--xbw-accent-2:#22d3ee;--xbw-accent-glow:rgba(45,212,191,.4)}
#xbw-opening-root[data-xbw-work="xb3"],#xbw-opening-root .xbw-work-card[data-work="xb3"]{--xbw-accent:#fbbf24;--xbw-accent-2:#22d3ee;--xbw-accent-glow:rgba(251,191,36,.36)}
#xbw-opening-root[data-xbw-work="xbx"],#xbw-opening-root .xbw-work-card[data-work="xbx"]{--xbw-accent:#7cb8ff;--xbw-accent-2:#a78bfa;--xbw-accent-glow:rgba(96,165,250,.42)}
#xbw-opening-root[data-xbw-work="torna"],#xbw-opening-root .xbw-work-card[data-work="torna"]{--xbw-accent:#f2b75b;--xbw-accent-2:#fb923c;--xbw-accent-glow:rgba(245,158,11,.4)}
#xbw-opening-root[data-xbw-work="fc"],#xbw-opening-root .xbw-work-card[data-work="fc"]{--xbw-accent:#c99bff;--xbw-accent-2:#34d399;--xbw-accent-glow:rgba(192,132,252,.42)}
#xbw-opening-root[data-xbw-work="fr"],#xbw-opening-root .xbw-work-card[data-work="fr"]{--xbw-accent:#a5b4fc;--xbw-accent-2:#f472b6;--xbw-accent-glow:rgba(129,140,248,.44)}
#xbw-opening-root .xbw-shell{position:relative;isolation:isolate;max-width:1080px;margin:14px auto;border:1px solid rgba(255,255,255,.08);border-radius:18px;background-color:#0b0d16;background-image:linear-gradient(165deg,rgba(12,14,23,.9) 0%,rgba(17,16,30,.82) 52%,rgba(10,12,21,.94) 100%),url("${XBW_UI_ASSETS.hudBackdrop}");background-size:cover;background-position:center;box-shadow:0 32px 72px rgba(0,0,0,.62),0 0 0 1px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.07);overflow:hidden;overflow:clip}
#xbw-opening-root .xbw-shell::before{content:'';position:absolute;top:0;left:6%;right:6%;height:1px;z-index:4;pointer-events:none;background:linear-gradient(90deg,transparent,var(--xbw-accent) 30%,var(--xbw-accent-2) 70%,transparent);opacity:.8}
#xbw-opening-root .xbw-shell::after{content:'';position:absolute;left:0;right:0;top:0;height:62%;z-index:-1;pointer-events:none;background:radial-gradient(ellipse 115% 95% at 50% 0%,var(--xbw-accent-glow),transparent 68%);opacity:.5}
#xbw-opening-root .xbw-header{position:relative;overflow:hidden;display:flex;gap:18px;justify-content:space-between;align-items:center;padding:28px 26px 24px;border-bottom:1px solid rgba(255,255,255,.07);background:linear-gradient(135deg,rgba(13,14,25,.55),rgba(9,11,19,.4))}
#xbw-opening-root .xbw-hero-art{position:absolute;inset:0;z-index:0;overflow:hidden;pointer-events:none}
#xbw-opening-root .xbw-hero-art img{display:block;width:100%;height:100%;object-fit:cover;object-position:center 38%;opacity:.46;transform:scale(1.06)}
#xbw-opening-root .xbw-hero-art::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,rgba(8,9,16,.97) 0%,rgba(8,9,16,.82) 40%,rgba(8,9,16,.38) 100%),linear-gradient(0deg,rgba(8,9,16,.88) 0%,transparent 60%)}
#xbw-opening-root .xbw-hero-emblem{position:relative;z-index:1;flex:0 0 auto;width:84px;height:84px;color:var(--xbw-accent);filter:drop-shadow(0 10px 18px rgba(0,0,0,.62)) drop-shadow(0 0 18px var(--xbw-accent-glow))}
#xbw-opening-root .xbw-hero-emblem img,#xbw-opening-root .xbw-hero-emblem svg{display:block;width:100%;height:100%;object-fit:contain}
#xbw-opening-root .xbw-header>.xbw-close{position:relative;z-index:1;align-self:flex-start}
#xbw-opening-root .xbw-header-main{position:relative;z-index:1;min-width:0;flex:1}
#xbw-opening-root h2,#xbw-opening-root h3,#xbw-opening-root p{margin:0}
#xbw-opening-root h2{font-size:26px;font-weight:800;line-height:1.22;margin:9px 0 7px;color:#fbfaff;letter-spacing:.4px}
#xbw-opening-root h3{font-size:14.5px;font-weight:750;color:#efeaff;letter-spacing:.2px}
#xbw-opening-root .xbw-eyebrow{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:999px;border:1px solid var(--xbw-accent);background:rgba(8,10,18,.6);box-shadow:0 0 14px var(--xbw-accent-glow);font-size:10.5px;letter-spacing:1.5px;color:var(--xbw-accent);font-weight:800}
#xbw-opening-root .xbw-header p,#xbw-opening-root .xbw-note,#xbw-opening-root .xbw-field small{color:var(--xbw-sub);font-size:12px;line-height:1.55}
#xbw-opening-root .xbw-summary-ribbon{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
#xbw-opening-root .xbw-summary-chip{display:inline-flex;align-items:center;gap:6px;padding:4px 11px;border-radius:999px;border:1px solid rgba(255,255,255,.1);background:rgba(8,10,18,.72);box-shadow:inset 0 1px 0 rgba(255,255,255,.05);font-size:12px;color:#d6d2ea}
#xbw-opening-root .xbw-summary-chip span{color:#8f96b2;font-size:11px}
#xbw-opening-root .xbw-summary-chip strong{color:#f6f3ff;font-weight:700}
#xbw-opening-root .xbw-summary-chip:first-child{border-color:var(--xbw-accent);box-shadow:0 0 12px var(--xbw-accent-glow)}
#xbw-opening-root .xbw-summary-chip:first-child strong{color:var(--xbw-accent)}
#xbw-opening-root .xbw-summary-chip.is-emerald{border-color:rgba(61,220,151,.34);background:rgba(15,41,34,.58)}
#xbw-opening-root .xbw-summary-chip.is-emerald strong{color:#86efac}
#xbw-opening-root .xbw-dependency{display:flex;flex-direction:column;gap:8px;padding:12px 24px;border-bottom:1px solid rgba(251,113,133,.24);background:linear-gradient(180deg,rgba(44,14,26,.46),rgba(10,11,19,.86))}
#xbw-opening-root .xbw-dependency[data-level="warn"]{border-bottom-color:rgba(245,158,11,.24);background:linear-gradient(180deg,rgba(44,28,10,.46),rgba(10,11,19,.86))}
#xbw-opening-root .xbw-dep-summary{font-size:12px;font-weight:600;color:#fecdd3;line-height:1.45}
#xbw-opening-root .xbw-dependency[data-level="warn"] .xbw-dep-summary{color:#fde68a}
#xbw-opening-root .xbw-dep-summary-ok{color:var(--xbw-sub);font-weight:400}
#xbw-opening-root .xbw-dep-list{display:flex;flex-wrap:wrap;gap:8px}
#xbw-opening-root .xbw-check{padding:7px 12px;border-radius:10px;font-size:12px;font-weight:600;line-height:1.45;border:1px solid var(--xbw-line);max-width:100%;word-break:break-word;overflow-wrap:anywhere}
#xbw-opening-root .xbw-check small{display:block;margin-top:3px;color:inherit;opacity:.9;font-size:11px;font-weight:400;line-height:1.45}
#xbw-opening-root .xbw-warn{color:#fde68a;border-color:rgba(245,158,11,.48);background:rgba(120,53,15,.36);box-shadow:inset 0 1px 0 rgba(255,255,255,.06)}
#xbw-opening-root .xbw-error{color:#fecdd3;border-color:rgba(251,113,133,.5);background:rgba(136,19,55,.38);box-shadow:inset 0 1px 0 rgba(255,255,255,.06)}
#xbw-opening-root .xbw-body{display:grid;gap:16px;padding:20px}
#xbw-opening-root .xbw-section{position:relative;border:1px solid rgba(255,255,255,.07);border-radius:14px;background:linear-gradient(180deg,rgba(23,24,39,.86) 0%,rgba(13,15,26,.92) 100%);padding:16px 18px;min-width:0;box-shadow:inset 0 1px 0 rgba(255,255,255,.06),inset 0 -1px 0 rgba(0,0,0,.45),0 14px 30px rgba(0,0,0,.34);transition:border-color .2s ease,box-shadow .2s ease}
#xbw-opening-root .xbw-section:hover{border-color:rgba(255,255,255,.13)}
#xbw-opening-root .xbw-section.xbw-section-profile{padding:13px 16px;background:rgba(10,12,20,.78);border-style:dashed;border-color:rgba(255,255,255,.1);box-shadow:inset 0 2px 10px rgba(0,0,0,.4)}
#xbw-opening-root .xbw-section.xbw-section-hero{border-color:var(--xbw-accent-glow);background:radial-gradient(ellipse at 50% 0%,var(--xbw-accent-glow),transparent 58%),linear-gradient(180deg,rgba(21,22,38,.9) 0%,rgba(11,13,23,.95) 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 18px 40px rgba(0,0,0,.42),0 0 0 1px rgba(0,0,0,.4)}
#xbw-opening-root .xbw-section>h3{position:relative;display:flex;align-items:center;gap:9px;margin-bottom:13px;padding-bottom:10px;border-bottom:1px solid rgba(255,255,255,.06)}
#xbw-opening-root .xbw-section>h3::after{content:'';position:absolute;left:0;bottom:-1px;width:64px;height:1px;background:linear-gradient(90deg,var(--xbw-accent),transparent)}
#xbw-opening-root .xbw-step-badge{display:inline-flex;align-items:center;justify-content:center;min-width:26px;height:22px;padding:0 7px;border-radius:999px;border:1px solid var(--xbw-accent);background:linear-gradient(135deg,var(--xbw-accent-glow),rgba(8,10,18,.7));box-shadow:0 0 10px var(--xbw-accent-glow),inset 0 1px 0 rgba(255,255,255,.12);color:#fff;font-size:11px;font-weight:800;letter-spacing:.4px}
#xbw-opening-root .xbw-step-badge.is-util{border-color:rgba(255,255,255,.14);background:rgba(24,27,42,.8);box-shadow:none;color:#c2c7dc}
#xbw-opening-root .xbw-field{display:grid;gap:6px;min-width:0;align-content:start}
#xbw-opening-root .xbw-field-wide{grid-column:1/-1}
#xbw-opening-root .xbw-label{font-weight:700;color:#dfd9f4;font-size:12.5px}
#xbw-opening-root input,#xbw-opening-root select,#xbw-opening-root textarea{appearance:none;-webkit-appearance:none;width:100%;min-width:0;margin:0;border:1px solid rgba(255,255,255,.09)!important;border-radius:9px!important;background:#080a12!important;color:#f1effa!important;padding:9px 12px!important;font:13.5px/1.45 "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif!important;outline:none;box-shadow:inset 0 2px 6px rgba(0,0,0,.6),inset 0 -1px 0 rgba(255,255,255,.04);transition:border-color .16s ease,box-shadow .16s ease,background-color .16s ease}
#xbw-opening-root input,#xbw-opening-root select{min-height:40px}
#xbw-opening-root select{background-image:linear-gradient(45deg,transparent 50%,#b8a9dd 50%),linear-gradient(135deg,#b8a9dd 50%,transparent 50%)!important;background-position:calc(100% - 17px) 50%,calc(100% - 12px) 50%!important;background-size:5px 5px,5px 5px!important;background-repeat:no-repeat!important;padding-right:34px!important;cursor:pointer}
#xbw-opening-root select option,#xbw-opening-root select optgroup{background:#121420;color:#eef0f8}
#xbw-opening-root input:focus,#xbw-opening-root select:focus,#xbw-opening-root textarea:focus{border-color:var(--xbw-accent)!important;box-shadow:inset 0 2px 6px rgba(0,0,0,.55),0 0 0 3px var(--xbw-accent-glow)!important;background:#0b0d17!important}
#xbw-opening-root ::placeholder{color:#6d7591!important;opacity:1}
#xbw-opening-root textarea{min-height:76px;line-height:1.58;resize:vertical}
#xbw-opening-root .xbw-section:not(:has(.xbw-dynamic-list)){display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:12px 14px}
#xbw-opening-root .xbw-section:not(:has(.xbw-dynamic-list))>h3,#xbw-opening-root .xbw-section:not(:has(.xbw-dynamic-list))>.xbw-actions,#xbw-opening-root .xbw-section:not(:has(.xbw-dynamic-list))>.xbw-note{grid-column:1/-1}
#xbw-opening-root .xbw-callout{padding:10px 13px;border-radius:10px;border:1px solid rgba(255,255,255,.08);border-left:2px solid var(--xbw-accent);background:linear-gradient(135deg,rgba(255,255,255,.035),rgba(6,8,14,.45));box-shadow:inset 0 1px 0 rgba(255,255,255,.04);color:#d8d2ef!important;font-size:12.5px!important;line-height:1.6}
#xbw-opening-root .xbw-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#xbw-opening-root .xbw-profile-actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(74px,1fr));gap:8px}
#xbw-opening-root .xbw-profile-actions select{grid-column:1/-1}
#xbw-opening-root .xbw-profile-actions .xbw-button{padding-inline:8px;font-size:12px;min-height:34px}
#xbw-opening-root .xbw-played-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#xbw-opening-root .xbw-played-row select{flex:1 1 260px}
#xbw-opening-root .xbw-button{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;margin:0;border:1px solid rgba(255,255,255,.1);border-radius:9px;background:linear-gradient(180deg,#22253a 0%,#161929 100%);color:#ebe6fa;padding:8px 14px;font:700 12.5px/1.2 "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;cursor:pointer;min-height:38px;white-space:nowrap;box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 4px 10px rgba(0,0,0,.35);transition:border-color .16s ease,background .16s ease,color .16s ease,transform .12s ease,box-shadow .16s ease}
#xbw-opening-root .xbw-button:hover{border-color:var(--xbw-accent);background:linear-gradient(180deg,#2a2d45 0%,#1b1e31 100%);color:#ffffff;box-shadow:inset 0 1px 0 rgba(255,255,255,.1),0 6px 14px rgba(0,0,0,.4),0 0 12px var(--xbw-accent-glow)}
#xbw-opening-root .xbw-button:active{transform:translateY(1px)}
#xbw-opening-root .xbw-button:focus-visible{outline:2px solid var(--xbw-accent);outline-offset:2px}
#xbw-opening-root .xbw-button:disabled{opacity:.46;cursor:not-allowed}
#xbw-opening-root .xbw-primary{position:relative;overflow:hidden;border-color:var(--xbw-accent);background:linear-gradient(135deg,#116650 0%,#0f766e 100%);background:linear-gradient(135deg,color-mix(in srgb,var(--xbw-accent) 52%,#0c1020) 0%,color-mix(in srgb,var(--xbw-accent-2) 42%,#0c1020) 100%);color:#ffffff;box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 8px 22px rgba(0,0,0,.42),0 0 22px var(--xbw-accent-glow)}
#xbw-opening-root .xbw-primary::after{content:'';position:absolute;top:0;bottom:0;left:-70%;width:45%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.3),transparent);transform:skewX(-18deg);transition:left .65s ease;pointer-events:none}
#xbw-opening-root .xbw-primary:hover{border-color:var(--xbw-accent);background:linear-gradient(135deg,#168266 0%,#149186 100%);background:linear-gradient(135deg,color-mix(in srgb,var(--xbw-accent) 64%,#0c1020) 0%,color-mix(in srgb,var(--xbw-accent-2) 54%,#0c1020) 100%);color:#ffffff;box-shadow:inset 0 1px 0 rgba(255,255,255,.26),0 10px 26px rgba(0,0,0,.46),0 0 30px var(--xbw-accent-glow)}
#xbw-opening-root .xbw-primary:hover::after{left:130%}
#xbw-opening-root .xbw-primary:disabled::after{display:none}
#xbw-opening-root .xbw-secondary{border-color:rgba(255,255,255,.1);background:linear-gradient(180deg,#1b1e30 0%,#121424 100%);color:#d8d3ec}
#xbw-opening-root .xbw-secondary:hover{border-color:var(--xbw-accent);background:linear-gradient(180deg,#24273d 0%,#171a2c 100%);color:#ffffff}
#xbw-opening-root .xbw-close{min-height:34px;padding:6px 13px;border-color:rgba(255,255,255,.12);background:rgba(10,12,20,.72);color:#c7c1de;backdrop-filter:blur(6px)}
#xbw-opening-root .xbw-remove{border-color:rgba(251,113,133,.42);background:rgba(136,19,55,.46);color:#ffe4e6;min-height:30px;padding:4px 10px;font-size:12px}
#xbw-opening-root .xbw-remove:hover{border-color:#fb7185;background:rgba(159,18,57,.74);color:#ffffff}
#xbw-opening-root .xbw-footer{position:sticky;bottom:0;z-index:5;display:flex;gap:14px;justify-content:space-between;align-items:center;padding:15px 22px;border-top:1px solid rgba(255,255,255,.08);background:rgba(8,9,16,.95);box-shadow:0 -14px 30px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.05)}
#xbw-opening-root .xbw-footer::before{content:'';position:absolute;top:-1px;left:10%;right:10%;height:1px;background:linear-gradient(90deg,transparent,var(--xbw-accent),transparent);opacity:.7;pointer-events:none}
@supports ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){#xbw-opening-root .xbw-footer{background:rgba(8,9,16,.82);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}}
#xbw-opening-root .xbw-footer-actions{display:flex;gap:9px;flex-wrap:wrap}
#xbw-opening-root .xbw-dynamic-list{display:grid;gap:10px;grid-column:1/-1}
#xbw-opening-root .xbw-dynamic-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:10px;padding:12px;border:1px solid rgba(255,255,255,.07);border-radius:11px;background:rgba(6,7,13,.62);box-shadow:inset 0 2px 10px rgba(0,0,0,.5),inset 0 -1px 0 rgba(255,255,255,.03)}
#xbw-opening-root .xbw-dynamic-head{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;padding-bottom:6px;border-bottom:1px solid rgba(255,255,255,.06)}
#xbw-opening-root .xbw-dynamic-head strong{font-size:12.5px;color:#e4dcf8}
#xbw-opening-root .xbw-dynamic-section{display:grid;gap:10px}
#xbw-opening-root .xbw-disabled{opacity:.48}
#xbw-opening-root .xbw-preview-box{width:100%;min-height:220px;margin-top:12px;border:1px solid rgba(139,130,170,.32);border-radius:12px;background:#0a0c14;color:#e7e2f5;padding:14px;font:12px/1.6 ui-monospace,Consolas,monospace;resize:vertical}
#xbw-opening-root .xbw-work-gallery{grid-column:1/-1;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,200px),1fr));gap:16px;margin:0;padding:8px 4px 14px;perspective:1100px;perspective-origin:50% 25%}
#xbw-opening-root .xbw-work-card{--rx:0deg;--ry:0deg;--mx:50%;--my:50%;--lift:-8px;position:relative;display:block;width:100%;min-width:0;aspect-ratio:16/10;margin:0;padding:0;border:0;border-radius:14px;background:transparent;color:#f8f6ff;font:inherit;text-align:left;cursor:pointer;appearance:none;-webkit-appearance:none;-webkit-tap-highlight-color:transparent;transform-style:preserve-3d;transform:rotateX(var(--rx)) rotateY(var(--ry)) translateZ(var(--lift));transition:transform .45s cubic-bezier(.2,.8,.2,1),filter .35s ease;filter:saturate(.7) brightness(.76)}
#xbw-opening-root .xbw-work-card.is-tilting{transition:transform .1s linear,filter .35s ease}
#xbw-opening-root .xbw-work-card:hover,#xbw-opening-root .xbw-work-card:focus-visible{--lift:8px;filter:saturate(.95) brightness(.96)}
#xbw-opening-root .xbw-work-card[aria-checked="true"]{--lift:24px;filter:none}
#xbw-opening-root .xbw-work-card:focus-visible{outline:none}
#xbw-opening-root .xbw-wc-frame{position:absolute;inset:0;display:block;border-radius:inherit;overflow:hidden;border:1px solid rgba(255,255,255,.1);background:linear-gradient(145deg,var(--xbw-accent-glow),#0a0c15 72%);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 14px 30px rgba(0,0,0,.52);transition:border-color .35s ease,box-shadow .35s ease}
#xbw-opening-root .xbw-wc-frame img{display:block;width:100%;height:100%;object-fit:cover;transform:scale(1.04);transition:transform .7s cubic-bezier(.2,.8,.2,1)}
#xbw-opening-root .xbw-work-card:hover .xbw-wc-frame img{transform:scale(1.1)}
#xbw-opening-root .xbw-wc-frame::after{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at 50% 38%,transparent 34%,rgba(4,5,10,.6) 100%),linear-gradient(0deg,rgba(5,6,12,.94) 0%,rgba(5,6,12,.38) 46%,transparent 72%)}
#xbw-opening-root .xbw-work-card[aria-checked="true"] .xbw-wc-frame{border-color:var(--xbw-accent);box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 0 0 1px var(--xbw-accent),0 24px 46px rgba(0,0,0,.64),0 0 38px var(--xbw-accent-glow)}
#xbw-opening-root .xbw-work-card:focus-visible .xbw-wc-frame{box-shadow:0 0 0 2px #fff,0 0 0 4px var(--xbw-accent),0 18px 40px rgba(0,0,0,.6)}
#xbw-opening-root .xbw-wc-emblem{position:absolute;top:9px;left:10px;width:48px;height:48px;color:var(--xbw-accent);transform:translateZ(18px);filter:drop-shadow(0 6px 10px rgba(0,0,0,.7));pointer-events:none}
#xbw-opening-root .xbw-wc-emblem img,#xbw-opening-root .xbw-wc-emblem svg{display:block;width:100%;height:100%;object-fit:contain}
#xbw-opening-root .xbw-wc-badge{position:absolute;top:11px;right:11px;padding:2px 9px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:rgba(5,7,13,.74);color:#ece8f8;font-size:11px;font-weight:700;letter-spacing:.3px;line-height:1.5;transform:translateZ(18px);pointer-events:none}
#xbw-opening-root .xbw-work-card[aria-checked="true"] .xbw-wc-badge{border-color:var(--xbw-accent);color:#fff;box-shadow:0 0 12px var(--xbw-accent-glow)}
#xbw-opening-root .xbw-work-card[aria-checked="true"] .xbw-wc-badge::before{content:'✓ ';color:var(--xbw-accent)}
#xbw-opening-root .xbw-wc-text{position:absolute;left:12px;right:12px;bottom:10px;display:grid;gap:1px;min-width:0;transform:translateZ(32px);pointer-events:none}
#xbw-opening-root .xbw-wc-name{font-size:15px;font-weight:800;line-height:1.25;color:#fff;overflow-wrap:anywhere}
#xbw-opening-root .xbw-wc-region{font-size:11px;color:rgba(232,228,246,.74);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#xbw-opening-root .xbw-work-card[aria-checked="true"] .xbw-wc-region{color:var(--xbw-accent)}
#xbw-opening-root .xbw-wc-sheen{position:absolute;inset:3px;display:block;border-radius:inherit;background:radial-gradient(circle at var(--mx) var(--my),rgba(255,255,255,.26),rgba(255,255,255,.06) 28%,transparent 56%);mix-blend-mode:screen;opacity:0;transform:translateZ(32px);transition:opacity .3s ease;pointer-events:none}
#xbw-opening-root .xbw-work-card:hover .xbw-wc-sheen{opacity:1}
@media (max-width:680px),(hover:none),(prefers-reduced-motion:reduce){#xbw-opening-root .xbw-work-gallery{perspective:none}#xbw-opening-root .xbw-work-card{transform:none;transform-style:flat}#xbw-opening-root .xbw-wc-emblem,#xbw-opening-root .xbw-wc-badge,#xbw-opening-root .xbw-wc-text{transform:none}#xbw-opening-root .xbw-wc-sheen{display:none}#xbw-opening-root .xbw-work-card:hover .xbw-wc-frame img{transform:scale(1.04)}}
@media (prefers-reduced-motion:reduce){#xbw-opening-root *,#xbw-opening-root *::before,#xbw-opening-root *::after{transition:none!important;animation:none!important}}
@media(max-width:680px){#xbw-opening-root .xbw-work-gallery{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;padding:4px 0 8px}#xbw-opening-root .xbw-work-card{aspect-ratio:16/11}#xbw-opening-root .xbw-work-card:last-child:nth-child(odd){grid-column:1/-1;aspect-ratio:16/6}#xbw-opening-root .xbw-wc-emblem{top:7px;left:8px;width:34px;height:34px}#xbw-opening-root .xbw-wc-badge{top:8px;right:8px;padding:1px 6px;font-size:10px}#xbw-opening-root .xbw-wc-text{left:9px;right:9px;bottom:7px}#xbw-opening-root .xbw-wc-name{font-size:13px}#xbw-opening-root .xbw-wc-region{display:none}#xbw-opening-root .xbw-hero-emblem{width:54px;height:54px}#xbw-opening-root .xbw-header{gap:12px}}
@media(max-width:680px){#xbw-opening-root .xbw-header,#xbw-opening-root .xbw-footer{flex-direction:column;align-items:stretch;padding:16px}#xbw-opening-root .xbw-footer{position:static}#xbw-opening-root .xbw-dependency{padding:10px 14px}#xbw-opening-root .xbw-check{width:100%}#xbw-opening-root .xbw-body{padding:12px;gap:11px}#xbw-opening-root .xbw-section{padding:13px}#xbw-opening-root h2{font-size:19px}#xbw-opening-root .xbw-footer-actions .xbw-button{flex:1 1 auto}}
#xbw-opening-root .xbw-guest-grid{grid-column:1/-1;display:grid;gap:12px;min-width:0;max-width:100%;overflow-x:clip}
#xbw-opening-root .xbw-guest-card{--xbw-guest-accent:#8FC7E8;display:grid;gap:12px;padding:14px;border:1px solid rgba(143,199,232,.32);border-color:color-mix(in srgb,var(--xbw-guest-accent) 44%,rgba(255,255,255,.12));border-radius:13px;background:linear-gradient(145deg,rgba(19,24,38,.92) 0%,rgba(11,13,22,.96) 100%);min-width:0;max-width:100%;overflow-wrap:anywhere;transition:border-color .22s ease,box-shadow .22s ease}
#xbw-opening-root .xbw-guest-head{display:grid;grid-template-columns:auto minmax(0,1fr);gap:12px;align-items:start;min-width:0}
#xbw-opening-root .xbw-guest-visuals{display:flex;gap:8px;align-items:center;flex:0 0 auto}
#xbw-opening-root .xbw-guest-avatar,#xbw-opening-root .xbw-guest-portrait{border-radius:10px;border:1px solid rgba(255,255,255,.16);background:#090b13;overflow:hidden;flex:0 0 auto}
#xbw-opening-root .xbw-guest-avatar{width:64px;height:64px}
#xbw-opening-root .xbw-guest-portrait{width:48px;height:64px}
#xbw-opening-root .xbw-guest-portrait img[data-xbw-half="true"]{object-position:50% 8%}
#xbw-opening-root .xbw-guest-avatar img,#xbw-opening-root .xbw-guest-portrait img{display:block;width:100%;height:100%;object-fit:cover;object-position:center top}
#xbw-opening-root .xbw-guest-info{display:grid;gap:4px;min-width:0}
#xbw-opening-root .xbw-guest-title-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0}
#xbw-opening-root .xbw-guest-title-row strong{font-size:15.5px;color:#faf8ff}
#xbw-opening-root .xbw-guest-pill-tag{padding:2px 8px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);font-size:11px;font-weight:700;color:#dbe4ff;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
#xbw-opening-root .xbw-guest-card .xbw-guest-pill-tag{white-space:normal;overflow-wrap:anywhere;line-height:1.4;border-radius:11px}
#xbw-opening-root .xbw-guest-pill-tag.is-accent{border-color:var(--xbw-guest-accent);color:var(--xbw-guest-accent);background:rgba(15,23,42,.72)}
#xbw-opening-root .xbw-guest-pill-tag.is-safety{border-color:rgba(56,189,248,.52);color:#bae6fd;background:rgba(14,116,144,.28)}
#xbw-opening-root .xbw-guest-meta{font-size:12px;color:#a5adc7;line-height:1.45;overflow-wrap:anywhere}
#xbw-opening-root .xbw-guest-mode-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;min-width:0}
#xbw-opening-root .xbw-guest-mode-btn{appearance:none;display:grid;gap:3px;align-content:start;text-align:left;min-width:0;min-height:44px;padding:9px 11px;border:1px solid rgba(255,255,255,.1);border-radius:10px;background:rgba(9,11,19,.76);color:#d7dcef;font:inherit;cursor:pointer;transition:border-color .16s ease,background .16s ease,box-shadow .16s ease}
#xbw-opening-root .xbw-guest-mode-btn strong{font-size:12.5px;font-weight:800;color:#f5f3ff}
#xbw-opening-root .xbw-guest-mode-btn small{font-size:11px;color:#939cb8;line-height:1.4}
#xbw-opening-root .xbw-guest-mode-btn.is-active{border-color:var(--xbw-guest-accent);background:linear-gradient(145deg,rgba(25,36,56,.92),rgba(13,17,28,.96));box-shadow:0 0 0 1px var(--xbw-guest-accent)}
#xbw-opening-root .xbw-guest-starter-row{display:grid;gap:10px;padding:12px;border-radius:11px;border:1px dashed rgba(143,199,232,.38);background:rgba(12,18,30,.76);min-width:0}
#xbw-opening-root .xbw-guest-starter-row[hidden]{display:none}
#xbw-opening-root .xbw-guest-starter-tip{margin:0;font-size:11.5px;color:#a7b4d3;line-height:1.45}
#xbw-opening-root .xbw-guest-starter-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;min-width:0}
#xbw-opening-root .xbw-guest-num-wrap{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;min-width:0}
#xbw-opening-root .xbw-guest-stage-badge{display:inline-flex;align-items:center;min-height:28px;padding:3px 9px;border-radius:999px;border:1px solid rgba(143,199,232,.36);background:rgba(15,23,42,.85);color:#bae6fd;font-size:11.5px;font-weight:700;white-space:nowrap}
#xbw-opening-root .xbw-guest-preset-wrap{display:grid;gap:6px;min-width:0}
#xbw-opening-root .xbw-guest-preset-label{font-size:11.5px;font-weight:700;color:#b8c0da}
#xbw-opening-root .xbw-guest-preset-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;min-width:0}
#xbw-opening-root .xbw-guest-preset-btn{appearance:none;max-width:100%;min-height:32px;padding:4px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.15);background:rgba(15,23,42,.74);color:#cbd5f5;font:600 11.5px/1.2 inherit;cursor:pointer;white-space:nowrap;transition:border-color .15s ease,background .15s ease,color .15s ease}
#xbw-opening-root [data-guest-preview-form][aria-pressed="true"]{border-color:var(--xbw-guest-accent);color:var(--xbw-guest-accent);background:#0f172a}
#xbw-opening-root .xbw-guest-preset-btn:hover,#xbw-opening-root .xbw-guest-preset-btn:focus-visible{border-color:var(--xbw-guest-accent);background:rgba(30,41,66,.92);color:#fff;outline:none}
#xbw-opening-root .xbw-companion-hub{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr);gap:12px;min-width:0}
#xbw-opening-root .xbw-companion-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:4px;border-radius:12px;border:1px solid rgba(255,255,255,.1);background:rgba(7,9,16,.84);min-width:0}
#xbw-opening-root .xbw-companion-tab{appearance:none;min-height:44px;padding:8px 10px;border:1px solid transparent;border-radius:9px;background:transparent;color:#b8c0da;display:inline-flex;align-items:center;justify-content:center;gap:6px;font:700 13px/1.2 inherit;cursor:pointer;white-space:nowrap;min-width:0;max-width:100%;transition:border-color .16s ease,background .16s ease,color .16s ease,box-shadow .16s ease}
#xbw-opening-root .xbw-companion-tab:hover,#xbw-opening-root .xbw-companion-tab:focus-visible{color:#fff;border-color:rgba(255,255,255,.16);outline:none}
#xbw-opening-root .xbw-companion-tab.is-active{border-color:var(--xbw-accent);background:linear-gradient(145deg,rgba(25,36,56,.94),rgba(13,17,28,.98));color:#fff;box-shadow:0 0 0 1px var(--xbw-accent-glow)}
#xbw-opening-root .xbw-companion-tab-badge{padding:2px 7px;border-radius:999px;background:rgba(255,255,255,.09);color:#e2e8f0;font-size:11px;font-weight:800;line-height:1.2;flex-shrink:0}
#xbw-opening-root .xbw-companion-tab.is-active .xbw-companion-tab-badge{background:color-mix(in srgb,var(--xbw-accent) 28%,#0f172a);color:var(--xbw-accent)}
#xbw-opening-root .xbw-companion-panel{display:grid;gap:12px;min-width:0}
#xbw-opening-root .xbw-companion-panel[hidden]{display:none}
#xbw-opening-root .xbw-free-toolbar:not([hidden]){min-width:0;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:12px;border:1px solid var(--xbw-accent);border-radius:12px;background:rgba(7,23,39,.72)}
#xbw-opening-root .xbw-free-toolbar strong{margin-right:auto;color:var(--xbw-accent)}
#xbw-opening-root .xbw-free-toolbar select{min-width:0;max-width:100%;width:auto;flex:1 1 205px}
#xbw-opening-root .xbw-free-toolbar [hidden]{display:none}
#xbw-opening-root .xbw-companion-toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;min-width:0}
#xbw-opening-root .xbw-companion-picker-toggle{min-height:44px;flex:0 0 auto;max-width:100%;white-space:normal;text-align:center}
#xbw-opening-root .xbw-companion-picker{display:grid;gap:10px;padding:12px;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(9,12,21,.92);min-width:0}
#xbw-opening-root .xbw-companion-picker[hidden]{display:none}
#xbw-opening-root .xbw-companion-picker-top{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px;align-items:center;min-width:0}
#xbw-opening-root .xbw-companion-scope-toggle{display:inline-flex;flex-wrap:wrap;max-width:100%;gap:4px;padding:3px;border-radius:14px;border:1px solid rgba(255,255,255,.12);background:rgba(6,8,15,.9)}
#xbw-opening-root .xbw-companion-scope-btn{appearance:none;min-height:36px;max-width:100%;padding:4px 11px;border:1px solid transparent;border-radius:11px;background:transparent;color:#a8b2cc;font:700 12px/1.25 inherit;cursor:pointer;white-space:nowrap}
#xbw-opening-root .xbw-companion-scope-btn.is-active{border-color:var(--xbw-accent);background:rgba(30,41,66,.92);color:#fff}
#xbw-opening-root .xbw-companion-picker-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,172px),1fr));gap:8px;max-height:290px;overflow-y:auto;padding-right:2px;min-width:0}
#xbw-opening-root .xbw-companion-pick-tile{appearance:none;min-height:54px;display:grid;grid-template-columns:38px minmax(0,1fr) auto;gap:8px;align-items:center;padding:6px 9px;border-radius:10px;border:1px solid rgba(255,255,255,.1);background:rgba(15,19,32,.86);color:#eef2ff;font:inherit;text-align:left;cursor:pointer;min-width:0;transition:border-color .15s ease,background .15s ease}
#xbw-opening-root .xbw-companion-pick-tile:hover,#xbw-opening-root .xbw-companion-pick-tile:focus-visible{border-color:var(--xbw-accent);background:rgba(24,32,52,.94);outline:none}
#xbw-opening-root .xbw-companion-pick-tile.is-added{border-color:rgba(74,222,128,.45);background:rgba(16,35,30,.72)}
#xbw-opening-root .xbw-companion-pick-av{width:38px;height:38px;border-radius:9px;overflow:hidden;border:1px solid rgba(255,255,255,.14);background:#090c14;display:grid;place-items:center;flex:0 0 auto}
#xbw-opening-root .xbw-companion-pick-av img{display:block;width:100%;height:100%;object-fit:cover;object-position:center top}
#xbw-opening-root .xbw-companion-pick-meta{display:grid;gap:2px;min-width:0}
#xbw-opening-root .xbw-companion-pick-meta strong{font-size:12.5px;font-weight:800;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#xbw-opening-root .xbw-companion-pick-meta small{font-size:10.5px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#xbw-opening-root .xbw-companion-pick-state{font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:999px;border:1px solid rgba(255,255,255,.15);color:#cbd5e1;white-space:nowrap}
#xbw-opening-root .xbw-companion-pick-tile.is-added .xbw-companion-pick-state{border-color:rgba(74,222,128,.55);color:#86efac}
#xbw-opening-root .xbw-companion-picker-foot{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;min-width:0}
#xbw-opening-root .xbw-companion-add-custom{min-height:44px;width:100%}
#xbw-opening-root .xbw-companion-monogram{width:100%;height:100%;display:grid;place-items:center;font:800 22px/1 inherit;color:#f8fafc;background:linear-gradient(135deg,color-mix(in srgb,var(--xbw-guest-accent) 46%,#111827),#090d16);user-select:none}
#xbw-opening-root .xbw-companion-pick-av .xbw-companion-monogram{font-size:15px}
#xbw-opening-root .xbw-companion-card-actions{margin-left:auto;display:inline-flex;align-items:center;gap:6px}
#xbw-opening-root .xbw-companion-remove-btn{min-height:36px;padding:4px 10px}
#xbw-opening-root .xbw-companion-presence-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;min-width:0}
#xbw-opening-root .xbw-companion-empty{display:grid;gap:8px;justify-items:center;text-align:center;padding:18px 14px;border-radius:12px;border:1px dashed rgba(255,255,255,.16);background:rgba(8,10,18,.58);color:#a5adc7;font-size:12.5px;line-height:1.5}
@media(max-width:680px){#xbw-opening-root .xbw-guest-head{grid-template-columns:minmax(0,1fr)}#xbw-opening-root .xbw-guest-mode-grid{grid-template-columns:1fr}#xbw-opening-root .xbw-guest-starter-grid{grid-template-columns:minmax(0,1fr)}#xbw-opening-root .xbw-guest-preset-btn{min-height:38px;padding:5px 11px}#xbw-opening-root .xbw-companion-picker-top{grid-template-columns:minmax(0,1fr)}#xbw-opening-root .xbw-companion-scope-toggle{display:flex;width:100%;border-radius:12px}#xbw-opening-root .xbw-companion-scope-btn{flex:1 1 auto;min-height:40px;padding:5px 8px;white-space:normal;text-align:center}#xbw-opening-root .xbw-companion-picker-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#xbw-opening-root .xbw-companion-remove-btn{min-height:44px}}
@media(max-width:520px){#xbw-opening-root .xbw-companion-picker-grid{grid-template-columns:minmax(0,1fr)}}
@media(max-width:440px){#xbw-opening-root .xbw-body{padding:10px;gap:10px}#xbw-opening-root .xbw-section{padding:11px}#xbw-opening-root .xbw-guest-card{padding:11px;gap:10px}#xbw-opening-root .xbw-guest-starter-row{padding:10px}#xbw-opening-root .xbw-companion-picker{padding:10px}#xbw-opening-root .xbw-companion-tabs{gap:5px;padding:3px}#xbw-opening-root .xbw-companion-tab{font-size:12px;padding:7px 5px;gap:4px;white-space:normal;flex-wrap:wrap;text-align:center;line-height:1.25}#xbw-opening-root .xbw-companion-tab-badge{padding:1px 6px;font-size:10.5px}#xbw-opening-root .xbw-guest-mode-btn{padding:8px 9px}#xbw-opening-root .xbw-guest-mode-btn strong{font-size:12px}#xbw-opening-root .xbw-guest-preset-btn{white-space:normal;text-align:left}}
@media(max-width:380px){#xbw-opening-root .xbw-companion-tab{font-size:11.5px;padding:6px 4px;gap:3px}}
`;

  let mvu = null;
  let mounted = false;
  let activeRoot = null;
  let activeDraftFlush = null;
  let openingRootObserver = null;
  let dependencyState = [];
  let dependencyRecoveryTimer = null;
  let dependencyRecoveryAttempts = 0;
  let identityLockBusy = false;
  let openingClosed = false;

  const $ = (root, selector) => root.querySelector(selector);
  const $$ = (root, selector) => [...root.querySelectorAll(selector)];
  const safeText = value => String(value ?? '');
  let mvuHostBridgeInstalled = false;

  function createFallbackStatData() {
    return {
      元数据: { schema版本: 3, 卡版本: BUILD, 身份锁定: false, 最后更新: '' },
      身份: {
        姓名: '',
        性别与代词: '男',
        年龄或外观年龄: 18,
        性格: '',
        种族或出身: '',
        语言口音与称呼偏好: '',
        阵营: '',
        生死状态: '存活',
        所在地点: chapterDefaultLocation('xb2', 1),
        当前目标: '',
        外观与衣着: {
          外貌: '',
          上装: '',
          下装: '',
          饰品: '',
          其他: '',
        },
        已知信息: {},
        当前关系标签: {},
        身份来历: '原作世界本地人',
        开局设定摘要: '',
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
        兽形情欲启用: false,
        世界书条目覆盖: {},
        手动固定详细角色: {},
        跨作品启用: true,
      },
    };
  }

  const PLAYABLE_PROTAGONISTS = Object.freeze([
    Object.freeze({
      id: 'XB1-CHAR-SHULK-001',
      primaryWork: 'xb1',
      works: ['xb1', 'fc'],
      name: '修尔克',
      roleLabel: '男主',
      isMaleProtagonist: true,
      aliases: ['XB1-CHAR-SHULK-001', 'FR-CHAR-SHULK-001', '修尔克', '舒尔克', 'shulk'],
      pronoun: '男',
      age: 18,
      appearance: '金色短发，蓝眸，身高171cm，体型修长精炼；常穿红色高领防风马甲配深色战术长裤，背负或随身携行研究工具与莫纳德。',
      personality: '温和好奇、善思谨慎，痴迷机械与以太研究；面对伙伴遇险时会毫不犹豫站出来，内心执着于改写既定命运。',
      raceOrigin: '荷姆斯（9号殖民地武器开发研究所研究员）',
      languageAndAddress: '通用语；习惯温和称呼伙伴姓名，自称“我”',
      originSummary: '自幼在巨神界9号殖民地长大，十四年前雪塔远征队的唯一幸存者，专研神秘大剑莫纳德的构造。',
      openingByWork: Object.freeze({
        xb1: Object.freeze({
          chapter: 2,
          location: '巨神界·上部-巨神-殖民地9-居住区-武器开发实验室',
          scene: '在9号殖民地武器开发实验室潜心拆解与研究莫纳德的构造，莱茵与菲奥伦正前来找你汇合，而平静的殖民地日常即将迎来转折。',
          abilities: Object.freeze([
            Object.freeze({ name: '机械拆解与以太分析', summary: '擅长剖析古代遗物与机神兵残骸结构，迅速发现机械弱点与以太回路规律', limits: '需现场观察或接触目标结构' }),
            Object.freeze({ name: '莫纳德研究直觉', summary: '对神秘大剑莫纳德具有奇异亲和力，能察觉细微以太波动', limits: '尚未正式挥剑觉醒未来视' }),
          ]),
          items: Object.freeze([
            Object.freeze({ type: '武器', name: '废铁改装短刃', usage: '日常防身与野外探索用近战兵刃', limits: '1 把；研究所自制' }),
            Object.freeze({ type: '道具', name: '便携机械工具包', usage: '用于拆解零件、检修以太装置与临时修理', limits: '1 套；随身携带' }),
            Object.freeze({ type: '道具', name: '莫纳德研究笔记', usage: '记录多年研究莫纳德构造与以太反应的推演数据', limits: '1 册；个人手稿' }),
          ]),
          relationships: Object.freeze([
            Object.freeze({ character: '莱茵（XB1-CHAR-REYN-001）', affection: 82, trust: 88, present: true, relation: '童年发小与挚友', info: '9号殖民地防卫队队员，从小一同长大的死党，总是冲在前面护着修尔克' }),
            Object.freeze({ character: '菲奥伦（XB1-CHAR-FIORA-001）', affection: 85, trust: 90, present: true, relation: '青梅竹马与最重要之人', info: '丹邦的妹妹，从小相伴成长，常给沉迷研究的修尔克送饭' }),
            Object.freeze({ character: '丹邦（XB1-CHAR-DUNBAN-001）', affection: 78, trust: 84, present: false, relation: '敬重的英雄兄长与前辈', info: '剑谷之战的英雄，因莫纳德反噬右手仍在休养中，对修尔克十分信任' }),
          ]),
        }),
        fc: Object.freeze({
          chapter: 1,
          location: '巨神界·肩部-巨神之肩-坠落地-扬克斯号残骸-悬浮湖畔',
          scene: '决战一年后，你驾驶扬克斯号与梅里亚重返悬浮皇都阿尔卡莫斯，却遭不明黑色激光击落，被迫迫降在巨神之肩的悬浮湖畔。',
          abilities: Object.freeze([
            Object.freeze({ name: '仿制莫纳德战技与直觉', summary: '虽已失去神授未来视，凭大战经验与精密以太洞察仍具顶尖临场预判与破甲能力', limits: '依赖体能、观察与改装剑状态' }),
            Object.freeze({ name: '高阶以太工程改装', summary: '擅长就地改装武器、修补飞船并解析雾兽异常以太', limits: '需对应零件与维修时间' }),
          ]),
          items: Object.freeze([
            Object.freeze({ type: '武器', name: '仿制莫纳德 REX', usage: '亲手设计制造的高性能以太光剑，可释放多种仿制战技', limits: '1 把；自制主力佩剑' }),
            Object.freeze({ type: '道具', name: '便携机械改装工具箱', usage: '维护扬克斯号、武器与以太器材', limits: '1 套；随身携带' }),
          ]),
          relationships: Object.freeze([
            Object.freeze({ character: '梅里亚（XB1-CHAR-MELIA-001）', affection: 85, trust: 92, present: true, relation: '生死与共的至交战友', info: '一同经历巨神界大战的皇室挚友，本次携手重返阿尔卡莫斯' }),
            Object.freeze({ character: '奇诺（FC-CHAR-KINO-001）', affection: 38, trust: 40, present: true, relation: '偷登飞船的诺彭少年', info: '力奇的养子，因崇拜英雄而与妮妮一同偷偷躲进扬克斯号' }),
            Object.freeze({ character: '妮妮（FC-CHAR-NENE-001）', affection: 38, trust: 42, present: true, relation: '同船的诺彭少女', info: '力奇的亲生长女，担心奇诺而一同登上扬克斯号' }),
          ]),
        }),
      }),
    }),
    Object.freeze({
      id: 'XB1-CHAR-FIORA-001',
      primaryWork: 'xb1',
      works: ['xb1'],
      name: '菲奥伦',
      roleLabel: '女主',
      isMaleProtagonist: false,
      aliases: ['XB1-CHAR-FIORA-001', '菲奥伦', 'fiora'],
      pronoun: '女',
      age: 18,
      appearance: '金色短发，碧蓝双眸，身高160cm，身形轻盈矫健；常穿浅米与红褐色搭配的轻便荷姆斯日常服，腰配双短刃。',
      personality: '开朗直率、温柔体贴却极有主见，重视家人与发小，绝不肯只躲在别人身后被保护。',
      raceOrigin: '荷姆斯（9号殖民地居民，英雄丹邦之妹）',
      languageAndAddress: '通用语；语气亲切爽朗，自称“我”',
      originSummary: '在9号殖民地与哥哥丹邦相依为命，擅长料理与双刃近战，是陪伴发小成长的青梅竹马。',
      openingByWork: Object.freeze({
        xb1: Object.freeze({
          chapter: 2,
          location: '巨神界·上部-巨神-殖民地9-居住区-中央广场-居民服务区',
          scene: '9号殖民地的晨光洒满广场，你提着亲手做好的便当穿过居住区，准备去武器开发实验室看望埋头研究莫纳德的修尔克，却不知机神兵的阴影已悄然迫近。',
          abilities: Object.freeze([
            Object.freeze({ name: '双短刃高速连击', summary: '身法轻盈灵活，贴身双刃连斩节奏紧凑利落', limits: '偏重轻装敏捷，不擅硬扛重型打击' }),
            Object.freeze({ name: '料理与日常照料', summary: '厨艺出色，细心打理家中事务与同伴饮食', limits: '需食材与准备时间' }),
          ]),
          items: Object.freeze([
            Object.freeze({ type: '武器', name: '荷姆斯制双短刃', usage: '贴身防卫与高速近战用双持短剑', limits: '1 对；日常随身佩戴' }),
            Object.freeze({ type: '道具', name: '亲手准备的便当盒', usage: '给修尔克与莱茵补充体力的爱心料理', limits: '1 份；当日现做' }),
          ]),
          relationships: Object.freeze([
            Object.freeze({ character: '修尔克（XB1-CHAR-SHULK-001）', affection: 85, trust: 90, present: true, relation: '青梅竹马与倾心之人', info: '从小一同长大的研究员发小，总因沉迷莫纳德忘记吃饭' }),
            Object.freeze({ character: '丹邦（XB1-CHAR-DUNBAN-001）', affection: 90, trust: 95, present: false, relation: '相依为命的亲哥哥', info: '亲兄妹关系；剑谷之战后右臂负伤正在家中休养' }),
            Object.freeze({ character: '莱茵（XB1-CHAR-REYN-001）', affection: 76, trust: 82, present: true, relation: '从小吵闹的发小', info: '性格直爽冲动的防卫队发小，三人一直形影不离' }),
          ]),
        }),
      }),
    }),
    Object.freeze({
      id: 'XB1-CHAR-MELIA-001',
      primaryWork: 'fc',
      works: ['fc', 'xb1'],
      name: '梅里亚',
      roleLabel: '女主',
      isMaleProtagonist: false,
      aliases: ['XB1-CHAR-MELIA-001', 'XB3-CHAR-MELIA-001', '梅里亚', '梅莉亚', 'melia'],
      pronoun: '女',
      age: 88,
      appearance: '银白色长发配双翼发饰，淡蓝瞳孔，头顶生有较短的高阶层羽翼，身高156cm，仪态端庄；着蓝白相间皇室以太礼装，手持以太法杖。',
      personality: '端庄克制、外冷内热，兼具皇室担当与少女柔情；习惯把沉重责任扛在肩上，对信赖的同伴极其真诚。',
      raceOrigin: '高阶层与荷姆斯混血（阿尔卡莫斯皇室第一王女）',
      languageAndAddress: '通用语；举止典雅礼貌，自称“我”',
      originSummary: '背负高阶层皇室血脉与未来重任的混血王女，精通元素以太召唤术。',
      openingByWork: Object.freeze({
        fc: Object.freeze({
          chapter: 1,
          location: '巨神界·肩部-巨神之肩-坠落地-扬克斯号残骸-悬浮湖畔',
          scene: '决战一年后，你与修尔克乘扬克斯号重返悬浮皇都阿尔卡莫斯，却遭未知黑色激光袭落，迫降在迷雾笼罩的巨神之肩湖畔，神秘雾兽正悄然逼近。',
          abilities: Object.freeze([
            Object.freeze({ name: '高阶层元素以太召唤', summary: '凝聚火、水、冰、雷、风、地六系以太精元攻防兼备并强化同伴', limits: '高强度连续施术会消耗大量精神与以太' }),
            Object.freeze({ name: '皇室决断与以太感应', summary: '历经大战洗礼后的冷静统御力，对特雷西亚与以太异变格外敏锐', limits: '受现场情报与政治局势制约' }),
          ]),
          items: Object.freeze([
            Object.freeze({ type: '武器', name: '皇室星辉以太法杖', usage: '引导与释放元素以太术式的主力法杖', limits: '1 根；高阶层皇室精制' }),
            Object.freeze({ type: '道具', name: '阿尔卡莫斯王室徽记', usage: '证明高阶层王位继承人身份的信物', limits: '1 枚；随身保管' }),
          ]),
          relationships: Object.freeze([
            Object.freeze({ character: '修尔克（XB1-CHAR-SHULK-001）', affection: 85, trust: 92, present: true, relation: '生死与共的挚友战友', info: '并肩经历巨神界决战的最可信赖伙伴，一同乘船重返阿尔卡莫斯' }),
            Object.freeze({ character: '泰蕾娅（FC-CHAR-TYREA-001）', affection: 42, trust: 38, present: false, relation: '关系复杂的异父异母继姐妹', info: '曾奉尤梅亚之命刺杀自己，经历大战后正逐步走向微妙理解' }),
            Object.freeze({ character: '拉兹达姆（FC-CHAR-RADZAM-001）', affection: 62, trust: 72, present: false, relation: '格兰戴尔的机械族研究员', info: '认识蒂兰，正在观测皇都周围特雷西亚的动向' }),
            Object.freeze({ character: '奇诺（FC-CHAR-KINO-001）', affection: 38, trust: 40, present: true, relation: '同船的诺彭少年', info: '力奇养子，怀抱英雄梦想偷偷躲上扬克斯号' }),
            Object.freeze({ character: '妮妮（FC-CHAR-NENE-001）', affection: 38, trust: 42, present: true, relation: '同船的诺彭少女', info: '力奇长女，细心照顾奇诺并一同乘船来到巨神之肩' }),
          ]),
        }),
        xb1: Object.freeze({
          chapter: 8,
          location: '巨神界·背部-巨神-玛克纳森林-失色森林-密林深处',
          scene: '护卫在森林特雷西亚突袭中尽数折损，你强行引爆高浓度以太脱身并跌入玛克纳森林的失色林深处；以太几近枯竭之际，几道陌生的荷姆斯脚步声正由远及近。',
          abilities: Object.freeze([
            Object.freeze({ name: '高阶层元素以太召唤', summary: '凭借混血皇室天赋操控高阶元素以太攻防与增益', limits: '刚强行引爆以太脱身，此刻体力与魔力尚处透支状态' }),
            Object.freeze({ name: '皇室以太护身术', summary: '危急时汇聚以太形成冲击或护壁', limits: '过度透支会直接陷入昏迷' }),
          ]),
          items: Object.freeze([
            Object.freeze({ type: '武器', name: '皇室以太法杖', usage: '引导元素召唤术的皇室制式法杖', limits: '1 根；随身携带' }),
            Object.freeze({ type: '道具', name: '隐匿身份旅行斗篷', usage: '低调潜行调查森林特雷西亚时的外披斗篷', limits: '1 件；已有战斗破损' }),
          ]),
          relationships: Object.freeze([]),
        }),
      }),
    }),
    Object.freeze({
      id: 'XB2-CHAR-REX-001',
      primaryWork: 'xb2',
      works: ['xb2'],
      name: '莱克斯',
      roleLabel: '男主',
      isMaleProtagonist: true,
      aliases: ['XB2-CHAR-REX-001', 'FR-CHAR-REX-001', '莱克斯', '雷克斯', 'rex'],
      pronoun: '男',
      age: 15,
      appearance: '棕色碎短发，琥珀金色眼睛，身高165cm，少年体态结实利落；身穿蓝棕配色云海打捞服与金色腰扣，随身配钩索与打捞头盔。',
      personality: '乐观直率、重情重义、不轻言放弃；虽然年少冲动，但遇到在乎的人和约定一定会拼尽全力守到底。',
      raceOrigin: '人类（雷斯弗利亚·凡塞特村出身的年轻打捞员）',
      languageAndAddress: '通用语；语气温热直爽，常引用打捞员守则，自称“我”',
      originSummary: '由巨神兽爷爷阿祖尔达抚养长大的打捞员少年，靠打捞寄钱回凡塞特村，梦想找到传说中的“乐园”。',
      openingByWork: Object.freeze({
        xb2: Object.freeze({
          chapter: 1,
          location: '阿尔特斯·云海-阿祖尔达-巨神兽船腹-打捞平台-港口作业区',
          scene: '云海晨风拂过阿祖尔达的背脊，你刚完成一趟日常打捞准备前往阿伐利缇亚商会交货，一笔高额而神秘的古代船打捞委托即将改变你的命运。',
          abilities: Object.freeze([
            Object.freeze({ name: '云海打捞与深潜技术', summary: '精通云海潮汐判断、深潜呼吸节奏与打捞作业，身手矫健', limits: '无异刃契约时仅具普通人类战力' }),
            Object.freeze({ name: '打捞员实战直觉', summary: '遇险时脑筋转得快，擅长借钩索与地形周旋脱困', limits: '实战经验尚浅，易冲动' }),
          ]),
          items: Object.freeze([
            Object.freeze({ type: '武器', name: '废铁宽剑', usage: '日常驱赶云海小型魔兽的宽刃铁剑', limits: '1 把；旧铁打制，锋利度一般' }),
            Object.freeze({ type: '道具', name: '云海打捞服与潜水头盔', usage: '深入云海打捞时抵御云压与低温的防水装备', limits: '1 套；日常穿着维护' }),
            Object.freeze({ type: '道具', name: '机械锚钩发射器', usage: '拉取沉物、攀爬或战场上钩抓牵制', limits: '1 具；装在右腕' }),
          ]),
          relationships: Object.freeze([
            Object.freeze({ character: '阿祖尔达（XB2-CHAR-AZURDA-001）', affection: 90, trust: 94, present: true, relation: '抚养长大的巨神兽爷爷', info: '亲情羁绊；长期载着莱克斯在云海漂泊打捞，视如亲孙' }),
            Object.freeze({ character: '科琳（XB2-CHAR-CORINNE-001）', affection: 84, trust: 90, present: false, relation: '凡塞特村慈祥阿姨', info: '亲情羁绊；在凡塞特村照料莱克斯成长的长辈，莱克斯常寄打捞收入回家' }),
          ]),
        }),
      }),
    }),
    Object.freeze({
      id: 'XB2-CHAR-PYRA-001',
      primaryWork: 'xb2',
      works: ['xb2'],
      name: '焰',
      roleLabel: '女主',
      isMaleProtagonist: false,
      aliases: ['XB2-CHAR-PYRA-001', '焰', 'pyra'],
      pronoun: '女',
      age: 500,
      appearance: '绯红短发，红宝石色双眸，胸口嵌祖母绿半心形核心水晶，身高163cm，体态曼妙；着红白金配色高领紧身战斗服，持炎之圣杯剑。',
      personality: '温柔体贴、善解人意、擅长料理；心底藏着对五百年前惨剧的自责与对自身力量的畏惧，渴望前往乐园。',
      raceOrigin: '异刃（天之圣杯人格之一）',
      languageAndAddress: '通用语；语气温婉有礼，自称“我”',
      originSummary: '在沉船深处沉睡五百年的火属性天之圣杯，背负着前往世界树顶端乐园的愿望。',
      openingByWork: Object.freeze({
        xb2: Object.freeze({
          chapter: 1,
          location: '阿尔特斯·云海-古代船-深层密室-封印舱-圣杯沉睡台',
          scene: '沉睡五百年的古代船封印舱悄然开启，微弱火光映出踏入密室的少年身影；你从漫长静默中苏醒，准备缔结分命的御刃契约并托付前往“乐园”的心愿。',
          abilities: Object.freeze([
            Object.freeze({ name: '炎之天之圣杯以太', summary: '操控炽烈火焰以太与强力炎刃战技，力量远超常规异刃', limits: '顾忌圣杯之力失控而主动压制输出上限' }),
            Object.freeze({ name: '圣杯分命共鸣', summary: '可将半边核心水晶分予御刃者延续生命，但伤势也会双向共享', limits: '必须建立在自愿契约之上，痛觉与致命伤互通' }),
            Object.freeze({ name: '精湛料理与照料', summary: '精通各式阿尔特斯料理，善于用温暖照顾安抚同伴', limits: '需食材与炊具' }),
          ]),
          items: Object.freeze([
            Object.freeze({ type: '武器', name: '炎之圣杯剑', usage: '凝聚炽炎以太的圣杯专属长剑，可与御刃者协同爆发', limits: '1 把；与核心水晶绑定召唤' }),
          ]),
          relationships: Object.freeze([
            Object.freeze({ character: '阿祖尔达（XB2-CHAR-AZURDA-001）', affection: 74, trust: 85, present: false, relation: '五百年前的巨神兽老友', info: '知晓焰与光沉睡在古代船的旧识，一直默默守望约定' }),
            Object.freeze({ character: '光（XB2-CHAR-MYTHRA-001）', affection: 88, trust: 95, present: false, relation: '同核共生的另一人格本体', info: '共享同一核心与五百年前全部记忆的半身，目前仍沉睡在深层意识中' }),
          ]),
        }),
      }),
    }),
    Object.freeze({
      id: 'XB2-CHAR-MYTHRA-001',
      primaryWork: 'xb2',
      works: ['xb2', 'torna'],
      name: '光',
      roleLabel: '女主',
      isMaleProtagonist: false,
      aliases: ['XB2-CHAR-MYTHRA-001', 'TORNA-CHAR-MYTHRA-001', '光', 'mythra'],
      pronoun: '女',
      age: 500,
      appearance: '亮金色长发，金绿色双眸，胸口嵌祖母绿核心水晶，身高163cm；着白金与墨黑配色高贵战斗礼装，持光之圣杯大剑。',
      personality: '外傲内柔、自信锐利、嘴硬心软；极其害怕自身毁灭性的光之力再度失控伤害身边的人。',
      raceOrigin: '异刃（天之圣杯本体人格）',
      languageAndAddress: '通用语；语气干脆直率带点傲娇，自称“我”',
      originSummary: '掌握光以太与因果律预测的天之圣杯本体，与焰共享同一核心与记忆。',
      openingByWork: Object.freeze({
        xb2: Object.freeze({
          chapter: 4,
          location: '英维迪亚烈-尤拉雅腹中-加丰特-佣兵村落-村中心-休整营地',
          scene: '奥莱斯罗遗迹决战之后，你在沉睡五百年后首度以“光”的本体姿态公开现身；清晨的加丰特佣兵村薄雾未散，你迎着众人惊疑与关切的目光，准备揭开圣杯双人格的过往并踏上前往莫尔·阿尔丹与印多林的旅途。',
          abilities: Object.freeze([
            Object.freeze({ name: '光之天之圣杯以太', summary: '掌控高纯度光属性以太爆发与轨道兵器塞壬支援权限', limits: '顾忌五百年前伊拉惨剧，严禁轻易全力解放' }),
            Object.freeze({ name: '因果律预测', summary: '在实战中预判敌方数秒后的动作轨迹，大幅强化闪避与精准反击', limits: '受情绪波动与反以太力场干扰' }),
          ]),
          items: Object.freeze([
            Object.freeze({ type: '武器', name: '光之圣杯大剑', usage: '释放高威光束斩击与以太共振的圣杯本体大剑', limits: '1 把；与核心水晶绑定召唤' }),
          ]),
          relationships: Object.freeze([
            Object.freeze({ character: '莱克斯（XB2-CHAR-REX-001）', affection: 65, trust: 72, present: true, relation: '缔结分命契约的现任御刃者', info: '刚在奥莱斯罗遗迹拼命保护同伴的少年，光嘴硬督促他却真正在意其安危' }),
            Object.freeze({ character: '焰（XB2-CHAR-PYRA-001）', affection: 88, trust: 95, present: false, relation: '同核共生的另一人格半身', info: '共享同一核心水晶与全部感官记忆，可按需互相切换' }),
            Object.freeze({ character: '尼娅（XB2-CHAR-NIA-001）', affection: 58, trust: 66, present: true, relation: '同甘共苦的旅途伙伴', info: '古拉少女御刃者，常互怼吐槽却在危难中极其可靠' }),
            Object.freeze({ character: '托拉（XB2-CHAR-TORA-001）', affection: 52, trust: 60, present: true, relation: '同行诺彭技师伙伴', info: '热心制造人造异刃珀比的诺彭同伴' }),
            Object.freeze({ character: '珀比（XB2-CHAR-POPPI-001）', affection: 54, trust: 65, present: true, relation: '同行人造异刃伙伴', info: '托拉打造的礼貌人造异刃，在队伍中担任前排护卫' }),
            Object.freeze({ character: '阿祖尔达（XB2-CHAR-AZURDA-001）', affection: 75, trust: 85, present: true, relation: '五百年前的巨神兽老友', info: '熟知五百年前圣杯大战与伊拉往事的老友，现以幼体形态同行' }),
          ]),
        }),
        torna: Object.freeze({
          chapter: 3,
          location: '阿拉斯·伊拉王国-阿莱塔-王都近郊-训练场-阿德尔与光会合地',
          scene: '天之圣杯的光辉闪耀在阿莱塔王都近郊的演武场，你作为阿德尔的御刃伙伴正协助整备抗灭民兵防线，即将与劳拉、真一行汇合共抗灭灾。',
          abilities: Object.freeze([
            Object.freeze({ name: '光之天之圣杯以太', summary: '以全盛光以太与塞壬轨道支援压制灭灾战局', limits: '情绪失控时有波及友军与破坏地形的巨大风险' }),
            Object.freeze({ name: '因果律预测', summary: '高速洞悉战场走向与敌人致命破绽', limits: '高度集中时对御刃者同步要求高' }),
          ]),
          items: Object.freeze([
            Object.freeze({ type: '武器', name: '光之圣杯大剑', usage: '全盛时期的圣杯光属性主力大剑', limits: '1 把；与核心水晶绑定召唤' }),
          ]),
          relationships: Object.freeze([
            Object.freeze({ character: '阿德尔（TORNA-CHAR-ADDAM-001）', affection: 70, trust: 76, present: true, relation: '唤醒自己的御刃者', info: '伊拉抗灭民兵领袖，平时爱逗光生气但关键时刻极具担当' }),
            Object.freeze({ character: '雨果（TORNA-CHAR-HUGO-001）', affection: 56, trust: 66, present: false, relation: '莫尔·阿尔丹皇帝盟友', info: '阿德尔的莫逆老友，率帝国力量支援伊拉对抗灭' }),
            Object.freeze({ character: '邦蒂（TORNA-CHAR-BRIGHID-001）', affection: 48, trust: 58, present: false, relation: '针锋相对又彼此认可的皇室异刃', info: '雨果的苍炎异刃，双方常在性格与战斗方式上较劲' }),
            Object.freeze({ character: '艾盖翁（TORNA-CHAR-AEGAEON-001）', affection: 46, trust: 60, present: false, relation: '稳重可靠的皇室异刃盟友', info: '雨果的水属性皇室异刃，沉稳持重' }),
            Object.freeze({ character: '阿祖尔达（TORNA-CHAR-AZURDA-001）', affection: 65, trust: 75, present: true, relation: '协助民兵团的巨神兽盟友', info: '成熟期巨神兽，在伊拉战事中支援阿德尔与光' }),
          ]),
        }),
      }),
    }),
    Object.freeze({
      id: 'XB2-CHAR-NIA-001',
      primaryWork: 'xb2',
      works: ['xb2'],
      name: '尼娅',
      roleLabel: '女主',
      isMaleProtagonist: false,
      aliases: ['XB2-CHAR-NIA-001', 'XB3-CHAR-NIA-001', '尼娅', '尼亚', 'nia'],
      pronoun: '女',
      age: 16,
      appearance: '银灰短发配古拉猫耳，琥珀色双眸，身高148cm，娇小灵动；着黄蓝配色兜帽连体作战服与深色护腿，伴随白虎多罗马克。',
      personality: '嘴毒心软、机敏泼辣、爱吐槽但极重情义；内心背负食人种身份的隐秘自卑，害怕被同伴排斥。',
      raceOrigin: '食人种（对外自称古拉族御刃者）',
      languageAndAddress: '通用语；说话直爽带俏皮吐槽，自称“我”',
      originSummary: '曾跟随伊拉组织的古拉少女御刃者，实为拥有强悍治愈与细胞再生之力的食人种。',
      openingByWork: Object.freeze({
        xb2: Object.freeze({
          chapter: 1,
          location: '阿尔特斯·云海-阿伐利缇亚商会-格尔德门特-交易甲板-伊拉登船区',
          scene: '你带着白虎多罗马克随真与灭现身阿伐利缇亚商会的甲板，正在打量刚雇来的年轻打捞员与古代船打捞计划，尚未料到自己很快就会站到伊拉的对立面。',
          abilities: Object.freeze([
            Object.freeze({ name: '水属性治愈与双环战技', summary: '与多罗马克协同释放水以太治疗术与敏捷环刃攻击', limits: '依赖与异刃的实时以太连结' }),
            Object.freeze({ name: '食人种隐秘再生潜能', summary: '隐藏极深的细胞级治愈与生命干涉之力', limits: '极度抗拒暴露食人种真身，非生死关头绝不展露' }),
          ]),
          items: Object.freeze([
            Object.freeze({ type: '武器', name: '水属性双环刃', usage: '与多罗马克共鸣使用的机动治疗与中近战环刃', limits: '1 对；与多罗马克连结' }),
            Object.freeze({ type: '道具', name: '古拉风随身背囊', usage: '收纳急救药草与旅途日用品', limits: '1 只；随身携带' }),
          ]),
          relationships: Object.freeze([
            Object.freeze({ character: '多罗马克（XB2-CHAR-DROMARCH-001）', affection: 88, trust: 94, present: true, relation: '如老管家与家人般忠诚的专属异刃', info: '始终称呼尼娅为“小姐”并细心守护的白虎异刃，知晓她的全部过往' }),
            Object.freeze({ character: '真（XB2-CHAR-JIN-001）', affection: 42, trust: 48, present: true, relation: '曾收留自己的伊拉领袖', info: '将尼娅从追捕中救出并接纳进伊拉，尼娅心存感激但对其冷酷行动渐生疑虑' }),
            Object.freeze({ character: '灭（XB2-CHAR-MALOS-001）', affection: 15, trust: 12, present: true, relation: '伊拉同伙（暗怀戒心）', info: '同属伊拉组织的强敌，尼娅反感他视人命如草芥的残暴作风' }),
          ]),
        }),
      }),
    }),
    Object.freeze({
      id: 'XB3-CHAR-NOAH-001',
      primaryWork: 'xb3',
      works: ['xb3'],
      name: '诺亚',
      roleLabel: '男主',
      isMaleProtagonist: true,
      aliases: ['XB3-CHAR-NOAH-001', '诺亚', 'noah'],
      pronoun: '男',
      age: 18,
      appearance: '黑色长发束成高马尾，湛蓝双眸，身高174cm，身姿修长挺拔；着红黑配色科维斯战斗夹克，腰挂黑金送行笛，背负绯红蒙面之剑。',
      personality: '沉静温和、深思熟虑、富有同理心；厌恶毫无意义的相互厮杀，作为送行者平等敬重敌我双方的生命。',
      raceOrigin: '科维斯第九殖民地士兵 / 送行者',
      languageAndAddress: '通用语；语气平静诚恳，自称“我”',
      originSummary: '与兰兹、优妮从小一同长大的科维斯第九殖民地剑士与送行者，随身携带里克托付的神秘佩剑。',
      openingByWork: Object.freeze({
        xb3: Object.freeze({
          chapter: 1,
          location: '艾欧尼翁·森特欧姆尼亚-梅尔纳斯之肩-战场遗迹-第九殖民地前线-衔尾蛇觉醒区',
          scene: '第九殖民地前线的硝烟尚未散尽，你轻握黑金送行笛，与兰兹、优妮整装待发，准备前往阿尔费托山谷拦截来自安格努斯的神秘运输目标。',
          abilities: Object.freeze([
            Object.freeze({ name: '科维斯剑术与送行之笛', summary: '精准凌厉的剑技与送行者生命感知，吹奏笛曲安抚战场亡魂以太', limits: '尚未觉醒衔尾蛇互锁力量' }),
            Object.freeze({ name: '幸运七（未拔出）', summary: '剑鞘内封存里克托付的神秘利刃，具备斩断寻常兵器无法破开之物的潜能', limits: '非绝境不轻易拔剑，真相尚未明了' }),
          ]),
          items: Object.freeze([
            Object.freeze({ type: '武器', name: '蒙面之剑（内藏幸运七）', usage: '科维斯制式异刃长剑，剑鞘内藏神秘佩剑', limits: '1 把；可随时召唤' }),
            Object.freeze({ type: '道具', name: '黑金送行笛', usage: '为敌我双方阵亡士兵吹奏送行曲的笛子', limits: '1 支；贴身珍藏' }),
          ]),
          relationships: Object.freeze([
            Object.freeze({ character: '兰兹（XB3-CHAR-LANZ-001）', affection: 84, trust: 90, present: true, relation: '从小一起长大的发小挚友', info: '第九殖民地重装防卫手，自约兰牺牲后总是用嘴硬掩饰对同伴安全的担忧' }),
            Object.freeze({ character: '优妮（XB3-CHAR-EUNIE-001）', affection: 84, trust: 90, present: true, relation: '从小一起长大的发小挚友', info: '第九殖民地医疗枪手，嘴毒心热，总能第一时间点破诺亚与兰兹的逞强' }),
            Object.freeze({ character: '里克（XB3-CHAR-RIKU-001）', affection: 70, trust: 78, present: true, relation: '可靠的诺彭机械师伙伴', info: '第九殖民地工匠，将神秘之剑“幸运七”托付给诺亚并负责日常武器维护' }),
          ]),
        }),
      }),
    }),
    Object.freeze({
      id: 'XB3-CHAR-MIO-001',
      primaryWork: 'xb3',
      works: ['xb3'],
      name: '弥央',
      roleLabel: '女主',
      isMaleProtagonist: false,
      aliases: ['XB3-CHAR-MIO-001', '弥央', 'mio'],
      pronoun: '女',
      age: 19,
      appearance: '银白齐肩短发配浅色猫耳，金琥珀双眸，胸口嵌红蓝交织菱形核心水晶，身高163cm；着白黑配色安格努斯战斗服，配白笛与双月环刃。',
      personality: '温柔坚韧、细腻敏锐、责任感极强；正逼近十年寿命极限却不愿被怜悯，希望把剩下的时间活出自己的选择。',
      raceOrigin: '安格努斯伽马殖民地士兵 / 送行者',
      languageAndAddress: '通用语；语气柔和而坚定，自称“我”',
      originSummary: '与圣奈、泰恩并肩作战的安格努斯送行者，因只剩最后三个月寿命而背负沉重倒计时。',
      openingByWork: Object.freeze({
        xb3: Object.freeze({
          chapter: 1,
          location: '艾欧尼翁·森特欧姆尼亚-梅尔纳斯之肩-阿尔费托山谷-安格努斯伽马小队前哨-出击阵地',
          scene: '颈侧的命火印记只剩最后三个月期限，你轻触美雅留下的白笛，与圣奈、泰恩在伽马殖民地前线整装出发，前往阿尔费托山谷迎击科维斯精锐小队。',
          abilities: Object.freeze([
            Object.freeze({ name: '双月环刃高速回避战技', summary: '身法灵动敏捷，擅长高速突进、闪避反击与牵制敌军视线', limits: '尚未觉醒衔尾蛇互锁，且剩三个月寿命逼近成人仪式期限' }),
            Object.freeze({ name: '安格努斯送行之笛', summary: '以白笛吹奏送行旋律，抚慰战场逝者飘散的命火粒子', limits: '需战后片刻宁静吹奏' }),
          ]),
          items: Object.freeze([
            Object.freeze({ type: '武器', name: '双月环刃', usage: '高速近战与中距回旋投掷的专属双环刃', limits: '1 对；可随时召唤' }),
            Object.freeze({ type: '道具', name: '美雅留下的白笛', usage: '挚友美雅托付的送行白笛，寄托着珍贵回忆', limits: '1 支；贴身珍藏' }),
            Object.freeze({ type: '道具', name: '随身日记本', usage: '默默记录倒计时日子与旅途感想的小本子', limits: '1 本；随身携带' }),
          ]),
          relationships: Object.freeze([
            Object.freeze({ character: '圣奈（XB3-CHAR-SENA-001）', affection: 86, trust: 92, present: true, relation: '如亲姐妹般最亲密的搭档', info: '共同从欧米伽殖民地事故幸存并转入伽马殖民地的挚友，彼此最深的安心来源' }),
            Object.freeze({ character: '泰恩（XB3-CHAR-TAION-001）', affection: 74, trust: 80, present: true, relation: '冷静细心的同队战术参谋', info: '伽马殖民地小队参谋，常以周密计划护住同伴，嘴硬却始终惦记弥央的剩余寿命' }),
          ]),
        }),
      }),
    }),
    Object.freeze({
      id: 'XBX-CHAR-CROSS-001',
      primaryWork: 'xbx',
      works: ['xbx'],
      name: '克罗斯',
      roleLabel: '默认主角',
      isMaleProtagonist: true,
      aliases: ['XBX-CHAR-CROSS-001', '克罗斯', 'cross'],
      pronoun: '男',
      age: 20,
      appearance: '身形矫健的年轻人类外观，着 BLADE 新兵战术作战服，神情冷静专注。',
      personality: '沉着果断、行动力强、适应力极高；虽失去坠毁前记忆，但在异星米拉的危机中始终可靠。',
      raceOrigin: '白鲸号坠毁幸存者 / BLADE 新晋队员',
      languageAndAddress: '通用语；言语干练务实，自称“我”',
      originSummary: '在行星米拉星落盆地的救生舱中被艾尔玛唤醒的失忆幸存者，随后加入新洛杉矶的 BLADE 组织。',
      openingByWork: Object.freeze({
        xbx: Object.freeze({
          chapter: 1,
          location: '米拉·原始大陆-星落盆地-坠毁区-白鲸残骸-救生舱唤醒点',
          scene: '暴雨冲刷着行星米拉的荒野，救生舱门在刺眼光芒中缓缓开启；失去坠毁前记忆的你睁开双眼，最先映入眼帘的是向你伸出手的艾尔玛。',
          abilities: Object.freeze([
            Object.freeze({ name: '本能战术适应力', summary: '虽失去坠毁前记忆，身体仍保留出色的枪械射击、近战格斗与危机应变本能', limits: '刚从休眠苏醒，对行星米拉与新洛杉矶尚一无所知' }),
          ]),
          items: Object.freeze([
            Object.freeze({ type: '武器', name: 'BLADE 制式突击步枪与战术刀', usage: '艾尔玛递来的基础自卫枪械与近身军刀', limits: '1 套；基础制式装备' }),
            Object.freeze({ type: '道具', name: '休眠舱通讯终端', usage: '用于定位与连接新洛杉矶通讯频道', limits: '1 台；基础配发' }),
          ]),
          relationships: Object.freeze([
            Object.freeze({ character: '艾尔玛（XBX-CHAR-ELMA-001）', affection: 45, trust: 56, present: true, relation: '唤醒自己的恩人与引路指挥官', info: '刚在星落盆地开启救生舱救出自己的 BLADE 王牌大佐，冷静可靠' }),
          ]),
        }),
      }),
    }),
    Object.freeze({
      id: 'XBX-CHAR-ELMA-001',
      primaryWork: 'xbx',
      works: ['xbx'],
      name: '艾尔玛',
      roleLabel: '女主',
      isMaleProtagonist: false,
      aliases: ['XBX-CHAR-ELMA-001', '艾尔玛', 'elma'],
      pronoun: '女',
      age: 29,
      appearance: '银白长发，青碧眼眸，小麦色肌肤，身高168cm，干练飒爽；着红白黑紧身 BLADE 指挥作战服，双腰配枪与双剑。',
      personality: '沉着冷静、洞察敏锐、极富领袖魅力，总在关键时刻稳住全局，心底藏着关乎人类存亡的重大秘密。',
      raceOrigin: '新洛杉矶 BLADE 特别行动组大佐',
      languageAndAddress: '通用语；言辞沉稳精准，自称“我”',
      originSummary: '负责领导搜索生命核心与开拓行星米拉的 BLADE 王牌指挥官。',
      openingByWork: Object.freeze({
        xbx: Object.freeze({
          chapter: 1,
          location: '米拉·原始大陆-星落盆地-坠毁区-白鲸残骸-求生营地',
          scene: '白鲸号坠毁两个月后的星落盆地荒野上，你正独自巡逻搜寻散落的救生舱，探测仪突然捕捉到一具完好无损的休眠舱微弱生命信号。',
          abilities: Object.freeze([
            Object.freeze({ name: '双枪双剑王牌战术', summary: '极高熟练度的双枪压制与双光刃突袭切换，兼备顶尖临场指挥力', limits: '面对大型异星原生物或舰队级火力仍需小队与机偶配合' }),
            Object.freeze({ name: '生命核心情报与机偶统筹', summary: '熟知白鲸号核心系统、机偶整备与深空生存策略', limits: '涉及真身与核心机密须按剧情谨慎保密' }),
          ]),
          items: Object.freeze([
            Object.freeze({ type: '武器', name: 'BLADE 定制双枪与双光刃', usage: '远近无缝切换的王牌指挥官专属武装', limits: '1 套；维护精良' }),
            Object.freeze({ type: '道具', name: '高精度生命舱探测终端', usage: '扫描米拉地表散落的救生舱与生命核心信号', limits: '1 台；BLADE 特制' }),
          ]),
          relationships: Object.freeze([
            Object.freeze({ character: '林（XBX-CHAR-LIN-001）', affection: 76, trust: 82, present: false, relation: '视若妹妹的天才机械师下属', info: '师友亲情羁绊；13岁机偶整备天才，特别仰慕艾尔玛' }),
            Object.freeze({ character: '范丹（XBX-CHAR-VANDHAM-001）', affection: 70, trust: 80, present: false, relation: '并肩作战的 BLADE 司令', info: '脾气火爆却绝对可靠的白鲸号老战友与直属上司' }),
            Object.freeze({ character: '纳吉（XBX-CHAR-NAGI-001）', affection: 72, trust: 84, present: false, relation: '深信不疑的国防长官旧识', info: '新洛杉矶国防负责人，知晓诸多地球撤离前后的关键内情' }),
            Object.freeze({ character: '道格（XBX-CHAR-DOUG-001）', affection: 68, trust: 78, present: false, relation: '长期默契配合的老搭档', info: '地球时期便一同执行任务的资深 BLADE 精英队员' }),
            Object.freeze({ character: '伊琳娜（XBX-CHAR-IRINA-001）', affection: 70, trust: 78, present: false, relation: '忠诚干练的直属战友', info: '极其敬仰艾尔玛的 BLADE 斥候队长' }),
          ]),
        }),
      }),
    }),
    Object.freeze({
      id: 'TORNA-CHAR-LORA-001',
      primaryWork: 'torna',
      works: ['torna'],
      name: '劳拉',
      roleLabel: '女主',
      isMaleProtagonist: false,
      aliases: ['TORNA-CHAR-LORA-001', 'XB2-CHAR-LORA-001', '劳拉', '罗拉', 'lora'],
      pronoun: '女',
      age: 27,
      appearance: '棕色微乱长发脑后轻束，琥珀色眼眸，身高169cm，身姿矫健灵活；着白甲束腰短衣与红褶短裙，手持长鞭织绳与格斗护腕。',
      personality: '坚韧温暖、豁达重情、毫不把异刃当工具；与真、霞、米哈伊尔如同真正的一家人，在乱世中温柔而倔强。',
      raceOrigin: '伊拉佣兵 / 真的御刃者',
      languageAndAddress: '通用语；语气亲切爽利，自称“我”',
      originSummary: '自幼在动荡中与真共鸣并相依为命的伊拉佣兵少女，与真、霞和收养的米哈伊尔一同在阿尔特斯各地行侠谋生。',
      openingByWork: Object.freeze({
        torna: Object.freeze({
          chapter: 1,
          location: '阿拉斯·伊拉王国-伊拉王国森林-边境林道-灭灾后营地-救援集结点',
          scene: '灭灾席卷后的伊拉边境林道硝烟未散，你与真在林间营地安顿好收留的少年米哈伊尔，收紧长鞭准备启程前往费尔特利村寻找母亲的下落。',
          abilities: Object.freeze([
            Object.freeze({ name: '编织长鞭与近身格斗连携', summary: '中距离灵活控场与快速体术切换，与真之间具备近乎完美的无缝切换默契', limits: '依赖体能与御刃者同步节奏' }),
            Object.freeze({ name: '伊拉佣兵野外统筹', summary: '熟悉乱世行军、营地照料与保护同行家人', limits: '资金拮据，需靠佣兵委托维生' }),
          ]),
          items: Object.freeze([
            Object.freeze({ type: '武器', name: '编织战斗长鞭与格斗护腕', usage: '劳拉惯用的中近距牵制与格斗武装', limits: '1 套；随身佩戴' }),
            Object.freeze({ type: '道具', name: '亲手缝制的护身饰布', usage: '凝聚家人心意的随身纪念物', limits: '1 件；贴身珍藏' }),
          ]),
          relationships: Object.freeze([
            Object.freeze({ character: '真（TORNA-CHAR-JIN-001）', affection: 92, trust: 96, present: true, relation: '十七年相依为命的最重要家人与异刃', info: '十岁意外共鸣以来彼此毫无主仆隔阂的灵魂依靠，厨艺极佳的温和剑士' }),
            Object.freeze({ character: '霞（TORNA-CHAR-HAZE-001）', affection: 86, trust: 92, present: true, relation: '如亲姐妹般亲密的异刃家人', info: '劳拉的另一位风属性异刃，温柔细心，擅长以太压制与治愈' }),
            Object.freeze({ character: '米哈伊尔（TORNA-CHAR-MIKHAIL-001）', affection: 82, trust: 80, present: true, relation: '在波顿村收留的孩子', info: '十二岁，从埃斯塔姆被卖到波顿村。村子遭人类劫掠焚毁后，跟随劳拉和真同行' }),
          ]),
        }),
      }),
    }),
    Object.freeze({
      id: 'TORNA-CHAR-ADDAM-001',
      primaryWork: 'torna',
      works: ['torna'],
      name: '阿德尔',
      roleLabel: '男主',
      isMaleProtagonist: true,
      aliases: ['TORNA-CHAR-ADDAM-001', '阿德尔', 'addam'],
      pronoun: '男',
      age: 35,
      appearance: '深棕短发微卷，灰蓝眼眸，身高190cm，高大挺拔；着白金蓝配色伊拉王族长袍护甲，腰悬长剑，神态豪爽大气。',
      personality: '宽厚爽朗、机智亲民、极具担当；作为伊拉王族却毫无架子，但内心对天之圣杯光的毁灭潜能心怀敬畏。',
      raceOrigin: '伊拉王族 / 抗灭民兵领袖 / 光的御刃者',
      languageAndAddress: '通用语；语气豁达幽默，自称“我”',
      originSummary: '唤醒天之圣杯光并组建伊拉民兵团对抗灭灾的传奇王族，与莫尔·阿尔丹皇帝雨果是莫逆之交。',
      openingByWork: Object.freeze({
        torna: Object.freeze({
          chapter: 3,
          location: '阿拉斯·伊拉王国-阿莱塔-王都近郊-训练场-阿德尔与光会合地',
          scene: '阿莱塔王都近郊的演武场战旗猎猎，你与天之圣杯光正在整编抗灭民兵团，斥候传来劳拉、真一行与莫尔·阿尔丹皇帝雨果即将前来汇合的消息。',
          abilities: Object.freeze([
            Object.freeze({ name: '伊拉王族剑术与民兵统帅', summary: '大开大合的王族剑法与出色凝聚力，深受伊拉平民与民兵爱戴', limits: '常须在王室政治掣肘与前线救援间权衡' }),
            Object.freeze({ name: '天之圣杯御刃协同', summary: '可与光共鸣引动强大光以太迎战灭灾', limits: '内心敬畏光之力失控，极力把握解放尺度' }),
          ]),
          items: Object.freeze([
            Object.freeze({ type: '武器', name: '伊拉王族长剑', usage: '配合圣杯协同或独自迎敌的精锻长剑', limits: '1 把；随身佩剑' }),
            Object.freeze({ type: '道具', name: '抗灭民兵团令旗与行军图', usage: '调度各地民兵防线与救援路线', limits: '1 套；指挥随身物' }),
          ]),
          relationships: Object.freeze([
            Object.freeze({ character: '光（TORNA-CHAR-MYTHRA-001）', affection: 70, trust: 76, present: true, relation: '契约御刃伙伴', info: '由自己唤醒的天之圣杯，常爱拌嘴耍脾气但彼此在战场上托付后背' }),
            Object.freeze({ character: '雨果（TORNA-CHAR-HUGO-001）', affection: 86, trust: 92, present: false, relation: '童年相交的莫逆挚友', info: '莫尔·阿尔丹年轻皇帝，童年曾被阿德尔所救，如今率军驰援伊拉' }),
            Object.freeze({ character: '米诺斯（TORNA-CHAR-MINOTH-001）', affection: 62, trust: 70, present: false, relation: '彼此敬重的旧识盟友', info: '离开因多拉教廷的食人种剑士，在灭灾中暗中相助' }),
            Object.freeze({ character: '阿祖尔达（TORNA-CHAR-AZURDA-001）', affection: 66, trust: 76, present: true, relation: '信赖的巨神兽盟友', info: '成熟期巨神兽，协助民兵团运送与侦察' }),
            Object.freeze({ character: '泽塔尔（TORNA-CHAR-ZETTAR-001）', affection: -35, trust: 8, present: false, relation: '心怀嫉妒的王叔政敌', info: '因未能与光共鸣而对阿德尔充满妒忌，常在朝堂掣肘民兵行动' }),
          ]),
        }),
      }),
    }),
    Object.freeze({
      id: 'FR-CHAR-MATTHEW-001',
      primaryWork: 'fr',
      works: ['fr'],
      name: '马修',
      roleLabel: '男主',
      isMaleProtagonist: true,
      aliases: ['FR-CHAR-MATTHEW-001', '马修', 'matthew'],
      pronoun: '男',
      age: 22,
      appearance: '深黑偏棕长发半束，琥珀双眸，笑时微露标志性虎牙，身高175cm，精悍有力；着红棕无袖战甲背心与深色战裤，双手配衔尾蛇拳套。',
      personality: '热血赤诚、重情重义、先挥拳再讲理的直肠子；嘴上冲动但极其护短，一心找回妹妹娜艾尔与失散的都市幸存者。',
      raceOrigin: '都市幸存者 / 范达姆家后人（衔尾蛇拳手）',
      languageAndAddress: '通用语；嗓门洪亮直白接地气，自称“我”',
      originSummary: '在N袭击都市、爷爷冈多遇难后幸存的都市青年，与搭档 A 一同踏上寻找妹妹娜艾尔与族人的旅程。',
      openingByWork: Object.freeze({
        fr: Object.freeze({
          chapter: 1,
          location: '艾欧尼翁·森特欧姆尼亚-殖民地9-解放者营地-都市难民前线-马修与A会合区',
          scene: '都市惨案后的森特欧姆尼亚荒野夜雾弥漫，你紧握衔尾蛇拳套，与冷静寡言的搭档 A 并肩搜寻妹妹娜艾尔与失散的都市幸存者。',
          abilities: Object.freeze([
            Object.freeze({ name: '衔尾蛇拳套爆发格斗', summary: '以范达姆家拳法催动拳套内的衔尾蛇之力打出高威近战重击，可击碎殖民地命火之钟', limits: '直来直往容易上头，需要搭档提醒战术风险' }),
            Object.freeze({ name: '荒野搜救与强韧体魄', summary: '充沛耐力与过人抗击打能力，擅长在黑雾荒野护送难民', limits: '面对高阶摩比斯或阿尔法仍须依靠同伴配合' }),
          ]),
          items: Object.freeze([
            Object.freeze({ type: '武器', name: '衔尾蛇能量拳套', usage: '爷爷冈多传承的范达姆家核心拳套武装', limits: '1 对；随身佩戴' }),
            Object.freeze({ type: '道具', name: '都市旧徽记与便携干粮', usage: '辨认失散都市幸存者与维持荒野行军', limits: '1 份；随身携带' }),
          ]),
          relationships: Object.freeze([
            Object.freeze({ character: 'A（FR-CHAR-A-001）', affection: 70, trust: 84, present: true, relation: '生死托付的冷静搭档', info: '在都市废墟救下重伤的马修后结伴同行，嘴毒冷静却总能稳住马修的冲动' }),
            Object.freeze({ character: '娜艾尔（FR-CHAR-NAEL-001）', affection: 90, trust: 90, present: false, relation: '失散中的亲妹妹', info: '兄妹亲情羁绊；都市遭 N 袭击后下落不明，马修踏上旅途最深的牵挂' }),
          ]),
        }),
      }),
    }),
    Object.freeze({
      id: 'FR-CHAR-A-001',
      primaryWork: 'fr',
      works: ['fr'],
      name: 'A',
      roleLabel: '女主',
      isMaleProtagonist: false,
      aliases: ['FR-CHAR-A-001', 'a', '艾'],
      pronoun: '女',
      age: 20,
      appearance: '银白齐耳短发，左耳戴红晶耳饰，冷冽青眸，身高167cm，清瘦修长；着灰白黑高领修身风衣式作战服，腰佩赤红单刃长剑。',
      personality: '冷静通透、言简意赅、带一丝不动声色的冷幽默；总能在冲动失控时点破要害，珍视生命自由选择的可能。',
      raceOrigin: '翁托斯意识分离出的良心与观测者',
      languageAndAddress: '通用语；语调平淡干脆、口头禅“真让人头疼”，自称“我”',
      originSummary: '旧都市遇袭时从阿尔法分离，承继了阿尔维斯的记忆与良知。眼下正陪马修寻找幸存者。',
      openingByWork: Object.freeze({
        fr: Object.freeze({
          chapter: 1,
          location: '艾欧尼翁·森特欧姆尼亚-殖民地9-解放者营地-都市难民前线-马修与A会合区',
          scene: '起源异变后的森特欧姆尼亚荒野黑雾涌动，你手按赤红长剑冷静观察远处逼近的摩比斯异象，顺手拉住随时要冲出去挥拳的马修，继续追查都市幸存者的踪迹。',
          abilities: Object.freeze([
            Object.freeze({ name: '先知视野与精准剑术', summary: '敏锐捕捉空间异常、黑雾波动与因果先机，单刃剑技精准干练', limits: '仅保留翁托斯良心与部分观测权，无法单人强行重置起源' }),
            Object.freeze({ name: '以太治愈与起源解析', summary: '提供稳定战地治疗并解读记忆空间与阿尔法的异变规则', limits: '不可违背自由意志替同伴代做选择' }),
          ]),
          items: Object.freeze([
            Object.freeze({ type: '武器', name: '赤红单刃长剑', usage: '精准格挡、斩击与引导以太治愈术的专属配剑', limits: '1 把；随身携带' }),
            Object.freeze({ type: '道具', name: '左耳红晶耳饰', usage: '与翁托斯本源共鸣的核心结晶碎片', limits: '1 枚；贴身佩戴' }),
          ]),
          relationships: Object.freeze([
            Object.freeze({ character: '马修（FR-CHAR-MATTHEW-001）', affection: 70, trust: 84, present: true, relation: '冲动赤诚的并肩搭档', info: '在都市惨案后救下的范达姆家青年，嘴上常说头疼却极欣赏他的自由意志' }),
            Object.freeze({ character: '修尔克（FR-CHAR-SHULK-001）', affection: 66, trust: 78, present: false, relation: '理解旧世界渊源的解放者导师', info: '知晓阿尔维斯旧日羁绊的旧时代英雄，尊重 A 的独立人格' }),
            Object.freeze({ character: '莱克斯（FR-CHAR-REX-001）', affection: 62, trust: 74, present: false, relation: '爽朗可靠的解放者联合领袖', info: '与修尔克并肩守望殖民地9的旧时代英雄，认可 A 站在自由生命一侧的选择' }),
          ]),
        }),
      }),
    }),
  ]);

  function protagonistOpeningDefaults(preset, workId = '') {
    if (!preset) return null;
    const resolvedWork = WORKS[workId] ? workId : preset.primaryWork;
    const byWork = preset.openingByWork?.[resolvedWork]
      || preset.openingByWork?.[preset.primaryWork]
      || null;
    if (!byWork) return null;
    const maxChapter = workChapters(resolvedWork).length;
    const chapter = Math.max(1, Math.min(maxChapter, Number(byWork.chapter) || 1));
    return {
      workId: resolvedWork,
      chapter,
      location: safeText(byWork.location).trim() || chapterDefaultLocation(resolvedWork, chapter),
      scene: safeText(byWork.scene).trim(),
      abilities: Array.isArray(byWork.abilities) ? byWork.abilities.map(item => ({ ...item })) : [],
      items: Array.isArray(byWork.items) ? byWork.items.map(item => ({ ...item })) : [],
      relationships: Array.isArray(byWork.relationships) ? byWork.relationships.map(item => ({ ...item })) : [],
    };
  }

  const PRESET_OPENING_LOCATIONS = new Set(
    PLAYABLE_PROTAGONISTS.flatMap(item => Object.values(item.openingByWork || {}).map(entry => safeText(entry?.location).trim())).filter(Boolean),
  );
  const PRESET_OPENING_SCENES = new Set(
    PLAYABLE_PROTAGONISTS.flatMap(item => Object.values(item.openingByWork || {}).map(entry => safeText(entry?.scene).trim())).filter(Boolean),
  );

  const ALL_MALE_PROTAGONIST_NAMES = Object.freeze([
    'XB1-CHAR-SHULK-001', 'FR-CHAR-SHULK-001', '修尔克', '舒尔克', 'shulk',
    'XB2-CHAR-REX-001', 'FR-CHAR-REX-001', '莱克斯', '雷克斯', 'rex',
    'XB3-CHAR-NOAH-001', '诺亚', 'noah',
    'XBX-CHAR-CROSS-001', '克罗斯', 'cross',
    'TORNA-CHAR-ADDAM-001', '阿德尔', 'addam',
    'FR-CHAR-MATTHEW-001', '马修', 'matthew',
  ]);

  const ORIGINAL_PROTAGONIST_IDENTITIES = Object.freeze({
    xb1: Object.freeze(['XB1-CHAR-SHULK-001', '修尔克', '舒尔克']),
    xb2: Object.freeze(['XB2-CHAR-REX-001', '莱克斯', '雷克斯']),
    xb3: Object.freeze(['XB3-CHAR-NOAH-001', '诺亚']),
    xbx: Object.freeze(['XBX-CHAR-CROSS-001', 'Cross', '克罗斯']),
    torna: Object.freeze(['TORNA-CHAR-ADDAM-001', '阿德尔']),
    fc: Object.freeze(['XB1-CHAR-SHULK-001', 'FC-CHAR-SHULK-001', '修尔克', '舒尔克']),
    fr: Object.freeze(['FR-CHAR-MATTHEW-001', '马修']),
  });

  function playableProtagonistById(id) {
    const key = safeText(id).trim();
    if (!key) return null;
    return PLAYABLE_PROTAGONISTS.find(item => item.id === key) || null;
  }

  function playableProtagonistByName(name, workId = '') {
    const lower = safeText(name).trim().toLowerCase();
    if (!lower) return null;
    const inWork = PLAYABLE_PROTAGONISTS.find(
      item => (!workId || item.works.includes(workId))
        && item.aliases.some(alias => alias.toLowerCase() === lower),
    );
    if (inWork) return inWork;
    return PLAYABLE_PROTAGONISTS.find(
      item => item.aliases.some(alias => alias.toLowerCase() === lower),
    ) || null;
  }

  function defaultPlayedProtagonistForWork(workId) {
    const resolved = WORKS[workId] ? workId : DEFAULT_WORK_ID;
    return PLAYABLE_PROTAGONISTS.find(item => item.works.includes(resolved)) || PLAYABLE_PROTAGONISTS[0];
  }

  function deriveIdentityFlowMode(flow = {}) {
    const explicit = safeText(flow?.protagonistMode).trim();
    if (['replace', 'play_original', 'coexist', 'absent'].includes(explicit)) return explicit;
    if (flow?.protagonistExists === 'no') return 'absent';
    if (flow?.replaceAllProtagonists === 'no') return 'coexist';
    return 'replace';
  }

  function isOriginalProtagonistIdentity(workId, name, worldline = {}) {
    const mode = safeText(worldline.原著主角处理模式).trim();
    if (mode === '扮演原著主角') return true;
    if (worldline.是否是原著主角 === true) return true;
    if (mode === '不存在' || mode === '存在且顶替') return false;
    const normalizedName = safeText(name).trim().toLowerCase();
    if (!normalizedName) return false;
    return (ORIGINAL_PROTAGONIST_IDENTITIES[workId] ?? [])
      .some(identity => safeText(identity).trim().toLowerCase() === normalizedName);
  }

  function cloneMvuData(value) {
    try {
      return JSON.parse(JSON.stringify(value));
    } catch {
      return value;
    }
  }

  function liveContext() {
    try {
      return HOST.SillyTavern?.getContext?.() ?? ctx;
    } catch {
      return ctx;
    }
  }

  let statusChatEpoch = 0;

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

  async function writeHostMvuData(data, option = {}) {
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
    context?.saveChatDebounced?.();
    await context?.saveChat?.();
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
        try {
          if (nativeReplace) await nativeReplace(data, option);
        } catch {
          // A failed native write can only fall back to the original host slot.
        }
        assertCurrent();
        await writeHostMvuData(data, option);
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
    return mvu;
  }

  function ensureStyles() {
    const existing = DOC.getElementById('xbw-opening-style');
    if (existing) {
      if (existing.textContent !== OPENING_CSS) existing.textContent = OPENING_CSS;
      return;
    }
    const style = DOC.createElement('style');
    style.id = 'xbw-opening-style';
    style.textContent = OPENING_CSS;
    DOC.head.append(style);
  }

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function uiEl(tag, className = '', text = '') {
    const node = DOC.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function uiSvg(tag, attrs = {}, children = []) {
    const node = typeof DOC.createElementNS === 'function' ? DOC.createElementNS(SVG_NS, tag) : DOC.createElement(tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value)));
    children.forEach(child => node.append(child));
    return node;
  }

  const EMBLEM_FALLBACK_SHAPES = Object.freeze({
    xb1: [['polygon', { points: '32,12 40,32 32,52 24,32' }], ['line', { x1: 32, y1: 8, x2: 32, y2: 56 }]],
    xb2: [['polygon', { points: '32,14 46,32 32,50 18,32' }], ['polygon', { points: '32,22 39,32 32,42 25,32', fill: 'currentColor', 'fill-opacity': '.35' }]],
    xb3: [['circle', { cx: 25, cy: 32, r: 9 }], ['circle', { cx: 39, cy: 32, r: 9 }]],
    xbx: [['polygon', { points: '32,12 36,28 52,32 36,36 32,52 28,36 12,32 28,28' }]],
    torna: [['circle', { cx: 32, cy: 32, r: 12 }], ['polygon', { points: '32,16 38,32 32,48 26,32' }]],
    fc: [['polygon', { points: '26,16 38,32 26,48 14,32' }], ['polygon', { points: '38,16 50,32 38,48 26,32' }]],
    fr: [['polygon', { points: '32,14 49,44 15,44' }], ['line', { x1: 32, y1: 14, x2: 32, y2: 44 }]],
    hub: [['polygon', { points: '32,14 47,23 47,41 32,50 17,41 17,23' }], ['circle', { cx: 32, cy: 32, r: 6, fill: 'currentColor', 'fill-opacity': '.5' }]],
  });

  function buildEmblemFallbackSvg(key) {
    const shapes = EMBLEM_FALLBACK_SHAPES[key] || EMBLEM_FALLBACK_SHAPES.hub;
    return uiSvg('svg', { viewBox: '0 0 64 64', 'aria-hidden': 'true', focusable: 'false' }, [
      uiSvg('polygon', { points: '32,3 57,17.5 57,46.5 32,61 7,46.5 7,17.5', fill: 'rgba(8,10,18,.82)', stroke: 'currentColor', 'stroke-width': 2 }),
      uiSvg('polygon', { points: '32,9 52,20.5 52,43.5 32,55 12,43.5 12,20.5', fill: 'none', stroke: 'currentColor', 'stroke-opacity': '.35', 'stroke-width': 1 }),
      ...shapes.map(([tag, attrs]) => uiSvg(tag, { fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linejoin': 'round', ...attrs })),
    ]);
  }

  function sanitizeOpeningAssetUrl(value) {
    const text = safeText(value).trim();
    if (!text) return '';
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

  function resolveMediaCacheUrl(src) {
    const clean = sanitizeOpeningAssetUrl(src);
    if (!clean) return '';
    try {
      const cached = HOST.__XBW_MEDIA_CACHE__?.getSyncUrl?.(clean);
      if (cached) return sanitizeOpeningAssetUrl(cached) || clean;
    } catch {}
    return clean;
  }

  function buildUiImage(src, { alt = '', eager = false, once = true, onFail = null } = {}) {
    const img = DOC.createElement('img');
    img.alt = alt;
    img.decoding = 'async';
    img.loading = eager ? 'eager' : 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.draggable = false;
    img.addEventListener('error', () => {
      if (typeof onFail === 'function') onFail(img);
      else img.remove();
    }, { once });
    const resolved = resolveMediaCacheUrl(src);
    if (resolved) img.src = resolved;
    return img;
  }

  function buildWorkEmblem(key, className) {
    const holder = uiEl('span', className);
    holder.setAttribute('aria-hidden', 'true');
    const src = XBW_UI_ASSETS.emblems[key] || '';
    if (!src) {
      holder.append(buildEmblemFallbackSvg(key));
      return holder;
    }
    holder.append(buildUiImage(src, { onFail: img => img.replaceWith(buildEmblemFallbackSvg(key)) }));
    return holder;
  }

  function buildOpeningShell(root) {
    const shell = uiEl('div', 'xbw-shell');
    const header = uiEl('header', 'xbw-header');
    const heroArt = uiEl('div', 'xbw-hero-art');
    heroArt.setAttribute('aria-hidden', 'true');
    const heroImg = buildUiImage(XBW_UI_ASSETS.banners[DEFAULT_WORK_ID], {
      eager: true,
      once: false,
      onFail: img => { img.hidden = true; },
    });
    heroImg.dataset.src = XBW_UI_ASSETS.banners[DEFAULT_WORK_ID];
    heroArt.append(heroImg);

    const main = uiEl('div', 'xbw-header-main');
    const chip = (label, id, value, extraClass = '') => {
      const box = uiEl('div', `xbw-summary-chip${extraClass ? ` ${extraClass}` : ''}`);
      const strong = uiEl('strong', '', value);
      strong.id = id;
      box.append(uiEl('span', '', label), strong);
      return box;
    };
    const ribbon = uiEl('div', 'xbw-summary-ribbon');
    ribbon.append(
      chip('作品', 'xbw-chip-work', '异度之刃2'),
      chip('世界线', 'xbw-chip-mode', '顶替原著男主', 'is-emerald'),
      chip('起点', 'xbw-chip-chapter', '第一章 相遇'),
    );
    main.append(
      uiEl('div', 'xbw-eyebrow', `XENOBLADE WORLD · ${BUILD}`),
      uiEl('h2', '', '创建你的唯一身份'),
      uiEl('p', '', '选择主线或自由模式，再决定从哪部作品出发。确认后可以编辑开场，需手动发送。'),
      ribbon,
    );
    const closeButton = uiEl('button', 'xbw-button xbw-close', '关闭');
    closeButton.type = 'button';
    closeButton.id = 'xbw-close';
    header.append(heroArt, buildWorkEmblem('hub', 'xbw-hero-emblem'), main, closeButton);

    const dependency = uiEl('div', 'xbw-dependency');
    dependency.id = 'xbw-dependency-status';
    dependency.hidden = true;
    dependency.setAttribute('aria-hidden', 'true');
    const body = uiEl('main', 'xbw-body');

    const footer = uiEl('footer', 'xbw-footer');
    const status = uiEl('div', 'xbw-note', '档案只保存在当前浏览器缓存中；导入档案只恢复初始配置并开新局。');
    status.id = 'xbw-status';
    status.setAttribute('aria-live', 'polite');
    const actions = uiEl('div', 'xbw-footer-actions');
    const previewButton = uiEl('button', 'xbw-button xbw-secondary', '刷新预览');
    previewButton.type = 'button';
    previewButton.id = 'xbw-preview';
    const confirmButton = uiEl('button', 'xbw-button xbw-primary', '确认并注入输入栏');
    confirmButton.type = 'button';
    confirmButton.id = 'xbw-confirm';
    actions.append(previewButton, confirmButton);
    footer.append(status, actions);
    shell.append(header, dependency, body, footer);

    const previewBox = uiEl('textarea', 'xbw-preview-box');
    previewBox.id = 'xbw-preview-box';
    previewBox.readOnly = true;
    previewBox.hidden = true;
    root.replaceChildren(shell, previewBox);
  }

  function workRegionLabel(workId) {
    const firstLocation = safeText(workChapters(workId)[0]?.[1]);
    return firstLocation.split('-')[0].split('·')[0].trim();
  }

  function syncWorkTheme(root) {
    if (!root) return;
    const select = $(root, '#xbw-opening-work');
    const workId = WORKS[select?.value] ? select.value : DEFAULT_WORK_ID;
    if (root.dataset.xbwWork !== workId) root.dataset.xbwWork = workId;
    $$(root, '.xbw-work-card').forEach(card => {
      const active = card.dataset.work === workId;
      card.setAttribute('aria-checked', active ? 'true' : 'false');
      card.tabIndex = active ? 0 : -1;
    });
    const heroImg = $(root, '.xbw-hero-art img');
    const banner = XBW_UI_ASSETS.banners[workId] || '';
    if (heroImg && banner && heroImg.dataset.src !== banner) {
      heroImg.dataset.src = banner;
      heroImg.hidden = false;
      heroImg.src = banner;
    }
  }

  function addWorkGallery(root, workSelect) {
    const gallery = uiEl('div', 'xbw-work-gallery');
    gallery.setAttribute('role', 'radiogroup');
    gallery.setAttribute('aria-label', '选择作品');
    const canTilt = () => {
      try {
        return HOST.matchMedia?.('(hover: hover) and (pointer: fine) and (min-width: 681px) and (prefers-reduced-motion: no-preference)')?.matches === true;
      } catch {
        return false;
      }
    };
    const nextFrame = typeof HOST.requestAnimationFrame === 'function'
      ? fn => HOST.requestAnimationFrame(fn)
      : fn => HOST.setTimeout(fn, 16);
    const clamp01 = value => Math.max(0, Math.min(1, value));
    const selectWork = (workId, { focus = false } = {}) => {
      if (!WORKS[workId]) return;
      if (workSelect.value !== workId) {
        workSelect.value = workId;
        workSelect.dispatchEvent(new HOST.Event('change', { bubbles: true }));
      }
      syncWorkTheme(root);
      if (focus) gallery.querySelector(`.xbw-work-card[data-work="${workId}"]`)?.focus();
    };

    Object.values(WORKS).forEach(config => {
      const card = uiEl('button', 'xbw-work-card');
      card.type = 'button';
      card.dataset.work = config.id;
      card.setAttribute('role', 'radio');
      card.setAttribute('aria-checked', 'false');
      card.tabIndex = -1;

      const frame = uiEl('span', 'xbw-wc-frame');
      frame.setAttribute('aria-hidden', 'true');
      const banner = XBW_UI_ASSETS.banners[config.id];
      if (banner) frame.append(buildUiImage(banner));
      const text = uiEl('span', 'xbw-wc-text');
      text.append(uiEl('strong', 'xbw-wc-name', config.name), uiEl('small', 'xbw-wc-region', workRegionLabel(config.id)));
      const sheen = uiEl('span', 'xbw-wc-sheen');
      sheen.setAttribute('aria-hidden', 'true');
      card.append(frame, buildWorkEmblem(config.id, 'xbw-wc-emblem'), uiEl('span', 'xbw-wc-badge', `${config.chapters.length} 章`), text, sheen);
      card.addEventListener('click', () => selectWork(config.id));

      let pending = null;
      let scheduled = false;
      let tilting = false;
      const applyTilt = () => {
        scheduled = false;
        if (!pending) return;
        const { px, py } = pending;
        card.style.setProperty('--rx', `${((0.5 - py) * 14).toFixed(2)}deg`);
        card.style.setProperty('--ry', `${((px - 0.5) * 14).toFixed(2)}deg`);
        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      };
      card.addEventListener('pointerenter', event => {
        tilting = event.pointerType === 'mouse' && canTilt();
        card.classList.toggle('is-tilting', tilting);
      });
      card.addEventListener('pointermove', event => {
        if (!tilting) return;
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        pending = {
          px: clamp01((event.clientX - rect.left) / rect.width),
          py: clamp01((event.clientY - rect.top) / rect.height),
        };
        if (!scheduled) {
          scheduled = true;
          nextFrame(applyTilt);
        }
      });
      card.addEventListener('pointerleave', () => {
        tilting = false;
        pending = null;
        card.classList.remove('is-tilting');
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
        card.style.setProperty('--mx', '50%');
        card.style.setProperty('--my', '50%');
      });
      gallery.append(card);
    });

    gallery.addEventListener('keydown', event => {
      const ids = Object.keys(WORKS);
      const current = Math.max(0, ids.indexOf(workSelect.value));
      let next = -1;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (current + 1) % ids.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (current - 1 + ids.length) % ids.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = ids.length - 1;
      if (next < 0) return;
      event.preventDefault();
      event.stopPropagation();
      selectWork(ids[next], { focus: true });
    });
    workSelect.addEventListener('change', () => syncWorkTheme(root));
    return gallery;
  }

  function uid() {
    if (ctx?.uuidv4) return ctx.uuidv4();
    if (HOST.crypto?.randomUUID) return HOST.crypto.randomUUID();
    return `xbw-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function parseJson(value, fallback) {
    try {
      return JSON.parse(value);
    } catch {
      return fallback;
    }
  }

  function getStorage() {
    try {
      return HOST.localStorage;
    } catch {
      return null;
    }
  }

  function loadProfileStore() {
    const storage = getStorage();
    const parsed = parseJson(storage?.getItem(PROFILE_KEY) ?? '', null);
    if (!parsed || parsed.schemaVersion !== 1 || !Array.isArray(parsed.profiles)) {
      return { schemaVersion: 1, profiles: [] };
    }
    return parsed;
  }

  function saveProfileStore(store) {
    getStorage()?.setItem(PROFILE_KEY, JSON.stringify({
      schemaVersion: 1,
      profiles: store.profiles,
    }));
  }

  function loadSettings() {
    const parsed = parseJson(getStorage()?.getItem(SETTINGS_KEY) ?? '', null);
    return {
      schemaVersion: 1,
      selectedProfileId: parsed?.selectedProfileId ?? '',
      detailedCharacterLimit: Math.max(1, Math.min(8, Number(parsed?.detailedCharacterLimit) || 3)),
      lastCategory: parsed?.lastCategory ?? '全部',
    };
  }

  function saveSettings(settings) {
    getStorage()?.setItem(SETTINGS_KEY, JSON.stringify({
      schemaVersion: 1,
      selectedProfileId: settings.selectedProfileId ?? '',
      detailedCharacterLimit: Math.max(1, Math.min(8, Number(settings.detailedCharacterLimit) || 3)),
      lastCategory: settings.lastCategory ?? '全部',
    }));
  }

  function getDraftKey(profileId) {
    const chatId = safeText(ctx?.chatId || ctx?.getCurrentChatId?.() || 'current');
    return `${DRAFT_PREFIX}${chatId}:${safeText(profileId)}`;
  }

  function loadDraft(profileId) {
    if (!profileId) return null;
    const parsed = parseJson(getStorage()?.getItem(getDraftKey(profileId)) ?? '', null);
    if (!parsed || parsed.profileId !== profileId) return null;
    return normalizeProfile(parsed);
  }

  function saveDraft(profile) {
    if (!profile?.profileId) return;
    getStorage()?.setItem(getDraftKey(profile.profileId), JSON.stringify(profile));
  }

  function clearDraft(profileId) {
    if (profileId) getStorage()?.removeItem(getDraftKey(profileId));
  }

  function blankProfile() {
    const timestamp = nowIso();
    return {
      schemaVersion: 1,
      profileId: uid(),
      profileName: '新角色档案',
      createdAt: timestamp,
      updatedAt: timestamp,
      identityFlow: {
        protagonistMode: 'replace',
        playedProtagonistId: '',
        protagonistExists: 'yes',
        replaceAllProtagonists: 'yes',
        originalEventBearer: 'player',
      },
      identity: {
        name: '',
        pronoun: '男',
        age: 18,
        appearance: '',
        personality: '',
        raceOrigin: '',
        languageAndAddress: '',
        originType: '原作世界本地人',
      },
      origin: {
        summary: '',
      },
      opening: {
        mode: 'main',
        workId: 'xb2',
        work: '异度之刃2',
        version: '异度之刃2 / 1.0',
        chapter: 1,
        chapterName: chapterLabel('xb2', 1),
        location: '',
        timePoint: '',
        customScene: '',
      },
      generationSettings: {
        detailedCharacterLimit: 3,
      },
      abilities: [],
      items: [],
      relationships: [],
      guestSelections: defaultGuestSelections(),
      lastBuild: {
        structuredSummary: '',
        openingText: '',
      },
    };
  }

  function defaultGuestSelections(workId = DEFAULT_WORK_ID) {
    const reg = getGuestRegistryMap();
    const defaultReason = DEFAULT_GUEST_MEETING;
    const out = {};
    Object.values(reg).forEach(entry => {
      if (!entry?.id) return;
      out[entry.id] = {
        mode: 'pool_only',
        initialForm: entry.defaultFormId || Object.keys(entry.forms || {})[0] || 'cartethyia',
        affection: clampGuestPercent(entry.starterDefaults?.affection, 20),
        trust: clampGuestPercent(entry.starterDefaults?.trust, 30),
        relation: safeText(entry.starterDefaults?.relation).trim() || '异界初遇的同行旅伴',
        meetReason: defaultReason,
        ...(entry.defaultOriginTime ? { originTime: entry.defaultOriginTime } : {}),
      };
    });
    return out;
  }

  function normalizeGuestSelections(raw, workId = DEFAULT_WORK_ID) {
    const reg = getGuestRegistryMap();
    const base = defaultGuestSelections(workId);
    const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    Object.keys(base).forEach(guestId => {
      const entry = reg[guestId];
      const item = src[guestId];
      if (!item || typeof item !== 'object') return;
      const mode = GUEST_MODES.includes(item.mode) ? item.mode : 'pool_only';
      const validForms = Object.keys(entry?.forms || {});
      const rawForm = safeText(item.initialForm).trim().toLowerCase();
      const matchedForm = validForms.find(fid => (
        fid.toLowerCase() === rawForm || safeText(entry.forms[fid]?.displayName).toLowerCase() === rawForm
      ));
      const cleanRelation = safeText(item.relation).trim();
      const cleanReason = guestMeeting(item.meetReason, arrivalValues(item));
      base[guestId] = {
        mode,
        initialForm: matchedForm || base[guestId].initialForm,
        affection: clampGuestPercent(item.affection, base[guestId].affection),
        trust: clampGuestPercent(item.trust, base[guestId].trust),
        relation: cleanRelation || base[guestId].relation,
        meetReason: cleanReason || base[guestId].meetReason,
        ...(entry?.defaultOriginTime ? { originTime: entry.defaultOriginTime } : {}),
        ...arrivalValues(item),
      };
    });
    return base;
  }

  function persistOpeningGuestMetadata(selections, workId = DEFAULT_WORK_ID) {
    const normalized = normalizeGuestSelections(selections, workId);
    const context = liveContext();
    const metadata = context?.chatMetadata ?? context?.chat_metadata;
    if (metadata && typeof metadata === 'object') {
      metadata[GUEST_CHAT_META_KEY] = normalized;
      context?.saveMetadataDebounced?.();
    }
    return normalized;
  }

  function guestModeLabel(mode) {
    if (mode === 'starter') return '开局同行';
    if (mode === 'disabled') return '本局不启用';
    return '仅入卡池与旅途邂逅';
  }

  function normalizeProfile(raw) {
    const base = blankProfile();
    if (!raw || typeof raw !== 'object' || raw.schemaVersion !== 1) return base;
    const rawOpening = raw.opening && typeof raw.opening === 'object' ? raw.opening : {};
    const workId = WORKS[rawOpening.workId] ? rawOpening.workId : inferWorkId(rawOpening.work);
    const config = workConfig(workId);
    const chapter = Math.max(1, Math.min(config.chapters.length, Number(rawOpening.chapter) || 1));
    const mergedFlow = { ...base.identityFlow, ...(raw.identityFlow ?? {}) };
    const free = rawOpening.mode === 'free';
    const requested = deriveIdentityFlowMode(mergedFlow);
    const protagonistMode = free && requested !== 'play_original' ? 'coexist' : requested;
    const playedPreset = playableProtagonistById(mergedFlow.playedProtagonistId)
      || (protagonistMode === 'play_original' ? defaultPlayedProtagonistForWork(workId) : null);
    return {
      ...base,
      ...raw,
      profileId: safeText(raw.profileId) || base.profileId,
      profileName: safeText(raw.profileName) || base.profileName,
      identityFlow: {
        ...mergedFlow,
        protagonistMode,
        playedProtagonistId: playedPreset?.id || '',
        protagonistExists: protagonistMode === 'absent' ? 'no' : 'yes',
        replaceAllProtagonists: protagonistMode === 'replace' ? 'yes' : 'no',
        originalEventBearer: ['player', 'other', 'none'].includes(mergedFlow.originalEventBearer)
          ? mergedFlow.originalEventBearer
          : 'player',
      },
      identity: { ...base.identity, ...(raw.identity ?? {}) },
      origin: { ...base.origin, ...(raw.origin ?? {}) },
      opening: {
        ...base.opening,
        ...rawOpening,
        mode: free ? 'free' : 'main',
        workId,
        work: config.name,
        version: config.version,
        chapter,
        chapterName: chapterLabel(workId, chapter),
      },
      generationSettings: { ...base.generationSettings, ...(raw.generationSettings ?? {}) },
      abilities: Array.isArray(raw.abilities) ? raw.abilities : [],
      items: Array.isArray(raw.items) ? raw.items : [],
      relationships: Array.isArray(raw.relationships) ? raw.relationships : [],
      guestSelections: normalizeGuestSelections(raw.guestSelections, workId),
      lastBuild: { ...base.lastBuild, ...(raw.lastBuild ?? {}) },
    };
  }

  function createSelect(name, values) {
    const select = DOC.createElement('select');
    select.name = name;
    values.forEach(([value, label]) => {
      const option = DOC.createElement('option');
      option.value = value;
      option.textContent = label;
      select.append(option);
    });
    return select;
  }

  function makeField(labelText, control, hint = '') {
    const label = DOC.createElement('label');
    label.className = 'xbw-field';
    if (control.tagName === 'TEXTAREA') label.className += ' xbw-field-wide';
    const title = DOC.createElement('span');
    title.className = 'xbw-label';
    title.textContent = labelText;
    label.append(title, control);
    if (hint) {
      const help = DOC.createElement('small');
      help.textContent = hint;
      label.append(help);
    }
    return label;
  }

  function input(name, type = 'text', value = '') {
    const element = DOC.createElement('input');
    element.name = name;
    element.type = type;
    element.value = value ?? '';
    return element;
  }

  function textarea(name, value = '', rows = 3) {
    const element = DOC.createElement('textarea');
    element.name = name;
    element.rows = rows;
    element.value = value ?? '';
    return element;
  }

  function setControlGuide(control, guide) {
    control.placeholder = guide;
    control.title = guide;
  }

  function option(value, label) {
    const button = DOC.createElement('button');
    button.type = 'button';
    button.className = 'xbw-button';
    button.dataset.value = value;
    button.textContent = label;
    return button;
  }

  function section(titleText, badgeText = '', variant = '') {
    const sectionEl = DOC.createElement('section');
    sectionEl.className = `xbw-section${variant ? ` xbw-section-${variant}` : ''}`;
    const heading = DOC.createElement('h3');
    if (badgeText) {
      const badge = DOC.createElement('span');
      badge.className = `xbw-step-badge${variant === 'profile' ? ' is-util' : ''}`;
      badge.textContent = badgeText;
      heading.append(badge);
    }
    const label = DOC.createElement('span');
    label.textContent = titleText;
    heading.append(label);
    sectionEl.append(heading);
    return sectionEl;
  }

  function addProfileActions(sectionEl) {
    const row = DOC.createElement('div');
    row.className = 'xbw-actions xbw-profile-actions';
    const select = createSelect('profile', []);
    select.id = 'xbw-profile-select';
    const buttons = [
      ['new', '新建'],
      ['save', '保存'],
      ['rename', '重命名'],
      ['delete', '删除'],
      ['import', '导入'],
      ['export', '导出当前'],
      ['backup', '备份全部'],
    ];
    row.append(select);
    buttons.forEach(([action, label]) => {
      const button = option(action, label);
      button.dataset.action = action;
      row.append(button);
    });
    sectionEl.append(row);
    const hiddenFile = DOC.createElement('input');
    hiddenFile.type = 'file';
    hiddenFile.accept = '.json,application/json';
    hiddenFile.hidden = true;
    hiddenFile.id = 'xbw-profile-import';
    sectionEl.append(hiddenFile);
    return { row, select, hiddenFile };
  }

  function addIdentityFlow(sectionEl) {
    const mode = createSelect('protagonistMode', [
      ['replace', '顶替原著主角（默认 · 原创身份上位，隐藏全作男主，保留女主）'],
      ['play_original', '扮演原著主角本人（直接演原作男/女主，自动隐藏同名 NPC）'],
      ['coexist', '原著主角共存（原创身份，不顶替，全作主角保留原位）'],
      ['absent', '原著主角不存在（全作男主不登场，保留女主）'],
    ]);
    const playedSelect = createSelect('playedProtagonistId', []);
    const applyPresetBtn = option('apply-protagonist-preset', '一键填入该角色设定');
    applyPresetBtn.id = 'xbw-apply-protagonist-preset';
    applyPresetBtn.className += ' xbw-secondary';
    const bearer = createSelect('originalEventBearer', [
      ['player', '由玩家承担'],
      ['other', '由其他原作角色承担'],
      ['none', '无人承担时不发生'],
    ]);
    mode.id = 'xbw-protagonist-mode';
    playedSelect.id = 'xbw-played-protagonist';
    bearer.id = 'xbw-event-bearer';

    const modeField = makeField('原著主角处理方式', mode);
    modeField.classList.add('xbw-field-wide');

    const playedRow = DOC.createElement('div');
    playedRow.className = 'xbw-played-row';
    playedRow.append(playedSelect, applyPresetBtn);
    const playedField = makeField('选择扮演的原著主角（男主与女主均可）', playedRow, '选定后会自动带入基础人设、登场章节/地点/场景、初始能力、装备及原作人际好感；也可点右侧按钮手动重置。');
    playedField.id = 'xbw-played-protagonist-field';
    playedField.classList.add('xbw-field-wide');

    const bearerField = makeField('原著关键事件由谁承担？', bearer);
    bearerField.id = 'xbw-event-bearer-field';
    bearerField.classList.add('xbw-field-wide');

    sectionEl.append(
      modeField,
      playedField,
      bearerField,
    );
    const note = DOC.createElement('p');
    note.className = 'xbw-note xbw-callout';
    note.id = 'xbw-protagonist-note';
    sectionEl.append(note);
    return { mode, playedSelect, applyPresetBtn, playedField, bearer, bearerField, note };
  }

  function addBasicFields(sectionEl) {
    const name = input('identity.name');
    const pronoun = createSelect('identity.pronoun', [
      ['男', '男'],
      ['女', '女'],
      ['其他', '其他'],
      ['不指定', '不指定'],
    ]);
    const age = input('identity.age', 'number', '18');
    const appearance = textarea('identity.appearance', '', 2);
    const personality = textarea('identity.personality', '', 2);
    const raceOrigin = input('identity.raceOrigin');
    const language = input('identity.languageAndAddress');
    setControlGuide(name, '例如：星火');
    setControlGuide(age, '填写数字，如 18');
    setControlGuide(appearance, '描述身高、发色、瞳色、体型、服装与标志性特征');
    setControlGuide(personality, '描述性格、说话方式、行为倾向、底线与在意的事');
    setControlGuide(raceOrigin, '如：人类、异刃、食人种、诺彭族，或写具体出身');
    setControlGuide(language, '如：通用语；他人称“你”，自称“我”');
    name.required = true;
    age.min = '0';
    age.max = '9999';
    sectionEl.append(
      makeField('姓名（必填）', name),
      makeField('性别与代词', pronoun),
      makeField('年龄或外观年龄', age),
      makeField('外貌', appearance),
      makeField('性格', personality),
      makeField('种族或出身', raceOrigin),
      makeField('语言、口音与称呼偏好', language),
    );
    return { name, pronoun, age, appearance, personality, raceOrigin, language };
  }

  function addOriginFields(sectionEl) {
    const originType = createSelect('identity.originType', [
      ['原作世界本地人', '原作世界本地人（默认）'],
      ['原著框架下的自设', '原著框架下的自设'],
      ['穿越者', '穿越者'],
      ['其他来历', '其他来历'],
    ]);
    const summary = textarea('origin.summary', '', 3);
    setControlGuide(summary, '说明为何出现在此世界、与原作世界的关联，以及可能被他人察觉的线索');
    sectionEl.append(
      makeField('身份来历', originType),
      makeField('来历补充', summary),
    );
    return { originType, summary };
  }

  const NATIVE_COMPANION_FALLBACKS = Object.freeze([
    ['XB1-CHAR-SHULK-001', '修尔克', 'xb1', '神剑莫纳德持有者'],
    ['XB1-CHAR-FIORA-001', '菲奥伦', 'xb1', '9号殖民地青梅竹马'],
    ['XB1-CHAR-REYN-001', '莱茵', 'xb1', '防卫队重盾死党'],
    ['XB1-CHAR-DUNBAN-001', '丹邦', 'xb1', '大剑溪谷英雄'],
    ['XB1-CHAR-SHARLA-001', '卡尔娜', 'xb1', '6号殖民地卫生兵'],
    ['XB1-CHAR-MELIA-001', '梅里亚', 'xb1', '皇都第一王女'],
    ['XB1-CHAR-RIKI-001', '力奇', 'xb1', '边境村传说勇者诺彭'],
    ['XB2-CHAR-REX-001', '莱克斯', 'xb2', '少年打捞员与天之圣杯御刃者'],
    ['XB2-CHAR-PYRA-001', '焰', 'xb2', '天之圣杯·炎'],
    ['XB2-CHAR-MYTHRA-001', '光', 'xb2', '天之圣杯·光'],
    ['XB2-CHAR-NIA-001', '尼娅', 'xb2', '古拉剑士与食刃种'],
    ['XB3-CHAR-NIA-001', '尼娅', 'xb3', '安格努斯女王'],
    ['XB2-CHAR-TORA-001', '托拉', 'xb2', '诺彭工程师与御刃者'],
    ['XB2-CHAR-POPPI-001', '花', 'xb2', '人工智能异刃'],
    ['XB2-CHAR-MORAG-001', '莫拉格', 'xb2', '莫尔·阿尔丹帝国特别执政官'],
    ['XB2-CHAR-ZEKE-001', '齐格', 'xb2', '洛修利亚王国王子'],
    ['XB2-CHAR-AZURDA-001', '阿祖尔达', 'xb2', '抚养莱克斯的巨神兽爷爷'],
    ['XB3-CHAR-NOAH-001', '诺亚', 'xb3', '科维斯送行者与衔尾蛇'],
    ['XB3-CHAR-MIO-001', '弥央', 'xb3', '安格努斯送行者与衔尾蛇'],
    ['XB3-CHAR-EUNIE-001', '优妮', 'xb3', '9号殖民地青梅竹马与医疗援护'],
    ['XB3-CHAR-TAION-001', '泰恩', 'xb3', '安格努斯冷静战术师'],
    ['XB3-CHAR-LANZ-001', '兰兹', 'xb3', '9号殖民地重剑守卫'],
    ['XB3-CHAR-SENA-001', '圣奈', 'xb3', '安格努斯战锤力量手'],
    ['XB3-CHAR-RIKU-001', '里克', 'xb3', '沉默靠谱的诺彭机械工'],
    ['XB3-CHAR-MANANA-001', '玛娜娜', 'xb3', '随行料理手诺彭'],
    ['XBX-CHAR-ELMA-001', '艾尔玛', 'xbx', 'BLADE先遣队队长'],
    ['XBX-CHAR-LIN-001', '琳', 'xbx', '天才机偶工程师'],
    ['XBX-CHAR-DOUG-001', '道格', 'xbx', '可靠资深BLADE战士'],
    ['XBX-CHAR-IRINA-001', '伊莉娜', 'xbx', '开拓者小队副手'],
    ['TORNA-CHAR-LORA-001', '劳拉', 'torna', '自由流御刃者'],
    ['TORNA-CHAR-JIN-001', '真', 'torna', '伊拉最强异刃'],
    ['TORNA-CHAR-ADDAM-001', '阿德尔', 'torna', '伊拉王族与天之圣杯御刃者'],
    ['TORNA-CHAR-MYTHRA-001', '光', 'torna', '伊拉时期天之圣杯'],
    ['TORNA-CHAR-HAZE-001', '霞', 'torna', '温婉优雅的伊拉异刃'],
    ['TORNA-CHAR-HUGO-001', '雨果', 'torna', '莫尔·阿尔丹年轻皇帝'],
    ['TORNA-CHAR-MIKHAIL-001', '米海尔', 'torna', '劳拉小队少年伙伴'],
    ['FC-CHAR-SHULK-001', '修尔克', 'fc', '重返皇都的以太工程师'],
    ['FC-CHAR-KINO-001', '奇诺', 'fc', '怀揣勇者梦想的诺彭少年'],
    ['FC-CHAR-NENE-001', '妮妮', 'fc', '细腻能干的诺彭少女'],
    ['FR-CHAR-MATTHEW-001', '马修', 'fr', '都市解放者衔尾蛇拳手'],
    ['FR-CHAR-A-001', 'A', 'fr', '冷静先知观测者'],
    ['FR-CHAR-GLIMMER-001', '火光', 'fr', '安格努斯火系医疗琴手'],
    ['FR-CHAR-NIKOL-001', '尼克尔', 'fr', '科维斯天才机械工程师'],
    ['FR-CHAR-SHULK-001', '修尔克', 'fr', '解放者联合导师'],
    ['FR-CHAR-REX-001', '莱克斯', 'fr', '解放者联合双剑领袖'],
  ]);

  const NATIVE_REASON_PRESETS = Object.freeze([
    Object.freeze({
      id: 'old_mate',
      label: '同村/同队旧识',
      text: '同村或同队并肩生活多年、彼此知根知底的旧识同伴。',
    }),
    Object.freeze({
      id: 'road_meet',
      label: '旅途偶遇结伴',
      text: '在旅途营地或城镇途中意外相逢，因目标一致而结伴同行。',
    }),
    Object.freeze({
      id: 'crisis_aid',
      label: '危难之际相助',
      text: '先前遭遇突袭危机之际彼此出手援护脱险，由此建立起信任与羁绊。',
    }),
    Object.freeze({
      id: 'escort_pact',
      label: '受托护送同行',
      text: '因共同肩负重要委托与护送之约而结伴启程，沿途彼此照应。',
    }),
  ]);

  function companionIdentityTokens(rawCharacter) {
    const text = safeText(rawCharacter).trim();
    if (!text) return [];
    const tokens = new Set([text.toLowerCase()]);
    const idMatch = text.match(/[（(]((?:XB1|XB2|XB3|XBX|TORNA|FC|FR|GUEST)-(?:CHAR|BLADE)-[A-Z0-9-]+)[)）]/i);
    if (idMatch?.[1]) {
      tokens.add(idMatch[1].trim().toLowerCase());
      const bare = text.replace(idMatch[0], '').trim().toLowerCase();
      if (bare) tokens.add(bare);
    }
    return [...tokens];
  }

  function parseCompanionCharacterMeta(rawCharacter) {
    const text = safeText(rawCharacter).trim();
    const idMatch = text.match(/[（(]((?:XB1|XB2|XB3|XBX|TORNA|FC|FR|GUEST)-(?:CHAR|BLADE)-[A-Z0-9-]+)[)）]/i);
    const stableId = idMatch?.[1]?.toUpperCase() || (/^(?:XB1|XB2|XB3|XBX|TORNA|FC|FR|GUEST)-(?:CHAR|BLADE)-[A-Z0-9-]+$/i.test(text) ? text.toUpperCase() : '');
    const bareName = idMatch ? text.replace(idMatch[0], '').trim() : (stableId ? '' : text);
    return { raw: text, stableId, bareName };
  }

  function isGuestOrSecondaryCharacter(idOrProfile) {
    const bridge = HOST.__XBW_CONSOLE__;
    const reg = getGuestRegistryMap();
    if (idOrProfile && typeof idOrProfile === 'object') {
      const pid = safeText(idOrProfile.id).trim();
      if (!pid) return false;
      if (idOrProfile.isGuest === true || safeText(idOrProfile.workId || idOrProfile.work).toLowerCase() === 'guest') return true;
      if (/^GUEST-CHAR-/i.test(pid) || Object.hasOwn(reg, pid)) return true;
      return Boolean(bridge?.isSecondaryFormRoleId?.(pid));
    }
    const clean = safeText(idOrProfile).trim();
    if (!clean) return false;
    if (/^GUEST-CHAR-/i.test(clean) || Object.hasOwn(reg, clean)) return true;
    return Boolean(bridge?.isSecondaryFormRoleId?.(clean));
  }

  function resolveCharacterVisualMeta(idOrName, fallbackWorkId = '') {
    const clean = safeText(idOrName).trim();
    let visuals = null;
    if (clean) {
      try {
        visuals = HOST.__XBW_CONSOLE__?.getCharacterVisuals?.(clean) || null;
      } catch {}
    }
    const rawWork = safeText(visuals?.workId || fallbackWorkId).trim().toLowerCase();
    return {
      avatarUrl: sanitizeOpeningAssetUrl(visuals?.avatarUrl || ''),
      portraitUrl: sanitizeOpeningAssetUrl(visuals?.portraitUrl || ''),
      halfPortrait: Boolean(visuals?.halfPortrait),
      accentColor: safeText(visuals?.accentColor).trim() || '#8FC7E8',
      workId: WORKS[rawWork] ? rawWork : (rawWork || ''),
      displayName: safeText(visuals?.displayName).trim(),
    };
  }

  function freeEraId(id, workId, free) {
    if (!free) return id;
    if (workId === 'fc' && /^XB1-CHAR-(SHULK|MELIA)-001$/.test(id)) return id.replace(/^XB1-/, 'FC-');
    if (workId === 'torna' && id === 'XB2-CHAR-MYTHRA-001') return 'TORNA-CHAR-MYTHRA-001';
    return id;
  }

  function collectNativeCompanionCatalog(free = false) {
    const byId = new Map();
    const bridge = HOST.__XBW_CONSOLE__;
    let profiles = [];
    try {
      const roster = bridge?.getAllCharacterProfiles?.(free);
      if (Array.isArray(roster)) profiles = roster;
    } catch {}
    profiles.forEach(profile => {
      const id = safeText(profile?.id).trim();
      if (!id || isGuestOrSecondaryCharacter(profile)) return;
      const workCode = safeText(id.split('-')[0]).toLowerCase();
      const workId = WORKS[profile.workId] ? profile.workId : (WORKS[workCode] ? workCode : '');
      const vis = resolveCharacterVisualMeta(id, workId);
      byId.set(id.toUpperCase(), {
        id,
        name: safeText(profile.name || vis.displayName || id).trim(),
        workId: workId || vis.workId || '',
        workCode: (workId && WORKS[workId]?.code) || id.split('-')[0] || 'NPC',
        roleHint: safeText(profile.title || profile.identity || profile.raceIdentity || '').trim(),
        avatarUrl: vis.avatarUrl,
        portraitUrl: vis.portraitUrl,
        accentColor: vis.accentColor,
      });
    });
    NATIVE_COMPANION_FALLBACKS.forEach(([id, name, workId, roleHint]) => {
      if (isGuestOrSecondaryCharacter(id)) return;
      const key = id.toUpperCase();
      if (byId.has(key)) return;
      const vis = resolveCharacterVisualMeta(id, workId);
      byId.set(key, {
        id,
        name: name || vis.displayName || id,
        workId,
        workCode: WORKS[workId]?.code || id.split('-')[0] || 'NPC',
        roleHint,
        avatarUrl: vis.avatarUrl,
        portraitUrl: vis.portraitUrl,
        accentColor: vis.accentColor,
      });
    });
    return [...byId.values()];
  }

  function clampNativeAffection(value, fallback = 20) {
    if (value === '' || value === null || value === undefined) return fallback;
    const num = Number(value);
    return Number.isFinite(num) ? Math.max(-100, Math.min(100, Math.round(num))) : fallback;
  }

  function addCompanionHubSection(sectionEl, onChange, getWorkId = () => DEFAULT_WORK_ID) {
    const reg = getGuestRegistryMap();
    const hub = uiEl('div', 'xbw-companion-hub');
    hub.dataset.xbwCompanionHub = '1';
    const resolveActiveWork = () => {
      const raw = typeof getWorkId === 'function' ? getWorkId() : DEFAULT_WORK_ID;
      return WORKS[raw] ? raw : DEFAULT_WORK_ID;
    };

    let activeTab = 'native';
    let pickerOpen = false;
    let pickerScope = 'current';
    let pickerSearch = '';

    // 1. Dual-Tab Bar
    const tabBar = uiEl('div', 'xbw-companion-tabs');
    tabBar.setAttribute('role', 'tablist');
    tabBar.setAttribute('aria-label', '初始同行角色栏位切换');

    const nativeTabBtn = DOC.createElement('button');
    nativeTabBtn.type = 'button';
    nativeTabBtn.className = 'xbw-companion-tab is-active';
    nativeTabBtn.dataset.companionTab = 'native';
    nativeTabBtn.setAttribute('role', 'tab');
    nativeTabBtn.setAttribute('aria-selected', 'true');
    const nativeTabLabel = uiEl('span', '', '原版异度角色');
    const nativeTabBadge = uiEl('span', 'xbw-companion-tab-badge', '0');
    nativeTabBadge.dataset.companionCount = 'native';
    nativeTabBtn.append(nativeTabLabel, nativeTabBadge);

    const guestTabBtn = DOC.createElement('button');
    guestTabBtn.type = 'button';
    guestTabBtn.className = 'xbw-companion-tab';
    guestTabBtn.dataset.companionTab = 'guest';
    guestTabBtn.setAttribute('role', 'tab');
    guestTabBtn.setAttribute('aria-selected', 'false');
    const guestTabLabel = uiEl('span', '', '异域来客角色');
    const guestTabBadge = uiEl('span', 'xbw-companion-tab-badge', '0');
    guestTabBadge.dataset.companionCount = 'guest';
    guestTabBtn.append(guestTabLabel, guestTabBadge);

    tabBar.append(nativeTabBtn, guestTabBtn);

    // 2. Native Panel (Tab 1)
    const nativePanel = uiEl('div', 'xbw-companion-panel');
    nativePanel.dataset.companionPanel = 'native';
    nativePanel.setAttribute('role', 'tabpanel');

    const toolbar = uiEl('div', 'xbw-companion-toolbar');
    const pickerHint = uiEl('span', 'xbw-guest-meta', '支持自动同步所选原著主角默认同伴，也可按作品挑选或自建原创角色。');
    const pickerToggleBtn = DOC.createElement('button');
    pickerToggleBtn.type = 'button';
    pickerToggleBtn.className = 'xbw-button xbw-secondary xbw-companion-picker-toggle';
    pickerToggleBtn.dataset.companionPickerToggle = '1';
    pickerToggleBtn.textContent = '+ 添加原版角色 / 自定义角色';
    toolbar.append(pickerHint, pickerToggleBtn);

    const pickerDrawer = uiEl('div', 'xbw-companion-picker');
    pickerDrawer.dataset.companionPicker = '1';
    pickerDrawer.hidden = true;

    const pickerTop = uiEl('div', 'xbw-companion-picker-top');
    const scopeGroup = uiEl('div', 'xbw-companion-scope-toggle');
    scopeGroup.setAttribute('role', 'group');
    scopeGroup.setAttribute('aria-label', '角色筛选范围');
    const currentScopeBtn = DOC.createElement('button');
    currentScopeBtn.type = 'button';
    currentScopeBtn.className = 'xbw-companion-scope-btn is-active';
    currentScopeBtn.dataset.companionScope = 'current';
    const allScopeBtn = DOC.createElement('button');
    allScopeBtn.type = 'button';
    allScopeBtn.className = 'xbw-companion-scope-btn';
    allScopeBtn.dataset.companionScope = 'all';
    allScopeBtn.textContent = '全部 7 作';
    scopeGroup.append(currentScopeBtn, allScopeBtn);

    const searchBox = DOC.createElement('input');
    searchBox.type = 'search';
    searchBox.placeholder = '搜索原版角色名、ID 或定位…';
    searchBox.dataset.companionSearch = '1';
    pickerTop.append(scopeGroup, searchBox);

    const pickerGrid = uiEl('div', 'xbw-companion-picker-grid');
    pickerGrid.dataset.companionPickerGrid = '1';

    const pickerFoot = uiEl('div', 'xbw-companion-picker-foot');
    const addCustomBtn = DOC.createElement('button');
    addCustomBtn.type = 'button';
    addCustomBtn.className = 'xbw-button xbw-secondary xbw-companion-add-custom';
    addCustomBtn.dataset.companionAddCustom = '1';
    addCustomBtn.textContent = '+ 自定义原创新角色';
    pickerFoot.append(addCustomBtn);
    pickerDrawer.append(pickerTop, pickerGrid, pickerFoot);

    const nativeList = uiEl('div', 'xbw-guest-grid');
    nativeList.dataset.companionList = 'native';

    // 3. Guest Panel (Tab 2)
    const guestPanel = uiEl('div', 'xbw-companion-panel');
    guestPanel.dataset.companionPanel = 'guest';
    guestPanel.setAttribute('role', 'tabpanel');
    guestPanel.hidden = true;
    const guestGrid = uiEl('div', 'xbw-guest-grid');
    guestGrid.setAttribute('data-xbw-guest-grid', '1');
    guestPanel.append(guestGrid);

    // 批量点选只存 ID。只有逐人调整关系时才创建完整编辑器。
    const quick = new Map();
    let freeMode = false;
    let playingId = '';
    const bulk = uiEl('div', 'xbw-free-toolbar');
    bulk.hidden = true;
    const summary = uiEl('strong', 'xbw-guest-meta');
    summary.setAttribute('aria-live', 'polite');
    const selectAll = uiEl('button', 'xbw-button', '一键全选');
    const clearAll = uiEl('button', 'xbw-button xbw-secondary', '取消全选');
    selectAll.type = clearAll.type = 'button';
    selectAll.dataset.freePick = 'all';
    clearAll.dataset.freePick = 'none';
    const editor = createSelect('freeEdit', [['', '单独调整关系与来历…']]);
    editor.setAttribute('aria-label', '选择已勾选角色调整关系与来历');
    bulk.append(summary, selectAll, clearAll, editor);
    const freeDefault = entry => ({
      character: entry.name + '（' + entry.id + '）', quick: true,
      present: true, affection: 0, trust: 0, relation: '同处一地', info: '',
    });
    const nativeCards = () => [...nativeList.querySelectorAll('.xbw-companion-card')];
    const pickId = card => parseCompanionCharacterMeta(card._readData().character).stableId;
    const readNative = () => [...quick.values(), ...nativeCards().map(card => card._readData())]
      .filter(item => !playingId || parseCompanionCharacterMeta(item.character).stableId !== playingId);
    const updateFreeSummary = () => {
      if (!freeMode) return;
      const list = readNative();
      const guests = [...guestControllers.values()].filter(ctrl => ctrl.getState().mode === 'starter').length;
      const count = list.filter(inferOpeningRelationshipPresence).length + guests;
      nativeTabBadge.textContent = String(count - guests);
      guestTabBadge.textContent = String(guests);
      summary.textContent = '开局在场 ' + count + ' 人 · 含异域来客 ' + guests + ' 人';
      const emptyOption = uiEl('option', '', '单独调整关系与来历…');
      emptyOption.value = '';
      editor.replaceChildren(emptyOption);
      for (const [id, item] of quick) {
        const name = parseCompanionCharacterMeta(item.character).bareName;
        const option = uiEl('option', '', name + ' · ' + id.split('-')[0]);
        option.value = id;
        editor.append(option);
      }
      editor.hidden = !quick.size;
    };
    const updatePicks = () => {
      renderNativeEmptyState();
      syncTabBadges();
      renderPickerGrid();
      onChange?.();
    };
    const bulkPick = all => {
      const cards = new Map(nativeCards().map(card => [pickId(card), card]));
      quick.clear();
      for (const entry of collectNativeCompanionCatalog(true)) {
        if (entry.id === playingId) continue;
        const card = cards.get(entry.id);
        if (card) card._setPresent(all);
        else if (all) quick.set(entry.id, freeDefault(entry));
      }
      for (const ctrl of guestControllers.values()) {
        const val = ctrl.getState();
        if (val.mode !== 'disabled') ctrl.setState({ ...val, mode: all ? 'starter' : 'pool_only' });
      }
      updatePicks();
    };
    selectAll.addEventListener('click', () => bulkPick(true));
    clearAll.addEventListener('click', () => bulkPick(false));
    editor.addEventListener('change', () => {
      const item = quick.get(editor.value);
      if (!item) return;
      quick.delete(editor.value);
      const card = createNativeCompanionCard(item);
      nativeList.prepend(card);
      updatePicks();
      card.scrollIntoView({ block: 'nearest' });
    });
    const syncTabBadges = () => {
      const nativeCount = nativeList.querySelectorAll('.xbw-companion-card').length;
      nativeTabBadge.textContent = String(nativeCount + quick.size);
      let activeGuests = 0;
      guestControllers.forEach(ctrl => {
        if (ctrl.getState().mode !== 'disabled') activeGuests += 1;
      });
      guestTabBadge.textContent = String(activeGuests);
      updateFreeSummary();
    };

    const syncTabUi = () => {
      const isNative = activeTab === 'native';
      nativeTabBtn.classList.toggle('is-active', isNative);
      nativeTabBtn.setAttribute('aria-selected', isNative ? 'true' : 'false');
      guestTabBtn.classList.toggle('is-active', !isNative);
      guestTabBtn.setAttribute('aria-selected', !isNative ? 'true' : 'false');
      nativePanel.hidden = !isNative;
      guestPanel.hidden = isNative;
    };

    nativeTabBtn.addEventListener('click', () => {
      activeTab = 'native';
      syncTabUi();
    });
    guestTabBtn.addEventListener('click', () => {
      activeTab = 'guest';
      syncTabUi();
    });

    const configuredNativeTokens = () => {
      const tokens = new Set();
      [...nativeList.querySelectorAll('.xbw-companion-card')].forEach(card => {
        const val = card._readData?.().character || '';
        companionIdentityTokens(val).forEach(t => tokens.add(t));
      });
      return tokens;
    };

    const renderNativeEmptyState = () => {
      const existingEmpty = nativeList.querySelector('.xbw-companion-empty');
      const cardCount = nativeList.querySelectorAll('.xbw-companion-card').length;
      if (cardCount > 0 || freeMode) {
        existingEmpty?.remove();
        return;
      }
      if (existingEmpty) return;
      const emptyBox = uiEl('div', 'xbw-companion-empty');
      emptyBox.append(uiEl('p', 'xbw-guest-meta', '暂未配置原版同行或熟识角色；选择「扮演原著主角」会自动带出同伴，也可点击上方或下方按钮添加。'));
      const openBtn = DOC.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'xbw-button xbw-secondary';
      openBtn.textContent = '+ 挑选原版同行角色';
      openBtn.addEventListener('click', () => {
        pickerOpen = true;
        pickerDrawer.hidden = false;
        pickerToggleBtn.textContent = '收起选人面板';
        renderPickerGrid();
      });
      emptyBox.append(openBtn);
      nativeList.append(emptyBox);
    };

    const mountMonogram = (box, text) => {
      box.replaceChildren();
      const clean = safeText(text).trim();
      const ch = clean ? clean[0] : '伴';
      box.append(uiEl('span', 'xbw-companion-monogram', ch));
    };

    const createNativeCompanionCard = (item = {}, { autoPresetId = '' } = {}) => {
      const meta = parseCompanionCharacterMeta(item.character);
      const catalogMatch = collectNativeCompanionCatalog(freeMode).find(entry => (
        (meta.stableId && entry.id.toUpperCase() === meta.stableId)
        || (!meta.stableId && meta.bareName && entry.name.toLowerCase() === meta.bareName.toLowerCase())
      ));
      const resolvedWork = catalogMatch?.workId || (meta.stableId ? meta.stableId.split('-')[0].toLowerCase() : '');
      const vis = resolveCharacterVisualMeta(meta.stableId || meta.bareName || item.character, resolvedWork);
      const displayName = meta.bareName || catalogMatch?.name || vis.displayName || (meta.stableId || '自定义同行角色');
      const isCustomCard = Boolean(item.isCustom) || (!catalogMatch && !meta.stableId);
      const accent = vis.accentColor || '#8FC7E8';

      const card = uiEl('div', 'xbw-guest-card xbw-companion-card');
      card.dataset.companionKind = 'native';
      if (meta.stableId) card.dataset.companionId = meta.stableId;
      if (autoPresetId) card.dataset.xbwAutoPreset = autoPresetId;
      card.style.setProperty('--xbw-guest-accent', accent);

      const head = uiEl('div', 'xbw-guest-head');
      const visuals = uiEl('div', 'xbw-guest-visuals');
      const avatarBox = uiEl('div', 'xbw-guest-avatar');
      const portraitBox = uiEl('div', 'xbw-guest-portrait');

      const applyCardVisuals = (nextVis, nextName) => {
        if (nextVis.accentColor) card.style.setProperty('--xbw-guest-accent', nextVis.accentColor);
        if (nextVis.avatarUrl) {
          avatarBox.replaceChildren();
          const avImg = buildUiImage(nextVis.avatarUrl, {
            alt: `${nextName}头像`,
            eager: true,
            once: false,
            onFail: () => mountMonogram(avatarBox, nextName),
          });
          avatarBox.append(avImg);
        } else {
          mountMonogram(avatarBox, nextName);
        }
        if (nextVis.portraitUrl) {
          portraitBox.hidden = false;
          portraitBox.replaceChildren();
          const ptImg = buildUiImage(nextVis.portraitUrl, {
            alt: `${nextName}立绘`,
            eager: true,
            once: false,
            onFail: () => { portraitBox.hidden = true; },
          });
          if (nextVis.halfPortrait) ptImg.dataset.xbwHalf = 'true';
          portraitBox.append(ptImg);
        } else {
          portraitBox.hidden = true;
          portraitBox.replaceChildren();
        }
      };
      applyCardVisuals(vis, displayName);
      visuals.append(avatarBox, portraitBox);

      const info = uiEl('div', 'xbw-guest-info');
      const titleRow = uiEl('div', 'xbw-guest-title-row');
      const nameStrong = uiEl('strong', '', displayName);
      const workCode = (WORKS[vis.workId || resolvedWork]?.code) || (catalogMatch?.workCode) || (isCustomCard ? '自建' : '原版');
      const workTag = uiEl('span', 'xbw-guest-pill-tag is-accent', workCode);
      titleRow.append(nameStrong, workTag);
      if (catalogMatch?.id || meta.stableId) {
        titleRow.append(uiEl('span', 'xbw-guest-pill-tag', catalogMatch?.id || meta.stableId));
      }
      const actionsWrap = uiEl('div', 'xbw-companion-card-actions');
      const removeBtn = DOC.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'xbw-button xbw-remove xbw-companion-remove-btn';
      removeBtn.dataset.companionRemove = '1';
      removeBtn.textContent = '移除';
      actionsWrap.append(removeBtn);
      titleRow.append(actionsWrap);

      const summaryP = uiEl(
        'p',
        'xbw-guest-meta',
        catalogMatch?.roleHint || (isCustomCard ? '自定义开局角色（支持直接填写姓名或稳定 ID）' : '原版异度同伴配置'),
      );
      info.append(titleRow, summaryP);
      head.append(visuals, info);

      let presentState = inferOpeningRelationshipPresence(item);
      const presenceGrid = uiEl('div', 'xbw-companion-presence-grid');
      presenceGrid.setAttribute('role', 'radiogroup');
      presenceGrid.setAttribute('aria-label', `${displayName} 开局在场状态`);
      const presentOpts = [
        [true, '开局同行（在场）', '直接伴随出场，写入当前在场队伍'],
        [false, '已相识（暂不同场）', '写入人际关系档案，暂于他处行动'],
      ];
      const presenceBtns = presentOpts.map(([val, lbl, sub]) => {
        const btn = DOC.createElement('button');
        btn.type = 'button';
        btn.className = 'xbw-guest-mode-btn';
        btn.dataset.companionPresence = val ? 'true' : 'false';
        btn.setAttribute('role', 'radio');
        btn.append(uiEl('strong', '', lbl), uiEl('small', '', sub));
        btn.addEventListener('click', () => {
          presentState = val;
          updateFreeSummary();
          if (freeMode) renderPickerGrid();
          delete card.dataset.xbwAutoPreset;
          syncPresenceUi();
          onChange?.();
        });
        presenceGrid.append(btn);
        return { btn, val };
      });
      const syncPresenceUi = () => {
        presenceBtns.forEach(({ btn, val }) => {
          const active = val === presentState;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-checked', active ? 'true' : 'false');
        });
      };
      syncPresenceUi();

      const bodyWrap = uiEl('div', 'xbw-guest-starter-row');
      const fieldsGrid = uiEl('div', 'xbw-guest-starter-grid');

      const charInput = input('character', 'text', safeText(item.character).trim());
      charInput.dataset.companionField = 'character';
      setControlGuide(charInput, '填写角色姓名或稳定 ID，如：焰 或 XB2-CHAR-PYRA-001');
      if (isCustomCard) {
        const charField = makeField('角色姓名或稳定 ID', charInput);
        charField.classList.add('xbw-field-wide');
        fieldsGrid.append(charField);
      }

      const defaultAff = clampNativeAffection(item.affection, 20);
      const affInput = input('affection', 'number', String(defaultAff));
      affInput.min = '-100';
      affInput.max = '100';
      affInput.step = '1';
      affInput.dataset.companionField = 'affection';
      setControlGuide(affInput, '-100 至 100；负数敌对，0 陌生，正数亲近');
      const affStageBadge = uiEl('span', 'xbw-guest-stage-badge', affectionStageFor(defaultAff).name);
      affStageBadge.dataset.companionStage = 'affection';
      const affWrap = uiEl('div', 'xbw-guest-num-wrap');
      affWrap.append(affInput, affStageBadge);

      const defaultTrust = normalizeTrust(item.trust ?? 30);
      const trustInput = input('trust', 'number', String(defaultTrust));
      trustInput.min = '0';
      trustInput.max = '100';
      trustInput.step = '1';
      trustInput.dataset.companionField = 'trust';
      setControlGuide(trustInput, '0 至 100；0 戒备，40 可靠同伴，60 深度信赖，80 生死相托');
      const trustStageBadge = uiEl('span', 'xbw-guest-stage-badge', trustStageFor(defaultTrust).name);
      trustStageBadge.dataset.companionStage = 'trust';
      const trustWrap = uiEl('div', 'xbw-guest-num-wrap');
      trustWrap.append(trustInput, trustStageBadge);

      const relInput = input('relation', 'text', safeText(item.relation).trim());
      relInput.dataset.companionField = 'relation';
      setControlGuide(relInput, '如：同行者、御刃者与异刃、青梅竹马');
      const relField = makeField('初始关系标签', relInput);
      relField.classList.add('xbw-field-wide');

      fieldsGrid.append(
        makeField('初始好感度（-100–100）', affWrap),
        makeField('初始信任度（0–100）', trustWrap),
        relField,
      );

      const presetWrap = uiEl('div', 'xbw-guest-preset-wrap');
      presetWrap.append(uiEl('span', 'xbw-guest-preset-label', '快捷情景填入（可自由修改）：'));
      const presetBar = uiEl('div', 'xbw-guest-preset-bar');
      const infoInput = textarea('info', safeText(item.info).trim(), 2);
      infoInput.dataset.companionField = 'info';
      setControlGuide(infoInput, '填写两人开局相见缘由、旧识背景或对方已知信息');

      NATIVE_REASON_PRESETS.forEach(preset => {
        const pBtn = DOC.createElement('button');
        pBtn.type = 'button';
        pBtn.className = 'xbw-guest-preset-btn';
        pBtn.dataset.companionReasonPreset = preset.id;
        pBtn.textContent = preset.label;
        pBtn.addEventListener('click', () => {
          infoInput.value = preset.text;
          delete card.dataset.xbwAutoPreset;
          onChange?.();
        });
        presetBar.append(pBtn);
      });
      presetWrap.append(presetBar);

      const syncBadges = () => {
        const affVal = clampNativeAffection(affInput.value, defaultAff);
        const trustVal = normalizeTrust(trustInput.value ?? defaultTrust);
        affStageBadge.textContent = affectionStageFor(affVal).name;
        trustStageBadge.textContent = trustStageFor(trustVal).name;
      };
      const markEdited = () => { delete card.dataset.xbwAutoPreset; };

      charInput.addEventListener('input', () => {
        markEdited();
        const typed = safeText(charInput.value).trim();
        nameStrong.textContent = typed || '自定义同行角色';
        const nextVis = resolveCharacterVisualMeta(typed, '');
        if (!nextVis.avatarUrl) mountMonogram(avatarBox, typed || '自');
      });
      charInput.addEventListener('change', () => {
        const typed = safeText(charInput.value).trim();
        if (typed) applyCardVisuals(resolveCharacterVisualMeta(typed, ''), typed);
        renderPickerGrid();
        onChange?.();
      });
      affInput.addEventListener('input', () => { markEdited(); syncBadges(); });
      affInput.addEventListener('change', () => {
        markEdited();
        affInput.value = String(clampNativeAffection(affInput.value, defaultAff));
        syncBadges();
        onChange?.();
      });
      trustInput.addEventListener('input', () => { markEdited(); syncBadges(); });
      trustInput.addEventListener('change', () => {
        markEdited();
        trustInput.value = String(normalizeTrust(trustInput.value ?? defaultTrust));
        syncBadges();
        onChange?.();
      });
      relInput.addEventListener('input', markEdited);
      relInput.addEventListener('change', () => { markEdited(); onChange?.(); });
      infoInput.addEventListener('input', markEdited);
      infoInput.addEventListener('change', () => { markEdited(); onChange?.(); });

      removeBtn.addEventListener('click', () => {
        card.remove();
        renderNativeEmptyState();
        syncTabBadges();
        renderPickerGrid();
        onChange?.();
      });

      const arrival = arrivalEditor(item, () => { markEdited(); onChange?.(); });
      const showArrival = () => {
        const id = parseCompanionCharacterMeta(charInput.value).stableId || catalogMatch?.id;
        arrival.box.hidden = !companionSource(id, resolveActiveWork(), freeMode);
        arrival.box.style.display = arrival.box.hidden ? 'none' : '';
      };
      showArrival();
      charInput.addEventListener('change', showArrival);
      bodyWrap.append(fieldsGrid, arrival.box, presetWrap, makeField('相见缘由 / 已知信息', infoInput));
      card.append(head, presenceGrid, bodyWrap);

      card._readData = () => {
        const characterVal = safeText(charInput.value).trim();
        const affVal = clampNativeAffection(affInput.value, 0);
        const trustVal = normalizeTrust(trustInput.value ?? 0);
        return {
          character: characterVal,
          present: presentState,
          affection: affVal,
          trust: trustVal,
          relation: safeText(relInput.value).trim(),
          info: safeText(infoInput.value).trim(),
          ...arrival.read(),
        };
      };
      card._setPresent = value => { presentState = value; syncPresenceUi(); };
      card._refreshArrival = showArrival;
      card._refreshVisuals = () => {
        showArrival();
        const curName = safeText(charInput.value).trim();
        const nextVis = resolveCharacterVisualMeta(meta.stableId || curName || displayName, resolvedWork);
        if (nextVis.avatarUrl || nextVis.portraitUrl) {
          applyCardVisuals(nextVis, displayName);
        }
      };
      return card;
    };

    const renderPickerGrid = () => {
      if (pickerDrawer.hidden) return;
      const activeWork = resolveActiveWork();
      currentScopeBtn.textContent = `当前作品（${workConfig(activeWork).name}）`;
      currentScopeBtn.classList.toggle('is-active', pickerScope === 'current');
      allScopeBtn.classList.toggle('is-active', pickerScope === 'all');

      const catalog = collectNativeCompanionCatalog(freeMode);
      const needle = pickerSearch.trim().toLowerCase();
      const activeTokens = configuredNativeTokens();
      const configured = new Map(nativeCards().map(card => [pickId(card), card]));
      const filtered = catalog.filter(entry => {
        if (pickerScope === 'current' && entry.workId && entry.workId !== activeWork) return false;
        if (!needle) return true;
        return `${entry.name} ${entry.id} ${entry.roleHint} ${entry.workCode}`.toLowerCase().includes(needle);
      });

      pickerGrid.replaceChildren();
      if (!filtered.length) {
        pickerGrid.append(uiEl('p', 'xbw-guest-meta', '未找到匹配的原版角色，可切至「全部 7 作」或使用下方自定义角色入口。'));
        return;
      }

      filtered.forEach(entry => {
        const card = configured.get(entry.id);
        const self = playingId === entry.id;
        const isAdded = freeMode ? !self && (quick.has(entry.id) || Boolean(card?._readData().present))
          : activeTokens.has(entry.id.toLowerCase()) || activeTokens.has(entry.name.toLowerCase());
        const tile = DOC.createElement('button');
        tile.type = 'button';
        tile.className = `xbw-companion-pick-tile${isAdded ? ' is-added' : ''}`;
        tile.dataset.companionPickId = entry.id;
        if (freeMode) {
          tile.disabled = self;
          tile.setAttribute('aria-pressed', String(isAdded));
        }

        const av = uiEl('span', 'xbw-companion-pick-av');
        if (entry.avatarUrl) {
          av.append(buildUiImage(entry.avatarUrl, {
            alt: entry.name,
            onFail: () => mountMonogram(av, entry.name),
          }));
        } else {
          mountMonogram(av, entry.name);
        }
        const metaBox = uiEl('span', 'xbw-companion-pick-meta');
        metaBox.append(uiEl('strong', '', entry.name), uiEl('small', '', `${entry.workCode} · ${entry.roleHint || entry.id}`));
        const statePill = uiEl('span', 'xbw-companion-pick-state', freeMode
          ? self ? '本人' : isAdded ? '✓ 在场' : '＋' : isAdded ? '✓ 已添加' : '+ 添加');
        tile.append(av, metaBox, statePill);

        tile.addEventListener('click', () => {
          if (freeMode) {
            if (card) card._setPresent(!isAdded);
            else if (isAdded) quick.delete(entry.id);
            else quick.set(entry.id, freeDefault(entry));
            const scroll = pickerGrid.scrollTop;
            updatePicks();
            pickerGrid.scrollTop = scroll;
            pickerGrid.querySelector('[data-companion-pick-id="' + entry.id + '"]')?.focus({ preventScroll: true });
            return;
          }
          if (isAdded) return;
          const empty = nativeList.querySelector('.xbw-companion-empty');
          empty?.remove();
          const newCard = createNativeCompanionCard({
            character: `${entry.name}（${entry.id}）`,
            present: true,
            affection: 20,
            trust: 30,
            relation: '同行旅伴',
            info: NATIVE_REASON_PRESETS[1].text,
          });
          nativeList.append(newCard);
          syncTabBadges();
          renderPickerGrid();
          onChange?.();
        });
        pickerGrid.append(tile);
      });
    };

    pickerToggleBtn.addEventListener('click', () => {
      pickerOpen = !pickerOpen;
      pickerDrawer.hidden = !pickerOpen;
      pickerToggleBtn.textContent = pickerOpen ? '收起选人面板' : '+ 添加原版角色 / 自定义角色';
      if (pickerOpen) renderPickerGrid();
    });
    currentScopeBtn.addEventListener('click', () => {
      pickerScope = 'current';
      renderPickerGrid();
    });
    allScopeBtn.addEventListener('click', () => {
      pickerScope = 'all';
      renderPickerGrid();
    });
    searchBox.addEventListener('input', () => {
      pickerSearch = searchBox.value;
      renderPickerGrid();
    });
    addCustomBtn.addEventListener('click', () => {
      nativeList.querySelector('.xbw-companion-empty')?.remove();
      const customCard = createNativeCompanionCard({
        character: '',
        present: true,
        affection: 20,
        trust: 30,
        relation: '同行旅伴',
        info: '',
        isCustom: true,
      });
      nativeList.append(customCard);
      syncTabBadges();
      onChange?.();
    });

    nativePanel.append(toolbar, pickerDrawer, nativeList);

    // Populate Guest Panel (Tab 2) — All 9 Primary Guest Cards, Zero Secondary Leaks, Zero Range Sliders
    const guestControllers = new Map();
    const guestModeMeta = [
      ['starter', '开局同行', '写进初始变量，可自设初始好感、信任与相见缘由'],
      ['pool_only', '仅入卡池与旅途邂逅（推荐）', '不塞进开局，留待终端核心同调或旅途偶遇'],
      ['disabled', '本局不启用', '纯原汁原味异度开局，隐藏相关世界书与限定池'],
    ];

    Object.values(reg).forEach(entry => {
      if (!entry?.id || !entry.forms) return;
      const forms = Object.values(entry.forms);
      if (!forms.length) return;
      const defaultFormId = entry.defaultFormId || forms[0].formId;
      const pf = entry.forms[defaultFormId] || forms[0];
      const secondaryForms = forms.filter(f => f.formId !== pf.formId);
      const defaultAff = clampGuestPercent(entry.starterDefaults?.affection, 20);
      const defaultTrust = clampGuestPercent(entry.starterDefaults?.trust, 30);
      const defaultRelation = safeText(entry.starterDefaults?.relation).trim() || '异界初遇的同行旅伴';
      const arrival = arrivalEditor({ originTime: entry.defaultOriginTime }, () => {
        reasonInput.value = guestMeeting(reasonInput.value, arrival.read());
        onChange?.();
      });
      let selectedMode = 'pool_only';

      const card = uiEl('div', 'xbw-guest-card');
      card.dataset.guestId = entry.id;
      card.style.setProperty('--xbw-guest-accent', pf.accentColor || '#8FC7E8');

      const head = uiEl('div', 'xbw-guest-head');
      const visuals = uiEl('div', 'xbw-guest-visuals');
      const avatarBox = uiEl('div', 'xbw-guest-avatar');
      const portraitBox = uiEl('div', 'xbw-guest-portrait');
      const showGuestImages = form => {
        const name = form.displayName || entry.name;
        const avatar = buildUiImage(form.avatarUrl || '', {
          eager: true, alt: name + '头像',
          onFail: img => { if (avatarBox.contains(img)) mountMonogram(avatarBox, name); },
        });
        const portrait = buildUiImage(form.portraitUrl || '', {
          eager: true, alt: name + '立绘',
          onFail: img => { if (portraitBox.contains(img)) portraitBox.hidden = true; },
        });
        if (form.halfPortrait) portrait.dataset.xbwHalf = 'true';
        portraitBox.hidden = false;
        avatarBox.replaceChildren(avatar);
        portraitBox.replaceChildren(portrait);
      };
      showGuestImages(pf);
      visuals.append(avatarBox, portraitBox);

      const info = uiEl('div', 'xbw-guest-info');
      const titleRow = uiEl('div', 'xbw-guest-title-row');
      const nameStrong = uiEl('strong', '', entry.name || pf.displayName);
      const titleTag = uiEl('span', 'xbw-guest-pill-tag is-accent', pf.title || '异域来客');
      const dualLabel = secondaryForms.length ? '开局 · ' + pf.displayName : (entry.originWork || '异域来客');
      const formNoteTag = uiEl('span', 'xbw-guest-pill-tag', dualLabel);
      const heightTag = uiEl('span', 'xbw-guest-pill-tag');
      const powerTag = uiEl('span', 'xbw-guest-pill-tag');
      const showSpecs = form => {
        heightTag.textContent = form.height || '';
        heightTag.hidden = !form.height || form.height.endsWith('未标定');
        powerTag.textContent = form.combatPower || '';
        powerTag.hidden = !form.combatPower;
      };
      showSpecs(pf);
      titleRow.append(nameStrong, titleTag, formNoteTag, heightTag, powerTag);
      const isMinorLocked = Boolean(entry.hardDesireLocked || entry.safetyTier === 'minor');
      if (isMinorLocked) {
        const safetyTag = uiEl('span', 'xbw-guest-pill-tag is-safety', '未成年保护 · 情欲锁 0');
        safetyTag.dataset.guestMinorLock = entry.id;
        titleRow.append(safetyTag);
      }
      const metaP = uiEl(
        'p',
        'xbw-guest-meta',
        entry.summary || pf.intro || '',
      );
      const formIntroP = uiEl('p', 'xbw-guest-meta', pf.intro || '');
      info.append(titleRow);
      if (secondaryForms.length) {
        // Browsing a form must not change initialForm or any starter edits.
        const previews = uiEl('div', 'xbw-guest-title-row');
        previews.setAttribute('role', 'group');
        previews.setAttribute('aria-label', entry.name + '形态预览');
        previews.append(uiEl('span', 'xbw-guest-meta', '预览'));
        const buttons = forms.map(form => {
          const button = uiEl('button', 'xbw-guest-preset-btn', form.shortLabel || form.displayName);
          button.type = 'button';
          button.dataset.guestPreviewForm = form.formId;
          button.setAttribute('aria-pressed', String(form === pf));
          button.addEventListener('click', () => {
            buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
            card.style.setProperty('--xbw-guest-accent', form.accentColor || '#8FC7E8');
            nameStrong.textContent = form.displayName;
            titleTag.textContent = form.title;
            showSpecs(form);
            formIntroP.textContent = form.intro || '';
            showGuestImages(form);
          });
          previews.append(button);
          return button;
        });
        formIntroP.setAttribute('aria-live', 'polite');
        info.append(previews, formIntroP);
      } else info.append(metaP, formIntroP);
      head.append(visuals, info);

      const modeGrid = uiEl('div', 'xbw-guest-mode-grid');
      modeGrid.setAttribute('role', 'radiogroup');
      modeGrid.setAttribute('aria-label', `${entry.name || pf.displayName} 登场模式`);
      const modeBtns = guestModeMeta.map(([mVal, mLabel, mDesc]) => {
        const btn = DOC.createElement('button');
        btn.type = 'button';
        btn.className = 'xbw-guest-mode-btn';
        btn.dataset.guestMode = mVal;
        btn.setAttribute('role', 'radio');
        btn.append(uiEl('strong', '', mLabel), uiEl('small', '', mDesc));
        btn.addEventListener('click', () => {
          selectedMode = mVal;
          syncCardUi();
          syncTabBadges();
          onChange?.();
        });
        modeGrid.append(btn);
        return btn;
      });

      const starterRow = uiEl('div', 'xbw-guest-starter-row');
      starterRow.dataset.guestStarterRow = entry.id;
      const dualFormHint = secondaryForms.length
        ? `局内可随时于状态栏或小手机切换形态（${secondaryForms.map(f => f.displayName).join('/')}），好感、信任与记忆完全互通。`
        : '可在下方自设初始好感、信任、关系标签与初遇背景。';
      const minorTipSuffix = isMinorLocked ? ' 未成年安全锁定已生效：情欲度恒为 0 且不提供情欲调节项。' : '';
      const starterTip = uiEl(
        'p',
        'xbw-guest-starter-tip',
        `开局以「${pf.displayName}」姿态同行；${dualFormHint}${minorTipSuffix}`,
      );

      const starterGrid = uiEl('div', 'xbw-guest-starter-grid');
      const affInput = input(`guest.${entry.id}.affection`, 'number', String(defaultAff));
      affInput.min = '0';
      affInput.max = '100';
      affInput.step = '1';
      affInput.dataset.guestAffection = entry.id;
      setControlGuide(affInput, '0–100，留空默认 20（留意）');
      const affStageBadge = uiEl('span', 'xbw-guest-stage-badge', affectionStageFor(defaultAff).name);
      affStageBadge.dataset.guestAffectionStage = entry.id;
      const affWrap = uiEl('div', 'xbw-guest-num-wrap');
      affWrap.append(affInput, affStageBadge);

      const trustInput = input(`guest.${entry.id}.trust`, 'number', String(defaultTrust));
      trustInput.min = '0';
      trustInput.max = '100';
      trustInput.step = '1';
      trustInput.dataset.guestTrust = entry.id;
      setControlGuide(trustInput, '0–100，留空默认 30（有限协作）');
      const trustStageBadge = uiEl('span', 'xbw-guest-stage-badge', trustStageFor(defaultTrust).name);
      trustStageBadge.dataset.guestTrustStage = entry.id;
      const trustWrap = uiEl('div', 'xbw-guest-num-wrap');
      trustWrap.append(trustInput, trustStageBadge);

      const relationInput = input(`guest.${entry.id}.relation`, 'text', defaultRelation);
      relationInput.dataset.guestRelation = entry.id;
      setControlGuide(relationInput, '如：异界初遇的同行旅伴、并肩脱险的战友、久别重逢的故人');
      const relationField = makeField('初始关系标签', relationInput);
      relationField.classList.add('xbw-field-wide');

      starterGrid.append(
        makeField('初始好感度（0–100）', affWrap),
        makeField('初始信任度（0–100）', trustWrap),
        relationField,
      );

      const presetWrap = uiEl('div', 'xbw-guest-preset-wrap');
      presetWrap.append(uiEl('span', 'xbw-guest-preset-label', '快捷情景填入（可继续自由编辑）：'));
      const presetBar = uiEl('div', 'xbw-guest-preset-bar');
      const reasonInput = textarea(`guest.${entry.id}.meetReason`, DEFAULT_GUEST_MEETING, 2);
      reasonInput.dataset.guestMeetReason = entry.id;
      setControlGuide(reasonInput, '填写两人在开局前的相遇缘由或背景引子');

      GUEST_REASON_PRESETS.forEach(preset => {
        const pBtn = DOC.createElement('button');
        pBtn.type = 'button';
        pBtn.className = 'xbw-guest-preset-btn';
        pBtn.dataset.guestReasonPreset = preset.id;
        pBtn.textContent = preset.label;
        pBtn.addEventListener('click', () => {
          const oldFriend = GUEST_REASON_PRESETS.find(p => p.id === 'old_friend');
          const autoFriend = reasonInput.value === oldFriend.buildText() && relationInput.value === '久别重逢的旧友';
          reasonInput.value = preset.buildText();
          if (preset.id === 'old_friend' && relationInput.value === defaultRelation) relationInput.value = '久别重逢的旧友';
          else if (preset.id !== 'old_friend' && autoFriend) relationInput.value = defaultRelation;
          onChange?.();
        });
        presetBar.append(pBtn);
      });
      presetWrap.append(presetBar);

      const syncStageBadges = () => {
        const affVal = clampGuestPercent(affInput.value, defaultAff);
        const trustVal = clampGuestPercent(trustInput.value, defaultTrust);
        affStageBadge.textContent = affectionStageFor(affVal).name;
        trustStageBadge.textContent = trustStageFor(trustVal).name;
      };

      affInput.addEventListener('input', syncStageBadges);
      affInput.addEventListener('change', () => {
        affInput.value = String(clampGuestPercent(affInput.value, defaultAff));
        syncStageBadges();
        onChange?.();
      });
      trustInput.addEventListener('input', syncStageBadges);
      trustInput.addEventListener('change', () => {
        trustInput.value = String(clampGuestPercent(trustInput.value, defaultTrust));
        syncStageBadges();
        onChange?.();
      });
      relationInput.addEventListener('change', () => onChange?.());
      reasonInput.addEventListener('change', () => onChange?.());

      starterRow.append(
        starterTip,
        starterGrid,
        arrival.box,
        presetWrap,
        makeField('相见缘由 / 初遇背景', reasonInput),
      );

      const syncCardUi = () => {
        modeBtns.forEach(btn => {
          const active = btn.dataset.guestMode === selectedMode;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-checked', active ? 'true' : 'false');
        });
        starterRow.hidden = selectedMode !== 'starter';
        syncStageBadges();
      };

      syncCardUi();
      card.append(head, modeGrid, starterRow);
      guestGrid.append(card);
      guestControllers.set(entry.id, {
        getState: () => ({
          mode: selectedMode,
          initialForm: defaultFormId,
          affection: clampGuestPercent(affInput.value, defaultAff),
          trust: clampGuestPercent(trustInput.value, defaultTrust),
          relation: safeText(relationInput.value).trim() || defaultRelation,
          meetReason: guestMeeting(reasonInput.value, arrival.read()) || DEFAULT_GUEST_MEETING,
          ...arrival.read(),
        }),
        setState: val => {
          const mode = GUEST_MODES.includes(val?.mode) ? val.mode : 'pool_only';
          const nextAff = clampGuestPercent(val?.affection, defaultAff);
          const nextTrust = clampGuestPercent(val?.trust, defaultTrust);
          const nextRel = safeText(val?.relation).trim() || defaultRelation;
          arrival.write(val);
          const workHook = DEFAULT_GUEST_MEETING;
          const nextReason = safeText(val?.meetReason).trim() || workHook;
          selectedMode = mode;
          affInput.value = String(nextAff);
          trustInput.value = String(nextTrust);
          relationInput.value = nextRel;
          reasonInput.value = nextReason;
          syncCardUi();
        },
        syncWorkDefault: nextWorkId => {
          const nextHook = GUEST_RIFT_HOOKS[nextWorkId] || GUEST_RIFT_HOOKS.xb2;
          const cur = safeText(reasonInput.value).trim();
          // 仅迁移旧开局档内自动填入的分作裂隙文案。
          const isAnyAutoHook = Object.values(GUEST_RIFT_HOOKS).includes(cur) && !arrival.read().arrivalMode;
          if (isAnyAutoHook) reasonInput.value = nextHook;
        },
      });
    });

    hub.append(bulk, tabBar, nativePanel, guestPanel);
    sectionEl.append(hub);
    renderNativeEmptyState();
    syncTabBadges();
    syncTabUi();

    const guestApi = {
      readAll: () => {
        const out = {};
        guestControllers.forEach((ctrl, id) => { out[id] = ctrl.getState(); });
        return normalizeGuestSelections(out, resolveActiveWork());
      },
      writeAll: (selections, workId = '') => {
        const norm = normalizeGuestSelections(selections, workId || resolveActiveWork());
        guestControllers.forEach((ctrl, id) => { ctrl.setState(norm[id]); });
        syncTabBadges();
      },
      syncWorkDefault: workId => {
        guestControllers.forEach(ctrl => ctrl.syncWorkDefault?.(workId));
        if (pickerOpen) renderPickerGrid();
      },
    };

    return {
      guestApi,
      switchTab: tab => {
        activeTab = tab === 'guest' ? 'guest' : 'native';
        syncTabUi();
      },
      getActiveTab: () => activeTab,
      readRelationships: readNative,
      setMode: (free, playedId = '') => {
        const reset = free !== freeMode;
        freeMode = free;
        playingId = free ? playedId : '';
        bulk.hidden = !free;
        nativeCards().forEach(card => {
          card.hidden = Boolean(playingId && pickId(card) === playingId);
          card.style.display = card.hidden ? 'none' : '';
        });
        if (reset) {
          nativeTabLabel.textContent = free ? '七作角色' : '原版异度角色';
          guestTabLabel.textContent = free ? '异域来客' : '异域来客角色';
          pickerScope = free ? 'all' : 'current';
          pickerSearch = searchBox.value = '';
          pickerOpen = free;
          pickerDrawer.hidden = !free;
          pickerToggleBtn.textContent = free ? '收起选人面板' : '+ 添加原版角色 / 自定义角色';
          pickerHint.textContent = free
            ? '点头像切换在场。全选包含七作和已启用的异域来客。取消后保留单独设置的旧识关系。'
            : '支持自动同步所选原著主角默认同伴，也可按作品挑选或自建原创角色。';
        }
        renderNativeEmptyState();
        syncTabBadges();
        renderPickerGrid();
      },
      writeRelationships: items => {
        const list = Array.isArray(items) ? items : [];
        quick.clear();
        const cards = [];
        for (const item of list) {
          const id = parseCompanionCharacterMeta(item.character).stableId;
          if (freeMode && item.quick && id) quick.set(id, item);
          else cards.push(createNativeCompanionCard(item));
        }
        nativeList.replaceChildren(...cards);
        renderNativeEmptyState();
        syncTabBadges();
        renderPickerGrid();
      },
      syncAutoRelationships: (items, presetId, { forceReplace = false } = {}) => {
        const list = Array.isArray(items) ? items : [];
        const existingCards = [...nativeList.querySelectorAll('.xbw-companion-card')];
        if (freeMode) {
          if (forceReplace) quick.clear();
          for (const item of list) quick.delete(parseCompanionCharacterMeta(item.character).stableId);
        }
        if (forceReplace) {
          nativeList.replaceChildren(...list.map(item => createNativeCompanionCard(item, { autoPresetId: presetId })));
        } else {
          const manualCards = existingCards.filter(card => !card.dataset.xbwAutoPreset);
          const manualTokens = new Set();
          manualCards.forEach(card => {
            const character = card._readData?.().character;
            const stableId = freeMode && parseCompanionCharacterMeta(character).stableId;
            (stableId ? [stableId] : companionIdentityTokens(character)).forEach(t => manualTokens.add(t));
          });
          const autoCards = list
            .filter(item => {
              const stableId = freeMode && parseCompanionCharacterMeta(item?.character).stableId;
              return stableId ? !manualTokens.has(stableId) : !companionIdentityTokens(item?.character).some(t => manualTokens.has(t));
            })
            .map(item => createNativeCompanionCard(item, { autoPresetId: presetId }));
          nativeList.replaceChildren(...autoCards, ...manualCards);
        }
        renderNativeEmptyState();
        syncTabBadges();
        renderPickerGrid();
        return true;
      },
      clearAutoRelationships: () => {
        nativeList.querySelectorAll('.xbw-companion-card[data-xbw-auto-preset]').forEach(card => card.remove());
        renderNativeEmptyState();
        syncTabBadges();
        renderPickerGrid();
      },
      refreshVisuals: () => {
        nativeList.querySelectorAll('.xbw-companion-card').forEach(card => card._refreshVisuals?.());
        if (pickerOpen) renderPickerGrid();
      },
      writeGuests: guestApi.writeAll,
      readGuests: guestApi.readAll,
      syncWorkDefault: guestApi.syncWorkDefault,
    };
  }

  function addOpeningFields(sceneSectionEl, workSectionEl = sceneSectionEl) {
    const mode = createSelect('opening.mode', [['main', '主线模式'], ['free', '自由模式 · 时空隧道']]);
    mode.id = 'xbw-opening-mode';
    const field = makeField('游玩模式', mode, '自由模式下，所选作品是落脚世界，章节只决定起点。来历不明的时空隧道把其他世界和年代的人带到各地。你可以勾选谁在身边。');
    field.classList.add('xbw-field-wide');
    workSectionEl.append(field);
    const work = createSelect('opening.work', WORK_OPTIONS);
    const chapter = createSelect('opening.chapter', []);
    const location = input('opening.location');
    const timePoint = input('opening.timePoint');
    const customScene = textarea('opening.customScene', '', 4);
    const syncLocationPlaceholder = () => {
      const workId = WORKS[work.value] ? work.value : DEFAULT_WORK_ID;
      setControlGuide(location, `可只填建筑或房间名，系统会自动接上章节地点链；留空使用：${chapterDefaultLocation(workId, chapter.value)}`);
    };
    const syncChapterOptions = () => {
      const workId = WORKS[work.value] ? work.value : DEFAULT_WORK_ID;
      const current = String(chapter.value || '1');
      chapter.replaceChildren(...workChapters(workId).map(([label], index) => {
        const option = DOC.createElement('option');
        option.value = String(index + 1);
        option.textContent = label;
        return option;
      }));
      chapter.value = WORKS[workId].chapters[Number(current) - 1] ? current : '1';
      syncLocationPlaceholder();
    };
    setControlGuide(timePoint, '留空使用章节默认时间；如 0001-01-01 08:00');
    setControlGuide(customScene, '例如：从第四章开始，在加丰特休整营地苏醒；留空使用章节默认场景');
    chapter.id = 'xbw-opening-chapter';
    work.id = 'xbw-opening-work';
    work.addEventListener('change', syncChapterOptions);
    chapter.addEventListener('change', syncLocationPlaceholder);
    location.addEventListener('input', () => { delete location.dataset.xbwAutoPreset; });
    customScene.addEventListener('input', () => { delete customScene.dataset.xbwAutoPreset; });
    syncChapterOptions();
    timePoint.pattern = '\\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2}';
    const workField = makeField('作品版本', work, '决定可探索的地区、当地规则和通用货币。');
    workField.classList.add('xbw-field-wide');
    workSectionEl.append(workField);

    const locationField = makeField('初始地点', location);
    locationField.classList.add('xbw-field-wide');
    sceneSectionEl.append(
      makeField('章节', chapter),
      makeField('初始时间点', timePoint),
      locationField,
      makeField('自定义开局场景', customScene),
    );
    return { mode, work, chapter, location, timePoint, customScene, syncChapterOptions, syncLocationPlaceholder };
  }

  function addLimitField(sectionEl, settings = {}) {
    const limit = input('generationSettings.detailedCharacterLimit', 'number', settings.detailedCharacterLimit ?? 3);
    setControlGuide(limit, '填写 1 至 8，默认 3');
    limit.min = '1';
    limit.max = '8';
    sectionEl.append(makeField('详细版角色上限', limit, '其余在场角色自动使用缩略版。'));
    return limit;
  }

  const ABSENT_RELATIONSHIP_RE = /沉睡|深层意识|封印|昏迷|失散|失踪|下落不明|已离队|已离场|离队|离场|不在场|未在场|缺席|在家休养|在家中休养|在凡塞特村|在格兰戴尔|新洛杉矶|独自巡逻|朝堂掣肘|暗中相助|前来汇合|尚未相遇|不在此处|守望殖民地9/;

  function inferOpeningRelationshipPresence(item = {}) {
    if (typeof item?.present === 'boolean') return item.present;
    const raw = safeText(item?.present ?? item?.当前在场).trim().toLowerCase();
    if (raw) {
      if (/^(?:false|0|no|n|off|否|不在|不在场|未在场|离场|已离场|离队|缺席|沉睡|封印|失散|失踪|下落不明)$/i.test(raw)) return false;
      if (/^(?:true|1|yes|y|on|是|在场|同行|随行|同地)$/i.test(raw)) return true;
    }
    const text = `${safeText(item?.attitude)} ${safeText(item?.relation)} ${safeText(item?.info)}`.trim();
    if (ABSENT_RELATIONSHIP_RE.test(text)) return false;
    return true;
  }

  function makeDynamicRow(kind, value = {}, { autoPresetId = '' } = {}) {
    const row = DOC.createElement('div');
    row.className = 'xbw-dynamic-row';
    row.dataset.kind = kind;
    if (autoPresetId) row.dataset.xbwAutoPreset = autoPresetId;
    const head = DOC.createElement('div');
    head.className = 'xbw-dynamic-head';
    const title = DOC.createElement('strong');
    title.textContent = kind === 'ability' ? '能力' : kind === 'item' ? '物品' : '关系';
    const remove = option('remove', '删除');
    remove.className += ' xbw-remove';
    head.append(title, remove);
    row.append(head);

    if (kind === 'ability') {
      const name = input('name', 'text', value.name ?? '');
      const summary = textarea('summary', value.summary ?? '', 2);
      const limits = input('limits', 'text', value.limits ?? '');
      setControlGuide(name, '例如：云海感应');
      setControlGuide(summary, '说明效果、发动表现与代价');
      setControlGuide(limits, '说明触发条件、消耗或失败风险');
      row.append(makeField('名称', name), makeField('作用', summary), makeField('限制与条件', limits));
    } else if (kind === 'item') {
      const type = createSelect('type', [['道具', '道具'], ['装备', '装备'], ['武器', '武器'], ['素材', '素材']]);
      type.value = value.type ?? '道具';
      const name = input('name', 'text', value.name ?? '');
      const usage = textarea('usage', value.usage ?? '', 2);
      const limits = input('limits', 'text', value.limits ?? '');
      setControlGuide(name, '例如：打捞钩');
      setControlGuide(usage, '说明现实中如何使用、能解决什么问题');
      setControlGuide(limits, '如：1 把；来源：旧货；损坏后失去');
      row.append(makeField('类别', type), makeField('名称', name), makeField('现实用途', usage), makeField('数量、来源与损耗', limits));
    } else {
      const character = input('character', 'text', value.character ?? '');
      const present = createSelect('present', [
        ['true', '是（在场/同行）'],
        ['false', '否（不在场/沉睡/异地）'],
      ]);
      present.value = inferOpeningRelationshipPresence(value) ? 'true' : 'false';
      const affection = input('affection', 'number', value.affection ?? 0);
      const trust = input('trust', 'number', value.trust ?? 0);
      const relation = input('relation', 'text', value.relation ?? '');
      const info = textarea('info', value.info ?? '', 2);
      setControlGuide(character, '填写姓名或稳定 ID，如：焰');
      setControlGuide(present, '开局时该角色是否正在玩家当前场景同行/现身');
      setControlGuide(affection, '每个角色独立填写，-100 至 100；0 为陌生，负数敌对，正数亲近；未填写按 0 建档');
      setControlGuide(trust, '0 至 100；0 为戒备观望，40 可靠同伴，60 深度信赖，80 生死相托；未填写按 0 建档');
      setControlGuide(relation, '如：同行者、救命恩人');
      setControlGuide(info, '只写角色当前确实知道的事实、经历或秘密线索');
      affection.min = '-100';
      affection.max = '100';
      trust.min = '0';
      trust.max = '100';
      row.append(
        makeField('角色稳定 ID 或姓名', character),
        makeField('开局是否在场', present),
        makeField('好感度', affection),
        makeField('信任度', trust),
        makeField('当前关系标签', relation),
        makeField('已知信息', info),
      );
    }

    const markManual = () => { delete row.dataset.xbwAutoPreset; };
    row.addEventListener('input', markManual);
    row.addEventListener('change', markManual);

    remove.addEventListener('click', () => {
      row.dispatchEvent(new HOST.Event('input', { bubbles: true, composed: true }));
      row.remove();
    });
    return row;
  }

  function addDynamicSection(_parent, titleText, kind, badgeText = '') {
    const sectionEl = section(titleText, badgeText);
    const list = DOC.createElement('div');
    list.className = 'xbw-dynamic-list';
    list.dataset.kind = kind;
    const add = option('add', kind === 'ability' ? '添加能力' : kind === 'item' ? '添加物品' : '添加关系');
    add.className += ' xbw-secondary';
    add.addEventListener('click', () => {
      list.append(makeDynamicRow(kind));
      add.dispatchEvent(new HOST.Event('input', { bubbles: true, composed: true }));
    });
    sectionEl.append(list, add);
    return { sectionEl, list };
  }

  function buildOpeningText(profile) {
    const flow = profile.identityFlow;
    const workId = profile.opening.workId || DEFAULT_WORK_ID;
    const free = profile.opening.mode === 'free';
    const selectedMode = deriveIdentityFlowMode(flow);
    const mode = free && selectedMode !== 'play_original' ? 'coexist' : selectedMode;
    const basePreset = mode === 'play_original'
      ? (playableProtagonistById(flow.playedProtagonistId)
        || playableProtagonistByName(profile.identity.name, workId)
        || defaultPlayedProtagonistForWork(workId))
      : null;
    const playedPreset = basePreset && { ...basePreset, id: freeEraId(basePreset.id, workId, free) };
    const protagonistText = mode === 'play_original'
      ? `扮演原著主角：${playedPreset?.name || profile.identity.name || '原著主角'}（${playedPreset?.id || ''}）；玩家即为该原著主角本人，对应同名 NPC 条目自动关闭，其余原作角色正常保留`
      : mode === 'coexist'
        ? '原著主角共存；不顶替，原著主角保留原位置，原著剧情不强行套在玩家身上'
        : mode === 'absent'
          ? `原著主角不存在；全作原著男主不登场（各作女主正常保留）；原著关键事件由${flow.originalEventBearer === 'player' ? '玩家承担' : flow.originalEventBearer === 'other' ? '其他原作角色承担，并保留玩家可见参与点' : '无人承担时不发生'}`
          : '顶替原著主角；全作原著男主不登场（各作女主正常保留），原著主角位与关键事件由玩家承担';
    const worldline = parseWorldline(protagonistText, playedPreset?.id || '');
    const abilityText = profile.abilities
      .filter(item => safeText(item.name).trim())
      .map(item => `- ${item.name}：${safeText(item.summary).trim() || '未说明'}；限制：${safeText(item.limits).trim() || '无特别说明'}`)
      .join('\n') || '- 无特别能力';
    const itemText = profile.items
      .filter(item => safeText(item.name).trim())
      .map(item => `- [${item.type || '道具'}] ${item.name}：${safeText(item.usage).trim() || '未说明现实用途'}；数量、来源与损耗：${safeText(item.limits).trim() || '未说明'}`)
      .join('\n') || '- 无特别物品';
    const others = profile.relationships.filter(item => !free || !playedPreset || parseCompanionCharacterMeta(item.character).stableId !== playedPreset.id);
    const quickNames = free ? others.filter(item => item.quick).map(item => item.character) : [];
    const relationText = others
      .filter(item => (!free || !item.quick) && safeText(item.character).trim())
      .map(item => {
        const affection = normalizeAffection(item.affection);
        const stage = affectionStageFor(affection);
        const trust = normalizeTrust(item.trust);
        const trustStage = trustStageFor(trust);
        const isPresent = inferOpeningRelationshipPresence(item);
        const roleId = parseCompanionCharacterMeta(item.character).stableId;
        const origin = companionSource(roleId, workId, free);
        const travel = origin ? Object.entries(arrivalValues(item, true)).map(([key, value]) => '；' + key + '：' + value.replace(/[；;]/g, '，')).join('') : '';
        return `- ${item.character}：好感度 ${affection}；关系阶段 ${stage.name}；信任度 ${trust}；信任阶段 ${trustStage.name}；当前态度：${stage.attitude}；当前在场：${isPresent ? '是' : '否'}${travel}；关系：${safeText(item.relation).trim() || '未说明'}；已知信息：${safeText(item.info).trim() || '无特别记录'}`;
      })
      .join('\n') || '- 无预设关系';
    const openingTime = normalizeStoryTime(profile.opening.timePoint, profile.opening.chapter);
    const guestSelections = normalizeGuestSelections(profile.guestSelections, workId);
    const guestReg = getGuestRegistryMap();
    const escPipe = text => safeText(text).replace(/[\r\n]+/g, ' ').replace(/\|/g, '｜').trim();
    const guestLines = Object.entries(guestSelections).map(([guestId, sel]) => {
      const entry = guestReg[guestId];
      const formObj = entry?.forms?.[sel.initialForm];
      if (sel.mode !== 'starter') return `- ${guestId} | mode=${sel.mode} | initialForm=${sel.initialForm} | ${entry?.name || guestId}（${guestModeLabel(sel.mode)}，尚未据此登场）`;
      const travel = Object.entries(arrivalValues(sel)).map(([k,v]) => k + '=' + escPipe(v) + ' | ').join('');
      return `- ${guestId} | mode=${sel.mode} | initialForm=${sel.initialForm} | affection=${sel.affection} | trust=${sel.trust} | relation=${escPipe(sel.relation)} | ${travel}meetReason=${escPipe(sel.meetReason)} | ${entry?.name || guestId}（${guestModeLabel(sel.mode)}·${formObj?.displayName || sel.initialForm}）`;
    }).join('\n') || '- 无异域来客配置';
    const starterHooks = Object.entries(guestSelections)
      .filter(([, sel]) => sel.mode === 'starter')
      .map(([guestId, sel]) => {
        const entry = guestReg[guestId];
        const formObj = entry?.forms?.[sel.initialForm];
        const baseHook = DEFAULT_GUEST_MEETING;
        const reasonText = safeText(sel.meetReason).trim() || baseHook;
        const relText = safeText(sel.relation).trim() || '异界初遇的同行旅伴';
        const altForms = Object.values(entry?.forms || {}).filter(f => f.formId !== (formObj?.formId || sel.initialForm));
        const altNote = altForms.length ? `；局内可随时切至形态「${altForms.map(f => f.displayName).join('/')}」` : '';
        const profile = HOST.__XBW_CONSOLE__?.getCharacterProfile?.(guestId);
        const arrival = profile?.arrivalForms?.[sel.initialForm] || profile?.arrival;
        const context = sel.originTime && sel.originTime === entry?.defaultOriginTime ? arrival?.context || entry.summary : '';
        const cue = [context, arrival?.cue].filter(Boolean).join('');
        const travel = arrivalDescription(sel);
        return `【异域同行相遇引子】${travel ? travel + '。' : ''}${cue ? '若合乎现场，可参考：' + cue : ''}相识经过：${reasonText} 当前「${formObj?.displayName || entry?.name || guestId}（${formObj?.title || '异域来客'}）」伴随在侧（初始关系：${relText}，好感 ${sel.affection} / 信任 ${sel.trust}${altNote}）。`;
      });

    return [
      OPENING_START,
      `档案名：${profile.profileName}`,
      ...(free ? ['游玩模式：自由模式', '详细角色上限：' + (profile.generationSettings?.detailedCharacterLimit || 3),
        '同场初遇：' + (quickNames.join('、') || '无')] : []),
      `作品ID：${workId}`,
      `作品：${profile.opening.work}`,
      `版本与章节：${profile.opening.version} / 第 ${profile.opening.chapter} 章`,
      `世界线：${protagonistText}`,
      ...(playedPreset?.id ? [`扮演原著主角ID：${playedPreset.id}`] : []),
      `是否为原著主角：${(free ? playedPreset : isOriginalProtagonistIdentity(workId, profile.identity.name, worldline)) ? '是' : '否'}`,
      `姓名：${profile.identity.name}`,
      `性别与代词：${profile.identity.pronoun}`,
      `年龄或外观年龄：${profile.identity.age}`,
      `外貌：${profile.identity.appearance || '未填写'}`,
      `性格：${profile.identity.personality || '未填写'}`,
      `种族或出身：${profile.identity.raceOrigin || '未填写'}`,
      `语言、口音与称呼偏好：${profile.identity.languageAndAddress || '未填写'}`,
      `身份来历：${profile.identity.originType}`,
      `来历补充：${profile.origin.summary || '未填写'}`,
      `初始地点：${profile.opening.location || '使用章节默认地点'}`,
      `初始时间点：${openingTime}`,
      '异域来客：',
      guestLines,
      '能力：',
      abilityText,
      '持有：',
      itemText,
      '关系：',
      relationText,
      `自定义开局场景：${profile.opening.customScene || (free ? '隧道刚刚闭合。先从落脚处的动静和眼前人的反应写起。' : '使用章节默认开场')}`,
      OPENING_END,
      ...(free ? [
        '自由模式。来历不明的时空隧道把其他世界与年代的人带到各地。本地人仍在此生活，另有来历的以明设为准。所选章节只作环境起点，不走强制主线。',
        '同场初遇名单都在眼前，尚无预设交情。另有关系的按各自经历来。只跟进当下有动作的几人，其余人各忙各的。未选者散落各地，别替他们发消息或安排全员集合。',
        '同一人的不同年代可以相遇。按作品和身份编号分别记忆、各自行动，不能互通经历。'
      ] : starterHooks),
      '只演当前在场者。先看来历和相识先后，以自定义经历为准。旧友也会初到异乡，久居者也会初见玩家；没有来路证据不补写裂隙，未登场者不发消息。',
      '请根据上述设定，直接开始描写开场剧情。',
      '请聚焦于环境描写、角色登场以及主角的感官体验。',
      '如果前文没有特别要求，登场角色无论是谁，都应该穿着其默认装扮。',
    ].join('\n');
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

  function normalizeStoryTime(value, chapter = 1) {
    const chapterDay = Math.max(1, Math.min(31, Number(chapter) || 1));
    const fallback = `0001-01-${String(chapterDay).padStart(2, '0')} 08:00`;
    const source = safeText(value).trim();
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

  function splitLabelledValue(text, label) {
    const prefix = `${label}：`;
    const asciiPrefix = `${label}:`;
    for (const part of safeText(text).split(/[；;]/)) {
      const trimmed = part.trim();
      if (trimmed.startsWith(prefix)) return trimmed.slice(prefix.length).trim();
      if (trimmed.startsWith(asciiPrefix)) return trimmed.slice(asciiPrefix.length).trim();
    }
    return '';
  }

  function parseWorldline(text, explicitPlayedId = '') {
    const source = safeText(text).trim();
    const embeddedId = safeText(explicitPlayedId).trim()
      || (source.match(/（((?:XB1|XB2|XB3|XBX|TORNA|FC|FR)-CHAR-[A-Z0-9-]+)）/)?.[1] ?? '');
    if (/^扮演原著主角/.test(source) || source.includes('玩家即为该原著主角本人')) {
      return {
        原著主角处理模式: '扮演原著主角',
        是否是原著主角: true,
        扮演原著主角ID: embeddedId,
        关键事件承担者: '玩家',
      };
    }
    if (/^(?:原著主角)?不存在/.test(source) || source.includes('原著主角完全不出现') || source.includes('原著主角不存在')) {
      const bearer = source.includes('其他原作角色')
        ? '其他原作角色'
        : source.includes('无人承担')
          ? '无人承担'
          : '玩家';
      return {
        原著主角处理模式: '不存在',
        是否是原著主角: false,
        扮演原著主角ID: '',
        关键事件承担者: bearer,
      };
    }
    const coexist = source.includes('不顶替') || source.includes('共存');
    const replaced = !coexist;
    return {
      原著主角处理模式: replaced ? '存在且顶替' : '存在且不顶替',
      是否是原著主角: false,
      扮演原著主角ID: '',
      关键事件承担者: replaced ? '玩家' : '其他原作角色',
    };
  }

  function parseAbility(line) {
    const source = safeText(line).replace(/^-\s*/, '').trim();
    const separator = source.search(/[：:]/);
    if (separator < 0) return null;
    const name = source.slice(0, separator).trim();
    const details = source.slice(separator + 1).trim();
    if (!name) return null;
    const limitsMatch = details.match(/[；;]\s*限制\s*[：:]\s*([\s\S]*)$/);
    return {
      name,
      summary: limitsMatch ? details.slice(0, limitsMatch.index).trim() : details.split(/[；;]/)[0].trim(),
      limits: limitsMatch ? limitsMatch[1].trim() : splitLabelledValue(details, '限制'),
    };
  }

  function parseItem(line) {
    const source = safeText(line).replace(/^-\s*/, '').trim();
    const typeMatch = source.match(/^\[([^\]]+)\]\s*(.*)$/);
    const type = typeMatch?.[1]?.trim() || '道具';
    const rest = (typeMatch?.[2] || source).trim();
    const separator = rest.search(/[：:]/);
    if (separator < 0) return null;
    const name = rest.slice(0, separator).trim();
    const details = rest.slice(separator + 1).trim();
    if (!name) return null;
    const limitsMatch = details.match(/[；;]\s*数量、来源与损耗\s*[：:]\s*([\s\S]*)$/);
    return {
      type: ['道具', '装备', '武器', '素材'].includes(type) ? type : '道具',
      name,
      usage: limitsMatch ? details.slice(0, limitsMatch.index).trim() : details.split(/[；;]/)[0].trim(),
      limits: limitsMatch ? limitsMatch[1].trim() : splitLabelledValue(details, '数量、来源与损耗'),
    };
  }

  function parseRelationship(line) {
    const source = safeText(line).replace(/^-\s*/, '').trim();
    const separator = source.search(/[：:]/);
    if (separator < 0) return null;
    const character = source.slice(0, separator).trim();
    const details = source.slice(separator + 1).trim();
    if (!character || /^无预设关系$/.test(character)) return null;
    const affectionMatch = details.match(/好感度\s*[：:]?\s*(-?\d+(?:\.\d+)?)/);
    const affection = normalizeAffection(affectionMatch?.[1]);
    const stage = affectionStageFor(affection);
    const trustMatch = details.match(/信任度\s*[：:]?\s*(\d+(?:\.\d+)?)/);
    const trust = normalizeTrust(trustMatch?.[1]);
    const trustStage = trustStageFor(trust);
    let remaining = details;
    let info = '';
    const infoMatch = remaining.match(/[；;]\s*已知信息(?:\s*[：:]\s*|\s+)([\s\S]*)$/);
    if (infoMatch) {
      info = infoMatch[1].trim();
      remaining = remaining.slice(0, infoMatch.index).trim();
    }
    let relation = '';
    const relationMatch = remaining.match(/[；;]\s*关系(?!阶段)(?:\s*[：:]\s*|\s+)([\s\S]*)$/);
    if (relationMatch) {
      relation = relationMatch[1].trim();
      remaining = remaining.slice(0, relationMatch.index).trim();
    }
    const arrival = {};
    for (const [key,label] of ARRIVAL_FIELDS) {
      const field = new RegExp('[；;]\\s*' + label + '：([^；;]*)').exec(remaining);
      if (field) { arrival[key] = field[1]; remaining = remaining.replace(field[0], ''); }
    }
    let presenceRaw = '';
    const presenceMatch = remaining.match(/[；;]\s*当前在场(?:\s*[：:]\s*|\s+)([\s\S]*)$/);
    if (presenceMatch) {
      presenceRaw = presenceMatch[1].trim();
      remaining = remaining.slice(0, presenceMatch.index).trim();
    } else {
      presenceRaw = splitLabelledValue(details, '当前在场');
    }
    let attitudeRaw = '';
    const attitudeMatch = remaining.match(/[；;]\s*当前态度(?:\s*[：:]\s*|\s+)([\s\S]*)$/);
    if (attitudeMatch) {
      attitudeRaw = attitudeMatch[1].trim();
    } else {
      attitudeRaw = splitLabelledValue(details, '当前态度');
    }
    if (/^未说明$/.test(relation)) relation = '';
    const parsedInfo = info || splitLabelledValue(details, '已知信息');
    const attitude = normalizePlayerAttitude(attitudeRaw, stage.attitude);
    const present = inferOpeningRelationshipPresence({
      present: presenceRaw,
      attitude,
      relation,
      info: parsedInfo,
    });
    return {
      character,
      affection,
      relationshipStage: stage.name,
      trust,
      trustStage: trustStage.name,
      attitude,
      present,
      relation,
      info: parsedInfo,
      ...arrivalValues(arrival),
    };
  }

  function parseOpeningMessage(text) {
    const source = safeText(text).replace(/\r\n?/g, '\n');
    const start = source.indexOf(OPENING_START);
    if (start < 0) return null;
    const tail = source.slice(start + OPENING_START.length);
    const end = tail.indexOf(OPENING_END);
    const body = (end >= 0 ? tail.slice(0, end) : tail).trim();
    if (!body) return null;

    const fields = {};
    const sections = { 能力: [], 持有: [], 关系: [], 异域来客: [] };
    let currentSection = '';
    body.split('\n').forEach(rawLine => {
      const line = rawLine.trim();
      if (!line) return;
      const heading = line.replace(/[：:]\s*$/, '');
      if (Object.hasOwn(sections, heading)) {
        currentSection = heading;
        return;
      }
      if (currentSection && line.startsWith('-')) {
        sections[currentSection].push(line);
        return;
      }
      currentSection = '';
      const separator = line.search(/[：:]/);
      if (separator < 0) return;
      fields[line.slice(0, separator).trim()] = line.slice(separator + 1).trim();
    });

    const versionAndChapter = fields['版本与章节'] || '';
    const workId = WORKS[fields['作品ID']]
      ? fields['作品ID']
      : inferWorkId(fields['作品'] || versionAndChapter);
    const config = workConfig(workId);
    const chapterMatch = versionAndChapter.match(/第\s*(\d+)\s*章/);
    const chapter = Math.max(1, Math.min(config.chapters.length, Number(chapterMatch?.[1]) || 1));
    const requestedLocation = safeText(fields['初始地点']).trim();
    const useChapterDefault = !requestedLocation || /^(使用章节默认地点|章节默认地点)$/.test(requestedLocation);
    const location = useChapterDefault
      ? chapterDefaultLocation(workId, chapter)
      : normalizeLocationPath(requestedLocation, chapterDefaultLocation(workId, chapter));
    const customLocation = !useChapterDefault;
    const explicitPlayedId = safeText(fields['扮演原著主角ID']).trim();
    const free = fields['游玩模式'] === '自由模式';
    const worldline = parseWorldline(free && !/^扮演原著主角/.test(fields['世界线']) ? '原著主角共存' : fields['世界线'], explicitPlayedId);
    const quick = free ? safeText(fields['同场初遇']).split('、')
      .filter(character => parseCompanionCharacterMeta(character).stableId)
      .map(character => ({ character, present: true, affection: 0, trust: 0, relation: '同处一地' })) : [];
    const name = safeText(fields['姓名']).trim();
    if (!name) return null;
    if (worldline.原著主角处理模式 === '扮演原著主角' && !worldline.扮演原著主角ID) {
      worldline.扮演原著主角ID = playableProtagonistByName(name, workId)?.id || '';
    }

    const parsedGuests = {};
    sections.异域来客.forEach(line => {
      const m = line.match(/^\s*[-*]?\s*(GUEST-CHAR-[A-Z0-9-]+)\s*\|\s*(.+)$/i);
      if (!m) return;
      const guestId = m[1].toUpperCase();
      const item = {};
      m[2].split('|').forEach(part => {
        const eqIdx = part.indexOf('=');
        if (eqIdx < 0) return;
        const k = part.slice(0, eqIdx).trim();
        const v = part.slice(eqIdx + 1).trim();
        if (k === 'mode') item.mode = v.toLowerCase();
        else if (k === 'initialForm') item.initialForm = v.toLowerCase();
        else if (k === 'affection') item.affection = v;
        else if (k === 'trust') item.trust = v;
        else if (k === 'relation') item.relation = v;
        else if (k === 'meetReason') item.meetReason = v;
        else if (ARRIVAL_FIELDS.some(([key]) => key === k)) item[k] = v;
      });
      if (item.mode) parsedGuests[guestId] = item;
    });

    return {
      profileName: safeText(fields['档案名']).trim(),
      free,
      detailLimit: free ? Number(fields['详细角色上限']) : 0,
      workId,
      work: config.name,
      version: config.version,
      chapter,
      chapterName: chapterLabel(workId, chapter),
      worldline,
      identity: {
        姓名: name,
        性别与代词: safeText(fields['性别与代词']).trim() || '男',
        年龄或外观年龄: Math.max(0, Math.min(9999, Number(fields['年龄或外观年龄']) || 18)),
        外貌: safeText(fields['外貌']).trim(),
        性格: safeText(fields['性格']).trim(),
        种族或出身: safeText(fields['种族或出身']).trim(),
        语言口音与称呼偏好: safeText(fields['语言、口音与称呼偏好']).trim(),
        身份来历: safeText(fields['身份来历']).trim() || '原作世界本地人',
      },
      origin: safeText(fields['来历补充']).trim(),
      location,
      customLocation,
      timePoint: normalizeStoryTime(fields['初始时间点'], chapter),
      customScene: safeText(fields['自定义开局场景']).trim(),
      abilities: sections.能力.map(parseAbility).filter(Boolean),
      items: sections.持有.map(parseItem).filter(Boolean),
      relationships: [...quick, ...sections.关系.map(parseRelationship).filter(Boolean)],
      guestSelections: normalizeGuestSelections(parsedGuests, workId),
    };
  }

  function openingAffinityForProfile(profile, opening) {
    const affinity = safeText(profile?.affinity).trim();
    if (!affinity || affinity === '不适用') return '不适用';
    const driver = safeText(profile?.driver).trim();
    const lowerDriver = driver.toLowerCase();
    const worldline = opening.worldline ?? {};
    const mode = safeText(worldline.原著主角处理模式).trim();
    if (mode === '扮演原著主角') {
      return affinity;
    }
    const maleProtagonistDriver = ALL_MALE_PROTAGONIST_NAMES.some(
      token => lowerDriver.includes(token.toLowerCase()),
    );
    const protagonistSeatOccupied = mode !== '不存在' || worldline.关键事件承担者 === '玩家';
    if (!protagonistSeatOccupied && (/主角位承担者/.test(driver) || maleProtagonistDriver)) {
      return '无链接';
    }
    if ((maleProtagonistDriver || /主角位承担者/.test(driver)) && (mode === '存在且顶替' || mode === '不存在')) {
      return '无链接';
    }
    return affinity;
  }

  // 路人先记落点，不为未相遇者建立关系、钱包或终端联系人。
  function distributeFreeCast(opening, roles, guests) {
    const pool = workChapters(opening.workId).slice(0, 6)
      .map(([, path]) => splitLocationPath(path).slice(0, 3).join('-'))
      .filter(path => path && !opening.location.startsWith(path));
    const sites = [...new Set(pool)];
    if (!sites.length) sites.push('附近聚落', '郊外道路');
    const cast = collectNativeCompanionCatalog(true).map(entry => entry.id)
      .concat(Object.keys(guests).filter(id => guests[id].mode !== 'disabled'));
    const spots = {};
    let offset = 0;
    for (const id of cast) {
      if (id === opening.worldline?.扮演原著主角ID || roles[id]?.当前在场 || spots[id]) continue;
      const site = sites[offset++ % sites.length];
      if (roles[id]) roles[id].所在地点 ||= site;
      else spots[id] = site;
    }
    return spots;
  }

  function applyOpeningState(statData, opening, profileLookup) {
    if (!statData || typeof statData !== 'object' || !opening) return false;
    statData.元数据 ??= {};
    if (statData.元数据.身份锁定 === true) return false;

    statData.元数据.schema版本 = 3;
    statData.元数据.卡版本 = BUILD;
    statData.元数据.身份锁定 = true;

    const { 外貌: openingAppearance = '', ...identityCore } = opening.identity ?? {};
    const prevAppearance = statData.身份?.外观与衣着 && typeof statData.身份.外观与衣着 === 'object'
      ? statData.身份.外观与衣着
      : {};
    statData.身份 = {
      ...(statData.身份 ?? {}),
      ...identityCore,
      阵营: safeText(statData.身份?.阵营).trim(),
      生死状态: safeText(statData.身份?.生死状态).trim() || '存活',
      所在地点: opening.location || safeText(statData.身份?.所在地点).trim(),
      当前目标: safeText(statData.身份?.当前目标).trim(),
      外观与衣着: {
        外貌: safeText(openingAppearance).trim() || safeText(prevAppearance.外貌).trim(),
        上装: safeText(prevAppearance.上装).trim(),
        下装: safeText(prevAppearance.下装).trim(),
        饰品: safeText(prevAppearance.饰品).trim(),
        其他: safeText(prevAppearance.其他).trim(),
      },
      已知信息: statData.身份?.已知信息 && typeof statData.身份.已知信息 === 'object' ? statData.身份.已知信息 : {},
      当前关系标签: statData.身份?.当前关系标签 && typeof statData.身份.当前关系标签 === 'object' ? statData.身份.当前关系标签 : {},
      开局设定摘要: [
        opening.profileName && `档案：${opening.profileName}`,
        `作品：${opening.work}`,
        `章节：第 ${opening.chapter} 章`,
        opening.location && `地点：${opening.location}`,
        opening.origin && `来历：${opening.origin}`,
      ].filter(Boolean).join('；'),
    };
    delete statData.身份.外貌;
    statData.世界 = {
      ...(statData.世界 ?? {}),
      作品ID: opening.workId,
      大版本: opening.work,
      小版本: opening.version,
      章节号: opening.chapter,
      章节名: opening.chapterName,
      地点: {
        id: opening.customLocation
          ? `${opening.workId}:custom:${opening.location}`
          : `${opening.workId}:chapter-${opening.chapter}`,
        显示名: opening.location,
      },
      时间点: normalizeStoryTime(opening.timePoint, opening.chapter),
      模式: opening.free ? '自由模式' : safeText(statData.世界?.模式).trim() || '主线',
    };
    const nextWorldline = {
      ...(statData.世界线 ?? {}),
      ...opening.worldline,
      扮演原著主角ID: safeText(opening.worldline?.扮演原著主角ID).trim(),
      是否是原著主角: opening.free ? Boolean(opening.worldline?.扮演原著主角ID) : isOriginalProtagonistIdentity(
        opening.workId,
        opening.identity.姓名,
        opening.worldline,
      ),
    };
    delete nextWorldline.原著主角是否存在;
    delete nextWorldline.顶替所有原著主角;
    delete nextWorldline.跨作品启用;
    statData.世界线 = nextWorldline;
    statData.控制 = {
      ...(statData.控制 ?? {}),
      自由模式: Boolean(opening.free),
      散落地点: {},
      详细角色上限: Math.max(1, Math.min(8, Math.round(opening.detailLimit || Number(statData.控制?.详细角色上限) || 3))),
      自由探索模式: Boolean(statData.控制?.自由探索模式),
      后日谈模式: Boolean(statData.控制?.后日谈模式),
      兽形情欲启用: Boolean(statData.控制?.兽形情欲启用),
      世界书条目覆盖: statData.控制?.世界书条目覆盖 && typeof statData.控制.世界书条目覆盖 === 'object' ? statData.控制.世界书条目覆盖 : {},
      手动固定详细角色: statData.控制?.手动固定详细角色 && typeof statData.控制.手动固定详细角色 === 'object' ? statData.控制.手动固定详细角色 : {},
      跨作品启用: Boolean(opening.free) || statData.控制?.跨作品启用 !== false,
    };
    delete statData.控制.战斗力结算版本;
    const chapterCode = `${workConfig(opening.workId).code}-C${String(opening.chapter).padStart(2, '0')}`;
    statData.剧情状态 = {
      ...(statData.剧情状态 ?? {}),
      长期目标: `推进第 ${opening.chapter} 章：${opening.chapterName}`,
      当前事件: `${chapterCode}-E01`,
      当前节点: `第 ${opening.chapter} 章开局阶段`,
      下一节点: `${chapterCode}-E02`,
      上一事件: '',
      上一节点: '',
      终止条件: '',
      章节可推进: false,
      章节推进依据: '',
      待处理事件: {},
      已完成角色事件: {},
      剧情触发器: statData.剧情状态?.剧情触发器 && typeof statData.剧情状态.剧情触发器 === 'object' ? statData.剧情状态.剧情触发器 : {},
    };

    if (opening.free) {
      Object.assign(statData.剧情状态, { 长期目标: '', 当前事件: '不明时空隧道', 当前节点: '散落各地', 下一节点: '' });
      Object.assign(statData.控制, { 后日谈模式: false, 自由探索模式: false });
    }

    const abilities = opening.abilities.length
      ? Object.fromEntries(opening.abilities.map(item => [item.name, {
        说明: item.summary,
        现实作用: item.summary,
        使用条件: item.limits,
        当前损耗: '',
      }]))
      : {};
    statData.能力 = {
      ...(statData.能力 ?? {}),
      能力条目: {
        ...(statData.能力?.能力条目 ?? {}),
        ...abilities,
      },
    };
    delete statData.能力.战斗力层级;

    const holdings = { 装备: {}, 背包: {}, 素材: {} };
    opening.items.forEach(item => {
      const bucket = (item.type === '武器' || item.type === '装备')
        ? '装备'
        : item.type === '素材'
          ? '素材'
          : '背包';
      const qtyMatch = safeText(item.limits).match(/(\d+)/);
      const count = qtyMatch ? Math.max(1, Math.min(999999, Math.trunc(Number(qtyMatch[1])))) : 1;
      holdings[bucket][item.name] = {
        显示名: item.name,
        数量: count,
        位置: bucket === '装备' ? (item.type === '武器' ? '主武器' : '随身') : '',
        描述: safeText(item.usage).trim(),
        品质: '普通',
        类型: item.type || (bucket === '装备' ? '装备' : bucket === '素材' ? '素材' : '道具'),
        标签: [],
        效果: safeText(item.limits).trim() ? { 说明: safeText(item.limits).trim() } : {},
        估值: 0,
        已装备: bucket === '装备',
        标星: false,
        来源: safeText(item.limits).trim() || '开局携带',
        剧情关键: false,
      };
    });
    const baseMoney = Number.isFinite(Number(statData.持有?.金钱))
      ? Math.max(0, Math.round(Number(statData.持有.金钱)))
      : 1500;
    const prevHc = statData.持有?.硬通货 && typeof statData.持有.硬通货 === 'object' ? statData.持有.硬通货 : {};
    const prevLedger = Array.isArray(statData.持有?._收支账本)
      ? statData.持有._收支账本
      : [];
    const nextHoldings = {
      ...(statData.持有 ?? {}),
      金钱: baseMoney,
      硬通货: {
        诺彭金币: Number.isFinite(Number(prevHc.诺彭金币)) ? Math.max(0, Math.round(Number(prevHc.诺彭金币))) : 0,
        以太结晶: Number.isFinite(Number(prevHc.以太结晶)) ? Math.max(0, Math.round(Number(prevHc.以太结晶))) : 0,
        起源碎片: Number.isFinite(Number(prevHc.起源碎片)) ? Math.max(0, Math.round(Number(prevHc.起源碎片))) : 10,
      },
      资产: { ...(statData.持有?.资产 ?? {}) },
      装备: { ...(statData.持有?.装备 ?? {}), ...holdings.装备 },
      背包: { ...(statData.持有?.背包 ?? {}), ...holdings.背包 },
      素材: { ...(statData.持有?.素材 ?? {}), ...holdings.素材 },
      _收支账本: prevLedger.slice(-10),
    };
    delete nextHoldings.道具;
    delete nextHoldings.武器;
    delete nextHoldings.收支账本;
    statData.持有 = nextHoldings;

    const extractRelationshipTarget = raw => {
      const { raw: text, stableId, bareName } = parseCompanionCharacterMeta(raw);
      return { raw: text, stableId, displayName: bareName };
    };
    const playerIdentityKeys = new Set([
      opening.identity.姓名,
      opening.identity.姓名 ? String(opening.identity.姓名).trim().toLowerCase() : '',
      opening.worldline?.扮演原著主角ID,
      opening.worldline?.扮演原著主角ID ? String(opening.worldline.扮演原著主角ID).trim().toLowerCase() : '',
    ].filter(Boolean));
    // 开局尚未提交，必须用本次选中的作品。档案未就绪时先留零，稍后由控制台补齐装备。
    const lookup = profileLookup || HOST.__XBW_CONSOLE__?.getCharacterProfile;
    const starterFields = profile => {
      const fields = { 金钱: 0, 硬通货: { 诺彭金币: 0, 以太结晶: 0, 起源碎片: 0 } };
      HOST.__XBW_CONSOLE__?.applyStarterLoadoutToRecord?.(fields, profile, statData.世界);
      return fields;
    };
    const relationships = Object.fromEntries(opening.relationships
      .map(item => ({ item, target: extractRelationshipTarget(item.character) }))
      .filter(({ target }) => opening.free && target.stableId
        ? target.stableId !== opening.worldline?.扮演原著主角ID : (
        !playerIdentityKeys.has(target.raw.toLowerCase())
        && !playerIdentityKeys.has(target.stableId.toLowerCase())
        && !playerIdentityKeys.has(target.displayName.toLowerCase())
      ))
      .map(({ item, target }) => {
        const name = target.displayName || target.raw;
        const profile = target.stableId
          ? lookup?.(target.stableId)
          : lookup?.(`${opening.workId}::${name}`) || lookup?.(name);
        const recordKey = target.stableId || profile?.id || target.raw;
        const displayName = profile?.name || target.displayName || target.raw;
        const affection = normalizeAffection(item.affection);
        const relationshipStage = affectionStageFor(affection);
        const trust = normalizeTrust(item.trust);
        const trustStage = trustStageFor(trust);
        const isPresent = inferOpeningRelationshipPresence(item);
        return [recordKey, {
          ...(displayName ? { 显示名: displayName } : {}),
          ...(profile?.gender ? { 性别: profile.gender } : {}),
          当前在场: isPresent,
          好感度: affection,
          _关系阶段: relationshipStage.name,
          信任度: trust,
          _信任阶段: trustStage.name,
          情欲度: 0,
          _情欲阶段: (profile?.hardDesireLocked || profile?.nonHumanDesire || profile?.desireLocked) ? '不适用' : '平静克制',
          当前态度: normalizePlayerAttitude(item.attitude, relationshipStage.attitude),
          生死状态: '存活',
          所在地点: isPresent ? (opening.location || '') : '',
          战力基准: profile?.combatPower || '',
          战力折损: 0,
          _战斗力: profile?.combatPower || '',
          御刃者契合度: openingAffinityForProfile(profile, opening),
          ...(profile?.body ? {
            身体资料: {
              身高: safeText(profile.body.身高).trim(),
              体重: safeText(profile.body.体重).trim(),
              躯体特征: safeText(profile.body.躯体特征).trim(),
              核心水晶: safeText(profile.body.核心水晶).trim(),
            },
          } : {}),
          ...starterFields(profile),
          已知信息: {
            开局档案: item.info || '无特别记录',
            ...(companionSource(recordKey, opening.workId, opening.free) ? {
              来源世界: companionSource(recordKey, opening.workId, opening.free),
              ...arrivalValues(item, true),
              ...(item.info && item.info !== '无特别记录' ? { 初遇缘由: item.info } : {}),
            } : {}),
          },
          当前关系标签: item.relation ? { [item.relation]: true } : {},
          详细版优先: false,
        }];
      }));
    const activeOpeningWork = WORKS[opening.workId] ? opening.workId : (WORKS[statData?.世界?.作品ID] ? statData.世界.作品ID : DEFAULT_WORK_ID);
    const normalizedGuests = normalizeGuestSelections(opening.guestSelections, activeOpeningWork);
    statData.元数据.异域来客配置 = normalizedGuests;
    persistOpeningGuestMetadata(normalizedGuests, activeOpeningWork);

    const guestReg = getGuestRegistryMap();
    const starterGuestEntries = {};
    Object.entries(normalizedGuests).forEach(([guestId, sel]) => {
      if (sel.mode !== 'starter') return;
      const entry = guestReg[guestId];
      if (!entry?.forms) return;
      const formsList = Object.values(entry.forms);
      const formObj = entry.forms[sel.initialForm] || formsList[0];
      if (!formObj) return;
      const aff = clampGuestPercent(sel.affection, entry.starterDefaults?.affection ?? 20);
      const trust = clampGuestPercent(sel.trust, entry.starterDefaults?.trust ?? 30);
      const affStage = affectionStageFor(aff);
      const trStage = trustStageFor(trust);
      const relLabel = safeText(sel.relation).trim() || '异界初遇的同行旅伴';
      const meetReasonText = safeText(sel.meetReason).trim() || DEFAULT_GUEST_MEETING;
      const isMinorLocked = Boolean(entry.hardDesireLocked || entry.safetyTier === 'minor');
      starterGuestEntries[guestId] = {
        ...starterFields(lookup?.(guestId)),
        显示名: formObj.displayName,
        当前形态: formObj.displayName,
        ...(formsList.length > 1 ? { 可用形态: formsList.map(f => f.displayName) } : {}),
        身份标签: formObj.title || '异域来客',
        性别: formObj.gender || '女',
        当前在场: entry.starterDefaults?.presence !== false,
        好感度: aff,
        _关系阶段: affStage.name,
        信任度: trust,
        _信任阶段: trStage.name,
        情欲度: isMinorLocked ? 0 : (entry.starterDefaults?.desire ?? 0),
        _情欲阶段: isMinorLocked ? '不适用' : '平静克制',
        当前态度: affStage.attitude,
        生死状态: '存活',
        所在地点: opening.location || '',
        战力基准: formObj.combatPower || 'T2 城市毁灭级·巅峰',
        战力折损: 0,
        _战斗力: formObj.combatPower || 'T2 城市毁灭级·巅峰',
        御刃者契合度: '不适用',
        身体资料: {
          身高: formObj.height || '',
          体重: formObj.weight || '',
          躯体特征: formObj.bodyMetrics || '',
          核心水晶: formObj.coreCrystal || '',
        },
        外观与衣着: {
          外貌: formObj.appearance || '',
          上装: formObj.outfitTop || '',
          下装: formObj.outfitBottom || '',
          饰品: formObj.outfitAccessory || '',
          其他: formObj.outfitOther || '',
        },
        已知信息: {
          来源世界: companionSource(guestId, activeOpeningWork),
          ...arrivalValues(sel, true),
          初遇缘由: meetReasonText,
        },
        当前关系标签: { [relLabel]: true },
        详细版优先: true,
      };
    });

    const nextRoles = {
      ...(statData.角色状态 ?? {}),
      ...relationships,
      ...starterGuestEntries,
    };
    delete nextRoles.__player__;
    if (opening.free) {
      statData.控制.散落地点 = distributeFreeCast(opening, nextRoles, normalizedGuests);
      for (const [id, role] of Object.entries(nextRoles)) {
        HOST.__XBW_CONSOLE__?.syncArrivalHistory?.(role, id, statData.世界);
      }
    }
    statData.角色状态 = nextRoles;
    return true;
  }

  async function applyOpeningGuestWorldbook(guestSelections) {
    const normalized = normalizeGuestSelections(guestSelections);
    const reg = getGuestRegistryMap();
    const enableUids = new Set();
    const disableUids = new Set();
    Object.entries(normalized).forEach(([guestId, sel]) => {
      const entry = reg[guestId];
      if (!entry?.forms) return;
      Object.values(entry.forms).forEach(form => {
        if (sel.mode === 'starter' && form.formId === sel.initialForm) {
          if (form.wbProId) enableUids.add(Number(form.wbProId));
          if (form.wbLiteId) disableUids.add(Number(form.wbLiteId));
        } else {
          if (form.wbProId) disableUids.add(Number(form.wbProId));
          if (form.wbLiteId) disableUids.add(Number(form.wbLiteId));
        }
      });
    });
    if (!enableUids.size && !disableUids.size) return false;
    if (typeof updateWorldbookWith !== 'function') return false;
    try {
      const boundName = typeof getCharWorldbookNames === 'function' ? getCharWorldbookNames('current')?.primary : '';
      if (!boundName) return false;
      await updateWorldbookWith(boundName, current => current.map(item => {
        const uid = Number(item?.uid ?? item?.id);
        if (enableUids.has(uid)) return { ...item, enabled: true };
        if (disableUids.has(uid)) return { ...item, enabled: false };
        return item;
      }));
      return true;
    } catch (error) {
      console.warn('[Xenoblade world] applyOpeningGuestWorldbook failed', error);
      return false;
    }
  }

  function hostChatMessages() {
    const messages = ctx?.chat;
    if (!Array.isArray(messages)) return [];
    return messages.map((message, messageId) => ({
      message_id: messageId,
      name: safeText(message.name),
      role: message.is_user ? 'user' : 'assistant',
      message: safeText(message.mes ?? message.message),
      data: message.variables?.[message.swipe_id ?? 0] ?? message.variables ?? {},
      extra: message.extra ?? {},
    }));
  }

  function getAllChatMessages() {
    const hostMessages = hostChatMessages();
    if (hostMessages.length) return hostMessages;
    if (typeof getChatMessages !== 'function') return [];
    try {
      return getChatMessages('0-');
    } catch {
      return [];
    }
  }

  function getChatMessage(messageId) {
    const hostMessages = hostChatMessages();
    const numericId = Number(messageId);
    if (Number.isInteger(numericId) && hostMessages[numericId]) return hostMessages[numericId];
    if (typeof getChatMessages !== 'function') return null;
    try {
      return getChatMessages(messageId)[0] ?? null;
    } catch {
      return null;
    }
  }

  function findOpeningMessage() {
    return getAllChatMessages().find(message => (
      message.role === 'user' && safeText(message.message).includes(OPENING_START)
    )) ?? null;
  }

  function findWritableMvuData() {
    if (!ensureMvuInstance()) return null;
    const attempts = [
      { type: 'message', message_id: 'latest' },
      { type: 'message', message_id: 0 },
      { type: 'chat' },
    ];
    for (const option of attempts) {
      try {
        const data = mvu.getMvuData(option);
        if (data?.stat_data && typeof data.stat_data === 'object') return { data, option };
      } catch {
        // Try the next supported scope.
      }
    }
    return null;
  }

  function isIdentityLocked() {
    const current = findWritableMvuData();
    return current?.data?.stat_data?.元数据?.身份锁定 === true;
  }

  function hideOpeningUi() {
    openingClosed = true;
    mounted = false;
    if (openingRootObserver) {
      openingRootObserver.disconnect();
      openingRootObserver = null;
    }
    DOC.querySelectorAll(`#${MOUNT_ID}`).forEach(element => element.remove());
    DOC.querySelectorAll('#xbw-opening-root').forEach(element => element.remove());
  }

  function refreshConsoleFromState(statData) {
    let attempts = 0;
    const refresh = async () => {
      const bridge = HOST.__XBW_CONSOLE__;
      if (bridge?.refreshStatusBars) {
        try {
          await bridge.refreshCharacterProfiles?.(true);
        } catch (error) {
          console.warn('[Xenoblade world] Opening profile hydration failed', error);
        }
        bridge.refreshStatusBars();
        bridge.stampLastUpdate?.();
        bridge.autoSwitchWorldbook?.(true);
        return;
      }
      if (attempts++ < 50) HOST.setTimeout(refresh, 100);
    };
    void refresh();
  }

  async function lockOpeningMessage(message = null) {
    if (isIdentityLocked()) {
      hideOpeningUi();
      return false;
    }
    const targetMessage = message ?? findOpeningMessage();
    const opening = parseOpeningMessage(targetMessage?.message);
    if (!opening) return false;
    if (identityLockBusy) return false;
    identityLockBusy = true;
    try {
      const bridge = HOST.__XBW_CONSOLE__;
      if (typeof bridge?.commitMvuChanges !== 'function') {
        throw new Error('统一提交网关尚未就绪，请稍后重试。');
      }
      const current = findWritableMvuData();
      if (!current) return false;
      const openingTarget = captureMvuTarget(current.option);
      if (current.data?.stat_data?.元数据?.身份锁定 === true) {
        hideOpeningUi();
        return false;
      }
      if (typeof bridge?.refreshCharacterProfiles === 'function') {
        try {
          await bridge.refreshCharacterProfiles(false);
        } catch (error) {
          console.warn('[Xenoblade world] Opening profile preload failed', error);
        }
      }
      const profileLookup = typeof bridge?.getCharacterProfile === 'function'
        ? (...keys) => bridge.getCharacterProfile(...keys)
        : null;
      openingTarget.assertCurrent();
      const result = await bridge.commitMvuChanges(
        data => applyOpeningState(data.stat_data, opening, profileLookup),
        {
          source: 'opening-identity-lock',
          option: current.option,
          deferWhenUnavailable: true,
        },
      );
      if (result.deferred) return false;
      const changed = Boolean(result.changed);
      const state = result.data?.stat_data;
      if (changed || isIdentityLocked()) {
        await applyOpeningGuestWorldbook(opening.guestSelections);
        openingTarget.assertCurrent();
        hideOpeningUi();
        bridge.refreshStatusBars?.(state);
        refreshConsoleFromState(state);
      }
      return changed;
    } catch (error) {
      console.error('[Xenoblade world] Opening identity lock failed', error);
      HOST.toastr?.error?.(`身份锁定失败：${error.message}`);
      return false;
    } finally {
      identityLockBusy = false;
    }
  }

  function lockOpeningInMvuData() {
    if (isIdentityLocked()) {
      hideOpeningUi();
      return false;
    }
    if (!findOpeningMessage()) return false;
    void lockOpeningMessage().catch(error => {
      console.warn('[Xenoblade world] Delayed opening lock failed', error);
    });
    return false;
  }

  async function lockOpeningAfterSend(messageId) {
    if (isIdentityLocked()) {
      hideOpeningUi();
      return;
    }
    for (let attempt = 0; attempt < 20; attempt++) {
      if (isIdentityLocked()) {
        hideOpeningUi();
        return;
      }
      const message = getChatMessage(messageId) ?? findOpeningMessage();
      if (message?.role === 'user' && safeText(message.message).includes(OPENING_START)) {
        const changed = await lockOpeningMessage(message);
        if (changed || isIdentityLocked()) return;
      }
      await new HOST.Promise(resolve => HOST.setTimeout(resolve, 100));
    }
  }

  function syncPlayedProtagonistOptions(root, preferredId = '') {
    const select = $(root, '#xbw-played-protagonist');
    if (!select) return null;
    const workId = WORKS[$(root, '#xbw-opening-work')?.value] ? $(root, '#xbw-opening-work').value : DEFAULT_WORK_ID;
    const currentVal = safeText(preferredId || select.value).trim();
    const inWork = PLAYABLE_PROTAGONISTS.filter(item => item.works.includes(workId));
    const otherWorks = PLAYABLE_PROTAGONISTS.filter(item => !item.works.includes(workId));
    select.replaceChildren();
    const makeGroup = (label, items) => {
      const group = DOC.createElement('optgroup');
      group.label = label;
      items.forEach(item => {
        const opt = DOC.createElement('option');
        opt.value = item.id;
        const workLabel = item.works.includes(workId) ? workConfig(workId).name : workConfig(item.primaryWork).name;
        opt.textContent = `${item.name}（${workLabel} · ${item.roleLabel}）`;
        group.append(opt);
      });
      return group;
    };
    if (inWork.length) select.append(makeGroup(`当前所选作品 · ${workConfig(workId).name}`, inWork));
    if (otherWorks.length) select.append(makeGroup('其他作品原著主角（选择后自动切换作品）', otherWorks));
    const chosen = playableProtagonistById(currentVal) || defaultPlayedProtagonistForWork(workId);
    if (chosen) select.value = chosen.id;
    return chosen;
  }

  function syncOpeningSummaryRibbon(root) {
    const workId = WORKS[$(root, '#xbw-opening-work')?.value] ? $(root, '#xbw-opening-work').value : DEFAULT_WORK_ID;
    const mode = deriveIdentityFlowMode({ protagonistMode: $(root, '#xbw-protagonist-mode')?.value });
    const preset = playableProtagonistById($(root, '#xbw-played-protagonist')?.value);
    const chapterNo = Number($(root, '#xbw-opening-chapter')?.value) || 1;

    const workChip = $(root, '#xbw-chip-work');
    if (workChip) workChip.textContent = ($(root, '#xbw-opening-mode')?.value === 'free' ? '自由模式 · ' : '') + workConfig(workId).name;
    const modeChip = $(root, '#xbw-chip-mode');
    if (modeChip) {
      modeChip.textContent = mode === 'play_original'
        ? `扮演本人 · ${preset?.name || '原著主角'}`
        : mode === 'coexist'
          ? '原著主角共存'
          : mode === 'absent'
            ? '原著男主不存在'
            : '顶替原著男主';
    }
    const chapterChip = $(root, '#xbw-chip-chapter');
    if (chapterChip) chapterChip.textContent = chapterLabel(workId, chapterNo);
    syncWorkTheme(root);
  }

  function syncAutoDynamicList(root, kind, items, presetId, { forceReplace = false } = {}) {
    if (kind === 'relationship' && root._xbwCompanionCtrl) {
      return root._xbwCompanionCtrl.syncAutoRelationships(items, presetId, { forceReplace });
    }
    const list = $(root, `.xbw-dynamic-list[data-kind="${kind}"]`);
    if (!list) return false;
    const keyField = kind === 'relationship' ? 'character' : 'name';
    const existingRows = $$(list, '.xbw-dynamic-row');
    if (forceReplace) {
      list.replaceChildren(...items.map(item => makeDynamicRow(kind, item, { autoPresetId: presetId })));
      return true;
    }
    const manualRows = existingRows.filter(row => !row.dataset.xbwAutoPreset);
    const manualKeys = new Set(
      manualRows
        .map(row => safeText(row.querySelector(`[name="${keyField}"]`)?.value).trim().toLowerCase())
        .filter(Boolean),
    );
    const autoRows = items
      .filter(item => !manualKeys.has(safeText(item?.[keyField]).trim().toLowerCase()))
      .map(item => makeDynamicRow(kind, item, { autoPresetId: presetId }));
    list.replaceChildren(...autoRows, ...manualRows);
    return true;
  }

  function applyPlayedProtagonistPreset(root, preset, { onlyIfEmptyOrPreset = false, workId = '' } = {}) {
    if (!preset) return false;
    const resolvedWork = WORKS[workId]
      ? workId
      : WORKS[$(root, '#xbw-opening-work')?.value]
        ? $(root, '#xbw-opening-work').value
        : preset.primaryWork;
    const set = (selector, value) => {
      const element = $(root, selector);
      if (element) element.value = value ?? '';
    };

    const nameEl = $(root, '[name="identity.name"]');
    const currentName = safeText(nameEl?.value).trim();
    const isPresetName = !currentName || PLAYABLE_PROTAGONISTS.some(
      item => item.aliases.some(alias => alias.toLowerCase() === currentName.toLowerCase()),
    );
    let identityUpdated = false;
    if (!onlyIfEmptyOrPreset || isPresetName) {
      set('[name="identity.name"]', preset.name);
      set('[name="identity.pronoun"]', preset.pronoun);
      set('[name="identity.age"]', preset.age);
      set('[name="identity.appearance"]', preset.appearance);
      set('[name="identity.personality"]', preset.personality);
      set('[name="identity.raceOrigin"]', preset.raceOrigin);
      set('[name="identity.languageAndAddress"]', preset.languageAndAddress);
      set('[name="identity.originType"]', '原作世界本地人');
      set('[name="origin.summary"]', preset.originSummary);
      identityUpdated = true;
    }

    const openingDefaults = protagonistOpeningDefaults(preset, resolvedWork);
    let openingUpdated = false;
    if (openingDefaults) {
      const chapterEl = $(root, '#xbw-opening-chapter');
      if (chapterEl) {
        chapterEl.value = String(openingDefaults.chapter);
        chapterEl.dispatchEvent(new HOST.Event('change', { bubbles: true }));
      }
      const locationEl = $(root, '[name="opening.location"]');
      if (locationEl) {
        const curLoc = safeText(locationEl.value).trim();
        const canReplaceLoc = !onlyIfEmptyOrPreset
          || !curLoc
          || Boolean(locationEl.dataset.xbwAutoPreset)
          || PRESET_OPENING_LOCATIONS.has(curLoc);
        if (canReplaceLoc) {
          locationEl.value = openingDefaults.location;
          locationEl.dataset.xbwAutoPreset = preset.id;
          openingUpdated = true;
        }
      }
      const sceneEl = $(root, '[name="opening.customScene"]');
      if (sceneEl) {
        const curScene = safeText(sceneEl.value).trim();
        const canReplaceScene = !onlyIfEmptyOrPreset
          || !curScene
          || Boolean(sceneEl.dataset.xbwAutoPreset)
          || PRESET_OPENING_SCENES.has(curScene);
        if (canReplaceScene) {
          sceneEl.value = openingDefaults.scene;
          sceneEl.dataset.xbwAutoPreset = preset.id;
          openingUpdated = true;
        }
      }
      const forceLists = !onlyIfEmptyOrPreset;
      syncAutoDynamicList(root, 'ability', openingDefaults.abilities, preset.id, { forceReplace: forceLists });
      syncAutoDynamicList(root, 'item', openingDefaults.items, preset.id, { forceReplace: forceLists });
      const companions = openingDefaults.relationships.map(item => ({
        ...item, character: item.character.replace(/XB1-CHAR-(?:SHULK|MELIA)-001/g,
          id => freeEraId(id, resolvedWork, $(root, '#xbw-opening-mode').value === 'free')),
      }));
      syncAutoDynamicList(root, 'relationship', companions, preset.id, { forceReplace: forceLists });
      openingUpdated = true;
    }

    syncOpeningSummaryRibbon(root);
    const status = $(root, '#xbw-status');
    if (status && (identityUpdated || openingUpdated)) {
      const chapText = openingDefaults ? chapterLabel(openingDefaults.workId, openingDefaults.chapter) : '';
      const kitSummary = openingDefaults
        ? `${openingDefaults.abilities.length} 项能力、${openingDefaults.items.length} 件装备、${openingDefaults.relationships.length} 段初始关系`
        : '';
      status.textContent = chapText
        ? `已带入「${preset.name}」人设、起点（${chapText}）及 ${kitSummary}，可在下方自由微调。`
        : `已带入原著主角「${preset.name}」基础设定，可在下方自由微调。`;
    }
    return identityUpdated || openingUpdated;
  }

  function profileToForm(root, profile) {
    root.dataset.loadingProfile = '1';
    try {
      const set = (selector, value) => {
        const element = $(root, selector);
        if (element) element.value = value ?? '';
      };
      const mode = deriveIdentityFlowMode(profile.identityFlow);
      root._modeRosters = {};
      set('#xbw-opening-mode', profile.opening.mode || 'main');
      root._xbwCompanionCtrl?.setMode(profile.opening.mode === 'free');
      set('[name="opening.work"]', profile.opening.workId || DEFAULT_WORK_ID);
      $(root, '#xbw-opening-work')?.dispatchEvent(new HOST.Event('change', { bubbles: true }));
      set('#xbw-protagonist-mode', mode);
      syncPlayedProtagonistOptions(root, profile.identityFlow.playedProtagonistId);
      set('#xbw-event-bearer', profile.identityFlow.originalEventBearer);
      set('[name="identity.name"]', profile.identity.name);
      set('[name="identity.pronoun"]', profile.identity.pronoun);
      set('[name="identity.age"]', profile.identity.age);
      set('[name="identity.appearance"]', profile.identity.appearance);
      set('[name="identity.personality"]', profile.identity.personality);
      set('[name="identity.raceOrigin"]', profile.identity.raceOrigin);
      set('[name="identity.languageAndAddress"]', profile.identity.languageAndAddress);
      set('[name="identity.originType"]', profile.identity.originType);
      set('[name="origin.summary"]', profile.origin.summary);
      set('[name="opening.chapter"]', profile.opening.chapter);
      $(root, '#xbw-opening-chapter')?.dispatchEvent(new HOST.Event('change', { bubbles: true }));
      const locationEl = $(root, '[name="opening.location"]');
      if (locationEl) {
        locationEl.value = profile.opening.location ?? '';
        delete locationEl.dataset.xbwAutoPreset;
      }
      set('[name="opening.timePoint"]', profile.opening.timePoint);
      const sceneEl = $(root, '[name="opening.customScene"]');
      if (sceneEl) {
        sceneEl.value = profile.opening.customScene ?? '';
        delete sceneEl.dataset.xbwAutoPreset;
      }
      set('[name="generationSettings.detailedCharacterLimit"]', profile.generationSettings.detailedCharacterLimit);

      const abilityList = $(root, '.xbw-dynamic-list[data-kind="ability"]');
      const itemList = $(root, '.xbw-dynamic-list[data-kind="item"]');
      const relationList = $(root, '.xbw-dynamic-list[data-kind="relationship"]');
      abilityList?.replaceChildren(...profile.abilities.map(item => makeDynamicRow('ability', item)));
      itemList?.replaceChildren(...profile.items.map(item => makeDynamicRow('item', item)));
      if (root._xbwCompanionCtrl) {
        root._xbwCompanionCtrl.writeRelationships(profile.relationships);
      } else if (relationList) {
        relationList.replaceChildren(...profile.relationships.map(item => makeDynamicRow('relationship', item)));
      }
      root._xbwGuestCtrl?.writeAll?.(profile.guestSelections, profile.opening.workId);
      refreshIdentityFlow(root);
    } finally {
      delete root.dataset.loadingProfile;
    }
  }

  function readGuestSelectionsFromDom(root) {
    if (root._xbwGuestCtrl) return root._xbwGuestCtrl.readAll();
    const out = {};
    const workId = WORKS[$(root, '[name="opening.work"]')?.value] ? $(root, '[name="opening.work"]').value : DEFAULT_WORK_ID;
    $$(root, '.xbw-guest-card[data-guest-id]').forEach(card => {
      const guestId = card.dataset.guestId;
      if (!guestId) return;
      const activeMode = card.querySelector('.xbw-guest-mode-btn.is-active')?.dataset?.guestMode || 'pool_only';
      const affEl = card.querySelector('[data-guest-affection]');
      const trustEl = card.querySelector('[data-guest-trust]');
      const relEl = card.querySelector('[data-guest-relation]');
      const reasonEl = card.querySelector('[data-guest-meet-reason]');
      const reg = getGuestRegistryMap();
      const entry = reg[guestId];
      out[guestId] = {
        mode: activeMode,
        initialForm: entry?.defaultFormId || Object.keys(entry?.forms || {})[0] || 'cartethyia',
        ...(affEl ? { affection: affEl.value } : {}),
        ...(trustEl ? { trust: trustEl.value } : {}),
        ...(relEl ? { relation: relEl.value } : {}),
        ...(reasonEl ? { meetReason: reasonEl.value } : {}),
      };
    });
    return normalizeGuestSelections(out, workId);
  }

  function formToProfile(root, current) {
    const value = selector => $(root, selector)?.value ?? '';
    const rows = kind => $$(root, `.xbw-dynamic-list[data-kind="${kind}"] .xbw-dynamic-row`).map(row => {
      const item = {};
      $$(row, '[name]').forEach(element => {
        item[element.name] = element.type === 'number' ? Number(element.value) : element.value;
      });
      return item;
    });
    const workId = WORKS[value('[name="opening.work"]')] ? value('[name="opening.work"]') : DEFAULT_WORK_ID;
    const config = workConfig(workId);
    const chapter = Math.max(1, Math.min(config.chapters.length, Number(value('[name="opening.chapter"]')) || 1));
    const protagonistMode = deriveIdentityFlowMode({ protagonistMode: value('#xbw-protagonist-mode') });
    return normalizeProfile({
      ...current,
      updatedAt: nowIso(),
      identityFlow: {
        protagonistMode,
        playedProtagonistId: protagonistMode === 'play_original'
          ? (value('#xbw-played-protagonist') || defaultPlayedProtagonistForWork(workId).id)
          : '',
        protagonistExists: protagonistMode === 'absent' ? 'no' : 'yes',
        replaceAllProtagonists: protagonistMode === 'replace' ? 'yes' : 'no',
        originalEventBearer: value('#xbw-event-bearer') || 'player',
      },
      identity: {
        name: value('[name="identity.name"]').trim(),
        pronoun: value('[name="identity.pronoun"]') || '男',
        age: Number(value('[name="identity.age"]')) || 18,
        appearance: value('[name="identity.appearance"]'),
        personality: value('[name="identity.personality"]'),
        raceOrigin: value('[name="identity.raceOrigin"]'),
        languageAndAddress: value('[name="identity.languageAndAddress"]'),
        originType: value('[name="identity.originType"]') || '原作世界本地人',
      },
      origin: {
        summary: value('[name="origin.summary"]'),
      },
      opening: {
        mode: value('#xbw-opening-mode'),
        workId,
        work: config.name,
        version: config.version,
        chapter,
        chapterName: chapterLabel(workId, chapter),
        location: value('[name="opening.location"]'),
        timePoint: normalizeStoryTime(value('[name="opening.timePoint"]'), chapter),
        customScene: value('[name="opening.customScene"]'),
      },
      generationSettings: {
        detailedCharacterLimit: Math.max(1, Math.min(8, Number(value('[name="generationSettings.detailedCharacterLimit"]')) || 3)),
      },
      abilities: rows('ability'),
      items: rows('item'),
      relationships: (root._xbwCompanionCtrl ? root._xbwCompanionCtrl.readRelationships() : rows('relationship')).map(item => ({
        ...item,
        present: inferOpeningRelationshipPresence(item),
      })),
      guestSelections: readGuestSelectionsFromDom(root),
    });
  }

  function refreshIdentityFlow(root) {
    const free = $(root, '#xbw-opening-mode')?.value === 'free';
    const selector = $(root, '#xbw-protagonist-mode');
    for (const opt of selector.querySelectorAll('option')) {
      opt.hidden = opt.disabled = free && ['absent', 'replace'].includes(opt.value);
    }
    if (free && selector.value !== 'play_original') selector.value = 'coexist';
    const mode = deriveIdentityFlowMode({ protagonistMode: $(root, '#xbw-protagonist-mode')?.value });
    const playedField = $(root, '#xbw-played-protagonist-field');
    const playedSelect = $(root, '#xbw-played-protagonist');
    const bearerField = $(root, '#xbw-event-bearer-field');
    const bearer = $(root, '#xbw-event-bearer');
    const note = $(root, '#xbw-protagonist-note');

    const isPlayOriginal = mode === 'play_original';
    const isAbsent = mode === 'absent';
    if (playedField) playedField.hidden = !isPlayOriginal;
    if (playedSelect) playedSelect.disabled = !isPlayOriginal;
    if (bearerField) bearerField.hidden = !isAbsent;
    if (bearer) bearer.disabled = !isAbsent;

    if (note) {
      if (isPlayOriginal) {
        const preset = playableProtagonistById(playedSelect?.value);
        note.textContent = preset
          ? `你将直接扮演「${preset.name}」本人，承接其原生人际圈与剧情位；系统会自动关闭「${preset.name}」的同名 NPC 世界书条目，其余所有原作同伴与女主照常互动。`
          : '你将直接扮演所选原著主角本人，系统自动关闭对应同名 NPC 条目，其余原作角色照常保留。';
      } else if (mode === 'coexist') {
        note.textContent = '全作原著主角（含所有男主与女主）均正常存在并保留原位，你以原创身份自由介入，不强行将原著主角剧情套在你身上。';
      } else if (isAbsent) {
        note.textContent = '全作原著男主（修尔克、莱克斯、诺亚、克罗斯、阿德尔、马修，含 FR 前辈）均不登场，各作女主（弥央、梅里亚、劳拉等）全部正常保留；关键事件由其他原作角色承担时保留玩家可见参与点。';
      } else {
        note.textContent = '默认模式：你以原创身份取代本作主角位，全作原著男主（含 FR 前辈修尔克/莱克斯）同步隐藏不登场，各作女主（弥央、梅里亚、劳拉、焰、光、菲奥伦等）全部正常保留。';
      }
    }
    if (free && note) note.textContent = isPlayOriginal
      ? '只排除你正在扮演的这一位。另一个年代的你仍能出现，记忆、物品与关系各自独立。'
      : '七作的主角都保留。不同年代的同一人可以相遇，记忆与关系各自独立。未勾选的人散落各地。';
    root._xbwCompanionCtrl?.setMode(free, isPlayOriginal ? freeEraId(playedSelect.value, $(root, '#xbw-opening-work').value, free) : '');
    // 手选同伴切换作品后继续保留，立刻更新本地人和跨作来客各自可填的字段。
    root.querySelectorAll('.xbw-companion-card').forEach(card => card._refreshArrival?.());
    syncOpeningSummaryRibbon(root);
  }

  function isDependencyError(item) {
    return !item || !item.ok;
  }

  function isDependencyWarning(item) {
    return Boolean(item && item.ok && (item.warn || item.status === 'warn' || item.level === 'warn'));
  }

  function updateDependencyPanel(root) {
    const panel = $(root, '#xbw-dependency-status');
    if (!panel) return;
    const issues = dependencyState.filter(item => isDependencyError(item) || isDependencyWarning(item));
    const errorCount = issues.filter(isDependencyError).length;
    const warnCount = issues.length - errorCount;
    const okCount = Math.max(0, dependencyState.length - issues.length);

    panel.replaceChildren();
    if (!dependencyState.length || !issues.length) {
      panel.hidden = true;
      panel.setAttribute('aria-hidden', 'true');
      delete panel.dataset.level;
    } else {
      panel.hidden = false;
      panel.removeAttribute('aria-hidden');
      panel.dataset.level = errorCount > 0 ? 'error' : 'warn';

      const summary = uiEl('div', 'xbw-dep-summary');
      const parts = [];
      if (errorCount > 0) parts.push(`${errorCount} 项异常需处理`);
      if (warnCount > 0) parts.push(`${warnCount} 项警告`);
      summary.append(DOC.createTextNode(`运行环境自检：${parts.join('、')}`));
      if (okCount > 0) {
        summary.append(uiEl('span', 'xbw-dep-summary-ok', ` · 其余 ${okCount} 项运行环境正常`));
      }

      const list = uiEl('div', 'xbw-dep-list');
      issues.forEach(item => {
        const isErr = isDependencyError(item);
        const row = DOC.createElement('div');
        row.className = isErr ? 'xbw-check xbw-error' : 'xbw-check xbw-warn';
        const title = DOC.createElement('span');
        title.className = 'xbw-check-title';
        title.textContent = `${isErr ? '未通过' : '警告'}：${item.label}`;
        row.append(title);
        if (item.hint) {
          const help = DOC.createElement('small');
          help.textContent = item.hint;
          row.append(help);
        }
        list.append(row);
      });
      panel.append(summary, list);
    }

    const blocked = dependencyState.some(item => isDependencyError(item));
    const confirmButton = $(root, '#xbw-confirm');
    if (confirmButton) {
      confirmButton.disabled = blocked;
      confirmButton.title = blocked ? '必需依赖未就绪，已阻止开局。' : '';
    }
  }

  function dependencyReady() {
    return dependencyState.length > 0 && dependencyState.every(item => item.ok);
  }

  function clearDependencyRecovery() {
    if (dependencyRecoveryTimer !== null) {
      HOST.clearTimeout(dependencyRecoveryTimer);
      dependencyRecoveryTimer = null;
    }
    dependencyRecoveryAttempts = 0;
  }

  function scheduleDependencyRecovery(delay = 750) {
    if (dependencyRecoveryTimer !== null || dependencyReady() || isIdentityLocked()) return;
    dependencyRecoveryTimer = HOST.setTimeout(async () => {
      dependencyRecoveryTimer = null;
      if (dependencyReady() || isIdentityLocked()) {
        clearDependencyRecovery();
        return;
      }
      dependencyRecoveryAttempts += 1;
      try {
        await refreshDependencies();
      } catch (error) {
        console.warn('[Xenoblade world] Dependency retry failed', error);
      }
      if (!dependencyReady() && dependencyRecoveryAttempts < 120 && !isIdentityLocked()) {
        scheduleDependencyRecovery(Math.min(5000, 750 + dependencyRecoveryAttempts * 250));
        return;
      }
      clearDependencyRecovery();
    }, delay);
  }

  function updateProfileSelect(root, store, settings) {
    const select = $(root, '#xbw-profile-select');
    select.replaceChildren();
    store.profiles.forEach(profile => {
      const item = DOC.createElement('option');
      item.value = profile.profileId;
      item.textContent = `${profile.profileName} · ${profile.identity.name || '未命名'}`;
      select.append(item);
    });
    if (settings.selectedProfileId && store.profiles.some(profile => profile.profileId === settings.selectedProfileId)) {
      select.value = settings.selectedProfileId;
    } else if (store.profiles[0]) {
      settings.selectedProfileId = store.profiles[0].profileId;
      select.value = store.profiles[0].profileId;
    }
  }

  async function confirmAction(title, text) {
    if (!ctx?.Popup?.show?.confirm) return HOST.confirm(text);
    const result = await ctx.Popup.show.confirm(title, text, { wide: false });
    return result === (ctx.POPUP_RESULT?.AFFIRMATIVE ?? 1);
  }

  function download(filename, content) {
    const blob = new HOST.Blob([content], { type: 'application/json;charset=utf-8' });
    const url = HOST.URL.createObjectURL(blob);
    const anchor = DOC.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    HOST.setTimeout(() => HOST.URL.revokeObjectURL(url), 1000);
  }

  async function injectOpening(text, root) {
    const target = DOC.querySelector('#send_textarea');
    if (!target) return { ok: false, reason: '未找到酒馆输入栏。' };
    if (target.value.trim()) {
      const replace = await confirmAction('输入栏已有内容', '默认不会覆盖你的内容。是否用生成的玩家开场替换当前输入？选择取消时，生成文本仍保留在预览区，可手动复制。');
      if (!replace) {
        try {
          await HOST.navigator.clipboard.writeText(text);
        } catch {
          // The preview remains available for manual copy.
        }
        return { ok: false, reason: '已保留原输入栏内容，生成文本保留在预览区。' };
      }
    }
    target.value = text;
    target.dispatchEvent(new HOST.Event('input', { bubbles: true }));
    target.focus();
    const chatId = safeText(ctx?.chatId || ctx?.getCurrentChatId?.() || 'current');
    getStorage()?.setItem(`${PREPARED_PREFIX}${chatId}`, nowIso());
    return { ok: true };
  }

  async function mountOpening() {
    if (openingClosed || mounted) return;
    const messages = getAllChatMessages();
    if (messages.some(message => message.role === 'user' && safeText(message.message).includes(OPENING_START))) return;
    if (isIdentityLocked()) return;
    const firstMessage = messages.find(message => message.message_id === 0);
    if (firstMessage && !safeText(firstMessage.message).includes(MOUNT_ID) && !safeText(firstMessage.message).includes(OPENING_START)) return;

    const rendered = DOC.querySelector('.mes[mesid="0"] .mes_text');
    const mount = rendered?.querySelector(MOUNT_SELECTOR) || rendered?.querySelector('[data-xbw-opening="1"]');
    if (!rendered || !mount) return;
    mounted = true;

    const root = DOC.createElement('div');
    root.id = 'xbw-opening-root';
    root.className = 'xbw-root';
    activeRoot = root;
    buildOpeningShell(root);
    mount.replaceWith(root);

    const body = $(root, 'main.xbw-body');
    const profileSection = section('档案管理', '档案', 'profile');
    const profileActions = addProfileActions(profileSection);
    const identitySection = section('作品版本与原著主角', '01', 'hero');
    const openingSection = section('开局章节与初始场景', '02');
    const openingControls = addOpeningFields(openingSection, identitySection);
    const workGallery = addWorkGallery(root, openingControls.work);
    const workField = openingControls.work.closest('.xbw-field');
    if (workField && workField.parentNode === identitySection) {
      identitySection.insertBefore(workGallery, workField);
    } else {
      identitySection.prepend(workGallery);
    }
    const identityControls = addIdentityFlow(identitySection);
    const limit = addLimitField(openingSection);
    let scheduleDraftSaveRef = () => {};
    const companionSection = section('初始同行角色与关系', '同行');
    const companionCtrl = addCompanionHubSection(
      companionSection,
      () => scheduleDraftSaveRef(),
      () => openingControls.work.value || DEFAULT_WORK_ID,
    );
    root._xbwCompanionCtrl = companionCtrl;
    root._xbwGuestCtrl = companionCtrl.guestApi;
    const basicSection = section('基本身份', '03');
    addBasicFields(basicSection);
    const originSection = section('身份来历', '04');
    addOriginFields(originSection);
    const ability = addDynamicSection(body, '初始能力与限制（可选）', 'ability', '05');
    const items = addDynamicSection(body, '初始物品与装备（可选）', 'item', '06');
    body.prepend(profileSection, identitySection, openingSection, companionSection, basicSection, originSection, ability.sectionEl, items.sectionEl);

    const settings = loadSettings();
    limit.value = settings.detailedCharacterLimit;
    let store = loadProfileStore();
    if (!store.profiles.length) {
      store.profiles.push(blankProfile());
      saveProfileStore(store);
    }
    settings.selectedProfileId ||= store.profiles[0].profileId;
    updateProfileSelect(root, store, settings);
    const selectedProfile = store.profiles.find(profile => profile.profileId === settings.selectedProfileId) || store.profiles[0];
    profileToForm(root, loadDraft(selectedProfile.profileId) || selectedProfile);
    updateDependencyPanel(root);

    const currentProfile = () => store.profiles.find(profile => profile.profileId === settings.selectedProfileId) || store.profiles[0];
    const persistCurrent = () => {
      const profile = formToProfile(root, currentProfile());
      const index = store.profiles.findIndex(item => item.profileId === profile.profileId);
      if (index >= 0) store.profiles[index] = profile;
      else store.profiles.push(profile);
      saveProfileStore(store);
      saveSettings(settings);
      updateProfileSelect(root, store, settings);
      return profile;
    };
    let draftTimer = null;
    const flushDraft = () => {
      if (draftTimer) {
        HOST.clearTimeout(draftTimer);
        draftTimer = null;
      }
      saveDraft(formToProfile(root, currentProfile()));
    };
    activeDraftFlush = flushDraft;
    const scheduleDraftSave = () => {
      if (draftTimer) HOST.clearTimeout(draftTimer);
      draftTimer = HOST.setTimeout(flushDraft, 150);
    };
    scheduleDraftSaveRef = scheduleDraftSave;

    root.addEventListener('input', scheduleDraftSave);
    root.addEventListener('change', scheduleDraftSave);

    const clearAutoPresetOpeningFields = ({ resetChapter = false } = {}) => {
      if (openingControls.location?.dataset.xbwAutoPreset) {
        openingControls.location.value = '';
        delete openingControls.location.dataset.xbwAutoPreset;
      }
      if (openingControls.customScene?.dataset.xbwAutoPreset) {
        openingControls.customScene.value = '';
        delete openingControls.customScene.dataset.xbwAutoPreset;
      }
      $$(root, '.xbw-dynamic-row[data-xbw-auto-preset]').forEach(row => row.remove());
      root._xbwCompanionCtrl?.clearAutoRelationships?.();
      if (resetChapter && openingControls.chapter) {
        openingControls.chapter.value = '1';
        openingControls.syncLocationPlaceholder();
      }
    };

    openingControls.mode.addEventListener('change', () => {
      const free = openingControls.mode.value === 'free';
      const rosters = root._modeRosters;
      const previous = rosters[free ? 'main' : 'free'] = {
        mode: identityControls.mode.value,
        items: companionCtrl.readRelationships(), guests: companionCtrl.readGuests(),
      };
      const next = rosters[openingControls.mode.value];
      identityControls.mode.value = next?.mode || (previous.mode === 'play_original' ? previous.mode : free ? 'coexist' : 'replace');
      companionCtrl.setMode(free);
      companionCtrl.writeRelationships(next?.items || previous.items.filter(item => !item.quick));
      companionCtrl.writeGuests(next?.guests || (free ? previous.guests : defaultGuestSelections()));
      refreshIdentityFlow(root);
      scheduleDraftSave();
    });
    identityControls.mode.addEventListener('change', () => {
      const mode = deriveIdentityFlowMode({ protagonistMode: identityControls.mode.value });
      if (mode === 'play_original') {
        const workId = WORKS[openingControls.work.value] ? openingControls.work.value : DEFAULT_WORK_ID;
        const chosen = syncPlayedProtagonistOptions(root, identityControls.playedSelect.value);
        applyPlayedProtagonistPreset(root, chosen, { onlyIfEmptyOrPreset: true, workId });
      } else {
        clearAutoPresetOpeningFields({ resetChapter: true });
      }
      refreshIdentityFlow(root);
      scheduleDraftSave();
    });
    identityControls.playedSelect.addEventListener('change', () => {
      const chosen = playableProtagonistById(identityControls.playedSelect.value);
      const workSelect = openingControls.work;
      if (chosen && workSelect && !chosen.works.includes(workSelect.value)) {
        workSelect.value = chosen.primaryWork;
        openingControls.syncChapterOptions();
        syncPlayedProtagonistOptions(root, chosen.id);
      }
      const resolvedWork = WORKS[workSelect?.value] ? workSelect.value : chosen?.primaryWork || DEFAULT_WORK_ID;
      applyPlayedProtagonistPreset(root, chosen, { onlyIfEmptyOrPreset: true, workId: resolvedWork });
      refreshIdentityFlow(root);
      scheduleDraftSave();
    });
    identityControls.applyPresetBtn.addEventListener('click', () => {
      const chosen = playableProtagonistById(identityControls.playedSelect.value);
      const workId = WORKS[openingControls.work.value] ? openingControls.work.value : chosen?.primaryWork || DEFAULT_WORK_ID;
      applyPlayedProtagonistPreset(root, chosen, { onlyIfEmptyOrPreset: false, workId });
      refreshIdentityFlow(root);
      scheduleDraftSave();
    });
    openingControls.work.addEventListener('change', () => {
      if (root.dataset.loadingProfile === '1') return;
      const workId = WORKS[openingControls.work.value] ? openingControls.work.value : DEFAULT_WORK_ID;
      const currentChosen = playableProtagonistById(identityControls.playedSelect.value);
      const preferred = currentChosen && currentChosen.works.includes(workId)
        ? currentChosen.id
        : defaultPlayedProtagonistForWork(workId).id;
      const nextChosen = syncPlayedProtagonistOptions(root, preferred);
      if (deriveIdentityFlowMode({ protagonistMode: identityControls.mode.value }) === 'play_original') {
        applyPlayedProtagonistPreset(root, nextChosen, { onlyIfEmptyOrPreset: true, workId });
      } else {
        clearAutoPresetOpeningFields({ resetChapter: false });
      }
      refreshIdentityFlow(root);
      root._xbwGuestCtrl?.syncWorkDefault?.(workId);
    });
    openingControls.chapter.addEventListener('change', () => {
      syncOpeningSummaryRibbon(root);
    });
    profileActions.select.addEventListener('change', () => {
      const nextProfileId = profileActions.select.value;
      if (!nextProfileId || nextProfileId === settings.selectedProfileId) return;
      if (draftTimer) {
        HOST.clearTimeout(draftTimer);
        draftTimer = null;
      }
      persistCurrent();
      settings.selectedProfileId = nextProfileId;
      saveSettings(settings);
      updateProfileSelect(root, store, settings);
      profileToForm(root, loadDraft(nextProfileId) || currentProfile());
    });
    profileActions.row.addEventListener('click', async event => {
      const button = event.target.closest('button[data-action]');
      if (!button) return;
      const action = button.dataset.action;
      if (action === 'new') {
        if (draftTimer) {
          HOST.clearTimeout(draftTimer);
          draftTimer = null;
        }
        persistCurrent();
        const profile = blankProfile();
        store.profiles.push(profile);
        settings.selectedProfileId = profile.profileId;
        saveProfileStore(store);
        saveSettings(settings);
        updateProfileSelect(root, store, settings);
        profileToForm(root, profile);
      } else if (action === 'save') {
        flushDraft();
        const profile = persistCurrent();
        clearDraft(profile.profileId);
        $(root, '#xbw-status').textContent = `已保存档案：${profile.profileName}`;
      } else if (action === 'rename') {
        const name = HOST.prompt('档案名称', currentProfile().profileName);
        if (name?.trim()) {
          flushDraft();
          currentProfile().profileName = name.trim();
          currentProfile().updatedAt = nowIso();
          saveProfileStore(store);
          clearDraft(currentProfile().profileId);
          updateProfileSelect(root, store, settings);
        }
      } else if (action === 'delete') {
        if (store.profiles.length <= 1) return;
        if (!await confirmAction('删除角色档案', `确认删除“${currentProfile().profileName}”？此操作不会影响其他档案。`)) return;
        clearDraft(settings.selectedProfileId);
        store.profiles = store.profiles.filter(profile => profile.profileId !== settings.selectedProfileId);
        settings.selectedProfileId = store.profiles[0].profileId;
        saveProfileStore(store);
        saveSettings(settings);
        updateProfileSelect(root, store, settings);
        profileToForm(root, currentProfile());
      } else if (action === 'export') {
        const profile = persistCurrent();
        clearDraft(profile.profileId);
        download(`${profile.profileName}.xbw-profile.json`, JSON.stringify(profile, null, 2));
      } else if (action === 'backup') {
        persistCurrent();
        clearDraft(settings.selectedProfileId);
        download(`Xenoblade-world-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ schemaVersion: 1, profiles: store.profiles }, null, 2));
      } else if (action === 'import') {
        profileActions.hiddenFile.click();
      }
    });
    profileActions.hiddenFile.addEventListener('change', async () => {
      const file = profileActions.hiddenFile.files?.[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        const imported = Array.isArray(parsed?.profiles) ? parsed.profiles : [parsed];
        const valid = imported.map(normalizeProfile).filter(profile => profile.identity.name || profile.profileName !== '新角色档案');
        if (!valid.length) throw new Error('没有可导入的有效档案');
        valid.forEach(profile => {
          profile.profileId = uid();
          profile.profileName = `${profile.profileName}（导入）`;
          store.profiles.push(profile);
        });
        settings.selectedProfileId = valid[0].profileId;
        saveProfileStore(store);
        saveSettings(settings);
        clearDraft(valid[0].profileId);
        updateProfileSelect(root, store, settings);
        profileToForm(root, valid[0]);
        $(root, '#xbw-status').textContent = `已导入 ${valid.length} 个初始档案；不会导入旧剧情进度。`;
      } catch (error) {
        $(root, '#xbw-status').textContent = `导入失败：${error.message}`;
      } finally {
        profileActions.hiddenFile.value = '';
      }
    });
    $(root, '#xbw-preview').addEventListener('click', () => {
      const profile = persistCurrent();
      clearDraft(profile.profileId);
      const text = buildOpeningText(profile);
      const preview = $(root, '#xbw-preview-box');
      preview.hidden = false;
      preview.value = text;
      preview.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    $(root, '#xbw-confirm').addEventListener('click', async () => {
      const profile = persistCurrent();
      if (!profile.identity.name.trim()) {
        $(root, '#xbw-status').textContent = '姓名为必填项。';
        $(root, '[name="identity.name"]')?.focus();
        return;
      }
      if (dependencyState.some(item => !item.ok)) {
        $(root, '#xbw-status').textContent = '必需依赖未就绪，已阻止开局。';
        return;
      }
      const text = buildOpeningText(profile);
      profile.lastBuild.openingText = text;
      profile.lastBuild.structuredSummary = text.replace(/\n/g, '；').slice(0, 500);
      saveProfileStore(store);
      clearDraft(profile.profileId);
      persistOpeningGuestMetadata(profile.guestSelections, profile.opening.workId);
      const result = await injectOpening(text, root);
      $(root, '#xbw-status').textContent = result.ok
        ? '开场文本已注入输入栏。你可以继续修改，确认无误后点击发送。'
        : result.reason;
    });
    $(root, '#xbw-close').addEventListener('click', () => {
      persistCurrent();
      clearDraft(settings.selectedProfileId);
      openingClosed = true;
      const placeholder = DOC.createElement('span');
      placeholder.id = MOUNT_ID;
      placeholder.dataset.xbwOpening = '1';
      placeholder.textContent = '角色创建界面已关闭';
      root.replaceWith(placeholder);
      mounted = false;
    });

    if (!openingRootObserver) {
      openingRootObserver = new HOST.MutationObserver(() => {
        if (openingClosed || isIdentityLocked()) {
          if (openingRootObserver) {
            openingRootObserver.disconnect();
            openingRootObserver = null;
          }
          return;
        }
        if (!activeRoot || activeRoot.isConnected) return;
        mounted = false;
        activeDraftFlush?.();
        HOST.setTimeout(async () => {
          if (openingClosed || isIdentityLocked()) return;
          const rendered = DOC.querySelector('.mes[mesid="0"] .mes_text');
          if (!rendered?.querySelector(MOUNT_SELECTOR) && !rendered?.querySelector('[data-xbw-opening="1"]')) return;
          await mountOpening();
        }, 0);
      });
      openingRootObserver.observe(DOC.getElementById('chat') || DOC.body, { childList: true, subtree: true });
    }
  }

  function scheduleInitialMount(attempt = 0) {
    if (attempt >= 20 || DOC.querySelector('#xbw-opening-root') || isIdentityLocked()) return;
    HOST.setTimeout(async () => {
      await mountOpening();
      if (!DOC.querySelector('#xbw-opening-root')) scheduleInitialMount(attempt + 1);
    }, 250);
  }

  async function waitForMvu(timeout = 8000) {
    const readMvu = () => HOST.Mvu ?? globalThis.Mvu ?? null;
    if (typeof waitGlobalInitialized !== 'function') return readMvu();
    try {
      await Promise.race([
        waitGlobalInitialized('Mvu'),
        new HOST.Promise((_, reject) => HOST.setTimeout(() => reject(new Error('timeout')), timeout)),
      ]);
    } catch {
      return readMvu();
    }
    return readMvu();
  }

  async function refreshDependencies({ waitMs = 0 } = {}) {
    if (waitMs > 0) mvu = await waitForMvu(waitMs);
    mvu = HOST.Mvu ?? globalThis.Mvu ?? mvu;
    ensureMvuInstance();
    installMvuHostBridge();
    const liveContext = HOST.SillyTavern?.getContext?.();
    const canCreateWorldbook = typeof createWorldbook === 'function'
      || typeof liveContext?.createWorldBook === 'function';
    const canConvertWorldbook = typeof liveContext?.convertCharacterBook === 'function';
    const canSaveWorldbook = typeof liveContext?.saveWorldInfo === 'function';
    const canBindWorldbook = typeof rebindCharWorldbooks === 'function'
      && typeof getCharWorldbookNames === 'function';
    let worldbookName = '';
    for (let index = 0; index < 30; index++) {
      const bridge = HOST.__XBW_CONSOLE__;
      if (typeof bridge?.ensureBoundWorldbook === 'function') {
        worldbookName = await bridge.ensureBoundWorldbook();
        break;
      }
      await new HOST.Promise(resolve => HOST.setTimeout(resolve, 100));
    }
    dependencyState = [
      { ok: true, label: '酒馆助手（当前脚本正在执行）', hint: '' },
      {
        ok: await (async () => {
          const bridge = HOST.__XBW_CONSOLE__;
          if (typeof bridge?.ensureCardRegexAllowed === 'function') return bridge.ensureCardRegexAllowed();
          return false;
        })(),
        label: '角色卡显示与送模正则权限',
        hint: '未能启用当前角色卡的正则脚本。请确认酒馆助手已启用后重新载入当前对话。',
      },
      {
        ok: Boolean(mvu),
        label: 'MVU 运行时',
        hint: 'bundle.js 未执行或未注册 Mvu。请确认 MVU 脚本已启用、testingcf.jsdelivr.net 可访问、酒馆助手版本不低于 3.4.17，并完整刷新酒馆页面。',
      },
      {
        ok: typeof mvu?.getMvuData === 'function',
        label: 'Mvu API：读取变量',
        hint: '缺少 getMvuData。当前 Mvu 对象不完整，可能是旧版 MVU 包或浏览器缓存残留。',
      },
      {
        ok: typeof mvu?.replaceMvuData === 'function',
        label: 'Mvu API：写入变量',
        hint: '缺少 replaceMvuData。当前 Mvu 对象不完整，可能是旧版 MVU 包或浏览器缓存残留。',
      },
      {
        ok: typeof getWorldbook === 'function',
        label: '世界书 API：读取',
        hint: '缺少 getWorldbook。酒馆助手世界书接口不可用或版本过低。',
      },
      {
        ok: typeof updateWorldbookWith === 'function',
        label: '世界书 API：更新',
        hint: '缺少 updateWorldbookWith。酒馆助手世界书接口不可用或版本过低。',
      },
      {
        ok: canCreateWorldbook,
        label: '世界书 API：创建',
        hint: '缺少 createWorldbook 与宿主 createWorldBook，无法生成内嵌世界书。',
      },
      {
        ok: canConvertWorldbook,
        label: '世界书 API：格式转换',
        hint: '宿主缺少 convertCharacterBook，无法把角色卡内嵌世界书转换为可保存格式。',
      },
      {
        ok: canSaveWorldbook,
        label: '世界书 API：保存',
        hint: '宿主缺少 saveWorldInfo，世界书可以读取但无法写入酒馆。',
      },
      {
        ok: canBindWorldbook,
        label: '世界书 API：角色绑定',
        hint: '缺少 rebindCharWorldbooks 或 getCharWorldbookNames，无法把世界书绑定到当前角色。',
      },
      {
        ok: Boolean(worldbookName),
        label: '内嵌世界书绑定结果',
        hint: (() => {
          const bridge = HOST.__XBW_CONSOLE__;
          const detail = typeof bridge?.getWorldbookApiError === 'function' ? bridge.getWorldbookApiError() : '';
          return detail || '世界书 API 检查已完成，但当前角色卡没有成功绑定内嵌世界书。';
        })(),
      },
      { ok: Boolean(DOC.querySelector('#send_textarea')), label: '玩家输入栏注入能力', hint: '请刷新酒馆页面；若仍失败，检查是否有扩展阻止输入栏正常渲染。' },
    ];
    const activeOpening = DOC.querySelector('#xbw-opening-root');
    if (activeOpening) {
      updateDependencyPanel(activeOpening);
      activeOpening._xbwCompanionCtrl?.refreshVisuals?.();
    }
  }

  async function boot() {
    ensureStyles();
    await refreshDependencies({ waitMs: 8000 });
    await lockOpeningMessage();
    await mountOpening();
    scheduleInitialMount();
    scheduleDependencyRecovery();
    if (typeof eventOn === 'function' && globalThis.tavern_events) {
      eventOn(tavern_events.MESSAGE_SENT, lockOpeningAfterSend);
      eventOn(tavern_events.USER_MESSAGE_RENDERED, lockOpeningAfterSend);
      if (mvu?.events) {
        eventOn(mvu.events.VARIABLE_INITIALIZED, variables => lockOpeningInMvuData(variables));
        eventOn(mvu.events.VARIABLE_UPDATE_ENDED, variables => lockOpeningInMvuData(variables));
      }
      eventOn(tavern_events.CHARACTER_MESSAGE_RENDERED, () => {
        if (openingClosed || isIdentityLocked()) return;
        HOST.setTimeout(mountOpening, 0);
      });
      eventOn(tavern_events.CHAT_CHANGED, () => {
        statusChatEpoch += 1;
        openingClosed = false;
        mounted = false;
        HOST.setTimeout(async () => {
          clearDependencyRecovery();
          await refreshDependencies({ waitMs: 8000 });
          await lockOpeningMessage();
          await mountOpening();
          scheduleDependencyRecovery();
        }, 100);
      });
    }
    HOST.__XBW_OPENING__ = {
      buildOpeningText,
      parseOpeningMessage,
      applyOpeningState,
      playableProtagonistById,
      protagonistOpeningDefaults,
      loadProfileStore,
      loadSettings,
      blankProfile,
      normalizeGuestSelections,
      persistOpeningGuestMetadata,
      applyOpeningGuestWorldbook,
      getGuestRegistry: getGuestRegistryMap,
      refreshDependencies,
      open: async () => {
        openingClosed = false;
        const rendered = DOC.querySelector('.mes[mesid="0"] .mes_text');
        if (rendered && !rendered.querySelector('#xbw-opening-root') && !rendered.querySelector(MOUNT_SELECTOR) && !rendered.querySelector('[data-xbw-opening="1"]')) {
          const marker = DOC.createElement('span');
          marker.id = MOUNT_ID;
          marker.dataset.xbwOpening = '1';
          marker.textContent = '正在加载角色创建界面…';
          rendered.append(marker);
        }
        mounted = false;
        await mountOpening();
      },
    };
  }

  await boot();
})().catch(error => {
  console.error('[Xenoblade world] Opening bootstrap failed', error);
  const host = window.parent && window.parent !== window ? window.parent : window;
  host.toastr?.error?.(`Xenoblade world 开局页启动失败：${error.message}`);
});
