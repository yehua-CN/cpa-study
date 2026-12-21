// 题库结构自检：node scripts/check-content.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const contentDir = path.resolve(here, '../content')
const read = (name) => JSON.parse(fs.readFileSync(path.join(contentDir, name), 'utf8'))

const math = read('math.json')
const logic = read('logic.json')
const writing = read('writing.json')
const methodData = read('methods.json')
const all = [...math, ...logic]

const errors = []
const fail = (msg) => errors.push(msg)

const VALID_TOPICS = {
  math: ['问题求解', '条件充分性判断'],
  logic: ['形式逻辑', '论证推理', '综合推理'],
}

const ids = new Set()
const dist = { math: {}, logic: {} }

for (const q of all) {
  const where = q.id || '(缺少 id)'
  if (!q.id || ids.has(q.id)) fail(`${where}: id 缺失或重复`)
  ids.add(q.id)
  if (!['math', 'logic'].includes(q.subject)) fail(`${where}: subject 非法`)
  if (!VALID_TOPICS[q.subject]?.includes(q.topic)) fail(`${where}: topic "${q.topic}" 不属于 ${q.subject}`)
  if (!q.point) fail(`${where}: 缺少 point`)
  if (![1, 2, 3].includes(q.difficulty)) fail(`${where}: difficulty 非法`)
  if (!q.stem || !q.explain) fail(`${where}: 缺少 stem 或 explain`)
  if (!/^[A-E]$/.test(q.answer || '')) fail(`${where}: answer 必须是 A–E 大写字母`)
  let count = 0
  if (q.type === 'single') {
    if (!Array.isArray(q.options) || q.options.length !== 5) fail(`${where}: 单选题应有 5 个选项`)
    count = q.options?.length ?? 0
    if (new Set(q.options).size !== count) fail(`${where}: 选项有重复`)
  } else if (q.type === 'cond') {
    if (!Array.isArray(q.conditions) || q.conditions.length !== 2) fail(`${where}: 条件题必须恰有 (1)(2) 两个条件`)
    if (q.options) fail(`${where}: cond 题不要写 options，选项固定为 A–E`)
    count = 5
  } else {
    fail(`${where}: type 必须是 single 或 cond`)
  }
  const idx = (q.answer || '').charCodeAt(0) - 65
  if (idx < 0 || idx >= count) fail(`${where}: answer ${q.answer} 超出选项范围`)
  dist[q.subject][q.answer] = (dist[q.subject][q.answer] ?? 0) + 1
}

if (math.length !== 15) fail(`数学题应为 15 道，当前 ${math.length}`)
if (logic.length !== 15) fail(`逻辑题应为 15 道，当前 ${logic.length}`)
if (math.filter((q) => q.type === 'single').length !== 8) fail('数学问题求解应为 8 道')
if (math.filter((q) => q.type === 'cond').length !== 7) fail('数学条件充分性判断应为 7 道')
if (logic.filter((q) => q.topic === '形式逻辑').length !== 6) fail('形式逻辑应为 6 道')
if (logic.filter((q) => q.topic === '论证推理').length !== 7) fail('论证推理应为 7 道')
if (logic.filter((q) => q.topic === '综合推理').length !== 2) fail('综合推理应为 2 道')

if (!Array.isArray(writing) || writing.length !== 2) fail('写作题应为 2 道')
for (const t of writing) {
  for (const key of ['id', 'kind', 'title', 'minutes', 'minWords', 'prompt', 'dimensions', 'guide', 'checklist', 'reference']) {
    if (!t[key] || (Array.isArray(t[key]) && t[key].length === 0)) fail(`写作 ${t.id}: 缺少 ${key}`)
  }
  if (!['论证有效性分析', '论说文'].includes(t.kind)) fail(`写作 ${t.id}: kind 非法`)
}

// 方法课：每道题必须且只能挂到一张方法卡，方法卡字段完整
const methods = Array.isArray(methodData.methods) ? methodData.methods : []
const byPoint = new Map(all.map((q) => [q.point, q]))
const methodIds = new Set()
const pointOwner = new Map()
const methodGroups = {
  math: ['问题求解', '条件充分性判断'],
  logic: ['形式逻辑', '论证推理', '综合推理'],
}

