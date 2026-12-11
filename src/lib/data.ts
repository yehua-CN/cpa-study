import type { Card, Chapter, ExamQuestion, Quiz, Topic } from './types'

/** 兼容两套 fig schema：新（note/root/foot/axis.bands/rows 数字下标）→ 旧（subtitle/center/notes/zones/rows 字符串） */
function normalizeFig(f: any): any {
  if (!f) return undefined
  const out: any = { ...f }
  out.subtitle = f.subtitle ?? f.note ?? ''
  out.notes = f.notes ?? (f.foot ? [f.foot] : [])
  out.center = f.center ?? f.root?.label ?? ''
  if (f.type === 'axis') {
    const a = f.axis || {}
    out.zones = f.zones ?? a.bands ?? []
    out.dots = (f.dots ?? a.dots ?? []).map((d: any) => ({ pct: d.pct ?? d.x ?? 0, label: d.label }))
    out.ticks = f.ticks ?? a.ticks ?? [0, 50, 100]
  }
  if (f.type === 'matrix' && Array.isArray(f.rows)) {
    out.rows = f.rows.map((r: any) => ({
      ...r,
      from: typeof r.from === 'number' ? (f.from?.[r.from]?.label ?? r.from) : r.from,
      to: typeof r.to === 'number' ? (f.to?.[r.to]?.label ?? r.to) : r.to,
      sub: r.sub ?? r.side ?? '',
    }))
  }
  return out
}


const mods = import.meta.glob('../../content/ch*.json', { eager: true }) as Record<
  string,
  { default: Card[] }
>

/** 导入的卡可能省略空数组字段，这里统一补齐，避免渲染期崩溃 */
function normalize(c: Card): Card {
  return {
    ...c,
    judge: c.judge || [],
    entry: c.entry || [],
    pitfall: c.pitfall || [],
    tags: c.tags || [],
    links: c.links || [],
    teach: c.teach || [],
    examples: (c.examples || []).map((e) => ({
      kind: e.kind || '例题',
      stem: e.stem || '',
      steps: e.steps || [],
      solution: e.solution || [],
      answer: e.answer,
    })),
    quiz: c.quiz || [],
    fig: Array.isArray((c as any).fig)
      ? (c as any).fig.map(normalizeFig).filter(Boolean)
      : normalizeFig((c as any).fig),
  }
}

const chapters: Chapter[] = Object.entries(mods)
  .map(([path, mod]) => {
    const cards = ((mod.default || []) as Card[]).map(normalize)
    const id = path.match(/ch\d+/)?.[0] ?? path
    const sections: Chapter['sections'] = []
    for (const c of cards) {
      const last = sections[sections.length - 1]
      if (last && last.name === c.section) last.cards.push(c)
      else sections.push({ name: c.section, cards: [c] })
    }
    return { id, title: cards[0]?.chapter || id, cards, sections }
  })
  .sort((a, b) => a.id.localeCompare(b.id))

export { chapters }

export const cards: Card[] = chapters.flatMap((c) => c.cards)
export const cardById = new Map(cards.map((c) => [c.id, c]))

export const totalCards = cards.length

interface ExamFile {
  chapter: string
  questions: ExamQuestion[]
}

const examMods = import.meta.glob('../../content/exams/*.json', { eager: true }) as Record<
  string,
  { default: ExamFile }
>

export const examQuestions: ExamQuestion[] = Object.entries(examMods)
  .sort(([a], [b]) => a.localeCompare(b))
  .flatMap(([, m]) => m.default?.questions || [])

/** qid → 题目 + 所属卡片（真题无卡时 cardId 为空），错题本据此还原题干 */
export const questionByQid = new Map<string, { q: Quiz; cardId: string; source?: string }>()
for (const c of cards) {
  ;(c.quiz || []).forEach((q, i) => questionByQid.set(`${c.id}#${i}`, { q, cardId: c.id }))
}
for (const q of examQuestions) {
  questionByQid.set(q.id, { q, cardId: '', source: q.source })
}

export interface SearchDoc {
  card: Card
  title: string
  body: string
  raw: string
}

export const searchDocs: SearchDoc[] = cards.map((c) => {
  const body = [...c.judge, ...c.entry, ...c.pitfall, ...c.tags, c.section].join(' ')
  return {
    card: c,
    title: c.title.toLowerCase(),
    body: body.toLowerCase(),
    raw: (c.title + ' ' + body).toLowerCase(),
  }
})

export interface Hit {
  card: Card
  score: number
  snippet: string
}

export function search(q: string): Hit[] {
  const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (!terms.length) return []
  const hits: Hit[] = []
  for (const doc of searchDocs) {
    let score = 0
    for (const t of terms) {
      if (doc.title.includes(t)) score += 10
      if (doc.body.includes(t)) score += 4
      if (doc.raw.includes(t)) score += 1
    }
    if (!score) continue
    hits.push({ card: doc.card, score, snippet: snippetOf(doc.card, terms[0]) })
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, 40)
}

function snippetOf(c: Card, term: string): string {
  const pool = [...c.judge, ...c.pitfall, ...c.entry]
  const hit = pool.find((s) => s.toLowerCase().includes(term))
  const text = hit || pool[0] || c.section
  return text.length > 90 ? text.slice(0, 90) + '…' : text
}

const metaMods = import.meta.glob('../../content/meta/*.json', { eager: true })
const metas: Record<string, { chapterLead?: string; sections?: { name: string; lead: string }[] }> = {}
for (const [path, mod] of Object.entries(metaMods)) {
  const id = path.match(/meta\/(ch\d+)\.json/)?.[1]
  if (id) metas[id] = (mod as any).default || (mod as any)
}

export const topics: Topic[] = chapters.map((ch) => ({
  id: 'topic-' + ch.id,
  title: ch.title.replace(/^第[一二三四五六七八九十]+章\s*/, ''),
  desc: chapterLead(ch.id) || `${ch.cards.length} 张卡，按知识地图的顺序串起来。`,
  cards: ch.cards.map((c) => c.id),
}))

export function linkedCards(c: Card): Card[] {
  return c.links.map((id) => cardById.get(id)).filter(Boolean) as Card[]
}

export function chapterLead(chapterId: string): string {
  return metas[chapterId]?.chapterLead || ''
}

export function sectionLead(sectionName: string): string {
  for (const m of Object.values(metas)) {
    const hit = m.sections?.find((s) => s.name === sectionName)
    if (hit) return hit.lead || ''
  }
  return ''
}

/* ---------- 学习路线（前置 → 后续）与图解 ---------- */

export interface FlowRoute {
  id: string
  title: string
  cards: string[]
}

const flowMods = import.meta.glob('../../content/flow/*.json', { eager: true }) as Record<string, any>

export function flowRoutes(chapterId: string): FlowRoute[] {
  const key = Object.keys(flowMods).find((p) => p.endsWith('/' + chapterId + '.json'))
  if (key) {
    const doc = flowMods[key]?.default ?? flowMods[key]
    if (doc?.routes?.length) return doc.routes as FlowRoute[]
  }
  // 没手写路线就按“节”自动生成：一节课一条路线，标题取节名后半段
  const ch = chapters.find((c) => c.id === chapterId)
  if (!ch) return []
  return ch.sections.map((sec) => ({
    id: chapterId + '-' + sec.name.slice(0, 6),
    title: sec.name.replace(/^第[一二三四五六七八九十]+节\s*/, '') || sec.name,
    cards: sec.cards.map((c) => c.id),
  }))
}

export function cardTitle(id: string): string {
  return cardById.get(id)?.title ?? id
}
