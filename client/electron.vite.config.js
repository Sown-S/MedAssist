import { resolve } from 'path'
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'

// CSP chặn inline; riêng lúc dev React Refresh, thẻ <style> của Vite và HMR cần nới.
const devInlineScripts = {
  name: 'dev-inline-scripts',
  apply: 'serve',
  transformIndexHtml: (html) =>
    html
      .replace("script-src 'self';", "script-src 'self' 'unsafe-inline';")
      .replace("style-src 'self';", "style-src 'self' 'unsafe-inline';")
      .replace("connect-src 'self' http: https:;", "connect-src 'self' http: https: ws:;")
}

// main / preload / renderer build độc lập; thư viện trong dependencies để ngoài bundle.
export default defineConfig({
  main: {},
  preload: {},
  renderer: {
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src'),
        // JSX runtime riêng để dịch chuỗi giao diện.
        '@i18n': resolve('src/renderer/src/i18n')
      }
    },
    plugins: [react({ jsxImportSource: '@i18n' }), devInlineScripts],
    // Không pre-bundle runtime dịch: bản pre-bundle bị cache vĩnh viễn theo ?v= có thể trùng → chuỗi mới không được dịch.
    optimizeDeps: {
      include: ['react/jsx-runtime', 'react/jsx-dev-runtime'],
      exclude: ['@i18n/jsx-runtime', '@i18n/jsx-dev-runtime']
    }
  }
})
