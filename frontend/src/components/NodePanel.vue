<script setup>
import { computed } from 'vue'

const props = defineProps({
  info: { type: Object, default: null },
  peers: { type: Array, default: () => [] },
  connected: { type: Boolean, default: false },
  port: { type: Number, default: 3001 },
})

const p2pPort = computed(() => (props.info?.p2pPort ? props.info.p2pPort : '未开启'))
// 后端 /nodeInfo 不返回 difficulty 时不臆造
const difficulty = computed(() =>
  Number.isFinite(props.info?.difficulty) ? props.info.difficulty : null,
)
</script>

<template>
  <section class="panel">
    <header class="panel-head">
      <h2>节点信息</h2>
      <span class="pill" :class="connected ? 'on' : 'off'">
        <i class="dot"></i>{{ connected ? '已连接' : '未连接' }}
      </span>
    </header>

    <dl class="kv">
      <div>
        <dt>P2P 监听端口</dt>
        <dd><code>{{ p2pPort }}</code></dd>
      </div>
      <div>
        <dt>API 端口</dt>
        <dd><code>{{ port }}</code></dd>
      </div>
      <div>
        <dt>区块总数</dt>
        <dd><code>{{ info?.blockCount ?? '—' }}</code></dd>
      </div>
      <div>
        <dt>挖矿难度</dt>
        <dd>
          <code
            :title="
              difficulty === null
                ? '当前后端 /nodeInfo 未返回 difficulty 字段，此处不臆造数值'
                : '来自后端 /nodeInfo 的 difficulty'
            "
          >
            {{ difficulty === null ? '—' : difficulty + ' 个前导 0' }}
          </code>
        </dd>
      </div>
    </dl>

    <div class="peers">
      <div class="peers-head">
        <h3>已连接节点</h3>
        <span class="count">{{ peers.length }}</span>
      </div>

      <ul v-if="peers.length" class="peer-list">
        <li v-for="peer in peers" :key="peer">
          <span class="peer-dot"></span>
          <code>{{ peer }}</code>
        </li>
      </ul>
      <p v-else class="peers-empty">
        暂无连接。在另一个节点执行 <code>open 2727</code>，再在本节点命令行执行
        <code>connect 127.0.0.1 2727</code>，建立后这里会列出对端地址。
      </p>
    </div>
  </section>
</template>

<style scoped>
.panel {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 16px 18px 18px;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}

h2 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--ink);
}

.pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px solid var(--line-strong);
  color: var(--ink-dim);
}

.pill.on {
  color: var(--ok);
  border-color: rgba(76, 201, 160, 0.35);
  background: rgba(76, 201, 160, 0.08);
}

.pill.off {
  color: var(--ink-dim);
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.kv {
  margin: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1px;
  background: var(--line);
  border: 1px solid var(--line);
  border-radius: 10px;
  overflow: hidden;
}

.kv > div {
  background: var(--surface);
  padding: 10px 12px;
}

dt {
  font-size: 11px;
  color: var(--ink-faint);
  margin-bottom: 5px;
}

dd {
  margin: 0;
}

code {
  font: 12px/1.4 var(--font-mono);
  color: var(--ink-soft);
  word-break: break-all;
}

.peers {
  margin-top: 16px;
}

.peers-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

h3 {
  margin: 0;
  font-size: 12px;
  font-weight: 600;
  color: var(--ink-soft);
  letter-spacing: 0.02em;
}

.count {
  font: 600 11px/1 var(--font-mono);
  color: var(--accent);
  background: var(--accent-soft);
  border: 1px solid rgba(240, 180, 41, 0.3);
  border-radius: 999px;
  padding: 2px 8px;
}

.peer-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 6px;
}

.peer-list li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.015);
}

.peer-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--ok);
  box-shadow: 0 0 8px rgba(76, 201, 160, 0.7);
  flex: none;
}

.peers-empty {
  margin: 0;
  font-size: 12px;
  line-height: 1.7;
  color: var(--ink-faint);
  padding: 10px 12px;
  border: 1px dashed var(--line-strong);
  border-radius: 8px;
}
</style>
