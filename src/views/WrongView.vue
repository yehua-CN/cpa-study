<script setup lang="ts">
import { computed, ref } from 'vue'
import { cardById, questionByQid } from '../lib/data'
import { dueList, wrongList, state } from '../lib/store'
import { navigate } from '../lib/router'
import type { WrongRec } from '../lib/store'

const tab = ref<'due' | 'all'>('due')
const list = computed(() => {
  void state.wrong
  return tab.value === 'due' ? dueList() : wrongList()
})
const dueCount = computed(() => {
  void state.wrong
  return dueList().length
})

function title(w: WrongRec) {
  return cardById.get(w.cardId)?.title || '真题'
}
function stemOf(w: WrongRec) {
  return questionByQid.get(w.qid)?.q.stem || '题目已变更'
}
function open(w: WrongRec) {
  if (w.cardId) navigate('/card/' + w.cardId)
  else navigate('/quiz')
}
function dueLabel(w: WrongRec) {
  const d = w.due - Date.now()
  if (d <= 0) return '现在复习'
  return `${Math.ceil(d / 86400000)} 天后`
}
function remove(w: WrongRec) {
  delete state.wrong[w.qid]
}
</script>

<template>
  <div class="row" style="gap: 8px; margin-bottom: 12px">
    <button class="btn" :class="tab === 'due' ? 'primary' : 'ghost'" style="flex: 1; height: 38px" @click="tab = 'due'">
      到期 {{ dueCount }}
    </button>
    <button class="btn" :class="tab === 'all' ? 'primary' : 'ghost'" style="flex: 1; height: 38px" @click="tab = 'all'">
      全部 {{ Object.keys(state.wrong).length }}
    </button>
  </div>

  <div v-if="!list.length" class="empty">
    <span class="big">🎉</span>
    {{ tab === 'due' ? '没有到期的，去学新卡吧' : '错题本是空的' }}
  </div>

  <div v-else class="panel" style="padding: 2px 16px">
    <div v-for="w in list" :key="w.qid" class="list-row">
      <button class="grow" style="text-align: left" @click="open(w)">
        <div class="t">{{ stemOf(w) }}</div>
        <div class="meta" style="display: flex; gap: 6px; margin-top: 5px; flex-wrap: wrap">
          <span class="chip">{{ title(w) }}</span>
          <span class="chip" :class="w.due <= Date.now() ? 'bad' : ''">{{ dueLabel(w) }}</span>
          <span v-if="w.wrong > 1" class="chip warn">错 {{ w.wrong }} 次</span>
        </div>
      </button>
      <button class="icon-btn" aria-label="移除" @click="remove(w)">✕</button>
    </div>
  </div>

  <button
    v-if="list.length"
    class="btn primary block"
    style="height: 48px; margin-top: 14px"
    @click="navigate('/quiz')"
  >
    去自测清掉它们
  </button>
</template>
