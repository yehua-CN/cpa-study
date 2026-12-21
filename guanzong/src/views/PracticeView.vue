<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { navigate, route } from '../lib/router'
import { buildQueue, type SessionMode } from '../lib/picker'
import type { AnswerRecord, Question, Subject } from '../lib/types'
import { dueItems, state, wrongItems } from '../lib/store'
import { questions, SUBJECT_INFO } from '../lib/content'
import { formatClock } from '../lib/utils'
import { showToast } from '../lib/toast'
import QuestionView from '../components/QuestionView.vue'
import AppIcon from '../components/AppIcon.vue'

const active = ref(false)
const finished = ref(false)
const queue = ref<Question[]>([])
const index = ref(0)
const records = ref<AnswerRecord[]>([])
const sessionMode = ref<SessionMode>('today')
const sessionSubject = ref<Subject | undefined>(undefined)
const sessionLabel = ref('')

const nowTs = ref(Date.now())
const dueCount = computed(() => dueItems(nowTs.value).length)
const wrongCount = computed(() => wrongItems().length)
const practiced = computed(() => questions.filter((q) => state.q[q.id]).length)

const subjectCards = computed(() =>
  (['math', 'logic'] as Subject[]).map((subject) => {
    const pool = questions.filter((q) => q.subject === subject)
    const done = pool.filter((q) => state.q[q.id]).length
    const topicNames = [...new Set(pool.map((q) => q.topic))]
    const topics = topicNames.map((topic) => ({
      topic,
      count: pool.filter((q) => q.topic === topic).length,
    }))
    return {
      subject,
      name: SUBJECT_INFO[subject].name,
      tagline: SUBJECT_INFO[subject].tagline,
      done,
      total: pool.length,
      topics,
    }
  }),
)

function start(mode: SessionMode, subject?: Subject, count?: number, label?: string) {
  const qs = buildQueue({ mode, subject, count })
  if (!qs.length) {
    if (mode === 'due') showToast('今天没有到期的错题，先做几道新题吧')
    else if (mode === 'wrong') showToast('错题本还是空的，先去练习吧')
    else showToast('暂时没有可练的题')
    return
  }
  sessionMode.value = mode
  sessionSubject.value = subject
  queue.value = qs
  index.value = 0
  records.value = []
  finished.value = false
  active.value = true
  sessionLabel.value =
    label ??
    (mode === 'today'
      ? '今晚 5 题'
      : mode === 'due'
        ? '到期错题'
        : mode === 'wrong'
          ? '错题重练'
          : subject
            ? `${SUBJECT_INFO[subject].name}专项`
            : '练习')
  window.scrollTo({ top: 0 })
  nowTs.value = Date.now()
}

onMounted(() => {
  nowTs.value = Date.now()
  const mode = route.value.query.get('mode')
  if (mode === 'today' || mode === 'due' || mode === 'wrong' || mode === 'subject') {
    const subjectParam = route.value.query.get('subject')
    const subject: Subject | undefined = subjectParam === 'logic' ? 'logic' : subjectParam === 'math' ? 'math' : undefined
    if (mode === 'subject' && !subject) return
    if (mode === 'subject') start('subject', subject, 10)
    else start(mode)
  }
})

// 同一路由再次点击底部“练习”时（路径没变），重置回练习首页
watch(
  () => route.value,
  (next) => {
    if (active.value && !next.query.get('mode')) {
      active.value = false
      finished.value = false
      queue.value = []
      records.value = []
    }
  },
)

function onAnswered(payload: AnswerRecord) {
  records.value.push(payload)
}
function onNext() {
  if (index.value + 1 < queue.value.length) {
    index.value += 1
    window.scrollTo({ top: 0 })
  } else {
    finished.value = true
    window.scrollTo({ top: 0 })
  }
}
function exitSession() {
  if (records.value.length && !finished.value && !window.confirm('退出这组练习？已经作答的记录会保留。')) return
  active.value = false
  finished.value = false
  queue.value = []
  records.value = []
  navigate('/practice')
}
function restart() {
  start(sessionMode.value, sessionSubject.value, undefined, sessionLabel.value)
}

