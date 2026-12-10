<script setup lang="ts">
import { computed } from 'vue'
import { cardById, topics } from '../lib/data'
import { state } from '../lib/store'
import { navigate, route } from '../lib/router'

const id = computed(() => route.value.split('?')[0].replace('/topic/', ''))
const topic = computed(() => topics.find((t) => t.id === id.value))
const list = computed(() =>
  (topic.value?.cards || []).map((cid) => cardById.get(cid)).filter(Boolean),
)
</script>

<template>
  <template v-if="!topic">
    <div class="empty"><span class="big">🧩</span>专题不存在</div>
  </template>
  <template v-else>
    <div class="topic-hero">
      <div class="h1" style="margin: 0">{{ topic.title }}</div>
      <div class="sub" style="margin-top: 4px">{{ topic.desc }}</div>
      <div class="tiny" style="margin-top: 8px">
        已学 {{ list.filter((c) => c && state.learned[c.id]).length }} / {{ list.length }}
      </div>
    </div>

    <div class="tl">
      <button
        v-for="c in list"
        :key="c!.id"
        class="step"
        style="display: block; width: 100%; text-align: left"
        @click="navigate('/card/' + c!.id)"
      >
        <div style="font-size: 15px; font-weight: 500; line-height: 1.45">{{ c!.title }}</div>
        <div class="tiny" style="margin-top: 3px">
          {{ c!.section }}
          <span v-if="state.learned[c!.id]" class="chip ok" style="margin-left: 6px">已学</span>
        </div>
      </button>
    </div>
  </template>
</template>
