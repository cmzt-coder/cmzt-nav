/* 静态改版预览：问题与历史只在当前页面内存中演示，不调用服务。 */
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
      q: '协作画流程图',
      keys: /流程|白板|画图|协作|processon|excalidraw|figma/i,
      answer: [
        '需要规范的流程节点和连线，可以先用 ProcessOn 或 draw.io。',
        '主要用于讨论和画草图，可以用 Excalidraw 的手绘白板；需要衔接界面原型时再考虑 Figma。',
      ],
      entries: [
        [
          'ProcessOn',
          'https://www.processon.com',
          '多人一起梳理流程节点、连线与分支。',
          '专业设计 / 绘图工具',
        ],
        [
          'Excalidraw',
          'https://excalidraw.com',
          '用手绘白板讨论方案，快速画出流程草图。',
          '专业设计 / 在线白板',
        ],
        [
          'draw.io',
          'https://app.diagrams.net/',
          '适合绘制规范的流程图、架构图和泳道图。',
          '专业设计 / 绘图工具',
        ],
        [
          'Figma',
          'https://www.figma.com/',
          '将流程和界面原型放到同一份设计稿。',
          '专业设计 / 原型设计',
          'figma.ico',
        ],
      ],
    },
    image: {
      q: '批量压缩 PNG 图片',
      keys: /压缩|图片|png|jpg|squoosh/i,
      answer: [
        '处理多张 PNG 时，可先试 TinyPNG。',
        '需要比较压缩前后的画质和大小时，可以用 Squoosh 逐张调整。',
      ],
      entries: [
        [
          'TinyPNG',
          'https://tinypng.com',
          '适合将多张图片一起压缩。',
          '实用工具 / 图片压缩',
        ],
        [
          'Squoosh',
          'https://squoosh.app',
          '适合对比画质、调整压缩参数。',
          '实用工具 / 图片压缩',
        ],
      ],
    },
    none: {
      q: '观星地图',
      keys: /观星|星座/,
      answer: [
        '挑选在线星图时，先看它是否能设置观测地点与时间。',
        '打开星座图层后，再比对面向的方位和高度。',
      ],
      entries: [],
    },
  }
  const previewTime = Date.now()
  const initialHistory = [
    [topics.flow.q, 'ai', 1, 4],
    [topics.image.q, 'ai', 18, 8],
    ['MDN', 'keyword', 50, 5],
    ['Firefox', 'keyword', 92, 3],
    ['Figma', 'keyword', 190, 7],
    [topics.none.q, 'ai', 380, 1],
    ['Chrome', 'keyword', 1450, 4],
    ['Penpot', 'keyword', 1750, 1],
    ['TypeScript', 'keyword', 2900, 6],
    ['Brave', 'keyword', 4200, 2],
  ]
  const keyFor = (text) => text.trim().replace(/\s+/g, ' ').toLowerCase()
  const history = new Map(
    initialHistory.map(([text, searchMode, minutes, count]) => [
      keyFor(text),
      { text, searchMode, at: previewTime - minutes * 60_000, count },
    ]),
  )
  let historyOrder = 'recent'
  const timeLabel = (at) => {
    const d = new Date(at),
      clock = d.toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
    if (d.toDateString() === new Date().toDateString()) return '今天 ' + clock
    return (
      new Intl.DateTimeFormat('zh-CN', {
        month: 'numeric',
        day: 'numeric',
      }).format(d) +
      ' ' +
      clock
    )
  }
  function drawHistory(reset = false) {
    const entries = [...history.values()]
      .sort(
        (a, b) =>
          (historyOrder === 'count' ? b.count - a.count : 0) ||
          b.at - a.at ||
          b.count - a.count,
      )
      .slice(0, 10)
    const list = $('history-list')
    const focused = list.contains(document.activeElement)
      ? document.activeElement.dataset.historyQuery
      : null
    list.replaceChildren(
      ...entries.map((item) => {
        const li = node('li'),
          button = node('button'),
          info = node('span', '', 'history-info')
        button.type = 'button'
        button.dataset.historyQuery = keyFor(item.text)
        button.setAttribute(
          'aria-label',
          `${item.text}，${item.searchMode === 'ai' ? 'AI 找站' : '站内搜索'}，${timeLabel(item.at)}，${item.count} 次，点击再次检索`,
        )
        info.append(
          node('strong', item.text),
          node(
            'small',
            `${item.searchMode === 'ai' ? 'AI 找站' : '站内'} · ${timeLabel(item.at)}`,
          ),
        )
        button.append(info, node('span', `${item.count} 次`, 'history-count'))
        button.onclick = () => {
          field.value = item.text
          field.setCustomValidity('')
          submit(item.searchMode, null)
          $('answer-title').scrollIntoView({ block: 'center' })
          $('answer-title').focus({ preventScroll: true })
        }
        li.append(button)
        return li
      }),
    )
    $('history-total').textContent = `前 ${entries.length} 条 · 示例`
    all('[data-order]').forEach((button) =>
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.order === historyOrder),
      ),
    )
    if (reset) $('history-viewport').scrollTop = 0
    if (focused)
      [...list.querySelectorAll('button')]
        .find((b) => b.dataset.historyQuery === focused)
        ?.focus({ preventScroll: true })
  }
  all('[data-order]').forEach(
    (button) =>
      (button.onclick = () => {
        historyOrder = button.dataset.order
        drawHistory(true)
      }),
  )
  const popular = [
    ['Notion', 'https://www.notion.so/', 'notion.ico', 4, 18],
    ['Figma', 'https://www.figma.com/', 'figma.ico', 2, 24],
    ['MDN Web Docs', 'https://developer.mozilla.org/zh-CN/', 'mdn.png', 1, 14],
    ['少数派', 'https://sspai.com/', '', 1, 9],
    ['哔哩哔哩', 'https://www.bilibili.com/', 'bilibili.ico', 1, 13],
  ]
  function drawPopular(period) {
    const index = 3 + period
    const items = [...popular].sort((a, b) => b[index] - a[index])
    $('popular-list').replaceChildren(
      ...items.map(([name, url, icon, week, total]) => {
        const count = period ? total : week,
          li = node('li'),
          a = link('', url),
          mark = node('span', '', 'mark'),
          title = node('span', '', 'site'),
          track = node('span', '', 'track'),
          bar = node('span', '', 'bar')
        a.className = 'site-link'
        mark.setAttribute('aria-hidden', 'true')
        if (icon)
          mark.append(
            Object.assign(node('img'), {
              src: 'home-widget-assets/' + icon,
              alt: '',
            }),
          )
        else mark.textContent = name[0]
        track.setAttribute('aria-hidden', 'true')
        bar.style.width = `${(100 * count) / items[0][index]}%`
        track.append(bar)
        title.append(node('span', name), track)
        a.append(mark, title)
        li.append(a, node('span', String(count), 'count'))
        return li
      }),
    )
    all('[data-period]').forEach((button) =>
      button.setAttribute(
        'aria-pressed',
        String(Number(button.dataset.period) === period),
      ),
    )
  }
  all('[data-period]').forEach(
    (button) =>
      (button.onclick = () => drawPopular(Number(button.dataset.period))),
  )
  drawPopular(0)
  drawHistory()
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
    $('search-brand').src =
      `../public/brand/index/horizontal-${dark ? 'dark' : 'light'}.svg`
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
  function row([name, url, reason, category, icon]) {
    const a = link('', url),
      info = node('span', '', 'result-info'),
      mark = node('i'),
      arrow = node('span', '↗', 'result-arrow')
    a.className = 'site-result'
    mark.setAttribute('aria-hidden', 'true')
    arrow.setAttribute('aria-hidden', 'true')
    if (icon)
      mark.append(
        Object.assign(node('img'), {
          src: 'home-widget-assets/' + icon,
          alt: '',
        }),
      )
    else mark.textContent = name[0]
    info.append(node('strong', name))
    if (category) info.append(node('small', category, 'result-category'))
    if (reason) info.append(node('small', reason))
    a.append(mark, info, arrow)
    return a
  }
  function render() {
    const topic = Object.values(topics).find((t) => t.keys.test(submitted))
    const dst = $('matches')
    dst.replaceChildren()
    $('notice').textContent = ''
    $('manual').hidden = true
    $('eyebrow').textContent =
      mode === 'keyword' ? '站内搜索' : 'AI 找站 · DeepSeek'
    $('answer-title').textContent = submitted
    document.querySelector('.modes').hidden = mode === 'keyword'
    document.querySelector('.handoff').hidden = mode === 'keyword'
    all('[data-mode]').forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.mode === mode)),
    )
    if (mode === 'web') {
      $('match-count').textContent = '不联网 · 示例回答'
      const answer = node('div', '', 'answer-copy')
      if (topic) {
        const list = node('ul')
        list.append(...topic.answer.map((paragraph) => node('li', paragraph)))
        answer.append(node('h3', '先看这两点'), list)
      } else
        answer.textContent =
          '这个问题没有预设回答。可选择上方示例，或在豆包中继续。'
      dst.append(answer)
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
          : (topic?.entries ?? [])
      $('match-count').textContent =
        `${entries.length} 个站点 · ${mode === 'ai' ? '来自本站目录' : '站内匹配'}`
      if (entries.length) {
        const grid = node('div', '', 'result-grid')
        grid.append(...entries.map(row))
        dst.append(grid)
      } else
        dst.append(
          node(
            'p',
            mode === 'keyword'
              ? '没有匹配的站点，试试站名或较短的关键词。'
              : '本站目录没有合适的推荐。可切到「AI 问答」，或换个问法。',
            'no-matches',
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
    const key = keyFor(q)
    history.set(key, {
      text: q,
      searchMode: m,
      at: Date.now(),
      count: (history.get(key)?.count || 0) + 1,
    })
    drawHistory()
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
  document.addEventListener(
    'click',
    (e) => {
      if (panel.hidden || e.target.closest('.finder,.preview-bar')) return
      // 先收起旧结果，再让被点击的历史记录等控件执行自己的操作。
      close(!e.target.closest('a,button,input,select,textarea,[tabindex]'))
    },
    true,
  )
  // 键盘移到背景控件时先恢复清晰，不让焦点停在模糊内容上。
  document
    .querySelector('.home-widget-band')
    .addEventListener('focusin', () => close(false))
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
  // 首屏直接展示截图中的搜索场景，但不把这次预览算进历史。
  submitted = topics.flow.q
  field.value = submitted
  trigger = $('ai-go')
  render()
})()
