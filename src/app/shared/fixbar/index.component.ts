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
import mitt from '@/core/utils/mitt'
import { unregisterServiceWorkers, isPwaMode } from '@/core/utils/sw'

@Component({
  standalone: true,
  imports: [CmztIconComponent, CommonModule],
  selector: 'app-fixbar',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
})
export class FixbarComponent {
  @Input({ required: true }) currentTheme!: 'Side' | 'Shortcut'

  readonly $t = $t
  readonly settings = settings
  readonly isPwaMode = isPwaMode() && window.__PWA_ENABLE__
  isDark: boolean = isDarkFn()
  checking = false
  open =
    (localStorage.getItem(STORAGE_KEY_MAP.FIXBAR_OPEN) ??
      String(window.matchMedia('(min-width: 769px)').matches)) === 'true'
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

  toggleTheme() {
    void this.router.navigate(['/' + this.targetTheme.toLowerCase()], {
      queryParamsHandling: 'preserve',
      preserveFragment: true,
    })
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
