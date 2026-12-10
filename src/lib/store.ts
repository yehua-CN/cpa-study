import { reactive, watch } from 'vue'

const KEY = 'cpa-study-v1'
const DAY = 86400_000

export interface WrongRec {
  qid: string
  cardId: string
  wrong: number
  streak: number
  due: number
  last: number
}

export interface DoneRec {
  n: number
  ok: number
  last: number
}

export interface State {
  learned: Record<string, number>
  wrong: Record<string, WrongRec>
  done: Record<string, DoneRec>
}

function load(): State {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}')
    if (s && typeof s === 'object') {
      return { learned: s.learned || {}, wrong: s.wrong || {}, done: s.done || {} }
    }
  } catch {
    /* ignore */
  }
  return { learned: {}, wrong: {}, done: {} }
}

export const state = reactive<State>(load())

let timer: number | undefined
watch(
  state,
  () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify(state))
      } catch {
        /* quota */
      }
    }, 120)
  },
  { deep: true },
)

export function markLearned(id: string) {
  if (!state.learned[id]) state.learned[id] = Date.now()
}

export function isLearned(id: string) {
  return !!state.learned[id]
}

export function record(qid: string, cardId: string, ok: boolean) {
  const d = state.done[qid] || (state.done[qid] = { n: 0, ok: 0, last: 0 })
  d.n += 1
  if (ok) d.ok += 1
  d.last = Date.now()
  const w = state.wrong[qid]
  if (!ok) {
    state.wrong[qid] = {
      qid,
      cardId,
      wrong: (w?.wrong || 0) + 1,
      streak: 0,
      due: Date.now() + 7 * DAY,
      last: Date.now(),
    }
  } else if (w) {
    const streak = w.streak + 1
    if (streak >= 3) delete state.wrong[qid]
    else state.wrong[qid] = {
      ...w,
      streak,
      due: Date.now() + (streak === 1 ? 14 : 30) * DAY,
      last: Date.now(),
    }
  }
}

export function dueList(): WrongRec[] {
  const now = Date.now()
  return Object.values(state.wrong)
    .filter((w) => w.due <= now)
    .sort((a, b) => a.due - b.due)
}

export function wrongList(): WrongRec[] {
  return Object.values(state.wrong).sort((a, b) => b.last - a.last)
}

export function stats() {
  const all = Object.values(state.done)
  const n = all.reduce((s, d) => s + d.n, 0)
  const ok = all.reduce((s, d) => s + d.ok, 0)
  const learned = Object.keys(state.learned).length
  return { answered: n, correct: ok, rate: n ? Math.round((ok / n) * 100) : 0, learned, wrong: Object.keys(state.wrong).length }
}

export function exportJson(): string {
  return JSON.stringify({ v: 1, at: Date.now(), ...state }, null, 0)
}

export function importJson(text: string) {
  const s = JSON.parse(text)
  if (!s || typeof s !== 'object' || !s.learned) throw new Error('格式不对')
  state.learned = s.learned || {}
  state.wrong = s.wrong || {}
  state.done = s.done || {}
}

export function resetAll() {
  state.learned = {}
  state.wrong = {}
  state.done = {}
  localStorage.removeItem(KEY)
}
