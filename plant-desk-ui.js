(function(root){
  'use strict';
  const P=root.SLGIPlantAnalysis,A=root.SLGIAnalytics,$=id=>document.getElementById(id);
  const names={hydro:'Telemetered mini hydro',solar:'Ground-mounted solar',allsolar:'Combined reported solar'};
  const fmt=n=>Number.isFinite(n)?new Intl.NumberFormat('en-LK',{maximumFractionDigits:2}).format(n):'Unavailable';
  const signed=n=>(n>0?'+':'')+fmt(n);
  const clock=i=>{const m=(i+1)*15;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==null&&text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
  function card(parent,title,value,note){const n=el('article',null,'desk-metric');n.append(el('span',title),el('strong',value),el('small',note));parent.append(n)}
  function csvCell(value){if(value===null||value===undefined)return '';let s=String(value);if(typeof value==='string'&&/^[=+@\-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
  function download(rows,name){const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const link=el('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
  function attach(adapter){
    let report=null,ticket=0,calculation=null,calculationInputs=null;
    const status=$('desk-status'),result=$('desk-results');
    const visible=()=>!$('view-plant').hidden&&$('sector-context').open;
    function context(){
      ticket++;report=null;result.hidden=true;$('desk-export').disabled=true;
      const current=adapter.current();$('desk-date').textContent=current?.date||'Choose an archived date';
      if(current&&!$('kpi-start').value){$('kpi-start').value=current.date;$('kpi-end').value=current.date}
      $('desk-run').disabled=!current||!!current.imported;
      status.textContent=current?.imported?'National context requires an archived date. Your manual plant calculations remain available.':'Select a sector and history window. Values describe the national aggregate, not your plant.';
      if(current&&!current.imported&&visible())analyze();
    }
    function trend(parent,r){
      const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),W=Math.max(250,Math.min(760,parent.clientWidth||320)),H=250,L=48,R=12,T=20,B=40;
      svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('role','img');svg.setAttribute('aria-label','Daily mean reported output in MW. Missing days are gaps. Exact values appear in the daily table.');
      const values=r.rows.filter(x=>x.stats).map(x=>x.stats.windowMean),max=Math.max(1,...values),x=i=>L+i/(r.rows.length-1)*(W-L-R),y=v=>T+(1-v/max)*(H-T-B);
      function add(tag,attrs,text){const n=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,String(v)));if(text!==undefined)n.textContent=text;svg.append(n)}
      for(let i=0;i<=3;i++){const v=max*i/3;add('line',{x1:L,x2:W-R,y1:y(v),y2:y(v),stroke:'#dce5eb'});add('text',{x:L-8,y:y(v)+4,'text-anchor':'end',fill:'#536576','font-size':13},String(Math.round(v)))}
      add('text',{x:5,y:14,fill:'#536576','font-size':12},'MW');
      if(r.reference)add('line',{x1:L,x2:W-R,y1:y(r.reference.median),y2:y(r.reference.median),stroke:'#5a6f7e','stroke-dasharray':'5 4'});
      let segment=[];const flush=()=>{if(segment.length>1)add('polyline',{points:segment.join(' '),fill:'none',stroke:'#087f8c','stroke-width':3});segment=[]};
      r.rows.forEach((row,i)=>{if(!row.stats){flush();return}segment.push(x(i)+','+y(row.stats.windowMean));add('circle',{cx:x(i),cy:y(row.stats.windowMean),r:row.date===r.anchor?5:3.5,fill:row.date===r.anchor?'#0d253d':'#087f8c'})});flush();
      [...new Set([0,Math.floor((r.rows.length-1)/2),r.rows.length-1])].forEach(i=>add('text',{x:x(i),y:H-12,'text-anchor':i===0?'start':i===r.rows.length-1?'end':'middle',fill:'#536576','font-size':13},r.rows[i].date.slice(5)));
      parent.append(svg);
    }
    function render(){
      if(!report)return;const r=report,s=r.stats;result.hidden=false;
      const metrics=$('desk-metrics');metrics.replaceChildren();
      card(metrics,'09:00–16:00 mean',s?fmt(s.windowMean)+' MW':'Unavailable','Mean of 28 reported interval-ending labels');
      card(metrics,'Previous calendar day',r.delta===null?'Unavailable':signed(r.delta)+' MW',r.delta===null?'Requires the same complete source on both days':(r.percent===null?'Percentage unavailable':signed(r.percent)+'%')+' vs '+r.previousDate+' · same window');
      card(metrics,'Highest reading',s?fmt(s.peak)+' MW':'Unavailable',s?'At '+clock(s.peakIndex)+' · selected day':'No complete target series');
      card(metrics,'Data coverage',r.available+' / '+r.span,'Complete target days · calendar gaps stay missing');
      $('desk-source-note').textContent=(r.label||r.reason)+' · National sector context. These readings do not establish your plant’s output, available power or lost energy.';
      const plot=$('desk-trend');plot.replaceChildren();trend(plot,r);
      $('desk-trend-label').textContent=r.rows[0].date+' to '+r.anchor+' · 09:00–16:00 daily means. Dashed: earlier-day median when at least four days are available.';
      const context=$('desk-evidence');context.replaceChildren();
      if(s){
        const entries=[['Day / night mean',fmt(s.dayMean)+' / '+fmt(s.nightMean)+' MW','06:00–18:00 / 18:00–06:00; 48 labels each.'],
          ['Largest daytime step down',s.largestDrop?fmt(s.largestDrop.mw)+' MW at '+clock(s.largestDrop.index):'No downward step','Within 09:00–16:00; difference between adjacent quarter-hour labels, not a confirmed trip.']];
        for(const [title,value,note] of entries){const n=el('div',null,'desk-fact');n.append(el('span',title),el('strong',value),el('small',note));context.append(n)}
      }
      if(r.reference){const ref=r.reference,n=el('div',null,'desk-fact');n.append(el('span','Earlier daytime distribution'),el('strong',fmt(ref.lower)+'–'+fmt(ref.upper)+' MW'),el('small','Empirical 10th–90th percentile of earlier daily window means. '+ref.count+' complete days; not a forecast or confidence interval. Median '+fmt(ref.median)+' MW.'));const details=el('details');details.append(el('summary','Reference dates'),el('p',ref.dates.join(', ')));n.append(details);context.append(n)}
      else context.append(el('p','Fewer than four earlier complete days. A historical distribution is not calculated.','desk-note'));
      const table=$('desk-rows');table.replaceChildren();
      r.rows.slice().reverse().forEach(row=>{
        const tr=el('tr'),d=el('td'),button=el('button',row.date,'table-date');button.type='button';button.disabled=!row.stats;button.addEventListener('click',()=>adapter.open(row.date,r.kind,r.label));d.append(button);tr.append(d);
        for(const v of [row.stats?.average,row.stats?.windowMean,row.stats?.peak,row.stats?.largestDrop?.mw])tr.append(el('td',v===undefined?(row.stats?'None':'Missing'):fmt(v)));
        tr.append(el('td',row.stats?'96 / 96':row.reason,'desk-table-note'));table.append(tr);
      });
      $('desk-export').disabled=false;
    }
    async function analyze(){
      const selected=adapter.current();if(!selected||selected.imported)return;
      const request=++ticket,kind=$('desk-sector').value,span=Number($('desk-span').value),archive=new Set(adapter.dates());
      report=null;result.hidden=true;$('desk-export').disabled=true;$('desk-run').disabled=true;status.textContent='Loading complete sector days…';
      const dates=Array.from({length:span},(_,i)=>A.shiftDate(selected.date,i-span+1)).filter(d=>archive.has(d)),history={},failed=[];let cursor=0;
      try{
        await Promise.all(Array.from({length:Math.min(4,dates.length)},async()=>{while(cursor<dates.length){if(request!==ticket)return;const date=dates[cursor++];try{history[date]=await adapter.load(date)}catch(_){failed.push(date)}}}));
        if(request!==ticket)return;
        report=P.sectorReport(selected.date,history,kind,span);render();status.textContent=names[kind]+' · '+selected.date+' · '+report.available+'/'+span+' complete calendar days'+(failed.length?' · '+failed.length+' downloads failed':'')+'. Descriptive context; causes are not established.';
      }catch(e){if(request===ticket)status.textContent='Sector analysis unavailable: '+e.message}
      finally{if(request===ticket)$('desk-run').disabled=false}
    }
    for(const id of ['desk-sector','desk-span'])$(id).addEventListener('change',analyze);
    $('desk-run').addEventListener('click',analyze);
    $('desk-export').addEventListener('click',()=>{if(!report)return;const r=report;download([
      ['SLGI national sector context; reported MW, not measured plant production'],['Source',r.label],['Selected date',r.anchor],['Publisher source',r.sourceUrl],['Selected source SHA-256',r.sha256],['Missing data is not zero. No confirmed curtailment or lost energy is inferred.'],
      ['Date','24h mean MW','09-16 mean MW','Peak MW','Largest 09-16 step down MW','Status','Source URL','SHA-256'],...r.rows.map(row=>[row.date,row.stats?.average,row.stats?.windowMean,row.stats?.peak,row.stats?.largestDrop?.mw,row.stats?'96 complete readings':row.reason,row.sourceUrl,row.sha256])
    ],'SLGI-sector-'+r.kind+'-'+r.anchor+'.csv')});
    document.addEventListener('slgi:tabchange',event=>{if(event.detail.name==='my-plant'&&visible()&&!report&&adapter.current())analyze()});
    $('sector-context').addEventListener('toggle',()=>{if(visible()&&!report&&adapter.current())analyze()});
    function resetCalculation(){calculation=null;calculationInputs=null;$('kpi-results').hidden=true;$('kpi-export').disabled=true;$('kpi-status').textContent=''}
    function typeChanged(){const solar=$('kpi-kind').value==='solar';$('solar-inputs').hidden=!solar;$('hydro-inputs').hidden=solar;resetCalculation()}
    $('kpi-kind').addEventListener('change',typeChanged);
    $('kpi-form').addEventListener('input',resetCalculation);
    $('kpi-form').addEventListener('change',resetCalculation);
    $('kpi-form').addEventListener('submit',event=>{
      event.preventDefault();resetCalculation();
      try{
        const value=id=>$(id).value.trim()===''?null:Number($(id).value),kind=$('kpi-kind').value,start=$('kpi-start').value,end=$('kpi-end').value;
        if(!/^\d{4}-\d{2}-\d{2}$/.test(start)||!/^\d{4}-\d{2}-\d{2}$/.test(end)||A.shiftDate(start,0)!==start||A.shiftDate(end,0)!==end)throw Error('Choose valid start and end dates.');
        const days=(Date.parse(end+'T00:00:00Z')-Date.parse(start+'T00:00:00Z'))/86400000+1;
        const input={kind,days,energy:value('kpi-energy'),capacityAC:value('kpi-ac'),budget:value('kpi-budget'),capacityDC:kind==='solar'?value('kpi-dc'):null,irradiation:kind==='solar'?value('kpi-poa'):null,flow:kind==='hydro'?value('kpi-flow'):null,head:kind==='hydro'?value('kpi-head'):null,efficiency:kind==='hydro'?value('kpi-efficiency'):null};
        const r=P.measuredKPIs(input),exported=$('kpi-boundary').value==='export';calculation=r;calculationInputs={...input,start,end,boundary:$('kpi-boundary').value};
        const metrics=$('kpi-metrics');metrics.replaceChildren();
        function resultCard(title,value,note,status='measured'){
          card(metrics,'',value,'');
          const result=metrics.lastElementChild;
          result.dataset.status=status;
          title(result.firstElementChild);
          note(result.lastElementChild);
          const badge=el('span','','slgi-result-badge');
          const labels={measured:'Calculated',review:'Check result',missing:'Optional input missing'};
          SLGILanguage.set(badge,'kpi.'+status,{},labels[status]);
          result.append(badge);
        }
        const word=(key,fallback,params={})=>node=>SLGILanguage.set(node,key,params,fallback);
        const phrase=(key,fallback)=>SLGILanguage.text(key,{},fallback);
        resultCard(word('kpi.cf','Capacity factor'),fmt(r.capacityFactor)+'%',
          exported?word('kpi.cfExport',"Net export compared with running at full AC output throughout the period."):word('kpi.cfGeneration',"Generation compared with running at full AC output throughout the period."),
          r.capacityFactor>100?'review':'measured');
        resultCard(word('kpi.hours','Full-load hours'),fmt(r.fullLoadHours)+' h',word('kpi.hoursNote',"Your energy is equal to this many hours at full output."));
        resultCard(word('kpi.daily','Average daily energy'),fmt(r.dailyKWh)+' kWh/day',word('kpi.dailyNote',"Your measured energy divided by the number of days."));
        resultCard(word('kpi.budget','Budget variance'),r.budgetVariance===null?phrase('kpi.budgetNone','No budget'):signed(r.budgetVariance)+' kWh',
          r.budgetPercent===null?word('kpi.budgetHint',"Add your energy budget to compare."):word('kpi.budgetNote',"{value}% compared with your energy budget.",{value:signed(r.budgetPercent)}),
          r.budgetVariance===null?'missing':r.budgetVariance<0?'review':'measured');
        if(kind==='solar'){
          resultCard(word('kpi.yield','Specific yield'),r.specificYield===null?phrase('kpi.yieldMissing','Needs panel capacity'):fmt(r.specificYield)+' kWh/kWp',
            exported?word('kpi.yieldExport',"Exported energy for each kWp of solar panels."):word('kpi.yieldGen',"Generated energy for each kWp of solar panels."),r.specificYield===null?'missing':'measured');
          resultCard(word('kpi.pr','Performance ratio'),r.performanceRatio===null?phrase('kpi.prMissing','Needs solar inputs'):fmt(r.performanceRatio)+'%',
            exported?word('kpi.prExport',"Net export compared with the sunlight received by the panels."):word('kpi.prGen',"Generated AC energy compared with the sunlight received by the panels."),r.performanceRatio===null?'missing':r.performanceRatio>100?'review':'measured');
        }else resultCard(word('kpi.hydro','Estimated hydro power'),r.hydraulicPower===null?phrase('kpi.hydroMissing','Needs water inputs'):fmt(r.hydraulicPower)+' kW',
          word('kpi.hydroNote',"Estimated power at the entered flow, net head and efficiency."),r.hydraulicPower===null?'missing':r.hydraulicPower>r.capacityAC?'review':'measured');
        const notes=$('kpi-notes');notes.replaceChildren(el('p',start+' to '+end+' · '+days+' '+(days===1?'day':'days')+' inclusive · '+(exported?'revenue meter net export':'total plant AC generation')+'. User-entered measurements; not independently verified.'));
        r.warnings.forEach(text=>notes.append(el('p',text,'desk-warning')));
        notes.append(el('p','Use energy, capacity and resource measurements for the same plant, period and meter boundary. These KPIs do not diagnose equipment faults or establish curtailed energy.'));
        $('kpi-results').hidden=false;$('kpi-export').disabled=false;SLGILanguage.set($('kpi-status'),"plant.done",{},"Calculated from your entered data. Inputs and results have not been uploaded or saved permanently.");
      }catch(e){SLGILanguage.set($('kpi-status'),"plant.error",{reason:e.message},"Check inputs: {reason}")}
      $('kpi-form').dispatchEvent(new CustomEvent('slgi:kpi-calculated',{detail:{valid:!$('kpi-results').hidden}}));
    });
    $('kpi-export').addEventListener('click',()=>{if(!calculation)return;download([['SLGI user-entered plant KPI worksheet'],['Not independently verified; no curtailment attribution'],['INPUT','VALUE'],...Object.entries(calculationInputs),['RESULT','VALUE'],...Object.entries(calculation).filter(([k,v])=>typeof v==='number'),['Warnings',calculation.warnings.join(' | ')],['Formulae','AC CF = kWh / (kWac × 24 × days); PR = kWh / (kWp × POA kWh/m²) at 1 kW/m² reference; hydro kW = 9.80665 × flow m³/s × net head m × efficiency / 100']],'SLGI-plant-KPIs-'+calculationInputs.start+'.csv')});
    return {context};
  }
  root.SLGIPlantDesk={attach};
})(window);
