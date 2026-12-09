import { registerMvuSchema } from 'data:text/javascript,const%20sources%3D%5B%22https%3A%2F%2Fcdn.jsdelivr.net%2Fgh%2FStageDog%2Ftavern_resource%400.3.451%2Fdist%2Futil%2Fmvu_zod.js%22%2C%22https%3A%2F%2Ffastly.jsdelivr.net%2Fgh%2FStageDog%2Ftavern_resource%400.3.451%2Fdist%2Futil%2Fmvu_zod.js%22%2C%22https%3A%2F%2Fgcore.jsdelivr.net%2Fgh%2FStageDog%2Ftavern_resource%400.3.451%2Fdist%2Futil%2Fmvu_zod.js%22%2C%22https%3A%2F%2Ftestingcf.jsdelivr.net%2Fgh%2FStageDog%2Ftavern_resource%400.3.451%2Fdist%2Futil%2Fmvu_zod.js%22%2C%22https%3A%2F%2Fjsdelivr.b-cdn.net%2Fgh%2FStageDog%2Ftavern_resource%400.3.451%2Fdist%2Futil%2Fmvu_zod.js%22%5D%3Basync%20function%20waitForMvu(timeout%3D60000)%7Bconst%20started%3DDate.now()%3Bwhile(Date.now()-started%3Ctimeout)%7Bconst%20host%3Dwindow.parent%26%26window.parent!%3D%3Dwindow%3Fwindow.parent%3Awindow%3Bif(host.Mvu%26%26typeof%20registerVariableSchema%3D%3D%3D%22function%22)return%20host.Mvu%3Bawait%20new%20Promise(resolve%3D%3EsetTimeout(resolve%2C100))%7Dthrow%20new%20Error(%22MVU%20initialization%20timeout%22)%7Dasync%20function%20load()%7Bconst%20errors%3D%5B%5D%3Bfor(const%20source%20of%20sources)%7Btry%7Bconst%20response%3Dawait%20fetch(source%2C%7Bcache%3A%22force-cache%22%7D)%3Bif(!response.ok)throw%20new%20Error(%22HTTP%20%22%2Bresponse.status)%3Bconst%20host%3Dnew%20URL(source).origin%3Bconst%20text%3D(await%20response.text()).replaceAll(%22https%3A%2F%2Ftestingcf.jsdelivr.net%22%2Chost)%3Bconst%20url%3DURL.createObjectURL(new%20Blob(%5Btext%5D%2C%7Btype%3A%22text%2Fjavascript%22%7D))%3Btry%7Bconst%20mod%3Dawait%20import(url)%3Bif(mod.registerMvuSchema)return%20mod%3Bthrow%20new%20Error(%22registerMvuSchema%20missing%22)%7Dfinally%7BURL.revokeObjectURL(url)%7D%7Dcatch(error)%7Berrors.push(source%2B%22%3A%20%22%2BString(error))%7D%7Dthrow%20new%20Error(%22MVU%20Zod%20load%20failed%3A%20%22%2Berrors.join(%22%20%7C%20%22))%7Dawait%20waitForMvu()%3Bconst%20mod%3Dawait%20load()%3Bexport%20const%20registerMvuSchema%3Dmod.registerMvuSchema%3B';
const 关系值 = z.coerce.number().transform(value => _.clamp(Number.isFinite(Number(value)) ? Number(value) : 0, -100, 100));
const 百分值 = z.coerce.number().transform(value => _.clamp(Number.isFinite(Number(value)) ? Math.round(Number(value)) : 0, 0, 100));
const 资金值 = z.coerce.number().transform(value => _.clamp(Number.isFinite(Number(value)) ? Math.round(Number(value)) : 0, 0, 999999999));
const 布尔值 = z.preprocess(value => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value > 0 : false;
  const text = String(value ?? '').trim().toLowerCase();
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
  return false;
}, z.boolean());

