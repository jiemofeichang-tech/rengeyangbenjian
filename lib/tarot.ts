import type { TarotCardDraw, TarotOrientation, TarotPosition, TarotSpread } from "./schema";

type TarotCardMeta = {
  key: string;
  name: string;
  keywords: Record<TarotOrientation, string[]>;
  copy: Record<TarotPosition, Record<TarotOrientation, string>>;
};

const POSITION_LABELS: Record<TarotPosition, string> = {
  current: "现状",
  challenge: "阻力",
  guidance: "建议"
};

const ORIENTATION_LABELS: Record<TarotOrientation, string> = {
  upright: "正位",
  reversed: "逆位"
};

const MAJOR_ARCANA: TarotCardMeta[] = [
  {
    key: "the-fool",
    name: "愚者",
    keywords: {
      upright: ["起点", "勇气", "直觉"],
      reversed: ["莽撞", "犹疑", "边界感不足"]
    },
    copy: {
      current: {
        upright: "你正站在一个全新的起点，心里已经有想迈出去的冲动。",
        reversed: "你想换方向，但还在冲动和担心犯错之间来回拉扯。"
      },
      challenge: {
        upright: "当前阻力是太容易先跳进局里，忽略现实条件和节奏安排。",
        reversed: "当前阻力是过度谨慎，把本来能开始的事情拖成了观望。"
      },
      guidance: {
        upright: "建议先给自己一个可控的小试验，用行动验证直觉。",
        reversed: "建议先补齐边界和信息，再决定是否真的要重开一局。"
      }
    }
  },
  {
    key: "the-magician",
    name: "魔术师",
    keywords: {
      upright: ["资源整合", "表达", "启动力"],
      reversed: ["操之过急", "控场过强", "分心"]
    },
    copy: {
      current: {
        upright: "你手上并不缺资源，真正关键的是怎么把它们组织成有效动作。",
        reversed: "你已经有不少办法，但注意力被拉得太散，导致力量没有聚焦。"
      },
      challenge: {
        upright: "阻力在于太想一次把所有工具都用上，反而让动作变形。",
        reversed: "阻力在于你把方法当成了控制感来源，容易因此失去灵活度。"
      },
      guidance: {
        upright: "建议挑一件最关键的事，把资源集中在第一步落地上。",
        reversed: "建议把复杂工具先减半，回到真正有效的核心动作。"
      }
    }
  },
  {
    key: "the-high-priestess",
    name: "女祭司",
    keywords: {
      upright: ["洞察", "感受力", "安静判断"],
      reversed: ["压抑", "迟迟不说", "信号混乱"]
    },
    copy: {
      current: {
        upright: "你现在更适合听见自己真正的感受，而不是急着对外表态。",
        reversed: "你其实已经感觉到问题在哪里，只是还没有整理好怎么说出来。"
      },
      challenge: {
        upright: "阻力在于你知道得很多，却不一定愿意让别人看到你的判断。",
        reversed: "阻力在于你把太多信号都闷在心里，最后连自己也容易混乱。"
      },
      guidance: {
        upright: "建议给自己留出安静观察的时间，再决定要不要行动。",
        reversed: "建议把模糊感写下来，一旦语言清楚了，决策也会清楚。"
      }
    }
  },
  {
    key: "the-empress",
    name: "皇后",
    keywords: {
      upright: ["滋养", "丰盛", "感受力"],
      reversed: ["过度付出", "沉溺舒适", "边界松动"]
    },
    copy: {
      current: {
        upright: "你现在更关注关系里的滋养感，以及一件事能否被温柔地长出来。",
        reversed: "你一边想照顾所有人，一边也开始感到自己的能量被慢慢耗空。"
      },
      challenge: {
        upright: "阻力在于你可能把照顾别人放得太前面，忽略了自己的承受度。",
        reversed: "阻力在于舒适区太诱人，让你不想面对那些真正需要推进的事。"
      },
      guidance: {
        upright: "建议先照顾好自己的节奏，再决定要把精力投给谁。",
        reversed: "建议重新画边界，别把温柔变成无底线的消耗。"
      }
    }
  },
  {
    key: "the-emperor",
    name: "皇帝",
    keywords: {
      upright: ["秩序", "边界", "掌控力"],
      reversed: ["过硬", "固执", "压迫感"]
    },
    copy: {
      current: {
        upright: "你现在需要的是结构、秩序和一个能稳住局面的主心骨。",
        reversed: "你已经很想掌控节奏，但控制感越强，关系里的摩擦也越明显。"
      },
      challenge: {
        upright: "阻力在于你容易把效率和正确放在最前面，忽略情绪缓冲。",
        reversed: "阻力在于标准过硬，别人会先感受到压力，而不是你的用心。"
      },
      guidance: {
        upright: "建议继续把边界说清楚，但也给对方留下反馈空间。",
        reversed: "建议把“必须这样”改成“我们可以怎样更稳”，冲突会少很多。"
      }
    }
  },
  {
    key: "the-hierophant",
    name: "教皇",
    keywords: {
      upright: ["传统", "规则", "传承"],
      reversed: ["教条", "依赖外部标准", "难以更新"]
    },
    copy: {
      current: {
        upright: "你现在正在寻找一套更可靠的规则，帮自己判断接下来怎么走。",
        reversed: "你已经感觉旧规则不太适用了，但新的方法还没真正建立起来。"
      },
      challenge: {
        upright: "阻力在于过度相信权威答案，反而削弱了自己的判断力。",
        reversed: "阻力在于想摆脱旧框架，却还没找到更稳的替代方法。"
      },
      guidance: {
        upright: "建议先借一套成熟方法站稳，再逐步长出你自己的版本。",
        reversed: "建议保留有效规则，把不再适合你的部分勇敢删掉。"
      }
    }
  },
  {
    key: "the-lovers",
    name: "恋人",
    keywords: {
      upright: ["选择", "连结", "价值一致"],
      reversed: ["摇摆", "关系张力", "价值冲突"]
    },
    copy: {
      current: {
        upright: "你眼前的核心议题不是要不要，而是这件事是否真的和你一致。",
        reversed: "你已经进入选择题，但关系和价值感之间还没有真正对齐。"
      },
      challenge: {
        upright: "阻力在于太想两边都要，结果让决策迟迟定不下来。",
        reversed: "阻力在于你对连结有期待，却又害怕承诺后失去弹性。"
      },
      guidance: {
        upright: "建议用“这件事是不是更像我”来做选择，而不是只看利弊。",
        reversed: "建议先说清自己的底线，再判断关系是否值得继续投入。"
      }
    }
  },
  {
    key: "the-chariot",
    name: "战车",
    keywords: {
      upright: ["推进", "胜负心", "执行力"],
      reversed: ["过冲", "失控", "只盯结果"]
    },
    copy: {
      current: {
        upright: "你现在最强的能量是推进，一旦确认方向就会很想立刻上路。",
        reversed: "你已经在高速前进，但节奏太满，开始出现控制感滑动的迹象。"
      },
      challenge: {
        upright: "阻力在于你习惯靠推进解决焦虑，却不一定给自己留缓冲区。",
        reversed: "阻力在于你把速度当成安全感来源，越急越容易偏航。"
      },
      guidance: {
        upright: "建议定一条主线持续推进，同时预留修正窗口。",
        reversed: "建议先降一点速度，把“稳住方向”放在“继续冲”前面。"
      }
    }
  },
  {
    key: "strength",
    name: "力量",
    keywords: {
      upright: ["温柔掌控", "耐心", "内在力量"],
      reversed: ["自我怀疑", "情绪消耗", "硬撑"]
    },
    copy: {
      current: {
        upright: "你现在更需要的是稳稳地拿住自己，而不是靠外放气势压住场面。",
        reversed: "你已经很努力在撑住局面，但内在消耗其实比外表看上去更大。"
      },
      challenge: {
        upright: "阻力在于你总想自己先扛住，结果不知不觉把压力吃满。",
        reversed: "阻力在于你容易怀疑自己够不够好，于是越想证明越累。"
      },
      guidance: {
        upright: "建议把温柔和坚定一起用出来，不必二选一。",
        reversed: "建议承认疲惫，并把求助看成力量的一部分。"
      }
    }
  },
  {
    key: "the-hermit",
    name: "隐士",
    keywords: {
      upright: ["沉淀", "独处", "自我校准"],
      reversed: ["封闭", "拖延接触", "过度退回"]
    },
    copy: {
      current: {
        upright: "你正在往内收，想先把答案在自己心里看清楚。",
        reversed: "你需要独处没错，但退得太深时，外界会很难接近你。"
      },
      challenge: {
        upright: "阻力在于你太习惯先想清楚再行动，容易错过实际窗口。",
        reversed: "阻力在于你把回避误当成了沉淀，结果问题一直停在原地。"
      },
      guidance: {
        upright: "建议保留独处时间，但也为行动设一个明确截止点。",
        reversed: "建议先和可信的人开一次小范围对话，别让自己长期单打独斗。"
      }
    }
  },
  {
    key: "wheel-of-fortune",
    name: "命运之轮",
    keywords: {
      upright: ["转机", "周期", "顺势而为"],
      reversed: ["反复", "节奏失衡", "被动感"]
    },
    copy: {
      current: {
        upright: "你正处在一个周期转换点，新的局面已经开始松动旧结构。",
        reversed: "你感受到局势在变，但还没有完全抓住变化背后的节奏。"
      },
      challenge: {
        upright: "阻力在于你想把变化彻底抓牢，可周期本来就不受人完全控制。",
        reversed: "阻力在于你把暂时的不顺理解成长期趋势，容易失去耐心。"
      },
      guidance: {
        upright: "建议顺着当下正在打开的机会窗口走，而不是回头追旧答案。",
        reversed: "建议先稳住基本盘，等轮盘转回顺风时再放大动作。"
      }
    }
  },
  {
    key: "justice",
    name: "正义",
    keywords: {
      upright: ["判断", "公平", "责任"],
      reversed: ["失衡", "偏见", "回避后果"]
    },
    copy: {
      current: {
        upright: "你正在面对一个需要清晰判断的局面，模糊带来的成本已经变高了。",
        reversed: "你已经察觉某处失衡，但还没真正把问题摆到台面上。"
      },
      challenge: {
        upright: "阻力在于你可能太在意绝对公平，导致决策迟迟不肯落地。",
        reversed: "阻力在于你想避开后果，可拖得越久，代价越容易放大。"
      },
      guidance: {
        upright: "建议把事实、责任和边界一件件说清楚，再谈感受。",
        reversed: "建议先承认哪里已经失衡，再决定如何修正，而不是继续粉饰。"
      }
    }
  },
  {
    key: "the-hanged-man",
    name: "倒吊人",
    keywords: {
      upright: ["暂停", "换视角", "延迟满足"],
      reversed: ["卡住", "无谓牺牲", "拖着不动"]
    },
    copy: {
      current: {
        upright: "你现在更适合先停一下，很多事不是马上推就会更好。",
        reversed: "你已经停太久了，暂停正在从策略变成被动停滞。"
      },
      challenge: {
        upright: "阻力在于你会把“再看看”说成审慎，但其实心里已经很累。",
        reversed: "阻力在于你付出了不少，却不一定真的换来新的视角。"
      },
      guidance: {
        upright: "建议主动选择暂停的期限，让等待变成有边界的观察。",
        reversed: "建议停掉无效牺牲，把精力从拖延里抽出来。"
      }
    }
  },
  {
    key: "death",
    name: "死神",
    keywords: {
      upright: ["结束", "脱旧", "重生前夜"],
      reversed: ["拖着不放", "害怕切断", "旧结构滞留"]
    },
    copy: {
      current: {
        upright: "某个阶段已经走到尾声，真正重要的是你愿不愿意让旧故事结束。",
        reversed: "你知道该翻篇了，但情感和惯性还在拉着你不肯松手。"
      },
      challenge: {
        upright: "阻力在于你想保留旧安全感，于是迟迟不肯完成切换。",
        reversed: "阻力在于你明知旧结构不再合适，却还在期待它自己变好。"
      },
      guidance: {
        upright: "建议主动做一次清理，把真正结束的部分明确结束。",
        reversed: "建议先停掉那件最耗你的旧事，给新阶段腾位置。"
      }
    }
  },
  {
    key: "temperance",
    name: "节制",
    keywords: {
      upright: ["平衡", "调和", "慢慢配比"],
      reversed: ["失衡", "节奏乱", "过度极端"]
    },
    copy: {
      current: {
        upright: "你现在需要的不是加码，而是把不同部分重新调到一个舒服配比。",
        reversed: "你的节奏有些失衡，可能一会儿用力过猛，一会儿又完全抽空。"
      },
      challenge: {
        upright: "阻力在于你想更快见效，却忽略了很多东西需要慢慢调和。",
        reversed: "阻力在于你总在两端摆动，稳定反而成了最难做到的事。"
      },
      guidance: {
        upright: "建议先把作息、情绪和行动节奏调顺，再谈扩大投入。",
        reversed: "建议把最极端的一项先收回来，恢复中段区间。"
      }
    }
  },
  {
    key: "the-devil",
    name: "恶魔",
    keywords: {
      upright: ["执念", "欲望", "束缚感"],
      reversed: ["松绑", "看见依赖", "脱困"]
    },
    copy: {
      current: {
        upright: "你现在和某种执念绑得有点紧，明知累却还舍不得放。",
        reversed: "你已经开始看见哪些依赖关系不再适合自己，这是松绑的开始。"
      },
      challenge: {
        upright: "阻力在于你把短期满足当成安全感来源，越抓越不轻松。",
        reversed: "阻力在于你已经想离开旧束缚，但新的生活方式还没长稳。"
      },
      guidance: {
        upright: "建议先命名那份执念是什么，看清它之后才有机会松开。",
        reversed: "建议持续减少一件最让你失控的习惯，把自由变成日常。"
      }
    }
  },
  {
    key: "the-tower",
    name: "高塔",
    keywords: {
      upright: ["破局", "真相", "旧结构倒塌"],
      reversed: ["预感震动", "回避拆解", "晚一点爆发"]
    },
    copy: {
      current: {
        upright: "眼前的变化来得直接，它逼着你看见哪些结构其实早就不稳了。",
        reversed: "你已经察觉震动要来，只是还想再拖一拖，不愿正面拆开。"
      },
      challenge: {
        upright: "阻力在于你本能想把破局理解成失败，而不是重新搭建的前提。",
        reversed: "阻力在于你努力维护旧秩序，反而让冲击延长。"
      },
      guidance: {
        upright: "建议先救最核心的部分，别把所有东西都试图一起保住。",
        reversed: "建议主动拆一小块，别等整座塔自己塌下来。"
      }
    }
  },
  {
    key: "the-star",
    name: "星星",
    keywords: {
      upright: ["希望", "愿景", "修复"],
      reversed: ["理想化", "信心不足", "等奇迹"]
    },
    copy: {
      current: {
        upright: "你现在仍然保有愿景感，这也是你继续前行的重要能量来源。",
        reversed: "你想相信未来会变好，但眼下还没完全找回那份稳定信心。"
      },
      challenge: {
        upright: "阻力在于愿景太远时，容易让你忽略脚下必须做的那一步。",
        reversed: "阻力在于你把等待好转当成计划，行动因此被拖住了。"
      },
      guidance: {
        upright: "建议把希望落到一个具体行动上，让理想开始具象化。",
        reversed: "建议先做一件能恢复信心的小事，而不是逼自己立刻振作。"
      }
    }
  },
  {
    key: "the-moon",
    name: "月亮",
    keywords: {
      upright: ["情绪迷雾", "敏感", "潜意识波动"],
      reversed: ["看清情绪", "迷雾散开", "不再自欺"]
    },
    copy: {
      current: {
        upright: "你现在更容易被情绪、猜测和未说出口的东西牵动。",
        reversed: "一些曾经说不清的情绪开始浮出水面，这是看清的前奏。"
      },
      challenge: {
        upright: "阻力在于你会把模糊感当成事实，于是越想越不安。",
        reversed: "阻力在于真相快出来了，但你可能还没准备好直面它。"
      },
      guidance: {
        upright: "建议先分清哪些是事实，哪些只是当下情绪放大的猜测。",
        reversed: "建议顺着已经冒出来的线索继续整理，别再把自己带回迷雾。"
      }
    }
  },
  {
    key: "the-sun",
    name: "太阳",
    keywords: {
      upright: ["清晰", "生命力", "被看见"],
      reversed: ["过曝", "高期待", "快乐感下降"]
    },
    copy: {
      current: {
        upright: "你正在回到一个更清楚、更愿意发光的位置上。",
        reversed: "你还是有力量的，只是现在的光感被疲惫和高期待压暗了一些。"
      },
      challenge: {
        upright: "阻力在于你容易把“必须一直明亮”当成要求，给自己太多压力。",
        reversed: "阻力在于快乐感下降后，你会怀疑是不是自己哪里出了问题。"
      },
      guidance: {
        upright: "建议继续让自己被看见，但别忘了安排真正能补能量的部分。",
        reversed: "建议先修复精力，而不是逼自己维持表面的高状态。"
      }
    }
  },
  {
    key: "judgement",
    name: "审判",
    keywords: {
      upright: ["召唤", "回看", "重新定义自己"],
      reversed: ["迟疑", "自我批判", "不肯回应召唤"]
    },
    copy: {
      current: {
        upright: "你正在听见一种更真实的召唤，它要求你重新定义自己接下来要活成什么样。",
        reversed: "你已经隐约知道自己该往哪里走，但心里还有很多自我质疑。"
      },
      challenge: {
        upright: "阻力在于你可能还在用旧身份看自己，导致新选择显得太冒险。",
        reversed: "阻力在于你把反思做成了批判，结果越看越不敢动。"
      },
      guidance: {
        upright: "建议认真回应那份召唤，哪怕只是先做出一个小小的表态。",
        reversed: "建议把自责换成复盘，别让过去的版本继续定义现在的你。"
      }
    }
  },
  {
    key: "the-world",
    name: "世界",
    keywords: {
      upright: ["完成", "整合", "走向更大舞台"],
      reversed: ["收尾未尽", "循环未闭合", "该完成却拖着"]
    },
    copy: {
      current: {
        upright: "你已经来到一个阶段性完成点，很多零散经验正在被整合成整体。",
        reversed: "这件事其实已经接近完成，但还有一个尾巴迟迟没被真正收好。"
      },
      challenge: {
        upright: "阻力在于你很容易又开新局，反而忽略了把旧局好好收完。",
        reversed: "阻力在于最后那一步看似不大，却一直占着你的心力。"
      },
      guidance: {
        upright: "建议好好庆祝一次完成，再决定下一轮往哪里扩展。",
        reversed: "建议先把收尾做干净，闭环后再开始新的目标。"
      }
    }
  }
];

