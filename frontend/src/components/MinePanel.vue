<script setup>
import { ref } from 'vue'

const props = defineProps({
  mining: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  lastMined: { type: Object, default: null },
})

const emit = defineEmits(['mine'])

const data = ref('')

function submit() {
  const value = data.value.trim()
  if (!value || props.mining) return
  emit('mine', value)
  data.value = ''
}

const presets = ['节点 A 转账给节点 B 10 币', '学生：赵明宇 已完成区块链实验', '区块数据示例']
</script>

<template>
  <section class="panel">
    <header class="panel-head">
      <h2>挖矿</h2>
      <span class="hint">工作量证明</span>
    </header>

    <form @submit.prevent="submit">
      <textarea
        v-model="data"
        rows="3"
        placeholder="输入要写入新区块的数据…"
        spellcheck="false"
        :disabled="mining || disabled"
        @keydown.ctrl.enter="submit"
      ></textarea>

      <div class="presets">
        <button
          v-for="p in presets"
          :key="p"
          type="button"
          class="chip"
          :disabled="mining || disabled"
          @click="data = p"
        >
          {{ p }}
        </button>
      </div>

      <button class="mine-btn" type="submit" :disabled="mining || disabled || !data.trim()">
        <span v-if="mining" class="spinner" aria-hidden="true"></span>
        {{ mining ? '正在计算 nonce…' : '打包并挖矿' }}
      </button>
    </form>

    <p class="tip">
      挖矿完成后区块会加入本节点链，并通过 P2P 广播给已连接节点。快捷键 <kbd>Ctrl</kbd>+<kbd>Enter</kbd>。
    </p>

    <transition name="fade">
      <div v-if="lastMined" :key="lastMined.hash" class="result">
        <span class="result-label">刚挖出</span>
        <p class="result-main">#{{ lastMined.index }} · nonce {{ lastMined.nonce }}</p>
        <code class="result-hash">{{ lastMined.hash }}</code>
      </div>
    </transition>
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
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 10px;
}

h2 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--ink);
}

.hint {
  font: 500 10px/1 var(--font-mono);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--ink-faint);
}

textarea {
  width: 100%;
  box-sizing: border-box;
  resize: vertical;
  padding: 10px 12px;
  font: 13px/1.6 var(--font-sans);
  color: var(--ink);
  background: var(--bg-2);
  border: 1px solid var(--line-strong);
  border-radius: 10px;
  outline: none;
  transition: border-color 0.15s ease;
}

textarea::placeholder {
  color: var(--ink-faint);
}

textarea:focus {
  border-color: rgba(240, 180, 41, 0.5);
}

.presets {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 10px 0;
}

.chip {
  font-size: 11px;
  padding: 4px 9px;
  border-radius: 999px;
  border: 1px dashed var(--line-strong);
  background: transparent;
  color: var(--ink-dim);
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease;
}

.chip:hover:not(:disabled) {
  color: var(--accent);
  border-color: rgba(240, 180, 41, 0.5);
}

.mine-btn {
  width: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 12px;
  font-size: 13px;
  font-weight: 600;
  color: var(--bg);
  background: linear-gradient(180deg, #f6c451, var(--accent));
  border: none;
  border-radius: 10px;
  cursor: pointer;
  transition: filter 0.15s ease, transform 0.1s ease;
}

.mine-btn:hover:not(:disabled) {
  filter: brightness(1.06);
}

.mine-btn:active:not(:disabled) {
  transform: translateY(1px);
}

.mine-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.spinner {
  width: 12px;
  height: 12px;
  border: 2px solid rgba(14, 17, 22, 0.35);
  border-top-color: var(--bg);
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.tip {
  margin: 10px 0 0;
  font-size: 11px;
  line-height: 1.7;
  color: var(--ink-faint);
}

kbd {
  font: 10px/1 var(--font-mono);
  padding: 2px 4px;
  border: 1px solid var(--line-strong);
  border-radius: 4px;
  color: var(--ink-dim);
}

.result {
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid rgba(76, 201, 160, 0.3);
  background: rgba(76, 201, 160, 0.07);
}

.result-label {
  font: 500 10px/1 var(--font-mono);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--ok);
}

.result-main {
  margin: 5px 0 4px;
  font-size: 12px;
  color: var(--ink);
}

.result-hash {
  font: 10px/1.5 var(--font-mono);
  color: var(--ink-dim);
  word-break: break-all;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
