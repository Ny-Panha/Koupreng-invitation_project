import { test,expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { mkdir,writeFile } from 'node:fs/promises';
import process from 'node:process';
import { modernizationFixtures } from './support/modernizationFixtures';
import { signatureFixtures } from './support/signatureFixtures';
import AxeBuilder from '@axe-core/playwright';

const output=fileURLToPath(new URL('../../../../output/modernization-v42/',import.meta.url));
const stage=process.env.SIGNATURE_STAGE || 'after';

test('capture signature workspaces against synthetic data',async ({page}) => {
  test.setTimeout(180000);
  await mkdir(output,{recursive:true});
  const measurements=[];
  const errors=[];
  page.on('pageerror',error => errors.push(error.message));
  await page.clock.setFixedTime(new Date('2026-11-30T03:00:00Z'));
  await modernizationFixtures(page);
  for(const width of [1440,390]) {
    await page.setViewportSize({width,height:width === 390 ? 844 : 1000});
    for(const route of ['','guests','budget','reports','rsvp','analytics','gifts','tickets/design']) {
      const started=performance.now();
      await page.goto(`/app/events/101/${route}`);
      await expect(page.locator('h1').first()).toBeVisible();
      if(route === 'tickets/design' && width < 768) await page.getByRole('button',{name:'Preview & export',exact:true}).click();
      if(route === 'tickets/design') await expect(page.locator('.ticket-preview canvas')).toBeVisible({timeout:20000});
      if(route === 'budget' && stage !== 'before') await expect(page.locator('.record-summary table').first()).toBeVisible();
      if(stage !== 'before') await expect(page.locator('.kp-chart-loading')).toHaveCount(0);
      if(route === 'budget' && width === 1440 && stage !== 'before') {
        const firstExpense=await page.locator('.exp-table tbody tr').first().boundingBox();
        expect(firstExpense.y+firstExpense.height).toBeLessThanOrEqual(1000);
      }
      await page.evaluate(() => document.fonts.ready);
      const readyMs=Math.round(performance.now()-started);
      await page.screenshot({path:`${output}/${stage}-${route.replace('/','-') || 'dashboard'}-${width}.png`,fullPage:true});
      if(width === 390) await page.screenshot({path:`${output}/${stage}-${route.replace('/','-') || 'dashboard'}-${width}-viewport.png`});
      measurements.push({route:route || 'dashboard',width,readyMs,overflow:await page.evaluate(() => document.documentElement.scrollWidth>innerWidth+1)});
    }
  }
  for(const [code,root] of [['khmer-floral-gold','.kfg-invitation'],['khmer-celestial','.kc-root'],['silk-heritage','.sh-cover']]) {
    await page.setViewportSize({width:1280,height:720});
    await page.goto(`/templates/${code}/preview`);
    await expect(page.locator(root).first()).toBeVisible({timeout:30000});
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1000);
    await page.screenshot({path:`${output}/${stage}-template-${code}.png`});
  }
  await writeFile(`${output}/${stage}-capture-metrics.json`,JSON.stringify(measurements,null,2));
  await writeFile(`${output}/${stage}-page-errors.json`,JSON.stringify(errors,null,2));
  expect(errors).toEqual([]);
});

test('inspect protected preview with fixture data',async ({page}) => {
  const errors=[];
  page.on('pageerror',error => errors.push(error.message));
  page.on('console',message => {if(message.type() === 'error') errors.push(message.text());});
  await modernizationFixtures(page);
  await page.goto('/templates/khmer-floral-gold/preview');
  try {await expect(page.locator('.kfg-invitation')).toBeVisible({timeout:15000});}
  finally {await writeFile(`${output}/preview-diagnostic.json`,JSON.stringify(errors,null,2));}
});

