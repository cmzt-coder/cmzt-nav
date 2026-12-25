// 将维护用快照投影为访客目录，保留排序并补齐搜索结果的面包屑。
export function prepareDirectory(source) {
  const websites = []

  function project(items, path = []) {
    if (!Array.isArray(items)) {
      throw new TypeError('目录及分类的 nav 必须为数组')
    }

    return items.flatMap((item) => {
      if (item.ownVisible) return []
      if (Array.isArray(item.nav)) {
        return [{ ...item, nav: project(item.nav, [...path, item.title]) }]
      }
      if (typeof item.url !== 'string' || typeof item.name !== 'string') {
        throw new TypeError(`网站 ${item.id} 缺少 url 或 name`)
      }

      const website = { ...item, tags: item.tags ?? [], breadcrumb: path }
      websites.push(website)
      return [website]
    })
  }

  return { directory: project(source), websites }
}