const AFFECTION_STAGES = Object.freeze([
  Object.freeze({
    min: -100,
    max: -91,
    name: '仇恨憎恶',
    attitude: '称呼：只以“敌人”指代；语气：压低声量、短句打断，句尾带明确拒绝；行为：当面阻止玩家同行，并在玩家靠近时举起武器；边界：玩家解释、示好或靠近时立即攻击或驱逐；变化原因：正文已经发生该角色认定玩家不可共存的敌对事件。',
  }),
  Object.freeze({
    min: -90,
    max: -71,
    name: '深恶痛绝',
    attitude: '称呼：只称“你”或以身份职务称呼；语气：语速放缓，回答前停顿后明确拒绝；行为：当面结束话题并离开，拒绝并排行动；边界：玩家单独接近或替该角色解释时立即制止；变化原因：正文已经发生该角色持续排斥玩家并拒绝和解的事件。',
  }),
  Object.freeze({
    min: -70,
    max: -51,
    name: '厌恶',
    attitude: '称呼：以身份或职务称呼玩家；语气：用短句回应，被打断时明显加重语气；行为：只处理必要事务，完成后立刻离开；边界：玩家谈私人话题或靠近时转身避开；变化原因：正文已经发生该角色对玩家形成稳定负面印象的事件。',
  }),
  Object.freeze({
    min: -50,
    max: -31,
    name: '反感',
    attitude: '称呼：以职位、种族或“你”称呼；语气：音量克制，先反问再作答，带明显怀疑；行为：只在任务需要时合作，并保持一臂以上距离；边界：玩家开亲密玩笑或越界提问时直接拒绝；变化原因：正文已经发生让该角色对玩家产生明确戒心的事件。',
  }),
  Object.freeze({
    min: -30,
    max: -11,
    name: '冷淡',
    attitude: '称呼：直呼玩家姓名；语气：平稳短句，回应后不主动续话；行为：只回答必要问题，不主动分享自己的计划；边界：玩家追问私人经历或依赖关系时结束话题；变化原因：正文尚未发生足以让该角色主动拉近距离的事件。',
  }),
  Object.freeze({
    min: -10,
    max: 10,
    name: '陌生',
    attitude: '称呼：只称“你”；语气：音量正常，问题简短，回答留有停顿；行为：只在当前场合需要时交流，不透露私人安排；边界：玩家询问私密信息或提出同行时先确认理由；变化原因：正文已经发生该角色与玩家首次正式接触的事件。',
  }),
  Object.freeze({
    min: 11,
    max: 30,
    name: '留意',
    attitude: '称呼：直呼玩家姓名；语气：平稳交流，关键处主动追问一句；行为：愿意完成一次有限合作，并在事后观察玩家反应；边界：玩家索取重要秘密或要求站队时保留答复；变化原因：正文已经发生该角色确认玩家值得继续观察的具体事件。',
  }),
  Object.freeze({
    min: 31,
    max: 50,
    name: '熟知',
    attitude: '称呼：直呼玩家姓名；语气：自然对话，遇到分歧时直接指出；行为：主动分享一项与当前任务有关的计划，并邀请玩家合作；边界：玩家替该角色做决定时当面拒绝；变化原因：正文已经发生双方多次可靠合作并建立基本信任的事件。',
  }),
  Object.freeze({
    min: 51,
    max: 70,
    name: '友善',
    attitude: '称呼：直呼玩家姓名；语气：语速放松，开心时加重尾音，不满时直接说明；行为：主动询问玩家状况，并在任务中先照顾玩家；边界：玩家越权替该角色承诺或索取时明确拒绝；变化原因：正文已经发生玩家稳定支持并成为可信伙伴的事件。',
  }),
  Object.freeze({
    min: 71,
    max: 90,
    name: '亲近',
    attitude: '称呼：直呼玩家姓名；语气：在普通对话中直接说出高兴、担心或不满，不再用客套话遮掩；行为：主动要求同行，遇险时先确认玩家安全；边界：玩家刻意疏远或试探感情时当场追问；变化原因：正文已经发生双方形成稳定特殊羁绊的事件。',
  }),
  Object.freeze({
    min: 91,
    max: 100,
    name: '亲密',
    attitude: '称呼：直呼玩家姓名；语气：用贴近的低声或放松笑声表达关心，也能直接说出害怕失去对方；行为：主动提出共同计划，遇到危险时优先拉回玩家；边界：玩家伤害或背叛时停止亲近，当面质问并拉开距离；变化原因：正文已经发生双方长期互相扶持并确认特殊关系的事件。',
  }),
]);

const ATTITUDE_FORMAT_RE = /^称呼：.+；语气：.+；行为：.+；边界：.+；变化原因：.+$/;
const VAGUE_ATTITUDE_RE = /(?:普通称呼|熟悉而不过分亲昵的称呼|亲近但符合性格的称呼|带有私人情感的称呼|独特昵称|只属于双方的称呼|最自然的亲密称呼|更自然的称呼|符合身份与场合的称呼|生疏称呼|疏离或贬低的称呼|拒绝用正常称呼|愿意表达真实情绪)/;
const INDETERMINATE_ATTITUDE_RE = /(?:(?:若|如(?:果)?)(?:正文|设定|档案|资料|剧情)?(?:中|里)?(?:已经|已)?(?:出现|存在|有)(?:过)?(?:专属昵称|昵称|亲近称谓|称呼)|(?:正文|设定|档案|资料|剧情)(?:中|里)?(?:已经|已)出现[^；。]{0,24}(?:昵称|称谓|称呼)[^；。]{0,24}(?:则|就|再|才)?(?:使用|改用|采用)|(?:有|出现)(?:专属)?昵称(?:时|后)[^；。]{0,16}(?:使用|改用|采用|称呼)|必要时|视情况|视情形|按需|酌情)/;
const REDUNDANT_ATTITUDE_NOTE_RE = /[，,](?:不使用|不加|不用|不叫|避免|避开|不以)[^；。]*/g;

const affectionStageFor = value => {
  const score = _.clamp(Number.isFinite(Number(value)) ? Number(value) : 0, -100, 100);
  return AFFECTION_STAGES.find(stage => score >= stage.min && score <= stage.max) ?? AFFECTION_STAGES[5];
};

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
]);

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

const trustStageFor = value => {
  const score = _.clamp(Number.isFinite(Number(value)) ? Math.round(Number(value)) : 0, 0, 100);
  return TRUST_STAGES.find(stage => score >= stage.min && score <= stage.max) ?? TRUST_STAGES[0];
};

const desireStageFor = value => {
  const score = _.clamp(Number.isFinite(Number(value)) ? Math.round(Number(value)) : 0, 0, 100);
  return DESIRE_STAGES.find(stage => score >= stage.min && score <= stage.max) ?? DESIRE_STAGES[0];
};

