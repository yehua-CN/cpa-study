<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { navigate, route } from './lib/router'
import { setTheme, state } from './lib/store'
import { applyTheme, watchSystemTheme } from './lib/theme'
import { toast, showToast } from './lib/toast'
import type { Theme } from './lib/types'
import AppIcon from './components/AppIcon.vue'
import HomeView from './views/HomeView.vue'
import MethodsView from './views/MethodsView.vue'
import MethodDetailView from './views/MethodDetailView.vue'
import PracticeView from './views/PracticeView.vue'
import PracticeSingle from './views/PracticeSingle.vue'
import WrongView from './views/WrongView.vue'
import WrongDetailView from './views/WrongDetailView.vue'
import WritingView from './views/WritingView.vue'
import WritingDetailView from './views/WritingDetailView.vue'
import MeView from './views/MeView.vue'

const tabs = [
  { key: 'home', label: '首页', icon: 'home', to: '/' },
  { key: 'methods', label: '方法课', icon: 'book', to: '/methods' },
  { key: 'practice', label: '练习', icon: 'practice', to: '/practice' },
  { key: 'wrong', label: '错题本', icon: 'wrong', to: '/wrong' },
  { key: 'writing', label: '写作', icon: 'writing', to: '/writing' },
  { key: 'me', label: '我的', icon: 'me', to: '/me' },
]

function isActive(tab: (typeof tabs)[number]) {
  const path = route.value.path
  if (tab.key === 'home') return path === '/'
  if (tab.key === 'methods') return path === '/methods' || path.startsWith('/methods/')
  if (tab.key === 'writing') return path === '/writing' || path.startsWith('/write/')
  if (tab.key === 'wrong') return path === '/wrong' || path.startsWith('/wrong/')
  return path === `/${tab.key}` || path.startsWith(`/${tab.key}/`)
}

const themeOrder: Theme[] = ['auto', 'light', 'dark']
const themeLabels: Record<Theme, string> = { auto: '跟随系统', light: '浅色', dark: '深色' }
const themeLabel = computed(() => themeLabels[state.settings.theme])
const themeIcon = computed(() =>
  state.settings.theme === 'dark' ? 'moon' : state.settings.theme === 'light' ? 'sun' : 'spark',
)
function cycleTheme() {
  const next = themeOrder[(themeOrder.indexOf(state.settings.theme) + 1) % themeOrder.length]
  setTheme(next)
  showToast(`外观：${themeLabels[next]}`)
}

watch(
  () => state.settings.theme,
  (t) => applyTheme(t),
  { immediate: true },
)

// 换页（含方法课切换科目/进入卡片/进入练习）后回到页面顶部，避免沿用上一页的滚动位置
watch(
  () => route.value.fullPath,
  () => window.scrollTo(0, 0),
  { flush: 'post' },
)

let unwatchSystem: (() => void) | undefined
onMounted(() => {
  unwatchSystem = watchSystemTheme(() => {
    if (state.settings.theme === 'auto') applyTheme('auto')
  })
})
onBeforeUnmount(() => unwatchSystem?.())
</script>

<template>
  <div class="app-shell">
    <div class="app">
      <header class="topbar">
        <button class="brand" aria-label="管综随身学首页" @click="navigate('/')">
          <span class="brand-mark">综</span>
          <span class="brand-text">
            <strong>管综随身学</strong>
            <small>199 · 每天一点</small>
          </span>
        </button>
        <div class="topbar-actions">
          <span class="phase-pill">2028 考研</span>
          <button class="icon-btn" :aria-label="'切换外观，当前' + themeLabel" :title="'外观：' + themeLabel" @click="cycleTheme">
            <AppIcon :name="themeIcon" :size="18" />
          </button>
        </div>
      </header>

      <main class="page" :key="route.fullPath">
        <HomeView v-if="route.path === '/'" />
        <MethodsView v-else-if="route.path === '/methods'" />
        <MethodDetailView v-else-if="route.path.startsWith('/methods/')" />
        <PracticeSingle v-else-if="route.path.startsWith('/practice/single/')" />
        <PracticeView v-else-if="route.path === '/practice'" />
        <WrongView v-else-if="route.path === '/wrong'" />
        <WrongDetailView v-else-if="route.path.startsWith('/wrong/')" />
        <WritingView v-else-if="route.path === '/writing'" />
        <WritingDetailView v-else-if="route.path.startsWith('/write/')" />
        <MeView v-else-if="route.path === '/me'" />
        <div v-else class="empty card">
          <div class="empty-icon"><AppIcon name="alert" :size="30" /></div>
          <h3>这个页面走丢了</h3>
          <p>回到首页，从今晚的 5 题重新开始。</p>
          <button class="btn btn-primary" @click="navigate('/')">回到首页</button>
        </div>
      </main>
    </div>

    <nav class="tabbar" aria-label="主导航">
      <div class="tabbar-inner">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          class="tab"
          :class="{ active: isActive(tab) }"
          :aria-current="isActive(tab) ? 'page' : undefined"
          @click="navigate(tab.to)"
        >
          <span class="tab-icon"><AppIcon :name="tab.icon" :size="21" /></span>
          <span class="tab-label">{{ tab.label }}</span>
        </button>
      </div>
    </nav>

    <transition name="toast-fade">
      <div v-if="toast" class="toast" role="status" aria-live="polite">{{ toast }}</div>
    </transition>
  </div>
</template>
