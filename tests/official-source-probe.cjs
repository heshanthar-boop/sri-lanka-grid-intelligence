const {chromium}=require('playwright');
const endpoints={
  edl:'https://edlcare.edl.lk/gensum/details',
  pucsl:'https://gendata.pucsl.gov.lk/generation-profile',
};
async function check(browser,name,url){
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const pending=[];
  page.on('response',r=>{
    if(!['xhr','fetch'].includes(r.request().resourceType()))return;
    if(!['edl.lk','pucsl.gov.lk'].some(s=>new URL(r.url()).hostname.endsWith('.'+s)))return;
    pending.push((async()=>{
      let body;
      try{
        const data=await r.json(), wrapped=data.data??data;
        const list=Array.isArray(wrapped)?wrapped:undefined;
        body={keys:Object.keys(data),count:list?.length,sample:list?.slice(0,2)??JSON.stringify(wrapped).slice(0,2500)};
      }catch(_){}
      if(/gensum|generation|dispatch|electricity|system|power/i.test(r.url())||name==='edl'){
        console.log('API',name,JSON.stringify({status:r.status(),url:r.url(),method:r.request().method(),body}));
      }
    })());
  });
  try{
    const res=await page.goto(url,{waitUntil:'domcontentloaded',timeout:23000});
    console.log('PAGE',name,res.status(),res.url());
    await page.waitForLoadState('networkidle',{timeout:17000}).catch(()=>{});
    console.log('BODY',name,(await page.locator('body').innerText({timeout:10000})).slice(0,12500));
    console.log('UI',name,JSON.stringify(await page.locator('button,input,select,a').evaluateAll(nodes=>nodes.filter(x=>x.getClientRects().length).slice(0,100).map(e=>({tag:e.tagName,text:e.innerText,value:e.value,href:e.getAttribute('href'),'aria-label':e.getAttribute('aria-label')})))));
    if(name==='pucsl'){
      const d=page.getByText(/^daily$/i,{exact:true}).first();
      if(await d.isVisible())await d.click({timeout:5000}).catch(()=>{});
      await page.waitForLoadState('networkidle',{timeout:7000}).catch(()=>{});
      console.log('DAILY',name,(await page.locator('body').innerText()).slice(0,5000));
    }
    for(const script of await page.locator('script[src]').evaluateAll(el=>el.map(x=>x.src))){
      if(!script.includes(new URL(url).hostname))continue;
      const res=await page.request.get(script,{timeout:12000}),s=await res.text();
      const matches=[...s.matchAll(/.{0,45}(?:daily-generation|actual-system-dispatch|gensum|generation-summary|gen-summary).{0,65}/gi)].map(x=>x[0]).slice(0,36);
      console.log('SCRIPTS',name,script,matches);
    }
  }catch(e){console.log('ERROR',name,String(e));}
  await Promise.allSettled(pending);
  await page.close();
}
(async()=>{
 const browser=await chromium.launch();
 try{await Promise.all(Object.entries(endpoints).map(([n,u])=>check(browser,n,u)));}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});