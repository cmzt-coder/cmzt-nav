import { Injectable, signal } from '@angular/core'

export type AiMode = 'recommend' | 'answer'
interface Recommendation {
  name: string
  category: string
  url: string
  reason: string
}
type Result =
  | { loading: true }
  | { error: string }
  | { recommendations: Recommendation[] }
  | { answer: string }

// 应用内切换主题时复用这一次的问题和结果；不写入浏览器存储。
@Injectable({ providedIn: 'root' })
export class AiSearch {
  readonly question = signal('')
  readonly mode = signal<AiMode>('recommend')
  readonly open = signal(false)
  readonly results = signal<Partial<Record<AiMode, Result>>>({})
  private revision = 0

  start(question: string) {
    if (question !== this.question()) {
      this.revision++
      this.question.set(question)
      this.results.set({})
    }
    this.open.set(true)
    this.select('recommend')
  }

  select(mode: AiMode) {
    this.mode.set(mode)
    if (!this.results()[mode]) void this.load(mode)
  }

  retry() {
    const mode = this.mode()
    if (this.results()[mode] && 'error' in this.results()[mode]!)
      void this.load(mode)
  }

  private async load(mode: AiMode) {
    const revision = this.revision
    const question = this.question()
    const set = (result: Result) => {
      if (this.revision === revision)
        this.results.update((items) => ({ ...items, [mode]: result }))
    }
    set({ loading: true })
    try {
      const response = await fetch('/api/public/ai/search', {
        method: 'POST',
        cache: 'no-store',
        credentials: 'omit',
        redirect: 'error',
        headers: { 'Content-Type': 'application/json', 'ngsw-bypass': 'true' },
        body: JSON.stringify({ question, mode }),
      })
      const data = await response.json()
      if (!response.ok) {
        set({
          error:
            typeof data?.error === 'string'
              ? data.error
              : 'AI 暂不可用，请稍后再试。',
        })
      } else if (mode === 'recommend' && Array.isArray(data?.recommendations)) {
        set({ recommendations: data.recommendations })
      } else if (mode === 'answer' && typeof data?.answer === 'string') {
        set({ answer: data.answer })
      } else {
        set({ error: 'AI 暂不可用，请稍后再试。' })
      }
    } catch {
      set({ error: '无法连接本站 AI 接口，普通搜索仍可使用。' })
    }
  }
}
