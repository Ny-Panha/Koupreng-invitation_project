import { test, expect } from '@playwright/test';
import { installUxFixtures } from './support/uxFixtures';
import { fixtures as studioFixtures } from './support/studioFixtures';
import { chooseStudioSection } from './support/studioNavigationActions';
import { CANONICAL_TEMPLATE_PREVIEWS } from '../../src/features/templates/model/templateFirstPagePreviews';
import { STUDIO_TABS } from '../../src/features/invitations/studio/studioNavigation';
import { mkdir, writeFile } from 'node:fs/promises';

test('catalog progressive loading survives reload, direct links and browser history', async ({ page }) => {
  await installUxFixtures(page);
  await page.route('**/api/v1/templates', route => route.fulfill({ json: { data: Array.from({length:30}, (_, i) => ({
    id:1000+i, code:`audit-design-${i}`, name:`Audit design ${String(i).padStart(2,'0')}`, status:'ACTIVE', category:'MODERN', price:0, premium:false,
  })) } }));
  await page.goto('/templates?sort=name-asc');
  await expect(page.locator('.kp-design-card')).toHaveCount(12);
  await page.getByRole('button', {name:/Show more designs/}).click();
  await expect(page.locator('.kp-design-card')).toHaveCount(24);
  await expect(page).toHaveURL(/limit=24/);
  await page.reload();
  await expect(page.locator('.kp-design-card')).toHaveCount(24);
  await page.getByRole('button', {name:/Show more designs/}).click();
  await expect(page.locator('.kp-design-card')).toHaveCount(30);
  await page.goBack();
  await expect(page.locator('.kp-design-card')).toHaveCount(24);
  await page.getByRole('searchbox', {name:'Search invitation designs'}).fill('Audit design 29');
  await expect(page.locator('.kp-design-card')).toHaveCount(1);
  await expect(page).not.toHaveURL(/limit=/);
});

test('host catalog retains its search and category in direct URLs and browser history',async({page})=>{
  await installUxFixtures(page);
  await page.goto('/templates/browse?q=Essential&category=FREE');
  const search=page.locator('.tb-search-input');
  await expect(search).toHaveValue('Essential');
  await expect(page.locator('.tb-category-chip[aria-pressed="true"]')).toContainText('Free');
  await expect(page.locator('.tb-card')).toHaveCount(1);
  await page.getByRole('button',{name:'Premium',exact:true}).click();
  await expect(page).toHaveURL(/category=PREMIUM/);
  await expect(page.locator('.tb-card')).toHaveCount(0);
  await page.goBack();
  await expect(page.locator('.tb-card')).toHaveCount(1);
  await page.reload();await expect(search).toHaveValue('Essential');
});

test('canonical Golden demo serves its original cover without an image recovery warning',async({page})=>{
  await installUxFixtures(page);
  await page.route('**/api/v1/templates/slug/khmer-golden-canva-inspired-wedding',route=>route.fulfill({status:503,json:{error:'Use canonical static demo'}}));
  const cover=page.waitForResponse(r=>r.url().endsWith('/invitations/khmer-golden-canva-inspired/cover-card.svg'));
  await page.goto('/templates/khmer-golden-canva-inspired-wedding?embed=demo&lang=en');
  expect((await cover).status()).toBe(200);
  await expect(page.locator('[data-template-id="khmer-golden-canva-inspired-wedding"]')).toBeAttached();
  await expect(page.locator('img').first()).toHaveJSProperty('complete',true);
  expect(await page.locator('img').first().evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('public pages and event tools reflow at the seven required widths in both locales and themes', async ({browser,baseURL}) => {
  test.setTimeout(240000);
  const observations=[];
  const routes=['/','/templates','/pricing','/contact','/app/events/101','/app/events/101/guests'];
  for (const lang of ['en','km']) for (const theme of ['light','dark']) {
    const context=await browser.newContext({baseURL,reducedMotion:'reduce'});
    const page=await context.newPage();
    await installUxFixtures(page,lang);
    await page.addInitScript(mode=>localStorage.setItem('koupreng.colorMode',mode),theme);
    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator('main').first()).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('lang',lang);
      await expect(page.locator('html')).toHaveAttribute('data-color-mode',theme);
      for (const width of [1440,1280,1024,768,430,390,360]) {
        await page.setViewportSize({width,height:900});
        const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
        observations.push({route,lang,theme,width,overflow});
        expect(overflow,`${route}/${lang}/${theme}/${width}`).toBe(false);
      }
    }
    await context.close();
  }
  await mkdir('../../output/v52-audit',{recursive:true});
  await writeFile('../../output/v52-audit/required-widths.json',JSON.stringify(observations,null,2));
});

test('every canonical Studio design exposes each active category as a flat form', async ({page}) => {
  test.setTimeout(240000);
  for (const code of Object.keys(CANONICAL_TEMPLATE_PREVIEWS)) {
    await page.unrouteAll({behavior:'wait'});
    await studioFixtures(page, 'en', {template:{id:10,code,name:code,status:'ACTIVE',supportedEventTypes:['WEDDING']}});
    await page.goto('/app/events/101/invitation?mode=guided');
    await expect(page).toHaveURL(/invitation$/);
    await expect(page.locator('.studio-guide-modes')).toHaveCount(0);
    const tabs = await page.locator('[data-studio-tab]').evaluateAll(nodes=>nodes.map(n=>n.dataset.studioTab));
    for (const tab of tabs.filter(id=>id!=='ticketsQr')) {
      await chooseStudioSection(page, tab);
      const groups = page.locator('.pe-editor-scroll-body .studio-flat-group').filter({visible:true});
      expect(await groups.count(), `${code}/${tab}`).toBeGreaterThan(0);
      const supported = STUDIO_TABS.find(item=>item.id===tab).sections;
      for (const group of await groups.all()) {
        expect(supported, `${code}/${tab}`).toContain(await group.getAttribute('data-studio-section'));
        await expect(group.locator('details')).toHaveCount(0);
      }
      await expect(page.locator('.studio-field-error:visible')).toHaveCount(0);
    }
  }
});

test('live hero preview rejects a renderer with a broken image and recovers through retry', async ({page}) => {
  await installUxFixtures(page);
  let broken = true;
  await page.route('**/templates/khmer-floral-gold?embed=demo*', route => route.fulfill({contentType:'text/html',body:
    `<div class="kfg-invitation" data-template-renderer="khmer-floral-gold"><div>${broken ? '<img src="/audit-missing.png">' : '<p>Recovered renderer</p>'}</div></div>`}));
  await page.route('**/audit-missing.png', route => route.fulfill({status:404, body:'Missing'}));
  await page.goto('/');
  await page.getByRole('button', {name:'Try the invitation', exact:true}).click();
  const stage = page.locator('.public-demo-device .kp-first-page-stage').first();
  await expect(stage.getByRole('alert')).toContainText('Live preview could not load.');
  await expect(stage.locator('iframe.is-ready')).toHaveCount(0);
  broken = false;
  await stage.getByRole('button', {name:'Retry', exact:true}).click();
  await expect(stage.locator('iframe.is-ready')).toHaveCount(1);
});
