export type QuizType = 'single' | 'multi' | 'judge' | 'entry'

export interface Quiz {
  type: QuizType
  stem: string
  options?: string[]
  answer: string
  explain: string
  source?: string
  level?: string
  /** 所属章节（题库分组用） */
  chapter?: string
}

export interface ExamQuestion extends Quiz {
  id: string
  year?: string
  source: string
  url?: string
  /** 难度：基础 / 真题 / 提高 */
  level?: string
  /** 所属章节（题库分组用） */
  chapter?: string
}

/** 三色讲解块：point=关键结论 / mixup=易混点 / step=易错步骤 */
export type TeachKind = 'point' | 'plain' | 'case' | 'mixup' | 'step'

export interface Teach {
  k: TeachKind
  t: string
}

export interface Example {
  kind: string
  stem: string
  /** 解题动作（短步骤，先看这个） */
  steps: string[]
  /** 完整解题步骤，带数字/算式，一行一步 */
  solution?: string[]
  /** 最终答案 */
  answer?: string
}

export interface FigZone { from: number; to: number; label: string; color: string }
export interface FigDot { pct: number; label: string }
export interface FigItem { label: string; sub: string; detail?: string }
export interface FigRow { from: string; to: string; label: string; sub: string; detail?: string }

/** 数据驱动的图：数字存在卡片里，渲染时算坐标，改数字图跟着变 */
export interface FigSpec {
  type: 'axis' | 'ledger' | 'matrix'
  title: string
  subtitle?: string
  center?: string
  zones?: FigZone[]
  dots?: FigDot[]
  ticks?: number[]
  items?: FigItem[]
  rows?: FigRow[]
  notes?: string[]
  /** 分步演示：每步高亮一组方块（ledger 用 items 下标，matrix 用 rows 下标） */
  steps?: { t: string; i: number[] }[]
}

export interface Card {
  id: string
  chapter: string
  section: string
  title: string
  judge: string[]
  entry: string[]
  pitfall: string[]
  tags: string[]
  links: string[]
  /** 三色讲解：先结论、再易混、再易错步骤 */
  teach?: Teach[]
  fig?: FigSpec | FigSpec[]
  examples: Example[]
  quiz: Quiz[]
}

export interface Section {
  name: string
  cards: Card[]
}

export interface Chapter {
  id: string
  title: string
  cards: Card[]
  sections: Section[]
}

export interface Topic {
  id: string
  title: string
  desc: string
  cards: string[]
}
