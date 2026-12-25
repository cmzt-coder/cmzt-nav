// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { prepareDirectory } from './lib/directory.mjs'

const root = new URL('../', import.meta.url)
const local = process.argv.includes('--local')
const readText = (path) => readFileSync(new URL(path, root), 'utf8')
const readJson = (path) => JSON.parse(readText(path))
const write = (path, content) => writeFileSync(new URL(path, root), content)

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function fillSlot(html, slot, content) {
  const start = `<!-- nav.${slot}-start -->`
  const end = `<!-- nav.${slot}-end -->`
  const from = html.indexOf(start)
  const to = html.indexOf(end, from + start.length)
  if (from < 0 || to < 0) throw new Error(`页面模板缺少 ${slot} 标记`)
  return html.slice(0, from) + content + html.slice(to + end.length)
}

const settings = readJson('data/settings.json')
const search = readJson('data/search.json')
const { directory, websites } = local
  ? { directory: [], websites: [] }
  : prepareDirectory(readJson('data/db.json'))
const zorroVersion = readJson('package.json').dependencies['ng-zorro-antd'].replace(/^[~^]/, '')
const darkStylesheet = `https://gcore.jsdelivr.net/npm/ng-zorro-antd@${zorroVersion}/ng-zorro-antd.dark.min.css`
const title = escapeHtml(settings.title)
const description = escapeHtml(settings.description)
const favicon = escapeHtml(settings.favicon)
const previewIcon = escapeHtml(settings.pwaIcon || settings.favicon)
const logos = new Set([settings.logo, settings.darkLogo, search.logo, search.darkLogo].filter(Boolean))
const preload = Array.from(logos, (url) => `<link rel="prefetch" as="image" href="${escapeHtml(url)}">`).join('\n')
const metadata = `
    <title>${title}</title>
    <meta name="description" content="${description}">
    <meta name="keywords" content="${escapeHtml(settings.keywords)}">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta property="og:type" content="website">
    <meta property="og:image" content="${previewIcon}">
    <link rel="icon" type="image/x-icon" href="favicon.ico">
    <link rel="icon" type="image/svg+xml" sizes="16x16" href="${favicon}">
    <link rel="apple-touch-icon" sizes="180x180" href="brand/cmzt-apple-touch-icon.png">
    <link rel="prefetch" as="style" href="${darkStylesheet}">
    ${preload}
    <script>window.__PWA_ENABLE__ = ${!local && settings.pwaEnable === true};</script>
`
const seo = local ? '<div id="cmzt-live-seo" hidden></div>' : settings.openSEO
  ? `<div hidden>${websites.map((web) => `<div>${escapeHtml(web.name)}</div><p>${escapeHtml(web.desc)}</p>`).join('\n')}</div>`
  : ''

let html = readText('src/index.template.html')
html = fillSlot(html, 'config', metadata)
html = fillSlot(html, 'loading', settings.loadingCode ?? '')
html = fillSlot(html, 'seo', seo)

if (!local) {
  mkdirSync(new URL('src/generated/', root), { recursive: true })
  write('src/generated/directory.json', JSON.stringify(directory))
  write('src/generated/config.json', JSON.stringify({ websiteCount: websites.length, darkStylesheet }))
}
write(local ? 'src/index.local.html' : 'src/index.html', html)
console.log(local ? '已生成本机入口' : `已生成静态入口和 ${websites.length} 条访客可见记录`)
