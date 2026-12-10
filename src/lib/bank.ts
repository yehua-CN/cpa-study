import { reactive, watch } from 'vue'
import type { Quiz } from './types'

const KEY = 'cpa-bank-v1'

export interface BankQuestion extends Quiz {
  id: string
  level?: string
  source?: string
}

let seq = 0

/** 解析粘贴文本为题目数组。兼容【题干】/题干 与 A. / A、 两种写法。 */
export function parseBank(text: string): { list: BankQuestion[]; errors: string[] } {
  const errors: string[] = []
  const blocks = text
    .split(/\n\s*\n(?=\s*(?:【?\s*(?:题干|题目|题)\s*】?|第\s*\d+\s*题))/)
    .map((s) => s.trim())
    .filter(Boolean)

  const list: BankQuestion[] = []
  for (const [i, raw] of blocks.entries()) {
    const lines = raw.split('\n').map((l) => l.trim()).filter(Boolean)
    if (!lines.length) continue

    // 题干
    let stem = ''
    let cursor = 0
    const first = lines[0].replace(/^(?:【\s*(?:题干|题目|题)\s*】|(?:题干|题目|第\s*\d+\s*题)\s*[：:.]?)\s*/, '')
    stem = first
    cursor = 1

    const options: string[] = []
    let answer = ''
    let explain = ''
    let level = ''
    let body: string[] = []

    for (; cursor < lines.length; cursor++) {
      const l = lines[cursor]
      const opt = l.match(/^([A-Z])\s*[.、．:：]\s*(.+)$/)
      if (opt) {
        options.push(opt[2].trim())
        continue
      }
      const ans = l.match(/^(?:【\s*答案\s*】|答案)\s*[：:]?\s*(.+)$/)
      if (ans) {
        answer = ans[1].trim()
        continue
      }
      const exp = l.match(/^(?:【\s*解析\s*】|解析|解答|步骤)\s*[：:]?\s*(.*)$/)
      if (exp) {
        explain += (explain ? '\n' : '') + exp[1].trim()
        continue
      }
      const lv = l.match(/^(?:【?\s*难度\s*】?)\s*[：:]?\s*(.+)$/)
      if (lv) {
        level = lv[1].trim()
        continue
      }
      body.push(l)
    }
    if (!explain && body.length) explain = body.join('\n')

    if (!stem) {
      errors.push(`第 ${i + 1} 段：没读到题干`)
      continue
    }
    if (!answer) {
      errors.push(`第 ${i + 1} 段：没读到答案（${stem.slice(0, 18)}…）`)
      continue
    }

    let type: Quiz['type'] = 'single'
    if (!options.length) type = 'entry'
    else if (options.length === 2 && options[0] === '对' && options[1] === '错') type = 'judge'
    else if (/^[A-Z]{2,}$/.test(answer.replace(/[\s,，、]/g, ''))) type = 'multi'

    list.push({
      id: `custom-${Date.now().toString(36)}-${seq++}`,
      type,
      level: level || '自定义',
      source: '手动导入',
      stem,
      options: options.length ? options : undefined,
      answer: type === 'multi' ? answer.replace(/[^A-Za-z]/g, '').toUpperCase() : answer,
      explain,
    })
  }
  return { list, errors }
}

function load(): BankQuestion[] {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as BankQuestion[]) : []
  } catch {
    return []
  }
}

export const bank = reactive<{ list: BankQuestion[] }>({ list: load() })

watch(
  () => bank.list,
  (v) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(v))
    } catch {
      /* ignore */
    }
  },
  { deep: true },
)

export function addQuestions(qs: BankQuestion[]) {
  bank.list.push(...qs)
}

export function removeQuestion(id: string) {
  const i = bank.list.findIndex((q) => q.id === id)
  if (i >= 0) bank.list.splice(i, 1)
}

export function clearBank() {
  bank.list.splice(0, bank.list.length)
}

export const SAMPLE = `【题干】甲公司为增值税一般纳税人，2×24 年购入一台需安装设备，价款 500 万元、增值税 65 万元，安装费 20 万元。
A. 500 万元
B. 520 万元
C. 565 万元
D. 585 万元
【答案】B
【解析】入账价值 = 500 + 20 = 520（万元），增值税可抵扣不计入。
难度：基础`
