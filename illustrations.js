(function () {
  'use strict';
  const ns='http://www.w3.org/2000/svg';
  const sources={'Major hydro':'major-hydro','Mini hydro':'mini-hydro',Solar:'solar',Wind:'wind',
    Coal:'coal','Oil (CEB)':'oil','Oil (IPP)':'oil',Biomass:'biomass','Storage (net)':'battery','Reported net total':'grid'};
  function render(container){
    for(const host of container.querySelectorAll('[data-icon],.slgi-icon[data-source]')){
      if(host.firstElementChild)continue;
      const key=host.dataset.icon||sources[host.dataset.source]||'grid';
      if(['hero','hydro-flow','solar-flow'].includes(key)){
        const figure=document.createElement('img');figure.src='assets/icons/'+key+'.svg?v=18';
        figure.alt='';figure.decoding='async';if(key!=='hero')figure.loading='lazy';host.append(figure);continue;
      }
      const svg=document.createElementNS(ns,'svg'),use=document.createElementNS(ns,'use');
      svg.setAttribute('viewBox','0 0 32 32');svg.setAttribute('aria-hidden','true');
      use.setAttribute('href','assets/icons/sprite.svg?v=18#'+key);svg.append(use);host.append(svg);
    }
  }
  render(document);
  document.addEventListener('slgi:source-icons',event=>render(event.detail));
  new MutationObserver(records=>{
    for(const record of records)for(const node of record.addedNodes){
      if(node.nodeType===1&&(node.hasAttribute('data-icon')||node.querySelector('[data-icon]')))render(node.parentElement||node);
    }
  }).observe(document.body,{childList:true,subtree:true});
})();
