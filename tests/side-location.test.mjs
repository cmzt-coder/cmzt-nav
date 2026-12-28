import assert from 'node:assert/strict'
import test from 'node:test'
import {
  resolveSideCategory,
  resolveSideRoot,
} from '../src/app/features/directory/side-location.ts'

const tree = [
  {
    id: 1,
    title: '工具',
    nav: [
      {
        id: 11,
        title: '网络',
        nav: [
          { id: 111, title: '站点', nav: [] },
          { id: 112, title: '资料', nav: [] },
        ],
      },
      { id: 12, title: '其他', nav: [] },
    ],
  },
  { id: 2, title: '学习', nav: [{ id: 11, title: '网络笔记', nav: [] }] },
]

test('Side 裸首页和失效分类不回落为目录首项', () => {
  for (const id of [undefined, null, '', '  ', false, 'bad', '999']) {
    assert.equal(resolveSideCategory(tree, id), null)
  }
  assert.equal(resolveSideCategory(tree, '11', '999'), null)
  assert.equal(resolveSideCategory(tree, '11', 'bad'), null)
})

test('Side 分类深链按父目录区分重复 ID，旧链接仍支持分类和分组', () => {
  assert.equal(resolveSideCategory(tree, '11', '2').category.title, '网络笔记')
  assert.equal(resolveSideCategory(tree, '11').category.title, '网络')
  assert.equal(resolveSideCategory(tree, '1').category.title, '网络')
  assert.equal(resolveSideCategory(tree, '112').category.title, '网络')
  assert.equal(resolveSideCategory(tree, '112').groupId, 112)
  assert.equal(resolveSideCategory(tree, '12', '1').twoIndex, 1)
})

test('Side 总览仅匹配一级分类，保持原顺序并允许空目录', () => {
  assert.equal(resolveSideRoot(tree, '1'), tree[0])
  assert.deepEqual(
    resolveSideRoot(tree, 1).nav.map(({ id }) => id),
    [11, 12],
  )
  for (const id of [null, '', '  ', false, '11', '111', '999', '1.5']) {
    assert.equal(resolveSideRoot(tree, id), null)
  }
  const empty = { id: 0, title: '空目录', nav: [] }
  assert.equal(resolveSideRoot([empty], '0'), empty)
  assert.equal(resolveSideCategory([empty], '0'), null)
})
