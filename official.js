(function(){
  'use strict';
  const byId=id=>document.getElementById(id);
  const panel=byId('view-official');
  const picker=byId('official-date');
  const source=byId('official-source');
  const refresh=byId('official-refresh');
  const status=byId('official-status');
  const content=byId('official-content');
  const copy={
  "tab": "Official Data",
  "title": "Official generation data",
  "intro": "Daily generation figures and links to the publishers.",
  "refresh": "Refresh saved data",
  "edlLink": "Open EDL GenSum ↗",
  "pucslLink": "Open PUCSL Generation Profile ↗",
  "publisher": "Publisher",
  "date": "Reporting date",
  "method": "How to read this page",
  "units": "MW is power at a point in time. MWh is energy over a reporting period. Each publisher's reporting periods and categories are shown separately. Blank readings stay blank.",
  "schedule": "The scheduled updater checks the official sources four times daily. The browser rechecks the saved data every five minutes while this tab is open. Times use Sri Lanka time.",
  "jump": "View latest official generation data",
  "checking": "Checking saved data…",
  "loading": "Loading the report…",
  "checked": "Last check {time}",
  "latest": "Latest daily report {date}",
  "noSaved": "No daily report saved yet.",
  "fetchError": "Saved data could not be loaded. Try Refresh saved data or open the official dashboard.",
  "edlBlocked": "EDL requires browser verification for the updater. Open EDL GenSum to view its figures.",
  "edlDirect": "Open EDL GenSum to view its figures. Automated import is unavailable.",
  "peak": "Highest reported dispatch",
  "dispatch": "15-minute data",
  "dispatchDate": "Latest 15-minute dispatch {date}",
  "dispatchLink": "Open this day in Explore ↗",
  "dispatchMissing": "The 15-minute archive has no complete record for this date.",
  "total": "Sum of published energy rows",
  "renewable": "Renewable energy",
  "thermal": "Thermal energy",
  "storage": "Net battery energy",
  "breakdown": "Generation by source",
  "plants": "All published plant and aggregate rows",
  "kind": "Source",
  "plant": "Plant or aggregate",
  "energy": "Energy (MWh)",
  "share": "Share of positive generation",
  "published": "PUCSL daily energy · {date}",
  "coverage": "{available} of {listed} published rows have values.",
  "partial": "Some listed rows have no reading. Totals reflect available rows only.",
  "batteryNote": "Negative storage energy means net charging. Storage is excluded from generation-share percentages.",
  "history": "Recent daily energy totals",
  "download": "Download plant data (CSV)",
  "archiveDetails": "15-minute dispatch archive",
  "energyFailure": "Daily energy could not be refreshed during the last check.",
  "energyGap": "The latest check found no daily energy report for the newest reporting day.",
  "energyIncomplete": "The newest date has incomplete readings. Review the coverage before comparing totals."
};
  const format=new Intl.NumberFormat('en-LK',{maximumFractionDigits:2});
  const checkTime=new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Colombo'});
  const renewableSources=['Major hydro','Mini hydro','Solar','Wind','Biomass'];
  const thermalSources=['Coal','Oil (CEB)','Oil (IPP)'];
  let catalog=null,loaded=null,request=0,busy=false;
  let followsLatest=true;

  function node(tag,text='',cls=''){
    const result=document.createElement(tag);
    result.textContent=text;
    if(cls)result.className=cls;
    return result;
  }
  function label(target,key,vars={}){
    return SLGILanguage.set(target,'official.'+key,vars,copy[key]);
  }
  function formatValue(mwh){
    return Number.isFinite(mwh)?format.format(mwh)+' MWh':'—';
  }
  async function json(path){
    const response=await fetch(path,{cache:'no-store',signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw Error(String(response.status));
    return response.json();
  }
  function section(title,folded=false){
    const element=node(folded?'details':'section','','official-section');
    element.append(label(node(folded?'summary':'h3'),title));
    return element;
  }
  function table(cols,rows){
    const wrapper=node('div','','slgi-readings-scroll');
    wrapper.tabIndex=0;
    wrapper.setAttribute('role','region');
    wrapper.setAttribute('aria-label','Scrollable official readings');
    const table=node('table'),head=node('thead'),body=node('tbody'),title=node('tr');
    for(const col of cols){
      const th=label(node('th'),col);
      th.scope='col';
      title.append(th);
    }
    head.append(title);
    for(const values of rows){
      const row=node('tr');
      const name=node('th',values[0]);name.scope='row';
      row.append(name);
      for(const value of values.slice(1))row.append(typeof value==='string'?node('td',value):value);
      body.append(row);
    }
    table.append(head,body);
    wrapper.append(table);
    return wrapper;
  }
  function cards(report,dispatch){
    const {groups,net_mwh}=report.summary;
    function sum(names){
      const values=names.map(name=>groups[name]?.mwh).filter(Number.isFinite);
      return values.length?values.reduce((total,mwh)=>total+mwh,0):null;
    }
    const strip=node('div','','official-grid');
    const entries=[['total',formatValue(net_mwh)],['renewable',formatValue(sum(renewableSources))],
      ['thermal',formatValue(sum(thermalSources))],['storage',formatValue(groups['Storage (net)']?.mwh)]];
    if(dispatch)entries.push(['peak',format.format(Math.max(...dispatch.total))+' MW']);
    for(const [title,value] of entries){
      const card=node('article','','official-card');
      card.append(label(node('h3'),title),node('strong',value));
      strip.append(card);
    }
    return strip;
  }
  function breakdown(report){
    const rows=Object.entries(report.summary.groups).sort((a,b)=>(b[1].mwh??-Infinity)-(a[1].mwh??-Infinity));
    const positive=rows.reduce((total,[name,group])=>name==='Storage (net)'?total:total+Math.max(group.mwh??0,0),0);
    const result=section('breakdown');
    result.append(table(['kind','energy','share'],rows.map(([name,group])=>{
      const amount=node('td',formatValue(group.mwh),'official-number');
      const share=positive&&group.mwh>=0&&group.mwh!==null&&name!=='Storage (net)'?100*group.mwh/positive:null;
      if(share!==null){
        const bar=node('span','','official-bar'),fill=node('i');
        bar.setAttribute('aria-hidden','true');
        fill.style.width=share+'%';
        fill.style.backgroundColor=SLGIAnalysis.sourceColor(name);
        bar.append(fill);
        amount.append(bar);
      }
      return [name,amount,share===null?'—':format.format(share)+'%'];
    })),label(node('p','','fine'),'batteryNote'));
    return result;
  }
  function download(report){
    const csvCell=value=>{
      if(value===null||value===undefined)return '';
      let text=String(value);
      if(typeof value==='string'&&/^\s*[=+\-@]/.test(text))text="'"+text;
      return '"'+text.replaceAll('"','""')+'"';
    };
    const rows=[['report_date','plant_id','plant_or_aggregate','publisher_category','source_group','energy_mwh','official_source_url'],
      ...report.rows.map(row=>[report.date,row.plant_id,row.plant,row.publisher_category,row.source,row.mwh,report.source_url])];
    const blob=new Blob([rows.map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'});
    const a=node('a');
    a.href=URL.createObjectURL(blob);
    a.download='pucsl-daily-generation-'+report.date+'.csv';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
  function details(report){
    const result=section('plants',true);
    const button=label(node('button','','secondary-action'),'download');
    button.type='button';
    button.addEventListener('click',()=>download(report));
    result.append(button,table(['plant','kind','energy'],report.rows.map(row=>[row.plant,row.publisher_category||row.source,formatValue(row.mwh)])));
    return result;
  }
  function history(){
    const result=section('history',true);
    result.append(table(['date','energy'],Object.entries(catalog.pucsl.days).reverse().slice(0,14)
      .map(([date,day])=>[prettyDate(date),formatValue(day.net_mwh)])));
    return result;
  }
  function dispatchSection(date,hasDispatch){
    const result=section('archiveDetails');
    if(!hasDispatch){
      result.append(label(node('p'),'dispatchMissing'));
      return result;
    }
    const link=label(node('a','','slgi-text-action'),'dispatchLink');
    link.href='#view-explore?date='+encodeURIComponent(date);
    result.append(link);
    return result;
  }
  function setPublisherStatus(){
    const {edl,pucsl,checked_at:checked}=catalog;
    const edlStatus=byId('official-edl-status');
    const pucslStatus=byId('official-pucsl-status');
    edlStatus.replaceChildren(label(node('span'),edl.status==='verification_required'?'edlBlocked':'edlDirect'));
    pucslStatus.replaceChildren(pucsl.latest?label(node('span'),'latest',{date:prettyDate(pucsl.latest)}):label(node('span'),'noSaved'));
    if(Number.isFinite(Date.parse(checked))){
      const time=checkTime.format(new Date(checked));
      for(const output of [edlStatus,pucslStatus])output.append(node('br'),label(node('span'),'checked',{time}));
    }
    if(pucsl.dispatch_latest)pucslStatus.append(node('br'),label(node('span'),'dispatchDate',{date:prettyDate(pucsl.dispatch_latest)}));
    if(pucsl.status==='error')pucslStatus.append(node('br'),label(node('span'),'energyFailure'));
    const yesterday=SLGIAnalytics.shiftDate(localDay(),-1);
    if(pucsl.status==='empty'||(pucsl.status==='ok'&&pucsl.latest&&pucsl.latest<yesterday))pucslStatus.append(node('br'),label(node('span'),'energyGap'));
  }
  async function display(){
    const version=++request,date=picker.value;
    picker.disabled=source.value!=='pucsl'||!date;
    if(source.value==='edl'){
      content.hidden=true;
      label(status,catalog?.edl.status==='verification_required'?'edlBlocked':'edlDirect');
      return;
    }
    if(!date){
      content.hidden=true;
      label(status,'noSaved');
      return;
    }
    label(status,'loading');
    try {
      const reuse=loaded?.date===date&&loaded.checked===catalog.checked_at;
      const report=reuse?loaded.report:await json('data/official/pucsl/'+encodeURIComponent(date)+'.json');
      if(!archiveReady)await refreshArchive();
      const dispatch=(archiveDates.includes(date)||date===catalog.pucsl.dispatch_latest)?await fetchDay(date).catch(()=>null):null;
      if(version!==request)return;
      loaded={date,checked:catalog.checked_at,report};
      const coverage=label(node('p','','fine'),'coverage',{available:report.summary.available,listed:report.summary.listed});
      content.replaceChildren(cards(report,dispatch),coverage);
      if(report.summary.available<report.summary.listed)content.append(label(node('p','','slgi-energy-warning'),'partial'));
      content.append(breakdown(report),details(report),history(),dispatchSection(date,!!dispatch));
      content.hidden=false;
      label(status,'published',{date:prettyDate(date)});
    } catch(error){
      if(version!==request)return;
      if(loaded?.date!==date)content.hidden=true;
      label(status,'fetchError');
    }
  }
  function setDates(){
    const old=picker.value;
    const dates=Object.keys(catalog.pucsl.days).sort().reverse();
    picker.replaceChildren(...dates.map(date=>new Option(prettyDate(date),date)));
    picker.value=!followsLatest&&dates.includes(old)?old:catalog.pucsl.latest||'';
  }
  async function update(){
    if(panel.hidden||busy)return;
    busy=true;
    refresh.disabled=true;
    if(!catalog)label(status,'checking');
    try{
      const next=await json('data/official/index.json');
      if(next.schema_version!==1||!next.pucsl?.days||!next.edl)throw Error('Invalid official data index');
      const changed=!catalog||catalog.checked_at!==next.checked_at;
      catalog=next;
      setPublisherStatus();
      setDates();
      if(changed||content.hidden)await display();
    } catch(error){
      label(status,'fetchError');
    } finally {
      busy=false;
      refresh.disabled=false;
    }
  }
  refresh.addEventListener('click',update);
  source.addEventListener('change',display);
  picker.addEventListener('change',()=>{
    followsLatest=picker.value===catalog?.pucsl.latest;
    display();
  });
  document.addEventListener('slgi:tabchange',event=>{
    if(event.detail.name==='official')update();
  });
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)update();
  });
  setInterval(update,300000);
  if(!panel.hidden)update();
})();
