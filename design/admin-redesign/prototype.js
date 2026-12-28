'use strict'

// 独立原型：只使用本文件的虚构数据，不调用后台或外部模型。
const STORE_KEY = 'cmzt-admin-redesign-demo-v1'
const DEMO_PASSWORD = 'CMZT-demo'
const DEFAULT_MODEL = 'deepseek-chat'
const DEFAULT_PIN_ORDER = 100000
const PAGES = {
  directory: ['目录管理', '管理分类结构、网站信息和访客可见性。', 'folder'],
  pins: ['首页置顶', '为 Side 和 Shortcut 安排常用网站。', 'pin'],
  settings: ['站点设置', '配置默认主题，以及首页搜索和搜索引擎。', 'settings'],
  ai: ['AI 模型', '管理前台 AI 找站功能的模型与访问凭据。', 'spark'],
}
const LOGO = '../../public/brand/index/horizontal-light.svg'
const TAGS = { tool: '工具', docs: '文档', favorite: '收藏' }
const icons = {
  folder:
    '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  pin: '<path d="m15 4 5 5-3 1-3 4v3l-2 2-7-7 2-2h3l4-3zM9 15l-5 5"/>',
  settings:
    '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="white"/><circle cx="16" cy="12" r="2" fill="white"/><circle cx="10" cy="18" r="2" fill="white"/>',
  spark:
    '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  search: '<circle cx="10.7" cy="10.7" r="5.7"/><path d="m15 15 4.5 4.5"/>',
  refresh: '<path d="M20 8a8 8 0 1 0 0 8M20 3v5h-5"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  logout: '<path d="M10 4H5v16h5m3-4 4-4-4-4m-4 4h11"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
}
const icon = (name) =>
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`
const text = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (ch) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        ch
      ],
  )
const app = document.querySelector('#app')
const dialog = document.querySelector('#editor')
const toast = document.querySelector('#toast')

function seed() {
  const categories = [
    ['ai', 'AI 工具', null],
    ['assistant', '智能助手', 'ai'],
    ['chat', 'AI 会话', 'assistant'],
    ['agent', '智能体开发', 'assistant'],
    ['creative', '内容创作', 'ai'],
    ['image', '图像生成', 'creative'],
    ['write', '写作与改稿', 'creative'],
    ['research', '搜索与研究', 'ai'],
    ['papers', '资料检索', 'research'],
    ['tools', '实用工具', null],
    ['office', '办公效率', 'tools'],
    ['files', '文档工具', 'office'],
    ['dev', '开发资源', null],
    ['web', '前端开发', 'dev'],
    ['component', '组件与文档', 'web'],
    ['read', '阅读收藏', null],
    ['empty', '待整理', null],
  ].map(([id, name, parent]) => ({ id, name, parent, hidden: false }))
  categories.find((c) => c.id === 'creative').hidden = true
  const make = (id, name, parent, extra = {}) => ({
    id,
    name,
    parent,
    url: `https://${id}.example`,
    desc: '用于体验后台管理的示例站点。',
    icon: '',
    tags: [],
    hidden: false,
    side: false,
    shortcut: false,
    order: null,
    ...extra,
  })
  const names = [
    '小满助手',
    '纸飞机对话',
    '墨盒问答',
    '松果对话',
    '白榆助手',
    '回声会话',
    '漫游问答',
    '北岸助手',
    '山茶对话',
    '青岚助手',
    '灯塔问答',
    '雨巷会话',
    '拾光助手',
    '窗边问答',
    '梧桐对话',
    '苔原助手',
    '河谷问答',
    '潮汐会话',
  ]
  const sites = names.map((name, i) =>
    make(`chat-${i + 1}`, name, 'chat', {
      desc: i % 2 ? '用于对话、检索与整理笔记。' : '多轮对话和写作辅助。',
      hidden: i === 3,
      shortcut: i < 15,
      side: i < 3,
      order: i < 9 ? i + 1 : null,
      tags: i === 0 ? [{ id: 'favorite', url: '' }] : [],
    }),
  )
  sites.push(
    make('canvas', '蓝图画布', 'image', {
      side: true,
      shortcut: true,
      order: 1,
    }),
    make('chain', '风铃工作流', 'agent'),
    make('binder', '折页文档', 'files', { side: true }),
    make('atlas', '图谱文档', 'component'),
    make('catalog', '远山索引', 'papers'),
  )
  return {
    categories,
    sites,
    next: 1,
    dock: 7,
    settings: {
      title: 'CMZT 导航',
      desktop: 'Side',
      mobile: 'Current',
      search: true,
      engines: ['Google', '百度', 'Bing', 'GitHub', '知乎'].map((name, i) => ({
        name,
        enabled: i < 4,
      })),
    },
    ai: { enabled: false, model: DEFAULT_MODEL, keyConfigured: false },
  }
}
let storageAvailable = true
function load() {
  try {
    const saved = localStorage.getItem(STORE_KEY)
    if (saved) return JSON.parse(saved)
  } catch {
    storageAvailable = false
  }
  return seed()
}
let data = load()
function persist() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(data))
    storageAvailable = true
  } catch {
    storageAvailable = false
  }
}
let loggedIn = false
try {
  loggedIn = sessionStorage.getItem(`${STORE_KEY}-session`) === 'yes'
} catch {
  /* 不支持会话存储时仍能体验 */
}
function setSession(value) {
  loggedIn = value
  try {
    if (value) sessionStorage.setItem(`${STORE_KEY}-session`, 'yes')
    else sessionStorage.removeItem(`${STORE_KEY}-session`)
  } catch {
    /* 不持久化会话 */
  }
}
let selected = 'chat',
  expanded = new Set(['ai', 'assistant', 'creative'])
let query = { directory: '', pins: '' },
  pages = { directory: 1, pins: 1 },
  device = 'desktop'
