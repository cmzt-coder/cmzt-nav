// 只保留当前浏览器中的显式检索；排序不改变保存顺序。
export type SearchSource = { mode: 'site'; filter: number } | { mode: 'ai' }
export type SearchOrder = 'recent' | 'count'
export type SearchEntry = SearchSource & {
  key: string
  text: string
  at: number
  count: number
}

export const historyKey = 'cmzt.search-history.v1'
const storageLimit = 100
const viewLimit = 10
const normalize = (text: string) => text.trim().replace(/\s+/g, ' ')
const recent = (a: SearchEntry, b: SearchEntry) => b.at - a.at

export function readSearchHistory(raw: string | null): SearchEntry[] {
  try {
    const data: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(data)) return []
    const unique = new Map<string, SearchEntry>()
    for (const item of data.slice(0, storageLimit)) {
      if (
        typeof item?.text !== 'string' ||
        item.text.length > 500 ||
        !Number.isSafeInteger(item.at) ||
        item.at < 0 ||
        item.at > 8.64e15 ||
        !Number.isSafeInteger(item.count) ||
        item.count < 1
      )
        continue
      const source: SearchSource | null =
        item.mode === 'ai'
          ? { mode: 'ai' }
          : item.mode === 'site' && Number.isSafeInteger(item.filter)
            ? { mode: 'site', filter: item.filter }
            : null
      const text = normalize(item.text)
      const key = text.toLowerCase()
      if (!source || !key || unique.has(key)) continue
      unique.set(key, { ...source, text, key, at: item.at, count: item.count })
    }
    return [...unique.values()].sort(recent)
  } catch {
    return []
  }
}

export function recordSearch(
  entries: SearchEntry[],
  question: string,
  source: SearchSource,
  at = Date.now(),
): SearchEntry[] {
  const text = normalize(question)
  if (!text || text.length > 500) return entries
  const key = text.toLowerCase()
  const count = (entries.find((item) => item.key === key)?.count ?? 0) + 1
  return [
    {
      ...source,
      key,
      text,
      at,
      count: Math.min(count, Number.MAX_SAFE_INTEGER),
    },
    ...entries.filter((item) => item.key !== key),
  ]
    .sort(recent)
    .slice(0, storageLimit)
}

export function sortSearchHistory(entries: SearchEntry[], order: SearchOrder) {
  return [...entries]
    .sort(
      order === 'count' ? (a, b) => b.count - a.count || recent(a, b) : recent,
    )
    .slice(0, viewLimit)
}
