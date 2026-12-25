/* 纯本地演示：推荐、回答与来源均为固定样例，不发送搜索词。 */
;(() => {
  const $ = (id) => document.getElementById(id)
  const all = (sel) => [...document.querySelectorAll(sel)]
  const node = (tag, text, cls) => {
    const n = document.createElement(tag)
    if (text) n.textContent = text
    if (cls) n.className = cls
    return n
  }
  const link = (name, url) =>
    Object.assign(node('a', name), {
      href: url,
      target: '_blank',
      rel: 'noopener noreferrer',
    })
  const topics = {
    flow: {
      q: '我想和同事一起画流程图，有哪些工具？',
      keys: /流程|白板|画图|协作|processon|excalidraw|figma/i,
      answer:
        '先明确要交付什么：需要规范的节点和连线，可以从 ProcessOn 开始；在会议里快速讨论分支，Excalidraw 的白板更合适。如果还要衔接界面原型，再考虑 Figma。',
      entries: [
        [
          'ProcessOn',
          'https://www.processon.com',
          '用流程节点和连线整理步骤，便于共同梳理。',
        ],
        [
          'Excalidraw',
          'https://excalidraw.com',
          '用手绘白板讨论分支，适合还没定型的想法。',
        ],
        [
          'Figma',
          'https://www.figma.com/',
          '把流程与界面原型放进同一份设计稿。',
        ],
      ],
    },
    image: {
      q: '有没有可以批量压缩 PNG 图片的工具？',
      keys: /压缩|图片|png|jpg|squoosh/i,
      answer:
        '一批 PNG 需要快速减小体积，可以先试 TinyPNG。要挑一张图比较画质和大小，再用 Squoosh 调整参数。文件与格式限制请以产品页面为准。',
      entries: [
        [
          'TinyPNG',
          'https://tinypng.com',
          '多个图片文件一起处理时可从这里开始。',
        ],
        [
          'Squoosh',
          'https://squoosh.app',
          '适合逐张比较压缩前后的画质与大小。',
        ],
      ],
    },
    none: {
      q: '想找一个观星地图，哪里可以看到星座？',
      keys: /观星|星座/,
      answer:
        '看当天夜空时，需要先设置观测地点和时间，再选择星座图层。可以从 Stellarium Web 的在线星图开始。',
      entries: [],
      sources: [['Stellarium Web', 'https://stellarium-web.org/']],
    },
  }
  const catalog = JSON.parse($('layout-data').textContent)
  const additions = [
    ['协作绘图', 'flow'],
    ['图片压缩', 'image'],
  ].map(([title, key]) => ({
    title,
    nav: [
      {
        title,
        nav: topics[key].entries.map(([name, url, desc]) => ({
          name,
          url,
          desc,
        })),
      },
    ],
  }))
  catalog[0].nav.push(...additions)
  const flatten = (list) => list.flatMap((n) => (n.url ? [n] : flatten(n.nav)))
  const shortlist = all('.quick-links a')
  let submitted = '',
    mode = 'ai',
    trigger = null
  const field = $('question'),
    panel = $('answer')
  // 使用片段路由在本地文件中模拟独立页面，支持刷新与前进、后退。
  const mobile = matchMedia('(max-width: 768px)')
  const routes = [
    ['browsers', 'diagramming', 'image-compression'],
    ['documentation'],
    ['design-tools'],
  ]
  function route() {
    const slug = location.hash.match(/^#\/directory\/([a-z-]+)$/)?.[1]
    const group = routes.findIndex((list) => list.includes(slug))
    return group < 0 ? null : { group, sub: routes[group].indexOf(slug) }
  }
  function menuVisibility(open) {
    document.body.classList.toggle('menu-open', open)
    $('sidebar').inert = mobile.matches && !open
    $('scrim').hidden = !open
    $('mobile-menu').setAttribute('aria-expanded', String(open))
  }
  function closeMenu(restore = false) {
    const wasOpen = document.body.classList.contains('menu-open')
    menuVisibility(false)
    if (wasOpen && restore) $('mobile-menu').focus()
  }
  function categoryLink(name, href, selected, className) {
    const a = node('a', name, className)
    a.href = href
    if (selected) {
      a.classList.add('active')
      a.setAttribute('aria-current', 'page')
    }
    return a
  }
  function sidebar(selection) {
    const cats = $('categories')
    const home = categoryLink('', '#/', !selection, 'category-button home-link')
    const homeIcon = node('span', '⌂', 'home-icon')
    homeIcon.setAttribute('aria-hidden', 'true')
    home.append(homeIcon, node('span', '首页'))
    cats.replaceChildren(home)
    catalog.forEach((c, i) => {
      const expanded = i === (selection?.group ?? 0)
      const b = node(
        'button',
        '',
        `category-button ${selection?.group === i ? 'active' : ''}`,
      )
      b.type = 'button'
      b.append(
        Object.assign(node('img'), { src: c.icon, alt: '' }),
        node('span', c.title),
        node('span', expanded ? '⌃' : '⌄', 'chevron'),
      )
      b.setAttribute('aria-expanded', String(expanded))
      const children = node('div', '', 'category-children')
      children.id = `category-${i}`
      children.hidden = !expanded
      b.setAttribute('aria-controls', children.id)
      b.onclick = () => {
        children.hidden = !children.hidden
        b.setAttribute('aria-expanded', String(!children.hidden))
        b.lastElementChild.textContent = children.hidden ? '⌄' : '⌃'
      }
      cats.append(b, children)
      c.nav.forEach((s, j) =>
        children.append(
          categoryLink(
            s.title,
            `#/directory/${routes[i][j]}`,
            selection?.group === i && selection?.sub === j,
            'child-button',
          ),
        ),
      )
    })
  }
  function renderView(focus = false) {
    const selection = route()
    const shortcut = document.body.dataset.layout === 'shortcut'
    const showDirectory = !shortcut && !!selection
    closeMenu()
    close(false)
    sidebar(selection)
    $('home-finder').hidden = showDirectory
    $('side-home').hidden = shortcut || showDirectory
    $('side-directory').hidden = !showDirectory
    $('preview-footer').hidden = shortcut
    $('view-label').textContent = shortcut ? 'Shortcut' : '首页'
    document.title = 'CMZT · Side 首页与分类页原型'
    if (showDirectory) {
      const category = catalog[selection.group]
      const selected = category.nav[selection.sub]
      $('view-label').textContent = '分类'
      $('directory-parent').textContent = category.title
      $('directory-heading').textContent = selected.title
      $('directory-total').textContent =
        `${flatten(selected.nav).length} 个站点`
      document.title = `${selected.title} · CMZT Side 原型`
      directory(selected.nav)
    }
    window.scrollTo(0, 0)
    if (focus && !shortcut)
      $(showDirectory ? 'directory-heading' : 'home-heading').focus({
        preventScroll: true,
      })
  }
  function directory(groups) {
    const tabs = $('directory-tabs')
    tabs.replaceChildren()
    tabs.hidden = groups.length < 2
    $('directory').replaceChildren()
    groups.forEach((g, index) => {
      const items = flatten(g.nav)
      const section = node('section', '', 'site-section')
      const grid = node('div', '', 'site-grid')
      if (groups.length > 1) {
        const b = node('button', g.title, index === 0 ? 'active' : '')
        b.type = 'button'
        b.onclick = () => {
          for (const button of tabs.children)
            button.classList.toggle('active', button === b)
          section.scrollIntoView()
        }
        tabs.append(b)
        section.append(
          node('h2', `${g.title} · ${items.length}`, 'group-title'),
        )
      }
      section.append(grid)
      $('directory').append(section)
      items.forEach((s) => {
        const a = link('', s.url)
        const head = node('div', '', 'web-heading')
        const card = node('article', '', 'web-card')
        head.append(node('span', s.name[0], 'web-icon'), node('strong', s.name))
        a.append(
          head,
          node('p', s.desc),
          node('span', '访问网站 ↗', 'web-footer'),
        )
        card.append(a)
        grid.append(card)
      })
    })
  }
  $('mobile-menu').onclick = () => {
    menuVisibility(true)
    $('brand-home').focus()
  }
  $('scrim').onclick = () => closeMenu(true)
  mobile.addEventListener('change', () => closeMenu())
  window.addEventListener('hashchange', () => renderView(true))
  $('sidebar').addEventListener('click', (e) => {
    const a = e.target.closest('a')
    if (a && a.hash === (location.hash || '#/')) closeMenu(true)
  })
  renderView()
  function scheme(dark) {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    const next = dark ? '切换浅色' : '切换深色'
    $('scheme').setAttribute('aria-label', next)
    $('scheme').title = next
    $('scheme').replaceChildren(
      Object.assign(node('img'), {
        src: `icons/actions/${dark ? 'sun' : 'moon'}.svg`,
        alt: '',
      }),
    )
    all('.brand-button img').forEach(
      (img) =>
        (img.src = `../public/brand/index/${img.className === 'brand-symbol' ? 'symbol' : 'horizontal'}-${dark ? 'dark' : 'light'}.svg`),
    )
  }
  $('scheme').onclick = () =>
    scheme(document.documentElement.dataset.theme !== 'dark')
  scheme(matchMedia('(prefers-color-scheme: dark)').matches)
  all('[data-layout-choice]').forEach(
    (b) =>
      (b.onclick = () => {
        closeMenu()
        document.body.dataset.layout = b.dataset.layoutChoice
        all('[data-layout-choice]').forEach((x) =>
          x.setAttribute('aria-pressed', String(x === b)),
        )
        renderView()
      }),
  )
  function clock() {
    const d = new Date()
    $('clock').textContent = d.toLocaleTimeString('zh-CN', { hour12: false })
    $('date-label').textContent = d.toLocaleDateString('zh-CN', {
      month: 'long',
      day: 'numeric',
      weekday: 'long',
    })
  }
  clock()
  setInterval(clock, 1000)
  function tile(s, dock) {
    const a = link('', s.url)
    a.className = 'tile'
    a.title = s.name
    a.setAttribute('aria-label', s.name)
    a.append(s.img ? s.img.cloneNode() : node('i', s.name[0]))
    if (!dock) a.append(node('span', s.name))
    return a
  }
  const pins = shortlist.map((a) => ({
    name: a.textContent.trim(),
    url: a.href,
    img: a.querySelector('img'),
  }))
  document
    .querySelector('.tiles')
    .append(
      ...[...pins, ...flatten(catalog).slice(0, 4)].map((s) => tile(s, false)),
    )
  document.querySelector('.dock').append(...pins.map((s) => tile(s, true)))
  function close(restore = true) {
    if (panel.hidden) return
    panel.hidden = true
    if (restore) (trigger || field).focus({ preventScroll: true })
  }
  function row([name, url, reason]) {
    const a = link('', url),
      info = node('span')
    a.className = 'site-result'
    info.append(node('strong', name), node('small', reason))
    a.append(node('i', name[0]), info, node('span', '↗'))
    return a
  }
  function render() {
    const topic = Object.values(topics).find((t) => t.keys.test(submitted)),
      dst = $('matches')
    dst.replaceChildren()
    $('notice').textContent = ''
    $('manual').hidden = true
    $('eyebrow').textContent =
      mode === 'keyword'
        ? '站内搜索 · 本地样例'
        : 'AI 找站 · 静态示例，非实时回答'
    $('answer-title').textContent = submitted
    document.querySelector('.modes').hidden = mode === 'keyword'
    document.querySelector('.handoff').hidden = mode === 'keyword'
    all('[data-mode]').forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.mode === mode)),
    )
    if (mode === 'web') {
      dst.append(
        node(
          'p',
          topic?.answer ||
            '这个问题没有预设的全网回答。本原型不会联网生成结果，可以换一个示例，或到豆包继续。',
        ),
      )
      if (topic) {
        const sources = node('div', '示例来源：', 'source-list')
        ;(topic.sources || topic.entries).forEach(([name, url], i) => {
          if (i) sources.append(' · ')
          sources.append(link(name, url))
        })
        dst.append(sources)
      }
    } else {
      const entries =
        mode === 'keyword'
          ? [
              ...new Map(
                flatten(catalog)
                  .filter((s) =>
                    (s.name + s.desc)
                      .toLowerCase()
                      .includes(submitted.toLowerCase()),
                  )
                  .map((s) => [s.url, [s.name, s.url, s.desc]]),
              ).values(),
            ]
          : topic?.entries || []
      if (entries.length) dst.append(...entries.map(row))
      else
        dst.append(
          node(
            'p',
            mode === 'keyword'
              ? '没有匹配的站点，试试站名或较短的关键词。'
              : '本站样例没有合适的推荐。可以切到「DeepSeek 全网回答」，或在豆包中继续。',
          ),
        )
    }
    panel.hidden = false
    document.querySelector('.result-scroll').scrollTop = 0
  }
  function submit(m, origin) {
    const q = field.value.trim()
    if (!q) {
      field.setCustomValidity('请先输入要搜索的问题')
      field.reportValidity()
      return
    }
    submitted = q
    mode = m
    trigger = origin
    render()
  }
  document.querySelector('.query-bar').onsubmit = (e) => {
    e.preventDefault()
    submit('keyword', field)
  }
  $('ai-go').onclick = () => submit('ai', $('ai-go'))
  $('dismiss').onclick = () => close()
  field.oninput = () => {
    field.setCustomValidity('')
    close(false)
  }
  all('[data-example]').forEach(
    (b) =>
      (b.onclick = () => {
        close(false)
        field.setCustomValidity('')
        field.value = topics[b.dataset.example].q
        field.focus()
      }),
  )
  all('[data-mode]').forEach(
    (b) =>
      (b.onclick = () => {
        mode = b.dataset.mode
        render()
      }),
  )
  document.addEventListener('keydown', (e) => {
    if (e.isComposing) return
    const mod = e.ctrlKey || e.metaKey
    if (mod && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      if ($('home-finder').hidden) {
        location.hash = '#/'
        window.addEventListener(
          'hashchange',
          () => {
            field.focus()
            field.select()
          },
          { once: true },
        )
      } else {
        field.focus()
        field.select()
      }
    } else if (mod && e.key === 'Enter' && e.target === field) {
      e.preventDefault()
      submit('ai', field)
    } else if (e.key === 'Escape') {
      closeMenu(true)
      close()
    }
  })
  document.addEventListener('click', (e) => {
    if (
      document.body.dataset.layout === 'shortcut' &&
      !panel.hidden &&
      !e.target.closest('.finder,.preview-bar')
    )
      close()
  })
  $('doubao').onclick = async () => {
    const q = submitted
    try {
      await navigator.clipboard.writeText(q)
      if (q === submitted)
        $('notice').textContent = '问题已复制，请在豆包中粘贴。'
    } catch {
      if (q === submitted) {
        $('manual').hidden = false
        $('copy-text').value = q
        $('copy-text').focus()
        $('copy-text').select()
      }
    }
  }
})()
