export const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

export function shuffle<T>(items: readonly T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export function dateKey(ts: number = Date.now()): string {
  const d = new Date(ts)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** 以本地中午为锚点加减天数，避开夏令时切换的边界 */
export function dateKeyOffset(offset: number, from: number = Date.now()): string {
  const d = new Date(from)
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() + offset)
  return dateKey(d.getTime())
}

export function dayDiff(target: number, from: number = Date.now()): number {
  const targetKey = dateKey(target)
  const fromKey = dateKey(from)
  const parse = (key: string) => {
    const [y, m, d] = key.split('-').map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((parse(targetKey) - parse(fromKey)) / 86400000)
}

export function formatClock(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function formatMinutes(ms: number): string {
  const totalSeconds = Math.round(ms / 1000)
  if (totalSeconds < 60) return '不到 1 分钟'
  const minutes = Math.round(totalSeconds / 60)
  if (minutes < 60) return `${minutes} 分钟`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m ? `${h} 小时 ${m} 分` : `${h} 小时`
}

export function formatDateTime(ts: number): string {
  const d = new Date(ts)
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function formatDue(target: number, now: number = Date.now()): string {
  const diff = dayDiff(target, now)
  if (diff <= 0) return '今天到期'
  if (diff === 1) return '明天到期'
  return `${diff} 天后`
}

export function percent(ok: number, total: number): number {
  if (!total) return 0
  return Math.round((ok / total) * 100)
}

export function countWords(text: string): number {
  // 按中文作文格子习惯：不算空白，标点也算一格
  return text.replace(/\s/g, '').length
}

export interface PlanInfo {
  tag: string
  title: string
  detail: string
  rest: boolean
}

export function weekdayPlan(day: number): PlanInfo {
  switch (day) {
    case 1:
      return {
        tag: '周一 · 数学',
        title: '数学限时 + 错题回炉',
        detail: '先做一组 5 题，把到期错题清掉；不在多，在当天弄懂。',
        rest: false,
      }
    case 2:
      return {
        tag: '周二 · CPA 日',
        title: '今天按 B 档是 CPA 日',
        detail: '管综只做到期复习；没到期就休息，想轻练 5 题也可以。',
        rest: true,
      }
    case 3:
      return {
        tag: '周三 · 逻辑 + 写作',
        title: '逻辑专项 + 动笔写一版',
        detail: '练 10 道逻辑，写作挑一个题写一版；本周至少完成一次修改。',
        rest: false,
      }
    case 4:
      return {
        tag: '周四 · 英语二',
        title: '今天按 B 档是英语二日',
        detail: '管综只做到期复习；有富余就练 5 题保持手感。',
        rest: true,
      }
    case 5:
      return {
        tag: '周五 · 休息',
        title: '今晚全休，不排任务',
        detail: '愿意的话只清到期错题，其余时间留给自己。',
        rest: true,
      }
    case 6:
      return {
        tag: '周六 · 小测',
        title: '10 题混合小测',
        detail: '数学、逻辑混着做，限时完成；对完答案再花同样时间复盘。',
        rest: false,
      }
    default:
      return {
        tag: '周日 · 复盘',
        title: '错题回炉 + 作文重写',
        detail: '清完到期错题，把本周的作文改出下一版；只改最关键的 2–3 处。',
        rest: false,
      }
  }
}

export function greeting(): string {
  const h = new Date().getHours()
  if (h < 6) return '夜深了'
  if (h < 12) return '上午好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // 继续尝试兼容方案
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.top = '-9999px'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.focus()
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  } catch {
    return false
  }
}
