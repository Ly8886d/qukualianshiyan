/**
 * 后端 API 封装（只调用后端既有接口，未新增端点、未改参数格式）
 * 端点：GET /blocks | GET /peers | GET /nodeInfo | POST /mineBlock
 * 说明：`POST /addPeer` 后端实现为 connectToPeer(peer) 单参数，
 *       与 P2p.connectToPeer(host, port) 签名不匹配（端口恒为 undefined），
 *       因此前端不提供该操作，节点连接请在 CLI 里用 `connect <host> <port>`。
 */

/** vite 开发服务器与预览服务器占用的端口，不算后端端口 */
const DEV_PORTS = new Set(['5173', '5174', '4173', '4174'])

/** 页面未保存过端口时，用当前页面端口推断后端端口 */
export function defaultApiPort() {
  const port = typeof location !== 'undefined' ? location.port : ''
  if (port && !DEV_PORTS.has(port)) return Number(port)
  return 3001
}

function baseUrl(port) {
  if (typeof location === 'undefined') return `http://127.0.0.1:${port}`
  // 页面就是后端自己提供的（端口一致）→ 同源相对路径，天然不受域名/代理影响
  if (!port || String(location.port) === String(port)) return ''
  return `${location.protocol}//${location.hostname}:${port}`
}


async function request(port, path, options = {}) {
  const res = await fetch(baseUrl(port) + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })

  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new Error(`${res.status} ${res.statusText}${detail ? '：' + detail : ''}`)
  }

  const contentType = res.headers.get('content-type') || ''
  return contentType.includes('application/json') ? res.json() : res.text()
}

export const chainApi = {
  /** 获取整条链（区块数组） */
  getBlocks: (port) => request(port, '/blocks'),
  /** 获取已连接节点列表，形如 "127.0.0.1:2727" */
  getPeers: (port) => request(port, '/peers'),
  /** 获取本节点信息：p2pPort / apiPort / blockCount */
  getNodeInfo: (port) => request(port, '/nodeInfo'),
  /** 挖矿：把 data 打包成新区块 */
  mine: (port, data) =>
    request(port, '/mineBlock', { method: 'POST', body: JSON.stringify({ data }) }),
}
