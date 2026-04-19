import { DateTime } from "luxon";
import { Horoscope, Origin } from "circular-natal-horoscope-js";
import solarLunar from "solarlunar";
import { getZodiacSign } from "./engine";
import { getZodiacLabel } from "./labels";
import type {
  AstroPlanetPlacement,
  AstroSnapshot,
  BirthPlace,
  BaziSnapshot,
  EvalConfig,
  LightSummary,
  MbtiProfile,
  TarotSpread,
  ZodiacSnapshot
} from "./schema";

type ElementName = "木" | "火" | "土" | "金" | "水";

const zodiacRelationMap = {
  Aries: "关系里需要直接和热烈，越拖越容易失去耐心。",
  Taurus: "关系里更在意稳定与兑现，慢热并不代表不投入。",
  Gemini: "关系里需要高频交流和新鲜感，沉闷感会迅速拉低投入度。",
  Cancer: "关系里最重视安全感和被理解的感觉，情绪接住比答案更重要。",
  Leo: "关系里希望被看见也愿意主动给热度，冷处理会明显伤到你。",
  Virgo: "关系里会通过细节照顾表达在意，但也容易因为细节失衡而紧张。",
  Libra: "关系里很在意对等和体面，需要舒服的互动节奏。",
  Scorpio: "关系里重视深度和忠诚，浅尝辄止很难真正进入你的世界。",
  Sagittarius: "关系里要有空间感和成长感，被束得太紧会让你抽离。",
  Capricorn: "关系里更相信长期兑现，不太吃口头热情。",
  Aquarius: "关系里需要思想共鸣和自由度，过度黏连会让你后退。",
  Pisces: "关系里需要温柔理解与情感流动，太硬的沟通会让你慢慢关上门。",
  Unknown: "关系风格还需要更完整的出生信息来细化。"
} as const;

const zodiacWorkMap = {
  Aries: "工作氛围适合有启动权、能快速试错的环境。",
  Taurus: "工作氛围适合稳定资源、长期累积和可持续推进。",
  Gemini: "工作氛围适合信息流快、需要表达和连接的场域。",
  Cancer: "工作氛围适合有人情味、强调照顾和长期陪伴的团队。",
  Leo: "工作氛围适合能被看见、需要舞台感和感染力的位置。",
  Virgo: "工作氛围适合标准明确、需要打磨质量和流程优化的岗位。",
  Libra: "工作氛围适合重协调、重审美、重协作质量的团队。",
  Scorpio: "工作氛围适合深度问题、复杂关系和高保密场景。",
  Sagittarius: "工作氛围适合学习扩张、远景驱动和高自由度项目。",
  Capricorn: "工作氛围适合责任清晰、目标明确、长期主义的组织。",
  Aquarius: "工作氛围适合创新、社群、平台和新想法驱动的环境。",
  Pisces: "工作氛围适合创意、疗愈、内容和高感受力任务。",
  Unknown: "工作氛围建议还需要更完整的出生信息来细化。"
} as const;

const heavenlyStems = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"] as const;
const earthlyBranches = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const;

const stemElementMap: Record<string, ElementName> = {
  甲: "木",
  乙: "木",
  丙: "火",
  丁: "火",
  戊: "土",
  己: "土",
  庚: "金",
  辛: "金",
  壬: "水",
  癸: "水"
};

const branchElementMap: Record<string, ElementName> = {
  子: "水",
  丑: "土",
  寅: "木",
  卯: "木",
  辰: "土",
  巳: "火",
  午: "火",
  未: "土",
  申: "金",
  酉: "金",
  戌: "土",
  亥: "水"
};

const dayMasterProfileMap: Record<
  ElementName,
  {
    label: string;
    summary: string;
    strengths: string[];
    blindSpots: string[];
    workHint: string;
  }
