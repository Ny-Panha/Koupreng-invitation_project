import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import process from 'node:process';
import { modernizationFixtures } from './support/modernizationFixtures';
import { signatureFixtures } from './support/signatureFixtures';
import { fixtures } from './support/studioFixtures';
import { installUxFixtures } from './support/uxFixtures';

const output = process.env.EXCELLENCE_OUTPUT || '../../docs/uxui/sss-plus-v3/evidence/v43';
const stage = process.env.EXCELLENCE_STAGE || 'after';

test('only the event dashboard requests the chart engine', async ({ page }) => {
  test.setTimeout(120000);
  await signatureFixtures(page);
  const requests = [];
  page.on('request', request => { if (/ChartRenderer/.test(request.url())) requests.push(request.url()); });
  for (const route of ['/app/events', '/app/events/new', ...['guests','budget','gifts','reports','rsvp','analytics','check-in'].map(route => `/app/events/101/${route}`)]) {
    await page.goto(route);
    await expect(page.locator('h1').first()).toBeVisible();
    await expect(page.locator('[aria-busy=true]')).toHaveCount(0);
    for (const disclosure of await page.locator('.event-collection-insights summary,.checkin-distribution summary').all()) await disclosure.click();
    expect(requests, route).toEqual([]);
    expect(await page.locator('.kp-chart').count(), route).toBe(0);
  }
  await page.goto('/app/events/101');
  await expect(page.locator('.kp-chart-canvas svg')).toBeVisible();
  expect(requests).toHaveLength(1);
});

