const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const G=require('../grid-planning.js');
const close=(a,b,tolerance=1e-7)=>assert.ok(Math.abs(a-b)<=tolerance,`${a} ≠ ${b}`);
function fixture(){
  const solar=Array.from({length:96},(_,i)=>{const hour=(i+1)/4;return hour>6&&hour<18?Math.sin(Math.PI*(hour-6)/12)*1200:0});
  const wind=Array(96).fill(100),gross=Array.from({length:96},(_,i)=>{const h=(i+1)/4;return h>18&&h<=23?2500:1500});
  return {date:'2026-11-25',total:gross,groups:{Solar:solar,Wind:wind,'Storage (net)':Array(96).fill(0)},
    plants:{'Solar Ground Mounted [ID 50]':solar.map(v=>v*.1),'Solar - Rooftop [ID 68]':solar.map(v=>v*.9)},
    source_url:'https://example.test/source',sha256:'test-hash'};
}
const base={years:0,annualDemandGrowth:0,additionalRooftopMW:0,additionalGroundMW:0,solarCoincidence:1,
  floorMW:600,ceilingMW:3000,peakTargetMW:1800,bessMW:200,bessMWh:800,flexibleMW:0};
function verifyBalance(r){
  const a=r.arrays,o=r.options;let last=r.metrics.initialStoredMWh;
  for(let i=0;i<96;i++){
    close(a.firm[i]+a.ceilingGap[i]+a.solar[i]+a.addedSolar[i]+a.wind[i]-a.spill[i]+a.discharge[i]-a.charge[i],a.gross[i]);
    close(a.residualBefore[i]+a.charge[i]-a.discharge[i],a.residualAfter[i]);
    close(a.requiredFirm[i],a.residualAfter[i]+a.spill[i]);
    assert.ok(a.charge[i]<=o.bessMW+1e-8&&a.discharge[i]<=o.bessMW+1e-8);
    assert.ok(!(a.charge[i]>1e-8&&a.discharge[i]>1e-8));
    const stored=o.bessMWh*a.socPercent[i]/100;
    if(o.bessMWh){assert.ok(a.socPercent[i]>=o.minSOC*100-1e-8&&a.socPercent[i]<=o.maxSOC*100+1e-8)}
    close(stored,last+a.charge[i]*.25*Math.sqrt(o.rte)-a.discharge[i]*.25/Math.sqrt(o.rte));last=stored;
  }
  close(r.metrics.energyBalanceErrorMWh,0);
  close(r.metrics.chargedMWh-r.metrics.dischargedMWh-(r.metrics.finalStoredMWh-r.metrics.initialStoredMWh),r.metrics.storageLossMWh);
}
test('baseline holds the reported total unchanged for historic battery discharge and charging',()=>{
  const d=fixture();d.total[0]=1000;d.total[1]=1000;d.groups['Storage (net)'][0]=100;d.groups['Storage (net)'][1]=-100;
  // Other generation can be 900 with 100 discharging or 1100 with 100 charging;
  // represented non-storage load remains 1000 in both cases.
  d.groups['Major hydro']=Array(96).fill(0);d.groups['Major hydro'][0]=800;d.groups['Major hydro'][1]=1000;
  const b=G.prepareBaseline(d);close(b.gross[0],1000);close(b.gross[1],1000);assert.equal(b.solar[0],0);assert.equal(b.groundShape[0],0);assert.equal(b.reportedStorageAvailable,true);assert.equal(b.reportedStorage[0],100);assert.equal(b.reportedStorage[1],-100);
  assert.equal(b.shapeSources.ground,'Solar Ground Mounted [ID 50]');assert.match(b.warnings.join(' '),/not independently measured system demand/);
});
test('baseline rejects nulls, duplicates of planning identities, imports and incompatible source coverage',()=>{
  for(const mutate of [d=>{d.total[0]=null},d=>{d.groups.Solar[1]=NaN},d=>{d.groups.Wind.pop()},d=>{d.groups['Storage (net)'][0]=false},d=>{d.imported=true},d=>{d.date='2026-02-30'},d=>{d.groups.Wind[0]=-1}]){
    const d=fixture();mutate(d);assert.throws(()=>G.prepareBaseline(d));
  }
  const d=fixture();d.plants['Solar Ground Mounted [ID 999]']=d.plants['Solar Ground Mounted [ID 50]'];
  const b=G.prepareBaseline(d);assert.equal(b.shapeFallbacks.ground,true);assert.match(b.warnings.join(' '),/ambiguous target identities/);
});
test('solar shape fallback is explicit and all-zero solar cannot silently become a future resource',()=>{
  const d=fixture();delete d.plants;delete d.groups['Storage (net)'];const b=G.prepareBaseline(d);
  assert.equal(b.shapeFallbacks.roof,true);assert.equal(b.reportedStorageAvailable,false);assert.equal(b.reportedStorage,null);assert.match(b.warnings.join(' '),/combined Solar profile/);
  d.groups.Solar=Array(96).fill(0);assert.throws(()=>G.simulate(d,{...base,additionalGroundMW:100}),/No positive reference/);
  const noPV=G.simulate(d,{...base,bessMW:0,bessMWh:0});assert.equal(noPV.metrics.renewableSpillMWh,0);
  d.total=Array(96).fill(0);d.groups.Wind=Array(96).fill(0);assert.throws(()=>G.prepareBaseline(d),/entirely zero/);
});
test('reported renewables can exceed net supply during historic charging without being replayed twice',()=>{
  const d=fixture();d.total=Array(96).fill(1000);d.groups.Solar=Array(96).fill(1000);d.groups.Wind=Array(96).fill(100);d.groups['Storage (net)']=Array(96).fill(-100);
  const r=G.simulate(d,{...base,floorMW:0,ceilingMW:3000,peakTargetMW:2200,bessMW:0,bessMWh:0});
  assert.equal(r.baseline.gross[0],1000);assert.equal(r.arrays.residualBefore[0],-100);assert.equal(r.arrays.spill[0],100);verifyBalance(r);
  assert.match(r.warnings.join(' '),/solar and wind exceed/);assert.match(r.warnings.join(' '),/complete hypothetical controllable fleet/);
});
test('storage obeys SOC, power and efficiency constraints and balances every synthetic interval',()=>{
  const r=G.simulate(fixture(),base);verifyBalance(r);
  assert.ok(r.metrics.chargedMWh>0);assert.ok(r.metrics.dischargedMWh>0);assert.ok(r.metrics.storageLossMWh>0);
  assert.equal(r.arrays.charge[0],0);assert.equal(r.arrays.discharge[0],0);
  close(r.metrics.initialStoredMWh,80);assert.ok(r.metrics.finalStoredMWh>=80-1e-8);
  assert.ok(r.arrays.residualAfter.some(v=>v<base.floorMW),'Residual plot must remain below the floor before spill.');
});
test('deterministic varied scenarios retain interval conservation, SOC and power limits',()=>{
  let state=246813579;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
  for(let n=0;n<80;n++){
    const ceiling=1200+random()*5000;
    const options={...base,years:Math.floor(random()*11),annualDemandGrowth:random()*.08,demandScale:.7+random()*.6,
      additionalRooftopMW:random()*4000,additionalGroundMW:random()*4000,solarCoincidence:random(),solarWeather:random()*1.5,
      floorMW:200,ceilingMW:ceiling,peakTargetMW:200+random()*(ceiling-200),bessMW:random()*1500,bessMWh:random()*5000,
      minSOC:random()*.2,maxSOC:.6+random()*.4,rte:.5+random()*.5,flexibleMW:random()*500};
    verifyBalance(G.simulate(fixture(),options));
  }
});
test('reserve energy is never a free source and no storage dispatch occurs without prior surplus charging',()=>{
  const d=fixture();d.groups.Solar=d.groups.Solar.map(v=>v*.1);
  const r=G.simulate(d,base);close(r.metrics.chargedMWh,0);close(r.metrics.dischargedMWh,0);close(r.metrics.finalStoredMWh,r.metrics.initialStoredMWh);
  for(let i=0;i<96;i++)close(r.arrays.socPercent[i],10);
});
test('zero battery power or energy disables dispatch without inventing battery capacity',()=>{
  for(const values of [{bessMW:0,bessMWh:0},{bessMW:0,bessMWh:800},{bessMW:200,bessMWh:0}]){
    const r=G.simulate(fixture(),{...base,...values});verifyBalance(r);assert.equal(r.metrics.chargedMWh,0);assert.equal(r.metrics.dischargedMWh,0);
  }
});
test('flexible load is energy neutral, uses matching 5-hour windows and reports constrained requests',()=>{
  const d=fixture(),none=G.simulate(d,{...base,bessMW:0,bessMWh:0}),shift=G.simulate(d,{...base,bessMW:0,bessMWh:0,flexibleMW:200});
  close(none.metrics.grossMWh,shift.metrics.grossMWh);close(shift.metrics.shiftedMWh,1000);assert.equal(shift.metrics.actualFlexibleMW,200);
  close(shift.arrays.gross[40]-none.arrays.gross[40],200);close(shift.arrays.gross[72]-none.arrays.gross[72],-200);
  const small=fixture();small.total=Array(96).fill(500);small.groups.Solar=Array(96).fill(0);small.groups.Wind=Array(96).fill(0);
  const capped=G.simulate(small,{...base,floorMW:0,ceilingMW:1000,peakTargetMW:900,bessMW:0,bessMWh:0,flexibleMW:700});
  assert.equal(capped.metrics.actualFlexibleMW,500);close(capped.metrics.grossMWh,12000);assert.match(capped.warnings.join(' '),/limited to 500 MW/);verifyBalance(capped);
});
test('floor, supply ceiling and storage leave an explicit balance gap without claiming outage prediction',()=>{
  const r=G.simulate(fixture(),{...base,bessMW:0,bessMWh:0,ceilingMW:2200,peakTargetMW:2000});verifyBalance(r);
  assert.ok(r.metrics.ceilingGapMWh>0);assert.ok(r.metrics.renewableSpillMWh>0);assert.ok(r.arrays.firm.every(v=>v<=2200&&v>=600));
  assert.throws(()=>G.simulate(fixture(),{...base,floorMW:1600}),/floor exceeds synthetic demand/);
});
test('options are finite, bounded and never silently corrected',()=>{
  for(const invalid of [{years:1.1},{years:16},{annualDemandGrowth:-1},{solarCoincidence:2},{solarWeather:1.6},{demandScale:.4},{rte:.4},{minSOC:.9,maxSOC:.1},{floorMW:2000,ceilingMW:1000},{peakTargetMW:5000},{bessMW:-1},{bessMWh:null},{firmCostLKRkWh:Infinity},{additionalGroundMW:10001},{typo:1},{toString:1}])
    assert.throws(()=>G.simulate(fixture(),{...base,...invalid}));
});
test('sparse public arrays are rejected rather than skipping missing interval labels',()=>{
  for(const name of ['total','Solar','Wind','Storage (net)']){
    const d=fixture(),values=name==='total'?d.total:d.groups[name];delete values[20];assert.throws(()=>G.prepareBaseline(d),/96 finite/);
  }
});
test('extreme finite source or connection inputs cannot return infinite or NaN results',()=>{
  const d=fixture();d.total=Array(96).fill(1e308);d.groups.Solar=Array(96).fill(0);d.groups.Wind=Array(96).fill(0);
  assert.throws(()=>G.simulate(d,{...base,years:15,annualDemandGrowth:.15}),/numerical range/);
  d.groups['Storage (net)']=Array(96).fill(-1e308);assert.equal(G.prepareBaseline(d).gross[0],1e308);
  assert.throws(()=>G.connectionEnvelope({proposedPVKW:1e308,bessDischargeKW:1e308}),/numerical range/);
});
test('comparison reports same future assumptions and storage is not an optimized savings claim',()=>{
  const r=G.compare(fixture(),{...base,flexibleMW:100});verifyBalance(r.without);verifyBalance(r.with);
  assert.equal(r.without.options.flexibleMW,0);assert.equal(r.with.options.flexibleMW,100);
  close(r.benefits.spillReductionMWh,r.without.metrics.renewableSpillMWh-r.with.metrics.renewableSpillMWh);
  close(r.benefits.firmCostReductionLKR,r.without.metrics.firmCostLKR-r.with.metrics.firmCostLKR);
  close(r.with.metrics.firmCostLKR,r.with.metrics.firmMWh*40000);
});
test('projection horizons expose capacity build assumptions and preserve infeasible rows',()=>{
  const rows=G.horizons(fixture(),{...base,years:4,additionalGroundMW:100});assert.deepEqual(rows.map(r=>r.year),[2026,2028,2031,2036]);
  close(rows[1].options.additionalGroundMW,50);close(rows[2].options.additionalGroundMW,125);assert.equal(rows[0].with.options.bessMW,0);assert.equal(rows[1].with.options.bessMW,200);
  for(const row of rows)if(row.with)verifyBalance(row.with);
  const extreme=G.horizons(fixture(),{...base,years:1,additionalGroundMW:10000});assert.ok(extreme.at(-1).error);assert.equal(extreme.at(-1).with,null);
});
test('zero-year horizon holds immediate assets constant instead of inventing an annual build rate',()=>{
  const options={...base,years:0,additionalGroundMW:100,additionalRooftopMW:50,flexibleMW:10},rows=G.horizons(fixture(),options),direct=G.compare(fixture(),options);
  for(const row of rows){assert.equal(row.options.additionalGroundMW,100);assert.equal(row.options.additionalRooftopMW,50);assert.equal(row.options.bessMW,200);assert.equal(row.options.flexibleMW,10);assert.match(row.assumption,/No annual build rate/)}
  close(rows[0].with.metrics.renewableSpillMWh,direct.with.metrics.renewableSpillMWh);
});
test('new solar output respects entered AC nameplate under high weather sensitivity',()=>{
  const r=G.simulate(fixture(),{...base,additionalGroundMW:100,additionalRooftopMW:50,solarCoincidence:1,solarWeather:1.5});
  assert.equal(Math.max(...r.arrays.addedSolar),150);assert.ok(r.metrics.addedSolarClippingMWh>0);verifyBalance(r);
});
test('known zero solar output needs no invented positive reference profile',()=>{
  const d=fixture();d.groups.Solar=Array(96).fill(0);
  for(const modifier of [{solarCoincidence:0},{solarWeather:0}]){const r=G.simulate(d,{...base,additionalGroundMW:100,...modifier});assert.equal(Math.max(...r.arrays.addedSolar),0);verifyBalance(r)}
});
test('known signed-storage partition must be internally consistent without changing the load proxy',()=>{
  const d=fixture();d.total[0]=10;d.groups['Storage (net)'][0]=11;assert.throws(()=>G.prepareBaseline(d),/source partition/);
  const e=fixture();e.groups.Solar[48]=2000;assert.throws(()=>G.prepareBaseline(e),/source partition/);
});
test('stress scenarios are named transformations and retain errors instead of hiding boundary failures',()=>{
  const rows=G.stress(fixture(),base);assert.equal(rows.length,5);assert.equal(rows[3].report.options.bessMW,0);close(rows[4].report.options.ceilingMW,2400);
  for(const row of rows)if(row.report)verifyBalance(row.report);
  const extremes=G.stress(fixture(),{...base,demandScale:1.5});assert.match(extremes[2].error,/demandScale/);assert.equal(extremes[2].report,null);
  const solar=G.stress(fixture(),{...base,solarWeather:1.5});assert.equal(solar[1].options.solarWeather,1.5);assert.match(solar[1].note,/documented 1.5/);
});
test('written connection envelopes keep unknown and zero approved export distinct',()=>{
  const unknown=G.connectionEnvelope({proposedPVKW:500,bessDischargeKW:100,minSiteLoadKW:50});
  assert.equal(unknown.status,'unknown');assert.equal(unknown.approvedHeadroomKW,null);assert.equal(unknown.exportReductionRequiredKW,null);assert.equal(unknown.proposalExportKW,550);assert.equal(unknown.withinEnteredExportLimit,null);
  const zero=G.connectionEnvelope({approvedExportKW:0,proposedPVKW:500,minSiteLoadKW:50});assert.equal(zero.approvedHeadroomKW,0);assert.equal(zero.exportReductionRequiredKW,450);assert.equal(zero.status,'exceeds_entered_export_limit');
  const known=G.connectionEnvelope({approvedExportKW:1000,existingExportKW:400,proposedPVKW:500,bessDischargeKW:200,minSiteLoadKW:100,approvedImportKW:300,existingImportKW:100,bessChargeKW:250});
  assert.equal(known.approvedHeadroomKW,600);assert.equal(known.exportReductionRequiredKW,0);assert.equal(known.withinEnteredExportLimit,true);assert.equal(known.importReductionRequiredKW,50);assert.equal(known.importStatus,'exceeds_entered_import_limit');
  assert.match(known.assessment,/not assessed/);assert.throws(()=>G.connectionEnvelope({approvedExportKW:''}));assert.throws(()=>G.connectionEnvelope({bessChargeKW:-1}));
});
test('real November archive replays reproducibly while retaining source traceability and declared limitations',()=>{
  const day=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/days/2026-11-25.json')));
  const r=G.simulate(day);verifyBalance(r);assert.equal(r.baseline.date,'2026-11-25');assert.equal(r.baseline.sha256,day.sha256);
  assert.equal(r.baseline.shapeFallbacks.roof,false);assert.ok(r.metrics.firmMWh>0);assert.equal(r.arrays.socPercent.length,96);
  assert.match(r.warnings.join(' '),/not verified operating constraints/);assert.match(r.warnings.join(' '),/No market arbitrage/);
  assert.deepEqual(r,G.simulate(day));
});
