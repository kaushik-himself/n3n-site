async page=>{
 const base='http://127.0.0.1:4321',checks=[],errors=[],measurements=[];
 page.on('pageerror',e=>errors.push(e.message));const assert=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
 for(const size of [{width:375,height:600},{width:390,height:700}]) {
  await page.setViewportSize(size);await page.goto(base+'/ai-news/');await page.evaluate(()=>document.fonts.ready);
  const m=await page.evaluate(()=>({picks:[...document.querySelectorAll('.news-brief li')].map(e=>e.getBoundingClientRect().bottom),dailyTop:document.querySelector('.news-daily-list').getBoundingClientRect().top,exploreEnd:document.querySelector('.news-project-links').getBoundingClientRect().bottom,overflow:document.documentElement.scrollWidth>innerWidth}));measurements.push({viewport:size,route:'home',...m});
  assert(m.picks.length===3&&m.picks.every(y=>y<size.height),`${size.width}: top3 weekly headlines stay in first screen`);
  assert(m.dailyTop<size.height,`${size.width}: daily news starts in first screen`);assert(m.exploreEnd<size.height*3,`${size.width}: Explore remains within three screens`);assert(!m.overflow,`${size.width}: no home clipping`);
  assert(await page.getByRole('heading',{name:'Today’s AI news',exact:true}).isVisible(),'second section is Today’s AI news');
  assert(await page.locator('[data-daily-preview][data-edition-date="2026-12-09"]').count()===6,'six preview stories belong to December9 edition');
  assert(await page.locator('[data-weekly-preview],#weekly-news-title').count()===0,'separate weekly preview removed');
 }
 await page.screenshot({path:'output/playwright/today-home-mobile.png'});
 await page.evaluate(()=>window.scrollTo(0,650));await page.screenshot({path:'output/playwright/today-scroll-2.png'});
 await page.evaluate(()=>{document.querySelector('[data-daily-label]').dataset.editionDate='2026-12-08';document.dispatchEvent(new Event('visibilitychange'));});
 assert(await page.getByRole('heading',{name:'Latest daily news',exact:true}).isVisible(),'older edition never gets a Today label');
 await page.evaluate(()=>{document.querySelector('[data-daily-label]').dataset.editionDate='2026-12-09';document.dispatchEvent(new Event('visibilitychange'));});
 for(const [path,count,name] of [['/ai-news/day/2026-12-09/',17,'daily'],['/ai-news/2026-week-49/',82,'weekly'],['/ai-news/archive/',104,'archive']]) {
  await page.goto(base+path);await page.locator('#news-filters[data-bound=true]').waitFor({state:'attached'});
  const m=await page.locator('.news-collection').evaluate(e=>({firstStoryTop:e.querySelector('[data-news-story] h3').getBoundingClientRect().top,filterHeight:e.querySelector('#news-filter-panel').getBoundingClientRect().height,open:e.querySelector('#news-filter-panel').open,overflow:document.documentElement.scrollWidth>innerWidth}));measurements.push({route:name,...m});
  assert(!m.open&&m.filterHeight<70,`${name}: filters default to one compact closed row`);assert(m.firstStoryTop<700,`${name}: first story heading appears in first screen`);assert(!m.overflow,`${name}: no clipping`);assert(await page.locator('[data-news-story]').count()===count,`${name}: complete story count preserved`);await page.screenshot({path:`output/playwright/today-${name}-mobile.png`});
 }
 let documents=0;page.on('request',r=>{if(r.isNavigationRequest()&&r.resourceType()==='document'&&r.frame()===page.mainFrame())documents++;});
 await page.evaluate(()=>{window.__todayShell='same';document.querySelector('.news-header').__todayShell='same';});
 await page.locator('#news-filter-panel summary').click();await page.locator('#filter-company').selectOption('anthropic');await page.getByLabel('Find a story in this collection').fill('cryptography findings');
 assert(await page.locator('.news-collection [data-news-story]:visible').count()===1,'expanded filters still work');
 await page.locator('#news-filter-panel summary').click();assert((await page.locator('[data-filter-summary]').innerText()).includes('2 active'),'closed row communicates active filters');
 await page.locator('.news-collection [data-news-story]:visible h3 a').click();await page.locator('.news-detail').waitFor();await page.goBack();await page.locator('#news-filters[data-bound=true]').waitFor({state:'attached'});
 assert(!await page.locator('#news-filter-panel').evaluate(e=>e.open),'closed filter choice survives article return');assert(await page.locator('.news-collection [data-news-story]:visible').count()===1,'active results restore after article return');
 await page.locator('#news-filter-panel summary').click();await page.getByRole('button',{name:'Clear filters'}).click();await page.waitForFunction(()=>document.querySelectorAll('.news-collection [data-news-story]:not([hidden])').length===104);
 await page.getByRole('link',{name:'← Weekly AI News',exact:true}).click();await page.locator('.news-daily-list').waitFor();await page.locator('.news-daily-list').getByRole('link',{name:'View all 17',exact:false}).click();await page.locator('.news-collection').waitFor();assert(await page.locator('[data-news-story]').count()===17,'View all opens the real daily edition');
 await page.locator('.news-collection [data-news-story] h3 a').first().click();await page.getByRole('heading',{name:'OpenAI Codex 0.175.0: run Cloud tasks from the CLI',exact:true}).waitFor();assert(await page.getByRole('link',{name:'Official release',exact:true}).getAttribute('href')==='https://github.com/openai/codex/releases/tag/rust-v0.175.0','today article keeps original release source');
 assert(await page.evaluate(()=>window.__todayShell==='same'&&document.querySelector('.news-header').__todayShell==='same')&&documents===0,'daily and article navigation stay in one shell without document reloads');
 const context=await page.context().browser().newContext({javaScriptEnabled:false});const nojs=await context.newPage();await nojs.goto(base+'/ai-news/day/2026-12-09/');assert(await nojs.locator('[data-news-story]').count()===17,'daily stories readable without JavaScript');await context.close();
 await page.setViewportSize({width:1440,height:1000});await page.goto(base+'/ai-news/');await page.screenshot({path:'output/playwright/today-home-desktop.png'});assert(errors.length===0,'no browser JavaScript exceptions');return{status:'pass',checks,measurements,internalDocumentNavigations:documents-1,errors,backend:'local built site with daily importer output',externalWrites:false};
}