test('wizard gates, back navigation, session recovery and one partial backend draft', async ({ page }) => {
  const { created } = await installUxFixtures(page);
  await page.goto('/app/events/new');
  await page.getByRole('button', { name: 'Birthday', exact: true }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByLabel(/Celebrant name/)).toBeVisible();
  await expect(page.getByLabel(/Groom name/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByLabel(/Event title/)).toBeFocused();
  await page.getByLabel(/Event title/).fill('A birthday to remember');
  await page.getByLabel(/Celebrant name/).fill('Sokha');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByLabel(/Event title/)).toHaveValue('A birthday to remember');
  await page.reload();
  await expect(page.getByLabel(/Event title/)).toHaveValue('A birthday to remember');
  expect((await new AxeBuilder({page}).include('.event-create').withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([]);
  await page.getByRole('button', { name: 'Save draft', exact: true }).dblclick();
  await expect(page).toHaveURL(/\/app\/events\/103$/);
  expect(created).toHaveLength(1);
  expect(created[0]).toMatchObject({ title:'A birthday to remember', eventType:'BIRTHDAY', hostName:'Sokha', visibility:'PRIVATE' });
});

test('all five wizard steps submit once and recover a failed cover upload', async ({page}) => {
  await page.setViewportSize({width:1440,height:1000});
  const {created} = await installUxFixtures(page);
  let fail = true;
  let releaseFirstUpload;
  const firstUpload = new Promise(resolve => { releaseFirstUpload = resolve; });
  await page.route('**/api/v1/invitations/103/media/cover', async route => {
    if (fail) {
      await firstUpload;
      return route.fulfill({ status: 503, json: { message: 'Fixture cover upload interrupted' } });
    }
    return route.fulfill({ json: { data: { id: 99, fileUrl: '/templates/event-essential.svg' } } });
  });
  await page.goto('/app/events/new');
  await page.getByRole('button',{name:'Birthday',exact:true}).click();
  await page.getByRole('button',{name:'Next',exact:true}).click();
  await page.getByLabel(/Event title/).fill('Sokha turns thirty');
  await page.getByLabel(/Celebrant name/).fill('Sokha');
  await page.locator('#event-photo-input').setInputFiles({name:'cover.png',mimeType:'image/png',buffer:await readFile(new URL('./support/fixtures/ticket-qr.png',import.meta.url))});
  await page.getByRole('button',{name:'Next',exact:true}).click();
  await expect(page.locator('#step-3-schedule')).toBeVisible();
  await page.getByLabel(/Event date/).fill('2026-12-20');
  await page.getByLabel(/Event time/).fill('17:30');
  await page.getByLabel('Venue', { exact: true }).fill('Garden House');
  await page.getByRole('button',{name:'Next',exact:true}).click();
  await page.getByRole('button',{name:/^(Select|Selected) Event Essential$/}).click();
  await page.getByRole('button',{name:'Next',exact:true}).click();
  await expect(page.locator('#step-5-review')).toBeVisible();
  await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'}));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.screenshot({path:`${output}/wizard-review-en-1440.png`});
  const uploadStarted = page.waitForRequest(request => request.url().endsWith('/invitations/103/media/cover'));
  await page.getByRole('button',{name:'Create event',exact:true}).click();
  try {
    await uploadStarted;
    await expect(page.getByRole('button', { name: 'Creating…' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Retry photo upload' })).toHaveCount(0);
  } finally { releaseFirstUpload(); }
  await expect(page.getByRole('button',{name:'Retry photo upload'})).toBeVisible();
  expect(created).toHaveLength(1);
  fail = false;
  await page.getByRole('button',{name:'Retry photo upload'}).click();
  await expect(page).toHaveURL(/\/app\/events\/103\/invitation$/);
  await expect(page.getByRole('heading',{name:'Invitation Studio',exact:true})).toBeVisible();
  await expect(page.getByRole('status').filter({hasText:'Event created'}).first()).toBeVisible();
  await expect(page.locator('#event-hostName')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Guided creation' })).toHaveCount(0);
  expect(created).toHaveLength(1);
  expect(created[0].eventType).toBe('BIRTHDAY');
});

test('failed studio autosave survives reload and recovers only after explicit restore', async ({page}) => {
  const {writes} = await fixtures(page);
  let failed = true;
  await page.route('**/api/v1/invitations/101', async route => {
    if (failed && route.request().method()==='PUT') return route.fulfill({status:503,json:{message:'Fixture autosave interrupted'}});
    return route.fallback();
  });
  await page.goto('/app/events/101/invitation');
  const title=page.getByRole('textbox',{name:'Main Title',exact:true});
  const original=await title.inputValue();
  await title.fill('Recover this after reload');
  await expect(page.locator('.studio-save-status')).toContainText('Save failed');
  expect(writes.filter(row=>row.kind==='invitation')).toHaveLength(0);
  page.on('dialog',dialog=>dialog.accept());
  await page.reload();
  await expect(page.getByRole('button',{name:'Restore draft',exact:true})).toBeVisible();
  await expect(title).toHaveValue(original);
  failed=false;
  await page.getByRole('button',{name:'Restore draft',exact:true}).click();
  await expect(title).toHaveValue('Recover this after reload');
  await expect(page.locator('.studio-save-status')).toContainText('Saved to server');
  expect(writes.findLast(row=>row.kind==='invitation').event.title).toBe('Recover this after reload');
});

test('contextual studio cancel, acknowledged save, library favorites and recovery', async ({ page }) => {
  test.setTimeout(120000);
  const { writes } = await fixtures(page);
  await page.goto('/app/events/101/invitation');
  const title = page.getByRole('textbox', {name:'Main Title',exact:true});
  const original = await title.inputValue();
  await page.getByRole('button', {name:'Focus section',exact:true}).first().click();
  const panel = page.getByRole('dialog');
  await panel.getByRole('textbox', {name:'Main Title',exact:true}).fill('A panel change');
  await page.waitForTimeout(1800);
  expect(writes.filter(row => row.kind === 'invitation')).toHaveLength(0);
  await panel.getByRole('button', {name:'Cancel',exact:true}).click();
  await page.getByRole('button', {name:/Confirm|Discard/,exact:false}).last().click();
  await expect(panel).not.toBeVisible();
  await expect(title).toHaveValue(original);
  await page.getByRole('button', {name:'Focus section',exact:true}).first().click();
  await panel.getByRole('textbox', {name:'Main Title',exact:true}).fill('Saved from contextual editor');
  expect((await new AxeBuilder({page}).include('.studio-context-modal').analyze()).violations).toEqual([]);
  await panel.getByRole('button', {name:'Save section',exact:true}).click();
  await expect(panel).not.toBeVisible();
  await expect(page.locator('.studio-save-status')).toContainText('Saved to server');
  expect(writes.findLast(row => row.kind === 'invitation').event.title).toBe('Saved from contextual editor');
  await page.getByRole('button', {name:/^Change template:/}).click();
  const library = page.getByRole('dialog');
  await library.getByRole('searchbox', {name:'Search designs'}).fill('no matching design 123');
  await expect(library.locator('.tc-grid article')).toHaveCount(0);
  await library.getByRole('button', {name:'Clear search input'}).click();
  const favorite = library.locator('.tc-favorite').first();
  await favorite.click();
  await expect(favorite).toHaveAttribute('aria-pressed','true');
  await library.getByRole('button', {name:/^Favorites/}).click();
  await expect(library.locator('.tc-grid article')).toHaveCount(1);
  await page.keyboard.press('Escape');
});

test('excellence before and after production captures', async ({ page }) => {
  test.setTimeout(240000);
  await mkdir(output, { recursive: true });
  const results = [], errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await modernizationFixtures(page);
  await signatureFixtures(page);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    for (const route of ['', 'guests', 'budget', 'reports', 'rsvp', 'analytics', 'gifts']) {
      const started = performance.now();
      await page.goto(`/app/events/101/${route}`);
      await expect(page.locator('h1').first()).toBeVisible();
      await expect(page.locator('[aria-busy=true]')).toHaveCount(0);
      if (!route) await expect(page.locator('.kp-chart-canvas svg')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      results.push({ route: route || 'dashboard', width, readyMs: Math.round(performance.now() - started), ...await page.evaluate(() => ({ chartEngine: performance.getEntriesByType('resource').some(row => /ChartRenderer/.test(row.name)), overflow: document.documentElement.scrollWidth > innerWidth + 1 })) });
      await page.screenshot({ path: `${output}/${stage}-${route || 'dashboard'}-${width}.png`, fullPage: true });
    }
  }
  await page.unrouteAll({ behavior: 'wait' });
  await fixtures(page);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    const started = performance.now();
    await page.goto('/app/events/101/invitation');
    await expect(page.locator('.invitation-studio')).toBeVisible();
    if (width >= 1024) await expect(page.locator('.invitation-studio iframe').first().contentFrame().locator('.kc-root')).toBeAttached({ timeout: 20000 });
    results.push({ route: 'studio', width, readyMs: Math.round(performance.now() - started) });
    await page.screenshot({ path: `${output}/${stage}-studio-${width}.png`, fullPage: true });
    await page.getByRole('button', { name: /^Change template:/ }).click();
    await expect(page.locator('.tc-grid')).toBeVisible();
    await page.screenshot({ path: `${output}/${stage}-library-${width}.png`, fullPage: true });
    await page.keyboard.press('Escape');
  }
  await page.unrouteAll({ behavior: 'wait' });
  await installUxFixtures(page);
  await page.goto('/app/events/new');
  await expect(page.locator('.event-type-grid')).toBeVisible();
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.screenshot({ path: `${output}/${stage}-wizard-${width}.png`, fullPage: true });
  }
  await writeFile(`${output}/${stage}-metrics.json`, JSON.stringify({ environment: 'Local Chromium production preview with synthetic HTTP fixtures; diagnostic readiness, not field CWV.', results, errors }, null, 2));
  expect(errors).toEqual([]);
});

test('responsive bilingual themes, keyboard panels, reflow and scoped Axe', async ({ browser }) => {
  test.setTimeout(360000);
  await mkdir(output, { recursive:true });
  const results = [], scans = [], errors = [];
  for (const lang of ['en','km']) for (const theme of ['light','dark']) {
    const context = await browser.newContext({reducedMotion:'reduce',timezoneId:'Asia/Phnom_Penh'});
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await signatureFixtures(page, {lang:lang === 'km' ? 'kh' : 'en'});
    await page.addInitScript(({lang,theme}) => { localStorage.setItem('koupreng.lang',lang); localStorage.setItem('koupreng.colorMode',theme); }, {lang,theme});
    for (const route of ['','guests','budget','reports']) {
      await page.setViewportSize({width:1440,height:1000});
      await page.goto(`/app/events/101/${route}`);
      await expect(page.locator('h1').first()).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('data-color-mode',theme);
      await expect(page.locator('[aria-busy=true]')).toHaveCount(0);
      for (const [width,height] of [[320,900],[375,900],[390,844],[430,932],[667,375],[768,1024],[1024,900],[1440,1000],[1920,1080]]) {
        await page.setViewportSize({width,height});
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
        results.push({lang,theme,route:route || 'dashboard',width,height,overflow});
        expect(overflow,`${lang}/${theme}/${route}/${width}`).toBe(false);
      }
      await page.setViewportSize({width:390,height:844});
      const axe = await new AxeBuilder({page}).include('#event-module-content').withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
      scans.push({lang,theme,route:route || 'dashboard',violations:axe.violations});
      await page.screenshot({path:`${output}/matrix-${route || 'dashboard'}-${lang}-${theme}-390.png`,fullPage:true});
    }
    await page.unrouteAll({behavior:'wait'});
    await fixtures(page,lang);
    await page.goto('/app/events/101/invitation');
    await expect(page.locator('.invitation-studio')).toBeVisible();
    for (const width of [320,375,390,430,667,768,1024,1440,1920]) {
      await page.setViewportSize({width,height:width === 667 ? 375 : 1000});
      results.push({lang,theme,route:'studio',width,overflow:await page.evaluate(() => document.documentElement.scrollWidth>innerWidth+1)});
    }
    await page.setViewportSize({width:390,height:844});
    await page.getByRole('button',{name:lang === 'en' ? 'Focus section' : 'ផ្ដោតលើផ្នែកនេះ',exact:true}).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    const modalBounds = await page.getByRole('dialog').boundingBox();
    expect(Math.round(modalBounds.width)).toBe(390);
    scans.push({lang,theme,route:'contextual-editor',violations:(await new AxeBuilder({page}).include('.studio-context-modal').withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations});
    await page.screenshot({path:`${output}/contextual-editor-${lang}-${theme}-390.png`});
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('button',{name:lang === 'en' ? 'Focus section' : 'ផ្ដោតលើផ្នែកនេះ',exact:true}).first()).toBeFocused();
    await page.getByRole('button',{name:lang === 'en' ? /^Change template:/ : /^ប្ដូរគំរូ:/}).click();
    await expect(page.locator('.tc-modal')).toBeVisible();
    scans.push({lang,theme,route:'library',violations:(await new AxeBuilder({page}).include('.tc-modal').withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations});
    await page.screenshot({path:`${output}/library-${lang}-${theme}-390.png`});
    await page.keyboard.press('Escape');
    await page.unrouteAll({behavior:'wait'});
    await installUxFixtures(page,lang);
    await page.goto('/app/events/new');
    for (const width of [320,375,390,430,667,768,1024,1440,1920]) {
      await page.setViewportSize({width,height:width === 667 ? 375 : 900});
      results.push({lang,theme,route:'wizard',width,overflow:await page.evaluate(() => document.documentElement.scrollWidth>innerWidth+1)});
    }
    for (const width of [720,360]) { // 1440 / 2 and / 4 CSS-pixel equivalents, not browser/device zoom certification.
      await page.setViewportSize({width,height:900});
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    }
    scans.push({lang,theme,route:'wizard',violations:(await new AxeBuilder({page}).include('.event-create').withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations});
    await page.screenshot({path:`${output}/wizard-${lang}-${theme}-360.png`,fullPage:true});
    await context.close();
  }
  await writeFile(`${output}/responsive-accessibility.json`,JSON.stringify({results,scans,errors,limits:'Automated Chromium and keyboard assertions. CSS reflow equivalents; no physical-device, screen-reader-user or complete WCAG certification.'},null,2));
  expect(results.filter(row=>row.overflow)).toEqual([]);
  expect(scans.filter(row=>row.violations.length)).toEqual([]);
  expect(errors).toEqual([]);
});

test('production preview readiness, layout shifts and long tasks', async ({page}) => {
  test.setTimeout(120000);
  await fixtures(page);
  await signatureFixtures(page);
  await page.setViewportSize({width:1440,height:1000});
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
  await page.addInitScript(() => {
    window.__v43Performance={cls:0,longTasks:[]};
    new PerformanceObserver(list=>{ for(const row of list.getEntries()) if(!row.hadRecentInput) window.__v43Performance.cls+=row.value; }).observe({type:'layout-shift',buffered:true});
    new PerformanceObserver(list=>window.__v43Performance.longTasks.push(...list.getEntries().map(row=>({start:row.startTime,duration:row.duration})))).observe({type:'longtask',buffered:true});
  });
  const samples=[];
  for(const repeat of [1,2,3]) for(const [name,route] of [['dashboard','/app/events/101'],['budget','/app/events/101/budget'],['studio','/app/events/101/invitation'],['template','/templates/khmer-celestial/preview']]) {
    const started=performance.now(); await page.goto(route);
    if(name==='dashboard') await expect(page.locator('.kp-chart-canvas svg')).toBeVisible();
    if(name==='budget') await expect(page.locator('.exp-table tbody tr').first()).toBeVisible();
    if(name==='studio') await expect(page.locator('.invitation-studio iframe').first().contentFrame().locator('.kc-root')).toBeAttached({timeout:20000});
    if(name==='template') await expect(page.locator('.kc-root')).toBeVisible({timeout:20000});
    await page.evaluate(()=>document.fonts.ready);
    samples.push({name,repeat,readyMs:Math.round(performance.now()-started),...await page.evaluate(()=>{
      const resources=performance.getEntriesByType('resource'), js=resources.filter(row=>/\.js(?:\?|$)/.test(row.name));
      return {...window.__v43Performance,jsRequests:js.length,jsEncodedBytes:js.reduce((sum,row)=>sum+row.encodedBodySize,0),chartEngine:js.some(row=>row.name.includes('ChartRenderer'))};
    })});
  }
  await writeFile(`${output}/performance.json`,JSON.stringify({environment:'Local Chromium production preview,1440x1000,reduced motion,HTTP cache disabled,synthetic backend,three samples. Diagnostic readiness/CLS/long-task observations; not field LCP/INP or device FPS.',samples},null,2));
  expect(samples.filter(row=>row.name!=='dashboard').every(row=>!row.chartEngine)).toBe(true);
});

test('contextual editor actions stay reachable in short and zoom-equivalent windows', async ({page}) => {
  await fixtures(page);
  await page.goto('/app/events/101/invitation');
  for(const [width,height] of [[320,568],[667,375],[360,225]]) {
    await page.setViewportSize({width,height});
    await page.getByRole('button',{name:'Focus section',exact:true}).first().click();
    const dialog=page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    const box=await dialog.getByRole('button',{name:'Save section',exact:true}).boundingBox();
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y+box.height,`${width}x${height}`).toBeLessThanOrEqual(height+1);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  }
});

test('PWA manifest keeps standalone identity and no private service-worker cache', async ({page,request}) => {
  await installUxFixtures(page);
  await page.goto('/app/events');
  const response=await request.get('/manifest.webmanifest');
  expect(response.ok()).toBe(true);
  const manifest=await response.json();
  expect(manifest.display).toBe('standalone');
  expect(manifest.scope).toBe('/');
  for(const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true);
  const boundaries=await page.evaluate(async()=>({registrations:(await navigator.serviceWorker.getRegistrations()).length,caches:await caches.keys()}));
  expect(boundaries).toEqual({registrations:0,caches:[]});
});
