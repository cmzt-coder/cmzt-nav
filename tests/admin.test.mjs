import assert from 'node:assert/strict'
import {
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { createApi } from '../scripts/lib/admin-http.mjs'
import { openAdminStore } from '../scripts/lib/admin-store.mjs'

const seeds = fileURLToPath(new URL('../data/', import.meta.url))
const origin = 'http://127.0.0.1:7003'

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'cmzt-admin-test-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return { dir, store: openAdminStore(dir, seeds) }
}

test('目录写入兼容现有 ID，隐藏整棵子树，避免过期写入并可恢复上一版', (t) => {
  const { dir, store } = fixture(t)
  const before = store.read()
  assert.deepEqual(
    before.directory,
    JSON.parse(readFileSync(join(seeds, 'db.json'), 'utf8')),
  )
  const count = store.publicView().websites.length
  const hidden = store.update('directory', {
    version: before.version,
    action: 'edit',
    path: [0],
    fields: { name: before.directory[0].title, hidden: true },
  })
  assert.ok(store.publicView().websites.length < count)
  assert.ok(
    !store
      .publicView()
      .directory.some((item) => item.title === before.directory[0].title),
  )
  assert.throws(() => store.update('directory', { version: before.version }), {
    status: 409,
  })
  assert.throws(
    () =>
      store.update('directory', {
        version: hidden.version,
        action: 'move',
        path: [0],
        parent: [0, 0],
      }),
    { status: 400 },
  )
  assert.equal(openAdminStore(dir, seeds).read().version, hidden.version)
  assert.equal(statSync(store.passwordPath).mode & 0o777, 0o600)
  writeFileSync(join(dir, 'state.json'), '模拟损坏')
  store.restore()
  assert.equal(store.publicView().websites.length, count)
})

test('网站支持创建、修改、移动、排序与删除，设置更新进入访客视图', (t) => {
  const { store } = fixture(t)
  const update = (section, change) =>
    store.update(section, { version: store.read().version, ...change })
  const parent = [0, 0, 0]
  const fields = {
    name: '测试网站',
    url: 'https://example.test',
    icon: '',
    desc: '',
    hidden: false,
  }
  const inserted = update('directory', {
    action: 'create',
    kind: 'website',
    parent,
    fields,
  })
  const index = inserted.path.at(-1)
  assert.equal(inserted.directory[0].nav[0].nav[0].nav[index].name, fields.name)
  update('directory', {
    action: 'edit',
    path: inserted.path,
    fields: { ...fields, name: '已编辑' },
  })
  const reordered = update('directory', {
    action: 'move',
    path: inserted.path,
    parent,
    position: 0,
  })
  assert.equal(reordered.directory[0].nav[0].nav[0].nav[0].name, '已编辑')
  const target = [1, 0, 0]
  const moved = update('directory', {
    action: 'move',
    path: reordered.path,
    parent: target,
  })
  assert.equal(moved.directory[1].nav[0].nav[0].nav.at(-1).name, '已编辑')
  update('directory', { action: 'delete', path: moved.path })
  assert.ok(!store.publicView().websites.some(({ name }) => name === '已编辑'))
  const engines = store
    .read()
    .search.list.map((item, index) => ({
      index,
      blocked: index === 0 || item.blocked,
    }))
    .reverse()
  update('settings', {
    title: '测试导航',
    theme: 'Shortcut',
    appTheme: 'Side',
    openSearch: false,
    engines,
  })
  const site = store.publicView()
  assert.equal(site.settings.title, '测试导航')
  assert.equal(site.settings.theme, 'Shortcut')
  assert.equal(site.settings.appTheme, 'Side')
  for (const [theme, appTheme] of [
    ['Light', 'Current'],
    ['Side', 'App'],
  ]) {
    assert.throws(
      () =>
        update('settings', {
          title: '测试导航',
          theme,
          appTheme,
          openSearch: false,
          engines,
        }),
      { status: 400 },
    )
  }
  assert.equal(site.settings.openSearch, false)
  assert.equal(site.search.list.at(-1).blocked, true)
})

test('旧快照回落到保留主题并清理已下线的主题和页脚配置', (t) => {
  const { dir, store } = fixture(t)
  const file = join(dir, 'state.json')
  const legacy = JSON.parse(readFileSync(file, 'utf8'))
  legacy.settings.theme = 'Super'
  legacy.settings.appTheme = 'App'
  legacy.settings.superTitle = '旧主题标题'
  legacy.settings.footerContent = '<p>旧页脚</p>'
  legacy.settings.sideFooterHTML = '<p>Side 旧页脚</p>'
  legacy.settings.lightImages = [{ src: 'old.png', url: '' }]
  writeFileSync(file, JSON.stringify(legacy))
  const migrated = openAdminStore(dir, seeds).read()
  assert.equal(migrated.settings.theme, 'Side')
  assert.equal(migrated.settings.appTheme, 'Current')
  assert.ok(!('superTitle' in migrated.settings))
  for (const field of ['footerContent', 'sideFooterHTML']) {
    assert.ok(!(field in migrated.settings))
    assert.ok(!(field in store.publicView().settings))
  }
  assert.ok(!('lightImages' in migrated.settings))
  assert.ok('shortcutTitle' in migrated.settings)
  assert.equal(store.publicView().settings.theme, 'Side')
})

