const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = "https://heshanthar-boop.github.io/sri-lanka-grid-intelligence/";
async function check() {
  for (const path of ['', 'refactor.css?v=19', 'app.js?v=19', 'sw.js?v=19', 'data/index.json', 'data/days/2026-11-25.json']) {
    const response = await fetch(new URL(path, base), {signal:AbortSignal.timeout(15000),cache:'no-store'});
    const body = await response.text();
    console.log('PUBLIC',path||'/',response.status,response.headers.get('content-type'),
      path.startsWith('data/index')&&response.ok?JSON.parse(body).dates.at(-1):path===''?body.match(/refactor\.css\?v=\d+/)?.[0]:body.length);
    assert.ok(response.ok, 'Public request failed for '+path);
  }
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true});
    const page = await context.newPage();
    const errors=[];
    page.on('pageerror', error=>errors.push(error.message));
    page.on('response',response=>{if(response.status()>=400)console.log('HTTP error',response.url(),response.status());});
    page.on('requestfailed', request=>console.log('Request failed',request.url(),request.failure()?.errorText));
    const report = () => page.evaluate(async() => ({
      url:location.href,latest:document.querySelector('#workspace-freshness')?.textContent,headline:document.querySelector('#today-headline')?.textContent,
      peak:document.querySelector('#peak')?.textContent,worker:navigator.serviceWorker.controller?.scriptURL,
      caches:await caches.keys()
    }));
    await page.goto(base,{waitUntil:'domcontentloaded',timeout:20000});
    try { await page.waitForFunction(()=>document.querySelector('#peak')?.textContent.includes('MW'),{},{timeout:15000}); }
    finally { console.log('CLEAN',JSON.stringify(await report()),errors); }
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:15000});
    await page.reload({waitUntil:'domcontentloaded',timeout:20000});
    await page.waitForFunction(()=>document.querySelector('#peak')?.textContent.includes('MW'),{},{timeout:15000});
    console.log('CACHED',JSON.stringify(await report()),errors);
    await page.goto(base+'#view-explore?date=2026-11-25&section=energy-panel');
    await page.locator('#energy-panel[open]').waitFor();
    await page.locator('#energy-table tbody tr').first().waitFor();
    await page.locator('#energy-period').selectOption('six');
    await page.waitForFunction(()=>document.querySelector('#energy-status').textContent.includes('2026-05-26'),{},{timeout:25000});
    console.log('ENERGY',await page.locator('#energy-status').textContent());
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
}
check().catch(error=>{console.error(error);process.exitCode=1;});
