<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import AppIcon from './AppIcon.vue'
import { answerText, methodForQuestion, optionsFor, SUBJECT_INFO } from '../lib/content'
import { navigate } from '../lib/router'
import { recordAnswer } from '../lib/store'
import { formatClock } from '../lib/utils'
import type { AnswerRecord, Confidence, Question } from '../lib/types'

const props = withDefaults(
  defineProps<{
    q: Question
    index?: number
    total?: number
    modeLabel?: string
    nextLabel?: string
  }>(),
  { index: 0, total: 1, modeLabel: '', nextLabel: '下一题' },
)

const emit = defineEmits<{
  (e: 'answered', payload: AnswerRecord): void
  (e: 'next'): void
  (e: 'exit'): void
}>()

const options = computed(() => optionsFor(props.q))
const method = computed(() => methodForQuestion(props.q))
const selected = ref<string | null>(null)
const guessed = ref(false)
const revealed = ref(false)
const result = ref(false)
const showMethod = ref(false)
const elapsed = ref(0)
const startedAt = Date.now()
let timer: number | undefined

function stopTimer() {
  if (timer) {
    window.clearInterval(timer)
    timer = undefined
  }
}
function tick() {
  elapsed.value = Math.max(0, Math.floor((Date.now() - startedAt) / 1000))
}
onMounted(() => {
  timer = window.setInterval(tick, 500)
})
onBeforeUnmount(stopTimer)

const progressPct = computed(() => ((props.index + (revealed.value ? 1 : 0)) / props.total) * 100)

function letterAt(i: number) {
  return String.fromCharCode(65 + i)
}
function choose(letter: string) {
  if (revealed.value) return
  selected.value = letter
}
function submit() {
  if (revealed.value || !selected.value) return
  const ms = Math.max(0, Date.now() - startedAt)
  elapsed.value = Math.floor(ms / 1000)
  stopTimer()
  result.value = selected.value === props.q.answer
  revealed.value = true
  const confidence: Confidence | null = guessed.value ? 'guess' : null
  recordAnswer(props.q.id, result.value, ms, confidence)
  emit('answered', { qid: props.q.id, choice: selected.value, ok: result.value, ms, confidence })
}
function openMethod() {
  if (method.value) navigate('/methods/' + method.value.id)
}
</script>

