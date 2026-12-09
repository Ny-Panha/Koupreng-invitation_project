import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.resolve(__dirname, '..');
const ROOT_DIR = path.resolve(APP_DIR, '../..');
const require = createRequire(path.join(APP_DIR, 'package.json'));
const { chromium } = require('@playwright/test');

const PORT = 4197;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const OUT_DIR = process.env.POSTER_OUT_DIR
  ? path.resolve(ROOT_DIR, process.env.POSTER_OUT_DIR)
  : path.join(APP_DIR, 'public/images/marketing/previews');
const DIST_DIR = path.resolve(ROOT_DIR, process.env.POSTER_DIST_DIR || 'apps/frontend-user/dist');

const TARGETS = [
  { id: 'khmer-floral-gold', renderer: 'KhmerFloralGoldLayout', aliases: ['KHMER_FLORAL_GOLD'], source: 'static' },
  { id: 'royal-garden-cinematic', renderer: 'RoyalGardenCinematicLayout', aliases: ['ROYAL_GARDEN_CINEMATIC'], source: 'static' },
  { id: 'silk-heritage', renderer: 'SilkHeritageLayout', aliases: ['SILK_HERITAGE', 'classic', 'luxury', 'modern-khmer', 'vintage-gold'], source: 'static' },
  { id: 'khmer-celestial', renderer: 'KhmerCelestialLayout', aliases: ['KHMER_CELESTIAL', '10'], source: 'static' },
  { id: 'emerald-canva-luxe-wedding', renderer: 'EmeraldLuxeLayout', aliases: ['emerald-luxe', 'emerald-royal-luxe', 'emerald_royal_luxe', 'emerald-luxe-wedding', '2', '9', 'EMERALD_GREEN'], source: 'static' },
  { id: 'the-digital-yes-wedding', renderer: 'DigitalYesLayout', aliases: ['the-digital-yes', 'digital-yes', '7', 'GOLD_LUXURY'], source: 'static' },
  { id: 'withjoy-modern-portal', renderer: 'WithJoyPortalLayout', aliases: ['3'], source: 'static' },
  { id: 'bliss-editorial-wedding', renderer: 'BlissEditorialLayout', aliases: ['4'], source: 'static' },
  { id: 'royal-khmer-wedding', renderer: 'KhmerCelestialLayout', aliases: ['royal-khmer', 'royal', '1', 'RUBY_RED', 'ROYAL_KHMER'], source: 'static' },
  { id: 'cover-khmer-golden-wedding', renderer: 'CanvaKhmerWeddingTemplate', aliases: ['CHAMPAGNE'], source: 'static' },
  { id: 'khmer-golden-canva-inspired-wedding', renderer: 'CanvaKhmerWeddingTemplate', aliases: ['5', 'KHMER_GOLDEN'], source: 'static' },
  {
    id: 'event-essential',
    renderer: 'TemplateExperience',
    aliases: ['koupreng-demo-wedding', '8'],
    source: 'api',
    apiData: {
      id: 30,
      code: 'event-essential',
      slug: 'event-essential',
      name: 'Event Essential',
      status: 'ACTIVE',
      category: 'MINIMALIST',
      premium: false,
      price: 0,
      currency: 'USD',
      supportedEventTypes: ['WEDDING', 'ENGAGEMENT', 'BIRTHDAY', 'ANNIVERSARY', 'CORPORATE', 'OTHER'],
      supportedLanguages: ['KH', 'EN', 'BOTH'],
    },
  },
];

async function startServer() {
  const relDist = path.relative(APP_DIR, DIST_DIR).replace(/\\/g, '/');
  const proc = spawn('node', [
    'node_modules/vite/bin/vite.js',
    'preview',
    '--outDir', relDist,
    '--host', '127.0.0.1',
    '--port', String(PORT),
    '--strictPort',
  ], { cwd: APP_DIR, stdio: 'pipe' });

  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(BASE_URL);
      if (res.ok) return proc;
    } catch {
      // Wait for Vite preview to bind
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  proc.kill();
  throw new Error('Preview server failed to start for poster generation');
}

async function pngToWebp(page, pngBuffer, width, height) {
  const dataUrl = `data:image/png;base64,${pngBuffer.toString('base64')}`;
  const webpDataUrl = await page.evaluate(async ({ src, w, h }) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL('image/webp', 0.88);
  }, { src: dataUrl, w: width, h: height });
  const base64 = webpDataUrl.split(',')[1];
  return Buffer.from(base64, 'base64');
}

await mkdir(OUT_DIR, { recursive: true });
const server = await startServer();
const browser = await chromium.launch({ headless: true });
const entries = [];
const captures = new Map();

