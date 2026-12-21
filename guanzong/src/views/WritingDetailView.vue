<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { backTo, navigate, route } from '../lib/router'
import { writingTasks } from '../lib/content'
import {
  deleteEssayVersion,
  essayVersions,
  getDraft,
  saveDraft,
  saveEssayVersion,
} from '../lib/store'
import { copyText, countWords, formatClock, formatDateTime } from '../lib/utils'
import { showToast } from '../lib/toast'
import AppIcon from '../components/AppIcon.vue'

const taskId = computed(() => route.value.path.split('/')[2] ?? '')
const task = computed(() => writingTasks.find((t) => t.id === taskId.value))

const draft = task.value ? getDraft(task.value.id) : undefined
const text = ref(draft?.text ?? '')
const checks = ref<number[]>([...(draft?.checks ?? [])])

const totalMs = computed(() => (task.value?.minutes ?? 30) * 60000)
const msLeft = ref(totalMs.value)
const running = ref(false)
let timer: number | undefined

const words = computed(() => countWords(text.value))
const wordPct = computed(() => {
  if (!task.value) return 0
  return Math.min(100, Math.round((words.value / task.value.minWords) * 100))
})
const wordState = computed(() => {
  if (!task.value) return ''
  if (words.value === 0) return '还没开始写'
  if (words.value < task.value.minWords * 0.85) return `还差约 ${task.value.minWords - words.value} 字`
  if (words.value <= task.value.minWords * 1.2) return '字数刚刚好'
  return '超出建议字数，留意别写太长'
})
const versions = computed(() => [...essayVersions(taskId.value)].reverse())

watch([text, checks], () => {
  if (!task.value) return
  saveDraft(task.value.id, text.value, checks.value)
})

function tick() {
  msLeft.value = Math.max(0, msLeft.value - 1000)
  if (msLeft.value <= 0) {
    stopTimer()
    showToast('时间到！先停笔，再对照清单检查')
  }
}
function stopTimer() {
  if (timer) {
    window.clearInterval(timer)
    timer = undefined
  }
  running.value = false
}
function toggleTimer() {
  if (running.value) {
    stopTimer()
    return
  }
  if (msLeft.value <= 0) msLeft.value = totalMs.value
  running.value = true
  timer = window.setInterval(tick, 1000)
}
function resetTimer() {
  stopTimer()
  msLeft.value = totalMs.value
}

function toggleCheck(index: number) {
  checks.value = checks.value.includes(index)
    ? checks.value.filter((i) => i !== index)
    : [...checks.value, index].sort((a, b) => a - b)
}

function saveVersion() {
  if (!task.value) return
  if (words.value < 30) {
    showToast('至少写一点再保存版本吧')
    return
  }
  const saved = saveEssayVersion(task.value.id, text.value, words.value, checks.value)
  if (!saved) {
    showToast('和上一版正文完全相同，没有新增版本')
    return
  }
  saveDraft(task.value.id, text.value, checks.value)
  showToast(`已保存为第 ${essayVersions(task.value.id).length} 版`)
}

function loadVersion(versionId: string) {
  const v = essayVersions(taskId.value).find((x) => x.id === versionId)
  if (!v) return
  stopTimer()
  text.value = v.text
  checks.value = [...v.checks]
  showToast('已载入这一版，可以在此基础上修改')
}

async function copyVersion(versionText: string) {
  const ok = await copyText(versionText)
  showToast(ok ? '正文已复制' : '复制失败，请长按选中文本复制')
}

function removeVersion(versionId: string) {
  if (!window.confirm('删除这个版本？删除后不可恢复。')) return
  deleteEssayVersion(taskId.value, versionId)
  showToast('已删除该版本')
}

function onBeforeUnload() {
  if (task.value) saveDraft(task.value.id, text.value, checks.value)
}
window.addEventListener('beforeunload', onBeforeUnload)
onBeforeUnmount(() => {
  stopTimer()
  window.removeEventListener('beforeunload', onBeforeUnload)
  if (task.value) saveDraft(task.value.id, text.value, checks.value)
})
</script>

