import { randomBytes } from 'node:crypto'
import {
  chmodSync,
  closeSync,
  existsSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { prepareDirectory } from './directory.mjs'

const themes = ['Side', 'Shortcut']
// 读取旧快照时忽略已下线的主题和页脚配置。
const retiredSettings = new Set([
  'footerContent',
  'sideFooterHTML',
  'appCardStyle',
  'appDocTitle',
  'lightCardStyle',
  'lightOverType',
  'lightImages',
  'lightFooterHTML',
  'lightDocTitle',
  'simThemeImages',
  'simThemeDesc',
  'simThemeHeight',
  'simThemeAutoplay',
  'simCardStyle',
  'simTitle',
  'simOverType',
  'simFooterHTML',
  'simDocTitle',
  'superTitle',
  'superOverType',
  'superCardStyle',
  'superImages',
  'superFooterHTML',
  'superDocTitle',
])

function normalizeSettings(settings) {
  const normalized = { ...settings }
  for (const field of retiredSettings) delete normalized[field]
  if (!themes.includes(normalized.theme)) normalized.theme = 'Side'
  if (![...themes, 'Current'].includes(normalized.appTheme)) {
    normalized.appTheme = 'Current'
  }
  return normalized
}

function normalizeSnapshot(snapshot) {
  return { ...snapshot, settings: normalizeSettings(snapshot.settings) }
}
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'))
const category = (item) => Array.isArray(item.nav)
const invalid = (message) => {
  throw new AdminError(400, message)
}

export class AdminError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function atomicWrite(path, content) {
  const temporary = `${path}.${randomBytes(8).toString('hex')}.tmp`
  const fd = openSync(temporary, 'wx', 0o600)
  try {
    try {
      writeFileSync(fd, content)
      fsyncSync(fd)
    } finally {
      closeSync(fd)
    }
    renameSync(temporary, path)
  } finally {
    if (existsSync(temporary)) unlinkSync(temporary)
  }
}

function validateDirectory(items, depth = 1) {
  if (!Array.isArray(items)) invalid('分类内容必须是列表。')
  for (const item of items) {
    if (!item || !Number.isSafeInteger(item.id)) invalid('目录条目编号无效。')
    if (category(item)) {
      if (depth > 3 || typeof item.title !== 'string')
        invalid('前台支持三级分类。')
      validateDirectory(item.nav, depth + 1)
    } else if (
      depth !== 4 ||
      typeof item.name !== 'string' ||
      typeof item.url !== 'string'
    ) {
      invalid('网站必须位于三级分类下。')
    }
  }
}

function validateSnapshot(snapshot) {
  if (
    !Number.isSafeInteger(snapshot.version) ||
    snapshot.version < 1 ||
    !snapshot.settings ||
    !Array.isArray(snapshot.search?.list) ||
    !Array.isArray(snapshot.tags)
  ) {
    invalid('数据快照格式错误。')
  }
  validateDirectory(snapshot.directory)
  return snapshot
}

function text(value, label, limit, required = false) {
  if (
    typeof value !== 'string' ||
    value.length > limit ||
    (required && !value.trim())
  ) {
    invalid(`${label}${required ? '不能为空，且' : ''}最多 ${limit} 个字符。`)
  }
  return value.trim()
}

function webUrl(value) {
  const url = text(value, '网站地址', 4096, true)
  let parsed
  try {
    parsed = new URL(url)
  } catch {
    invalid('请输入有效的 HTTP 或 HTTPS 地址。')
  }
  if (
    !['http:', 'https:'].includes(parsed.protocol) ||
    parsed.username ||
    parsed.password
  ) {
    invalid('请输入有效的 HTTP 或 HTTPS 地址。')
  }
  return url
}

// 源记录存在重复 ID，用版本号和索引路径共同定位需要修改的唯一条目。
function locate(directory, path) {
  if (
    !Array.isArray(path) ||
    path.length > 4 ||
    path.some((index) => !Number.isSafeInteger(index) || index < 0)
  ) {
    invalid('目录位置无效。')
  }
  let list = directory
  for (const index of path.slice(0, -1)) {
    if (!Array.isArray(list) || index >= list.length)
      invalid('目录位置已失效。')
    list = list[index].nav
  }
  if (!path.length) return null
  const index = path.at(-1)
  if (!Array.isArray(list) || index >= list.length) invalid('目录位置已失效。')
  return { item: list[index], index, list }
}

function children(directory, path) {
  if (Array.isArray(path) && path.length === 0) return directory
  const target = locate(directory, path)
  if (!target || !category(target.item)) invalid('请选择一个分类。')
  return target.item.nav
}

function nextId(items) {
  let maximum = 0
  function visit(list) {
    for (const item of list) {
      maximum = Math.max(maximum, item.id)
      if (category(item)) visit(item.nav)
    }
  }
  visit(items)
  return maximum + 1
}

function applyFields(item, fields, tags) {
  if (
    !fields ||
    typeof fields !== 'object' ||
    typeof fields.hidden !== 'boolean'
  )
    invalid('编辑字段无效。')
  item.ownVisible = fields.hidden
  if (category(item)) {
    item.title = text(fields.name, '分类名称', 120, true)
    return
  }
  item.name = text(fields.name, '网站名称', 200, true)
  if (item.url !== fields.url) item.url = webUrl(fields.url)
  if (item.desc !== fields.desc) item.desc = text(fields.desc, '描述', 3000)
  if (item.icon !== fields.icon) {
    const icon = text(fields.icon, '图标地址', 4096)
    item.icon = icon ? webUrl(icon) : ''
  }
  if (fields.tags !== undefined) {
    if (!Array.isArray(fields.tags) || fields.tags.length > 50)
      invalid('最多可设置 50 个标签。')
    const existing = item.tags ?? []
    item.tags = fields.tags.map((tag) => {
      if (
        !tag ||
        (!tags.some(({ id }) => String(id) === String(tag.id)) &&
          !existing.some(({ id }) => String(id) === String(tag.id)))
      )
        invalid('所选标签不存在。')
      const prior = existing.find(({ id }) => String(id) === String(tag.id))
      if (prior?.url === tag.url) return prior
      const url = text(tag.url, '标签地址', 4096)
      return { ...prior, id: prior?.id ?? tag.id, url: url ? webUrl(url) : '' }
    })
  }
}

function updateDirectory(snapshot, change) {
  const { directory } = snapshot
  const { action, path, parent, position, fields } = change
  if (action === 'create') {
    if (!['category', 'website'].includes(change.kind))
      invalid('未知条目类型。')
    const target = children(directory, parent)
    const item =
      change.kind === 'category'
        ? { id: nextId(directory), icon: '', nav: [] }
        : { id: nextId(directory), icon: '', tags: [] }
    applyFields(item, fields, snapshot.tags)
    target.push(item)
    return [...parent, target.length - 1]
  }
  const entry = locate(directory, path)
  if (!entry) invalid('请选择一个条目。')
  const { item, list, index } = entry
  if (action === 'edit') {
    applyFields(item, fields, snapshot.tags)
    return path
  }
  if (action === 'delete') {
    list.splice(index, 1)
    return path.slice(0, -1)
  }
  if (action !== 'move') invalid('未知目录操作。')
  const destination = children(directory, parent)
  if (
    parent.length >= path.length &&
    path.every((part, offset) => part === parent[offset])
  ) {
    invalid('不能将分类移入自身或其后代。')
  }
  const sameParent = destination === list
  const maxPosition = destination.length - Number(sameParent)
  const insert = position ?? maxPosition
  if (!Number.isSafeInteger(insert) || insert < 0 || insert > maxPosition)
    invalid('排序位置无效。')
  const resolvedParent = [...parent]
  const parentDepth = path.length - 1
  if (
    !sameParent &&
    parent.length > parentDepth &&
    path.slice(0, -1).every((part, i) => part === parent[i]) &&
    parent[parentDepth] > index
  ) {
    resolvedParent[parentDepth] -= 1
  }
  list.splice(index, 1)
  destination.splice(insert, 0, item)
  return [...resolvedParent, insert]
}

function updateSettings(snapshot, change) {
  const { title, theme, appTheme, openSearch, engines } = change
  if (!themes.includes(theme) || ![...themes, 'Current'].includes(appTheme))
    invalid('请选择有效的主题。')
  if (
    typeof openSearch !== 'boolean' ||
    !Array.isArray(engines) ||
    engines.length !== snapshot.search.list.length
  ) {
    invalid('搜索配置无效。')
  }
  const used = new Set()
  const list = engines.map((entry) => {
    const index = entry?.index
    const engine = snapshot.search.list[index]
    if (
      !Number.isInteger(index) ||
      !engine ||
      used.has(index) ||
      typeof entry.blocked !== 'boolean'
    ) {
      invalid('搜索引擎顺序无效。')
    }
    used.add(index)
    return { ...engine, blocked: entry.blocked }
  })
  if (openSearch && !list.some((engine) => !engine.blocked))
    invalid('开启搜索时至少启用一个搜索引擎。')
  Object.assign(snapshot.settings, {
    title: text(title, '站点名称', 120, true),
    theme,
    appTheme,
    openSearch,
  })
  snapshot.search.list = list
}

function updatePins(snapshot, change) {
  if (change.action === 'dock') {
    const { count } = change
    if (!Number.isSafeInteger(count) || count < 0 || count > 20)
      invalid('桌面 Dock 数量必须是 0 到 20 的整数。')
    snapshot.settings.shortcutDockCount = count
    return
  }

  if (change.action !== 'website') invalid('置顶操作无效。')
  const entry = locate(snapshot.directory, change.path)
  if (!entry || category(entry.item)) invalid('请选择一个网站。')
  const { side, shortcut, index } = change
  if (typeof side !== 'boolean' || typeof shortcut !== 'boolean')
    invalid('请选择有效的置顶主题。')
  if (index !== null && !Number.isSafeInteger(index))
    invalid('置顶顺序必须为整数或留空。')

  const { item } = entry
  item.top = side || shortcut
  item.topTypes = [...(side ? [1] : []), ...(shortcut ? [2] : [])]
  if (index === null) delete item.index
  else item.index = index
}

export function openAdminStore(folder, seeds) {
  mkdirSync(folder, { recursive: true, mode: 0o700 })
  chmodSync(folder, 0o700)
  const statePath = join(folder, 'state.json')
  const backupPath = join(folder, 'state.previous.json')
  const passwordPath = join(folder, 'admin-password.txt')
  const save = (path, snapshot) =>
    atomicWrite(
      path,
      `${JSON.stringify(normalizeSnapshot(validateSnapshot(snapshot)), null, 2)}\n`,
    )
  const read = () => normalizeSnapshot(validateSnapshot(readJson(statePath)))
  const resetPassword = () =>
    atomicWrite(passwordPath, `${randomBytes(24).toString('base64url')}\n`)

  if (!existsSync(statePath)) {
    if (existsSync(backupPath))
      throw new Error('主快照缺失，请先执行 npm run admin:restore。')
    save(statePath, {
      version: 1,
      directory: readJson(join(seeds, 'db.json')),
      settings: readJson(join(seeds, 'settings.json')),
      search: readJson(join(seeds, 'search.json')),
      tags: readJson(join(seeds, 'tag.json')),
    })
  }
  if (!existsSync(passwordPath)) resetPassword()
  chmodSync(passwordPath, 0o600)

  return {
    read,
    passwordPath,
    readPassword: () => readFileSync(passwordPath, 'utf8').trim(),
    resetPassword,
    restore() {
      const previous = validateSnapshot(readJson(backupPath))
      let version = previous.version
      try {
        version = Math.max(version, read().version)
      } catch {
        /* 备份也可恢复损坏的主快照。 */
      }
      save(statePath, { ...previous, version: version + 1 })
    },
    update(section, change) {
      const current = read()
      if (!change || change.version !== current.version) {
        throw new AdminError(409, '数据已由另一窗口更新，请重新加载后再保存。')
      }
      const updated = structuredClone(current)
      let path
      if (section === 'directory') path = updateDirectory(updated, change)
      else if (section === 'settings') updateSettings(updated, change)
      else if (section === 'pins') updatePins(updated, change)
      else invalid('配置类型无效。')
      updated.version += 1
      validateSnapshot(updated)
      save(backupPath, current)
      save(statePath, updated)
      return { ...updated, path }
    },
    publicView() {
      const { directory, settings, search } = read()
      const projected = prepareDirectory(directory)
      return { ...projected, settings, search }
    },
  }
}
