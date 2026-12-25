import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import test from 'node:test'
import { createAi } from '../scripts/lib/ai.mjs'
import { createApi } from '../scripts/lib/admin-http.mjs'
import { prepareDirectory } from '../scripts/lib/directory.mjs'

const origin = 'http://127.0.0.1:7003'
const secret = 'sk-synthetic-ai-fixture'
const site = {
  id: 99,
  name: '流程图白板',
  desc: '绘图协作 https://private-url.invalid/path',
  url: 'https://public-site.test/path?token=test-only',
}
const hidden = { ...site, name: '不能传送的隐藏站点', desc: '流程图', id: 100 }
const snapshot = [
  {
    title: '绘图',
    nav: [site, { title: '隐藏目录', ownVisible: true, nav: [hidden] }],
  },
]
const completion = (content) =>
  Response.json({ choices: [{ message: { content } }] })
const config = { enabled: true, model: 'deepseek-flash', apiKey: secret }

function fixture(t, options = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'cmzt-ai-test-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const store = {
    readPassword: () => 'admin-test-password',
    read: () => ({ settings: {}, directory: snapshot }),
    publicView: () => ({
      ...prepareDirectory(snapshot),
      settings: {},
      search: {},
    }),
  }
  const ai = createAi(store, dir, {
    upstream: () => assert.fail('测试不得调用真实上游'),
    ...options,
  })
  const api = createApi(store, origin, ai)
  async function request(path, body, headers = { origin }) {
    const incoming = Readable.from(
      body === undefined ? [] : [Buffer.from(JSON.stringify(body))],
    )
    incoming.method = body === undefined ? 'GET' : 'POST'
    incoming.headers = { 'content-type': 'application/json', ...headers }
    const result = {}
    await api(
      incoming,
      {
        writeHead(status, headers) {
          Object.assign(result, { status, headers })
        },
        end(value) {
          result.body = JSON.parse(value)
        },
      },
      path,
    )
    return result
  }
  return { ai, dir, request }
}

test('管理接口同源鉴权，测试只读，凭据不回显，保存后动态生效且清除独立操作', async (t) => {
  const calls = []
  const { request, dir } = fixture(t, {
    upstream: async (url, init) => {
      calls.push({ url, init })
      return Response.json({ data: [{ id: config.model }] })
    },
  })
  const path = '/api/admin/ai'
  const file = join(dir, 'ai-config.json')
  assert.equal((await request(path)).status, 401)
  assert.equal((await request(path, config)).status, 401)
  assert.equal((await request(`${path}/test`, config)).status, 401)
  const login = await request('/api/admin/login', {
    password: 'admin-test-password',
  })
  const cookie = login.headers['Set-Cookie'].split(';')[0]
  const headers = { origin, cookie }
  assert.equal((await request(path, config, { cookie })).status, 403)
  assert.equal(
    (
      await request(
        `${path}/test`,
        { model: config.model, apiKey: secret },
        headers,
      )
    ).status,
    200,
  )
  assert.equal(calls[0].url, 'https://api.deepseek.com/models')
  assert.equal(calls[0].init.method, 'GET')
  assert.equal(calls[0].init.redirect, 'error')
  assert.equal(calls[0].init.body, undefined)
  assert.equal(calls[0].init.headers.Authorization, `Bearer ${secret}`)
  assert.equal(
    (
      await request(
        `${path}/test`,
        { model: 'nonexistent', apiKey: secret },
        headers,
      )
    ).status,
    400,
  )
  assert.throws(() => statSync(file), { code: 'ENOENT' })
  assert.deepEqual((await request(path, undefined, headers)).body, {
    enabled: false,
    model: config.model,
    keyConfigured: false,
  })
  assert.equal((await request('/api/public/site')).body.aiEnabled, false)
  assert.equal(
    (
      await request('/api/public/ai/search', {
        question: '你好',
        mode: 'answer',
      })
    ).status,
    503,
  )
  assert.deepEqual((await request(path, config, headers)).body, {
    enabled: true,
    model: config.model,
    keyConfigured: true,
  })
  assert.equal(statSync(file).mode & 0o777, 0o600)
  assert.equal((await request('/api/public/site')).body.aiEnabled, true)
  assert.equal(
    (
      await request(
        path,
        { enabled: true, model: 'new-model', apiKey: ' ' },
        headers,
      )
    ).status,
    200,
  )
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).apiKey, secret)
  assert.equal(
    (await request(path, { ...config, url: 'https://example.test' }, headers))
      .status,
    400,
  )
  for (const addr of [path, '/api/admin/state', '/api/public/site']) {
    assert.ok(
      !JSON.stringify((await request(addr, undefined, headers)).body).includes(
        secret,
      ),
    )
  }
  assert.deepEqual((await request(path, { clearKey: true }, headers)).body, {
    enabled: false,
    model: 'new-model',
    keyConfigured: false,
  })
  assert.ok(!readFileSync(file, 'utf8').includes(secret))
})

