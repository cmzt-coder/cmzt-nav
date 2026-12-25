import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { prepareDirectory } from '../scripts/lib/directory.mjs'

test('隐藏分类及其后代不会进入目录、搜索或计数使用的静态数据', () => {
  const source = [
    { id: 1, title: '工具', nav: [
      { id: 2, title: '开发', nav: [
        { id: 3, url: 'https://example.com/a', name: 'A' },
        { id: 4, url: 'https://example.com/hidden', name: 'Hidden', ownVisible: true },
        { id: 5, url: 'https://example.com/b', name: 'B', tags: [{ id: 101, url: '' }] },
      ] },
      { id: 6, title: '隐藏分类', ownVisible: true, nav: [
        { id: 7, url: 'https://example.com/private', name: 'Private' },
      ] },
    ] },
    { id: 8, title: '隐藏顶层', ownVisible: true, nav: [] },
  ]
  const before = structuredClone(source)
  const { directory, websites } = prepareDirectory(source)
  assert.deepEqual(source, before)
  assert.deepEqual(directory.map((item) => item.id), [1])
  assert.deepEqual(directory[0].nav.map((item) => item.id), [2])
  assert.deepEqual(directory[0].nav[0].nav, websites)
  assert.deepEqual(websites.map((item) => item.id), [3, 5])
  assert.deepEqual(websites[0].breadcrumb, ['工具', '开发'])
  assert.deepEqual(websites[0].tags, [])
  assert.deepEqual(websites[1].tags, before[0].nav[0].nav[2].tags)
})

test('访客目录保留当前快照中分类、顺序和所有公开网站字段', () => {
  const source = JSON.parse(readFileSync(new URL('../data/db.json', import.meta.url), 'utf8'))
  const { directory, websites } = prepareDirectory(source)
  const ids = []
  function assertProjection(original, visible) {
    const expected = original.filter((item) => !item.ownVisible)
    assert.equal(visible.length, expected.length)
    for (const [index, item] of expected.entries()) {
      if (Array.isArray(item.nav)) {
        const { nav, ...category } = item
        const { nav: children, ...fields } = visible[index]
        assert.deepEqual(fields, category)
        assertProjection(nav, children)
      } else {
        const { breadcrumb, tags, ...fields } = visible[index]
        const { tags: sourceTags, ...sourceFields } = item
        assert.deepEqual(fields, sourceFields)
        assert.deepEqual(tags, sourceTags ?? [])
        assert.ok(breadcrumb.length > 0)
        ids.push(item.id)
      }
    }
  }
  assertProjection(source, directory)
  assert.deepEqual(websites.map((website) => website.id), ids)
})
