import { reactive, watch } from 'vue'
import type {
  AppState,
  Confidence,
  DayStat,
  Draft,
  EssayVersion,
  QStat,
  Theme,
  WrongInfo,
} from './types'
import { dateKey } from './utils'

export const STORAGE_KEY = 'guan-study-v1'
export const DAY_MS = 86400000
/** stage 0→隔天，stage 1→3 天，stage 2→7 天，stage 3→14 天；再答对一次移出错题本 */
export const REVIEW_GAPS = [1, 3, 7, 14]

function freshState(): AppState {
  return {
    q: {},
    days: {},
    essays: {},
    drafts: {},
    settings: { theme: 'auto' },
  }
}

function normalize(raw: unknown): AppState {
  const next = freshState()
  if (!raw || typeof raw !== 'object') return next
  const src = raw as Record<string, any>
  if (src.q && typeof src.q === 'object' && !Array.isArray(src.q)) next.q = src.q
  if (src.days && typeof src.days === 'object' && !Array.isArray(src.days)) next.days = src.days
  if (src.essays && typeof src.essays === 'object' && !Array.isArray(src.essays)) next.essays = src.essays
  if (src.drafts && typeof src.drafts === 'object' && !Array.isArray(src.drafts)) next.drafts = src.drafts
  const theme = src.settings?.theme
  if (theme === 'auto' || theme === 'light' || theme === 'dark') next.settings.theme = theme
  return next
}

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return freshState()
    return normalize(JSON.parse(raw))
  } catch {
    return freshState()
  }
}

export const state = reactive<AppState>(loadState())

let persistTimer: number | undefined

export function flushState() {
  if (persistTimer) {
    window.clearTimeout(persistTimer)
    persistTimer = undefined
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // 存储空间已满或被禁用时静默；界面仍可在内存中继续使用
  }
}

watch(
  state,
  () => {
    if (persistTimer) window.clearTimeout(persistTimer)
    persistTimer = window.setTimeout(flushState, 120)
  },
  { deep: true },
)

export interface WrongItem {
  qid: string
  stat: QStat
  wrong: WrongInfo
}

export function wrongItems(): WrongItem[] {
  const list: WrongItem[] = []
  for (const [qid, stat] of Object.entries(state.q)) {
    if (stat.wrong) list.push({ qid, stat, wrong: stat.wrong })
  }
  return list.sort((a, b) => a.wrong.due - b.wrong.due)
}

export function dueItems(now: number = Date.now()): WrongItem[] {
  return wrongItems().filter((item) => item.wrong.due <= now)
}

export function todayStats(): DayStat {
  return state.days[dateKey()] ?? { n: 0, ok: 0, ms: 0 }
}

/**
 * 记录一次作答。
 * - 答错或“蒙的”（哪怕蒙对）都会进入/重置错题本，隔天回访。
 * - 错题本里的题连续答对：间隔 3 → 7 → 14 天，再答对一次移出。
 */
export function recordAnswer(qid: string, ok: boolean, ms: number, confidence: Confidence | null = null) {
  const now = Date.now()
  const elapsed = Math.max(0, Math.round(ms))
  const stat =
    state.q[qid] ??
    (state.q[qid] = {
      n: 0,
      ok: 0,
      last: 0,
      lastOk: false,
      lastMs: 0,
    })

  stat.n += 1
  if (ok) stat.ok += 1
  stat.last = now
  stat.lastOk = ok
  stat.lastMs = elapsed

  const lucky = ok && confidence === 'guess'
  const needsReview = !ok || lucky

  if (needsReview) {
    stat.wrong = {
      stage: 0,
      due: now + REVIEW_GAPS[0] * DAY_MS,
      since: stat.wrong?.since ?? now,
      cause: stat.wrong?.cause,
      lucky,
    }
  } else if (stat.wrong) {
    const nextStage = stat.wrong.stage + 1
    if (nextStage >= REVIEW_GAPS.length) {
      delete stat.wrong
    } else {
      stat.wrong.stage = nextStage
      stat.wrong.due = now + REVIEW_GAPS[nextStage] * DAY_MS
      stat.wrong.lucky = false
    }
  }

  const key = dateKey(now)
  const day =
    state.days[key] ??
    (state.days[key] = {
      n: 0,
      ok: 0,
      ms: 0,
    })
  day.n += 1
  if (ok) day.ok += 1
  day.ms += elapsed
}

export function setCause(qid: string, cause: string) {
  const wrong = state.q[qid]?.wrong
  if (wrong) wrong.cause = wrong.cause === cause ? undefined : cause
}

export function latestVersion(taskId: string): EssayVersion | undefined {
  const list = state.essays[taskId]
  return list && list.length ? list[list.length - 1] : undefined
}

export function essayVersions(taskId: string): EssayVersion[] {
  return state.essays[taskId] ?? []
}

export function deleteEssayVersion(taskId: string, versionId: string) {
  const list = state.essays[taskId]
  if (!list) return
  const index = list.findIndex((v) => v.id === versionId)
  if (index >= 0) list.splice(index, 1)
}

/** 保存一个新版本；若与上一版正文完全相同则返回 null（避免无意义重复） */
export function saveEssayVersion(taskId: string, text: string, words: number, checks: number[]): EssayVersion | null {
  const list = state.essays[taskId] ?? (state.essays[taskId] = [])
  const last = list[list.length - 1]
  if (last && last.text === text) return null
  const version: EssayVersion = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    at: Date.now(),
    text,
    words,
    checks: [...checks].sort((a, b) => a - b),
  }
  list.push(version)
  if (list.length > 40) list.splice(0, list.length - 40)
  return version
}

export function saveDraft(taskId: string, text: string, checks: number[]) {
  state.drafts[taskId] = {
    text,
    checks: [...checks].sort((a, b) => a - b),
    at: Date.now(),
  }
}

export function getDraft(taskId: string): Draft | undefined {
  return state.drafts[taskId]
}

export function exportData() {
  return {
    app: 'guan-study',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: JSON.parse(JSON.stringify(state)),
  }
}

export function importData(text: string): { ok: boolean; message: string } {
  try {
    const raw = JSON.parse(text)
    const payload = raw?.data ?? raw
    if (
      !payload ||
      typeof payload !== 'object' ||
      !payload.q ||
      typeof payload.q !== 'object' ||
      Array.isArray(payload.q)
    ) {
      return { ok: false, message: '这不是本应用的有效备份' }
    }
    for (const [qid, stat] of Object.entries(payload.q as Record<string, any>)) {
      if (!stat || typeof stat !== 'object' || typeof stat.n !== 'number' || typeof stat.ok !== 'number') {
        return { ok: false, message: `备份中题目 ${qid} 的记录格式不正确` }
      }
    }
    Object.assign(state, normalize(payload))
    flushState()
    return { ok: true, message: '备份已恢复' }
  } catch {
    return { ok: false, message: '粘贴的内容不是有效的 JSON 备份' }
  }
}

export function resetAll() {
  Object.assign(state, freshState())
  flushState()
}

export function setTheme(theme: Theme) {
  state.settings.theme = theme
}
