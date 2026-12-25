// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav

import { CmztIconComponent } from '@/shared/cmzt-icon/index.component'
import { Component, Output, EventEmitter, Input } from '@angular/core'
import { CommonModule } from '@angular/common'
import { isDark as isDarkFn } from '@/core/utils'
import { settings } from '@/core/store'
import { STORAGE_KEY_MAP } from '@/core/constants'
import { Router } from '@angular/router'
import { $t, getLocale } from '@/core/locale'
import { addDark, removeDark } from '@/core/utils/utils'
import { NzDropDownModule } from 'ng-zorro-antd/dropdown'
import { NzTooltipModule } from 'ng-zorro-antd/tooltip'
import mitt from '@/core/utils/mitt'
import { fromEvent, Subscription } from 'rxjs'
import { debounceTime } from 'rxjs/operators'
import { unregisterServiceWorkers, isPwaMode } from '@/core/utils/sw'

@Component({
  standalone: true,
  imports: [CmztIconComponent, CommonModule, NzDropDownModule, NzTooltipModule],
  selector: 'app-fixbar',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
})
export class FixbarComponent {
  @Input() showTop: boolean = true
  @Input() showCollapse: boolean = true
  @Input() collapsed: boolean = false
  @Input() selector: string = ''
  @Output() onCollapse = new EventEmitter()

  readonly $t = $t
  readonly settings = settings()
  readonly language = getLocale()
  private scrollSubscription: Subscription | null = null
  readonly isPwaMode = isPwaMode() && window.__PWA_ENABLE__
  isDark: boolean = isDarkFn()
  isShowFace = true
  isShowTop = false
  checking = false
  open = localStorage.getItem(STORAGE_KEY_MAP.FIXBAR_OPEN) === 'true'
  themeList = [
    {
      name: $t('_switchTo') + ' Super',
      url: '/super',
    },
    {
      name: $t('_switchTo') + ' Light',
      url: '/light',
    },
    {
      name: $t('_switchTo') + ' Sim',
      url: '/sim',
    },
    {
      name: $t('_switchTo') + ' Side',
      url: '/side',
    },
    {
      name: $t('_switchTo') + ' Shortcut',
      url: '/shortcut',
    },
    {
      name: $t('_switchTo') + ' App',
      url: '/app',
    },
  ]

  constructor(
    private router: Router,
  ) {
    if (this.isDark) {
      addDark()
    }

    const url = this.router.url.split('?')[0]
    const defaultTheme = this.settings.theme?.toLowerCase?.()
    this.themeList = this.themeList
      .map((item) => {
        if (item.url === '/' + defaultTheme) {
          item.url = '/'
        }
        return item
      })
      .filter((t) => {
        if (
          url === '/' &&
          url + this.settings.theme?.toLowerCase?.() === t.url
        ) {
          return false
        }
        if (
          t.url === '/' &&
          url === t.url + this.settings.theme?.toLowerCase?.()
        ) {
          return false
        }
        return t.url !== url
      })

    if (!this.settings.showLanguage && !this.settings.showThemeToggle) {
      this.open = true
      this.isShowFace = false
    }
  }

  onScroll(event: any) {
    const top = event?.target?.scrollTop || scrollY
    this.isShowTop = top > 100
  }

  ngAfterViewInit() {
    const target = this.selector
      ? (document.querySelector(this.selector) as HTMLElement)
      : window

    this.onScroll(target)
    this.scrollSubscription = fromEvent(target, 'scroll')
      .pipe(debounceTime(100))
      .subscribe((event) => this.onScroll(event))
  }

  ngOnDestroy() {
    if (this.scrollSubscription) {
      this.scrollSubscription.unsubscribe()
      this.scrollSubscription = null
    }
  }

  toggleTheme(theme: any) {
    this.router.navigate([theme.url], {
      queryParams: {
        _: Date.now(),
      },
      queryParamsHandling: 'merge',
    })
  }

  goTop() {
    const config: ScrollToOptions = {
      top: 0,
      behavior: 'smooth',
    }
    if (this.selector) {
      const el = document.querySelector(this.selector)
      if (el) {
        el.scrollTo(config)
      }
      return
    }

    window.scrollTo(config)
  }

  collapse() {
    this.onCollapse.emit()
  }

  toggleMode() {
    this.isDark = !this.isDark
    mitt.emit('EVENT_DARK', this.isDark)
    window.localStorage.setItem(
      STORAGE_KEY_MAP.IS_DARK,
      String(Number(this.isDark)),
    )

    if (this.isDark) {
      addDark()
    } else {
      removeDark()
    }
  }

  handleOpen() {
    if (!this.isShowFace) {
      return
    }
    this.open = !this.open
    localStorage.setItem(STORAGE_KEY_MAP.FIXBAR_OPEN, String(this.open))
  }

  unregisterServiceWorkers() {
    this.checking = true
    unregisterServiceWorkers()
      .then((status) => {
        if (status) {
          setTimeout(() => {
            location.reload()
          }, 2000)
        } else {
          this.checking = false
        }
      })
      .catch(() => {
        this.checking = false
      })
  }

  toggleLocale() {
    this.handleOpen()
    const l = this.language === 'en' ? 'zh-CN' : 'en'
    localStorage.setItem(STORAGE_KEY_MAP.LANGUAGE, l)
    location.reload()
  }
}
