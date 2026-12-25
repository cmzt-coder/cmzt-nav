import { DestroyRef, Injectable, inject, signal } from '@angular/core'
import {
  historyKey,
  readSearchHistory,
  recordSearch,
  type SearchSource,
} from './search-history'

function readLocalHistory() {
  try {
    return readSearchHistory(localStorage.getItem(historyKey))
  } catch {
    return []
  }
}

@Injectable({ providedIn: 'root' })
export class SearchHistory {
  private readonly saved = signal(readLocalHistory())
  readonly entries = this.saved.asReadonly()

  constructor() {
    const update = (event: StorageEvent) => {
      if (event.key === historyKey || event.key === null)
        this.saved.set(readLocalHistory())
    }
    window.addEventListener('storage', update)
    inject(DestroyRef).onDestroy(() =>
      window.removeEventListener('storage', update),
    )
  }

  record(question: string, source: SearchSource) {
    const before = this.saved()
    const next = recordSearch(before, question, source)
    if (next === before) return
    this.saved.set(next)
    try {
      localStorage.setItem(historyKey, JSON.stringify(next))
    } catch {
      // 禁用浏览器存储时仍可在本页查看本次会话的历史。
    }
  }
}
