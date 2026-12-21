<script setup lang="ts">
import { computed } from 'vue'
import { backTo, navigate, route } from '../lib/router'
import { byId } from '../lib/content'
import QuestionView from '../components/QuestionView.vue'
import AppIcon from '../components/AppIcon.vue'

const qid = computed(() => route.value.path.split('/')[3] ?? '')
const q = computed(() => byId.get(qid.value))

function leave() {
  backTo('/wrong')
}
</script>

<template>
  <QuestionView
    v-if="q"
    :key="q.id"
    :q="q"
    :index="0"
    :total="1"
    mode-label="单题重做"
    next-label="完成"
    @next="leave"
    @exit="leave"
  />
  <div v-else class="empty card">
    <div class="empty-icon"><AppIcon name="alert" :size="30" /></div>
    <h3>没有找到这道题</h3>
    <p>可能是题库更新了，回到练习首页重新开始。</p>
    <button class="btn btn-primary" @click="navigate('/practice')">去练习</button>
  </div>
</template>
