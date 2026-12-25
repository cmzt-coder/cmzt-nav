import {
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core'
import { WeatherCardComponent } from './weather-card.component'
import { SearchHistory } from '@/features/search/search/search-history.service'
import {
  type SearchEntry,
  type SearchOrder,
  sortSearchHistory,
} from '@/features/search/search/search-history'
import { aiEnabled, navs } from '@/core/store'
import { SiteVisitsService, siteUrl } from '@/core/services/site-visits'
import {
  chinaOffset,
  dayMs,
  lunarDayNames,
  lunarInfo,
  lunarMonthNames,
  nextAnniversary,
  solarText,
} from './calendar'

interface Anniversary {
  id: string
  name: string
  month: number
  day: number
  sample?: boolean
}

const storageKey = 'cmzt.anniversaries.v1'
const examples: Anniversary[] = [
  { id: '1', name: '张三生日', month: 3, day: 17 },
  { id: '2', name: '李四生日', month: 9, day: 8 },
  { id: '3', name: '王五生日', month: 1, day: 25 },
  { id: '4', name: '赵六生日', month: 6, day: 12 },
  { id: '5', name: '孙七生日', month: 4, day: 21 },
  { id: '6', name: '周八生日', month: 11, day: 3 },
  { id: '7', name: '吴九生日', month: 7, day: 19 },
  { id: '8', name: '郑十生日', month: 2, day: 6 },
  { id: '9', name: '陈十一生日', month: 12, day: 15 },
].map((entry) => ({ ...entry, sample: true }))

function readAnniversaries(): Anniversary[] {
  const saved = localStorage.getItem(storageKey)
  if (saved === null) return examples
  const entries = JSON.parse(saved)
  if (
    !Array.isArray(entries) ||
    !entries.every(
      (entry) =>
        entry &&
        typeof entry.id === 'string' &&
        typeof entry.name === 'string' &&
        Number.isInteger(entry.month) &&
        lunarMonthNames[entry.month - 1] &&
        Number.isInteger(entry.day) &&
        lunarDayNames[entry.day - 1],
    ) ||
    new Set(entries.map((entry) => entry.id)).size !== entries.length
  )
    throw new Error('Invalid anniversaries')
  const updated = entries.map((entry: Anniversary) => {
    if (entry.sample !== true) return entry
    const example = examples.find((item) => item.id === entry.id)
    return example && example.name !== entry.name
      ? { ...entry, name: example.name }
      : entry
  })
  if (updated.some((entry, index) => entry !== entries[index])) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated))
    } catch {
      // 存储不可写时，本次仍使用更新后的示例名称。
    }
  }
  return updated
}

