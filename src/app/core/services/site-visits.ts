import { Injectable, signal } from '@angular/core'
import { SELF_SYMBOL } from '@/core/constants/symbol'

const storageKey = 'cmzt.site-visits.v1'
const dayMs = 86_400_000
const today = () => Math.floor((Date.now() + 8 * 3_600_000) / dayMs)
type Visit = { total: number; days: Record<string, number> }

export function siteUrl(value: string): string | null {
  try {
    const url = new URL(value.startsWith(SELF_SYMBOL) ? value.slice(1) : value)
    return url.protocol === 'https:' || url.protocol === 'http:'
      ? url.href
      : null
  } catch {
    return null
  }
}

function readVisits(): Record<string, Visit> {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    if (!stored || typeof stored !== 'object' || Array.isArray(stored))
      return {}
    return Object.fromEntries(
      Object.entries(stored).filter(
        ([url, entry]) =>
          siteUrl(url) === url &&
          Number.isSafeInteger(entry?.total) &&
          entry.total > 0 &&
          entry.days &&
          typeof entry.days === 'object' &&
          !Array.isArray(entry.days),
      ),
    )
  } catch {
    return {}
  }
}

@Injectable({ providedIn: 'root' })
export class SiteVisitsService {
  private readonly visits = signal(readVisits())

  constructor() {
    window.addEventListener('storage', (event) => {
      if (event.key === storageKey || event.key === null)
        this.visits.set(readVisits())
    })
  }

  record(url: string) {
    const key = siteUrl(url)
    if (!key) return
    const day = today()
    const current = this.visits()
    const previous = current[key]
    const days = Object.fromEntries(
      Object.entries(previous?.days ?? {}).filter(
        ([date]) => Number(date) >= day - 6,
      ),
    )
    days[day] = (Number(days[day]) || 0) + 1
    const next = {
      ...current,
      [key]: { total: (previous?.total ?? 0) + 1, days },
    }
    this.visits.set(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      // 浏览器存储不可用时保留当前页的计数。
    }
  }

  count(url: string, cumulative: boolean, day: number) {
    const entry = this.visits()[url]
    if (!entry) return 0
    if (cumulative) return entry.total
    return Object.entries(entry.days).reduce(
      (sum, [date, count]) =>
        Number(date) >= day - 6 &&
        Number(date) <= day &&
        Number.isSafeInteger(count) &&
        count > 0
          ? sum + count
          : sum,
      0,
    )
  }
}
