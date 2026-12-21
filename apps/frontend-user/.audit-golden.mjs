import { chromium } from 'playwright';
const browser = await chromium.launch({headless:true});
const page = await browser.newPage({viewport:{width:1440,height:1000}});
await page.goto('http://localhost:5173/templates/housewarming-golden-residence',{waitUntil:'networkidle'});
const skip=page.getByRole('button',{name:'????'}); if(await skip.count()) await skip.click(); await page.waitForTimeout(1200);
console.log(JSON.stringify({url:page.url(),title:await page.title(),width:await page.evaluate(()=>innerWidth),scrollWidth:await page.evaluate(()=>document.documentElement.scrollWidth),height:await page.evaluate(()=>document.documentElement.scrollHeight),body:await page.locator('body').innerText()}));
await page.screenshot({path:'output/audit-desktop-before.png',fullPage:true}); await browser.close();
