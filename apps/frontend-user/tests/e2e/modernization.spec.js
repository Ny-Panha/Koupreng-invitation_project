import { test, expect } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import jsQR from 'jsqr';
import { modernizationFixtures } from './support/modernizationFixtures';
import { qrPayload } from './support/studioFixtures';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const output = fileURLToPath(new URL('../../../../output/modernization/',import.meta.url));
const stage = process.env.MODERNIZATION_STAGE || 'after';
test('capture modernization surfaces', async ({ page }) => {
  test.setTimeout(120000);
  await mkdir(output, { recursive: true });
  await page.clock.setFixedTime(new Date('2026-11-29T14:00:00+07:00'));
  await modernizationFixtures(page);
  for (const route of ['guests', 'gifts', 'budget', 'reports', 'tickets/design']) {
    await page.goto(`/app/events/101/${route}`);
    await expect(page.locator('h1').first()).toBeVisible();
    if (route === 'tickets/design') await expect(page.locator('.ticket-preview canvas')).toBeVisible();
    await page.screenshot({ path: `${output}/${stage}-${route.replace('/', '-')}.png`, fullPage: true });
  }
  for (const code of ['khmer-floral-gold', 'khmer-celestial', 'silk-heritage']) {
    await page.goto(`/templates/${code}/preview`);
    await expect(page.locator(code === 'khmer-floral-gold' ? '.kfg-invitation' : code === 'khmer-celestial' ? '.kc-root' : '.sh-cover').first()).toBeVisible({ timeout:30000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${output}/${stage}-template-${code}.png`, fullPage: false });
  }
});

test('guest dialog saves, preserves context, protects drafts and recovers from failures', async ({ page }) => {
  const state = await modernizationFixtures(page);
  await page.goto('/app/events/101/guests');
  await page.getByRole('button', { name: 'Add guest', exact: true }).first().click();
  const form = page.getByRole('dialog', { name: 'Add guest', exact: true });
  await expect(form.getByLabel('Guest name')).toBeFocused();
  await form.getByLabel('Guest name').fill('New example guest');
  state.failSave = true;
  await form.getByRole('button', { name: 'Save & add another' }).click();
  await expect(form.getByRole('alert')).toBeVisible();
  await expect(form.getByLabel('Guest name')).toHaveValue('New example guest');
  state.failSave = false;
  await form.getByRole('button', { name: 'Save & add another' }).click();
  await expect(form.getByLabel('Guest name')).toHaveValue('');
  await expect(form.getByLabel('Guest name')).toBeFocused();
  expect(state.guests).toHaveLength(32);
  await form.getByLabel('Guest name').fill('Unsubmitted guest');
  await page.keyboard.press('Escape');
  const discard = page.getByRole('dialog', { name: 'Discard unsaved changes?' });
  await expect(discard).toBeVisible();
  await discard.getByRole('button', { name: 'Keep editing' }).click();
  await expect(form.getByLabel('Guest name')).toHaveValue('Unsubmitted guest');
  await page.screenshot({ path: `${output}/after-guest-dialog.png` });
  expect((await new AxeBuilder({ page }).include('.k-crud-dialog').analyze()).violations).toEqual([]);
  await form.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.getByRole('button', { name: 'Discard changes', exact: true }).click();
  await expect(form).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Add guest', exact: true }).first()).toBeFocused();
});

test('responsive dialogs, bilingual themes, collections and QR export', async ({ page }, info) => {
  test.setTimeout(180000);
  await modernizationFixtures(page, { lang: 'kh' });
  for (const route of ['guests', 'gifts', 'budget', 'reports', 'tickets/design']) {
    await page.goto(`/app/events/101/${route}`);
    await expect(page.locator('h1').first()).toBeVisible();
    for (const width of [320,360,375,390,414,430,600,768,820,1024,1280,1440,1920]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${route} at ${width}px`).toBe(true);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: `${output}/after-${route.replace('/', '-')}-km-390.png`, fullPage: true });
    if (route !== 'tickets/design') expect((await new AxeBuilder({ page }).include('#event-module-content').analyze()).violations).toEqual([]);
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(page.getByRole('button', { name: /PNG · 2×/ }).first()).toBeEnabled();
  const result = await page.locator('.ticket-preview canvas').evaluate(canvas => {
    const ctx = canvas.getContext('2d');
    return { qr: Array.from(ctx.getImageData(396,1280,408,408).data), corner: ctx.getImageData(0,0,1,1).data[3], notch: ctx.getImageData(0,1260,1,1).data[3] };
  });
  expect(jsQR(new Uint8ClampedArray(result.qr),408,408)?.data).toBe(qrPayload);
  expect(result.corner).toBe(0); expect(result.notch).toBe(0);
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: /PNG · 2×/ }).first().click();
  const download = await pending;
  await download.saveAs(`${output}/after-ticket.png`);
  expect(download.suggestedFilename()).toMatch(/^koupreng-ticket-/);
  await download.saveAs(info.outputPath('ticket.png'));
  const exported = await readFile(await download.path());
  const pixels = await page.evaluate(async data => {
    const image=new Image(); image.src=`data:image/png;base64,${data}`; await image.decode();
    const canvas=document.createElement('canvas'); canvas.width=image.width; canvas.height=image.height;
    const context=canvas.getContext('2d'); context.drawImage(image,0,0);
    return Array.from(context.getImageData(396,1280,408,408).data);
  }, exported.toString('base64'));
  expect(jsQR(new Uint8ClampedArray(pixels),408,408)?.data).toBe(qrPayload);
});