const isHardDesireLockedEntry = (id, entry) => {
  const key = String(id ?? '').trim().toUpperCase();
  if (HARD_DESIRE_LOCKED_CHARACTER_IDS.has(key)) return true;
  const tagText = `${entry?.身份标签 ?? ''} ${entry?.身体资料?.躯体特征 ?? ''}`;
  return /胸围：不记录|未成年|儿童|孩童|幼体|幼崽/.test(tagText);
};

const isNonHumanDesireEntry = (id, entry) => {
  const key = String(id ?? '').trim().toUpperCase();
  if (NON_HUMAN_DESIRE_CHARACTER_IDS.has(key)) return true;
  const tagText = `${entry?.身份标签 ?? ''} ${entry?.身体资料?.躯体特征 ?? ''}`;
  return /诺彭|巨神兽|兽型|兽形|人造刃/.test(tagText);
};

const isDesireLockedEntry = (id, entry, allowNonHuman = false) => (
  isHardDesireLockedEntry(id, entry)
  || (!allowNonHuman && isNonHumanDesireEntry(id, entry))
);

const normalizePlayerAttitude = (value, fallback = '') => {
  const text = String(value ?? '').trim().replace(/\s+/g, ' ').replace(
    /^(称呼：)([^；]+)(；)/,
    (_, label, appellation, tail) => `${label}${appellation.replace(REDUNDANT_ATTITUDE_NOTE_RE, '')}${tail}`,
  );
  return ATTITUDE_FORMAT_RE.test(text) && !VAGUE_ATTITUDE_RE.test(text) && !INDETERMINATE_ATTITUDE_RE.test(text)
    ? text
    : String(fallback ?? '').trim();
};

const attitudeForAffection = value => normalizePlayerAttitude(affectionStageFor(value).attitude);

const 持有条目 = z.object({
  显示名: z.string().prefault(''),
  数量或完整程度: z.string().prefault('1'),
  数量: z.coerce.number().transform(value => _.clamp(Math.trunc(value || 1), 0, 999999)).prefault(1),
  品质: z.string().prefault(''),
  类型: z.string().prefault(''),
  位置: z.string().prefault(''),
  标签: z.array(z.string()).prefault([]),
  估值: 资金值.prefault(0),
  效果: z.record(z.string(), z.string()).prefault({}),
  描述: z.string().prefault(''),
  已装备: z.boolean().prefault(false),
  标星: z.boolean().prefault(false),
  来源: z.string().prefault(''),
  现实用途: z.string().prefault(''),
  限制和损耗: z.string().prefault(''),
  剧情关键: z.boolean().prefault(false),
}).prefault({});

const 硬通货Schema = z.object({
  诺彭金币: 资金值.prefault(0),
  以太结晶: 资金值.prefault(0),
  起源碎片: 资金值.prefault(0),
}).prefault({});

const 玩家硬通货Schema = z.object({
  诺彭金币: 资金值.prefault(0),
  以太结晶: 资金值.prefault(0),
  起源碎片: 资金值.prefault(10),
}).prefault({});

const 不动产资产条目 = z.object({
  显示名: z.string().prefault(''),
  品质: z.string().prefault(''),
  类型: z.string().prefault('住房'),
  位置: z.string().prefault(''),
  位置或归属: z.string().prefault(''),
  状态: z.string().prefault('正常'),
  描述: z.string().prefault(''),
  说明: z.string().prefault(''),
  估值: 资金值.prefault(0),
  标签: z.array(z.string()).prefault([]),
}).prefault({});

const 资产条目联合 = z.union([z.string(), 不动产资产条目]);

const 角色背包条目 = z.union([z.string(), 持有条目]);

const 角色背包 = z.object({
  装备: z.record(z.string(), 角色背包条目).prefault({}),
  背包: z.record(z.string(), 角色背包条目).prefault({}),
  素材: z.record(z.string(), 角色背包条目).prefault({}),
}).prefault({});

const 能力条目 = z.object({
  说明: z.string().prefault(''),
  现实作用: z.string().prefault(''),
  使用条件: z.string().prefault(''),
  当前损耗: z.string().prefault(''),
}).prefault({});

const 剧情触发器条目 = z.object({
  类型: z.string().prefault('倒计时'),
  标题: z.string().prefault(''),
  内容: z.string().prefault(''),
  相关角色: z.string().prefault(''),
  目标时间: z.string().prefault(''),
  倒计时: z.string().prefault(''),
  状态: z.string().prefault('倒计时中'),
  挂起原因: z.string().prefault(''),
  恢复条件: z.string().prefault(''),
  怀孕阶段: z.string().prefault(''),
  预计分娩: z.string().prefault(''),
  孩子父亲: z.string().prefault(''),
  备注: z.string().prefault(''),
}).prefault({});

const 身体资料 = z.object({
  身高: z.string().prefault(''),
  体重: z.string().prefault(''),
  躯体特征: z.string().prefault(''),
  核心特征: z.string().prefault(''),
}).prefault({});

const 外观与衣着 = z.object({
  外貌: z.string().prefault(''),
  上装: z.string().prefault(''),
  下装: z.string().prefault(''),
  饰品: z.string().prefault(''),
  其他: z.string().prefault(''),
}).prefault({});

