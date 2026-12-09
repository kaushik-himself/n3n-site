async page => {
 const base='http://127.0.0.1:4321',checks=[],errors=[],measurements=[];
 const assert=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
 page.on('pageerror',e=>errors.push(e.message));
 const ready=async()=>{await page.locator('[data-news-toolbar][data-bound=true]').waitFor();await page.evaluate(()=>document.fonts.ready);};
 for(const size of [{width:320,height:568},{width:375,height:600},{width:390,height:700},{width:1280,height:900}]) {
  await page.setViewportSize(size);await page.goto(base+'/ai-news/section/hardware/');await ready();
  const m=await page.evaluate(()=>({firstHeadlineTop:document.querySelector('[data-news-story] h3').getBoundingClientRect().top,lastHeadlineBottom:[...document.querySelectorAll('[data-news-story] h3')].at(-1).getBoundingClientRect().bottom,toolbarHeight:document.querySelector('.news-toolbar').getBoundingClientRect().height,overflow:document.documentElement.scrollWidth>innerWidth,buttonHeights:[...document.querySelectorAll('.news-tool-button')].map(e=>e.getBoundingClientRect().height)}));measurements.push({viewport:size,...m});
  assert(!m.overflow,`${size.width}: no horizontal page overflow`);assert(m.toolbarHeight<=48,`${size.width}: one compact toolbar row`);assert(m.buttonHeights.every(h=>h>=44),`${size.width}: controls have 44px touch targets`);assert(m.firstHeadlineTop<500,`${size.width}: first article starts in first screen`);
  if(size.width===375||size.width===390)assert(m.lastHeadlineBottom<size.height,`${size.width}: both hardware headlines fit first screen`);
  assert(await page.getByRole('heading',{name:'Stories',exact:true}).count()===0,'redundant Stories heading removed');
  await page.screenshot({path:`output/playwright/toolbar-hardware-${size.width}.png`});
 }
 await page.setViewportSize({width:390,height:700});await page.goto(base+'/ai-news/section/hardware/');await ready();
 const browse=page.locator('#news-browse-menu');await browse.locator('summary').click();
 assert(await browse.evaluate(e=>e.open),'Browse opens the navigation dropdown');
 assert(await browse.getByRole('link').count()===9,'dropdown offers all groupings and project sections');
 assert(await browse.getByRole('link',{name:'Weekly archive',exact:true}).isVisible(),'weekly archive is visible without horizontal scrolling');
 await page.screenshot({path:'output/playwright/toolbar-browse-mobile.png'});
 await page.keyboard.press('Escape');assert(!await browse.evaluate(e=>e.open),'Escape closes Browse');
 await browse.locator('summary').click();await page.getByRole('heading',{name:'Hardware projects',exact:true}).click();assert(!await browse.evaluate(e=>e.open),'outside click closes Browse');
 await page.getByRole('button',{name:'Search and filter news',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'Search & filter',exact:true});
 assert(await dialog.isVisible(),'search opens a labelled modal panel');assert(await page.locator('#news-search').evaluate(e=>e===document.activeElement),'search input receives focus');
 assert(await dialog.getByLabel('Company',{exact:true}).isVisible(),'relevant company choices visible');
 assert(!await dialog.getByLabel('News type',{exact:true}).isVisible(),'single fixed news type does not waste dialog space');
 assert(!await dialog.getByLabel('Month',{exact:true}).isVisible(),'single fixed month does not waste dialog space');
 await page.screenshot({path:'output/playwright/toolbar-search-mobile.png'});
 await dialog.getByLabel('Search this collection',{exact:true}).fill('Raspberry');
 assert(await dialog.getByRole('status').innerText()==='1 story found','search updates the result count');
 await dialog.getByRole('button',{name:'Show 1 story',exact:true}).click();assert(!await dialog.isVisible(),'Show results closes the panel');
 assert(await page.locator('[data-news-story]:visible').count()===1,'search actually narrows visible articles');assert(await page.locator('[data-filter-badge]').innerText()==='1','toolbar shows active filter count');
 await page.screenshot({path:'output/playwright/toolbar-filtered-mobile.png'});
 let documents=0;page.on('request',r=>{if(r.isNavigationRequest()&&r.resourceType()==='document'&&r.frame()===page.mainFrame())documents++;});
 await page.evaluate(()=>{window.__toolbarShell='persisted';document.querySelector('.news-header').__toolbarShell='persisted';});
 await page.locator('[data-news-story]:visible h3 a').click();await page.locator('.news-detail').waitFor();await page.goBack();await ready();
 assert(await page.locator('[data-news-story]:visible').count()===1,'search survives article and browser Back');assert(!await page.locator('#news-filter-dialog').evaluate(e=>e.open),'Back restores results without reopening the modal');
 await page.getByRole('button',{name:'Clear filters',exact:true}).click();await page.waitForFunction(()=>document.querySelectorAll('[data-news-story]:not([hidden])').length===2);assert(!await page.locator('[data-filter-feedback]').isVisible(),'Clear restores all articles and removes filter feedback');
 await page.locator('#news-filter-open').click();await page.locator('#filter-company').selectOption('hugging-face');await page.locator('#filter-topic').selectOption('robotics');
 assert(await page.locator('#news-search-status').innerText()==='1 story found','company and topic filters intersect correctly');
 await page.locator('#news-search').fill('no-such-project-xyz');assert(await page.locator('#news-search-status').innerText()==='0 stories found','no-match search reports zero');
 await page.getByRole('button',{name:'Show results',exact:true}).click();assert(await page.locator('#news-empty').isVisible(),'zero results has a clear empty state');
 await page.getByRole('button',{name:'Clear filters',exact:true}).click();await page.waitForFunction(()=>document.querySelectorAll('[data-news-story]:not([hidden])').length===2);
 await page.locator('#news-filter-open').click();await page.keyboard.press('Escape');assert(!await page.locator('#news-filter-dialog').evaluate(e=>e.open),'Escape closes filters');assert(await page.locator('#news-filter-open').evaluate(e=>e===document.activeElement),'closing filters restores trigger focus');
 await page.locator('#news-browse-menu>summary').click();await page.locator('#news-browse-menu').getByRole('link',{name:'GitHub projects',exact:true}).click();await page.waitForURL('**/ai-news/section/github/');await ready();assert(page.url().endsWith('/ai-news/section/github/'),'Browse links navigate to the real project section');assert(await page.locator('[data-news-story]').count()===4,'all four GitHub articles preserved');
 await page.locator('#news-browse-menu>summary').click();await page.locator('#news-browse-menu').getByRole('link',{name:'Companies',exact:true}).click();await page.waitForURL('**/ai-news/companies/');await ready();assert(await page.locator('.news-directory').isVisible(),'Browse works on company directory');assert(await page.locator('#news-filter-open').count()===0,'directory has only relevant navigation control');
 await page.locator('#news-browse-menu>summary').click();await page.locator('#news-browse-menu').getByRole('link',{name:'All news',exact:true}).click();await page.waitForURL('**/ai-news/archive/');await ready();assert(await page.locator('[data-news-story]').count()===104,'archive keeps all 104 articles');
 await page.locator('#news-filter-open').click();assert(await page.locator('#filter-month').isVisible(),'archive exposes month choices');await page.locator('#filter-month').selectOption('2026-11');const november=await page.locator('[data-news-story]:not([hidden])').count();assert(november>0&&november<104,'month filter narrows archive');
 await page.screenshot({path:'output/playwright/toolbar-archive-filters-mobile.png'});
 await page.getByRole('button',{name:'Clear all',exact:true}).click();await page.waitForFunction(()=>document.querySelectorAll('[data-news-story]:not([hidden])').length===104);await page.keyboard.press('Escape');
 assert(await page.evaluate(()=>window.__toolbarShell==='persisted'&&document.querySelector('.news-header').__toolbarShell==='persisted')&&documents===0,'internal routes and Back preserve SPA shell with zero document reloads');
 const internalDocumentNavigations=documents;
 for(const [route,count] of [['/ai-news/day/2026-12-09/',17],['/ai-news/2026-week-49/',82]]) {
  await page.goto(base+route);await ready();assert(await page.locator('[data-news-story]').count()===count,`${route}: full collection preserved`);assert(!await page.locator('#news-filter-dialog').evaluate(e=>e.open),`${route}: modal closed on arrival`);assert(await page.locator('[data-news-story] h3').first().evaluate(e=>e.getBoundingClientRect().top)<500,`${route}: first headline in first screen`);
 }
 const context=await page.context().browser().newContext({javaScriptEnabled:false,viewport:{width:390,height:700}});const nojs=await context.newPage();await nojs.goto(base+'/ai-news/section/hardware/');assert(await nojs.locator('[data-news-story]').count()===2,'no-JS HTML still contains both hardware stories');await nojs.locator('#news-browse-menu>summary').click();assert(await nojs.locator('#news-browse-menu').getByRole('link',{name:'Topics',exact:true}).isVisible(),'native Browse menu works without JavaScript');await context.close();
 assert(errors.length===0,'no browser JavaScript exceptions');return {status:'pass',checks,measurements,errors,internalDocumentNavigations,totalDocumentNavigationsIncludingExplicitLoads:documents,backend:'built local site; real static news content; no backend writes'};
}
