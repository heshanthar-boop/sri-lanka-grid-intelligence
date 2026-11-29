'use strict';
function renderToday(day, daylightHydro, nightHydro) {
  const power = value => Number.isFinite(value) ? fmt(value) + ' MW' : 'No readings';
  const peak = Math.max(...day.total);
  const solar = day.groups.Solar;
  const values = {peak, dayhydro: daylightHydro, nighthydro: nightHydro,
    'solar-peak': solar?.length ? Math.max(...solar) : NaN};
  for (const [id, value] of Object.entries(values)) {
    $(id).classList.remove('skeleton');
    if(Number.isFinite(value)){
      SLGILanguage.clear($(id));
      $(id).append(fmt(value)+' ',el('span','MW','slgi-kpi-unit'));
    }
    else SLGILanguage.set($(id),"today.missing",{},"No readings");
  }
  const groups = Object.entries(day.groups);
  const daytime = groups.map(([name, readings]) => [name, readings.slice(24,72).reduce((sum, value) => sum + value, 0)])
    .sort((a,b) => b[1]-a[1]);
  const source=daytime[0]?.[1]>0?daytime[0][0]:null;
  SLGILanguage.set($('today-headline'),source?'today.leader':'today.headline',{date:prettyDate(day.date),peak:power(peak),source},
    source?"On {date}, peak reported output was {peak}. {source} led during the day.":"On {date}, peak reported output was {peak}.");
  const total = day.total.reduce((sum,value) => sum + value, 0);
  const sourceTotals = groups.map(([name, readings]) => [name, readings.reduce((sum,value) => sum + value, 0)])
    .sort((a,b) => b[1]-a[1]);
  const gross = sourceTotals.reduce((sum,[,value]) => sum + Math.max(0,value),0);
  const legend = $('mix');
  legend.replaceChildren();
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 120 120');
  svg.setAttribute('role','img');
  svg.setAttribute('aria-label','Donut chart of positive reported source output. Exact positive mix and net-total shares are listed alongside.');
  let offset=0;
  for (const [name,value] of sourceTotals) {
    const row = el('li','','slgi-mix-row');
    const icon = el('span','','slgi-icon');
    icon.dataset.source = name;icon.setAttribute('aria-hidden','true');
    icon.style.setProperty('--source',color(name));
    const share = gross>0&&value>0 ? 100*value/gross : 0;
    const reported = total ? 100*value/total : NaN;
    const detail=el('small','');
    if(!Number.isFinite(reported))SLGILanguage.set(detail,"today.noShare",{},"Net share unavailable");
    else SLGILanguage.set(detail,value<0?'today.netCharging':'today.netShare',{share:fmt(reported)},
      value<0?"{share}% of reported net total · net charging / withdrawal":"{share}% of reported net total");
    const valueLabel=share>0?el('strong',fmt(share)+'%'):SLGILanguage.set(el('strong',''),"today.outsideRing",{},"Outside ring");
    row.append(icon,el('span',name),valueLabel,detail);
    legend.append(row);
    if(!share)continue;
    const segment = document.createElementNS(svg.namespaceURI,'circle');
    const title=document.createElementNS(svg.namespaceURI,'title');
    title.textContent=name+' · '+fmt(share)+'% of positive source readings';
    segment.append(title);
    for(const [key,val] of Object.entries({cx:60,cy:60,r:45,pathLength:100,fill:'none',stroke:color(name),
      'stroke-width':18,'stroke-dasharray':share+' '+(100-share),'stroke-dashoffset':-offset,transform:'rotate(-90 60 60)'}))segment.setAttribute(key,val);
    svg.append(segment);
    offset+=share;
  }
  $('mix-chart').classList.remove('skeleton');
  $('mix-chart').replaceChildren(gross>0?svg:el('p','No positive source readings'));
  if(gross>0){
    const [name,value]=sourceTotals[0];
    const center=el('div','','slgi-donut-center');
    center.setAttribute('aria-hidden','true');
    center.append(el('b',fmt(100*value/gross)+'%'),el('span',name));
    $('mix-chart').append(center);
  }
SLGILanguage.set($('mix-caption'),"today.mixInfo",{},"Ring shows positive reported output. Net shares include charging and other negative readings.");
  $('today-body').hidden=false;
  $('today-body').setAttribute('aria-busy','false');
  document.dispatchEvent(new CustomEvent('slgi:source-icons',{detail:legend}));
}
document.getElementById('dismiss-quick').addEventListener('click',()=>{
  document.getElementById('quick-start').hidden=true;
  try{localStorage.setItem('slgi:quick-dismissed','yes')}catch(_){}
  document.querySelector('[data-tab=today]').focus();
});
try{
  if(localStorage.getItem('slgi:quick-dismissed')==='yes')document.getElementById('quick-start').hidden=true;
}catch(_){}
document.getElementById('copy-link').addEventListener('click',async()=>{
  const status=document.getElementById('share-status'),button=document.getElementById('copy-link');
  try{
    await navigator.clipboard.writeText(location.href);
    status.textContent='Link copied';
    const label=button.querySelector('[data-i18n]')||button;
    SLGILanguage.set(label,"utility.copied",{},"Copied");
    setTimeout(()=>{SLGILanguage.set(label,"utility.copy",{},"Copy link")},1800);
  }catch(_){window.prompt('Copy this link',location.href)}
});
