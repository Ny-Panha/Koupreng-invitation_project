import { chromium } from 'playwright';
const browser=await chromium.launch({headless:true});
for (const viewport of [{width:1440,height:1000},{width:375,height:900},{width:320,height:900}]) {
 const page=await browser.newPage({viewport});
 await page.goto('http://localhost:5173/templates/housewarming-golden-residence?lang=en');
 await page.waitForTimeout(2200);
 const skip=page.locator('[data-testid="golden-residence-skip"]'); if(await skip.count()) {await skip.click({force:true}); await page.waitForTimeout(1200);}
 const metric=await page.evaluate(()=>({scrollWidth:document.documentElement.scrollWidth,clientWidth:innerWidth,sections:[...document.querySelectorAll('[data-section-key]')].map(e=>({key:e.dataset.sectionKey,top:Math.round(e.getBoundingClientRect().top+scrollY),height:Math.round(e.getBoundingClientRect().height)})),buttons:[...document.querySelectorAll('button')].slice(-12).map(b=>({text:b.innerText,aria:b.getAttribute('aria-label'),rect:(()=>{const r=b.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}})()})),overflow:[...document.querySelectorAll('*')].map(e=>({e,r:e.getBoundingClientRect()})).filter(x=>x.r.right>innerWidth+1||x.r.left<-1).slice(0,25).map(x=>({tag:x.e.tagName,cls:String(x.e.className),left:Math.round(x.r.left),right:Math.round(x.r.right),w:Math.round(x.r.width)}))}));
 console.log(JSON.stringify({viewport,...metric}));
 await page.screenshot({path:`output/audit-en-${viewport.width}.png`,fullPage:true});
 await page.close();
}
await browser.close();
