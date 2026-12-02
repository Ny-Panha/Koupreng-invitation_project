import {test,expect} from '@playwright/test';
import process from 'node:process';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {installUxFixtures} from './support/uxFixtures';
import {signatureFixtures} from './support/signatureFixtures';
import {fixtures as studioFixtures} from './support/studioFixtures';
import {chooseStudioSection} from './support/studioNavigationActions';

test('capture matched V5.1 and V5.2 routes, Studio categories and five wizard steps',async({browser})=>{
  test.setTimeout(240000);
  const root='../../output/v52-audit/comparison';
  const records=[];
  for(const [stage,baseURL] of [['v51',process.env.SIGNATURE_BASELINE_URL],['v52',process.env.SIGNATURE_URL]]) {
    expect(baseURL).toBeTruthy();
    const dir=`${root}/${stage}`;await mkdir(dir,{recursive:true});
    const context=await browser.newContext({baseURL,reducedMotion:'reduce',viewport:{width:1440,height:1000}});
    const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const shoot=async(name,fullPage=true)=>{
      await page.evaluate(()=>document.fonts.ready);
      await page.screenshot({path:`${dir}/${name}.png`,fullPage,animations:'disabled'});
      records.push({stage,name,url:new URL(page.url()).pathname,viewport:page.viewportSize()});
    };
    await installUxFixtures(page);
    for(const [name,route] of [['home','/'],['templates','/templates'],['pricing','/pricing'],['contact','/contact']]) {
      await page.goto(route);await expect(page.locator('main').first()).toBeVisible();
      for(const img of await page.locator('.kp-design-card .kp-first-page-poster').all()){
        await img.scrollIntoViewIfNeeded();await expect(img).toHaveJSProperty('complete',true);
      }
      await page.evaluate(()=>scrollTo(0,0));
      await shoot(`${name}-en-light-1440`);
      await page.setViewportSize({width:390,height:844});await shoot(`${name}-en-light-390`);
      await page.setViewportSize({width:1440,height:1000});
    }
    await page.unrouteAll({behavior:'wait'});await signatureFixtures(page,{lang:'en'});
    for(const [name,route] of [['dashboard',''],['guests','guests'],['rsvp','rsvp'],['delivery','delivery'],['seating','seating'],['gifts','gifts'],['budget','budget'],['reports','reports'],['wishes','wishes'],['settings','settings']]) {
      await page.goto(`/app/events/101/${route}`);await expect(page.locator('h1').first()).toBeVisible();
      if(name==='dashboard') await expect(page.locator('.kp-chart-canvas svg').first()).toBeVisible();
      await shoot(`${name}-en-light-1440`);
      await page.setViewportSize({width:390,height:844});await shoot(`${name}-en-light-390`);
      if(name==='dashboard'){await page.setViewportSize({width:768,height:1000});await shoot('dashboard-en-light-768');}
      await page.setViewportSize({width:1440,height:1000});
    }
    await page.unrouteAll({behavior:'wait'});
    await studioFixtures(page,'en',{template:{id:10,code:'khmer-floral-gold',name:'Khmer Floral Gold',status:'ACTIVE',supportedEventTypes:['WEDDING']}});
    await page.goto('/app/events/101/invitation');
    await expect(page.frameLocator('iframe').locator('.kfg-invitation')).toBeVisible({timeout:20000});
    for(const category of ['eventInformation','scheduleVenue','mediaOpening','designCover','guestExperience']){
      if(!await page.locator(`[data-studio-tab="${category}"]`).count())continue;
      await chooseStudioSection(page,category);await shoot(`studio-${category}-en-light-1440`,false);
    }
    await page.unrouteAll({behavior:'wait'});await installUxFixtures(page);await page.goto('/app/events/new');
    const wizardShot=async(step)=>{
      await shoot(`wizard-step${step}-en-light-1440`,false);
      await page.setViewportSize({width:390,height:844});await shoot(`wizard-step${step}-en-light-390`,false);
      await page.setViewportSize({width:1440,height:1000});
    };
    await wizardShot(1);
    await page.getByRole('button',{name:'Wedding',exact:true}).click();await page.getByRole('button',{name:'Next',exact:true}).click();
    await page.getByLabel(/Event title/).fill('Sokha & Dara Wedding');await page.getByLabel(/Groom name/).fill('Sokha');await page.getByLabel(/Bride name/).fill('Dara');
    await page.locator('#event-photo-input').setInputFiles({name:'couple.webp',mimeType:'image/webp',buffer:await readFile(new URL('../../public/images/wedding/couple-hero-meadow.webp',import.meta.url))});
    await wizardShot(2);await page.getByRole('button',{name:'Next',exact:true}).click();
    await page.getByLabel(/Event date/).fill('2027-12-20');await page.getByLabel(/Event time/).fill('17:30');await page.getByLabel('Venue',{exact:true}).fill('Phnom Penh');
    await wizardShot(3);await page.getByRole('button',{name:'Next',exact:true}).click();
    await page.getByRole('button',{name:/^(Select|Selected) Event Essential$/}).click();await wizardShot(4);
    await page.getByRole('button',{name:'Next',exact:true}).click();await wizardShot(5);
    expect(errors).toEqual([]);await context.close();
  }
  await writeFile(`${root}/manifest.json`,JSON.stringify({environment:'Local Chromium production previews, synthetic HTTP fixtures and shipped sample artwork; no live writes',records},null,2));
});
