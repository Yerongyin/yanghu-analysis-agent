export type Priority = 'urgent' | 'important' | 'normal' | 'watch'

export interface Measure {
  text: string
  note?: string
}

export interface Suggestion {
  id: string
  priority: Priority
  part: string
  action: string
  reason: string
  problem: string[]
  measures: Measure[]
  evidence: string[]
  cost: string
  time: string
  source: string
  isNew?: boolean
}

export const priorityMeta: Record<Priority, { label: string; order: number }> = {
  urgent: { label: '紧急', order: 0 },
  important: { label: '重要', order: 1 },
  normal: { label: '一般', order: 2 },
  watch: { label: '观察', order: 3 },
}

export interface Account {
  username: string
  password: string
  name: string
  role: string
}

export const accounts: Account[] = [
  { username: 'engineer', password: '123456', name: '叶工', role: '养护工程师' },
  { username: 'reviewer', password: '123456', name: '李工', role: '技术负责人' },
]

export interface AnalysisRecord {
  id: string
  bridge: string
  route: string
  date: string
  suggestions: number
  status: '待复核' | '已复核' | '分析中'
  files: number
}

export const historyRecords: AnalysisRecord[] = [
  { id: 'a1', bridge: '桃浦河桥', route: 'S5 沪嘉高速', date: '2023-03-15', suggestions: 5, status: '待复核', files: 1 },
  { id: 'a2', bridge: '真北路桥', route: 'S5 沪嘉高速', date: '2023-02-20', suggestions: 3, status: '已复核', files: 2 },
  { id: 'a3', bridge: '外环高速某跨线桥', route: 'S20 外环高速', date: '2022-11-08', suggestions: 4, status: '已复核', files: 1 },
]

