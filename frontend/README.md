# 区块链节点控制台（前端）

Vue 3 + Vite 实现的区块链可视化控制台，对接 `blockchaindemo` 节点通过 `api <port>` 暴露的 HTTP 接口。

**后端代码零改动**：只调用它已有的 `GET /blocks`、`GET /peers`、`GET /nodeInfo`、`POST /mineBlock`，不新增、不修改任何后端文件。

## 启动（两个终端）

```bash
# 终端 1：后端（在 blockchaindemo 目录）
npm start
#   api 3001      ← 开启 HTTP 接口，前端默认连这个端口
#   open 2727     ← 需要 P2P 时再开，端口自定
#   mine "数据"    ← 需要新块时在这里挖，页面 5 秒内自动同步

# 终端 2：前端（在 frontend 目录）
npm install       # 首次
npm run dev
# 打开 http://localhost:5173
```

页面在 5173、接口在 3001，跨域由后端原有的 `cors()` 放行。后端换端口时，在页面右上角「API 端口」里改即可（选择记入 localStorage）。

> 只允许**一个**后端进程。同时开两个 `node index.js`，第二个绑不上 3001，会维护一条谁也看不到的链——这是「CLI 和页面对不上」的唯一原因。

## 页面能力

- **节点信息**：P2P 监听端口、API 端口、区块总数，来自 `GET /nodeInfo`。
- **已连接节点**：`GET /peers` 的列表（只读）。
- **区块链内容**：`GET /blocks` 的完整链条，按索引渲染，每块展示 data、hash、previousHash、nonce、时间戳与前导 0 个数。
- **挖矿**：`POST /mineBlock`，输入数据即可打包新区块（等价于 CLI 的 `mine <data>`）。
- **链校验**：浏览器用 Web Crypto 重算 SHA-256，检查哈希自洽与前后链接。创世区块的 hash 是项目里硬编码的常量，作为「信任锚点」免校验；其余区块（包括第一个挖出的块）都必须复算通过。
- **自动刷新**：默认每 5 秒同步一次，可关闭。

## 与后端接口的两个现实约束

1. **难度不显示具体数值**：`/nodeInfo` 只返回 `p2pPort / apiPort / blockCount`，没有 `difficulty`。前端因此显示「难度 —」，只在每个区块上标注它实际达到的前导 0 个数，不臆造门槛值。
2. **不提供「连接节点」按钮**：后端 `POST /addPeer` 的实现是 `p2p.connectToPeer(req.body.peer)`，只有**一个**参数，而 `P2p.connectToPeer(host, port)` 需要两个，端口恒为 `undefined`，这个接口本身不可用。要连节点请在 CLI 里执行 `connect <host> <port>`，连上后页面会自动列出对端。

## 目录结构

```
src/
├── api/chain.js          # 后端接口封装（同源自动判定 + 端口推断）
├── utils/format.js       # 哈希/时间格式化、SHA-256 与链校验
├── components/
│   ├── NodePanel.vue     # 节点信息与已连接节点（只读）
│   ├── MinePanel.vue     # 挖矿表单
│   └── BlockCard.vue     # 单个区块卡片
├── App.vue               # 页面骨架与数据编排
└── style.css             # 主题变量与全局样式
```

## 后端接口约定（既有，未改动）

| 方法 | 路径 | 返回 |
|---|---|---|
| GET | `/blocks` | 区块数组 |
| GET | `/peers` | `["host:port", ...]` |
| GET | `/nodeInfo` | `{ p2pPort, apiPort, blockCount }` |
| POST | `/mineBlock` | body `{ data }`，返回新挖出的区块 |
| POST | `/addPeer` | 单参数实现，实际不可用（见上文） |

## 链的初始状态：1 个创世区块

`Blockchain` 构造时 `this.blockchain = [Block.genesis]`，所以启动即 1 个区块，页面「区块总数 1」。

- 初始：`[创世区块 #0]`
- 挖第一个块后：`[创世区块 #0, 新区块 #1]`，`previousHash` 指向创世区块哈希

链只存在内存里，重启进程就回到只有创世区块的状态。
