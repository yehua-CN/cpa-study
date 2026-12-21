import mathRaw from '../../content/math.json'
import logicRaw from '../../content/logic.json'
import writingRaw from '../../content/writing.json'
import type { Question, Subject, WritingTask } from './types'

export const questions: Question[] = [
  ...(mathRaw as unknown as Question[]),
  ...(logicRaw as unknown as Question[]),
]

export const byId: ReadonlyMap<string, Question> = new Map(questions.map((q) => [q.id, q]))

export const writingTasks = writingRaw as unknown as WritingTask[]

export const COND_OPTIONS = [
  '条件（1）充分，但条件（2）不充分。',
  '条件（2）充分，但条件（1）不充分。',
  '条件（1）和（2）单独都不充分，但条件（1）和（2）联合起来充分。',
  '条件（1）充分，条件（2）也充分。',
  '条件（1）和（2）单独都不充分，条件（1）和（2）联合起来也不充分。',
]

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
