<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Quiz } from '../lib/types'
import { record } from '../lib/store'

const props = defineProps<{ q: Quiz; qid: string; cardId: string; no?: number }>()
const emit = defineEmits<{ (e: 'done', ok: boolean): void }>()

const picked = ref('')
const multiSel = ref<string[]>([])
const judged = ref<boolean | null>(null)
const revealed = ref(false)

const level = computed(() => props.q.level || '')
const isEntry = computed(() => props.q.type === 'entry')
const isMulti = computed(() => props.q.type === 'multi')
const isLetter = computed(() => props.q.type === 'single' || props.q.type === 'multi')
const options = computed<string[]>(() => {
  if (props.q.options && props.q.options.length) return props.q.options
  return props.q.type === 'judge' ? ['对', '错'] : []
})
function normalize(s: string) {
  return s.replace(/[^A-Fa-f]/g, '').toUpperCase().split('').sort().join('')
}
const answerKey = computed(() => {
  if (props.q.type === 'multi') return normalize(props.q.answer)
  return isLetter.value ? props.q.answer.trim().toUpperCase() : props.q.answer.trim()
})
const answerText = computed(() => {
  if (isMulti.value) return answerKey.value.split('').join('')
  return props.q.answer.trim()
})

function keyOf(i: number) {
  return isLetter.value ? 'ABCDEF'[i] : options.value[i]
}
function cls(i: number) {
  const k = keyOf(i)
  if (judged.value === null) {
    return isMulti.value ? { sel: multiSel.value.includes(k) } : { sel: picked.value === k }
  }
  if (isMulti.value) {
    const inAns = answerKey.value.includes(k)
    const inSel = multiSel.value.includes(k)
    if (inAns && inSel) return { ok: true }
    if (!inAns && inSel) return { bad: true }
    if (inAns && !inSel) return { miss: true }
    return {}
  }
  if (k === answerKey.value) return { ok: true }
  if (k === picked.value) return { bad: true }
  return {}
}
function tap(i: number) {
  if (judged.value !== null) return
  const k = keyOf(i)
  if (isMulti.value) {
    const at = multiSel.value.indexOf(k)
    if (at >= 0) multiSel.value.splice(at, 1)
    else multiSel.value.push(k)
    return
  }
  picked.value = k
  judged.value = k === answerKey.value
  record(props.qid, props.cardId, judged.value)
  emit('done', judged.value)
}
function submitMulti() {
  if (judged.value !== null || !multiSel.value.length) return
  judged.value = normalize(multiSel.value.join('')) === answerKey.value
  record(props.qid, props.cardId, judged.value)
  emit('done', judged.value)
}
function selfCheck(ok: boolean) {
  if (judged.value !== null) return
  judged.value = ok
  record(props.qid, props.cardId, ok)
  emit('done', ok)
}
</script>

<template>
  <div class="q">
    <div v-if="q.source || level" class="q-src">
      <span v-if="level" class="lv" :class="'lv-' + level">{{ level }}</span>
      {{ q.source }}
    </div>
    <div class="q-stem">
      <span v-if="no" class="qn">{{ no }}.</span>{{ q.stem }}
    </div>

    <template v-if="isEntry">
      <button v-if="!revealed" class="btn ghost block" @click="revealed = true">写好了，对答案</button>
      <template v-else>
        <div class="entry">
          <span v-for="(l, i) in q.answer.split('\\n')" :key="i" class="line">{{ l }}</span>
        </div>
        <div v-if="judged === null" class="self-check">
          <button class="btn" style="flex: 1" @click="selfCheck(false)">写错了</button>
          <button class="btn primary" style="flex: 1" @click="selfCheck(true)">写对了</button>
        </div>
      </template>
    </template>

    <div v-else class="opts">
      <button
        v-for="(o, i) in options"
        :key="i"
        class="opt"
        :class="cls(i)"
        :disabled="judged !== null"
        @click="tap(i)"
      >
        <span class="k">{{ isLetter ? 'ABCDEF'[i] : o === '对' ? '√' : '×' }}</span>
        <span>{{ o }}</span>
      </button>
      <button
        v-if="isMulti && judged === null"
        class="btn primary block"
        :disabled="!multiSel.length"
        style="margin-top: 10px"
        @click="submitMulti"
      >
        提交（多选）{{ multiSel.length ? '　已选 ' + multiSel.slice().sort().join('') : '' }}
      </button>
    </div>

    <template v-if="judged !== null">
      <div class="verdict" :class="judged ? 'ok' : 'bad'">
        {{ judged ? '✓ 答对了' : '✗ 答错了，已进错题本' }}
        <span v-if="isMulti" class="tiny" style="font-weight: 400">　正确答案 {{ answerText }}</span>
      </div>
      <div class="explain"><b>解析　</b>{{ q.explain }}</div>
    </template>
  </div>
</template>
