#!/usr/bin/env node

import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { openAdminStore } from './lib/admin-store.mjs'
import { createApi, sendJson } from './lib/admin-http.mjs'
import { createAi } from './lib/ai.mjs'

const host = '127.0.0.1'
const port = Number(process.env.NAV3_PORT || 7003)
const authority = `${host}:${port}`
const origin = `http://${authority}`
const project = fileURLToPath(new URL('../', import.meta.url))
const root = join(project, 'dist-local', 'browser')
const indexPath = join(root, 'index.html')
const stateFolder = resolve(process.env.NAV3_STATE_DIR || join(project, '.local', 'admin'))

if (process.argv.length > 2) {
  const command = process.argv[2]
  if (!['reset-password', 'restore'].includes(command)) throw new Error('未知后台维护命令。')
  const store = openAdminStore(stateFolder, join(project, 'data'))
  if (command === 'reset-password') {
    store.resetPassword()
    console.log(`管理员密码已更新，凭据文件位于 ${store.passwordPath}`)
  } else {
    store.restore()
    console.log('已恢复上一版快照。')
  }
  process.exit(0)
}

const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

if (!existsSync(indexPath)) {
  console.error('未找到 dist-local/browser/index.html，请先运行 npm run build:local')
  process.exit(1)
}

const store = openAdminStore(stateFolder, join(project, 'data'))
const api = createApi(store, origin, createAi(store, stateFolder))
const safetyWorker = new URL('../node_modules/@angular/service-worker/safety-worker.js', import.meta.url)
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char])

function renderPage(admin) {
  let html = readFileSync(indexPath, 'utf8')
  if (admin) return html.replace(/<title>.*?<\/title>/s, '<title>CMZT 管理后台</title>')
  const { settings, websites } = store.publicView()
  html = html.replace(/<title>.*?<\/title>/s, () => `<title>${escapeHtml(settings.title)}</title>`)
    .replace(/(<meta\s+property="og:title"\s+content=")[^"]*(")/, (_, before, after) => `${before}${escapeHtml(settings.title)}${after}`)
  if (settings.openSEO) {
    const content = websites.map(({ name, desc }) => `<div>${escapeHtml(name)}</div><p>${escapeHtml(desc)}</p>`).join('')
    html = html.replace(/(<div[^>]*id="cmzt-live-seo"[^>]*>)(<\/div>)/, (_, start, end) => start + content + end)
  }
  return html
}

function resolveFile(requestUrl) {
  let pathname
  try {
    pathname = decodeURIComponent(new URL(requestUrl, `http://${host}`).pathname)
  } catch {
    return null
  }
  if (pathname === '/') return indexPath
  const candidate = resolve(root, `.${normalize(pathname)}`)
  if (candidate !== root && !candidate.startsWith(`${root}${sep}`)) return null
  if (!existsSync(candidate)) return null
  const stats = statSync(candidate)
  return stats.isFile() ? candidate : indexPath
}

const server = createServer((request, response) => {
  if (request.headers.host !== authority) {
    response.writeHead(403)
    response.end('Forbidden')
    return
  }

  const requestUrl = request.url || '/'
  let pathname
  try {
    if (!requestUrl.startsWith('/') || requestUrl.startsWith('//')) throw new Error('invalid request target')
    pathname = decodeURIComponent(new URL(requestUrl, origin).pathname)
  } catch {
    response.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' })
    response.end('Bad Request')
    return
  }

  if (pathname === '/api' || pathname.startsWith('/api/')) {
    void api(request, response, pathname)
    return
  }
  if (!['GET', 'HEAD'].includes(request.method || '')) {
    response.writeHead(405, { Allow: 'GET, HEAD' })
    response.end('Method Not Allowed')
    return
  }
  if (pathname === '/healthz') {
    if (request.method === 'HEAD') response.writeHead(200).end()
    else sendJson(response, 200, { ok: true })
    return
  }

  if (pathname === '/ngsw-worker.js' && existsSync(safetyWorker)) {
    response.writeHead(200, { 'Content-Type': mimeTypes['.js'], 'Cache-Control': 'no-store' })
    response.end(request.method === 'HEAD' ? undefined : readFileSync(safetyWorker))
    return
  }

  const admin = /^\/admin(?:\/|$)/.test(pathname)
  if (admin) {
    if (!/^\/admin(?:\/(?:login|directory|settings|pins|ai))?\/?$/.test(pathname)) {
      response.writeHead(404).end('Not Found')
      return
    }
    response.writeHead(200, {
      'Content-Type': mimeTypes['.html'],
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
    })
    response.end(request.method === 'HEAD' ? undefined : renderPage(true))
    return
  }

  let filePath = resolveFile(requestUrl)
  if (!filePath) {
    // Hash 路由无需服务端回退；无扩展名的未知路径仍交给前端路由处理。
    filePath = extname(pathname) ? null : indexPath
  }
  if (!filePath) {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    response.end('Not Found')
    return
  }

  const headers = {
    'Cache-Control': filePath === indexPath ? 'no-store' : 'no-cache',
    'Content-Type':
      mimeTypes[extname(filePath).toLowerCase()] ||
      'application/octet-stream',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
  }
  if (filePath === indexPath && request.method !== 'HEAD') {
    try {
      const page = renderPage(false)
      response.writeHead(200, headers).end(page)
    } catch (error) {
      console.error('首页读取失败', error)
      response.writeHead(503).end('Service Unavailable')
    }
    return
  }
  response.writeHead(200, headers)
  if (request.method === 'HEAD') {
    response.end()
    return
  }
  createReadStream(filePath).on('error', () => response.destroy()).pipe(response)
})

server.on('error', (error) => {
  console.error(`本地站点启动失败：${error.message}`)
  process.exitCode = 1
})

server.listen(port, host, () => {
  console.log(`CMZT 已启动 ${origin}/#/`)
  console.log(`管理后台 ${origin}/admin`)
  console.log(`凭据文件 ${store.passwordPath}`)
})
