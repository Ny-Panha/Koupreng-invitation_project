import { test, expect } from '@playwright/test';
import { installOperationsFixtures } from './support/operationsFixtures.js';

test.beforeEach(async ({ page }) => { await installOperationsFixtures(page, 'en'); });

test('event tool search recovers from no results and opens budget', async ({ page }) => {
  await page.goto('/app/events/101');
  const search = page.getByRole('searchbox', {name:'Find an event tool'});
  await search.fill('zzzz');
  await expect(page.getByRole('status').filter({hasText:'No tools match your search.'})).toBeVisible();
  await page.getByRole('button', {name:'Show all tools'}).click();
  await search.fill('budget');
  await page.locator('#event-module-navigation').getByRole('link',{name:'Budget',exact:true}).click();
  await expect(page).toHaveURL(/\/budget$/);
  await expect(search).toHaveValue('');
  await page.locator('.budget-insight .record-summary tbody button').first().click();
  await expect(page.getByRole('combobox',{name:'Category',exact:true})).toHaveValue('Venue & Transport');
});

test('gift form retains values after failure and persists separate currency on retry', async ({ page }) => {
  let fail = true;
  const calls = [];
  const records = [{id:601,name:'Existing contributor',amount:25,currency:'USD',method:'Cash',date:'2026-11-20'}];
  await page.route('**/api/v1/invitations/101/gifts', async route => {
    if(route.request().method()==='GET') return route.fulfill({json:{data:records}});
    const payload = route.request().postDataJSON(); calls.push(payload);
    if(fail) return route.fulfill({status:503,json:{message:'Temporary gift save failure'}});
    const created = {...payload,id:602}; records.push(created);
    return route.fulfill({status:201,json:{data:created}});
  });
  await page.goto('/app/events/101/gifts');
  await expect(page.locator('.wg-table')).toContainText('Existing contributor');
  await page.getByRole('button',{name:'Record a gift',exact:true}).click();
  const name = page.getByRole('dialog').getByRole('combobox',{name:/Contributor/i});
  await name.fill('Family contribution'); await name.press('Enter');
  const form = page.getByRole('form',{name:'Record a gift'});
  await form.getByLabel('Amount',{exact:true}).fill('80000');
  await form.getByLabel('Gift currency').selectOption('KHR');
  await form.getByLabel('Date',{exact:true}).fill('2026-11-29');
  await expect(form.getByLabel('Amount',{exact:true})).toHaveValue('80000');
  await expect(form.getByLabel('Gift currency')).toHaveValue('KHR');
  await page.screenshot({path:'../../output/premium-user/verified/gift-entry-populated.png',fullPage:true});
  await page.getByRole('dialog').getByRole('button',{name:'Save',exact:true}).click();
  await expect(page.getByRole('alert').filter({hasText:'Temporary gift save failure'}).first()).toBeVisible();
  await expect(form.getByLabel('Amount',{exact:true})).toHaveValue('80000');
  await page.screenshot({path:'../../output/premium-user/verified/gift-entry-error.png',fullPage:true});
  fail = false;
  await page.getByRole('dialog').getByRole('button',{name:'Save',exact:true}).click();
  await expect(page.locator('.wg-table')).toContainText('Family contribution');
  await expect(form).not.toBeVisible();
  await expect(page.getByText('Gift record saved',{exact:true})).toBeVisible();
  expect(calls[1]).toMatchObject({name:'Family contribution',amount:80000,currency:'KHR',date:'2026-11-29'});
  expect(calls[1].clientRequestId).toBe(calls[0].clientRequestId);
  await page.reload();
  await expect(page.locator('.wg-table')).toContainText('Family contribution');
  const row = page.locator('.wg-table tbody tr').filter({hasText:'Family contribution'});
  await row.getByRole('button',{name:'Edit',exact:true}).click();
  await expect(page.getByRole('form',{name:'Edit gift record'})).toBeVisible();
  await expect(page.getByLabel('Amount',{exact:true})).toHaveValue('80000');
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
  await expect(row).toContainText('80,000');
});

test('notification filters recover from an empty view without dropping actions', async ({ page }) => {
  await page.goto('/app/notifications');
  await page.getByRole('button',{name:'Failed delivery',exact:true}).click();
  await expect(page.getByRole('heading',{name:'No failed deliveries'})).toBeVisible();
  await page.getByRole('button',{name:'View all notifications'}).click();
  await expect(page.getByRole('heading',{name:'No notifications',exact:true})).toBeVisible();
});

test('phone gift ledger keeps contributor, currency, amount and edit actions inside the viewport', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/app/events/101/gifts');
  const records = page.locator('.gift-mobile-record');
  await expect(records).toHaveCount(2);
  await expect(records.getByRole('heading',{name:'Sokha',exact:true})).toBeVisible();
  await expect(records.filter({hasText:'KHR'}).locator('.gift-mobile-record-amount')).toHaveText('KHR40,000');
  for(const record of await records.all()) {
    await record.scrollIntoViewIfNeeded();
    const box = await record.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x+box.width).toBeLessThanOrEqual(391);
    await expect(record.getByRole('button',{name:'Edit',exact:true})).toBeVisible();
  }
  await records.filter({hasText:'KHR'}).getByRole('button',{name:'Edit',exact:true}).click();
  await expect(page.getByRole('form',{name:'Edit gift record'})).toBeVisible();
  await expect(page.getByLabel('Amount',{exact:true})).toHaveValue('40000');
});

test('report currencies remain distinct and preview closes back to its trigger', async ({ page }) => {
  await page.goto('/app/events/101/reports');
  await expect(page.locator('.report-currency-overview')).toHaveCount(2);
  await expect(page.locator('.report-currency-overview').first()).toContainText('$100.00');
  await expect(page.locator('.report-currency-overview').last()).toContainText('200,000');
  const preview = page.getByRole('button',{name:'Print Preview',exact:true});
  await preview.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button',{name:'Exit preview',exact:true}).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(preview).toBeFocused();
});
