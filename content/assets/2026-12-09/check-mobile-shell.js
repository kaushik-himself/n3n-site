async page => {
 const base='http://127.0.0.1:4321',checks=[],errors=[],failedRequests=[],measurements=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('requestfailed',r=>failedRequests.push({url:r.url(),failure:r.failure()?.errorText}));
 const assert=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
 for(const size of [{width:375,height:600},{width:390,height:700},{width:430,height:800}]) {
  await page.setViewportSize(size);await page.goto(base+'/ai-news/');await page.evaluate(()=>document.fonts.ready);
  const m=await page.evaluate(()=>{
   const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height};};
   return {width:innerWidth,height:innerHeight,title:document.querySelector('h1').textContent,picks:[...document.querySelectorAll('.news-brief li a')].map(e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height,fontSize:getComputedStyle(e.querySelector('h3')).fontSize};}),weekly:rect('.news-weekly-list'),firstWeekly:rect('[data-weekly-preview]'),explore:rect('.news-explore'),projectLinks:rect('.news-project-links'),overflow:document.documentElement.scrollWidth>innerWidth};
  });measurements.push(m);
  assert(m.title==='Weekly AI News',`${size.width}: correct page title`);
  assert(m.picks.length===3 && m.picks.every(p=>p.bottom<=size.height),`${size.width}: all three top headlines fit in first screen`);
  assert(m.picks.every(p=>p.height>=44 && parseFloat(p.fontSize)>=16),`${size.width}: headline text and tap targets readable`);
  assert(m.firstWeekly.top<size.height,`${size.width}: weekly news begins in first screen`);
  assert(m.projectLinks.bottom<size.height*3,`${size.width}: filters archive and project sections available within three screens`);
  assert(!m.overflow,`${size.width}: no horizontal clipping`);
 }
 await page.setViewportSize({width:390,height:700});await page.goto(base+'/ai-news/');
 await page.screenshot({path:'output/playwright/mobile-screen-1.png'});
 await page.evaluate(()=>window.scrollTo(0,700));await page.screenshot({path:'output/playwright/mobile-screen-2.png'});
 await page.evaluate(()=>window.scrollTo(0,1400));await page.screenshot({path:'output/playwright/mobile-screen-3.png'});
 assert(await page.locator('.news-breadcrumb,.news-landing .news-intro,.news-landing .news-eyebrow').count()===0,'landing removes breadcrumbs, repeated branding and intro');
 const homeLinks=await page.locator('.news-brief a,.news-weekly-list li a').evaluateAll(els=>els.map(e=>e.getAttribute('href')));
 assert(new Set(homeLinks).size===homeLinks.length,'top picks do not repeat in weekly preview');
 assert(await page.locator('[data-weekly-preview]').count()===6,'six additional weekly stories shown');
 let documentRequests=0;page.on('request',r=>{if(r.isNavigationRequest()&&r.resourceType()==='document'&&r.frame()===page.mainFrame())documentRequests++;});
 await page.evaluate(()=>{window.__newsShellToken='same-window';document.querySelector('.news-header').__shellToken='same-header';});
 const token=()=>page.evaluate(()=>window.__newsShellToken==='same-window'&&document.querySelector('.news-header').__shellToken==='same-header');
 await page.locator('.news-brief a').first().click();
 await page.getByRole('heading',{name:'Microsoft Freehand: the open-source AI agent harness explained',exact:true}).waitFor();
 assert(await token(),'article opens in persistent app shell');
 assert(await page.getByRole('link',{name:'Official Microsoft FreeHand repository'}).getAttribute('href')==='https://github.com/microsoft/FreeHand','article keeps original source');
 assert(await page.locator('link[rel=canonical]').getAttribute('href')==='https://n3n.lol/ai-news/story/freehand-let-agents-choose-their-working-method-a7fac4d8/','client route updates canonical');
 assert((await page.title()).startsWith('Microsoft Freehand:'),'client route updates document title');
 await page.goBack();await page.getByRole('heading',{name:'Weekly AI News',exact:true}).waitFor();assert(await token(),'browser back returns without a reload');
 await page.goForward();await page.locator('.news-detail').waitFor();assert(await token(),'browser forward returns without a reload');
 await page.getByRole('link',{name:'← Weekly AI News',exact:true}).click();await page.locator('.news-brief').waitFor();
 await page.getByRole('link',{name:'Search & filter all news'}).click();await page.locator('#news-filters[data-bound=true]').waitFor();
 assert(await page.locator('[data-news-story]').count()===87,'complete archive retains all87 stories');
 await page.locator('#filter-company').selectOption('anthropic');await page.locator('#filter-topic').selectOption('safety-and-security');await page.locator('#filter-type').selectOption('Research & reports');await page.getByLabel('Find a story in this collection').fill('cryptography findings');
 assert(await page.locator('.news-collection [data-news-story]:visible').count()===1,'combined archive filters work after client navigation');
 await page.locator('.news-collection [data-news-story]:visible h3 a').click();await page.locator('.news-detail').waitFor();await page.goBack();await page.locator('#news-filters[data-bound=true]').waitFor();
 assert(await page.getByLabel('Find a story in this collection').inputValue()==='cryptography findings'&&await page.locator('#filter-company').inputValue()==='anthropic','returning from article restores filter state');
 assert(await page.locator('.news-collection [data-news-story]:visible').count()===1,'restored filters keep correct visible results');
 await page.getByRole('button',{name:'Clear filters',exact:true}).click();await page.waitForFunction(()=>document.querySelectorAll('.news-collection [data-news-story]:not([hidden])').length===87);
 await page.locator('#filter-month').selectOption('2026-11');assert(await page.locator('.news-collection [data-news-story]:visible').count()===6,'month filter still works after client return');
 await page.getByLabel('Find a story in this collection').fill('no-results-4821');assert(await page.locator('#news-empty').isVisible(),'no-results state works after navigation');
 await page.getByRole('link',{name:'← Weekly AI News',exact:true}).click();await page.locator('.news-brief').waitFor();
 await page.getByRole('link',{name:'View all 82',exact:false}).click();await page.locator('.news-collection').waitFor();
 assert(await page.locator('.news-collection [data-news-story]').count()===82,'full weekly edition remains available');
 for(const [slug,count] of [['hardware',1],['github',2],['hacker-news',2]]) {
  await page.getByRole('link',{name:'← Weekly AI News',exact:true}).click();await page.locator('.news-project-links').waitFor();await page.locator(`.news-project-links a[href='/ai-news/section/${slug}/']`).click();await page.locator('.news-collection').waitFor();
  assert(await page.locator('.news-collection [data-news-story]').count()===count,`${slug}: section opens inside app`);
 }
 assert(await token()&&documentRequests===0,'all tested internal links use client routing with zero document navigations');
 const internalDocumentRequests=documentRequests;
 const context=await page.context().browser().newContext({javaScriptEnabled:false});const nojs=await context.newPage();
 await nojs.goto(base+'/ai-news/');assert(await nojs.locator('.news-brief li').count()===3 && await nojs.locator('[data-weekly-preview]').count()===6,'landing headlines remain readable without JavaScript');
 await nojs.goto(base+'/ai-news/archive/');assert(await nojs.locator('[data-news-story]').count()===87,'complete archive remains readable without JavaScript');
 await nojs.goto(base+'/ai-news/story/freehand-let-agents-choose-their-working-method-a7fac4d8/');assert(await nojs.locator('.news-body').innerText()!=='','direct article URL renders content without JavaScript');await context.close();
 await page.reload();await page.locator('.news-collection').waitFor();assert(await page.locator('#news-filters[data-bound=true]').count()===1,'direct route reload initializes filters');
 await page.setViewportSize({width:1440,height:1000});await page.goto(base+'/ai-news/');await page.screenshot({path:'output/playwright/mobile-redesign-desktop.png'});
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'desktop remains readable');
 assert(errors.length===0,'no JavaScript exceptions');
 const meaningfulFailures=failedRequests.filter(r=>!r.failure?.includes('ERR_ABORTED'));assert(meaningfulFailures.length===0,'no failed asset or route requests');
 return {status:'pass',checks,measurements,documentRequestsBeforeExplicitReload:internalDocumentRequests,errors,failedRequests,backend:'local built static site with client router',externalWrites:false};
}
