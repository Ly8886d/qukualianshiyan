<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import BlockCard from './components/BlockCard.vue'
import MinePanel from './components/MinePanel.vue'
import NodePanel from './components/NodePanel.vue'
import { chainApi, defaultApiPort } from './api/chain.js'
import { relativeTime, verifyChain } from './utils/format.js'

const STORAGE_KEY = 'chain_api_port'
const REFRESH_MS = 5000

const savedPort = Number(localStorage.getItem(STORAGE_KEY) || 0)
const apiPort = ref(savedPort || defaultApiPort())
const portInput = ref(apiPort.value)

const blocks = ref([])
const peers = ref([])
const info = ref(null)
const status = ref('connecting') // connecting | online | offline
const loading = ref(false)
const errorText = ref('')
const lastSync = ref(null)

const autoRefresh = ref(true)
const mining = ref(false)
const lastMined = ref(null)

const verifying = ref(false)
const verifyResults = ref([])
const toast = ref(null)

let timer = null
let toastTimer = null

// 后端 /nodeInfo 不返回 difficulty 时不臆造，按「未知」处理
const difficulty = computed(() => {
  const d = info.value?.difficulty
  return Number.isFinite(d) ? d : null
})
const resultsMap = computed(() => {
  const map = {}
  for (const r of verifyResults.value) map[r.index] = r
  return map
})

const chainState = computed(() => {
  if (!blocks.value.length) return { key: 'idle', text: status.value === 'online' ? '空链' : '—' }
  if (verifying.value) return { key: 'idle', text: '校验中' }
  if (!verifyResults.value.length) return { key: 'idle', text: '待校验' }
  const broken = verifyResults.value.filter((r) => !r.valid)
  return broken.length ? { key: 'bad', text: `${broken.length} 处异常` } : { key: 'ok', text: '全部有效' }
})

const statusText = computed(
  () => ({ connecting: '连接中', online: '在线', offline: '离线' })[status.value],
)

function showToast(message, type = 'ok') {
  toast.value = { message, type }
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = null), 3200)
}

async function refresh({ silent = false } = {}) {
  if (!silent) loading.value = true
  try {
    const [chain, peerList, nodeInfo] = await Promise.all([
      chainApi.getBlocks(apiPort.value),
      chainApi.getPeers(apiPort.value),
      chainApi.getNodeInfo(apiPort.value),
    ])
    blocks.value = Array.isArray(chain) ? chain : []
    peers.value = Array.isArray(peerList) ? peerList : []
    info.value = nodeInfo || null
    status.value = 'online'
    errorText.value = ''
    lastSync.value = Date.now()
    await runVerify()
  } catch (err) {
    status.value = 'offline'
    errorText.value = err?.message || '无法连接后端 API'
  } finally {
    loading.value = false
  }
}

async function runVerify() {
  if (!blocks.value.length) {
    verifyResults.value = []
    return
  }
  verifying.value = true
  try {
    verifyResults.value = await verifyChain(blocks.value, difficulty.value)
  } finally {
    verifying.value = false
  }
}

async function mine(data) {
  mining.value = true
  const started = Date.now()
  try {
    const block = await chainApi.mine(apiPort.value, data)
    lastMined.value = block
    await refresh({ silent: true })
    showToast(`挖矿成功：区块 #${block.index}，用时 ${Date.now() - started} ms`)
  } catch (err) {
    showToast(`挖矿失败：${err.message}`, 'bad')
  } finally {
    mining.value = false
  }
}

function applyPort() {
  const next = Number(portInput.value)
  if (!Number.isInteger(next) || next <= 0 || next > 65535) {
    showToast('端口需为 1-65535 的整数', 'bad')
    portInput.value = apiPort.value
    return
  }
  if (next === apiPort.value) {
    refresh()
    return
  }
  apiPort.value = next
}

function startTimer() {
  stopTimer()
  if (autoRefresh.value) timer = setInterval(() => refresh({ silent: true }), REFRESH_MS)
}

function stopTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

watch(apiPort, (port) => {
  localStorage.setItem(STORAGE_KEY, String(port))
  blocks.value = []
  verifyResults.value = []
  refresh()
  startTimer()
})

watch(autoRefresh, (on) => (on ? startTimer() : stopTimer()))

onMounted(() => {
  refresh()
  startTimer()
})

onBeforeUnmount(() => {
  stopTimer()
  clearTimeout(toastTimer)
})
</script>