> = {
  木: {
    label: "生长型日主",
    summary: "你的日主像木，核心动力来自成长、延展和把事情往前长出来。",
    strengths: ["成长性", "延展力", "愿意长期投入"],
    blindSpots: ["容易被过多方向拉扯", "在阻力前偶尔想换轨"],
    workHint: "适合能持续成长、允许迭代和拉长曲线的工作环境。"
  },
  火: {
    label: "点燃型日主",
    summary: "你的日主像火，核心动力来自表达、点亮气氛和快速形成影响。",
    strengths: ["感染力", "行动带动", "存在感"],
    blindSpots: ["容易消耗过快", "节奏一快就可能压过细节"],
    workHint: "适合高反馈、高曝光、能快速看到回应的工作环境。"
  },
  土: {
    label: "承载型日主",
    summary: "你的日主像土，核心动力来自稳定承接、组织秩序和慢慢把事做实。",
    strengths: ["托底能力", "耐心", "责任感"],
    blindSpots: ["容易过度承担", "对变化启动偏慢"],
    workHint: "适合边界清晰、重长期关系和稳定交付的工作环境。"
  },
  金: {
    label: "定界型日主",
    summary: "你的日主像金，核心动力来自判断、边界和把混乱切回秩序。",
    strengths: ["判断力", "结构感", "标准意识"],
    blindSpots: ["容易显得过硬", "对模糊容忍度低"],
    workHint: "适合规则清晰、需要专业判断和标准治理的工作环境。"
  },
  水: {
    label: "流动型日主",
    summary: "你的日主像水，核心动力来自观察、连接信息和寻找更柔软的路径。",
    strengths: ["观察力", "适应力", "整合信息"],
    blindSpots: ["容易想太多", "节奏被打断时会先退回观察"],
    workHint: "适合信息密度高、需要研究、整合和策略判断的环境。"
  }
};

const tenGodFocusMap = {
  peer: {
    label: "比劫倾向",
    relationHint: "关系里会很重视平等与自主，太强的控制感容易让你后退。",
    summary: "命盘里“我自己怎么站稳”是反复出现的主题。"
  },
  output: {
    label: "食伤倾向",
    relationHint: "关系里需要表达出口，闷着不说会很快转成情绪压力。",
    summary: "命盘里“把想法和感受表达出来”是反复出现的主题。"
  },
  wealth: {
    label: "财星倾向",
    relationHint: "关系里会自然关注投入和回应是否对等，兑现感很重要。",
    summary: "命盘里“资源、价值和现实兑现”是反复出现的主题。"
  },
  officer: {
    label: "官杀倾向",
    relationHint: "关系里很在意责任、边界和是否靠谱，失序会让你不安。",
    summary: "命盘里“秩序、目标和责任感”是反复出现的主题。"
  },
  resource: {
    label: "印星倾向",
    relationHint: "关系里需要理解与支持感，被真正听懂比被说服更重要。",
    summary: "命盘里“理解、保护和内在安全感”是反复出现的主题。"
  }
} as const;

const signTemperamentMap: Record<
  string,
  { style: string; relationship: string; work: string }
