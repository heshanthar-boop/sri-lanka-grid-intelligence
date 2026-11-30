(function(){
  'use strict';
  const byId=id=>document.getElementById(id);
  const panel=byId('view-official');
  const picker=byId('official-date');
  const range=byId('official-range');
  const unit=byId('official-unit');
  const latest=byId('official-latest');
  const refresh=byId('official-refresh');
  const status=byId('official-status');
  const content=byId('official-content');
  const copy={
  "tab": "Official Data",
  "title": "Official generation data",
  "intro": "See how much electricity PUCSL reported, which sources supplied it, and how it changed.",
  "refresh": "Refresh saved data",
  "edlLink": "Open EDL GenSum ↗",
  "pucslLink": "Open PUCSL Generation Profile ↗",
  "publisher": "Publisher",
  "date": "Reporting date",
  "method": "How to read this page",
  "units": "MW tells you how much power is being produced at a given time. MWh and kWh tell you how much energy was produced over time. 1 MWh = 1,000 kWh. Totals here add the rows published by PUCSL, including signed storage. Gaps stay blank.",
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
  "total": "Reported energy",
  "renewable": "Renewable energy",
  "thermal": "Thermal energy",
  "storage": "Net battery energy",
  "breakdown": "Generation by source",
  "plants": "All published plant and aggregate rows",
  "kind": "Source",
  "plant": "Plant or aggregate",
  "energy": "Energy (MWh)",
  "share": "Share of generation",
  "published": "PUCSL daily energy · {date}",
  "coverage": "{available} of {listed} published rows have values.",
  "partial": "Some listed rows have no reading. Totals reflect available rows only.",
  "batteryNote": "Negative storage energy means net charging. Storage is excluded from generation-share percentages.",
  "history": "Recent daily energy totals",
  "download": "Download plant data (CSV)",
  "archiveDetails": "15-minute dispatch archive",
  "energyFailure": "Daily energy could not be refreshed during the last check.",
  "energyGap": "The latest check found no daily energy report for the newest reporting day.",
  "energyIncomplete": "The newest date has incomplete readings. Review the coverage before comparing totals.",
  "publishers": "Official sources and update status",
  "range": "Compare over",
  "rangeDay": "Day",
  "rangeWeek": "Week · 7 days",
  "rangeMonth": "Month · 30 days",
  "rangeSix": "6 months",
  "unit": "Unit",
  "latestAction": "Latest report",
  "dailyTitle": "Selected day · {date}",
  "rangeTitle": "Energy over the selected period",
  "dateSpan": "{start} to {end}",
  "mix": "{source} supplied the most energy ({leading}%). Renewables supplied {renewable}%.",
  "noReading": "No reading",
  "missing": "Missing report",
  "rangeCoverage": "{reported} of {expected} days have energy data. {complete} of {expected} have all listed readings.",
  "periodTotal": "Energy reported",
  "comparison": "Change from previous period",
  "previous": "Previous period · {dates}",
  "comparisonUnavailable": "No fair comparison",
  "comparisonHelp": "Both periods need all listed readings and the same number of rows each day.",
  "trendTitle": "How energy changed",
  "trendRecent": "Daily energy over the 7 days ending on your selected date.",
  "trendDaily": "Daily energy across your selected period.",
  "trendWeekly": "Each bar shows the average energy per reported day in a group of up to 7 days.",
  "trendAxis": "Energy ({unit})",
  "trendKey": "Striped bars show incomplete data. Blank slots are days or groups with no report.",
  "trendValues": "View trend values",
  "trendReading": "Reported energy ({unit})",
  "trendAverage": "Daily average ({unit})",
  "trendCoverage": "Reports available",
  "trendCount": "{reported}/{expected} days · {complete} complete",
  "plantSearch": "Find a plant or source",
  "plantSearchSummary": "{matches} of {total} rows shown",
  "plantEmpty": "No matching plants or sources.",
  "tableRegion": "Scrollable data table",
  "energyUnit": "Energy ({unit})"
};
  const format=new Intl.NumberFormat('en-LK',{maximumFractionDigits:2});
  const checkTime=new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Colombo'});
  const renewableSources=['Major hydro','Mini hydro','Solar','Wind','Biomass'];
  const thermalSources=['Coal','Oil (CEB)','Oil (IPP)'];
  let catalog=null,loaded=null,request=0,busy=false;
  let followsLatest=true;
  const {ranges,mix}=SLGIOfficialAnalysis;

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
    return format.format(mwh*(unit.value==='kWh'?1000:1))+' '+unit.value;
  }
  function reading(mwh){
    return Number.isFinite(mwh)?node('span',formatValue(mwh)):label(node('span'),'noReading');
  }
  function periodLabel(start,end){
    if(start===end)return node('span',prettyDate(start));
    return label(node('span'),'dateSpan',{start:prettyDate(start),end:prettyDate(end)});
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
    wrapper.setAttribute('aria-label',SLGILanguage.text('official.tableRegion',{},copy.tableRegion));
    const table=node('table'),head=node('thead'),body=node('tbody'),title=node('tr');
    for(const col of cols){
      const th=typeof col==='string'?label(node('th'),col):col;
      th.scope='col';
      title.append(th);
    }
    head.append(title);
    for(const values of rows){
      const row=node('tr');
      const name=node('th');name.scope='row';
      name.append(values[0]);
      row.append(name);
      for(const value of values.slice(1))row.append(typeof value==='string'?node('td',value):value);
      body.append(row);
    }
    table.append(head,body);
    wrapper.append(table);
    return wrapper;
  }
  function cards(report){
    const {groups,net_mwh}=report.summary;
    function sum(names){
      const values=names.map(name=>groups[name]?.mwh).filter(Number.isFinite);
      return values.length?values.reduce((total,mwh)=>total+mwh,0):null;
    }
    const strip=node('div','','official-grid');
    const entries=[['total',net_mwh],['renewable',sum(renewableSources)],
      ['thermal',sum(thermalSources)],['storage',groups['Storage (net)']?.mwh]];
    for(const [title,value] of entries){
      const card=node('article','','official-card');
      const amount=node('strong');
      amount.append(reading(value));
      card.append(label(node('h3'),title),amount);
      strip.append(card);
    }
    return strip;
  }
  function breakdown(report){
    const rows=Object.entries(report.summary.groups).sort((a,b)=>(b[1].mwh??-Infinity)-(a[1].mwh??-Infinity));
    const {positive}=mix(report.summary.groups,renewableSources);
    const result=section('breakdown');
    result.append(table(['kind',label(node('th'),'energyUnit',{unit:unit.value}),'share'],rows.map(([name,group])=>{
      const amount=node('td','','official-number');
      amount.append(reading(group.mwh));
      const share=positive&&Number.isFinite(group.mwh)&&group.mwh>=0&&name!=='Storage (net)'?100*group.mwh/positive:null;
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
    const tools=node('div','','official-plant-tools');
    const search=node('input');
    search.type='search';
    const field=node('label');
    field.append(label(node('span'),'plantSearch'),search);
    const button=label(node('button','','secondary-action'),'download');
    button.type='button';
    button.addEventListener('click',()=>download(report));
    tools.append(field,button);
    const matching=node('p','','fine');
    matching.setAttribute('role','status');
    const empty=label(node('p'),'plantEmpty');
    const readings=table(['plant','kind',label(node('th'),'energyUnit',{unit:unit.value})],report.rows.map(row=>{
      const amount=node('td');
      amount.append(reading(row.mwh));
      return [row.plant,row.publisher_category||row.source,amount];
    }));
    const tableRows=readings.querySelectorAll('tbody tr');
    function filter(){
      const term=search.value.trim().toLocaleLowerCase();
      let count=0;
      report.rows.forEach((row,index)=>{
        const haystack=[row.plant,row.publisher_category,row.source].join(' ').toLocaleLowerCase();
        const matches=haystack.includes(term);
        tableRows[index].hidden=!matches;
        if(matches)count++;
      });
      label(matching,'plantSearchSummary',{matches:count,total:report.rows.length});
      empty.hidden=count!==0;
      readings.hidden=count===0;
    }
    search.addEventListener('input',filter);
    filter();
    result.append(tools,matching,empty,readings);
    return result;
  }
  function rangeSummary(data){
    const {selected,previous,change}=data;
    const result=section('rangeTitle');
    const dates=node('p','','official-dates');
    dates.append(periodLabel(selected.start,selected.end));
    const grid=node('div','','official-grid official-range-grid');
    const total=node('article','','official-card');
    const amount=node('strong');
    amount.append(reading(selected.net));
    total.append(label(node('h3'),'periodTotal'),amount,label(node('p'),'rangeCoverage',selected));
    const comparison=node('article','','official-card');
    const value=node('strong','','official-comparison');
    if(change===null)value.append(label(node('span'),'comparisonUnavailable'));
    else value.textContent=(change>0?'+':'')+format.format(change)+'%';
    comparison.append(label(node('h3'),'comparison'),value,
      label(node('p'),'previous',{dates:prettyDate(previous.start)+(previous.end===previous.start?'':' – '+prettyDate(previous.end))}));
    if(change===null)comparison.append(label(node('p'),'comparisonHelp'));
    if(range.value!=='day')grid.append(total);
    grid.append(comparison);
    result.append(dates,grid);
    return result;
  }
  function trend(data){
    const {buckets}=data;
    const result=section('trendTitle');
    const labelKey=range.value==='six'?'trendWeekly':range.value==='day'?'trendRecent':'trendDaily';
    const description=label(node('p','','fine'),labelKey);
    description.id='official-trend-description';
    const chart=node('div','','official-trend');
    chart.setAttribute('role','img');
    chart.setAttribute('aria-labelledby','official-trend-axis official-trend-description official-trend-key');
    const title=label(node('p','','official-axis-title'),'trendAxis',{unit:unit.value});
    title.id='official-trend-axis';
    const numbers=buckets.map(bucket=>bucket.average).filter(Number.isFinite);
    const max=Math.max(0,...numbers),min=Math.min(0,...numbers);
    const span=max-min||1;
    const zero=max===min?100:max/span*100;
    const plot=node('div','','official-plot');
    const axis=node('div','','official-axis');
    axis.append(node('span',max===min?'':formatValue(max)),node('span',formatValue(min)));
    const chartBody=node('div','','official-plot-body');
    const bars=node('div','','official-trend-bars');
    bars.style.setProperty('--official-zero',zero+'%');
    for(const bucket of buckets){
      const slot=node('div','','official-trend-slot');
      if(bucket.average!==null){
        const bar=node('span','','official-trend-bar');
        if(bucket.complete!==bucket.expected)bar.classList.add('is-partial');
        const end=max===min?100:(max-bucket.average)/span*100;
        if(bucket.average===0)bar.classList.add('is-zero');
        bar.style.top=Math.min(zero,end)+'%';
        bar.style.height=Math.abs(zero-end)+'%';
        slot.append(bar);
      }
      bars.append(slot);
    }
    const ends=node('div','','official-axis-dates');
    ends.append(node('span',prettyDate(buckets[0].start)),node('span',prettyDate(buckets.at(-1).end)));
    chartBody.append(bars,ends);
    plot.append(axis,chartBody);
    chart.append(title,plot);
    const key=label(node('p','','fine'),'trendKey');
    key.id='official-trend-key';
    const exact=section('trendValues',true);
    exact.append(table(['date',
      label(node('th'),range.value==='six'?'trendAverage':'trendReading',{unit:unit.value}),'trendCoverage'],
      [...buckets].reverse().map(bucket=>{
        const reportDate=periodLabel(bucket.start,bucket.end);
        const sum=node('td');
        sum.append(bucket.reported?reading(bucket.average):label(node('span'),'missing'));
        return [reportDate,sum,label(node('td'),'trendCount',bucket)];
      })));
    result.append(description,chart,key,exact);
    return result;
  }
  function dispatchSection(date,dispatch){
    const result=section('archiveDetails',true);
    if(!dispatch){
      result.append(label(node('p'),'dispatchMissing'));
      return result;
    }
    const peak=label(node('span'),'peak');
    const value=node('strong',format.format(Math.max(...dispatch.total))+' MW');
    const info=node('p');
    info.append(peak,' · ',value);
    const link=label(node('a','','slgi-text-action'),'dispatchLink');
    link.href='#view-explore?date='+encodeURIComponent(date);
    result.append(info,link);
    return result;
  }
  function showReport(report,dispatch){
    const date=report.date;
    const periods=ranges(catalog.pucsl.days,date,range.value);
    const daily=section('dailyTitle');
    label(daily.firstChild,'dailyTitle',{date:prettyDate(date)});
    const snapshot=mix(report.summary.groups,renewableSources);
    if(snapshot.leader){
      daily.append(label(node('p','','official-insight'),'mix',{
        source:snapshot.leader, leading:format.format(snapshot.leaderShare),renewable:format.format(snapshot.renewableShare)
      }));
    }
    daily.append(cards(report),label(node('p','','fine'),'coverage',report.summary));
    if(report.summary.available<report.summary.listed)daily.append(label(node('p','','slgi-energy-warning'),'partial'));
    const periodSummary=rangeSummary(periods);
    const chart=trend(periods);
    content.replaceChildren(...(range.value==='day'?[daily,periodSummary,chart]:[periodSummary,chart,daily]),
      breakdown(report),details(report),dispatchSection(date,dispatch));
    content.hidden=false;
    label(status,'published',{date:prettyDate(date)});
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
    picker.disabled=!date;
    latest.disabled=!catalog?.pucsl.latest||date===catalog.pucsl.latest;
    if(!date){
      content.hidden=true;
      label(status,'noSaved');
      return;
    }
    label(status,'loading');
    if(loaded?.date!==date)content.hidden=true;
    try {
      const reuse=loaded?.date===date&&loaded.checked===catalog.checked_at;
      const report=reuse?loaded.report:await json('data/official/pucsl/'+encodeURIComponent(date)+'.json');
      if(version!==request)return;
      const dispatch=reuse?loaded.dispatch:null;
      loaded={date,checked:catalog.checked_at,report,dispatch};
      showReport(report,dispatch);
      if(!reuse){
        if(!archiveReady)await refreshArchive().catch(()=>{});
        if(version!==request)return;
        if(archiveDates.includes(date)||date===catalog.pucsl.dispatch_latest){
          const archiveDay=await fetchDay(date).catch(()=>null);
          if(version!==request||!archiveDay)return;
          loaded.dispatch=archiveDay;
          const previous=content.lastElementChild;
          const updated=dispatchSection(date,archiveDay);
          updated.open=previous.open;
          previous.replaceWith(updated);
        }
      }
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
  function changePresentation(){
    if(loaded?.date===picker.value&&!content.hidden)showReport(loaded.report,loaded.dispatch);
  }
  range.addEventListener('change',changePresentation);
  unit.addEventListener('change',changePresentation);
  latest.addEventListener('click',()=>{
    followsLatest=true;
    picker.value=catalog.pucsl.latest;
    picker.focus();
    display();
  });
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
