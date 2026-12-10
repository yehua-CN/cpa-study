<script setup lang="ts">
import { computed, ref } from 'vue'
import { search } from '../lib/data'
import { navigate, queryOf, route } from '../lib/router'

const q = ref(queryOf().get('q') || '')
const hot = ['弃置义务', '折旧', '资本化', '盘盈', '减值', '安全费']

const hits = computed(() => search(q.value))

function onInput() {
  const url = q.value.trim() ? '/search?q=' + encodeURIComponent(q.value) : '/search'
  history.replaceState(null, '', '#' + url)
  route.value = url
}
function pick(t: string) {
  q.value = t
  onInput()
}
function hl(s: string) {
  const term = q.value.trim().split(/\s+/)[0]
  if (!term) return s
  return s.replace(new RegExp(escape(term), 'gi'), (m) => `<mark class="hl">${m}</mark>`)
}
function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
</script>

<template>
  <div class="searchbox">
    <span style="color: var(--sub)">🔍</span>
    <input
      v-model="q"
      type="search"
      placeholder="搜考点、分录、易错点…"
      enterkeyhint="search"
      autocomplete="off"
      @input="onInput"
    />
    <button v-if="q" class="tiny" @click="(q = ''), onInput()">清空</button>
  </div>

  <div v-if="!q.trim()" style="margin-top: 18px">
    <div class="sec-label">试试这些</div>
    <div class="chips">
      <button v-for="t in hot" :key="t" class="chip" @click="pick(t)">{{ t }}</button>
    </div>
    <div class="empty" style="padding-top: 40px">搜"固定资产 + 分录"这类组合词也行</div>
  </div>

  <template v-else>
    <div class="tiny" style="margin: 12px 2px 10px">{{ hits.length }} 条结果</div>
    <div v-if="!hits.length" class="empty"><span class="big">🫙</span>没搜到，换个词试试</div>
    <button v-for="h in hits" :key="h.card.id" class="hit" style="width: 100%; text-align: left" @click="navigate('/card/' + h.card.id)">
      <div class="ht" v-html="hl(h.card.title)" />
      <div class="hs">{{ h.snippet }}</div>
      <div class="tiny" style="margin-top: 6px">{{ h.card.section }}</div>
    </button>
  </template>
</template>