try {
  for (const target of TARGETS) {
    for (const lang of ['km', 'en']) {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        reducedMotion: 'reduce',
      });
      const page = await context.newPage();
      await page.addInitScript((locale) => {
        localStorage.setItem('koupreng.lang', locale);
      }, lang);

      await page.route('**/api/**', (route) => {
        const url = route.request().url();
        if (target.source === 'api' && url.includes('/api/v1/templates/')) {
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ data: target.apiData }),
          });
        }
        if (url.includes('/api/v1/templates/')) {
          return route.fulfill({
            status: 503,
            contentType: 'application/json',
            body: JSON.stringify({ error: 'Use canonical local static demo' }),
          });
        }
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: {} }) });
      });

      const routeUrl = `${BASE_URL}/templates/${encodeURIComponent(target.id)}?embed=demo&lang=${lang}`;
      await page.goto(routeUrl, { waitUntil: 'domcontentloaded' });
      const renderer = page.locator(`[data-template-id="${target.id}"]`);
      await renderer.waitFor({ state: 'attached', timeout: 20000 });
      await page.waitForFunction(id => {
        const node = document.querySelector(`[data-template-id="${id}"]`);
        return node?.firstElementChild && !node.querySelector('.k-loading-region, .kp-template-unavailable');
      }, target.id, { timeout: 20000 });
      await page.evaluate(async () => {
        await document.fonts.ready;
        const imgs = Array.from(document.querySelectorAll('img'));
        await Promise.all(imgs.map((img) => {
          if (img.complete) {
            if (!img.naturalWidth) throw new Error(`Broken poster image: ${img.getAttribute('src')}`);
            return Promise.resolve();
          }
          // Offscreen lazy images are not part of the first page capture.
          if (img.loading === 'lazy') return Promise.resolve();
          return new Promise((resolve, reject) => {
            const finish = (error) => {
              clearTimeout(timer);
              img.removeEventListener('load', loaded);
              img.removeEventListener('error', failed);
              if (error) reject(error); else resolve();
            };
            const loaded = () => finish();
            const failed = () => finish(new Error(`Broken poster image: ${img.getAttribute('src')}`));
            const timer = setTimeout(() => finish(new Error(`Poster image timed out: ${img.getAttribute('src')}`)), 10000);
            img.addEventListener('load', loaded, { once: true });
            img.addEventListener('error', failed, { once: true });
          });
        }));
      });
      // Allow any entrance layout to settle at deterministic first screen
      await page.waitForTimeout(900);

      // Pause/mute any media if present
      await page.evaluate(() => {
        document.querySelectorAll('audio, video').forEach((m) => {
          try { m.pause(); m.muted = true; } catch {}
        });
      });

      const pngBuffer = await page.screenshot({ animations: 'disabled' });
      const webp390 = await pngToWebp(page, pngBuffer, 390, 844);
      const webp780 = await pngToWebp(page, pngBuffer, 780, 1688);

      const file390 = `${target.id}-${lang}-390.webp`;
      const file780 = `${target.id}-${lang}-780.webp`;
      captures.set(file390, webp390);
      captures.set(file780, webp780);

      const sha390 = createHash('sha256').update(webp390).digest('hex');
      const sha780 = createHash('sha256').update(webp780).digest('hex');

      const diagnostics = await page.evaluate(() => ({
        unavailable: Boolean(document.querySelector('.kp-template-unavailable, main.public-state')),
        rendererAlerts: Array.from(document.querySelectorAll('[data-template-id] [role="alert"]')).map(node => node.textContent.trim()),
        brokenImages: Array.from(document.querySelectorAll('img')).filter((img) => img.complete && img.naturalWidth === 0).map((img) => img.getAttribute('src')),
        headingText: (document.querySelector('h1, h2')?.textContent || '').trim().slice(0, 80),
      }));
      if (diagnostics.unavailable || diagnostics.brokenImages.length || diagnostics.rendererAlerts.length) {
        throw new Error(`Unable to capture ${target.id}/${lang}, ${JSON.stringify(diagnostics)}`);
      }

      entries.push({
        templateIdentity: target.id,
        aliases: target.aliases,
        renderer: target.renderer,
        locale: lang,
        viewport: '390x844',
        files: {
          '390w': `/images/marketing/previews/${file390}`,
          '780w': `/images/marketing/previews/${file780}`,
        },
        sha256: { '390w': sha390, '780w': sha780 },
        bytes: { '390w': webp390.length, '780w': webp780.length },
        diagnostics,
      });

      await context.close();
    }
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    captureCommand: 'node apps/frontend-user/scripts/generate-template-posters.mjs',
    viewport: '390x844',
    format: 'webp (390w, 780w, quality 0.88)',
    count: entries.length,
    entries,
  };
  for (const [filename, buffer] of captures) await writeFile(path.join(OUT_DIR, filename), buffer);
  await writeFile(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`Generated ${entries.length} real first-page posters in ${OUT_DIR}`);
} finally {
  await browser.close();
  server.kill();
}