<template>
  <section class="view" v-if="task">
    <button class="back-link" @click="backTo('/writing')"><AppIcon name="back" :size="17" /> 写作</button>

    <div class="write-head">
      <div class="q-tags">
        <span class="tag" :class="task.kind === '论证有效性分析' ? 'tag-math' : 'tag-logic'">{{ task.kind }}</span>
        <span class="tag tag-plain">{{ task.score }} 分</span>
        <span class="tag tag-plain">{{ task.minutes }} 分钟</span>
        <span class="tag tag-plain">{{ task.minWords }} 字</span>
      </div>
      <h1>{{ task.title }}</h1>
    </div>

    <article class="card prompt-card">
      <h3 class="section-label">题目材料</h3>
      <div class="prompt-text">
        <p v-for="(para, i) in task.prompt.split('\n')" :key="i">{{ para }}</p>
      </div>
    </article>

    <article class="card guide-card">
      <h3 class="section-label"><AppIcon name="bulb" :size="17" /> 动笔前，先花 3 分钟</h3>
      <ol class="guide-list">
        <li v-for="(g, i) in task.guide" :key="i">{{ g }}</li>
      </ol>
    </article>

    <article class="card editor-card">
      <div class="editor-bar">
        <div class="timer" :class="{ running, danger: msLeft < 5 * 60000 && msLeft > 0 }">
          <AppIcon name="clock" :size="18" />
          <strong>{{ formatClock(msLeft) }}</strong>
          <span>{{ running ? '计时中' : msLeft === 0 ? '时间到' : msLeft === totalMs ? '限时 ' + task.minutes + ' 分钟' : '已暂停' }}</span>
        </div>
        <div class="timer-actions">
          <button class="btn btn-soft btn-sm" @click="toggleTimer">
            <AppIcon :name="running ? 'clock' : 'play'" :size="15" />
            {{ running ? '暂停' : msLeft === 0 ? '重新计时' : msLeft === totalMs ? '开始计时' : '继续' }}
          </button>
          <button v-if="msLeft !== totalMs" class="btn btn-ghost btn-sm" @click="resetTimer">重置</button>
        </div>
      </div>

      <textarea
        v-model="text"
        class="essay-input"
        :placeholder="task.kind === '论证有效性分析' ? '在这里输入你的作文。建议先在纸上限时写完，再打字存进来……' : '在这里输入你的作文。先写标题，再写正文……'"
        spellcheck="false"
        aria-label="作文正文"
      ></textarea>

      <div class="word-row">
        <div class="word-count">
          <strong>{{ words }}</strong><span>/ {{ task.minWords }} 字</span>
          <em :class="{ warn: words > task.minWords * 1.2 }">{{ wordState }}</em>
        </div>
        <span class="autosave">草稿自动保存 · 已有 {{ versions.length }} 版</span>
      </div>
      <div class="progress-track"><div class="progress-fill" :class="{ over: words > task.minWords * 1.2 }" :style="{ width: wordPct + '%' }"></div></div>
      <p class="word-note">字数按非空白字符统计，标点计入；考场上以格子数为准，平时参考即可。</p>

      <button class="btn btn-primary btn-block" @click="saveVersion">
        <AppIcon name="check" :size="18" /> 保存这一版
      </button>
    </article>

    <article class="card checklist-card">
      <div class="checklist-head">
        <h3 class="section-label"><AppIcon name="flag" :size="17" /> 写完后，对照自评</h3>
        <span class="check-count">{{ checks.length }}/{{ task.checklist.length }}</span>
      </div>
      <p class="muted-text">点击表示你已经做到。勾选状态会跟着版本一起保存。</p>
      <ul class="check-list">
        <li v-for="(item, i) in task.checklist" :key="i">
          <button class="check-item" :class="{ done: checks.includes(i) }" @click="toggleCheck(i)">
            <span class="check-box"><AppIcon v-if="checks.includes(i)" name="check" :size="14" /></span>
            <span>{{ item }}</span>
          </button>
        </li>
      </ul>
      <div class="checklist-score">
        <div class="progress-track sm"><div class="progress-fill" :style="{ width: (checks.length / task.checklist.length) * 100 + '%' }"></div></div>
        <span>评分维度：{{ task.dimensions.join('；') }}</span>
      </div>
    </article>

    <article class="card reference-card">
      <div class="checklist-head">
        <h3 class="section-label"><AppIcon name="book" :size="17" /> 参考思路</h3>
        <span class="check-count">写完再看</span>
      </div>
      <details>
        <summary>展开参考找点 / 立意（不是标准答案）</summary>
        <ul class="ref-list">
          <li v-for="(r, i) in task.reference" :key="i">{{ r }}</li>
        </ul>
      </details>
    </article>

    <div class="section-head" v-if="versions.length">
      <h2>版本记录</h2>
      <span class="section-note">共 {{ versions.length }} 版 · 最多保留 40 版</span>
    </div>
    <div class="version-list" v-if="versions.length">
      <article class="card version-card" v-for="(v, i) in versions" :key="v.id">
        <div class="version-head">
          <div>
            <strong>第 {{ versions.length - i }} 版</strong>
            <span>{{ formatDateTime(v.at) }} · {{ v.words }} 字 · 自评 {{ v.checks.length }}/{{ task.checklist.length }}</span>
          </div>
          <span class="tag tag-plain">保存</span>
        </div>
        <p class="version-text">{{ v.text.slice(0, 120) }}{{ v.text.length > 120 ? '…' : '' }}</p>
        <div class="version-actions">
          <button class="btn btn-soft btn-sm" @click="loadVersion(v.id)">载入这版</button>
          <button class="btn btn-ghost btn-sm" @click="copyVersion(v.text)"><AppIcon name="copy" :size="15" /> 复制</button>
          <button class="btn btn-ghost btn-sm danger-text" @click="removeVersion(v.id)"><AppIcon name="trash" :size="15" /> 删除</button>
        </div>
      </article>
    </div>

    <div class="write-foot-note">
      <p>想让下一版更有针对性？保存后对照“参考思路”找出最大的一个差距，只改一个点，再存一版。</p>
    </div>
  </section>

  <div v-else class="empty card">
    <div class="empty-icon"><AppIcon name="alert" :size="30" /></div>
    <h3>没有找到这道写作题</h3>
    <p>可能是链接不完整，回到写作列表重新选择。</p>
    <button class="btn btn-primary" @click="navigate('/writing')">回到写作</button>
  </div>
</template>
