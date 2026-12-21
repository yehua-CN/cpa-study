import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: './',
  plugins: [vue()],
  server: {
    host: '0.0.0.0',
    port: 5180,
    watch: { ignored: ['**/.shots/**', '**/node_modules/**'] },
  },
  preview: { host: '0.0.0.0', port: 4180 },
})
