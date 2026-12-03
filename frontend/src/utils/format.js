/** 格式化与校验工具 */

/** 哈希缩略显示 */
export function shortHash(hash, head = 10, tail = 8) {
  if (!hash) return ''
  if (hash.length <= head + tail + 1) return hash
  return `${hash.slice(0, head)}…${hash.slice(-tail)}`
}

/** 完整时间 */
export function formatTime(ts) {
  const d = new Date(ts)
  const pad = (n) => String(n).padStart(2, '0')
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
  )
}

/** 相对时间 */
export function relativeTime(ts) {
  const diff = Date.now() - ts
  if (diff < 0) return '刚刚'
  const sec = Math.floor(diff / 1000)
  if (sec < 10) return '刚刚'
  if (sec < 60) return `${sec} 秒前`
  const min = Math.floor(sec / 60)
  if (min < 60) return `${min} 分钟前`
  const hour = Math.floor(min / 60)
  if (hour < 24) return `${hour} 小时前`
  return `${Math.floor(hour / 24)} 天前`
}

/** 哈希前导 0 的个数（即该块实际达到的难度） */
export function leadingZeros(hash) {
  const m = String(hash || '').match(/^0+/)
  return m ? m[0].length : 0
}

/** 浏览器端 SHA-256，用于本地复核区块哈希 */
export async function sha256Hex(text) {
  const data = new TextEncoder().encode(text)
  const buf = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/**
 * 本地校验整条链
 * 依据后端 calculateHash：sha256(index + previousHash + timestamp + data + nonce)
 *
 * 两种情况：
 *  - 普通区块（含 index 为 0 的块）：哈希必须由字段复算得到，previousHash 接上一块（首块接 "0"）
 *  - 创世块：hash 是硬编码常量、无法由字段复算，只作「信任锚点」跳过哈希复算
 */
const LEGACY_GENESIS_HASH =
  '000dc75a315c77a1f9c98fb6247d03dd18ac52632d7dc6a9920261d8109b37cf'

export async function verifyChain(blocks, difficulty) {
  const results = []
  if (!Array.isArray(blocks) || blocks.length === 0) return results

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]
    // 只有 hash 等于创世块常量的块才是「信任锚点」，其余区块都必须复算通过
    const isAnchor = b.index === 0 && b.hash === LEGACY_GENESIS_HASH
    const recalculated = await sha256Hex(
      `${b.index}${b.previousHash}${b.timestamp}${b.data}${b.nonce}`,
    )
    const hashOk = isAnchor ? true : recalculated === b.hash
    const linkOk = i === 0 ? String(b.previousHash) === '0' : b.previousHash === blocks[i - 1].hash
    const zeros = leadingZeros(b.hash)
    // 后端未提供 difficulty 时不做难度判定（只校验哈希与链接）
    const hasDifficulty = Number.isFinite(difficulty)
    const difficultyOk = hasDifficulty ? zeros >= difficulty : true

    results.push({
      index: b.index,
      anchor: isAnchor,
      hashOk,
      linkOk,
      difficultyOk,
      zeros,
      valid: hashOk && linkOk && difficultyOk,
    })
  }
  return results
}

/** 复制到剪贴板，失败时降级为 textarea 选中方案 */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  }
}
