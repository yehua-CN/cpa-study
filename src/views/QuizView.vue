<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { cards, examQuestions, questionByQid } from '../lib/data'
import { bank } from '../lib/bank'
import { dueList, state } from '../lib/store'
import type { Card, Quiz } from '../lib/types'
import { navigate, route } from '../lib/router'
import QuestionBlock from '../components/QuestionBlock.vue'

interface Item {
  qid: string
  card?: Card
  q: Quiz
}

const all: Item[] = cards.flatMap((c) =>
  (c.quiz || []).map((q, i) => ({ qid: c.id + '#' + i, card: c, q })),
)
const examPool = computed<Item[]>(() => [
  ...examQuestions.map((q) => ({ qid: q.id, q })),
  ...bank.list.map((q) => ({ qid: q.id, q })),
])

const chapterSel = ref('')
const chapters = computed(() => {
  const set = new Set<string>()
  for (const it of examPool.value) if (it.q.chapter) set.add(it.q.chapter)
  return [...set].sort((a, b) => num(a) - num(b))
})
function num(s: string) {
  const m = s.match(/第([一二三四五六七八九十]+)章/)
  if (!m) return 999
  const d: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }
  const t = m[1]
  if (t.length === 1) return d[t] || 999
  if (t === '十') return 10
  if (t.startsWith('十')) return 10 + (d[t[1]] || 0)
  if (t.endsWith('十')) return (d[t[0]] || 0) * 10
  return (d[t[0]] || 0) * 10 + (d[t[1]] || 0)
}

const stage = ref<'intro' | 'run' | 'end'>('intro')
const queue = ref<Item[]>([])
const cur = ref(0)
const answered = ref(false)
const results = ref<{ item: Item; ok: boolean }[]>([])

const due = computed(() => {
  void state.wrong
  return dueList()
})
const wrongAll = computed(() => Object.values(state.wrong))

function shuffle<T>(a: T[]): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}

function start(mode: 'mix' | 'exam' | 'due' | 'wrong') {
  let pool: Item[] = all
  if (mode === 'exam') {
    pool = examPool.value.filter((it) => !chapterSel.value || it.q.chapter === chapterSel.value)
  }
  if (mode === 'due') {
    const ids = new Set(due.value.map((w) => w.qid))
    pool = [...all, ...examPool.value].filter((i) => ids.has(i.qid))
  } else if (mode === 'wrong') {
    const ids = new Set(wrongAll.value.map((w) => w.qid))
    pool = [...all, ...examPool.value].filter((i) => ids.has(i.qid))
  }
  queue.value = shuffle(pool).slice(0, 10)
  if (!queue.value.length) return
  cur.value = 0
  results.value = []
  answered.value = false
  stage.value = 'run'
}

function onDone(ok: boolean) {  answered.value = true
  results.value.push({ item: queue.value[cur.value], ok })
}

function next() {
  if (cur.value + 1 < queue.value.length) {
    cur.value += 1
    answered.value = false
  } else {
    stage.value = 'end'
  }
}

function goCard(cardId?: string) {
  if (cardId) navigate('/card/' + cardId)
}

const right = computed(() => results.value.filter((r) => r.ok).length)
const score = computed(() => (results.value.length ? Math.round((right.value / results.value.length) * 100) : 0))
const curItem = computed(() => queue.value[cur.value])

// 支持直接打开真题：#/quiz?mode=exam
onMounted(() => {
  const q = route.value.split('?')[1] || ''
  if (new URLSearchParams(q).get('mode') === 'exam') start('exam')
})
</script>