const 私密档案 = z.object({
  性爱经验: z.string().prefault(''),
  持久痕迹: z.string().prefault(''),
  总高潮次数: z.coerce.number().transform(value => _.clamp(Math.trunc(value || 0), 0, 9999)).prefault(0),
}).prefault({});

const 性爱日志条目 = z.object({
  时间: z.string().prefault(''),
  内容: z.string().prefault(''),
  结果: z.string().prefault(''),
  高潮次数: z.coerce.number().transform(value => _.clamp(Math.trunc(value || 0), 0, 999)).prefault(0),
}).prefault({});

const 角色状态Schema = z.object({
  显示名: z.string().prefault(''),
  性别: z.string().prefault(''),
  身份标签: z.string().prefault(''),
  阵营: z.string().prefault(''),
  战力基准: z.string().transform(value => normalizeCombatPower(value)).prefault('T6 无战力级·巅峰'),
  战力折损: z.coerce.number().transform(value => _.clamp(Math.trunc(value || 0), 0, 31)).prefault(0),
  战斗力: z.string().transform(value => normalizeCombatPower(value)).prefault('T6 无战力级·巅峰'),
  御刃者契合度: z.string().transform(value => normalizeAffinityStatus(value)).prefault('不适用'),
  心里话: z.string().prefault(''),
  当前目标: z.string().prefault(''),
  当前在场: 布尔值.prefault(false),
  即时状态: z.record(z.string(), z.boolean()).prefault({}),
  好感度: 关系值.prefault(0),
  关系阶段: z.string().prefault('陌生'),
  信任度: 百分值.prefault(0),
  信任阶段: z.string().prefault('戒备观望'),
  情欲度: 百分值.prefault(0),
  情欲阶段: z.string().prefault('平静克制'),
  当前态度: z.string().prefault(''),
  生死状态: z.string().prefault('未知'),
  所在地点: z.string().prefault(''),
  身体资料,
  外观与衣着,
  金钱: 资金值.prefault(0),
  硬通货: 硬通货Schema,
  资产: z.record(z.string(), 资产条目联合).prefault({}),
  背包: 角色背包,
  初始装备已载入: 布尔值.prefault(false),
  携带物品: z.record(z.string(), z.string()).prefault({}),
  私密档案,
  性爱日志: z.record(z.string(), 性爱日志条目).prefault({}),
  已知信息: z.record(z.string(), z.string()).prefault({}),
  当前关系标签: z.record(z.string(), z.boolean()).prefault({}),
  详细版优先: z.boolean().prefault(false),
}).prefault({});

const splitStatusSegments = value => String(value ?? '')
  .split(/[；;。\n]+/)
  .map(segment => segment.trim())
  .filter(Boolean);

const isCoreCrystalStatusText = value =>
  /核心水晶|核心碎片|核心缺口|核心裂痕|核心裂纹|(?:菱形|倒三角(?:形)?|爪齿状|扭曲六角形|血红色)核心|(?:潘多莉亚|洛戈斯|普内玛)核心|以太熔炉|无天然核心/.test(String(value ?? ''));

const extractCoreCrystalStatus = value => splitStatusSegments(value)
  .filter(isCoreCrystalStatusText)
  .join('；');

const stripCoreCrystalStatus = value => splitStatusSegments(value)
  .filter(segment => !isCoreCrystalStatusText(segment))
  .join('；');

const isPureAccessoryStatusText = value =>
  /冠|头饰|发饰|耳环|耳饰|项链|戒指|手镯|臂环|手套|腰带|护符|饰品|挂饰|面具|眼罩|纹章|徽记|丝带|蝴蝶结|护臂|腕甲|颈饰|鞍具/.test(String(value ?? ''));

const conditionalOutfitStatusPattern = /战损|受损(?:时|后|状态)|受伤(?:时|后)|被卷入危险|灾难发生时|日常时|平时|通常|正式场合|必要时|只在实际|可能|可随|可增加|衣料常|衣物常|可带|进入[^。；]{0,20}(?:时|后)|在[^。；]{0,20}时/;

const stripConditionalOutfitStatus = value => splitStatusSegments(value)
  .filter(segment => !conditionalOutfitStatusPattern.test(segment))
  .join('；');

const compactStatusText = values => [...new Set(values.map(value => String(value ?? '').trim()).filter(Boolean))]
  .join('；');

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

const legacyCombatTier = text => LEGACY_COMBAT_TIER_PATTERNS
  .find(([pattern]) => pattern.test(text))?.[1] ?? '';

const withCombatTierRank = (tier, rank = '巅峰') =>
  `${String(tier).replace(/·(?:初阶|中阶|高阶|巅峰)$/, '')}·${rank}`;

const normalizeCombatTier = (value, fallback = 'T6 无战力级·巅峰') => {
  const text = String(value ?? '').trim();
  const explicit = text.match(/^T([0-7])(?=\s|·|$)/i);
  if (explicit) {
    const rank = text.match(/·(初阶|中阶|高阶|巅峰)/)?.[1] ?? '巅峰';
    return withCombatTierRank(COMBAT_TIERS[`T${explicit[1]}`], rank);
  }
  const legacy = legacyCombatTier(text);
  if (legacy) return withCombatTierRank(COMBAT_TIERS[legacy]);
  const fallbackTier = String(fallback).match(/T[0-7]/)?.[0] ?? 'T6';
  return withCombatTierRank(COMBAT_TIERS[fallbackTier] ?? COMBAT_TIERS.T6);
};

