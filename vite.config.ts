import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: './' 让产物可部署到任意子路径（如 GitHub Pages 项目页）
// 产物输出到 docs/，GitHub Pages 直接以 main 分支 /docs 目录作为站点
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'docs' },
})