test('stable search geometry, one reset, mobile focus and nested navigation',async ({page}) => {
  test.setTimeout(90000);
  await signatureFixtures(page);
  for(const width of [320,390,1440]) {
    await page.setViewportSize({width,height:900});
    await page.goto('/app/events/101/guests');
    const search=page.locator('.guest-search-field input');
    await expect(search).toBeVisible();
    const before=await search.boundingBox();
    await search.fill('Example guest 31');
    await expect(page.getByText('Example guest 31',{exact:true})).toBeVisible();
    const after=await search.boundingBox();
    expect(after).toEqual(before);
    const clear=page.locator('.guest-search-field .k-search-clear-btn');
    const clearBox=await clear.boundingBox();
    expect(Math.abs(clearBox.y+clearBox.height/2-after.y-after.height/2)).toBeLessThanOrEqual(1);
    await clear.click();await expect(search).toBeFocused();await expect(search).toHaveValue('');
    await search.fill('Example');await search.press('Escape');await expect(search).toHaveValue('');
    await expect(page.locator('.guest-filter-reset:visible')).toHaveCount(1);
    if(width<768) {
      const trigger=page.locator('.guest-filter-trigger');await trigger.click();
      const dialog=page.getByRole('dialog',{name:'Guest filters'});await expect(dialog).toBeVisible();
      await dialog.getByRole('combobox',{name:'Group',exact:true}).selectOption({index:1});
      await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();await expect(trigger).toBeFocused();
      await page.getByRole('button',{name:'Toggle modules menu'}).click();
      const nav=page.getByRole('dialog',{name:'Event navigation'});await expect(nav).toBeVisible();
      await nav.getByRole('searchbox',{name:'Find an event tool'}).fill('ticket');
      await nav.getByRole('link',{name:'Digital tickets'}).click();
      await expect(page).toHaveURL(/\/tickets\/design$/);await expect(nav).not.toBeVisible();
      await expect(page.getByRole('navigation',{name:'Event breadcrumb'})).toContainText('Digital tickets');
      await page.goBack();await expect(page.locator('h1')).toHaveText('Guest list');
    }
  }
});

test('chart data, currency deep links and report filter history stay consistent',async ({page}) => {
  await page.setViewportSize({width:1440,height:1000});
  await signatureFixtures(page);
  await page.goto('/app/events/101/budget?currency=KHR');
  await expect(page.locator('.budget-balance-amount')).toContainText('70,000');
  await page.getByRole('link',{name:'Open financial report'}).click();
  await expect(page.getByRole('combobox',{name:'Currency',exact:true})).toHaveValue('KHR');
  await expect(page.locator('.report-currency-overview')).toHaveCount(1);
  await expect(page.locator('.report-currency-overview')).toContainText('KHR');
  await page.getByRole('combobox',{name:'Report',exact:true}).selectOption('income');
  await expect(page.locator('.report-currency-overview')).toHaveCount(1);
  await expect(page.locator('.report-currency-overview')).toContainText('KHR');
  await page.getByRole('combobox',{name:'Report',exact:true}).selectOption('all');
  await page.reload();await expect(page.getByRole('combobox',{name:'Currency',exact:true})).toHaveValue('KHR');
  await page.goBack();await expect(page).toHaveURL(/budget\?currency=KHR$/);
  await page.goto('/app/events/101/');
  await expect(page.locator('.overview-rsvp .kp-chart-canvas svg')).toBeVisible();
  const legendColors=await page.locator('.overview-rsvp .kp-legend-swatch').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).backgroundColor));
  expect(legendColors).toHaveLength(3);
  const plotColors=await page.locator('.overview-rsvp .kp-chart-canvas svg path').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).fill));
  for(const color of legendColors) expect(plotColors).toContain(color);
  await expect(page.locator('.event-workspace-nav a[aria-current="page"]')).toHaveText('Dashboard');
  const chart=page.locator('.overview-rsvp .kp-chart');
  await chart.locator('summary').click();await expect(chart.getByRole('table')).toContainText('10');
  await page.evaluate(() => {window.scrollTo(0,0);});
  await page.screenshot({path:`${output}/dashboard-chart-1440.png`,fullPage:true});
  await page.goto('/app/events/101/analytics');
  await expect(page.locator('.analytics-charts')).toHaveCount(0);
  await expect(page.getByRole('table',{name:'Daily attendance records'})).toBeVisible();
  await expect(page.locator('.analytics-totals')).toContainText('48.4%');
  await page.screenshot({path:`${output}/attendance-chart-1440.png`,fullPage:true});
  expect((await new AxeBuilder({page}).include('#event-module-content').analyze()).violations).toEqual([]);
});