test('gift entry retains failures and uses a fresh identity for each confirmed record', async ({ page }) => {
  const state=await modernizationFixtures(page);
  await page.goto('/app/events/101/gifts');
  await page.getByRole('button',{ name:'Record a gift',exact:true }).click();
  const dialog=page.getByRole('dialog',{ name:'Record a gift',exact:true });
  await dialog.getByRole('combobox',{ name:/Contributor/i }).fill('First example contribution');
  await dialog.getByRole('spinbutton').fill('10000.25');
  await dialog.getByRole('combobox',{ name:'Gift currency' }).selectOption('KHR');
  state.failSave=true;
  await dialog.getByRole('button',{name:'Save & add another'}).click();
  await expect(dialog.getByRole('alert')).toBeVisible();
  await expect(dialog.getByRole('combobox',{name:/Contributor/i})).toHaveValue('First example contribution');
  state.failSave=false;
  await dialog.getByRole('button',{name:'Save & add another'}).click();
  await expect(dialog.getByRole('combobox',{name:/Contributor/i})).toHaveValue('');
  await expect(dialog.getByRole('combobox',{name:'Gift currency'})).toHaveValue('KHR');
  await dialog.getByRole('combobox',{name:/Contributor/i}).fill('Second example contribution');
  await dialog.getByRole('spinbutton').fill('5000.15');
  await dialog.getByRole('button',{name:'Save',exact:true}).click();
  await expect(dialog).not.toBeVisible();
  expect(state.giftRequestIds).toHaveLength(3);
  expect(state.giftRequestIds[0]).toBe(state.giftRequestIds[1]);
  expect(state.giftRequestIds[2]).not.toBe(state.giftRequestIds[1]);
  await page.getByRole('button',{name:'Edit',exact:true}).first().click();
  const edit=page.getByRole('dialog',{name:'Edit gift record'});
  await edit.getByRole('spinbutton').fill('7500.25'); state.failSave=true;
  await edit.getByRole('button',{name:'Save',exact:true}).click();
  await expect(edit.getByRole('alert')).toBeVisible();
  await expect(edit.getByRole('spinbutton')).toHaveValue('7500.25');
});

test('CRUD actions remain reachable in short, landscape and zoomed viewports', async ({ page }) => {
  await modernizationFixtures(page,{lang:'kh'});
  await page.goto('/app/events/101/guests');
  await page.getByRole('button',{name:'បន្ថែមភ្ញៀវ',exact:true}).first().click();
  const dialog=page.getByRole('dialog',{name:'បន្ថែមភ្ញៀវ',exact:true});
  for(const viewport of [{width:320,height:480},{width:667,height:375},{width:390,height:360}]) {
    await page.setViewportSize(viewport);
    const footer=dialog.locator('.k-modal-footer');
    const bounds=await footer.boundingBox();
    expect(bounds.y).toBeGreaterThanOrEqual(0);
    expect(bounds.y+bounds.height).toBeLessThanOrEqual(viewport.height+1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1)).toBe(true);
  }
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(() => { document.documentElement.style.zoom='1.25'; });
  await expect(dialog.getByRole('button',{name:'រក្សាទុក',exact:true})).toBeInViewport();
  await page.screenshot({path:`${output}/after-dialog-km-short.png`});
});

test('filtered A4 report stays white in dark mode and exports a multipage document', async ({ page }) => {
  await modernizationFixtures(page);
  await page.goto('/app/events/101/reports');
  await expect(page.locator('.report-currency-overview')).toHaveCount(2);
  await page.getByRole('combobox', { name: 'Currency', exact: true }).selectOption('KHR');
  await page.getByLabel('From', { exact: true }).fill('2026-11-29');
  await expect(page.locator('.report-currency-overview')).toHaveCount(1);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'CSV', exact: true }).click();
  await (await download).saveAs(`${output}/filtered-report.csv`);
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await page.locator('.app-theme-toggle:visible').click();
  await page.getByRole('button', { name: 'Print Preview' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await page.locator('.report-currency-overview').first().evaluate(node => getComputedStyle(node).backgroundColor)).toBe('rgb(255, 255, 255)');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.report-document-identity')).toBeVisible();
  expect(await page.locator('.report-attendance-strip').evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)).toBe(4);
  const printState=await page.locator('.report-document-identity').evaluate(element => {
    const ancestors=[];
    for(let node=element;node;node=node.parentElement) { const s=getComputedStyle(node); const r=node.getBoundingClientRect(); ancestors.push({tag:node.tagName,className:node.className,display:s.display,visibility:s.visibility,opacity:s.opacity,color:s.color,position:s.position,clip:s.clipPath,width:r.width,height:r.height,top:r.top}); }
    return ancestors;
  });
  await writeFile(`${output}/print-layout.json`,JSON.stringify(printState,null,2));
  await page.screenshot({ path: `${output}/after-report-print.png`, fullPage: true });
  await page.pdf({ path: `${output}/report-print.pdf`, format: 'A4', preferCSSPageSize: true, printBackground: true });
});

