// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav

import { CmztIconComponent } from '@/shared/cmzt-icon/index.component'
import { Component, Input } from '@angular/core'
import { CommonModule } from '@angular/common'
import { isDark as isDarkFn } from '@/core/utils'
import { settings } from '@/core/store'
import { STORAGE_KEY_MAP } from '@/core/constants'
import { Router } from '@angular/router'
import { $t } from '@/core/locale'
import { addDark, removeDark } from '@/core/utils/utils'
import { NzTooltipModule } from 'ng-zorro-antd/tooltip'
import mitt from '@/core/utils/mitt'
import { fromEvent, Subscription } from 'rxjs'
import { debounceTime } from 'rxjs/operators'
import { unregisterServiceWorkers, isPwaMode } from '@/core/utils/sw'

@Component({
  standalone: true,
  imports: [CmztIconComponent, CommonModule, NzTooltipModule],
  selector: 'app-fixbar',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
})
export class FixbarComponent {
  @Input() showTop: boolean = true
  @Input({ required: true }) currentTheme!: 'Side' | 'Shortcut'
  @Input() selector: string = ''

  readonly $t = $t
  readonly settings = settings
  private scrollSubscription: Subscription | null = null
  readonly isPwaMode = isPwaMode() && window.__PWA_ENABLE__
  isDark: boolean = isDarkFn()
  isShowTop = false
  checking = false
  open = localStorage.getItem(STORAGE_KEY_MAP.FIXBAR_OPEN) === 'true'
  constructor(private router: Router) {
    if (this.isDark) {
      addDark()
    }
  }

  get targetTheme() {
    return this.currentTheme === 'Shortcut' ? 'Side' : 'Shortcut'
  }

  get themeLabel() {
    return `${$t('_switchTo')} ${this.targetTheme}`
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

  toggleTheme() {
    void this.router.navigate(['/' + this.targetTheme.toLowerCase()], {
      queryParamsHandling: 'preserve',
      preserveFragment: true,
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
}
