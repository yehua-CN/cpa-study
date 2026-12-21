<script setup lang="ts">
import { computed, ref } from 'vue'
import { exportData, importData, resetAll, setTheme, state, todayStats } from '../lib/store'
import { methods, questions, writingTasks } from '../lib/content'
import { dateKey, formatClock } from '../lib/utils'
import { showToast } from '../lib/toast'
import type { Theme } from '../lib/types'
import AppIcon from '../components/AppIcon.vue'

const confirmReset = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

const total = computed(() => Object.values(state.q).reduce((acc, s) => acc + s.n, 0))
const totalOk = computed(() => Object.values(state.q).reduce((acc, s) => acc + s.ok, 0))
const accuracy = computed(() => (total.value ? Math.round((totalOk.value / total.value) * 100) : 0))
const practiced = computed(() => questions.filter((q) => state.q[q.id]).length)
const today = computed(() => todayStats())

const streak = computed(() => {
  let count = 0
  const d = new Date()
  if (!(state.days[dateKey(d.getTime())]?.n > 0)) d.setDate(d.getDate() - 1)
  for (let i = 0; i < 366; i++) {
    const key = dateKey(d.getTime())
    if (!(state.days[key]?.n > 0)) break
    count++
    d.setDate(d.getDate() - 1)
  }
  return count
})

const themes: Array<{ value: Theme; label: string; icon: string }> = [
  { value: 'auto', label: '跟随系统', icon: 'spark' },
  { value: 'light', label: '浅色', icon: 'sun' },
  { value: 'dark', label: '深色', icon: 'moon' },
]

function exportBackup() {
  const blob = new Blob([JSON.stringify(exportData(), null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `管综随身学-备份-${dateKey()}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
  showToast('备份已导出，保存到网盘或发给手机即可迁移')
}

function pickFile() {
  fileInput.value?.click()
}

function onFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    const res = importData(String(reader.result ?? ''))
    showToast(res.message)
    if (res.ok) confirmReset.value = false
  }
  reader.onerror = () => showToast('读取文件失败')
  reader.readAsText(file)
  input.value = ''
}

function onReset() {
  if (!confirmReset.value) {
    confirmReset.value = true
    return
  }
  resetAll()
  confirmReset.value = false
  showToast('学习记录已清空')
}
</script>

<template>
  <section class="view">
    <div class="page-head">
      <div>
        <p class="eyebrow">我的</p>
        <h1>慢慢来，比较快</h1>
      </div>
    </div>

    <article class="card profile-card">
      <div class="profile-top">
        <div class="avatar">综</div>
        <div>
          <strong>在职备考 · 2028 管综</strong>
          <p>每天 15–30 分钟，也算数。</p>
        </div>
      </div>
      <div class="stat-grid">
        <div><strong>{{ streak }}</strong><span>连续学习 / 天</span></div>
        <div><strong>{{ practiced }}<small>/{{ questions.length }}</small></strong><span>已练题目</span></div>
        <div><strong>{{ accuracy }}<small>%</small></strong><span>累计正确率</span></div>
        <div><strong>{{ formatClock(today.ms) }}</strong><span>今日作答用时</span></div>
      </div>
      <p class="stat-note">累计作答 {{ total }} 次，答对 {{ totalOk }} 次 · 连续天数按当天至少答过 1 题计算</p>
    </article>

    <article class="card">
      <h3 class="section-label">外观</h3>
      <div class="segment">
        <button
          v-for="t in themes"
          :key="t.value"
          class="segment-btn"
          :class="{ active: state.settings.theme === t.value }"
          @click="setTheme(t.value)"
        >
          <AppIcon :name="t.icon" :size="17" />
          {{ t.label }}
        </button>
      </div>
    </article>

    <article class="card">
      <h3 class="section-label">学习记录</h3>
      <p class="muted-text">记录只存在这台设备的浏览器里，不会自动跨设备同步。换手机或清浏览器前，先导出备份。</p>
      <div class="btn-col">
        <button class="btn btn-soft" @click="exportBackup"><AppIcon name="download" :size="18" /> 导出备份（JSON）</button>
        <button class="btn btn-soft" @click="pickFile"><AppIcon name="upload" :size="18" /> 导入备份</button>
        <button class="btn btn-danger-soft" @click="onReset">
          <AppIcon name="trash" :size="18" /> {{ confirmReset ? '再点一次确认清空（不可恢复）' : '清空所有学习记录' }}
        </button>
      </div>
      <input ref="fileInput" class="visually-hidden" type="file" accept=".json,application/json" @change="onFile" />
    </article>

    <article class="card about-card">
      <h3 class="section-label">这个版本做到哪</h3>
      <ul class="plain-list">
        <li><AppIcon name="check" :size="16" /><span>方法课：{{ methods.length }} 张方法卡（数学 15 + 逻辑 8），覆盖现有 {{ questions.length }} 题的全部题型，先看方法再做题</span></li>
        <li><AppIcon name="check" :size="16" /><span>题库：{{ questions.length }} 道自编示例题（数学 15 + 逻辑 15）+ 2 道写作题</span></li>
        <li><AppIcon name="check" :size="16" /><span>每组题开始前先给方法速览；每题解析标出本题型和第一步方法，可展开回看</span></li>
        <li><AppIcon name="check" :size="16" /><span>每道题即时判分，附完整解析、关键结论和易混提醒</span></li>
        <li><AppIcon name="check" :size="16" /><span>错题按 1 / 3 / 7 / 14 天回访，支持记录错因</span></li>
        <li><AppIcon name="check" :size="16" /><span>作文有计时、字数统计、思路指南与版本保存</span></li>
        <li><AppIcon name="alert" :size="16" /><span>作文没有自动评分，需你对照清单和参考思路自评</span></li>
        <li><AppIcon name="alert" :size="16" /><span>目前不包含：真题库、英语二、AI 讲解、跨设备同步</span></li>
      </ul>
      <p class="version-line">管综随身学 · 方法先行版 v0.2 · {{ methods.length }} 张方法卡 · {{ writingTasks.length }} 道写作题</p>
    </article>
  </section>
</template>
