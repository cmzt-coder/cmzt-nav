// 开源项目，未经作者同意，不得以抄袭/复制代码/修改源代码版权信息。
// Copyright @ 2018-present xiejiahe. All rights reserved.
// See https://github.com/liuzi6612/nav

import { CmztIconComponent } from '@/shared/cmzt-icon/index.component'
import { Component, Input } from '@angular/core'
import type { INavProps, INavTwoProp } from '@/core/types'
import { CommonModule } from '@angular/common'
import { NzMenuModule } from 'ng-zorro-antd/menu'
import { CommonService } from '@/core/services/common'
import { navs } from '@/core/store'
import { settings } from '@/core/store'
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
  imports: [CmztIconComponent, CommonModule, NzMenuModule, NzLayoutModule],
  selector: 'app-sidebar',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
  providers: [],
})
export class SidebarComponent {
  @Input() showTop: boolean = true

  navs: INavProps[] = navs()
  isDark = isDark()
  isCollapsed = getDefaultCollapsed()
  openSidebar = false
  menuOpenId = 0

  constructor(public commonService: CommonService) {
    this.menuOpenId = this.navs[commonService.oneIndex]?.id || 0

    event.on('EVENT_DARK', (isDark: unknown) => {
      this.isDark = isDark as boolean
    })
  }

  openMenu(item: INavProps) {
    this.menuOpenId = item.id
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

  onClickNav(item: INavTwoProp) {
    this.commonService.handleClickClass(item.id)
    this.toggleSidebar(false)
  }
}
