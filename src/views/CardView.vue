<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { route, navigate } from '../lib/router'
import { cardById, cards, linkedCards, sectionLead, flowRoutes, cardTitle } from '../lib/data'
import CardFigure from '../components/CardFigure.vue'
import { markLearned, state } from '../lib/store'
import QuestionBlock from '../components/QuestionBlock.vue'
import type { TeachKind } from '../lib/types'

const TAG: Record<TeachKind, string> = { point: '结论', plain: '大白话', case: '举例', mixup: '易混', step: '易错' }

const id = computed(() => decodeURIComponent(route.value.split('?')[0].replace('/card/', '')))
const card = computed(() => cardById.get(id.value))
const ordered = computed(() => cards)
const idx = computed(() => ordered.value.findIndex((c) => c.id === id.value))
const prev = computed(() => (idx.value > 0 ? ordered.value[idx.value - 1] : null))
const next = computed(() => (idx.value >= 0 && idx.value < ordered.value.length - 1 ? ordered.value[idx.value + 1] : null))
const links = computed(() => (card.value ? linkedCards(card.value) : []))
const figs = computed<any[]>(() => {
  const f = card.value?.fig as any
  return Array.isArray(f) ? f : f ? [f] : []
})
const chapterId = computed(() => (card.value ? card.value.id.split('-')[0] : ''))
const routes = computed(() => (card.value ? flowRoutes(chapterId.value).filter((r) => r.cards.includes(card.value!.id)) : []))
const secLead = computed(() => (card.value ? sectionLead(card.value.section) : ''))

onMounted(() => {
  if (card.value) markLearned(card.value.id)
})
</script>

<template>
  <div v-if="!card" class="empty"><span class="big">🗂</span>这张卡还没建</div>

  <template v-else>
    <div class="card-head">
      <div class="crumb">{{ card.chapter }} · {{ card.section }}</div>
      <div v-if="secLead" class="sec-lead" style="margin-top: 6px">{{ secLead }}</div>
      <h1 class="h1">{{ card.title }}</h1>
      <div class="chips">
        <span v-for="t in card.tags" :key="t" class="chip">{{ t }}</span>
        <span class="chip ok">已学</span>
      </div>
    </div>

    <section v-if="routes.length" class="block">
      <div class="block-title">学习路线 <span class="tiny">前置 → 后续，点卡片直接跳</span></div>
      <div v-for="r in routes" :key="r.id" class="flow">
        <div class="flow-t">{{ r.title }}</div>
        <div class="flow-l">
          <div v-for="(cid, i) in r.cards" :key="cid" class="flow-step" :class="{ on: cid === card.id }">
            <span class="flow-num">{{ i + 1 }}</span>
            <button class="flow-name" @click="navigate('/card/' + cid)">{{ cardTitle(cid) }}</button>
            <span v-if="cid === card.id" class="flow-here">你在这里</span>
          </div>
        </div>
      </div>
    </section>

    <section class="block">
      <div class="block-title">判断树</div>
      <ol class="judge">
        <li v-for="(j, i) in card.judge" :key="i">{{ j }}</li>
      </ol>
    </section>

    <section v-if="card.teach && card.teach.length" class="block">
      <div class="block-title">讲解　<span class="tiny">结论 → 大白话 → 举例 → 易混 → 易错</span></div>
      <div class="teach">
        <div v-for="(x, i) in card.teach" :key="i" class="tc" :class="x.k">
          <span class="tc-tag">{{ TAG[x.k] }}</span>
          <span class="tc-txt">{{ x.t }}</span>
        </div>
      </div>
    </section>

    <section v-if="figs.length" class="block">
      <div class="block-title">图解 <span class="tiny">数字与卡片同源</span></div>
      <div class="fig" v-for="(f, i) in figs" :key="i">
        <CardFigure :spec="f" />
      </div>
    </section>

    <section v-if="card.entry.length" class="block">
      <div class="block-title">分录模板</div>
      <div class="entry">
        <span
          v-for="(l, i) in card.entry"
          :key="i"
          class="line"
          :class="{ cont: i > 0 && !/^[借贷]/.test(l.trim()) }"
          >{{ l }}</span
        >
      </div>
    </section>

    <section v-if="card.pitfall.length" class="block">
      <div class="block-title">易错点</div>
      <ul class="pit">
        <li v-for="(p, i) in card.pitfall" :key="i">{{ p }}</li>
      </ul>
    </section>

    <section v-if="card.examples.length" class="block">
      <div class="block-title">例题　<span class="tiny">{{ card.examples.length }} 道</span></div>
      <div v-for="(ex, i) in card.examples" :key="i" class="ex ex-open">
        <div class="ex-head">
          <span class="kind">{{ ex.kind }}</span>
          <span class="ex-stem">{{ ex.stem }}</span>
        </div>
        <div class="body">
          <div v-if="ex.steps.length" class="tiny">解题动作</div>
          <ol v-if="ex.steps.length" class="steps">
            <li v-for="(s, j) in ex.steps" :key="j">{{ s }}</li>
          </ol>
          <div v-if="ex.solution && ex.solution.length" class="sol">
            <div class="sol-t">完整步骤</div>
            <div v-for="(l, j) in ex.solution" :key="j" class="sol-l">
              <span class="sol-n">{{ j + 1 }}</span>
              <span class="sol-x">{{ l.replace(/^第[一二三四五六七八九十\d]+步\s*[：:、.]?\s*/, '') }}</span>
            </div>
          </div>
          <div v-if="ex.answer" class="answer"><span class="a-t">答案</span>{{ ex.answer }}</div>
        </div>
      </div>
    </section>

    <section class="block">
      <div class="block-title">自测</div>
      <div class="panel" style="padding: 0; overflow: hidden">
        <QuestionBlock
          v-for="(q, i) in card.quiz"
          :key="i"
          :q="q"
          :qid="card.id + '#' + i"
          :card-id="card.id"
          :no="i + 1"
        />
      </div>
    </section>

    <section v-if="links.length" class="block">
      <div class="block-title">关联卡片</div>
      <div class="linkrow">
        <button
          v-for="l in links"
          :key="l.id"
          class="chip accent"
          @click="navigate('/card/' + l.id)"
        >
          {{ l.title }}
        </button>
      </div>
    </section>

    <div class="row" style="margin-top: 22px; gap: 10px">
      <button v-if="prev" class="btn" style="flex: 1" @click="navigate('/card/' + prev.id)">‹ 上一卡</button>
      <button v-if="next" class="btn primary" style="flex: 1" @click="navigate('/card/' + next.id)">下一卡 ›</button>
    </div>
    <div class="tiny" style="text-align: center; margin-top: 10px">
      {{ (idx >= 0 ? idx + 1 : 1) }} / {{ ordered.length }}
    </div>
  </template>
</template>