test('responsive navigation, charts and controls across bilingual themes',async ({page}) => {
  test.setTimeout(180000);
  const measurements=[];
  for(const lang of ['en','kh']) {
    await signatureFixtures(page,{lang});
    for(const route of ['','guests','budget','reports','rsvp','analytics','gifts']) {
      await page.goto(`/app/events/101/${route}`);await expect(page.locator('h1').first()).toBeVisible();
      if(await page.locator('html').getAttribute('data-color-mode') !== (lang === 'kh' ? 'dark' : 'light')) await page.locator('.app-theme-toggle:visible').click();
      for(const width of [320,360,375,390,414,430,600,768,820,1024,1280,1440,1920]) {
        await page.setViewportSize({width,height:900});
        const overflow=await page.evaluate(() => document.documentElement.scrollWidth>innerWidth+1);
        measurements.push({lang,route:route || 'dashboard',width,overflow});
        expect(overflow,`${lang} ${route} ${width}`).toBe(false);
      }
      await page.setViewportSize({width:390,height:844});await page.evaluate(() => document.fonts.ready);
      await page.screenshot({path:`${output}/responsive-${route || 'dashboard'}-${lang}-390.png`});
      expect((await new AxeBuilder({page}).include('#event-module-content').analyze()).violations).toEqual([]);
    }
  }
  await writeFile(`${output}/responsive-matrix.json`,JSON.stringify(measurements,null,2));
});

