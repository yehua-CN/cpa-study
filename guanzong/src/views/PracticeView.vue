<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { navigate, route } from '../lib/router'
import { buildQueue, type SessionMode } from '../lib/picker'
import type { AnswerRecord, Question, Subject } from '../lib/types'
import { dueItems, state, wrongItems } from '../lib/store'
import { methodById, methodForQuestion, methodsForQuestions, questions, SUBJECT_INFO } from '../lib/content'
import { formatClock } from '../lib/utils'
import { showToast } from '../lib/toast'
import QuestionView from '../components/QuestionView.vue'
import AppIcon from '../components/AppIcon.vue'

const phase = ref<'setup' | 'guide' | 'quiz' | 'result'>('setup')
const queue = ref<Question[]>([])
const index = ref(0)
const records = ref<AnswerRecord[]>([])
const sessionMode = ref<SessionMode>('today')
const sessionSubject = ref<Subject | undefined>(undefined)
const sessionMethodId = ref<string | undefined>(undefined)
const sessionCount = ref<number | undefined>(undefined)
const sessionLabel = ref('')
const guides = computed(() => methodsForQuestions(queue.value))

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

function start(mode: SessionMode, subject?: Subject, count?: number, label?: string, methodId?: string) {
  const qs = buildQueue({ mode, subject, count, methodId })
  if (!qs.length) {
    if (mode === 'due') showToast('今天没有到期的错题，先做几道新题吧')
    else if (mode === 'wrong') showToast('错题本还是空的，先去练习吧')
    else if (mode === 'method') showToast('这个题型暂时没有示例题')
    else showToast('暂时没有可练的题')
    return
  }
  sessionMode.value = mode
  sessionSubject.value = subject
  sessionMethodId.value = methodId
  sessionCount.value = count
  queue.value = qs
  index.value = 0
  records.value = []
  phase.value = 'guide'
  sessionLabel.value =
    label ??
    (mode === 'today'
      ? '今晚 5 题'
      : mode === 'due'
        ? '到期错题'
        : mode === 'wrong'
          ? '错题重练'
          : mode === 'method'
            ? methodById.get(methodId ?? '')?.title ?? '专项练习'
          : subject
            ? `${SUBJECT_INFO[subject].name}专项`
            : '练习')
  window.scrollTo({ top: 0 })
  nowTs.value = Date.now()
}

function resetSession() {
  phase.value = 'setup'
  queue.value = []
  records.value = []
  index.value = 0
  sessionMethodId.value = undefined
  sessionCount.value = undefined
}

