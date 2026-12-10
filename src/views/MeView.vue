<script setup lang="ts">
import { computed, ref } from 'vue'
import { cards, chapters, topics } from '../lib/data'
import { state, stats, exportJson, importJson, resetAll, dueList } from '../lib/store'
import { navigate } from '../lib/router'

const s = computed(() => {
  void state.done
  void state.wrong
  return stats()
})
const total = computed(() => chapters.reduce((n, c) => n + c.cards.length, 0))
const due = computed(() => {
  void state.wrong
  return dueList().length
})

const fileInput = ref<HTMLInputElement | null>(null)
const msg = ref('')

function download() {
  const blob = new Blob([exportJson()], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `cpa-progress-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  msg.value = '已导出，两个设备之间传这个文件'
}
function onFile(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  f.text().then((t) => {
    try {
      importJson(t)
      msg.value = '导入成功'
    } catch {
      msg.value = '文件格式不对'
    }
  })
}
function clear() {
  if (confirm('清空所有已学/错题/做题记录？不可恢复')) {
    resetAll()
    msg.value = '已清空'
  }
}
</script>

<template>
  <div class="kpi">
    <div class="cell"><div class="v">{{ s.learned }}<span class="tiny">/{{ total }}</span></div><div class="l">已学卡</div></div>
    <div class="cell"><div class="v">{{ s.answered }}</div><div class="l">做题数</div></div>
    <div class="cell"><div class="v" :style="{ color: s.rate >= 60 ? 'var(--ok)' : 'var(--bad)' }">{{ s.rate }}%</div><div class="l">正确率</div></div>
  </div>

  <div class="panel" style="margin-top: 12px">
    <div class="sec-label" style="margin-top: 0">学习进度</div>
    <div class="progress"><i :style="{ width: (total ? (s.learned / total) * 100 : 0) + '%' }" /></div>
    <div class="between" style="margin-top: 8px">
      <span class="tiny">已学 {{ s.learned }} 张，共 {{ total }} 张</span>
      <span class="tiny" :style="{ color: due ? 'var(--bad)' : 'var(--sub)' }">{{ due }} 道到期</span>
    </div>
  </div>

  <div class="sec-label">专题</div>
  <button v-for="t in topics" :key="t.id" class="list-row" style="width: 100%; text-align: left" @click="navigate('/topic/' + t.id)">
    <div class="grow"><div class="t">{{ t.title }}</div><div class="tiny">{{ t.cards.length }} 张卡</div></div>
    <span class="chip">›</span>
  </button>

  <div class="sec-label">数据</div>
  <div class="panel" style="padding: 4px 16px">
    <button class="list-row" style="width: 100%; text-align: left" @click="navigate('/import')">
      <div class="grow"><div class="t">导入题目</div><div class="tiny">把刷题软件里的题目文本粘进来，转成本机题库</div></div>
      <span style="color: var(--sub)">›</span>
    </button>
    <button class="list-row" style="width: 100%; text-align: left" @click="download">
      <div class="grow"><div class="t">导出进度</div><div class="tiny">换手机、双端同步用，一个 JSON 文件</div></div>
      <span style="color: var(--sub)">›</span>
    </button>
    <button class="list-row" style="width: 100%; text-align: left" @click="fileInput?.click()">
      <div class="grow"><div class="t">导入进度</div><div class="tiny">选择之前导出的文件覆盖</div></div>
      <span style="color: var(--sub)">›</span>
    </button>
    <button class="list-row" style="width: 100%; text-align: left" @click="clear">
      <div class="grow"><div class="t" style="color: var(--bad)">清空记录</div><div class="tiny">只清本机，卡片内容不动</div></div>
      <span style="color: var(--sub)">›</span>
    </button>
  </div>
  <input ref="fileInput" type="file" accept="application/json" style="display: none" @change="onFile" />

  <div class="panel flat" style="margin-top: 12px">
    <div class="tiny" style="line-height: 1.7">
      卡片是提炼版，只有判断与结论，不含讲义原文与真题原题。进度存本机浏览器，换设备请导出/导入。
      当前内容：{{ chapters.length }} 章 / {{ cards.length }} 卡（样例）。
    </div>
  </div>

  <div v-if="msg" class="toast show">{{ msg }}</div>
</template>
