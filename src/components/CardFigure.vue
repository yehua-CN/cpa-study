<script setup lang="ts">
import { computed } from 'vue'
import type { FigSpec } from '../lib/types'

const props = defineProps<{ spec: FigSpec }>()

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
      :x="z.x + z.w / 2"
      y="106"
      class="ft"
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
      <circle :cx="d.x" cy="200" r="4.5" class="fdot" />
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

    <g v-for="(it, i) in spec.items || []" :key="i">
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
    <g v-for="(r, i) in spec.rows || []" :key="i">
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
</template>

<style scoped>
.ft { fill: #17191d; font-size: 14px; }
.fs { fill: #6b7280; font-size: 12px; }
.fs2 { fill: #6b7280; font-size: 11px; }
.faxis { stroke: #9aa3b2; stroke-width: 1.5; }
.ftick { stroke: #9aa3b2; stroke-width: 1.2; }
.fdot { fill: #4f46e5; }
.fdot-t { fill: #4f46e5; font-size: 12px; font-weight: 700; }
.fbox { fill: #eef0ff; stroke: #4f46e5; stroke-width: 1; }
.fcore { fill: #4f46e5; }
.fcore-t { fill: #fff; font-size: 15px; font-weight: 700; }
.fline { stroke: #4f46e5; stroke-width: 1.2; opacity: 0.5; }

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
}
</style>