const normalizeCombatPower = (value, fallback = 'T6 无战力级·巅峰') =>
  normalizeCombatTier(value, fallback);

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

const affinityGradeFromScore = score => {
  const value = Number(score);
  if (!Number.isFinite(value)) return '';
  return Object.entries(AFFINITY_GRADE_BOUNDS)
    .find(([, range]) => value >= range.min && value <= range.max)?.[0] ?? '';
};

const affinityOutputTier = (baseTier, grade) => {
  const base = combatTierScore(normalizeCombatTier(baseTier));
  const offsets = { S: 0, A: 1, B: 2, C: 3, D: 4, E: 5, NO_AFFINITY: 6 };
  return combatTierFromScore(base - offsets[grade]);
};

const parseAffinityStatus = value => {
  const text = String(value ?? '').trim();
  if (!text || /^不适用$/.test(text)) return { kind: 'not-applicable', grade: '', score: null };
  if (/^(?:无链接|无契合度|无御刃者链接|断连|断开共鸣)$/.test(text)) {
    return { kind: 'unlinked', grade: '', score: null };
  }
  const compactMatch = text.match(/([SABCDE])\s*级\s*[（(]\s*(?:当前\s*)?(\d{1,3})\s*[)）]/i);
  const scoreMatch = compactMatch || text.match(/(?:当前|契合度|共鸣度|信赖度)\s*[：:]?\s*(\d{1,3})/);
  const claimedGrade = compactMatch?.[1]?.toUpperCase()
    || text.match(/(?:^|[；;\s])([SABCDE])\s*级(?=\s|（|\()/i)?.[1]?.toUpperCase()
    || '';
  const score = scoreMatch
    ? _.clamp(Math.trunc(Number(scoreMatch[compactMatch ? 2 : 1])), 0, 100)
    : (AFFINITY_GRADE_BOUNDS[claimedGrade]?.min ?? null);
  if (score === null) return { kind: 'not-applicable', grade: '', score: null };
  const grade = affinityGradeFromScore(score) || claimedGrade;
  if (!grade) return { kind: 'not-applicable', grade: '', score: null };
  return { kind: 'linked', grade, score };
};

const normalizeAffinityStatus = value => {
  const parsed = parseAffinityStatus(value);
  if (parsed.kind === 'unlinked') return NO_AFFINITY_STATUS;
  if (parsed.kind !== 'linked') return NON_APPLICABLE_AFFINITY;
  return `${parsed.grade} 级（${parsed.score}）`;
};

const currentCombatPowerForAffinity = (
  baseValue,
  affinityValue,
  damage = 0,
  fallback = 'T6 无战力级·巅峰',
) => {
  const baseTier = normalizeCombatTier(baseValue, fallback);
  const parsed = parseAffinityStatus(affinityValue);
  const grade = parsed.kind === 'unlinked' ? 'NO_AFFINITY' : parsed.grade;
  const output = grade ? affinityOutputTier(baseTier, grade) : baseTier;
  const damageSteps = _.clamp(Math.trunc(Number(damage) || 0), 0, 31);
  return combatTierFromScore(combatTierScore(output) - damageSteps);
};

const explicitCombatTier = value => {
  const text = String(value ?? '').trim();
  if (!text) return '';
  if (/^T[0-7](?=\s|·|$)/i.test(text) || legacyCombatTier(text)) return normalizeCombatTier(text);
  return '';
};

const combatTierScore = (value, fallback = 'T6 无战力级·巅峰') => {
  const tier = normalizeCombatTier(value, fallback);
  const base = Number(tier.match(/^T([0-7])/)?.[1] ?? 6);
  const rank = COMBAT_TIER_RANKS.indexOf(tier.match(/·(初阶|中阶|高阶|巅峰)$/)?.[1] ?? '巅峰');
  return (7 - base) * COMBAT_TIER_RANKS.length + Math.max(0, rank);
};

const combatTierFromScore = score => {
  const normalized = _.clamp(Math.trunc(Number(score) || 0), 0, 31);
  const base = 7 - Math.floor(normalized / COMBAT_TIER_RANKS.length);
  const rank = COMBAT_TIER_RANKS[normalized % COMBAT_TIER_RANKS.length];
  return withCombatTierRank(COMBAT_TIERS[`T${base}`], rank);
};

const resolveCurrentCombatPower = (
  baseValue,
  affinityValue,
  damage = 0,
  finalValue = '',
  fallback = 'T6 无战力级·巅峰',
) => {
  const baseTier = normalizeCombatTier(baseValue, fallback);
  const affinityTier = currentCombatPowerForAffinity(baseTier, affinityValue, 0, fallback);
  const finalTier = explicitCombatTier(finalValue);
  const finalHasSmallTier = /·(?:初阶|中阶|高阶|巅峰)/.test(String(finalValue ?? ''));
  if (!finalTier || !finalHasSmallTier) {
    return currentCombatPowerForAffinity(baseTier, affinityValue, damage, fallback);
  }
  const finalScore = combatTierScore(finalTier, fallback);
  const affinityScore = combatTierScore(affinityTier, fallback);
  return combatTierFromScore(Math.min(finalScore, affinityScore));
};

const 角色状态 = 角色状态Schema.transform(entry => {
  const basePower = normalizeCombatPower(entry.战力基准 || entry.战斗力);
  const affinity = normalizeAffinityStatus(entry.御刃者契合度);
  const affection = _.clamp(Number.isFinite(Number(entry.好感度)) ? Number(entry.好感度) : 0, -100, 100);
  const affectionStage = affectionStageFor(affection);
  const trust = _.clamp(Number.isFinite(Number(entry.信任度)) ? Math.round(Number(entry.信任度)) : 0, 0, 100);
  const desire = _.clamp(Number.isFinite(Number(entry.情欲度)) ? Math.round(Number(entry.情欲度)) : 0, 0, 100);
  return {
    ...entry,
    战力基准: basePower,
    战斗力: resolveCurrentCombatPower(
      basePower,
      affinity,
      entry.战力折损,
      entry.战斗力,
      basePower,
    ),
    御刃者契合度: affinity,
    好感度: affection,
    关系阶段: affectionStage.name,
    信任度: trust,
    信任阶段: trustStageFor(trust).name,
    情欲度: desire,
    情欲阶段: desireStageFor(desire).name,
    当前态度: normalizePlayerAttitude(entry.当前态度, attitudeForAffection(affection)),
  };
});

const migrateCoreCrystalProfile = (body, outfit) => {
  const nextBody = body && typeof body === 'object' ? { ...body } : {};
  const nextOutfit = outfit && typeof outfit === 'object' ? { ...outfit } : {};
  let coreText = String(nextBody.核心特征 ?? '').trim();
  const appendOutfit = (key, value) => {
    const text = String(value ?? '').trim();
    if (!text) return;
    nextOutfit[key] = compactStatusText([nextOutfit[key], text]);
  };

  if (coreText && !isCoreCrystalStatusText(coreText)) {
    appendOutfit('外貌', coreText);
    coreText = '';
  }

  const legacyBodyMark = String(nextBody.身体标记 ?? '').trim() || String(nextBody.特殊标记 ?? '').trim();
  splitStatusSegments(legacyBodyMark).forEach(segment => {
    if (isCoreCrystalStatusText(segment)) {
      coreText = compactStatusText([coreText, segment]);
    } else if (isPureAccessoryStatusText(segment)) {
      appendOutfit('饰品', segment);
    } else {
      appendOutfit('外貌', segment);
    }
  });

  const accessoryCore = extractCoreCrystalStatus(nextOutfit.饰品);
  if (accessoryCore) {
    coreText = compactStatusText([coreText, accessoryCore]);
    nextOutfit.饰品 = stripCoreCrystalStatus(nextOutfit.饰品);
  }

  ['外貌', '上装', '下装', '饰品', '其他'].forEach(key => {
    const current = String(nextOutfit[key] ?? '').trim();
    const cleaned = stripConditionalOutfitStatus(current);
    if (cleaned !== current) {
      nextOutfit[key] = cleaned;
    }
  });

  nextBody.核心特征 = coreText;
  delete nextBody.身体标记;
  delete nextBody.特殊标记;
  return {
    body: nextBody,
    outfit: nextOutfit,
  };
};

const BaseSchema = z.object({
  元数据: z.object({
    schema版本: z.coerce.number().prefault(2),
    卡版本: z.string().prefault('0.17.1'),
    身份锁定: z.boolean().prefault(false),
    最后更新: z.string().prefault(''),
  }).prefault({}),
  身份: z.object({
    姓名: z.string().prefault(''),
    性别与代词: z.string().prefault('男'),
    年龄或外观年龄: z.coerce.number().transform(value => _.clamp(value, 0, 9999)).prefault(18),
    外貌: z.string().prefault(''),
    性格: z.string().prefault(''),
    种族或出身: z.string().prefault(''),
    语言口音与称呼偏好: z.string().prefault(''),
    身份来历: z.string().prefault('原作世界本地人'),
    开局设定摘要: z.string().prefault(''),
    外观与衣着,
  }).prefault({}),
  世界: z.object({
    作品ID: z.string().prefault('xb2'),
    大版本: z.string().prefault('异度之刃2'),
    小版本: z.string().prefault('异度之刃2 / 1.0'),
    章节号: z.coerce.number().transform(value => _.clamp(value, 0, 999)).prefault(1),
    章节名: z.string().prefault('第一章'),
    地点: z.object({
      id: z.string().prefault(''),
      显示名: z.string().prefault('阿尔特斯·云海-阿祖尔达-巨神兽船腹-打捞平台-港口作业区'),
    }).prefault({}),
    时间点: z.string().prefault('初始时间点'),
    模式: z.string().prefault('主线'),
  }).prefault({}),
  剧情状态: z.object({
    长期目标: z.string().prefault(''),
    当前事件: z.string().prefault(''),
    当前节点: z.string().prefault(''),
    下一节点: z.string().prefault(''),
    上一事件: z.string().prefault(''),
    上一节点: z.string().prefault(''),
    终止条件: z.string().prefault(''),
    章节可推进: 布尔值.prefault(false),
    章节推进依据: z.string().prefault(''),
    待处理事件: z.record(z.string(), z.union([z.boolean(), z.string()])).prefault({}),
    已完成角色事件: z.record(z.string(), z.boolean()).prefault({}),
    剧情触发器: z.record(z.string(), 剧情触发器条目).prefault({}),
  }).prefault({}),
  角色状态: z.record(z.string(), 角色状态).prefault({}),
  持有: z.object({
    金钱: 资金值.prefault(1500),
    硬通货: 玩家硬通货Schema,
    资产: z.record(z.string(), 资产条目联合).prefault({}),
    装备: z.record(z.string(), 持有条目).prefault({}),
    道具: z.record(z.string(), 持有条目).prefault({}),
    武器: z.record(z.string(), 持有条目).prefault({}),
    素材: z.record(z.string(), 持有条目).prefault({}),
    收支账本: z.array(z.string()).transform(list => list.slice(-10)).prefault([]),
  }).prefault({}),
  能力: z.object({
    能力条目: z.record(z.string(), 能力条目).prefault({}),
    当前限制: z.record(z.string(), z.boolean()).prefault({}),
  }).prefault({}),
  世界线: z.object({
    原著主角处理模式: z.string().prefault('存在且顶替'),
    原著主角是否存在: z.boolean().prefault(true),
    顶替所有原著主角: z.boolean().prefault(true),
    是否是原著主角: z.boolean().prefault(false),
    扮演原著主角ID: z.string().prefault(''),
    关键事件承担者: z.string().prefault('玩家'),
    已发生世界线变化: z.record(z.string(), z.string()).prefault({}),
    跨作品启用: z.boolean().prefault(true),
  }).prefault({}),
  控制: z.object({
    详细角色上限: z.coerce.number().transform(value => _.clamp(Math.round(value), 1, 8)).prefault(3),
    自由探索模式: z.boolean().prefault(false),
    后日谈模式: z.boolean().prefault(false),
    战斗力结算版本: z.coerce.number().transform(value => _.clamp(Math.trunc(value || 4), 1, 4)).prefault(4),
    世界书条目覆盖: z.record(z.string(), z.string()).prefault({}),
    手动固定详细角色: z.record(z.string(), z.boolean()).prefault({}),
    跨作品启用: z.boolean().prefault(true),
    兽形情欲启用: z.boolean().prefault(false),
  }).prefault({}),
});

const removePlayerExclusiveFields = state => {
  const roles = state?.角色状态;
  if (roles && typeof roles === 'object' && !Array.isArray(roles)) {
    const player = roles.__player__;
    if (player && typeof player === 'object' && !Array.isArray(player)) {
      delete player.战斗力;
      delete player.战力基准;
      delete player.战力折损;
      delete player.当前在场;
      delete player.即时状态;
      delete player.好感度;
      delete player.关系阶段;
      delete player.信任度;
      delete player.信任阶段;
      delete player.情欲度;
      delete player.情欲阶段;
      delete player.当前态度;
      delete player.身体资料;
      delete player.私密档案;
      delete player.性爱日志;
      delete player.携带物品;
      delete player.背包;
      delete player.资产;
      if (state?.持有 && typeof state.持有 === 'object') {
        const holdingMoney = Number.isFinite(Number(state.持有.金钱)) ? Math.max(0, Math.round(Number(state.持有.金钱))) : 1500;
        state.持有.金钱 = holdingMoney;
        player.金钱 = holdingMoney;
        const hc = state.持有.硬通货 && typeof state.持有.硬通货 === 'object' ? state.持有.硬通货 : {};
        const syncedHc = {
          诺彭金币: Number.isFinite(Number(hc.诺彭金币)) ? Math.max(0, Math.round(Number(hc.诺彭金币))) : 0,
          以太结晶: Number.isFinite(Number(hc.以太结晶)) ? Math.max(0, Math.round(Number(hc.以太结晶))) : 0,
          起源碎片: Number.isFinite(Number(hc.起源碎片)) ? Math.max(0, Math.round(Number(hc.起源碎片))) : 10,
        };
        state.持有.硬通货 = syncedHc;
        player.硬通货 = { ...syncedHc };
      }
    }
    const allowNonHumanDesire = state?.控制?.兽形情欲启用 === true;
    const pendingEvents = state?.剧情状态?.待处理事件;
    Object.entries(roles).forEach(([id, record]) => {
      if (id === '__player__' || !record || typeof record !== 'object' || Array.isArray(record)) return;
      if (isDesireLockedEntry(id, record, allowNonHumanDesire)) {
        record.情欲度 = 0;
        record.情欲阶段 = '不适用';
        if (record.即时状态 && typeof record.即时状态 === 'object' && record.即时状态.性爱进行中 === true) {
          record.即时状态.性爱进行中 = false;
        }
        if (pendingEvents && typeof pendingEvents === 'object' && !Array.isArray(pendingEvents)) {
          delete pendingEvents[`高潮事件::${id}`];
        }
      }
    });
    if (pendingEvents && typeof pendingEvents === 'object' && !Array.isArray(pendingEvents)) {
      Object.keys(pendingEvents).forEach(key => {
        if (key.startsWith('高潮事件::')) {
          const targetId = key.slice('高潮事件::'.length);
          const target = roles[targetId];
          if (!targetId || targetId === '__player__' || !target || typeof target !== 'object' || isDesireLockedEntry(targetId, target, allowNonHumanDesire)) {
            delete pendingEvents[key];
          }
          return;
        }
        if (key.startsWith('角色事件::')) {
          const rest = key.slice('角色事件::'.length);
          const sep = rest.indexOf('::');
          const targetId = sep > 0 ? rest.slice(0, sep) : '';
          const eventKey = sep > 0 ? rest.slice(sep + 2) : '';
          const target = roles[targetId];
          if (
            !targetId
            || !eventKey
            || targetId === '__player__'
            || !target
            || typeof target !== 'object'
            || (eventKey.startsWith('des_') && isDesireLockedEntry(targetId, target, allowNonHumanDesire))
          ) {
            delete pendingEvents[key];
          }
        }
      });
    }
  }
  const identity = state?.身份;
  if (identity && typeof identity === 'object' && !Array.isArray(identity)) {
    delete identity.身体资料;
    delete identity.私密档案;
    delete identity.性爱日志;
  }
  return state;
};

export const Schema = z.preprocess(value => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;

  const combatRuleVersion = Math.max(1, Math.trunc(Number(value?.控制?.战斗力结算版本) || 1));
  const migrateSmallTierCombat = combatRuleVersion < 4;
  const migrateCombatDamage = value => {
    const numeric = Math.max(0, Math.trunc(Number(value) || 0));
    return _.clamp(migrateSmallTierCombat ? numeric * COMBAT_TIER_RANKS.length : numeric, 0, 31);
  };

  const migrateRecord = record => {
    const next = { ...record };
    next.战力折损 = migrateCombatDamage(next.战力折损);
    const legacyLogs = next.亲密日志 && typeof next.亲密日志 === 'object' ? next.亲密日志 : {};
    const currentLogs = next.性爱日志 && typeof next.性爱日志 === 'object' ? next.性爱日志 : {};

    if (Object.keys(legacyLogs).length || Object.keys(currentLogs).length) {
      const mergedLogs = { ...currentLogs };
      Object.entries(legacyLogs).forEach(([id, entry]) => {
        const legacy = entry && typeof entry === 'object' ? entry : {};
        const current = mergedLogs[id] && typeof mergedLogs[id] === 'object' ? mergedLogs[id] : {};
        mergedLogs[id] = {
          时间: current.时间 || legacy.时间 || '',
          内容: current.内容 || legacy.内容 || legacy.摘要 || '',
          结果: current.结果 || legacy.结果 || legacy.状态 || '',
          高潮次数: Number.isFinite(Number(current.高潮次数)) ? current.高潮次数 : legacy.高潮次数 || 0,
        };
      });
      next.性爱日志 = mergedLogs;
    }
    delete next.亲密日志;

    if (next.私密档案 && typeof next.私密档案 === 'object') {
      const profile = { ...next.私密档案 };
      if (!String(profile.性爱经验 ?? '').trim() && String(profile.亲密经历 ?? '').trim()) {
        profile.性爱经验 = profile.亲密经历;
      }
      delete profile.亲密经历;
      next.私密档案 = profile;
    }

    if (next.身体资料 && typeof next.身体资料 === 'object') {
      const outfit = next.外观与衣着 && typeof next.外观与衣着 === 'object'
        ? next.外观与衣着
        : {};
      const migrated = migrateCoreCrystalProfile(next.身体资料, outfit);
      next.身体资料 = migrated.body;
      next.外观与衣着 = migrated.outfit;
    }

    return next;
  };

  const next = { ...value };
  if (next.世界 && typeof next.世界 === 'object' && !Array.isArray(next.世界)) {
    const world = { ...next.世界 };
    if (world.地点 && typeof world.地点 === 'object' && !Array.isArray(world.地点)) {
      world.地点 = {
        ...world.地点,
        显示名: world.地点.显示名 || world.地点.displayName || '阿尔特斯·云海-阿祖尔达-巨神兽船腹-打捞平台-港口作业区',
      };
      delete world.地点.displayName;
    }
    if (!String(world.作品ID ?? '').trim()) {
      const legacyWork = String(world.大版本 ?? '').toLowerCase();
      world.作品ID = /异度之刃3|异度神剑3|xenoblade chronicles 3/.test(legacyWork)
        ? 'xb3'
        : /异度之刃x|异度神剑x|xenoblade chronicles x/.test(legacyWork)
          ? 'xbx'
          : /黄金国|伊拉|torna/.test(legacyWork)
            ? 'torna'
            : /相连的未来|future connected/.test(legacyWork)
              ? 'fc'
              : /崭新的未来|future redeemed/.test(legacyWork)
                ? 'fr'
                : /异度之刃1|异度神剑1|xenoblade chronicles(?: 1)?/.test(legacyWork)
                  ? 'xb1'
                  : 'xb2';
    }
    next.世界 = world;
  }
  if (next.世界线 && typeof next.世界线 === 'object') {
    next.世界线 = { ...next.世界线, 跨作品启用: true };
  }
  if (next.控制 && typeof next.控制 === 'object') {
    next.控制 = {
      ...next.控制,
      跨作品启用: true,
      ...(migrateSmallTierCombat ? { 战斗力结算版本: 4 } : {}),
    };
  }
  if (next.身份 && typeof next.身份 === 'object') next.身份 = migrateRecord(next.身份);
  if (next.角色状态 && typeof next.角色状态 === 'object') {
    next.角色状态 = Object.fromEntries(
      Object.entries(next.角色状态).map(([id, record]) => [
        id,
        record && typeof record === 'object' ? migrateRecord(record) : record,
      ]),
    );
  }
  return next;
}, BaseSchema).transform(removePlayerExclusiveFields);

$(() => {
  registerMvuSchema(Schema);
});