export const initialSuggestions: Suggestion[] = [
  {
    id: 's1',
    priority: 'urgent',
    part: '桥台',
    action: '台帽裂缝封闭与锈胀露筋修补',
    reason: '桥台部件得分 72.5（3 类），为全桥最低分部件，裂缝与露筋需尽快处置',
    problem: [
      '台帽竖向裂缝 4 条，最大缝宽 0.10mm，分布在 0# 台帽 2#、4#、7# 梁下',
      '台帽、台身锈胀露筋共 3 处，总面积 0.03㎡',
      '桥台部件得分 72.5 分（3 类），权重 0.31，是拉低全桥评分的主要部件',
    ],
    measures: [
      { text: '凿除表面疏松混凝土，对钢筋除锈并清洗干净后，用修补砂浆修补', note: '对应报告养护建议第 1 条' },
      { text: '对桥台存在的裂缝采用环氧类材料进行封闭处理', note: '对应报告养护建议第 4 条' },
      { text: '桥台渗水处做好防水措施，保证桥面排水畅通', note: '对应报告养护建议第 3 条' },
      { text: '处置后 3 个月复查；若裂缝继续发展，升级为整体加固方案比选' },
    ],
    evidence: [
      '2023 定期检查报告 · 表 2-10 桥台病害表（下行）',
      '2023 定期检查报告 · 表 3-2 桥梁技术状况评分表：桥台 72.5 / 3 类 / 权重 0.31',
      'JTG/T H21-2011《公路桥梁技术状况评定标准》',
    ],
    cost: '约 1.2 万元',
    time: '本月内',
    source: '2023 定期检查报告 · 桥台',
  },
  {
    id: 's2',
    priority: 'important',
    part: '伸缩缝',
    action: '清理堵塞并修补锚固区',
    reason: '0# 台锚固区破损露筋 10 处，3# 台锚固区开裂 0.4m，伸缩缝装置得分 85.0（2 类）',
    problem: [
      '0#、3# 台顶伸缩缝泥沙堵塞',
      '0# 台锚固区破损露筋 10 处，面积 0.1㎡',
      '3# 台锚固区开裂 1 处，长 0.4m；下行 3# 台顶橡胶条破损',
    ],
    measures: [
      { text: '清理伸缩缝内的泥沙杂物，恢复伸缩功能', note: '报告养护建议第 6 条' },
      { text: '锚固区破损露筋处按混凝土修补工艺处理' },
      { text: '锚固区裂缝封闭处理，并检查橡胶条是否需要更换' },
    ],
    evidence: [
      '2023 定期检查报告 · 表 2-1 伸缩缝病害表（上行）',
      '2023 定期检查报告 · 2.2.1.2 伸缩缝装置（下行）',
      '伸缩缝装置得分 85.0（2 类）',
    ],
    cost: '约 0.8 万元',
    time: '本月内',
    source: '2023 定期检查报告 · 伸缩缝',
  },
  {
    id: 's3',
    priority: 'important',
    part: '上部承重构件',
    action: '板梁掉角修补与梁底析白泄水',
    reason: '3 片板梁掉角、3-1# 梁底析白及翼板开裂，上部承重构件得分 85.38（2 类）',
    problem: [
      '3 片板梁掉角共 3 处，总面积 0.03㎡（3-2#、3-3#、3-4#）',
      '3-1# 梁底析白、翼板开裂 1 处（长 0.2m）',
      '3# 孔梁底烟熏痕迹；下行 11 片梁底板烟熏痕迹',
    ],
    measures: [
      { text: '掉角处凿除疏松混凝土后，用修补砂浆修补' },
      { text: '梁底析白区域进行钻孔泄水处理', note: '报告养护建议第 5 条' },
      { text: '翼板裂缝采用环氧类材料封闭' },
    ],
    evidence: [
      '2023 定期检查报告 · 表 2-3 上部承重构件病害表',
      '2023 定期检查报告 · 表 2-7 上部承重构件病害表（下行）',
      '上部承重构件得分 85.38（2 类），权重 0.70',
    ],
    cost: '约 1.5 万元',
    time: '本季度',
    source: '2023 定期检查报告 · 上部承重构件',
  },
  {
    id: 's4',
    priority: 'normal',
    part: '栏杆',
    action: '修补上行南侧护栏破损',
    reason: '上行栏杆、护栏得分 75.0（3 类），0#、3# 台南侧护栏各破损 1 处',
    problem: ['0# 台处南侧护栏破损 1 处，面积 0.01㎡', '3# 台处南侧护栏破损 1 处，面积 0.01㎡'],
    measures: [{ text: '凿除破损混凝土，钢筋除锈后修补砂浆恢复' }],
    evidence: ['2023 定期检查报告 · 表 2-2 栏杆、护栏病害表', '栏杆、护栏得分 75.0（3 类）'],
    cost: '约 0.2 万元',
    time: '本季度',
    source: '2023 定期检查报告 · 栏杆、护栏',
  },
  {
    id: 's5',
    priority: 'watch',
    part: '铰缝',
    action: '先查桥面防水层，再决定是否修补',
    reason: '铰缝渗水连续 4 年存在（4 处通长），趋势「趋向稳定」，报告判定成因为桥面防水层局部失效',
    problem: [
      '上行 2 条、下行 4 处铰缝渗水，部分通长',
      '连续 4 年（2020–2023）均存在，表面修补未见消除',
      '报告成因分析：桥面防水层局部失效，造成雨水下渗',
    ],
    measures: [
      { text: '先检查桥面防水层，找到渗水源头' },
      { text: '重做防水层后，再评估是否需要对铰缝注浆' },
      { text: '不建议只做铰缝表面封堵——连续 4 年未消除，说明病因在防水层' },
    ],
    evidence: [
      '2023 定期检查报告 · 表 4-1 主要病害变化趋势表：铰缝渗水「趋向稳定」',
      '2023 定期检查报告 · 4.2 主要病害成因',
      '表 2-4 / 表 2-8 铰缝病害表',
    ],
    cost: '约 2.5 万元（含防水层）',
    time: '先查后修',
    source: '2023 定期检查报告 · 铰缝',
  },
]

export interface ChatMessage {
  id: string
  role: 'user' | 'bot'
  text: string
  quote?: string
  file?: string
  time: string
}

export const initialMessages: ChatMessage[] = [
  {
    id: 'm0',
    role: 'bot',
    text: '已读完《桃浦河桥 2023 年定期检查报告》，从病害台账、评分和变化趋势里整理了 5 条养护建议，按紧急程度排在左边。有疑问可以直接问我，也可以选中左边的文字引用过来。',
    time: '',
  },
]

export const insightBanner = {
  title: '反复维修提示',
  text: '桥台连续多年是得分最低的部件（72.5 分 / 3 类），裂缝与露筋反复出现。建议对「局部修补」和「整体加固」做一次成本比选，而不是年复一年地修补。',
}
