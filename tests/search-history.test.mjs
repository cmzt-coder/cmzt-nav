import assert from 'node:assert/strict'
import test from 'node:test'
import {
  readSearchHistory,
  recordSearch,
  sortSearchHistory,
} from '../src/app/features/search/search/search-history.ts'

const site = { mode: 'site', filter: 2 }
const ai = { mode: 'ai' }

test('合并大小写与连续空白，保留末次检索模式并计次', () => {
  const first = recordSearch([], '  MDN   Web   ', site, 1)
  const second = recordSearch(first, 'mdn web', ai, 2)
  assert.deepEqual(second, [
    { key: 'mdn web', text: 'mdn web', mode: 'ai', at: 2, count: 2 },
  ])
  assert.equal(first[0].filter, 2)
  assert.equal(recordSearch(second, '  ', site), second)
  assert.equal(recordSearch(second, 'a'.repeat(501), site), second)
})

test('最近与次数各取十条；次数相同按最近排列；浏览记录有容量上限', () => {
  let items = recordSearch([], '较早但常用', site, 1)
  items = recordSearch(items, '较早但常用', site, 2)
  for (let i = 0; i < 11; i++)
    items = recordSearch(items, `站点${i}`, site, i + 3)
  const recent = sortSearchHistory(items, 'recent')
  const popular = sortSearchHistory(items, 'count')
  assert.equal(recent.length, 10)
  assert.equal(recent[0].text, '站点10')
  assert.equal(popular[0].text, '较早但常用')
  assert.deepEqual(recent.slice(0, 9), popular.slice(1))
  for (let i = 0; i < 101; i++)
    items = recordSearch(items, `额外${i}`, ai, 100 + i)
  assert.equal(items.length, 100)
  assert.equal(items.at(-1).text, '额外1')
})

test('恢复历史时校验模式与字段，仅复用浏览器存储的有效记录', () => {
  const entry = recordSearch([], 'Chrome', site, 4)[0]
  assert.deepEqual(
    readSearchHistory(
      JSON.stringify([
        entry,
        { ...entry, key: '伪造索引' },
        { ...entry, text: '错误模式', mode: 'other' },
        { ...entry, text: '错误时间', at: 9e15 },
        { ...entry, text: '错误次数', count: '1' },
        { ...entry, text: '无有效筛选', filter: null },
        null,
      ]),
    ),
    [entry],
  )
  assert.deepEqual(readSearchHistory('{'), [])
})