> = {
  Aries: {
    style: "更愿意先行动再校正，气场直接，适合带起局面。",
    relationship: "关系里讨厌拖拉和猜来猜去，直球沟通更有效。",
    work: "适合需要启动感、冲劲和快速应变的职业环境。"
  },
  Taurus: {
    style: "重稳定和实感，气场慢热但黏性很强。",
    relationship: "关系里重视安全感和兑现，不太吃虚的承诺。",
    work: "适合长期主义、资源沉淀和稳步推进的环境。"
  },
  Gemini: {
    style: "信息切换快，表达灵动，喜欢同时观察多条线索。",
    relationship: "关系里需要高频互动和脑内共鸣，沉闷会让热情掉得很快。",
    work: "适合传播、内容、学习与连接性强的场景。"
  },
  Cancer: {
    style: "对情绪与氛围很敏感，容易先感知安全或不安全。",
    relationship: "关系里最看重被理解和被照顾的感觉。",
    work: "适合需要长期陪伴、情绪承接和稳定关系的团队。"
  },
  Leo: {
    style: "有舞台感，存在感明显，愿意主动发出能量。",
    relationship: "关系里希望被真诚看见，也会把热度给出去。",
    work: "适合能被看见、需要带动氛围和个人表达的环境。"
  },
  Virgo: {
    style: "重细节和秩序，常通过修正问题建立掌控感。",
    relationship: "关系里会用细节照顾表达在意，但也容易因为细节紧绷。",
    work: "适合强调质量、流程和持续优化的环境。"
  },
  Libra: {
    style: "重体面与平衡，擅长看到双方感受和位置。",
    relationship: "关系里希望互动优雅、对等，不喜欢粗暴拉扯。",
    work: "适合协商、审美、合作与平衡资源的环境。"
  },
  Scorpio: {
    style: "重深度和边界，常能迅速感知人和局势里的真问题。",
    relationship: "关系里要么不进，要进就会想要足够深和足够真。",
    work: "适合复杂议题、深度洞察和高保密需求的场景。"
  },
  Sagittarius: {
    style: "看方向和远景，容易被意义感和空间感点燃。",
    relationship: "关系里需要自由度和成长感，被束太紧会后撤。",
    work: "适合学习、远景、跨界与探索性强的环境。"
  },
  Capricorn: {
    style: "重结果与长期位置，会自然关注结构和责任。",
    relationship: "关系里更相信持续行动，不太依赖情绪化表达。",
    work: "适合目标明确、责任清晰、长期主义的组织。"
  },
  Aquarius: {
    style: "重想法和未来感，容易从系统和群体视角看问题。",
    relationship: "关系里需要思想空间与独立感，过度黏连会失压。",
    work: "适合创新、平台、社群、跨界和新方法导向的环境。"
  },
  Pisces: {
    style: "感受力强，边界柔软，容易接收到细腻情绪。",
    relationship: "关系里很需要情感理解，太强硬的表达会让你收起自己。",
    work: "适合创意、疗愈、内容和高感受力任务。"
  }
};

const houseThemeMap: Record<
  number,
  { title: string; drive: string; relationship: string; work: string; growth: string }
