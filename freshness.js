(function(root){
  'use strict';
  const day=d=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
  function describe(status,dates,now=Date.now()){
    const latest=[...dates].sort().at(-1),saved=latest?'Latest usable day: '+day(latest)+'.':'No usable days saved.';
    if(!status||status.schema_version!==1||!Number.isFinite(Date.parse(status.checked_utc)))
      return {heading:'Collection status unavailable',detail:saved+' Refresh to check the published archive.',checked:'Last source check could not be loaded.',stale:true};
    const checkedAt=Date.parse(status.checked_utc),stale=now-checkedAt>12*60*60*1000;
    const checked='Last source check: '+new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Colombo'}).format(new Date(checkedAt))+' · Sri Lanka time.'+(stale?' Check is over 12 hours old.':'');
    if(status.latest_date&&latest&&status.latest_date>latest)
      return {heading:'Newer saved data is available',detail:'Refresh saved data to load '+day(status.latest_date)+'.',checked,stale};
    const pending=(status.unavailable||[]).filter(x=>x.date==='*'||!latest||x.date>latest);
    const blank=pending.length&&pending.every(x=>['source_blank','source_empty'].includes(x.code));
    let heading='Automatic collection',detail=saved+' Collection is requested four times daily; source publication and GitHub delays can affect availability.';
    if(blank){
      const missing=[...new Set(pending.map(x=>x.date))].sort();
      heading='Waiting for source data';
      detail=(missing.length===1?day(missing[0]):day(missing[0])+' to '+day(missing.at(-1)))+': the PUCSL feed returned no usable readings. '+saved+' Missing readings are not treated as zero.';
    }else if(pending.length){
      heading='Newer data could not be collected';
      detail=saved+' The last check encountered unavailable or invalid source records. Collection will retry automatically.';
    }
    return {heading,detail,checked,stale};
  }
  const api={describe};if(typeof module==='object'&&module.exports)module.exports=api;else root.SLGIFreshness=api;
})(typeof globalThis!=='undefined'?globalThis:this);
