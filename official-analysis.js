(function(root){
  'use strict';
  const periods=typeof module==='object'&&module.exports?require('./energy-analysis.js'):root.SLGIEnergyAnalysis;
  const dateStep=86400000;
  const validReading=reading=>Number.isFinite(reading?.net_mwh);
  const completeReading=reading=>validReading(reading)&&reading.listed>0&&reading.available===reading.listed;

  function shift(date,days){
    return new Date(Date.parse(date+'T00:00:00Z')+days*dateStep).toISOString().slice(0,10);
  }

  function dateRange(end,count){
    return Array.from({length:count},(_,index)=>shift(end,index-count+1));
  }

  function summarize(days,dates){
    const readings=dates.map(date=>days[date]);
    const reported=readings.filter(validReading);
    const complete=reported.filter(completeReading);
    return {
      start:dates[0],end:dates.at(-1),expected:dates.length,reported:reported.length,complete:complete.length,
      net:reported.length?reported.reduce((total,day)=>total+day.net_mwh,0):null,
      rowCounts:[...new Set(complete.map(day=>day.listed))]
    };
  }

  function ranges(days,date,period){
    const window=period==='six'?periods.datesFor(date,'six'):dateRange(date,{day:1,week:7,month:30}[period]);
    const selected=summarize(days,window);
    const previous=summarize(days,dateRange(shift(selected.start,-1),window.length));
    const sameRowCount=selected.rowCounts.length===1&&previous.rowCounts.length===1&&selected.rowCounts[0]===previous.rowCounts[0];
    const canCompare=sameRowCount&&selected.complete===selected.expected&&previous.complete===previous.expected&&previous.net>0;
    const trendDates=period==='day'?dateRange(date,7):window;
    const groupSize=period==='six'?7:1;
    const buckets=[];
    for(let end=trendDates.length;end>0;end-=groupSize){
      const bucket=summarize(days,trendDates.slice(Math.max(0,end-groupSize),end));
      buckets.unshift({...bucket,average:bucket.reported?bucket.net/bucket.reported:null});
    }
    return {selected,previous,change:canCompare?100*(selected.net-previous.net)/previous.net:null,buckets};
  }

  function mix(groups,renewableSources){
    const generating=Object.entries(groups)
      .filter(([name,group])=>name!=='Storage (net)'&&Number.isFinite(group.mwh)&&group.mwh>0)
      .sort((a,b)=>b[1].mwh-a[1].mwh);
    const positive=generating.reduce((total,[,group])=>total+group.mwh,0);
    const renewable=generating.reduce((total,[name,group])=>total+(renewableSources.includes(name)?group.mwh:0),0);
    return {positive,renewableShare:positive?100*renewable/positive:null,leader:generating[0]?.[0],leaderShare:positive?100*generating[0][1].mwh/positive:null};
  }

  const api={ranges,mix};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.SLGIOfficialAnalysis=api;
})(typeof globalThis==='undefined'?this:globalThis);
