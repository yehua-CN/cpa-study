<script setup lang="ts">
import { computed } from 'vue'
import { navigate, route } from '../lib/router'
import { COND_OPTIONS, DS_RULES, methodById, questions, SUBJECT_INFO } from '../lib/content'
import { state } from '../lib/store'
import AppIcon from '../components/AppIcon.vue'

const methodId = computed(() => decodeURIComponent(route.value.path.split('/')[2] ?? ''))
const method = computed(() => methodById.get(methodId.value))
const covered = computed(() =>
  method.value ? questions.filter((q) => method.value!.covers.includes(q.point)) : [],
)
const total = computed(() => covered.value.length)
const done = computed(() => covered.value.filter((q) => state.q[q.id]).length)

function backToMethods() {
  if (method.value) navigate('/methods?subject=' + method.value.subject)
  else navigate('/methods')
}
function practice() {
  if (!method.value) return
  navigate(`/practice?mode=method&method=${method.value.id}`)
}
</script>

<template>
  <section v-if="method" class="view method-detail-view">
    <button class="back-link" @click="backToMethods">
      <AppIcon name="back" :size="17" /> 方法课 · {{ SUBJECT_INFO[method.subject].name }}
    </button>

    <article class="card method-hero">
      <div class="q-tags">
        <span class="tag" :class="'tag-' + method.subject">{{ SUBJECT_INFO[method.subject].name }}</span>
        <span class="tag tag-plain">{{ method.group }}</span>
        <span class="tag tag-brand">方法卡</span>
      </div>
      <h1>{{ method.title }}</h1>
      <p class="method-oneline">{{ method.oneLine }}</p>
      <div class="method-hero-meta">
        <span><AppIcon name="target" :size="15" /> 覆盖 {{ total }} 道示例题</span>
        <span><AppIcon name="check" :size="15" /> 已练 {{ done }} / {{ total }} 题</span>
      </div>
    </article>

    <article v-if="method.group === '条件充分性判断'" class="card ds-rule-card">
      <h3 class="section-label"><AppIcon name="flag" :size="16" /> 先记 A–E：条件充分性判断规则</h3>
      <ul class="ds-rule-list">
        <li v-for="(r, i) in DS_RULES" :key="r.key">
          <b>{{ r.key }}</b>
          <span>{{ COND_OPTIONS[i] }}</span>
        </li>
      </ul>
      <p class="ds-rule-note">先单独看（1）和（2），单独都不充分才联合；推出与结论相反的结果不算充分。</p>
    </article>

    <article class="card method-block">
      <div class="method-block-head">
        <span class="method-step-no">01</span>
        <div>
          <p class="eyebrow">看到什么，就知道是这类</p>
          <h2>识别信号</h2>
        </div>
      </div>
      <ul class="method-bullets">
        <li v-for="s in method.signal" :key="s">{{ s }}</li>
      </ul>
    </article>

    <article class="card method-block">
      <div class="method-block-head">
        <span class="method-step-no">02</span>
        <div>
          <p class="eyebrow">固定动作，照着走</p>
          <h2>解题步骤</h2>
        </div>
      </div>
      <ol class="method-steps">
        <li v-for="(s, i) in method.steps" :key="s.name">
          <span class="method-step-dot">{{ i + 1 }}</span>
          <div>
            <strong>{{ s.name }}</strong>
            <p>{{ s.text }}</p>
          </div>
        </li>
      </ol>
    </article>

    <article class="card method-block rules-block">
      <div class="method-block-head">
        <span class="method-step-no">03</span>
        <div>
          <p class="eyebrow">记不住就回来看这里</p>
          <h2>规则 / 公式</h2>
        </div>
      </div>
      <ul class="method-formula-list">
        <li v-for="r in method.rules" :key="r">{{ r }}</li>
      </ul>
    </article>

    <article class="card method-block traps-block">
      <div class="method-block-head">
        <span class="method-step-no">04</span>
        <div>
          <p class="eyebrow">出题人爱在这里设坑</p>
          <h2>易错点</h2>
        </div>
      </div>
      <ul class="method-trap-list">
        <li v-for="t in method.traps" :key="t">
          <AppIcon name="alert" :size="16" />
          <span>{{ t }}</span>
        </li>
      </ul>
    </article>

    <article class="card method-block example-block">
      <div class="method-block-head">
        <span class="method-step-no">05</span>
        <div>
          <p class="eyebrow">按上面的步骤走一遍</p>
          <h2>完整例题</h2>
        </div>
      </div>
      <p class="method-example-stem">{{ method.example.stem }}</p>
      <ol class="method-example-steps">
        <li v-for="(s, i) in method.example.steps" :key="i">
          <span>{{ i + 1 }}</span>
          <p>{{ s }}</p>
        </li>
      </ol>
      <div class="method-example-answer">
        <span>答案</span>
        <strong>{{ method.example.answer }}</strong>
      </div>
      <p class="method-covers-line">这张方法卡对应题型：<b>{{ method.covers.join('、') }}</b></p>
    </article>

    <div class="sticky-actions">
      <button class="btn btn-soft" @click="backToMethods"><AppIcon name="back" :size="16" /> 方法列表</button>
      <button class="btn btn-primary" @click="practice"><AppIcon name="practice" :size="16" /> 练这个题型 · {{ total }} 题</button>
    </div>
  </section>

  <div v-else class="empty card">
    <div class="empty-icon"><AppIcon name="alert" :size="30" /></div>
    <h3>没有找到这张方法卡</h3>
    <p>可能是链接不完整，或者方法卡已经更新了。</p>
    <button class="btn btn-primary" @click="navigate('/methods')">回到方法课</button>
  </div>
</template>