<template>
  <section class="quiz-view">
    <div class="quiz-top">
      <button class="icon-btn" aria-label="退出这组练习" @click="emit('exit')"><AppIcon name="back" :size="20" /></button>
      <div class="quiz-top-mid">
        <span class="quiz-mode">{{ modeLabel || SUBJECT_INFO[q.subject].name }}</span>
        <strong>第 {{ index + 1 }} / {{ total }} 题</strong>
      </div>
      <div class="quiz-timer" aria-label="本题用时"><AppIcon name="clock" :size="15" /><span>{{ formatClock(elapsed * 1000) }}</span></div>
    </div>
    <div class="progress-track quiz-track"><div class="progress-fill" :style="{ width: progressPct + '%' }"></div></div>

    <article class="card question-card">
      <div class="q-tags">
        <span class="tag" :class="'tag-' + q.subject">{{ SUBJECT_INFO[q.subject].name }}</span>
        <span class="tag tag-plain">{{ q.topic }}</span>
        <span class="tag tag-plain">{{ q.point }}</span>
      </div>
      <p class="stem">{{ q.stem }}</p>
      <p v-if="q.conditions?.[0]" class="conditions">
        <span>（1）{{ q.conditions[0] }}</span>
        <span>（2）{{ q.conditions[1] }}</span>
      </p>
      <p v-if="q.type === 'cond'" class="cond-hint">先分别判断条件（1）和（2），再看是否需要联合。选项固定如下：</p>

      <ol class="options">
        <li v-for="(opt, i) in options" :key="i">
          <button
            class="option"
            :class="{
              selected: selected === letterAt(i),
              correct: revealed && q.answer === letterAt(i),
              wrong: revealed && selected === letterAt(i) && q.answer !== letterAt(i),
            }"
            :disabled="revealed"
            @click="choose(letterAt(i))"
          >
            <span class="opt-letter">{{ letterAt(i) }}</span>
            <span class="opt-text">{{ opt }}</span>
            <span class="opt-mark" v-if="revealed && q.answer === letterAt(i)"><AppIcon name="check" :size="16" /></span>
            <span class="opt-mark" v-else-if="revealed && selected === letterAt(i)"><AppIcon name="x" :size="16" /></span>
          </button>
        </li>
      </ol>

      <div class="confidence-row" v-if="!revealed">
        <span class="conf-label">这题是</span>
        <button class="chip" :class="{ active: !guessed }" @click="guessed = false">有把握</button>
        <button class="chip" :class="{ active: guessed }" @click="guessed = true">蒙的 / 不确定</button>
        <span class="conf-hint">蒙对也会进错题本</span>
      </div>
    </article>

    <template v-if="revealed">
      <div class="feedback" :class="result ? 'ok' : 'bad'">
        <div class="feedback-icon"><AppIcon :name="result ? 'check' : 'x'" :size="20" /></div>
        <div>
          <strong>{{ result ? (guessed ? '蒙对了，已记入错题本' : '答对了') : '答错了' }}</strong>
          <span>用时 {{ formatClock(elapsed * 1000) }} · 正确答案 {{ q.answer }}</span>
        </div>
      </div>

      <article class="card solution-card">
        <div class="answer-line">
          <span class="answer-badge">正确答案</span>
          <strong>{{ answerText(q) }}</strong>
        </div>
        <div v-if="method" class="solution-method" :class="{ urgent: !result || guessed }">
          <div class="solution-method-head">
            <div>
              <p class="eyebrow">本题型</p>
              <strong>{{ method.title }}</strong>
            </div>
            <button class="chip" :class="{ active: showMethod }" @click="showMethod = !showMethod">
              <AppIcon name="book" :size="15" /> {{ showMethod ? '收起方法' : '回看方法' }}
            </button>
          </div>
          <p class="solution-first">
            <span>方法第一步</span>
            <b>{{ method.steps[0]?.name }}：</b>{{ method.steps[0]?.text }}
          </p>
          <div v-if="showMethod" class="solution-method-body">
            <div class="inline-part">
              <h4>识别信号</h4>
              <ul>
                <li v-for="s in method.signal" :key="s">{{ s }}</li>
              </ul>
            </div>
            <div class="inline-part">
              <h4>固定步骤</h4>
              <ol>
                <li v-for="(s, si) in method.steps" :key="s.name">
                  <span>{{ si + 1 }}</span>
                  <p><b>{{ s.name }}：</b>{{ s.text }}</p>
                </li>
              </ol>
            </div>
            <div class="inline-part">
              <h4>规则 / 公式</h4>
              <ul>
                <li v-for="r in method.rules" :key="r">{{ r }}</li>
              </ul>
            </div>
            <div class="inline-part">
              <h4>易错点</h4>
              <ul>
                <li v-for="t in method.traps" :key="t">{{ t }}</li>
              </ul>
            </div>
            <button class="link-arrow" @click="openMethod">
              看完整方法卡（含例题） <AppIcon name="right" :size="15" />
            </button>
          </div>
        </div>
        <h3 class="section-label">解析</h3>
        <p class="explain-text">{{ q.explain }}</p>
        <div v-if="q.tip" class="tip-box">
          <AppIcon name="bulb" :size="18" />
          <p>{{ q.tip }}</p>
        </div>
      </article>
    </template>

    <div class="quiz-actions">
      <button v-if="!revealed" class="btn btn-primary btn-block" :disabled="!selected" @click="submit">
        {{ selected ? '提交答案' : '先选一个选项' }}
      </button>
      <button v-else class="btn btn-primary btn-block" @click="emit('next')">
        {{ nextLabel }} <AppIcon name="right" :size="18" />
      </button>
    </div>
  </section>
</template>
