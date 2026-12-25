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
  let group = 0,
    sub = 0,
    submitted = '',
    mode = 'ai',
    trigger = null
  const field = $('question'),
    panel = $('answer')
  function closeMenu() {
    document.body.classList.remove('menu-open')
    $('scrim').hidden = true
    $('mobile-menu').setAttribute('aria-expanded', 'false')
  }
  function directory() {
    const cats = $('categories'),
      groups = catalog[group].nav[sub].nav
    cats.replaceChildren()
    $('directory-tabs').replaceChildren()
    $('directory').replaceChildren()
    catalog.forEach((c, i) => {
      const b = node(
        'button',
        '',
        `category-button ${i === group ? 'active' : ''}`,
      )
      const img = Object.assign(node('img'), { src: c.icon, alt: '' })
      b.append(
        img,
        node('span', c.title),
        node('span', i === group ? '⌃' : '⌄', 'chevron'),
      )
      b.title = c.title
      b.setAttribute('aria-expanded', String(i === group))
      cats.append(b)
      const select = (i, j) => {
        group = i
        sub = j
        close(false)
        closeMenu()
        directory()
      }
      b.onclick = () => select(i, 0)
      if (i === group) {
        const children = node('div', '', 'category-children')
        cats.append(children)
        c.nav.forEach((s, j) => {
          const btn = node(
            'button',
            s.title,
            `child-button ${j === sub ? 'active' : ''}`,
          )
          children.append(btn)
          btn.onclick = () => select(i, j)
        })
      }
    })
    groups.forEach((g) => {
      const items = flatten(g.nav),
        section = node('section', '', 'site-section'),
        grid = node('div', '', 'site-grid'),
        b = node('button', g.title, 'active')
      b.onclick = () => section.scrollIntoView()
      $('directory-tabs').append(b)
      section.append(
        node('h2', `${g.title} · ${items.length}`, 'group-title'),
        grid,
      )
      $('directory').append(section)
      items.forEach((s) => {
        const a = link('', s.url),
          card = node('article', '', 'web-card'),
          head = node('div', '', 'web-heading')
        head.append(node('span', s.name[0], 'web-icon'), node('strong', s.name))
        a.append(head, node('p', s.desc))
        card.append(a, node('div', '访问网站 ↗', 'web-footer'))
        grid.append(card)
      })
    })
  }
  $('mobile-menu').onclick = () => {
    document.body.classList.add('menu-open')
    $('scrim').hidden = false
    $('mobile-menu').setAttribute('aria-expanded', 'true')
  }
  $('scrim').onclick = closeMenu
  $('collapse').onclick = () => {
    if (innerWidth <= 768) return closeMenu()
    const on = document.body.classList.toggle('collapsed')
    $('collapse').setAttribute('aria-expanded', String(!on))
    $('collapse').setAttribute('aria-label', on ? '展开侧栏' : '收起侧栏')
  }
  directory()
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
        window.scrollTo(0, 0)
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
      field.focus()
      field.select()
    } else if (mod && e.key === 'Enter' && e.target === field) {
      e.preventDefault()
      submit('ai', field)
    } else if (e.key === 'Escape') {
      closeMenu()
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
