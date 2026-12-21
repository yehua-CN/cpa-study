<script setup lang="ts">
import { computed } from 'vue'
import { navigate } from '../lib/router'
import { essayVersions, latestVersion } from '../lib/store'
import { writingTasks } from '../lib/content'
import { formatDateTime } from '../lib/utils'
import AppIcon from '../components/AppIcon.vue'

const rows = computed(() =>
  writingTasks.map((task) => {
    const list = essayVersions(task.id)
    return { task, latest: latestVersion(task.id), count: list.length }
  }),
)
</script>

<template>
  <section class="view">
    <div class="page-head">
      <div>
        <p class="eyebrow">写作 · 65 分</p>
        <h1>写一篇，比看十篇有用</h1>
      </div>
    </div>

    <div class="review-callout">
      <div class="callout-icon"><AppIcon name="writing" :size="22" /></div>
      <div class="callout-body">
        <strong>先限时手写，再回来存一版</strong>
        <p>考场上写的是纸笔。建议先计时手写，写完把正文打进来统计字数、留版本，再对照清单自评修改。</p>
      </div>
    </div>

    <div class="writing-list">
      <article class="card write-task-card" v-for="r in rows" :key="r.task.id" @click="navigate('/write/' + r.task.id)">
        <div class="writing-top">
          <span class="tag" :class="r.task.kind === '论证有效性分析' ? 'tag-math' : 'tag-logic'">{{ r.task.kind }}</span>
          <span class="tag tag-plain">{{ r.task.minutes }} 分钟</span>
          <span class="tag tag-plain">{{ r.task.minWords }} 字</span>
        </div>
        <h2>{{ r.task.title }}</h2>
        <p class="write-prompt-clip">{{ r.task.prompt.split('\n')[0] }}</p>
        <div class="write-task-foot">
          <span v-if="r.latest" class="writing-meta">已存 {{ r.count }} 版 · 最近 {{ formatDateTime(r.latest.at) }} · {{ r.latest.words }} 字</span>
          <span v-else class="writing-meta">还没有动笔</span>
          <span class="link-arrow">{{ r.latest ? '继续写' : '开始写' }} <AppIcon name="right" :size="16" /></span>
        </div>
      </article>
    </div>

    <article class="card about-card">
      <h3 class="section-label">使用说明</h3>
      <ul class="plain-list">
        <li><AppIcon name="check" :size="16" /><span>每道题有计时、字数统计、思路指南和自评清单</span></li>
        <li><AppIcon name="check" :size="16" /><span>每次点“保存这一版”都会留下一个版本，可以回看进步</span></li>
        <li><AppIcon name="alert" :size="16" /><span>没有自动评分。请先对照清单自评，再看参考思路，别反过来用范文限制自己</span></li>
      </ul>
    </article>
  </section>
</template>
