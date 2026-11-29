/* Estimates from archived point readings. The dispatch and plant KPI calculations are independent. */
(function(root){
  'use strict';
  const intervalCount=96,dayMs=86400000;
  const dispatch=typeof module==='object'&&module.exports?require('./analysis.js'):root.SLGIAnalysis;

  function datesFor(anchor,period){
    if(period!=='six')return dispatch.periodDates(anchor,period);
    dispatch.periodDates(anchor,'day'); // Verify the reporting date first.
    const end=new Date(anchor+'T00:00:00Z');
    const year=end.getUTCFullYear(),month=end.getUTCMonth(),day=end.getUTCDate();
    const daysInStartMonth=new Date(Date.UTC(year,month-5,0)).getUTCDate();
    const start=Date.UTC(year,month-6,Math.min(day,daysInStartMonth))+dayMs;
    const count=Math.round((end.getTime()-start)/dayMs)+1;
    return Array.from({length:count},(_,i)=>new Date(start+i*dayMs).toISOString().slice(0,10));
  }

  function summarize(samples,start,end,window='all'){
    let sum=0,seen=0,expected=0;
    for(let index=start;index<end;index++){
      const endingMinute=(index%intervalCount+1)*15;
      const daytime=endingMinute>360&&endingMinute<=1080;
      if((window==='day'&&!daytime)||(window==='night'&&daytime))continue;
      expected++;
      const value=samples?.[index];
      if(!Number.isFinite(value))continue;
      sum+=value;
      seen++;
    }
    return {mwh:seen?sum/4:null,seen,expected};
  }

  function report(dates,series,window='all'){
    return Object.entries(series).map(([name,samples])=>({
      name,
      total:summarize(samples,0,dates.length*intervalCount,window),
      daily:dates.map((date,index)=>({date,...summarize(samples,index*intervalCount,(index+1)*intervalCount,window)}))
    }));
  }
  const api={datesFor,report};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.SLGIEnergyAnalysis=api;
})(typeof globalThis==='undefined'?this:globalThis);
