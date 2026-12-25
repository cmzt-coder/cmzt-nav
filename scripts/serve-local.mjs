#!/usr/bin/env node

// 仅为本机提供静态构建产物，不包含管理接口或数据写回能力。
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize, resolve, sep } from 'node:path'

const host = '127.0.0.1'
const port = Number(process.env.NAV3_PORT || 7003)
const root = resolve(process.cwd(), 'dist', 'browser')
const indexPath = join(root, 'index.html')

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
  console.error('未找到 dist/browser/index.html，请先运行：npm run build')
  process.exit(1)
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
  if (!['GET', 'HEAD'].includes(request.method || '')) {
    response.writeHead(405, { Allow: 'GET, HEAD' })
    response.end('Method Not Allowed')
    return
  }

  const requestUrl = request.url || '/'
  let pathname
  try {
    pathname = new URL(requestUrl, `http://${host}`).pathname
  } catch {
    response.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' })
    response.end('Bad Request')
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
    'Cache-Control': 'no-cache',
    'Content-Type':
      mimeTypes[extname(filePath).toLowerCase()] ||
      'application/octet-stream',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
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
  console.log(`本地只读站点已启动：http://${host}:${port}/#/`)
  console.log('按 Ctrl+C 停止服务')
})