<template>
  <div class="app">
    <header class="topbar">
      <div class="brand">
        <span class="mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22">
            <path
              d="M12 2 21 7v10l-9 5-9-5V7z"
              fill="none"
              stroke="currentColor"
              stroke-width="1.4"
              stroke-linejoin="round"
            />
            <path
              d="M12 7v10M7.5 9.5l9 5M16.5 9.5l-9 5"
              stroke="currentColor"
              stroke-width="1"
              opacity="0.55"
            />
          </svg>
        </span>
        <div class="brand-text">
          <h1>区块链节点控制台</h1>
          <p>Node Console · P2P Chain Explorer</p>
        </div>
      </div>

      <div class="conn">
        <label class="port-field">
          <span>API 端口</span>
          <input v-model.number="portInput" type="number" min="1" max="65535" @keyup.enter="applyPort" />
        </label>
        <button class="ghost" type="button" @click="applyPort">切换</button>
        <span class="status" :class="status">
          <i></i>{{ statusText }}
        </span>
      </div>
    </header>

    <section class="stats" aria-label="概要指标">
      <div class="stat">
        <span class="stat-label">区块总数</span>
        <strong class="stat-value">{{ info?.blockCount ?? blocks.length }}</strong>
      </div>
      <div class="stat">
        <span class="stat-label">链完整性</span>
        <strong class="stat-value" :class="chainState.key">{{ chainState.text }}</strong>
      </div>
      <div class="stat">
        <span class="stat-label">已连接节点</span>
        <strong class="stat-value">{{ peers.length }}</strong>
      </div>
      <div class="stat">
        <span class="stat-label">最近同步</span>
        <strong class="stat-value small">{{ lastSync ? relativeTime(lastSync) : '—' }}</strong>
      </div>
    </section>

    <main class="layout">
      <aside class="side">
        <NodePanel :info="info" :peers="peers" :connected="status === 'online'" :port="apiPort" />
        <MinePanel
          :mining="mining"
          :disabled="status !== 'online'"
          :last-mined="lastMined"
          @mine="mine"
        />
      </aside>

      <section class="chain">
        <header class="chain-head">
          <div class="chain-title">
            <h2>区块链内容</h2>
            <span class="sub">{{ blocks.length }} 个区块 · 难度 {{ difficulty ?? '—' }}</span>
          </div>
          <div class="chain-actions">
            <label class="switch">
              <input v-model="autoRefresh" type="checkbox" />
              <span>自动刷新</span>
            </label>
            <button class="ghost" type="button" :disabled="loading" @click="refresh()">
              {{ loading ? '刷新中…' : '刷新' }}
            </button>
            <button class="ghost" type="button" :disabled="!blocks.length || verifying" @click="runVerify">
              {{ verifying ? '校验中…' : '校验链' }}
            </button>
          </div>
        </header>

        <p v-if="errorText" class="alert">
          <strong>后端未连接：</strong>{{ errorText }}
          <span class="alert-tip">
            请先在 blockchaindemo 目录运行 <code>npm start</code>，再在命令行执行
            <code>api {{ apiPort }}</code>。
          </span>
        </p>

        <div v-if="!blocks.length" class="empty">
          <template v-if="status === 'online'">
            <p class="empty-title">链上还没有区块</p>
            <p class="empty-desc">
              后端返回 0 个区块。在左侧「挖矿」填写数据并点击「打包并挖矿」，第一个区块
              <code>#0</code> 会立刻出现在这里。
            </p>
          </template>
          <template v-else>
            <p class="empty-title">还没有拿到区块数据</p>
            <p class="empty-desc">
              启动后端 API 后，这里会按顺序展示链上的全部区块。
            </p>
          </template>
        </div>

        <div v-else class="chain-list">
          <BlockCard
            v-for="(block, i) in blocks"
            :key="block.hash + '-' + block.index"
            :block="block"
            :index="i"
            :result="resultsMap[block.index]"
            :difficulty="difficulty"
          />
        </div>
      </section>
    </main>

    <footer class="foot">
      <span>blockchaindemo · 工作量证明 + P2P 节点网络</span>
      <span class="foot-dim">数据每 {{ REFRESH_MS / 1000 }} 秒自动同步</span>
    </footer>

    <transition name="toast">
      <div v-if="toast" class="toast" :class="toast.type">{{ toast.message }}</div>
    </transition>
  </div>
</template>

<style scoped>
.app {
  max-width: 1220px;
  margin: 0 auto;
  padding: 26px 24px 40px;
}

/* ---------- 顶栏 ---------- */
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  flex-wrap: wrap;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--line);
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.mark {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border-radius: 11px;
  color: var(--accent);
  background: var(--accent-soft);
  border: 1px solid rgba(240, 180, 41, 0.28);
}

.brand-text h1 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  letter-spacing: 0.01em;
}

.brand-text p {
  margin: 3px 0 0;
  font: 11px/1 var(--font-mono);
  letter-spacing: 0.08em;
  color: var(--ink-faint);
}

.conn {
  display: flex;
  align-items: center;
  gap: 8px;
}

.port-field {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 6px 10px;
  border: 1px solid var(--line-strong);
  border-radius: 9px;
  background: var(--surface);
}

.port-field span {
  font-size: 11px;
  color: var(--ink-faint);
  white-space: nowrap;
}

