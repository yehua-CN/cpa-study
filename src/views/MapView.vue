<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { chapters, topics, sectionLead } from '../lib/data'
import { state, dueList, wrongList } from '../lib/store'
import { navigate } from '../lib/router'
import DiagramMap from '../components/DiagramMap.vue'

const view = ref<'map' | 'list'>('map')

const open = ref<Record<string, boolean>>({})
function isOpen(key: string) {
  return open.value[key] !== false
}
function toggle(key: string) {
  open.value[key] = !isOpen(key)
}

const learnedCount = computed(() => Object.keys(state.learned).length)
const total = computed(() => chapters.reduce((s, c) => s + c.cards.length, 0))
const wrongCards = computed(() => new Set(wrongList().map((w) => w.cardId)))
const due = computed(() => {
  void state.wrong
  return dueList().length
})
const nextCard = computed(() => {
  const all = chapters.flatMap((c) => c.cards)
  return all.find((c) => !state.learned[c.id]) || all[0]
})
const currentCh = computed(() => chapters.find((c) => c.cards.some((x) => x.id === nextCard.value.id)) || chapters[0])
function gotoChapter(cid: string) {
  view.value = 'list'
  nextTick(() => document.getElementById('ch-' + cid)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
}
function done(id: string) {
  return !!state.learned[id]
}
function chapDone(cid: string) {
  const ch = chapters.find((c) => c.id === cid)!
  return ch.cards.filter((c) => state.learned[c.id]).length
}
</script>

<template>
  <section class="panel">
    <div class="between">
      <div>
        <div class="sub">已学 {{ learnedCount }} / {{ total }} 张</div>
        <div class="h1" style="margin: 2px 0 0">{{ currentCh.title }}</div>
      </div>
      <button class="btn primary" style="padding: 0 14px" @click="navigate('/card/' + nextCard.id)">
        继续
      </button>
    </div>
    <div class="progress" style="margin-top: 12px">
      <i :style="{ width: (total ? (learnedCount / total) * 100 : 0) + '%' }" />
    </div>
  </section>

  <button v-if="due" class="panel flat row" style="width: 100%; text-align: left" @click="navigate('/quiz')">
    <span style="font-size: 20px">🔔</span>
    <span class="grow" style="flex: 1">
      <span style="font-size: 14.5px; font-weight: 600">{{ due }} 道到期复习</span>
      <span class="tiny" style="display: block">按 7 / 14 / 30 天滚动，先去把它们清掉</span>
    </span>
    <span class="chip accent">开始</span>
  </button>

  <div class="row" style="gap: 6px; margin-top: 12px; flex-wrap: wrap">
    <button
      v-for="ch in chapters"
      :key="ch.id"
      class="chip"
      :class="{ accent: ch.id === currentCh.id }"
      @click="gotoChapter(ch.id)"
    >
      {{ ch.title }}
    </button>
  </div>

  <div class="between" style="margin: 14px 2px 8px">
    <div class="sec-label" style="margin: 0">知识地图</div>
    <div class="seg">
      <button class="tiny" :class="{ on: view === 'map' }" @click="view = 'map'">导图</button>
      <button class="tiny" :class="{ on: view === 'list' }" @click="view = 'list'">列表</button>
    </div>
  </div>

  <DiagramMap v-if="view === 'map'" :chapters="chapters" />

  <template v-else>
  <div v-for="ch in chapters" :key="ch.id" :id="'ch-' + ch.id" class="chapter">
    <div class="head">
      <div class="cno">{{ ch.id.replace('ch', '') }}</div>
      <div style="flex: 1">
        <div class="ct">{{ ch.title }}</div>
        <div class="progress"><i :style="{ width: (chapDone(ch.id) / ch.cards.length) * 100 + '%' }" /></div>
      </div>
      <div class="tiny">{{ chapDone(ch.id) }}/{{ ch.cards.length }}</div>
    </div>

    <template v-for="(sec, si) in ch.sections" :key="sec.name">
      <button class="section-row" :class="{ open: isOpen(ch.id + si) }" @click="toggle(ch.id + si)">
        <span class="arrow">▸</span>
        <span style="flex: 1; text-align: left">{{ sec.name }}</span>
        <span class="tiny">{{ sec.cards.length }}</span>
      </button>
      <div v-if="isOpen(ch.id + si) && sectionLead(sec.name)" class="sec-lead">{{ sectionLead(sec.name) }}</div>
      <div v-if="isOpen(ch.id + si)" class="cards-list">
        <button
          v-for="(c, i) in sec.cards"
          :key="c.id"
          class="card-row"
          style="width: 100%; text-align: left"
          @click="navigate('/card/' + c.id)"
        >
          <span class="idx">{{ String(i + 1).padStart(2, '0') }}</span>
          <span style="flex: 1">
            <span class="t">{{ c.title }}</span>
            <span class="meta">
              <span class="chip">{{ c.tags[0] }}</span>
              <span v-if="c.entry.length" class="chip accent">分录</span>
            </span>
          </span>
          <span class="st-dot" :class="wrongCards.has(c.id) ? 'warn' : done(c.id) ? 'done' : ''" />
        </button>
      </div>
    </template>
  </div>
  </template>

  <div class="sec-label">专题串联</div>
  <button
    v-for="t in topics"
    :key="t.id"
    class="panel flat"
    style="width: 100%; text-align: left; display: block"
    @click="navigate('/topic/' + t.id)"
  >
    <div class="between">
      <div style="font-weight: 600; font-size: 15px">{{ t.title }}</div>
      <span class="chip">{{ t.cards.length }} 卡</span>
    </div>
    <div class="tiny" style="margin-top: 4px">{{ t.desc }}</div>
  </button>
</template>
