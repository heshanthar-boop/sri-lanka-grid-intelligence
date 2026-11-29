// Conditional, single-day energy-balance replay. Not a network/security/adequacy study.
// Quarter-hour observations are used as synthetic interval means; all integrated
// outputs are MWh-equivalent, not independently verified observed energy.
(function(root){
  'use strict';
  const POINTS=96,DT=.25,EPS=1e-8;
  const DEFAULTS=Object.freeze({years:4,annualDemandGrowth:.04,additionalRooftopMW:500,additionalGroundMW:500,
    solarCoincidence:.7,solarWeather:1,demandScale:1,floorMW:600,ceilingMW:3000,peakTargetMW:2200,
    bessMW:200,bessMWh:800,rte:.9,minSOC:.1,maxSOC:.9,flexibleMW:0,firmCostLKRkWh:40});
  const sum=values=>values.reduce((total,value)=>total+value,0);
  const integrated=values=>sum(values)*DT;
  function valid(values,signed=false){
    if(!Array.isArray(values)||values.length!==POINTS)return false;
    for(let i=0;i<POINTS;i++)if(!Object.prototype.hasOwnProperty.call(values,i)||typeof values[i]!=='number'||!Number.isFinite(values[i])||(!signed&&values[i]<0))return false;
    return true;
  }
  function dateIsValid(value){
    if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
    const parsed=new Date(value+'T00:00:00Z');
    return Number.isFinite(parsed.valueOf())&&parsed.toISOString().slice(0,10)===value;
  }
  const normalizedName=value=>String(value).toLowerCase().replace(/\[id\s+\d+\]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  function prepareBaseline(day){
    if(!day||day.imported)throw Error('Use an archived publisher day; user-imported CSV is not a validated planning baseline.');
    if(!dateIsValid(day.date))throw Error('Planning baseline requires a valid ISO archive date.');
    for(const [name,values] of [['total',day.total],['Solar',day.groups?.Solar],['Wind',day.groups?.Wind]])
      if(!valid(values))throw Error('Planning baseline needs 96 finite nonnegative '+name+' readings; missing readings are not zero.');
    const warnings=[
      'The baseline is the reported net-supply/load-shaped proxy, not independently measured system demand. Estimated rooftop generation may be included.',
      'Source interval-average semantics are unverified. Quarter-hour observations are treated as synthetic means; integrated results are MWh-equivalent.',
      'Single-day replay holds the reference-day time shape and existing wind profile fixed; it does not predict weather, outages, hydro availability or future dispatch.',
      'No voltage, thermal, fault-level, protection, inertia, frequency-stability, N-1 or probabilistic-adequacy constraints are solved. Results are not safe hosting capacity or an operational approval.',
      'Solar profiles normalize reported output, which may already contain operational restrictions. They are illustrative coincidence shapes, not independently verified available-power profiles.'
    ];
    const storage=day.groups?.['Storage (net)'];
    if(storage!==undefined&&!valid(storage,true))throw Error('Reported Storage (net) must contain 96 finite signed readings.');
    if(storage===undefined)warnings.push('Storage (net) is not reported for this day. The total remains the reported net-supply proxy; historic storage activity cannot be identified.');
    const solar=day.groups.Solar.slice(),wind=day.groups.Wind.slice();
    // Reported total already includes signed historic storage supplying/absorbing
    // the represented load. Removing it would distort the load-shaped baseline.
    // Historic storage is disclosed, not dispatched again in the counterfactual.
    const gross=day.total.slice();
    if(storage)for(let i=0;i<POINTS;i++){
      const nonStorage=gross[i]-storage[i],tolerance=Math.max(1,Math.abs(nonStorage))*1e-8;
      if(nonStorage<0||solar[i]+wind[i]>nonStorage+tolerance)throw Error('Reported source partition is inconsistent at label '+(i+1)+': check total, signed storage and renewable coverage.');
    }
    const exceedances=gross.filter((value,i)=>solar[i]+wind[i]>value+Math.max(1,Math.abs(value))*1e-8).length;
    if(exceedances)warnings.push('Reported solar and wind exceed the net-supply proxy at '+exceedances+' labels. This can reflect storage charging or estimates; the load boundary is not independently verified.');
    if(!gross.some(value=>value>0))throw Error('An entirely zero net-supply proxy is unsuitable for demand-shaped planning replay.');
    warnings.push('Historical signed storage dispatch is not replayed. Entered BESS represents the complete hypothetical controllable fleet, not a verified addition to an existing fleet.');
    const combinedPeak=Math.max(...solar),combinedShape=combinedPeak>0?solar.map(value=>value/combinedPeak):null;
    function shape(kind){
      if(!combinedShape){
        warnings.push((kind==='ground'?'Ground-mounted':'Rooftop')+' solar has no positive combined-Solar reference profile. New capacity for this source cannot be replayed.');
        return {values:null,source:null,fallback:true};
      }
      const expected=kind==='ground'?'solar ground mounted':'solar rooftop';
      const candidates=Object.entries(day.plants||{}).filter(([label])=>normalizedName(label)===expected);
      if(candidates.length===1&&valid(candidates[0][1])&&Math.max(...candidates[0][1])>0){
        const [label,values]=candidates[0],peak=Math.max(...values);
        return {values:values.map(value=>value/peak),source:label,fallback:false};
      }
      const reason=candidates.length>1?'ambiguous target identities':candidates.length===0?'target not reported':!valid(candidates[0][1])?'incomplete target readings':'all-zero target readings';
      if(combinedShape){
        warnings.push((kind==='ground'?'Ground-mounted':'Rooftop')+' solar shape uses the combined Solar profile because of '+reason+'. This is an illustrative shape substitution, not a plant-availability estimate.');
        return {values:combinedShape.slice(),source:'Combined reported Solar (fallback)',fallback:true};
      }
      warnings.push((kind==='ground'?'Ground-mounted':'Rooftop')+' solar has no usable positive reference profile. New capacity for this source cannot be replayed.');
      return {values:null,source:null,fallback:true};
    }
    const ground=shape('ground'),roof=shape('roof');
    return {date:day.date,gross,solar,wind,groundShape:ground.values,roofShape:roof.values,
      shapeSources:{ground:ground.source,roof:roof.source},shapeFallbacks:{ground:ground.fallback,roof:roof.fallback},
      sourceUrl:day.source_url||'',sha256:day.sha256||'',reportedStorageAvailable:storage!==undefined,reportedStorage:storage?storage.slice():null,warnings};
  }
  function optionsFor(input={}){
    if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Planning options must be an object.');
    for(const key of Object.keys(input))if(!Object.prototype.hasOwnProperty.call(DEFAULTS,key))throw Error('Unknown planning option: '+key+'.');
    const options={...DEFAULTS,...input};
    function range(name,low,high,integer=false){
      const value=options[name];
      if(typeof value!=='number'||!Number.isFinite(value)||value<low||value>high||(integer&&!Number.isInteger(value)))
        throw Error(name+' must be '+(integer?'an integer ':'a finite number ')+'between '+low+' and '+high+'.');
    }
    range('years',0,15,true);range('annualDemandGrowth',0,.15);range('additionalRooftopMW',0,10000);range('additionalGroundMW',0,10000);
    range('solarCoincidence',0,1);range('solarWeather',0,1.5);range('demandScale',.5,1.5);
    range('floorMW',0,100000);range('ceilingMW',0,100000);range('peakTargetMW',0,100000);
    range('bessMW',0,10000);range('bessMWh',0,100000);range('rte',.5,1);
    range('minSOC',0,1);range('maxSOC',0,1);range('flexibleMW',0,1000);range('firmCostLKRkWh',0,1000);
    if(options.ceilingMW<options.floorMW)throw Error('The assumed firm ceiling must be at least the assumed minimum floor.');
    if(options.peakTargetMW<options.floorMW||options.peakTargetMW>options.ceilingMW)throw Error('Peak target must be between the assumed floor and ceiling.');
    if(options.minSOC>=options.maxSOC)throw Error('Minimum SOC must be less than maximum SOC.');
    return options;
  }
  function replay(baseline,options){
    const warnings=baseline.warnings.slice(),o=options;
    if(o.additionalGroundMW*o.solarCoincidence*o.solarWeather>0&&!baseline.groundShape)throw Error('No positive reference solar shape is available for additional ground-mounted PV. Select another day or set its added output to zero.');
    if(o.additionalRooftopMW*o.solarCoincidence*o.solarWeather>0&&!baseline.roofShape)throw Error('No positive reference solar shape is available for additional rooftop PV. Select another day or set its added output to zero.');
    const growth=(1+o.annualDemandGrowth)**o.years*o.demandScale;
    const gross=baseline.gross.map(value=>value*growth),midday=[],evening=[];
    if(!gross.every(Number.isFinite))throw Error('Synthetic net-supply proxy exceeds the numerical range. Check baseline units and growth assumptions.');
    for(let i=0;i<POINTS;i++){
      const ending=(i+1)*15;
      if(ending>600&&ending<=900)midday.push(i);
      if(ending>1080&&ending<=1380)evening.push(i);
    }
    const actualFlexibleMW=Math.min(o.flexibleMW,...evening.map(index=>gross[index]));
    if(actualFlexibleMW<o.flexibleMW-EPS)warnings.push('Requested flexible load shift was limited to '+actualFlexibleMW+' MW to prevent negative synthetic evening demand.');
    midday.forEach(index=>{gross[index]+=actualFlexibleMW});evening.forEach(index=>{gross[index]-=actualFlexibleMW});
    if(o.floorMW>Math.min(...gross)+EPS)throw Error('Assumed minimum firm floor exceeds synthetic demand at one or more labels. Lower the floor or revise demand/flexible-load assumptions.');
    const solar=baseline.solar.map(value=>value*o.solarWeather),wind=baseline.wind.slice();
    const addedSolarClipping=[],addedSolar=Array.from({length:POINTS},(_,i)=>{
      const roof=(baseline.roofShape?.[i]||0)*o.additionalRooftopMW*o.solarCoincidence*o.solarWeather,ground=(baseline.groundShape?.[i]||0)*o.additionalGroundMW*o.solarCoincidence*o.solarWeather;
      const deliveredRoof=Math.min(o.additionalRooftopMW,roof),deliveredGround=Math.min(o.additionalGroundMW,ground);
      addedSolarClipping.push(roof+ground-deliveredRoof-deliveredGround);return deliveredRoof+deliveredGround;
    });
    warnings.push('Each new PV component is clipped to its entered AC nameplate. Existing solar is weather-scaled arithmetically because its independently verified AC capacity is unavailable; that sensitivity is not a capacity-verified forecast.');
    if(!solar.every(Number.isFinite)||solar.some((value,i)=>!Number.isFinite(value+addedSolar[i]+wind[i])))throw Error('Synthetic renewable output exceeds the numerical range. Check source units.');
    // residualAfter is after BESS but BEFORE renewable spill or the assumed
    // floor/ceiling. requiredFirm is after spill and before the supply ceiling.
    const arrays={gross,solar,wind,addedSolar,addedSolarClipping,residualBefore:[],residualAfterBattery:[],residualAfter:[],requiredFirm:[],firm:[],spill:[],ceilingGap:[],charge:[],discharge:[],socPercent:[]};
    const eta=Math.sqrt(o.rte),minStored=o.minSOC*o.bessMWh,maxStored=o.maxSOC*o.bessMWh;
    const power=o.bessMWh>0?o.bessMW:0;
    if((o.bessMW===0)!==(o.bessMWh===0))warnings.push('Zero battery power or energy disables battery dispatch; the other nameplate value is not treated as usable capability.');
    let stored=minStored,balanceError=0;
    for(let i=0;i<POINTS;i++){
      const renewable=solar[i]+addedSolar[i]+wind[i],residual=gross[i]-renewable;
      let charge=0,discharge=0;
      if(residual<o.floorMW){
        charge=Math.min(o.floorMW-residual,power,Math.max(0,maxStored-stored)/(eta*DT));
        stored+=charge*DT*eta;
      }else if(residual>o.peakTargetMW){
        discharge=Math.min(residual-o.peakTargetMW,power,Math.max(0,stored-minStored)*eta/DT);
        stored-=discharge*DT/eta;
      }
      // Only round-off is normalized; user assumptions are never silently clamped.
      if(Math.abs(stored-minStored)<EPS)stored=minStored;
      if(Math.abs(stored-maxStored)<EPS)stored=maxStored;
      const afterBattery=residual+charge-discharge,spill=Math.max(0,o.floorMW-afterBattery);
      const requiredFirm=afterBattery+spill,firm=Math.min(o.ceilingMW,Math.max(o.floorMW,requiredFirm)),gap=Math.max(0,requiredFirm-o.ceilingMW);
      const error=firm+gap+renewable-spill+discharge-charge-gross[i];balanceError+=Math.abs(error)*DT;
      arrays.residualBefore.push(residual);arrays.residualAfterBattery.push(afterBattery);arrays.residualAfter.push(afterBattery);arrays.requiredFirm.push(requiredFirm);
      arrays.firm.push(firm);arrays.spill.push(spill);arrays.ceilingGap.push(gap);arrays.charge.push(charge);arrays.discharge.push(discharge);
      arrays.socPercent.push(o.bessMWh>0?stored/o.bessMWh*100:0);
    }
    const charged=integrated(arrays.charge),discharged=integrated(arrays.discharge),firmMWh=integrated(arrays.firm);
    const loss=charged-discharged-(stored-minStored);
    const maxUpRampMW=arrays.residualAfter.reduce((best,value,i)=>i?Math.max(best,value-arrays.residualAfter[i-1]):best,0);
    if(![integrated(gross),integrated(arrays.spill),integrated(arrays.ceilingGap),firmMWh,firmMWh*1000*o.firmCostLKRkWh,charged,discharged,loss,balanceError,maxUpRampMW].every(Number.isFinite))
      throw Error('Synthetic replay totals exceed the numerical range. Check source units and assumptions.');
    warnings.push('Minimum floor, firm ceiling and peak target are user assumptions, not verified operating constraints or approved connection limits.');
    warnings.push('Battery charge is limited to modelled renewable surplus below the assumed floor. No market arbitrage, reserve service, network constraint or optimal dispatch is represented.');
    warnings.push('Each replay starts at reserve SOC. Unused final stored energy is reported and receives no monetary credit. Flat firm-energy cost excludes CAPEX, fixed/O&M costs, degradation, start-up, reserves and network costs.');
    return {options:{...o},baseline,units:{power:'MW',energy:'MWh-equivalent',cost:'LKR per synthetic replay day'},arrays,metrics:{grossMWh:integrated(gross),renewableSpillMWh:integrated(arrays.spill),
      ceilingGapMWh:integrated(arrays.ceilingGap),firmMWh,firmCostLKR:firmMWh*1000*o.firmCostLKRkWh,
      peakResidualMW:Math.max(...arrays.residualAfter),maxUpRampMW,chargedMWh:charged,dischargedMWh:discharged,
      storageLossMWh:Math.abs(loss)<EPS?0:loss,initialStoredMWh:minStored,finalStoredMWh:stored,
      shiftedMWh:actualFlexibleMW*midday.length*DT,actualFlexibleMW,addedSolarClippingMWh:integrated(addedSolarClipping),energyBalanceErrorMWh:balanceError},warnings};
  }
  function simulate(day,input={}){return replay(prepareBaseline(day),optionsFor(input))}
  function compare(day,input={}){
    const baseline=prepareBaseline(day),options=optionsFor(input);
    const without=replay(baseline,{...options,bessMW:0,bessMWh:0,flexibleMW:0}),withFlex=replay(baseline,options);
    return {without,with:withFlex,benefits:{spillReductionMWh:without.metrics.renewableSpillMWh-withFlex.metrics.renewableSpillMWh,
      peakReductionMW:without.metrics.peakResidualMW-withFlex.metrics.peakResidualMW,
      gapReductionMWh:without.metrics.ceilingGapMWh-withFlex.metrics.ceilingGapMWh,
      firmCostReductionLKR:without.metrics.firmCostLKR-withFlex.metrics.firmCostLKR}};
  }
  function horizons(day,input={}){
    const options=optionsFor(input),baseline=prepareBaseline(day),baseYear=Number(baseline.date.slice(0,4));
    return [0,2,5,10].map(offsetYears=>{
      const immediate=options.years===0,factor=immediate?1:offsetYears/options.years,scenario={...options,years:offsetYears,
        additionalRooftopMW:options.additionalRooftopMW*factor,additionalGroundMW:options.additionalGroundMW*factor,
        bessMW:offsetYears||immediate?options.bessMW:0,bessMWh:offsetYears||immediate?options.bessMWh:0,flexibleMW:offsetYears||immediate?options.flexibleMW:0};
      const row={year:baseYear+offsetYears,offsetYears,options:scenario,
        assumption:immediate?'Immediate-installation what-if: entered PV, represented BESS and flexible load are held constant from the base year onward; only demand growth compounds. No annual build rate is inferred. Each day restarts at reserve SOC.':'Added PV scales linearly from zero to the entered capacity at the selected horizon and continues at that rate. Existing renewable shapes remain fixed. Represented BESS/flex is available from the first future horizon, not gradually built. Each day restarts at reserve SOC.'};
      try{const validated=optionsFor(scenario);const without=replay(baseline,{...validated,bessMW:0,bessMWh:0,flexibleMW:0});const withFlex=replay(baseline,validated);return {...row,without,with:withFlex}}
      catch(error){return {...row,error:error.message,without:null,with:null}}
    });
  }
  function stress(day,input={}){
    const options=optionsFor(input),baseline=prepareBaseline(day),reducedCeiling=Math.max(options.floorMW,options.ceilingMW*.8);
    const cases=[
      {name:'Reference assumptions',changes:{},note:'Selected assumptions on the same reference-day shape.'},
      {name:'Low demand / strong solar',changes:{demandScale:options.demandScale*.9,solarWeather:Math.min(1.5,options.solarWeather*1.2)},note:'Demand is 10% lower and solar is 20% stronger; solar multiplier is limited to the documented 1.5 model boundary.'},
      {name:'High demand / weak solar',changes:{demandScale:options.demandScale*1.1,solarWeather:options.solarWeather*.6},note:'Demand is 10% higher and solar is 40% weaker.'},
      {name:'BESS unavailable',changes:{bessMW:0,bessMWh:0},note:'All battery dispatch is removed; flexible-load assumptions remain unchanged.'},
      {name:'Reduced firm ceiling',changes:{ceilingMW:reducedCeiling,peakTargetMW:Math.min(options.peakTargetMW,reducedCeiling)},note:'Assumed firm supply ceiling is reduced 20%, but not below the assumed floor; peak target is reduced if needed.'}
    ];
    return cases.map(item=>{
      const transformed={...options,...item.changes};
      try{return {...item,options:transformed,report:replay(baseline,optionsFor(transformed)),error:null}}
      catch(error){return {...item,options:transformed,report:null,error:error.message}}
    });
  }
  function connectionEnvelope(input={}){
    const defaults={approvedExportKW:null,existingExportKW:0,proposedPVKW:0,bessDischargeKW:0,minSiteLoadKW:0,approvedImportKW:null,existingImportKW:0,bessChargeKW:0};
    if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Connection envelope inputs must be an object.');
    for(const key of Object.keys(input))if(!Object.prototype.hasOwnProperty.call(defaults,key))throw Error('Unknown connection-envelope input: '+key+'.');
    const values={...defaults,...input};
    for(const [key,value] of Object.entries(values)){
      if((key==='approvedExportKW'||key==='approvedImportKW')&&value===null)continue;
      if(typeof value!=='number'||!Number.isFinite(value)||value<0)throw Error(key+' must be a finite nonnegative kW value, or an unknown approval must be null.');
    }
    const proposalExportKW=Math.max(0,values.proposedPVKW+values.bessDischargeKW-values.minSiteLoadKW);
    const totalExportKW=values.existingExportKW+proposalExportKW,importNeedKW=values.existingImportKW+values.bessChargeKW;
    if(![proposalExportKW,totalExportKW,importNeedKW].every(Number.isFinite))throw Error('Connection-envelope arithmetic exceeds the numerical range. Check kW units.');
    const exportKnown=values.approvedExportKW!==null,importKnown=values.approvedImportKW!==null;
    const exportReductionRequiredKW=exportKnown?Math.max(0,totalExportKW-values.approvedExportKW):null;
    const importReductionRequiredKW=importKnown?Math.max(0,importNeedKW-values.approvedImportKW):null;
    const status=exportKnown?(exportReductionRequiredKW>0?'exceeds_entered_export_limit':'within_entered_export_limit'):'unknown';
    return {...values,status,exportStatus:status,importStatus:importKnown?(importReductionRequiredKW>0?'exceeds_entered_import_limit':'within_entered_import_limit'):'unknown',
      proposalExportKW,totalExportKW,approvedHeadroomKW:exportKnown?Math.max(0,values.approvedExportKW-values.existingExportKW):null,
      exportReductionRequiredKW,importNeedKW,importReductionRequiredKW,
      withinEnteredExportLimit:exportKnown?exportReductionRequiredKW===0:null,withinEnteredImportLimit:importKnown?importReductionRequiredKW===0:null,
      assessment:'Arithmetic against user-entered written limits only. Network hosting capacity, protection, voltage, stability and permission to connect are not assessed.',
      assumptions:'Existing export is already committed separately. Enter only additional site load not already deducted from that existing-export quantity. Simultaneous PV and BESS export is assumed; import adds the entered BESS charging demand.'};
  }
  const api={DEFAULTS,prepareBaseline,simulate,compare,horizons,stress,connectionEnvelope};
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.SLGIGridPlanning=api;
})(typeof globalThis!=='undefined'?globalThis:this);
