const dates = ['2026-11-25','2026-11-26','2026-11-29','2026-10-06'];
const root = 'https://gendata.pucsl.gov.lk';
async function run() {
  const offset = 5.5 * 3600000;
  for (const date of dates) {
    const start = Date.parse(date+'T00:00:00Z')-offset;
    for (const [kind,first,last] of [['daily-generation-statistics',start,start+86400000-1],['actual-system-dispatch',start+900000,start+86400000]]) {
      const query = new URLSearchParams({dateAggregation:kind[0]==='d'?'day':'15min',from:new Date(first).toISOString(),to:new Date(last).toISOString()});
      const res = await fetch(root+'/api/'+kind+'?'+query,{signal:AbortSignal.timeout(18000)});
      if(!res.ok){console.log('RESPONSE',date,kind,res.status,(await res.text()).slice(0,200));continue;}
      const data=(await res.json()).data;
      const fields=new Set(data.flatMap(row=>Object.keys(row)));
      const valueField=[...fields].find(x=>/dispatchvalue|generation.*mwh/i.test(x));
      const valid=data.filter(r=>typeof r[valueField]==='number');
      console.log('RESPONSE',date,kind,res.status,'row count',data.length,'numeric',valid.length,'first records',JSON.stringify(data.slice(0,4)));
    }
  }
}
run().catch(e=>{console.error(e);process.exitCode=1;});