let settingsDraft, dockDraft, toastTimer, dialogInvoker
const category = (id) => data.categories.find((x) => x.id === id)
const site = (id) => data.sites.find((x) => x.id === id)
const children = (id) => data.categories.filter((x) => x.parent === id)
function chain(id) {
  const result = []
  for (let item = category(id); item; item = category(item.parent))
    result.unshift(item)
  return result
}
const pathLabel = (id) =>
  chain(id)
    .map((x) => x.name)
    .join(' / ')
const visible = (item) =>
  !item.hidden && !chain(item.parent).some((x) => x.hidden)
const status = (item) =>
  item.hidden
    ? ['隐藏', 'warn']
    : visible(item)
      ? ['公开', 'ok']
      : ['随上级隐藏', 'warn']
function descendantIds(id) {
  return new Set(
    data.categories
      .filter((c) => chain(c.id).some((p) => p.id === id))
      .map((c) => c.id),
  )
}
function ensureSelection() {
  if (!category(selected)) selected = data.categories[0]?.id ?? null
  if (selected)
    chain(selected)
      .slice(0, -1)
      .forEach((c) => expanded.add(c.id))
}
const pageName = () =>
  Object.hasOwn(PAGES, location.hash.slice(1))
    ? location.hash.slice(1)
    : 'directory'
function notify(message) {
  clearTimeout(toastTimer)
  toast.textContent =
    message + (storageAvailable ? '' : '（浏览器未开放本地存储，刷新将还原。）')
  toastTimer = setTimeout(() => {
    toast.textContent = ''
  }, 4200)
}
function btn(
  label,
  action,
  { id = '', glyph = '', style = '', disabled = false, aria = '' } = {},
) {
  return `<button type="button" class="btn ${style}" data-action="${action}"${id ? ` data-id="${text(id)}"` : ''}${aria ? ` aria-label="${text(aria)}"` : ''}${disabled ? ' disabled' : ''}>${glyph ? icon(glyph) : ''}${label}</button>`
}
const pill = (label, style = '') =>
  `<span class="pill ${style}">${text(label)}</span>`
function demoBar() {
  return `<div class="demo-bar"><div class="shell-width row spread"><div class="demo-message">${icon('info')}<span><strong>交互原型</strong><span class="demo-detail"> · 示例数据，仅保存在此浏览器，不连接正式后台</span></span></div>${btn('重置演示', 'reset', { style: 'ghost' })}</div></div>`
}
function moduleLinks(current) {
  return `<nav class="module-links" aria-label="后台导航">${Object.entries(
    PAGES,
  )
    .map(
      ([key, [name, , glyph]]) =>
        `<a class="module-link" data-module="${key}" href="#${key}"${key === current ? ' aria-current="page"' : ''}>${icon(glyph)}${name}</a>`,
    )
    .join('')}</nav>`
}
function showModuleMenu() {
  openDialog(
    '后台菜单',
    `<div class="stack">${moduleLinks(pageName())}<div class="module-account">${btn('退出登录', 'logout', { glyph: 'logout', style: 'ghost' })}</div></div>`,
    { drawer: true },
  )
  dialog.classList.add('menu-drawer')
}
function render(focusHeading = false) {
  if (!loggedIn) {
    app.innerHTML = `${demoBar()}<main id="workspace" class="auth-layout" tabindex="-1"><section class="panel auth-card stack"><img src="${LOGO}" alt="CMZT"><div class="stack"><h1>管理后台</h1><p class="muted">登录以管理目录、首页置顶和站点设置。</p></div><form id="login-form" class="form-stack"><div class="field"><label for="login-password">管理员密码</label><input id="login-password" name="password" type="password" autocomplete="off" placeholder="输入演示密码" required></div><p id="login-error" class="error" role="alert"></p><button class="btn primary" type="submit">登录</button></form><div class="auth-hint row spread"><span>演示密码 <code>${DEMO_PASSWORD}</code></span>${btn('填入', 'fill-password', { style: 'ghost' })}</div><p class="small muted">此页面不是正式登录入口，请勿输入真实后台密码。</p></section></main>`
    if (focusHeading) document.querySelector('#login-password').focus()
    return
  }
  ensureSelection()
  const current = pageName(),
    [title, subtitle] = PAGES[current]
  app.innerHTML = `<div class="admin-layout"><aside class="module-sidebar" aria-label="后台菜单"><div class="brand"><img src="${LOGO}" alt="CMZT"><b>管理后台</b></div>${moduleLinks(current)}<div class="module-account">${btn('退出登录', 'logout', { glyph: 'logout', style: 'ghost' })}</div></aside><div class="admin-content"><header class="mobile-header"><div class="shell-width row spread"><div class="brand"><img src="${LOGO}" alt="CMZT"><b>管理后台</b></div>${btn('菜单', 'show-menu', { glyph: 'menu', aria: '打开后台菜单' })}</div></header>${demoBar()}<main class="shell-width workspace" id="workspace" tabindex="-1"><div class="heading row spread"><div><h1 tabindex="-1">${title}</h1><p class="muted">${subtitle}</p></div>${btn('<span class="reload-label">重新加载</span>', 'reload', { glyph: 'refresh', aria: '重新加载' })}</div>${{ directory: directoryView, pins: pinsView, settings: settingsView, ai: aiView }[current]()}</main></div></div>`
  if (focusHeading) document.querySelector('h1').focus({ preventScroll: true })
}
function treeMarkup(parent = null) {
  return `<ul>${children(parent)
    .map((c) => {
      const has = children(c.id).length > 0,
        open = expanded.has(c.id),
        active = selected === c.id
      return `<li><div class="tree-item${active ? ' active' : ''}">${has ? `<button class="twisty" type="button" data-action="toggle" data-id="${c.id}" aria-label="${open ? '收起' : '展开'} ${text(c.name)}" aria-expanded="${open}">${icon('chevron')}</button>` : '<span class="twisty" aria-hidden="true"></span>'}<button type="button" class="tree-select" data-action="select" data-id="${c.id}"${active ? ' aria-current="true"' : ''}>${icon('folder')}<span>${text(c.name)}</span>${!visible(c) ? '<small>隐藏</small>' : ''}</button></div>${has && open ? treeMarkup(c.id) : ''}</li>`
    })
    .join('')}</ul>`
}
const empty = (title, message) =>
  `<div class="empty"><h3>${title}</h3><p>${message}</p></div>`
