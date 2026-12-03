<script setup>
import { computed, ref } from 'vue'
import { copyText, formatTime, leadingZeros, relativeTime, shortHash } from '../utils/format'

const props = defineProps({
  block: { type: Object, required: true },
  index: { type: Number, required: true },
  result: { type: Object, default: null },
  difficulty: { type: Number, default: null },
})

const copied = ref('')
const zeros = computed(() => leadingZeros(props.block.hash))
// 只有创世块（hash 为硬编码常量）才是「信任锚点」；普通区块照常校验
const isAnchor = computed(() => props.result?.anchor === true)

const status = computed(() => {
  if (!props.result) return { key: 'pending', text: '校验中' }
  if (props.result.anchor) return { key: 'anchor', text: '创世区块 · 信任锚点' }
  if (props.result.valid) return { key: 'ok', text: '哈希自洽 · 链接正确' }
  if (!props.result.hashOk) return { key: 'bad', text: '哈希被篡改' }
  if (!props.result.linkOk) return { key: 'bad', text: '前后链接断裂' }
  return { key: 'warn', text: '难度不足' }
})

async function copy(value, tag) {
  const ok = await copyText(value)
  if (!ok) return
  copied.value = tag
  setTimeout(() => {
    if (copied.value === tag) copied.value = ''
  }, 1400)
}
</script>

<template>
  <article class="block" :class="[`is-${status.key}`, { genesis: isAnchor }]">
    <div class="rail">
      <span class="node">{{ block.index }}</span>
      <span class="line" aria-hidden="true"></span>
    </div>

    <div class="card">
      <header class="card-head">
        <div class="title">
          <span class="tag">{{ isAnchor ? '创世区块' : `区块 #${block.index}` }}</span>
          <span class="time" :title="formatTime(block.timestamp)">{{ relativeTime(block.timestamp) }}</span>
        </div>
        <div class="badges">
          <span class="badge diff" title="哈希前导 0 的个数 / 当前难度">
            {{ difficulty === null ? zeros + ' 个前导 0' : zeros + ' / ' + difficulty + ' 个前导 0' }}
          </span>
          <span class="badge" :class="status.key">{{ status.text }}</span>
        </div>
      </header>

      <div class="payload">
        <span class="payload-label">data</span>
        <p class="payload-value">{{ block.data }}</p>
      </div>

      <dl class="meta">
        <div class="row">
          <dt>hash</dt>
          <dd class="hash">
            <code>{{ shortHash(block.hash) }}</code>
            <button class="mini" type="button" @click="copy(block.hash, 'h')">
              {{ copied === 'h' ? '已复制' : '复制' }}
            </button>
          </dd>
        </div>
        <div class="row">
          <dt>prevHash</dt>
          <dd class="hash">
            <code>{{ shortHash(block.previousHash) }}</code>
            <button class="mini" type="button" @click="copy(block.previousHash, 'p')">
              {{ copied === 'p' ? '已复制' : '复制' }}
            </button>
          </dd>
        </div>
        <div class="row">
          <dt>nonce</dt>
          <dd><code>{{ block.nonce }}</code></dd>
        </div>
        <div class="row">
          <dt>time</dt>
          <dd class="time-cell">
            <code>{{ formatTime(block.timestamp) }}</code>
            <span class="ts">{{ block.timestamp }}</span>
          </dd>
        </div>
      </dl>
    </div>
  </article>
</template>

<style scoped>
.block {
  display: grid;
  grid-template-columns: 40px 1fr;
  gap: 12px;
}

.rail {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.node {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  font: 600 13px/1 var(--font-mono);
  color: var(--ink);
  background: var(--surface-2);
  border: 1px solid var(--line-strong);
  z-index: 1;
}

.block.is-ok .node {
  border-color: rgba(76, 201, 160, 0.55);
  color: var(--ok);
}

.block.is-bad .node {
  border-color: rgba(229, 83, 75, 0.6);
  color: var(--bad);
}

.block.genesis .node {
  background: var(--accent-soft);
  border-color: rgba(240, 180, 41, 0.5);
  color: var(--accent);
}

.line {
  flex: 1;
  width: 1px;
  min-height: 18px;
  margin-top: 6px;
  background: linear-gradient(to bottom, var(--line-strong), transparent);
}

.block:last-child .line {
  background: var(--line);
}

.card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 16px 18px 14px;
  margin-bottom: 10px;
  transition: border-color 0.2s ease, transform 0.2s ease;
}

.card:hover {
  border-color: var(--line-strong);
  transform: translateY(-1px);
}

.block.is-bad .card {
  border-color: rgba(229, 83, 75, 0.4);
}

.card-head {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  justify-content: space-between;
}

.title {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.tag {
  font: 600 14px/1 var(--font-sans);
  color: var(--ink);
}

.genesis .tag {
  color: var(--accent);
}

.time {
  font-size: 12px;
  color: var(--ink-dim);
}

.badges {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.badge {
  font-size: 11px;
  padding: 3px 8px;
  border-radius: 999px;
  border: 1px solid var(--line-strong);
  color: var(--ink-dim);
  white-space: nowrap;
}

.badge.diff {
  font-family: var(--font-mono);
  color: var(--ink-soft);
}

.badge.ok {
  color: var(--ok);
  border-color: rgba(76, 201, 160, 0.35);
  background: rgba(76, 201, 160, 0.09);
}

.badge.bad {
  color: var(--bad);
  border-color: rgba(229, 83, 75, 0.4);
  background: rgba(229, 83, 75, 0.1);
}

.badge.warn {
  color: var(--warn);
  border-color: rgba(240, 180, 41, 0.4);
  background: rgba(240, 180, 41, 0.1);
}

.badge.pending {
  color: var(--ink-dim);
}

.badge.anchor {
  color: var(--accent);
  border-color: rgba(240, 180, 41, 0.32);
  background: var(--accent-soft);
}

.payload {
  margin: 12px 0 10px;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px dashed var(--line-strong);
}

.payload-label {
  font: 500 10px/1 var(--font-mono);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ink-faint);
}

.payload-value {
  margin: 6px 0 0;
  font-size: 15px;
  line-height: 1.5;
  color: var(--ink);
  word-break: break-word;
}

.meta {
  margin: 0;
  display: grid;
  gap: 7px;
}

.row {
  display: grid;
  grid-template-columns: 74px minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  min-width: 0;
}

dt {
  font: 500 10px/1 var(--font-mono);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--ink-faint);
  flex: none;
}

dd {
  margin: 0;
  min-width: 0;
  justify-self: start;
}

code {
  font: 12px/1.5 var(--font-mono);
  color: var(--ink-soft);
  word-break: break-all;
}

.hash {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
}

.time-cell {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex-wrap: wrap;
}

.ts {
  font: 10px/1.5 var(--font-mono);
  color: var(--ink-faint);
}

.mini {
  flex: none;
  font-size: 10px;
  padding: 2px 7px;
  border-radius: 6px;
  border: 1px solid var(--line-strong);
  background: transparent;
  color: var(--ink-dim);
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease;
}

.mini:hover {
  color: var(--accent);
  border-color: rgba(240, 180, 41, 0.45);
}

@media (max-width: 640px) {
  .block {
    grid-template-columns: 30px 1fr;
    gap: 8px;
  }
  .node {
    width: 28px;
    height: 28px;
    border-radius: 8px;
    font-size: 12px;
  }
  .card {
    padding: 13px 13px 11px;
  }
  .row {
    grid-template-columns: 62px minmax(0, 1fr);
    gap: 8px;
  }
}
</style>