function hashSeed(input: string) {
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createRng(seedText: string) {
  let state = hashSeed(seedText) || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

function buildSpreadSummary(cards: TarotCardDraw[]) {
  const currentCard = cards.find((card) => card.position === "current");
  const challengeCard = cards.find((card) => card.position === "challenge");
  const guidanceCard = cards.find((card) => card.position === "guidance");

  const currentText = currentCard ? `你眼下的状态更像${currentCard.name}${currentCard.orientation === "reversed" ? "逆位" : "正位"}` : "";
  const challengeText = challengeCard ? `卡点主要落在${challengeCard.name}${challengeCard.orientation === "reversed" ? "逆位" : "正位"}提示的主题上` : "";
  const guidanceText = guidanceCard ? `下一步可优先参考${guidanceCard.name}${guidanceCard.orientation === "reversed" ? "逆位" : "正位"}的建议` : "";

  return [currentText, challengeText, guidanceText].filter(Boolean).join("，") + "。";
}

export function generateTarotSpread(seedText: string): TarotSpread {
  const rng = createRng(seedText);
  const pool = [...MAJOR_ARCANA];
  const positions: TarotPosition[] = ["current", "challenge", "guidance"];
  const cards: TarotCardDraw[] = positions.map((position) => {
    const cardIndex = Math.floor(rng() * pool.length);
    const card = pool.splice(cardIndex, 1)[0];
    const orientation: TarotOrientation = rng() >= 0.5 ? "upright" : "reversed";
    const interpretation = card.copy[position][orientation];

    return {
      key: card.key,
      name: card.name,
      orientation,
      position,
      positionLabel: POSITION_LABELS[position],
      orientationLabel: ORIENTATION_LABELS[orientation],
      headline: `${POSITION_LABELS[position]} · ${card.name}${orientation === "reversed" ? "逆位" : "正位"}`,
      interpretation,
      keywords: card.keywords[orientation]
    };
  });

  return {
    version: 1,
    cards,
    summary: buildSpreadSummary(cards),
    guidance: cards.find((card) => card.position === "guidance")?.interpretation ?? "请把抽到的建议牌当作这次阶段里最值得带走的提醒。"
  };
}

export function isValidTarotSpread(spread: TarotSpread | undefined): spread is TarotSpread {
  if (!spread || spread.version !== 1 || !Array.isArray(spread.cards) || spread.cards.length !== 3) {
    return false;
  }

  const seenKeys = new Set<string>();
  const seenPositions = new Set<TarotPosition>();

  for (const card of spread.cards) {
    if (!card.key || !card.name || !card.position || !card.orientation) {
      return false;
    }
    if (seenKeys.has(card.key) || seenPositions.has(card.position)) {
      return false;
    }
    seenKeys.add(card.key);
    seenPositions.add(card.position);
  }

  return true;
}
