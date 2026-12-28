import assert from 'node:assert/strict'
import test from 'node:test'
import { getSideOverviewCards } from '../src/app/themes/side/overview-cards.ts'

const group = (title, ...names) => ({
  title,
  nav: names.map((name) => ({ name })),
})

test('Side 总览保留分类顺序，统计所有分组的可见站点，并按父子 ID 使用原型简介', () => {
  const nav = [
    {
      id: 253,
      title: 'AI会话',
      nav: [group('工具', 'A', 'B'), group('接口', 'C')],
    },
    { id: 254, title: 'AI Agent', nav: [] },
  ]
  const cards = getSideOverviewCards({ id: 252, nav }, true)
  assert.deepEqual(
    cards.map(({ id, count }) => [id, count]),
    [
      [253, 3],
      [254, 0],
    ],
  )
  assert.equal(cards[0].description.kind, 'custom')
  assert.deepEqual(cards[1].description, { kind: 'empty' })
  for (const [id, zh] of [
    [999, true],
    [252, false],
  ]) {
    assert.deepEqual(getSideOverviewCards({ id, nav }, zh)[0].description, {
      kind: 'groups',
      names: ['工具', '接口'],
    })
  }
})

test('Side 总览简介优先使用非空且不重复的分组，回退到两个站名', () => {
  const longTitle = '很长的分类标题'.repeat(20)
  const root = {
    id: 1,
    nav: [
      {
        id: 2,
        title: longTitle,
        nav: [
          group('空分组'),
          group('一', 'A'),
          group('一', 'B'),
          group('二', 'C'),
          group('三', 'D'),
          group('四', 'E'),
        ],
      },
      {
        id: 3,
        title: '其他',
        nav: [group('其他', '<b>站点甲</b>', '站点甲', '站点乙', '站点丙')],
      },
    ],
  }
  const [first, second] = getSideOverviewCards(root, true)
  assert.equal(first.title, longTitle)
  assert.equal(first.count, 5)
  assert.deepEqual(first.description, {
    kind: 'groups',
    names: ['一', '二', '三'],
  })
  assert.deepEqual(second.description, {
    kind: 'examples',
    names: ['站点甲', '站点乙'],
  })
  assert.deepEqual(getSideOverviewCards({ id: 2, nav: [] }, true), [])
})
