<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { navigate } from '../lib/router'
import { dueItems, recordAnswer, setCause, wrongItems } from '../lib/store'
import { byId, SUBJECT_INFO } from '../lib/content'
import { formatDue } from '../lib/utils'
import { showToast } from '../lib/toast'
import type { Subject } from '../lib/types'
import AppIcon from '../components/AppIcon.vue'

const now = ref(Date.now())
let timer: number | undefined
onMounted(() => {
  timer = window.setInterval(() => (now.value = Date.now()), 60000)
})
onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer)
})

const filter = ref<'all' | Subject>('all')
const causes = ['概念不清', '方法不会', '计算失误', '看错题目', '时间不够']

const allItems = computed(() =>
  wrongItems()
    .map((w) => ({ ...w, q: byId.get(w.qid) }))
    .filter((x) => !!x.q),
)
const dueCount = computed(() => dueItems(now.value).length)
const list = computed(() =>
  allItems.value.filter((x) => filter.value === 'all' || x.q!.subject === filter.value),
)

function overdue(due: number) {
  const diff = now.value - due
  return diff > 0 ? Math.floor(diff / 86400000) : -1
}
function dueLabel(due: number) {
  const late = overdue(due)
  if (late >= 0) return late === 0 ? '今天到期' : `已逾期 ${late} 天`
  return formatDue(due, now.value)
}
function startDue() {
  if (dueCount.value === 0) {
    showToast('今天没有到期的错题')
    return
  }
  navigate('/practice?mode=due')
}
function startAll() {
  navigate('/practice?mode=wrong')
}
function remove(qid: string) {
  recordAnswer(qid, true, 0)
  showToast('已移出错题本')
}
</script>

<template>
  <section class="view">
    <div class="page-head">
      <div>
        <p class="eyebrow">错题本</p>
        <h1>把错过的，变成会的</h1>
      </div>
      <div class="head-count">
        <strong>{{ dueCount }}</strong>
        <span>今天到期</span>
      </div>
    </div>

    <div class="review-callout" v-if="allItems.length">
      <div class="callout-icon"><AppIcon name="refresh" :size="22" /></div>
      <div class="callout-body">
        <strong>隔天 → 3 天 → 7 天 → 14 天</strong>
        <p>错题本里的题连续答对 4 次就移出；答错或蒙对会重新排期。共 {{ allItems.length }} 道。</p>
      </div>
    </div>

    <div class="chip-row" role="tablist" aria-label="按科目筛选">
      <button class="chip" :class="{ active: filter === 'all' }" @click="filter = 'all'">全部 {{ allItems.length }}</button>
      <button class="chip" :class="{ active: filter === 'math' }" @click="filter = 'math'">数学</button>
      <button class="chip" :class="{ active: filter === 'logic' }" @click="filter = 'logic'">逻辑</button>
    </div>

    <div v-if="list.length" class="wrong-list">
      <article v-for="x in list" :key="x.qid" class="wrong-card card">
        <div class="wrong-top">
          <span class="tag" :class="'tag-' + x.q!.subject">{{ SUBJECT_INFO[x.q!.subject].name }}</span>
          <span class="tag tag-plain">{{ x.q!.topic }}</span>
          <span v-if="x.wrong.lucky" class="tag tag-warn">蒙对的</span>
          <span class="wrong-due" :class="{ late: now >= x.wrong.due }">{{ dueLabel(x.wrong.due) }}</span>
        </div>
        <h3>{{ x.q!.point }}</h3>
        <p class="stem-clip">{{ x.q!.stem }}</p>
        <div class="wrong-meta">
          <span>做过 {{ x.stat.n }} 次 · 对 {{ x.stat.ok }} 次 · 第 {{ x.wrong.stage + 1 }} 轮复习</span>
        </div>
        <div class="wrong-actions">
          <div class="cause-row">
            <span class="cause-label">错因</span>
            <button
              v-for="c in causes"
              :key="c"
              class="cause-chip"
              :class="{ active: x.wrong.cause === c }"
              @click="setCause(x.qid, c)"
            >{{ c }}</button>
          </div>
          <div class="btn-row">
            <button class="btn btn-soft btn-sm" @click="navigate('/wrong/' + x.qid)">看解析</button>
            <button class="btn btn-primary btn-sm" @click="navigate('/practice/single/' + x.qid)">再做一遍</button>
            <button class="btn btn-ghost btn-sm" @click="remove(x.qid)">移出</button>
          </div>
        </div>
      </article>
    </div>

    <div v-else class="empty card">
      <div class="empty-icon"><AppIcon name="wrong" :size="30" /></div>
      <h3>{{ allItems.length ? '这个科目还没有错题' : '错题本还是空的' }}</h3>
      <p>做错的题、标了“蒙的”的题都会自动收进来，并按间隔提醒你回访。</p>
      <button class="btn btn-primary" @click="navigate('/practice')">去练习</button>
    </div>

    <div v-if="list.length" class="sticky-actions">
      <button class="btn btn-soft" @click="startAll">复习一轮错题</button>
      <button class="btn btn-primary" :disabled="dueCount === 0" @click="startDue">
        {{ dueCount ? `复习今天到期的 ${dueCount} 道` : '今天没有到期' }}
      </button>
    </div>
  </section>
</template>
