<script setup lang="ts">
import { computed, ref } from 'vue'
import type { FigSpec } from '../lib/types'

const props = defineProps<{ spec: FigSpec }>()

const sel = ref(-1)
const step = ref(-1)

const steps = computed(() => props.spec.steps || [])
const hl = computed(() => new Set(steps.value[step.value]?.i || []))
const hasHl = computed(() => hl.value.size > 0)

const selDetail = computed(() => {
  const s = props.spec
  if (sel.value < 0) return ''
  if (s.type === 'ledger') {
    const it = (s.items || [])[sel.value]
    return it ? it.detail || `${it.label}：${it.sub}` : ''
  }
  const r = (s.rows || [])[sel.value]
  return r ? r.detail || `${r.from} → ${r.to}：${r.label}${r.sub ? '；' + r.sub : ''}` : ''
})

function pick(i: number) {
  sel.value = sel.value === i ? -1 : i
}
function next() {
  if (step.value < steps.value.length - 1) step.value++
}
function prev() {
  if (step.value > 0) step.value--
}
function reset() {
  step.value = -1
}

const matrixH = computed(() => 110 + (props.spec.rows?.length || 0) * 52 + (props.spec.notes?.length || 0) * 22)

const axis = computed(() => {
  const s = props.spec
  if (s.type !== 'axis') return null
  const X = (pct: number) => 40 + (pct / 100) * 640
  return {
    zones: (s.zones || []).map((z) => ({
      x: X(z.from),
      w: X(z.to) - X(z.from),
      label: z.label,
      color: z.color,
    })),
    dots: (s.dots || []).map((d) => ({ x: X(d.pct), label: d.label })),
    ticks: (s.ticks || [0, 20, 50, 100]).map((t) => ({ x: X(t), label: t + '%' })),
  }
})
</script>

<template>
  <div class="figwrap">
    <svg
      v-if="spec.type === 'axis' && axis"
      viewBox="0 0 720 292"
      font-family="system-ui,-apple-system,'PingFang SC','Microsoft YaHei',sans-serif"
    >
      <text x="24" y="26" class="ft" font-weight="700">{{ spec.title }}</text>
      <text x="24" y="48" class="fs">{{ spec.subtitle }}</text>

      <rect
        v-for="(z, i) in axis.zones"
        :key="i"
        class="fzone"
        :style="{ animationDelay: i * 90 + 'ms' }"
        :x="z.x"
        y="78"
        :width="z.w"
        height="46"
        rx="6"
        :fill="z.color"
        opacity="0.16"
      />
      <text
        v-for="(z, i) in axis.zones"
        :key="'l' + i"
        class="ft fzone-t"
        :style="{ animationDelay: i * 90 + 120 + 'ms' }"
        :x="z.x + z.w / 2"
        y="106"
        text-anchor="middle"
      >
        {{ z.label }}
      </text>

      <line class="faxis" x1="40" y1="146" x2="680" y2="146" />
      <g v-for="(t, i) in axis.ticks" :key="'t' + i">
        <line class="ftick" :x1="t.x" y1="140" :x2="t.x" y2="152" />
        <text :x="t.x" y="170" class="fs" text-anchor="middle">{{ t.label }}</text>
      </g>

      <g v-for="(d, i) in axis.dots" :key="'d' + i">
        <circle :cx="d.x" cy="200" r="4.5" class="fdot" :style="{ animationDelay: 300 + i * 120 + 'ms' }" />
        <text :x="d.x" y="222" class="fdot-t" text-anchor="middle">{{ d.label }}</text>
      </g>

      <text v-for="(n, i) in spec.notes || []" :key="'n' + i" x="40" :y="256 + i * 20" class="fs">{{ n }}</text>
    </svg>

    <svg
      v-else-if="spec.type === 'ledger'"
      viewBox="0 0 720 300"
      font-family="system-ui,-apple-system,'PingFang SC','Microsoft YaHei',sans-serif"
    >
      <text x="24" y="28" class="ft" font-weight="700">{{ spec.title }}</text>
      <text x="24" y="50" class="fs">{{ spec.subtitle }}</text>

      <rect x="270" y="70" width="180" height="44" rx="10" class="fcore" />
      <text x="360" y="97" class="fcore-t" text-anchor="middle">{{ spec.center }}</text>

      <g
        v-for="(it, i) in spec.items || []"
        :key="i"
        class="hnode"
        :class="{ sel: sel === i, hl: hasHl && hl.has(i), dim: hasHl && !hl.has(i) }"
        @click="pick(i)"
      >
        <rect :x="40 + i * 165" y="156" width="150" height="64" rx="8" class="fbox" />
        <text :x="115 + i * 165" y="180" class="ft" text-anchor="middle">{{ it.label }}</text>
        <text :x="115 + i * 165" y="200" class="fs" text-anchor="middle">{{ it.sub }}</text>
        <line class="fline" :x1="360" y1="114" :x2="115 + i * 165" y2="156" />
      </g>

      <text v-for="(n, i) in spec.notes || []" :key="'n' + i" x="40" :y="256 + i * 20" class="fs">{{ n }}</text>
    </svg>

    <svg
      v-else
      :viewBox="`0 0 720 ${matrixH}`"
      font-family="system-ui,-apple-system,'PingFang SC','Microsoft YaHei',sans-serif"
    >
      <text x="24" y="28" class="ft" font-weight="700">{{ spec.title }}</text>
      <text x="24" y="50" class="fs">{{ spec.subtitle }}</text>
      <g
        v-for="(r, i) in spec.rows || []"
        :key="i"
        class="hnode"
        :class="{ sel: sel === i, hl: hasHl && hl.has(i), dim: hasHl && !hl.has(i) }"
        @click="pick(i)"
      >
        <rect x="40" :y="70 + i * 52" width="140" height="36" rx="8" class="fbox" />
        <text x="110" :y="93 + i * 52" class="ft" text-anchor="middle">{{ r.from }}</text>
        <text x="196" :y="93 + i * 52" class="fs">→</text>
        <rect x="214" :y="70 + i * 52" width="140" height="36" rx="8" class="fbox" />
        <text x="284" :y="93 + i * 52" class="ft" text-anchor="middle">{{ r.to }}</text>
        <text x="372" :y="88 + i * 52" class="fs">{{ r.label }}</text>
        <text x="372" :y="104 + i * 52" class="fs2">{{ r.sub }}</text>
      </g>
      <text
        v-for="(n, i) in spec.notes || []"
        :key="'n' + i"
        x="40"
        :y="110 + (spec.rows?.length || 0) * 52 + 16 + i * 22"
        class="fs"
      >
        {{ n }}
      </text>
    </svg>

    <div v-if="steps.length" class="dg-bar">
      <button class="dg-btn" :disabled="step <= 0" @click="prev">上一步</button>
      <div class="dg-txt">
        <b v-if="step >= 0">{{ step + 1 }}/{{ steps.length }}</b>{{ step >= 0 ? ' ' + steps[step].t : '点「走一步」按顺序看一遍' }}
      </div>
      <button v-if="step < steps.length - 1" class="dg-btn primary" @click="next">走一步</button>
      <button v-else class="dg-btn" @click="reset">重播</button>
    </div>

    <div v-if="selDetail" class="dg-detail">{{ selDetail }}</div>
    <div v-else-if="!steps.length" class="dg-hint">点图里的方块看说明</div>
  </div>
