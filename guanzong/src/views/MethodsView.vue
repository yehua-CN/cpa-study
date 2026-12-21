<script setup lang="ts">
import { computed, ref } from 'vue'
import { navigate, route } from '../lib/router'
import {
  DS_RULES,
  methodData,
  methods,
  methodsBySubject,
  questionCountForMethod,
  questions,
  SUBJECT_INFO,
} from '../lib/content'
import { state } from '../lib/store'
import type { MethodCard, Subject } from '../lib/types'
import AppIcon from '../components/AppIcon.vue'

const subject = ref<Subject>(route.value.query.get('subject') === 'logic' ? 'logic' : 'math')
const subjects: Array<{ value: Subject; label: string; icon: string }> = [
  { value: 'math', label: '数学', icon: 'chart' },
  { value: 'logic', label: '逻辑', icon: 'bulb' },
]
const GROUP_HINTS: Record<string, string> = {
  问题求解: '认模型，列式算',
  条件充分性判断: '先单独，后联合',
  形式逻辑: '先翻译，再推理',
  论证推理: '先找结论与论据',
  综合推理: '画轴建表，枚举取交集',
}
const CARD_PARTS = ['识别信号', '解题步骤', '规则 / 公式', '易错点', '完整例题']

const list = computed(() => methodsBySubject(subject.value))
const info = computed(() => methodData.subjects[subject.value])
const practiced = computed(() => questions.filter((q) => q.subject === subject.value && state.q[q.id]).length)
const questionTotal = computed(() => questions.filter((q) => q.subject === subject.value).length)

const groups = computed(() => {
  const map = new Map<string, MethodCard[]>()
  for (const m of list.value) {
    const bucket = map.get(m.group) ?? []
    bucket.push(m)
    map.set(m.group, bucket)
  }
  return [...map.entries()].map(([name, items]) => ({ name, items, hint: GROUP_HINTS[name] ?? '' }))
})

const statsMap = computed(() => {
  const map = new Map<string, { done: number; total: number }>()
  for (const m of methods) {
    const done = questions.filter((q) => m.covers.includes(q.point) && state.q[q.id]).length
    map.set(m.id, { done, total: questionCountForMethod(m) })
  }
  return map
})
function statsFor(m: MethodCard) {
  return statsMap.value.get(m.id) ?? { done: 0, total: 0 }
}
</script>

<template>
  <section class="view methods-view">
    <div class="page-head">
      <div>
        <p class="eyebrow">方法课</p>
        <h1>先认题型，再动笔</h1>
      </div>
      <div class="head-count">
        <strong>{{ list.length }}<small> 张</small></strong>
        <span>已练 {{ practiced }} / {{ questionTotal }} 题</span>
      </div>
    </div>

    <div class="segment" role="tablist" aria-label="选择科目">
      <button
        v-for="s in subjects"
        :key="s.value"
        class="segment-btn"
        :class="{ active: subject === s.value }"
        role="tab"
        :aria-selected="subject === s.value"
        @click="subject = s.value"
      >
        <AppIcon :name="s.icon" :size="17" />
        {{ s.label }}方法
        <span class="segment-count">{{ methodsBySubject(s.value).length }}</span>
      </button>
    </div>

    <article class="card method-intro-card">
      <div class="method-intro-head">
        <span class="method-intro-icon"><AppIcon name="bulb" :size="21" /></span>
        <div>
          <p class="eyebrow">{{ SUBJECT_INFO[subject].name }} · 方法先行</p>
          <h2>{{ subject === 'math' ? '不是算得快，是第一步认得准' : '不是凭语感，是先看清问法' }}</h2>
        </div>
      </div>
      <p class="method-intro-text">{{ info.intro }}</p>
      <p class="method-intro-label">每张卡固定五块，从“看到题”讲到“做对一道”</p>
      <ol class="method-flow">
        <li v-for="(part, i) in CARD_PARTS" :key="part">
          <span>{{ i + 1 }}</span>{{ part }}
        </li>
      </ol>
    </article>

    <article v-if="subject === 'math'" class="card ds-quick-card">
      <div class="ds-quick-head">
        <h3 class="section-label"><AppIcon name="flag" :size="16" /> 条件充分性判断 · A–E 规则</h3>
        <span>先单独，后联合</span>
      </div>
      <ul class="ds-quick-grid">
        <li v-for="r in DS_RULES" :key="r.key">
          <b>{{ r.key }}</b>
          <span>{{ r.label }}</span>
        </li>
      </ul>
    </article>

    <template v-for="g in groups" :key="g.name">
      <div class="section-head method-group-head">
        <h2>{{ g.name }}</h2>
        <span class="section-note">{{ g.hint }} · {{ g.items.length }} 张</span>
      </div>
      <button
        v-for="m in g.items"
        :key="m.id"
        class="card method-card"
        :class="{ practiced: statsFor(m).done > 0 }"
        @click="navigate('/methods/' + m.id)"
      >
        <div class="method-card-top">
          <div class="q-tags">
            <span class="tag" :class="'tag-' + m.subject">{{ SUBJECT_INFO[m.subject].name }}</span>
            <span class="tag tag-plain">{{ m.group }}</span>
          </div>
          <span class="method-state" :class="{ done: statsFor(m).done > 0 }">
            {{ statsFor(m).done ? `已练 ${statsFor(m).done}/${statsFor(m).total} 题` : `覆盖 ${statsFor(m).total} 题` }}
          </span>
        </div>
        <h3>{{ m.title }}</h3>
        <p class="method-card-oneline">{{ m.oneLine }}</p>
        <div class="method-card-foot">
          <span class="method-covers">适用：{{ m.covers.join(' / ') }}</span>
          <span class="link-arrow">看方法 <AppIcon name="right" :size="15" /></span>
        </div>
      </button>
    </template>

    <article class="card about-card methods-about">
      <h3 class="section-label">怎么用方法课</h3>
      <ul class="plain-list">
        <li><AppIcon name="check" :size="16" /><span>先按“识别信号”认出题型，再跟着固定步骤走，不要一上来就硬算或凭语感。</span></li>
        <li><AppIcon name="check" :size="16" /><span>看完一张，点底部“练这个题型”，只练这张卡覆盖的示例题；回到解析还能再展开方法。</span></li>
        <li><AppIcon name="alert" :size="16" /><span>目前是方法框架 + {{ questions.length }} 道自编示例题；真题和更多变式题后续再铺，先把方法走顺。</span></li>
      </ul>
    </article>
  </section>
</template>
