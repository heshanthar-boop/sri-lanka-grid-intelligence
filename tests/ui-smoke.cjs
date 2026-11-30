const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const project = path.resolve(__dirname,'..');
const types = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.csv':'text/csv','.webmanifest':'application/manifest+json'};
const server = http.createServer(async (req,res) => {
  const relative = decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1) || 'index.html';
  const file = path.join(project,relative);
  try {
    const data = await fs.readFile(file);
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});
    res.end(data);
  } catch (_) { res.writeHead(404).end(); }
});
function output(title, result){console.log(title, result??'OK')}
async function noOverflow(page,label){
  const view = await page.evaluate(()=>{
    const width=document.documentElement.clientWidth;
    const overflow=[...document.querySelectorAll('main *')].filter(element=>{
      const rect=element.getBoundingClientRect();
      return rect.width&&rect.right>width+1&&!element.closest('.table-scroll,.slgi-readings-scroll');
    }).slice(0,8).map(element=>({id:element.id,tag:element.tagName,classes:String(element.className)}));
    return {viewport:width,document:document.documentElement.scrollWidth,overflow};
  });
  assert.ok(view.document<=view.viewport+1,label+': '+JSON.stringify(view));
}
async function nav(page,name) {
  const tab=page.locator('#workspace-tabs').getByRole('tab',{name,exact:true});
  await tab.click().catch(async error=>{
    const detail=await tab.evaluate(el=>{
      const box=el.getBoundingClientRect();
      const target=document.elementFromPoint(box.x+box.width/2,box.y+box.height/2);
      const nav=el.closest('nav'),view=window.visualViewport;
      return {box:box.toJSON(),hit:target?.outerHTML.slice(0,160),navPosition:getComputedStyle(nav).position,
        navigationLayer:getComputedStyle(nav).zIndex, viewport:[innerWidth,innerHeight],visual:[view.width,view.height,view.offsetTop,view.scale],scrollY};
    }).catch(()=>null);
    throw new Error('Tab '+name+' could not be selected. '+JSON.stringify(detail),{cause:error});
  });
}
async function test() {
  await new Promise((resolve,reject)=>server.listen(0,'127.0.0.1',resolve).on('error',reject));
  const base='http://127.0.0.1:'+server.address().port+'/';
  const browser=await chromium.launch({headless:true});
  const ctx=await browser.newContext({viewport:{width:360,height:800},deviceScaleFactor:1,isMobile:true,hasTouch:true,acceptDownloads:true,serviceWorkers:'block'});
  const page=await ctx.newPage();
  const errors=[];
  page.setDefaultTimeout(10000);
  page.on('pageerror',error=>errors.push(String(error)));
  await page.goto(base+'#view-today?date=2026-11-25');
  await page.waitForFunction(()=>document.querySelector('#peak').textContent.endsWith('MW'),{},{timeout:12000});
  output('Latest headline',await page.locator('#today-headline').textContent());
  assert.equal(await page.locator('#workspace-tabs [role=tab]').count(),5);
  assert.match(await page.locator('#today-headline').textContent(),/25 Nov 2026/);
  assert.equal(await page.locator('#mix-chart svg circle').count(),8);
  await noOverflow(page,'Today 360');
  assert.equal(await page.locator('.workspace-nav').evaluate(el=>getComputedStyle(el).position),'fixed');
  assert.ok(await page.locator('#latest-day').evaluate(el=>el.offsetHeight)>=44);
  await page.locator('.slgi-tip summary').first().click();
  assert.ok(await page.locator('.slgi-tip p').first().isVisible());
  await page.locator('#show-glossary').click();
  await page.locator('#glossary').getByRole('button',{name:'Close'}).click();
  assert.ok(await page.locator('.slgi-donut-center b').isVisible());
  const overview=await page.locator('.slgi-kpis').boundingBox();
  const guide=await page.locator('#quick-start').boundingBox();
  assert.ok(overview.y+overview.height<=guide.y,'Metrics appear before the guide');
  for(const tab of await page.locator('#workspace-tabs [role=tab]').all()){
    const box=await tab.boundingBox();
    assert.ok(box.width>=44&&box.height>=44,'Mobile navigation has a 44px target');
  }
  output('Today 360px, visual hierarchy and glossary');
  await page.locator('#calendar-panel summary').first().click();
  await page.getByRole('button',{name:/2026-11-28.*No saved grid data/}).click();
  assert.ok(await page.locator('#today-empty').isVisible());
  assert.match(page.url(),/date=2026-11-28/);
  await page.locator('#prev-day').click();
  await page.waitForFunction(()=>document.querySelector('#peak').textContent.endsWith('MW'));
  output('Calendar and no-data recovery');
  await nav(page,'Explore');
  await page.locator('#chart svg').waitFor();
  await page.locator('[data-source-chip=solar]').click();
  assert.equal(await page.locator('[data-source-chip=solar]').getAttribute('aria-pressed'),'false');
  assert.ok(!new URL(page.url()).hash.includes('g%3ASolar'));
  await page.locator('[data-source-chip=solar]').click();
  assert.ok(new URL(page.url()).hash.includes('g%3ASolar'));
  await page.locator('#chart').focus();
  await page.keyboard.press('ArrowRight');
  await page.locator('#readings-panel summary').click();
  await page.waitForFunction(()=>document.querySelectorAll('#readings-table tbody tr').length===96);
  const [csv] = await Promise.all([page.waitForEvent('download'),page.locator('#export-readings').click()]);
  assert.match(csv.suggestedFilename(),/SLGI-readings-day-2026-11-25.csv/);
  await page.locator('[data-period=week]').click();
  await page.locator('#chart svg').waitFor();
  assert.match(page.url(),/period=week/);
  await page.locator('[data-period=month]').click();
  await page.locator('#chart svg').waitFor();
  assert.match(page.url(),/period=month/);
  await page.locator('[data-period=day]').click();
  await page.locator('#explore-insights summary').first().click();
  assert.ok(await page.locator('#analysis-workspace').isVisible());
  await noOverflow(page,'Explore 360');
  output('Explore chips, keyboard, readings table, CSV and period changes');
  await page.locator('.slgi-section-links a[href="#energy-panel"]').click();
  await page.locator('#energy-panel[open]').waitFor();
  assert.equal(await page.locator('.slgi-section-links a[href="#energy-panel"]').getAttribute('aria-current'),'location');
  const energyRows=page.locator('#energy-table tbody tr');
  const solarEnergy=energyRows.filter({has:page.getByRole('rowheader',{name:'Source: Solar',exact:true})});
  const readDay=JSON.parse(await fs.readFile(path.join(project,'data/days/2026-11-25.json'),'utf8'));
  const expected=readDay.groups.Solar.reduce((total,mw)=>total+mw,0)/4;
  await solarEnergy.waitFor();
  assert.ok(await solarEnergy.locator('.slgi-energy-track').isVisible());
  assert.ok(Math.abs(Number((await solarEnergy.locator('td').first().textContent()).replaceAll(',',''))-expected)<0.01);
  await page.locator('#energy-unit').selectOption('kWh');
  assert.ok(Math.abs(Number((await solarEnergy.locator('td').first().textContent()).replaceAll(',',''))-expected*1000)<0.01);
  await page.locator('#energy-window').selectOption('day');
  assert.match(await solarEnergy.locator('td').last().textContent(),/48 \/ 48/);
  await page.locator('#energy-window').selectOption('all');
  for(const [period,from] of [['week','2026-11-23'],['month','2026-11-01'],['six','2026-05-26']]){
    await page.locator('#energy-period').selectOption(period);
    await page.waitForFunction(start=>document.querySelector('#energy-status').textContent.includes(start),from,{timeout:25000});
    await solarEnergy.waitFor();
  }
  await page.locator('#energy-daily > summary').click();
  await page.waitForFunction(()=>document.querySelectorAll('#energy-daily-table tbody tr').length>90);
  assert.match(await page.locator('#energy-daily-table tbody tr').first().textContent(),/2026-05-26/);
  assert.match(await page.locator('#energy-daily-table tbody tr').last().textContent(),/2026-11-25/);
  assert.equal(await page.locator('#energy-incomplete').isVisible(),true);
  await noOverflow(page,'Energy 360px');
  output('Energy Day, Week, Month, 6 months, kWh/MWh and missing-data coverage');
  await page.locator('#energy-panel .slgi-text-action').click();
  await page.waitForFunction(()=>document.querySelector('.slgi-section-links a[href="#grid-chart"]').hasAttribute('aria-current'));
  await page.locator('.slgi-section-links a[href="#readings-panel"]').click();
  await page.locator('#readings-panel[open]').waitFor();
  await nav(page,'My Plant');
  await page.locator('[data-kpi-tech=hydro]').click();
  await page.locator('#kpi-sample').click();
  await page.getByRole('button',{name:'Show results'}).click();
  await page.locator('#kpi-results').waitFor().catch(async error=>{
    throw new Error('Worksheet did not show the result. Status: '+await page.locator('#kpi-status').textContent(),{cause:error});
  });
  assert.match(await page.locator('#kpi-metrics').textContent(),/50%/);
  assert.match(await page.locator('#kpi-metrics').textContent(),/1,043\.43 kW/);
  await page.getByRole('button',{name:'Edit readings'}).click();
  await page.locator('[data-kpi-go="1"]').click();
  await page.locator('[data-kpi-tech=solar]').click();
  await page.locator('#kpi-sample').click();
  await page.getByRole('button',{name:'Show results'}).click();
  assert.match(await page.locator('#kpi-metrics').textContent(),/74\.24%/);
  await page.locator('#renewable-screening summary').first().click();
  assert.ok(await page.locator('#renewable-watch').isVisible());
  await noOverflow(page,'My Plant 360');
  output('My Plant hydro and solar samples, optional results and screening drawer');
  await nav(page,'About the data');
  await page.locator('#grid-planning summary').first().click();
  await page.locator('#view-planning').waitFor();
  await page.locator('#plan-results').waitFor({timeout:25000});
  await page.locator('[data-plan-tab=bess]').click();
  assert.match(page.url(),/section=plan-bess/);
  await noOverflow(page,'About 360');
  await page.goto(base+'#plan-rooftop');
  await page.waitForFunction(()=>document.querySelector('#plan-tab-rooftop').getAttribute('aria-selected')==='true');
  assert.ok(await page.locator('#grid-planning').evaluate(el=>el.open));
  await page.goto(base+'#view-compare');
  await page.waitForFunction(()=>document.querySelector('#explore-insights').open);
  await page.goto(base+'#calendar');
  await page.waitForFunction(()=>document.querySelector('#calendar-panel').open);
  output('Planning roles and legacy links');
  await nav(page,'About the data');
  const lines=['timestamp,source,category,mw'];
  const ms=Date.parse('2026-11-27T00:00:00Z');
  for(let i=1;i<=96;i++)lines.push(new Date(ms+i*900000).toISOString().slice(0,16)+'+05:30,Test hydro,Major hydro,25');
  await page.locator('#csv').setInputFiles({name:'valid.csv',mimeType:'text/csv',buffer:Buffer.from(lines.join('\n'))});
  await page.waitForFunction(()=>document.querySelector('#import-status').textContent.includes('successfully'));
  await noOverflow(page,'About after CSV import');
  await nav(page,'Today');
  assert.equal(await page.locator('#peak').textContent(),'25 MW');
  assert.equal(await page.locator('#solar-peak').textContent(),'No readings');
  await page.locator('#language-select').selectOption('si');
  await page.waitForFunction(()=>document.querySelector('#today-headline').textContent.includes('වාර්තා වූ'));
  assert.match(await page.locator('#today-headline').textContent(),/25 MW/);
  assert.match(await page.locator('#tab-explore').textContent(),/දත්ත බලන්න/);
  assert.match(await page.locator('#energy-panel > summary').textContent(),/ඇස්තමේන්තු/);
  await page.locator('#language-select').selectOption('ta');
  await page.waitForFunction(()=>document.querySelector('#tab-today').textContent.includes('இன்று'));
  await page.locator('#language-select').selectOption('en');
  await page.waitForFunction(()=>document.querySelector('#tab-today').textContent.includes('Today'));
  assert.deepEqual(errors,[]);
  output('CSV import and language fallback');
  const desktop=await browser.newPage({viewport:{width:1440,height:1000},colorScheme:'dark',serviceWorkers:'block'});
  desktop.on('pageerror',err=>errors.push(String(err)));
  await desktop.goto(base+'#view-explore?date=2026-11-25&source=g%3ASolar');
  await desktop.locator('#chart svg').waitFor();
  await noOverflow(desktop,'Desktop 1440');
  assert.equal(await desktop.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),'light');
  assert.equal(await desktop.locator('#chart').evaluate(node=>getComputedStyle(node).backgroundColor),'rgb(255, 255, 255)');
  assert.equal(await desktop.locator('#chart svg polyline').first().getAttribute('stroke'),'#b24700');
  assert.equal(await desktop.locator('[data-source-chip=solar]').getAttribute('aria-pressed'),'true');
  assert.equal(await desktop.locator('[data-source-chip=wind]').getAttribute('aria-pressed'),'false');
  assert.deepEqual(errors,[]);
  output('Light dashboard with dark OS preference and shareable URL');
  const officialDate='2026-11-26',dispatchDate='2026-11-25';
  const checked='2026-11-30T02:00:00+00:00';
  const daySummary={net_mwh:50,generation_mwh:55,available:3,listed:4,groups:{
    'Major hydro':{mwh:40,available:1,listed:1},
    Solar:{mwh:15,available:1,listed:1},
    Coal:{mwh:null,available:0,listed:1},
    'Storage (net)':{mwh:-5,available:1,listed:1}
  }};
  const rows=[
    {plant_id:1,plant:'Example hydro',publisher_category:'Major Hydro',source:'Major hydro',mwh:40},
    {plant_id:2,plant:'Example solar',publisher_category:'Solar',source:'Solar',mwh:15},
    {plant_id:3,plant:'Example coal',publisher_category:'Coal',source:'Coal',mwh:null},
    {plant_id:4,plant:'Example battery',publisher_category:'BESS',source:'Storage (net)',mwh:-5}
  ];
  let officialLatest=officialDate,check=checked;
  await page.route('**/data/official/index.json',route=>route.fulfill({json:{
    schema_version:1,checked_at:check,edl:{status:'verification_required'},
    pucsl:{status:'ok',latest:officialLatest,dispatch_latest:dispatchDate,days:{[dispatchDate]:daySummary,[officialDate]:daySummary}}
  }}));
  await page.route('**/data/official/pucsl/*.json',route=>{
    const date=new URL(route.request().url()).pathname.split('/').at(-1).slice(0,-5);
    return route.fulfill({json:{date,rows,summary:daySummary,source_url:'https://gendata.pucsl.gov.lk/generation-profile'}});
  });
  await page.goto(base+'#view-official');
  await page.waitForFunction(()=>document.querySelector('#official-status').textContent.includes('26 Nov 2026'));
  assert.equal(await page.locator('.official-card strong').first().textContent(),'50 MWh');
  assert.equal(await page.locator('.official-card strong').nth(3).textContent(),'-5 MWh');
  assert.match(await page.locator('#official-content').textContent(),/3 of 4 published rows/);
  assert.match(await page.locator('#official-content').textContent(),/no complete record for this date/);
  await noOverflow(page,'Official Data mobile');
  assert.match(await page.locator('.official-insight').textContent(),/Major hydro supplied the most energy/);
  assert.match(await page.locator('.official-comparison').textContent(),/No fair comparison/);
  assert.equal(await page.locator('.official-trend-bar.is-partial').count(),2);
  await page.locator('#official-range').selectOption('week');
  assert.match(await page.locator('.official-range-grid').textContent(),/100 MWh/);
  assert.match(await page.locator('.official-range-grid').textContent(),/2 of 7 days/);
  await page.locator('#official-unit').selectOption('kWh');
  assert.match(await page.locator('.official-range-grid').textContent(),/100,000 kWh/);
  await page.locator('#official-range').selectOption('six');
  assert.ok(await page.locator('.official-trend-slot').count()>=26);
  await noOverflow(page,'Official Data six months 360');
  await page.getByText('All published plant and aggregate rows',{exact:true}).click();
  const plantSearch=page.getByRole('searchbox',{name:'Find a plant or source'});
  await plantSearch.fill('coal');
  assert.match(await page.getByRole('row',{name:/Example coal/}).textContent(),/No reading/);
  await plantSearch.fill('no such plant');
  assert.ok(await page.getByText('No matching plants or sources.',{exact:true}).isVisible());
  const downloadEvent=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download plant data (CSV)'}).click();
  assert.equal((await downloadEvent).suggestedFilename(),'pucsl-daily-generation-2026-11-26.csv');
  await page.locator('#language-select').selectOption('si');
  await page.getByText('තෝරාගත් කාලයේ Energy',{exact:true}).waitFor();
  await page.locator('#language-select').selectOption('en');
  await page.getByText('Official sources and update status',{exact:true}).click();
  assert.match(await page.locator('#official-edl-status').textContent(),/browser verification/);
  assert.equal(await page.getByRole('link',{name:/Open EDL GenSum/}).getAttribute('href'),'https://edlcare.edl.lk/gensum/details');
  officialLatest=dispatchDate;check='2026-11-30T08:00:00+00:00';
  await page.locator('#official-refresh').click();
  await page.waitForFunction(()=>document.querySelector('#official-status').textContent.includes('25 Nov 2026'));
  await page.getByText('15-minute dispatch archive',{exact:true}).click();
  await page.getByRole('link',{name:/Open this day in Explore/}).click();
  await page.waitForFunction(()=>document.querySelector('#tab-explore').getAttribute('aria-selected')==='true');
  await page.locator('#latest-day').click();
  await page.waitForFunction(()=>location.hash.includes('follow=latest'));
  output('Official source tab, latest selection, coverage and dispatch link');
  await browser.close();
}
test().then(()=>server.close(),error=>{console.error(error);server.close();process.exit(1)});
