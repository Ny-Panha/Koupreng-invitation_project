import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import process from 'node:process'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { BlockList, isIPv4 } from 'node:net'
import { networkInterfaces } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { kouprengPwaPlugin } from './src/shared/pwa/viteServiceWorkerPlugin.mjs'

const envDir = fileURLToPath(new URL('../../', import.meta.url))

function localGiftPreview() {
  const file = 'pink-palace-demo-gift-qr.webp'
  const asset = fileURLToPath(new URL(`../../.local-demo/${file}`, import.meta.url))
  return {
    name: 'koupreng-local-gift-preview',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(`/__local-demo/${file}`, (req, res) => {
        const localHost = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '')
        const localClient = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
        if (!localHost || !localClient || req.method !== 'GET' || req.headers['sec-fetch-site'] !== 'same-origin'
          || req.headers['sec-fetch-dest'] !== 'image' || !existsSync(asset)) {
          res.statusCode = 404
          res.end()
          return
        }
        res.setHeader('Content-Type', 'image/webp')
        res.setHeader('Cache-Control', 'private, no-store')
        res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
        createReadStream(asset).on('error', () => res.destroy()).pipe(res)
      })
    },
  }
}

function localMatchaWeddingPreview(env) {
  const appData = process.env.LOCALAPPDATA;
  const directory = process.env.KOUPRENG_MATCHA_LOCAL_DEMO_DIR || (appData && join(appData, 'Koupreng', 'Angkor Matcha Silk', 'Rebuilt demo'));
  if (!directory || !existsSync(join(directory, 'config.json'))) return null;
  const files = /^(config\.json|soundtrack\.mp3|film\.(?:mp4|webm)|film-compat\.webm|film-poster\.webp|catalog\.webp|map\.webp|(?:cover|reveal|reading)(?:-mobile)?\.webp|photo-[1-8]\.webp|gallery-(?:0[1-9]|1[0-9]|2[0-7])-(?:full|preview)\.webp|lettering-(?:couple|monogram|monogram-detail|save|title)-(?:km|en)\.webp)$/;
  const lanHost = process.env.KOUPRENG_MATCHA_LAN_HOST || env.KOUPRENG_MATCHA_LAN_HOST || '';
  const lanToken = process.env.KOUPRENG_MATCHA_LAN_TOKEN || env.KOUPRENG_MATCHA_LAN_TOKEN || '';
  const trustLanSubnet = (process.env.KOUPRENG_MATCHA_LAN_TRUST_SUBNET ?? env.KOUPRENG_MATCHA_LAN_TRUST_SUBNET) === '1';
  const lanLinkEnabled = /^[a-f0-9]{32,64}$/.test(lanToken);
  const lanInterface = (trustLanSubnet || lanLinkEnabled) && /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(lanHost)
    && Object.values(networkInterfaces()).flat().find(entry => entry?.family === 'IPv4' && !entry.internal && entry.address === lanHost && entry.cidr);
  const lanSubnet = new BlockList();
  if (lanInterface) lanSubnet.addSubnet(lanHost, Number(lanInterface.cidr.split('/')[1]), 'ipv4');
  const cookieName = 'koupreng-matcha-preview';
  const lanRequest = req => {
    const client = req.socket.remoteAddress?.replace(/^::ffff:/, '') || '';
    return lanInterface && req.headers.host?.split(':')[0] === lanHost
      && req.socket.localAddress?.replace(/^::ffff:/, '') === lanHost && isIPv4(client) && lanSubnet.check(client, 'ipv4')
      && !req.headers['x-forwarded-for'] && !req.headers.forwarded;
  };
  const openLanPreview = (req, res, next) => {
    if (!lanLinkEnabled || req.method !== 'GET' || !/^\/templates\/angkor-matcha-silk(?:\/demo)?\/?(?:\?|$)/.test(req.url || '') || !lanRequest(req)) return next();
    const url = new URL(req.url, 'http://localhost');
    if (url.searchParams.get('matchaPreview') !== lanToken) return next();
    url.searchParams.delete('matchaPreview');
    res.writeHead(303, {
      Location: url.pathname + url.search,
      'Set-Cookie': `${cookieName}=${lanToken}; Path=/__local-demo/matcha; HttpOnly; SameSite=Strict; Max-Age=43200`,
      'Cache-Control': 'private, no-store',
      'Referrer-Policy': 'no-referrer',
    });
    res.end();
  };
  const serve = (req, res, file, next) => {
    const host = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '');
    const client = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
    const asset = files.test(file) ? join(directory, file) : null;
    const site = req.headers['sec-fetch-site'];
    const loopback = host && client && site === 'same-origin';
    const lan = !next && lanRequest(req) && (!site || site === 'same-origin')
      && (trustLanSubnet || (lanLinkEnabled && req.headers.cookie?.split(/;\s*/).includes(`${cookieName}=${lanToken}`)));
    if ((!loopback && !lan) || !['GET', 'HEAD'].includes(req.method) || !asset || !existsSync(asset)) {
      if (next) return next();
      res.statusCode = 404;
      return res.end();
    }
    const extension = file.split('.').at(-1);
    res.setHeader('Content-Type', { json: 'application/json; charset=utf-8', mp3: 'audio/mpeg', mp4: 'video/mp4', webm: 'video/webm', webp: 'image/webp' }[extension]);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    let streamOptions;
    if (extension === 'mp4' || extension === 'webm' || extension === 'mp3') {
      const size = statSync(asset).size;
      res.setHeader('Accept-Ranges', 'bytes');
      if (req.headers.range) {
        const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
        const [, first, last] = range || [];
        const start = first ? Number(first) : Math.max(0, size - Number(last));
        const end = first && last ? Math.min(size - 1, Number(last)) : size - 1;
        if (!range || (!first && !last) || !Number.isSafeInteger(start) || start > end) {
          res.statusCode = 416;
          res.setHeader('Content-Range', `bytes */${size}`);
          return res.end();
        }
        res.statusCode = 206;
        res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
        res.setHeader('Content-Length', end - start + 1);
        streamOptions = { start, end };
      } else res.setHeader('Content-Length', size);
    }
    if (req.method === 'HEAD') return res.end();
    const stream = createReadStream(asset, streamOptions);
    res.on('close', () => stream.destroy());
    stream.on('error', () => res.destroy()).pipe(res);
  };
  return {
    name: 'koupreng-local-matcha-wedding-preview', apply: 'serve',
    configureServer(server) {
      server.middlewares.use(openLanPreview);
      server.middlewares.use('/__local-demo/matcha', (req, res) => serve(req, res, (req.url || '').replace(/^\//, '')));
      server.middlewares.use('/templates/angkor-matcha-silk/cinematic-catalog.webp', (req, res, next) => serve(req, res, 'catalog.webp', next));
    },
  };
}

function directRoutePreload() {
  return {
    name: 'koupreng-direct-route-preload',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        if (!bundle) return;
        const chunks = Object.values(bundle).filter(item => item.type === 'chunk');
        const entryAssets = (modules, includeCore = false) => {
          const selected = chunks.filter(chunk => {
            const sources = [chunk.facadeModuleId, ...Object.keys(chunk.modules)].filter(Boolean);
            return (includeCore && /^assets\/vendor-(react|icons)-/.test(chunk.fileName))
              || sources.some(source => modules.some(module => source.replaceAll('\\', '/').endsWith(module)));
          });
          return {
            modules: selected.map(chunk => `/${chunk.fileName}`),
            styles: Array.from(new Set(selected.flatMap(chunk => [...(chunk.viteMetadata?.importedCss || [])])), file => `/${file}`),
          };
        };
        const studio = entryAssets(['/layouts/HostShell.jsx', '/workspace/EventWorkspace.jsx',
          '/workspace/EventInvitation.jsx', '/invitations/InvitationEditFeature.jsx',
          '/invitations/InvitationForm.jsx', '/api/templateCatalogApi.js']);
        const preview = entryAssets(['/wedding-site/mountStudioPreview.jsx', '/wedding-site/WeddingSite.jsx',
          '/experience/TemplateExperience.jsx', '/experience/config/templateExperienceContent.js'], true);
        const app = entryAssets(['/app/mountApp.jsx'], true);
        const embeddedCelestial = entryAssets(['/KhmerCelestial/KhmerCelestialLayout.jsx']);
        const login = entryAssets(['/components/AuthEntryLayout.jsx', '/pages/auth/LoginPage.jsx']);
        const register = entryAssets(['/components/AuthEntryLayout.jsx', '/pages/auth/RegisterPage.jsx']);
        const oliveDemo = entryAssets(['/templates/pages/TemplateDemoFeature.jsx', '/experience/TemplateExperience.jsx',
          '/creative/CreativeInvitation.jsx', '/creative/olive/OliveRoyaleInvitation.jsx']);
        // Preload the route entry points while the normal bootstrap loads. The
        // router still owns evaluation, authorization and all data requests.
        return html.replace('<!-- koupreng-route-preload -->', `<script>(() => {
          const path = location.pathname;
          const studio = window.parent === window && /^\\/app\\/events\\/\\d+\\/invitation\\/?$/.test(path);
          const params = new URLSearchParams(location.search);
          const preview = window.parent !== window && /^\\/templates\\/[^/]+\\/preview\\/?$/.test(path)
            && params.get('embed') === 'true' && params.get('studio') === 'true'
            && params.get('previewOrigin') === location.origin;
          const base = preview ? ${JSON.stringify(preview)} : ${JSON.stringify(app)};
          const route = studio ? ${JSON.stringify(studio)} : /^\\/login\\/?$/i.test(path) ? ${JSON.stringify(login)} : /^\\/register\\/?$/i.test(path) ? ${JSON.stringify(register)}
            : /^\\/templates\\/angkor-olive-royale(?:\\/demo)?\\/?$/.test(path) ? ${JSON.stringify(oliveDemo)} : null;
          const renderer = preview && /^\\/templates\\/khmer-celestial\\/preview\\/?$/.test(path) ? ${JSON.stringify(embeddedCelestial)} : null;
          for (const href of new Set([...base.modules, ...(route?.modules || []), ...(renderer?.modules || [])])) {
            const link = document.createElement('link');
            link.rel = 'modulepreload';
            link.href = href;
            link.crossOrigin = 'anonymous';
            document.head.appendChild(link);
          }
          for (const href of new Set([...base.styles, ...(route?.styles || []), ...(renderer?.styles || [])])) {
            const link = document.createElement('link');
            link.rel = 'preload';
            link.as = 'style';
            link.href = href;
            link.crossOrigin = 'anonymous';
            document.head.appendChild(link);
          }
        })();</script>`);
      },
    },
  };
}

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
      localGiftPreview(),
      localMatchaWeddingPreview(env),
      mode !== 'telegram' && directRoutePreload(),
      kouprengPwaPlugin({
        appId: 'user',
        swFilename: 'sw.js',
        enabled: mode !== 'telegram',
        offlineEntry: 'src/pages/marketing/HomePage.jsx',
        offlineEntries: ['src/app/mountApp.jsx'],
      }),
    ],
    envDir,
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      }
    },
    server: {
      fs: { deny: ['.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml', '**/.git/**', '**/.local-demo/**'] },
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
