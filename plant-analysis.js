// National context stays separate from user-entered plant measurements.
(function(root){
  'use strict';
  const A=typeof module==='object'&&module.exports?require('./analytics.js'):root.SLGIAnalytics;
  const W=typeof module==='object'&&module.exports?require('./renewable-watch.js'):root.SLGIRenewableWatch;
  const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
  const complete=a=>Array.isArray(a)&&a.length===96&&a.every(x=>Number.isFinite(x)&&x>=0);
  function series(day,kind){
    if(kind==='hydro'||kind==='solar')return W.extract(day,kind);
    if(kind!=='allsolar')throw Error('Unknown plant-desk source');
    const values=day?.groups?.Solar;
    const members=Object.keys(day?.plants||{}).filter(label=>/solar/i.test(day?.plant_categories?.[label]||label)).sort();
    return complete(values)&&members.length?{ok:true,label:'Solar · combined reported group',identity:members.join('|'),values}:{ok:false,reason:'Complete combined solar group and constituent identities unavailable.'};
  }
  function quantile(values,p){
    if(!values.length)return null;
    const a=[...values].sort((x,y)=>x-y),position=(a.length-1)*p,i=Math.floor(position);
    return a[i]+(a[Math.min(i+1,a.length-1)]-a[i])*(position-i);
  }
  function dayStats(values){
    if(!complete(values))return null;
    const daytime=values.filter((_,i)=>(i+1)*15>360&&(i+1)*15<=1080);
    const night=values.filter((_,i)=>(i+1)*15<=360||(i+1)*15>1080);
    const window=values.map((v,i)=>({v,i})).filter(x=>(x.i+1)*15>540&&(x.i+1)*15<=960);
    let largestDrop=null;
    for(const {v,i} of window){if(i===0)continue;const drop=values[i-1]-v;if(drop>0&&(!largestDrop||drop>largestDrop.mw))largestDrop={mw:drop,index:i,from:values[i-1],to:v}}
    return {...A.describe(values),dayMean:mean(daytime),nightMean:mean(night),windowMean:mean(window.map(x=>x.v)),largestDrop};
  }
  function sectorReport(anchor,history,kind,span=28){
    if(![7,28].includes(span))throw Error('History must be 7 or 28 calendar days');
    const selected=history[anchor],target=series(selected,kind);
    const dates=Array.from({length:span},(_,i)=>A.shiftDate(anchor,i-span+1));
    const rows=dates.map(date=>{
      const day=history[date],s=series(day,kind),same=target.ok&&s.ok&&s.label===target.label&&s.identity===target.identity&&day?.date===date;
      return {date,label:s.label||'',stats:same?dayStats(s.values):null,sourceUrl:day?.source_url||'',sha256:day?.sha256||'',reason:same?'':day?.date!==date?'No matching archived day.':!target.ok?'Selected source unavailable.':s.reason||'Source identity differs from selected date.'};
    });
    // Reference statistics exclude the selected day and future records.
    const prior=rows.filter(row=>row.date<anchor&&row.stats),reference=prior.length>=4?{
      count:prior.length,dates:prior.map(row=>row.date),median:quantile(prior.map(row=>row.stats.windowMean),.5),
      lower:quantile(prior.map(row=>row.stats.windowMean),.1),upper:quantile(prior.map(row=>row.stats.windowMean),.9)
    }:null;
    const stats=target.ok&&selected?.date===anchor?dayStats(target.values):null;
    const previous=rows.find(row=>row.date===A.shiftDate(anchor,-1));
    const delta=stats&&previous?.stats?stats.windowMean-previous.stats.windowMean:null;
    const percent=delta!==null&&previous.stats.windowMean>0?delta/previous.stats.windowMean*100:null;
    return {anchor,kind,span,label:target.label||'',reason:target.reason||'',rows,available:rows.filter(row=>row.stats).length,
      stats,reference,previousDate:previous?.date||null,delta,percent,sourceUrl:selected?.source_url||'',sha256:selected?.sha256||''};
  }
  function measuredKPIs(input){
    const {kind,days,energy,capacityAC,capacityDC=null,irradiation=null,budget=null,flow=null,head=null,efficiency=null}=input;
    if(!['solar','hydro'].includes(kind))throw Error('Choose solar or mini hydro.');
    if(!Number.isInteger(days)||days<1||days>366)throw Error('Reporting days must be an integer from 1 to 366.');
    if(!Number.isFinite(energy)||energy<0)throw Error('Measured energy must be zero or a positive number in kWh.');
    if(!Number.isFinite(capacityAC)||capacityAC<=0)throw Error('Installed AC capacity must be greater than zero in kW.');
    for(const [name,value] of Object.entries({capacityDC,irradiation,budget,head}))if(value!==null&&(!Number.isFinite(value)||value<=0))throw Error(name+' must be greater than zero when entered.');
    if(flow!==null&&(!Number.isFinite(flow)||flow<0))throw Error('Flow must be zero or a positive number in m³/s.');
    if(efficiency!==null&&(!Number.isFinite(efficiency)||efficiency<=0||efficiency>100))throw Error('Overall efficiency must be greater than 0 and no more than 100%.');
    const capacityFactor=energy/(capacityAC*24*days)*100,fullLoadHours=energy/capacityAC;
    const specificYield=kind==='solar'&&capacityDC!==null?energy/capacityDC:null;
    const performanceRatio=kind==='solar'&&capacityDC!==null&&irradiation!==null?energy/(capacityDC*irradiation)*100:null;
    const hydraulicPower=kind==='hydro'&&flow!==null&&head!==null&&efficiency!==null?9.80665*flow*head*efficiency/100:null;
    const warnings=[];
    if(capacityFactor>100)warnings.push('AC capacity factor exceeds 100%. Check meter scaling, energy boundary, reporting days and AC nameplate capacity.');
    if(performanceRatio!==null&&performanceRatio>100)warnings.push('PR exceeds 100%. Review irradiation, capacity, meter boundary and bifacial contribution; this alone does not establish an error.');
    if(hydraulicPower!==null&&hydraulicPower>capacityAC)warnings.push('The hydraulic estimate exceeds AC nameplate capacity. Actual output is constrained by equipment and operating limits.');
    return {kind,days,energy,capacityAC,capacityFactor,fullLoadHours,meanKW:energy/(days*24),dailyKWh:energy/days,
      specificYield,performanceRatio,hydraulicPower,budgetVariance:budget===null?null:energy-budget,
      budgetPercent:budget===null?null:(energy-budget)/budget*100,warnings};
  }
  const api={series,quantile,dayStats,sectorReport,measuredKPIs};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.SLGIPlantAnalysis=api;
})(typeof globalThis!=='undefined'?globalThis:this);
