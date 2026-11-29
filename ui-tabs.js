(function(root){
  'use strict';
  const buttons=[...document.querySelectorAll('[data-tab]')],panels=[...document.querySelectorAll('[data-panel]')];
  function hashId(){try{return decodeURIComponent(location.hash.slice(1))}catch(_){return ''}}
  function nameForHash(){
    const id=hashId();
    if(/^plan-(grid|bess|rooftop|ground)$/.test(id))return 'planning';
    if(id.startsWith('view-')&&panels.some(p=>p.dataset.panel===id.slice(5)))return id.slice(5);
    return document.getElementById(id)?.closest('[data-panel]')?.dataset.panel||'overview';
  }
  function select(name,{navigate=false,focus=false}={}){
    if(!panels.some(p=>p.dataset.panel===name))return;
    for(const panel of panels)panel.hidden=panel.dataset.panel!==name;
    for(const button of buttons){const active=button.dataset.tab===name;button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;if(active&&focus)button.focus()}
    document.body.dataset.activeTab=name;
    if(navigate&&location.hash!=='#view-'+name)history.pushState(null,'','#view-'+name);
    requestAnimationFrame(()=>document.dispatchEvent(new CustomEvent('slgi:tabchange',{detail:{name}})));
  }
  buttons.forEach((button,index)=>{
    button.addEventListener('click',()=>select(button.dataset.tab,{navigate:true}));
    button.addEventListener('keydown',event=>{
      const next=event.key==='ArrowRight'?(index+1)%buttons.length:event.key==='ArrowLeft'?(index+buttons.length-1)%buttons.length:event.key==='Home'?0:event.key==='End'?buttons.length-1:null;
      if(next!==null){event.preventDefault();select(buttons[next].dataset.tab,{navigate:true,focus:true})}
    });
  });
  document.addEventListener('click',event=>{
    const control=event.target.closest('[data-open-tab]');if(control){select(control.dataset.openTab,{navigate:true});document.getElementById('workspace-tabs').scrollIntoView({behavior:'smooth',block:'start'});return}
    const link=event.target.closest('a[href^="#"]');if(!link)return;
    const id=link.getAttribute('href').slice(1),target=document.getElementById(id),panel=target?.closest('[data-panel]');
    if(panel){event.preventDefault();select(panel.dataset.panel);history.pushState(null,'','#'+id);requestAnimationFrame(()=>target.scrollIntoView({behavior:'smooth',block:'start'}))}
  });
  function restore(){select(nameForHash());const target=document.getElementById(hashId());if(target)requestAnimationFrame(()=>target.scrollIntoView({block:'start'}))}
  addEventListener('hashchange',restore);addEventListener('popstate',restore);
  root.SLGITabs={select};restore();
})(window);
