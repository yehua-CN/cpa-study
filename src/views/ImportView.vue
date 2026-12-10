<script setup lang="ts">
import { computed, ref } from 'vue'
import { addQuestions, bank, clearBank, parseBank, removeQuestion, SAMPLE } from '../lib/bank'
import { navigate } from '../lib/router'

const text = ref('')
const parsed = ref<ReturnType<typeof parseBank> | null>(null)
const saved = ref(0)

function doParse() {
  parsed.value = parseBank(text.value)
  saved.value = 0
}
function save() {
  if (!parsed.value) return
  addQuestions(parsed.value.list)
  saved.value = parsed.value.list.length
  parsed.value = { list: [], errors: [] }
  text.value = ''
}
function download() {
  const data = JSON.stringify({ chapter: '手动导入', questions: bank.list }, null, 2)
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
  a.download = '题库-导入.json'
  a.click()
  URL.revokeObjectURL(a.href)
}
function fillSample() {
  text.value = SAMPLE
}
const typeLabel: Record<string, string> = { single: '单选', multi: '多选', judge: '判断', entry: '主观' }
const count = computed(() => parsed.value?.list.length || 0)
</script>

<template>
  <div class="panel">
    <div class="h1" style="margin: 0 0 4px">导入题目</div>
    <div class="sub">
      从刷题软件里复制题目文本，粘到下面，解析后存入本机，自测会直接用。题与题之间空一行，格式：
      <code>【题干】…</code> / <code>A. …</code> / <code>【答案】A</code> / <code>【解析】…</code> / <code>难度：提高</code>
    </div>
    <div class="row" style="gap: 8px; margin-top: 10px">
      <button class="btn ghost" style="flex: 1; height: 36px" @click="fillSample">填个示例</button>
      <button class="btn ghost" style="flex: 1; height: 36px" @click="text = ''">清空输入</button>
    </div>
  </div>

  <textarea
    v-model="text"
    class="ta"
    rows="10"
    placeholder="【题干】甲公司……（多行题干没关系）
A. 选项一
B. 选项二
【答案】B
【解析】第一步……第二步……
难度：提高"
  />

  <div class="row" style="gap: 10px; margin-top: 10px">
    <button class="btn" style="flex: 1; height: 44px" @click="doParse">解析预览</button>
    <button class="btn primary" style="flex: 1; height: 44px" :disabled="!count" @click="save">
      存入本机{{ count ? `（${count}）` : '' }}
    </button>
  </div>

  <div v-if="saved" class="answer" style="margin-top: 10px">已存入 {{ saved }} 道，去「自测 → 真题题库」就能刷到。</div>

  <section v-if="parsed" class="block">
    <div class="block-title">解析结果　<span class="tiny">{{ count }} 道</span></div>
    <div v-if="parsed.errors.length" class="panel" style="border-left: 3px solid var(--bad); padding: 10px 12px">
      <div class="tiny" style="color: var(--bad)">有 {{ parsed.errors.length }} 段没解析成功：</div>
      <div v-for="(e, i) in parsed.errors" :key="i" class="tiny">{{ e }}</div>
    </div>
    <div v-for="(q, i) in parsed.list.slice(0, 6)" :key="q.id" class="ex ex-open" style="margin-top: 8px">
      <div class="ex-head">
        <span class="kind">{{ typeLabel[q.type] }}</span>
        <span class="ex-stem">{{ q.stem }}</span>
      </div>
      <div class="body">
        <div v-for="(o, j) in q.options || []" :key="j" class="tiny">{{ 'ABCDEFG'[j] }}. {{ o }}</div>
        <div class="answer" style="margin-top: 6px"><span class="a-t">答案</span>{{ q.answer }}</div>
      </div>
    </div>
    <div v-if="parsed.list.length > 6" class="tiny">… 还有 {{ parsed.list.length - 6 }} 道没展开</div>
  </section>

  <section class="block">
    <div class="block-title">本机题库　<span class="tiny">{{ bank.list.length }} 道</span></div>
    <div v-if="!bank.list.length" class="tiny">还没有导入过题目。</div>
    <div v-else class="panel" style="padding: 2px 14px">
      <div v-for="q in bank.list" :key="q.id" class="list-row">
        <div class="grow">
          <div class="t">{{ q.stem }}</div>
          <div class="meta"><span class="chip">{{ typeLabel[q.type] }}</span><span class="chip">{{ q.answer }}</span></div>
        </div>
        <button class="icon-btn" aria-label="删除" @click="removeQuestion(q.id)">✕</button>
      </div>
    </div>
    <div class="row" style="gap: 10px; margin-top: 12px">
      <button class="btn ghost" style="flex: 1; height: 40px" :disabled="!bank.list.length" @click="download">
        导出 JSON
      </button>
      <button class="btn ghost" style="flex: 1; height: 40px" :disabled="!bank.list.length" @click="clearBank">
        清空题库
      </button>
    </div>
    <div class="tiny" style="margin-top: 8px">
      导入的题目只存在本机；导出 JSON 发给我，可以帮你整理成正式题库（带难度和步骤）。
    </div>
  </section>

  <button class="btn primary block" style="height: 46px; margin-top: 16px" @click="navigate('/quiz?mode=exam')">
    去刷题库
  </button>
</template>
