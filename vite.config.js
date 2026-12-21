// AUDITMAWA - DPM FASILKOM Platform Build Configuration
import fs from 'fs'
import path from 'path'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

function resolveAppMode(command, mode, env) {
  const raw = (process.env.VITE_APP_MODE || env.VITE_APP_MODE || '').trim().toLowerCase()
  if (raw === 'public' || raw === 'internal' || raw === 'all') {
    return raw
  }
  if (mode === 'public' || mode === 'internal' || mode === 'all') {
    return mode
  }
  // Fail-safe: production build default ke portal publik saja; dev lokal default gabungan
  return command === 'build' ? 'public' : 'all'
}

function resolveDemoLoginEnabled(command, env) {
  const raw = (process.env.VITE_ENABLE_DEMO_LOGIN || env.VITE_ENABLE_DEMO_LOGIN || '').trim().toLowerCase()
  if (raw === 'true') return true
  if (raw === 'false') return false
  // Production/live build selalu menonaktifkan akun demo (wajib pakai akun asli)
  return command !== 'build'
}

function appModeSeoPlugin(appMode, isBuild) {
  return {
    name: 'auditmawa-app-mode-seo',
    transformIndexHtml(html) {
      if (appMode !== 'internal') return html

      return html
        .replace(/<title>[\s\S]*?<\/title>/i, '<title>Portal Pengurus | DPM Fasilkom UMB</title>')
        .replace(
          /<meta\s+name="robots"[^>]*>/i,
          '<meta name="robots" content="noindex, nofollow, noarchive" />'
        )
        .replace(/<link\s+rel="canonical"[^>]*>\s*/gi, '')
        .replace(/<meta\s+name="google-site-verification"[^>]*>\s*/gi, '')
        .replace(/<meta\s+property="og:[^"]+"[^>]*>\s*/gi, '')
        .replace(/<meta\s+name="twitter:[^"]+"[^>]*>\s*/gi, '')
        .replace(/<script\s+type="application\/ld\+json">[\s\S]*?<\/script>\s*/gi, '')
    },
    closeBundle() {
      if (!isBuild || appMode !== 'internal') return

      const distDir = path.resolve(import.meta.dirname, './dist')
      const robotsPath = path.join(distDir, 'robots.txt')
      const sitemapPath = path.join(distDir, 'sitemap.xml')

      fs.writeFileSync(robotsPath, 'User-agent: *\nDisallow: /\n', 'utf-8')
      if (fs.existsSync(sitemapPath)) {
        fs.unlinkSync(sitemapPath)
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const appMode = resolveAppMode(command, mode, env)
  const demoLoginEnabled = appMode !== 'public' && resolveDemoLoginEnabled(command, env)

  const entryMap = {
    public: path.resolve(import.meta.dirname, './src/apps/PublicApp.jsx'),
    internal: path.resolve(import.meta.dirname, './src/apps/InternalApp.jsx'),
    all: path.resolve(import.meta.dirname, './src/apps/FullApp.jsx'),
  }

  const initialUsersPath = demoLoginEnabled
    ? path.resolve(import.meta.dirname, './src/data/demoUsers.js')
    : path.resolve(import.meta.dirname, './src/data/emptyUsers.js')

  return {
    plugins: [react(), appModeSeoPlugin(appMode, command === 'build')],
    define: {
      'import.meta.env.VITE_APP_MODE': JSON.stringify(appMode),
      'import.meta.env.VITE_ENABLE_DEMO_LOGIN': JSON.stringify(demoLoginEnabled ? 'true' : 'false'),
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
        '@app-entry': entryMap[appMode],
        '@initial-users': initialUsersPath,
      },
    },
  }
})
