(function () {
  'use strict';
  const byId=id=>document.getElementById(id);
  const form=byId('kpi-form');
  const steps=[...document.querySelectorAll('[data-kpi-step]')];
  function showStep(step){
    for(const section of steps)section.hidden=Number(section.dataset.kpiStep)!==step;
    document.querySelectorAll('.slgi-steps li').forEach((item,i)=>{
      if(i+1===step)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');
    });
    byId('kpi-sample-actions').hidden=step===3;
    byId('kpi-step-'+step).focus();
  }
  function setTechnology(kind){
    byId('kpi-kind').value=kind;
    byId('kpi-kind').dispatchEvent(new Event('change'));
    byId('kpi-step-2').textContent=kind==='hydro'?'Enter mini hydro readings':'Enter solar PV readings';
  }
  for(const button of document.querySelectorAll('[data-kpi-tech]'))button.addEventListener('click',()=>{
    setTechnology(button.dataset.kpiTech);
    showStep(2);
  });
  for(const button of document.querySelectorAll('[data-kpi-go]'))button.addEventListener('click',()=>showStep(Number(button.dataset.kpiGo)));
  form.addEventListener('submit',()=>{
    queueMicrotask(()=>{
      if(!byId('kpi-results').hidden)showStep(3);
      else byId('kpi-status').focus();
    });
  });
  byId('kpi-status').tabIndex=-1;
  byId('kpi-sample').addEventListener('click',()=>{
    const kind=byId('kpi-kind').value;
    const samples={
      hydro:{ac:1000,energy:12000,budget:13000,flow:1.4,head:95,efficiency:80},
      solar:{ac:1000,energy:4900,budget:5200,dc:1200,poa:5.5}
    };
    setTechnology(kind);
    const common={start:'2026-11-25',end:'2026-11-25',boundary:'export'};
    for(const [key,value] of Object.entries({...common,...samples[kind]}))byId('kpi-'+key).value=value;
    byId('kpi-advanced').open=true;
    showStep(2);
    byId('kpi-status').textContent='Example readings loaded. Select Show results to calculate.';
  });
  byId('kpi-boundary').addEventListener('change',()=>{
    byId('kpi-meter-note').textContent=byId('kpi-boundary').value==='export'?'Meter basis: net export.':'Meter basis: total plant AC generation.';
  });
  byId('print-checklist').addEventListener('click',()=>{
    document.body.classList.add('print-checklist');
    window.print();
  });
  window.addEventListener('afterprint',()=>document.body.classList.remove('print-checklist'));
})();