> = {
  1: {
    title: "自我启动",
    drive: "人格驱动力来自自我表达与主动出手，很多事要你先迈第一步才会动起来。",
    relationship: "关系里需要被当成独立个体看见，而不是被定义成某种固定角色。",
    work: "工作环境适合有自主度、有启动权、允许个人风格被看见的位置。",
    growth: "学会在主动表达的同时保留对他人节奏的感知。"
  },
  2: {
    title: "价值沉淀",
    drive: "人格驱动力来自稳定的价值感和可被兑现的回报。",
    relationship: "关系里会自然关注投入与回应是否对等。",
    work: "工作环境适合能把能力和回报绑定在一起的长期位置。",
    growth: "在追求稳定时，也要给自己保留更新价值结构的弹性。"
  },
  3: {
    title: "表达与连接",
    drive: "人格驱动力来自表达、学习和高频信息流动。",
    relationship: "关系里需要持续对话和脑内共鸣，冷掉的沟通会快速耗能。",
    work: "工作环境适合内容、传播、教育、培训和沟通密集型任务。",
    growth: "把高频表达沉淀成可复用的方法，会让影响力稳定很多。"
  },
  4: {
    title: "归属与情绪容器",
    drive: "人格驱动力来自安全感、归属感和内在稳定。",
    relationship: "关系里重视被接住和能不能放心地卸下防备。",
    work: "工作环境适合重陪伴、重关系和重长期信任的场域。",
    growth: "先照顾好自己的情绪底盘，再把温度给别人。"
  },
  5: {
    title: "创作与舞台",
    drive: "人格驱动力来自创作欲、表达欲和被看见后的生命力。",
    relationship: "关系里需要玩心、热度和有趣的互动空间。",
    work: "工作环境适合创意输出、作品导向和带风格的表达位置。",
    growth: "把灵感变成稳定作品，比等“状态好再做”更重要。"
  },
  6: {
    title: "秩序与服务",
    drive: "人格驱动力来自把混乱整理成可执行流程。",
    relationship: "关系里会通过细节照顾和实际行动来表达在意。",
    work: "工作环境适合运营、项目、管理和优化型角色。",
    growth: "别总做救火者，要让你的方法沉淀成系统资产。"
  },
  7: {
    title: "合作与结盟",
    drive: "人格驱动力来自合作、结盟和与他人共同完成事情。",
    relationship: "关系里很在意互动质量，边界不清时尤其耗能。",
    work: "工作环境适合商务、伙伴协同、咨询和合作密集型岗位。",
    growth: "合作前先说清边界，反而能让关系走得更轻松。"
  },
  8: {
    title: "深度与转化",
    drive: "人格驱动力来自深度洞察、风险判断和本质问题。",
    relationship: "关系里不喜欢浮面来往，信任需要通过真实与深度建立。",
    work: "工作环境适合复杂问题、策略分析和高压深度议题。",
    growth: "把深度判断翻译成别人听得懂的话，会让你的价值更容易被接住。"
  },
  9: {
    title: "远景与扩张",
    drive: "人格驱动力来自远景、信念和持续拓宽边界。",
    relationship: "关系里需要共同成长和一起看到更大世界的感觉。",
    work: "工作环境适合教育、研究、跨界和国际化视角任务。",
    growth: "给远景配一张执行地图，理想才不会只停在天空里。"
  },
  10: {
    title: "事业与位置",
    drive: "人格驱动力来自职业目标、社会角色和影响力位置。",
    relationship: "关系里会自然关注彼此是否都在认真承担角色。",
    work: "工作环境适合目标明确、能看见成长台阶和责任位阶的组织。",
    growth: "把远大的目标拆成阶段里程碑，会比长期绷紧更稳。"
  },
  11: {
    title: "社群与网络",
    drive: "人格驱动力来自连接群体、建立网络和共同愿景。",
    relationship: "关系里容易被思想共鸣和长期同行感打动。",
    work: "工作环境适合社群、平台、生态合作和长期网络经营。",
    growth: "经营少量高质量连接，比盲目扩大圈层更有复利。"
  },
  12: {
    title: "内在与修复",
    drive: "人格驱动力来自内省、潜意识修复和幕后整合。",
    relationship: "关系里需要安静、理解和不过度侵入的空间感。",
    work: "工作环境适合研究、策略、幕后支持和深度整理型角色。",
    growth: "定期清理噪音与情绪堆积，你的判断会恢复得更快。"
  }
};

const planetLabelMap: Record<string, string> = {
  sun: "太阳",
  moon: "月亮",
  mercury: "水星",
  venus: "金星",
  mars: "火星",
  jupiter: "木星",
  saturn: "土星",
  uranus: "天王星",
  neptune: "海王星",
  pluto: "冥王星"
};

function elementGenerates(source: ElementName, target: ElementName) {
  return (
    (source === "木" && target === "火") ||
    (source === "火" && target === "土") ||
    (source === "土" && target === "金") ||
    (source === "金" && target === "水") ||
    (source === "水" && target === "木")
  );
}

function elementControls(source: ElementName, target: ElementName) {
  return (
    (source === "木" && target === "土") ||
    (source === "土" && target === "水") ||
    (source === "水" && target === "火") ||
    (source === "火" && target === "金") ||
    (source === "金" && target === "木")
  );
}

function relationBetween(dayMaster: ElementName, other: ElementName) {
  if (dayMaster === other) return "peer";
  if (elementGenerates(dayMaster, other)) return "output";
  if (elementControls(dayMaster, other)) return "wealth";
  if (elementGenerates(other, dayMaster)) return "resource";
  return "officer";
}

function parseBirthDate(birthDate: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
  if (!match) {
    throw new Error("Invalid birthDate");
  }

  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3])
  };
}

