import { chromium } from 'playwright';
const browser=await chromium.launch({headless:true}); const page=await browser.newPage({viewport:{width:375,height:900}});
await page.goto('http://localhost:5173/templates/housewarming-golden-residence?lang=en'); await page.waitForTimeout(1800); await page.locator('[data-testid="golden-residence-skip"]').click({force:true}); await page.waitForTimeout(1000);
const gallery=page.locator('[data-section-key="gallery"]'); await gallery.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
const thumbCount=await gallery.locator('button').count(); console.log('gallery buttons',thumbCount, await gallery.locator('button').allTextContents());
const openBtns=gallery.locator('button').filter({hasText:/Fullscreen|fullscreen|View|Open/i}); console.log('openBtns',await openBtns.count());
if(await openBtns.count()){await openBtns.first().click({force:true}); await page.waitForTimeout(300); console.log('lightbox',await page.locator('.gr-lightbox').count(),await page.locator('.gr-lightbox-counter').textContent()); await page.keyboard.press('ArrowRight'); console.log('after right',await page.locator('.gr-lightbox-counter').textContent()); await page.keyboard.press('Escape'); console.log('closed',await page.locator('.gr-lightbox').count());}
const dock=page.locator('.gr-dock-btn').last(); await dock.click(); console.log('drawer links',await page.locator('.gr-quick-drawer .gr-quick-link').count()); const drawerLabels=await page.locator('.gr-quick-drawer .gr-quick-link').allTextContents(); console.log(drawerLabels.slice(0,5),drawerLabels.length);
await page.screenshot({path:'output/audit-interactions-375.png',fullPage:false}); await browser.close();
