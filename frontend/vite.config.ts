import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base 用相对路径，构建产物可以直接双击 dist/index.html 打开（file:// 协议）
export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    proxy: {
      // 本地开发时把 /api 转发到线上后端
      '/api': {
        target: 'https://your-domain.example.com',
        changeOrigin: true,
      },
    },
  },
})
