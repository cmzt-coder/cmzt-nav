// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav

import { CmztIconComponent } from '@/shared/cmzt-icon/index.component'
import { Component, effect, HostListener } from '@angular/core'
import { RouterLink } from '@angular/router'
import type { INavProps } from '@/core/types'
import { CommonModule } from '@angular/common'
import { NzMenuModule } from 'ng-zorro-antd/menu'
import { CommonService } from '@/core/services/common'
import { settings } from '@/core/store'
import { $t } from '@/core/locale'
import { STORAGE_KEY_MAP } from '@/core/constants'
import { isMobile, isDark } from '@/core/utils'
import { NzLayoutModule } from 'ng-zorro-antd/layout'
import event from '@/core/utils/mitt'

function getDefaultCollapsed(): boolean {
  if (isMobile()) {
    return false
  }
  const localCollapsed = localStorage.getItem(STORAGE_KEY_MAP.SIDE_COLLAPSED)
  if (localCollapsed) {
    return localCollapsed === 'true'
  }
  return settings().sideCollapsed
}

@Component({
  standalone: true,
  imports: [
    CmztIconComponent,
    CommonModule,
    NzMenuModule,
    NzLayoutModule,
    RouterLink,
  ],
  selector: 'app-sidebar',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
  providers: [],
})
export class SidebarComponent {
  readonly $t = $t
  isDark = isDark()
  isCollapsed = getDefaultCollapsed()
  openSidebar = false
  menuOpenId = 0
  private readonly syncDark = (value: unknown) => {
    this.isDark = value as boolean
  }

  constructor(public commonService: CommonService) {
    this.menuOpenId = commonService.navs()[0]?.id ?? 0
    effect(() => {
      const selection = commonService.sideCategory()
      if (selection) this.menuOpenId = selection.root.id
      this.closeSidebar()
    })
    event.on('EVENT_DARK', this.syncDark)
  }

  openMenu(item: INavProps, open: boolean) {
    if (open) this.menuOpenId = item.id
    else if (this.menuOpenId === item.id) this.menuOpenId = 0
  }

  @HostListener('document:keydown.escape')
  closeSidebar() {
    if (this.openSidebar) this.toggleSidebar(false)
  }

  @HostListener('window:resize')
  closeOnDesktop() {
    if (window.innerWidth >= 768) this.closeSidebar()
  }

  ngOnDestroy() {
    this.closeSidebar()
    event.off('EVENT_DARK', this.syncDark)
  }

  toggleSidebar(openSidebar?: boolean) {
    this.openSidebar = openSidebar ?? !this.openSidebar
    if (this.openSidebar) {
      document.body.classList.add('overflow-hidden')
    } else {
      document.body.classList.remove('overflow-hidden')
    }
  }

  handleCollapsed() {
    this.isCollapsed = !this.isCollapsed
    localStorage.setItem(
      STORAGE_KEY_MAP.SIDE_COLLAPSED,
      String(this.isCollapsed),
    )
    setTimeout(() => {
      event.emit('COMPONENT_CHECK_OVER')
    }, 300)
  }
}
