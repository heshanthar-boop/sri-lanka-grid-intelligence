const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const P=require('../plant-analysis.js'),A=require('../analytics.js');
function day(date,value=100){return {date,plants:{'Minihydro Telemetered [ID 53]':Array(96).fill(value),'Solar Ground Mounted [ID 50]':Array(96).fill(value/2)},plant_categories:{'Minihydro Telemetered [ID 53]':'Mini Hydro (Telemetered)','Solar Ground Mounted [ID 50]':'Solar'},groups:{Solar:Array(96).fill(value*2)}}}
test('sector history preserves calendar gaps and never substitutes rooftop or broad hydro',()=>{
  const anchor='2026-11-25',history={[anchor]:day(anchor),[A.shiftDate(anchor,-2)]:day(A.shiftDate(anchor,-2),80)};
  const r=P.sectorReport(anchor,history,'hydro',7);assert.equal(r.available,2);assert.equal(r.rows.at(-2).stats,null);assert.equal(r.delta,null);assert.equal(r.reference,null);
  delete history[anchor].plants['Minihydro Telemetered [ID 53]'];history[anchor].groups['Mini hydro']=Array(96).fill(1000);
  assert.equal(P.sectorReport(anchor,history,'hydro',7).stats,null);
  assert.equal(P.series(history[anchor],'solar').values[0],50);assert.equal(P.series(history[anchor],'allsolar').values[0],200);
});
test('reference distribution excludes selected and future days and needs four prior complete days',()=>{
  const anchor='2026-11-25',history={[anchor]:day(anchor,9000),[A.shiftDate(anchor,1)]:day(A.shiftDate(anchor,1),9999)};
  for(let i=1;i<=4;i++){const date=A.shiftDate(anchor,-i);history[date]=day(date,i*10)}
  const r=P.sectorReport(anchor,history,'hydro',7);assert.equal(r.reference.count,4);assert.equal(r.reference.median,25);assert.equal(r.reference.lower,13);assert.equal(r.reference.upper,37);assert.equal(r.delta,8990);
  delete history[A.shiftDate(anchor,-4)];assert.equal(P.sectorReport(anchor,history,'hydro',7).reference,null);
});
test('invalid values and changed source identities are excluded instead of averaged',()=>{
  const anchor='2026-11-25',previous=A.shiftDate(anchor,-1),old=day(previous),selected=day(anchor);
  const values=old.plants['Minihydro Telemetered [ID 53]'];delete old.plants['Minihydro Telemetered [ID 53]'];old.plants['Minihydro Telemetered [ID 999]']=values;
  assert.equal(P.sectorReport(anchor,{[anchor]:selected,[previous]:old},'hydro',7).delta,null);
  selected.plants['Minihydro Telemetered [ID 53]'][0]=null;assert.equal(P.sectorReport(anchor,{[anchor]:selected},'hydro',7).stats,null);
});
test('combined solar does not compare days with different reported constituents',()=>{
  const anchor='2026-11-25',previous=A.shiftDate(anchor,-1),old=day(previous),selected=day(anchor);
  old.plants['Solar - Rooftop [ID 68]']=Array(96).fill(10);old.plant_categories['Solar - Rooftop [ID 68]']='Rooftop Solar (Est.)';
  const report=P.sectorReport(anchor,{[anchor]:selected,[previous]:old},'allsolar',7);
  assert.equal(report.delta,null);assert.match(report.rows.at(-2).reason,/identity differs/);
  assert.equal(P.series({groups:{Solar:Array(96).fill(1)}},'allsolar').ok,false);
});
test('day and night have 48 labels each and zero is valid; ramps stay inside daytime labels',()=>{
  const values=Array.from({length:96},(_,i)=>(i+1)*15>360&&(i+1)*15<=1080?100:20);
  const stats=P.dayStats(values);assert.equal(stats.dayMean,100);assert.equal(stats.nightMean,20);assert.equal(stats.windowMean,100);assert.equal(stats.largestDrop,null);
  values[40]=0;const r=P.dayStats(values);assert.equal(r.largestDrop.mw,100);assert.equal(r.largestDrop.index,40);
  assert.equal(P.dayStats(Array(96).fill(0)).average,0);assert.equal(P.dayStats(values.slice(1)),null);
});
test('measured energy produces reproducible AC factor, full-load hours, solar yield and PR',()=>{
  const r=P.measuredKPIs({kind:'solar',days:30,energy:120000,capacityAC:1000,capacityDC:1200,irradiation:125,budget:125000});
  assert.ok(Math.abs(r.capacityFactor-16.6666666667)<1e-8);assert.equal(r.fullLoadHours,120);assert.equal(r.specificYield,100);assert.equal(r.performanceRatio,80);assert.equal(r.dailyKWh,4000);assert.equal(r.budgetVariance,-5000);assert.equal(r.budgetPercent,-4);
  assert.equal(P.measuredKPIs({kind:'solar',days:1,energy:0,capacityAC:1}).performanceRatio,null);
});
test('hydraulic conditions use SI units and assumptions and do not become curtailed energy',()=>{
  const r=P.measuredKPIs({kind:'hydro',days:1,energy:12000,capacityAC:1000,flow:2,head:100,efficiency:80});
  assert.ok(Math.abs(r.hydraulicPower-1569.064)<1e-8);assert.equal(r.capacityFactor,50);assert.equal(r.performanceRatio,null);assert.equal(r.warnings.length,1);assert.equal('curtailedEnergy' in r,false);
  assert.equal(P.measuredKPIs({kind:'hydro',days:1,energy:0,capacityAC:1,flow:0,head:20,efficiency:80}).hydraulicPower,0);
});
test('invalid measurement inputs are rejected and inconsistent results are visibly flagged',()=>{
  const valid={kind:'hydro',days:1,energy:0,capacityAC:1000};
  for(const change of [{days:0},{days:1.5},{days:367},{capacityAC:0},{energy:null},{energy:NaN},{flow:-1},{head:0},{efficiency:101}])assert.throws(()=>P.measuredKPIs({...valid,...change}));
  assert.equal(P.measuredKPIs({...valid,energy:48000}).warnings.length,1);
  assert.equal(P.measuredKPIs({kind:'solar',days:1,energy:1200,capacityAC:1000,capacityDC:100,irradiation:10}).warnings.length,1);
});
test('real archive supports reproducible ground-solar and telemetered-hydro context',()=>{
  const folder=path.join(__dirname,'../data/days'),history={};
  for(let d=1;d<=25;d++){const date='2026-11-'+String(d).padStart(2,'0');history[date]=JSON.parse(fs.readFileSync(path.join(folder,date+'.json')))}
  for(const kind of ['hydro','solar']){const r=P.sectorReport('2026-11-25',history,kind,28);assert.equal(r.available,25);assert.equal(r.reference.count,24);assert.equal(r.reference.dates.includes('2026-11-25'),false);assert.equal(r.stats.peak,Math.max(...P.series(history['2026-11-25'],kind).values))}
});
