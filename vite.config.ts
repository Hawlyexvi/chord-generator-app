import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],

  // Base URL: './' for Electron production (file:// protocol), '/' for dev server
  base: process.env.NODE_ENV === 'production' ? './' : '/',

  // Root directory for Vite (where index.html lives)
  root: '.',

  build: {
    outDir: 'dist/renderer',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
      },
    },
  },

  server: {
    port: 5173,
    strictPort: true,
    host: '127.0.0.1',
  },

  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@renderer': path.resolve(__dirname, 'src/renderer'),
      '@shared': path.resolve(__dirname, 'src/shared'),
    },
  },

  // CSS config — PostCSS will pick up tailwindcss automatically
  css: {
    postcss: './postcss.config.js',
  },
})
