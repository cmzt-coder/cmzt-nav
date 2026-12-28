import type { INavProps } from '../../core/types/index.ts'

// 仅显式分类链接打开分类页；浏览器记住的上次分类不改变首页。
export function resolveSideCategory(
  tree: INavProps[],
  id: unknown,
  parentId?: unknown,
) {
  const numericId = parseId(id)
  if (numericId === null) return null
  const parent = parseId(parentId)
  if (parentId != null && parent === null) return null
  for (const [oneIndex, root] of tree.entries()) {
    if (parent !== null && root.id !== parent) continue
    for (const [twoIndex, category] of root.nav.entries()) {
      const direct =
        category.id === numericId ||
        (parent === null && twoIndex === 0 && root.id === numericId)
      const groupId = direct
        ? null
        : category.nav.find((group) => group.id === numericId)?.id
      if (direct || groupId != null)
        return { root, category, oneIndex, twoIndex, groupId: groupId ?? null }
    }
  }
  return null
}

// 总览单独使用 root，旧版 id 深链接仍由原解析器处理。
export function resolveSideRoot(tree: INavProps[], id: unknown) {
  const numericId = parseId(id)
  if (numericId === null) return null
  return tree.find((root) => root.id === numericId) ?? null
}

function parseId(value: unknown) {
  if (
    typeof value !== 'number' &&
    (typeof value !== 'string' || !/^\d+$/.test(value))
  )
    return null
  const id = Number(value)
  return Number.isSafeInteger(id) && id >= 0 ? id : null
}