onMounted(() => {
  nowTs.value = Date.now()
  const mode = route.value.query.get('mode')
  if (mode === 'method') {
    const method = methodById.get(route.value.query.get('method') ?? '')
    if (!method) {
      showToast('没有找到这个题型的方法卡，去方法课看看')
      return
    }
    start('method', method.subject, 10, method.title, method.id)
  } else if (mode === 'today' || mode === 'due' || mode === 'wrong' || mode === 'subject') {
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
    if (phase.value !== 'setup' && !next.query.get('mode')) resetSession()
  },
)

function beginQuiz() {
  phase.value = 'quiz'
  index.value = 0
  records.value = []
  window.scrollTo({ top: 0 })
}
function onAnswered(payload: AnswerRecord) {
  records.value.push(payload)
}
function onNext() {
  if (index.value + 1 < queue.value.length) {
    index.value += 1
    window.scrollTo({ top: 0 })
  } else {
    phase.value = 'result'
    window.scrollTo({ top: 0 })
  }
}
function exitSession() {
  if (phase.value === 'quiz' && records.value.length && !window.confirm('退出这组练习？已经作答的记录会保留。')) return
  const target =
    sessionMode.value === 'method' && sessionMethodId.value ? '/methods/' + sessionMethodId.value : '/practice'
  resetSession()
  navigate(target)
}
function restart() {
  start(sessionMode.value, sessionSubject.value, sessionCount.value, sessionLabel.value, sessionMethodId.value)
}
function openMethodFor(q: Question) {
  const m = methodForQuestion(q)
  if (m) navigate('/methods/' + m.id)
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
  <section v-if="phase === 'setup'" class="view practice-setup">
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
      <p>先看这组题涉及的题型方法，再开始做题；优先安排到期错题，其余数学、逻辑新题交替出现。约 8–12 分钟。</p>
      <button class="btn btn-primary btn-block" @click="start('today', undefined, undefined, '今晚 5 题')">
        <AppIcon name="play" :size="18" /> 开始一组 5 题 · 先看方法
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
        <li><AppIcon name="check" :size="16" /><span>每组题开始前先给方法速览；每道题提交后立即判分并给出完整解析</span></li>
        <li><AppIcon name="check" :size="16" /><span>条件充分性判断的 A–E 选项固定，界面会一直显示</span></li>
        <li><AppIcon name="check" :size="16" /><span>每题解析会标出本题型和第一步方法，随时可以「回看方法」</span></li>
        <li><AppIcon name="alert" :size="16" /><span>当前 {{ questions.length }} 道均为自编示例题，不是历年真题；适合起步熟悉题型，不宜替代真题</span></li>
      </ul>
    </article>
  </section>

  <!-- 做题前：本组题型方法速览 -->
  <section v-else-if="phase === 'guide'" class="view prep-view">
    <div class="quiz-top">
      <button class="icon-btn" aria-label="退出方法速览" @click="exitSession"><AppIcon name="back" :size="20" /></button>
      <div class="quiz-top-mid">
        <span class="quiz-mode">{{ sessionLabel }}</span>
        <strong>做题前 · 方法速览</strong>
      </div>
      <div class="quiz-timer"><AppIcon name="book" :size="15" /><span>{{ guides.length }} 个题型</span></div>
    </div>

    <article class="card prep-hero">
      <div class="prep-hero-icon"><AppIcon name="bulb" :size="22" /></div>
      <div>
        <p class="eyebrow">先方法，后做题</p>
        <h1>这 {{ queue.length }} 题，用到 {{ guides.length }} 个题型</h1>
        <p>先认“看到什么”，再记“固定怎么做”。展开方法看完，再开始做题；这里不会提前露出本组题目和答案。</p>
      </div>
    </article>

    <div class="prep-list">
      <article class="card prep-card" v-for="(m, gi) in guides" :key="m.id">
        <div class="prep-card-head">
          <span class="prep-index">{{ String(gi + 1).padStart(2, '0') }}</span>
          <div class="prep-card-title">
            <div class="q-tags">
              <span class="tag" :class="'tag-' + m.subject">{{ SUBJECT_INFO[m.subject].name }}</span>
              <span class="tag tag-plain">{{ m.group }}</span>
            </div>
            <h2>{{ m.title }}</h2>
          </div>
        </div>
        <p class="prep-oneline">{{ m.oneLine }}</p>
        <details class="prep-details" :open="gi === 0">
          <summary>
            <span>展开方法：识别 → 步骤 → 规则 → 易错</span>
            <AppIcon name="down" :size="16" />
          </summary>
          <div class="prep-detail-body">
            <div class="prep-part">
              <h4>识别信号</h4>
              <ul class="prep-signal">
                <li v-for="s in m.signal" :key="s">{{ s }}</li>
              </ul>
            </div>
            <div class="prep-part">
              <h4>固定步骤</h4>
              <ol class="prep-steps">
                <li v-for="(s, si) in m.steps" :key="s.name">
                  <span>{{ si + 1 }}</span>
                  <div>
                    <strong>{{ s.name }}</strong>
                    <p>{{ s.text }}</p>
                  </div>
                </li>
              </ol>
            </div>
            <div class="prep-part">
              <h4>规则 / 公式</h4>
              <ul class="prep-rules">
                <li v-for="r in m.rules" :key="r">{{ r }}</li>
              </ul>
            </div>
            <div class="prep-part">
              <h4>易错点</h4>
              <ul class="prep-traps">
                <li v-for="t in m.traps" :key="t">{{ t }}</li>
              </ul>
            </div>
            <p class="prep-hint"><AppIcon name="bulb" :size="15" /> 这张方法卡里还有一道带完整步骤的例题。</p>
          </div>
        </details>
        <div class="prep-card-foot">
          <span class="prep-hint">适用：{{ m.covers.join(' / ') }}</span>
          <button class="link-arrow" @click="navigate('/methods/' + m.id)">看完整方法卡 <AppIcon name="right" :size="15" /></button>
        </div>
      </article>
    </div>

    <div class="prep-actions">
      <button class="btn btn-primary btn-block" @click="beginQuiz">
        <AppIcon name="play" :size="18" /> 开始做题 · {{ queue.length }} 题
      </button>
      <p class="prep-actions-note">做题时忘了方法，可以随时在解析里「回看方法」。</p>
    </div>
  </section>

  <!-- 答题中 -->
  <template v-else-if="phase === 'quiz'">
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
        <button v-if="methodForQuestion(row.q)" class="link-arrow result-method-link" @click="openMethodFor(row.q)">
          回看方法：{{ methodForQuestion(row.q)?.title }} <AppIcon name="right" :size="15" />
        </button>
      </details>
    </article>

    <div class="result-actions">
      <button class="btn btn-soft" @click="navigate('/practice')">回到练习首页</button>
      <button class="btn btn-primary" @click="restart">再来一组</button>
    </div>
  </section>
</template>
