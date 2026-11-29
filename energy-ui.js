(function(){
  'use strict';
  const byId=id=>document.getElementById(id);
  const panel=byId('energy-panel'),daily=byId('energy-daily'),status=byId('energy-status');
  const periodSelect=byId('energy-period'),windowSelect=byId('energy-window'),units=byId('energy-unit');
  const totalsBody=byId('energy-table').tBodies[0],dailyBody=byId('energy-daily-table').tBodies[0];
  const format=new Intl.NumberFormat('en-LK',{maximumFractionDigits:2});
  let context=null,loaded=null,ticket=0;

  function message(key,params,fallback){SLGILanguage.set(status,key,params,fallback);}
  function cell(value,tag='td'){
    const node=document.createElement(tag);
    if(tag==='th')node.scope='row';
    node.textContent=value;
    return node;
  }
  function energyCell(result,comparison){
    if(result.mwh===null)return SLGILanguage.set(cell(''),'today.missing',{},'No readings');
    const amount=result.mwh*(units.value==='kWh'?1000:1);
    const node=cell(format.format(amount));
    if(amount<0)node.classList.add('slgi-energy-negative');
    if(comparison?.max>0){
      const track=document.createElement('span'),bar=document.createElement('span');
      track.className='slgi-energy-track';
      track.setAttribute('aria-hidden','true');
      bar.style.width=(100*Math.abs(result.mwh)/comparison.max)+'%';
      bar.style.backgroundColor=color(comparison.name);
      track.append(bar);
      node.append(track);
    }
    return node;
  }
  function coverageCell(result){
    const node=cell('');
    SLGILanguage.set(node,'energy.partial',{seen:format.format(result.seen),expected:format.format(result.expected)},'{seen} / {expected} readings');
    return node;
  }
  function draw(){
    if(!loaded)return;
    const {dates,series}=loaded;
    const results=SLGIEnergyAnalysis.report(dates,series,windowSelect.value);
    byId('energy-unit-label').textContent='('+units.value+')';
    byId('energy-daily-unit').textContent='('+units.value+')';
    const max=Math.max(0,...results.map(({total})=>Math.abs(total.mwh??0)));
    totalsBody.replaceChildren(...results.map(({name,total})=>{
      const row=document.createElement('tr');
      const source=cell(name,'th');
      const dot=document.createElement('span');
      dot.className='slgi-energy-source';
      dot.style.backgroundColor=color(name);
      dot.setAttribute('aria-hidden','true');
      source.prepend(dot);
      row.append(source,energyCell(total,{name,max}),coverageCell(total));
      return row;
    }));
    byId('energy-results').hidden=false;
    byId('energy-incomplete').hidden=results.every(({total})=>total.seen===total.expected);
    byId('energy-signed').hidden=!results.some(({total})=>total.mwh<0);
    message('energy.description',{start:dates[0],end:dates.at(-1)},'{start} to {end} · Sri Lanka time');
    daily.hidden=dates.length===1;
    dailyBody.replaceChildren();
    if(daily.open&&!daily.hidden)drawDaily(results);
  }
  function drawDaily(results){
    const fragment=document.createDocumentFragment();
    for(let index=0;index<loaded.dates.length;index++){
      for(const {name,daily:rows} of results){
        const result=rows[index],row=document.createElement('tr');
        row.append(cell(result.date,'th'),cell(name),energyCell(result),coverageCell(result));
        fragment.append(row);
      }
    }
    dailyBody.replaceChildren(fragment);
  }
  function fromArchive(names,dates,records){
    return Object.fromEntries(names.map(label=>{
      const kind=label==='Reported net total'?'total':label.startsWith('Plant: ')?'plant':'group';
      const name=label.replace(/^(Source|Plant): /,'');
      const values=SLGIAnalysis.intervalSeries(dates,records,kind,[name])[name];
      return [label,values];
    }));
  }
  async function load(){
    const request=++ticket;
    loaded=null;
    if(!panel.open)return;
    byId('energy-results').hidden=true;
    if(!context){
      message('energy.empty',{},'Choose a saved date and at least one source above.');
      return;
    }
    const {model,period,day,archiveDates,fetchDay}=context;
    const selectedPeriod=periodSelect.value==='chart'?period:periodSelect.value;
    const dates=SLGIEnergyAnalysis.datesFor(day.date,selectedPeriod);
    if(selectedPeriod===period){
      loaded={dates,series:model.series};
      draw();
      return;
    }
    message('energy.loads',{},'Loading energy readings…');
    const archived=new Set(archiveDates);
    const targets=day.imported?[]:dates.filter(date=>archived.has(date));
    const records={};
    records[day.date]=day;
    let cursor=0;
    async function worker(){
      while(request===ticket&&cursor<targets.length){
        const date=targets[cursor++];
        if(records[date])continue;
        try{records[date]=await fetchDay(date);}catch(_){/* Missing readings remain uncovered. */}
      }
    }
    await Promise.all(Array.from({length:Math.min(6,targets.length)},worker));
    if(request!==ticket)return;
    loaded={dates,series:fromArchive(Object.keys(model.series),dates,records)};
    draw();
  }
  panel.addEventListener('toggle',load);
  periodSelect.addEventListener('change',load);
  windowSelect.addEventListener('change',draw);
  units.addEventListener('change',draw);
  daily.addEventListener('toggle',()=>{
    if(!loaded||!daily.open||daily.hidden)return;
    drawDaily(SLGIEnergyAnalysis.report(loaded.dates,loaded.series,windowSelect.value));
  });
  window.SLGIEnergyPanel={
    update(model,period,day,archiveDates,fetchDay){
      context=model&&day?{model,period,day,archiveDates,fetchDay}:null;
      load();
    }
  };
})();
