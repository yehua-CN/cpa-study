<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import type { Chapter } from '../lib/types'
import { state } from '../lib/store'
import { navigate } from '../lib/router'
import { wrongList } from '../lib/store'

const props = defineProps<{ chapters: Chapter[] }>()

type Kind = 'root' | 'chapter' | 'section' | 'card'

interface T {
  id: string
  kind: Kind
  label: string
  sub?: string
  cardId?: string
  depth: number
  kids: T[]
}

const collapsed = ref<Record<string, boolean>>({})
const zoom = ref(1)
const scrollEl = ref<HTMLElement>()

// 初始展开到“节”，点节点再看下面的卡，手机上不至于一屏塞爆
const initCollapsed: Record<string, boolean> = {}
for (const ch of props.chapters) ch.sections.forEach((_, si) => (initCollapsed[ch.id + '/s' + si] = true))
collapsed.value = initCollapsed

const W = [140, 164, 148, 204]
const GAPX = 46
const GAPY = 10

function hOf(k: Kind) {
  return k === 'card' ? 46 : k === 'root' ? 44 : 40
}

const tree = computed<T>(() => {
  const root: T = { id: 'root', kind: 'root', label: 'CPA 会计', depth: 0, kids: [] }
  for (const ch of props.chapters) {
    const cn: T = { id: ch.id, kind: 'chapter', label: ch.title, sub: ch.cards.length + ' 卡', depth: 1, kids: [] }
    ch.sections.forEach((sec, si) => {
      const sn: T = {
        id: ch.id + '/s' + si,
        kind: 'section',
        label: sec.name.replace(/^第[一二三四五六七八九十]+节\s*/, ''),
        sub: sec.cards.length + '',
        depth: 2,
        kids: [],
      }
      for (const c of sec.cards) {
        sn.kids.push({ id: 'c/' + c.id, kind: 'card', label: c.title, cardId: c.id, depth: 3, kids: [] })
      }
      cn.kids.push(sn)
    })
    root.kids.push(cn)
  }
  return root
})

interface Placed extends T {
  x: number
  y: number
  w: number
  h: number
}

const placed = computed<Placed[]>(() => {
  const out: Placed[] = []
  const closed = collapsed.value

  function measure(n: T): number {
    const h = hOf(n.kind)
    if (closed[n.id] || !n.kids.length) return h
    const hs = n.kids.map(measure)
    return Math.max(h, hs.reduce((a, b) => a + b, 0) + (hs.length - 1) * GAPY)
  }

  function place(n: T, x: number, top: number) {
    const h = hOf(n.kind)
    out.push({ ...n, x, y: top, w: W[n.depth], h })
    if (closed[n.id] || !n.kids.length) return
    let cy = top
    for (const k of n.kids) {
      const kh = measure(k)
      place(k, x + W[n.depth] + GAPX, cy)
      cy += kh + GAPY
    }
  }

  place(tree.value, 16, 12)
  return out
})

const size = computed(() => {
  const maxX = Math.max(...placed.value.map((n) => n.x + n.w))
  const maxY = Math.max(...placed.value.map((n) => n.y + n.h))
  return { w: maxX + 20, h: maxY + 16 }
})

const byId = computed(() => new Map(placed.value.map((n) => [n.id, n])))

const edges = computed(() => {
  const arr: { d: string }[] = []
  for (const n of placed.value) {
    if (collapsed.value[n.id]) continue
    for (const k of n.kids) {
      const c = byId.value.get(k.id)
      if (!c) continue
      const x1 = n.x + n.w
      const y1 = n.y + n.h / 2
      const x2 = c.x
      const y2 = c.y + c.h / 2
      const dx = Math.max(24, (x2 - x1) * 0.55)
      arr.push({ d: `M${x1} ${y1} C${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}` })
    }
  }
  return arr
})

const wrongIds = computed(() => new Set(wrongList().map((w) => w.cardId)))
function learned(cardId?: string) {
  return !!cardId && !!state.learned[cardId]
}

const pendingScroll = ref(0)

function onNode(n: Placed) {
  if (n.kind === 'card' && n.cardId) {
    navigate('/card/' + n.cardId)
    return
  }
  if (!n.kids.length) return
  // collapsed[id] 为 true 表示已收起；取反后写回，等于在收起/展开之间切换
  const stillCollapsed = !collapsed.value[n.id]
  collapsed.value[n.id] = stillCollapsed
  if (!stillCollapsed) pendingScroll.value = (n.x + n.w + 10) * zoom.value
}

// 展开后把子节点滑进视野，手机上不用自己找
const raf = () => new Promise<number>((r) => requestAnimationFrame(r))
watch(placed, async () => {
  const target = pendingScroll.value
  pendingScroll.value = 0
  if (!target) return
  await nextTick()
  await raf()
  await raf()
  const el = scrollEl.value
  if (!el) return
  el.scrollLeft = Math.max(0, Math.min(target, el.scrollWidth - el.clientWidth))
})

function expandAll() {
  collapsed.value = {}
}
function foldAll() {
  const m: Record<string, boolean> = {}
  for (const n of placed.value) if (n.kind === 'section' || n.kind === 'chapter') m[n.id] = true
  collapsed.value = m
}

function zoomBy(d: number) {
  zoom.value = Math.min(1.4, Math.max(0.6, Math.round((zoom.value + d) * 10) / 10))
}

onMounted(() => {
  const w = scrollEl.value?.clientWidth || 460
  const fit = (w - 18) / Math.max(1, size.value.w)
  zoom.value = Math.max(0.55, Math.min(1, Math.round(fit * 100) / 100))
})
</script>

<template>
  <div class="dg">
    <div class="dg-tools">
      <button class="tiny" @click="expandAll">展开</button>
      <button class="tiny" @click="foldAll">收起</button>
      <span style="flex: 1" />
      <button class="tiny" @click="zoomBy(-0.15)">−</button>
      <span class="tiny" style="width: 34px; text-align: center">{{ Math.round(zoom * 100) }}%</span>
      <button class="tiny" @click="zoomBy(0.15)">＋</button>
    </div>

    <div ref="scrollEl" class="dg-scroll">
      <div class="dg-canvas" :style="{ width: size.w + 'px', height: size.h + 'px', zoom }">
        <svg class="dg-lines" :width="size.w" :height="size.h" :viewBox="`0 0 ${size.w} ${size.h}`">
          <path v-for="(e, i) in edges" :key="i" :d="e.d" fill="none" stroke="var(--line)" stroke-width="1.4" />
        </svg>
        <button
          v-for="n in placed"
          :key="n.id"
          class="dg-node"
          :class="[n.kind, { learned: learned(n.cardId), wrong: n.cardId && wrongIds.has(n.cardId) }]"
          :style="{ left: n.x + 'px', top: n.y + 'px', width: n.w + 'px', height: n.h + 'px' }"
          @click="onNode(n)"
        >
          <span v-if="n.kind !== 'card'" class="dg-caret">{{ collapsed[n.id] ? '▸' : '▾' }}</span>
          <span class="dg-t">{{ n.label }}</span>
          <span v-if="n.kind === 'card'" class="dg-dot" />
          <span v-else-if="n.sub" class="dg-sub">{{ n.sub }}</span>
        </button>
      </div>
    </div>
    <div class="dg-hint">点带 ▾ 的节点收起/展开，点卡片进卡；左右上下拖动看全图</div>
  </div>
</template>
