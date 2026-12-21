export type Subject = 'math' | 'logic'

export type QType = 'single' | 'cond'

export type Confidence = 'sure' | 'unsure' | 'guess'

export type Theme = 'auto' | 'light' | 'dark'

export interface Question {
  id: string
  subject: Subject
  /** 页面筛选用的大类：问题求解 / 条件充分性判断 / 形式逻辑 / 论证推理 / 综合推理 */
  topic: string
  /** 具体知识点，用于错题和薄弱点标签 */
  point: string
  type: QType
  difficulty: 1 | 2 | 3
  stem: string
  /** 条件充分性判断专用 */
  conditions?: string[]
  /** 选择题选项（不含 A. 前缀）；cond 类型使用固定 A–E 选项 */
  options?: string[]
  /** A–E */
  answer: string
  explain: string
  tip?: string
}

export interface WritingTask {
  id: string
  kind: '论证有效性分析' | '论说文'
  title: string
  score: number
  minutes: number
  minWords: number
  prompt: string
  dimensions: string[]
  guide: string[]
  checklist: string[]
  reference: string[]
}

export interface MethodStep {
  name: string
  text: string
}

export interface MethodExample {
  stem: string
  steps: string[]
  answer: string
}

export interface MethodCard {
  id: string
  subject: Subject
  /** 问题求解 / 条件充分性判断 / 形式逻辑 / 论证推理 / 综合推理 */
  group: string
  title: string
  /** 这张卡覆盖的题库题型（question.point），一道题只归一张主卡 */
  covers: string[]
  oneLine: string
  signal: string[]
  steps: MethodStep[]
  rules: string[]
  traps: string[]
  example: MethodExample
}

export interface MethodSubjectInfo {
  name: string
  intro: string
  principles: string[]
}

export interface MethodsData {
  version: number
  subjects: Record<Subject, MethodSubjectInfo>
  methods: MethodCard[]
}

export interface WrongInfo {
  /** 0 = 刚错/刚蒙对，隔天第一次回访；连续答对后依次到 1、2、3，再对一次移出 */
  stage: number
  due: number
  since: number
  cause?: string
  lucky?: boolean
}

export interface QStat {
  n: number
  ok: number
  last: number
  lastOk: boolean
  lastMs: number
  wrong?: WrongInfo
}

export interface DayStat {
  n: number
  ok: number
  ms: number
}

export interface EssayVersion {
  id: string
  at: number
  text: string
  words: number
  checks: number[]
}

export interface Draft {
  text: string
  checks: number[]
  at: number
}

export interface AnswerRecord {
  qid: string
  choice: string | null
  ok: boolean
  ms: number
  confidence: Confidence | null
}

export interface AppState {
  q: Record<string, QStat>
  days: Record<string, DayStat>
  essays: Record<string, EssayVersion[]>
  drafts: Record<string, Draft>
  settings: { theme: Theme }
}
