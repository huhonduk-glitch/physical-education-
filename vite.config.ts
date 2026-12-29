/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { noMediapipeLog } from './scripts/no-mediapipe-log'

// GitHub Pages 주소가 https://<아이디>.github.io/physical-education-/ 이므로
// 앱의 기준 경로도 저장소 이름과 같아야 한다 (CLAUDE.md 2장).
const BASE = '/physical-education-/'

export default defineConfig({
  base: BASE,
  plugins: [
    noMediapipeLog(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false, // UpdateBanner가 직접 등록한다 (새 버전 알림)
      includeAssets: ['icons/favicon-64.png', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'PE LOG · 체육수업 종합 플랫폼',
        short_name: 'PE LOG',
        description: '체육수업 종합 플랫폼 — 누가기록 · PAPS · 수행평가 · 진도표 · 세특 · 리그전 · 타이머 (기기 안에만 저장) · 제작 DEOK TT',
        lang: 'ko',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        orientation: 'any',
        background_color: '#ffffff',
        theme_color: '#021536',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // 운동장 와이파이가 끊겨도 모든 화면이 열리도록 앱 파일 전부를 미리 저장한다.
        globPatterns: ['**/*.{js,mjs,css,html,svg,png,json,woff2,xlsx}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        // 웹 사용 설명서(public/manual/)는 앱과 따로 연다: 앱 화면으로 바꿔치지 않고, 그림을 앱 저장 공간에 미리 받지 않는다
        // 자세 분석 인식 파일(약 30 MB)은 미리 받지 않고, 처음 쓸 때 받아 이 기기에 둔다
        // 자세 분석만 따로 여는 페이지(motion/)도 앱 화면으로 바꿔치지 않는다
        globIgnores: ['manual/**', 'privacy/**', 'pose/**', 'motion/**'],
        runtimeCaching: [
          // 수업자료 3D 그림: 미리 받지 않고 한 번 본 것은 이 기기에 둔다
          { urlPattern: /\/body3d\//, handler: 'CacheFirst', options: { cacheName: 'body3d', expiration: { maxAgeSeconds: 60 * 60 * 24 * 60 } } },
          { urlPattern: /\/pose\//, handler: 'CacheFirst', options: { cacheName: 'pose-assets' } },
        ],
        navigateFallback: `${BASE}index.html`,
        navigateFallbackDenylist: [/\/manual\//, /\/privacy\//, /\/motion\//],
      },
    }),
  ],
  build: {
    // 자세 분석만 따로 여는 페이지(체대입시 상담 · 학생 앱에서 연결, 2026-12-22)
    rollupOptions: { input: { main: 'index.html', motion: 'motion/index.html' } },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
  },
})