test('bounded production-preview performance comparison',async ({page}) => {
  test.skip(!process.env.SIGNATURE_BASELINE_URL,'Supply the separately built authorized baseline preview.');
  test.setTimeout(180000);
  await signatureFixtures(page);
  await page.setViewportSize({width:1440,height:1000});
  // Freeze business dates without replacing native performance/RAF measurements.
  await page.addInitScript(() => {
    const NativeDate=Date,fixed=NativeDate.parse('2026-11-30T03:00:00Z');
    window.Date=class extends NativeDate {constructor(...args){super(...(args.length ? args : [fixed]));}static now(){return fixed;}};
  });
  const session=await page.context().newCDPSession(page);
  await session.send('Network.enable');await session.send('Network.setCacheDisabled',{cacheDisabled:true});
  await page.addInitScript(() => {
    window.__signatureLongTasks=[];
    new PerformanceObserver(list => window.__signatureLongTasks.push(...list.getEntries().map(entry => ({start:entry.startTime,duration:entry.duration})))).observe({type:'longtask',buffered:true});
  });
  const samples=[];
  for(const [stage,origin] of [['before',process.env.SIGNATURE_BASELINE_URL],['after',process.env.SIGNATURE_URL || 'http://127.0.0.1:4177']]) {
    for(const route of ['','budget','invitation']) for(let repeat=1;repeat<=3;repeat++) {
      const started=performance.now();await page.goto(`${origin}/app/events/101/${route}`);
      if(route === 'invitation') {
        await expect(page.locator('.invitation-studio')).toBeVisible();
        await expect(page.locator('.invitation-studio iframe').first().contentFrame().locator('.kc-root')).toBeAttached({timeout:30000});
      } else {
        await expect(page.locator('h1').first()).toBeVisible();
        if (!route && (stage === 'after' || process.env.SIGNATURE_BASELINE_DASHBOARD_CHART === '1')) {
          await expect(page.locator('.kp-chart-canvas svg').first()).toBeVisible();
        }
      }
      await page.evaluate(() => document.fonts.ready);
      samples.push({stage,route:route || 'dashboard',repeat,readyMs:Math.round(performance.now()-started),...await page.evaluate(() => {
        const resources=performance.getEntriesByType('resource'),js=resources.filter(entry => /\.js(?:\?|$)/.test(entry.name));
        return {jsRequests:js.length,jsEncodedBytes:js.reduce((sum,entry) => sum+entry.encodedBodySize,0),chartEngineRequested:js.some(entry => /ChartRenderer|vendor-echarts/.test(entry.name)),longTasks:window.__signatureLongTasks};
      })});
    }
  }
  expect(samples.every(row => row.jsRequests>0)).toBe(true);
  expect(samples.filter(row => row.stage === 'after' && row.route !== 'dashboard').every(row => !row.chartEngineRequested)).toBe(true);
  expect(samples.filter(row => row.route === 'invitation').every(row => !row.chartEngineRequested)).toBe(true);
  await page.goto('/app/events/101/budget');await expect(page.locator('.record-summary table')).toBeVisible();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.getByRole('button',{name:/KHR/}).click();
  const frameIntervals=await page.evaluate(() => new Promise(resolve => {
    const frames=[];let previous=performance.now();
    const frame=now => {frames.push(now-previous);previous=now;if(frames.length<60) requestAnimationFrame(frame);else resolve(frames);};requestAnimationFrame(frame);
  }));
  await writeFile(`${output}/performance-comparison.json`,JSON.stringify({environment:'Local Chromium production previews; same fixtures, fonts, viewport, fixed date and disabled HTTP cache; warm OS cache; three samples per route. Readiness includes current charts or the Studio template. Not field Core Web Vitals or physical-device FPS.',samples,frameIntervals},null,2));
});

test('zoom-equivalent reflow and short dialog actions remain usable',async ({browser,baseURL}) => {
  for(const zoom of [2,4]) {
    const context=await browser.newContext({baseURL,viewport:{width:1280/zoom,height:900/zoom},deviceScaleFactor:zoom,reducedMotion:'reduce',timezoneId:'Asia/Phnom_Penh'});
    try {
      const page=await context.newPage();await signatureFixtures(page,{lang:'km'});
      for(const route of ['guests','budget','reports']) {
        await page.goto(`/app/events/101/${route}`);await expect(page.locator('h1').first()).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1)).toBe(true);
      }
      if(zoom === 2) {
        await page.goto('/app/events/101/guests');await page.getByRole('button',{name:'បន្ថែមភ្ញៀវ',exact:true}).first().click();
        const dialog=page.getByRole('dialog',{name:'បន្ថែមភ្ញៀវ',exact:true});
        await expect(dialog.locator('.k-modal-footer')).toBeInViewport();
        await page.screenshot({path:`${output}/zoom-200-equivalent-dialog.png`});
      }
    } finally {await context.close();}
  }
});

test('collection status summary filters the complete authorized event list',async ({page}) => {
  await signatureFixtures(page);await page.setViewportSize({width:1440,height:1000});
  await page.goto('/app/events');await expect(page.locator('h1')).toHaveText('My Events');
  const overview=page.locator('.event-collection-insights');await overview.locator('summary').first().click();
  await expect(overview.getByRole('table')).toBeVisible();
  await expect(overview.locator('.kp-chart')).toHaveCount(0);
  await overview.getByRole('button',{name:'Draft',exact:true}).click();
  await expect(page).toHaveURL(/status=DRAFT/);
  await expect(overview.getByRole('button',{name:'Draft',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.evaluate(() => {window.scrollTo(0,0);});
  await page.screenshot({path:`${output}/collection-overview-1440.png`,fullPage:true});
});
