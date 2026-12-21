<script setup lang="ts">
import { computed } from 'vue'
import { backTo, navigate, route } from '../lib/router'
import { answerText, byId, optionsFor, SUBJECT_INFO } from '../lib/content'
import { setCause, state } from '../lib/store'
import { formatDateTime } from '../lib/utils'
import AppIcon from '../components/AppIcon.vue'

const qid = computed(() => route.value.path.split('/')[2] ?? '')
const q = computed(() => byId.get(qid.value))
const stat = computed(() => state.q[qid.value])
const wrong = computed(() => stat.value?.wrong)
const causes = ['概念不清', '方法不会', '计算失误', '看错题目', '时间不够']
</script>

<template>
  <section class="view" v-if="q">
    <button class="back-link" @click="backTo('/wrong')"><AppIcon name="back" :size="17" /> 错题本</button>

    <article class="card question-card">
      <div class="q-tags">
        <span class="tag" :class="'tag-' + q.subject">{{ SUBJECT_INFO[q.subject].name }}</span>
        <span class="tag tag-plain">{{ q.topic }}</span>
        <span class="tag tag-plain">{{ q.point }}</span>
      </div>
      <h2 class="q-title">原题回顾</h2>
      <p class="stem">{{ q.stem }}</p>
      <p v-if="q.conditions?.[0]" class="conditions">
        <span>（1）{{ q.conditions[0] }}</span>
        <span>（2）{{ q.conditions[1] }}</span>
      </p>
      <ol class="options static">
        <li v-for="(opt, i) in optionsFor(q)" :key="i" :class="{ correct: q.answer === String.fromCharCode(65 + i) }">
          <span class="opt-letter">{{ String.fromCharCode(65 + i) }}</span>
          <span>{{ opt }}</span>
        </li>
      </ol>
    </article>

    <article class="card solution-card">
      <div class="answer-line">
        <span class="answer-badge">正确答案</span>
        <strong>{{ answerText(q) }}</strong>
      </div>
      <h3 class="section-label">解析</h3>
      <p class="explain-text">{{ q.explain }}</p>
      <div v-if="q.tip" class="tip-box">
        <AppIcon name="bulb" :size="18" />
        <p>{{ q.tip }}</p>
      </div>
    </article>

    <article class="card cause-card" v-if="wrong">
      <h3 class="section-label">当时为什么错？</h3>
      <p class="muted-text">选一个最接近的原因，下次回访时对照着看。</p>
      <div class="chip-row wrap">
        <button
          v-for="c in causes"
          :key="c"
          class="chip"
          :class="{ active: wrong.cause === c }"
          @click="setCause(qid, c)"
        >{{ c }}</button>
      </div>
      <div class="history-line" v-if="stat">
        <span>做过 {{ stat.n }} 次，对 {{ stat.ok }} 次</span>
        <span>最近一次：{{ formatDateTime(stat.last) }}</span>
      </div>
    </article>

    <div class="sticky-actions single">
      <button class="btn btn-soft" @click="navigate('/wrong')">回到列表</button>
      <button class="btn btn-primary" @click="navigate('/practice/single/' + qid)">再做一遍</button>
    </div>
  </section>

  <div v-else class="empty card">
    <div class="empty-icon"><AppIcon name="alert" :size="30" /></div>
    <h3>没有找到这道题</h3>
    <p>可能是题库更新了，或者链接不完整。</p>
    <button class="btn btn-primary" @click="navigate('/wrong')">回到错题本</button>
  </div>
</template>