test('首页置顶更新不改变分类与隐藏状态，支持取消置顶和独立调整 Dock', (t) => {
  const { store } = fixture(t)
  const update = (change) =>
    store.update('pins', { version: store.read().version, ...change })
  const path = [0, 0, 0, 0]
  const entry = (state) => state.directory[0].nav[0].nav[0].nav[0]
  const before = store.read()
  const original = entry(before)
  const change = {
    action: 'website',
    path,
    side: true,
    shortcut: true,
    index: -12,
  }
  const pinned = update(change)
  assert.deepEqual(entry(pinned), {
    ...original,
    top: true,
    topTypes: [1, 2],
    index: -12,
  })
  assert.deepEqual(entry(store.publicView()).topTypes, [1, 2])
  assert.throws(() => update({ ...change, path: [0] }), { status: 400 })
  assert.throws(() => update({ ...change, index: 1.5 }), { status: 400 })
  assert.throws(() => update({ ...change, shortcut: 2 }), { status: 400 })
  assert.throws(
    () => store.update('pins', { ...change, version: before.version }),
    { status: 409 },
  )
  for (const count of [-1, 21, 1.5, '5', null]) {
    assert.throws(() => update({ action: 'dock', count }), { status: 400 })
  }
  const dock = update({ action: 'dock', count: 0 })
  assert.equal(store.publicView().settings.shortcutDockCount, 0)
  assert.deepEqual(dock.directory, pinned.directory)
  const cleared = update({
    ...change,
    side: false,
    shortcut: false,
    index: null,
  })
  assert.equal(entry(cleared).top, false)
  assert.deepEqual(entry(cleared).topTypes, [])
  assert.ok(!('index' in entry(cleared)))
  assert.equal(entry(cleared).ownVisible, original.ownVisible)
})

test('只有已登录的同源管理员可以保存，退出与密码重置使会话失效', async (t) => {
  const { store } = fixture(t)
  const api = createApi(store, origin)
  async function request(path, { method = 'GET', headers = {}, body } = {}) {
    const incoming = Readable.from(
      body ? [Buffer.from(JSON.stringify(body))] : [],
    )
    incoming.method = method
    incoming.headers = { 'content-type': 'application/json', ...headers }
    const result = {}
    await api(
      incoming,
      {
        writeHead(status, responseHeaders) {
          Object.assign(result, { status, headers: responseHeaders })
        },
        end(value) {
          result.body = JSON.parse(value)
        },
      },
      path,
    )
    return result
  }
  const publicSite = await request('/api/public/site')
  assert.equal(publicSite.status, 200)
  assert.equal(publicSite.headers['Cache-Control'], 'no-store')
  assert.equal(publicSite.headers['Set-Cookie'], undefined)
  assert.equal((await request('/api/admin/state')).status, 401)
  const pinChange = { version: store.read().version, action: 'dock', count: 6 }
  assert.equal(
    (
      await request('/api/admin/pins', {
        method: 'POST',
        headers: { origin },
        body: pinChange,
      })
    ).status,
    401,
  )

  const signIn = () =>
    request('/api/admin/login', {
      method: 'POST',
      headers: { origin },
      body: { password: store.readPassword() },
    })
  const loggedIn = await signIn()
  assert.equal(loggedIn.status, 200)
  assert.match(
    loggedIn.headers['Set-Cookie'],
    /Path=\/api\/admin; HttpOnly; SameSite=Strict/,
  )
  const cookie = loggedIn.headers['Set-Cookie'].split(';')[0]
  assert.equal(
    (await request('/api/admin/state', { headers: { cookie } })).status,
    200,
  )
  assert.equal(
    (
      await request('/api/admin/settings', {
        method: 'POST',
        headers: { cookie },
        body: {},
      })
    ).status,
    403,
  )
  assert.equal(
    (
      await request('/api/admin/pins', {
        method: 'POST',
        headers: { cookie },
        body: pinChange,
      })
    ).status,
    403,
  )
  assert.equal(
    (
      await request('/api/admin/pins', {
        method: 'POST',
        headers: { origin, cookie },
        body: pinChange,
      })
    ).status,
    200,
  )
  assert.equal(
    (await request('/api/public/site')).body.settings.shortcutDockCount,
    6,
  )
  const logout = await request('/api/admin/logout', {
    method: 'POST',
    headers: { origin, cookie },
  })
  assert.equal(logout.status, 200)
  assert.equal(
    (await request('/api/admin/state', { headers: { cookie } })).status,
    401,
  )
  const nextCookie = (await signIn()).headers['Set-Cookie'].split(';')[0]
  store.resetPassword()
  assert.equal(
    (await request('/api/admin/state', { headers: { cookie: nextCookie } }))
      .status,
    401,
  )
})