function searchBox(kind, placeholder) {
  return `<label class="search">${icon('search')}<input type="search" id="${kind}-search" data-search="${kind}" value="${text(query[kind])}" placeholder="${placeholder}" aria-label="${placeholder}"></label>`
}
function directoryView() {
  const c = category(selected),
    path = chain(selected),
    depth = path.length
  return `<div class="directory"><aside class="panel tree-panel" aria-label="分类树"><div class="panel-head row spread"><h2>分类</h2>${btn('一级分类', 'create-cat', { glyph: 'plus' })}</div><div class="tree">${data.categories.length ? treeMarkup() : '<p class="muted">暂无分类</p>'}</div></aside><section class="panel" aria-label="网站列表"><div class="panel-head row spread category-header"><div class="category-meta"><nav aria-label="当前分类路径" class="crumbs"><span>目录</span>${path.map((x, i) => `<span aria-hidden="true">/</span>${i === path.length - 1 ? `<span aria-current="page">${text(x.name)}</span>` : `<button type="button" data-action="select" data-id="${x.id}">${text(x.name)}</button>`}`).join('')}</nav><div class="category-name"><h2>${text(c?.name ?? '尚未选择分类')}</h2>${c ? pill(...status(c)) : ''}</div></div><div class="actions">${btn('选择分类', 'show-tree', { style: 'tree-mobile', glyph: 'folder' })}${c ? (depth < 3 ? btn('新增子分类', 'create-cat', { id: c.id, style: 'primary', glyph: 'plus' }) : btn('新增网站', 'create-site', { id: c.id, style: 'primary', glyph: 'plus' })) + btn('编辑分类', 'edit-cat', { id: c.id }) + btn(icon('more'), 'cat-actions', { id: c.id, style: 'icon-only ghost', aria: '更多分类操作' }) : btn('新增一级分类', 'create-cat', { glyph: 'plus', style: 'primary' })}</div></div><div class="toolbar row spread"><div class="list-subtitle" id="directory-result-title">${query.directory.trim() ? '全站搜索结果' : '直属网站'}</div>${searchBox('directory', '搜索名称、网址或分类')}</div><div id="directory-results" aria-labelledby="directory-result-title">${directoryResults()}</div></section></div>`
}
function matchSite(item, q, includeDescription = false) {
  return [
    item.name,
    item.url,
    pathLabel(item.parent),
    includeDescription ? item.desc : '',
  ].some((value) => value.toLowerCase().includes(q))
}
function siteCell(item, showPath) {
  const host = item.url.replace(/^https?:\/\//, '')
  return `<div class="site"><span class="site-token" aria-hidden="true">${text(Array.from(item.name)[0] ?? '·')}</span><div class="site-copy"><strong>${text(item.name)}</strong><small title="${text(item.url)}">${text(host)}</small>${showPath ? `<small title="${text(pathLabel(item.parent))}">${text(pathLabel(item.parent))}</small>` : ''}</div></div>`
}
function paged(kind, items, size) {
  const total = Math.max(1, Math.ceil(items.length / size)),
    p = (pages[kind] = Math.max(1, Math.min(total, pages[kind])))
  const start = (p - 1) * size
  return {
    items: items.slice(start, start + size),
    footer: `<div class="footer row spread"><span class="muted small">共 ${items.length} 条${items.length ? ` · 显示 ${start + 1}–${Math.min(start + size, items.length)} 条` : ''}</span><div class="actions" aria-label="分页">${btn('上一页', 'prev', { id: kind, disabled: p <= 1 })}<span class="small">${p} / ${total}</span>${btn('下一页', 'next', { id: kind, disabled: p >= total })}</div></div>`,
  }
}
function directoryResults() {
  const q = query.directory.trim().toLowerCase()
  const rows = data.sites.filter((x) =>
      q ? matchSite(x, q, true) : x.parent === selected,
    ),
    use = paged('directory', rows, 15)
  if (!rows.length)
    return q
      ? empty('没有匹配的网站', '换一个关键词，或清空搜索查看当前分类。')
      : empty(
          '当前分类没有直属网站',
          chain(selected).length < 3
            ? '可继续选择子分类，网站按现有规则添加到三级分类。'
            : '点击「新增网站」，把第一个站点加入该分类。',
        )
  return `<table class="table" aria-label="网站列表"><thead><tr><th>网站</th><th class="status-col">可见状态</th><th class="op-col">操作</th></tr></thead><tbody>${use.items.map((x) => `<tr><td>${siteCell(x, !!q)}</td><td>${pill(...status(x))}</td><td><div class="table-actions">${btn('编辑', 'edit-site', { id: x.id, style: 'ghost', aria: `编辑 ${x.name}` })}${btn(icon('more'), 'site-actions', { id: x.id, style: 'icon-only ghost', aria: `更多 ${x.name} 操作` })}</div></td></tr>`).join('')}</tbody></table>${use.footer}`
}
const orderByPin = (a, b) =>
  (a.order ?? DEFAULT_PIN_ORDER) - (b.order ?? DEFAULT_PIN_ORDER)
function positions() {
  const ordered = []
  function walk(parent) {
    children(parent).forEach((c) => {
      ordered.push(...data.sites.filter((x) => x.parent === c.id && visible(x)))
      walk(c.id)
    })
  }
  walk(null)
  return {
    side: ordered
      .filter((x) => x.side)
      .slice(0, 10000)
      .sort(orderByPin),
    shortcut: ordered
      .filter((x) => x.shortcut)
      .slice(0, 111)
      .sort(orderByPin),
  }
}
function positionsLabel(x, pos) {
  if (!x.side && !x.shortcut) return pill('未置顶')
  if (!visible(x))
    return `<div class="pills">${x.side ? pill('Side') : ''}${x.shortcut ? pill('Shortcut') : ''}${pill('访客不可见', 'warn')}</div>`
  const a = pos.side.indexOf(x) + 1,
    b = pos.shortcut.indexOf(x) + 1
  return `<div class="stack" style="gap:4px">${x.side ? `<div>${pill(a ? `Side · 第 ${a} 位` : 'Side · 超出展示上限', 'info')}</div>` : ''}${x.shortcut ? `<div class="small"><strong>Shortcut${b ? ` · 第 ${b} 位` : ' · 超出展示上限'}</strong>${b ? `<br>桌面：${b <= data.dock ? 'Dock' : '大图标'} · 手机：${b <= 5 ? 'Dock' : '大图标'}` : ''}</div>` : ''}</div>`
}
function pinsResults() {
  const q = query.pins.trim().toLowerCase(),
    pos = positions()
  const rows = data.sites
      .filter((x) => (q ? matchSite(x, q) : x.side || x.shortcut))
      .sort(orderByPin),
    use = paged('pins', rows, 12)
  if (!rows.length)
    return q
      ? empty('没有匹配的网站', '换一个网站名、网址或分类再试。')
      : empty('暂无置顶网站', '在搜索框查找任意目录网站后即可添加。')
  return `<table class="table" aria-label="置顶网站"><thead><tr><th>网站</th><th class="pos-col">访客展示位置</th><th class="order-col">顺序</th><th class="op-col">操作</th></tr></thead><tbody>${use.items.map((x) => `<tr><td>${siteCell(x, true)}</td><td>${positionsLabel(x, pos)}</td><td class="pin-order muted small">${x.order ?? '默认'}</td><td>${btn(x.side || x.shortcut ? '编辑置顶' : '设为置顶', 'edit-pin', { id: x.id, style: 'ghost', aria: `${x.side || x.shortcut ? '编辑置顶' : '设为置顶'} ${x.name}` })}</td></tr>`).join('')}</tbody></table>${use.footer}`
}
function pinPreview() {
  const shortcut = positions().shortcut,
    limit = device === 'desktop' ? data.dock : 5
  return `<div class="stack"><div class="segmented" aria-label="Shortcut 预览设备"><button type="button" data-action="device" data-id="desktop" aria-pressed="${device === 'desktop'}">桌面</button><button type="button" data-action="device" data-id="mobile" aria-pressed="${device === 'mobile'}">手机</button></div><p class="small muted">Dock ${Math.min(limit, shortcut.length)} 个 · 大图标 ${Math.max(0, shortcut.length - limit)} 个</p>${shortcut.length ? `<ol class="preview-list" aria-label="Shortcut 预览列表" tabindex="0">${shortcut.map((x, i) => `<li><span class="wrap">${i + 1}. ${text(x.name)}</span>${pill(i < limit ? 'Dock' : '大图标', i < limit ? 'info' : '')}</li>`).join('')}</ol>` : '<p class="muted">没有可展示的 Shortcut 站点。</p>'}</div>`
}
function pinsView() {
  dockDraft ??= data.dock
  return `<div class="pin-layout"><section class="panel"><div class="panel-head"><h2 id="pin-result-title">${query.pins.trim() ? '搜索结果' : '已置顶的网站'}</h2><p class="muted small">一个网站可同时出现在两个主题。隐藏网站不会显示在前台。</p></div><div class="toolbar">${searchBox('pins', '搜索目录网站并添加置顶')}</div><div id="pins-results" aria-labelledby="pin-result-title">${pinsResults()}</div></section><aside class="panel pin-preview"><div class="panel-head"><h2>Shortcut 展示预览</h2><p class="small muted">按保存后的置顶设置预览</p></div><div class="body stack"><form id="dock-form" class="stack"><div class="field"><label for="dock-count">桌面 Dock 数量</label><input name="dock" id="dock-count" type="number" min="0" max="20" step="1" required value="${text(dockDraft)}" aria-describedby="dock-help"><p class="small muted" id="dock-help">0–20，0 表示不显示桌面 Dock。手机固定前 5 个。</p></div><button class="btn" type="submit">保存 Dock 设置</button></form><div id="pin-preview">${pinPreview()}</div></div></aside></div>`
}
const checked = (value) => (value ? ' checked' : '')
const option = (value, label, current) =>
  `<option value="${text(value)}"${value === current ? ' selected' : ''}>${text(label)}</option>`
function settingsView() {
  const d = (settingsDraft ??= structuredClone(data.settings))
  return `<form id="settings-form" class="panel form-page"><div class="panel-head"><h2>常规设置</h2><p class="small muted">保存后应用到演示配置；不更改真实站点。</p></div><section class="body form-section form-stack" aria-labelledby="appearance-title"><h3 id="appearance-title">站点外观</h3><div class="field"><label for="site-title">站点名称</label><input id="site-title" name="title" value="${text(d.title)}" required maxlength="120"></div><div class="fields"><div class="field"><label for="desktop-theme">桌面默认主题</label><select id="desktop-theme" name="desktop">${['Side', 'Shortcut'].map((x) => option(x, x, d.desktop)).join('')}</select></div><div class="field"><label for="mobile-theme">手机默认主题</label><select id="mobile-theme" name="mobile">${['Current', 'Side', 'Shortcut'].map((x) => option(x, x === 'Current' ? '沿用桌面主题' : x, d.mobile)).join('')}</select></div></div></section><section class="body form-section form-stack" aria-labelledby="search-title"><h3 id="search-title">首页搜索</h3><label class="check"><input type="checkbox" name="search"${checked(d.search)}>显示首页搜索框</label><div class="stack"><div class="label">搜索引擎顺序</div><ul class="engine-list" aria-label="搜索引擎顺序">${d.engines.map((e, i) => `<li class="row spread"><label class="check"><input type="checkbox" name="engine-${i}"${checked(e.enabled)}>${text(e.name)}</label><div class="actions">${btn('上移', 'engine-up', { id: String(i), disabled: i === 0, aria: `上移 ${e.name}` })}${btn('下移', 'engine-down', { id: String(i), disabled: i === d.engines.length - 1, aria: `下移 ${e.name}` })}</div></li>`).join('')}</ul></div></section><div class="footer row spread"><span id="settings-status" class="small muted" role="status"></span><div class="actions">${btn('撤销修改', 'discard-settings')}<button class="btn primary" type="submit">保存设置</button></div></div></form>`
}
function readSettings() {
  const fd = new FormData(document.querySelector('#settings-form'))
  for (const k of ['title', 'desktop', 'mobile']) settingsDraft[k] = fd.get(k)
  settingsDraft.search = fd.has('search')
  settingsDraft.engines.forEach((e, i) => {
    e.enabled = fd.has(`engine-${i}`)
  })
}
function updateSettingsStatus() {
  const out = document.querySelector('#settings-status')
  if (out)
    out.textContent =
      JSON.stringify(settingsDraft) === JSON.stringify(data.settings)
        ? '已保存 · 无待保存修改'
        : '有未保存的修改'
}
function aiView() {
  const { enabled, model, keyConfigured } = data.ai
  return `<form id="ai-form" class="panel form-page"><div class="panel-head row spread"><div><h2>DeepSeek 配置</h2><p class="small muted">管理前台 AI 找站</p></div>${pill(enabled ? '已启用' : '已停用', enabled ? 'ok' : '')}</div><div class="body form-stack"><p class="note">正式站点开启后，访客主动提交的问题会发送至 DeepSeek，可能产生费用。此原型不会发送请求。</p><label class="check"><input name="enabled" type="checkbox"${checked(enabled)}>启用前台 AI 找站</label><div class="field"><label for="ai-model">模型 ID</label><input name="model" id="ai-model" required maxlength="120" value="${text(model)}"></div><div class="field"><div class="row spread"><label class="label" for="ai-key">API Key</label>${pill(keyConfigured ? '已配置演示 Key' : '未配置', keyConfigured ? 'ok' : '')}</div><input name="key" id="ai-key" type="password" autocomplete="off" placeholder="${keyConfigured ? '留空保留原模拟 Key' : '请输入模拟 Key'}" aria-describedby="key-hint"><p id="key-hint" class="muted small">使用 <code>demo-key</code> 可体验成功结果，其他输入体验失败。请勿填写真实 Key。</p></div><p id="ai-feedback" role="status" class="feedback"></p></div><div class="footer actions form-actions"><button class="btn primary" type="submit">保存配置</button>${btn('测试连接', 'test-ai')}${keyConfigured ? btn('清除 Key', 'clear-ai', { style: 'danger ghost' }) : ''}</div></form>`
}
function aiFeedback(message, fail = false) {
  const el = document.querySelector('#ai-feedback')
  el.classList.toggle('fail', fail)
  el.textContent = message
}
function simulateAi(save) {
  const form = document.querySelector('#ai-form')
  if (!form.reportValidity()) return
  const fd = new FormData(form),
    key = String(fd.get('key')).trim(),
    model = String(fd.get('model')).trim(),
    validKey = key ? key === 'demo-key' : data.ai.keyConfigured
  if (!model) return aiFeedback('请输入模型 ID。', true)
  if (!save)
    return validKey && ['deepseek-chat', 'deepseek-reasoner'].includes(model)
      ? aiFeedback(
          '模拟测试通过：Key 可用，且模型 ID 存在。未保存，未生成回答。',
        )
      : aiFeedback(
          '模拟测试失败：使用 demo-key 和 deepseek-chat（或 deepseek-reasoner）重试。',
          true,
        )
  if (key && !validKey)
    return aiFeedback('只接受示例 Key：demo-key。未保存输入内容。', true)
  if (fd.has('enabled') && !validKey)
    return aiFeedback('启用前请先配置模拟 Key。', true)
  // 只保存「已配置」状态，从不保存输入的 Key 字符串。
  data.ai = { enabled: fd.has('enabled'), model, keyConfigured: validKey }
  persist()
  render()
  aiFeedback('演示配置已保存，未连接真实服务。')
}

let dialogCommit = null
function openDialog(
  title,
  body,
  { drawer = false, submit = '', danger = false, commit = null } = {},
) {
  if (!dialog.open) dialogInvoker = document.activeElement
  dialog.className = drawer ? 'drawer' : ''
  dialogCommit = commit
  dialog.innerHTML = `<div class="dialog-head row spread"><h2 id="dialog-title" tabindex="-1">${text(title)}</h2>${btn(icon('close'), 'close', { style: 'icon-only ghost', aria: '关闭' })}</div><div class="dialog-body">${body}</div><div class="dialog-foot actions">${btn(submit ? '取消' : '关闭', 'close')}${submit ? `<button type="submit" form="dialog-form" class="btn ${danger ? 'danger solid' : 'primary'}">${submit}</button>` : ''}</div>`
  if (!dialog.open) dialog.showModal()
  dialog
    .querySelector('input:not([type=checkbox]), select, #dialog-title')
    .focus()
}
function errorInDialog(message) {
  dialog.querySelector('.error').textContent = message
}
function confirmAction(title, message, submit, action, style = true) {
  openDialog(
    title,
    `<form id="dialog-form" class="stack"><p class="wrap">${text(message)}</p><p class="error" role="alert"></p></form>`,
    { submit, danger: style, commit: action },
  )
}
function finish(message) {
  dialog.close()
  persist()
  render()
  notify(message)
}
function tagLine(tag) {
  return `<div class="tag-row" data-tag="${tag.id}"><label>${TAGS[tag.id]}</label><input type="url" placeholder="可选链接" aria-label="${TAGS[tag.id]}链接" value="${text(tag.url)}">${btn('移除', 'remove-tag', { style: 'ghost', aria: `移除标签 ${TAGS[tag.id]}` })}</div>`
}
function editEntry(kind, id, creating) {
  const isSite = kind === 'site',
    source = creating ? null : isSite ? site(id) : category(id),
    label = isSite ? '网站' : '分类'
  const original = source ?? {
    name: '',
    url: '',
    desc: '',
    icon: '',
    hidden: false,
    tags: [],
  }
  const parent = creating ? id || null : source.parent
  const fields = isSite
    ? `<div class="field"><label for="entry-url">网址</label><input id="entry-url" name="url" type="url" required placeholder="https://example.com" value="${text(original.url)}"></div><div class="field"><label for="entry-desc">描述</label><textarea id="entry-desc" name="desc" rows="3">${text(original.desc)}</textarea></div><div class="field"><label for="entry-icon">图标地址</label><input id="entry-icon" name="icon" placeholder="可选" value="${text(original.icon)}"></div><fieldset class="tag-field"><legend>标签</legend><div id="tag-rows">${original.tags.map(tagLine).join('')}</div><div class="tag-add"><select id="tag-picker" aria-label="选择标签"><option value="">选择标签</option>${Object.entries(
        TAGS,
      )
        .map(([id, name]) => option(id, name, ''))
        .join('')}</select>${btn('添加标签', 'add-tag')}</div></fieldset>`
    : ''
  openDialog(
    `${creating ? '新增' : '编辑'}${label}`,
    `<form class="form-stack" id="dialog-form"><p class="small muted wrap">${text(pathLabel(parent) || '根目录')}</p><div class="field"><label for="entry-name">${label}名称</label><input id="entry-name" name="name" required maxlength="${isSite ? 200 : 120}" value="${text(original.name)}"></div>${fields}<label class="check"><input type="checkbox" name="hidden"${checked(original.hidden)}>对访客隐藏</label><p class="error" role="alert"></p></form>`,
    {
      drawer: true,
      submit: '保存',
      commit: (fd) => {
        const name = String(fd.get('name')).trim()
        if (!name) return errorInDialog('名称不能为空。')
        if (
          creating &&
          (isSite ? chain(parent).length !== 3 : chain(parent).length >= 3)
        )
          return errorInDialog('该位置不符合当前目录层级要求。')
        const values = { name, hidden: fd.has('hidden') }
        if (isSite) {
          const url = String(fd.get('url')).trim()
          if (!/^https?:\/\//i.test(url))
            return errorInDialog('请输入以 http:// 或 https:// 开头的网址。')
          Object.assign(values, {
            url,
            desc: fd.get('desc').trim(),
            icon: fd.get('icon').trim(),
            tags: [...dialog.querySelectorAll('[data-tag]')].map((el) => ({
              id: el.dataset.tag,
              url: el.querySelector('input').value.trim(),
            })),
          })
        }
        if (creating) {
          const entry = { id: `demo-${data.next++}`, parent, ...values }
          if (isSite) {
            data.sites.push({
              ...entry,
              side: false,
              shortcut: false,
              order: null,
            })
            selected = parent
          } else {
            data.categories.push(entry)
            selected = entry.id
          }
          query.directory = ''
          pages.directory = 1
        } else Object.assign(source, values)
        finish(`${label}已${creating ? '新增' : '保存'}`)
      },
    },
  )
}
function legalTargets(item, isSite) {
  if (isSite)
    return data.categories.filter(
      (c) => c.id !== item.parent && chain(c.id).length === 3,
    )
  const ids = descendantIds(item.id),
    depth = chain(item.id).length
  const height = Math.max(...[...ids].map((id) => chain(id).length - depth + 1))
  const hasSites = data.sites.some((x) => ids.has(x.parent))
  return [{ id: null, name: '根目录' }, ...data.categories].filter(
    (c) =>
      c.id !== item.parent &&
      !ids.has(c.id) &&
      (hasSites
        ? chain(c.id).length === depth - 1
        : chain(c.id).length + height <= 3),
  )
}
function editMove(item, isSite) {
  const choices = legalTargets(item, isSite)
  if (!choices.length)
    return openDialog(
      '暂无可移动的位置',
      '<p class="muted">没有符合层级规则的其他分类。</p>',
    )
  openDialog(
    `移动${isSite ? '网站' : '分类'}`,
    `<form class="form-stack" id="dialog-form"><p class="muted wrap">${text(item.name)} · ${text(pathLabel(item.parent) || '根目录')}</p><div class="field"><label for="target">目标位置</label><select id="target" name="target" required><option value="">请选择目标位置</option>${choices.map((c) => option(c.id ?? 'root', pathLabel(c.id) || '根目录', '')).join('')}</select></div><p class="error" role="alert"></p></form>`,
    {
      drawer: true,
      submit: '确认移动',
      commit: (fd) => {
        const target = fd.get('target') === 'root' ? null : fd.get('target')
        if (!legalTargets(item, isSite).some((c) => c.id === target))
          return errorInDialog('目标位置不可用。')
        const list = isSite ? data.sites : data.categories
        list.splice(list.indexOf(item), 1)
        item.parent = target
        list.push(item)
        selected = isSite ? target : item.id
        query.directory = ''
        pages.directory = 1
        finish('已移动到新位置')
      },
    },
  )
}
function reorder(item, isSite, delta) {
  const list = isSite ? data.sites : data.categories,
    siblings = list.filter((x) => x.parent === item.parent),
    other = siblings[siblings.indexOf(item) + delta]
  if (!other) return
  const a = list.indexOf(item),
    b = list.indexOf(other)
  ;[list[a], list[b]] = [list[b], list[a]]
  finish(delta < 0 ? '已上移' : '已下移')
}
function removeEntry(item, isSite) {
  const ids = isSite ? null : descendantIds(item.id),
    count = isSite ? 0 : data.sites.filter((x) => ids.has(x.parent)).length
  confirmAction(
    `删除${isSite ? '网站' : '分类'}`,
    isSite
      ? `将删除「${item.name}」，同时移除该网站的置顶配置。`
      : `将删除「${item.name}」和其中的 ${ids.size - 1} 个子分类、${count} 个网站。`,
    '确认删除',
    () => {
      if (isSite) data.sites = data.sites.filter((x) => x !== item)
      else {
        data.categories = data.categories.filter((c) => !ids.has(c.id))
        data.sites = data.sites.filter((x) => !ids.has(x.parent))
        if (ids.has(selected)) selected = item.parent
      }
      finish('已删除')
    },
  )
}
function more(item, isSite) {
  const items = (isSite ? data.sites : data.categories).filter(
      (x) => x.parent === item.parent,
    ),
    n = items.indexOf(item),
    prefix = isSite ? 'site' : 'cat'
  const actions = [
    ['移动', `${prefix}-move`, !legalTargets(item, isSite).length],
    ['上移', `${prefix}-up`, n === 0],
    ['下移', `${prefix}-down`, n === items.length - 1],
    ['删除', `${prefix}-delete`, false, 'danger'],
  ]
  openDialog(
    `${item.name} · 更多操作`,
    `<div class="stack action-list">${actions.map(([label, action, disabled, style]) => btn(label, action, { id: item.id, style, disabled })).join('')}</div>`,
  )
}
function editPin(item) {
  openDialog(
    '编辑首页置顶',
    `<form class="form-stack" id="dialog-form"><div class="wrap"><strong>${text(item.name)}</strong><p class="muted small">${text(pathLabel(item.parent))}</p></div>${visible(item) ? '' : '<p class="note">该网站目前对访客隐藏，可保存置顶，但不会在前台展示。</p>'}<fieldset class="tag-field"><legend>置顶主题</legend><label class="check"><input type="checkbox" name="side"${checked(item.side)}>Side · 快捷图标</label><label class="check"><input type="checkbox" name="shortcut"${checked(item.shortcut)}>Shortcut · Dock 或大图标</label><p class="small muted">两项都不选即取消置顶，不会删除网站。</p></fieldset><div class="field"><label for="pin-order">置顶顺序</label><input type="number" step="1" id="pin-order" name="order" placeholder="留空使用默认顺序" value="${text(item.order ?? '')}"><p class="small muted">两个主题共用，数字越小越靠前，可用负数。</p></div><p class="error" role="alert"></p></form>`,
    {
      drawer: true,
      submit: '保存置顶',
      commit: (fd) => {
        const order = fd.get('order') === '' ? null : Number(fd.get('order'))
        if (order !== null && !Number.isSafeInteger(order))
          return errorInDialog('顺序必须是有效整数。')
        Object.assign(item, {
          order,
          side: fd.has('side'),
          shortcut: fd.has('shortcut'),
        })
        finish(item.side || item.shortcut ? '置顶设置已保存' : '已取消置顶')
      },
    },
  )
}
function showTree() {
  openDialog(
    '选择分类',
    `<div class="stack"><div>${btn('新增一级分类', 'create-cat', { glyph: 'plus' })}</div><div class="tree" id="dialog-tree">${treeMarkup()}</div></div>`,
    { drawer: true },
  )
}
function refreshResults(kind) {
  const el = document.querySelector(`#${kind}-results`)
  if (!el) return
  if (kind === 'directory') {
    document.querySelector('#directory-result-title').textContent =
      query.directory.trim() ? '全站搜索结果' : '直属网站'
    el.innerHTML = directoryResults()
  } else {
    document.querySelector('#pin-result-title').textContent = query.pins.trim()
      ? '搜索结果'
      : '已置顶的网站'
    el.innerHTML = pinsResults()
  }
}
function refocus(action, id, within = document) {
  const match = [...within.querySelectorAll('[data-action]')].find(
    (el) =>
      el.dataset.action === action &&
      (el.dataset.id ?? '') === id &&
      !el.disabled &&
      el.getClientRects().length,
  )
  match?.focus({ preventScroll: true })
  return !!match
}
function resetDemo() {
  confirmAction(
    '重置演示数据',
    '演示中保存的分类、网站、置顶和设置将还原。不会影响正式站点。',
    '确认重置',
    () => {
      data = seed()
      selected = 'chat'
      expanded = new Set(['ai', 'assistant', 'creative'])
      query = { directory: '', pins: '' }
      pages = { directory: 1, pins: 1 }
      device = 'desktop'
      settingsDraft = undefined
      dockDraft = undefined
      try {
        localStorage.removeItem(STORE_KEY)
        storageAvailable = true
      } catch {
        storageAvailable = false
      }
      dialog.close()
      render()
      notify('演示数据已重置')
    },
    false,
  )
}
function reloadView() {
  const reload = () => {
    dialog.close()
    settingsDraft = undefined
    dockDraft = undefined
    render()
    notify('已重新加载保存的演示数据')
  }
  const form = document.querySelector('#ai-form'),
    values = form ? new FormData(form) : null
  const dirty =
    (settingsDraft &&
      JSON.stringify(settingsDraft) !== JSON.stringify(data.settings)) ||
    (pageName() === 'pins' && String(dockDraft) !== String(data.dock)) ||
    (values &&
      (values.get('key') ||
        values.get('model') !== data.ai.model ||
        values.has('enabled') !== data.ai.enabled))
  if (dirty)
    confirmAction(
      '重新加载？',
      '当前未保存的修改会丢失。',
      '重新加载',
      reload,
      false,
    )
  else reload()
}
document.querySelector('.skip').addEventListener('click', (event) => {
  event.preventDefault()
  document.querySelector('#workspace').focus()
})
dialog.addEventListener('close', () => {
  if (dialog.open) return
  const old = dialogInvoker
  dialogInvoker = null
  dialogCommit = null
  if (old?.isConnected) old.focus({ preventScroll: true })
  else if (
    old?.dataset.action &&
    refocus(old.dataset.action, old.dataset.id ?? '')
  )
    return
  else document.querySelector('h1')?.focus({ preventScroll: true })
})
window.addEventListener('hashchange', () => {
  if (dialog.open) {
    dialogInvoker = null
    dialog.close()
  }
  settingsDraft = undefined
  dockDraft = undefined
  render(true)
  updateSettingsStatus()
})
document.addEventListener('input', ({ target }) => {
  const kind = target.dataset.search
  if (kind) {
    query[kind] = target.value
    pages[kind] = 1
    refreshResults(kind)
  } else if (target.closest('#settings-form')) {
    readSettings()
    updateSettingsStatus()
  } else if (target.id === 'dock-count') dockDraft = target.value
  else if (target.closest('#login-form'))
    document.querySelector('#login-error').textContent = ''
  else if (target.closest('#ai-form')) aiFeedback('')
})
document.addEventListener('submit', (event) => {
  event.preventDefault()
  const { id } = event.target,
    fd = new FormData(event.target)
  if (id === 'dialog-form') return dialogCommit?.(fd)
  if (id === 'login-form') {
    if (fd.get('password') !== DEMO_PASSWORD) {
      document.querySelector('#login-error').textContent =
        '演示密码不正确，请使用 CMZT-demo。'
      return
    }
    setSession(true)
    if (location.hash !== '#directory') location.hash = 'directory'
    else render(true)
    return
  }
  if (!loggedIn) return
  if (id === 'dock-form') {
    const count = Number(fd.get('dock'))
    if (
      fd.get('dock') === '' ||
      !Number.isInteger(count) ||
      count < 0 ||
      count > 20
    )
      return
    data.dock = count
    dockDraft = count
    persist()
    render()
    notify('Dock 设置已保存')
    document.querySelector('#dock-count').focus()
  } else if (id === 'settings-form') {
    readSettings()
    settingsDraft.title = settingsDraft.title.trim()
    if (!settingsDraft.title) {
      notify('站点名称不能为空。')
      return document.querySelector('#site-title').focus()
    }
    data.settings = structuredClone(settingsDraft)
    persist()
    render()
    updateSettingsStatus()
    notify('站点设置已保存')
    document.querySelector('#settings-form [type=submit]').focus()
  } else if (id === 'ai-form') simulateAi(true)
})
document.addEventListener('click', (event) => {
  const moduleLink = event.target.closest('a[data-module]')
  if (
    moduleLink &&
    dialog.contains(moduleLink) &&
    moduleLink.dataset.module === pageName()
  ) {
    event.preventDefault()
    dialog.close()
    return
  }
  const button = event.target.closest('button[data-action]')
  if (!button || button.disabled) return
  const { action, id = '' } = button.dataset
  if (action === 'reset') return resetDemo()
  if (action === 'close') return dialog.close()
  if (action === 'fill-password') {
    const input = document.querySelector('#login-password')
    input.value = DEMO_PASSWORD
    document.querySelector('#login-error').textContent = ''
    input.focus()
    return
  }
  if (!loggedIn) return
  if (action === 'logout') {
    if (dialog.open) dialog.close()
    setSession(false)
    settingsDraft = undefined
    dockDraft = undefined
    history.replaceState(null, '', location.pathname + location.search)
    return render(true)
  }
  if (action === 'reload') return reloadView()
  if (action === 'show-menu') return showModuleMenu()
  if (action === 'show-tree') return showTree()
  if (action === 'toggle') {
    if (expanded.has(id)) expanded.delete(id)
    else expanded.add(id)
    const tree = dialog.open
      ? dialog.querySelector('#dialog-tree')
      : document.querySelector('.tree-panel .tree')
    tree.innerHTML = treeMarkup()
    refocus(action, id, tree)
    return
  }
  if (action === 'select') {
    selected = id
    query.directory = ''
    pages.directory = 1
    if (dialog.open) {
      dialog.close()
      render(true)
    } else {
      render()
      refocus('select', id)
    }
    return
  }
  if (action === 'prev' || action === 'next') {
    pages[id] += action === 'prev' ? -1 : 1
    refreshResults(id)
    if (!refocus(action, id)) refocus(action === 'prev' ? 'next' : 'prev', id)
    return
  }
  if (action === 'device') {
    device = id
    document.querySelector('#pin-preview').innerHTML = pinPreview()
    refocus(action, id)
    return
  }
  if (action === 'engine-up' || action === 'engine-down') {
    readSettings()
    const i = Number(id),
      j = i + (action === 'engine-up' ? -1 : 1),
      list = settingsDraft.engines
    if (j >= 0 && j < list.length) {
      ;[list[i], list[j]] = [list[j], list[i]]
      render()
      updateSettingsStatus()
      if (!refocus(action, String(j)))
        refocus(action === 'engine-up' ? 'engine-down' : 'engine-up', String(j))
    }
    return
  }
  if (action === 'discard-settings') {
    settingsDraft = undefined
    render()
    updateSettingsStatus()
    return refocus(action, id)
  }
  if (action === 'test-ai') return simulateAi(false)
  if (action === 'clear-ai')
    return confirmAction(
      '清除 Key 并停用？',
      '清除演示 Key 后，前台 AI 找站将显示为停用。',
      '清除并停用',
      () => {
        data.ai.keyConfigured = false
        data.ai.enabled = false
        finish('演示 Key 已清除，AI 已停用')
      },
    )
  if (action === 'edit-pin') return editPin(site(id))
  if (action === 'add-tag') {
    const select = dialog.querySelector('#tag-picker'),
      tag = select.value
    if (!tag) return errorInDialog('请选择标签。')
    if (dialog.querySelector(`[data-tag="${tag}"]`))
      return errorInDialog('此标签已经添加。')
    dialog
      .querySelector('#tag-rows')
      .insertAdjacentHTML('beforeend', tagLine({ id: tag, url: '' }))
    select.value = ''
    errorInDialog('')
    dialog.querySelector(`[data-tag="${tag}"] input`).focus()
    return
  }
  if (action === 'remove-tag') {
    button.closest('[data-tag]').remove()
    dialog.querySelector('#tag-picker').focus()
    return
  }
  const [verb, kind] = action.split('-')
  if (['create', 'edit'].includes(verb) && ['cat', 'site'].includes(kind))
    return editEntry(kind, id, verb === 'create')
  if (['site', 'cat'].includes(verb)) {
    const isSite = verb === 'site',
      item = isSite ? site(id) : category(id)
    if (!item) return
    if (kind === 'actions') return more(item, isSite)
    if (kind === 'move') return editMove(item, isSite)
    if (kind === 'up' || kind === 'down')
      return reorder(item, isSite, kind === 'up' ? -1 : 1)
    if (kind === 'delete') return removeEntry(item, isSite)
  }
})
render()
updateSettingsStatus()
