'use strict';
const sourceChips=[...document.querySelectorAll('[data-source-chip]')];
const chipGroups={
  hydro:['Major hydro','Mini hydro'],solar:['Solar'],thermal:['Coal','Oil (CEB)','Oil (IPP)'],
  wind:['Wind'],biomass:['Biomass']
};
function groupsForChip(chip){
  const names=new Set([...Object.keys(current?.groups||{}),...Object.keys(chipGroups).flatMap(key=>chipGroups[key])]);
  return [...names].filter(name=>chipGroups[chip].includes(sourceCategory(name)||name)).map(name=>'g:'+name);
}
function syncChips(){
  for(const button of sourceChips){
    const keys=groupsForChip(button.dataset.sourceChip);
    const count=keys.filter(key=>customSelection.has(key)).length;
    button.disabled=!current;
    button.setAttribute('aria-pressed',count===keys.length?'true':count?'mixed':'false');
  }
}
for(const button of sourceChips) button.addEventListener('click',()=>{
  const keys=groupsForChip(button.dataset.sourceChip);
  const remove=keys.every(key=>customSelection.has(key));
  for(const key of keys) if(remove)customSelection.delete(key);else customSelection.add(key);
  renderChecklist();syncRoute(true);draw();
});
const dashPatterns=['none','8 4','3 4','12 4 2 4','5 4','10 5','2 4','7 4 2 4','14 5','4 5'];
const dashNames=['Major hydro','Mini hydro','Coal','Oil (CEB)','Oil (IPP)','Solar','Wind','Biomass','Storage (net)','Reported net total'];
function seriesDash(name,index){
  const category=sourceCategory(name);
  const position=dashNames.indexOf(category);
  return dashPatterns[name.startsWith('Plant: ')||position<0?index%dashPatterns.length:position];
}
function legendSwatch(name,index){
  const ns='http://www.w3.org/2000/svg',sample=document.createElementNS(ns,'svg'),line=document.createElementNS(ns,'line');
  sample.setAttribute('viewBox','0 0 24 8');sample.setAttribute('aria-hidden','true');
  for(const [key,value] of Object.entries({x1:1,x2:23,y1:4,y2:4,stroke:color(name),'stroke-width':3,'stroke-dasharray':seriesDash(name,index)}))line.setAttribute(key,value);
  sample.append(line);return sample;
}
let readings=null;
function setReadings(model){
  const changed=readings?.series!==model?.series||readings?.labels!==model?.labels;
  readings=model;
  const panel=document.getElementById('readings-panel');
  document.getElementById('export-readings').disabled=!model;
  if(changed){
    if(panel.open)renderReadings();
    SLGIEnergyPanel.update(model,period,current,archiveDates,fetchDay);
  }
}
function readingLabels(){
  if(period!=='day')return readings.labels.map(label=>label.replace(' ','T')+'+05:30');
  const start=Date.parse(current.date+'T00:00:00Z');
  return readings.labels.map((_,i)=>new Date(start+(i+1)*900000).toISOString().slice(0,16)+'+05:30');
}
function renderReadings(){
  const table=$('readings-table');
  table.tHead.replaceChildren();table.tBodies[0].replaceChildren();
  if(!readings){$('readings-status').textContent='Choose a saved date and a source to view readings.';return}
  const entries=Object.entries(readings.series),header=table.tHead.insertRow();
  for(const label of ['Sri Lanka time',...entries.map(([name])=>name)]){
    const cell=el('th',label);cell.scope='col';header.append(cell);
  }
  const fragment=document.createDocumentFragment();
  readingLabels().forEach((label,index)=>{
    const row=el('tr','');
    row.append(el('td',label.slice(0,16).replace('T',' ')));
    for(const [,values] of entries)row.append(el('td',Number.isFinite(values[index])?fmt(values[index]):'Missing'));
    fragment.append(row);
  });
  table.tBodies[0].append(fragment);
  $('readings-status').textContent=readings.labels.length+' time slots. The final reading is at midnight at the end of each reporting day.';
}
document.getElementById('readings-panel').addEventListener('toggle',event=>{if(event.target.open)renderReadings()});
document.getElementById('export-readings').addEventListener('click',()=>{
  if(!readings)return;
  const entries=Object.entries(readings.series);
  const escape=value=>{
    let string=String(value??'');
    if(typeof value==='string'&&/^\s*[=+@-]/.test(string))string="'"+string;
    return '"'+string.replace(/"/g,'""')+'"';
  };
  const rows=[['Sri Lanka timestamp',...entries.map(([name])=>name+' (MW)')],
    ...readingLabels().map((label,i)=>[label,...entries.map(([,values])=>Number.isFinite(values[i])?values[i]:'')])];
  const url=URL.createObjectURL(new Blob([rows.map(row=>row.map(escape).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='SLGI-readings-'+period+'-'+current.date+'.csv';
  link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
function emptyFlagIcon(){
  const icon=document.createElement('span');
  icon.dataset.icon='clear';icon.setAttribute('aria-hidden','true');
  return icon;
}