test('records production-preview timing and checks dark workspace surfaces', async ({ page }) => {
  test.setTimeout(90000);
  await modernizationFixtures(page);
  const errors=[], timings=[];
  page.on('pageerror', error => errors.push(error.message));
  for (const route of ['guests','gifts','budget','reports','tickets/design']) {
    const started=Date.now();
    await page.goto(`/app/events/101/${route}`);
    await expect(page.locator('h1').first()).toBeVisible();
    if (route === 'tickets/design') await expect(page.locator('.ticket-preview canvas')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    timings.push({route,readyMs:Date.now()-started,...await page.evaluate(() => {
      const nav=performance.getEntriesByType('navigation')[0];
      return {domContentLoadedMs:Math.round(nav.domContentLoadedEventEnd),resources:performance.getEntriesByType('resource').length};
    })});
    await page.locator('.app-theme-toggle:visible').click();
    await page.screenshot({path:`${output}/after-${route.replace('/','-')}-dark-en.png`,fullPage:true});
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1)).toBe(true);
    if (route !== 'tickets/design') expect((await new AxeBuilder({page}).include('#event-module-content').analyze()).violations).toEqual([]);
    await page.locator('.app-theme-toggle:visible').click();
  }
  expect(errors).toEqual([]);
  await writeFile(`${output}/production-preview-timing.json`,JSON.stringify({environment:'Local Chromium production preview; synthetic HTTP data; sequential warm cache; not field Core Web Vitals',timings,errors},null,2));
});

test('teams, members, seating and attendance share accurate collection controls', async ({page}) => {
  const fixture=await modernizationFixtures(page);
  await page.route('**/api/v1/invitations/101/guests',route => route.fulfill({json:{data:fixture.guests}}));
  const organizations=Array.from({length:31},(_,n) => ({id:n+11,name:`Workspace ${n+1}`,ownerUserId:7,members:[]}));
  const members=Array.from({length:31},(_,n) => ({id:n+41,email:`member${n+1}@example.test`,role:'VIEWER',status:'ACTIVE'}));
  await page.route('**/api/v1/organizations',route => route.fulfill({json:{data:organizations}}));
  await page.route('**/api/v1/organizations/11',route => route.fulfill({json:{data:{...organizations[0],members}}}));
  const tables=Array.from({length:31},(_,n) => ({id:n+1,tableName:`Table ${n+1}`,capacity:8,assignedSeats:0,remainingSeats:8}));
  await page.route('**/api/v1/invitations/101/seating',route => route.fulfill({json:{data:{tables,assignments:[],unassignedGuests:[]}}}));
  await page.route('**/api/v1/invitations/101/seating/summary',route => route.fulfill({json:{data:{totalTables:31,totalCapacity:248,assignedSeats:0}}}));
  await page.route('**/api/v1/invitations/101/seating/layout',route => route.fulfill({json:{data:{version:0,tables:[]}}}));
  await page.goto('/app/organizations');
  await expect(page.getByRole('searchbox',{name:'Search workspaces'})).toBeVisible();
  await page.getByRole('searchbox',{name:'Search workspaces'}).fill('Workspace 31');
  await expect(page.getByRole('status').filter({hasText:'Showing 1–1 of 1 records'})).toBeVisible();
  await page.goto('/app/organizations/11');
  await page.getByRole('searchbox',{name:'Search members'}).fill('member31@');
  await expect(page.getByRole('cell',{name:'member31@example.test'})).toBeVisible();
  await expect(page.getByRole('row')).toHaveCount(2);
  await page.goto('/app/events/101/seating');
  await expect(page.locator('.seating-table-card')).toHaveCount(25);
  await page.getByRole('button',{name:'Next page',exact:true}).first().click();
  await expect(page.locator('.seating-table-card')).toHaveCount(6);
  await page.getByRole('searchbox',{name:'Search tables'}).fill('Table 31');
  await expect(page.locator('.seating-table-card')).toHaveCount(1);
  await expect(page.getByRole('button',{name:'Previous page',exact:true}).first()).toBeDisabled();
  await page.goto('/app/events/101/check-in');
  await expect(page.getByRole('searchbox',{name:'Search guest'})).toBeVisible();
  await page.getByRole('button',{name:'Next page',exact:true}).click();
  await expect(page.getByRole('status').filter({hasText:'Showing 26–31 of 31 records'})).toBeVisible();
  for(const width of [390,1280]) {
    await page.setViewportSize({width,height:844});
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1)).toBe(true);
  }
  await page.screenshot({path:`${output}/after-attendance.png`,fullPage:true});
});
