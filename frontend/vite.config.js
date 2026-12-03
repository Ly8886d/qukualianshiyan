import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    host: true, // 同局域网的其他设备也能访问，便于多节点演示
    port: 5173,
  },
})