function normalizeBirthTime(birthTime?: string) {
  if (!birthTime) {
    return { value: "12:00", estimated: true };
  }

  const match = /^(\d{2}):(\d{2})$/.exec(birthTime);
  if (!match) {
    throw new Error("Invalid birthTime");
  }

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    throw new Error("Invalid birthTime");
  }

  return { value: `${match[1]}:${match[2]}`, estimated: false };
}

function hourBranchIndex(hour: number) {
  return Math.floor(((hour + 1) % 24) / 2);
}

function hourPillarFromDayStem(dayStem: string, hour: number) {
  const dayStemIndex = heavenlyStems.indexOf(dayStem as (typeof heavenlyStems)[number]);
  const startIndex = [0, 2, 4, 6, 8][dayStemIndex % 5];
  const branchIndex = hourBranchIndex(hour);
  const stem = heavenlyStems[(startIndex + branchIndex) % 10];
  const branch = earthlyBranches[branchIndex];
  return `${stem}${branch}`;
}

function countBy<T extends string>(items: T[]) {
  return items.reduce<Record<T, number>>((acc, item) => {
    acc[item] = (acc[item] ?? 0) + 1;
    return acc;
  }, {} as Record<T, number>);
}

function pickTop<T extends string>(map: Record<T, number>) {
  return (Object.entries(map) as Array<[T, number]>)
    .sort((left, right) => right[1] - left[1])
    .map(([key]) => key as T)[0];
}

export function buildZodiacSnapshot(sign: ReturnType<typeof getZodiacSign>, summary: string, strengths: string[], blindSpots: string[]): ZodiacSnapshot {
  const label = getZodiacLabel(sign);
  return {
    sign,
    label,
    title: `${label}个人解读`,
    coreVibe: summary,
    summary,
    strengths,
    blindSpots,
    relationStyle: zodiacRelationMap[sign] ?? zodiacRelationMap.Unknown,
    workStyle: zodiacWorkMap[sign] ?? zodiacWorkMap.Unknown
  };
}

export function buildBaziSnapshot(birthDate: string, birthTime?: string): BaziSnapshot {
  const { year, month, day } = parseBirthDate(birthDate);
  const normalizedTime = normalizeBirthTime(birthTime);
  const [hourText] = normalizedTime.value.split(":");
  const hour = Number(hourText);
  const lunarInfo = solarLunar.solar2lunar(year, month, day);
  const hourPillar = hourPillarFromDayStem(lunarInfo.gzDay[0], hour);
  const dayMaster = lunarInfo.gzDay[0];
  const dayMasterElement = stemElementMap[dayMaster] ?? "土";
  const dayMasterProfile = dayMasterProfileMap[dayMasterElement];

  const elementList: ElementName[] = [
    stemElementMap[lunarInfo.gzYear[0]],
    branchElementMap[lunarInfo.gzYear[1]],
    stemElementMap[lunarInfo.gzMonth[0]],
    branchElementMap[lunarInfo.gzMonth[1]],
    stemElementMap[lunarInfo.gzDay[0]],
    branchElementMap[lunarInfo.gzDay[1]],
    stemElementMap[hourPillar[0]],
    branchElementMap[hourPillar[1]]
  ];
  const elementCounts = countBy(elementList);
  const dominantElement = pickTop(elementCounts);
  const weakestElement = (["木", "火", "土", "金", "水"] as ElementName[])
    .sort((left, right) => (elementCounts[left] ?? 0) - (elementCounts[right] ?? 0))[0];

  const tenGodCounts = countBy(
    [lunarInfo.gzYear[0], lunarInfo.gzMonth[0], lunarInfo.gzDay[0], hourPillar[0]].map((stem) =>
      relationBetween(dayMasterElement, stemElementMap[stem] ?? "土")
    )
  );
  const tenGodFocus = pickTop(tenGodCounts);
  const tenGodInfo = tenGodFocusMap[tenGodFocus];

  return {
    pillars: {
      year: lunarInfo.gzYear,
      month: lunarInfo.gzMonth,
      day: lunarInfo.gzDay,
      hour: hourPillar
    },
    dayMaster,
    dayMasterLabel: `${dayMaster}${dayMasterProfile.label}`,
    dayMasterElement,
    dominantElement,
    weakestElement,
    tenGodFocus: tenGodInfo.label,
    summary: `${dayMasterProfile.summary} 四柱以${lunarInfo.gzYear}年、${lunarInfo.gzMonth}月、${lunarInfo.gzDay}日、${hourPillar}时展开，当前五行更偏${dominantElement}，较弱的是${weakestElement}。${tenGodInfo.summary}`,
    strengths: dayMasterProfile.strengths,
    blindSpots: dayMasterProfile.blindSpots,
    relationHint: tenGodInfo.relationHint,
    workHint: dayMasterProfile.workHint,
    note: normalizedTime.estimated ? "未提供准确出生时间，本次八字时柱按中午 12:00 估算，细节仅供娱乐参考。" : undefined
  };
}

