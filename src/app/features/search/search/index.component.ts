// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.

import { CmztIconComponent } from '@/shared/cmzt-icon/index.component'
import {
  Component,
  computed,
  Input,
  ViewChild,
  ElementRef,
  HostListener,
  inject,
} from '@angular/core'
import { CommonModule } from '@angular/common'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { pairwise } from 'rxjs'
import { FormsModule } from '@angular/forms'
import {
  getDefaultSearchEngine,
  setDefaultSearchEngine,
  queryString,
  isDark,
  isMobile,
} from '@/core/utils'
import { Router, ActivatedRoute } from '@angular/router'
import { aiEnabled, navs, search } from '@/core/store'
import { SiteVisitsService, siteUrl } from '@/core/services/site-visits'
import { AiSearch } from './ai-search'
import { SearchHistory } from './search-history.service'
import type { SearchEntry } from './search-history'
import type { ISearchItemProps } from '@/core/types'
import { SearchType } from './types'
import { LogoComponent } from '@/shared/logo/logo.component'
import event from '@/core/utils/mitt'

@Component({
  standalone: true,
  imports: [CmztIconComponent, FormsModule, CommonModule, LogoComponent],
  selector: 'app-search',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
})
export class SearchComponent {
  @ViewChild('input', { static: false }) input!: ElementRef
  @Input() showLogo = true
  @Input() aiLayout: 'side' | 'overlay' = 'side'
  @ViewChild('engineButton') engineButton?: ElementRef<HTMLButtonElement>
  @ViewChild('aiButton') aiButton?: ElementRef<HTMLButtonElement>
  @ViewChild('aiHeading') aiHeading?: ElementRef<HTMLElement>
  @ViewChild('aiManual') aiManual?: ElementRef<HTMLTextAreaElement>
  readonly ai = inject(AiSearch)
  readonly aiEnabled = aiEnabled
  private readonly history = inject(SearchHistory)
  private readonly visits = inject(SiteVisitsService)
  private readonly siteIcons = computed(() => {
    const icons = new Map<string, string>()
    for (const category of navs()) {
      if (category.ownVisible) continue
      for (const subcategory of category.nav) {
        if (subcategory.ownVisible) continue
        for (const group of subcategory.nav) {
          if (group.ownVisible) continue
          for (const site of group.nav) {
            if (!site.icon || site.ownVisible) continue
            const url = siteUrl(site.url)
            if (url && !icons.has(url)) icons.set(url, site.icon)
          }
        }
      }
    }
    return icons
  })
  private readonly host = inject(ElementRef<HTMLElement>)
  private aiTrigger: HTMLInputElement | HTMLButtonElement | undefined
  private destroyed = false
  engineOpen = false
  aiInputError = ''
  aiCopyStatus = ''
  aiManualText = ''

  private readonly onFocusSearch = () => {
    if (!this.isMobile) this.inputFocus()
  }
  private readonly onDark = (dark: unknown) => {
    this.isDark = dark as boolean
  }

  readonly searchEngineList: ISearchItemProps[] = search().list.filter(
    (item) => !item.blocked,
  )
  readonly search = search()
  readonly isMobile = isMobile()
  isDark = isDark()
  currentEngine: ISearchItemProps = getDefaultSearchEngine()
  searchTypeValue = Number(queryString()['type']) || SearchType.All
  keyword = queryString().q

  constructor(
    private router: Router,
    private activatedRoute: ActivatedRoute,
  ) {
    event.on('SEARCH_FOCUS', this.onFocusSearch)
    if (this.searchTypeValue === SearchType.Id) {
      this.searchTypeValue = SearchType.All
    }
    event.on('EVENT_DARK', this.onDark)
    if (this.ai.open()) this.keyword = this.ai.question()
    this.activatedRoute.queryParamMap
      .pipe(pairwise(), takeUntilDestroyed())
      .subscribe(([previous, current]) => {
        if (previous.get('q') !== current.get('q'))
          this.keyword = current.get('q') ?? ''
        if (previous.get('type') !== current.get('type')) {
          const type = Number(current.get('type'))
          this.searchTypeValue =
            type && type !== SearchType.Id ? type : SearchType.All
        }
      })
  }

  get logoImage() {
    const { darkLogo, logo } = search()
    return this.isDark ? darkLogo || logo : logo || darkLogo
  }

  private inputFocus() {
    setTimeout(() => {
      if (!this.destroyed && !this.ai.open()) this.input?.nativeElement?.focus()
    }, 100)
  }

  ngAfterViewInit() {
    if (!this.isMobile) {
      this.inputFocus()
    }
  }

  clickEngineItem(engine: ISearchItemProps) {
    this.currentEngine = engine
    this.engineOpen = false
    setDefaultSearchEngine(engine)
    this.input?.nativeElement.focus({ preventScroll: true })
  }

  @HostListener('document:keydown', ['$event'])
  onFocusShortcut(event: KeyboardEvent) {
    if (
      !(event.metaKey || event.ctrlKey) ||
      event.altKey ||
      event.shiftKey ||
      event.key.toLowerCase() !== 'k' ||
      event.isComposing ||
      !this.input
    )
      return
    event.preventDefault()
    this.engineOpen = false
    this.closeAi(false)
    this.input.nativeElement.focus()
  }

  triggerSearch() {
    this.engineOpen = false
    this.ai.open.set(false)
    this.aiInputError = ''
    if (this.currentEngine.url) {
      if (this.currentEngine.url.includes('${q}')) {
        window.open(this.currentEngine.url.replaceAll('${q}', this.keyword))
      } else {
        window.open(this.currentEngine.url + this.keyword)
      }

      return
    }

    this.runSiteSearch()
  }

