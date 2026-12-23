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

function resolveSupabaseOrigin(env) {
  const rawUrl = (process.env.VITE_SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim()
  if (!rawUrl || rawUrl.includes('your-project-id')) return ''
  try {
    return new URL(rawUrl).origin
  } catch {
    return ''
  }
}

function appModeSeoPlugin(appMode, isBuild, supabaseOrigin) {
  return {
    name: 'auditmawa-app-mode-seo',
    transformIndexHtml(html) {
      let nextHtml = html

      // Preconnect ke origin Supabase agar DNS/TCP/TLS selesai sebelum user menekan tombol Login
      if (supabaseOrigin) {
        const preconnectTags =
          `    <link rel="dns-prefetch" href="${supabaseOrigin}" />\n` +
          `    <link rel="preconnect" href="${supabaseOrigin}" crossorigin />\n`
        nextHtml = nextHtml.replace('</head>', `${preconnectTags}  </head>`)
      }

      if (appMode !== 'internal') return nextHtml

      return nextHtml
        .replace(/<title>[\s\S]*?<\/title>/i, '<title>Portal Internal</title>')
        .replace(
          /<meta\s+name="robots"[^>]*>/i,
          '<meta name="robots" content="noindex, nofollow, noarchive, nosnippet, noimageindex" />\n    <meta name="googlebot" content="noindex, nofollow, noarchive, nosnippet" />\n    <meta name="GPTBot" content="noindex, nofollow" />\n    <meta name="google-extended" content="noindex, nofollow" />'
        )
        .replace(/<meta\s+name="(application-name|apple-mobile-web-app-title|description|keywords|author|geo\.[^"]+|ICBM)"[^>]*>\s*/gi, '')
        .replace(/<link\s+rel="canonical"[^>]*>\s*/gi, '')
        .replace(/<link\s+rel="alternate"[^>]*>\s*/gi, '')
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
      const llmsPath = path.join(distDir, 'llms.txt')

      const internalRobots = [
        'User-agent: *',
        'Disallow: /',
        '',
        'User-agent: GPTBot',
        'Disallow: /',
        '',
        'User-agent: OAI-SearchBot',
        'Disallow: /',
        '',
        'User-agent: ChatGPT-User',
        'Disallow: /',
        '',
        'User-agent: PerplexityBot',
        'Disallow: /',
        '',
        'User-agent: Google-Extended',
        'Disallow: /',
        '',
        'User-agent: ClaudeBot',
        'Disallow: /',
        '',
        'User-agent: Anthropic-AI',
        'Disallow: /',
        ''
      ].join('\n')

      fs.writeFileSync(robotsPath, internalRobots, 'utf-8')
      if (fs.existsSync(sitemapPath)) {
        fs.unlinkSync(sitemapPath)
      }
      if (fs.existsSync(llmsPath)) {
        fs.unlinkSync(llmsPath)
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

  const supabaseOrigin = resolveSupabaseOrigin(env)

  return {
    plugins: [react(), appModeSeoPlugin(appMode, command === 'build', supabaseOrigin)],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/, priority: 20 },
              { name: 'vendor-supabase', test: /node_modules[\\/]@supabase[\\/]/, priority: 15 },
              { name: 'vendor-ui', test: /node_modules[\\/](@radix-ui|lucide-react|class-variance-authority|clsx|tailwind-merge)[\\/]/, priority: 10 },
            ],
          },
        },
      },
    },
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