@Component({
  standalone: true,
  imports: [WeatherCardComponent],
  selector: 'app-home-widgets',
  templateUrl: './index.component.html',
  styleUrl: './index.component.scss',
})
export class HomeWidgetsComponent {
  private readonly visits = inject(SiteVisitsService)
  private readonly searchHistory = inject(SearchHistory)
  private readonly historyList =
    viewChild<ElementRef<HTMLElement>>('historyList')
  readonly searchAgain = output<SearchEntry>()
  readonly aiEnabled = aiEnabled
  readonly historyOrder = signal<SearchOrder>('recent')
  readonly historyEntries = computed(() =>
    sortSearchHistory(this.searchHistory.entries(), this.historyOrder()),
  )
  private readonly historyTime = new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  private readonly historyDate = new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
  })

  changeHistoryOrder(order: SearchOrder) {
    this.historyOrder.set(order)
    const element = this.historyList()?.nativeElement
    if (element) element.scrollTop = 0
  }

  historyLabel(at: number) {
    const sameDay =
      new Date(at).toDateString() === new Date(this.clock()).toDateString()
    return `${sameDay ? '今天' : this.historyDate.format(at)} ${this.historyTime.format(at)}`
  }
  private readonly sheet = viewChild<ElementRef<HTMLElement>>('sheet')
  private readonly birthdayList =
    viewChild<ElementRef<HTMLElement>>('birthdayList')
  private readonly birthdayName =
    viewChild<ElementRef<HTMLInputElement>>('birthdayName')
  private readonly clock = signal(Date.now())
  readonly date = signal(new Date())
  readonly mode = signal(0)
  readonly modes = ['日', '月', '年']
  readonly weekdays = [...'一二三四五六日']
  readonly lunarMonths = lunarMonthNames
  readonly lunarDays = lunarDayNames
  readonly cumulative = signal(false)
  readonly managing = signal(false)
  readonly entries = signal<Anniversary[]>(examples)
  readonly status = signal('')
  readonly failedIcons = signal(new Set<string>())
  editing: string | null = null
  name = ''
  month = 1
  day = 1
  private pointer: { x: number; y: number } | null = null
  private suppressClick = false

  readonly almanac = computed(() => lunarInfo(this.date()))
  readonly term = computed(() => solarText(this.date()))
  readonly lunarYear = computed(() =>
    lunarInfo(new Date(this.date().getFullYear(), 6, 1)),
  )
  readonly monthCells = computed(() => {
    const selected = this.date()
    const year = selected.getFullYear()
    const month = selected.getMonth()
    const offset = (new Date(year, month, 1).getDay() + 6) % 7
    const today = new Date(this.clock()).toDateString()
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(year, month, 1 + index - offset)
      return {
        date,
        today: date.toDateString() === today,
        other: date.getMonth() !== month,
      }
    })
  })

  private readonly sites = computed(() => {
    const sites = new Map<string, { url: string; name: string; icon: string }>()
    for (const category of navs()) {
      if (category.ownVisible) continue
      for (const subcategory of category.nav) {
        if (subcategory.ownVisible) continue
        for (const group of subcategory.nav) {
          if (group.ownVisible) continue
          for (const site of group.nav) {
            if (site.ownVisible) continue
            const url = siteUrl(site.url)
            if (url && !sites.has(url))
              sites.set(url, { url, name: site.name, icon: site.icon })
          }
        }
      }
    }
    return [...sites.values()]
  })

  readonly ranking = computed(() => {
    const today = Math.floor((this.clock() + chinaOffset) / dayMs)
    const cumulative = this.cumulative()
    return this.sites()
      .map((site) => ({
        ...site,
        count: this.visits.count(site.url, cumulative, today),
      }))
      .filter((site) => site.count > 0)
      .sort(
        (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'),
      )
      .slice(0, 5)
  })

  readonly anniversaries = computed(() => {
    const today = Math.floor((this.clock() + chinaOffset) / dayMs)
    return this.entries()
      .map((entry) => {
        const next = nextAnniversary(entry.month, entry.day, today)
        return {
          entry,
          remaining: next === null ? null : next - today,
          gregorian:
            next === null
              ? '超出历表范围'
              : new Date(next * dayMs).toISOString().slice(0, 10),
        }
      })
      .sort((a, b) => (a.remaining ?? Infinity) - (b.remaining ?? Infinity))
  })

  constructor() {
    try {
      this.entries.set(readAnniversaries())
    } catch {
      this.status.set('无法读取已保存的纪念日。')
    }
    const refresh = () => this.clock.set(Date.now())
    const timer = window.setInterval(refresh, 30_000)
    document.addEventListener('visibilitychange', refresh)
    inject(DestroyRef).onDestroy(() => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    })
  }

  changeMode() {
    this.mode.update((mode) => (mode + 1) % this.modes.length)
    this.slide(1)
  }

  move(direction: number) {
    const date = new Date(this.date())
    const mode = this.mode()
    if (mode === 0) {
      date.setDate(date.getDate() + direction)
    } else {
      const day = date.getDate()
      date.setDate(1)
      if (mode === 1) date.setMonth(date.getMonth() + direction)
      else date.setFullYear(date.getFullYear() + direction)
      date.setDate(
        Math.min(
          day,
          new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate(),
        ),
      )
    }
    this.date.set(date)
    this.slide(direction)
  }

  resetDate() {
    const now = new Date()
    this.clock.set(now.getTime())
    this.date.set(now)
    this.mode.set(0)
  }

  pick(date: Date, mode: number, viewport: HTMLElement) {
    if (this.suppressClick) return
    this.date.set(date)
    this.mode.set(mode)
    viewport.focus()
    this.slide(1)
  }

  pickMonth(month: number, viewport: HTMLElement) {
    this.pick(new Date(this.date().getFullYear(), month, 1), 1, viewport)
  }

  pageKey(event: KeyboardEvent, viewport: HTMLElement) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    viewport.focus()
    this.move(event.key === 'ArrowLeft' ? -1 : 1)
  }

  startSwipe(event: PointerEvent) {
    if (event.isPrimary) this.pointer = { x: event.clientX, y: event.clientY }
  }

  cancelSwipe() {
    this.pointer = null
  }

  endSwipe(event: PointerEvent) {
    if (!event.isPrimary || !this.pointer) return
    const dx = event.clientX - this.pointer.x
    const dy = event.clientY - this.pointer.y
    this.cancelSwipe()
    if (Math.abs(dx) > 42 && Math.abs(dx) > 1.4 * Math.abs(dy)) {
      this.suppressClick = true
      window.setTimeout(() => {
        this.suppressClick = false
      }, 0)
      this.move(dx < 0 ? 1 : -1)
    }
  }

  private slide(direction: number) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const sheet = this.sheet()?.nativeElement
    sheet?.getAnimations().forEach((animation) => animation.cancel())
    sheet?.animate(
      [
        { transform: `translateX(${direction * 25}%)`, opacity: 0.35 },
        { transform: 'none', opacity: 1 },
      ],
      {
        duration: 200,
        easing: 'ease-out',
      },
    )
  }

  iconFailed(url: string) {
    this.failedIcons.update((icons) => new Set(icons).add(url))
  }

  recordVisit(url: string, event?: MouseEvent) {
    if (!event || event.button === 1) this.visits.record(url)
  }

  toggleManagement(content: HTMLElement) {
    this.managing.update((value) => !value)
    content.scrollTop = 0
    const list = this.birthdayList()?.nativeElement
    if (list) list.scrollTop = 0
    this.resetEditor()
  }

  resetEditor() {
    this.editing = null
    this.name = ''
    this.month = 1
    this.day = 1
  }

  edit(entry: Anniversary) {
    this.editing = entry.id
    this.name = entry.name
    this.month = entry.month
    this.day = entry.day
    this.birthdayName()?.nativeElement.focus()
  }

  save(event: Event) {
    event.preventDefault()
    const name = this.name.trim()
    if (!name) {
      this.status.set('请填写纪念日名称。')
      this.birthdayName()?.nativeElement.focus()
      return
    }
    const entry = {
      id: this.editing ?? crypto.randomUUID(),
      name,
      month: this.month,
      day: this.day,
    }
    this.persist(
      this.editing === null
        ? [...this.entries(), entry]
        : this.entries().map((item) => (item.id === entry.id ? entry : item)),
    )
  }

  remove(entry: Anniversary) {
    if (confirm(`删除「${entry.name}」？`))
      this.persist(this.entries().filter((item) => item.id !== entry.id))
  }

  private persist(entries: Anniversary[]) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(entries))
    } catch {
      this.status.set('保存失败，请允许浏览器使用本地存储后重试。')
      return
    }
    this.entries.set(entries)
    this.resetEditor()
    this.status.set('已保存在当前浏览器。')
  }
}
