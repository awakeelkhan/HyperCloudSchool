import { resolve } from 'path'
import { copyFileSync, existsSync, mkdirSync } from 'fs'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'

function copySqlJsWasm(): Plugin {
  return {
    name: 'copy-sqljs-wasm',
    buildStart() {
      const src = resolve('node_modules/sql.js/dist/sql-wasm.wasm')
      const destDir = resolve('out/main')
      const dest = resolve(destDir, 'sql-wasm.wasm')
      if (existsSync(src)) {
        mkdirSync(destDir, { recursive: true })
        copyFileSync(src, dest)
      }
    }
  }
}

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin(), copySqlJsWasm()]
  },
  preload: {
    plugins: [externalizeDepsPlugin()]
  },
  renderer: {
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src')
      }
    },
    plugins: [react()]
  }
})