function localBirthMoment(birthDate: string, birthTime: string, birthPlace: BirthPlace) {
  const { year, month, day } = parseBirthDate(birthDate);
  const [hour, minute] = birthTime.split(":").map((value) => Number(value));
  const local = DateTime.fromObject(
    { year, month, day, hour, minute },
    { zone: birthPlace.timezone }
  );

  if (!local.isValid) {
    throw new Error("Invalid birth time zone");
  }

  return local;
}

function dominantHouseLabels(placements: AstroPlanetPlacement[]) {
  const counts = countBy(placements.map((placement) => `${placement.house}`));
  return Object.entries(counts)
    .sort((left, right) => right[1] - left[1])
    .slice(0, 2)
    .map(([house]) => `第${house}宫`);
}

function dominantSignLabels(placements: AstroPlanetPlacement[]) {
  const counts = countBy(placements.map((placement) => placement.sign));
  return Object.entries(counts)
    .sort((left, right) => right[1] - left[1])
    .slice(0, 2)
    .map(([sign]) => sign);
}

export function buildAstroSnapshot(
  birthDate: string,
  birthTime: string | undefined,
  birthPlace: BirthPlace
): AstroSnapshot {
  const normalizedTime = normalizeBirthTime(birthTime);
  const [hour, minute] = normalizedTime.value.split(":").map((value) => Number(value));
  const local = localBirthMoment(birthDate, normalizedTime.value, birthPlace);

  const baseOrigin = new Origin({
    year: local.year,
    month: local.month - 1,
    date: local.day,
    hour,
    minute,
    latitude: birthPlace.latitude,
    longitude: birthPlace.longitude
  });

  let houseSystem = "placidus";
  let isFallback = false;
  let horoscope: Horoscope;

  try {
    horoscope = new Horoscope({
      origin: baseOrigin,
      houseSystem: "placidus",
      zodiac: "tropical",
      aspectPoints: ["bodies", "angles"],
      aspectWithPoints: ["bodies", "angles"],
      aspectTypes: ["major"],
      language: "en"
    });
  } catch {
    houseSystem = "whole-sign";
    isFallback = true;
    horoscope = new Horoscope({
      origin: baseOrigin,
      houseSystem: "whole-sign",
      zodiac: "tropical",
      aspectPoints: ["bodies", "angles"],
      aspectWithPoints: ["bodies", "angles"],
      aspectTypes: ["major"],
      language: "en"
    });
  }

  const planetKeys = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"] as const;
  const placements: AstroPlanetPlacement[] = planetKeys.map((key) => {
    const planet = horoscope.CelestialBodies[key];
    return {
      key,
      label: planetLabelMap[key],
      sign: planet.Sign.label,
      house: planet.House.id,
      retrograde: Boolean(planet.isRetrograde)
    };
  });

  const dominantHouseNumber = Number(dominantHouseLabels(placements)[0]?.replace(/[^\d]/g, "") || "10");
  const dominantHouseTheme = houseThemeMap[dominantHouseNumber] ?? houseThemeMap[10];
  const sunSign = horoscope.CelestialBodies.sun.Sign.label;
  const moonSign = horoscope.CelestialBodies.moon.Sign.label;
  const risingSign = horoscope.Ascendant.Sign.label;
  const midheavenSign = horoscope.Midheaven.Sign.label;
  const risingTemperament = signTemperamentMap[risingSign] ?? signTemperamentMap.Capricorn;
  const moonTemperament = signTemperamentMap[moonSign] ?? signTemperamentMap.Cancer;

  return {
    houseSystem,
    isFallback,
    sunSign,
    moonSign,
    risingSign,
    midheavenSign,
    dominantHouses: dominantHouseLabels(placements),
    dominantSigns: dominantSignLabels(placements),
    planets: placements,
    summary: `太阳落在${sunSign}，月亮落在${moonSign}，上升落在${risingSign}，MC 落在${midheavenSign}。命盘重心偏向${dominantHouseTheme.title}，说明你的注意力常被“${dominantHouseTheme.drive}”这一类议题牵动。`,
    coreDrive: `${risingTemperament.style} ${dominantHouseTheme.drive}`,
    relationshipPattern: `${moonTemperament.relationship} ${dominantHouseTheme.relationship}`,
    workStyle: `${risingTemperament.work} ${dominantHouseTheme.work}`,
    growthTip: dominantHouseTheme.growth,
    note: [
      normalizedTime.estimated ? "未提供准确出生时间，本次星盘按中午 12:00 估算，上升与宫位精度会下降。" : "",
      isFallback ? "当前坐标下 Placidus 宫制不稳定，已自动降级为 Whole Sign 宫制。" : ""
    ]
      .filter(Boolean)
      .join(" ")
  };
}