.port-field input {
  width: 62px;
  padding: 0;
  font: 12px/1 var(--font-mono);
  color: var(--ink);
  background: transparent;
  border: none;
  outline: none;
}

.ghost {
  padding: 7px 12px;
  font-size: 12px;
  color: var(--ink-soft);
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: 9px;
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease;
  white-space: nowrap;
}

.ghost:hover:not(:disabled) {
  color: var(--accent);
  border-color: rgba(240, 180, 41, 0.45);
}

.ghost:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  padding: 5px 10px;
  border-radius: 999px;
  border: 1px solid var(--line-strong);
  color: var(--ink-dim);
}

.status i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.status.online {
  color: var(--ok);
  border-color: rgba(76, 201, 160, 0.35);
  background: rgba(76, 201, 160, 0.08);
}

.status.online i {
  box-shadow: 0 0 9px rgba(76, 201, 160, 0.8);
  animation: pulse 2s ease-in-out infinite;
}

.status.offline {
  color: var(--bad);
  border-color: rgba(229, 83, 75, 0.35);
  background: rgba(229, 83, 75, 0.08);
}

@keyframes pulse {
  50% {
    opacity: 0.45;
  }
}

/* ---------- 指标 ---------- */
.stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1px;
  margin: 18px 0 20px;
  background: var(--line);
  border: 1px solid var(--line);
  border-radius: 12px;
  overflow: hidden;
}

.stat {
  background: var(--surface);
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.stat-label {
  font-size: 11px;
  color: var(--ink-faint);
}

.stat-value {
  font: 600 20px/1.1 var(--font-mono);
  color: var(--ink);
}

.stat-value.small {
  font-size: 14px;
  color: var(--ink-soft);
}

.stat-value.ok {
  color: var(--ok);
}

.stat-value.bad {
  color: var(--bad);
}

.stat-value.idle {
  color: var(--ink-dim);
}

/* ---------- 布局 ---------- */
.layout {
  display: grid;
  grid-template-columns: 330px minmax(0, 1fr);
  gap: 18px;
  align-items: start;
}

.side {
  display: grid;
  gap: 14px;
  position: sticky;
  top: 18px;
}

.chain-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}

.chain-title {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.chain-title h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
}

.sub {
  font: 11px/1 var(--font-mono);
  color: var(--ink-faint);
}

.chain-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.switch {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--ink-dim);
  cursor: pointer;
  user-select: none;
}

.switch input {
  accent-color: var(--accent);
  width: 13px;
  height: 13px;
}

.alert {
  margin: 0 0 12px;
  padding: 11px 13px;
  font-size: 12px;
  line-height: 1.7;
  color: var(--ink-soft);
  background: rgba(229, 83, 75, 0.06);
  border: 1px solid rgba(229, 83, 75, 0.28);
  border-radius: 10px;
}

.alert strong {
  color: var(--bad);
}

.alert-tip {
  display: block;
  margin-top: 4px;
  color: var(--ink-faint);
}

.empty {
  padding: 46px 24px;
  text-align: center;
  border: 1px dashed var(--line-strong);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.012);
}

.empty-title {
  margin: 0 0 6px;
  font-size: 14px;
  color: var(--ink-soft);
}

.empty-desc {
  margin: 0;
  font-size: 12px;
  color: var(--ink-faint);
}

.chain-list {
  display: grid;
  gap: 2px;
}

.foot {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 28px;
  padding-top: 14px;
  border-top: 1px solid var(--line);
  font-size: 11px;
  color: var(--ink-faint);
}

.foot-dim {
  font-family: var(--font-mono);
  opacity: 0.75;
}

.toast {
  position: fixed;
  left: 50%;
  bottom: 28px;
  transform: translateX(-50%);
  padding: 10px 16px;
  font-size: 12px;
  border-radius: 10px;
  background: #131922;
  border: 1px solid rgba(76, 201, 160, 0.4);
  color: var(--ok);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
  z-index: 20;
}

.toast.bad {
  border-color: rgba(229, 83, 75, 0.5);
  color: var(--bad);
}

.toast-enter-active,
.toast-leave-active {
  transition: opacity 0.22s ease, transform 0.22s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translate(-50%, 8px);
}

code {
  font: 11px/1.5 var(--font-mono);
  padding: 1px 4px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.05);
  color: var(--ink-soft);
}

@media (max-width: 980px) {
  .layout {
    grid-template-columns: 1fr;
  }
  .side {
    position: static;
  }
  .stats {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 560px) {
  .app {
    padding: 18px 14px 30px;
  }
  .brand-text h1 {
    font-size: 16px;
  }
  .topbar {
    gap: 12px;
  }
  .conn {
    width: 100%;
  }
  .chain-actions {
    width: 100%;
    justify-content: space-between;
  }
}
</style>
