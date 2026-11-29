(function () {
  'use strict';
  const dialog=document.getElementById('glossary');
  const trigger=document.getElementById('show-glossary');
  const select=document.getElementById('language-select');
  const status=document.getElementById('language-status');
  trigger.addEventListener('click',()=>dialog.showModal());
  dialog.addEventListener('close',()=>trigger.focus());
  const labels=[...document.querySelectorAll('[data-i18n]')];
  const englishMarkup=Object.fromEntries(labels.map(node=>[node.dataset.i18n,node.textContent]));
  let version=0;
  const catalogs=new Map();
  async function catalog(language){
    if(!catalogs.has(language)){
      const response=await fetch('locales/'+language+'.json');
      if(!response.ok)throw Error('Language file unavailable');
      catalogs.set(language,await response.json());
    }
    return catalogs.get(language);
  }
  async function apply(language){
    const ticket=++version;
    const [english,translated]=await Promise.allSettled([catalog('en'),language==='en'?Promise.resolve({}):catalog(language)]);
    if(ticket!==version)return;
    const dictionary=translated.value||{};
    for(const node of labels){
      const key=node.dataset.i18n,hasTranslation=!!dictionary[key];
      node.textContent=dictionary[key]||english.value?.[key]||englishMarkup[key];
      node.lang=hasTranslation?language:'en';
    }
    status.hidden=language==='en';
    status.textContent=dictionary['language.fallback']||'English is shown where translation is pending.';
    status.lang=dictionary['language.fallback']?language:'en';
  }
  select.addEventListener('change',()=>{
    try{localStorage.setItem('slgi:language',select.value)}catch(_){}
    apply(select.value);
  });
  try{
    const saved=localStorage.getItem('slgi:language');
    if(['en','si','ta'].includes(saved))select.value=saved;
  }catch(_){}
  apply(select.value);
})();
