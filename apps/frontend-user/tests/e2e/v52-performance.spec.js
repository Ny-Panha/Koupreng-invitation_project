import {test,expect} from '@playwright/test';
import process from 'node:process';
import {mkdir,writeFile} from 'node:fs/promises';
import {installUxFixtures} from './support/uxFixtures';

test('measure throttled hero readiness and normal-motion frame intervals against V5.1',async({browser})=>{
  test.setTimeout(180000);
  const samples=[];
  for(const [stage,baseURL] of [['v51',process.env.SIGNATURE_BASELINE_URL],['v52',process.env.SIGNATURE_URL]])for(const width of [1440,390]){
    const context=await browser.newContext({baseURL,viewport:{width,height:900},reducedMotion:'reduce'});
    const page=await context.newPage();await installUxFixtures(page);const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const cdp=await context.newCDPSession(page);await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:5000000/8,uploadThroughput:1000000/8});
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
    await page.addInitScript(()=>{
      window.heroMetrics={cls:0,longTasks:[]};
      new PerformanceObserver(list=>{for(const row of list.getEntries())if(!row.hadRecentInput)window.heroMetrics.cls+=row.value}).observe({type:'layout-shift',buffered:true});
      new PerformanceObserver(list=>window.heroMetrics.longTasks.push(...list.getEntries().map(row=>({duration:row.duration,startTime:row.startTime})))).observe({type:'longtask',buffered:true});
    });
    const start=performance.now();await page.goto('/');
    await expect(page.locator('.public-demo-device iframe.is-ready')).toBeAttached({timeout:60000});
    const readyMs=Math.round(performance.now()-start);
    const metrics=await page.evaluate(()=>({...window.heroMetrics,resources:performance.getEntriesByType('resource').filter(row=>/\.js(?:\?|$)/.test(row.name)).map(row=>({name:new URL(row.name).pathname,encodedBytes:row.encodedBodySize}))}));
    expect(metrics.resources.some(row=>/ChartRenderer|vendor-echarts/.test(row.name))).toBe(false);
    expect(errors).toEqual([]);samples.push({stage,width,readyMs,...metrics,errors});await context.close();
  }
  const context=await browser.newContext({baseURL:process.env.SIGNATURE_URL,viewport:{width:1440,height:900},reducedMotion:'no-preference'});
  const page=await context.newPage();await installUxFixtures(page);await page.goto('/');
  await expect(page.locator('.public-demo-device iframe.is-ready')).toBeAttached({timeout:20000});
  await page.getByRole('button',{name:'Silk Heritage',exact:true}).click();
  const intervals=await page.evaluate(()=>new Promise(resolve=>{const rows=[];let last=performance.now();const tick=now=>{rows.push(now-last);last=now;if(rows.length<90)requestAnimationFrame(tick);else resolve(rows)};requestAnimationFrame(tick)}));
  await context.close();
  await mkdir('../../output/v52-audit',{recursive:true});
  await writeFile('../../output/v52-audit/hero-performance.json',JSON.stringify({environment:'Headless Chromium local production previews; synthetic HTTP fixtures; cold HTTP cache; 5 Mbps down/1 Mbps up/100 ms latency/4x CPU slowdown; one sample per stage and viewport. Parent document CLS/long tasks only, iframe work excluded. Frame intervals: separate unthrottled normal-motion 90-frame sample. Not field CWV, device FPS, or statistical improvement evidence.',samples,intervals},null,2));
});