if (!methods.length) fail('methods.json: methods 为空')
for (const m of methods) {
  const where = m.id || '(方法卡缺少 id)'
  if (!m.id || methodIds.has(m.id)) fail(`${where}: id 缺失或重复`)
  methodIds.add(m.id)
  if (!['math', 'logic'].includes(m.subject)) fail(`${where}: subject 非法`)
  if (!methodGroups[m.subject]?.includes(m.group)) fail(`${where}: group "${m.group}" 不属于 ${m.subject}`)
  for (const key of ['title', 'oneLine', 'example.stem', 'example.answer']) {
    const value = key.split('.').reduce((o, k) => o?.[k], m)
    if (typeof value !== 'string' || !value.trim()) fail(`${where}: 缺少 ${key}`)
  }
  if (!Array.isArray(m.covers) || !m.covers.length) fail(`${where}: covers 不能为空`)
  for (const point of m.covers ?? []) {
    const q = byPoint.get(point)
    if (!q) {
      fail(`${where}: covers 里的题型 "${point}" 在题库中不存在`)
      continue
    }
    if (q.subject !== m.subject) fail(`${where}: 题型 "${point}" 的科目不是 ${m.subject}`)
    if (q.topic !== m.group) fail(`${where}: 题型 "${point}" 属于 ${q.topic}，不能放进 ${m.group}`)
    if (pointOwner.has(point)) fail(`${where}: 题型 "${point}" 已被 ${pointOwner.get(point)} 覆盖，不能重复`)
    pointOwner.set(point, m.id)
  }
  for (const key of ['signal', 'rules', 'traps']) {
    if (!Array.isArray(m[key]) || !m[key].length || m[key].some((s) => typeof s !== 'string' || !s.trim()))
      fail(`${where}: ${key} 至少一条且不能为空`)
  }
  if (!Array.isArray(m.steps) || m.steps.length < 3) fail(`${where}: steps 至少 3 步`)
  for (const s of m.steps ?? []) {
    if (!s?.name || !s?.text) fail(`${where}: steps 每步都要有 name 和 text`)
  }
  if (!Array.isArray(m.example?.steps) || m.example.steps.length < 2) fail(`${where}: example.steps 至少 2 步`)
  if ((m.example?.steps ?? []).some((s) => typeof s !== 'string' || !s.trim())) fail(`${where}: example.steps 不能为空`)
}
for (const q of all) {
  if (!pointOwner.has(q.point)) fail(`题库 ${q.id}: 题型 "${q.point}" 没有对应的方法卡`)
}
for (const subject of ['math', 'logic']) {
  if (!methodData.subjects?.[subject]?.name || !methodData.subjects?.[subject]?.intro)
    fail(`methods.json: 缺少 ${subject} 的科目介绍`)
  const expected = subject === 'math' ? 15 : 8
  const got = methods.filter((m) => m.subject === subject).length
  if (got !== expected) fail(`${subject} 方法卡应为 ${expected} 张，当前 ${got}`)
}
const expectedGroupCounts = {
  问题求解: 8,
  条件充分性判断: 7,
  形式逻辑: 3,
  论证推理: 4,
  综合推理: 1,
}
for (const [group, expected] of Object.entries(expectedGroupCounts)) {
  const got = methods.filter((m) => m.group === group).length
  if (got !== expected) fail(`方法卡分组 ${group} 应为 ${expected} 张，当前 ${got}`)
}

// 关键算式复核（和解析里的数字对应）
const close = (a, b) => Math.abs(a - b) < 1e-9
const checks = [
  ['math-01', close(20 * 1.15 * 1.1, 25.3)],
  ['math-02', close(300 * 0.2 / 0.15 - 300, 100)],
  ['math-03', close(12 * 1.2 / 0.8, 18)],
  ['math-04', close(4 + ((36 - 4) / (4 + 12)) * 4, 12)],
  ['math-05', close((1 - 4 * (1 / 12 + 1 / 18)) / (1 / 18), 8)],
  ['math-06', close(56 - 10, 46)],
  ['math-07', close((6 * 8) / Math.sqrt(6 * 6 + 8 * 8), 4.8)],
  ['math-08', close(3 * 14, 42)],
]
for (const [id, ok] of checks) {
  if (!ok) fail(`${id}: 答案算式复核不通过`)
}

console.log(`题库: 数学 ${math.length} 道 + 逻辑 ${logic.length} 道 + 写作 ${writing.length} 题`)
console.log('数学答案分布:', JSON.stringify(dist.math))
console.log('逻辑答案分布:', JSON.stringify(dist.logic))
console.log('数学题型:', math.reduce((acc, q) => ((acc[q.topic] = (acc[q.topic] ?? 0) + 1), acc), {}))
console.log('逻辑题型:', logic.reduce((acc, q) => ((acc[q.topic] = (acc[q.topic] ?? 0) + 1), acc), {}))
console.log(`方法课: 共 ${methods.length} 张（数学 ${methods.filter((m) => m.subject === 'math').length} + 逻辑 ${methods.filter((m) => m.subject === 'logic').length}），覆盖题型 ${pointOwner.size}/${all.length}`)
if (errors.length) {
  console.error('\n发现 ' + errors.length + ' 个问题:')
  for (const e of errors) console.error(' - ' + e)
  process.exit(1)
}
console.log('内容结构自检通过')
