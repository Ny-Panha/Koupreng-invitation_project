import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium, devices } from '../../../../apps/frontend-user/node_modules/playwright/index.mjs';
import { fixtures } from '../../../../apps/frontend-user/tests/e2e/support/studioFixtures.js';

const [label, userOrigin, adminOrigin] = process.argv.slice(2);
if (!/^[a-z-]+$/.test(label || '') || !userOrigin || !adminOrigin) {
  throw new Error('Usage: node measure-studio.mjs <label> <user preview URL> <admin preview URL>');
}

const output = name => new URL(`./${label}-${name}`, import.meta.url);
const profile = { ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' };
const browser = await chromium.launch();
const cold = [];
const warm = [];
const login = [];

async function throttle(page) {
  const client = await page.context().newCDPSession(page);
  await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await client.send('Network.emulateNetworkConditions', {
    offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 200_000,
  });
}

function installObservers() {
  const observations = { lcp: 0, layout: [], tasks: [], events: [] };
  window.studioLab = observations;
  for (const [type, consume] of [
    ['largest-contentful-paint', entry => { observations.lcp = Math.round(entry.startTime); }],
    ['layout-shift', entry => {
      if (!entry.hadRecentInput) observations.layout.push({ time: Math.round(entry.startTime), value: entry.value,
        sources: entry.sources.map(source => source.node?.classList ? [...source.node.classList].join(' ') : '') });
    }],
    ['longtask', entry => observations.tasks.push([Math.round(entry.startTime), Math.round(entry.duration)])],
    ['event', entry => observations.events.push([Math.round(entry.startTime), entry.duration, entry.interactionId])],
  ]) {
    if (PerformanceObserver.supportedEntryTypes.includes(type)) {
      new PerformanceObserver(list => list.getEntries().forEach(consume)).observe({ type, buffered: true, durationThreshold: 16 });
    }
  }
  const stages = [
    ['theme', 'html[data-color-mode]'], ['host', '.dash-wrapper--studio'],
    ['workspace', '.event-workspace.is-studio'], ['editor', '.invitation-studio'],
    ['preview-button', '.studio-action--preview'], ['preview-iframe', '.studio-preview-sheet iframe'],
  ];
  if (window === window.top && location.pathname.endsWith('/invitation')) {
    const observer = new MutationObserver(() => {
      for (const [name, selector] of stages) {
        if (!performance.getEntriesByName(`lab:${name}`, 'mark').length && document.querySelector(selector)) {
          performance.mark(`lab:${name}`);
        }
      }
      if (performance.getEntriesByName('lab:preview-iframe', 'mark').length) observer.disconnect();
    });
    observer.observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-color-mode'] });
  }
  addEventListener('pointerdown', event => {
    if (!event.target.closest('.studio-action--preview')) return;
    const start = performance.now();
    const gaps = [];
    window.studioLab.preview = { start, gaps };
    let last = start;
    const sample = time => {
      if (time > last) gaps.push(Math.round(time - last));
      last = time;
      if (time - start < 1800) requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  }, { capture: true });
}

async function openPreview(page) {
  await page.locator('.studio-action--preview').click();
  const iframe = page.locator('.studio-preview-sheet iframe');
  await iframe.waitFor({ timeout: 30_000 });
  await page.waitForFunction(() => !document.querySelector('.studio-preview-recovery'), undefined, { timeout: 30_000 });
  const ready = await page.evaluate(() => Math.round(performance.now() - window.studioLab.preview.start));
  await page.waitForFunction(() => performance.now() - window.studioLab.preview.start > 1900);
  const result = await page.evaluate(() => {
    const { lcp, layout, tasks, events, preview: { start, gaps } } = window.studioLab;
    const resources = performance.getEntriesByType('resource').filter(entry => entry.startTime < start).map(entry => ({
      name: new URL(entry.name).pathname.split('/').at(-1), start: Math.round(entry.startTime),
      end: Math.round(entry.responseEnd), bytes: entry.transferSize,
    }));
    let cls = 0;
    let burst = 0;
    let first = -Infinity;
    let previous = -Infinity;
    for (const entry of layout) {
      if (entry.time - previous >= 1000 || entry.time - first >= 5000) {
        burst = 0;
        first = entry.time;
      }
      previous = entry.time;
      burst += entry.value;
      cls = Math.max(cls, burst);
    }
    const sorted = [...gaps].sort((a, b) => a - b);
    return {
      lcp, cls: +cls.toFixed(4), layout, gaps, maxGap: sorted.at(-1), frameP50: sorted[Math.floor(sorted.length * .50)],
      frameP95: sorted[Math.floor(sorted.length * .95)],
      transferred: resources.reduce((total, resource) => total + resource.bytes, 0), resources,
      interaction: Math.max(0, ...events.filter(([time, , id]) => id && time >= start - 100 && time <= start + 1800).map(([, duration]) => duration)),
      tasks: tasks.filter(([time]) => time >= start - 5 && time <= start + 1800),
      navigation: Math.round(performance.getEntriesByType('navigation')[0].responseStart),
      marks: [...performance.getEntriesByType('mark'), ...performance.getEntriesByType('measure')]
        .filter(entry => /^(lab|koupreng):/.test(entry.name))
        .map(entry => ({ name: entry.name, at: Math.round(entry.startTime), duration: Math.round(entry.duration) })),
    };
  });
  const renderer = iframe.contentFrame().locator('.kc-root');
  await renderer.waitFor();
  const visual = await renderer.evaluate(async () => {
    const twoFrames = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    await twoFrames();
    const observedCanvasPaint = Math.round(performance.now());
    const fontsWereLoading = document.fonts.status === 'loading';
    await document.fonts.ready;
    await twoFrames();
    return {
      observedCanvasPaint, fontsWereLoading, observedFontPaint: Math.round(performance.now()),
      stages: performance.getEntriesByType('mark').filter(entry => entry.name.startsWith('koupreng:'))
        .map(entry => ({ name: entry.name, at: Math.round(entry.startTime) })),
      requests: performance.getEntriesByType('resource').map(entry => ({
        name: new URL(entry.name).pathname.split('/').at(-1), start: Math.round(entry.startTime),
        end: Math.round(entry.responseEnd), bytes: entry.transferSize,
      })),
    };
  });
  return { ready, ...result, visual };
}

try {
  for (const lang of ['en', 'km', 'en', 'km', 'en']) {
    const context = await browser.newContext({ ...profile, baseURL: userOrigin });
    try {
      const page = await context.newPage();
      await fixtures(page, lang);
      await page.addInitScript(installObservers);
      await throttle(page);
      await page.goto('/app/events/101/invitation');
      await page.locator('.studio-action--preview').waitFor();
      await page.waitForTimeout(1100);
      cold.push({ lang, ...await openPreview(page) });
      if (cold.length === 2) await page.screenshot({ path: fileURLToPath(output('studio-preview-km.jpg')), animations: 'disabled' });
      await page.locator('.studio-preview-sheet .k-modal-close-btn').click();
      await page.locator('.studio-preview-sheet').waitFor({ state: 'detached' });
      const { ready, maxGap, frameP50, frameP95, interaction } = await openPreview(page);
      warm.push({ lang, ready, maxGap, frameP50, frameP95, interaction });
      console.log(label, lang, cold.at(-1).lcp, cold.at(-1).ready, ready);
    } finally {
      await context.close();
    }
  }
  for (const [app, baseURL] of [['user', userOrigin], ['admin', adminOrigin]]) {
    for (let trial = 0; trial < 5; trial++) {
      const context = await browser.newContext({ ...profile, baseURL });
      try {
        const page = await context.newPage();
        await page.route('**/api/**', route => route.fulfill({ status: 401, json: { message: 'Signed out fixture' } }));
        await page.addInitScript(installObservers);
        await throttle(page);
        await page.goto('/login', { waitUntil: 'domcontentloaded' });
        await page.locator('input[type=password]').first().waitFor();
        await page.waitForTimeout(1500);
        login.push({ app, lcp: await page.evaluate(() => window.studioLab.lcp) });
      } finally {
        await context.close();
      }
    }
  }
  await writeFile(output('measurements.json'), JSON.stringify({ browser: browser.version(), cold, warm, login }, null, 2) + '\n');
} finally {
  await browser.close();
}