<template>
  <template v-if="stage === 'intro'">
    <div class="panel">
      <div class="h1" style="margin: 0 0 4px">怎么练</div>
      <div class="sub">每次 10 题，答错自动进错题本，按 7 / 14 / 30 天滚动复习。</div>
    </div>
    <div class="kpi" style="margin-bottom: 12px">
      <div class="cell"><div class="v">{{ all.length }}</div><div class="l">题池</div></div>
      <div class="cell"><div class="v" style="color: var(--bad)">{{ due.length }}</div><div class="l">到期</div></div>
      <div class="cell"><div class="v">{{ wrongAll.length }}</div><div class="l">错题</div></div>
    </div>

    <button class="btn primary block" style="height: 48px; margin-bottom: 10px" @click="start('mix')">
      开始一组（10 题）
    </button>
    <div v-if="examPool.length" class="panel" style="padding: 12px 13px; margin-bottom: 10px">
      <div class="tiny" style="margin-bottom: 8px">题库范围</div>
      <select v-model="chapterSel" class="sel">
        <option value="">全部章节 · {{ examPool.length }} 道</option>
        <option v-for="c in chapters" :key="c" :value="c">{{ c }}</option>
      </select>
      <button class="btn primary block" style="margin-top: 10px" @click="start('exam')">
        练题库（10 题）<span class="chip accent" style="margin-left: 6px">{{ chapterSel ? '本章' : '全部' }} · 含主观题</span>
      </button>
    </div>
    <button class="btn block" style="margin-bottom: 10px" :disabled="!due.length" @click="start('due')">
      只做到期复习 <span class="chip bad" style="margin-left: 6px">{{ due.length }}</span>
    </button>
    <button class="btn ghost block" :disabled="!wrongAll.length" @click="start('wrong')">
      错题重做
    </button>

    <div class="empty" style="padding-top: 26px">
      卡片题按 CPA 口径自编；真题来自公开真题汇编，标了年份和出处，答案未改。
    </div>
  </template>

  <template v-else-if="stage === 'run'">
    <div class="between" style="margin: 4px 2px 10px">
      <div class="tiny">{{ cur + 1 }} / {{ queue.length }}</div>
      <button class="tiny" @click="stage = 'end'">提前结束</button>
    </div>
    <div class="progress" style="margin-bottom: 12px">
      <i :style="{ width: ((cur + (answered ? 1 : 0)) / queue.length) * 100 + '%' }" />
    </div>

    <div class="panel" style="padding: 0; overflow: hidden">
      <button
        v-if="curItem.card"
        class="tiny"
        style="display: block; padding: 10px 15px 0; text-align: left"
        @click="goCard(curItem.card.id)"
      >
        {{ curItem.card.title }} ›
      </button>
      <QuestionBlock
        :key="curItem.qid"
        :q="curItem.q"
        :qid="curItem.qid"
        :card-id="curItem.card ? curItem.card.id : ''"
        @done="onDone"
      />
    </div>

    <button v-if="answered" class="btn primary block" style="height: 48px; margin-top: 14px" @click="next">
      {{ cur + 1 < queue.length ? '下一题' : '看结果' }}
    </button>
  </template>

  <template v-else>
    <div class="panel" style="text-align: center">
      <div class="sub">本组 {{ results.length }} 题</div>
      <div style="font-size: 44px; font-weight: 700; margin: 6px 0 2px">{{ score }}<span style="font-size: 20px">分</span></div>
      <div class="sub">答对 {{ right }} / {{ results.length }}，错的已进错题本</div>
    </div>

    <div v-if="results.some((r) => !r.ok)" class="panel" style="padding: 4px 16px">
      <div class="sec-label" style="margin-top: 12px">错的题</div>
      <button
        v-for="(r, i) in results.filter((x) => !x.ok)"
        :key="i"
        class="list-row"
        style="width: 100%; text-align: left"
        @click="goCard(r.item.card && r.item.card.id)"
      >
        <div class="grow">
          <div class="t">{{ r.item.q.stem }}</div>
          <div class="tiny" style="margin-top: 3px">{{ r.item.card ? r.item.card.title : r.item.q.source || '真题' }}</div>
        </div>
        <span class="chip bad">{{ r.item.card ? '看卡' : '真题' }}</span>
      </button>
    </div>

    <button class="btn primary block" style="height: 48px; margin-top: 4px" @click="stage = 'intro'">再来一组</button>
    <button class="btn ghost block" style="margin-top: 10px" @click="navigate('/map')">回地图</button>
  </template>
</template>