test('推荐只发送可见候选，过滤不存在或重复的编号；问答不携带目录或工具', async (t) => {
  const sent = []
  const { ai, request } = fixture(t, {
    upstream: async (url, init) => {
      assert.equal(url, 'https://api.deepseek.com/chat/completions')
      sent.push(JSON.parse(init.body))
      return completion(
        sent.length === 1
          ? JSON.stringify({
              recommendations: [
                null,
                { id: 99, reason: '原始编号无效' },
                { id: '1', reason: '不是整数' },
                {
                  id: 1,
                  reason: '适合协作',
                  url: 'https://model-invented.test',
                },
                { id: 1, reason: '重复' },
              ],
            })
          : '这是一段非联网回答。',
      )
    },
  })
  ai.save(config)
  const addr = '/api/public/ai/search'
  const input = { question: '和同事一起画流程图', mode: 'recommend' }
  assert.equal(
    (await request(addr, input, { origin: 'http://localhost:7003' })).status,
    403,
  )
  assert.equal(
    (await request(addr, { ...input, model: 'overridden' })).status,
    400,
  )
  assert.equal(
    (await request(addr, { ...input, question: 'x'.repeat(501) })).status,
    400,
  )
  assert.equal(
    (await request(addr, { ...input, question: 'x'.repeat(8192) })).status,
    413,
  )
  assert.deepEqual(
    (await request(addr, { ...input, question: '观星地图' })).body,
    { recommendations: [] },
  )
  assert.equal(sent.length, 0)
  const result = await request(addr, input)
  assert.deepEqual(result.body.recommendations, [
    { name: site.name, url: site.url, reason: '适合协作', category: '绘图' },
  ])
  assert.deepEqual(JSON.parse(sent[0].messages[1].content), {
    question: input.question,
    candidates: [
      { id: 1, name: site.name, description: '绘图协作', category: '绘图' },
    ],
  })
  ai.save({ ...config, model: 'changed' })
  assert.equal(
    (await request(addr, { ...input, mode: 'answer' })).body.answer,
    '这是一段非联网回答。',
  )
  assert.equal(sent[1].model, 'changed')
  assert.deepEqual(sent[1].messages[1], {
    role: 'user',
    content: input.question,
  })
  assert.ok(!('tools' in sent[1]))
})

test('并发和频率受限；超时释放并发且不重试上游', async (t) => {
  let count = 0
  const { ai } = fixture(t, {
    timeoutMs: 15,
    perMinute: 2,
    concurrency: 1,
    upstream: (_, { signal }) => {
      count++
      return new Promise((_, reject) => {
        const timer = setTimeout(() => reject(new Error('mock hung')), 1000)
        signal.addEventListener(
          'abort',
          () => {
            clearTimeout(timer)
            reject(signal.reason)
          },
          { once: true },
        )
      })
    },
  })
  ai.save(config)
  const input = { question: '你好', mode: 'answer' }
  const first = assert.rejects(ai.search(input), { status: 504 })
  await assert.rejects(ai.search(input), { status: 429 })
  await first
  await assert.rejects(ai.search(input), { status: 504 })
  await assert.rejects(ai.search(input), { status: 429 })
  assert.equal(count, 2)
})

test('上游错误与非法响应只返回本站提示，不透出上游内容', async (t) => {
  const responses = [401, 402, 429].map(
    (status) => new Response(secret, { status }),
  )
  responses.push(completion('非 JSON 推荐 ' + secret))
  const { ai, request } = fixture(t, {
    upstream: async () => responses.shift(),
  })
  ai.save(config)
  const addr = '/api/public/ai/search'
  for (const [expected, hint] of [
    [502, /凭据无效/],
    [502, /余额不足/],
    [429, /过多/],
    [502, /格式无效/],
  ]) {
    const result = await request(addr, {
      question: '流程图',
      mode: 'recommend',
    })
    assert.equal(result.status, expected)
    assert.match(result.body.error, hint)
    assert.ok(!JSON.stringify(result).includes(secret))
  }
})
