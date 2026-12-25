/* 原型的目录与搜索仅操作静态数据，不连接正式后台。 */
(() => {
  const data = JSON.parse(document.getElementById('layout-data').textContent);
  const $ = id => document.getElementById(id);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let active = 0, child = 0;
  function closeMenu() {
    document.body.classList.remove('menu-open');
    $('scrim').hidden = true;
    $('mobile-menu').setAttribute('aria-expanded','false');
  }
  function sidebar() {
    $('categories').innerHTML = data.map((item,i) => `<button class="category-button ${i===active?'active':''}" data-category="${i}" aria-expanded="${i===active}" title="${escape(item.title)}"><img src="${escape(item.icon)}" alt=""><span>${escape(item.title)}</span><span class="chevron">${i===active?'⌃':'⌄'}</span></button>${i===active?`<div class="category-children">${item.nav.map((sub,j)=>`<button class="child-button ${child===j?'active':''}" data-child="${j}" ${child===j?'aria-current="page"':''}>${escape(sub.title)}</button>`).join('')}</div>`:''}`).join('');
    document.querySelectorAll('[data-category]').forEach(b=>b.onclick=()=>{active=Number(b.dataset.category);child=0;$('site-search').value='';sidebar();directory();closeMenu()});
    document.querySelectorAll('[data-child]').forEach(b=>b.onclick=()=>{child=Number(b.dataset.child);$('site-search').value='';sidebar();directory();closeMenu()});
  }
  function flatten(nodes) { return nodes.flatMap(n=>n.url?[n]:flatten(n.nav||[])); }
  function directory() {
    const query=$('site-search').value.trim().toLowerCase();
    const groups=query?[{title:'搜索结果',nav:flatten(data).filter(n=>(n.name+' '+n.desc).toLowerCase().includes(query))}]:data[active].nav[child].nav;
    $('directory-tabs').innerHTML=groups.map((g,i)=>`<button data-group="${i}" class="${i===0?'active':''}">${escape(g.title||'站点')}</button>`).join('');
    $('directory').innerHTML=groups.map((g,i)=>{const sites=flatten(g.nav||[g]);return `<div class="site-section" id="group-${i}"><h2 class="group-title">⌄ ${escape(g.title||'站点')} × ${sites.length}</h2><div class="site-grid">${sites.map(s=>`<article class="web-card"><a href="${escape(s.url)}" target="_blank" rel="noopener noreferrer"><div class="web-heading"><span class="web-icon" aria-hidden="true">${s.icon?`<img loading="lazy" src="${escape(s.icon)}" alt="" data-fallback="${escape(s.name.replace(/[\u200e\u200f\s]/g,'')[0])}">`:escape(s.name.replace(/[\u200e\u200f\s]/g,'')[0])}</span><strong>${escape(s.name)}</strong></div><p>${escape(s.desc||'打开站点，探索更多内容。')}</p></a><div class="web-footer">访问网站 ↗</div></article>`).join('')}</div>${!sites.length?'<p>没有找到匹配的站点</p>':''}</div>`}).join('');
    $('directory').querySelectorAll('img').forEach(img=>{img.onerror=()=>img.replaceWith(document.createTextNode(img.dataset.fallback))});
    document.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-group]').forEach(x=>x.classList.toggle('active',x===b));$('group-'+b.dataset.group).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})});
  }
  $('site-search').addEventListener('input',directory);
  document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('site-search').focus()}if(e.key==='Escape')closeMenu()});
  $('collapse').onclick=()=>{if(innerWidth<=768){closeMenu();return}document.body.classList.toggle('collapsed');const expanded=!document.body.classList.contains('collapsed');$('collapse').setAttribute('aria-expanded',String(expanded));$('collapse').setAttribute('aria-label',expanded?'收起侧栏':'展开侧栏')};
  $('mobile-menu').onclick=()=>{document.body.classList.add('menu-open');$('scrim').hidden=false;$('mobile-menu').setAttribute('aria-expanded','true')};
  $('scrim').onclick=closeMenu;
  function theme(dark) {
    document.documentElement.dataset.theme=dark?'dark':'light';
    document.querySelectorAll('.brand-horizontal,.brand-symbol').forEach(img=>img.src=`../public/brand/index/${img.classList.contains('brand-symbol')?'symbol':'horizontal'}-${dark?'dark':'light'}.svg`);
    $('theme').setAttribute('aria-label',dark?'切换浅色':'切换深色');
  }
  $('theme').onclick=()=>theme(document.documentElement.dataset.theme!=='dark');
  theme(matchMedia('(prefers-color-scheme: dark)').matches);
  sidebar();directory();
})();
