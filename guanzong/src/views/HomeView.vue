<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { navigate } from '../lib/router'
import { dueItems, essayVersions, latestVersion, state, todayStats } from '../lib/store'
import { methodForPoint, methods, methodsBySubject, questions, SUBJECT_INFO, writingTasks } from '../lib/content'
import { weakPoints } from '../lib/picker'
import { dateKey, greeting, WEEKDAYS, weekdayPlan } from '../lib/utils'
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

const EXAM_TS = new Date(2027, 11, 18).getTime()
const today = computed(() => todayStats())
const dueCount = computed(() => dueItems(now.value).length)
const dailyTarget = 5
const plan = computed(() => weekdayPlan(new Date(now.value).getDay()))
const dateText = computed(() => {
  const d = new Date(now.value)
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日 · ${WEEKDAYS[d.getDay()]}`
})
const daysLeft = computed(() => Math.max(0, Math.ceil((EXAM_TS - now.value) / 86400000)))
const todayPct = computed(() => Math.min(100, Math.round((Math.min(today.value.n, dailyTarget) / dailyTarget) * 100)))

const streak = computed(() => {
  let count = 0
  const d = new Date(now.value)
  if (!(state.days[dateKey(d.getTime())]?.n > 0)) d.setDate(d.getDate() - 1)
  for (let i = 0; i < 366; i++) {
    const key = dateKey(d.getTime())
    if (!(state.days[key]?.n > 0)) break
    count++
    d.setDate(d.getDate() - 1)
  }
  return count
})

const weak = computed(() => weakPoints(3))
const mathMethodCount = methodsBySubject('math').length
const logicMethodCount = methodsBySubject('logic').length

const progress = computed(() =>
  (['math', 'logic'] as Subject[]).map((subject) => {
    const pool = questions.filter((q) => q.subject === subject)
    let done = 0
    let n = 0
    let ok = 0
    for (const q of pool) {
      const s = state.q[q.id]
      if (!s) continue
      done++
      n += s.n
      ok += s.ok
    }
    return {
      subject,
      name: SUBJECT_INFO[subject].name,
      done,
      total: pool.length,
      accuracy: n ? Math.round((ok / n) * 100) : 0,
    }
  }),
)

const writingRows = computed(() =>
  writingTasks.map((task) => {
    const list = essayVersions(task.id)
    return { task, latest: latestVersion(task.id), count: list.length }
  }),
)

function goDue() {
  if (dueCount.value > 0) navigate('/practice?mode=due')
  else navigate('/wrong')
}
</script>

<template>
  <section class="view home-view">
    <div class="hero">
      <div class="hero-glow" aria-hidden="true"></div>
      <div class="hero-top">
        <span class="hero-pill">2028 考研 · 199 管综</span>
        <span class="hero-date">{{ dateText }}</span>
      </div>
      <p class="hero-greet">{{ greeting() }}，今天也学一点。</p>
      <h1>把碎片时间，<br />变成<span>会上岸</span>的底气。</h1>
      <div class="hero-stats">
        <div>
          <strong>{{ today.n }}<small>/{{ dailyTarget }}</small></strong>
          <span>今日练习</span>
        </div>
        <div>
          <strong>{{ streak }}</strong>
          <span>连续天数</span>
        </div>
        <div>
          <strong>{{ dueCount }}</strong>
          <span>今日待复习</span>
        </div>
      </div>
      <div class="hero-actions">
        <button class="btn btn-cream" @click="navigate('/practice?mode=today')">
          <AppIcon name="play" :size="17" />
          {{ today.n ? '再练一组' : '开始今晚的 5 题' }}
        </button>
        <button class="btn btn-hero-ghost" @click="goDue">
          <AppIcon name="refresh" :size="17" />
          {{ dueCount ? `错题复习 ${dueCount}` : '错题本' }}
        </button>
      </div>
      <div class="hero-foot">
        <span v-if="daysLeft">距 2028 初试（预计）还有 <strong>{{ daysLeft }}</strong> 天</span>
        <span v-else>2028 初试已结束，辛苦了。</span>
        <span class="hero-foot-note">日均 15–30 分钟</span>
      </div>
    </div>

    <article class="card plan-card">
      <div class="plan-icon"><AppIcon name="calendar" :size="22" /></div>
      <div class="plan-main">
        <div class="plan-head">
          <span class="eyebrow">今日安排</span>
          <span class="tag tag-brand">{{ plan.tag }}</span>
        </div>
        <h3>{{ plan.title }}</h3>
        <p>{{ plan.detail }}</p>
        <p v-if="plan.rest" class="plan-rest">{{ plan.rest }}</p>
      </div>
      <div class="plan-progress" v-if="today.n">
        <div class="progress-track"><div class="progress-fill" :style="{ width: todayPct + '%' }"></div></div>
        <span>今日 {{ Math.round(today.ms / 60000) }} 分钟 · 对 {{ today.ok }}/{{ today.n }}</span>
      </div>
    </article>

    <article class="card home-methods-card">
      <div class="home-methods-top">
        <div class="home-methods-icon"><AppIcon name="book" :size="23" /></div>
        <div class="home-methods-title">
          <p class="eyebrow">方法课 · 数学 + 逻辑</p>
          <h3>先学方法，再动笔</h3>
        </div>
        <button class="link-arrow" @click="navigate('/methods')">全部 {{ methods.length }} 张 <AppIcon name="right" :size="16" /></button>
      </div>
      <p class="home-methods-text">每张卡固定五块：识别信号 → 解题步骤 → 规则 / 公式 → 易错点 → 完整例题。做题前先看方法，做完还能回看。</p>
      <div class="home-methods-links">
        <button class="home-method-pill" @click="navigate('/methods?subject=math')">
          <AppIcon name="chart" :size="17" />
          <span><strong>数学方法</strong><small>{{ mathMethodCount }} 张 · 问题求解 + 条件充分性判断</small></span>
          <AppIcon name="right" :size="15" />
        </button>
        <button class="home-method-pill" @click="navigate('/methods?subject=logic')">
          <AppIcon name="bulb" :size="17" />
          <span><strong>逻辑方法</strong><small>{{ logicMethodCount }} 张 · 形式逻辑 + 论证 + 综合推理</small></span>
          <AppIcon name="right" :size="15" />
        </button>
      </div>
    </article>

    <div class="section-head">
      <h2>薄弱知识点</h2>
      <span class="section-note">按错题次数排序</span>
    </div>
    <article class="card weak-card" v-if="weak.length">
      <div class="weak-row" v-for="w in weak" :key="w.point">
        <div class="weak-info">
          <strong>{{ w.point }}</strong>
          <span>错过 {{ w.misses }} 次 · 累计 {{ w.total }} 次作答</span>
          <button
            v-if="methodForPoint(w.point)"
            class="weak-method-link"
            @click="navigate('/methods/' + methodForPoint(w.point)?.id)"
          >
            <AppIcon name="book" :size="13" /> 回看方法：{{ methodForPoint(w.point)?.title }}
          </button>
        </div>
        <div class="weak-acc">
          <strong>{{ w.accuracy }}<small>%</small></strong>
          <span>正确率</span>
        </div>
        <div class="progress-track sm"><div class="progress-fill warm" :style="{ width: w.accuracy + '%' }"></div></div>
      </div>
    </article>
    <article class="card soft-empty" v-else>
      <AppIcon name="target" :size="22" />
      <p>做几道题之后，这里会按错误次数列出最该补的 3 个知识点。</p>
    </article>

    <div class="section-head">
      <h2>写作 · 动笔才算</h2>
      <span class="section-note">论证有效性分析 30′ · 论说文 35′</span>
    </div>
    <article class="card writing-card" v-for="w in writingRows" :key="w.task.id" @click="navigate('/write/' + w.task.id)">
      <div class="writing-top">
        <span class="tag" :class="w.task.kind === '论证有效性分析' ? 'tag-math' : 'tag-logic'">{{ w.task.kind }}</span>
        <span class="tag tag-plain">{{ w.task.minutes }} 分钟 · {{ w.task.minWords }} 字</span>
      </div>
      <h3>{{ w.task.title }}</h3>
      <div class="writing-foot">
        <span v-if="w.latest" class="writing-meta">已存 {{ w.count }} 版 · 最近 {{ w.latest.words }} 字</span>
        <span v-else class="writing-meta">还没有动笔</span>
        <span class="link-arrow">{{ w.latest ? '继续写' : '去写一篇' }} <AppIcon name="right" :size="16" /></span>
      </div>
    </article>

    <div class="section-head">
      <h2>练习进度</h2>
      <span class="section-note">题库共 {{ questions.length }} 题</span>
    </div>
    <article class="card progress-card">
      <div class="subject-progress" v-for="p in progress" :key="p.subject">
        <div class="subject-line">
          <div class="subject-name">
            <span class="dot" :class="'dot-' + p.subject"></span>
            <strong>{{ p.name }}</strong>
            <span class="subject-done">{{ p.done }}/{{ p.total }} 题</span>
          </div>
          <button class="link-btn" @click="navigate('/practice?mode=subject&subject=' + p.subject)">
            专项练 10 题 <AppIcon name="right" :size="15" />
          </button>
        </div>
        <div class="progress-track"><div class="progress-fill" :class="p.subject" :style="{ width: (p.done / p.total) * 100 + '%' }"></div></div>
        <div class="subject-meta">
          <span>已练 {{ Math.round((p.done / p.total) * 100) }}%</span>
          <span>{{ p.accuracy ? `正确率 ${p.accuracy}%` : '还没有作答记录' }}</span>
        </div>
      </div>
    </article>

    <p class="home-note">
      <AppIcon name="lock" :size="14" /> 学习记录只存在本机浏览器，不自动跨设备同步。
    </p>
  </section>
</template>