export function buildLightSummary(input: {
  mbtiCode: string;
  mbtiProfile: MbtiProfile;
  zodiacSnapshot: ZodiacSnapshot;
  baziSnapshot: BaziSnapshot;
  astroSnapshot: AstroSnapshot;
  tarotSpread: TarotSpread;
}): LightSummary {
  const guidanceCard = input.tarotSpread.cards.find((card) => card.position === "guidance");
  return {
    title: `${input.mbtiCode} × ${input.zodiacSnapshot.label} 轻总结`,
    personalityThread: `${input.mbtiProfile.summary} 同时，${input.zodiacSnapshot.coreVibe} 八字里又反复强调${input.baziSnapshot.tenGodFocus}与${input.baziSnapshot.dayMasterElement}性动力，这几套语言都在指向“先建立自己的节奏，再把能量投到真正重要的事”。`,
    workStyle: `${input.astroSnapshot.workStyle} ${input.baziSnapshot.workHint}`,
    relationshipThread: `${input.zodiacSnapshot.relationStyle} ${input.baziSnapshot.relationHint}`,
    note: guidanceCard
      ? `跨体系参考只当线索看待。塔罗建议牌给你的提醒是：${guidanceCard.interpretation}`
      : "跨体系参考只当线索看待，不把它理解成唯一结论。"
  };
}

export function buildBirthReadings(
  config: EvalConfig,
  birthDate: string,
  birthTime: string | undefined,
  birthPlace: BirthPlace
) {
  const sign = getZodiacSign(birthDate);
  const zodiacProfile = config.zodiacProfiles[sign];
  if (!zodiacProfile) {
    throw new Error("Missing zodiac profile");
  }

  const normalizedTime = normalizeBirthTime(birthTime);

  return {
    birthTimeUsed: normalizedTime.value,
    birthTimeEstimated: normalizedTime.estimated,
    zodiacSnapshot: buildZodiacSnapshot(
      sign,
      zodiacProfile.summary,
      zodiacProfile.strengths,
      zodiacProfile.blindSpots
    ),
    baziSnapshot: buildBaziSnapshot(birthDate, normalizedTime.value),
    astroSnapshot: buildAstroSnapshot(birthDate, normalizedTime.value, birthPlace)
  };
}