</template>

<style scoped>
.figwrap { display: block; }
svg { width: 100%; height: auto; display: block; cursor: default; }
.ft { fill: #17191d; font-size: 14px; }
.fs { fill: #6b7280; font-size: 12px; }
.fs2 { fill: #6b7280; font-size: 11px; }
.faxis { stroke: #9aa3b2; stroke-width: 1.5; }
.ftick { stroke: #9aa3b2; stroke-width: 1.2; }
.fdot { fill: #4f46e5; }
.fdot-t { fill: #4f46e5; font-size: 12px; font-weight: 700; }
.fbox { fill: #eef0ff; stroke: #4f46e5; stroke-width: 1; transition: fill 0.2s, stroke-width 0.2s; }
.fcore { fill: #4f46e5; }
.fcore-t { fill: #fff; font-size: 15px; font-weight: 700; }
.fline { stroke: #4f46e5; stroke-width: 1.2; opacity: 0.5; stroke-dasharray: 320; animation: draw 0.55s ease-out both; }
.hnode { cursor: pointer; }
.hnode.dim { opacity: 0.32; }
.hnode:hover .fbox { fill: #e3e6ff; }
.hnode.sel .fbox { stroke-width: 2.4; fill: #dfe3ff; }
.hnode.hl .fbox { stroke-width: 2.6; animation: pulse 1.1s ease-in-out infinite; }
.fzone, .fzone-t { animation: rise 0.4s ease-out both; }
.fdot { animation: rise 0.4s ease-out both; }
@keyframes draw { from { stroke-dashoffset: 320; } to { stroke-dashoffset: 0; } }
@keyframes rise { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
@keyframes pulse { 0%, 100% { fill: #dfe3ff; } 50% { fill: #c9d0ff; } }

.dg-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  padding: 8px 10px;
  border-radius: 10px;
  background: var(--panel-2);
  font-size: 12.5px;
  color: var(--sub);
}
.dg-txt { flex: 1; line-height: 1.5; }
.dg-txt b { color: var(--accent); margin-right: 4px; }
.dg-btn {
  flex: none;
  border: 0;
  background: var(--panel);
  color: var(--text);
  border-radius: 8px;
  padding: 5px 10px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.dg-btn.primary { background: var(--accent); color: #fff; }
.dg-btn:disabled { opacity: 0.4; }
.dg-detail { margin-top: 8px; padding: 9px 11px; border-radius: 10px; background: var(--accent-soft); color: var(--text); font-size: 13px; line-height: 1.6; }
.dg-hint { margin-top: 6px; font-size: 11.5px; color: var(--sub); }

@media (prefers-color-scheme: dark) {
  .ft { fill: #e8eaee; }
  .fs, .fs2 { fill: #98a1ae; }
  .faxis, .ftick { stroke: #5b6472; }
  .fdot { fill: #8b8cf7; }
  .fdot-t { fill: #8b8cf7; }
  .fbox { fill: #232449; stroke: #8b8cf7; }
  .fcore { fill: #8b8cf7; }
  .fcore-t { fill: #12141a; }
  .fline { stroke: #8b8cf7; }
  .hnode:hover .fbox { fill: #2b2d5a; }
  .hnode.sel .fbox { fill: #2f3268; }
  @keyframes pulse { 0%, 100% { fill: #2f3268; } 50% { fill: #3b3f7d; } }
}
</style>
