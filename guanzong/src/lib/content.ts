import mathRaw from '../../content/math.json'
import logicRaw from '../../content/logic.json'
import writingRaw from '../../content/writing.json'
import methodsRaw from '../../content/methods.json'
import type { MethodCard, MethodsData, Question, Subject, WritingTask } from './types'

export const questions: Question[] = [
  ...(mathRaw as unknown as Question[]),
  ...(logicRaw as unknown as Question[]),
]

export const byId: ReadonlyMap<string, Question> = new Map(questions.map((q) => [q.id, q]))

export const writingTasks = writingRaw as unknown as WritingTask[]

export const methodData = methodsRaw as unknown as MethodsData
export const methods: MethodCard[] = methodData.methods
export const methodById: ReadonlyMap<string, MethodCard> = new Map(methods.map((m) => [m.id, m]))

const methodByPoint = new Map<string, MethodCard>()
for (const m of methods) {
  for (const point of m.covers) methodByPoint.set(point, m)
}

/** 题型 → 主方法卡（内容校验保证每个 question.point 唯一命中） */
export function methodForPoint(point: string): MethodCard | undefined {
  return methodByPoint.get(point)
}

export function methodForQuestion(q: Question): MethodCard | undefined {
  return methodByPoint.get(q.point)
}

/** 一组题涉及的方法卡，按题目出现顺序去重 */
export function methodsForQuestions(qs: Question[]): MethodCard[] {
  const seen = new Set<string>()
  const out: MethodCard[] = []
  for (const q of qs) {
    const m = methodByPoint.get(q.point)
    if (m && !seen.has(m.id)) {
      seen.add(m.id)
      out.push(m)
    }
  }
  return out
}

export function methodsBySubject(subject: Subject): MethodCard[] {
  return methods.filter((m) => m.subject === subject)
}

export function questionCountForMethod(m: MethodCard): number {
  return questions.filter((q) => m.covers.includes(q.point)).length
}

export const COND_OPTIONS = [
  '条件（1）充分，但条件（2）不充分。',
  '条件（2）充分，但条件（1）不充分。',
  '条件（1）和（2）单独都不充分，但条件（1）和（2）联合起来充分。',
  '条件（1）充分，条件（2）也充分。',
  '条件（1）和（2）单独都不充分，条件（1）和（2）联合起来也不充分。',
]

/** 条件充分性判断 A–E 速记，用于方法课列表、方法卡与做题前速览 */
export const DS_RULES = [
  { key: 'A', label: '仅条件（1）充分' },
  { key: 'B', label: '仅条件（2）充分' },
  { key: 'C', label: '单独都不充分，联合充分' },
  { key: 'D', label: '两个条件各自充分' },
  { key: 'E', label: '联合起来也不充分' },
] as const

export const SUBJECT_INFO: Record<Subject, { name: string; full: string; tagline: string }> = {
  math: { name: '数学', full: '数学基础', tagline: '问题求解 75 分：15 题 × 5 分；条件充分性判断 15 题 × 3 分。' },
  logic: { name: '逻辑', full: '逻辑推理', tagline: '30 题 × 2 分，共 60 分。形式逻辑、论证推理、综合推理。' },
}

export function optionsFor(q: Question): string[] {
  return q.type === 'cond' ? COND_OPTIONS : (q.options ?? [])
}

export function answerText(q: Question): string {
  const options = optionsFor(q)
  const idx = q.answer.toUpperCase().charCodeAt(0) - 65
  return `${q.answer.toUpperCase()}. ${options[idx] ?? ''}`
}

export function letterAt(index: number): string {
  return String.fromCharCode(65 + index)
}