const okCount = computed(() => records.value.filter((r) => r.ok).length)
const accuracy = computed(() => (records.value.length ? Math.round((okCount.value / records.value.length) * 100) : 0))
const totalMs = computed(() => records.value.reduce((acc, r) => acc + r.ms, 0))
const resultMessage = computed(() => {
  if (accuracy.value >= 80) return '稳，保持这个节奏。'
  if (accuracy.value >= 60) return '不错，把错题吃透就更稳了。'
  return '别急，错题本会按间隔帮你回访。'
})
const reviewRows = computed(() =>
  queue.value.map((q, i) => ({
    q,
    rec: records.value[i],
  })),
)
</script>

<template>
  <!-- 练习首页 -->
  <section v-if="!active" class="view practice-setup">
    <div class="page-head">
      <div>
        <p class="eyebrow">练习</p>
        <h1>每天一点，稳稳往前</h1>
      </div>
      <div class="head-count">
        <strong>{{ practiced }}<small>/{{ questions.length }}</small></strong>
        <span>已练题目</span>
      </div>
    </div>

    <article class="card session-hero">
      <div class="session-hero-top">
        <div class="session-icon"><AppIcon name="target" :size="26" /></div>
        <div>
          <span class="tag tag-brand">今晚的 5 题</span>
          <h2>来一组混合小练</h2>
        </div>
      </div>
      <p>优先安排到期错题，其余数学、逻辑新题交替出现；每道题提交后立刻看解析。约 8–12 分钟。</p>
      <button class="btn btn-primary btn-block" @click="start('today', undefined, undefined, '今晚 5 题')">
        <AppIcon name="play" :size="18" /> 开始一组 5 题
      </button>
    </article>

    <div class="mode-grid">
      <button class="card mode-card" :disabled="dueCount === 0" @click="start('due', undefined, undefined, '到期错题')">
        <div class="mode-icon warm"><AppIcon name="refresh" :size="22" /></div>
        <strong>到期错题</strong>
        <span>{{ dueCount ? `${dueCount} 道该回访了` : '今天没有到期的' }}</span>
        <em>{{ dueCount ? '开始复习' : '晚点再来' }} <AppIcon name="right" :size="14" /></em>
      </button>
      <button class="card mode-card" :disabled="wrongCount === 0" @click="start('wrong', undefined, undefined, '错题重练')">
        <div class="mode-icon"><AppIcon name="wrong" :size="22" /></div>
        <strong>错题重练</strong>
        <span>{{ wrongCount ? `错题本里有 ${wrongCount} 道` : '错题本还是空的' }}</span>
        <em>{{ wrongCount ? '整本过一遍' : '先去做题' }} <AppIcon name="right" :size="14" /></em>
      </button>
    </div>

    <div class="section-head">
      <h2>专项练习</h2>
      <span class="section-note">每次 10 题</span>
    </div>

    <article class="card subject-card" v-for="s in subjectCards" :key="s.subject">
      <div class="subject-card-head">
        <div class="subject-badge" :class="'badge-' + s.subject">{{ s.name }}</div>
        <div class="subject-title">
          <h3>{{ SUBJECT_INFO[s.subject].full }}</h3>
          <p>{{ s.tagline }}</p>
        </div>
      </div>
      <div class="topic-tags">
        <span class="tag tag-plain" v-for="t in s.topics" :key="t.topic">{{ t.topic }} {{ t.count }}</span>
      </div>
      <div class="subject-card-foot">
        <div class="subject-progress-mini">
          <div class="progress-track sm"><div class="progress-fill" :class="s.subject" :style="{ width: (s.done / s.total) * 100 + '%' }"></div></div>
          <span>已练 {{ s.done }}/{{ s.total }}</span>
        </div>
        <button class="btn btn-primary btn-sm" @click="start('subject', s.subject, 10)">
          专项练 10 题
        </button>
      </div>
    </article>

    <article class="card about-card">
      <h3 class="section-label">做题说明</h3>
      <ul class="plain-list">
        <li><AppIcon name="check" :size="16" /><span>每题五个选项，提交后立即判分并给出完整解析</span></li>
        <li><AppIcon name="check" :size="16" /><span>条件充分性判断的 A–E 选项固定，界面会一直显示</span></li>
        <li><AppIcon name="alert" :size="16" /><span>当前 {{ questions.length }} 道均为自编示例题，不是历年真题；适合起步熟悉题型，不宜替代真题</span></li>
      </ul>
    </article>
  </section>

  <!-- 答题中 -->
  <template v-else-if="!finished">
    <QuestionView
      v-if="queue[index]"
      :key="queue[index].id"
      :q="queue[index]"
      :index="index"
      :total="queue.length"
      :mode-label="sessionLabel"
      :next-label="index + 1 === queue.length ? '查看结果' : '下一题'"
      @answered="onAnswered"
      @next="onNext"
      @exit="exitSession"
    />
  </template>

  <!-- 一组结束 -->
  <section v-else class="view result-view">
    <div class="result-hero card">
      <p class="eyebrow">{{ sessionLabel }} · 完成</p>
      <div class="result-score">
        <strong>{{ okCount }}<small>/{{ records.length }}</small></strong>
        <span>答对题数</span>
      </div>
      <div class="result-ring" :style="{ background: 'conic-gradient(var(--brand) ' + accuracy + '%, var(--surface-2) 0)' }">
        <div class="result-ring-inner">
          <strong>{{ accuracy }}<small>%</small></strong>
          <span>正确率</span>
        </div>
      </div>
      <h2>{{ resultMessage }}</h2>
      <div class="result-meta">
        <span><AppIcon name="clock" :size="15" /> 本组用时 {{ formatClock(totalMs) }}</span>
        <span><AppIcon name="refresh" :size="15" /> 错题已自动排期</span>
      </div>
    </div>

    <div class="section-head">
      <h2>这一组的回顾</h2>
      <span class="section-note">答错和蒙对的题都会安排回访</span>
    </div>
    <article class="card result-row" v-for="(row, i) in reviewRows" :key="row.q.id">
      <div class="result-row-head">
        <span class="result-dot" :class="!row.rec?.ok ? 'bad' : row.rec?.confidence === 'guess' ? 'guess' : 'ok'">
          <AppIcon :name="!row.rec?.ok ? 'x' : row.rec?.confidence === 'guess' ? 'alert' : 'check'" :size="14" />
        </span>
        <div class="result-row-title">
          <strong>{{ i + 1 }}. {{ row.q.point }}</strong>
          <span>{{ SUBJECT_INFO[row.q.subject].name }} · {{ row.q.topic }}<em v-if="row.rec?.ok && row.rec?.confidence === 'guess'" class="result-lucky"> · 蒙对的</em></span>
        </div>
        <span class="result-ans">
          你的答案 <b :class="{ bad: !row.rec?.ok }">{{ row.rec?.choice ?? '—' }}</b> · 正确 <b class="ok">{{ row.q.answer }}</b>
        </span>
      </div>
      <details v-if="!row.rec?.ok || row.rec?.confidence === 'guess'">
        <summary>{{ row.rec?.ok ? '蒙对了，看解析补稳' : '看这道题的解析' }}</summary>
        <p class="explain-text">{{ row.q.explain }}</p>
      </details>
    </article>

    <div class="result-actions">
      <button class="btn btn-soft" @click="navigate('/practice')">回到练习首页</button>
      <button class="btn btn-primary" @click="restart">再来一组</button>
    </div>
  </section>
</template>