  private runSiteSearch() {
    this.history.record(this.keyword ?? '', {
      mode: 'site',
      filter: this.searchTypeValue,
    })
    const { id, parent, root, ...params } = queryString()
    void this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParams: {
        ...params,
        q: this.keyword,
        type: this.searchTypeValue,
        _: Date.now(),
      },
    })

    if (this.isMobile) {
      this.input?.nativeElement?.blur()
    }
  }

  replaySearch(entry: SearchEntry) {
    this.engineOpen = false
    this.keyword = entry.text
    this.host.nativeElement.scrollIntoView({ block: 'nearest' })
    if (entry.mode === 'ai') {
      this.startAi(this.input?.nativeElement)
      return
    }
    this.closeAi(false)
    this.aiInputError = ''
    const siteEngine = this.searchEngineList.find((engine) => !engine.url)
    if (siteEngine) this.currentEngine = siteEngine
    this.searchTypeValue =
      entry.filter !== SearchType.Id &&
      typeof SearchType[entry.filter] === 'string'
        ? entry.filter
        : SearchType.All
    this.runSiteSearch()
  }

  recommendationIcon(url: string) {
    return this.siteIcons().get(siteUrl(url) ?? '') ?? ''
  }

  recordRecommendation(url: string, event: MouseEvent) {
    if (event.type === 'click' || event.button === 1) this.visits.record(url)
  }

  onKey(event: KeyboardEvent) {
    if (
      event.key !== 'Enter' ||
      event.isComposing ||
      event.keyCode === 229 ||
      event.repeat
    )
      return
    if (event.metaKey || event.ctrlKey) {
      if (!this.aiEnabled()) return
      event.preventDefault()
      this.startAi(this.input.nativeElement)
      return
    }
    this.triggerSearch()
  }

  ngOnDestroy() {
    this.destroyed = true
    event.off('SEARCH_FOCUS', this.onFocusSearch)
    event.off('EVENT_DARK', this.onDark)
  }

  onEdit() {
    this.engineOpen = false
    this.ai.open.set(false)
    this.aiInputError = ''
  }

  startAi(trigger?: HTMLInputElement | HTMLButtonElement) {
    if (!this.aiEnabled()) return
    this.engineOpen = false
    const question = this.keyword?.trim() || ''
    if (!question || question.length > 500) {
      this.aiInputError = '请输入 1–500 个字符的问题。'
      this.input.nativeElement.focus()
      return
    }
    this.aiInputError = ''
    this.aiCopyStatus = ''
    this.aiManualText = ''
    this.aiTrigger = trigger ?? this.aiButton?.nativeElement
    this.history.record(question, { mode: 'ai' })
    this.ai.start(question)
    requestAnimationFrame(() => {
      if (this.ai.open())
        this.aiHeading?.nativeElement.focus({ preventScroll: true })
    })
  }

  closeAi(restoreFocus = true) {
    if (!this.ai.open()) return
    this.ai.open.set(false)
    this.aiManualText = ''
    this.aiCopyStatus = ''
    if (!restoreFocus) return
    const trigger = this.aiTrigger?.isConnected
      ? this.aiTrigger
      : this.aiButton?.nativeElement
    ;(trigger ?? this.input?.nativeElement)?.focus({ preventScroll: true })
  }

  @HostListener('document:keydown.escape', ['$event'])
  onEscape(event: Event) {
    if (!(event instanceof KeyboardEvent) || event.isComposing) return
    if (this.engineOpen) {
      event.preventDefault()
      this.engineOpen = false
      this.engineButton?.nativeElement.focus({ preventScroll: true })
    } else if (this.ai.open()) {
      event.preventDefault()
      this.closeAi()
    }
  }

  @HostListener('document:pointerdown', ['$event'])
  onSideOutsidePointer(event: PointerEvent) {
    if (
      this.engineOpen &&
      event.target instanceof Element &&
      !this.engineButton?.nativeElement.contains(event.target) &&
      !this.host.nativeElement
        .querySelector('.engine-main')
        ?.contains(event.target)
    ) {
      this.engineOpen = false
    }
    if (
      this.aiLayout !== 'side' ||
      !this.ai.open() ||
      !(event.target instanceof Element) ||
      this.host.nativeElement.contains(event.target) ||
      event.target.closest('app-fixbar, .cdk-overlay-container')
    )
      return
    // 在背景控件自己的回调之前关闭，避免误关一次新的历史回查。
    this.closeAi(
      !event.target.closest('a,button,input,select,textarea,[tabindex]'),
    )
  }

  @HostListener('document:click', ['$event'])
  onOutsideClick(event: MouseEvent) {
    if (
      this.aiLayout !== 'overlay' ||
      !this.ai.open() ||
      !(event.target instanceof Element)
    )
      return
    if (
      !this.host.nativeElement.contains(event.target) &&
      !event.target.closest('app-fixbar')
    )
      this.closeAi()
  }

  async copyAiQuestion() {
    const question = this.ai.question()
    try {
      await navigator.clipboard.writeText(question)
      if (
        !this.destroyed &&
        this.ai.open() &&
        this.ai.question() === question
      ) {
        this.aiCopyStatus = '问题已复制，请在豆包中粘贴。'
        this.aiManualText = ''
      }
    } catch {
      if (this.destroyed || !this.ai.open() || this.ai.question() !== question)
        return
      this.aiCopyStatus = ''
      this.aiManualText = question
      requestAnimationFrame(() => {
        this.aiManual?.nativeElement.focus()
        this.aiManual?.nativeElement.select()
      })
    }
  }
}
