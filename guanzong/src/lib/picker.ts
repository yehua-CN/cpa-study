import { questions, byId, methodById } from './content'
import { state } from './store'
import type { Question, Subject } from './types'
import { shuffle } from './utils'

export type SessionMode = 'today' | 'due' | 'wrong' | 'subject' | 'single' | 'method'

export interface SessionOptions {
  mode: SessionMode
  subject?: Subject
  qid?: string
  /** mode === 'method' 时要练的方法卡 id */
  methodId?: string
  count?: number
}

function isDue(q: Question, now: number): boolean {
  const wrong = state.q[q.id]?.wrong
  return !!wrong && wrong.due <= now
}

function uniqueById(list: Question[]): Question[] {
  const seen = new Set<string>()
  const out: Question[] = []
  for (const q of list) {
    if (!seen.has(q.id)) {
      seen.add(q.id)
      out.push(q)
    }
  }
  return out
}

/** 按模式组题：到期优先、其次没见过的题，再次是以前做错的题，最后才是其余题 */
export function buildQueue(opts: SessionOptions): Question[] {
  const now = Date.now()

  if (opts.mode === 'single') {
    const q = opts.qid ? byId.get(opts.qid) : undefined
    return q ? [q] : []
  }

  if (opts.mode === 'due') {
    return questions
      .filter((q) => isDue(q, now))
      .sort((a, b) => (state.q[a.id]!.wrong!.due - state.q[b.id]!.wrong!.due))
      .slice(0, 20)
  }

  if (opts.mode === 'wrong') {
    return questions
      .filter((q) => !!state.q[q.id]?.wrong)
      .sort((a, b) => (state.q[a.id]!.wrong!.due - state.q[b.id]!.wrong!.due))
      .slice(0, 20)
  }

  if (opts.mode === 'subject' || opts.mode === 'method') {
    let pool: Question[]
    if (opts.mode === 'subject') {
      pool = questions.filter((q) => q.subject === opts.subject)
    } else {
      const method = opts.methodId ? methodById.get(opts.methodId) : undefined
      const covers = method?.covers ?? []
      pool = questions.filter((q) => covers.includes(q.point))
    }
    const count = opts.count ?? 10
    const unseen = shuffle(pool.filter((q) => !state.q[q.id]))
    const due = shuffle(pool.filter((q) => isDue(q, now)))
    const weak = shuffle(
      pool.filter((q) => {
        const s = state.q[q.id]
        return !!s && !isDue(q, now) && s.ok < s.n
      }),
    )
    const rest = shuffle(
      pool.filter((q) => {
        const s = state.q[q.id]
        return !!s && !isDue(q, now) && !(s.ok < s.n)
      }),
    )
    return uniqueById([...unseen, ...due, ...weak, ...rest]).slice(0, count)
  }

  // 今晚：到期错题最多 3 道 + 新题（数学/逻辑交替）+ 旧题巩固
  const count = opts.count ?? 5
  const due = questions
    .filter((q) => isDue(q, now))
    .sort((a, b) => (state.q[a.id]!.wrong!.due - state.q[b.id]!.wrong!.due))
    .slice(0, Math.min(3, count))
  const picked = [...due]
  const seen = new Set(picked.map((q) => q.id))

  const unseenMath = shuffle(questions.filter((q) => q.subject === 'math' && !state.q[q.id]))
  const unseenLogic = shuffle(questions.filter((q) => q.subject === 'logic' && !state.q[q.id]))
  let turn: Subject = Math.random() < 0.5 ? 'math' : 'logic'

  while (picked.length < count && (unseenMath.length > 0 || unseenLogic.length > 0)) {
    const first = turn === 'math' ? unseenMath : unseenLogic
    const second = turn === 'math' ? unseenLogic : unseenMath
    const q = first.shift() ?? second.shift()
    if (!q) break
    if (!seen.has(q.id)) {
      picked.push(q)
      seen.add(q.id)
    }
    turn = turn === 'math' ? 'logic' : 'math'
  }

  if (picked.length < count) {
    const fillers = shuffle(
      questions.filter((q) => {
        if (seen.has(q.id)) return false
        const s = state.q[q.id]
        return !!s && !s.wrong
      }),
    )
    for (const q of fillers) {
      if (picked.length >= count) break
      picked.push(q)
      seen.add(q.id)
    }
  }

  // 题库很小时可能全部已在错题本中，仍然用不重复的题补满
  if (picked.length < count) {
    for (const q of shuffle(questions)) {
      if (picked.length >= count) break
      if (!seen.has(q.id)) {
        picked.push(q)
        seen.add(q.id)
      }
    }
  }

  return picked
}

export function questionStatus(qid: string): 'new' | 'wrong' | 'missed' | 'done' {
  const s = state.q[qid]
  if (!s) return 'new'
  if (s.wrong) return 'wrong'
  if (s.ok < s.n) return 'missed'
  return 'done'
}

export function weakPoints(limit = 3): Array<{ point: string; misses: number; total: number; accuracy: number }> {
  const map = new Map<string, { misses: number; total: number; ok: number }>()
  for (const q of questions) {
    const s = state.q[q.id]
    if (!s || s.n === 0) continue
    const agg = map.get(q.point) ?? { misses: 0, total: 0, ok: 0 }
    agg.misses += s.n - s.ok
    agg.total += s.n
    agg.ok += s.ok
    map.set(q.point, agg)
  }
  return [...map.entries()]
    .map(([point, agg]) => ({
      point,
      misses: agg.misses,
      total: agg.total,
      accuracy: Math.round((agg.ok / agg.total) * 100),
    }))
    .filter((x) => x.misses > 0)
    .sort((a, b) => b.misses - a.misses || a.accuracy - b.accuracy)
    .slice(0, limit)
}
