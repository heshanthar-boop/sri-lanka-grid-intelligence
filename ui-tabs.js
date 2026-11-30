(function () {
  'use strict';
  const buttons = [...document.querySelectorAll('[data-tab]')];
  const panels = [...document.querySelectorAll('[data-panel]')];
  const aliases = {
    overview: ['today'], dispatch: ['explore'], compare: ['explore', 'explore-insights'],
    comparisons: ['explore', 'explore-insights'], renewables: ['my-plant', 'renewable-screening'],
    plant: ['my-plant'], 'plant-desk': ['my-plant'], data: ['about', 'method'],
    planning: ['about', 'grid-planning'], 'grid-planning': ['about', 'grid-planning'],
    calendar: ['today', 'calendar-panel'], 'calendar-panel': ['today', 'calendar-panel']
  };
  const sectionLinks = [...document.querySelectorAll('[data-section-link]')];
  let route = {};

  function resolve(id) {
    const key = id.replace(/^view-/, '');
    if (aliases[key]) return aliases[key];
    if (buttons.some(button => button.dataset.tab === key)) return [key];
    if (/^plan-(grid|bess|rooftop|ground)$/.test(id)) return ['about', id];
    const target = document.getElementById(id);
    const panel = target?.closest('[data-panel]');
    return panel ? [panel.dataset.panel, id] : ['today'];
  }

  function read() {
    const [id, query] = location.hash.slice(1).split('?');
    const [tab, section] = resolve(id);
    const params = new URLSearchParams(query);
    return {tab, section: params.get('section') || section, date: params.get('date'),
      period: params.get('period'), follow:params.get('follow')==='latest', sources: params.has('source') ? params.getAll('source').filter(Boolean) : null};
  }

  function hashFor(next = route) {
    const params = new URLSearchParams();
    if (next.date) params.set('date', next.date);
    if (next.follow) params.set('follow','latest');
    if (next.period && next.period !== 'day') params.set('period', next.period);
    if (next.sources) (next.sources.length ? next.sources : ['']).forEach(key => params.append('source', key));
    if (next.section) params.set('section', next.section);
    const query = params.toString();
    return '#view-' + next.tab + (query ? '?' + query : '');
  }

  function setContext(context, push = false) {
    route = {...route, ...context};
    updateSectionLinks();
    const hash = hashFor();
    if (location.hash !== hash) history[push ? 'pushState' : 'replaceState'](null, '', hash);
  }

  function updateSectionLinks() {
    const section = route.section === 'source-chips' ? 'grid-chart' : route.section || 'grid-chart';
    for (const link of sectionLinks) {
      if (link.dataset.sectionLink === section) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  function reveal(id, focus) {
    const planningRole = /^plan-(grid|bess|rooftop|ground)$/.test(id || '');
    const target = document.getElementById(planningRole ? 'grid-planning' : id);
    if (!target) return;
    if (planningRole) document.dispatchEvent(new CustomEvent('slgi:planrole', {detail: id.slice(5)}));
    let parent = target;
    while (parent) {
      if (parent.tagName === 'DETAILS') parent.open = true;
      parent = parent.parentElement;
    }
    if (id !== 'calendar-panel') target.scrollIntoView({block: 'start'});
    if (focus) (target.querySelector(':scope > summary') || target).focus({preventScroll: true});
  }

  function select(name, {navigate = false, focus = false, scroll = false} = {}) {
    const [tab, section] = resolve(name);
    for (const panel of panels) panel.hidden = panel.dataset.panel !== tab;
    for (const button of buttons) {
      const active = button.dataset.tab === tab;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      if (active && focus) button.focus({preventScroll: true});
    }
    document.body.dataset.activeTab = tab;
    if (navigate) setContext({tab, section}, true);
    if (scroll && !section) window.scrollTo(0, 0);
    if (section) requestAnimationFrame(() => reveal(section, focus));
    requestAnimationFrame(() => document.dispatchEvent(new CustomEvent('slgi:tabchange', {detail: {name: tab}})));
  }

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => select(button.dataset.tab, {navigate: true, scroll: true}));
    button.addEventListener('keydown', event => {
      const next = {ArrowRight: (index + 1) % buttons.length, ArrowLeft: (index + buttons.length - 1) % buttons.length,
        Home: 0, End: buttons.length - 1}[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(buttons[next].dataset.tab, {navigate: true, focus: true, scroll: true});
    });
  });

  document.addEventListener('click', event => {
    const control = event.target.closest('[data-open-tab]');
    const link = event.target.closest('a[href^="#"]');
    if (!control && !link) return;
    const id = control ? control.dataset.openTab : link.getAttribute('href').slice(1);
    if (!control && id.includes('?')) return;
    if (id === 'main-content') {
      event.preventDefault();
      document.getElementById(id).focus();
      return;
    }
    if (!control && !id.startsWith('view-') && !document.getElementById(id)?.closest('[data-panel]')) return;
    event.preventDefault();
    if (id === 'calendar') {
      document.getElementById('calendar-panel').open = true;
      document.querySelector('#calendar-panel > summary').focus();
      return;
    }
    select(id, {navigate: true, focus: true, scroll: true});
  });

  function restore() {
    route = read();
    updateSectionLinks();
    const restored = {...route};
    select(route.tab);
    if (route.section) requestAnimationFrame(() => reveal(restored.section, false));
    if (location.hash) setContext({});
    document.dispatchEvent(new CustomEvent('slgi:route', {detail: restored}));
  }

  let previousHash = location.hash;
  for (const type of ['hashchange', 'popstate']) addEventListener(type, () => {
    if (previousHash === location.hash && hashFor() === location.hash) return;
    restore();
    previousHash = location.hash;
  });

  window.SLGITabs = {select, setContext, getContext: () => ({...route})};
  restore();
})();
