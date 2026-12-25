import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { AdminError } from './admin-store.mjs'

const sessionLifetime = 8 * 60 * 60
const digest = (text) => createHash('sha256').update(text).digest()
const cookieName = 'cmzt_admin'
const cookie = (value, maxAge) =>
  `${cookieName}=${value}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${maxAge}`

export function sendJson(response, status, data, headers = {}) {
  response.writeHead(status, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  })
  response.end(JSON.stringify(data))
}

async function readBody(request, limit = 128 * 1024) {
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') {
    throw new AdminError(415, '请求必须使用 JSON。')
  }
  const chunks = []
  let size = 0
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length
    if (size > limit) throw new AdminError(413, '请求数据过大。')
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new AdminError(400, '请求数据格式错误。')
  }
}

export function createApi(store, origin, ai) {
  const sessions = new Map()
  let failures = []
  let password = digest(store.readPassword())

  return async function handle(request, response, pathname) {
    try {
      const method = request.method
      if (pathname === '/api/public/site' && method === 'GET') {
        const { directory, websites, settings, search } = store.publicView()
        sendJson(response, 200, {
          directory,
          websiteCount: websites.length,
          settings,
          search,
          aiEnabled: ai?.enabled() ?? false,
        })
        return
      }
      if (ai && pathname === '/api/public/ai/search' && method === 'POST') {
        if (request.headers.origin !== origin)
          throw new AdminError(403, '请求来源无效。')
        sendJson(
          response,
          200,
          await ai.search(await readBody(request, 8 * 1024)),
        )
        return
      }
      if (!pathname.startsWith('/api/admin/'))
        throw new AdminError(404, '接口不存在。')
      if (method !== 'GET' && request.headers.origin !== origin) {
        throw new AdminError(403, '请求来源无效。')
      }

      const now = Date.now()
      const currentPassword = digest(store.readPassword())
      if (!timingSafeEqual(password, currentPassword)) {
        sessions.clear()
        failures = []
        password = currentPassword
      }
      for (const [token, expires] of sessions) {
        if (expires <= now) sessions.delete(token)
      }
      const token = request.headers.cookie?.match(
        /(?:^|;\s*)cmzt_admin=([\w-]+)(?:;|$)/,
      )?.[1]
      const session = token && sessions.has(token)

      if (pathname === '/api/admin/login' && method === 'POST') {
        const body = await readBody(request)
        failures = failures.filter((time) => now - time < 60_000)
        if (failures.length >= 8)
          throw new AdminError(429, '登录尝试过多，请一分钟后重试。')
        if (
          typeof body?.password !== 'string' ||
          !timingSafeEqual(digest(body.password), password)
        ) {
          failures.push(now)
          throw new AdminError(401, '管理员密码不正确。')
        }
        failures = []
        if (token) sessions.delete(token)
        if (sessions.size >= 32) sessions.delete(sessions.keys().next().value)
        const nextToken = randomBytes(32).toString('base64url')
        sessions.set(nextToken, now + sessionLifetime * 1000)
        sendJson(
          response,
          200,
          { ok: true },
          { 'Set-Cookie': cookie(nextToken, sessionLifetime) },
        )
        return
      }

      if (!session) throw new AdminError(401, '请先登录管理后台。')
      if (pathname === '/api/admin/logout' && method === 'POST') {
        sessions.delete(token)
        sendJson(response, 200, { ok: true }, { 'Set-Cookie': cookie('', 0) })
      } else if (pathname === '/api/admin/state' && method === 'GET') {
        sendJson(response, 200, store.read())
      } else if (ai && pathname === '/api/admin/ai' && method === 'GET') {
        sendJson(response, 200, ai.summary())
      } else if (
        ai &&
        method === 'POST' &&
        ['/api/admin/ai', '/api/admin/ai/test'].includes(pathname)
      ) {
        const change = await readBody(request, 8 * 1024)
        if (
          !sessions.has(token) ||
          sessions.get(token) <= Date.now() ||
          !timingSafeEqual(password, digest(store.readPassword()))
        ) {
          throw new AdminError(401, '管理员会话已失效，请重新登录。')
        }
        sendJson(
          response,
          200,
          pathname.endsWith('/test') ? await ai.test(change) : ai.save(change),
        )
      } else if (
        method === 'POST' &&
        [
          '/api/admin/directory',
          '/api/admin/settings',
          '/api/admin/pins',
        ].includes(pathname)
      ) {
        const change = await readBody(request)
        if (
          !sessions.has(token) ||
          !timingSafeEqual(password, digest(store.readPassword()))
        ) {
          throw new AdminError(401, '管理员会话已失效，请重新登录。')
        }
        sendJson(
          response,
          200,
          store.update(pathname.split('/').at(-1), change),
        )
      } else {
        throw new AdminError(404, '接口不存在。')
      }
    } catch (error) {
      if (error instanceof AdminError) {
        sendJson(response, error.status, { error: error.message })
      } else {
        console.error('后台接口处理失败', error)
        sendJson(response, 500, {
          error: '读取或保存失败，请检查本地服务日志。',
        })
      }
      request.resume()
    }
  }
}
