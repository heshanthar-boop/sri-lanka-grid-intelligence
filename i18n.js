(function () {
  'use strict';
  const dialog=document.getElementById('glossary');
  const trigger=document.getElementById('show-glossary');
  const select=document.getElementById('language-select');
  const status=document.getElementById('language-status');
  trigger.addEventListener('click',()=>dialog.showModal());
  dialog.addEventListener('close',()=>trigger.focus());
  const bindings=new WeakMap(),catalogs=new Map();
  let version=0, english={}, dictionary={}, language='en';

  function text(key,values={},fallback=''){
    return (dictionary[key]??english[key]??fallback).replace(/\{(\w+)\}/g,(_,name)=>String(values[name]??''));
  }
  function render(node){
    const entry=bindings.get(node);
    const key=node.dataset.i18n;
    node.textContent=text(key,entry.values,entry.fallback);
    node.lang=dictionary[key]?language:'en';
  }
  function set(node,key,values={},fallback=''){
    node.dataset.i18n=key;
    bindings.set(node,{values,fallback});
    render(node);
    return node;
  }
  function clear(node){
    delete node.dataset.i18n;
    bindings.delete(node);
    node.replaceChildren();
  }
  async function catalog(code){
    if(!catalogs.has(code)){
      const response=await fetch('locales/'+code+'.json?v=21');
      if(!response.ok)throw Error('Language file unavailable');
      catalogs.set(code,await response.json());
    }
    return catalogs.get(code);
  }
  for(const node of document.querySelectorAll('[data-i18n]'))bindings.set(node,{values:{},fallback:node.textContent});
  async function apply(code){
    const ticket=++version;
    const [en,translated]=await Promise.allSettled([catalog('en'),code==='en'?Promise.resolve({}):catalog(code)]);
    if(ticket!==version)return;
    english=en.value||{};
    dictionary=translated.value||{};
    language=code;
    for(const node of document.querySelectorAll('[data-i18n]'))if(bindings.has(node))render(node);
    status.hidden=code==='en';
    status.textContent=text('language.fallback',{},'English is shown where translation is pending.');
    status.lang=dictionary['language.fallback']?code:'en';
  }
  select.addEventListener('change',()=>{
    try{localStorage.setItem('slgi:language',select.value)}catch(_){}
    apply(select.value);
  });
  try{
    const saved=localStorage.getItem('slgi:language');
    if(['en','si','ta'].includes(saved))select.value=saved;
  }catch(_){}
  window.SLGILanguage={text,set,clear};
  apply(select.value);
})();
