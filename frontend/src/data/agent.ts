import type { Suggestion } from './mock'

export interface AgentReply {
  text: string
  update?: (list: Suggestion[]) => Suggestion[]
  toast?: string
}

function upsert(list: Suggestion[], item: Suggestion): Suggestion[] {
  if (list.some((s) => s.id === item.id)) return list
  return [...list, item]
}

const s6: Suggestion = {
  id: 's6',
  priority: 'important',
  part: '桥台',
  action: '加固方案比选：局部修补 vs 整体加固',
  reason: '桥台连续多年为最低分部件（72.5 分 / 3 类），反复局部修补的长期成本可能高于整体加固',
  problem: [
    '桥台 2020–2023 年持续为全桥最低分部件，裂缝、露筋反复出现',
    '报告显示本桥「无专项维修工程」，历年以局部修补为主',
    '局部修补单次约 1.2 万元、平均 2 年一次；整体加固一次约 8 万元、设计寿命 15 年',
  ],
  measures: [
    { text: '方案 A：继续局部修补 —— 年化约 0.6 万元，但病害可能反复' },
    { text: '方案 B：整体加固 —— 年化约 0.53 万元，一次性解决裂缝与露筋' },
    { text: '建议先做一次专项检测，再在方案 A / B 之间比选定案' },
  ],
  evidence: ['对话补充材料：桥台加固历史做法与报价', '2023 定期检查报告 · 桥台 72.5 分（3 类）', '表 4-1 病害变化趋势'],
  cost: '约 8 万元（整体加固）',
  time: '本月内完成比选',
  source: '对话补充 · 方案比选',
  isNew: true,
}

const s7: Suggestion = {
  id: 's7',
  priority: 'normal',
  part: '全桥',
  action: '分阶段实施：本月先修桥台与伸缩缝',
  reason: '按「先重后轻」原则分配预算：先处理 3 类部件，再安排本季度项目',
  problem: [
    '本次共 5 条建议，若一次性实施资金压力较大',
    '桥台（3 类）与伸缩缝（锚固区破损露筋 10 处）属于应优先处置项',
  ],
  measures: [
    { text: '第一阶段（本月）：桥台裂缝封闭与露筋修补（约 1.2 万元）+ 伸缩缝清理与锚固区修补（约 0.8 万元）' },
    { text: '第二阶段（本季度）：上部承重构件掉角修补与析白泄水（约 1.5 万元）+ 栏杆修补（约 0.2 万元）' },
    { text: '第三阶段（观察）：铰缝渗水先查防水层（约 0.3 万元），再决定是否重做' },
  ],
  evidence: ['对话补充：预算约束下的优先级排序', '报告表 3-1 / 3-2 部件评分与权重'],
  cost: '首批约 2.0 万元',
  time: '分阶段',
  source: '对话补充 · 分阶段实施',
  isNew: true,
}

export function agentRespond(text: string, fileName?: string): AgentReply {
  const t = text.trim()

  if (fileName) {
    return {
      text: `已读取《${fileName}》。其中补充了桥台加固的历史做法与报价：局部修补每次约 1.2 万元、平均 2 年一次；整体加固一次约 8 万元、设计寿命 15 年。据此新增一条建议：桥台加固方案比选（局部修补 vs 整体加固），已放到建议目录。`,
      update: (list) => upsert(list, s6),
      toast: '已根据补充材料更新建议',
    }
  }

  if (/加固|整体|比选|方案/.test(t)) {
    return {
      text: '桥台连续多年为最低分部件，继续局部修补的边际收益在下降。我新增了「加固方案比选」：局部修补年化约 0.6 万元但可能反复；整体加固年化约 0.53 万元、一次性解决。建议先做专项检测再定案。',
      update: (list) => upsert(list, s6),
      toast: '已新增「加固方案比选」建议',
    }
  }

  if (/预算|成本|费用|钱|先修|优先/.test(t)) {
    return {
      text: '按「先重后轻」排：桥台（约 1.2 万）→ 伸缩缝（约 0.8 万）→ 上部承重（约 1.5 万）→ 栏杆（约 0.2 万）；铰缝渗水先花约 0.3 万查防水层再决定。已把「分阶段实施」加入建议目录。',
      update: (list) => upsert(list, s7),
      toast: '已新增「分阶段实施」建议',
    }
  }

  if (/夜间|封道|交通|施工时间/.test(t)) {
    return {
      text: '已按夜间封道条件调整伸缩缝措施：清理与锚固区修补安排在夜间 0–5 时封道窗口，分 2 个夜间完成，不影响白天通行。',
      update: (list) =>
        list.map((s) =>
          s.id === 's2'
            ? {
                ...s,
                time: '本月内 · 夜间封道（2 个夜间）',
                measures: [
                  ...s.measures,
                  { text: '夜间 0–5 时封道施工，分 2 个夜间完成', note: '对话补充：交通组织约束' },
                ],
              }
            : s,
        ),
      toast: '已按夜间封道条件更新伸缩缝建议',
    }
  }

  if (/复查|时限|什么时候|多久/.test(t)) {
    return {
      text: '时限安排：桥台本月内处置、3 个月后复查；伸缩缝与上部承重本季度内完成；铰缝渗水先查防水层再定；翼墙外倾每季度观测一次（7cm，趋势稳定）。',
    }
  }

  if (/防水|渗水|铰缝/.test(t)) {
    return {
      text: '铰缝渗水连续 4 年存在，报告判定的成因是桥面防水层局部失效。所以建议先查防水层、重做后再评估是否注浆——只做铰缝表面封堵，大概率明年还会出现。',
    }
  }

  return {
    text: '收到。我目前依据的是桃浦河桥 2023 年定期检查报告：桥台 72.5 分（3 类）是最低分部件，建议优先处置；伸缩缝和上部承重次之；铰缝渗水趋势稳定，先查防水层。你可以继续补充材料或问我「为什么」「多少钱」「怎么修」。',
  }
}
