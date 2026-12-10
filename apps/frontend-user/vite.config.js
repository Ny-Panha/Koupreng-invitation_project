import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { kouprengPwaPlugin } from './src/shared/pwa/viteServiceWorkerPlugin.mjs'

const envDir = fileURLToPath(new URL('../../', import.meta.url))

const hostnameFromUrl = (value) => {
  if (!value) return ''

  try {
    return new URL(value).hostname
  } catch {
    return value.replace(/^https?:\/\//, '').replace(/^wss?:\/\//, '').split('/')[0].split(':')[0]
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, envDir, '')
  const backendPort = process.env.BACKEND_PORT || env.BACKEND_PORT || '8080'
  const frontendUserPort = process.env.FRONTEND_USER_PORT || env.FRONTEND_USER_PORT || '5173'
  const telegramBotPort = process.env.TELEGRAM_BOT_PORT || env.TELEGRAM_BOT_PORT || '8000'
  const publicAppUrl = (process.env.VITE_PUBLIC_APP_URL || env.VITE_PUBLIC_APP_URL || '').trim()
  const publicAppHost = hostnameFromUrl(publicAppUrl)
  const hmrHost = hostnameFromUrl(process.env.VITE_HMR_HOST || env.VITE_HMR_HOST)
  const shouldUseSecureHmr = hmrHost && hmrHost !== 'localhost' && hmrHost !== '127.0.0.1'
  const shouldDisableTunnelHmr = !hmrHost && /\.ngrok-free\.(app|dev)$/.test(publicAppHost)

  const dynamicOgMetaPlugin = () => ({
    name: 'dynamic-og-meta',
    transformIndexHtml(html, ctx) {
      if (ctx?.req?.headers?.host) {
        const proto = ctx.req.headers['x-forwarded-proto'] || (ctx.req.connection?.encrypted ? 'https' : 'http');
        const origin = `${proto}://${ctx.req.headers.host}`;
        return html
          .replaceAll('http://localhost:5173', origin)
          .replaceAll('%VITE_PUBLIC_APP_URL%', origin);
      }
      return html;
    },
  });

  return {
    plugins: [
      react(),
      tailwindcss(),
      dynamicOgMetaPlugin(),
      kouprengPwaPlugin({ appId: 'user', swFilename: 'sw.js', enabled: mode !== 'telegram' }),
    ],
    envDir,
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      }
    },
    server: {
      host: true,
      port: Number(frontendUserPort),
      strictPort: true,
      allowedHosts: true,
      hmr: shouldUseSecureHmr
        ? {
            host: hmrHost,
            protocol: "wss",
            clientPort: 443,
          }
        : shouldDisableTunnelHmr
          ? false
          : undefined,
      proxy: {
        "/api": {
          target: `http://127.0.0.1:${backendPort}`,
          changeOrigin: true,
          headers: {
            Origin: `http://localhost:${frontendUserPort}`,
          },
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              proxyReq.setHeader('Origin', `http://localhost:${frontendUserPort}`)
              proxyReq.setHeader('origin', `http://localhost:${frontendUserPort}`)
            })
          },
        },
        "/uploads": {
          target: `http://127.0.0.1:${backendPort}`,
          changeOrigin: true,
        },
        "/telegram/webhook": {
          target: `http://127.0.0.1:${telegramBotPort}`,
          changeOrigin: true,
        },
      },
    },
    build: {
      outDir: mode === 'telegram' ? 'dist-telegram' : 'dist',
      copyPublicDir: mode !== 'telegram',
      rollupOptions: {
        input: fileURLToPath(new URL(mode === 'telegram' ? './telegram.html' : './index.html', import.meta.url)),
        output: {
          manualChunks(id) {
            const normalizedId = id.replaceAll('\\', '/');
            if (
              normalizedId.includes('node_modules/react/') ||
              normalizedId.includes('node_modules/react-dom/') ||
              normalizedId.includes('node_modules/scheduler/') ||
              normalizedId.includes('node_modules/react-router')
            ) {
              return 'vendor-react';
            }
            if (normalizedId.includes('node_modules/lucide-react/')) {
              return 'vendor-icons';
            }
            if (normalizedId.includes('node_modules/echarts/') || normalizedId.includes('node_modules/zrender/')) {
              return 'vendor-echarts';
            }
            if (normalizedId.includes('node_modules/three/') || normalizedId.includes('node_modules/@react-three/')) {
              return 'vendor-three';
            }
          },
        },
      },
    },
    test: {
      globals: true,
      environment: 'happy-dom',
      setupFiles: ['./src/test/setup.js'],
      server: {
        deps: {
          inline: [/@exodus\/bytes/, /html-encoding-sniffer/],
        },
      },
    },
  }
})
