<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { route, back, navigate } from './lib/router'
import MapView from './views/MapView.vue'
import CardView from './views/CardView.vue'
import SearchView from './views/SearchView.vue'
import QuizView from './views/QuizView.vue'
import WrongView from './views/WrongView.vue'
import MeView from './views/MeView.vue'
import TopicView from './views/TopicView.vue'
import ImportView from './views/ImportView.vue'
import { state, dueList } from './lib/store'

const path = computed(() => route.value.split('?')[0])
const isCard = computed(() => path.value.startsWith('/card/'))
const isTopic = computed(() => path.value.startsWith('/topic/'))
const view = computed(() => {
  if (isCard.value) return CardView
  if (isTopic.value) return TopicView
  if (path.value.startsWith('/search')) return SearchView
  if (path.value.startsWith('/quiz')) return QuizView
  if (path.value.startsWith('/wrong')) return WrongView
  if (path.value.startsWith('/me')) return MeView
  if (path.value.startsWith('/import')) return ImportView
  return MapView
})
const title = computed(() => {
  if (isCard.value) return '知识卡'
  if (isTopic.value) return '专题'
  if (path.value.startsWith('/search')) return '搜索'
  if (path.value.startsWith('/quiz')) return '自测'
  if (path.value.startsWith('/wrong')) return '错题本'
  if (path.value.startsWith('/import')) return '导入题目'
  if (path.value.startsWith('/me')) return '我的'
  return 'CPA 会计 · 随身学'
})
const tabs = [
  { p: '/', ico: '🗺', label: '地图' },
  { p: '/search', ico: '🔍', label: '搜索' },
  { p: '/quiz', ico: '✍️', label: '自测' },
  { p: '/wrong', ico: '📕', label: '错题' },
  { p: '/me', ico: '👤', label: '我的' },
]
const dueCount = computed(() => {
  void state.wrong
  return dueList().length
})
function active(p: string) {
  if (p === '/') return path.value === '/' || isCard.value || isTopic.value
  return path.value.startsWith(p)
}

const scrolled = ref(false)
function onScroll() {
  scrolled.value = window.scrollY > 4
}
onMounted(() => window.addEventListener('scroll', onScroll, { passive: true }))
onUnmounted(() => window.removeEventListener('scroll', onScroll))
</script>

<template>
  <header class="topbar" :class="{ scrolled }">
    <button v-if="isCard || isTopic" class="icon-btn" aria-label="返回" @click="back()">‹</button>
    <div class="ttl">{{ title }}</div>
    <button v-if="path === '/'" class="icon-btn" aria-label="搜索" @click="navigate('/search')">🔍</button>
  </header>

  <main class="page">
    <component :is="view" :key="route" />
  </main>

  <nav class="tabbar">
    <button v-for="t in tabs" :key="t.p" class="tab" :class="{ on: active(t.p) }" @click="navigate(t.p)">
      <span class="ico">{{ t.ico }}</span>
      <span>{{ t.label }}</span>
      <span v-if="t.p === '/wrong' && dueCount" class="dot">{{ dueCount }}</span>
    </button>
  </nav>
</template>
